// (temporary lab: look at the Guest)
import * as THREE from "three";
import { makeGuest, makeHand } from "../../guest.js";
export function makeShots(renderer, tl) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030304);
  const camera = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.01, 100);
  const g = makeGuest(); scene.add(g.root);
  const h = makeHand({ side: 1 }); h.root.position.set(1.5, 0.9, 0); scene.add(h.root);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1, 0.04, 1), new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.6 })); desk.position.set(1.5, 0.87, 0.2); desk.receiveShadow = true; scene.add(desk);
  const key = new THREE.SpotLight(0xffc890, 14, 6, 0.6, 0.7, 1.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; scene.add(key, key.target);
  const rim = new THREE.PointLight(0x8aa8ff, 1.5, 4, 1.5); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0x5a6070, 0x101010, 0.12));
  const set = { scene, camera, bloom: { strength: 0.3, radius: 0.4, threshold: 0.9 } };
  function route(shot, lt, t) {
    const v = window.lab || {}; g.pose({ t, jaw: v.jaw || 0, blink: v.blink || 0, tilt: v.tilt || 0, turn: v.turn || 0, shine: v.shine || 0 });
    h.pose({ curl: v.curl || [0.12, 0.08, 0.14, 0.2, 0.26, 0.1], lift: v.lift || [0, 0, 0, 0, 0, 0] });
    g.root.updateMatrixWorld(true); const F = v.hand ? h.root.position.clone().add(new THREE.Vector3(0, 0.03, 0.08)) : g.facePos();
    const c = v.cam || [0, 0, 0.45]; camera.position.set(F.x + c[0], F.y + c[1], F.z + c[2]); camera.lookAt(F); camera.fov = v.fov || 30; camera.updateProjectionMatrix();
    const k = v.key || [0.35, 0.25, 0.5]; key.position.set(F.x + k[0], F.y + k[1], F.z + k[2]); key.target.position.copy(F); rim.position.set(F.x - 0.5, F.y + 0.2, F.z - 0.5);
    return { set, fx: { vignette: 0.5 } };
  }
  return route;
}
