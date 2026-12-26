// The places of the dive. x east, z south, metres; depths are below the surface at y = 0. r: how far the place reaches.
// moor: where Lantern hangs when she is taken there: [x, height of her floor, z, heading in degrees (0 = south, 90 = east)]
export const WORLD_SEED = 40417;
export const PLACES = [
  { id: 'garden', name: "Ines's Garden", x: 0, z: 0, r: 130, depth: [14, 26], hull: 0, moor: [0, -17.6, 0, 150], text: 'A coral reef cut by lanes of sand. Ines named every ridge after a cook she once worked with.' },
  { id: 'meadow', name: 'The Meadow', x: -380, z: 150, r: 170, depth: [11, 17], hull: 0, moor: [-300, -8.4, 120, 250], text: 'Sea grass as far as the light goes. Quiet, green and full of things that hope you have not seen them.' },
  { id: 'kelp', name: 'Kelp Cathedral', x: 330, z: -300, r: 165, depth: [18, 36], hull: 0, moor: [232, -18, -212, 45], text: 'Stems as tall as houses, with the light falling between them.' },
  { id: 'marigold', name: 'The Marigold', x: -200, z: -420, r: 95, depth: [32, 38], hull: 0, moor: [-152, -27, -372, 220], text: 'A cargo steamer that broke in two on the way down. She was carrying oranges and a piano.' },
  { id: 'arches', name: 'The Arches', x: 440, z: 230, r: 150, depth: [22, 46], hull: 0, moor: [342, -25, 178, 70], text: 'Old reef, worn into gates. The current goes through them like breath.' },
  { id: 'well', name: 'The Well', x: 90, z: 470, r: 78, depth: [24, 112], hull: 0, moor: [84, -17, 384, 0], text: 'A round hole in the sea bed with nothing at the bottom but the dark, and one lamp.' },
  { id: 'drop', name: 'The Long Drop', x: 766, z: 96, r: 120, depth: [44, 260], hull: 1, moor: [771, -39.2, 93, 90], text: 'The shelf ends here. Below your fins the blue goes on until it stops being a colour.' },
  { id: 'station', name: 'Station Four', x: 712, z: -430, r: 62, depth: [80, 88], hull: 1, moor: [742, -74, -398, 215], text: 'Her sea bed station. One half is crushed. The other half still has a light on.' },
  { id: 'chimneys', name: 'The Chimneys', x: 930, z: -70, r: 85, depth: [140, 170], hull: 1, moor: [872, -138, -44, 110], text: 'Water hot enough to melt lead comes out of the ground, and there are gardens around it.' },
  { id: 'quiet', name: 'The Quiet', x: 1230, z: 190, r: 260, depth: [260, 290], hull: 2, moor: [1120, -262, 170, 90], text: 'The plain at the bottom. Snow falls here all year, and nothing that lives here has ever seen the sun.' },
];
export const PLACE = Object.fromEntries(PLACES.map(p => [p.id, p]));
// where the current turns you back: an oval around everything
export const LIMIT = { x: 330, z: 20, rx: 1330, rz: 900 };
// how deep her hull may go: as she is, after the first refit, after the second
export const HULL = [60, 170, 400];
