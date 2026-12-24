(() => {
  'use strict'

  // Distances are metres along the road ("s") and to its right ("lat"). The road always
  // heads towards -z, so it can never cross itself.
  const STEP = 2
  const HALF_ROAD = 5
  const START = 46
  const FINISH = 2100
  const ROAD_END = 2320
  const EDGE = 7

  const $ = (id) => document.getElementById(id)
  const game = $('game')
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const lerp = (a, b, t) => a + (b - a) * t
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
  const ease = (from, to, rate, dt) => lerp(from, to, 1 - Math.exp(-rate * dt))
  const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const bumps = (x, z) => Math.sin(x * 0.071 + z * 0.043) * 0.5 + Math.sin(x * 0.031 - z * 0.057 + 2) * 0.7 + Math.sin(x * 0.17 + z * 0.13) * 0.18

  // ---------------------------------------------------------------- choices

  const HILLS = [
    { id: 'bay', name: 'Shell Bay', note: 'By the sea', seed: 11, bend: [46, 84], turn: 0.85, sky: ['#3f7fc0', '#ffb46b'], fog: '#f7b483', glow: '#ffe0a0', sun: '#ffc07a', shade: '#8fa6d8', land: ['#a9b34d', '#d9b45e'], rock: '#b98a68', rail: '#fff1dc' },
    { id: 'woods', name: 'Firefly Woods', note: 'Tall, tall trees', seed: 27, bend: [38, 70], turn: 1.0, sky: ['#4b63a8', '#ff9f86'], fog: '#d9a093', glow: '#ffd09a', sun: '#ffb27c', shade: '#8f9ad6', land: ['#5c8a4a', '#87994a'], rock: '#7d7480', rail: '#a86f45' },
    { id: 'canyon', name: 'Copper Canyon', note: 'Big red rocks', seed: 43, bend: [32, 60], turn: 1.1, sky: ['#5a5fae', '#ff8d5c'], fog: '#ee9a72', glow: '#ffd596', sun: '#ffae66', shade: '#a58fcb', land: ['#cf7a48', '#e09a58'], rock: '#b8512f', rail: '#f3cf9a' },
  ]
  const RIDERS = [
    { id: 'fig', name: 'Fig', fur: '#f2803a', pale: '#fff0dc', shirt: '#3aa7a0', ear: 'point' },
    { id: 'mochi', name: 'Mochi', fur: '#fbfaf5', pale: '#fbfaf5', shirt: '#ef5d75', ear: 'panda' },
    { id: 'pogo', name: 'Pogo', fur: '#74bf4b', pale: '#e5f3a9', shirt: '#ffc23d', ear: 'frog' },
    { id: 'bean', name: 'Bean', fur: '#c8b2e6', pale: '#fff1f5', shirt: '#4f74d9', ear: 'bunny' },
  ]
  const MODES = {
    easy: { rivals: [14.4, 15.8, 17], grip: 22, cars: 5, gap: 2.4 },
    fast: { rivals: [17.6, 18.8, 20], grip: 11.5, cars: 11, gap: 1.7 },
  }

  const SAVE = 'sundown-glide:v1'
  const save = Object.assign({ hill: 0, rider: 0, mode: 'easy', sound: true, best: {} }, readSave())
  function readSave() { try { return JSON.parse(localStorage.getItem(SAVE)) || {} } catch { return {} } }
  function store() { try { localStorage.setItem(SAVE, JSON.stringify(save)) } catch { /* private mode */ } }

  // ---------------------------------------------------------------- drawing set-up

  const T = THREE
  const SUN = new T.Vector3(0.16, 0.27, -1).normalize()

  // Haze glows warmer towards the sun, on every material that uses fog.
  T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth;\n varying vec3 vFogRay;\n#endif'
  T.ShaderChunk.fog_vertex = `#ifdef USE_FOG
    vFogDepth = -mvPosition.z;
    vFogRay = (inverse(viewMatrix) * vec4(mvPosition.xyz, 1.0)).xyz - cameraPosition;
  #endif`
  T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor;\n varying float vFogDepth;\n varying vec3 vFogRay;\n uniform float fogDensity;\n#endif'
  T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    float fogAmount = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    float toSun = pow(max(dot(normalize(vFogRay), vec3(${SUN.toArray().map((n) => n.toFixed(4)).join(',')})), 0.0), 6.0);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * (1.0 + vec3(0.42, 0.3, 0.12) * toSun), fogAmount);
  #endif`

  const canvas = $('view')
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  const scene = new T.Scene()
  scene.fog = new T.FogExp2('#ffffff', 0.0034)
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 2600)
  const sunLight = new T.DirectionalLight('#ffffff', 3.3)
  sunLight.castShadow = true
  sunLight.shadow.mapSize.set(2048, 2048)
  Object.assign(sunLight.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 190 })
  sunLight.shadow.bias = -0.0006
  sunLight.shadow.normalBias = 0.05
  const skyLight = new T.HemisphereLight('#ffffff', '#ffffff', 2.3)
  scene.add(sunLight, sunLight.target, skyLight)

  const composer = new T.EffectComposer(renderer, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }))
  const bloom = new T.UnrealBloomPass(new T.Vector2(4, 4), 0.32, 0.7, 0.9)
  composer.addPass(new T.RenderPass(scene, camera))
  composer.addPass(bloom)
  composer.addPass(new T.OutputPass())

  // Picture size drops by itself when the frame rate does.
  let quality = 1
  function resize() {
    const w = game.clientWidth || 1
    const h = game.clientHeight || 1
    const ratio = Math.min(devicePixelRatio, 2) * quality
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    composer.setPixelRatio(ratio)
    composer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(game)

  const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
  const shiny = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05 })

  /** One coloured part of a model: [geometry, colour, position, scale, rotation]. */
  function model(parts) {
    const at = new T.Object3D()
    return T.mergeGeometries(parts.map(([geometry, colour, pos = [0, 0, 0], scale = 1, turn = [0, 0, 0]]) => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
      at.position.set(...pos)
      at.rotation.set(...turn)
      if (Array.isArray(scale)) at.scale.set(...scale)
      else at.scale.setScalar(scale)
      at.updateMatrix()
      g.applyMatrix4(at.matrix)
      const c = new T.Color(colour)
      const colours = new Float32Array(g.attributes.position.count * 3)
      for (let i = 0; i < colours.length; i += 3) c.toArray(colours, i)
      g.setAttribute('color', new T.BufferAttribute(colours, 3))
      return g
    }))
  }
  const ball = (detail = 14) => new T.SphereGeometry(1, detail, Math.ceil(detail * 0.7))
  const box = (w, h, d, r = 0.06) => new T.RoundedBoxGeometry(w, h, d, 2, r)
  const tube = (top, bottom, h, sides = 8) => new T.CylinderGeometry(top, bottom, h, sides)
  const cone = (r, h, sides = 8) => new T.ConeGeometry(r, h, sides)

  /** A ball pushed in and out a little, for leaves and rocks. */
  function lump(amount, seed, detail = 2) {
    const g = new T.IcosahedronGeometry(1, detail)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
      const k = 1 + amount * Math.sin(x * 4.1 + seed) * Math.cos(y * 3.7 + seed * 2) * Math.sin(z * 4.3 + seed * 3 + 1)
      p.setXYZ(i, x * k, y * k, z * k)
    }
    g.computeVertexNormals()
    return g
  }

  // ---------------------------------------------------------------- the road

  function buildRoad(hill) {
    const random = seeded(hill.seed)
    const count = ROAD_END / STEP + 1
    const turns = new Float32Array(count)
    let heading = 0
    let i = Math.ceil((START + 60) / STEP)
    let side = random() < 0.5 ? -1 : 1
    while (i < (FINISH - 90) / STEP) {
      const goal = side * lerp(0.35, hill.turn, random())
      const change = goal - heading
      const steps = Math.max(8, Math.round((Math.abs(change) * lerp(hill.bend[0], hill.bend[1], random()) * 1.25) / STEP))
      for (let k = 0; k < steps && i + k < count; k++) {
        turns[i + k] = (change / (steps * STEP)) * smooth(0, 0.2, k / steps) * smooth(1, 0.8, k / steps) * 1.25
      }
      heading = goal
      i += steps + Math.round(lerp(8, 34, random()))
      side = -side
    }
    const road = { count, h: new Float32Array(count), k: turns, x: new Float32Array(count), y: new Float32Array(count), z: new Float32Array(count), grade: new Float32Array(count) }
    let y = 0
    let h = 0
    for (let n = 1; n < count; n++) {
      h += turns[n] * STEP
      const s = n * STEP
      const grade = lerp(0.075 + 0.022 * Math.sin(s * 0.011 + hill.seed), 0.012, smooth(FINISH - 40, FINISH + 90, s))
      y -= grade * STEP
      road.h[n] = h
      road.x[n] = road.x[n - 1] + Math.sin(h) * STEP
      road.z[n] = road.z[n - 1] - Math.cos(h) * STEP
      road.y[n] = y
      road.grade[n] = grade
    }
    const lift = 14 - y
    for (let n = 0; n < count; n++) road.y[n] += lift
    const read = (list, s) => {
      const f = clamp(s / STEP, 0, count - 1.001)
      const n = f | 0
      return lerp(list[n], list[n + 1], f - n)
    }
    road.at = (s, lat, out) => {
      const angle = read(road.h, s)
      out.set(read(road.x, s) + Math.cos(angle) * lat, read(road.y, s), read(road.z, s) + Math.sin(angle) * lat)
      return out
    }
    road.heading = (s) => read(road.h, s)
    road.curve = (s) => read(road.k, s)
    road.slope = (s) => read(road.grade, s)
    return road
  }

  /** How high the land is, compared with the road, at a distance to its right. */
  function landRise(hill, lat, x, z) {
    const far = Math.max(0, Math.abs(lat) - EDGE - 1)
    const bump = bumps(x, z) * smooth(0, 26, far)
    if (hill.id === 'bay') return lat < 0 ? -far * 0.6 - far * far * 0.006 + bump * 2 : far * 0.36 + bump * 3.2
    if (hill.id === 'woods') return (lat < 0 ? -0.16 : 0.3) * far + bump * 3.4
    const wall = 26 * smooth(9, 20, far) + 20 * smooth(38, 50, far)
    return lat < 0 ? -far * 0.42 + bump * 3 - 14 * smooth(16, 26, far) : wall * (0.8 + 0.2 * Math.sin(z * 0.03)) + bump * 1.6
  }

  function ribbon(road, from, to, latA, latB, lift, tile) {
    const pos = []
    const uv = []
    const index = []
    const p = new T.Vector3()
    let row = 0
    for (let s = from; s <= to; s += STEP, row++) {
      for (const [lat, up, u] of [[latA, lift[0], 0], [latB, lift[1], 1]]) {
        road.at(s, lat, p)
        pos.push(p.x, p.y + up, p.z)
        uv.push(u, s / tile)
      }
      if (row) { const a = row * 2 - 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }

  let asphalt
  function roadMaterial() {
    if (asphalt) return asphalt
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const g = c.getContext('2d')
    const random = seeded(5)
    g.fillStyle = '#6d6270'
    g.fillRect(0, 0, 512, 512)
    for (let n = 0; n < 9000; n++) {
      g.fillStyle = random() < 0.5 ? '#ffffff12' : '#2a1c3414'
      const size = 1 + random() * 2.4
      g.fillRect(random() * 512, random() * 512, size, size)
    }
    g.fillStyle = '#fff3d8'
    g.fillRect(16, 0, 9, 512)
    g.fillRect(487, 0, 9, 512)
    g.fillStyle = '#ffd257'
    g.fillRect(251, 0, 10, 230)
    const map = new T.CanvasTexture(c)
    map.wrapT = T.RepeatWrapping
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    asphalt = new T.MeshStandardMaterial({ map, roughness: 0.62 })
    return asphalt
  }

  // ---------------------------------------------------------------- scenery

  const PROPS = {
    palm: () => model([
      ...[0, 1, 2, 3, 4].map((n) => [tube(0.17, 0.22, 1.35, 7), n % 2 ? '#a9764a' : '#94623d', [n * n * 0.06, 0.6 + n * 1.25, 0], 1, [0, 0, -n * 0.07]]),
      ...Array.from({ length: 9 }, (_, n) => {
        const a = (n / 9) * Math.PI * 2
        return [ball(8), n % 2 ? '#5f9a45' : '#7cae4b', [1.1 + Math.cos(a) * 1.35, 6.35 - (n % 3) * 0.2, Math.sin(a) * 1.35], [1.65, 0.1, 0.36], [0, -a, -0.38]]
      }),
      [ball(8), '#8a5a35', [1.2, 6.1, 0.25], 0.24], [ball(8), '#8a5a35', [0.9, 6.1, -0.2], 0.24],
    ]),
    house: () => model([
      [box(6, 4, 5, 0.25), '#fff3e2', [0, 1.5, 0]], [box(3.4, 3, 4, 0.25), '#ffe2c4', [3.6, 0.9, 0.6]],
      [cone(4.7, 2, 4), '#e2683f', [0, 4.5, 0], [1, 1, 0.86], [0, Math.PI / 4, 0]], [box(3.8, 0.3, 4.4), '#e2683f', [3.6, 2.5, 0.6]],
      [box(0.1, 1.9, 1.1), '#2f8ca6', [-3, 0.9, 0]], ...[-1.6, 1.6].map((z) => [box(0.1, 1, 0.9), '#ffd98a', [-3, 2.3, z]]),
      ...[-1.6, 1.6].map((x) => [box(1, 1.1, 0.1), '#ffd98a', [x, 2, 2.52]]),
    ]),
    bush: () => model([[lump(0.3, 1), '#7da047', [0, 0.4, 0], [1, 0.75, 1]], [lump(0.3, 4), '#94ad4d', [0.8, 0.3, 0.3], 0.62], ...[0, 1, 2, 3, 4].map((n) => [ball(6), '#ff8fa8', [Math.cos(n * 2.3) * 0.7, 0.85 + (n % 2) * 0.2, Math.sin(n * 2.3) * 0.7], 0.13])]),
    pine: () => model([
      [tube(0.2, 0.34, 2.6, 7), '#7a4d38', [0, 1, 0]],
      ...[0, 1, 2, 3].map((n) => [cone(2.3 - n * 0.48, 2.9, 9), ['#2f6650', '#3a7555', '#468359', '#5a9560'][n], [0, 3 + n * 1.65, 0], 1, [0, n, 0]]),
    ]),
    oak: () => model([[tube(0.22, 0.36, 3.2, 7), '#80523a', [0, 1.3, 0]], [lump(0.35, 2), '#e08a3c', [0, 4.2, 0], [2, 1.8, 2]], [lump(0.35, 7), '#eda548', [1.2, 3.6, 0.5], 1.2], [lump(0.35, 9), '#cf7136', [-1, 3.7, -0.5], 1.3]]),
    mushroom: () => model([[tube(0.16, 0.24, 0.8), '#fff2dd', [0, 0.35, 0]], [new T.SphereGeometry(0.62, 12, 6, 0, 7, 0, 1.6), '#ea5147', [0, 0.65, 0]], ...[0, 1, 2, 3].map((n) => [ball(6), '#fff6e6', [Math.cos(n * 1.6) * 0.4, 1.08, Math.sin(n * 1.6) * 0.4], 0.1])]),
    cabin: () => model([[box(5, 3, 4.4, 0.15), '#a86a42', [0, 1.1, 0]], [cone(4.4, 2.6, 4), '#58405e', [0, 3.8, 0], [1, 1, 0.88], [0, Math.PI / 4, 0]], [box(0.1, 1.8, 1), '#5a3548', [-2.5, 0.8, 0]], ...[-1.4, 1.4].map((z) => [box(0.1, 0.9, 0.8), '#ffd676', [-2.5, 1.6, z]]), [box(0.7, 2, 0.7), '#8d7683', [1.4, 4.2, 0.8]]]),
    rock: (hill) => model([[lump(0.45, 3, 1), hill.rock, [0, 0.3, 0], [1.2, 0.9, 1]], [lump(0.4, 8, 1), hill.rock, [1, 0.1, 0.4], 0.55]]),
    cactus: () => model([[new T.CapsuleGeometry(0.42, 2.7, 4, 9), '#5d9356', [0, 1.6, 0]], ...[-1, 1].flatMap((d) => [[new T.CapsuleGeometry(0.25, 0.7, 4, 8), '#5d9356', [d * 0.68, 1.5 + d * 0.3, 0], 1, [0, 0, Math.PI / 2]], [new T.CapsuleGeometry(0.25, 0.9, 4, 8), '#6da263', [d * 1.05, 2 + d * 0.3, 0]]]), [ball(7), '#ff7f9d', [0, 3.45, 0], 0.24]]),
    tower: () => model([0, 1, 2, 3, 4, 5].map((n) => [tube(4 - n * 0.34 + (n % 2) * 0.5, 4.2 - n * 0.3, 4.4, 9), ['#a8452b', '#d9774a', '#bd5533', '#e59058', '#b54d30', '#d86f43'][n], [Math.sin(n) * 0.3, n * 4, 0], 1, [0, n, 0]])),
    arch: () => {
      const parts = []
      for (let n = 0; n <= 10; n++) {
        const a = (n / 10) * Math.PI
        parts.push([lump(0.35, n + 2, 1), n % 2 ? '#c9603a' : '#dc7d4c', [Math.cos(a) * 12.5, Math.sin(a) * 12 - 1, 0], [3.1, 2.9, 3]])
      }
      return model(parts)
    },
    balloon: () => model([...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => [new T.SphereGeometry(5, 5, 12, (n / 8) * Math.PI * 2, Math.PI / 4), n % 2 ? '#fff0d2' : '#ff6f4e', [0, 0, 0], [1, 1.12, 1]]), [box(1.6, 1.3, 1.6), '#a8693f', [0, -8, 0]], ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [tube(0.04, 0.04, 3.4, 4), '#6b4434', [x * 0.8, -6, z * 0.8]]))]),
    boat: () => model([[ball(10), '#fff6e8', [0, 0, 0], [1.3, 0.8, 4]], [tube(0.09, 0.09, 8, 6), '#94623d', [0, 4, 0]], [cone(2.4, 6.6, 3), '#ff8b66', [0, 4.6, 1], [0.08, 1, 1]]]),
    post: (hill) => model([[box(0.16, 1.1, 0.16, 0.04), hill.rail, [0, 0.4, 0]]]),
    cone: () => model([[box(0.62, 0.08, 0.62, 0.03), '#ff6a35', [0, 0.04, 0]], [tube(0.07, 0.24, 0.72, 12), '#ff6a35', [0, 0.42, 0]], [tube(0.135, 0.185, 0.2, 12), '#fff7ea', [0, 0.47, 0], 1.04]]),
    ramp: () => {
      const wedge = new T.BufferGeometry()
      const [w, h, l] = [1.7, 0.85, 1.9]
      const v = [[-w, 0, l], [w, 0, l], [-w, 0, -l], [w, 0, -l], [-w, h, -l], [w, h, -l]]
      wedge.setAttribute('position', new T.Float32BufferAttribute([0, 1, 5, 0, 5, 4, 2, 4, 5, 2, 5, 3, 0, 4, 2, 1, 3, 5].flatMap((n) => v[n]), 3))
      wedge.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(36), 2))
      wedge.computeVertexNormals()
      const slope = Math.atan2(h, l * 2)
      const arrow = (z, side) => [box(1.05, 0.05, 0.28, 0.02), '#fff3d6', [side * 0.42, 0.47 - z * 0.224, z], 1, [slope, side * -0.6, 0]]
      return model([[wedge, '#ff7a4f'], arrow(0.7, 1), arrow(0.7, -1), arrow(-0.5, 1), arrow(-0.5, -1)])
    },
    star: () => {
      const shape = new T.Shape()
      for (let n = 0; n < 10; n++) {
        const a = (n / 10) * Math.PI * 2 + Math.PI / 2
        const r = n % 2 ? 0.24 : 0.48
        shape[n ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
      }
      return new T.ExtrudeGeometry(shape, { depth: 0.12, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).translate(0, 0, -0.06)
    },
  }
  const VAN_COLOURS = ['#ef5d58', '#3da7b4', '#ffc545']
  const vanModel = (colour) => model([
    [box(1.9, 0.95, 4, 0.28), colour, [0, 0.85, 0]], [box(1.75, 0.95, 3.5, 0.3), '#fff4e2', [0, 1.65, 0.12]],
    [box(1.5, 0.55, 0.1), '#4f6d8c', [0, 1.68, -1.62]], ...[-1, 1].map((d) => [box(0.06, 0.5, 2.5), '#4f6d8c', [d * 0.87, 1.7, 0.2]]),
    ...[-1, 1].map((d) => [ball(10), '#fff3b0', [d * 0.62, 0.95, -1.98], [0.2, 0.2, 0.08]]),
    ...[-1, 1].flatMap((d) => [-1.25, 1.25].map((z) => [tube(0.4, 0.4, 0.26, 14), '#3c2d45', [d * 0.88, 0.4, z], 1, [0, 0, Math.PI / 2]])),
    [box(1.5, 0.3, 0.9), '#a8693f', [0, 2.28, 0.4]],
  ])

  function buildSky(hill) {
    return new T.Mesh(new T.SphereGeometry(2200, 32, 20), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color(hill.sky[0]) }, low: { value: new T.Color(hill.sky[1]) }, glow: { value: new T.Color(hill.glow) }, sun: { value: SUN } },
      vertexShader: 'varying vec3 ray; void main(){ ray = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top, low, glow, sun; varying vec3 ray;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
        void main(){
          vec3 d = normalize(ray); float s = max(dot(d, sun), 0.0);
          vec3 c = mix(low, top, pow(smoothstep(-0.06, 0.75, d.y), 0.62));
          vec2 q = d.xz / max(d.y + 0.12, 0.05);
          float cloud = smoothstep(0.52, 0.86, noise(q * vec2(0.9, 2.6)) * 0.62 + noise(q * vec2(2.2, 6.0)) * 0.38) * smoothstep(0.02, 0.2, d.y);
          c = mix(c, mix(low * 1.08, glow * 1.1, s), cloud * 0.62);
          c += glow * (pow(s, 7.0) * 0.34 + pow(s, 90.0) * 0.6) + vec3(3.4, 2.7, 1.6) * smoothstep(0.9984, 0.9990, s);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }))
  }

  const clock = { value: 0 }
  function buildSea(hill, road) {
    const sea = new T.Mesh(new T.PlaneGeometry(4400, 5200).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      fog: true,
      uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), time: clock, deep: { value: new T.Color('#1f86b4') }, warm: { value: new T.Color(hill.sky[1]) }, sun: { value: SUN } },
      vertexShader: `varying vec3 at;
        ${T.ShaderChunk.fog_pars_vertex}
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0); at = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        ${T.ShaderChunk.fog_vertex}
        vFogDepth *= 0.45;
        }`,
      fragmentShader: `uniform float time; uniform vec3 deep, warm, sun; varying vec3 at;
        ${T.ShaderChunk.fog_pars_fragment}
        void main(){
          vec3 view = normalize(cameraPosition - at); float far = length(cameraPosition - at);
          vec2 p = at.xz; float soft = 1.0 / (1.0 + far * 0.004);
          vec3 n = normalize(vec3((sin(p.x*.33+time*1.1)+sin(p.x*.8-p.y*.5+time*1.7)+sin(p.y*1.7+time*2.3)*.5)*.09*soft, 1.0, (cos(p.y*.4+time)+sin(p.y*.9+p.x*.6-time*1.3))*.09*soft));
          float edge = pow(1.0 - max(dot(view, n), 0.0), 3.0);
          float spark = pow(max(dot(reflect(-view, n), sun), 0.0), 110.0);
          gl_FragColor = vec4(mix(deep, warm, edge * 0.5) + vec3(1.7, 1.15, 0.6) * spark, 1.0);
          ${T.ShaderChunk.fog_fragment}
        }`,
    }))
    sea.position.set(0, 0, road.z[road.count - 1] / 2)
    return sea
  }

  const COLUMNS = [2.5, 5.6, 7.5, 10, 14, 19, 26, 36, 50, 72, 105, 160, 260]
  const LATS = [...COLUMNS.map((c) => -c).reverse(), 0, ...COLUMNS]

  function buildLand(hill, road, group) {
    const zFirst = road.z[0] + 60
    const zLast = road.z[road.count - 1] - 500
    const rows = Math.ceil((zFirst - zLast) / 4)
    const wide = LATS.length
    const pos = new Float32Array((rows + 1) * wide * 3)
    const col = new Float32Array(pos.length)
    const [low, high, rock, sand] = [hill.land[0], hill.land[1], hill.rock, '#f0cf96'].map((c) => new T.Color(c))
    const c = new T.Color()
    let near = 0
    for (let r = 0; r <= rows; r++) {
      const z = zFirst - r * 4
      while (near < road.count - 1 && road.z[near] > z) near++
      const spread = 1 / Math.cos(road.h[near])
      for (let k = 0; k < wide; k++) {
        const x = road.x[near] + LATS[k] * spread
        // the closest piece of road, looking a little way up and down it
        let best = near
        let bestD = Infinity
        for (let n = Math.max(0, near - 60); n <= Math.min(road.count - 1, near + 60); n += 1) {
          const d = (road.x[n] - x) ** 2 + (road.z[n] - z) ** 2
          if (d < bestD) { bestD = d; best = n }
        }
        const lat = Math.sqrt(bestD) * (LATS[k] < 0 ? -1 : 1)
        const onRoad = Math.abs(lat) < HALF_ROAD + 1.2
        const y = Math.max(-9, road.y[best] - (onRoad ? 0.45 : 0.12) + landRise(hill, lat, x, z))
        const at = (r * wide + k) * 3
        pos.set([x, y, z], at)
        const tone = bumps(x * 1.7, z * 1.7) * 0.4 + 0.5
        c.copy(low).lerp(high, clamp(tone, 0, 1))
        if (hill.id === 'canyon') c.lerp(rock, clamp(0.5 + 0.5 * Math.sin(y * 0.55), 0, 1) * smooth(9, 14, Math.abs(lat)) * 0.75)
        if (hill.id === 'bay' && lat < 0) c.lerp(rock, smooth(12, 40, -lat) * 0.55).lerp(sand, smooth(5, 1, y) * 0.9)
        c.toArray(col, at)
      }
    }
    const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })
    const whole = new T.BufferGeometry()
    whole.setAttribute('position', new T.BufferAttribute(pos, 3))
    whole.setAttribute('color', new T.BufferAttribute(col, 3))
    const index = []
    for (let r = 0; r < rows; r++) for (let k = 0; k < wide - 1; k++) {
      const a = r * wide + k
      index.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide)
    }
    whole.setIndex(index)
    whole.computeVertexNormals()
    const land = new T.Mesh(whole, material)
    land.receiveShadow = true
    group.add(land)
  }

  /** Copies of one model, in groups along the road so those out of sight cost nothing. */
  function plant(group, geometry, places, material = solid) {
    const at = new T.Object3D()
    const bySection = new Map()
    for (const p of places) {
      const key = Math.floor(p.s / 220)
      if (!bySection.has(key)) bySection.set(key, [])
      bySection.get(key).push(p)
    }
    for (const list of bySection.values()) {
      const mesh = new T.InstancedMesh(geometry, material, list.length)
      list.forEach((p, n) => {
        at.position.copy(p.pos)
        at.rotation.set(0, p.turn, 0)
        at.scale.setScalar(p.size)
        at.updateMatrix()
        mesh.setMatrixAt(n, at.matrix)
      })
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
  }

  function buildWorld(hill) {
    const random = seeded(hill.seed * 7)
    const road = buildRoad(hill)
    const group = new T.Group()
    const sky = buildSky(hill)
    group.add(sky)
    buildLand(hill, road, group)
    if (hill.id === 'bay') group.add(buildSea(hill, road))
    const surface = new T.Mesh(ribbon(road, 0, ROAD_END, -HALF_ROAD, HALF_ROAD, [0, 0], 14), roadMaterial())
    surface.receiveShadow = true
    group.add(surface)

    const place = (s, lat, size, turn = random() * 6.3, sink = 0.2) => {
      const pos = road.at(s, lat, new T.Vector3())
      const rise = Math.abs(lat) > EDGE ? landRise(hill, lat, pos.x, pos.z) - 0.12 : 0
      pos.y += rise - sink * size
      return { s, pos, size, turn }
    }
    /** Would this spot be in the road where it bends back? */
    const clear = (s, lat, room) => {
      const p = road.at(s, lat, new T.Vector3())
      for (let n = Math.max(0, ((s - 130) / STEP) | 0); n < Math.min(road.count, (s + 130) / STEP); n += 2) if ((road.x[n] - p.x) ** 2 + (road.z[n] - p.z) ** 2 < (HALF_ROAD + room) ** 2) return false
      return true
    }
    const scatter = (amount, sides, latMin, latMax, sizeMin, sizeMax, room = 3) => {
      const list = []
      for (let n = 0; n < amount; n++) {
        const s = random() * (ROAD_END - 10)
        const side = sides === 0 ? (random() < 0.5 ? -1 : 1) : sides
        const lat = side * lerp(latMin, latMax, random() ** 1.6)
        if (clear(s, lat, room)) list.push(place(s, lat, lerp(sizeMin, sizeMax, random())))
      }
      return list.filter((p) => p.pos.y > 0.4)
    }
    const add = (name, places) => plant(group, PROPS[name](hill), places)

    if (hill.id === 'bay') {
      add('palm', [...scatter(170, 1, 9, 40, 0.85, 1.3), ...scatter(80, -1, 9, 20, 0.8, 1.1)])
      add('bush', scatter(380, 0, 8, 44, 0.6, 1.3))
      add('rock', scatter(120, 0, 9, 40, 0.6, 1.9))
      const houses = []
      for (let s = 90; s < ROAD_END - 40; s += lerp(38, 90, random())) if (clear(s, 17, 7)) houses.push(place(s, lerp(16, 22, random()), lerp(0.9, 1.15, random()), -road.heading(s), 0.6))
      add('house', houses)
      const boats = []
      for (let s = 200; s < ROAD_END; s += 120) { const p = place(s, -lerp(150, 420, random()), lerp(1.4, 2.6, random())); p.pos.y = 0.5; if (p.pos.x < road.x[(s / STEP) | 0] - 110) boats.push(p) }
      add('boat', boats)
    } else if (hill.id === 'woods') {
      add('pine', scatter(1000, 0, 9, 90, 0.8, 1.75))
      add('oak', scatter(190, 0, 9, 34, 0.8, 1.3))
      add('mushroom', scatter(170, 0, 7.6, 15, 0.5, 1.25, 2.4))
      add('rock', scatter(150, 0, 8.5, 34, 0.5, 1.6))
      add('bush', scatter(170, 0, 8, 26, 0.5, 1.1))
      const cabins = []
      for (let s = 130; s < ROAD_END; s += lerp(130, 260, random())) if (clear(s, 16, 7)) cabins.push(place(s, 16, 1.1, -road.heading(s), 0.5))
      add('cabin', cabins)
    } else {
      add('cactus', scatter(230, 0, 8.6, 16, 0.7, 1.35))
      add('rock', scatter(330, 0, 8.5, 40, 0.5, 2.1))
      add('bush', scatter(110, 0, 8, 16, 0.4, 0.8))
      const towers = scatter(70, -1, 34, 170, 1.1, 2.8, 26)
      towers.forEach((p) => { p.pos.y -= 8 })
      add('tower', towers)
      add('arch', [520, 1130, 1720].map((s) => place(s, 0, 1, -road.heading(s), 0)))
    }
    const balloons = [260, 620, 1050, 1500, 1980].map((s, n) => { const p = place(s, (n % 2 ? 1 : -1) * lerp(60, 120, random()), 1.2); p.pos.y = road.y[(s / STEP) | 0] + lerp(22, 44, random()); return p })
    add('balloon', balloons)

    const railSides = hill.id === 'woods' ? [-1, 1] : [-1]
    for (const side of railSides) {
      const posts = []
      for (let s = 0; s < ROAD_END; s += 4) posts.push(place(s, side * EDGE, 1, -road.heading(s), 0.1))
      add('post', posts)
      const railMaterial = new T.MeshStandardMaterial({ color: hill.rail, roughness: 0.7, side: T.DoubleSide })
      for (const h of hill.id === 'bay' ? [0.62] : [0.36, 0.72]) {
        const rail = new T.Mesh(ribbon(road, 0, ROAD_END, side * EDGE, side * EDGE, [h, h + 0.2], 4), railMaterial)
        rail.castShadow = true
        group.add(rail)
      }
    }
    for (const [s, words, colour] of [[START + 8, 'GLIDE!', '#ff6f4e'], [FINISH, 'FINISH', '#3aa7a0']]) group.add(buildGate(road, s, words, colour))

    // Things to meet on the way: stars in lines, ramps with stars above them, and cones.
    const stars = []
    const ramps = []
    const cones = []
    let kind = 0
    for (let s = START + 70; s < FINISH - 60; s += lerp(34, 52, random())) {
      const straight = Math.abs(road.curve(s)) < 0.006 && Math.abs(road.curve(s + 24)) < 0.012
      if (kind % 3 === 1 && straight) {
        const lat = lerp(-2.6, 2.6, random())
        ramps.push({ s, lat })
        for (let n = 0; n < 5; n++) stars.push({ s: s + 5 + n * 3.4, lat, up: 2.1 + Math.sin(((n + 0.6) / 5) * Math.PI) * 1 })
      } else if (kind % 3 === 2) {
        const lat = lerp(-3.4, 3.4, random())
        for (let n = 0; n < 3; n++) cones.push({ s: s + n * 2.6, lat: clamp(lat + (n - 1) * 0.9, -4.3, 4.3) })
        for (let n = 0; n < 4; n++) stars.push({ s: s - 3 + n * 3.4, lat: lat > 0 ? lat - 3.6 : lat + 3.6, up: 0.9 })
      } else {
        const lat = lerp(-3, 3, random())
        const drift = lerp(-0.5, 0.5, random())
        for (let n = 0; n < 6; n++) stars.push({ s: s + n * 3.4, lat: clamp(lat + drift * n, -4, 4), up: 0.9 })
      }
      kind++
    }
    add('ramp', ramps.map((r) => place(r.s, r.lat, 1, -road.heading(r.s), 0)))
    const starMesh = new T.InstancedMesh(PROPS.star(), new T.MeshStandardMaterial({ color: '#ffc62e', emissive: '#ff9d1c', emissiveIntensity: 0.9, roughness: 0.3 }), stars.length)
    const coneMesh = new T.InstancedMesh(PROPS.cone(), solid, cones.length)
    starMesh.frustumCulled = coneMesh.frustumCulled = false
    coneMesh.castShadow = true
    group.add(starMesh, coneMesh)
    group.visible = false
    scene.add(group)
    return { hill, road, group, sky, stars, ramps, cones, starMesh, coneMesh }
  }

  function buildGate(road, s, words, colour) {
    const gate = new T.Group()
    const parts = []
    for (const side of [-1, 1]) for (let n = 0; n < 7; n++) parts.push([ball(10), n % 2 ? '#fff0d2' : colour, [side * 6.2, n * 0.82, 0], 0.55])
    gate.add(new T.Mesh(model(parts), shiny))
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 160
    const g = c.getContext('2d')
    g.fillStyle = colour
    g.fillRect(0, 0, 1024, 160)
    g.fillStyle = '#fff0d2'
    for (let n = 0; n < 32; n++) g.fillRect(n * 32, n % 2 ? 0 : 144, 32, 16)
    g.font = '800 104px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(words, 512, 84)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    const banner = new T.Mesh(new T.BoxGeometry(12.6, 1.95, 0.25), new T.MeshStandardMaterial({ map, roughness: 0.8, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.35 }))
    banner.position.y = 5.9
    gate.add(banner)
    gate.traverse((m) => { m.castShadow = true })
    road.at(s, 0, gate.position)
    gate.rotation.y = -road.heading(s)
    return gate
  }

  // ---------------------------------------------------------------- riders

  const UP = new T.Vector3(0, 1, 0)
  const limbShape = new T.CapsuleGeometry(1, 1, 5, 10)

  function buildRider(look) {
    const paint = (colour, rough = 0.75) => new T.MeshStandardMaterial({ color: colour, roughness: rough })
    const [fur, shirt, pants] = [paint(look.fur), paint(look.shirt), paint('#4a3a66')]
    const root = new T.Group()
    const rig = new T.Group()
    const board = new T.Mesh(model([
      [box(0.36, 0.05, 1.25, 0.025), look.shirt, [0, 0.14, 0]], [box(0.3, 0.02, 1.15, 0.01), '#4a3140', [0, 0.17, 0]],
      ...[-0.42, 0.42].map((z) => [box(0.24, 0.05, 0.08, 0.02), '#d8cbd9', [0, 0.09, z]]),
      ...[-1, 1].flatMap((x) => [-0.42, 0.42].map((z) => [tube(0.065, 0.065, 0.07, 12), '#fff0d2', [x * 0.16, 0.065, z], 1, [0, 0, Math.PI / 2]])),
    ]), shiny)
    const torso = new T.Mesh(limbShape, shirt)
    const limb = (material, r) => { const m = new T.Mesh(limbShape, material); m.userData.r = r; return m }
    const legs = [0, 1].map(() => [limb(pants, 0.095), limb(pants, 0.085), new T.Mesh(ball(10), paint('#fff0d2'))])
    const arms = [0, 1].map(() => [limb(shirt, 0.075), limb(fur, 0.06), new T.Mesh(ball(10), fur)])
    const head = new T.Mesh(headModel(look), solid)
    rig.add(torso, head, ...legs.flat(), ...arms.flat())
    root.add(board, rig)
    root.traverse((m) => { m.castShadow = true })
    scene.add(root)
    return { look, root, rig, board, torso, legs, arms, head, pose: { lean: 0, slide: 0, tuck: 0, air: 0, spin: 0, wave: 0, dir: 1 } }
  }

  function headModel({ fur, pale, ear }) {
    const dark = '#33233d'
    const parts = [[ball(20), fur, [0, 0, 0], [0.3, 0.27, 0.28]], [ball(14), pale, [0, -0.08, -0.17], [0.19, 0.13, 0.15]]]
    const eyeUp = ear === 'frog' ? 0.2 : 0.04
    if (ear === 'panda') for (const d of [-1, 1]) parts.push([ball(10), dark, [d * 0.12, 0.03, -0.215], [0.085, 0.1, 0.06]], [ball(10), dark, [d * 0.21, 0.23, 0.02], [0.1, 0.1, 0.06]])
    if (ear === 'frog') for (const d of [-1, 1]) parts.push([ball(12), fur, [d * 0.14, 0.21, -0.08], 0.115])
    if (ear === 'point') for (const d of [-1, 1]) parts.push([cone(0.11, 0.26, 10), fur, [d * 0.18, 0.29, 0], [1, 1, 0.6], [0, 0, -d * 0.25]], [cone(0.06, 0.17, 10), pale, [d * 0.18, 0.28, -0.05], [1, 1, 0.5], [0, 0, -d * 0.25]])
    if (ear === 'bunny') for (const d of [-1, 1]) parts.push([ball(12), fur, [d * 0.11, 0.42, 0.05], [0.075, 0.25, 0.055], [0.25, 0, -d * 0.16]], [ball(10), '#ffb3c6', [d * 0.11, 0.42, 0.01], [0.042, 0.18, 0.04], [0.25, 0, -d * 0.16]])
    for (const d of [-1, 1]) {
      const x = ear === 'frog' ? 0.14 : 0.12
      const z = ear === 'frog' ? -0.165 : -0.26
      parts.push([ball(10), '#ffffff', [d * x, eyeUp, z], [0.055, 0.065, 0.04]], [ball(8), dark, [d * x, eyeUp, z - 0.032], [0.034, 0.044, 0.02]])
    }
    if (ear !== 'frog') parts.push([ball(8), ear === 'bunny' ? '#ff8ea9' : dark, [0, -0.03, -0.315], [0.045, 0.035, 0.03]])
    else parts.push([box(0.2, 0.018, 0.03, 0.008), dark, [0, -0.08, -0.315]])
    return model(parts)
  }

  const [v1, v2, v3, v4, v5, v6] = Array.from({ length: 6 }, () => new T.Vector3())
  function stretch(mesh, a, b, r) {
    mesh.position.addVectors(a, b).multiplyScalar(0.5)
    v6.subVectors(b, a)
    const length = v6.length()
    mesh.quaternion.setFromUnitVectors(UP, v6.multiplyScalar(1 / Math.max(length, 0.001)))
    mesh.scale.set(r, length / 2.2, r)
  }
  /** Bends a two-part limb so it reaches from one point to another. */
  function reach([upper, lower, tip], from, to, part, bend) {
    v4.subVectors(to, from)
    const d = Math.min(v4.length(), part * 1.98)
    v4.normalize()
    v5.copy(from).addScaledVector(v4, d)
    const out = Math.sqrt(Math.max(0, part * part - d * d / 4))
    const joint = v3.copy(from).addScaledVector(v4, d / 2).addScaledVector(bend, out)
    stretch(upper, from, joint, upper.userData.r)
    stretch(lower, joint, v5, lower.userData.r)
    tip.position.copy(v5)
  }

  const hip = new T.Vector3()
  const chest = new T.Vector3()
  const knee = new T.Vector3(0.95, 0.2, 0).normalize()
  const elbow = new T.Vector3(-0.4, -0.7, 0.3).normalize()
  function poseRider(r, time) {
    const { lean, slide, tuck, air, spin, wave, dir } = r.pose
    const low = clamp(0.25 + Math.abs(lean) * 0.4 + tuck * 0.65 + slide * 0.7 + air * 0.35 - wave, 0, 1)
    const yaw = -dir * slide * 1.25 + spin
    r.board.rotation.set(-air * 0.12, yaw, -lean * 0.22)
    r.board.position.y = air * 0.05
    r.rig.rotation.set(0, yaw, -lean * 0.62 * Math.cos(yaw))
    r.rig.rotation.x = lean * 0.62 * Math.sin(yaw)
    const bob = Math.sin(time * 9 + r.look.name.length) * 0.008
    hip.set(-0.08 - low * 0.14, 0.72 - low * 0.24 + bob, 0.03)
    chest.set(hip.x + 0.06 + low * 0.14, hip.y + 0.33 - tuck * 0.12, hip.z - 0.04 - tuck * 0.22)
    r.torso.position.addVectors(hip, chest).multiplyScalar(0.5)
    r.torso.quaternion.setFromUnitVectors(UP, v1.subVectors(chest, hip).normalize())
    r.torso.scale.set(0.165, 0.19, 0.175)
    r.head.position.set(chest.x + 0.03, chest.y + 0.31 - tuck * 0.05, chest.z - 0.05 - tuck * 0.1)
    r.head.rotation.set(-tuck * 0.1 + Math.sin(time * 2) * 0.02, -yaw + spin, lean * 0.3)
    r.legs.forEach((leg, n) => {
      v1.copy(hip); v1.z += n ? 0.09 : -0.09
      reach(leg, v1, v2.set(0.02, 0.24, n ? 0.34 : -0.34), 0.29, knee)
      leg[2].scale.set(0.13, 0.075, 0.085)
    })
    r.arms.forEach((arm, n) => {
      const side = n ? 1 : -1
      v1.set(chest.x, chest.y + 0.04, chest.z + side * 0.17)
      v2.set(chest.x + 0.1 - tuck * 0.42, chest.y - 0.12 + air * 0.3 - tuck * 0.02, chest.z + side * (0.46 - tuck * 0.36))
      if (n === (dir > 0 ? 0 : 1)) v2.lerp(v3.set(chest.x + 0.2, 0.18, chest.z + side * 0.3), slide * 0.85)
      if (n === 0 && wave) v2.lerp(v3.set(chest.x + 0.08, chest.y + 0.45, chest.z - 0.32 + Math.sin(time * 9) * 0.12), wave)
      reach(arm, v1, v2, 0.25, elbow)
      arm[2].scale.setScalar(0.08)
    })
  }

  // ---------------------------------------------------------------- dust, sparkles and drifting lights

  const puffs = (() => {
    const max = 260
    const g = new T.BufferGeometry()
    const pos = new Float32Array(max * 3)
    const tint = new Float32Array(max * 4)
    const size = new Float32Array(max)
    g.setAttribute('position', new T.BufferAttribute(pos, 3))
    g.setAttribute('tint', new T.BufferAttribute(tint, 4))
    g.setAttribute('size', new T.BufferAttribute(size, 1))
    const points = new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { scale: { value: 500 } },
      vertexShader: 'attribute vec4 tint; attribute float size; uniform float scale; varying vec4 c; void main(){ c = tint; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / max(-p.z, 0.1); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(c.rgb, c.a * smoothstep(1.0, 0.35, d)); }',
    }))
    points.frustumCulled = false
    scene.add(points)
    const list = Array.from({ length: max }, () => ({ life: 0, full: 1, v: new T.Vector3(), size: 0, grow: 0, pull: 0 }))
    const c = new T.Color()
    let next = 0
    return {
      points,
      add(at, colour, { speed = 1, up = 1, life = 0.6, size: big = 0.3, grow = 0.8, pull = 0 } = {}) {
        const n = next
        next = (next + 1) % max
        Object.assign(list[n], { life, full: life, size: big, grow, pull })
        list[n].v.set((Math.random() - 0.5) * speed * 2, Math.random() * up, (Math.random() - 0.5) * speed * 2)
        at.toArray(pos, n * 3)
        c.set(colour).toArray(tint, n * 4)
      },
      step(dt) {
        list.forEach((p, n) => {
          p.life = Math.max(0, p.life - dt)
          p.v.y -= p.pull * dt
          pos[n * 3] += p.v.x * dt; pos[n * 3 + 1] += p.v.y * dt; pos[n * 3 + 2] += p.v.z * dt
          size[n] = p.life ? p.size + p.grow * (1 - p.life / p.full) : 0
          tint[n * 4 + 3] = (p.life / p.full) * 0.75
        })
        for (const name of ['position', 'tint', 'size']) g.attributes[name].needsUpdate = true
      },
    }
  })()

  const motes = (() => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(Float32Array.from({ length: 540 }, () => Math.random() * 40), 3))
    const uniforms = { time: clock, eye: { value: new T.Vector3() }, scale: puffs.points.material.uniforms.scale }
    const points = new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms,
      vertexShader: 'uniform float time, scale; uniform vec3 eye; varying float a; void main(){ vec3 drift = vec3(sin(time*.4+position.y), sin(time*.7+position.x)*.6, cos(time*.5+position.z)); vec3 w = eye - 20.0 + mod(position + drift - eye, 40.0); vec4 p = viewMatrix * vec4(w, 1.0); a = (0.4 + 0.6 * sin(time * 2.0 + position.x * 9.0)) * smoothstep(1.0, 4.0, -p.z) * smoothstep(20.0, 12.0, -p.z); gl_PointSize = 0.11 * scale / max(-p.z, 0.1); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(1.0, 0.82, 0.42, a * smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5))); }',
    }))
    points.frustumCulled = false
    scene.add(points)
    return uniforms
  })()

  // ---------------------------------------------------------------- sound, all made here

  const audio = (() => {
    let ctx, out, roll, wind, scrape, nextNote = 0, beat = 0
    const loop = (type, freq, q) => {
      const src = ctx.createBufferSource()
      src.buffer = loop.noise ??= (() => { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = b.getChannelData(0); for (let n = 0; n < d.length; n++) d[n] = Math.random() * 2 - 1; return b })()
      src.loop = true
      const filter = Object.assign(ctx.createBiquadFilter(), { type })
      filter.frequency.value = freq
      filter.Q.value = q
      const gain = ctx.createGain()
      gain.gain.value = 0
      src.connect(filter).connect(gain).connect(out)
      src.start()
      return { filter, gain }
    }
    const tone = (freq, { at = 0, long = 0.25, loud = 0.12, type = 'triangle', to } = {}) => {
      if (!ctx || !save.sound) return
      const t = ctx.currentTime + at
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, t)
      if (to) osc.frequency.exponentialRampToValueAtTime(to, t + long)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(loud, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + long)
      osc.connect(g).connect(out)
      osc.start(t)
      osc.stop(t + long + 0.02)
    }
    const CHORDS = [[196, 247, 294, 392], [165, 196, 247, 330], [131, 196, 262, 330], [147, 220, 294, 370]]
    const TUNE = [0, 2, 3, 2, 1, 3, 2, 1]
    let starStep = 0
    let starAt = 0
    return {
      tone,
      wake() {
        if (!ctx) {
          ctx = new (window.AudioContext || window.webkitAudioContext)()
          out = ctx.createGain()
          out.connect(ctx.destination)
          roll = loop('lowpass', 260, 0.6)
          wind = loop('bandpass', 700, 0.5)
          scrape = loop('bandpass', 1900, 1.4)
          this.sync()
        }
        if (ctx.state === 'suspended') ctx.resume()
      },
      sync() { if (ctx) out.gain.setTargetAtTime(save.sound ? 0.8 : 0, ctx.currentTime, 0.05) },
      ride(speed, slide, air) {
        if (!ctx) return
        const t = ctx.currentTime
        const k = speed / 26
        roll.gain.gain.setTargetAtTime(air ? 0 : k * 0.2, t, 0.05)
        roll.filter.frequency.setTargetAtTime(160 + k * 420, t, 0.1)
        wind.gain.gain.setTargetAtTime(k * k * 0.075, t, 0.1)
        scrape.gain.gain.setTargetAtTime(air ? 0 : slide * k * 0.13, t, 0.04)
      },
      music() {
        if (!ctx || ctx.state !== 'running') return
        if (nextNote < ctx.currentTime) nextNote = ctx.currentTime + 0.05
        while (nextNote < ctx.currentTime + 0.2) {
          const chord = CHORDS[Math.floor(beat / 8) % 4]
          const at = nextNote - ctx.currentTime
          tone(chord[TUNE[beat % 8]] * 2, { at, long: 0.42, loud: 0.028 })
          if (beat % 4 === 0) tone(chord[0] / 2, { at, long: 0.6, loud: 0.07, type: 'sine' })
          if (beat % 16 === 6) tone(chord[3] * 3, { at, long: 0.7, loud: 0.014, type: 'sine' })
          nextNote += 0.2
          beat++
        }
      },
      star() {
        const now = performance.now()
        starStep = now - starAt < 700 ? Math.min(starStep + 1, 7) : 0
        starAt = now
        const f = 784 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][starStep] / 12)
        tone(f, { long: 0.22, loud: 0.09 })
        tone(f * 2, { at: 0.03, long: 0.2, loud: 0.035, type: 'sine' })
      },
      thump() { tone(170, { long: 0.22, loud: 0.26, type: 'sine', to: 55 }) },
      jump() { tone(300, { long: 0.26, loud: 0.1, to: 720 }) },
      oops() { [420, 340, 260].forEach((f, n) => tone(f, { at: n * 0.11, long: 0.18, loud: 0.12 })) },
      honk() { [330, 415].forEach((f) => { tone(f, { long: 0.16, loud: 0.06, type: 'square' }); tone(f, { at: 0.22, long: 0.24, loud: 0.06, type: 'square' }) }) },
      cheer() { [523, 659, 784, 1047, 1319].forEach((f, n) => tone(f, { at: n * 0.11, long: 0.5, loud: 0.13 })) },
    }
  })()

  // ---------------------------------------------------------------- the ride

  const worlds = []
  const riders = RIDERS.map(buildRider)
  const vans = VAN_COLOURS.map((colour) => {
    const mesh = new T.Mesh(vanModel(colour), shiny)
    mesh.castShadow = true
    scene.add(mesh)
    return { mesh, s: -1, lat: -2.6, on: false, met: false }
  })
  const keys = { left: false, right: false, tuck: false, slide: false }
  let world
  let phase = 'menu' // menu, count, ride, done
  let paused = false
  let time = 0
  let player
  let field = []
  let run

  function useHill(index) {
    if (world) world.group.visible = false
    const hill = HILLS[index]
    world = worlds[index] ??= buildWorld(hill)
    world.group.visible = true
    scene.fog.color.set(hill.fog)
    sunLight.color.set(hill.sun)
    skyLight.color.set(hill.shade)
    skyLight.groundColor.set(hill.land[1])
  }

  const newState = (model, s, lat) => ({ model, s, lat, v: 0, a: 0, up: 0, vy: 0, steer: 0, slide: 0, slideFor: 0, sliding: false, tuck: 0, spin: 0, spinning: 0, down: 0, safe: 0, finish: 0, airTime: 0 })

  /** Lines everyone up: in the menu they cruise down the hill, in a race they wait at the gate. */
  function setUp(racing) {
    const mode = MODES[save.mode]
    const others = riders.filter((_, n) => n !== save.rider)
    player = newState(riders[save.rider], racing ? START : 180, racing ? 1.2 : 1)
    field = [player, ...others.map((model, n) => Object.assign(newState(model, racing ? START + 2 + n * 2.4 : 165 - n * 9, [-1.4, 3.4, -3.4][n]), { rival: true, pace: mode.rivals[n], mood: n * 2.1 }))]
    if (!racing) field.forEach((r) => { r.v = 12; r.rival = true; r.pace ??= 12; r.mood ??= 0 })
    run = { time: 0, count: 3.4, score: 0, stars: 0, combo: 1, comboFor: 0, slidePoints: 0, nextVan: 230, shake: 0 }
    world.stars.forEach((s) => { s.got = false })
    world.cones.forEach((c) => { c.hit = 0 })
    vans.forEach((v) => { v.on = false })
    drawStars(true)
    drawCones(true)
  }

  const spot = new T.Object3D()
  function drawStars(all) {
    world.stars.forEach((star, n) => {
      if (!all && (star.s < player.s - 15 || star.s > player.s + 190)) return
      world.road.at(star.s, star.lat, spot.position)
      spot.position.y += star.up + Math.sin(time * 3 + star.s) * 0.08
      spot.rotation.set(0, time * 2.2 + star.s * 0.3, 0)
      spot.scale.setScalar(star.got ? 0 : 1)
      spot.updateMatrix()
      world.starMesh.setMatrixAt(n, spot.matrix)
    })
    world.starMesh.instanceMatrix.needsUpdate = true
  }
  function drawCones(all) {
    world.cones.forEach((c, n) => {
      if (!all && !c.hit) return
      world.road.at(c.s + c.hit * 7, c.lat + c.hit * c.way, spot.position)
      spot.position.y += Math.max(0, c.hit * 5 - c.hit * c.hit * 7)
      spot.rotation.set(-Math.min(c.hit * 9, 7.9), 0, 0)
      spot.scale.setScalar(1)
      spot.updateMatrix()
      world.coneMesh.setMatrixAt(n, spot.matrix)
    })
    world.coneMesh.instanceMatrix.needsUpdate = true
  }

  const here = new T.Vector3()
  function award(points, words) {
    if (words) {
      run.combo = run.comboFor > 0 ? Math.min(run.combo + 1, 5) : 1
      run.comboFor = 5
      pop(`${words} +${points * run.combo}`)
    }
    run.score += points * run.combo
  }
  function tumble(p) {
    if (p.safe > 0 || p.down > 0) return
    p.down = 1.5
    p.sliding = false
    p.v = Math.min(p.v, 9)
    run.combo = 1
    run.comboFor = 0
    run.slidePoints = 0
    run.shake = 0.5
    audio.oops()
    audio.thump()
    pop('Oops!')
    for (let n = 0; n < 16; n++) puffs.add(p.model.root.position, '#ffd75e', { speed: 3, up: 5, life: 0.9, size: 0.18, grow: 0, pull: 8 })
  }

  function ridePlayer(p, dt) {
    const { road } = world
    const easy = save.mode === 'easy'
    const curve = road.curve(p.s)
    const flying = p.up > 0.02 || p.vy > 0
    p.safe = Math.max(0, p.safe - dt)
    if (p.down > 0) {
      p.down -= dt
      p.v = ease(p.v, 0, 1.8, dt)
      p.lat = ease(p.lat, clamp(p.lat, -3.5, 3.5), 3, dt)
      p.s += p.v * dt
      p.up = Math.max(0, p.up - 6 * dt)
      p.a = ease(p.a, 0, 6, dt)
      if (p.down <= 0) { Object.assign(p, { down: 0, v: 7, safe: 2, up: 0, vy: 0, spin: 0, spinning: 0 }) }
      return
    }
    const want = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
    p.steer = ease(p.steer, want, want ? 7 : 10, dt)
    const straight = Math.abs(road.curve(p.s + p.v * 1.2)) < 0.012
    const tuck = keys.tuck || (easy && !want && straight)
    p.tuck = ease(p.tuck, tuck && !p.sliding && !flying ? 1 : 0, 6, dt)

    if (keys.slide && flying && !p.spinning && p.up > 0.25) p.spinning = 0.001
    const wasSliding = p.sliding
    p.sliding = keys.slide && !flying && p.v > 6 && !p.spinning
    if (p.sliding) {
      if (!wasSliding) p.model.pose.dir = (Math.abs(p.steer) > 0.15 ? p.steer : curve) >= 0 ? 1 : -1
      p.slideFor += dt
      run.slidePoints += p.v * dt * 3
    } else if (wasSliding) {
      if (run.slidePoints > 18) award(Math.round(run.slidePoints), 'Slide')
      run.slidePoints = 0
      p.slideFor = 0
    }
    p.slide = ease(p.slide, p.sliding ? 1 : 0, 11, dt)

    // Speed: the hill pulls, the air holds back, a slide brakes harder the longer it lasts.
    const drag = lerp(0.0062, 0.003, p.tuck)
    let push = road.slope(p.s) * 24 - drag * p.v * p.v
    if (p.v < 9) push += 3
    if (p.sliding) push -= 1.2 + 6.5 * smooth(0.25, 0.9, p.slideFor)
    if (Math.abs(p.lat) > HALF_ROAD + 0.3 && !flying) push -= p.v * 0.55
    if (easy) { const bendLimit = Math.sqrt(17 / Math.max(Math.abs(road.curve(p.s + 14)), 0.001)); if (p.v > bendLimit) push -= 7 }
    if (p.finish) push = -p.v * 0.45
    p.v = clamp(p.v + push * dt, 0, 34)

    // Turning: wheels hold only so much sideways pull, a slide holds more.
    if (!flying) {
      const grip = MODES[save.mode].grip * (p.sliding ? 1.75 : 1) * lerp(1, 0.78, p.tuck)
      const hold = Math.min(1.7, grip / Math.max(p.v, 4))
      let turn = p.steer * hold
      const bend = curve * p.v * Math.cos(p.a)
      if (easy || p.finish) {
        turn = p.steer * 0.75 + bend + (want && !p.finish ? -p.a * 1.6 : -p.a * 3)
        if (Math.abs(p.lat) > 3.7) turn -= Math.sign(p.lat) * (Math.abs(p.lat) - 3.7) * 1.1
      }
      p.a = clamp(p.a + (turn - bend) * dt, -1.1, 1.1)
    }
    p.lat += p.v * Math.sin(p.a) * dt
    p.s += (p.v * Math.cos(p.a) * dt) / Math.max(0.4, 1 - p.lat * curve)

    if (Math.abs(p.lat) > EDGE - 0.4) {
      const side = Math.sign(p.lat)
      const hit = p.v * Math.sin(p.a) * side
      p.lat = side * (EDGE - 0.4)
      if (hit > 6 && !easy) tumble(p)
      else if (hit > 0) { p.a = -side * 0.14; p.v *= 0.86; if (hit > 1.5) { audio.thump(); run.shake = 0.2 } }
    }

    if (flying) {
      p.vy -= 13 * dt
      p.up += p.vy * dt
      p.airTime += dt
      if (p.spinning) p.spinning = Math.min(1, p.spinning + dt * 1.6)
      if (p.up <= 0) {
        Object.assign(p, { up: 0, vy: 0 })
        audio.thump()
        run.shake = 0.18
        if (p.spinning > 0.55) award(120, 'Super spin!')
        else if (p.airTime > 0.45) award(50, 'Big air!')
        p.spinning = 0
        p.airTime = 0
        for (let n = 0; n < 8; n++) puffs.add(p.model.root.position, '#f6dcc0', { speed: 1.6, up: 0.8 })
      }
      p.spin = smooth(0, 1, p.spinning) * Math.PI * 2
    } else p.spin = 0
  }

  function rideRival(r, dt) {
    const { road } = world
    const bend = Math.abs(road.curve(r.s + 12))
    const limit = Math.sqrt(12.5 / Math.max(bend, 0.001))
    const chase = r === player ? 0 : clamp((player.s - r.s) / 500, -0.13, 0.13)
    let goal = Math.min(r.pace * (1 + chase + 0.05 * Math.sin(time * 0.4 + r.mood)), limit)
    if (r.finish) goal = 3
    r.v = ease(r.v, goal, r.v < goal ? 0.55 : 1.4, dt)
    const line = clamp(Math.sin(r.s * 0.013 + r.mood) * 2.4 + road.curve(r.s + 10) * 60, -3.8, 3.8)
    let aim = line
    for (const c of world.cones) if (!c.hit && c.s > r.s && c.s < r.s + 24 && Math.abs(c.lat - aim) < 1.2) aim = c.lat + (c.lat > 0 ? -1.7 : 1.7)
    for (const v of vans) if (v.on && v.s > r.s - 4 && v.s < r.s + 50 && aim < -0.4) aim = 1.2
    for (const o of field) if (o !== r && Math.abs(o.s - r.s) < 3 && Math.abs(o.lat - r.lat) < 1.1) aim = r.lat + (r.lat >= o.lat ? 1.3 : -1.3)
    const before = r.lat
    r.lat = clamp(before + clamp(aim - before, -1, 1) * Math.min(1, r.v / 8) * 2.4 * dt, -4.4, 4.4)
    r.a = ease(r.a, Math.atan2((r.lat - before) / dt, Math.max(r.v, 4)), 6, dt)
    r.s += (r.v * dt) / Math.max(0.5, 1 - r.lat * road.curve(r.s))
    r.steer = ease(r.steer, r.a * 1.5, 5, dt)
    const slows = r.v > limit * 0.97 && bend > 0.018
    if (slows && !r.sliding) r.model.pose.dir = Math.sign(road.curve(r.s + 12)) || 1
    r.sliding = slows
    r.slide = ease(r.slide, slows ? 0.9 : 0, 7, dt)
    r.tuck = ease(r.tuck, bend < 0.008 && r.v > 12 ? 0.9 : 0, 3, dt)
  }

  function meetThings(p, dt) {
    const { road } = world
    const easy = save.mode === 'easy'
    for (const star of world.stars) {
      if (star.got || Math.abs(star.s - p.s) > 1.3 || Math.abs(star.lat - p.lat) > (easy ? 1.5 : 1.1) || Math.abs(star.up - 0.8 - p.up) > 1.5) continue
      star.got = true
      run.stars++
      award(10)
      audio.star()
      road.at(star.s, star.lat, here).y += star.up
      for (let n = 0; n < 7; n++) puffs.add(here, '#ffd34d', { speed: 2.2, up: 3, life: 0.5, size: 0.14, grow: 0, pull: 6 })
    }
    if (p.up === 0 && !p.down) for (const r of world.ramps) if (p.s > r.s - 1.4 && p.s < r.s + 2 && Math.abs(p.lat - r.lat) < 1.9 && p.v > 6) {
      p.vy = 3.6 + p.v * 0.09
      p.up = 0.85
      p.airTime = 0
      p.sliding = false
      audio.jump()
      break
    }
    for (const c of world.cones) {
      if (c.hit) { c.hit = Math.min(c.hit + dt, 0.88); continue }
      if (Math.abs(c.s - p.s) < 0.9 && Math.abs(c.lat - p.lat) < 0.6 && p.up < 0.6 && !p.down) {
        c.hit = 0.01
        c.way = (c.lat - p.lat) * 8 + (Math.random() - 0.5) * 3
        p.v *= easy ? 0.88 : 0.76
        run.combo = 1
        run.comboFor = 0
        audio.thump()
        pop('Bonk!')
      }
    }
    drawCones(false)

    if (p.s > run.nextVan && p.s < FINISH - 260) {
      const v = vans.find((x) => !x.on)
      if (v) Object.assign(v, { on: true, met: false, honked: false, s: p.s + 190 })
      run.nextVan = p.s + 1700 / MODES[save.mode].cars
    }
    for (const v of vans) {
      if (!v.on) continue
      const gap = v.s - p.s
      if (!v.honked && gap < 48 && p.lat < 0) { v.honked = true; audio.honk() }
      if (Math.abs(gap) < 2.6 && Math.abs(v.lat - p.lat) < 1.45 && p.up < 1.9) {
        if (easy) { p.lat = v.lat + 1.6; p.a = 0.2; if (!v.met) { p.v *= 0.6; audio.thump(); pop('Beep beep!') } } else tumble(p)
        v.met = true
      } else if (!v.met && gap < -2.6) {
        v.met = true
        if (Math.abs(v.lat - p.lat) < MODES[save.mode].gap && !p.down) award(40, 'Close one!')
      }
    }
    for (const o of field) {
      if (o === p || p.up > 0.5) continue
      const side = p.lat - o.lat
      if (Math.abs(o.s - p.s) < 1.3 && Math.abs(side) < 0.8) { p.lat += Math.sign(side || 1) * 1.8 * dt; o.lat -= Math.sign(side || 1) * 1.8 * dt }
    }
    run.comboFor = Math.max(0, run.comboFor - dt)
    if (!run.comboFor) run.combo = 1
  }

  function step(dt) {
    if (phase === 'count') {
      const before = Math.ceil(run.count)
      run.count -= dt
      const now = Math.ceil(run.count)
      if (now !== before && now >= 0) {
        $('count').textContent = now ? now : 'Go!'
        audio.tone(now ? 440 : 880, { long: now ? 0.2 : 0.5, loud: 0.16 })
        $('count').animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.3 }, { transform: 'scale(.9)', opacity: 0 }], { duration: 950, fill: 'forwards' })
      }
      if (run.count <= 0) { phase = 'ride'; field.forEach((r) => { r.v = r.rival ? 5 : 6 }) }
      return
    }
    if (phase === 'menu') {
      field.forEach((r) => rideRival(r, dt))
      if (player.s > FINISH - 140) setUp(false)
      return
    }
    run.time += dt
    ridePlayer(player, dt)
    field.forEach((r) => { if (r.rival) rideRival(r, dt) })
    if (phase === 'ride') meetThings(player, dt)
    vans.forEach((v) => { if (v.on) { v.s -= 7 * dt; if (v.s < player.s - 40) v.on = false } })
    field.forEach((r) => { r.s = Math.min(r.s, ROAD_END - 30); if (!r.finish && r.s >= FINISH) r.finish = run.time })
    if (phase === 'ride' && player.finish) finish()
  }

  const placeOf = () => 1 + field.filter((r) => r !== player && (player.finish ? r.finish && r.finish < player.finish : r.s > player.s)).length

  // ---------------------------------------------------------------- picture

  const eye = new T.Vector3()
  const look = new T.Vector3()
  let camHeading = 0
  let camReady = false

  function drawRider(r, dt) {
    const { road } = world
    const { root, pose, rig, board } = r.model
    road.at(r.s, r.lat, root.position)
    root.position.y += r.up
    root.rotation.order = 'YXZ'
    root.rotation.set(-Math.atan(road.slope(r.s)), -(road.heading(r.s) + r.a), 0)
    const waiting = phase === 'count' ? Math.max(0, Math.sin(time * 1.5 + r.lat)) : 0
    const bend = clamp((road.curve(r.s) * r.v * r.v) / 14, -0.8, 0.8)
    pose.lean = ease(pose.lean, r.up > 0.1 ? 0 : clamp(bend * 0.8 + r.steer * 0.5, -1, 1), 8, dt)
    pose.slide = r.slide
    pose.tuck = r.tuck
    pose.air = ease(pose.air, r.up > 0.1 ? 1 : 0, 10, dt)
    pose.spin = r.spin
    pose.wave = ease(pose.wave, r.finish && phase === 'done' ? 1 : waiting * 0.6, 5, dt)
    poseRider(r.model, time)
    rig.position.y = 0
    if (r.down > 0) {
      const t = 1.5 - r.down
      rig.position.y = Math.abs(Math.sin(t * 4.2)) * 0.8 * (1 - t / 1.5)
      rig.rotation.x = -smooth(0, 1.1, t) * Math.PI * 2
      board.rotation.z = t * 7
      board.position.y = Math.abs(Math.sin(t * 5)) * 0.7
    }
    root.visible = !(r.safe > 0 && !r.down && Math.sin(time * 30) > 0.3)
    if (r.sliding && r.up === 0 && Math.random() < dt * 48) {
      here.copy(root.position)
      here.y += 0.1
      puffs.add(here, '#fff0dc', { speed: 0.8, up: 0.7, life: 0.7, size: 0.16, grow: 0.9 })
    }
  }

  function drawCamera(dt) {
    const { road } = world
    const portrait = camera.aspect < 0.9
    const menu = phase === 'menu'
    const heading = road.heading(player.s) + player.a * 0.55
    const speed = player.v / 26
    camHeading = camReady ? ease(camHeading, heading, 7, dt) : heading
    const p = player.model.root.position
    let back = portrait ? 6 : 4.9
    let height = portrait ? 2.7 : 2.05
    let turn = camHeading
    if (menu) { turn += Math.PI + 0.62 + Math.sin(time * 0.13) * 0.32; back = portrait ? 5.6 : 5; height = 1.15 }
    if (phase === 'done') { turn += 2.5; back = 4.4; height = 1.5 }
    here.set(p.x - Math.sin(turn) * back, p.y - player.up * 0.5 + height, p.z + Math.cos(turn) * back)
    // behind the rider means uphill, so stay above the road there
    if (!menu && phase !== 'done') here.y += road.slope(player.s) * back
    if (camReady) { eye.x = here.x; eye.z = here.z; eye.y = ease(eye.y, here.y, 12, dt) } else eye.copy(here)
    if (menu) look.set(p.x, p.y - (portrait ? 0.05 : 0.45), p.z)
    else if (phase === 'done') look.set(p.x, p.y + 0.9, p.z)
    else { road.at(player.s + 9, player.lat * 0.75, look); look.y += 0.9 + player.up * 0.4 }
    camReady = true
    camera.position.copy(eye)
    if (run.shake > 0) {
      run.shake = Math.max(0, run.shake - dt)
      camera.position.x += (Math.random() - 0.5) * run.shake * 0.35
      camera.position.y += (Math.random() - 0.5) * run.shake * 0.35
    }
    camera.lookAt(look)
    if (!menu && phase !== 'done') camera.rotateZ(-player.model.pose.lean * 0.035)
    const fov = (portrait ? 68 : 56) + (menu ? 0 : speed * speed * 14)
    if (Math.abs(fov - camera.fov) > 0.05) { camera.fov = ease(camera.fov, fov, 4, dt); camera.updateProjectionMatrix() }
    here.set(-Math.sin(camHeading) * -14, 0, Math.cos(camHeading) * -14).add(p)
    sunLight.target.position.copy(here)
    sunLight.position.copy(here).addScaledVector(SUN, 95)
    world.sky.position.copy(eye)
    motes.eye.value.copy(eye)
    motes.scale.value = renderer.domElement.height * 0.9
  }

  function drawVans() {
    for (const v of vans) {
      v.mesh.visible = v.on
      if (!v.on) continue
      world.road.at(v.s, v.lat, v.mesh.position)
      v.mesh.rotation.order = 'YXZ'
      v.mesh.rotation.set(Math.atan(world.road.slope(v.s)), Math.PI - world.road.heading(v.s), 0)
    }
  }

  // ---------------------------------------------------------------- screen

  const clockText = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`
  const placeText = (n) => ['1st', '2nd', '3rd', '4th'][n - 1]
  const write = (id, text) => { const el = $(id); if (el.textContent !== text) el.textContent = text }
  function pop(text) {
    $('pop').textContent = text
    $('pop').animate([{ opacity: 0, transform: 'translateY(16px) scale(.7)' }, { opacity: 1, transform: 'none', offset: 0.15 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: 'translateY(-24px)' }], { duration: 1300 })
  }
  function drawHud() {
    write('place', placeText(placeOf()))
    write('time', clockText(run.time))
    write('score', String(run.score))
    write('combo', run.combo > 1 ? `×${run.combo}` : '')
    write('speed', String(Math.round(player.v * 3.6)))
    field.forEach((r) => { if (r.dot) r.dot.style.top = `${clamp((r.s - START) / (FINISH - START), 0, 1) * 100}%` })
  }

  const face = (look) => {
    const ears = {
      point: `<path d="M18 40L22 10l22 16zM82 40L78 10 56 26z" fill="${look.fur}"/>`,
      panda: '<circle cx="24" cy="25" r="13" fill="#33233d"/><circle cx="76" cy="25" r="13" fill="#33233d"/>',
      frog: `<circle cx="31" cy="28" r="15" fill="${look.fur}"/><circle cx="69" cy="28" r="15" fill="${look.fur}"/>`,
      bunny: `<ellipse cx="36" cy="20" rx="9" ry="19" fill="${look.fur}"/><ellipse cx="64" cy="20" rx="9" ry="19" fill="${look.fur}"/><ellipse cx="36" cy="21" rx="4" ry="13" fill="#ffb3c6"/><ellipse cx="64" cy="21" rx="4" ry="13" fill="#ffb3c6"/>`,
    }[look.ear]
    const y = look.ear === 'frog' ? 28 : 51
    const patch = look.ear === 'panda' ? '<ellipse cx="33" cy="52" rx="10" ry="12" fill="#33233d"/><ellipse cx="67" cy="52" rx="10" ry="12" fill="#33233d"/>' : ''
    const eye = (x) => `<circle cx="${x}" cy="${y}" r="6.5" fill="#fff"/><circle cx="${x}" cy="${y}" r="4.2" fill="#33233d"/>`
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${ears}<ellipse cx="50" cy="56" rx="35" ry="31" fill="${look.fur}"/><ellipse cx="50" cy="69" rx="19" ry="13" fill="${look.pale}"/>${patch}${eye(33)}${eye(67)}<path d="M43 71q7 7 14 0" stroke="#33233d" stroke-width="3" fill="none" stroke-linecap="round"/>${look.ear === 'frog' ? '' : '<ellipse cx="50" cy="63" rx="5" ry="3.6" fill="#33233d"/>'}</svg>`
  }
  const postcard = (hill, n) => {
    const art = [
      '<path d="M0 62h200v38H0z" fill="#3b86a8"/><path d="M84 66h34M76 74h50M88 82h30" stroke="#ffe0a0" stroke-width="3"/><path d="M200 34Q130 46 112 100h88z" fill="#a9b34d"/><path d="M150 100q-6-26 34-52" stroke="#6d6270" stroke-width="9" fill="none"/><path d="M40 66l12-22v22zM36 68h22l-4 6H40z" fill="#fff6e8"/>',
      '<path d="M0 70q60-22 110-6t90-10v46H0z" fill="#5c8a4a"/><path d="M96 100q20-20 2-34" stroke="#6d6270" stroke-width="10" fill="none"/><path d="M14 84l17-52 17 52zM46 90l14-42 14 42zM126 88l17-56 17 56zM160 92l15-46 15 46z" fill="#2f6650"/>',
      '<path d="M0 78h200v22H0z" fill="#e09a58"/><path d="M8 80l6-46h34l8 46zM140 80l4-56h38l10 56z" fill="#b8512f"/><path d="M12 52h40M142 44h44M141 62h48" stroke="#e59058" stroke-width="5"/><path d="M92 100q22-10 6-22" stroke="#6d6270" stroke-width="10" fill="none"/><path d="M74 80V58M74 70h-8v-7M74 72h7v-7" stroke="#5d9356" stroke-width="5" fill="none" stroke-linecap="round"/>',
    ][n]
    return `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky${n}" x2="0" y2="1"><stop stop-color="${hill.sky[0]}"/><stop offset=".7" stop-color="${hill.sky[1]}"/></linearGradient></defs><path d="M0 0h200v100H0z" fill="url(#sky${n})"/><circle cx="101" cy="52" r="15" fill="#fff0b8"/>${art}</svg>`
  }

  $('riders').innerHTML = RIDERS.map((r, n) => `<button role="radio" data-rider="${n}" aria-label="${r.name}" title="${r.name}">${face(r)}</button>`).join('')
  $('hills').innerHTML = HILLS.map((h, n) => `<button role="radio" data-hill="${n}">${postcard(h, n)}<b>${h.name}</b><small></small></button>`).join('')

  function drawMenu() {
    document.querySelectorAll('[data-rider]').forEach((b) => b.setAttribute('aria-checked', +b.dataset.rider === save.rider))
    document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-checked', b.dataset.mode === save.mode))
    document.querySelectorAll('[data-hill]').forEach((b) => {
      const n = +b.dataset.hill
      const best = save.best[`${HILLS[n].id}-${save.mode}`]
      b.setAttribute('aria-checked', n === save.hill)
      b.querySelector('small').textContent = best ? `Best ${clockText(best.time)}` : HILLS[n].note
    })
    document.querySelectorAll('[data-sound]').forEach((b) => {
      b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/>${save.sound ? '<path d="M16 9a4 4 0 010 6M18.6 6.4a8 8 0 010 11.2"/>' : '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>'}</svg>`
      b.setAttribute('aria-pressed', save.sound)
    })
  }

  function choose(change) {
    const newHill = change.hill !== undefined && change.hill !== save.hill
    Object.assign(save, change)
    store()
    if (newHill) { useHill(save.hill); camReady = false }
    if (phase === 'menu') setUp(false)
    drawMenu()
    audio.tone(620, { long: 0.1, loud: 0.07 })
  }
  function toggleSound() { save.sound = !save.sound; store(); audio.sync(); drawMenu() }

  function showMenu() {
    phase = 'menu'
    paused = false
    camReady = false
    game.className = 'is-menu'
    $('panel').hidden = true
    setUp(false)
    drawMenu()
  }
  function startRace() {
    audio.wake()
    game.className = ''
    $('panel').hidden = true
    paused = false
    phase = 'count'
    camReady = false
    Object.keys(keys).forEach((k) => { keys[k] = false })
    setUp(true)
    $('dots').replaceChildren(...field.map((r) => {
      r.dot = document.createElement('em')
      r.dot.style.background = r.model.look.fur
      if (r === player) r.dot.className = 'me'
      return r.dot
    }))
    document.activeElement?.blur?.()
  }
  function showPanel(title, body, main) {
    $('panel-title').textContent = title
    $('panel-body').innerHTML = body
    $('again').textContent = main
    $('panel').hidden = false
    $('again').focus()
  }
  function pause(on) {
    if (phase !== 'ride' && phase !== 'count') return
    paused = on
    audio.ride(0, 0, false)
    if (on) showPanel('Paused', '', 'Keep going')
    else { $('panel').hidden = true; document.activeElement?.blur?.() }
  }
  function finish() {
    phase = 'done'
    camReady = false
    if (player.sliding) player.sliding = false
    const place = placeOf()
    const bonus = [500, 300, 150, 50][place - 1]
    run.score += bonus
    const key = `${HILLS[save.hill].id}-${save.mode}`
    const best = save.best[key]
    const isNew = !best || player.finish < best.time
    save.best[key] = { time: isNew ? player.finish : best.time, score: Math.max(run.score, best?.score ?? 0) }
    store()
    audio.cheer()
    drawHud()
    const p = player.model.root.position
    for (let n = 0; n < 90; n++) { here.copy(p).y += 2; puffs.add(here, ['#ff6f4e', '#ffc845', '#3aa7a0', '#fff6e4', '#c8b2e6'][n % 5], { speed: 5, up: 9, life: 2.4, size: 0.17, grow: 0, pull: 7 }) }
    setTimeout(() => {
      if (phase !== 'done') return
      game.className = 'is-over'
      showPanel(place === 1 ? 'You won!' : `${placeText(place)} place!`, `${isNew ? '<p class="new">New best time!</p>' : ''}<dl><dt>Time</dt><dd>${clockText(player.finish)}</dd><dt>Best time</dt><dd>${clockText(save.best[key].time)}</dd><dt>Stars</dt><dd>${run.stars} of ${world.stars.length}</dd><dt>Score</dt><dd>${run.score}</dd></dl>`, 'Ride again')
    }, 1900)
  }

  // ---------------------------------------------------------------- keys, taps and buttons

  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'tuck', KeyW: 'tuck', Space: 'slide', ArrowDown: 'slide', KeyS: 'slide' }
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code === 'KeyM' && !e.repeat) return toggleSound()
    if (phase === 'menu') {
      const move = { ArrowLeft: { hill: (save.hill + 2) % 3 }, ArrowRight: { hill: (save.hill + 1) % 3 }, ArrowUp: { rider: (save.rider + 1) % 4 }, ArrowDown: { rider: (save.rider + 3) % 4 } }[e.code]
      if (move) { e.preventDefault(); choose(move) }
      if ((e.code === 'Enter' || e.code === 'Space') && !e.target.closest?.('button')) { e.preventDefault(); startRace() }
      return
    }
    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) return pause(!paused)
    if (paused || !$('panel').hidden) return
    if (KEYS[e.code]) { e.preventDefault(); keys[KEYS[e.code]] = true }
  })
  addEventListener('keyup', (e) => { if (KEYS[e.code]) keys[KEYS[e.code]] = false })
  document.querySelectorAll('[data-key]').forEach((b) => {
    const set = (on) => (e) => { e.preventDefault(); keys[b.dataset.key] = on; b.classList.toggle('on', on) }
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); set(true)(e) })
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, set(false))
    b.addEventListener('contextmenu', (e) => e.preventDefault())
  })
  game.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    audio.wake()
    if (b.dataset.hill) choose({ hill: +b.dataset.hill })
    else if (b.dataset.rider) choose({ rider: +b.dataset.rider })
    else if (b.dataset.mode) choose({ mode: b.dataset.mode })
    else if ('sound' in b.dataset) toggleSound()
    else if (b.id === 'go') startRace()
    else if (b.id === 'pause') pause(true)
    else if (b.id === 'leave') showMenu()
    else if (b.id === 'again') { if (paused) pause(false); else startRace() }
  })
  addEventListener('blur', () => { Object.keys(keys).forEach((k) => { keys[k] = false }); pause(true) })
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); audio.ride(0, 0, false) } })

  // ---------------------------------------------------------------- every frame

  const TICK = 1 / 120
  let last = 0
  let spare = 0
  let slow = 0
  let frames = 0
  function frame(now) {
    requestAnimationFrame(frame)
    const real = (now - last) / 1000
    last = now
    const dt = clamp(real, 0.001, 0.05)
    if (!paused) {
      time += dt
      clock.value = time
      spare += dt
      while (spare >= TICK) { step(TICK); spare -= TICK }
      field.forEach((r) => drawRider(r, dt))
      drawVans()
      drawStars(false)
      puffs.step(dt)
      drawCamera(dt)
      audio.ride(phase === 'ride' ? player.v : 0, player.slide, player.up > 0)
      if (phase === 'ride' || phase === 'count') drawHud()
      audio.music()
    }
    composer.render()
    frames++
    if (real > 1 / 42 && real < 0.2) slow++
    if (frames === 90) {
      if (slow > 45 && quality > 0.5) { quality = Math.max(0.5, quality - 0.15); resize() }
      frames = slow = 0
    }
  }

  useHill(save.hill)
  resize()
  showMenu()
  requestAnimationFrame((now) => { last = now; frame(now) })
  // For checks from the browser console.
  window.__glide = { state: () => ({ phase, place: placeOf(), run: { ...run }, s: player.s, lat: player.lat, v: player.v, up: player.up, down: player.down, slide: player.slide, bend: world.road.curve(player.s + player.v * 0.7), field: field.map((r) => ({ name: r.model.look.name, s: r.s, finish: r.finish })), quality }), skip: (seconds) => { for (let t = 0; t < seconds; t += TICK) step(TICK) }, jump: (s) => { player.s = s } }
})()
