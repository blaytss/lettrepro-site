/* ══════════════════════════════════════════════════════════════
   Messages au design LettrePro (remplace les fenêtres grises du navigateur).
   - alert(msg)          → notification en haut de l'écran, disparaît seule.
   - await uiConfirm(msg) → fenêtre « Annuler / Confirmer », renvoie true/false.
   Couleurs = variables du thème (--surface, --border, --orange…), donc
   suit le mode clair/sombre et la couleur choisie.
   ══════════════════════════════════════════════════════════════ */
(function () {
  // Mot de passe provisoire pas encore changé : le serveur refuse tout -> page dédiée
  if (window.fetch && !/changer-mot-de-passe\.html$/.test(location.pathname)) {
    var _fetch = window.fetch;
    window.fetch = function () {
      return _fetch.apply(this, arguments).then(function (res) {
        if (res.status === 403) {
          res.clone().json().then(function (d) { if (d && d.must_change_password) location.href = 'changer-mot-de-passe.html'; }).catch(function () {});
        }
        return res;
      });
    };
  }

  var css =
    '.uid-stack{position:fixed;top:78px;left:50%;transform:translateX(-50%);z-index:3000;display:flex;flex-direction:column;gap:.6rem;width:min(440px,calc(100vw - 2rem));pointer-events:none}' +
    '.uid-toast{pointer-events:auto;display:flex;gap:.75rem;align-items:flex-start;background:var(--surface,#fff);color:var(--text,#22190F);border:1px solid var(--border,#EADFD2);border-left:4px solid var(--uid-c);border-radius:14px;padding:.85rem 1rem;box-shadow:0 12px 34px rgba(0,0,0,.22);font:500 .92rem/1.45 Figtree,system-ui,sans-serif;animation:uid-in .22s ease}' +
    '.uid-toast.out{animation:uid-out .2s ease forwards}' +
    '.uid-ic{flex-shrink:0;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:.85rem;font-weight:800;color:#fff;background:var(--uid-c)}' +
    '.uid-msg{flex:1;padding-top:.15rem;white-space:pre-line;word-break:break-word}' +
    '.uid-x{background:none;border:none;color:var(--muted,#76695A);font-size:1.1rem;line-height:1;cursor:pointer;padding:.1rem .2rem}' +
    '.uid-ov{position:fixed;inset:0;z-index:3100;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:1rem;animation:uid-fade .15s ease}' +
    '.uid-box{background:var(--surface,#fff);color:var(--text,#22190F);border:1px solid var(--border,#EADFD2);border-radius:18px;padding:1.5rem 1.5rem 1.25rem;width:min(420px,100%);box-shadow:0 24px 60px rgba(0,0,0,.35);font-family:Figtree,system-ui,sans-serif;animation:uid-in .2s ease}' +
    '.uid-box .uid-ic{width:40px;height:40px;font-size:1.1rem;margin-bottom:.85rem}' +
    '.uid-box p{font-size:1rem;font-weight:600;line-height:1.45;margin:0 0 1.3rem;white-space:pre-line}' +
    '.uid-btns{display:flex;gap:.6rem;justify-content:flex-end}' +
    '.uid-btns button{font:700 .9rem Figtree,system-ui,sans-serif;border-radius:11px;padding:.65rem 1.15rem;cursor:pointer;border:1px solid var(--border,#EADFD2)}' +
    '.uid-no{background:var(--card,#F8F1E8);color:var(--text,#22190F)}' +
    '.uid-yes{background:var(--uid-c);border-color:var(--uid-c)!important;color:#fff}' +
    '@keyframes uid-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}' +
    '@keyframes uid-out{to{opacity:0;transform:translateY(-8px)}}' +
    '@keyframes uid-fade{from{opacity:0}}';
  var st = document.createElement('style');
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  // Type deviné à partir du texte : succès, problème, ou simple info
  function kind(msg) {
    var m = msg.toLowerCase();
    if (/^(✓|✅|🎉)|enregistr|envoy|copi[ée]|ajout[ée]|supprim[ée]|bien re[çc]u|c'est fait|merci/.test(m) && !/impossible|erreur|échec|echec/.test(m))
      return { c: 'var(--green,#1E9E5F)', ic: '✓' };
    if (/erreur|impossible|refus|invalide|échec|echec|indique|choisis|remplis|manque|vide|trop|doit|requis|obligatoire|n'est pas|pas de|aucun|introuvable|expir|non autoris|accès/.test(m))
      return { c: 'var(--orange,#C2501A)', ic: '!' };
    return { c: 'var(--blue,#2F6FB0)', ic: 'i' };
  }

  var stack;
  window.alert = function (msg) {
    msg = String(msg == null ? '' : msg);
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { window.alert(msg); }); return; }
    if (!stack || !stack.isConnected) { stack = document.createElement('div'); stack.className = 'uid-stack'; document.body.appendChild(stack); }
    var k = kind(msg);
    var t = document.createElement('div');
    t.className = 'uid-toast';
    t.style.setProperty('--uid-c', k.c);
    t.setAttribute('role', k.ic === '!' ? 'alert' : 'status');
    t.innerHTML = '<span class="uid-ic">' + k.ic + '</span><span class="uid-msg"></span><button class="uid-x" aria-label="Fermer">✕</button>';
    t.querySelector('.uid-msg').textContent = msg.replace(/^\s*(✓|✅|⚠️?)\s*/, '');   // l'icône le dit déjà
    function close() { if (t.classList.contains('out')) return; t.classList.add('out'); setTimeout(function () { t.remove(); }, 200); }
    t.querySelector('.uid-x').onclick = close;
    stack.appendChild(t);
    setTimeout(close, Math.min(9000, 3500 + msg.length * 40));   // plus le message est long, plus il reste
  };

  window.uiConfirm = function (msg, okLabel) {
    msg = String(msg == null ? '' : msg);
    var danger = /^(supprimer|retirer|annuler l|effacer|désactiver|quitter)/i.test(msg);
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.className = 'uid-ov';
      ov.innerHTML = '<div class="uid-box" role="dialog" aria-modal="true"><span class="uid-ic">' + (danger ? '!' : '?') + '</span><p></p>' +
        '<div class="uid-btns"><button class="uid-no">Annuler</button><button class="uid-yes"></button></div></div>';
      var box = ov.querySelector('.uid-box');
      box.style.setProperty('--uid-c', danger ? 'var(--red,#CF4141)' : 'var(--orange,#C2501A)');
      ov.querySelector('p').textContent = msg;
      ov.querySelector('.uid-yes').textContent = okLabel || (danger ? msg.split(' ')[0] : 'Confirmer');
      function done(v) { document.removeEventListener('keydown', key, true); ov.remove(); resolve(v); }
      function key(e) {
        if (e.key !== 'Escape' && e.key !== 'Enter') return;
        e.preventDefault(); e.stopImmediatePropagation();   // la touche ne ferme que cette fenêtre, pas celle de la page derrière
        done(e.key === 'Enter');
      }
      ov.querySelector('.uid-no').onclick = function () { done(false); };
      ov.querySelector('.uid-yes').onclick = function () { done(true); };
      ov.onclick = function (e) { if (e.target === ov) done(false); };
      document.addEventListener('keydown', key, true);
      document.body.appendChild(ov);
      ov.querySelector('.uid-yes').focus();
    });
  };
})();
