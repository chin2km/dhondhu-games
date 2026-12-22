(() => { const scene = document.querySelector('.scene');
{
const N = 4, GOAL = 2048;
const GAME_KEY = 'pn-number-board-game', BEST_KEY = 'pn-number-board-best', SOUND_KEY = 'pn-number-board-sound';
const $ = (s) => scene.querySelector(s);
const root = $('.pn'), board = $('.pn-board'), tilesEl = $('.pn-tiles'), cellsEl = $('.pn-cells'), overlay = $('.pn-overlay');
const scoreEl = $('[data-f="score"]'), bestEl = $('[data-f="best"]'), gainEl = $('[data-f="gain"]'), liveEl = $('[data-f="live"]');
const undoBtn = $('[data-do="undo"]'), soundBtn = $('[data-do="sound"]'), contBtn = $('[data-do="continue"]');
const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const anim = (el, frames, opts) => { if (reduce.matches || !el.animate) return; try { el.animate(frames, opts); } catch (e) {} };
const EASE = 'cubic-bezier(.2,.85,.25,1)';
for (let i = 0; i < N * N; i++) cellsEl.appendChild(document.createElement('i'));

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { if (localStorage.getItem(k) !== v) localStorage.setItem(k, v); } catch (e) {} },
};
const g = { tiles: [], score: 0, best: 0, moves: 0, won: false, keep: false, over: false, prev: null, savedAt: 0 };
let lastSaved = '';

/* ---------- tiles ---------- */
const stepOf = (v) => Math.min(Math.round(Math.log2(v)), 16);
const paint = (t) => {
  t.el.className = 'pn-t d' + Math.min(String(t.value).length, 6) + (t.gone ? ' gone' : '');
  t.face.className = 'pn-f s' + stepOf(t.value);
  const txt = String(t.value);
  if (t.label.data !== txt) t.label.data = txt;
};
const place = (t) => { t.el.style.setProperty('--r', t.row); t.el.style.setProperty('--c', t.col); };
const makeTile = (value, row, col) => {
  const el = document.createElement('div'), face = document.createElement('div'), label = document.createTextNode('');
  face.appendChild(label); el.appendChild(face);
  const t = { value, row, col, el, face, label, gone: false };
  paint(t); place(t); tilesEl.appendChild(el); g.tiles.push(t);
  return t;
};
const clearTiles = () => { g.tiles.forEach((t) => t.el.remove()); g.tiles = []; };
const grid = () => { const m = Array.from({ length: N }, () => Array(N).fill(null)); g.tiles.forEach((t) => { m[t.row][t.col] = t; }); return m; };
const seed = () => {
  const m = grid(), free = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!m[r][c]) free.push([r, c]);
  if (!free.length) return null;
  const [r, c] = free[(Math.random() * free.length) | 0];
  const t = makeTile(Math.random() < 0.9 ? 2 : 4, r, c);
  anim(t.face, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 170, delay: 90, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
  return t;
};
const canMove = () => {
  if (g.tiles.length < N * N) return true;
  const m = grid();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const v = m[r][c].value;
    if ((c + 1 < N && m[r][c + 1].value === v) || (r + 1 < N && m[r + 1][c].value === v)) return true;
  }
  return false;
};
const snapshot = () => ({ cells: g.tiles.map((t) => ({ value: t.value, row: t.row, column: t.col })), score: g.score, moveCount: g.moves, hasWon: g.won, keepsGrowing: g.keep });

/* ---------- status ---------- */
const setText = (el, s) => { if (el.textContent !== s) el.textContent = s; };
const bump = (el) => anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 170, easing: EASE });
const status = (gain) => {
  setText(scoreEl, String(g.score));
  if (g.score > g.best) { g.best = g.score; }
  setText(bestEl, String(g.best));
  undoBtn.disabled = !g.prev;
  if (gain) {
    gainEl.textContent = '+' + gain;
    anim(gainEl, [{ transform: 'translate3d(0,6px,0)', opacity: 0 }, { transform: 'translate3d(0,-2px,0)', opacity: 1, offset: .25 }, { transform: 'translate3d(0,-16px,0)', opacity: 0 }], { duration: 480, easing: 'ease-out' });
    bump(scoreEl);
    if (g.score >= g.best) bump(bestEl);
  }
  liveEl.textContent = 'Score ' + g.score + '. Best tile ' + Math.max(0, ...g.tiles.map((t) => t.value)) + '.';
};
const showOverlay = (title, text, canContinue) => {
  $('[data-f="ovt"]').textContent = title; $('[data-f="ovx"]').textContent = text;
  contBtn.hidden = !canContinue;
  overlay.hidden = false;
  anim(overlay, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
};
const hideOverlay = () => { overlay.hidden = true; };
const judge = () => {
  if (g.tiles.some((t) => t.value >= GOAL) && !g.keep) { g.won = true; showOverlay('2048!', 'Reached in ' + g.moves + ' moves. Keep going to see how far it goes.', true); return; }
  if (!canMove()) { g.over = true; showOverlay('Game over', 'Final score ' + g.score + '.', false); }
};

/* ---------- save / sync ---------- */
let saveTimer = 0;
const writeNow = (fixed) => {
  saveTimer = 0;
  const b = Math.floor(Number(store.get(BEST_KEY))) || 0;
  if (b > g.best) { g.best = b; setText(bestEl, String(b)); }
  if (g.best > b) store.set(BEST_KEY, String(g.best));
  g.savedAt = fixed || Math.max(Date.now(), g.savedAt + 1);
  lastSaved = JSON.stringify({ ...snapshot(), previous: g.prev, bestScore: g.best, savedAt: g.savedAt });
  store.set(GAME_KEY, lastSaved);
};
const save = () => { if (!saveTimer) saveTimer = setTimeout(writeNow, 25); };
const flushSave = () => { if (saveTimer) { clearTimeout(saveTimer); writeNow(); } };

/* ---------- sound ---------- */
let soundOn = false, ctx = null;
const freqs = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175];
const tone = (notes) => {
  if (!soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = ctx || new AC(); if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    notes.forEach((n) => {
      const o = ctx.createOscillator(), v = ctx.createGain(), s = t0 + (n.at || 0) / 1000, e = s + (n.len || 90) / 1000;
      o.type = n.type || 'sine'; o.frequency.setValueAtTime(n.f, s);
      v.gain.setValueAtTime(0.0001, s); v.gain.linearRampToValueAtTime(n.v || 0.06, s + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, e);
      o.connect(v); v.connect(ctx.destination); o.start(s); o.stop(e + 0.02);
    });
  } catch (e) {}
};
const showSound = () => {
  const s = store.get(SOUND_KEY); if (s === 'on' || s === 'off') soundOn = s === 'on';
  soundBtn.setAttribute('aria-pressed', String(soundOn));
  soundBtn.title = soundOn ? 'Sound is on. Turn it off (M)' : 'Sound is off. Turn it on (M)';
};
const toggleSound = () => { soundOn = !soundOn; store.set(SOUND_KEY, soundOn ? 'on' : 'off'); showSound(); tone([{ f: 523, len: 110 }]); };

/* ---------- moves ---------- */
const load = (s) => {
  clearTiles();
  s.cells.forEach((c) => makeTile(c.value, c.row, c.column));
  g.score = s.score; g.moves = s.moveCount; g.won = !!s.hasWon; g.keep = !!s.keepsGrowing; g.over = false;
  hideOverlay();
};
const fresh = () => { load({ cells: [], score: 0, moveCount: 0 }); g.prev = null; seed(); seed(); status(0); };
const DIRS = { left: [0, -1], right: [0, 1], up: [-1, 0], down: [1, 0] };
const nudge = (dir) => {
  const [dr, dc] = DIRS[dir], d = Math.max(4, board.offsetWidth * 0.012);
  anim(board, [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(' + dc * d + 'px,' + dr * d + 'px,0)', offset: .4 }, { transform: 'translate3d(0,0,0)' }], { duration: 130, easing: EASE });
};
const move = (dir) => {
  if (g.over || !overlay.hidden) return;
  const [dr, dc] = DIRS[dir], before = snapshot(), m = grid();
  const gone = [], grown = [];
  let moved = false, gain = 0;
  for (let i = 0; i < N; i++) {
    let fill = 0, last = null;
    for (let k = 0; k < N; k++) {
      const p = (dr + dc) > 0 ? N - 1 - k : k;
      const r = dc ? i : p, c = dc ? p : i;
      const t = m[r][c]; if (!t) continue;
      if (last && last.value === t.value && !last.merged) {
        t.row = last.row; t.col = last.col; t.gone = true; gone.push(t);
        last.merged = true; last.value *= 2; grown.push(last); gain += last.value; moved = true;
        continue;
      }
      const tr = dc ? i : ((dr + dc) > 0 ? N - 1 - fill : fill), tc = dc ? ((dr + dc) > 0 ? N - 1 - fill : fill) : i;
      if (t.row !== tr || t.col !== tc) moved = true;
      t.row = tr; t.col = tc; last = t; fill++;
    }
  }
  if (!moved) { nudge(dir); return; }
  g.prev = before; g.score += gain; g.moves++;
  g.tiles = g.tiles.filter((t) => !t.gone);
  g.tiles.forEach((t) => { t.merged = false; place(t); });
  gone.forEach((t) => { t.el.classList.add('gone'); place(t); setTimeout(() => t.el.remove(), 130); });
  grown.forEach((t) => setTimeout(() => {
    if (!t.el.isConnected) return;
    paint(t);
    anim(t.face, [{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: .45 }, { transform: 'scale(1)' }], { duration: 190, easing: EASE });
  }, 95));
  seed(); status(gain); judge(); save();
  if (g.over) tone([{ f: 294, len: 140 }, { f: 220, at: 130, len: 220 }]);
  else if (!overlay.hidden) tone([{ f: 523, len: 120 }, { f: 659, at: 110, len: 120 }, { f: 784, at: 220, len: 240 }]);
  else if (grown.length) tone([{ f: freqs[Math.min(stepOf(Math.max(...grown.map((t) => t.value))) - 1, 11)], len: 130 }]);
  else tone([{ f: 180, len: 45, type: 'triangle' }]);
};
const undo = () => {
  if (!g.prev) return;
  load(g.prev); g.prev = null; status(0); save();
  g.tiles.forEach((t) => anim(t.face, [{ opacity: .4, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 140, easing: EASE }));
  tone([{ f: 330, len: 70 }, { f: 262, at: 60, len: 90 }]);
};
const newGame = () => { fresh(); save(); tone([{ f: 392, len: 80 }, { f: 523, at: 70, len: 110 }]); };

/* ---------- input ---------- */
const keyDir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
window.addEventListener('keydown', (e) => {
  if (!root.isConnected) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.metaKey || e.ctrlKey) { if (k === 'z' && !e.altKey && !e.shiftKey) { e.preventDefault(); undo(); } return; }
  if (e.altKey) return;
  if (keyDir[k]) { e.preventDefault(); move(keyDir[k]); }
  else if (k === 'z' || k === 'Backspace') { e.preventDefault(); undo(); }
  else if (k === 'n') { e.preventDefault(); newGame(); }
  else if (k === 'm' && !e.repeat) { e.preventDefault(); toggleSound(); }
  else if ((k === 'Enter' || k === ' ') && e.target instanceof Element && e.target.closest('button')) return;
}, true);
scene.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.do;
  if (a === 'new') newGame(); else if (a === 'undo') undo(); else if (a === 'sound') toggleSound();
  else if (a === 'continue') { g.keep = true; hideOverlay(); save(); }
  b.blur(); focusBoard();
});
let sw = null;
board.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) sw = { x: e.clientX, y: e.clientY }; });
window.addEventListener('pointerup', (e) => {
  if (!sw) return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
});
window.addEventListener('pointercancel', () => { sw = null; });

/* ---------- sync across tabs ---------- */
const valid = (s) => s && Array.isArray(s.cells) && s.cells.length > 0 && s.cells.length <= N * N &&
  s.cells.every((c) => c && Number.isInteger(c.value) && c.value >= 2 && Number.isInteger(c.row) && Number.isInteger(c.column) && c.row >= 0 && c.row < N && c.column >= 0 && c.column < N) &&
  new Set(s.cells.map((c) => c.row * N + c.column)).size === s.cells.length;
const clean = (s) => ({ cells: s.cells.map((c) => ({ value: c.value, row: c.row, column: c.column })), score: Math.max(0, Number(s.score) || 0), moveCount: Math.max(0, Number(s.moves ?? s.moveCount) || 0), hasWon: !!s.hasWon, keepsGrowing: !!s.keepsGrowing });
const raiseBest = (v) => { const b = Math.floor(Number(v)) || 0; if (b > g.best) { g.best = b; setText(bestEl, String(b)); } };
const adopt = (text) => {
  if (!root.isConnected || typeof text !== 'string' || !text || text === lastSaved) return false;
  try {
    const s = JSON.parse(text); if (!valid(s)) return false;
    raiseBest(s.bestScore);
    const at = Number(s.savedAt) || 1;
    if (at < g.savedAt || (at === g.savedAt && text <= lastSaved)) return false;
    lastSaved = text; g.savedAt = at;
    load(clean(s)); g.prev = valid(s.previous) ? clean(s.previous) : null;
    status(0); judge(); return true;
  } catch (e) { return false; }
};
const resync = () => { showSound(); raiseBest(store.get(BEST_KEY)); adopt(store.get(GAME_KEY)); };
window.addEventListener('storage', (e) => { if (!e.key || [GAME_KEY, BEST_KEY, SOUND_KEY].includes(e.key)) resync(); });
window.addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); else { resync(); focusBoard(); } });
window.addEventListener('focus', () => { resync(); focusBoard(); });
window.addEventListener('pageshow', () => { resync(); focusBoard(); });

/* ---------- focus ---------- */
function focusBoard() {
  if (!root.isConnected) return;
  try { window.focus(); } catch (e) {}
  const a = document.activeElement;
  if (a && a !== document.body && a !== board && a.closest && a.closest('input,textarea,select')) return;
  try { board.focus({ preventScroll: true }); } catch (e) {}
}

/* ---------- start ---------- */
showSound();
g.best = Math.floor(Number(store.get(BEST_KEY))) || 0;
const saved = store.get(GAME_KEY);
let restored = false;
try { const s = saved && JSON.parse(saved); if (valid(s)) { raiseBest(s.bestScore); load(clean(s)); g.prev = valid(s.previous) ? clean(s.previous) : null; g.savedAt = Number(s.savedAt) || 1; lastSaved = saved; status(0); judge(); restored = true; } } catch (e) {}
if (!restored) { fresh(); writeNow(1); }
focusBoard();
requestAnimationFrame(focusBoard);
[50, 200, 600, 1500].forEach((ms) => setTimeout(focusBoard, ms));
document.addEventListener('pointerenter', focusBoard);
window.addEventListener('pointermove', () => { if (document.activeElement !== board && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('button'))) focusBoard(); }, { passive: true });
}


})();
