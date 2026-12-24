import * as T from './three.js'

/** Loads files once each and counts how far along everything is. */
export function loader(renderer, onProgress) {
  const kept = new Map()
  let asked = 0
  let done = 0
  const count = (promise) => { asked++; return promise.finally(() => { done++; onProgress?.(done, asked) }) }
  const once = (key, make) => { if (!kept.has(key)) kept.set(key, count(make())); return kept.get(key) }
  const models = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder)
  const pictures = new T.TextureLoader()
  return {
    model: (name) => once(name + '.glb', async () => (await models.loadAsync(`assets/${name}.glb`)).scene),
    texture: (name, colour, sky) => once(name, async () => {
      const t = await pictures.loadAsync(`assets/${name}.webp`)
      t.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace
      t.wrapS = t.wrapT = T.RepeatWrapping
      if (sky) { t.wrapT = T.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter } else t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      return t
    }),
  }
}
