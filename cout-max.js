/* Coût MAXIMUM d'un élève sur un mois, s'il utilise absolument tout ce que son abonnement permet.
   Utilisé par admin-couts.html et par les réglages de chaque établissement (admin-etablissements.html).
   On simule le mois étape par étape, comme un élève qui réussit tout et réinvestit chaque crédit gagné :
   Les prix en crédits viennent de tarifs.js (window.TARIFS, modifiables dans admin-couts.html) : à charger avant ce fichier.
   - il crée un quiz (mode « tout » : fiche + résumé + quiz) dès qu'il a assez de crédits ;
   - chaque quiz est réussi à 100 % au 1er essai (+6 crédits), qu'il réutilise aussitôt ;
   - avec 3 chapitres, il passe une évaluation de 30 questions à 30/30 (+3 crédits) puis génère ses exercices ;
   - s'il lui manque des crédits, il fait la quête du jour (+1 par jour, 30 par mois) ;
   - il s'arrête quand la limite de quiz du mois, la limite de générations ou ses crédits le bloquent ;
   - les crédits et générations qui restent vont à ce qui te coûte le plus cher : programmes de révision, parcours C++,
     analyses du module Code (établissement où il est allumé), et la plus chère des autres demandes (fiche, lettre, CV, cours enregistré) ;
   - dans un établissement, chaque programme lui rend 10 crédits (note du prof ≥ 15/20, hors plafond de gains) ;
   - module Code : il fait aussi corriger son code autant que permis chaque jour ;
   - « Approfondir » est cliqué sur toutes les questions de chaque quiz, jusqu'à la limite du mois de l'offre ;
   - si l'admin a donné un prix à « Approfondir », aux évaluations ou au module Code, il n'en fait que ce que ses crédits permettent. */
// Modèles IA : Haiku coûte 3 fois moins que Sonnet (1 $ / 5 $ contre 3 $ / 15 $ le million de tokens)
window.MODELES_IA = { sonnet: { n: 'Sonnet 4.6', facteur: 1 }, haiku: { n: 'Haiku 4.5', facteur: 1 / 3 } };
window.TACHES_IA = {   // tâche : [libellé, modèle par défaut du site]
  resume: ['Résumé', 'haiku'], fiche: ['Fiche (+ titre et matière)', 'sonnet'], quiz: ['Quiz (et quiz refaits)', 'haiku'],
  approfondir: ['« Approfondir »', 'haiku'], photos: ['Lecture de photos / correction de copies', 'sonnet'],
  exercices: ['Exercices d’évaluation et analyse du module Code', 'sonnet'], enregistrement: ['Cours enregistré', 'sonnet'],
  lettre: ['Lettres et CV', 'sonnet'], cahier: ['Cahier de vacances', 'sonnet'],
  programme: ['Programme de révision', 'sonnet'], cpp: ['Parcours C++', 'sonnet']
};
// Résumé en une ligne de ce que fait l'élève au pire cas (mêmes mots dans les deux pages admin)
window.detailCoutMax = c => [`${c.quiz} quiz`, `${c.evals} évaluations`, c.programmes && `${c.programmes} programmes`, c.cpp && `${c.cpp} parcours C++`,
  c.autres && `${c.autres} ${c.autre_nom}`, c.corrections && `module Code (${c.analyses} analyses, ${c.corrections} corrections)`, `${c.approfondir} « Approfondir »${c.approfondir_long ? ' longs' : ''}`].filter(Boolean).join(' · ');
window.modelesParDefaut = () => Object.fromEntries(Object.entries(window.TACHES_IA).map(([k, v]) => [k, v[1]]));
window.COUT_MAX_DEFAUTS = {
  // Coût au pire de chaque génération AU PRIX SONNET, en centimes de $ (divisé par 3 si la tâche tourne sur Haiku)
  c_resume: 3.6,         // résumé d'un cours de 15 000 caractères
  c_fiche: 7.6,          // fiche + titre + matière
  c_quiz: 7.9,           // quiz de 20 questions
  c_approfondir: 3.6,    // une explication « Approfondir » courte (2 000 tokens écrits au plus)
  c_approfondir_long: 6.7, // la même en version longue (4 000 tokens), si la case est cochée
  c_exercices: 6.3,      // exercices d'une évaluation
  c_lettre: 2.1,         // lettre de motivation (créée ou améliorée)
  c_cv: 2.8,             // CV
  c_enregistrement: 32,  // cours enregistré de 3 h (transcription 12 + notes, résumé, quiz 20)
  c_photo: 8.6,          // correction d'une copie en photo (5 photos max)
  c_programme: 13.8,     // programme de révision (réponse de 9 000 tokens max)
  c_cpp: 13.8,           // parcours C++ (idem ; le code tourne dans le navigateur : 0 € de serveur)
  c_code_analyse: 11.5,  // module Code : analyse d'un dépôt GitHub (24 000 caractères lus, 6 000 tokens écrits)
  c_code_correction: 0.55, // module Code : correction d'un code d'élève, toujours sur Haiku (déjà au prix Haiku)
  gain_programme: 10,    // crédits rendus par programme si le prof met au moins 15/20 (établissement)
  code_analyses_mois: 90,     // module Code : 3 analyses par jour
  code_corrections_mois: 1200, // module Code : 40 corrections par jour
  questions_quiz: 20,    // questions par quiz au maximum (difficile)
  generations_max: 100,  // limite anti-abus de générations IA / mois (abonnés)
  gain_quiz: 6,          // crédits gagnés par quiz réussi à 100 % au 1er essai
  gain_eval: 3,          // crédits gagnés par évaluation 30/30 du premier coup
  eval_max: 30,          // évaluations par mois au maximum (une par jour)
  gain_quete: 30,        // quête du jour : 1 crédit × 30 jours
  dollar_euro: 0.92,
  fixe_eleve: 0.02       // € : part du serveur, des emails, du stockage
};

// Hypothèses modifiées dans admin-couts.html : on ne garde que ce qui diffère du défaut, pour qu'un nouveau coût ne soit
// jamais caché par une ancienne valeur enregistrée dans le navigateur.
window.lireHypCout = () => { try { return JSON.parse(localStorage.getItem('lp_cout_max_modifs') || '{}'); } catch (_) { return {}; } };
window.garderHypCout = h => {
  const d = Object.fromEntries(Object.entries(h).filter(([k, v]) => k in window.COUT_MAX_DEFAUTS && v !== window.COUT_MAX_DEFAUTS[k]));
  const def = window.modelesParDefaut(), m = Object.entries(h.modeles || {}).filter(([k, v]) => k in def && v !== def[k]);
  if (m.length) d.modeles = Object.fromEntries(m);
  localStorage.setItem('lp_cout_max_modifs', JSON.stringify(d));
};

// r = { credits_mois, gains_max_mois et approfondir_mois (null = illimité), quiz_mois, modeles ({tâche: 'haiku'|'sonnet'}, facultatif),
//       etablissement (l'élève a un prof qui le note), module_code (module Code allumé), approfondir_long (explications longues) },
// h = hypothèses (COUT_MAX_DEFAUTS modifiées, + h.modeles pour simuler d'autres modèles)
window.coutMaxEleve = function (r, h) {
  h = Object.assign({}, window.COUT_MAX_DEFAUTS, h || {});
  const mod = Object.assign(window.modelesParDefaut(), h.modeles || {}, r.modeles || {});
  const prix = (t, base) => base * ((window.MODELES_IA[mod[t]] || window.MODELES_IA.sonnet).facteur);
  // Coût (centimes de $) de chaque action selon les modèles choisis
  h.cout_quiz = prix('resume', h.c_resume) + prix('fiche', h.c_fiche) + prix('quiz', h.c_quiz);   // mode « tout »
  h.cout_autre = prix('fiche', h.c_fiche);
  h.cout_approfondir = prix('approfondir', r.approfondir_long ? h.c_approfondir_long : h.c_approfondir);
  h.cout_eval = prix('exercices', h.c_exercices) + prix('photos', h.c_photo);
  const plafond = (r.gains_max_mois === null || r.gains_max_mois === undefined || r.gains_max_mois === '') ? Infinity : +r.gains_max_mois;
  const quizMax = Math.max(0, Math.min(+r.quiz_mois || 0, h.generations_max));
  const T = window.TARIFS, cq = T.all;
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
  // Ce qui reste (crédits + générations) : on cherche le mélange programmes / C++ / analyses de code / fiches le plus cher pour toi
  const gens = Math.max(0, h.generations_max - quiz), cPr = T.programme, cCpp = T.cpp;
  const rend = r.etablissement ? h.gain_programme : 0;
  const pProg = prix('programme', h.c_programme), pCpp = prix('cpp', h.c_cpp), pCode = prix('exercices', h.c_code_analyse);
  const codeMax = r.module_code ? h.code_analyses_mois : 0;
  // Les autres demandes payantes : on prend celle qui te coûte le plus avec ce qui reste
  const AUTRES = [{ nom: 'fiches', cr: T.fiche, cents: h.cout_autre }, { nom: 'lettres', cr: Math.min(T.lettre, T.lettre_amelioree), cents: prix('lettre', h.c_lettre) },
    { nom: 'CV', cr: T.cv, cents: prix('lettre', h.c_cv) }, { nom: 'cours enregistrés', cr: T.enregistrement, cents: prix('enregistrement', h.c_enregistrement) }];
  const chercherMix = depart => {
    let mix = { programmes: 0, cpp: 0, analyses: 0, autres: 0, autre: AUTRES[0], cents: -1, reste: depart };
    for (let p = 0, c = depart; p <= gens; p++, c += rend - cPr) {   // c = crédits après p programmes
      for (let q = 0; p + q <= gens && c - q * cCpp >= 0; q++) {
        const g = gens - p - q, dispo = c - q * cCpp;
        for (const x of AUTRES) {
          const nbMax = (n, cr, sous) => cr ? Math.min(n, Math.floor(sous / cr)) : n;
          for (const codeDabord of [true, false]) {   // générations et crédits restants : analyses de code d'abord, ou l'autre demande d'abord
            let a, f;
            if (codeDabord) { a = nbMax(Math.min(g, codeMax), T.code_analyse, dispo); f = nbMax(g - a, x.cr, dispo - a * T.code_analyse); }
            else { f = nbMax(g, x.cr, dispo); a = nbMax(Math.min(g - f, codeMax), T.code_analyse, dispo - f * x.cr); }
            const cents = p * pProg + q * pCpp + a * pCode + f * x.cents;
            if (cents > mix.cents) mix = { programmes: p, cpp: q, analyses: a, autres: f, autre: x, cents, reste: dispo - f * x.cr - a * T.code_analyse };
          }
        }
      }
      if (c < cPr) break;   // plus assez pour payer le programme suivant
    }
    return mix;
  };
  // Demandes hors limite de générations, gratuites au départ : le plus cher pour toi par crédit d'abord
  const LIBRES = [
    { k: 'evals', nom: 'évaluations (exercices + correction)', cr: T.eval_exercices + T.eval_correction, cents: h.cout_eval, max: evalsTotal },
    { k: 'approfondir', nom: '« Approfondir »', cr: T.approfondir, cents: h.cout_approfondir, max: Math.min(quiz * h.questions_quiz, r.approfondir_mois === null || r.approfondir_mois === undefined || r.approfondir_mois === '' ? Infinity : +r.approfondir_mois) },
    { k: 'corrections', nom: 'corrections de code', cr: T.code_correction, cents: h.c_code_correction, max: r.module_code ? h.code_corrections_mois : 0 }
  ].sort((a, b) => b.cents / (b.cr || 1e-9) - a.cents / (a.cr || 1e-9));
  const acheterLibres = depart => {
    const o = { cents: 0, reste: depart };
    for (const x of LIBRES) { o[x.k] = x.cr ? Math.min(x.max, Math.floor(o.reste / x.cr)) : x.max; o.reste -= o[x.k] * x.cr; o.cents += o[x.k] * x.cents; }
    return o;
  };
  // shortcut: deux ordres essayés (le mélange d'abord, ou ces demandes d'abord), pas toutes les répartitions ; à affiner si le coût au pire doit être exact au centime
  let mix = chercherMix(credits), libres = acheterLibres(mix.reste);
  const libres2 = acheterLibres(credits), mix2 = chercherMix(libres2.reste);
  if (mix2.cents + libres2.cents > mix.cents + libres.cents) { mix = mix2; libres = libres2; }
  const { programmes, cpp, analyses, autres, autre } = mix, { approfondir, corrections } = libres;
  const bonus = programmes * rend;
  gagnes += bonus; parSource.programme = bonus;
  credits += bonus;
  if (programmes) { credits -= programmes * cPr; etapes.push({ t: 'programme', n: programmes, cout: programmes * cPr, gain: bonus, reste: credits }); }
  if (cpp) { credits -= cpp * cCpp; etapes.push({ t: 'cpp', n: cpp, cout: cpp * cCpp, reste: credits }); }
  if (autres) { credits -= autres * autre.cr; etapes.push({ t: 'autres', n: autres, nom: autre.nom, cout: autres * autre.cr, reste: credits }); }
  const prixCode = analyses * T.code_analyse + corrections * T.code_correction;
  credits -= prixCode;
  if (r.module_code) etapes.push({ t: 'code', n: analyses, corrections, cout: prixCode, reste: credits });
  for (const x of LIBRES) if (x.k !== 'corrections' && x.cr && libres[x.k]) { credits -= libres[x.k] * x.cr; etapes.push({ t: 'autres', n: libres[x.k], nom: x.nom, cout: libres[x.k] * x.cr, reste: credits }); }
  let bloque = 'credits';
  if (quiz >= quizMax) bloque = quizMax === +r.quiz_mois ? 'quiz_mois' : 'generations';
  const e = c => c / 100 * h.dollar_euro;
  const coutQuiz = e(quiz * h.cout_quiz), coutAutres = e(autres * autre.cents),
        coutApprofondir = e(approfondir * h.cout_approfondir), coutEval = e(libres.evals * h.cout_eval),
        coutProgrammes = e(programmes * pProg), coutCpp = e(cpp * pCpp), coutCode = e(analyses * pCode + corrections * h.c_code_correction);
  return {
    quiz, autres, autre_nom: autre.nom, approfondir, approfondir_long: !!r.approfondir_long, evals: libres.evals, creditsGagnes: gagnes, creditsTotal: (+r.credits_mois || 0) + gagnes,
    programmes, cpp, analyses, corrections, coutProgrammes, coutCpp, coutCode,
    creditsRestants: credits, parSource, etapes, bloque,
    coutQuiz, coutAutres, coutApprofondir, coutEval, modeles: mod,
    total: coutQuiz + coutAutres + coutApprofondir + coutEval + coutProgrammes + coutCpp + coutCode + h.fixe_eleve
  };
};
