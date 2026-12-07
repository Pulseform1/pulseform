// The mall: a big hub level built in code. Concourse and fountain in the middle, eight stores around it,
// a rooftop up the escalators and an underground reached by a hatch. Areas 76+ on x are only reached by teleport.
const STORES = {
  arcade: { name: 'PIXEL PALACE', x: 2, y: 2, w: 13, h: 20, floor: 'arcade', wall: '#4b3a9a', stripe: '#ff5fa2', sign: '#8a5cff' },
  toys: { name: 'TOY TOWN', x: 16, y: 2, w: 14, h: 20, floor: 'carpet', wall: '#ff9ec6', stripe: '#ffd23f', sign: '#ff5fa2' },
  clothing: { name: 'THREADZ', x: 44, y: 2, w: 13, h: 20, floor: 'wood', wall: '#f3e2c7', stripe: '#3fe0b0', sign: '#22b8c8' },
  electronics: { name: 'VOLT', x: 58, y: 2, w: 14, h: 20, floor: 'tile', wall: '#d8e2ee', stripe: '#3d8bff', sign: '#3d8bff' },
  market: { name: 'MEGAMART', x: 2, y: 36, w: 25, h: 20, floor: 'tile', wall: '#e9f6e9', stripe: '#5ccf4f', sign: '#5ccf4f' },
  food: { name: 'FOOD COURT', x: 28, y: 36, w: 17, h: 20, floor: 'check', wall: '#ffe7c4', stripe: '#ff9a2e', sign: '#ff9a2e' },
  furniture: { name: 'COMFY CO.', x: 46, y: 36, w: 12, h: 20, floor: 'wood', wall: '#f7ecd9', stripe: '#a46cff', sign: '#a46cff' },
  cinema: { name: 'MEGAPLEX', x: 59, y: 36, w: 13, h: 20, floor: 'cinema', wall: '#3a1530', stripe: '#ffd23f', sign: '#e2585a' }
};
let MALL = null;
function buildMall(seed = 1) {
  const r = rng(seed), L = newLevel(98, 58, { bg: ['#1d1442', '#3c2a7a'], name: 'mall' });
  L.isMall = true; L.killZ = -8;
  // concourse
  L.fill(2, 22, 70, 14, 'marble'); L.fill(30, 2, 14, 34, 'marble');
  // fountain atrium: a ring of mint tiles
  L.fill(32, 25, 10, 8, 'mint');
  const wall = (x, y, w, d, h, col, extra = {}) => L.box(Object.assign({ x, y, w, d, h, col, kind: 'wall', fade: 1 }, extra));
  const glass = (x, y, w, d) => L.box({ x, y, w, d, h: .7, col: '#7c84a8', kind: 'glass', noShadow: 1 });
  // outer walls of the concourse ends
  wall(2, 21.6, 0.4, 14.8, 2.6, '#d6c9f0'); wall(30, 1.6, 14, .4, 2.6, '#d6c9f0', { stripe: '#ff5fa2' });
  // stores
  for (const k in STORES) {
    const s = STORES[k]; L.fill(s.x, s.y, s.w, s.h, s.floor);
    const north = s.y < 20, x0 = s.x, y0 = s.y, x1 = s.x + s.w, y1 = s.y + s.h;
    // back walls (the ones away from the camera) are tall
    if (north) {
      wall(x0, y0 - .4, s.w, .4, 2.6, s.wall, { stripe: s.stripe });
      if (k === 'arcade' || k === 'clothing') wall(x0 - .4, y0 - .4, .4, s.h + .4, 2.6, s.wall, { stripe: s.stripe });
      else wall(x0 - .4, y0, .4, s.h, 1.5, s.wall);
      // the storefront facing the concourse: low glass with a door in the middle, and a hanging sign
      const door = Math.floor(s.x + s.w / 2 - 1.5);
      glass(x0, y1, door - x0, .3); glass(door + 3, y1, x1 - door - 3, .3);
      L.box({ x: door - 1, y: y1, w: 5, d: .3, z: 1.7, h: .75, col: s.sign, kind: 'sign', text: s.name, solid: 0, noShadow: 1 });
      L.box({ x: door - 1, y: y1, w: .15, d: .3, h: 1.7, col: '#8a8fb0', kind: 'plain', noShadow: 1 });
      L.box({ x: door + 3.85, y: y1, w: .15, d: .3, h: 1.7, col: '#8a8fb0', kind: 'plain', noShadow: 1 });
    } else {
      // southern stores face the concourse with their back (low y) edge
      const door = Math.floor(s.x + s.w / 2 - 1.5);
      if (k !== 'food') { glass(x0, y0 - .3, door - x0, .3); glass(door + 3, y0 - .3, x1 - door - 3, .3); }
      L.box({ x: door - 1, y: y0 - .3, w: 5, d: .3, z: 1.7, h: .75, col: s.sign, kind: 'sign', text: s.name, solid: 0, noShadow: 1 });
      if (k === 'market') wall(x0 - .4, y0 - .3, .4, s.h + .3, 2.6, s.wall, { stripe: s.stripe });
      else if (k !== 'food') wall(x0 - .4, y0, .4, s.h, 1.4, s.wall);
      // front walls toward the camera stay low so you can see in
      wall(x0, y1, s.w, .4, .6, s.wall);
      if (k === 'cinema') wall(x1, y0, .4, s.h + .4, .6, s.wall);
    }
    if (k === 'electronics') wall(x1, y0, .4, s.h + .4, .6, s.wall);
  }
  // the gap walls between stores and the concourse sides
  wall(15, 2, 1, 20, 1.5, '#cdbfe9'); wall(57, 2, 1, 20, 1.5, '#cdbfe9'); wall(27, 36, 1, 20, 1.4, '#cdbfe9'); wall(45, 36, 1, 20, 1.4, '#cdbfe9'); wall(58, 36, 1, 20, 1.4, '#cdbfe9');
  wall(72, 22, .4, 14, .6, '#cdbfe9');
  // ---- the fountain ----
  const fx = 37, fy = 29;
  L.box({ x: fx - 2.5, y: fy - 2, w: 5, d: 4, h: .55, col: '#b9c6e0', kind: 'plain', top: '#5cc8f0', isFountain: 1 });
  L.box({ x: fx - .5, y: fy - .5, w: 1, d: 1, z: .55, h: 1.2, col: '#dfe6f5', kind: 'pillar' });
  L.lights.push([fx, fy, 1, 4]);
  // planters, benches and pillars along the concourse
  for (const [x, y] of [[8, 23], [20, 23], [52, 23], [64, 23], [8, 34], [20, 34], [52, 34], [64, 34]]) L.box({ x, y, w: 1, d: 1, h: .45, col: '#c96b3c', kind: 'plant', solid: 1 });
  for (const [x, y] of [[13, 28], [24, 28], [49, 28], [60, 28]]) L.box({ x, y, w: 2.4, d: .7, h: .5, col: '#a46cff', kind: 'sofa', back: 'x' });
  for (const [x, y] of [[30, 23], [43, 23], [30, 34], [43, 34]]) L.box({ x, y, w: .8, d: .8, h: 2.6, col: '#efe6ff', kind: 'pillar' });
  // escalators at the north end of the concourse (up to the roof)
  L.box({ x: 34, y: 3, w: 2, d: 5, h: .2, col: '#9aa3c2', kind: 'plain', solid: 0, escalator: 'up', noShadow: 1 });
  L.box({ x: 38.5, y: 3, w: 2, d: 5, h: .2, col: '#9aa3c2', kind: 'plain', solid: 0, escalator: 'up', noShadow: 1 });
  for (const x of [33.7, 36, 38.2, 40.5]) L.box({ x, y: 3, w: .3, d: 5, h: .9, col: '#c9d1ea', kind: 'rail' });
  // ---- inside the stores ----
  const A = STORES.arcade;
  for (let i = 0; i < 4; i++) { L.box({ x: A.x + 1, y: A.y + 2 + i * 2.2, w: 1.2, d: 1, h: 1.9, col: ['#ff5fa2', '#3d8bff', '#ffd23f', '#3fe0b0'][i], kind: 'arcade', facing: 'x', arcade: 1 }); }
  for (let i = 0; i < 4; i++) { L.box({ x: A.x + 2 + i * 2.2, y: A.y + 1, w: 1, d: 1.2, h: 1.9, col: ['#a46cff', '#ff9a2e', '#22b8c8', '#5ccf4f'][i], kind: 'arcade', facing: 'y', arcade: 1 }); }
  L.box({ x: A.x + 10.5, y: A.y + 1, w: 1, d: 1.2, h: 1.9, col: '#2b2640', kind: 'arcade', facing: 'y', secret: 'arcadeX' });
  L.box({ x: A.x + 6, y: A.y + 9, w: 3, d: 2, h: 1, col: '#ffd23f', kind: 'counter', top: '#fff6e6' });
  L.box({ x: A.x + 3, y: A.y + 14, w: 2, d: 2, h: 2.2, col: '#ff5fa2', kind: 'glass', claw: 1 });
  L.box({ x: A.x + 8, y: A.y + 14, w: 3, d: 3, h: .5, col: '#3d8bff', kind: 'mattress', bounce: 1.15 });
  const T = STORES.toys;
  for (let i = 0; i < 3; i++) L.box({ x: T.x + 2 + i * 4, y: T.y + 2, w: 3, d: .8, h: 1.6, col: '#ffd9ec', kind: 'shelf' });
  for (let i = 0; i < 2; i++) L.box({ x: T.x + 2 + i * 6, y: T.y + 7, w: 4, d: .8, h: 1.2, col: '#d9f0ff', kind: 'shelf' });
  L.box({ x: T.x + 3, y: T.y + 11, w: 4, d: 4, h: .35, col: '#3fe0b0', kind: 'ball', solid: 1, ballpit: 1 });
  L.box({ x: T.x + 9, y: T.y + 12, w: 3, d: 3, h: .6, col: '#ffd23f', kind: 'mattress', bounce: 1.2 });
  L.box({ x: T.x + 11, y: T.y + 2, w: 2, d: 1.2, h: 1, col: '#c96b3c', kind: 'crate' });
  // the hidden passage behind the toy shelves: a gap in the back wall that only looks like wall
  L.box({ x: T.x + 12.6, y: T.y - .4, w: 1, d: .4, h: 2.6, col: STORES.toys.wall, kind: 'wall', ghost: 1, stripe: '#ffd23f', passage: 'toyking' });
  const C = STORES.clothing;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) L.box({ x: C.x + 2 + i * 3.5, y: C.y + 3 + j * 5, w: 2.4, d: .5, h: 1.3, col: ['#ff5fa2', '#3d8bff', '#ffd23f', '#a46cff', '#3fe0b0', '#ff9a2e'][(i + j * 3) % 6], kind: 'shelf', goods: ['#ff5fa2', '#3d8bff', '#ffffff', '#ffd23f'] });
  for (let i = 0; i < 3; i++) L.box({ x: C.x + 2 + i * 1.6, y: C.y + 14, w: .6, d: .6, h: 1.7, col: '#f3e2c7', kind: 'pillar', mannequin: 1 });
  for (let i = 0; i < 3; i++) L.box({ x: C.x + 9 + i * 1.3, y: C.y + 13, w: 1.1, d: 1.5, h: 2.1, col: '#22b8c8', kind: 'wall' });
  const E = STORES.electronics;
  L.box({ x: E.x + 1, y: E.y + .1, w: 12, d: .4, z: .6, h: 1.4, col: '#1b1530', kind: 'screen', solid: 0 });
  for (let i = 0; i < 3; i++) L.box({ x: E.x + 2 + i * 4, y: E.y + 5, w: 2.5, d: 1.4, h: .9, col: '#e8eef8', kind: 'counter' });
  for (let i = 0; i < 3; i++) L.box({ x: E.x + 2 + i * 4, y: E.y + 10, w: 2.5, d: .7, h: 1.5, col: '#cfd9ea', kind: 'shelf', goods: ['#1b1530', '#3d8bff', '#9aa3c2', '#ffffff'] });
  L.box({ x: E.x + 4, y: E.y + 14, w: 6, d: 1, h: 1, col: '#3d8bff', kind: 'counter' });
  const M = STORES.market;
  for (let i = 0; i < 5; i++) L.box({ x: M.x + 2 + i * 4, y: M.y + 3, w: 1, d: 9, h: 1.7, col: '#f0f4f8', kind: 'shelf' });
  for (let i = 0; i < 4; i++) L.box({ x: M.x + 3 + i * 5, y: M.y + 15, w: 2, d: 1, h: 1, col: '#5ccf4f', kind: 'counter', register: 1 });
  L.box({ x: M.x + 22, y: M.y + 2, w: 1.2, d: 10, h: 2, col: '#e8f4ff', kind: 'fridge' });
  // the hidden passage to the freezer: the far fridge is a door
  L.box({ x: M.x - .4, y: M.y + 17, w: .4, d: 1.5, h: 2.6, col: STORES.market.wall, kind: 'wall', ghost: 1, stripe: '#5ccf4f', passage: 'freezer' });
  const F = STORES.food;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) L.box({ x: F.x + 3 + i * 4.2, y: F.y + 4 + j * 4.5, w: 1.6, d: 1.6, h: .75, col: ['#ff9a2e', '#3fe0b0', '#ff5fa2'][(i + j) % 3], kind: 'table' });
  for (let i = 0; i < 3; i++) L.box({ x: F.x + 1 + i * 5.5, y: F.y + 18.2, w: 4, d: 1.2, h: 1.1, col: ['#ff9a2e', '#ffd23f', '#3d8bff'][i], kind: 'counter' });
  L.box({ x: F.x + 1 + 0 * 5.5, y: F.y + 19.4, w: 4, d: .4, z: 1.3, h: .6, col: '#ff9a2e', kind: 'sign', text: 'TACO TORNADO', solid: 0, noShadow: 1 });
  L.box({ x: F.x + 1 + 1 * 5.5, y: F.y + 19.4, w: 4, d: .4, z: 1.3, h: .6, col: '#e8b400', kind: 'sign', text: 'BURGER BLAST', solid: 0, noShadow: 1 });
  L.box({ x: F.x + 1 + 2 * 5.5, y: F.y + 19.4, w: 4, d: .4, z: 1.3, h: .6, col: '#3d8bff', kind: 'sign', text: 'NOODLE NOVA', solid: 0, noShadow: 1 });
  const U = STORES.furniture;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) L.box({ x: U.x + 1.5 + i * 5, y: U.y + 2 + j * 5, w: 3, d: 2.2, h: .55, col: ['#ffffff', '#ffd9ec', '#d9f0ff', '#fff3c4'][i + j * 2], kind: 'mattress', bounce: 1.25, pillow: 1 });
  L.box({ x: U.x + 1.5, y: U.y + 12, w: 3, d: 1, h: .9, col: '#3fe0b0', kind: 'sofa' });
  L.box({ x: U.x + 6.5, y: U.y + 12, w: 3, d: 1, h: .9, col: '#ff9a2e', kind: 'sofa' });
  L.box({ x: U.x + 4, y: U.y + 15.5, w: 2, d: 2, h: .8, col: '#c98a54', kind: 'table' });
  const N = STORES.cinema;
  L.box({ x: N.x + 1, y: N.y + .2, w: 11, d: .4, z: .5, h: 2, col: '#1b1530', kind: 'screen', solid: 0 });
  for (let j = 0; j < 4; j++) L.box({ x: N.x + 2, y: N.y + 6 + j * 3, z: j * .25, w: 9, d: 1, h: .7, col: '#c2314f', kind: 'sofa' });
  for (let j = 0; j < 4; j++) L.box({ x: N.x + 2, y: N.y + 5 + j * 3, w: 9, d: 2, h: j * .25 + .01, col: '#5a1530', kind: 'plain', noShadow: 1 });
  L.box({ x: N.x + 10.5, y: N.y + 17, w: 1.5, d: 1.5, h: .2, col: '#ffd23f', kind: 'plain', solid: 0, ladder: 'booth' });
  // ---- the rooftop (x 76..96, y 2..30) ----
  L.fill(77, 3, 19, 26, 'roof'); L.fill(79, 5, 7, 7, 'grass'); L.fill(88, 16, 6, 6, 'rubber');
  for (const [x, y] of [[80, 6], [83, 9], [81, 10]]) L.box({ x, y, w: 1, d: 1, h: .45, col: '#c96b3c', kind: 'plant', roofGarden: 1 });
  L.box({ x: 88, y: 5, w: 4, d: 4, h: .4, col: '#ff5fa2', kind: 'mattress', bounce: 1.6 });
  L.box({ x: 88.5, y: 17, w: 3, d: 3, h: .4, col: '#3fe0b0', kind: 'mattress', bounce: 1.4 });
  L.box({ x: 77, y: 3, w: 19, d: .3, h: .8, col: '#9aa3c2', kind: 'rail' }); L.box({ x: 76.7, y: 3, w: .3, d: 26, h: .8, col: '#9aa3c2', kind: 'rail' });
  L.box({ x: 77, y: 29, w: 19, d: .3, h: .8, col: '#9aa3c2', kind: 'rail' }); L.box({ x: 96, y: 3, w: .3, d: 26, h: .8, col: '#9aa3c2', kind: 'rail' });
  L.box({ x: 78, y: 24, w: 2, d: 4, h: .2, col: '#9aa3c2', kind: 'plain', solid: 0, escalator: 'down', noShadow: 1 });
  L.box({ x: 84, y: 22, w: 2, d: 2, h: 3, col: '#e2e6f5', kind: 'plain' }); L.box({ x: 84.2, y: 22.2, w: 1.6, d: 1.6, z: 3, h: .8, col: '#ff9a2e', kind: 'pillar' });
  // ---- the underground (x 76..96, y 33..56) ----
  L.fill(77, 34, 19, 21, 'concrete'); L.fill(86, 46, 8, 7, 'gold');
  wall(77, 33.6, 19, .4, 2.6, '#5e5a7a'); wall(76.6, 33.6, .4, 21.4, 2.6, '#5e5a7a');
  for (let i = 0; i < 4; i++) L.box({ x: 79 + i * 4, y: 37, w: 1.5, d: 1.5, h: 1.2, col: '#d9a066', kind: 'crate' });
  L.box({ x: 85.5, y: 45.5, w: 9, d: .5, h: 1.8, col: '#8b8f9e', kind: 'wall', stripe: '#ffd23f' });
  L.box({ x: 89, y: 49, w: 1.4, d: 1.4, h: 1, col: '#ffcf3a', kind: 'crate', vault: 1 });
  L.box({ x: 78, y: 52, w: 1.5, d: 1.5, h: .2, col: '#ffd23f', kind: 'plain', solid: 0, ladder: 'up' });
  for (const [x, y] of [[80, 40], [92, 40], [80, 50], [90, 50]]) L.lights.push([x, y, 1, 3]);
  // hidden rooms behind the walls that only look solid
  L.fill(28, 0, 2, 2, 'gold'); L.box({ x: 28.6, y: .2, w: .9, d: .9, h: .9, col: '#ffcf3a', kind: 'sofa' });
  L.fill(0, 52, 2, 3, 'ice'); L.box({ x: .1, y: 52.1, w: 1.5, d: .6, h: 1.8, col: '#e8f4ff', kind: 'fridge' });
  // where players appear
  for (let i = 0; i < 8; i++) L.spawns.push([33.5 + (i % 4) * 2.2, 25 + (i < 4 ? 0 : 7)]);
  finishLevel(L);
  // interactive spots the roam mode checks for (escalators, hatches, secrets)
  L.spots = [];
  for (const b of L.boxes) {
    if (b.escalator === 'up') L.spots.push({ x: b.x + b.w / 2, y: b.y + b.d - .5, r: 1.3, act: 'roof', label: 'Ride up to the Rooftop' });
    if (b.escalator === 'down') L.spots.push({ x: b.x + b.w / 2, y: b.y + .5, r: 1.3, act: 'down', label: 'Ride down to the mall' });
    if (b.ladder === 'up') L.spots.push({ x: b.x + .75, y: b.y + .75, r: 1.2, act: 'down', label: 'Climb back up' });
    if (b.ladder === 'booth') L.spots.push({ x: b.x + .75, y: b.y + .75, r: 1.2, act: 'booth', label: 'A ladder? Climb it' });
    if (b.secret) L.spots.push({ x: b.x + b.w / 2, y: b.y + b.d + .6, r: 1.1, act: 'secret', id: b.secret, label: 'Play the nameless machine' });
    if (b.arcade) L.spots.push({ x: b.x + (b.facing === 'x' ? b.w + .6 : b.w / 2), y: b.y + (b.facing === 'y' ? b.d + .6 : b.d / 2), r: .9, act: 'arcade', label: 'Play (+ coins)' });
    if (b.claw) L.spots.push({ x: b.x + 1, y: b.y + 2.6, r: 1.1, act: 'claw', label: 'Try the claw machine' });
    if (b.isFountain) L.spots.push({ x: b.x + 2.5, y: b.y + 4.5, r: 1.6, act: 'wish', label: 'Toss a coin in the fountain' });
    if (b.passage) L.spots.push(b.passage === 'toyking' ? { x: 29.1, y: .9, r: 1.1, act: 'secret', id: 'toyking', label: 'Sit on the Toy King\'s throne' } : { x: .8, y: 53.7, r: 1.1, act: 'secret', id: 'freezer', label: 'Brrr… open the freezer' });
    if (b.vault) L.spots.push({ x: b.x + .7, y: b.y + 2, r: 1.2, act: 'secret', id: 'vault', label: 'Open the old vault' });
    if (b.roofGarden) L.spots.push({ x: b.x + .5, y: b.y + 1.4, r: 1, act: 'secret', id: 'roofgarden', label: 'Listen to the buzzing' });
    if (b.register) L.spots.push({ x: b.x + 1, y: b.y + 1.7, r: 1, act: 'register', label: 'Ring the till' });
  }
  L.spots.push({ x: 37, y: 33.5, r: 1.2, act: 'hatch', label: 'A loose floor grate…' });
  L.spots.push({ x: 39.3, y: 27.2, r: .7, act: 'secret', id: 'duck', label: 'Something yellow in the water' });
  return L;
}
