/* ══════════════════════════════════════════════════════════════
   Menu commun aux pages « Établissement ».
   - Ordinateur : barre latérale fixe à gauche (comme le tableau de bord).
   - Mobile : le même menu en tiroir ☰.
   Entrées filtrées selon les permissions + sélecteur « Travail / Établissement »
   centré dans la barre du haut (même place que sur le tableau de bord).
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
      var ic = '<span class="etab-ic">' + (it.ic.indexOf('.svg') > 0 ? '<img src="icons/menu/' + it.ic + '" alt="">' : it.ic) + '</span>';
      if (it.action === 'logout')
        return '<button class="etab-drawer-item" data-logout="1">' + ic + it.label + '</button>';
      return '<a class="etab-drawer-item' + cur + '" href="' + it.href + '"' + (it.admin ? ' data-admin="1" hidden' : '') + '>' + ic + it.label + '</a>';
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
    if (staff) gestion.push({ href: 'proviseur-dashboard.html', ic: 'accueil.svg', label: 'Tableau de bord' });
    if (isProv || has(['gerer_roles', 'gerer_membres'])) gestion.push({ href: 'proviseur-roles.html', ic: 'roles.svg', label: 'Rôles & membres' });
    if (isProv || has(['gerer_membres'])) gestion.push({ href: 'creer-comptes.html', ic: 'compte.svg', label: 'Créer des comptes' });
    if (staff) gestion.push({ href: 'discussion.html', ic: 'salles.svg', label: 'Discussion du personnel' });
    if (isProv || has(['gerer_classes'])) gestion.push({ href: 'proviseur-classes.html', ic: 'etablissement.svg', label: 'Classes' });
    if (isProv || has(['gerer_emploi_du_temps'])) gestion.push({ href: 'emploi-du-temps.html', ic: 'planning.svg', label: 'Emploi du temps' });
    if (isProf) gestion.push({ href: 'prof-classes.html', ic: 'cours.svg', label: 'Mes classes (prof)' });
    if (isProv || has(['gerer_facturation'])) gestion.push({ href: 'facturation.html', ic: 'credits.svg', label: 'Facturation' });

    var eleve = [];
    if (me && !staff) {
      eleve.push({ href: 'vie-scolaire.html', ic: 'etablissement.svg', label: 'Vie scolaire' });
      eleve.push({ href: 'emploi-du-temps.html', ic: 'planning.svg', label: 'Emploi du temps' });
      eleve.push({ href: 'eleve-devoirs.html', ic: 'cours.svg', label: 'Mes devoirs' });
      eleve.push({ href: 'mes-fichiers.html', ic: 'fichiers.svg', label: 'Mes fichiers' });
    }
    // Module « Code » : seulement si l'établissement l'a allumé
    if (me && (me.modules || []).indexOf('code') >= 0) (staff ? gestion : eleve).push({ href: 'code.html', ic: '💻', label: 'Code' });

    var commun = [];
    if (me) commun.push({ href: 'annonces.html', ic: 'annonces.svg', label: 'Annonces' });

    var perso = [
      { href: 'dashboard.html', ic: 'lettre.svg', label: 'Mon espace LettrePro' },
      { href: 'admin-etablissements.html', ic: '🛠', label: 'Super Admin', admin: true },
      { action: 'logout', ic: 'compte.svg', label: 'Déconnexion' }
    ];

    // Sous-onglets de la page (ex. Vie scolaire : Devoirs, Notes…) : dans le menu sur téléphone
    var page = [];
    document.querySelectorAll('.subnav a').forEach(function (a) {
      var t = a.textContent.trim(), i = t.indexOf(' ');
      page.push({ href: a.getAttribute('href'), ic: i > 0 ? t.slice(0, i) : '•', label: i > 0 ? t.slice(i + 1) : t });
    });
    var html = section('Sur cette page', page) + section('Gestion', gestion) + section('Espace élève', eleve) +
               section('Établissement', commun) + section('Mon compte', perso);
    var body = drawer.querySelector('.etab-drawer-body');
    body.innerHTML = html;
    // fermer le tiroir au clic sur un lien ; brancher la déconnexion
    body.querySelectorAll('.etab-drawer-item').forEach(function (el) {
      if (el.dataset.logout) el.onclick = logout;
      else el.addEventListener('click', closeDrawer);
    });
    if (me) addSwitch(staff || isProf);
    // Lien Super Admin seulement pour l'administrateur (la route refuse les autres comptes)
    var adm = body.querySelector('[data-admin]');
    if (me && adm) fetch(API + '/api/admin/etablissements', { headers: { 'Authorization': 'Bearer ' + token } })
      .then(function (r) { if (r.ok) adm.hidden = false; }).catch(function () {});
  }

  // Sélecteur « 💼 Travail / 🏫 Établissement » (prof-switch.js le remplace pour les profs marketplace)
  function addSwitch(staffLabel) {
    if (document.getElementById('prof-mode-switch') || document.getElementById('mode-switch')) return;
    var label = staffLabel ? 'Espace établissement' : 'Vie scolaire';
    var sw = document.createElement('div');
    sw.id = 'mode-switch';
    sw.className = 'etab-mode-switch';
    sw.innerHTML = '<a href="dashboard.html">💼 Travail</a><span class="on">🏫 ' + label + '</span>';
    var logo = nav.querySelector('.nav-logo');
    var anchor = (logo && logo.closest('nav > *')) || nav.firstElementChild;
    nav.insertBefore(sw, anchor ? anchor.nextSibling : null);
  }

  // Côté droit de la barre = le même que dans l'espace Travail : crédits, avatar, déconnexion
  var right = nav.lastElementChild;
  if (right && right !== btn && !right.matches('.nav-logo') && !right.querySelector('.nav-logo')) nav.removeChild(right);
  right = document.createElement('div');
  right.className = 'nav-right etab-bar-right';
  right.innerHTML = '<a class="credit-badge" href="dashboard.html?p=credits"><span class="dot"></span><span id="etab-credits">—</span> crédits</a>' +
    '<div class="avatar-btn" id="etab-avatar">?</div><button class="logout-btn">Déconnexion</button>';
  right.querySelector('.logout-btn').onclick = logout;
  nav.appendChild(right);
  if (token) fetch(API + '/api/me', { headers: { 'Authorization': 'Bearer ' + token } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !d.user) return;
      document.getElementById('etab-credits').textContent = d.user.credits || 0;
      document.getElementById('etab-avatar').textContent = (d.user.prenom || '?')[0].toUpperCase();
    }).catch(function () {});

  // Ordinateur : le tiroir devient une barre latérale fixe sous la barre du haut
  document.body.classList.add('etab-has-side');
  function navH() { document.documentElement.style.setProperty('--etab-nav-h', nav.offsetHeight + 'px'); }
  navH(); window.addEventListener('resize', navH);

  if (!token) { render(null); return; }

  // Le menu ne doit JAMAIS disparaître entre deux pages : on garde le dernier menu valide en mémoire.
  // Si /api/etablissement/me échoue un instant (serveur qui redémarre, réseau), on réessaie puis
  // on réaffiche l'ancien menu au lieu de le vider (sinon « Espace élève » et le reste sautent).
  var CACHE = 'etab_me';
  function cached() { try { return JSON.parse(sessionStorage.getItem(CACHE)); } catch (e) { return null; } }
  var vuAvant = cached();
  if (vuAvant) render(vuAvant);   // affiché tout de suite : pas de clignotement ni de menu vide

  function loadMe(essai) {
    fetch(API + '/api/etablissement/me', { headers: { 'Authorization': 'Bearer ' + token } })
      .then(function (r) {
        if (r.ok) return r.json();
        if (r.status === 401 || r.status === 403) return null;   // session finie / plus membre : acces-etab.js gère
        throw new Error('http ' + r.status);                     // 5xx / instable → on réessaie
      })
      .then(function (me) {
        if (me) { try { sessionStorage.setItem(CACHE, JSON.stringify(me)); } catch (e) {} render(me); }
        else if (!vuAvant) render(null);   // vraiment rien et aucun menu connu : menu minimal
      })
      .catch(function () {
        if (essai < 2) { setTimeout(function () { loadMe(essai + 1); }, 1500); return; }
        if (!vuAvant) render(null);        // après échecs : on garde l'ancien menu s'il existe
      });
  }
  loadMe(0);
})();
