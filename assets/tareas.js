/* Tareas de Asistia: se guardan en esta compu y avisan a la hora del recordatorio (si el panel está abierto). */
(function () {
  const K = 'asistia_tareas';
  const AG = {
    yo: { n: 'Para mí', c: 'Yo', bg: '#f0f0f3', fg: '#3a3a3c' },
    lorena: { n: 'Lorena', c: 'L', bg: '#eaf3de', fg: '#27500a' },
    moni: { n: 'Moni', c: 'M', bg: '#fbeaf0', fg: '#72243e' },
    patricia: { n: 'Patricia', c: 'P', bg: '#e6f1fb', fg: '#0c447c' },
    romina: { n: 'Romina', c: 'R', bg: '#e7ecf6', fg: '#012169' }
  };
  const ESTADOS = { pendiente: 'Pendiente', proceso: 'En proceso', hecha: 'Hecha' };
  const T = window.AsistiaTareas = {
    AG, ESTADOS,
    all() { try { return JSON.parse(localStorage.getItem(K)) || []; } catch (e) { return []; } },
    save(l) { localStorage.setItem(K, JSON.stringify(l)); dispatchEvent(new Event('tareas')); },
    add(t) { const l = T.all(); const x = Object.assign({ id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), estado: 'pendiente', creada: Date.now() }, t); l.unshift(x); T.save(l); return x; },
    upd(id, cambios) { const l = T.all(); const x = l.find(t => t.id === id); if (!x) return; Object.assign(x, cambios); if ('rec' in cambios) x.avisado = 0; if (cambios.estado === 'hecha') x.hecha = Date.now(); T.save(l); return x; },
    del(id) { const l = T.all(); const i = l.findIndex(t => t.id === id); if (i < 0) return null; const [x] = l.splice(i, 1); T.save(l); return x; },
    restore(x) { const l = T.all(); l.unshift(x); T.save(l); },
    cuando(t) { return t.rec ? new Date(t.rec).getTime() : 0; },
    /* "hoy" = vencidas o con recordatorio hoy, que no estén hechas */
    deHoy() {
      const fin = new Date(); fin.setHours(23, 59, 59, 999);
      return T.all().filter(t => t.estado !== 'hecha' && t.rec && T.cuando(t) <= fin.getTime()).sort((a, b) => T.cuando(a) - T.cuando(b));
    },
    fecha(t) {
      if (!t.rec) return '';
      const d = new Date(t.rec), hoy = new Date(), man = new Date(Date.now() + 864e5), ay = new Date(Date.now() - 864e5);
      const hh = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
      if (d.toDateString() === hoy.toDateString()) return 'Hoy ' + hh;
      if (d.toDateString() === man.toDateString()) return 'Mañana ' + hh;
      if (d.toDateString() === ay.toDateString()) return 'Ayer ' + hh;
      return d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' ' + hh;
    },
    calendario(t) {
      const p = n => String(n).padStart(2, '0');
      const f = d => d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + 'T' + p(d.getHours()) + p(d.getMinutes()) + '00';
      const ini = t.rec ? new Date(t.rec) : new Date(Date.now() + 36e5), fin = new Date(ini.getTime() + 30 * 6e4);
      const quien = t.para && t.para !== 'yo' && AG[t.para] ? ' (' + AG[t.para].n + ')' : '';
      return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(t.texto + quien) +
        '&dates=' + f(ini) + '/' + f(fin) + '&details=' + encodeURIComponent('Tarea anotada en el panel de Asistia.');
    }
  };
  function avisarTarea(t) {
    const quien = t.para && t.para !== 'yo' && AG[t.para] ? ' · ' + AG[t.para].n : '';
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification('Recordatorio · Asistia', { body: t.texto + quien, tag: t.id, requireInteraction: true }); } catch (e) { }
    }
    if (window.avisar) avisar('⏰ ' + t.texto + quien, 9000);
  }
  function revisar() {
    const l = T.all(), ahora = Date.now(); let cambio = false;
    for (const t of l) if (t.estado !== 'hecha' && t.rec && !t.avisado && T.cuando(t) <= ahora) { t.avisado = 1; cambio = true; avisarTarea(t); }
    if (cambio) T.save(l);
  }
  function contador() { const n = T.deHoy().length; for (const e of document.querySelectorAll('#menuTareas,#tabTareas')) { e.textContent = n || ''; e.title = n ? n + ' para hoy' : ''; } }
  addEventListener('tareas', contador);
  document.addEventListener('DOMContentLoaded', contador);
  setInterval(() => { revisar(); contador(); }, 30000);
  addEventListener('load', () => setTimeout(revisar, 1200));
  addEventListener('storage', e => { if (e.key === K) dispatchEvent(new Event('tareas')); });
})();
