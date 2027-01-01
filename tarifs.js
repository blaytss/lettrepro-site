/* Prix en crédits de chaque action, modifiables par l'admin (admin-couts.html). Le serveur fait foi : ces valeurs
   (TARIFS_DEFAUT dans app.py) servent seulement en attendant sa réponse.
   Dans une page : <span data-tarif="cv">2 crédits</span> se met à jour tout seul.
   Service gratuit au départ : <span data-tarif-plus="message"></span> (ou prixEnPlus en JS) affiche « — 2 crédits », rien si c'est gratuit. */
window.TARIFS = { lettre: 1, lettre_amelioree: 1, cv: 2, resume: 1, fiche: 1, quiz: 3, all: 4, quiz_refaire: 2, enregistrement: 10, programme: 20, cpp: 20, approfondir: 0, eval_exercices: 0, eval_correction: 0, code_analyse: 0, code_correction: 0, message: 0 };
window.enCredits = n => n + ' crédit' + (n > 1 ? 's' : '');
const textePlus = (k, suite) => window.TARIFS[k] ? ' — ' + enCredits(window.TARIFS[k]) + (suite || '') : '';
window.prixEnPlus = (k, suite = '') => `<span data-tarif-plus="${k}" data-suite="${suite}">${textePlus(k, suite)}</span>`;
window.chargerTarifs = async () => {
  if (window.TARIFS_EN_EDITION) return;   // admin-couts.html les charge elle-même, pour ne pas effacer une saisie
  try {
    const r = await fetch(window.API_BASE + '/api/tarifs');
    if (r.ok) Object.assign(window.TARIFS, await r.json());
  } catch (_) {}   // serveur injoignable : on garde les derniers prix connus
  document.querySelectorAll('[data-tarif]').forEach(el => { el.textContent = enCredits(window.TARIFS[el.dataset.tarif]); });
  document.querySelectorAll('[data-tarif-plus]').forEach(el => { el.textContent = textePlus(el.dataset.tarifPlus, el.dataset.suite); });
  document.dispatchEvent(new Event('tarifs'));
};
document.addEventListener('DOMContentLoaded', chargerTarifs);
// Page restée ouverte : on relit les prix quand l'élève y revient
document.addEventListener('visibilitychange', () => { if (!document.hidden) chargerTarifs(); });
