// sidebar.js — réutilise le VRAI menu latéral du dashboard (mêmes classes/CSS) sur les autres pages.
// Desktop uniquement (< 900px : masqué, les pages gardent leur affichage mobile).
(function () {
  try { if (!localStorage.getItem('lp_token')) return; } catch (e) { return; }

  var API = (window.API_BASE || '');
  var page = (location.pathname.split('/').pop() || '').toLowerCase();
  var tok = localStorage.getItem('lp_token');

  // CSS repris à l'identique du dashboard (.sidebar-item etc.), scopé sous #lp-ss.
  var css =
    '#lp-ss{display:none}' +
    '@media(min-width:900px){' +
      'body.lp-ss-on{padding-left:220px!important}' +
      '#lp-ss{display:flex!important;flex-direction:column;gap:.25rem;position:fixed;top:0;left:0;width:220px;height:100vh;overflow-y:auto;background:var(--surface,#fff);border-right:1px solid var(--border,#eee);padding:1.5rem 1rem;z-index:50}' +
    '}' +
    "#lp-ss .sidebar-item{display:flex;align-items:center;gap:.65rem;padding:.65rem .85rem;border-radius:var(--radius-sm,10px);font-size:.88rem;font-weight:500;color:var(--muted,#76695A);cursor:pointer;transition:all .2s ease;text-decoration:none;border:none;background:none;width:100%;text-align:left}" +
    '#lp-ss .sidebar-item:hover{background:var(--card,#F8F1E8);color:var(--text,#22190F)}' +
    '#lp-ss .sidebar-item.active{background:var(--orange-glow,rgba(232,105,42,.15));color:var(--orange,#e8692a);font-weight:700}' +
    '#lp-ss .sidebar-item .icon{font-size:1rem;width:22px;text-align:center;flex:0 0 auto}' +
    '#lp-ss .sidebar-item .icon img{width:22px;height:22px;display:block}' +
    '#lp-ss .sidebar-sep{height:1px;background:var(--border,#eee);margin:.75rem 0}';

  // Markup repris du dashboard ; les onglets internes pointent vers dashboard.html?p=…
  var html =
    '<a class="sidebar-item" href="dashboard.html?p=generate"><span class="icon"><img src="icons/menu/lettre.svg" alt=""></span> Générer une lettre</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=cv"><span class="icon"><img src="icons/menu/cv.svg" alt=""></span> Créer un CV</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=improve"><span class="icon"><img src="icons/menu/ameliorer.svg" alt=""></span> Améliorer</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=study"><span class="icon"><img src="icons/menu/cours.svg" alt=""></span> Cours &amp; Révisions</a>' +
    '<a class="sidebar-item" data-admin style="display:none" href="programme.html"><span class="icon"><img src="icons/menu/carte.svg" alt=""></span> Programme de révision</a>' +
    '<a class="sidebar-item" data-admin style="display:none" href="cpp.html"><span class="icon"><img src="icons/menu/cpp.svg" alt=""></span> S\'entraîner en C++</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=enregistrer"><span class="icon"><img src="icons/menu/micro.svg" alt=""></span> Enregistrer un cours</a>' +
    '<a class="sidebar-item" data-visio href="explorer.html"><span class="icon"><img src="icons/menu/explorer.svg" alt=""></span> Explorer les profs</a>' +
    '<a class="sidebar-item" data-visio href="dashboard.html?p=myprofs"><span class="icon"><img src="icons/menu/salles.svg" alt=""></span> Mes profs</a>' +
    '<a class="sidebar-item" data-visio href="dashboard.html?p=classes"><span class="icon"><img src="icons/menu/cours.svg" alt=""></span> Mes classes</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=planning"><span class="icon"><img src="icons/menu/planning.svg" alt=""></span> Mon planning</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=quete"><span class="icon"><img src="icons/menu/quete.svg" alt=""></span> Quête du jour</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=cahiers"><span class="icon"><img src="icons/menu/vacances.svg" alt=""></span> Cahier de vacances</a>' +
    '<a class="sidebar-item" id="lp-salles-link" href="salles.html"><span class="icon"><img src="icons/menu/salles.svg" alt=""></span> Salles de travail</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=history"><span class="icon"><img src="icons/menu/lettres.svg" alt=""></span> Mes lettres</a>' +
    '<a class="sidebar-item" href="ambassadeur.html"><span class="icon"><img src="icons/menu/ambassadeur.svg" alt=""></span> Ambassadeur</a>' +
    '<div class="sidebar-sep"></div>' +
    '<a class="sidebar-item" href="dashboard.html?p=credits"><span class="icon"><img src="icons/menu/credits.svg" alt=""></span> Crédits</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=abonnement"><span class="icon"><img src="icons/menu/abonnement.svg" alt=""></span> Abonnement</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=apparence"><span class="icon"><img src="icons/menu/apparence.svg" alt=""></span> Apparence</a>' +
    '<a class="sidebar-item" href="dashboard.html?p=account"><span class="icon"><img src="icons/menu/compte.svg" alt=""></span> Mon compte</a>';

  function mount() {
    if (document.getElementById('lp-ss')) return;
    var style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
    var aside = document.createElement('aside'); aside.id = 'lp-ss'; aside.innerHTML = html;
    document.body.appendChild(aside);
    document.body.classList.add('lp-ss-on');

    // Onglet actif = page courante
    aside.querySelectorAll('.sidebar-item').forEach(function (a) {
      var href = (a.getAttribute('href') || '');
      if (page && href.indexOf('dashboard.html') === -1 && href.split('?')[0] === page) a.classList.add('active');
    });

    // Lien Admin (mêmes emails que le dashboard) + solde "Salles" selon la config.
    var ADMIN_EMAILS_FRONT = ['lettrepro.sg@gmail.com'];
    fetch(API + '/api/me', { headers: { Authorization: 'Bearer ' + tok } })
      .then(function (r) { return r.json(); }).then(function (d) {
        var email = ((d.user || {}).email || '').toLowerCase();
        // pas encore ouvert aux élèves (le serveur refuse aussi)
        if (ADMIN_EMAILS_FRONT.indexOf(email) !== -1) aside.querySelectorAll('[data-admin]').forEach(function (a) { a.style.display = ''; });
        if (ADMIN_EMAILS_FRONT.indexOf(email) !== -1 && !document.getElementById('lp-admin-link')) {
          var link = document.createElement('a');
          link.id = 'lp-admin-link'; link.href = 'admin.html'; link.className = 'sidebar-item';
          link.innerHTML = '<span class="icon"><img src="icons/menu/accueil.svg" alt=""></span> Admin';
          aside.insertBefore(link, aside.firstChild);
        }
      }).catch(function () {});

    fetch(API + '/api/auth/config').then(function (r) { return r.json(); }).then(function (c) {
      if (c && c.salles_enabled === false) { var s = document.getElementById('lp-salles-link'); if (s) s.style.display = 'none'; }
      // Visios éteintes : on retire les entrées « profs » du menu (elles mèneraient à des pages vides).
      if (c && !c.visio_enabled) document.querySelectorAll('#lp-ss [data-visio]').forEach(function (e) { e.style.display = 'none'; });
    }).catch(function () {});
  }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
