/* ══════════════════════════════════════════════════════════════
   Pastille « ! » qui clignote quand une annonce n'a pas été lue.
   - Espace LettrePro (tableau de bord) : sur « Espace établissement ».
   - Pages établissement : sur « Annonces » dans le menu.
   - Page Annonces : tout est marqué comme lu.
   ══════════════════════════════════════════════════════════════ */
(function () {
  var API = window.API_BASE, token = localStorage.getItem('lp_token');
  if (!token) return;
  var here = (location.pathname.split('/').pop() || '').toLowerCase();
  var H = { 'Authorization': 'Bearer ' + token };

  if (here === 'annonces.html') {   // on lit les annonces : plus rien de « non lu »
    fetch(API + '/api/annonces/vues', { method: 'POST', headers: H }).catch(function () {});
    return;
  }

  var st = document.createElement('style');
  st.textContent =
    '.lp-bang{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;' +
    'background:var(--red,#CF4141);color:#fff;font:800 .7rem/1 Figtree,system-ui,sans-serif;margin-left:.45rem;flex-shrink:0;' +
    'vertical-align:middle;animation:lp-bang 1.1s ease-in-out infinite}' +
    '@keyframes lp-bang{0%,100%{opacity:1;box-shadow:0 0 0 0 rgba(207,65,65,.6)}50%{opacity:.45;box-shadow:0 0 0 5px rgba(207,65,65,0)}}' +
    '@media (prefers-reduced-motion: reduce){.lp-bang{animation:none}}';
  document.head.appendChild(st);

  var espacePerso = here === 'dashboard.html' || here === 'prof-dashboard.html' || here === '';
  var cibles = espacePerso ? '#etab-link, #ms-etab, [data-etab-pill]' : '.etab-drawer-item[href="annonces.html"]';

  fetch(API + '/api/annonces/non-lues', { headers: H })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      var n = d && d.non_lues;
      if (!n) return;
      var titre = n + ' annonce' + (n > 1 ? 's' : '') + ' non lue' + (n > 1 ? 's' : '');
      function poser() {
        document.querySelectorAll(cibles).forEach(function (el) {
          if (el.querySelector('.lp-bang')) return;
          var b = document.createElement('span');
          b.className = 'lp-bang'; b.textContent = '!'; b.title = titre; b.setAttribute('aria-label', titre);
          el.appendChild(b);
        });
      }
      poser();
      // Les menus sont construits après coup (et parfois réécrits) : on repose la pastille au besoin
      var obs = new MutationObserver(poser);
      obs.observe(document.body, { childList: true, subtree: true });
      setTimeout(function () { obs.disconnect(); }, 15000);
    })
    .catch(function () {});
})();
