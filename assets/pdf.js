/* Asistia · Herramientas PDF — todo corre en el navegador (pdf-lib + pdf.js) */
{
const $ = id => document.getElementById(id);
const say = (t, err) => { const m = $('msg'); m.textContent = t || ''; m.classList.toggle('err', !!err); };
if (!window.PDFLib || !window.pdfjsLib) { say('No se pudieron cargar las herramientas. Revisá la conexión y recargá la página.', 1); }
else {
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const { PDFDocument, StandardFonts, degrees, rgb } = PDFLib;
const srcs = [];   // {name, bytes, js, lib}
let pages = [];    // {id, s, i, base, rot, thumb, sel, ann:[]}
let uid = 0, dragId = null, lastInfo = null;
const ICON = {
  left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  rot: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'
};
const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${ICON[k]}</svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tick = () => new Promise(r => setTimeout(r));
const total = p => ((p.base + p.rot) % 360 + 360) % 360;

/* ---------- Cargar archivos ---------- */
async function imageToPdf(file) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) { const u = URL.createObjectURL(file); bmp = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }); }
  const w = bmp.width, h = bmp.height, k = Math.min(1, 2400 / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  const jpg = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88));
  const doc = await PDFDocument.create(); const im = await doc.embedJpg(await jpg.arrayBuffer());
  const land = c.width > c.height, [PW, PH] = land ? [841.89, 595.28] : [595.28, 841.89], m = 18;
  const s = Math.min((PW - 2 * m) / c.width, (PH - 2 * m) / c.height);
  const pg = doc.addPage([PW, PH]);
  pg.drawImage(im, { x: (PW - c.width * s) / 2, y: (PH - c.height * s) / 2, width: c.width * s, height: c.height * s });
  return new Uint8Array(await doc.save());
}
async function renderPage(p, width) {
  const pg = await srcs[p.s].js.getPage(p.i + 1);
  const v1 = pg.getViewport({ scale: 1, rotation: total(p) });
  const vp = pg.getViewport({ scale: width / v1.width, rotation: total(p) });
  const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  await pg.render({ canvasContext: x, viewport: vp }).promise;
  return { c, vp, pg };
}
async function thumb(p) { const { c } = await renderPage(p, 300); p.thumb = c.toDataURL('image/jpeg', 0.8); }

async function addFiles(list) {
  const files = [...list]; if (!files.length) return;
  let added = 0;
  for (const f of files) {
    const isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name), isImg = /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name);
    if (!isPdf && !isImg) { say(`“${f.name}” no es un PDF ni una foto.`, 1); continue; }
    try {
      say(`Abriendo ${f.name}…`); await tick();
      const bytes = isPdf ? new Uint8Array(await f.arrayBuffer()) : await imageToPdf(f);
      const js = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      const s = srcs.push({ name: f.name.replace(/\.[^.]+$/, ''), bytes, js, lib: null }) - 1;
      for (let i = 0; i < js.numPages; i++) {
        const pg = await js.getPage(i + 1);
        const p = { id: ++uid, s, i, base: pg.rotate || 0, rot: 0, thumb: '', sel: false, ann: [] };
        pages.push(p); say(`Preparando página ${pages.length}…`); await thumb(p); added++;
        if (i % 4 === 3) draw();
      }
    } catch (e) {
      say(/password|encrypt/i.test(String(e && e.message)) ? `“${f.name}” tiene contraseña y no se puede abrir.` : `No pude abrir “${f.name}”.`, 1);
    }
  }
  if (!$('fname').value && srcs.length) $('fname').value = srcs[0].name;
  draw(); if (added) say(`Listo: ${pages.length} página${pages.length === 1 ? '' : 's'}.`);
}
$('files').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
const drop = $('drop');
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { if (dragId) return; e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, () => drop.classList.remove('over')));
drop.addEventListener('drop', e => { if (dragId) return; e.preventDefault(); addFiles(e.dataTransfer.files); });

/* ---------- Grilla ---------- */
function draw() {
  const g = $('grid'), n = pages.length, nSel = pages.filter(p => p.sel).length;
  $('tb').hidden = $('dock').hidden = !n;
  $('count').textContent = n ? `${n} página${n === 1 ? '' : 's'}${nSel ? ` · ${nSel} elegida${nSel === 1 ? '' : 's'}` : ''}` : '';
  $('dlSel').disabled = !nSel;
  $('selAll').textContent = n && nSel === n ? 'Ninguna' : 'Elegir todas';
  g.innerHTML = pages.map((p, k) => `
    <div class="pg${p.sel ? ' sel' : ''}" draggable="true" data-id="${p.id}">
      ${p.ann.length ? '<span class="tag">Con texto/firma</span>' : ''}
      <button class="th" type="button" data-a="edit" aria-label="Agregar texto o firma a la página ${k + 1}">${p.thumb ? `<img src="${p.thumb}" alt="">` : 'Cargando…'}</button>
      <div class="ph"><label class="ck"><input type="checkbox" data-a="sel"${p.sel ? ' checked' : ''}> <b>${k + 1}</b></label><small title="${esc(srcs[p.s].name)}">${esc(srcs[p.s].name)}</small></div>
      <div class="ic">
        <button type="button" data-a="left" aria-label="Mover antes"${k ? '' : ' disabled'}>${svg('left')}</button>
        <button type="button" data-a="right" aria-label="Mover después"${k < n - 1 ? '' : ' disabled'}>${svg('right')}</button>
        <button type="button" data-a="rot" aria-label="Rotar">${svg('rot')}</button>
        <button type="button" data-a="edit" aria-label="Texto o firma">${svg('pen')}</button>
        <button type="button" data-a="del" aria-label="Quitar página">${svg('del')}</button>
      </div>
    </div>`).join('');
}
$('grid').addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'), card = e.target.closest('.pg'); if (!b || !card) return;
  const k = pages.findIndex(p => p.id === +card.dataset.id), p = pages[k], a = b.dataset.a;
  if (a === 'sel') { p.sel = b.checked; draw(); return; }
  if (a === 'left' && k > 0) [pages[k - 1], pages[k]] = [pages[k], pages[k - 1]];
  if (a === 'right' && k < pages.length - 1) [pages[k + 1], pages[k]] = [pages[k], pages[k + 1]];
  if (a === 'del') pages.splice(k, 1);
  if (a === 'rot') { p.rot = (p.rot + 90) % 360; await thumb(p); }
  if (a === 'edit') { openEditor(p, k); return; }
  draw();
});
$('grid').addEventListener('dragstart', e => { const c = e.target.closest('.pg'); if (!c) return; dragId = +c.dataset.id; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; });
$('grid').addEventListener('dragover', e => { if (!dragId) return; e.preventDefault(); document.querySelectorAll('.pg.tgt').forEach(x => x.classList.remove('tgt')); const c = e.target.closest('.pg'); if (c) c.classList.add('tgt'); });
$('grid').addEventListener('drop', e => {
  if (!dragId) return; e.preventDefault(); const c = e.target.closest('.pg');
  if (c && +c.dataset.id !== dragId) { const from = pages.findIndex(p => p.id === dragId), item = pages.splice(from, 1)[0]; const to = pages.findIndex(p => p.id === +c.dataset.id); pages.splice(to, 0, item); }
  dragId = null; draw();
});
$('grid').addEventListener('dragend', () => { dragId = null; draw(); });
$('selAll').onclick = () => { const all = pages.every(p => p.sel); pages.forEach(p => p.sel = !all); draw(); };
$('clear').onclick = () => { pages = []; srcs.length = 0; $('fname').value = ''; say(''); draw(); };

/* ---------- Armar el PDF ---------- */
async function lib(s) { return srcs[s].lib || (srcs[s].lib = await PDFDocument.load(srcs[s].bytes, { ignoreEncryption: true })); }
const pngBytes = u => Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0));
async function build(list) {
  const out = await PDFDocument.create(); let font = null; const imgs = {};
  for (let k = 0; k < list.length; k++) {
    const p = list[k]; say(`Armando página ${k + 1} de ${list.length}…`); await tick();
    const [cp] = await out.copyPages(await lib(p.s), [p.i]);
    cp.setRotation(degrees(total(p))); out.addPage(cp);
    for (const a of p.ann) {
      if (a.t === 'txt') {
        font = font || await out.embedFont(StandardFonts.Helvetica);
        cp.drawText(a.text.replace(/\s*\n\s*/g, ' '), { x: a.x, y: a.y, size: a.size, font, color: rgb(0.07, 0.07, 0.07), rotate: degrees(a.r) });
      } else {
        const im = imgs[a.data] || (imgs[a.data] = await out.embedPng(pngBytes(a.data)));
        cp.drawImage(im, { x: a.x, y: a.y, width: a.w, height: a.w * im.height / im.width, rotate: degrees(a.r) });
      }
    }
  }
  let bytes = await out.save();
  if ($('qual').value === 'wa') bytes = await shrink(bytes);
  lastInfo = { n: list.length, files: new Set(list.map(p => p.s)).size, rot: list.filter(p => p.rot).length, ann: list.filter(p => p.ann.length).length, wa: $('qual').value === 'wa' };
  return bytes;
}
async function shrink(bytes) {
  const js = await pdfjsLib.getDocument({ data: bytes.slice() }).promise, out = await PDFDocument.create();
  for (let i = 1; i <= js.numPages; i++) {
    say(`Achicando página ${i} de ${js.numPages}…`); await tick();
    const pg = await js.getPage(i), v1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: Math.min(1.6, 1650 / Math.max(v1.width, v1.height)) });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: vp }).promise;
    const jpg = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.7));
    const im = await out.embedJpg(await jpg.arrayBuffer()), np = out.addPage([v1.width, v1.height]);
    np.drawImage(im, { x: 0, y: 0, width: v1.width, height: v1.height });
  }
  const small = await out.save();
  return small.length < bytes.length ? small : bytes;
}
function logPdf(blob, name) {
  const i = lastInfo || {}, d = [];
  d.push(i.n + (i.n === 1 ? ' página' : ' páginas'));
  if (i.files > 1) d.push(i.files + ' archivos unidos');
  if (i.rot) d.push(i.rot + ' rotada' + (i.rot === 1 ? '' : 's'));
  if (i.ann) d.push('texto o firma en ' + i.ann);
  if (i.wa) d.push('liviano para WhatsApp');
  d.push((blob.size / 1048576).toFixed(1) + ' MB');
  window.AsistiaLog && AsistiaLog.add({ tipo: 'pdf', titulo: name, detalle: d.join(' · '), archivo: blob, nombreArchivo: name });
}
const fileName = suf => ($('fname').value.trim() || 'Documento').replace(/[\\/:*?"<>|]+/g, '-') + (suf || '') + '.pdf';
function save(bytes, name) {
  const blob = new Blob([bytes], { type: 'application/pdf' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  logPdf(blob, name);
  say(`Listo: “${name}” (${(blob.size / 1048576).toFixed(1)} MB).`);
}
async function run(fn) {
  const bs = ['dl', 'dlSel', 'share'].map($); bs.forEach(b => b.disabled = true);
  try { await fn(); } catch (e) { say(/WinAnsi|cannot encode/i.test(String(e && e.message)) ? 'Un texto tiene un símbolo que el PDF no acepta (por ejemplo un emoji). Cambialo y probá de nuevo.' : 'Algo falló al armar el PDF. Probá de nuevo.', 1); }
  bs.forEach(b => b.disabled = false); $('dlSel').disabled = !pages.some(p => p.sel);
}
$('dl').onclick = () => run(async () => save(await build(pages), fileName()));
$('dlSel').onclick = () => run(async () => save(await build(pages.filter(p => p.sel)), fileName(' (páginas elegidas)')));
$('share').onclick = () => run(async () => {
  const bytes = await build(pages), name = fileName(), file = new File([bytes], name, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); logPdf(file, name); say('Enviado.'); return; } catch (e) { if (e && e.name === 'AbortError') { say('Envío cancelado.'); return; } }
  }
  save(bytes, name); say(`Se descargó “${name}”. En WhatsApp tocá el clip › Documento y elegilo.`);
});

/* ---------- Editor de texto y firma ---------- */
let ed = null; // {p, vp, scale, items:[{el,a}] , sel}
async function openEditor(p, k) {
  $('ed').hidden = false; $('edN').textContent = k + 1; $('layer').innerHTML = ''; $('edProps').hidden = true; $('delItem').disabled = true;
  const W = Math.min(900, window.innerWidth - 40);
  const { c, vp } = await renderPage(p, W);
  const cv = $('edCv'); cv.width = c.width; cv.height = c.height; cv.getContext('2d').drawImage(c, 0, 0);
  ed = { p, vp, scale: vp.scale, items: [], sel: null };
  p.ann.forEach(a => addItem(Object.assign({}, a), true));
}
function addItem(a, existing) {
  const el = document.createElement('div'); el.className = 'it'; el.tabIndex = 0;
  const it = { el, a }; ed.items.push(it);
  if (a.t === 'txt') { el.textContent = a.text; el.style.fontSize = a.size * ed.scale + 'px'; }
  else { const im = new Image(); im.src = a.data; el.appendChild(im); el.style.width = a.w * ed.scale + 'px'; }
  $('layer').appendChild(el);
  if (existing) {
    const [dx, dy] = ed.vp.convertToViewportPoint(a.x, a.y);
    requestAnimationFrame(() => { el.style.left = dx - 2 + 'px'; el.style.top = dy - el.offsetHeight + 2 + 'px'; });
  } else {
    el.style.left = ed.vp.width * 0.3 + 'px'; el.style.top = ed.vp.height * 0.45 + 'px';
  }
  let sx, sy, ox, oy, moved;
  el.addEventListener('pointerdown', e => { e.preventDefault(); pick(it); el.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop; moved = true; });
  el.addEventListener('pointermove', e => { if (!moved) return; el.style.left = ox + e.clientX - sx + 'px'; el.style.top = oy + e.clientY - sy + 'px'; });
  el.addEventListener('pointerup', () => { moved = false; });
  if (!existing) pick(it);
  return it;
}
function pick(it) {
  ed.sel = it; ed.items.forEach(x => x.el.classList.toggle('on', x === it)); $('delItem').disabled = !it;
  $('edProps').hidden = !it;
  if (!it) return;
  const txt = it.a.t === 'txt';
  $('pTxt').parentElement.hidden = !txt; if (txt) $('pTxt').value = it.a.text;
  const sz = $('pSize'); if (txt) { sz.min = 6; sz.max = 120; sz.value = it.a.size; } else { sz.min = 30; sz.max = 900; sz.value = it.a.w; }
}
$('pTxt').addEventListener('input', () => { const it = ed && ed.sel; if (it && it.a.t === 'txt') { it.a.text = $('pTxt').value; it.el.textContent = it.a.text; } });
$('pSize').addEventListener('input', () => {
  const it = ed && ed.sel; if (!it) return; const v = +$('pSize').value;
  if (it.a.t === 'txt') { it.a.size = v; it.el.style.fontSize = v * ed.scale + 'px'; } else { it.a.w = v; it.el.style.width = v * ed.scale + 'px'; }
});
$('addTxt').onclick = () => { const pw = ed.vp.width / ed.scale; addItem({ t: 'txt', text: 'Texto', size: Math.max(10, Math.min(60, Math.round(pw / 45))) }); $('pTxt').focus(); $('pTxt').select(); };
$('delItem').onclick = () => { const it = ed.sel; if (!it) return; it.el.remove(); ed.items = ed.items.filter(x => x !== it); pick(null); };
$('edCancel').onclick = () => { $('ed').hidden = true; ed = null; };
$('edOk').onclick = () => {
  const r = total(ed.p);
  ed.p.ann = ed.items.filter(it => it.a.t !== 'txt' || it.a.text.trim()).map(it => {
    const el = it.el, dx = el.offsetLeft + 2, dy = el.offsetTop + el.offsetHeight - 2 - (it.a.t === 'txt' ? el.offsetHeight * 0.2 : 0);
    const [x, y] = ed.vp.convertToPdfPoint(dx, dy);
    return Object.assign({}, it.a, { x, y, r });
  });
  $('ed').hidden = true; ed = null; draw(); say('Cambios guardados en la página. Se aplican al descargar.');
};

/* ---------- Firma ---------- */
const sc = $('sigCv'), sx = sc.getContext('2d'); let drawing = false, inked = false;
function sigReset() { sx.clearRect(0, 0, sc.width, sc.height); inked = false; }
function sigLoad(u) { const im = new Image(); im.onload = () => { sigReset(); const k = Math.min(sc.width / im.width, sc.height / im.height, 1); sx.drawImage(im, (sc.width - im.width * k) / 2, (sc.height - im.height * k) / 2, im.width * k, im.height * k); inked = true; }; im.src = u; }
$('addSig').onclick = () => { $('sig').hidden = false; sigReset(); try { const u = localStorage.getItem('asistia_firma'); if (u) sigLoad(u); } catch (e) {} };
const pos = e => { const b = sc.getBoundingClientRect(); return [(e.clientX - b.left) * sc.width / b.width, (e.clientY - b.top) * sc.height / b.height]; };
sc.addEventListener('pointerdown', e => { drawing = true; sc.setPointerCapture(e.pointerId); sx.lineWidth = 5; sx.lineCap = sx.lineJoin = 'round'; sx.strokeStyle = '#10204a'; sx.beginPath(); sx.moveTo(...pos(e)); });
sc.addEventListener('pointermove', e => { if (!drawing) return; sx.lineTo(...pos(e)); sx.stroke(); inked = true; });
sc.addEventListener('pointerup', () => { drawing = false; });
$('sigClear').onclick = sigReset;
$('sigNo').onclick = () => { $('sig').hidden = true; };
$('sigFile').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => sigLoad(r.result); r.readAsDataURL(f); e.target.value = ''; });
function trimmed() {
  const d = sx.getImageData(0, 0, sc.width, sc.height).data; let x0 = sc.width, y0 = sc.height, x1 = 0, y1 = 0;
  for (let y = 0; y < sc.height; y++) for (let x = 0; x < sc.width; x++) { const i = (y * sc.width + x) * 4; if (d[i + 3] > 10 && (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 <= x0 || y1 <= y0) return null;
  const c = document.createElement('canvas'); c.width = x1 - x0 + 8; c.height = y1 - y0 + 8;
  const cx = c.getContext('2d'); cx.drawImage(sc, x0 - 4, y0 - 4, c.width, c.height, 0, 0, c.width, c.height);
  // fondo blanco a transparente
  const im = cx.getImageData(0, 0, c.width, c.height), p = im.data;
  for (let i = 0; i < p.length; i += 4) if (p[i] > 235 && p[i + 1] > 235 && p[i + 2] > 235) p[i + 3] = 0;
  cx.putImageData(im, 0, 0); return c.toDataURL('image/png');
}
$('sigOk').onclick = () => {
  if (!inked) return;
  const u = trimmed(); if (!u) return;
  try { if ($('sigKeep').checked) localStorage.setItem('asistia_firma', u); else localStorage.removeItem('asistia_firma'); } catch (e) {}
  $('sig').hidden = true; addItem({ t: 'img', data: u, w: Math.round(ed.vp.width / ed.scale / 4) });
};
draw();
}
}
