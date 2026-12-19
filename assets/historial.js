/* Asistia · registro de actividad del panel (queda guardado en este navegador) */
(function () {
  const DBN = 'asistia-historial';
  let dbp = null;
  function db() {
    return dbp || (dbp = new Promise(r => {
      try {
        const q = indexedDB.open(DBN, 1);
        q.onupgradeneeded = () => { const s = q.result.createObjectStore('ev', { keyPath: 'id' }); s.createIndex('ts', 'ts'); };
        q.onsuccess = () => r(q.result); q.onerror = () => r(null);
      } catch (e) { r(null); }
    }));
  }
  async function add(ev) {
    try {
      const d = await db(); if (!d) return;
      const o = Object.assign({ id: 'ev' + Date.now() + Math.random().toString(36).slice(2, 7), ts: Date.now() }, ev);
      if (o.archivo && !o.size) o.size = o.archivo.size;
      await new Promise(r => { const t = d.transaction('ev', 'readwrite'); t.objectStore('ev').put(o); t.oncomplete = r; t.onerror = r; });
    } catch (e) { /* el registro nunca debe frenar el trabajo */ }
  }
  async function all() {
    const d = await db(); if (!d) return [];
    return new Promise(r => { const q = d.transaction('ev').objectStore('ev').getAll(); q.onsuccess = () => r((q.result || []).sort((a, b) => b.ts - a.ts)); q.onerror = () => r([]); });
  }
  async function del(id) {
    const d = await db(); if (!d) return;
    await new Promise(r => { const t = d.transaction('ev', 'readwrite'); t.objectStore('ev').delete(id); t.oncomplete = r; t.onerror = r; });
  }
  /* borra varios de una vez; devuelve true solo si se borraron de verdad */
  async function delMany(ids) {
    const d = await db(); if (!d) return false;
    return new Promise(r => { const t = d.transaction('ev', 'readwrite'), s = t.objectStore('ev'); ids.forEach(id => s.delete(id)); t.oncomplete = () => r(true); t.onerror = t.onabort = () => r(false); });
  }
  async function quitarArchivo(id) {
    const d = await db(); if (!d) return;
    const o = await new Promise(r => { const q = d.transaction('ev').objectStore('ev').get(id); q.onsuccess = () => r(q.result); q.onerror = () => r(null); });
    if (!o) return; delete o.archivo; o.size = 0;
    await new Promise(r => { const t = d.transaction('ev', 'readwrite'); t.objectStore('ev').put(o); t.oncomplete = r; t.onerror = r; });
  }
  const money = (n, c) => (c || '$') + ' ' + Math.round(n || 0).toLocaleString('es-AR');
  function honorarios(p) {
    const tot = (p.secs || []).reduce((a, s) => a + (s.tot || 0), 0);
    const para = p.internal ? 'Liquidación interna' : (p.secs || []).map(s => s.name).join(' y ');
    add({
      tipo: 'honorarios', agente: p.agente,
      titulo: (p.tab === 'alq' ? 'Alquiler' : 'Compra y venta') + (p.dir ? ' · ' + p.dir : ''),
      detalle: [para + ': ' + money(tot, p.cur), p.cli ? 'Para ' + p.cli : ''].filter(Boolean).join(' · '),
      archivo: p.blob, nombreArchivo: (p.internal ? 'liquidacion-completa' : 'honorarios') + '.png'
    });
  }
  window.AsistiaLog = { add, all, del, delMany, quitarArchivo, honorarios };
})();
/* ACM vacío: se creó con «Nuevo» y no se le cargó nada. No se guarda ni se muestra. */
window.acmVacio = function (x) {
  if (!x || x.estado === 'terminado') return false;
  var t = function (v) { return String(v == null ? '' : v).trim(); };
  var po = x.portada || {}, p = x.propiedad || {}, f = x.foda || {}, pr = x.precios || {};
  if (t(po.direccion) || t(po.localidad) || po.foto) return false;
  if (t(p.descripcion) || t(p.sup) || p.foto || p.mapa || t(p.link)) return false;
  if (['fortalezas', 'oportunidades', 'debilidades', 'amenazas'].some(function (k) { return t(f[k]) && t(f[k]) !== t((f._auto || {})[k]); })) return false;
  if ((x.comparables || []).some(function (c) { return t(c.link) || t(c.direccion) || t(c.precio) || t(c.sup); })) return false;
  if (t(pr.prueba) || t(pr.publicacion) || t(pr.cierre)) return false;
  if (t(x.conclusiones && x.conclusiones.puntos)) return false;
  return true;
};
