// ONE TEAR. In Dry Creek it only rains when one man cries, and old Walt hasn't cried in three years: not since his
// wife June passed away. The wells dry up, the corn dies, the river turns to dust. The whole town tries to make him
// cry: the baker chops a hundred onions in front of him (the baker cries), the fiddler plays the saddest song ever
// written (half the town cries, Walt falls asleep), they hold a funeral for the sheriff's goldfish (everybody sobs,
// Walt brings snacks). "Sorry, folks. I don't think I can cry anymore." Then little Pip knocks on his door with a
// dusty box with June's name on it, found at the back of the general store: June's music box. It plays June's song.
// His chin wobbles; one single tear rolls down his cheek. The sky goes dark, and for the first time in three years
// it rains. The town dances in the street; Walt sits on his porch crying and laughing at once. Now every year on
// June's birthday Pip plays him the song, and Dry Creek has never been dry since.
// Flat drawn townsfolk (src/sets/paperfolk.js) in a real 3D valley town (src/sets/valley.js).
import * as THREE from "three";
import { createValley } from "../../sets/valley.js";
import { makeFolk, FOLK, townsfolk } from "../../sets/paperfolk.js";
import { createCta } from "../../sets/cta.js";
import { model, pbr, V, clamp, lerp, ease, aim, hand } from "../../sets/kit.js";

const W = 1080, H = 1920, TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const std = (color, roughness = 0.7, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });

export async function makeShots(renderer, tl) {
  const T = await createValley(renderer), cta = createCta(), cam = T.camera, Y = (x, z) => T.heightAt(x, z);
  T.scene.updateMatrixWorld(true);
  const at = (x, z, dy = 0) => V(x, Y(x, z) + dy, z);
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordAt = (sh, id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * frac; };

  // ------------------------------------------------------------------ the people
  const all = [];
  const mk = (s, o) => { const f = makeFolk(s, o); T.scene.add(f.group); f.group.visible = false; all.push(f); return f; };
  const walt = mk("walt"), waltHi = mk("walt", { res: 2.6 }), pip = mk("pip"), pipHi = mk("pip", { res: 1.8 });
  const baker = mk("baker"), fiddler = mk("fiddler"), sheriff = mk("sheriff"), clerk = mk("clerk"), mayor = mk("mayor");
  const crowd = Array.from({ length: 16 }, (_, i) => mk(townsfolk(i + 3), { res: 0.55 }));
  const mourner = (i) => ({ ...townsfolk(i + 40), top: ["#2a2a30", "#3a3440", "#2e3346"][i % 3], bottom: "#24242a", pattern: i % 2 ? "buttons" : "vest", patC: "#4a4a52" });
  const mourners = Array.from({ length: 9 }, (_, i) => mk(mourner(i), { res: 0.6 }));

  // ------------------------------------------------------------------ set dressing for the story
  const F = T.farm, porch = (x, z, y = 0.58) => F.localToWorld(V(x, y, z));   // Walt's porch, in house-local metres
  F.updateMatrixWorld(true);
  const dress = new THREE.Group(); T.scene.add(dress);
  const place = (o, p, ry = 0, s = 1) => { o.position.copy(p); o.rotation.y = ry; o.scale.setScalar(s); dress.add(o); return o; };
  const [board, onion, stool, bench, bench2, crate1, crate2, barrel, basket, lantern] = await Promise.all(["wooden_cutting_board", "yellow_onion", "wooden_stool_01", "painted_wooden_bench", "painted_wooden_bench", "wooden_crate_01", "wooden_crate_02", "Barrel_01", "wicker_basket_01", "Lantern_01"].map((id) => model(id)));
  // the onion table outside the bakery
  const BAK = V(-26, 0, -2.6);
  const table = new THREE.Group(); place(table, at(BAK.x, BAK.z));
  { const wood = pbr("brown_planks_09", [1, 1], { roughness: 0.85, ao: false }); wood.color = new THREE.Color(0xd8c4a8);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 0.9), wood); top.position.y = 0.78; top.castShadow = top.receiveShadow = true; table.add(top);
    for (const [x, z] of [[-1, -0.38], [1, -0.38], [-1, 0.38], [1, 0.38]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.76, 0.07), wood); l.position.set(x, 0.38, z); l.castShadow = true; table.add(l); } }
  board.position.set(-0.45, 0.815, 0.05); board.rotation.y = 0.1; table.add(board);
  const onions = []; { const r = (i) => ((Math.sin(i * 91.7) + 1) / 2);
    for (let i = 0; i < 22; i++) { const o = onion.clone(); const ring = i < 9 ? 0 : 1; o.position.set(0.35 + (r(i) - 0.5) * 0.5 * (1 + ring), 0.815 + ring * 0.05 + (i > 17 ? 0.09 : 0), (r(i + 7) - 0.5) * 0.45); o.rotation.set(r(i + 3) * 2, r(i + 5) * 6, 0); table.add(o); onions.push(o); }
    const bowl = basket.clone(); bowl.position.set(0.8, 0.815, -0.2); bowl.scale.setScalar(0.8); table.add(bowl); }
  place(stool, at(BAK.x + 1.25, BAK.z + 0.55), 0.3);
  // the stage benches for the fiddle concert
  place(bench, at(7.2, -17.2), 0, 1); place(bench2, at(11.2, -17.4), 0.05, 1);
  // the goldfish's grave by the church: a little mound, a stick cross, an empty fish bowl on a crate
  const GF = V(33.5, 0, -16.5), fishGrave = new THREE.Group(); place(fishGrave, at(GF.x, GF.z));
  { const soil = pbr("farm_soil", [1, 1], { roughness: 1, ao: false }); const mound = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 10, 0, TAU, 0, Math.PI / 2), soil); mound.scale.set(1, 0.32, 0.6); mound.receiveShadow = true; fishGrave.add(mound);
    const stick = std(0xd8b88a, 0.8); const a = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.26, 0.012), stick); a.position.set(0, 0.16, -0.12); const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.012), stick); b.position.set(0, 0.21, -0.12); a.castShadow = b.castShadow = true; fishGrave.add(a, b);
    const c = crate1.clone(); c.position.set(0.75, 0, -0.1); c.scale.setScalar(0.7); fishGrave.add(c);
    { const cv = document.createElement("canvas"); cv.width = 320; cv.height = 400; const g = cv.getContext("2d");   // a framed portrait of the goldfish, with a black ribbon
      g.fillStyle = "#3a2416"; g.fillRect(0, 0, 320, 400); g.fillStyle = "#cfe6ee"; g.fillRect(26, 26, 268, 348);
      g.lineWidth = 9; g.strokeStyle = "#1d1b1f"; g.lineJoin = "round"; g.fillStyle = "#f08a2a";
      g.beginPath(); g.ellipse(150, 210, 78, 52, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(222, 210); g.lineTo(282, 160); g.quadraticCurveTo(262, 210, 282, 260); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(130, 160); g.quadraticCurveTo(160, 118, 196, 168); g.fill(); g.stroke();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(108, 198, 15, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#1d1b1f"; g.beginPath(); g.arc(104, 198, 6, 0, 7); g.fill();
      g.lineWidth = 6; g.beginPath(); g.arc(92, 226, 9, 0.2, 2.6); g.stroke();
      g.fillStyle = "#1d1b1f"; g.beginPath(); g.moveTo(240, 0); g.lineTo(320, 0); g.lineTo(320, 80); g.closePath(); g.fill();
      g.font = "bold 40px 'DejaVu Serif', serif"; g.textAlign = "center"; g.fillText("BUBBLES", 160, 340);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const pic = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.025), [std(0x3a2416), std(0x3a2416), std(0x3a2416), std(0x3a2416), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.55 }), std(0x3a2416)]);
      pic.position.set(0.75, 0.53 + 0.2, -0.05); pic.rotation.x = -0.12; pic.castShadow = true; fishGrave.add(pic);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.36, 0.02), std(0x3a2416)); leg.position.set(0.75, 0.68, -0.16); leg.rotation.x = 0.4; fishGrave.add(leg); }
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), std([0xf4e05a, 0xe86a8a, 0xffffff][i % 3], 0.8)); f.position.set(-0.2 + i * 0.1, 0.06, 0.18 + (i % 2) * 0.05); fishGrave.add(f); } }
  // behind the general store: crates and a barrel where Pip found the box
  const BACK = V(-12.5, 0, -21.4);
  place(crate2, at(BACK.x - 0.95, BACK.z + 1.35), 0.25, 1.0); place(crate1.clone(), at(BACK.x + 0.85, BACK.z + 1.4), -0.2, 0.9); place(barrel, at(BACK.x + 1.7, BACK.z + 1.6), 0, 1);
  place(lantern, porch(1.4, 0.4).add(V(0, 0, 0)), 0, 1);

  // June's music box: a little wooden box with a lid that opens, a brass comb and drum, a tiny dancer, a crank
  const mbox = new THREE.Group(); dress.add(mbox); mbox.visible = false;
  const mlid = new THREE.Group();
  { const wood = pbr("oak_veneer_01", [0.3, 0.3], { roughness: 1.0, ao: false, envMapIntensity: 0.6 }); wood.color = new THREE.Color(0x9a6040); const brass = std(0xd4a84a, 0.28, { metalness: 0.9 }), velvet = std(0x8a1e2a, 0.95);
    const W0 = 0.2, D0 = 0.14, H0 = 0.085;
    const base = new THREE.Mesh(new THREE.BoxGeometry(W0, H0, D0), wood); base.position.y = H0 / 2; base.castShadow = base.receiveShadow = true; mbox.add(base);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(W0 - 0.02, 0.004, D0 - 0.02), velvet); inner.position.y = H0 + 0.001; mbox.add(inner);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 16), brass); drum.rotation.z = Math.PI / 2; drum.position.set(-0.04, H0 + 0.016, -0.03); mbox.add(drum);
    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.004, 0.03), brass); comb.position.set(-0.04, H0 + 0.02, 0.0); mbox.add(comb);
    const dancer = new THREE.Group(); dancer.position.set(0.045, H0 + 0.004, 0.01); mbox.add(dancer); mbox.userData.dancer = dancer;
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.022, 16), std(0xf4c8d4, 0.6)); skirt.position.y = 0.03; dancer.add(skirt);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.022, 8), std(0xf4c8d4, 0.6)); body.position.y = 0.05; dancer.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 12, 8), std(0xf6f4ef, 0.5)); head.position.y = 0.066; dancer.add(head);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.02, 6), brass); pole.position.y = 0.01; dancer.add(pole);
    const crank = new THREE.Group(); crank.position.set(W0 / 2 + 0.004, H0 * 0.45, 0); mbox.add(crank); mbox.userData.crank = crank;
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.016, 8), brass); ax.rotation.z = Math.PI / 2; ax.position.x = 0.008; crank.add(ax);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.03, 0.004), brass); arm.position.set(0.016, 0.012, 0); crank.add(arm);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), wood); knob.position.set(0.02, 0.026, 0); crank.add(knob);
    mlid.position.set(0, H0, -D0 / 2); mbox.add(mlid);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(W0 + 0.004, 0.02, D0 + 0.004), wood); lid.position.set(0, 0.01, D0 / 2); lid.castShadow = true; mlid.add(lid);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(W0 - 0.03, D0 - 0.03), std(0xc8ccd0, 0.05, { metalness: 1 })); mirror.rotation.x = Math.PI / 2; mirror.position.set(0, -0.0005, D0 / 2); mlid.add(mirror);
    // "JUNE" painted on the lid, and dust on top
    const c = document.createElement("canvas"); c.width = 512; c.height = 360; const g = c.getContext("2d");
    g.fillStyle = "#6a3a22"; g.fillRect(0, 0, 512, 360); g.strokeStyle = "#d4a84a"; g.lineWidth = 10; g.strokeRect(24, 24, 464, 312);
    g.fillStyle = "#f2e2b8"; g.font = "italic bold 120px 'DejaVu Serif', serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("June", 256, 185);
    const dustC = document.createElement("canvas"); dustC.width = 512; dustC.height = 360; const dg = dustC.getContext("2d");
    for (let i = 0; i < 2600; i++) { const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 512, y = (Math.sin(i * 78.233) * 12543.21 % 1 + 1) % 1 * 360; dg.fillStyle = `rgba(200,190,170,${0.15 + ((i * 7) % 10) / 30})`; dg.fillRect(x, y, 3, 3); }
    const lidTex = new THREE.CanvasTexture(c); lidTex.colorSpace = THREE.SRGBColorSpace;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W0, D0), new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.5 })); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.0205, D0 / 2); mlid.add(top);
    const dustT = new THREE.CanvasTexture(dustC); dustT.colorSpace = THREE.SRGBColorSpace;
    const dust = new THREE.Mesh(new THREE.PlaneGeometry(W0, D0), new THREE.MeshStandardMaterial({ map: dustT, transparent: true, roughness: 1, depthWrite: false })); dust.rotation.x = -Math.PI / 2; dust.position.set(0, 0.021, D0 / 2); mlid.add(dust); mbox.userData.dust = dust;
  }
  const works = []; mbox.traverse((o) => o.isMesh && o.parent === mbox && o.position.y > 0.088 && works.push(o));
  const setBox = (p, ry, open, spin, s = 1, dusty = 0) => { mbox.visible = true; works.forEach((o) => (o.visible = open > 0.15)); mbox.position.copy(p); mbox.rotation.y = ry; mbox.scale.setScalar(s); mlid.rotation.x = -open * 1.75; mbox.userData.dancer.rotation.y = spin * 6; mbox.userData.dancer.visible = open > 0.6; mbox.userData.crank.rotation.x = spin * 9; mbox.userData.dust.material.opacity = dusty; };

  const chair = T.props.chair; chair.position.copy(porch(-1.15, 1.35)); chair.rotation.y = F.rotation.y; chair.scale.setScalar(1);
  const SEAT = () => porch(-1.15, 1.7);
  // ------------------------------------------------------------------ helpers
  let tt = 0, queue = [], draws = [];
  const P = (c, o) => { if (o.pos) c.group.position.copy(o.pos); queue.push([c, { t: tt, ...o }]); return c; };
  const toScreen = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const dof = (focus, aperture = 0.0009, maxblur = 0.011) => ({ dof: { focus, aperture, maxblur } });
  const dofTo = (v, aperture = 0.0009, maxblur = 0.011) => dof(cam.position.distanceTo(v), aperture, maxblur);
  const head = (c) => c.group.position.clone().add(V(0, c.spec.h - c.spec.headR * 0.9, 0));
  const zzz = (c, lt) => draws.push((g) => { const [x, y] = toScreen(head(c).add(V(0.22, -0.05, 0))); g.save(); g.font = "400 64px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.lineJoin = "round";
    for (let i = 0; i < 3; i++) { const k = ((lt * 0.6 + i / 3) % 1), s = 0.6 + k * 0.7; g.globalAlpha = Math.sin(k * Math.PI); g.lineWidth = 10; g.strokeStyle = "#1d1b1f"; g.font = `400 ${80 * s}px 'Luckiest Guy', Nunito`; g.strokeText("Z", x + k * 70 + Math.sin(k * 6) * 10, y - k * 160); g.fillStyle = "#ffffff"; g.fillText("Z", x + k * 70 + Math.sin(k * 6) * 10, y - k * 160); } g.restore(); });
  const notes = (p, lt, k = 1) => draws.push((g) => { const [x, y] = toScreen(p); g.save(); g.textAlign = "center"; g.lineJoin = "round";
    for (let i = 0; i < 5; i++) { const u = ((lt * 0.42 + i / 5) % 1), s = 0.7 + u * 0.6; g.globalAlpha = Math.sin(u * Math.PI) * k; g.font = `900 ${64 * s}px 'DejaVu Sans', sans-serif`; const nx = x + Math.sin(u * 5 + i * 2) * 120 + (i - 2) * 30, ny = y - u * 420;
      g.lineWidth = 8; g.strokeStyle = "#1d1b1f"; g.strokeText(i % 2 ? "♪" : "♫", nx, ny); g.fillStyle = "#fff6dc"; g.fillText(i % 2 ? "♪" : "♫", nx, ny); } g.restore(); });
  // the lightning: a flash on the light and the sky
  const lightning = (lt, times) => { let f = 0; for (const s of times) { const d = lt - s; if (d >= 0 && d < 0.6) f = Math.max(f, (d < 0.08 ? 1 : d < 0.16 ? 0.25 : d < 0.24 ? 0.9 : Math.exp(-(d - 0.24) * 9) * 0.8)); } T.flash.intensity = f * 6; return f; };
  const mournRow = (cry, lt = 0) => mourners.slice(0, 7).forEach((c, i) => P(c, { pos: at(GF.x - 1.9 + i * 0.62 + (i % 2) * 0.1, GF.z - 1.55 - (i % 2) * 0.55), expr: cry ? "cry" : "sad", tears: cry ? 0.7 + (i % 3) * 0.15 : 0, bounce: cry ? Math.abs(Math.sin(lt * 9 + i)) * 0.02 : 0, props: cry && i % 3 === 1 ? { A: "hanky" } : {}, armA: cry && i % 3 === 1 ? [2.4, 1.8] : null }));
  const crowdPose = (list, o = {}) => list.forEach(([c, x, z, extra]) => P(c, { pos: at(x, z), expr: "neutral", ...o, ...(extra || {}) }));

  // ------------------------------------------------------------------ the shots
  const STREET_W = V(-12.4, 0, -1.1);
  const SH = {
    // 1. In Dry Creek, it only rains when one man cries.
    hook(lt, s) {
      T.setMood("sun"); T.focus(-13, -2, 22); T.drawDays(1095);
      const k = ease(clamp(lt / s.dur));
      P(walt, { pos: at(STREET_W.x, STREET_W.z), expr: "neutral", look: [0, 0.1] });
      crowdPose([[crowd[0], -18.5, -3.4], [crowd[1], -7.6, -2.2, { look: [-0.4, 0] }], [crowd[4], -21.5, 1.8], [clerk, -16.6, -5.4, { pos: V(-16.6, 0.45, -5.6) }], [crowd[2], -4.8, 2.6, { expr: "bored" }]]);
      aim(cam, V(lerp(-11.2, -11.6, k), 0.62, lerp(5.4, 4.6, k)), V(-12.9, 1.65, -3), 40);
      return { post: dofTo(head(walt), 0.0011), fx: { vignette: 0.3 } };
    },
    // 2. And he hasn't cried in three years. (the board on the store porch)
    hook2(lt, s) {
      T.setMood("sun"); T.focus(-16, -4, 15); T.drawDays(1095);
      const k = ease(clamp(lt / s.dur)), B = V(-17.6, 2.25, -4.3);
      P(clerk, { pos: V(-16.4, 0.45, -5.5), expr: "bored", look: [-0.6, 0.1] });
      P(walt, { pos: at(STREET_W.x, STREET_W.z), expr: "neutral" });
      aim(cam, V(lerp(-16.4, -17.0, k), lerp(1.6, 1.8, k), lerp(3.4, 2.3, k)), B.clone().add(V(0, -0.35, 0)), 40);
      return { post: dofTo(B, 0.0008) };
    },
    // 3. The wells dried up. The corn died. Even the river turned to dust.
    dry(lt, s) {
      T.setMood("sun"); const c1 = wordAt(s, "s1", /^corn/i, 0.33), c2 = wordAt(s, "s1", /^even/i, 0.66);
      if (lt < c1) {   // the well: the bucket comes up dry, dust pours out
        T.focus(3, -13, 12); const k = clamp(lt / c1), wl = T.well.position;
        T.well.userData.bucket.position.y = lerp(0.35, 1.25, ease(clamp(k * 1.6))); T.well.userData.rope.scale.y = lerp(1.6, 0.6, ease(clamp(k * 1.6)));
        P(crowd[5], { pos: at(wl.x + 1.5, wl.z + 0.6), expr: "sad", armA: [0.9, 0.6], look: [-0.5, 0.2] });
        aim(cam, V(wl.x + lerp(2.4, 2.1, k), wl.y + 1.35, wl.z + lerp(5.4, 4.8, k)), V(wl.x + 0.6, wl.y + 1.0, wl.z), 40);
        return { post: dofTo(V(wl.x, wl.y + 1, wl.z), 0.0012) };
      }
      T.well.userData.bucket.position.y = 1.0; T.well.userData.rope.scale.y = 1;
      if (lt < c2) {   // dead corn as far as you can see
        T.focus(-20, 40, 30); const k = clamp((lt - c1) / (c2 - c1));
        P(crowd[6], { pos: at(-20.5, 25.6), expr: "sad", look: [0.3, 0] });
        aim(cam, V(lerp(-18.2, -18.8, k), 1.1, 22.0), V(-22, 1.4, 32), 46);
        return { post: dofTo(at(-20.5, 25.6, 1.4), 0.0009) };
      }
      // the riverbed, cracked dry, under the old bridge
      T.focus(-55, 12, 20); const k = clamp((lt - c2) / (s.dur - c2));
      const RX = (z) => -58 + Math.sin(z * 0.025) * 7 + Math.sin(z * 0.061) * 2.5, px = RX(13) - 0.2, by = Y(px, 13);
      P(pip, { pos: at(px, 13), expr: "bored", props: { A: "bucket" }, look: [-0.2, -0.3] });
      aim(cam, V(px + lerp(1.6, 1.3, k), by + 2.3, lerp(19.5, 18.8, k)), V(px - 0.3, by + 0.75, 11.5), 42);
      return { post: dofTo(at(px, 13, 0.8), 0.0006) };
    },
    // 4. That man is Walt. He hasn't cried since his wife, June, passed away.
    walt(lt, s) {
      T.setMood("sun"); const c = wordAt(s, "s2", /^he$/i, 0.4);
      if (lt < c) {   // Walt on his porch, in the rocking chair
        T.focus(F.position.x, F.position.z, 20); const k = clamp(lt / c);
        const seat = SEAT(); P(walt, { pos: seat, sit: 0.45, expr: "neutral", look: [0.1, 0] });
        aim(cam, porch(lerp(-0.4, -0.7, k), lerp(7.4, 6.8, k), 1.45), porch(-1.0, 1.6, 1.4), 38);
        return { post: dofTo(seat.clone().add(V(0, 1, 0)), 0.0009) };
      }
      // the grave on the hill under the old tree
      const G = T.juneStone.getWorldPosition(new THREE.Vector3()); T.focus(G.x, G.z, 15); const k = clamp((lt - c) / (s.dur - c));
      P(walt, { pos: at(G.x + 0.95, G.z + 0.4), expr: "sad", hatOff: 1, props: { A: "flower" }, armA: [0.5, 0.4], look: [-0.5, -0.4] });
      const gy = Y(G.x + 0.95, G.z + 0.4);
      aim(cam, V(G.x + lerp(0.6, 0.5, k), gy + 1.2, G.z + lerp(4.3, 3.8, k)), V(G.x + 0.45, gy + 0.95, G.z + 0.2), 44);
      return { post: dofTo(head(walt), 0.001), fx: { vignette: 0.4 } };
    },
    // 5. So the whole town tried to make him cry. The baker chopped a hundred onions, right in front of him.
    onions(lt, s) {
      T.setMood("sun"); T.focus(BAK.x, BAK.z, 16); const k = ease(clamp(lt / s.dur)), chop = Math.abs(Math.sin(lt * 9));
      const bp = at(BAK.x - 0.6, BAK.z - 0.75), wp = at(BAK.x + 1.25, BAK.z + 0.75);
      P(baker, { pos: bp, expr: "determined", props: { B: "knife", A: "onion" }, armB: [0.9 + chop * 0.5, 0.9], armA: [0.6, 0.9], look: [0.6, -0.4] });
      P(walt, { pos: wp, sit: 0.5, expr: "neutral", look: [-0.6, 0] });
      crowdPose([[crowd[7], BAK.x - 3.6, BAK.z - 2.6, { expr: "look", look: [0.5, 0] }], [crowd[8], BAK.x + 3.6, BAK.z - 2.3, { expr: "look", look: [-0.5, 0] }], [crowd[3], BAK.x - 2.4, BAK.z - 3.6], [mayor, BAK.x + 0.9, BAK.z - 3.4, { expr: "determined" }]]);
      onions.forEach((o, i) => (o.visible = i < 22 - Math.floor(k * 8)));
      aim(cam, V(BAK.x + lerp(0.5, 0.25, k), 1.25, BAK.z + lerp(7.6, 6.6, k)), V(BAK.x + 0.3, 1.0, BAK.z - 0.3), 40);
      return { post: dofTo(V(BAK.x + 0.4, 1.1, BAK.z), 0.0009) };
    },
    // 6. The baker cried. Walt didn't.
    onions2(lt, s) {
      T.setMood("sun"); T.focus(BAK.x, BAK.z, 16); const c = wordAt(s, "s4", /^walt/i, 0.5), chop = Math.abs(Math.sin(lt * 9));
      const bp = at(BAK.x - 0.6, BAK.z - 0.75), wp = at(BAK.x + 1.25, BAK.z + 0.75);
      P(baker, { pos: bp, expr: "cry", tears: clamp(lt / 0.6), props: { B: "knife", A: "hanky" }, armB: [0.5 + chop * 0.3, 0.9], armA: [2.3, 1.9], tilt: Math.sin(lt * 14) * 0.04 });
      P(walt, { pos: wp, sit: 0.5, expr: "neutral", look: [-0.2, 0] });
      onions.forEach((o, i) => (o.visible = i < 14));
      crowdPose([[crowd[7], BAK.x - 3.6, BAK.z - 2.6, { expr: "cry", tears: 0.7 }], [crowd[8], BAK.x + 3.6, BAK.z - 2.3, { expr: "sad", tears: 0.4 }]]);
      if (lt < c) { aim(cam, V(BAK.x - 0.45, 1.5, BAK.z + 2.4), V(BAK.x - 0.6, 1.45, BAK.z - 0.75), 38); return { post: dofTo(head(baker), 0.0011) }; }
      aim(cam, V(BAK.x + 1.15, 1.1, BAK.z + 3.4), V(BAK.x + 1.25, 1.15, BAK.z + 0.75), 36);
      return { post: dofTo(head(walt), 0.0012) };
    },
    // 7. The fiddler played the saddest song ever written.
    fiddle(lt, s) {
      T.setMood("sun"); T.focus(9, -20, 18); const k = ease(clamp(lt / s.dur)), top = T.stage.userData.top, S = T.stage.position;
      P(fiddler, { pos: V(S.x - 0.4, S.y + top, S.z + 0.6), expr: "sad", props: { A: "fiddle", B: "bow" }, armA: [1.9, 1.9], armB: [1.1 + Math.sin(lt * 4) * 0.3, 0.6], tilt: Math.sin(lt * 2) * 0.08, look: [0, -0.3] });
      crowdPose([[crowd[9], 6.6, -17.6], [crowd[10], 8.0, -17.3], [crowd[12], 7.2, -16.2], [sheriff, 5.4, -16.6]], { look: [0, 0.2] });
      P(walt, { pos: at(11.0, -17.1), sit: 0.45, expr: "neutral", look: [0, 0.2] });
      aim(cam, V(lerp(9.3, 9.0, k), 1.45, lerp(-17.6, -18.6, k)), V(S.x - 0.35, 2.15, S.z), 40);
      return { post: dofTo(V(S.x - 0.4, S.y + top + 1.3, S.z + 0.6), 0.0008) };
    },
    // 8. Half the town cried. Walt fell asleep.
    fiddle2(lt, s) {
      T.setMood("sun"); T.focus(9, -20, 18); const c = wordAt(s, "s6", /^walt/i, 0.5), top = T.stage.userData.top, S = T.stage.position;
      P(fiddler, { pos: V(S.x - 0.4, S.y + top, S.z + 0.6), expr: "cry", tears: 1, props: { A: "fiddle", B: "bow" }, armA: [1.9, 1.9], armB: [1.1 + Math.sin(lt * 4) * 0.3, 0.6] });
      crowdPose([[crowd[9], 6.6, -17.6, { expr: "cry", tears: 1, props: { A: "hanky" }, armA: [2.4, 1.8] }], [crowd[10], 8.0, -17.3, { expr: "cry", tears: 0.8 }], 
        [crowd[12], 7.2, -16.2, { expr: "cry", tears: 1, bounce: Math.abs(Math.sin(lt * 9)) * 0.02 }], [sheriff, 5.4, -16.6, { expr: "cry", tears: 1, props: { A: "hanky" }, armA: [2.4, 1.8] }]]);
      const sleep = lt > c - 0.2;
      P(walt, { pos: at(11.0, -17.1), sit: 0.45, expr: sleep ? "sleepy" : "neutral", tilt: sleep ? 0.18 : 0, blink: !sleep });
      if (lt < c) { aim(cam, V(7.4, 1.25, -12.9), V(7.0, 1.3, -17), 42); return { post: dofTo(V(6.8, 1.4, -17.3), 0.001) }; }
      if (sleep) zzz(walt, lt);
      aim(cam, V(11.3, 1.0, -14.2), V(11.0, 1.05, -17.1), 36);
      return { post: dofTo(head(walt), 0.0013) };
    },
    // 9. They even held a funeral for the sheriff's goldfish.
    funeral(lt, s) {
      T.setMood("sun"); T.focus(GF.x, GF.z, 15); const k = ease(clamp(lt / s.dur));
      const gy = Y(GF.x, GF.z);
      P(sheriff, { pos: at(GF.x - 0.6, GF.z - 0.45), expr: "sad", hatOff: 1, props: { A: "hanky" }, armA: [0.5, 0.6], look: [0.3, -0.6] });
      P(mayor, { pos: at(GF.x + 0.5, GF.z - 0.75), expr: "sad", hatOff: 1, props: { B: "paper" }, armB: [1.0, 1.1], look: [0, -0.3] });
      mournRow(0);
      aim(cam, V(GF.x + lerp(0.25, 0.1, k), gy + 1.05, GF.z + lerp(5.8, 5.0, k)), V(GF.x + 0.1, gy + 0.9, GF.z - 1.2), 44);
      return { post: dofTo(at(GF.x - 0.2, GF.z - 0.4, 0.9), 0.0008), fx: { vignette: 0.4 } };
    },
    // 10. Everybody sobbed. Walt brought snacks.
    funeral2(lt, s) {
      T.setMood("sun"); T.focus(GF.x, GF.z, 15); const c = wordAt(s, "s8", /^walt/i, 0.5);
      const gy = Y(GF.x, GF.z);
      P(sheriff, { pos: at(GF.x - 0.6, GF.z - 0.45), expr: "cry", tears: 1, hatOff: 1, props: { A: "hanky" }, armA: [2.4, 1.8], bounce: Math.abs(Math.sin(lt * 10)) * 0.02 });
      P(mayor, { pos: at(GF.x + 0.5, GF.z - 0.75), expr: "cry", tears: 1, hatOff: 1, props: { A: "hanky" }, armA: [2.4, 1.8] });
      mournRow(1, lt);
      const eat = Math.sin(lt * 3) > 0.3, wx = GF.x + 1.5;
      P(walt, { pos: at(wx, GF.z + 0.35), expr: "neutral", props: { A: "popcorn" }, armA: [0.45, 0.9], armB: eat ? [2.0, 2.4] : [0.3, 0.8], talk: eat ? 0.6 : 0, look: [-0.6, 0] });
      if (lt < c) { aim(cam, V(GF.x - 0.45, gy + 1.15, GF.z + 3.0), V(GF.x - 0.5, gy + 1.15, GF.z - 0.6), 42); return { post: dofTo(head(sheriff), 0.001) }; }
      aim(cam, V(wx - 0.4, gy + 1.15, GF.z + 3.6), V(wx - 0.3, gy + 1.15, GF.z + 0.35), 40);
      return { post: dofTo(head(walt), 0.0012) };
    },
    // 11. Walt just smiled and said, sorry, folks. I don't think I can cry anymore.
    smiles(lt, s) {
      T.setMood("sun"); T.focus(-12, -1, 16); const k = ease(clamp(lt / s.dur));
      P(waltHi, { pos: at(STREET_W.x, STREET_W.z), expr: lt > 1.0 ? "smile" : "neutral", talk: lt > 1.4 && lt < s.dur - 0.6 ? 0.7 : 0, look: [0, -0.1] });
      crowdPose([[baker, -14.6, -2.4, { expr: "sad" }], [sheriff, -10.0, -2.6, { expr: "sad" }], [fiddler, -15.6, -3.6, { expr: "worried", props: { A: "fiddle" }, armA: [0.5, 1.4] }], [mayor, -9.2, -3.9, { expr: "worried" }]]);
      aim(cam, V(STREET_W.x + 0.3, 1.45, STREET_W.z + lerp(3.4, 2.7, k)), V(STREET_W.x, 1.45, STREET_W.z), 36);
      return { post: dofTo(head(waltHi), 0.0013) };
    },
    // 12. Then a little girl named Pip knocked on his door. (golden hour at the farm)
    pip(lt, s) {
      T.setMood("gold"); T.focus(F.position.x, F.position.z, 18); const k = clamp(lt / s.dur);
      // across the yard, up the steps, to the door
      const A = porch(1.2, 7.0, 0), B = porch(0.35, 4.1, 0), C = porch(0.35, 1.1), walkK = clamp(k / 0.6), knock = k > 0.66;
      const p = walkK < 0.7 ? A.clone().lerp(B, walkK / 0.7) : B.clone().lerp(C, (walkK - 0.7) / 0.3);
      P(pip, { pos: p, walk: walkK * 7, amt: walkK < 1 ? 1 : 0, expr: "determined", props: { A: "junebox" }, armA: [0.7, 1.1], armB: knock ? [2.2 + Math.abs(Math.sin(lt * 12)) * 0.3, 1.2] : null, dir: -1 });
      aim(cam, porch(lerp(3.6, 3.2, k), 8.4, 0.9), porch(0.4, 1.8, 1.4), 40);
      return { post: dofTo(head(pip), 0.0009), fx: { vignette: 0.35 } };
    },
    // 13. She was holding a dusty old box with June's name on it.
    box(lt, s) {
      T.setMood("gold"); T.focus(F.position.x, F.position.z, 12); const k = ease(clamp(lt / s.dur));
      const pp = porch(0.35, 1.3), wp = porch(-0.3, 0.35);
      P(waltHi, { pos: wp, expr: "surprised", look: [0.4, -0.6] });
      P(pipHi, { pos: pp, expr: "smile", look: [-0.6, 0.6], armA: [0.75, 1.3], armB: [0.75, 1.3] });
      const bx = pp.clone().add(V(0, 0.5, 0)).add(F.localToWorld(V(0, 0, 1)).sub(F.position).normalize().multiplyScalar(0.12));
      setBox(bx, F.rotation.y, 0, 0, 1, 1);
      aim(cam, porch(lerp(0.75, 0.55, k), lerp(3.7, 3.25, k), 1.75), porch(0.1, 0.9, 1.68), 38);
      return { post: dofTo(bx, 0.0016, 0.013) };
    },
    // 14. She'd found it at the back of the general store.
    found(lt, s) {
      T.setMood("sun"); T.focus(BACK.x, BACK.z, 12); const k = ease(clamp(lt / s.dur));
      const pp = at(BACK.x - 0.1, BACK.z + 0.9), lift = sm(0.25, 0.6, k);
      P(pip, { pos: pp, expr: lift > 0.5 ? "surprised" : "look", crouch: 1 - lift, props: { A: "junebox" }, armA: [lerp(0.35, 1.15, lift), lerp(0.7, 1.3, lift)], armB: [lerp(0.35, 1.1, lift), lerp(0.7, 1.4, lift)], look: [0, -0.6 + lift * 0.8] });
      T.dust.update(tt, cam, 1);
      aim(cam, V(BACK.x + lerp(0.5, 0.25, k), 1.0, BACK.z - lerp(3.4, 2.7, k)), V(BACK.x - 0.05, 0.75, BACK.z + 1.0), 42);
      return { post: dofTo(head(pip), 0.0011), exposure: 0.92, fx: { vignette: 0.45 } };
    },
    // 15. Inside was a music box. Pip wound it up, and it played June's song.
    song(lt, s) {
      T.setMood("gold"); T.focus(F.position.x, F.position.z, 12); const c = wordAt(s, "s13", /^pip/i, 0.4), c2 = wordAt(s, "s13", /^played/i, 0.7);
      const bx = porch(0.2, 1.7, 0.58 + 0.0);
      const open = ease(clamp(lt / 0.9)), spin = lt > c ? (lt - c) : 0;
      setBox(bx, F.rotation.y + 0.35, open, spin * (lt > c2 ? 1 : 0.4), 1, 0.4);
      if (lt < c2) {
        const k = ease(clamp(lt / c2));
        aim(cam, bx.clone().add(F.localToWorld(V(lerp(0.35, 0.28, k), 0, lerp(0.95, 0.8, k))).sub(F.position)).add(V(0, 0.3 - k * 0.06, 0)), bx.clone().add(V(0, 0.07, 0)), 30);
        if (lt > c) notes(bx.clone().add(V(0, 0.12, 0)), lt, clamp((lt - c) / 0.5));
        return { post: dofTo(bx.clone().add(V(0, 0.05, 0)), 0.0028, 0.014) };
      }
      const wp = porch(-0.2, 0.6), pp = porch(0.9, 1.6);
      P(walt, { pos: wp, expr: "surprised", look: [0.3, -0.6] }); P(pip, { pos: pp, crouch: 0.6, expr: "smile", look: [-0.6, -0.3] });
      notes(bx.clone().add(V(0, 0.12, 0)), lt);
      aim(cam, porch(1.25, 5.6, 1.5), porch(0.35, 1.2, 1.3), 40);
      return { post: dofTo(head(walt), 0.0009) };
    },
    // 16. Walt's chin started to wobble.
    chin(lt, s) {
      T.setMood("gold"); T.focus(F.position.x, F.position.z, 10); const k = ease(clamp(lt / s.dur)), wp = porch(-0.2, 0.6);
      P(waltHi, { pos: wp, expr: "wobble", wobble: sm(0.2, 1.2, lt), look: [0.1, -0.2] });
      aim(cam, porch(-0.15, lerp(2.5, 2.05, k), 2.05), head(waltHi).add(V(0, -0.1, 0)), 30);
      notes(porch(0.2, 1.7, 0.7), lt + 3, 0.4);
      return { post: dofTo(head(waltHi), 0.0016, 0.013), fx: { vignette: 0.45 } };
    },
    // 17. And one single tear rolled down his cheek.
    tear(lt, s) {
      T.setMood("gold"); T.focus(F.position.x, F.position.z, 10); const k = ease(clamp(lt / s.dur)), wp = porch(-0.2, 0.6);
      P(waltHi, { pos: wp, expr: "wobble", wobble: 0.6, drop: clamp((lt - 0.4) / (s.dur - 0.6)), look: [0.1, -0.2] });
      const hp = head(waltHi);
      aim(cam, hp.clone().add(F.localToWorld(V(0.05, 0, lerp(1.35, 1.1, k))).sub(F.position)).add(V(0, -0.03, 0)), hp.clone().add(V(0.02, -0.05, 0)), 28);
      return { post: dofTo(hp, 0.0018, 0.013), fx: { vignette: 0.5 } };
    },
    // 18. Then, the sky went dark.
    thunder(lt, s) {
      T.setMood("storm", { wet: 0, sunI: 0.35 }); T.focus(F.position.x, F.position.z, 25); const k = ease(clamp(lt / s.dur));
      const f = lightning(lt, [s.dur * 0.55]);
      P(walt, { pos: porch(-0.2, 0.6), expr: "surprised", look: [0.2, 1] }); P(pip, { pos: porch(0.9, 1.6), expr: "surprised", look: [-0.2, 1] });
      aim(cam, porch(lerp(6, 8, k), lerp(16, 20, k), 0.8), porch(-1, -6, lerp(6, 12, k)), 52);
      T.mill.userData.wheel.rotation.z = lt * 6;
      return { exposure: 0.95 + f * 0.6, post: dof(30, 0.0003, 0.006), fx: { vignette: 0.45 } };
    },
    // 19. And for the first time in three years, it rained.
    rain(lt, s) {
      const wet = sm(0.3, s.dur * 0.8, lt); T.setMood("storm", { wet }); T.focus(-16, -3, 15);
      T.drawDays(lt > s.dur * 0.62 ? 0 : 1095);
      const B = V(-17.6, 2.25, -4.3), flip = sm(s.dur * 0.5, s.dur * 0.62, lt);
      P(clerk, { pos: V(-16.4, 0.45, -5.5), expr: flip > 0.5 ? "laugh" : "surprised", armA: [lerp(0.3, 2.4, flip), 1.0], look: [-0.6, 0.4] });
      T.rain.update(tt, cam, 1);
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-17.2, -17.45, k), lerp(1.7, 1.75, k), lerp(3.3, 2.5, k)), B.clone().add(V(0, -0.3, 0)), 40);
      return { post: dofTo(B, 0.0008), exposure: 1.05 };
    },
    // 20. The whole town ran outside and danced in the street.
    town(lt, s) {
      T.setMood("storm", { wet: 1 }); T.focus(-6, 0, 22); const k = ease(clamp(lt / s.dur));
      const dancers = [[pip, -7.6, 2.4], [baker, -9.0, 0.6], [sheriff, -6.4, 0.2], [mayor, -8.2, -1.6], [fiddler, -10.2, -2.6], [clerk, -5.6, -2.4], ...crowd.slice(0, 9).map((c, i) => [c, -11.5 + (i % 4) * 1.6 + (i > 3 ? 0.8 : 0), -3.6 - Math.floor(i / 4) * 1.6])];
      dancers.forEach(([c, x, z], i) => { const ph = lt * 7 + i * 1.7, hop = Math.max(0, Math.sin(ph)) * 0.16;
        P(c, { pos: at(x + Math.sin(lt * 1.5 + i) * 0.3, z), bounce: hop, expr: i % 3 ? "laugh" : "happy", armA: [2.5 + Math.sin(ph) * 0.3, 0.3], armB: [2.5 + Math.cos(ph) * 0.3, 0.3], props: i === 3 ? { B: "umbrella" } : i === 1 ? { A: "hanky" } : {}, umbrella: 1, umbrellaC: "#c8323a", dir: Math.sin(ph * 0.5) > 0 ? 1 : -1 }); });
      T.rain.update(tt, cam, 1);
      aim(cam, V(lerp(-7.2, -7.8, k), lerp(2.2, 1.8, k), lerp(7.4, 6.6, k)), V(-8.0, 1.0, -2), 48);
      return { post: dofTo(at(-7.6, 2.4, 1), 0.0006), exposure: 1.05 };
    },
    // 21. And Walt sat on his porch, crying and laughing at the same time.
    laugh(lt, s) {
      T.setMood("storm", { wet: 1, sunI: 0.3 }); T.focus(F.position.x, F.position.z, 14); const k = ease(clamp(lt / s.dur));
      const seat = SEAT(); P(walt, { pos: seat, sit: 0.45, expr: "laugh", tears: 1, bounce: Math.abs(Math.sin(lt * 8)) * 0.015, look: [0, 0.2] });
      P(pip, { pos: porch(-0.15, 2.0), expr: "happy", props: { A: "junebox" }, armA: [0.7, 1.1] });
      T.rain.update(tt, cam, 1);
      aim(cam, porch(lerp(-0.6, -0.66, k), lerp(6.7, 6.0, k), 1.5), porch(-0.64, 1.8, 1.35), 38);
      return { post: dofTo(head(walt), 0.0011), exposure: 1.1 };
    },
    // 22. Now, every year on June's birthday, Pip plays him the song. (a year later: green)
    green(lt, s) {
      T.setMood("green"); const G = T.juneStone.getWorldPosition(new THREE.Vector3()); T.focus(G.x, G.z, 14); const k = ease(clamp(lt / s.dur));
      P(walt, { pos: at(G.x + 0.62, G.z - 0.1), expr: "smile", hatOff: 1, look: [-0.5, -0.3] });
      P(pip, { pos: at(G.x - 0.38, G.z + 0.6), crouch: 0.5, expr: "happy", look: [0.3, -0.3] });
      const bx = at(G.x + 0.15, G.z + 0.7); setBox(bx, 0.3, 1, lt, 1.4, 0); notes(bx.clone().add(V(0, 0.15, 0)), lt);
      const gy = Y(G.x + 0.2, G.z + 0.5); aim(cam, V(G.x + lerp(0.16, 0.12, k), gy + 1.25, G.z + lerp(3.2, 2.95, k)), V(G.x + 0.12, gy + 0.9, G.z + 0.2), 56);
      return { post: dofTo(head(walt), 0.0009) };
    },
    // 23. And Dry Creek has never been dry since. (tall green corn, the river running)
    corn(lt, s) {
      T.setMood("green"); T.focus(-20, 30, 40); T.drawDays(0); const k = ease(clamp(lt / s.dur)); T.grass.visible = false;
      P(pip, { pos: at(-6.5, 25.0), expr: "happy", armA: [2.5, 0.3], armB: [2.5, 0.3], bounce: Math.max(0, Math.sin(lt * 7)) * 0.1 });
      P(walt, { pos: at(-5.2, 24.6), expr: "smile" });
      aim(cam, V(lerp(-2, -4, k), lerp(1.4, 9, k), lerp(20.5, 14, k)), V(lerp(-6, -14, k), lerp(1.5, 2, k), lerp(26, 60, k)), 46);
      return { post: dof(lerp(5.5, 30, k), lerp(0.0009, 0.0002, k), 0.01) };
    },
    // 24. What's the one thing that would make you cry? Comment below.
    ask(lt, s) {
      T.setMood("green"); T.focus(F.position.x, F.position.z, 14); const k = ease(clamp(lt / s.dur));
      const seat = SEAT(); P(walt, { pos: seat, sit: 0.45, expr: "smile", armB: [2.4 + Math.sin(lt * 6) * 0.25, 0.4] });
      P(pip, { pos: porch(-0.1, 2.1), expr: "happy", armA: [2.5 + Math.sin(lt * 7) * 0.25, 0.4] });
      aim(cam, porch(lerp(-0.6, -0.66, k), lerp(6.7, 6.0, k), 1.5), porch(-0.64, 1.8, 1.35), 38);
      return { post: dofTo(head(walt), 0.001) };
    },
  };

  // ------------------------------------------------------------------ the ending card
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    const g = wt(a, /^free/i);
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["ARCADE", "#3dff7a"], ["PUZZLES", "#4fa8ff"], ["RACING", "#ff3df0"], ["STORY", "#ffcf4a"]], t17: a.t, tFree: g, genres: [0, 1, 2, 3].map((i) => g + 0.25 + i * 0.22), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }

  // captions sit low where the faces (the chin, the tear) are the whole point
  const CAPY = { onions2: 0.84, smiles: 0.82, box: 0.48, chin: 0.86, tear: 0.86, town: 0.86, green: 0.86 };
  const route = (sh, lt, t) => {
    if (sh.id === "cta") {
      const L = sh.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    }
    tt = t; queue = []; draws = []; mbox.visible = false; T.grass.visible = true; T.flash.intensity = 0; onions.forEach((o) => (o.visible = true));
    T.well.userData.bucket.position.y = 1.0; T.well.userData.rope.scale.y = 1; T.drawDays(1095);
    const o = (SH[sh.id] || SH.hook)(lt, sh, t) || {};
    all.forEach((c) => (c.group.visible = false));
    queue.forEach(([c, a]) => c.pose(a));
    all.forEach((c) => c.group.visible && c.face(cam, T.sunDir));
    if (!["rain", "town", "laugh"].includes(sh.id)) T.rain.update(t, cam, 0);
    T.dust.update(t, cam, T.mood === "sun" || T.mood === "gold" ? 0.8 : 0);
    if (sh.id !== "thunder") T.mill.userData.wheel.rotation.z = t * 1.2;
    const cut = clamp(1 - lt / 0.1), dr = draws.slice();
    return { set: T.set, exposure: o.exposure ?? 1, bloom: o.bloom, post: o.post || {}, fx: { grain: 0.018, vignette: 0.28, black: cut * 0.25, ...(o.fx || {}) },
      state: { capStyle: "story", capY: o.capY ?? H * (CAPY[sh.id] ?? 0.62), draw: dr.length ? (g) => dr.forEach((f) => f(g)) : null } };
  };
  route.sets = { T, cta, walt, pip };
  return route;
}
