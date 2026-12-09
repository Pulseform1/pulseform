// THE HORDE (Horde Breaker). Cold open at the climax: 2:30 on the clock, Finn in a ring of spinning blades in a sea of
// monsters, and the Bone Colossus rising. Rewind two and a half minutes: Finn is no fighter, and when five little bats
// come for him he does the only thing he's good at: he runs. And his knives fly all by themselves. That's the game: you
// only move, your weapons do the rest. Gems level him up, every level he picks one of three (cards float up round him),
// Orbit Blades, fifty zombies, then Battle Axe, Lightning, Fireball, Frost Nova: the storm snowballs. A glowing elite
// drops a treasure chest; one wrong turn and he's nearly done, until a roast chicken saves him; the swarm closes in from
// every side, and in slow motion the storm breaks the horde. At 2:30 the ground splits and the Bone Colossus rises. Finn
// still can't fight. He doesn't need to.
// Drawn hero (paperfolk.js) in a cel-shaded 3D graveyard (hordeyard.js + celshade.js). The horde is instanced; every
// monster's life is a function of time (it walks in, is hit, poofs, drops a gem), so any frame renders on its own.
import * as THREE from "three";
import { createHordeYard, icon } from "../../sets/hordeyard.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 1.9; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ------------------------------------------------------------------ the hero: Finn, a small nervous knight
const FINN = { shadeHead: true, h: 1.0, headR: 0.3, bw: 0.44, bh: 0.4, top: "#c8d0e4", bottom: "#3a5aaa", split: 0.36, pattern: "scales", patC: "#9aa4c0", belt: "#2a2020",
  hat: "helmet", plume: "#ff4a6a", hair: "tuft", hairC: "#c8642a", freckles: true, brows: "#7a3a1a" };
const SPEED = { bat: 1.7, zombie: 0.8, slime: 0.9, skeleton: 1.0, ghost: 1.25, imp: 1.8, brute: 0.75 };
const GEMC = ["#5dffb0", "#5d9cff", "#ff5dd8"];

export async function makeShots(renderer, tl) {
  const Y = await createHordeYard(renderer);
  celShade(Y, { ink: 0x1a1020 });
  Y.scene.updateMatrixWorld(true);
  const kit = makeKit(tl, { Y }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => { const r = kit.P(c, { sweat: 0, fume: 0, ...o }); if (o.pos && !o.noClear) Y.horde.clear(o.pos.clone().add(V(0, 0.6, 0))); return r; };
  const finn = mk(FINN, { res: 1.4 }), finnHi = mk(FINN, { res: 3 });
  kit.onReset(() => Y.reset());
  const toS = (v) => kit.toScreen(v);
  const camQ = () => kit.cur.camera.quaternion;

  // the camera never goes under the ground
  const aimS = (cam, pos, look, fov) => { if (pos.y < 0.35) pos.y = 0.35; aim(cam, pos, look, fov); };
  // run paths: a loop round the clearing, and the velocity of any path
  const loop = (cx, cz, R, w, p) => (t) => V(cx + Math.cos(w * t + p) * R, 0, cz + Math.sin(w * t + p) * R);
  const line = (a, b, sp) => (t) => a.clone().add(b.clone().sub(a).normalize().multiplyScalar(t * sp));
  const vel = (f, t) => f(t + 0.04).sub(f(t - 0.04)).multiplyScalar(12.5);
  // Finn running along a path at time t (dir from screen motion; back: seen from behind)
  const runPose = (c, f, t, o = {}) => { const p = f(t), v = vel(f, t), sp = v.length(); const [ax] = toS(p), [bx] = toS(p.clone().add(v.clone().multiplyScalar(0.3)));
    const cp = kit.cur.camera.position, away = v.clone().normalize().dot(V(p.x - cp.x, 0, p.z - cp.z).normalize());
    return P(c, { pos: p, dir: Math.abs(bx - ax) < 6 ? (o.dir ?? 1) : bx > ax ? 1 : -1, walk: t * (o.cad ?? 2.4), amt: clamp(sp / 2.5, 0, 1.15), tilt: 0.12 * clamp(sp / 3), expr: "determined", back: false,
      armA: [0.5, 1.2], armB: [0.5, 1.2], t, ...o }); };

  // ------------------------------------------------------------------ the horde: every monster's life from time t
  // o: n, seed, C (centre path), lag, types [[type, w]], R0 (where they appear), kill [[weapon, w, r0, r1]], sp (speed scale),
  //    s (size), gems, slow (frost tint), noDie, fadeIn
  const DEATH = 0.32;
  function field(t, o) {
    const out = []; const types = o.types, tw = types.reduce((a, x) => a + x[1], 0), kills = o.kill || [["knife", 1, 2, 6]], kw = kills.reduce((a, x) => a + x[1], 0);
    const C = o.C, lag = o.lag ?? 0.5, R0 = o.R0 ?? 22;
    for (let i = 0; i < o.n; i++) {
      let rj = 0; const kI = hsh(i, o.seed * 977 + 13) * 4294967296; const r = () => hsh(kI, ++rj * 7919 + o.seed); const a0 = r() * TAU, ph = r(), spr = 0.75 + r() * 0.5, tr = r() * tw, kr = r() * kw, rr = r(), rs = r(), rl = r();
      let ty = types[0][0]; for (let acc = 0, j = 0; j < types.length; j++) { acc += types[j][1]; if (tr <= acc) { ty = types[j][0]; break; } }
      let kk = kills[0]; for (let acc = 0, j = 0; j < kills.length; j++) { acc += kills[j][1]; if (kr <= acc) { kk = kills[j]; break; } }
      const rK = o.noDie ? 0.6 : lerp(kk[2], kk[3], rr), R0i = R0 * (0.85 + rs * 0.3), span = Math.max(1, R0i - rK), sp = SPEED[ty] * spr * (o.sp ?? 1), T = span / sp;
      const x = t / T + ph, cyc = Math.floor(x), u = x - cyc, a = a0 + (hsh(i, cyc + o.seed) - 0.5) * 0.9, lg = lag * (0.6 + rl * 0.8);
      const s = (o.s ?? 1) * (ty === "brute" ? 1 : 0.92 + rs * 0.2);
      const posAt = (cy, uu, tt) => { const aa = a0 + (hsh(i, cy + o.seed) - 0.5) * 0.9, d = R0i - uu * span, c = C(tt - lg); return V(c.x + Math.cos(aa) * d, 0, c.z + Math.sin(aa) * d); };
      const p = posAt(cyc, o.noDie ? Math.min(u, 0.999) : u, t), c = C(t - lg), yaw = Math.atan2(c.x - p.x, c.z - p.z);
      const tdNext = (cyc + 1 - ph) * T, tdPrev = (cyc - ph) * T;
      const m = { i, ty, p, yaw, s, u, kk, rK, tdNext, tdPrev, cyc, T, a, ph, life: t + ph * 7 };
      m.deathPos = (cy) => posAt(cy, 1, (cy + 1 - ph) * T);
      out.push(m);
    }
    return out;
  }
  // draw a field: monsters (with the frost tint, a white flash when hit), death poofs, gems that fly to the hero, and the
  // weapon that does each kill (a knife thrown, an axe arcing down, a fireball, a bolt)
  function drawField(t, o, list = field(t, o)) {
    const hero = o.C(t), yH = 0.55, gemDelay = o.gemDelay ?? 0.9, frost = o.frost || null;
    for (const m of list) {
      const d = m.p.distanceTo(hero), fadeIn = clamp(m.u / 0.05), tdn = m.tdNext, age = t - m.tdPrev;
      const flash = o.noDie ? 0 : sm(tdn - 0.1, tdn - 0.01, t);
      let tint = 0xffffff; if (frost && frost(m.p, t) > 0) tint = 0x8ad8ff;
      if (!(o.cull && o.cull(m.p))) Y.horde.add(m.ty, m.p.x, m.p.z, m.yaw, m.life, { s: m.s * (o.noDie ? 1 : fadeIn), tint, flash, rate: frost && frost(m.p, t) > 0 ? 0.3 : 1, y: m.ty === "bat" && !o.noDie ? -0.75 * sm(0.55, 1, m.u) : 0 });
      if (o.noDie) continue;
      // the poof (the monster just broken, one cycle ago)
      if (age >= 0 && age < DEATH && m.cyc >= 1) { const dp = m.deathPos(m.cyc - 1), k = age / DEATH, sc = (0.15 + eo(k * 2.5) * 0.42) * (1 - sm(0.5, 1, k)) * m.s * (m.ty === "brute" ? 1.8 : 1) * (o.puff ?? 1);
        Y.puffs.add(dp.clone().add(V(0, 0.45 + k * 0.6 + (m.ty === "bat" ? 0.2 : 0), 0)), sc, k < 0.15 ? 0xffffff : 0xe8dcff); }
      // the gem it dropped: sits and bobs, then is pulled in to the hero
      if (o.gems !== false && m.cyc >= 1 && age >= 0) { const dp = m.deathPos(m.cyc - 1), pull = (age - gemDelay) / 0.32;
        if (pull < 0.55) { const gp = pull <= 0 ? dp.clone().add(V(0, 0.3 + Math.sin(t * 4 + m.i) * 0.06, 0)) : dp.clone().lerp(hero.clone().add(V(0, 0.1, 0)), eo(pull)).add(V(0, 0.25 + Math.sin(pull * Math.PI) * 0.15, 0));
          const gc = m.ty === "brute" ? 2 : m.ty === "bat" ? 0 : 1; Y.gems.add(gp, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), t * 3 + m.i), 0.85, GEMC[gc]); Y.glows.add(gp, null, 0.38, GEMC[gc]); } }
      // the weapon on its way to the next kill
      const left = tdn - t, tp = () => m.deathPos(m.cyc).add(V(0, m.ty === "bat" ? 0.75 : 0.55, 0)), wk = m.kk[0];
      if (wk === "knife" && left < 0.24 && left >= 0) { const k = 1 - left / 0.24, to = tp(), from = hero.clone().add(V(0, 0.42, 0)), dir = to.clone().sub(from).normalize(); from.addScaledVector(dir, 0.55); const kp = from.clone().lerp(to, k);
        const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir); Y.knives.add(kp, q, 1.15); Y.knInk.add(kp, q, 1.15); Y.trails.add(kp.clone().sub(dir.clone().multiplyScalar(0.5)), q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))), V(0.12, 1.1, 1), 0x9ad8ff); }
      if (wk === "axe" && left < 0.8 && left >= 0) { const k = 1 - left / 0.8, to = tp(), from = C0(o, t - (0.8 - left)).add(V(0, 1.3, 0)), ap = from.clone().lerp(to, k); ap.y += Math.sin(k * Math.PI) * 3.6;
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(k * 14, Math.atan2(to.x - from.x, to.z - from.z), 0, "YXZ")); Y.axes.add(ap, q, 0.95); Y.axInk.add(ap, q, 0.95); }
      if (wk === "fire" && left < 0.5 && left >= 0) { const k = 1 - left / 0.5, to = tp(), f0 = hero.clone().add(V(0, 0.4, 0)), fp = f0.addScaledVector(to.clone().sub(f0).normalize(), 0.7).lerp(to, k); Y.fireCore.add(fp, null, 1); Y.glows.add(fp, null, 1.0, 0xff8a2a); }
      if (wk === "fire" && m.cyc >= 1 && age >= 0 && age < 0.38) { const k = age / 0.38, bp = m.deathPos(m.cyc - 1).add(V(0, 0.5, 0)); Y.blasts.add(bp, null, 0.25 + eo(k) * 0.8, new THREE.Color(0xff9a3a).multiplyScalar((1 - k) * (1 - k))); Y.glows.add(bp, null, 2 * (1 - k), 0xffb060); }
      if (wk === "zap" && m.cyc >= 1 && age >= -0.02 && age < 0.16) Y.bolts.add(m.deathPos(m.cyc - 1).add(V(0, 0.4, 0)), m.i * 13 + m.cyc, 1 - age / 0.16);
      if (wk === "zap" && m.cyc >= 1 && age >= 0 && age < 0.2) Y.glows.add(m.deathPos(m.cyc - 1).add(V(0, 0.5, 0)), null, 2.2, 0xbff3ff);
    }
    return list;
  }
  const C0 = (o, t) => o.C(t);
  // a frost nova every period seconds from the hero: an icy ring racing out, and everything it passed frozen blue for a while
  const novaAt = (C, t, period = 3.2, R = 6, off = 0) => { const k = ((t - off) % period + period) % period; return { r: R * eo(k / 0.45), k, c: C(t - k) }; };
  const novaDraw = (C, t, o = {}) => { const n = novaAt(C, t, o.period, o.R, o.off); if (n.k < 0.6) { const a = 1 - n.k / 0.6; Y.rings.add(n.c.clone().add(V(0, 0.08, 0)), null, V(n.r, 1, n.r), new THREE.Color(0x9af6ff).multiplyScalar(a * 1.4));
      for (let i = 0; i < 24; i++) { const aa = i / 24 * TAU + 0.2, rr = n.r * (0.92 + (i % 3) * 0.04); Y.shards.add(n.c.clone().add(V(Math.cos(aa) * rr, 0.2, Math.sin(aa) * rr)), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(aa) * 0.6, 0, -Math.cos(aa) * 0.6)), 1.4 * a); } }
    return (p, tt) => { const nn = novaAt(C, tt, o.period, o.R, o.off); const d = p.distanceTo(nn.c); return d < nn.r && nn.k < 2.5 ? 1 : 0; }; };
  // a ring of monsters that only closes in (the swarm): n of them from R0 to the hero
  function ringIn(t, o) { const list = []; for (let i = 0; i < o.n; i++) { let rj = 0; const kI = hsh(i, o.seed * 31 + 7) * 4294967296; const r = () => hsh(kI, ++rj * 104729 + o.seed); const a = r() * TAU, d0 = o.R0 + r() * o.depth, sp = o.sp * (0.8 + r() * 0.4), d = d0 - sp * t, c = o.C(t);
      list.push({ i, a, d, p: V(c.x + Math.cos(a) * d, 0, c.z + Math.sin(a) * d), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), ty: o.types ? o.types[i % o.types.length] : "bat", life: t + r() * 5 }); } return list; }

  // ------------------------------------------------------------------ 2D bits
  const tag = (text, k, y = H * 0.16, col = "#ffd23f", px = 70, x = W / 2) => k > 0 && kit.draw((g) => { const e = back(clamp(k * 1.4)); g.save(); g.translate(x, y); g.rotate(-0.04); g.scale(e, e);
    g.font = `400 ${px}px 'Luckiest Guy', Nunito`; const w = g.measureText(text).width + 70; g.fillStyle = "#1a1020"; g.beginPath(); g.roundRect(-w / 2 - 8, -px * 0.75, w + 16, px * 1.5, 26); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(-w / 2, -px * 0.65, w, px * 1.3, 20); g.fill();
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1a1020"; g.fillText(text, 0, px * 0.08); g.restore(); });
  const pop = (text, x, y, at, lt, px = 200, fill = "#ffffff", dur = 1.0, rot = -0.08) => { const a = lt - at; if (a < 0 || a > dur) return; kit.draw((g) => { const s = back(a / 0.18), fade = 1 - sm(dur - 0.2, dur, a);
    kit.ink(g, text, x + Math.sin(a * 40) * 6 * (1 - clamp(a / 0.3)), y, px * (0.4 + 0.6 * s), fill, rot + Math.sin(a * 7) * 0.03, fade); }); };
  const rewind = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#e8dcff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.15 + r() * 0.35); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.2); g.fillStyle = "#ffffff"; g.strokeStyle = "#1a1020"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.45, col = "#ffffff") => k > 0.01 && kit.draw((g) => { const r = rng(Math.floor(lt * 30) * 7 + 3); g.save(); g.strokeStyle = col; g.lineCap = "round";
    for (let i = 0; i < 40; i++) { const a = r() * TAU, r1 = 470 + r() * 260, len = 260 + r() * 600; g.globalAlpha = k * (0.3 + r() * 0.5); g.lineWidth = 3 + r() * 8; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * (r1 + len), cy + Math.sin(a) * (r1 + len)); g.stroke(); } g.restore(); });
  // the hero's health bar, floating under him (like the game's)
  const hpBar = (p, v, k = 1, lt = 0) => kit.draw((g) => { if (k <= 0) return; const [x, y] = toS(p), w = 300, low = v < 0.3; g.save(); g.globalAlpha = k; g.translate(x, y + 44);
    g.fillStyle = "#1a1020"; g.beginPath(); g.roundRect(-w / 2 - 10, -20, w + 20, 44, 16); g.fill(); g.fillStyle = "#3a2a3a"; g.beginPath(); g.roundRect(-w / 2, -12, w, 28, 10); g.fill();
    g.fillStyle = low ? (Math.sin(lt * 18) > 0 ? "#ff3a3a" : "#ff8a8a") : "#5dff8a"; g.beginPath(); g.roundRect(-w / 2, -12, Math.max(6, w * clamp(v)), 28, 10); g.fill(); g.restore(); });
  // little puffs of steam off a hot head (relief), drawn
  const steam = (p, lt, k = 1) => kit.draw((g) => { if (k <= 0) return; const [x, y] = toS(p); g.save(); for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { const u = (lt * 1.3 + i * 0.5 + (sd > 0 ? 0.25 : 0)) % 1, px = x + sd * (40 + u * 70), py = y - u * 150, rr = 16 + u * 26;
      g.globalAlpha = k * Math.sin(u * Math.PI); g.fillStyle = "#ffffff"; g.strokeStyle = "#1a1020"; g.lineWidth = 5; g.beginPath(); g.arc(px, py, rr, 0, TAU); g.arc(px + sd * rr * 0.7, py + rr * 0.35, rr * 0.7, 0, TAU); g.fill(); g.stroke(); } g.restore(); });
  // hit stars round a bumped head
  const stars = (p, lt, k = 1) => kit.draw((g) => { if (k <= 0) return; const [x, y] = toS(p); g.save(); for (let i = 0; i < 4; i++) { const a = lt * 5 + i * TAU / 4, cx = x + Math.cos(a) * 90, cy = y - 30 + Math.sin(a) * 26, s = 22;
      g.beginPath(); for (let j = 0; j < 10; j++) { const aa = j * Math.PI / 5 - Math.PI / 2, rr = j % 2 ? s * 0.45 : s; g.lineTo(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr); } g.closePath(); g.globalAlpha = k; g.fillStyle = "#ffe36a"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#1a1020"; g.stroke(); } g.restore(); });
  // a mini level-up card that flies in (the weapon names in the build montage)
  const miniCard = (k, key, x, y, s = 1) => k > 0 && kit.draw((g) => { const e = back(clamp(k * 1.6)), u = Y.UPS[key]; g.save(); g.translate(x, y); g.rotate(-0.06 + (1 - clamp(k * 2)) * 0.5); g.scale(e * s, e * s); g.globalAlpha = clamp(k * 4);
    g.fillStyle = "#1a1020"; g.beginPath(); g.roundRect(-150, -96, 300, 192, 26); g.fill(); const bg = g.createLinearGradient(0, -90, 0, 90); bg.addColorStop(0, "#3a2a62"); bg.addColorStop(1, "#160e28"); g.fillStyle = bg; g.beginPath(); g.roundRect(-142, -88, 284, 176, 20); g.fill();
    g.lineWidth = 7; g.strokeStyle = u.c; g.stroke(); icon(g, key, 0, -26, 2.2); g.font = "400 40px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(u.n, 0, 56); g.restore(); });
  const flash = (k) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.restore(); });
  const redEdge = (k, lt) => k > 0 && kit.draw((g) => { g.save(); const a = k * (0.55 + 0.25 * Math.sin(lt * 14)); const v = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7); v.addColorStop(0, "rgba(255,0,40,0)"); v.addColorStop(1, `rgba(220,0,40,${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H); g.restore(); });

  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, bloom: o.bloom, exposure: o.exposure });
  const clockAt = (sec, hot = 0) => Y.clock.show(sec, hot);
  const ORB = 1.75;   // the orbit blades' radius
  const finale = { n: 6, R: ORB };
  // the cold open's world: a sea of every kind of monster round Finn at 2:30, the full storm of weapons
  const C_ALL = [["bat", 3], ["zombie", 3], ["skeleton", 3], ["slime", 2], ["ghost", 2], ["imp", 2], ["brute", 0.6]];
  const K_ALL = [["orbit", 3, ORB, ORB + 0.2], ["knife", 2, 2.5, 7], ["axe", 1, 3, 7], ["zap", 1.4, 3, 10], ["fire", 1, 4, 9]];

  const SH = {
    // 1. 2:30 on the clock. A whole graveyard of monsters. (low, round Finn in his ring of blades, the clock tower behind)
    hook(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 150 + lt * 0.6; clockAt(150, 1); Y.tick(lt);
      const C = loop(0, 1.5, 0.6, 0.6, 0), o = { n: 1700, seed: 3, C, lag: 0.3, R0: 26, types: C_ALL, kill: K_ALL, sp: 1.4 };
      const f = novaDraw(C, t, { period: 3.2, R: 6.5, off: 0.6 }); o.frost = f; drawField(t, o);
      const hp = C(t); Y.focus(hp, 22); Y.orbit(hp, 6, ORB, -t * 3.6, 0.36, 1.15);
      const k = ease(clamp(lt / D)), a = lerp(0.3, -0.2, k), d = lerp(4.6, 3.7, k), cp = hp.clone().add(V(Math.sin(a) * d, lerp(2.1, 1.75, k), Math.cos(a) * d));
      aimS(cam, cp, hp.clone().add(hp.clone().sub(cp).setY(0).normalize().multiplyScalar(5)).add(V(0, 1.45, 0)), 54); hand(cam, 0.04, lt);
      runPose(finnHi, C, t, { expr: "shock", sweat: 1, armA: [2.4, 0.4], armB: [2.4, 0.4], back: false });
      const wc = wordAt(sh, "h1", /^whole/i, 0.5); if (lt > wc - 0.1) speedLines(0.5 * sm(wc - 0.1, wc + 0.3, lt), lt, W / 2, H * 0.5, "#e8dcff");
      return R0({ capY: H * 0.88, fx: { vignette: 0.32 } });
    },

    // 2. And the boss is rising. (behind the horde, the ground splits and the Bone Colossus heaves up; Finn tiny in front)
    hook2(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 151 + lt * 0.6; clockAt(150, 1); Y.tick(lt);
      const C = loop(0, 1.5, 0.6, 0.6, 0), hp = C(t), BP = V(0, 0, -9), o = { n: 1300, seed: 3, C, lag: 0.3, R0: 26, types: C_ALL, kill: K_ALL, sp: 1.4, cull: (p) => p.distanceTo(BP) < 4.5 };
      drawField(t, o); Y.focus(hp.clone().lerp(BP, 0.5), 22); Y.orbit(hp, 6, ORB, -t * 3.6, 0.36, 1.15);
      const k = ease(clamp(lt / D)), rise = 0.35 + 0.45 * eo(lt / D);
      Y.crack.visible = true; Y.crack.position.set(BP.x, 0.03, BP.z); Y.crack.scale.setScalar(0.7 + rise * 0.4); Y.crackLight.position.set(BP.x, 0.6, BP.z); Y.crackLight.intensity = 10;
      Y.bossPose(BP, rise, lt + 3, { roar: sm(0.4, 0.8, lt / D), reach: 0.3 }); Y.horde.clear(BP.clone().add(V(0, 4, 0)), 2.2);
      for (let i = 0; i < 40; i++) { const r = rng(i * 3 + 5), u = (lt * 0.9 + r()) % 1, a = r() * TAU, rr = 2 + r() * 4; Y.rubble.add(BP.clone().add(V(Math.cos(a) * rr * (1 + u), u * 6 - u * u * 5, Math.sin(a) * rr * (1 + u))), new THREE.Quaternion().setFromEuler(new THREE.Euler(u * 9, i, 0)), 0.6 + r() * 0.8); }
      aimS(cam, hp.clone().add(V(lerp(1.9, 1.3, k), lerp(1.2, 0.9, k), lerp(6.6, 5.6, k))), BP.clone().add(V(0, lerp(3.2, 4.4, k), 0)), 56); shake(cam, 0.05, lt);
      runPose(finn, C, t, { expr: "shock", sweat: 1, armA: [2.5, 0.3], armB: [2.4, 0.3] });
      return R0({ capY: H * 0.82, fx: { vignette: 0.35 } });
    },

    // 3. Rewind two and a half minutes. Finn is not a fighter. (the whole fight runs backwards, the clock winds to 0:00;
    // then Finn alone at the start, knees knocking, sweating)
    rewind(lt, sh) {
      const cam = use(Y), D = sh.dur, rw = wordAt(sh, "h3", /^finn/i, 0.5) - 0.15; Y.tick(lt);
      if (lt < rw) {
        const k = clamp(lt / rw), t = lerp(151, 2, ei2(k)), C = loop(0, 1.5, 0.6, 0.6, 0), hp = C(t); clockAt(t);
        const o = { n: Math.round(lerp(1500, 30, k)), seed: 3, C, lag: 0.3, R0: 26, types: C_ALL, kill: K_ALL, sp: 1.4 }; drawField(t, o); Y.focus(V(0, 0, -10), 30);
        Y.orbit(hp, Math.round(lerp(6, 0, k)), ORB, -t * 3.6, 0.36, 1.15);
        if (k < 0.5) { const BP = V(0, 0, -9); Y.crack.visible = true; Y.crack.position.set(BP.x, 0.03, BP.z); Y.bossPose(BP, 0.8 * (1 - k * 2), lt); }
        // up to the clock tower as it spins back
        aimS(cam, V(lerp(2.5, 1.5, k), lerp(4, 9, k), lerp(-14, -28, k)), V(0, lerp(7, 11.4, k), -36.6), lerp(50, 26, k));
        runPose(finn, C, t, { expr: "shock" }); rewind(0.25 + 0.65 * Math.sin(k * Math.PI), lt);
        kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, H * 0.12, 96, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
        return R0({ fx: { chroma: 0.3 }, capY: H * 0.8 });
      }
      // 0:00. Finn alone, nervous
      clockAt(0); const l = lt - rw, k = ease(clamp(l / (D - rw))), hp = V(0, 0, 2); Y.focus(hp, 12);
      const fh = head(finnHi);
      aimS(cam, hp.clone().add(V(lerp(-1.4, -0.9, k), lerp(0.85, 0.95, k), lerp(3.4, 2.4, k))), hp.clone().add(V(0, lerp(0.75, 0.8, k), 0)), 40); hand(cam, 0.02, lt);
      P(finnHi, { pos: hp, dir: -1, expr: "worried", sweat: 1, bounce: Math.abs(Math.sin(lt * 26)) * 0.012, armA: [0.3, 0.9], armB: [0.3, 0.9], look: [0.3, 0.2], t: lt });
      kit.sweat(fh.clone().add(V(-0.3, 0.2, 0)), lt, 1);
      return R0({ post: dofTo(fh, 0.001, 0.008), capY: H * 0.76 });
    },

    // 4. Horde Breaker. One haunted graveyard. Five tiny bats. (crane over the moonlit graveyard to Finn; five bats flutter in)
    bats(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 1 + lt, fv = wordAt(sh, "s1", /^five/i, 0.7); clockAt(t); Y.tick(lt);
      const hp = V(0, 0, 2), k = ease(clamp(lt / D)); Y.focus(hp, 26);
      aimS(cam, V(lerp(6, 3.2, k), lerp(16, 3.2, k), lerp(22, 9.5, k)), hp.clone().add(V(0, lerp(2.5, 0.9, k), lerp(-12, -1, k))), lerp(52, 44, k));
      P(finn, { pos: hp, dir: 1, expr: lt > fv ? "shock" : "worried", sweat: lt > fv ? 1 : 0, armA: [0.3, 0.9], armB: [0.3, 0.9], back: false, t: lt });
      // five bats come in from the dark, bobbing
      for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.3 - Math.PI / 2, d = lerp(16, 3.4 + (i % 2) * 0.8, eo((lt - fv * 0.6 + i * 0.08) / (D - fv * 0.6))); const p = hp.clone().add(V(Math.cos(a) * d, 0, Math.sin(a) * d));
        Y.horde.add("bat", p.x, p.z, Math.atan2(hp.x - p.x, hp.z - p.z), lt + i, { s: 1.3, y: 0.2 * Math.sin(lt * 3 + i) }); }
      // the title
      kit.draw((g) => { const a = sm(0.05, 0.35, lt) * (1 - sm(fv - 0.5, fv - 0.1, lt)); if (a <= 0) return; g.save(); g.globalAlpha = a * 0.35; g.fillStyle = "#0a0620"; g.fillRect(0, 0, W, H); g.restore();
        kit.ink(g, "HORDE", W / 2, H * 0.27, 210 * (0.85 + 0.15 * eo(lt * 3)), "#ff5d5d", -0.05, a); kit.ink(g, "BREAKER", W / 2, H * 0.37, 170 * (0.85 + 0.15 * eo(lt * 3 - 0.3)), "#7cf2ff", -0.05, sm(0.2, 0.45, lt) * a); });
      if (lt > fv) tag("× 5", clamp((lt - fv) * 3), H * 0.2, "#c08aff", 90);
      return R0({ capY: H * 0.72 });
    },

    // 5. Finn does the only thing he's good at. He runs. (side-on chase: Finn flailing, the bats on his tail)
    panic(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 4 + lt, ru = wordAt(sh, "s2", /^runs/i, 0.8); clockAt(t); Y.tick(lt);
      const st = Math.max(0, lt - ru + 0.6), C = (tt) => V(-6 + Math.max(0, tt - (4 + ru - 0.6)) * 3.6, 0, 3), hp = C(t); Y.focus(hp, 14);
      for (let i = 0; i < 5; i++) { const p = hp.clone().add(V(-1.3 - (i % 3) * 0.55 - (st > 0 ? 0 : Math.max(0, ru - 0.6 - lt) * 1.2), 0, (i - 2) * 0.5)); Y.horde.add("bat", p.x, p.z, Math.PI / 2, lt + i, { s: 1.3, y: -0.75 + 0.12 * Math.sin(lt * 4 + i) }); }
      const k = ease(clamp(lt / D)); aimS(cam, hp.clone().add(V(lerp(-0.6, 0.0, k), 1.0, 4.4)), hp.clone().add(V(-0.75, 0.75, 0)), 50); hand(cam, 0.03, lt);
      if (st > 0) { P(finnHi, { pos: hp, dir: 1, walk: lt * 3.4, amt: 1.2, tilt: 0.25, expr: "shock", sweat: 1, armA: [2.6 + Math.sin(lt * 20) * 0.4, 0.3], armB: [2.5 - Math.sin(lt * 18) * 0.4, 0.3], t: lt }); speedLines(0.35, lt, W * 0.3, H * 0.42); }
      else P(finnHi, { pos: hp, dir: -1, expr: "worried", sweat: 1, bounce: Math.abs(Math.sin(lt * 26)) * 0.012, armA: [0.3, 0.9], armB: [0.3, 0.9], t: lt });
      kit.sweat(head(finnHi).add(V(0.3, 0.2, 0)), lt, 1);
      return R0({ capY: H * 0.74, post: dofTo(head(finnHi), 0.0005, 0.006) });
    },

    // 6. And his knives start flying. All by themselves! (over his shoulder: knives zip back at the bats; poof, gems)
    knives(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 8 + lt, al = wordAt(sh, "s3", /^all/i, 0.5); clockAt(t); Y.tick(lt);
      const fw = V(1, 0, -0.4).normalize(), side = V(fw.z, 0, -fw.x), C = (tt) => V(-4, 0, 3).addScaledVector(fw, (tt - 8) * 3.2), hp = C(t); Y.focus(hp, 14);
      // six bats on his tail; one by one a knife flies back at each: thunk, poof, a gem left behind
      for (let i = 0; i < 6; i++) { const th = 0.35 + i * (D - 0.6) / 6, back = 1.8 + (i % 3) * 0.9 + Math.max(0, 0.6 - lt) * 2, off = ((i * 0.37) % 1 - 0.5) * 2.4;
        const bp = hp.clone().addScaledVector(fw, -back).addScaledVector(side, off), dead = lt > th;
        if (!dead) Y.horde.add("bat", bp.x, bp.z, Math.atan2(fw.x, fw.z), lt + i, { s: 1.3, y: -0.6 + 0.1 * Math.sin(lt * 5 + i), flash: sm(th - 0.08, th, lt) });
        const kt = (lt - (th - 0.22)) / 0.22; if (kt > 0 && kt < 1) { const from = hp.clone().add(V(0, 0.45, 0)).addScaledVector(fw, -0.4), to = bp.clone().add(V(0, 0.75, 0)), kp = from.clone().lerp(to, kt), dir = to.clone().sub(from).normalize();
          const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir); Y.knives.add(kp, q, 1.3); Y.knInk.add(kp, q, 1.3); }
        const a = lt - th; if (dead && a < 0.35) Y.puffs.add(bp.clone().add(V(0, 0.75 + a, 0)), (0.2 + eo(a * 4) * 0.4) * (1 - sm(0.2, 0.35, a)), a < 0.06 ? 0xffffff : 0xe8dcff);
        if (dead) { const gp = bp.clone().add(V(0, 0.3 + Math.sin(lt * 4 + i) * 0.05, 0)); Y.gems.add(gp, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), lt * 3 + i), 0.9, GEMC[0]); Y.glows.add(gp, null, 0.4, GEMC[0]); } }
      const k = ease(clamp(lt / D));
      aimS(cam, hp.clone().addScaledVector(fw, lerp(2.4, 2.9, k)).addScaledVector(side, lerp(1.2, -0.4, k)).add(V(0, lerp(1.25, 1.5, k), 0)), hp.clone().addScaledVector(fw, -1.5).add(V(0, 0.6, 0)), 52);
      runPose(finnHi, C, t, { expr: lt > al ? "surprised" : "shock", sweat: 1, armA: [2.2, 0.4], armB: [2.2, 0.4], look: [-0.4, 0.1] });
      if (lt > al) pop("WHOA!", W * 0.72, H * 0.3, al, lt, 130, "#ffd23f", 0.9, 0.08);
      return R0({ capY: H * 0.8 });
    },

    // 7. That's the trick. You only move. Your weapons do the rest. (high and close behind: the WASD keys, his path, auto-knives)
    rule(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 11 + lt, mv = wordAt(sh, "s4", /^move/i, 0.4), we = wordAt(sh, "s4", /^weapons/i, 0.6); clockAt(t); Y.tick(lt);
      const C = loop(0, 0, 6, 0.38, 2.2), o = { n: 60, seed: 21, C, lag: 0.4, R0: 10, types: [["bat", 2], ["zombie", 3]], kill: [["knife", 1, 2.5, 6]], sp: 1.1 };
      drawField(t, o); const hp = C(t), v = vel(C, t).normalize(); Y.focus(hp, 16);
      const k = ease(clamp(lt / D)); aimS(cam, hp.clone().add(v.clone().multiplyScalar(-3.8)).add(V(0, lerp(3.6, 4.2, k), 0)).add(V(v.z, 0, -v.x).multiplyScalar(1.4)), hp.clone().add(v.clone().multiplyScalar(2.2)), 48);
      runPose(finnHi, C, t, { expr: "determined", cad: 2.6 });
      // the trail of footprints behind him (gems of light) and the two labels
      for (let i = 1; i < 14; i++) { const q = C(t - i * 0.12); Y.glows.add(q.add(V(0, 0.05, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), 0.5, new THREE.Color(0x7cf2ff).multiplyScalar(1 - i / 14)); }
      const hd = toS(hp.clone().add(V(0, 1.6, 0)));
      if (lt > mv - 0.15) tag("YOU: MOVE", clamp((lt - mv + 0.15) * 3), H * 0.14, "#7cf2ff", 76);
      if (lt > we - 0.15) tag("WEAPONS: AUTO", clamp((lt - we + 0.15) * 3), H * 0.23, "#ffd23f", 76);
      // the keys
      kit.draw((g) => { const a = sm(0.1, 0.4, lt) * (1 - sm(mv + 0.9, mv + 1.2, lt)); if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(W / 2, H * 0.36);
        const key = (x, y, l, on) => { g.fillStyle = "#1a1020"; g.beginPath(); g.roundRect(x - 44, y - 44, 88, 88, 16); g.fill(); g.fillStyle = on ? "#7cf2ff" : "#f4f0ff"; g.beginPath(); g.roundRect(x - 38, y - 40, 76, 74, 12); g.fill();
          g.font = "400 46px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1a1020"; g.fillText(l, x, y); };
        const ph = Math.floor(lt * 3) % 4; key(0, -96, "W", ph === 0); key(-96, 0, "A", ph === 1); key(0, 0, "S", ph === 2); key(96, 0, "D", ph === 3); g.restore(); });
      return R0({ capY: H * 0.8 });
    },

    // 8. Every monster drops a gem. Gems level you up. (ground level: poof, a gem; they stream into Finn, the bar fills)
    gems(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 14 + lt, lv = wordAt(sh, "s5", /^level/i, 0.7); clockAt(t); Y.tick(lt);
      const C = loop(0, 0, 6, 0.38, 2.2), o = { n: 40, seed: 31, C, lag: 0.4, R0: 12, types: [["bat", 2], ["zombie", 3]], kill: [["knife", 1, 2.2, 5]], sp: 1.3, gemDelay: 0.5 };
      drawField(t, o); const hp = C(t), v = vel(C, t).normalize(); Y.focus(hp, 14);
      const k = ease(clamp(lt / D)), side = V(v.z, 0, -v.x);
      aimS(cam, hp.clone().add(side.clone().multiplyScalar(lerp(-4.2, -3.6, k))).add(v.clone().multiplyScalar(lerp(3.2, 2.4, k))).add(V(0, lerp(1.2, 1.0, k), 0)), hp.clone().add(V(0, 0.55, 0)).add(side.clone().multiplyScalar(0.1)).add(v.clone().multiplyScalar(0.6)), 46);
      runPose(finnHi, C, t, { expr: lt > lv ? "happy" : "determined" });
      // the XP bar (the game's blue-violet strip), filling with each gem
      const fill = clamp(0.15 + lt / D * 0.95); kit.draw((g) => { const y = H * 0.1, w = W * 0.78, x = (W - w) / 2; g.save(); g.fillStyle = "#1a1020"; g.beginPath(); g.roundRect(x - 10, y - 10, w + 20, 52, 18); g.fill();
        const xg = g.createLinearGradient(x, 0, x + w, 0); xg.addColorStop(0, "#5d9cff"); xg.addColorStop(1, "#c08aff"); g.fillStyle = "#2a2040"; g.beginPath(); g.roundRect(x, y, w, 32, 12); g.fill(); g.fillStyle = xg; g.beginPath(); g.roundRect(x, y, w * fill, 32, 12); g.fill();
        kit.ink(g, "XP", x - 2, y + 64, 50, "#c08aff", -0.06, 1); g.restore(); });
      return R0({ capY: H * 0.78 });
    },

    // 9. Level two! Pick one of three. (the game stops; three cards float up round Finn; he picks Orbit Blades)
    pick(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 16, pk = wordAt(sh, "s6", /^three/i, 0.85); clockAt(t); Y.tick(lt);
      const C = loop(0, 0, 6, 0.38, 2.2), o = { n: 40, seed: 31, C, lag: 0.4, R0: 12, types: [["bat", 2], ["zombie", 3]], kill: [["knife", 1, 2.2, 5]], sp: 1.3, gemDelay: 0.5, gems: false };
      drawField(t, o); const hp = C(t), v = vel(C, t).normalize(), side = V(v.z, 0, -v.x); Y.focus(hp, 14);
      const k = ease(clamp(lt / D)), camP = hp.clone().add(v.clone().multiplyScalar(lerp(5.8, 5.4, k))).add(side.clone().multiplyScalar(lerp(1.0, -0.6, k))).add(V(0, lerp(1.25, 1.4, k), 0));
      aimS(cam, camP, hp.clone().add(V(0, 1.15, 0)), 50);
      runPose(finnHi, C, t, { walk: 0.2, amt: 0, tilt: 0, expr: lt > pk ? "happy" : "surprised", back: false, armA: lt > pk ? [2.3, 0.2] : [0.6, 0.8], armB: [0.6, 0.8] });
      // the cards: a fan in front of him, facing the camera
      const KEYS = ["spd", "orbit", "fire"], toCam = camP.clone().sub(hp).setY(0).normalize(), sideC = V(toCam.z, 0, -toCam.x);
      KEYS.forEach((key, i) => { const c = Y.cards[i], up = eo((lt - 0.05 - i * 0.08) / 0.4), sel = lt > pk && i === 1, gone = lt > pk && i !== 1 ? sm(pk, pk + 0.35, lt) : 0; if (up <= 0) return;
        c.m.visible = gone < 1; c.T.show(key, 0, sel ? 1 : 0); const p = hp.clone().add(toCam.clone().multiplyScalar(0.5)).add(sideC.clone().multiplyScalar((i - 1) * 0.8)).add(V(0, lerp(0.4, 1.72 + (i === 1 ? 0.1 : -0.04), up) + Math.sin(lt * 3 + i) * 0.03 + (sel ? 0.08 * sm(pk, pk + 0.3, lt) : 0), 0));
        c.m.position.copy(p); c.m.lookAt(camP); c.m.scale.setScalar(0.86 * up * (1 - gone) * (sel ? 1 + 0.12 * sm(pk, pk + 0.2, lt) : 1)); c.gl.material.opacity = sel ? 0.9 : 0.4; });
      tag("LEVEL 2!", clamp(lt * 3), H * 0.1, "#ffd23f", 90);
      return R0({ capY: H * 0.8, fx: { vignette: 0.34 } });
    },

    // 10. Orbit Blades. Now the blades circle him. (low, orbiting against the blades: zombies walk in and poof)
    orbit(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 20 + lt; clockAt(t); Y.tick(lt);
      const C = loop(0, 0, 6, 0.34, 2.2), o = { n: 46, seed: 41, C, lag: 0.3, R0: 11, types: [["zombie", 3], ["bat", 1], ["slime", 1]], kill: [["orbit", 3, ORB, ORB + 0.2], ["knife", 1, 3, 6]], sp: 1.4 };
      drawField(t, o); const hp = C(t); Y.focus(hp, 14); const on = eo(lt / 0.5); Y.orbit(hp, 2, ORB * on, -t * 3.4, 0.36, 1.3 * on);
      if (lt < 0.4) Y.glows.add(hp.clone().add(V(0, 0.7, 0)), null, 5 * (1 - lt / 0.4), 0x9ad8ff);
      const k = ease(clamp(lt / D)), a = lerp(-0.8, 1.2, k), d = lerp(5.0, 5.8, k);
      aimS(cam, hp.clone().add(V(Math.sin(a) * d, lerp(1.0, 1.8, k), Math.cos(a) * d)), hp.clone().add(V(0, 0.6, 0)), 50);
      runPose(finnHi, C, t, { expr: "grin" });
      return R0({ capY: H * 0.78 });
    },

    // 11. Fifty zombies? Don't fight. Keep running. (a big crane: a conga of the dead chasing Finn round the clearing)
    fifty(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 35 + lt; clockAt(t); Y.tick(lt);
      const C = loop(0, 0, 7, 0.42, 0.5), o = { n: 56, seed: 51, C, lag: 1.1, R0: 9, types: [["zombie", 6], ["skeleton", 1]], kill: [["orbit", 3, ORB, ORB + 0.2], ["knife", 1, 3, 5]], sp: 0.9 };
      drawField(t, o); const hp = C(t); Y.focus(hp, 18); Y.orbit(hp, 2, ORB, -t * 3.4, 0.36, 1.3);
      const k = ease(clamp(lt / D)); aimS(cam, hp.clone().add(V(lerp(5, 2, k), lerp(5.5, 8.5, k), lerp(8, 9, k))), hp.clone().add(V(-1.5, 0, -1)), 50);
      runPose(finn, C, t, { expr: "determined" });
      tag("× 50", clamp(lt * 3), H * 0.16, "#86c264", 96);
      return R0({ capY: H * 0.8 });
    },

    // 12. Battle Axe. Lightning. Fireball. Frost Nova. Every level, the storm gets bigger. (each name: its weapon joins in)
    build(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 50 + lt * 6; Y.tick(lt);
      const ws = ["Battle", "Lightning", "Fireball", "Frost", "Every"].map((w) => wordAt(sh, "s9", new RegExp("^" + w, "i"), 0.2));
      const st = ws.filter((w) => lt > w - 0.08).length;   // how many new weapons so far
      clockAt(t);
      const kills = [["orbit", 3, ORB, ORB + 0.2], ["knife", 1.5, 2.5, 6]]; if (st >= 1) kills.push(["axe", 1.4, 3, 6.5]); if (st >= 2) kills.push(["zap", 1.4, 3, 9]); if (st >= 3) kills.push(["fire", 1.2, 4, 8]);
      const n = Math.round(lerp(120, 520, clamp(lt / D))), C = loop(0, 0, 6.5, 0.45, 1.0);
      const o = { n, seed: 61, C, lag: 0.5, R0: 20, types: [["zombie", 3], ["skeleton", 2], ["bat", 2], ["slime", 1.4], ["ghost", 1]], kill: kills, sp: 1.3 };
      if (st >= 4) o.frost = novaDraw(C, t, { period: 3.2, R: 6, off: (ws[3] - 0.05) * 6 + 50 });
      drawField(lt * 6 > 0 ? t : t, o); const hp = C(t); Y.focus(hp, 20); Y.orbit(hp, 3, ORB, -t * 3.4, 0.36, 1.3);
      // the camera whips to a new angle on each name, then pulls wide for "the storm gets bigger"
      const seg = Math.min(st, 4), sl = lt - (seg ? ws[seg - 1] : 0), ang = [0.4, 2.2, -1.6, 3.6, 1.0][seg] + sl * 0.5, dist = st >= 5 ? lerp(5, 13, eo((lt - ws[4]) / (D - ws[4]))) : 4.6, hgt = st >= 5 ? lerp(1.6, 7.5, eo((lt - ws[4]) / (D - ws[4]))) : 1.3;
      aimS(cam, hp.clone().add(V(Math.sin(ang) * dist, hgt, Math.cos(ang) * dist)), hp.clone().add(V(0, 0.8, 0)), 52);
      runPose(finn, C, t, { expr: "grin", cad: 2.6 });
      ["axe", "zap", "fire", "nova"].forEach((key, i) => { const a = lt - ws[i] + 0.08; if (a > 0 && a < 1.2 && st < 5) miniCard(clamp(a * 3) * (1 - sm(0.9, 1.2, a)), key, W / 2, H * 0.17, 1.25); });
      if (st >= 5) tag("× 500", clamp((lt - ws[4]) * 3), H * 0.15, "#ff5d5d", 96);
      const wh = seg ? clamp(1 - sl / 0.18) : 0; if (wh > 0) speedLines(wh * 0.7, lt, W / 2, H * 0.5);
      return R0({ capY: H * 0.8 });
    },

    // 13. A glowing elite goes down, and drops a treasure chest! (a huge golden brute charges, breaks; the chest bursts open)
    elite(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 95 + lt, dn = wordAt(sh, "s10", /^down/i, 0.45), dr = wordAt(sh, "s10", /^treasure/i, 0.8); clockAt(t); Y.tick(lt);
      const C = loop(0, 0, 6.5, 0.32, 2.6), o = { n: 260, seed: 71, C, lag: 0.5, R0: 18, types: [["zombie", 3], ["skeleton", 2], ["bat", 2], ["slime", 1.4]], kill: [["orbit", 3, ORB, ORB + 0.2], ["knife", 1.5, 2.5, 6], ["axe", 1, 3, 6], ["zap", 1, 3, 9]], sp: 1.2 };
      const hp = C(t), dirE = V(-0.9, 0, -0.6).normalize(), EP = hp.clone().add(dirE.clone().multiplyScalar(lerp(7, 3.6, eo(lt / dn)))), dead = lt > dn;
      o.cull = (p) => p.distanceTo(EP) < 2.4 || (dead && p.distanceTo(EP) < 3);
      drawField(t, o); Y.focus(hp, 16); Y.orbit(hp, 3, ORB, -t * 3.4, 0.36, 1.3);
      if (!dead) { const fl = (Math.sin(lt * 30) > 0.3) ? 0.6 : 0; Y.horde.add("brute", EP.x, EP.z, Math.atan2(hp.x - EP.x, hp.z - EP.z), lt, { s: 1.75, tint: 0xffe070, flash: Math.max(0.3, fl) }); Y.glows.add(EP.clone().add(V(0, 1.4, 0)), null, 5.5, 0xffd23f);
        for (let i = 0; i < 3; i++) { const q = (lt * 4 + i / 3) % 1; Y.bolts.add(EP.clone().add(V(0, 1.2, 0)), Math.floor(lt * 8) + i * 7, q < 0.3 ? 1 : 0); } }
      else { const a = lt - dn; if (a < 0.6) Y.puffs.add(EP.clone().add(V(0, 1 + a, 0)), (0.6 + eo(a * 3) * 2) * (1 - sm(0.3, 0.6, a)), 0xfff2b0); if (a < 0.25) Y.glows.add(EP.clone().add(V(0, 1, 0)), null, 12 * (1 - a / 0.25), 0xffd23f);
        // the chest drops and bounces, then bursts open
        const ch = Y.chest, bh = Math.abs(Math.sin(a * 7)) * Math.max(0, 1.2 - a * 1.4); ch.visible = true; ch.position.copy(EP).add(V(0, bh, 0)); ch.rotation.y = Math.atan2(hp.x - EP.x, hp.z - EP.z); ch.scale.setScalar(1.1);
        const op = sm(dr - 0.1, dr + 0.25, lt); Y.lid.rotation.x = -op * 1.9; Y.beam.material.opacity = op * 0.45;
        if (lt > dr) { const b = lt - dr; for (let i = 0; i < 30; i++) { const r = rng(i * 5 + 1), aa = r() * TAU, sp = 2 + r() * 3, vy = 4 + r() * 3, tt = Math.min(b, 1.2), pp = EP.clone().add(V(Math.cos(aa) * sp * tt, 0.6 + vy * tt - 6 * tt * tt, Math.sin(aa) * sp * tt));
            if (pp.y > 0) Y.gems.add(pp, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), b * 6 + i), 1.1, i % 2 ? "#ffd23f" : "#fff2a0"); } } }
      const mid = hp.clone().lerp(EP, 0.5), k = ease(clamp(lt / D));
      const sideE = V(dirE.z, 0, -dirE.x); aimS(cam, hp.clone().addScaledVector(dirE, -lerp(4.2, 3.6, k)).addScaledVector(sideE, lerp(1.6, 1.2, k)).add(V(0, lerp(1.7, 2.0, k), 0)), EP.clone().lerp(hp, 0.3).add(V(0, 0.9, 0)), 50); if (lt > dn && lt < dn + 0.4) shake(cam, 0.06, lt);
      runPose(finn, C, t, { expr: lt > dr ? "happy" : "determined" });
      if (lt > dn) pop("ELITE DOWN!", W * 0.5, H * 0.16, dn, lt, 110, "#ffd23f", Math.max(0.3, dr - dn - 0.05));
      if (lt > dr) tag("TREASURE!", clamp((lt - dr) * 3), H * 0.15, "#ffd23f", 96);
      return R0({ capY: H * 0.8 });
    },

    // 14. But one wrong turn, and his health is almost gone. (Finn runs into a dead end of graves and gets mobbed: bump,
    // bump, his bar drops red)
    close(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 110 + lt, wt = wordAt(sh, "s11", /^turn/i, 0.3), al = wordAt(sh, "s11", /^almost/i, 0.7); clockAt(t); Y.tick(lt);
      const pin = V(-9.5, 0, 4.5), path = (tt) => { const l = tt - 110; return l < wt ? pin.clone().add(V(4.2 - l * 4.2 / wt, 0, -1.8 + l * 1.8 / wt)) : pin.clone().add(V(Math.sin(l * 9) * 0.08, 0, 0)); }, hp = path(t);
      Y.focus(hp, 12);
      // the mob: they close in round him from the open side and bump him
      const mob = ringIn(Math.max(0, lt - wt * 0.5), { n: 60, seed: 81, C: () => hp, R0: 2.2, depth: 9, sp: 2.2, types: ["zombie", "skeleton", "imp", "zombie", "slime", "bat"] });
      for (const m of mob) { if (Math.cos(m.a - 0.0) < -0.75) continue; const d = Math.max(1.15 + (m.i % 3) * 0.3, m.d), p = hp.clone().add(V(Math.cos(m.a) * d, 0, Math.sin(m.a) * d)); Y.horde.add(m.ty, p.x, p.z, Math.atan2(hp.x - p.x, hp.z - p.z), m.life, { s: 1, lean: d < 1.5 ? 0.12 * Math.abs(Math.sin(lt * 9 + m.i)) : 0 }); }
      const hpv = lerp(0.85, 0.12, sm(wt, al + 0.3, lt)), hitk = lt > wt + 0.2 ? Math.abs(Math.sin(lt * 9)) : 0;
      const k = ease(clamp(lt / D)); aimS(cam, hp.clone().add(V(lerp(3.0, 2.3, k), lerp(3.0, 2.5, k), lerp(-1.4, -0.6, k))), hp.clone().add(V(0, 0.45, 0)), 50); if (lt > wt + 0.2) shake(cam, 0.03 * hitk, lt);
      if (lt < wt) runPose(finnHi, path, t, { expr: "determined", dir: -1 });
      else P(finnHi, { pos: hp, dir: 1, expr: lt > al ? "cry" : "shock", sweat: 1, crouch: 0.3, armA: [2.7, 0.3], armB: [2.6, 0.3], tint: hitk > 0.8 ? "#ffb0b0" : null, t: lt });
      const fh = head(finnHi); if (lt > wt) { kit.sweat(fh.clone().add(V(0.3, 0.2, 0)), lt, 1); stars(fh.clone().add(V(0, 0.3, 0)), lt, sm(wt + 0.2, wt + 0.5, lt)); }
      hpBar(hp, hpv, 1, lt); redEdge(sm(al - 0.3, al + 0.2, lt), lt);
      return R0({ capY: H * 0.8, post: dofTo(fh, 0.0006, 0.006) });
    },

    // 15. Roast chicken! Plus thirty health. Saved! (a glowing roast chicken pops out of a poof; Finn dives; the bar refills)
    chicken(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 113 + lt, th = wordAt(sh, "s12", /^thirty/i, 0.5), sv = wordAt(sh, "s12", /^saved/i, 0.8); clockAt(t); Y.tick(lt);
      const pin = V(-9.5, 0, 4.5), CK = pin.clone().add(V(-0.5, 0, 1.7)), grab = th - 0.15, hp = pin.clone().lerp(CK, eo((lt - 0.25) / Math.max(0.3, grab - 0.25)));
      Y.focus(hp, 12);
      const mob = ringIn(2, { n: 60, seed: 81, C: () => pin, R0: 2.2, depth: 9, sp: 2.2, types: ["zombie", "skeleton", "imp", "zombie", "slime", "bat"] });
      // the chicken
      if (lt < grab) { const ch = Y.chicken; ch.visible = true; ch.position.copy(CK).add(V(0, 0.05 + Math.abs(Math.sin(lt * 5)) * 0.12, 0)); ch.rotation.y = lt * 2; ch.scale.setScalar(1.25); if (lt < 0.3) Y.puffs.add(CK.clone().add(V(0, 0.5, 0)), 1.2 * (1 - lt / 0.3), 0xffffff); }
      // after the grab the knives and blades clear the mob round him
      const clear = sm(grab, sv + 0.2, lt);
      for (const m of mob) { if (Math.cos(m.a) < -0.75) continue; const d = Math.max(1.15 + (m.i % 3) * 0.3, m.d) + clear * 2.5, p = pin.clone().add(V(Math.cos(m.a) * d, 0, Math.sin(m.a) * d)); if (hsh(m.i, 7) < clear) { if (hsh(m.i, 9) > clear - 0.15) Y.puffs.add(p.clone().add(V(0, 0.6, 0)), 0.7, 0xe8dcff); continue; }
        Y.horde.add(m.ty, p.x, p.z, Math.atan2(hp.x - p.x, hp.z - p.z), m.life + lt, {}); }
      if (lt > grab) Y.orbit(hp, 3, ORB, -lt * 3.6, 0.36, 1.3);
      const k = ease(clamp(lt / D)); aimS(cam, pin.clone().add(V(lerp(-4.0, -4.4, k), lerp(2.3, 2.6, k), lerp(0.4, 1.0, k))), (lt < grab ? pin.clone().lerp(CK, 0.5) : hp.clone()).add(V(0.3, 0.5, 0)), 50);
      if (lt < grab) P(finnHi, { pos: hp, dir: -1, walk: lt * 3, amt: 1, tilt: 0.3, expr: "shock", sweat: 1, armA: [1.6, 0.2], armB: [1.6, 0.2], t: lt });
      else P(finnHi, { pos: hp, dir: 1, expr: lt > sv - 0.1 ? "happy" : "grin", armA: [2.6, 0.2], armB: [0.4, 0.6], props: { A: null }, t: lt, bounce: Math.abs(Math.sin(lt * 8)) * 0.03 });
      const hpv = lt < grab ? 0.12 : lerp(0.12, 0.42, eo((lt - grab) / 0.4)); hpBar(hp, hpv, 1, lt); redEdge(1 - sm(grab, grab + 0.4, lt), lt);
      const fh = head(finnHi);
      if (lt > grab) { pop("+30", W * 0.62, H * 0.34, grab, lt, 160, "#7dffb0", 1.2, 0.05); Y.glows.add(hp.clone().add(V(0, 0.1, 0)), null, 1.6 * (1 - clamp((lt - grab) / 0.5)), 0x7dffb0); }
      if (lt > sv - 0.1) steam(fh.clone().add(V(0, 0.35, 0)), lt, 1);
      return R0({ capY: H * 0.8, post: dofTo(fh, 0.0005, 0.006) });
    },

    // 16. Then the swarm hits. From every side at once. (straight down from high above: a ring of thousands closing in)
    swarm(lt, sh) {
      const cam = use(Y), D = sh.dur, t = 125 + lt; clockAt(t); Y.tick(lt);
      const C = loop(0, 0, 3, 0.5, 0), hp = C(t), ring = ringIn(lt + 0.5, { n: 3200, seed: 91, C, R0: 13, depth: 22, sp: 3.2, types: ["bat", "bat", "bat", "imp"] });
      for (const m of ring) { if (m.d < ORB + 0.3) { if (m.d > ORB - 0.3 && m.i % 3 === 0) Y.puffs.add(m.p.clone().add(V(0, 1, 0)), 0.35, 0xe8dcff); continue; } Y.horde.add(m.ty, m.p.x, m.p.z, m.yaw, m.life, { s: 1.25 }); }
      Y.focus(hp, 34); Y.orbit(hp, 3, ORB, -t * 3.4, 0.36, 1.6);
      const k = ease(clamp(lt / D)), a = lt * 0.18; aimS(cam, hp.clone().add(V(Math.sin(a) * lerp(1, 3, k), lerp(52, 17, k), Math.cos(a) * lerp(1, 3, k))), hp.clone(), 50);
      Y.rings.add(hp.clone().add(V(0, 0.06, 0)), null, V(1.1, 1, 1.1), new THREE.Color(0xffd23f).multiplyScalar(1.4));
      cam.up.set(Math.sin(a + 0.6), 0, -Math.cos(a + 0.6)); cam.lookAt(hp);
      runPose(finn, C, t, { expr: "shock" });
      tag("SWARM!", clamp(lt * 3), H * 0.14, "#c08aff", 110);
      return R0({ capY: H * 0.84 });
    },

    // 17. Finn doesn't stop. He doesn't fight. He just runs, and the storm breaks the horde. (SLOW MOTION: a full circle
    // round Finn mid-stride while every weapon shreds the swarm; then speed snaps back and the horde blows apart)
    storm(lt, sh) {
      const cam = use(Y), D = sh.dur, br = wordAt(sh, "s14", /^breaks/i, 0.75); Y.tick(lt);
      const slow = lt < br - 0.15 ? 0.22 : 1, ts = lt < br - 0.15 ? lt * 0.22 : (br - 0.15) * 0.22 + (lt - br + 0.15), t = 130 + ts; clockAt(t);
      const C = loop(0, 0, 5, 0.42, 1.2), hp = C(t), K = [["orbit", 3, ORB, ORB + 0.3], ["knife", 2, 2.5, 7], ["axe", 1.2, 3.5, 7], ["zap", 1.8, 3, 10], ["fire", 0.6, 5, 9]];
      const o = { n: 1400, seed: 101, C, lag: 0.3, R0: 20, types: [["bat", 3], ["zombie", 3], ["skeleton", 2], ["imp", 1.5], ["ghost", 1.2], ["slime", 1], ["brute", 0.4]], kill: K, sp: 1.5 };
      o.frost = novaDraw(C, t, { period: 2.2, R: 7, off: 130.2 });
      // the break: after "breaks" everything left in the ring is flung out in poofs
      const bk = lt - br; if (bk > 0) { const R = lerp(2, 30, eo(bk / 0.9)); o.cull = (p) => p.distanceTo(hp) < R; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, rr = R + (i % 5) * 0.6 - 1; Y.puffs.add(hp.clone().add(V(Math.cos(a) * rr, 0.6 + (i % 3) * 0.4, Math.sin(a) * rr)), 1.1 * (1 - clamp(bk / 1.2)), 0xffffff); }
        Y.rings.add(hp.clone().add(V(0, 0.1, 0)), null, V(R, 1, R), new THREE.Color(0xffe8a0).multiplyScalar(1.5 * (1 - clamp(bk / 1)))); }
      drawField(t, o); Y.focus(hp, 22); Y.orbit(hp, 6, ORB, -t * 3.6, 0.36, 1.3);
      const k = clamp(lt / D), a = lerp(-0.4, TAU * 0.9, ease(clamp(lt / br))) + (bk > 0 ? bk * 0.4 : 0), d0 = lerp(5.2, 4.6, Math.sin(k * Math.PI)), h0 = lerp(2.2, 1.6, Math.sin(k * 2.5)), d = bk > 0 ? lerp(d0, 10, eo(bk / 1.2)) : d0, hh = bk > 0 ? lerp(h0, 6, eo(bk / 1.2)) : h0;
      aimS(cam, hp.clone().add(V(Math.sin(a) * d, hh, Math.cos(a) * d)), hp.clone().add(V(0, 0.75, 0)), 50);
      runPose(finnHi, C, t, { expr: bk > 0 ? "grin" : "determined", cad: 2.6 });
      const fh = head(finnHi); if (bk < 0) kit.sweat(fh.clone().add(V(0.32, 0.18, 0)), ts * 2, 0.8);
      if (bk > 0) { flash(0.6 * (1 - clamp(bk / 0.2))); if (bk < 0.5) shake(cam, 0.05, lt); }
      if (slow < 1) kit.draw((g) => { g.save(); g.globalAlpha = 0.18; g.fillStyle = "#3a1a6a"; g.fillRect(0, 0, W, H); g.restore(); });
      return R0({ capY: H * 0.8, post: slow < 1 ? dofTo(fh, 0.0004, 0.005) : {} });
    },

    // 18. 2:30. The ground splits open. The Bone Colossus rises. (the clock hits 2:30 and goes red; the crack; it rises)
    boss(lt, sh) {
      const cam = use(Y), D = sh.dur, sp = wordAt(sh, "s15", /^splits/i, 0.35), ri = wordAt(sh, "s15", /^bone/i, 0.65), cl = wordAt(sh, "s15", /^the$/i, 0.2); Y.tick(lt);
      const tc = 149.2 + lt; clockAt(Math.min(150, tc), tc >= 150 ? 1 : 0);
      const C = loop(0, 1.2, 0.7, 0.6, 0), hp = C(lt), BP = V(0, 0, -6);
      if (lt < cl - 0.05) { // the clock tower, close
        aimS(cam, V(0.8, 6.5, -16), V(0, 10.6, -36.6), lerp(34, 30, clamp(lt / cl))); if (tc >= 150) shake(cam, 0.02, lt); Y.focus(V(0, 8, -38), 20);
        if (tc >= 150) pop("2:30", W / 2, H * 0.22, 150 - 149.2, lt, 220, "#ff5d5d", 1.2);
        return R0({ capY: H * 0.8, fx: { vignette: 0.3 } });
      }
      const l = lt - cl, rise = 0.12 * sm(sp - 0.2, sp + 0.3, lt) + 0.88 * sm(ri - 0.3, ri + 1.1, lt);
      const o = { n: 700, seed: 111, C, lag: 0.3, R0: 20, types: C_ALL, kill: K_ALL, sp: 1.2, cull: (p) => p.distanceTo(BP) < 3 + rise * 2 }; drawField(150 + lt * 0.5, { ...o }); Y.orbit(hp, 6, ORB, -lt * 3.4, 0.36, 1.3);
      Y.crack.visible = true; Y.crack.position.set(BP.x, 0.03, BP.z); const ck = sm(sp - 0.25, sp + 0.4, lt); Y.crack.scale.setScalar(0.3 + ck * 0.9); Y.crackLight.position.set(BP.x, 0.6, BP.z); Y.crackLight.intensity = 14 * ck;
      Y.bossPose(BP, rise, lt, { roar: sm(ri + 0.5, ri + 0.9, lt), reach: sm(ri + 0.3, D, lt) * 0.6, glow: 0.4 + 0.6 * rise }); Y.horde.clear(BP.clone().add(V(0, 3.5, 0)), 3);
      for (let i = 0; i < 60; i++) { const r = rng(i * 3 + 7), u = ((lt - sp) * 0.9 + r()) % 1; if (lt < sp - 0.1) break; const a = r() * TAU, rr = 1.5 + r() * 4; Y.rubble.add(BP.clone().add(V(Math.cos(a) * rr * (1 + u), u * 7 - u * u * 6, Math.sin(a) * rr * (1 + u))), new THREE.Quaternion().setFromEuler(new THREE.Euler(u * 9, i, 0)), 0.5 + r() * 0.9); }
      Y.focus(hp.clone().lerp(BP, 0.5), 18);
      const k = ease(clamp(l / (D - cl))); aimS(cam, hp.clone().add(V(lerp(1.5, 1.1, k), lerp(0.55, 0.4, k), lerp(3.4, 4.2, k))), BP.clone().add(V(0, lerp(2.4, 5.2, rise), 0)), lerp(56, 64, k)); shake(cam, 0.04 * ck, lt);
      runPose(finnHi, C, lt, { expr: "shock", sweat: 1, armA: [2.5, 0.3], armB: [2.4, 0.3] });
      if (lt > ri + 0.2) tag("THE BONE COLOSSUS", clamp((lt - ri - 0.2) * 3), H * 0.12, "#ff5d5d", 74);
      return R0({ capY: H * 0.86, fx: { vignette: 0.35 } });
    },

    // 19. Finn still can't fight. He doesn't need to. (Finn runs rings round the giant, his storm hammering it; a grin)
    finale(lt, sh) {
      const cam = use(Y), D = sh.dur, nd = wordAt(sh, "s16", /^need/i, 0.7); Y.tick(lt); clockAt(152 + lt, 1);
      const BP = V(0, 0, -6), C = loop(BP.x, BP.z, 9, 0.38, 1.4), hp = C(lt), t = 152 + lt;
      const o = { n: 900, seed: 121, C, lag: 0.3, R0: 20, types: C_ALL, kill: K_ALL, sp: 1.3, cull: (p) => p.distanceTo(BP) < 6 }; o.frost = novaDraw(C, t, { period: 2.6, R: 6, off: 0.5 }); drawField(t, o); Y.orbit(hp, 6, ORB, -t * 3.6, 0.36, 1.3);
      Y.crack.visible = true; Y.crack.position.set(BP.x, 0.03, BP.z); Y.crack.scale.setScalar(1.2); Y.crackLight.position.set(BP.x, 0.6, BP.z); Y.crackLight.intensity = 10;
      Y.bossPose(BP, 1, lt + 4, { roar: 0.4 + 0.3 * Math.sin(lt * 3), reach: 0.5, yaw: Math.atan2(hp.x - BP.x, hp.z - BP.z) * 0.6 }); Y.horde.clear(BP.clone().add(V(0, 4, 0)), 3);
      for (let i = 0; i < 4; i++) { const q = (lt * 3 + i / 4) % 1; if (q < 0.25) Y.bolts.add(BP.clone().add(V(Math.sin(i * 2) * 1.5, 6 + i, Math.cos(i * 2) * 1.5 + 1)), Math.floor(lt * 3) * 5 + i, 1, 0.16); }
      Y.focus(hp.clone().lerp(BP, 0.4), 20);
      const v = vel(C, lt).normalize(), side = V(v.z, 0, -v.x), k = ease(clamp(lt / D));
      const rad = hp.clone().sub(BP).setY(0).normalize(), cpF = hp.clone().addScaledVector(rad, lerp(4.4, 3.8, k)).addScaledVector(v, lerp(1.6, 0.6, k)).add(V(0, lerp(0.7, 0.9, k), 0));
      aimS(cam, cpF, hp.clone().add(V(0, 0.9, 0)).lerp(BP.clone().add(V(0, 5.5, 0)), lerp(0.42, 0.5, k)), 60);
      runPose(finnHi, C, lt, { expr: lt > nd ? "grin" : "determined", back: false, cad: 2.6 });
      return R0({ capY: H * 0.8 });
    },
  };
  function ei2(k) { return k * k * (3 - 2 * k); }
  const XF = { bats: 0.3, rule: 0.25, fifty: 0.25 };
  for (const k of Object.keys(SH)) { const f = SH[k]; SH[k] = (lt, sh, t) => { const r = f(lt, sh, t); Y.finish(); return r; }; }
  // Finn's card leans back toward a high camera, so seen from above he still reads (not a sliver)
  const lean = (cur) => { const cam = cur.camera; kit.all.forEach((c) => { if (!c.group.visible) return; const p = c.group.position, dx = cam.position.x - p.x, dz = cam.position.z - p.z, el = Math.atan2(cam.position.y - p.y - 0.6, Math.hypot(dx, dz));
    c.card.rotation.x = -clamp(el - 0.25, 0, 1.3) * 0.85; }); };
  const r0 = kit.makeRoute(SH, { CAPY: {}, update: (cur) => lean(cur), cta: { at: (a, b, wt) => ({ freeText: "JUST KEEP RUNNING", chips: [["HORDE BREAKER", "#ff5d5d"]], tFree: a.t + 0.05, genres: [wt(a, /^horde/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
