// config.js — configuration du front LettrePro (PROD). À charger AVANT les autres scripts.
// En local (localhost) : backend local. En ligne : backend Railway.
(function () {
  var host = location.hostname;
  // Site ouvert en http:// : on repasse tout de suite en https:// (redirection HTTPS de secours).
  if (location.protocol === 'http:' && /(^|\.)lettrepro\.app$/.test(host)) {
    location.replace('https://' + location.host + location.pathname + location.search + location.hash);
    return;
  }
  if (window.LETTREPRO_API) {
    window.API_BASE = window.LETTREPRO_API;
  } else if (host === 'localhost' || host === '127.0.0.1' || host === '') {
    window.API_BASE = 'http://' + (host || 'localhost') + ':5099';
  } else {
    window.API_BASE = 'https://lettrepro-production.up.railway.app';
  }

  // Parrainage : capturer ?ref= et le mémoriser 30 jours (cookie 1re partie)
  try {
    var m = location.search.match(/[?&]ref=([A-Za-z0-9]{4,12})/);
    if (m && m[1]) {
      var code = m[1].toUpperCase();
      var exp = new Date(Date.now() + 30 * 864e5).toUTCString();
      document.cookie = 'lp_ref=' + code + '; expires=' + exp + '; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
      try { localStorage.setItem('lp_ref', code); } catch (e) {}
    }
  } catch (e) {}
  window.getRefCode = function () {
    var c = (document.cookie.match(/(?:^|;\s*)lp_ref=([A-Za-z0-9]+)/) || [])[1];
    if (c) return c;
    try { return localStorage.getItem('lp_ref') || ''; } catch (e) { return ''; }
  };
})();

// Session de 30 min : tant que la personne est active, le jeton est renouvelé toutes les 5 min.
// 30 min sans rien faire = le jeton expire et il faut se reconnecter.
(function () {
  var actif = true;
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (e) {
    addEventListener(e, function () { actif = true; }, { passive: true, capture: true });
  });
  function renouveler() {
    var t; try { t = localStorage.getItem('lp_token'); } catch (e) {}
    if (!t || !actif || !window.API_BASE) return;
    actif = false;
    fetch(window.API_BASE + '/api/session/refresh', { method: 'POST', headers: { Authorization: 'Bearer ' + t } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.token && localStorage.getItem('lp_token') === t) localStorage.setItem('lp_token', d.token); })
      .catch(function () {});
  }
  setInterval(renouveler, 5 * 60 * 1000);
  addEventListener('load', renouveler);
})();
