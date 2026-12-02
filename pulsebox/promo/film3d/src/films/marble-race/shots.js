// (debug scaffold; replaced by the real film)
import * as THREE from "three";
import { createMarbleSet } from "../../sets/marbles.js";
import { V, aim } from "../../sets/kit.js";
export async function makeShots(renderer, tl) {
  const M = await createMarbleSet(renderer);
  window.M = M;
  const route = (sh, lt, t) => {
    const v = window.dbgView || { st: 0.5, pos: [0, 140, 420], look: [-5, 130, 0], fov: 40, sh: [0, 130, 0, 170] };
    M.race(v.st); aim(M.camera, V(...v.pos), V(...v.look), v.fov); M.shadowAt(V(v.sh[0], v.sh[1], v.sh[2]), v.sh[3]);
    return { set: M, post: v.post || {} };
  };
  route.sets = { M };
  return route;
}
