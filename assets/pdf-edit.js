/* Asistia · Editor de páginas PDF: cambiar textos que ya están, agregar, tapar, resaltar.
   El texto viejo se borra de verdad del archivo (MuPDF, licencia AGPL: https://mupdf.com). Todo corre en el navegador. */
window.PdfEdit = ({ srcs, renderPage, total, say, onDone }) => {
const $ = id => document.getElementById(id), { rgb, degrees, BlendMode } = PDFLib;
const CDN = 'https://cdn.jsdelivr.net/', LH = 1.2;
const gh = (repo, f) => s => `${CDN}gh/${repo}/${f}-${['Regular', 'Bold', 'Italic', 'BoldItalic'][s]}.ttf`;
const FONTS = {
  arial: { n: 'Arial', css: 'Arial, Helvetica, sans-serif', std: ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique'] },
  times: { n: 'Times New Roman', css: '"Times New Roman", Times, serif', std: ['Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic'] },
  calibri: { n: 'Calibri', css: 'AsCalibri, Calibri, Carlito, sans-serif', fam: 'AsCalibri', url: gh('google/fonts@main/ofl/carlito', 'Carlito') },
  opensans: { n: 'Open Sans', css: 'AsOpenSans, "Open Sans", sans-serif', fam: 'AsOpenSans', url: gh('googlefonts/opensans@main/fonts/ttf', 'OpenSans') },
  montserrat: { n: 'Montserrat', css: 'AsMontserrat, Montserrat, sans-serif', fam: 'AsMontserrat', url: gh('JulietaUla/Montserrat@v7.222/fonts/ttf', 'Montserrat') },
  lato: { n: 'Lato', css: 'AsLato, Lato, sans-serif', fam: 'AsLato', url: gh('google/fonts@main/ofl/lato', 'Lato') },
  poppins: { n: 'Poppins', css: 'AsPoppins, Poppins, sans-serif', fam: 'AsPoppins', url: gh('google/fonts@main/ofl/poppins', 'Poppins') },
  courier: { n: 'Courier', css: '"Courier New", Courier, monospace', std: ['Courier', 'Courier-Bold', 'Courier-Oblique', 'Courier-BoldOblique'] }
};
const top = s => s.top || s.size * .95, bot = s => s.bot || s.size * .25;   // alto de lo que hay que tapar
const st = a => (a.b ? 1 : 0) + (a.i ? 2 : 0);
const tick = () => new Promise(r => setTimeout(r));
const rad = d => d * Math.PI / 180;

/* ---------- Letras ---------- */
const ttf = {};
function face(key, s) {
  const f = FONTS[key]; if (!f.url) return Promise.resolve(null); const id = key + s;
  return ttf[id] || (ttf[id] = (async () => { const r = await fetch(f.url(s)); if (!r.ok) throw new Error('letra'); const b = await r.arrayBuffer(), ff = new FontFace(f.fam, b.slice(0), { weight: s & 1 ? '700' : '400', style: s & 2 ? 'italic' : 'normal' }); await ff.load(); document.fonts.add(ff); return new Uint8Array(b); })().catch(e => { delete ttf[id]; return null; }));
}
const meas = document.createElement('canvas').getContext('2d');
const setF = a => { meas.font = `${a.i ? 'italic ' : ''}${a.b ? 700 : 400} 100px ${FONTS[a.font].css}`; };
const lineW = (a, t) => { setF(a); return meas.measureText(t).width * a.size / 100; };
const nsp = t => (t.match(/ /g) || []).length;
const width = a => Math.max(...a.text.split('\n').map(t => lineW(a, t) + (a.ws || 0) * nsp(t)));   // ws: espacio extra entre palabras (texto justificado)
const baseOf = a => { setF(a); const m = meas.measureText('Hg'), as = m.fontBoundingBoxAscent / 100, de = m.fontBoundingBoxDescent / 100; if (!ed) return ((LH - as - de) / 2 + as) * a.size; const px = a.size * ed.S, A = Math.round(as * px), D = Math.round(de * px); return (Math.floor((px * LH - A - D) / 2) + A) / ed.S; };
function guess(name, serif) {
  const n = (name || '').toLowerCase(); let k = serif ? 'times' : 'arial';
  for (const [re, v] of [[/calibri|carlito/, 'calibri'], [/montserrat|gotham/, 'montserrat'], [/open ?sans|segoe|verdana|noto ?sans|roboto|tahoma/, 'opensans'], [/lato/, 'lato'], [/poppins/, 'poppins'], [/courier|mono|consol/, 'courier'], [/times|georgia|garamond|cambria|book|palatino|minion|roman/, 'times'], [/arial|helvet|liberation ?sans/, 'arial']]) if (re.test(n)) { k = v; break; }
  return { font: k, b: /bold|black|heavy|demi/.test(n), i: /ital|obliq/.test(n) };
}

/* ---------- Leer los textos de la página ---------- */
async function segments(p, pg) {
  if (p.segs) return p.segs;
  const tc = await pg.getTextContent(), out = []; let gapSp = false;
  for (const it of tc.items) {
    if (!it.str) continue; if (!it.str.trim()) { gapSp = true; continue; }
    const t = it.transform, size = Math.hypot(t[2], t[3]) || Math.hypot(t[0], t[1]), ang = Math.atan2(t[1], t[0]), c = Math.cos(ang), s = Math.sin(ang); if (size < 2) continue;
    const u = t[4] * c + t[5] * s, v = -t[4] * s + t[5] * c, L = out[out.length - 1];
    if (L && L.fn === it.fontName && Math.abs(L.ang - ang) < .02 && Math.abs(L.v - v) < size * .15 && Math.abs(L.size - size) < .4 && u - (L.u + L.w) < size * 1.6 && u - (L.u + L.w) > -size * .4) {
      if ((gapSp || u - (L.u + L.w) > size * .14) && !/\s$/.test(L.text) && !/^\s/.test(it.str)) L.text += ' '; L.text += it.str; L.w = u + it.width - L.u;
    } else {
      let name = ''; try { const o = pg.commonObjs.get(it.fontName); name = o && o.name || ''; } catch (e) {}
      out.push(Object.assign({ text: it.str, x: t[4], y: t[5], u, v, ang, size, w: it.width, fn: it.fontName }, guess(name, /serif/.test((tc.styles[it.fontName] || {}).fontFamily) && !/sans/.test((tc.styles[it.fontName] || {}).fontFamily))));
    }
    gapSp = false;
  }
  return p.segs = runs(out);
}
// renglones formados por varios pedazos (ej. una palabra en negrita en el medio)
function runs(segs) {
  segs.forEach((s, k) => { s.k = k; s.text = s.text.replace(/\s+$/, ''); s.next = -1; });
  for (const s of segs) { let best = 1e9; for (const o of segs) { if (o === s || Math.abs(o.ang - s.ang) > .02 || Math.abs(o.v - s.v) > s.size * .25) continue; const g = o.u - (s.u + s.w); if (g > -s.size * .4 && g < s.size * 1.6 && o.u > s.u && g < best) { best = g; s.next = o.k; } } }
  return segs;
}
// qué letra se parece más a un renglón escaneado: dibuja cada palabra con varias letras y compara la forma
const lk = document.createElement('canvas'), lx = lk.getContext('2d', { willReadFrequently: true });
function looks(c, q) {
  const gray = (g, x, y, w, h) => { const d = g.getImageData(x, y, w, h).data, v = new Float32Array(w * h); let lo = 255, hi = 0; for (let i = 0; i < v.length; i++) { const a = v[i] = d[i * 4] * .3 + d[i * 4 + 1] * .6 + d[i * 4 + 2] * .1; if (a < lo) lo = a; if (a > hi) hi = a; } const z = Math.max(30, hi - lo); for (let i = 0; i < v.length; i++) v[i] = (hi - v[i]) / z; return v; };
  const src = c.getContext('2d'), fams = ['arial', 'times', 'calibri'], cost = fams.map(() => 0), all = [];
  for (const o of q) {
    const x = o.bbox.x0, y = o.bbox.y0, w = Math.max(3, o.bbox.x1 - x), h = Math.max(3, o.bbox.y1 - y), G = gray(src, x, y, w, h), row = fams.map(font => [0, 1].map(b => {
      lx.font = `${b ? 700 : 400} 100px ${FONTS[font].css}`; const m = lx.measureText(o.text), mw = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, mh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      lk.width = w; lk.height = h; lx.fillStyle = '#fff'; lx.fillRect(0, 0, w, h); lx.setTransform(w / mw, 0, 0, h / mh, 0, 0); lx.fillStyle = '#000'; lx.font = `${b ? 700 : 400} 100px ${FONTS[font].css}`; lx.fillText(o.text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); lx.setTransform(1, 0, 0, 1, 0, 0);
      const R = gray(lx, 0, 0, w, h); let e = 0, n = 1; for (let i = 0; i < R.length; i++) { e += Math.abs(R[i] - G[i]); n += G[i]; } return { e: e / n + Math.abs(Math.log(mw / mh * h / w)) * 2, px: w / mw * 100 };
    })); all.push(row); row.forEach((z, i) => { cost[i] += Math.min(z[0].e, z[1].e) * o.text.length; });
  }
  const f = cost.indexOf(Math.min(...cost)), z = q.map((o, i) => { const b = all[i][f][1].e < all[i][f][0].e, r = all[i][f][b ? 1 : 0]; return { font: fams[f], b, px: r.px, n: o.text.length }; }), long = z.filter(a => a.n > 2), P = (long.length ? long : z).map(a => a.px).sort((a, b) => a - b);
  return { words: z.map(a => ({ font: a.font, b: a.b })), px: P[P.length >> 1] };
}
async function ocr(p) {      // página escaneada: lee el texto de la imagen
  if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = CDN + 'npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const { c } = await renderPage(p, 1900), vp = (await srcs[p.s].js.getPage(p.i + 1)).getViewport({ scale: 1, rotation: total(p) }), k = vp.width / c.width, ang = rad(total(p)), co = Math.cos(ang), si = Math.sin(ang);
  const w = await Tesseract.createWorker('spa', 1, { logger: m => { if (m.status === 'recognizing text') say2(`Leyendo el texto… ${Math.round(m.progress * 100)} %`); } });
  await w.setParameters({ tessedit_pageseg_mode: '11' }); await Promise.all(['arial', 'times', 'calibri'].flatMap(f => [0, 1].map(s => face(f, s))));
  const { data } = await w.recognize(c); await w.terminate(); const out = [];
  for (const l of data.lines || []) {
    const ws = (l.words || []).filter(x => x.confidence > 35 && x.text.trim()); if (!ws.length) continue; let g = [ws[0]]; const gs = [g], h = l.bbox.y1 - l.bbox.y0;
    for (const x of ws.slice(1)) { if (x.bbox.x0 - g[g.length - 1].bbox.x1 > h * 1.8) gs.push(g = [x]); else g.push(x); }
    for (const q of gs) {
      const text = q.map(x => x.text).join(' '), x0 = q[0].bbox.x0, x1 = q[q.length - 1].bbox.x1, y0 = Math.min(...q.map(x => x.bbox.y0)), y1 = Math.max(...q.map(x => x.bbox.y1)), up = /[A-ZÁÉÍÓÚÑbdfhklt0-9]/.test(text), dn = /[gjpqy,;]/.test(text);
      const size = (y1 - y0) * k / ((up ? .72 : .52) + (dn ? .2 : 0)), by = y1 - (dn ? .2 * size / k : 0), [x, y] = vp.convertToPdfPoint(x0 * k, by * k); if (size < 4 || size > 90) continue;
      const f = guess('', false), sg = Object.assign({ text, x, y, u: x * co + y * si, v: -x * si + y * co, ang, size: Math.round(size * 2) / 2, w: (x1 - x0) * k, top: (by - y0 + 1.5) * k, bot: (y1 - by + 1.5) * k, ocr: 1 }, f);
      const lo = looks(c, q); if (Math.abs(Math.log(lo.px * k / sg.size)) < .25) sg.size = Math.round(lo.px * k * 4) / 4;
      sg.words = q.map((o, i) => Object.assign({ t: o.text, x0: (o.bbox.x0 - x0) * k, x1: (o.bbox.x1 - x0) * k }, lo.words[i]));
      const n = {}; sg.words.forEach(o => { const id = o.font + '|' + (o.b ? 1 : ''); n[id] = (n[id] || 0) + o.t.length; }); const [bf, bb] = Object.keys(n).sort((a, b) => n[b] - n[a])[0].split('|'); sg.font = bf; sg.b = !!bb; out.push(sg);
    }
  }
  return p.segs = runs(out);
}

/* ---------- Colores ---------- */
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const unhex = h => rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
function sample(c, pts) {        // color de fondo y de la letra dentro de una zona de la página dibujada
  const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x = Math.max(0, Math.floor(Math.min(...X))), y = Math.max(0, Math.floor(Math.min(...Y))), w = Math.max(1, Math.min(c.width - x, Math.ceil(Math.max(...X)) - x)), h = Math.max(1, Math.min(c.height - y, Math.ceil(Math.max(...Y)) - y));
  const d = c.getContext('2d').getImageData(x, y, w, h).data, cnt = {}; let top = 0, bg = [255, 255, 255];
  for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3, o = cnt[k] || (cnt[k] = [0, 0, 0, 0]); o[0]++; o[1] += d[i]; o[2] += d[i + 1]; o[3] += d[i + 2]; if (o[0] > top) { top = o[0]; bg = o; } }
  if (bg.length === 4) bg = bg.slice(1).map(v => v / bg[0]);
  const far = []; for (let i = 0; i < d.length; i += 4) { const e = Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]); if (e > 40) far.push([e, i]); }
  far.sort((a, b) => b[0] - a[0]); const n = Math.max(1, Math.round(far.length * .12)); let ink = [0, 0, 0]; if (far.length) { far.slice(0, n).forEach(([, i]) => { ink[0] += d[i]; ink[1] += d[i + 1]; ink[2] += d[i + 2]; }); ink = ink.map(v => v / n); if (Math.max(...ink) < 62) ink = [0, 0, 0]; }
  return { bg: hex(bg), ink: hex(ink) };
}
// rectángulo girado: esquinas en puntos del PDF
const quad = (x, y, r, x0, y0, x1, y1) => { const c = Math.cos(r), s = Math.sin(r); return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]); };
function fromSeg(s, c, vpC) {
  const q = quad(s.x, s.y, s.ang, 0, -s.size * .24, s.w, s.size * .95).map(p => vpC.convertToViewportPoint(...p)), col = sample(c, q);
  return { t: 'txt', k: s.k, src: { x: s.x, y: s.y, ang: s.ang, size: s.size, w: s.w, ocr: s.ocr, words: s.words, top: s.top, bot: s.bot, text: s.text, font: s.font, b: s.b, i: s.i }, text: s.text, x: s.x, y: s.y, r: s.ang * 180 / Math.PI, size: Math.round(s.size * 10) / 10, font: s.font, b: s.b, i: s.i, color: col.ink, ink: col.ink, bg: col.bg, al: 0 };
}
const same = a => a.src && a.text === a.src.text && a.font === a.src.font && !!a.b === !!a.src.b && !!a.i === !!a.src.i && a.color === a.ink && Math.abs(a.size - a.src.size) < .11 && !a.moved;
// hoja escaneada: reescribe solo las palabras que cambiaron y deja el resto del renglón como está
function eff(a) {
  const s = a.src; if (!s || !s.words || a.moved || !a.text || /\n/.test(a.text) || a.font !== s.font || !!a.b !== !!s.b || !!a.i !== !!s.i || a.color !== a.ink || Math.abs(a.size - s.size) > .11) return a;
  const o = s.words, n = a.text.trim().split(/\s+/), L = o.length, N = n.length; let p = 0, q = 0; while (p < L && p < N && o[p].t === n[p]) p++; while (q < L - p && q < N - p && o[L - 1 - q].t === n[N - 1 - q]) q++;
  const st0 = o[Math.min(p, L - 1)], x0 = p < L ? o[p].x0 : o[L - 1].x1 + s.size * .25, z = Object.assign({}, a, { font: st0.font, b: st0.b, text: n.slice(p, N - q).join(' ') });
  if (q) { const lim = o[L - q].x0, e = x0 + (z.text ? width(z) : 0); if (!z.text || e > lim - s.size * .12 || e < lim - s.size * .9) { const tail = o.slice(L - q), cut = N - q; q = 0; z.text = n.slice(p).join(' '); z.parts = [{ t: n.slice(p, cut).join(' '), b: z.b }]; for (const w of tail) { const g = z.parts[z.parts.length - 1]; if (!g.t) { g.t = w.t; g.b = w.b; } else if (!!g.b === !!w.b) g.t += ' ' + w.t; else { g.t += ' '; z.parts.push({ t: w.t, b: w.b }); } } } }
  const x1 = q ? o[L - q].x0 - s.size * .12 : Math.max(x0, o[L - 1].x1), c = Math.cos(s.ang), d = Math.sin(s.ang); if (z.text) setF(z); const lb = z.text ? -meas.measureText(z.text).actualBoundingBoxLeft * a.size / 100 : 0, xt = p < L ? x0 - lb : x0; z.x = a.x + xt * c; z.y = a.y + xt * d; z.src = Object.assign({}, s, { x: s.x + x0 * c, y: s.y + x0 * d, w: x1 - x0 }); return z;
}
// si un pedazo se alarga o se acorta, corre los que siguen en el mismo renglón
function reflow(items, segs, k, mk) {
  if (k == null || !segs[k]) return items; let h = segs.findIndex(s => s.next === k), head = k; const seen = new Set([k]); while (h >= 0 && !seen.has(h)) { seen.add(h); head = h; h = segs.findIndex(s => s.next === head); }
  const R = [], done = new Set(); for (let j = head; j >= 0 && !done.has(j); j = segs[j].next) { done.add(j); R.push(segs[j]); }
  const find = s => items.find(x => x.k === s.k), nat = (s, a) => { const z = a || s; return lineW(z, z.text); };
  if (!R.some(s => { const a = find(s); return a && !a.auto && !same(a); })) return items.filter(a => !(a.auto && R.some(s => s.k === a.k)));
  // ¿el renglón estaba justificado? entonces el largo nuevo se reparte entre los espacios
  const N0 = R.reduce((v, s) => v + nsp(s.text), 0), W = R.reduce((v, s) => v + s.w, 0), w0 = N0 ? (W - R.reduce((v, s) => v + nat(s), 0)) / N0 : 0, em = R[0].size, just = N0 > 2 && w0 > em * .03;
  const free = R.every(s => { const a = find(s); return !a || !a.moved && !/\n/.test(a.text); }), N1 = R.reduce((v, s) => { const a = find(s); return v + nsp(a ? a.text : s.text); }, 0);
  const ws = just && free && N1 ? Math.max(-em * .06, Math.min(w0 * 1.8 + em * .05, (W - R.reduce((v, s) => v + nat(s, find(s)), 0)) / N1)) : null;
  let acc = 0;
  for (const s of R) {
    let a = find(s); const own = nsp(s.text) ? Math.max(-em * .1, Math.min(em * .6, (s.w - nat(s)) / nsp(s.text))) : 0, dw = ws != null ? ws : own;
    if (!a && (Math.abs(acc) > .6 || ws != null && nsp(s.text) && Math.abs(ws - own) * nsp(s.text) > .6)) { a = mk(s); a.auto = 1; items.push(a); }
    if (!a) continue; if (a.auto && Math.abs(acc) <= .6 && (ws == null || Math.abs(ws - own) * nsp(s.text) <= .6)) { items.splice(items.indexOf(a), 1); continue; }
    a.ws = Math.abs(dw) < .01 ? 0 : dw; if (a.moved) continue; a.x = s.x + acc * Math.cos(s.ang); a.y = s.y + acc * Math.sin(s.ang); acc += (a.text ? width(a) : 0) - s.w;
  }
  return items;
}
/* ---------- Pantalla ---------- */
let ed = null;
const say2 = t => { $('edMsg').textContent = t || ''; };
const TIP = 'Tocá cualquier texto para cambiarlo.';
async function open(p, n) {
  $('ed').hidden = false; $('edN').textContent = n; $('layer').innerHTML = ''; $('edProps').hidden = false; $('edProps').classList.add('off'); say2('Abriendo la página…'); document.body.style.overflow = 'hidden';
  const pg = await srcs[p.s].js.getPage(p.i + 1), v1 = pg.getViewport({ scale: 1, rotation: total(p) }), W = innerWidth < 700 ? 680 : Math.min(980, innerWidth - 44), S = W / v1.width, dpr = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
  const { c, vp: vpC } = await renderPage(p, W * dpr), vp = pg.getViewport({ scale: S, rotation: total(p) }), cv = $('edCv');
  cv.width = c.width; cv.height = c.height; cv.style.width = vp.width + 'px'; cv.style.height = vp.height + 'px'; cv.getContext('2d').drawImage(c, 0, 0); $('stage').style.width = vp.width + 'px'; $('stage').style.height = vp.height + 'px';
  const segs = await segments(p, pg); ed = { p, vp, vpC, c, S, segs, items: p.ann.map(a => Object.assign({}, a)), sel: null, tool: '', hist: [], hi: -1, live: null };
  await Promise.all(ed.items.filter(a => a.t === 'txt').map(a => face(a.font, st(a)))); snap(); setTool(''); paint(); scanned();
  for (const k of new Set(segs.map(s => s.font + '|' + st(s)))) { const [f, s] = k.split('|'); face(f, +s); }
}
function scanned() { const no = !ed.segs.length; $('edOcr').hidden = !no; say2(no ? 'Esta página es una imagen (escaneada). Podés leer su texto para cambiarlo, o escribir encima.' : TIP); }
const snap = () => { ed.hist = ed.hist.slice(0, ed.hi + 1); ed.hist.push(ed.items.map(a => Object.assign({}, a))); if (ed.hist.length > 60) ed.hist.shift(); ed.hi = ed.hist.length - 1; btns(); };
const btns = () => { $('edUndo').disabled = ed.hi <= 0; $('edRedo').disabled = ed.hi >= ed.hist.length - 1; };
function go(d) { endLive(); const h = ed.hist[ed.hi + d]; if (!h) return; ed.hi += d; ed.items = h.map(a => Object.assign({}, a)); ed.sel = null; paint(); btns(); }
function place(el, x, y, up, r) { const [vx, vy] = ed.vp.convertToViewportPoint(x, y); el.style.left = vx + 'px'; el.style.top = vy - up * ed.S + 'px'; el.style.transformOrigin = `0 ${up * ed.S}px`; const d = total(ed.p) - r; el.style.transform = Math.abs(d % 360) > .05 ? `rotate(${d}deg)` : ''; }
function paint() {
  const L = { appendChild: e => ed.live ? $('layer').insertBefore(e, ed.live) : $('layer').appendChild(e) }; [...$('layer').children].forEach(e => { if (e !== ed.live) e.remove(); }); const used = new Set(ed.items.filter(a => a.k != null).map(a => a.k));
  for (const a of ed.items) if (a.src) { const d = document.createElement('div'), s = (ed.live && ed.live._a === a ? a : eff(a)).src; d.className = 'pt'; d.style.cssText = `background:${a.bg};width:${(s.w + s.size * .08) * ed.S}px;height:${(top(s) + bot(s)) * ed.S}px`; place(d, s.x - s.size * .04 * Math.cos(s.ang), s.y - s.size * .04 * Math.sin(s.ang), top(s), s.ang * 180 / Math.PI); L.appendChild(d); }
  for (const s of ed.segs) if (!used.has(s.k)) { const d = document.createElement('div'); d.className = 'sg'; d.dataset.k = s.k; d.style.width = s.w * ed.S + 'px'; d.style.height = s.size * 1.2 * ed.S + 'px'; place(d, s.x, s.y, s.size * .95, s.ang * 180 / Math.PI); L.appendChild(d); }
  for (const a of ed.items) { if (ed.live && ed.live._a === a) continue; const el = view(a); if (el) L.appendChild(el); } props();
}
function view(a) {
  if (a.t === 'txt' && !a.text && a !== ed.sel) return null; const el = document.createElement('div'); el.className = 'it ' + a.t + (a === ed.sel ? ' on' : ''); el._a = a; dress(el, eff(a)); return el;
}
function dress(el, a) {
  const S = ed.S;
  if (a.t === 'txt') { if (el !== ed.live) { if (a.parts) el.replaceChildren(...a.parts.map(g => { const e = document.createElement('span'); e.textContent = g.t; e.style.fontWeight = g.b ? 700 : 400; return e; })); else el.textContent = a.text; } el.style.font = `${a.i ? 'italic ' : ''}${a.b ? 700 : 400} ${a.size * S}px/${LH} ${FONTS[a.font].css}`; el.style.wordSpacing = (a.ws || 0) * S + 'px'; el.style.color = a.color; el.style.textAlign = ['left', 'center', 'right'][a.al || 0]; place(el, a.x, a.y, baseOf(a), a.r); return; }
  el.style.width = a.w * S + 'px'; el.style.height = a.h * S + 'px'; place(el, a.x, a.y, a.h, a.r);
  el.innerHTML = a.t === 'img' ? `<img src="${a.data}" alt="">` : a.t === 'lin' ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="0" y1="${a.dn ? 0 : 100}" x2="100" y2="${a.dn ? 100 : 0}" stroke="${a.color}" stroke-width="${1.5 * S}" vector-effect="non-scaling-stroke"/></svg>` : a.t === 'ok' || a.t === 'no' ? `<svg viewBox="0 0 24 24"><path d="${MARK[a.t]}" fill="none" stroke="${a.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>` : '';
  if (a.t === 'cov') el.style.background = a.color; if (a.t === 'hl') { el.style.background = a.color; el.style.opacity = .45; } if (a.t === 'box') el.style.boxShadow = `inset 0 0 0 ${1.5 * S}px ${a.color}`;
  if (a === ed.sel) { const h = document.createElement('i'); h.className = 'rz'; el.appendChild(h); }
}
const MARK = { ok: 'M4 13l5 5L20 6', no: 'M5 5l14 14M19 5L5 19' };
const elOf = a => [...$('layer').querySelectorAll('.it')].find(e => e._a === a);
function props() {
  const a = ed.sel; $('edProps').classList.toggle('off', !a); if (!a) return; const t = a.t === 'txt'; document.querySelectorAll('.ptx').forEach(e => { e.hidden = !t; }); $('pCol').parentElement.hidden = a.t === 'img'; if (t) { $('pFont').value = a.font; $('pSize').value = a.size; $('pB').classList.toggle('on', !!a.b); $('pI').classList.toggle('on', !!a.i); document.querySelectorAll('[data-al]').forEach(b => b.classList.toggle('on', +b.dataset.al === (a.al || 0))); } if (a.color) $('pCol').value = a.color;
}
function pick(a) { if (ed.sel === a) return; endLive(); ed.sel = a; paint(); }
// escribir directamente sobre la página
function live(a, all) {
  endLive(); ed.sel = a; paint(); const el = elOf(a); if (!el) return; ed.live = el; el.textContent = a.text; dress(el, a); paint(); el.contentEditable = 'plaintext-only'; if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true'; el.classList.add('ed'); el.focus({ preventScroll: true });
  const s = getSelection(), r = document.createRange(); r.selectNodeContents(el); if (!all) r.collapse(false); s.removeAllRanges(); s.addRange(r);
  el.oninput = () => { a.text = el.innerText.replace(/\r/g, '').replace(/\n$/, ''); delete a.auto; if (a.src) { ed.items = reflow(ed.items, ed.segs, a.k, s => fromSeg(s, ed.c, ed.vpC)); paint(); dress(el, a); } };
  el.onpaste = e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData.getData('text/plain') || '').replace(/\r/g, '')); };
  el.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { endLive(); } };
  say2(a.src ? 'Escribí el cambio y tocá afuera para terminar.' : 'Escribí y tocá afuera para terminar.');
}
function endLive() {
  if (!ed || !ed.live) return; const a = ed.live._a; ed.live = null; if (!a.src && !a.text.trim()) ed.items = ed.items.filter(x => x !== a); if (a.src && !a.text.trim()) a.text = '';
  if (same(a) && !a.auto) ed.items = ed.items.filter(x => x !== a); ed.items = reflow(ed.items, ed.segs, a.k, s => fromSeg(s, ed.c, ed.vpC)); if (!ed.items.includes(a) || !a.text) ed.sel = null;
  const ser = L => JSON.stringify(L.map(x => [x.k, x.text, x.x, x.y, x.size, x.font, x.b, x.i, x.color, x.al, x.w, x.h, x.t])); if (ser(ed.items) !== ser(ed.hist[ed.hi])) snap(); paint(); over(a);
}
function over(a) { if (!a.text || !ed.items.includes(a)) { say2(TIP); return; } const r = elOf(a)?.getBoundingClientRect(), st = $('stage').getBoundingClientRect(); say2(r && r.right > st.right - 4 ? 'Ojo: el texto se sale de la hoja. Achicá la letra o partilo en dos renglones con Enter.' : 'Cambio hecho. Podés seguir tocando otros textos.'); }
async function change(fn) { const a = ed.sel; if (!a) return; fn(a); delete a.auto; if (a.t === 'txt') { await face(a.font, st(a)); if (a.src) ed.items = reflow(ed.items, ed.segs, a.k, s => fromSeg(s, ed.c, ed.vpC)); } if (ed.live) { dress(ed.live, a); props(); } else { snap(); paint(); } }

/* toques sobre la página */
const layer = $('layer'); let dr = null, tap = false;
const at = e => { const b = $('stage').getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
layer.addEventListener('pointerdown', e => {
  tap = false; if (!ed || (ed.live && ed.live.contains(e.target))) return; const [x, y] = at(e);
  if (ed.tool) { e.preventDefault(); endLive(); if (ed.tool === 'txt') { const [px, py] = ed.vp.convertToPdfPoint(x, y), a = { t: 'txt', text: '', x: px, y: py, r: total(ed.p), size: typical(), font: main(), b: false, i: false, color: '#000000', al: 0 }; ed.items.push(a); setTool(''); ed.sel = a; setTimeout(() => live(a, true)); return; } dr = { m: 'new', x, y, t: ed.tool }; layer.setPointerCapture(e.pointerId); return; }
  const it = e.target.closest('.it'), sg = e.target.closest('.sg');
  if (it) { e.preventDefault(); const was = ed.sel === it._a, a = it._a; if (!was) pick(a); dr = { m: e.target.className === 'rz' ? 'size' : 'move', a, x, y, x0: a.x, y0: a.y, w0: a.w, h0: a.h, was }; layer.setPointerCapture(e.pointerId); return; }
  if (sg) tap = true;
  endLive(); if (ed.sel) { ed.sel = null; paint(); }
});
// se abre con un toque, no al deslizar la hoja con el dedo
layer.addEventListener('click', e => {
  if (!ed || !tap) return; tap = false; const sg = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList.contains('sg')); if (!sg) return;
  const s = ed.segs[+sg.dataset.k], a = fromSeg(s, ed.c, ed.vpC); face(a.font, st(a)).then(() => { if (!ed) return; ed.items.push(a); live(a); });
});
layer.addEventListener('pointermove', e => {
  if (!dr) return; const [x, y] = at(e), dx = x - dr.x, dy = y - dr.y; if (!dr.mv && Math.hypot(dx, dy) < 4) return; dr.mv = 1;
  if (dr.m === 'new') { let g = $('ghost'); if (!g) { g = document.createElement('div'); g.id = 'ghost'; layer.appendChild(g); } g.style.cssText = `left:${Math.min(x, dr.x)}px;top:${Math.min(y, dr.y)}px;width:${Math.abs(dx)}px;height:${Math.abs(dy)}px`; return; }
  const a = dr.a, A = ed.vp.convertToPdfPoint(0, 0), B = ed.vp.convertToPdfPoint(dx, dy);
  if (dr.m === 'move') { a.x = dr.x0 + B[0] - A[0]; a.y = dr.y0 + B[1] - A[1]; a.moved = 1; delete a.auto; }
  else { const w = Math.max(6, dr.w0 + dx / ed.S), h = a.t === 'img' || a.t === 'ok' || a.t === 'no' ? w * dr.h0 / dr.w0 : Math.max(a.t === 'lin' ? 0 : 4, dr.h0 + dy / ed.S), r = rad(a.r); a.w = w; a.h = h; a.x = dr.x0 + (h - dr.h0) * Math.sin(r); a.y = dr.y0 - (h - dr.h0) * Math.cos(r); }
  dress(elOf(a), eff(a));
});
const up = e => {
  if (!dr) return; const d = dr; dr = null; const [x, y] = at(e);
  if (d.m === 'new') {
    $('ghost')?.remove(); let X = Math.min(x, d.x), Y = Math.min(y, d.y), w = Math.abs(x - d.x), h = Math.abs(y - d.y); const mark = d.t === 'ok' || d.t === 'no'; if (mark && w < 8) { w = h = 16 * ed.S; X -= w / 2; Y -= h / 2; } else if (w < 4 && h < 4) { say2('Arrastrá para marcar la zona.'); return; }
    if (mark) h = w; if (d.t === 'lin') { if (h < 7) { h = 0; } else if (w < 7) w = .01; }
    const b = ed.vp.convertToPdfPoint(X, Y + h), col = { hl: '#ffe14d', cov: '#000000', box: '#d6222a', lin: '#000000', ok: '#12833f', no: '#d6222a', era: 0 }, k = ed.c.width / ed.vp.width, a = { t: d.t === 'era' ? 'cov' : d.t, x: b[0], y: b[1], w: w / ed.S, h: h / ed.S, r: total(ed.p), color: col[d.t] || sample(ed.c, [[(X - 3) * k, (Y - 3) * k], [(X + w + 3) * k, (Y + h + 3) * k]]).bg };
    if (d.t === 'lin') a.dn = (x - d.x) * (y - d.y) > 0 ? 1 : 0; ed.items.push(a); ed.sel = a; setTool(''); snap(); paint(); return;
  }
  if (d.mv) { if (d.a.k != null) ed.items = reflow(ed.items, ed.segs, d.a.k, s => fromSeg(s, ed.c, ed.vpC)); snap(); paint(); } else if (d.was && d.a.t === 'txt' || d.a.t === 'txt' && d.a.src) live(d.a);
};
layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', () => { dr = null; $('ghost')?.remove(); });
$('ed').addEventListener('pointerdown', e => { const via = e.composedPath(); if (!ed || via.includes($('stage')) || via.some(n => n.classList && n.classList.contains('edtop'))) return; endLive(); if (ed.sel) { ed.sel = null; paint(); } });
const typical = () => { const v = ed.segs.map(s => s.size).sort((a, b) => a - b); return v.length ? Math.round(v[v.length >> 1]) : Math.max(10, Math.round(ed.vp.width / ed.S / 48)); };
const main = () => { const n = {}; let b = 'arial'; ed.segs.forEach(s => { n[s.font] = (n[s.font] || 0) + s.text.length; if (n[s.font] > (n[b] || 0)) b = s.font; }); face(b, 0); return b; };
const HELP = { txt: 'Tocá en la hoja donde querés escribir.', hl: 'Arrastrá sobre lo que querés resaltar.', era: 'Arrastrá sobre la zona a borrar: queda del color del fondo.', cov: 'Arrastrá sobre el dato a tapar. Lo que queda debajo se borra del archivo.', box: 'Arrastrá para dibujar el recuadro.', lin: 'Arrastrá para dibujar la línea.', ok: 'Tocá donde va la tilde.', no: 'Tocá donde va la cruz.' };
function setTool(t) { ed.tool = ed.tool === t ? '' : t; $('stage').classList.toggle('tool', !!ed.tool); document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === ed.tool)); if (ed.tool) { endLive(); ed.sel = null; paint(); say2(HELP[ed.tool]); } }
document.querySelectorAll('[data-tool]').forEach(b => { b.onclick = () => setTool(b.dataset.tool); });

/* barra */
$('pFont').innerHTML = Object.entries(FONTS).map(([k, f]) => `<option value="${k}">${f.n}</option>`).join('');
$('edProps').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });   // no perder lo que se está escribiendo
$('pFont').onchange = e => change(a => { a.font = e.target.value; }); $('pSize').onchange = e => change(a => { a.size = Math.max(4, Math.min(200, parseFloat(String(e.target.value).replace(',', '.')) || a.size)); });
$('pLess').onclick = () => change(a => { a.size = Math.max(4, Math.round(a.size * 2 - 1) / 2); }); $('pMore').onclick = () => change(a => { a.size = Math.min(200, Math.round(a.size * 2 + 1) / 2); });
$('pB').onclick = () => change(a => { a.b = !a.b; }); $('pI').onclick = () => change(a => { a.i = !a.i; }); $('pCol').oninput = e => { const a = ed.sel; if (a) { a.color = e.target.value; const el = elOf(a) || ed.live; if (el) dress(el, a); } }; $('pCol').onchange = () => change(() => {});
document.querySelectorAll('[data-al]').forEach(b => { b.onclick = () => change(a => { a.al = +b.dataset.al; }); });
function del() { const a = ed.sel; if (!a) return; ed.live = null; if (a.src) { a.text = ''; delete a.auto; a.moved = 1; } else ed.items = ed.items.filter(x => x !== a); ed.sel = null; snap(); paint(); say2('Borrado. Si fue sin querer, tocá Deshacer.'); }
$('delItem').onclick = del; $('edUndo').onclick = () => go(-1); $('edRedo').onclick = () => go(1);
document.addEventListener('keydown', e => { if (!ed || ed.live || !$('sig').hidden || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if ((e.key === 'Delete' || e.key === 'Backspace') && ed.sel) { e.preventDefault(); del(); } if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) { e.preventDefault(); go(/y/i.test(e.key) || e.shiftKey ? 1 : -1); } if (e.key === 'Escape') { setTool(''); if (ed.sel) { ed.sel = null; paint(); } } });
$('edOcr').onclick = async () => { const b = $('edOcr'), E = ed; b.disabled = true; say2('Preparando el lector de texto… (la primera vez tarda un poco)'); try { await ocr(E.p); if (ed !== E) return; ed.segs = E.p.segs; paint(); b.hidden = !!ed.segs.length; say2(ed.segs.length ? 'Listo: tocá un texto para cambiarlo. Revisá bien lo que leyó, puede confundir alguna letra.' : 'No encontré texto para leer en esta página.'); } catch (e) { console.warn(e); say2('No pude leer el texto. Revisá la conexión y probá de nuevo.'); } b.disabled = false; };
function addImage(data, wPts) { endLive(); const im = new Image(); im.onload = () => { const pw = ed.vp.width / ed.S, w = wPts || Math.min(pw * .4, im.width * .75), h = w * im.height / im.width, [x, y] = ed.vp.convertToPdfPoint(ed.vp.width * .3, ed.vp.height * .4 + h * ed.S), a = { t: 'img', data, x, y, w, h, r: total(ed.p) }; ed.items.push(a); ed.sel = a; snap(); paint(); elOf(a)?.scrollIntoView({ block: 'center' }); say2('Arrastrala a su lugar. Con el punto azul cambiás el tamaño.'); }; im.src = data; }
$('edImg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); addImage(/png|webp|gif/.test(f.type) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .86)); } catch (x) { say2('No pude abrir esa imagen.'); } };
const close = () => { ed = null; $('ed').hidden = true; document.body.style.overflow = ''; };
$('edCancel').onclick = () => { if (ed) ed.live = null; close(); };
$('edOk').onclick = () => { endLive(); const p = ed.p; p.ann = ed.items.map(a => Object.assign({}, a)); close(); onDone(p); };

/* ---------- Cambiar un texto en todo el documento ---------- */
async function replaceAll(pages, from, to) {
  let n = 0, ps = 0, img = 0;
  for (const [i, p] of pages.entries()) {
    say(`Buscando en la página ${i + 1} de ${pages.length}…`); await tick(); const { c, vp, pg } = await renderPage(p, 1100), segs = await segments(p, pg); if (!segs.length) { img++; continue; }
    let items = p.ann.map(a => Object.assign({}, a)), m = 0; const hit = [];
    for (const s of segs) { const a = items.find(x => x.k === s.k), t = a ? a.text : s.text, q = t.split(from).length - 1; if (!q) continue; const o = a || fromSeg(s, c, vp); await face(o.font, st(o)); o.text = t.split(from).join(to); delete o.auto; if (!a) items.push(o); m += q; hit.push(s.k); }
    for (const a of items.filter(a => a.t === 'txt' && !a.text && !a.src)) items.splice(items.indexOf(a), 1);
    for (const k of hit) items = reflow(items, segs, k, s => fromSeg(s, c, vp)); if (m) { p.ann = items; n += m; ps++; await onDone(p, true); }
  }
  return { n, ps, img };
}

/* ---------- Guardar ---------- */
let muP = null; const mu = () => muP || (muP = import(CDN + 'npm/mupdf@1.28.6/dist/mupdf.js').catch(e => { muP = null; return null; }));
// borra del archivo original los textos cambiados y las zonas tapadas. Devuelve los bytes nuevos, o null si no se pudo
async function clean(s, list) {
  const txt = [], cov = []; for (const p of list) { const pg = await srcs[s].js.getPage(p.i + 1), vp = pg.getViewport({ scale: 1 }), R = q => { const v = q.map(x => vp.convertToViewportPoint(...x)), X = v.map(a => a[0]), Y = v.map(a => a[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
    for (const a of p.ann.map(eff)) if (a.src) { const o = a.src; if (o.ocr) cov.push([p.i, R(quad(o.x, o.y, o.ang, -o.size * .04, -bot(o), o.w + o.size * .04, top(o)))]); else txt.push([p.i, R(quad(o.x, o.y, o.ang, Math.min(o.size * .06, o.w * .1), o.size * .16, o.w - Math.min(o.size * .06, o.w * .1), o.size * .34))]); } else if (a.t === 'cov') cov.push([p.i, R(quad(a.x, a.y, rad(a.r), 0, 0, a.w, a.h))]); }
  if (!txt.length && !cov.length) return undefined; const M = await mu(); if (!M) return null;
  try { const doc = M.Document.openDocument(srcs[s].bytes.slice(), 'application/pdf');
    for (const [L, args] of [[txt, [0, 0, 0]], [cov, [0, 2, 1, 0]]]) for (const i of new Set(L.map(x => x[0]))) { const pg = doc.loadPage(i); for (const [k, r] of L) if (k === i) pg.createAnnotation('Redact').setRect(r); pg.applyRedactions(...args); }
    return doc.saveToBuffer('garbage=1,compress').asUint8Array().slice(); } catch (e) { console.warn('borrado', e); return null; }
}
async function embed(out, a, cache) {
  const id = a.font + st(a); if (cache[id]) return cache[id]; const f = FONTS[a.font]; if (f.std) return cache[id] = await out.embedFont(f.std[st(a)]);
  const b = await face(a.font, st(a)); if (!b) return cache[id] = await out.embedFont(FONTS.arial.std[st(a)]);
  if (!window.fontkit) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = CDN + 'npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  out.registerFontkit(window.fontkit); return cache[id] = await out.embedFont(b, { subset: false, features: { liga: false } });   // completa: el recorte de esta librería pierde letras; se achica después en slim()
}
// deja en el archivo solo las letras usadas, para que pese poco
async function slim(bytes) { const M = await mu(); if (!M) return bytes; try { const d = M.Document.openDocument(bytes.slice(), 'application/pdf'); d.subsetFonts(); const b = d.saveToBuffer('garbage=3,compress').asUint8Array().slice(); return b.length < bytes.length ? b : bytes; } catch (e) { console.warn('letras', e); return bytes; } }
const usesTtf = list => list.some(p => p.ann.map(eff).some(a => a.t === 'txt' && a.text && FONTS[a.font].url));
const bytesOf = u => Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0));
async function stamp(out, pg, ann, cache, cleaned) {
  ann = ann.map(eff);
  const rect = (a, x, y, w, h, o) => pg.drawRectangle(Object.assign({ x, y, width: w, height: h, rotate: degrees(a.r) }, o));
  for (const a of ann) if (a.t === 'cov') rect(a, a.x, a.y, a.w, a.h, { color: unhex(a.color) }); else if (a.src && (a.src.ocr || !cleaned)) { const o = a.src, [q] = quad(o.x, o.y, o.ang, -o.size * .04, -bot(o), 0, 0); pg.drawRectangle({ x: q[0], y: q[1], width: o.w + o.size * .08, height: bot(o) + top(o), color: unhex(a.bg), rotate: degrees(o.ang * 180 / Math.PI) }); }
  for (const a of ann) {
    const r = rad(a.r), c = Math.cos(r), s = Math.sin(r), P = (u, v) => ({ x: a.x + u * c - v * s, y: a.y + u * s + v * c });
    if (a.parts) { let x = 0; for (const g of a.parts) { const f = await embed(out, Object.assign({}, a, { b: g.b }), cache); for (const w of g.t.match(/[^ ]+ *| +/g) || []) { pg.drawText(w, Object.assign(P(x, 0), { size: a.size, font: f, color: unhex(a.color), rotate: degrees(a.r) })); x += f.widthOfTextAtSize(w, a.size) + (a.ws || 0) * nsp(w); } } continue; }
    if (a.t === 'txt' && a.text) { const f = await embed(out, a, cache), ls = a.text.replace(/\t/g, '    ').split('\n'), wd = t => f.widthOfTextAtSize(t, a.size), e = a.ws || 0, ws = ls.map(t => wd(t) + e * nsp(t)), W = Math.max(...ws), o = { size: a.size, font: f, color: unhex(a.color), rotate: degrees(a.r) };
      ls.forEach((t, j) => { let x = (W - ws[j]) * (a.al || 0) / 2; const y = -j * LH * a.size; if (!t) return; if (!e) { pg.drawText(t, Object.assign(P(x, y), o)); return; } for (const q of t.match(/[^ ]+ *| +/g)) { pg.drawText(q, Object.assign(P(x, y), o)); x += wd(q) + e * nsp(q); } }); }
    if (a.t === 'img') { const im = cache[a.data] || (cache[a.data] = /^data:image\/jpe?g/.test(a.data) ? await out.embedJpg(bytesOf(a.data)) : await out.embedPng(bytesOf(a.data))); pg.drawImage(im, { x: a.x, y: a.y, width: a.w, height: a.h || a.w * im.height / im.width, rotate: degrees(a.r) }); }
    if (a.t === 'hl') rect(a, a.x, a.y, a.w, a.h, { color: unhex(a.color), opacity: .45, blendMode: BlendMode.Multiply });
    if (a.t === 'box') { const q = P(.75, .75); rect(a, q.x, q.y, a.w - 1.5, a.h - 1.5, { borderColor: unhex(a.color), borderWidth: 1.5 }); }
    if (a.t === 'lin') pg.drawLine({ start: P(0, a.dn ? a.h : 0), end: P(a.w, a.dn ? 0 : a.h), thickness: 1.5, color: unhex(a.color) });
    if (a.t === 'ok' || a.t === 'no') { const q = P(0, a.h), k = a.w / 24; pg.drawSvgPath(a.t === 'ok' ? 'M4 13 L9 18 L20 6' : 'M5 5 L19 19 M19 5 L5 19', { x: q.x, y: q.y, scale: k, borderColor: unhex(a.color), borderWidth: 3 * k, rotate: degrees(a.r) }); }
  }
}
return { open, addImage, replaceAll, clean, stamp, slim, usesTtf, isOpen: () => !!ed, pageWidth: () => ed ? ed.vp.width / ed.S : 595 };
};
