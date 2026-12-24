// The picture: sky, sun, haze, and everything a camera adds (glow, light shafts, motion blur, contact shade, grain).
import * as T from './three.js'

export const sunDir = new T.Vector3(0, 0.2, -1)
export const shared = {
  time: { value: 0 },
  sun: { value: sunDir },
  sunView: { value: new T.Vector3() },
  sunColor: { value: new T.Color() },
  haze: { value: new T.Color() },
  hazeSun: { value: new T.Color() },
  hazeDepth: { value: 0.001 },
  sky: { value: null },
  skyTurn: { value: 0 },
}

const HAZE = `
  uniform vec3 uSun, uHaze, uHazeSun; uniform float uHazeDepth;
  vec3 hazeColor(vec3 ray){ float s = max(dot(ray, uSun), 0.0); return uHaze + uHazeSun * (pow(s, 5.0) * 0.55 + pow(s, 40.0) * 0.9); }`

// Haze thickens near the ground and glows around the sun, on every material that uses fog.
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vWorldAt;\n#endif'
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vWorldAt = (inverse(viewMatrix) * vec4(mvPosition.xyz, 1.0)).xyz;\n#endif'
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vWorldAt;\n${HAZE}\n#endif`
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  { vec3 ray = vWorldAt - cameraPosition; float far = length(ray); ray /= far;
    float thick = uHazeDepth * exp(-max(min(vWorldAt.y, cameraPosition.y), 0.0) * 0.0022);
    float amount = 1.0 - exp(-far * thick - pow(far * thick * 0.55, 2.0));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(ray), amount); }
#endif`

/** Gives a material the shared light values, plus its own shader changes. */
export function patch(material, change) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uTime: shared.time, uSun: shared.sun, uSunView: shared.sunView, uSunColor: shared.sunColor,
      uHaze: shared.haze, uHazeSun: shared.hazeSun, uHazeDepth: shared.hazeDepth,
    })
    change?.(shader)
  }
  material.customProgramCacheKey = () => (change ? change.toString().length + change.toString().slice(0, 200) : 'plain') + (material.userData.key ?? '')
  return material
}

export const HILL_LIGHT = {
  cape: { sky: 'sky_day', turn: 0.6118, sun: [-0.42, 0.2, -1], light: ['#ffc995', 7.6], haze: ['#a7b3bf', '#ffc07c', 0.00042], ambient: 0.66, exposure: 0.72 },
  giants: { sky: 'sky_wood', turn: 0.6001, sun: [0.5, 0.52, -1], light: ['#ffc284', 19], haze: ['#6e6650', '#ffb05a', 0.0042], ambient: 0.5, exposure: 0.98 },
  cut: { sky: 'sky_day', turn: 0.6118, sun: [0.5, 0.27, -1], light: ['#ffd0a0', 7.6], haze: ['#aeb4ba', '#ffc58c', 0.00046], ambient: 1.0, exposure: 0.74 },
}

const FULL = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }'

export function createView(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.NoToneMapping
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  const scene = new T.Scene()
  scene.fog = new T.Fog('#fff')
  const camera = new T.PerspectiveCamera(60, 1, 0.12, 9000)

  const sunLight = new T.DirectionalLight('#fff', 6)
  sunLight.castShadow = true
  sunLight.shadow.mapSize.set(4096, 4096)
  Object.assign(sunLight.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 420 })
  sunLight.shadow.bias = -0.00035
  sunLight.shadow.normalBias = 0.06
  scene.add(sunLight, sunLight.target)

  // ---------- sky
  const skyMaterial = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { map: shared.sky, turn: shared.skyTurn, uSun: shared.sun, uHaze: shared.haze, uHazeSun: shared.hazeSun, uHazeDepth: shared.hazeDepth, disc: { value: 1 } },
    vertexShader: 'varying vec3 ray; void main(){ ray = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `uniform sampler2D map; uniform float turn, disc; varying vec3 ray; ${HAZE}
      void main(){
        vec3 d = normalize(ray); float e = asin(clamp(d.y, -1.0, 1.0)), up = max(e, 0.0);
        // the photo's sun stands lower than ours: the lowest part of the sky is stretched to meet it
        float se = asin(uSun.y), pe = 0.085; float pic = up < se ? up * pe / se : pe + (up - se) * (1.5708 - pe) / (1.5708 - se);
        float az = atan(d.x, -d.z) - atan(uSun.x, -uSun.z);
        vec3 c = textureLod(map, vec2(turn + az / 6.28318, 1.0 - (1.5708 - pic) / 1.5708 * (1024.0 / 1056.0)), 0.0).rgb;
        c = c * c * c * 8.0;
        c = mix(c, hazeColor(normalize(vec3(d.x, max(d.y, 0.0), d.z))), exp(-up * 11.0) * 0.86 + (e < 0.0 ? 0.14 : 0.0));
        float s = max(dot(d, uSun), 0.0);
        c += uHazeSun * (pow(s, 260.0) * 3.0 + pow(s, 24.0) * 0.35) + disc * vec3(60.0, 46.0, 28.0) * smoothstep(0.99985, 0.99993, s);
        gl_FragColor = vec4(min(c, vec3(80.0)), 1.0);
      }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(10, 48, 32), skyMaterial)
  sky.frustumCulled = false
  sky.renderOrder = 5
  scene.add(sky)

  const pmrem = new T.PMREMGenerator(renderer)
  let environment
  function light(name, skyTexture) {
    const l = HILL_LIGHT[name]
    shared.sky.value = skyTexture
    shared.skyTurn.value = l.turn
    sunDir.set(...l.sun).normalize()
    sunLight.color.set(l.light[0])
    sunLight.intensity = l.light[1]
    shared.sunColor.value.set(l.light[0]).multiplyScalar(l.light[1] / 7)
    shared.haze.value.set(l.haze[0])
    shared.hazeSun.value.set(l.haze[1])
    shared.hazeDepth.value = l.haze[2]
    grade.uniforms.exposure.value = l.exposure
    const room = new T.Scene()
    skyMaterial.uniforms.disc.value = 0
    room.add(new T.Mesh(new T.SphereGeometry(50, 32, 20), skyMaterial))
    const ground = new T.Mesh(new T.CircleGeometry(49, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#5d4a36', fog: false }))
    ground.position.y = -3
    room.add(ground)
    environment?.dispose()
    environment = pmrem.fromScene(room, 0, 0.1, 100)
    skyMaterial.uniforms.disc.value = 1
    scene.environment = environment.texture
    scene.environmentIntensity = l.ambient
  }

  // ---------- after the picture is drawn
  const depth = new T.DepthTexture(4, 4, T.FloatType)
  const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: depth })
  const buffer = () => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false })
  const shade = [buffer(), buffer()]
  const shafts = [buffer(), buffer()]
  const glow = Array.from({ length: 6 }, buffer)
  const rise = Array.from({ length: 5 }, buffer)
  const quad = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)))
  quad.frustumCulled = false
  const flat = new T.Camera()
  const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: FULL, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false })
  const u = (value) => ({ value })
  const px = u(new T.Vector2())

  const occlusion = pass(`uniform sampler2D depth; uniform mat4 unproject, project; uniform vec2 px;
    vec3 at(vec2 uv){ vec4 p = unproject * vec4(vec3(uv, texture2D(depth, uv).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    void main(){
      vec3 p = at(vUv); if (-p.z > 220.0) { gl_FragColor = vec4(1.0); return; }
      vec3 n = normalize(cross(dFdx(p), dFdy(p))); float turn = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) * 6.283, sum = 0.0, reach = mix(0.45, 3.0, smoothstep(4.0, 60.0, -p.z));
      for (int i = 0; i < 12; i++) { float f = (float(i) + 0.5) / 12.0, a = turn + float(i) * 2.4; vec2 o = vec2(cos(a), sin(a)) * sqrt(f) * min(reach * project[1][1] / -p.z * 0.5, 0.12); o.x *= project[0][0] / project[1][1];
        vec2 to = vUv + o; if (to.x < 0.0 || to.y < 0.0 || to.x > 1.0 || to.y > 1.0) continue; vec3 q = at(to) - p; float d = length(q); sum += max(dot(q / max(d, 1e-4), n) - 0.12, 0.0) * smoothstep(reach * 1.6, 0.0, d); }
      gl_FragColor = vec4(pow(clamp(1.0 - sum / 12.0 * 2.6, 0.0, 1.0), 1.4)); }`, { depth: u(depth), unproject: u(new T.Matrix4()), project: u(new T.Matrix4()), px })
  const soften = pass('uniform sampler2D map; uniform vec2 step1; void main(){ float s = 0.0; for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) s += texture2D(map, vUv + (vec2(float(x), float(y)) - 0.5) * step1).r; gl_FragColor = vec4(s / 16.0); }', { map: u(null), step1: u(new T.Vector2()) })
  const bright = pass(`uniform sampler2D map, depth; uniform vec2 sunAt; uniform float open;
    void main(){ float far = step(0.99999, texture2D(depth, vUv).x); vec2 d = vUv - sunAt; gl_FragColor = vec4(min(texture2D(map, vUv).rgb, vec3(12.0)) * far * exp(-dot(d, d) * 5.0) * open, 1.0); }`, { map: u(null), depth: u(depth), sunAt: u(new T.Vector2()), open: u(1) })
  const streak = pass(`uniform sampler2D map; uniform vec2 sunAt; uniform float reach;
    void main(){ vec2 d = (sunAt - vUv) * reach / 16.0, p = vUv + d * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))); vec3 c = vec3(0.0); float w = 1.0, all = 0.0; for (int i = 0; i < 16; i++) { c += texture2D(map, p).rgb * w; all += w; w *= 0.94; p += d; } gl_FragColor = vec4(c / all, 1.0); }`, { map: u(null), sunAt: bright.uniforms.sunAt, reach: u(0.7) })
  const shrink = pass(`uniform sampler2D map; uniform vec2 step1; uniform float first;
    vec3 g(float x, float y){ vec3 c = min(texture2D(map, vUv + vec2(x, y) * step1).rgb, vec3(30.0)); return first > 0.5 ? c * smoothstep(0.7, 2.6, max(c.r, max(c.g, c.b))) : c; }
    void main(){ gl_FragColor = vec4((g(0., 0.) * 4.0 + g(-1., -1.) + g(1., -1.) + g(-1., 1.) + g(1., 1.) + (g(-2., 0.) + g(2., 0.) + g(0., 2.) + g(0., -2.)) * 0.5) / 10.0, 1.0); }`, { map: u(null), step1: u(new T.Vector2()), first: u(0) })
  const grow = pass(`uniform sampler2D map, under; uniform vec2 step1; void main(){ vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(map, vUv + vec2(float(x), float(y)) * step1).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); gl_FragColor = vec4(texture2D(under, vUv).rgb + c / 16.0 * 0.82, 1.0); }`, { map: u(null), under: u(null), step1: u(new T.Vector2()) })
  const grade = pass(`uniform sampler2D map, depth, shade, shafts, glow; uniform mat4 unproject, before; uniform vec2 px; uniform float shutter, exposure, time, warm, fade;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 film(vec3 x){ x *= 0.62; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main(){
      vec4 here = texture2D(map, vUv); float mask = 1.0 - here.a; vec3 c = here.rgb * texture2D(shade, vUv).r;
      vec4 p = unproject * vec4(vec3(vUv, texture2D(depth, vUv).x) * 2.0 - 1.0, 1.0); vec4 q = before * vec4(p.xyz / p.w, 1.0);
      vec2 v = (vUv - (q.xy / q.w * 0.5 + 0.5)) * shutter; float l = length(v); v *= min(1.0, 0.055 / max(l, 1e-5));
      if (l > 0.0012 && mask < 0.99) { float jitter = hash(gl_FragCoord.xy + time) - 0.5, all = 1.0; vec3 sum = c;
        for (int i = 0; i < 12; i++) { float f = (float(i) + 0.5 + jitter) / 12.0 - 0.5; vec2 at = clamp(vUv + v * f, 0.0, 1.0); vec4 s = texture2D(map, at); float w = step(0.5, s.a); sum += s.rgb * texture2D(shade, at).r * w; all += w; }
        c = mix(sum / all, c, mask); }
      c += texture2D(glow, vUv).rgb * 0.055 + texture2D(shafts, vUv).rgb * 0.3;
      c = film(c * exposure);
      float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(y), c, 1.1); c *= mix(vec3(0.94, 0.99, 1.07), vec3(1.045, 1.0, 0.93), smoothstep(0.05, 0.65, y));
      vec2 e = vUv - 0.5; c *= 1.0 - dot(e, e) * 0.62;
      c = pow(max(c, 0.0), vec3(1.0 / 2.2)); c += (hash(gl_FragCoord.xy + fract(time) * 91.0) - 0.5) * 0.035;
      gl_FragColor = vec4(c * fade, 1.0); }`, { map: u(null), depth: u(depth), shade: u(null), shafts: u(null), glow: u(null), unproject: u(new T.Matrix4()), before: u(new T.Matrix4()), px, shutter: u(0.5), exposure: u(1), time: shared.time, warm: u(1), fade: u(1) })

  const draw = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(quad, flat) }
  const seen = new T.Matrix4()
  const last = new T.Matrix4()
  const sunSpot = new T.Vector3()
  let started = false
  let scale = 1

  function resize() {
    const box = canvas.parentElement
    const ratio = Math.min(devicePixelRatio, 1.75) * scale
    const w = Math.max(2, Math.round(box.clientWidth * ratio))
    const h = Math.max(2, Math.round(box.clientHeight * ratio))
    renderer.setSize(w, h, false)
    main.setSize(w, h)
    px.value.set(1 / w, 1 / h)
    const part = (t, k) => t.setSize(Math.max(2, w >> k), Math.max(2, h >> k))
    shade.forEach((t) => part(t, 1))
    shafts.forEach((t) => part(t, 2))
    glow.forEach((t, i) => part(t, i + 1))
    rise.forEach((t, i) => part(t, i + 1))
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }

  function render(dt) {
    camera.updateMatrixWorld()
    shared.sunView.value.copy(sunDir).transformDirection(camera.matrixWorldInverse)
    renderer.setRenderTarget(main)
    renderer.setClearColor(0, 1)
    renderer.clear()
    renderer.render(scene, camera)

    occlusion.uniforms.unproject.value.copy(camera.projectionMatrixInverse)
    occlusion.uniforms.project.value.copy(camera.projectionMatrix)
    draw(occlusion, shade[0])
    soften.uniforms.map.value = shade[0].texture
    soften.uniforms.step1.value.set(1 / shade[0].width, 1 / shade[0].height)
    draw(soften, shade[1])

    sunSpot.copy(sunDir).multiplyScalar(1000).add(camera.position).project(camera)
    bright.uniforms.sunAt.value.set(sunSpot.x * 0.5 + 0.5, sunSpot.y * 0.5 + 0.5)
    bright.uniforms.open.value = sunSpot.z < 1 ? 1 : 0
    bright.uniforms.map.value = main.texture
    draw(bright, shafts[0])
    streak.uniforms.reach.value = 0.75
    streak.uniforms.map.value = shafts[0].texture
    draw(streak, shafts[1])
    streak.uniforms.reach.value = 0.12
    streak.uniforms.map.value = shafts[1].texture
    draw(streak, shafts[0])

    let from = main
    glow.forEach((t, i) => {
      shrink.uniforms.map.value = from.texture
      shrink.uniforms.first.value = i ? 0 : 1
      shrink.uniforms.step1.value.set(1 / from.width, 1 / from.height)
      draw(shrink, t)
      from = t
    })
    for (let i = 4; i >= 0; i--) {
      grow.uniforms.map.value = i === 4 ? glow[5].texture : rise[i + 1].texture
      grow.uniforms.under.value = glow[i].texture
      grow.uniforms.step1.value.set(1 / glow[i + 1].width, 1 / glow[i + 1].height)
      draw(grow, rise[i])
    }

    seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (!started) last.copy(seen)
    started = true
    Object.assign(grade.uniforms.map, { value: main.texture })
    grade.uniforms.shade.value = shade[1].texture
    grade.uniforms.shafts.value = shafts[0].texture
    grade.uniforms.glow.value = rise[0].texture
    grade.uniforms.unproject.value.copy(seen).invert()
    grade.uniforms.before.value.copy(last)
    grade.uniforms.shutter.value = clampShutter(dt)
    draw(grade, null)
    last.copy(seen)
  }
  // the blur stands for the same slice of time whatever the frame rate
  const clampShutter = (dt) => Math.min(1.2, 0.0115 / Math.max(dt, 0.004))

  return {
    renderer, scene, camera, sunLight, light, resize, render,
    cut() { started = false },
    fade(v) { grade.uniforms.fade.value = v },
    get scale() { return scale },
    set scale(v) { scale = v; resize() },
  }
}
