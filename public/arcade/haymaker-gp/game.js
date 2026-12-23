(() => { const scene = document.querySelector('.scene');
(function(){
'use strict';
/* ---------- tracks (pure maths, no 3D library) ---------- */
var TAU = Math.PI * 2;
var HW = 9, SH = 4.5, DS = 2.5;
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function lerp(a, b, t){ return a + (b - a) * t; }
function wrapA(a){ while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
function smooth01(t){ t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function rng(seed){ var s = seed >>> 0; return function(){ s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* a closed smooth path through hand-placed points, with rolling ground added on top */
function spline(P){ var n = P.length; return function(u){ var t = (((u % 1) + 1) % 1) * n, i = Math.floor(t) % n, f = t - Math.floor(t), a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n], f2 = f * f, f3 = f2 * f, o = [0, 0, 0], k;
  for (k = 0; k < 3; k++) o[k] = 0.5 * ((2 * b[k]) + (-a[k] + c[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f2 + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * f3); return o; }; }
function hills(fn, amp, n, ph){ return function(u){ var o = fn(u); o[1] += amp * Math.sin(TAU * n * u + ph) * (1 - Math.pow(Math.cos(Math.PI * u), 16)); return o; }; }
var TRACKS = [
  { id: 'cinder', name: 'Cinder Peak', tag: 'Volcano · figure eight · lava bridge',
    curve: function(u){ var a = TAU * u;
      return [255 * Math.cos(a) + 30 * Math.sin(3 * a),
              16 + 10 * Math.sin(a) + 4 * Math.sin(3 * a + 1) + 2.2 * Math.sin(7 * a),
              165 * Math.sin(2 * a) + 26 * Math.cos(3 * a + 0.4) + 8 * Math.sin(6 * a)]; },
    ramps: [{at: 0.215, len: 17, h: 3.0}, {at: 0.65, len: 15, h: 2.7}],
    pads: [{at: 0.1, d: 3}, {at: 0.2, d: 0}, {at: 0.2, d: -5}, {at: 0.2, d: 5}, {at: 0.42, d: -3}, {at: 0.635, d: 0}, {at: 0.72, d: 4}, {at: 0.92, d: -3}],
    boxes: [0.13, 0.45, 0.7, 0.95], coins: [0.045, 0.35, 0.54, 0.85], ice: [],
    theme: { skyTop: 0x0b0716, skyHor: 0x5a1d1a, fog: 0x2a1014, fogNear: 90, fogFar: 640, sun: 0xff9a6a, sunI: 1.5, hemiSky: 0x70425a, hemiGnd: 0x2a0c08, hemiI: 1.25, sunDir: [-0.5, 0.42, -0.6],
      ground: 0x241a1e, ground2: 0x4a2a22, shoulder: 0x3a2a28, road: 0x2c2a30, neon: 0xff5a1e, neon2: 0xffc23a, liquid: 'lava', liquidY: -5, stars: 1, aurora: 0, amb: 'ember', props: 'volcano', follow: 1, bloom: 0.75,
      music: {bpm: 148, root: 45, scale: [0, 3, 5, 7, 10], prog: [0, -4, -2, -5]} } },
  { id: 'frost', name: 'Frostbite Pass', tag: 'Glacier · rolling hills · black ice',
    curve: function(u){ var a = TAU * u; var r = 215 * (1 + 0.2 * Math.sin(3 * a) + 0.13 * Math.cos(5 * a + 1) + 0.05 * Math.sin(8 * a + 2));
      return [r * Math.cos(a) * 1.18, 24 + 13 * Math.sin(2 * a + 0.5) + 6.5 * Math.sin(5 * a) + 2.5 * Math.sin(11 * a + 1), r * Math.sin(a) * 0.86]; },
    ramps: [{at: 0.3, len: 16, h: 2.9}, {at: 0.8, len: 14, h: 2.6}],
    pads: [{at: 0.15, d: -3}, {at: 0.285, d: 0}, {at: 0.285, d: 5}, {at: 0.285, d: -5}, {at: 0.45, d: 3}, {at: 0.66, d: -3}, {at: 0.785, d: 0}, {at: 0.93, d: 2}],
    boxes: [0.18, 0.34, 0.55, 0.87], coins: [0.035, 0.255, 0.4, 0.635, 0.975], ice: [[0.19, 0.235], [0.67, 0.7], [0.835, 0.865]],
    theme: { skyTop: 0x07122e, skyHor: 0x3f7aa8, fog: 0x4b7ea6, fogNear: 110, fogFar: 700, sun: 0xcfe6ff, sunI: 1.9, hemiSky: 0x9fc8ff, hemiGnd: 0x44566e, hemiI: 1.35, sunDir: [0.45, 0.5, 0.55],
      ground: 0xdfeaf5, ground2: 0x8fb0cf, shoulder: 0xc7d8ea, road: 0x343c4a, neon: 0x3fe0ff, neon2: 0xb48cff, liquid: 'water', liquidY: -5, stars: 1, aurora: 1, amb: 'snow', props: 'ice', follow: 1, bloom: 0.6,
      music: {bpm: 140, root: 50, scale: [0, 2, 4, 7, 9], prog: [0, 5, -3, 2]} } },
  { id: 'knot', name: 'Skyline Knot', tag: 'Neon city · triple overpass · technical',
    curve: function(u){ var a = TAU * u;
      return [82 * (Math.sin(a) + 2 * Math.sin(2 * a)) + 10 * Math.sin(8 * a), 30 - 13 * Math.sin(3 * a) + 3 * Math.sin(6 * a + 0.5), 82 * (Math.cos(a) - 2 * Math.cos(2 * a)) + 10 * Math.cos(8 * a)]; },
    ramps: [{at: 0.275, len: 15, h: 2.8}, {at: 0.67, len: 15, h: 2.8}],
    pads: [{at: 0.09, d: -3}, {at: 0.262, d: 0}, {at: 0.262, d: 5}, {at: 0.262, d: -5}, {at: 0.4, d: 3}, {at: 0.57, d: -3}, {at: 0.657, d: 0}, {at: 0.88, d: 3}],
    boxes: [0.02, 0.19, 0.41, 0.59, 0.79, 0.98], coins: [0.055, 0.14, 0.22, 0.46, 0.52, 0.76, 0.84], ice: [],
    theme: { skyTop: 0x05040f, skyHor: 0x3b1a5e, fog: 0x1c1030, fogNear: 100, fogFar: 760, sun: 0xb9a2ff, sunI: 1.3, hemiSky: 0x7a66c8, hemiGnd: 0x22183a, hemiI: 1.45, sunDir: [0.3, 0.6, -0.5],
      ground: 0x12101e, ground2: 0x1c1830, shoulder: 0x26223a, road: 0x23222e, neon: 0xff2fb0, neon2: 0x25e6ff, liquid: 'grid', liquidY: -15, stars: 1, aurora: 0, amb: 'none', props: 'city', follow: 0, bloom: 0.9,
      music: {bpm: 156, root: 43, scale: [0, 3, 5, 7, 10], prog: [0, 3, -2, -4]} } },
  { id: 'tokyo', name: 'Lantern Row', tag: 'Dense downtown · rain · flyover jump',
    curve: hills(spline([[0,22,0],[110,22,0],[172,23,-10],[200,25,-58],[196,28,-118],[226,31,-162],[204,35,-212],[146,38,-222],[96,36,-186],[40,33,-204],[-22,35,-186],[-56,38,-128],[-60,39,-60],[-60,36,36],[-88,29,98],[-146,23,132],[-206,19,116],[-240,18,64],[-224,19,16],[-168,21,0],[-90,22,0]]), 1.7, 7, 0.6),
    ramps: [{at: 0.545, len: 15, h: 2.8}, {at: 0.915, len: 13, h: 2.4}],
    pads: [{at: 0.03, d: -3}, {at: 0.25, d: 3}, {at: 0.42, d: -3}, {at: 0.535, d: 0}, {at: 0.535, d: 5}, {at: 0.535, d: -5}, {at: 0.72, d: 3}, {at: 0.905, d: 0}],
    boxes: [0.08, 0.3, 0.5, 0.68, 0.86], coins: [0.05, 0.2, 0.38, 0.62, 0.78, 0.96], ice: [[0.335, 0.365, 3], [0.74, 0.775, 3]],
    theme: { music: {bpm: 150, root: 46, scale: [0, 2, 3, 7, 8], prog: [0, -2, 3, -4]} } },
  { id: 'jungle', name: 'Mossback Run', tag: 'Thick jungle · mud · canopy bridge',
    curve: hills(spline([[0,30,0],[105,30,0],[172,32,22],[204,38,80],[184,46,136],[212,53,190],[172,60,236],[104,62,226],[58,57,176],[-6,53,150],[-40,48,60],[-66,41,-36],[-40,29,-112],[-84,21,-176],[-156,17,-206],[-226,18,-178],[-250,23,-110],[-296,28,-56],[-262,31,-4],[-190,30,10],[-100,30,2]]), 2.0, 9, 0),
    ramps: [{at: 0.43, len: 15, h: 2.8}, {at: 0.905, len: 14, h: 2.6}],
    pads: [{at: 0.02, d: -3}, {at: 0.17, d: 3}, {at: 0.3, d: -3}, {at: 0.42, d: 0}, {at: 0.42, d: 5}, {at: 0.42, d: -5}, {at: 0.7, d: 3}, {at: 0.86, d: -2}],
    boxes: [0.09, 0.27, 0.52, 0.72, 0.94], coins: [0.05, 0.2, 0.35, 0.57, 0.68, 0.83], ice: [[0.6, 0.655, 2], [0.765, 0.8, 2]],
    theme: { music: {bpm: 132, root: 48, scale: [0, 3, 5, 7, 10], prog: [0, 5, 3, -2]} } }
];

function buildTrack(def){
  var M = 6000, i, j, raw = [], cum = [0];
  for (i = 0; i <= M; i++) raw.push(def.curve(i / M));
  for (i = 1; i <= M; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][2] - raw[i - 1][2]));
  var L = cum[M], N = Math.round(L / DS), ds = L / N;
  var tr = { def: def, N: N, ds: ds, L: L, px: new Float32Array(N), py: new Float32Array(N), pz: new Float32Array(N), tx: new Float32Array(N), tz: new Float32Array(N),
    rx: new Float32Array(N), rz: new Float32Array(N), bank: new Float32Array(N), curv: new Float32Array(N), line: new Float32Array(N), vmax: new Float32Array(N), ice: new Uint8Array(N), yaw: new Float32Array(N) };
  var k = 0;
  for (i = 0; i < N; i++){ var s = i * ds; while (k < M - 1 && cum[k + 1] < s) k++; var f = (s - cum[k]) / Math.max(1e-6, cum[k + 1] - cum[k]);
    tr.px[i] = lerp(raw[k][0], raw[k + 1][0], f); tr.py[i] = lerp(raw[k][1], raw[k + 1][1], f); tr.pz[i] = lerp(raw[k][2], raw[k + 1][2], f); }
  function idx(a){ return ((a % N) + N) % N; }
  tr.idx = idx; tr.at = function(u){ return idx(Math.round(u * N)); };
  for (i = 0; i < N; i++){ var a = idx(i - 1), b = idx(i + 1); var dx = tr.px[b] - tr.px[a], dz = tr.pz[b] - tr.pz[a], l = Math.hypot(dx, dz) || 1;
    tr.tx[i] = dx / l; tr.tz[i] = dz / l; tr.rx[i] = -dz / l; tr.rz[i] = dx / l; tr.yaw[i] = Math.atan2(dx, dz); }
  var c0 = new Float32Array(N);
  for (i = 0; i < N; i++) c0[i] = wrapA(tr.yaw[idx(i + 1)] - tr.yaw[idx(i - 1)]) / (2 * ds);
  function box(src, w){ var o = new Float32Array(N), acc = 0, n = 2 * w + 1; for (j = -w; j <= w; j++) acc += src[idx(j)]; for (var q = 0; q < N; q++){ o[q] = acc / n; acc += src[idx(q + w + 1)] - src[idx(q - w)]; } return o; }
  var c1 = box(c0, 4); tr.curv = c1;
  var bk = new Float32Array(N); for (i = 0; i < N; i++) bk[i] = clamp(c1[i] * 15, -0.36, 0.36);
  bk = box(box(bk, 7), 5); for (i = 0; i < N; i++) tr.bank[i] = Math.tan(bk[i]);
  var cw = box(box(c0, 16), 10);
  for (i = 0; i < N; i++) tr.line[i] = clamp(-cw[i] * 330, -(HW - 3), HW - 3);
  /* jump ramps */
  tr.ramps = [];
  (def.ramps || []).forEach(function(r){ var i0 = tr.at(r.at), n = Math.round(r.len / ds); for (j = 0; j <= n; j++) tr.py[idx(i0 + j)] += r.h * Math.pow(j / n, 1.7); tr.ramps.push({i0: i0, i1: idx(i0 + n), n: n}); });
  (def.ice || []).forEach(function(z){ for (j = tr.at(z[0]); j !== tr.at(z[1]); j = idx(j + 1)) tr.ice[j] = z[2] || 1; });
  tr.iceS = box(Float32Array.from(tr.ice, function(v){ return v ? 1 : 0; }), 3); tr.my = new Float32Array(N); for (i = 0; i < N; i++) tr.my[i] = (tr.py[idx(i + 1)] - tr.py[idx(i - 1)]) / 2;
  tr.ramps.forEach(function(r){ tr.my[r.i1] = tr.py[r.i1] - tr.py[idx(r.i1 - 1)]; tr.my[idx(r.i1 + 1)] = 0; });
  /* corner speed limits with a braking pass */
  for (i = 0; i < N; i++){ var rr = 1 / Math.max(1e-4, Math.abs(c1[i])); tr.vmax[i] = Math.min(120, 2.5 * rr / (1 + 0.0169 * rr)); if (tr.ice[i]) tr.vmax[i] = Math.min(tr.vmax[i], Math.sqrt((tr.ice[i] === 1 ? 52 : 82) * rr)); }
  for (var pass = 0; pass < 2; pass++) for (i = N - 1; i >= 0; i--){ var nx = tr.vmax[idx(i + 1)]; tr.vmax[i] = Math.min(tr.vmax[i], Math.sqrt(nx * nx + 2 * 34 * ds)); }
  tr.pads = (def.pads || []).map(function(p){ return {i: tr.at(p.at), d: p.d}; });
  tr.boxRows = (def.boxes || []).map(function(u){ return tr.at(u); });
  tr.coinRows = (def.coins || []).map(function(u){ return tr.at(u); });
  /* ground height and frame at a world point near sample i */
  tr.locate = function(x, z, hint, out){
    var best = hint, bd = 1e18, w = 14, q, n2, ddx, ddz, dd;
    for (q = -w; q <= w; q++){ n2 = idx(hint + q); ddx = x - tr.px[n2]; ddz = z - tr.pz[n2]; dd = ddx * ddx + ddz * ddz; if (dd < bd){ bd = dd; best = n2; } }
    var ii = best, rx0 = x - tr.px[ii], rz0 = z - tr.pz[ii], al = rx0 * tr.tx[ii] + rz0 * tr.tz[ii], n1, rx1, rz1, al1, tries = 0;
    if (al < 0){ ii = idx(ii - 1); rx0 = x - tr.px[ii]; rz0 = z - tr.pz[ii]; al = rx0 * tr.tx[ii] + rz0 * tr.tz[ii]; }
    for (;;){ n1 = idx(ii + 1); rx1 = x - tr.px[n1]; rz1 = z - tr.pz[n1]; al1 = rx1 * tr.tx[n1] + rz1 * tr.tz[n1]; if (al1 <= 0 || tries++ > 2) break; ii = n1; rx0 = rx1; rz0 = rz1; al = al1; }
    if (al < 0) al = 0; if (al1 > 0) al1 = 0;
    var fr = (al - al1) > 1e-6 ? al / (al - al1) : 0;
    var d = lerp(rx0 * tr.rx[ii] + rz0 * tr.rz[ii], rx1 * tr.rx[n1] + rz1 * tr.rz[n1], fr);
    var dc = clamp(d, -(HW + SH), HW + SH);
    out.i = ii; out.f = fr; out.d = d;
    var y0 = tr.py[ii], y1 = tr.py[n1], m0 = tr.my[ii], m1 = tr.my[n1], f2 = fr * fr, f3 = f2 * fr;
    out.y = (2 * f3 - 3 * f2 + 1) * y0 + (f3 - 2 * f2 + fr) * m0 + (-2 * f3 + 3 * f2) * y1 + (f3 - f2) * m1 + dc * lerp(tr.bank[ii], tr.bank[n1], fr);
    return out;
  };
  tr.point = function(sIdx, d, out){ var i0 = idx(Math.floor(sIdx)), i1 = idx(i0 + 1), fr = sIdx - Math.floor(sIdx);
    var rxx = lerp(tr.rx[i0], tr.rx[i1], fr), rzz = lerp(tr.rz[i0], tr.rz[i1], fr);
    out.x = lerp(tr.px[i0], tr.px[i1], fr) + rxx * d; out.z = lerp(tr.pz[i0], tr.pz[i1], fr) + rzz * d;
    out.y = lerp(tr.py[i0], tr.py[i1], fr) + d * lerp(tr.bank[i0], tr.bank[i1], fr); return out; };
  return tr;
}
/* ---------- race simulation (no 3D library) ---------- */
var MAXV = 62, ACC = 30, BRK = 58, GRAV = 42, LAPS = 3, NK = 8;
var DRIVERS = [
  {name: 'You', color: 0xff4a2b, trim: 0xffd23a},
  {name: 'Bruno', color: 0x2f7bff, trim: 0xffffff, speed: 1.02, corner: 1.05, drift: 0.95, line: 1.0, mean: 0.8},
  {name: 'Kid Cinder', color: 0xff9a1f, trim: 0x2b1b12, speed: 1.01, corner: 1.07, drift: 1.0, line: 0.95, mean: 0.5},
  {name: 'Queen Bea', color: 0xf2c200, trim: 0x1a1a1a, speed: 1.0, corner: 1.03, drift: 0.9, line: 0.9, mean: 0.9},
  {name: 'Lefty Lou', color: 0x23c36b, trim: 0xf4f4f4, speed: 0.995, corner: 1.02, drift: 0.8, line: 0.85, mean: 0.6},
  {name: 'Dynamo', color: 0xd04cff, trim: 0x30e0ff, speed: 0.99, corner: 1.04, drift: 0.85, line: 1.0, mean: 0.4},
  {name: 'Tank', color: 0x8a94a6, trim: 0xff3b3b, speed: 1.005, corner: 0.98, drift: 0.6, line: 0.8, mean: 1.0},
  {name: 'Slip Sato', color: 0x19d3c5, trim: 0xff5fa2, speed: 0.985, corner: 1.06, drift: 1.0, line: 0.9, mean: 0.3}
];
var ITEMS = {
  nitro: {icon: 'nitro', name: 'Nitro'}, triple: {icon: 'nitro', name: 'Triple nitro'}, glove: {icon: 'glove', name: 'Haymaker'},
  sponge: {icon: 'sponge', name: 'Wet sponge'}, guard: {icon: 'guard', name: 'Guard up'}, bell: {icon: 'bell', name: 'Bell ringer'}, storm: {icon: 'storm', name: 'Lights out'}
};
var ITEM_W = [
  {sponge: 40, guard: 30, nitro: 20, bell: 10},
  {sponge: 20, guard: 15, nitro: 25, glove: 25, bell: 15},
  {glove: 30, nitro: 20, triple: 20, bell: 15, guard: 10, storm: 5},
  {triple: 35, glove: 30, storm: 15, nitro: 10, bell: 10}
];
var NOINP = {steer: 0, thr: 0, brk: 0, drift: false, item: false, back: false};

function newSim(tr, diff, demo, fx){
  var N = tr.N, ds = tr.ds, idx = tr.idx, rnd = rng(1234 + ((Math.random() * 1e6) | 0)), loc = {i: 0, f: 0, d: 0, y: 0}, pt = {x: 0, y: 0, z: 0};
  var S = { tr: tr, karts: [], t: 0, state: 'count', countT: 3.8, demo: demo, diff: diff, pin: {steer: 0, thr: 0, brk: 0, drift: false, item: false, back: false},
    assist: false, gloves: [], sponges: [], rings: [], boxes: [], coins: [], order: [], thrSince: -1, stormT: 0 };
  function wrapS(a){ a = ((a % N) + N) % N; return a > N / 2 ? a - N : a; }
  S.wrapS = wrapS;
  tr.boxRows.forEach(function(r){ [-6, -2, 2, 6].forEach(function(d){ S.boxes.push({s: r, d: d, t: 0}); }); });
  tr.coinRows.forEach(function(r){ for (var q = 0; q < 5; q++){ var si = idx(r + q * 2); S.coins.push({s: si, d: clamp(tr.line[si], -6, 6), t: 0}); } });
  var dBase = [0.915, 0.975, 1.03][diff];
  for (var n = 0; n < NK; n++){
    var D = DRIVERS[n], isP = n === 0, slot = isP ? NK - 1 : n - 1, row = Math.floor(slot / 2);
    var sIdx = N - (3.2 + row * 2.9 + (slot % 2) * 1.2), d0 = (slot % 2 ? 3.3 : -3.3);
    tr.point(sIdx, d0, pt);
    var k = { id: n, name: D.name, D: D, isPlayer: isP, auto: demo || !isP, x: pt.x, y: pt.y, z: pt.z, vx: 0, vy: 0, vz: 0, yaw: tr.yaw[idx(Math.floor(sIdx))], steer: 0, w: 0, relT: 0, slip: 0, ax: 0, ay: 0, side: 0, px: pt.x, py: pt.y, pz: pt.z, pyaw: tr.yaw[idx(Math.floor(sIdx))],
      i: idx(Math.floor(sIdx)), f: 0, d: d0, gy: pt.y, air: 0, hop: false, drift: 0, driftReq: false, charge: 0, tier: 0, boostT: 0, spinT: 0, inv: 0, shield: 0, slowT: 0, coins: 0,
      item: null, itemN: 0, rollT: 0, prog: sIdx - N, ps: sIdx, lap: 0, finished: false, finT: 0, rank: slot + 1, draft: 0, slope: 0, bankS: 0, trick: false, trickT: 0, stuckT: 0, wrongT: 0,
      inp: {steer: 0, thr: 0, brk: 0, drift: false, item: false, back: false}, pDrift: false, pItem: false, lapStart: 0, bestLap: 0, laps: [], squash: 0, wheel: 0, topMul: 1, speed: 0, vf: 0, landed: 0, wallT: 0, load: 1,
      ai: { speed: (D.speed || 1), corner: (D.corner || 1) * [0.93, 1.0, 1.05][diff], drift: (D.drift || 0.9) * [0.55, 0.9, 1.1][diff], line: D.line || 0.9, mean: D.mean || 0.5, lane: (rnd() - 0.5) * 3, itemT: 1, driftT: 0, laneT: 0, startB: rnd() < [0.15, 0.5, 0.85][diff], trickP: [0.3, 0.6, 0.9][diff] } };
    S.karts.push(k);
  }
  S.player = S.karts[0];

  function boost(k, dur, quiet){ if (k.boostT < dur) k.boostT = dur; var sy = Math.sin(k.yaw), cy = Math.cos(k.yaw); k.vx += sy * 5; k.vz += cy * 5; if (!quiet) fx('boost', k, dur); }
  S.boost = boost;
  function hit(k, kind, by){
    if (k.inv > 0 || k.finished && !k.isPlayer) return false;
    if (k.shield > 0){ k.shield = 0; k.inv = 0.6; fx('shieldpop', k); return false; }
    k.spinT = kind === 'sponge' ? 0.85 : kind === 'storm' ? 0.5 : 1.15; k.inv = k.spinT + 1.2; k.drift = 0; k.charge = 0; k.tier = 0; k.boostT = 0; k.driftReq = false;
    var m = kind === 'storm' ? 0.6 : 0.4; k.vx *= m; k.vz *= m; if (kind !== 'storm' && k.air <= 0) k.vy = 5;
    k.coins = Math.max(0, k.coins - 2); fx('hit', k, kind, by); return true;
  }
  S.hit = hit;
  function giveItem(k){
    var tbl = ITEM_W[k.rank <= 1 ? 0 : k.rank <= 3 ? 1 : k.rank <= 5 ? 2 : 3], tot = 0, key; for (key in tbl) tot += tbl[key];
    var r = rnd() * tot; for (key in tbl){ r -= tbl[key]; if (r <= 0) break; }
    k.item = key; k.itemN = key === 'triple' ? 3 : 1; k.ai.itemT = 0.7 + rnd() * 1.6; fx('item', k, key);
  }
  function useItem(k, back){
    var it = k.item; if (!it || k.rollT > 0 || k.spinT > 0) return;
    k.itemN--; if (k.itemN <= 0) k.item = null;
    if (it === 'nitro') boost(k, 1.7); else if (it === 'triple') boost(k, 1.15);
    else if (it === 'guard'){ k.shield = 10; fx('guard', k); }
    else if (it === 'sponge'){ S.sponges.push({s: idx(k.i + k.f + (back === 'fwd' ? 14 : -2.2)), d: clamp(k.d, -HW, HW), t: 50, owner: k, arm: 0.5}); if (S.sponges.length > 24) S.sponges.shift(); fx('sponge', k); }
    else if (it === 'glove'){ var tg = null; if (!back) for (var q = 0; q < NK; q++){ var o = S.karts[q]; if (o.rank === k.rank - 1) tg = o; }
      S.gloves.push({s: k.i + k.f + (back ? -1.5 : 1.5), d: k.d, dir: back ? -1 : 1, v: back ? 70 : 100, tgt: tg, owner: k, life: back ? 3 : 8}); fx('glove', k); }
    else if (it === 'bell'){ S.rings.push({x: k.x, y: k.y, z: k.z, t: 0, owner: k}); fx('bell', k);
      S.karts.forEach(function(o){ if (o !== k && Math.hypot(o.x - k.x, o.z - k.z) < 17 && Math.abs(o.y - k.y) < 5){ var dx = o.x - k.x, dz = o.z - k.z, l = Math.hypot(dx, dz) || 1; if (hit(o, 'bell', k)){ o.vx += dx / l * 16; o.vz += dz / l * 16; } } }); }
    else if (it === 'storm'){ S.stormT = 0.5; fx('storm', k); S.karts.forEach(function(o){ if (o !== k && o.prog > k.prog && !o.finished){ if (hit(o, 'storm', k)) o.slowT = 3.2; } }); }
    fx('used', k, it);
  }
  S.useItem = useItem;
  function respawn(k){ var i = k.i; k.x = tr.px[i]; k.z = tr.pz[i]; k.y = tr.py[i] + 0.5; k.vx = k.vy = k.vz = 0; k.yaw = tr.yaw[i]; k.drift = 0; k.charge = 0; k.tier = 0; k.spinT = 0; k.w = 0; k.slip = 0; k.inv = 1.5; k.stuckT = 0; k.steer = 0; k.air = 0.01; fx('respawn', k); }
  S.respawn = respawn;

  /* ----- rival brains ----- */
  function aiInput(k, dt){
    var inp = k.inp, ai = k.ai, vf = k.vf, sp = Math.hypot(k.vx, k.vz), q, o;
    var look = 8 + sp * 0.36, js = k.i + k.f + look / ds, ji = idx(Math.round(js));
    var tgtD = tr.line[ji] * ai.line + ai.lane * 0.6, sK = k.i + k.f;
    for (q = 0; q < NK; q++){ o = S.karts[q]; if (o === k) continue; var da = wrapS(o.i + o.f - sK) * ds;
      if (da > 0.5 && da < 15 && Math.abs(o.d - tgtD) < 2.9 && o.speed < sp + 3){ var side = o.d > k.d ? -1 : 1; if (Math.abs(o.d + side * 3.5) > HW - 1.5) side = -side; tgtD = o.d + side * 3.5; } }
    for (q = 0; q < S.sponges.length; q++){ var spg = S.sponges[q], dsp = wrapS(spg.s - sK) * ds; if (dsp > 0 && dsp < 30 && Math.abs(spg.d - tgtD) < 2.3) tgtD = spg.d + (spg.d > 0 ? -3.2 : 3.2); }
    if (!k.item && k.rollT <= 0) for (q = 0; q < S.boxes.length; q++){ var bx = S.boxes[q], dbx = wrapS(bx.s - sK) * ds; if (bx.t <= 0 && dbx > 4 && dbx < 48 && Math.abs(bx.d - tgtD) < 2.4) tgtD = bx.d; }
    for (q = 0; q < tr.pads.length; q++){ var pd = tr.pads[q], dpd = wrapS(pd.i - sK) * ds; if (dpd > 4 && dpd < 46 && Math.abs(pd.d - tgtD) < 4.5) tgtD = pd.d; }
    tgtD = clamp(tgtD, -(HW - 1.7), HW - 1.7);
    tr.point(((js % N) + N) % N, tgtD, pt);
    var head = (k.drift && sp > 12) ? Math.atan2(k.vx, k.vz) + k.drift * 0.12 : k.yaw;
    var err = wrapA(Math.atan2(pt.x - k.x, pt.z - k.z) - head);
    inp.steer = clamp(err * 2.6, -1, 1);
    var cA = tr.curv[idx(k.i + 5)], cB = tr.curv[idx(k.i + 12)], cC = tr.curv[idx(k.i + 20)];
    var vlim = Math.min(tr.vmax[idx(k.i + 1)], tr.vmax[idx(k.i + 4)]) * ai.corner * (k.drift ? 1.1 : 1) + 1;
    inp.thr = vf < vlim ? 1 : vf < vlim + 3 ? 0.4 : 0; inp.brk = vf > vlim + 7 ? 1 : 0;
    if (Math.abs(err) > 1.2 && vf > 25){ inp.thr = 0.2; inp.brk = 0.5; }
    /* drifting */
    ai.driftT -= dt;
    if (!k.drift){ var want = ai.drift > 0.5 && ai.driftT <= 0 && k.air <= 0 && vf > 36 && vf < Math.min(tr.vmax[idx(k.i + 9)], tr.vmax[idx(k.i + 16)], tr.vmax[idx(k.i + 24)]) * 1.16 && Math.abs(cB) < 0.03 && Math.abs(cC) < 0.03 && !tr.ice[k.i] && Math.abs(cA) > 0.0125 * (1.6 - ai.drift * 0.5) && cA * cB > 0 && Math.abs(cB) > 0.011 && cA * cC > 0 && Math.abs(k.d) < HW - 2;
      if (want){ inp.drift = true; inp.steer = cA > 0 ? 1 : -1; ai.hold = 0.55; } else if (ai.hold > 0){ ai.hold -= dt; inp.drift = true; inp.steer = cA > 0 ? 1 : -1; } else inp.drift = false; }
    else { ai.hold = 0; var keep = cA * k.drift > 0.006 || (tr.curv[idx(k.i + 2)] * k.drift > 0.008); if (Math.abs(k.d) > HW - 0.5) keep = false; inp.drift = keep; if (!keep) ai.driftT = 0.9; }
    /* air tricks */
    if (k.air > 0.18 && !k.hop && !k.trick && rnd() < ai.trickP * dt * 8) inp.drift = !k.pDrift;
    /* items */
    inp.item = false; inp.back = false;
    if (k.item && k.rollT <= 0 && S.state === 'race'){ ai.itemT -= dt; var it = k.item, use = false, straight = Math.abs(cA) < 0.006 && Math.abs(cB) < 0.008;
      if (ai.itemT <= 0){
        if (it === 'nitro' || it === 'triple') use = straight && k.boostT <= 0 && k.air <= 0;
        else if (it === 'guard'){ use = ai.itemT < -4; for (q = 0; q < S.gloves.length; q++) if (S.gloves[q].tgt === k && Math.abs(wrapS(S.gloves[q].s - sK)) * ds < 45) use = true; }
        else if (it === 'storm') use = k.rank >= 3;
        else for (q = 0; q < NK; q++){ o = S.karts[q]; if (o === k) continue; var gap = wrapS(o.i + o.f - sK) * ds;
          if (it === 'glove' && gap > 6 && gap < 110 && o.rank < k.rank) use = true;
          if (it === 'sponge' && gap < -3 && gap > -20) use = true;
          if (it === 'bell' && Math.abs(gap) < 12 && Math.abs(o.d - k.d) < 12) use = true; }
        if (ai.itemT < -7 && it !== 'guard') use = true;
        if (use){ inp.item = !k.pItem; ai.itemT = 0.5 + rnd(); } } }
    /* unstick */
    if (S.state === 'race' && Math.abs(vf) < 5 && k.spinT <= 0){ k.stuckT += dt; if (k.stuckT > 1.2){ inp.brk = 1; inp.thr = 0; inp.steer = -inp.steer; } if (k.stuckT > 2.6) respawn(k); } else if (k.stuckT > 0) k.stuckT = Math.max(0, k.stuckT - dt * 2);
  }

  function stepKart(k, dt){
    var inp = k.inp, q;
    if (S.state === 'count' || (k.finished && !k.isPlayer && k.finT + 6 < S.t)) { inp = NOINP; }
    if (k.spinT > 0){ k.spinT -= dt; inp = NOINP; }
    if (k.inv > 0) k.inv -= dt; if (k.shield > 0) k.shield -= dt; if (k.slowT > 0) k.slowT -= dt; if (k.wallT > 0) k.wallT -= dt;
    if (k.rollT > 0){ k.rollT -= dt; if (k.rollT <= 0) giveItem(k); }
    var dPress = inp.drift && !k.pDrift, iPress = inp.item && !k.pItem; k.pDrift = inp.drift; k.pItem = inp.item;
    if (iPress && S.state === 'race') useItem(k, inp.back);
    /* the wheel: quick off centre, slower near full lock, fastest when straightening or counter-steering */
    var back2 = Math.abs(inp.steer) < Math.abs(k.steer) || inp.steer * k.steer < 0, sr = (back2 ? 13 : Math.abs(k.steer) < 0.5 ? 8.5 : 5.2) * dt; k.steer += clamp(inp.steer - k.steer, -sr, sr);
    var sy = Math.sin(k.yaw), cy = Math.cos(k.yaw), vf = k.vx * sy + k.vz * cy, vl = -k.vx * cy + k.vz * sy;
    var grounded = k.air <= 0, onRoad = Math.abs(k.d) <= HW + 0.6, ice = tr.ice[k.i] === 1 && onRoad, soft = tr.ice[k.i] > 1 && onRoad;
    var top0 = MAXV * k.topMul * (1 + k.coins * 0.005), top = top0;
    if (k.slowT > 0) top *= 0.7;
    if (!onRoad && k.boostT <= 0) top *= 0.6; else if (soft && k.boostT <= 0) top *= tr.ice[k.i] === 2 ? 0.9 : 0.96;
    if (k.boostT > 0){ top *= 1.3; k.boostT -= dt; }
    if (S.state === 'count'){ vf *= Math.exp(-6 * dt); vl *= Math.exp(-6 * dt); }
    if (grounded){
      if (inp.thr > 0 && vf < top) vf += (k.boostT > 0 ? 64 : ACC * (1 - 0.34 * Math.pow(clamp(Math.abs(k.ay) / 112, 0, 1), 2)) * (0.8 + 0.2 * k.load)) * inp.thr * (1 - 0.86 * Math.pow(Math.max(0, vf) / top, 2)) * dt;
      if (vf > top) vf -= Math.min(vf - top, (16 + (onRoad ? 0 : 34)) * dt);
      if (inp.brk > 0){ if (vf > 0.5) vf -= BRK * inp.brk * dt; else vf = Math.max(-17, vf - 24 * dt); }
      if (inp.thr <= 0 && inp.brk <= 0) vf -= vf * 0.55 * dt;
      vf -= 15 * k.slope * dt; vl -= 9 * k.bankS * dt;
      /* drift state */
      if (dPress && S.state === 'race' && k.spinT <= 0 && !k.drift){ k.vy = clamp(k.vy, -8, 4) + 5.9; k.hop = true; k.driftReq = true; k.air = 0.001; fx('hop', k); }
      if (k.driftReq && !inp.drift) k.driftReq = false;
      if (k.driftReq && !k.drift && k.air <= 0 && Math.abs(k.steer) > 0.3 && vf > 24){ k.drift = k.steer > 0 ? 1 : -1; k.charge = 0; k.tier = 0; k.driftReq = false; fx('drift', k); }
      if (k.drift){
        k.charge += dt * (0.8 + 0.75 * Math.max(0, k.steer * k.drift)) * clamp(vf / 50, 0.5, 1.2);
        var tier = k.charge >= 4 ? 3 : k.charge >= 2.35 ? 2 : k.charge >= 1.05 ? 1 : 0; if (tier !== k.tier){ k.tier = tier; fx('tier', k, tier); }
        if (!inp.drift || vf < 16){ if (k.tier > 0 && vf >= 16) boost(k, [0, 0.75, 1.4, 2.3][k.tier]); k.relT = 0.28; k.drift = 0; k.charge = 0; k.tier = 0; fx('driftend', k); vf = k.vx * sy + k.vz * cy > vf ? k.vx * sy + k.vz * cy : vf; }
      }
      if (k.relT > 0) k.relT -= dt;
      var spA = Math.abs(vf), spf = clamp(spA / MAXV, 0, 1), sp0, kk, want;
      var vx = vf * sy - vl * cy, vz = vf * cy + vl * sy;
      if (k.drift){
        /* a slide steers the direction of travel; the nose hangs inside it by a slip angle you widen or close with the wheel */
        var sIn = k.steer * k.drift; sp0 = Math.hypot(vx, vz);
        want = k.drift * (1.38 + (sIn > 0 ? 1.0 : 1.22) * sIn) * (ice ? 0.78 : soft ? 0.9 : 1) * (onRoad ? 1 : 0.85) * (0.8 + 0.2 * k.load);
        k.w += (want - k.w) * (1 - Math.exp(-9 * dt));
        var dir = Math.atan2(vx, vz) + k.w * dt;
        k.slip = wrapA(k.yaw - Math.atan2(vx, vz)); k.slip += (k.drift * (0.3 + 0.13 * Math.max(0, sIn) - 0.14 * Math.max(0, -sIn)) - k.slip) * (1 - Math.exp(-7 * dt));
        k.yaw += wrapA(dir + k.slip - k.yaw); k.ay = k.w * sp0;
        vf = sp0; k.vx = Math.sin(dir) * vf; k.vz = Math.cos(dir) * vf; k.side = Math.abs(Math.sin(k.slip) * vf);
      } else {
        /* grip driving: the nose has inertia, braking into a corner tucks it in, and the tyres can only hold so much */
        want = k.steer * (2.62 - 1.08 * spf) * clamp(spA / 8, 0, 1) * (vf < -0.5 ? -1 : 1);
        if (inp.brk > 0 && vf > 18) want *= 1.2; else if (inp.thr <= 0 && vf > 18) want *= 1.07;
        var lim = (ice ? 56 : soft ? 86 : 112) * (onRoad ? 1 : 0.8) * (0.5 + 0.5 * k.load), latA = Math.abs(want * vf); if (latA > lim) want *= lim / latA;
        if (k.spinT > 0) want = 0;
        if (k.guide && Math.abs(k.steer) < 0.08 && vf > 15){ var ge = wrapA(tr.yaw[k.i] - k.yaw); if (Math.abs(ge) < 0.45) want += clamp(ge * 1.6, -0.4, 0.4); }
        k.w += (want - k.w) * (1 - Math.exp(-(ice ? 6 : Math.abs(want) < Math.abs(k.w) ? 17 : 13) * dt));
        var sa = spA > 10 ? Math.atan2(vl, spA) : 0; /* tyres pull the nose back towards where you are going */
        k.yaw += k.w * dt - clamp(sa, -0.6, 0.6) * (k.spinT > 0 ? 0 : k.relT > 0 ? 7 : ice ? 1.2 : 2.2) * dt; k.slip = 0;
        sy = Math.sin(k.yaw); cy = Math.cos(k.yaw); vf = vx * sy + vz * cy; vl = -vx * cy + vz * sy;
        sp0 = Math.hypot(vf, vl); var grip = k.spinT > 0 ? 1.6 : ice ? 2.6 : soft ? 6.2 : (onRoad ? 11 : 6) * (0.6 + 0.4 * k.load), cap = lim * 1.2 * dt, dv = vl * (1 - Math.exp(-grip * dt));
        if (k.spinT <= 0) dv = clamp(dv, -cap, cap); vl -= dv; k.side = Math.abs(vl);
        var sp1 = Math.hypot(vf, vl), keepE = ice ? 0.95 : 0.82; if (sp1 > 1e-3){ kk = (sp1 + (sp0 - sp1) * keepE) / sp1; vf *= kk; vl *= kk; }
        if (k.spinT > 0) vf *= Math.exp(-1.6 * dt);
        k.ay = k.w * vf; k.vx = vf * sy - vl * cy; k.vz = vf * cy + vl * sy;
      }
    } else {
      k.w += (k.steer * (k.hop ? 1.9 : 1.05) - k.w) * (1 - Math.exp(-7 * dt)); k.yaw += k.w * dt; k.side = 0; k.ay *= 0.96;
      /* a little steering in the air, so you can aim a landing */
      if (!k.hop){ var ar = k.steer * 0.42 * dt, ca = Math.cos(ar), sa2 = Math.sin(ar), ox2 = k.vx; k.vx = ox2 * ca + k.vz * sa2; k.vz = k.vz * ca - ox2 * sa2; }
      if (dPress && !k.hop && !k.trick && k.air > 0.12){ k.trick = true; k.trickT = 0.55; fx('trick', k); }
    }
    k.x += k.vx * dt; k.z += k.vz * dt;
    tr.locate(k.x, k.z, k.i, loc);
    /* walls */
    var wl = HW + SH - 1.0;
    if (Math.abs(loc.d) > wl){ var sg = loc.d > 0 ? 1 : -1, over = Math.abs(loc.d) - wl, rx = tr.rx[loc.i], rz = tr.rz[loc.i];
      k.x -= rx * sg * over; k.z -= rz * sg * over; var vn = (k.vx * rx + k.vz * rz) * sg;
      if (k.vy > 2) k.vy = 2; if (vn > 0){ k.vx -= 1.35 * vn * rx * sg; k.vz -= 1.35 * vn * rz * sg; var scr = 1 - Math.min(0.36, Math.max(0, vn - 3) / 80); k.w *= 0.6; k.vx *= scr; k.vz *= scr;
        if (vn > 7){ if (k.drift){ k.drift = 0; k.charge = 0; k.tier = 0; fx('driftend', k); } if (k.wallT <= 0){ fx('wall', k, vn); k.wallT = 0.3; } } }
      var ty = tr.yaw[loc.i]; if (Math.cos(k.yaw - ty) < 0) ty += Math.PI; k.yaw += wrapA(ty - k.yaw) * Math.min(1, 6 * dt);
      tr.locate(k.x, k.z, loc.i, loc); }
    k.i = loc.i; k.f = loc.f; k.d = loc.d; k.gy = loc.y;
    /* vertical */
    k.vy -= GRAV * (k.vy < 0 && k.air > 0 ? 1.4 : 1) * dt; var yN = k.y + k.vy * dt;
    if (yN <= k.gy + (k.air <= 0 && !k.hop ? 0.45 : 0)){
      if (k.air > 0.34 && !k.hop && k.speed > 12){ var lA = Math.abs(Math.sin(wrapA(Math.atan2(k.vx, k.vz) - k.yaw))), lS = 1 - Math.min(0.2, Math.max(0, lA - 0.1) * 0.5); k.vx *= lS; k.vz *= lS; }
      if (k.air > 0.2){ k.landed = k.air; k.squash = Math.min(1, k.air * 1.4); fx('land', k, k.air); if (k.trick){ boost(k, 1.0); fx('trickland', k); } }
      k.vy = clamp((k.gy - k.y) / dt, -70, 45); k.y = k.gy; k.air = 0; k.hop = false; k.trick = false;
    } else { k.y = yN; k.air += dt; if (k.air > 0.1 && k.drift && !k.hop){ } }
    /* slope + bank for forces and looks */
    sy = Math.sin(k.yaw); cy = Math.cos(k.yaw);
    var hF = tr.locate(k.x + sy * 1.2, k.z + cy * 1.2, k.i, loc).y, hB = tr.locate(k.x - sy * 1.2, k.z - cy * 1.2, k.i, loc).y;
    var hR = tr.locate(k.x - cy * 0.8, k.z + sy * 0.8, k.i, loc).y, hL = tr.locate(k.x + cy * 0.8, k.z - sy * 0.8, k.i, loc).y;
    var pSl = k.slope; k.slope = clamp((hF - hB) / 2.4, -0.7, 0.7); var lT = k.air <= 0 ? clamp(1 + clamp((k.slope - pSl) / dt, -1.2, 1.2) * Math.max(0, k.vf) / GRAV, 0.4, 1.5) : 0.7; k.load += (lT - k.load) * Math.min(1, 8 * dt); k.bankS = clamp((hR - hL) / 1.6, -0.6, 0.6);
    var nvf = k.vx * sy + k.vz * cy; k.ax += (clamp((nvf - k.vf) / dt, -90, 90) - k.ax) * Math.min(1, 14 * dt); k.vf = nvf; k.speed = Math.hypot(k.vx, k.vz); k.wheel += k.vf * dt / 0.42;
    if (k.squash > 0) k.squash = Math.max(0, k.squash - dt * 4); if (k.trickT > 0) k.trickT -= dt;
    /* progress + laps */
    var sNow = k.i + k.f, di = wrapS(sNow - k.ps); k.prog += di; k.ps = sNow;
    var lap = Math.floor(k.prog / N) + 1;
    if (lap > k.lap && S.state === 'race'){ if (k.lap >= 1){ var lt = S.t - k.lapStart; k.laps.push(lt); if (!k.bestLap || lt < k.bestLap) k.bestLap = lt; }
      k.lap = lap; k.lapStart = S.t; if (lap > LAPS && !k.finished){ k.finished = true; k.finT = S.t; k.auto = true; fx('finish', k); } else if (lap > 1) fx('lap', k, lap); }
    if (k.isPlayer){ var along = k.vx * tr.tx[k.i] + k.vz * tr.tz[k.i]; k.wrongT = along < -6 ? k.wrongT + dt : 0; }
    if (S.state !== 'race') return;
    /* pickups */
    if (k.air < 0.5 || k.y - k.gy < 2.4){
      for (q = 0; q < S.boxes.length; q++){ var b = S.boxes[q]; if (b.t <= 0 && Math.abs(wrapS(b.s - sNow)) * ds < 2.2 && Math.abs(b.d - k.d) < 2.0){ b.t = 4; fx('box', k, b); if (!k.item && k.rollT <= 0){ k.rollT = 1.25; fx('roll', k); } } }
      for (q = 0; q < S.coins.length; q++){ var c = S.coins[q]; if (c.t <= 0 && Math.abs(wrapS(c.s - sNow)) * ds < 1.9 && Math.abs(c.d - k.d) < 1.8){ c.t = 12; k.coins = Math.min(10, k.coins + 1); fx('coin', k); } }
    }
    if (k.air <= 0){
      for (q = 0; q < tr.pads.length; q++){ var p = tr.pads[q], dp = wrapS(p.i + 2 - sNow); if (Math.abs(dp) < 2.4 && Math.abs(p.d - k.d) < 2.9 && k.boostT < 0.7){ boost(k, 1.05, true); fx('pad', k); } }
      for (q = S.sponges.length - 1; q >= 0; q--){ var s2 = S.sponges[q]; if (s2.arm <= 0 && Math.abs(wrapS(s2.s - sNow)) * ds < 1.9 && Math.abs(s2.d - k.d) < 1.7){ S.sponges.splice(q, 1); fx('splat', k); hit(k, 'sponge', s2.owner); } }
    }
    /* slipstream */
    var dr = false; if (k.vf > 38 && k.air <= 0) for (q = 0; q < NK; q++){ var o = S.karts[q]; if (o === k) continue; var ox = o.x - k.x, oz = o.z - k.z, fa = ox * sy + oz * cy, la = Math.abs(-ox * cy + oz * sy); if (fa > 3.5 && fa < 24 && la < 2.3 && Math.abs(o.y - k.y) < 3) dr = true; }
    k.draft = dr ? k.draft + dt : Math.max(0, k.draft - dt * 2.5);
    if (k.draft > 1.5){ k.draft = 0; boost(k, 1.1, true); fx('draft', k); }
  }

  S.step = function(dt){
    var q, w, k;
    for (q = 0; q < NK; q++){ k = S.karts[q]; k.px = k.x; k.py = k.y; k.pz = k.z; k.pyaw = k.yaw; }
    if (S.state === 'count'){ var pc = Math.ceil(S.countT); S.countT -= dt; var nc = Math.ceil(S.countT); if (nc !== pc && nc >= 0 && nc <= 3) fx('count', null, nc);
      if (!S.demo){ if (S.pin.thr > 0){ if (S.thrSince < 0) S.thrSince = S.countT; } else S.thrSince = -1; }
      if (S.countT <= 0){ S.state = 'race'; S.t = 0;
        S.karts.forEach(function(kk){ kk.lapStart = 0; if (kk.isPlayer && !S.demo){ if (S.thrSince > 0 && S.thrSince < 0.95 && S.thrSince > 0.05){ boost(kk, 1.7); fx('startboost', kk); } else if (S.thrSince > 1.9){ kk.spinT = 0.7; fx('stall', kk); } } else if (kk.ai.startB) boost(kk, 1.3, true); }); } }
    else S.t += dt;
    if (S.stormT > 0) S.stormT -= dt;
    var P = S.player;
    for (q = 0; q < NK; q++){ k = S.karts[q];
      if (k.auto){ aiInput(k, dt); var rb = clamp((P.prog - k.prog) * ds / 900, -0.035, 0.06) * (S.diff === 0 ? 0.5 : 1); k.topMul = k.isPlayer ? 1 : [0.915, 0.975, 1.03][S.diff] * k.ai.speed * (1 + (S.demo ? 0 : rb)); }
      else { var pi = S.pin, ps2 = pi.steer; k.guide = !!S.assist;
        if (S.assist && k.air <= 0 && k.vf > 18){ /* steering help: looks half a second ahead along the bend and nudges before you run off the road */
          var la2 = idx(k.i + Math.round(k.vf * 0.55 / ds)), ta = k.w * 0.275, cw2 = Math.cos(ta), sw2 = Math.sin(ta), fvx = k.vx * cw2 + k.vz * sw2, fvz = k.vz * cw2 - k.vx * sw2, pd2 = (k.x + fvx * 0.55 - tr.px[la2]) * tr.rx[la2] + (k.z + fvz * 0.55 - tr.pz[la2]) * tr.rz[la2], ovr = Math.abs(pd2) - (HW - 1.5);
          if (ovr > 0) ps2 = clamp(ps2 + (pd2 > 0 ? 1 : -1) * Math.min(k.drift ? 1.3 : 0.8, ovr * (k.drift ? 0.3 : 0.16)), -1, 1); }
        k.inp.steer = ps2; k.inp.thr = pi.thr; k.inp.brk = pi.brk; k.inp.drift = pi.drift; k.inp.item = pi.item; k.inp.back = pi.back; k.topMul = 1; }
      stepKart(k, dt); }
    /* kart against kart */
    for (q = 0; q < NK; q++) for (w = q + 1; w < NK; w++){ var a = S.karts[q], b = S.karts[w], dx = b.x - a.x, dz = b.z - a.z, dd = dx * dx + dz * dz;
      if (dd < 5.3 && dd > 1e-4 && Math.abs(a.y - b.y) < 1.8){ var l = Math.sqrt(dd), nx = dx / l, nz = dz / l, pen = (2.3 - l) / 2;
        a.x -= nx * pen; a.z -= nz * pen; b.x += nx * pen; b.z += nz * pen;
        var rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv < 0){ var wa = a.boostT > 0 ? 0.25 : 0.5, wb = 1 - wa; if (b.boostT > 0 && a.boostT <= 0){ wa = 0.75; wb = 0.25; }
          var j = -1.5 * rv; a.vx -= nx * j * wa; a.vz -= nz * j * wa; b.vx += nx * j * wb; b.vz += nz * j * wb; if (rv < -4) fx('bump', a.isPlayer ? a : b, -rv); } } }
    /* gloves */
    for (q = S.gloves.length - 1; q >= 0; q--){ var g = S.gloves[q]; g.life -= dt; g.s += g.dir * g.v * dt / ds; var dead = g.life <= 0;
      if (g.tgt && !g.tgt.finished){ var ga = wrapS(g.tgt.i + g.tgt.f - g.s) * ds; if (ga < 75 && ga > -4) g.d += clamp(g.tgt.d - g.d, -16 * dt, 16 * dt); else g.d += clamp(tr.line[idx(Math.round(g.s))] - g.d, -6 * dt, 6 * dt); if (ga < -8) g.tgt = null; }
      for (w = 0; w < NK && !dead; w++){ k = S.karts[w]; if (k === g.owner && g.life > (g.dir > 0 ? 7.5 : 2.6)) continue; if (Math.abs(wrapS(k.i + k.f - g.s)) * ds < 2.6 && Math.abs(k.d - g.d) < 2.0 && k.y - k.gy < 1.7){ dead = true; fx('punch', k); hit(k, 'glove', g.owner); } }
      if (dead) S.gloves.splice(q, 1); }
    for (q = S.sponges.length - 1; q >= 0; q--){ S.sponges[q].t -= dt; S.sponges[q].arm -= dt; if (S.sponges[q].t <= 0) S.sponges.splice(q, 1); }
    for (q = S.rings.length - 1; q >= 0; q--){ S.rings[q].t += dt; if (S.rings[q].t > 0.7) S.rings.splice(q, 1); }
    for (q = 0; q < S.boxes.length; q++) if (S.boxes[q].t > 0) S.boxes[q].t -= dt;
    for (q = 0; q < S.coins.length; q++) if (S.coins[q].t > 0) S.coins[q].t -= dt;
    /* places */
    S.order = S.karts.slice().sort(function(a2, b2){ if (a2.finished !== b2.finished) return a2.finished ? -1 : 1; if (a2.finished) return a2.finT - b2.finT; return b2.prog - a2.prog; });
    for (q = 0; q < NK; q++) S.order[q].rank = q + 1;
  };
  return S;
}
/* ---------- looks per track ---------- */
var LOOK = {
  cinder: { zen: 0x1d3c7c, mid: 0xd9785a, hor: 0xffb670, gndC: 0x3a2620, sunC: 0xffb77a, sunI: 5.2, dir: [-0.62, 0.36, -0.52], envI: 1.0, hemi: [0x8fa8e0, 0x7a3a22, 0.35], cloud: 0.5, cloudC: 0xffc9a0, cloudS: 0x7a4a62, stars: 0, aurora: 0,
    fogC: 0xb87a68, fogS: 0xe89a58, fogD: 0.0011, fogH: 0.2, exp: 1.02, bloom: 0.55, thr: 1.15, rays: 0.26, sat: 1.1, g1: 0x3b322f, g2: 0x5d7a2e, g3: 0x6a4638, rock: 0x5b463f, sh: 0xff5a14, shoulder: 0x7d6250, paint: 0xf4efe6, neon: 0xff6a1e, neon2: 0xffc23a, kerb: 0xd8371f, lamp: 0 },
  frost: { zen: 0x1656b4, mid: 0x6fb0ea, hor: 0xd6ecff, gndC: 0xc4d6ea, sunC: 0xffeed6, sunI: 4.0, dir: [0.5, 0.4, 0.55], envI: 0.8, hemi: [0xa9ccff, 0xc4d6ea, 0.3], cloud: 0.55, cloudC: 0xffffff, cloudS: 0x9fb6d2, stars: 0, aurora: 0,
    fogC: 0xa9cdef, fogS: 0xfff0d8, fogD: 0.0012, fogH: 0.2, exp: 0.74, bloom: 0.4, thr: 1.5, rays: 0.14, sat: 1.08, g1: 0xeaf2fb, g2: 0xd3e2f2, g3: 0x5e6876, rock: 0x6d7888, sh: 0x7fd8ef, shoulder: 0xdde9f5, paint: 0xf6f8fb, neon: 0x2fb6f0, neon2: 0x8f7bff, kerb: 0x1f86d6, lamp: 0 },
  knot: { zen: 0x070a22, mid: 0x3a2468, hor: 0xd0567a, gndC: 0x0d0b1a, sunC: 0xa7b6ff, sunI: 1.5, dir: [0.42, 0.62, -0.45], envI: 1.25, hemi: [0x6f7cff, 0x5a2470, 0.75], cloud: 0.5, cloudC: 0x8a4a86, cloudS: 0x1a1638, stars: 1, aurora: 0,
    fogC: 0x38235c, fogS: 0x8a4a86, fogD: 0.0013, fogH: 0.35, exp: 1.15, bloom: 0.8, thr: 1.0, rays: 0, sat: 1.12, g1: 0x14121f, g2: 0x1b1830, g3: 0x26223a, rock: 0x2a2838, sh: 0x000000, shoulder: 0x4a4860, paint: 0xe9ecff, neon: 0xff2fa0, neon2: 0x22dcff, kerb: 0xe0268c, lamp: 1 },
  tokyo: { zen: 0x05060f, mid: 0x1c1838, hor: 0x7a3460, gndC: 0x0a0a12, sunC: 0x9fb4ff, sunI: 1.15, dir: [-0.35, 0.7, 0.4], envI: 1.35, hemi: [0x6a78c8, 0x48244e, 0.8], cloud: 0.78, cloudC: 0x6a4270, cloudS: 0x120f24, stars: 0, aurora: 0,
    fogC: 0x2a1e40, fogS: 0x8a4878, fogD: 0.0019, fogH: 0.42, exp: 1.18, bloom: 0.85, thr: 0.95, rays: 0, sat: 1.14, g1: 0x14121f, g2: 0x1b1830, g3: 0x26223a, rock: 0x2a2838, sh: 0x000000, shoulder: 0x54545e, paint: 0xf0f0f4, neon: 0xff3a6a, neon2: 0x30e6c8, kerb: 0xe8452c, lamp: 1 },
  jungle: { zen: 0x2466a8, mid: 0x86c0bc, hor: 0xf4e4ac, gndC: 0x1c2a14, sunC: 0xfff0c4, sunI: 4.6, dir: [0.55, 0.48, -0.42], envI: 0.85, hemi: [0xb8e0c0, 0x3a4a1c, 0.38], cloud: 0.58, cloudC: 0xfff6e0, cloudS: 0x86a0a0, stars: 0, aurora: 0,
    fogC: 0x9cc4a2, fogS: 0xfff2b4, fogD: 0.0021, fogH: 0.45, exp: 0.92, bloom: 0.5, thr: 1.25, rays: 0.34, sat: 1.14, g1: 0x2c4618, g2: 0x5c8c2a, g3: 0x5c4c3a, rock: 0x74725f, sh: 0x4a3a22, shoulder: 0x6e5638, paint: 0xe8e0c8, neon: 0xffb21a, neon2: 0x7ad23a, kerb: 0xd8602a, lamp: 0 }
};
/* ---------- 3D core ---------- */
var T = window.THREE;
var root = scene.querySelector('#fn');
var $ = function(s){ return root.querySelector(s); };
var canvas = $('.fn-gl');
var KEY = 'haymaker-gp:v1';
function loadStore(){ try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e){ return {}; } }
var store = Object.assign({track: 0, diff: 1, q: 1, music: true, sfx: true, shake: true, assist: true, best: {}, races: 0, wins: 0}, loadStore());
function save(){ try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e){} }
var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
var renderer = null, post = null, world3, camera, worldG = null, W = null;
var uTime = {value: 0};
var FOG = {uFogSun: {value: null}, uFogS: {value: null}, uFogP: {value: null}, fogColor: {value: null}};

var NOISE = 'float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n' +
  'float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }\n' +
  'float fb(vec2 p){ return ns(p) * 0.5 + ns(p * 2.03 + 7.1) * 0.28 + ns(p * 4.1 + 3.7) * 0.15 + ns(p * 8.3 + 1.9) * 0.07; }\n';
/* air that glows towards the sun and gathers in the valleys */
var FOG_PARS = 'uniform vec3 uFogSun; uniform vec3 uFogS; uniform vec4 uFogP;\n' +
  'vec3 airMix(vec3 c, vec3 fc, vec3 dir, float depth){ float a = 1.0 - exp(-pow(depth * uFogP.x, 1.35)); float hh = cameraPosition.y + dir.y; a = clamp(a + uFogP.z * exp(-max(hh - uFogP.y, 0.0) * 0.07) * smoothstep(30.0, 320.0, depth), 0.0, 0.93);' +
  ' float s = pow(max(dot(normalize(dir), uFogSun), 0.0), 6.0); return mix(c, mix(fc, uFogS, s), a); }\n';
function patchFog(){
  var C = T.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth; varying vec3 vFogDir;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\nvFogDepth = -mvPosition.z; vFogDir = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogDir;\n' + FOG_PARS + '#endif';
  C.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb = airMix(gl_FragColor.rgb, fogColor, vFogDir, vFogDepth);\n#endif';
  FOG.uFogSun.value = new T.Vector3(0, 1, 0); FOG.uFogS.value = new T.Color(); FOG.uFogP.value = new T.Vector4(); FOG.fogColor.value = new T.Color();
}
function setFog(L, y){
  FOG.uFogSun.value.set(L.dir[0], L.dir[1], L.dir[2]).normalize(); FOG.uFogS.value.set(L.fogS); FOG.uFogP.value.set(L.fogD, y, L.fogH, 0); FOG.fogColor.value.set(L.fogC);
  ['basic', 'lambert', 'standard', 'physical'].forEach(function(n){ var u = T.ShaderLib[n].uniforms; u.uFogSun = {value: FOG.uFogSun.value.clone()}; u.uFogS = {value: FOG.uFogS.value.clone()}; u.uFogP = {value: FOG.uFogP.value.clone()}; });
}
/* add our own surface code to a standard lit material */
var WPOS_V = 'vec4 wp_ = vec4(position, 1.0); vec3 wn_ = objectNormal;\n#ifdef USE_INSTANCING\nwp_ = instanceMatrix * wp_; wn_ = mat3(instanceMatrix) * wn_;\n#endif\nvWp = (modelMatrix * wp_).xyz; vWn = normalize(mat3(modelMatrix) * wn_);\n';
function patch(mat, key, o){
  mat.onBeforeCompile = function(sh){ var u; for (u in (o.u || {})) sh.uniforms[u] = o.u[u];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;\n' + (o.vp || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.v || '') + (o.bend ? '' : WPOS_V));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;\n' + NOISE + (o.fp || '')).replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.c || ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.r || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.e || '')); };
  mat.customProgramCacheKey = function(){ return 'hm-' + key; }; return mat;
}
/* final image: own bloom chain, light shafts, speed blur, filmic grade */
var FS_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
function Post(){
  var self = this, q = store.q, NM = q === 0 ? 4 : 6, i;
  var tri = new T.BufferGeometry(); tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  var sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(tri); quad.frustumCulled = false; sc.add(quad);
  function sm(fs, u, add){ return new T.ShaderMaterial({vertexShader: FS_VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, blending: add ? T.AdditiveBlending : T.NoBlending, transparent: !!add, premultipliedAlpha: true}); }
  var down = sm('uniform sampler2D t; uniform vec2 px; uniform float thr; varying vec2 vUv; vec3 s(float x, float y){ vec3 c = min(texture2D(t, vUv + vec2(x, y) * px).rgb, vec3(24.0)); return c; }' +
    'void main(){ vec3 a = s(-1.0, -1.0) + s(1.0, -1.0) + s(-1.0, 1.0) + s(1.0, 1.0); vec3 b = s(-2.0, -2.0) + s(2.0, -2.0) + s(-2.0, 2.0) + s(2.0, 2.0); vec3 c = s(0.0, -2.0) + s(0.0, 2.0) + s(-2.0, 0.0) + s(2.0, 0.0); vec3 o = a * 0.125 + b * 0.03125 + c * 0.0625 + s(0.0, 0.0) * 0.125;' +
    'if (thr > 0.0){ float l = max(o.r, max(o.g, o.b)); o *= smoothstep(thr * 0.75, thr * 1.9, l); } gl_FragColor = vec4(o, 1.0); }', {t: {value: null}, px: {value: new T.Vector2()}, thr: {value: 0}});
  var up = sm('uniform sampler2D t; uniform vec2 px; varying vec2 vUv; vec3 s(float x, float y){ return texture2D(t, vUv + vec2(x, y) * px).rgb; } void main(){ gl_FragColor = vec4((s(-1.0, -1.0) + s(1.0, -1.0) + s(-1.0, 1.0) + s(1.0, 1.0) + 2.0 * (s(0.0, -1.0) + s(0.0, 1.0) + s(-1.0, 0.0) + s(1.0, 0.0)) + 4.0 * s(0.0, 0.0)) / 16.0, 1.0); }', {t: {value: null}, px: {value: new T.Vector2()}}, true);
  var fu = this.u = {t: {value: null}, b: {value: null}, r: {value: null}, ao: {value: null}, apx: {value: new T.Vector2()}, bloom: {value: 0.6}, expo: {value: 1}, sat: {value: 1.1}, blur: {value: 0}, sun: {value: new T.Vector3()}, rayC: {value: new T.Color()}, time: uTime, hurt: {value: 0}, asp: {value: 1}};
  var fin = sm((q > 0 ? '#define RICH\n' : '') + 'uniform sampler2D t; uniform sampler2D b; uniform sampler2D r; uniform sampler2D ao; uniform vec2 apx; uniform float bloom, expo, sat, blur, time, hurt, asp; uniform vec3 sun; uniform vec3 rayC; varying vec2 vUv;' +
    'float h1(vec2 p){ return fract(52.9829 * fract(dot(p, vec2(0.06711, 0.00584)))); }' +
    'void main(){ vec2 c = vUv - vec2(0.5, 0.46); float rr = dot(c * vec2(asp, 1.0), c * vec2(asp, 1.0)); vec3 o = texture2D(t, vUv).rgb;\n#ifdef RICH\n' +
    'if (blur > 0.01){ float k = blur * smoothstep(0.06, 0.8, rr) * 0.1 * (1.0 - 0.95 * smoothstep(0.02, -0.12, c.y) * (1.0 - smoothstep(0.2, 0.55, abs(c.x) * asp))); float j = h1(gl_FragCoord.xy + time) * 0.1; vec3 a = o; for (int i = 1; i < 11; i++){ a += texture2D(t, vUv - c * k * (float(i) / 10.0 + j)).rgb; } o = a / 11.0; }\n#endif\n' +
    '\n#ifdef RICH\nfloat av = (texture2D(ao, vUv + apx).r + texture2D(ao, vUv - apx).r + texture2D(ao, vUv + vec2(apx.x, -apx.y)).r + texture2D(ao, vUv + vec2(-apx.x, apx.y)).r) * 0.25; o *= mix(1.0, av, 0.88);\n#endif\n' +
    'o += texture2D(b, vUv).rgb * bloom;\n#ifdef RICH\n' +
    'if (sun.z > 0.01){ vec2 d = (sun.xy - vUv) / 14.0; vec2 p = vUv + d * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))); float w = 1.0; vec3 a = vec3(0.0); for (int i = 0; i < 14; i++){ a += min(texture2D(r, clamp(p, 0.0, 1.0)).rgb, vec3(3.0)) * w; w *= 0.92; p += d; } o += a / 14.0 * rayC * sun.z; }\n#endif\n' +
    'o *= expo * (1.0 - smoothstep(0.18, 1.1, rr) * 0.42); o = mix(o, vec3(o.r + o.g * 0.3, o.g * 0.35, o.b * 0.35), hurt * smoothstep(0.1, 0.7, rr) * 0.6);' +
    'o = clamp((o * (2.51 * o + 0.03)) / (o * (2.43 * o + 0.59) + 0.14), 0.0, 1.0); float l = dot(o, vec3(0.2126, 0.7152, 0.0722)); o = clamp(mix(vec3(l), o, sat), 0.0, 1.0);' +
    'o = mix(o * 12.92, 1.055 * pow(o, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, o)); o += (h1(gl_FragCoord.xy + fract(time)) - 0.5) / 160.0; gl_FragColor = vec4(o, 1.0); }', fu);
  var aoM = sm('uniform sampler2D d; uniform vec2 px; uniform vec4 pj; varying vec2 vUv;' +
    'float lz(vec2 u){ float z = texture2D(d, u).x * 2.0 - 1.0; return 2.0 * pj.x * pj.y / (pj.y + pj.x - z * (pj.y - pj.x)); }' +
    'vec3 vp(vec2 u){ float z = lz(u); return vec3((u * 2.0 - 1.0) * pj.zw * z, -z); }' +
    'void main(){ vec3 P = vp(vUv); if (P.z < -380.0){ gl_FragColor = vec4(1.0); return; } vec3 R = vp(vUv + vec2(px.x, 0.0)), L = vp(vUv - vec2(px.x, 0.0)), U = vp(vUv + vec2(0.0, px.y)), D = vp(vUv - vec2(0.0, px.y));' +
    'vec3 dx = abs(R.z - P.z) < abs(P.z - L.z) ? R - P : P - L, dy = abs(U.z - P.z) < abs(P.z - D.z) ? U - P : P - D; vec3 n = normalize(cross(dx, dy));' +
    'float rad = clamp(1.5 / (-P.z * pj.w * 2.0), px.y * 3.0, 0.13); float a0 = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))) * 6.2832, o = 0.0;' +
    'for (int i = 0; i < 10; i++){ float fi = (float(i) + 0.5) / 10.0, an = a0 + float(i) * 2.4; vec2 of = vec2(cos(an), sin(an)) * rad * sqrt(fi) * vec2(pj.w / pj.z, 1.0); vec3 S = vp(vUv + of) - P; float dd = dot(S, S); o += max(dot(n, S) / sqrt(dd + 0.0001) - 0.16, 0.0) / (1.0 + dd * 0.45); }' +
    'float a = clamp(1.0 - o * 0.2, 0.0, 1.0); a = mix(1.0, a, smoothstep(380.0, 150.0, -P.z)); gl_FragColor = vec4(a, a, a, 1.0); }', {d: {value: null}, px: {value: new T.Vector2()}, pj: {value: new T.Vector4()}});
  var rt = null, mips = [], aoRT = null;
  this.size = function(w, h){ this.free(); rt = new T.WebGLRenderTarget(w, h, {type: T.HalfFloatType, samples: q === 0 ? 2 : 4}); if (q > 0){ rt.depthTexture = new T.DepthTexture(w, h); rt.depthTexture.type = T.UnsignedIntType; aoRT = new T.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), {depthBuffer: false}); fu.apx.value.set(1 / w, 1 / h); } var a = w, b = h; for (i = 0; i < NM; i++){ a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); mips.push(new T.WebGLRenderTarget(a, b, {type: T.HalfFloatType, depthBuffer: false})); } fu.asp.value = w / h; };
  this.free = function(){ if (rt){ if (rt.depthTexture) rt.depthTexture.dispose(); rt.dispose(); } if (aoRT){ aoRT.dispose(); aoRT = null; } mips.forEach(function(m){ m.dispose(); }); mips = []; rt = null; };
  function pass(mat, to){ quad.material = mat; renderer.setRenderTarget(to); renderer.render(sc, cam); }
  this.render = function(L){
    renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.render(world3, camera); renderer.autoClear = false; var src = rt;
    if (aoRT){ var th_ = Math.tan(camera.fov * Math.PI / 360); aoM.uniforms.d.value = rt.depthTexture; aoM.uniforms.px.value.set(1 / rt.width, 1 / rt.height); aoM.uniforms.pj.value.set(camera.near, camera.far, th_ * camera.aspect, th_); pass(aoM, aoRT); fu.ao.value = aoRT.texture; }
    for (i = 0; i < NM; i++){ down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.thr.value = i === 0 ? L.thr : 0; pass(down, mips[i]); src = mips[i]; }
    for (i = NM - 1; i > 0; i--){ up.uniforms.t.value = mips[i].texture; up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); pass(up, mips[i - 1]); }
    fu.t.value = rt.texture; fu.b.value = mips[0].texture; fu.r.value = mips[Math.min(2, NM - 1)].texture; pass(fin, null); renderer.autoClear = true;
  };
  this.dispose = function(){ this.free(); down.dispose(); up.dispose(); fin.dispose(); aoM.dispose(); tri.dispose(); };
}
function initGL(){
  renderer = new T.WebGLRenderer({canvas: canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: true});
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.info.autoReset = true;
  world3 = new T.Scene(); camera = new T.PerspectiveCamera(70, 1, 0.25, 4200); patchFog();
}
function setupPost(){ if (post) post.dispose(); post = new Post(); }
var vw = 0, vh = 0, bufH = 1, dyn = 1;
function resize(force){
  var w = Math.max(1, root.clientWidth), h = Math.max(1, root.clientHeight); if (!force && w === vw && h === vh) return; vw = w; vh = h;
  var pr = Math.min(window.devicePixelRatio || 1, [1, 1.5, 2][store.q]) * dyn; if (w * h * pr * pr > 6.5e6) pr = Math.sqrt(6.5e6 / (w * h));
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); bufH = Math.max(2, Math.floor(h * pr)); post.size(Math.max(2, Math.floor(w * pr)), bufH);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
/* ---------- textures ---------- */
function canvasTex(w, h, draw, rx, ry){ var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; if (rx) t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
function hex(c){ return '#' + ('000000' + c.toString(16)).slice(-6); }
function vnoise(x, y){ var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; function h(a, b){ var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }
  var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); }
function fbm(x, y){ return vnoise(x, y) * 0.5 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.2; }
function ridge(x, y){ var a = 0, s = 0.55, i; for (i = 0; i < 4; i++){ var v = 1 - Math.abs(vnoise(x + i * 17.3, y - i * 9.1) * 2 - 1); a += v * v * s; s *= 0.48; x *= 2.07; y *= 2.07; } return a; }
/* noise that repeats seamlessly */
function tileNoise(n, f, oct, seed){ var out = new Float32Array(n * n), amp = 0.5, o, x, y;
  for (o = 0; o < oct; o++){ var r = rng(seed + o * 77), g = new Float32Array(f * f); for (x = 0; x < g.length; x++) g[x] = r();
    for (y = 0; y < n; y++){ var fy = y / n * f, iy = fy | 0, ty = fy - iy, y1 = (iy + 1) % f * f, y0 = iy * f; ty = ty * ty * (3 - 2 * ty);
      for (x = 0; x < n; x++){ var fx = x / n * f, ix = fx | 0, tx = fx - ix, x1 = (ix + 1) % f; tx = tx * tx * (3 - 2 * tx); var a = g[y0 + ix], b = g[y0 + x1], c = g[y1 + ix], d = g[y1 + x1], p = a + (b - a) * tx, q2 = c + (d - c) * tx; out[y * n + x] += (p + (q2 - p) * ty) * amp; } }
    f *= 2; amp *= 0.5; } return out; }
function dataTex(n, fn, srgb){ var d = new Uint8Array(n * n * 4), c = [0, 0, 0]; for (var y = 0; y < n; y++) for (var x = 0; x < n; x++){ fn(x, y, c); var i = (y * n + x) * 4; d[i] = clamp(c[0], 0, 255); d[i + 1] = clamp(c[1], 0, 255); d[i + 2] = clamp(c[2], 0, 255); d[i + 3] = 255; }
  var t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; t._keep = true; return t; }
function normalTex(h, n, str){ return dataTex(n, function(x, y, c){ var l = h[y * n + (x + n - 1) % n], r = h[y * n + (x + 1) % n], u = h[((y + n - 1) % n) * n + x], d = h[((y + 1) % n) * n + x], nx = (l - r) * str, ny = (u - d) * str, k = 1 / Math.sqrt(nx * nx + ny * ny + 1); c[0] = (nx * k * 0.5 + 0.5) * 255; c[1] = (ny * k * 0.5 + 0.5) * 255; c[2] = (k * 0.5 + 0.5) * 255; }); }
var TEX = null;
function makeTex(){
  TEX = {}; var n = 256, r = rng(5), a = tileNoise(n, 24, 3, 11), i; for (i = 0; i < a.length; i++) a[i] = a[i] * 0.55 + r() * 0.5;
  TEX.asph = dataTex(n, function(x, y, c){ var v = 118 + (a[y * n + x] - 0.5) * 120; c[0] = v; c[1] = v; c[2] = v + 3; }, true); TEX.asphN = normalTex(a, n, 1.5);
  var g = tileNoise(n, 8, 5, 21); TEX.gndN = normalTex(g, n, 7); var s = tileNoise(n, 5, 3, 33); TEX.softN = normalTex(s, n, 7);
  TEX.check = canvasTex(64, 64, function(g2){ for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++){ g2.fillStyle = (x + y) % 2 ? '#141418' : '#f4f4f4'; g2.fillRect(x * 8, y * 8, 8, 8); } });
  TEX.blob = canvasTex(64, 64, function(g2){ var d = g2.createRadialGradient(32, 32, 4, 32, 32, 32); d.addColorStop(0, 'rgba(0,0,0,0.95)'); d.addColorStop(0.55, 'rgba(0,0,0,0.6)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = d; g2.fillRect(0, 0, 64, 64); });
  TEX.puff = canvasTex(128, 128, function(g2){ var rr = rng(3); for (var k = 0; k < 46; k++){ var x = 64 + (rr() - 0.5) * 62, y = 64 + (rr() - 0.5) * 62, z = 14 + rr() * 22, d = g2.createRadialGradient(x, y, 0, x, y, z); d.addColorStop(0, 'rgba(255,255,255,0.16)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = d; g2.fillRect(0, 0, 128, 128); } });
  TEX.tread = canvasTex(256, 64, function(g2, w, h){ g2.fillStyle = '#1b1b1e'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#0a0a0c'; for (var k = 0; k < 32; k++){ g2.fillRect(k * 8, 20, 3, 24); } g2.fillRect(0, 30, w, 3); g2.fillStyle = '#d9d9de'; g2.font = '900 8px system-ui, sans-serif'; for (k = 0; k < 3; k++){ g2.fillText('HAYMAKER', 14 + k * 86, 12); g2.fillText('HAYMAKER', 14 + k * 86, 59); } });
  for (i in TEX) TEX[i]._keep = true;
}
function boardTex(kind, L){ return canvasTex(256, 64, function(g, w, h){ if (kind === 0){ g.fillStyle = '#16161b'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd34a'; for (var i = -1; i < 5; i++){ g.beginPath(); g.moveTo(i * 56 + 10, 6); g.lineTo(i * 56 + 36, 6); g.lineTo(i * 56 + 58, 32); g.lineTo(i * 56 + 36, 58); g.lineTo(i * 56 + 10, 58); g.lineTo(i * 56 + 32, 32); g.fill(); } }
  else { var t = [['HAYMAKER', '#ffffff', hex(L.kerb)], ['KNOCKOUT COLA', '#7a1020', '#ffe9c8'], ['SLIP TYRES', '#ffd34a', '#17171c'], ['ROUND 3 RADIO', '#ffffff', '#1f5fd0']][kind % 4]; g.fillStyle = t[2]; g.fillRect(0, 0, w, h); g.fillStyle = t[1]; g.font = 'italic 900 ' + (t[0].length > 10 ? 27 : 40) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t[0], w / 2, h / 2 + 2); } }); }
/* ---------- geometry kit ---------- */
function strip(g){ var n = g.index ? g.toNonIndexed() : g, k; for (k in n.attributes) if (!/^(position|normal|uv|color)$/.test(k)) n.deleteAttribute(k); if (!n.attributes.uv) n.setAttribute('uv', new T.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; }
function merge(list){ return T.mergeGeometries(list.map(strip), false); }
function tint(g, a, b, fn){ var p = g.attributes.position, c = new Float32Array(p.count * 3), A = new T.Color(a), B = new T.Color(b === undefined ? a : b), o = new T.Color(); g.computeBoundingBox(); var y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y; for (var i = 0; i < p.count; i++){ o.copy(A).lerp(B, fn ? fn(p.getX(i), p.getY(i), p.getZ(i)) : (p.getY(i) - y0) / Math.max(1e-6, y1 - y0)); c[i * 3] = o.r; c[i * 3 + 1] = o.g; c[i * 3 + 2] = o.b; } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; }
function at(g, x, y, z, rx, ry, rz){ if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x || 0, y || 0, z || 0); return g; }
/* smooth sculpted block: n sets how boxy it is, fn bends it (u, v, w run from -1 to 1) */
function blob(w, h, d, n, fn, su, sv){ var g = new T.SphereGeometry(1, su || 22, sv || 14); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = T.mergeVertices(g, 1e-4); var p = g.attributes.position, v = new T.Vector3();
  for (var i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); var r = Math.pow(Math.pow(Math.abs(v.x), n) + Math.pow(Math.abs(v.y), n) + Math.pow(Math.abs(v.z), n), -1 / n); v.multiplyScalar(r); if (fn) fn(v); p.setXYZ(i, v.x * w / 2, v.y * h / 2, v.z * d / 2); } g.computeVertexNormals(); return g; }
function tube(pts, r, seg, rad){ return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function(p){ return new T.Vector3(p[0], p[1], p[2]); })), seg || 16, r, rad || 8, false); }
function limb(a, b, r){ var A = new T.Vector3(a[0], a[1], a[2]), B = new T.Vector3(b[0], b[1], b[2]), d = B.clone().sub(A), l = d.length(), g = new T.CapsuleGeometry(r, l, 4, 8); g.translate(0, l / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate(a[0], a[1], a[2]); return g; }
function rockGeo(seed){ var g = new T.IcosahedronGeometry(1, 2); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = T.mergeVertices(g, 1e-4); var p = g.attributes.position, v = new T.Vector3(); for (var i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); var k = 0.72 + 0.55 * ridge(v.x * 0.9 + seed + v.z * 0.4, v.y * 0.9 + seed * 2 - v.z * 0.7); v.multiplyScalar(k); v.y = v.y * 0.8 + 0.1; p.setXYZ(i, v.x, v.y, v.z); } g = T.toCreasedNormals(g, 0.55); return g; }
function pineGeo(seed){ var r = rng(seed), L2 = [at(tint(new T.CylinderGeometry(0.09, 0.16, 0.9, 7), 0x3a271c, 0x5a4030), 0, 0.45, 0)], tiers = 6, i, k;
  for (i = 0; i < tiers; i++){ var f = i / (tiers - 1), rad = lerp(1.12, 0.26, Math.pow(f, 0.85)), h = lerp(0.95, 0.75, f), g = new T.ConeGeometry(rad, h, store.q > 1 ? 21 : 14, store.q > 1 ? 4 : 2, true), p = g.attributes.position;
    for (k = 0; k < p.count; k++){ var x = p.getX(k), y = p.getY(k), z = p.getZ(k), t = 0.5 - y / h, a = Math.atan2(z, x), j = 1 + 0.16 * Math.sin(a * 7 + i * 2.1) * t; p.setXYZ(k, x * j, y - t * t * 0.3 - 0.13 * Math.cos(a * 7 + i * 2.1) * t, z * j); }
    var nn = g.attributes.normal; for (k = 0; k < p.count; k++){ var l3 = Math.hypot(p.getX(k), p.getZ(k)) || 1, o3 = 0.75; nn.setXYZ(k, p.getX(k) / l3 * o3, 0.66, p.getZ(k) / l3 * o3); } tint(g, 0x1d4a38, 0xf2f8ff, (function(i2){ return function(x, y, z){ var a = Math.atan2(z, x), e = Math.hypot(x, z) / rad; return clamp(0.25 + 0.75 * (y / h + 0.5) + 0.35 * Math.sin(a * 5 + i2 * 3) - e * 0.6 + 0.12, 0.02, 1); }; })(i)); L2.push(at(g, (r() - 0.5) * 0.06, 0.95 + i * 0.46, (r() - 0.5) * 0.06, 0, r() * 6)); }
  return merge(L2); }
function palmGeo(seed){ var r = rng(seed), g = new T.CylinderGeometry(0.1, 0.17, 4.4, 8, 9), p = g.attributes.position, i, k, L2 = []; for (i = 0; i < p.count; i++){ var t = p.getY(i) / 4.4 + 0.5, ring = 1 + 0.1 * Math.sin(t * 60); p.setXYZ(i, p.getX(i) * ring + 0.9 * t * t, t * 4.4, p.getZ(i) * ring); } g.computeVertexNormals(); L2.push(tint(g, 0x5a4030, 0x9a7a58));
  for (k = 0; k < 11; k++){ var f = new T.PlaneGeometry(0.62, 2.5, 2, 7), q = f.attributes.position, a = k / 11 * TAU + r() * 0.3, up = 0.35 + r() * 0.7; for (i = 0; i < q.count; i++){ var t2 = q.getY(i) / 2.5 + 0.5, w = Math.sin(Math.min(1, t2 * 1.08 + 0.08) * Math.PI) * 1.05, xx = q.getX(i) * w; q.setXYZ(i, xx, up * t2 * 1.15 - 2.1 * t2 * t2 - Math.abs(xx) * 0.75, t2 * 2.35 * (1 - 0.18 * t2)); } f.computeVertexNormals(); f.rotateY(a); tint(f, 0x2c5a1c, 0x8fae3c, function(x, y, z){ return clamp(Math.hypot(x, z) / 2.6, 0, 1); }); L2.push(at(f, 0.9, 4.38, 0)); }
  for (k = 0; k < 3; k++) L2.push(at(tint(new T.SphereGeometry(0.14, 8, 6), 0x4a3018), 0.9 + Math.cos(k * 2.1) * 0.18, 4.25, Math.sin(k * 2.1) * 0.18)); return merge(L2); }
function jungleGeo(seed){ var r = rng(seed * 13 + 5), H = 8.5 + r() * 2, g = new T.CylinderGeometry(0.3, 0.55, H, 9, 8), p = g.attributes.position, i, k, L2 = [], bx = (r() - 0.5) * 1.6, bz = (r() - 0.5) * 1.6;
  for (i = 0; i < p.count; i++){ var t = p.getY(i) / H + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), fl = 1 + 1.5 * Math.exp(-t * 11) * (0.6 + 0.4 * Math.cos(a * 4 + seed)); p.setXYZ(i, p.getX(i) * fl + bx * t * t, t * H, p.getZ(i) * fl + bz * t * t); } g.computeVertexNormals(); L2.push(tint(g, 0x3a2c20, 0x6e5e48));
  var nb = 6, det = store.q > 0 ? 2 : 1;
  for (k = 0; k < nb; k++){ var an = k / (nb - 1) * TAU + r(), rad = k === 0 ? 0 : 1.9 + r() * 1.3, b = new T.IcosahedronGeometry(1, det); b.deleteAttribute('uv'); b.deleteAttribute('normal'); b = T.mergeVertices(b, 1e-4); var q = b.attributes.position, v = new T.Vector3(), sx = 2.5 + r() * 1.2, sy = 1.5 + r() * 0.7;
    for (i = 0; i < q.count; i++){ v.fromBufferAttribute(q, i); var n = 0.78 + 0.5 * vnoise(v.x * 2.3 + seed + k * 3, v.y * 2.3 + v.z * 2.3 + k); v.multiplyScalar(n); if (v.y < 0) v.y *= 0.55; q.setXYZ(i, v.x * sx, v.y * sy, v.z * sx); } b.computeVertexNormals();
    tint(b, 0x0e2a0b, 0x74a82e, (function(k2, sy2){ return function(x, y, z){ return clamp(0.45 + y / (sy2 * 1.6) + (vnoise(x * 1.7 + k2, z * 1.7) - 0.5) * 0.7, 0, 1); }; })(k, sy));
    L2.push(at(b, bx + Math.cos(an) * rad, H + 0.4 + (k === 0 ? 1.3 : (r() - 0.5) * 1.6), bz + Math.sin(an) * rad)); }
  for (k = 0; k < 7; k++){ var va = r() * TAU, vr = 1.2 + r() * 2.6, vl = 2.2 + r() * 3.4, vg = new T.PlaneGeometry(0.1, vl, 1, 3); vg.rotateY(r() * 3); tint(vg, 0x2a4a14, 0x3f6a1c); L2.push(at(vg, bx + Math.cos(va) * vr, H - vl / 2 + 0.2, bz + Math.sin(va) * vr)); }
  return merge(L2); }
/* made-up signage: blocks of strokes that read as lettering from a moving kart */
function signTex(kind){ return canvasTex(64, 256, function(g, w, h){ var cs = [['#ff3a6a', '#ffffff'], ['#12c8b0', '#06131a'], ['#ffb21a', '#2a1200'], ['#f4f4f8', '#d8142a']][kind % 4], rr = rng(kind * 7 + 3), n, q; g.fillStyle = cs[0]; g.fillRect(0, 0, w, h); g.strokeStyle = cs[1]; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.lineWidth = 5; g.lineCap = 'square';
  for (n = 0; n < 4; n++){ var y0 = 16 + n * 58; g.beginPath(); for (q = 0; q < 5; q++){ var a = 14 + ((rr() * 4) | 0) * 12, b = y0 + 4 + ((rr() * 4) | 0) * 13; if (rr() < 0.55){ g.moveTo(14, b); g.lineTo(50, b); } else { g.moveTo(a, y0 + 2); g.lineTo(a, y0 + 46); } } g.stroke(); } }); }
function shopTex(){ return canvasTex(256, 96, function(g, w, h){ g.fillStyle = '#0b0b10'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 20); g.fillStyle = '#0b0b10'; for (var x = 0; x < 12; x++) g.fillRect(8 + x * 21, 7, 13, 6); g.fillStyle = '#fff1d6'; g.fillRect(10, 30, 70, 54); g.fillRect(92, 30, 44, 66); g.fillRect(148, 30, 98, 54); g.fillStyle = '#0b0b10'; g.fillRect(44, 30, 3, 54); g.fillRect(113, 30, 3, 66); g.fillRect(196, 30, 3, 54); g.fillStyle = 'rgba(11,11,16,0.45)'; g.fillRect(10, 62, 70, 22); g.fillRect(148, 66, 98, 18); }); }
function vendTex(){ return canvasTex(64, 96, function(g, w, h){ g.fillStyle = '#eef6ff'; g.fillRect(0, 0, w, h); var c = ['#e8452c', '#1f86d6', '#f2c200', '#23c36b', '#f4f4f4', '#d04cff'], rr = rng(12); for (var y = 0; y < 4; y++) for (var x = 0; x < 5; x++){ g.fillStyle = c[(rr() * 6) | 0]; g.fillRect(5 + x * 11.4, 6 + y * 17, 8, 12); } g.fillStyle = '#10121a'; g.fillRect(0, 76, w, 20); g.fillStyle = '#7fe0ff'; g.fillRect(8, 81, 22, 9); }); }
function tuftGeo(){ var pos = [], col = [], r = rng(8), a = new T.Color(0x26380f), b = new T.Color(0xa7b84a), nr = []; for (var i = 0; i < 9; i++){ var an = r() * TAU, d = r() * 0.28, x = Math.cos(an) * d, z = Math.sin(an) * d, h = 0.45 + r() * 0.5, w = 0.05, bx = Math.cos(an) * 0.22, bz = Math.sin(an) * 0.22, px = -Math.sin(an) * w, pz = Math.cos(an) * w; pos.push(x - px, 0, z - pz, x + px, 0, z + pz, x + bx, h, z + bz); col.push(a.r, a.g, a.b, a.r, a.g, a.b, b.r, b.g, b.b); for (var k = 0; k < 3; k++) nr.push(0, 1, 0); }
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nr), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); return g; }

/* a cross-section swept along the track: every facet keeps its own crisp edge */
function sweep(tr, i0, n, prof, uvS){ var P = prof.length - 1, pos = new Float32Array((n + 1) * P * 6), uv = new Float32Array((n + 1) * P * 4), ix = [], lim = HW + SH, j, k, e, o = 0, u = 0;
  for (j = 0; j <= n; j++){ var i = tr.idx(i0 + j), b = tr.bank[i], cum = 0; for (k = 0; k < P; k++) for (e = 0; e < 2; e++){ var p = prof[k + e], d = p[0]; pos[o++] = tr.px[i] + tr.rx[i] * d; pos[o++] = tr.py[i] + clamp(d, -lim, lim) * b + p[1]; pos[o++] = tr.pz[i] + tr.rz[i] * d;
        if (e) cum += Math.hypot(prof[k + 1][0] - prof[k][0], prof[k + 1][1] - prof[k][1]); uv[u++] = cum * (uvS || 0.25); uv[u++] = j * tr.ds * (uvS || 0.25); }
    if (j < n) for (k = 0; k < P; k++){ var a = (j * P + k) * 2, c = a + P * 2; ix.push(a, a + 1, c, a + 1, c + 1, c); } }
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
function mirror(prof, s){ var a = prof.map(function(p){ return [p[0] * s, p[1]]; }); return s < 0 ? a.reverse() : a; }
/* the driving surface: fine mesh, carrying distance, side offset, racing line and ice for the shader */
function deckGeo(tr, d0, d1, cols, h){ var N = tr.N, n = N, pos = [], uv = [], rd = [], ix = [], j, c, i, d, w = cols + 1; for (j = 0; j <= n; j++){ i = j % N; for (c = 0; c <= cols; c++){ d = lerp(d0, d1, c / cols); pos.push(tr.px[i] + tr.rx[i] * d, tr.py[i] + d * tr.bank[i] + h, tr.pz[i] + tr.rz[i] * d); uv.push(d / 3.2, j * tr.ds / 3.2); rd.push(d, j * tr.ds, tr.line[i], tr.iceS[i]); if (j < n && c < cols){ var a = j * w + c; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } } }
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('rd', new T.BufferAttribute(new Float32Array(rd), 4)); g.setIndex(ix); g.computeVertexNormals(); return g; }
function ribbon(tr, i0, n, dA, hA, dB, hB, vLen){ var g = sweep(tr, i0, n, [[dA, hA], [dB, hB]], 1), u = g.attributes.uv; for (var j = 0; j <= n; j++){ u.setXY(j * 2, 0, j * tr.ds / vLen); u.setXY(j * 2 + 1, 1, j * tr.ds / vLen); } return g; }

var SKY_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
var SKY_FS = NOISE + 'uniform vec3 zen, mid, hor, gndC, sunD, sunC, clC, clS; uniform float cloud, stars, disc; varying vec3 vP;' +
  'float cl(vec2 p){ float a = 0.0, s = 0.5; for (int i = 0; i < 6; i++){ a += ns(p) * s; p = p * 2.07 + vec2(13.1, 7.7); s *= 0.52; } return a; }' +
  'void main(){ vec3 d = normalize(vP); float h = d.y; float s = max(dot(d, sunD), 0.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, h)); c = mix(c, zen, smoothstep(0.08, 0.72, h));' +
  'c += sunC * (pow(s, 7.0) * 0.16 + pow(s, 80.0) * 0.4) * (0.35 + 0.65 * smoothstep(-0.05, 0.1, h));' +
  'vec2 g = vec2(atan(d.z, d.x) * 170.0, d.y * 280.0); float st = h21(floor(g) + 3.0); c += stars * step(0.991, st) * smoothstep(0.08, 0.4, h) * (1.0 - smoothstep(0.0, 0.3, length(fract(g) - 0.5))) * (0.4 + 2.0 * fract(st * 91.0));' +
  'c += disc * sunC * smoothstep(0.99955, 0.9998, s) * mix(14.0, 5.0, stars);' +
  'if (h > 0.0){ vec2 p = d.xz / (h + 0.16) * 1.5; float n = cl(p + 4.0), m = cl(p + 4.0 + normalize(sunD.xz) * 0.16); float a = smoothstep(0.86 - cloud * 0.55, 1.05 - cloud * 0.35, n + 0.12) * smoothstep(0.015, 0.16, h); float lit = clamp(0.55 + (n - m) * 4.5, 0.0, 1.0); vec3 cc = mix(clS, clC, lit); cc += sunC * pow(s, 12.0) * 0.5 * (1.0 - a * 0.5); c = mix(c, mix(cc, c, 0.12), a * 0.92); }' +
  'c = mix(c, gndC, smoothstep(0.0, -0.1, h)); gl_FragColor = vec4(c, 1.0); }';
/* paint the sky once into a cube: used as backdrop, as soft light on everything and in reflections */
function bakeSky(L){
  var sc = new T.Scene(), dir = new T.Vector3(L.dir[0], L.dir[1], L.dir[2]).normalize(), C = function(x){ return {value: new T.Color(x)}; };
  var mat = new T.ShaderMaterial({side: T.BackSide, depthWrite: false, depthTest: false, vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: {zen: C(L.zen), mid: C(L.mid), hor: C(L.hor), gndC: C(L.gndC), sunD: {value: dir}, sunC: C(L.sunC), clC: C(L.cloudC), clS: C(L.cloudS), cloud: {value: L.cloud}, stars: {value: L.stars}, disc: {value: 0}}});
  var m = new T.Mesh(new T.SphereGeometry(10, 32, 24), mat); sc.add(m);
  function shot(n, disc){ mat.uniforms.disc.value = disc; var rt = new T.WebGLCubeRenderTarget(n, {type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter}), cc = new T.CubeCamera(0.1, 50, rt); cc.update(renderer, sc); return rt; }
  var soft = shot(128, 0), pm = new T.PMREMGenerator(renderer), env = pm.fromCubemap(soft.texture), sharp = shot([512, 1024, 1536][store.q], 1); pm.dispose(); soft.dispose(); mat.dispose(); m.geometry.dispose();
  return {bg: sharp, env: env, dispose: function(){ sharp.dispose(); env.dispose(); }};
}
/* ---------- the world ---------- */
var RUIN_C = 'float rn = fb(vWp.xz * 0.9 + vWp.y * 1.3); diffuseColor.rgb *= 0.5 + 0.8 * rn; diffuseColor.rgb *= 0.8 + 0.2 * step(0.08, abs(fract(vWp.y * 0.55) - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.14, 0.24, 0.06), 0.75 * smoothstep(0.42, 0.62, rn + normalize(vWn).y * 0.25));\n';
function disposeTree(o){ o.traverse(function(m){ if (m.isInstancedMesh) m.dispose(); if (m.geometry) m.geometry.dispose(); if (m.material){ (Array.isArray(m.material) ? m.material : [m.material]).forEach(function(x){ if (x.map && !x.map._keep) x.map.dispose(); x.dispose(); }); } }); }
var LIQ_VS = 'varying vec3 vW; varying vec3 vD; varying float vZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vZ = -mv.z; vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * mv; }';
var LIQ_HEAD = NOISE + 'uniform float time; uniform vec3 fogColor, cA, cB, sunC; uniform samplerCube sky; varying vec3 vW; varying vec3 vD; varying float vZ;' + FOG_PARS;
var LAVA_FS = LIQ_HEAD + 'void main(){ vec2 p = vW.xz * 0.028; vec2 w = vec2(fb(p + time * 0.018), fb(p + 5.2 - time * 0.014)); float n = fb(p * 1.3 + w * 1.9 + time * 0.012); float cr = 1.0 - abs(n * 2.0 - 1.0) ; float hot = pow(smoothstep(0.55, 1.0, cr), 3.0); float n2 = fb(p * 6.0 + w * 3.0); float fine = pow(1.0 - abs(n2 * 2.0 - 1.0), 9.0) * 0.55;' +
  'vec3 crust = vec3(0.035, 0.022, 0.02) * (0.5 + n2 * 1.4) + textureLod(sky, reflect(normalize(vD), normalize(vec3(n2 - 0.5, 1.6, n - 0.5))), 5.0).rgb * 0.05; float k = clamp(hot + fine * (0.3 + hot), 0.0, 1.0); vec3 c = mix(crust, cA * 2.6, k) + cB * 5.0 * pow(hot, 4.0); c += cA * 0.18 * smoothstep(0.3, 0.8, cr); gl_FragColor = vec4(airMix(c, fogColor, vD, vZ), 1.0); }';
var LAKE_FS = LIQ_HEAD + 'uniform float floe; void main(){ vec2 p = vW.xz; float far = clamp(1.0 - vZ / 500.0, 0.05, 1.0); vec3 n = normalize(vec3((ns(p * 0.35 + time * 0.5) - 0.5) * 0.10 + (ns(p * 1.1 - time * 0.7) - 0.5) * 0.06, 1.0, (ns(p * 0.35 + 40.0 - time * 0.45) - 0.5) * 0.10 + (ns(p * 1.1 + 20.0 + time * 0.6) - 0.5) * 0.06) * vec3(far, 1.0, far)); vec3 v = normalize(vD); float fr = 0.03 + 0.97 * pow(1.0 - max(dot(-v, n), 0.0), 5.0); vec3 r = reflect(v, n); r.y = abs(r.y);' +
  'vec3 deep = mix(cA * 0.35, cA, fb(p * 0.02)); vec3 c = mix(deep, textureLod(sky, r, 1.5).rgb, fr); float s = max(dot(r, uFogSun), 0.0); c += sunC * (pow(s, 500.0) * 9.0 + pow(s, 60.0) * 0.35); float ice = floe * smoothstep(0.56, 0.6, fb(p * 0.03 + 9.0)); c = mix(c, vec3(0.72, 0.84, 0.95) * (0.75 + 0.35 * ns(p * 0.4)), ice * 0.9); gl_FragColor = vec4(airMix(c, fogColor, vD, vZ), 1.0); }';
var CITY_FS = LIQ_HEAD + 'float ln(float x, float w){ float f = fwidth(x) + 0.001; return 1.0 - smoothstep(w, w + f, abs(x)); }' +
  'void main(){ vec2 p = vW.xz; vec2 b = floor(p / 48.0); vec2 q = p - (b + 0.5) * 48.0; float wet = smoothstep(0.35, 0.6, fb(p * 0.05)); vec3 c = vec3(0.016, 0.015, 0.03) * (0.6 + 0.8 * ns(p * 0.7)); vec2 rd = 24.0 - abs(q); float road = 1.0 - step(6.0, min(rd.x, rd.y)); vec3 rf = textureLod(sky, reflect(normalize(vD), normalize(vec3((ns(p * 1.7) - 0.5) * 0.06, 1.0, (ns(p * 1.7 + 9.0) - 0.5) * 0.06))), 2.0).rgb; c += rf * mix(0.06, 0.5, wet) * road * 0.5; float detail = clamp(1.0 - vZ / 900.0, 0.0, 1.0);' +
  'c += vec3(0.5, 0.42, 0.3) * 0.5 * (ln(rd.x, 0.14) * step(6.0, rd.y) + ln(rd.y, 0.14) * step(6.0, rd.x)) * step(0.5, fract((p.x + p.y) / 8.0)) * detail; c += mix(cA, cB, h21(b)) * (ln(rd.x - 6.3, 0.18) + ln(rd.y - 6.3, 0.18)) * (1.0 - road) * 0.7 * detail;' +
  'vec2 bb = floor(p / 48.0 + 0.5); float sx = p.x - bb.x * 48.0, sz = p.y - bb.y * 48.0; for (int k = 0; k < 2; k++){ float dirn = k == 0 ? 1.0 : -1.0; float u = p.y * dirn + time * 17.0 + h21(vec2(bb.x, float(k))) * 90.0; float v = abs(sx - dirn * 2.6); float id = h21(vec2(floor(u / 30.0), bb.x + float(k) * 7.0)); float f = fract(u / 30.0) * 30.0; c += (k == 0 ? vec3(1.6, 1.4, 1.1) : vec3(1.7, 0.12, 0.08)) * exp(-v * v * 1.6) * exp(-f * 0.42) * step(0.45, id) * 1.6;' +
  'u = p.x * dirn + time * 15.0 + h21(vec2(bb.y, float(k) + 3.0)) * 90.0; v = abs(sz + dirn * 2.6); id = h21(vec2(floor(u / 30.0), bb.y + 40.0 + float(k))); f = fract(u / 30.0) * 30.0; c += (k == 0 ? vec3(1.7, 0.12, 0.08) : vec3(1.6, 1.4, 1.1)) * exp(-v * v * 1.6) * exp(-f * 0.42) * step(0.45, id) * 1.6; }' +
  'gl_FragColor = vec4(airMix(c, fogColor, vD, vZ), 1.0); }';
var UVF_VS = 'varying vec2 vUv; varying vec3 vD; varying float vZ; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; vec4 mv = viewMatrix * w; vZ = -mv.z; gl_Position = projectionMatrix * mv; }';
var PAD_FS = 'uniform float time; uniform vec3 cA, fogColor; uniform float rep; varying vec2 vUv; varying vec3 vD; varying float vZ;' + FOG_PARS + 'void main(){ float x = abs(vUv.x - 0.5) * 2.0; float y = vUv.y * rep; float v = fract(y - x * 0.55 - time * 2.2); float f = fwidth(y) + 0.02; float ch = smoothstep(0.0, f, v) * (1.0 - smoothstep(0.42, 0.42 + f, v)) * (1.0 - smoothstep(0.72, 0.78, x)); float e = smoothstep(0.86, 0.9, x) * (1.0 - smoothstep(0.97, 1.0, x)); vec3 c = mix(vec3(0.02, 0.022, 0.03), cA * (1.2 + 1.6 * (1.0 - v)), ch); c = mix(c, cA * 2.0, e); gl_FragColor = vec4(airMix(c, fogColor, vD, vZ), 1.0); }';

function buildWorld(tr){
  var L = LOOK[tr.def.id], th = tr.def.theme, tokyo = tr.def.id === 'tokyo', jungle = tr.def.id === 'jungle', city = tr.def.id === 'knot' || tokyo, frost = tr.def.id === 'frost', cinder = tr.def.id === 'cinder', N = tr.N, i, j, k, G = new T.Group(), r = rng(99), q = store.q;
  if (worldG){ world3.remove(worldG); disposeTree(worldG); if (W && W.sky) W.sky.dispose(); }
  worldG = G; world3.add(G);
  var minY = 1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (i = 0; i < N; i++){ minY = Math.min(minY, tr.py[i]); x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); z0 = Math.min(z0, tr.pz[i]); z1 = Math.max(z1, tr.pz[i]); }
  var flatY = minY - 17, liqY = city ? flatY : minY - 6, neon = new T.Color(L.neon), neon2 = new T.Color(L.neon2), sunDir = new T.Vector3(L.dir[0], L.dir[1], L.dir[2]).normalize(), E = HW + SH;
  world3.fog = new T.FogExp2(L.fogC, 0.001); setFog(L, liqY + 3);
  /* sky + soft light from it */
  var sky = bakeSky(L); world3.background = sky.bg.texture; world3.environment = sky.env.texture; world3.environmentIntensity = L.envI;
  G.add(new T.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]));
  var sun = new T.DirectionalLight(L.sunC, L.sunI); sun.castShadow = true; var sm = [1536, 3072, 4096][q]; sun.shadow.mapSize.set(sm, sm); var SR = [40, 52, 64][q], sc = sun.shadow.camera; sc.left = sc.bottom = -SR; sc.right = sc.top = SR; sc.near = 1; sc.far = 460; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2.4; G.add(sun); G.add(sun.target);
  var headL = null; if (L.lamp){ headL = new T.SpotLight(0xfff0d8, 120, 95, 0.5, 0.85, 1.3); G.add(headL); G.add(headL.target); }
  function add(geo, mat, cast, recv){ var m = new T.Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = recv !== false; G.add(m); return m; }
  function U(o){ var u = {time: uTime, sky: {value: sky.bg.texture}, cA: {value: neon}, cB: {value: neon2}, sunC: {value: new T.Color(L.sunC)}}; for (var n in FOG) u[n] = FOG[n]; for (n in (o || {})) u[n] = o[n]; return u; }

  /* road surface: asphalt grain, racing-line rubber, repairs, paint, ice, puddles, lamp light */
  var rdPars = 'uniform vec3 uPaint, uLamp, uKerb, uIceA, uIceB, uSpA, uSpB; uniform float uDs, uWet, uZeb; varying vec4 vRd;\n';
  var roadMat = patch(new T.MeshStandardMaterial({map: TEX.asph, normalMap: TEX.asphN, normalScale: new T.Vector2(0.24, 0.24), color: city ? 0x9896b4 : frost ? 0xc4ccd8 : jungle ? 0xb6aa94 : 0xc4b6ac, roughness: 0.9, metalness: 0}), 'road' + (city ? 'c' : ''), {
    u: {uPaint: {value: new T.Color(L.paint)}, uLamp: {value: L.lamp ? new T.Color(0xffc890).multiplyScalar(1.5) : new T.Color(0)}, uKerb: {value: new T.Color(L.kerb)}, uDs: {value: tr.ds}, uWet: {value: city ? 1 : 0}, uIceA: {value: jungle ? new T.Color(0.2, 0.13, 0.07) : tokyo ? new T.Color(0.02, 0.022, 0.04) : new T.Color(0.33, 0.62, 0.78)}, uIceB: {value: jungle ? new T.Color(0.36, 0.25, 0.14) : tokyo ? new T.Color(0.06, 0.07, 0.11) : new T.Color(0.85, 0.96, 1.0)}, uZeb: {value: tokyo ? 1 : 0}, uSpA: {value: tokyo ? neon.clone().multiplyScalar(0.55) : new T.Color(0)}, uSpB: {value: tokyo ? neon2.clone().multiplyScalar(0.5) : new T.Color(0)}},
    vp: 'attribute vec4 rd; varying vec4 vRd;\n', v: 'vRd = rd;\n', fp: rdPars,
    c: 'float d_ = vRd.x, s_ = vRd.y; float ad_ = abs(d_); diffuseColor.rgb *= 0.78 + 0.4 * fb(vec2(d_ * 0.3, s_ * 0.05)); float rub = exp(-pow((d_ - vRd.z) / 1.7, 2.0)) * (0.45 + 0.55 * ns(vec2(d_ * 4.0, s_ * 0.09))); diffuseColor.rgb *= 1.0 - 0.5 * rub;\n' +
      'float pid = h21(vec2(floor(s_ / 13.0), floor((d_ + 9.0) / 6.0))); float pat = step(0.84, pid); diffuseColor.rgb *= 1.0 - 0.2 * pat; float af = fwidth(d_) * 0.8 + 0.012; float cr = abs(ns(vec2(d_ * 1.1 + 40.0, s_ * 0.33)) - 0.5) ; diffuseColor.rgb *= 1.0 - 0.16 * (1.0 - smoothstep(0.002, 0.012 + af * 0.4, cr)) * (1.0 - smoothstep(0.05, 0.4, af));\n' +
      'float ed = 1.0 - smoothstep(0.13, 0.13 + af, abs(ad_ - 8.5)); float das = (1.0 - smoothstep(0.1, 0.1 + af, ad_)) * step(fract(s_ / 10.0), 0.42); float pnt = max(ed, das * 0.9) * (0.62 + 0.38 * smoothstep(0.25, 0.5, ns(vec2(d_ * 7.0, s_ * 2.3)))); diffuseColor.rgb = mix(diffuseColor.rgb, uPaint, pnt * 0.92);\n' +
      'float icy = smoothstep(0.25, 0.75, vRd.w + (fb(vec2(d_ * 0.35, s_ * 0.35)) - 0.5) * 0.9 * step(0.01, vRd.w)); float vein = 1.0 - smoothstep(0.0, 0.05, abs(fb(vec2(d_, s_) * 0.42) - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uIceA, uIceB, vein * 0.75 + 0.2 * ns(vec2(d_, s_))), icy * 0.94);\n' +
      'float zs_ = mod(s_ + 60.0, 150.0); float zb_ = uZeb * step(zs_, 4.6) * step(0.9, zs_) * step(0.5, fract(d_ / 1.5)) * step(ad_, 8.2) * (0.55 + 0.45 * ns(vec2(d_ * 5.0, s_ * 5.0))); diffuseColor.rgb = mix(diffuseColor.rgb, uPaint, zb_ * 0.85);\n' +
      'float wet = uWet * smoothstep(0.4, 0.62, fb(vWp.xz * 0.075)); diffuseColor.rgb *= 1.0 - 0.45 * wet;\n',
    r: 'roughnessFactor = mix(roughnessFactor, 0.62, rub * 0.7); roughnessFactor = mix(roughnessFactor, 0.5, pnt); roughnessFactor = mix(roughnessFactor, 0.15, max(icy, wet * 0.96)); roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.55, uWet * (1.0 - wet));\n',
    e: 'float q_ = s_ / uDs, lj = floor((q_ + 3.0) / 14.0), lc = (q_ - 4.0 - 14.0 * lj) * uDs, sd = mod(lj, 2.0) < 0.5 ? 1.0 : -1.0; totalEmissiveRadiance += diffuseColor.rgb * uLamp * exp(-lc * lc / 110.0 - pow(d_ - sd * 8.0, 2.0) / 80.0); totalEmissiveRadiance += diffuseColor.rgb * mix(uSpA, uSpB, step(0.5, h21(vec2(floor(s_ / 26.0), 3.0)))) * (0.25 + 0.75 * ns(vec2(s_ * 0.12, 1.0))) * smoothstep(0.5, 9.0, ad_);\n'});
  add(deckGeo(tr, -HW, HW, 8, 0), roadMat, true);
  var shMat = patch(new T.MeshStandardMaterial({color: L.shoulder, normalMap: city ? TEX.asphN : TEX.softN, normalScale: new T.Vector2(0.7, 0.7), roughness: city ? 0.6 : 0.95}), 'sh', {u: {uLamp: {value: L.lamp ? new T.Color(0xffc890).multiplyScalar(1.5) : new T.Color(0)}, uDs: {value: tr.ds}, uTile: {value: city ? 1 : 0}}, vp: 'attribute vec4 rd; varying vec4 vRd;\n', v: 'vRd = rd;\n', fp: 'uniform vec3 uLamp; uniform float uDs, uTile; varying vec4 vRd;\n',
    c: 'float ad_ = abs(vRd.x); diffuseColor.rgb *= 0.72 + 0.5 * fb(vWp.xz * 0.5); diffuseColor.rgb *= mix(1.0, 0.86 + 0.14 * step(0.04, abs(fract(vRd.y / 2.4) - 0.5)), uTile); diffuseColor.rgb *= 0.45 + 0.55 * smoothstep(' + E.toFixed(1) + ', ' + (E - 1.7).toFixed(1) + ', ad_);\n',
    e: 'float q_ = vRd.y / uDs, lj = floor((q_ + 3.0) / 14.0), lc = (q_ - 4.0 - 14.0 * lj) * uDs, sd = mod(lj, 2.0) < 0.5 ? 1.0 : -1.0; totalEmissiveRadiance += diffuseColor.rgb * uLamp * exp(-lc * lc / 110.0 - pow(vRd.x - sd * 9.0, 2.0) / 60.0);\n'});
  add(deckGeo(tr, -E, -HW, 3, 0), shMat); add(deckGeo(tr, HW, E, 3, 0), shMat);
  /* raised kerbs, only where the road bends */
  var kerbTex = canvasTex(8, 64, function(g){ g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, 8, 64); g.fillStyle = hex(L.kerb); g.fillRect(0, 0, 8, 32); }), kerbMat = new T.MeshStandardMaterial({map: kerbTex, roughness: 0.55, side: T.DoubleSide}); if (city){ kerbMat.emissive = new T.Color(0xffffff); kerbMat.emissiveMap = kerbTex; kerbMat.emissiveIntensity = 0.22; }
  function runs(test, minLen, fn){ var s0 = 0, j2, a = -1, n; while (s0 < N && test(s0)) s0++; for (j2 = 0; j2 <= N; j2++){ var ii = tr.idx(s0 + j2), on = j2 < N && test(ii); if (on && a < 0) a = j2; if (!on && a >= 0){ n = j2 - a; if (n >= minLen) fn(tr.idx(s0 + a), Math.min(n, N)); a = -1; } } }
  runs(function(i2){ return Math.abs(tr.curv[i2]) > 0.0068; }, 8, function(a, n){ [-1, 1].forEach(function(s){ var g = sweep(tr, a, n, mirror([[HW - 0.05, 0], [HW + 0.3, 0.13], [HW + 0.95, 0.11], [HW + 1.15, 0]], s), 1); var u = g.attributes.uv; for (var z = 0; z < u.count; z++) u.setXY(z, 0.5, u.getY(z) / 3.4); add(g, kerbMat); }); });

  /* terrain height */
  var step = 3, cs = [], inner = E + 3; for (i = 0; i < N; i += step) cs.push(i); var CN = cs.length, cx = new Float32Array(CN), cy = new Float32Array(CN), cz = new Float32Array(CN); for (i = 0; i < CN; i++){ cx[i] = tr.px[cs[i]]; cy[i] = tr.py[cs[i]]; cz[i] = tr.pz[cs[i]]; }
  function near(x, z){ var bd = 1e18, bi = 0, k2, dx, dz, d2; for (k2 = 0; k2 < CN; k2++){ dx = x - cx[k2]; dz = z - cz[k2]; d2 = dx * dx + dz * dz; if (d2 < bd){ bd = d2; bi = k2; } } var d = Math.sqrt(bd), ym = cy[bi], l2 = (d + 15) * (d + 15); for (k2 = 0; k2 < CN; k2++){ if (cy[k2] >= ym) continue; dx = x - cx[k2]; dz = z - cz[k2]; if (dx * dx + dz * dz < l2) ym = cy[k2]; } near.d = d; near.y = ym; near.i = cs[bi]; }
  function groundH(x, z){ near(x, z); if (city) return flatY; var t = Math.max(0, near.d - inner), n = fbm(x * 0.011 + 3, z * 0.011 + 7), h = near.y - 2.6 + smooth01(t / 20) * 3.0 + (n - 0.44) * Math.min(80, t * 0.6); if (t > 45) h += smooth01((t - 45) / 130) * (ridge(x * 0.0046 + 1.7, z * 0.0046 + 4.1) - 0.3) * (frost ? 120 : 95); return h; }
  var gndN = frost ? TEX.softN : TEX.gndN;
  function groundMat(key, dbl){ return patch(new T.MeshStandardMaterial({color: 0xffffff, normalMap: gndN, normalScale: new T.Vector2(frost ? 0.55 : 0.9, frost ? 0.55 : 0.9), roughness: frost ? 0.82 : 0.96, side: dbl ? T.DoubleSide : T.FrontSide}), 'gnd' + key, {
    u: {uG1: {value: new T.Color(L.g1)}, uG2: {value: new T.Color(L.g2)}, uG3: {value: new T.Color(L.g3)}, uSh: {value: new T.Color(L.sh)}, uLy: {value: liqY}, uHot: {value: cinder ? 1 : 0}, uRk: {value: frost ? new T.Vector2(0.2, 0.36) : new T.Vector2(0.12, 0.3)}},
    fp: 'uniform vec3 uG1, uG2, uG3, uSh; uniform float uLy, uHot; uniform vec2 uRk;\n',
    c: 'float sl = 1.0 - normalize(vWn).y; float n1 = fb(vWp.xz * 0.03), n2 = fb(vWp.xz * 0.35); float hAb = vWp.y - uLy; vec3 gc = mix(uG1, uG2, smoothstep(0.4, 0.56, n1 + (n2 - 0.5) * 0.25) * mix(1.0, smoothstep(3.0, 9.0, hAb) * (1.0 - smoothstep(45.0, 90.0, hAb)), uHot)); gc *= 0.72 + 0.56 * n2; float strat = fb(vec2(vWp.y * 0.42 + n1 * 5.0, (vWp.x + vWp.z) * 0.03)); vec3 rc = uG3 * (0.45 + 1.1 * strat); float rk = smoothstep(uRk.x, uRk.y, sl + (n2 - 0.5) * 0.16); gc = mix(gc, rc, rk); float shr = 1.0 - smoothstep(0.0, 5.0, hAb + (n2 - 0.5) * 3.0); gc = mix(gc, uHot > 0.5 ? vec3(0.03, 0.02, 0.02) : uSh * 0.8, shr * 0.85); diffuseColor.rgb = gc;\n',
    e: 'totalEmissiveRadiance += uHot * uSh * pow(clamp(1.0 - hAb / 7.0, 0.0, 1.0), 2.5) * (0.35 + 1.3 * smoothstep(0.5, 0.75, n2));\n'}); }
  if (!city){
    var gm = groundMat('t'), GN = [120, 190, 250][q], mg = 330, gx0 = x0 - mg, gz0 = z0 - mg, gw = x1 - x0 + 2 * mg, gd = z1 - z0 + 2 * mg, tp = new Float32Array((GN + 1) * (GN + 1) * 3), tu = new Float32Array((GN + 1) * (GN + 1) * 2), tix = [];
    for (j = 0; j <= GN; j++) for (i = 0; i <= GN; i++){ var X = gx0 + gw * i / GN, Z = gz0 + gd * j / GN, o = j * (GN + 1) + i; tp[o * 3] = X; tp[o * 3 + 1] = groundH(X, Z); tp[o * 3 + 2] = Z; tu[o * 2] = X / 9; tu[o * 2 + 1] = Z / 9; if (i < GN && j < GN) tix.push(o, o + GN + 1, o + 1, o + 1, o + GN + 1, o + GN + 2); }
    var tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('uv', new T.BufferAttribute(tu, 2)); tg.setIndex(tix); tg.computeVertexNormals(); add(tg, gm, q > 0);
    /* far mountains all round */
    var mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, R0 = Math.max(gw, gd) * 0.5, MA = 220, MR = 22, mp = [], mu = [], mi = [];
    for (j = 0; j <= MR; j++) for (i = 0; i <= MA; i++){ var an = i % MA / MA * TAU, f = j / MR, R = R0 + f * 1500, px = Math.cos(an) * R, pz = Math.sin(an) * R, hh = liqY - 30 + smooth01(f * 2.4) * (40 + ridge(px * 0.0016 + 9, pz * 0.0016 + 3) * (frost ? 560 : 330)) * (1 - 0.35 * f); mp.push(mx + px, hh, mz + pz); mu.push(px / 60, pz / 60); if (i < MA && j < MR){ var a1 = j * (MA + 1) + i; mi.push(a1, a1 + 1, a1 + MA + 1, a1 + 1, a1 + MA + 2, a1 + MA + 1); } }
    var mgG = new T.BufferGeometry(); mgG.setAttribute('position', new T.BufferAttribute(new Float32Array(mp), 3)); mgG.setAttribute('uv', new T.BufferAttribute(new Float32Array(mu), 2)); mgG.setIndex(mi); mgG.computeVertexNormals(); add(mgG, groundMat('m', true), false, false);
  }
  var liq = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.ShaderMaterial({vertexShader: LIQ_VS, fragmentShader: cinder ? LAVA_FS : frost || jungle ? LAKE_FS : CITY_FS, uniforms: U(frost ? {cA: {value: new T.Color(0x1c6c88)}, floe: {value: 1}} : jungle ? {cA: {value: new T.Color(0x2c6a4c)}, floe: {value: 0}} : null)})); liq.rotation.x = -Math.PI / 2; liq.position.y = liqY; G.add(liq);

  /* bridge deck, embankments and barriers */
  var conc = patch(new T.MeshStandardMaterial({color: city ? 0x34344a : frost ? 0xaab4c0 : 0x8a7a70, normalMap: TEX.gndN, normalScale: new T.Vector2(0.25, 0.25), roughness: 0.85, side: T.DoubleSide}), 'conc', {c: 'diffuseColor.rgb *= 0.62 + 0.6 * fb(vec2(vWp.x + vWp.z, vWp.y * 2.2) * 0.45); diffuseColor.rgb *= 0.8 + 0.2 * smoothstep(0.02, 0.05, abs(fract((vWp.x + vWp.z) * 0.08) - 0.5));\n'});
  add(sweep(tr, 0, N, [[E + 0.7, -0.02], [E + 0.7, -0.9], [E - 1.5, -2.0], [-E + 1.5, -2.0], [-E - 0.7, -0.9], [-E - 0.7, -0.02]]), conc, true); add(sweep(tr, 0, N, [[E, 0], [E + 0.7, -0.02]]), conc); add(sweep(tr, 0, N, [[-E - 0.7, -0.02], [-E, 0]]), conc);
  var outH = {}; if (!city) [-1, 1].forEach(function(s){ var a = outH[s] = new Float32Array(N); for (i = 0; i < N; i++) a[i] = groundH(tr.px[i] + tr.rx[i] * s * (E + 9), tr.pz[i] + tr.rz[i] * s * (E + 9)); });
  if (!city){ var vm = groundMat('v', true); [-1, 1].forEach(function(s){ var a = outH[s], edge = function(i2){ return tr.py[i2] + s * E * tr.bank[i2]; };
    runs(function(i2){ return edge(i2) - a[i2] < 7.5; }, 6, function(st, n){ var C = 5, p = [], u = [], ix = [], c, z; for (z = 0; z <= n; z++){ var i3 = tr.idx(st + z), e0 = edge(i3) - 0.05, e1 = a[i3] - 0.7, taper = Math.min(1, z / 5, (n - z) / 5); for (c = 0; c <= C; c++){ var f2 = c / C, dd = E + 0.55 + f2 * 8.6 * (0.25 + 0.75 * taper), yy = lerp(e0, lerp(e0 - 3.2, e1, taper), smooth01(f2 * 0.9 + 0.1 * f2)) - (f2 > 0 && f2 < 1 ? 0 : 0) + (f2 > 0.1 && f2 < 0.95 ? (vnoise(z * 0.35, c * 2.1 + s) - 0.5) * 0.7 : 0), wx = tr.px[i3] + tr.rx[i3] * s * dd, wz = tr.pz[i3] + tr.rz[i3] * s * dd; p.push(wx, yy, wz); u.push(wx / 9, wz / 9); if (z < n && c < C){ var a2 = z * (C + 1) + c; if (s > 0) ix.push(a2, a2 + 1, a2 + C + 1, a2 + 1, a2 + C + 2, a2 + C + 1); else ix.push(a2, a2 + C + 1, a2 + 1, a2 + 1, a2 + C + 1, a2 + C + 2); } } }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix); g.computeVertexNormals(); add(g, vm); }); }); }
  var dummy = new T.Object3D();
  function inst(geo, mat, list, cast, recv){ if (!list.length) return; /* split by area so unseen parts are skipped */ var cells = {}, key; if (list.length > 160) list.forEach(function(p){ key = Math.floor(p.x / 190) + ',' + Math.floor(p.z / 190); (cells[key] || (cells[key] = [])).push(p); }); else cells.a = list;
    for (key in cells){ var l = cells[key], m = new T.InstancedMesh(geo, mat, l.length); l.forEach(function(p, n){ dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ'); dummy.scale.set(p.sx || 1, p.sy || 1, p.sz || 1); dummy.updateMatrix(); m.setMatrixAt(n, dummy.matrix); if (p.c) m.setColorAt(n, p.c); }); m.castShadow = !!cast; m.receiveShadow = recv !== false; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); G.add(m); } }
  function edgeP(i2, s, off, up){ var d = s * (E + off); return {x: tr.px[i2] + tr.rx[i2] * d, y: tr.py[i2] + clamp(d, -E, E) * tr.bank[i2] + (up || 0), z: tr.pz[i2] + tr.rz[i2] * d, ry: tr.yaw[i2]}; }
  if (cinder || jungle){ var steel = new T.MeshStandardMaterial(jungle ? {color: 0x8e6c44, metalness: 0, roughness: 0.82, side: T.DoubleSide} : {color: 0xd6d8dc, metalness: 0.85, roughness: 0.34, side: T.DoubleSide}), posts = []; [-1, 1].forEach(function(s){ add(sweep(tr, 0, N, mirror([[E + 0.12, 0.42], [E - 0.03, 0.5], [E - 0.03, 0.6], [E + 0.09, 0.68], [E + 0.09, 0.72], [E - 0.03, 0.8], [E - 0.03, 0.9], [E + 0.12, 0.98]], s)), steel, true); for (i = 0; i < N; i += 2) posts.push(edgeP(i, s, 0.2, 0.45)); }); inst(new T.BoxGeometry(jungle ? 0.2 : 0.12, 1.05, jungle ? 0.22 : 0.16), new T.MeshStandardMaterial(jungle ? {color: 0x5a442c, roughness: 0.9} : {color: 0x77797f, metalness: 0.7, roughness: 0.5}), posts, false); }
  else { var jp = [[E - 0.12, 0], [E - 0.04, 0.24], [E + 0.12, 0.5], [E + 0.14, 1.02], [E + 0.4, 1.02], [E + 0.42, 0.5], [E + 0.58, 0.2], [E + 0.62, 0]], jm = conc.clone(); jm.onBeforeCompile = conc.onBeforeCompile; jm.customProgramCacheKey = conc.customProgramCacheKey; jm.color.set(city ? 0x55556e : 0xc3cbd6);
    [-1, 1].forEach(function(s){ add(sweep(tr, 0, N, mirror(jp, s)), jm, true); if (frost) add(sweep(tr, 0, N, mirror([[E + 0.06, 1.0], [E + 0.1, 1.13], [E + 0.27, 1.2], [E + 0.44, 1.13], [E + 0.48, 1.0]], s)), new T.MeshStandardMaterial({color: 0xf4f9ff, roughness: 0.7, side: T.DoubleSide}));
      else { add(sweep(tr, 0, N, mirror([[E + 0.13, 0.84], [E + 0.11, 0.86], [E + 0.11, 0.94], [E + 0.13, 0.96]], s)), new T.MeshBasicMaterial({color: (s < 0 ? neon : neon2).clone().multiplyScalar(3.2), side: T.DoubleSide})); add(sweep(tr, 0, N, mirror([[E + 0.71, -0.4], [E + 0.75, -0.4], [E + 0.75, -0.55], [E + 0.71, -0.55]], s)), new T.MeshBasicMaterial({color: (s < 0 ? neon : neon2).clone().multiplyScalar(2.6), side: T.DoubleSide})); } }); }
  /* catch fences round the outside of the bends */
  if (!jungle){ var fenT = canvasTex(64, 64, function(g, w, h){ g.clearRect(0, 0, w, h); g.strokeStyle = '#e4e8ee'; g.lineWidth = 2.6; g.beginPath(); for (var a = -64; a <= 64; a += 16){ g.moveTo(a, 0); g.lineTo(a + 64, 64); g.moveTo(a + 64, 0); g.lineTo(a, 64); } g.stroke(); g.fillStyle = '#e4e8ee'; g.fillRect(0, 0, w, 5); }), fenM = new T.MeshStandardMaterial({map: fenT, alphaTest: 0.32, side: T.DoubleSide, metalness: 0.7, roughness: 0.4, color: city ? 0x8c94b4 : 0xc8ccd4}), fpo = [];
    [-1, 1].forEach(function(s){ runs(function(i2){ return tr.curv[i2] * s > 0.0085; }, 10, function(a, n){ var g = ribbon(tr, a, n, s * (E + 0.52), 1.0, s * (E + 0.52), 4.3, 0.5), u = g.attributes.uv; for (var z = 0; z < u.count; z++) u.setX(z, u.getX(z) * 6.6); add(g, fenM, false, false); for (var z2 = 0; z2 <= n; z2 += 3) fpo.push(edgeP(tr.idx(a + z2), s, 0.52, 2.7)); }); });
    inst(new T.CylinderGeometry(0.06, 0.06, 3.5, 6), new T.MeshStandardMaterial({color: 0x9aa0aa, metalness: 0.8, roughness: 0.4}), fpo, false); }
  if (tokyo){ var pave = patch(new T.MeshStandardMaterial({color: 0x6a6a76, normalMap: TEX.asphN, normalScale: new T.Vector2(0.5, 0.5), roughness: 0.55, side: T.DoubleSide}), 'pave', {c: 'diffuseColor.rgb *= (0.7 + 0.5 * fb(vWp.xz * 0.6)) * (0.82 + 0.18 * step(0.06, abs(fract(vWp.x * 0.8) - 0.5)) * step(0.06, abs(fract(vWp.z * 0.8) - 0.5)));\n'}); [-1, 1].forEach(function(s){ add(sweep(tr, 0, N, mirror([[E + 0.6, 0.02], [E + 0.6, 0.17], [E + 3.7, 0.17], [E + 3.7, -2.4]], s)), pave, false); }); }
  /* bridge piers */
  var pil = [], cap = []; for (i = 0; i < N; i += 8){ var gy = city ? flatY : groundH(tr.px[i], tr.pz[i]), hgt = tr.py[i] - 2.0 - gy; if (hgt > 2.2){ near(tr.px[i], tr.pz[i]); var low = tr.py[i] - near.y > 6; if (low) continue; [-1, 1].forEach(function(s){ pil.push({x: tr.px[i] + tr.rx[i] * s * 7, y: gy - 1 + (hgt + 1) / 2, z: tr.pz[i] + tr.rz[i] * s * 7, sy: hgt + 1, ry: tr.yaw[i]}); }); cap.push({x: tr.px[i], y: tr.py[i] - 2.5, z: tr.pz[i], ry: tr.yaw[i], rz: -Math.atan(tr.bank[i])}); } }
  inst(new T.CylinderGeometry(0.95, 1.25, 1, 14), conc, pil, q > 0); inst(blob(19, 1.5, 2.6, 8, function(v){ v.x *= 1 - 0.12 * (0.5 - v.y * 0.5); }), conc, cap, false);
  /* start line, ramps, pads */
  TEX.check.repeat.set(4, 1); add(ribbon(tr, 0, 2, -HW, 0.02, HW, 0.02, 4.5), new T.MeshStandardMaterial({map: TEX.check, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}));
  function padMat(c, rep){ return new T.ShaderMaterial({vertexShader: UVF_VS, fragmentShader: PAD_FS, uniforms: U({cA: {value: new T.Color(c).multiplyScalar(L.lamp ? 1 : 0.62)}, rep: {value: rep}}), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4}); }
  var pMat = padMat(0x19d8f2, 3); tr.pads.forEach(function(p){ add(ribbon(tr, p.i, 4, p.d - 2.5, 0.05, p.d + 2.5, 0.05, 10), pMat, false, false); add(sweep(tr, p.i, 4, [[p.d - 2.75, 0], [p.d - 2.7, 0.14], [p.d - 2.5, 0.14], [p.d - 2.45, 0]]), new T.MeshStandardMaterial({color: 0xc9d2dc, metalness: 0.9, roughness: 0.25, side: T.DoubleSide})); add(sweep(tr, p.i, 4, [[p.d + 2.45, 0], [p.d + 2.5, 0.14], [p.d + 2.7, 0.14], [p.d + 2.75, 0]]), new T.MeshStandardMaterial({color: 0xc9d2dc, metalness: 0.9, roughness: 0.25, side: T.DoubleSide})); });
  var rMat = padMat(0xffb21a, 2.2); tr.ramps.forEach(function(rp){ add(ribbon(tr, rp.i0, rp.n, -HW + 0.5, 0.05, HW - 0.5, 0.05, 16), rMat, false, false); });

  /* gantry at the start, inflatable or neon arches elsewhere */
  function place(o3, i2, up){ o3.position.set(tr.px[i2], tr.py[i2] + (up || 0), tr.pz[i2]); o3.rotation.y = tr.yaw[i2]; G.add(o3); }
  function boxAt(w, h, d, x, y, z){ return at(new T.BoxGeometry(w, h, d), x, y, z); }
  var ga = new T.Group(), tl = [], half = E + 1.6; [-1, 1].forEach(function(s){ [-0.6, 0.6].forEach(function(a){ [-0.6, 0.6].forEach(function(b){ tl.push(at(new T.CylinderGeometry(0.1, 0.1, 11.5, 8), s * half + a, 5.5, b)); }); }); for (k = 0; k < 9; k++) tl.push(at(new T.CylinderGeometry(0.055, 0.055, 1.75, 6), s * half, 0.7 + k * 1.2, k % 2 ? 0.6 : -0.6, 0, 0, k % 2 ? 0.8 : -0.8)); tl.push(boxAt(2.2, 0.5, 2.2, s * half, 0.1, 0)); });
  [10.2, 11.4].forEach(function(y){ [-0.6, 0.6].forEach(function(z){ tl.push(at(new T.CylinderGeometry(0.1, 0.1, half * 2 + 1.2, 8), 0, y, z, 0, 0, Math.PI / 2)); }); }); for (k = -14; k <= 14; k++) tl.push(at(new T.CylinderGeometry(0.05, 0.05, 1.6, 6), k * 1.08, 10.8, k % 2 ? 0.6 : -0.6, 0, 0, k % 2 ? 0.72 : -0.72));
  var gmesh = new T.Mesh(merge(tl), new T.MeshStandardMaterial({color: 0xd4d8e0, metalness: 0.85, roughness: 0.3})); gmesh.castShadow = true; ga.add(gmesh);
  var signT = canvasTex(1024, 128, function(g, w, h){ var d = g.createLinearGradient(0, 0, w, 0); d.addColorStop(0, hex(L.kerb)); d.addColorStop(1, city ? '#5a2bd6' : '#17171c'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'italic 900 92px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAYMAKER GP', w / 2, h / 2 + 6); for (var x = 0; x < 6; x++) for (var y = 0; y < 4; y++){ g.fillStyle = (x + y) % 2 ? '#fff' : '#111'; g.fillRect(20 + x * 22, 20 + y * 22, 22, 22); g.fillRect(w - 152 + x * 22, 20 + y * 22, 22, 22); } });
  var sg = new T.Mesh(blob(24, 3, 0.7, 14), new T.MeshStandardMaterial({color: 0x1a1a20, roughness: 0.4})); sg.position.y = 12.9; sg.castShadow = true; ga.add(sg); [0, Math.PI].forEach(function(a){ var pl = new T.Mesh(new T.PlaneGeometry(23.2, 2.5), new T.MeshStandardMaterial({map: signT, emissiveMap: signT, emissive: 0xffffff, emissiveIntensity: city ? 1.1 : 0.35, roughness: 0.4})); pl.position.set(0, 12.9, a ? -0.38 : 0.38); pl.rotation.y = a; ga.add(pl); });
  W = {lights: []}; for (k = 0; k < 4; k++){ var lb = new T.Mesh(blob(1.5, 1.5, 0.6, 6), new T.MeshStandardMaterial({color: 0x101014, roughness: 0.4})); lb.position.set((k - 1.5) * 1.9, 9.1, -0.4); ga.add(lb); var le = new T.Mesh(new T.CircleGeometry(0.52, 24), new T.MeshBasicMaterial({color: 0x220404})); le.position.set((k - 1.5) * 1.9, 9.1, -0.72); le.rotation.y = Math.PI; ga.add(le); W.lights.push(le.material); }
  place(ga, 0);
  for (j = 1; j < 6; j++){ i = tr.idx(Math.round((j + 0.02) / 6 * N)); var ag = new T.Group();
    if (tokyo){ var gR = E + 1.7, gl2 = [at(new T.CylinderGeometry(0.5, 0.64, 11, 14), -gR, 5.5, 0), at(new T.CylinderGeometry(0.5, 0.64, 11, 14), gR, 5.5, 0), at(blob(gR * 2 + 7, 1.0, 1.5, 6, function(v){ v.y += 1.3 * v.x * v.x; }), 0, 11.5, 0), at(blob(gR * 2 + 3, 0.7, 0.9, 6), 0, 9.0, 0), boxAt(1.1, 1.9, 0.5, 0, 10.2, 0)];
      var gm2 = new T.Mesh(merge(gl2), new T.MeshStandardMaterial({color: 0xd23a1e, roughness: 0.42, emissive: 0x8a1a0a, emissiveIntensity: 0.55})); gm2.castShadow = true; ag.add(gm2); ag.add(new T.Mesh(at(new T.BoxGeometry(gR * 2 + 2.4, 0.14, 0.14), 0, 8.5, 0), new T.MeshBasicMaterial({color: (j % 2 ? neon : neon2).clone().multiplyScalar(3)}))); }
    else if (jungle){ var sA2 = new T.TorusGeometry(E + 2.8, 1.8, 12, 40, Math.PI), sAp = sA2.attributes.position; for (k = 0; k < sAp.count; k++){ var sAa = Math.atan2(sAp.getY(k), sAp.getX(k)), sAj = 1 + 0.05 * Math.sin(sAa * 26) + 0.06 * (vnoise(sAa * 9 + j, sAp.getZ(k) * 2) - 0.5); sAp.setXYZ(k, sAp.getX(k) * sAj, sAp.getY(k) * sAj, sAp.getZ(k)); } sA2.scale(1, 0.8, 1.25); sA2.computeVertexNormals(); var sAm = new T.Mesh(sA2, patch(new T.MeshStandardMaterial({color: 0x8a8872, roughness: 0.95}), 'ruin', {c: RUIN_C})); sAm.castShadow = true; sAm.position.y = -1; ag.add(sAm); }
    else if (city){ var hx = [], nR = E + 3.4; for (k = 0; k < 6; k++){ var h0 = k / 6 * TAU + Math.PI / 6, h1 = (k + 1) / 6 * TAU + Math.PI / 6; hx.push(limb([Math.cos(h0) * nR, Math.sin(h0) * nR * 0.86, 0], [Math.cos(h1) * nR, Math.sin(h1) * nR * 0.86, 0], 0.28)); } var hm = new T.Mesh(merge(hx), new T.MeshBasicMaterial({color: (j % 2 ? neon : neon2).clone().multiplyScalar(2.6)})); hm.position.y = 5; ag.add(hm); var hb2 = new T.Mesh(merge(hx.map(function(g){ var c = g.clone(); c.scale(1.06, 1.06, 1); return c; })), new T.MeshStandardMaterial({color: 0x20202c, metalness: 0.8, roughness: 0.3})); hb2.position.y = 5; hb2.scale.set(1, 1, 2.6); ag.add(hb2); }
    else { var aR = E + 2.3, tg2 = new T.TorusGeometry(aR, 1.25, 16, 48, Math.PI), pp = tg2.attributes.position, cA2 = new T.Color(j % 2 ? L.kerb : frost ? 0x6a4bd8 : 0xf2a92a), cB2 = new T.Color(0xf7f4ee), cl = new Float32Array(pp.count * 3); for (k = 0; k < pp.count; k++){ var aa = Math.atan2(pp.getY(k), pp.getX(k)), cc = Math.floor(aa / Math.PI * 14 + 0.001) % 2 ? cA2 : cB2; cl[k * 3] = cc.r; cl[k * 3 + 1] = cc.g; cl[k * 3 + 2] = cc.b; } tg2.setAttribute('color', new T.BufferAttribute(cl, 3)); tg2.scale(1, 0.78, 1); tg2.computeVertexNormals(); var am = new T.Mesh(tg2, new T.MeshPhysicalMaterial({vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3})); am.castShadow = true; am.position.y = -0.6; ag.add(am); }
    place(ag, i); }

  /* grandstands with a crowd beside the start */
  var cols = [0xe4483a, 0x2f7bff, 0xf2c200, 0xf4f4f4, 0x23c36b, 0xd04cff, 0xff9a1f, 0x19d3c5].map(function(c){ return new T.Color(c); }), crowd = [], heads = [], seats = [], sR = rng(4);
  [-1, 1].forEach(function(s){ [N - 13, 11].forEach(function(b0){ var i2 = tr.idx(b0), base = edgeP(i2, s, 2.2, 0), tx = tr.tx[i2], tz = tr.tz[i2], rx = tr.rx[i2] * s, rz = tr.rz[i2] * s; near(base.x + rx * 12, base.z + rz * 12); if (near.d < E + 11) return;
    for (var ro = 0; ro < 7; ro++){ var ox = base.x + rx * (1.5 + ro * 1.5), oz = base.z + rz * (1.5 + ro * 1.5), y = base.y - 0.2 + ro * 0.8; seats.push({x: ox, y: y - 1.5, z: oz, ry: tr.yaw[i2], sx: 1.5, sy: 4 + ro * 0.2, sz: 34}); for (var c2 = 0; c2 < 26; c2++){ if (sR() < 0.14) continue; var al = (c2 - 12.5) * 1.28 + (sR() - 0.5) * 0.4, col = cols[(sR() * 8) | 0]; var P3 = {x: ox + tx * al, y: y + 0.92, z: oz + tz * al, ry: tr.yaw[i2] + s * Math.PI / 2, c: col, sy: 0.9 + sR() * 0.25}; crowd.push(P3); heads.push({x: P3.x, y: P3.y + 0.66, z: P3.z, c: [0xf0c8a0, 0x8a5a3a, 0xd9a070, 0x5a3a28].map(function(h2){ return new T.Color(h2); })[(sR() * 4) | 0]}); } }
    var rf = new T.Mesh(blob(13, 0.35, 36, 12), new T.MeshStandardMaterial({color: 0xf0eee8, roughness: 0.5})); rf.position.set(base.x + rx * 7, base.y + 10.2, base.z + rz * 7); rf.rotation.set(0, tr.yaw[i2], s * -0.1, 'YXZ'); rf.castShadow = true; G.add(rf); [-16, -5.4, 5.4, 16].forEach(function(al2){ var po = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 12, 8), new T.MeshStandardMaterial({color: 0xb9bec8, metalness: 0.7, roughness: 0.4})); po.position.set(base.x + rx * 12.3 + tx * al2, base.y + 4, base.z + rz * 12.3 + tz * al2); po.castShadow = true; G.add(po); }); }); });
  var hop = {vp: 'uniform float time;\n', u: {time: uTime}, v: '#ifdef USE_INSTANCING\ntransformed.y += max(0.0, sin(time * 7.0 + instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 1.7)) * 0.22;\n#endif\n'};
  inst(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({color: city ? 0x3a3a50 : 0x9a9da6, roughness: 0.8}), seats, true); inst(blob(0.56, 0.95, 0.4, 3, null, 8, 6), patch(new T.MeshStandardMaterial({roughness: 0.8}), 'hop', hop), crowd, false); inst(new T.SphereGeometry(0.2, 8, 6), patch(new T.MeshStandardMaterial({roughness: 0.7}), 'hop', hop), heads, false);

  /* corner boards and sponsor hoardings */
  var chev = [], ads = [[], [], [], []]; for (i = 0; i < N; i += 4){ var cv = tr.curv[i], sd = cv > 0 ? 1 : -1; if (Math.abs(cv) > 0.0125) chev.push(Object.assign(edgeP(i, sd, 1.0, 1.75), {sx: -sd, ry: tr.yaw[i] + (sd > 0 ? Math.PI / 2 : -Math.PI / 2)})); else if ((i >> 2) % 9 < 4 && i > 30 && i < N - 30){ var sA = (i >> 2) % 18 < 9 ? 1 : -1; ads[Math.floor(i / 36) % 4].push(Object.assign(edgeP(i, sA, 1.0, 1.55), {ry: tr.yaw[i] + (sA > 0 ? Math.PI / 2 : -Math.PI / 2)})); } }
  function board(kind, list, h){ if (!list.length) return; var t = boardTex(kind, L), m = new T.MeshStandardMaterial({map: t, roughness: 0.45, side: T.DoubleSide}); if (city){ m.emissive = new T.Color(0xffffff); m.emissiveMap = t; m.emissiveIntensity = 0.9; } inst(new T.PlaneGeometry(9.7, h), m, list, true); }
  board(0, chev, 1.8); [1, 2, 3, 4].forEach(function(n){ board(n === 4 ? 4 : n, ads[n - 1], 1.5); });

  /* flags by day, street lamps by night */
  var poles = [], tops = [], fl = []; for (i = 4, k = 0; i < N; i += 14, k++){ var s2 = k % 2 ? -1 : 1, e = edgeP(i, s2, 1.5, 0); poles.push({x: e.x, y: e.y, z: e.z, ry: tr.yaw[i] + (s2 > 0 ? 0 : Math.PI)}); fl.push({x: e.x, y: e.y + 5.4, z: e.z, ry: tr.yaw[i] + 0.4, c: k % 3 === 0 ? new T.Color(L.kerb) : k % 3 === 1 ? new T.Color(0xf6f3ec) : new T.Color(frost ? 0x6a4bd8 : city ? L.neon2 : 0xf2a92a)}); }
  if (city){ inst(merge([tube([[0, -1, 0], [0, 4, 0], [0, 6.6, 0], [0.7, 7.5, 0], [2.6, 7.7, 0]], 0.1, 20), at(blob(1.5, 0.16, 0.42, 6), 2.9, 7.7, 0)]), new T.MeshStandardMaterial({color: 0x2b2b38, metalness: 0.7, roughness: 0.4}), poles, false); inst(at(new T.PlaneGeometry(1.25, 0.32), 2.9, 7.6, 0, Math.PI / 2), new T.MeshBasicMaterial({color: new T.Color(0xffd9a8).multiplyScalar(5), side: T.DoubleSide}), poles, false); }
  else { inst(at(new T.CylinderGeometry(0.05, 0.08, 7.6, 8), 0, 2.9, 0), new T.MeshStandardMaterial({color: 0xe8e8ec, metalness: 0.5, roughness: 0.35}), poles, false); inst(at(new T.PlaneGeometry(2.4, 1.3, 10, 2), 1.25, 0, 0), patch(new T.MeshStandardMaterial({roughness: 0.7, side: T.DoubleSide}), 'flag', {u: {time: uTime}, vp: 'uniform float time;\n', v: 'float fx_ = position.x; float fp_ = time * 6.5 - fx_ * 3.2 + instanceMatrix[3].x; transformed.z += sin(fp_) * 0.2 * fx_ * 0.6; transformed.y += sin(fp_ * 0.7) * 0.05 * fx_;\n', c: 'diffuseColor.rgb *= 0.9;\n'}), fl, true); }

  /* scenery */
  var cnt = jungle ? [1300, 2500, 3600][q] : [900, 1900, 3000][q], A = [[], [], []], B = [], C = [], D = [[], [], []], tuft = [], tall = [], roofs = [], ruin = [];
  function span(i2, off, hgt, sag, n){ var a = edgeP(i2, -1, off, hgt), b = edgeP(i2, 1, off, hgt), o = []; for (var z = 0; z <= n; z++){ var t = z / n; o.push([lerp(a.x, b.x, t), lerp(a.y, b.y, t) - 4 * sag * t * (1 - t), lerp(a.z, b.z, t)]); } return o; }
  if (tokyo){ var signs = [[], [], [], []], fronts = [], vend = [], lant = [], cab = [], LC = [new T.Color(3.2, 0.7, 0.3), new T.Color(3.0, 1.6, 0.5), new T.Color(2.6, 0.4, 0.7)];
    [-1, 1].forEach(function(s){ var i3 = 5; while (i3 < N - 5){ var wN = 5 + ((r() * 5) | 0), ic = tr.idx(i3 + (wN >> 1)), dep = 12 + r() * 10, off = E + 3.75 + dep / 2, fac = 1 + tr.curv[ic] * s * (E + 3.75), wid = wN * tr.ds * fac * 0.97, bx_ = tr.px[ic] + tr.rx[ic] * s * off, bz_ = tr.pz[ic] + tr.rz[ic] * s * off, ok = fac > 0.45, c5;
        for (c5 = 0; ok && c5 < 5; c5++){ var ox = c5 === 0 ? 0 : (c5 < 3 ? -1 : 1) * wid / 2, oz = c5 === 0 ? 0 : (c5 % 2 ? -1 : 1) * dep / 2 * s; near(bx_ + tr.tx[ic] * ox + tr.rx[ic] * oz, bz_ + tr.tz[ic] * ox + tr.rz[ic] * oz); if (near.d < E + 2.3) ok = false; }
        if (ok){ var bh3 = 9 + Math.pow(r(), 1.7) * 44, base = tr.py[ic], fa = tr.yaw[ic] + (s > 0 ? Math.PI / 2 : -Math.PI / 2), al3 = (r() - 0.5) * wid * 0.6; tall.push({x: bx_, y: flatY, z: bz_, sx: wid, sy: base - flatY + bh3, sz: dep, ry: tr.yaw[ic]});
          fronts.push({x: tr.px[ic] + tr.rx[ic] * s * (E + 3.68), y: base + 2.05, z: tr.pz[ic] + tr.rz[ic] * s * (E + 3.68), ry: fa, sx: wid * 0.94, c: new T.Color().setHSL(r(), 0.55, 0.6).multiplyScalar(1.5)});
          if (r() < 0.8) signs[(r() * 4) | 0].push({x: tr.px[ic] + tr.rx[ic] * s * (E + 2.75) + tr.tx[ic] * al3, y: base + 6.5 + r() * Math.min(7, bh3 - 8.5 > 0 ? bh3 - 8.5 : 0), z: tr.pz[ic] + tr.rz[ic] * s * (E + 2.75) + tr.tz[ic] * al3, ry: tr.yaw[ic], sx: 0.85 + r() * 0.4, sy: 0.8 + r() * 0.45});
          if (r() < 0.34) vend.push({x: tr.px[ic] + tr.rx[ic] * s * (E + 3.1) - tr.tx[ic] * al3, y: base + 1.12, z: tr.pz[ic] + tr.rz[ic] * s * (E + 3.1) - tr.tz[ic] * al3, ry: fa, c: new T.Color().setHSL(r(), 0.5, 0.6)}); }
        i3 += wN + (r() < 0.16 ? 2 : 0); } });
    for (i = 9; i < N - 6; i += 13){ var sp5 = span(i, 2.2, 8.8, 1.9, 10); cab.push(tube(sp5, 0.03, 10, 4)); for (k = 1; k < 10; k++) lant.push({x: sp5[k][0], y: sp5[k][1] - 0.45, z: sp5[k][2], sy: 1.25, c: LC[(k + ((i / 13) | 0)) % 3]}); }
    if (cab.length) add(merge(cab), new T.MeshStandardMaterial({color: 0x15151c, roughness: 0.6}), false, false);
    inst(new T.SphereGeometry(0.4, 10, 8), new T.MeshBasicMaterial({color: 0xffffff}), lant, false, false);
    signs.forEach(function(l, n){ if (l.length) inst(new T.PlaneGeometry(1.7, 6.4), new T.MeshBasicMaterial({map: signTex(n), color: new T.Color(1.9, 1.9, 1.9), side: T.DoubleSide}), l, false, false); });
    inst(new T.PlaneGeometry(1, 3.5), new T.MeshBasicMaterial({map: shopTex(), side: T.DoubleSide}), fronts, false, false);
    inst(new T.RoundedBoxGeometry(1.15, 1.95, 0.8, 2, 0.08), new T.MeshStandardMaterial({color: 0xffffff, roughness: 0.35, metalness: 0.2}), vend, false); inst(at(new T.PlaneGeometry(0.95, 1.3), 0, 0.18, 0.41), new T.MeshBasicMaterial({map: vendTex(), color: new T.Color(1.7, 1.7, 1.7)}), vend.map(function(p){ return {x: p.x, y: p.y, z: p.z, ry: p.ry}; }), false, false);
    /* a lattice broadcast tower on the skyline */
    var tw = [], tH = 250; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function(c){ tw.push(tube([[c[0] * 46, 0, c[1] * 46], [c[0] * 24, 80, c[1] * 24], [c[0] * 10, 160, c[1] * 10], [c[0] * 3.5, tH, c[1] * 3.5]], 1.5, 24, 5)); }); [40, 80, 120, 160, 200].forEach(function(y){ var w = lerp(46, 3.5, Math.pow(y / tH, 0.62)) * 2; for (k = 0; k < 4; k++) tw.push(at(new T.BoxGeometry(w, 1.2, 1.2), 0, y, (k < 2 ? 1 : -1) * w / 2, 0, 0, 0).rotateY(k % 2 ? Math.PI / 2 : 0)); }); tw.push(at(new T.CylinderGeometry(0.8, 2.6, 70, 8), 0, tH + 35, 0)); tw.push(boxAt(26, 9, 26, 0, 124, 0));
    var twM = new T.Mesh(merge(tw), new T.MeshBasicMaterial({color: new T.Color(2.4, 0.75, 0.28)})); twM.position.set((x0 + x1) / 2 + (x1 - x0) * 0.5 + 250, flatY, (z0 + z1) / 2 - 120); G.add(twM); }
  if (city){ var used = {}; for (j = 0; j < 2600; j++){ var bx = Math.floor(lerp(x0 - 330, x1 + 330, r()) / 48), bz = Math.floor(lerp(z0 - 330, z1 + 330, r()) / 48), kk = bx + ',' + bz; if (used[kk]) continue; used[kk] = 1; var wx = (bx + 0.5) * 48, wz = (bz + 0.5) * 48; near(wx, wz); if (near.d < E + (tokyo ? 38 : 24)) continue; var bw = 22 + r() * 10, bd2 = 22 + r() * 10, bh = 26 + Math.pow(r(), 2.2) * 170; if (near.d < 75) bh = Math.min(bh, near.y - flatY + 14 + r() * 26); var ty = flatY, sty = r(), nT = bh > 60 ? 3 : bh > 36 ? 2 : 1; for (k = 0; k < nT; k++){ var th2 = bh * (nT === 1 ? 1 : [0.55, 0.3, 0.15][k]), sf = 1 - k * 0.2; tall.push({x: wx, y: ty, z: wz, sx: bw * sf, sy: th2, sz: bd2 * sf}); ty += th2; } if (bh > 60) roofs.push({x: wx, y: ty + 5, z: wz, sy: 10 + r() * 8}); if (sty < 0.3 && near.d < 260){ var ax = r() < 0.5; B.push({x: wx + (ax ? 0 : (r() < 0.5 ? 1 : -1) * (bw / 2 + 0.4)), y: Math.min(ty - 6, near.y + 6 + r() * 16), z: wz + (ax ? (r() < 0.5 ? 1 : -1) * (bd2 / 2 + 0.4) : 0), ry: ax ? 0 : Math.PI / 2, c: (r() * 4) | 0}); } }
    inst(at(new T.BoxGeometry(1, 1, 1), 0, 0.5, 0), patch(new T.MeshStandardMaterial({color: 0x23212f, metalness: 0.35, roughness: 0.32}), 'bld', {u: {uA: {value: neon}, uB: {value: neon2}, uFy: {value: flatY}}, vp: 'varying vec3 vBp; varying vec3 vBn; varying vec2 vBs; varying float vBh;\n', v: 'vec3 sc_ = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vBp = position * sc_; vBn = normal; vBs = vec2(fract(instanceMatrix[3].x * 0.0137 + instanceMatrix[3].z * 0.0291), sc_.y); vBh = abs(normal.x) > 0.5 ? sc_.z : sc_.x;\n',
      fp: 'uniform vec3 uA, uB; uniform float uFy; varying vec3 vBp; varying vec3 vBn; varying vec2 vBs; varying float vBh;\n',
      c: 'vec2 fc = abs(vBn.x) > 0.5 ? vBp.zy : vBp.xy; float side_ = 1.0 - step(0.5, abs(vBn.y)); vec2 cell = vBs.x < 0.35 ? vec2(1.7, 3.4) : vBs.x < 0.7 ? vec2(3.2, 3.2) : vec2(5.6, 3.0); vec2 id_ = floor(fc / cell), fr_ = fract(fc / cell); vec2 aw = fwidth(fc / cell) + 0.001; vec2 m2 = smoothstep(vec2(0.1, 0.2) - aw, vec2(0.1, 0.2) + aw, fr_) * (1.0 - smoothstep(vec2(0.9, 0.8) - aw, vec2(0.9, 0.8) + aw, fr_)); float win = m2.x * m2.y * side_; float fade = clamp(1.0 - max(aw.x, aw.y) * 2.4, 0.0, 1.0); win = mix(0.45 * side_, win, fade); float rnd_ = h21(id_ + floor(vBs.x * 97.0) * 3.1 + vBn.xz * 7.0); float flo = h21(vec2(id_.y, floor(vBs.x * 53.0))); float lit_ = mix(0.3, step(0.72 - 0.3 * step(0.8, flo), rnd_), fade); diffuseColor.rgb = mix(diffuseColor.rgb * (0.7 + vBs.x * 0.7), vec3(0.02, 0.025, 0.045), win);\n',
      r: 'roughnessFactor = mix(roughnessFactor, 0.1, win);\n',
      e: 'vec3 wc = mix(vec3(1.0, 0.72, 0.42), mix(vec3(0.5, 0.8, 1.0), vec3(1.0, 0.45, 0.75), step(0.9, h21(id_ + 5.0))), step(0.72, h21(id_.yy + vBs.x * 31.0))); totalEmissiveRadiance += wc * win * lit_ * (0.35 + 1.0 * h21(id_ + 9.0)); float ex = min(abs(fc.x), 1e3); float edg = smoothstep(vBh * 0.5 - 0.45, vBh * 0.5 - 0.25, ex) * side_ * step(0.72, vBs.x); totalEmissiveRadiance += (vBs.x > 0.86 ? uA : uB) * edg * 2.4; float cap_ = smoothstep(vBs.y - 0.7, vBs.y - 0.5, vBp.y) * side_ * step(0.5, fract(vBs.x * 13.0)); totalEmissiveRadiance += (fract(vBs.x * 29.0) > 0.5 ? uA : uB) * cap_ * 1.8; totalEmissiveRadiance += mix(uA, uB, vBs.x) * exp(-max(vWp.y - uFy, 0.0) * 0.12) * 0.16;\n'}), tall, q > 1);
    inst(new T.CylinderGeometry(0.1, 0.35, 1, 6), new T.MeshStandardMaterial({color: 0x30303c, metalness: 0.6, roughness: 0.4}), roofs, false); inst(new T.SphereGeometry(0.55, 8, 6), new T.MeshBasicMaterial({color: new T.Color(0xff2a2a).multiplyScalar(4)}), roofs.map(function(p){ return {x: p.x, y: p.y + p.sy / 2, z: p.z}; }), false);
    [0, 1, 2, 3].forEach(function(n){ var l = B.filter(function(p){ return p.c === n; }).map(function(p){ return {x: p.x, y: p.y, z: p.z, ry: p.ry, sx: 1.9, sy: 3.4}; }); if (!l.length) return; var t = boardTex(n + 1, L); inst(new T.PlaneGeometry(9.7, 2.6), new T.MeshBasicMaterial({map: t, color: new T.Color(1.7, 1.7, 1.7), side: T.DoubleSide}), l, false); });
  } else {
    for (j = 0; j < cnt; j++){ var nr = j < cnt * 0.55, qx, qz; if (nr){ var ri = (r() * N) | 0, rd2 = (r() < 0.5 ? -1 : 1) * (jungle ? E + 6.6 + r() * r() * 58 : E + 11 + r() * r() * 75); qx = tr.px[ri] + tr.rx[ri] * rd2; qz = tr.pz[ri] + tr.rz[ri] * rd2; } else { qx = lerp(x0 - 260, x1 + 260, r()); qz = lerp(z0 - 260, z1 + 260, r()); }
      var qy = groundH(qx, qz); if (near.d < E + (jungle ? 6.4 : 9.5) || qy < liqY + 1.6) continue; var gx = groundH(qx + 2, qz) - qy, gz = groundH(qx, qz + 2) - qy, slp = Math.hypot(gx, gz) / 2, kind = r(), sz = 0.7 + r() * r() * 2.4, v3 = (r() * 3) | 0; near(qx, qz);
      if (kind < (frost ? 0.72 : jungle ? 0.8 : 0.36) && slp < (jungle ? 0.9 : 0.6)){ var ts = frost ? 1.5 + r() * 2.1 : jungle ? (v3 === 2 ? 1.5 + r() : 0.9 + r() * 1.2) : 1.3 + r() * 0.9; D[v3].push({x: qx, y: qy - 0.25, z: qz, sx: ts, sy: ts * (0.9 + r() * 0.3), sz: ts, ry: r() * TAU, rz: (r() - 0.5) * 0.1, c: new T.Color().setHSL(0, 0, 0.72 + r() * 0.28)}); }
      else if (kind < 0.93){ A[v3].push({x: qx, y: qy + sz * 0.1, z: qz, sx: sz * (0.8 + r()), sy: sz * (0.7 + r() * 0.9), sz: sz * (0.8 + r()), ry: r() * TAU, rx: (r() - 0.5) * 0.4, c: new T.Color().setHSL(0, 0, 0.7 + r() * 0.3)}); }
      else if (jungle){ var rh = 4 + r() * 6; ruin.push({x: qx, y: qy + rh / 2 - 0.6, z: qz, sx: 1.7 + r(), sy: rh, sz: 1.7 + r(), ry: r() * TAU, rz: (r() - 0.5) * 0.16, c: new T.Color().setHSL(0, 0, 0.75 + r() * 0.25)}); }
      else for (k = 0; k < 5; k++) B.push({x: qx + (r() - 0.5) * 2.4, y: qy - 0.3, z: qz + (r() - 0.5) * 2.4, sx: 0.35 + r() * 0.5, sy: 1.4 + r() * 2.6, sz: 0.35 + r() * 0.5, ry: r() * TAU, rx: (r() - 0.5) * 0.7, rz: (r() - 0.5) * 0.7}); }
    var rockM = patch(new T.MeshStandardMaterial({color: L.rock, roughness: 0.92}), 'rock' + (frost ? 'f' : ''), {c: 'float rn = fb(vWp.xz * 0.9 + vWp.y * 1.3); diffuseColor.rgb *= 0.55 + 0.85 * rn;' + (frost ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.93, 1.0), smoothstep(0.35, 0.7, normalize(vWn).y + (rn - 0.5) * 0.5));' : 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.21, 0.06), 0.6 * smoothstep(0.6, 0.95, normalize(vWn).y + (rn - 0.5) * 0.5));') + '\n'});
    A.forEach(function(l, n){ inst(rockGeo(n * 3.7 + 1), rockM, l, q > 0); });
    var foli = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.82, side: frost ? T.FrontSide : T.DoubleSide});
    if (jungle){ foli = patch(foli, 'leaf', {c: 'float ln_ = fb(vWp.xz * 1.5 + vWp.y * 1.1); diffuseColor.rgb *= 0.5 + 0.95 * ln_; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.3, 1.22, 0.55), smoothstep(0.55, 0.8, ns(vWp.xz * 3.6 + vWp.y * 2.8)));\n'});
      /* vines over the road, hung between big trees */
      var vn = [], lf = []; for (i = 22; i < N - 12; i += 27){ var sp6 = span(i, 6.6, 10.5, 3.0 + r() * 1.5, 8); vn.push(tube(sp6, 0.1, 12, 5)); for (k = 1; k < 8; k++) if (r() < 0.75) lf.push({x: sp6[k][0], y: sp6[k][1] - 0.5, z: sp6[k][2], sx: 0.6 + r() * 0.6, sy: 0.6 + r() * 0.9, sz: 0.6 + r() * 0.6, ry: r() * 6}); [-1, 1].forEach(function(s){ var e = edgeP(i, s, 7.4, 0), gy2 = groundH(e.x, e.z); if (e.y - gy2 < 5) D[(i / 27 | 0) % 2].push({x: e.x, y: Math.min(e.y, gy2) - 0.4, z: e.z, sx: 1.35, sy: 1.3, sz: 1.35, ry: r() * TAU, c: new T.Color(0.9, 0.9, 0.9)}); }); }
      if (vn.length) add(merge(vn), new T.MeshStandardMaterial({color: 0x2c4416, roughness: 0.9}), true); inst(tint(new T.IcosahedronGeometry(0.6, 1), 0x1c4212, 0x6a9c2c), foli, lf, false);
      inst(blob(1, 1, 1, 5), patch(new T.MeshStandardMaterial({color: 0x8a8872, roughness: 0.95}), 'ruin', {c: RUIN_C}), ruin, true); }
    D.forEach(function(l, n){ inst(frost ? pineGeo(n + 1) : jungle && n < 2 ? jungleGeo(n + 1) : palmGeo(n + 1), foli, l, true); });
    var cg = new T.CylinderGeometry(0.55, 0.75, 1, 6); cg.translate(0, 0.5, 0); var ct = new T.ConeGeometry(0.55, 0.45, 6); ct.translate(0, 1.22, 0); var cryst = T.toCreasedNormals(merge([cg, ct]), 0.2);
    inst(cryst, new T.MeshPhysicalMaterial({color: frost ? 0x7fd0f2 : 0x2a1612, roughness: 0.08, metalness: frost ? 0 : 0.3, clearcoat: 1, clearcoatRoughness: 0.05, emissive: frost ? 0x1f7fc0 : 0xff4a10, emissiveIntensity: frost ? 0.35 : 0.9}), B, true);
    if ((cinder || jungle) && q > 0){ for (j = 0; j < (jungle ? [0, 8000, 15000] : [0, 5200, 11000])[q]; j++){ var r3 = (r() * N) | 0, d3 = (r() < 0.5 ? -1 : 1) * (E + 1.2 + r() * r() * 30), sx3 = tr.px[r3] + tr.rx[r3] * d3, sz3 = tr.pz[r3] + tr.rz[r3] * d3; if (fbm(sx3 * 0.05, sz3 * 0.05) < (jungle ? 0.3 : 0.42)) continue; near(sx3, sz3); if (near.d < E + 1) continue; var s3 = d3 > 0 ? 1 : -1, e3 = tr.py[r3] + s3 * E * tr.bank[r3], o3 = outH[s3][r3], ad = Math.abs(d3), y3 = ad < E + 9 ? lerp(e3 - 0.15, o3 - 0.7, smooth01((ad - E - 0.55) / 8.6)) : groundH(sx3, sz3); if (e3 - o3 > 7 && ad < E + 9 || y3 < liqY + 3) continue; tuft.push({x: sx3, y: y3 - 0.05, z: sz3, sx: (1 + r() * 0.9) * (jungle ? 2.3 : 1), sy: (0.8 + r() * 0.9) * (jungle ? 1.9 : 1), sz: (1 + r() * 0.9) * (jungle ? 2.3 : 1), ry: r() * TAU}); }
      inst(tuftGeo(), patch(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.9, side: T.DoubleSide}), 'tuft', {u: {time: uTime}, vp: 'uniform float time;\n', v: 'transformed.x += sin(time * 2.2 + instanceMatrix[3].x * 0.4 + instanceMatrix[3].z * 0.3) * 0.12 * position.y;\n'}), tuft, false); }
    /* balloons */
    W.balloons = []; for (j = 0; j < 5; j++){ var bA = j / 5 * TAU + 0.6, bR = Math.max(x1 - x0, z1 - z0) * (0.2 + 0.4 * r()), pts = []; for (k = 0; k <= 18; k++){ var tt = k / 18; pts.push(new T.Vector2(tt < 0.72 ? Math.sin(tt / 0.72 * Math.PI * 0.62) * 9 : lerp(Math.sin(Math.PI * 0.62) * 9, 1.6, Math.pow((tt - 0.72) / 0.28, 0.9)), 11 - tt * 23)); } var bg = new T.LatheGeometry(pts.reverse(), 32), c1 = cols[j], c3 = new T.Color(0xf7f3ea); tint(bg, 0, 0, function(){ return 0; }); var ca = bg.attributes.color, bp = bg.attributes.position; for (k = 0; k < bp.count; k++){ var c4 = Math.floor((Math.atan2(bp.getZ(k), bp.getX(k)) / TAU + 1) * 16 + 0.01) % 2 ? c1 : c3; ca.setXYZ(k, c4.r, c4.g, c4.b); } var bl = new T.Mesh(bg, new T.MeshStandardMaterial({vertexColors: true, roughness: 0.6, side: T.DoubleSide})); var bk2 = new T.Mesh(blob(2.2, 1.8, 2.2, 6), new T.MeshStandardMaterial({color: 0x6a4526, roughness: 0.9})); bk2.position.y = -16; bl.add(bk2); bl.position.set((x0 + x1) / 2 + Math.cos(bA) * bR, tr.py[0] + 60 + r() * 50, (z0 + z1) / 2 + Math.sin(bA) * bR); bl.userData.y = bl.position.y; G.add(bl); W.balloons.push(bl); }
    if (cinder){ /* the mountain itself, streaming lava, with a smoke column */
      var vg = new T.CylinderGeometry(70, 560, 420, 96, 40, true), vp = vg.attributes.position; for (k = 0; k < vp.count; k++){ var vy = vp.getY(k) / 420 + 0.5, va = Math.atan2(vp.getZ(k), vp.getX(k)), vr = lerp(560, 62, Math.pow(vy, 0.55)) * (1 + 0.16 * (ridge(Math.cos(va) * 2.2 + 5, Math.sin(va) * 2.2 + vy * 0.7) - 0.5)); vp.setXYZ(k, Math.cos(va) * vr, vy * 420 + (vy > 0.97 ? ridge(va * 2, 1) * 26 : 0), Math.sin(va) * vr); } vg.computeVertexNormals();
      var vA = Math.atan2(L.dir[2], L.dir[0]) + 1.15, vD2 = Math.max(gw, gd) * 0.5 + 520, vx = mx + Math.cos(vA) * vD2, vz = mz + Math.sin(vA) * vD2; var vol = new T.Mesh(vg, patch(new T.MeshStandardMaterial({color: 0x4a3834, roughness: 0.95}), 'vol', {u: {time: uTime, uC: {value: new T.Vector3(vx, liqY - 10, vz)}}, fp: 'uniform float time; uniform vec3 uC;\n', c: 'vec3 vq = vWp - uC; float va = atan(vq.z, vq.x), vh = vq.y / 420.0; float vn = fb(vec2(va * 9.0, vh * 7.0)); diffuseColor.rgb *= 0.5 + vn;\n', e: 'float str = abs(fract(va * 1.9 + 0.12 * sin(vh * 9.0) + (fb(vec2(va * 3.0, vh * 5.0)) - 0.5) * 0.5) - 0.5); float w_ = 0.012 + 0.05 * vh * vh; float lv = 1.0 - smoothstep(w_, w_ * 2.2, str); lv *= smoothstep(0.12, 0.5, vh); totalEmissiveRadiance += vec3(1.0, 0.2, 0.03) * lv * (1.6 + 1.4 * sin(vh * 60.0 + time * 1.5) * 0.4) + vec3(1.0, 0.3, 0.05) * 3.0 * smoothstep(0.965, 1.0, vh);\n'})); vol.position.set(vx, liqY - 10, vz); G.add(vol);
      W.smoke = []; for (k = 0; k < 16; k++){ var sp = new T.Sprite(new T.SpriteMaterial({map: TEX.puff, color: new T.Color(0x6a4a52).lerp(new T.Color(0xe0a080), k / 22), transparent: true, opacity: 0.8, depthWrite: false, fog: false})); sp.userData = {t: k / 16, x: vx, y: liqY + 400, z: vz}; G.add(sp); W.smoke.push(sp); } } }

  /* pickups */
  var RB = T.RoundedBoxGeometry, qT = canvasTex(128, 128, function(g){ g.clearRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.font = '900 104px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 70); });
  var boxGeo = new RB(1.8, 1.8, 1.8, 4, 0.28), boxMat = patch(new T.MeshPhysicalMaterial({color: 0xffffff, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.42, depthWrite: false}), 'ibox', {u: {time: uTime}, fp: 'uniform float time;\n', c: 'vec3 ir = 0.55 + 0.45 * cos(6.283 * (vWp.y * 0.28 + vWp.x * 0.12 + time * 0.25 + vec3(0.0, 0.33, 0.67))); diffuseColor.rgb = ir;\n', e: 'float fre = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0); totalEmissiveRadiance += ir * (0.12 + 1.5 * fre); diffuseColor.a = 0.25 + 0.65 * fre;\n'}), qGeo = new T.PlaneGeometry(1.25, 1.25), qMat = new T.MeshBasicMaterial({map: qT, transparent: true, side: T.DoubleSide, color: new T.Color(1.6, 1.6, 1.6), depthWrite: false});
  var coinGeo = merge([at(new T.CylinderGeometry(0.72, 0.72, 0.13, 28), 0, 0, 0, Math.PI / 2), at(new T.TorusGeometry(0.7, 0.085, 8, 28), 0, 0, 0), at(blob(0.62, 0.62, 0.2, 1.1, null, 8, 6), 0, 0, 0)]), coinMat = new T.MeshStandardMaterial({color: 0xffc03a, metalness: 1, roughness: 0.2, emissive: 0xff9a10, emissiveIntensity: 0.25}), o3 = {x: 0, y: 0, z: 0};
  Object.assign(W, {tr: tr, th: th, L: L, G: G, sun: sun, sunDir: sunDir, sky: sky, SR: SR, sm: sm, head: headL, boxes: [], coins: [], gloves: [], sponges: [], rings: [], karts: [], liqY: liqY});
  W.mkBoxes = function(S2){ S2.boxes.forEach(function(b){ tr.point(b.s, b.d, o3); var g = new T.Group(), m = new T.Mesh(boxGeo, boxMat), q2 = new T.Mesh(qGeo, qMat); m.castShadow = true; g.add(m); g.add(q2); g.userData = {m: m, q: q2}; g.position.set(o3.x, o3.y + 1.75, o3.z); G.add(g); W.boxes.push(g); });
    S2.coins.forEach(function(c){ tr.point(c.s, c.d, o3); var m = new T.Mesh(coinGeo, coinMat); m.castShadow = true; m.position.set(o3.x, o3.y + 1.15, o3.z); G.add(m); W.coins.push(m); }); };
  W.gloveGeo = merge([blob(1.35, 1.25, 1.5, 3, function(v){ v.y *= 1 - 0.18 * Math.max(0, v.z); }), at(blob(0.5, 0.5, 1.0, 2.6), 0.62, 0.1, -0.05, 0, 0.35), at(blob(1.0, 1.0, 0.75, 5), 0, 0, -0.95)]); W.gloveMat = new T.MeshPhysicalMaterial({color: 0xd8141e, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15, emissive: 0xff1020, emissiveIntensity: 0.25});
  W.spongeGeo = blob(1.7, 0.85, 1.15, 6, function(v){ var k3 = 1 - 0.05 * vnoise(v.x * 5 + 9, v.z * 5 + v.y * 4 + 9); v.multiplyScalar(k3); }); W.spongeMat = patch(new T.MeshStandardMaterial({color: 0xffd23a, roughness: 0.9}), 'spg', {vp: 'varying vec3 vLp;\n', v: 'vLp = position;\n', fp: 'varying vec3 vLp;\n', c: 'float ho = min(min(ns(vLp.xy * 7.0), ns(vLp.zy * 7.0 + 3.0)), ns(vLp.xz * 7.0 + 8.0)); diffuseColor.rgb *= mix(0.42, 1.0, smoothstep(0.12, 0.24, ho));\n'});
  W.ringGeo = new T.TorusGeometry(1, 0.05, 8, 64); W.ringMat = new T.MeshBasicMaterial({color: new T.Color(0xffe08a).multiplyScalar(2.4), transparent: true, blending: T.AdditiveBlending, depthWrite: false});
  if (post){ var pu = post.u; pu.bloom.value = L.bloom; pu.expo.value = L.exp; pu.sat.value = L.sat; pu.rayC.value.set(L.sunC); }
  return W;
}
/* ---------- karts ---------- */
var KG = null;
function kartGeo(){
  if (KG) return KG; var V = function(f){ return f; }, sm = smooth01, p = {paint: [], trim: [], dark: [], metal: [], glow: [], lamp: []}, dr = {suit: [], skin: [], glove: [], helmet: [], visor: [], stripe: []};
  /* bodywork */
  p.paint.push(at(blob(1.3, 0.62, 2.5, 5, V(function(v){ var t = sm((v.z + 0.1) / 1.1); v.x *= 1 - 0.28 * t; v.y = v.y > 0 ? v.y * (1 - 0.35 * t) : v.y; })), 0, 0.56, 0.25));
  p.paint.push(at(blob(1.02, 0.46, 1.5, 4, V(function(v){ var t = sm((v.z + 1) / 2); v.x *= 1 - 0.4 * t; v.y = v.y * (1 - 0.45 * t) - 0.42 * t; })), 0, 0.6, 1.62));
  p.paint.push(at(blob(2.16, 0.1, 0.52, 8, V(function(v){ v.z += -0.5 * Math.abs(v.x) * Math.abs(v.x); v.y += 1.2 * v.x * v.x; })), 0, 0.24, 2.28));
  [-1, 1].forEach(function(s){
    p.paint.push(at(blob(0.1, 0.36, 0.66, 6), s * 1.08, 0.4, 2.02)); /* front end plates */
    p.trim.push(at(blob(0.6, 0.5, 1.62, 4, V(function(v){ var f = sm((v.z + 1) / 2); v.x = v.x * (1 - 0.25 * f) - s * 0.1 * f; v.y *= 1 - 0.3 * Math.abs(v.z) * Math.abs(v.z); })), s * 0.86, 0.5, 0.02));
    p.dark.push(at(blob(0.4, 0.3, 0.1, 5), s * 0.84, 0.54, 0.8)); /* intakes */
    p.paint.push(at(blob(0.52, 0.12, 0.98, 4, V(function(v){ v.y -= 1.5 * v.z * v.z; })), s * 1.02, 0.98, 1.2)); /* mudguards */
    p.dark.push(limb([s * 0.62, 0.6, 1.2], [s * 1.0, 0.93, 1.2], 0.035));
    p.metal.push(limb([s * 0.4, 0.42, 1.38], [s * 0.98, 0.44, 1.26], 0.04)); p.metal.push(limb([s * 0.4, 0.42, 1.0], [s * 0.98, 0.44, 1.12], 0.04));
    p.metal.push(tube([[s * 0.3, 0.78, -1.05], [s * 0.52, 0.82, -1.42], [s * 0.5, 0.95, -1.72], [s * 0.48, 1.06, -2.0]], 0.095, 18, 12)); p.dark.push(at(new T.CylinderGeometry(0.085, 0.085, 0.02, 12), s * 0.477, 1.075, -2.02, 1.12));
    p.dark.push(limb([s * 0.56, 0.86, -1.3], [s * 0.62, 1.5, -1.62], 0.045)); p.trim.push(at(blob(0.08, 0.5, 0.78, 6), s * 1.02, 1.55, -1.62));
    p.lamp.push(at(blob(0.24, 0.13, 0.1, 3), s * 0.34, 0.6, 2.05, -0.5)); p.glow.push(at(blob(0.34, 0.1, 0.08, 4), s * 0.72, 0.62, -1.42));
  });
  p.trim.push(at(blob(0.3, 0.05, 2.7, 6, V(function(v){ v.y -= 3.2 * sm((v.z - 0.1) / 0.9) * 1.6; })), 0, 0.84, 0.85));
  p.dark.push(at(blob(1.62, 0.16, 3.5, 8), 0, 0.28, 0.1)); p.dark.push(at(blob(0.86, 0.9, 0.24, 4, V(function(v){ v.z += 0.55 * v.x * v.x; v.x *= 1 - 0.2 * Math.max(0, v.y); })), 0, 1.06, -0.68, -0.16));
  p.dark.push(at(blob(1.02, 0.56, 0.86, 5), 0, 0.78, -1.18)); for (var k = 0; k < 6; k++) p.metal.push(at(blob(0.72, 0.03, 0.62, 8), 0, 0.98 + k * 0.05, -1.16)); p.metal.push(at(new T.CylinderGeometry(0.17, 0.2, 0.2, 18), 0, 1.33, -1.14)); p.trim.push(at(new T.CylinderGeometry(0.19, 0.19, 0.05, 18), 0, 1.45, -1.14));
  p.paint.push(at(blob(2.05, 0.09, 0.62, 7, V(function(v){ v.y += 1.6 * v.z * v.z - 0.8; })), 0, 1.7, -1.64, -0.16));
  p.metal.push(limb([-1.0, 0.45, -1.1], [1.0, 0.45, -1.1], 0.06)); p.metal.push(tube([[-0.86, 0.36, -1.3], [-0.84, 0.38, -1.75], [0, 0.4, -1.86], [0.84, 0.38, -1.75], [0.86, 0.36, -1.3]], 0.055, 28)); p.metal.push(tube([[-0.8, 0.22, 2.1], [-0.6, 0.3, 2.52], [0, 0.32, 2.62], [0.6, 0.3, 2.52], [0.8, 0.22, 2.1]], 0.05, 28));
  p.dark.push(limb([0, 0.7, 0.75], [0, 1.0, 0.42], 0.035)); p.dark.push(at(new T.TorusGeometry(0.25, 0.04, 8, 24), 0, 1.04, 0.38, -0.55));
  /* driver */
  dr.suit.push(at(blob(0.68, 0.8, 0.5, 2.8, V(function(v){ v.x *= 1 + 0.16 * v.y; })), 0, 1.08, -0.32)); [-1, 1].forEach(function(s){ dr.suit.push(limb([s * 0.34, 1.36, -0.3], [s * 0.46, 1.12, 0.0], 0.115)); dr.suit.push(limb([s * 0.46, 1.12, 0.0], [s * 0.27, 1.08, 0.26], 0.1)); dr.suit.push(limb([s * 0.2, 0.86, -0.1], [s * 0.26, 0.86, 0.6], 0.14)); dr.glove.push(at(blob(0.3, 0.29, 0.34, 2.8), s * 0.26, 1.09, 0.36)); dr.glove.push(at(blob(0.24, 0.24, 0.14, 4), s * 0.28, 1.09, 0.18)); });
  dr.helmet.push(blob(0.8, 0.78, 0.88, 2.25, V(function(v){ if (v.y < -0.4) v.multiplyScalar(0.97); }), 28, 20)); dr.helmet.push(at(blob(0.52, 0.26, 0.36, 3), 0, -0.2, 0.28));
  var vis = new T.SphereGeometry(0.435, 26, 12, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.36, Math.PI * 0.21); vis.scale(0.95, 0.93, 1.05); dr.visor.push(vis); dr.stripe.push(at(new T.TorusGeometry(0.4, 0.045, 6, 36, Math.PI * 1.15), 0, 0.0, 0, 0, Math.PI / 2, 0).rotateX(0.5)); dr.skin.push(at(new T.CylinderGeometry(0.13, 0.15, 0.2, 10), 0, -0.42, -0.02));
  KG = {body: {}, dr: {}, acc: accessories()}; for (var n in p) KG.body[n] = merge(p[n]); for (n in dr) KG.dr[n] = merge(dr[n]);
  /* wheels: rounded tyre with tread print, dished rim, spokes */
  function wheel(R, w){ var pr = [[R * 0.56, -w * 0.42], [R * 0.7, -w * 0.5], [R * 0.9, -w * 0.48], [R * 0.985, -w * 0.36], [R, -w * 0.18], [R, w * 0.18], [R * 0.985, w * 0.36], [R * 0.9, w * 0.48], [R * 0.7, w * 0.5], [R * 0.56, w * 0.42]], t = new T.LatheGeometry(pr.map(function(q){ return new T.Vector2(q[0], q[1]); }), 36); t.rotateZ(Math.PI / 2); var rm = [at(new T.CylinderGeometry(R * 0.58, R * 0.58, w * 0.8, 28, 1, true), 0, 0, 0, 0, 0, Math.PI / 2), at(new T.TorusGeometry(R * 0.57, 0.022, 8, 32), w * 0.42, 0, 0, 0, Math.PI / 2), at(new T.TorusGeometry(R * 0.57, 0.022, 8, 32), -w * 0.42, 0, 0, 0, Math.PI / 2), at(new T.CylinderGeometry(R * 0.17, R * 0.17, w * 0.92, 14), 0, 0, 0, 0, 0, Math.PI / 2)];
    for (var a = 0; a < 5; a++) [-1, 1].forEach(function(s){ var sp = blob(0.035, R * 0.5, 0.1, 5); sp.translate(s * w * 0.34, R * 0.34, 0); sp.rotateX(a / 5 * TAU); rm.push(sp); }); return {tyre: t, rim: merge(rm)}; }
  KG.wf = wheel(0.43, 0.4); KG.wr = wheel(0.5, 0.54); KG.disc = at(new T.PlaneGeometry(3.6, 5.2), 0, 0, 0.1, -Math.PI / 2);
  var fl = new T.ConeGeometry(0.17, 1.5, 12, 1, true); fl.rotateX(-Math.PI / 2); fl.translate(0, 0, -0.75); KG.flame = fl; KG.bubble = new T.SphereGeometry(2.15, 32, 20);
  return KG;
}
function accessories(){ /* one silhouette per driver, sitting on the helmet */
  var a = []; a[0] = merge([at(blob(0.07, 0.3, 0.8, 3, function(v){ v.y -= 0.8 * v.z * v.z; }), 0, 0.47, -0.04)]);
  a[1] = merge([-1, 1].map(function(s){ return tube([[s * 0.3, 0.2, 0], [s * 0.56, 0.26, 0.02], [s * 0.64, 0.56, 0.1]], 0.07, 12); }));
  var fl = []; for (var k = 0; k < 5; k++) fl.push(at(new T.ConeGeometry(0.1, 0.42 - Math.abs(k - 1.5) * 0.06, 8), 0, 0.5 - k * 0.075, 0.12 - k * 0.15, -0.35 - k * 0.24)); a[2] = merge(fl);
  a[3] = merge([-1, 1].reduce(function(l, s){ l.push(tube([[s * 0.12, 0.32, 0.12], [s * 0.2, 0.58, 0.14], [s * 0.32, 0.66, 0.24]], 0.025, 10)); l.push(at(new T.SphereGeometry(0.075, 10, 8), s * 0.32, 0.67, 0.25)); return l; }, []).concat([0, 1, 2, 3, 4].map(function(n){ var an = n / 5 * TAU; return at(new T.ConeGeometry(0.06, 0.17, 6), Math.cos(an) * 0.2, 0.42, Math.sin(an) * 0.2 - 0.05); })));
  a[4] = merge([at(blob(0.86, 0.1, 0.6, 3), 0, 0.17, 0.42), at(blob(0.2, 0.12, 0.2, 2), 0, 0.41, 0)]);
  a[5] = merge([limb([0, 0.34, -0.1], [0, 0.74, -0.16], 0.025), at(new T.SphereGeometry(0.09, 12, 8), 0, 0.8, -0.165), at(new T.CylinderGeometry(0.17, 0.17, 0.09, 18), 0.4, 0, 0, 0, 0, Math.PI / 2), at(new T.CylinderGeometry(0.17, 0.17, 0.09, 18), -0.4, 0, 0, 0, 0, Math.PI / 2)]);
  a[6] = merge([0, 1, 2, 3, 4, 5, 6].map(function(n){ var an = -0.9 + n * 0.3; return at(new T.ConeGeometry(0.06, 0.18, 6), Math.sin(an) * 0.4, Math.cos(an) * 0.41, -0.02, 0, 0, -an); }));
  a[7] = merge([-1, 1].map(function(s){ return at(new T.ConeGeometry(0.14, 0.3, 4), s * 0.24, 0.42, 0, 0, Math.PI / 4, -s * 0.28); })); return a; }
function numTex(n, D){ return canvasTex(256, 64, function(g, w, h){ g.fillStyle = hex(D.trim); g.fillRect(0, 0, w, h); g.fillStyle = (D.trim & 0xff) + (D.trim >> 8 & 0xff) + (D.trim >> 16) > 400 ? '#141418' : '#ffffff'; g.font = 'italic 900 50px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String([7, 88, 13, 1, 42, 64, 99, 21][n]), w / 2, h / 2 + 3); }); }
function makeKart(D, id){
  var K = kartGeo(), root3 = new T.Group(), body = new T.Group(), drv = new T.Group(), head = new T.Group(); root3.add(body); root3.rotation.order = 'YXZ'; var L = W.L, fi = L.lamp ? 0.1 : 0.0;
  var M = { paint: new T.MeshPhysicalMaterial({color: D.color, roughness: 0.34, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06, emissive: D.color, emissiveIntensity: fi}), trim: new T.MeshPhysicalMaterial({color: D.trim, roughness: 0.4, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.12, emissive: D.trim, emissiveIntensity: fi * 0.6}), dark: new T.MeshStandardMaterial({color: 0x1c1c21, roughness: 0.52, metalness: 0.35}), metal: new T.MeshStandardMaterial({color: 0xdfe3ea, roughness: 0.17, metalness: 1}),
    glow: new T.MeshBasicMaterial({color: new T.Color(0.7, 0.02, 0.01)}), lamp: new T.MeshBasicMaterial({color: L.lamp ? new T.Color(4, 3.6, 2.8) : new T.Color(1.5, 1.45, 1.3)}), suit: new T.MeshStandardMaterial({color: new T.Color(D.color).lerp(new T.Color(0xffffff), 0.12), roughness: 0.75}), skin: new T.MeshStandardMaterial({color: 0x2a2a30, roughness: 0.8}), glove: new T.MeshPhysicalMaterial({color: 0xc8141e, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.2}), visor: new T.MeshPhysicalMaterial({color: 0x0b1016, roughness: 0.03, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.02}), tyre: new T.MeshStandardMaterial({map: TEX.tread, roughness: 0.86, color: 0xdddddd}) };
  M.helmet = M.paint; M.stripe = M.trim; function mesh(g, m, par, cast){ var x = new T.Mesh(g, m); x.castShadow = cast !== false; x.receiveShadow = true; par.add(x); return x; }
  var n; for (n in K.body) mesh(K.body[n], M[n], body, n !== 'lamp' && n !== 'glow'); body.add(drv); ['suit', 'glove'].forEach(function(a){ mesh(K.dr[a], M[a], drv); }); head.position.set(0, 1.78, -0.28); drv.add(head); ['skin', 'helmet', 'visor', 'stripe'].forEach(function(a){ mesh(K.dr[a], M[a], head); }); mesh(K.acc[id], id === 5 || id === 6 ? M.metal : M.trim, head);
  var nt = new T.MeshStandardMaterial({map: numTex(id, D), roughness: 0.4}); var np = mesh(new T.PlaneGeometry(1.2, 0.3), nt, body, false); np.position.set(0, 1.45, -1.98); np.rotation.y = Math.PI; np.rotation.x = 0.12; var nb = mesh(new T.PlaneGeometry(1.24, 0.34), M.dark, body, false); nb.position.set(0, 1.45, -1.965); nb.rotation.y = Math.PI; M.dark.side = T.DoubleSide;
  var fm = new T.MeshBasicMaterial({color: new T.Color(0.45, 1.1, 2.4), transparent: true, opacity: 0.65, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide}), f1 = mesh(K.flame, fm, body, false), f2 = mesh(K.flame, fm, body, false); f1.position.set(0.48, 1.08, -2.02); f2.position.set(-0.48, 1.08, -2.02); f1.rotation.x = f2.rotation.x = 0.35; f1.visible = f2.visible = false;
  var wheels = [], piv = []; [[1, 1.2], [-1, 1.2], [1, -1.1], [-1, -1.1]].forEach(function(p, k){ var fr = k < 2, w = fr ? K.wf : K.wr, pv = new T.Group(), sp = new T.Group(); pv.position.set(p[0] * (fr ? 1.04 : 1.02), fr ? 0.43 : 0.5, p[1]); root3.add(pv); pv.add(sp); mesh(w.tyre, M.tyre, sp); mesh(w.rim, fr ? M.trim : M.metal, sp, false); wheels.push(sp); piv.push(pv); });
  var sh = new T.Mesh(K.disc, new T.MeshBasicMaterial({map: TEX.blob, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); sh.renderOrder = 1; W.G.add(sh); sh.rotation.order = 'YXZ';
  var shield = new T.Mesh(K.bubble, new T.ShaderMaterial({transparent: true, blending: T.AdditiveBlending, depthWrite: false, uniforms: {time: uTime, a: {value: 1}}, vertexShader: 'varying vec3 n_, v_, p_; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); n_ = normalMatrix * normal; v_ = -mv.xyz; p_ = position; gl_Position = projectionMatrix * mv; }', fragmentShader: 'uniform float time, a; varying vec3 n_, v_, p_; void main(){ float f = pow(1.0 - abs(dot(normalize(n_), normalize(v_))), 2.6); float b = pow(0.5 + 0.5 * sin(p_.y * 7.0 - time * 6.0), 10.0) * 0.18; gl_FragColor = vec4(vec3(0.25, 0.85, 1.6) * (f * 0.8 + b * 0.6 + 0.012) * a, 1.0); }'})); shield.position.y = 0.95; shield.visible = false; root3.add(shield);
  return {root: root3, body: body, drv: drv, head: head, wheels: wheels, piv: piv, f1: f1, f2: f2, fm: fm, glow: M.glow, shield: shield, sh: sh, pitch: 0, roll: 0, lean: 0, leanV: 0, dive: 0, diveV: 0, spin: 0, heave: 0, heaveV: 0, vis: 0, marks: [null, null], tm: 0};
}
/* ---------- particles ---------- */
function Particles(n, additive){
  var g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), sz = new Float32Array(n), self = this;
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('col', new T.BufferAttribute(col, 4)); g.setAttribute('psize', new T.BufferAttribute(sz, 1));
  var m = new T.ShaderMaterial({transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, uniforms: {sc: {value: 300}, tx: {value: TEX.puff}},
    vertexShader: 'attribute float psize; attribute vec4 col; varying vec4 vC; varying float vR; uniform float sc; void main(){ vC = col; vR = position.x * 3.0 + position.z; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = psize > 0.0 ? min(psize * sc / max(0.6, -mv.z), 420.0) : 0.0; vC.a *= smoothstep(0.7, 3.5, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: additive ? 'varying vec4 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(1.0 - d, 0.0), 1.6); gl_FragColor = vec4(vC.rgb * (0.6 + 1.8 * a), a * vC.a); }' : 'uniform sampler2D tx; varying vec4 vC; varying float vR; void main(){ vec2 p = gl_PointCoord - 0.5; float s = sin(vC.a * 1.5 + floor(vR)), c = cos(vC.a * 1.5 + floor(vR)); float a = texture2D(tx, mat2(c, s, -s, c) * p * 0.95 + 0.5).a * (1.0 - smoothstep(0.36, 0.5, length(p))); gl_FragColor = vec4(vC.rgb * (0.82 + 0.3 * (0.5 - p.y)), a * vC.a); }'});
  this.pts = new T.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = additive ? 6 : 5; this.n = n; this.cur = 0; this.mat = m;
  var vel = new Float32Array(n * 3), life = new Float32Array(n), max = new Float32Array(n), s0 = new Float32Array(n), base = new Float32Array(n * 3), grav = new Float32Array(n), al = new Float32Array(n);
  this.emit = function(x, y, z, vx, vy, vz, r, gg, b, size, lf, gr, alpha){ var i = self.cur; self.cur = (i + 1) % n; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; base[i * 3] = r; base[i * 3 + 1] = gg; base[i * 3 + 2] = b; s0[i] = size; life[i] = max[i] = lf; grav[i] = gr || 0; al[i] = alpha === undefined ? (additive ? 1 : 0.3) : alpha; };
  this.update = function(dt){ var dr = Math.exp(-(additive ? 0.5 : 1.6) * dt); for (var i = 0; i < n; i++){ if (life[i] <= 0){ if (sz[i] !== 0) sz[i] = 0; continue; } life[i] -= dt; var f = Math.max(0, life[i] / max[i]), a = i * 3; vel[a + 1] -= grav[i] * dt; vel[a] *= dr; vel[a + 2] *= dr; pos[a] += vel[a] * dt; pos[a + 1] += vel[a + 1] * dt; pos[a + 2] += vel[a + 2] * dt;
      col[i * 4] = base[a]; col[i * 4 + 1] = base[a + 1]; col[i * 4 + 2] = base[a + 2]; if (additive){ col[i * 4 + 3] = f * al[i]; sz[i] = s0[i] * (0.35 + 0.65 * f); } else { col[i * 4 + 3] = al[i] * f * Math.min(1, (1 - f) * 8 + 0.15); sz[i] = s0[i] * (2.3 - 1.7 * f); } }
    g.attributes.position.needsUpdate = true; g.attributes.col.needsUpdate = true; g.attributes.psize.needsUpdate = true; };
  this.clear = function(){ life.fill(0); };
}
/* tyre marks that stay on the road */
function Skids(n){ var pos = new Float32Array(n * 12), al = new Float32Array(n * 4), ix = [], i, g = new T.BufferGeometry(), cur = 0; for (i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('al', new T.BufferAttribute(al, 1)); g.setIndex(ix);
  var m = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute float al; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vA = al * (1.0 - smoothstep(60.0, 170.0, -mv.z)); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(0.008, 0.008, 0.01, vA); }'});
  this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; var pa = g.attributes.position, aa = g.attributes.al;
  this.add = function(a, b, s0, s1){ var o = cur * 12, v = [a[0], a[1], b[0], b[1]]; for (var k = 0; k < 4; k++){ pos[o + k * 3] = v[k][0]; pos[o + k * 3 + 1] = v[k][1]; pos[o + k * 3 + 2] = v[k][2]; al[cur * 4 + k] = k < 2 ? s0 : s1; } pa.addUpdateRange(o, 12); aa.addUpdateRange(cur * 4, 4); pa.needsUpdate = aa.needsUpdate = true; cur = (cur + 1) % n; };
  this.clear = function(){ al.fill(0); pa.clearUpdateRanges(); aa.clearUpdateRanges(); aa.needsUpdate = true; };
}
/* ---------- sound ---------- */
var AC = null, master, musG, sfxG, eng = null, noiseBuf, mus = {on: false, next: 0, step: 0, fast: false};
function audioInit(){
  if (AC){ if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e){ AC = null; return; }
  var comp = AC.createDynamicsCompressor(); comp.connect(AC.destination); master = AC.createGain(); master.gain.value = 0.8; master.connect(comp);
  musG = AC.createGain(); musG.gain.value = store.music ? 0.42 : 0; musG.connect(master); sfxG = AC.createGain(); sfxG.gain.value = store.sfx ? 1 : 0; sfxG.connect(master);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  eng = {}; eng.o1 = AC.createOscillator(); eng.o1.type = 'sawtooth'; eng.o2 = AC.createOscillator(); eng.o2.type = 'square'; eng.lp = AC.createBiquadFilter(); eng.lp.type = 'lowpass'; eng.lp.frequency.value = 500; eng.g = AC.createGain(); eng.g.gain.value = 0;
  eng.o1.connect(eng.lp); var g2 = AC.createGain(); g2.gain.value = 0.5; eng.o2.connect(g2); g2.connect(eng.lp); eng.lp.connect(eng.g); eng.g.connect(sfxG); eng.o1.start(); eng.o2.start();
  function loopNoise(type, f, q){ var s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; var fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; var g = AC.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(sfxG); s.start(); return {g: g, f: fl}; }
  eng.skid = loopNoise('bandpass', 2100, 3); eng.wind = loopNoise('lowpass', 500, 0.5); eng.roar = loopNoise('bandpass', 260, 1.2); eng.rpm = 0;
}
function tone(f, dur, type, vol, f2, delay, dest){ if (!AC) return; var t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(dest || sfxG); o.start(t); o.stop(t + dur + 0.05); }
function burst(dur, f, vol, q, delay, f2, dest){ if (!AC) return; var t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q || 1;
  g.gain.setValueAtTime(vol || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(dest || sfxG); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
function bell(v, delay){ [880, 1318, 1760, 2637].forEach(function(f, n){ tone(f, 1.3 - n * 0.2, 'sine', (v || 0.25) / (n + 1), 0, delay); }); }
function mtof(m){ return 440 * Math.pow(2, (m - 69) / 12); }
function musicTick(){
  if (!AC || !mus.on) return; var th = W.th.music, bpm = th.bpm * (mus.fast ? 1.12 : 1), sl = 60 / bpm / 4;
  if (mus.next < AC.currentTime) mus.next = AC.currentTime + 0.05;
  while (mus.next < AC.currentTime + 0.14){ var st = mus.step % 16, bar = Math.floor(mus.step / 16), t = mus.next - AC.currentTime, rootN = th.root + th.prog[bar % 4], sc = th.scale;
    if (st % 4 === 0){ tone(120, 0.16, 'sine', 0.5, 40, t, musG); }
    if (st === 4 || st === 12){ burst(0.14, 1800, 0.28, 0.7, t, 0, musG); tone(190, 0.08, 'triangle', 0.15, 120, t, musG); }
    if (st % 2 === 0) burst(0.03, 8000, st % 4 === 2 ? 0.12 : 0.05, 2, t, 0, musG);
    if (st % 2 === 0){ tone(mtof(rootN - 12 + (st % 8 === 6 ? 12 : 0)), sl * 1.7, 'sawtooth', 0.16, 0, t, musG); }
    var ai = [0, 2, 4, 2, 3, 4, 2, 1][(mus.step + bar) % 8], an = rootN + 12 + sc[ai % sc.length] + (ai >= sc.length ? 12 : 0); tone(mtof(an), sl * 0.9, 'square', 0.035, 0, t, musG);
    var seed = (bar % 8) * 16 + st, hsh = Math.sin(seed * 91.7 + th.root) * 43758.5; hsh -= Math.floor(hsh);
    if (st % 2 === 0 && hsh > 0.42 && bar % 8 >= 2){ var li = Math.floor(hsh * 97) % (sc.length + 2), ln = rootN + 24 + sc[li % sc.length] + (li >= sc.length ? 12 : 0); tone(mtof(ln), sl * (hsh > 0.8 ? 3.6 : 1.8), 'triangle', 0.09, 0, t, musG); }
    mus.next += sl; mus.step++; }
}
function setVol(){ if (!AC) return; musG.gain.value = store.music ? 0.42 : 0; sfxG.gain.value = store.sfx ? 1 : 0; }

/* ---------- state ---------- */
var S = null, tr = null, mode = 'menu', paused = false, pA, pS, trackCache = {}, camYaw = 0, camPos = null, camLook = null, camY = 0, camD = 7, fov = 70, shake = 0, hurt = 0, blur = 0, marks = null, tShown = '', mapBg = null, mapT = null, lookBack = false, results = null, orbit = 0;
var keys = {}, touch = {}, padPrev = {};
var hud = {};
function toast(txt, cls){ var el = hud.toast; el.textContent = txt; el.className = 'fn-toast on ' + (cls || ''); clearTimeout(toast.t); toast.t = setTimeout(function(){ el.className = 'fn-toast'; }, 1300); }
function banner(txt, ms){ var el = hud.banner; el.textContent = txt; el.classList.add('on'); clearTimeout(banner.t); banner.t = setTimeout(function(){ el.classList.remove('on'); }, ms || 900); }
function fmt(t){ if (!t && t !== 0) return '—'; var m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); }
function nearCam(k){ var P = S.player; return Math.hypot(k.x - P.x, k.z - P.z) < 70; }

function fx(ev, k, a, b){
  var isP = k && k.isPlayer && !S.demo, near = k && nearCam(k), i, vol = isP ? 1 : 0.35, quiet = S.demo || !(isP || near);
  if (ev === 'count'){ if (S.demo) return; if (a > 0){ rumble(0.15, 0.1, 60); banner(String(a), 700); tone(440, 0.18, 'square', 0.2); } else { banner('Go!', 900); bell(0.3); bell(0.3, 0.22); mus.on = true; } W.lights.forEach(function(m, n){ if (a === 0) m.color.setRGB(0.3, 5, 0.9); else if (n <= 3 - a) m.color.setRGB(5, 0.25, 0.12); }); return; }
  if (!k) return;
  if (ev === 'boost' || ev === 'pad' || ev === 'draft' || ev === 'trickland' || ev === 'startboost'){ if (!quiet){ burst(0.5, 500, 0.3 * vol, 0.8, 0, 2400); tone(180, 0.4, 'sawtooth', 0.12 * vol, 520); } if (isP){ shake = Math.max(shake, 0.3); rumble(0.5, 0.3, 180); if (ev === 'draft') toast('Slipstream', 'c'); if (ev === 'trickland') toast('Trick boost', 'y'); if (ev === 'startboost') toast('Rocket start', 'y'); } }
  else if (ev === 'stall'){ if (isP) toast('Too early, engine stalled', 'r'); }
  else if (ev === 'tier'){ if (isP && a > 0){ tone(500 + a * 220, 0.12, 'square', 0.12, 900 + a * 300); } }
  else if (ev === 'hop'){ if (isP) tone(220, 0.08, 'triangle', 0.12, 330); }
  else if (ev === 'trick'){ if (isP){ tone(660, 0.08, 'square', 0.1); tone(990, 0.1, 'square', 0.1, 0, 0.07); } }
  else if (ev === 'land'){ if (!quiet) burst(0.18, 140, 0.4 * vol, 0.8); if (W.models[k.id]) W.models[k.id].heaveV = -Math.min(5.5, a * 7); if (isP){ shake = Math.max(shake, Math.min(0.6, a * 0.5)); rumble(0.6, 0.2, 120); } for (i = 0; i < 10; i++) pS.emit(k.x + (Math.random() - 0.5) * 2, k.y + 0.2, k.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 6, 1 + Math.random() * 2, (Math.random() - 0.5) * 6, DUST[0], DUST[1], DUST[2], 0.9, 0.7, 0, 0.35); }
  else if (ev === 'wall'){ if (!quiet){ burst(0.15, 300, 0.4 * vol, 1); tone(90, 0.12, 'square', 0.15 * vol, 50); } if (isP){ shake = Math.max(shake, 0.45); rumble(0.8, 0.4, 140); } for (i = 0; i < 14; i++) pA.emit(k.x, k.y + 0.6, k.z, (Math.random() - 0.5) * 14, Math.random() * 8, (Math.random() - 0.5) * 14, 5, 2.6, 0.8, 0.22, 0.45, 22); }
  else if (ev === 'bump'){ if (isP){ burst(0.1, 400, 0.3, 1); shake = Math.max(shake, 0.25); } }
  else if (ev === 'hit'){ if (!quiet){ tone(600, 0.5, 'sawtooth', 0.2 * vol, 80); burst(0.3, 900, 0.3 * vol, 0.6); } if (isP){ shake = 0.8; hurt = 1; rumble(1, 0.8, 300); toast(a === 'storm' ? 'Lights out' : a === 'sponge' ? 'Slipped' : (b ? b.name + ' got you' : 'Hit'), 'r'); } else if (b && b.isPlayer && !S.demo) toast('You got ' + k.name, 'y');
    for (i = 0; i < 22; i++) pA.emit(k.x, k.y + 1, k.z, (Math.random() - 0.5) * 18, Math.random() * 12, (Math.random() - 0.5) * 18, 4, 3, 0.8, 0.34, 0.6, 18); }
  else if (ev === 'shieldpop'){ if (!quiet) tone(1200, 0.25, 'sine', 0.2 * vol, 300); if (isP) toast('Blocked', 'c'); }
  else if (ev === 'roll'){ if (isP) for (i = 0; i < 9; i++) tone(700 + (i % 3) * 180, 0.05, 'square', 0.07, 0, i * 0.13); }
  else if (ev === 'box'){ if (!quiet) burst(0.2, 3000, 0.2 * vol, 2); for (i = 0; i < 16; i++) pA.emit(k.x, k.y + 1.5, k.z, (Math.random() - 0.5) * 12, Math.random() * 10, (Math.random() - 0.5) * 12, 1.6 + Math.random() * 2, 1.6 + Math.random() * 2, 1.6 + Math.random() * 2.4, 0.3, 0.6, 14); }
  else if (ev === 'item'){ if (isP){ tone(1046, 0.1, 'triangle', 0.2); tone(1568, 0.2, 'triangle', 0.2, 0, 0.09); } }
  else if (ev === 'coin'){ if (isP){ tone(1320, 0.07, 'square', 0.1); tone(1760, 0.14, 'square', 0.1, 0, 0.06); } }
  else if (ev === 'glove'){ if (!quiet) burst(0.35, 800, 0.35 * vol, 1.2, 0, 2600); }
  else if (ev === 'punch'){ if (!quiet){ burst(0.12, 200, 0.6 * vol, 0.7); tone(140, 0.15, 'sine', 0.4 * vol, 60); } }
  else if (ev === 'sponge'){ if (!quiet) tone(300, 0.12, 'sine', 0.15 * vol, 150); }
  else if (ev === 'splat'){ if (!quiet) burst(0.2, 700, 0.3 * vol, 0.5, 0, 200); }
  else if (ev === 'guard'){ if (!quiet) tone(500, 0.3, 'sine', 0.2 * vol, 1000); }
  else if (ev === 'bell'){ if (!S.demo && (isP || near)) bell(0.3 * (isP ? 1 : 0.6)); }
  else if (ev === 'storm'){ if (!S.demo){ burst(0.9, 120, 0.6, 0.4); burst(0.25, 3000, 0.3, 0.5); } }
  else if (ev === 'respawn'){ if (isP) tone(300, 0.3, 'sine', 0.15, 700); }
  else if (ev === 'lap'){ if (isP){ var last = k.laps[k.laps.length - 1]; if (a === LAPS){ banner('Final lap', 1300); mus.fast = true; bell(0.3); } else banner('Lap ' + a, 1000); tone(784, 0.1, 'square', 0.14); tone(1046, 0.2, 'square', 0.14, 0, 0.1); hud.split.textContent = 'Last lap ' + fmt(last); } }
  else if (ev === 'finish'){ if (isP) finishRace(); }
}

var DUST = [0.6, 0.6, 0.62];
function rumble(a, b, ms){ try { var g = navigator.getGamepads ? navigator.getGamepads() : []; for (var i = 0; i < g.length; i++) if (g[i] && g[i].connected && g[i].vibrationActuator){ g[i].vibrationActuator.playEffect('dual-rumble', {duration: ms, strongMagnitude: a, weakMagnitude: b}).catch(function(){}); break; } } catch (e){} }
/* ---------- world + race management ---------- */
function loadTrack(n){
  n = clamp(n | 0, 0, TRACKS.length - 1); var def = TRACKS[n];
  tr = trackCache[def.id] || (trackCache[def.id] = buildTrack(def));
  buildWorld(tr); W.models = []; pA.clear(); pS.clear(); marks.clear(); DUST = def.id === 'frost' ? [0.95, 0.98, 1.05] : def.id === 'knot' || def.id === 'tokyo' ? [0.32, 0.3, 0.42] : def.id === 'jungle' ? [0.42, 0.34, 0.22] : [0.62, 0.44, 0.34];
  for (var i = 0; i < NK; i++){ var m = makeKart(DRIVERS[i], i); W.G.add(m.root); W.models.push(m); }
  S = newSim(tr, store.diff, true, fx); W.mkBoxes(S); mapBg = null; camPos = null; mus.step = 0; S.assist = !!store.assist; slow = 0; frames = 0;
}
var loadT = 0;
function loadSoon(n){ root.classList.add('is-loading'); clearTimeout(loadT); loadT = setTimeout(function(){ try { loadTrack(n); } finally { root.classList.remove('is-loading'); } }, 40); }
function startRace(){
  audioInit(); if (root.classList.contains('is-loading')){ clearTimeout(loadT); loadTrack(store.track); root.classList.remove('is-loading'); } S = newSim(tr, store.diff, false, fx); S.assist = !!store.assist; W.lights.forEach(function(m){ m.color.setHex(0x220404); }); mode = 'race'; paused = false; results = null; camPos = null; mus.on = false; mus.fast = false; mus.step = 0; pA.clear(); pS.clear(); marks.clear();
  root.classList.remove('is-menu', 'is-results', 'is-paused'); root.classList.add('is-race'); hud.split.textContent = ''; hud.wrap.hidden = false;
  store.races++; save(); canvas.focus && canvas.focus();
}
function toMenu(){ mode = 'menu'; paused = false; S = newSim(tr, store.diff, true, fx); camPos = null; mus.fast = false; root.classList.remove('is-race', 'is-results', 'is-paused'); root.classList.add('is-menu'); hud.wrap.hidden = true; drawMenu(); }
function finishRace(){
  var P = S.player, id = tr.def.id, b = store.best[id] || (store.best[id] = {}), recs = [];
  if (!b.race || P.finT < b.race){ b.race = +P.finT.toFixed(3); recs.push('New best race'); }
  if (P.bestLap && (!b.lap || P.bestLap < b.lap)){ b.lap = +P.bestLap.toFixed(3); recs.push('New best lap'); }
  if (P.rank === 1) store.wins++; save();
  banner(P.rank === 1 ? 'You win' : 'Finish', 1800); [523, 659, 784, 1046].forEach(function(f, n){ tone(f, 0.3, 'square', 0.14, 0, n * 0.13); }); if (P.rank === 1) bell(0.3, 0.6);
  results = {rank: P.rank, recs: recs}; mode = 'results'; setTimeout(showResults, 2200);
}
function showResults(){
  if (mode !== 'results') return; var P = S.player, rows = S.order.map(function(k, n){ var t = k.finished ? k.finT : S.t + Math.max(0, (LAPS * tr.N - k.prog) * tr.ds / Math.max(30, k.speed)); return {n: n + 1, name: k.name, t: t, me: k.isPlayer, col: k.D.color}; });
  rows.sort(function(a, b){ return a.t - b.t; }); var el = $('.fn-res'); el.textContent = '';
  var h = document.createElement('h2'); var place = rows.findIndex(function(r2){ return r2.me; }) + 1; h.textContent = place === 1 ? 'You won' : 'You finished ' + place + (place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'); el.appendChild(h);
  var p = document.createElement('p'); p.textContent = tr.def.name + ' · best lap ' + fmt(P.bestLap) + (results.recs.length ? ' · ' + results.recs.join(' · ') : ''); el.appendChild(p);
  var ol = document.createElement('ol'); rows.forEach(function(r2, n){ var li = document.createElement('li'); if (r2.me) li.className = 'me'; var sw = document.createElement('i'); sw.style.background = hex(r2.col); var no = document.createElement('em'); no.textContent = n + 1; li.appendChild(no); var nm = document.createElement('span'); nm.textContent = r2.name; var tm = document.createElement('b'); tm.textContent = fmt(r2.t); li.appendChild(sw); li.appendChild(nm); li.appendChild(tm); ol.appendChild(li); }); el.appendChild(ol);
  root.classList.add('is-results'); root.classList.remove('is-race'); hud.wrap.hidden = true; var bt = $('.fn-again'); bt && bt.focus();
}
function setPause(p){ if (mode !== 'race') return; paused = p; root.classList.toggle('is-paused', p); if (AC){ if (p) AC.suspend(); else AC.resume(); } }

/* ---------- input ---------- */
function readInput(){
  var pin = S.pin, st = 0, thr = 0, brk = 0, dr = false, it = false, back = false, lb = false;
  if (keys.ArrowLeft || keys.KeyA) st += 1; if (keys.ArrowRight || keys.KeyD) st -= 1;
  if (keys.ArrowUp || keys.KeyW) thr = 1; if (keys.ArrowDown || keys.KeyS){ brk = 1; back = true; }
  if (keys.Space || keys.KeyZ) dr = true; if (keys.KeyX || keys.ShiftLeft || keys.ShiftRight || keys.KeyE) it = true; if (keys.KeyC || keys.KeyQ) lb = true;
  if (touch.drift) dr = true; if (touch.item) it = true; if (touch.brake) brk = 1; if (root.classList.contains('touch') && !touch.brake) thr = 1;
  if (touch.pad) st -= touch.pad;
  try { var gps = navigator.getGamepads ? navigator.getGamepads() : []; for (var i = 0; i < gps.length; i++){ var g = gps[i]; if (!g || !g.connected) continue; var ax = g.axes[0] || 0, am = clamp((Math.abs(ax) - 0.1) / 0.86, 0, 1); if (am > 0) st = -(ax > 0 ? 1 : -1) * (am * 0.55 + am * am * am * 0.45); /* fine control near the centre, full lock at the edge */
      var B = function(n){ return g.buttons[n] && (g.buttons[n].pressed || g.buttons[n].value > 0.3); }, tv = function(n){ return g.buttons[n] ? g.buttons[n].value : 0; };
      if (B(14)) st = 1; if (B(15)) st = -1; if (tv(7) > 0.05) thr = Math.max(thr, tv(7)); if (B(0)) thr = 1; if (tv(6) > 0.05) brk = Math.max(brk, tv(6)); if (B(1)) brk = 1; if (B(5) || B(2)) dr = true; if (B(4) || B(3)) it = true; if ((g.axes[1] || 0) > 0.6) back = true; if (B(10) || B(11)) lb = true;
      if (B(9) && !padPrev.start) setPause(!paused); padPrev.start = B(9); break; } } catch (e){}
  pin.steer = clamp(st, -1, 1); pin.thr = thr; pin.brk = brk; pin.drift = dr; pin.item = it; pin.back = back; lookBack = lb;
}
function bindInput(){
  window.addEventListener('keydown', function(e){
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (mode === 'race'){ if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (!e.repeat){ if (e.code === 'KeyP' || e.code === 'Escape') setPause(!paused); if (e.code === 'KeyR' && !paused && S.state === 'race') S.respawn(S.player); } }
    if (!e.repeat){ if (e.code === 'KeyM'){ store.music = !store.music; save(); setVol(); syncOpts(); } if (e.code === 'KeyF') goFull(); if (e.code === 'Enter' && mode === 'menu' && !/BUTTON|SUMMARY/.test((e.target || {}).tagName || '')) startRace(); }
    keys[e.code] = true; });
  window.addEventListener('keyup', function(e){ keys[e.code] = false; });
  window.addEventListener('blur', function(){ keys = {}; touch = {}; });
  document.addEventListener('visibilitychange', function(){ if (document.hidden && mode === 'race' && !paused) setPause(true); });
  Array.prototype.forEach.call(root.querySelectorAll('.fn-t'), function(b){ var k = b.getAttribute('data-k');
    b.addEventListener('pointerdown', function(e){ e.preventDefault(); touch[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (er){} });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function(n){ b.addEventListener(n, function(){ touch[k] = false; b.classList.remove('on'); }); }); });
  var pad = $('.fn-pad'), pid = null, px0 = 0; function padSet(v){ touch.pad = v; pad.style.setProperty('--s', v.toFixed(3)); }
  pad.addEventListener('pointerdown', function(e){ e.preventDefault(); pid = e.pointerId; px0 = e.clientX; padSet(0); try { pad.setPointerCapture(pid); } catch (er){} });
  pad.addEventListener('pointermove', function(e){ if (e.pointerId === pid){ var v = clamp((e.clientX - px0) / 58, -1, 1); if (Math.abs(e.clientX - px0) > 58) px0 = e.clientX - (v > 0 ? 58 : -58); padSet(v); } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function(n){ pad.addEventListener(n, function(e){ if (e.pointerId === pid){ pid = null; padSet(0); } }); });
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches) root.classList.add('touch');
}
function goFull(){ try { if (document.fullscreenElement) document.exitFullscreen(); else if (root.requestFullscreen){ var p = root.requestFullscreen(); if (p && p.catch) p.catch(function(){}); } } catch (e){} }

/* ---------- per-frame visuals ---------- */
var tmpV = null, vA3 = null, o3b = {x: 0, y: 0, z: 0}, o3c = {i: 0, f: 0, d: 0, y: 0}, TIER = [[0.8, 0.8, 0.9], [0.5, 1.9, 5.5], [6, 2.0, 0.35], [5.5, 0.6, 4.6]];
function poolSync(list, n, make){ while (list.length < n){ var m = make(); W.G.add(m); list.push(m); } for (var i = 0; i < list.length; i++) list[i].visible = i < n; }
/* the race runs in fixed steps; draw each kart between its last two steps so motion is even at any screen rate */
function poseKarts(a){ for (var i = 0; i < NK; i++){ var k = S.karts[i], dx = k.x - k.px, dz = k.z - k.pz; if (dx * dx + dz * dz > 30) { k.rx = k.x; k.ry = k.y; k.rz = k.z; k.ryaw = k.yaw; } else { k.rx = k.px + dx * a; k.ry = k.py + (k.y - k.py) * a; k.rz = k.pz + dz * a; k.ryaw = k.pyaw + wrapA(k.yaw - k.pyaw) * a; } } }
function updateVisuals(dt){
  var i, k, m, P = S.player, e = 1 - Math.exp(-13 * dt), q, sdt = Math.min(dt, 0.033); if (!vA3) vA3 = [0, 1, 2, 3].map(function(){ return new T.Vector3(); });
  for (i = 0; i < NK; i++){ k = S.karts[i]; m = W.models[i];
    var tp = k.air > 0.05 ? clamp(k.vy * 0.012, -0.35, 0.3) : Math.atan(k.slope), trl = k.air > 0.05 ? 0 : Math.atan(k.bankS), te = k.air > 0.05 ? 1 - Math.exp(-4 * dt) : e;
    m.pitch += (tp - m.pitch) * te; m.roll += (trl - m.roll) * te; m.spin = k.spinT > 0 ? m.spin + dt * 13 : 0;
    var tk = k.trickT > 0 ? 1 - k.trickT / 0.55 : 0, tA = smooth01(tk) * TAU;
    m.root.position.set(k.rx, k.ry + Math.sin(tk * Math.PI) * 0.9, k.rz); m.root.rotation.set(-m.pitch - tA, k.ryaw + m.spin, -m.roll);
    /* springs: the body rolls out of corners, dives under braking, squats on power and settles after landings */
    var rl = clamp(k.ay * 0.00125, -0.15, 0.15), dv = clamp(-k.ax * 0.0021, -0.075, 0.1); m.leanV += ((rl - m.lean) * 170 - m.leanV * 15) * sdt; m.lean += m.leanV * sdt; m.diveV += ((dv - m.dive) * 190 - m.diveV * 15) * sdt; m.dive += m.diveV * sdt; m.heaveV += (-m.heave * 330 - m.heaveV * 17) * sdt; m.heave = clamp(m.heave + m.heaveV * sdt, -0.2, 0.14);
    m.body.rotation.z = m.lean; m.body.rotation.x = m.dive + (k.boostT > 0 ? -0.035 : 0); m.body.position.y = m.heave + (k.speed > 12 && k.air <= 0 ? Math.sin(uTime.value * 47 + i * 2) * 0.006 : 0);
    m.drv.rotation.z += (-k.steer * 0.13 - k.drift * 0.12 - m.drv.rotation.z) * e; m.head.rotation.y += (k.steer * 0.32 + k.drift * 0.2 - m.head.rotation.y) * e; if (k.isPlayer && lookBack) m.head.rotation.y = 0.9;
    for (q = 0; q < 4; q++) m.wheels[q].rotation.x = k.wheel * (q < 2 ? 1 : 0.86); m.piv[0].rotation.y = m.piv[1].rotation.y = k.drift ? clamp(k.steer * 0.2 - k.slip * 0.9, -0.5, 0.5) : k.steer * 0.4;
    var bz = k.boostT > 0, br = k.inp.brk > 0 && S.state === 'race'; m.glow.color.setRGB(br ? 6 : 0.7, br ? 0.25 : 0.02, 0.02); m.f1.visible = m.f2.visible = bz; if (bz){ var fs = 0.75 + Math.random() * 0.6; m.f1.scale.set(1, 1, fs); m.f2.scale.set(1, 1, 0.75 + Math.random() * 0.6); }
    m.shield.visible = k.shield > 0; if (k.shield > 0) m.shield.material.uniforms.a.value = k.shield < 2 ? 0.5 + 0.5 * Math.sin(uTime.value * 20) : 1;
    var blink = k.inv > 0 && k.spinT <= 0 && Math.floor(uTime.value * 16) % 2 === 0, cd = Math.hypot(k.rx - camera.position.x, k.ry + 1 - camera.position.y, k.rz - camera.position.z); var bh = (k.rx - P.rx) * Math.sin(camYaw) + (k.rz - P.rz) * Math.cos(camYaw); m.root.visible = !blink && (k.isPlayer || cd > (mode === 'race' && bh < -1.2 && !lookBack ? 6.2 : 3.6));
    var up = Math.max(0, k.ry - k.gy), sh = m.sh; sh.visible = up < 7 && m.root.visible; sh.position.set(k.rx, k.gy + 0.04, k.rz); sh.rotation.set(-m.pitch * (up > 0.3 ? 0 : 1), k.ryaw + m.spin, -Math.atan(k.bankS)); sh.material.opacity = 0.42 * Math.exp(-up * 0.7); sh.scale.setScalar(1 + up * 0.1);
    if (cd > 170){ m.marks[0] = m.marks[1] = null; continue; }
    var sy = Math.sin(k.ryaw), cy = Math.cos(k.ryaw), bx = k.rx - sy * 1.1, bzz = k.rz - cy * 1.1, rxx = -cy, rzz = sy, gnd = k.air <= 0, onR = Math.abs(k.d) <= HW + 0.6;
    /* rubber on the road */
    var sk = gnd ? k.drift ? 0.5 : k.spinT > 0 ? 0.45 : k.side > 6 ? Math.min(0.4, k.side * 0.022) : br && k.vf > 16 ? 0.3 : 0 : 0; if (tr.ice[k.i]) sk *= 0.25;
    if (sk > 0){ m.root.updateMatrix(); for (q = 0; q < 2; q++){ var wx = q ? -1.02 : 1.02, a = vA3[q * 2].set(wx - 0.23, 0.035, -1.1).applyMatrix4(m.root.matrix), b = vA3[q * 2 + 1].set(wx + 0.23, 0.035, -1.1).applyMatrix4(m.root.matrix), cur = [[a.x, a.y, a.z], [b.x, b.y, b.z], sk], o = m.marks[q]; if (!o) m.marks[q] = cur; else { var md = Math.hypot(cur[0][0] - o[0][0], cur[0][2] - o[0][2]); if (md > 6) m.marks[q] = cur; else if (md > 0.55){ marks.add(o, cur, o[2], sk); m.marks[q] = cur; } } } } else m.marks[0] = m.marks[1] = null;
    if (k.drift && gnd){ var c = TIER[k.tier]; for (var w2 = -1; w2 <= 1; w2 += 2){ var wx2 = bx + rxx * w2, wz = bzz + rzz * w2; if (k.tier > 0) for (q = 0; q < 2; q++) pA.emit(wx2, k.ry + 0.12, wz, k.vx * 0.35 + (Math.random() - 0.5) * 6 + rxx * w2 * 2, 1.5 + Math.random() * 5, k.vz * 0.35 + (Math.random() - 0.5) * 6 + rzz * w2 * 2, c[0], c[1], c[2], 0.2 + k.tier * 0.05, 0.28 + Math.random() * 0.12, 20); if (Math.random() < 0.7) pS.emit(wx2, k.ry + 0.45, wz, k.vx * 0.18 + (Math.random() - 0.5) * 2, 0.8 + Math.random(), k.vz * 0.18 + (Math.random() - 0.5) * 2, 0.62, 0.6, 0.62, 0.8, 0.75, -0.6, 0.24); } if (k.tier > 0) pA.emit(bx + rxx * k.drift * -1, k.ry + 0.2, bzz + rzz * k.drift * -1, k.vx, 0, k.vz, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5, 1.5, 0.07, 0); }
    if (bz){ for (q = 0; q < 2; q++){ var s2 = q ? 0.48 : -0.48; pA.emit(bx - sy * 1.4 + rxx * s2, k.ry + 1.15, bzz - cy * 1.4 + rzz * s2, k.vx * 0.55 + (Math.random() - 0.5) * 2, Math.random() * 1.2, k.vz * 0.55 + (Math.random() - 0.5) * 2, 0.5, 0.95, 2.3, 0.34, 0.2, 0); } if (Math.random() < 0.4) pS.emit(bx - sy * 1.8, k.ry + 1.2, bzz - cy * 1.8, k.vx * 0.3, 1.2, k.vz * 0.3, 0.42, 0.42, 0.46, 0.7, 0.6, 0, 0.16); }
    if (gnd && !onR && k.speed > 10 && Math.random() < 0.8) for (q = -1; q <= 1; q += 2) pS.emit(bx + rxx * q, k.ry + 0.2, bzz + rzz * q, k.vx * 0.25 + (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2.2, k.vz * 0.25 + (Math.random() - 0.5) * 3, DUST[0], DUST[1], DUST[2], 1.0, 0.9, 1.5, 0.36);
    else if (gnd && tr.ice[k.i] > 1 && k.speed > 14 && Math.random() < 0.75){ var mdc = tr.ice[k.i] === 2 ? [0.3, 0.21, 0.12, 0.85] : [0.6, 0.66, 0.78, 0.4]; for (q = -1; q <= 1; q += 2) pS.emit(bx + rxx * q, k.ry + 0.2, bzz + rzz * q, k.vx * 0.3 + (Math.random() - 0.5) * 4, 2 + Math.random() * 3.2, k.vz * 0.3 + (Math.random() - 0.5) * 4, mdc[0], mdc[1], mdc[2], 0.8, 0.7, 9, mdc[3]); }
    else if (gnd && k.speed > 45 && Math.random() < 0.12) pS.emit(bx, k.ry + 0.1, bzz, k.vx * 0.2, 0.5, k.vz * 0.2, DUST[0], DUST[1], DUST[2], 0.9, 0.6, 0, 0.1);
    if (k.draft > 0.3 && k.isPlayer) pA.emit(k.rx + (Math.random() - 0.5) * 3.4 + sy * 5, k.ry + 0.4 + Math.random() * 1.8, k.rz + (Math.random() - 0.5) * 3.4 + cy * 5, k.vx * 0.2, 0, k.vz * 0.2, 1.2, 1.8, 2.4, 0.12, 0.25, 0);
  }
  /* pickups */
  for (i = 0; i < W.boxes.length; i++){ var bo = W.boxes[i], sb = S.boxes[i], on = sb.t <= 0; bo.visible = on; if (!on){ bo.scale.setScalar(0.01); continue; } bo.userData.m.rotation.set(uTime.value * 0.7 + i, uTime.value * 1.1 + i * 2, 0); bo.userData.q.quaternion.copy(camera.quaternion); bo.scale.setScalar(bo.scale.x + (1 - bo.scale.x) * 0.15); }
  for (i = 0; i < W.coins.length; i++){ W.coins[i].visible = S.coins[i].t <= 0; W.coins[i].rotation.y = uTime.value * 2.6 + i * 0.5; }
  poolSync(W.gloves, S.gloves.length, function(){ var g = new T.Mesh(W.gloveGeo, W.gloveMat); g.castShadow = true; return g; });
  for (i = 0; i < S.gloves.length; i++){ var gl = S.gloves[i]; tr.point(((gl.s % tr.N) + tr.N) % tr.N, gl.d, o3b); W.gloves[i].position.set(o3b.x, o3b.y + 1.05, o3b.z); W.gloves[i].rotation.set(0, tr.yaw[tr.idx(Math.floor(gl.s))] + (gl.dir < 0 ? Math.PI : 0), uTime.value * 9, 'YXZ'); pA.emit(o3b.x, o3b.y + 1, o3b.z, (Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3, 5, 0.9, 0.5, 0.5, 0.35, 0); }
  poolSync(W.sponges, S.sponges.length, function(){ var g = new T.Mesh(W.spongeGeo, W.spongeMat); g.castShadow = true; return g; });
  for (i = 0; i < S.sponges.length; i++){ var sp = S.sponges[i]; tr.point(sp.s, sp.d, o3b); W.sponges[i].position.set(o3b.x, o3b.y + 0.42, o3b.z); W.sponges[i].rotation.y = i * 1.3; }
  poolSync(W.rings, S.rings.length, function(){ var g = new T.Mesh(W.ringGeo, W.ringMat.clone()); g.rotation.x = Math.PI / 2; return g; });
  for (i = 0; i < S.rings.length; i++){ var rg = S.rings[i], f = rg.t / 0.7; W.rings[i].position.set(rg.x, rg.y + 0.8, rg.z); W.rings[i].scale.setScalar(1 + smooth01(f) * 17); W.rings[i].material.opacity = 1 - f; }
  /* air: ash and embers, snow, drizzle; plus the far scenery */
  var id = tr.def.id, cp = camera.position, vx = P.vx * 0.9, vz = P.vz * 0.9, rnd = Math.random;
  if (id === 'cinder'){ for (i = 0; i < 2; i++) pA.emit(cp.x + vx + (rnd() - 0.5) * 90, cp.y - 6 + rnd() * 14, cp.z + vz + (rnd() - 0.5) * 90, (rnd() - 0.5) * 4, 1.5 + rnd() * 4, (rnd() - 0.5) * 4, 5, 1.7, 0.3, 0.13, 2.4, -0.6); }
  else if (id === 'frost'){ for (i = 0; i < 4; i++) pS.emit(cp.x + vx + (rnd() - 0.5) * 70, cp.y + 3 + rnd() * 13, cp.z + vz + (rnd() - 0.5) * 70, 2.5, -4 - rnd() * 3, 1, 1.25, 1.3, 1.4, 0.11, 2.6, 0, 1.6); }
  else if (id === 'tokyo' || id === 'knot'){ for (i = 0; i < (id === 'tokyo' ? 7 : 3); i++) pA.emit(cp.x + vx + (rnd() - 0.5) * 46, cp.y + 3 + rnd() * 11, cp.z + vz + (rnd() - 0.5) * 46, 1.2, -34 - rnd() * 8, 0.6, 0.55, 0.62, 0.8, 0.045, 0.5, 0); }
  else if (id === 'jungle'){ if (rnd() < 0.7) pA.emit(cp.x + vx + (rnd() - 0.5) * 70, cp.y - 2 + rnd() * 11, cp.z + vz + (rnd() - 0.5) * 70, (rnd() - 0.5) * 1.6, (rnd() - 0.3) * 1.2, (rnd() - 0.5) * 1.6, 1.5, 1.5, 0.45, 0.1, 3.2, -0.05); }
  if (W.head){ var hs_ = Math.sin(P.ryaw), hc_ = Math.cos(P.ryaw); W.head.position.set(P.rx + hs_ * 1.3, P.ry + 1.05, P.rz + hc_ * 1.3); W.head.target.position.set(P.rx + hs_ * 26, P.ry - 0.4, P.rz + hc_ * 26); }
  if (W.balloons) W.balloons.forEach(function(b2, n){ b2.position.y = b2.userData.y + Math.sin(uTime.value * 0.35 + n * 2) * 3; b2.rotation.y = uTime.value * 0.05 + n; });
  if (W.smoke) W.smoke.forEach(function(s3){ var u = s3.userData, t = (u.t + uTime.value * 0.012) % 1; s3.position.set(u.x + t * t * 420 + Math.sin(t * 9 + u.t * 20) * 26, u.y + t * 560, u.z + t * t * 160); s3.scale.setScalar(130 + t * 420); s3.material.opacity = Math.min(1, t * 9) * (1 - t) * 0.85; s3.material.rotation = u.t * 9 + t * 0.8; });
}
function updateCamera(dt){
  var k = S.player, m, e; if (mode === 'menu'){ k = S.order[0] || S.karts[1]; orbit += dt * 0.16; } if (mode === 'results') orbit += dt * 0.5; m = W.models[k.id];
  var race = mode === 'race', orb = race ? 0 : orbit, sp = clamp(k.speed / MAXV, 0, 1.4), bz = k.boostT > 0 ? 1 : 0, lb = lookBack && race, ty = k.ryaw - k.slip * 0.62 + (lb ? Math.PI : 0) + orb;
  if (!camPos){ camPos = new T.Vector3(); camLook = new T.Vector3(); tmpV = new T.Vector3(); camYaw = ty; camY = k.ry; camD = 7; fov = 66; }
  camYaw += wrapA(ty - camYaw) * (1 - Math.exp(-(lb ? 40 : k.drift ? 5.5 : 8.5) * dt));
  camD += ((race ? 7.0 : 9.5) + sp * 1.0 + bz * 1.4 + clamp(k.ax * 0.012, -0.5, 0.6) - camD) * (1 - Math.exp(-4.5 * dt)); camY += (k.ry - camY) * (1 - Math.exp(-(k.air > 0.1 ? 7 : 15) * dt)); camY = clamp(camY, k.ry - 2.2, k.ry + 2.2);
  var pt = Math.tan(m.pitch) * Math.cos(wrapA(camYaw - k.ryaw)), sx = Math.sin(camYaw), cz = Math.cos(camYaw), hgt = race ? 3.15 : 2.5;
  camPos.set(k.rx - sx * camD, camY + hgt - pt * camD * 0.8, k.rz - cz * camD); var gl = tr.locate(camPos.x, camPos.z, k.i, o3c).y; if (camPos.y < gl + 1.1) camPos.y = gl + 1.1;
  var la = 7; camLook.set(k.rx + sx * la, camY + (race ? 1.25 : 0.9) + pt * la * 0.6, k.rz + cz * la);
  camera.position.copy(camPos); var sk = store.shake && !reduced;
  if (shake > 0){ shake = Math.max(0, shake - dt * 1.8); if (sk){ var t = uTime.value; camera.position.x += Math.sin(t * 71) * shake * 0.16; camera.position.y += Math.sin(t * 87 + 1) * shake * 0.2; } }
  camera.lookAt(camLook); if (sk && race) camera.rotateZ(-clamp(k.ay * 0.00032, -0.045, 0.045));
  var tf = reduced ? 68 : 64 + sp * 8 + bz * 11; fov += (tf - fov) * (1 - Math.exp(-(bz ? 7 : 3.5) * dt)); var vf2 = camera.aspect < 0.8 ? fov + 14 : fov; if (Math.abs(camera.fov - vf2) > 0.02){ camera.fov = vf2; }
  if (mode === 'menu' && vw > 760) camera.setViewOffset(vw, vh, -Math.round(vw * 0.17), 0, vw, vh); else if (camera.view) camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  /* sunlight follows, locked to whole shadow pixels so edges do not crawl */
  var D = W.sunDir, tx = W.SR * 2 / W.sm, fx2 = k.rx + sx * (W.SR * 0.55), fz2 = k.rz + cz * (W.SR * 0.55), R = tmpV.set(D.z, 0, -D.x).normalize(), rxv = R.x, rzv = R.z, ux = -D.y * rzv * 0 + (0 * D.z - D.y * rzv), uy = D.z * rxv * 0 + (rzv * D.x - rxv * D.z), uz = D.y * rxv; var ra = fx2 * rxv + fz2 * rzv, ul = Math.hypot(ux, uy, uz), ub = (fx2 * ux + k.ry * uy + fz2 * uz) / ul, dr = Math.round(ra / tx) * tx - ra, du = Math.round(ub / tx) * tx - ub, gxp = fx2 + rxv * dr + ux / ul * du, gyp = k.ry + uy / ul * du, gzp = fz2 + rzv * dr + uz / ul * du;
  W.sun.target.position.set(gxp, gyp, gzp); W.sun.position.set(gxp + D.x * 230, gyp + D.y * 230, gzp + D.z * 230);
  var u = post.u; tmpV.set(camera.position.x + D.x * 1000, camera.position.y + D.y * 1000, camera.position.z + D.z * 1000).project(camera); var facing = tmpV.z < 1, off = Math.max(Math.abs(tmpV.x), Math.abs(tmpV.y)); u.sun.value.set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5, facing ? W.L.rays * clamp(1.9 - off, 0, 1) : 0);
  var tb = race && !reduced ? clamp((k.speed - 58) / 30, 0, 1) * 0.4 + bz * 0.4 : 0; blur += (tb - blur) * (1 - Math.exp(-6 * dt)); u.blur.value = blur; hurt = Math.max(0, hurt - dt * 1.6); u.hurt.value = race ? hurt : 0;
  var ps = bufH / (2 * Math.tan(camera.fov * Math.PI / 360)); pA.mat.uniforms.sc.value = ps; pS.mat.uniforms.sc.value = ps;
}
function updateAudio(dt){
  if (!AC || !eng) return; var k = S.player, on = mode === 'race' && !paused, t = AC.currentTime, sp = clamp(Math.abs(k.vf) / (MAXV * 1.3), 0, 1), gear = Math.min(4, Math.floor(sp * 5.2)), fr = sp * 5.2 - gear, rpm = 0.3 + 0.7 * (gear >= 4 ? Math.min(1, fr) : fr);
  eng.rpm += (rpm - eng.rpm) * Math.min(1, dt * 7); var f = 52 + eng.rpm * 105 + gear * 9 + (k.air > 0 ? 30 : 0);
  eng.o1.frequency.setTargetAtTime(f, t, 0.03); eng.o2.frequency.setTargetAtTime(f * 0.501, t, 0.03); eng.lp.frequency.setTargetAtTime(350 + eng.rpm * 1500 + (k.auto ? k.inp.thr : S.pin.thr) * 500, t, 0.05);
  eng.g.gain.setTargetAtTime(on ? 0.05 + 0.045 * (k.auto ? k.inp.thr : S.pin.thr) : 0, t, 0.06);
  eng.skid.g.gain.setTargetAtTime(on && k.air <= 0 && (k.drift || k.spinT > 0 || k.side > 7) ? (k.drift ? 0.13 + Math.min(0.06, Math.abs(k.slip) * 0.12) : 0.1) : 0, t, 0.05); eng.skid.f.frequency.setTargetAtTime(1700 + k.tier * 350, t, 0.1);
  eng.wind.g.gain.setTargetAtTime(on ? sp * sp * 0.22 : 0, t, 0.1); eng.roar.g.gain.setTargetAtTime(on && k.boostT > 0 ? 0.3 : 0, t, 0.06);
  musicTick();
}
var hudT = 0, rollI = 0, lastIc = '';
function updateHUD(dt){
  if (mode !== 'race') return; hudT -= dt; var k = S.player, c = k.charge, segs = hud.meterW.children, lv = [clamp(c / 1.05, 0, 1), clamp((c - 1.05) / 1.3, 0, 1), clamp((c - 2.35) / 1.65, 0, 1)]; for (var s = 0; s < 3; s++) segs[s].style.setProperty('--v', lv[s].toFixed(3)); hud.meterW.classList.toggle('on', !!k.drift);
  if (hudT > 0) return; hudT = 0.08;
  var r = k.rank, suf = r === 1 ? 'st' : r === 2 ? 'nd' : r === 3 ? 'rd' : 'th'; if (hud.posn.textContent !== String(r)){ hud.posn.textContent = r; hud.poss.textContent = suf; }
  hud.lapn.textContent = clamp(k.lap, 1, LAPS); hud.time.textContent = fmt(S.state === 'race' ? (k.finished ? k.finT : S.t) : 0); hud.kmh.textContent = Math.round(k.speed * 3.3); hud.coins.textContent = k.coins;
  var ic = '', nm = '', cn = ''; if (k.rollT > 0){ var ks = Object.keys(ITEMS); rollI++; ic = ITEMS[ks[rollI % ks.length]].icon; } else if (k.item){ ic = ITEMS[k.item].icon; nm = ITEMS[k.item].name; cn = k.itemN > 1 ? '×' + k.itemN : ''; }
  if (lastIc !== ic){ lastIc = ic; hud.itemi.firstElementChild.setAttribute('href', ic ? '#hm-' + ic : ''); } if (hud.itemn.textContent !== nm) hud.itemn.textContent = nm; if (hud.itemc.textContent !== cn) hud.itemc.textContent = cn; hud.item.classList.toggle('has', !!k.item && k.rollT <= 0);
  hud.wrong.classList.toggle('on', k.wrongT > 1);
  var txt = S.order.map(function(o){ return o.id; }).join(); if (txt !== tShown){ tShown = txt; hud.order.textContent = ''; S.order.forEach(function(o){ var li = document.createElement('li'); if (o.isPlayer) li.className = 'me'; var sw = document.createElement('i'); sw.style.background = hex(o.D.color); li.appendChild(sw); li.appendChild(document.createTextNode(o.name)); hud.order.appendChild(li); }); }
  drawMap();
}
function mapXform(cv){ var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i; for (i = 0; i < tr.N; i++){ x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); z0 = Math.min(z0, tr.pz[i]); z1 = Math.max(z1, tr.pz[i]); } var s = (cv.width - 24) / Math.max(x1 - x0, z1 - z0); return {s: s, ox: cv.width / 2 - (x0 + x1) / 2 * s, oz: cv.height / 2 - (z0 + z1) / 2 * s}; }
function drawPath(g, tk, xf, col, lw){ g.beginPath(); for (var i = 0; i <= tk.N; i += 2){ var j = i % tk.N, x = xf.ox + tk.px[j] * xf.s, y = xf.oz + tk.pz[j] * xf.s; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.closePath(); g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
function drawMap(){
  var cv = hud.map, g = cv.getContext('2d'); if (!mapBg){ mapBg = document.createElement('canvas'); mapBg.width = cv.width; mapBg.height = cv.height; mapT = mapXform(cv); var bg = mapBg.getContext('2d'); drawPath(bg, tr, mapT, 'rgba(10,11,16,0.55)', 12); drawPath(bg, tr, mapT, 'rgba(255,255,255,0.92)', 5); bg.fillStyle = '#fff'; bg.fillRect(mapT.ox + tr.px[0] * mapT.s - 5, mapT.oz + tr.pz[0] * mapT.s - 2, 10, 4); }
  g.clearRect(0, 0, cv.width, cv.height); g.drawImage(mapBg, 0, 0);
  for (var i = NK - 1; i >= 0; i--){ var k = S.karts[i], x = mapT.ox + k.x * mapT.s, y = mapT.oz + k.z * mapT.s; g.beginPath(); g.arc(x, y, k.isPlayer ? 7 : 4.5, 0, TAU); g.fillStyle = hex(k.D.color); g.fill(); g.lineWidth = k.isPlayer ? 3 : 1.5; g.strokeStyle = k.isPlayer ? '#fff' : 'rgba(0,0,0,0.7)'; g.stroke(); }
}

/* ---------- menu ---------- */
function drawMenu(){
  Array.prototype.forEach.call(root.querySelectorAll('.fn-trk'), function(b, n){ var def = TRACKS[n], tk = trackCache[def.id] || (trackCache[def.id] = buildTrack(def)), cv = b.querySelector('canvas'), g = cv.getContext('2d'), cs = getComputedStyle(root);
    g.clearRect(0, 0, cv.width, cv.height); var save2 = tr; tr = tk; var xf = mapXform(cv); tr = save2; drawPath(g, tk, xf, cs.getPropertyValue('--i').trim() || '#111', 4);
    b.setAttribute('aria-pressed', n === store.track ? 'true' : 'false'); var bs = store.best[def.id]; b.querySelector('.fn-trk-b').textContent = bs && bs.race ? 'Best ' + fmt(bs.race) + ', lap ' + fmt(bs.lap) : 'No time yet'; });
  $('.fn-stats').textContent = store.races ? store.races + (store.races === 1 ? ' race, ' : ' races, ') + store.wins + ' won' : '';
}
function syncOpts(){ $('.fn-diff').value = String(store.diff); $('.fn-q').value = String(store.q); $('.fn-mus').checked = !!store.music; $('.fn-sfx').checked = !!store.sfx; $('.fn-shk').checked = !!store.shake; $('.fn-ast').checked = !!store.assist; syncSeg(); }
function syncSeg(){ Array.prototype.forEach.call(root.querySelectorAll('.fn-seg'), function(g){ var v = $('.' + g.getAttribute('data-for')).value; Array.prototype.forEach.call(g.children, function(b){ var on = b.value === v; b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; }); }); }
function bindMenu(){
  Array.prototype.forEach.call(root.querySelectorAll('.fn-seg'), function(g){ var sel = $('.' + g.getAttribute('data-for'));
    function pick(b){ if (sel.value !== b.value){ sel.value = b.value; sel.dispatchEvent(new Event('change', {bubbles: true})); } syncSeg(); }
    Array.prototype.forEach.call(sel.options, function(o){ var b = document.createElement('button'); b.type = 'button'; b.value = o.value; b.textContent = o.textContent; b.setAttribute('role', 'radio'); b.addEventListener('click', function(){ pick(b); }); g.appendChild(b); });
    g.addEventListener('keydown', function(e){ var d = /ArrowRight|ArrowDown/.test(e.key) ? 1 : /ArrowLeft|ArrowUp/.test(e.key) ? -1 : 0; if (!d) return; e.preventDefault(); var n = g.children[(+sel.value + d + g.children.length) % g.children.length]; pick(n); n.focus(); });
    sel.addEventListener('change', syncSeg); });
  $('.fn-ast').addEventListener('change', function(e){ store.assist = e.target.checked; S.assist = store.assist; save(); });
  Array.prototype.forEach.call(root.querySelectorAll('.fn-trk'), function(b, n){ b.addEventListener('click', function(){ if (store.track !== n){ store.track = n; save(); loadSoon(n); } drawMenu(); }); });
  $('.fn-go').addEventListener('click', startRace);
  $('.fn-diff').addEventListener('change', function(e){ store.diff = clamp(+e.target.value | 0, 0, 2); save(); });
  $('.fn-q').addEventListener('change', function(e){ var v = clamp(+e.target.value | 0, 0, 2); if (v === store.q) return; store.q = v; save(); dyn = 1; setupPost(); resize(true); loadSoon(store.track); });
  $('.fn-mus').addEventListener('change', function(e){ store.music = e.target.checked; save(); setVol(); });
  $('.fn-sfx').addEventListener('change', function(e){ store.sfx = e.target.checked; save(); setVol(); });
  $('.fn-shk').addEventListener('change', function(e){ store.shake = e.target.checked; save(); });
  $('.fn-fs').addEventListener('click', goFull); if (!document.fullscreenEnabled) $('.fn-fs').hidden = true;
  $('.fn-again').addEventListener('click', startRace); $('.fn-back').addEventListener('click', toMenu);
  $('.fn-resume').addEventListener('click', function(){ setPause(false); }); $('.fn-restart').addEventListener('click', function(){ if (AC) AC.resume(); startRace(); }); $('.fn-quit').addEventListener('click', function(){ if (AC) AC.resume(); toMenu(); });
  $('.fn-pausebtn').addEventListener('click', function(){ setPause(true); });
  window.addEventListener('storage', function(e){ if (e.key !== KEY) return; var old = store.track, oq = store.q; store = Object.assign(store, loadStore()); syncOpts(); setVol(); if (mode === 'menu'){ if (oq !== store.q){ dyn = 1; setupPost(); resize(true); loadSoon(store.track); } else if (old !== store.track) loadSoon(store.track); drawMenu(); } });
}

/* ---------- main loop ---------- */
var last = 0, acc = 0, H = 1 / 120, errN = 0, slow = 0, frames = 0, adapt = true;
function keepSmooth(ms){ /* lower or raise the render size so the frame rate holds */
  if (!adapt || document.hidden || ms > 250) return; frames++; if (frames < 30) return; slow += (ms - slow) * (slow ? 0.06 : 1); if (frames < 75) return;
  if (slow > 21 && dyn > 0.55){ dyn = Math.max(0.55, dyn * 0.86); frames = 0; slow = 0; resize(true); } else if (slow < 11.5 && dyn < 1 && frames > 500){ dyn = Math.min(1, dyn * 1.1); frames = 0; slow = 0; resize(true); } }
function tick(now){
  var ms = now - last, dt = Math.min(0.05, ms / 1000 || 0.016); last = now; resize(); keepSmooth(ms); if (root.classList.contains('is-loading')) return;
  if (!paused){
    uTime.value += dt; if (mode === 'race' && !S.player.auto) readInput(); else lookBack = false;
    acc += dt; var n = 0; while (acc >= H && n < 8){ S.step(H); acc -= H; n++; } if (n === 8) acc = 0;
    if (mode === 'menu' && S.karts.every(function(k){ return k.finished; })) S = newSim(tr, store.diff, true, fx);
    poseKarts(acc / H); updateVisuals(dt); updateCamera(dt); pA.update(dt); pS.update(dt); updateHUD(dt);
  }
  updateAudio(dt); post.render(W.L);
}
function frame(now){ requestAnimationFrame(frame); try { tick(now); } catch (e){ if (errN++ < 3 && window.console) console.error(e && e.stack || e); } }
function boot(){
  ['wrap:.fn-hud', 'posn:.fn-posn', 'poss:.fn-poss', 'lapn:.fn-lapn', 'time:.fn-time', 'split:.fn-split', 'item:.fn-item', 'itemi:.fn-itemi', 'itemn:.fn-itemn', 'itemc:.fn-itemc', 'map:.fn-map', 'kmh:.fn-kmh b', 'coins:.fn-coins b', 'meterW:.fn-meter', 'order:.fn-order', 'banner:.fn-banner', 'toast:.fn-toast', 'wrong:.fn-wrong'].forEach(function(p){ var a = p.split(':'); hud[a[0]] = $(a[1]); });
  function fail(t){ $('.fn-msg').textContent = t; $('.fn-go').disabled = true; }
  if (!T) return fail('The 3D library did not load, so the race cannot start. Try reloading the tab.');
  try { initGL(); } catch (e){ return fail('Your browser could not start 3D graphics (WebGL), so the race cannot run here.'); }
  store.track = clamp(store.track | 0, 0, TRACKS.length - 1); store.q = clamp(store.q | 0, 0, 2); store.diff = clamp(store.diff | 0, 0, 2);
  makeTex(); setupPost(); pA = new Particles(2600, true); pS = new Particles(1000, false); marks = new Skids(1600); world3.add(pA.pts); world3.add(pS.pts); world3.add(marks.mesh);
  bindInput(); bindMenu(); syncOpts(); resize(true); loadTrack(store.track); drawMenu();
  if (window.ResizeObserver) new ResizeObserver(function(){ resize(); }).observe(root);
  new MutationObserver(function(){ drawMenu(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  window.__fn = {sim: function(){ return S; }, start: startRace, mode: function(){ return mode; }, adapt: function(v){ adapt = v; if (!v){ dyn = 1; resize(true); } }, info: function(){ return renderer.info; }};
  requestAnimationFrame(frame);
}
boot();
})();


})();
