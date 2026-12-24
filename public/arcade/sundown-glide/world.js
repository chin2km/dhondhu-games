// The hills: road, land, sea, plants and traffic. "s" is metres down the road, "lat" metres to its right.
import * as T from './three.js'
import { patch, shared } from './view.js'
import { clamp, fbm, lerp, noise, ridged, seeded, smooth } from './util.js'

export const STEP = 2
export const START = 60
export const LANE = 3.6
export const EDGE = 5.6

export const HILLS = [
  { id: 'cape', name: 'Cape Road', say: 'Fast, open bends above the sea', seed: 21, finish: 3300, turn: 1.0, radius: [62, 130], rest: [30, 120], grade: 0.088, sky: 'sky_day' },
  { id: 'giants', name: 'Old Giants', say: 'Linked bends between huge trees', seed: 8, finish: 3000, turn: 0.92, radius: [54, 96], rest: [10, 70], grade: 0.092, sky: 'sky_wood' },
  { id: 'cut', name: 'The Cut', say: 'Tight, blind and walled with rock', seed: 35, finish: 2900, turn: 1.12, radius: [48, 96], rest: [14, 90], grade: 0.1, sky: 'sky_day' },
]

// ---------------------------------------------------------------- the road

function buildRoad(hill) {
  const random = seeded(hill.seed)
  const end = hill.finish + 420
  const count = end / STEP + 1
  const k = new Float32Array(count)
  let heading = 0
  let i = Math.ceil((START + 130) / STEP)
  let side = random() < 0.5 ? -1 : 1
  while (i < (hill.finish - 60) / STEP) {
    const goal = side * lerp(0.3, hill.turn, random() ** 0.8)
    const change = goal - heading
    const steps = Math.max(12, Math.round((Math.abs(change) * lerp(...hill.radius, random()) * 1.35) / STEP))
    for (let n = 0; n < steps && i + n < count; n++) k[i + n] = (change / (steps * STEP)) * 1.35 * smooth(0, 0.27, n / steps) * smooth(1, 0.73, n / steps)
    let turned = 0
    for (let n = 0; n < steps && i + n < count; n++) turned += k[i + n] * STEP
    heading += turned
    i += steps + Math.round(lerp(...hill.rest, random()) / STEP)
    if (random() > 0.16) side = -side
  }
  const list = () => new Float32Array(count)
  const road = { count, end, k, h: list(), x: list(), y: list(), z: list(), grade: list() }
  let y = 0
  let h = 0
  for (let n = 1; n < count; n++) {
    h += k[n] * STEP
    const s = n * STEP
    const grade = lerp(hill.grade + 0.026 * Math.sin(s * 0.0085 + hill.seed) + 0.012 * Math.sin(s * 0.031), 0.015, smooth(hill.finish, hill.finish + 200, s))
    y -= grade * STEP
    road.h[n] = h
    road.x[n] = road.x[n - 1] + Math.sin(h) * STEP
    road.z[n] = road.z[n - 1] - Math.cos(h) * STEP
    road.y[n] = y
    road.grade[n] = grade
  }
  road.grade[0] = road.grade[1]
  for (let n = 0; n < count; n++) road.y[n] += 34 - y
  const read = (from, s) => { const f = clamp(s / STEP, 0, count - 1.001); const n = f | 0; return lerp(from[n], from[n + 1], f - n) }
  road.heading = (s) => read(road.h, s)
  road.curve = (s) => read(road.k, s)
  road.slope = (s) => read(road.grade, s)
  /** How far the road leans into a bend. */
  road.bank = (s) => clamp((road.curve(s - 6) + road.curve(s) + road.curve(s + 6)) * 1.6, -0.075, 0.075)
  road.at = (s, lat, out) => {
    const a = read(road.h, s)
    out.set(read(road.x, s) + Math.cos(a) * lat, read(road.y, s) - lat * road.bank(s), read(road.z, s) + Math.sin(a) * lat)
    return out
  }
  return road
}

// ---------------------------------------------------------------- the shape of the land

function landShape(hill, lat, x, z, s) {
  const d = Math.max(0, Math.abs(lat) - EDGE)
  const rough = (fbm(x * 0.09, z * 0.09) - 0.47) * smooth(0, 9, d)
  const big = (fbm(x * 0.011 + 4, z * 0.011) - 0.47) * smooth(4, 70, d)
  if (hill.id === 'cape') {
    if (lat < 0) {
      const brink = 7 + 16 * noise(z * 0.013, 3)
      const drop = Math.max(0, d - brink)
      return { y: d * 0.02 + rough * 1.3 - drop * 0.62 - drop * drop * 0.003 + (ridged(x * 0.05, z * 0.05) - 0.5) * smooth(0, 18, drop) * 9, rock: smooth(1, 9, drop) * 0.9, dirt: smooth(3.2, 0, d) }
    }
    const bank = smooth(1.5, 7, d) * 2.2 * noise(z * 0.02, 9)
    return { y: bank + d * 0.2 + d * d * 0.0011 + rough * 2.6 + big * 34, rock: smooth(0.62, 0.76, ridged(x * 0.03, z * 0.03 + 7)) * smooth(4, 14, d), dirt: smooth(2.6, 0, d) }
  }
  if (hill.id === 'giants') {
    const up = lat > 0 ? 0.3 : -0.2
    return { y: smooth(0.8, 5, d) * (lat > 0 ? 1.1 : -0.3) + d * up + rough * 2.4 + big * 16, rock: 0, dirt: smooth(2.4, 0, d) }
  }
  // the cut: walls that open and close
  const open = noise(s * 0.0075, lat < 0 ? 2 : 11)
  const close = lat < 0 ? smooth(0.7, 0.5, open) : smooth(0.92, 0.66, open)
  const foot = 1.6 + 5 * noise(s * 0.021, lat < 0 ? 5 : 8)
  const high = (11 + 18 * noise(s * 0.012, lat < 0 ? 1 : 6)) * close
  const wall = smooth(foot, foot + 6.5, d)
  const ledge = (ridged(s * 0.05, d * 0.22 + 3) - 0.5) * 3.2 * wall
  const beyond = lat < 0 ? -(1 - close) * (d * 0.36 + d * d * 0.0011) : d * 0.13
  return { y: high * wall + ledge * close + beyond + rough * 2.2 + big * 22, rock: smooth(0.02, 0.3, wall) * smooth(foot + 13, foot + 6, d) * smooth(0.1, 0.5, close), dirt: smooth(foot + 1, 0, d) }
}

const COLUMNS = [2.6, 4.7, 5.5, 6.3, 7.2, 8.2, 9.3, 10.5, 11.8, 13.4, 15.4, 18, 21.5, 26, 32, 40, 52, 68, 92, 128, 180, 260]
const LATS = [...COLUMNS.map((c) => -c).reverse(), 0, ...COLUMNS]

function buildGround(hill, road) {
  const first = road.z[0] + 90
  const last = road.z[road.count - 1] - 160
  const gap = 2.5
  const rows = Math.ceil((first - last) / gap)
  const wide = LATS.length
  const pos = new Float32Array((rows + 1) * wide * 3)
  const mix = new Float32Array((rows + 1) * wide * 3)
  const middle = new Float32Array(rows + 1)
  const angle = new Float32Array(rows + 1)
  let near = 0
  for (let r = 0; r <= rows; r++) {
    const z = first - r * gap
    while (near < road.count - 1 && road.z[near] > z) near++
    middle[r] = road.x[near] + (near === 0 ? 0 : Math.tan(road.h[near]) * (road.z[near] - z) * 1)
    angle[r] = road.h[near]
    const spread = 1 / Math.cos(road.h[near])
    for (let c = 0; c < wide; c++) {
      let x = middle[r] + LATS[c] * spread
      let best = near
      let nearest = Infinity
      const reach = Math.min(110, Math.ceil(14 + Math.abs(LATS[c])))
      for (let n = Math.max(0, near - reach); n <= Math.min(road.count - 1, near + reach); n++) {
        const d = (road.x[n] - x) ** 2 + (road.z[n] - z) ** 2
        if (d < nearest) { nearest = d; best = n }
      }
      const side = LATS[c] < 0 ? -1 : 1
      const lat = Math.sqrt(nearest) * side
      const s = best * STEP
      const shape = landShape(hill, lat, x, z, s)
      const base = road.y[best] - clamp(lat, -EDGE, EDGE) * road.bank(s)
      const under = Math.abs(lat) < 4.9 ? -0.35 : -0.03
      const at = (r * wide + c) * 3
      // rock pushes out sideways too, so walls get overhangs instead of smooth ramps
      x += shape.rock * (ridged(z * 0.11, shape.y * 0.2) - 0.45) * 2.6 * -side * smooth(7, 9, Math.abs(lat))
      pos[at] = x
      pos[at + 1] = Math.max(hill.id === 'cape' ? -7 : -1e3, base + under + shape.y)
      pos[at + 2] = z
      mix[at] = shape.rock
      mix[at + 1] = shape.dirt
      mix[at + 2] = lat
    }
  }
  const height = (x, z) => {
    const f = clamp((first - z) / gap, 0, rows - 0.001)
    const r = f | 0
    const row = (n) => {
      const o = n * wide
      let c = 0
      while (c < wide - 2 && pos[(o + c + 1) * 3] < x) c++
      const a = (o + c) * 3
      return lerp(pos[a + 1], pos[a + 4], clamp((x - pos[a]) / (pos[a + 3] - pos[a] || 1)))
    }
    return lerp(row(r), row(r + 1), f - r)
  }
  const whole = new T.BufferGeometry()
  whole.setAttribute('position', new T.BufferAttribute(pos, 3))
  whole.setAttribute('mixing', new T.BufferAttribute(mix, 3))
  const faces = (r0, r1) => {
    const index = []
    for (let r = r0; r < r1; r++) for (let c = 0; c < wide - 1; c++) { const a = r * wide + c; index.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide) }
    return index
  }
  whole.setIndex(faces(0, rows))
  whole.computeVertexNormals()
  const pieces = []
  for (let r = 0; r < rows; r += 40) {
    const g = new T.BufferGeometry()
    for (const n of ['position', 'mixing', 'normal']) g.setAttribute(n, whole.attributes[n])
    g.setIndex(faces(r, Math.min(rows, r + 40)))
    const a = r * wide * 3
    const b = Math.min(rows, r + 40) * wide * 3 + wide * 3
    const box = new T.Box3().setFromArray(pos.subarray(a, b))
    g.boundingBox = box
    g.boundingSphere = box.getBoundingSphere(new T.Sphere())
    pieces.push(g)
  }
  return { pieces, height }
}

function groundMaterial(tex, hill) {
  const wood = hill.id === 'giants'
  const cut = hill.id === 'cut'
  const m = new T.MeshStandardMaterial({ roughness: 0.96 })
  m.userData.key = hill.id
  return patch(m, (shader) => {
    Object.assign(shader.uniforms, {
      softMap: { value: wood ? tex.litter : tex.straw }, softBump: { value: wood ? tex.litter_n : tex.straw_n },
      dirtMap: { value: tex.dirt }, dirtBump: { value: tex.dirt_n }, rockMap: { value: tex.strata }, rockBump: { value: tex.strata_n },
      softTint: { value: new T.Color(wood ? '#a3917a' : cut ? '#dcc39a' : '#dcc290') }, rockTint: { value: new T.Color(cut ? '#ffd9b8' : '#c4ab92').multiplyScalar(cut ? 2.3 : 1.35) },
    })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mixing; varying vec3 vMix, vAt, vUpN;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvMix = mixing; vAt = position; vUpN = normal;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMix, vAt, vUpN; uniform sampler2D softMap, softBump, dirtMap, dirtBump, rockMap, rockBump; uniform vec3 softTint, rockTint;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      vec3 bumpAll; float rockAmount;`)
      .replace('#include <map_fragment>', `
        vec3 wn = normalize(vUpN); vec2 g = vAt.xz; float macro = n2(g * 0.045) * 0.6 + n2(g * 0.21) * 0.4;
        rockAmount = smoothstep(0.35, 0.62, vMix.x * 0.75 + (1.0 - wn.y) * 0.9 - 0.12 + (n2(g * 0.6) - 0.5) * 0.35);
        float dirt = smoothstep(0.3, 0.7, vMix.y * 0.9 + (n2(g * 0.8) - 0.5) * 0.6 + (macro - 0.62) * 0.9);
        vec3 soft = mix(texture2D(softMap, g * 0.31).rgb, texture2D(softMap, g.yx * 0.077 + 0.3).rgb, 0.42) * softTint * (0.72 + macro * 0.62);
        vec3 earth = mix(texture2D(dirtMap, g * 0.36).rgb, texture2D(dirtMap, g.yx * 0.09).rgb, 0.4); earth = mix(vec3(dot(earth, vec3(0.333))), earth, 0.66);
        vec3 w = pow(abs(wn), vec3(5.0)); w /= w.x + w.y + w.z;
        vec2 rx = vAt.zy * vec2(0.17, 0.17), rz = vAt.xy * vec2(0.17, 0.17), ry = g * 0.14;
        vec3 stone = (texture2D(rockMap, rx).rgb * w.x + texture2D(rockMap, rz).rgb * w.z + texture2D(rockMap, ry).rgb * w.y) * mix(texture2D(rockMap, rx * 0.21 + 0.4).rgb * 2.1, vec3(1.0), 0.45); stone = mix(vec3(dot(stone, vec3(0.333))), stone, ${cut ? "0.58" : "0.42"}) * rockTint;
        vec3 ground = mix(mix(soft, earth, dirt), stone, rockAmount);
        bumpAll = mix(mix(texture2D(softBump, g * 0.31).xyz, texture2D(dirtBump, g * 0.36).xyz, dirt), texture2D(rockBump, rx).xyz * w.x + texture2D(rockBump, rz).xyz * w.z + texture2D(rockBump, ry).xyz * w.y, rockAmount) * 2.0 - 1.0;
        diffuseColor.rgb = ground;`)
      .replace('#include <normal_fragment_maps>', `{ vec3 up = abs(wn.y) > 0.75 ? vec3(0.0, 0.0, -1.0) : vec3(0.0, 1.0, 0.0); vec3 tx = normalize(cross(up, wn)), ty = cross(wn, tx); vec3 n = normalize(wn * max(bumpAll.z, 0.2) + (tx * bumpAll.x + ty * bumpAll.y) * mix(1.1, 1.7, rockAmount)); normal = normalize((viewMatrix * vec4(n, 0.0)).xyz); }`)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * uSunColor * (1.0 - rockAmount) * pow(max(dot(normalize(-vViewPosition), uSunView), 0.0), 4.0) * 0.55;\n#include <opaque_fragment>`)
      .replace('void main() {', 'uniform vec3 uSunView, uSunColor;\nvoid main() {')
  })
}

// ---------------------------------------------------------------- asphalt, with paint, cracks and patches drawn by the shader

function buildAsphalt(road) {
  const across = [-4.75, -3.9, -2, 0, 2, 3.9, 4.75]
  const pos = []
  const uv = []
  const index = []
  const p = new T.Vector3()
  for (let n = 0; n < road.count; n++) {
    across.forEach((lat) => {
      road.at(n * STEP, lat, p)
      pos.push(p.x, p.y - (Math.abs(lat) > 4.5 ? 0.06 : 0) - Math.abs(lat) * 0.008, p.z)
      uv.push(lat, n * STEP)
    })
    if (n) for (let c = 0; c < across.length - 1; c++) { const a = (n - 1) * across.length + c; index.push(a, a + 1, a + across.length, a + 1, a + across.length + 1, a + across.length) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function asphaltMaterial(tex) {
  return patch(new T.MeshStandardMaterial({ roughness: 0.78 }), (shader) => {
    Object.assign(shader.uniforms, { stoneMap: { value: tex.asphalt }, stoneBump: { value: tex.asphalt_n }, dirtMap: { value: tex.dirt } })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRoad; varying vec3 vAt;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvRoad = uv; vAt = position;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vRoad; varying vec3 vAt; uniform sampler2D stoneMap, stoneBump, dirtMap;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float line(float at, float half1){ float w = fwidth(vRoad.x) * 0.75; return smoothstep(half1 + w, half1 - w, abs(vRoad.x - at)); }
      float paint, gritty; vec3 stoneN;`)
      .replace('#include <map_fragment>', `
        vec2 r = vRoad; float macro = n2(r * vec2(0.5, 0.06)), fine = n2(r * vec2(3.0, 1.4));
        vec3 c = mix(texture2D(stoneMap, r * 0.42).rgb, texture2D(stoneMap, r.yx * 0.117 + 0.37).rgb, 0.4); c = mix(vec3(dot(c, vec3(0.333))), c, 0.5) * vec3(1.06, 0.975, 0.86);
        c = pow(c * 1.9, vec3(1.35)) * (0.36 + macro * 0.2);
        float lane = abs(abs(r.x) - 1.85); c *= 1.0 - 0.2 * exp(-pow((lane - 0.75) / 0.34, 2.0)) - 0.1 * exp(-pow(lane / 0.3, 2.0));
        float slab = step(0.8, h2(vec2(floor(r.y / 17.0), step(0.0, r.x)))); float inSlab = slab * step(0.25, abs(r.x)) * smoothstep(3.5, 3.4, abs(r.x)); c *= 1.0 - inSlab * 0.24;
        float wander = (n2(vec2(r.y * 0.09, 3.0)) - 0.5) * 6.0 + (n2(vec2(r.y * 0.9, 8.0)) - 0.5) * 0.5 + (n2(vec2(r.y * 4.0, 5.0)) - 0.5) * 0.09, w = fwidth(r.x);
        float crack = smoothstep(0.045 + w, 0.02, abs(r.x - wander)) * step(0.52, n2(vec2(r.y * 0.025, 4.0)));
        float across1 = fract(r.y / 23.0 + h2(vec2(floor(r.y / 23.0), 7.0)) * 0.2) * 23.0 + (n2(r * vec2(0.9, 0.2)) - 0.5) * 1.6; crack = max(crack, smoothstep(0.06, 0.03, abs(across1 - 9.0)) * step(0.45, h2(vec2(floor(r.y / 23.0), 2.0))));
        c = mix(c, vec3(0.018), crack * 0.85);
        float wear = smoothstep(0.18, 0.52, texture2D(stoneMap, r * 0.8).g * 0.55 + fine * 0.5 + macro * 0.15);
        float yellow = max(line(-0.14, 0.055), line(0.14, 0.055)), white = max(line(-${LANE.toFixed(2)}, 0.06), line(${LANE.toFixed(2)}, 0.06));
        c = mix(c, vec3(0.62, 0.35, 0.045), yellow * wear * 0.92); c = mix(c, vec3(0.6, 0.58, 0.53), white * wear * 0.9); paint = max(yellow, white) * wear;
        float edge = abs(r.x) + (n2(r * vec2(1.6, 0.7)) - 0.5) * 0.9 + (fine - 0.5) * 0.35; gritty = smoothstep(4.0, 4.55, edge) + smoothstep(3.4, 4.4, edge) * 0.35 * fine; gritty = min(gritty, 1.0);
        vec3 earth = texture2D(dirtMap, vAt.xz * 0.36).rgb; c = mix(c, mix(vec3(dot(earth, vec3(0.333))), earth, 0.66) * 0.95, gritty);
        stoneN = texture2D(stoneBump, r * 0.42).xyz * 2.0 - 1.0;
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.56 + macro * 0.2, 0.42, paint), 0.95, gritty);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(stoneN.x, 0.0, -stoneN.y, 0.0)).xyz * 0.55);')
  })
}

// ---------------------------------------------------------------- sea and far land

function buildSea(road) {
  const g = new T.PlaneGeometry(16000, 16000, 1, 1).rotateX(-Math.PI / 2)
  const sea = new T.Mesh(g, new T.ShaderMaterial({
    fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime: shared.time, uSun: shared.sun, uHaze: shared.haze, uHazeSun: shared.hazeSun, uHazeDepth: shared.hazeDepth, sky: shared.sky, turn: shared.skyTurn },
    vertexShader: `${T.ShaderChunk.fog_pars_vertex}
      varying vec3 at; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); at = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      ${T.ShaderChunk.fog_vertex}
      }`,
    fragmentShader: `uniform float uTime; varying vec3 at;
      ${T.ShaderChunk.fog_pars_fragment}
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 nd(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.0-2.0*f), du = 6.0*f*(1.0-f); float a = h2(i), b = h2(i+vec2(1,0)), c = h2(i+vec2(0,1)), d = h2(i+vec2(1,1)); return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y, du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx)); }
      void main(){
        vec3 v = cameraPosition - at; float far = length(v); v /= far; vec2 slope = vec2(0.0), p = at.xz; float size = 0.055, tall = 1.0;
        for (int i = 0; i < 6; i++) { float keep = smoothstep(1.6, 0.4, size * far * 0.004); slope += nd(p * size + vec2(uTime * 0.35, uTime * 0.22) * (float(i) * 0.4 + 1.0)).yz * tall * keep; p = mat2(0.8, -0.6, 0.6, 0.8) * p; size *= 2.1; tall *= 0.72; }
        float rough = smoothstep(100.0, 2500.0, far); vec3 n = normalize(vec3(-slope.x * 0.075, 1.0, -slope.y * 0.075));
        float f = 0.03 + 0.97 * pow(1.0 - max(dot(v, n), 0.0), 5.0); vec3 r = reflect(-v, n); r.y = abs(r.y);
        vec3 sky = mix(vec3(0.24, 0.36, 0.5), hazeColor(r), exp(-r.y * 4.0));
        float s = max(dot(r, uSun), 0.0), glint = pow(s, mix(420.0, 60.0, rough)) * mix(26.0, 2.6, rough) + pow(s, 14.0) * 0.32;
        vec3 deep = vec3(0.012, 0.055, 0.075);
        gl_FragColor = vec4(mix(deep, sky, clamp(f * 1.1, 0.0, 0.92)) + vec3(1.0, 0.78, 0.5) * glint, 1.0);
        ${T.ShaderChunk.fog_fragment}
      }`,
  }))
  sea.position.set(-3000, 0, road.z[road.count - 1] / 2)
  return sea
}

function buildFar(hill, road, tex) {
  const cells = 230
  const size = 9600
  const cx = hill.id === 'cape' ? 1500 : 0
  const cz = road.z[road.count - 1] * 0.75
  const pos = []
  const mix = []
  const index = []
  const roadAt = (z) => { let a = 0; let b = road.count - 1; while (b - a > 1) { const m = (a + b) >> 1; if (road.z[m] > z) a = m; else b = m } return a }
  for (let r = 0; r <= cells; r++) for (let c = 0; c <= cells; c++) {
    // finer in the middle, coarser far out
    const u = (c / cells) * 2 - 1
    const v = (r / cells) * 2 - 1
    const x = cx + Math.sign(u) * Math.abs(u) ** 1.5 * size
    const z = cz + Math.sign(v) * Math.abs(v) ** 1.3 * size * 0.8
    const n = roadAt(z)
    const past = Math.max(0, road.z[road.count - 1] - z)
    const off = Math.hypot(x - road.x[n], past * 0.9, Math.max(0, z - road.z[0]))
    const rise = ridged(x * 0.00052 + hill.seed, z * 0.00052, 6)
    let y
    if (hill.id === 'cape') {
      const coast = road.x[n] - 150 + (fbm(z * 0.00042 + 2, 5, 3) - 0.42) * 2700 * smooth(100, 1700, past) - smooth(1200, 5200, past) * 900
      const inland = x - coast
      y = smooth(-40, 330, inland) * 60 + smooth(100, 2600, inland) * (rise * 1050 - 120) - smooth(60, -160, inland) * 60
      y = lerp(road.y[n] - 90, y, smooth(170, 520, off))
    } else {
      y = road.y[n] + (rise * 760 - 270) * smooth(260, 2200, off) + (hill.id === 'cut' ? 26 : 10) * smooth(240, 420, off) - 40 * smooth(300, 170, off)
    }
    pos.push(x, y, z)
    mix.push(smooth(0.5, 0.75, ridged(x * 0.004, z * 0.004)) * 0.6, 0, 0)
  }
  for (let r = 0; r < cells; r++) for (let c = 0; c < cells; c++) { const a = r * (cells + 1) + c; index.push(a, a + cells + 1, a + 1, a + 1, a + cells + 1, a + cells + 2) }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('mixing', new T.Float32BufferAttribute(mix, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const wood = hill.id === 'giants'
  const m = new T.MeshStandardMaterial({ roughness: 1 })
  m.userData.key = 'far' + hill.id
  patch(m, (shader) => {
    shader.uniforms.softMap = { value: tex.straw }
    shader.uniforms.tint = { value: new T.Color(wood ? '#1d2717' : '#a08454') }
    shader.uniforms.scrub = { value: new T.Color(wood ? '#141d12' : '#6a6038') }
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vUpN;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvAt = position; vUpN = normal;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt, vUpN; uniform sampler2D softMap; uniform vec3 tint, scrub;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `vec2 g = vAt.xz; float a = n2(g * 0.004) * 0.5 + n2(g * 0.017) * 0.3 + n2(g * 0.07) * 0.2; float steep = 1.0 - normalize(vUpN).y;
        diffuseColor.rgb = mix(tint * (0.55 + a * 0.8), scrub, smoothstep(0.5, 0.66, a + n2(g * 0.13) * 0.22 - 0.1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.145, 0.1), smoothstep(0.22, 0.5, steep)); diffuseColor.rgb *= 0.7 + texture2D(softMap, g * 0.01).g * 0.7;`)
  })
  return new T.Mesh(g, m)
}

// ---------------------------------------------------------------- plants and stones

const SUN_THROUGH = `vec3 seeN = normalize(vViewPosition); float through = pow(max(dot(-seeN, uSunView), 0.0), 3.0);
  outgoingLight += diffuseColor.rgb * uSunColor * (through * THROUGH + 0.12) * throughShade;\n#include <opaque_fragment>`

function leafy(material, through = 2.2, sway = 0.02) {
  material.userData.key = `leaf${through}${sway}`
  material.side = T.DoubleSide
  material.alphaTest = 0.42
  material.transparent = false
  material.roughness = 0.75
  material.normalMap = null
  material.color.set('#fff')
  return patch(material, (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n vec3 stand = instanceMatrix[3].xyz;\n#else\n vec3 stand = vec3(0.0);\n#endif\n transformed.xz += vec2(sin(uTime * 1.7 + stand.x + position.y * 0.9 + position.x), cos(uTime * 1.3 + stand.z + position.z)) * ${sway.toFixed(3)} * max(position.y, 0.0);`)
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec3 uSunView, uSunColor;\nvoid main() {')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <opaque_fragment>', `float throughShade = clamp(dot(reflectedLight.directDiffuse, vec3(1.0)) * 1.4 / max(dot(diffuseColor.rgb, vec3(1.0)), 0.05) + 0.3, 0.0, 1.0);\n${SUN_THROUGH.replace('THROUGH', through.toFixed(2))}`)
  })
}

function strawTuft(seed, blades, tall, wide) {
  const random = seeded(seed)
  const pos = []
  const tip = []
  const index = []
  for (let b = 0; b < blades; b++) {
    const a = random() * 6.283
    const r = Math.sqrt(random()) * wide
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    const h = tall * lerp(0.5, 1, random())
    const lean = lerp(0.1, 0.55, random()) * h
    const turn = a + (random() - 0.5) * 2
    const dx = Math.cos(turn) * lean
    const dz = Math.sin(turn) * lean
    const w = lerp(0.006, 0.012, random())
    const px = -Math.sin(turn + random()) * w
    const pz = Math.cos(turn + random()) * w
    const o = pos.length / 3
    pos.push(x - px, 0, z - pz, x + px, 0, z + pz, x - px * 0.8 + dx * 0.35, h * 0.55, z - pz * 0.8 + dz * 0.35, x + px * 0.8 + dx * 0.35, h * 0.55, z + pz * 0.8 + dz * 0.35, x + dx, h, z + dz)
    tip.push(0, 0, 0.55, 0.55, 1)
    index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('tip', new T.Float32BufferAttribute(tip, 1))
  g.setAttribute('normal', new T.Float32BufferAttribute(tip.flatMap(() => [0, 1, 0]), 3))
  g.setIndex(index)
  return g
}

function strawMaterial(hill) {
  const green = hill.id === 'giants'
  const m = new T.MeshStandardMaterial({ roughness: 0.8, side: T.DoubleSide })
  m.userData.key = 'straw' + hill.id
  return patch(m, (shader) => {
    shader.uniforms.low = { value: new T.Color(green ? '#26331a' : '#5e4524') }
    shader.uniforms.high = { value: new T.Color(green ? '#68793c' : '#d9b06a') }
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float tip; varying float vTip, vTone; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vec3 stand = instanceMatrix[3].xyz; vTip = tip; vTone = fract(sin(dot(stand.xz, vec2(12.9, 78.2))) * 43758.5);
        float gust = sin(uTime * 2.1 + stand.x * 0.35 + stand.z * 0.22) * 0.5 + sin(uTime * 5.3 + stand.x * 1.9) * 0.2 + 0.4; transformed.xz += vec2(0.16, 0.1) * gust * tip * tip;`)
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec3 uSunView, uSunColor, low, high; varying float vTip, vTone;\nvoid main() {')
      .replace('#include <map_fragment>', 'diffuseColor.rgb = mix(low, high, vTip * 0.85 + 0.1) * (0.7 + vTone * 0.55);')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <opaque_fragment>', `float throughShade = clamp(dot(reflectedLight.directDiffuse, vec3(1.0)) * 1.6 / max(dot(diffuseColor.rgb, vec3(1.0)), 0.05), 0.0, 1.0) * vTip;\n${SUN_THROUGH.replace('THROUGH', '1.7')}`)
  })
}

/** A photo of a model from the side, shown instead of it when it is far away. */
function picture(renderer, model) {
  const box = new T.Box3().setFromObject(model)
  const w = Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)
  const h = box.max.y
  const target = new T.WebGLRenderTarget(256, 256, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 4 })
  const scene = new T.Scene()
  const kept = new Map()
  model.traverse((o) => { if (o.isMesh) { kept.set(o, o.material); o.material = new T.MeshBasicMaterial({ map: o.material.map, side: T.DoubleSide, alphaTest: 0.4, fog: false, color: '#c8c8c8' }) } })
  scene.add(model)
  const camera = new T.OrthographicCamera(-w, w, h, 0, -200, 200)
  renderer.setRenderTarget(target)
  renderer.setClearColor('#3a3a20', 0)
  renderer.clear()
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  kept.forEach((m, o) => { o.material = m })
  scene.remove(model)
  const card = new T.PlaneGeometry(w * 2, h).translate(0, h / 2, 0)
  const cross = card.clone().rotateY(Math.PI / 2)
  const g = new T.BufferGeometry()
  const join = (n, size) => g.setAttribute(n, new T.BufferAttribute(Float32Array.from([...card.attributes[n].array, ...cross.attributes[n].array]), size))
  join('position', 3)
  join('uv', 2)
  g.setAttribute('normal', new T.Float32BufferAttribute(Array.from({ length: 8 }, () => [0, 1, 0]).flat(), 3))
  g.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5])
  const m = leafy(new T.MeshStandardMaterial({ map: target.texture }), 1.1, 0)
  m.alphaTest = 0.3
  return [{ geometry: g, material: m }]
}

const parts = (model) => { const list = []; model.updateMatrixWorld(true); model.traverse((o) => { if (o.isMesh) list.push({ geometry: o.geometry, material: o.material, matrix: o.matrixWorld }) }); return list }

/** A redwood: a fluted trunk with flat boughs high up. */
function giant(seed, tex, materials) {
  const random = seeded(seed)
  const tall = lerp(34, 46, random())
  const r0 = lerp(0.95, 1.7, random())
  const pos = []
  const uv = []
  const index = []
  const around = 26
  const rings = [0, 0.4, 1, 2, 3.6, 6, 10, 16, 24, tall]
  rings.forEach((y, n) => {
    const r = r0 * (1 + 0.75 * Math.exp(-y * 0.75)) * lerp(1, 0.22, (y / tall) ** 1.1)
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * 6.28318
      const flute = 1 + 0.07 * Math.sin(a * 9 + seed) + 0.05 * Math.sin(a * 5 + seed * 2 + y * 0.05) + 0.16 * Math.exp(-y * 0.8) * Math.sin(a * 6 + seed)
      pos.push(Math.cos(a) * r * flute, y - 0.6, Math.sin(a) * r * flute)
      uv.push((i / around) * Math.max(2, Math.round(r0 * 2.6)), y / 2.6)
    }
    if (n) for (let i = 0; i < around; i++) { const a = (n - 1) * (around + 1) + i; index.push(a, a + around + 1, a + 1, a + 1, a + around + 1, a + around + 2) }
  })
  const trunk = new T.BufferGeometry()
  trunk.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  trunk.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  trunk.setIndex(index)
  trunk.computeVertexNormals()
  const bp = []
  const bn = []
  const bu = []
  const bi = []
  const at = new T.Object3D()
  const v = new T.Vector3()
  for (let n = 0; n < 92; n++) {
    const f = random() ** 0.75
    const y = lerp(tall * 0.3, tall * 1.02, f)
    const long = lerp(7.4, 2.2, f) * lerp(0.75, 1.15, random())
    const a = random() * 6.283
    at.position.set(0, y, 0)
    at.rotation.set(0, a, -Math.PI / 2 - lerp(0.35, -0.3, f) - random() * 0.2, 'YZX')
    at.rotateY(random() * 6.283)
    at.updateMatrix()
    const o = bp.length / 3
    for (const [x, h, tu, tv] of [[-0.5, 0, 0, 0], [0.5, 0, 1, 0], [0.5, 1, 1, 1], [-0.5, 1, 0, 1]]) {
      v.set(x * long, h * long, 0).applyMatrix4(at.matrix)
      bp.push(v.x, v.y, v.z)
      const l = Math.hypot(v.x, v.z) || 1
      bn.push((v.x / l) * 0.6, 0.75, (v.z / l) * 0.6)
      bu.push(tu, tv)
    }
    bi.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  const boughs = new T.BufferGeometry()
  boughs.setAttribute('position', new T.Float32BufferAttribute(bp, 3))
  boughs.setAttribute('normal', new T.Float32BufferAttribute(bn, 3))
  boughs.setAttribute('uv', new T.Float32BufferAttribute(bu, 2))
  boughs.setIndex(bi)
  return [{ geometry: trunk, material: materials.bark }, { geometry: boughs, material: materials.bough }]
}

// ---------------------------------------------------------------- cars, poles, signs and rails

function wagon(colour) {
  const paint = new T.MeshPhysicalMaterial({ color: colour, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 })
  const glass = new T.MeshPhysicalMaterial({ color: '#0c1114', roughness: 0.06, metalness: 0.2, clearcoat: 1 })
  const chrome = new T.MeshStandardMaterial({ color: '#d8d8d8', metalness: 1, roughness: 0.22 })
  const black = new T.MeshStandardMaterial({ color: '#0b0b0b', roughness: 0.8 })
  const lamp = new T.MeshStandardMaterial({ color: '#fff', emissive: '#ffe6b8', emissiveIntensity: 9 })
  const red = new T.MeshStandardMaterial({ color: '#400', emissive: '#ff1a0c', emissiveIntensity: 0.45 })
  for (const m of [paint, glass, chrome, black, lamp, red]) patch(m)
  const L = 4.7
  const half = 0.9
  // cross-sections from nose (-z) to tail, each a half outline from the bottom to the top middle
  const loft = (stations, outline) => {
    const pos = []
    const index = []
    let n = 0
    stations.forEach((z) => { const h = outline(z); const ring = [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; n = ring.length; ring.forEach(([x, y]) => pos.push(x, y, z)) })
    for (let s = 0; s < stations.length - 1; s++) for (let i = 0; i < n; i++) { const a = s * n + i; const b = s * n + ((i + 1) % n); index.push(a, a + n, b, b, a + n, b + n) }
    for (const end of [0, stations.length - 1]) { const c = pos.length / 3; let y = 0; for (let i = 0; i < n; i++) y += pos[(end * n + i) * 3 + 1] / n; pos.push(0, y, stations[end]); for (let i = 0; i < n; i++) { const a = end * n + i; const b = end * n + ((i + 1) % n); index.push(...(end ? [c, b, a] : [c, a, b])) } }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  const axles = [-1.42, 1.38]
  const zs = Array.from({ length: 41 }, (_, i) => -L / 2 + (L * i) / 40)
  for (const a of axles) for (let t = -1; t <= 1; t += 0.2) zs.push(a + t * 0.4)
  zs.sort((a, b) => a - b)
  const body = loft(zs, (z) => {
    const u = Math.abs(z) / (L / 2)
    const w = half * (1 - 0.1 * smooth(0.72, 1, u)) * lerp(0.93, 1, Math.sqrt(clamp((1 - u) / 0.05)))
    const top = 0.93 - 0.1 * smooth(-1, -L / 2, z) + 0.02 * smooth(0, 2, z)
    const low = 0.3 + 0.08 * smooth(0.82, 1, u)
    let arch = 0
    for (const a of axles) { const d = Math.abs(z - a); if (d < 0.4) arch = Math.max(arch, 0.33 + Math.sqrt(0.16 - d * d)) }
    const by = Math.max(low, arch)
    return [[0, low], [w * 0.7, low], [w * 0.96, by + 0.01], [w, Math.max(by + 0.05, 0.5)], [w * 1.01, Math.max(by + 0.07, 0.68)], [w * 0.985, top - 0.07], [w * 0.93, top], [w * 0.5, top + 0.035], [0, top + 0.045]]
  })
  const cabin = (inset, lift) => loft(Array.from({ length: 19 }, (_, i) => lerp(-0.95, 2.22, i / 18)), (z) => {
    const rise = smooth(-0.98, -0.32, z) * smooth(2.36, 2.02, z)
    const top = 0.92 + 0.54 * rise + lift
    const w = half * 0.93 - inset
    return [[0, 0.9], [w, 0.9], [w * 0.985, 0.92 + (top - 0.92) * 0.4], [w * 0.88, 0.92 + (top - 0.92) * 0.93], [w * 0.5, top + 0.02], [0, top + 0.03]]
  })
  const roof = loft(Array.from({ length: 12 }, (_, i) => lerp(-0.36, 2.06, i / 11)), (z) => { const top = 0.92 + 0.54 * smooth(-0.98, -0.32, z) * smooth(2.36, 2.02, z); const w = half * 0.93; return [[0, top - 0.02], [w * 0.875, top - 0.05], [w * 0.9, top - 0.02], [w * 0.8, top + 0.03], [w * 0.45, top + 0.055], [0, top + 0.062]] })
  const car = new T.Group()
  const add = (geometry, material, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = true; car.add(m); return m }
  add(body, paint)
  add(cabin(0.012, 0), glass)
  add(roof, paint)
  const slab = (w, h, d) => new T.RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.3)
  for (const x of [-1, 1]) {
    for (const [z, w] of [[0.32, 0.07], [1.25, 0.07], [2.0, 0.12]]) { const p = add(slab(0.03, 0.55, w), paint, x * 0.795, 1.17, z); p.rotation.z = x * 0.16 }
    const a = add(slab(0.035, 0.72, 0.06), paint, x * 0.76, 1.18, -0.62); a.rotation.set(-0.86, 0, x * 0.14)
    add(new T.CylinderGeometry(0.1, 0.1, 0.05, 20).rotateX(Math.PI / 2), lamp, x * 0.63, 0.7, -L / 2 + 0.005)
    add(new T.TorusGeometry(0.105, 0.014, 8, 24), chrome, x * 0.63, 0.7, -L / 2 - 0.02)
    add(slab(0.12, 0.3, 0.05), red, x * 0.74, 0.72, L / 2 - 0.01)
    add(slab(0.03, 0.05, 3.5), chrome, x * 0.915, 0.66, 0)
    const mirror = add(slab(0.16, 0.11, 0.09), chrome, x * 0.98, 0.98, -0.52); mirror.castShadow = false
    for (const z of axles) {
      add(new T.CylinderGeometry(0.32, 0.32, 0.2, 26).rotateZ(Math.PI / 2), black, x * 0.78, 0.32, z)
      add(new T.CylinderGeometry(0.18, 0.19, 0.03, 20).rotateZ(Math.PI / 2), chrome, x * 0.885, 0.32, z)
    }
  }
  add(slab(1.04, 0.15, 0.05), black, 0, 0.7, -L / 2 + 0.005)
  for (let i = 0; i < 4; i++) add(slab(1.02, 0.012, 0.03), chrome, 0, 0.645 + i * 0.036, -L / 2 - 0.018)
  add(slab(1.78, 0.1, 0.13), chrome, 0, 0.44, -L / 2 - 0.04)
  add(slab(1.78, 0.1, 0.13), chrome, 0, 0.44, L / 2 + 0.04)
  add(new T.BoxGeometry(1.3, 0.2, 3.9), black, 0, 0.3, 0)
  return car
}

function signFace(turn) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#e59a12'
  g.fillRect(0, 0, 256, 256)
  g.strokeStyle = '#17130c'
  g.lineWidth = 7
  g.strokeRect(13, 13, 230, 230)
  g.translate(128, 128)
  g.rotate(-Math.PI / 4)
  g.scale(turn, 1)
  g.lineWidth = 21
  g.beginPath()
  g.moveTo(-12, 74)
  g.lineTo(-12, 18)
  g.quadraticCurveTo(-12, -18, 26, -34)
  g.stroke()
  g.fillStyle = '#17130c'
  g.beginPath()
  g.moveTo(58, -56)
  g.lineTo(36, -2)
  g.lineTo(10, -52)
  g.fill()
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}

// ---------------------------------------------------------------- everything together

export async function loadTextures(load, hill) {
  const names = ['asphalt', 'asphalt_n', 'dirt', 'dirt_n', 'strata', 'strata_n', 'straw', ...(hill.id === 'giants' ? ['litter', 'litter_n', 'bark', 'bark_n', 'bough'] : ['straw_n'])]
  const list = await Promise.all(names.map((n) => load.texture(n, !n.endsWith('_n'))))
  return Object.fromEntries(names.map((n, i) => [n, list[i]]))
}

const PLANTS = {
  cape: ['oak', 'twisted', 'bushA', 'bushB', 'bushC', 'dryBush', 'boulderA', 'boulderB', 'stone', 'crag'],
  giants: ['bushC', 'fern', 'boulderB', 'stone'],
  cut: ['twisted', 'bushA', 'bushC', 'dryBush', 'boulderA', 'boulderB', 'stone', 'crag'],
}

export async function buildWorld(hill, load, renderer) {
  const random = seeded(hill.seed * 13)
  const [tex, ...models] = await Promise.all([loadTextures(load, hill), ...PLANTS[hill.id].map((n) => load.model(n))])
  const kit = Object.fromEntries(PLANTS[hill.id].map((n, i) => [n, models[i]]))
  const road = buildRoad(hill)
  const group = new T.Group()
  await new Promise((r) => setTimeout(r))
  const land = buildGround(hill, road)
  const groundLook = groundMaterial(tex, hill)
  for (const g of land.pieces) { const m = new T.Mesh(g, groundLook); m.receiveShadow = true; m.castShadow = hill.id === 'cut'; group.add(m) }
  const surface = new T.Mesh(buildAsphalt(road), asphaltMaterial(tex))
  surface.receiveShadow = true
  group.add(surface, buildFar(hill, road, tex))
  if (hill.id === 'cape') group.add(buildSea(road))
  await new Promise((r) => setTimeout(r))

  // ---------- plants: the real model near the road ahead, its picture farther off
  for (const [name, model] of Object.entries(kit)) model.traverse((o) => {
    if (!o.isMesh) return
    if (o.material.alphaTest > 0) leafy(o.material, name === 'fern' ? 0.35 : hill.id === 'giants' ? 0.6 : 2.3, /oak|twisted/.test(name) ? 0.006 : 0.03)
    else { o.material.roughness = 0.9; patch(o.material) }
  })
  const SECTION = 80
  const sections = Array.from({ length: Math.ceil(road.end / SECTION) }, (_, n) => { const near = new T.Group(); const far = new T.Group(); const all = new T.Group(); group.add(near, far, all); return { s: (n + 0.5) * SECTION, near, far, all, plants: new Map() } })
  const at = new T.Object3D()
  const p = new T.Vector3()
  const clearOf = (x, z, s, room) => { for (let n = Math.max(0, ((s - 200) / STEP) | 0); n < Math.min(road.count, (s + 200) / STEP); n += 2) if ((road.x[n] - x) ** 2 + (road.z[n] - z) ** 2 < room * room) return false; return true }
  const put = (name, s, lat, size, { turn = random() * 6.283, sink = 0.05, room = EDGE + 0.6, tilt = 0 } = {}) => {
    if (s < 2 || s > road.end - 6) return
    road.at(s, lat, p)
    if (!clearOf(p.x, p.z, s, room)) return
    const y = land.height(p.x, p.z)
    if (hill.id === 'cape' && y < 1.5) return
    const steep = Math.hypot(land.height(p.x + 0.8, p.z) - y, land.height(p.x, p.z + 0.8) - y) / 0.8
    if (steep > (name === 'crag' ? 9 : /boulder|stone/.test(name) ? 0.85 : 0.75)) return
    at.position.set(p.x, y - sink * size, p.z)
    at.rotation.set(tilt * (random() - 0.5), turn, tilt * (random() - 0.5))
    at.scale.setScalar(size)
    at.updateMatrix()
    const plants = sections[Math.min(sections.length - 1, (s / SECTION) | 0)].plants
    if (!plants.has(name)) plants.set(name, [])
    plants.get(name).push(at.matrix.clone())
  }
  const scatter = (name, count, side, from, to, small, large, options, bunch = 1.8) => {
    for (let n = 0; n < count; n++) put(name, random() * road.end, (side || (random() < 0.5 ? -1 : 1)) * lerp(from, to, random() ** bunch), lerp(small, large, random()), options)
  }
  const solid = {}
  const pictures = {}
  if (hill.id === 'cape') {
    scatter('oak', 64, 1, 10, 80, 0.75, 1.2, { room: 9.5 }, 1.4)
    scatter('twisted', 60, 1, 8.5, 60, 0.8, 1.3, { room: 8 })
    scatter('twisted', 34, -1, 8.5, 18, 0.65, 1.05, { room: 8 })
    scatter('bushA', 190, 0, 7.5, 70, 0.6, 1.15)
    scatter('bushB', 220, 0, 6.8, 50, 0.6, 1.3)
    scatter('bushC', 420, 0, 6.3, 40, 0.6, 1.4)
    scatter('dryBush', 520, 0, 6.2, 34, 0.6, 1.3)
    scatter('boulderA', 90, 0, 8, 46, 0.5, 1.5, { sink: 0.25, tilt: 0.3 })
    scatter('boulderB', 170, 0, 7.4, 40, 0.5, 2, { sink: 0.2, tilt: 0.5 })
    scatter('stone', 900, 0, 5.9, 16, 0.4, 1.8, { sink: 0.03, tilt: 1 }, 2.4)
    scatter('crag', 26, 1, 20, 60, 0.45, 0.9, { sink: 1.2, room: 15 })
  } else if (hill.id === 'cut') {
    scatter('twisted', 60, 0, 17, 60, 0.7, 1.2, { room: 13 })
    scatter('bushA', 170, 0, 9, 60, 0.45, 1)
    scatter('bushC', 330, 0, 6.6, 36, 0.5, 1.2)
    scatter('dryBush', 760, 0, 6.2, 30, 0.6, 1.4)
    scatter('boulderA', 170, 0, 7.6, 22, 0.4, 1.4, { sink: 0.2, tilt: 0.5 })
    scatter('boulderB', 260, 0, 6.8, 22, 0.4, 1.8, { sink: 0.15, tilt: 0.7 })
    scatter('stone', 1500, 0, 5.7, 13, 0.4, 2, { sink: 0.02, tilt: 1 }, 2.2)
    scatter('crag', 60, 0, 13, 26, 0.35, 0.7, { sink: 1, room: 12 }, 1)
  } else {
    scatter('fern', 3400, 0, 6, 30, 0.8, 2.1, { sink: 0.02 }, 2)
    scatter('bushC', 260, 0, 6.8, 30, 0.6, 1.2)
    scatter('boulderB', 70, 0, 7, 26, 0.5, 1.5, { sink: 0.2, tilt: 0.5 })
    scatter('stone', 420, 0, 5.8, 14, 0.4, 1.4, { sink: 0.02, tilt: 1 }, 2)
    const wrap = (t) => { t.wrapS = t.wrapT = T.RepeatWrapping; return t }
    const materials = {
      bark: patch(new T.MeshStandardMaterial({ map: wrap(tex.bark), normalMap: wrap(tex.bark_n), normalScale: new T.Vector2(1.8, 1.8), roughness: 0.95, color: '#c98f6e' })),
      bough: leafy(new T.MeshStandardMaterial({ map: tex.bough }), 0.62, 0.0015),
    }
    for (let n = 0; n < 4; n++) solid['giant' + n] = giant(n * 5 + 3, tex, materials)
    for (let s = 6; s < road.end; s += 4.6) for (const side of [-1, 1]) {
      if (random() < 0.62) put('giant' + ((random() * 4) | 0), s + random() * 4, side * lerp(7.8, 15, random()), lerp(0.75, 1.15, random()), { room: 7.6, sink: 0.1 })
      put('giant' + ((random() * 4) | 0), s + random() * 4, side * lerp(15, 60, random() ** 1.3), lerp(0.8, 1.3, random()), { room: 12, sink: 0.1 })
      put('giant' + ((random() * 4) | 0), s + random() * 4, side * lerp(26, 95, random()), lerp(0.8, 1.3, random()), { room: 16, sink: 0.1 })
      if (random() < 0.6) put('giant' + ((random() * 4) | 0), s + random() * 4, side * lerp(50, 120, random()), lerp(0.9, 1.4, random()), { room: 20, sink: 0.1 })
    }
  }
  for (const [name, model] of Object.entries(kit)) {
    solid[name] = parts(model)
    if (/oak|twisted|bush/i.test(name)) pictures[name] = picture(renderer, model)
  }
  const plantMesh = (list, matrices, into, shadow) => {
    for (const { geometry, material, matrix } of list) {
      const mesh = new T.InstancedMesh(geometry, material, matrices.length)
      const m = new T.Matrix4()
      matrices.forEach((x, n) => mesh.setMatrixAt(n, matrix ? m.multiplyMatrices(x, matrix) : x))
      mesh.castShadow = shadow
      mesh.receiveShadow = shadow
      into.add(mesh)
    }
  }
  for (const section of sections) for (const [name, matrices] of section.plants) {
    const big = /oak|twisted|giant|crag|boulderA|bushA/.test(name)
    plantMesh(solid[name], matrices, name.startsWith('giant') || name === 'crag' ? section.all : section.near, big || /bushB|boulderB/.test(name))
    if (pictures[name] && /oak|twisted|bushA|bushB/.test(name)) plantMesh(pictures[name], matrices, section.far, false)
  }
  await new Promise((r) => setTimeout(r))

  // ---------- grass along the verges
  const strawLook = strawMaterial(hill)
  const tufts = [strawTuft(3, 15, 0.62, 0.17), strawTuft(8, 12, 0.42, 0.2), strawTuft(14, 11, 0.95, 0.12)]
  const thick = { cape: 1700, giants: 420, cut: 620 }[hill.id]
  const verges = []
  for (let s0 = 0; s0 < road.end - 30; s0 += 30) {
    const lists = tufts.map(() => [])
    for (let n = 0; n < thick; n++) {
      const s = s0 + random() * 30
      const side = random() < 0.5 ? -1 : 1
      const lat = side * (4.75 + random() ** 2.1 * (hill.id === 'cape' ? 26 : 13))
      road.at(s, lat, p)
      const clump = fbm(p.x * 0.16, p.z * 0.16, 3)
      if (clump < 0.36 + 0.2 * smooth(7, 4.7, Math.abs(lat))) continue
      if (hill.id === 'cut' && landShape(hill, lat, p.x, p.z, s).rock > 0.4) continue
      at.position.set(p.x, land.height(p.x, p.z) - 0.02, p.z)
      at.rotation.set(0, random() * 6.283, 0)
      const size = lerp(0.55, 1.35, random()) * lerp(0.7, 1.25, smooth(4.7, 9, Math.abs(lat)))
      at.scale.set(size * 1.3, size, size * 1.3)
      at.updateMatrix()
      lists[random() < 0.45 ? 0 : random() < 0.7 ? 1 : 2].push(at.matrix.clone())
    }
    const verge = new T.Group()
    lists.forEach((l, n) => { if (l.length) plantMesh([{ geometry: tufts[n], material: strawLook }], l, verge, false) })
    verge.children.forEach((m) => { m.receiveShadow = true })
    group.add(verge)
    verges.push({ s: s0 + 15, verge })
  }

  // ---------- poles with wires, bend signs, rails
  const wood = patch(new T.MeshStandardMaterial({ color: '#5b4636', roughness: 0.95 }))
  const steel = patch(new T.MeshStandardMaterial({ color: '#8d8f90', roughness: 0.42, metalness: 0.85, side: T.DoubleSide }))
  const mesh = (g, m, shadow = true) => { const x = new T.Mesh(g, m); x.castShadow = shadow; x.receiveShadow = true; return x }
  if (hill.id === 'cape') {
    const tops = []
    for (let s = 24; s < road.end - 20; s += 46) {
      road.at(s, 9.6, p)
      if (!clearOf(p.x, p.z, s, 8)) { tops.push(null); continue }
      const pole = new T.Group()
      pole.position.set(p.x, land.height(p.x, p.z) - 0.4, p.z)
      pole.rotation.y = -road.heading(s)
      const mast = mesh(new T.CylinderGeometry(0.11, 0.17, 9.6, 9), wood)
      mast.position.y = 4.8
      const arm = mesh(new T.BoxGeometry(2.4, 0.13, 0.11), wood)
      arm.position.y = 8.9
      pole.add(mast, arm)
      for (const x of [-1.05, -0.35, 0.35, 1.05]) { const cup = mesh(new T.CylinderGeometry(0.035, 0.06, 0.17, 8), steel, false); cup.position.set(x, 9.05, 0); pole.add(cup) }
      group.add(pole)
      pole.updateMatrixWorld()
      tops.push([-1.05, -0.35, 0.35, 1.05].map((x) => new T.Vector3(x, 9.14, 0).applyMatrix4(pole.matrixWorld)))
    }
    const wire = patch(new T.MeshBasicMaterial({ color: '#141210' }))
    tops.forEach((a, n) => { const b = tops[n + 1]; if (a && b) a.forEach((from, i) => {
      const middle = from.clone().lerp(b[i], 0.5)
      middle.y -= 1.5
      group.add(new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(from, middle, b[i]), 14, 0.014, 4), wire))
    }) })
  }
  const faces = { '-1': patch(new T.MeshStandardMaterial({ map: signFace(-1), roughness: 0.5, emissive: '#e59a12', emissiveIntensity: 0.06 })), 1: patch(new T.MeshStandardMaterial({ map: signFace(1), roughness: 0.5, emissive: '#e59a12', emissiveIntensity: 0.06 })) }
  let quiet = 0
  for (let s = START; s < hill.finish; s += STEP) {
    quiet += STEP
    if (quiet < 150 || Math.abs(road.curve(s)) > 0.003 || Math.abs(road.curve(s + 52)) < 0.009) continue
    quiet = 0
    const sign = new T.Group()
    road.at(s, 5.7, p)
    sign.position.set(p.x, land.height(p.x, p.z) - 0.1, p.z)
    sign.rotation.y = -road.heading(s)
    const post = mesh(new T.CylinderGeometry(0.035, 0.035, 2.5, 8), steel)
    post.position.y = 1.25
    const plate = mesh(new T.BoxGeometry(0.78, 0.78, 0.02), [steel, steel, steel, steel, faces[Math.sign(road.curve(s + 52))], steel])
    plate.position.set(0, 2.45, 0.05)
    plate.rotation.z = Math.PI / 4
    sign.add(post, plate)
    group.add(sign)
  }
  const railSide = -1
  for (let s = START; s < road.end - 40; s += STEP) {
    const outer = hill.id === 'cape' ? road.curve(s) > 0.0065 : hill.id === 'cut' ? road.curve(s) > 0.008 && landShape(hill, -30, 0, 0, s).y < 0 : false
    if (!outer) continue
    let to = s
    while (to < road.end - 40 && road.curve(to) > 0.004) to += STEP
    const pos = []
    const index = []
    const outline = [[0, 0.44], [0.05, 0.5], [0, 0.56], [0, 0.6], [0.05, 0.66], [0, 0.74]]
    let row = 0
    for (let a = s - 16; a <= to + 16; a += STEP, row++) {
      for (const [d, h] of outline) { road.at(a, railSide * (5.15 - d), p); pos.push(p.x, p.y + h, p.z) }
      if (row) for (let c = 0; c < outline.length - 1; c++) { const o = (row - 1) * outline.length + c; index.push(o, o + 1, o + outline.length, o + 1, o + outline.length + 1, o + outline.length) }
      if (row % 2 === 0) { const post = mesh(new T.BoxGeometry(0.1, 0.9, 0.14), wood); road.at(a, railSide * 5.27, post.position); post.position.y += 0.28; post.rotation.y = -road.heading(a); group.add(post) }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    group.add(mesh(g, steel))
    s = to + 30
  }
  // the finish: a painted band across the road
  const band = document.createElement('canvas')
  band.width = 512
  band.height = 64
  const pen = band.getContext('2d')
  for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) { pen.fillStyle = (x + y) % 2 ? '#e8e4da' : '#15151a'; pen.fillRect(x * 16, y * 16, 16, 16) }
  const checks = new T.CanvasTexture(band)
  checks.colorSpace = T.SRGBColorSpace
  const line = new T.Mesh(new T.PlaneGeometry(LANE * 2, 1).rotateX(-Math.PI / 2), patch(new T.MeshStandardMaterial({ map: checks, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3 })))
  road.at(hill.finish, 0, line.position)
  line.position.y += 0.015
  line.rotation.order = 'YXZ'
  line.rotation.set(-Math.atan(road.slope(hill.finish)), -road.heading(hill.finish), 0)
  line.receiveShadow = true
  group.add(line)

  group.updateMatrixWorld(true)
  group.traverse((o) => { o.matrixAutoUpdate = false })
  /** Shows real plants near the rider and pictures of them farther away. */
  function show(s) {
    for (const x of sections) { const d = x.s - s; x.near.visible = d > -90 && d < 170; x.far.visible = !x.near.visible && d > -200 && d < 1500; x.all.visible = d > -130 && d < 620 }
    for (const x of verges) { const d = x.s - s; x.verge.visible = d > -32 && d < 150 }
  }
  return { hill, road, group, height: land.height, show }
}

export const makeCars = () => ['#5d6d74', '#8c2f22', '#c8b694', '#2f4a3e', '#d8d4ca'].map(wagon)
