/* Asistia · Reservas: completa un modelo de Word con los datos cargados. Todo pasa en esta compu; no se manda nada. */
(function () {
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const HUECO = '………………';

  /* ---------- números en letras ---------- */
  const U = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const C = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  const corto = s => s.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');
  function tres(n) {
    if (n === 100) return 'cien';
    const c = Math.floor(n / 100), r = n % 100;
    const x = r < 30 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' y ' + U[r % 10] : '');
    return [C[c], x].filter(Boolean).join(' ');
  }
  function letras(n) {
    n = Math.floor(n); if (!n) return 'cero';
    const mill = Math.floor(n / 1e6), mil = Math.floor(n % 1e6 / 1000), r = n % 1000, o = [];
    if (mill) o.push(mill === 1 ? 'un millón' : corto(letras(mill)) + ' millones');
    if (mil) o.push(mil === 1 ? 'mil' : corto(tres(mil)) + ' mil');
    if (r) o.push(tres(r));
    return o.join(' ');
  }
  /* "95.000", "95000,50", "U$S 95.000" → número */
  function num(s) {
    s = String(s == null ? '' : s).replace(/[^\d.,]/g, '');
    if (!s) return 0;
    const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (c >= 0) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return Math.round((parseFloat(s) || 0) * 100) / 100;
  }
  const cifra = n => n.toLocaleString('es-AR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  /* U$S 95.000 → DÓLARES … · $ 500.000 → $ 500.000 (PESOS …) */
  function plata(n, mon) {
    if (!n) return '';
    const e = Math.floor(n), c = Math.round((n - e) * 100), l = letras(e).toUpperCase() + (c ? ' CON ' + String(c).padStart(2, '0') + '/100' : '');
    return mon === 'ARS' ? '$ ' + cifra(n) + ' (PESOS ' + l + ')' : 'DÓLARES BILLETES ESTADOUNIDENSES ' + l + ' (U$S ' + cifra(n) + ')';
  }
  const dias = n => (n = Math.floor(num(n))) ? n + ' (' + corto(letras(n)) + ')' : '';
  /* "17" → DIECISIETE · "00-01" → CERO CERO - CERO UNO (polígonos: cada cifra) */
  const enLetras = s => String(s || '').trim().replace(/(\d)(?=[a-z])/gi, '$1 ').replace(/\d+/g, d => letras(+d)).toUpperCase();
  const poligono = s => String(s || '').trim().replace(/\d+/g, d => d.replace(/^0+(?=\d)/, z => 'cero '.repeat(z.length)).replace(/\d+$/, x => letras(+x))).replace(/\s*[-–]\s*/g, ' - ').toUpperCase();

  /* ---------- Word ---------- */
  async function abrir(blob) {
    const zip = await JSZip.loadAsync(blob), f = zip.file('word/document.xml');
    if (!f) throw new Error('Ese archivo no es un Word (.docx).');
    return { zip, xml: await f.async('string') };
  }
  const textos = p => [...p.getElementsByTagNameNS(W, 't')];
  const campos = xml => { const d = new DOMParser().parseFromString(xml, 'application/xml'); const s = textos(d).map(t => t.textContent).join(''); return new Set([...s.matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1])); };

  /* v: valores · si: casos (true/false) · veces: {comprador: 2} */
  function completar(xml, v, si, veces) {
    const d = new DOMParser().parseFromString(xml, 'application/xml'), pila = [], faltan = new Set(), vista = [];
    for (const p of [...d.getElementsByTagNameNS(W, 'p')]) {
      const m = textos(p).map(t => t.textContent).join('').match(/\[\[cada (\w+)\]\]/);
      if (m) for (let i = 1; i < (veces[m[1]] || 1); i++) p.parentNode.insertBefore(p.cloneNode(true), p);
    }
    for (const p of [...d.getElementsByTagNameNS(W, 'p')]) {
      let marca = pila.length > 0, vis = '';
      const partes = [];
      for (const t of textos(p)) {
        let out = '';
        for (const x of t.textContent.split(/(\[\[[^\]]+\]\]|\{\{\w+\}\})/)) {
          if (!x) continue;
          let m;
          if ((m = x.match(/^\[\[si (\w+)\]\]$/))) { pila.push(!!si[m[1]]); marca = true; }
          else if (x === '[[fin]]') { pila.pop(); marca = true; }
          else if (/^\[\[cada/.test(x)) marca = true;
          else if (pila.includes(false)) continue;
          else if ((m = x.match(/^\{\{(\w+)\}\}$/))) {
            const val = String(v[m[1]] == null ? '' : v[m[1]]).trim();
            if (!val) faltan.add(m[1]);
            out += val || HUECO; partes.push([val || HUECO, val ? 'ok' : 'no', m[1]]);
          } else { out += x; partes.push([x, '']); }
        }
        t.textContent = out; t.setAttribute('xml:space', 'preserve'); vis += out;
      }
      if (marca && !vis.trim() && !p.getElementsByTagNameNS(W, 'sectPr').length && !p.getElementsByTagNameNS(W, 'drawing').length) p.parentNode.removeChild(p);
      else if (vis.trim()) vista.push(partes);
    }
    if (pila.length) throw new Error('El modelo tiene un caso sin cerrar.');
    return { xml: new XMLSerializer().serializeToString(d), faltan, vista };
  }
  async function generar(mod, xml) {
    mod.zip.file('word/document.xml', xml.startsWith('<?xml') ? xml : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + xml);
    return mod.zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* ---------- DNI ---------- */
  function cuil(dni, sexo, pre) {
    dni = String(dni).padStart(8, '0');
    const dv = p => { const s = (p + dni).split('').reduce((a, x, i) => a + x * [5, 4, 3, 2, 7, 6, 5, 4, 3, 2][i], 0), r = 11 - s % 11; return r === 11 ? 0 : r; };
    let p = pre || (sexo === 'F' ? '27' : '20'), x = dv(p);
    if (x === 10) { p = '23'; x = sexo === 'F' ? 4 : 9; }
    return p + '-' + dni + '-' + x;
  }
  /* texto del código de barras del DNI argentino (formato nuevo y viejo) */
  function leerDni(s) {
    const a = String(s || '').split('@').map(x => x.trim()); let r;
    if (a[0] === '' && a.length > 10) r = { dni: a[1], ape: a[4], nom: a[5], nac: a[7], sexo: a[8] };
    else if (a.length >= 7) r = { ape: a[1], nom: a[2], sexo: a[3], dni: a[4], nac: a[6], c: a[8] };
    if (!r || !/^[MFX]?\d{6,8}$/i.test(r.dni) || !r.ape) return null;
    const n = r.dni.replace(/\D/g, '');
    const o = { nombre: (r.nom + ' ' + r.ape).toUpperCase(), dni: (+n).toLocaleString('es-AR'), sexo: /^[MF]$/.test(r.sexo) ? r.sexo : '', nac: r.nac };
    if (/^\d{3}$/.test(r.c || '')) { o.cuil = r.c.slice(0, 2) + '-' + n.padStart(8, '0') + '-' + r.c[2]; o.cuilSeguro = true; }
    else if (o.sexo) o.cuil = cuil(n, o.sexo);
    return o;
  }
  window.Reservas = { letras, num, cifra, plata, dias, enLetras, poligono, abrir, campos, completar, generar, leerDni, cuil };
})();
