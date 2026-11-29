/* ══════════════════════════════════════════════════════════════
   Menu mobile ☰ commun aux pages « Établissement » (drawer latéral).
   Injecte un bouton ☰ dans la <nav>, un tiroir + overlay dans <body>,
   et remplit les liens filtrés selon les permissions de l'utilisateur.
   Ne s'affiche que sur mobile (CSS dans etab-ui.css). Desktop = inchangé.
   ══════════════════════════════════════════════════════════════ */
(function () {
  var API = window.API_BASE;
  var token = localStorage.getItem('lp_token');
  var nav = document.querySelector('nav');
  if (!nav || document.querySelector('.etab-menu-toggle')) return;

  // Un autre onglet s'est connecté avec un autre compte : on recharge pour ne pas agir avec le mauvais compte
  window.addEventListener('storage', function (e) { if (e.key === 'lp_token') location.reload(); });

  var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  // Bouton ☰ (premier élément de la nav)
  var btn = document.createElement('button');
  btn.className = 'etab-menu-toggle';
  btn.setAttribute('aria-label', 'Ouvrir le menu');
  btn.textContent = '☰';
  btn.onclick = openDrawer;
  nav.insertBefore(btn, nav.firstChild);

  // Overlay + tiroir
  var overlay = document.createElement('div');
  overlay.className = 'etab-drawer-overlay';
  overlay.onclick = closeDrawer;
  document.body.appendChild(overlay);

  var drawer = document.createElement('div');
  drawer.className = 'etab-drawer';
  drawer.innerHTML =
    '<div class="etab-drawer-head"><span class="etab-drawer-title">Menu</span>' +
    '<button class="etab-drawer-close" aria-label="Fermer">✕</button></div>' +
    '<div class="etab-drawer-body"><p style="color:var(--muted);font-size:.85rem;padding:.6rem .8rem">Chargement…</p></div>';
  document.body.appendChild(drawer);
  drawer.querySelector('.etab-drawer-close').onclick = closeDrawer;

  function openDrawer() { document.body.classList.add('etab-drawer-open'); }
  function closeDrawer() { document.body.classList.remove('etab-drawer-open'); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  function logout() { localStorage.removeItem('lp_token'); location.href = 'login.html'; }

  // Construit le HTML d'un groupe de liens
  function section(label, items) {
    if (!items.length) return '';
    var h = '<div class="etab-drawer-label">' + label + '</div>';
    h += items.map(function (it) {
      var cur = it.href && it.href.toLowerCase() === here ? ' current' : '';
      if (it.action === 'logout')
        return '<button class="etab-drawer-item" data-logout="1">' + it.ic + ' ' + it.label + '</button>';
      return '<a class="etab-drawer-item' + cur + '" href="' + it.href + '">' + it.ic + ' ' + it.label + '</a>';
    }).join('');
    return h;
  }

  function render(me) {
    var perms = (me && me.permissions) || [];
    var isProv = me && me.role && me.role.est_proviseur;
    var has = function (list) { return list.some(function (p) { return perms.indexOf(p) >= 0; }); };
    var staff = isProv || has(['gerer_roles', 'gerer_membres', 'gerer_classes', 'creer_devoirs', 'corriger_devoirs', 'gerer_facturation', 'voir_stats_etablissement', 'gerer_emploi_du_temps', 'gerer_absences', 'envoyer_annonce_etablissement']);
    var isProf = has(['creer_devoirs', 'corriger_devoirs']);

    var gestion = [];
    if (staff) gestion.push({ href: 'proviseur-dashboard.html', ic: '🏫', label: 'Tableau de bord' });
    if (isProv || has(['gerer_roles', 'gerer_membres'])) gestion.push({ href: 'proviseur-roles.html', ic: '🛡️', label: 'Rôles & membres' });
    if (isProv || has(['gerer_classes'])) gestion.push({ href: 'proviseur-classes.html', ic: '🏫', label: 'Classes' });
    if (isProv || has(['gerer_emploi_du_temps'])) gestion.push({ href: 'emploi-du-temps.html', ic: '🗓️', label: 'Emploi du temps' });
    if (isProf) gestion.push({ href: 'prof-classes.html', ic: '📚', label: 'Mes classes (prof)' });
    if (isProv || has(['gerer_facturation'])) gestion.push({ href: 'facturation.html', ic: '💶', label: 'Facturation' });

    var eleve = [];
    if (me && !staff) {
      eleve.push({ href: 'vie-scolaire.html', ic: '🎒', label: 'Vie scolaire' });
      eleve.push({ href: 'eleve-devoirs.html', ic: '📚', label: 'Mes devoirs' });
      eleve.push({ href: 'mes-fichiers.html', ic: '📁', label: 'Mes fichiers' });
    }

    var commun = [];
    if (me) commun.push({ href: 'annonces.html', ic: '📣', label: 'Annonces' });

    var perso = [
      { href: 'dashboard.html', ic: '💼', label: 'Mon espace LettrePro' },
      { action: 'logout', ic: '⏻', label: 'Déconnexion' }
    ];

    var html = section('Gestion', gestion) + section('Espace élève', eleve) +
               section('Établissement', commun) + section('Mon compte', perso);
    var body = drawer.querySelector('.etab-drawer-body');
    body.innerHTML = html;
    // fermer le tiroir au clic sur un lien ; brancher la déconnexion
    body.querySelectorAll('.etab-drawer-item').forEach(function (el) {
      if (el.dataset.logout) el.onclick = logout;
      else el.addEventListener('click', closeDrawer);
    });
  }

  if (!token) { render(null); return; }
  fetch(API + '/api/etablissement/me', { headers: { 'Authorization': 'Bearer ' + token } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (me) { render(me); })
    .catch(function () { render(null); });
})();
