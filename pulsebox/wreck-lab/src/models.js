// Cartoon models for props and projectiles, built from simple shapes (no model files).
// Every model is sized to match its physics shape: sphere radius, box half-sizes or cylinder radius/length.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const matCache = new Map();
export const M = (color, o = {}) => { const k = color + JSON.stringify(o); if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0.05, emissive: o.emissive || 0, emissiveIntensity: o.ei ?? 1, transparent: o.opacity != null, opacity: o.opacity ?? 1, side: o.side || THREE.FrontSide })); return matCache.get(k); };
const texCache = new Map();
function ballTex(skin, colors) {
  const k = skin + colors.join(); if (texCache.has(k)) return texCache.get(k);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = colors[0]; g.fillRect(0, 0, 256, 128); g.strokeStyle = colors[1] || '#000'; g.lineWidth = 6;
  if (skin === 'basket') { g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.moveTo(64, 0); g.lineTo(64, 128); g.moveTo(192, 0); g.lineTo(192, 128); g.stroke(); g.beginPath(); g.ellipse(128, 64, 40, 64, 0, 0, 7); g.stroke(); }
  else if (skin === 'tennis') { g.lineWidth = 8; g.beginPath(); for (let x = 0; x <= 256; x += 4) g.lineTo(x, 64 + Math.sin(x / 256 * Math.PI * 4) * 34); g.stroke(); }
  else if (skin === 'beach') colors.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 64, 0, 64, 128); });
  else if (skin === 'swirl') colors.forEach((col, i) => { g.strokeStyle = col; g.lineWidth = 14; g.beginPath(); for (let x = 0; x <= 256; x += 4) g.lineTo(x, 20 + i * 40 + Math.sin(x / 30) * 10); g.stroke(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; texCache.set(k, t); return t;
}
const add = (g, geo, m, pos, rot, scale) => { const x = new THREE.Mesh(geo, m); if (pos) x.position.set(...pos); if (rot) x.rotation.set(...rot); if (scale) x.scale.set(...scale); x.castShadow = true; x.receiveShadow = true; g.add(x); return x; };

// size: sphere radius | box half extents [x,y,z] | cylinder radius (len = half length)
export function buildModel(p) {
  const g = new THREE.Group(), c = p.colors || ['#cccccc'], a = M(c[0]), b = M(c[1] || c[0]), S = p.size, L = p.len;
  const h = Array.isArray(S) ? S : [S, S, S];
  switch (p.model) {
    case 'ball': add(g, new THREE.SphereGeometry(S, 24, 16), p.skin ? new THREE.MeshStandardMaterial({ map: ballTex(p.skin, c), roughness: 0.6 }) : M(c[0], { rough: 0.35 })); break;
    case 'cube': add(g, new RoundedBoxGeometry(S * 2, S * 2, S * 2, 4, S * 0.3), M(c[0], { rough: 0.3 })); break;
    case 'balloon': add(g, new THREE.SphereGeometry(S, 24, 18), M(c[0], { rough: 0.15, metal: 0.1 }), [0, 0, 0], null, [1, 1.12, 1]); add(g, new THREE.ConeGeometry(S * 0.12, S * 0.2, 8), M(c[0]), [0, -S * 1.15, 0], [Math.PI, 0, 0]); add(g, new THREE.SphereGeometry(S * 0.18, 8, 6), M('#ffffff', { opacity: 0.6 }), [-S * 0.4, S * 0.45, S * 0.6]); break;
    case 'bubble': add(g, new THREE.SphereGeometry(S, 16, 12), M(c[0], { opacity: 0.35, rough: 0.05, emissive: c[0], ei: 0.2 })); add(g, new THREE.SphereGeometry(S * 0.2, 8, 6), M('#ffffff', { opacity: 0.8 }), [-S * 0.4, S * 0.4, S * 0.5]); break;
    case 'dart': add(g, new THREE.CylinderGeometry(S, S, L * 1.6, 10), a, [0, -L * 0.2, 0]); add(g, new THREE.SphereGeometry(S * 1.3, 10, 8), b, [0, L * 0.75, 0]); break;
    case 'marsh': add(g, new THREE.CylinderGeometry(S, S, L * 2, 14), M(c[0], { rough: 0.9 })); break;
    case 'popcorn': for (let i = 0; i < 4; i++) add(g, new THREE.SphereGeometry(S * 0.7, 6, 5), M(c[i % 2], { rough: 0.9 }), [(Math.random() - 0.5) * S, (Math.random() - 0.5) * S, (Math.random() - 0.5) * S]); break;
    case 'disc': add(g, new THREE.CylinderGeometry(S, S, L * 2, 20), a); add(g, new THREE.TorusGeometry(S * 0.7, L * 0.6, 6, 20), b, [0, L, 0], [Math.PI / 2, 0, 0]); break;
    case 'ice': add(g, new RoundedBoxGeometry(S * 2, S * 2, S * 2, 2, S * 0.2), M(c[0], { opacity: 0.75, rough: 0.05, metal: 0.1 })); break;
    case 'snowball': add(g, new THREE.IcosahedronGeometry(S, 1), M('#ffffff', { rough: 1 })); break;
    case 'duck': add(g, new THREE.SphereGeometry(S, 16, 12), a, [0, -S * 0.1, 0], null, [1.2, 0.9, 1]); add(g, new THREE.SphereGeometry(S * 0.6, 14, 10), a, [S * 0.5, S * 0.6, 0]); add(g, new THREE.ConeGeometry(S * 0.2, S * 0.4, 8), b, [S * 1.1, S * 0.55, 0], [0, 0, -Math.PI / 2]); add(g, new THREE.SphereGeometry(S * 0.08, 6, 5), M('#111'), [S * 0.8, S * 0.8, S * 0.25]); break;
    case 'banana': { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-h[0], h[1] * 0.4, 0), new THREE.Vector3(0, -h[1] * 1.3, 0), new THREE.Vector3(h[0], h[1] * 0.4, 0));
      add(g, new THREE.TubeGeometry(curve, 16, h[1] * 0.85, 8), a); add(g, new THREE.CylinderGeometry(h[1] * 0.2, h[1] * 0.25, h[1] * 0.6, 6), b, [h[0] * 1.02, h[1] * 0.55, 0]); break; }
    case 'pizza': add(g, new THREE.CylinderGeometry(S, S, L * 2, 24), M(c[0], { rough: 0.8 })); add(g, new THREE.TorusGeometry(S * 0.96, L * 0.7, 8, 24), M('#d9963a', { rough: 0.8 }), [0, L * 0.4, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 7; i++) { const r = Math.random() * S * 0.7, t = Math.random() * 7; add(g, new THREE.CylinderGeometry(S * 0.12, S * 0.12, L * 0.4, 12), b, [Math.cos(t) * r, L * 1.05, Math.sin(t) * r]); } break;
    case 'pillow': add(g, new RoundedBoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2, 4, h[1] * 0.9), M(c[0], { rough: 0.95 })); add(g, new THREE.BoxGeometry(h[0] * 1.6, h[1] * 0.3, h[2] * 1.6), M(c[1], { rough: 0.95 }), [0, h[1] * 0.85, 0]); break;
    case 'sock': add(g, new THREE.CapsuleGeometry(h[0] * 0.8, h[1] * 1.4, 4, 8), a); add(g, new THREE.CapsuleGeometry(h[0] * 0.75, h[0] * 1.2, 4, 8), a, [h[0] * 0.8, -h[1] * 0.85, 0], [0, 0, Math.PI / 2]); add(g, new THREE.CylinderGeometry(h[0] * 0.85, h[0] * 0.85, h[1] * 0.3, 10), b, [0, h[1] * 0.85, 0]); break;
    case 'chicken': add(g, new THREE.CapsuleGeometry(h[0] * 0.9, h[1] * 1.3, 4, 10), a); add(g, new THREE.SphereGeometry(h[0] * 0.7, 10, 8), a, [0, h[1] * 1.05, 0]); add(g, new THREE.ConeGeometry(h[0] * 0.25, h[0] * 0.6, 6), M('#ffb300'), [0, h[1] * 1.05, h[0] * 0.75], [Math.PI / 2, 0, 0]); add(g, new THREE.BoxGeometry(h[0] * 0.2, h[0] * 0.5, h[0] * 0.5), b, [0, h[1] * 1.45, 0]); break;
    case 'cardboard': add(g, new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2), M(c[0], { rough: 0.95 })); add(g, new THREE.BoxGeometry(h[0] * 2.02, h[1] * 0.25, h[2] * 0.4), M('#d8b98a', { rough: 0.9 }), [0, h[1] * 0.9, 0]); add(g, new THREE.BoxGeometry(h[0] * 0.5, h[1] * 0.3, 0.01), M(c[1]), [h[0] * 0.4, -h[1] * 0.3, h[2] + 0.006]); break;
    case 'teddy': add(g, new THREE.SphereGeometry(S, 18, 14), a, [0, -S * 0.15, 0]); add(g, new THREE.SphereGeometry(S * 0.62, 16, 12), a, [0, S * 0.85, 0]); for (const s of [-1, 1]) { add(g, new THREE.SphereGeometry(S * 0.22, 10, 8), a, [s * S * 0.45, S * 1.35, 0]); add(g, new THREE.SphereGeometry(S * 0.3, 10, 8), a, [s * S * 0.8, 0, S * 0.3]); add(g, new THREE.SphereGeometry(S * 0.32, 10, 8), a, [s * S * 0.5, -S * 0.9, S * 0.3]); add(g, new THREE.SphereGeometry(S * 0.07, 6, 5), M('#111'), [s * S * 0.2, S * 0.95, S * 0.55]); }
      add(g, new THREE.SphereGeometry(S * 0.25, 10, 8), b, [0, S * 0.75, S * 0.5]); add(g, new THREE.SphereGeometry(S * 0.5, 12, 10), b, [0, -S * 0.1, S * 0.6], null, [1, 1, 0.4]); break;
    case 'cheese': add(g, new THREE.CylinderGeometry(S, S, L * 2, 28), a, null, null); for (let i = 0; i < 6; i++) { const t = i * 1.05; add(g, new THREE.CircleGeometry(S * 0.12, 10), b, [Math.cos(t) * S * 0.55, L + 0.005, Math.sin(t) * S * 0.55], [-Math.PI / 2, 0, 0]); } break;
    case 'pin': { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(Math.max(0.02, S * (0.55 + 0.45 * Math.sin(t * Math.PI * 1.15 + 0.2)) * (t > 0.75 ? 0.75 : 1)), (t - 0.5) * L * 2)); }
      add(g, new THREE.LatheGeometry(pts, 16), M(c[0], { rough: 0.3 })); add(g, new THREE.CylinderGeometry(S * 0.45, S * 0.45, L * 0.12, 16), b, [0, L * 0.35, 0]); break; }
    case 'rock': add(g, new THREE.DodecahedronGeometry(S, 0), M(c[0], { rough: 0.95, flat: true })); add(g, new THREE.DodecahedronGeometry(S * 0.3, 0), b, [S * 0.5, S * 0.4, S * 0.3]); break;
    case 'toy': add(g, new RoundedBoxGeometry(S * 2, S * 2, S * 2, 3, S * 0.25), M(c[Math.floor(Math.random() * c.length)], { rough: 0.3 })); add(g, new THREE.CylinderGeometry(S * 0.35, S * 0.35, S * 0.3, 12), M('#ffffff'), [0, S * 1.1, 0]); break;
    default:
      if (p.shape === 'sphere') add(g, new THREE.SphereGeometry(S, 16, 12), a);
      else if (p.shape === 'cyl') add(g, new THREE.CylinderGeometry(S, S, (L || S) * 2, 16), a);
      else add(g, new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2), a);
  }
  return g;
}
export { add as addMesh, RoundedBoxGeometry };
