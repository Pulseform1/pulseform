// DON'T OPEN THE GAME. 3 a.m., alone at the computer, a horror game on Pulsebox (Still Here). The game starts
// showing his bedroom: same desk, same posters, same bed. He moves his chair; the chair in the game moves. His light
// flickers; so does the game's. Then, in the game's hallway, something tall. He turns: nothing. He looks back: it's
// gone. The game types two words: BEHIND YOU. The music dies, a floorboard creaks, he turns... and the room goes
// black. Two seconds. The lights come back on: it's Leo, with a flashlight, laughing. "Bro, it's literally just a
// game." He is never playing horror games alone again. (And for one second, on the screen behind them, the game's
// hallway isn't empty.)
// The game's picture is the real room, rendered live from a camera high in the corner over the desk (where a horror
// game's security camera would be), pixelated and graded like a cheap horror game; the tall thing lives on a layer
// only that camera can see.
import * as THREE from "three";
import { createKidRoom, posterTex } from "../../sets/kidroom.js";
import { makeKit, W, H, TAU, sm } from "../../sets/folkkit.js";
import { V, clamp, lerp, ease, aim, canvas, ctex, hand } from "../../sets/kit.js";

const CAST = {
  me: { h: 1.56, headR: 0.205, bw: 0.3, bh: 0.52, top: "#3a4458", bottom: "#2a2e38", split: 0.3, pattern: "hoodie", patC: "#c8ccd8", hat: "none", hair: "bangs", hairC: "#3a2418" },
  leo: { h: 1.62, headR: 0.205, bw: 0.31, bh: 0.54, top: "#e8a83a", bottom: "#34466a", split: 0.34, pattern: "tee", patC: "#ffffff", hat: "none", hair: "curly", hairC: "#22160e", freckles: true },
};
const NIGHT = "#7d8ab8", GLOW = "#a9bcf0", WARM = "#fff2e0";

// the tall thing: a black paper cut-out, too long in the arms, head tipped, two pin-pricks of light
function makeThing() {
  const c = canvas(512, 1024), g = c.getContext("2d");
  g.fillStyle = "#07070a"; g.beginPath(); g.ellipse(262, 150, 70, 84, 0.12, 0, TAU); g.fill();             // head, tipped
  g.beginPath(); g.moveTo(236, 220); g.quadraticCurveTo(150, 280, 170, 560); g.lineTo(200, 980); g.lineTo(232, 980); g.lineTo(250, 640); g.lineTo(276, 980); g.lineTo(308, 980); g.lineTo(330, 560); g.quadraticCurveTo(350, 280, 286, 220); g.closePath(); g.fill();
  g.lineCap = "round"; g.lineWidth = 22; g.strokeStyle = "#07070a"; g.beginPath(); g.moveTo(190, 300); g.quadraticCurveTo(120, 560, 140, 820); g.stroke(); g.beginPath(); g.moveTo(320, 300); g.quadraticCurveTo(392, 560, 370, 830); g.stroke();
  for (const [x, l] of [[140, 820], [370, 830]]) for (let i = -1; i <= 1; i++) { g.lineWidth = 8; g.beginPath(); g.moveTo(x, l); g.lineTo(x + i * 14, l + 60); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,.85)"; for (const x of [238, 290]) { g.beginPath(); g.arc(x, 150 + (x - 262) * 0.12, 5, 0, TAU); g.fill(); }
  const t = ctex(c), m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2.1), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, fog: false }));
  m.geometry.translate(0, 1.05, 0); m.layers.set(1); return m;
}

// the game's picture: the room through a cheap horror game's eyes (pixels, a sick green, scan lines, a vignette),
// plus the game's own text over it (the title, then two words)
function gameScreen(rt) {
  const hudC = canvas(1024, 576), hg = hudC.getContext("2d"), hud = ctex(hudC);
  const mat = new THREE.ShaderMaterial({ toneMapped: false,
    uniforms: { tGame: { value: rt.texture }, tHud: { value: hud }, time: { value: 0 }, px: { value: new THREE.Vector2(256, 144) }, on: { value: 1 }, flick: { value: 1 }, glitch: { value: 0 }, title: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tGame, tHud; uniform float time, on, flick, glitch, title; uniform vec2 px; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 uv = vUv; float row = floor(uv.y * px.y); uv.x += glitch * (h(vec2(row, floor(time * 24.0))) - 0.5) * 0.08 * step(0.7, h(vec2(row * 0.3, floor(time * 12.0))));
        vec2 q = (floor(uv * px) + 0.5) / px; vec3 c = texture2D(tGame, q).rgb;
        c = c * 2.6 / (1.0 + c * 2.6); c = pow(c, vec3(1.0 / 2.2));                       // the game's own tone mapping, into display space
        float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, vec3(l), 0.62); c *= vec3(0.9, 1.04, 0.94); c = floor(c * 14.0 + 0.5) / 14.0;
        c *= 0.92 + 0.08 * sin(vUv.y * 576.0 * 3.14159); c += (h(q * 91.0 + time) - 0.5) * 0.045;
        vec2 d = vUv - 0.5; c *= 1.0 - 1.4 * dot(d, d); c *= flick;
        c = mix(c, vec3(0.0), title);
        vec4 hd = texture2D(tHud, vUv); c = mix(c, hd.rgb, hd.a);
        gl_FragColor = vec4(pow(max(c, 0.0), vec3(2.2)) * on * 0.9, 1.0);
      }` });
  let key = "";
  const drawHud = (s) => {   // s: { title: 0..1 (the title card), words: "BEHIND YOU." (n letters shown), wordsK }
    const k2 = JSON.stringify(s); if (k2 === key) return; key = k2; hg.clearRect(0, 0, 1024, 576);
    if (s.title > 0) { hg.globalAlpha = s.title; hg.textAlign = "center"; hg.textBaseline = "middle"; hg.font = "400 120px Creepster, serif"; hg.shadowColor = "#ff1a2a"; hg.shadowBlur = 30; hg.fillStyle = "#e8e4dc"; hg.fillText("STILL HERE", 512, 250);
      hg.shadowBlur = 0; hg.font = "700 30px 'Chakra Petch', sans-serif"; hg.fillStyle = "rgba(232,228,220,.75)"; hg.fillText(s.sub || "PRESS ANY KEY", 512, 380); hg.globalAlpha = 1; }
    else { hg.font = "400 34px Creepster, serif"; hg.textAlign = "left"; hg.textBaseline = "top"; hg.fillStyle = "rgba(230,226,215,.55)"; hg.fillText("STILL HERE", 22, 16);
      hg.font = "700 18px 'Chakra Petch', sans-serif"; hg.fillStyle = "rgba(255,60,60,.75)"; hg.fillText("● LIVE", 930, 22); }
    if (s.words) { const n = s.n ?? s.words.length, txt = s.words.slice(0, n); hg.textAlign = "center"; hg.textBaseline = "middle"; hg.font = "400 140px Creepster, serif"; hg.shadowColor = "#ff0018"; hg.shadowBlur = 40;
      hg.fillStyle = "rgba(0,0,0,.6)"; hg.fillRect(0, 110, 1024, 360); hg.fillStyle = "#ff2a32"; const [l1, l2] = [txt.slice(0, 6), txt.slice(7)]; hg.font = "400 150px Creepster, serif"; hg.fillText(l1, 512 + (s.jit || 0), 215); if (l2) hg.fillText(l2, 512 - (s.jit || 0), 375); hg.shadowBlur = 0; }
    hud.needsUpdate = true; };
  return { mat, drawHud };
}

export async function makeShots(renderer, tl) {
  const R = await createKidRoom(renderer, { wall: 0x4a5878, accent: 0x34405a, duvet: 0x5a3a4a, rug: 0x3a4a6a, curtain: 0x2a3248, rgb: 0x3de0ff, chairC: 0xc8323a, clock: "3:00",
    posters: ["space", { kind: "game", title: "STILL HERE", c1: "#1a0a10", c2: "#050205", glow: "#ff1a2a", tc: "#e8e4dc" }, "hoops", "band"], hdri: "qwantani_night_puresky_2k.hdr", env: 0.12, sunI: 1.4, hemiI: 0.06, hallI: 0.35 });
  const K = makeKit(tl, { R });
  const { P, use, wordAt, dofTo, head } = K;
  const me = K.mk(CAST.me, { res: 1.8 }), leo = K.mk(CAST.leo, { res: 1.8 });
  const D = R.desks[0], CH = R.chairs[0], sc = R.scene;
  const SCR = () => D.userData.screenPos();
  const CH0 = CH.position.clone();

  // ------------------------------------------------------------------ the game: a camera in the corner, a render target, the thing in the hallway
  const rt = new THREE.WebGLRenderTarget(512, 288, { depthBuffer: true, type: THREE.HalfFloatType });
  const gcam = new THREE.PerspectiveCamera(74, 16 / 9, 0.05, 60); gcam.layers.enable(1);
  const GCAM0 = V(-2.05, 2.32, -2.05), GLOOK0 = V(0.75, 0.75, 1.7);
  const GS = gameScreen(rt); D.userData.scr.material = GS.mat;
  const thing = makeThing(); thing.position.set(R.DX + 0.35, 0, R.Z1 + 0.55); sc.add(thing); thing.visible = false;
  let game = null;   // set by a shot: { cam: [pos, look, fov], thing, hud, flick, glitch, on }
  // the flashlight Leo holds: a real light in the room
  const torch = new THREE.SpotLight(0xfff2d0, 0, 7, 0.42, 0.5, 1.4); torch.castShadow = true; sc.add(torch, torch.target);
  // the lights flicker: an uneven stutter (0 off .. 1 on)
  const flickAt = (u) => { if (u < 0 || u > 1.6) return 1; const s = [[0, 0.06, 0.1], [0.12, 0.16, 0.25], [0.2, 0.42, 0.05], [0.5, 0.55, 0.4], [0.62, 0.78, 0.0], [0.86, 0.9, 0.3]]; for (const [a, b, v] of s) if (u >= a && u < b) return v; return 1; };
  let nightLights = { ceil: 2.2, glow: 3.2, lamp: 0, led: 0.5, sun: 1.4, hemi: 0.06, hall: 0.35 };
  const night = (o = {}) => R.setMood({ ...nightLights, ...o });
  K.onReset(() => { if (R.door) R.door.rotation.y = -1.35; if (R.hallLight) { R.hallLight.position.set(R.DX + 0.2, 2.2, R.Z1 + 2.6); R.hallLight.distance = 7; } game = null; thing.visible = false; torch.intensity = 0; CH.position.copy(CH0); CH.rotation.y = 0; night(); R.setClock("3:00"); GS.mat.uniforms.on.value = 1; GS.mat.uniforms.title.value = 0; GS.mat.uniforms.glitch.value = 0; GS.drawHud({}); });

  // ------------------------------------------------------------------ places and helpers
  const cam = (p, t, fov = 40) => { const c = use(R); aim(c, p, t, fov); return c; };
  const SIT = 0.47, seat = () => CH.position.clone().add(V(0, 0, 0.02));
  const sHead = (c, pos = seat(), sit = SIT) => pos.clone().add(V(0, sit + c.spec.bh + c.spec.headR * 0.62, 0));
  const TYPE = (lt) => ({ armA: [1.0 + Math.sin(lt * 13) * 0.05, 1.45], armB: [1.0 + Math.cos(lt * 11) * 0.05, 1.45] });
  const ME = (o = {}) => P(me, { pos: seat(), sit: SIT, tint: GLOW, ...TYPE(o.lt ?? 0), ...o });
  // looking at the screen from behind his shoulder (left), the screen (fills the frame), his face lit by it
  const OTS = (k, fov = 36) => cam(V(lerp(-0.42, -0.3, k), lerp(1.45, 1.38, k), lerp(-0.55, -0.85, k)).add(V(CH.position.x - CH0.x, 0, 0)), SCR().add(V(0.02, -0.02, 0)), fov);
  const SCREEN = (k, near = 0.92, far = 1.12, fov = 30) => cam(SCR().add(V(lerp(-0.52, -0.44, k) * far, lerp(0.14, 0.1, k), lerp(far, near, k))), SCR().add(V(0.03, -0.01, 0)), fov);
  const scrPost = () => dofTo(SCR(), 0.0004, 0.005);
  const FACE = (k, d0 = 1.0, d1 = 0.78) => { const h = sHead(me); return cam(h.clone().add(V(lerp(0.06, 0.03, k), lerp(-0.03, 0.0, k), lerp(-d0, -d1, k))), h.clone().add(V(0, -0.06, 0)), 40); };
  const setGame = (o) => { game = { cam: [GCAM0, GLOOK0, 74], hud: {}, flick: 1, glitch: 0, on: 1, ...o }; };

  // ------------------------------------------------------------------ the shots
  const SH = {
    hook(lt, s) {   // his terrified face, straight into the lens, lit by the screen
      const k = ease(clamp(lt / s.dur)); setGame({});
      FACE(k, 1.0, 0.74); hand(K.cur.camera, 0.004, lt);
      ME({ expr: "shock", look: [0, -0.05], armA: [0.95, 1.5], armB: [0.95, 1.5], lt, bounce: 0 });
      return { post: dofTo(sHead(me), 0.0014, 0.012), exposure: 0.95, capY: H * 0.76, fx: { vignette: 0.55 } };
    },
    mirror(lt, s) {   // the screen: the title card, then a room... his room. Over his shoulder, pushing in
      const k = ease(clamp(lt / s.dur)), sh = wordAt(s, "h2", /^showing/i, 0.5), ti = clamp(1 - (lt - 0.0) / 0.5);
      setGame({ hud: { title: lt < 0.35 ? 1 : 0, sub: "LOADING..." } }); GS.mat.uniforms.title.value = lt < 0.35 ? 1 : 0;
      OTS(k, lerp(38, 30, k));
      ME({ back: true, lt, tint: GLOW });
      return { post: scrPost(), capY: H * 0.76 };
    },
    same(lt, s) {   // the game looks at his desk, his posters, his bed
      const a = wordAt(s, "s1", /^desk/i, 0.15), b = wordAt(s, "s1", /^posters/i, 0.45), c = wordAt(s, "s1", /^bed/i, 0.75), k = ease(clamp(lt / s.dur));
      const beat = lt < b - 0.15 ? 0 : lt < c - 0.15 ? 1 : 2, bs = [0, b - 0.15, c - 0.15][beat], kk = ease(clamp((lt - bs) / 1.2));
      const views = [[V(-1.2, 1.9, -0.9), V(0.25, 0.9, -2.2), 60], [V(-0.4, 1.8, -0.6), V(2.4, 1.5, -0.7), 56], [V(0.6, 1.9, -0.5), V(-1.9, 0.5, 1.4), 60]];
      const [p, q, f] = views[beat]; setGame({ cam: [p.clone().add(V(0, 0, kk * 0.15)), q, f - kk * 6], glitch: lt - bs < 0.12 ? 1 : 0 });
      SCREEN(k, 0.95, 1.08, 30); ME({ back: true, lt });
      return { post: scrPost(), capY: H * 0.78 };
    },
    chair(lt, s) {   // he rolls his chair back and turns it; on the screen, so does the chair in the game
      const mv = wordAt(s, "s2", /^moved/i, 0.2), gm = wordAt(s, "s2", /^the$/i, 0.5), roll = sm(mv - 0.1, mv + 0.7, lt);
      CH.position.copy(CH0).add(V(0.12 * roll, 0, 0.32 * roll)); CH.rotation.y = -0.35 * roll; const groll = sm(gm + 0.15, gm + 0.95, lt);
      setGame({ chair: [CH0.clone().add(V(0.12 * groll, 0, 0.32 * groll)), -0.35 * groll] });
      if (lt < gm) { const k = ease(clamp(lt / gm)); cam(V(lerp(1.55, 1.45, k), lerp(1.3, 1.25, k), lerp(-1.95, -1.85, k)), V(0.3, 0.85, -0.95), 46);
        ME({ expr: "surprised", look: [0.2, -0.1], lt, armA: [0.4, 0.6], armB: [0.4, 0.6], tint: GLOW });
        return { post: dofTo(sHead(me), 0.001, 0.01), capY: H * 0.76 }; }
      const k = ease(clamp((lt - gm) / (s.dur - gm))); SCREEN(k, 0.9, 1.02, 30); ME({ back: true, lt, armA: [0.4, 0.6], armB: [0.4, 0.6] });
      return { post: scrPost(), capY: H * 0.78 };
    },
    flicker(lt, s) {   // the ceiling light stutters; he looks up. Then the game's light does the same
      const f0 = wordAt(s, "s3", /^flickered/i, 0.25) - 0.25, g0 = wordAt(s, "s3", /^so$/i, 0.55), fk = flickAt(lt - f0), fk2 = flickAt(lt - g0 - 0.15);
      night({ ceil: nightLights.ceil * fk, glow: nightLights.glow * (0.7 + 0.3 * fk) });
      CH.position.copy(CH0).add(V(0.12, 0, 0.32)); CH.rotation.y = -0.35;
      if (lt < g0) { const k = ease(clamp(lt / g0)); cam(V(lerp(1.25, 1.15, k), lerp(0.75, 0.7, k), lerp(-1.95, -1.9, k)), V(lerp(0.15, 0.1, k), lerp(1.55, 1.7, k), lerp(-0.55, -0.45, k)), 54); setGame({});
        ME({ expr: "worried", look: [0.25, 0.6], lt, armA: [0.4, 0.6], armB: [0.4, 0.6], tint: fk > 0.5 ? GLOW : "#4a5680" });
        return { post: dofTo(sHead(me), 0.0007, 0.007), capY: H * 0.24, exposure: 0.9 + 0.1 * fk }; }
      night({ ceil: nightLights.ceil * fk2 }); setGame({ flick: 0.25 + 0.75 * fk2 });
      const k = ease(clamp((lt - g0) / (s.dur - g0))); SCREEN(k, 0.95, 1.05, 30); ME({ back: true, lt, armA: [0.4, 0.6], armB: [0.4, 0.6], tint: fk2 > 0.5 ? GLOW : "#4a5680" });
      return { post: scrPost(), capY: H * 0.78 };
    },
    hall(lt, s) {   // in the game's hallway: something tall. We push in, slowly, into the screen
      const tall = wordAt(s, "s4", /^something/i, 0.35), k = ease(clamp(lt / (s.dur + 1.5)));
      CH.position.copy(CH0).add(V(0.12, 0, 0.32)); CH.rotation.y = -0.35;
      thing.visible = lt > tall - 0.1; night({ hall: 0.35 + 3.2 * sm(tall - 0.6, tall + 0.2, lt) }); setGame({ cam: [GCAM0, GLOOK0.clone().add(V(0.25 * sm(tall, tall + 2, lt), 0.1 * sm(tall, tall + 2, lt), 0)), lerp(74, 62, sm(tall, tall + 2.5, lt))], glitch: Math.abs(lt - tall) < 0.1 ? 1 : 0 });
      cam(SCR().add(V(lerp(-0.25, -0.02, k), lerp(0.1, 0.01, k), lerp(1.55, 0.78, k))), SCR(), lerp(40, 30, k));
      ME({ back: true, lt, armA: [0.4, 0.6], armB: [0.4, 0.6] });
      return { post: dofTo(SCR(), 0.0005, 0.006), capY: H * 0.78, fx: { vignette: 0.6 } };
    },
    turn(lt, s) {   // he turns, slowly, to the real doorway: nothing. Just the dark
      const n = wordAt(s, "s5", /^nothing/i, 0.5), k = ease(clamp(lt / s.dur)), tk = sm(0.0, 1.1, lt);
      CH.position.copy(CH0).add(V(0.12, 0, 0.32)); CH.rotation.y = lerp(-0.35, -0.1, tk); setGame({ thing: true }); thing.visible = true;
      const door = V(R.DX, 1.1, R.Z1 + 0.6);
      if (lt < n - 0.15) { const h = sHead(me); cam(h.clone().add(V(lerp(0.3, 0.42, k), lerp(-0.02, 0.02, k), lerp(-0.95, -0.82, k))), h.clone().add(V(0.05, -0.05, 0)), 40);
        ME({ expr: "surprised", look: [lerp(0, 0.85, tk), lerp(0, 0.05, tk)], lt, armA: [0.4, 0.6], armB: [0.5, 1.0], tint: GLOW });
        return { post: dofTo(sHead(me), 0.0012, 0.012), capY: H * 0.76 }; }
      const k2 = ease(clamp((lt - n + 0.15) / (s.dur - n + 0.15))); thing.visible = false;
      cam(V(R.DX - 0.05, lerp(1.4, 1.32, k2), lerp(0.2, 1.0, k2)), V(R.DX + 0.05, 1.05, R.Z1 + 3.5), lerp(44, 36, k2));
      return { post: dofTo(door, 0.0006, 0.006), capY: H * 0.76, exposure: 0.95, fx: { vignette: 0.65 } };
    },
    gone(lt, s) {   // he looks back at the screen: the game's hallway is empty
      const g = wordAt(s, "s6", /^gone/i, 0.6), k = ease(clamp(lt / s.dur)); CH.position.copy(CH0).add(V(0.12, 0, 0.32)); CH.rotation.y = lerp(0.6, -0.2, sm(0, 0.35, lt));
      setGame({ cam: [GCAM0, GLOOK0.clone().add(V(0.25, 0.1, 0)), 62], glitch: lt < 0.12 ? 1 : 0 });
      if (lt < g - 0.25) { SCREEN(k, 0.9, 1.0, 30); ME({ back: true, lt, armA: [0.4, 0.6], armB: [0.4, 0.6] }); return { post: scrPost(), capY: H * 0.78 }; }
      const k2 = ease(clamp((lt - g + 0.25) / (s.dur - g + 0.25))); FACE(k2, 0.95, 0.8);
      ME({ expr: "shock", look: [0, -0.05], lt, armA: [0.5, 1.2], armB: [0.5, 1.2], tint: GLOW });
      return { post: dofTo(sHead(me), 0.0014, 0.012), capY: H * 0.76 };
    },
    behind(lt, s) {   // the game types: BEHIND YOU. We push into the screen as the letters come
      const tw = wordAt(s, "s7", /^two/i, 0.5) + 0.45, word = "BEHIND YOU.", n = Math.max(0, Math.min(word.length, Math.floor((lt - tw) / 0.11)));
      CH.position.copy(CH0).add(V(0.12, 0, 0.32)); CH.rotation.y = -0.2;
      setGame({ cam: [GCAM0, GLOOK0.clone().add(V(0.25, 0.1, 0)), 62], hud: n > 0 ? { words: word, n } : {}, glitch: lt > tw && lt < tw + 0.08 ? 1 : 0 });
      const k = ease(clamp(lt / (s.dur + 1.2))); cam(SCR().add(V(lerp(-0.3, -0.06, k), lerp(0.1, 0.02, k), lerp(1.25, 0.98, k))), SCR(), lerp(34, 30, k));
      ME({ back: true, lt, armA: [0.4, 0.6], armB: [0.4, 0.6] });
      return { post: scrPost(), capY: H * 0.24, fx: { vignette: 0.6 } };
    },
    lights(lt, s) {   // the letters finish. Silence. A slow push to his face; a floorboard creaks; he turns... black. Two seconds. Lights on: Leo
      const L8 = s.L("s8"), on = L8 - 0.8, off = on - 2.05, scr = 1.35;
      const tw = wordAt(s, "s7", /^two/i, 0.5) + 0.45, word = "BEHIND YOU.", n = Math.max(0, Math.min(word.length, Math.floor((lt - tw) / 0.11)));
      CH.position.copy(CH0).add(V(0.12, 0, 0.32));
      if (lt < scr) { CH.rotation.y = -0.2; setGame({ cam: [GCAM0, GLOOK0.clone().add(V(0.25, 0.1, 0)), 62], hud: { words: word, n, jit: n >= word.length ? Math.round(Math.sin(lt * 40) * 2) : 0 } });
        const k = ease(clamp((lt + 1.4) / 3.0)); cam(SCR().add(V(lerp(-0.3, -0.06, k), lerp(0.1, 0.02, k), lerp(1.25, 0.98, k))), SCR(), lerp(34, 30, k)); ME({ back: true, lt, armA: [0.4, 0.6], armB: [0.4, 0.6] });
        return { post: scrPost(), capY: H * 0.24, fx: { vignette: 0.65 } }; }
      if (lt < off) { const k = ease(clamp((lt - scr) / (off - scr))), tk = sm(off - 0.75, off - 0.08, lt); CH.rotation.y = lerp(-0.2, 0.5, tk); setGame({ hud: { words: word, jit: Math.round(Math.sin(lt * 40) * 2) } });
        FACE(k, 1.05, 0.6); ME({ expr: "shock", look: [lerp(0, 1, tk), lerp(0, -0.05, tk)], lt, armA: [0.5, 1.2], armB: [0.5, 1.2], tint: "#ff8a8a" });
        return { post: dofTo(sHead(me), 0.0016, 0.013), capY: H * 0.24, fx: { vignette: 0.75 } }; }
      if (lt < on) { night({ ceil: 0, glow: 0, led: 0, ledOff: true, rgbOff: true, hall: 0, sun: 0.05, hemi: 0 }); setGame({ on: 0 }); cam(V(0, 1.4, 0), V(0, 1.4, -1), 40);
        return { fx: { black: 1, grain: 0 }, capY: H * 0.76 }; }
      // lights on
      R.setMood({ ceil: 14, glow: 2, led: 1.2, sun: 1.0, hemi: 0.35, hall: 0.8, env: 0.35 }); setGame({ hud: {} });
      const k = ease(clamp((lt - on) / (s.dur - on))), pop = clamp((lt - on) / 0.12); CH.rotation.y = 2.6;
      const lp = V(0.55, 0, -0.15);
      cam(V(lerp(-1.3, -1.15, k), lerp(1.25, 1.2, k), lerp(-1.75, -1.6, k)), V(0.45, 1.05, -0.5), 48);
      P(me, { pos: seat(), sit: SIT, expr: "shock", look: [0.5, 0.15], bounce: lt - on < 0.3 ? 0.06 : 0, armA: [2.6, 0.6], armB: [2.6, 0.6], tint: WARM });
      P(leo, { pos: lp, expr: "laugh", look: [-0.4, -0.1], props: { B: "flashlight" }, torch: 1, armB: [1.9, 1.7], armA: [0.5, 0.5], bounce: Math.abs(Math.sin(lt * 9)) * 0.02, tint: WARM });
      torch.intensity = 18; torch.position.copy(lp).add(V(0.12, 1.0, 0.1)); torch.target.position.copy(lp).add(V(-0.2, 1.75, -0.3));
      return { post: dofTo(V(0.45, 1.2, -0.5), 0.0007, 0.007), capY: H * 0.76, fx: { flash: clamp(1 - (lt - on) / 0.25) * 0.5, vignette: 0.3 } };
    },
    leo(lt, s) {   // Leo, doubled over laughing, the flashlight still under his chin
      const k = ease(clamp(lt / s.dur)), lp = V(0.55, 0, -0.15); R.setMood({ ceil: 14, glow: 2, led: 1.2, sun: 1.0, hemi: 0.35, hall: 0.8, env: 0.35 }); setGame({});
      CH.position.copy(CH0).add(V(0.12, 0, 0.32)); CH.rotation.y = 2.6;
      const h = lp.clone().add(V(0, leo.spec.h - leo.spec.headR * 0.9, 0));
      cam(h.clone().add(V(lerp(-0.85, -0.7, k), lerp(-0.12, -0.08, k), lerp(-0.95, -0.8, k))), h.clone().add(V(0, -0.12, 0)), 40);
      P(leo, { pos: lp, expr: "laugh", look: [-0.45, -0.1], props: { B: "flashlight" }, torch: 1, armB: [lerp(1.9, 1.3, sm(1, 2, lt)), 1.7], armA: [1.4, 0.4], tilt: Math.sin(lt * 7) * 0.05, bounce: Math.abs(Math.sin(lt * 8)) * 0.025, tint: WARM });
      P(me, { pos: seat(), sit: SIT, expr: "angry", look: [0.6, 0.2], armA: [0.4, 0.6], armB: [0.4, 0.6], tint: WARM });
      torch.intensity = 12; torch.position.copy(lp).add(V(0.12, 1.0, 0.1)); torch.target.position.copy(lp).add(V(-0.3, 1.0, -0.8));
      return { post: dofTo(h, 0.0012, 0.011), capY: H * 0.76 };
    },
    bro(lt, s) {   // "Bro, it's literally just a game."
      const k = ease(clamp(lt / s.dur)), lp = V(0.55, 0, -0.15); R.setMood({ ceil: 14, glow: 2, led: 1.2, sun: 1.0, hemi: 0.35, hall: 0.8, env: 0.35 }); setGame({});
      CH.position.copy(CH0).add(V(0.12, 0, 0.32)); CH.rotation.y = 2.6;
      cam(V(lerp(-1.3, -1.15, k), lerp(1.2, 1.18, k), lerp(0.4, 0.28, k)), V(0.36, 1.12, -0.45), 52);
      const b = wordAt(s, "s10", /^it's/i, 0.4);
      P(leo, { pos: lp, expr: lt < b ? "laugh" : "smile", look: [-0.5, -0.1], talk: lt > b ? 0.8 : 0.3, props: { B: "flashlight" }, armB: [0.6, 1.2], armA: lt > b ? [1.6 + Math.sin(lt * 6) * 0.1, 0.8] : [0.4, 0.4], tint: WARM });
      P(me, { pos: seat(), sit: SIT, expr: "bored", look: [0.55, 0.15], armA: [0.4, 0.6], armB: [0.4, 0.6], tint: WARM });
      return { post: dofTo(V(0.4, 1.3, -0.3), 0.0009, 0.009), capY: H * 0.76 };
    },
    never(lt, s) {   // every light on, a pillow hugged tight, Leo playing in his chair. On the screen, for a second, the hallway isn't empty
      const k = ease(clamp(lt / s.dur)); R.setMood({ ceil: 16, glow: 2.4, led: 1.4, lamp: 6, sun: 1.0, hemi: 0.4, hall: 1.0, env: 0.4 });
      CH.position.copy(CH0); CH.rotation.y = 0;
      const pk = s.dur - 1.25, peek = lt > pk; thing.visible = peek; setGame({ cam: [GCAM0, GLOOK0.clone().add(V(0.25, 0.1, 0)), 62], glitch: peek && lt < pk + 0.1 ? 1 : 0 });
      P(leo, { pos: seat(), sit: SIT, back: true, expr: "happy", ...TYPE(lt), tint: WARM });
      if (peek) { const k2 = ease(clamp((lt - pk) / 1.25)); SCREEN(k2, 0.9, 1.0, 30);
        return { post: scrPost(), capY: H * 0.24, exposure: 0.95, fx: { vignette: 0.6 } }; }
      cam(V(lerp(-2.15, -2.05, k), lerp(1.3, 1.25, k), lerp(2.25, 2.1, k)), V(-0.6, 0.95, -1.2), 48);
      P(me, { pos: V(-1.7, 0, 0.3), sit: 0.55, expr: "surprised", look: [0.35, -0.05], props: { A: "pillow" }, armA: [1.3, 1.6], armB: [1.3, 1.6], tint: WARM });
      return { post: dofTo(V(-1.7, 1.0, 0.3), 0.0006, 0.007), capY: H * 0.24 };
    },
  };

  // after the poses: render the game's picture from its corner camera (everyone turned to face it), then turn back
  const update = (cur, t, o) => {
    const u = GS.mat.uniforms; u.time.value = t;
    if (!game) { u.on.value = 0; return; }
    u.on.value = game.on; u.flick.value = game.flick; u.glitch.value = game.glitch; GS.drawHud(game.hud || {});
    if (!game.on) return;
    const [p, q, f] = game.cam; gcam.position.copy(p); gcam.lookAt(q); gcam.fov = f; gcam.updateProjectionMatrix();
    const vis = K.all.filter((c) => c.group.visible); vis.forEach((c) => c.face(gcam, R.sunDir));
    const sv = D.userData.scr.visible; D.userData.scr.visible = false;
    let saved = null; if (game.chair) { saved = [CH.position.clone(), CH.rotation.y]; const d = game.chair[0].clone().sub(CH.position); CH.position.copy(game.chair[0]); CH.rotation.y = game.chair[1]; me.group.position.add(d); saved.push(d); }
    const bg = sc.backgroundIntensity; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, gcam); renderer.setRenderTarget(null); sc.backgroundIntensity = bg;
    if (saved) { CH.position.copy(saved[0]); CH.rotation.y = saved[1]; me.group.position.sub(saved[2]); }
    D.userData.scr.visible = sv; vis.forEach((c) => c.face(cur.camera, R.sunDir));
  };
  return K.makeRoute(SH, { CAPY: {}, update, cta: {
    at: (a, b, wt) => ({ freeText: "THINK YOU CAN HANDLE IT?", chips: [["PLAY ON PULSEBOX", "#ff2a4a"]], tFree: a.t + 0.05, genres: [wt(b, /^play/i)], t18: wt(b, /^free/i), tPc: b.t + b.edur - 0.5 }),
    fx: (lt) => { const blk = lt < 0.35 ? 1 : lt < 0.45 ? 0.2 : lt < 0.55 ? 0.9 : lt < 0.62 ? 0.1 : lt < 0.7 ? 0.6 : Math.max(0, 1 - (lt - 0.7) / 0.4) * 0.3; return { black: blk }; } } });
}
