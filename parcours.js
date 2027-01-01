/* Parcours en étapes sur une carte au trésor : commun à programme.html (révision) et cpp.html (C++).
   La page définit window.PARCOURS = { type, ouvrir(parcours, index) } avant de charger ce fichier. */
(function () {
  if (!localStorage.getItem('lp_token')) { location.replace('login.html'); return; }
  const P = window.PARCOURS, $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const jour = d => new Date(d.slice(0, 10) + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const MATIERES = ['Mathématiques', 'Physique-Chimie', 'SVT', 'Histoire-Géographie', 'Français', 'Philosophie', 'NSI', 'Anglais', 'Espagnol', 'SES'];
  let INFO = null, ACTUEL = null, CHOISIE = -1;

  async function api(method, path, body) {
    const r = await fetch(window.API_BASE + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('lp_token') }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401) { location.href = 'login.html'; throw new Error('Session expirée'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || ('Erreur ' + r.status));
    return d;
  }
  const erreur = t => { $('msg').textContent = t || ''; if (t) $('msg').scrollIntoView({ block: 'center' }); };

  // ── Accueil : mes parcours + formulaire ──
  async function accueil() {
    ACTUEL = null; erreur('');
    try { INFO = await api('GET', '/api/parcours?type=' + P.type); }
    catch (e) { $('vue').innerHTML = ''; erreur(e.message); return; }
    const cpp = P.type === 'cpp', mats = INFO.matieres.length ? INFO.matieres : MATIERES;
    const demain = new Date(Date.now() + 864e5).toISOString().slice(0, 10), max = new Date(Date.now() + 364 * 864e5).toISOString().slice(0, 10);
    $('vue').innerHTML = `
      ${INFO.parcours.length ? `<div class="card liste"><h2>${cpp ? 'Mes parcours C++' : 'Mes programmes'}</h2>${INFO.parcours.map(p => `
        <button data-id="${p.id}"><span><b>${esc(cpp ? p.sujet : p.matiere + ' : ' + p.sujet)}</b><small>${esc(p.niveau)}${p.date_examen ? ' · contrôle le ' + jour(p.date_examen) : ''}${p.note20 != null ? ' · note : ' + String(p.note20).replace('.', ',') + '/20' : ''}${p.recompense_le ? ' · +' + INFO.gain + ' crédits gagnés' : ''}</small></span>
        <b class="p">${p.reussies} / ${p.total} étapes</b></button>`).join('')}</div>` : ''}
      <form class="card" id="form"><h2>${cpp ? 'Nouveau parcours C++' : 'Nouveau programme'}</h2>
        <div class="cols">
          <div><label for="f-ecole">Ton école</label><input id="f-ecole" maxlength="100" placeholder="Lycée Victor Hugo" value="${esc(INFO.ecole)}"/></div>
          <div><label for="f-niveau">Ton niveau</label><input id="f-niveau" maxlength="60" required placeholder="${cpp ? 'Bac+1, je débute en C++' : 'Terminale'}" value="${esc(INFO.niveau)}"/></div>
          ${cpp ? '' : `<div><label for="f-matiere">Matière</label><select id="f-matiere">${mats.map(m => `<option>${esc(m)}</option>`).join('')}<option value="">Autre matière</option></select>
            <input id="f-autre" maxlength="80" placeholder="Nom de la matière" aria-label="Nom de la matière" style="margin-top:.4rem" hidden/></div>
          <div><label for="f-date">Date du contrôle</label><input id="f-date" type="date" required min="${demain}" max="${max}"/></div>`}
        </div>
        <label for="f-sujet">${cpp ? 'Sur quoi veux-tu t’entraîner ?' : 'Sujet du contrôle'}</label>
        <textarea id="f-sujet" maxlength="300" required placeholder="${cpp ? 'Les classes et l’héritage, avec des personnages de jeu' : 'Les limites de fonctions et les asymptotes'}"></textarea>
        ${cpp ? `<div class="puces">${['Variables et conditions', 'Boucles', 'Tableaux et std::vector', 'Fonctions', 'Pointeurs et références', 'Classes et objets', 'Héritage et polymorphisme'].map(s => `<button type="button" data-s="${s}">${s}</button>`).join('')}</div>` : ''}
        <div class="pied"><button class="btn" id="creer">Créer ${cpp ? 'mon parcours' : 'mon programme'} (${INFO.cout} crédits)</button><small>Tu as ${INFO.credits} crédits.</small></div>
        ${!cpp && INFO.matieres.length ? `<div class="info">Ton prof de la matière verra que tu as fait un programme. S’il te met ${INFO.note_min}/20 ou plus à ce contrôle, tu gagnes ${INFO.gain} crédits.</div>` : ''}
      </form>`;
    document.querySelectorAll('.liste button').forEach(b => b.onclick = () => ouvrir(+b.dataset.id));
    document.querySelectorAll('.puces button').forEach(b => b.onclick = () => { $('f-sujet').value = b.dataset.s; });
    if (!cpp) $('f-matiere').onchange = e => { $('f-autre').hidden = e.target.value !== ''; };
    $('form').onsubmit = creer;
    if (INFO.en_cours) erreur('Une création est déjà en cours. Recharge la page dans une minute.');
  }

  async function creer(ev) {
    ev.preventDefault();
    const b = $('creer'); if (b.disabled) return;
    const v = id => $(id) ? $(id).value.trim() : '';
    const corps = { type: P.type, ecole: v('f-ecole'), niveau: v('f-niveau'), sujet: v('f-sujet'), matiere: v('f-matiere') || v('f-autre'), date_examen: v('f-date') };
    erreur(''); b.disabled = true;
    const att = document.createElement('div'); att.className = 'card attente'; att.setAttribute('role', 'status');
    att.innerHTML = '<span class="rond"></span><span>L’IA dessine ta carte. Compte environ une minute et demie, garde la page ouverte.</span>';
    $('form').after(att);
    try { afficher(await api('POST', '/api/parcours', corps)); scrollTo(0, 0); }
    catch (e) { erreur(e.message); b.disabled = false; }
    att.remove();
  }

  async function ouvrir(id) {
    erreur('');
    try { afficher(await api('GET', '/api/parcours/' + id)); scrollTo(0, 0); } catch (e) { erreur(e.message); }
  }

  // ── Carte ──
  const PALMIER = '<path d="M0 0c3-14 3-24-2-38" stroke="#7A5A2E" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-2-38c-10-8-20-6-26 2 9-3 18-2 26-2zM-2-38c-4-12-14-15-23-12 9 2 17 6 23 12zM-2-38c3-12 13-16 22-13-9 3-16 7-22 13zM-2-38c11-6 20-3 25 5-8-4-17-5-25-5z" fill="#4E7F4A"/>';
  const VAGUE = '<path d="M0 0q8-8 16 0t16 0t16 0" stroke="#5E8FA3" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M10 11q8-8 16 0t16 0" stroke="#5E8FA3" stroke-width="3" fill="none" stroke-linecap="round"/>';
  const MONT = '<path d="M0 0L18-30L30-12L40-24L58 0Z" fill="#C6A46C" stroke="#8A6737" stroke-width="2.5" stroke-linejoin="round"/><path d="M18-30L12-20L18-16L24-21Z" fill="#F9EFD9"/>';
  const BOUSSOLE = '<circle r="27" fill="#F9EFD9" stroke="#8A6737" stroke-width="2.5"/><path d="M0-34L7 0L0 34L-7 0Z" fill="#8A6737"/><path d="M0-34L7 0L-7 0Z" fill="#C2501A"/><path d="M-22 0L0-5L22 0L0 5Z" fill="#8A6737"/>';
  const coffre = plein => `<svg viewBox="0 0 84 70" aria-hidden="true"><path d="M3 40L81 67M81 40L3 67" stroke="#B3261E" stroke-width="7" stroke-linecap="round"/>${plein
    ? '<path d="M14 26L20 6H64L70 26Z" fill="#8E3710"/><path d="M18 30Q42 6 66 30Z" fill="#F2B632"/><circle cx="32" cy="24" r="4" fill="#FFD873"/><circle cx="50" cy="23" r="4" fill="#FFD873"/>'
    : '<path d="M14 32V24Q14 10 28 10H56Q70 10 70 24V32Z" fill="#A5491C"/><path d="M26 10V32M58 10V32" stroke="#F2B632" stroke-width="5"/>'}
    <rect x="14" y="30" width="56" height="28" rx="3" fill="#A5491C" stroke="#5E2309" stroke-width="2.5"/><path d="M26 31V57M58 31V57" stroke="#F2B632" stroke-width="5"/><rect x="36" y="30" width="12" height="13" rx="2" fill="#F2B632" stroke="#5E2309" stroke-width="2"/></svg>`;

  function points(n, etroit) {   // n étapes + le trésor
    const t = n + 1, pts = [];
    if (etroit) { for (let i = 0; i < t; i++) pts.push([i % 2 ? 262 : 98, 84 + i * 118]); return { pts, w: 360, h: 84 + t * 118 }; }
    const cols = t <= 4 ? t : Math.ceil(t / 2), rangs = Math.ceil(t / cols);
    for (let i = 0; i < t; i++) {
      const r = Math.floor(i / cols), c = r % 2 ? cols - 1 - i % cols : i % cols;
      pts.push([130 + c * (740 / Math.max(1, cols - 1)), 118 + r * 200 + (c % 2 ? 34 : 0)]);
    }
    return { pts, cols, w: 1000, h: 60 + rangs * 200 + 40 };
  }
  function chemin(p, n = p.length - 1) {   // courbe douce ; n = nombre de traits à dessiner
    let d = `M${p[0]}`;
    for (let i = 0; i < n; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c, k = .18;
      d += `C${b[0] + (c[0] - a[0]) * k} ${b[1] + (c[1] - a[1]) * k + 12} ${c[0] - (e[0] - b[0]) * k} ${c[1] - (e[1] - b[1]) * k + 12} ${c[0]} ${c[1]}`;
    }
    return d;
  }
  function bord(w, h) {   // papier aux bords irréguliers (toujours les mêmes)
    const r = i => 6 + ((i * 37) % 9), pas = 46, l = []; let i = 0;
    for (let x = 8; x < w - 8; x += pas) l.push([x, r(i++)]);
    for (let y = 8; y < h - 8; y += pas) l.push([w - r(i++), y]);
    for (let x = w - 8; x > 8; x -= pas) l.push([x, h - r(i++)]);
    for (let y = h - 8; y > 8; y -= pas) l.push([r(i++), y]);
    return 'M' + l.map(q => q.join(' ')).join('L') + 'Z';
  }
  function carteHTML(p) {
    const etroit = $('vue').clientWidth < 700, { pts, cols, w, h } = points(p.total, etroit), fini = p.reussies === p.total;
    const deco = etroit
      ? [[BOUSSOLE, 300, 62], [VAGUE, 28, 200], [PALMIER, 306, 330], [MONT, 26, 450], [VAGUE, 285, 560]]
      : [[VAGUE, 40, h - 34], [VAGUE, w / 2 - 20, 40], [PALMIER, 44, h / 2 + 24],
         // entre deux rangées, dans les creux entre les colonnes : jamais sur un titre
         ...(h > 400 ? [[BOUSSOLE, 130 + 740 * (cols > 3 ? .5 : .75), 246], [PALMIER, 130 + 740 * (cols > 3 ? .835 : .25), 268], [MONT, 130 + 740 * (cols > 3 ? .13 : .22), h - 26]] : [])];
    return `<div class="carte" style="aspect-ratio:${w}/${h}"><svg class="fond" viewBox="0 0 ${w} ${h}" aria-hidden="true">
        <path d="${bord(w, h)}" fill="#F3E2BF" stroke="#B48F57" stroke-width="3" stroke-linejoin="round"/>
        ${deco.filter(d => d[2] < h - 10).map(d => `<g transform="translate(${d[1]} ${d[2]})">${d[0]}</g>`).join('')}
        <path d="${chemin(pts)}" fill="none" stroke="#8A6737" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 14"/>
        ${p.reussies ? `<path d="${chemin(pts, p.reussies)}" fill="none" stroke="#C2501A" stroke-width="6" stroke-linecap="round" stroke-dasharray="14 12"/>` : ''}</svg>
      ${p.etapes.map((e, i) => `<button class="pt ${e.etat}${i === CHOISIE ? ' choisie' : ''}" data-i="${i}" ${e.etat === 'fermee' ? 'disabled' : ''} style="left:${pts[i][0] / w * 100}%;top:${pts[i][1] / h * 100}%"
          aria-label="Étape ${i + 1} : ${esc(e.titre)}, ${{ reussie: 'réussie', ouverte: 'à faire', fermee: 'pas encore ouverte' }[e.etat]}"><i>${e.etat === 'reussie' ? '✓' : i + 1}</i><b>${esc(e.titre)}</b>${e.date ? `<small>${jour(e.date)}</small>` : ''}</button>`).join('')}
      <div class="pt tresor" style="left:${pts[p.total][0] / w * 100}%;top:${pts[p.total][1] / h * 100}%">${coffre(fini)}<b>${P.type === 'cpp' ? (fini ? 'Trésor trouvé' : 'Trésor') : 'Contrôle'}</b>${p.date_examen ? `<small>${jour(p.date_examen)}</small>` : ''}</div></div>`;
  }

  function afficher(p, garder) {
    ACTUEL = p; if (!garder) CHOISIE = -1;
    $('vue').innerHTML = `<div class="haut"><div><h2 style="font-size:1.2rem">${esc(P.type === 'cpp' ? p.sujet : p.matiere + ' : ' + p.sujet)}</h2>
        <p class="sub">${esc([p.ecole, p.niveau].filter(Boolean).join(' · '))} · ${p.reussies} étape${p.reussies > 1 ? 's' : ''} sur ${p.total}</p></div><button class="btn ghost" id="retour">Retour à la liste</button></div>
      <div id="carte">${carteHTML(p)}</div>
      ${p.reussies === p.total ? `<div class="info">${P.type === 'cpp' ? 'Bravo, tu as fini tout le parcours. Le trésor est à toi !' : 'Bravo, tu as passé toutes les étapes. Tu es prêt pour le contrôle !'}</div>` : ''}
      ${p.note20 != null ? `<div class="info">Ta note au contrôle : <b>${String(p.note20).replace('.', ',')}/20</b>.${p.recompense_le ? ' Tu as gagné ' + (INFO ? INFO.gain : 10) + ' crédits !' : ''}</div>` : ''}
      <div id="etape"></div>`;
    $('retour').onclick = accueil;
    brancher();
  }
  function brancher() { document.querySelectorAll('button.pt').forEach(b => b.onclick = () => { CHOISIE = +b.dataset.i; dessiner(); P.ouvrir(ACTUEL, CHOISIE); }); }
  function dessiner() { if ($('carte')) { $('carte').innerHTML = carteHTML(ACTUEL); brancher(); } }
  let largeur = innerWidth;
  addEventListener('resize', () => { if (ACTUEL && (largeur < 960) !== (innerWidth < 960) || Math.abs(largeur - innerWidth) > 60) { largeur = innerWidth; dessiner(); } });

  Object.assign(P, { api, esc, erreur, afficher, dessiner, accueil, maj: p => { ACTUEL = p; } });
  accueil();
})();
