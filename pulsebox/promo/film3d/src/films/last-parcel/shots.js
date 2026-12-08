import * as THREE from "three";
import { createRooftown, TOWER, SQ } from "../../sets/rooftown.js";
import { makeKit } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, aim } from "../../sets/kit.js";
export async function makeShots(renderer, tl) {
  const G = await createRooftown(); celShade(G);
  const kit = makeKit(tl, { G });
  const CAMS = [[V(-120, 30, 30), V(-40, 8, 0)], [V(-70, 18, 0), V(-30, 12, 0)], [V(-20, 14, 30), V(20, 4, 0)], [V(30, 6, 30), V(60, 10, -20)], [V(60, 6, 20), V(60, 16, -24)], [V(-60, 25, 0), V(-55, 6, 0)], [V(20, 12, 8), V(31, 6, -3)], [V(150, 80, 60), V(0, 0, 0)], [V(-45, 14, 6), V(-42, 10, 6)], [V(-30, 10, 2), V(10, 14, -1)], [V(55, 2, 10), V(60, 1.5, 4)], [V(-90, 14, 0), V(-60, 12, 0)], [V(60, 22, -10), V(60, 20, -24)], [V(0, 5, 30), V(0, 0, 16)]];
  const SH = {}; ["hook","tower","rival","roofs","laundry","pigeons","zip","awning","fall","catch","sling","bell","cake"].forEach((id, i) => SH[id] = (lt) => { const cam = kit.use(G); const [p, l] = CAMS[i]; aim(cam, p, l, 50); G.focus(l, 60); return {}; });
  const r0 = kit.makeRoute(SH, {}); return r0;
}
