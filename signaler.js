/* Signaler un message / bloquer son auteur (discussion du personnel, annonces).
   Exigé par Apple pour tout contenu écrit par des utilisateurs.
   lpActions(type, id, auteurId, auteurNom) → HTML des deux boutons à placer sous le message.
   lpBloques(el) → affiche dans el la liste des personnes bloquées, avec « Débloquer ».
   window.lpApresBlocage est appelé après un blocage/déblocage (la page recharge sa liste). */
(function () {
  var API = window.API_BASE;
  function hdr() { return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('lp_token') }; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function call(method, path, body) {
    return fetch(API + path, { method: method, headers: hdr(), body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'Erreur'); return d; }); });
  }
  function toast(m) { (window.uiToast || alert)(m); }
  function refresh() { if (typeof window.lpApresBlocage === 'function') window.lpApresBlocage(); }

  var st = document.createElement('style');
  st.textContent = '.lp-act{display:flex;gap:.8rem;margin-top:.35rem}.lp-act button{background:none;border:none;padding:0;font:inherit;font-size:.74rem;color:var(--muted);cursor:pointer}.lp-act button:hover{color:var(--red,#CF4141);text-decoration:underline}'
    + '.lp-sig label{display:block;font-size:.8rem;font-weight:700;margin:.7rem 0 .3rem;text-align:left}.lp-sig select,.lp-sig textarea{width:100%;background:var(--card);border:1px solid var(--border);border-radius:9px;padding:.55rem .7rem;color:var(--text);font:inherit;font-size:.9rem}.lp-sig textarea{min-height:70px;resize:vertical}'
    + '.lp-bloq{font-size:.85rem;color:var(--muted)}.lp-bloq span{display:inline-flex;align-items:center;gap:.4rem;margin:.2rem .6rem .2rem 0}.lp-bloq button{background:none;border:1px solid var(--border);border-radius:7px;padding:.15rem .5rem;font:inherit;font-size:.75rem;color:var(--text);cursor:pointer}';
  document.head.appendChild(st);

  window.lpActions = function (type, id, auteurId, auteurNom) {
    if (!auteurId) return '';
    return '<div class="lp-act"><button data-sig="' + esc(type) + '" data-id="' + (+id) + '">⚑ Signaler</button>'
      + '<button data-blq="' + (+auteurId) + '" data-nom="' + esc(auteurNom) + '">⊘ Bloquer</button></div>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lp-act button');
    if (!b) return;
    if (b.dataset.sig) lpSignaler(b.dataset.sig, +b.dataset.id);
    else lpBloquer(+b.dataset.blq, b.dataset.nom);
  });

  window.lpSignaler = function (type, id) {
    var ov = document.createElement('div');
    ov.className = 'uid-ov';
    ov.innerHTML = '<div class="uid-box lp-sig" role="dialog" aria-modal="true" style="--uid-c:var(--red,#CF4141)"><span class="uid-ic">!</span>'
      + '<p><b>Signaler ce message</b><br>LettrePro le vérifie et peut le supprimer.</p>'
      + '<label for="lp-mot">Motif</label><select id="lp-mot"><option>Harcèlement ou insulte</option><option>Contenu choquant ou inapproprié</option>'
      + '<option>Informations personnelles</option><option>Spam</option><option>Autre</option></select>'
      + '<label for="lp-det">Précisions</label><textarea id="lp-det" maxlength="1000" placeholder="Explique en quelques mots ce qui pose problème"></textarea>'
      + '<div class="uid-btns"><button class="uid-no">Annuler</button><button class="uid-yes">Envoyer</button></div></div>';
    function close() { ov.remove(); }
    ov.onclick = function (e) { if (e.target === ov) close(); };
    ov.querySelector('.uid-no').onclick = close;
    ov.querySelector('.uid-yes').onclick = function () {
      var det = ov.querySelector('#lp-det').value.trim() || ('Message signalé : ' + ov.querySelector('#lp-mot').value);
      call('POST', '/api/signalement', { motif: ov.querySelector('#lp-mot').value, details: det, cible_type: type, cible_id: id, url: location.pathname })
        .then(function (d) { close(); toast(d.message || 'Signalement envoyé'); })
        .catch(function (e) { toast(e.message); });
    };
    document.body.appendChild(ov);
    ov.querySelector('#lp-mot').focus();
  };

  window.lpBloquer = function (uid, nom) {
    (window.uiConfirm ? uiConfirm('Bloquer ' + nom + ' ? Tu ne verras plus ses messages ni ses annonces. Tu pourras le débloquer en bas de la page.', 'Bloquer') : Promise.resolve(confirm('Bloquer ' + nom + ' ?')))
      .then(function (ok) {
        if (!ok) return;
        call('POST', '/api/blocages', { user_id: uid }).then(function () { toast(nom + ' est bloqué'); refresh(); }).catch(function (e) { toast(e.message); });
      });
  };

  window.lpBloques = function (el) {
    call('GET', '/api/blocages').then(function (l) {
      el.innerHTML = l.length ? '<div class="lp-bloq">Personnes bloquées : ' + l.map(function (p) {
        return '<span>' + esc(p.prenom + ' ' + p.nom) + ' <button onclick="lpDebloquer(' + p.id + ')">Débloquer</button></span>';
      }).join('') + '</div>' : '';
    }).catch(function () {});
  };
  window.lpDebloquer = function (uid) { call('DELETE', '/api/blocages/' + uid).then(refresh).catch(function (e) { toast(e.message); }); };
})();
