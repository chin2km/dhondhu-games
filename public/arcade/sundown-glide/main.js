import * as T from './three.js'
import { createView, patch, shared, sunDir } from './view.js'
import { HILLS, buildWorld, makeCars, START } from './world.js'
import { RIDERS, animator, loadRiders } from './rider.js'
import { createRide } from './ride.js'
import { createSound } from './sound.js'
import { loader } from './load.js'
import { clamp, ease, lerp, smooth } from './util.js'

const $ = (id) => document.getElementById(id)
const game = $('game')
const SAVE = 'sundown-glide:v2'
const save = { hill: 0, help: false, sound: true, best: {} }
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE))) } catch { /* nothing kept yet */ }
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)) } catch { /* private window */ } }

const view = createView($('view'))
const { scene, camera, sunLight } = view
const sound = createSound()
sound.set(save.sound)
const load = loader(view.renderer, (done, all) => { $('bar').style.width = `${(done / Math.max(all, 22)) * 100}%` })
const keys = { left: false, right: false, tuck: false, slide: false }

const worlds = {}
let world
let ride
let bodies = []
let cars = []
let phase = 'loading' // loading, menu, count, ride, done
let paused = false
let time = 0
let count = 0

// ---------------------------------------------------------------- dust, smoke and rubber on the road

const dust = (() => {
  const max = 420
  const pos = new Float32Array(max * 3)
  const info = new Float32Array(max * 4)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('info', new T.BufferAttribute(info, 4))
  const uniforms = { size: { value: 800 }, sun: { value: new T.Color() }, shade: { value: new T.Color() } }
  const points = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: 'attribute vec4 info; uniform float size; varying float a, tone; void main(){ a = info.y; tone = info.z; vec4 p = modelViewMatrix * vec4(position, 1.0); a *= smoothstep(0.4, 1.4, -p.z); gl_PointSize = min(info.x * size / max(-p.z, 0.2), 420.0); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 sun, shade; varying float a, tone; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; float body = pow(1.0 - d, 1.6); gl_FragColor = vec4(mix(shade, sun, 0.35 + 0.4 * body) * mix(vec3(0.62, 0.45, 0.3), vec3(0.95), tone), a * body); }',
  }))
  points.frustumCulled = false
  points.renderOrder = 10
  scene.add(points)
  const list = Array.from({ length: max }, () => ({ life: 0, full: 1, v: new T.Vector3(), size: 0, grow: 0, loud: 0 }))
  let next = 0
  return {
    uniforms,
    add(p, v, { size = 0.15, grow = 1.2, life = 0.8, loud = 0.2, tone = 1 } = {}) {
      const n = next
      next = (next + 1) % max
      Object.assign(list[n], { life, full: life, size, grow, loud })
      list[n].v.copy(v)
      p.toArray(pos, n * 3)
      info[n * 4 + 2] = tone
    },
    step(dt) {
      list.forEach((p, n) => {
        if (p.life <= 0) return
        p.life = Math.max(0, p.life - dt)
        p.v.multiplyScalar(Math.exp(-2.4 * dt))
        pos[n * 3] += p.v.x * dt
        pos[n * 3 + 1] += p.v.y * dt
        pos[n * 3 + 2] += p.v.z * dt
        const age = 1 - p.life / p.full
        info[n * 4] = p.size + p.grow * age
        info[n * 4 + 1] = p.loud * (1 - age) ** 1.4 * smooth(0, 0.08, age)
      })
      g.attributes.position.needsUpdate = g.attributes.info.needsUpdate = true
    },
  }
})()

const marks = (() => {
  const max = 700
  const pos = new Float32Array(max * 12)
  const index = []
  for (let n = 0; n < max; n++) index.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 1, n * 4 + 3, n * 4 + 2)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage))
  g.setIndex(index)
  const m = new T.Mesh(g, patch(new T.MeshBasicMaterial({ color: '#060506', transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide })))
  m.frustumCulled = false
  scene.add(m)
  let next = 0
  const last = [null, null]
  return {
    add(i, p, across) {
      const now = [p.clone().addScaledVector(across, -0.028), p.clone().addScaledVector(across, 0.028)]
      if (last[i] && last[i][0].distanceTo(now[0]) < 2.5) { [last[i][0], last[i][1], now[0], now[1]].forEach((v, k) => v.toArray(pos, next * 12 + k * 3)); next = (next + 1) % max; g.attributes.position.needsUpdate = true }
      last[i] = now
    },
    lift() { last[0] = last[1] = null },
    clear() { pos.fill(0); g.attributes.position.needsUpdate = true; this.lift() },
  }
})()

// ---------------------------------------------------------------- hills

/** Loads and builds a hill, once. */
const prepare = (hill) => (worlds[hill.id] ??= Promise.all([buildWorld(hill, load, view.renderer), load.texture(hill.sky, false, true)]).then(([w, sky]) => Object.assign(w, { sky })))

let building = 0
async function openHill(index) {
  const mine = ++building
  game.classList.add('is-building')
  const next = await prepare(HILLS[index])
  if (mine !== building) return
  if (world) scene.remove(world.group)
  world = next
  const { hill } = world
  scene.add(world.group)
  view.light(hill.id, world.sky)
  dust.uniforms.sun.value.copy(sunLight.color).multiplyScalar(1.5)
  dust.uniforms.shade.value.set('#8d8984')
  marks.clear()
  game.classList.remove('is-building')
  setUp(false)
}

function setUp(racing) {
  ride = createRide(world.road, world.hill, { help: racing ? save.help : true })
  if (!racing) {
    // behind the menu everybody is already on the way
    ride.riders.forEach((r, i) => { r.s = START + 260 - i * -4.6; r.v = 21; r.lat = [1.1, 2.4, -0.4][i] })
  }
  bodies.forEach((b) => b.stand())
  cars.forEach((c) => { c.visible = false })
  marks.clear()
  cameraReady = false
}

// ---------------------------------------------------------------- what the camera sees

const v1 = new T.Vector3()
const v2 = new T.Vector3()
const v3 = new T.Vector3()
const eye = new T.Vector3()
const look = new T.Vector3()
const shake = new T.Vector3()
let cameraReady = false
let turn = 0
let tilt = 0
let jolt = 0

function placeBody(r, i, dt) {
  const { road } = world
  const body = bodies[i]
  const { root } = body
  if (body.falling) {
    let force = 0
    const steps = Math.max(1, Math.round(dt * 120))
    for (let n = 0; n < steps; n++) { const t = body.tumble(1 / 120, floorAt); force = Math.max(force, t.hit); r.fell = t.at }
    if (force > 5 && Math.random() < 0.5) for (let n = 0; n < 4; n++) dust.add(v1.copy(r.fell), v2.set((Math.random() - 0.5) * 3, Math.random() * 1.4, (Math.random() - 0.5) * 3), { size: 0.3, grow: 2, loud: 0.16, tone: 0.3 })
    return
  }
  road.at(r.s, r.lat, root.position)
  const heading = road.heading(r.s) + r.a
  root.rotation.set(-Math.atan(road.slope(r.s)), -heading, -Math.atan(road.bank(r.s)), 'YXZ')
  const rough = Math.sin(r.s * 1.9) * Math.sin(r.s * 0.73 + i)
  body.animate(dt, { lean: r.lean, slide: r.slide, tuck: r.tuck, side: r.side, drift: 0, speed: r.v, bump: rough * 0.006 * clamp(r.v / 20) + r.gravel * Math.sin(time * 50) * 0.01, cheer: r === ride.player && phase === 'done' && ride.placeOf() === 1 ? smooth(0, 0.8, time - doneAt) : 0 }, time + i * 7)
  root.visible = !(r.safe > 0 && Math.sin(time * 26) > 0.5)
  if (r.slide > 0.4 && r.v > 7) {
    const back = v1.set(Math.sin(heading), 0, -Math.cos(heading))
    if (Math.random() < dt * 60) dust.add(v2.copy(root.position).addScaledVector(back, -0.2).setY(root.position.y + 0.06), v3.copy(back).multiplyScalar(r.v * 0.45).add(shake.set(Math.random() - 0.5, 0.5 * Math.random(), Math.random() - 0.5)), { size: 0.16, grow: 1.3, life: 0.75, loud: 0.13 })
    if (r === ride.player) for (const n of [0, 1]) marks.add(n, v2.copy(root.position).add(v3.set(Math.cos(heading), 0, Math.sin(heading)).multiplyScalar((n - 0.5) * 0.66)).setY(root.position.y + 0.012), v3.normalize())
  } else if (r === ride.player) marks.lift()
  if (r.gravel > 0.3 && Math.random() < dt * 45) dust.add(v2.copy(root.position).setY(root.position.y + 0.08), v3.set((Math.random() - 0.5) * 2, Math.random() * 1.2, (Math.random() - 0.5) * 2), { size: 0.2, grow: 2.2, life: 1, loud: 0.22, tone: 0 })
}
const floorAt = (x, z) => { const y = world.height(x, z); return Math.max(y, roadFloor(x, z)) }
function roadFloor(x, z) {
  // the asphalt lies a little above the land under it
  const { road } = world
  let s = ride.player.s
  for (let k = 0; k < 3; k++) { road.at(s, 0, look2); const h = road.heading(s); s += (x - look2.x) * Math.sin(h) - (z - look2.z) * Math.cos(h) }
  const h = road.heading(s)
  road.at(s, 0, look2)
  const lat = (x - look2.x) * Math.cos(h) + (z - look2.z) * Math.sin(h)
  return Math.abs(lat) < 4.7 ? look2.y - lat * road.bank(s) : -1e4
}
const look2 = new T.Vector3()

function placeCars() {
  cars.forEach((c) => { c.visible = false })
  const used = new Set()
  for (const c of ride.cars) {
    let n = c.look
    while (used.has(n)) n = (n + 1) % cars.length
    if (used.size >= cars.length) break
    used.add(n)
    const car = cars[n]
    car.visible = true
    world.road.at(c.s, c.lat, car.position)
    const down = Math.atan(world.road.slope(c.s))
    car.rotation.set(c.way < 0 ? down : -down, (c.way < 0 ? Math.PI : 0) - world.road.heading(c.s), 0, 'YXZ')
  }
}

function placeCamera(dt) {
  const { road, height } = world
  const p = ride.player
  const tall = camera.aspect < 0.8
  const speed = clamp(p.v / 38)
  const fast = speed * speed
  const heading = road.heading(p.s)
  if (phase === 'menu') {
    const a = heading + Math.PI - 0.7 + Math.sin(time * 0.11) * 0.55
    road.at(p.s, p.lat, v1)
    eye.set(v1.x + Math.sin(a) * 4.6, 0, v1.z - Math.cos(a) * 4.6)
    eye.y = Math.max(v1.y + 0.85 + Math.sin(time * 0.17) * 0.25, floorAt(eye.x, eye.z) + 0.35)
    // the rider stands right of the middle, beside the name of the game
    look.set(v1.x, v1.y + 0.86, v1.z)
    v2.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(tall ? 0 : 1.15)
    look.add(v2)
    if (tall) look.y -= 0.5
    camera.fov = tall ? 58 : 40
    camera.position.copy(eye)
    camera.lookAt(look)
    camera.updateProjectionMatrix()
    return
  }
  if (bodies[0].falling && p.fell) {
    v1.copy(p.fell)
    // seen from the road, where nothing stands in the way
    road.at(Math.max(0, p.s - 4), clamp(p.lat, -1.5, 1.5), v3)
    v3.y += 1.9
    eye.lerp(v3, 1 - Math.exp(-4 * dt))
    look.lerp(v1, 1 - Math.exp(-9 * dt))
  } else {
    turn = cameraReady ? ease(turn, p.a * 0.62 + p.lean * 0.05, 5, dt) : 0
    const a = heading + turn
    const back = (tall ? 4.2 : 3.05) - p.tuck * 0.35 + fast * 0.35
    const up = (tall ? 1.6 : 1.22) - p.tuck * 0.3 - p.slide * 0.16
    const aside = tall ? 0 : lerp(0.34, 0.6, p.tuck) - p.lean * 0.18
    road.at(p.s, p.lat, v1)
    v2.set(Math.sin(a), 0, -Math.cos(a))
    v3.copy(v1).addScaledVector(v2, -back).add(look2.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(aside))
    v3.y = Math.max(v1.y + up + road.slope(p.s) * back * 0.86, floorAt(v3.x, v3.z) + 0.45)
    if (phase === 'done') {
      const around = smooth(0, 3.4, time - doneAt) * 2.5
      const b = heading + around
      v3.set(v1.x - Math.sin(b) * 3.9, 0, v1.z + Math.cos(b) * 3.9)
      v3.y = Math.max(v1.y + 1.2, floorAt(v3.x, v3.z) + 0.4)
    }
    if (cameraReady) { eye.x = v3.x; eye.z = v3.z; eye.y = ease(eye.y, v3.y, 16, dt) } else eye.copy(v3)
    road.at(p.s + 7.5, p.lat * 0.72, look2)
    if (phase === 'done') look2.lerp(v3.copy(v1).setY(v1.y + 1), smooth(0, 1.2, time - doneAt))
    else look2.y += 0.62 - p.tuck * 0.12 + road.slope(p.s) * 1.2
    if (cameraReady) look.lerp(look2, 1 - Math.exp(-14 * dt)); else look.copy(look2)
  }
  cameraReady = true
  jolt = Math.max(0, jolt - dt * 1.6)
  const hand = 0.0035 + fast * 0.011 + p.gravel * 0.03 + p.slide * 0.006 + jolt * 0.09 + (p.over ?? 0) * 0.008
  shake.set(Math.sin(time * 13.1) + Math.sin(time * 31.7) * 0.6, Math.sin(time * 17.3) + Math.sin(time * 41.1) * 0.7, 0).multiplyScalar(hand * 0.6)
  camera.position.copy(eye).add(shake)
  camera.lookAt(v3.copy(look).addScaledVector(shake, -1.4))
  tilt = ease(tilt, -p.lean * 0.055, 5, dt)
  camera.rotateZ(tilt)
  const fov = (tall ? 72 : 60) + fast * 24 + p.tuck * 4
  camera.fov = phase === 'done' ? ease(camera.fov, 46, 1.5, dt) : ease(camera.fov, fov, 4, dt)
  camera.updateProjectionMatrix()
}

const lightTurn = new T.Matrix4()
const lightBack = new T.Matrix4()
function placeSun() {
  const p = ride.player
  world.road.at(Math.min(p.s + (phase === 'menu' ? 4 : 34), world.road.end - 10), 0, v1)
  // moved in whole shadow pixels, so edges stand still
  lightTurn.lookAt(sunDir, v2.set(0, 0, 0), v3.set(0, 1, 0))
  lightBack.copy(lightTurn).invert()
  const cell = 124 / 4096
  v1.applyMatrix4(lightBack)
  v1.x = Math.round(v1.x / cell) * cell
  v1.y = Math.round(v1.y / cell) * cell
  v1.applyMatrix4(lightTurn)
  sunLight.target.position.copy(v1)
  sunLight.position.copy(v1).addScaledVector(sunDir, 190)
}

// ---------------------------------------------------------------- words on the screen

const clock = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`
const nth = (n) => ['1st', '2nd', '3rd'][n - 1]
const write = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text }
function call(text) {
  $('call').textContent = text
  $('call').animate([{ opacity: 0, transform: 'translateX(-26px)' }, { opacity: 1, transform: 'none', offset: 0.1 }, { opacity: 1, offset: 0.72 }, { opacity: 0, transform: 'translateX(20px)' }], { duration: 1500 })
}
let dots = []
function drawHud() {
  const p = ride.player
  write('place', nth(ride.placeOf()))
  write('time', clock(ride.time))
  write('speed', String(Math.round(p.v * 3.6)))
  write('score', ride.score ? ride.score.toLocaleString('en') : '')
  write('chain', ride.chain > 1 ? `×${ride.chain}` : '')
  dots.forEach((d, i) => { d.style.top = `${clamp((ride.riders[i].s - START) / (world.hill.finish - START)) * 100}%` })
}

$('hills').innerHTML = HILLS.map((h, i) => `<button role="radio" data-hill="${i}"><b>${h.name}</b><span>${h.say}</span><span data-best></span></button>`).join('')
function drawMenu() {
  document.querySelectorAll('[data-hill]').forEach((b) => {
    const h = HILLS[+b.dataset.hill]
    const best = save.best[h.id]
    b.setAttribute('aria-checked', +b.dataset.hill === save.hill)
    b.querySelector('[data-best]').textContent = `${((h.finish - START) / 1000).toFixed(1)} km${best ? `, best ${clock(best.time)}` : ''}`
  })
  document.querySelectorAll('[data-switch]').forEach((b) => b.setAttribute('aria-checked', save[b.dataset.switch]))
}
function pickHill(i) {
  if (i === save.hill && world) return
  save.hill = i
  store()
  drawMenu()
  openHill(i)
}
function flip(name) {
  save[name] = !save[name]
  store()
  if (name === 'sound') sound.set(save.sound)
  drawMenu()
}

function showMenu() {
  phase = 'menu'
  paused = false
  game.className = 'is-menu'
  $('panel').hidden = true
  sound.quiet()
  setUp(false)
  drawMenu()
}
function startRace() {
  if (game.classList.contains('is-building')) return
  sound.wake()
  for (const k in keys) keys[k] = false
  setUp(true)
  paused = false
  phase = 'count'
  count = 3
  game.className = 'is-riding'
  $('panel').hidden = true
  $('dots').replaceChildren(...ride.riders.map((r, i) => { const e = document.createElement('em'); e.style.background = RIDERS[i].helmet; if (!i) e.className = 'me'; return e }))
  dots = [...$('dots').children]
  document.activeElement?.blur?.()
}
function showPanel(title, body, main) {
  $('panel-title').textContent = title
  $('panel-body').innerHTML = body
  $('again').textContent = main
  $('panel').hidden = false
  $('again').focus({ preventScroll: true })
}
function pause(on) {
  if ((phase !== 'ride' && phase !== 'count') || paused === on) return
  paused = on
  for (const k in keys) keys[k] = false
  if (on) { sound.quiet(); showPanel('Paused', '', 'Carry on') } else { $('panel').hidden = true; document.activeElement?.blur?.() }
}
let doneAt = 0
function finish() {
  phase = 'done'
  doneAt = time
  const place = ride.placeOf()
  const total = ride.score + [1500, 700, 200][place - 1]
  const id = world.hill.id
  const old = save.best[id]
  const faster = !old || ride.player.finish < old.time
  save.best[id] = { time: faster ? ride.player.finish : old.time, score: Math.max(total, old?.score ?? 0) }
  store()
  const mine = ride
  setTimeout(() => {
    if (phase !== 'done' || ride !== mine) return
    game.className = 'is-over'
    const rows = [['Time', clock(mine.player.finish) + (faster && old ? ', new best' : '')], ['Best', clock(save.best[id].time)], ['Top speed', `${Math.round(mine.top * 3.6)} km/h`], ['Falls', mine.falls], ['Score', total.toLocaleString('en')]]
    showPanel(place === 1 ? 'You won' : nth(place), `<dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd${/new best/.test(b) ? ' class="new"' : ''}>${b}</dd>`).join('')}</dl>`, 'Ride again')
  }, 2600)
}

// ---------------------------------------------------------------- keys and taps

const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'tuck', KeyW: 'tuck', Space: 'slide', ArrowDown: 'slide', KeyS: 'slide' }
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || phase === 'loading') return
  if (phase === 'menu') {
    const move = { ArrowLeft: 2, ArrowUp: 2, ArrowRight: 1, ArrowDown: 1 }[e.code]
    if (move) { e.preventDefault(); pickHill((save.hill + move) % 3) }
    if ((e.code === 'Enter' || e.code === 'Space') && !e.target.closest?.('button')) { e.preventDefault(); startRace() }
    return
  }
  if (e.code === 'KeyM' && !e.repeat) return flip('sound')
  if (e.code === 'KeyR' && !e.repeat) return startRace()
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
  sound.wake()
  if (b.dataset.hill) pickHill(+b.dataset.hill)
  else if (b.dataset.switch) flip(b.dataset.switch)
  else if (b.id === 'go') startRace()
  else if (b.id === 'pause') pause(true)
  else if (b.id === 'leave') showMenu()
  else if (b.id === 'again') { if (paused) pause(false); else startRace() }
})
addEventListener('blur', () => pause(true))
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); sound.quiet() } })
new ResizeObserver(view.resize).observe(game)

// ---------------------------------------------------------------- every frame

const TICK = 1 / 120
let spare = 0
function step(dt) {
  if (phase === 'count') {
    const before = Math.ceil(count)
    count -= dt
    const now = Math.ceil(count)
    if (now !== before) {
      write('count', now > 0 ? String(now) : 'Go')
      sound.beep(now <= 0)
      $('count').animate([{ opacity: 0, transform: 'scale(1.25)' }, { opacity: 1, transform: 'scale(1)', offset: 0.2 }, { opacity: 0, transform: 'scale(.94)' }], { duration: 900 })
    }
    if (count <= 0) { phase = 'ride'; ride.riders.forEach((r) => { r.v = 5 }) }
    return
  }
  ride.step(phase === 'ride' ? keys : {}, dt)
  if (phase === 'menu') { ride.events.length = 0; ride.cars.length = 0; if (ride.player.s > world.hill.finish - 200) setUp(false); return }
  for (const e of ride.events.splice(0)) {
    if (e.kind === 'call') { call(`${e.words} +${e.points}`); sound.call(e.step) }
    if (e.kind === 'finish') finish()
    if (e.kind === 'up') { bodies[0].stand(); cameraReady = false; view.cut() }
    if (e.kind === 'crash') {
      const p = ride.player
      const h = world.road.heading(p.s) + p.a
      const away = e.why === 'car' ? -0.25 : 0.8
      bodies[0].fall(v1.set(Math.sin(h) * e.speed * away, 2.6 + e.speed * 0.05, -Math.cos(h) * e.speed * away), v2.set(-Math.cos(h) * e.speed * 0.24, 1.5, -Math.sin(h) * e.speed * 0.24))
      jolt = 1
      sound.crash(e.speed)
    }
  }
}

const passing = { loud: 0, close: 0, side: 0 }
let last = 0
let slow = 0
let frames = 0
function frame(now) {
  requestAnimationFrame(frame)
  const real = (now - last) / 1000
  last = now
  if (phase === 'loading' || !world || document.hidden) return
  const dt = clamp(real, 0.001, 0.05)
  if (!paused) {
    time += dt
    shared.time.value = time
    spare += dt
    while (spare >= TICK) { step(TICK); spare -= TICK }
    ride.riders.forEach((r, i) => placeBody(r, i, dt))
    placeCars()
    dust.uniforms.size.value = view.renderer.domElement.height * 0.8
    dust.step(dt)
    world.show(ride.player.s)
    placeCamera(dt)
    placeSun()
    if (phase !== 'menu') {
      drawHud()
      passing.loud = passing.close = 0
      for (const c of ride.cars) { const near = Math.hypot(c.s - ride.player.s, (c.lat - ride.player.lat) * 2); const k = 1 / (1 + (near / 9) ** 2); if (k > passing.loud) { passing.loud = k; passing.side = (c.lat - ride.player.lat) * 0.5; passing.close = clamp((c.s - ride.player.s) / 20 + 0.5) } }
      const p = ride.player
      sound.ride({ speed: p.down ? p.v * 0.4 : p.v, slide: p.down ? 0 : Math.max(p.slide, (p.over ?? 0) * 0.5), tuck: p.tuck, gravel: p.gravel, time, passing })
    }
  }
  view.render(dt)
  frames++
  if (real > 1 / 45 && real < 0.25) slow++
  if (frames === 80) {
    if (slow > 36 && view.scale > 0.5) view.scale = Math.max(0.5, view.scale - 0.12)
    frames = slow = 0
  }
}

drawMenu()
const [dress] = await Promise.all([loadRiders(load), prepare(HILLS[save.hill])])
bodies = RIDERS.map((look1) => { const b = dress(look1); b.animate = animator(b); scene.add(b.root); return b })
cars = makeCars()
cars.forEach((c) => { c.visible = false; scene.add(c) })
view.resize()
await openHill(save.hill)
showMenu()
view.renderer.compile(scene, camera)
requestAnimationFrame((now) => { last = now; frame(now); requestAnimationFrame(() => { game.classList.remove('is-loading') }) })

// For checks from the browser console.
window.__glide = { get ride() { return ride }, get phase() { return phase }, get road() { return world.road }, keys, skip(seconds) { for (let t = 0; t < seconds; t += TICK) step(TICK) }, view, info: () => view.renderer.info.render }
