/* Revisión de precio: la página que ve el propietario. Se dibuja toda a partir de los datos guardados. */
(function () {
  var D = JSON.parse(document.getElementById('data').textContent);
  var A = D.agente || {}, P = D.prop || {}, C = (D.comps || []).filter(function (c) { return c.precio > 0 || c.dir; });
  var T = D.textos || {}, ALQ = D.op === 'alquiler', gente = ALQ ? 'interesados' : 'compradores';
  var V = A.color || '#0e3430', CB = A.marca === 'coldwell', O = CB ? '#1f69ff' : '#b38a42';
  var R = document.documentElement.style;
  R.setProperty('--c', V); R.setProperty('--o', O); R.setProperty('--o2', CB ? '#a9cbff' : '#e2c88f'); if (CB) document.documentElement.classList.add('cb');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (x) { return Math.round(x).toLocaleString('es-AR'); };
  var monP = P.moneda === '$' ? '$' : 'USD', mon = D.sugMoneda === '$' || D.sugMoneda === 'USD' ? D.sugMoneda : monP, TC = +D.tc > 0 ? +D.tc : null;
  var conv = function (x, m) { m = m === '$' ? '$' : 'USD'; if (!(x > 0)) return null; if (m === mon) return x; if (!TC) return null; return m === 'USD' ? x * TC : x / TC; };
  var mezcla = TC && (monP !== mon || (D.comps || []).some(function (c) { return c.precio > 0 && (c.moneda === '$' ? '$' : 'USD') !== mon; }));
  var plata = function (x, m) { return (m || mon) + ' ' + fmt(x); }, plataM = function (x) { return mon + ' ' + (x < 100 ? x.toFixed(1).replace('.', ',') : fmt(x)); };
  var ppm = function (o) { var v = conv(o.precio, o.moneda); return v && o.sup > 0 ? v / o.sup : null; };
  var prom = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
  var oficina = A.oficina || 'Veltri Propiedades', pal = oficina.split(' ');
  var brand = A.logo ? '<img class="logo" src="' + esc(A.logo) + '" alt="' + esc(oficina) + '">' : '<div class="brand">' + esc(pal[0].toUpperCase()) + (pal.length > 1 ? '<span>' + esc(pal.slice(1).join(' ').toUpperCase()) + '</span>' : '') + '</div>';
  var fecha = new Date(D.actualizado || Date.now()).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
  function dist(a, b) { var t = Math.PI / 180, dLa = (b.lat - a.lat) * t, dLo = (b.lng - a.lng) * t; var h = Math.pow(Math.sin(dLa / 2), 2) + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.pow(Math.sin(dLo / 2), 2); return 2 * 6371000 * Math.asin(Math.sqrt(h)); }
  var tieneLL = function (o) { return o.lat != null && o.lat !== '' && o.lng != null; };
  var distTxt = function (m) { return m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km'; };

  var ppmP = ppm(P), ppmC = C.map(ppm).filter(function (x) { return x; }), pC = ppmC.length ? prom(ppmC) : null;
  var dif = ppmP && pC ? (ppmP / pC - 1) * 100 : null;
  var sug = D.sugerido > 0 ? D.sugerido : null;
  var h = '<header class="hero">' + brand + '<small>' + (ALQ ? 'REVISIÓN DEL ALQUILER' : 'REVISIÓN DE PRECIO') + '</small><h1>' + esc(P.dir || 'Tu propiedad') + '</h1>' + (P.zona ? '<div class="z">' + esc(P.zona) + '</div>' : '') + '<div class="fecha">' + esc(fecha) + '</div></header>';
  var hayMapa = tieneLL(P) || C.some(tieneLL);
  var an = String(T.analisis || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  var num = 0, nro = function () { num++; return (num < 10 ? '0' : '') + num + ' · '; };
  h += '<nav class="tabs"><a href="#publicacion" class="on">Tu publicación</a>' +(C.length ? '<a href="#comparables">Comparables</a>' : '') + (an.length ? '<a href="#analisis">Análisis</a>' : '') + (sug ? '<a href="#propuesta">Propuesta</a>' : '') + '<a href="#contacto">Contacto</a></nav>';

  /* 1. Tu publicación */
  var k = [];
  if (P.precio > 0) k.push([plata(P.precio, monP), ALQ ? 'alquiler mensual publicado' : 'precio publicado']);
  if (P.sup > 0) k.push([fmt(P.sup) + ' m²', 'superficie']);
  if (P.dias > 0) k.push([fmt(P.dias), P.dias === 1 ? 'día publicada' : 'días publicada']);
  if (P.vis > 0) k.push([fmt(P.vis), 'visualizaciones']);
  if (P.consultas !== '' && P.consultas != null) k.push([fmt(+P.consultas), +P.consultas === 1 ? 'consulta' : 'consultas']);
  if (P.visitas !== '' && P.visitas != null) k.push([fmt(+P.visitas), +P.visitas === 1 ? 'visita' : 'visitas']);
  h += '<section class="sec" id="publicacion"><div class="h">' + nro() + 'TU PUBLICACIÓN</div><div class="h2">Cómo le fue a tu propiedad</div>';
  if (P.foto) h += '<div class="foto"><img src="' + esc(P.foto) + '" alt="" referrerpolicy="no-referrer"></div>';
  if (tieneLL(P)) h += '<div class="map mp chico" data-solo="1"></div><p class="ley">Dónde está tu propiedad' + (P.zona ? ', en ' + esc(P.zona) : '') + '.</p>';
  h += '<div class="kp">' + k.map(function (x) { return '<div><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>';
  if (P.vis > 0 && P.dias > 0) {
    var vd = P.vis / P.dias, nv = vd > 8 ? ['Interés alto', '#1f8a2e', '#e3f3e6'] : vd >= 5 ? ['Interés medio', '#a7820f', '#faf1d6'] : ['Interés bajo', '#c0392b', '#fbe9e7'];
    var vt = vd.toFixed(1).replace('.', ',');
    h += '<div class="sem" style="background:' + nv[2] + '"><i style="background:' + nv[1] + '"></i><p><b style="color:' + nv[1] + '">' + nv[0] + ':</b> ' + vt + ' visualizaciones por día. ' +
      (vd < 5 ? 'Los ' + gente + ' ven la propiedad en el listado, pero pocos entran a mirarla: es la señal típica de un precio por encima del mercado.' : vd <= 8 ? 'Hay interés, pero no alcanza para convertirse en visitas y ofertas.' : 'La propiedad llama la atención; si no llegan ofertas, el precio es lo que frena la decisión.') + '</p></div>';
  }
  h += '</section>';

  /* 2. El mercado (desactivado a pedido: no se muestran las barras de precio por m²) */
  if (false && pC) {
    var filas = [];
    if (ppmP) filas.push({ t: 'Tu propiedad', v: ppmP, yo: 1 });
    C.forEach(function (c, i) { var v = ppm(c); if (v) filas.push({ t: (i + 1) + '. ' + (c.dir || 'Comparable ' + (i + 1)), v: v }); });
    var mx = Math.max.apply(0, filas.map(function (f) { return f.v; }));
    h += '<section class="sec" id="mercado"><div class="h">' + nro() + 'EL MERCADO</div><div class="h2">Tu precio contra las propiedades parecidas</div>' +
      '<p class="lead">Comparamos el <b>precio por metro cuadrado</b>: es la forma más justa de comparar propiedades de distinto tamaño.</p><div class="bars">' +
      filas.sort(function (a, b) { return b.v - a.v; }).map(function (f) { return '<div class="bar' + (f.yo ? ' yo' : '') + '"><div class="t"><span>' + esc(f.t) + '</span><b>' + plataM(f.v) + '/m²</b></div><div class="r"><i style="width:' + Math.max(4, f.v / mx * 100) + '%"></i></div></div>'; }).join('') +
      '</div><p class="prom">Promedio de los comparables: <b>' + plataM(pC) + '/m²</b></p>';
    if (dif != null) {
      var orden = ppmC.concat([ppmP]).sort(function (a, b) { return b - a; }).indexOf(ppmP) + 1;
      h += '<div class="dest">' + (dif > 3 ? 'Hoy tu propiedad está publicada <b>un ' + Math.round(dif) + ' % por encima</b> del promedio de la zona.' : dif < -3 ? 'Hoy tu propiedad está publicada <b>un ' + Math.round(-dif) + ' % por debajo</b> del promedio de la zona.' : 'Hoy tu propiedad está publicada <b>en línea</b> con el promedio de la zona.') +
        (orden === 1 ? ' Es la más cara por metro cuadrado de las ' + (ppmC.length + 1) + ' que comparamos.' : ' Es la ' + orden + 'ª más cara por metro cuadrado de las ' + (ppmC.length + 1) + ' que comparamos.') + '</div>';
    }
    h += '</section>';
  }

  /* 3. Comparables */
  if (C.length) {
    var cTit = String(T.compTit || '').trim(), cTxt = String(T.compTxt || '').trim();
    h += '<section class="sec" id="comparables"><div class="h">' + nro() + 'COMPARABLES</div><div class="h2">' + (cTit ? esc(cTit) : 'Propiedades parecidas publicadas hoy') + '</div><p class="lead">' + (cTxt ? esc(cTxt).replace(/«Ver publicación»|Ver publicación/, '<b>Ver publicación</b>') : 'Son avisos reales: tocá <b>Ver publicación</b> para verlos en el portal.') + '</p>';
    if (hayMapa) { var sinU = C.filter(function (c) { return !tieneLL(c); }).length;
      h += '<div class="map mp"></div><p class="ley">' + (tieneLL(P) ? 'El pin ' + (CB ? 'azul claro' : 'dorado') + ' es tu propiedad; los números, los comparables.' : 'Los números son los comparables.') + (sinU ? ' ' + (sinU === 1 ? '1 comparable no tiene' : sinU + ' comparables no tienen') + ' ubicación exacta y no aparece' + (sinU === 1 ? '' : 'n') + ' en el mapa.' : '') + '</p>'; }
    C.forEach(function (c, i) {
      var v = ppm(c), ch = [];
      if (c.sup > 0) ch.push([fmt(c.sup), 'm²']);
      if (c.amb > 0) ch.push([fmt(c.amb), +c.amb === 1 ? 'ambiente' : 'ambientes']);
      if (c.banos > 0) ch.push([fmt(c.banos), +c.banos === 1 ? 'baño' : 'baños']);
      if (c.coch > 0) ch.push([fmt(c.coch), +c.coch === 1 ? 'cochera' : 'cocheras']);
      if (c.ant === 0) ch.push(['A estrenar', '']); else if (c.ant > 0) ch.push([fmt(c.ant), +c.ant === 1 ? 'año' : 'años']);
      if (v) ch.push([plataM(v), 'por m²']);
      if (c.dias > 0) ch.push([fmt(c.dias), 'días publicada']);
      if (c.vis > 0) ch.push([fmt(c.vis), 'visualizaciones']);
      if (tieneLL(P) && tieneLL(c)) ch.push([distTxt(dist(P, c)), 'de tu propiedad']);
      h += '<article class="card"><div class="im">' + (c.foto ? '<img src="' + esc(c.foto) + '" alt="" referrerpolicy="no-referrer" loading="lazy">' : '') + '<span class="n">' + (i + 1) + '</span></div><div class="bd"><div class="dir">' + esc(c.dir || 'Comparable ' + (i + 1)) + '</div>' +
        (c.precio > 0 ? '<div class="pr">' + plata(c.precio, c.moneda) + '</div>' : '') +
        (String(c.nota || '').trim() ? '<div class="plus"><i>✓</i>' + esc(String(c.nota).trim()) + '</div>' : '') +
        '<div class="chips">' + ch.map(function (x) { return '<div><b>' + esc(x[0]) + '</b>' + esc(x[1]) + '</div>'; }).join('') + '</div>' +
        (c.link ? '<a class="ver" href="' + esc(c.link) + '" target="_blank" rel="noopener">Ver publicación →</a>' : '') + '</div></article>';
    });
    h += '</section>';
  }

  /* Análisis */
  if (an.length) h += '<section class="sec" id="analisis"><div class="h">' + nro() + 'EL ANÁLISIS</div><div class="h2">Qué nos dicen los números</div><div class="an">' + an.map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('') + '</div></section>';

  /* 4. Qué ve el comprador */
  var cv = String(T.comprador || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  if (cv.length) h += '<section class="sec"><div class="h">' + nro() + (ALQ ? 'EL INTERESADO' : 'EL COMPRADOR') + '</div><div class="h2">' + (ALQ ? 'Qué mira el que busca alquilar' : 'Qué mira el que busca comprar') + '</div><ul class="lst">' + cv.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></section>';

  /* 5. Propuesta */
  if (sug) {
    var pAct = conv(P.precio, monP), baja = pAct ? pAct - sug : 0, pb = pAct ? baja / pAct * 100 : 0, ppmS = P.sup > 0 ? sug / P.sup : null;
    var res = [];
    if (ppmS && pC) {
      var dS = (ppmS / pC - 1) * 100;
      res.push('Queda a ' + plataM(ppmS) + '/m², ' + (dS > 3 ? 'un ' + Math.round(dS) + ' % arriba del promedio' : dS < -3 ? 'un ' + Math.round(-dS) + ' % debajo del promedio' : 'en línea con el promedio') + ' de los comparables.');
      var masBar = ppmC.filter(function (x) { return x > ppmS; }).length;
      if (masBar) res.push('Pasa a estar más conveniente que ' + masBar + ' de las ' + ppmC.length + ' propiedades que compiten con la tuya.');
    }
    res.push(ALQ ? 'Aparece en más búsquedas filtradas por precio y genera más consultas y visitas, para alquilarla antes.' : 'Aparece en más búsquedas filtradas por precio y genera más consultas y visitas.');
    /* frases escritas a mano por la asesora (si no hay, van las automáticas) */
    if (typeof T.ptos === 'string') res = T.ptos.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    var fBaja = typeof T.fBaja === 'string' ? T.fBaja.trim() : baja > 0 ? 'Una baja de ' + plata(baja) + ' (' + pb.toFixed(1).replace('.', ',').replace(',0', '') + ' %).' : '';
    h += '<section class="sec" id="propuesta"><div class="h">' + nro() + 'LA PROPUESTA</div><div class="h2">' + (ALQ ? 'Nuestro alquiler sugerido' : 'Nuestro precio sugerido') + '</div><div class="prop">' +
      (P.precio > 0 ? '<div class="a"><span>' + (ALQ ? 'ALQUILER ACTUAL' : 'PRECIO ACTUAL') + '</span><s>' + plata(P.precio, monP) + '</s>' + (monP !== mon && pAct ? '<small class="eq">equivale a ' + plata(pAct) + '</small>' : '') + '</div>' : '') +
      '<div class="b"><span>' + (ALQ ? 'ALQUILER SUGERIDO' : 'PRECIO SUGERIDO') + '</span><strong>' + plata(sug) + (ALQ ? '<small> por mes</small>' : '') + '</strong>' + (fBaja ? '<p>' + esc(fBaja) + '</p>' : '') + (monP !== mon ? '<p>Proponemos publicarla en ' + (mon === '$' ? 'pesos' : 'dólares') + '.</p>' : '') + '</div></div>' + (mezcla ? '<p class="tc"><a href="https://dolarhoy.com/cotizaciondolarblue" target="_blank" rel="noopener">Ver la cotización de hoy en DolarHoy →</a></p>' : '') +
      (res.length ? '<div class="res">' + res.map(function (s) { return '<div>' + esc(s) + '</div>'; }).join('') + '</div>' : '') +
      (T.mensaje ? '<div class="msg">' + esc(T.mensaje) + '</div>' : '') + '</section>';
  } else if (T.mensaje) h += '<section class="sec"><div class="msg">' + esc(T.mensaje) + '</div></section>';

  /* 6. Contacto */
  h += '<section class="sec" id="contacto"><div class="h">TU ASESORA</div><div class="ag">' + (A.foto ? '<img src="' + esc(A.foto) + '" alt="">' : CB ? '<span class="ini">' + esc(String(A.nombre || '').split(' ').map(function (x) { return x.charAt(0); }).join('').slice(0, 2)) + '</span>' : '') + '<div><b>' + esc(A.nombre || '') + '</b><div class="o">' + (A.cargo ? esc(A.cargo) + ' · ' : '') + esc(oficina) + '</div>' +
    (A.tel ? '<a href="tel:' + esc(String(A.tel).replace(/[^\d+]/g, '')) + '">' + esc(A.tel) + '</a>' : '') + (A.mail ? '<a href="mailto:' + esc(A.mail) + '">' + esc(A.mail) + '</a>' : '') + '</div></div>' +
    '<p class="nota">Los datos de los comparables son los publicados en los portales a la fecha de este informe. Los precios publicados pueden diferir del valor final de cierre.' + (CB ? ' Cada oficina de Coldwell Banker es de propiedad y gestión independiente.' : '') + '</p></section>';
  document.getElementById('app').innerHTML = h;

  /* mapa (teselas de OpenStreetMap) */
  function proy(lat, lng, z) { var s = 256 * Math.pow(2, z), x = (lng + 180) / 360 * s, si = Math.sin(lat * Math.PI / 180), y = (0.5 - Math.log((1 + si) / (1 - si)) / (4 * Math.PI)) * s; return { x: x, y: y }; }
  function mapa(W, H, pts) {
    var z = 17; if (pts.length > 1) for (; z >= 8; z--) { var Q0 = pts.map(function (p) { return proy(+p.lat, +p.lng, z); }); var xs0 = Q0.map(function (q) { return q.x; }), ys0 = Q0.map(function (q) { return q.y; }); if (Math.max.apply(0, xs0) - Math.min.apply(0, xs0) <= W - 70 && Math.max.apply(0, ys0) - Math.min.apply(0, ys0) <= H - 80) break; }
    var Q = pts.map(function (p) { return proy(+p.lat, +p.lng, z); }), xs = Q.map(function (q) { return q.x; }), ys = Q.map(function (q) { return q.y; });
    var x0 = (Math.max.apply(0, xs) + Math.min.apply(0, xs)) / 2 - W / 2, y0 = (Math.max.apply(0, ys) + Math.min.apply(0, ys)) / 2 - H / 2 - 10, t = '';
    for (var tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + W) / 256); tx++) for (var ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + H) / 256); ty++) t += '<img src="https://tile.openstreetmap.org/' + z + '/' + tx + '/' + ty + '.png" alt="" style="position:absolute;left:' + (tx * 256 - x0) + 'px;top:' + (ty * 256 - y0) + 'px;width:256px;height:256px">';
    var used = [], mk = '';
    pts.forEach(function (p, i) {
      var x = Q[i].x - x0, y = Q[i].y - y0, k2 = 0, OF = [[0, 0], [-24, 10], [24, 10], [0, 26], [-24, -16], [24, -16]], x1 = x, y1 = y;
      while (used.some(function (u) { return Math.hypot(u[0] - x, u[1] - y) < 26; }) && k2 < 5) { k2++; x = x1 + OF[k2][0]; y = y1 + OF[k2][1]; } used.push([x, y]);
      mk += p.n ? '<span style="position:absolute;left:' + (x - 15) + 'px;top:' + (y - 15) + 'px;width:30px;height:30px;border-radius:50%;background:' + V + ';color:#fff;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px">' + p.n + '</span>'
        : '<svg width="38" height="48" viewBox="0 0 34 44" style="position:absolute;left:' + (x - 19) + 'px;top:' + (y - 46) + 'px;z-index:2"><path d="M17 43s15-16 15-27A15 15 0 0 0 2 16c0 11 15 27 15 27z" fill="' + O + '" stroke="#fff" stroke-width="3"/><circle cx="17" cy="16" r="5.5" fill="#fff"/></svg>';
    });
    return '<div style="position:absolute;left:50%;top:0;width:' + W + 'px;height:' + H + 'px;margin-left:' + (-W / 2) + 'px">' + t + mk + '</div><span style="position:absolute;right:0;bottom:0;background:rgba(255,255,255,.85);font-size:10px;color:#555;padding:1px 6px">© OpenStreetMap</span>';
  }
  function dibujar() {
    document.querySelectorAll('.mp').forEach(function (m) {
      var W = m.clientWidth, H = m.clientHeight; if (!W || m.dataset.ok === String(W)) return; m.dataset.ok = W;
      var pts = []; if (tieneLL(P)) pts.push({ lat: P.lat, lng: P.lng });
      if (!m.dataset.solo) C.forEach(function (c, i) { if (tieneLL(c)) pts.push({ lat: c.lat, lng: c.lng, n: i + 1 }); });
      m.innerHTML = pts.length ? mapa(W, H, pts) : '';
    });
  }
  dibujar(); window.addEventListener('resize', dibujar);

  /* pestaña activa */
  var tabs = document.querySelectorAll('.tabs a');
  if (tabs.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) tabs.forEach(function (t) { t.classList.toggle('on', t.getAttribute('href') === '#' + e.target.id); }); }); }, { rootMargin: '-45% 0px -50% 0px' });
    ['publicacion', 'mercado', 'comparables', 'analisis', 'propuesta', 'contacto'].forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }
})();
