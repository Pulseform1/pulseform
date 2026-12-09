// The film: timeline from the voice lines, 3D sets rendered with Three.js, a 2D overlay on top,
// and an exporter that encodes every frame (WebCodecs H.264) and the mixed soundtrack (WAV).
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { Muxer, ArrayBufferTarget } from "mp4-muxer";
import { drawOverlay, captionWords } from "./overlay.js";
import { renderAudio, toWav } from "./audio.js";

// every film lives in src/films/<id>/ (shots.js, score.js) and public/films/<id>/ (script.json, vo/); pick one with ?film=<id>
const SHOTS = import.meta.glob("./films/*/shots.js"), SCORES = import.meta.glob("./films/*/score.js");
export const FILM = new URLSearchParams(location.search).get("film") || "the-78th-game";

const W = 1080, H = 1920, FPS = 30;

async function boot() {
  // seeded randomness: every page load builds exactly the same world, so a render can resume part-way
  { let s = 20241123; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
  await Promise.all(["900 40px Inter", "700 40px 'Chakra Petch'", "400 40px 'Luckiest Guy'", "600 40px Inter", "400 40px Creepster", "900 40px Nunito", "800 40px Nunito", "400 40px 'Permanent Marker'", "400 40px Bungee", "400 40px Bangers"].map((f) => document.fonts.load(f)));
  const base = `./films/${FILM}`, script = await (await fetch(`${base}/script.json`)).json();
  const { makeShots } = await SHOTS[`./films/${FILM}/shots.js`](), { score } = await SCORES[`./films/${FILM}/score.js`]();
  // the clean look (script.json "look": "clean", or ?look=clean to try it on any film): no grain, rich saturated colour,
  // smooth soft shading instead of hard bands, thin haze, a light vignette. Films without it render exactly as before.
  const LOOK = new URLSearchParams(location.search).get("look") || script.look || ""; window.LOOK = LOOK; const CLEAN = LOOK === "clean";
  const RATE = script.rates || {};   // some voices play slowed down (and so take longer)
  // ---- timeline
  let t = script.lead ?? 0.15;   // (a film can hold a silent cold open before its first line: script.json "lead")
  script.lines.forEach((l, i) => { if (i) t += l.gap || 0; l.t = t; l.rate = RATE[l.who] || 1; l.edur = (l.dur || (l.text.split(/\s+/).length / 2.9 + 0.3)) / l.rate; t += l.edur; });   // (a line not voiced yet: an estimate)
  script.lines.forEach((l) => (l.words = captionWords(l)));
  const duration = t + (script.tail ?? 1.1);   // (a film can shorten the hold after the last line)
  const shots = [];
  script.lines.forEach((l, i) => {
    const prev = script.lines[i - 1];
    if (!prev || prev.shot !== l.shot) shots.push({ id: l.shot, t0: prev ? prev.t + prev.edur : 0, lines: [] });
    shots[shots.length - 1].lines.push(l);
  });
  shots.forEach((s, i) => { s.t1 = shots[i + 1] ? shots[i + 1].t0 : duration; s.dur = s.t1 - s.t0; s.lead = s.lines[0].t - s.t0; s.L = (id) => { const l = s.lines.find((x) => x.id === id); return l ? l.t - s.t0 : 0; }; s.E = (id) => { const l = s.lines.find((x) => x.id === id); return l ? l.t + l.edur - s.t0 : 0; }; });
  const tl = { lines: script.lines, shots, duration, duck: script.duck, sfx: script.sfx || [], master: script.master };

  // ---- renderer
  const out = document.getElementById("out"), g = out.getContext("2d");
  const glCanvas = document.createElement("canvas"); glCanvas.width = W; glCanvas.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  // a lost GPU context (memory pressure) leaves every later frame black: flag it so the renderer can redo that piece
  window.ctxLost = 0; glCanvas.addEventListener("webglcontextlost", () => { window.ctxLost++; console.log("CONTEXT LOST"); });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  // a film can ask for multisampling (script.json "msaa": 4): smooth edges on cut-out characters (alpha to coverage)
  const composer = new EffectComposer(renderer, script.msaa ? new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: script.msaa }) : undefined); composer.setSize(W, H);
  const rp = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()); composer.addPass(rp);
  // opt-in film passes (a set's `post` or a shot's `post`; films that ask for nothing render exactly as before):
  //   ao: {intensity, radius}      ambient occlusion: contact shadows where things meet
  //   dof: {focus, aperture, maxblur}  depth of field (focus = metres from the camera)
  //   grade: {grain, ca, warm}     film grain, a touch of lens colour fringing at the edges, a warm/teal split
  const hideFx = (scene, cache) => scene.traverse((o) => { cache.set(o, o.visible); if (o.isPoints || o.isLine || o.isSprite || o.userData.noAO || (o.material && (o.material.transparent || o.material.blending === THREE.AdditiveBlending))) o.visible = false; });
  const showFx = (scene, cache) => { scene.traverse((o) => { if (cache.has(o)) o.visible = cache.get(o); }); cache.clear(); };
  // a guard right after the scene render: a light sitting on a surface can make a pixel infinite (or NaN), and the
  // blur passes would smear it into black blocks; clamp it to a very bright but finite value
  const sane = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D tDiffuse; varying vec2 vUv; void main() { vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(16.0, 16.0, 16.0, 1.0); gl_FragColor = min(c, vec4(64.0)); }" });
  sane.enabled = false; composer.addPass(sane);
  const gtao = new GTAOPass(new THREE.Scene(), new THREE.PerspectiveCamera(), W, H); gtao.enabled = false; composer.addPass(gtao);
  gtao.overrideVisibility = function () { hideFx(this.scene, this._visibilityCache); }; gtao.restoreVisibility = function () { showFx(this.scene, this._visibilityCache); };
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.8, 0.5, 0.6); composer.addPass(bloom);
  const bokeh = new BokehPass(new THREE.Scene(), new THREE.PerspectiveCamera(), { focus: 5, aperture: 0.002, maxblur: 0.008 }); bokeh.enabled = false; composer.addPass(bokeh);
  { const render = bokeh.render.bind(bokeh), cache = new Map();
    // cut-out things (flat characters, grass cards) carry their own depth material (userData.cutDepth: alpha-tested), so
    // the depth of field sees their outline and not the whole card: after the depth render, draw just them again
    const cutPass = (renderer, scene, camera) => { const cuts = [], vis = new Map(); scene.traverse((o) => { if (o.userData.cutDepth) cuts.push(o); });
      if (!cuts.length) return; const on = new Set(); cuts.forEach((o) => { for (let p = o; p; p = p.parent) on.add(p); });
      scene.traverse((o) => { vis.set(o, o.visible); if (!on.has(o) && !(o.parent && o.parent.userData.cutDepth)) o.visible = false; });
      cuts.forEach((o) => { o.userData._m = o.material; o.material = o.userData.cutDepth; });
      const ov = scene.overrideMaterial, bg = scene.background; scene.overrideMaterial = null; scene.background = null; renderer.render(scene, camera); scene.overrideMaterial = ov; scene.background = bg;
      cuts.forEach((o) => { o.material = o.userData._m; }); scene.traverse((o) => { if (vis.has(o)) o.visible = vis.get(o); }); };
    bokeh.render = (rr, ...a) => { hideFx(bokeh.scene, cache); const r0 = rr.render; let first = true;
      rr.render = function (sc, cam) { r0.call(this, sc, cam); if (first && sc === bokeh.scene) { first = false; rr.render = r0; showFx(bokeh.scene, cache); cutPass(rr, sc, cam); hideFx(bokeh.scene, cache); } };
      try { render(rr, ...a); } finally { rr.render = r0; showFx(bokeh.scene, cache); } }; }
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, grain: { value: 0 }, ca: { value: 0 }, warm: { value: 0 }, cctv: { value: 0 }, ir: { value: 0 }, water: { value: 0 },
      freeze: { value: 0 }, wave: { value: -1 }, waveMode: { value: 1 }, waveC: { value: new THREE.Vector2(0.5, 0.5) }, tMask: { value: null }, useMask: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse, tMask; uniform float time, grain, ca, warm, cctv, ir, water, freeze, wave, waveMode, useMask; uniform vec2 waveC; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 d = vUv - 0.5; float r2 = dot(d, d); vec2 o = d * r2 * ca * 0.02;
        vec2 uv = vUv; if (cctv > 0.0) uv = 0.5 + d * (1.0 - cctv * 0.22 * r2);   // a security camera's wide lens
        // time stopping: a ripple runs out from waveC; inside it the world goes still and grey (waveMode 1) or comes back (-1)
        float fz = freeze, ring = 0.0;
        if (wave >= 0.0) { vec2 wd = (vUv - waveC) * vec2(1.0, 1.7778); float wr = length(wd); ring = exp(-pow((wr - wave) / 0.035, 2.0));
          uv += normalize(wd + 1e-5) * ring * 0.012 * vec2(1.0, 0.5625); float inside = smoothstep(wave + 0.02, wave - 0.02, wr); fz *= waveMode > 0.0 ? inside : 1.0 - inside; }
        vec3 c = vec3(texture2D(tDiffuse, uv + o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - o).b);
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(c, c * mix(vec3(0.94, 1.0, 1.06), vec3(1.06, 1.0, 0.92), smoothstep(0.15, 0.75, l)), warm);   // cool shadows, warm highlights
        float n = h(vUv * vec2(1080.0, 1920.0) + fract(time * 7.13) * 100.0) - 0.5; c += n * grain * (0.6 + 0.4 * (1.0 - l));
        if (cctv > 0.0) {   // CCTV: washed-out grey-green, blocky noise, rolling scan bars, soft focus
          float bl = 0.0; for (int i = -2; i <= 2; i++) bl += dot(texture2D(tDiffuse, uv + vec2(float(i) * 0.0016, 0.0)).rgb, vec3(0.3, 0.59, 0.11)); bl /= 5.0;
          vec3 m = vec3(0.82, 0.95, 0.86) * (pow(bl, 0.85) * 1.15 + 0.035);
          float bn = h(floor(vUv * vec2(270.0, 480.0)) + fract(time * 13.7) * 51.0) - 0.5; m += bn * 0.085;
          m *= 0.93 + 0.07 * sin(vUv.y * 1100.0) ; m *= 1.0 - 0.06 * smoothstep(0.0, 0.08, abs(fract(vUv.y * 0.7 - time * 0.13) - 0.5));
          c = mix(c, m, cctv);
        }
        if (water > 0.0) {   // under water: red goes first, then green; what's left is a deep teal, softer and murkier
          float wl = dot(c, vec3(0.3, 0.59, 0.11)); vec3 wt = vec3(wl * 0.18 + c.r * 0.12, c.g * 0.78 + wl * 0.12, c.b * 0.92 + wl * 0.18) + vec3(0.0, 0.012, 0.02);
          c = mix(c, wt, water);
        }
        if (ir > 0.0) {   // a trail camera's infrared night photo: monochrome, hot near the flash, soft, noisy, a cheap sensor's faint tint
          float bl = 0.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) bl += dot(texture2D(tDiffuse, uv + vec2(float(i), float(j)) * 0.0011).rgb, vec3(0.33, 0.45, 0.22)); bl /= 9.0;
          float v = pow(clamp(bl, 0.0, 4.0), 0.78) * 1.08; v = v / (1.0 + v * 0.25);
          float bn = h(floor(vUv * vec2(540.0, 960.0)) + fract(time * 3.1) * 37.0) - 0.5; v += bn * 0.07 * (0.4 + 0.6 * (1.0 - v)); v += (h(vUv * 811.0 + time) - 0.5) * 0.04;
          vec3 m = vec3(v) * vec3(0.97, 1.0, 0.95) + vec3(0.012, 0.014, 0.012);
          m *= 1.0 - 0.55 * smoothstep(0.25, 0.75, length((vUv - 0.5) * vec2(1.0, 0.75)));
          c = mix(c, m, ir);
        }
        if (fz > 0.0 || ring > 0.0) {   // the still world: colour drains to a cold grey, except whoever can still move (tMask)
          float m = useMask > 0.5 ? texture2D(tMask, vUv).r : 0.0, k = fz * (1.0 - m);
          float gl = dot(c, vec3(0.299, 0.587, 0.114)); vec3 still = vec3(gl) * vec3(0.84, 0.93, 1.1); still = (still - 0.5) * 1.08 + 0.5;
          c = mix(c, still, 0.86 * k); c *= 1.0 - 0.18 * k * smoothstep(0.2, 0.75, length(d * vec2(1.0, 0.6)));
          c += vec3(0.55, 0.8, 1.0) * ring * 0.35 * (1.0 - m);
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  }); grade.enabled = false; composer.addPass(grade);
  // the clean grade (display space, last): pin the blacks, a gentle S-curve, and vibrance that lifts dull colours more than
  // already-strong ones, so nothing reads washed out but nothing clips to neon either
  const clean = new ShaderPass({ uniforms: { tDiffuse: { value: null }, vib: { value: 0.32 }, con: { value: 0.12 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float vib, con; varying vec2 vUv;
      void main() { vec3 c = texture2D(tDiffuse, vUv).rgb;
        c = max(c - 0.018, 0.0) / 0.982;
        c = mix(c, c * c * (3.0 - 2.0 * c), con);
        float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx - mn, l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, 1.0 + vib * (1.0 - sat));
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }` });
  clean.enabled = CLEAN; composer.addPass(clean);
  // the mask of whoever is still moving while time is stopped (r.keep: their cards): white where they are, black elsewhere,
  // and hidden behind anything in front of them. Everything is drawn black (cut-out cards keep their cut-out shape), then
  // the kept cards white, depth-tested against that.
  const maskRT = new THREE.WebGLRenderTarget(W / 2, H / 2, { depthBuffer: true }), blackM = new THREE.MeshBasicMaterial({ color: 0x000000 }), mats = new Map(), cut = new Map();
  const cutM = (m, color) => { const key = m.uuid + color; if (!cut.has(key)) cut.set(key, new THREE.MeshBasicMaterial({ color, map: m.map, alphaTest: Math.max(0.3, m.alphaTest), side: m.side })); return cut.get(key); };
  function renderMask(scene, camera, keep) {
    const kept = new Set(); keep.forEach((o) => o.traverse((x) => kept.add(x)));
    const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null;
    scene.traverse((o) => { if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; mats.set(o, [o.material, o.visible]);
      if (o.isPoints || o.isLine || o.isSprite || (o.material && o.material.transparent && !o.material.map)) { o.visible = false; return; }
      const m = Array.isArray(o.material) ? o.material[0] : o.material; o.material = kept.has(o) ? cutM(m, 0xffffff) : m && m.map && m.alphaTest > 0 ? cutM(m, 0x000000) : blackM; });
    const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(maskRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.toneMapping = tm;
    mats.forEach(([m, v], o) => { o.material = m; o.visible = v; }); mats.clear(); scene.background = bg; scene.fog = fog;
  }
  const route = await makeShots(renderer, tl);   // a film may load models first (async)
  if (CLEAN) {   // thin the haze: distance stays readable but far things keep their colour
    const thin = new Set(); const sc = (set) => set && set.scene && set.scene.fog && !thin.has(set.scene) && (thin.add(set.scene), set.scene.fog.isFogExp2 ? (set.scene.fog.density *= 0.4) : ((set.scene.fog.near *= 1.8), (set.scene.fog.far *= 2.4)));
    Object.values(route.sets || {}).forEach(sc); }

  // a film may dissolve into a shot (route.xfade(shot) = seconds): the previous shot keeps running underneath and fades out
  const xfC = document.createElement("canvas"); xfC.width = W; xfC.height = H; const xfG = xfC.getContext("2d");
  function frame(time) {
    const shot = shots.find((s) => time >= s.t0 && time < s.t1) || shots[shots.length - 1];
    const xf = route.xfade ? route.xfade(shot) : 0, si = shots.indexOf(shot); let xk = 1;
    if (xf > 0 && si > 0 && time - shot.t0 < xf) { draw3d(shots[si - 1], time); xfG.setTransform(1, 0, 0, 1, 0, 0); xfG.drawImage(glCanvas, 0, 0); xk = (time - shot.t0) / xf; }
    const r = draw3d(shot, time);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (r.fx?.chroma) {   // a glitchy colour split
      const d = r.fx.chroma * 18; g.globalCompositeOperation = "source-over"; g.drawImage(glCanvas, 0, 0);
      g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.5; g.drawImage(glCanvas, d, 0); g.drawImage(glCanvas, -d, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    } else if (r.fx?.mirror) { g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(glCanvas, 0, 0); g.restore(); }   // seen in a mirror / dark glass
    else g.drawImage(glCanvas, 0, 0);
    if (xk < 1) { g.globalAlpha = 1 - xk * xk * (3 - 2 * xk); g.drawImage(xfC, 0, 0); g.globalAlpha = 1; }
    if (!window.noOverlay) drawOverlay(g, tl, time, CLEAN ? { ...(r.fx || {}), grain: 0, vignette: Math.min(0.22, r.fx?.vignette ?? 0.22) } : r.fx || {}, r.state || {});
    else if (r.state?.draw) { g.save(); r.state.draw(g, time); g.restore(); }
  }
  function draw3d(shot, time) {
    const r = route(shot, time - shot.t0, time);
    rp.scene = r.set.scene; rp.camera = r.set.camera;
    const b = { ...r.set.bloom, ...(r.bloom || {}) }; bloom.strength = window.noBloom ? 0 : b.strength * 0.55; bloom.radius = b.radius * 0.8; bloom.threshold = Math.max(0.85, b.threshold);
    renderer.toneMappingExposure = (r.exposure ?? r.set.exposure ?? 1) * 0.94;
    const post = window.noPost ? {} : { ...(r.set.post || {}), ...(r.post || {}) };
    sane.enabled = !!(post.ao || post.dof || post.grade);
    gtao.enabled = !!post.ao; if (gtao.enabled) {
      gtao.scene = r.set.scene; gtao.camera = r.set.camera; gtao.blendIntensity = post.ao.intensity ?? 1;
      const key = `${post.ao.radius ?? 0.5}|${post.ao.scale ?? 1}`; if (gtao._key !== key) { gtao._key = key; gtao.updateGtaoMaterial({ radius: post.ao.radius ?? 0.5, distanceExponent: 1.5, thickness: post.ao.thickness ?? 1, scale: post.ao.scale ?? 1, samples: 16 }); gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 }); }
    }
    bokeh.enabled = !!post.dof; if (bokeh.enabled) { bokeh.scene = r.set.scene; bokeh.camera = r.set.camera; const u = bokeh.uniforms; u.focus.value = post.dof.focus; u.aperture.value = post.dof.aperture ?? 0.002; u.maxblur.value = post.dof.maxblur ?? 0.008; }
    grade.enabled = !!post.grade; if (grade.enabled) { const u = grade.uniforms; u.time.value = time; u.grain.value = post.grade.grain ?? 0.04; u.ca.value = post.grade.ca ?? 0; u.warm.value = post.grade.warm ?? 0; u.cctv.value = post.grade.cctv ?? 0; u.ir.value = post.grade.ir ?? 0; u.water.value = post.grade.water ?? 0;
      u.freeze.value = post.grade.freeze ?? 0; u.wave.value = post.grade.wave ?? -1; u.waveMode.value = post.grade.waveMode ?? 1; u.waveC.value.set(...(post.grade.waveC || [0.5, 0.5]));
      u.useMask.value = 0; if ((u.freeze.value > 0 || u.wave.value >= 0) && r.keep && r.keep.length) { renderMask(r.set.scene, r.set.camera, r.keep); u.tMask.value = maskRT.texture; u.useMask.value = 1; } }
    composer.render();
    return r;
  }

  // encode frames [from, to) into an MP4 (timestamps start at 0, first frame is a keyframe)
  async function exportVideo(onProgress = () => {}, from = 0, to = Infinity) {
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({ target, video: { codec: "avc", width: W, height: H, frameRate: FPS }, fastStart: "in-memory" });
    let err = null;
    const enc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => (err = e) });
    enc.configure({ codec: "avc1.640028", width: W, height: H, bitrate: 16_000_000, framerate: FPS, latencyMode: "quality", avc: { format: "avc" } });
    const n = Math.ceil(duration * FPS), t0 = performance.now(), end = Math.min(to, n);
    for (let i = from; i < end; i++) {
      if (err) throw err;
      frame(i / FPS);
      const vf = new VideoFrame(out, { timestamp: Math.round((i - from) * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      enc.encode(vf, { keyFrame: (i - from) % (FPS * 2) === 0 }); vf.close();
      while (enc.encodeQueueSize > 4) await new Promise((res) => setTimeout(res, 1));
      if (i % 30 === 0) { onProgress(i, n, (performance.now() - t0) / 1000, i - from); await new Promise((res) => setTimeout(res, 0)); }
    }
    await enc.flush(); muxer.finalize();
    return new Blob([target.buffer], { type: "video/mp4" });
  }
  async function exportAudio() { const buf = await renderAudio(tl, { voDir: `${base}/vo`, sfxDir: `${base}/sfx`, score }); return new Blob([toWav(buf)], { type: "audio/wav" }); }
  const download = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); };

  window.film = { tl, duration, frames: Math.ceil(duration * FPS), frame, sets: route.sets, exportVideo, exportAudio, download, info: () => shots.map((s) => `${s.id} ${s.t0.toFixed(2)}-${s.t1.toFixed(2)}`) };
  window.ready = true;
}
boot().catch((e) => { console.error(e); window.bootError = String(e && e.stack || e); });
