/* ---------- world data: rarity tiers, dragon clans and the card table ---------- */

const RAR = [
  { id: 'C', name: 'Common', col: '#c3cad6', deep: '#4a5260', base: 2 },
  { id: 'U', name: 'Uncommon', col: '#5fe29a', deep: '#14583a', base: 6 },
  { id: 'R', name: 'Rare', col: '#55b6ff', deep: '#123f7a', base: 26 },
  { id: 'E', name: 'Epic', col: '#c27cff', deep: '#43207a', base: 100 },
  { id: 'L', name: 'Legendary', col: '#ffc53d', deep: '#7a4a08', base: 520 },
  { id: 'M', name: 'Mythic', col: '#ff6fd8', deep: '#5a1050', base: 3400 },
  { id: 'X', name: 'Cataclysm', col: '#ff9a2e', deep: '#2a0606', base: 250000 },
  { id: 'P', name: 'Primeval', col: '#5ef2e6', deep: '#06363a', base: 50000 },
  { id: 'I', name: 'Insane', col: '#9dff3a', deep: '#1e4a06', base: 8000 },
  { id: 'O', name: 'Colossal', col: '#ff3a6e', deep: '#4a0618', base: 15000 },
  { id: 'A', name: 'Ascendant', col: '#e8e0ff', deep: '#2a2050', base: 28000 }
];
const RIDX = { C: 0, U: 1, R: 2, E: 3, L: 4, M: 5, X: 6, P: 7, I: 8, O: 9, A: 10 };
const TOP = 6;
/* Primeval sits between Mythic and the Cataclysm card. It is stored as rarity 7 (after the Cataclysm's 6) so saved
   pull counts keep their meaning; RANK gives the true order for sorting. */
const PRIME = 7, PRIME_COL = '#5ef2e6';
/* three tiers above Mythic and below Primeval, stored as 8, 9 and 10 for the same reason: Insane, Colossal, Ascendant */
const INSANE = 8, COLOSSAL = 9, ASCEND = 10, HI_TIERS = [8, 9, 10];
const RANK = [0, 1, 2, 3, 4, 5, 10, 9, 6, 7, 8];
function isHi(r) { return r >= 8 && r <= 10; }
function rRank(r) { return RANK[r] == null ? r : RANK[r]; }
const TOP_COL = '#ff9a2e';

/* Each clan: its world (backdrop painter), pack particles, breath element and palette.
   pal: body colours its dragons are painted in; belly, eye and glow colours are shared by the clan. */
const CATS = [
  { id: 'ember', name: 'Emberforge', el: 'Fire', bg: 'volcano', fx: 'embers', breath: 'fire', col: '#ff7a2a', dark: '#1e0804', pal: ['#c8361a', '#8a1e12', '#e05a22', '#4a1a1a', '#b84a1a', '#d8722a'], belly: '#ffcf7a', eye: '#ffe14a', glow: '#ff8a2a', acc: '#2a1410' },
  { id: 'frost', name: 'Frostspire', el: 'Ice', bg: 'glacier', fx: 'snow', breath: 'frost', col: '#8ae0ff', dark: '#061a2e', pal: ['#8ac8f0', '#d8eefa', '#4a8ad0', '#2a5a9a', '#a8d8f4', '#6aa8e0'], belly: '#f2fbff', eye: '#7af6ff', glow: '#9af0ff', acc: '#e8f8ff' },
  { id: 'storm', name: 'Stormcrest', el: 'Lightning', bg: 'storm', fx: 'sparks', breath: 'lightning', col: '#8aa8ff', dark: '#0a0c26', pal: ['#3a4a8a', '#5a6ab8', '#2a2e52', '#7a8ad8', '#4a3a8a', '#3a5aa8'], belly: '#c8d4ff', eye: '#e8f4ff', glow: '#9ad4ff', acc: '#f2f6ff' },
  { id: 'thorn', name: 'Thornwood', el: 'Nature', bg: 'forest', fx: 'leaves', breath: 'spore', col: '#6ad85a', dark: '#081a08', pal: ['#3a7a3a', '#5a8a2a', '#2a5a3a', '#7a9a4a', '#4a6a2a', '#6a5a2a'], belly: '#d8e89a', eye: '#d8ff5a', glow: '#9aff6a', acc: '#5a3a1a' },
  { id: 'tide', name: 'Tidecaller', el: 'Water', bg: 'ocean', fx: 'bubbles', breath: 'water', col: '#3ad0f0', dark: '#031420', pal: ['#1a7aa8', '#2aa8b8', '#1a4a7a', '#3ab8a8', '#2a5a9a', '#1a8a8a'], belly: '#c8f4ff', eye: '#7affea', glow: '#5ae8ff', acc: '#e8fff8' },
  { id: 'dusk', name: 'Duskveil', el: 'Shadow', bg: 'ruins', fx: 'wisps', breath: 'shadow', col: '#b07aff', dark: '#0a0618', pal: ['#2e1e44', '#40305e', '#1e1a30', '#4e2a54', '#2a2a4e', '#3a1e3e'], belly: '#8a7aaa', eye: '#e05aff', glow: '#b86aff', acc: '#1a1024' },
  { id: 'prism', name: 'Prismhold', el: 'Crystal', bg: 'crystal', fx: 'sparks', breath: 'prism', col: '#ff9ae8', dark: '#160620', pal: ['#c87ae8', '#6ad0e8', '#e88ac8', '#8a7ae8', '#a8e0f8', '#e8a8f0'], belly: '#fff0fa', eye: '#ffffff', glow: '#ff9af0', acc: '#f8f0ff' },
  { id: 'sky', name: 'Cloudspire', el: 'Wind', bg: 'skyland', fx: 'motes', breath: 'wind', col: '#b8ecff', dark: '#0a1a34', pal: ['#e8eef8', '#a8c8e8', '#f0e0d0', '#c0d4f0', '#8ab0d8', '#d8e8f8'], belly: '#ffffff', eye: '#3ab8ff', glow: '#d8f4ff', acc: '#f8e8c8' },
  { id: 'dune', name: 'Dunefang', el: 'Sand', bg: 'desert', fx: 'sand', breath: 'sand', col: '#ffbe5a', dark: '#201206', pal: ['#c8904a', '#a86a3a', '#d8a860', '#8a5a2a', '#b87a3a', '#d89a4a'], belly: '#fff0c8', eye: '#ffd84a', glow: '#ffc86a', acc: '#3a2414' },
  { id: 'bog', name: 'Bogmire', el: 'Poison', bg: 'swamp', fx: 'bubbles', breath: 'acid', col: '#a8e04a', dark: '#0c1606', pal: ['#4a6a2a', '#5a5a2a', '#3a5a3a', '#6a7a3a', '#4a4a32', '#5a6a42'], belly: '#c8d08a', eye: '#e8ff3a', glow: '#b8ff3a', acc: '#2a2a14' },
  { id: 'moon', name: 'Moonwhisper', el: 'Moonlight', bg: 'moonlit', fx: 'stars', breath: 'moon', col: '#c8d4ff', dark: '#080c22', pal: ['#c8ccdc', '#8a94b8', '#e4e8f4', '#5a6a9a', '#a8b0d8', '#7a7aa8'], belly: '#f4f6ff', eye: '#bfe8ff', glow: '#dde6ff', acc: '#f8faff' },
  { id: 'dawn', name: 'Dawnblaze', el: 'Sun', bg: 'sunrise', fx: 'sparks', breath: 'solar', col: '#ffd84a', dark: '#241406', pal: ['#f2b62a', '#e88a2a', '#f4cc5a', '#c86a1a', '#f8d880', '#e89a3a'], belly: '#fff8d8', eye: '#ffffff', glow: '#fff0a0', acc: '#fff4d0' },
  { id: 'hoard', name: 'Goldhoard', el: 'Treasure', bg: 'hoard', fx: 'sparks', breath: 'goldfire', col: '#f2c046', dark: '#1e1404', pal: ['#d8a02a', '#a87818', '#e8c050', '#8a5a10', '#c8902a', '#b8a040'], belly: '#fff0b0', eye: '#3affd0', glow: '#ffd86a', acc: '#fff6d0' },
  { id: 'grave', name: 'Gravewing', el: 'Spirit', bg: 'bones', fx: 'wisps', breath: 'ghost', col: '#9affc8', dark: '#060e0c', pal: ['#d8d4c0', '#a8a898', '#7a7a6a', '#c8c0a8', '#5a5a52', '#b0b8a8'], belly: '#ece6d0', eye: '#5affb0', glow: '#7affc8', acc: '#f0ead8' },
  { id: 'vine', name: 'Vinecoil', el: 'Jungle', bg: 'jungle', fx: 'leaves', breath: 'venom', col: '#3ae0a0', dark: '#041a10', pal: ['#1a8a5a', '#2aa86a', '#3a7a2a', '#1a6a6a', '#5aa82a', '#2a8a3a'], belly: '#e8f8a0', eye: '#ffb02a', glow: '#7aff9a', acc: '#3a2a14' },
  { id: 'iron', name: 'Ironclad', el: 'Metal', bg: 'forge', fx: 'sparks', breath: 'spark', col: '#c0ccd8', dark: '#0e1218', pal: ['#6a727e', '#8a929e', '#4a525e', '#7a6a5e', '#5a6270', '#9aa2ae'], belly: '#d8d0c0', eye: '#ffb84a', glow: '#ffb84a', acc: '#2a2a30' },
  { id: 'quake', name: 'Stonequake', el: 'Earth', bg: 'canyon', fx: 'sand', breath: 'rock', col: '#d4a472', dark: '#1e1208', pal: ['#8a6a4a', '#6a5a4a', '#a07a52', '#5a4a3a', '#7a6a5a', '#9a8a6a'], belly: '#e8d8b8', eye: '#ffcc5a', glow: '#ffb86a', acc: '#3a2a1a' },
  { id: 'mist', name: 'Mistmarsh', el: 'Fog', bg: 'fogmarsh', fx: 'motes', breath: 'mist', col: '#b8d8d0', dark: '#0c1414', pal: ['#8aa8a0', '#a8bcb8', '#6a8a88', '#c0ccc8', '#7a9898', '#9ab0aa'], belly: '#eef4f0', eye: '#d8fff0', glow: '#d0f0e8', acc: '#e8f0ec' },
  { id: 'star', name: 'Starfall', el: 'Cosmic', bg: 'cosmos', fx: 'stars', breath: 'star', col: '#b8a0ff', dark: '#06041a', pal: ['#2a2050', '#3a2a6a', '#1a1a3a', '#4a3a7a', '#2a3060', '#5a4a8a'], belly: '#c8c0f0', eye: '#fff6c0', glow: '#c8b0ff', acc: '#e8e0ff' },
  { id: 'abyss', name: 'Abyssglow', el: 'Deep sea', bg: 'abyss', fx: 'bubbles', breath: 'bio', col: '#4af0d0', dark: '#020e12', pal: ['#0e2a3a', '#1a3a4a', '#0a2030', '#16404a', '#203a50', '#0a3038'], belly: '#6ac8c0', eye: '#5affe0', glow: '#4af0d0', acc: '#0a1a20' },
  { id: 'ash', name: 'Ashenveil', el: 'Smoke', bg: 'ashland', fx: 'motes', breath: 'smoke', col: '#b4aca8', dark: '#100e0e', pal: ['#5a5250', '#4a4444', '#6a6260', '#3a3434', '#7a706c', '#585050'], belly: '#c8bcb4', eye: '#ff8a3a', glow: '#ffa060', acc: '#1a1616' },
  { id: 'reef', name: 'Reefspine', el: 'Coral', bg: 'reef', fx: 'bubbles', breath: 'bubble', col: '#ffa88a', dark: '#061a24', pal: ['#e86a5a', '#f08a6a', '#d85a7a', '#f0a070', '#c86a8a', '#e88a5a'], belly: '#fff0d8', eye: '#3af0ff', glow: '#ffb8a0', acc: '#fff4e8' },
  { id: 'aurora', name: 'Auroral', el: 'Aurora', bg: 'aurora', fx: 'stars', breath: 'aurora', col: '#8affc8', dark: '#04101c', pal: ['#2a6a6a', '#3a5a8a', '#4a8a7a', '#5a4a8a', '#2a7a5a', '#3a6a9a'], belly: '#d8fff0', eye: '#c8ffe8', glow: '#8affd0', acc: '#e8fff4' },
  { id: 'brass', name: 'Cogwright', el: 'Clockwork', bg: 'clockwork', fx: 'sparks', breath: 'steam', col: '#e0b060', dark: '#1a1006', pal: ['#a8783a', '#8a6a3a', '#c09048', '#6a5030', '#b88a4a', '#9a7a4a'], belly: '#f0e0b8', eye: '#7af0ff', glow: '#ffd88a', acc: '#3a2a14' },
  { id: 'crimson', name: 'Crimsonmoon', el: 'Blood moon', bg: 'redmoon', fx: 'embers', breath: 'crimson', col: '#e0607a', dark: '#14040a', pal: ['#6a1a2a', '#8a2a3a', '#4a1020', '#7a2a4a', '#5a1a1a', '#9a3a3a'], belly: '#e8b8b0', eye: '#ffe07a', glow: '#ff7a8a', acc: '#1a0608' },
  { id: 'bloom', name: 'Bloomhallow', el: 'Blossom', bg: 'meadow', fx: 'leaves', breath: 'petal', col: '#ffa8d0', dark: '#1a0a14', pal: ['#d87aa0', '#e8a0b8', '#b85a8a', '#f0c0d0', '#a8c86a', '#c86a8a'], belly: '#fff4f8', eye: '#ffe86a', glow: '#ffc0e0', acc: '#5a8a3a' },
  { id: 'obsid', name: 'Obsidfang', el: 'Obsidian', bg: 'obsidian', fx: 'sparks', breath: 'shard', col: '#a890ff', dark: '#06040c', pal: ['#1a1622', '#2a2434', '#14101a', '#3a2e48', '#221a2e', '#2e2a3a'], belly: '#5a4a6a', eye: '#ff5ad8', glow: '#b08aff', acc: '#e8d8ff' },
  { id: 'hive', name: 'Amberhive', el: 'Amber', bg: 'hive', fx: 'sparks', breath: 'honey', col: '#ffb02a', dark: '#1e1004', pal: ['#d8901a', '#b8701a', '#e8a83a', '#6a4010', '#c88a2a', '#3a2a14'], belly: '#ffe8a0', eye: '#2a1a08', glow: '#ffc84a', acc: '#2a1a08' },
  { id: 'spore', name: 'Sporecap', el: 'Fungal', bg: 'fungal', fx: 'motes', breath: 'mycel', col: '#d08aff', dark: '#0e0618', pal: ['#8a5a9a', '#6a4a7a', '#a87ab8', '#5a6a8a', '#9a6a5a', '#7a5a8a'], belly: '#e8d8c8', eye: '#5affd8', glow: '#c0a0ff', acc: '#e8e0d0' },
  { id: 'rune', name: 'Runeweave', el: 'Arcane', bg: 'arcane', fx: 'stars', breath: 'arcane', col: '#6ac8ff', dark: '#040a1e', pal: ['#2a3a7a', '#3a2a6a', '#1a4a6a', '#4a3a8a', '#2a5a8a', '#3a3a5a'], belly: '#b8c8f0', eye: '#7affff', glow: '#6ae0ff', acc: '#f0d890' },
  { id: 'echo', name: 'Echohowl', el: 'Sound', bg: 'echo', fx: 'motes', breath: 'sonic', col: '#a8f0e0', dark: '#081416', pal: ['#5a8a8a', '#4a7a9a', '#7aa8a0', '#3a6a7a', '#8aa8b8', '#5a7a6a'], belly: '#e0f4f0', eye: '#fff0a0', glow: '#b0fff0', acc: '#e8fff8' },
  { id: 'rift', name: 'Riftborn', el: 'Void', bg: 'rift', fx: 'wisps', breath: 'void', col: '#e07aff', dark: '#040208', pal: ['#1a0a2a', '#2a0a3a', '#0e0618', '#3a1a4a', '#200a30', '#2a1a3a'], belly: '#6a4a8a', eye: '#7affff', glow: '#e07aff', acc: '#f0d0ff' },
  { id: 'salt', name: 'Saltcrest', el: 'Salt', bg: 'saltflat', fx: 'snow', breath: 'brine', col: '#f0f4f8', dark: '#141a20', pal: ['#e0dcd4', '#c8c4bc', '#f0ece4', '#a8a8a8', '#d8d0c8', '#b8bcc0'], belly: '#ffffff', eye: '#3ac8ff', glow: '#e8f8ff', acc: '#8aa0b0' },
  { id: 'ink', name: 'Inkscale', el: 'Ink', bg: 'inkwash', fx: 'wisps', breath: 'ink', col: '#d8d0c0', dark: '#0a0a0c', pal: ['#2a2a30', '#3a3a40', '#1a1a20', '#4a4a50', '#2a2a2a', '#5a5a5a'], belly: '#e8e0d0', eye: '#e03a3a', glow: '#f0e8d8', acc: '#c83a3a' },
  { id: 'peak', name: 'Peakhorn', el: 'Mountain', bg: 'alpine', fx: 'snow', breath: 'gale', col: '#a8d0b8', dark: '#081410', pal: ['#6a7a6a', '#8a9a8a', '#5a6a7a', '#a8a090', '#4a5a4a', '#7a8a9a'], belly: '#eef0e8', eye: '#ffd05a', glow: '#d8f0e8', acc: '#f0f0e8' },
  { id: 'savanna', name: 'Sunmane', el: 'Savanna', bg: 'savanna', fx: 'sand', breath: 'heat', col: '#ffc070', dark: '#1e1006', pal: ['#c8a050', '#a87a3a', '#d8b870', '#8a6a3a', '#b89050', '#c87a3a'], belly: '#fff0d0', eye: '#ff9a2a', glow: '#ffc880', acc: '#3a2a14' },
  { id: 'lantern', name: 'Lanternwing', el: 'Lantern', bg: 'lantern', fx: 'embers', breath: 'lantern', col: '#ff9a4a', dark: '#0e0610', pal: ['#8a2a1a', '#a83a2a', '#6a1a2a', '#c85a2a', '#5a2a3a', '#9a4a2a'], belly: '#ffd8a0', eye: '#fff0a0', glow: '#ffb050', acc: '#ffe090' },
  { id: 'bamboo', name: 'Bambooshade', el: 'Bamboo', bg: 'bamboo', fx: 'leaves', breath: 'leafstorm', col: '#8ae06a', dark: '#061006', pal: ['#5a8a3a', '#7a9a4a', '#3a6a3a', '#9ab05a', '#4a7a4a', '#6a8a5a'], belly: '#f0f4d0', eye: '#ffd83a', glow: '#b8f08a', acc: '#2a3a1a' },
  { id: 'halo', name: 'Haloveil', el: 'Radiance', bg: 'sanctum', fx: 'motes', breath: 'holy', col: '#fff0c0', dark: '#16120a', pal: ['#f0e8d8', '#e8d8b0', '#f8f0e8', '#d8c8a0', '#f0e0c0', '#e0d0c0'], belly: '#ffffff', eye: '#ffd86a', glow: '#fff4c8', acc: '#f2c046' },
  { id: 'lode', name: 'Lodestone', el: 'Magnetism', bg: 'magnetic', fx: 'sparks', breath: 'magnet', col: '#ff7a6a', dark: '#100808', pal: ['#5a3a3a', '#3a3a4a', '#6a4a40', '#4a2a2a', '#5a5060', '#7a4a3a'], belly: '#d8c8c0', eye: '#6ad0ff', glow: '#ff8a7a', acc: '#a8b8c8' }
];
/* clans are grouped into regions for the clan picker */
const REGIONS = [
  ['Fire and Forge', 'ember iron ash crimson obsid lantern'], ['Ice and Peaks', 'frost mist peak salt moon'], ['Sky and Storm', 'storm sky aurora echo star'],
  ['Sea and Deep', 'tide abyss reef bog'], ['Wild and Green', 'thorn vine bloom bamboo spore hive savanna'], ['Earth and Treasure', 'dune quake hoard brass lode'],
  ['Light and Shadow', 'dawn dusk grave prism halo rift rune ink']
].map(([name, ids]) => ({ name, ids: ids.split(' ') }));
const CAT = {}; CATS.forEach((c, i) => { c.i = i; CAT[c.id] = c; });
/* the one Cataclysm card stands outside the clans: it has no album, no market category and no pack theme */
CAT.primeval = { id: 'primeval', name: 'Primeval', el: 'Ancient wonders', bg: 'primeval', fx: 'stars', breath: 'prism', col: PRIME_COL, dark: '#021416', pal: ['#2a6a6a'], belly: '#d8fff8', eye: '#ffffff', glow: PRIME_COL, acc: '#f2e6b0', i: 98 };
CAT.apex = { id: 'apex', name: 'Above all clans', el: 'Storm, fire and light', bg: 'apocalypse', fx: 'embers', breath: 'fire', col: TOP_COL, dark: '#140404', pal: ['#1a1220'], belly: '#3a2a3a', eye: '#ffffff', glow: '#ff9a2e', acc: '#2a1a24', i: 99 };

/* One row per card: name | rarity | body plan | optional overrides (key=value;...). Everything else (colours, horns,
   wings, pose, breath, value) is derived from the clan and the card's seed, so the table scales without per-card code. */
const CARD_ROWS = {
ember: `Cinder Whelp|C|whelp
Ashpaw|C|drake
Smolder Wyvern|C|wyvern
Coalback|C|drake
Sparknip|C|whelp
Flicker Drake|C|classic
Magmasnout|U|drake
Blazetail|U|classic
Scorchwing|U|wyvern
Kilnhorn|U|behemoth
Pyreclaw|R|classic
Lavaback|R|behemoth
Furnace Wyvern|R|wyvern
Calderax|E|classic
Molten Tyrant|E|behemoth
Pyrrhax Twinmaw|L|classic
Scoriath|L|behemoth
Infernyx|M|classic`,
frost: `Frostnip|C|whelp
Rime Drake|C|drake
Icicle Wyvern|C|wyvern
Snowpup|C|whelp
Flurryback|C|classic
Sleetscale|C|drake
Glacierhorn|U|behemoth
Hailwing|U|wyvern
Shiverfang|U|classic
Frostmane|U|serpent
Blizzard Wyrm|R|serpent
Permafang|R|classic
Crystalfrost Drake|R|drake
Avalanchor|E|behemoth
Iceheart|E|classic
Glacivane|L|classic
Rimecleft|L|wyvern
Zeronyx|M|classic`,
storm: `Static Whelp|C|whelp
Drizzle Drake|C|drake
Gustwing|C|wyvern
Zapnip|C|whelp
Thunderpup|C|drake
Cloudscale|C|classic
Voltspine|U|classic
Squallhorn|U|drake
Raincaller|U|serpent
Boltwing|U|wyvern
Thunderclap Wyvern|R|wyvern
Stormback|R|classic
Tempest Serpent|R|serpent
Cyclonar|E|classic
Voltaris|E|wyvern
Fulminar|L|classic
Thundrax|L|behemoth
Voltaryx|M|wyvern`,
thorn: `Mossling|C|whelp
Twig Drake|C|drake
Fernwing|C|wyvern
Leafnip|C|whelp
Barkhide|C|drake
Acorn Wyvern|C|wyvern
Thornback|U|behemoth
Briarhorn|U|classic
Oakscale|U|drake
Vinewing|U|wyvern
Bramble Wyrm|R|wyrm
Elderbark|R|behemoth
Thornspire|R|classic
Grovewarden|E|classic
Rootcrusher|E|behemoth
Sylvarok|L|behemoth
Thicketmaw|L|classic
Brambulor|M|behemoth`,
tide: `Splash Whelp|C|whelp
Kelpfin|C|seaserpent
Brine Drake|C|drake
Ripplewing|C|wyvern
Shellback|C|drake
Coralnip|C|whelp
Wavecrest|U|seaserpent
Tidefang|U|classic
Pearlscale|U|serpent
Surfwing|U|wyvern
Riptide Serpent|R|seaserpent
Deepwater Drake|R|drake
Maelstrom Wyvern|R|wyvern
Abyssor|E|seaserpent
Coralcrown|E|classic
Tidemaw|L|seaserpent
Hydralis|L|classic
Thalassor|M|seaserpent`,
dusk: `Shade Whelp|C|whelp
Murkwing|C|wyvern
Gloomclaw|C|drake
Dusk Drake|C|classic
Nightpup|C|whelp
Umbra Nip|C|drake
Shadowfang|U|classic
Veilwing|U|wyvern
Hollowhorn|U|drake
Eclipse Serpent|U|serpent
Nightshroud|R|classic
Phantom Wyvern|R|wyvern
Darkspine|R|behemoth
Umbravex|E|classic
Voidtalon|E|wyvern
Noctarion|L|classic
Gloomtwin|L|wyvern
Nyxarath|M|classic`,
prism: `Shard Whelp|C|whelp
Glitterscale|C|drake
Quartz Wyvern|C|wyvern
Gemnip|C|whelp
Prismpup|C|drake
Facet Drake|C|classic
Amethorn|U|classic
Opalwing|U|wyvern
Glimmerfang|U|drake
Geode Behemoth|U|behemoth
Diamondback|R|behemoth
Spectral Serpent|R|serpent
Prismwing|R|classic
Prismatrix|E|classic
Crystalon|E|wyvern
Refractor|L|classic
Lumos Twinfacet|L|behemoth
Kaleidrax|M|classic`,
sky: `Puffwing|C|whelp
Breezy Drake|C|classic
Feathernip|C|whelp
Skyling|C|wyvern
Cirrus Wyvern|C|wyvern
Zephyr Pup|C|drake
Galewing|U|wyvern
Cloudmane|U|serpent
Windrider|U|classic
Skyhorn|U|drake
Stratos Wyvern|R|wyvern
Jetstream Serpent|R|serpent
Heightscale|R|classic
Aerovane|E|classic
Thunderhead|E|wyvern
Zephyrion|L|classic
Cumulord|L|wyvern
Stratozar|M|classic`,
dune: `Dune Whelp|C|whelp
Sandnip|C|drake
Mesa Drake|C|drake
Cactusback|C|classic
Dustpup|C|whelp
Scarab Wyvern|C|wyvern
Mirage Fang|U|classic
Sirocco Wing|U|wyvern
Duneskipper|U|serpent
Sunbask Drake|U|drake
Sandstorm Wyrm|R|wyrm
Oasis Serpent|R|serpent
Scorchmesa|R|behemoth
Dunereaver|E|classic
Sahrath|E|wyvern
Karuun|L|behemoth
Mirageon|L|classic
Desolarix|M|classic`,
bog: `Bog Whelp|C|whelp
Mudnip|C|drake
Toadwing|C|wyvern
Reedscale|C|drake
Slimepup|C|whelp
Murk Drake|C|classic
Bogfang|U|drake
Mirewing|U|wyvern
Peatback|U|behemoth
Fen Serpent|U|serpent
Marsh Wyrm|R|wyrm
Toxic Wyvern|R|wyvern
Sludgeback|R|behemoth
Rotgullet|E|behemoth
Venomire|E|classic
Quagmyre|L|classic
Swampmaw|L|behemoth
Miasmor|M|behemoth`,
moon: `Moonbeam Whelp|C|whelp
Starnip|C|whelp
Lunar Drake|C|drake
Silverwing|C|wyvern
Crater Drake|C|drake
Twinkle Wyvern|C|wyvern
Crescentclaw|U|classic
Nightglow|U|serpent
Lunarfang|U|drake
Eclipsewing|U|wyvern
Moonshadow|R|classic
Starfall Serpent|R|serpent
Silvermane|R|wyvern
Selunar|E|classic
Cosmoveil|E|serpent
Lunaris|L|classic
Orbis Twinmoon|L|wyvern
Astrelune|M|classic`,
dawn: `Sunny Whelp|C|whelp
Glow Drake|C|drake
Dawnnip|C|whelp
Rayling|C|wyvern
Brightwing|C|classic
Goldpup|C|drake
Sunflare|U|classic
Solwing|U|wyvern
Radiant Horn|U|drake
Morning Serpent|U|serpent
Solar Wyvern|R|wyvern
Sunspire|R|classic
Corona Serpent|R|serpent
Helioth|E|classic
Daybreaker|E|behemoth
Solmaris|L|classic
Aurex Twinsol|L|wyvern
Aurorath|M|classic`,
hoard: `Coinnip|C|whelp
Trinket Drake|C|drake
Gilded Pup|C|whelp
Bauble Wyvern|C|wyvern
Nuggetclaw|C|drake
Glintscale|C|classic
Hoardkeeper|U|wyrm
Goldhorn|U|classic
Jewelwing|U|wyvern
Treasurefang|U|drake
Bullion Behemoth|R|behemoth
Crownwing|R|classic
Gemhoard Wyrm|R|wyrm
Aurumax|E|wyrm
Vaultwarden|E|behemoth
Aurovex|L|classic
Fortunex|L|wyrm
Opulor|M|wyrm`,
grave: `Bone Whelp|C|whelp
Skullnip|C|whelp
Rattle Drake|C|drake
Cryptwing|C|wyvern
Gravepup|C|drake
Ghostscale|C|classic
Ribcage Wyvern|U|wyvern
Wraithwing|U|classic
Tombfang|U|drake
Cairnhorn|U|behemoth
Spectral Wyrm|R|serpent
Boneshard|R|wyvern
Barrowking|R|classic
Necrovane|E|classic
Ossuar|E|behemoth
Mortiscar|L|classic
Revenax|L|wyvern
Necrovex|M|classic`,
vine: `Vine Whelp|C|whelp
Leafy Drake|C|drake
Canopy Nip|C|whelp
Mangowing|C|wyvern
Junglepup|C|drake
Frondtail|C|classic
Jadefang|U|classic
Orchidwing|U|wyvern
Monsoon Drake|U|drake
Liana Serpent|U|serpent
Canopy Serpent|R|serpent
Rainforest Wyvern|R|wyvern
Jadeback|R|behemoth
Junglor|E|classic
Viperoth|E|serpent
Tamarok|L|behemoth
Vinewraith|L|serpent
Verdigrax|M|serpent`
};

/* ---------- the roster: every clan has 44 dragons (15 Common, 11 Uncommon, 8 Rare, 5 Epic, 3 Legendary, 2 Mythic) ----------
   The first clans keep their hand-written rows and every earlier card keeps its id, value and look: cards that were
   generated in earlier versions keep the seed of their old generated name, so only their names are new. */
const CLAN_SIZE = { r: [15, 11, 8, 5, 3, 2] };
const LEGACY_SIZE = [11, 8, 5, 3, 2, 2], LEGACY_CLANS = 25;
const NAME_BANK = {
  ember: 'Cinder Ash Magma Scorch Kiln Blaze Pyre Slag Furnace Lava Brand Char', frost: 'Frost Rime Glacier Sleet Hail Icicle Snow Winter Chill Floe Berg Shiver',
  storm: 'Thunder Volt Squall Gale Spark Bolt Static Tempest Rain Cloud Flash Surge', thorn: 'Moss Bramble Oak Briar Fern Root Bark Thistle Ivy Grove Sap Acorn',
  tide: 'Wave Brine Kelp Surf Riptide Pearl Shoal Current Spray Tidal Gull Swell', dusk: 'Shade Murk Gloom Umbra Veil Night Dusk Hollow Shroud Raven Eclipse Void',
  prism: 'Shard Quartz Gem Facet Prism Opal Glimmer Crystal Geode Beryl Glint Spectra', sky: 'Cloud Breeze Zephyr Cirrus Gust Feather Sky Updraft Halo Drift Nimbus Lark',
  dune: 'Dune Sand Mesa Dust Mirage Sirocco Scarab Ochre Grit Oasis Sandstone Haboob', bog: 'Bog Mire Mud Fen Reed Peat Ooze Slime Marsh Toad Silt Sludge',
  moon: 'Moon Lunar Crescent Silver Starlit Crater Moonlit Pale Gibbous Selene Waning Nocturne', dawn: 'Sun Dawn Solar Ray Bright Gold Corona Morning Flare Radiant Amber Sunrise',
  hoard: 'Coin Gilt Jewel Treasure Bullion Crown Gem Trinket Nugget Vault Doubloon Hoard', grave: 'Bone Skull Crypt Grave Tomb Wraith Barrow Rattle Ghost Cairn Rib Marrow',
  vine: 'Vine Jade Leaf Canopy Orchid Liana Mango Frond Monsoon Jungle Fig Palm', iron: 'Iron Anvil Rivet Forge Steel Chain Hammer Smelt Plate Gauntlet Slab Tempered',
  quake: 'Stone Boulder Granite Rubble Quake Crag Basalt Flint Slate Rumble Tremor Ridge', mist: 'Mist Fog Haze Vapor Wisp Dew Pall Brume Hush Damp Murmur Gloam',
  star: 'Star Comet Nova Meteor Astral Nebula Pulsar Quasar Orbit Galaxy Cosmo Zenith', abyss: 'Abyss Deep Lantern Fathom Trench Lure Gulf Hadal Biolume Ink Glowfin Benthic',
  ash: 'Soot Smog Fume Ashen Pumice Clinker Tephra Lahar Plume Cinderveil Greyhide Smokestack', reef: 'Reef Polyp Anemone Urchin Lagoon Shell Conch Seastar Clam Sponge Atoll Brightfin',
  aurora: 'Aurora Rainbow Borealis Spectrum Shimmer Ribbon Lumen Iris Polar Curtain Hue Halcyon', brass: 'Brass Cog Gear Spring Piston Clock Valve Sprocket Tick Copper Bronze Pinion',
  crimson: 'Crimson Ruby Scarlet Garnet Rust Vermilion Cardinal Redmoon Carmine Maroon Cinnabar Rosehide'
};
const NAME_PARTS = 'claw fang horn wing scale tail maw back crest spine talon snout hide tooth jaw heart spur brow'.split(' ');
const NAME_END = 'ax ion oth yx ara orn ith ex is ador ryn ozar enth athor erax ulon'.split(' ');
const TYPE_WORD = { whelp: 'Whelp', drake: 'Drake', wyvern: 'Wyvern', classic: '', behemoth: 'Behemoth', serpent: 'Serpent', seaserpent: 'Serpent', wyrm: 'Wyrm' };
const PLAN_MIX = [['whelp', 'drake', 'wyvern', 'whelp', 'classic', 'drake', 'wyvern', 'whelp', 'classic', 'drake', 'serpent'], ['classic', 'wyvern', 'drake', 'serpent', 'behemoth', 'classic', 'wyvern', 'drake'], ['classic', 'behemoth', 'wyvern', 'serpent', 'classic'], ['classic', 'behemoth', 'wyvern'], ['classic', 'behemoth'], ['classic', 'wyvern']];
const PLAN_SWAP = { tide: { serpent: 'seaserpent', behemoth: 'seaserpent' }, reef: { serpent: 'seaserpent' }, abyss: { serpent: 'seaserpent', behemoth: 'seaserpent' }, hoard: { serpent: 'wyrm' }, vine: { behemoth: 'serpent' }, quake: { wyvern: 'behemoth' }, iron: { serpent: 'behemoth' }, sky: { behemoth: 'wyvern' } };
/* the generator of earlier versions, kept only to reproduce the seeds of the cards it made */
function legacyRows(cat, have, used) {
  const R = rng(hashStr(cat.id + 'roster')), bank = NAME_BANK[cat.id].split(' '), rows = [];
  for (let r = 0; r < 6; r++) {
    const need = LEGACY_SIZE[r] - (have[r] || 0);
    for (let k = 0; k < need; k++) {
      let plan = PLAN_MIX[r][(k + (have[r] || 0)) % PLAN_MIX[r].length];
      plan = (PLAN_SWAP[cat.id] || {})[plan] || plan;
      let name = '';
      for (let t = 0; t < 400 && (!name || used.has(name)); t++) {
        const pre = bank[Math.floor(R() * bank.length)];
        if (r >= 4) { let base = pre.length > 6 ? pre.slice(0, 5) : pre; const end = NAME_END[Math.floor(R() * NAME_END.length)]; if (/[aeiouy]$/i.test(base) && /^[aeiouy]/.test(end)) base = base.slice(0, -1); name = base + end; }
        else { const tw = TYPE_WORD[plan]; name = pre + NAME_PARTS[Math.floor(R() * NAME_PARTS.length)]; if (tw && R() < 0.6) name += ' ' + tw; }
      }
      used.add(name);
      rows.push([name, 'CURELM'[r], plan]);
    }
  }
  return rows;
}
/* names: Common to Rare dragons get a clan word joined to a body word; Epics get a title; Legendaries and Mythics get
   a proper name built from syllables that sound old and draconic */
const ROOTS = {
  ember: 'Cinder Ash Scorch Kiln Blaze Pyre Slag Char Ember Brand Smoke Flint', frost: 'Frost Rime Sleet Hail Snow Chill Floe Ice Glaze Shiver Hoar Drift',
  storm: 'Thunder Volt Squall Gale Spark Bolt Storm Rain Cloud Flash Surge Static', thorn: 'Moss Bramble Oak Briar Fern Root Bark Thistle Ivy Thorn Sap Burr',
  tide: 'Wave Brine Kelp Surf Tide Pearl Shoal Spray Salt Gull Swell Foam', dusk: 'Shade Murk Gloom Umbra Veil Night Dusk Hollow Shroud Raven Grim Wane',
  prism: 'Shard Quartz Gem Facet Prism Opal Glimmer Geode Beryl Glint Spar Lustre', sky: 'Cloud Breeze Zephyr Cirrus Gust Sky Halo Drift Nimbus Lark Wisp Air',
  dune: 'Dune Sand Mesa Dust Mirage Scarab Ochre Grit Oasis Sun Sirocco Ridge', bog: 'Bog Mire Mud Fen Reed Peat Ooze Marsh Toad Silt Murk Rot',
  moon: 'Moon Lune Crescent Silver Star Crater Pale Night Wane Gloam Hush Tide', dawn: 'Sun Dawn Ray Bright Gold Corona Morn Flare Glow Amber Blaze Day',
  hoard: 'Coin Gilt Jewel Crown Gem Nugget Vault Gold Ingot Ruby Pearl Plate', grave: 'Bone Skull Crypt Grave Tomb Wraith Barrow Ghost Cairn Rib Marrow Pall',
  vine: 'Vine Jade Leaf Canopy Orchid Liana Frond Jungle Fig Palm Moss Creeper', iron: 'Iron Anvil Rivet Forge Steel Chain Hammer Smelt Plate Bolt Slab Ingot',
  quake: 'Stone Boulder Granite Rubble Quake Crag Basalt Flint Slate Rumble Ridge Shale', mist: 'Mist Fog Haze Vapor Wisp Dew Pall Brume Hush Damp Murmur Gloam',
  star: 'Star Comet Nova Meteor Astral Nebula Orbit Zenith Void Spark Lumen Dusk', abyss: 'Abyss Deep Lure Fathom Trench Gulf Ink Glow Brine Dark Ooze Pearl',
  ash: 'Soot Smog Fume Ash Pumice Cinder Plume Grey Smoke Char Ember Haze', reef: 'Reef Coral Anemone Urchin Lagoon Shell Conch Clam Sponge Atoll Fin Polyp',
  aurora: 'Aurora Ribbon Spectrum Shimmer Lumen Iris Polar Hue Halcyon Glow Veil Arc', brass: 'Brass Cog Gear Spring Piston Clock Valve Sprocket Copper Bronze Pinion Rivet',
  crimson: 'Crimson Ruby Scarlet Garnet Rust Blood Cardinal Carmine Maroon Cinnabar Rose Wine', bloom: 'Bloom Petal Rose Lily Blossom Thistle Clover Poppy Briar Pollen Bud Orchid',
  obsid: 'Obsidian Glass Shard Onyx Flint Edge Black Gloss Basalt Jet Slate Nightglass', hive: 'Amber Honey Comb Wax Hive Drone Pollen Sting Nectar Gold Resin Buzz',
  spore: 'Spore Cap Mold Gill Stalk Morel Mycel Puff Lichen Truffle Shroom Rot', rune: 'Rune Glyph Sigil Ward Spell Hex Tome Arcane Script Mark Charm Seal',
  echo: 'Echo Howl Chime Hum Thrum Drone Peal Song Wail Toll Murmur Rumble', rift: 'Rift Void Warp Tear Null Abyss Gap Chasm Breach Gloom Shade Nether',
  salt: 'Salt Brine Crust Flat Mineral White Crystal Saline Bleach Pan Dune Halite', ink: 'Ink Quill Brush Scroll Blot Stroke Wash Sumi Slate Shadow Mark Script',
  peak: 'Peak Crag Summit Cliff Ridge Snow Pine Tor Scree Alp Spire Stone', savanna: 'Savanna Grass Acacia Mane Dust Plains Sun Ochre Lion Gold Reed Thorn',
  lantern: 'Lantern Wick Flame Candle Paper Glow Ember Lamp Festival Spark Torch Beacon', bamboo: 'Bamboo Jade Leaf Grove Reed Stalk Cane Mist Shade Wind Sprout Node',
  halo: 'Halo Radiant Seraph Light Grace Dawn Choir Crown Hallow Bright Gleam Sanct', lode: 'Lode Iron Magnet Pole Field Ore Rust Compass Pull Coil Ingot Steel'
};
const PARTS2 = 'claw fang horn wing scale tail maw back crest spine talon hide tooth jaw heart spur brow wing scale fang'.split(' ');
const TYPE2 = { whelp: 'Whelp', drake: 'Drake', wyvern: 'Wyvern', classic: 'Dragon', behemoth: 'Behemoth', serpent: 'Serpent', seaserpent: 'Serpent', wyrm: 'Wyrm', longneck: 'Colossus', tank: 'Bulwark', raptor: 'Runner', glider: 'Glider', quadwing: 'Seraph', frilled: 'Frillback', ram: 'Ramhorn', seadragon: 'Leviathan', hexa: 'Strider' };
const ADJ = { ember: 'Molten Searing Burning Smouldering', frost: 'Frozen Glacial Hoarfrost Wintry', storm: 'Thundering Crackling Raging Storm-born', thorn: 'Ancient Thorned Rooted Verdant', tide: 'Surging Drowned Tidal Briny', dusk: 'Shrouded Dreadful Lightless Silent', prism: 'Gleaming Faceted Radiant Shimmering', sky: 'Soaring Windswept Lofty Cloudborn', dune: 'Sunscorched Shifting Sandborn Dusty', bog: 'Festering Mire-born Rotting Sunken', moon: 'Pale Silvered Moonlit Waning', dawn: 'Golden Blazing Dawnborn Solar', hoard: 'Gilded Jeweled Greedy Hoarding', grave: 'Restless Hollow Deathless Bone-crowned', vine: 'Coiling Overgrown Jungle-born Venomous', iron: 'Iron-clad Riveted Tempered Forged', quake: 'Earthshaking Craggy Stone-born Rumbling', mist: 'Veiled Drifting Hushed Misty', star: 'Starborn Celestial Comet-tailed Astral', abyss: 'Abyssal Lightless Deep-dwelling Glowing', ash: 'Ashen Smoldering Smoke-born Charred', reef: 'Coral-crowned Spiny Lagoon-born Bright', aurora: 'Shimmering Polar Prismatic Dancing', brass: 'Clockwork Ticking Brass-bound Geared', crimson: 'Blood-red Scarlet Crimson Moonmad', bloom: 'Blooming Thorned Fragrant Wild', obsid: 'Glassy Razor-edged Obsidian Black', hive: 'Amber Honeyed Swarming Buzzing', spore: 'Spore-laden Fungal Creeping Puffed', rune: 'Runed Arcane Sigiled Spellbound', echo: 'Howling Resonant Echoing Booming', rift: 'Rift-torn Voidborn Hollow Warped', salt: 'Salt-crusted Bleached Briny Crystal', ink: 'Ink-black Brushed Inked Shadowed', peak: 'Towering Snowcapped Craggy Highland', savanna: 'Sun-maned Proud Golden Prowling', lantern: 'Glowing Lantern-lit Flickering Festival', bamboo: 'Swaying Jade Hidden Whispering', halo: 'Haloed Hallowed Radiant Shining', lode: 'Magnetic Iron-bound Polar Pulling' };
const TITLES = 'Tyrant Warden Sovereign Reaver Sentinel Matriarch Patriarch Harbinger Monarch Herald Ravager Dread Overlord Guardian Stalker Behemoth Elder Colossus Marauder Regent'.split(' ');
const SYL_A = 'Vael Kor Thal Myr Syl Dra Zeph Ign Vor Ael Mor Kael Ryn Xal Bel Cyr Gal Hel Iss Jor Lor Nyx Orm Pyr Quel Sar Tor Ul Ves Wyr Yth Zar Ark Bryn Cael Dur Eld Fen Gor Hal Ith Kal Lys Mal Nor Ost Rha Sol Tyr Ur Val Xer Zal Aur Brax Cor Dae Evr Fyr Grav Hur Ilm Jhar Krev Lum Mord Nael Orr Prax Rhaz Skar Thor Uth Vyr Wraith Xan Yor Zev'.split(' ');
const SYL_B = 'a e i o u y ae ar en or is an yr al eth ir os um ae'.split(' ');
const SYL_C = 'thion rax gorn vyrn mir dris keth loth ras theon vex drath goth nyx sar thrax vane zor reth dor mael ryth zhal grim dros vorn thys mere lith gard rion khar vos nax thul vesh ros zeth mon dril varr kesh thar vael'.split(' ');
const NAME_BLOCK = /smaug|alduin|drogon|rhaegal|viserion|saphira|glaurung|ancalagon|paarthurnax|odahviing|bahamut|tiamat|spyro|toothless|falkor|haku|shenron|norbert|eragon|glaedr|balerion|vhagar|meraxes|syrax|caraxes|deathwing|alexstrasza|ysera|nozdormu|malygos|onyxia|nefarian|sindragosa|ridley|rathalos|fatalis|kalameet|midir|seath|kilgharrah|mushu|fafnir|jormungand|nidhogg|ladon|apophis|vermithrax|draco|puff/i;
function properName(R) {
  for (let t = 0; t < 50; t++) {
    let a = SYL_A[Math.floor(R() * SYL_A.length)], b = SYL_B[Math.floor(R() * SYL_B.length)], c = SYL_C[Math.floor(R() * SYL_C.length)];
    if (/[aeiouy]$/i.test(a) && /^[aeiouy]/.test(b)) b = '';
    if (/[aeiouy]$/i.test(a + b) && /^[aeiouy]/.test(c)) c = c.slice(1);
    if (!/[aeiouy]$/i.test(a + b) && !/^[aeiouy]/.test(c) && /[^aeiouy]{2}$/i.test(a + b)) b = b || 'a';
    const n = a + b + c;
    if (n.length < 6 || n.length > 11 || /(.)\1\1/i.test(n) || /[^aeiouy]{4}/i.test(n) || NAME_BLOCK.test(n)) continue;
    return n;
  }
  return SYL_A[Math.floor(R() * SYL_A.length)] + 'ar' + SYL_C[Math.floor(R() * SYL_C.length)];
}
function newName(cat, r, plan, R, used) {
  const roots = ROOTS[cat.id].split(' '), adj = (ADJ[cat.id] || 'Ancient Proud Fierce Wild').split(' ');
  for (let t = 0; t < 600; t++) {
    let n;
    if (r >= 4) n = properName(R);
    else if (r === 3) n = R() < 0.55 ? adj[Math.floor(R() * adj.length)] + ' ' + TITLES[Math.floor(R() * TITLES.length)] : properName(R);
    else {
      const root = roots[Math.floor(R() * roots.length)], part = PARTS2[Math.floor(R() * PARTS2.length)];
      if (root.toLowerCase().endsWith(part.slice(0, 2))) continue;
      n = root + part;
      if (R() < (r === 2 ? 0.75 : 0.45)) n += ' ' + TYPE2[plan];
    }
    if (!used.has(n)) { used.add(n); return n; }
  }
  return cat.name + ' ' + (used.size + 1);
}
/* body plans for the cards added in this version: plenty of the new shapes so the new dragons look different */
const PLAN_NEW = [['raptor', 'glider', 'frilled', 'tank', 'ram', 'whelp', 'drake', 'longneck', 'raptor', 'classic', 'glider', 'frilled', 'wyvern', 'tank', 'ram'],
  ['quadwing', 'longneck', 'raptor', 'ram', 'tank', 'frilled', 'glider', 'classic', 'drake', 'hexa', 'wyvern'], ['hexa', 'quadwing', 'longneck', 'ram', 'tank', 'raptor', 'frilled', 'glider'],
  ['hexa', 'quadwing', 'longneck', 'ram', 'classic'], ['quadwing', 'hexa', 'longneck'], ['quadwing', 'hexa']];
const PLAN_ALL = [['whelp', 'drake', 'raptor', 'glider', 'frilled', 'wyvern', 'classic', 'tank', 'ram', 'longneck', 'serpent', 'drake', 'whelp', 'glider', 'raptor'],
  ['classic', 'wyvern', 'drake', 'quadwing', 'longneck', 'ram', 'tank', 'frilled', 'serpent', 'behemoth', 'raptor'], ['classic', 'behemoth', 'hexa', 'quadwing', 'longneck', 'wyvern', 'serpent', 'ram'],
  ['classic', 'hexa', 'quadwing', 'behemoth', 'longneck'], ['classic', 'quadwing', 'hexa'], ['classic', 'hexa']];
const PLAN_SWAP2 = { tide: { longneck: 'seadragon', tank: 'seadragon', serpent: 'seaserpent' }, reef: { longneck: 'seadragon', serpent: 'seaserpent' }, abyss: { longneck: 'seadragon', tank: 'seadragon', serpent: 'seaserpent' },
  sky: { tank: 'glider', behemoth: 'glider' }, salt: { serpent: 'seadragon' }, hoard: { serpent: 'wyrm' }, peak: { serpent: 'ram', glider: 'ram' }, savanna: { serpent: 'raptor' }, lode: { glider: 'tank' }, obsid: { glider: 'tank' } };
function rosterRows(cat, have, used, mix) {
  const R = rng(hashStr(cat.id + 'roster44')), rows = [];
  for (let r = 0; r < 6; r++) {
    const need = CLAN_SIZE.r[r] - (have[r] || 0);
    for (let k = 0; k < need; k++) {
      let plan = mix[r][(k + hashStr(cat.id) % 5) % mix[r].length];
      plan = (PLAN_SWAP2[cat.id] || {})[plan] || plan;
      rows.push([newName(cat, r, plan, R, used), 'CURELM'[r], plan]);
    }
  }
  return rows;
}
const CARDS = [], CARD = {};
const ID_PREFIX = { ember: 'emb', frost: 'fro', storm: 'sto', thorn: 'tho', tide: 'tid', dusk: 'dus', prism: 'pri', sky: 'sky', dune: 'dun', bog: 'bog', moon: 'moo', dawn: 'daw', hoard: 'hoa', grave: 'gra', vine: 'vin', iron: 'irn', quake: 'qua', mist: 'mis', star: 'sta', abyss: 'aby', ash: 'ash', reef: 'ree', aurora: 'aur', brass: 'bra', crimson: 'cri',
  bloom: 'blo', obsid: 'obs', hive: 'hiv', spore: 'spo', rune: 'run', echo: 'ech', rift: 'rif', salt: 'sal', ink: 'ink', peak: 'pea', savanna: 'sav', lantern: 'lan', bamboo: 'bam', halo: 'hal', lode: 'lod' };
const ULT_ID = 'apx01';
const PRIME_ROWS = [
  ['01', 'Astralyx the Living Nebula', 72000, 'concept=A dragon whose body is a living galaxy: nebula clouds for flesh, stars for scales'],
  ['02', 'Citadrel the Spire-Bearer', 68000, 'concept=A crystal titan carrying a glittering city of spires on its back'],
  ['03', 'Lumenward the Tempest Coil', 54000, 'concept=A storm serpent wrapped around a lighthouse in a raging sea'],
  ['04', 'Eldergrove the Rooted Wyrm', 46000, 'concept=An ancient tree dragon of bark and moss, branches for horns and wings of leaves'],
  ['05', 'Solarch the Gilded', 64000, 'concept=A sun-forged dragon of living gold before a blazing solar disc'],
  ['06', 'Gloomlure the Deep Maw', 42000, 'concept=An abyssal anglerfish dragon hunting by the light of its lure'],
  ['07', 'Pyrelith the Phoenix-Crowned', 60000, 'concept=A dragon with phoenix wings of living flame, reborn from its own embers'],
  ['08', 'Gearhart the Clockwork Colossus', 50000, 'concept=A colossus of brass and gears with a furnace heart and steam breath'],
  ['09', 'Nullmaw the Rift Sovereign', 78000, 'concept=A void dragon emerging from a portal torn in the sky'],
  ['10', 'Glaciaxis the Frost Emperor', 75000, 'concept=A three-headed frost wyrm emperor crowned with ice'],
  ['11', 'Coralyth the Reef Leviathan', 48000, 'concept=A colossal sea dragon grown over with a living coral reef'],
  ['12', 'Umbrasol the Eclipse Twin-Tail', 66000, 'concept=A dragon split between sun and moon, with two tails, before a total eclipse']
];
(function buildCards() {
  let num = 0;
  const add = (id, name, cat, r, plan, ps, seedName) => {
    if (CARD[id]) throw new Error('duplicate card id ' + id);
    const p = {};
    for (const kv of (ps || '').split(';')) { if (!kv) continue; const [k, v] = kv.split('='); p[k] = v === undefined ? '1' : v; }
    const seed = hashStr(id + (seedName || name)), R = rng(seed);
    const c = { id, num: ++num, name, cat, r, plan, p, seed, mult: r === TOP ? 1 : 0.8 + R() * 0.5 };
    c.base = p.v ? +p.v : Math.max(1, Math.round(RAR[r].base * c.mult));
    CARDS.push(c); CARD[id] = c;
  };
  /* replay the earlier generator first so old cards keep their seeds and body plans */
  const legacyUsed = new Set(), legacy = {};
  for (const cat of CATS.slice(0, LEGACY_CLANS)) for (const row of (CARD_ROWS[cat.id] || '').trim().split('\n')) if (row) legacyUsed.add(row.split('|')[0]);
  legacyUsed.add('Thrennax the Three-Crowned');
  for (const cat of CATS.slice(0, LEGACY_CLANS)) {
    const rows = (CARD_ROWS[cat.id] || '').trim().split('\n').filter(Boolean).map(r => r.split('|')), have = [0, 0, 0, 0, 0, 0];
    for (const r of rows) have[RIDX[r[1]]]++;
    legacy[cat.id] = { hand: rows, gen: legacyRows(cat, have, legacyUsed) };
  }
  const used = new Set(['Thrennax the Three-Crowned']);
  for (const cat of CATS) for (const row of (CARD_ROWS[cat.id] || '').trim().split('\n')) if (row) used.add(row.split('|')[0]);
  for (const cat of CATS) {
    const L = legacy[cat.id], have = [0, 0, 0, 0, 0, 0], rows = [];
    if (L) {
      for (const r of L.hand) { have[RIDX[r[1]]]++; rows.push(r); }
      const R = rng(hashStr(cat.id + 'rename'));
      for (const g of L.gen) { have[RIDX[g[1]]]++; rows.push([newName(cat, RIDX[g[1]], g[2], R, used), g[1], g[2], '', g[0]]); }
    }
    const all = rows.concat(rosterRows(cat, have, used, L ? PLAN_NEW : PLAN_ALL));
    all.forEach((row, i) => { const [name, rr, plan, ps, seedName] = row; add(ID_PREFIX[cat.id] + String(i + 1).padStart(2, '0'), name, cat.id, RIDX[rr], plan, ps, seedName); });
  }
  /* the twelve Primeval dragons, each a one-off painting with its own idea */
  for (const [k, name, v, ps] of PRIME_ROWS) add('prm' + k, name, 'primeval', PRIME, 'primeval', 'v=' + v + ';k=' + k + (ps ? ';' + ps : ''));
  add(ULT_ID, 'Thrennax the Three-Crowned', 'apex', TOP, 'ultimate', '');
  /* the high tiers, added after every older card so earlier ids, numbers and seeds stay put. Insane: one per clan, its
     body made of the clan's element. Colossal: twenty crowned giants. Ascendant: ten with a storm halo. */
  const HR = rng(hashStr('high tiers'));
  const HI_EPI = [' the Unbound', ' the Living Storm', ' Worldbreaker', ' of the Last Flame', ' the Endless', ' the Sky-Splitter', ' Starhide', ' the Wildfire'];
  CATS.forEach((cat, i) => add('ins' + String(i + 1).padStart(2, '0'), newName(cat, 5, 'classic', HR, used) + HI_EPI[i % HI_EPI.length], cat.id, INSANE, ['classic', 'wyvern', 'behemoth', 'serpent', 'quadwing'][i % 5], 'hi=1'));
  for (let i = 0; i < 20; i++) { const cat = CATS[(i * 7 + 3) % CATS.length]; add('col' + String(i + 1).padStart(2, '0'), newName(cat, 5, 'behemoth', HR, used) + ' the Colossal', cat.id, COLOSSAL, ['behemoth', 'classic', 'tank', 'longneck'][i % 4], 'hi=2'); }
  for (let i = 0; i < 10; i++) { const cat = CATS[(i * 11 + 5) % CATS.length]; add('asc' + String(i + 1).padStart(2, '0'), newName(cat, 5, 'classic', HR, used) + ' Ascendant', cat.id, ASCEND, ['classic', 'quadwing', 'wyvern'][i % 3], 'hi=3'); }
})();
const ULT = CARD[ULT_ID];
const BY_CR = {};
for (const c of CARDS) { const k = c.cat + c.r; (BY_CR[k] = BY_CR[k] || []).push(c); }
const BY_R = RAR.map(() => []);
for (const c of CARDS) BY_R[c.r].push(c);
const CLAN_CARDS = CARDS.filter(c => c.r <= 5);
const HI_CARDS = CARDS.filter(c => isHi(c.r));
const PRIME_CARDS = CARDS.filter(c => c.r === PRIME);
