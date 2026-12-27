// What research points buy at the workbench. Each line has steps; cost of step n, what it gives, and what Tobias wrote on the drawer.
//   who: 'diver' or 'boat'. need: [other line, step] that has to come first
export const GEAR = [
  { id: 'tank', name: 'Air tank', icon: 'tank', who: 'diver', cost: [90, 300, 800], give: ['8 minutes of air instead of 5', '12 minutes of air', '18 minutes of air'], text: 'Same air, more of it.' },
  { id: 'suit', name: 'Dive suit', icon: 'suit', who: 'diver', cost: [220, 800, 1700], give: ['Good to 90 metres instead of 40', 'Good to 180 metres', 'Good to 320 metres'], text: 'Thicker, stiffer, warmer. The last one is mostly metal.' },
  { id: 'fins', name: 'Fins', icon: 'fins', who: 'diver', cost: [110, 420], give: ['Swim a quarter faster', 'Swim half as fast again'], text: 'You kick like somebody late for a bus. These help.' },
  { id: 'lamp', name: 'Dive lamp', icon: 'lamp', who: 'diver', cost: [140, 480], give: ['Twice the light, a wider beam', 'Lights a wall forty metres away'], text: 'Red comes back when you bring your own light.' },
  { id: 'lens', name: 'Lens', icon: 'lens', who: 'diver', cost: [160, 560], give: ['Zoom 3x instead of 1.6x', 'Zoom 6x, and it focuses faster'], text: 'Shy animals do not get closer. The lens does.' },
  { id: 'strobe', name: 'Strobe', icon: 'strobe', who: 'diver', cost: [190, 620], give: ['Reaches 14 metres instead of 7', 'Reaches 28 metres, and is ready again at once'], text: 'Two of them now, so there is no hard shadow.' },
  { id: 'card', name: 'Memory card', icon: 'card', who: 'diver', cost: [70, 240], give: ['24 pictures a dive instead of 12', '40 pictures a dive'], text: 'Ines used film. Thirty-six and you were done.' },
  { id: 'scooter', name: 'Sea scooter', icon: 'scooter', who: 'diver', cost: [650], give: ['Pulls you along at three times your speed. Hold sprint'], text: 'I built it out of a washing machine. Do not tell Odessa.' },
  { id: 'sonar', name: 'Sonar', icon: 'sonar', who: 'boat', cost: [320], give: ['The chart shows big animals and sites around the boat'], text: 'It pings, something pings back. Usually a rock.' },
  { id: 'lights', name: 'Searchlights', icon: 'lights', who: 'boat', cost: [260, 700], give: ['Brighter lights around the pool and the bow', 'Turns night into day for forty metres'], text: 'New bulbs. The old ones were older than you.' },
  { id: 'engine', name: 'Engines', icon: 'engine', who: 'boat', cost: [360, 1100], give: ['Lantern goes half as fast again', 'Lantern goes twice as fast'], text: 'She was never quick. She can be less slow.' },
  { id: 'hull', name: 'Hull', icon: 'hull', who: 'boat', cost: [520, 1900], give: ['Lantern can go down to 170 metres instead of 60', 'Lantern can go down to 400 metres'], text: 'Every frame checked, every weld done twice.' },
];
export const GEAR_BY = Object.fromEntries(GEAR.map(g => [g.id, g]));
const at = (l, i) => l[Math.max(0, Math.min(l.length - 1, i || 0))];
export function stats(s) {
  const g = s?.gear || {}; return { air: at([300, 480, 720, 1080], g.tank), suit: at([40, 90, 180, 320], g.suit), swim: at([1, 1.25, 1.5], g.fins), lamp: at([1, 1.8, 3], g.lamp), beam: at([.20, .27, .32], g.lamp), reach: at([20, 30, 46], g.lamp), zoom: at([1.6, 3, 6], g.lens), focus: at([1, 1, 1.8], g.lens), strobe: at([7, 14, 28], g.strobe), recycle: at([2.4, 1.5, .5], g.strobe), card: at([12, 24, 40], g.card), scooter: !!g.scooter, sonar: !!g.sonar, lights: at([1, 1.8, 3], g.lights), engine: at([1, 1.5, 2], g.engine), hull: at([60, 170, 400], g.hull), breath: 45 };
}
export const nextCost = (s, id) => GEAR_BY[id].cost[s.gear[id] || 0];
