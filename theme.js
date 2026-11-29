// Thème des pages annexes (établissement…) : MÊME réglage que le tableau de bord
// (localStorage lp_theme : mode clair/sombre, palette, couleur, horaire auto).
// Par défaut : clair, palette orange — comme dashboard.html.
(function () {
  var PRESETS = {
    orange: { primary:'#C2501A', dark:{bg:'#0F0D0A',surface:'#1A1612',card:'#231E17',border:'#3A2F22',text:'#F5F0E8',muted:'#9A8A78'}, light:{bg:'#FBF7F2',surface:'#FFFFFF',card:'#F8F1E8',border:'#EADFD2',text:'#22190F',muted:'#76695A'} },
    violet: { primary:'#7C3AED', dark:{bg:'#0A080F',surface:'#130F1E',card:'#1C1530',border:'#2D2450',text:'#F0EEFF',muted:'#8880BB'}, light:{bg:'#FAF8FF',surface:'#FFFFFF',card:'#F0EBFF',border:'#DDD0FF',text:'#1A0F2E',muted:'#7B6CA8'} },
    vert:   { primary:'#10B981', dark:{bg:'#080F0C',surface:'#0F1A14',card:'#15231B',border:'#1E3628',text:'#ECFDF5',muted:'#6B9B7A'}, light:{bg:'#F0FDF8',surface:'#FFFFFF',card:'#DCFCE7',border:'#BBF7D0',text:'#052E16',muted:'#4B7A5E'} },
    bleu:   { primary:'#3B82F6', dark:{bg:'#080C14',surface:'#0F1520',card:'#15202E',border:'#1E3048',text:'#EFF6FF',muted:'#6B8AB0'}, light:{bg:'#F0F7FF',surface:'#FFFFFF',card:'#DBEAFE',border:'#BFDBFE',text:'#0C2347',muted:'#4B6A90'} },
    rose:   { primary:'#EC4899', dark:{bg:'#0F080D',surface:'#1A0F17',card:'#251521',border:'#3D1F33',text:'#FDF2F8',muted:'#A0688A'}, light:{bg:'#FDF2F8',surface:'#FFFFFF',card:'#FCE7F3',border:'#FBCFE8',text:'#2D1224',muted:'#9D4978'} }
  };
  function apply() {
    var t = {};
    try { t = JSON.parse(localStorage.getItem('lp_theme') || '{}') || {}; } catch (e) {}
    var mode = t.mode;
    if (t.autoSchedule) { var h = new Date().getHours(); mode = (h >= 20 || h < 7) ? 'dark' : 'light'; }
    mode = mode === 'dark' ? 'dark' : 'light';
    var p = PRESETS[t.preset] || PRESETS.orange;
    var c = p[mode];
    var root = document.documentElement;
    root.setAttribute('data-theme', mode);   // theme.css : variantes claires (vert, rouge…)
    var s = root.style;
    s.setProperty('--orange', t.primary || p.primary);
    ['bg', 'surface', 'card', 'border', 'text', 'muted'].forEach(function (k) { s.setProperty('--' + k, c[k]); });
  }
  apply();
  setInterval(apply, 60 * 1000);   // horaire auto : bascule tout seul à 7h / 20h
  window.addEventListener('storage', function (e) { if (e.key === 'lp_theme') apply(); });
})();
