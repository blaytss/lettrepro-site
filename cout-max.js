/* Coût MAXIMUM d'un élève sur un mois, s'il utilise absolument tout ce que son abonnement permet.
   Utilisé par admin-couts.html et par les réglages de chaque établissement (admin-etablissements.html).
   On simule le mois étape par étape, comme un élève qui réussit tout et réinvestit chaque crédit gagné :
   - il crée un quiz (mode « tout » : fiche + résumé + quiz, 4 crédits) dès qu'il a assez de crédits ;
   - chaque quiz est réussi à 100 % au 1er essai (+6 crédits), qu'il réutilise aussitôt ;
   - avec 3 chapitres, il passe une évaluation de 30 questions à 30/30 (+3 crédits) puis génère ses exercices ;
   - s'il lui manque des crédits, il fait la quête du jour (+1 par jour, 30 par mois) ;
   - il s'arrête quand la limite de quiz du mois, la limite de générations ou ses crédits le bloquent ;
   - les crédits qui restent servent à des générations à 1 crédit (fiches) ;
   - « Approfondir » (gratuit) est cliqué sur toutes les questions de chaque quiz. */
// Modèles IA : Haiku coûte 3 fois moins que Sonnet (1 $ / 5 $ contre 3 $ / 15 $ le million de tokens)
window.MODELES_IA = { sonnet: { n: 'Sonnet 4.6', facteur: 1 }, haiku: { n: 'Haiku 4.5', facteur: 1 / 3 } };
window.TACHES_IA = {   // tâche : [libellé, modèle par défaut du site]
  resume: ['Résumé', 'haiku'], fiche: ['Fiche (+ titre et matière)', 'sonnet'], quiz: ['Quiz (et quiz refaits)', 'haiku'],
  approfondir: ['« Approfondir »', 'sonnet'], photos: ['Lecture de photos / correction de copies', 'sonnet'],
  exercices: ['Exercices d’évaluation', 'sonnet'], enregistrement: ['Cours enregistré', 'sonnet'],
  lettre: ['Lettres et CV', 'sonnet'], cahier: ['Cahier de vacances', 'sonnet']
};
window.modelesParDefaut = () => Object.fromEntries(Object.entries(window.TACHES_IA).map(([k, v]) => [k, v[1]]));
window.COUT_MAX_DEFAUTS = {
  // Coût au pire de chaque génération AU PRIX SONNET, en centimes de $ (divisé par 3 si la tâche tourne sur Haiku)
  c_resume: 3.6,         // résumé d'un cours de 15 000 caractères
  c_fiche: 7.6,          // fiche + titre + matière
  c_quiz: 7.9,           // quiz de 20 questions
  c_approfondir: 6.7,    // une explication « Approfondir »
  c_exercices: 6.3,      // exercices d'une évaluation
  c_photo: 8.6,          // correction d'une copie en photo (5 photos max)
  questions_quiz: 20,    // questions par quiz au maximum (difficile)
  generations_max: 100,  // limite anti-abus de générations IA / mois (abonnés)
  credits_quiz: 4,       // crédits d'un quiz en mode « tout »
  gain_quiz: 6,          // crédits gagnés par quiz réussi à 100 % au 1er essai
  gain_eval: 3,          // crédits gagnés par évaluation 30/30 du premier coup
  eval_max: 30,          // évaluations par mois au maximum (une par jour)
  gain_quete: 30,        // quête du jour : 1 crédit × 30 jours
  dollar_euro: 0.92,
  fixe_eleve: 0.02       // € : part du serveur, des emails, du stockage
};

// r = { credits_mois, gains_max_mois (null = illimité), quiz_mois, modeles ({tâche: 'haiku'|'sonnet'}, facultatif) },
// h = hypothèses (COUT_MAX_DEFAUTS modifiées, + h.modeles pour simuler d'autres modèles)
window.coutMaxEleve = function (r, h) {
  h = Object.assign({}, window.COUT_MAX_DEFAUTS, h || {});
  const mod = Object.assign(window.modelesParDefaut(), h.modeles || {}, r.modeles || {});
  const prix = (t, base) => base * ((window.MODELES_IA[mod[t]] || window.MODELES_IA.sonnet).facteur);
  // Coût (centimes de $) de chaque action selon les modèles choisis
  h.cout_quiz = prix('resume', h.c_resume) + prix('fiche', h.c_fiche) + prix('quiz', h.c_quiz);   // mode « tout »
  h.cout_autre = prix('fiche', h.c_fiche);
  h.cout_approfondir = prix('approfondir', h.c_approfondir);
  h.cout_eval = prix('exercices', h.c_exercices) + prix('photos', h.c_photo);
  const plafond = (r.gains_max_mois === null || r.gains_max_mois === undefined || r.gains_max_mois === '') ? Infinity : +r.gains_max_mois;
  const quizMax = Math.max(0, Math.min(+r.quiz_mois || 0, h.generations_max));
  const cq = Math.max(1, h.credits_quiz);
  let credits = +r.credits_mois || 0, gagnes = 0, quiz = 0, evals = 0, quete = Math.max(0, Math.round(h.gain_quete));
  const parSource = { quiz: 0, eval: 0, quete: 0 }, etapes = [];
  const gagner = (n, source) => { const g = Math.max(0, Math.min(n, plafond - gagnes)); gagnes += g; credits += g; parSource[source] += g; return g; };
  const evalsPossibles = () => Math.min(h.eval_max, quiz >= 3 ? quiz * (quiz - 1) * (quiz - 2) / 6 : 0);   // un groupe de 3 chapitres différent à chaque fois
  for (let garde = 0; garde < 1000; garde++) {
    if (quiz < quizMax && credits >= cq) {
      credits -= cq; quiz++;
      const g = gagner(h.gain_quiz, 'quiz');
      etapes.push({ t: 'quiz', n: quiz, cout: cq, gain: g, reste: credits });
    } else if (evals < evalsPossibles() && gagnes < plafond && h.gain_eval > 0) {
      evals++;
      const g = gagner(h.gain_eval, 'eval');
      etapes.push({ t: 'eval', n: evals, gain: g, reste: credits });
    } else if (quiz < quizMax && quete > 0 && gagnes < plafond) {
      // il manque des crédits pour le prochain quiz : on fait les quêtes du jour qu'il faut
      let g = 0;
      while (credits < cq && quete > 0 && gagnes < plafond) { quete--; g += gagner(1, 'quete'); }
      etapes.push({ t: 'quete', gain: g, reste: credits });
    } else break;
  }
  // Évaluations restantes (sans gain si plafond atteint) : elles coûtent quand même leurs exercices
  const evalsSansGain = Math.max(0, Math.min(h.eval_max, quiz >= 3 ? quiz * (quiz - 1) * (quiz - 2) / 6 : 0) - evals);
  const finQuete = (() => { let g = 0; while (quete > 0 && gagnes < plafond) { quete--; g += gagner(1, 'quete'); } return g; })();
  if (finQuete) etapes.push({ t: 'quete', gain: finQuete, reste: credits, fin: true });
  const evalsTotal = evals + evalsSansGain;
  const autres = Math.max(0, Math.min(credits, h.generations_max - quiz));
  if (autres) etapes.push({ t: 'autres', n: autres, cout: autres, reste: credits - autres });
  let bloque = 'credits';
  if (quiz >= quizMax) bloque = quizMax === +r.quiz_mois ? 'quiz_mois' : 'generations';
  const approfondir = quiz * h.questions_quiz;
  const e = c => c / 100 * h.dollar_euro;
  const coutQuiz = e(quiz * h.cout_quiz), coutAutres = e(autres * h.cout_autre),
        coutApprofondir = e(approfondir * h.cout_approfondir), coutEval = e(evalsTotal * h.cout_eval);
  return {
    quiz, autres, approfondir, evals: evalsTotal, creditsGagnes: gagnes, creditsTotal: (+r.credits_mois || 0) + gagnes,
    creditsRestants: credits - autres, parSource, etapes, bloque,
    coutQuiz, coutAutres, coutApprofondir, coutEval, modeles: mod,
    total: coutQuiz + coutAutres + coutApprofondir + coutEval + h.fixe_eleve
  };
};
