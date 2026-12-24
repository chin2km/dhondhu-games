// Wind, wheels, sliding rubber and passing cars, all made from noise.
import { clamp } from './util.js'

export function createSound() {
  let ctx, out, wind, gust, road, slide, squeal, car
  let on = true
  function noiseLoop(type, frequency, q) {
    const src = ctx.createBufferSource()
    src.buffer = noiseLoop.buffer
    src.loop = true
    src.loopStart = Math.random()
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    filter.Q.value = q
    const gain = ctx.createGain()
    gain.gain.value = 0
    const pan = ctx.createStereoPanner()
    src.connect(filter).connect(gain).connect(pan).connect(out)
    src.start(0, Math.random() * 2)
    return { filter, gain, pan }
  }
  const to = (param, value, slow = 0.06) => param.setTargetAtTime(value, ctx.currentTime, slow)
  function hit(frequency, long, loud, type = 'lowpass') {
    if (!ctx || !on) return
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = noiseLoop.buffer
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.setValueAtTime(frequency, t)
    f.frequency.exponentialRampToValueAtTime(frequency * 0.3, t + long)
    const g = ctx.createGain()
    g.gain.setValueAtTime(loud, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + long)
    src.connect(f).connect(g).connect(out)
    src.start(t, Math.random() * 2, long)
  }
  function tone(frequency, long, loud, type = 'sine') {
    if (!ctx || !on) return
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = frequency
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(loud, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + long)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + long + 0.02)
  }
  return {
    wake() {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)()
        const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
        const d = b.getChannelData(0)
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
        noiseLoop.buffer = b
        out = ctx.createGain()
        out.gain.value = on ? 0.9 : 0
        const limit = ctx.createDynamicsCompressor()
        out.connect(limit).connect(ctx.destination)
        wind = noiseLoop('lowpass', 500, 0.4)
        gust = noiseLoop('bandpass', 900, 0.8)
        road = noiseLoop('lowpass', 180, 0.9)
        slide = noiseLoop('bandpass', 1400, 1.1)
        squeal = noiseLoop('bandpass', 2300, 9)
        car = noiseLoop('lowpass', 420, 0.8)
      }
      if (ctx.state === 'suspended') ctx.resume()
    },
    set(value) { on = value; if (ctx) to(out.gain, on ? 0.9 : 0) },
    ride({ speed, slide: s, tuck, gravel, time, passing }) {
      if (!ctx) return
      const k = clamp(speed / 34)
      to(wind.gain.gain, k * k * (0.5 - tuck * 0.12))
      to(wind.filter.frequency, 260 + k * 1500)
      to(gust.gain.gain, k * k * 0.16 * (0.7 + 0.3 * Math.sin(time * 2.7) * Math.sin(time * 1.1)))
      to(gust.filter.frequency, 700 + k * 900 + Math.sin(time * 3.1) * 160)
      to(road.gain.gain, k * 0.5 + gravel * 0.5)
      to(road.filter.frequency, 90 + k * 260 + gravel * 700)
      to(slide.gain.gain, s * clamp(speed / 20) * 0.34, 0.03)
      to(slide.filter.frequency, 900 + speed * 34 + Math.sin(time * 41) * 90, 0.02)
      to(squeal.gain.gain, s * clamp((speed - 9) / 16) * 0.2, 0.03)
      to(squeal.filter.frequency, 1500 + speed * 26 + Math.sin(time * 23) * 120, 0.02)
      to(car.gain.gain, passing.loud * 0.75, 0.04)
      to(car.filter.frequency, 260 + passing.close * 700, 0.04)
      to(car.pan.pan, clamp(passing.side, -1, 1), 0.04)
    },
    quiet() { if (ctx) for (const x of [wind, gust, road, slide, squeal, car]) to(x.gain.gain, 0, 0.12) },
    crash(force) { hit(900, 0.35, clamp(force / 14, 0.15, 1)); hit(170, 0.3, clamp(force / 10, 0.2, 1)) },
    beep(last) { tone(last ? 880 : 440, last ? 0.5 : 0.16, 0.16, 'triangle') },
    call(step) { tone(520 * 1.122 ** Math.min(step, 8), 0.2, 0.07, 'triangle') },
  }
}
