/* Coût MAXIMUM d'un élève sur un mois, s'il utilise absolument tout ce que son abonnement permet.
   Utilisé par admin-couts.html et par les réglages de chaque établissement (admin-etablissements.html).
   Pire cas retenu :
   - chaque quiz est créé en mode « tout » (fiche + résumé + quiz, 4 crédits) sur un cours le plus long possible ;
   - chaque quiz est réussi à 100 % au 1er essai (+6 crédits) et la quête du jour est faite tous les jours (+30) ;
   - les crédits qui restent servent à des générations à 1 crédit (fiches) ;
   - « Approfondir » (gratuit) est cliqué sur les 20 questions de chaque quiz. */
window.COUT_MAX_DEFAUTS = {
  cout_quiz: 6,          // centimes de $ : une génération « tout » au pire (cours de 15 000 caractères)
  cout_autre: 3,         // centimes de $ : une génération à 1 crédit (fiche, lettre…) au pire
  cout_approfondir: 6.5, // centimes de $ : une explication « Approfondir » (4 000 tokens de sortie)
  questions_quiz: 20,    // questions par quiz au maximum (difficile)
  generations_max: 100,  // limite anti-abus de générations IA / mois (abonnés)
  gain_quiz: 6,          // crédits gagnés par quiz réussi à 100 % au 1er essai
  gain_quete: 30,        // quête du jour : 1 crédit × 30 jours
  dollar_euro: 0.92,
  fixe_eleve: 0.02       // € : part du serveur, des emails, du stockage
};

// r = { credits_mois, gains_max_mois (null = illimité), quiz_mois }, h = hypothèses (COUT_MAX_DEFAUTS modifiées)
window.coutMaxEleve = function (r, h) {
  h = Object.assign({}, window.COUT_MAX_DEFAUTS, h || {});
  const cap = (r.gains_max_mois === null || r.gains_max_mois === undefined || r.gains_max_mois === '') ? Infinity : +r.gains_max_mois;
  const gains = q => Math.min(cap, q * h.gain_quiz + h.gain_quete);
  // Le plus de quiz possible : limite du mois, limite de générations, et assez de crédits (4 par quiz)
  let quiz = Math.min(+r.quiz_mois || 0, h.generations_max);
  while (quiz > 0 && quiz * 4 > (+r.credits_mois || 0) + gains(quiz)) quiz--;
  const creditsGagnes = gains(quiz);
  const creditsTotal = (+r.credits_mois || 0) + creditsGagnes;
  const autres = Math.max(0, Math.min(creditsTotal - quiz * 4, h.generations_max - quiz));
  const approfondir = quiz * h.questions_quiz;
  const ia = (quiz * h.cout_quiz + autres * h.cout_autre + approfondir * h.cout_approfondir) / 100 * h.dollar_euro;
  return {
    quiz, autres, approfondir, creditsGagnes, creditsTotal,
    coutQuiz: quiz * h.cout_quiz / 100 * h.dollar_euro,
    coutAutres: autres * h.cout_autre / 100 * h.dollar_euro,
    coutApprofondir: approfondir * h.cout_approfondir / 100 * h.dollar_euro,
    total: ia + h.fixe_eleve
  };
};
