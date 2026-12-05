// Onglets du panneau admin (Tableau de bord / Établissements / Demandes de devis), avec le nombre de devis à traiter
(function () {
  var TABS = [['admin.html', '📊 Tableau de bord'], ['admin-etablissements.html', '🏫 Établissements'], ['admin-devis.html', '📄 Demandes de devis'], ['admin-benefices.html', '💰 Bénéfices'], ['admin-couts.html', '🧮 Coût max / élève']];
  var here = location.pathname.split('/').pop() || 'admin.html';
  var st = document.createElement('style');
  st.textContent = '.adm-tabs{display:flex;gap:.4rem;flex-wrap:wrap;margin:0 0 1.5rem;border-bottom:1px solid var(--border);padding-bottom:.6rem}'
    + '.adm-tabs a{color:var(--muted);text-decoration:none;font-weight:700;font-size:.9rem;padding:.5rem .9rem;border-radius:10px;display:flex;align-items:center;gap:.4rem}'
    + '.adm-tabs a:hover{background:var(--card);color:var(--text)}'
    + '.adm-tabs a.on{background:color-mix(in srgb, var(--orange) 14%, transparent);color:var(--orange)}'
    + '.adm-tabs .n{background:var(--orange);color:#fff;font-size:.7rem;border-radius:999px;padding:.05rem .45rem}';
  document.head.appendChild(st);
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
