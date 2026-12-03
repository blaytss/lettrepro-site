/* Pages réservées aux membres d'un établissement (même principe que admin.html) :
   rien ne s'affiche tant que le serveur n'a pas confirmé que le compte appartient à un établissement.
   Sinon : pas connecté → page de connexion, connecté sans établissement → son tableau de bord.
   À charger juste après config.js, dans le <head>. */
(function () {
  var de = document.documentElement;
  de.style.visibility = 'hidden';
  var token = localStorage.getItem('lp_token');
  if (!token) { location.replace('login.html'); return; }
  fetch(window.API_BASE + '/api/etablissement/me', { headers: { 'Authorization': 'Bearer ' + token } })
    .then(function (r) {
      if (r.ok) de.style.visibility = '';
      else location.replace(r.status === 401 ? 'login.html' : 'dashboard.html');
    })
    .catch(function () { location.replace('dashboard.html'); });
})();
