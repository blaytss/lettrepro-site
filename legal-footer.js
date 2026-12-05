// legal-footer.js — pied de page légal commun (mentions, confidentialité, CGU/CGV, signalement DSA).
// À inclure sur toutes les pages accessibles aux utilisateurs.
(function () {
  if (document.getElementById('lp-legal-footer')) return;
  var links = [
    ['securite.html', '🛡️ Sécurité'],
    ['mentions-legales.html', 'Mentions légales'],
    ['confidentialite.html', 'Confidentialité'],
    ['cgu-cgv.html', 'CGU / CGV'],
    ['signalement.html', '⚠️ Signaler un problème']
  ];
  var muted = 'color:inherit;opacity:.85;margin:0 .55rem;text-decoration:underline;white-space:nowrap;display:inline-block;padding:.4rem 0'   // zone de tap assez haute au doigt;
  var f = document.createElement('footer');
  f.id = 'lp-legal-footer';
  f.setAttribute('style',
    // display:block forcé : sur le tableau de bord, une règle générale met les blocs en ligne (flex),
    // ce qui empêchait les liens de passer à la ligne et élargissait toute la page sur téléphone.
    'display:block!important;width:100%;max-width:100%;box-sizing:border-box;' +
    'margin-top:2.5rem;padding:1.4rem 1rem calc(1.4rem + env(safe-area-inset-bottom));text-align:center;' +
    'font-size:.8rem;color:#76695A;border-top:1px solid rgba(140,110,90,.2);line-height:2');
  f.innerHTML = '© LettrePro ' +
    links.map(function (l) { return '<a href="' + l[0] + '" style="' + muted + '">' + l[1] + '</a>'; }).join(' ');   // l'espace permet aux liens de passer à la ligne sur téléphone
  document.body.appendChild(f);
})();
