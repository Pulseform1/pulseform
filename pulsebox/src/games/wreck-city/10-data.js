
  /* ---------- weapons (keys 1-9, 0, then Q/Tab/wheel); a gun you buy is yours for good, with unlimited ammo ---------- */
  // kind: hit = instant bullets, flame = fire stream, rocket = exploding projectile, throw = grenade
  // gore: how a kill with it tends to look. ammo is what you carry at the start of a run (Infinity for the pistol).
  const WEAPONS = [
    { id: 'pistol', name: 'Pistol', price: 0, kind: 'hit', dmg: 36, rate: .26, spread: .018, range: 720, pellets: 1, ammo: Infinity, ammoBuy: 0, ammoCost: 0, auto: false, snd: [900, .05], col: '#3a3f4c' },
    { id: 'smg', name: 'SMG', price: 1500, kind: 'hit', dmg: 22, rate: .075, spread: .05, range: 640, pellets: 1, ammo: 360, ammoBuy: 240, ammoCost: 200, auto: true, snd: [1200, .03], col: '#2d3340' },
    { id: 'shotgun', name: 'Shotgun', price: 2500, kind: 'hit', dmg: 19, rate: .72, spread: .22, range: 430, pellets: 9, ammo: 50, ammoBuy: 40, ammoCost: 250, auto: false, snd: [260, .14], col: '#6b4b2a', blast: true },
    { id: 'rifle', name: 'Assault Rifle', price: 5000, kind: 'hit', dmg: 46, rate: .11, spread: .022, range: 920, pellets: 1, ammo: 270, ammoBuy: 180, ammoCost: 400, auto: true, snd: [700, .05], col: '#4a4f3a' },
    { id: 'grenade', name: 'Grenades', price: 3000, kind: 'throw', dmg: 320, rate: .6, range: 520, ammo: 12, ammoBuy: 10, ammoCost: 500, auto: false, snd: [500, .05], col: '#4f6a3a' },
    { id: 'flamer', name: 'Flamethrower', price: 8000, kind: 'flame', dmg: 7, rate: .028, range: 300, ammo: 700, ammoBuy: 500, ammoCost: 700, auto: true, snd: [0, 0], col: '#b0402a' },
    { id: 'rocket', name: 'Rocket Launcher', price: 12000, kind: 'rocket', dmg: 340, rate: 1.05, range: 1200, ammo: 16, ammoBuy: 12, ammoCost: 1200, auto: false, snd: [150, .2], col: '#3d5a3a' },
    { id: 'minigun', name: 'Minigun', price: 20000, kind: 'hit', dmg: 28, rate: .034, spread: .07, range: 760, pellets: 1, ammo: 1200, ammoBuy: 900, ammoCost: 1500, auto: true, snd: [1500, .025], col: '#30343d', spin: true },
    // the better guns: pierce = zombies one bullet passes through, head = headshot chance, gore = how its kills look,
    // tc = tracer colour, tw = tracer width, boomR = blast radius for launcher shells
    { id: 'revolver', name: 'Hand Cannon', price: 4000, kind: 'hit', dmg: 110, rate: .42, spread: .01, range: 980, pellets: 1, ammo: 72, ammoBuy: 48, ammoCost: 300, auto: false, snd: [420, .09], col: '#8a8f99', pierce: 2, head: .55, tw: 3 },
    { id: 'autoshot', name: 'Auto Shotgun', price: 9000, kind: 'hit', dmg: 22, rate: .2, spread: .2, range: 470, pellets: 8, ammo: 96, ammoBuy: 64, ammoCost: 600, auto: true, snd: [240, .12], col: '#2c2f36', blast: true },
    { id: 'goldsmg', name: 'Gold SMGs', price: 12000, kind: 'hit', dmg: 34, rate: .045, spread: .045, range: 760, pellets: 1, ammo: 700, ammoBuy: 450, ammoCost: 900, auto: true, snd: [1350, .03], col: '#e8b923', head: .25, tc: '#ffe27a' },
    { id: 'sniper', name: 'Sniper Rifle', price: 15000, kind: 'hit', dmg: 260, rate: .95, spread: 0, range: 1500, pellets: 1, ammo: 36, ammoBuy: 24, ammoCost: 800, auto: false, snd: [300, .16], col: '#3b4a3a', pierce: 3, head: .85, tw: 3.2 },
    { id: 'launcher', name: 'Grenade Launcher', price: 18000, kind: 'rocket', dmg: 300, rate: .5, range: 1000, ammo: 36, ammoBuy: 24, ammoCost: 1200, auto: true, snd: [200, .12], col: '#4f5a2e', boomR: 100, shell: true },
    { id: 'laser', name: 'Laser Rifle', price: 30000, kind: 'hit', dmg: 130, rate: .1, spread: .008, range: 1300, pellets: 1, ammo: 400, ammoBuy: 250, ammoCost: 2000, auto: true, snd: [2200, .05], col: '#e8f6ff', pierce: 6, gore: 'blast', tc: '#5ff4ff', tw: 3.4 },
    { id: 'gibray', name: 'Pulse Ray', price: 50000, kind: 'hit', dmg: 400, rate: .28, spread: .01, range: 1000, pellets: 1, ammo: 120, ammoBuy: 80, ammoCost: 3000, auto: true, snd: [90, .2], col: '#b13cff', pierce: 99, gore: 'boom', tc: '#e066ff', tw: 5 },
    // the second arsenal: burn = sets zombies alight, chain = lightning jumps to this many more zombies, xb/xd = explosive
    // rounds (blast radius and damage), cluster = bomblets after the blast, vortex = a black hole that pulls zombies in
    { id: 'dualpist', name: 'Dual Pistols', price: 2000, kind: 'hit', dmg: 30, rate: .12, spread: .04, range: 700, pellets: 1, ammo: 400, ammoBuy: 240, ammoCost: 200, auto: true, snd: [950, .04], col: '#5a606c' },
    { id: 'nailgun', name: 'Nail Gun', price: 3500, kind: 'hit', dmg: 28, rate: .085, spread: .03, range: 620, pellets: 1, ammo: 400, ammoBuy: 240, ammoCost: 250, auto: true, snd: [1600, .02], col: '#e0a020', pierce: 2, tc: '#dfe4ec', tw: 1.6 },
    { id: 'dbarrel', name: 'Double Barrel', price: 6000, kind: 'hit', dmg: 21, rate: .85, spread: .27, range: 390, pellets: 14, ammo: 60, ammoBuy: 40, ammoCost: 300, auto: false, snd: [200, .16], col: '#5a3b22', blast: true },
    { id: 'crossbow', name: 'Crossbow', price: 7000, kind: 'hit', dmg: 190, rate: .75, spread: 0, range: 1100, pellets: 1, ammo: 40, ammoBuy: 30, ammoCost: 400, auto: false, snd: [520, .06], col: '#7a5530', pierce: 4, head: .5, tc: '#c8a06a', tw: 2.4 },
    { id: 'lmg', name: 'Light Machine Gun', price: 10000, kind: 'hit', dmg: 40, rate: .07, spread: .06, range: 860, pellets: 1, ammo: 600, ammoBuy: 400, ammoCost: 900, auto: true, snd: [650, .045], col: '#3d4232' },
    { id: 'dragon', name: "Dragon's Breath", price: 11000, kind: 'hit', dmg: 17, rate: .6, spread: .24, range: 420, pellets: 9, ammo: 60, ammoBuy: 40, ammoCost: 600, auto: false, snd: [180, .16], col: '#b0402a', blast: true, burn: 4, tc: '#ff8a3d', tw: 2.2 },
    { id: 'drum', name: 'Drum Gun', price: 13000, kind: 'hit', dmg: 31, rate: .05, spread: .06, range: 700, pellets: 1, ammo: 800, ammoBuy: 500, ammoCost: 900, auto: true, snd: [1050, .035], col: '#6b4b2a' },
    { id: 'tesla', name: 'Tesla Gun', price: 22000, kind: 'hit', dmg: 70, rate: .16, spread: .01, range: 700, pellets: 1, ammo: 300, ammoBuy: 200, ammoCost: 1500, auto: true, snd: [2600, .05], col: '#3a6fa8', chain: 3, tc: '#8fe3ff', tw: 2.6, gore: 'burn' },
    { id: 'boomrifle', name: 'Boom Rifle', price: 26000, kind: 'hit', dmg: 90, rate: .32, spread: .012, range: 900, pellets: 1, ammo: 120, ammoBuy: 80, ammoCost: 1500, auto: true, snd: [340, .1], col: '#7a3a2a', xb: 70, xd: 140, tc: '#ffb347', tw: 3 },
    { id: 'flak', name: 'Flak Cannon', price: 28000, kind: 'hit', dmg: 34, rate: .55, spread: .3, range: 560, pellets: 10, ammo: 80, ammoBuy: 50, ammoCost: 1500, auto: false, snd: [160, .18], col: '#55603a', blast: true, pierce: 2, tc: '#ffd23f', tw: 2 },
    { id: 'cluster', name: 'Cluster Launcher', price: 35000, kind: 'rocket', dmg: 260, rate: .9, range: 1100, ammo: 24, ammoBuy: 16, ammoCost: 2000, auto: false, snd: [170, .2], col: '#6a2f3a', boomR: 100, cluster: 5 },
    { id: 'railgun', name: 'Railgun', price: 40000, kind: 'hit', dmg: 520, rate: 1.1, spread: 0, range: 1600, pellets: 1, ammo: 40, ammoBuy: 24, ammoCost: 2500, auto: false, snd: [110, .25], col: '#2e3a44', pierce: 99, head: .9, gore: 'blast', tc: '#7dff6a', tw: 6 },
    { id: 'plasma', name: 'Plasma Rifle', price: 45000, kind: 'hit', dmg: 150, rate: .12, spread: .01, range: 1100, pellets: 1, ammo: 300, ammoBuy: 200, ammoCost: 2500, auto: true, snd: [1900, .06], col: '#5a2a6a', xb: 45, xd: 90, gore: 'blast', tc: '#ff4dd2', tw: 4 },
    { id: 'nuke', name: 'Mini Nuke', gems: 150, kind: 'rocket', dmg: 900, rate: 2.4, range: 1200, ammo: 6, ammoBuy: 4, ammoCost: 5000, auto: false, snd: [80, .4], col: '#d8c23a', boomR: 270 },
    { id: 'blackhole', name: 'Black Hole Gun', gems: 250, kind: 'rocket', dmg: 999, rate: 2.8, range: 900, ammo: 6, ammoBuy: 4, ammoCost: 6000, auto: false, snd: [60, .5], col: '#1c1030', boomR: 200, vortex: true },
    // the street arsenal: more everyday guns between the others (all use the same bullet code: see fireBullet)
    { id: 'uzi', name: 'Micro SMG', price: 1000, kind: 'hit', dmg: 17, rate: .058, spread: .075, range: 560, pellets: 1, ammo: 400, ammoBuy: 240, ammoCost: 150, auto: true, snd: [1400, .025], col: '#2a2d34', desc: 'Tiny, cheap and sprays fast' },
    { id: 'sawnoff', name: 'Sawed-Off', price: 1800, kind: 'hit', dmg: 20, rate: .55, spread: .32, range: 300, pellets: 8, ammo: 60, ammoBuy: 40, ammoCost: 200, auto: false, snd: [230, .15], col: '#5a3b22', blast: true, desc: 'Point-blank, two barrels of hurt' },
    { id: 'carbine', name: 'Tactical Carbine', price: 4500, kind: 'hit', dmg: 38, rate: .095, spread: .024, range: 860, pellets: 1, ammo: 300, ammoBuy: 180, ammoCost: 350, auto: true, snd: [760, .045], col: '#3a3f2e', desc: 'Accurate full-auto all-rounder' },
    { id: 'slug', name: 'Slug Shotgun', price: 7500, kind: 'hit', dmg: 140, rate: .7, spread: .012, range: 820, pellets: 1, ammo: 60, ammoBuy: 40, ammoCost: 400, auto: false, snd: [250, .15], col: '#3a3f4c', pierce: 3, head: .3, tc: '#ffd88a', tw: 3.4, desc: 'One heavy slug through 3 zombies' },
    { id: 'dmr', name: 'Marksman Rifle', price: 8500, kind: 'hit', dmg: 150, rate: .38, spread: .006, range: 1250, pellets: 1, ammo: 80, ammoBuy: 60, ammoCost: 500, auto: false, snd: [340, .12], col: '#4a4f3a', pierce: 2, head: .7, tw: 2.6, desc: 'Quick, precise headshots' },
    { id: 'harpoon', name: 'Harpoon Gun', price: 16000, kind: 'hit', dmg: 320, rate: .85, spread: 0, range: 1000, pellets: 1, ammo: 30, ammoBuy: 20, ammoCost: 800, auto: false, snd: [400, .08], col: '#2f5a6a', pierce: 8, head: .5, tc: '#d8dde6', tw: 3.2, desc: 'Skewers a whole line of zombies' },
    { id: 'firerifle', name: 'Inferno Rifle', price: 20000, kind: 'hit', dmg: 52, rate: .1, spread: .022, range: 880, pellets: 1, ammo: 300, ammoBuy: 200, ammoCost: 1200, auto: true, snd: [620, .05], col: '#7a3a2a', burn: 3, tc: '#ff8a3d', tw: 2.6, gore: 'burn', desc: 'Full-auto fire rounds' },
    { id: 'stormsmg', name: 'Storm SMG', price: 24000, kind: 'hit', dmg: 32, rate: .07, spread: .04, range: 700, pellets: 1, ammo: 500, ammoBuy: 300, ammoCost: 1400, auto: true, snd: [2000, .03], col: '#2c4a6e', chain: 1, tc: '#8fe3ff', tw: 2.2, gore: 'burn', desc: 'Every bullet arcs to one more' },
    // the oddball arsenal (g3: fired by gun3Fire in 86b-arsenal.js, which adds its own tricks): mc = muzzle flash colour,
    // quiet = draws far less noise, jam = chance a shot jams, puff = a cloud of smoke, knock = shoves zombies back,
    // burst/gap = shots per trigger and the time between them, bounce = ricochets off walls, chill = [seconds, speed left],
    // leech = health back per kill, stick = [radius, damage, fuse] sticky bomb, seek = homes onto a zombie this far off the aim,
    // ramp = damage builds while you hold the trigger, split = shards from the first zombie hit, ghost = through walls,
    // swarm = homing mini missiles per shot, meteors = what rains down after the beacon lands, hydra = the rocket splits
    // into this many homing heads (each scatters `cluster` bomblets), vortex + meteors = a black hole, then the meteors
    { id: 'peashot', name: 'Pea Shooter', price: 300, kind: 'hit', dmg: 20, rate: .14, spread: .03, range: 560, pellets: 1, ammo: 300, ammoBuy: 200, ammoCost: 80, auto: false, snd: [1300, .03], col: '#c9ccd2', g3: true, quiet: true, head: .3, tw: 1.4, mc: '#fff8d0', desc: 'Puny, but so quiet the dead barely hear it' },
    { id: 'spudgun', name: 'Spud Cannon', price: 450, kind: 'hit', dmg: 70, rate: .95, spread: .06, range: 560, pellets: 1, ammo: 40, ammoBuy: 30, ammoCost: 100, auto: false, snd: [180, .1], col: '#eef0f2', g3: true, knock: 60, tc: '#c8a36a', tw: 5, mc: '#ffe7b0', desc: 'Fires potatoes that bowl zombies over' },
    { id: 'zipgun', name: 'Pipe Pistol', price: 600, kind: 'hit', dmg: 55, rate: .45, spread: .07, range: 520, pellets: 1, ammo: 60, ammoBuy: 40, ammoCost: 100, auto: false, snd: [500, .08], col: '#8c6a52', g3: true, jam: .15, head: .4, tw: 2.6, mc: '#ffb35a', desc: 'Scrap hand cannon. Jams. A lot.' },
    { id: 'flaregun', name: 'Flare Pistol', price: 900, kind: 'hit', dmg: 40, rate: .8, spread: .02, range: 700, pellets: 1, ammo: 30, ammoBuy: 20, ammoCost: 150, auto: false, snd: [600, .1], col: '#f26a1b', g3: true, burn: 6, gore: 'burn', tc: '#ff3b3b', tw: 3.4, mc: '#ff4a3a', desc: 'Slow, but every hit burns' },
    { id: 'blunder', name: 'Blunderbuss', price: 1200, kind: 'hit', dmg: 10, rate: 1.15, spread: .36, range: 320, pellets: 12, ammo: 30, ammoBuy: 20, ammoCost: 150, auto: false, snd: [200, .18], col: '#c9a04a', g3: true, blast: true, puff: true, tc: '#e8d8b0', tw: 1.4, mc: '#ffd27a', desc: 'Antique scattergun in a cloud of smoke' },
    { id: 'lever', name: 'Lever Rifle', price: 1800, kind: 'hit', dmg: 85, rate: .6, spread: .008, range: 1050, pellets: 1, ammo: 60, ammoBuy: 40, ammoCost: 200, auto: false, snd: [380, .1], col: '#b07a42', g3: true, pierce: 2, head: .5, tw: 2.4, desc: 'Old-timer rifle: slow, steady, deadly' },
    { id: 'burst', name: 'Burst Rifle', price: 4000, kind: 'hit', dmg: 36, rate: .38, spread: .012, range: 950, pellets: 1, ammo: 240, ammoBuy: 150, ammoCost: 350, auto: false, snd: [800, .045], col: '#a68a5e', g3: true, burst: 3, gap: .06, tc: '#fff0b0', desc: 'Three-round bursts, dead on target' },
    { id: 'ricochet', name: 'Ricochet Rifle', price: 7000, kind: 'hit', dmg: 44, rate: .11, spread: .03, range: 820, pellets: 1, ammo: 300, ammoBuy: 200, ammoCost: 450, auto: true, snd: [900, .04], col: '#a9b0ba', g3: true, bounce: 1, tc: '#ffe066', tw: 2, mc: '#ffe066', desc: 'Bullets bounce off walls round corners' },
    { id: 'flechette', name: 'Flechette Shotgun', price: 9500, kind: 'hit', dmg: 24, rate: .62, spread: .11, range: 620, pellets: 7, ammo: 60, ammoBuy: 40, ammoCost: 500, auto: false, snd: [240, .14], col: '#3d5a55', g3: true, pierce: 3, blast: true, tc: '#d0d6e0', tw: 1.4, desc: 'Steel darts that go through 3 zombies' },
    { id: 'bloodlet', name: 'Bloodletter', price: 12000, kind: 'hit', dmg: 80, rate: .26, spread: .01, range: 850, pellets: 1, ammo: 120, ammoBuy: 80, ammoCost: 600, auto: false, snd: [420, .08], col: '#5a1420', g3: true, leech: 5, head: .45, tc: '#ff2a4a', tw: 2.6, mc: '#ff3a5a', desc: 'Every kill heals you a little' },
    { id: 'cryo', name: 'Frost Rifle', price: 14000, kind: 'hit', dmg: 34, rate: .085, spread: .03, range: 760, pellets: 1, ammo: 400, ammoBuy: 250, ammoCost: 900, auto: true, snd: [1800, .04], col: '#e8f1f6', g3: true, chill: [2, .45], tc: '#bff0ff', tw: 2.2, mc: '#bff7ff', desc: 'Freezing rounds slow zombies to a crawl' },
    { id: 'sticky', name: 'Sticky Launcher', price: 15000, kind: 'hit', dmg: 25, rate: .5, spread: .015, range: 760, pellets: 1, ammo: 60, ammoBuy: 40, ammoCost: 900, auto: false, snd: [260, .1], col: '#7bc23a', g3: true, stick: [90, 220, .9], tc: '#c6ff4d', tw: 3.2, mc: '#c6ff4d', desc: 'Sticky bombs that blow a moment later' },
    { id: 'seeker', name: 'Seeker SMG', price: 17000, kind: 'hit', dmg: 24, rate: .06, spread: .05, range: 720, pellets: 1, ammo: 600, ammoBuy: 400, ammoCost: 1100, auto: true, snd: [1700, .03], col: '#1f2629', g3: true, seek: .5, tc: '#9dff3a', tw: 1.8, mc: '#b8ff6a', desc: 'Smart rounds bend toward zombies' },
    { id: 'sawblade', name: 'Saw Launcher', price: 19000, kind: 'hit', dmg: 110, rate: .55, spread: .01, range: 900, pellets: 1, ammo: 50, ammoBuy: 30, ammoCost: 1000, auto: false, snd: [700, .1], col: '#e8741c', g3: true, pierce: 5, bounce: 2, gore: 'blast', tc: '#e8eef5', tw: 4.5, desc: 'Sawblades slice 5 deep and bounce' },
    { id: 'sunlance', name: 'Sun Lance', price: 32000, kind: 'hit', dmg: 45, rate: .065, spread: .006, range: 1100, pellets: 1, ammo: 500, ammoBuy: 300, ammoCost: 2000, auto: true, snd: [1100, .05], col: '#dcab2c', g3: true, ramp: 1.2, pierce: 3, burn: 2, gore: 'burn', tc: '#ffd84a', tw: 3, mc: '#ffe27a', desc: 'A sunbeam that burns hotter the longer you hold it' },
    { id: 'prism', name: 'Prism Splitter', price: 45000, kind: 'hit', dmg: 120, rate: .2, spread: .008, range: 1100, pellets: 1, ammo: 200, ammoBuy: 120, ammoCost: 2500, auto: true, snd: [2400, .05], col: '#20243a', g3: true, split: 5, gore: 'blast', tc: '#ffffff', tw: 3.2, mc: '#e8f6ff', desc: 'Each beam shatters into a rainbow on hit' },
    { id: 'quake', name: 'Shockwave Cannon', price: 60000, kind: 'hit', dmg: 40, rate: .75, spread: .5, range: 380, pellets: 9, ammo: 60, ammoBuy: 40, ammoCost: 3000, auto: false, snd: [70, .3], col: '#55603a', g3: true, pierce: 4, knock: 110, chill: [.8, .3], blast: true, tc: '#bfe9ff', tw: 2.4, mc: '#bfe9ff', desc: 'A blast wave that hurls crowds back' },
    { id: 'swarm', name: 'Swarm Launcher', gems: 100, kind: 'rocket', dmg: 170, rate: 1, range: 1200, ammo: 24, ammoBuy: 16, ammoCost: 4000, auto: false, snd: [150, .2], col: '#3a4250', g3: true, boomR: 70, swarm: 4, mc: '#ffb347', desc: 'Four homing missiles every shot' },
    { id: 'wraith', name: 'Wraith Rifle', gems: 200, kind: 'hit', dmg: 600, rate: .75, spread: 0, range: 1700, pellets: 1, ammo: 40, ammoBuy: 24, ammoCost: 5000, auto: false, snd: [90, .3], col: '#1d1a2b', g3: true, ghost: true, pierce: 99, head: .95, gore: 'blast', tc: '#6dffd8', tw: 5, mc: '#6dffd8', desc: 'Ghost rounds pass through walls and crowds' },
    { id: 'starfall', name: 'Starfall', gems: 300, kind: 'rocket', dmg: 400, rate: 2.2, range: 1100, ammo: 6, ammoBuy: 4, ammoCost: 7000, auto: false, snd: [60, .5], col: '#141a3a', g3: true, boomR: 110, meteors: 8, mc: '#9fb4ff', desc: 'Calls a meteor shower down on the spot' },
    // the gem arsenal: gems = a price in Red Gems (the headquarters' currency, 92-hq-core.js) instead of cash; the shop shows these
    // last, in purple. The five above (swarm, nuke, wraith, blackhole, starfall) moved to gems too; these five were made for it.
    { id: 'needler', name: 'Hexfang Needler', gems: 60, kind: 'hit', dmg: 30, rate: .065, spread: .04, range: 820, pellets: 1, ammo: 600, ammoBuy: 400, ammoCost: 1500, auto: true, snd: [1900, .03], col: '#2b1f3a', g3: true, seek: .45, chill: [1.2, .6], leech: 2, tc: '#b6ff3a', tw: 1.8, mc: '#c8ff6a', desc: 'Homing venom needles: they slow zombies and every kill heals you' },
    { id: 'lantern', name: 'Storm Lantern', gems: 120, kind: 'hit', dmg: 120, rate: .34, spread: .01, range: 950, pellets: 1, ammo: 150, ammoBuy: 100, ammoCost: 2500, auto: true, snd: [700, .1], col: '#2a3f5a', g3: true, chain: 5, xb: 60, xd: 120, gore: 'burn', tc: '#bff3ff', tw: 3.6, mc: '#d8f8ff', desc: 'Ball lightning: it bursts, then arcs through 5 more zombies' },
    { id: 'banshee', name: 'Banshee Scattergun', gems: 180, kind: 'hit', dmg: 30, rate: .85, spread: .2, range: 560, pellets: 8, ammo: 60, ammoBuy: 40, ammoCost: 3000, auto: false, snd: [150, .2], col: '#e8e4f0', g3: true, blast: true, ghost: true, pierce: 3, knock: 70, burst: 2, gap: .14, tc: '#d9c8ff', tw: 2, mc: '#e6d8ff', desc: 'Two wailing blasts that pass through walls and hurl zombies back' },
    { id: 'hydra', name: 'Hydra Launcher', gems: 350, kind: 'rocket', dmg: 300, rate: 1.25, range: 1200, ammo: 18, ammoBuy: 12, ammoCost: 6000, auto: false, snd: [130, .25], col: '#1f3a2e', g3: true, boomR: 90, hydra: 3, cluster: 3, mc: '#7dffb0', desc: 'One rocket splits into 3 homing heads that each scatter bombs' },
    { id: 'singular', name: 'Singularity', gems: 500, kind: 'rocket', dmg: 999, rate: 2.6, range: 1000, ammo: 6, ammoBuy: 4, ammoCost: 9000, auto: false, snd: [50, .5], col: '#0e0a1c', g3: true, boomR: 230, vortex: true, meteors: 6, mc: '#d08bff', desc: 'A black hole drags the crowd in, then a meteor storm hits it' },
    // the Death Wheel's prize (85-menu.js): wheel = never sold, only won on its thin golden slot (about 1 spin in 100)
    { id: 'fortune', name: 'Grim Fortune', wheel: true, kind: 'hit', dmg: 60, rate: .42, spread: .012, range: 1000, pellets: 1, ammo: 240, ammoBuy: 150, ammoCost: 2500, auto: true, snd: [600, .08], col: '#1a1410', g3: true, burst: 3, gap: .07, seek: .4, split: 3, leech: 3, burn: 2, gore: 'burn', tc: '#ffd23f', tw: 2.8, mc: '#ffe27a', desc: 'Golden skull rounds in 3-shot bursts: they hunt zombies, shatter into rainbow shards, burn, and every kill heals you' },
    // the legendary five: quest = never sold, never won, only earned by finishing its super-hard quest (questCheck in
    // 72-meta.js gives it the moment v(S) reaches n; the shop shows it as a black silhouette until then)
    { id: 'oath', name: "Warden's Oath", quest: { t: 'Reach wave 40 in Endless Waves', n: 40, v: s => s.zbest || 0 }, kind: 'hit', dmg: 95, rate: .085, spread: .014, range: 1250, pellets: 1, ammo: 600, ammoBuy: 400, ammoCost: 3000, auto: true, snd: [520, .08], col: '#ece6d6', g3: true, pierce: 4, chain: 3, burn: 3, knock: 30, head: .4, gore: 'burn', tc: '#fff4c4', tw: 3, mc: '#fff1a8', desc: 'Holy fire on full auto: every round pierces 4, arcs lightning to 3 more and sets them ablaze' },
    { id: 'thousand', name: 'Thousandfold', quest: { t: 'Kill 1,000 zombies in a single run', n: 1000, v: s => Math.max(+s.bk.city || 0, +s.bk.zombie || 0, GS && GS.real && !K.bot ? GS.kills || 0 : 0) }, kind: 'hit', dmg: 42, rate: .04, spread: .07, range: 900, pellets: 1, ammo: 2000, ammoBuy: 1200, ammoCost: 3000, auto: true, snd: [1500, .03], col: '#2a2e36', g3: true, seek: .35, split: 2, bounce: 1, leech: 1, tc: '#ff6a3a', tw: 2, mc: '#ffb36a', desc: 'A six-barrel storm of hunting rounds that shatter on hit and bounce off walls; every kill heals' },
    { id: 'crown', name: 'Crownbreaker', quest: { t: 'Defeat 100 bosses', n: 100, v: s => s.st.bosses }, kind: 'rocket', dmg: 320, rate: 1.1, range: 1250, ammo: 30, ammoBuy: 20, ammoCost: 6000, auto: false, snd: [120, .25], col: '#7a0f16', g3: true, boomR: 95, swarm: 6, cluster: 4, mc: '#ff5a5a', desc: 'Six homing royal missiles a shot, and every one scatters a ring of bombs' },
    { id: 'frenzy', name: 'Frenzy Engine', quest: { t: 'Get a x40 combo', n: 40, v: s => s.st.combo }, kind: 'hit', dmg: 34, rate: .5, spread: .22, range: 620, pellets: 9, ammo: 90, ammoBuy: 60, ammoCost: 3000, auto: true, snd: [180, .18], col: '#22252c', g3: true, blast: true, burst: 3, gap: .09, pierce: 3, burn: 2, knock: 60, gore: 'burn', tc: '#ffb35a', tw: 2, mc: '#ff8a2a', desc: 'A revving shotgun that fires 3 burning blasts in a row: they go through 3 and hurl the crowd back' },
    { id: 'oracle', name: "Oracle's Eye", quest: { t: 'Get 5,000 headshots', n: 5000, v: s => s.st.heads }, kind: 'hit', dmg: 900, rate: .7, spread: 0, range: 1900, pellets: 1, ammo: 40, ammoBuy: 24, ammoCost: 6000, auto: false, snd: [80, .3], col: '#e4eef0', g3: true, ghost: true, pierce: 99, head: .99, split: 6, chain: 4, gore: 'blast', tc: '#6dfff0', tw: 5, mc: '#9ffff6', desc: 'Sees through walls: one shot through everything, it shatters into 6 shards and arcs to 4 more' },
  ];
  const WBY = Object.fromEntries(WEAPONS.map(w => [w.id, w]));

  /* ---------- cars ---------- */
  // len/wid in pixels; maxV px/s; acc px/s²; turn rad/s at speed; grip: how quickly sideways slide dies
  const CARS = {
    compact: { name: 'Bubble', len: 48, wid: 26, hp: 170, maxV: 430, acc: 540, turn: 3.1, grip: 7.5, mass: .8, cols: ['#ff8a3d', '#6cc4ff', '#9be15d', '#ff6fa8', '#ffe066'] },
    sedan: { name: 'Cruiser', len: 56, wid: 28, hp: 210, maxV: 480, acc: 560, turn: 2.8, grip: 7, mass: 1, cols: ['#e8e8ee', '#3d7fd6', '#c33c3c', '#454b57', '#2f9e6f', '#8a5cd1'] },
    taxi: { name: 'Taxi', len: 56, wid: 28, hp: 210, maxV: 490, acc: 560, turn: 2.8, grip: 7, mass: 1, cols: ['#ffd23f'], sign: true },
    sports: { name: 'Bolt GT', len: 56, wid: 27, hp: 180, maxV: 650, acc: 820, turn: 3, grip: 6.2, mass: .9, cols: ['#ff2e4d', '#ffcc00', '#1fd1a5', '#f06bff'], stripe: true },
    muscle: { name: 'Thunder', len: 60, wid: 29, hp: 240, maxV: 580, acc: 700, turn: 2.6, grip: 5.4, mass: 1.15, cols: ['#2b2f3a', '#e14b2b', '#2c64c9', '#f3f3f3'], stripe: true },
    pickup: { name: 'Hauler', len: 60, wid: 30, hp: 270, maxV: 450, acc: 520, turn: 2.6, grip: 6.5, mass: 1.3, cols: ['#7b5b3a', '#3e7d4a', '#b8b8b8', '#c14a3a'], bed: true },
    van: { name: 'Box Van', len: 66, wid: 32, hp: 330, maxV: 400, acc: 430, turn: 2.3, grip: 6.5, mass: 1.6, cols: ['#f5f5f5', '#8fb7d6', '#e9c46a'], box: true },
    police: { name: 'Police', len: 58, wid: 28, hp: 280, maxV: 590, acc: 720, turn: 2.9, grip: 7, mass: 1.2, cols: ['#f5f7fa'], cop: true },
    swat: { name: 'SWAT Truck', len: 72, wid: 35, hp: 760, maxV: 480, acc: 520, turn: 2.3, grip: 7, mass: 2.4, cols: ['#1e2229'], box: true, cop: true },
  };
  const TRAFFIC = ['compact', 'compact', 'sedan', 'sedan', 'sedan', 'taxi', 'sports', 'muscle', 'pickup', 'van'];

  /* ---------- people ---------- */
  // nobody alive is left in this town but you: everyone out there is one of the dead
  const KINDS = {
    player: { hp: 100, sp: 170, run: 170 },
    // they shamble (or sprint) at you and bite; bite = damage, bcd = seconds between bites. Out in Zombie Town they
    // wander until they see or hear you (gunfire is loud)
    zombie: { hp: 80, sp: 46, run: 46, zombie: true, bite: 9, bcd: .8 },
    runner: { hp: 55, sp: 148, run: 148, zombie: true, bite: 6, bcd: .6 },
    brute: { hp: 420, sp: 56, run: 56, zombie: true, bite: 24, bcd: 1.3, big: 1.45 },
    // the town's police and SWAT, dead and still in uniform: they come when the noise level (stars) goes up
    zcop: { hp: 130, sp: 82, run: 82, zombie: true, bite: 11, bcd: .7, law: true, gun: 'pistol', shirt: '#2c4f9e', pants: '#1d2f5e', cap: '#1d2f5e' },
    zswat: { hp: 280, sp: 64, run: 64, zombie: true, bite: 17, bcd: .9, law: true, gun: 'smg', armor: .45, shirt: '#22262e', pants: '#1a1d23', helmet: '#15181d', big: 1.12 },
    // the end-of-wave bosses in Endless Waves (type, size and strength are set per boss: see BOSSES)
    boss: { hp: 1000, sp: 60, run: 60, zombie: true, bite: 22, bcd: 1.1, boss: true },
  };
  // the boss at the end of every wave: the four take turns, and every lap they come back bigger, tougher and
  // faster, with more cards up their sleeve (each later lap adds another ability)
  // ab: charge = winds up, then barrels at you; summon = screams a pack of runners in; spit = lobs acid that pools
  // on the ground; slam = pounds the ground in a shockwave; pop = bursts when it dies (do not stand next to it)
  const BOSSES = [
    { id: 'butcher', name: 'THE BUTCHER', hp: 900, sp: 70, bite: 22, big: 2.0, ab: ['charge'], shirt: '#d8d0c0', pants: '#3a2a2a', skin: '#8fa86a', hair: '#86a062' },
    { id: 'screamer', name: 'THE SCREAMER', hp: 800, sp: 64, bite: 16, big: 1.7, ab: ['summon'], shirt: '#5a2a6a', pants: '#2a1d33', skin: '#a3b88a', hair: '#e9e1cf' },
    { id: 'bloater', name: 'THE BLOATER', hp: 1300, sp: 44, bite: 20, big: 2.35, ab: ['spit', 'pop'], shirt: '#8a8a3a', pants: '#4a4a2a', skin: '#b5c45a', hair: '#a6b650' },
    { id: 'tank', name: 'THE TANK', hp: 2100, sp: 52, bite: 32, big: 2.8, ab: ['slam'], armor: .3, shirt: '#3a3f4c', pants: '#24292f', skin: '#7a9a6a', helmet: '#22262e' },
  ];
  const BOSS_RANK = ['', 'ELDER ', 'ALPHA ', 'NIGHTMARE ', 'APEX '];
  const BOSS_EXTRA = ['summon', 'charge', 'slam', 'spit'];   // a later lap hands each boss the next of these it lacks
  const ZSKIN = ['#8fbf6a', '#7aa65a', '#a3c48a', '#6f9a6a', '#9fb38a'], ZCLOTH = ['#5b6b5a', '#6b5a4a', '#4a5560', '#7a6a5a', '#5a4a5a', '#3f4a3a'];

  /* ---------- the shop (from the menu, never during a run): guns kept forever with unlimited ammo, upgrades,
     cars for your garage (your ride is parked by you at the start of every run) and items you carry into runs ---------- */
  const SHOP_TABS = [['guns', 'Guns'], ['up', 'Upgrades'], ['garage', 'Garage'], ['items', 'Items']];
  const ITEMS = [
    { id: 'bribe', name: 'Decoy', price: 2000, key: 'J', text: 'Zombie Town: a loud decoy drops the noise to zero', ic: 'star' },
  ];
  const ITEM_MAX = 9;
  // the kit: gear you stock up on in the Items tab that works by itself (no key to press). start = used up when a run
  // begins; the others are used the moment they are needed. They live in S.items next to the decoys.
  const KIT = [
    { id: 'vest', name: 'Kevlar Vest', price: 700, start: true, text: 'Next run: start with +50 armor', ic: 'armor' },
    { id: 'plate', name: 'Riot Plate', price: 1600, start: true, text: 'Next run: start with full armor', ic: 'plate' },
    { id: 'aidkit', name: 'First Aid Kit', price: 600, text: 'Heals 60 by itself when your health drops under 25%', ic: 'aid' },
    { id: 'wind', name: 'Second Wind', price: 4000, text: 'Cheat death once: get back up with half health', ic: 'heart' },
    { id: 'toolkit', name: 'Repair Kit', price: 900, text: 'Fixes your car by itself when it is about to blow up', ic: 'wrench' },
    { id: 'luck', name: 'Lucky Charm', price: 1500, start: true, text: 'Next run: +50% cash from kills and pickups', ic: 'clover' },
    { id: 'brain', name: 'Brain Food', price: 1200, start: true, text: 'Next run: +50% XP', ic: 'brain' },
    { id: 'adren', name: 'Adrenaline Shot', price: 1100, text: 'When your health drops under 30%: +35 health and you run 40% faster for 6 s', ic: 'adren' },
    { id: 'drink', name: 'Energy Drink', price: 700, start: true, text: 'Next run: you run 15% faster', ic: 'drink' },
    { id: 'vitamin', name: 'Vitamins', price: 800, start: true, text: 'Next run: +25 max health', ic: 'vitamin' },
    { id: 'tires', name: 'Spare Tires', price: 1000, start: true, text: 'Next run: every car you drive takes 40% less damage', ic: 'tires' },
    { id: 'nitro', name: 'Nitro Can', price: 1300, start: true, text: 'Next run: cars you drive get +20% top speed and acceleration', ic: 'nitro' },
    { id: 'shoe', name: 'Golden Horseshoe', price: 1800, start: true, text: 'Next run: combo kills pay +8% cash per combo step instead of +4%', ic: 'shoe' },
    { id: 'smoke', name: 'Smoke Bomb', price: 900, start: true, text: 'Next Zombie Town run (not Explore or races): you make 40% less noise', ic: 'smoke' },
    { id: 'gemfind', name: 'Gem Finder', price: 2500, start: true, text: 'Next run with Red Gem caches (Zombie Town, Explore or Endless Waves): 1 extra cache at the start, caches turn up 30% more often and 1 more can be out at once', ic: 'gemfind' },
  ];
  const GARAGE = [
    { id: 'compact', price: 1500 }, { id: 'taxi', price: 2500 }, { id: 'pickup', price: 3000 }, { id: 'van', price: 3500 },
    { id: 'muscle', price: 5000 }, { id: 'sports', price: 7000 }, { id: 'police', price: 12000 }, { id: 'swat', price: 25000 },
  ];
  const UPGRADES = [
    { id: 'hp', name: 'Toughness', text: '+25 max health', prices: [2500, 6000, 15000] },
    { id: 'kev', name: 'Kevlar', text: 'Start with +50 armor', prices: [4000, 12000] },
    { id: 'feet', name: 'Fast Feet', text: '+12% running speed', prices: [3000, 9000] },
    { id: 'cash', name: 'Deep Pockets', text: '+25% cash from kills and pickups', prices: [5000, 15000] },
    { id: 'heat', name: 'Low Profile', text: '-20% noise (fewer zombie cops)', prices: [4000, 10000] },
    { id: 'mags', name: 'Quick Trigger', text: 'Every gun fires 20% faster', prices: [8000] },
    { id: 'wheels', name: 'Tough Wheels', text: 'Your cars take 30% less damage', prices: [6000] },
    { id: 'slayer', name: 'Zombie Slayer', text: '+50% damage to every zombie and boss', prices: [10000] },
    { id: 'regen', name: 'Fast Healer', text: 'Catching your breath heals +3 a second and fills 15% more of the bar per level (normally 4 a second, up to 60%)', prices: [5000, 12000] },
    { id: 'magnet', name: 'Magnet Hands', text: 'Grab pickups from further away: +60% reach on foot and +30% in a car per level', prices: [3000, 8000] },
    { id: 'skin', name: 'Thick Skin', text: 'Take 10% less damage on foot per level', prices: [5000, 14000] },
    { id: 'medi', name: 'Field Medic', text: 'Medkits heal 30% more per level', prices: [3500, 9000] },
    { id: 'engine', name: 'Hot Engine', text: 'Cars you drive: +10% top speed and acceleration per level', prices: [6000, 15000] },
    { id: 'ram', name: 'Bull Bar', text: 'Running zombies over: +40% damage per level, and they go flat from a lower speed (300, 260, 220)', prices: [4000, 10000] },
    { id: 'blast', name: 'Big Bang', text: 'Explosions you set off are 15% wider per level', prices: [6000, 16000] },
    { id: 'loot', name: 'Scavenger', text: '4 more health, armor and cash pickups lying around the streets per level', prices: [3000, 8000] },
  ];
  const upL = id => K.bot || !S || !S.up ? 0 : S.up[id] || 0;   // an upgrade's level in a real run (0 in the title-screen demo)
  const UBY = Object.fromEntries(UPGRADES.map(u => [u.id, u]));

  /* ---------- the city's special places ---------- */
  const SHOPS = { gun: { name: 'MEDIC', col: '#ff4d4d' }, spray: { name: 'RESPRAY', col: '#4dd2ff' } };
  const sprayCost = stars => 400 + stars * 350;

  /* ---------- rampages: a skull pickup starts a timed challenge ---------- */
  const RAMPAGES = [
    { id: 'r-smg', w: 'smg', n: 25, t: 60, text: 'Kill 25 zombies with the SMG', cash: 2500 },
    { id: 'r-shotgun', w: 'shotgun', n: 20, t: 60, text: 'Kill 20 zombies with the shotgun', cash: 3000 },
    { id: 'r-grenade', w: 'grenade', n: 18, t: 60, text: 'Blow up 18 zombies with grenades', cash: 3500 },
    { id: 'r-flamer', w: 'flamer', n: 25, t: 60, text: 'Torch 25 zombies with the flamethrower', cash: 4500 },
    { id: 'r-rocket', w: 'rocket', n: 30, t: 60, text: 'Blast 30 zombies with rockets', cash: 6000 },
    { id: 'r-minigun', w: 'minigun', n: 45, t: 60, text: 'Shred 45 zombies with the minigun', cash: 8000 },
    { id: 'r-car', w: 'car', n: 15, t: 60, text: 'Run over 15 zombies', cash: 4000 },
    { id: 'r-head', w: 'rifle', n: 12, t: 75, text: 'Get 12 headshots with the rifle', cash: 5000, heads: true },
  ];

  /* ---------- mayhem combos ---------- */
  const COMBO_NAMES = ['', '', 'DOUBLE KILL', 'TRIPLE KILL', 'MULTI KILL', 'MAYHEM!', 'RAMPAGE!', 'WIPEOUT!', 'UNREAL!', 'UNSTOPPABLE!', 'CITY WRECKER!'];
