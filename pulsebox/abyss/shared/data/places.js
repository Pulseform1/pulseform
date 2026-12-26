// Handcrafted places of the Tropical Coast. x east, z south, metres. Angles run from east (0) toward south (+), as atan2(z, x).
export const WORLD_SEED = 40417;
const D = Math.PI / 180;
export const ISLANDS = [
  { id: 'lantern', name: 'Lantern Cay', x: 0, z: 0, r: 148, h: 38, seed: 11, beach: 27, jungle: .82, palms: 1, cliffH: 9,
    lobes: [[1, .05, 2.6], [2, .11, 2.9], [3, .05, .3], [5, .03, 2]], bays: [[86 * D, 30 * D, 74]], cliffs: [[-160 * D, -58 * D, 1], [172 * D, 196 * D, .8]], reef: { d: 118, w: 26 },
    pads: [{ x: -24, z: 84, r: 6.2, clear: 1.45 }, { x: 8, z: -46, r: 5, clear: 1.6 }], clear: [[3, 82, 9], [-10, 86, 8], [-14, 80, 6]] },
  { id: 'halcyon', name: 'Halcyon Landing', x: 470, z: 340, r: 122, h: 17, seed: 23, beach: 24, jungle: .6, palms: .9,
    lobes: [[2, -.10, .3], [3, .09, 2.2], [4, .05, 1]], cliffs: [[-20 * D, 40 * D, .7]], reef: { d: 96, w: 22 }, pads: [{ x: -84, z: 18, r: 14, h: 2.15, clear: 1.25 }, { x: -66, z: 58, r: 8, clear: 1.2 }, { x: -74, z: -24, r: 8.5, h: 3.3, clear: 1.2 }], clear: [[-105, 15, 9], [-96, 17, 12], [-78, 40, 5], [-80, -2, 6]] },
  { id: 'sickle', name: 'Sickle Bar', x: -90, z: 452, r: 44, h: 1.1, seed: 31, beach: 30, jungle: .12, palms: .25, lobes: [[1, .32, 1.2], [2, .30, 2.4], [3, .08, .3]], reef: { d: 60, w: 18 } },
  { id: 'spires', name: 'Gull Spires', x: -470, z: -330, r: 40, h: 26, seed: 41, beach: 8, jungle: .15, palms: .1, cliffAll: 1, cliffH: 17, lobes: [[2, .22, 1], [3, .14, .5], [5, .08, 2]], reef: { d: 70, w: 24 } },
  { id: 'spire2', name: 'Gull Spires', part: true, x: -404, z: -392, r: 17, h: 9, seed: 42, beach: 6, jungle: 0, palms: 0, cliffAll: 1, cliffH: 13, lobes: [[2, .2, 2], [3, .1, .5]] },
  { id: 'spire3', name: 'Gull Spires', part: true, x: -528, z: -398, r: 13, h: 7, seed: 43, beach: 5, jungle: 0, palms: 0, cliffAll: 1, cliffH: 11, lobes: [[2, .25, .7], [3, .1, 1.5]] },
  { id: 'twins', name: 'The Twins', x: -560, z: 176, r: 40, h: 3.6, seed: 51, beach: 20, jungle: .5, palms: .8, lobes: [[2, .16, .4], [3, .1, 2]], reef: { d: 78, w: 22 } },
  { id: 'twin2', name: 'The Twins', part: true, x: -628, z: 232, r: 29, h: 2.6, seed: 52, beach: 16, jungle: .4, palms: .9, lobes: [[2, .2, 1.4], [3, .1, .8]] },
  { id: 'keeper', name: "Keeper's Rock", x: 160, z: -940, r: 46, h: 11, seed: 61, beach: 12, jungle: -1, palms: .015, cliffAll: .85, cliffH: 8, coves: [[44 * D, 92 * D]], lobes: [[2, .14, .9], [3, .1, 2.1]], pads: [{ x: 0, z: -4, r: 11, clear: 1.4 }] },
  { id: 'hollow', name: 'Green Hollow', x: 900, z: -280, r: 172, h: 66, seed: 71, beach: 25, jungle: .95, palms: .9, cliffH: 14, lobes: [[2, .1, 1.7], [3, -.1, .2], [4, .07, 2.6], [5, .04, .4]], cliffs: [[-130 * D, -30 * D, 1]], reef: { d: 124, w: 28 } },
];
export const HOLES = [{ id: 'bluehole', name: 'The Well', x: 338, z: -196, r: 34, depth: -64 }];
