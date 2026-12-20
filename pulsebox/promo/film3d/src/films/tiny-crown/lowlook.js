// TINY CROWN's low-poly look (copied from four-keys/lowlook.js) for the whole set (instead of the cel shading): every lit material becomes a flat-shaded
// Lambert material (each facet one tone, like an early-2000s console game), small textures are read texel-sharp
// (NearestFilter up close, mipmapped far away), big text textures (signs) stay smooth so they read. The people
// (userData.folk) are already built this way and are left alone. Code that later changes the old material's emissive
// or colour still reaches the new one (m.userData.toon, the same link celshade.js keeps).
import * as THREE from "three";

export function lowpolyLook(set, { skip = () => false } = {}) {
  const done = new Map();
  const isFolk = (o) => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.folk) return true; return false; };
  const convert = (m) => {
    if (done.has(m)) return done.get(m);
    if (!(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshToonMaterial || m.isMeshPhongMaterial)) { done.set(m, m); return m; }
    const n = new THREE.MeshLambertMaterial({ color: m.color.clone(), map: m.map, flatShading: true, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, alphaMap: m.alphaMap, side: m.side,
      emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0), emissiveIntensity: m.emissiveIntensity ?? 1, emissiveMap: m.emissiveMap, depthWrite: m.depthWrite, fog: m.fog,
      polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits });
    if (m.map && m.map.image && m.map.image.width <= 256) { m.map.magFilter = THREE.NearestFilter; m.map.needsUpdate = true; }
    n.name = m.name;
    Object.defineProperty(m, "emissiveIntensity", { get: () => n.emissiveIntensity, set: (v) => (n.emissiveIntensity = v), configurable: true });
    m.userData.toon = n; done.set(m, n); return n;
  };
  set.scene.traverse((o) => {
    if (!o.isMesh || isFolk(o) || skip(o)) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const nm = mats.map(convert); o.material = Array.isArray(o.material) ? nm : nm[0];
  });
}
