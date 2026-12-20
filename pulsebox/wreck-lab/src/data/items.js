// Wreck Lab equipment: 120 items in 12 categories.
// Each item is data: a "kind" (how it behaves) plus parameters. New items can be added by appending entries here;
// the shop, journal, achievements and save system pick them up automatically.
//
// kinds:
//   prop      – a physics object dropped into the lab (p: shape, size, mass, rest, model, colors, buoy, count, roll)
//   launcher  – a cannon that fires projectiles (or bursts) at Bolt while it is switched on
//   fixture   – a machine placed in the lab (p.type picks the machine)
//   liquid    – fills the pool with a liquid (buoyancy, drag, colour, extras)
//   field     – changes the laws of the lab (gravity, floor bounce, friction, time, wind, vortex ...)
//   weather   – particles plus forces
//   creature  – spawns little critters with simple behaviours
//   theme     – lighting / camera / world transformations
//   combo     – a legendary or secret machine made of several effects at once (p.parts)

export const RARITIES = {
  common: { name: 'Common', color: '#9fb3bf', price: [100, 500], xp: 1 },
  uncommon: { name: 'Uncommon', color: '#5fd38d', price: [500, 1500], xp: 1.2 },
  rare: { name: 'Rare', color: '#4fa8ff', price: [1500, 5000], xp: 1.5 },
  epic: { name: 'Epic', color: '#b46bff', price: [5000, 15000], xp: 2 },
  legendary: { name: 'Legendary', color: '#ffb02e', price: [15000, 50000], xp: 3 },
  secret: { name: 'Secret', color: '#ff4f8b', price: [50000, 150000], xp: 4 },
};

export const CATEGORIES = [
  { id: 'bouncy', name: 'Bouncy', icon: '●', sound: 'boing' },
  { id: 'launchers', name: 'Launchers', icon: '➶', sound: 'pop' },
  { id: 'mechanical', name: 'Mechanical', icon: '⚙', sound: 'clank' },
  { id: 'liquids', name: 'Liquids', icon: '◒', sound: 'bloop' },
  { id: 'temperature', name: 'Temperature', icon: '❄', sound: 'chill' },
  { id: 'gravity', name: 'Gravity', icon: '⇅', sound: 'warp' },
  { id: 'weather', name: 'Weather', icon: '☂', sound: 'whoosh' },
  { id: 'futuristic', name: 'Futuristic', icon: '✦', sound: 'zap' },
  { id: 'creatures', name: 'Creatures', icon: '🐟', sound: 'chirp' },
  { id: 'ridiculous', name: 'Ridiculous', icon: '🍌', sound: 'squeak' },
  { id: 'legendary', name: 'Legendary', icon: '★', sound: 'fanfare' },
  { id: 'secret', name: 'Secret', icon: '?', sound: 'sparkle' },
];

const R = { c: 'common', u: 'uncommon', r: 'rare', e: 'epic', l: 'legendary', s: 'secret' };
// [name, rarity letter, kind, params]
const RAW = {
  bouncy: [
    ['Basketball', 'c', 'prop', { shape: 'sphere', size: 0.36, mass: 0.6, rest: 0.85, model: 'ball', skin: 'basket', colors: ['#ff7a1a', '#3a1a00'] }],
    ['Giant Tennis Ball', 'c', 'prop', { shape: 'sphere', size: 0.7, mass: 0.9, rest: 0.8, model: 'ball', skin: 'tennis', colors: ['#d8f03a', '#ffffff'] }],
    ['Rubber Cube', 'c', 'prop', { shape: 'box', size: 0.7, mass: 0.7, rest: 0.92, model: 'cube', colors: ['#ff5fa2', '#ffd1e6'] }],
    ['Super Bounce Ball', 'c', 'prop', { shape: 'sphere', size: 0.24, mass: 0.25, rest: 0.98, model: 'ball', skin: 'swirl', colors: ['#ff2e63', '#2ef0ff', '#ffe02e'] }],
    ['Inflatable Hammer', 'u', 'fixture', { type: 'hammer', colors: ['#ff4f4f', '#ffd23f'] }],
    ['Spring Platform', 'u', 'fixture', { type: 'spring', power: 11, colors: ['#3ec7ff', '#cfd8dc'] }],
    ['Bouncing Floor', 'u', 'field', { floorRest: 0.97, floorColor: '#8ff0ff' }],
    ['Giant Balloon', 'r', 'prop', { shape: 'sphere', size: 1.0, mass: 0.15, rest: 0.7, model: 'balloon', colors: ['#ff3d6e', '#ffffff'], buoy: 1.06 }],
    ['Elastic Launcher', 'r', 'fixture', { type: 'sling', power: 16, colors: ['#ffb02e', '#5a3b22'] }],
    ['Inflatable Obstacle Course', 'r', 'fixture', { type: 'obstacles', colors: ['#ff6b3d', '#3ec7ff', '#ffe02e', '#5fd38d'] }],
  ],
  launchers: [
    ['Foam Dart Blaster', 'c', 'launcher', { proj: { shape: 'cyl', size: 0.09, len: 0.35, mass: 0.05, rest: 0.3, model: 'dart', colors: ['#ff8c1a', '#1f6feb'] }, rate: 0.35, speed: 18 }],
    ['Confetti Cannon', 'c', 'launcher', { burst: 'confetti', rate: 0.9, push: 4 }],
    ['Bubble Launcher', 'c', 'launcher', { proj: { shape: 'sphere', size: 0.22, mass: 0.02, rest: 0.6, model: 'bubble', colors: ['#bdf4ff'], buoy: 0.97, life: 6, pops: true }, rate: 0.18, speed: 5, spread: 0.5 }],
    ['Tennis Ball Machine', 'u', 'launcher', { proj: { shape: 'sphere', size: 0.13, mass: 0.06, rest: 0.8, model: 'ball', skin: 'tennis', colors: ['#d8f03a', '#ffffff'] }, rate: 0.4, speed: 17 }],
    ['Paintball Splatter Gadget', 'u', 'launcher', { proj: { shape: 'sphere', size: 0.1, mass: 0.05, rest: 0.1, model: 'ball', colors: ['#ff2e9a'], paint: true, life: 3 }, rate: 0.3, speed: 20 }],
    ['Marshmallow Launcher', 'u', 'launcher', { proj: { shape: 'cyl', size: 0.14, len: 0.2, mass: 0.04, rest: 0.4, model: 'marsh', colors: ['#fff6ee', '#ffd9c4'] }, rate: 0.25, speed: 14 }],
    ['Popcorn Cannon', 'u', 'launcher', { proj: { shape: 'sphere', size: 0.09, mass: 0.01, rest: 0.5, model: 'popcorn', colors: ['#fff3c4', '#ffd36b'], life: 5 }, rate: 0.06, speed: 13, spread: 1.2 }],
    ['Water Balloon Launcher', 'r', 'launcher', { proj: { shape: 'sphere', size: 0.2, mass: 0.3, rest: 0.1, model: 'balloon', colors: ['#3ec7ff', '#ffffff'], burstOn: 'water', life: 4 }, rate: 0.6, speed: 15 }],
    ['Foam Disc Launcher', 'r', 'launcher', { proj: { shape: 'cyl', size: 0.3, len: 0.05, mass: 0.08, rest: 0.5, model: 'disc', colors: ['#7cff6b', '#1a6b2a'] }, rate: 0.45, speed: 19 }],
    ['Rainbow Particle Cannon', 'r', 'launcher', { burst: 'rainbow', rate: 0.05, push: 1.6, beam: true }],
  ],
  mechanical: [
    ['Giant Fan', 'u', 'fixture', { type: 'fan', power: 22, colors: ['#cfd8dc', '#3ec7ff'] }],
    ['Rotating Platform', 'u', 'fixture', { type: 'turntable', speed: 2.2, colors: ['#ffb02e', '#455a64'] }],
    ['Conveyor Belt', 'u', 'fixture', { type: 'conveyor', speed: 4, colors: ['#37474f', '#ffd23f'] }],
    ['Mechanical Grabber', 'u', 'fixture', { type: 'grabber', colors: ['#ffd23f', '#455a64'] }],
    ['Spring-Loaded Boxing Glove', 'r', 'fixture', { type: 'glove', power: 14, colors: ['#e53935', '#cfd8dc'] }],
    ['Spinning Brush', 'r', 'fixture', { type: 'brush', speed: 9, colors: ['#5fd38d', '#455a64'] }],
    ['Giant Pinball Bumper', 'r', 'fixture', { type: 'bumper', power: 12, colors: ['#ff4f8b', '#ffe02e'] }],
    ['Automatic Trampoline', 'r', 'fixture', { type: 'trampoline', power: 15, colors: ['#3ec7ff', '#263238'] }],
    ['Robotic Juggling Machine', 'e', 'fixture', { type: 'juggler', colors: ['#b46bff', '#ffd23f'] }],
    ['Moving Obstacle Platform', 'e', 'fixture', { type: 'mover', colors: ['#ff8c1a', '#263238'] }],
  ],
  liquids: [
    ['Water Tank', 'u', 'liquid', { color: '#3ec7ff', opacity: 0.55, buoy: 1.15, drag: 2.5 }],
    ['Bubble Bath', 'u', 'liquid', { color: '#d7f6ff', opacity: 0.7, buoy: 1.25, drag: 3, foam: true, bubbles: true }],
    ['Green Cartoon Slime', 'u', 'liquid', { color: '#7cff3b', opacity: 0.8, buoy: 0.9, drag: 9, sticky: true }],
    ['Purple Gelatin', 'r', 'liquid', { color: '#b46bff', opacity: 0.7, buoy: 1.05, drag: 14, wobble: true }],
    ['Rainbow Liquid', 'r', 'liquid', { color: '#ff4f8b', opacity: 0.6, buoy: 1.15, drag: 3, rainbow: true }],
    ['Floating Foam', 'r', 'liquid', { color: '#ffffff', opacity: 0.85, buoy: 1.6, drag: 4, foam: true }],
    ['Chocolate Fountain', 'r', 'liquid', { color: '#6b3a1e', opacity: 0.92, buoy: 1.0, drag: 7, fountain: '#8a4b26' }],
    ['Artificial Ocean Waves', 'e', 'liquid', { color: '#1e88e5', opacity: 0.6, buoy: 1.2, drag: 2, waves: true }],
    ['Sparkling Soda Bubbles', 'e', 'liquid', { color: '#ffb74d', opacity: 0.55, buoy: 1.9, drag: 2, bubbles: true, fizz: true }],
    ['Color-Changing Liquid', 'e', 'liquid', { color: '#00e5ff', opacity: 0.6, buoy: 1.15, drag: 3, cycle: true }],
  ],
  temperature: [
    ['Snowstorm Simulator', 'u', 'weather', { particles: 'snow', wind: [1.5, 0, 0], tint: '#dff4ff' }],
    ['Ice Cube Machine', 'u', 'launcher', { proj: { shape: 'box', size: 0.3, mass: 0.2, rest: 0.2, fric: 0.02, model: 'ice', colors: ['#c8f1ff'], life: 10 }, rate: 0.35, speed: 4, drop: true }],
    ['Frost Coating', 'u', 'field', { boltFrost: true, floorFric: 0.05, floorColor: '#d8f6ff' }],
    ['Cartoon Steam Cloud', 'r', 'weather', { particles: 'steam', lift: 3.5 }],
    ['Ice Rink', 'r', 'field', { floorFric: 0.0, floorColor: '#bdefff', floorRest: 0.1 }],
    ['Snowball Machine', 'r', 'launcher', { proj: { shape: 'sphere', size: 0.18, mass: 0.15, rest: 0.05, model: 'snowball', colors: ['#ffffff'], burstOn: 'snow', life: 4 }, rate: 0.35, speed: 16 }],
    ['Frozen Laboratory Theme', 'e', 'theme', { look: 'frozen', light: '#bfe8ff', fog: '#cfeeff', floorFric: 0.06 }],
    ['Warm Tropical Environment', 'e', 'theme', { look: 'tropical', light: '#ffd59a', fog: '#ffe2b8' }],
    ['Melting Snow Effect', 'e', 'weather', { particles: 'melt', tint: '#e8fbff' }],
    ['Color-Changing Temperature Chamber', 'e', 'theme', { look: 'chamber', cycle: true }],
  ],
  gravity: [
    ['Zero Gravity', 'r', 'field', { gravity: [0, 0, 0] }],
    ['Low Gravity', 'r', 'field', { gravity: [0, -2.4, 0] }],
    ['Heavy Gravity', 'r', 'field', { gravity: [0, -24, 0] }],
    ['Reverse Gravity', 'e', 'field', { gravity: [0, 9.8, 0] }],
    ['Sideways Gravity', 'e', 'field', { gravity: [9.8, -1, 0] }],
    ['Gravity Switching Platform', 'e', 'fixture', { type: 'gpad', colors: ['#b46bff', '#263238'] }],
    ['Floating Bubble Field', 'e', 'fixture', { type: 'bubblefield', colors: ['#bdf4ff'] }],
    ['Magnetic Ceiling', 'e', 'field', { magCeiling: 30 }],
    ['Cartoon Vortex', 'e', 'field', { vortex: 14 }],
    ['Anti-Gravity Boots', 'e', 'field', { boots: true }],
  ],
  weather: [
    ['Rainstorm', 'u', 'weather', { particles: 'rain', push: [0, -2, 0], dark: 0.35, sound: 'rain' }],
    ['Windstorm', 'u', 'weather', { particles: 'wind', wind: [-11, 0.5, 0], gust: true, sound: 'wind' }],
    ['Falling Leaves', 'u', 'weather', { particles: 'leaves', wind: [1, 0, 0] }],
    ['Hail-Like Foam Balls', 'r', 'launcher', { proj: { shape: 'sphere', size: 0.12, mass: 0.04, rest: 0.6, model: 'ball', colors: ['#f2f7ff'], life: 6 }, rate: 0.07, speed: 2, rain: true }],
    ['Cartoon Thunder Effects', 'r', 'weather', { particles: 'rain', thunder: true, dark: 0.55, sound: 'rain' }],
    ['Sandstorm', 'r', 'weather', { particles: 'sand', wind: [7, 0, 0], tint: '#f4d49a', sound: 'wind' }],
    ['Fog Machine', 'r', 'weather', { particles: 'fog', fog: 0.08 }],
    ['Rainbow Storm', 'e', 'weather', { particles: 'rainbow', push: [0, -1, 0] }],
    ['Confetti Tornado', 'e', 'weather', { particles: 'confetti', vortex: 10 }],
    ['Floating Cloud Machine', 'e', 'fixture', { type: 'clouds', colors: ['#ffffff', '#dfe9f5'] }],
  ],
  futuristic: [
    ['Teleportation Portal', 'r', 'fixture', { type: 'portals', pairs: 1, colors: ['#3ec7ff', '#ff8c1a'] }],
    ['Hologram Duplicator', 'r', 'field', { holograms: 3 }],
    ['Shrinking Machine', 'r', 'field', { boltScale: 0.55 }],
    ['Growing Machine', 'e', 'field', { boltScale: 1.7 }],
    ['Robot Cloning Illusion', 'e', 'creature', { type: 'clone', count: 2 }],
    ['Hoverboard', 'e', 'fixture', { type: 'hoverboard', colors: ['#00e5ff', '#263238'] }],
    ['Floating Platform', 'e', 'fixture', { type: 'floatplat', colors: ['#b46bff', '#cfd8dc'] }],
    ['Color Transformation Ray', 'e', 'field', { colorRay: true }],
    ['Dance Ray', 'e', 'field', { dance: true }],
    ['Time-Slowing Effect', 'e', 'field', { timeScale: 0.35 }],
  ],
  creatures: [
    ['Robotic Fish Swarm', 'u', 'creature', { type: 'fish', count: 8, colors: ['#ff8c1a', '#ffffff'] }],
    ['Rubber Ducks', 'u', 'prop', { shape: 'sphere', size: 0.28, mass: 0.1, rest: 0.6, model: 'duck', colors: ['#ffe02e', '#ff8c1a'], count: 6, buoy: 0.2, squeak: true }],
    ['Cartoon Crabs', 'u', 'creature', { type: 'crab', count: 4, colors: ['#ff4f4f', '#ffd1c4'] }],
    ['Mechanical Octopus', 'r', 'creature', { type: 'octopus', count: 1, colors: ['#b46bff', '#ffd23f'] }],
    ['Bouncing Frogs', 'r', 'creature', { type: 'frog', count: 5, colors: ['#5fd38d', '#e8ffb0'] }],
    ['Toy Dinosaurs', 'r', 'creature', { type: 'dino', count: 3, colors: ['#3ec7a0', '#ffe02e'] }],
    ['Robotic Penguins', 'r', 'creature', { type: 'penguin', count: 4, colors: ['#263238', '#ffffff'] }],
    ['Flying Butterflies', 'e', 'creature', { type: 'butterfly', count: 10, colors: ['#ff4f8b', '#3ec7ff', '#ffe02e'] }],
    ['Miniature Robot Swarm', 'e', 'creature', { type: 'minibot', count: 7, colors: ['#cfd8dc', '#ff8c1a'] }],
    ['Cartoon Alien Visitors', 'e', 'creature', { type: 'ufo', count: 1, colors: ['#7cff6b', '#cfd8dc'] }],
  ],
  ridiculous: [
    ['Giant Banana', 'c', 'prop', { shape: 'box', size: [1.4, 0.35, 0.35], mass: 0.8, rest: 0.4, fric: 0.05, model: 'banana', colors: ['#ffe02e', '#6b4a12'] }],
    ['Oversized Pizza', 'c', 'prop', { shape: 'cyl', size: 0.9, len: 0.12, mass: 1, rest: 0.2, model: 'pizza', colors: ['#ffcf5a', '#e53935'] }],
    ['Falling Pillows', 'c', 'prop', { shape: 'box', size: [0.8, 0.25, 0.55], mass: 0.3, rest: 0.25, model: 'pillow', colors: ['#ffffff', '#b3d9ff'], count: 5, drop: true }],
    ['Giant Beach Ball', 'c', 'prop', { shape: 'sphere', size: 0.95, mass: 0.25, rest: 0.85, model: 'ball', skin: 'beach', colors: ['#ff4f4f', '#ffffff', '#3ec7ff', '#ffe02e'] }],
    ['Flying Socks', 'u', 'prop', { shape: 'box', size: [0.2, 0.5, 0.12], mass: 0.05, rest: 0.3, model: 'sock', colors: ['#ff8c1a', '#ffffff'], count: 8, buoy: 0.85 }],
    ['Rubber Chickens', 'u', 'prop', { shape: 'box', size: [0.25, 0.7, 0.25], mass: 0.15, rest: 0.6, model: 'chicken', colors: ['#ffe082', '#ff5722'], count: 3, squeak: true }],
    ['Falling Cardboard Boxes', 'u', 'prop', { shape: 'box', size: 0.6, mass: 0.4, rest: 0.15, model: 'cardboard', colors: ['#c9925a', '#8a5a2e'], count: 6, drop: true }],
    ['Giant Teddy Bear', 'u', 'prop', { shape: 'sphere', size: 0.8, mass: 1.5, rest: 0.3, model: 'teddy', colors: ['#a86b3c', '#f0c89a'] }],
    ['Rolling Cheese Wheel', 'r', 'prop', { shape: 'cyl', size: 0.6, len: 0.35, mass: 2, rest: 0.3, model: 'cheese', colors: ['#ffcf3a', '#f0a800'], roll: 9 }],
    ['Oversized Bowling Pins', 'r', 'prop', { shape: 'cyl', size: 0.22, len: 1.1, mass: 0.4, rest: 0.4, model: 'pin', colors: ['#ffffff', '#e53935'], count: 6, pins: true }],
  ],
  legendary: [
    ['Rainbow Gravity Storm', 'l', 'combo', { parts: [{ kind: 'weather', p: { particles: 'rainbow' } }, { kind: 'field', p: { gravityFlip: 3 } }] }],
    ['Giant Pinball Laboratory', 'l', 'combo', { parts: [{ kind: 'fixture', p: { type: 'pinball' } }, { kind: 'field', p: { gravity: [0, -6, 0] } }] }],
    ['Infinite Bubble Machine', 'l', 'combo', { parts: [{ kind: 'fixture', p: { type: 'bubblefield' } }, { kind: 'launcher', p: { proj: { shape: 'sphere', size: 0.3, mass: 0.02, rest: 0.6, model: 'bubble', colors: ['#ffd1f7'], buoy: 0.98, life: 8, pops: true }, rate: 0.06, speed: 4, spread: 1.4 } }] }],
    ['Planet Orbit Simulator', 'l', 'combo', { parts: [{ kind: 'field', p: { gravity: [0, 0, 0], attractor: 26 } }, { kind: 'fixture', p: { type: 'sun' } }] }],
    ['Cartoon Asteroid Field', 'l', 'combo', { parts: [{ kind: 'field', p: { gravity: [0, -0.6, 0] } }, { kind: 'prop', p: { shape: 'sphere', size: 0.45, mass: 1, rest: 0.5, model: 'rock', colors: ['#8d6e63', '#5d4037'], count: 10, buoy: 0.95 } }, { kind: 'theme', p: { look: 'space' } }] }],
    ['Giant Mechanical Carnival', 'l', 'combo', { parts: [{ kind: 'fixture', p: { type: 'turntable', speed: 3 } }, { kind: 'fixture', p: { type: 'mover' } }, { kind: 'weather', p: { particles: 'confetti' } }, { kind: 'theme', p: { look: 'carnival' } }] }],
    ['Portal Maze', 'l', 'combo', { parts: [{ kind: 'fixture', p: { type: 'portals', pairs: 3 } }] }],
    ['Floating Island Simulator', 'l', 'combo', { parts: [{ kind: 'field', p: { gravity: [0, -2, 0] } }, { kind: 'fixture', p: { type: 'island' } }, { kind: 'fixture', p: { type: 'clouds' } }] }],
    ['Supercharged Magnetic Field', 'l', 'combo', { parts: [{ kind: 'field', p: { attractor: 40, sparks: true } }, { kind: 'fixture', p: { type: 'magnet' } }] }],
    ['Galaxy Particle Chamber', 'l', 'combo', { parts: [{ kind: 'theme', p: { look: 'space' } }, { kind: 'weather', p: { particles: 'galaxy', vortex: 6 } }, { kind: 'field', p: { gravity: [0, -1.2, 0] } }] }],
  ],
  secret: [
    ['Mystery Transformation Machine', 's', 'field', { mystery: true }],
    ['Golden Confetti Storm', 's', 'combo', { parts: [{ kind: 'weather', p: { particles: 'gold', coinRain: true } }] }],
    ['Giant Disco Machine', 's', 'combo', { parts: [{ kind: 'theme', p: { look: 'disco' } }, { kind: 'field', p: { dance: true } }] }],
    ['Robot Dance Party', 's', 'combo', { parts: [{ kind: 'creature', p: { type: 'clone', count: 3, dance: true } }, { kind: 'field', p: { dance: true } }, { kind: 'theme', p: { look: 'disco' } }] }],
    ['Upside-Down Laboratory', 's', 'combo', { parts: [{ kind: 'theme', p: { flip: true } }, { kind: 'field', p: { gravity: [0, 9.8, 0] } }] }],
    ['Pixel Transformation Chamber', 's', 'theme', { pixel: true }],
    ['Miniature Moon Environment', 's', 'combo', { parts: [{ kind: 'theme', p: { look: 'moon' } }, { kind: 'field', p: { gravity: [0, -1.6, 0] } }] }],
    ['Giant Toy Factory', 's', 'combo', { parts: [{ kind: 'fixture', p: { type: 'conveyor', speed: 5 } }, { kind: 'launcher', p: { proj: { shape: 'box', size: 0.4, mass: 0.2, rest: 0.6, model: 'toy', colors: ['#ff4f4f', '#3ec7ff', '#ffe02e', '#5fd38d'], life: 12 }, rate: 0.5, speed: 3, drop: true } }, { kind: 'theme', p: { look: 'factory' } }] }],
    ['Reality Distortion Effect', 's', 'theme', { distort: true }],
    ['Ultimate Wreck Lab Machine', 's', 'combo', { coinMult: 2, parts: [{ kind: 'fixture', p: { type: 'bumper', power: 14 } }, { kind: 'fixture', p: { type: 'trampoline', power: 16 } }, { kind: 'weather', p: { particles: 'gold' } }, { kind: 'field', p: { gravityFlip: 4 } }, { kind: 'theme', p: { look: 'disco' } }] }],
  ],
};

const LEVEL_BASE = { common: [1, 0], uncommon: [3, 1], rare: [8, 2], epic: [22, 5], legendary: [70, 14], secret: [180, 32] };
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const ITEMS = [];
for (const cat of CATEGORIES) {
  const list = RAW[cat.id], counts = {};
  list.forEach(([name, r]) => { counts[r] = (counts[r] || 0) + 1; });
  const seen = {};
  list.forEach(([name, r, kind, p], i) => {
    const rarity = R[r], k = seen[r] = (seen[r] || 0) + 1, [lo, hi] = RARITIES[rarity].price;
    const t = counts[r] > 1 ? (k - 1) / (counts[r] - 1) : 0.5;
    const price = Math.round((lo + (hi - lo) * Math.pow(t, 1.3)) / 50) * 50;
    const [lb, ls] = LEVEL_BASE[rarity];
    ITEMS.push({ id: slug(name), name, cat: cat.id, rarity, price, level: lb + ls * (k - 1), kind, p, index: ITEMS.length + 1 });
  });
}
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
// The first gadget is affordable with the starting coins.
export const STARTING_COINS = 150;
