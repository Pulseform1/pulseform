// Shared by the Dry Creek library films (ONE COMPUTER, THE MIDNIGHT PLAYER): the valley town outside, the library
// inside, one cast of paper folk who walk between the two (each person is moved into whichever scene the shot is in),
// the library's front (a LIBRARY sign, windows that glow at night, a padlock), the long line, and the frame routing.
import * as THREE from "three";
import { createValley } from "./valley.js";
import { createLibrary, RetroScreen, makeComputer } from "./library.js";
import { makeFolk, FOLK, townsfolk } from "./paperfolk.js";
import { createCta } from "./cta.js";
import { model, V, clamp, lerp, ease, aim, canvas, ctex } from "./kit.js";

export const W = 1080, H = 1920, TAU = Math.PI * 2;
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const std = (color, roughness = 0.7, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });

export async function makeWorld(renderer, tl, { lineN = 30, crowdN = 16 } = {}) {
  const [T, L] = await Promise.all([createValley(renderer), createLibrary(renderer)]);
  const cta = createCta(), Y = (x, z) => T.heightAt(x, z);
  T.scene.updateMatrixWorld(true);
  const at = (x, z, dy = 0) => V(x, Y(x, z) + dy, z);
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordAt = (sh, id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * frac; };

  // ------------------------------------------------------------------ the cast
  const all = [];
  const mk = (s, o) => { const f = makeFolk(s, o); f.group.visible = false; T.scene.add(f.group); all.push(f); return f; };
  const C = { walt: mk("walt"), waltHi: mk("walt", { res: 2.4 }), pip: mk("pip"), pipHi: mk("pip", { res: 1.8 }), baker: mk("baker"), sheriff: mk("sheriff"), mayor: mk("mayor"), mayorHi: mk("mayor", { res: 2 }),
    librarian: mk("librarian"), clerk: mk("clerk"), fiddler: mk("fiddler") };
  const crowd = Array.from({ length: crowdN }, (_, i) => mk(townsfolk(i + 3), { res: 0.6 }));
  const liners = Array.from({ length: lineN }, (_, i) => mk(townsfolk(i + 60), { res: 0.5 }));

  // ------------------------------------------------------------------ the library's front (the plain house on the north side)
  const LIB = V(-36.5, Y(-36.5, -7.5), -7.5), dress = new THREE.Group(); T.scene.add(dress);
  const libSign = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.82), new THREE.MeshStandardMaterial({ map: T.signTex("LIBRARY", { bg: "#2f3a5a", fg: "#f2e6c8", border: "#d8b04a", w: 1024, h: 256, px: 150 }), roughness: 0.85 }));
  libSign.position.set(LIB.x, LIB.y + 4.72, LIB.z + 0.03); dress.add(libSign);
  const sfr = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.95, 0.06), std(0xefe8d8, 0.7)); sfr.position.set(LIB.x, LIB.y + 4.72, LIB.z); dress.add(sfr);
  // a little hanging sign by the door with the hours
  const hoursC = canvas(512, 256), hg = hoursC.getContext("2d"); hg.fillStyle = "#efe6cf"; hg.fillRect(0, 0, 512, 256); hg.strokeStyle = "#2f3a5a"; hg.lineWidth = 12; hg.strokeRect(8, 8, 496, 240); hg.fillStyle = "#2f3a5a"; hg.textAlign = "center"; hg.font = "bold 64px 'DejaVu Serif', serif"; hg.fillText("OPEN", 256, 110); hg.font = "bold 40px 'DejaVu Serif', serif"; hg.fillText("9 AM - 5 PM", 256, 190);
  const hours = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshStandardMaterial({ map: ctex(hoursC), roughness: 0.85 })); hours.position.set(LIB.x - 1.15, LIB.y + 1.75, LIB.z + 0.27); dress.add(hours);
  // windows that glow blue at night (the computer screen inside)
  const glowM = new THREE.MeshBasicMaterial({ color: 0x6a90ff, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const libGlow = [-2, 2].map((x) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), glowM); m.position.set(LIB.x + x, LIB.y + 1.7, LIB.z + 0.16); m.renderOrder = -2; dress.add(m); return m; });
  const glowL = new THREE.PointLight(0x7a9aff, 0, 9, 1.6); glowL.position.set(LIB.x + 2, LIB.y + 2.9, LIB.z + 1.0); T.scene.add(glowL);
  // the padlock and chain on the door
  const padlock = new THREE.Group(); padlock.position.set(LIB.x + 0.36, LIB.y + 1.1, LIB.z + 0.34); padlock.visible = false; dress.add(padlock);
  { const brass = std(0xb8902a, 0.3, { metalness: 0.9 }), steel = std(0x8a8e94, 0.35, { metalness: 0.9 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.04), brass); body.position.y = -0.1; padlock.add(body);
    const sh = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 16, Math.PI), steel); sh.position.y = -0.055; padlock.add(sh);
    for (let i = 0; i < 9; i++) { const lk = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), steel); lk.position.set(-0.14 + i * 0.032, -0.02 + Math.sin(i / 8 * Math.PI) * -0.06, 0.0); lk.rotation.y = i % 2 ? Math.PI / 2 : 0; padlock.add(lk); }
    padlock.traverse((o) => o.isMesh && (o.castShadow = true)); }
  // the line: from the library porch, down the steps and east along the north side of the street
  const linePath = [V(LIB.x + 0.15, 0, LIB.z + 1.4), V(LIB.x + 0.15, 0, LIB.z + 3.7), V(LIB.x + 1.6, 0, LIB.z + 4.1), V(24, 0, LIB.z + 4.1)];
  const segs = []; let total = 0; for (let i = 0; i < linePath.length - 1; i++) { const d = linePath[i].distanceTo(linePath[i + 1]); segs.push([linePath[i], linePath[i + 1], total, d]); total += d; }
  const porchY = 0.48;   // the porch deck
  const onPorch = (p) => { const dz = p.z - LIB.z; return at(p.x, p.z, Math.abs(p.x - LIB.x) < 4 ? (dz < 2.8 ? porchY : dz < 3.5 ? lerp(porchY, 0, (dz - 2.8) / 0.7) : 0) : 0); };
  const linePos = (s) => { for (const [a, b, s0, d] of segs) if (s <= s0 + d) return onPorch(a.clone().lerp(b, (s - s0) / d)); const [, b] = segs[segs.length - 1]; return onPorch(b); };

  // ------------------------------------------------------------------ helpers
  let cur = T, tt = 0, queue = [], draws = [], tint = null;
  const scene = (s) => { cur = s; return s.camera; };
  const P = (c, o) => { if (o.pos) c.group.position.copy(o.pos); queue.push([c, { t: tt, ...(tint && o.tint === undefined ? { tint } : {}), ...o }]); return c; };
  const toScreen = (v) => { const p = v.clone().project(cur.camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const dof = (focus, aperture = 0.0009, maxblur = 0.011) => ({ dof: { focus, aperture, maxblur } });
  const dofTo = (v, aperture = 0.0009, maxblur = 0.011) => dof(cur.camera.position.distanceTo(v), aperture, maxblur);
  const head = (c) => c.group.position.clone().add(V(0, c.spec.h - c.spec.headR * 0.9, 0));
  const seatHead = (c, sit = 0.45) => c.group.position.clone().add(V(0, sit + c.spec.bh + c.spec.headR * 0.62, 0));
  const ink = (g, text, x, y, px, fill = "#ffffff", rot = 0, a = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.font = `400 ${px}px 'Luckiest Guy', Nunito`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.16; g.strokeStyle = "#1d1b1f"; g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore(); };
  const zzz = (c, lt, sit = 0) => draws.push((g) => { const [x, y] = toScreen((sit ? seatHead(c, sit) : head(c)).add(V(0.22, -0.05, 0)));
    for (let i = 0; i < 3; i++) { const k = ((lt * 0.6 + i / 3) % 1), s = 0.6 + k * 0.7; ink(g, "Z", x + k * 70 + Math.sin(k * 6) * 10, y - k * 160, 80 * s, "#ffffff", 0, Math.sin(k * Math.PI)); } });
  const bulb = (p, k) => draws.push((g) => { const [x, y] = toScreen(p); if (k <= 0) return; const s = 0.6 + 0.4 * ease(clamp(k * 2)); g.save(); g.translate(x, y - 40); g.scale(s, s); g.globalAlpha = clamp(k * 3); g.lineJoin = "round";
    g.shadowColor = "#fff2a0"; g.shadowBlur = 40; g.fillStyle = "#fff2a0"; g.beginPath(); g.arc(0, -40, 52, Math.PI * 0.78, Math.PI * 2.22); g.lineTo(18, 20); g.lineTo(-18, 20); g.closePath(); g.fill(); g.shadowBlur = 0; g.lineWidth = 9; g.strokeStyle = "#1d1b1f"; g.stroke();
    g.fillStyle = "#b8bcc2"; g.fillRect(-20, 22, 40, 26); g.strokeRect(-20, 22, 40, 26); g.beginPath(); g.moveTo(-20, 35); g.lineTo(20, 35); g.stroke();
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; g.beginPath(); g.moveTo(Math.cos(a) * 78, -40 + Math.sin(a) * 78); g.lineTo(Math.cos(a) * 104, -40 + Math.sin(a) * 104); g.stroke(); } g.restore(); });
  const confetti = (lt, k = 1) => draws.push((g) => { g.save(); for (let i = 0; i < 140; i++) { const r1 = (Math.sin(i * 12.9898) * 43758.5453) % 1, r2 = (Math.sin(i * 78.233) * 12543.2) % 1, x = Math.abs(r1) * W + Math.sin(lt * 2 + i) * 30, sp = 0.6 + Math.abs(r2), y = ((Math.abs(r2) * H * 1.2 + lt * 520 * sp) % (H + 80)) - 40;
    g.translate(x, y); g.rotate(lt * 5 * sp + i); g.globalAlpha = k; g.fillStyle = ["#ff3d5e", "#3de0ff", "#ffd23d", "#3dff7a", "#ffffff", "#ff3df0"][i % 6]; g.fillRect(-13, -7, 26, 14); g.setTransform(1, 0, 0, 1, 0, 0); } g.restore(); });
  const lines = (p, lt, k = 1, col = "#ffffff") => draws.push((g) => { const [x, y] = toScreen(p); g.save(); g.lineCap = "round"; for (let i = 0; i < 3; i++) { const u = ((lt * 0.8 + i / 3) % 1); g.globalAlpha = Math.sin(u * Math.PI) * k; g.lineWidth = 12; g.strokeStyle = "#1d1b1f";
    const path = () => { g.beginPath(); for (let j = 0; j <= 12; j++) { const yy = y - j * 14 - u * 90, xx = x + (i - 1) * 46 + Math.sin(j * 0.9 + lt * 6) * 10; j ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } }; path(); g.stroke(); g.lineWidth = 6; g.strokeStyle = col; path(); g.stroke(); } g.restore(); });

  // ------------------------------------------------------------------ the frame
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    const g = wt(a, /^free/i);
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["ARCADE", "#3dff7a"], ["PUZZLES", "#4fa8ff"], ["RACING", "#ff3df0"], ["STORY", "#ffcf4a"]], t17: a.t, tFree: g, genres: [0, 1, 2, 3].map((i) => g + 0.25 + i * 0.22), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const resets = [];
  function makeRoute(SH, { CAPY = {}, defaultShot = "hook" } = {}) {
    const route = (sh, lt, t) => {
      if (sh.id === "cta") {
        const Lr = sh.L("n91"), popK = clamp((lt - Lr) / 0.35) * clamp((Lr + 0.7 - lt) / 0.35);
        cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
        const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
        aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
        return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
      }
      tt = t; queue = []; draws = []; tint = null; cur = T; T.grass.visible = true; T.flash.intensity = 0; T.drawDays(0);
      glowM.opacity = 0; glowL.intensity = 0; padlock.visible = false; libSign.visible = true;
      const lib = { t, screenOn: 0, glow: 0, win: 0, cans: false, canSwing: 0, lampOn: 0 }; resets.forEach((f) => f());
      L.screen.draw({ mode: "off" });
      const o = (SH[sh.id] || SH[defaultShot])(lt, sh, t, lib) || {};
      all.forEach((c) => (c.group.visible = false));
      queue.forEach(([c, a]) => { if (c.group.parent !== cur.scene) cur.scene.add(c.group); c.pose(a); });
      all.forEach((c) => c.group.visible && c.face(cur.camera, cur.sunDir));
      if (cur === T) { T.rain.update(t, cur.camera, 0); T.dust.update(t, cur.camera, o.dust ?? (T.mood === "sun" || T.mood === "gold" ? 0.8 : 0)); T.mill.userData.wheel.rotation.z = t * 1.2; }
      else L.update(lib);
      const cut = clamp(1 - lt / 0.1), dr = draws.slice();
      return { set: cur.set, exposure: o.exposure ?? 1, bloom: o.bloom, post: o.post || {}, fx: { grain: 0.018, vignette: 0.28, black: cut * 0.25, ...(o.fx || {}) },
        state: { capStyle: "story", capY: o.capY ?? H * (CAPY[sh.id] ?? 0.62), draw: dr.length ? (g) => dr.forEach((f) => f(g)) : null } };
    };
    route.sets = { T, L, cta };
    return route;
  }
  return { T, L, cta, Y, at, line, wordAt, C, crowd, liners, all, mk, LIB, porchY, libSign, hours, padlock, onPorch, glow: (k) => { glowM.opacity = k; glowL.intensity = k * 14; }, linePos, lineLen: total,
    scene, P, toScreen, dof, dofTo, head, seatHead, ink, zzz, bulb, confetti, lines, makeRoute, onReset: (f) => resets.push(f), setTint: (c) => (tint = c), get cur() { return cur; }, get tt() { return tt; }, draw: (f) => draws.push(f),
    RetroScreen, makeComputer, dress, model };
}
