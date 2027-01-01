/* Compile (clang) et exécute le C++ de l'élève DANS SON NAVIGATEUR, dans un bac à sable WebAssembly :
   pas d'accès à la page, au réseau ni aux fichiers, et rien n'est envoyé au serveur. Versions figées. */
const CLANG = 'https://cdn.jsdelivr.net/npm/@yowasp/clang@22.0.0-git20695-13/gen/bundle.js';
const WASI = 'https://cdn.jsdelivr.net/npm/@bjorn3/browser_wasi_shim@0.4.2/dist/index.js';
const SORTIE_MAX = 100000;
const enc = new TextEncoder();

onmessage = async ({ data: d }) => {
  if (d.type === 'compiler') {
    let clang;
    try { ({ runClang: clang } = await import(CLANG)); }
    catch (e) { return postMessage({ type: 'indisponible', id: d.id }); }
    const dec = new TextDecoder(); let err = '';
    const noter = b => { if (b) err += dec.decode(b, { stream: true }); };
    try {
      const f = await clang(['clang++', '-std=c++20', '-O0', '-Wall', '-fno-exceptions', '-fno-color-diagnostics', '-Wl,--max-memory=134217728', 'main.cpp', '-o', 'main.wasm'],
        { 'main.cpp': d.code }, { stdout: noter, stderr: noter, fetchProgress: () => postMessage({ type: 'charge', id: d.id }) });
      postMessage({ type: 'compile', id: d.id, wasm: f['main.wasm'], messages: err });
    } catch (e) {
      // Exit : clang a refusé le code. Autre erreur (réseau, mémoire) : le compilateur n'a pas tourné.
      postMessage('code' in e ? { type: 'compile', id: d.id, wasm: null, messages: err } : { type: 'indisponible', id: d.id });
    }
    return;
  }
  // d.type === 'executer'
  const { WASI: W, File, OpenFile, ConsoleStdout } = await import(WASI);
  const dec = new TextDecoder(); let taille = 0, tampon = '', vu = 0;
  const vider = () => { if (tampon) postMessage({ type: 'sortie', texte: tampon }); tampon = ''; vu = Date.now(); };
  const ecrire = b => {
    tampon += dec.decode(b, { stream: true }); taille += b.length;
    if (taille > SORTIE_MAX) { vider(); throw new Error('trop de texte affiché'); }
    if (Date.now() - vu > 100) vider();
  };
  const module = await WebAssembly.compile(d.wasm);
  const w = new W([], [], [new OpenFile(new File(enc.encode(d.entree))), new ConsoleStdout(ecrire), new ConsoleStdout(ecrire)]);
  const inst = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: w.wasiImport });
  postMessage({ type: 'demarre' });
  let code = 0, erreur = null;
  try { code = w.start(inst); } catch (e) { erreur = String(e.message || e); }
  vider();
  postMessage({ type: 'fini', code, erreur });
};
