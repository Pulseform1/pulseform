// The labs you can unlock. Each has colours, lighting, decorations (world.js builds them),
// an ambient sound, and one interactive feature that pays a little bonus.
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const LABS = [
  ['Abandoned Laboratory', 0, 1, { wall: '#4a5a5f', wall2: '#3a474b', floor: '#6b6a62', floor2: '#5a594f', accent: '#ffb02e', light: '#ffe8c4', amb: 0.45, fog: '#2a3438', decor: 'abandoned', ambient: 'hum', feature: 'hoop' }],
  ['Underground Bunker', 1500, 4, { wall: '#5a5446', wall2: '#46412f', floor: '#4a4a44', floor2: '#3a3a34', accent: '#ff3d3d', light: '#ffd9a8', amb: 0.35, fog: '#1e1c16', decor: 'bunker', ambient: 'drip', feature: 'bell' }],
  ['Toy Factory', 3000, 8, { wall: '#ffd1e6', wall2: '#ffb3d6', floor: '#ffe9a8', floor2: '#ffd86b', accent: '#3ec7ff', light: '#fff4e0', amb: 0.65, fog: '#ffe9f3', decor: 'toys', ambient: 'music', feature: 'bumperwall' }],
  ['Space Station', 6000, 14, { wall: '#cfd8dc', wall2: '#b0bec5', floor: '#90a4ae', floor2: '#78909c', accent: '#00e5ff', light: '#e0f7ff', amb: 0.55, fog: '#0a0e1a', decor: 'space', ambient: 'beeps', feature: 'lowg', window: 'stars' }],
  ['Frozen Research Facility', 9000, 20, { wall: '#d4ecf7', wall2: '#b8dcef', floor: '#e8f7ff', floor2: '#cfeaf7', accent: '#2979ff', light: '#dff4ff', amb: 0.7, fog: '#dff4ff', decor: 'frozen', ambient: 'wind', feature: 'slide', fric: 0.15 }],
  ['Underwater Laboratory', 13000, 27, { wall: '#14506b', wall2: '#0e3d52', floor: '#c8b88a', floor2: '#b0a070', accent: '#ffe02e', light: '#8ae0ff', amb: 0.5, fog: '#0d4a66', decor: 'underwater', ambient: 'bubbles', feature: 'bubblevent', window: 'ocean' }],
  ['Medieval Workshop', 18000, 35, { wall: '#7a6a58', wall2: '#5e5040', floor: '#8a6a44', floor2: '#6b5030', accent: '#d4af37', light: '#ffc88a', amb: 0.45, fog: '#2a2018', decor: 'medieval', ambient: 'fire', feature: 'anvil' }],
  ['Cartoon Kitchen', 24000, 44, { wall: '#fff3c4', wall2: '#ffe08a', floor: '#ffffff', floor2: '#e53935', accent: '#e53935', light: '#fffaf0', amb: 0.7, fog: '#fff7dc', decor: 'kitchen', ambient: 'sizzle', feature: 'toaster', checker: true }],
  ['Basketball Arena', 32000, 55, { wall: '#1e3a8a', wall2: '#172e6e', floor: '#e0a35a', floor2: '#c98a40', accent: '#ff7a1a', light: '#fffaf0', amb: 0.6, fog: '#101a3a', decor: 'arena', ambient: 'crowd', feature: 'hoop' }],
  ['Industrial Warehouse', 42000, 68, { wall: '#6a6f75', wall2: '#55595e', floor: '#7d8288', floor2: '#5f6368', accent: '#ffd23f', light: '#f0f4ff', amb: 0.5, fog: '#2a2d30', decor: 'warehouse', ambient: 'machines', feature: 'conveyorfloor' }],
  ['Neon Arcade', 55000, 85, { wall: '#1a1030', wall2: '#120a22', floor: '#20143a', floor2: '#2a1a4a', accent: '#ff4ad0', light: '#c8a0ff', amb: 0.35, fog: '#0a0418', decor: 'arcade', ambient: 'arcade', feature: 'bumperwall', neon: true }],
  ['Moon Base', 72000, 105, { wall: '#b8bcc6', wall2: '#9a9da8', floor: '#9a9da8', floor2: '#7d808b', accent: '#ff3d3d', light: '#e8ecff', amb: 0.5, fog: '#05060c', decor: 'moon', ambient: 'beeps', feature: 'lowg', window: 'earth', gravity: 0.35 }],
  ['Secret Underground Research Center', 95000, 130, { wall: '#1f2a2a', wall2: '#141e1e', floor: '#263232', floor2: '#1a2626', accent: '#7cff6b', light: '#b0ffd0', amb: 0.35, fog: '#050a0a', decor: 'secret', ambient: 'hum', feature: 'teleporter', neon: true }],
  ['Futuristic Testing Facility', 130000, 170, { wall: '#f4f6f8', wall2: '#e0e6ea', floor: '#eceff1', floor2: '#cfd8dc', accent: '#ff4f8b', light: '#ffffff', amb: 0.8, fog: '#f4f6f8', decor: 'future', ambient: 'hum', feature: 'bounceplate', neon: true }],
].map(([name, price, level, d], i) => ({ id: slug(name), name, price, level, ...d, order: i }));
export const LAB = Object.fromEntries(LABS.map(l => [l.id, l]));
