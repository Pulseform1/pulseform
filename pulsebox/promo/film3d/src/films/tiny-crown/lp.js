// TINY CROWN's low-poly toolkit (copied from pet-lab/lp.js, film-local): an original early-2000s console look. Chamfered boxes (a box with its edges and
// corners cut off, so every shape reads as a handful of flat facets), low-segment cones and cylinders, flat-shaded Lambert
// materials, and small canvas textures read with NearestFilter so they keep their chunky texels.
//   lowPoly(set) swaps every lit material in the scene for a flat-shaded Lambert one (kept on m.userData.toon, the same
//   hook the film's colour changes already use), so the set and the cast are faceted with no outline pass.
import * as THREE from "three";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";

const cache = new Map();
// a chamfered box: c = how much of each edge is cut away (0..0.45 of the smallest side)
export function cboxGeo(w, h, d, c = 0.22) {
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${c}`; if (cache.has(key)) return cache.get(key);
  const k = Math.min(w, h, d) * c, x = w / 2, y = h / 2, z = d / 2, pts = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    pts.push(new THREE.Vector3(sx * (x - k), sy * (y - k), sz * z), new THREE.Vector3(sx * (x - k), sy * y, sz * (z - k)), new THREE.Vector3(sx * x, sy * (y - k), sz * (z - k)));
  }
  const g = new ConvexGeometry(pts); g.computeVertexNormals(); cache.set(key, g); return g;
}
export const lam = (color, x = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...x });
export const mesh = (geo, mat, px = 0, py = 0, pz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; m.receiveShadow = true; return m; };
export const cbox = (w, h, d, mat, px = 0, py = 0, pz = 0, c = 0.22) => mesh(cboxGeo(w, h, d, c), mat, px, py, pz);
// a tapered n-sided prism (limbs, trunks, torsos)
export const prism = (rt, rb, h, n, mat, px = 0, py = 0, pz = 0) => mesh(new THREE.CylinderGeometry(rt, rb, h, n, 1), mat, px, py, pz);
export const cone = (r, h, n, mat, px = 0, py = 0, pz = 0) => mesh(new THREE.ConeGeometry(r, h, n, 1), mat, px, py, pz);
export const blob = (r, mat, px = 0, py = 0, pz = 0, detail = 0) => mesh(new THREE.IcosahedronGeometry(r, detail), mat, px, py, pz);

// a small canvas texture with chunky texels
export function pixTex(w, h, draw, repeat = null) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t;
}
// a drawn decal (faces): canvas at a low resolution, Nearest, on a plane just off a flat facet
export function pixDecal(w, h, px) {
  const c = document.createElement("canvas"); c.width = Math.max(8, Math.round(w * px)); c.height = Math.max(8, Math.round(h * px)); const g = c.getContext("2d");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.userData.lp = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.userData.noInk = true; p.receiveShadow = true; return { mesh: p, g, c, tex: t };
}

// swap the scene's lit materials for flat-shaded Lambert ones
export function lowPoly(set) {
  const done = new Map();
  const conv = (m) => {
    if (done.has(m)) return done.get(m);
    if (m.userData && m.userData.lp) { done.set(m, m); return m; }
    if (!(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshToonMaterial || m.isMeshPhongMaterial || (m.isMeshLambertMaterial && !m.flatShading))) { done.set(m, m); return m; }
    const t = new THREE.MeshLambertMaterial({ color: m.color.clone(), map: m.map, flatShading: true, vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest,
      side: m.side, emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0), emissiveIntensity: m.emissiveIntensity ?? 1, depthWrite: m.depthWrite, fog: m.fog,
      polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits });
    if (m.map) { m.map.magFilter = THREE.NearestFilter; m.map.needsUpdate = true; }
    m.userData.toon = t; t.userData.lp = true; done.set(m, t); return t;
  };
  set.scene.traverse((o) => { if (!o.isMesh && !o.isInstancedMesh) return; o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); });
}
