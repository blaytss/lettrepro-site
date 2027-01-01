/* Prix en crédits de chaque action, modifiables par l'admin (admin-couts.html). Le serveur fait foi : ces valeurs
   (TARIFS_DEFAUT dans app.py) servent seulement en attendant sa réponse.
   Dans une page : <span data-tarif="cv">2 crédits</span> se met à jour tout seul. */
window.TARIFS = { lettre: 1, lettre_amelioree: 1, cv: 2, resume: 1, fiche: 1, quiz: 3, all: 4, quiz_refaire: 2, enregistrement: 10, programme: 20, cpp: 20 };
window.enCredits = n => n + ' crédit' + (n > 1 ? 's' : '');
window.chargerTarifs = async () => {
  if (window.TARIFS_EN_EDITION) return;   // admin-couts.html les charge elle-même, pour ne pas effacer une saisie
  try {
    const r = await fetch(window.API_BASE + '/api/tarifs');
    if (r.ok) Object.assign(window.TARIFS, await r.json());
  } catch (_) {}   // serveur injoignable : on garde les derniers prix connus
  document.querySelectorAll('[data-tarif]').forEach(el => { el.textContent = enCredits(window.TARIFS[el.dataset.tarif]); });
  document.dispatchEvent(new Event('tarifs'));
};
document.addEventListener('DOMContentLoaded', chargerTarifs);
// Page restée ouverte : on relit les prix quand l'élève y revient
document.addEventListener('visibilitychange', () => { if (!document.hidden) chargerTarifs(); });
