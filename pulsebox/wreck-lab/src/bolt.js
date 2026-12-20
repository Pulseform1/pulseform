// Bolt: a goofy scrap-metal robot made of 10 physics bodies joined by cone-twist joints (a ragdoll).
// When he is calm a little "gyro" controller stands him back up; big hits knock him limp for a moment.
// His look (skin, shirt, hat, accessory, face, idle moves, particle effect) comes from cosmetics data.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GROUP } from './world.js';
import { COSMETIC } from './data/cosmetics.js';

const V = (x, y, z) => new CANNON.Vec3(x, y, z);
const UP = new CANNON.Vec3(0, 1, 0);
const texCache = new Map();
function patternTex(key, base, accent, pattern) {
  const k = key + pattern; if (texCache.has(k)) return texCache.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  const rnd = (i => () => (i = (i * 9301 + 49297) % 233280) / 233280)(7);
  g.fillStyle = accent; g.strokeStyle = accent;
  switch (pattern) {
    case 'rust': for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4; g.beginPath(); g.arc(rnd() * 128, rnd() * 128, 3 + rnd() * 9, 0, 7); g.fill(); } break;
    case 'hazard': g.lineWidth = 14; for (let i = -128; i < 256; i += 36) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); } break;
    case 'stripes': for (let i = 0; i < 128; i += 32) g.fillRect(0, i, 128, 10); break;
    case 'spots': for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(rnd() * 128, rnd() * 128, 6 + rnd() * 8, 0, 7); g.fill(); } break;
    case 'camo': for (let i = 0; i < 18; i++) { g.globalAlpha = 0.7; g.beginPath(); g.ellipse(rnd() * 128, rnd() * 128, 10 + rnd() * 14, 6 + rnd() * 8, rnd() * 3, 0, 7); g.fill(); } break;
    case 'checker': for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect(x * 32, y * 32, 32, 32); break;
    case 'candy': g.lineWidth = 16; for (let i = -128; i < 256; i += 40) { g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 128, 0); g.stroke(); } break;
    case 'circuit': g.lineWidth = 3; for (let i = 0; i < 16; i++) { const x = rnd() * 128, y = rnd() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20, y); g.lineTo(x + 20, y + 20); g.stroke(); g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } break;
    case 'bones': g.lineWidth = 7; g.beginPath(); g.moveTo(64, 10); g.lineTo(64, 118); g.stroke(); for (let y = 22; y < 110; y += 20) { g.beginPath(); g.moveTo(30, y); g.quadraticCurveTo(64, y + 10, 98, y); g.stroke(); } break;
    case 'rivets': case 'panels': g.lineWidth = 3; g.strokeRect(6, 6, 116, 116); for (const [x, y] of [[14, 14], [114, 14], [14, 114], [114, 114], [64, 14], [64, 114]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } break;
    case 'graffiti': for (let i = 0; i < 8; i++) { g.strokeStyle = ['#ff4f8b', '#3ec7ff', '#ffe02e', '#7cff6b'][i % 4]; g.lineWidth = 6; g.beginPath(); g.moveTo(rnd() * 128, rnd() * 128); g.bezierCurveTo(rnd() * 128, rnd() * 128, rnd() * 128, rnd() * 128, rnd() * 128, rnd() * 128); g.stroke(); } break;
    case 'stars': case 'galaxy': if (pattern === 'galaxy') { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 90); gr.addColorStop(0, accent); gr.addColorStop(1, base); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
      g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * 128, rnd() * 128, 2, 2); break;
    case 'pixels': for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (rnd() < 0.3) g.fillRect(x * 16, y * 16, 16, 16); break;
    case 'rainbow': ['#ff3b3b', '#ff9f1c', '#ffd23f', '#3fae5a', '#3f7fd6', '#8a5ad6'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 22, 128, 22); }); break;
    case 'holo': { const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, base); gr.addColorStop(0.5, accent); gr.addColorStop(1, base); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); break; }
    case 'magma': g.lineWidth = 4; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(rnd() * 128, rnd() * 128); g.lineTo(rnd() * 128, rnd() * 128); g.stroke(); } break;
    case 'facets': for (let i = 0; i < 10; i++) { g.globalAlpha = 0.3; g.beginPath(); g.moveTo(rnd() * 128, rnd() * 128); g.lineTo(rnd() * 128, rnd() * 128); g.lineTo(rnd() * 128, rnd() * 128); g.fill(); } break;
    case 'leaves': for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(rnd() * 128, rnd() * 128, 10, 4, rnd() * 3, 0, 7); g.fill(); } break;
    case 'planks': case 'wood': g.lineWidth = 3; for (let i = 0; i < 128; i += 21) { g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } break;
    case 'scratches': g.lineWidth = 2; for (let i = 0; i < 25; i++) { const x = rnd() * 128, y = rnd() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y + 6); g.stroke(); } break;
    case 'frost': g.lineWidth = 2; for (let i = 0; i < 8; i++) { const x = rnd() * 128, y = rnd() * 128; for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.stroke(); } } break;
    case 'arcade': for (let i = 0; i < 6; i++) { g.fillStyle = ['#ff4ad0', '#4af0ff', '#ffe02e'][i % 3]; g.fillRect(rnd() * 110, rnd() * 110, 18, 18); } break;
    case 'basket': g.lineWidth = 4; g.strokeStyle = accent; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); g.moveTo(0, 64); g.lineTo(128, 64); g.stroke(); break;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; texCache.set(k, t); return t;
}

// ---------------- face screen ----------------
export function drawFace(ctx, style, mood, t, color) {
  const W = 128, H = 96; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.shadowColor = color; ctx.shadowBlur = 8;
  let eyes = style.eyes, mouth = style.mouth;
  if (mood === 'surprised') mood = 'scared';
  if (mood === 'dizzy') { eyes = 'spiral'; mouth = 'wobble'; } else if (mood === 'hurt') { eyes = 'x'; mouth = 'zigzag'; } else if (mood === 'excited') { eyes = 'stars'; mouth = 'grin'; }
  else if (mood === 'scared') { eyes = 'big'; mouth = 'o'; } else if (mood === 'sleep') { eyes = 'closed'; mouth = 'small'; } else if (mood === 'blink') eyes = 'closed'; else if (mood === 'happy') { mouth = 'grin'; }
  const eye = (x, y) => {
    ctx.beginPath();
    switch (eyes) {
      case 'round': ctx.arc(x, y, 9, 0, 7); ctx.fill(); break;
      case 'big': ctx.arc(x, y, 13, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); break;
      case 'flat': ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.stroke(); break;
      case 'closed': ctx.arc(x, y - 2, 9, 0.2, Math.PI - 0.2); ctx.stroke(); break;
      case 'arcs': ctx.arc(x, y + 4, 9, Math.PI + 0.3, -0.3); ctx.stroke(); break;
      case 'angry': ctx.moveTo(x - 11, y - 6 * (x < 64 ? 1 : -1) * -1); ctx.lineTo(x + 11, y + 4 * (x < 64 ? 1 : -1)); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y + 6, 5, 0, 7); ctx.fill(); break;
      case 'wink': if (x < 64) { ctx.arc(x, y, 9, 0, 7); ctx.fill(); } else { ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.stroke(); } break;
      case 'hearts': ctx.moveTo(x, y + 9); ctx.bezierCurveTo(x - 16, y - 2, x - 6, y - 14, x, y - 4); ctx.bezierCurveTo(x + 6, y - 14, x + 16, y - 2, x, y + 9); ctx.fill(); break;
      case 'stars': for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 5 : 12; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.fill(); break;
      case 'pixel': ctx.fillRect(x - 8, y - 8, 16, 16); break;
      case 'bars': ctx.fillRect(x - 13, y - 4, 26, 8); break;
      case 'glitch': ctx.fillRect(x - 10 + (Math.sin(t * 20) > 0.6 ? 4 : 0), y - 8, 20, 16); break;
      case 'spiral': for (let a = 0; a < 12; a += 0.4) ctx.lineTo(x + Math.cos(a + t * 6) * a, y + Math.sin(a + t * 6) * a); ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 6; break;
      case 'diamond': ctx.moveTo(x, y - 11); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 11); ctx.lineTo(x - 9, y); ctx.fill(); break;
      case 'x': ctx.moveTo(x - 8, y - 8); ctx.lineTo(x + 8, y + 8); ctx.moveTo(x + 8, y - 8); ctx.lineTo(x - 8, y + 8); ctx.stroke(); break;
      default: ctx.arc(x, y, 9, 0, 7); ctx.fill();
    }
  };
  eye(40, 36); eye(88, 36);
  ctx.beginPath(); const my = 68;
  switch (mouth) {
    case 'smile': ctx.arc(64, my - 10, 18, 0.3, Math.PI - 0.3); ctx.stroke(); break;
    case 'grin': ctx.moveTo(42, my - 4); ctx.quadraticCurveTo(64, my + 18, 86, my - 4); ctx.closePath(); ctx.fill(); break;
    case 'smirk': ctx.moveTo(48, my); ctx.quadraticCurveTo(70, my + 6, 84, my - 6); ctx.stroke(); break;
    case 'small': ctx.moveTo(58, my); ctx.lineTo(70, my); ctx.stroke(); break;
    case 'o': ctx.arc(64, my, 8, 0, 7); ctx.stroke(); break;
    case 'flat': ctx.moveTo(48, my); ctx.lineTo(80, my); ctx.stroke(); break;
    case 'tongue': ctx.arc(64, my - 8, 14, 0.3, Math.PI - 0.3); ctx.stroke(); ctx.fillStyle = '#ff4f8b'; ctx.beginPath(); ctx.arc(70, my + 6, 5, 0, 7); ctx.fill(); break;
    case 'pixel': ctx.fillRect(48, my - 2, 32, 6); ctx.fillRect(44, my - 8, 6, 6); ctx.fillRect(78, my - 8, 6, 6); break;
    case 'grille': for (let i = 0; i < 5; i++) ctx.fillRect(44 + i * 8, my - 6, 4, 12); break;
    case 'cat': ctx.moveTo(48, my - 4); ctx.quadraticCurveTo(56, my + 6, 64, my - 2); ctx.quadraticCurveTo(72, my + 6, 80, my - 4); ctx.stroke(); break;
    case 'zigzag': ctx.moveTo(44, my); for (let i = 1; i <= 6; i++) ctx.lineTo(44 + i * 7, my + (i % 2 ? -6 : 6)); ctx.stroke(); break;
    case 'wobble': for (let x = 44; x <= 84; x += 4) ctx.lineTo(x, my + Math.sin(x * 0.4 + t * 8) * 4); ctx.stroke(); break;
    default: ctx.arc(64, my - 10, 18, 0.3, Math.PI - 0.3); ctx.stroke();
  }
  ctx.shadowBlur = 0; ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1); ctx.globalAlpha = 1;
}

// ---------------- attachments ----------------
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0.1, emissive: o.emissive || 0, emissiveIntensity: o.ei ?? 1, transparent: o.opacity != null, opacity: o.opacity ?? 1, side: o.side || THREE.FrontSide });
const mesh = (geo, m, pos = [0, 0, 0], rot) => { const x = new THREE.Mesh(geo, m); x.position.set(...pos); if (rot) x.rotation.set(...rot); x.castShadow = true; return x; };
function buildHat(h) {
  const g = new THREE.Group(), a = M(h.color), b = M(h.color2 || '#ffffff'), Cy = (r1, r2, hh, s = 20) => new THREE.CylinderGeometry(r1, r2, hh, s);
  switch (h.model) {
    case 'cap': g.add(mesh(new THREE.SphereGeometry(0.36, 20, 10, 0, 7, 0, 1.6), a, [0, 0, 0])); g.add(mesh(Cy(0.3, 0.3, 0.03), b, [0, 0.02, 0.3], [0.1, 0, 0])); break;
    case 'beanie': g.add(mesh(new THREE.SphereGeometry(0.37, 20, 10, 0, 7, 0, 1.7), a)); g.add(mesh(new THREE.SphereGeometry(0.09, 10, 8), b, [0, 0.4, 0])); g.add(mesh(Cy(0.38, 0.38, 0.1), b, [0, 0.02, 0])); break;
    case 'hardhat': g.add(mesh(new THREE.SphereGeometry(0.38, 20, 10, 0, 7, 0, 1.6), a)); g.add(mesh(Cy(0.48, 0.48, 0.04), a, [0, 0.02, 0])); g.add(mesh(new THREE.BoxGeometry(0.06, 0.05, 0.6), b, [0, 0.36, 0])); break;
    case 'propeller': g.add(mesh(new THREE.SphereGeometry(0.36, 20, 10, 0, 7, 0, 1.6), a)); { const p = new THREE.Group(); p.add(mesh(new THREE.BoxGeometry(0.7, 0.02, 0.1), b)); p.add(mesh(new THREE.BoxGeometry(0.1, 0.02, 0.7), M('#ff4f4f'))); p.position.y = 0.42; p.userData.spin = 12; g.add(p); g.add(mesh(Cy(0.02, 0.02, 0.1), b, [0, 0.37, 0])); } break;
    case 'cone': g.add(mesh(new THREE.ConeGeometry(0.3, h.tall ? 1 : 0.6, 20), a, [0, h.tall ? 0.5 : 0.3, 0])); g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), b, [0, h.tall ? 1 : 0.62, 0])); if (h.color2) g.add(mesh(Cy(0.31, 0.31, 0.06), b, [0, 0.03, 0])); break;
    case 'chef': g.add(mesh(Cy(0.3, 0.3, 0.35), a, [0, 0.17, 0])); g.add(mesh(new THREE.SphereGeometry(0.4, 16, 10), a, [0, 0.45, 0])); break;
    case 'cowboy': g.add(mesh(Cy(0.62, 0.62, 0.04), a, [0, 0.02, 0])); g.add(mesh(Cy(0.28, 0.33, 0.35), a, [0, 0.2, 0])); g.add(mesh(Cy(0.335, 0.335, 0.06), b, [0, 0.07, 0])); break;
    case 'tophat': g.add(mesh(Cy(0.5, 0.5, 0.04), a, [0, 0.02, 0])); g.add(mesh(Cy(0.3, 0.3, 0.6), a, [0, 0.32, 0])); g.add(mesh(Cy(0.305, 0.305, 0.1), b, [0, 0.1, 0])); break;
    case 'pirate': { const s = mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.35, 3), a, [0, 0.18, 0], [0, Math.PI / 2, 0]); s.scale.set(1, 1, 0.6); g.add(s); g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), b, [0, 0.22, 0.22])); break; }
    case 'viking': g.add(mesh(new THREE.SphereGeometry(0.38, 20, 10, 0, 7, 0, 1.6), a)); for (const s of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.08, 0.45, 10), b, [s * 0.42, 0.25, 0], [0, 0, -s * 0.9])); break;
    case 'dome': g.add(mesh(new THREE.SphereGeometry(0.62, 24, 14), M(h.color, { opacity: 0.35, rough: 0.05 }), [0, -0.12, 0])); g.add(mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 24), b, [0, -0.32, 0], [Math.PI / 2, 0, 0])); break;
    case 'helm': g.add(mesh(new THREE.BoxGeometry(0.82, 0.3, 0.7), M(h.color, { metal: 0.9, rough: 0.2 }), [0, 0.1, 0])); g.add(mesh(new THREE.ConeGeometry(0.08, 0.5, 8), b, [0, 0.45, -0.1], [-0.3, 0, 0])); break;
    case 'ears': for (const s of [-1, 1]) { g.add(mesh(new THREE.CapsuleGeometry(0.08, 0.55, 4, 10), a, [s * 0.18, 0.4, 0], [0, 0, -s * 0.15])); g.add(mesh(new THREE.CapsuleGeometry(0.045, 0.4, 4, 8), b, [s * 0.18, 0.4, 0.05], [0, 0, -s * 0.15])); } break;
    case 'antennas': for (const s of [-1, 0, 1]) { g.add(mesh(Cy(0.02, 0.02, 0.5), a, [s * 0.2, 0.25, 0])); g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), M(h.color2, { emissive: h.color2, ei: 1.5 }), [s * 0.2, 0.52, 0])); } break;
    case 'grad': g.add(mesh(Cy(0.3, 0.3, 0.15), a, [0, 0.07, 0])); g.add(mesh(new THREE.BoxGeometry(0.8, 0.04, 0.8), a, [0, 0.16, 0], [0, 0.78, 0])); g.add(mesh(Cy(0.015, 0.015, 0.3), b, [0.3, 0.05, 0.1])); break;
    case 'pizza': { const s = mesh(new THREE.ConeGeometry(0.4, 0.06, 3), a, [0, 0.05, 0]); s.scale.set(1, 1, 1.4); g.add(s); for (let i = 0; i < 3; i++) g.add(mesh(Cy(0.05, 0.05, 0.02), b, [(i - 1) * 0.12, 0.09, (i % 2) * 0.1])); break; }
    case 'duck': g.add(mesh(new THREE.SphereGeometry(0.25, 16, 12), a, [0, 0.2, 0])); g.add(mesh(new THREE.SphereGeometry(0.15, 12, 10), a, [0, 0.45, 0.1])); g.add(mesh(new THREE.ConeGeometry(0.06, 0.15, 8), b, [0, 0.43, 0.28], [Math.PI / 2, 0, 0])); break;
    case 'dish': g.add(mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, 7, 0, 1.2), a, [0, 0.45, 0], [Math.PI, 0, 0])); g.add(mesh(Cy(0.03, 0.03, 0.4), b, [0, 0.2, 0])); g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), b, [0, 0.4, 0])); break;
    case 'crown': g.add(mesh(Cy(0.3, 0.3, 0.2, 10, 1), M(h.color, { metal: 0.9, rough: 0.2 }), [0, 0.1, 0])); for (let i = 0; i < 5; i++) { const a2 = i / 5 * Math.PI * 2; g.add(mesh(new THREE.ConeGeometry(0.06, 0.16, 6), M(h.color, { metal: 0.9, rough: 0.2 }), [Math.cos(a2) * 0.28, 0.27, Math.sin(a2) * 0.28])); } g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), b, [0, 0.12, 0.3])); break;
    case 'halo': g.add(mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 30), M(h.color, { emissive: h.color, ei: 2 }), [0, 0.45, 0], [Math.PI / 2, 0, 0])); break;
    case 'planet': { const p = new THREE.Group(); p.add(mesh(new THREE.SphereGeometry(0.2, 16, 12), a)); p.add(mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 30), b, [0, 0, 0], [1.2, 0, 0])); p.position.y = 0.55; p.userData.spin = 1.5; g.add(p); break; }
    case 'gearcrown': { const ring = mesh(new THREE.TorusGeometry(0.3, 0.07, 6, 12), M(h.color, { metal: 1, rough: 0.15, emissive: h.color, ei: 0.3 }), [0, 0.12, 0], [Math.PI / 2, 0, 0]); g.add(ring); for (let i = 0; i < 8; i++) { const a2 = i / 8 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.08, 0.2, 0.08), M(h.color, { metal: 1, rough: 0.15 }), [Math.cos(a2) * 0.33, 0.2, Math.sin(a2) * 0.33])); } break; }
  }
  return g;
}
function buildAcc(a) {
  const g = new THREE.Group(), m1 = M(a.color), m2 = M(a.color2 || '#ffffff');
  const on = 'torso'; let where = on;
  switch (a.model) {
    case 'bowtie': for (const s of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.1, 0.16, 4), m1, [s * 0.08, 0.38, 0.28], [0, 0, s * Math.PI / 2])); g.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), m1, [0, 0.38, 0.29])); break;
    case 'scarf': g.add(mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 20), m1, [0, 0.42, 0], [Math.PI / 2, 0, 0])); g.add(mesh(new THREE.BoxGeometry(0.14, 0.4, 0.06), m2, [0.15, 0.25, 0.3], [0, 0, 0.2])); break;
    case 'shades': where = 'head'; for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.22, 0.12, 0.03), m1, [s * 0.15, 0.06, 0.33])); g.add(mesh(new THREE.BoxGeometry(0.1, 0.03, 0.03), m1, [0, 0.08, 0.33])); break;
    case 'monocle': where = 'head'; g.add(mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 20), m1, [0.16, 0.06, 0.33])); g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4), m1, [0.25, -0.15, 0.32], [0, 0, 0.3])); break;
    case 'visor': where = 'head'; g.add(mesh(new THREE.BoxGeometry(0.66, 0.1, 0.05), M(a.color, { emissive: a.color, ei: 2 }), [0, 0.06, 0.33])); break;
    case 'snorkel': where = 'head'; g.add(mesh(new THREE.BoxGeometry(0.6, 0.3, 0.05), M(a.color, { opacity: 0.5 }), [0, 0.04, 0.34])); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6), m2, [0.4, 0.2, 0.1])); break;
    case 'headphones': where = 'head'; g.add(mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 20, Math.PI), m1, [0, 0.1, 0])); for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16), m2, [s * 0.4, 0.05, 0], [0, 0, Math.PI / 2])); break;
    case 'backpack': g.add(mesh(new RoundedBoxGeometry(0.55, 0.6, 0.25, 3, 0.06), m1, [0, 0.05, -0.38])); g.add(mesh(new THREE.BoxGeometry(0.4, 0.15, 0.06), m2, [0, -0.08, -0.52])); break;
    case 'jetpack': for (const s of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 14), m1, [s * 0.15, 0.05, -0.4])); g.add(mesh(new THREE.ConeGeometry(0.1, 0.18, 12), m2, [s * 0.15, -0.33, -0.4], [Math.PI, 0, 0])); } break;
    case 'cape': g.add(mesh(new THREE.PlaneGeometry(0.8, 1.1, 4, 6), M(a.color, { side: THREE.DoubleSide }), [0, -0.1, -0.3], [0.15, 0, 0])); break;
    case 'toolbelt': g.add(mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 20), m1, [0, -0.38, 0], [Math.PI / 2, 0, 0])); g.add(mesh(new THREE.BoxGeometry(0.12, 0.2, 0.1), m2, [0.3, -0.45, 0.25])); break;
    case 'medal': g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), M(a.color, { metal: 1, rough: 0.2 }), [0, 0.05, 0.29], [Math.PI / 2, 0, 0])); g.add(mesh(new THREE.BoxGeometry(0.08, 0.3, 0.02), m2, [0, 0.25, 0.28])); break;
    case 'wings': case 'bwings': for (const s of [-1, 1]) { const w = mesh(new THREE.CircleGeometry(0.45, 3), M(a.model === 'bwings' ? (s < 0 ? a.color : a.color2) : a.color, { side: THREE.DoubleSide, opacity: a.model === 'bwings' ? 0.8 : null }), [s * 0.45, 0.2, -0.32], [0, s * 0.5, s * 0.4]); w.userData.flap = s; g.add(w); } break;
    case 'necklace': g.add(mesh(new THREE.TorusGeometry(0.3, 0.02, 6, 24), m1, [0, 0.4, 0.02], [Math.PI / 2 + 0.3, 0, 0])); g.add(mesh(new THREE.TorusGeometry(0.08, 0.03, 6, 8), m1, [0, 0.2, 0.3])); break;
    case 'parrot': g.add(mesh(new THREE.SphereGeometry(0.12, 12, 10), m1, [0.45, 0.55, 0])); g.add(mesh(new THREE.SphereGeometry(0.08, 10, 8), m1, [0.45, 0.7, 0.04])); g.add(mesh(new THREE.ConeGeometry(0.03, 0.08, 6), M('#ffd23f'), [0.45, 0.68, 0.13], [Math.PI / 2, 0, 0])); g.add(mesh(new THREE.BoxGeometry(0.05, 0.2, 0.1), m2, [0.45, 0.42, -0.1], [0.4, 0, 0])); break;
    case 'spring': g.add(mesh(new THREE.TorusKnotGeometry(0.08, 0.02, 40, 6, 1, 8), m1, [0, -0.45, -0.35])); g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), M('#ff4f4f'), [0, -0.6, -0.45])); break;
    case 'orbs': for (let i = 0; i < 3; i++) { const o = mesh(new THREE.SphereGeometry(0.08, 10, 8), M(i % 2 ? a.color : a.color2, { emissive: i % 2 ? a.color : a.color2, ei: 2 })); o.userData.orbit = i; g.add(o); } break;
  }
  g.userData.where = where; return g;
}
function shirtTexture(s) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = s.color; g.fillRect(0, 0, 128, 128); g.fillStyle = s.color2; g.strokeStyle = s.color2;
  const r = (i => () => (i = (i * 9301 + 49297) % 233280) / 233280)(3);
  switch (s.pattern) {
    case 'stripes': for (let y = 0; y < 128; y += 24) g.fillRect(0, y, 128, 10); break;
    case 'band': g.fillRect(0, 50, 128, 18); break;
    case 'logo': g.beginPath(); g.moveTo(70, 30); g.lineTo(50, 66); g.lineTo(66, 66); g.lineTo(56, 98); g.lineTo(80, 56); g.lineTo(64, 56); g.closePath(); g.fill(); break;
    case 'bolt': g.beginPath(); g.moveTo(74, 20); g.lineTo(44, 70); g.lineTo(64, 70); g.lineTo(52, 108); g.lineTo(86, 52); g.lineTo(66, 52); g.closePath(); g.fill(); break;
    case 'tiedye': for (let i = 6; i > 0; i--) { g.fillStyle = i % 2 ? s.color2 : s.color; g.beginPath(); g.arc(64, 64, i * 14, 0, 7); g.fill(); } break;
    case 'plaid': g.globalAlpha = 0.5; for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 12, 128); g.fillRect(0, i, 128, 12); } break;
    case 'dots': for (let y = 10; y < 128; y += 26) for (let x = 10; x < 128; x += 26) { g.beginPath(); g.arc(x + (y % 52 ? 13 : 0), y, 6, 0, 7); g.fill(); } break;
    case 'buttons': g.fillRect(60, 0, 8, 128); for (let y = 20; y < 128; y += 28) { g.beginPath(); g.arc(50, y, 4, 0, 7); g.fill(); } break;
    case 'flowers': for (let i = 0; i < 9; i++) { const x = r() * 128, y = r() * 128; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 7, y + Math.sin(k * 1.26) * 7, 5, 0, 7); g.fill(); } } break;
    case 'camo': for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(r() * 128, r() * 128, 14, 8, r() * 3, 0, 7); g.fill(); } break;
    case 'cross': g.fillRect(54, 10, 20, 108); g.fillRect(24, 40, 80, 20); break;
    case 'bow': g.beginPath(); g.moveTo(64, 20); g.lineTo(44, 8); g.lineTo(44, 32); g.closePath(); g.moveTo(64, 20); g.lineTo(84, 8); g.lineTo(84, 32); g.closePath(); g.fill(); g.fillRect(62, 30, 4, 98); break;
    case 'rainbow': ['#ff3b3b', '#ff9f1c', '#ffd23f', '#3fae5a', '#3f7fd6', '#8a5ad6'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, 10 + i * 18, 128, 18); }); break;
    case 'pixels': for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (r() < 0.25) g.fillRect(x * 16, y * 16, 16, 16); break;
    case 'snow': for (let i = 0; i < 20; i++) { g.beginPath(); g.arc(r() * 128, r() * 128, 3, 0, 7); g.fill(); } g.fillRect(0, 100, 128, 8); break;
    case 'scales': for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) { g.beginPath(); g.arc(x + (y % 32 ? 8 : 0), y, 8, 0, Math.PI); g.stroke(); } break;
    case 'glow': g.lineWidth = 4; g.strokeRect(10, 10, 108, 108); g.beginPath(); g.moveTo(64, 10); g.lineTo(64, 118); g.stroke(); break;
    case 'ermine': g.fillRect(0, 0, 128, 26); g.fillStyle = '#111'; for (let x = 8; x < 128; x += 20) g.fillRect(x, 8, 4, 8); break;
    case 'stars': g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect(r() * 128, r() * 128, 2, 2); break;
    case 'facets': g.globalAlpha = 0.4; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(r() * 128, r() * 128); g.lineTo(r() * 128, r() * 128); g.lineTo(r() * 128, r() * 128); g.fill(); } break;
  }
  if (s.number) { g.globalAlpha = 1; g.fillStyle = s.color2; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.number, 64, 70); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------- the robot ----------------
export class Bolt {
  constructor(world, opts = {}) {
    this.world = world; this.scale = opts.scale || 1; this.clone = !!opts.clone; this.look = opts.look || {};
    this.state = 'stand'; this.stun = 0; this.held = null; this.mood = null; this.moodT = 0; this.blinkT = 2; this.idleT = 0; this.t = Math.random() * 10;
    this.dance = 0; this.frost = 0; this.tint = null; this.sleepT = 0; this.panelsOff = 0;
    this.faceCanvas = document.createElement('canvas'); this.faceCanvas.width = 128; this.faceCanvas.height = 96; this.faceCtx = this.faceCanvas.getContext('2d');
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas); this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.build(opts.pos || [0, 0, 0]);
    this.setLook(this.look);
  }
  get parts() { return this._parts; }
  build(origin) {
    const s = this.scale, w = this.world, P = this._parts = [], mass = m => Math.max(0.05, m * s * s * s);
    const material = w.material(0.6, 0.35), mask = GROUP.WORLD | GROUP.PROP | GROUP.CREATURE;
    const part = (name, shapes, m, pos) => {
      const b = new CANNON.Body({ mass: mass(m), material, collisionFilterGroup: GROUP.BOLT, collisionFilterMask: mask, linearDamping: 0.05, angularDamping: 0.35 });
      for (const [shape, off] of shapes) b.addShape(shape, off ? V(...off.map(v => v * s)) : undefined);
      b.position.set(origin[0] + pos[0] * s, origin[1] + pos[1] * s, origin[2] + pos[2] * s); b.userData = { bolt: this, part: name };
      w.physics.addBody(b); P.push(b); this[name] = b; return b;
    };
    const box = (x, y, z) => new CANNON.Box(V(x * s, y * s, z * s));
    part('torso', [[box(0.42, 0.45, 0.27)]], 3, [0, 1.45, 0]);
    part('head', [[box(0.36, 0.3, 0.3)]], 1, [0, 2.25, 0]);
    for (const [side, sx] of [['L', -1], ['R', 1]]) {
      part('uarm' + side, [[box(0.11, 0.28, 0.11)]], 0.35, [sx * 0.62, 1.58, 0]);
      part('farm' + side, [[box(0.1, 0.24, 0.1)], [new CANNON.Sphere(0.19 * s), [0, -0.3, 0]]], 0.55, [sx * 0.62, 1.02, 0]);
      part('thigh' + side, [[box(0.13, 0.25, 0.13)]], 0.5, [sx * 0.21, 0.75, 0]);
      part('shin' + side, [[box(0.12, 0.23, 0.12)], [box(0.15, 0.07, 0.22), [0, -0.25, 0.07]]], 0.6, [sx * 0.21, 0.31, 0]);
    }
    const joint = (a, b, pa, pb, axis, angle, twist) => { const c = new CANNON.ConeTwistConstraint(a, b, { pivotA: V(...pa.map(v => v * s)), pivotB: V(...pb.map(v => v * s)), axisA: V(...axis), axisB: V(...axis), angle, twistAngle: twist, collideConnected: false }); w.physics.addConstraint(c); return c; };
    this.joints = [
      joint(this.torso, this.head, [0, 0.47, 0], [0, -0.33, 0], [0, 1, 0], 0.55, 0.7),
    ];
    for (const [side, sx] of [['L', -1], ['R', 1]]) {
      this.joints.push(joint(this.torso, this['uarm' + side], [sx * 0.55, 0.38, 0], [0, 0.3, 0], [0, -1, 0], 1.9, 0.6));
      this.joints.push(joint(this['uarm' + side], this['farm' + side], [0, -0.3, 0], [0, 0.26, 0], [0, -1, 0], 1.3, 0.3));
      this.joints.push(joint(this.torso, this['thigh' + side], [sx * 0.21, -0.47, 0], [0, 0.27, 0], [0, -1, 0], 1.0, 0.3));
      this.joints.push(joint(this['thigh' + side], this['shin' + side], [0, -0.27, 0], [0, 0.25, 0], [0, -1, 0], 1.1, 0.2));
    }
    this.totalMass = P.reduce((a, b) => a + b.mass, 0);
    this.buildMeshes();
  }
  destroy() {
    for (const c of this.joints) this.world.physics.removeConstraint(c);
    for (const b of this._parts) this.world.physics.removeBody(b);
    for (const m of this.meshes || []) this.world.scene.remove(m);
  }
  rebuild(scale) {
    const p = this.torso.position.clone(), v = this.torso.velocity.clone(); this.destroy(); this.scale = scale;
    this.build([p.x, Math.max(p.y - 1.45 * scale, 0.05), p.z]); for (const b of this._parts) b.velocity.copy(v);
    this.setLook(this.look);
  }
  buildMeshes() {
    const s = this.scale; this.meshes = []; this.mesh = {};
    const group = name => { const g = new THREE.Group(); g.scale.setScalar(s); this.world.scene.add(g); this.meshes.push(g); this.mesh[name] = g; g.traverse(m => m.userData.bolt = this); g.userData.body = this[name]; return g; };
    this.mats = { body: M('#9aa7b0', { metal: 0.5, rough: 0.45 }), accent: M('#ffb02e', { metal: 0.3, rough: 0.4 }), joint: M('#4a5560', { metal: 0.6, rough: 0.4 }), screen: M('#0d1b24'), face: new THREE.MeshBasicMaterial({ map: this.faceTex, toneMapped: false }), shirt: M('#3ec7ff', { rough: 0.8 }) };
    const add = (g, m) => { m.castShadow = true; m.receiveShadow = true; m.userData.bolt = this; m.userData.body = g.userData.body; g.add(m); return m; };
    const RB = (x, y, z, r = 0.08) => new RoundedBoxGeometry(x, y, z, 3, r);
    // torso
    let g = group('torso');
    add(g, new THREE.Mesh(RB(0.84, 0.9, 0.54, 0.1), this.mats.body));
    this.chestPanel = add(g, new THREE.Mesh(RB(0.46, 0.36, 0.06, 0.03), this.mats.accent)); this.chestPanel.position.set(0, 0.08, 0.28);
    this.chestLight = add(g, new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), M('#7cff6b', { emissive: '#7cff6b', ei: 2 }))); this.chestLight.position.set(0.12, 0.12, 0.315);
    for (const [x, y] of [[-0.32, 0.36], [0.32, 0.36], [-0.32, -0.36], [0.32, -0.36]]) { const r = add(g, new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), this.mats.joint)); r.position.set(x, y, 0.27); }
    this.shirtMesh = add(g, new THREE.Mesh(RB(0.9, 0.78, 0.6, 0.12), this.mats.shirt)); this.shirtMesh.position.y = 0.03;
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 12), this.mats.joint)).position.y = 0.5;
    // head
    g = group('head');
    add(g, new THREE.Mesh(RB(0.74, 0.62, 0.62, 0.12), this.mats.body));
    add(g, new THREE.Mesh(RB(0.6, 0.46, 0.04, 0.05), this.mats.screen)).position.set(0, -0.01, 0.31);
    const face = add(g, new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.4), this.mats.face)); face.position.set(0, -0.01, 0.335);
    for (const sx of [-1, 1]) { const ear = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14), this.mats.accent)); ear.position.set(sx * 0.4, 0, 0); ear.rotation.set(0, 0, Math.PI / 2); }
    this.antenna = new THREE.Group(); g.add(this.antenna);
    add(this.antenna, new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), this.mats.joint)).position.y = 0.45;
    this.antennaBall = add(this.antenna, new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), M('#ff4f4f', { emissive: '#ff4f4f', ei: 1.2 }))); this.antennaBall.position.y = 0.63;
    this.hatSlot = new THREE.Group(); this.hatSlot.position.y = 0.31; g.add(this.hatSlot); this.headAcc = new THREE.Group(); g.add(this.headAcc);
    this.torsoAcc = new THREE.Group(); this.mesh.torso.add(this.torsoAcc);
    // limbs
    for (const side of ['L', 'R']) {
      g = group('uarm' + side); add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.56, 12), this.mats.body)); add(g, new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), this.mats.joint)).position.y = 0.28;
      g = group('farm' + side); add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.48, 12), this.mats.body)); add(g, new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), this.mats.joint)).position.y = 0.26;
      const hand = add(g, new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), this.mats.accent)); hand.position.y = -0.3; hand.scale.set(1, 0.9, 0.8);
      for (let i = 0; i < 3; i++) add(g, new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.1, 3, 6), this.mats.accent)).position.set(-0.1 + i * 0.1, -0.48, 0.06);
      g = group('thigh' + side); add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.5, 12), this.mats.body)); add(g, new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), this.mats.joint)).position.y = 0.26;
      g = group('shin' + side); add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.46, 12), this.mats.body)); add(g, new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), this.mats.joint)).position.y = 0.25;
      this['knee' + side] = add(g, new THREE.Mesh(RB(0.2, 0.16, 0.06, 0.03), this.mats.accent)); this['knee' + side].position.set(0, 0.12, 0.13);
      add(g, new THREE.Mesh(RB(0.3, 0.14, 0.44, 0.05), this.mats.accent)).position.set(0, -0.25, 0.07);
    }
    this.syncMeshes();
  }
  setLook(look) {
    this.look = { ...look }; const C = id => COSMETIC[id];
    const skin = C(look.skin) || C('skin:scrap-classic'), shirt = C(look.shirt) || C('shirt:no-shirt'), hat = C(look.hat), acc = C(look.acc), face = C(look.face) || C('face:happy');
    this.skin = skin; this.faceStyle = face; this.animStyle = (C(look.anim) || {}).idle || 'wobble'; this.fxStyle = C(look.fx) || { fx: 'none' };
    const m = this.mats, pat = skin.pattern ? patternTex(skin.id, skin.body, skin.accent, skin.pattern) : null;
    m.body.color.set(pat ? '#ffffff' : skin.body); m.body.map = pat; m.body.metalness = skin.metal; m.body.roughness = skin.rough; m.body.emissive.set(skin.glow ? skin.glow : '#000000'); m.body.emissiveIntensity = skin.glow ? 0.18 : 0; m.body.needsUpdate = true;
    m.accent.color.set(skin.accent); m.accent.metalness = Math.min(1, skin.metal + 0.1); m.accent.roughness = skin.rough; m.joint.color.set(skin.joint); m.screen.color.set(skin.screen);
    this.baseBody = skin.body;
    if (shirt.style === 'none') this.shirtMesh.visible = false;
    else { this.shirtMesh.visible = true; m.shirt.map = shirtTexture(shirt); m.shirt.color.set('#ffffff'); m.shirt.metalness = shirt.style === 'armor' ? 0.7 : 0; m.shirt.roughness = shirt.style === 'armor' ? 0.3 : 0.85; m.shirt.needsUpdate = true;
      this.shirtMesh.scale.set(shirt.style === 'vest' ? 1.02 : 1, shirt.style === 'hoodie' || shirt.style === 'suit' ? 1.12 : shirt.style === 'overalls' ? 1.15 : 1, 1); }
    this.hatSlot.clear(); this.headAcc.clear(); this.torsoAcc.clear();
    if (hat && hat.model !== 'none') { this.hatSlot.add(buildHat(hat)); this.antenna.visible = false; } else this.antenna.visible = true;
    if (acc && acc.model !== 'none') { const a = buildAcc(acc); (a.userData.where === 'head' ? this.headAcc : this.torsoAcc).add(a); }
    for (const grp of [this.hatSlot, this.headAcc, this.torsoAcc]) grp.traverse(x => { if (x.isMesh) { x.castShadow = true; x.userData.bolt = this; x.userData.body = grp === this.torsoAcc ? this.torso : this.head; } });
    this.faceKey = null;
  }
  syncMeshes() {
    for (const b of this._parts) { const g = this.mesh[b.userData.part]; g.position.copy(b.position); g.quaternion.copy(b.quaternion); }
  }
  setMood(m, time = 1.5) { this.mood = m; this.moodT = time; }
  knock(strength) { // a hard hit: go limp for a moment, pop off a panel
    this.stun = Math.max(this.stun, Math.min(2.5, 0.6 + strength * 0.12)); this.state = 'limp';
    if (strength > 9 && this.panelsOff <= 0) { this.panelsOff = 3; this.chestPanel.visible = false; this.kneeL.visible = false;
      const p = this.torso.position; this.world.burst(p.x, p.y, p.z + 0.3, [this.skin.accent, '#ffe066', '#cfd8dc'], 14, { speed: 6, size: 0.1 }); }
  }
  // torque that turns a body's local axis toward a world direction: a damped spring scaled by the body's own inertia,
  // so light parts (hands, legs) and the heavy torso all stay stable at 60 steps a second
  aim(body, local, target, freq, zeta = 0.8) {
    if (freq <= 0) return;
    const inv = body.invInertia, I = 3 / (inv.x + inv.y + inv.z || 1), cur = body.quaternion.vmult(local), axis = cur.cross(target), w = body.angularVelocity;
    const kk = I * freq * freq, dd = I * 2 * zeta * freq;
    body.torque.x += axis.x * kk - w.x * dd; body.torque.y += axis.y * kk - w.y * dd; body.torque.z += axis.z * kk - w.z * dd;
  }
  update(dt, env) {
    this.t += dt; const s = this.scale, g = this.world.physics.gravity, gmag = g.length();
    if (this.stun > 0) this.stun -= dt;
    if (this.moodT > 0) { this.moodT -= dt; if (this.moodT <= 0) this.mood = null; }
    if (this.panelsOff > 0) { this.panelsOff -= dt; if (this.panelsOff <= 0) { this.chestPanel.visible = true; this.kneeL.visible = true; this.chestPanel.scale.setScalar(0.1); } }
    if (this.chestPanel.scale.x < 1) this.chestPanel.scale.setScalar(Math.min(1, this.chestPanel.scale.x + dt * 3));
    // can Bolt stand? only with normal-ish gravity, not held, not stunned, not swimming
    const tp = this.torso.position, normalG = g.y < -3 && Math.abs(g.x) < 2 && Math.abs(g.z) < 2;
    const swimming = env.inLiquid(tp);
    let ground = null;
    if (normalG && !this.held && this.stun <= 0 && !swimming && !env.noBalance) {
      const ray = new CANNON.RaycastResult(); this.world.physics.raycastClosest(tp, V(tp.x, tp.y - 2.4 * s, tp.z), { collisionFilterMask: GROUP.WORLD | GROUP.PROP, skipBackfaces: true }, ray);
      if (ray.hasHit) ground = ray.hitPointWorld.y;
    }
    const speed = this.torso.velocity.length();
    if (ground !== null && speed < 7) this.state = this.state === 'stand' ? 'stand' : 'getup'; else if (this.stun > 0 || this.held) this.state = 'limp'; else if (ground === null) this.state = 'air';
    if (this.state === 'getup' || this.state === 'stand') {
      this.balance = Math.min(1, (this.balance || 0) + dt * (this.state === 'getup' ? 1.2 : 3)); if (this.balance >= 1) this.state = 'stand';
      const k = this.balance, targetY = ground + 1.42 * s + (this.dance ? Math.abs(Math.sin(this.t * 8)) * 0.12 * s : 0);
      const lift = (gmag * this.totalMass * 0.98 + (targetY - tp.y) * 140 * this.totalMass * 0.1 - this.torso.velocity.y * 18 * this.totalMass * 0.1) * k;
      if (tp.y < targetY + 0.6 * s) this.torso.force.y += Math.max(0, lift);
      this.torso.velocity.x *= 1 - dt * 2 * k; this.torso.velocity.z *= 1 - dt * 2 * k;
      const f = 13 * Math.sqrt(k);
      this.aim(this.torso, UP, UP, f);
      this.aim(this.torso, V(0, 0, 1), V(Math.sin(this.idleYaw || 0), 0, Math.cos(this.idleYaw || 0)), f * 0.5);
      this.aim(this.head, UP, UP, f * 0.7);
      for (const side of ['L', 'R']) { this.aim(this['thigh' + side], UP, UP, f * 0.8); this.aim(this['shin' + side], UP, UP, f * 0.8); }
      this.idleAnim(dt, f * 0.7);
      // stand still for a while and Bolt dozes off
      this.sleepT = speed < 0.3 ? this.sleepT + dt : 0;
    } else { this.balance = Math.max(0, (this.balance || 0) - dt * 4); this.sleepT = 0; }
    // mood from motion
    if (!this.mood) { if (this.held && tp.y > 4) this.setMood('scared', 0.3); else if (this.state === 'air' && speed > 9) this.setMood('scared', 0.3); }
    // face redraw
    this.blinkT -= dt; let mood = this.mood || (this.sleepT > 12 ? 'sleep' : null); if (!mood && this.blinkT < 0) { mood = 'blink'; if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 3; }
    const animated = mood === 'dizzy' || ['spiral', 'glitch', 'wobble'].includes(this.faceStyle.eyes) || this.faceStyle.mouth === 'wobble';
    const key = (mood || '-') + (animated ? Math.floor(this.t * 12) : '') + this.faceStyle.id;
    if (key !== this.faceKey) { this.faceKey = key; drawFace(this.faceCtx, this.faceStyle, mood, this.t, this.faceStyle.color); this.faceTex.needsUpdate = true; }
    // color ray, frost, paint tint
    if (env.colorRay) this.mats.body.color.setHSL((this.t * 0.2) % 1, 0.7, 0.55), this.mats.body.map = null;
    else if (this._rayWas) this.setLook(this.look);
    this._rayWas = env.colorRay;
    this.mats.body.emissive.set(this.frost > 0 ? '#9fe0ff' : this.skin.glow || '#000000'); this.mats.body.emissiveIntensity = this.frost > 0 ? 0.35 : this.skin.glow ? 0.18 + Math.sin(this.t * 3) * 0.05 : 0;
    this.antennaBall.material.emissiveIntensity = 0.8 + Math.sin(this.t * 5) * 0.6;
    this.chestLight.material.color.set(this.stun > 0 ? '#ff3d3d' : '#7cff6b'); this.chestLight.material.emissive.set(this.stun > 0 ? '#ff3d3d' : '#7cff6b');
    // animated accessories
    for (const grp of [this.hatSlot, this.torsoAcc]) grp.traverse(x => { if (x.userData.spin) x.rotation.y += x.userData.spin * dt; if (x.userData.flap) x.rotation.y = x.userData.flap * (0.5 + Math.sin(this.t * 6) * 0.3); if (x.userData.orbit != null) { const a = this.t * 2 + x.userData.orbit * 2.1; x.position.set(Math.cos(a) * 0.7, 0.4 + Math.sin(a * 1.3) * 0.2, Math.sin(a) * 0.7); } });
    this.emitFx(dt);
    this.syncMeshes();
  }
  // idle moves: torques that point the arms (and sometimes legs) in a direction, relative to the torso
  idleAnim(dt, k) {
    const q = this.torso.quaternion, rel = (x, y, z) => q.vmult(V(x, y, z)), t = this.t, down = V(0, -1, 0);
    let L = rel(-0.3, -1, 0.1), R = rel(0.3, -1, 0.1); this.idleYaw = 0;
    const style = this.dance ? 'disco' : this.animStyle;
    switch (style) {
      case 'wobble': L = rel(-0.35, -1, 0.15 + Math.sin(t * 1.5) * 0.1); R = rel(0.35, -1, 0.15 + Math.cos(t * 1.5) * 0.1); this.idleYaw = Math.sin(t * 0.4) * 0.3; break;
      case 'look': this.idleYaw = Math.sin(t * 0.7) * 0.8; this.aim(this.head, V(0, 0, 1), V(Math.sin(t * 1.1) * 0.8, 0.1, 1).unit(), k); break;
      case 'wave': R = rel(0.6, 0.8 + Math.sin(t * 8) * 0.3, 0.3); break;
      case 'pop': L = rel(-1, Math.sin(t * 6) > 0 ? 0.2 : -0.5, 0); R = rel(1, Math.sin(t * 6) > 0 ? -0.5 : 0.2, 0); break;
      case 'sway': this.idleYaw = Math.sin(t * 0.8) * 0.5; L = rel(-0.2, -1, Math.sin(t) * 0.3); R = rel(0.2, -1, -Math.sin(t) * 0.3); break;
      case 'jacks': { const up = Math.sin(t * 6) > 0; L = rel(up ? -0.6 : -0.3, up ? 1 : -1, 0); R = rel(up ? 0.6 : 0.3, up ? 1 : -1, 0); break; }
      case 'disco': L = rel(-0.3, -0.8, 0.4); R = rel(0.5, Math.sin(t * 4) > 0 ? 1 : -0.4, 0.5); this.idleYaw = Math.sin(t * 2) * 0.6; break;
      case 'kungfu': L = rel(-0.2, 0.1, 1); R = rel(0.9, 0.3 * Math.sin(t * 5), 0.4); break;
      case 'victory': L = rel(-0.5, 1, 0.1); R = rel(0.5, 1, 0.1); this.idleYaw = Math.sin(t * 3) * 0.3; break;
      case 'spin': this.idleYaw = t * 3 % (Math.PI * 2); L = rel(-1, 0.2, 0); R = rel(1, 0.2, 0); break;
    }
    if (this.sleepT > 12) { L = rel(-0.1, -1, 0.3); R = rel(0.1, -1, 0.3); }
    L.normalize(); R.normalize();
    this.aim(this.uarmL, down, L, k); this.aim(this.uarmR, down, R, k); this.aim(this.farmL, down, L, k * 0.8); this.aim(this.farmR, down, R, k * 0.8);
  }
  emitFx(dt) {
    const f = this.fxStyle; if (!f || f.fx === 'none' || this.clone) return;
    this._fxT = (this._fxT || 0) - dt; if (this._fxT > 0) return; this._fxT = f.fx === 'aura' || f.fx === 'galaxy' ? 0.03 : 0.08;
    const p = this.torso.position, c = f.colors[Math.floor(Math.random() * f.colors.length)], s = this.scale;
    const base = { x: p.x + (Math.random() - 0.5) * 0.9 * s, y: p.y + (Math.random() - 0.3) * 1.2 * s, z: p.z + (Math.random() - 0.5) * 0.6 * s, color: c };
    switch (f.fx) {
      case 'sparks': this.world.particle({ ...base, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 3, life: 0.5, size: 0.06 }); break;
      case 'bubbles': this.world.particle({ ...base, vy: 0.8, g: -0.05, life: 1.6, size: 0.12, ball: true, drag: 1 }); break;
      case 'hearts': case 'notes': case 'stars': this.world.particle({ ...base, vy: 1.2, g: 0, life: 1.2, size: 0.13 }); break;
      case 'rainbow': this.world.particle({ ...base, x: p.x, y: p.y - 0.2 * s, z: p.z, g: 0, life: 1, size: 0.16, drag: 3 }); break;
      case 'pixels': this.world.particle({ ...base, vy: 0.5, g: 0, life: 0.9, size: 0.1 }); break;
      case 'aura': { const a = this.t * 6; this.world.particle({ x: p.x + Math.cos(a) * 0.8 * s, y: p.y - 0.8 * s, z: p.z + Math.sin(a) * 0.8 * s, vy: 1.8, g: 0, life: 0.7, size: 0.08, color: c }); break; }
      case 'galaxy': { const a = this.t * 4 + Math.random(); this.world.particle({ x: p.x + Math.cos(a) * 1.0 * s, y: p.y, z: p.z + Math.sin(a) * 1.0 * s, vx: -Math.sin(a) * 2, vz: Math.cos(a) * 2, g: 0, life: 0.8, size: 0.08, color: c, ball: true }); break; }
    }
  }
}
