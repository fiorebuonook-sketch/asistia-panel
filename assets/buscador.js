/* Asistia · buscador de todo el panel: ACM, tareas, revisiones de precio, historial, secciones y agentes.
   Solo lee lo que está guardado en esta compu; no manda nada a ningún lado. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const AG = {
    lorena: { n: 'Lorena', bg: '#eaf3de', fg: '#27500a', db: 'acm-veltri', fb: 'acm_fallback' },
    moni: { n: 'Moni', alias: 'monica', bg: '#fbeaf0', fg: '#72243e', db: 'acm-veltri-moni', fb: 'acm_fallback_moni' },
    patricia: { n: 'Patricia', bg: '#e6f1fb', fg: '#0c447c' },
    romina: { n: 'Romina', bg: '#e7ecf6', fg: '#003979', db: 'acm-romina-cb', fb: 'acm_fallback_romina' }
  };
  const agKey = a => { const s = norm(a); return s.startsWith('mon') ? 'moni' : AG[s] ? s : ''; };
  const T = {
    acm: ['ACM', '#e6f1fb', '#0c447c', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
    tarea: ['Tarea', '#f0f0f3', '#3a3a3c', '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 12l3 3 5-6"/>'],
    ficha: ['Ficha', '#e7f3ee', '#0e3430', '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M9 6h6M9 15h6M9 18h4"/>'],
    revision: ['Baja de precio', '#fbf3e4', '#7a5418', '<path d="M3 7h9l9 9-5 5-9-9V3"/><circle cx="7.5" cy="7.5" r="1.3"/>'],
    honorarios: ['Honorarios', '#faeeda', '#633806', '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2"/>'],
    escaneo: ['Escaneo', '#e8f2ff', '#0066d6', '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>'],
    pdf: ['PDF', '#eeedfe', '#3c3489', '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'],
    ir: ['Ir a', '#f0f0f3', '#3a3a3c', '<path d="M5 12h14M13 6l6 6-6 6"/>']
  };
  const IR = [['Inicio', 'index.html', ''], ['Tareas', 'tareas.html', 'pendientes'], ['ACM', 'acm.html', 'analisis mercado'], ['Fichas', 'ficha.html', 'propiedad'], ['Baja de precio', 'revision.html', 'revision'], ['Reservas', 'reservas.html', 'contrato alquiler venta formulario dni'], ['Honorarios', 'honorarios.html', 'calculadora comision'], ['Escáner', 'escaner.html', 'escanear foto dni'], ['PDF', 'pdf.html', 'firma juntar editar'], ['Historial', 'historial.html', 'movimientos'],
    ['ACM de Lorena', 'acm.html#lorena', 'veltri'], ['ACM de Moni', 'acm.html#moni', 'monica veltri'], ['ACM de Romina', 'acm.html#romina', 'coldwell'], ['Nuevo ACM para Lorena', 'acm/lorena.html#nuevo', ''], ['Nuevo ACM para Moni', 'acm/moni.html#nuevo', 'monica'], ['Nuevo ACM para Romina', 'acm/romina.html#nuevo', ''], ['Honorarios de Moni', 'honorarios/moni.html#calculadora', 'monica'], ['Honorarios de Patricia', 'honorarios/patricia.html#hf-7q2k', 'remax']];

  function leer(nombre, tabla, fb) {
    return new Promise(r => {
      const alt = () => { try { r(JSON.parse(localStorage.getItem(fb)) || []); } catch (e) { r([]); } };
      try {
        const q = indexedDB.open(nombre, 1);
        q.onupgradeneeded = () => q.result.createObjectStore(tabla, { keyPath: 'id' });
        q.onerror = alt;
        q.onsuccess = () => { const d = q.result, g = d.transaction(tabla).objectStore(tabla).getAll(); g.onsuccess = () => { r(g.result || []); d.close(); }; g.onerror = () => { r([]); d.close(); }; };
      } catch (e) { alt(); }
    });
  }
  const fecha = t => t ? new Date(t).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) : '';
  async function juntar() {
    const out = [], mas = (g, t, titulo, sub, url, ts, ag, extra) => out.push({ g, t, titulo, sub, url, ts: ts || 0, ag, k: norm([titulo, sub, T[t][0], ag && AG[ag] ? AG[ag].n + ' ' + (AG[ag].alias || '') : '', extra].join(' ')), kt: norm(titulo) });
    const ks = Object.keys(AG).filter(k => AG[k].db);
    const [acm, rev, his] = await Promise.all([Promise.all(ks.map(k => leer(AG[k].db, 'acms', AG[k].fb))), leer('asistia-revisiones', 'rev'), window.AsistiaLog ? AsistiaLog.all() : []]);
    ks.forEach((k, i) => acm[i].forEach(x => {
      if (window.acmVacio && acmVacio(x)) return; const p = x.portada || {};
      mas('ACM', 'acm', (p.direccion || 'ACM sin dirección') + (p.localidad ? ' · ' + p.localidad : ''), (x.operacion === 'alquiler' ? 'Alquiler · ' : 'Venta · ') + (x.estado === 'terminado' ? 'Entregado' : 'Para terminar') + ' · ' + fecha(x.actualizado), 'acm/' + k + '.html#' + encodeURIComponent(x.id), x.actualizado, k);
    }));
    if (window.AsistiaTareas) AsistiaTareas.all().forEach(t => mas('Tareas', 'tarea', t.texto, (t.estado === 'hecha' ? 'Hecha' : AsistiaTareas.ESTADOS[t.estado] || 'Pendiente') + (t.rec ? ' · ' + AsistiaTareas.fecha(t) : ''), 'tareas.html#t=' + encodeURIComponent(t.id), (t.creada || 0) - (t.estado === 'hecha' ? 1e12 : 0), AG[t.para] ? t.para : ''));
    rev.forEach(x => { const p = x.prop || {}; if (!p.dir && !p.link && !x.link) return; mas('Bajas de precio', 'revision', p.dir || 'Sin dirección', (x.link ? 'Con link · ' : '') + fecha(x.actualizado), 'revision.html#' + encodeURIComponent(x.id), x.actualizado, agKey(x.ag)); });
    /* lo mismo hecho varias veces aparece una sola vez, la última */
    const ya = new Map();
    his.forEach(e => { const t = T[e.tipo] ? e.tipo : 'pdf', c = t + '|' + norm(e.titulo) + '|' + agKey(e.agente); if (ya.has(c)) { const o = ya.get(c); o.n++; o.k += ' ' + norm(e.detalle + ' ' + (e.nombreArchivo || '')); return; }
      mas('Historial', t, e.titulo || T[t][0], T[t][0] + (e.detalle ? ' · ' + e.detalle : '') + ' · ' + fecha(e.ts), 'historial.html#ev=' + encodeURIComponent(e.id), e.ts, agKey(e.agente), e.nombreArchivo); const o = out[out.length - 1]; o.n = 1; ya.set(c, o); });
    IR.forEach(([n, u, x]) => mas('Secciones', 'ir', n, '', u, 0, '', x));
    return out;
  }

  let D, datos = [], lista = [], act = 0, turno = 0;
  const raiz = document.currentScript ? new URL('../', document.currentScript.src).href : '';
  function pintar() {
    const q = norm(D.i.value).trim(), w = q.split(/\s+/).filter(Boolean), GR = ['ACM', 'Tareas', 'Bajas de precio', 'Historial', 'Secciones'];
    const van = w.length ? datos.filter(o => w.every(p => o.k.includes(p))) : [];
    const punt = o => (w.length && w.every(p => o.kt.includes(p)) ? 2 : 0) + (o.kt.startsWith(q) ? 1 : 0);
    lista = []; let h = '';
    if (w.length) for (const g of GR) {
      const l = van.filter(o => o.g === g).sort((a, b) => punt(b) - punt(a) || b.ts - a.ts); if (!l.length) continue;
      const tope = D.todo === g ? 60 : g === 'Historial' ? 6 : 5;
      h += `<p class="bg">${g} <b>${l.length}</b></p>`;
      l.slice(0, tope).forEach(o => { const t = T[o.t], a = AG[o.ag]; h += `<a class="br" role="option" id="bo${lista.length}" href="${esc(raiz + o.url)}"><span class="bi" style="background:${t[1]};color:${t[2]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${t[3]}</svg></span><span class="bt"><b>${esc(o.titulo)}</b>${o.sub || o.n > 1 ? `<small>${esc(o.sub)}${o.n > 1 ? ' · ' + o.n + ' veces' : ''}</small>` : ''}</span>${a ? `<em style="background:${a.bg};color:${a.fg}">${a.n}</em>` : ''}</a>`; lista.push(o); });
      if (l.length > tope) h += `<button type="button" class="bm sin-onda" data-g="${g}">Ver ${Math.min(l.length, 60) - tope} más</button>`;
    }
    D.r.innerHTML = h || (w.length ? '<p class="bv">No encontré nada con eso. Probá con una parte de la dirección o del nombre.</p>' : '<p class="bv">Escribí una calle, un nombre o una tarea. Busca en todo lo que está guardado en esta compu.</p>');
    act = 0; marcar();
  }
  function marcar(mover) {
    D.r.querySelectorAll('.br').forEach((e, i) => { e.setAttribute('aria-selected', i === act); if (i === act && mover) e.scrollIntoView({ block: 'nearest' }); });
    D.i.setAttribute('aria-activedescendant', lista.length ? 'bo' + act : '');
  }
  function ir(a, nueva) {
    if (nueva) return; const u = new URL(a.href), misma = u.pathname === location.pathname;
    D.d.close(); if (misma && u.hash) { location.hash = u.hash; location.reload(); } else location.href = a.href;
  }
  async function abrir() {
    if (!D) {
      const d = document.createElement('dialog'); d.className = 'busd'; d.setAttribute('aria-label', 'Buscar en el panel');
      d.innerHTML = '<div class="bh0"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="text" placeholder="Buscar dirección, tarea o archivo" aria-label="Buscar" role="combobox" aria-expanded="true" aria-controls="busR" autocomplete="off" spellcheck="false" enterkeyhint="go"><button type="button" class="sin-onda" aria-label="Cerrar">Cerrar</button></div><div class="bres" id="busR" role="listbox" aria-label="Resultados"></div>';
      document.body.appendChild(d); D = { d, i: d.querySelector('input'), r: d.querySelector('.bres'), todo: '' };
      D.i.addEventListener('input', () => { D.todo = ''; pintar(); });
      d.addEventListener('click', e => {
        if (e.target === d || e.target.closest('.bh0 button')) { d.close(); return; }
        const m = e.target.closest('.bm'); if (m) { D.todo = m.dataset.g; const y = D.r.scrollTop; pintar(); D.r.scrollTop = y; D.i.focus(); return; }
        const a = e.target.closest('.br'); if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); ir(a); }
      });
      d.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (lista.length) { act = (act + (e.key === 'ArrowDown' ? 1 : -1) + lista.length) % lista.length; marcar(true); } }
        else if (e.key === 'Enter' && e.target === D.i) { e.preventDefault(); const a = D.r.querySelectorAll('.br')[act]; if (a) ir(a); }
      });
    }
    if (D.d.open) return; const m = document.getElementById('masD'); if (m && m.open) m.close();
    D.i.value = ''; D.todo = ''; pintar(); D.d.showModal(); D.i.focus();
    const n = ++turno, x = await juntar(); if (n === turno) { datos = x; pintar(); }
  }
  window.AsistiaBuscar = abrir;
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-buscar]')) abrir(); });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) { e.preventDefault(); abrir(); } });
})();
