(() => { const scene = document.querySelector('.scene');
(() => {
const T = THREE;
const root = scene.querySelector('.dl-root');
const $ = s => root.querySelector(s);
const ref = n => root.querySelector('[data-ref="' + n + '"]');
const canvas = $('.dl-canvas');
const mapCv = $('.dl-map');
const mapCtx = mapCv.getContext('2d');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'dustline.save.v1';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const fmtTime = t => { if (!isFinite(t)) return '--:--.--'; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
const money = n => '$' + Math.round(n).toLocaleString('en-US');
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v); }
function fbm(x, y, o = 4) { let a = 0, f = 1, w = 0.5, n = 0; for (let i = 0; i < o; i++) { a += vnoise(x * f, y * f) * w; n += w; f *= 2.03; w *= 0.5; } return a / n; }

/* ---------------- data ---------------- */
const CARS = [
  { id: 'kestrel', name: 'Kestrel GT', cls: 'D', price: 0, top: 70, acc: 9, grip: 1.0, nos: 1.0, desc: 'A light, honest front-engine coupe. Forgiving in the corners, happy to drift.', body: { len: 4.4, wid: 1.9, hb: 0.86, h: 1.28, cab: -0.25, cabLen: 1.9, spoiler: 0, nose: 1.2 }, paints: ['#e8682a', '#1f6feb', '#eeeeee', '#1d1d1f', '#c8102e', '#f5c518'] },
  { id: 'marauder', name: 'Marauder R', cls: 'C', price: 16000, top: 77, acc: 10.5, grip: 1.04, nos: 1.1, desc: 'Muscle with a rear wing. Big push off the line, a little heavy when you turn in.', body: { len: 4.7, wid: 2.0, hb: 0.9, h: 1.3, cab: -0.45, cabLen: 1.8, spoiler: 1, nose: 1.4 }, paints: ['#2b2b2e', '#d7263d', '#f4f4f4', '#1aa260', '#ff8c00', '#3a5bd9'] },
  { id: 'solstice', name: 'Solstice V12', cls: 'B', price: 40000, top: 84, acc: 11.8, grip: 1.08, nos: 1.15, desc: 'Long bonnet, twelve cylinders, a grand tourer that forgot to be polite.', body: { len: 4.75, wid: 2.0, hb: 0.82, h: 1.2, cab: -0.6, cabLen: 1.7, spoiler: 0, nose: 1.7 }, paints: ['#b5121b', '#0f3d3e', '#e7e2d6', '#111111', '#c9a227', '#6c2bd9'] },
  { id: 'halcyon', name: 'Halcyon S', cls: 'A', price: 78000, top: 91, acc: 13, grip: 1.14, nos: 1.22, desc: 'Mid-engine wedge built for corners. Sharp, flat and very quick to change direction.', body: { len: 4.55, wid: 2.05, hb: 0.74, h: 1.1, cab: 0.15, cabLen: 1.7, spoiler: 1, nose: 1.0 }, paints: ['#ffcf00', '#ff3b30', '#f2f2f2', '#0a84ff', '#30d158', '#1c1c1e'] },
  { id: 'spectre', name: 'Ion Spectre', cls: 'S', price: 140000, top: 99, acc: 14.5, grip: 1.18, nos: 1.32, desc: 'Electric hypercar. No gears to wait for, just a silent shove that never stops.', body: { len: 4.8, wid: 2.1, hb: 0.7, h: 1.05, cab: 0.2, cabLen: 1.8, spoiler: 2, nose: 1.1 }, paints: ['#e9f1f7', '#00c2a8', '#7b61ff', '#111827', '#ff2d55', '#ff9f0a'] }
];
const CAR = Object.fromEntries(CARS.map(c => [c.id, c]));
const THEMES = {
  canyon: { name: 'Red Mesa Canyon', short: 'Red Mesa', sky: [0x2a66cf, 0xc4d9ee, 0x9a6b4a], sun: [0.55, 0.42, -0.72], sunCol: 0xfff0d2, sunI: 3.3, hemi: [0xbfd8ff, 0x8a5a3a, 0.95], fog: [0xd3d6da, 320, 1900], cloud: 0.75, road: '#4a4440', yOff: 0, exposure: 1.0, hw: 10, wall: 14.6, amp: 16, bloom: [0.28, 0.5, 1.05] },
  coast: { name: 'Saltwind Coast', short: 'Saltwind', sky: [0x35589f, 0xffbf86, 0x6b6a70], sun: [-0.6, 0.17, -0.78], sunCol: 0xffbe82, sunI: 3.0, hemi: [0xffd9b8, 0x4a6040, 0.9], fog: [0xf0bd96, 260, 1700], cloud: 0.6, road: '#3b3c40', yOff: 12, exposure: 1.05, hw: 10, wall: 14.6, amp: 16, bloom: [0.42, 0.6, 0.98] },
  jungle: { name: 'Emerald Canopy', short: 'Jungle', sky: [0x4f8fc0, 0xe4edc8, 0x2c3b22], sun: [0.42, 0.66, -0.38], sunCol: 0xfff1c4, sunI: 3.4, hemi: [0xcfe8c0, 0x2a3a18, 0.8], fog: [0xb4cba6, 40, 560], cloud: 0.55, road: '#47463f', yOff: 10, exposure: 0.95, hw: 7.6, wall: 10.4, amp: 15, bloom: [0.4, 0.6, 1.0], dense: true },
  night: { name: 'Neon Harbor', short: 'Harbor', sky: [0x05060f, 0x1c1a3a, 0x05050a], sun: [0.3, 0.55, 0.5], sunCol: 0x8fa8ff, sunI: 0.6, hemi: [0x4a4f8a, 0x120d1a, 0.6], fog: [0x15142b, 120, 1200], cloud: 0.25, road: '#26262b', yOff: 0, exposure: 1.15, night: true, wet: 0.5, hw: 10, wall: 14.6, amp: 6, bloom: [0.85, 0.65, 0.8] },
  tokyo: { name: 'Tokyo Backstreets', short: 'Tokyo', sky: [0x080819, 0x3a1d52, 0x06050b], sun: [-0.3, 0.62, 0.4], sunCol: 0xa9b8ff, sunI: 0.45, hemi: [0x7a64b0, 0x1c1226, 0.6], fog: [0x231733, 50, 760], cloud: 0.55, road: '#1d1e23', yOff: 0, exposure: 1.05, night: true, wet: 1, rain: true, hw: 8, wall: 9.9, amp: 4, bloom: [0.5, 0.6, 0.95], dense: true }
};
const TRACKS = ['canyon', 'coast', 'jungle', 'night', 'tokyo'];
const TYPE_INFO = {
  race: { label: 'Race', text: 'Finish ahead of the pack. First place earns three stars, second two, third one.' },
  time: { label: 'Time attack', text: 'Just you and the clock. Beat the target lap time; faster earns more stars.' },
  takedown: { label: 'Takedown', text: 'Shove rivals into walls or ram them from behind before time runs out. Each takedown also fills your nitro.' },
  duel: { label: 'Duel', text: 'One fast rival, head to head. Win for three stars; lose by under two seconds for one.' }
};
const CHAPTERS = [
  { id: 'c1', name: 'Red Mesa', theme: 'canyon', need: 0, ai: 59, desc: 'Sun-baked switchbacks between canyon walls. Learn to drift, hit the ramps and keep the nitro flowing.', events: [
    { type: 'race', name: 'Dust Devil Sprint', laps: 2, ai: 5, seed: 11 },
    { type: 'time', name: 'Mesa Clock', laps: 1, seed: 12 },
    { type: 'race', name: 'Rattlesnake Run', laps: 3, ai: 5, seed: 13 },
    { type: 'takedown', name: 'Canyon Brawl', time: 90, ai: 7, seed: 11 },
    { type: 'duel', name: 'High Noon', laps: 2, seed: 14 },
    { type: 'race', name: 'Red Mesa Grand Prix', laps: 3, ai: 7, seed: 15 }]},
  { id: 'c2', name: 'Saltwind', theme: 'coast', need: 10, ai: 66, desc: 'Cliff roads above the sea at sunset. Faster sweepers, longer jumps, tougher rivals.', events: [
    { type: 'race', name: 'Golden Hour', laps: 2, ai: 5, seed: 21 },
    { type: 'takedown', name: 'Harbour Wreckers', time: 90, ai: 8, seed: 22 },
    { type: 'time', name: 'Lighthouse Lap', laps: 1, seed: 23 },
    { type: 'race', name: 'Seawall Shuffle', laps: 3, ai: 6, seed: 24 },
    { type: 'duel', name: 'Tide Turner', laps: 2, seed: 25 },
    { type: 'race', name: 'Saltwind Classic', laps: 3, ai: 7, seed: 26 }]},
  { id: 'c4', name: 'Emerald Canopy', theme: 'jungle', need: 20, ai: 70, desc: 'A narrow old road under a wall of trees. Mist, ruins, hanging vines and almost no room to pass.', events: [
    { type: 'race', name: 'Green Tunnel', laps: 2, ai: 5, seed: 41 },
    { type: 'time', name: 'Canopy Clock', laps: 1, seed: 42 },
    { type: 'takedown', name: 'Vine Snapper', time: 95, ai: 7, seed: 43 },
    { type: 'race', name: 'Ruins Run', laps: 3, ai: 6, seed: 44 },
    { type: 'duel', name: 'Jaguar Trail', laps: 2, seed: 45 },
    { type: 'race', name: 'Emerald Cup', laps: 3, ai: 7, seed: 46 }]},
  { id: 'c3', name: 'Neon Harbor', theme: 'night', need: 32, ai: 76, desc: 'Docks, cranes and container stacks lit in pink and blue. Wide, wet and very fast.', events: [
    { type: 'race', name: 'Afterglow', laps: 2, ai: 6, seed: 31 },
    { type: 'time', name: 'Midnight Split', laps: 1, seed: 32 },
    { type: 'takedown', name: 'Neon Riot', time: 100, ai: 9, seed: 33 },
    { type: 'race', name: 'Glasshouse Loop', laps: 3, ai: 7, seed: 34 },
    { type: 'duel', name: 'Last Light', laps: 3, seed: 35 },
    { type: 'race', name: 'Harbor Lights', laps: 4, ai: 7, seed: 36 }]},
  { id: 'c5', name: 'Tokyo', theme: 'tokyo', need: 46, ai: 81, desc: 'Rain on packed backstreets: neon signs, lanterns and shopfronts a metre from your mirrors. The fastest grid in the series.', events: [
    { type: 'race', name: 'Lantern Alley', laps: 2, ai: 6, seed: 51 },
    { type: 'time', name: 'Last Train', laps: 1, seed: 52 },
    { type: 'takedown', name: 'Rush Hour', time: 100, ai: 9, seed: 53 },
    { type: 'race', name: 'Neon Rain', laps: 3, ai: 7, seed: 54 },
    { type: 'duel', name: 'Midnight Touge', laps: 3, seed: 55 },
    { type: 'race', name: 'Dustline Finale', laps: 4, ai: 7, seed: 56 }]}
];
CHAPTERS.forEach((ch, ci) => ch.events.forEach((e, i) => { e.id = ch.id + 'e' + (i + 1); e.ch = ci; e.idx = i; e.theme = ch.theme; }));
const MAX_STARS = CHAPTERS.reduce((a, c) => a + c.events.length * 3, 0);
/* ---------------- save ---------------- */
const defaultSave = () => ({ v: 1, cash: 5000, car: 'kestrel', owned: { kestrel: { eng: 0, grip: 0, nos: 0, paint: 0 } }, results: {}, settings: { sound: true, autoAccel: true, quality: 'high', camera: 'chase', quickTrack: 'tokyo' } });
function loadSave() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { const d = defaultSave(); return Object.assign(d, s, { settings: Object.assign(d.settings, s.settings || {}) }); } } catch (e) {} return defaultSave(); }
let save = loadSave();
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
const totalStars = () => Object.values(save.results).reduce((a, r) => a + (r.stars || 0), 0);
function carSpec(id) {
  const c = CAR[id], o = save.owned[id] || { eng: 0, grip: 0, nos: 0 };
  return { top: c.top * (1 + 0.024 * o.eng), acc: c.acc * (1 + 0.035 * o.eng), grip: c.grip * (1 + 0.022 * o.grip), nosCap: c.nos * (1 + 0.06 * o.nos) };
}
const prOf = sp => Math.round(sp.top * 3.6 * 1.6 + sp.acc * 12 + sp.grip * 120 + sp.nosCap * 60);
const upCost = (id, lvl) => Math.round((1200 + CAR[id].price * 0.06) * (lvl + 1) / 100) * 100;

/* ---------------- renderer ---------------- */
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const camera = new T.PerspectiveCamera(62, 1, 0.3, 5000);
const pmrem = new T.PMREMGenerator(renderer);
const maxAniso = renderer.capabilities.getMaxAnisotropy();
let composer = null, renderPass = null, bloomPass = null, usePost = false;
try {
  if (T.EffectComposer && T.UnrealBloomPass && T.OutputPass && renderer.capabilities.isWebGL2) {
    const rt = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, samples: 4 });
    composer = new T.EffectComposer(renderer, rt);
    renderPass = new T.RenderPass(new T.Scene(), camera); composer.addPass(renderPass);
    bloomPass = new T.UnrealBloomPass(new T.Vector2(256, 256), 0.5, 0.5, 1.0); composer.addPass(bloomPass);
    composer.addPass(new T.OutputPass());
  }
} catch (e) { composer = null; }
function setBloom(b) { if (bloomPass && b) { bloomPass.strength = b[0]; bloomPass.radius = b[1]; bloomPass.threshold = b[2]; } }
function draw(sc) {
  if (composer && usePost) { try { renderPass.scene = sc; renderPass.camera = camera; composer.render(); return; } catch (e) { usePost = false; composer = null; } }
  renderer.render(sc, camera);
}
function applyQuality() {
  const q = save.settings.quality;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q === 'high' ? 2 : q === 'medium' ? 1.25 : 0.85));
  renderer.shadowMap.enabled = q !== 'low';
  usePost = !!composer && q !== 'low';
  if (world) { world.sunLight.castShadow = q !== 'low'; world.sc.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); }); }
  resize();
}
function resize() {
  const w = root.clientWidth || 300, h = root.clientHeight || 200;
  renderer.setSize(w, h, false);
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
  camera.aspect = w / h; camera.updateProjectionMatrix();
  root.classList.toggle('dl-touch-on', touchMode);
}
let touchMode = matchMedia('(pointer: coarse)').matches;
new ResizeObserver(resize).observe(root);
const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark' || (!document.documentElement.hasAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);

/* ---------------- textures ---------------- */
function cvTex(w, h, draw, repeat = true, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = maxAniso;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; }
  return t;
}
function speckle(g, w, h, base, amt, n, seed = 1) { const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = r(); g.fillStyle = v > 0.5 ? `rgba(255,255,255,${amt * r()})` : `rgba(0,0,0,${amt * 1.4 * r()})`; const s = 1 + r() * 2.2; g.fillRect(r() * w, r() * h, s, s); } }
function blotches(g, w, h, n, col, rmin, rmax, seed) { const r = rng(seed); for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, rad = rmin + r() * (rmax - rmin); const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.save(); g.translate(ox, oy); g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.restore(); } } }
function roadTex(base, themeId) {
  const night = themeId === 'night' || themeId === 'tokyo', jungle = themeId === 'jungle';
  return cvTex(512, 1024, (g, w, h) => {
    speckle(g, w, h, base, 0.2, 30000, 3);
    const r = rng(9);
    blotches(g, w, h, 26, 'rgba(0,0,0,.16)', 30, 130, 17);
    blotches(g, w, h, 14, 'rgba(255,255,255,.05)', 40, 120, 18);
    // tyre wear lanes
    for (const u of [0.2, 0.33, 0.67, 0.8]) { const gr = g.createLinearGradient(u * w - 26, 0, u * w + 26, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(u * w - 26, 0, 52, h); }
    // cracks and patches
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.3;
    for (let i = 0; i < (jungle ? 22 : 9); i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 46; y += r() * 40; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.1})`; g.fillRect(r() * w * 0.8, r() * h, 60 + r() * 90, 80 + r() * 160); }
    const white = night ? '#f1f1f1' : jungle ? '#b9b6a4' : '#ece8de';
    g.globalAlpha = jungle ? 0.5 : 0.94;
    g.fillStyle = white; g.fillRect(0.03 * w, 0, 10, h); g.fillRect(0.97 * w - 10, 0, 10, h);
    if (themeId === 'tokyo') { g.fillStyle = '#f1f1f1'; g.fillRect(0.5 * w - 5, 0, 10, h * 0.5); g.fillStyle = '#e8a824'; g.fillRect(0.03 * w + 16, 0, 6, h); g.fillRect(0.97 * w - 22, 0, 6, h); }
    else if (jungle) { g.fillStyle = '#c9b25a'; g.fillRect(0.5 * w - 5, 0, 10, h * 0.62); }
    else { g.fillStyle = '#f2c230'; g.fillRect(0.5 * w - 11, 0, 8, h); g.fillRect(0.5 * w + 3, 0, 8, h); g.fillStyle = white; [0.265, 0.735].forEach(u => { g.fillRect(u * w - 4, 0, 8, h * 0.45); }); }
    g.globalAlpha = 1;
    // wear over the paint
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.25})`; g.fillRect(r() * w, r() * h, 2 + r() * 5, 1 + r() * 2); }
    if (jungle) { // moss and dirt creeping in from the edges, leaf litter, dappled light
      for (const [x0, x1] of [[0, 0.16], [1, 0.84]]) { const gr = g.createLinearGradient(x0 * w, 0, x1 * w, 0); gr.addColorStop(0, 'rgba(52,70,30,.85)'); gr.addColorStop(0.5, 'rgba(70,60,36,.4)'); gr.addColorStop(1, 'rgba(60,60,30,0)'); g.fillStyle = gr; g.fillRect(Math.min(x0, x1) * w, 0, Math.abs(x1 - x0) * w, h); }
      for (let i = 0; i < 500; i++) { g.fillStyle = ['#6a5a2a', '#7b6a2e', '#4e5a26', '#8a5a2a'][i % 4]; g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(0, 0, 2 + r() * 3, 1 + r() * 1.5, 0, 0, 7); g.fill(); g.restore(); }
      blotches(g, w, h, 30, 'rgba(0,0,0,.3)', 40, 120, 31); blotches(g, w, h, 18, 'rgba(255,240,170,.13)', 30, 90, 32);
    }
  });
}
function roughTex(wet) { // G channel = roughness: puddles are dark
  return cvTex(512, 512, (g, w, h) => { const b = Math.round(255 * (0.78 - wet * 0.36)); g.fillStyle = `rgb(${b},${b},${b})`; g.fillRect(0, 0, w, h); speckle2(g, w, h, 0.25, 9000, 12); blotches(g, w, h, 16 + wet * 18, `rgba(16,16,16,${0.5 + wet * 0.45})`, 30, 110, 44); }, true, false);
}
function speckle2(g, w, h, amt, n, seed) { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${amt * r()})` : `rgba(0,0,0,${amt * r()})`; const s = 1 + r() * 2; g.fillRect(r() * w, r() * h, s, s); } }
function glyph(g, x, y, s, r) { // a made-up sign character on a 4x4 grid
  g.lineWidth = Math.max(2, s * 0.11); g.lineCap = 'square'; const n = 4 + Math.floor(r() * 4), u = s / 4;
  for (let i = 0; i < n; i++) { const k = r(), a = Math.floor(r() * 4), b = Math.floor(r() * 4), l = 1 + Math.floor(r() * 3); g.beginPath();
    if (k < 0.4) { g.moveTo(x + u * 0.5, y + u * (a + 0.5)); g.lineTo(x + u * (0.5 + Math.min(3, l + 1)), y + u * (a + 0.5)); }
    else if (k < 0.75) { g.moveTo(x + u * (a + 0.5), y + u * 0.5); g.lineTo(x + u * (a + 0.5), y + u * (0.5 + Math.min(3, l + 1))); }
    else if (k < 0.9) { g.moveTo(x + u * (a * 0.6 + 0.5), y + u * (b * 0.5 + 0.5)); g.lineTo(x + u * (a * 0.6 + 1.6), y + u * (b * 0.5 + 1.9)); }
    else { g.rect(x + u * (0.6 + a * 0.4), y + u * (0.6 + b * 0.4), u * 1.5, u * 1.3); }
    g.stroke(); }
}
function facadeTex(seed, style) { // tileable 8x8 windows; returns [colour, emissive]
  const draw = em => (g, w, h) => { const r = rng(seed);
    const walls = { tokyo: ['#3a3b44', '#4a4440', '#2e3138', '#51505a'], harbor: ['#24262e', '#2b2a30', '#1f2128', '#33343c'], villa: ['#f1ebe0', '#efe6d6', '#e9e1d2', '#f4efe6'] }[style];
    g.fillStyle = em ? '#000' : walls[seed % walls.length]; g.fillRect(0, 0, w, h);
    const cw = w / 8, ch = h / 8;
    for (let j = 0; j < 8; j++) { if (!em) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, j * ch + ch - 5, w, 5); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, j * ch, w, 3); }
      for (let i = 0; i < 8; i++) { const lit = r(), warm = r(), x = i * cw + cw * 0.14, y = j * ch + ch * 0.2, ww = cw * 0.72, hh = ch * 0.56;
        const on = lit > (style === 'villa' ? 0.75 : 0.5);
        if (em) { if (on) { g.fillStyle = warm > 0.6 ? '#ffd9a0' : warm > 0.25 ? '#cfe6ff' : '#ffb7e0'; g.globalAlpha = 0.45 + r() * 0.55; g.fillRect(x, y, ww, hh); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.55)'; if (r() > 0.5) g.fillRect(x, y, ww, hh * r() * 0.7); g.fillRect(x + ww * 0.48, y, 2, hh); } }
        else { g.fillStyle = on ? (warm > 0.6 ? '#d9b072' : '#9fb7cc') : (style === 'villa' ? '#56636e' : '#14161c'); g.fillRect(x, y, ww, hh); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + ww * 0.48, y, 2, hh); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y + hh, ww, 3); if (style !== 'villa' && r() > 0.72) { g.fillStyle = '#9a9ca0'; g.fillRect(x + ww * 0.1, y + hh + 5, ww * 0.5, ch * 0.13); } } } }
    if (!em) { speckle2(g, w, h, 0.07, 5000, seed + 3); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.12)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } };
  return [cvTex(512, 512, draw(false)), cvTex(512, 512, draw(true))];
}
const NEON = ['#ff2d95', '#38e0ff', '#ffd23a', '#7cff6b', '#ff6a2a', '#b98cff', '#ff4040', '#ffffff'];
const WORDS = ['RAMEN', 'BAR', 'HOTEL', '24H', 'SUSHI', 'KARAOKE', 'ARCADE', 'TAXI', 'CAFE', 'IZAKAYA', 'PARKING', 'OPEN', 'CLUB', 'NOODLE', 'TEA', 'DUSTLINE'];
function signAtlas() { // top half: 8 vertical signs 128x512; bottom half: 4x4 horizontal 256x128
  return cvTex(1024, 1024, (g, w, h) => { const r = rng(77); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const panel = (x, y, pw, ph, col, vertical, k) => { const dark = r() > 0.45;
      g.fillStyle = dark ? '#0d0d14' : col; g.fillRect(x + 4, y + 4, pw - 8, ph - 8);
      g.strokeStyle = dark ? col : '#fff'; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, pw - 18, ph - 18);
      g.strokeStyle = g.fillStyle = dark ? col : (r() > 0.5 ? '#fff' : '#12121a');
      if (vertical) { if (k % 3 === 2) { const word = WORDS[Math.floor(r() * WORDS.length)]; g.font = '800 76px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = Math.min(5, word.length), st = (ph - 60) / n; for (let i = 0; i < n; i++) g.fillText(word[i], x + pw / 2, y + 34 + st * (i + 0.5)); } else for (let i = 0; i < 4; i++) glyph(g, x + 26, y + 34 + i * 114, 78, r); }
      else { if (k % 2) { g.font = 'italic 800 ' + (58 + Math.floor(r() * 14)) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(WORDS[(k * 5 + 3) % WORDS.length], x + pw / 2, y + ph / 2 + 4, pw - 40); } else for (let i = 0; i < 3; i++) glyph(g, x + 24 + i * 72, y + 30, 66, r); } };
    for (let i = 0; i < 8; i++) panel(i * 128, 0, 128, 512, NEON[i % NEON.length], true, i);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) panel(i * 256, 512 + j * 128, 256, 128, NEON[(i + j * 3) % NEON.length], false, i + j * 4);
  }, false);
}
function shopTex() { return cvTex(1024, 128, (g, w, h) => { const r = rng(5); g.fillStyle = '#0a0a0e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) { const x = i * 128, col = NEON[Math.floor(r() * 6)], warm = ['#ffd9a0', '#fff1d0', '#cfe9ff', '#ffc27a'][i % 4];
    const gr = g.createLinearGradient(0, 30, 0, h); gr.addColorStop(0, warm); gr.addColorStop(1, '#8a6a40'); g.fillStyle = gr; g.fillRect(x + 8, 34, 112, 88);
    g.fillStyle = 'rgba(0,0,0,.6)'; for (let k = 0; k < 4; k++) g.fillRect(x + 8 + k * 30 + r() * 8, 60 + r() * 20, 10 + r() * 12, 62); g.fillRect(x + 62, 34, 3, 88);
    g.fillStyle = col; g.fillRect(x + 4, 4, 120, 26); g.strokeStyle = g.fillStyle = '#12121a'; if (i % 2) { g.font = '800 20px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(WORDS[(i * 3) % WORDS.length], x + 64, 18); } else for (let k = 0; k < 4; k++) glyph(g, x + 18 + k * 24, 7, 20, r); } }); }
const tex = {};
function makeTextures() {
  tex.dirt = cvTex(256, 256, (g, w, h) => speckle(g, w, h, '#8f7a63', 0.25, 9000, 4));
  tex.detail = cvTex(256, 256, (g, w, h) => { speckle(g, w, h, '#c8c8c8', 0.07, 9000, 5); blotches(g, w, h, 10, 'rgba(0,0,0,.1)', 20, 70, 6); });
  tex.bump = cvTex(256, 256, (g, w, h) => speckle(g, w, h, '#808080', 0.5, 14000, 15), true, false);
  tex.kerb = cvTex(64, 128, (g, w, h) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d0202a'; g.fillRect(0, 0, w, h / 2); speckle2(g, w, h, 0.15, 800, 2); });
  tex.paving = cvTex(128, 128, (g, w, h) => { speckle(g, w, h, '#6f7078', 0.12, 3000, 21); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
  tex.stone = cvTex(256, 128, (g, w, h) => { speckle(g, w, h, '#7b7c70', 0.2, 6000, 22); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(0, j * 32); g.lineTo(w, j * 32); g.stroke(); for (let i = 0; i < 5; i++) { const x = i * 56 + (j % 2) * 28; g.beginPath(); g.moveTo(x, j * 32); g.lineTo(x, j * 32 + 32); g.stroke(); } } blotches(g, w, h, 22, 'rgba(60,90,30,.55)', 12, 44, 23); });
  tex.chevron = cvTex(256, 256, (g, w, h) => { g.fillStyle = '#d8342c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc21a'; for (let i = -1; i < 3; i++) { g.beginPath(); const y = i * 110 + 40; g.moveTo(30, y + 80); g.lineTo(w / 2, y); g.lineTo(w - 30, y + 80); g.lineTo(w - 30, y + 120); g.lineTo(w / 2, y + 40); g.lineTo(30, y + 120); g.fill(); } g.fillStyle = '#222'; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); });
  tex.rail = cvTex(64, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e3e6ea'); gr.addColorStop(0.22, '#8c939b'); gr.addColorStop(0.5, '#d5d9de'); gr.addColorStop(0.78, '#7d848c'); gr.addColorStop(1, '#c9ced4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, h * 0.48, w, 3); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(30, 0, 2, h); });
  tex.pipe = cvTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#e9eaee'; g.fillRect(0, 4, w, 9); g.fillRect(0, 30, w, 7); g.fillRect(28, 4, 7, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 11, w, 2); g.fillRect(0, 35, w, 2); });
  tex.jersey = cvTex(128, 64, (g, w, h) => { speckle(g, w, h, '#a9a9a4', 0.14, 2500, 24); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, 3, h); g.fillStyle = '#e04a2a'; g.fillRect(0, 8, w, 12); g.fillStyle = '#f1f1f1'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 8, 16, 12); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 12, w, 12); });
  tex.banner = cvTex(1024, 128, (g, w, h) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; g.fillRect(i * 32, j * 32, 32, 32); } g.fillStyle = '#d97757'; g.fillRect(300, 0, 424, h); g.fillStyle = '#fff'; g.font = 'italic 800 84px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DUSTLINE', 512, 68); }, false);
  tex.ads = cvTex(1024, 64, (g, w, h) => { const cols = ['#d97757', '#1f6feb', '#f4f4f4', '#18181c', '#f5c518', '#1aa260']; const words = ['DUSTLINE', 'KESTREL', 'NITRO+', 'HALCYON', 'ION', 'MARAUDER', 'SOLSTICE', 'APEX']; for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % 6]; g.fillRect(i * 128, 0, 128, h); g.fillStyle = i % 6 === 2 || i % 6 === 4 ? '#111' : '#fff'; g.font = 'italic 800 24px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words[i], i * 128 + 64, 34, 116); } });
  tex.glow = cvTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
  tex.smoke = cvTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
  tex.shaft = cvTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const g2 = g.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(0,0,0,.9)'); g2.addColorStop(0.85, 'rgba(0,0,0,.25)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = g2; g.fillRect(0, 0, w, h); }, false);
  tex.streak = cvTex(256, 512, (g, w, h) => { const r = rng(7); g.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const y = r() * h, x = r() * w, l = 60 + r() * 220; const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${0.25 + r() * 0.55})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, 1 + r() * 1.2, l); } });
  tex.leaf = cvTex(64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2f6a26'); gr.addColorStop(0.5, '#58a53c'); gr.addColorStop(1, '#2a5c22'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0); g.quadraticCurveTo(w + 6, h * 0.35, w / 2, h); g.quadraticCurveTo(-6, h * 0.35, w / 2, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); for (let y = 16; y < h; y += 18) { g.moveTo(w / 2, y); g.lineTo(4, y - 14); g.moveTo(w / 2, y); g.lineTo(w - 4, y - 14); } g.stroke(); }, false);
  tex.vine = cvTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 9; i++) { const x = 8 + r() * (w - 16), len = h * (0.4 + r() * 0.6); g.strokeStyle = '#3c4a22'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, len * 0.3, x - 8, len * 0.6, x + (r() - 0.5) * 10, len); g.stroke(); for (let y = 10; y < len; y += 12) { g.fillStyle = r() > 0.5 ? '#4f8a34' : '#3a6e2a'; g.beginPath(); g.ellipse(x + (r() - 0.5) * 12, y, 5, 3, r() * 3, 0, 7); g.fill(); } } }, false);
  tex.bark = cvTex(64, 256, (g, w, h) => { speckle(g, w, h, '#5c4a38', 0.25, 2500, 26); g.strokeStyle = 'rgba(0,0,0,.35)'; const r = rng(4); for (let i = 0; i < 14; i++) { g.lineWidth = 1 + r() * 2; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 8, h); g.stroke(); } blotches(g, w, h, 8, 'rgba(70,110,40,.5)', 10, 30, 27); });
  tex.container = cvTex(128, 64, (g, w, h) => { g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.1)'; g.fillRect(i * 8, 0, 4, h); } g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); speckle2(g, w, h, 0.1, 900, 8); });
  tex.crossing = cvTex(256, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(240,240,240,.92)'; for (let i = 0; i < 11; i++) g.fillRect(8 + i * 22.5, 4, 12, h - 8); speckle2(g, w, h, 0.25, 900, 9); }, false);
  tex.water = cvTex(256, 256, (g, w, h) => { g.fillStyle = '#8080ff'; g.fillRect(0, 0, w, h); const r = rng(6); for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, l = 6 + r() * 22; g.strokeStyle = `rgba(${110 + r() * 40},${110 + r() * 40},255,.5)`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (r() - 0.5) * 6, x + l, y); g.stroke(); } }, true, false);
  tex.signs = signAtlas(); tex.shops = shopTex();
}
makeTextures();
/* ---------------- sky ---------------- */
function skyMaterial(th) {
  return new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color(th.sky[0]) }, horizon: { value: new T.Color(th.sky[1]) }, ground: { value: new T.Color(th.sky[2]) }, sunDir: { value: new T.Vector3(...th.sun).normalize() }, sunCol: { value: new T.Color(th.sunCol) }, cloud: { value: th.cloud }, night: { value: th.night ? 1 : 0 }, time: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vDir; uniform vec3 top, horizon, ground, sunDir, sunCol; uniform float cloud, night, time;
      float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float a=0., w=.5; for(int i=0;i<5;i++){ a+=n2(p)*w; p*=2.03; w*=.5; } return a; }
      void main(){ vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(horizon, top, pow(clamp(h,0.,1.), 0.5));
        col = mix(col, ground, smoothstep(0.0, -0.12, h));
        float sd = max(dot(d, normalize(sunDir)), 0.);
        col += sunCol * (pow(sd, 1200.) * 18. + pow(sd, 14.) * 0.28 + pow(sd, 3.) * 0.08) * (1. - night*0.6);
        if (h > 0.0) { vec2 uv = d.xz / (h + 0.12); float c = fbm(uv * 1.1 + vec2(time*0.004, 0.)); c = smoothstep(0.52, 0.85, c) * cloud * smoothstep(0.0, 0.2, h);
          vec3 cc = mix(vec3(0.95), horizon*1.1, 0.25) + sunCol*0.25*sd; if (night > .5) cc = vec3(0.12,0.12,0.22);
          col = mix(col, cc, c * 0.9);
          if (night > .5) { float st = step(0.9965, h21(floor(d.xz/(h+.3)*300.))); col += vec3(st) * smoothstep(0.05, 0.4, h) * 0.9; } }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

/* ---------------- geometry helpers ---------------- */
function mergeGeos(list) {
  const pos = [], nor = [], uv = [], col = [];
  let hasCol = list.every(g => g.attributes.color);
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    if (g.attributes.uv) uv.push(...g.attributes.uv.array); else for (let i = 0; i < g.attributes.position.count; i++) uv.push(0, 0);
    if (hasCol) col.push(...g.attributes.color.array);
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (hasCol) out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return out;
}

/* ---------------- car model ---------------- */
const glassMat = new T.MeshPhysicalMaterial({ color: 0x090c11, metalness: 0.1, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5 });
const trimMat = new T.MeshStandardMaterial({ color: 0x131417, metalness: 0.3, roughness: 0.6 });
const tireMat = new T.MeshStandardMaterial({ color: 0x121212, roughness: 0.92 });
const rimMat = new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 1, roughness: 0.22 });
const discMat = new T.MeshStandardMaterial({ color: 0x6d6f73, metalness: 0.9, roughness: 0.45 });
const caliperMat = new T.MeshStandardMaterial({ color: 0xd42a1e, roughness: 0.5 });
const archMat = new T.MeshStandardMaterial({ color: 0x040404, roughness: 1 });
const SHARED = new Set([glassMat, trimMat, tireMat, rimMat, discMat, caliperMat, archMat]);
// a smooth skin stretched over cross-sections along the car (z). half: [x,y] from the first point to the top centre
function loft(stations, half, closed) {
  const pos = [], idx = []; let n = 0; const S = stations.length;
  stations.forEach(z => { const h = half(z); const ring = h.concat(h.slice(closed ? 1 : 0, -1).reverse().map(p => [-p[0], p[1]])); n = ring.length; for (const p of ring) pos.push(p[0], p[1], z); });
  for (let s = 0; s < S - 1; s++) for (let i = 0; i < (closed ? n : n - 1); i++) { const a = s * n + i, b = s * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  if (closed) for (const end of [0, S - 1]) { let cy = 0; for (let i = 0; i < n; i++) cy += pos[(end * n + i) * 3 + 1]; const ci = pos.length / 3; pos.push(0, cy / n, stations[end]); for (let i = 0; i < n; i++) { const a = end * n + i, b = end * n + (i + 1) % n; if (end) idx.push(ci, a, b); else idx.push(ci, b, a); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function bodyWidth(b, z) { const u = z / (b.len / 2), endR = Math.sqrt(clamp((1 - Math.abs(u)) / 0.07, 0, 1)); return b.wid / 2 * (1 - 0.2 * Math.pow(smooth(0.5, 1, u), 1.5) - 0.12 * smooth(-0.6, -1, u)) * lerp(0.86, 1, endR); }
function bodyTop(b, z) { const L = b.len; return b.hb + 0.03 - (b.hb - 0.52) * Math.pow(smooth(L / 2 - b.nose, L / 2, z), 1.7) - 0.13 * smooth(-L / 2 + 0.4, -L / 2, z); }
let wheelGeos = null;
function wheelParts() {
  if (wheelGeos) return wheelGeos;
  const tyre = new T.LatheGeometry([[0.2, -0.15], [0.33, -0.155], [0.362, -0.11], [0.372, 0], [0.362, 0.11], [0.33, 0.155], [0.2, 0.15]].map(p => new T.Vector2(p[0], p[1])), 28); tyre.rotateZ(Math.PI / 2);
  const rim = [];
  const barrel = new T.CylinderGeometry(0.25, 0.25, 0.26, 24, 1, true); barrel.rotateZ(Math.PI / 2); rim.push(barrel);
  const lip = new T.TorusGeometry(0.25, 0.014, 6, 28); lip.rotateY(Math.PI / 2); lip.translate(0.13, 0, 0); rim.push(lip);
  for (let k = 0; k < 5; k++) for (const o of [-0.035, 0.035]) { const sp = new T.BoxGeometry(0.03, 0.2, 0.028); sp.translate(0, 0.14, o); sp.rotateX(k * Math.PI * 2 / 5); sp.translate(0.1, 0, 0); rim.push(sp); }
  const cap = new T.CylinderGeometry(0.06, 0.07, 0.05, 12); cap.rotateZ(Math.PI / 2); cap.translate(0.1, 0, 0); rim.push(cap);
  const disc = new T.CylinderGeometry(0.2, 0.2, 0.02, 20); disc.rotateZ(Math.PI / 2); disc.translate(0.03, 0, 0);
  const cal = new T.BoxGeometry(0.06, 0.1, 0.15); cal.translate(0.04, 0.12, -0.13);
  wheelGeos = { tyre, rim: mergeGeos(rim), disc, cal };
  return wheelGeos;
}
function buildCar(def, color, opts = {}) {
  const b = def.body, L = b.len, W = b.wid, hb = b.hb, H = b.h, zf = L / 2 - 0.85, zr = -(L / 2 - 0.85);
  const g = new T.Group(), ch = new T.Group(); g.add(ch);
  const bodyMat = new T.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.25 });
  const NS = 36, RA = 0.43, axY = 0.36; let zs = Array.from({ length: NS + 1 }, (_, i) => -L / 2 + L * i / NS);
  for (const za of [zf, zr]) for (const t of [-1, -0.97, -0.88, -0.72, -0.5, -0.25, 0, 0.25, 0.5, 0.72, 0.88, 0.97, 1]) zs.push(za + RA * t);
  zs.sort((a, b) => a - b); zs = zs.filter((z, i) => i === 0 || i === zs.length - 1 || z - zs[i - 1] > 0.014);
  const archY = z => { let y = 0; for (const za of [zf, zr]) { const dz = Math.abs(z - za); if (dz <= RA) y = Math.max(y, axY + Math.sqrt(RA * RA - dz * dz)); } return y; };
  const body = new T.Mesh(loft(zs, z => {
    const w = bodyWidth(b, z), top = bodyTop(b, z), y0 = 0.3 + 0.09 * smooth(0.78, 1, Math.abs(z) / (L / 2)), hh = top - y0;
    const fl = 1 + 0.05 * (Math.exp(-Math.pow((z - zf) / 0.5, 2)) + Math.exp(-Math.pow((z - zr) / 0.55, 2)));
    const fb = Math.max(0, 0.85 - top) * Math.max(Math.exp(-Math.pow((z - zf) / 0.42, 2)), Math.exp(-Math.pow((z - zr) / 0.45, 2))), ya = archY(z);
    const pts = [[0, y0], [0.8 * w, y0], [0.97 * w, y0 + hh * 0.1], [w * fl, y0 + hh * 0.3], [w * fl, y0 + hh * 0.62], [0.985 * w, y0 + hh * 0.84 + fb * 0.8], [0.93 * w, y0 + hh * 0.97 + fb], [0.55 * w, top + 0.018 + fb * 0.3], [0, top + 0.03]];
    if (ya > 0) { const yy = Math.min(ya + 0.012, top + fb - 0.06); pts[1] = [0.58 * w, y0]; pts[2] = [0.6 * w, yy - 0.012]; pts[3] = [w * fl, Math.max(pts[3][1], yy)]; pts[4] = [w * fl, Math.max(pts[4][1], yy + 0.012)]; pts[5][1] = Math.max(pts[5][1], yy + 0.024); pts[6][1] = Math.max(pts[6][1], yy + 0.036); }
    return pts;
  }, true), bodyMat);
  const zc0 = b.cab - b.cabLen / 2 - 0.55, zc1 = b.cab + b.cabLen / 2 + 0.45, CS = 20;
  const shape = s => smooth(0, 0.46, s) * (1 - smooth(0.62, 1, s));
  const cabAt = z => { const s = clamp((z - zc0) / (zc1 - zc0), 0, 1), base = bodyTop(b, z) - 0.04, roof = base + 0.04 + (H - hb - 0.03) * shape(s), wb = bodyWidth(b, z) * 0.9; return { base, roof, wb }; };
  const cabin = new T.Mesh(loft(Array.from({ length: CS + 1 }, (_, i) => zc0 + (zc1 - zc0) * i / CS), z => { const c = cabAt(z), d = c.roof - c.base; return [[0, c.base], [c.wb, c.base], [c.wb * 0.965, c.base + d * 0.42], [c.wb * 0.83, c.base + d * 0.93], [c.wb * 0.5, c.roof], [0, c.roof + 0.012]]; }, true), glassMat);
  const r0 = zc0 + (zc1 - zc0) * 0.36, r1 = zc0 + (zc1 - zc0) * 0.7;
  const roofMat = bodyMat.clone(); roofMat.side = T.DoubleSide;
  const roof = new T.Mesh(loft(Array.from({ length: 7 }, (_, i) => r0 + (r1 - r0) * i / 6), z => { const c = cabAt(z), d = c.roof - c.base; return [[c.wb * 0.905, c.base + d * 0.8], [c.wb * 0.8, c.base + d * 0.99], [c.wb * 0.5, c.roof + 0.02], [0, c.roof + 0.034]]; }, false), roofMat);
  ch.add(body, cabin, roof);
  // pillars
  const linerG = new T.CylinderGeometry(0.4, 0.4, 0.3, 18, 1, false, 0, Math.PI); linerG.rotateZ(Math.PI / 2); linerG.rotateX(-Math.PI / 2);
  for (const zz of [zf, zr]) for (const s of [-1, 1]) { const ar = new T.Mesh(linerG, archMat); ar.position.set(s * (bodyWidth(b, zz) * 0.6 - 0.16), 0.36, zz); ch.add(ar); }
  const skirt = new T.Mesh(new T.BoxGeometry(W * 0.97, 0.1, L - 2.7), trimMat); skirt.position.y = 0.3; ch.add(skirt);
  const tl = new T.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1a1a, emissiveIntensity: 2 });
  const hl = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dc, emissiveIntensity: opts.night ? 3 : 1.4 });
  const wT = bodyWidth(b, -L / 2), tY = bodyTop(b, -L / 2) - 0.12;
  const bar = new T.Mesh(new T.BoxGeometry(wT * 2 - 0.16, 0.035, 0.03), tl); bar.position.set(0, tY, -L / 2 - 0.012); ch.add(bar);
  for (const s of [-1, 1]) {
    const t = new T.Mesh(new T.BoxGeometry(0.34, 0.09, 0.04), tl); t.position.set(s * (wT - 0.25), tY - 0.01, -L / 2 - 0.014); ch.add(t);
    const hz = L / 2 - 0.3, slope = Math.atan((bodyTop(b, hz - 0.1) - bodyTop(b, hz + 0.1)) / 0.2);
    const h = new T.Mesh(new T.BoxGeometry(0.3, 0.035, 0.12), hl); h.position.set(s * (bodyWidth(b, hz) - 0.27), bodyTop(b, hz) + 0.012, hz); h.rotation.set(slope, 0, s * -0.12); ch.add(h);
    const mz = zc1 - (zc1 - zc0) * 0.3, mc = cabAt(mz); const mir = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), bodyMat); mir.scale.set(1.1, 0.7, 0.8); mir.position.set(s * (bodyWidth(b, mz) + 0.07), mc.base + 0.13, mz); ch.add(mir);
    const tip = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.14, 10), rimMat); tip.rotation.x = Math.PI / 2; tip.position.set(s * 0.42, 0.37, -L / 2 - 0.02); ch.add(tip);
    const fin = new T.Mesh(new T.BoxGeometry(0.02, 0.1, 0.22), trimMat); fin.position.set(s * 0.2, 0.33, -L / 2 + 0.08); ch.add(fin);
    if (b.cab > 0) { const intake = new T.Mesh(new T.BoxGeometry(0.04, 0.18, 0.5), trimMat); intake.position.set(s * (bodyWidth(b, -0.5) * 1.0), 0.6, -0.55); ch.add(intake); }
  }
  g.userData.tailMat = tl;
  const diff = new T.Mesh(new T.BoxGeometry(wT * 1.7, 0.13, 0.12), trimMat); diff.position.set(0, 0.4, -L / 2 + 0.03); ch.add(diff);
  const plate = new T.Mesh(new T.BoxGeometry(0.46, 0.11, 0.02), new T.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.5 })); plate.position.set(0, tY - 0.17, -L / 2 - 0.012); ch.add(plate);
  const wN = bodyWidth(b, L / 2);
  const grille = new T.Mesh(new T.BoxGeometry(wN * 1.5, 0.085, 0.04), trimMat); grille.position.set(0, 0.44, L / 2 + 0.002); ch.add(grille);
  const split = new T.Mesh(new T.BoxGeometry(wN * 2.1, 0.025, 0.3), trimMat); split.position.set(0, 0.34, L / 2 - 0.1); ch.add(split);
  if (b.spoiler) {
    const wing = new T.Mesh(new T.BoxGeometry(W * 0.9, 0.04, 0.36), b.spoiler === 2 ? bodyMat : trimMat); wing.position.set(0, hb + (b.spoiler === 2 ? 0.07 : 0.3), -L / 2 + 0.28); wing.rotation.x = -0.1; ch.add(wing);
    if (b.spoiler === 1) for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(0.04, 0.32, 0.12), trimMat); p.position.set(s * 0.55, hb + 0.13, -L / 2 + 0.32); ch.add(p); const ep = new T.Mesh(new T.BoxGeometry(0.02, 0.14, 0.4), trimMat); ep.position.set(s * W * 0.45, hb + 0.3, -L / 2 + 0.28); ch.add(ep); }
  }
  if (opts.stripe) for (const o of [-0.16, 0.16]) { const z0 = L / 2 - b.nose * 0.75, z1 = zc1 - 0.1; if (z0 - z1 > 0.2) { const st = new T.Mesh(new T.BoxGeometry(0.16, 0.012, z0 - z1), new T.MeshStandardMaterial({ color: opts.stripe, roughness: 0.4 })); st.position.set(o, bodyTop(b, (z0 + z1) / 2) + 0.022, (z0 + z1) / 2); st.rotation.x = Math.atan((bodyTop(b, z1) - bodyTop(b, z0)) / (z0 - z1)); ch.add(st); } }
  const wheels = [], wp = wheelParts();
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const piv = new T.Group(); piv.position.set(sx * (W / 2 - 0.13), 0.36, sz * (L / 2 - 0.85));
    const side = new T.Group(); if (sx < 0) side.rotation.y = Math.PI;
    const wh = new T.Group(); wh.add(new T.Mesh(wp.tyre, tireMat), new T.Mesh(wp.rim, rimMat), new T.Mesh(wp.disc, discMat));
    side.add(wh, new T.Mesh(wp.cal, caliperMat)); piv.add(side); g.add(piv); wheels.push({ piv, wh, front: sz > 0, dir: sx < 0 ? -1 : 1 });
  }
  const flame = new T.Group();
  for (const s of [-1, 1]) { const f = new T.Mesh(new T.ConeGeometry(0.1, 0.9, 10, 1, true), new T.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.set(s * 0.42, 0.37, -L / 2 - 0.5); flame.add(f); }
  flame.visible = false; ch.add(flame);
  g.traverse(o => { if (o.isMesh && o.parent !== flame) { o.castShadow = true; o.receiveShadow = false; } });
  body.receiveShadow = true;
  g.userData.wheels = wheels; g.userData.flame = flame; g.userData.bodyMat = bodyMat; g.userData.len = L; g.userData.chassis = ch;
  const shadow = new T.Mesh(new T.PlaneGeometry(W + 0.7, L + 0.6), new T.MeshBasicMaterial({ map: tex.smoke, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.045; g.add(shadow); g.userData.blob = shadow;
  return g;
}
/* ---------------- track ---------------- */
let HW = 10, WALL = 14.6;
function buildTrackPath(seed, theme) {
  const r = rng(seed * 7919 + 13);
  const dense = THEMES[theme].dense, N = (dense ? 15 : 13) + Math.floor(r() * 4), R = (dense ? 300 : 330) + r() * 70;
  let rad = []; for (let i = 0; i < N; i++) rad.push(R * (dense ? 0.62 + r() * 0.72 : 0.68 + r() * 0.62));
  for (let k = 0; k < 2; k++) rad = rad.map((v, i) => (rad[(i + N - 1) % N] + v * 2 + rad[(i + 1) % N]) / 4);
  const ph = r() * 6.28, ph2 = r() * 6.28, amp = THEMES[theme].amp;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + (r() - 0.5) * 0.18;
    const y = amp * Math.sin(a * 2 + ph) + amp * 0.5 * Math.sin(a * 3 + ph2);
    pts.push(new T.Vector3(Math.cos(a) * rad[i], y, Math.sin(a) * rad[i]));
  }
  const curve = new T.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
  const L = curve.getLength();
  const M = Math.round(L / 2);
  const sp = curve.getSpacedPoints(M);
  const P = new Float32Array(M * 3), TH = new Float32Array(M), K = new Float32Array(M), SL = new Float32Array(M);
  for (let i = 0; i < M; i++) { P[i * 3] = sp[i].x; P[i * 3 + 1] = sp[i].y + THEMES[theme].yOff; P[i * 3 + 2] = sp[i].z; }
  for (let i = 0; i < M; i++) {
    const a = (i + M - 1) % M, b = (i + 1) % M;
    const dx = P[b * 3] - P[a * 3], dy = P[b * 3 + 1] - P[a * 3 + 1], dz = P[b * 3 + 2] - P[a * 3 + 2];
    const hl = Math.hypot(dx, dz); TH[i] = Math.atan2(dx, dz); SL[i] = dy / hl;
  }
  for (let i = 0; i < M; i++) K[i] = angDiff(TH[(i + M - 1) % M], TH[(i + 1) % M]) / (2 * L / M);
  // smooth curvature a little
  const K2 = new Float32Array(M); for (let i = 0; i < M; i++) { let s = 0; for (let k = -3; k <= 3; k++) s += K[(i + k + M) % M]; K2[i] = s / 7; }
  return { L, M, ds: L / M, P, TH, K: K2, SL, seed, theme };
}
const _f = { x: 0, y: 0, z: 0, th: 0, k: 0, sl: 0, rx: 0, rz: 0 };
function frame(tr, s, out = _f) {
  s = ((s % tr.L) + tr.L) % tr.L;
  const f = s / tr.ds, i = Math.floor(f) % tr.M, j = (i + 1) % tr.M, t = f - Math.floor(f);
  out.x = lerp(tr.P[i * 3], tr.P[j * 3], t); out.y = lerp(tr.P[i * 3 + 1], tr.P[j * 3 + 1], t); out.z = lerp(tr.P[i * 3 + 2], tr.P[j * 3 + 2], t);
  out.th = tr.TH[i] + angDiff(tr.TH[i], tr.TH[j]) * t; out.k = lerp(tr.K[i], tr.K[j], t); out.sl = lerp(tr.SL[i], tr.SL[j], t);
  out.rx = Math.cos(out.th); out.rz = -Math.sin(out.th);
  return out;
}
function ribbon(tr, offs, vScale, uMap) {
  // offs: [[lateral, dy], ...] cross-section
  const n = offs.length, pos = [], uv = [], idx = [];
  const vlen = tr.L / Math.max(1, Math.round(tr.L / vScale));
  for (let i = 0; i <= tr.M; i++) {
    const k = i % tr.M, x = tr.P[k * 3], y = tr.P[k * 3 + 1], z = tr.P[k * 3 + 2], th = tr.TH[k], rx = Math.cos(th), rz = -Math.sin(th);
    for (let c = 0; c < n; c++) { const [o, dy] = offs[c]; pos.push(x + rx * o, y + dy, z + rz * o); uv.push(uMap ? uMap[c] : c / (n - 1), i * tr.ds / vlen); }
  }
  for (let i = 0; i < tr.M; i++) for (let c = 0; c < n - 1; c++) { const a = i * n + c, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------------- world ---------------- */
let world = null;
function disposeWorld(w) { if (!w) return; w.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!SHARED.has(m)) m.dispose(); }); } }); if (w.env) w.env.dispose(); (w.own || []).forEach(t => t.dispose()); }
function boxBatch(tileTops) {
  const pos = [], nor = [], uv = [], col = [];
  const quad = (p, n, us) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(p[i][0], p[i][1], p[i][2]); nor.push(n[0], n[1], n[2]); uv.push(us[i][0], us[i][1]); } };
  return {
    n: 0,
    add(cx, cy, cz, w, h, d, rot, tile, c, top = true) {
      const cs = Math.cos(rot), sn = Math.sin(rot), ax = [cs, 0, -sn], az = [sn, 0, cs], uo = Math.floor(hash2(cx, cz) * 8) / 8, vo = Math.floor(hash2(cz, cx) * 8) / 8;
      const P = (lx, y, lz) => [cx + ax[0] * lx + az[0] * lz, cy + y, cz + ax[2] * lx + az[2] * lz];
      const face = (a, b, n, len) => quad([P(a[0], 0, a[1]), P(b[0], 0, b[1]), P(b[0], h, b[1]), P(a[0], h, a[1])], n, [[uo, vo], [uo + len / tile, vo], [uo + len / tile, vo + h / tile], [uo, vo + h / tile]]);
      const x = w / 2, z = d / 2;
      face([-x, z], [x, z], az, w); face([x, -z], [-x, -z], [-az[0], 0, -az[2]], w); face([x, z], [x, -z], ax, d); face([-x, -z], [-x, z], [-ax[0], 0, -ax[2]], d);
      if (top) quad([P(-x, h, z), P(x, h, z), P(x, h, -z), P(-x, h, -z)], [0, 1, 0], tileTops ? [[uo, vo], [uo + w / tile, vo], [uo + w / tile, vo + d / tile], [uo, vo + d / tile]] : [[0.03, 0.03], [0.034, 0.03], [0.034, 0.034], [0.03, 0.034]]);
      const k = top ? 30 : 24; for (let i = 0; i < k; i++) col.push(c.r, c.g, c.b); this.n++;
    },
    mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return new T.Mesh(g, mat); }
  };
}
function quadBatch() {
  const pos = [], uv = [], col = [];
  return {
    n: 0,
    // c: centre, r: unit right, u: unit up
    add(c, r, u, w, h, u0, v0, u1, v1, both, k = 1) {
      const put = rr => { const p = (a, b) => [c[0] + rr[0] * a * w / 2 + u[0] * b * h / 2, c[1] + rr[1] * a * w / 2 + u[1] * b * h / 2, c[2] + rr[2] * a * w / 2 + u[2] * b * h / 2]; const P = [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); uv.push(...U[i]); col.push(k, k, k); } };
      put(r); if (both) put([-r[0], -r[1], -r[2]]); this.n++;
    },
    mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return new T.Mesh(g, mat); }
  };
}
function buildWorld(seed, themeId) {
  const th = THEMES[themeId]; HW = th.hw; WALL = th.wall;
  const tr = buildTrackPath(seed, themeId);
  const sc = new T.Scene(), own = [], updaters = [];
  const day = !th.night, hiQ = save.settings.quality !== 'low';
  sc.fog = new T.Fog(th.fog[0], th.fog[1], th.fog[2]);
  const skyMat = skyMaterial(th);
  const sky = new T.Mesh(new T.SphereGeometry(4000, 32, 16), skyMat); sky.frustumCulled = false; sky.renderOrder = -1; sc.add(sky);
  const envScene = new T.Scene(); envScene.add(new T.Mesh(new T.SphereGeometry(100, 32, 16), skyMaterial(th)));
  if (th.night) { const rr = rng(seed + 3); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + rr(), c = new T.Color(NEON[i % 6]).multiplyScalar(themeId === 'tokyo' ? 2.2 : 3); const p = new T.Mesh(new T.PlaneGeometry(10 + rr() * 16, 8 + rr() * 22), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); p.position.set(Math.cos(a) * 80, 4 + rr() * 26, Math.sin(a) * 80); p.lookAt(0, 6, 0); envScene.add(p); } }
  const env = pmrem.fromScene(envScene, 0.03); sc.environment = env.texture; sc.environmentIntensity = th.night ? 0.8 : 0.95;
  envScene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  sc.add(new T.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2]));
  const sun = new T.DirectionalLight(th.sunCol, th.sunI); const sd = new T.Vector3(...th.sun).normalize();
  sun.castShadow = hiQ; sun.shadow.mapSize.set(2048, 2048); const sc2 = sun.shadow.camera; sc2.left = -58; sc2.right = 58; sc2.top = 58; sc2.bottom = -58; sc2.near = 1; sc2.far = 520; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.07; sun.shadow.radius = 2.2;
  sc.add(sun, sun.target);
  const r = rng(seed * 31 + 5), dummy = new T.Object3D(), C = hex => new T.Color(hex);
  const fr = s => frame(tr, s, {});
  const at = (f, off, dy = 0) => [f.x + f.rx * off, f.y + dy, f.z + f.rz * off];
  const glows = [], neon = [];
  const put = (im, k, x, y, z, ry, sx, sy, sz, rx = 0, rz = 0) => { dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); dummy.updateMatrix(); im.setMatrixAt(k, dummy.matrix); };
  // ---- road
  const rTex = roadTex(th.road, themeId); own.push(rTex);
  const bump = tex.bump.clone(); bump.repeat.set(3, 6); bump.needsUpdate = true; own.push(bump);
  const roadMat = new T.MeshStandardMaterial({ map: rTex, roughness: th.wet ? 1 : 0.88, metalness: th.wet ? 0.08 : 0, bumpMap: bump, bumpScale: th.wet ? 0.6 : 1.4, envMapIntensity: th.wet ? (themeId === 'tokyo' ? 1.1 : 1.6) : 1 });
  if (th.wet) { const rt = roughTex(th.wet); rt.repeat.set(1, 2); own.push(rt); roadMat.roughnessMap = rt; }
  const road = new T.Mesh(ribbon(tr, [[-HW, 0], [-HW / 2, 0.01], [0, 0.02], [HW / 2, 0.01], [HW, 0]], 18, [1, 0.75, 0.5, 0.25, 0]), roadMat); road.receiveShadow = true; sc.add(road);
  const stdM = o => new T.MeshStandardMaterial(o);
  if (themeId === 'tokyo') {
    const pav = stdM({ map: tex.paving, roughness: 0.65, envMapIntensity: 1.2 });
    for (const s of [-1, 1]) { const m = new T.Mesh(ribbon(tr, s < 0 ? [[-WALL - 4.6, 0.16], [-WALL + 0.9, 0.16], [-WALL + 0.9, 0], [-HW, 0]] : [[HW, 0], [WALL - 0.9, 0], [WALL - 0.9, 0.16], [WALL + 4.6, 0.16]], 2.2, s < 0 ? [3, 0.5, 0.4, 0] : [0, 0.4, 0.5, 3]), pav); m.receiveShadow = true; sc.add(m);
      const rail = new T.Mesh(ribbon(tr, [[s * (WALL + 0.1), 0.16], [s * (WALL + 0.1), 1.05]], 1.6), new T.MeshStandardMaterial({ map: tex.pipe, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.4, metalness: 0.3 })); sc.add(rail); }
  } else {
    const kerbM = stdM({ map: tex.kerb, roughness: 0.7, color: themeId === 'jungle' ? 0x8f8f78 : 0xffffff });
    const kerbL = new T.Mesh(ribbon(tr, [[-HW - 1.1, 0.0], [-HW, 0.06]], 3), kerbM), kerbR = new T.Mesh(ribbon(tr, [[HW, 0.06], [HW + 1.1, 0.0]], 3), kerbM); kerbL.receiveShadow = kerbR.receiveShadow = true; sc.add(kerbL, kerbR);
    const shCol = { canyon: 0xa67c58, coast: 0x9b8a6c, jungle: 0x4c4a2c, night: 0x3a3a40 }[themeId];
    const shMat = stdM({ map: tex.dirt, color: shCol, roughness: 1 }), so = Math.max(HW + 9, WALL + 3);
    const shL = new T.Mesh(ribbon(tr, [[-so, -1.0], [-HW - 1.1, -0.02]], 8), shMat), shR = new T.Mesh(ribbon(tr, [[HW + 1.1, -0.02], [so, -1.0]], 8), shMat); shL.receiveShadow = shR.receiveShadow = true; sc.add(shL, shR);
    // barriers
    if (themeId === 'jungle') { const wm = stdM({ map: tex.stone, roughness: 0.95, side: T.DoubleSide }); for (const s of [-1, 1]) { const m = new T.Mesh(ribbon(tr, [[s * (WALL - 0.25), -0.3], [s * (WALL - 0.25), 0.85], [s * (WALL + 0.5), 0.85], [s * (WALL + 0.6), -0.6]], 4, [0, 0.55, 0.75, 1]), wm); m.castShadow = m.receiveShadow = true; sc.add(m); } }
    else if (themeId === 'night') { const jm = stdM({ map: tex.jersey, roughness: 0.8, side: T.DoubleSide }), nm = new T.MeshBasicMaterial({ color: C(0xff2d95).multiplyScalar(1.6) }); for (const s of [-1, 1]) { const m = new T.Mesh(ribbon(tr, [[s * (WALL - 0.45), 0], [s * (WALL - 0.12), 0.95], [s * (WALL + 0.2), 0.95]], 4, [0, 0.85, 1]), jm); m.castShadow = true; sc.add(m); const strip = new T.Mesh(ribbon(tr, [[s * (WALL - 0.14), 0.97], [s * (WALL + 0.02), 0.97]], 4), nm); strip.material.side = T.DoubleSide; sc.add(strip); } }
    else { const railMat = stdM({ map: tex.rail, metalness: 0.75, roughness: 0.35, side: T.DoubleSide }); const np = Math.floor(tr.L / 4) * 2, posts = new T.InstancedMesh(new T.BoxGeometry(0.12, 1.1, 0.16), stdM({ color: 0x8b9097, metalness: 0.6, roughness: 0.5 }), np);
      for (const s of [-1, 1]) { const rg = new T.Mesh(ribbon(tr, [[s * WALL, 0.45], [s * (WALL - 0.07), 0.62], [s * WALL, 0.78], [s * (WALL - 0.07), 0.92], [s * WALL, 1.05]], 4), railMat); rg.castShadow = true; sc.add(rg); }
      for (let k = 0; k < np; k++) { const f = fr((k >> 1) * 4), s = k & 1 ? 1 : -1, p = at(f, s * (WALL + 0.12), 0.45); put(posts, k, p[0], p[1], p[2], f.th, 1); } posts.castShadow = true; sc.add(posts); }
  }
  // ---- terrain
  const SIZE = 2600, SEG = 230, step = SIZE / SEG;
  const tg = new T.PlaneGeometry(SIZE, SIZE, SEG, SEG); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, cnt = tp.count, cols = new Float32Array(cnt * 3);
  const sub = []; for (let i = 0; i < tr.M; i += 3) sub.push(i);
  const heights = new Float32Array(cnt);
  const nearest = (x, z) => { let bd = 1e12, bi = 0; for (const i of sub) { const dx = x - tr.P[i * 3], dz = z - tr.P[i * 3 + 2]; const d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } }
    for (let k = -3; k <= 3; k++) { const i = (bi + k + tr.M) % tr.M; const dx = x - tr.P[i * 3], dz = z - tr.P[i * 3 + 2]; const d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } return [Math.sqrt(bd), bi]; };
  const seaY = themeId === 'night' ? -2.6 : -3;
  const outsideOf = (x, z, i) => Math.hypot(x, z) > Math.hypot(tr.P[i * 3], tr.P[i * 3 + 2]);
  for (let v = 0; v < cnt; v++) {
    const x = tp.getX(v), z = tp.getZ(v); const [d, i] = nearest(x, z); const ty = tr.P[i * 3 + 1];
    const near = ty - 1.5; let h;
    if (themeId === 'canyon') {
      const n = fbm(x / 260 + seed, z / 260, 5), rid = 1 - Math.abs(fbm(x / 120, z / 120 + seed, 4) * 2 - 1);
      const rise = smooth(HW + 12, HW + 75, d) * (26 + 85 * n + 30 * rid) + smooth(300, 900, d) * 60;
      h = near + Math.floor(rise / 9) * 9 * 0.35 + rise * 0.65;
    } else if (themeId === 'coast') {
      if (outsideOf(x, z, i)) h = lerp(near, seaY - 9, smooth(HW + 9, HW + 60, d)) + smooth(HW + 9, HW + 30, d) * fbm(x / 40, z / 40) * 4;
      else h = near + smooth(HW + 10, HW + 140, d) * (12 + 55 * fbm(x / 220 + seed, z / 220, 5));
    } else if (themeId === 'jungle') {
      h = near + 0.4 + smooth(WALL + 2, WALL + 70, d) * (2 + 44 * fbm(x / 190 + seed, z / 190, 5)) + smooth(WALL, WALL + 14, d) * 1.6 * fbm(x / 14, z / 14) + smooth(240, 800, d) * 70 * fbm(x / 400, z / 400 + 9);
    } else if (themeId === 'night') {
      h = lerp(near, -1.6, smooth(HW + 10, HW + 80, d)); if (outsideOf(x, z, i)) h = lerp(h, seaY - 7, smooth(120, 170, d)); else h += smooth(500, 1100, d) * 40 * fbm(x / 300, z / 300);
    } else {
      h = lerp(ty - 0.35, -0.4, smooth(WALL + 60, WALL + 200, d));
    }
    heights[v] = h; tp.setY(v, h);
  }
  tg.computeVertexNormals();
  const hAt = (x, z) => { const fx = (x + SIZE / 2) / step, fz = (z + SIZE / 2) / step; const ix = clamp(Math.floor(fx), 0, SEG - 1), iz = clamp(Math.floor(fz), 0, SEG - 1); const u = clamp(fx - ix, 0, 1), v = clamp(fz - iz, 0, 1); const H = (a, b) => heights[b * (SEG + 1) + a]; return u + v <= 1 ? H(ix, iz) + (H(ix + 1, iz) - H(ix, iz)) * u + (H(ix, iz + 1) - H(ix, iz)) * v : H(ix + 1, iz + 1) + (H(ix, iz + 1) - H(ix + 1, iz + 1)) * (1 - u) + (H(ix + 1, iz) - H(ix + 1, iz + 1)) * (1 - v); };
  const dAt = (x, z) => nearest(x, z)[0];
  const nrm = tg.attributes.normal;
  const pal = { canyon: [C(0xcf8f5c), C(0x9c5434), C(0x6e3a26), C(0xdcb48c)], coast: [C(0x6f8a4a), C(0x8c7b5a), C(0xd8c49a), C(0x4f6e3a)], jungle: [C(0x3f6a2a), C(0x5a4a30), C(0x2c5220), C(0x6f8f3a)], night: [C(0x2a2a30), C(0x1e1e24), C(0x34343c), C(0x26262c)], tokyo: [C(0x24242a), C(0x1c1c22), C(0x2c2c34), C(0x222228)] }[themeId];
  const tmp = new T.Color(), shadeCol = C(0x39466a), hl2 = Math.hypot(sd.x, sd.z), tanE = sd.y / hl2;
  for (let v = 0; v < cnt; v++) {
    const ny = nrm.getY(v), h = heights[v], x = tp.getX(v), z = tp.getZ(v), n = vnoise(x / 18, z / 18);
    if (themeId === 'canyon') { const band = 0.5 + 0.5 * Math.sin(h * 0.7 + n * 2.2); tmp.copy(pal[0]).lerp(pal[1], band * 0.75).lerp(pal[2], smooth(0.85, 0.5, ny) * 0.65); if (ny > 0.93) tmp.lerp(pal[3], 0.55); }
    else if (themeId === 'coast') { tmp.copy(pal[0]).lerp(pal[3], n); if (ny < 0.8) tmp.lerp(pal[1], 0.7); if (h < seaY + 2.5) tmp.copy(pal[2]); }
    else if (themeId === 'jungle') { tmp.copy(pal[0]).lerp(pal[2], n).lerp(pal[3], vnoise(x / 60, z / 60) * 0.5); if (ny < 0.82) tmp.lerp(pal[1], 0.6); }
    else { tmp.copy(pal[0]).lerp(pal[2], n * 0.6); }
    tmp.multiplyScalar(0.85 + 0.3 * vnoise(x / 6, z / 6));
    if (day) { let sh = 0; for (let k = 1; k <= 12; k++) { const dist = k * 13, hh = hAt(x + sd.x / hl2 * dist, z + sd.z / hl2 * dist), ray = h + 2 + tanE * dist; if (hh > ray) sh = Math.max(sh, Math.min(1, (hh - ray) / 14)); } if (sh > 0) tmp.lerp(shadeCol, sh * 0.25).multiplyScalar(1 - sh * 0.4); }
    cols[v * 3] = tmp.r; cols[v * 3 + 1] = tmp.g; cols[v * 3 + 2] = tmp.b;
  }
  tg.setAttribute('color', new T.BufferAttribute(cols, 3));
  const tdet = tex.detail.clone(); tdet.repeat.set(380, 380); tdet.needsUpdate = true; own.push(tdet);
  const terrain = new T.Mesh(tg, stdM({ vertexColors: true, map: tdet, roughness: themeId === 'tokyo' ? 0.7 : 0.96 })); terrain.receiveShadow = true; terrain.castShadow = day; sc.add(terrain);
  // scatter helper: random points near the track
  const scatter = (n, tries, dmin, dmax, rad, fn) => { let c = 0; for (let t = 0; t < tries && c < n; t++) { const a = r() * 6.2832, rr = Math.sqrt(r()) * rad, x = Math.cos(a) * rr, z = Math.sin(a) * rr; const [d, i] = nearest(x, z); if (d < dmin || d > dmax) continue; if (fn(x, z, d, i, c) !== false) c++; } return c; };
  const slope = (x, z) => Math.abs(hAt(x + 3, z) - hAt(x - 3, z)) + Math.abs(hAt(x, z + 3) - hAt(x, z - 3));
  const rockGeo = () => { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const x = p.getX(q), y = p.getY(q), z = p.getZ(q), k = 0.72 + 0.56 * hash2(Math.round(x * 40) + Math.round(z * 17), Math.round(y * 40)); p.setXYZ(q, x * k, y * k * 0.8, z * k); } g.computeVertexNormals(); return g; };
  const palmGeo = () => { const trunk = new T.CylinderGeometry(0.2, 0.42, 10, 7, 5); trunk.translate(0, 5, 0); const tpz = trunk.attributes.position; for (let q = 0; q < tpz.count; q++) { const y = tpz.getY(q); tpz.setX(q, tpz.getX(q) + 0.012 * y * y); } trunk.computeVertexNormals();
    const leaves = []; for (let k = 0; k < 9; k++) { const p = new T.PlaneGeometry(1.5, 6, 2, 5); const pa = p.attributes.position; for (let q = 0; q < pa.count; q++) { const y = pa.getY(q) + 3, x = pa.getX(q); pa.setY(q, y); pa.setZ(q, -0.055 * y * y - Math.abs(x) * 0.35); } p.rotateX(-Math.PI / 2 + 0.55 + (k % 2) * 0.25); p.rotateY(k / 9 * Math.PI * 2); p.translate(1.2, 10, 0); leaves.push(p); } return [trunk, mergeGeos(leaves)]; };
  const leafMat = () => stdM({ map: tex.leaf, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.75 });
  // ---- theme scenery
  if (themeId === 'coast') {
    const wn = tex.water.clone(); wn.repeat.set(260, 260); wn.needsUpdate = true; own.push(wn);
    const water = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.MeshPhysicalMaterial({ color: 0x17566f, roughness: 0.1, metalness: 0.15, clearcoat: 0.6, normalMap: wn, normalScale: new T.Vector2(0.5, 0.5), envMapIntensity: 1.5 })); water.rotation.x = -Math.PI / 2; water.position.y = seaY; sc.add(water);
    updaters.push(dt => { wn.offset.x += dt * 0.012; wn.offset.y += dt * 0.02; });
    const [trunk, crown] = palmGeo(), nP = 260, im1 = new T.InstancedMesh(trunk, stdM({ map: tex.bark, color: 0xb09a80, roughness: 0.9 }), nP), im2 = new T.InstancedMesh(crown, leafMat(), nP);
    let c = 0; for (let s = 10; s < tr.L && c < 150; s += 19) for (const sd2 of [-1, 1]) { const f = fr(s), p = at(f, sd2 * (WALL + 3 + r() * 3)); const y = hAt(p[0], p[2]); if (y < seaY + 1.2 || y < f.y - 5 || c >= 150) continue; const sz = 0.85 + r() * 0.5; put(im1, c, p[0], y - 0.3, p[2], r() * 6.28, sz); im2.setMatrixAt(c, dummy.matrix); c++; }
    let c2 = c; scatter(nP - c, 3000, HW + 14, 170, 900, (x, z) => { const y = hAt(x, z); if (y < seaY + 1) return false; const sz = 0.8 + r() * 0.5; put(im1, c2, x, y - 0.3, z, r() * 6.28, sz); im2.setMatrixAt(c2, dummy.matrix); c2++; });
    im1.count = im2.count = c2; im1.castShadow = im2.castShadow = true; sc.add(im1, im2);
    // villas on the hills
    const [fa, fe] = facadeTex(3, 'villa'); own.push(fa, fe); const hb = boxBatch(), roofs = boxBatch();
    scatter(46, 3000, 36, 300, 900, (x, z, d, i) => { if (outsideOf(x, z, i) || slope(x, z) > 3.2) return false; const y = hAt(x, z), w = 9 + r() * 8, dd = 8 + r() * 6, h = 5 + Math.floor(r() * 3) * 3, rot = r() * 6.28; hb.add(x, y - 2, z, w, h + 2, dd, rot, 12, C(0xffffff).multiplyScalar(0.85 + r() * 0.15), false); roofs.add(x, y + h, z, w + 1.2, 0.5, dd + 1.2, rot, 12, C(r() > 0.3 ? 0xb5573a : 0x8f4a36)); });
    const hm = hb.mesh(stdM({ map: fa, vertexColors: true, roughness: 0.85, emissive: 0xffffff, emissiveMap: fe, emissiveIntensity: 0.7 })); hm.castShadow = hm.receiveShadow = true; const rm2 = roofs.mesh(stdM({ vertexColors: true, roughness: 0.8 })); rm2.castShadow = true; sc.add(hm, rm2);
    // rocks in the surf, sailboats, lighthouse
    const rk = new T.InstancedMesh(rockGeo(), stdM({ color: 0x6b6258, roughness: 0.95, flatShading: true }), 90); let rc = 0;
    scatter(90, 4000, HW + 16, 110, 950, (x, z, d, i) => { if (!outsideOf(x, z, i)) return false; const y = hAt(x, z); if (y > seaY + 2) return false; const sz = 1.5 + r() * 4; put(rk, rc++, x, Math.max(y, seaY - 1), z, r() * 6, sz, sz * (0.6 + r() * 0.6), sz); }); rk.count = rc; rk.castShadow = true; sc.add(rk);
    const hull = new T.BoxGeometry(2.2, 1, 7); hull.translate(0, 0.3, 0); const sail = new T.BufferGeometry(); sail.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2.6, 0, 1, -2.8, 0, 10, 0.2, 0, 1, -2.8, 0, 1, 2.6, 0, 10, 0.2], 3)); sail.setAttribute('uv', new T.Float32BufferAttribute(new Array(12).fill(0), 2)); sail.computeVertexNormals();
    const boats = new T.InstancedMesh(mergeGeos([hull, sail]), stdM({ color: 0xf4f1ea, roughness: 0.6, side: T.DoubleSide }), 14); let bc = 0;
    scatter(14, 3000, 170, 700, 1250, (x, z, d, i) => { if (!outsideOf(x, z, i)) return false; put(boats, bc++, x, seaY, z, r() * 6.28, 1.2 + r()); }); boats.count = bc; sc.add(boats);
    let bi = 0, br = 0; for (let i = 0; i < tr.M; i += 5) { const rr = Math.hypot(tr.P[i * 3], tr.P[i * 3 + 2]); if (rr > br) { br = rr; bi = i; } }
    const lf = fr(bi * tr.ds), out = outsideOf(lf.x + lf.rx * 30, lf.z + lf.rz * 30, bi) ? 1 : -1, lp = at(lf, out * (WALL + 30)), ly = Math.max(hAt(lp[0], lp[2]), seaY) - 1;
    const base = new T.Mesh(rockGeo(), stdM({ color: 0x6b6258, roughness: 0.95, flatShading: true })); base.scale.set(12, 6, 12); base.position.set(lp[0], ly, lp[2]); sc.add(base);
    const lt = new T.Mesh(new T.CylinderGeometry(1.7, 2.6, 24, 16), stdM({ map: cvTex(8, 64, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#c8332a' : '#f3f0ea'; g.fillRect(0, i * 16, w, 16); } }, false), roughness: 0.7 })); lt.position.set(lp[0], ly + 15, lp[2]); lt.castShadow = true; sc.add(lt);
    const lamp = new T.Mesh(new T.CylinderGeometry(1.3, 1.3, 2.2, 12), new T.MeshBasicMaterial({ color: C(0xfff0b0).multiplyScalar(3) })); lamp.position.set(lp[0], ly + 28, lp[2]); sc.add(lamp);
    const cap = new T.Mesh(new T.ConeGeometry(2, 2, 12), stdM({ color: 0x2a2a2e })); cap.position.set(lp[0], ly + 30.2, lp[2]); sc.add(cap);
    glows.push([lp[0], ly + 28, lp[2], 1, 0.9, 0.6, 30]);
  }
  if (themeId === 'canyon') {
    const g = new T.CylinderGeometry(7, 11, 70, 12, 14); g.translate(0, 35, 0); const pa = g.attributes.position; const cc = new Float32Array(pa.count * 3);
    for (let q = 0; q < pa.count; q++) { const x = pa.getX(q), y = pa.getY(q), z = pa.getZ(q); const a = Math.atan2(z, x); const k = 1 + 0.4 * (vnoise(a * 3, y / 9) - 0.5) + 0.1 * Math.sin(y * 0.9) + (y > 62 ? -0.12 : 0); pa.setX(q, x * k); pa.setZ(q, z * k); const band = 0.5 + 0.5 * Math.sin(y * 0.7); const col = C(0xb86c40).lerp(C(0x7a3c22), band * 0.65).lerp(C(0xd8a878), y > 60 ? 0.4 : 0); cc[q * 3] = col.r; cc[q * 3 + 1] = col.g; cc[q * 3 + 2] = col.b; }
    g.setAttribute('color', new T.BufferAttribute(cc, 3)); g.computeVertexNormals();
    const n = 50, im = new T.InstancedMesh(g, stdM({ vertexColors: true, roughness: 0.95, flatShading: true }), n); let c = 0;
    scatter(n, 4000, HW + 30, 420, 1100, (x, z) => { const s = 0.55 + r() * 0.9; put(im, c++, x, hAt(x, z) - 6, z, r() * 6.28, s, s * (0.6 + r() * 0.9), s); }); im.count = c; im.castShadow = true; im.receiveShadow = true; sc.add(im);
    const bl = new T.InstancedMesh(rockGeo(), stdM({ color: 0xa8683f, roughness: 0.95, flatShading: true }), 260); c = 0;
    scatter(260, 5000, WALL + 1.5, 70, 950, (x, z) => { const s = 0.5 + r() * r() * 3.4; put(bl, c++, x, hAt(x, z) - s * 0.2, z, r() * 6, s, s * (0.6 + r() * 0.5), s * (0.8 + r() * 0.5)); }); bl.count = c; bl.castShadow = bl.receiveShadow = true; sc.add(bl);
    const col0 = new T.CylinderGeometry(0.3, 0.34, 5.4, 9); col0.translate(0, 2.7, 0); const parts = [col0, new T.SphereGeometry(0.3, 9, 6).translate(0, 5.4, 0)];
    for (const [sx, hy, ah] of [[1, 2.2, 1.9], [-1, 3, 1.5]]) { const arm = new T.CylinderGeometry(0.2, 0.2, 0.9, 8); arm.rotateZ(Math.PI / 2); arm.translate(sx * 0.6, hy, 0); const up = new T.CylinderGeometry(0.2, 0.21, ah, 8); up.translate(sx * 1.0, hy + ah / 2, 0); parts.push(arm, up, new T.SphereGeometry(0.2, 8, 5).translate(sx * 1.0, hy + ah, 0)); }
    const cac = new T.InstancedMesh(mergeGeos(parts), stdM({ color: 0x55803e, roughness: 0.85 }), 150); c = 0;
    scatter(150, 5000, WALL + 3, 130, 950, (x, z) => { if (slope(x, z) > 2.4) return false; const s = 0.7 + r() * 0.8; put(cac, c++, x, hAt(x, z) - 0.2, z, r() * 6, s); }); cac.count = c; cac.castShadow = true; sc.add(cac);
    const sm = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), stdM({ color: 0x7a8040, roughness: 1, flatShading: true }), 320); c = 0;
    scatter(320, 5000, WALL + 1, 95, 900, (x, z) => { if (slope(x, z) > 2.4) return false; const s = 0.5 + r() * 1.2; put(sm, c++, x, hAt(x, z) - 0.3, z, r() * 6, s, s * 0.65, s); }); sm.count = c; sm.castShadow = true; sc.add(sm);
    // a rock arch over the road
    { const f = fr(tr.L * 0.37), ag = new T.TorusGeometry(WALL + 9, 5, 10, 26, Math.PI), ap = ag.attributes.position, ac = new Float32Array(ap.count * 3); for (let q = 0; q < ap.count; q++) { const x = ap.getX(q), y = ap.getY(q), z = ap.getZ(q), k = 0.82 + 0.4 * vnoise(x * 0.25 + 7, y * 0.25 + z); ap.setXYZ(q, x * (0.96 + 0.08 * k), y * k * 0.92, z * k * 1.5); const col = C(0xb86c40).lerp(C(0x7a3c22), 0.5 + 0.5 * Math.sin(y * 0.7)); ac[q * 3] = col.r; ac[q * 3 + 1] = col.g; ac[q * 3 + 2] = col.b; } ag.setAttribute('color', new T.BufferAttribute(ac, 3)); ag.computeVertexNormals();
      const arch = new T.Mesh(ag, stdM({ vertexColors: true, roughness: 0.95, flatShading: true })); arch.position.set(f.x, f.y - 3, f.z); arch.rotation.y = f.th; arch.castShadow = arch.receiveShadow = true; sc.add(arch); }
  }
  if (themeId === 'jungle') {
    // giant trees
    const tk = new T.CylinderGeometry(0.5, 0.95, 20, 9, 8); tk.translate(0, 10, 0); { const p = tk.attributes.position; for (let q = 0; q < p.count; q++) { const y = p.getY(q), a = Math.atan2(p.getZ(q), p.getX(q)), fl = y < 4 ? Math.pow(1 - y / 4, 2) * (1.1 + 0.6 * Math.cos(a * 4)) : 0, k = 1 + fl + 0.08 * Math.sin(y * 1.3 + a * 2); p.setX(q, p.getX(q) * k); p.setZ(q, p.getZ(q) * k); } tk.computeVertexNormals(); }
    const blobs = []; const br2 = rng(99); for (let k = 0; k < 6; k++) { const b = new T.IcosahedronGeometry(1, 1), p = b.attributes.position, a = k / 5 * 6.28, off = k === 5 ? 0 : 3.6, sx = 4.6 + br2() * 2.4, sy = 2.6 + br2() * 1.4, cy = 19 + (k === 5 ? 3 : br2() * 2.4), cc = new Float32Array(p.count * 3);
      for (let q = 0; q < p.count; q++) { const x = p.getX(q), y = p.getY(q), z = p.getZ(q), n = 0.8 + 0.4 * hash2(Math.round(x * 31) + k * 7, Math.round(y * 29 + z * 13)); p.setXYZ(q, Math.cos(a) * off + x * sx * n, cy + y * sy * n, Math.sin(a) * off + z * sx * n); const sh = 0.42 + 0.58 * smooth(-0.9, 0.9, y); cc[q * 3] = 0.2 * sh; cc[q * 3 + 1] = 0.5 * sh; cc[q * 3 + 2] = 0.14 * sh; } b.setAttribute('color', new T.BufferAttribute(cc, 3)); b.computeVertexNormals(); blobs.push(b); }
    const canopyG = mergeGeos(blobs);
    const maxT = 1100, trunks = new T.InstancedMesh(tk, stdM({ map: tex.bark, roughness: 0.95 }), maxT), canopy = new T.InstancedMesh(canopyG, stdM({ vertexColors: true, roughness: 0.85, flatShading: true }), maxT + 80);
    let tc = 0, cc2 = 0; const tint = new T.Color();
    const tree = (x, z, s) => { if (tc >= maxT) return; const y = hAt(x, z) - 0.6, ry = r() * 6.28, sy = s * (0.85 + r() * 0.5); put(trunks, tc++, x, y, z, ry, s, sy, s); put(canopy, cc2, x, y, z, ry, s * (0.9 + r() * 0.3), sy, s * (0.9 + r() * 0.3)); tint.setHSL(0.24 + r() * 0.1, 0.5 + r() * 0.3, 0.42 + r() * 0.2); canopy.setColorAt(cc2++, tint); };
    for (let s = 0; s < tr.L; s += 7) for (const sd2 of [-1, 1]) { if (r() < 0.1) continue; const f = fr(s + r() * 4), off = WALL + 2.6 + r() * r() * 12, p = at(f, sd2 * off); if (dAt(p[0], p[2]) < off - 1.6) continue; tree(p[0], p[2], 0.75 + r() * 0.75); }
    scatter(360, 5000, WALL + 12, 210, 1000, (x, z) => { tree(x, z, 0.8 + r() * 0.9); });
    // branch arches with vines
    const vines = quadBatch(), barkM = stdM({ map: tex.bark, roughness: 0.95 });
    for (let s = 60 + r() * 40; s < tr.L - 40; s += 70 + r() * 50) { const f = fr(s), sgn = r() > 0.5 ? 1 : -1, top = 10.5 + r() * 3; const pts = [[-sgn * (WALL + 3.2), -1], [-sgn * (WALL + 1.4), top * 0.62], [-sgn * 3, top], [sgn * 4, top + 0.6], [sgn * (WALL + 4), top - 2.4]].map(([o, y]) => new T.Vector3(...at(f, o, y)));
      const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 22, 0.5, 7), barkM); tube.castShadow = true; sc.add(tube);
      for (const o of [-5, 0.5, 6]) { const p = at(f, o * sgn, top - 19.5 * 0.42 + 0.6); put(canopy, cc2, p[0], p[1], p[2], r() * 6, 0.42, 0.4, 0.42); tint.setHSL(0.27 + r() * 0.06, 0.6, 0.45); canopy.setColorAt(cc2++, tint); }
      for (let k = 0; k < 6; k++) { const o = -6 + k * 2.4 + r(), hgt = 3.2 + r() * 3.4, p = at(f, o, top - hgt / 2 + 0.3), vi = Math.floor(r() * 1); vines.add(p, [f.rx, 0, f.rz], [0, 1, 0], 2.6, hgt, vi, 1 - hgt / 7.5, 1, 1, false); } }
    trunks.count = tc; canopy.count = cc2; if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true; trunks.castShadow = canopy.castShadow = true; canopy.receiveShadow = true; sc.add(trunks, canopy);
    const vm = vines.mesh(new T.MeshStandardMaterial({ map: tex.vine, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.8 })); vm.castShadow = true; sc.add(vm);
    // ferns and palms
    const [ptrunk, crown] = palmGeo(), nF = 1700, ferns = new T.InstancedMesh(crown, leafMat(), nF); let fc = 0;
    for (let s = 0; s < tr.L && fc < nF - 2; s += 3.1) for (const sd2 of [-1, 1]) { const f = fr(s + r() * 2), off = WALL + 0.9 + r() * 7, p = at(f, sd2 * off), sz = 0.3 + r() * 0.42; put(ferns, fc, p[0], hAt(p[0], p[2]) - 10 * sz * 0.93, p[2], r() * 6.28, sz, sz * 0.95, sz); tint.setHSL(0.25 + r() * 0.1, 0.55, 0.4 + r() * 0.25); ferns.setColorAt(fc++, tint); }
    ferns.count = fc; if (ferns.instanceColor) ferns.instanceColor.needsUpdate = true; ferns.receiveShadow = true; sc.add(ferns);
    const nP = 110, pm1 = new T.InstancedMesh(ptrunk, stdM({ map: tex.bark, roughness: 0.9 }), nP), pm2 = new T.InstancedMesh(crown, leafMat(), nP); let pc = 0;
    scatter(nP, 3000, WALL + 2.5, 60, 950, (x, z) => { const sz = 0.9 + r() * 0.7; put(pm1, pc, x, hAt(x, z) - 0.4, z, r() * 6.28, sz); pm2.setMatrixAt(pc, dummy.matrix); pc++; }); pm1.count = pm2.count = pc; pm1.castShadow = pm2.castShadow = true; sc.add(pm1, pm2);
    // ruins
    const stone = boxBatch(true), sc0 = () => C(0x8a8a7a).lerp(C(0x5f7a48), r() * 0.6).multiplyScalar(0.8 + r() * 0.3);
    for (let s = 180 + r() * 100; s < tr.L - 100; s += 330 + r() * 160) { const f = fr(s); for (const sd2 of [-1, 1]) { const p = at(f, sd2 * (WALL + 2.2)); stone.add(p[0], f.y - 1.5, p[2], 2.2, 8.5 + r() * 3, 2.2, f.th, 4, sc0()); stone.add(p[0], f.y + 7 + r() * 2, p[2], 3, 1.1, 3, f.th, 4, sc0()); } if (r() > 0.4) { const p = at(f, 0, 9.2); stone.add(p[0], p[1], p[2], WALL * 2 + 7, 1.5, 2.6, f.th, 4, sc0()); } }
    scatter(1, 4000, 70, 190, 700, (x, z, d, i) => { if (outsideOf(x, z, i)) return false; const y = hAt(x, z) - 3; for (let k = 0; k < 7; k++) stone.add(x, y + k * 5, z, 62 - k * 8.4, 5, 62 - k * 8.4, 0.4, 5, sc0()); stone.add(x, y + 35, z, 9, 7, 9, 0.4, 5, sc0()); });
    scatter(70, 3000, WALL + 2, 40, 950, (x, z) => { const s = 0.8 + r() * 1.6; stone.add(x, hAt(x, z) - 0.5, z, s * 1.6, s, s * 1.2, r() * 6, 4, sc0()); });
    const stm = stone.mesh(stdM({ map: tex.stone, vertexColors: true, roughness: 0.95 })); stm.castShadow = stm.receiveShadow = true; sc.add(stm);
    // light shafts through the canopy
    const shafts = quadBatch(), sdv = [sd.x, sd.y, sd.z], side2 = new T.Vector3().crossVectors(sd, _up).normalize();
    for (let s = 30; s < tr.L; s += 46 + r() * 50) { const f = fr(s), p = at(f, (r() - 0.5) * HW * 1.6, 0); const len = 26; shafts.add([p[0] + sd.x * len / 2, p[1] + sd.y * len / 2, p[2] + sd.z * len / 2], [side2.x, 0, side2.z], sdv, 3 + r() * 5, len, 0, 0, 1, 1, false); }
    const shm = shafts.mesh(new T.MeshBasicMaterial({ map: tex.shaft, color: C(th.sunCol).multiplyScalar(0.5), transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); shm.renderOrder = 3; sc.add(shm);
  }
  if (th.night) {
    const tokyo = themeId === 'tokyo';
    const fts = [0, 1, 2].map(k => facadeTex(seed * 3 + k, tokyo ? 'tokyo' : 'harbor')); fts.forEach(p => own.push(p[0], p[1]));
    const bb = fts.map(() => boxBatch()), gray = () => C(0xffffff).multiplyScalar(0.55 + r() * 0.5).lerp(C([0x8a7a6a, 0x6a7a8a, 0x8a8a7a][Math.floor(r() * 3)]), r() * 0.4);
    const signs = quadBatch(), shops = quadBatch();
    const vSign = (c, rt, w, h, both) => { const i = Math.floor(r() * 8); signs.add(c, rt, [0, 1, 0], w, h, i / 8 + 0.004, 0.502, (i + 1) / 8 - 0.004, 0.998, both, 1.25); neon.push({ x: c[0], y: c[1], z: c[2], c: C(NEON[i % NEON.length]) }); };
    const hSign = (c, rt, w, h, both) => { const i = Math.floor(r() * 4), j = Math.floor(r() * 4); signs.add(c, rt, [0, 1, 0], w, h, i / 4 + 0.004, 0.5 - (j + 1) / 8 + 0.004, (i + 1) / 4 - 0.004, 0.5 - j / 8 - 0.004, both, 1.15); };
    if (tokyo) {
      const vend = new T.InstancedMesh(new T.BoxGeometry(1, 1.85, 0.75), new T.MeshBasicMaterial({ color: 0xffffff }), 160); let vc = 0; const vcol = [C(0xdff0ff), C(0xff5a4a), C(0x5ab4ff)];
      for (const sd2 of [-1, 1]) { let s = r() * 10; while (s < tr.L - 4) {
        const w = 10 + r() * 15, d = 12 + r() * 14, h = 13 + r() * r() * 62, f = fr(s + w / 2), F = WALL + 4.6, p = at(f, sd2 * (F + d / 2));
        if (dAt(p[0], p[2]) > F + d / 2 - 2.5) {
          bb[Math.floor(r() * 3)].add(p[0], f.y - 3, p[2], w, h + 3, d, f.th, 14, gray());
          const tow = [-sd2 * f.rx, 0, -sd2 * f.rz], alongV = [Math.sin(f.th) * sd2, 0, Math.cos(f.th) * sd2];
          const nS = Math.max(1, Math.round(w / 5.5)); for (let k = 0; k < nS; k++) { const cpos = at(fr(s + (k + 0.5) * w / nS), sd2 * (F - 0.07), 1.86), i = Math.floor(r() * 8); shops.add(cpos, alongV, [0, 1, 0], w / nS - 0.25, 3.4, i / 8, 0, (i + 1) / 8, 1, false, 0.8); }
          if (r() < 0.7) hSign(at(f, sd2 * (F - 0.12), 4.6 + r() * 2.6), alongV, Math.min(w - 1, 4 + r() * 4), 1.3 + r() * 0.7, false);
          const nb = r() < 0.8 ? 1 + Math.floor(r() * 2) : 0; for (let k = 0; k < nb; k++) { const ww = 1.1 + r() * 0.5, hh = Math.min(h - 5, 4.5 + r() * 3.5); if (hh < 3) continue; vSign(at(fr(s + w * (0.2 + 0.6 * r())), sd2 * (F - ww / 2 - 0.25), 4.6 + hh / 2 + r() * Math.max(0, h - hh - 7) * 0.5), tow, ww, hh, true); }
          if (h < 30 && r() < 0.28) hSign(at(f, sd2 * (F + 1), h + 2.8), alongV, 9, 4.4, false);
          if (r() < 0.5) bb[0].add(p[0], f.y + h, p[2], 3 + r() * 3, 2 + r() * 2.5, 3 + r() * 3, f.th, 14, gray());
          if (r() < 0.4 && vc < 160) { const vp = at(fr(s + w * r()), sd2 * (F - 0.6), 0.16 + 0.92); put(vend, vc, vp[0], vp[1], vp[2], f.th + (sd2 > 0 ? -Math.PI / 2 : Math.PI / 2), 1); vend.setColorAt(vc++, vcol[Math.floor(r() * 3)]); }
        }
        s += w + (r() < 0.22 ? 2.5 + r() * 3 : 0.35);
      } }
      vend.count = vc; if (vend.instanceColor) vend.instanceColor.needsUpdate = true; sc.add(vend);
      scatter(170, 6000, WALL + 36, 260, 1100, (x, z, d) => { const w = 18 + r() * 24, h = 40 + r() * r() * 130; bb[Math.floor(r() * 3)].add(x, hAt(x, z) - 3, z, w, h, w * (0.7 + r() * 0.6), r() * 6.28, 14, gray()); if (h > 110) glows.push([x, h, z, 1, 0.15, 0.1, 9]); if (r() < 0.3 && d < 150) { const a = r() * 6.28; hSign([x + Math.cos(a) * 0.1, h * 0.8, z], [Math.cos(a), 0, Math.sin(a)], 14, 7, true); } });
      scatter(80, 6000, 270, 1000, 1300, (x, z) => { const w = 30 + r() * 34, h = 80 + r() * 190; bb[Math.floor(r() * 3)].add(x, -4, z, w, h, w, r() * 6.28, 16, gray()); glows.push([x, h, z, 1, 0.15, 0.1, 12]); });
      // lantern strings
      const lant = new T.InstancedMesh(new T.SphereGeometry(0.42, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(1.7, 0.5, 0.2) }), 420), wires = []; let lc = 0;
      for (let s = 50 + r() * 30; s < tr.L - 20 && lc < 410; s += 55 + r() * 60) { const f = fr(s), n = 9; let prev = null; for (let k = 0; k <= n; k++) { const t = k / n, p = at(f, (t - 0.5) * 2 * (WALL + 4.4), 8.6 - Math.sin(t * Math.PI) * 1.5); if (prev) wires.push(...prev, ...p); prev = p; if (k > 0 && k < n) { put(lant, lc++, p[0], p[1] - 0.45, p[2], 0, 1, 1.25, 1); if (k % 3 === 1) glows.push([p[0], p[1] - 0.45, p[2], 1, 0.4, 0.15, 3.5]); } } neon.push({ x: f.x, y: f.y + 7.4, z: f.z, c: C(0xff7a30) }); }
      lant.count = lc; sc.add(lant);
      // utility poles and wires
      const poleG = mergeGeos([new T.CylinderGeometry(0.13, 0.17, 9.4, 6).translate(0, 4.7, 0), new T.BoxGeometry(2.2, 0.12, 0.12).translate(0, 8.6, 0), new T.BoxGeometry(1.6, 0.1, 0.1).translate(0, 7.8, 0), new T.CylinderGeometry(0.28, 0.28, 0.8, 8).translate(0.35, 7.1, 0)]);
      const nPo = Math.floor(tr.L / 34), poles = new T.InstancedMesh(poleG, stdM({ color: 0x4c4c50, roughness: 0.8 }), nPo); let prevT = null;
      for (let k = 0; k <= nPo; k++) { const f = fr((k % nPo) * tr.L / nPo), p = at(f, WALL + 1.2, 0.16); if (k < nPo) put(poles, k, p[0], p[1], p[2], f.th + Math.PI / 2, 1); const tops = [-1, 0, 1].map(o => at(f, WALL + 1.2 + o * 0.95, 8.75)); if (prevT) for (let q = 0; q < 3; q++) { const a = prevT[q], b = tops[q], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.7, (a[2] + b[2]) / 2]; wires.push(...a, ...m, ...m, ...b); } prevT = tops; }
      sc.add(poles); const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wires, 3)); sc.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0x0c0c10 })));
      // overhead sign gantries and crossings
      const gm = stdM({ color: 0x3a3b40, metalness: 0.6, roughness: 0.5 });
      for (let s = 220; s < tr.L - 100; s += 520) { const f = fr(s); for (const sd2 of [-1, 1]) { const p = at(f, sd2 * (WALL + 0.6), 3.6); const post = new T.Mesh(new T.BoxGeometry(0.35, 7.2, 0.35), gm); post.position.set(p[0], p[1], p[2]); sc.add(post); } const bp = at(f, 0, 7.3), beam = new T.Mesh(new T.BoxGeometry((WALL + 0.8) * 2, 0.4, 0.4), gm); beam.position.set(bp[0], bp[1], bp[2]); beam.rotation.y = f.th; sc.add(beam); for (const o of [-4.2, 4.2]) hSign(at(f, o, 8.6), [-f.rx, 0, -f.rz], 7, 2.3, true); }
      const cross = quadBatch(); for (let s = 130; s < tr.L - 60; s += 250 + r() * 60) { const f = fr(s); cross.add(at(f, 0, 0.045), [-f.rx, 0, -f.rz], [Math.sin(f.th), f.sl, Math.cos(f.th)], HW * 1.86, 4.2, 0, 0, 1, 1, false); }
      const cm = cross.mesh(new T.MeshStandardMaterial({ map: tex.crossing, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false })); cm.receiveShadow = true; sc.add(cm);
      // a far red-and-white lattice tower
      scatter(1, 3000, 420, 800, 1100, (x, z) => { const tw = new T.Mesh(new T.ConeGeometry(34, 330, 4, 9, true), new T.MeshBasicMaterial({ color: new T.Color(1.8, 0.5, 0.2), wireframe: true, fog: false })); tw.position.set(x, 160, z); sc.add(tw); for (let k = 0; k < 6; k++) glows.push([x, 60 + k * 52, z, 1, 0.35, 0.15, 26 - k * 3]); });
      // rain
      const nR = reduceMotion ? 300 : 1100, rp = new Float32Array(nR * 6), ro = new Float32Array(nR * 3); for (let k = 0; k < nR * 3; k++) ro[k] = r();
      const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3)); const rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: 0xaab8e8, transparent: true, opacity: 0.3, depthWrite: false })); rain.frustumCulled = false; sc.add(rain); let rt = 0;
      updaters.push((dt, cam, pv) => { rt += dt; const fx = Math.sin(pv.h), fz = Math.cos(pv.h), sl = -pv.v * 0.016; for (let k = 0; k < nR; k++) { const x = cam.x + fx * 16 + (ro[k * 3] - 0.5) * 46, z = cam.z + fz * 16 + (ro[k * 3 + 2] - 0.5) * 46, y = cam.y - 6 + ((ro[k * 3 + 1] * 24 - rt * 26) % 24 + 24) % 24; rp[k * 6] = x; rp[k * 6 + 1] = y; rp[k * 6 + 2] = z; rp[k * 6 + 3] = x + fx * sl; rp[k * 6 + 4] = y + 0.9; rp[k * 6 + 5] = z + fz * sl; } rg.attributes.position.needsUpdate = true; });
    } else {
      // harbor: warehouses, container stacks, cranes, water
      const wn = tex.water.clone(); wn.repeat.set(300, 300); wn.needsUpdate = true; own.push(wn);
      const water = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.MeshPhysicalMaterial({ color: 0x0a1626, roughness: 0.12, metalness: 0.3, normalMap: wn, normalScale: new T.Vector2(0.4, 0.4), envMapIntensity: 2 })); water.rotation.x = -Math.PI / 2; water.position.y = seaY; sc.add(water);
      updaters.push(dt => { wn.offset.x += dt * 0.01; wn.offset.y += dt * 0.016; });
      scatter(210, 7000, HW + 24, 430, 1200, (x, z, d, i) => { const y = hAt(x, z); if (y < seaY + 0.5) return false; const w = 18 + r() * 26, h = 22 + r() * (d < 90 ? 50 : 150); bb[Math.floor(r() * 3)].add(x, y - 2, z, w, h, w * (0.7 + r() * 0.6), r() * 6.28, 16, gray()); if (h > 120) glows.push([x, y + h, z, 1, 0.15, 0.1, 10]); if (r() < 0.25 && d < 160) { const a = r() * 6.28; hSign([x, y + h * 0.75, z], [Math.cos(a), 0, Math.sin(a)], 16, 8, true); neon.push({ x, y: y + h * 0.6, z, c: C(NEON[Math.floor(r() * 6)]) }); } });
      const cont = boxBatch(true), ccol = [0xb3362c, 0x2c5fa8, 0x2f7d4f, 0xc7782a, 0x8a8f96, 0xd0b23a];
      for (let s = 0; s < tr.L; s += 15) { const f = fr(s); for (const sd2 of [-1, 1]) { if (r() < 0.5) continue; const off = WALL + 5 + r() * 12, p = at(f, sd2 * off), y = hAt(p[0], p[2]); if (y < seaY + 0.6 || dAt(p[0], p[2]) < off - 2) continue; const n = 1 + Math.floor(r() * r() * 4.5), rot = f.th + (r() - 0.5) * 0.2; for (let k = 0; k < n; k++) cont.add(p[0], y - 0.3 + k * 2.6, p[2], 2.5, 2.6, 12.2, rot + (r() - 0.5) * 0.06, 12.2, C(ccol[Math.floor(r() * 6)]).multiplyScalar(0.7 + r() * 0.4)); } }
      const cm = cont.mesh(stdM({ map: tex.container, vertexColors: true, roughness: 0.6, metalness: 0.3 })); cm.castShadow = cm.receiveShadow = true; sc.add(cm);
      const crane = boxBatch(true), yel = C(0xd9a520); let nc = 0;
      for (let s = 120; s < tr.L && nc < 7; s += 300 + r() * 120) { const f = fr(s), out = outsideOf(f.x + f.rx * 40, f.z + f.rz * 40, Math.floor(s / tr.ds) % tr.M) ? 1 : -1, p = at(f, out * (WALL + 34)); const y = Math.max(hAt(p[0], p[2]), seaY) - 1; if (dAt(p[0], p[2]) < WALL + 28) continue; nc++;
        for (const [lx, lz] of [[-9, -7], [9, -7], [-9, 7], [9, 7]]) crane.add(p[0] + Math.cos(f.th) * lx + Math.sin(f.th) * lz, y, p[2] - Math.sin(f.th) * lx + Math.cos(f.th) * lz, 1.6, 44, 1.6, f.th, 8, yel);
        crane.add(p[0], y + 44, p[2], 21, 3, 17, f.th, 8, yel); const bq = at(f, out * (WALL + 34 + 16), 0); crane.add(bq[0], y + 47, bq[2], 64, 3.4, 4, f.th, 8, yel); crane.add(p[0], y + 47, p[2], 7, 9, 7, f.th, 8, C(0xe8e8e8));
        glows.push([p[0], y + 58, p[2], 1, 0.15, 0.1, 10], [bq[0], y + 46, bq[2], 1, 0.95, 0.8, 16]); neon.push({ x: bq[0], y: y + 30, z: bq[2], c: C(0xfff0d0) }); }
      const crm = crane.mesh(stdM({ map: tex.container, vertexColors: true, roughness: 0.6, metalness: 0.4 })); crm.castShadow = true; sc.add(crm);
      for (let s = 150; s < tr.L - 60; s += 310) { const f = fr(s); const col = (s / 310 | 0) % 2 ? 0xff2d95 : 0x38e0ff; const arch = new T.Mesh(new T.TorusGeometry(WALL + 0.5, 0.3, 8, 40, Math.PI), new T.MeshBasicMaterial({ color: C(col).multiplyScalar(1.8) })); arch.position.set(f.x, f.y, f.z); arch.rotation.y = f.th; sc.add(arch); neon.push({ x: f.x, y: f.y + 8, z: f.z, c: C(col) }); }
    }
    bb.forEach((b, k) => { if (!b.n) return; const m = b.mesh(stdM({ map: fts[k][0], emissiveMap: fts[k][1], emissive: 0xffffff, emissiveIntensity: tokyo ? 0.75 : 1.3, vertexColors: true, roughness: 0.55, metalness: 0.25 })); m.receiveShadow = true; sc.add(m); });
    if (signs.n) sc.add(signs.mesh(new T.MeshBasicMaterial({ map: tex.signs, vertexColors: true })));
    if (shops.n) sc.add(shops.mesh(new T.MeshBasicMaterial({ map: tex.shops, vertexColors: true })));
    // street lamps with light pools
    const lampG = mergeGeos([new T.CylinderGeometry(0.1, 0.15, 8.6, 6).translate(0, 4.3, 0), new T.BoxGeometry(2.6, 0.12, 0.14).translate(1.2, 8.6, 0), new T.BoxGeometry(0.9, 0.14, 0.34).translate(2.3, 8.5, 0)]);
    const lamps = [], every = tokyo ? 40 : 46; for (let s = 0; s < tr.L - every / 2; s += every) for (const sd2 of [-1, 1]) lamps.push([s + (sd2 > 0 ? every / 2 : 0), sd2]);
    const pm = new T.InstancedMesh(lampG, stdM({ color: 0x55565c, metalness: 0.8, roughness: 0.4 }), lamps.length), lo = tokyo ? WALL + 0.7 : WALL + 0.8;
    const disc = new T.InstancedMesh(new T.CircleGeometry(tokyo ? 7 : 8, 20), new T.MeshBasicMaterial({ map: tex.smoke, color: tokyo ? 0xffc890 : 0xffb46a, transparent: true, opacity: tokyo ? 0.13 : 0.24, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), lamps.length);
    lamps.forEach(([s, sd2], k) => { const f = fr(s), p = at(f, sd2 * lo, tokyo ? 0.16 : 0); put(pm, k, p[0], p[1], p[2], f.th + (sd2 > 0 ? Math.PI : 0), 1); const hp = at(f, sd2 * (lo - 2.3), 8.4); glows.push([hp[0], hp[1], hp[2], tokyo ? 0.5 : 1, tokyo ? 0.41 : 0.82, tokyo ? 0.28 : 0.55, 9]); const dp = at(f, sd2 * (lo - 3.4), 0.07); put(disc, k, dp[0], dp[1], dp[2], 0, 1, 1, 1, -Math.PI / 2); });
    sc.add(pm, disc);
    // two coloured lights that hop between the nearest neon signs
    if (hiQ && neon.length) { const L1 = new T.PointLight(0xff2d95, 0, 46, 1.6), L2 = new T.PointLight(0x38e0ff, 0, 46, 1.6); sc.add(L1, L2); let tAcc = 1; const tg1 = { p: new T.Vector3(), c: new T.Color() }, tg2 = { p: new T.Vector3(), c: new T.Color() };
      updaters.push((dt, cam, pv) => { tAcc += dt; if (tAcc > 0.25) { tAcc = 0; let b1 = null, b2 = null, d1 = 1e9, d2 = 1e9; const ax = pv.x + Math.sin(pv.h) * 14, az = pv.z + Math.cos(pv.h) * 14; for (const n of neon) { const d = (n.x - ax) * (n.x - ax) + (n.z - az) * (n.z - az); if (d < d1) { d2 = d1; b2 = b1; d1 = d; b1 = n; } else if (d < d2) { d2 = d; b2 = n; } } if (b1) { tg1.p.set(b1.x, Math.min(b1.y, pv.y + 7), b1.z); tg1.c.copy(b1.c); } if (b2) { tg2.p.set(b2.x, Math.min(b2.y, pv.y + 7), b2.z); tg2.c.copy(b2.c); } }
        const k = Math.min(1, dt * 5); L1.position.lerp(tg1.p, k); L1.color.lerp(tg1.c, k); L2.position.lerp(tg2.p, k); L2.color.lerp(tg2.c, k); L1.intensity = L2.intensity = tokyo ? 210 : 380; }); }
  }
  // ---- roadside furniture for the open tracks
  if (!th.dense) {
    const nD = Math.floor(tr.L / 26) * 2, del = new T.InstancedMesh(new T.BoxGeometry(0.1, 0.95, 0.14), stdM({ color: 0xf2f2f2, roughness: 0.6, emissive: th.night ? 0xff5030 : 0x000000, emissiveIntensity: 0.6 }), nD);
    for (let k = 0; k < nD; k++) { const f = fr((k >> 1) * 26 + 6), p = at(f, (k & 1 ? 1 : -1) * (HW + 2.1), 0.35); put(del, k, p[0], p[1], p[2], f.th, 1); } sc.add(del);
    const ads = quadBatch(); for (let s = 90; s < tr.L - 40; s += 170 + r() * 80) { const sd2 = r() > 0.5 ? 1 : -1, i0 = Math.floor(r() * 8); for (let k = 0; k < 6; k++) { const f = fr(s + k * 4 + 2), i = (i0 + (k >> 1)) % 8; ads.add(at(f, sd2 * (WALL - 0.5), 1.0), [Math.sin(f.th) * sd2, 0, Math.cos(f.th) * sd2], [0, 1, 0], 4, 1.15, i / 8 + (k & 1) * 0.0625, 0, i / 8 + 0.0625 + (k & 1) * 0.0625, 1, false); } }
    if (ads.n) { const am = ads.mesh(stdM({ map: tex.ads, roughness: 0.5, emissive: 0xffffff, emissiveMap: tex.ads, emissiveIntensity: th.night ? 0.9 : 0.05 })); am.castShadow = true; sc.add(am); }
  }
  // ---- drifting motes: dust, pollen
  if (themeId === 'jungle' || themeId === 'canyon') { const nM = 260, mp = new Float32Array(nM * 3), mo = new Float32Array(nM * 3); for (let k = 0; k < nM * 3; k++) mo[k] = r(); const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(mp, 3));
    const motes = new T.Points(mg, new T.PointsMaterial({ size: themeId === 'jungle' ? 0.16 : 0.1, map: tex.glow, color: themeId === 'jungle' ? 0xf4ffb0 : 0xffe2b8, transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false })); motes.frustumCulled = false; sc.add(motes); let mt = 0;
    updaters.push((dt, cam) => { mt += dt; for (let k = 0; k < nM; k++) { const w = 60; mp[k * 3] = cam.x + ((mo[k * 3] * w + Math.sin(mt * 0.3 + k) * 2 - cam.x) % w + w) % w - w / 2; mp[k * 3 + 1] = cam.y - 3 + ((mo[k * 3 + 1] * 14 + mt * 0.25) % 14); mp[k * 3 + 2] = cam.z + ((mo[k * 3 + 2] * w - cam.z) % w + w) % w - w / 2; } mg.attributes.position.needsUpdate = true; }); }
  // ---- start gantry
  {
    const f = fr(0); const grp = new T.Group(); grp.position.set(f.x, f.y, f.z); grp.rotation.y = f.th;
    const pm = stdM({ color: 0x2a2b30, metalness: 0.6, roughness: 0.4 });
    for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(0.8, 9.4, 0.8), pm); p.position.set(s * (WALL + 0.6), 4.7, 0); p.castShadow = true; grp.add(p); const tr2 = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 3), pm); tr2.position.set(s * (WALL + 0.6), 7.4, 0); grp.add(tr2); }
    const ban = new T.Mesh(new T.BoxGeometry((WALL + 1) * 2, 1.9, 0.5), [pm, pm, pm, pm, stdM({ map: tex.banner, emissive: 0xffffff, emissiveMap: tex.banner, emissiveIntensity: th.night ? 1.1 : 0.15 }), stdM({ map: tex.banner })]);
    ban.position.y = 8.4; ban.castShadow = true; grp.add(ban);
    const lt = cvTex(256, 32, (g, w, h) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#eee'; g.fillRect(i * 8, j * 8, 8, 8); } }, false); own.push(lt);
    const line = new T.Mesh(new T.PlaneGeometry(HW * 2, 1.6), stdM({ map: lt, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3 })); line.rotation.x = -Math.PI / 2; line.position.y = 0.04; line.receiveShadow = true; grp.add(line);
    sc.add(grp);
  }
  // ---- ramps: pick low-curvature spots
  const ramps = [];
  { const cand = []; for (let s = 260; s < tr.L - 200; s += 20) { let mk = 0; for (let q = -40; q <= 60; q += 10) mk = Math.max(mk, Math.abs(frame(tr, s + q).k)); cand.push([mk, s]); } cand.sort((a, b) => a[0] - b[0]);
    const rw = Math.min(8, HW * 0.9);
    for (const [, s] of cand) { if (ramps.length >= 3) break; if (ramps.some(rp => Math.abs(rp.s - s) < 400)) continue; if (themeId === 'canyon' && Math.abs(s - tr.L * 0.37) < 90) continue; ramps.push({ s, x: (ramps.length % 2 ? -1 : 1) * (HW - rw / 2 - 1), w: rw, len: 13, h: 1.9 }); }
    ramps.forEach(rp => { const pos = [], uv = [];
      const P0 = frame(tr, rp.s), p0 = [P0.x, P0.y, P0.z, P0.rx, P0.rz]; const P1 = frame(tr, rp.s + rp.len), p1 = [P1.x, P1.y, P1.z, P1.rx, P1.rz];
      const pt = (p, o, y) => [p[0] + p[3] * o, p[1] + y, p[2] + p[4] * o];
      const a = pt(p0, rp.x - rp.w / 2, 0.02), b = pt(p0, rp.x + rp.w / 2, 0.02), c = pt(p1, rp.x - rp.w / 2, rp.h), d = pt(p1, rp.x + rp.w / 2, rp.h), e = pt(p1, rp.x - rp.w / 2, 0), fq = pt(p1, rp.x + rp.w / 2, 0);
      const tri = (A, B, Cc, ua, ub, uc) => { pos.push(...A, ...B, ...Cc); uv.push(...ua, ...ub, ...uc); };
      tri(a, c, b, [0, 0], [0, 1], [1, 0]); tri(b, c, d, [1, 0], [0, 1], [1, 1]);
      tri(c, e, d, [0, 0], [0, 0], [0, 0]); tri(d, e, fq, [0, 0], [0, 0], [0, 0]);
      tri(a, e, c, [0, 0], [0, 0], [0, 0]); tri(b, d, fq, [0, 0], [0, 0], [0, 0]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      const m = new T.Mesh(g, stdM({ map: tex.chevron, roughness: 0.6, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: tex.chevron, emissiveIntensity: th.night ? 0.55 : 0 })); m.castShadow = true; m.receiveShadow = true; sc.add(m); });
  }
  // ---- nitro pickups
  const pickups = []; const pg = new T.CylinderGeometry(0.45, 0.45, 1.3, 14); const pmat = stdM({ color: 0x1b8cff, emissive: 0x38e0ff, emissiveIntensity: 2.2, metalness: 0.5, roughness: 0.3 });
  for (let k = 0; k < 14; k++) { const s = 180 + (tr.L - 260) * k / 14 + r() * 40; const x = (Math.floor(r() * 4) - 1.5) * HW * 0.5; if (ramps.some(rp => Math.abs(rp.s - s) < 30)) continue; const m = new T.Mesh(pg, pmat); const f = frame(tr, s); m.position.set(f.x + f.rx * x, f.y + 1.2, f.z + f.rz * x); m.rotation.z = 0.4; sc.add(m); pickups.push({ s, x, m, t: 0 }); glows.push([m.position.x, m.position.y, m.position.z, 0.2, 0.8, 1, 4]); }
  if (glows.length) { const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.Float32BufferAttribute(glows.flatMap(g => g.slice(0, 3)), 3)); gp.setAttribute('color', new T.Float32BufferAttribute(glows.flatMap(g => g.slice(3, 6)), 3));
    sc.add(new T.Points(gp, new T.PointsMaterial({ size: th.rain ? 5 : th.night ? 8 : 4, map: tex.glow, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true }))); }
  return { sc, tr, th, themeId, sky: skyMat, env, sunLight: sun, sunDir: sd, ramps, pickups, hAt, scene: sc, own, update(dt, cam, pv) { skyMat.uniforms.time.value += dt; for (const u of updaters) u(dt, cam, pv); } };
}
/* ---------------- particles ---------------- */
class Puffs {
  constructor(sc, n, color, add) {
    this.n = n; this.i = 0; this.p = [];
    this.geo = new T.BufferGeometry(); this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3);
    this.geo.setAttribute('position', new T.BufferAttribute(this.pos, 3)); this.geo.setAttribute('color', new T.BufferAttribute(this.col, 3));
    this.mat = new T.PointsMaterial({ size: add ? 0.5 : 2.6, map: add ? tex.glow : tex.smoke, vertexColors: true, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, opacity: add ? 1 : 0.55 });
    this.pts = new T.Points(this.geo, this.mat); this.pts.frustumCulled = false; sc.add(this.pts);
    this.base = new T.Color(color);
    for (let k = 0; k < n; k++) this.p.push({ life: 0, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, max: 1 });
  }
  emit(x, y, z, vx, vy, vz, life) { const q = this.p[this.i]; this.i = (this.i + 1) % this.n; Object.assign(q, { x, y, z, vx, vy, vz, life, max: life }); }
  update(dt, grav = 0) { for (let k = 0; k < this.n; k++) { const q = this.p[k]; if (q.life > 0) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= grav * dt; } const a = q.life > 0 ? q.life / q.max : 0; this.pos[k * 3] = q.x; this.pos[k * 3 + 1] = q.life > 0 ? q.y : -9999; this.pos[k * 3 + 2] = q.z; this.col[k * 3] = this.base.r * a; this.col[k * 3 + 1] = this.base.g * a; this.col[k * 3 + 2] = this.base.b * a; } this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true; }
}

/* ---------------- audio ---------------- */
const audio = { ctx: null };
function audioInit() {
  if (audio.ctx || !save.settings.sound) { if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume(); return; }
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); audio.ctx = ctx;
    const master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination); audio.master = master;
    const eng = ctx.createGain(); eng.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 4;
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; const o2 = ctx.createOscillator(); o2.type = 'square'; const o3 = ctx.createOscillator(); o3.type = 'sawtooth';
    const g2 = ctx.createGain(); g2.gain.value = 0.4; const g3 = ctx.createGain(); g3.gain.value = 0.25;
    o1.connect(lp); o2.connect(g2).connect(lp); o3.connect(g3).connect(lp); lp.connect(eng).connect(master); [o1, o2, o3].forEach(o => o.start());
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource(); wind.buffer = nb; wind.loop = true; const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 800; const wg = ctx.createGain(); wg.gain.value = 0; wind.connect(wf).connect(wg).connect(master); wind.start();
    const sk = ctx.createBufferSource(); sk.buffer = nb; sk.loop = true; const sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 2400; sf.Q.value = 3; const sg = ctx.createGain(); sg.gain.value = 0; sk.connect(sf).connect(sg).connect(master); sk.start();
    Object.assign(audio, { eng, lp, o1, o2, o3, wg, wf, sg, nb });
  } catch (e) { audio.ctx = null; }
}
function audioUpdate(c, on) { try { audioUpdate0(c, on); } catch (e) {} }
function audioUpdate0(c, on) {
  if (!audio.ctx || !audio.o1) return; const t = audio.ctx.currentTime;
  const live = on && save.settings.sound;
  const rpm = c ? c.rpm : 900; const f = 28 + rpm / 60 * 0.9;
  audio.o1.frequency.setTargetAtTime(f, t, 0.03); audio.o2.frequency.setTargetAtTime(f * 0.5, t, 0.03); audio.o3.frequency.setTargetAtTime(f * 1.505, t, 0.03);
  audio.lp.frequency.setTargetAtTime(500 + rpm * 0.25 + (c && c.nosOn ? 900 : 0), t, 0.05);
  audio.eng.gain.setTargetAtTime(live ? 0.16 + (c ? c.thr * 0.12 : 0) : 0, t, 0.08);
  audio.wg.gain.setTargetAtTime(live && c ? Math.min(0.25, Math.abs(c.v) / 300 + (c.nosOn ? 0.12 : 0)) : 0, t, 0.1);
  audio.wf.frequency.setTargetAtTime(400 + (c ? Math.abs(c.v) * 20 : 0), t, 0.1);
  audio.sg.gain.setTargetAtTime(live && c && c.skid > 0.2 && !c.air ? 0.08 * c.skid : 0, t, 0.05);
}
function sfx(kind) { try { sfx0(kind); } catch (e) {} }
function sfx0(kind) {
  if (!audio.ctx || !save.settings.sound) return; const ctx = audio.ctx, t = ctx.currentTime;
  if (kind === 'crash' || kind === 'takedown') { const s = ctx.createBufferSource(); s.buffer = audio.nb; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'crash' ? 900 : 1600; const g = ctx.createGain(); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); s.connect(f).connect(g).connect(audio.master); s.start(t); s.stop(t + 0.7); }
  if (kind === 'beep' || kind === 'go' || kind === 'pickup' || kind === 'nitro') { const o = ctx.createOscillator(); o.type = kind === 'nitro' ? 'sawtooth' : 'sine'; const g = ctx.createGain(); const fr = kind === 'go' ? 880 : kind === 'pickup' ? 1320 : kind === 'nitro' ? 160 : 440; o.frequency.setValueAtTime(fr, t); if (kind === 'pickup') o.frequency.exponentialRampToValueAtTime(2200, t + 0.15); if (kind === 'nitro') o.frequency.exponentialRampToValueAtTime(60, t + 0.5); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + (kind === 'go' ? 0.6 : 0.3)); o.connect(g).connect(audio.master); o.start(t); o.stop(t + 0.7); }
}

/* ---------------- input ---------------- */
let padsOk = true;
const keys = {}; const touch = { left: 0, right: 0, brake: 0, drift: 0, nitro: 0 };
addEventListener('keydown', e => {
  if (!root.isConnected) return;
  if (e.code === 'Escape' && state.mode === 'race') e.preventDefault();
  keys[e.code] = true;
  if (state.mode === 'race' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if ((e.code === 'Escape' || e.code === 'KeyP') && state.mode === 'race') togglePause();
  if (e.code === 'KeyC' && state.mode === 'race') { const order = ['chase', 'far', 'hood']; save.settings.camera = order[(order.indexOf(save.settings.camera) + 1) % 3]; persist(); syncSettings(); }
  if (e.code === 'KeyR' && state.mode === 'race' && race && race.player && !race.player.wreck) { race.player.x = 0; race.player.yaw = 0; race.player.vl = 0; race.player.v = Math.max(race.player.v, 15); }
  touchMode = false; root.classList.remove('dl-touch-on');
}, true);
addEventListener('keyup', e => { keys[e.code] = false; });
root.querySelectorAll('[data-touch]').forEach(b => {
  const k = b.dataset.touch;
  const on = e => { e.preventDefault(); touch[k] = 1; b.classList.add('on'); audioInit(); };
  const off = e => { e.preventDefault(); touch[k] = 0; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
});
root.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touchMode) { touchMode = true; resize(); } audioInit(); });
function readInput() {
  const k = keys; let steer = 0, thr = 0, brk = 0, drift = 0, nitro = 0;
  if (k.ArrowLeft || k.KeyA || touch.left) steer -= 1;
  if (k.ArrowRight || k.KeyD || touch.right) steer += 1;
  if (k.ArrowUp || k.KeyW) thr = 1;
  if (k.ArrowDown || k.KeyS || touch.brake) brk = 1;
  if (k.Space || touch.drift) drift = 1;
  if (k.ShiftLeft || k.ShiftRight || k.KeyN || k.KeyX || touch.nitro) nitro = 1;
  let pads = [];
  if (padsOk) { try { pads = navigator.getGamepads ? navigator.getGamepads() || [] : []; } catch (e) { padsOk = false; } }
  for (const p of pads) { if (!p) continue; const ax = p.axes[0] || 0; if (Math.abs(ax) > 0.15) steer = ax; const b = i => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.3); if (b(7)) thr = Math.max(thr, p.buttons[7].value || 1); if (b(6)) brk = 1; if (b(2) || b(5)) drift = 1; if (b(0) || b(4)) nitro = 1; if (b(9) && !readInput.lastStart && state.mode === 'race') togglePause(); readInput.lastStart = b(9); }
  if (save.settings.autoAccel && !brk) thr = Math.max(thr, 1);
  return { steer: clamp(steer, -1, 1), thr, brk, drift, nitro };
}

/* ---------------- race ---------------- */
let race = null;
const state = { mode: 'menu', panel: 'title', paused: false, garageIdx: 0, chapter: 0, event: null, prevPanel: 'title' };
function makeRacer(w, def, color, isPlayer, spec, opts = {}) {
  const mesh = buildCar(def, color, Object.assign({ night: !!w.th.night }, opts)); w.sc.add(mesh);
  return { mesh, def, spec, isPlayer, s: 0, x: 0, yaw: 0, v: 0, y: 0, vy: 0, air: false, steer: 0, nos: isPlayer ? 0.35 : 0, nosOn: false, dist: 0, lap: 0, finished: false, finishT: 0, wreck: 0, ghost: 0, slip: 0, roll: 0, pitch: 0, rpm: 900, gear: 1, thr: 0, skid: 0, wheelRot: 0, skill: 1, laneT: 0, laneX: 0, rampY: 0, takedowns: 0, best: Infinity, lapStart: 0, tumble: 0, name: opts.name || def.name, brk: 0, lastHit: 0, noseT: 0, vl: 0, draft: 0, spin: 0, driftT: 0, rollV: 0, pitchV: 0, heave: 0, heaveV: 0, rate: 0, along: 0 };
}
const AI_NAMES = ['Vex', 'Moreau', 'Kato', 'Lindqvist', 'Ruiz', 'Okafor', 'Brandt', 'Sato', 'Novak', 'Ferro', 'Adeyemi'];
function startEvent(ev) {
  state.event = ev; audioInit();
  if (world) { disposeWorld(world); }
  world = buildWorld(ev.seed, ev.theme);
  renderer.toneMappingExposure = world.th.exposure; setBloom(world.th.bloom);
  const w = world, tr = w.tr, ch = CHAPTERS[ev.ch] || null;
  const pdef = CAR[save.car], pspec = carSpec(save.car), own = save.owned[save.car] || { paint: 0 };
  const player = makeRacer(w, pdef, pdef.paints[own.paint || 0], true, pspec, { name: 'You' });
  const racers = [player];
  const r = rng(ev.seed * 101 + Date.now() % 1000);
  const aiBase = ev.quick ? pspec.top * 0.86 : (ch.ai + ev.idx * 1.1);
  let nAI = ev.type === 'time' ? 0 : ev.type === 'duel' ? 1 : (ev.ai || 5);
  for (let k = 0; k < nAI; k++) {
    const di = clamp(Math.floor((aiBase - 55) / 9) + Math.floor(r() * 2), 0, CARS.length - 1);
    const d = CARS[di]; const col = d.paints[Math.floor(r() * d.paints.length)];
    const skill = ev.type === 'duel' ? 1.04 : ev.type === 'takedown' ? 0.86 + r() * 0.08 : 0.92 + r() * 0.1 - (k === 0 ? 0 : 0.0);
    const top = aiBase * skill;
    const c = makeRacer(w, d, col, false, { top, acc: 8 + top / 10, grip: 1.08, nosCap: 1 }, { stripe: r() > 0.5 ? '#ffffff' : null, name: AI_NAMES[(k + ev.seed) % AI_NAMES.length] });
    c.skill = skill; c.laneX = (r() - 0.5) * HW * 1.2; racers.push(c);
  }
  // grid
  const order = racers.slice(1).concat([player]).reverse(); // player at back-ish? place player in middle for race
  const grid = ev.type === 'race' ? racers.slice(1, 1 + Math.ceil(nAI / 2)).concat([player], racers.slice(1 + Math.ceil(nAI / 2))) : racers;
  grid.forEach((c, i) => { c.dist = -(9 + Math.floor(i / 2) * 9); c.x = (i % 2 ? 1 : -1) * HW * 0.45; c.s = ((c.dist % tr.L) + tr.L) % tr.L; c.lapStart = 0; });
  if (ev.type === 'takedown') racers.forEach((c, i) => { if (!c.isPlayer) { c.dist = 40 + i * 35; c.s = c.dist; c.x = (r() - 0.5) * HW * 1.4; } });
  const fx = { dust: new Puffs(w.sc, 160, w.th.night ? 0x777788 : w.themeId === 'jungle' ? 0x8a7a55 : 0xc8a27a, false), smoke: new Puffs(w.sc, 90, 0xdddddd, false), sparks: new Puffs(w.sc, 120, 0xffaa33, true) };
  fx.sparks.mat.size = 0.35;
  // warp tunnel for nitro
  const tun = new T.Mesh(new T.CylinderGeometry(6, 6, 60, 24, 1, true), new T.MeshBasicMaterial({ map: tex.streak.clone(), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide, color: 0x9fe8ff, fog: false }));
  tun.material.map.repeat.set(3, 1); tun.material.map.needsUpdate = true; tun.rotation.x = Math.PI / 2; tun.position.z = -25; tun.frustumCulled = false; camera.add(tun); if (!camera.parent) w.sc.add(camera); else w.sc.add(camera);
  // headlight for night
  if (w.th.night) { const sl = new T.SpotLight(0xfff1d8, 90, 110, 0.55, 0.6, 1.2); sl.position.set(0, 1, 1.5); sl.target.position.set(0, 0, 25); player.mesh.add(sl, sl.target); }
  race = { ev, w, tr, racers, player, t: -3.6, over: false, fx, tun, laps: ev.laps || 1, timeLimit: ev.time || 0, camPos: null, camLook: new T.Vector3(), shake: 0, banners: [], lastCount: 4, results: null, finishWait: 0, mapPts: null, skid: makeSkid(w.sc) };
  buildMap();
  showPanel(null); ref('pos').parentElement.style.display = ev.type === 'time' ? 'none' : '';
  $('.dl-hud').hidden = false; state.mode = 'race'; state.paused = false;
  ref('goal').textContent = goalText();
  updateCamera(1, true);
}
function goalText() {
  const ev = race.ev;
  if (ev.type === 'race') return 'Finish in the top 3';
  if (ev.type === 'duel') return 'Beat ' + race.racers[1].name;
  if (ev.type === 'time') { const t = timeTargets(ev); return 'Target ' + fmtTime(t[0]) + ' · ★★★ ' + fmtTime(t[2]); }
  if (ev.type === 'takedown') { const t = tdTargets(ev); return 'Takedowns: 0 / ' + t[0] + ' (★★★ ' + t[2] + ')'; }
  return '';
}
function timeTargets(ev) { const ch = CHAPTERS[ev.ch]; const par = (ch ? ch.ai + 6 + ev.idx : 70) * 0.9; const base = race.tr.L * ev.laps / par; return [base * 1.1, base * 1.03, base * 0.97]; }
function tdTargets(ev) { return ev.ch === 0 ? [3, 5, 7] : ev.ch === 1 ? [4, 6, 8] : [5, 7, 9]; }
function buildMap() {
  const tr = race.tr; let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
  for (let i = 0; i < tr.M; i++) { mnx = Math.min(mnx, tr.P[i * 3]); mxx = Math.max(mxx, tr.P[i * 3]); mnz = Math.min(mnz, tr.P[i * 3 + 2]); mxz = Math.max(mxz, tr.P[i * 3 + 2]); }
  const sc = 170 / Math.max(mxx - mnx, mxz - mnz); race.map = { sc, cx: (mnx + mxx) / 2, cz: (mnz + mxz) / 2 };
}
function drawMap() {
  const g = mapCtx, tr = race.tr, m = race.map; g.clearRect(0, 0, 200, 200);
  const P = (x, z) => [100 + (x - m.cx) * m.sc, 100 + (z - m.cz) * m.sc];
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const [w, c] of [[9, 'rgba(0,0,0,.55)'], [4, 'rgba(255,255,255,.9)']]) { g.beginPath(); for (let i = 0; i <= tr.M; i += 4) { const k = i % tr.M; const [x, y] = P(tr.P[k * 3], tr.P[k * 3 + 2]); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
  const f0 = frame(tr, 0); const [sx, sy] = P(f0.x, f0.z); g.fillStyle = '#111'; g.fillRect(sx - 4, sy - 4, 8, 8);
  for (const c of race.racers) { if (c.isPlayer) continue; const f = frame(tr, c.s); const [x, y] = P(f.x, f.z); g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fillStyle = c.wreck ? '#777' : '#ff4d4d'; g.fill(); }
  const f = frame(tr, race.player.s); const [x, y] = P(f.x, f.z); g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fillStyle = '#ffd000'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke();
}
function banner(text, sub, dur = 1.6) {
  const b = ref('banner'); b.textContent = text; if (sub) { const s = document.createElement('small'); s.textContent = sub; b.prepend(s); }
  b.classList.add('show'); clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('show'), dur * 1000);
}
function wreckCar(c, by) {
  if (c.wreck > 0 || c.ghost > 0) return;
  c.wreck = 2.4; c.tumble = 0; c.vy = 6 + Math.abs(c.v) * 0.08; c.air = true; c.spinDir = Math.random() > 0.5 ? 1 : -1;
  const f = frame(race.tr, c.s);
  for (let k = 0; k < 30; k++) race.fx.sparks.emit(f.x + f.rx * c.x, f.y + 0.8, f.z + f.rz * c.x, (Math.random() - 0.5) * 14, Math.random() * 8, (Math.random() - 0.5) * 14, 0.6 + Math.random() * 0.5);
  for (let k = 0; k < 14; k++) race.fx.smoke.emit(f.x + f.rx * c.x, f.y + 1, f.z + f.rz * c.x, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3, 1.6);
  if (c.isPlayer) { banner('WRECKED', 'hold on', 1.8); sfx('crash'); race.shake = 1; flash(0.35); }
  else if (by && by.isPlayer) { by.takedowns++; by.nos = Math.min(1, by.nos + 0.35); banner('TAKEDOWN!', '+ nitro', 1.4); sfx('takedown'); race.shake = 0.6; flash(0.25); if (race.ev.type === 'takedown') ref('goal').textContent = 'Takedowns: ' + by.takedowns + ' / ' + tdTargets(race.ev)[0] + ' (★★★ ' + tdTargets(race.ev)[2] + ')'; }
}
function flash(a) { if (reduceMotion) return; const f = ref('flash'); f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; }); }
const yawRateMax = (c, spd) => c.spec.grip * (spd < 6 ? spd * 0.18 : 1.3 - Math.min(0.55, spd / 150));
function stepCar(c, dt, inp) {
  const tr = race.tr, sp = c.spec, f = frame(tr, c.s);
  c.thr = inp.thr;
  if (c.ghost > 0) c.ghost -= dt;
  if (c.wreck > 0) {
    c.wreck -= dt; c.v *= Math.pow(0.35, dt); c.tumble += dt * 7 * c.spinDir; c.vl = 0;
    c.y += c.vy * dt; c.vy -= 24 * dt; if (c.y < 0) { c.y = 0; c.vy = Math.abs(c.vy) * 0.3; }
    c.s += c.v * dt; c.dist += c.v * dt;
    if (c.wreck <= 0) { c.wreck = 0; c.tumble = 0; c.y = 0; c.vy = 0; c.air = false; c.yaw = 0; c.x = clamp(c.x, -HW + 2, HW - 2); c.v = c.isPlayer ? 22 : 30; c.ghost = 2; if (!c.isPlayer && race.ev.type === 'takedown') { const ahead = 120 + Math.random() * 200; c.dist = race.player.dist + ahead; c.s = ((c.dist % tr.L) + tr.L) % tr.L; c.v = 35; } }
    return;
  }
  const v0 = c.v, spd = Math.abs(c.v), off = Math.abs(c.x) > HW + 0.6, surf = off ? 0.7 : 1;
  // slipstream: tuck in behind a rival for extra pull
  let draft = 0;
  if (!c.air && spd > 25) for (const o of race.racers) { if (o === c || o.wreck) continue; let d = o.s - c.s; if (d < -tr.L / 2) d += tr.L; if (d > 3.5 && d < 36 && Math.abs(o.x - c.x) < 2.6 && o.v > 20) draft = Math.max(draft, 1 - d / 36); }
  c.draft += (draft - c.draft) * Math.min(1, dt * 3);
  // nitro
  const nos = inp.nitro && c.nos > 0.005 && c.v > 8;
  if (nos && !c.nosOn && c.isPlayer) sfx('nitro');
  c.nosOn = nos; if (nos) c.nos = Math.max(0, c.nos - dt * 0.3 / sp.nosCap);
  const vmax = sp.top * (nos ? 1.2 : 1) * (off ? 0.7 : 1) * (1 + 0.045 * c.draft);
  let a = 0; c.spin = 0;
  if (inp.thr > 0) {
    if (c.v < vmax) { a += sp.acc * inp.thr * Math.pow(Math.max(0, 1 - c.v / vmax), 0.5) * (nos ? 1.5 : 1) + (nos ? 5 : 0) + c.draft * 2.2;
      const trac = (12.5 + (nos ? 4 : 0)) * sp.grip * surf; if (a > trac && spd < 30) { c.spin = Math.min(1, (a - trac) / 5); a = trac; } }
    else a -= (c.v - vmax) * 0.9;
  } else a -= 0.6 + c.v * c.v * 0.0012;
  if (inp.brk) { if (c.v > 1) a -= 27 * surf; else a -= 5; }
  if (spd > 3) a -= 9.81 * f.sl * 0.5;
  if (c.v < -12) a = Math.max(a, 0);
  if (!c.air) c.v += a * dt;
  if (off && !c.air) { c.v -= c.v * 0.5 * dt; }
  // steering: quick to turn in, a touch slower to unwind
  c.steer += (inp.steer - c.steer) * Math.min(1, dt * (c.isPlayer ? (Math.abs(inp.steer) > Math.abs(c.steer) ? 6.5 : 9) : 5));
  const drifting = !!inp.drift && spd > 16 && !c.air && (Math.abs(c.steer) > 0.15 || Math.abs(c.vl) > 2.5);
  const rm = yawRateMax(c, spd) * (off ? 0.85 : 1);
  const bite = 1 + (inp.brk && spd > 20 ? 0.14 : inp.thr < 0.2 && spd > 20 ? 0.07 : 0); // weight on the nose helps it turn
  const rate = rm * c.steer * bite * (drifting ? 1.5 : 1);
  if (!c.air) c.yaw -= rate * Math.sign(c.v || 1) * dt; else c.yaw -= rate * 0.12 * dt;
  c.yaw -= f.k * c.v * Math.cos(c.yaw) * dt;
  if (c.isPlayer && Math.abs(inp.steer) < 0.1 && !c.air && !drifting) c.yaw *= Math.max(0, 1 - dt * 1.2);
  c.yaw = clamp(c.yaw, -1.3, 1.3);
  // sideways slide: the tyres let go outward under a drift or past the limit, then bite back
  if (!c.air) {
    const load = Math.abs(c.steer) * spd / Math.max(34, sp.top);
    let push = 0;
    if (drifting) push = c.steer * spd * 0.36;
    else if (load > 0.6) push = c.steer * spd * 0.2 * (load - 0.6) / 0.4;
    if (off) push *= 1.5;
    const k = drifting ? 2.4 : Math.abs(push) > Math.abs(c.vl) ? 1.8 : 3.4 * sp.grip * surf;
    c.vl += (push - c.vl) * Math.min(1, dt * k);
    if (drifting) { c.driftT += dt; c.v -= c.v * 0.055 * dt; if (c.isPlayer) c.nos = Math.min(1, c.nos + dt * (0.1 + 0.5 * Math.abs(c.vl) / Math.max(20, spd))); }
    else { if (c.driftT > 0.7 && c.isPlayer) { c.v += Math.min(3.5, c.driftT * 1.3); c.nos = Math.min(1, c.nos + Math.min(0.12, c.driftT * 0.04)); } c.driftT = 0; }
    c.v -= Math.abs(c.vl) * 0.02 * dt * Math.sign(c.v);
  }
  const beta = Math.atan2(c.vl, Math.max(8, spd));
  c.slip += (-beta * 0.45 - c.slip) * Math.min(1, dt * 7);
  c.skid = drifting ? 1 : Math.max(Math.abs(c.vl) > 3.5 ? 0.7 : 0, inp.brk && spd > 15 ? 0.6 : 0, c.spin > 0.3 ? 0.8 : 0);
  if (c.isPlayer) c.nos = Math.min(1, c.nos + dt * 0.012);
  // move
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
  const ds = (c.v * cy - c.vl * sy) * dt, dx = (c.v * sy + c.vl * cy) * dt;
  c.s = (c.s + ds + tr.L) % tr.L; c.dist += ds; c.x += dx;
  c.rate = rate; c.along = (c.v - v0) / Math.max(dt, 1e-4);
  // walls
  const lim = WALL - 1.15;
  if (Math.abs(c.x) > lim) {
    const side = Math.sign(c.x); c.x = side * lim;
    const latV = (c.v * sy + c.vl * cy) * side, into = clamp(latV / Math.max(spd, 6), 0, 1);
    if (latV > 0) {
      const hit = latV;
      if (c.isPlayer && hit > 26 && spd > 45 && c.ghost <= 0) { wreckCar(c); return; }
      c.yaw = -c.yaw * 0.25; c.vl = -c.vl * 0.2; c.v *= 1 - clamp(into * 0.85, 0.03, 0.5);
      if (hit > 3) { const ff = frame(tr, c.s); for (let k = 0; k < Math.min(20, hit); k++) race.fx.sparks.emit(ff.x + ff.rx * side * (lim + 1), ff.y + 0.5, ff.z + ff.rz * side * (lim + 1), (Math.random() - 0.5) * 8, Math.random() * 5, (Math.random() - 0.5) * 8, 0.4); if (c.isPlayer) { race.shake = Math.max(race.shake, clamp(hit / 30, 0.1, 0.6)); if (hit > 8) sfx('crash'); } c.rollV += side * clamp(hit * 0.02, 0, 0.5); }
      if (!c.isPlayer && c.wreckBy && performance.now() - c.wreckBy.t < 700 && hit > 6) wreckCar(c, c.wreckBy.c);
    }
  }
  // ramps & air
  let rampY = 0, onRamp = null;
  for (const rp of race.w.ramps) { let d = c.s - rp.s; if (d < -tr.L / 2) d += tr.L; if (d >= 0 && d <= rp.len && Math.abs(c.x - rp.x) < rp.w / 2 + 0.3) { rampY = rp.h * d / rp.len; onRamp = rp; } }
  if (!c.air) {
    if (onRamp) { c.y = rampY; c.pitchT = -Math.atan(onRamp.h / onRamp.len); c.wasRamp = onRamp; }
    else if (c.wasRamp && c.y > 0.5) { c.air = true; c.vy = c.v * (c.wasRamp.h / c.wasRamp.len) * 1.05 + 2.5; c.wasRamp = null; if (c.isPlayer) banner('AIRTIME', '', 1); }
    else { c.y = 0; c.wasRamp = null; c.pitchT = 0; }
  }
  if (c.air) {
    c.y += c.vy * dt; c.vy -= 23 * dt; c.pitchT = -Math.atan2(c.vy, Math.max(10, c.v)) * 0.6;
    if (c.isPlayer) c.nos = Math.min(1, c.nos + dt * 0.3);
    if (c.y <= 0) { c.y = 0; c.air = false; c.heaveV -= Math.min(4.5, -c.vy * 0.32); c.v *= 1 - Math.min(0.06, Math.abs(c.yaw) * 0.12);
      if (c.isPlayer) { race.shake = Math.max(race.shake, 0.4); const ff = frame(tr, c.s); for (let k = 0; k < 16; k++) race.fx.dust.emit(ff.x + ff.rx * c.x + (Math.random() - 0.5) * 3, ff.y + 0.4, ff.z + ff.rz * c.x + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 6, 1 + Math.random() * 2, (Math.random() - 0.5) * 6, 1.2); } }
  }
  // gears / rpm
  const kmh = Math.abs(c.v) * 3.6, gearTop = sp.top * 3.6 / 6 * 1.08;
  c.gear = c.v < -0.5 ? -1 : clamp(Math.floor(kmh / gearTop) + 1, 1, 6);
  const within = (kmh - (c.gear - 1) * gearTop) / gearTop;
  c.rpm = c.v < 1 && c.v > -1 ? 900 + inp.thr * 1500 : 2600 + clamp(within, 0, 1.05) * 4800 + (nos ? 400 : 0) + c.spin * 1500;
  if (c.def.id === 'spectre') c.rpm = 1200 + Math.abs(c.v) / sp.top * 5200;
  // pickups
  if (c.isPlayer) for (const p of race.w.pickups) { if (p.t > 0) continue; let d = c.s - p.s; if (d < -tr.L / 2) d += tr.L; if (Math.abs(d) < 2.4 && Math.abs(c.x - p.x) < 2.0 && c.y < 2.5) { p.t = 9; p.m.visible = false; c.nos = Math.min(1, c.nos + 0.25); sfx('pickup'); } }
}
function aiInput(c, dt) {
  const tr = race.tr, p = race.player;
  const look = frame(tr, c.s + 14 + c.v * 0.6), here = frame(tr, c.s);
  const ahead2 = frame(tr, c.s + 40 + c.v * 1.0);
  c.laneT -= dt; if (c.laneT <= 0) { c.laneT = 2 + Math.random() * 4; c.laneX = clamp(-ahead2.k * 90 * HW + (Math.random() - 0.5) * HW * 0.9, -HW + 2.5, HW - 2.5); }
  let tx = c.laneX;
  // avoid cars just ahead
  for (const o of race.racers) { if (o === c || o.wreck) continue; let d = o.s - c.s; if (d < -tr.L / 2) d += tr.L; if (d > tr.L / 2) d -= tr.L; if (d > 2 && d < 22 && Math.abs(o.x - tx) < 3 && o.v < c.v + 2) tx = o.x + (o.x > 0 ? -4.5 : 4.5); }
  tx = clamp(tx, -HW + 2, HW - 2);
  const desiredYaw = clamp((tx - c.x) * 0.05, -0.22, 0.22);
  const ff = -look.k * Math.max(8, c.v) * 0.0; // curvature handled below
  const yawErr = desiredYaw - c.yaw;
  // convert desired yaw rate to steer: rate needed = -k*v (to follow) + correction
  const need = -here.k * c.v * 0 + yawErr * 3.2 - here.k * c.v;
  const rateMax = yawRateMax(c, Math.abs(c.v));
  const steer = clamp(-need / Math.max(0.1, rateMax), -1, 1);
  // speed
  let target = c.spec.top * (1 - clamp(Math.abs(ahead2.k) * 22, 0, 0.28));
  if (race.ev.type !== 'takedown') { let gap = p.dist - c.dist; target *= 1 + clamp(gap / 500, -0.1, 0.12); }
  else target *= 0.92;
  const nitro = race.ev.type !== 'takedown' && c.v > 30 && Math.random() < 0.002 ? 1 : 0;
  if (nitro) c.nos = 0.4;
  return { steer, thr: c.v < target ? 1 : 0, brk: c.v > target + 8 ? 1 : 0, drift: 0, nitro: c.nos > 0 ? 1 : 0 };
}
function collide() {
  const R = race.racers, tr = race.tr;
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
    const a = R[i], b = R[j]; if (a.wreck || b.wreck || a.air !== b.air) continue;
    if (a.ghost > 0 || b.ghost > 0) continue;
    let ds = b.s - a.s; if (ds > tr.L / 2) ds -= tr.L; if (ds < -tr.L / 2) ds += tr.L;
    const dx = b.x - a.x, LL = (a.def.body.len + b.def.body.len) / 2 - 0.2, WW = (a.def.body.wid + b.def.body.wid) / 2;
    if (Math.abs(ds) >= LL || Math.abs(dx) >= WW) continue;
    const ox = WW - Math.abs(dx), os = LL - Math.abs(ds);
    const pl = a.isPlayer ? a : b.isPlayer ? b : null, other = pl === a ? b : a;
    if (ox < os * 0.8) { // side
      const sgn = Math.sign(dx) || 1; a.x -= sgn * ox / 2; b.x += sgn * ox / 2;
      const va = a.v * Math.sin(a.yaw), vb = b.v * Math.sin(b.yaw); const rel = (va - vb) * sgn; // >0 means a moving into b
      if (pl) {
        const plInto = pl === a ? rel : -rel;
        if (plInto > 4.5 && pl.v > 25) { other.yaw += (pl === a ? sgn : -sgn) * 0.3; other.wreckBy = { c: pl, t: performance.now() }; if (plInto > 8.5 || Math.abs(other.x) > WALL - 2.6) wreckCar(other, pl); }
        else if (plInto < -7 && other.v > 30 && Math.random() < 0.15) wreckCar(pl);
      }
      a.yaw -= sgn * 0.05; b.yaw += sgn * 0.05;
      if (pl && performance.now() - (pl.lastHit || 0) > 250) { pl.lastHit = performance.now(); race.shake = Math.max(race.shake, 0.25); const f = frame(tr, (a.s + b.s) / 2); for (let k = 0; k < 8; k++) race.fx.sparks.emit(f.x + f.rx * (a.x + b.x) / 2, f.y + 0.6, f.z + f.rz * (a.x + b.x) / 2, (Math.random() - 0.5) * 6, Math.random() * 4, (Math.random() - 0.5) * 6, 0.35); }
    } else { // front/back
      const rear = ds > 0 ? a : b, front = ds > 0 ? b : a;
      const dv = rear.v - front.v;
      if (rear.isPlayer && dv > 13 && rear.v > 30) { wreckCar(front, rear); front.v = rear.v * 0.9; rear.v *= 0.85; continue; }
      if (dv > 0) { rear.v = front.v - 0.5; front.v += dv * 0.35; }
      const push = os / 2; rear.s -= push; rear.dist -= push; front.s += push; front.dist += push;
      if (pl) race.shake = Math.max(race.shake, 0.2);
    }
  }
}
const _m = new T.Matrix4(), _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _up = new T.Vector3(0, 1, 0), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _e = new T.Euler();
function placeCar(c, dt) {
  const tr = race.tr, f = frame(tr, c.s);
  const phi = f.th + c.yaw + c.slip;
  const ch = Math.cos(Math.atan(f.sl));
  _z.set(Math.sin(phi) * ch, f.sl * ch, Math.cos(phi) * ch).normalize();
  _x.crossVectors(_up, _z).normalize(); _y.crossVectors(_z, _x);
  _m.makeBasis(_x, _y, _z); c.mesh.quaternion.setFromRotationMatrix(_m);
  const ud = c.mesh.userData, body = ud.chassis, spd = Math.abs(c.v), off = Math.abs(c.x) > HW + 0.5;
  // sprung body: rolls out of corners, squats and dives, rides the bumps
  const rollT = clamp((c.rate || 0) * spd * 0.0019, -0.075, 0.075) + c.slip * 0.12;
  c.rollV += ((rollT - c.roll) * 110 - c.rollV * 13) * dt; c.roll += c.rollV * dt;
  const pitchT = (c.pitchT || 0) + (c.air ? 0 : clamp(-(c.along || 0) * 0.0032, -0.04, 0.055));
  c.pitchV += ((pitchT - c.pitch) * 90 - c.pitchV * 12) * dt; c.pitch += c.pitchV * dt;
  const kerb = Math.abs(Math.abs(c.x) - HW - 0.5) < 0.8;
  if (!c.air && spd > 4) c.heaveV += (Math.random() - 0.5) * dt * spd * (off ? 1.5 : kerb ? 1.1 : 0.14);
  c.heaveV += (-c.heave * 140 - c.heaveV * 13) * dt; c.heave = clamp(c.heave + c.heaveV * dt, -0.13, 0.12);
  if (c.wreck) { _e.set(c.tumble * 0.4, c.tumble * 0.3, c.tumble); _q2.setFromEuler(_e); c.mesh.quaternion.multiply(_q2); body.rotation.set(0, 0, 0); body.position.y = 0; }
  else { body.rotation.set(c.pitch, 0, c.roll); body.position.y = c.heave + (c.air ? 0.05 : 0); }
  c.mesh.position.set(f.x + f.rx * c.x, f.y + c.y + (c.wreck ? 0.6 : 0), f.z + f.rz * c.x);
  c.wheelRot += (c.v + c.spin * 14) * dt / 0.37;
  for (const w of ud.wheels) { w.wh.rotation.x = c.wheelRot * w.dir * (w.front ? 1 : 1); if (w.front) w.piv.rotation.y = -c.steer * 0.4 - c.slip * 1.3; w.piv.position.y = 0.37 - (c.air ? 0.08 : 0); }
  ud.flame.visible = c.nosOn; if (c.nosOn) ud.flame.scale.set(1, 1, 0.7 + Math.random() * 0.6);
  ud.tailMat.emissiveIntensity = c.brk || (c.thr === 0) ? 5 : 2;
  ud.blob.visible = !c.air; ud.blob.material.opacity = c.ghost > 0 ? 0.2 : 0.5;
  c.mesh.visible = !(c.ghost > 0 && c.isPlayer && Math.floor(c.ghost * 10) % 2 === 0);
  // dust, tyre smoke, skid marks
  const sliding = c.skid > 0.5 && !c.air && spd > 10, rz = -c.def.body.len / 2 + 0.85;
  if ((sliding || off || c.spin > 0.3) && !c.air && (spd > 12 || c.spin > 0.3) && Math.random() < (c.isPlayer ? 0.9 : 0.3)) {
    const px = c.mesh.position.x + _z.x * rz, pz = c.mesh.position.z + _z.z * rz;
    for (const s of [-1, 1]) { const fx2 = off ? race.fx.dust : race.fx.smoke; fx2.emit(px + _x.x * s * 0.9, c.mesh.position.y + 0.3, pz + _x.z * s * 0.9, (Math.random() - 0.5) * 2 - _z.x * 3, 0.6 + Math.random(), (Math.random() - 0.5) * 2 - _z.z * 3, off ? 1.3 : 1.0); }
  }
  if (c.isPlayer && race.skid) { const on = sliding && !off; for (const s of [-1, 1]) { const k = s < 0 ? 0 : 1, wx = c.mesh.position.x + _z.x * rz + _x.x * s * 0.82, wy = f.y + 0.035, wz = c.mesh.position.z + _z.z * rz + _x.z * s * 0.82; const prev = race.skid.prev[k]; if (on && prev) race.skid.add(prev, [wx, wy, wz], _x); race.skid.prev[k] = on ? [wx, wy, wz] : null; } }
}
function makeSkid(sc) {
  const N = 700, pos = new Float32Array(N * 18), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.frustumCulled = false; sc.add(m);
  let i = 0; return { prev: [null, null], add(a, b, x) { const w = 0.14, o = i * 18, P = [[a[0] - x.x * w, a[1], a[2] - x.z * w], [a[0] + x.x * w, a[1], a[2] + x.z * w], [b[0] + x.x * w, b[1], b[2] + x.z * w], [b[0] - x.x * w, b[1], b[2] - x.z * w]]; [0, 1, 2, 0, 2, 3].forEach((q, n) => { pos[o + n * 3] = P[q][0]; pos[o + n * 3 + 1] = P[q][1]; pos[o + n * 3 + 2] = P[q][2]; }); i = (i + 1) % N; g.attributes.position.needsUpdate = true; } };
}
const _cf = new T.Vector3(), _cp = new T.Vector3(), _cl = new T.Vector3();
function updateCamera(dt, snap) {
  const c = race.player, mode = save.settings.camera;
  const m = c.mesh; const f = frame(race.tr, c.s), spd = Math.abs(c.v);
  const beta = Math.atan2(c.vl || 0, Math.max(8, spd));
  const phi = f.th + (c.yaw + beta * 0.7) * 0.82 + f.k * Math.min(spd, 70) * 0.25;
  const fwd = _cf.set(Math.sin(phi), 0, Math.cos(phi));
  const back = (mode === 'far' ? 10.5 : 7.0) - clamp((c.along || 0) * 0.02, -0.5, 0.35), up = mode === 'far' ? 3.8 : 2.5;
  let pos, look;
  if (mode === 'hood') { pos = m.localToWorld(_cp.set(0, 1.22, 0.55)); look = m.localToWorld(_cl.set(0, 1.0, 20)); }
  else { pos = _cp.set(m.position.x - fwd.x * back, m.position.y + up - (c.air ? c.y * 0.4 : 0), m.position.z - fwd.z * back); look = _cl.set(m.position.x + fwd.x * 7, m.position.y + 1.1, m.position.z + fwd.z * 7); }
  const groundY = f.y + 1.2; if (pos.y < groundY) pos.y = groundY;
  pos.sub(m.position); look.sub(m.position);
  if (!race.camPos || snap) { race.camPos = pos.clone(); race.camLook.copy(look); }
  const k = mode === 'hood' ? 1 : 1 - Math.pow(0.003, dt);
  race.camPos.lerp(pos, k); race.camLook.lerp(look, mode === 'hood' ? 1 : 1 - Math.pow(0.0004, dt));
  camera.position.copy(race.camPos).add(m.position); if (camera.position.y < groundY) camera.position.y = groundY;
  const lookW = _cl.copy(race.camLook).add(m.position);
  if (!reduceMotion) { const buzz = Math.pow(clamp(spd / 95, 0, 1), 3) * 0.035 + (c.nosOn ? 0.03 : 0) + race.shake * 0.45; if (buzz > 0.001) { camera.position.x += (Math.random() - 0.5) * buzz; camera.position.y += (Math.random() - 0.5) * buzz * 0.8; } }
  race.shake = Math.max(0, race.shake - dt * 1.8);
  camera.lookAt(lookW);
  if (mode !== 'hood' && !reduceMotion) camera.rotateZ(clamp(-(c.rate || 0) * spd * 0.0004, -0.02, 0.02));
  const targetFov = 60 + clamp(spd * 0.14, 0, 14) + (c.nosOn && !reduceMotion ? 9 : 0);
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix();
  race.tun.material.opacity += ((c.nosOn ? 0.28 : clamp((spd - 60) / 120, 0, 0.18)) * (reduceMotion ? 0.3 : 1) - race.tun.material.opacity) * Math.min(1, dt * 5);
  race.tun.material.map.offset.y -= dt * (c.v / 25);
  // keep the sharp part of the shadow map just ahead of the car
  const s = race.w.sunLight, sd = race.w.sunDir, cx = Math.round((m.position.x + fwd.x * 22) / 2) * 2, cz = Math.round((m.position.z + fwd.z * 22) / 2) * 2, cyy = Math.round(m.position.y / 2) * 2;
  s.position.set(cx + sd.x * 260, cyy + sd.y * 260, cz + sd.z * 260); s.target.position.set(cx, cyy, cz); s.target.updateMatrixWorld();
  race.w.update(dt, camera.position, { x: m.position.x, y: m.position.y, z: m.position.z, h: f.th + c.yaw, v: c.v });
}
function positions() { return race.racers.slice().sort((a, b) => (b.finished ? 1e9 - b.finishT : b.dist) - (a.finished ? 1e9 - a.finishT : a.dist)); }
function raceTick(dt) {
  const R = race; R.t += dt;
  const p = R.player;
  // countdown
  if (R.t < 0) { const n = Math.ceil(-R.t); if (n !== R.lastCount && n <= 3) { R.lastCount = n; const c = ref('count'); c.textContent = n; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); sfx('beep'); } }
  else if (R.lastCount !== 0) { R.lastCount = 0; const c = ref('count'); c.textContent = 'GO!'; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); sfx('go'); setTimeout(() => { if (ref('count').textContent === 'GO!') ref('count').textContent = ''; }, 800); p.nos = Math.max(p.nos, 0.35); }
  const inp = readInput();
  const live = R.t >= 0 && !R.over;
  for (const c of R.racers) {
    let ci = c.isPlayer ? (root.__auto ? aiInput(c, dt) : inp) : aiInput(c, dt);
    if (!live || c.finished) ci = c.finished ? { steer: c.isPlayer ? 0 : ci.steer, thr: 0.4, brk: 0, drift: 0, nitro: 0 } : { steer: 0, thr: 0, brk: 1, drift: 0, nitro: 0 };
    if (c.isPlayer && R.over) ci = aiInput(c, dt), ci.nitro = 0;
    c.brk = ci.brk;
    if (R.t < 0) { c.rpm = 900 + inp.thr * (c.isPlayer ? 5200 : 3000) * (0.6 + 0.4 * Math.sin(R.t * 9)); continue; }
    stepCar(c, dt, ci);
  }
  if (R.t >= 0) collide();
  for (const c of R.racers) placeCar(c, dt);
  for (const pk of R.w.pickups) { pk.m.rotation.y += dt * 2; if (pk.t > 0) { pk.t -= dt; if (pk.t <= 0) pk.m.visible = true; } }
  R.fx.dust.update(dt, -0.5); R.fx.smoke.update(dt, -1.2); R.fx.sparks.update(dt, 14);
  // laps
  if (R.ev.type !== 'takedown') for (const c of R.racers) {
    if (c.finished) continue;
    const lap = Math.floor(c.dist / R.tr.L);
    if (lap > c.lap) { c.lap = lap; const lt = R.t - c.lapStart; c.lapStart = R.t; if (c.lap >= 1) c.best = Math.min(c.best, lt);
      if (c.lap >= R.laps) { c.finished = true; c.finishT = R.t; if (c.isPlayer) finishRace(); }
      else if (c.isPlayer && c.lap >= 1) banner(c.lap === R.laps - 1 ? 'FINAL LAP' : 'LAP ' + (c.lap + 1), 'last lap ' + fmtTime(lt), 1.6); }
  }
  if (R.ev.type === 'takedown' && live && R.t >= R.timeLimit) finishRace();
  if (R.ev.type === 'takedown') for (const c of R.racers) if (!c.isPlayer && !c.wreck) { let d = c.dist - p.dist; if (d < -160) { c.dist = p.dist + 150 + Math.random() * 150; c.s = ((c.dist % R.tr.L) + R.tr.L) % R.tr.L; c.v = p.v * 0.75; c.x = (Math.random() - 0.5) * HW * 1.4; c.ghost = 0.5; } if (d > 700) { c.v *= 0.98; } }
  if (R.over) { R.finishWait -= dt; if (R.finishWait <= 0 && !R.shown) { R.shown = true; showResults(); } }
  updateCamera(dt);
  // HUD
  const ps = positions(); const pi = ps.indexOf(p) + 1;
  ref('pos').textContent = pi; ref('posOf').textContent = '/' + R.racers.length;
  ref('lap').textContent = R.ev.type === 'takedown' ? 'TIME LEFT ' + Math.max(0, Math.ceil(R.timeLimit - Math.max(0, R.t))) + 's' : 'LAP ' + clamp(p.lap + 1, 1, R.laps) + '/' + R.laps;
  ref('time').textContent = fmtTime(Math.max(0, R.over ? p.finishT || R.t : R.t));
  ref('speed').textContent = Math.round(Math.abs(p.v) * 3.6); ref('gear').textContent = p.def.id === 'spectre' ? 'E' : p.gear < 0 ? 'R' : p.v < 0.5 && p.v > -0.5 ? 'N' : p.gear;
  ref('nos').style.transform = 'scaleX(' + p.nos.toFixed(3) + ')'; ref('nos').parentElement.classList.toggle('on', p.nosOn);
  drawMap();
  audioUpdate(p, !state.paused);
}
function finishRace() {
  const R = race; if (R.over) return; R.over = true; R.finishWait = 2.4; const p = R.player;
  if (!p.finished) { p.finished = true; p.finishT = R.t; }
  const ev = R.ev; let stars = 0, big = '', facts = [];
  const ps = positions(); const place = ps.indexOf(p) + 1;
  if (ev.type === 'race') { stars = place === 1 ? 3 : place === 2 ? 2 : place === 3 ? 1 : 0; big = ordinal(place); facts = [['Time', fmtTime(p.finishT)], ['Best lap', fmtTime(p.best)], ['Takedowns', p.takedowns]]; }
  if (ev.type === 'duel') { const o = R.racers[1]; const won = place === 1; const margin = won ? 0 : (o.finished ? p.finishT - o.finishT : 99); stars = won ? 3 : margin < 2 ? 1 : 0; big = won ? 'Victory' : 'Defeat'; facts = [['Your time', fmtTime(p.finishT)], ['Gap', won ? '-' : '+' + (o.finished ? margin.toFixed(2) + 's' : 'big')], ['Takedowns', p.takedowns]]; }
  if (ev.type === 'time') { const t = timeTargets(ev); stars = p.finishT <= t[2] ? 3 : p.finishT <= t[1] ? 2 : p.finishT <= t[0] ? 1 : 0; big = fmtTime(p.finishT); facts = [['★', fmtTime(t[0])], ['★★', fmtTime(t[1])], ['★★★', fmtTime(t[2])]]; }
  if (ev.type === 'takedown') { const t = tdTargets(ev); stars = p.takedowns >= t[2] ? 3 : p.takedowns >= t[1] ? 2 : p.takedowns >= t[0] ? 1 : 0; big = p.takedowns + ' takedowns'; facts = [['★', t[0]], ['★★', t[1]], ['★★★', t[2]]]; }
  const prev = (save.results[ev.id] || {}).stars || 0;
  const base = ev.quick ? 900 : 700 + ev.ch * 900 + ev.idx * 150;
  const newStars = Math.max(0, stars - prev);
  const cash = Math.round((300 + base * stars * (ev.quick ? 1 : 0.5) + base * newStars + p.takedowns * 150) / 10) * 10;
  save.cash += cash;
  if (!ev.quick) { const r0 = save.results[ev.id] || { stars: 0 }; r0.stars = Math.max(r0.stars || 0, stars); if (ev.type !== 'takedown') r0.best = Math.min(r0.best || Infinity, p.finishT); else r0.best = Math.max(r0.best || 0, p.takedowns); save.results[ev.id] = r0; }
  persist();
  R.results = { stars, big, facts: facts.concat([['Earned', money(cash)]]), place };
  banner(stars > 0 ? 'FINISHED' : 'FINISHED', stars ? '★'.repeat(stars) : '', 2.2);
}
const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
function showResults() {
  const r = race.results; ref('rKick').textContent = race.ev.name + ' · ' + TYPE_INFO[race.ev.type].label;
  ref('rBig').textContent = r.big;
  const st = ref('rStars'); st.textContent = ''; for (let i = 0; i < 3; i++) { const s = document.createElement(i < r.stars ? 'span' : 'i'); s.textContent = '★'; if (i < r.stars) s.style.animationDelay = (0.2 + i * 0.25) + 's'; st.appendChild(s); }
  fillFacts(ref('rFacts'), r.facts);
  showPanel('results');
}
function fillFacts(el, facts) { el.textContent = ''; for (const [k, v] of facts) { const d = document.createElement('div'); d.className = 'dl-fact'; const s = document.createElement('small'); s.textContent = k; const b = document.createElement('b'); b.textContent = v; d.append(s, b); el.appendChild(d); } }
function togglePause(force) {
  if (state.mode !== 'race' || (race && race.shown)) return;
  state.paused = force !== undefined ? force : !state.paused;
  showPanel(state.paused ? 'pause' : null); audioUpdate(race.player, !state.paused);
}
function quitRace() {
  state.mode = 'menu'; state.paused = false; $('.dl-hud').hidden = true; ref('count').textContent = '';
  camera.children.slice().forEach(ch => camera.remove(ch));
  if (world) { disposeWorld(world); world = null; } race = null;
  audioUpdate(null, false);
  enterStudio();
}
document.addEventListener('visibilitychange', () => { if (document.hidden && state.mode === 'race' && !state.paused && race && !race.over) togglePause(true); });

/* ---------------- studio (menus) ---------------- */
let studio = null;
function enterStudio() {
  if (!studio) {
    const sc = new T.Scene();
    sc.background = new T.Color(0x0e0f12);
    const envScene = new T.Scene(); envScene.background = new T.Color(0x08080a);
    for (const [x, y, z, w, h, i] of [[0, 9, 0, 14, 5, 9], [-9, 4, 3, 3, 7, 6], [9, 4, -3, 3, 7, 5], [0, 3, -10, 12, 2, 3], [0, 2, 11, 10, 1.5, 2]]) { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0.5, 0); envScene.add(p); }
    sc.environment = pmrem.fromScene(envScene, 0.04).texture; sc.environmentIntensity = 0.9;
    sc.fog = new T.Fog(0x0e0f12, 14, 40);
    const floor = new T.Mesh(new T.CircleGeometry(30, 64), new T.MeshStandardMaterial({ color: 0x17181c, roughness: 0.7, metalness: 0.1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
    const disc = new T.Mesh(new T.CylinderGeometry(4.2, 4.4, 0.16, 64), new T.MeshStandardMaterial({ color: 0x24262b, metalness: 0.5, roughness: 0.55 })); disc.position.y = 0.08; disc.receiveShadow = true; sc.add(disc);
    const ring = new T.Mesh(new T.TorusGeometry(4.35, 0.03, 8, 96), new T.MeshBasicMaterial({ color: new T.Color(1.9, 0.75, 0.4) })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.17; sc.add(ring);
    const paint = () => { const d = isDark(), bg = d ? 0x0e0f12 : 0xd9dce1; sc.background.setHex(bg); sc.fog.color.setHex(bg); floor.material.color.setHex(d ? 0x17181c : 0xc6cad0); disc.material.color.setHex(d ? 0x24262b : 0x9da2aa); };
    paint(); try { new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint); } catch (e) {}
    sc.add(new T.HemisphereLight(0xffeedd, 0x221a14, 0.5));
    const key = new T.SpotLight(0xffffff, 110, 40, 0.6, 0.7, 1.4); key.position.set(4, 10, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); sc.add(key, key.target);
    const rim = new T.SpotLight(0xffb48a, 90, 40, 0.6, 0.6, 1.4); rim.position.set(-6, 5, -7); sc.add(rim, rim.target);
    const turn = new T.Group(); turn.position.y = 0.16; sc.add(turn);
    studio = { sc, turn, car: null, carId: null, t: 0 };
  }
  state.mode = 'menu'; renderer.toneMappingExposure = 1.0; setBloom([0.14, 0.4, 1.35]);
  setStudioCar(state.panel === 'garage' ? CARS[state.garageIdx].id : save.car);
  showPanel(state.panel === 'results' || state.panel === 'pause' || !state.panel ? 'title' : state.panel);
}
function setStudioCar(id, paintIdx) {
  const own = save.owned[id]; const pi = paintIdx !== undefined ? paintIdx : own ? own.paint || 0 : 0;
  const key = id + ':' + pi; if (studio.carId === key) return;
  if (studio.car) { studio.turn.remove(studio.car); studio.car.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  studio.car = buildCar(CAR[id], CAR[id].paints[pi]); studio.car.userData.blob.material.opacity = 0.8; studio.turn.add(studio.car); studio.carId = key;
}
function studioTick(dt) {
  studio.t += dt; studio.turn.rotation.y += dt * (reduceMotion ? 0.05 : 0.25);
  const w = root.clientWidth, narrow = w < 700;
  const r = narrow ? 9.5 : 8.2, a = 0.6 + Math.sin(studio.t * 0.1) * 0.15;
  camera.fov = 40; camera.updateProjectionMatrix();
  camera.position.set(Math.cos(a) * r, 2.2, Math.sin(a) * r);
  const side = narrow ? 0 : -1.9; // shift car to the right of the menu
  const lookAt = new T.Vector3(0, 0.6, 0); const right = new T.Vector3().crossVectors(new T.Vector3().subVectors(lookAt, camera.position).normalize(), _up).normalize();
  camera.lookAt(lookAt.addScaledVector(right, side));
  draw(studio.sc);
}

/* ---------------- UI ---------------- */
function showPanel(name) {
  root.querySelectorAll('.dl-screen').forEach(s => { s.hidden = s.dataset.panel !== name; });
  if (name) { state.panel = name; root.dataset.screen = name; }
  if (name === 'title') { ref('tStars').textContent = '★ ' + totalStars() + ' / ' + MAX_STARS; ref('tCash').textContent = money(save.cash); }
  if (name === 'career') renderCareer();
  if (name === 'garage') renderGarage();
  if (name === 'settings') syncSettings();
  if (state.mode === 'menu' && studio && name !== 'garage') setStudioCar(save.car);
}
function chapterOpen(ci) { return totalStars() >= CHAPTERS[ci].need; }
function eventOpen(ev) { if (!chapterOpen(ev.ch)) return false; if (ev.idx === 0) return true; const prev = CHAPTERS[ev.ch].events[ev.idx - 1]; return ((save.results[prev.id] || {}).stars || 0) > 0; }
function renderCareer() {
  ref('cStars').textContent = '★ ' + totalStars(); ref('cCash').textContent = money(save.cash);
  const tabs = ref('tabs'); tabs.textContent = '';
  CHAPTERS.forEach((ch, ci) => { const b = document.createElement('button'); b.className = 'dl-tab'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', ci === state.chapter); if (!chapterOpen(ci)) b.appendChild(icon('M4.5 7.5V5.5a3.5 3.5 0 017 0v2M3.5 7.5h9v6h-9z')); b.append(ch.name); b.onclick = () => { state.chapter = ci; renderCareer(); }; tabs.appendChild(b); });
  const ch = CHAPTERS[state.chapter]; const open = chapterOpen(state.chapter);
  ref('chName').textContent = THEMES[ch.theme].name + (open ? '' : ' · unlocks at ★ ' + ch.need);
  ref('chDesc').textContent = ch.desc + ' Rivals around ' + Math.round(ch.ai * 3.6) + ' km/h.';
  const box = ref('events'); box.textContent = '';
  ch.events.forEach(ev => {
    const b = document.createElement('button'); b.className = 'dl-ev'; b.disabled = !eventOpen(ev);
    const res = save.results[ev.id] || {}; const st = res.stars || 0;
    const n = document.createElement('span'); n.className = 'n'; n.textContent = 'Event ' + (ev.idx + 1) + ' · ' + TYPE_INFO[ev.type].label;
    const t = document.createElement('span'); t.className = 't'; t.textContent = ev.name;
    const d = document.createElement('span'); d.className = 'd'; d.textContent = ev.type === 'takedown' ? ev.time + ' seconds · ' + ev.ai + ' rivals' : ev.laps + (ev.laps > 1 ? ' laps' : ' lap') + (ev.type === 'race' ? ' · ' + (ev.ai + 1) + ' cars' : ev.type === 'duel' ? ' · 1 rival' : ' · solo') + (res.best && ev.type !== 'takedown' ? ' · best ' + fmtTime(res.best) : '');
    const s = document.createElement('span'); s.className = 's'; for (let i = 0; i < 3; i++) { const x = document.createElement(i < st ? 'span' : 'i'); x.textContent = '★'; s.appendChild(x); }
    b.append(n, t, d, s); b.onclick = () => openBrief(ev); box.appendChild(b);
  });
}
function openBrief(ev) {
  state.event = ev; state.prevPanel = 'brief';
  ref('bType').textContent = TYPE_INFO[ev.type].label;
  ref('bWhere').textContent = ev.quick ? 'Quick race · ' + THEMES[ev.theme].name : 'Chapter ' + (ev.ch + 1) + ' · ' + THEMES[ev.theme].name;
  ref('bName').textContent = ev.name; ref('bText').textContent = TYPE_INFO[ev.type].text;
  const facts = [];
  if (ev.type === 'takedown') facts.push(['Time', ev.time + 's'], ['Rivals', ev.ai]); else facts.push(['Laps', ev.laps]);
  if (ev.type === 'race') facts.push(['Grid', (ev.ai + 1) + ' cars']);
  if (ev.type === 'takedown') { const t = ev.ch === 0 ? [3, 5, 7] : ev.ch === 1 ? [4, 6, 8] : [5, 7, 9]; facts.push(['Stars at', t.join(' / ')]); }
  const rec = ev.quick ? null : Math.round((CHAPTERS[ev.ch].ai + ev.idx * 1.1) * 3.6);
  if (rec) facts.push(['Rival speed', '~' + rec + ' km/h']);
  const res = save.results[ev.id]; if (res && res.stars) facts.push(['Your best', '★'.repeat(res.stars)]);
  fillFacts(ref('bFacts'), facts);
  const tb = ref('bTracks'); tb.hidden = !ev.quick; tb.textContent = '';
  if (ev.quick) for (const t of TRACKS) { const b = document.createElement('button'); b.className = 'dl-chip'; b.textContent = THEMES[t].short; b.setAttribute('aria-pressed', t === ev.theme); b.onclick = () => { save.settings.quickTrack = t; persist(); openBrief(quickEvent(t)); }; tb.appendChild(b); }
  const sp = carSpec(save.car); ref('bCar').textContent = CAR[save.car].name; ref('bPR').textContent = prOf(sp);
  ref('bWarn').textContent = rec && sp.top * 3.6 < rec * 1.05 ? 'Rivals are about as fast as you. Upgrades or a quicker car will help.' : '';
  ref('bGo').onclick = () => startEvent(ev);
  root.querySelector('[data-panel="brief"] .dl-back').dataset.go = ev.quick ? 'title' : 'career';
  showPanel('brief');
}
function quickEvent(theme) {
  theme = THEMES[theme] ? theme : THEMES[save.settings.quickTrack] ? save.settings.quickTrack : 'tokyo';
  return { id: 'quick', quick: true, type: 'race', name: 'Quick race', laps: 2, ai: 5, seed: 100 + Math.floor(Math.random() * 900), theme, ch: CHAPTERS.findIndex(c => c.theme === theme), idx: 0 };
}
function icon(d) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('class', 'dl-ic'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.appendChild(p); return s; }
function statRow(label, val, max, up, txt) { const d = document.createElement('div'); d.className = 'dl-stat'; const a = document.createElement('span'); a.textContent = label; const bar = document.createElement('div'); bar.className = 'bar'; const u = document.createElement('u'); u.style.width = clamp(up / max, 0, 1) * 100 + '%'; const b = document.createElement('b'); b.style.width = clamp(val / max, 0, 1) * 100 + '%'; bar.append(u, b); const c = document.createElement('span'); c.textContent = txt; d.append(a, bar, c); return d; }
function renderGarage() {
  const def = CARS[state.garageIdx], own = save.owned[def.id];
  ref('gCash').textContent = money(save.cash);
  ref('gCls').textContent = 'CLASS ' + def.cls; ref('gName').textContent = def.name; ref('gDesc').textContent = def.desc;
  const base = { top: def.top, acc: def.acc, grip: def.grip, nosCap: def.nos }; const sp = own ? carSpec(def.id) : base;
  const st = ref('gStats'); st.textContent = '';
  const t100 = a => (27.8 / (a * 0.82)).toFixed(1) + 's';
  st.append(statRow('Top speed', base.top, 120, sp.top, Math.round(sp.top * 3.6) + ' km/h'), statRow('0-100', base.acc, 17, sp.acc, t100(sp.acc)), statRow('Handling', base.grip - 0.6, 0.75, sp.grip - 0.6, sp.grip.toFixed(2)), statRow('Nitro', base.nosCap - 0.6, 0.95, sp.nosCap - 0.6, Math.round(sp.nosCap * 100) + '%'));
  ref('gPR').textContent = prOf(sp);
  const ups = ref('gUps'); ups.textContent = '';
  if (own) for (const [k, label] of [['eng', 'Engine'], ['grip', 'Tyres and chassis'], ['nos', 'Nitro tank']]) {
    const lvl = own[k] || 0, cost = upCost(def.id, lvl);
    const b = document.createElement('button'); b.className = 'dl-up'; const a = document.createElement('span'); a.textContent = label; const p = document.createElement('span'); p.className = 'pips'; p.textContent = '■'.repeat(lvl) + '□'.repeat(5 - lvl); const c = document.createElement('span'); c.textContent = lvl >= 5 ? 'MAX' : money(cost);
    b.append(a, p, c); b.disabled = lvl >= 5 || save.cash < cost; b.onclick = () => { if (save.cash >= cost && lvl < 5) { save.cash -= cost; own[k] = lvl + 1; persist(); renderGarage(); } }; ups.appendChild(b);
  }
  const pb = ref('gPaints'); pb.textContent = '';
  def.paints.forEach((col, i) => { const b = document.createElement('button'); b.className = 'dl-paint'; b.style.background = col; b.setAttribute('aria-label', 'Paint ' + (i + 1)); b.setAttribute('aria-pressed', (own ? own.paint || 0 : state.previewPaint || 0) === i); b.onclick = () => { if (own) { own.paint = i; persist(); } else state.previewPaint = i; setStudioCar(def.id, i); renderGarage(); }; pb.appendChild(b); });
  const act = ref('gAction');
  if (own) { act.textContent = save.car === def.id ? 'Selected' : 'Drive this car'; act.disabled = save.car === def.id; act.onclick = () => { save.car = def.id; persist(); renderGarage(); }; }
  else { act.textContent = 'Buy for ' + money(def.price); act.disabled = save.cash < def.price; act.onclick = () => { if (save.cash >= def.price) { save.cash -= def.price; save.owned[def.id] = { eng: 0, grip: 0, nos: 0, paint: state.previewPaint || 0 }; save.car = def.id; persist(); renderGarage(); } }; }
  if (studio) setStudioCar(def.id, own ? own.paint || 0 : state.previewPaint || 0);
}
ref('gPrev').onclick = () => { state.garageIdx = (state.garageIdx + CARS.length - 1) % CARS.length; state.previewPaint = 0; renderGarage(); };
ref('gNext').onclick = () => { state.garageIdx = (state.garageIdx + 1) % CARS.length; state.previewPaint = 0; renderGarage(); };
function syncSettings() {
  root.querySelectorAll('[data-set]').forEach(el => { const k = el.dataset.set; if (el.type === 'checkbox') el.checked = !!save.settings[k]; else el.value = save.settings[k]; });
}
root.querySelectorAll('[data-set]').forEach(el => el.addEventListener('change', () => {
  const k = el.dataset.set; save.settings[k] = el.type === 'checkbox' ? el.checked : el.value; persist();
  if (k === 'quality') applyQuality(); if (k === 'sound') { if (el.checked) audioInit(); audioUpdate(null, false); }
}));
ref('reset').onclick = () => { if (confirm('Reset all career progress, cars and cash?')) { save = defaultSave(); persist(); showPanel('title'); setStudioCar(save.car); } };
root.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return; audioInit();
  const g = b.dataset.go;
  if (g === 'quick') { const ev = quickEvent(); openBrief(ev); return; }
  if (g === 'garage') { state.garageReturn = state.panel; state.garageIdx = Math.max(0, CARS.findIndex(c => c.id === save.car)); }
  if (g === 'back') { showPanel(state.garageReturn === 'brief' ? 'brief' : state.garageReturn || 'title'); if (state.garageReturn === 'brief' && state.event) openBrief(state.event); return; }
  showPanel(g);
});
ref('rNext').onclick = () => { const ev = race.ev; quitRace(); if (ev.quick) showPanel('title'); else { state.chapter = ev.ch; showPanel('career'); } };
ref('rRetry').onclick = () => { const ev = race.ev; quitRace(); startEvent(ev.quick ? Object.assign({}, ev) : ev); };
ref('pResume').onclick = () => togglePause(false);
ref('pRestart').onclick = () => { const ev = race.ev; quitRace(); startEvent(ev); };
ref('pQuit').onclick = () => { const ev = race.ev; quitRace(); showPanel(ev.quick ? 'title' : 'career'); };
ref('pausebtn').onclick = () => togglePause(true);
ref('fs').onclick = () => { try { const p = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
addEventListener('storage', e => { if (e.key !== KEY) return; save = loadSave(); if (state.mode === 'menu') showPanel(state.panel); });

/* ---------------- loop ---------------- */
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  if (!root.isConnected) return;
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  try {
    if (state.mode === 'race' && race) {
      if (!state.paused) { const steps = Math.ceil(dt / 0.017); for (let i = 0; i < steps; i++) raceTick(dt / steps); }
      draw(race.w.sc);
    } else if (studio) studioTick(dt);
  } catch (e) { if (!loop.warned) { loop.warned = true; console.error('Dustline frame error', e); const g = ref('goal'); if (g) g.textContent = 'Something went wrong: ' + String(e && e.message || e).slice(0, 120); } }
}
applyQuality(); resize(); enterStudio(); syncSettings(); showPanel('title');
requestAnimationFrame(loop);
if (window.__dlTest) root.__dl = { tick: d => raceTick(d), startEvent, CHAPTERS, get race() { return race; }, keys, state, save: () => save };
})();


})();
