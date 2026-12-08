
  /* ---------- weapons (keys 1-9, 0, then Q/Tab/wheel) ---------- */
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
    // the better guns: pierce = people one bullet passes through, head = headshot chance, gore = how its kills look,
    // tc = tracer colour, tw = tracer width, boomR = blast radius for launcher shells
    { id: 'revolver', name: 'Hand Cannon', price: 4000, kind: 'hit', dmg: 110, rate: .42, spread: .01, range: 980, pellets: 1, ammo: 72, ammoBuy: 48, ammoCost: 300, auto: false, snd: [420, .09], col: '#8a8f99', pierce: 2, head: .55, tw: 3 },
    { id: 'autoshot', name: 'Auto Shotgun', price: 9000, kind: 'hit', dmg: 22, rate: .2, spread: .2, range: 470, pellets: 8, ammo: 96, ammoBuy: 64, ammoCost: 600, auto: true, snd: [240, .12], col: '#2c2f36', blast: true },
    { id: 'goldsmg', name: 'Gold SMGs', price: 12000, kind: 'hit', dmg: 34, rate: .045, spread: .045, range: 760, pellets: 1, ammo: 700, ammoBuy: 450, ammoCost: 900, auto: true, snd: [1350, .03], col: '#e8b923', head: .25, tc: '#ffe27a' },
    { id: 'sniper', name: 'Sniper Rifle', price: 15000, kind: 'hit', dmg: 260, rate: .95, spread: 0, range: 1500, pellets: 1, ammo: 36, ammoBuy: 24, ammoCost: 800, auto: false, snd: [300, .16], col: '#3b4a3a', pierce: 3, head: .85, tw: 3.2 },
    { id: 'launcher', name: 'Grenade Launcher', price: 18000, kind: 'rocket', dmg: 300, rate: .5, range: 1000, ammo: 36, ammoBuy: 24, ammoCost: 1200, auto: true, snd: [200, .12], col: '#4f5a2e', boomR: 100, shell: true },
    { id: 'laser', name: 'Laser Rifle', price: 30000, kind: 'hit', dmg: 130, rate: .1, spread: .008, range: 1300, pellets: 1, ammo: 400, ammoBuy: 250, ammoCost: 2000, auto: true, snd: [2200, .05], col: '#e8f6ff', pierce: 6, gore: 'blast', tc: '#5ff4ff', tw: 3.4 },
    { id: 'gibray', name: 'Gib Ray', price: 50000, kind: 'hit', dmg: 400, rate: .28, spread: .01, range: 1000, pellets: 1, ammo: 120, ammoBuy: 80, ammoCost: 3000, auto: true, snd: [90, .2], col: '#b13cff', pierce: 99, gore: 'boom', tc: '#e066ff', tw: 5 },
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
  const SKIN = ['#f6d1b0', '#e8b48a', '#c98d5f', '#a0663e', '#7a4a2b', '#5a3620'];
  const HAIR = ['#2b1d14', '#4a2f1d', '#8a5a2b', '#d8b45a', '#1a1a1a', '#b3402a', '#9a9aa0', '#e9e1cf'];
  const SHIRT = ['#e85d5d', '#4fa3e8', '#5ec47a', '#f0c53e', '#a86be0', '#ff8f4f', '#f5f5f5', '#3b4252', '#e86fb0', '#36c9c9'];
  const PANTS = ['#2e3a59', '#3a3f4c', '#5b4636', '#6b7280', '#24292f', '#4a5a7a'];
  const KINDS = {
    civ: { hp: 60, sp: 62, run: 150 },
    gang: { hp: 90, sp: 66, run: 160, gun: 'pistol', shirt: '#2f8f3a', band: '#1f5a24', fight: true },
    cop: { hp: 100, sp: 70, run: 180, gun: 'pistol', shirt: '#2c4f9e', pants: '#1d2f5e', cap: '#1d2f5e', fight: true, law: true },
    swat: { hp: 220, sp: 66, run: 165, gun: 'smg', shirt: '#22262e', pants: '#1a1d23', helmet: '#15181d', fight: true, law: true, armor: .45 },
    player: { hp: 100, sp: 170, run: 170 },
    // zombie mode: they shamble (or sprint) at you and bite; bite = damage, bcd = seconds between bites
    zombie: { hp: 80, sp: 46, run: 46, zombie: true, bite: 9, bcd: .8 },
    runner: { hp: 55, sp: 148, run: 148, zombie: true, bite: 6, bcd: .6 },
    brute: { hp: 420, sp: 56, run: 56, zombie: true, bite: 24, bcd: 1.3, big: 1.45 },
  };
  const ZSKIN = ['#8fbf6a', '#7aa65a', '#a3c48a', '#6f9a6a', '#9fb38a'], ZCLOTH = ['#5b6b5a', '#6b5a4a', '#4a5560', '#7a6a5a', '#5a4a5a', '#3f4a3a'];

  /* ---------- the shop (B, or the SHOP button): guns, gear for this run, cars delivered to you, upgrades for good ---------- */
  const SHOP_TABS = [['guns', 'GUNS'], ['gear', 'GEAR'], ['cars', 'CARS'], ['up', 'UPGRADES']];
  const GEAR = [
    { id: 'aid', name: 'First Aid', price: 250, text: 'Heals you to full', ic: 'aid' },
    { id: 'armor', name: 'Body Armor', price: 600, text: 'Full armor', ic: 'armor' },
    { id: 'ammo', name: 'Ammo Crate', price: 2000, text: 'Refills every gun you own', ic: 'ammo' },
    { id: 'nades', name: 'Grenade Pack', price: 800, text: '+6 grenades', ic: 'nade' },
    { id: 'bribe', name: 'Bribe the Cops', price: 1500, text: 'Lose every star', ic: 'star', city: true },
    { id: 'strike', name: 'Airstrike', price: 6000, text: 'Bombs rain on enemies near you', ic: 'bomb' },
    { id: 'medkits', name: 'Mega Heal', price: 1800, text: 'Full health, full armor', ic: 'aid' },
    { id: 'clear', name: 'Fresh Paint', price: 900, text: 'Fixes the car you are in', ic: 'wrench' },
  ];
  const CAR_BUY = [
    { id: 'compact', price: 400 }, { id: 'pickup', price: 800 }, { id: 'muscle', price: 1200 }, { id: 'sports', price: 1600 },
    { id: 'van', price: 1000 }, { id: 'taxi', price: 700 }, { id: 'police', price: 2500 }, { id: 'swat', price: 5000 },
  ];
  // permanent upgrades: one price per level
  const UPGRADES = [
    { id: 'hp', name: 'Toughness', text: '+25 max health', prices: [2500, 6000, 15000] },
    { id: 'kev', name: 'Kevlar', text: 'Start with +50 armor', prices: [4000, 12000] },
    { id: 'feet', name: 'Fast Feet', text: '+12% running speed', prices: [3000, 9000] },
    { id: 'cash', name: 'Deep Pockets', text: '+25% cash from pickups', prices: [5000, 15000] },
    { id: 'heat', name: 'Low Profile', text: '-20% police heat', prices: [4000, 10000] },
    { id: 'mags', name: 'Big Mags', text: '+50% starting ammo', prices: [8000] },
    { id: 'wheels', name: 'Tough Wheels', text: 'Your cars take 30% less damage', prices: [6000] },
    { id: 'slayer', name: 'Zombie Slayer', text: '+50% damage to zombies', prices: [10000] },
  ];
  const UBY = Object.fromEntries(UPGRADES.map(u => [u.id, u]));

  /* ---------- the city's special places ---------- */
  const SHOPS = { gun: { name: 'GUN SHOP', col: '#ff4d4d' }, spray: { name: 'RESPRAY', col: '#4dd2ff' } };
  const sprayCost = stars => 400 + stars * 350;

  /* ---------- rampages: a skull pickup starts a timed challenge ---------- */
  const RAMPAGES = [
    { id: 'r-smg', w: 'smg', n: 25, t: 60, text: 'Kill 25 people with the SMG', cash: 2500 },
    { id: 'r-shotgun', w: 'shotgun', n: 20, t: 60, text: 'Kill 20 people with the shotgun', cash: 3000 },
    { id: 'r-grenade', w: 'grenade', n: 18, t: 60, text: 'Blow up 18 people with grenades', cash: 3500 },
    { id: 'r-flamer', w: 'flamer', n: 25, t: 60, text: 'Torch 25 people with the flamethrower', cash: 4500 },
    { id: 'r-rocket', w: 'rocket', n: 30, t: 60, text: 'Blast 30 people with rockets', cash: 6000 },
    { id: 'r-minigun', w: 'minigun', n: 45, t: 60, text: 'Shred 45 people with the minigun', cash: 8000 },
    { id: 'r-car', w: 'car', n: 15, t: 60, text: 'Run over 15 people', cash: 4000 },
    { id: 'r-head', w: 'rifle', n: 12, t: 75, text: 'Get 12 headshots with the rifle', cash: 5000, heads: true },
  ];

  /* ---------- mayhem combos ---------- */
  const COMBO_NAMES = ['', '', 'DOUBLE KILL', 'TRIPLE KILL', 'MULTI KILL', 'MAYHEM!', 'CARNAGE!', 'BLOODBATH!', 'MASSACRE!', 'UNSTOPPABLE!', 'CITY WRECKER!'];
