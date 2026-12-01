/* Téléphone : glisser le doigt de côté pour passer de Travail à Établissement (et inversement).
   Utilise le sélecteur déjà présent dans la barre (#mode-switch ou #prof-mode-switch) :
   Travail est à gauche, Établissement à droite. */
(function () {
  if (!('ontouchstart' in window)) return;
  var x0 = 0, y0 = 0, t0 = 0, ok = false;

  function scrollsSideways(el) {
    for (; el && el !== document.body; el = el.parentElement) {
      var ox = getComputedStyle(el).overflowX;
      if ((ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 2) return true;
    }
    return false;
  }

  document.addEventListener('touchstart', function (e) {
    var p = e.touches[0];
    var el = e.target;
    ok = e.touches.length === 1 && innerWidth <= 768 &&
      p.clientX > 24 && p.clientX < innerWidth - 24 &&          // bords : geste « retour » du téléphone
      !document.body.classList.contains('drawer-open') && !document.body.classList.contains('etab-drawer-open') &&
      !el.closest('input, textarea, select, [contenteditable], .modal, .modal-overlay, iframe') &&
      !scrollsSideways(el);
    x0 = p.clientX; y0 = p.clientY; t0 = Date.now();
  }, { passive: true });

  document.addEventListener('touchend', function (e) {
    if (!ok) return;
    ok = false;
    var p = e.changedTouches[0], dx = p.clientX - x0, dy = p.clientY - y0;
    if (Math.abs(dx) < 80 || Math.abs(dy) > Math.abs(dx) / 2 || Date.now() - t0 > 700) return;
    if (String(window.getSelection()).length) return;   // l'utilisateur sélectionnait du texte

    var sw = document.getElementById('prof-mode-switch') || document.getElementById('mode-switch');
    if (!sw || !sw.offsetParent || sw.children.length < 2) return;
    var tabs = sw.children;
    // L'onglet actif est celui écrit en blanc sur fond orange
    var cur = getComputedStyle(tabs[0]).color === 'rgb(255, 255, 255)' ? 0 : 1;
    var to = dx < 0 ? 1 : 0;                         // doigt vers la gauche → onglet de droite
    if (to === cur) return;

    document.body.style.transition = 'transform .18s ease, opacity .18s ease';
    document.body.style.transform = 'translateX(' + (dx < 0 ? '-' : '') + '25%)';
    document.body.style.opacity = '0';
    setTimeout(function () { tabs[to].click(); }, 160);
    // Si on reste sur la page (retour arrière, navigation annulée), on remet l'affichage
    setTimeout(function () { document.body.style.transform = ''; document.body.style.opacity = ''; }, 1500);
  }, { passive: true });

  window.addEventListener('pageshow', function () { document.body.style.transform = ''; document.body.style.opacity = ''; });
})();
