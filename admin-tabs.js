// Onglets du panneau admin (Tableau de bord / Établissements / Demandes de devis), avec le nombre de devis à traiter
(function () {
  var TABS = [['admin.html', '📊 Tableau de bord'], ['admin-etablissements.html', '🏫 Établissements'], ['admin-devis.html', '📄 Demandes de devis'], ['admin-abonnements.html', '💳 Abonnements'], ['admin-benefices.html', '💰 Bénéfices'], ['admin-couts.html', '🧮 Coût max / élève'], ['admin-profs.html', '🪪 Profs']];
  var here = location.pathname.split('/').pop() || 'admin.html';
  var st = document.createElement('style');
  st.textContent = '.adm-tabs{display:flex;gap:.4rem;flex-wrap:wrap;margin:0 0 1.5rem;border-bottom:1px solid var(--border);padding-bottom:.6rem}'
    + '.adm-tabs a{color:var(--muted);text-decoration:none;font-weight:700;font-size:.9rem;padding:.5rem .9rem;border-radius:10px;display:flex;align-items:center;gap:.4rem}'
    + '.adm-tabs a:hover{background:var(--card);color:var(--text)}'
    + '.adm-tabs a.on{background:color-mix(in srgb, var(--orange) 14%, transparent);color:var(--orange)}'
    + '.adm-tabs .n{background:var(--orange);color:#fff;font-size:.7rem;border-radius:999px;padding:.05rem .45rem}'
    // Toutes les pages admin tiennent dans la largeur de l'écran : pas de défilement de côté.
    // Un tableau qui ne tient pas en largeur s'affiche automatiquement en fiches (une fiche par ligne).
    + '.wrap table{width:100%}.table-wrap{overflow-x:visible!important}'
    + '.wrap table.fiches thead{display:none}.wrap table.fiches,.wrap table.fiches tbody,.wrap table.fiches tr,.wrap table.fiches td{display:block;width:100%!important;max-width:none!important}'
    + '.wrap table.fiches tr{border:1px solid var(--border);border-radius:11px;padding:.35rem .7rem;margin-bottom:.6rem}'
    + '.wrap table.fiches td{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.4rem .8rem;border-bottom:1px dashed var(--border);padding:.4rem 0;text-align:right;position:static!important;box-shadow:none!important;white-space:normal!important;overflow-wrap:anywhere}'
    + '.wrap table.fiches td:last-child{border-bottom:none}.wrap table.fiches td:empty{display:none}'
    + '.wrap table.fiches td::before{content:attr(data-label);color:var(--muted);font-size:.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.03em;text-align:left}'
    + '.wrap table.fiches td:first-child{display:block;text-align:left}.wrap table.fiches td:first-child::before{content:none}';
  document.head.appendChild(st);
  // Chaque case connaît le titre de sa colonne (affiché en mode fiches) ; on remesure à chaque nouvel affichage et redimensionnement
  var occupe = false;
  function ajuster() {
    if (occupe) return; occupe = true;
    document.querySelectorAll('.wrap table').forEach(function (t) {
      var h = [].map.call(t.querySelectorAll('thead th'), function (x) { return x.textContent.trim(); });
      t.querySelectorAll('tbody tr').forEach(function (tr) {
        [].forEach.call(tr.children, function (td, i) { if (td.dataset.label !== (h[i] || '')) td.dataset.label = h[i] || ''; });
      });
      t.classList.remove('fiches');
      var place = t.parentElement.clientWidth;
      if (place && t.scrollWidth > place + 1) t.classList.add('fiches');
    });
    occupe = false;
  }
  var attente;
  function plusTard() { clearTimeout(attente); attente = setTimeout(ajuster, 60); }
  new MutationObserver(function (m) { if (!occupe && m.some(function (x) { return x.type === 'childList'; })) plusTard(); })
    .observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', plusTard);
  ajuster();
  var bar = document.createElement('div');
  bar.className = 'adm-tabs';
  bar.innerHTML = TABS.map(function (t) {
    return '<a href="' + t[0] + '"' + (t[0] === here ? ' class="on"' : '') + '>' + t[1]
      + (t[0] === 'admin-devis.html' ? ' <span class="n" id="adm-devis-n" hidden></span>' : '') + '</a>';
  }).join('');
  var wrap = document.querySelector('.wrap');
  if (wrap) wrap.insertBefore(bar, wrap.firstChild);
  fetch(window.API_BASE + '/api/admin/devis', { headers: { Authorization: 'Bearer ' + localStorage.getItem('lp_token') } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      var n = d ? d.devis.filter(function (x) { return x.statut === 'en_attente'; }).length : 0;
      var el = document.getElementById('adm-devis-n');
      if (el && n) { el.textContent = n; el.hidden = false; }
    }).catch(function () {});
})();
