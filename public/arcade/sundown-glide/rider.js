// A rider: a skinned body moved by where its joints should be, so riding, sliding and falling all use the same few points.
import * as T from './three.js'
import { patch } from './view.js'
import { clamp, ease, lerp, smooth } from './util.js'

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const DECK = 0.118
const SIDES = ['L', 'R']

export const RIDERS = [
  { name: 'You', shirt: '#d9d4c8', print: true, helmet: '#9c1f14', stripe: '#efe9dc', jeans: '#56606c', wheels: '#d8402c', skin: '#b98363' },
  { name: 'Rook', shirt: '#5e1a1c', helmet: '#d9d9d4', stripe: '#27406b', jeans: '#8a7a5c', wheels: '#2fae6a', skin: '#8a5a40' },
  { name: 'Vega', shirt: '#20303c', helmet: '#d99a1f', stripe: '#1c1c1c', jeans: '#2b2d33', wheels: '#e9e2cf', skin: '#c99a7c' },
]

function shirtPrint() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  g.translate(256, 232)
  // a sun with a road running into it
  g.save()
  g.beginPath()
  g.arc(0, 0, 150, 0, 7)
  g.clip()
  const sky = g.createLinearGradient(0, -150, 0, 150)
  sky.addColorStop(0, '#f2b33a')
  sky.addColorStop(0.55, '#e2632a')
  sky.addColorStop(1, '#a92a2a')
  g.fillStyle = sky
  g.fillRect(-160, -160, 320, 320)
  g.fillStyle = '#241b2b'
  g.beginPath()
  g.moveTo(-170, 70); g.lineTo(-90, 14); g.lineTo(-30, 52); g.lineTo(48, -6); g.lineTo(170, 74); g.lineTo(170, 170); g.lineTo(-170, 170)
  g.fill()
  g.fillStyle = '#e9e2d2'
  g.beginPath()
  g.moveTo(-6, 60); g.bezierCurveTo(60, 84, -70, 100, 10, 160); g.lineTo(60, 160); g.bezierCurveTo(-20, 104, 90, 80, 2, 60)
  g.fill()
  g.restore()
  g.fillStyle = '#241b2b'
  g.textAlign = 'center'
  g.font = 'italic 900 66px "Arial Black", Impact, system-ui, sans-serif'
  g.fillText('SUNDOWN', 0, 218)
  g.font = '700 25px system-ui, sans-serif'
  g.letterSpacing = '9px'
  g.fillText('GLIDE CLUB', 4, 254)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** Riders stay sharp while the road blurs past: they are marked in the picture's alpha. */
const mark = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = 0.0;') }
const plain = (options, key = '') => { const m = new T.MeshPhysicalMaterial(options); m.userData.key = 'rider' + key; return patch(m, mark) }

function cloth(look, tex, kind) {
  const shirt = kind === 'tee'
  const m = new T.MeshStandardMaterial({ color: shirt ? look.shirt : look.jeans, roughness: 0.92, side: T.DoubleSide })
  m.userData.key = `cloth${kind}${look.print ? 1 : 0}`
  const wind = { value: 0 }
  m.userData.wind = wind
  return patch(m, (shader) => {
    mark(shader)
    Object.assign(shader.uniforms, { weave: { value: tex.denim }, weaveBump: { value: tex.denim_n }, print: { value: tex.print }, wind })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vCloth; varying float vBack; varying vec3 vRest; uniform float uTime, wind;${shirt ? ' attribute vec3 color;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vCloth = uv; vRest = position; vBack = ${shirt ? 'color.r' : '0.0'};
        ${shirt ? `float loose = smoothstep(1.42, 0.95, position.y) * step(abs(position.x), 0.3) + smoothstep(0.24, 0.32, abs(position.x)) * 0.5;
        float flap = sin(position.y * 24.0 - uTime * 31.0 + position.x * 9.0) * 0.6 + sin(position.y * 41.0 - uTime * 47.0 - position.x * 17.0) * 0.4;
        transformed += normal * loose * wind * (0.012 + 0.02 * color.r + flap * 0.011);` : `float loose = smoothstep(0.62, 0.12, position.y); transformed += normal * loose * wind * sin(position.y * 38.0 - uTime * 36.0 + position.z * 14.0) * 0.006;`}`)
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCloth; varying float vBack; varying vec3 vRest; uniform sampler2D weave, weaveBump, print;')
      .replace('#include <map_fragment>', shirt ? `
        vec2 t = vRest.xy * 7.0; float thread = texture2D(weave, t).g; diffuseColor.rgb *= 0.86 + thread * 0.3; diffuseColor.rgb *= 0.9 + 0.1 * sin(vRest.y * 6.0 + vRest.x * 4.0);
        ${look.print ? `vec2 q = vec2(0.5 - vRest.x / 0.36, (vRest.y - 1.02) / 0.36); if (vBack > 0.55 && q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) { vec4 ink = texture2D(print, q); diffuseColor.rgb = mix(diffuseColor.rgb, ink.rgb * 0.92, ink.a * (0.8 + thread * 0.2)); }` : ''}` : `
        vec2 t = vec2(atan(vRest.x - sign(vRest.x) * 0.13, vRest.z) * 0.11, vRest.y) * 3.2; vec3 w = texture2D(weave, t).rgb; float faded = smoothstep(0.02, 0.1, vRest.z) * smoothstep(0.3, 0.75, vRest.y);
        diffuseColor.rgb *= (0.5 + dot(w, vec3(0.333)) * 1.6) * (1.0 + faded * 0.55); float seam = smoothstep(0.006, 0.002, abs(abs(vRest.x) - 0.225 + (0.9 - vRest.y) * 0.02)) * 0.3; diffuseColor.rgb *= 1.0 - seam;`)
      .replace('#include <normal_fragment_maps>', `vec3 wb = texture2D(weaveBump, t).xyz * 2.0 - 1.0; normal = normalize(normal + vec3(wb.xy, 0.0) * ${shirt ? '0.16' : '0.4'});`)
  })
}

function buildBoard(look) {
  const g = new T.Group()
  const L = 0.98
  const rows = 40
  const cols = 10
  const pos = []
  const index = []
  const side = (y0) => {
    const base = pos.length / 3
    for (let r = 0; r <= rows; r++) {
      const u = (r / rows) * 2 - 1
      const w = 0.125 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 5), 0.42) * (1 - 0.14 * Math.exp(-(((Math.abs(u) - 0.66) / 0.12) ** 2)))
      for (let c = 0; c <= cols; c++) { const x = ((c / cols) * 2 - 1) * w; pos.push(x, y0 + (x / 0.125) ** 2 * 0.012 + Math.max(0, Math.abs(u) - 0.78) ** 2 * 0.9, (u * L) / 2) }
    }
    return base
  }
  const top = side(0)
  const low = side(-0.014)
  for (const [b, up] of [[top, true], [low, false]]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = b + r * (cols + 1) + c; const d = a + cols + 1; index.push(...(up ? [a, d, a + 1, a + 1, d, d + 1] : [a, a + 1, d, a + 1, d + 1, d])) }
  for (let r = 0; r < rows; r++) for (const c of [0, cols]) { const a = top + r * (cols + 1) + c; const b = low + r * (cols + 1) + c; const n = cols + 1; index.push(...(c ? [a, a + n, b, b, a + n, b + n] : [a, b, a + n, b, b + n, a + n])) }
  const deck = new T.BufferGeometry()
  deck.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  deck.setIndex(index)
  deck.addGroup(0, rows * cols * 6, 0)
  deck.addGroup(rows * cols * 6, index.length - rows * cols * 6, 1)
  deck.computeVertexNormals()
  const board = new T.Mesh(deck, [plain({ color: '#121212', roughness: 0.98 }), plain({ color: '#9a6a3c', roughness: 0.5, clearcoat: 0.4 })])
  board.position.y = DECK - 0.012
  g.add(board)
  const metal = plain({ color: '#a9abad', metalness: 1, roughness: 0.32 })
  const rubber = plain({ color: look.wheels, roughness: 0.42, clearcoat: 0.3 })
  const wheel = new T.LatheGeometry([[0.012, -0.026], [0.029, -0.027], [0.035, -0.02], [0.036, 0], [0.035, 0.02], [0.029, 0.027], [0.012, 0.026]].map(([x, y]) => new T.Vector2(x, y)), 26).rotateZ(Math.PI / 2)
  const wheels = []
  const trucks = [-1, 1].map((end) => {
    const t = new T.Group()
    t.position.set(0, 0, end * 0.355)
    const add = (geometry, m, x, y, z) => { const o = new T.Mesh(geometry, m); o.position.set(x, y, z); t.add(o); return o }
    add(new T.BoxGeometry(0.056, 0.012, 0.08), metal, 0, DECK - 0.034, 0)
    add(new T.CylinderGeometry(0.012, 0.018, 0.05, 10), metal, 0, DECK - 0.052, 0).rotation.x = end * 0.5
    add(new T.CylinderGeometry(0.0085, 0.0085, 0.27, 10).rotateZ(Math.PI / 2), metal, 0, 0.036, 0)
    add(new T.BoxGeometry(0.15, 0.022, 0.026), metal, 0, 0.044, 0)
    for (const x of [-1, 1]) wheels.push(add(wheel, rubber, x * 0.106, 0.036, 0))
    g.add(t)
    return t
  })
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  return { group: g, trucks, wheels, deck: board }
}

// ---------------------------------------------------------------- the skeleton

const basis = (() => {
  const x = V(); const y = V(); const z = V(); const m = new T.Matrix4()
  /** The turn that takes +y to "up" and +z as near as it can to "ahead". */
  return (up, ahead, out) => { y.copy(up).normalize(); x.crossVectors(y, ahead).normalize(); z.crossVectors(x, y); return out.setFromRotationMatrix(m.makeBasis(x, y, z)) }
})()
/** The turn that takes one pair of directions (along, hinge) to another. */
const pairTurn = (() => {
  const a = new T.Matrix4(); const b = new T.Matrix4(); const c = V(); const h = V(); const d = V()
  const frame = (m, along, hinge) => { d.copy(along).normalize(); h.copy(hinge).addScaledVector(d, -hinge.dot(d)).normalize(); return m.makeBasis(d, h, c.crossVectors(d, h)) }
  return (d0, h0, d1, h1, out) => { frame(a, d0, h0); frame(b, d1, h1); return out.setFromRotationMatrix(b.multiply(a.transpose())) }
})()

export async function loadRiders(load) {
  const [file, denim, denimBump] = await Promise.all([load.model('rider'), load.texture('denim', true), load.texture('denim_n', false)])
  const tex = { denim, denim_n: denimBump, print: shirtPrint() }
  return (look) => buildRider(file, look, tex)
}

function buildRider(file, look, tex) {
  const root = new T.Group()
  const rig = new T.Group()
  root.add(rig)
  // a copy of its own, with its own bones
  const copy = file.clone(true)
  const bones = {}
  copy.traverse((o) => { if (o.name && !o.isMesh) bones[o.name] = o })
  const looks = {
    tee: cloth(look, tex, 'tee'), jeans: cloth(look, tex, 'jeans'),
    shoes: plain({ color: '#1d1d1f', roughness: 0.8 }), sole: plain({ color: '#d8d3c6', roughness: 0.8 }),
    skin: plain({ color: look.skin, roughness: 0.55, sheen: 0.3, sheenRoughness: 0.5, sheenColor: new T.Color('#ff9a70') }), glove: plain({ color: '#141416', roughness: 0.75 }),
    visor: plain({ color: '#0a0a0c', roughness: 0.05, metalness: 0.6, clearcoat: 1 }, 'v'),
    helmet: (() => { const m = new T.MeshPhysicalMaterial({ color: look.helmet, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, side: T.DoubleSide }); m.userData.key = 'helmet'; return patch(m, (s) => { mark(s); s.uniforms.stripe = { value: new T.Color(look.stripe) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; uniform vec3 stripe;').replace('#include <map_fragment>', 'float e = fwidth(vRest.x); float a = abs(vRest.x); diffuseColor.rgb = mix(diffuseColor.rgb, stripe, smoothstep(0.034 + e, 0.034 - e, a)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02), smoothstep(0.005, 0.0, abs(a - 0.041)) + smoothstep(1.592, 1.588, vRest.y)); if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.012);') }) })(),
  }
  const meshes = []
  copy.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o) })
  meshes.forEach((o) => {
    const names = o.skeleton.bones.map((b) => b.name)
    o.bind(new T.Skeleton(names.map((n) => bones[n]), o.skeleton.boneInverses), o.bindMatrix)
    o.material = looks[o.name.replace('part_', '')] ?? looks[o.material.name]
    o.frustumCulled = false
    o.castShadow = o.receiveShadow = true
  })
  rig.add(copy)
  const board = buildBoard(look)
  root.add(board.group)

  // where everything is when the body stands at rest
  const rest = {}
  copy.updateMatrixWorld(true)
  const inverse = copy.matrixWorld.clone().invert()
  for (const n in bones) rest[n] = V().setFromMatrixPosition(bones[n].matrixWorld).applyMatrix4(inverse)
  const dir = (a, b) => rest[b].clone().sub(rest[a])
  const limbs = {}
  for (const s of SIDES) for (const [kind, a, b, c] of [['arm', 'arm', 'fore', 'hand'], ['leg', 'thigh', 'shin', 'foot']]) {
    const one = dir(a + s, b + s)
    const two = dir(b + s, c + s)
    limbs[kind + s] = { names: [a + s, b + s, c + s], one, two, l1: one.length(), l2: two.length(), hinge: V().crossVectors(one, two).normalize() }
  }
  const q = Object.fromEntries(Object.keys(bones).map((n) => [n, new T.Quaternion()]))
  const parent = { waist: 'pelvis', chest: 'waist', neck: 'chest', head: 'neck' }
  for (const s of SIDES) Object.assign(parent, { ['clav' + s]: 'chest', ['arm' + s]: 'clav' + s, ['fore' + s]: 'arm' + s, ['hand' + s]: 'fore' + s, ['thigh' + s]: 'pelvis', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s })
  const order = ['pelvis', 'waist', 'chest', 'neck', 'head', ...SIDES.flatMap((s) => ['clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot'].map((n) => n + s))]
  const at = Object.fromEntries(order.map((n) => [n, V()]))
  const t1 = V(); const t2 = V(); const t3 = V(); const t4 = V(); const tq = new T.Quaternion()
  const apply = () => { for (const n of order) { const up = parent[n]; if (up) bones[n].quaternion.copy(tq.copy(q[up]).invert().multiply(q[n])); else { bones[n].quaternion.copy(q[n]); bones[n].position.copy(at.pelvis) } } }
  const place = (n) => at[n].copy(rest[n]).sub(rest[parent[n]]).applyQuaternion(q[parent[n]]).add(at[parent[n]])

  /** Bends a limb so its end reaches a point, with elbow or knee towards "pole". */
  function reach(name, target, pole) {
    const { names: [a, b, c], one, two, l1, l2, hinge } = limbs[name]
    const from = at[a]
    t1.subVectors(target, from)
    const d = clamp(t1.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004)
    t1.normalize()
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    const out = Math.sqrt(Math.max(0, l1 * l1 - along * along))
    t2.copy(pole).addScaledVector(t1, -pole.dot(t1)).normalize()
    at[b].copy(from).addScaledVector(t1, along).addScaledVector(t2, out)
    at[c].copy(from).addScaledVector(t1, d)
    t2.subVectors(at[b], from)
    t3.subVectors(at[c], at[b])
    t4.crossVectors(t2, t3).normalize()
    pairTurn(one, hinge, t2, t4, q[a])
    pairTurn(two, hinge, t3, t4, q[b])
    q[c].copy(q[b])
  }

  const mid = V()
  /** Sets the whole body from a pose: hips, spine, where chest and head look, hands and feet. */
  function pose(p) {
    at.pelvis.copy(p.hips)
    mid.set(0, 1, 0).lerp(p.spine, 0.45)
    basis(mid, p.hipsFace, q.pelvis)
    place('waist')
    mid.set(0, 1, 0).lerp(p.spine, 0.8)
    basis(mid, t1.copy(p.hipsFace).lerp(p.chestFace, 0.5), q.waist)
    place('chest')
    basis(p.spine, p.chestFace, q.chest)
    place('neck')
    mid.copy(p.spine).lerp(p.crown, 0.55)
    basis(mid, t1.copy(p.chestFace).lerp(p.look, 0.45), q.neck)
    place('head')
    basis(p.crown, p.look, q.head)
    for (const s of SIDES) {
      q['clav' + s].copy(q.chest)
      place('clav' + s)
      place('arm' + s)
      reach('arm' + s, p['hand' + s], p['elbow' + s])
      place('thigh' + s)
      reach('leg' + s, p['foot' + s], p['knee' + s])
      basis(p.footUp, p['toe' + s], q['foot' + s])
    }
    apply()
  }

  // ---------- falling: the joints become loose points held together by the bones between them
  const LOOSE = ['thighL', 'thighR', 'neck', 'head', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'shinL', 'shinR', 'footL', 'footR']
  const BARS = [['thighL', 'thighR'], ['thighL', 'neck'], ['thighR', 'neck'], ['neck', 'head'], ['armL', 'armR'], ['armL', 'neck'], ['armR', 'neck'], ['armL', 'thighL'], ['armR', 'thighR'], ['armL', 'thighR'], ['armR', 'thighL'], ['armL', 'foreL'], ['foreL', 'handL'], ['armR', 'foreR'], ['foreR', 'handR'], ['thighL', 'shinL'], ['shinL', 'footL'], ['thighR', 'shinR'], ['shinR', 'footR'], ['head', 'armL'], ['head', 'armR']]
  const SPREAD = [['shinL', 'shinR', 0.16], ['footL', 'footR', 0.16], ['handL', 'thighL', 0.14], ['handR', 'thighR', 0.14], ['footL', 'thighL', 0.36], ['footR', 'thighR', 0.36], ['handL', 'armL', 0.2], ['handR', 'armR', 0.2], ['shinL', 'neck', 0.42], ['shinR', 'neck', 0.42]]
  let loose = null
  function fall(velocity, spin) {
    rig.updateMatrixWorld(true)
    loose = { p: {}, o: {}, length: BARS.map(([a, b]) => rest[a].distanceTo(rest[b])) }
    const c = V().copy(at.pelvis).applyMatrix4(rig.matrixWorld)
    for (const n of LOOSE) {
      const w = V().copy(at[n]).applyMatrix4(rig.matrixWorld)
      const v = V().crossVectors(spin, t1.subVectors(w, c)).add(velocity)
      loose.p[n] = w
      loose.o[n] = w.clone().addScaledVector(v, -1 / 120)
    }
  }
  function tumble(dt, floor) {
    const { p, o, length } = loose
    let hit = 0
    for (const n of LOOSE) {
      t1.subVectors(p[n], o[n]).multiplyScalar(0.9992).clampLength(0, 45 * dt)
      o[n].copy(p[n])
      p[n].add(t1)
      p[n].y -= 9.8 * dt * dt
    }
    for (let k = 0; k < 7; k++) {
      BARS.forEach(([a, b], i) => { t1.subVectors(p[b], p[a]); const d = t1.length(); t1.multiplyScalar(((d - length[i]) / d) * 0.5); p[a].add(t1); p[b].sub(t1) })
      for (const [a, b, min] of SPREAD) { t1.subVectors(p[b], p[a]); const d = t1.length(); if (d < min) { t1.multiplyScalar(((d - min) / d) * 0.4); p[a].add(t1); p[b].sub(t1) } }
      for (const n of LOOSE) {
        const r = n === 'head' ? 0.17 : /thigh|arm|neck/.test(n) ? 0.13 : 0.06
        let y = floor(p[n].x, p[n].z) + r
        if (y - p[n].y > 0.35) {
          // that is a wall, not a floor: stop against it
          hit = Math.max(hit, Math.hypot(p[n].x - o[n].x, p[n].z - o[n].z) / dt)
          p[n].x = o[n].x
          p[n].z = o[n].z
          y = floor(p[n].x, p[n].z) + r
        }
        if (p[n].y < y) {
          const deep = Math.min(y - p[n].y, 0.2)
          hit = Math.max(hit, deep / dt)
          p[n].y += deep
          o[n].x = lerp(o[n].x, p[n].x, 0.035)
          o[n].z = lerp(o[n].z, p[n].z, 0.035)
          o[n].y = p[n].y + clamp((p[n].y - deep - o[n].y) * 0.22, -0.03, 0)
        }
      }
    }
    // back onto the bones
    rig.position.set(0, 0, 0)
    root.position.set(0, 0, 0)
    root.quaternion.identity()
    rig.quaternion.identity()
    const P = p
    mid.addVectors(P.thighL, P.thighR).multiplyScalar(0.5)
    t1.subVectors(P.neck, mid).normalize()
    t2.subVectors(P.thighL, P.thighR)
    t3.crossVectors(t2, t1).normalize()
    basis(t1, t3, q.pelvis)
    at.pelvis.copy(mid).addScaledVector(t1, 0.01)
    t2.subVectors(P.armL, P.armR)
    t4.crossVectors(t2, t1).normalize()
    basis(t1, t2.copy(t3).lerp(t4, 0.5), q.waist)
    basis(t1, t4, q.chest)
    q.neck.copy(q.chest)
    basis(t2.subVectors(P.head, P.neck).normalize(), t4, q.head)
    for (const s of SIDES) {
      q['clav' + s].copy(q.chest)
      for (const kind of ['arm', 'leg']) {
        const { names: [a, b, c], one, two, hinge } = limbs[kind + s]
        t1.subVectors(P[b], P[a])
        t2.subVectors(P[c], P[b])
        t3.crossVectors(t1, t2)
        if (t3.lengthSq() < 1e-5) t3.copy(hinge).applyQuaternion(q.chest)
        t3.normalize()
        pairTurn(one, hinge, t1, t3, q[a])
        pairTurn(two, hinge, t2, t3, q[b])
        q[c].copy(q[b])
      }
    }
    apply()
    return { hit, at: at.pelvis }
  }

  return { look, root, rig, board, pose, fall, tumble, stand() { loose = null }, get falling() { return !!loose }, wind(v) { looks.tee.userData.wind.value = v; looks.jeans.userData.wind.value = v } }
}

// ---------------------------------------------------------------- poses. Travel is towards -z and the rider faces right (+x), left foot in front

const POINTS = ['hips', 'spine', 'hipsFace', 'chestFace', 'look', 'crown', 'handL', 'handR', 'elbowL', 'elbowR', 'kneeL', 'kneeR']
const make = (o) => Object.fromEntries(POINTS.map((n) => [n, V(...o[n])]))
const POSES = {
  // upright between bends: knees soft, arms loose
  ride: make({ hips: [-0.13, 0.84, 0.03], spine: [0.24, 0.95, -0.2], hipsFace: [1, 0, -0.35], chestFace: [0.8, -0.1, -0.75], look: [0.18, -0.12, -1], crown: [0.08, 1, -0.12], handL: [0.12, 0.98, -0.52], handR: [-0.06, 0.92, 0.42], elbowL: [-0.6, -0.2, -0.4], elbowR: [-0.7, -0.2, 0.5], kneeL: [0.8, 0.1, -0.7], kneeR: [1, 0.1, 0.05] }),
  // folded up small behind the front knee, hands on the back
  tuck: make({ hips: [-0.2, 0.6, 0.17], spine: [0.3, 0.42, -0.9], hipsFace: [0.85, -0.3, -0.55], chestFace: [0.35, -0.86, -0.42], look: [0.05, -0.1, -1], crown: [0.02, 1, -0.22], handL: [-0.24, 0.78, 0.32], handR: [-0.16, 0.79, 0.36], elbowL: [-0.8, 0.5, 0.1], elbowR: [0.7, 0.6, 0.2], kneeL: [0.65, 0.35, -0.9], kneeR: [0.9, -0.1, -0.35] }),
  // leaning on the edge towards the back (left bend) and towards the toes (right bend)
  carveL: make({ hips: [-0.34, 0.68, 0.02], spine: [-0.05, 0.98, -0.3], hipsFace: [1, 0.15, -0.5], chestFace: [0.75, 0.05, -0.9], look: [-0.3, -0.1, -1], crown: [-0.16, 1, -0.05], handL: [-0.42, 0.68, -0.42], handR: [0.34, 1.12, 0.36], elbowL: [-0.6, -0.1, -0.1], elbowR: [-0.3, -0.5, 0.7], kneeL: [0.9, 0.3, -0.6], kneeR: [1, 0.3, 0] }),
  carveR: make({ hips: [0.1, 0.68, 0.05], spine: [0.52, 0.82, -0.25], hipsFace: [1, -0.25, -0.4], chestFace: [0.8, -0.5, -0.65], look: [0.45, -0.12, -1], crown: [0.24, 1, -0.05], handL: [0.62, 0.82, -0.52], handR: [0.18, 0.95, 0.62], elbowL: [-0.3, 0.3, -0.7], elbowR: [-0.7, 0.2, 0.6], kneeL: [0.9, -0.1, -0.6], kneeR: [1, -0.1, 0.1] }),
  // hand down, board thrown across the road. The board turns under him; the body keeps looking down the hill
  slideL: make({ hips: [-0.42, 0.42, 0.12], spine: [-0.5, 0.78, -0.12], hipsFace: [0.45, 0.35, -1], chestFace: [0.35, 0.05, -1], look: [0.0, -0.08, -1], crown: [-0.2, 1, 0.02], handL: [-1.02, 0.06, 0.05], handR: [0.22, 1.08, -0.02], elbowL: [-0.4, 0.2, 0.9], elbowR: [0.5, -0.2, 0.7], kneeL: [-0.15, 0.55, -1], kneeR: [0.5, 0.45, -1] }),
  slideR: make({ hips: [0.34, 0.5, 0.1], spine: [0.74, 0.62, -0.18], hipsFace: [0.7, -0.6, 0.55], chestFace: [0.45, -0.85, 0.1], look: [0.2, -0.05, -1], crown: [0.42, 0.9, -0.1], handL: [1.0, 0.06, -0.16], handR: [0.1, 0.98, 0.52], elbowL: [0.4, 0.4, -0.8], elbowR: [-0.5, 0.6, 0.4], kneeL: [0.9, 0.2, 0.3], kneeR: [0.8, 0.1, 0.8] }),
  // arms up at the finish
  cheer: make({ hips: [-0.06, 0.88, 0.02], spine: [0.06, 1, 0], hipsFace: [1, 0, -0.4], chestFace: [0.8, 0.15, -0.7], look: [0.3, 0.1, -1], crown: [0, 1, 0], handL: [0.1, 1.86, -0.42], handR: [-0.1, 1.84, 0.42], elbowL: [0.2, 0, -1], elbowR: [-0.2, 0, 1], kneeL: [0.9, 0, -0.5], kneeR: [1, 0, 0] }),
}

/** Turns what a rider is doing (lean, tuck, slide) into a pose, with weight behind it. */
export function animator(body) {
  const now = make(POSES.ride)
  const speed = Object.fromEntries(POINTS.map((n) => [n, V()]))
  const goal = make(POSES.ride)
  Object.assign(now, { footL: V(), footR: V(), toeL: V(), toeR: V(), footUp: V(0, 1, 0) })
  const w = { ride: 1, tuck: 0, carveL: 0, carveR: 0, slideL: 0, slideR: 0, cheer: 0 }
  const up = V(0, 1, 0)
  let yaw = 0
  let roll = 0
  let spinning = 0
  return function animate(dt, s, time) {
    const lean = clamp(s.lean, -1, 1)
    const slide = clamp(s.slide)
    const tuck = clamp(s.tuck) * (1 - slide)
    const carve = Math.abs(lean) * (1 - slide) * (1 - tuck * 0.72)
    w.slideL = s.side < 0 ? slide : 0
    w.slideR = s.side > 0 ? slide : 0
    w.carveL = lean < 0 ? carve : 0
    w.carveR = lean > 0 ? carve : 0
    w.tuck = tuck * (1 - carve * 0.6)
    w.cheer = clamp(s.cheer ?? 0)
    w.ride = Math.max(0.0001, 1 - w.slideL - w.slideR - w.carveL - w.carveR - w.tuck)
    if (w.cheer) for (const n of ['ride', 'tuck', 'carveL', 'carveR', 'slideL', 'slideR']) w[n] *= 1 - w.cheer
    let all = 0
    for (const n in w) all += w[n]
    const shake = 0.006 + clamp(s.speed / 34) ** 2 * 0.012
    for (const n of POINTS) {
      goal[n].set(0, 0, 0)
      for (const k in w) if (w[k] > 0) goal[n].addScaledVector(POSES[k][n], w[k] / all)
      const stiff = n.startsWith('hand') ? 90 : n === 'look' || n === 'crown' ? 150 : 130
      const wobble = n === 'hips' || n.startsWith('hand') ? shake : 0
      goal[n].y += Math.sin(time * 17 + n.length * 2) * wobble * 0.7 + Math.sin(time * 29 + n.length) * wobble * 0.5
      goal[n].x += Math.sin(time * 11 + n.length * 5) * wobble * 0.5
      if (n === 'hips') goal[n].y += (s.bump ?? 0)
      // a spring that settles without swinging much
      const v = speed[n]
      const steps = Math.max(1, Math.ceil(dt / 0.012))
      for (let i = 0; i < steps; i++) { const h = dt / steps; v.addScaledVector(goal[n], stiff * h).addScaledVector(now[n], -stiff * h).multiplyScalar(Math.exp(-18 * h)); now[n].addScaledVector(v, h) }
    }
    // the board: across the road in a slide, tipped on its edge in a bend
    yaw = ease(yaw, slide * (s.side < 0 ? 1.32 : -1.32) + s.drift * 0.6, 14, dt)
    roll = ease(roll, lean * 0.2 * (1 - slide) + slide * s.side * 0.14, 12, dt)
    body.board.group.rotation.set(0, yaw, -roll, 'YXZ')
    body.board.trucks.forEach((t, i) => { t.rotation.y = roll * (i ? 0.7 : -0.7) })
    spinning -= (s.speed * dt * (1 - slide * 0.75)) / 0.036
    body.board.wheels.forEach((o) => { o.rotation.x = spinning })
    up.set(Math.sin(roll), Math.cos(roll), 0).applyAxisAngle(V(0, 1, 0), yaw)
    for (const [n, z, angle] of [['L', -0.225, 0.62], ['R', 0.235, 0.06]]) {
      now['foot' + n].set(-0.035, DECK + 0.076, z).applyEuler(body.board.group.rotation)
      now['toe' + n].set(Math.cos(angle), 0, -Math.sin(angle)).applyAxisAngle(V(0, 1, 0), yaw)
    }
    now.footUp.copy(up)
    body.wind(clamp(s.speed / 26, 0.05, 1.3))
    body.pose(now)
  }
}
