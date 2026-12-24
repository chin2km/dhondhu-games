export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const ease = (from, to, rate, dt) => lerp(from, to, 1 - Math.exp(-rate * dt))
export const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) }
export const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j)
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}
export const fbm = (x, y, octaves = 4) => {
  let sum = 0, size = 0.5
  while (octaves--) { sum += noise(x, y) * size; x = x * 2.03 + 17; y = y * 2.03 + 9; size /= 2 }
  return sum
}
/** Sharp-crested noise, for ridges and rock. */
export const ridged = (x, y, octaves = 4) => {
  let sum = 0, size = 0.5
  while (octaves--) { sum += (1 - Math.abs(noise(x, y) * 2 - 1)) * size; x = x * 2.1 + 5; y = y * 2.1 + 31; size /= 2 }
  return sum
}
