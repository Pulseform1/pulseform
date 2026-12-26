// Where the made things stand. Kept apart from the drawing so that tests can check it.
import { PLACE } from '../../shared/data/places.js';
const G_ = PLACE.garden, MG = PLACE.marigold, ST = PLACE.station, CH = PLACE.chimneys, WE = PLACE.well, KE = PLACE.kelp, AR = PLACE.arches;
// y: metres above the ground there (or 'at' for a fixed height), dir: heading in degrees
export const SITES = [
  { id: 'hyd1', kind: 'hydrophone', x: G_.x - 30, z: G_.z + 6, page: 'page1' }, { id: 'hyd2', kind: 'hydrophone', x: MG.x + 24, z: MG.z - 19 }, { id: 'hyd3', kind: 'hydrophone', x: KE.x + 6, z: KE.z - 10, page: 'page3' }, { id: 'hyd4', kind: 'hydrophone', x: WE.x + 22.7, z: WE.z - 14.3, page: 'page4' }, { id: 'hyd5', kind: 'hydrophone', x: ST.x - 15, z: ST.z + 11 },
  { id: 'bow', kind: 'wreck_bow', x: MG.x - 8, z: MG.z - 4, dir: 28, tilt: [2, 9] }, { id: 'stern', kind: 'wreck_stern', x: MG.x + 14, z: MG.z + 22, dir: 193, tilt: [-3, -14] }, { id: 'debris', kind: 'debris', x: MG.x + 3, z: MG.z + 9, dir: 60 }, { id: 'station', kind: 'station_four', x: ST.x + 3, z: ST.z, dir: 250 },
  { id: 'smoker1', kind: 'chimney_a', x: CH.x - 6, z: CH.z + 8, dir: 0 }, { id: 'smoker2', kind: 'chimney_b', x: CH.x + 9, z: CH.z - 5, dir: 120 }, { id: 'smoker3', kind: 'chimney_c', x: CH.x - 22, z: CH.z - 28, dir: 210 }, { id: 'smoker4', kind: 'chimney_b', x: CH.x + 21, z: CH.z + 16, dir: 300, s: .8 },
  { id: 'gate1', kind: 'arch', x: AR.x - 34, z: AR.z - 18, dir: 60, seed: 1, a: [19, 12, 4.4] }, { id: 'gate2', kind: 'arch', x: AR.x + 12, z: AR.z + 6, dir: 100, seed: 2, a: [15, 9, 3.4] }, { id: 'gate3', kind: 'arch', x: AR.x + 44, z: AR.z - 30, dir: 20, seed: 3, a: [22, 14, 5] }, { id: 'gate4', kind: 'arch', x: AR.x + 28, z: AR.z + 48, dir: 145, seed: 4, a: [13, 8, 3] }, { id: 'lamp', kind: 'well_lamp', x: WE.x + 3, z: WE.z - 4 },
];
