/* Asistia · movimiento: onda al tocar botones y avisos que entran deslizando */
(function () {
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('pointerdown', function (e) {
    if (quieto || e.button) return;
    var b = e.target.closest && e.target.closest('.btn,button:not(.sin-onda)');
    if (!b || b.disabled) return;
    var cs = getComputedStyle(b);
    if (cs.position === 'static') b.style.position = 'relative';
    if (cs.overflow !== 'hidden') b.style.overflow = 'hidden';
    var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement('span');
    s.className = 'onda';
    s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
    b.appendChild(s);
    setTimeout(function () { s.remove(); }, 650);
  }, { passive: true });

  var caja, reloj;
  window.avisar = function (txt, ms) {
    if (!caja) {
      caja = document.createElement('div');
      caja.className = 'aviso'; caja.setAttribute('role', 'status');
      caja.innerHTML = '<i aria-hidden="true">✓</i><span></span>';
      document.body.appendChild(caja);
    }
    caja.lastChild.textContent = txt;
    caja.classList.remove('ve'); void caja.offsetWidth;
    var i = caja.firstChild; i.style.animation = 'none'; void i.offsetWidth; i.style.animation = '';
    caja.classList.add('ve');
    clearTimeout(reloj); reloj = setTimeout(function () { caja.classList.remove('ve'); }, ms || 2600);
  };
})();
