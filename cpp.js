/* Atelier C++ : ouvert depuis une étape de la carte (parcours.js). */
(function () {
  const MONACO = 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/';
  const DUREE_MAX = 5000, ESSAIS_AVANT_SOLUTION = 2;
  const ide = document.getElementById('ide'), $ = s => ide.querySelector(s);
  let P, N = 0, ED = null, BLOQUE = false, compilateur = null, demandes = 0, retour = null, onglet = 'main', session = 0;
  const attendus = {};   // sorties de la solution, calculées une fois par étape

  const cle = () => `lp_cpp_${P.id}_${N}`;
  const etape = () => P.etapes[N];
  const esc = s => window.PARCOURS.esc(s);
  const norme = s => String(s).replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').trim();
  const etat = t => { if ($('#i-etat')) $('#i-etat').textContent = t; };

  // ── Éditeur : Monaco, ou zone de texte simple s'il ne charge pas ──
  let monacoPret = null;
  function chargerMonaco() {
    return monacoPret = monacoPret || new Promise((ok, ko) => {
      window.MonacoEnvironment = { getWorkerUrl: () => URL.createObjectURL(new Blob(
        [`self.MonacoEnvironment={baseUrl:'${MONACO}'};importScripts('${MONACO}vs/base/worker/workerMain.js');`], { type: 'text/javascript' })) };
      const s = document.createElement('script');
      s.src = MONACO + 'vs/loader.min.js'; s.onerror = ko;
      s.onload = () => { require.config({ paths: { vs: MONACO + 'vs' } }); require(['vs/editor/editor.main'], () => ok(window.monaco), ko); };
      document.head.appendChild(s);
    });
  }
  const code = () => ED ? ED.modele.getValue() : $('#i-texte').value;
  function garder() { try { localStorage.setItem(cle(), code()); } catch (e) {} }
  async function monterEditeur(source) {
    const s = session;
    $('#i-ed').innerHTML = `<textarea id="i-texte" spellcheck="false" autocapitalize="off" aria-label="Ton code C++"></textarea>`;
    $('#i-texte').value = source; $('#i-texte').oninput = garder;
    let monaco; try { monaco = await chargerMonaco(); } catch (e) { return; }
    if (s !== session || !$('#i-ed')) return;   // l'élève a déjà changé d'étape
    const modele = monaco.editor.createModel($('#i-texte').value, 'cpp'), box = document.createElement('div');
    $('#i-ed').replaceChildren(box);
    monaco.editor.defineTheme('atelier', { base: 'vs-dark', inherit: true, rules: [], colors: { 'editor.background': '#1E1B18', 'editor.lineHighlightBackground': '#2A2521' } });
    const ed = monaco.editor.create(box, { model: modele, theme: 'atelier', fontSize: 15, lineHeight: 22, tabSize: 4, automaticLayout: true, minimap: { enabled: innerWidth > 1300 },
      scrollBeyondLastLine: false, padding: { top: 10 }, bracketPairColorization: { enabled: true }, stickyScroll: { enabled: false }, fixedOverflowWidgets: true });
    modele.onDidChangeContent(() => { garder(); monaco.editor.setModelMarkers(modele, 'clang', []); });
    ed.onDidChangeCursorPosition(e => { if ($('#i-pos')) $('#i-pos').textContent = `Ligne ${e.position.lineNumber}, colonne ${e.position.column}`; });
    ed.addCommand(monaco.KeyCode.F5, executer);
    ED = { ed, modele, monaco, solution: null };
  }
  function demonter() {
    session++;
    if (ED) { ED.ed.dispose(); ED.modele.dispose(); if (ED.solution) ED.solution.dispose(); ED = null; }
  }

  // ── Compilation et exécution (cpp-worker.js) ──
  function compiler(source) {
    compilateur = compilateur || new Worker('cpp-worker.js?v=202612311', { type: 'module' });
    const w = compilateur, id = ++demandes;
    return new Promise(ok => {
      const fin = r => { clearTimeout(t); w.removeEventListener('message', lire); w.removeEventListener('error', rate); ok(r); };
      const rate = () => { w.terminate(); if (compilateur === w) compilateur = null; fin({ type: 'indisponible' }); };
      const t = setTimeout(rate, 240000);   // premier téléchargement compris
      const lire = ({ data: d }) => {
        if (d.id !== id) return;
        if (d.type === 'charge') return etat('Téléchargement du compilateur (20 Mo, seulement la première fois)…');
        if (d.type === 'indisponible') return rate();
        fin(d);
      };
      w.addEventListener('message', lire); w.addEventListener('error', rate);
      w.postMessage({ type: 'compiler', id, code: source });
    });
  }
  // Un worker neuf à chaque exécution : une boucle infinie s'arrête en le tuant, sans figer la page.
  function lancer(wasm, entree, surSortie) {
    return new Promise(ok => {
      const w = new Worker('cpp-worker.js?v=202612311', { type: 'module' }); let texte = '';
      const fin = r => { clearTimeout(t); w.terminate(); ok({ texte, ...r }); };
      let t = setTimeout(() => fin({ erreur: 'Le programme n’a pas pu démarrer. Vérifie ta connexion.' }), 30000);
      w.onerror = () => fin({ erreur: 'Le programme n’a pas pu démarrer.' });
      w.onmessage = ({ data: d }) => {
        if (d.type === 'demarre') { clearTimeout(t); t = setTimeout(() => fin({ erreur: 'Arrêté après 5 secondes : il y a sûrement une boucle infinie.' }), DUREE_MAX); }
        if (d.type === 'sortie') { texte += d.texte; if (surSortie) surSortie(d.texte); }
        if (d.type === 'fini') fin({ code: d.code, erreur: d.erreur && (d.erreur.includes('trop de texte') ? 'Arrêté : le programme affiche trop de texte.' : 'Le programme a planté (tableau dépassé, pointeur nul, division par zéro…).') });
      };
      w.postMessage({ type: 'executer', wasm, entree });
    });
  }

  function ecrire(html, vider) { const s = $('#i-sortie'); if (!s) return; if (vider) s.innerHTML = ''; s.insertAdjacentHTML('beforeend', html); s.scrollTop = s.scrollHeight; }
  function marquer(messages) {
    if (!ED) return;
    ED.monaco.editor.setModelMarkers(ED.modele, 'clang', [...messages.matchAll(/^main\.cpp:(\d+):(\d+): (?:fatal )?(error|warning): (.*)$/gm)].slice(0, 50).map(m => ({
      startLineNumber: +m[1], startColumn: +m[2], endLineNumber: +m[1], endColumn: +m[2] + 1, message: m[4],
      severity: m[3] === 'error' ? ED.monaco.MarkerSeverity.Error : ED.monaco.MarkerSeverity.Warning })));
  }
  /** Compile le code de l'élève ; null (et l'explication dans Sortie) si ça ne donne pas de programme. */
  async function construire(source) {
    ecrire('<span class="g">Compilation de main.cpp…</span>\n', true); etat('Compilation…');
    const r = await compiler(source);
    if (r.type === 'indisponible') { ecrire('<span class="ko">Le compilateur n’a pas pu démarrer sur cet appareil. Vérifie ta connexion, ou essaie sur un ordinateur.</span>\n'); return null; }
    marquer(r.messages);
    if (r.messages) ecrire(`<span class="${r.wasm ? 'g' : 'ko'}">${esc(r.messages.slice(0, 6000))}</span>\n`);
    if (!r.wasm) { ecrire('<span class="ko">La compilation a échoué. Regarde la première erreur.</span>\n'); return null; }
    return r.wasm;
  }
  async function occupe(travail) {
    if (BLOQUE) return;
    BLOQUE = true; const s = session;
    ide.querySelectorAll('.run,.val').forEach(b => b.disabled = true);
    montrer('bas'); bas('sortie');
    try { await travail(() => s === session); }
    catch (e) { ecrire(`<span class="ko">${esc(e.message)}</span>\n`); }
    BLOQUE = false; etat('Prêt'); ide.querySelectorAll('.run,.val').forEach(b => b.disabled = false);
  }

  function executer() {
    occupe(async la => {
      const wasm = await construire(code()); if (!wasm || !la()) return;
      etat('Exécution…');
      const r = await lancer(wasm, $('#i-entree').value, t => la() && ecrire(esc(t)));
      if (la()) ecrire(r.erreur ? `\n<span class="ko">${r.erreur}</span>\n` : `\n<span class="g">Programme terminé (code ${r.code}).</span>\n`);
    });
  }

  function valider() {
    occupe(async la => {
      const e = etape(), source = code(), n = N, k = cle(), p = P;
      const wasm = await construire(source); if (!la()) return;
      let reussi = !!wasm;
      if (wasm) {
        etat('Vérification…');
        // Le résultat attendu vient de la solution exécutée ici ; celui écrit par l'IA ne sert que de secours.
        if (!attendus[k]) {
          const sol = await compiler(e.solution);
          attendus[k] = [];
          for (const t of e.tests) { const r = sol.wasm ? await lancer(sol.wasm, t.entree) : null; attendus[k].push(r && !r.erreur ? r.texte : t.sortie); }
        }
        for (const [i, t] of e.tests.entries()) {
          const r = await lancer(wasm, t.entree), ok = !r.erreur && norme(r.texte) === norme(attendus[k][i]);
          if (!la()) return;
          reussi = reussi && ok;
          ecrire(ok ? `<span class="ok">Essai ${i + 1} : réussi</span>\n` : `<span class="ko">Essai ${i + 1} : raté</span>\n${t.entree ? `<span class="g">Entrée :</span>\n${esc(t.entree)}\n` : ''}<span class="g">Attendu :</span>\n${esc(norme(attendus[k][i]))}\n<span class="g">Ton programme affiche :</span>\n${esc(norme(r.texte).slice(0, 3000)) || '(rien)'}\n${r.erreur ? `<span class="ko">${r.erreur}</span>\n` : ''}`);
        }
      }
      const d = await window.PARCOURS.api('POST', `/api/parcours/${p.id}/etapes/${n}`, { code: source, reussi });
      if (!la()) return;
      P = d.parcours; window.PARCOURS.maj(P);
      ecrire(reussi ? '<span class="ok">Étape réussie !</span>\n' : '<span class="ko">Pas encore. Corrige ton code et valide à nouveau.</span>\n');
      explorateur(); consigne(reussi); solution();
      if (reussi) montrer('cons');
    });
  }

  // ── Panneaux ──
  function montrer(v) { ide.dataset.vue = v; ide.querySelectorAll('.i-mob button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); }
  function bas(v) {
    $('#i-sortie').hidden = v !== 'sortie'; $('#i-entree').hidden = v !== 'entree';
    ide.querySelectorAll('.i-bas .i-tabs button').forEach(b => { b.classList.toggle('on', b.dataset.b === v); b.setAttribute('aria-selected', b.dataset.b === v); });
  }
  const debloquee = () => etape().etat === 'reussie' || etape().essais >= ESSAIS_AVANT_SOLUTION;
  function solution() { $('#t-sol').hidden = !debloquee(); }
  function voir(v) {
    onglet = v;
    $('#t-main').classList.toggle('on', v === 'main'); $('#t-sol').classList.toggle('on', v === 'sol');
    if (!ED) { if (v === 'sol') { ecrire(`<span class="g">Solution :</span>\n${esc(etape().solution)}\n`, true); montrer('bas'); bas('sortie'); } return; }
    if (v === 'sol' && !ED.solution) ED.solution = ED.monaco.editor.createModel(etape().solution, 'cpp');
    ED.ed.setModel(v === 'sol' ? ED.solution : ED.modele); ED.ed.updateOptions({ readOnly: v === 'sol' });
  }
  function explorateur() {
    $('.i-expl').innerHTML = `<div class="i-titre">Explorateur</div>` + P.etapes.map((e, i) =>
      `<button data-n="${i}" class="${i === N ? 'on' : ''}" ${e.etat === 'fermee' ? 'disabled' : ''}>${e.etat === 'reussie' ? '<span class="fait">✓</span> ' : ''}${i + 1}. ${esc(e.titre)}</button>${i === N ? '<div class="fich">main.cpp</div>' : ''}`).join('');
    ide.querySelectorAll('.i-expl button').forEach(b => b.onclick = () => { if (+b.dataset.n !== N) ouvrir(P, +b.dataset.n); });
  }
  function consigne(bravo) {
    const e = etape();
    $('.i-cons').innerHTML = `${bravo ? `<div class="bravo" role="status"><b>Étape réussie !</b> ${N + 1 < P.total ? 'La suivante est ouverte sur ta carte.' : 'Tu as fini tout le parcours, le trésor est à toi.'}
        <button id="i-suite">${N + 1 < P.total ? 'Étape suivante' : 'Voir ma carte'}</button></div>` : ''}
      <h2>Étape ${N + 1} : ${esc(e.titre)}</h2><p class="obj">${esc(e.objectif)}</p>
      <h3>Ce que tu dois faire</h3><p>${esc(e.consigne)}</p>
      <h3>Exemple</h3>${e.tests[0].entree ? `<small>Ce qui est tapé au clavier</small><pre>${esc(e.tests[0].entree)}</pre>` : ''}<small>Ce que ton programme affiche</small><pre id="i-ex">${esc((attendus[cle()] || [])[0] ?? e.tests[0].sortie)}</pre>
      ${e.indices.map((x, i) => `<details><summary>Indice ${i + 1}</summary>${esc(x)}</details>`).join('')}
      <h3>Comment faire</h3><p>Écris ton code dans main.cpp. Exécuter le lance avec le texte de l'onglet Entrée. Valider l'étape le vérifie sur ${e.tests.length} essais.</p>
      ${debloquee() ? '' : `<p style="margin-top:.6rem"><small>La solution s'ouvre après ${ESSAIS_AVANT_SOLUTION} validations.</small></p>`}`;
    if (bravo) $('#i-suite').onclick = () => N + 1 < P.total ? ouvrir(P, N + 1) : fermer();
  }

  function ouvrir(p, n) {
    if (ide.hidden) retour = document.activeElement;
    demonter(); P = p; N = n;
    const e = etape();
    let brouillon = null; try { brouillon = localStorage.getItem(cle()); } catch (x) {}
    ide.innerHTML = `<div class="i-barre"><button class="q" id="i-q">← Carte</button><strong>Atelier C++ : ${esc(P.sujet)}</strong>
        <button id="i-raz" title="Remettre le code de départ">Recommencer</button><button class="run" title="Exécuter (F5)">Exécuter</button><button class="val">Valider<span> l'étape</span></button></div>
      <div class="i-expl"></div>
      <div class="i-code"><div class="i-tabs"><button id="t-main" class="on">main.cpp</button><button id="t-sol" hidden>solution.cpp</button></div><div class="i-ed" id="i-ed"></div></div>
      <div class="i-bas"><div class="i-tabs" role="tablist"><button data-b="sortie" role="tab">Sortie</button><button data-b="entree" role="tab">Entrée (clavier)</button></div>
        <pre id="i-sortie" aria-live="polite" tabindex="0"><span class="g">Clique sur Exécuter pour voir ce que ton programme affiche.</span>
</pre><textarea id="i-entree" spellcheck="false" aria-label="Texte tapé au clavier" placeholder="Ce que ton programme lira avec std::cin"></textarea></div>
      <div class="i-cons"></div>
      <div class="i-etat"><span id="i-etat" role="status">Prêt</span><span id="i-pos">C++20</span></div>
      <div class="i-mob"><button data-v="cons">Consigne</button><button data-v="code">Code</button><button data-v="bas">Sortie</button></div>`;
    ide.hidden = false; document.body.style.overflow = 'hidden';
    $('#i-entree').value = e.tests[0].entree;
    $('#i-q').onclick = fermer; $('.run').onclick = executer; $('.val').onclick = valider;
    $('.run').disabled = $('.val').disabled = BLOQUE;
    $('#i-raz').onclick = async () => { if (await uiConfirm('Effacer ton code et remettre le code de départ ?')) { voir('main'); if (ED) ED.modele.setValue(e.depart); else $('#i-texte').value = e.depart; garder(); } };
    $('#t-main').onclick = () => voir('main'); $('#t-sol').onclick = () => voir('sol');
    ide.querySelectorAll('.i-bas .i-tabs button').forEach(b => b.onclick = () => bas(b.dataset.b));
    ide.querySelectorAll('.i-mob button').forEach(b => b.onclick = () => montrer(b.dataset.v));
    explorateur(); consigne(); solution(); bas('sortie'); montrer('cons');
    monterEditeur(brouillon ?? e.mon_code ?? e.depart);
    $('#i-q').focus();
  }
  function fermer() {
    demonter(); ide.hidden = true; ide.innerHTML = ''; document.body.style.overflow = '';
    window.PARCOURS.afficher(P); if (retour && retour.isConnected) retour.focus();
  }
  document.addEventListener('keydown', ev => { if (ev.key === 'F5' && !ide.hidden) { ev.preventDefault(); if (!(ED && ED.ed.hasTextFocus())) executer(); } });

  window.PARCOURS = { type: 'cpp', ouvrir };
})();
