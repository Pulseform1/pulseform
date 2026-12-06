// Game data: vehicles, package types, districts, cosmetics, upgrades, achievements and chaos events. All original.

// speed m/s, accel m/s², turn rad/s, grip (sideways damping), cap cargo slots, susp suspension softness, bounce landing bounce,
// step how tall a ledge it climbs, open how exposed the cargo is (chance packages fly out), big carries furniture
const VEHICLES = [
  { id: 'van', name: 'Parcel Van', desc: 'Trusty, roomy and boxy. The company workhorse.', speed: 24, accel: 9, turn: 1.9, grip: 7, cap: 6, susp: .55, bounce: .2, step: .55, open: .25, big: true, mass: 3, price: 0, lvl: 1, w: 2.2, l: 4.6, h: 2.4, wheel: .45, eng: [55, 'sawtooth'], seat: [0, .5, .9] },
  { id: 'bike', name: 'Pedal Pusher', desc: 'Leg-powered. Slow, nimble and wobbly with one basket.', speed: 11, accel: 7, turn: 3.1, grip: 9, cap: 1, susp: .9, bounce: .25, step: .35, open: 1, mass: .4, price: 0, lvl: 1, w: .6, l: 1.8, h: 1.1, wheel: .36, lean: 1, pedal: 1, eng: [0, ''], seat: [0, .7, -.15] },
  { id: 'scooter', name: 'Zippy Scooter', desc: 'Buzzy, quick off the line, leans into corners.', speed: 19, accel: 11, turn: 2.8, grip: 8, cap: 2, susp: .8, bounce: .3, step: .4, open: 1, mass: .7, price: 250, lvl: 1, w: .7, l: 1.9, h: 1.2, wheel: .3, lean: 1, eng: [130, 'square'], seat: [0, .72, -.2] },
  { id: 'cart', name: 'Putt-Putt Cart', desc: 'A bouncy little golf cart with a rear rack.', speed: 13, accel: 8, turn: 2.4, grip: 7.5, cap: 3, susp: 1, bounce: .45, step: .45, open: .8, mass: 1.2, price: 400, lvl: 1, w: 1.5, l: 2.6, h: 1.9, wheel: .32, eng: [90, 'triangle'], seat: [-.3, .45, .1] },
  { id: 'pickup', name: 'Buckaroo Pickup', desc: 'Big open bed. Fast. Packages love to fly out.', speed: 27, accel: 10, turn: 1.9, grip: 6.5, cap: 5, susp: .75, bounce: .3, step: .6, open: 1.1, big: true, mass: 3.2, price: 1500, lvl: 3, w: 2.2, l: 4.8, h: 2, wheel: .5, eng: [48, 'sawtooth'], seat: [-.45, .55, .65] },
  { id: 'truck', name: 'Boxy Hauler', desc: 'A mini delivery truck with a huge box. Heavy steering.', speed: 21, accel: 6.5, turn: 1.45, grip: 7, cap: 10, susp: .45, bounce: .15, step: .6, open: .12, big: true, mass: 5, price: 3000, lvl: 5, w: 2.5, l: 5.8, h: 3.1, wheel: .55, eng: [40, 'sawtooth'], seat: [-.5, .95, 1.9] },
  { id: 'sports', name: 'Comet GT', desc: 'Low, loud and very fast. Tiny trunk.', speed: 42, accel: 18, turn: 2.2, grip: 8.5, cap: 2, susp: .3, bounce: .15, step: .35, open: .35, mass: 2.4, price: 6000, lvl: 7, w: 2.1, l: 4.4, h: 1.3, wheel: .42, eng: [75, 'sawtooth'], seat: [-.42, .15, -.1] },
  { id: 'monster', name: 'Mega Stomper', desc: 'Giant tyres, springy suspension, climbs anything.', speed: 26, accel: 11, turn: 1.8, grip: 6, cap: 4, susp: 1.4, bounce: .55, step: 1.3, open: .9, big: true, mass: 6, price: 9000, lvl: 9, w: 3.2, l: 4.6, h: 3.4, wheel: 1.05, eng: [36, 'sawtooth'], seat: [-.45, 1.85, .4] },
  { id: 'roadster', name: 'Sunburst Roadster', desc: 'Open-top luxury cruiser. Wind in your hair, packages in your lap.', speed: 45, accel: 19, turn: 2.4, grip: 9, cap: 2, susp: .3, bounce: .12, step: .35, open: .5, mass: 2.2, price: 15000, lvl: 8, w: 2.0, l: 4.2, h: 1.2, wheel: .42, eng: [82, 'sawtooth'], seat: [-.4, .12, -.2], lux: 1 },
  { id: 'phantom', name: 'Nightglide RS', desc: 'A stealthy coupe with a huge rear wing. Sticks to corners.', speed: 48, accel: 21, turn: 2.5, grip: 10, cap: 2, susp: .25, bounce: .1, step: .35, open: .3, mass: 2.4, price: 25000, lvl: 10, w: 2.1, l: 4.5, h: 1.2, wheel: .44, eng: [70, 'sawtooth'], seat: [-.42, .12, -.1], lux: 1 },
  { id: 'hyper', name: 'Voltwing Hyper', desc: 'Wedge-shaped hypercar with glowing fins. Ridiculous acceleration.', speed: 51, accel: 25, turn: 2.5, grip: 10, cap: 2, susp: .22, bounce: .1, step: .3, open: .3, mass: 2.3, price: 40000, lvl: 12, w: 2.2, l: 4.6, h: 1.1, wheel: .44, eng: [110, 'square'], seat: [-.4, .08, .05], lux: 1 },
  { id: 'heli', name: 'SkyHopper Helicopter', desc: 'Fly over the traffic. Space climbs, Shift drops, W/S tilt, A/D turn.', speed: 34, accel: 12, turn: 1.7, grip: 5, cap: 3, susp: .3, bounce: 0, step: .5, open: .25, mass: 2, price: 60000, lvl: 12, w: 2.4, l: 6.4, h: 2.8, wheel: .3, eng: [30, 'sawtooth'], seat: [-.38, .95, .95], fly: 1 },
  { id: 'aurum', name: 'Aurum Imperial', desc: 'Solid-gold-trimmed megacar. The fastest, flashiest ride in Bumbleton Bay.', speed: 54, accel: 27, turn: 2.6, grip: 11, cap: 3, susp: .22, bounce: .1, step: .35, open: .25, mass: 2.6, price: 75000, lvl: 15, w: 2.2, l: 4.8, h: 1.2, wheel: .46, eng: [62, 'sawtooth'], seat: [-.42, .12, -.1], lux: 1 }
];
const VEH = Object.fromEntries(VEHICLES.map(v => [v.id, v]));

// mass kg, frag damage multiplier, pay multiplier, slots in a vehicle, carry slows walking
const PKG = {
  box: { name: 'Parcel', icon: '📦', col: '#c9915a', size: [.7, .55, .6], mass: 4, frag: 1, rest: .2, pay: 1, slots: 1, lvl: 1, tip: 'A normal box. Try not to drop it from a bridge.' },
  pizza: { name: 'Hot Pizza', icon: '🍕', col: '#f0533a', size: [.8, .16, .8], mass: 1.5, frag: 1.1, rest: .1, pay: 1.35, slots: 1, lvl: 1, hot: true, upright: true, tip: 'Time-sensitive and must stay flat. Tilting it slides the toppings off.' },
  fragile: { name: 'Fragile Glass', icon: '🍷', col: '#7fd3ff', size: [.6, .7, .6], mass: 3, frag: 3.2, rest: .05, pay: 1.6, slots: 1, lvl: 2, tip: 'Breaks easily. Gentle landings only.' },
  heavy: { name: 'Heavy Crate', icon: '🏋', col: '#7a8096', size: [.85, .8, .85], mass: 60, frag: .35, rest: .02, pay: 1.5, slots: 1, lvl: 2, carry: .6, tip: 'Tough but heavy: you walk slowly and jump low while carrying it.' },
  bouncy: { name: 'Bouncy Box', icon: '🏀', col: '#ff6fae', size: [.9, .9, .9], ball: .45, mass: 2, frag: .1, rest: .9, pay: 1.3, slots: 1, lvl: 3, tip: 'Nearly unbreakable, but it bounces away if you drop it.' },
  fridge: { name: 'Ice Cream Cooler', icon: '🍦', col: '#e9f6ff', size: [.75, .6, .6], mass: 6, frag: 1, rest: .1, pay: 1.5, slots: 1, lvl: 3, cold: true, tip: 'Refrigerated: deliver before the cold timer runs out or it melts.' },
  furniture: { name: 'Comfy Couch', icon: '🛋', col: '#8a6cff', size: [2, .85, .9], mass: 40, frag: .7, rest: .05, pay: 2.1, slots: 2, big: true, lvl: 4, carry: .5, tip: 'Oversized: needs a van, pickup, truck or monster truck, and uses two slots.' },
  cake: { name: 'Wedding Cake', icon: '🎂', col: '#ffc6de', size: [.8, 1.05, .8], mass: 5, frag: 2, rest: .05, pay: 2.6, slots: 1, lvl: 3, upright: true, vip: true, tip: 'VIP: three tiers of fragile frosting. Keep it upright and gentle.' },
  trophy: { name: 'Giant Trophy', icon: '🏆', col: '#ffcc33', size: [.8, 1.4, .8], mass: 25, frag: .7, rest: .1, pay: 2.3, slots: 1, lvl: 3, carry: .7, vip: true, tip: 'VIP: heavy, shiny and on a tight schedule.' },
  fishtank: { name: 'Fish Tank', icon: '🐠', col: '#6fd6f0', size: [1.1, .8, .7], mass: 18, frag: 1.6, rest: .05, pay: 2.5, slots: 1, lvl: 3, upright: true, carry: .75, vip: true, tip: 'VIP: water sloshes out if you tilt it. The fish are counting on you.' },
  mystery: { name: 'Mystery Box', icon: '❓', col: '#b04cff', size: [.65, .65, .65], mass: 3, frag: 1, rest: .3, pay: 1.7, slots: 1, lvl: 5, tip: 'Nobody knows what is inside. Expect strange side effects.' }
};
const PKG_IDS = Object.keys(PKG);

const DISTRICTS = {
  warehouse: { name: 'Depot Yard', col: '#e8c27a', pay: 1, lvl: 1 },
  homes: { name: 'Maplewood Homes', col: '#b6e38a', pay: 1, lvl: 1 },
  market: { name: 'Market Street', col: '#ffcf8a', pay: 1.1, lvl: 1 },
  park: { name: 'Sunny Park', col: '#7fd36b', pay: 1.1, lvl: 2 },
  beach: { name: 'Bumbleton Beach', col: '#ffe6a3', pay: 1.25, lvl: 3 },
  downtown: { name: 'Downtown Heights', col: '#b9c3e6', pay: 1.35, lvl: 4 },
  industry: { name: 'Gearworks', col: '#c8c0b0', pay: 1.3, lvl: 4 },
  build: { name: 'Hardhat Site', col: '#f0b060', pay: 1.5, lvl: 5 },
  mansion: { name: 'Mansion Hill', col: '#d7b7ff', pay: 1.8, lvl: 7 }
};

const COSMETICS = [
  { id: 'o_classic', t: 'outfit', name: 'Classic Courier', price: 0, lvl: 1, c1: '#ff8a1f', c2: '#2b3a7a', pat: 0 },
  { id: 'o_hivis', t: 'outfit', name: 'Hi-Vis Hero', price: 300, lvl: 1, c1: '#d8ff3a', c2: '#3a3f55', pat: 1 },
  { id: 'o_tropic', t: 'outfit', name: 'Tropical Shirt', price: 450, lvl: 2, c1: '#22c3b4', c2: '#f3e2b5', pat: 2 },
  { id: 'o_pjs', t: 'outfit', name: 'Comfy Pajamas', price: 500, lvl: 2, c1: '#9fc8ff', c2: '#9fc8ff', pat: 3 },
  { id: 'o_chef', t: 'outfit', name: 'Chef Whites', price: 650, lvl: 3, c1: '#ffffff', c2: '#3b3b48', pat: 0 },
  { id: 'o_tux', t: 'outfit', name: 'Fancy Tux', price: 900, lvl: 4, c1: '#26283a', c2: '#26283a', pat: 4 },
  { id: 'o_hero', t: 'outfit', name: 'Super Courier', price: 1200, lvl: 5, c1: '#3a7bff', c2: '#e83f2f', pat: 5 },
  { id: 'o_space', t: 'outfit', name: 'Moon Walker', price: 1600, lvl: 6, c1: '#f2f4ff', c2: '#c9cde6', pat: 6 },
  { id: 'o_ninja', t: 'outfit', name: 'Night Shadow', price: 2000, lvl: 8, c1: '#2c2350', c2: '#1a1530', pat: 0 },
  { id: 'h_cap', t: 'hat', name: 'Courier Cap', price: 0, lvl: 1 },
  { id: 'h_none', t: 'hat', name: 'No Hat', price: 0, lvl: 1 },
  { id: 'h_hard', t: 'hat', name: 'Hard Hat', price: 200, lvl: 1 },
  { id: 'h_party', t: 'hat', name: 'Party Cone', price: 250, lvl: 1 },
  { id: 'h_beanie', t: 'hat', name: 'Pom Beanie', price: 300, lvl: 2 },
  { id: 'h_cowboy', t: 'hat', name: 'Ranch Hat', price: 500, lvl: 2 },
  { id: 'h_prop', t: 'hat', name: 'Propeller Cap', price: 600, lvl: 3 },
  { id: 'h_chef', t: 'hat', name: 'Chef Puff', price: 650, lvl: 3 },
  { id: 'h_top', t: 'hat', name: 'Top Hat', price: 800, lvl: 4 },
  { id: 'h_cone', t: 'hat', name: 'Traffic Cone', price: 900, lvl: 4 },
  { id: 'h_pizza', t: 'hat', name: 'Pizza Slice', price: 1100, lvl: 5 },
  { id: 'h_horns', t: 'hat', name: 'Horned Helmet', price: 1400, lvl: 6 },
  { id: 'h_crown', t: 'hat', name: 'Royal Crown', price: 3000, lvl: 10 },
  { id: 'a_none', t: 'acc', name: 'Nothing', price: 0, lvl: 1 },
  { id: 'a_shades', t: 'acc', name: 'Cool Shades', price: 250, lvl: 1 },
  { id: 'a_bow', t: 'acc', name: 'Bow Tie', price: 300, lvl: 1 },
  { id: 'a_stache', t: 'acc', name: 'Big Mustache', price: 400, lvl: 2 },
  { id: 'a_pack', t: 'acc', name: 'Courier Backpack', price: 550, lvl: 2 },
  { id: 'a_phones', t: 'acc', name: 'Headphones', price: 700, lvl: 3 },
  { id: 'a_scarf', t: 'acc', name: 'Cozy Scarf', price: 750, lvl: 4 },
  { id: 'a_cape', t: 'acc', name: 'Hero Cape', price: 1500, lvl: 6 },
  { id: 'p_factory', t: 'paint', name: 'Factory Fresh', price: 0, lvl: 1, c1: null },
  { id: 'p_sun', t: 'paint', name: 'Sunburst', price: 300, lvl: 1, c1: '#ffd23f', c2: '#ff8a1f' },
  { id: 'p_gum', t: 'paint', name: 'Bubblegum', price: 400, lvl: 2, c1: '#ff8fc8', c2: '#ffffff' },
  { id: 'p_mint', t: 'paint', name: 'Mint Chip', price: 400, lvl: 2, c1: '#8ff0c8', c2: '#5a3b2e' },
  { id: 'p_night', t: 'paint', name: 'Midnight', price: 700, lvl: 3, c1: '#2a2f5c', c2: '#7b5cff' },
  { id: 'p_lime', t: 'paint', name: 'Zesty Lime', price: 700, lvl: 4, c1: '#9be22d', c2: '#1d2347' },
  { id: 'p_dots', t: 'paint', name: 'Polka Party', price: 1000, lvl: 5, c1: '#ffffff', c2: '#ff6fae', pat: 1 },
  { id: 'p_flame', t: 'paint', name: 'Hot Streak', price: 1400, lvl: 6, c1: '#1d2347', c2: '#ff8a1f', pat: 2 },
  { id: 'p_gold', t: 'paint', name: 'Solid Gold', price: 4000, lvl: 10, c1: '#ffcc33', c2: '#c98a00', metal: 1 }
];
const COS = Object.fromEntries(COSMETICS.map(c => [c.id, c]));
const SKINS = ['#ffd9b8', '#f5c49c', '#e0a878', '#c68a5a', '#9a6440', '#6e4428', '#9fe0ff', '#b7f59a'];

const UPGRADES = [
  { id: 'board', name: 'Bigger Job Board', desc: 'Hold more jobs at once.', icon: '📋', cost: [300, 900, 2200], fx: l => `${2 + l} jobs at a time` },
  { id: 'rack', name: 'Roof Racks', desc: 'Every vehicle carries more.', icon: '🧳', cost: [800, 2600], fx: l => `+${l} cargo slot${l === 1 ? '' : 's'}` },
  { id: 'straps', name: 'Cargo Straps', desc: 'Packages fly out of vehicles less.', icon: '🪢', cost: [400, 1200, 2600], fx: l => `${l * 25}% fewer spills` },
  { id: 'wrap', name: 'Bubble Wrap', desc: 'Every package takes less damage.', icon: '🫧', cost: [500, 1400, 3000], fx: l => `${l * 18}% less damage` },
  { id: 'express', name: 'Express Permits', desc: 'Longer delivery time limits.', icon: '⏱', cost: [600, 1800], fx: l => `+${l * 20}% time` },
  { id: 'logo', name: 'Fancy Logo', desc: 'Customers tip more for a famous brand.', icon: '⭐', cost: [1000, 3000, 7000], fx: l => `+${l * 10}% pay` }
];

const ACHIEVEMENTS = [
  { id: 'first', name: 'First Drop', desc: 'Deliver your first package.', icon: '📦' },
  { id: 'd10', name: 'Regular Route', desc: 'Deliver 10 packages.', icon: '🗺' },
  { id: 'd50', name: 'Parcel Pro', desc: 'Deliver 50 packages.', icon: '🏅' },
  { id: 'd150', name: 'Legendary Courier', desc: 'Deliver 150 packages.', icon: '🏆' },
  { id: 'perfect', name: 'Not a Scratch', desc: 'Deliver Fragile Glass in 98% condition or better.', icon: '🍷' },
  { id: 'pizza', name: 'Piping Hot', desc: 'Deliver a pizza that is still 80% hot.', icon: '🍕' },
  { id: 'speedy', name: 'Speed Demon', desc: 'Deliver a package within 30 seconds of picking it up.', icon: '⚡' },
  { id: 'air', name: 'Frequent Flyer', desc: 'Stay airborne in a vehicle for 2.5 seconds.', icon: '🛫' },
  { id: 'ragdoll', name: 'Ragdoll Royalty', desc: 'Get knocked over 25 times.', icon: '🤸' },
  { id: 'chaos', name: 'Seen It All', desc: 'Live through every kind of chaos event.', icon: '🌪' },
  { id: 'rich', name: 'Tycoon', desc: 'Earn $25,000 in total.', icon: '💰' },
  { id: 'lvl10', name: 'Big Shot', desc: 'Reach level 10.', icon: '🎖' },
  { id: 'fleet', name: 'Fleet Owner', desc: 'Own 5 vehicles.', icon: '🚚' },
  { id: 'baller', name: 'Big Spender', desc: 'Buy a luxury sports car.', icon: '🏎' },
  { id: 'escape', name: 'Clean Getaway', desc: 'Lose a police chase.', icon: '😎' },
  { id: 'busted', name: 'Busted', desc: 'Get caught by the police.', icon: '🚔' },
  { id: 'armed', name: 'Armed Delivery', desc: 'Buy a gun at Ka-Blam Arms.', icon: '🔫' },
  { id: 'arsenal', name: 'The Whole Arsenal', desc: 'Own all 20 guns.', icon: '🎖' },
  { id: 'chain', name: 'Domino Effect', desc: 'Set off a chain of 4 exploding barrels.', icon: '🛢' },
  { id: 'hr', name: 'Human Resources', desc: 'Ram or run over your coworkers 10 times.', icon: '🚑' },
  { id: 'kaboom', name: 'KA-BLAM!', desc: 'Blow up a car or a police cruiser.', icon: '💥' },
  { id: 'detour', name: 'Scenic Route', desc: 'Settle 10 detours, one way or another.', icon: '🚧' },
  { id: 'supercars', name: 'Supercar Collector', desc: 'Own every luxury sports car.', icon: '👑' },
  { id: 'fashion', name: 'Fashionista', desc: 'Own 12 cosmetic items.', icon: '🎩' },
  { id: 'ta', name: 'Clock Crusher', desc: 'Earn $1,500 in one Time Attack.', icon: '⏱' },
  { id: 'ducks', name: 'Duck Whisperer', desc: 'Bonk 20 giant rubber ducks.', icon: '🦆' },
  { id: 'mystery', name: 'Curiosity', desc: 'Deliver 5 Mystery Boxes.', icon: '❓' },
  { id: 'splash', name: 'Splashdown', desc: 'Fall into the water.', icon: '🌊' },
  { id: 'mansion', name: 'Upper Crust', desc: 'Deliver to Mansion Hill.', icon: '🏰' },
  { id: 'tourist', name: 'Tourist', desc: 'Visit all nine districts.', icon: '📸' },
  { id: 'flip', name: 'Flipping Fantastic', desc: 'Land a flip or barrel roll in a vehicle.', icon: '🔄' },
  { id: 'combo', name: 'Combo King', desc: 'Reach a x10 stunt combo.', icon: '🔥' },
  { id: 'cannon', name: 'Human Cannonball', desc: 'Launch yourself from the beach cannon or the catapult.', icon: '💥' },
  { id: 'toss', name: 'Doorstep Toss', desc: 'Throw a parcel straight into a delivery ring.', icon: '🎯' },
  { id: 'gold', name: 'Gold Rush', desc: 'Find all 25 golden packages.', icon: '🥇' },
  { id: 'rival', name: 'Rival Crusher', desc: 'Beat Turbo Totes in 5 races.', icon: '🏁' },
  { id: 'daily', name: 'Daily Grinder', desc: 'Finish all three daily challenges in a day.', icon: '📅' },
  { id: 'streak', name: 'On a Roll', desc: 'Make 10 clean deliveries in a row.', icon: '🔥' },
  { id: 'vip', name: 'VIP Service', desc: 'Deliver 3 VIP parcels.', icon: '💎' },
  { id: 'route', name: 'Route Master', desc: 'Complete a 3-stop route.', icon: '🗺' },
  { id: 'runaway', name: 'Gotcha!', desc: 'Catch and deliver a runaway parcel.', icon: '🏃' },
  { id: 'coop', name: 'Team Player', desc: 'Complete a delivery in an online co-op room.', icon: '🤝' },
  { id: 'comp', name: 'Top Courier', desc: 'Win an online competitive match.', icon: '👑' }
];

const EVENTS = [
  { id: 'lowgrav', name: 'Low Gravity!', icon: '🪐', sub: 'Everything is floaty. Big jumps, slow landings.', dur: 22 },
  { id: 'balls', name: 'Beach Ball Bonanza', icon: '🏐', sub: 'Giant beach balls are bouncing through town!', dur: 26 },
  { id: 'wind', name: 'Windstorm', icon: '🌬', sub: 'Hold on to your packages!', dur: 24 },
  { id: 'carts', name: 'Runaway Carts', icon: '🛒', sub: 'Shopping carts on the loose. Dodge!', dur: 24 },
  { id: 'slip', name: 'Slippery Roads', icon: '🧼', sub: 'Someone spilled soap everywhere. Brake early!', dur: 24 },
  { id: 'jam', name: 'Traffic Jam', icon: '🚦', sub: 'Every car in town just stopped. Honk honk!', dur: 22 },
  { id: 'bouncy', name: 'Super-Bouncy Packages', icon: '🎾', sub: 'Packages bounce like rubber balls.', dur: 22 },
  { id: 'ducks', name: 'Rubber Duck Rain', icon: '🦆', sub: 'Giant rubber ducks are falling from the sky!', dur: 24 },
  { id: 'malf', name: 'Vehicle Malfunction', icon: '🔧', sub: '', dur: 20 },
  { id: 'boost', name: 'Speed Boost', icon: '🚀', sub: 'Everyone is extra zoomy for a while!', dur: 18 },
  { id: 'meteors', name: 'Meteor Shower', icon: '☄️', sub: 'Stay out of the red rings!', dur: 22 },
  { id: 'tornado', name: 'Twister!', icon: '🌪', sub: 'It is coming for you. Drive, or enjoy the ride.', dur: 24 },
  { id: 'stampede', name: 'Chicken Stampede', icon: '🐔', sub: 'Giant chickens. Nobody knows why. Brace.', dur: 22 }
];
const MALFUNCTIONS = [
  { id: 'reverse', sub: 'Your steering is backwards!' },
  { id: 'hop', sub: 'Your suspension keeps hopping!' },
  { id: 'horn', sub: 'Your horn is stuck!' },
  { id: 'sneeze', sub: 'Your engine sneezes random bursts of speed!' }
];

const MODES = {
  career: { name: 'Career', desc: 'Grow Hustle & Co. from one van to a delivery empire. Earn, level up and unlock.', col: 'linear-gradient(135deg,#ff8a1f,#ffb347)', chaos: [80, 140], timer: 0, jobTimers: true },
  free: { name: 'Free Roam', desc: 'No clocks. Explore Bumbleton Bay, drive everything, deliver at your own pace.', col: 'linear-gradient(135deg,#22c3b4,#4cc95a)', chaos: null, timer: 0, jobTimers: false },
  time: { name: 'Time Attack', desc: 'Five minutes on the clock. Earn as much as you can.', col: 'linear-gradient(135deg,#3aa0ff,#7b5cff)', chaos: [55, 75], timer: 300, jobTimers: true },
  chaos: { name: 'Chaos Mode', desc: 'Events every few seconds and pay x1.5. Pure mayhem.', col: 'linear-gradient(135deg,#ff6fae,#b04cff)', chaos: [18, 26], timer: 0, jobTimers: true, payMult: 1.5 },
  coop: { name: 'Online Co-op', desc: 'Up to 4 couriers share jobs and one team wallet.', col: '', chaos: [50, 70], timer: 480, jobTimers: true, online: true },
  comp: { name: 'Online Competitive', desc: 'Grab jobs before your rivals. Most money wins.', col: '', chaos: [45, 65], timer: 300, jobTimers: true, online: true }
};

const STREETS_X = ['Juniper Ave', 'Birch Ave', 'Cedar Ave', 'Maple Ave', 'Willow Ave', 'Shoreline Dr'];
const STREETS_Z = ['Summit Rd', 'Skyline Blvd', 'Tower St', 'Riverside St', 'Main St', 'Parkway', 'Gravel Ln', 'Harbor Rd'];
const NAME_A = ['Mrs.', 'Mr.', 'Dr.', 'Captain', 'Auntie', 'Professor', 'Grandpa', 'Sir', 'Madame', 'Coach', 'Lady', 'Uncle'];
const NAME_B = ['Puddle', 'Bumble', 'Wobble', 'Noodle', 'Pickle', 'Fizz', 'Waffle', 'Snuggle', 'Jiggle', 'Crumble', 'Doodle', 'Muffin', 'Tinker', 'Giggle', 'Sprocket', 'Biscuit'];
const NAME_C = ['worth', 'foot', 'ton', 'by', 'bottom', 'wick', 'stone', 'berry', 'sworth', 'snout', 'pants', 'whistle', 'field', 'nose'];
const SHOP_NAMES = ["Doughy's Pizza", 'Bun Voyage Burgers', 'Noodle Noggin', 'Sundae Funday', 'Bean Me Up Coffee', 'Gizmo Garage', 'Petal Pushers', 'Bookworm Burrow', 'Snack Attack', 'Sprocket Bikes', 'Taco Tumble', 'Sock Hop Shoes', 'Pet Palace', 'Toy Tornado', 'Donut Disturb', 'Fresh Squeeze'];
const COMPANY_DEFAULT = 'Hustle & Co.';

// the 20 guns sold at Ka-Blam Arms (weapons code in 25-guns.js). dmg per bullet (pellet), rps shots a second, boom = blast radius
const GUNS = [
  { id: 'popper', name: 'Pocket Popper', kind: 'Pistol', price: 250, lvl: 1, dmg: 34, rps: 4, spread: .012, mag: 10, rel: 1, len: .3, col: 0x8d99ae },
  { id: 'compact', name: 'Courier Compact', kind: 'Pistol', price: 600, lvl: 2, dmg: 40, rps: 5, spread: .01, mag: 15, rel: 1.1, len: .34, col: 0xff8a1f },
  { id: 'thunder', name: 'Thunder Revolver', kind: 'Revolver', price: 1200, lvl: 3, dmg: 95, rps: 1.6, spread: .006, mag: 6, rel: 1.8, len: .42, col: 0xc9a227 },
  { id: 'twinbuzz', name: 'Twin Buzz', kind: 'Machine pistol', price: 1800, lvl: 3, dmg: 22, rps: 14, spread: .04, mag: 24, rel: 1.3, len: .36, col: 0x7b5cff, auto: 1 },
  { id: 'pusher', name: 'Parcel Pusher', kind: 'SMG', price: 2600, lvl: 4, dmg: 26, rps: 11, spread: .03, mag: 30, rel: 1.6, len: .5, col: 0x22c3b4, auto: 1 },
  { id: 'hornet', name: 'Hornet SMG', kind: 'SMG', price: 3800, lvl: 5, dmg: 28, rps: 13, spread: .025, mag: 36, rel: 1.7, len: .55, col: 0xffd23f, auto: 1 },
  { id: 'breeze', name: 'Breezeblock Pump', kind: 'Shotgun', price: 3000, lvl: 4, dmg: 18, pel: 8, rps: 1.1, spread: .09, mag: 6, rel: 2.4, len: .85, col: 0x8b5a2b },
  { id: 'double', name: 'Double Trouble', kind: 'Double-barrel', price: 4200, lvl: 5, dmg: 20, pel: 10, rps: 2.5, spread: .11, mag: 2, rel: 1.8, len: .8, col: 0x5c3a1e },
  { id: 'sweeper', name: 'Street Sweeper', kind: 'Auto shotgun', price: 9000, lvl: 7, dmg: 16, pel: 8, rps: 4, spread: .1, mag: 12, rel: 2.6, len: .9, col: 0x3d405b, auto: 1 },
  { id: 'ranger', name: 'Ranger Carbine', kind: 'Rifle', price: 5000, lvl: 5, dmg: 45, rps: 6, spread: .008, mag: 20, rel: 1.9, len: .8, col: 0x6b8f71 },
  { id: 'patrol', name: 'Patrol Rifle', kind: 'Assault rifle', price: 7500, lvl: 6, dmg: 40, rps: 9, spread: .014, mag: 30, rel: 2, len: .85, col: 0x1d2347, auto: 1 },
  { id: 'bulldog', name: 'Bulldog Assault', kind: 'Assault rifle', price: 11000, lvl: 7, dmg: 48, rps: 10, spread: .018, mag: 30, rel: 2.1, len: .9, col: 0xa0522d, auto: 1 },
  { id: 'longshot', name: 'Longshot Marksman', kind: 'Marksman rifle', price: 9000, lvl: 6, dmg: 85, rps: 2.2, spread: .003, mag: 10, rel: 2.2, len: 1, col: 0x4a5759, scope: 1 },
  { id: 'feather', name: 'Featherweight Sniper', kind: 'Sniper', price: 14000, lvl: 7, dmg: 150, rps: 1.1, spread: .001, mag: 5, rel: 2.4, len: 1.1, col: 0xdfe3ea, scope: 1 },
  { id: 'hammer', name: 'Hammerhead .50', kind: 'Heavy sniper', price: 15000, lvl: 8, dmg: 400, rps: .8, spread: .001, mag: 5, rel: 3, len: 1.25, col: 0x2b2d42, scope: 1 },
  { id: 'buzzsaw', name: 'Buzzsaw LMG', kind: 'Light machine gun', price: 16000, lvl: 8, dmg: 42, rps: 12, spread: .03, mag: 100, rel: 4, len: 1, col: 0x556b2f, auto: 1 },
  { id: 'spinstorm', name: 'Spinstorm Minigun', kind: 'Minigun', price: 22000, lvl: 9, dmg: 30, rps: 24, spread: .045, mag: 300, rel: 5, len: .95, col: 0x9aa4b8, auto: 1, spin: 1 },
  { id: 'flare', name: 'Flare Popper', kind: 'Flare gun', price: 2200, lvl: 3, boom: 3, rps: 1, spread: 0, mag: 1, rel: 1.6, len: .36, col: 0xff6fae, proj: { v: 40, g: 6 } },
  { id: 'thumper', name: 'Thumper', kind: 'Grenade launcher', price: 18000, lvl: 8, boom: 7, rps: 1.4, spread: 0, mag: 6, rel: 2.8, len: .7, col: 0x6b705c, proj: { v: 30, g: 14 } },
  { id: 'rpg', name: 'Ka-Blam RPG', kind: 'Rocket launcher', price: 25000, lvl: 10, boom: 9, rps: .7, spread: 0, mag: 1, rel: 2.6, len: 1.25, col: 0x4c7a3d, proj: { v: 52, g: 0 } }
];
const GUN = Object.fromEntries(GUNS.map(g => [g.id, g]));
