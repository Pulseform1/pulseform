// Townsfolk: simple storybook people. A big round white head with a face drawn on it (the expression is a texture that
// changes: deadpan, shocked, smug, focused...), a short bean-shaped body in their clothes, thin dark legs with knees,
// thin arms with little white hands, and a hat or hair that says who they are (the baker's toque, the sheriff's hat,
// the mayor's top hat, Grandma's bun and glasses, Milo's red cap). Posed every frame with set({...}).
import * as THREE from "three";

const TAU = Math.PI * 2;
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ctex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const lerp = (a, b, k) => a + (b - a) * k;

// ------------------------------------------------------------------ faces
// eyes / brows / mouth for each expression; drawn on a 1024x512 sphere map (the face sits at u = 0.25, v = 0.5)
export const EXPR = {
  neutral: { eyes: "open", brows: "flat", mouth: "flat" },
  deadpan: { eyes: "half", brows: "flat", mouth: "flat" },
  blink: { eyes: "closed", brows: "flat", mouth: "flat" },
  surprised: { eyes: "wide", brows: "up", mouth: "o" },
  shocked: { eyes: "pin", brows: "up", mouth: "O" },
  angry: { eyes: "open", brows: "angry", mouth: "frown" },
  smug: { eyes: "half", brows: "raised", mouth: "smirk" },
  happy: { eyes: "happy", brows: "up", mouth: "grin" },
  scared: { eyes: "wide", brows: "worried", mouth: "wobble" },
  focused: { eyes: "squint", brows: "angry", mouth: "flat" },
  sleepy: { eyes: "closed", brows: "flat", mouth: "smallo" },
  sad: { eyes: "open", brows: "worried", mouth: "frown" },
  curious: { eyes: "open", brows: "raised", mouth: "smallo" },
  determined: { eyes: "squint", brows: "angry", mouth: "grit" },
  stern: { eyes: "half", brows: "angry", mouth: "flat" },
  cheer: { eyes: "happy", brows: "up", mouth: "open" },
};
const faceCache = new Map();
export function faceTexture(expr = "neutral", { glasses = false, mustache = false, cheeks = false, freckles = false, look = 0, lookY = 0, glassesGlow = 0 } = {}) {
  const key = [expr, glasses, mustache, cheeks, freckles, look, lookY, glassesGlow].join("|");
  if (faceCache.has(key)) return faceCache.get(key);
  const c = canvas(1024, 512), g = c.getContext("2d"), E = EXPR[expr] || EXPR.neutral;
  g.fillStyle = "#f6f3ee"; g.fillRect(0, 0, 1024, 512);
  const cx = 256, cy = 256, ink = "#1c1b22", ex = 50, ey = cy - 18, lx = look * 6, ly = lookY * 5;
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = ink; g.fillStyle = ink;
  if (cheeks) { g.fillStyle = "rgba(255,120,130,.35)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 78, cy + 30, 24, 14, 0, 0, TAU); g.fill(); } g.fillStyle = ink; }
  if (freckles) { g.fillStyle = "rgba(170,100,60,.55)"; for (const s of [-1, 1]) for (const [dx, dy] of [[60, 22], [72, 32], [84, 22], [70, 14]]) { g.beginPath(); g.arc(cx + s * dx, cy + dy, 2.6, 0, TAU); g.fill(); } g.fillStyle = ink; }
  // eyes
  for (const s of [-1, 1]) {
    const x = cx + s * ex + lx, y = ey + ly;
    g.save();
    switch (E.eyes) {
      case "open": g.beginPath(); g.ellipse(x, y, 11, 16, 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 3, y - 6, 3.4, 0, TAU); g.fill(); break;
      case "wide": g.fillStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, 19, 23, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = ink; g.beginPath(); g.ellipse(x + lx * 0.5, y, 9, 12, 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 3, y - 5, 3, 0, TAU); g.fill(); break;
      case "pin": g.fillStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, 21, 25, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); break;
      case "half": g.beginPath(); g.ellipse(x, y + 2, 12, 15, 0, 0, TAU); g.fill(); g.fillStyle = "#f6f3ee"; g.fillRect(x - 16, y - 20, 32, 17); g.lineWidth = 5; g.beginPath(); g.moveTo(x - 14, y - 3); g.lineTo(x + 14, y - 3); g.stroke(); break;
      case "squint": g.beginPath(); g.ellipse(x, y + 2, 12, 9, 0, 0, TAU); g.fill(); g.fillStyle = "#f6f3ee"; g.fillRect(x - 16, y - 14, 32, 11); g.lineWidth = 5; g.beginPath(); g.moveTo(x - 15, y - 2 + s * 3); g.lineTo(x + 15, y - 2 - s * 3); g.stroke(); break;
      case "closed": g.lineWidth = 6; g.beginPath(); g.moveTo(x - 13, y + 2); g.quadraticCurveTo(x, y + 9, x + 13, y + 2); g.stroke(); break;
      case "happy": g.lineWidth = 6.5; g.beginPath(); g.moveTo(x - 13, y + 5); g.quadraticCurveTo(x, y - 12, x + 13, y + 5); g.stroke(); break;
    }
    g.restore();
  }
  // brows
  g.lineWidth = 7.5;
  for (const s of [-1, 1]) {
    const x = cx + s * ex, y = ey - 32; g.beginPath();
    switch (E.brows) {
      case "flat": g.moveTo(x - 16, y + 2); g.lineTo(x + 16, y + 2); break;
      case "up": g.moveTo(x - 16, y - 6); g.quadraticCurveTo(x, y - 16, x + 16, y - 6); break;
      case "angry": g.moveTo(x - s * 18, y - 6); g.lineTo(x + s * 14, y + 7); break;
      case "worried": g.moveTo(x - s * 18, y + 5); g.lineTo(x + s * 14, y - 8); break;
      case "raised": if (s > 0) { g.moveTo(x - 16, y - 10); g.quadraticCurveTo(x, y - 18, x + 16, y - 8); } else { g.moveTo(x - 16, y + 3); g.lineTo(x + 16, y + 3); } break;
    }
    g.stroke();
  }
  if (glasses) {   // round wire glasses (Grandma); they can catch a screen's glow
    g.save(); g.lineWidth = 5; g.strokeStyle = "#5a4636";
    if (glassesGlow > 0) { g.fillStyle = `rgba(150,230,255,${0.55 * glassesGlow})`; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, 27, 0, TAU); g.fill(); } }
    for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, 27, 0, TAU); g.stroke(); }
    g.beginPath(); g.moveTo(cx - ex + 27, ey); g.quadraticCurveTo(cx, ey - 8, cx + ex - 27, ey); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * (ex + 27), ey - 4); g.lineTo(cx + s * (ex + 70), ey - 8); g.stroke(); }
    g.restore();
  }
  // mouth
  const my = cy + 52; g.lineWidth = 6.5; g.fillStyle = ink;
  switch (E.mouth) {
    case "flat": g.beginPath(); g.moveTo(cx - 13, my); g.lineTo(cx + 13, my); g.stroke(); break;
    case "o": g.beginPath(); g.ellipse(cx, my + 2, 9, 11, 0, 0, TAU); g.fill(); break;
    case "O": g.beginPath(); g.ellipse(cx, my + 6, 15, 21, 0, 0, TAU); g.fill(); g.fillStyle = "#c2414f"; g.beginPath(); g.ellipse(cx, my + 16, 8, 6, 0, 0, TAU); g.fill(); break;
    case "smallo": g.beginPath(); g.ellipse(cx, my, 5, 6, 0, 0, TAU); g.fill(); break;
    case "frown": g.beginPath(); g.moveTo(cx - 17, my + 8); g.quadraticCurveTo(cx, my - 8, cx + 17, my + 8); g.stroke(); break;
    case "smirk": g.beginPath(); g.moveTo(cx - 16, my + 2); g.quadraticCurveTo(cx + 4, my + 8, cx + 20, my - 8); g.stroke(); break;
    case "grin": g.beginPath(); g.moveTo(cx - 28, my - 6); g.quadraticCurveTo(cx, my + 34, cx + 28, my - 6); g.closePath(); g.fill(); g.fillStyle = "#fff"; g.fillRect(cx - 18, my - 4, 36, 7); break;
    case "open": g.beginPath(); g.moveTo(cx - 26, my - 4); g.quadraticCurveTo(cx, my + 40, cx + 26, my - 4); g.closePath(); g.fill(); g.fillStyle = "#c2414f"; g.beginPath(); g.ellipse(cx, my + 14, 11, 6, 0, 0, TAU); g.fill(); break;
    case "wobble": g.beginPath(); g.moveTo(cx - 20, my + 4); for (let k = 0; k <= 8; k++) g.lineTo(cx - 20 + k * 5, my + 4 + (k % 2 ? -5 : 4)); g.stroke(); break;
    case "grit": g.fillStyle = "#fff"; g.beginPath(); g.rect(cx - 20, my - 7, 40, 15); g.fill(); g.stroke(); g.beginPath(); g.moveTo(cx - 20, my); g.lineTo(cx + 20, my); for (let k = -10; k <= 10; k += 10) { g.moveTo(cx + k, my - 7); g.lineTo(cx + k, my + 8); } g.lineWidth = 3; g.stroke(); break;
  }
  if (mustache) { g.fillStyle = "#3b2a20"; g.beginPath(); g.moveTo(cx, my - 14); g.bezierCurveTo(cx - 20, my - 26, cx - 46, my - 14, cx - 50, my - 2); g.bezierCurveTo(cx - 34, my - 8, cx - 16, my - 2, cx, my - 8); g.bezierCurveTo(cx + 16, my - 2, cx + 34, my - 8, cx + 50, my - 2); g.bezierCurveTo(cx + 46, my - 14, cx + 20, my - 26, cx, my - 14); g.fill(); }
  const t = ctex(c); faceCache.set(key, t); return t;
}

// ------------------------------------------------------------------ clothes (a lathe body: front of the shirt at u = 0.5)
function clothes(o) {
  const c = canvas(1024, 512), g = c.getContext("2d"), F = 512;   // front centre x
  g.fillStyle = o.shirt; g.fillRect(0, 0, 1024, 512);
  const noise = () => { for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},${Math.random() * 0.035})`; g.fillRect(Math.random() * 1024, Math.random() * 512, 3, 3); } };
  if (o.stripes) { g.fillStyle = o.stripes; for (let x = 0; x < 1024; x += 48) g.fillRect(x, 0, 22, 512); }
  if (o.plaid) { g.fillStyle = o.plaid; g.globalAlpha = 0.35; for (let x = 0; x < 1024; x += 64) g.fillRect(x, 0, 18, 512); for (let y = 0; y < 512; y += 64) g.fillRect(0, y, 1024, 18); g.globalAlpha = 1; }
  if (o.pants) { g.fillStyle = o.pants; g.fillRect(0, 400, 1024, 112); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, 396, 1024, 10); }
  if (o.vest) { g.fillStyle = o.vest; g.fillRect(F - 330, 0, 250, 420); g.fillRect(F + 80, 0, 250, 420); g.fillRect(0, 0, F - 330 + 0, 420); g.fillRect(F + 330, 0, 1024, 420); }
  if (o.apron) { g.fillStyle = o.apron; g.beginPath(); g.moveTo(F - 150, 120); g.lineTo(F + 150, 120); g.lineTo(F + 190, 512); g.lineTo(F - 190, 512); g.fill(); g.fillRect(F - 90, 0, 180, 130); g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 6; g.strokeRect(F - 70, 250, 140, 90); }
  if (o.hoodie) { g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(F - 120, 250, 240, 110); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 6; g.beginPath(); g.moveTo(F - 30, 0); g.lineTo(F - 36, 120); g.moveTo(F + 30, 0); g.lineTo(F + 36, 120); g.stroke(); }
  if (o.cardigan) { g.fillStyle = "rgba(0,0,0,.15)"; g.fillRect(F - 8, 0, 16, 512); g.fillStyle = "#f3e9d2"; for (let y = 70; y < 420; y += 80) { g.beginPath(); g.arc(F + 26, y, 11, 0, TAU); g.fill(); } }
  if (o.necklace) { g.fillStyle = "#fffaf0"; for (let k = -8; k <= 8; k++) { g.beginPath(); g.arc(F + k * 20, 40 + (k * k) * 1.2, 7, 0, TAU); g.fill(); } }
  if (o.buttons) { g.fillStyle = o.buttons; for (let y = 60; y < 400; y += 70) { g.beginPath(); g.arc(F, y, 10, 0, TAU); g.fill(); } }
  if (o.sash) { g.save(); g.translate(F, 210); g.rotate(-0.55); g.fillStyle = o.sash; g.fillRect(-420, -42, 840, 84); g.fillStyle = "#ffd65a"; g.font = "900 44px Inter, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("MAYOR", 0, 2); g.restore(); }
  if (o.star) { g.save(); g.translate(F - 110, 150); g.fillStyle = "#ffd23d"; g.strokeStyle = "#a8781a"; g.lineWidth = 5; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 22 : 52, a = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
  if (o.bowtie) { g.fillStyle = o.bowtie; g.beginPath(); g.moveTo(F, 26); g.lineTo(F - 50, 0); g.lineTo(F - 50, 56); g.closePath(); g.moveTo(F, 26); g.lineTo(F + 50, 0); g.lineTo(F + 50, 56); g.closePath(); g.fill(); }
  if (o.collar) { g.fillStyle = o.collar; g.beginPath(); g.moveTo(F - 90, 0); g.lineTo(F, 70); g.lineTo(F + 90, 0); g.fill(); }
  if (o.logo) { g.fillStyle = o.logo; g.beginPath(); g.roundRect(F - 46, 150, 92, 92, 20); g.fill(); g.fillStyle = o.shirt; g.font = "900 64px Inter, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.logoText || "P", F, 198); }
  noise();
  return ctex(c);
}

// ------------------------------------------------------------------ hats & hair
function hat(kind, o) {
  const g = new THREE.Group(), M = (color, r = 0.75, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, ...x });
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const R = 0.34;
  switch (kind) {
    case "cap": {   // Milo: a red baseball cap, peak a little to the side
      const red = M(o.capColor || 0xe03a3a, 0.65);
      add(new THREE.SphereGeometry(R * 1.04, 32, 16, 0, TAU, 0, Math.PI * 0.42), red, 0, R * 0.12, 0);
      const brim = add(new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.025, 28, 1, false, -Math.PI * 0.5, Math.PI), red, 0, R * 0.36, R * 0.62); brim.scale.set(1, 1, 0.9); brim.rotation.x = 0.12;
      add(new THREE.SphereGeometry(0.03, 10, 8), M(0xffffff), 0, R * 1.16, 0);
      g.rotation.y = 0.35; break;
    }
    case "bun": {   // Grandma: grey hair over the top and back, a bun
      const hair = M(0xcfcfd6, 0.9);
      add(new THREE.SphereGeometry(R * 1.045, 32, 16, Math.PI / 2 + 0.95, TAU - 1.9, 0, Math.PI * 0.56), hair, 0, 0, 0);
      add(new THREE.SphereGeometry(R * 1.05, 32, 12, 0, TAU, 0, Math.PI * 0.26), hair, 0, 0, 0);
      add(new THREE.SphereGeometry(0.15, 20, 14), hair, 0, R * 0.92, -R * 0.42);
      add(new THREE.TorusGeometry(0.1, 0.022, 8, 20), M(0x8a5cc8), 0, R * 0.8, -R * 0.36, -0.9); break;
    }
    case "toque": {   // the baker's tall white hat
      const w = M(0xffffff, 0.85);
      add(new THREE.CylinderGeometry(R * 0.82, R * 0.86, 0.26, 28), w, 0, R * 0.98, 0);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; add(new THREE.SphereGeometry(0.15, 16, 12), w, Math.cos(a) * 0.15, R * 0.98 + 0.26, Math.sin(a) * 0.15); }
      add(new THREE.SphereGeometry(0.18, 16, 12), w, 0, R * 0.98 + 0.32, 0); break;
    }
    case "cowboy": {   // the sheriff
      const b = M(0x7a4a26, 0.8);
      const brim = add(new THREE.CylinderGeometry(R * 1.75, R * 1.75, 0.03, 36), b, 0, R * 0.78, 0); brim.scale.set(1, 1, 0.82);
      add(new THREE.CylinderGeometry(R * 0.72, R * 0.86, 0.3, 28), b, 0, R * 0.78 + 0.15, 0);
      add(new THREE.CylinderGeometry(R * 0.87, R * 0.87, 0.06, 28), M(0x2d1c10), 0, R * 0.78 + 0.05, 0);
      for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.1, 0.025, 6, 12, Math.PI * 0.6), b, s * R * 1.55, R * 0.86, 0, 0, Math.PI / 2, s > 0 ? -0.6 : Math.PI - 0.6 + 1.2);
      break;
    }
    case "tophat": {   // the mayor
      const k = M(0x16151c, 0.45);
      add(new THREE.CylinderGeometry(R * 1.2, R * 1.2, 0.025, 32), k, 0, R * 0.86, 0);
      add(new THREE.CylinderGeometry(R * 0.72, R * 0.68, 0.46, 32), k, 0, R * 0.86 + 0.23, 0);
      add(new THREE.CylinderGeometry(R * 0.7, R * 0.7, 0.07, 32), M(0xb8262f, 0.6), 0, R * 0.86 + 0.06, 0); break;
    }
    case "boater": {   // straw hat
      const s = M(0xe8c779, 0.9);
      add(new THREE.CylinderGeometry(R * 1.35, R * 1.35, 0.025, 32), s, 0, R * 0.84, 0);
      add(new THREE.CylinderGeometry(R * 0.78, R * 0.8, 0.17, 32), s, 0, R * 0.84 + 0.085, 0);
      add(new THREE.CylinderGeometry(R * 0.81, R * 0.81, 0.06, 32), M(o.band || 0x2b2b6b, 0.7), 0, R * 0.84 + 0.04, 0); break;
    }
    case "flatcap": {
      const m = M(o.capColor || 0x6b6258, 0.9);
      const top = add(new THREE.SphereGeometry(R * 1.06, 32, 12, 0, TAU, 0, Math.PI * 0.34), m, 0, R * 0.18, 0.03); top.scale.set(1, 0.7, 1.08);
      add(new THREE.BoxGeometry(R * 0.9, 0.02, 0.16), m, 0, R * 0.66, R * 0.86, 0.25); break;
    }
    case "beanie": {
      const m = M(o.capColor || 0x2d8a6b, 0.95);
      add(new THREE.SphereGeometry(R * 1.06, 32, 14, 0, TAU, 0, Math.PI * 0.4), m, 0, R * 0.08, 0);
      add(new THREE.CylinderGeometry(R * 0.98, R * 0.98, 0.08, 32, 1, true), m, 0, R * 0.36, 0);
      add(new THREE.SphereGeometry(0.07, 12, 10), M(0xffffff, 1), 0, R * 1.16, 0); break;
    }
    case "bowler": {
      const k = M(o.capColor || 0x2a2320, 0.55);
      add(new THREE.CylinderGeometry(R * 1.12, R * 1.12, 0.022, 32), k, 0, R * 0.86, 0);
      add(new THREE.SphereGeometry(R * 0.78, 32, 14, 0, TAU, 0, Math.PI / 2), k, 0, R * 0.86, 0); break;
    }
    case "ponytail": {
      const h = M(o.hair || 0x6b3f22, 0.85);
      add(new THREE.SphereGeometry(R * 1.04, 32, 16, Math.PI / 2 + 0.95, TAU - 1.9, 0, Math.PI * 0.5), h, 0, 0, 0);
      add(new THREE.SphereGeometry(R * 1.05, 32, 12, 0, TAU, 0, Math.PI * 0.22), h, 0, 0, 0);
      const p = add(new THREE.CapsuleGeometry(0.07, 0.22, 6, 12), h, 0, R * 0.2, -R * 1.08, 0.5); p.scale.set(1, 1, 0.8); break;
    }
    case "curls": {
      const h = M(o.hair || 0x2b1d16, 0.95);
      for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, e = 0.55 + (k % 3) * 0.12; const x = Math.cos(a) * R * Math.cos(e), z = Math.sin(a) * R * Math.cos(e); if (z > R * 0.55) continue; add(new THREE.SphereGeometry(0.1, 12, 10), h, x, R * Math.sin(e) + 0.02, z); }
      add(new THREE.SphereGeometry(0.16, 14, 10), h, 0, R * 0.9, -0.04); break;
    }
  }
  return g;
}
function headset(color = 0x18181f) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.2 }), glow = new THREE.MeshBasicMaterial({ color: 0x3df0ff });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 32, Math.PI), m); band.rotation.z = 0; g.add(band);
  for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 20), m); cup.rotation.z = Math.PI / 2; cup.position.set(s * 0.355, 0, 0); g.add(cup); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.01, 6, 20), glow); ring.rotation.y = Math.PI / 2; ring.position.set(s * 0.395, 0, 0); g.add(ring); }
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 6), m); mic.position.set(-0.3, -0.12, 0.14); mic.rotation.set(1.2, 0, 0.3); g.add(mic);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ------------------------------------------------------------------ a person
const LEG = 0.022, THIGH = 0.21, SHIN = 0.2, HIP = 0.43, NECK = 1.0, HEAD = 0.34;
export function makeFolk(o = {}) {
  const root = new THREE.Group(), pelvis = new THREE.Group(); root.add(pelvis);
  const inkM = new THREE.MeshStandardMaterial({ color: o.limbs || 0x24232b, roughness: 0.6 });
  const shoeM = new THREE.MeshStandardMaterial({ color: o.shoes || 0x3a2a22, roughness: 0.55 });
  const skinM = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.62 });
  // body: a bean, a little wider at the belly
  const prof = [[0.0, 0.0], [0.17, 0.0], [0.235, 0.05], [0.262, 0.16], [o.belly || 0.262, 0.3], [0.245, 0.43], [0.2, 0.52], [0.12, 0.58], [0.0, 0.6]].map(([r, y]) => new THREE.Vector2(r * (o.wide || 1), y));
  const bodyGeo = new THREE.LatheGeometry(prof, 40, Math.PI, TAU);
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ map: clothes(o), roughness: 0.85 }));
  body.position.y = HIP - 0.04; body.castShadow = true; body.receiveShadow = true; pelvis.add(body);
  // legs (thigh + shin + shoe), pivot at the hip / knee
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group(); hip.position.set(s * 0.09, HIP, 0); pelvis.add(hip);
    const th = new THREE.Mesh(new THREE.CylinderGeometry(LEG, LEG, THIGH, 8), o.pantsLegs ? new THREE.MeshStandardMaterial({ color: o.pantsLegs, roughness: 0.8 }) : inkM); th.position.y = -THIGH / 2; th.castShadow = true; hip.add(th);
    const knee = new THREE.Group(); knee.position.y = -THIGH; hip.add(knee);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(LEG, LEG * 0.9, SHIN, 8), inkM); sh.position.y = -SHIN / 2; sh.castShadow = true; knee.add(sh);
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.07, 4, 10), shoeM); shoe.rotation.x = Math.PI / 2; shoe.position.set(0, -SHIN - 0.005, 0.035); shoe.scale.set(1, 1, 0.75); shoe.castShadow = true; knee.add(shoe);
    return { hip, knee };
  });
  // arms, pivot at the shoulder
  const arms = [-1, 1].map((s) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.2 * (o.wide || 1), HIP + 0.44, 0); pelvis.add(sh);
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), o.sleeves ? new THREE.MeshStandardMaterial({ color: o.sleeves, roughness: 0.85 }) : inkM); a.position.y = -0.17; a.castShadow = true; sh.add(a);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10), skinM); hand.position.y = -0.36; hand.castShadow = true; sh.add(hand);
    sh.rotation.z = s * 0.14; return sh;
  });
  // head
  const neck = new THREE.Group(); neck.position.y = NECK; pelvis.add(neck);
  const headM = new THREE.MeshStandardMaterial({ map: faceTexture("neutral", o.face), roughness: 0.6 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(HEAD, 48, 32), headM); head.position.y = HEAD * 0.86; head.castShadow = true; head.receiveShadow = true; neck.add(head);
  const h = hat(o.hat, o); h.position.copy(head.position); neck.add(h);
  const hs = headset(); hs.position.copy(head.position); hs.position.y += 0.03; hs.visible = false; neck.add(hs);
  if (o.extra) o.extra(neck, pelvis);
  root.traverse((m) => { if (m.isMesh) m.castShadow = true; });

  const st = { expr: "neutral", lastKey: "" };
  const F = {
    root, pelvis, neck, head, hat: h, headset: hs, arms, legs, opts: o,
    face(expr, extra = {}) { const k = expr + JSON.stringify(extra); if (k === st.lastKey) return; st.lastKey = k; headM.map = faceTexture(expr, { ...o.face, ...extra }); headM.needsUpdate = true; },
    // pose: everything optional. walk = cycles walked (legs swing with it), amt = how much (0 standing .. 1 striding)
    set({ pos, yaw, walk = 0, amt = 0, sit = 0, crouch = 0, lean = 0, armL, armR, headYaw = 0, headPitch = 0, headRoll = 0, bob = 0, expr, faceX, t = 0, blink = true, hop = 0, sway = 0 } = {}) {
      if (pos) root.position.copy(pos); if (yaw !== undefined) root.rotation.y = yaw;
      const ph = walk * TAU, sw = Math.sin(ph) * 0.55 * amt;
      const bounce = Math.abs(Math.sin(ph)) * 0.035 * amt + hop;
      pelvis.position.y = bounce - crouch * 0.12 + bob; pelvis.rotation.x = lean + crouch * 0.25; pelvis.rotation.z = Math.sin(ph) * 0.04 * amt + sway;
      legs.forEach((L, i) => {
        const s = i ? -1 : 1, a = s * sw;
        L.hip.rotation.x = lerp(a - crouch * 0.6, -1.5, sit); L.knee.rotation.x = lerp(Math.max(0, -Math.sin(ph + (i ? Math.PI : 0)) * 0.7 * amt) + crouch * 1.1, 1.45, sit);
      });
      arms.forEach((A, i) => {
        const s = i ? 1 : -1, ov = i ? armR : armL;
        if (ov) { A.rotation.x = ov[0]; A.rotation.z = s * (ov[1] ?? 0.14); A.rotation.y = ov[2] ?? 0; }
        else { A.rotation.x = (i ? 1 : -1) * sw * 0.9 * -1; A.rotation.z = s * 0.14; A.rotation.y = 0; }
      });
      neck.rotation.set(headPitch, headYaw, headRoll);
      if (expr) { const blinking = blink && (t % 3.7) < 0.12 && !["blink", "sleepy", "happy", "cheer"].includes(expr); F.face(blinking ? "blink" : expr, faceX || {}); }
    },
  };
  F.set({});
  return F;
}

// a cast of the town's people
export const CAST = {
  milo: { shirt: "#ffc93c", hoodie: true, pants: "#3a5a9a", hat: "cap", face: { freckles: true }, sleeves: 0xffc93c, shoes: 0xe8e8e8 },
  grandma: { shirt: "#9b7fd4", cardigan: true, necklace: true, hat: "bun", face: { glasses: true, cheeks: true }, belly: 0.28, shoes: 0x5a3b8a, sleeves: 0x9b7fd4 },
  baker: { shirt: "#f4f0ea", apron: "#ffb3c7", hat: "toque", face: { cheeks: true }, belly: 0.3, wide: 1.06, sleeves: 0xf4f0ea },
  sheriff: { shirt: "#c9a46a", pants: "#4a3a2c", star: true, collar: "#a88450", hat: "cowboy", face: { mustache: true }, sleeves: 0xc9a46a },
  mayor: { shirt: "#24304f", sash: "#c8323a", bowtie: "#c8323a", buttons: "#d9b54a", hat: "tophat", face: { mustache: true }, belly: 0.3, wide: 1.08, sleeves: 0x24304f },
};
export const TOWNSFOLK = [
  { shirt: "#d9534f", stripes: "#f6efe6", hat: "boater", pants: "#3c3c44" },
  { shirt: "#5b8f4e", plaid: "#1e3a1a", hat: "flatcap", capColor: 0x5a5148 },
  { shirt: "#4f7fc0", hat: "ponytail", hair: 0x8a4a22, collar: "#ffffff" },
  { shirt: "#e08a3a", hat: "beanie", capColor: 0x2c5aa0 },
  { shirt: "#7a5a9a", hat: "bowler", buttons: "#f0d070", face: { mustache: true } },
  { shirt: "#3aa39a", hat: "curls", hair: 0x2b1d16, face: { cheeks: true } },
  { shirt: "#b04a6a", stripes: "#f3d6e0", hat: "flatcap", capColor: 0x283040 },
  { shirt: "#8a8f99", vest: "#3a3f4a", hat: "bowler", capColor: 0x4a3626 },
  { shirt: "#f2d25a", hat: "ponytail", hair: 0x1e1612 },
  { shirt: "#5a6ad0", plaid: "#ffffff", hat: "beanie", capColor: 0xd04040 },
  { shirt: "#c07a4a", hat: "boater", band: 0x8a1e1e, face: { glasses: true } },
  { shirt: "#4a9a5a", collar: "#f6f6f6", hat: "curls", hair: 0x5a3a22 },
  { shirt: "#e6e6ea", stripes: "#3a6ac0", hat: "flatcap", capColor: 0x3a6ac0 },
  { shirt: "#9a3a3a", hat: "bowler", face: { glasses: true, mustache: true } },
];
