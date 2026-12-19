/* Asistia · Motor del escáner: abre la foto, encuentra los documentos, los endereza, los limpia y los deja livianos.
   Todo corre en el navegador: ninguna foto sale del equipo. */
window.AsistiaScan = (() => {
const FULL = 4200, AREA = 16e6, PREV = 1000;
const LIM = { doc: 2200, card: 1500, photo: 1900 };            // lado largo final, en píxeles
const PESO = { doc: 330e3, card: 230e3, photo: 420e3 };        // peso buscado por página
const CV_URL = 'https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const ctx = c => c.getContext('2d', { willReadFrequently: true });
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const tick = () => new Promise(r => setTimeout(r));

/* ---------- Librerías ---------- */
const libs = {};
function lib(url, name) {
  return libs[url] || (libs[url] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = url;
    s.onload = () => { const o = window[name]; if (!o) return rej(new Error('lib')); if (name === 'cv') { try { delete o.then; } catch (e) {} if (o.then) o.then = undefined; return res(true); } res(o); };   // OpenCV trae un "then" propio que deja colgada la espera
    s.onerror = () => { delete libs[url]; rej(new Error('lib')); };
    document.head.appendChild(s);
  }));
}
let cvReady = null;
function loadCV() {
  if (cvReady) return cvReady;
  cvReady = (async () => {
    await lib(CV_URL, 'cv');
    const t0 = Date.now();
    while (!(window.cv && window.cv.Mat)) { if (Date.now() - t0 > 40000) throw new Error('cv'); await new Promise(r => setTimeout(r, 60)); }
    return true;
  })().catch(() => { cvReady = null; return false; });
  return cvReady;
}

/* ---------- Abrir la foto ---------- */
function toCanvas(src, w, h, max, area) {
  const s = Math.min(1, max / Math.max(w, h), area ? Math.sqrt(area / (w * h)) : 1), c = mk(w * s, h * s), x = ctx(c);
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c;
}
async function native(blob) {
  if (window.createImageBitmap) { try { const b = await createImageBitmap(blob, { imageOrientation: 'from-image' }); const c = toCanvas(b, b.width, b.height, FULL, AREA); b.close && b.close(); return c; } catch (e) {} }
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(blob), i = new Image();
    i.onload = () => { const c = toCanvas(i, i.naturalWidth, i.naturalHeight, FULL, AREA); URL.revokeObjectURL(u); res(c); };
    i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('native')); }; i.src = u;
  });
}
async function sniff(file) {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer()), s = String.fromCharCode(...b);
  if (s.slice(4, 8) === 'ftyp' && /hei|hev|mif1|msf1|heix/.test(s.slice(8, 16))) return 'heic';
  if ((b[0] === 73 && b[1] === 73 && b[2] === 42) || (b[0] === 77 && b[1] === 77 && b[3] === 42)) return 'tiff';
  return '';
}
let cache = { id: 0, c: null }, pid = 0;
async function open(file) {
  let blob = file, c;
  try { c = await native(file); }
  catch (e) {
    const ext = (file.name.split('.').pop() || '').toLowerCase(), kind = await sniff(file) || ({ heic: 'heic', heif: 'heic', tif: 'tiff', tiff: 'tiff' })[ext];
    if (kind === 'heic') {
      const h = await lib('https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js', 'heic2any');
      let out = await h({ blob: file, toType: 'image/jpeg', quality: .95 }); if (Array.isArray(out)) out = out[0];
      blob = out; c = await native(out);
    } else if (kind === 'tiff') {
      const U = await lib('https://cdn.jsdelivr.net/npm/utif@3.1.0/UTIF.js', 'UTIF'), buf = await file.arrayBuffer(), ifds = U.decode(buf);
      U.decodeImage(buf, ifds[0]); const rgba = U.toRGBA8(ifds[0]), w = ifds[0].width, h = ifds[0].height, t = mk(w, h);
      t.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, w * h * 4), w, h), 0, 0);
      c = toCanvas(t, w, h, FULL, AREA); blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .95));
    } else throw new Error('formato');
  }
  const ph = { id: ++pid, blob, w: c.width, h: c.height, prev: toCanvas(c, c.width, c.height, PREV) };
  cache = { id: ph.id, c }; return ph;
}
// solo se guarda en memoria la última foto grande; las demás se vuelven a abrir cuando hacen falta
async function full(ph) { if (cache.id !== ph.id) { cache = { id: 0, c: null }; cache = { id: ph.id, c: await native(ph.blob) }; } return cache.c; }

/* ---------- Geometría ---------- */
const area4 = q => Math.abs(q.reduce((s, p, i) => { const o = q[(i + 1) % 4]; return s + p[0] * o[1] - o[0] * p[1]; }, 0)) / 2;
const center = q => [q.reduce((v, p) => v + p[0], 0) / 4, q.reduce((v, p) => v + p[1], 0) / 4];
function order(q) {
  const [cx, cy] = center(q), s = q.slice().sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  let k = 0; s.forEach((p, i) => { if (p[0] + p[1] < s[k][0] + s[k][1]) k = i; }); return [0, 1, 2, 3].map(i => s[(k + i) % 4]);
}
function angles(q) {
  for (let i = 0; i < 4; i++) {
    const a = q[(i + 3) % 4], b = q[i], c = q[(i + 1) % 4], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
    const cr = u[0] * v[1] - u[1] * v[0], cs = (u[0] * v[0] + u[1] * v[1]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1);
    if (cr >= 0 || Math.abs(cs) > .5) return false;   // convexo y con esquinas de 60° a 120°
  }
  return true;
}
function clip(A, B) {   // intersección de dos cuadriláteros convexos
  let out = A.slice();
  for (let i = 0; i < 4 && out.length; i++) {
    const a = B[i], b = B[(i + 1) % 4], side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), inp = out; out = [];
    for (let k = 0; k < inp.length; k++) {
      const p = inp[k], q = inp[(k + 1) % inp.length], sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
  }
  return Math.abs(out.reduce((s, p, i) => { const o = out[(i + 1) % out.length]; return s + p[0] * o[1] - o[0] * p[1]; }, 0)) / 2;
}

/* ---------- Encontrar los documentos ---------- */
function findQuads(prev) {
  const cv = window.cv, w = prev.width, h = prev.height, n = w * h, del = [];
  const M = m => { del.push(m); return m; };
  try {
    const src = M(cv.matFromImageData(ctx(prev).getImageData(0, 0, w, h))), rgb = M(new cv.Mat()), lab = M(new cv.Mat()), med = M(new cv.Mat());
    cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB); cv.medianBlur(rgb, med, 5); cv.cvtColor(med, lab, cv.COLOR_RGB2Lab);
    const D = new Uint8Array(lab.data), ch = new cv.MatVector(); cv.split(lab, ch); del.push(ch);
    const k = s => M(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(s, s))), k3 = k(3), k5 = k(5), k13 = k(13);
    const masks = [];
    // 1) bordes: se borra el texto (cierre) para que solo queden los contornos grandes
    for (let c = 0; c < 3; c++) {
      const one = M(ch.get(c)), cl = M(new cv.Mat()); cv.morphologyEx(one, cl, cv.MORPH_CLOSE, k13);
      for (const im of c ? [one] : [cl, one]) for (const [a, b] of c ? [[12, 36]] : [[12, 36], [35, 100]]) {
        const e = M(new cv.Mat()); cv.Canny(im, e, a, b); cv.dilate(e, e, k3); masks.push(e);
      }
      if (!c) for (const inv of [cv.THRESH_BINARY, cv.THRESH_BINARY_INV]) { const t = M(new cv.Mat()); cv.threshold(cl, t, 0, 255, inv + cv.THRESH_OTSU); masks.push(t); }
    }
    // 2) distinto del fondo: el color del fondo se estima con el borde de la foto
    const ring = [[], [], []], m = Math.max(3, Math.round(Math.min(w, h) * .012));
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (x < m || y < m || x >= w - m || y >= h - m) { const i = (y * w + x) * 3; for (let c = 0; c < 3; c++) ring[c].push(D[i + c]); }
    const bg = ring.map(r => r.sort((a, b) => a - b)[r.length >> 1]);
    for (const T of [9, 16, 28]) {
      const t = M(new cv.Mat(h, w, cv.CV_8UC1)), o = t.data;
      for (let i = 0; i < n; i++) o[i] = Math.hypot((D[i * 3] - bg[0]) * .8, (D[i * 3 + 1] - bg[1]) * 1.5, (D[i * 3 + 2] - bg[2]) * 1.5) > T ? 255 : 0;
      cv.morphologyEx(t, t, cv.MORPH_CLOSE, k5); cv.morphologyEx(t, t, cv.MORPH_OPEN, k5); masks.push(t);
    }
    // contornos -> cuadriláteros
    const cand = [];
    for (const mask of masks) {
      const cs = new cv.MatVector(), hi = new cv.Mat(); cv.findContours(mask, cs, hi, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
      for (let i = 0; i < cs.size(); i++) {
        const c = cs.get(i), r = cv.boundingRect(c);
        if (r.width * r.height > n * .012 && r.width > 40 && r.height > 40) {
          const hull = new cv.Mat(); cv.convexHull(c, hull); const ha = cv.contourArea(hull), per = cv.arcLength(hull, true); let q = null;
          if (ha > n * .01) {
            for (const e of [.015, .025, .04, .06]) { const ap = new cv.Mat(); cv.approxPolyDP(hull, ap, e * per, true); if (ap.rows === 4) q = [0, 1, 2, 3].map(j => [ap.data32S[j * 2], ap.data32S[j * 2 + 1]]); ap.delete(); if (q) break; }
            if (q && ha / area4(q) < .9) q = null;
            if (!q) { const rr = cv.minAreaRect(hull), p = cv.RotatedRect.points(rr).map(v => [v.x, v.y]); if (ha / (area4(p) || 1) > .9) q = p; }
          }
          hull.delete(); if (q) cand.push(order(q));
        }
        c.delete();
      }
      cs.delete(); hi.delete();
    }
    return choose(cand, D, w, h, bg);
  } finally { del.forEach(m => { try { m.delete(); } catch (e) {} }); }
}
// diferencia de color a los dos lados de un punto del borde
function step(D, w, h, x, y, nx, ny, d) {
  const g = (X, Y) => { X = X < 0 ? 0 : X > w - 1 ? w - 1 : X | 0; Y = Y < 0 ? 0 : Y > h - 1 ? h - 1 : Y | 0; return (Y * w + X) * 3; };
  const a = g(x + nx * d, y + ny * d), b = g(x - nx * d, y - ny * d);
  return Math.hypot(D[a] - D[b], (D[a + 1] - D[b + 1]) * 1.5, (D[a + 2] - D[b + 2]) * 1.5);
}
function sideLine(D, w, h, a, b, reach) {
  const L = dist(a, b) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, N = 48, pts = []; let ok = 0, edge = 0;
  for (let i = 0; i < N; i++) {
    const t = .05 + .9 * i / (N - 1), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    if (x < w * .012 || y < h * .012 || x > w * .988 || y > h * .988) { edge++; pts.push([t, 0]); continue; }
    let best = 0, bo = 0; for (let o = -reach; o <= reach; o++) { const s = step(D, w, h, x + nx * o, y + ny * o, nx, ny, 2.5) - Math.abs(o) * .15; if (s > best) { best = s; bo = o; } }
    if (best > 9) { ok++; pts.push([t, bo]); }
  }
  return { sup: (ok + edge * .55) / N, edge: edge / N, pts, nx, ny };
}
// ¿lo que queda entre varios recortes es fondo? (varias fotos juntas) ¿o es parte de una misma foto?
function gapIsBg(o, kids, D, w, bg) {
  const inn = (q, x, y) => { for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false; } return true; };
  const xs = o.map(p => p[0]), ys = o.map(p => p[1]); let tot = 0, gap = 0, hit = 0;
  for (let y = Math.max(0, Math.min(...ys)) | 0; y < Math.max(...ys); y++) for (let x = Math.max(0, Math.min(...xs)) | 0; x < Math.max(...xs); x++) {
    if (x >= w || !inn(o, x, y)) continue; tot++; if (kids.some(k => inn(k, x, y))) continue; gap++; const i = (y * w + x) * 3;
    const dl = D[i] - bg[0]; if (dl < 12 && dl > -120 && Math.hypot(D[i + 1] - bg[1], D[i + 2] - bg[2]) < 8) hit++;   // mismo color que el fondo, aunque tenga sombra
  }
  return gap / tot > .008 && hit / gap > .55;
}
function choose(cand, D, w, h, bg) {
  const n = w * h, good = [];
  for (const q of cand) {
    const A = area4(q); if (A < n * .012 || A > n * .985 || !angles(q)) continue;
    const sd = [0, 1, 2, 3].map(i => dist(q[i], q[(i + 1) % 4])); if (Math.min(...sd) < Math.max(...sd) * .12) continue;
    const S = [0, 1, 2, 3].map(i => sideLine(D, w, h, q[i], q[(i + 1) % 4], 3)), sup = S.map(s => s.sup), mean = (sup[0] + sup[1] + sup[2] + sup[3]) / 4;
    if (S.filter(s => s.edge > .6).length > 2 || mean < .72 || Math.min(...sup) < .42) continue;
    good.push({ q, A, s: mean + Math.min(...sup) * .5 });
  }
  good.sort((a, b) => b.s - a.s);
  let keep = [];
  for (const g of good) if (!keep.some(k => { const I = clip(g.q, k.q); return I / (g.A + k.A - I) > .78; })) keep.push(g);
  // uno adentro de otro: gana el de afuera, salvo que sea la suma de varios pegados
  keep.sort((a, b) => b.A - a.A);
  const out = [], dead = new Set();
  keep.forEach((o, i) => {
    if (dead.has(i)) return;
    const kids = []; let cover = 0;
    keep.forEach((k, j) => { if (j > i && !dead.has(j) && clip(k.q, o.q) / k.A > .85 && !kids.some(x => clip(keep[x].q, k.q) / Math.min(k.A, keep[x].A) > .2)) { kids.push(j); cover += k.A; } });
    if (kids.length >= 2 && cover / o.A > .74 && kids.every(j => keep[j].A > o.A * .12) && gapIsBg(o.q, kids.map(j => keep[j].q), D, w, bg)) return;
    out.push(o); keep.forEach((k, j) => { if (j > i && clip(k.q, o.q) / k.A > .3) dead.add(j); });
  });
  return out.slice(0, 12).map(o => refine(o.q, D, w, h));
}
// ajusta cada lado a la línea real del borde y vuelve a calcular las esquinas
function refine(q, D, w, h) {
  const L = [0, 1, 2, 3].map(i => {
    const a = q[i], b = q[(i + 1) % 4], s = sideLine(D, w, h, a, b, 6); let p = s.pts;
    if (p.length < 12) return [a, b];
    let m = 0, c = 0;
    for (let it = 0; it < 4; it++) {
      const k = p.length, st = p.reduce((v, e) => v + e[0], 0) / k, so = p.reduce((v, e) => v + e[1], 0) / k; let u = 0, v = 0;
      p.forEach(e => { u += (e[0] - st) * (e[1] - so); v += (e[0] - st) ** 2; }); m = v ? u / v : 0; c = so - m * st;
      const r = p.filter(e => Math.abs(e[1] - (m * e[0] + c)) < (it < 2 ? 2.5 : 1.3)); if (r.length < 12) break; p = r;
    }
    const at = t => [a[0] + (b[0] - a[0]) * t + s.nx * (m * t + c), a[1] + (b[1] - a[1]) * t + s.ny * (m * t + c)];
    return [at(0), at(1)];
  });
  const X = (A, B) => {
    const [a, b] = A, [c, d] = B, z = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]); if (Math.abs(z) < 1e-6) return b;
    const e = a[0] * b[1] - a[1] * b[0], f = c[0] * d[1] - c[1] * d[0]; return [(e * (c[0] - d[0]) - (a[0] - b[0]) * f) / z, (e * (c[1] - d[1]) - (a[1] - b[1]) * f) / z];
  };
  const r = [0, 1, 2, 3].map(i => X(L[(i + 3) % 4], L[i])), [cx, cy] = center(r);
  if (r.some((p, i) => dist(p, q[i]) > 22)) return q;
  return r.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1, k = 1 - 1.4 / d; return [Math.max(0, Math.min(w, cx + (x - cx) * k + .5)), Math.max(0, Math.min(h, cy + (y - cy) * k + .5))]; });
}
async function detect(ph) {
  if (!await loadCV()) return [];
  let qs = []; try { qs = findQuads(ph.prev); } catch (e) { console.warn('detección', e); }
  const k = ph.w / ph.prev.width, hs = qs.map(q => q.map(([x, y]) => [x * k, y * k]));
  // orden de lectura: por renglones
  const rest = hs.map(q => ({ q, c: center(q), h: Math.max(dist(q[0], q[3]), 1) })).sort((a, b) => a.c[1] - b.c[1]), out = [];
  while (rest.length) { const f = rest[0], row = rest.filter(r => r.c[1] - f.c[1] < f.h * .5); row.sort((a, b) => a.c[0] - b.c[0]).forEach(r => { out.push(r.q); rest.splice(rest.indexOf(r), 1); }); }
  return out;
}

/* ---------- Enderezar ---------- */
function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) { let m = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r; [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let k = i; k < n; k++) A[r][k] -= f * A[i][k]; b[r] -= f * b[i]; } }
  const x = new Array(n); for (let i = n - 1; i >= 0; i--) { let v = b[i]; for (let k = i + 1; k < n; k++) v -= A[i][k] * x[k]; x[i] = v / A[i][i]; } return x;
}
const sizeOf = q => [Math.max(dist(q[0], q[1]), dist(q[3], q[2])), Math.max(dist(q[0], q[3]), dist(q[1], q[2]))];
function shape(W, H) { const r = Math.max(W, H) / Math.min(W, H); return r > 1.52 && r < 1.7 ? 'card' : ''; }
function warp(src, q, max) {
  let [W, H] = sizeOf(q);
  // si la proporción es casi la de una hoja A4 o un DNI, se deja exacta
  const r = Math.max(W, H) / Math.min(W, H); for (const t of [1.4142, 1.586]) if (Math.abs(r / t - 1) < .035) { if (W > H) H = W / t; else W = H / t; }
  const k = Math.min(1, max / Math.max(W, H)), over = 1 / k; W = Math.max(2, Math.round(W * k)); H = Math.max(2, Math.round(H * k));
  const dst = [[0, 0], [W, 0], [W, H], [0, H]], A = [], b = [];
  for (let i = 0; i < 4; i++) { const [u, v] = dst[i], [X, Y] = q[i]; A.push([u, v, 1, 0, 0, 0, -u * X, -v * X]); b.push(X); A.push([0, 0, 0, u, v, 1, -u * Y, -v * Y]); b.push(Y); }
  const m = solve(A, b), sw = src.width, sh = src.height;
  // se lee solo el pedazo necesario de la foto
  const x0 = Math.max(0, Math.floor(Math.min(...q.map(p => p[0]))) - 2), y0 = Math.max(0, Math.floor(Math.min(...q.map(p => p[1]))) - 2);
  const x1 = Math.min(sw, Math.ceil(Math.max(...q.map(p => p[0]))) + 2), y1 = Math.min(sh, Math.ceil(Math.max(...q.map(p => p[1]))) + 2), rw = x1 - x0, rh = y1 - y0;
  if (window.cv && window.cv.Mat) {      // camino rápido
    const cv = window.cv, f = Math.min(1, k * 1.15), part = mk(rw * f, rh * f), px = ctx(part), fx = part.width / rw, fy = part.height / rh; px.imageSmoothingQuality = 'high'; px.drawImage(src, x0, y0, rw, rh, 0, 0, part.width, part.height);
    const del = []; try {
      const M = o => { del.push(o); return o; }, s = M(cv.matFromImageData(px.getImageData(0, 0, part.width, part.height))), d = M(new cv.Mat());
      const P = M(cv.matFromArray(4, 1, cv.CV_32FC2, q.flatMap(p => [(p[0] - x0) * fx - .5, (p[1] - y0) * fy - .5]))), Q = M(cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, W, 0, W, H, 0, H].map(v => v - .5)));
      const T = M(cv.getPerspectiveTransform(P, Q)); cv.warpPerspective(s, d, T, new cv.Size(W, H), cv.INTER_CUBIC, cv.BORDER_REPLICATE);
      const c = mk(W, H); ctx(c).putImageData(new ImageData(new Uint8ClampedArray(d.data), W, H), 0, 0); return c;
    } finally { del.forEach(o => o.delete()); }
  }
  const si = ctx(src).getImageData(x0, y0, rw, rh).data, c = mk(W, H), x = ctx(c), im = x.createImageData(W, H), o = im.data;
  const sub = over > 1.3 ? [.25, .75] : [.5], ns = sub.length ** 2;
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
    let R = 0, G = 0, B = 0;
    for (const dv of sub) for (const du of sub) {
      const U = u + du, V = v + dv, z = m[6] * U + m[7] * V + 1; let X = (m[0] * U + m[1] * V + m[2]) / z - x0 - .5, Y = (m[3] * U + m[4] * V + m[5]) / z - y0 - .5;
      X = X < 0 ? 0 : X > rw - 1.001 ? rw - 1.001 : X; Y = Y < 0 ? 0 : Y > rh - 1.001 ? rh - 1.001 : Y;
      const a = X | 0, e = Y | 0, fx = X - a, fy = Y - e, i = (e * rw + a) * 4, j = i + rw * 4, p = (1 - fx) * (1 - fy), q1 = fx * (1 - fy), r1 = (1 - fx) * fy, s = fx * fy;
      R += si[i] * p + si[i + 4] * q1 + si[j] * r1 + si[j + 4] * s; G += si[i + 1] * p + si[i + 5] * q1 + si[j + 1] * r1 + si[j + 5] * s; B += si[i + 2] * p + si[i + 6] * q1 + si[j + 2] * r1 + si[j + 6] * s;
    }
    const t = (v * W + u) * 4; o[t] = R / ns; o[t + 1] = G / ns; o[t + 2] = B / ns; o[t + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}

/* ---------- Mejorar ---------- */
// color del papel en cada zona (sirve para sacar sombras)
function paper(src) {
  const W = src.width, H = src.height, k = Math.max(8, Math.round(Math.max(W, H) / 56)), w = Math.max(4, Math.round(W / k)), h = Math.max(4, Math.round(H / k));
  // primero se achica por partes para no perder el fondo
  const mid = toCanvas(src, W, H, Math.max(w, h) * 4), s = mk(w, h), mx = ctx(mid).getImageData(0, 0, mid.width, mid.height).data, sx = ctx(s), im = sx.createImageData(w, h), a = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {   // de cada cuadradito, el tono claro predominante
    const X0 = Math.floor(x * mid.width / w), X1 = Math.max(X0 + 1, Math.floor((x + 1) * mid.width / w)), Y0 = Math.floor(y * mid.height / h), Y1 = Math.max(Y0 + 1, Math.floor((y + 1) * mid.height / h)), l = [];
    for (let yy = Y0; yy < Y1; yy++) for (let xx = X0; xx < X1; xx++) { const i = (yy * mid.width + xx) * 4; l.push([mx[i] * .299 + mx[i + 1] * .587 + mx[i + 2] * .114, i]); }
    l.sort((p, q) => q[0] - p[0]); const i = l[(l.length * .2) | 0][1], o = (y * w + x) * 4; a[o] = mx[i]; a[o + 1] = mx[i + 1]; a[o + 2] = mx[i + 2]; a[o + 3] = 255;
  }
  const raw = new Uint8ClampedArray(a);
  for (let p = 0; p < 4; p++) { const b = new Uint8ClampedArray(a);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let best = -1, bi = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy < 0 || xx < 0 || yy >= h || xx >= w) continue; const i = (yy * w + xx) * 4, l = b[i] * 3 + b[i + 1] * 6 + b[i + 2]; if (l > best) { best = l; bi = i; } }
      const o = (y * w + x) * 4; a[o] = b[bi]; a[o + 1] = b[bi + 1]; a[o + 2] = b[bi + 2]; } }
  const ls = []; for (let i = 0; i < a.length; i += 4) ls.push(a[i] * .299 + a[i + 1] * .587 + a[i + 2] * .114); const so = ls.slice().sort((p, q) => p - q), top = so[(so.length * .9) | 0], floor = top * .42;
  for (let i = 0; i < a.length; i += 4) { const l = ls[i / 4]; if (l < floor) { const f = floor / Math.max(1, l); a[i] *= f; a[i + 1] *= f; a[i + 2] *= f; } }
  sx.putImageData(im, 0, 0); const t = mk(w, h), tx = ctx(t); tx.filter = 'blur(1.5px)'; tx.drawImage(s, 0, 0); tx.filter = 'none';
  const big = mk(W, H), bx = ctx(big); bx.imageSmoothingQuality = 'high'; bx.drawImage(s, 0, 0, W, H); bx.globalAlpha = .7; bx.drawImage(t, 0, 0, W, H);
  return { data: bx.getImageData(0, 0, W, H).data, raw, top, n: w * h };
}
const lum = (a, i) => a[i] * .299 + a[i + 1] * .587 + a[i + 2] * .114;
// ¿es papel con texto, o una foto/tarjeta?
function classify(c, bg) {
  const a = ctx(c).getImageData(0, 0, c.width, c.height).data, st = Math.max(1, Math.round(c.width * c.height / 60000)) * 4; let white = 0, n = 0;
  for (let i = 0; i < a.length; i += st) { n++; if (lum(a, i) > lum(bg.data, i) * .86) white++; }
  // el papel tiene un mismo color parejo en casi toda la hoja; una foto no
  const r = bg.raw, cr = [], cb = []; let lit = 0;
  for (let i = 0; i < r.length; i += 4) { const l = lum(r, i) + 1; if (l < bg.top * .5) continue; lit++; cr.push(r[i] / l); cb.push(r[i + 2] / l); }
  const spread = v => { v.sort((p, q) => p - q); return v[(v.length * .85) | 0] - v[(v.length * .15) | 0]; }, sp = spread(cr) + spread(cb);
  return white / n > .62 && lit / bg.n > .72 && sp < .2 && bg.top > 70 ? 'doc' : 'photo';
}
function sharpen(a, w, h, amt) {
  const s = new Uint8ClampedArray(a), r = w * 4;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * r + x * 4; for (let c = 0; c < 3; c++) { const j = i + c, v = s[j]; if (v > 250) continue; a[j] = v + (v - (s[j - 4] + s[j + 4] + s[j - r] + s[j + r]) / 4) * amt; } }
}
function enhance(c, mode, bg) {
  if (mode === 'orig') return c;
  const x = ctx(c), d = x.getImageData(0, 0, c.width, c.height), a = d.data, n = a.length / 4, hist = new Uint32Array(256);
  const pct = p => { let s = 0; for (let v = 0; v < 256; v++) { s += hist[v]; if (s >= n * p) return v; } return 255; };
  if (mode === 'photo') {          // foto o DNI: apenas luz y nitidez, sin tocar los colores
    for (let i = 0; i < a.length; i += 4) hist[lum(a, i) | 0]++;
    const lo = Math.min(28, pct(.004)), hi = Math.max(195, pct(.996)), g = 255 / (hi - lo);
    for (let i = 0; i < a.length; i += 4) { a[i] = (a[i] - lo) * g; a[i + 1] = (a[i + 1] - lo) * g; a[i + 2] = (a[i + 2] - lo) * g; }
    sharpen(a, c.width, c.height, .35);
  } else {                         // papel: fondo blanco parejo, letra firme
    const b = bg.data; let col = 0;
    for (let i = 0; i < a.length; i += 4) {
      const R = Math.min(1.1, a[i] / Math.max(20, b[i])), G = Math.min(1.1, a[i + 1] / Math.max(20, b[i + 1])), B = Math.min(1.1, a[i + 2] / Math.max(20, b[i + 2]));
      const l = R * .299 + G * .587 + B * .114; if (l < .85 && Math.max(R, G, B) - Math.min(R, G, B) > .2) col++;
      a[i] = R * 230; a[i + 1] = G * 230; a[i + 2] = B * 230; hist[Math.min(255, l * 230) | 0]++;
    }
    const color = mode !== 'bw' && col / n > .0012, lo = Math.min(95, pct(.006)), hi = 207, lut = new Uint8ClampedArray(256);   // 207 = 90 % del papel -> blanco
    for (let v = 0; v < 256; v++) { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); lut[v] = 255 * (mode === 'bw' ? Math.pow(t, 1.5) : Math.pow(t, 1.12)); }
    for (let i = 0; i < a.length; i += 4) {
      if (color) { const R = a[i], G = a[i + 1], B = a[i + 2], l = lum(a, i), f = lut[l | 0], sat = Math.max(R, G, B) - Math.min(R, G, B), k = Math.min(1, Math.max(0, (sat - 14) / 22)) * 1.25; a[i] = f + (R - l) * k; a[i + 1] = f + (G - l) * k; a[i + 2] = f + (B - l) * k; }
      else a[i] = a[i + 1] = a[i + 2] = lut[lum(a, i) | 0];
    }
    sharpen(a, c.width, c.height, .4);
  }
  x.putImageData(d, 0, 0); return c;
}
function rotate(c, rot) { if (!rot) return c; const o = rot % 180 ? mk(c.height, c.width) : mk(c.width, c.height), x = o.getContext('2d'); x.translate(o.width / 2, o.height / 2); x.rotate(rot * Math.PI / 180); x.drawImage(c, -c.width / 2, -c.height / 2); return o; }
const jpeg = (c, q) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
async function light(c, kind) {     // baja la compresión de a poco hasta llegar al peso buscado
  const goal = PESO[kind] * Math.max(.35, Math.min(1, c.width * c.height / (LIM[kind] * LIM[kind] * .68))); let b;
  for (const q of [.84, .78, .72, .66, .6]) { b = await jpeg(c, q); if (b.size <= goal) break; } return b;
}
/* Arma la página final. mode: auto | photo | bw | orig */
async function render(ph, quad, rot = 0, mode = 'auto') {
  const src = await full(ph), q = quad || [[0, 0], [src.width, 0], [src.width, src.height], [0, src.height]], [W, H] = sizeOf(q), card = quad && shape(W, H);
  await tick();
  let c = warp(src, q, card ? LIM.card : LIM.doc), kind = 'photo', bg = null; await tick();
  if (mode === 'auto' || mode === 'bw') { bg = paper(c); if (mode === 'auto') { kind = classify(c, bg); if (card) kind = 'photo'; } else kind = 'doc'; }
  const tipo = card ? 'card' : kind;
  if (tipo === 'photo' && Math.max(c.width, c.height) > LIM.photo) c = toCanvas(c, c.width, c.height, LIM.photo);
  c = rotate(enhance(c, mode === 'auto' ? kind : mode, bg), rot);
  const blob = await light(c, tipo), t = toCanvas(c, c.width, c.height, 640);
  return { blob, w: c.width, h: c.height, kind: tipo, thumb: t.toDataURL('image/jpeg', .85) };
}
return { open, detect, render, loadCV, full, shape, sizeOf, center, dist };
})();
