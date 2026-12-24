// The rules of the ride. Knows nothing about drawing. Speeds are metres per second, "a" is the heading against the road.
import { EDGE, START } from './world.js'
import { clamp, ease, lerp, smooth } from './util.js'

const GRIP = { up: 10.4, tuck: 6, slide: 19 }
const CAR = { half: 0.95, long: 2.45 }
const BODY = 0.34
const RIVALS = [{ pace: 31, skill: 1, mood: 1.1 }, { pace: 33.2, skill: 1.12, mood: 3.4 }]

export function createRide(road, hill, { help }) {
  const make = (s, lat) => ({ s, lat, v: 0, a: 0, steer: 0, lean: 0, tuck: 0, slide: 0, side: 1, sliding: false, slideFor: 0, drift: 0, gravel: 0, down: 0, safe: 0, finish: 0 })
  const player = make(START, 0.9)
  const rivals = RIVALS.map((r, i) => Object.assign(make(START + 5 + i * 5, i ? 2.7 : -0.9), r))
  const riders = [player, ...rivals]
  const cars = []
  const ride = { player, rivals, riders, cars, time: 0, score: 0, chain: 1, chainFor: 0, best: 0, falls: 0, slid: 0, top: 0, events: [], done: false }
  let nextOncoming = START + 160
  let nextSlow = START + 420
  let random = hill.seed * 77 + 5
  const dice = () => (random = (random * 16807) % 2147483647) / 2147483647
  const tell = (kind, more) => ride.events.push({ kind, ...more })

  function pay(points, words) {
    ride.chain = ride.chainFor > 0 ? Math.min(ride.chain + 1, 9) : 1
    ride.chainFor = 4.5
    ride.score += points * ride.chain
    tell('call', { words, points: points * ride.chain, step: ride.chain })
  }

  function crash(p, why) {
    if (p.down || p.safe > 0) return
    p.down = 2.3
    p.sliding = false
    ride.falls++
    ride.chain = 1
    ride.chainFor = 0
    ride.slid = 0
    tell('crash', { why, speed: p.v })
  }

  function movePlayer(p, keys, dt) {
    p.safe = Math.max(0, p.safe - dt)
    if (p.down) {
      p.down = Math.max(0, p.down - dt)
      p.v = ease(p.v, 0, 1.6, dt)
      p.s += p.v * dt
      if (!p.down) { Object.assign(p, { v: 18, lat: 1.2, a: 0, steer: 0, lean: 0, slide: 0, tuck: 0, safe: 2 }); tell('up') }
      return
    }
    const curve = road.curve(p.s)
    const want = p.finish ? 0 : (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
    p.steer = ease(p.steer, want, want ? 6.5 : 9, dt)
    p.tuck = ease(p.tuck, keys.tuck && !p.sliding && !p.finish ? 1 : 0, 5.5, dt)
    const was = p.sliding
    p.sliding = keys.slide && p.v > 5 && !p.finish
    if (p.sliding && !was) { p.side = (Math.abs(p.steer) > 0.2 ? p.steer : curve || 1) > 0 ? 1 : -1; p.slideFor = 0; ride.slid = 0 }
    if (p.sliding) {
      p.slideFor += dt
      const pull = Math.abs(curve) * p.v * p.v
      ride.slid += p.v * dt * smooth(4, 13, pull) * (p.v / 20) ** 2 * 2.2
    } else if (was) {
      if (ride.slid > 25) pay(Math.round(ride.slid / 5) * 5, ride.slid > 160 ? 'Huge slide' : ride.slid > 80 ? 'Long slide' : 'Slide')
      ride.slid = 0
    }
    p.slide = ease(p.slide, p.sliding ? 1 : 0, p.sliding ? 11 : 8, dt)

    // the air behind somebody else is easier to ride in
    p.draft = 0
    for (const o of [...rivals, ...cars.filter((c) => c.way > 0)]) { const gap = o.s - p.s; if (gap > 2 && gap < 16 && Math.abs(o.lat - p.lat) < 1.1) p.draft = Math.max(p.draft, smooth(16, 5, gap)) }
    const drag = lerp(0.0036, 0.00172, p.tuck) * (1 - p.draft * 0.38)
    let push = road.slope(p.s) * 26 - drag * p.v * p.v - 0.25
    if (p.v < 24) push += (24 - p.v) * 0.24
    if (p.sliding) push -= 2 + 7.5 * smooth(0.12, 0.7, p.slideFor)
    if (p.finish) push = -p.v * 0.32
    p.gravel = smooth(3.9, 4.6, Math.abs(p.lat))
    push -= p.gravel * p.v * 0.16

    // the wheels hold only so much; whoever asks for more is carried outwards
    const bend = curve * p.v
    const grip = (p.sliding ? GRIP.slide * lerp(1.15, 1, smooth(0, 0.4, p.slideFor)) : lerp(GRIP.up, GRIP.tuck, p.tuck)) * (1 - p.gravel * 0.25) + (help ? 3 : 0)
    const follow = help || p.finish ? 1 : 0.74
    let ask = bend * follow + p.steer * (p.sliding ? 0.78 : lerp(0.52, 0.4, p.tuck)) * smooth(2, 9, p.v) - p.a * (want ? 0.7 : 2.1)
    if (help && !want) ask -= p.lat * 0.02 + smooth(2.6, 4.2, Math.abs(p.lat)) * Math.sign(p.lat) * 0.35
    if (help) push -= Math.max(0, Math.abs(road.curve(p.s + p.v * 0.7)) * p.v * p.v - 13) * 0.9
    const most = grip / Math.max(p.v, 5)
    const turn = clamp(ask, -most, most)
    p.over = clamp((Math.abs(ask) - most) / 0.25)
    p.v = Math.max(0, p.v + push * dt)
    p.a = clamp(p.a + (turn - bend) * dt, -0.9, 0.9)
    p.lat += p.v * Math.sin(p.a) * dt
    p.s += (p.v * Math.cos(p.a) * dt) / Math.max(0.5, 1 - p.lat * curve)
    p.lean = ease(p.lean, clamp((turn * p.v) / 9.5, -1, 1), 9, dt)
    p.drift = ease(p.drift, p.a, 8, dt)
    ride.top = Math.max(ride.top, p.v)

    if (Math.abs(p.lat) > EDGE - 0.75) {
      const side = Math.sign(p.lat)
      if (help || p.finish || p.v < 9 || p.safe > 0 || Math.abs(p.a) * p.v < 1.5) { p.lat = side * (EDGE - 0.75); p.a = -side * 0.09; p.v *= 0.985 ** (dt * 60); p.scrape = 1 } else crash(p, 'edge')
    }
  }

  function moveRival(r, dt) {
    const ahead = Math.max(Math.abs(road.curve(r.s + r.v * 0.5)), Math.abs(road.curve(r.s + r.v * 0.9)))
    const limit = Math.sqrt((15.5 * r.skill) / Math.max(ahead, 0.0008))
    const chase = clamp((player.s - r.s) / 420, -0.13, 0.11)
    let goal = Math.min(r.pace * (1 + chase + 0.035 * Math.sin(ride.time * 0.21 + r.mood)), limit)
    if (r.finish) goal = 9
    if (hill.id !== 'cape' && !r.finish) goal *= hill.id === 'cut' ? 0.93 : 0.96
    r.v = r.v < goal ? r.v + Math.min(goal - r.v, (r.v < 24 ? 4.2 : 1.9) * dt) : ease(r.v, goal, 1.5, dt)
    const curve = road.curve(r.s + 14)
    let aim = clamp(curve * 150, -2.6, 2.6) + Math.sin(r.s * 0.006 + r.mood) * 0.8 + (r.mood > 2 ? 0.7 : -0.5)
    for (const c of cars) {
      const gap = c.s - r.s
      const time = gap / Math.max(1, r.v - c.v * c.way)
      if (gap > -4 && time < 2.6) aim = c.way < 0 ? Math.max(aim, 0.9) : Math.min(aim, -0.7)
    }
    for (const o of riders) if (o !== r && Math.abs(o.s - r.s) < 2.6 && Math.abs(o.lat - r.lat) < 1.2) aim = r.lat + (r.lat >= o.lat ? 1 : -1) * 1.2
    const before = r.lat
    r.lat += clamp((aim - r.lat) * 1.1, -3.4, 3.4) * dt * smooth(2, 12, r.v)
    r.a = ease(r.a, Math.atan2((r.lat - before) / dt, Math.max(r.v, 5)), 5, dt)
    r.s += (r.v * dt) / Math.max(0.5, 1 - r.lat * road.curve(r.s))
    const pull = road.curve(r.s) * r.v * r.v
    const sliding = Math.abs(road.curve(r.s + 6)) * r.v * r.v > 10.5 && !r.finish
    if (sliding && !r.sliding) r.side = Math.sign(road.curve(r.s + 6)) || 1
    r.sliding = sliding
    r.slide = ease(r.slide, sliding ? 1 : 0, 9, dt)
    r.lean = ease(r.lean, clamp(pull / 10, -1, 1), 7, dt)
    r.tuck = ease(r.tuck, Math.abs(pull) < 4.5 && ahead < 0.009 && r.v > 14 && !r.finish ? 1 : 0, 3.5, dt)
    r.drift = r.a
  }

  function traffic(dt) {
    if (player.s > nextOncoming && player.s < hill.finish - 420) {
      const at = player.s + 330
      cars.push({ s: at, lat: -1.85, v: 14.5, way: -1, look: (dice() * 5) | 0, met: false })
      nextOncoming += lerp(90, 330, dice())
    }
    if (player.s > nextSlow && player.s < hill.finish - 700) {
      cars.push({ s: player.s + 260, lat: 1.85, v: 15.5, way: 1, look: (dice() * 5) | 0, met: false })
      nextSlow += lerp(430, 900, dice())
    }
    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i]
      c.s += c.v * c.way * dt
      if (c.s < player.s - 60 || c.s > player.s + 520 || c.s > road.end - 40) { cars.splice(i, 1); continue }
      const gap = c.s - player.s
      const side = Math.abs(c.lat - player.lat)
      if (Math.abs(gap) < CAR.long + 0.3 && side < CAR.half + BODY && !player.down && !player.safe) {
        if (help) { player.lat = c.lat + Math.sign(player.lat - c.lat || 1) * (CAR.half + BODY + 0.02); player.v *= 0.97 } else crash(player, 'car')
        c.met = true
      }
      if (!c.met && gap < -CAR.long) {
        c.met = true
        if (!player.down && side < 2.15 && player.v > 14) pay(side < 1.55 ? 200 : 100, side < 1.55 ? 'Too close' : 'Close pass')
      }
    }
  }

  const placeOf = () => 1 + rivals.filter((r) => (player.finish ? r.finish && r.finish < player.finish : r.s > player.s)).length
  let place = placeOf()

  return Object.assign(ride, {
    placeOf,
    step(keys, dt) {
      ride.time += dt
      movePlayer(player, keys, dt)
      rivals.forEach((r) => moveRival(r, dt))
      traffic(dt)
      for (const o of rivals) {
        const side = player.lat - o.lat
        if (!player.down && Math.abs(o.s - player.s) < 0.95 && Math.abs(side) < 0.66) { const n = Math.sign(side || 1); player.lat += n * 1.7 * dt; o.lat -= n * 1.7 * dt; player.a += n * 0.12 * dt }
      }
      ride.chainFor = Math.max(0, ride.chainFor - dt)
      if (!ride.chainFor) ride.chain = 1
      for (const r of riders) { r.s = Math.min(r.s, road.end - 60); if (!r.finish && r.s >= hill.finish) r.finish = ride.time }
      if (!ride.done) {
        const now = placeOf()
        if (now < place && !player.down && ride.time > 6) pay(250, 'Overtake')
        place = now
      }
      if (player.finish && !ride.done) { ride.done = true; tell('finish') }
    },
  })
}
