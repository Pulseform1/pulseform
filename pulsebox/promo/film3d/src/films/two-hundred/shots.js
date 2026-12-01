// 200 MPH: an ice cream truck doing two hundred miles an hour through the neon city, and Jay is hanging off the back.
// Ten minutes ago it was parked on his street playing that song; he ran out with his last five dollars, it took off,
// he grabbed the back, the driver hit the gas. Through the city, past the cops, through a red light that turned green
// just in time. Who drives like this? It stops; the window slides up: his grandma. A rocket pop: "You were slow
// today." Same time tomorrow? Faster.
import * as THREE from "three";
import { createStreet } from "../../sets/street.js";
import { createDriveway } from "../../sets/driveway.js";
import { makeIceCreamTruck, makeGrandma } from "../../sets/icecream.js";
import { createCta } from "../../sets/cta.js";
import { makeJay, pose } from "../../jay.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function shake(cam, amt, t) { cam.position.x += Math.sin(t * 61) * amt; cam.position.y += Math.cos(t * 53) * amt; }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LG = (px) => `400 ${px}px 'Luckiest Guy', sans-serif`;
function speedo(g, mph, x = W - 230, y = 400) {   // a dash dial, top right
  g.save(); g.translate(x, y); g.fillStyle = "rgba(10,10,20,.75)"; g.beginPath(); g.arc(0, 0, 170, 0, 7); g.fill(); g.strokeStyle = "#ffffff33"; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 135, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
  const k = clamp(mph / 220); g.strokeStyle = mph > 150 ? "#ff3a4a" : "#3dfff0"; g.beginPath(); g.arc(0, 0, 135, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * k)); g.stroke();
  g.font = "700 96px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(Math.round(mph), 0, 30); g.font = "700 34px 'Chakra Petch', sans-serif"; g.fillStyle = "#aab"; g.fillText("MPH", 0, 80); g.restore(); }

export function makeShots(renderer, tl) {
  const st = createStreet(), dw = createDriveway({ day: true }), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  st.jayCar.visible = false; st.truck.visible = false; dw.maya.root.visible = false; dw.ball.visible = false;
  const T1 = makeIceCreamTruck(), T2 = makeIceCreamTruck(); st.scene.add(T1.group); dw.scene.add(T2.group);
  const J1 = makeJay(); st.scene.add(J1.root); const J2 = dw.jay;
  const gma = makeGrandma(); st.scene.add(gma.root); renderer.localClippingEnabled = true;
  const sill = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.45); gma.root.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.clippingPlanes = [sill]; } });
  const warm = new THREE.PointLight(0xffd2a8, 0, 4, 1.6); warm.position.set(2.5, 2.2, 0.1); st.scene.add(warm);
  const JA = V(2.05, 0, 1.55), JYAW = Math.atan2(1.28 - 2.05, 0.3 - 1.55);
  const pop = new THREE.Group(); st.scene.add(pop); { const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 6), new THREE.MeshStandardMaterial({ color: 0xd8b890 })); stick.position.y = -0.1; pop.add(stick); [[0xe83a3a, 0], [0xffffff, 0.08], [0x3a6ae8, 0.16]].forEach(([c, y]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035 - y * 0.08, 0.04, 0.08, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); p.position.y = y; pop.add(p); }); }
  // Jay hanging off the back rail: hands on the rail, legs flapping out behind in the wind
  function hangOff(J, T, t, wind = 1) { T.group.updateMatrixWorld(true); const railW = T.rail.getWorldPosition(V(0, 0, 0)), back = V(0, 0, 1).applyQuaternion(T.group.quaternion);
    J.root.position.copy(railW).add(back.clone().multiplyScalar(0.18)).add(V(0, -1.95, 0)); J.root.rotation.set(0, T.group.rotation.y + Math.PI, 0); pose(J, "hang", t);
    J.J.spine.rotation.x = -0.9 * wind - Math.sin(t * 9) * 0.15 * wind; J.root.rotation.x = 0; for (const s of [-1, 1]) { J.J["hip" + s].rotation.x = -0.5 * wind + Math.sin(t * 14 + s * 2) * 0.5 * wind; J.J["knee" + s].rotation.x = 0.3 + Math.abs(Math.sin(t * 14 + s)) * 0.4; }
    J.J.head.rotation.x = -0.3; J.root.position.add(back.multiplyScalar(0.25 * wind)); }
  // the traffic light the truck runs (it goes green just in time)
  const light = new THREE.Group(); st.scene.add(light); { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6, 10), new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.6 })); pole.position.y = 3; light.add(pole); const arm = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.15, 0.15), pole.material); arm.position.set(-2.2, 5.9, 0); light.add(arm); const hous = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.4), new THREE.MeshStandardMaterial({ color: 0x14141a })); hous.position.set(-3.6, 5.5, 0); light.add(hous); }
  const lamps = [0xff2a2a, 0xffc82a, 0x2aff6a].map((c, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16), new THREE.MeshBasicMaterial({ color: c })); m.position.set(-3.6, 5.95 - i * 0.44, 0.21); light.add(m); return m; });
  const setLight = (i) => lamps.forEach((m, k) => m.material.color.setHex(k === i ? [0xff2a2a, 0xffc82a, 0x2aff6a][k] : 0x1a1a1a));
  const hud = (lt, mph) => (g) => speedo(g, mph);

  const S = {
    "hook"(lt, s, t) {   // the truck screaming down the neon street; Jay flapping off the back; 200 MPH
      st.update(t, { dist: t * 90, siren: 1 }); warm.intensity = 0; T1.group.position.set(0, 0, 0); T1.group.rotation.set(0, 0, 0); T1.set(t, { speed: 90, nitro: 0.6 }); hangOff(J1, T1, t, 1); gma.root.visible = false; light.visible = false; pop.visible = false;
      st.cops.forEach((c, i) => { c.position.set(i ? 2.2 : -2.2, 0, 14 + i * 6 + Math.sin(t + i) * 2); c.rotation.set(0, 0, 0); });
      const k = ease(clamp(lt / s.dur)); aim(st.camera, V(lerp(2.4, 1.6, k), lerp(2.6, 2.2, k), lerp(7.5, 5.8, k)), V(0, 1.3, 1.5), 56); shake(st.camera, 0.03, t);
      const mph = lerp(170, 200, clamp(lt / 1.6));
      return { set: st, fx: { vignette: 0.45, chroma: 0.15 }, state: { draw: hud(lt, mph), slams: [{ text: "200 MPH", t: wordT("h01", /^miles/i) - 0.3, until: wordT("h01", /^jay/i) - 0.1, color: "#ff3a4a", y: 1200, px: 160 }, { text: "HANGING ON", t: wordT("h01", /^hanging/i), color: "#ffe14a", y: 1200, px: 130 }] } };
    },
    "street"(lt, s, t) {   // ten minutes ago: parked, the song; Jay runs out with $5; it takes off; he grabs the back
      dw.update(t, {}); const L2 = s.L("n02"), L3 = s.L("n03"), tOff = wordT("n02", /^took/i) - s.t0, tGrab = wordT("n03", /^grabbed/i) - s.t0, tGas = wordT("n03", /^gas/i) - s.t0;
      const go = lt > tOff ? Math.pow(Math.max(0, lt - tOff), 2) * (lt > tGas ? 3 : 0.8) : 0; T2.group.position.set(-3 + go, 0, 14.3); T2.group.rotation.set(0, -Math.PI / 2, 0); T2.set(t, { speed: lt > tOff ? 20 : 0 });
      J2.root.visible = true;
      if (lt < tGrab) { const k = clamp((lt - L2 + 0.2) / (tGrab - L2 + 0.2)); T2.group.updateMatrixWorld(true); const back = T2.rail.getWorldPosition(V(0, 0, 0)).setY(0).add(V(-0.5, 0, 0)); J2.root.position.copy(lt < L2 ? V(0, 0, 3) : V(0, 0, 3).lerp(back, ease(k))); J2.root.rotation.set(0, lt < L2 ? Math.PI * 0.9 : Math.atan2(back.x, back.z - 3), 0); pose(J2, lt < L2 ? "stand" : "run", t, { phase: t * 12 }); if (lt > L2) { J2.J.shoulder1.rotation.set(-2.6, 0, 0.3); } }
      else hangOff(J2, T2, t, clamp((lt - tGrab) / 1.0));
      if (lt < L2) aim(dw.camera, V(4.5, 1.6, 9.5), V(-2.5, 1.5, 14), 50); else aim(dw.camera, V(J2.root.position.x - 2.5, 1.6, 8.2), V(J2.root.position.x + 1.0, 1.25, 14.0), 54);
      hand(dw.camera, lt > tGas ? 0.02 : 0.005, t);
      return { set: dw, fx: { vignette: 0.4 }, state: { slams: [{ text: "10 MINUTES AGO", t: s.t0 + s.lead, until: s.t0 + L2 - 0.2, color: "#ffffff", y: 520, px: 96 }, { text: "$5", t: wordT("n02", /^five/i), until: s.t0 + tOff, color: "#5ee08a", y: 520, px: 200 }, { text: "GAS.", t: s.t0 + tGas, color: "#ff3a4a", y: 520, px: 170 }] } };
    },
    "chase"(lt, s, t) {   // through the city, past the cops, through the red that turns green
      const L5 = s.L("n05"), tRed = wordT("n04", /^red/i) - s.t0, tGreen = wordT("n04", /^green/i) - s.t0;
      st.update(t, { dist: t * 95, siren: 1 }); warm.intensity = 0; T1.group.position.set(Math.sin(lt * 1.3) * 1.5, 0, 0); T1.group.rotation.set(0, -Math.cos(lt * 1.3) * 0.08, 0); T1.set(t, { speed: 95, nitro: lt > tGreen ? 1 : 0.3 }); hangOff(J1, T1, t, 1); gma.root.visible = false; pop.visible = false;
      const copsBack = clamp(lt / (tRed - 0.5)); st.cops.forEach((c, i) => { c.position.set(i ? 2.6 : -2.6, 0, lerp(-6 - i * 4, 18 + i * 8, copsBack)); c.rotation.set(0, (i ? 1 : -1) * 0.2 * (1 - copsBack), 0); });
      light.visible = lt > tRed - 1.6 && lt < tGreen + 1.5; const lz = lerp(-70, 12, clamp((lt - tRed + 1.6) / (tGreen - tRed + 2.4))); light.position.set(6.8, 0, lz); setLight(lt < tGreen - 0.15 ? 0 : 2);
      if (lt < tRed - 1.2) { aim(st.camera, V(-4.2, 1.2, -1.5), V(0, 1.4, 5), 60); }
      else if (lt < L5) { const j = T1.group.position; aim(st.camera, V(j.x - 2.2, 4.6, j.z + 8.5), V(j.x + 1.5, 3.5, j.z - 20), 58); }
      else { aim(st.camera, V(1.6, 2.2, 5.6), V(0, 1.4, 1.5), 50); }
      shake(st.camera, 0.035, t); const mph = 200 + Math.sin(lt * 2) * 6;
      return { set: st, fx: { vignette: 0.45, chroma: 0.12, flash: lt > tGreen ? clamp(1 - (lt - tGreen) / 0.2) * 0.2 : 0 }, state: { draw: hud(lt, mph), slams: [{ text: "PAST THE COPS", t: wordT("n04", /^cops/i) - 0.2, until: s.t0 + tRed - 0.05, color: "#4fa8ff", y: 1200, px: 110 }, { text: lt > tGreen ? "GREEN!" : "RED.", t: s.t0 + tRed, until: s.t0 + L5 - 0.1, color: lt > tGreen ? "#5ee08a" : "#ff3a4a", y: 1200, px: 170 }, { text: "WHO DRIVES LIKE THIS?", t: s.t0 + L5, color: "#ffe14a", y: 1200, px: 86 }] } };
    },
    "stop"(lt, s, t) {   // it stops; the window slides up; Grandma; a rocket pop; "you were slow today"
      const L7 = s.L("n07"), tW = wordT("n06", /^window/i) - s.t0, tG = wordT("n06", /^grandma/i) - s.t0, brake = clamp(lt / 0.8);
      st.update(t, { dist: 300 + (1 - Math.pow(1 - brake, 2)) * 30, siren: 0 }); warm.intensity = 5; st.cops.forEach((c) => c.position.set(0, -50, 0)); light.visible = false;
      T1.group.position.set(0, 0, 0); T1.group.rotation.set(brake < 1 ? 0.04 * Math.sin(brake * Math.PI) : 0, 0, 0); T1.set(t, { speed: 0, window: ease(clamp((lt - tW) / 0.7)) });
      J1.root.position.copy(JA); J1.root.rotation.set(0, JYAW, 0); pose(J1, "stand", t, { pitch: -0.15 }); J1.J.spine.rotation.z = Math.sin(t * 5) * 0.05;
      gma.root.visible = lt > tW; gma.root.position.set(1.3, 0.3, 0.3); gma.root.rotation.set(0, Math.PI / 2, 0); pose(gma, "stand", t, { pitch: 0.15 });
      pop.visible = lt > L7; if (pop.visible) { gma.J.shoulder1.rotation.set(-1.6, 0, 0); gma.J.elbow1.rotation.x = -0.1; gma.root.updateMatrixWorld(true); pop.position.copy(gma.J.hand1.getWorldPosition(V(0, 0, 0))).add(V(0, 0.08, 0)); }
      if (lt < tG - 0.3) aim(st.camera, V(4.6, 1.8, -1.2), V(1.4, 1.7, 0.6), 48); else { const k = ease(clamp((lt - tG + 0.3) / 1.2)); aim(st.camera, V(lerp(4.0, 3.4, k), lerp(1.8, 1.85, k), lerp(-1.0, -0.6, k)), V(1.45, 1.8, 0.55), lerp(46, 40, k)); }
      hand(st.camera, 0.004, t);
      return { set: st, fx: { vignette: 0.45 }, state: { slams: [{ text: "GRANDMA?!", t: s.t0 + tG, until: s.t0 + L7 - 0.1, color: "#ff8ac8", y: 520, px: 160 }, { text: "\"YOU WERE SLOW.\"", t: wordT("n07", /^slow/i) - 0.2, color: "#ffffff", y: 520, px: 96 }] } };
    },
    "twist"(lt, s, t) {   // "Same time tomorrow? Faster." She winks; the truck roars off with the flames
      const tF = wordT("n08", /^faster/i) - s.t0, gone = lt > tF + 0.3 ? Math.pow(lt - tF - 0.3, 2) * 18 : 0;
      st.update(t, { dist: 330 + gone * 0.2, siren: 0 }); warm.intensity = 5; st.cops.forEach((c) => c.position.set(0, -50, 0)); light.visible = false; pop.visible = true;
      T1.group.position.set(0, 0, -gone); T1.set(t, { speed: gone > 0 ? 90 : 0, window: 1, nitro: gone > 0 ? 1 : 0 }); gma.root.visible = true; gma.root.position.set(1.3, 0.3, 0.3 - gone); gma.root.rotation.set(0, Math.PI / 2, 0); pose(gma, "stand", t, { pitch: 0.15 });
      J1.root.position.copy(JA); J1.root.rotation.set(0, JYAW + (gone > 0 ? 0.5 : 0), 0); pose(J1, "stand", t, { pitch: -0.1 }); J1.J.shoulder1.rotation.set(-1.3, 0, 0); J1.J.elbow1.rotation.x = -1.4; J1.root.updateMatrixWorld(true); pop.position.copy(J1.J.hand1.getWorldPosition(V(0, 0, 0))).add(V(0, 0.08, 0));
      gma.J.head.rotation.z = lt > tF - 0.3 && lt < tF + 0.2 ? 0.2 : 0;
      if (lt < tF + 0.3) aim(st.camera, V(3.3, 1.9, -0.4), V(1.35, 1.9, 0.35), 36); else aim(st.camera, V(3.6, 1.7, 4.2), V(0, 1.2, -gone * 0.6 - 2), 54);
      hand(st.camera, 0.004, t); if (gone > 0) shake(st.camera, 0.02 * clamp(1 - (lt - tF - 0.3)), t);
      return { set: st, fx: { vignette: 0.45 }, state: { slams: [{ text: "SAME TIME TOMORROW?", t: s.t0 + s.lead, until: s.t0 + tF - 0.05, color: "#ffffff", y: 520, px: 86 }, { text: "FASTER.", t: s.t0 + tF, until: s.t0 + s.L("e01") - 0.2, color: "#ff3a4a", y: 520, px: 170 }] } };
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
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["RACING", "#ff3df0"], ["DRIVING", "#ff8a3a"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/racing/i, /driving/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { st, dw, cta };
  return route;
}
