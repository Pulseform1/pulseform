// The Experiment Journal: combinations of equipment that are switched on (or present in the lab) together.
// "need" entries are item ids, or "cat:<category>" for any item of that category.
// Hidden combos show as ??? in the journal until discovered (their hint is a riddle).
import { CATEGORIES } from './items.js';

const SPECIAL = [
  ['Floating Bubble Bonanza', ['zero-gravity', ['bubble-launcher', 'floating-bubble-field', 'infinite-bubble-machine', 'sparkling-soda-bubbles']], 'Bubbles with nowhere to fall.', 1],
  ['Bath Time in Space', ['zero-gravity', 'water-tank'], 'Water that forgets which way is down.', 1],
  ['Popcorn Blizzard', ['popcorn-cannon', 'snowstorm-simulator'], 'Salty snow.', 1],
  ['Slip and Slide', ['ice-rink', 'conveyor-belt'], 'A frozen belt.', 1],
  ['Duck Pond', ['rubber-ducks', 'water-tank'], 'Quack, float, repeat.', 0],
  ['Chocolate Rain', ['chocolate-fountain', 'rainstorm'], 'Sweet weather.', 1],
  ['Bouncy Castle', ['bouncing-floor', 'inflatable-obstacle-course'], 'Everything springs.', 1],
  ['Hurricane Party', ['windstorm', 'confetti-cannon'], 'Celebrate sideways.', 1],
  ['Rubber Duck Armada', ['rubber-ducks', 'artificial-ocean-waves'], 'Ducks at sea.', 1],
  ['Slime Time', ['green-cartoon-slime', 'spring-platform'], 'Sticky launch.', 1],
  ['Jelly Trampoline', ['purple-gelatin', 'automatic-trampoline'], 'Wobble, wobble, boing.', 1],
  ['Moon Bounce', ['low-gravity', 'super-bounce-ball'], 'It never comes down.', 0],
  ['Heavy Metal', ['heavy-gravity', 'giant-pinball-bumper'], 'Bumping with weight.', 1],
  ['Ceiling Walker', ['reverse-gravity', 'anti-gravity-boots'], 'Two kinds of up.', 1],
  ['Tiny Bolt, Big Ball', ['shrinking-machine', 'giant-beach-ball'], 'Scale matters.', 1],
  ['Giant Among Ducks', ['growing-machine', 'rubber-ducks'], 'A very large bath friend.', 1],
  ['Slow-Motion Pillow Fight', ['time-slowing-effect', 'falling-pillows'], 'Feathery and slow.', 1],
  ['Portal Pinball', ['teleportation-portal', 'giant-pinball-bumper'], 'Bounce, vanish, bounce.', 1],
  ['Disco Fish', ['robotic-fish-swarm', 'dance-ray'], 'Fins that groove.', 1],
  ['Frozen Frogs', ['bouncing-frogs', 'frozen-laboratory-theme'], 'Chilly hoppers.', 1],
  ['Dino Stampede', ['toy-dinosaurs', 'windstorm'], 'Tiny thunder lizards in a gale.', 1],
  ['Penguin Paradise', ['robotic-penguins', 'ice-rink'], 'Born to slide.', 0],
  ['Butterfly Garden', ['flying-butterflies', 'falling-leaves'], 'An autumn flutter.', 1],
  ['Close Encounter', ['cartoon-alien-visitors', 'fog-machine'], 'Lights in the mist.', 1],
  ['Swarm Juggling', ['miniature-robot-swarm', 'robotic-juggling-machine'], 'Many hands, many balls.', 1],
  ['Pizza Party', ['oversized-pizza', 'confetti-cannon'], 'Toppings and streamers.', 0],
  ['Banana Peel Classic', ['giant-banana', 'ice-rink'], 'The oldest joke, extra slippery.', 1],
  ['Cheese Roll Championship', ['rolling-cheese-wheel', 'sideways-gravity'], 'Downhill, sort of.', 1],
  ['Strike!', ['oversized-bowling-pins', 'basketball'], 'Wrong ball, right idea.', 0],
  ['Teddy Snow Day', ['giant-teddy-bear', 'snowball-machine'], 'A fluffy target.', 1],
  ['Sock Tornado', ['flying-socks', 'cartoon-vortex'], 'The laundry rebels.', 1],
  ['Boxing Bot', ['spring-loaded-boxing-glove', 'mechanical-grabber'], 'Grab and punch.', 1],
  ['Washing Machine', ['spinning-brush', 'bubble-bath'], 'Spin cycle for robots.', 1],
  ['Wind Tunnel', ['giant-fan', 'windstorm'], 'Double the breeze.', 1],
  ['Hover Surfer', ['hoverboard', 'artificial-ocean-waves'], 'Surf without water.', 1],
  ['Clone Wars of Fun', ['robot-cloning-illusion', 'foam-dart-blaster'], 'Who got hit?', 1],
  ['Hologram Rave', ['hologram-duplicator', 'dance-ray'], 'Everybody dances.', 1],
  ['Rainbow Overload', ['rainbow-liquid', 'rainbow-particle-cannon'], 'Too many colors.', 1],
  ['Soda Rocket', ['sparkling-soda-bubbles', 'reverse-gravity'], 'Fizz to the ceiling.', 1],
  ['Thunder Splash', ['cartoon-thunder-effects', 'water-tank'], 'Cartoon zap, big splash.', 1],
  ['Sand Castle', ['sandstorm', 'falling-cardboard-boxes'], 'A dusty fort.', 1],
  ['Steamy Sauna', ['cartoon-steam-cloud', 'warm-tropical-environment'], 'Relaxing for robots.', 1],
  ['Snow Melt Flood', ['melting-snow-effect', 'warm-tropical-environment'], 'It was bound to happen.', 1],
  ['Magnetic Personality', ['magnetic-ceiling', 'mechanical-grabber'], 'Everyone wants Bolt.', 1],
  ['Cloud Hopper', ['floating-cloud-machine', 'spring-platform'], 'Up and onto the clouds.', 1],
  ['Elastic Astronaut', ['elastic-launcher', 'zero-gravity'], 'Launched forever.', 1],
  ['Balloon Lift', ['giant-balloon', 'low-gravity'], 'Up, up and away.', 1],
  ['Gelatin Earthquake', ['purple-gelatin', 'heavy-gravity'], 'Wobble at maximum.', 1],
  ['Color Wave', ['color-changing-liquid', 'color-transformation-ray'], 'Matching outfits.', 1],
  ['Bowling in Space', ['oversized-bowling-pins', 'zero-gravity'], 'No gutter balls.', 1],
];
const CAT_NAMES = {
  'bouncy+launchers': 'Bounce Barrage', 'bouncy+mechanical': 'Spring Machine', 'bouncy+liquids': 'Splash Bounce', 'bouncy+temperature': 'Frosty Bounce', 'bouncy+gravity': 'Gravity Bounce',
  'bouncy+weather': 'Stormy Bounce', 'bouncy+futuristic': 'Future Bounce', 'bouncy+creatures': 'Critter Bounce', 'bouncy+ridiculous': 'Silly Bounce', 'bouncy+legendary': 'Legendary Bounce', 'bouncy+secret': 'Secret Bounce',
  'launchers+mechanical': 'Assembly Line Barrage', 'launchers+liquids': 'Splash Zone', 'launchers+temperature': 'Snow Fight', 'launchers+gravity': 'Orbit Shot', 'launchers+weather': 'Storm Cannon',
  'launchers+futuristic': 'Laser Volley', 'launchers+creatures': 'Critter Target Practice', 'launchers+ridiculous': 'Food Fight', 'launchers+legendary': 'Legendary Volley', 'launchers+secret': 'Secret Salvo',
  'mechanical+liquids': 'Water Works', 'mechanical+temperature': 'Freezer Factory', 'mechanical+gravity': 'Zero-G Gears', 'mechanical+weather': 'Weather Machine', 'mechanical+futuristic': 'Robot Workshop',
  'mechanical+creatures': 'Critter Conveyor', 'mechanical+ridiculous': 'Silly Machine', 'mechanical+legendary': 'Legendary Machinery', 'mechanical+secret': 'Secret Gears',
  'liquids+temperature': 'Hot and Cold Tub', 'liquids+gravity': 'Floating Puddles', 'liquids+weather': 'Flood Warning', 'liquids+futuristic': 'Quantum Soup', 'liquids+creatures': 'Aquarium',
  'liquids+ridiculous': 'Snack Soup', 'liquids+legendary': 'Legendary Lagoon', 'liquids+secret': 'Secret Spring',
  'temperature+gravity': 'Floating Frost', 'temperature+weather': 'Climate Chaos', 'temperature+futuristic': 'Cryo Lab', 'temperature+creatures': 'Chilly Critters', 'temperature+ridiculous': 'Frozen Snacks',
  'temperature+legendary': 'Legendary Climate', 'temperature+secret': 'Secret Season',
  'gravity+weather': 'Upside-Down Storm', 'gravity+futuristic': 'Space Program', 'gravity+creatures': 'Floating Zoo', 'gravity+ridiculous': 'Orbiting Snacks', 'gravity+legendary': 'Legendary Physics', 'gravity+secret': 'Secret Dimension',
  'weather+futuristic': 'Weather Control', 'weather+creatures': 'Nature Documentary', 'weather+ridiculous': 'Raining Silliness', 'weather+legendary': 'Legendary Forecast', 'weather+secret': 'Secret Storm',
  'futuristic+creatures': 'Robo Zoo', 'futuristic+ridiculous': 'Future Snacks', 'futuristic+legendary': 'Legendary Tech', 'futuristic+secret': 'Secret Science',
  'creatures+ridiculous': 'Critter Picnic', 'creatures+legendary': 'Legendary Menagerie', 'creatures+secret': 'Secret Friends',
  'ridiculous+legendary': 'Legendary Nonsense', 'ridiculous+secret': 'Secret Silliness', 'legendary+secret': 'The Grand Experiment',
};
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const COMBOS = [
  ...SPECIAL.map(([name, need, hint, hidden]) => ({ id: slug(name), name, need, hint, hidden: !!hidden, reward: hidden ? 400 : 250 })),
];
const ids = CATEGORIES.map(c => c.id);
for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
  const key = ids[a] + '+' + ids[b], name = CAT_NAMES[key] || 'Mixed Science';
  const ca = CATEGORIES[a].name, cb = CATEGORIES[b].name;
  COMBOS.push({ id: 'cat-' + key.replace('+', '-'), name, need: ['cat:' + ids[a], 'cat:' + ids[b]], hint: `Use ${ca} and ${cb} equipment at the same time.`, hidden: false, reward: 120 + 20 * (a + b) });
}
// big trios
[['Triple Threat', ['cat:bouncy', 'cat:launchers', 'cat:mechanical']], ['Elemental Lab', ['cat:liquids', 'cat:temperature', 'cat:weather']], ['Mad Scientist', ['cat:gravity', 'cat:futuristic', 'cat:creatures']],
 ['Total Chaos', ['cat:ridiculous', 'cat:weather', 'cat:gravity', 'cat:launchers']]].forEach(([name, need]) => COMBOS.push({ id: slug(name), name, need, hint: 'Use lots of different kinds of equipment together.', hidden: true, reward: 1500 }));
export const COMBO = Object.fromEntries(COMBOS.map(c => [c.id, c]));
