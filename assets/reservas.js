/* Asistia · pantalla de Reservas. Los datos, los DNI y los modelos quedan solo en este navegador. */
(function () {
  const R = window.Reservas, $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- guardado ---------- */
  let dbp;
  const db = () => dbp || (dbp = new Promise((ok, no) => {
    const q = indexedDB.open('asistia-reservas', 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('modelos', { keyPath: 'id' }); q.result.createObjectStore('reservas', { keyPath: 'id' }); };
    q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
  }));
  const op = async (t, modo, f) => { const d = await db(); return new Promise((ok, no) => { const tx = d.transaction(t, modo), q = f(tx.objectStore(t)); tx.oncomplete = () => ok(q && q.result); tx.onerror = tx.onabort = () => no(tx.error); }); };

  /* ---------- formulario ---------- */
  const MODS = window.ReservasModelos;
  const nueva = m => ({ id: 'rv' + Date.now(), modelo: m, ts: Date.now(), g: Object.fromEntries(Object.keys(MODS[m].grupos).map(k => [k, [persona(m, k)]])), d: MODS[m].nuevo() });
  const persona = (m, k) => { const n = MODS[m].grupos[k].nuevo; return n ? n() : {}; };
  let X = nueva(Object.keys(MODS)[0]), mods = {}, todas = [], tg, doc;
  const M = () => MODS[X.modelo], on = k => M().on(X.d, k);
  const ver = o => (!o.doc || o.doc === doc) && (!o.si || on(o.si));
  const campos = () => M().secs.flatMap(s => Array.isArray(s) ? s[1].map(c => [c, s]) : []);

  function campo(c, val, pre, sec) {
    const [k, et, an = '', o = {}] = c, id = pre + k, at = `id="${id}" data-k="${id}"`, vi = `data-si="${o.si || ''}" data-doc="${o.doc || ''}"`;
    if (an === 'ck') return `<label class="ck" ${vi}><input type="checkbox" ${at} ${val ? 'checked' : ''}>${esc(et)}</label>`;
    const ops = o.op && o.op.map(x => Array.isArray(x) ? x : [x, x]);
    const inp = o.op ? `<select ${at}>${ops.map(x => `<option value="${esc(x[0])}" ${x[0] === (val || '') ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</select>`
      : o.area ? `<textarea ${at}>${esc(val)}</textarea>` : `<input ${at} type="${o.tipo || 'text'}" value="${esc(val)}" ${o.n ? 'inputmode="decimal"' : ''} placeholder="${esc(o.pista)}" ${o.calc ? 'readonly tabindex="-1"' : ''}>`;
    return `<label class="rf ${an}" ${vi}><span>${esc(et)}${o.opc ? ' <i>(opcional)</i>' : ''}</span>${inp}<small data-v="${id}"></small></label>`;
  }
  const bloque = (k, G) => { const l = X.g[k]; return `<section class="rs" data-si="${G.si || ''}" data-doc="${G.doc || ''}"><h2>${G.t}</h2>${l.map((p, i) => `<div class="pers"><div class="ph1"><b>${l.length > 1 ? G.t + ' ' + (i + 1) : ''}</b>${i ? `<button type="button" class="lnk" data-qp="${k}:${i}">Quitar</button>` : ''}<label class="btn dni"><span>Leer DNI (frente)</span><input type="file" accept="image/*,.pdf" data-dni="${k}:${i}"></label></div><div class="rg">${G.campos.map(c => campo(c, p[c[0]], k + i + '_')).join('')}</div></div>`).join('')}<p style="margin:14px 0 0"><button type="button" class="btn" data-mp="${k}">+ Otro ${G.t.toLowerCase()}</button></p></section>`; };
  function pintar() {
    if (!M().docs.some(x => x[0] === doc)) doc = M().docs[0][0];
    $('rF').innerHTML = M().secs.map(s => Array.isArray(s) ? `<section class="rs" data-si="${s[3] || ''}" data-doc="${s[2] || ''}"><h2>${s[0]}</h2><div class="rg">${s[1].map(c => campo(c, X.d[c[0]], '')).join('')}</div></section>` : bloque(s.g, M().grupos[s.g])).join('');
    $('rDocs').hidden = M().docs.length < 2; $('rDocs').innerHTML = M().docs.map(x => `<button type="button" data-d="${x[0]}" aria-pressed="${x[0] === doc}">${x[1]}</button>`).join('');
    verModelo(); actualizar();
  }

  /* ---------- de los datos al formulario ---------- */
  function sinCargar() {
    const f = [];
    Object.entries(M().grupos).forEach(([k, G]) => { if (!ver(G)) return; const l = X.g[k], v = l.length > 1; l.forEach((p, i) => G.campos.forEach(c => { const o = c[3] || {}; if (o.opc || !ver(o) || String(p[c[0]] || '').trim()) return; f.push([k + i + '_' + c[0], G.t + (v ? ' ' + (i + 1) : '') + ': ' + c[1].split(' (')[0].toLowerCase().replace(/^(dni|cuil)(.*cuit)?/, z => z.toUpperCase())]); })); });
    return f;
  }
  let ult = null;
  function actualizar() {
    document.querySelectorAll('#rF [data-si]').forEach(e => { e.hidden = !ver({ si: e.dataset.si, doc: e.dataset.doc }); });
    const r = M().valores(X, doc), mod = mods[doc], ET = {}; campos().forEach(([c]) => { ET[c[0]] = c; });
    Object.values(ET).forEach(c => { const o = c[3] || {}, s = document.querySelector(`#rF [data-v="${c[0]}"]`), h = r.hint && r.hint[c[0]]; if (s) s.textContent = h != null ? h : o.ver && X.d[c[0]] ? o.ver(X.d[c[0]]) : ''; });
    Object.entries(r.calc || {}).forEach(([k, v]) => { $(k).value = v; });
    $('rAv').innerHTML = r.av.map(a => '<li>' + esc(a) + '</li>').join('');
    if (!mod) { ult = null; $('rEst').textContent = 'Falta cargar el modelo'; $('rBajar').disabled = true; $('rFal').hidden = true; $('rVista').textContent = 'Cuando cargues el modelo de Word, acá vas a ver cómo queda.'; return; }
    ult = R.completar(mod.xml, r.v, r.si, Object.fromEntries(Object.entries(X.g).map(([k, l]) => [k, l.length])));
    const NOMF = M().faltan;
    const f = sinCargar(); ult.faltan.forEach(k => { const [c, t] = NOMF[k] || [k, ET[k] ? ET[k][1] : k]; if (!f.some(x => x[0] === c)) f.push([c, t]); });
    $('rBajar').disabled = false; $('rEst').textContent = f.length ? 'Para completar' : 'Está completa';
    $('rFal').hidden = !f.length; $('rFal').querySelector('summary').textContent = f.length === 1 ? 'Falta 1 dato' : 'Faltan ' + f.length + ' datos';
    $('rFal').querySelector('div').innerHTML = f.map(x => `<button type="button" data-ir="${x[0]}">${esc(x[1])}</button>`).join('');
    const top = $('rVista').scrollTop;
    $('rVista').innerHTML = ult.vista.map(p => '<p>' + p.map(([t, c]) => c ? `<mark class="${c}">${esc(t)}</mark>` : esc(t)).join('') + '</p>').join(''); $('rVista').scrollTop = top;
  }
  const gente = x => Object.values(x.g).flat();
  const titulo = x => [x.d.iCalle, x.d.iNumero].filter(Boolean).join(' ') || (gente(x).map(p => p.nombre).find(Boolean) || '');
  const vacia = x => !titulo(x) && !x.d.precio && !x.d.reserva && !x.d.alquiler && !gente(x).some(p => p.dni);
  function lista() {
    const l = todas.filter(x => x.id !== X.id); l.push(X); l.sort((a, b) => b.ts - a.ts);
    $('rSel').innerHTML = l.map(x => `<option value="${x.id}" ${x.id === X.id ? 'selected' : ''}>${esc((titulo(x) || 'Nueva') + ' · ' + MODS[x.modelo].nombre)}</option>`).join('');
  }
  async function guardar() {
    clearTimeout(tg); if (vacia(X)) return; X.ts = Date.now();
    try { await op('reservas', 'readwrite', s => s.put(X)); todas = todas.filter(x => x.id !== X.id).concat(X); lista(); }
    catch (e) { $('rEst').textContent = 'No se pudo guardar en este navegador'; }
  }
  $('rF').addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return; const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value, m = k.match(/^([a-z]+)(\d+)_(\w+)$/);
    if (m && X.g[m[1]]) X.g[m[1]][m[2]][m[3]] = val; else X.d[k] = val;
    actualizar(); clearTimeout(tg); tg = setTimeout(guardar, 500);
  });
  addEventListener('pagehide', guardar);
  $('rF').addEventListener('click', e => {
    const mp = e.target.dataset.mp, qp = e.target.dataset.qp;
    if (mp) { X.g[mp].push(persona(X.modelo, mp)); pintar(); guardar(); }
    if (qp) { const [k, i] = qp.split(':'); X.g[k].splice(+i, 1); pintar(); guardar(); }
  });
  $('rF').addEventListener('change', async e => {
    if (e.target.dataset.dni == null) return; const id = e.target.dataset.dni, [gk, i] = id.split(':'), f = e.target.files[0], sp = e.target.previousElementSibling, x = X; if (!f) return;
    sp.textContent = 'Leyendo…';
    try {
      const r = await leerFoto(f); const p = X.g[gk] && X.g[gk][i]; if (x !== X || !p) return;
      if (!r) { sp.textContent = 'No se pudo leer: probá con una foto más nítida'; return; }
      const na = (r.nac || '').match(/^(\d\d)\/(\d\d)\/(\d{4})$/);
      Object.assign(p, { nombre: r.nombre, dni: r.dni, trato: r.sexo || p.trato, cuil: r.cuil || p.cuil, nac: na ? na[3] + '-' + na[2] + '-' + na[1] : p.nac }); pintar(); guardar();
      if (r.cuil) { const s = document.querySelector(`[data-v="${gk + i}_cuil"]`); s.textContent = r.cuilSeguro ? 'Leído del DNI' : 'Calculado: verificalo'; s.className = r.cuilSeguro ? '' : 'ojo'; }
      document.querySelector(`[data-dni="${id}"]`).previousElementSibling.textContent = 'DNI leído ✓';
    } catch (err) { sp.textContent = 'No se pudo leer. Probá de nuevo'; console.warn(err); }
  });
  $('rFal').addEventListener('click', e => { const el = e.target.dataset.ir && $(e.target.dataset.ir); if (el) { el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); } });
  $('nLista').innerHTML = Object.entries(MODS).map(([k, m]) => `<button type="button" class="btn" data-n="${k}">${esc(m.nombre)}<small>${esc(m.oficina)}</small></button>`).join('');
  $('rNueva').onclick = () => $('nD').showModal();
  $('nD').onclick = async e => { const b = e.target.closest('[data-n]'), k = b && b.dataset.n; if (k) { await guardar(); X = nueva(k); doc = null; pintar(); lista(); } if (k || e.target === $('nD') || e.target.id === 'nX') $('nD').close(); };
  $('rDocs').onclick = e => { if (e.target.dataset.d) { doc = e.target.dataset.d; pintar(); $('rVista').scrollTop = 0; } };
  $('rSel').onchange = async e => { const id = e.target.value; await guardar(); X = todas.find(x => x.id === id) || X; pintar(); lista(); };
  $('rBorrar').onclick = async () => { if (!confirm('¿Borrar esta reserva? No se puede recuperar.')) return; clearTimeout(tg); await op('reservas', 'readwrite', s => s.delete(X.id)); todas = todas.filter(x => x.id !== X.id); X = todas.sort((a, b) => b.ts - a.ts)[0] || nueva(X.modelo); pintar(); lista(); };
  $('rBajar').onclick = async () => {
    actualizar(); await guardar(); const b = await R.generar(mods[doc], ult.xml), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = (M().docs.find(x => x[0] === doc)[1] + ' - ' + (titulo(X) || 'sin direccion')).replace(/[\\/:*?"<>|]/g, '-') + '.docx'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  };

  /* ---------- lectura del DNI (código de barras), en esta compu ---------- */
  const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error('No se pudo cargar el lector')); document.head.append(s); });
  async function leerFoto(f) {
    if (!(window.ZXingWASM || {}).readBarcodes) await script('https://cdn.jsdelivr.net/npm/zxing-wasm@2.1.0/dist/iife/reader/index.js');
    const img = f;
    if (/pdf$/i.test(f.type || f.name)) {
      if (!window.pdfjsLib) { await script('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; }
      const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
      for (let i = 1; i <= Math.min(pdf.numPages, 4); i++) { const pg = await pdf.getPage(i), vp = pg.getViewport({ scale: 3 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; const g = c.getContext('2d'); await pg.render({ canvasContext: g, viewport: vp }).promise; const r = await barras(g.getImageData(0, 0, c.width, c.height)); if (r) return r; }
      return null;
    }
    const r = await barras(img); if (r) return r;
    /* foto torcida: la endereza de a poco y vuelve a probar */
    const b = await createImageBitmap(f), k = Math.min(1, 2600 / Math.max(b.width, b.height)), w = b.width * k, h = b.height * k, L = Math.ceil(Math.hypot(w, h));
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    for (const a of [4, -4, 8, -8, 12, -12, 16, -16]) {
      c.width = c.height = L; g.fillStyle = '#fff'; g.fillRect(0, 0, L, L); g.translate(L / 2, L / 2); g.rotate(a * Math.PI / 180); g.drawImage(b, -w / 2, -h / 2, w, h);
      const q = await barras(g.getImageData(0, 0, L, L)); if (q) return q;
    }
    return null;
  }
  async function barras(x) {
    const l = await ZXingWASM.readBarcodes(x, { formats: ['PDF417'], tryHarder: true, tryRotate: true, tryInvert: false, maxNumberOfSymbols: 4 });
    for (const b of l) { const r = R.leerDni(b.text); if (r) return r; } return null;
  }

  /* ---------- modelos de Word ---------- */
  function verModelo() {
    const D = M().docs, no = D.filter(x => !mods[x[0]]); $('modBox').classList.toggle('falta', !!no.length); $('modT').textContent = M().nombre + ' · ' + M().oficina;
    $('modS').textContent = no.length ? 'Falta cargar: ' + no.map(x => x[1].toLowerCase()).join(' y ') + '. Se hace una sola vez y queda en esta compu.' : 'Modelo' + (D.length > 1 ? 's cargados' : ' cargado') + ' en esta compu'; $('modB').firstElementChild.textContent = no.length ? 'Cargar modelos' : 'Cambiar modelo';
  }
  /* cada archivo dice qué formulario es; si se volvió a guardar desde Word, se lo reconoce por sus espacios */
  async function meter(f) {
    const m = await R.abrir(f), marca = (m.zip.comment || '').replace('asistia:', ''), T = Object.values(MODS).flatMap(x => x.docs), c = R.campos(m.xml);
    const t = T.find(x => x[0] === marca) || M().docs.find(x => c.has(x[2])) || T.find(x => c.has(x[2])); if (!t) throw new Error('«' + f.name + '» no tiene los espacios preparados. Usá los archivos «Modelo CRM».');
    mods[t[0]] = m; return t[0];
  }
  $('modF').onchange = async e => {
    const l = [...e.target.files], mal = []; e.target.value = '';
    for (const f of l) try { const id = await meter(f); await op('modelos', 'readwrite', s => s.put({ id, nombre: f.name, archivo: f })); } catch (err) { mal.push(err.message); }
    verModelo(); actualizar(); if (mal.length) $('modS').textContent = mal.join(' ');
  };
  (async () => {
    try { todas = ((await op('reservas', 'readonly', s => s.getAll())) || []).filter(x => x.g && MODS[x.modelo]); for (const m of await op('modelos', 'readonly', s => s.getAll())) try { mods[m.id] = await R.abrir(m.archivo); } catch (e) { } } catch (e) { }
    if (todas.length) X = todas.sort((a, b) => b.ts - a.ts)[0]; pintar(); lista();
  })();
})();
