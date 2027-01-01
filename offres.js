/* Abonnements affichés aux élèves : cartes et tableau comparatif (tarif.html, onglet Abonnement du dashboard, CGU).
   Tout vient du serveur (GET /api/offres), modifiable par l'admin dans admin-abonnements.html. À charger après tarifs.js. */
window.OFFRES = null;   // { blocs: [...], offres: [...] } de la plus chère à la gratuite
window.chargerOffres = async () => {
  try { const r = await fetch(window.API_BASE + '/api/offres'); if (r.ok) window.OFFRES = await r.json(); } catch (_) {}
  return window.OFFRES;
};
window.prixOffre = cents => (cents / 100).toLocaleString('fr-FR', { minimumFractionDigits: cents % 100 ? 2 : 0 }) + ' €';
window.offreTexte = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
(() => {
  const nbLangues = o => 1 + Object.keys(o.acces).filter(k => k.startsWith('lang_')).length;
  const aLe = (o, b) => b.code in o.acces;
  const texteBloc = (b, o) => {
    const v = o.acces[b.code];
    if (!('max' in b)) return b.nom;
    return v === null ? b.texte.replace('{n} éléments', 'illimité').replace(' : illimité', ' illimité') : b.texte.replace('{n}', v);
  };
  // Lignes d'une carte : ce qui distingue les offres (ce que tout le monde a est dans le tableau), puis 2 manques au plus
  window.lignesOffre = o => {
    const { blocs, offres } = window.OFFRES, n = nbLangues(o);
    const outils = blocs.filter(b => b.groupe !== 'Langues' && b.code !== 'credits');
    const differe = outils.filter(b => 'max' in b || !offres.every(x => aLe(x, b)));
    const communs = outils.filter(b => b.groupe === 'Outils' && !differe.includes(b)).map(b => b.nom).slice(0, 5);
    return [
      { texte: n > 1 ? n + ' langues' : 'Français uniquement' },
      ...(!o.prix_cents && communs.length ? [{ texte: communs.join(', ') }] : []),
      ...differe.filter(b => aLe(o, b)).map(b => ({ texte: texteBloc(b, o) })),
      ...differe.filter(b => !aLe(o, b)).slice(0, 2).map(b => ({ texte: b.nom, off: true })),
    ];
  };
  // Tableau comparatif complet. c = classes CSS de la page : { oui, non, hl }
  window.tableauOffres = c => {
    const { blocs, offres } = window.OFFRES, e = window.offreTexte;
    const cl = o => o.cle === 'starter' ? ` class="${c.hl}"` : '';
    const oui = `<span class="${c.oui}">✓</span>`, non = `<span class="${c.non}" title="Non inclus dans cette offre">🔒</span>`;
    const ligne = (nom, f) => `<tr><td>${nom}</td>${offres.map(o => `<td${cl(o)}>${f(o)}</td>`).join('')}</tr>`;
    const valeur = b => o => !aLe(o, b) ? non : !('max' in b) ? oui : o.acces[b.code] === null ? 'Illimité' : o.acces[b.code];
    const prix = b => b.tarif ? ` (<span data-tarif="${b.tarif}">${enCredits(TARIFS[b.tarif])}</span>)` : '';
    const rang = b => blocs.filter(x => x.groupe === b).map(x => ligne(e(x.nom) + prix(x), valeur(x))).join('');
    return `<thead><tr><th>Fonctionnalité</th>${offres.map(o => `<th${cl(o)}>${e(o.nom)}</th>`).join('')}</tr></thead><tbody>`
      + rang('Quantités') + ligne('Langues disponibles', o => nbLangues(o) > 1 ? nbLangues(o) : '1 (FR)') + rang('Outils')
      + ["Crédits gagnés aux quiz (jusqu'à 6 au 1er essai, 2 sur un quiz refait)", 'Dossiers et sous-dossiers pour ranger tes cours', 'Achat de crédits supplémentaires'].map(t => ligne(t, () => oui)).join('')
      + rang('Promesses') + '</tbody>';
  };
})();
