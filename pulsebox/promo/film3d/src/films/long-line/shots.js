// WHY THE LONGEST LINE LOST (Night Market). Two A.M. at the night market: the stall with the longest line in town is
// empty and its owner is purple with rage, while across the street the stall with no line at all has a tip jar
// spilling over. Rewind to 6 PM. Big Gus has the longest line in town (he even made a sign) and cooks one bowl at a
// time; Mei, across the street, has no line at all and a little cart with all four stations. Gus laughs so hard his
// hat falls off. The why (Night Market's real rules): the longer your queue, the fewer people stop (passers-by see
// the line and keep walking), everyone who gives up waiting costs you stars, and serving one customer after another
// builds a streak that multiplies the tips. Mei tosses the wok right when it glows (PERFECT!), serves one after
// another (STREAK x3, x5) while the 10 PM rush makes Gus's line longer and angrier. The food critic takes one look at
// it and crosses the street; served in seconds, he loves it. The longest line didn't lose because it was long: it
// lost because it was slow. And Gus finally gets in line. At Mei's.
// The clean look: rich lantern colours on deep blues, smooth cel shading, no grain. Drawn people (paperfolk) in a
// cel-shaded present-day market street (nightmarket.js), dusk -> night -> 2 AM.
import * as THREE from "three";
import { createNightMarket, GUS, MEI, CLOCK, HALF } from "../../sets/nightmarket.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const GUSS = { ...BIG, h: 1.62, headR: 0.33, bw: 0.8, bh: 0.7, top: "#f4f0e6", bottom: "#3a3a4a", split: 0.3, pattern: "apron", patC: "#c8282e", apron: "#c8282e", belt: "#2a2020",
  hat: "chef", hatC: "#ffffff", band: "#c8282e", hair: "sides", hairC: "#2a2222", mustache: "#2a2222", brows: "#2a2222" };
const MEIS = { ...BIG, h: 1.25, headR: 0.28, bw: 0.42, bh: 0.4, top: "#2ab8b0", bottom: "#2a3a5a", split: 0.36, pattern: "apron", patC: "#f4efe4", apron: "#f4efe4", belt: "#4a3020",
  hat: "headband", hatC: "#ff5a8a", band: "#ff5a8a", hair: "bun", hairC: "#1a1a2a", brows: "#1a1a2a", freckles: true };
const CRITIC = { ...BIG, h: 1.62, headR: 0.27, bw: 0.46, bh: 0.8, top: "#2a2440", bottom: "#2a2440", split: 0, pattern: "buttons", patC: "#8a7aa8", belt: "#1a1020",
  hat: "bowler", hatC: "#1a1020", band: "#c8a040", hair: "sides", hairC: "#3a3030", mustache: "#3a3030", brows: "#2a2222", glasses: "#1a1020" };
const CLOTH = ["#3ec5ff", "#ff5a8a", "#5cf28a", "#ffd23f", "#c77dff", "#ff8a3a", "#2a5a9a", "#e8e8f0", "#c8323a", "#2ab8b0", "#8a6aa8", "#4a7a3a"];
const FOLK = (i) => ({ ...BIG, h: 1.16 + (i % 3) * 0.07, headR: 0.27, bw: 0.48 + (i % 2) * 0.06, bh: 0.6, top: CLOTH[i % CLOTH.length], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a", "#2a2a30"][i % 4], split: 0.3,
  pattern: ["tee", "hoodie", "tie", "stripes", "plaid", "tee", "cardigan", "hoodie", "tie", "tee", "stripes", "buttons"][i % 12], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020",
  hat: ["none", "cap", "none", "boater", "none", "none", "cap", "none", "bowler", "none", "headband", "none"][i % 12], hatC: ["#000", "#3a6ab8", "#000", "#e6cf8a", "#000", "#000", "#c8323a", "#000", "#2a2a30", "#000", "#ffd23f", "#000"][i % 12], band: "#8a2a2e",
  hair: ["tuft", "sides", "bangs", "none", "curly", "ponytail", "sides", "long", "none", "spiky", "bun", "tuft"][i % 12], hairC: ["#2a2222", "#5a3a22", "#1a1a2a", "#000", "#3a2a22", "#c8a050", "#2a2222", "#6a3a22", "#000", "#2a2222", "#1a1a2a", "#c84a2a"][i % 12],
  mustache: [null, null, null, "#3a2a22", null, null, null, null, "#2a2222", null, null, null][i % 12], brows: "#2a2222", glasses: i % 5 === 3 ? "#2a2222" : null });

export async function makeShots(renderer, tl) {
  const G = await createNightMarket();
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { reachA: 1, reachB: 1, fume: 0, ...o });
  const gus = mk(GUSS, { res: 1.8 }), gusHi = mk(GUSS, { res: 3.2 }), mei = mk(MEIS, { res: 1.8 }), meiHi = mk(MEIS, { res: 3.2 }), critic = mk(CRITIC, { res: 2.2 });
  const folk = Array.from({ length: 14 }, (_, i) => mk(FOLK(i), { res: 1.15 }));
  const gu = G.gus.userData, me = G.mei.userData;
  kit.onReset(() => { me.ring.visible = false; me.noodles.position.set(0, 0, 0); me.noodles.rotation.set(0, 0, 0); gu.brag.rotation.set(0, 0, 0); gu.brag.position.set(2.85, 0, 1.0); me.setJar(0.1); me.sticks.forEach((s) => s.rotation.set(0, 0, 0)); });

  // ------------------------------------------------------------------ places
  const GUS_AT = V(0.15, 0.4, -6.0), MEI_AT = V(1.2, 1.0, 5.8);   // behind the counters (Mei on her step crate)
  const GQ = (i) => V(0.35 + i * 0.92 + Math.sin(i * 2.1) * 0.06, 0, -3.25 + Math.sin(i * 1.3) * 0.12);   // Gus's line runs east along the stalls
  const MQ = (i) => V(1.05 + i * 0.9, 0, 3.55);                                                            // Mei's (never more than one)
  const WOK_M = V(0.75, 1.84, 5.05), JAR = V(-0.2, 1.23, 4.5), SIGN = V(2.85, 2.55, -4.0), GWOK = V(0.8, 1.98, -5.1);
  const F = (c, o) => P(c, { ...o });
  const gusStand = (c, o = {}) => P(c, { pos: GUS_AT.clone().add(o.d || V(0, 0, 0)), dir: o.dir ?? 1, ...o });
  const meiStand = (c, o = {}) => P(c, { pos: MEI_AT.clone().add(o.d || V(0, 0, 0)), dir: o.dir ?? -1, ...o });
  const gusWorks = (c, lt, o = {}) => gusStand(c, { expr: "smug", armB: [1.5 + Math.sin(lt * 3) * 0.2, 0.6], armA: [0.5, 0.3], ...o });   // stirring the one wok, slowly
  const meiWorks = (c, lt, o = {}) => meiStand(c, { expr: "happy", armA: [1.6 + Math.sin(lt * 11) * 0.35, 0.5], armB: [1.4 + Math.cos(lt * 13) * 0.35, 0.5], bounce: Math.abs(Math.sin(lt * 9)) * 0.03, ...o });

  // the queue in front of Gus: n people, the first `cards` of them drawn folk, the rest tiny people further back
  const gusLine = (lt, n, o = {}) => {
    const cards = Math.min(n, o.cards ?? 10);
    for (let i = 0; i < cards; i++) { const c = folk[i], p = GQ(i), mood = typeof o.expr === "function" ? o.expr(i) : o.expr ?? (i < 3 ? "bored" : "neutral");
      P(c, { pos: p, dir: -1, expr: mood, fume: o.fume ? o.fume(i) : 0, walk: o.tap ? lt * 3 + i : 0, amt: o.tap ? 0.15 : 0, armA: o.arms ? [0.3 + 0.2 * Math.sin(lt * 4 + i), 0.9] : null, props: o.props ? o.props(i) : {} }); }
    const T = G.tiny.userData; for (let i = cards; i < n; i++) { const p = GQ(i); T.put(p.x, p.z, { ry: -Math.PI / 2, bob: o.tap ? lt * 3 + i : 0, col: i }); }
  };
  // the crowd strolling through (tiny people), deterministic; `avoid` bends paths away from Gus's line, `stop` sends some to Mei's
  const strollers = (t, n = 160, o = {}) => { const T = G.tiny.userData, r = rng(o.seed || 5);
    for (let i = 0; i < n; i++) { const dir = r() < 0.5 ? 1 : -1, sp = (1.0 + r() * 0.6) * dir, z0 = (r() - 0.5) * 4.4, x = ((r() * 220 + sp * t) % 220 + 220) % 220 - 110;
      const zz = o.spread ? z0 * o.spread : z0; if (o.clear && Math.abs(x - o.clear[0]) < o.clear[1]) continue; T.put(x, zz, { ry: dir > 0 ? Math.PI / 2 : -Math.PI / 2, bob: t * 6 + i }); } };
  const crowdBack = (n, o = {}) => { const T = G.tiny.userData, r = rng(o.seed || 9); for (let i = 0; i < n; i++) { const side = r() < 0.5 ? -1 : 1, x = (r() - 0.5) * 200; if (Math.abs(x) < (o.gap ?? 8)) continue; T.put(x, side * (HALF - 0.6 - r() * 0.6), { ry: side > 0 ? 0 : Math.PI }); } };

  // ------------------------------------------------------------------ the loud bits
  const impact = (lt, tH, big = 1) => { const d = lt - tH; if (d < 0) return { flash: 0, shake: 0 }; return { flash: d < 0.05 ? 0.7 * big : Math.max(0, 0.35 * big * (1 - (d - 0.05) / 0.18)), shake: big * 0.5 * Math.exp(-d * 7) * (d < 0.6 ? 1 : 0) }; };
  const shakeCam = (cam, amt, lt) => { if (amt <= 0) return; cam.position.x += Math.sin(lt * 71) * amt * 0.2; cam.position.y += Math.cos(lt * 63) * amt * 0.2; cam.rotateZ(Math.sin(lt * 57) * amt * 0.04); };
  const streaks = (k, ang = 0, lt = 0, col = "#ffffff") => kit.draw((g) => { if (k <= 0) return; const r = rng(3 + Math.floor(lt * 30) * 5); g.save(); g.translate(W / 2, H / 2); g.rotate(ang); g.globalAlpha = clamp(k) * 0.8; g.fillStyle = col;
    for (let i = 0; i < 36; i++) { const y = (r() - 0.5) * 2400, x = (r() - 0.5) * 1600, l = 300 + r() * 900, w = 3 + r() * 9; g.fillRect(x - l / 2, y, l, w); } g.restore(); });
  const word = (p, text, k, fill = "#ffd23d", px = 150, rot = -0.1) => kit.draw((g) => { if (k <= 0 || k > 1) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.5 * eo(k * 4) - 0.1 * k; kit.ink(g, text, x, y, px * s, fill, rot, clamp((1 - k) * 4)); });
  const word2 = (x, y, text, k, fill = "#ffd23d", px = 150, rot = -0.1) => kit.draw((g) => { if (k <= 0 || k > 1) return; const s = 0.6 + 0.5 * eo(k * 4) - 0.1 * k; kit.ink(g, text, x, y, px * s, fill, rot, clamp((1 - k) * 4)); });
  // a game-style pop (like Night Market's own: "+$5 tip!", "STREAK x3!", "PERFECT!"), rising and fading
  const pop = (p, text, k, fill = "#ffd23f", px = 92) => kit.draw((g) => { if (k <= 0 || k > 1) return; const [x, y] = kit.toScreen(p); kit.ink(g, text, x, y - eo(k) * 140, px * (0.8 + 0.3 * eo(k * 5)), fill, -0.06, clamp((1 - k) * 3)); });
  // a star rating (0..5) over a point, like the game's reputation stars; `drop`: a star falling off (index, 0..1)
  const STAR = (g, x, y, r, fill) => { g.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, rr = j % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = r * 0.16; g.strokeStyle = "#1d1b1f"; g.lineJoin = "round"; g.stroke(); };
  const stars = (p, val, o = {}) => kit.draw((g) => { const [x0, y0] = o.screen || kit.toScreen(p), r = o.r ?? 46, sp = r * 2.25; g.save(); g.globalAlpha = o.a ?? 1;
    g.fillStyle = "rgba(20,16,40,.72)"; const bw = sp * 5 + r * 0.6, bh = r * 2.5; g.beginPath(); g.roundRect(x0 - bw / 2, y0 - bh / 2, bw, bh, bh / 2); g.fill(); g.lineWidth = 5; g.strokeStyle = "#ffd23f"; g.stroke();
    for (let i = 0; i < 5; i++) { const x = x0 + (i - 2) * sp, f = clamp(val - i); STAR(g, x, y0, r, "rgba(255,255,255,.22)"); if (f > 0) { g.save(); g.beginPath(); g.rect(x - r, y0 - r, r * 2 * f, r * 2); g.clip(); STAR(g, x, y0, r, "#ffd23f"); g.restore(); } }
    if (o.drop) { const [i, k] = o.drop; if (k > 0 && k < 1) { const x = x0 + (i - 2) * sp + k * 90, y = y0 + k * k * 700; g.save(); g.translate(x, y); g.rotate(k * 5); g.globalAlpha = 1 - k; STAR(g, 0, 0, r, "#ffd23f"); g.restore(); } }
    if (o.sparkle) kit.sparkle(p, o.sparkle, 0.8, 120);
    g.restore(); });
  // a patience bar over someone's head (the game shows one on every waiting customer): k 1 -> 0, green to red
  const patience = (p, k) => kit.draw((g) => { const [x, y] = kit.toScreen(p), w = 150, h = 24; g.save(); g.fillStyle = "rgba(20,16,40,.8)"; g.beginPath(); g.roundRect(x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 14); g.fill();
    g.fillStyle = k > 0.5 ? "#5cf28a" : k > 0.25 ? "#ffd23f" : "#ff4a4a"; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w * clamp(k), h, 8); g.fill(); g.restore(); });
  const label = (p, text, col = "#ffd23f", px = 56) => kit.draw((g) => { const [x, y] = kit.toScreen(p); kit.ink(g, text, x, y, px, col, 0, 1); });
  // a fake 'clock' stamp (top corner): the time of night, the way the game's clock runs from 6 PM to 2 AM
  const timeStamp = (txt, k = 1) => kit.draw((g) => { if (k <= 0) return; g.save(); g.globalAlpha = clamp(k); g.fillStyle = "rgba(20,16,40,.78)"; g.beginPath(); g.roundRect(W - 340, 120, 290, 104, 52); g.fill(); g.lineWidth = 6; g.strokeStyle = "#ffd23f"; g.stroke();
    g.font = "400 62px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(txt, W - 195, 176); g.restore(); });
  // a chef's hat drawn in ink (for the one that flies off)
  kit.chefHat = (g, r) => { g.lineWidth = r * 0.12; g.strokeStyle = "#1d1b1f"; g.fillStyle = "#ffffff"; g.lineJoin = "round"; g.beginPath(); g.roundRect(-r * 0.62, -r * 0.1, r * 1.24, r * 0.6, r * 0.1); g.fill(); g.stroke();
    for (const [cx, cy, rr] of [[-0.45, -0.35, 0.42], [0.45, -0.35, 0.42], [0, -0.6, 0.5]]) { g.beginPath(); g.arc(cx * r, cy * r, rr * r, 0, TAU); g.fill(); g.stroke(); }
    g.beginPath(); g.roundRect(-r * 0.62, -r * 0.1, r * 1.24, r * 0.6, r * 0.1); g.fill(); g.stroke(); };
  const puffs = (p, lt, k = 1) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p); g.save(); for (let i = 0; i < 4; i++) { const ph = (lt * 1.4 + i / 4) % 1, sd = i % 2 ? 1 : -1; g.globalAlpha = k * Math.sin(ph * Math.PI); g.fillStyle = "#ffffff"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 5;
    const cx = x + sd * (60 + ph * 70), cy = y - 20 - ph * 120, r = 18 + ph * 26; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.arc(cx + r * 0.7, cy + 4, r * 0.7, 0, TAU); g.fill(); g.stroke(); } g.restore(); });

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. Two A.M. The longest line in the market just lost. To a stall with no line at all.
    cold(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = Math.min(0.95, wordAt(sh, "h1", /^the$/i, 0.18) - 0.05), c2 = wordAt(sh, "h1", /^to$/i, 0.6) - 0.12;
      G.setMood("late"); G.clock.userData.set(26); G.tiny.userData.begin();
      if (lt < c1) {   // the street clock: two o'clock
        G.focus(CLOCK, 12); const f = CLOCK.clone().add(V(0, 4.3, 0));
        aim(cam, f.clone().add(V(0.5, -0.15, -2.4 + lt * 0.3)), f.clone().add(V(0, 0.05, 0)), 34); strollers(lt, 30, { seed: 3 }); G.tiny.userData.end();
        timeStamp("2:00 AM", sm(0.1, 0.3, lt));
        return { post: dofTo(f, 0.002, 0.01), capY: H * 0.7 };
      }
      if (lt < c2) {   // the longest line in the market... nobody. Gus alone, fuming purple, the brag sign beside him
        const l = lt - c1, k = ease(clamp(l / (c2 - c1))); G.focus(GUS, 14); strollers(lt, 30, { seed: 3 }); G.tiny.userData.end();
        gusStand(gusHi, { expr: "angry", fume: sm(0.2, 1.0, l), armA: [0.15, 0.2], armB: [0.15, 0.2], dir: 1 });
        aim(cam, V(lerp(-2.6, -1.6, k), 1.75, lerp(1.6, 0.4, k)), V(0.9, 1.75, -5.2), 40);
        return { post: dofTo(head(gusHi), 0.0012, 0.008), capY: H * 0.76 };
      }
      // whip across the street: Mei counting tips, the jar spilling over, a happy customer walking off with a bowl
      const l = lt - c2, whip = clamp(1 - l / 0.2); G.focus(MEI, 14); me.setJar(1.7); strollers(lt, 30, { seed: 3 }); G.tiny.userData.end();
      meiStand(meiHi, { expr: "laugh", armA: [1.9, 0.4], armB: [2.4 + Math.sin(lt * 9) * 0.3, 0.3], props: { B: "box" } });
      P(folk[2], { pos: V(-0.8 - l * 0.8, 0, 3.4), dir: -1, expr: "happy", walk: lt * 5, amt: 1, props: { A: "bowl" }, armA: [1.35, 0.4], bowlSteam: 1 });
      aim(cam, V(lerp(1.4, -0.4, 1 - whip), 1.9, lerp(-1.6, 0.6, 1 - whip)), V(lerp(-4, 0.6, 1 - whip), 1.6, 5.2), 40); streaks(whip, 0, lt);
      kit.sparkle(JAR.clone().add(V(0, 0.5, 0)), lt, 0.9, 110);
      return { post: dofTo(head(meiHi), 0.0012, 0.008), capY: H * 0.74 };
    },

    // 2. So why did the longest line lose? (the title, then the rewind to 6 PM)
    title(lt, sh) {
      const cam = use(G), D = sh.dur, rw = Math.max(D * 0.55, D - 1.1);
      G.tiny.userData.begin();
      if (lt < rw) {   // high over the street at 2 AM, the two stalls face to face; the question in big letters
        G.setMood("late"); G.focus(V(0.6, 0, 0), 20); const k = ease(lt / rw); G.clock.userData.set(26);
        gusStand(gus, { expr: "angry", fume: 0.8, armA: [0.2, 0.2], armB: [0.2, 0.2] }); meiStand(mei, { expr: "happy", armA: [2.5, 0.3], armB: [0.4, 0.3] }); me.setJar(1.7);
        strollers(lt + 4, 24, { seed: 3 }); G.tiny.userData.end();
        aim(cam, V(lerp(-4, -2.5, k), 2.3, 0.2), V(24, 4.2, 0), 46);
        kit.draw((g) => { const a = sm(0, 0.25, lt); g.save(); g.globalAlpha = a; g.fillStyle = "rgba(10,8,30,.35)"; g.fillRect(0, 0, W, H); g.restore();
          kit.ink(g, "WHY THE", W / 2, 360, 120 * (0.8 + 0.2 * eo(lt * 3)), "#ffffff", -0.05, a); kit.ink(g, "LONGEST LINE", W / 2, 500, 150 * (0.8 + 0.2 * eo(lt * 3 - 0.2)), "#ffd23f", -0.05, sm(0.1, 0.3, lt)); kit.ink(g, "LOST?", W / 2, 650, 170 * (0.8 + 0.2 * eo(lt * 3 - 0.4)), "#ff5a8a", -0.05, sm(0.2, 0.4, lt)); });
        return { capY: H * 0.8 };
      }
      // rewind: the clock hands spin backwards to six, the sky runs back to sunset
      const l = lt - rw, k = clamp(l / (D - rw)), h = lerp(26, 18, ease(k)); G.setMood(k < 0.55 ? "late" : "dusk"); G.clock.userData.set(h); G.focus(CLOCK, 10); G.tiny.userData.end();
      const f = CLOCK.clone().add(V(0, 4.3, 0)); aim(cam, f.clone().add(V(0.3, -0.1, -2.0)), f, 36); cam.rotateZ(Math.sin(l * 30) * 0.02);
      streaks(0.55, Math.PI / 2, lt, "#ffffff");
      kit.draw((g) => { kit.ink(g, "◀◀ REWIND", W / 2, 300, 110, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))); });
      timeStamp(h >= 24 ? `${Math.floor(h - 24) || 12}:00 AM` : `${Math.floor(h - 12)}:00 PM`, 1);
      return { fx: { chroma: 0.35 }, capY: H * 0.75 };
    },

    // 3. Six P.M. The night market opens. (the huge wide: the whole street from above, lanterns lighting up in a wave)
    aerial(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setMood("dusk", { waveX: lerp(-110, 110, sm(0.05, 0.95, lt / D)), lan: 1.0 }); G.focus(V(0, 0, 0), 120); G.clock.userData.set(18);
      G.tiny.userData.begin(); strollers(lt, 420, { seed: 11, spread: 1 }); crowdBack(80); G.tiny.userData.end();
      aim(cam, V(lerp(-72, -56, k), lerp(34, 26, k), lerp(20, 16, k)), V(lerp(20, 34, k), 6, 0), 50);
      timeStamp("6:00 PM", sm(0.1, 0.4, lt));
      return { capY: H * 0.7 };
    },

    // 4. Big Gus had the longest line in town. He even made a sign.
    gus(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s2", /^he$/i, 0.55) - 0.1; G.setMood("dusk", { lan: 1.0 }); G.clock.userData.set(18.6);
      G.tiny.userData.begin(); strollers(lt, 90, { seed: 4 }); gusLine(lt, 18, { expr: (i) => (i < 2 ? "happy" : i % 3 ? "neutral" : "bored") }); G.tiny.userData.end();
      if (lt < c1) {   // Gus, proud as anything, slowly stirring; the line stretching away down the street
        G.focus(GUS, 16); gusWorks(gusHi, lt, { expr: "smug" });
        const k = ease(lt / c1); aim(cam, V(lerp(-1.6, -1.0, k), 2.05, lerp(-1.0, -1.9, k)), head(gusHi).add(V(0.3, -0.25, 0)), 38);
        return { post: dofTo(head(gusHi), 0.0009, 0.006), capY: H * 0.78 };
      }
      // the sign: LONGEST LINE IN TOWN! (Gus beside it, thumb towards it)
      const l = lt - c1; G.focus(SIGN, 10); P(gus, { pos: V(3.75, 0, -4.3), expr: "grin", armA: [2.3, 0.2], armB: [0.4, 0.3], dir: -1 });
      aim(cam, SIGN.clone().add(V(-1.0, -0.7, lerp(6.4, 5.6, ease(l / (D - c1))))), SIGN.clone().add(V(0.1, -0.7, 0)), 40); kit.sparkle(SIGN, lt, 0.8, 200);
      return { post: dofTo(SIGN, 0.0012, 0.008), capY: H * 0.8 };
    },

    // 5. Across the street, Mei had no line at all. Gus laughed so hard his hat fell off.
    mei(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s3", /^gus$/i, 0.5) - 0.1; G.setMood("dusk", { lan: 1.0 }); G.clock.userData.set(18.8);
      G.tiny.userData.begin(); strollers(lt, 90, { seed: 4 }); gusLine(lt, 18, {}); G.tiny.userData.end();
      if (lt < c1) {   // over the heads of Gus's line, across the street: Mei, all alone, waving
        G.focus(MEI, 14); meiStand(meiHi, { expr: "happy", armA: [2.6 + Math.sin(lt * 8) * 0.25, 0.3], armB: [0.5, 0.3] }); gusWorks(gus, lt);
        const k = ease(lt / c1); aim(cam, V(1.2, 1.9, lerp(-2.2, -1.6, k)), V(1.1, 1.6, 5.2), 34);
        return { post: dofTo(head(meiHi), 0.0012, 0.008), capY: H * 0.78 };
      }
      // Gus laughs so hard his hat flies off
      const l = lt - c1, hk = sm(0.45, 0.95, l); G.focus(GUS, 12);
      gusStand(gusHi, { expr: "laugh", laughTears: 1, talk: 1, hatOff: l > 0.45 ? 1 : 0, tilt: Math.sin(lt * 14) * 0.08, armA: [0.9, 1.2], armB: [1.0, 1.3], bounce: Math.abs(Math.sin(lt * 14)) * 0.05 });
      aim(cam, head(gusHi).add(V(-0.95, -0.35, 2.15)), head(gusHi).add(V(0, -0.1, 0)), 40); shakeCam(cam, 0.08, lt);
      if (l > 0.45) { const hp = head(gusHi).add(V(0, 0.45, 0)); kit.draw((g) => { const [x, y] = kit.toScreen(hp), u = l - 0.45; g.save(); g.translate(x + u * 260, y - u * 900 + u * u * 500); g.rotate(u * 7); kit.chefHat(g, 120); g.restore(); }); }
      word(head(gusHi).add(V(0.9, 0.5, 0)), "HA HA HA!", clamp(l / 1.4), "#ffffff", 120);
      return { post: dofTo(head(gusHi), 0.0012, 0.008), capY: H * 0.78 };
    },

    // 6. But here's the thing about lines. The longer the queue, the fewer people stop. (the cutaway: the street from
    // straight above, passers-by streaming along; the line grows, and more and more of them keep walking)
    diagram(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s4", /^the$/i, 0.35) - 0.05; G.setMood("dusk", { lan: 1.0, sunI: 0.9 }); G.focus(V(4, 0, 0), 24);
      const n = Math.round(lerp(1, 15, sm(c1, D - 0.4, lt)));
      G.tiny.userData.begin(); gusLine(lt, n, { cards: 0, tap: false });
      // the passers: walking east along the street; the ones that reach the line look... and keep walking (or stop at Mei's)
      const T = G.tiny.userData, paths = [];
      for (let i = 0; i < 16; i++) { const x = -14 + ((lt * 1.6 + i * 2.1) % 30), z = -1.6 + (i % 4) * 1.0; T.put(x, z, { ry: Math.PI / 2, bob: lt * 6 + i, col: i + 3 }); paths.push([x, z]); }
      T.end();
      aim(cam, V(4, 30, 0.01), V(4, 0, 0), 38); cam.rotateZ(-Math.PI / 2);
      // the diagram drawn over it: arrows of walkers swerving past the line, a STOP meter that drains as the line grows
      const stop = clamp(1 - n / 9);
      kit.draw((g) => {
        g.save(); g.fillStyle = "rgba(10,20,50,.28)"; g.fillRect(0, 0, W, H); g.restore();
        // the line, outlined and labelled
        const a = kit.toScreen(GQ(0)), b = kit.toScreen(GQ(Math.max(0, n - 1)));
        g.save(); g.lineWidth = 10; g.strokeStyle = "#ffd23f"; g.setLineDash([26, 18]); g.lineCap = "round"; g.beginPath(); g.roundRect(Math.min(a[0], b[0]) - 60, Math.min(a[1], b[1]) - 60, Math.abs(b[0] - a[0]) + 120, Math.abs(b[1] - a[1]) + 120, 40); g.stroke(); g.restore();
        kit.ink(g, `LINE: ${n}`, Math.min(a[0], b[0]) + 140, Math.min(a[1], b[1]) - 110, 70, "#ffd23f", 0, 1);
        // passers-by arrows: straight on past the line (more of them as the line grows)
        const nk = Math.round(lerp(1, 5, stop < 1 ? 1 - stop : 0));
        for (let i = 0; i < 5; i++) { const y0 = 720 + i * 150, on = i < nk + (lt > c1 ? 0 : -5); g.save(); g.globalAlpha = on ? 0.95 : 0.25; g.lineWidth = 12; g.lineCap = "round"; g.strokeStyle = on ? "#ff5a8a" : "#5cf28a";
          g.beginPath(); g.moveTo(160, y0); g.bezierCurveTo(420, y0, 560, y0 + (on ? 0 : 90), 900, y0 + (on ? 0 : 200)); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); const ex = 900, ey = y0 + (on ? 0 : 200); g.moveTo(ex + 30, ey); g.lineTo(ex - 18, ey - 26); g.lineTo(ex - 18, ey + 26); g.fill(); g.restore(); }
        // the meter
        const mx = 120, my = 1360, mw = 840, mh = 70; g.save(); g.fillStyle = "rgba(20,16,40,.85)"; g.beginPath(); g.roundRect(mx - 20, my - 110, mw + 40, mh + 140, 30); g.fill(); g.lineWidth = 6; g.strokeStyle = "#ffffff"; g.stroke();
        g.font = "400 58px 'Luckiest Guy', Nunito"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("PEOPLE WHO STOP", mx, my - 52);
        g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.roundRect(mx, my, mw, mh, 20); g.fill(); g.fillStyle = stop > 0.5 ? "#5cf28a" : stop > 0.25 ? "#ffd23f" : "#ff4a4a"; g.beginPath(); g.roundRect(mx, my, Math.max(30, mw * stop), mh, 20); g.fill(); g.restore();
      });
      return { capY: H * 0.86 };
    },

    // 7. And everyone who gives up waiting costs you stars. (a patience bar drains; she storms off; a star falls)
    leave(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = D * 0.5; G.setMood("night"); G.clock.userData.set(20.5); G.focus(V(4, 0, -3), 16);
      G.tiny.userData.begin(); strollers(lt, 70, { seed: 6, clear: [5, 9] }); gusLine(lt, 16, { expr: (i) => (i === 4 ? (lt < c1 ? "worried" : "angry") : i < 4 ? "bored" : "neutral") }); G.tiny.userData.end();
      gusWorks(gus, lt, { expr: "smug" });
      // the customer giving up: 5th in line, her bar drains, she stomps off down the street
      const lp = GQ(4), go = clamp((lt - c1) / (D - c1)); const c = folk[4];
      if (lt < c1) patience(head(c).add(V(0, 0.6, 0)), 1 - sm(0, c1, lt) * 0.98);
      else { P(c, { pos: lp.clone().add(V(-go * 3.5, 0, go * 2.2)), dir: -1, expr: "angry", fume: 0.9, walk: lt * 7, amt: 1 }); }
      const rep = lt < c1 + 0.3 ? 4 : 3, drop = [3, clamp((lt - c1 - 0.3) / 1.0)];
      stars(null, rep, { drop, r: 52, screen: [W / 2, 330] });
      if (lt > c1) word(head(c).add(V(0.4, 0.6, 0)), "HMPH!", clamp((lt - c1) / 0.9), "#ff6a6a", 110);
      aim(cam, V(4.5, 2.2, 4.0), V(2.4, 1.6, -3.4), 42);
      return { post: dofTo(lp, 0.0008, 0.006), capY: H * 0.82 };
    },

    // 8. Mei cooked fast. Toss the wok right when it glows... perfect plate.
    wok(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s6", /^toss$/i, 0.3) - 0.08, c2 = wordAt(sh, "s6", /^glows/i, 0.6) + 0.1, c3 = wordAt(sh, "s6", /^perfect$/i, 0.8) - 0.15; G.setMood("night"); G.clock.userData.set(20.8);
      G.tiny.userData.begin(); G.tiny.userData.end();
      if (lt < c1) {   // quick hands: skewers flip on the grill, the steamer puffs, a tea slides out
        G.focus(MEI, 8); meiWorks(meiHi, lt, { expr: "determined" });
        me.sticks.forEach((s, i) => (s.rotation.z = Math.floor(lt * 6 + i) % 2 ? Math.PI : 0));
        aim(cam, V(2.1, 2.2, 2.7), V(1.5, 1.85, 5.4), 40);
        word(V(2.35, 1.9, 5.0), "SIZZLE!", clamp(lt / 0.9), "#ff8a3a", 100);
        return { post: dofTo(V(1.6, 1.4, 5.0), 0.0012, 0.008), capY: H * 0.8 };
      }
      // the wok: it starts to glow (the ring, TOSS!) ...
      G.focus(WOK_M, 6); const glow = lt > c1 + 0.15 && lt < c3; me.ring.visible = glow; me.ring.material.opacity = 0.7 + 0.3 * Math.sin(lt * 20);
      meiStand(meiHi, { expr: lt < c3 ? "determined" : "happy", armA: [lt > c2 ? 2.0 : 1.5, 0.4], armB: [1.4, 0.4] });
      // ... the toss: noodles jump out of the wok in slow motion
      const tk = clamp((lt - c2) / 0.7), jump = Math.sin(tk * Math.PI) * 0.55; me.noodles.position.y = jump; me.noodles.rotation.set(tk * 2.2, tk, 0); me.wok.rotation.z = -Math.sin(tk * Math.PI) * 0.35;
      aim(cam, WOK_M.clone().add(V(0.3, 0.35, -1.6)), WOK_M.clone().add(V(0.15, 0.3 + jump * 0.3, 0)), 40);
      if (glow) kit.draw((g) => { const [x, y] = kit.toScreen(WOK_M.clone().add(V(0, 0.7, 0))); kit.ink(g, "TOSS!", x, y, 120 * (1 + 0.06 * Math.sin(lt * 20)), "#ffd23f", -0.05, 1); });
      if (lt > c3 - 0.2) { pop(WOK_M.clone().add(V(0, 0.9, 0)), "PERFECT!", clamp((lt - c3 + 0.2) / 1.2), "#ffd23f", 130); kit.burst(WOK_M.clone().add(V(0, 0.4, 0)), clamp((lt - c3 + 0.2) / 0.5), 90); kit.sparkle(WOK_M.clone().add(V(0, 0.4, 0)), lt, 1, 200); }
      return { post: dofTo(WOK_M, 0.002, 0.01), fx: { gray: 0 }, capY: H * 0.82 };
    },

    // 9. Serve one after another, and a streak multiplies the tips.
    streak(lt, sh) {
      const cam = use(G), D = sh.dur, step = D / 4; G.setMood("night"); G.clock.userData.set(21.2); G.focus(V(0.8, 0, 4.4), 12);
      G.tiny.userData.begin(); strollers(lt, 60, { seed: 7, clear: [1, 4] }); G.tiny.userData.end();
      const i = Math.min(3, Math.floor(lt / step)), l = lt - i * step, u = l / step;
      meiWorks(meiHi, lt, { expr: "laugh", armA: [1.6, 0.3], armB: [u < 0.4 ? 1.5 : 0.6, 0.3], props: u < 0.4 ? { B: i % 2 ? "cup" : "bowl" } : {} });
      // one customer after another: walk up, take it, walk off happy (the next already coming)
      for (let j = Math.max(0, i - 1); j <= i + 1 && j < 5; j++) { const c = folk[5 + j], ph = lt / step - j;   // ph 0..1 at the counter
        if (ph < -0.6 || ph > 1.6) continue; const x = ph < 0 ? 1.05 + 3.6 * (-ph) : ph < 0.55 ? 1.05 : 1.05 - (ph - 0.55) * 4;
        P(c, { pos: V(x, 0, 3.55), dir: ph < 0 ? -1 : -1, expr: ph > 0.4 ? "happy" : "neutral", walk: lt * 6, amt: ph < 0 || ph > 0.55 ? 1 : 0, props: ph > 0.4 ? { A: j % 2 ? "cup" : "bowl" } : {}, armA: ph > 0.4 ? [1.35, 0.4] : null, bowlSteam: 1 }); }
      me.setJar(lerp(0.25, 1.0, lt / D));
      const tips = ["+$4 tip!", "+$5 tip!", "+$6 tip!", "+$7 tip!"];
      pop(V(1.05, 2.4, 3.55), tips[i], clamp((u - 0.4) / 0.6), "#ffd23f", 92);
      if (i >= 2) pop(V(0.2, 3.0, 4.0), `STREAK x${[0, 0, 3, 5][i]}!`, clamp((u - 0.45) / 0.55), "#ff7ad9", 118);
      aim(cam, V(lerp(0.0, 0.3, lt / D), 2.3, 0.9), V(1.0, 1.5, 4.6), 40);
      return { post: dofTo(V(1.0, 1.3, 4.0), 0.0009, 0.006), capY: H * 0.8 };
    },

    // 10. Ten P.M. The rush. Gus's line got longer... and angrier.
    rush(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s8", /^gus/i, 0.4) - 0.1, c2 = wordAt(sh, "s8", /^and$/i, 0.75) - 0.1; G.setMood("night"); G.clock.userData.set(22);
      G.tiny.userData.begin();
      if (lt < c1) {   // the crowd pours in: the street packed, from up on the lantern strings
        strollers(lt, 480, { seed: 12 }); crowdBack(140); G.tiny.userData.end(); G.focus(V(0, 0, 0), 40);
        const k = ease(lt / c1); aim(cam, V(lerp(-22, -18, k), lerp(14, 11, k), 7), V(4, 0, -1), 44); timeStamp("10:00 PM", sm(0, 0.25, lt));
        return { capY: H * 0.78 };
      }
      const angry = lt > c2;
      gusLine(lt, 34, { cards: 14, expr: (i) => (angry ? (i % 3 ? "angry" : "frown") : i % 2 ? "bored" : "worried"), fume: (i) => (angry && i % 3 === 1 ? 0.85 : 0), tap: true, arms: angry });
      strollers(lt, 120, { seed: 12, clear: [10, 22] }); G.tiny.userData.end();
      if (lt < c2) {   // longer: dolly down the line from Gus to the end, which is still going
        const l = lt - c1, k = ease(clamp(l / (c2 - c1))); G.focus(V(8, 0, -3), 20); gusWorks(gus, lt, { expr: "worried" }); kit.sweat(head(gus).add(V(0.3, 0.1, 0)), lt, 1);
        aim(cam, V(lerp(1, 13, k), 3.3, 3.2), V(lerp(3, 15, k), 0.9, -3.3), 42);
        return { post: {}, capY: H * 0.8 };
      }
      // and angrier: a line of furious faces, steam rising, tapping feet; Gus sweating over his one wok
      const l = lt - c2; G.focus(V(3, 0, -3.3), 12); gusWorks(gusHi, lt, { expr: "grimace" }); kit.sweat(head(gusHi).add(V(0.35, 0.15, 0)), lt, 1); kit.sweat(head(gusHi).add(V(-0.35, 0.1, 0)), lt + 0.4, 1);
      aim(cam, V(lerp(3.2, 3.0, l), 1.75, 0.6), V(0.6, 1.6, -5.5), 40);
      word(V(4.2, 2.6, -3.3), "GRRR!", clamp(l / 1.0), "#ff6a6a", 110);
      return { post: dofTo(V(2.2, 1.3, -3.4), 0.0006, 0.004), capY: H * 0.82 };
    },

    // 11. Then the food critic showed up. One look at that line... and he crossed the street.
    critic(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s9", /^one$/i, 0.35) - 0.1, c2 = wordAt(sh, "s9", /^and$/i, 0.7) - 0.15; G.setMood("night"); G.clock.userData.set(23);
      G.tiny.userData.begin(); gusLine(lt, 34, { expr: (i) => (i % 3 ? "angry" : "frown"), fume: (i) => (i % 3 === 1 ? 0.7 : 0), tap: true }); strollers(lt, 80, { seed: 13, clear: [0, 26] }); G.tiny.userData.end();
      if (lt < c1) {   // the critic walks in: dark coat, notebook, the gold label over him; Gus spots him and gulps
        const k = clamp(lt / c1), cp = V(lerp(-3.4, -0.9, k), 0, -1.2); G.focus(V(-2, 0, -2.6), 12);
        P(critic, { pos: cp, dir: 1, expr: "smug", walk: lt * 5, amt: 1, props: { A: "note" }, armA: [1.1, 0.5] }); label(head(critic).add(V(0, 0.65, 0)), "★ CRITIC ★", "#ffd23f", 54);
        gusStand(gus, { expr: "shock", armA: [0.3, 0.2], armB: [0.3, 0.2] }); kit.sweat(head(gus).add(V(0.3, 0.1, 0)), lt, 1);
        aim(cam, V(-1.2, 1.7, 3.6), V(-0.8, 1.45, -4.0), 40);
        return { post: {}, capY: H * 0.82 };
      }
      if (lt < c2) {   // one look at that line... (from behind his shoulder down the whole length of it)
        const l = lt - c1, k = ease(clamp(l / (c2 - c1))); G.focus(V(10, 0, -3.3), 30);
        P(critic, { pos: V(-0.8, 0, -1.8), dir: 1, expr: "frown", props: { A: "note" }, armA: [1.1, 0.5] }); gusStand(gus, { expr: "worried" });
        aim(cam, V(-2.2, 1.95, -0.6), V(lerp(4, 24, k), 1.2, -3.3), lerp(36, 30, k));
        return { post: dofTo(V(10, 1, -3.3), 0.0004, 0.004), capY: H * 0.82 };
      }
      // ...and he crossed the street (to Mei's); Gus's jaw drops
      const l = lt - c2, k = clamp(l / 1.6), cp = V(-0.6 + k * 1.0, 0, lerp(-1.4, 3.5, ease(k))); G.focus(V(0.5, 0, 0), 14);
      P(critic, { pos: cp, dir: 1, expr: "smug", walk: lt * 5, amt: k < 1 ? 1 : 0, props: { A: "note" }, armA: [1.1, 0.5] }); label(head(critic).add(V(0, 0.65, 0)), "★ CRITIC ★", "#ffd23f", 50);
      gusStand(gusHi, { expr: "shock", fume: sm(0.4, 1.4, l), armA: [0.3, 0.2], armB: [0.3, 0.2] }); meiStand(mei, { expr: "surprised" });
      aim(cam, V(lerp(-0.6, -0.3, k), 2.3, -2.8), V(0.9, 1.6, 5.4), 40);
      return { post: {}, capY: H * 0.82 };
    },

    // 12. Served in seconds. The critic loved it.
    served(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s10", /^the$/i, 0.45) - 0.1; G.setMood("night"); G.clock.userData.set(23.1); G.focus(MEI, 10);
      G.tiny.userData.begin(); G.tiny.userData.end(); me.setJar(1.15);
      const cp = V(0.5, 0, 3.6);
      if (lt < c1) {   // in seconds: bowl over the counter before he's even finished asking
        meiStand(meiHi, { expr: "grin", armA: [1.45, 0.3], armB: [0.5, 0.3], props: lt < 0.35 ? { A: "bowl" } : {} });
        P(critic, { pos: cp, dir: 1, expr: lt < 0.35 ? "surprised" : "shock", props: lt >= 0.35 ? { A: "bowl", B: "note" } : { B: "note" }, armA: [1.35, 0.4], armB: [0.6, 0.5], bowlSteam: 1 });
        aim(cam, V(0.7, 2.25, 1.4), V(1.2, 1.85, 5.8), 38); word(V(0.2, 2.6, 3.8), "SWOOSH!", clamp(lt / 0.8), "#ffffff", 100);
        return { post: dofTo(head(critic), 0.001, 0.007), capY: H * 0.82 };
      }
      // he tastes it... THE CRITIC LOVED IT! (the game's own words), Mei's stars fill to five
      const l = lt - c1;
      P(critic, { pos: cp, dir: 1, expr: l < 0.4 ? "neutral" : "happy", props: { A: "bowl" }, armA: [1.5, 0.6], armB: [l > 0.4 ? 2.6 : 0.6, 0.3], bowlSteam: 1 });
      meiStand(mei, { expr: "laugh", armA: [2.5, 0.3], armB: [2.5, 0.3] });
      aim(cam, head(critic).add(V(-1.0, 0.3, -2.6)), head(critic).add(V(-0.1, 0.3, 0)), 40);
      if (l > 0.35) { kit.draw((g) => { kit.ink(g, "THE CRITIC", W / 2, 300, 100 * (0.8 + 0.2 * eo((l - 0.35) * 4)), "#ffd23f", -0.06, 1); kit.ink(g, "LOVED IT! ★", W / 2, 420, 120 * (0.8 + 0.2 * eo((l - 0.45) * 4)), "#ffd23f", -0.06, 1); }); kit.confetti(l, 0.6); }
      stars(null, lerp(3.2, 5, sm(0.4, 1.2, l)), { screen: [W / 2, 560], r: 44 });
      return { post: dofTo(head(critic), 0.0012, 0.008), capY: H * 0.8 };
    },

    // 13. The longest line didn't lose because it was long. It lost because it was slow. (2 AM; the sign falls)
    twoam(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s11", /^it$/i, 0.5) - 0.1, fall = wordAt(sh, "s11", /^slow/i, 0.9) - 0.05; G.setMood("late"); G.clock.userData.set(26);
      G.tiny.userData.begin(); strollers(lt + 9, 26, { seed: 3 }); G.tiny.userData.end(); me.setJar(1.7);
      gusStand(gus, { expr: "sad", fume: 0, armA: [0.15, 0.2], armB: [0.15, 0.2] }); meiStand(mei, { expr: "happy", armA: [1.6, 0.3], armB: [0.4, 0.3] });
      if (lt < c1) {   // the crane down over the empty street at 2 AM
        const k = ease(lt / c1); G.focus(V(0.6, 0, 0), 24); aim(cam, V(lerp(-10, -7, k), lerp(16, 8.5, k), lerp(9, 7, k)), V(0.8, 1.0, -1), 44); timeStamp("2:00 AM", sm(0, 0.3, lt));
        return { capY: H * 0.8 };
      }
      // ...because it was slow: CLONK, the LONGEST LINE sign drops off its post
      const l = lt - c1, f = clamp((lt - fall) / 0.35); G.focus(SIGN, 10);
      gu.brag.rotation.x = -f * 1.5;
      aim(cam, V(lerp(2.0, 2.3, l / 2), 4.6, -1.2), V(2.85, 0.4, lerp(-5.0, -5.4, f)), 44);
      const im = impact(lt, fall + 0.33, 0.6); shakeCam(cam, im.shake, lt); word(V(2.85, 1.4, -5.2), "CLONK!", clamp((lt - fall - 0.3) / 0.9), "#ffd23f", 140);
      return { post: dofTo(SIGN, 0.0008, 0.006), fx: { flash: im.flash * 0.4 }, capY: H * 0.82 };
    },

    // 14. And Gus? He finally got in line. At Mei's.
    kicker(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s12", /^he$/i, 0.3) - 0.05, c2 = wordAt(sh, "s12", /^at$/i, 0.75) - 0.1; G.setMood("late"); G.clock.userData.set(26.1); G.focus(MEI, 12);
      G.tiny.userData.begin(); G.tiny.userData.end(); me.setJar(1.7);
      if (lt < c1) {   // and Gus? (his empty stall, his hat in his hands)
        gusStand(gusHi, { expr: "sad", armA: [1.0, 0.8], armB: [1.0, 0.8], hatOff: 1 });
        aim(cam, head(gusHi).add(V(-0.9, -0.42, 2.6)), head(gusHi).add(V(-0.15, -0.2, 0)), 38);
        return { post: dofTo(head(gusHi), 0.0012, 0.008), capY: H * 0.78 };
      }
      if (lt < c2) {   // he finally got in line (a line of one; it takes about a second)
        const l = lt - c1, k = clamp(l / 0.9);
        P(gus, { pos: V(lerp(-2.5, 1.05, ease(k)), 0, 3.55), dir: 1, expr: "worried", walk: lt * 5, amt: k < 1 ? 1 : 0 }); meiStand(mei, { expr: "happy", armA: [1.45, 0.3], armB: [0.4, 0.3] });
        aim(cam, V(-2.6, 1.9, 0.4), V(1.0, 1.5, 4.2), 40);
        return { post: {}, capY: H * 0.8 };
      }
      // at Mei's: a bowl of noodles, slurping, happy; Mei laughing; the jar overflowing
      const l = lt - c2;
      P(gusHi, { pos: MQ(0), dir: 1, expr: l < 0.4 ? "surprised" : "laugh", props: { A: "bowl" }, armA: [1.5, 0.5], armB: [2.4, 0.3], bowlSteam: 1, bounce: Math.abs(Math.sin(lt * 8)) * 0.04 });
      meiStand(meiHi, { expr: "laugh", armA: [2.5, 0.3], armB: [2.5, 0.3] });
      aim(cam, V(lerp(-1.4, -1.8, l / 2), 2.0, lerp(0.9, 0.5, l / 2)), V(1.0, 1.6, 4.2), 40); kit.heart(head(gusHi).add(V(0, 0.5, 0)), l, 0.9); kit.sparkle(JAR.clone().add(V(0, 0.5, 0)), lt, 0.9, 110);
      word(head(gusHi).add(V(-0.6, 0.4, 0)), "SLURP!", clamp((l - 0.3) / 1.0), "#ffffff", 110);
      return { post: dofTo(head(gusHi), 0.001, 0.007), capY: H * 0.82 };
    },
  };
  const r0 = kit.makeRoute(SH, { CAPY: {}, defaultShot: "cold", cta: { at: (a, b, wt) => ({ freeText: "COOK. SERVE. STREAK.", chips: [["NIGHT MARKET", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^night/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  // the clean look: no grain on top (the kit's default adds a touch), a light vignette; caption style as the house films
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.fx) { r.fx.grain = 0; r.fx.vignette = Math.min(r.fx.vignette ?? 0.22, 0.24); } if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
