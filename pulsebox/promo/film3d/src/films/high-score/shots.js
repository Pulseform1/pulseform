import * as THREE from "three";
import { createTown } from "../../sets/town.js";
import { makeToon, PEOPLE, DOG, townsperson } from "../../sets/toon2d.js";
import { V, clamp, lerp, ease, aim } from "../../sets/kit.js";
export async function makeShots(renderer, tl) {
  const T = await createTown(renderer); T.folk.forEach((f) => (f.root.visible = false)); Object.values(T.cast).forEach((f) => (f.root.visible = false)); T.truck.visible = false;
  const names = ["rosie", "gus", "mayor", "sheriff", "mom"], P = names.map((n) => makeToon(n)); P.forEach((p) => T.scene.add(p.root));
  const dog = makeToon(DOG); T.scene.add(dog.root);
  const extra = [0, 1, 2, 3, 4, 5].map((i) => makeToon(townsperson(i))); extra.forEach((p) => T.scene.add(p.root));
  const route = (sh, lt, t) => {
    T.setMood("day"); T.focus(20, 0, 14); T.lights({});
    const cam = T.camera, mode = Math.floor(t / 3) % 4;
    if (mode === 0) { aim(cam, V(20, 1.3, 6.5), V(20, 1.0, 0), 40);
      P.forEach((p, i) => p.pose(cam, { pos: V(16.6 + i * 1.3, 0.15, 0), heading: 0, t, expr: ["happy", "smug", "surprised", "determined", "neutral"][i], talk: i === 2 ? (Math.sin(t * 12) + 1) / 2 : 0 }));
      dog.pose(cam, { pos: V(23.4, 0.15, 0.3), heading: Math.PI / 2, t, expr: "happy" }); extra.forEach((p) => (p.root.visible = false)); }
    if (mode === 1) { aim(cam, V(20, 1.2, 6), V(20, 1.0, 0), 40); extra.forEach((p) => (p.root.visible = true));
      P.forEach((p, i) => p.pose(cam, { pos: V(14 + ((t * 0.9 + i * 1.6) % 12), 0.15, -0.5 + i * 0.4), heading: Math.PI / 2, walk: t * 1.45 + i * 0.3, amt: 1, t, expr: "happy" }));
      extra.forEach((p, i) => p.pose(cam, { pos: V(26 - ((t * 1.6 + i * 2) % 12), 0.15, 1 + i * 0.3), heading: -Math.PI / 2, walk: t * 1.9 + i, amt: 1, run: i % 2, t }));
      dog.pose(cam, { pos: V(15 + ((t * 1.4) % 10), 0.15, 1.6), heading: Math.PI / 2, walk: t * 2.4, amt: 1, t }); }
    if (mode === 2) { aim(cam, V(19.5, 1.6, 4.2), V(20, 1.2, 0), 38); extra.forEach((p) => (p.root.visible = false));
      const turn = t * 1.3; P.forEach((p, i) => p.pose(cam, { pos: V(17.4 + i * 1.3, 0.15, 0), heading: turn + i, t, expr: "happy", armA: [2.6, 0.2, 0.3], armB: [0.5 + Math.sin(t * 4) * 0.3, 1, 0.8] })); dog.pose(cam, { pos: V(23, 0.15, 0.4), heading: -Math.PI / 2, t, sit: 1 }); }
    if (mode === 3) { aim(cam, V(18.2, 1.45, 2.2), V(18.2, 1.45, 0), 34); extra.forEach((p) => (p.root.visible = false));
      P.forEach((p, i) => p.pose(cam, { pos: V(16.4 + i * 0.9, 0.15, 0), heading: 0.5, t, expr: ["cheer", "whistle", "angry", "sad", "tears"][i], sit: i === 1 ? 1 : 0, seatH: 0.5, jump: i === 0 ? Math.abs(Math.sin(t * 5)) * 0.3 : 0, armA: i === 0 ? [2.9, 0.1, 0.1] : undefined, armB: i === 0 ? [2.9, 0.1, 0.1] : undefined, props: i === 1 ? { A: "glass", B: "rag" } : i === 3 ? { A: "flashlight" } : {} })); }
    return { set: T, post: {}, fx: { grain: 0 }, state: { capStyle: "story" } };
  };
  route.sets = { T, P, dog };
  return route;
}
