// NO BOTTOM: the deep end of this pool has no bottom. They lowered five hundred feet of rope; it never touched anything.
// Then something pulled it. Maya can hold her breath for two minutes; at midnight she goes down to look. Ten feet,
// twenty: the tiles keep going. Fifty: a ladder on the wall, going down. A hundred: HALFWAY, painted on the tiles. The
// lights come on below her, one by one. Handprints, hundreds, all going down. The rope, tied to the ladder in a perfect
// knot. One minute of air; she looks down: below the lights, a surface, like the top of a pool. She swims through it and
// comes up in the deep end of the same pool. But it's dry: leaves, the roof fallen in. Only the deep end holds water: one
// black square. On the wall, a missing poster with her face: missing since 1996. She was down for two minutes. Behind
// her, the water moves. Something came up with her.
import * as THREE from "three";
import { createPool, PW, PL, WATER_Y, DEEP_Y, SH } from "../../sets/pool.js";
import { loadCast, makeActor, clipsFor, restyleMichelle } from "../../sets/alley.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, easeOut, aim, hand, shake, aimBone, turnBone, rng } from "../../sets/kit.js";

const W = 1080, H = 1920, UP = V(0, 1, 0);
const LV = (a, b, k) => a.clone().lerp(b, k);
const SX = 0, SZ = (SH.z0 + SH.z1) / 2;   // the middle of the shaft

export async function makeShots(renderer, tl) {
  const P = await createPool(renderer), cast = await loadCast(); await restyleMichelle(cast.michelle);
  const maya = makeActor(cast.michelle, clipsFor(cast, cast.michelle)), cta = createCta();
  P.scene.add(maya.root);
  const cam = P.camera, B = maya.bones;
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const word = (id, re, s) => wordT(id, re) - s.t0;
  const R = rng(5);

  // ---------------------------------------------------------------- Maya
  const qBasis = (upDir, fwdDir) => { const y = upDir.clone().normalize(), z = fwdDir.clone().sub(y.clone().multiplyScalar(fwdDir.dot(y))).normalize(), x = new THREE.Vector3().crossVectors(y, z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
  function mayaStand(t, pos, yaw, w = { idle: 1 }) { maya.root.visible = true; maya.root.quaternion.setFromAxisAngle(UP, yaw); maya.root.position.copy(pos); maya.set(w, t); maya.root.updateMatrixWorld(true); }
  // swimming: body along `dir` (feet -> head), chest toward `front`; hips at `hip`; a flutter kick; right arm out ahead with the light
  function mayaSwim(t, hip, dir, front, { kick = 1, reach = 1, look = 0 } = {}) {
    maya.root.visible = true; maya.set({ idle: 1, speed: 0.5 }, t); maya.root.quaternion.copy(qBasis(dir, front)); maya.root.position.copy(hip).addScaledVector(dir, -0.95); maya.root.updateMatrixWorld(true);
    const side = new THREE.Vector3().crossVectors(dir, front).normalize();
    for (const [n, ph] of [["LeftUpLeg", 0], ["RightUpLeg", Math.PI]]) turnBone(B[n], side, 0.32 * kick * Math.sin(t * 7 + ph) - 0.1);
    for (const [n, ph] of [["LeftLeg", 0.6], ["RightLeg", Math.PI + 0.6]]) turnBone(B[n], side, -(0.25 + 0.2 * Math.sin(t * 7 + ph)) * kick);
    turnBone(B.LeftFoot, side, 0.7); turnBone(B.RightFoot, side, 0.7);
    const sh = B.RightArm.getWorldPosition(V(0, 0, 0)), ahead = sh.clone().addScaledVector(dir, 0.6 * reach).addScaledVector(front, 0.12);
    aimBone(B.RightArm, B.RightForeArm, sh.clone().addScaledVector(dir, 1).addScaledVector(front, 0.2)); aimBone(B.RightForeArm, B.RightHand, ahead.clone().addScaledVector(dir, 0.6));
    const shL = B.LeftArm.getWorldPosition(V(0, 0, 0)), sw = Math.sin(t * 2.4);
    aimBone(B.LeftArm, B.LeftForeArm, shL.clone().addScaledVector(dir, 0.3 + 0.4 * sw).addScaledVector(side, -0.35).addScaledVector(front, 0.1)); aimBone(B.LeftForeArm, B.LeftHand, shL.clone().addScaledVector(dir, 0.1 + 0.5 * sw).addScaledVector(side, -0.5));
    if (look) turnBone(B.Neck, side, look); maya.root.updateMatrixWorld(true);
  }
  const headW = () => B.Head.getWorldPosition(V(0, 0, 0)).add(V(0, 0, 0));
  function mayaRim(t, hip, face, { arms = 1 } = {}) {   // up in the black square, arms out onto the dry floor in front of her
    mayaSwim(t * 0.3, hip, V(0, 1, 0), face, { kick: 0.15, reach: 0.1 }); const side = new THREE.Vector3().crossVectors(UP, face).normalize();
    if (arms > 0) for (const [sa, fa, ha] of [[1, "LeftArm", "LeftForeArm"], [-1, "RightArm", "RightForeArm"]]) { const sh = B[fa].getWorldPosition(V(0, 0, 0)), h = sh.clone().addScaledVector(face, 0.5).addScaledVector(side, sa * 0.12); h.y = DEEP_Y + 0.05;
      aimBone(B[fa], B[ha], sh.clone().addScaledVector(face, 0.25).addScaledVector(side, sa * 0.2).add(V(0, -0.15, 0))); aimBone(B[ha], B[ha.replace("ForeArm", "Hand")], h); }
    maya.root.updateMatrixWorld(true);
  }
  const handW = () => B.RightHand.getWorldPosition(V(0, 0, 0));
  function light(dir, k = 1) {   // her dive light: from her right hand along `dir`
    const h = handW(); P.dive.position.copy(h); P.dive.target.position.copy(h).addScaledVector(dir, 6); P.dive.target.updateMatrixWorld();
    P.diveBeam.position.copy(h); P.diveBeam.quaternion.setFromUnitVectors(V(0, -1, 0), dir.clone().normalize()); return k;
  }
  // bubbles from her mouth: a stream rising (in world up), wobbling
  function breath(t, mouth, n = 18, rate = 1) { const out = []; for (let i = 0; i < n; i++) { const a = ((t * 0.9 * rate + i / n) % 1); const p = mouth.clone().add(V(Math.sin(t * 3 + i * 1.7) * 0.05 * a, a * 1.4, Math.cos(t * 2.6 + i) * 0.05 * a)); out.push([p, 0.006 + 0.012 * ((i * 7) % 5) / 5 + a * 0.006]); } return out; }

  // ---------------------------------------------------------------- the missing poster: her photo, taken in this very hall
  {
    const rt = new THREE.WebGLRenderTarget(384, 480), pc = new THREE.PerspectiveCamera(22, 384 / 480, 0.05, 50);
    P.update(0, { era: "night" }); mayaStand(0.4, V(-3, 0, 8), Math.PI * 0.85); const hp = headW().add(V(0, 0.1, 0)); pc.position.copy(hp).add(V(-0.35, 0.02, -1.3)); pc.lookAt(hp.clone().add(V(0, 0.06, 0)));
    const flashL = new THREE.PointLight(0xffffff, 6, 8, 2); flashL.position.copy(pc.position).add(V(0.1, 0.1, 0)); P.scene.add(flashL);   // the photo was taken with a flash
    P.scene.updateMatrixWorld(true); renderer.setRenderTarget(rt); renderer.render(P.scene, pc); P.scene.remove(flashL); const px = new Uint8Array(384 * 480 * 4); renderer.readRenderTargetPixels(rt, 0, 0, 384, 480, px); renderer.setRenderTarget(null);
    const ph = document.createElement("canvas"); ph.width = 384; ph.height = 480; const pg = ph.getContext("2d"), id = pg.createImageData(384, 480);
    for (let y = 0; y < 480; y++) for (let x = 0; x < 384; x++) { const i = ((479 - y) * 384 + x) * 4, o = (y * 384 + x) * 4; const l = Math.min(255, Math.pow((px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255, 0.8) * 300); id.data[o] = l * 0.98; id.data[o + 1] = l * 0.95; id.data[o + 2] = l * 0.88; id.data[o + 3] = 255; }
    pg.putImageData(id, 0, 0);
    const g = P.posterC.getContext("2d"), Wp = 768, Hp = 1024;
    g.fillStyle = "#d9cfb4"; g.fillRect(0, 0, Wp, Hp); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(110,80,40,${Math.random() * 0.07})`; g.fillRect(Math.random() * Wp, Math.random() * Hp, 3 + Math.random() * 14, 2 + Math.random() * 8); }
    g.fillStyle = "#a8141a"; g.font = "900 140px Inter, sans-serif"; g.textAlign = "center"; g.fillText("MISSING", Wp / 2, 160);
    g.drawImage(ph, Wp / 2 - 210, 200, 420, 525); g.strokeStyle = "#2a2420"; g.lineWidth = 4; g.strokeRect(Wp / 2 - 210, 200, 420, 525);
    g.fillStyle = "#1a1612"; g.font = "900 96px Inter, sans-serif"; g.fillText("MAYA", Wp / 2, 830); g.font = "700 44px Inter, sans-serif"; g.fillText("LAST SEEN AUG 14, 1996", Wp / 2, 892);
    g.font = "600 32px Inter, sans-serif"; g.fillText("CITY POOL · AFTER MIDNIGHT", Wp / 2, 944); g.fillText("AGE 15 · IF YOU KNOW ANYTHING CALL", Wp / 2, 990);
    for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(80,60,30,.07)"; g.fillRect(Math.random() * Wp, Math.random() * 300, 6 + Math.random() * 10, 200 + Math.random() * 500); }   // water stains
    g.globalCompositeOperation = "destination-out"; g.beginPath(); g.moveTo(Wp, Hp); g.lineTo(Wp - 150, Hp); g.lineTo(Wp, Hp - 190); g.fill(); g.beginPath(); g.moveTo(0, 0); g.lineTo(90, 0); g.lineTo(0, 60); g.fill(); g.globalCompositeOperation = "source-over";
    P.posterT.needsUpdate = true; rt.dispose(); maya.root.visible = false;
  }

  // ---------------------------------------------------------------- the rope
  const spoolW = () => P.reel.userData.spool.getWorldPosition(V(0, 0, 0));
  const edge = V(0.9, 0.05, -PL / 2 - 0.05);
  function ropeDown(sag = 0, taut = 0, toY = -40) { const s = spoolW().add(V(0, -0.18, 0.12)); return P.setRope([s, LV(s, edge, 0.5).add(V(0, 0.02 - sag * 0.1, 0)), edge, V(0.8 - taut * 0.4, -2, -PL / 2 + 0.6), V(0.6 - taut * 0.6, toY * 0.5, SZ - 0.6), V(0.4 - taut * 0.7, toY, SZ - 0.3)]); }

  // ---------------------------------------------------------------- the shots
  const base = (t, o = {}) => { P.update(t, o); maya.root.visible = false; P.reel.visible = true; P.knot.visible = true; };
  const POST = (o = {}) => ({ ...P.post, ...o });
  const UW = (o = {}) => POST({ ao: null, grade: { grain: 0.035, ca: 1.0, warm: -0.1, water: 1 }, ...o });   // underwater: softer, cooler
  const slam = (text, t, until, color = "#ffffff", y = 560, px = 120) => ({ text, t, until, color, y, px });
  // Maya's depth through the dive (hips y), for continuity
  const S = {
    "hook"(lt, s, t) {   // over the glowing night pool, down through the surface of the deep end, and down the shaft into black
      base(t, { era: "night" }); P.reel.visible = false; ropeDown(0, 0, -60);
      const k = clamp(lt / s.dur), y = lerp(-1.2, -14, ease(k));   // already under, falling down the shaft
      const p = V(lerp(0.6, 0.2, k), y, SZ + lerp(1.0, 0.3, k)); const look = V(0, y - 8, SZ - 0.3);
      aim(cam, p, look, lerp(66, 72, k)); cam.rotateZ(lt * 0.06); hand(cam, 0.01, t); P.bubbles(Array.from({ length: 40 }, (_, i) => [p.clone().add(V(Math.sin(i * 3.1) * 0.6, -0.3 - ((i * 0.37 + lt * 1.2) % 2.5), Math.cos(i * 1.7) * 0.6)), 0.006 + (i % 4) * 0.004]));
      const uw = y < WATER_Y;
      return { set: P, post: uw ? UW() : POST({ dof: { focus: 4, aperture: 0.002, maxblur: 0.006 } }), exposure: uw ? 1.3 : 1.1, fx: { vignette: 0.55 } };
    },
    "rope"(lt, s, t) {   // the reel paying out over the edge... the last of it... then the rope snaps taut and drags the reel in
      base(t, { era: "night" }); const tP = s.L("h03"), tPull = word("h03", /^pulled/i, s), tNever = word("h02", /^never/i, s);
      const spool = P.reel.userData.spool, core = P.reel.userData.core;
      const out = clamp(lt / Math.max(0.1, tNever + 0.8)); spool.rotation.x = -(lt < tPull ? lt * lt * 2.2 : tPull * tPull * 2.2 + (lt - tPull) * 30); core.scale.set(1, 1, 1); core.scale.y = 1; core.scale.x = core.scale.z = 1;
      core.scale.set(lerp(1.0, 0.35, out), 1, lerp(1.0, 0.35, out)); core.rotation.z = Math.PI / 2;
      const pk = clamp((lt - tPull) / 0.35); P.reel.position.set(0.9, 0, -PL / 2 - 1.2 + pk * 0.9); P.reel.rotation.x = -pk * pk * 1.2;
      if (lt > tPull + 0.32) P.reel.visible = false;
      ropeDown(lt < tPull ? 0.6 : 0, pk, -60);
      const sw = spoolW();
      if (lt < tP - 0.1) { aim(cam, sw.clone().add(V(0.9, 0.25, 0.9)), sw.clone().add(V(-0.1, -0.25, 0.7)), 42); hand(cam, 0.004, t); return { set: P, post: POST({ dof: { focus: 0.9, aperture: 0.01, maxblur: 0.014 } }), exposure: 1.2, fx: { vignette: 0.55 } }; }
      // low on the deck at the edge: the rope over the coping into the glowing water, the reel beyond
      aim(cam, V(2.6, 0.45, -PL / 2 - 0.4), V(0.6, 0.2, -PL / 2 - 0.6), 50);   // from the side: the reel, the rope over the coping, the glowing water if (lt > tPull) shake(cam, 0.03 * clamp(1 - (lt - tPull) / 0.6), t);
      return { set: P, post: POST({ dof: { focus: 1.2, aperture: 0.006, maxblur: 0.012 } }), exposure: 1.2, fx: { vignette: 0.55, flash: lt > tPull && lt < tPull + 0.06 ? 0.12 : 0 } };
    },
    "maya"(lt, s, t) {   // at the edge of the deep end at night, the light in her hand; then in: down through the surface in a burst of bubbles
      const tD = word("n02", /^down/i, s); base(t, { era: "night" }); P.reel.visible = false; ropeDown(0, 1, -60);
      if (lt < tD - 0.15) {
        mayaStand(t, V(-0.4, 0, -PL / 2 + 0.3 + 0.0), 0); turnBone(B.Neck, V(1, 0, 0), 0.35); const hp = headW(); maya.root.updateMatrixWorld(true);
        const k = ease(clamp(lt / (tD - 0.15)));
        aim(cam, hp.clone().add(V(lerp(0.9, 0.7, k), lerp(-0.35, -0.28, k), lerp(1.1, 0.85, k))), hp.clone().add(V(0, -0.1, 0)), 34); hand(cam, 0.003, t);
        return { set: P, post: POST({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.008, maxblur: 0.012 } }), exposure: 1.3, fx: { vignette: 0.5 } };
      }
      // underwater, looking up: she plunges in head-first
      const u = lt - (tD - 0.15), hipY = lerp(1.0, -3.0, easeOut(clamp(u / 1.6))); const dir = V(0, -1, 0.15).normalize();
      P.update(t, { era: "night", dive: 1 }); mayaSwim(t, V(-0.2, hipY, -PL / 2 + 1.6), dir, V(0, 0, -1), { kick: 0.6 }); light(dir);
      aim(cam, V(1.2, -3.4, -PL / 2 + 3.2), V(-0.2, lerp(-0.5, -2.2, clamp(u / 1.6)), -PL / 2 + 1.5), 60);
      P.bubbles([...breath(t, headW(), 30, 2), ...Array.from({ length: 80 }, (_, i) => { const a = clamp(u * 1.2 - i / 160); return [V(-0.2 + Math.sin(i * 7.1) * 0.5 * a, WATER_Y - 0.1 - Math.abs(Math.cos(i * 3.3)) * 2 * (1 - a), -PL / 2 + 1.6 + Math.cos(i * 5.7) * 0.5 * a), 0.01 + (i % 5) * 0.006]; })]);
      return { set: P, post: UW(), exposure: 1.35, fx: { vignette: 0.55, flash: u < 0.05 ? 0.12 : 0 } };
    },
    "descend"(lt, s, t) {   // down past 10 FT, 20 FT, 30 FT: the tiles just keep going
      base(t, { era: "night", dive: 1 }); const hipY = lerp(-2.2, -11.5, lt / s.dur), dir = V(0, -1, 0.06).normalize();
      mayaSwim(t, V(0.6, hipY, SH.z0 + 0.95), dir, V(0, 0, -1)); light(dir.clone().add(V(0, 0, -0.5)).normalize());
      const hp = headW(); aim(cam, V(1.6, hipY - 2.2, SH.z0 + 2.7), V(0.6, hipY - 0.6, SH.z0 + 0.2), 58); hand(cam, 0.01, t);
      P.bubbles(breath(t, hp, 16));
      return { set: P, post: UW(), exposure: 1.4, fx: { vignette: 0.55 } };
    },
    "ladder"(lt, s, t) {   // fifty feet: a ladder in the wall. Going down.
      base(t, { era: "night", dive: 1 }); const hipY = lerp(-14.5, -18.5, lt / s.dur), dir = V(0, -1, 0.08).normalize();
      mayaSwim(t, V(0.2, hipY, SH.z0 + 0.9), dir, V(0, 0, -1)); light(V(-0.3, -0.6, -0.6).normalize());
      const tD = word("n04", /^down/i, s);
      if (lt < tD - 0.2) { aim(cam, V(-0.2, hipY + 0.2, SH.z0 + 1.6), V(-0.9, hipY - 1.0, SH.z0 + 0.1), 46); hand(cam, 0.006, t); }
      else { const k = ease(clamp((lt - tD + 0.2) / 1.6)); aim(cam, V(-0.85, hipY - 0.2, SH.z0 + 0.9), V(-0.9, hipY - lerp(4, 12, k), SH.z0 + 0.2), 50); }   // straight down the ladder into the dark
      P.bubbles(breath(t, headW(), 14));
      return { set: P, post: UW(), exposure: 1.45, fx: { vignette: 0.6 } };
    },
    "halfway"(lt, s, t) {   // a hundred: a word painted on the tiles... HALFWAY
      base(t, { era: "night", dive: 1 }); const L6 = s.L("n06"), hipY = lerp(-96.5, -99.2, clamp(lt / s.dur)), dir = V(0, -1, 0).normalize();
      mayaSwim(t, V(-0.9, hipY, SZ + 0.7), dir, V(-1, 0, 0), { kick: 0.5 }); light(V(-1, -0.15, 0).normalize());
      const hw = P.halfway.position; P.halfway.position.y = -100;
      if (lt < L6 - 0.15) { aim(cam, V(1.7, hipY - 1.6, SZ + 1.6), V(-1.6, hipY - 2.6, SZ), 56); hand(cam, 0.006, t); }
      else { const k = ease(clamp((lt - L6 + 0.15) / (s.dur - L6))); aim(cam, V(lerp(1.6, 1.2, k), hw.y + 0.1, hw.z + lerp(0.25, 0.15, k)), hw.clone(), 60); maya.root.visible = false; P.dive.position.set(-0.2, hw.y + 0.6, hw.z + 0.7); P.dive.target.position.copy(hw); P.dive.target.updateMatrixWorld(); P.diveBeam.visible = false; }
      P.bubbles(maya.root.visible ? breath(t, headW(), 14) : []);
      return { set: P, post: UW(), exposure: 1.5, fx: { vignette: 0.6 }, state: { slams: lt > L6 ? [slam("HALFWAY.", s.t0 + L6, s.t1, "#ffffff", 1180, 110)] : [] } };
    },
    "lights"(lt, s, t) {   // the pool lights come on below her, one by one, down and down
      const n = Math.floor(clamp((lt - 0.6) / (s.dur - 0.8)) * 10) + (lt > 0.6 ? 1 : 0);
      base(t, { era: "night", dive: 0.6, lampsOn: n, lampFrom: 9 }); const hipY = -101 - lt * 0.6, dir = V(0, -1, 0);
      mayaSwim(t, V(0.3, hipY, SZ), dir, V(0, 0, -1), { kick: 0.5 }); light(V(0.1, -1, 0).normalize(), 0.6);
      const hp = headW(); aim(cam, V(0.8, hipY + 2.2, SZ + 1.2), V(0.1, hipY - 30, SZ - 0.2), 62); hand(cam, 0.006, t);   // over her, straight down the shaft
      P.bubbles(breath(t, hp, 14));
      return { set: P, post: UW(), exposure: 1.4, fx: { vignette: 0.55 } };
    },
    "hands"(lt, s, t) {   // on the walls: handprints. Hundreds. All going down.
      base(t, { era: "night", dive: 1, lampsOn: 11, lampFrom: 9 }); const hipY = -108 - lt * 0.7, dir = V(0, -1, 0);
      mayaSwim(t, V(0.9, hipY, SZ), dir, V(1, 0, 0), { kick: 0.4 }); const sweep = lerp(-0.8, 0.8, ease(clamp(lt / s.dur)));
      const tgt = V(SH.x1, hipY - 1.2 + Math.sin(lt * 0.8) * 0.4, SZ + sweep * 1.6); light(tgt.clone().sub(handW()).normalize());
      const tA = word("n08", /^all/i, s);
      if (lt < tA - 0.2) { aim(cam, V(-1.4, hipY - 1.0, SZ - 1.2), tgt, 54); hand(cam, 0.006, t); }
      else { const k = ease(clamp((lt - tA + 0.2) / (s.dur - tA))); aim(cam, V(-1.2, hipY - 1.5, SZ + 1.2), V(SH.x1, hipY - lerp(4, 10, k), SZ - 0.3), 60); }   // the prints, all the way down
      P.bubbles(breath(t, headW(), 14));
      return { set: P, post: UW(), exposure: 1.5, fx: { vignette: 0.6 } };
    },
    "knot"(lt, s, t) {   // the rope: tied to a rung of the ladder, in a perfect knot; her fingers on it
      base(t, { era: "night", dive: 0.15, lampsOn: 12, lampFrom: 9 }); const kp = P.knot.position, dir = V(0, -1, 0.1).normalize();
      P.setRope([V(0.4, -60, SZ - 0.3), V(0.0, -90, SH.z0 + 0.6), V(kp.x + 0.15, kp.y + 6, kp.z + 0.15), V(kp.x + 0.02, kp.y + 0.08, kp.z + 0.04), kp.clone()]);
      mayaSwim(t, V(kp.x + 0.35, kp.y + 0.6, kp.z + 0.75), dir, V(0, 0, -1), { kick: 0.4, reach: 0.7 }); light(kp.clone().sub(handW()).normalize());
      const tP = word("n09", /^perfect/i, s), k = ease(clamp(lt / s.dur));
      if (lt < s.L("n09") + 0.9) aim(cam, V(kp.x + 0.6, kp.y + 1.6, kp.z + 1.3), V(kp.x, kp.y - 2, kp.z), 50);
      else aim(cam, kp.clone().add(V(lerp(0.55, 0.42, k), lerp(0.12, 0.06, k), lerp(0.5, 0.38, k))), kp.clone(), 40);
      hand(cam, 0.003, t); P.bubbles(breath(t, headW(), 12));
      return { set: P, post: UW({ dof: { focus: cam.position.distanceTo(kp), aperture: 0.012, maxblur: 0.012 } }), exposure: 0.95, fx: { vignette: 0.6 }, state: { slams: lt > tP ? [slam("A PERFECT KNOT.", s.t0 + tP, s.t1, "#ffffff", 1180, 90)] : [] } };
    },
    "lookdown"(lt, s, t) {   // her face behind the mask; the last of her air going up; she looks down
      base(t, { era: "night", dive: 0.5, lampsOn: 12, lampFrom: 9 }); const hipY = -126, dir = V(0, 1, 0);   // upright by the ladder, treading water
      mayaSwim(t * 0.6, V(-0.3, hipY, SZ - 0.4), dir, V(0.3, 0, 1).normalize(), { kick: 0.4, reach: 0.4 }); turnBone(B.Neck, V(1, 0, 0).applyAxisAngle(UP, 0.3), 0.55 * ease(clamp((lt - 1) / 1))); maya.root.updateMatrixWorld(true); light(V(0.1, -1, 0.2).normalize(), 0.5);
      const hp = headW(); aim(cam, hp.clone().add(V(0.85, -0.25, 0.8)), hp.clone().add(V(0, -0.12, 0)), 36); hand(cam, 0.003, t);
      P.bubbles([...breath(t, hp.clone().add(V(0, 0, -0.08)), 24, 1.6)]);
      return { set: P, post: UW({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.01, maxblur: 0.012 } }), exposure: 1.5, fx: { vignette: 0.6 } };
    },
    "surface"(lt, s, t) {   // below the lights: a surface, bright, rippling... like the top of a pool
      base(t, { era: "night", dive: 0.5, lampsOn: 12, lampFrom: 9, surf: clamp(lt / 1.2) }); const hipY = -150 - lt * 2.0, dir = V(0, -1, 0);
      mayaSwim(t, V(0.1, hipY, SZ + 0.1), dir, V(0, 0, -1), { kick: 1 }); light(dir, 0.5);
      const k = ease(clamp(lt / s.dur)); aim(cam, V(0.5, hipY + 1.6, SZ + 1.0), V(0, -215, SZ), lerp(52, 44, k)); hand(cam, 0.005, t);
      P.bubbles(breath(t, headW(), 12));
      return { set: P, post: UW(), exposure: 1.35, fx: { vignette: 0.55 } };
    },
    "through"(lt, s, t) {   // down to it, fast; through; the world turns over; white
      const k = clamp(lt / s.dur), hipY = lerp(-200, -214.2, easeOut(k));
      base(t, { era: "night", dive: 0.3, lampsOn: 12, lampFrom: 9, surf: 1 }); mayaSwim(t, V(0, hipY, SZ), V(0, -1, 0), V(0, 0, -1), { kick: 1.4 });
      aim(cam, V(0.3, hipY + 1.4, SZ + 0.6), V(0, hipY - 6, SZ), 60); cam.rotateZ(Math.PI * ease(clamp((lt - s.dur * 0.55) / (s.dur * 0.45))));
      return { set: P, post: UW(), exposure: 1.3 + k, fx: { vignette: 0.5, flash: clamp((lt - (s.dur - 0.5)) / 0.4) * 0.9 } };
    },
    "up"(lt, s, t) {   // ...in the deep end. Of the same pool. She breaks the surface: daylight
      base(t, { era: "ruin" }); P.reel.visible = false; P.knot.visible = false; P.setRope([V(0, -300, 0), V(0, -301, 0)]);
      const k = easeOut(clamp(lt / 0.8)), hip = V(0.1, lerp(-5.2, DEEP_Y - 0.45, k), SZ + 0.3);
      hip.z = SH.z1 - 0.55; mayaRim(t, hip, V(0, 0, 1), { arms: k }); B.Head.rotation.x -= 0.25 * k;
      const hp = headW(); aim(cam, V(0.7, DEEP_Y + 0.62, SH.z1 + 1.3), hp.clone().add(V(0, -0.08, 0)), 38); hand(cam, 0.004, t);
      const drops = lt < 1.2 ? Array.from({ length: 60 }, (_, i) => { const a = clamp(lt * 1.6 - (i % 7) * 0.04); return [hp.clone().add(V(Math.sin(i * 5.1) * 0.4 * a, 0.3 + Math.cos(i * 2.3) * 0.2 + a * 0.6 - a * a * 1.5, Math.cos(i * 3.7) * 0.4 * a)), 0.008 + (i % 4) * 0.004]; }) : [];
      P.bubbles(drops);
      return { set: P, post: POST({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.006, maxblur: 0.012 } }), exposure: 1.0, fx: { vignette: 0.45, flash: clamp(1 - lt / 0.35) * 0.9 } };
    },
    "ruin"(lt, s, t) {   // the pool is dry. Leaves. The roof fell in. Only the deep end has water: one black square.
      base(t, { era: "ruin" }); P.reel.visible = false; P.knot.visible = false;
      const hip = V(0.1, DEEP_Y - 0.45, SH.z1 - 0.55); mayaRim(t, hip, V(0, 0, 1));
      const L15 = s.L("n15");
      if (lt < L15 - 0.1) { const k = ease(clamp(lt / (L15 - 0.1))); const hp = headW(); aim(cam, hp.clone().add(V(0.15, 0.3, -0.1)), V(lerp(-1, 4, k), lerp(-2.6, 7.5, k), lerp(8, 2.2, k)), 62); hand(cam, 0.004, t);   // her eyes: down the empty pool, up to the hole in the roof
        return { set: P, post: POST(), exposure: 1.0, fx: { vignette: 0.4 } }; }
      const k = ease(clamp((lt - L15) / (s.dur - L15))); cam.position.set(0.3, lerp(5.0, 7.2, k), SZ + 1.6); cam.up.set(0, 0, -1); cam.lookAt(V(0.1, DEEP_Y, SZ + 0.6)); cam.fov = lerp(70, 84, k); cam.updateProjectionMatrix(); cam.rotateZ(0.35 + k * 0.08);   // straight down: the black square in the empty pool
      return { set: P, post: POST(), exposure: 1.0, fx: { vignette: 0.45 } };
    },
    "poster"(lt, s, t) {   // on the wall: a missing poster, with her face. Missing since 1996.
      base(t, { era: "ruin" }); P.reel.visible = false; P.knot.visible = false; const pp = P.poster.position, L17 = s.L("n17");
      if (lt < L17 - 0.1) { const k = ease(clamp(lt / (L17 - 0.1))); aim(cam, pp.clone().add(V(lerp(2.6, 1.5, k), lerp(-0.1, 0, k), lerp(1.4, 0.6, k))), pp, 40); hand(cam, 0.003, t); return { set: P, post: POST({ dof: { focus: cam.position.distanceTo(pp), aperture: 0.006, maxblur: 0.012 } }), exposure: 1.05, fx: { vignette: 0.5 } }; }
      const k = ease(clamp((lt - L17) / (s.dur - L17))); const yr = pp.clone().add(V(0, -0.38, 0)); aim(cam, yr.clone().add(V(lerp(0.62, 0.48, k), 0.02, 0.0)), yr, 40);
      return { set: P, post: POST({ dof: { focus: cam.position.distanceTo(yr), aperture: 0.008, maxblur: 0.012 } }), exposure: 1.05, fx: { vignette: 0.55 }, state: { slams: [slam("1996.", s.t0 + L17 + 0.4, s.t1, "#ff4a4a", 1180, 130)] } };
    },
    "maya2"(lt, s, t) {   // she'd been down for two minutes
      base(t, { era: "ruin" }); P.reel.visible = false; P.knot.visible = false;
      const hip = V(SH.x0 + 0.55, DEEP_Y - 0.45, SZ + 0.4); mayaRim(t, hip, V(-1, 0, 0)); turnBone(B.Neck, V(0, 0, 1), -0.2); maya.root.updateMatrixWorld(true);
      const hp = headW(), k = ease(clamp(lt / s.dur)); aim(cam, hp.clone().add(V(lerp(-1.5, -1.25, k), lerp(0.4, 0.32, k), lerp(-0.55, -0.45, k))), hp.clone().add(V(0, -0.06, 0)), 30); hand(cam, 0.002, t);
      return { set: P, post: POST({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.01, maxblur: 0.014 } }), exposure: 1.0, fx: { vignette: 0.5 } };
    },
    "ripple"(lt, s, t) {   // behind her... the water moves
      const tM = word("n19", /^moved/i, s); base(t, { era: "ruin", ripple: clamp((lt - tM + 0.6) / 2.2) });
      P.reel.visible = false; P.knot.visible = false;
      const hip = V(SH.x0 + 0.55, DEEP_Y - 0.45, SZ + 0.4); mayaRim(t, hip, V(-1, 0, 0));
      const hp = headW(); aim(cam, hp.clone().add(V(-0.9, 2.0, 0.5)), V(0.5, DEEP_Y, SZ - 0.1), 50); hand(cam, 0.003, t);   // her face; the black water behind her
      return { set: P, post: POST({ dof: { focus: 2.2, aperture: 0.006, maxblur: 0.012 } }), exposure: 1.0, fx: { vignette: 0.55 } };
    },
    "prints"(lt, s, t) {   // wet prints on the dry tiles: out of the water, one after another, toward us. Something came up with her.
      base(t, { era: "ruin", ripple: 0.9 + lt * 0.05 }); P.reel.visible = false; P.knot.visible = false;
      const start = V(SH.x1 + 0.15, DEEP_Y + 0.004, SZ + 0.2);
      P.prints.forEach((m, i) => { const at = 0.35 + i * 0.36; m.visible = lt > at; const side = i % 2 ? 1 : -1; m.position.set(start.x + i * 0.32, DEEP_Y + 0.005, start.z + 0.25 + i * 0.12 + side * 0.12); m.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 + 0.35 + side * 0.15); m.scale.setScalar(1 + i * 0.02); m.material.opacity = 0.95 * clamp((lt - at) / 0.12) * (1 - clamp((lt - at - 6) / 3)); });
      const e01 = s.L("e01"), k = ease(clamp(lt / s.dur));
      if (lt < e01 - 0.2) { aim(cam, V(lerp(5.0, 4.6, k), DEEP_Y + 0.35, SZ + 1.4), V(SH.x1, DEEP_Y + 0.05, SZ + 0.6), 44); hand(cam, 0.003, t); }
      else { const u = ease(clamp((lt - e01 + 0.2) / (s.dur - e01))); aim(cam, V(lerp(2.5, 1.0, u), lerp(2.5, 7.0, u), SZ + lerp(5, 1, u)), V(0.8, DEEP_Y, SZ + 0.4), 60); }   // pulling up and away: the square, the trail of prints
      return { set: P, post: POST({ dof: { focus: cam.position.distanceTo(start), aperture: 0.005, maxblur: 0.01 } }), exposure: 1.0, fx: { vignette: 0.55, black: lt > s.dur - 0.5 ? clamp((lt - (s.dur - 0.5)) / 0.5) : 0 } };
    },
    "cta"(lt, s, t) {
      const L = s.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"], ["HORROR", "#ff4a4a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/racing/i, /puzzles/i, /sports/i, /horror/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => { maya.root.visible = false; P.prints.forEach((m) => (m.visible = false)); P.bubbles([]); P.reel.position.set(0.9, 0, -PL / 2 - 1.2); P.reel.rotation.set(0, 0, 0);
    if (["up", "ruin", "poster", "maya2", "ripple", "prints"].includes(sh.id)) P.setRope([V(0, -300, 0), V(0, -301, 0)]);   // no rope thirty years on
    const r = S[sh.id](lt, sh, t);
    if (r.set === P) { cam.updateMatrixWorld(true); const keep = { reel: P.reel.visible, knot: P.knot.visible }; P.update(t, P._last); Object.assign(P.reel, { visible: keep.reel }); P.knot.visible = keep.knot; }   // again, now the camera is where the shot put it (under water or not)
    return r; };
  route.sets = { P, cta };
  return route;
}
