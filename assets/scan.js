/* Asistia · Pantalla del escáner. El trabajo pesado está en scan-core.js */
(() => {
const S = window.AsistiaScan, $ = id => document.getElementById(id);
const SIZES = { auto: [595.28, 841.89], a4: [595.28, 841.89], letter: [612, 792], legal: [612, 1008] };
const MODES = [['auto', 'Automático'], ['photo', 'Foto'], ['bw', 'Blanco y negro'], ['orig', 'Sin tocar']];
const ICON = { up: '<path d="m15 6-6 6 6 6"/>', down: '<path d="m9 6 6 6-6 6"/>', rot: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', crop: '<path d="M6 2v16h16"/><path d="M2 6h16v16"/>' };
const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${ICON[k]}</svg>`;
const tick = () => new Promise(r => setTimeout(r));
const pages = [];           // {id, ph, quad, rot, mode, out}
let uid = 0, pdfCache = null, queue = Promise.resolve(), busy = 0;
const say = (t, err) => { const m = $('smsg'); m.textContent = t; m.classList.toggle('err', !!err); };
const cant = (n, a, b) => n + ' ' + (n === 1 ? a : b);
// todo pasa de a una cosa por vez, así el celular no se queda sin memoria
function job(fn) { busy++; lock(); queue = queue.then(fn).catch(e => { console.warn(e); say('Algo falló. Probá de nuevo.', 1); }).then(() => { busy--; lock(); }); return queue; }
function lock() { const off = busy > 0 || !pages.length; $('smake').disabled = $('ssend').disabled = off; $('scan').classList.toggle('busy', busy > 0); }
async function make(p) { p.out = await S.render(p.ph, p.quad, p.rot, p.mode); pdfCache = null; }

/* ---------- Agregar fotos ---------- */
function add(files) {
  const all = [...files], list = all.filter(f => f.type.startsWith('image/') || /\.(heic|heif|avif|webp|tiff?|bmp|gif|jfif|jpe?g|png)$/i.test(f.name));
  if (!list.length) { if (all.length) say('Esos archivos no son imágenes.', 1); return; }
  job(async () => {
    let bad = 0, multi = 0, none = 0;
    if (!window.cv) say('Preparando el escáner… (la primera vez tarda un poquito)');
    const ready = await S.loadCV();
    for (let i = 0; i < list.length; i++) {
      say(list.length > 1 ? `Escaneando foto ${i + 1} de ${list.length}…` : 'Escaneando…'); await tick();
      try {
        const ph = await S.open(list[i]), qs = await S.detect(ph); if (qs.length > 1) multi += qs.length; if (!qs.length) none++;
        for (const q of qs.length ? qs : [null]) { const p = { id: ++uid, ph, quad: q, rot: 0, mode: 'auto', out: null }; await make(p); pages.push(p); draw(); await tick(); }
      } catch (e) { console.warn(e); bad++; }
    }
    if (bad) say(bad === 1 ? 'Una imagen no se pudo abrir.' : `${bad} imágenes no se pudieron abrir.`, 1);
    else if (!ready) say('No pude cargar el recorte automático (revisá la conexión). Tocá “Recortar” para marcar los bordes a mano.', 1);
    else if (multi) say(`Listo. Encontré ${multi} documentos juntos y los separé.`);
    else if (none) say(none === 1 && list.length === 1 ? 'Listo. No vi bordes para recortar, así que dejé la foto entera.' : 'Listo. Donde no vi bordes dejé la foto entera.');
    else say(`Listo: ${cant(pages.length, 'página', 'páginas')}.`);
  });
}
for (const id of ['scam', 'scam2', 'sgal']) $(id).addEventListener('change', e => { add(e.target.files); e.target.value = ''; });
const dz = $('sdrop');
dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over'); });
dz.addEventListener('dragleave', () => dz.classList.remove('over'));
dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('over'); add(e.dataTransfer.files); });
document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length) add(f); });

/* ---------- Páginas ---------- */
function draw() {
  pdfCache = null; $('sbar').hidden = !pages.length; lock();
  const g = $('sgrid'); if (!pages.length) { g.innerHTML = '<p class="sempty">Lo que escanees aparece acá, en el orden del PDF.</p>'; return; }
  g.innerHTML = pages.map((p, i) => `<article class="spg" data-id="${p.id}">
    <button class="sth" type="button" data-a="crop" aria-label="Corregir el recorte de la página ${i + 1}"><img src="${p.out.thumb}" alt=""></button>
    <div class="sn"><b>${i + 1}</b><small>${Math.max(1, Math.round(p.out.blob.size / 1024))} KB</small><button type="button" class="sic del" data-a="del" aria-label="Borrar página ${i + 1}">${svg('del')}</button></div>
    <div class="srow"><button type="button" class="sic" data-a="up" aria-label="Mover antes"${i ? '' : ' disabled'}>${svg('up')}</button><button type="button" class="sic" data-a="down" aria-label="Mover después"${i < pages.length - 1 ? '' : ' disabled'}>${svg('down')}</button><button type="button" class="sic" data-a="rot" aria-label="Rotar">${svg('rot')}</button><button type="button" class="sic" data-a="crop" aria-label="Recortar">${svg('crop')}</button></div>
  </article>`).join('');
}
$('sgrid').addEventListener('click', e => {
  const b = e.target.closest('button[data-a]'); if (!b || busy) return;
  const i = pages.findIndex(p => p.id === +b.closest('.spg').dataset.id), p = pages[i], a = b.dataset.a;
  if (a === 'crop') { openEd(p); return; }
  if (a === 'up' && i > 0) [pages[i - 1], pages[i]] = [pages[i], pages[i - 1]];
  if (a === 'down' && i < pages.length - 1) [pages[i + 1], pages[i]] = [pages[i], pages[i + 1]];
  if (a === 'del') pages.splice(i, 1);
  if (a === 'rot') { p.rot = (p.rot + 90) % 360; say('Girando…'); job(async () => { await make(p); say(`Listo: ${cant(pages.length, 'página', 'páginas')}.`); draw(); }); return; }
  draw(); say(pages.length ? cant(pages.length, 'página.', 'páginas.') : '');
});

/* ---------- Corregir recortes: todos los de la foto a la vez ---------- */
let ed = null;      // {ph, big, k, items:[{p, q, mode}], sel}
const whole = ph => [[0, 0], [ph.w, 0], [ph.w, ph.h], [0, ph.h]], isWhole = (q, ph) => q.every((p, i) => S.dist(p, whole(ph)[i]) < 3);
function openEd(p) { job(async () => {
  const ph = p.ph, big = await S.full(ph), its = pages.filter(x => x.ph === ph).map(x => ({ p: x, q: (x.quad || whole(ph)).map(v => v.slice()), mode: x.mode }));
  ed = { ph, big, k: 1, items: its, sel: its.findIndex(x => x.p === p) }; $('sed').classList.add('on'); layout();
}); }
function layout() {
  if (!ed) return; edDraw(); const mw = Math.min(innerWidth - 44, 1000), mh = Math.max(180, innerHeight - $('sedtop').offsetHeight - $('sedbot').offsetHeight - 60), k = ed.k = Math.min(mw / ed.ph.w, mh / ed.ph.h), c = $('sedc'), r = Math.min(2, devicePixelRatio || 1);
  c.width = Math.round(ed.ph.w * k * r); c.height = Math.round(ed.ph.h * k * r); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(ed.big, 0, 0, c.width, c.height);
  $('sstage').style.width = ed.ph.w * k + 'px'; $('sstage').style.height = ed.ph.h * k + 'px'; edDraw();
}
addEventListener('resize', layout);
function edDraw() {
  const k = ed.k, pt = q => q.map(p => [p[0] * k, p[1] * k]);
  $('seds').innerHTML = ed.items.map((it, n) => { const P = pt(it.q), c = S.center(P), on = n === ed.sel; return `<polygon data-n="${n}" points="${P.map(p => p.join(',')).join(' ')}" class="${on ? 'on' : ''}"/>` + (ed.items.length > 1 ? `<g class="num${on ? ' on' : ''}" pointer-events="none"><circle cx="${c[0]}" cy="${c[1]}" r="13"/><text x="${c[0]}" y="${c[1] + 5}">${n + 1}</text></g>` : ''); }).join('')
    + (ed.items[ed.sel] ? pt(ed.items[ed.sel].q).map((p, i) => `<circle class="h" data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="13"/><circle class="t" data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="26"/>`).join('') : '');
  const it = ed.items[ed.sel]; $('sedMode').innerHTML = it ? MODES.map(([v, t]) => `<button type="button" data-m="${v}" class="${it.mode === v ? 'on' : ''}">${t}</button>`).join('') : '';
  $('sedDel').disabled = !it; $('sedHint').textContent = !ed.items.length ? 'No hay recortes. Tocá “+ Agregar” para marcar uno.' : ed.items.length > 1 ? 'Tocá un recorte para elegirlo y arrastrá sus esquinas.' : 'Arrastrá las esquinas hasta el borde del documento.';
}
function lens(p) {
  const L = $('slens'); if (!p) { L.hidden = true; return; } L.hidden = false; const x = L.getContext('2d'), W = L.width, z = Math.max(1, 2.6 * ed.k), s = W / 2 / z;   // lupa
  x.fillStyle = '#111'; x.fillRect(0, 0, W, W); x.drawImage(ed.big, p[0] - s / 2, p[1] - s / 2, s, s, 0, 0, W, W); x.strokeStyle = '#0a84ff'; x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2, W / 2 - 26); x.lineTo(W / 2, W / 2 + 26); x.moveTo(W / 2 - 26, W / 2); x.lineTo(W / 2 + 26, W / 2); x.stroke();
  const right = p[0] * ed.k < ed.ph.w * ed.k / 2; L.style.left = right ? 'auto' : '8px'; L.style.right = right ? '8px' : 'auto';
}
const eds = $('seds'); let drag = null;
eds.addEventListener('pointerdown', e => {
  const h = e.target.closest('[data-i]'), g = e.target.closest('[data-n]'), r = eds.getBoundingClientRect(), at = [(e.clientX - r.left) / ed.k, (e.clientY - r.top) / ed.k];
  if (h) { const i = +h.dataset.i, q = ed.items[ed.sel].q; drag = { i, off: [q[i][0] - at[0], q[i][1] - at[1]] }; lens(q[i]); }
  else if (g) { ed.sel = +g.dataset.n; drag = { i: -1, from: at, q0: ed.items[ed.sel].q.map(p => p.slice()) }; edDraw(); } else return;
  eds.setPointerCapture(e.pointerId); e.preventDefault();
});
eds.addEventListener('pointermove', e => {
  if (!drag) return; const r = eds.getBoundingClientRect(), at = [(e.clientX - r.left) / ed.k, (e.clientY - r.top) / ed.k], q = ed.items[ed.sel].q, cl = (x, y) => [Math.max(0, Math.min(ed.ph.w, x)), Math.max(0, Math.min(ed.ph.h, y))];
  if (drag.i >= 0) { q[drag.i] = cl(at[0] + drag.off[0], at[1] + drag.off[1]); lens(q[drag.i]); }
  else { let dx = at[0] - drag.from[0], dy = at[1] - drag.from[1]; if (!drag.mv && Math.hypot(dx, dy) * ed.k < 6) return; drag.mv = 1; const X = drag.q0.map(p => p[0]), Y = drag.q0.map(p => p[1]); dx = Math.max(-Math.min(...X), Math.min(ed.ph.w - Math.max(...X), dx)); dy = Math.max(-Math.min(...Y), Math.min(ed.ph.h - Math.max(...Y), dy)); ed.items[ed.sel].q = drag.q0.map(p => [p[0] + dx, p[1] + dy]); }
  edDraw();
});
const drop = () => { drag = null; lens(null); }; eds.addEventListener('pointerup', drop); eds.addEventListener('pointercancel', drop);
$('sedMode').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { ed.items[ed.sel].mode = b.dataset.m; edDraw(); } };
$('sedAdd').onclick = () => { const w = ed.ph.w, h = ed.ph.h; ed.items.push({ p: null, q: [[w * .3, h * .3], [w * .7, h * .3], [w * .7, h * .7], [w * .3, h * .7]], mode: 'auto' }); ed.sel = ed.items.length - 1; edDraw(); };
$('sedDel').onclick = () => { ed.items.splice(ed.sel, 1); ed.sel = Math.min(ed.sel, ed.items.length - 1); edDraw(); };
$('sedFull').onclick = () => { if (!ed.items.length) { ed.items.push({ p: null, q: whole(ed.ph), mode: 'auto' }); ed.sel = 0; } else ed.items[ed.sel].q = whole(ed.ph); edDraw(); };
const closeEd = () => { $('sed').classList.remove('on'); ed = null; lens(null); };
$('sedNo').onclick = closeEd;
$('sedOk').onclick = () => {
  const E = ed; closeEd(); say('Aplicando…');
  job(async () => {
    const mine = pages.filter(p => p.ph === E.ph), at = Math.max(0, pages.indexOf(mine[0])), keep = new Set(E.items.map(i => i.p)); let last = at - 1;
    for (const p of mine) if (!keep.has(p)) pages.splice(pages.indexOf(p), 1);
    for (const it of E.items) {
      const q = S.center(it.q) && isWhole(it.q, E.ph) ? null : fix(it.q), p = it.p || { id: ++uid, ph: E.ph, rot: 0 };
      if (!it.p || JSON.stringify(p.quad) !== JSON.stringify(q) || p.mode !== it.mode) { p.quad = q; p.mode = it.mode; await make(p); }
      if (!it.p) pages.splice(Math.min(pages.length, last + 1), 0, p); last = pages.indexOf(p);
    }
    draw(); say(pages.length ? `Listo: ${cant(pages.length, 'página', 'páginas')}.` : '');
  });
};
// si las esquinas quedaron cruzadas, las reacomoda
function fix(q) { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4]; s += Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])); } if (s === 4) return q; const c = S.center(q), o = q.slice().sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0])); let k = 0; o.forEach((p, i) => { if (p[0] + p[1] < o[k][0] + o[k][1]) k = i; }); return [0, 1, 2, 3].map(i => o[(k + i) % 4]); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ed) closeEd(); });

/* ---------- Armar el PDF ---------- */
$('ssize').addEventListener('change', () => { pdfCache = null; }); $('sjoin').addEventListener('change', () => { pdfCache = null; }); $('sfname').addEventListener('input', () => { pdfCache = null; });
function sheets() {        // frente y dorso de un DNI van juntos en la misma hoja
  const out = [], join = $('sjoin').checked; for (let i = 0; i < pages.length; i++) { const a = pages[i], b = pages[i + 1], land = p => p.out.w > p.out.h; if (join && a.out.kind === 'card' && b && b.out.kind === 'card' && land(a) && land(b)) { out.push([a, b]); i++; } else out.push([a]); } return out;
}
async function buildPDF() {
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0; const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  put(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10]));
  const f = v => v.toFixed(2), obj = (k, s) => { offs[k] = len; put(k + ' 0 obj\n' + s + '\nendobj\n'); }, size = $('ssize').value, sh = sheets(); let next = 3;
  const plan = sh.map(s => ({ page: next++, content: next++, ims: s.map(() => next++) }));
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, `<< /Type /Pages /Count ${plan.length} /Kids [${plan.map(p => p.page + ' 0 R').join(' ')}] >>`);
  for (let si = 0; si < plan.length; si++) {
    const pl = plan[si], ims = sh[si].map(p => p.out), a = ims[0], card = a.kind === 'card' && size !== 'fit'; let W, H, m = 18, cs = '';
    if (size === 'fit') { W = 595.28; H = W * (ims.length > 1 ? 1.4142 : a.h / a.w); m = ims.length > 1 ? 18 : 0; } else { [W, H] = SIZES[size]; if (!card && a.w > a.h) [W, H] = [H, W]; if (a.kind === 'doc' && Math.abs(a.h / a.w / (H / W) - 1) < .06) m = 0; }
    const two = ims.length > 1;
    ims.forEach((im, j) => {
      let x = m, y = m, w = W - 2 * m, h = H - 2 * m; if (card || two) { w = W * .62; x = (W - w) / 2; h = (H - 3 * m) / 2; y = j ? m : H - m - h; if (im.h > im.w) { h = H - 2 * m; y = m; } }
      const k = Math.min(w / im.w, h / im.h), dw = im.w * k, dh = im.h * k; cs += `q ${f(dw)} 0 0 ${f(dh)} ${f(x + (w - dw) / 2)} ${f(y + (h - dh) / 2)} cm /Im${j} Do Q\n`;
    });
    obj(pl.page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(W)} ${f(H)}] /Resources << /XObject << ${pl.ims.map((n, j) => `/Im${j} ${n} 0 R`).join(' ')} >> >> /Contents ${pl.content} 0 R >>`);
    obj(pl.content, `<< /Length ${cs.length} >>\nstream\n${cs}endstream`);
    for (let j = 0; j < ims.length; j++) { const b = new Uint8Array(await ims[j].blob.arrayBuffer()), k = pl.ims[j]; offs[k] = len; put(`${k} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${ims[j].w} /Height ${ims[j].h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${b.length} >>\nstream\n`); put(b); put('\nendstream\nendobj\n'); }
  }
  const xref = len; let t = `xref\n0 ${next}\n0000000000 65535 f \n`; for (let k = 1; k < next; k++) t += String(offs[k]).padStart(10, '0') + ' 00000 n \n';
  put(t + `trailer\n<< /Size ${next} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`); return new Blob(parts, { type: 'application/pdf' });
}
const fileName = () => (($('sfname').value || '').trim().replace(/[\\/:*?"<>|]+/g, '-') || 'escaneo') + '.pdf';
const peso = b => b < 1e6 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
async function getPDF() {
  if (pdfCache) return pdfCache; say('Armando el PDF…'); await tick();
  const blob = await buildPDF(), name = fileName(), c = { blob, name, file: new File([blob], name, { type: 'application/pdf' }), mb: peso(blob.size) };
  try { window.AsistiaLog && AsistiaLog.add({ tipo: 'escaneo', titulo: name, detalle: cant(pages.length, 'página', 'páginas') + ' · ' + c.mb, archivo: blob, nombreArchivo: name }); } catch (e) {}
  return pdfCache = c;
}
function save(pdf, tip) { const a = document.createElement('a'); a.href = URL.createObjectURL(pdf.blob); a.download = pdf.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); say(tip || `PDF listo: ${pdf.name} (${pdf.mb}).`); }
$('smake').addEventListener('click', () => job(async () => save(await getPDF())));
$('ssend').addEventListener('click', () => job(async () => {
  const pdf = await getPDF();
  if (navigator.canShare && navigator.share) {
    try { if (navigator.canShare({ files: [pdf.file] })) { await navigator.share({ files: [pdf.file] }); say('Enviado. ¡Listo!'); return; } }
    catch (e) { if (e && e.name === 'AbortError') { say('Envío cancelado.'); return; } if (e && e.name === 'NotAllowedError') { say('El PDF está listo: tocá WhatsApp otra vez para enviarlo.'); return; } }
  }
  save(pdf, `Se guardó “${pdf.name}” (${pdf.mb}). En WhatsApp abrí el chat, tocá el clip › Documento y elegilo.`);
}));
window.AsistiaEscaner = { pages, getPDF };
draw(); setTimeout(() => S.loadCV(), 1200);   // se va preparando solo mientras mirás la pantalla
})();
