// Check In: every shot. Lights Out Motel: you're the night clerk; check every guest (real people blink, have five fingers,
// cast a shadow under the lamp) and pull the shutter on anything else. Hook: a hand slides an ID under the glass and drums
// its fingers... six of them; then its face hits the glass. On night ten the game pauses itself and Jay's doorbell rings:
// a man at the end of the driveway on the doorbell camera (then at the lens), at the peephole (no blinking, no shadow), the
// mail slot (six fingers), the upstairs lights going out one at a time (him under the last one), the closet (his face lit
// by Jay's phone)... and a stare at you that ends in a sideways blink. In the morning the game says he checked in.
import * as THREE from "three";
import { createBooth, createHome } from "../../sets/checkin.js";
import { createBedroom } from "../../sets/bedroom.js";
import { createCta } from "../../sets/cta.js";
import { pose } from "../../jay.js";
import { makeGuest, makeHand } from "../../guest.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; cam.rotation.z += Math.sin(t * 1.1) * amt * 0.5; }
function shake(cam, amt, t) { if (!amt) return; cam.position.x += Math.sin(t * 71) * amt; cam.position.y += Math.cos(t * 53) * amt; cam.rotation.z += Math.sin(t * 37) * amt * 0.6; }
const decay = (x, k = 6) => (x < 0 ? 0 : Math.exp(-x * k));
const blip = (lt, a, b) => lt >= a && lt < b;
function between(mesh, a, b) { const d = b.clone().sub(a); mesh.position.copy(a).addScaledVector(d, 0.5); mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); mesh.scale.set(1, d.length(), 1); }
function shadows(g, on) { g.root.traverse((o) => { if (o.isMesh) o.castShadow = on; }); }

export function makeShots(renderer, tl) {
  const B = createBooth(), Hm = createHome(), bed = createBedroom({ headset: true, lamp: true }), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  bed.phone.visible = false;

  // ---- the Guest (one at the motel, one at the house) and his hands for close-ups
  const gB = makeGuest(); B.scene.add(gB.root); const gH = makeGuest(); Hm.scene.add(gH.root);
  const bHand = makeHand({ side: -1 }); B.scene.add(bHand.root);
  const sHand = makeHand({ side: -1 }); Hm.scene.add(sHand.root);
  const sleeveM = gB.coatM, sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.05, 1, 16), sleeveM); B.scene.add(sleeve); const sleeveUp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 1, 16), sleeveM); sleeveUp.visible = false; B.scene.add(sleeveUp);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.9, 20), new THREE.MeshStandardMaterial({ color: 0x2a3028, roughness: 0.6, metalness: 0.3 })); can.position.set(0.95, 0.45, -1.7); can.castShadow = can.receiveShadow = true; B.scene.add(can);
  const sleeve2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 16), gH.coatM); Hm.scene.add(sleeve2);
  // put the Guest so that his face lands on `face`, facing `yaw`
  function guestAt(g, face, { yaw = 0, anchor = "face", ...p } = {}) { g.root.position.set(0, 0, 0); g.root.rotation.set(0, yaw, 0); g.pose(p); g.root.updateMatrixWorld(true); const f = anchor === "eye" ? g.eyePos(1) : g.facePos(); g.root.position.add(face.clone().sub(f)); g.root.updateMatrixWorld(true); if (p.gaze) g.eyes.forEach((e) => e.g.lookAt(p.gaze)); }
  function hide(g, v = false) { g.root.visible = v; }

  // ---- render targets: the game on Jay's monitor, and the lens (doorbell camera / peephole)
  const gameRT = new THREE.WebGLRenderTarget(800, 500, { samples: 4 }); gameRT.texture.colorSpace = THREE.SRGBColorSpace;
  const gameCam = new THREE.PerspectiveCamera(48, 800 / 500, 0.02, 200);
  const pausedC = document.createElement("canvas"); pausedC.width = 512; pausedC.height = 256; { const g = pausedC.getContext("2d"); g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, 512, 256); g.textAlign = "center"; g.fillStyle = "#f4efe6"; g.font = "700 74px 'Chakra Petch', sans-serif"; g.fillText("PAUSED", 256, 120); g.font = "700 26px 'Chakra Petch', sans-serif"; g.fillStyle = "#ff3d4a"; g.fillText("A GUEST IS ON HIS WAY", 256, 180); }
  const pausedT = new THREE.CanvasTexture(pausedC); pausedT.colorSpace = THREE.SRGBColorSpace;
  const paused = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshBasicMaterial({ map: pausedT, transparent: true, depthTest: false, toneMapped: false })); paused.position.set(0, 0, -0.2); paused.renderOrder = 10; paused.visible = false; gameCam.add(paused); B.scene.add(gameCam);
  function renderTo(rt, scene, cam) { const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(old); paused.visible = false; }
  const lensRT = new THREE.WebGLRenderTarget(720, 1280, { type: THREE.HalfFloatType, samples: 4 });
  const lensM = new THREE.ShaderMaterial({
    uniforms: { tex: { value: lensRT.texture }, k: { value: 0.4 }, ir: { value: 0 }, circle: { value: 0 }, t: { value: 0 }, grain: { value: 0.05 }, gain: { value: 1 }, block: { value: 0 }, tear: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `uniform sampler2D tex; uniform float k, ir, circle, t, grain, gain, block, tear; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv0 = vUv; if (block > 0.) uv0 = (floor(uv0 * vec2(180., 320.) * (1. - block * 0.6)) + .5) / (vec2(180., 320.) * (1. - block * 0.6));
        float row = floor(uv0.y * 48.); uv0.x += tear * (h(vec2(row, floor(t * 20.))) - .5) * .08 * step(.7, h(vec2(row * 3.1, floor(t * 20.))));
        vec2 p = uv0 * 2. - 1.; p.x *= .5625; float r2 = dot(p, p);
        vec2 q = p * (1. + k * r2) / (1. + k * .35); q.x /= .5625; vec2 uv = q * .5 + .5;
        vec3 c = texture2D(tex, uv).rgb * gain;
        if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) c = vec3(0.);
        if (ir > .5) { float l = dot(c, vec3(.3, .59, .11)); l = pow(max(l, 0.), .85); c = vec3(l * .93, l, l * .97); }
        c += (h(vUv * vec2(720., 1280.) + fract(t * 7.13) * 91.) - .5) * grain * (.6 + dot(c, vec3(.33)));
        if (circle > 0.) { float d = length(p); c *= smoothstep(circle, circle - .06, d); c *= 1. - .55 * smoothstep(circle * .5, circle, d); }
        vec2 vp = vUv - .5; c *= 1. - .9 * dot(vp, vp);
        gl_FragColor = vec4(max(c, 0.), 1.);
      }`,
    depthTest: false, depthWrite: false,
  });
  const lens = { scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bloom: { strength: 0.25, radius: 0.3, threshold: 0.92 } };
  { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lensM); q.frustumCulled = false; lens.scene.add(q); }
  function viaLens(scene, cam, t, u) { Object.entries({ k: 0.4, ir: 0, circle: 0, grain: 0.05, gain: 1, block: 0, tear: 0, ...u }).forEach(([n, v]) => (lensM.uniforms[n].value = v)); lensM.uniforms.t.value = t; renderTo(lensRT, scene, cam); return lens; }
  const irLight = new THREE.PointLight(0xffffff, 0, 14, 1.4); Hm.scene.add(irLight);
  const streetSpot = new THREE.SpotLight(0xffb060, 0, 14, 0.35, 0.6, 1.2); streetSpot.position.set(0.4, 4.2, -5.5); streetSpot.target.position.set(-0.5, 1.4, -9.5); Hm.scene.add(streetSpot, streetSpot.target);   // the doorbell camera's infrared lamp

  // ---- the game HUD (Lights Out Motel)
  function gameHud(rules, { night = "NIGHT 10", clock = "03:07 AM" } = {}) {
    return (g) => {
      g.textBaseline = "alphabetic"; g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 10;
      g.font = "400 76px Creepster, sans-serif"; g.fillStyle = "#e8323e"; g.fillText(night, 60, 170);
      g.font = "700 40px 'Chakra Petch', sans-serif"; g.fillStyle = "#e9e2d4"; g.fillText(clock, 64, 222);
      g.shadowBlur = 0; const x = 600, y = 120; g.fillStyle = "rgba(10,8,8,.72)"; g.fillRect(x, y, 420, 64 + rules.length * 58); g.strokeStyle = "rgba(232,50,62,.7)"; g.lineWidth = 3; g.strokeRect(x, y, 420, 64 + rules.length * 58);
      g.font = "700 30px 'Chakra Petch', sans-serif"; g.fillStyle = "#b8ad98"; g.fillText("THE RULES", x + 24, y + 44);
      rules.forEach((r, i) => { const yy = y + 100 + i * 58; g.font = "700 32px 'Chakra Petch', sans-serif"; g.fillStyle = r.bad ? "#ff3b47" : r.ok ? "#8ef0a0" : "#e9e2d4"; g.fillText((r.bad ? "✗ " : r.ok ? "✓ " : "· ") + r.text, x + 24, yy); });
    };
  }
  const RULES = (b = []) => [{ text: "THEY BLINK", bad: b[0] }, { text: "FIVE FINGERS", bad: b[1] }, { text: "A SHADOW", bad: b[2] }];

  // ================================================================= the hook: count his fingers... six. Then his face.
  const T_TAP = [1.06, 1.28, 1.5, 1.72, 1.94, 2.2], T_SLAM = 2.46, ORDER = [4, 3, 2, 1, 0, 5];
  const BFACE = V(0.0, 1.36, -0.035);
  function hookFrame(tt, t) {
    const slam = tt >= T_SLAM, ks = clamp((tt - T_SLAM) / 0.07); sleeve.visible = true; bHand.root.visible = true;
    // the hand slides in under the glass with the ID, comes to rest, and drums
    const slide = ease(clamp(tt / 0.85)), wz = lerp(-0.3, 0.06, slide);
    bHand.root.position.set(-0.01, 1.019, wz); bHand.root.rotation.set(0.02, Math.sin(tt * 1.3) * 0.02, 0);
    const lift = [0, 0, 0, 0, 0, 0], curl = [0.3, 0.26, 0.3, 0.34, 0.38, 0.08];
    ORDER.forEach((d, n) => { const k = tt - T_TAP[n]; if (k > -0.14 && k < 0) lift[d] = (1 - Math.abs(k + 0.07) / 0.07) * 0.0 + Math.sin(((k + 0.14) / 0.14) * Math.PI * 0.5) * 0.55; else if (k >= 0 && k < 0.05) lift[d] = 0.55 * (1 - k / 0.05); });
    if (slam) for (let i = 0; i < 6; i++) { curl[i] = 0.3 + ks * 0.5; lift[i] = 0; }   // the hand clenches
    bHand.pose({ curl, lift });
    B.idCard.position.set(-0.01, 1.002, wz + 0.2); B.idCard.rotation.y = 0.05;
    between(sleeve, V(-0.01, 1.03, wz - 0.03), V(-0.03, 1.04, -0.26)); sleeveUp.visible = true; between(sleeveUp, V(-0.03, 1.04, -0.26), V(-0.06, 0.62, -0.42));
    // him: bent down behind the glass in the dark... then his face hits it
    hide(gB, true); gB.arms[1].sh.visible = false; gB.arms[0].sh.visible = false; shadows(gB, true);
    const face = slam ? BFACE.clone().add(V(0, 0.01 * (1 - ks), -0.3 * (1 - ks))) : V(0.03, 1.62 + Math.sin(tt * 1.2) * 0.01, -0.42);
    guestAt(gB, face, { t, stoop: 0.55, nod: slam ? 0.12 : 0.5, level: slam, tilt: slam ? -0.12 : 0.2, jaw: slam ? clamp((tt - T_SLAM - 0.05) / 0.25) * 0.75 : 0, twitch: slam ? 0.6 : 0, armL: { raise: 0.3 } });
    const fl = slam ? Math.max(decay(tt - T_SLAM, 5), 0.8 * decay(tt - T_SLAM - 0.32, 7)) : 0;
    B.update(t, { flash: fl, lampOn: slam ? (Math.sin(tt * 60) > -0.3 ? 1 : 0.15) : 1, breath: slam ? { x: 0, y: 1.32, a: 0.18 * clamp((tt - T_SLAM) / 0.2) } : null });
    const k = ease(clamp(tt / 2.4)); aim(B.camera, V(lerp(0.03, 0.01, k), lerp(1.64, 1.6, k), lerp(0.86, 0.76, k)), V(0, lerp(1.08, 1.12, k), 0.04), 52);
    if (slam) { B.camera.position.y += 0.02 * ks; B.camera.position.z += 0.04 * ks; B.camera.lookAt(0, 1.2, 0); shake(B.camera, 0.012 * decay(tt - T_SLAM, 3), t); } else hand(B.camera, 0.0015, t);
    // the count: a number over each finger as it comes down
    B.camera.updateMatrixWorld(true); const slams = [];
    ORDER.forEach((d, n) => { if (tt < T_TAP[n]) return; slams.push({ text: String(n + 1), t: T_TAP[n], until: T_SLAM - 0.01, color: n === 5 ? "#ff2b3a" : "#ffffff", x: 205 + n * 134, y: n === 5 ? 1010 : 1020, px: n === 5 ? 210 : 128 }); });
    return { set: B, fx: { vignette: 0.8, chroma: slam && tt < T_SLAM + 0.18 ? 0.35 : 0 }, state: { slams } };
  }

  // the game camera for the monitor / in-game shots: the booth from the clerk's chair
  function boothGame(t, { guest = "window", lt = 0, shut = 0, dent = 0 } = {}) {
    hide(gB, true); gB.arms[1].sh.visible = true; gB.arms[0].sh.visible = true; sleeve.visible = false; bHand.root.visible = false; shadows(gB, true);
    B.cold.position.set(1.05, 4.3, -2.3); B.cold.target.position.set(0, 0.8, -0.4); sleeveUp.visible = false;
    if (guest === "window") guestAt(gB, V(0.05, 1.82, -0.3), { t, stoop: 0.22, level: true, nod: 0.08, tilt: 0.12 * Math.sin(t * 0.4) });
    B.update(t, { shut, dent }); B.idCard.position.set(0.1, 1.002, 0.12);
  }

  const S = {
    "hook"(lt, s, t) { sleeve.visible = true; bHand.root.visible = true; return hookFrame(t, t); },
    "game"(lt, s, t) {   // ...the slam, black; then: Jay at his PC, playing Lights Out Motel
      if (lt < s.lead) { if (t < T_SLAM + 0.62) return hookFrame(t, t); return { set: B, fx: { black: 1 } }; }
      boothGame(t); gameCam.position.set(0.03, 1.5, 0.95); gameCam.lookAt(0.03, 1.55, -0.3); paused.visible = false; renderTo(gameRT, B.scene, gameCam);
      const L = lt - s.lead, d = s.dur - s.lead, k = ease(clamp(L / d)), hum = wordT("n01", /^human/i) - s.t0;
      bed.jay.root.position.set(0, 0, -0.45); bed.jay.root.rotation.set(0, Math.PI, 0); pose(bed.jay, "sit", t, { lean: 0.3 + 0.2 * k, pitch: 0.05 }); bed.update(t, { screenTex: gameRT.texture, lampOn: 0.25, led: 1, room: 0.45 });
      const cam = bed.camera; aim(cam, V(lerp(0.75, 0.42, k), lerp(1.55, 1.42, k), lerp(0.1, -0.6, k)), V(0, 1.18, -1.75), 46); hand(cam, 0.002, t);
      const ti = wordT("n01", /^lights/i);
      return { set: bed, fx: { vignette: 0.75 }, state: { slams: [{ text: "LIGHTS OUT MOTEL", t: ti, until: hum + s.t0, color: "#e8323e", y: 420, px: 118, font: "Creepster" }] } };
    },
    "rules"(lt, s, t) {   // in the game: real people blink (he doesn't), have five fingers (six), cast a shadow (none)
      const f = wordT("n02", /^five/i) - s.t0 - 0.1, u = wordT("n02", /^under/i) - s.t0 - 0.1, cam = B.camera;
      if (lt < f) {   // his eyes through the glass, in the torch; staring, not blinking
        boothGame(t); const k = ease(clamp(lt / f)), F = gB.facePos();
        aim(cam, V(lerp(0.12, 0.05, k), F.y + 0.02, lerp(0.75, 0.45, k)), F.clone().add(V(0, 0.015, 0)), lerp(30, 20, k)); hand(cam, 0.001, t);
        return { set: B, fx: { vignette: 0.8 }, state: { draw: gameHud(RULES([lt > 0.9])) } };
      }
      if (lt < u) {   // his hand on the counter: six
        boothGame(t); bHand.root.visible = true; sleeve.visible = true; bHand.root.position.set(-0.01, 1.019, 0.05); bHand.root.rotation.set(0.02, 0.08, 0); bHand.pose({ curl: [0.3, 0.26, 0.3, 0.34, 0.38, 0.08], lift: [0.05, 0, 0.08, 0, 0.1, 0.2].map((v, i) => v * (0.5 + 0.5 * Math.sin(t * 3 + i))) });
        between(sleeve, V(-0.01, 1.03, 0.02), V(-0.03, 1.04, -0.26)); sleeveUp.visible = true; between(sleeveUp, V(-0.03, 1.04, -0.26), V(-0.06, 0.62, -0.42)); gB.arms[1].sh.visible = false;
        const k = ease(clamp((lt - f) / (u - f))); aim(cam, V(0.02, lerp(1.42, 1.34, k), lerp(0.55, 0.45, k)), V(-0.01, 1.03, 0.12), 40);
        return { set: B, fx: { vignette: 0.8 }, state: { draw: gameHud(RULES([true, lt > f + 0.6])), slams: [{ text: "6", t: s.t0 + f + 0.55, color: "#ff2b3a", y: 600, px: 200 }] } };
      }
      // outside under the cold lamp: the post has a shadow; he doesn't
      hide(gB, true); gB.arms[1].sh.visible = true; sleeve.visible = false; bHand.root.visible = false; shadows(gB, false);
      gB.root.position.set(0.15, 0, -1.9); gB.root.rotation.set(0, 0.05, 0); gB.pose({ t, stoop: 0.08, tilt: 0.1, level: true }); B.cold.position.set(0.6, 4.3, -1.2); B.cold.target.position.set(0.2, 0.3, -1.9); B.update(t, {});
      const k = ease(clamp((lt - u) / (s.dur - u))); aim(cam, V(0.0, 1.32, lerp(0.62, 0.5, k)), V(0.25, lerp(1.45, 1.3, k), -1.9), 62); hand(cam, 0.0015, t);
      return { set: B, fx: { vignette: 0.8 }, state: { draw: gameHud(RULES([true, true, lt > u + 1.4])) } };
    },
    "shutter"(lt, s, t) {   // pull the shutter... BANG. (Would you have let him in?)
      const sh = wordT("n03", /^shutter/i) - s.t0 - 0.05, bang = s.E("n03") + 0.55, bang2 = bang + 0.42;
      const shut = clamp((lt - sh) / 0.14), dent = Math.max(decay(lt - bang, 4), 0.8 * decay(lt - bang2, 4)) * (lt > bang ? 1 : 0) + (lt > bang2 + 0.6 ? 0.25 : 0);
      boothGame(t, { shut, dent }); shadows(gB, true); if (lt > sh + 0.2) hide(gB, false);
      B.update(t, { shut, dent, lampOn: lt > bang && lt < bang + 1.2 ? (Math.sin(lt * 47) > 0 ? 1 : 0.2) : 1 });
      const cam = B.camera; aim(cam, V(0.25, 1.62, 1.05), V(0, 1.6, 0), 52); hand(cam, 0.0015, t);
      shake(cam, 0.02 * (decay(lt - bang, 4) * (lt > bang ? 1 : 0) + decay(lt - bang2, 4) * (lt > bang2 ? 1 : 0)), t);
      return { set: B, fx: { vignette: 0.8 }, state: { draw: gameHud(RULES([true, true, true])) } };
    },
    "night"(lt, s, t) {   // night ten, 3 AM. The game pauses itself. The doorbell.
      boothGame(t); gameCam.position.set(0.03, 1.5, 0.95); gameCam.lookAt(0.03, 1.55, -0.3); const pz = wordT("n04", /^paused/i) - s.t0; paused.visible = lt > pz; renderTo(gameRT, B.scene, gameCam);
      const db = wordT("n04", /^doorbell/i) - s.t0, turn = clamp((lt - db - 0.2) / 0.35);
      bed.jay.root.position.set(0, 0, -0.45); bed.jay.root.rotation.set(0, Math.PI, 0); pose(bed.jay, "sit", t, { lean: 0.2, yaw: -1.1 * ease(turn), pitch: 0.05, fear: turn * 0.6 }); bed.update(t, { screenTex: gameRT.texture, lampOn: 0.15, led: 1, room: 0.4 });
      const k = ease(clamp(lt / s.dur)), cam = bed.camera; aim(cam, V(lerp(-1.05, -0.9, k), lerp(1.45, 1.4, k), lerp(-0.15, -0.35, k)), V(-0.05, 1.15, -1.3), 46); hand(cam, 0.002, t);
      return { set: bed, fx: { vignette: 0.8 }, state: { slams: [{ text: "3:07 AM", t: s.t0 + s.lead + 0.05, until: s.t0 + pz, color: "#e9e2d4", y: 380, px: 120, font: "'Chakra Petch'" }] } };
    },
    "cam"(lt, s, t) {   // the doorbell camera: a man at the end of the driveway, in the rain. (He looks away...)
      return doorCam(t, lt, s, "far");
    },
    "peep"(lt, s, t) {
      if (lt < s.lead) return doorCam(t, lt, s, "lens");   // the payoff: he's at the lens
      const L7 = s.L("n07"), cutP = L7 + 1.0, n9 = wordT("n09", /^under/i) - s.t0 - 0.2;
      if (lt < cutP) {   // walking up to the door in the dark hall
        hide(gH, false); Hm.update(t, { porch: 1, hallOn: 0.28 }); const k = ease(clamp((lt - s.lead + 0.3) / (cutP - s.lead + 0.3)));
        aim(Hm.camera, V(0.05, 1.58, lerp(1.9, 0.35, k)), V(0, 1.55, 0), lerp(50, 40, k)); hand(Hm.camera, 0.003, t);
        return { set: Hm, fx: { vignette: 0.85, black: clamp(1 - (lt - s.lead) / 0.25) } };
      }
      if (lt < n9) return peephole(t, lt, s, cutP);
      // the porch from the side: the light, the pot's shadow... and none under him
      porchGuest(t, false); gH.root.position.set(0.05, 0, -0.85); gH.root.rotation.set(0, 0.2, 0); gH.pose({ t, stoop: 0.2, level: true, nod: 0.3, tilt: 0.16 }); Hm.update(t, { porch: 1 }); const k = ease(clamp((lt - n9) / (s.dur - n9)));
      aim(Hm.camera, V(lerp(-1.7, -1.5, k), lerp(1.5, 1.4, k), lerp(-4.4, -4.1, k)), V(-0.15, lerp(1.15, 1.0, k), -0.8), 52); hand(Hm.camera, 0.002, t);
      return { set: Hm, fx: { vignette: 0.8 } };
    },
    "slot"(lt, s, t) {   // (his eye at the peephole) ... then the mail slot opens, and six fingers come through
      if (lt < s.lead) { const r = peephole(t, lt + 50, s, 0, { eye: clamp(lt / 0.12) }); r.fx.chroma = lt < 0.25 ? 0.3 : 0; return r; }
      return slotFrame(t, lt, s);
    },
    "lights"(lt, s, t) {
      if (lt < s.lead) return slotFrame(t, lt + 100, s, { lunge: lt });   // the hand lunges at you
      const L = (re, d = 0) => wordT("n11", re) - s.t0 + d, outs = [L(/^time/i, 0.4), L(/^room/i), L(/^one/i), L(/^lights/i, 0.25)];
      return hallFrame(t, lt, outs.map((o) => (lt > o ? 0 : 1)), "none");
    },
    "closet"(lt, s, t) {
      if (lt < s.lead) {   // dark... the light under him... dark... at the lens
        const a = 0.7, b = 0.98, c = 1.26, d = 1.72;
        if (lt < a) return hallFrame(t, 9, [0, 0, 0, 0], "none");
        if (lt < b) return hallFrame(t, 9, [0, Math.sin(lt * 90) > -0.5 ? 2.2 : 0.4, 0, 0], "under");
        if (lt < c) return hallFrame(t, 9, [0, 0, 0, 0], "none");
        if (lt < d) return hallFrame(t, 9, [1, 0, 0, 0], "lens", lt - c);
        return { set: Hm, fx: { black: 1 } };
      }
      return closetFrame(t, lt, s);
    },
    "stare"(lt, s, t) { if (lt < s.lead) return closetFrame(t, lt, s, true); return stareFrame(t, lt - s.lead, s); },
    "morning"(lt, s, t) {
      if (lt < s.lead) { const st = shot("stare"); return stareFrame(t, lt + (st.dur - st.lead), st, lt); }
      return morningFrame(t, lt, s);
    },
    "cta"(lt, s, t) {
      if (lt > s.dur - 0.55 && lt < s.dur - 0.12) { const r = stareFrame(t, 99, shot("stare"), 1.85); r.fx.chroma = 0.35; return r; }   // him, once more
      const L = s.L("n17"), pop = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };

  // ---------------------------------------------------------------- the doorbell camera (infrared, fisheye, a phone app)
  function doorCam(t, lt, s, mode) {
    const n6end = mode === "far" ? s.E("n06") : 0, cam = Hm.camera;
    hide(gH, true); shadows(gH, true); sHand.root.visible = false; sleeve2.visible = false; gH.arms[1].sh.visible = true;
    let gone = false, atLens = false, glitch = 0;
    if (mode === "far") { if (lt > n6end - 0.25) glitch = 1; }
    else { gone = lt < 0.9; atLens = lt >= 0.9 && lt < 1.6; glitch = lt < 0.12 ? 1 : lt > 1.6 ? 1 : 0; }
    if (mode === "far" || !gone) {
      if (atLens) guestAt(gH, V(0.63, 1.27, -0.26), { t, stoop: 0.3, level: true, nod: 0.1, tilt: 0.25, jaw: clamp((lt - 0.95) / 0.3) * 0.6, shine: 0.6, shineSize: 0.02, twitch: 0.4 });
      else { gH.root.position.set(-0.5, -0.18, -9.5); gH.root.rotation.set(0, 0.06, 0); gH.pose({ t, stoop: 0.06, level: true, tilt: 0.22, shine: 1, shineSize: 0.075 }); }
    } else hide(gH, false);
    irLight.position.set(0.62, 1.3, -0.25); irLight.intensity = atLens ? 0.9 : 6; irLight.distance = atLens ? 14 : 22;
    Hm.update(t, { porch: 0.25, fog: 0.03, rainK: 0.12 }); streetSpot.intensity = mode === "far" ? 55 : 0;
    aim(cam, V(0.62, 1.3, -0.08), V(0.2, 0.8, -8), 96);
    if (window.dbgNoLens) { cam.fov = 30; cam.lookAt(gH.facePos()); cam.updateProjectionMatrix(); return { set: Hm, fx: {} }; }
    const r = viaLens(Hm.scene, cam, t, { k: 0.55, ir: 1, grain: 0.14, gain: 1.6, block: glitch ? 0.6 : 0.15, tear: glitch });
    irLight.intensity = 0;
    const ts = 3 * 3600 + 7 * 60 + 38 + Math.floor(t - shot("cam").t0), clock = `03:${String(Math.floor(ts / 60) % 60).padStart(2, "0")}:${String(ts % 60).padStart(2, "0")} AM`;
    const motion = mode === "lens" && atLens;
    return { set: r, fx: { vignette: 0.6, chroma: atLens && lt < 1.1 ? 0.3 : 0, black: mode === "lens" && lt > 1.6 ? 1 : 0 }, state: { draw: (g) => {
      g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, W, 150); g.font = "700 40px 'Chakra Petch', sans-serif"; g.fillStyle = "#fff"; g.fillText("Front Door", 60, 98);
      if (Math.sin(t * 6) > -0.4) { g.fillStyle = "#ff3040"; g.beginPath(); g.arc(W - 200, 85, 13, 0, 7); g.fill(); } g.fillStyle = "#fff"; g.fillText("LIVE", W - 175, 98);
      g.font = "700 34px 'Chakra Petch', monospace"; g.fillStyle = "rgba(255,255,255,.85)"; g.fillText(clock, 60, 230);
      if (motion) { g.fillStyle = "rgba(255,48,64,.9)"; g.fillRect(60, 260, 330, 56); g.fillStyle = "#fff"; g.font = "700 30px 'Chakra Petch', sans-serif"; g.fillText("MOTION DETECTED", 78, 298); }
    } } };
  }
  // ---------------------------------------------------------------- the peephole: him on the porch, bent down to it
  function porchGuest(t, eye, k = 0) {
    hide(gH, true); shadows(gH, false); sHand.root.visible = false; sleeve2.visible = false; gH.arms[1].sh.visible = true;
    if (eye) guestAt(gH, V(0.0, 1.55, -0.07 - (1 - k) * 0.45), { anchor: "eye", t, stoop: 0.45, level: true, nod: 0.05, tilt: 0.05, jaw: 0.2 * k, twitch: 0.3 });
    else guestAt(gH, V(0.02, 1.66, -0.3), { t, stoop: 0.4, level: true, nod: 0.45, tilt: 0.16 + Math.sin(t * 0.7) * 0.03, twitch: 0.12 });
  }
  function peephole(t, lt, s, c0, { eye = 0 } = {}) {
    porchGuest(t, eye > 0, eye); Hm.update(t, { porch: 1 });
    const cam = Hm.camera, k = ease(clamp((lt - c0) / 6)); aim(cam, V(0, 1.55, -0.03), V(0, lerp(1.68, 1.72, k), -1), eye > 0 ? 100 : 112);
    const r = viaLens(Hm.scene, cam, t, { k: 0.75, ir: 0, circle: 0.54, grain: 0.06, gain: 1.15 });
    return { set: r, fx: { vignette: 0.5 } };
  }
  // ---------------------------------------------------------------- the mail slot
  function slotFrame(t, lt, s, { lunge = -1 } = {}) {
    hide(gH, false); const cam = Hm.camera, op = wordT("n10", /^opened/i) - s.t0;
    const flap = lunge >= 0 ? 1 : clamp((lt - op + 0.2) / 0.5), reach = lunge >= 0 ? 1 : clamp((lt - op - 0.05) / 1.3);
    sHand.root.visible = reach > 0; sleeve2.visible = reach > 0;
    const lk = lunge >= 0 ? clamp((lunge - 0.25) / 0.1) : 0, wz = lerp(-0.12, 0.2, ease(reach)) + lk * 0.42;
    sHand.root.position.set(-0.01 + lk * 0.02, 0.8 - lk * 0.2, wz); sHand.root.rotation.set(lerp(lerp(0.15, 0.95, ease(clamp((reach - 0.5) / 0.5))), -1.4, lk), Math.sin(t * 0.9) * 0.15 * (1 - lk), 0);
    const unfurl = (i) => clamp((reach - 0.35 - i * 0.1) / 0.25);
    sHand.pose({ curl: [0, 1, 2, 3, 4, 5].map((i) => lerp(1.3, 0.05 + 0.12 * Math.sin(t * 4 + i), unfurl(i)) * (1 - lk) + lk * -0.2), lift: [0, 0, 0, 0, 0, 0].map((v, i) => 0.1 * Math.sin(t * 3 + i * 0.8)) });
    between(sleeve2, V(-0.01, 0.8, wz - 0.03), V(-0.02, 0.95, -0.7));
    Hm.update(t, { porch: 1, flap, flapOut: flap, hallOn: 0 });
    const k = ease(clamp(lt / 4)); aim(cam, V(lerp(0.16, 0.1, k), lerp(0.58, 0.6, k), lerp(1.05, 0.9, k) + lk * 0.08), V(0.0, 0.72, 0.1), 44); Hm.camFill.position.set(0.3, 1.0, 0.9); Hm.camFill.intensity = 0.3; hand(cam, 0.0025, t); shake(cam, 0.02 * (lunge > 0.25 ? decay(lunge - 0.25, 3) : 0), t);
    return { set: Hm, fx: { vignette: 0.85, chroma: lunge > 0.25 && lunge < 0.45 ? 0.3 : 0, black: lunge > 0.95 ? 1 : 0 } };
  }
  // ---------------------------------------------------------------- the upstairs hallway
  function hallFrame(t, lt, lights, who, k2 = 0) {
    const cam = Hm.camera, O = Hm.HALL; sHand.root.visible = false; sleeve2.visible = false;
    if (who === "none") hide(gH, false);
    else { hide(gH, true); shadows(gH, true); gH.arms[1].sh.visible = true;
      if (who === "under") { gH.root.position.set(O.x + 0.05, 0, -2.55); gH.root.rotation.set(0, 0, 0); gH.pose({ t, stoop: 0.42, level: true, nod: 0.25, tilt: 0.3 }); }
      else guestAt(gH, V(O.x + 0.0, 1.5, -0.25 - (1 - clamp(k2 / 0.08)) * 0.5), { t, stoop: 0.4, level: true, nod: 0.05, tilt: 0.2, jaw: clamp(k2 / 0.25) * 0.8, twitch: 0.5 }); }
    Hm.update(t, { hallLights: lights, porch: 0 }); Hm.camFill.position.set(O.x + 0.05, 1.6, 0.25); Hm.camFill.intensity = who === "lens" ? 0.5 : 0;
    aim(cam, V(O.x + 0.05, 1.55, 0.3), V(O.x, 1.35, -6), 52); hand(cam, 0.002, t); if (who === "lens") shake(cam, 0.012, t);
    return { set: Hm, fx: { vignette: 0.85, chroma: who === "lens" && k2 < 0.2 ? 0.3 : 0 } };
  }
  // ---------------------------------------------------------------- the closet: dark, the gap of light; the phone lights up; he's there
  const phone = new THREE.Group(); Hm.C.add(phone);
  const phoneC = document.createElement("canvas"); phoneC.width = 256; phoneC.height = 512; const phoneT = new THREE.CanvasTexture(phoneC); phoneT.colorSpace = THREE.SRGBColorSpace;
  { const g = phoneC.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#1a2a4a"); gr.addColorStop(1, "#0a0a14"); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    g.fillStyle = "#fff"; g.font = "700 64px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillText("3:12", 128, 120);
    g.fillStyle = "rgba(240,240,250,.92)"; g.fillRect(14, 170, 228, 120); g.fillStyle = "#e8323e"; g.font = "700 18px 'Chakra Petch', sans-serif"; g.textAlign = "left"; g.fillText("LIGHTS OUT MOTEL", 26, 200); g.fillStyle = "#111"; g.font = "700 22px sans-serif"; g.fillText("A guest has", 26, 236); g.fillText("checked in.", 26, 266); }
  phoneT.needsUpdate = true;
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.15, 0.008), new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.3 })); phone.add(phoneBody);
  const phoneScr = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.142), new THREE.MeshBasicMaterial({ map: phoneT, toneMapped: false })); phoneScr.position.z = 0.0045; phone.add(phoneScr);
  phone.position.set(0.05, 0.63, 0.34); phone.rotation.set(-0.7, 0, 0);
  const CF = () => Hm.CLOSET.clone().add(V(-0.36, 0.86, -0.18));   // where his face is, beside Jay
  function closetGuest(t, p = {}) { hide(gH, true); shadows(gH, true); gH.arms[1].sh.visible = false; gH.arms[0].sh.visible = false; sHand.root.visible = false; sleeve2.visible = false;
    guestAt(gH, p.face || CF(), { yaw: 1.05, t, stoop: 0.95, level: true, nod: 0.05, tilt: -0.14, ...p }); }
  function closetFrame(t, lt, s, after = false) {
    const cam = Hm.camera, O = Hm.CLOSET, lit = after ? 1 : clamp((lt - (wordT("n13", /^lit/i) - s.t0) - 0.05) / 0.1);
    phoneScr.visible = lit > 0; const ph = O.clone().add(V(0.06, 0.62, 0.22));
    if (after) closetGuest(t, { twitch: 0.2 }); else hide(gH, false);
    Hm.update(t, { porch: 0, phone: lit, phonePos: V(0.05, 0.7, 0.3), hallLights: [0, 0, 0, 0] });
    // looking at the gap of light under/around the door... then turning, slowly, toward the coats to his right
    const turn = after ? ease(clamp(lt / 0.9)) : 0, yaw = lerp(0.0, 2.25, turn), eye = O.clone().add(V(0.05, 0.8, 0.05));
    const look = eye.clone().add(V(Math.sin(yaw) * -1, lerp(lit > 0 ? -0.42 : -0.12, 0.02, turn), Math.cos(yaw) * 1));
    aim(cam, eye, look, 58); hand(cam, 0.002, t);
    return { set: Hm, fx: { vignette: 0.9, chroma: after && lt > 0.85 && lt < 1.0 ? 0.25 : 0 } };
  }
  function stareFrame(t, L, s, post = -1) {   // his face, lit from below by the phone. Don't blink. (Then: he does. Sideways.)
    const cam = Hm.camera, O = Hm.CLOSET; const bl = post >= 0 ? clamp((post - 1.0) / 0.12) - clamp((post - 1.3) / 0.12) : 0, lunge = post >= 0 ? clamp((post - 1.75) / 0.12) : 0;
    const F = CF(); closetGuest(t, { gaze: O.clone().add(V(0.05, 0.8, 0.05)), blink: Math.max(0, bl), jaw: post >= 0 ? clamp((post - 1.62) / 0.2) * 0.9 : 0, twitch: post > 1.6 ? 0.8 : 0.08, face: F.clone().add(V(0.18, 0, 0.12).multiplyScalar(lunge)) });
    phoneScr.visible = true; Hm.update(t, { porch: 0, phone: 1, phonePos: V(-0.1, 0.62, 0.12), hallLights: [0, 0, 0, 0] });
    const eye = O.clone().add(V(0.05, 0.8, 0.05)), dir = F.clone().sub(eye).normalize(), k = post >= 0 ? 1 : ease(clamp(L / Math.max(1, s.dur - s.lead)));
    const camPos = eye.clone().addScaledVector(dir, lerp(0.0, 0.06, k)); aim(cam, camPos, F.clone().add(V(0, 0.012, 0)), lerp(34, 27, k)); hand(cam, 0.0008, t);
    if (lunge > 0) shake(cam, 0.01, t);
    return { set: Hm, fx: { vignette: 0.92, chroma: lunge > 0 && post < 2.05 ? 0.35 : 0, black: post > 2.2 ? 1 : 0 } };
  }
  // ---------------------------------------------------------------- morning: the game saved itself
  const endC = document.createElement("canvas"); endC.width = 1024; endC.height = 640; const endT = new THREE.CanvasTexture(endC); endT.colorSpace = THREE.SRGBColorSpace;
  let endDrawn = -1; function drawEnd(n) { if (n === endDrawn) return; endDrawn = n; const g = endC.getContext("2d"); g.fillStyle = "#08070a"; g.fillRect(0, 0, 1024, 640); g.textAlign = "center"; g.fillStyle = "#e8323e"; g.font = "400 92px Creepster, sans-serif"; g.fillText("NIGHT 10 COMPLETE", 512, 130);
    g.fillStyle = "#d8cfbf"; g.font = "700 42px 'Chakra Petch', sans-serif"; g.fillText("GUESTS CHECKED IN: 1", 512, 250); g.fillText("ROOM:", 512, 330); g.fillStyle = "#ff3b47"; g.font = "700 60px 'Chakra Petch', sans-serif"; g.fillText("JAY'S BEDROOM", 512, 405);
    if (n > 0) { const txt = "CHECK-OUT: NEVER".slice(0, n); g.fillStyle = "#ff3b47"; g.font = "700 50px 'Chakra Petch', sans-serif"; g.fillText(txt + (n < 16 ? "_" : ""), 512, 520); }
    g.fillStyle = "#6a6258"; g.font = "700 24px 'Chakra Petch', sans-serif"; g.fillText("GAME SAVED · 3:14 AM", 512, 600); endT.needsUpdate = true; }
  drawEnd(0);
  endT.needsUpdate = true;
  const prints = new THREE.Group(); bed.scene.add(prints); { const pm = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), pm); f.scale.set(0.7, 1.6, 1); f.rotation.x = -Math.PI / 2; f.position.set(1.6 - i * 0.26 + (i % 2) * 0.05, 0.004, 1.4 - i * 0.38 + (i % 2 ? 0.12 : 0)); prints.add(f); } }
  prints.visible = false;
  const glintT = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,250,235,1)"); gr.addColorStop(0.25, "rgba(255,230,200,.6)"); gr.addColorStop(1, "rgba(255,220,180,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const glints = [-1, 1].map((s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintT, transparent: true, depthWrite: false, opacity: 0 })); sp.scale.setScalar(0.035); sp.position.set(2.582, 1.78, -0.97 + s * 0.032); bed.scene.add(sp); return sp; });
  const doorDark = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 2.06), new THREE.MeshBasicMaterial({ color: 0x010101 })); doorDark.position.set(2.588, 1.03, -1.3); doorDark.rotation.y = -Math.PI / 2; doorDark.visible = false; bed.scene.add(doorDark);
  function morningFrame(t, lt, s) {
    bed.jay.root.visible = false; const e2 = s.L("e02") - 0.3, cam = bed.camera; drawEnd(Math.max(0, Math.min(16, Math.floor((lt - e2 - 0.4) / 0.06))));
    bed.update(t, { screenTex: endT, dawn: 0.55, lampOn: 0, led: 0, room: 0.8, screenRed: lt > e2 + 0.4 });
    if (lt < e2) { const k = ease(clamp(lt / e2)); aim(cam, V(lerp(0.6, 0.25, k), lerp(1.5, 1.32, k), lerp(0.6, -0.6, k)), V(0, 1.15, -1.75), 46); }
    else { const k = ease(clamp((lt - e2) / (s.dur - e2))); aim(cam, V(lerp(0.25, 0.14, k), lerp(1.32, 1.3, k), lerp(-0.55, -0.78, k)), V(0, 1.15, -1.75), 46); }
    hand(cam, 0.0015, t);
    return { set: bed, fx: { vignette: 0.6 } };
  }

  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n16"), b = line("n17"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/horror/i, /racing/i, /heists/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  function route(shotObj, lt, t) {
    bed.jay.root.visible = true; prints.visible = false; doorDark.visible = false; glints.forEach((g) => (g.material.opacity = 0));
    return S[shotObj.id](lt, shotObj, t);
  }
  route.sets = { B, Hm, bed, cta };
  return route;
}
