// Shared by the drawn-people films set anywhere (THE SUBSTITUTE, THE PILOT): a cast of folk that can be moved into
// whichever 3D set the shot is in, the little ink doodles drawn over the frame (Z's, a light bulb, motion lines,
// confetti, hearts, sparkles), depth of field helpers, and the frame routing with the Pulsebox end card.
// sets: { name: setObject } where each set has scene, camera, sunDir (and bloom/post/exposure as the engine wants).
import * as THREE from "three";
import { makeFolk } from "./paperfolk.js";
import { createCta } from "./cta.js";
import { V, clamp, lerp, ease, aim } from "./kit.js";

export const W = 1080, H = 1920, TAU = Math.PI * 2;
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const std = (color, roughness = 0.7, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });

export function makeKit(tl, sets) {
  const cta = createCta();
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordAt = (sh, id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * frac; };
  const first = Object.values(sets)[0];
  const all = [];
  const mk = (s, o) => { const f = makeFolk(s, o); f.group.visible = false; first.scene.add(f.group); all.push(f); return f; };

  let cur = first, tt = 0, queue = [], draws = [], tint = null;
  const use = (s) => { cur = s; return s.camera; };
  const P = (c, o) => { if (o.pos) c.group.position.copy(o.pos); queue.push([c, { t: tt, ...(tint && o.tint === undefined ? { tint } : {}), ...o }]); return c; };
  const toScreen = (v) => { const p = v.clone().project(cur.camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const dof = (focus, aperture = 0.0009, maxblur = 0.011) => ({ dof: { focus, aperture, maxblur } });
  const dofTo = (v, aperture = 0.0009, maxblur = 0.011) => dof(cur.camera.position.distanceTo(v), aperture, maxblur);
  const head = (c) => c.group.position.clone().add(V(0, c.spec.h - c.spec.headR * 0.9, 0));
  const seatHead = (c, sit = 0.45) => c.group.position.clone().add(V(0, sit + c.spec.bh + c.spec.headR * 0.62, 0));
  const ink = (g, text, x, y, px, fill = "#ffffff", rot = 0, a = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.font = `400 ${px}px 'Luckiest Guy', Nunito`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.16; g.strokeStyle = "#1d1b1f"; g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore(); };
  const draw = (f) => draws.push(f);
  const zzz = (p, lt) => draw((g) => { const [x, y] = toScreen(p);
    for (let i = 0; i < 3; i++) { const k = ((lt * 0.6 + i / 3) % 1), s = 0.6 + k * 0.7; ink(g, "Z", x + k * 70 + Math.sin(k * 6) * 10, y - k * 160, 80 * s, "#ffffff", 0, Math.sin(k * Math.PI)); } });
  const bulb = (p, k) => draw((g) => { const [x, y] = toScreen(p); if (k <= 0) return; const s = 0.6 + 0.4 * ease(clamp(k * 2)); g.save(); g.translate(x, y - 40); g.scale(s, s); g.globalAlpha = clamp(k * 3); g.lineJoin = "round";
    g.shadowColor = "#fff2a0"; g.shadowBlur = 40; g.fillStyle = "#fff2a0"; g.beginPath(); g.arc(0, -40, 52, Math.PI * 0.78, Math.PI * 2.22); g.lineTo(18, 20); g.lineTo(-18, 20); g.closePath(); g.fill(); g.shadowBlur = 0; g.lineWidth = 9; g.strokeStyle = "#1d1b1f"; g.stroke();
    g.fillStyle = "#b8bcc2"; g.fillRect(-20, 22, 40, 26); g.strokeRect(-20, 22, 40, 26); g.beginPath(); g.moveTo(-20, 35); g.lineTo(20, 35); g.stroke();
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; g.beginPath(); g.moveTo(Math.cos(a) * 78, -40 + Math.sin(a) * 78); g.lineTo(Math.cos(a) * 104, -40 + Math.sin(a) * 104); g.stroke(); } g.restore(); });
  const confetti = (lt, k = 1) => draw((g) => { g.save(); for (let i = 0; i < 140; i++) { const r1 = (Math.sin(i * 12.9898) * 43758.5453) % 1, r2 = (Math.sin(i * 78.233) * 12543.2) % 1, x = Math.abs(r1) * W + Math.sin(lt * 2 + i) * 30, sp = 0.6 + Math.abs(r2), y = ((Math.abs(r2) * H * 1.2 + lt * 520 * sp) % (H + 80)) - 40;
    g.translate(x, y); g.rotate(lt * 5 * sp + i); g.globalAlpha = k; g.fillStyle = ["#ff3d5e", "#3de0ff", "#ffd23d", "#3dff7a", "#ffffff", "#ff3df0"][i % 6]; g.fillRect(-13, -7, 26, 14); g.setTransform(1, 0, 0, 1, 0, 0); } g.restore(); });
  const lines = (p, lt, k = 1, col = "#ffffff") => draw((g) => { const [x, y] = toScreen(p); g.save(); g.lineCap = "round"; for (let i = 0; i < 3; i++) { const u = ((lt * 0.8 + i / 3) % 1); g.globalAlpha = Math.sin(u * Math.PI) * k; g.lineWidth = 12; g.strokeStyle = "#1d1b1f";
    const path = () => { g.beginPath(); for (let j = 0; j <= 12; j++) { const yy = y - j * 14 - u * 90, xx = x + (i - 1) * 46 + Math.sin(j * 0.9 + lt * 6) * 10; j ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } }; path(); g.stroke(); g.lineWidth = 6; g.strokeStyle = col; path(); g.stroke(); } g.restore(); });
  // little ink bursts around a point (surprise lines), sparkles (a win), hearts, a sweat drop, question/exclamation marks
  const burst = (p, k, r0 = 90, col = "#ffd23d") => draw((g) => { if (k <= 0 || k >= 1) return; const [x, y] = toScreen(p); g.save(); g.lineCap = "round";
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, r1 = r0 + k * 60, r2 = r1 + 50 * Math.sin(k * Math.PI); g.globalAlpha = Math.sin(k * Math.PI); g.lineWidth = 13; g.strokeStyle = "#1d1b1f"; g.beginPath(); g.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); g.stroke(); g.lineWidth = 7; g.strokeStyle = col; g.stroke(); } g.restore(); });
  const sparkle = (p, lt, k = 1, spread = 160) => draw((g) => { const [x, y] = toScreen(p); g.save(); for (let i = 0; i < 7; i++) { const ph = (lt * 1.3 + i / 7) % 1, a = i * 2.4, r = spread * (0.5 + (i % 3) * 0.25), s = Math.sin(ph * Math.PI) * 26 * k;
    if (s < 1) continue; const cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r * 0.8; g.beginPath(); for (let j = 0; j < 8; j++) { const aa = j * Math.PI / 4, rr = j % 2 ? s * 0.35 : s; g.lineTo(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr); } g.closePath(); g.fillStyle = "#fff6b0"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#1d1b1f"; g.stroke(); } g.restore(); });
  const heart = (p, lt, k = 1) => draw((g) => { const [x, y] = toScreen(p); g.save(); for (let i = 0; i < 3; i++) { const ph = (lt * 0.5 + i / 3) % 1, s = (0.5 + ph * 0.6) * k; g.globalAlpha = Math.sin(ph * Math.PI) * k; g.save(); g.translate(x + (i - 1) * 60 + Math.sin(ph * 6 + i) * 14, y - ph * 200); g.scale(s, s);
    g.beginPath(); g.moveTo(0, 20); g.bezierCurveTo(-50, -10, -30, -50, 0, -26); g.bezierCurveTo(30, -50, 50, -10, 0, 20); g.fillStyle = "#ff5a7a"; g.fill(); g.lineWidth = 7; g.strokeStyle = "#1d1b1f"; g.stroke(); g.restore(); } g.restore(); });
  const mark = (p, text, k, fill = "#ffffff", px = 120) => draw((g) => { if (k <= 0) return; const [x, y] = toScreen(p); const s = ease(clamp(k * 3)); ink(g, text, x, y - 20 * s, px * (0.5 + 0.5 * s), fill, -0.1, clamp(k * 4)); });
  const sweat = (p, lt, k = 1) => draw((g) => { if (k <= 0) return; const [x, y] = toScreen(p); const ph = (lt * 0.9) % 1; g.save(); g.globalAlpha = k * Math.sin(ph * Math.PI); g.translate(x, y + ph * 50);
    g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(22, 4, 0, 14); g.quadraticCurveTo(-22, 4, 0, -30); g.fillStyle = "#8ad0ff"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#1d1b1f"; g.stroke(); g.restore(); });

  // ------------------------------------------------------------------ the frame
  let ctaCache = null, ctaOpt = null;   // a film can set its own end-card words and timing: makeRoute(SH, { cta: { at(a, b, wt) => {...}, fx(lt) => {...} } })
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    const g = wt(a, /^free/i);
    ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["ARCADE", "#3dff7a"], ["PUZZLES", "#4fa8ff"], ["RACING", "#ff3df0"], ["STORY", "#ffcf4a"]], t17: a.t, tFree: g, genres: [0, 1, 2, 3].map((i) => g + 0.25 + i * 0.22), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 };
    if (ctaOpt && ctaOpt.at) Object.assign(ctaCache, ctaOpt.at(a, b, wt));
    return ctaCache;
  }
  const resets = [];
  function makeRoute(SH, { CAPY = {}, defaultShot = "hook", update, cta: ctaO } = {}) {
    ctaOpt = ctaO || null; ctaCache = null;
    const route = (sh, lt, t) => {
      if (sh.id === "cta") {
        const Lr = sh.L("n91"), popK = clamp((lt - Lr) / 0.35) * clamp((Lr + 0.7 - lt) / 0.35);
        cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
        const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
        aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
        const extra = ctaOpt && ctaOpt.fx ? ctaOpt.fx(lt, sh) || {} : {};
        return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5, ...extra }, state: { cta: ctaTimes() } };
      }
      tt = t; queue = []; draws = []; tint = null; cur = first; resets.forEach((f) => f());
      const o = (SH[sh.id] || SH[defaultShot])(lt, sh, t) || {};
      all.forEach((c) => (c.group.visible = false));
      queue.forEach(([c, a]) => { if (c.group.parent !== cur.scene) cur.scene.add(c.group); c.group.visible = true; c.pose(a); });
      all.forEach((c) => c.group.visible && c.face(cur.camera, cur.sunDir));
      if (update) update(cur, t, o);
      const cut = clamp(1 - lt / 0.1), dr = draws.slice();
      return { set: cur, exposure: o.exposure ?? cur.exposure ?? 1, bloom: o.bloom, post: o.post || {}, fx: { grain: 0.018, vignette: 0.28, black: cut * 0.25, ...(o.fx || {}) },
        state: { capStyle: "story", capY: o.capY ?? H * (CAPY[sh.id] ?? 0.62), draw: dr.length ? (g) => dr.forEach((f) => f(g)) : null } };
    };
    route.sets = { ...sets, cta };
    return route;
  }
  return { cta, line, wordAt, all, mk, use, P, toScreen, dof, dofTo, head, seatHead, ink, draw, zzz, bulb, confetti, lines, burst, sparkle, heart, mark, sweat, makeRoute,
    onReset: (f) => resets.push(f), setTint: (c) => (tint = c), get cur() { return cur; } };
}
