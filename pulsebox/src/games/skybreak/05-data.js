/* ---------- data: aircraft, drones, cosmetics, maps, modes, difficulty, bot personalities ----------
   Aircraft names are original and every description names a category, never a real model or maker. Stats are 1-10 for the
   hangar bars; jetSpec() turns them into flight numbers.
     spd top speed · acc thrust · turn pitch rate · roll roll rate · hp airframe · bst afterburner/boost tank · gun cannon · dart missiles (0 = unarmed)
   cat: fighter stealth vector vtol supersonic classic aerobatic airliner cargo experimental (drones: drone)
   eng: 'ab' afterburning jet · 'jet' jet without afterburner · 'fan' high-bypass turbofans · 'prop' piston propeller · 'turboprop' · 'rocket'
   hover: can hover / take off vertically · tv: thrust vectoring · armed: may fire cannon + missiles · heavy: airliner/freighter handling
   look: len/span in metres + two menu colours; the 3D recipe lives in 15-jets (JT_DES). */
const JETS = [
  { id: 'j0', name: 'Sparrow', cls: 'Advanced jet trainer', cat: 'fighter', eng: 'ab', armed: true, price: 0, lvl: 1, desc: 'A tandem-seat advanced trainer with a small afterburner and a centreline cannon pod. Forgiving and steady: every pilot starts here.',
    st: { spd: 5, acc: 5, turn: 6, roll: 6, hp: 5, bst: 5, gun: 4, dart: 3 }, look: { len: 12, span: 9.5, col: ['#ecedeb', '#c4161c'] } },
  { id: 'j26', name: 'Tumbler', cls: 'Aerobatic monoplane', cat: 'aerobatic', eng: 'prop', price: 800, lvl: 1, desc: 'A single-seat piston aerobatic monoplane with a three-blade propeller and a bubble canopy. Slow, but it rolls faster than anything with jets.',
    st: { spd: 1, acc: 5, turn: 9, roll: 10, hp: 3, bst: 2, gun: 0, dart: 0 }, look: { len: 7, span: 7.4, col: ['#f2f2ee', '#d42a20'] } },
  { id: 'j1', name: 'Kestrel', cls: 'Swept-wing day fighter', cat: 'classic', eng: 'jet', armed: true, price: 1200, lvl: 2, desc: 'A 1950s single-engine day fighter with a nose intake, a swept wing and a framed canopy. Light and lively.',
    st: { spd: 5, acc: 5, turn: 7, roll: 8, hp: 4, bst: 4, gun: 6, dart: 3 }, look: { len: 13, span: 12, col: ['#b6bcc2', '#e3b51d'] } },
  { id: 'j27', name: 'Barnstormer', cls: 'Aerobatic biplane', cat: 'aerobatic', eng: 'prop', price: 1500, lvl: 2, desc: 'A tiny two-wing aerobatic biplane with a radial cowling, wire-braced struts and fixed wheel spats. Pure airshow fun.',
    st: { spd: 1, acc: 4, turn: 10, roll: 10, hp: 3, bst: 2, gun: 0, dart: 0 }, look: { len: 6.2, span: 6.1, col: ['#f3c623', '#c0251c'] } },
  { id: 'j2', name: 'Bulwark', cls: 'Twin-engine heavy fighter', cat: 'classic', eng: 'ab', armed: true, price: 1800, lvl: 3, desc: 'A big two-seat 1960s fighter with splitter-plate intakes, bent-up wingtips and a drooping tailplane. Smoky, tough and slow to turn.',
    st: { spd: 6, acc: 6, turn: 4, roll: 4, hp: 9, bst: 5, gun: 6, dart: 6 }, look: { len: 19, span: 12, col: ['#9c8761', '#5a6644'] } },
  { id: 'j3', name: 'Viper Mk II', cls: 'Lightweight multirole fighter', cat: 'fighter', eng: 'ab', armed: true, price: 2400, lvl: 4, desc: 'A single-engine multirole fighter with a chin intake, blended wing roots and a frameless bubble canopy.',
    st: { spd: 6, acc: 7, turn: 7, roll: 7, hp: 5, bst: 6, gun: 7, dart: 5 }, look: { len: 15, span: 10, col: ['#7f8994', '#949ea8'] } },
  { id: 'j28', name: 'Pipit', cls: 'Aerobatic jet trainer', cat: 'aerobatic', eng: 'jet', price: 2800, lvl: 4, desc: 'A small straight-wing jet trainer with wingtip tanks, flown by national display teams. Smooth, precise and made for formation smoke.',
    st: { spd: 3, acc: 5, turn: 8, roll: 9, hp: 4, bst: 4, gun: 0, dart: 0 }, look: { len: 10.5, span: 10, col: ['#1f4fa8', '#f2f2ee'] } },
  { id: 'j4', name: 'Halcyon', cls: 'Mach 2 interceptor', cat: 'supersonic', eng: 'ab', armed: true, price: 3000, lvl: 5, desc: 'A needle-nosed supersonic interceptor with razor-thin stub wings, tip tanks and a T-tail. Catches anything, outturns little.',
    st: { spd: 9, acc: 8, turn: 4, roll: 6, hp: 4, bst: 7, gun: 5, dart: 5 }, look: { len: 20, span: 8, col: ['#b6bcc2', '#e3b51d'] } },
  { id: 'j29', name: 'Citylink', cls: 'Regional jet airliner', cat: 'airliner', eng: 'fan', heavy: true, price: 4000, lvl: 5, desc: 'A slender regional airliner with two turbofans mounted on the rear fuselage and a T-tail. The easiest airliner to land.',
    st: { spd: 4, acc: 3, turn: 3, roll: 3, hp: 8, bst: 3, gun: 0, dart: 0 }, look: { len: 30, span: 23, col: ['#f4f5f6', '#1d5fae'] } },
  { id: 'j5', name: 'Mantis', cls: 'Agile twin-tail fighter', cat: 'fighter', eng: 'ab', armed: true, price: 3600, lvl: 6, desc: 'A twin-engine fighter with big wing-root extensions, nacelles slung under the body and twin fins: very tight turns.',
    st: { spd: 6, acc: 6, turn: 9, roll: 7, hp: 5, bst: 5, gun: 6, dart: 5 }, look: { len: 16, span: 10.5, col: ['#a2adb1', '#7f8e94'] } },
  { id: 'j32', name: 'Packhorse', cls: 'Four-turboprop transport', cat: 'cargo', eng: 'turboprop', heavy: true, price: 5600, lvl: 7, desc: 'A high-wing tactical transport with four turboprops, sponsons for the landing gear and an upswept tail with a loading ramp. Lands almost anywhere.',
    st: { spd: 2, acc: 4, turn: 3, roll: 3, hp: 10, bst: 3, gun: 0, dart: 0 }, look: { len: 30, span: 40, col: ['#6f777e', '#8c949b'] } },
  { id: 'j7', name: 'Talon X', cls: 'Light canard delta', cat: 'fighter', eng: 'ab', armed: true, price: 5200, lvl: 8, desc: 'A light single-engine delta fighter with small canards just behind the cockpit. Turns on a coin and rolls hard.',
    st: { spd: 6, acc: 7, turn: 8, roll: 8, hp: 5, bst: 6, gun: 6, dart: 5 }, look: { len: 16, span: 9.5, col: ['#8b9198', '#4b525a'] } },
  { id: 'j9', name: 'Aurora', cls: 'Tailed delta fighter', cat: 'classic', eng: 'ab', armed: true, price: 6000, lvl: 9, desc: 'A 1960s needle-nosed delta with a nose intake and shock cone. Tiny, fast and with a huge afterburner.',
    st: { spd: 8, acc: 9, turn: 6, roll: 7, hp: 4, bst: 9, gun: 4, dart: 4 }, look: { len: 14, span: 7, col: ['#dde2e5', '#9ba7b1'] } },
  { id: 'j30', name: 'Meridian', cls: 'Narrow-body airliner', cat: 'airliner', eng: 'fan', heavy: true, price: 7200, lvl: 9, desc: 'A single-aisle twin-engine airliner with underwing turbofans, swept wings with winglets and a classic low tail.',
    st: { spd: 5, acc: 3, turn: 2, roll: 2, hp: 9, bst: 3, gun: 0, dart: 0 }, look: { len: 36, span: 34, col: ['#f4f5f6', '#1b3f8a'] } },
  { id: 'j8', name: 'Stormcrow', cls: 'Thrust-vectoring heavy fighter', cat: 'vector', eng: 'ab', armed: true, tv: true, price: 6800, lvl: 10, desc: 'A long twin-engine fighter with canards, a tunnel between its engines and swivelling round nozzles. Flips its nose around at low speed.',
    st: { spd: 6, acc: 7, turn: 8, roll: 6, hp: 8, bst: 6, gun: 8, dart: 7 }, look: { len: 21, span: 14, col: ['#bccbd5', '#6e92af'] } },
  { id: 'j10', name: 'Basilisk', cls: 'Armoured close-support jet', cat: 'classic', eng: 'jet', armed: true, price: 7600, lvl: 11, desc: 'A straight-wing ground-attack jet with two podded engines above the tail and a huge nose cannon. Slow, but it shrugs off hits.',
    st: { spd: 3, acc: 4, turn: 6, roll: 5, hp: 10, bst: 4, gun: 10, dart: 5 }, look: { len: 16.8, span: 18, col: ['#4d5c3e', '#2f3a2c'] }, guns: 3 },
  { id: 'j11', name: 'Seraph', cls: 'Tailless delta fighter', cat: 'fighter', eng: 'ab', armed: true, price: 8400, lvl: 12, desc: 'A single-engine delta with no tailplane at all and half-cone intakes. Smooth, stable and slippery.',
    st: { spd: 7, acc: 6, turn: 6, roll: 7, hp: 6, bst: 6, gun: 6, dart: 7 }, look: { len: 18, span: 12, col: ['#71819a', '#8a99aa'] } },
  { id: 'j6', name: 'Nightjar', cls: 'Stealth short-takeoff fighter', cat: 'vtol', eng: 'ab', armed: true, hover: true, stealth: true, price: 9400, lvl: 13, desc: 'A faceted single-engine stealth fighter with a lift fan behind the cockpit and a rear nozzle that swivels down: it can hover and land vertically.',
    st: { spd: 6, acc: 6, turn: 6, roll: 6, hp: 6, bst: 5, gun: 6, dart: 7 }, look: { len: 15.6, span: 10.7, col: ['#62676d', '#72777d'] } },
  { id: 'j13', name: 'Rook', cls: 'Light attack jet', cat: 'classic', eng: 'jet', armed: true, price: 10400, lvl: 14, desc: 'A short 1950s carrier attack jet with a humped spine and a little delta wing. Stubby, cheeky and wins knife fights.',
    st: { spd: 5, acc: 7, turn: 8, roll: 9, hp: 6, bst: 5, gun: 7, dart: 4 }, look: { len: 12, span: 8.5, col: ['#9aa2a8', '#dfe1e2'] } },
  { id: 'j15', name: 'Corsair', cls: 'Jump jet', cat: 'vtol', eng: 'jet', armed: true, hover: true, price: 11200, lvl: 15, desc: 'A subsonic jump jet with drooping wings, huge intakes and four swivelling nozzles. Hovers, takes off straight up and lands on a pad.',
    st: { spd: 4, acc: 7, turn: 7, roll: 6, hp: 7, bst: 5, gun: 7, dart: 5 }, look: { len: 14, span: 9.2, col: ['#4b5539', '#5b646d'] } },
  { id: 'j14', name: 'Tempest', cls: 'Air-superiority fighter', cat: 'fighter', eng: 'ab', armed: true, price: 11600, lvl: 15, desc: 'A big twin-engine, twin-fin air-superiority fighter with box intakes and a high bubble canopy. No weaknesses.',
    st: { spd: 7, acc: 8, turn: 7, roll: 7, hp: 6, bst: 6, gun: 7, dart: 7 }, look: { len: 19, span: 13, col: ['#7c8894', '#97a2ac'] } },
  { id: 'j16', name: 'Valkyrie', cls: 'Swing-wing carrier fighter', cat: 'classic', eng: 'ab', armed: true, price: 12800, lvl: 16, desc: 'A 1970s two-seat carrier fighter whose wings sweep back as it speeds up. Twin fins, twin engines, long legs.',
    st: { spd: 8, acc: 7, turn: 6, roll: 6, hp: 7, bst: 7, gun: 7, dart: 8 }, look: { len: 19, span: 19.5, col: ['#9aa2a8', '#dfe1e2'] } },
  { id: 'j25', name: 'Shard', cls: 'Faceted stealth attack jet', cat: 'stealth', eng: 'jet', armed: true, stealth: true, price: 13500, lvl: 17, desc: 'A black arrowhead made entirely of flat facets, with a V-tail and slot exhausts that hide its heat. Ugly, quiet and hard to lock.',
    st: { spd: 4, acc: 5, turn: 4, roll: 5, hp: 6, bst: 4, gun: 3, dart: 9 }, look: { len: 20, span: 13.2, col: ['#26282c', '#3a3d42'] } },
  { id: 'j17', name: 'Gyrfalcon', cls: 'Twin-engine canard delta', cat: 'fighter', eng: 'ab', armed: true, price: 15000, lvl: 18, desc: 'A twin-engine canard delta with low intakes under the wing roots. Rolls like a dream.',
    st: { spd: 7, acc: 8, turn: 7, roll: 10, hp: 5, bst: 7, gun: 6, dart: 7 }, look: { len: 15, span: 10.7, col: ['#6c7279', '#7a8087'] } },
  { id: 'j31', name: 'Majesty', cls: 'Wide-body jumbo airliner', cat: 'airliner', eng: 'fan', heavy: true, price: 16500, lvl: 19, desc: 'A four-engine double-deck wide-body with the famous hump over the cockpit. Enormous, majestic and slow to answer the controls.',
    st: { spd: 5, acc: 2, turn: 1, roll: 1, hp: 10, bst: 2, gun: 0, dart: 0 }, look: { len: 56, span: 52, col: ['#f4f5f6', '#b0121b'] } },
  { id: 'j18', name: 'Leviathan', cls: 'Swing-wing strike jet', cat: 'classic', eng: 'ab', armed: true, price: 17500, lvl: 20, desc: 'A two-seat low-level strike jet with swing wings, a very tall fin and thrust reversers. Built to dash under the radar.',
    st: { spd: 7, acc: 6, turn: 4, roll: 4, hp: 9, bst: 7, gun: 7, dart: 9 }, look: { len: 17, span: 14, col: ['#c9a98c', '#7a5a44'] } },
  { id: 'j33', name: 'Mammoth', cls: 'Heavy jet freighter', cat: 'cargo', eng: 'fan', heavy: true, price: 18500, lvl: 21, desc: 'A high-wing strategic freighter with four turbofans, winglets, a T-tail and a rear ramp big enough for a house.',
    st: { spd: 4, acc: 3, turn: 2, roll: 2, hp: 10, bst: 3, gun: 0, dart: 0 }, look: { len: 46, span: 46, col: ['#6c747b', '#868e95'] } },
  { id: 'j19', name: 'Zephyr', cls: 'Carrier strike fighter', cat: 'fighter', eng: 'ab', armed: true, price: 19000, lvl: 22, desc: 'A twin-engine carrier fighter with long wing-root extensions running up to the windscreen and canted twin fins. Turns on air.',
    st: { spd: 6, acc: 6, turn: 10, roll: 7, hp: 5, bst: 6, gun: 6, dart: 6 }, look: { len: 18, span: 12.9, col: ['#8a949d', '#7b858e'] } },
  { id: 'j35', name: 'Heron', cls: 'Tiltrotor', cat: 'experimental', eng: 'turboprop', hover: true, price: 20000, lvl: 23, desc: 'A tiltrotor with two giant proprotors on wingtip nacelles that swing from straight up (hover) to straight ahead (cruise).',
    st: { spd: 3, acc: 4, turn: 4, roll: 4, hp: 7, bst: 3, gun: 0, dart: 0 }, look: { len: 17.5, span: 15, col: ['#717a80', '#899197'] } },
  { id: 'j20', name: 'Solaris', cls: 'Canard delta multirole', cat: 'fighter', eng: 'ab', armed: true, price: 22000, lvl: 24, desc: 'A twin-engine canard delta with a smiling chin intake. Fast, agile and tuned for everything.',
    st: { spd: 8, acc: 8, turn: 8, roll: 8, hp: 6, bst: 8, gun: 7, dart: 7 }, look: { len: 16, span: 11, col: ['#8f979e', '#4b525a'] } },
  { id: 'j12', name: 'Wraithwing', cls: 'Stealth canard interceptor', cat: 'stealth', eng: 'ab', armed: true, stealth: true, price: 22800, lvl: 25, desc: 'A long chined stealth interceptor with canards, a delta wing and canted all-moving fins. Fast and hard to lock.',
    st: { spd: 8, acc: 7, turn: 6, roll: 6, hp: 5, bst: 7, gun: 6, dart: 8 }, look: { len: 20, span: 13, col: ['#34383d', '#43484e'] } },
  { id: 'j24', name: 'Manta', cls: 'Flying-wing stealth triangle', cat: 'stealth', eng: 'jet', armed: true, stealth: true, price: 24000, lvl: 26, desc: 'A tailless triangle: one big flying wing with buried engines, a saw-tooth trailing edge and no fins at all. The hardest aircraft to lock.',
    st: { spd: 5, acc: 5, turn: 5, roll: 5, hp: 8, bst: 5, gun: 4, dart: 9 }, look: { len: 18, span: 26, col: ['#3d4146', '#4a4e54'] } },
  { id: 'j34', name: 'Counterwind', cls: 'Forward-swept research jet', cat: 'experimental', eng: 'ab', armed: true, price: 25500, lvl: 27, desc: 'An experimental fighter whose wings sweep forward instead of back, with close-coupled canards. Twitchy, brilliant at high angles of attack.',
    st: { spd: 7, acc: 7, turn: 10, roll: 9, hp: 4, bst: 6, gun: 6, dart: 5 }, look: { len: 16, span: 14, col: ['#f2f3f4', '#1d3b8a'] } },
  { id: 'j21', name: 'Obsidian', cls: 'Stealth thrust-vectoring fighter', cat: 'vector', eng: 'ab', armed: true, tv: true, stealth: true, price: 27000, lvl: 28, desc: 'A wide, flat stealth fighter with angled intakes, small all-moving fins and swivelling nozzles. Slow to lock, slow to fall.',
    st: { spd: 7, acc: 7, turn: 8, roll: 6, hp: 8, bst: 6, gun: 8, dart: 8 }, look: { len: 20, span: 14, col: ['#7e96a9', '#5a7389'] } },
  { id: 'j22', name: 'Hyperion', cls: 'Mach 3 interceptor', cat: 'supersonic', eng: 'ab', armed: true, price: 30000, lvl: 32, desc: 'A steel interceptor with giant box intakes and two enormous engines. The fastest thing with wings and a seat. Hold on.',
    st: { spd: 10, acc: 10, turn: 4, roll: 6, hp: 5, bst: 10, gun: 5, dart: 7 }, look: { len: 23, span: 14, col: ['#a6acb1', '#c8102e'] } },
  { id: 'j36', name: 'Vesper', cls: 'Rocket research plane', cat: 'experimental', eng: 'rocket', price: 33000, lvl: 35, desc: 'A black rocket-powered research plane with stubby wings and wedge fins. Its rocket burns fierce and short: unbeatable in a straight line.',
    st: { spd: 10, acc: 10, turn: 3, roll: 5, hp: 3, bst: 10, gun: 0, dart: 0 }, look: { len: 15, span: 6.8, col: ['#18191b', '#d8d9db'] } },
  { id: 'j23', name: 'Skybreaker', cls: 'Stealth air-dominance fighter', cat: 'vector', eng: 'ab', armed: true, tv: true, stealth: true, price: 36000, lvl: 40, desc: 'The aircraft the game is named after: a stealth fighter with flat thrust-vectoring nozzles, supersonic cruise and top marks everywhere.',
    st: { spd: 9, acc: 9, turn: 9, roll: 9, hp: 8, bst: 9, gun: 9, dart: 9 }, look: { len: 19, span: 13.5, col: ['#7c828a', '#686e75'] } },
];
// fictional unmanned aircraft for Drone Challenge and practice; not for sale (makeJet builds them like any aircraft, with no cockpit)
const DRONES = [
  { id: 'd0', name: 'Gnat', cls: 'Propeller target drone', cat: 'drone', eng: 'prop', drone: true, price: 0, lvl: 0, desc: 'A small pusher-propeller target drone with a long straight wing and a V-tail.',
    st: { spd: 1, acc: 4, turn: 5, roll: 6, hp: 2, bst: 2, gun: 0, dart: 0 }, look: { len: 6.5, span: 11, col: ['#f26a1b', '#f2f2ee'] } },
  { id: 'd1', name: 'Hornet Target', cls: 'Jet target drone', cat: 'drone', eng: 'jet', drone: true, armed: true, price: 0, lvl: 0, desc: 'A fast jet drone with a dorsal intake and a V-tail, built to play the bad guy.',
    st: { spd: 6, acc: 6, turn: 6, roll: 7, hp: 3, bst: 5, gun: 4, dart: 3 }, look: { len: 9, span: 6.8, col: ['#e34c12', '#efefe9'] } },
  { id: 'd2', name: 'Skate', cls: 'Flying-wing combat drone', cat: 'drone', eng: 'jet', drone: true, armed: true, stealth: true, price: 0, lvl: 0, desc: 'A large tailless flying-wing drone with a buried engine and a kite-shaped planform.',
    st: { spd: 5, acc: 5, turn: 5, roll: 5, hp: 6, bst: 4, gun: 5, dart: 6 }, look: { len: 12, span: 18, col: ['#5c636a', '#70777e'] } },
];
const JETBY = {}; JETS.forEach(j => { JETBY[j.id] = j; }); DRONES.forEach(j => { JETBY[j.id] = j; });
// cosmetics: price in credits, lvl = pilot level needed (0 = none), r rarity 1-5. Ids never change (saves and achievements use them).
const PAINTS = [
  { id: 'p0', name: 'Factory', price: 0, r: 1, kind: 'factory' },
  { id: 'p1', name: 'Arctic Camo', price: 400, r: 1, kind: 'camo', c: ['#e8eef2', '#b8c4cc', '#8796a3'] },
  { id: 'p2', name: 'Desert Camo', price: 400, r: 1, kind: 'camo', c: ['#d9c08f', '#b0905a', '#7d6640'] },
  { id: 'p3', name: 'Woodland Camo', price: 400, r: 1, kind: 'camo', c: ['#5d7148', '#3e4e30', '#8a9466'] },
  { id: 'p4', name: 'Air Superiority Grey', price: 600, r: 2, kind: 'solid', c: ['#8c949c', '#5e666e'] },
  { id: 'p5', name: 'Display Team', price: 900, r: 2, kind: 'stripe', c: ['#f4f4f4', '#d0202a', '#1d3b8a'] },
  { id: 'p6', name: 'Shark Mouth', price: 1200, r: 3, kind: 'shark', c: ['#7b8792', '#ffffff'] },
  { id: 'p7', name: 'Black & Gold Demo', price: 1200, r: 3, kind: 'solid', c: ['#16181c', '#d9b44a'] },
  { id: 'p8', name: 'Splinter Camo', price: 1500, r: 3, kind: 'splinter', c: ['#3a4048', '#6b737c', '#1c2026'] },
  { id: 'p9', name: 'Sunset Airways', price: 2000, r: 3, kind: 'airline', c: ['#e8641c', '#9c1d2e', '#f4f5f6'] },
  { id: 'p10', name: 'Checkertail', price: 2200, r: 3, kind: 'checker', c: ['#ffffff', '#111111'] },
  { id: 'p11', name: 'Tiger Meet', price: 2600, r: 4, kind: 'tiger', c: ['#ff9a1f', '#1a1a1a'] },
  { id: 'p12', name: 'Digital Camo', price: 2600, r: 4, kind: 'digital', c: ['#9fb6c4', '#6d8494', '#d5e0e6'] },
  { id: 'p13', name: 'Test-Flight Primer', price: 3000, r: 4, kind: 'primer', c: ['#b7bd6a', '#8e949b'] },
  { id: 'p14', name: 'Polished Metal', price: 4500, r: 5, kind: 'chrome', c: ['#e9edf2', '#9aa3ad'] },
  { id: 'p15', name: 'Anniversary Gold', price: 5000, r: 5, kind: 'chrome', c: ['#e8c15a', '#a8791d'] },
  { id: 'p16', name: 'Classic Airline', price: 6000, r: 5, kind: 'airline', c: ['#1b3f8a', '#1b3f8a', '#f4f5f6'] },
  { id: 'p17', name: 'Polar Research', price: 0, r: 5, kind: 'research', c: ['#f4f5f6', '#ff5a1f'], ach: true },
  { id: 'p18', name: 'Season Display', price: 0, r: 5, kind: 'stripe', c: ['#1d3b8a', '#f4f4f4', '#d0202a'], season: true },
];
// afterburner tints: c is the idle / dry-power core (always a cool blue-white), ab the reheat flame colour
const ENGINES = [
  { id: 'e0', name: 'Standard', price: 0, r: 1, c: '#7fb2ff', ab: '#ff8a2a' }, { id: 'e1', name: 'Hot Orange', price: 300, r: 1, c: '#9cc0ff', ab: '#ff6a1a' },
  { id: 'e2', name: 'Lean Blue', price: 500, r: 2, c: '#5f98ff', ab: '#ffb36a' }, { id: 'e3', name: 'Rose Diamonds', price: 700, r: 2, c: '#a8a6ff', ab: '#ff7a8a' },
  { id: 'e4', name: 'Deep Red', price: 900, r: 3, c: '#8fb0ff', ab: '#ff4a22' }, { id: 'e5', name: 'White Hot', price: 1200, r: 3, c: '#d8e6ff', ab: '#ffd9a0' },
  { id: 'e6', name: 'Golden Reheat', price: 1800, r: 4, c: '#a9c4ff', ab: '#ffc040' }, { id: 'e7', name: 'Long Diamonds', price: 3500, r: 5, c: '#8ab8ff', ab: '#ff9636', long: true },
];
// trails: contrail-style vapour and coloured display smoke (kinds are 30-fx ribbon looks)
const TRAILS = [
  { id: 't0', name: 'Wingtip Vapour', price: 0, r: 1, c: '#ffffff', kind: 'vapour' }, { id: 't1', name: 'White Display Smoke', price: 400, r: 1, c: '#f4f6f8', kind: 'smoke' },
  { id: 't2', name: 'Red Smoke', price: 700, r: 2, c: '#d8352a', kind: 'smoke' }, { id: 't3', name: 'Green Smoke', price: 900, r: 2, c: '#2f9e4a', kind: 'smoke' },
  { id: 't4', name: 'Tricolour Smoke', price: 1400, r: 3, c: '#2a52b8', kind: 'twin' }, { id: 't5', name: 'Wingtip Pyro', price: 2200, r: 4, c: '#ffd27a', kind: 'sparkle' },
  { id: 't6', name: 'Team Colours', price: 4000, r: 5, c: 'team', kind: 'team' }, { id: 't7', name: 'Starfall Flares', price: 0, r: 5, c: '#fff0c8', kind: 'sparkle', ach: true },
];
const COCKPITS = [
  { id: 'c0', name: 'Standard', price: 0, r: 1, c: ['#2b3138', '#5dff7a'] }, { id: 'c1', name: 'Night Ops', price: 600, r: 2, c: ['#111418', '#45ff8a'] },
  { id: 'c2', name: 'Amber Classic', price: 900, r: 2, c: ['#3a3128', '#ffb347'] }, { id: 'c3', name: 'Racing Red', price: 1400, r: 3, c: ['#2a1416', '#ff6a5c'] },
  { id: 'c4', name: 'Arctic White', price: 1800, r: 3, c: ['#d8dde2', '#1c7cff'] }, { id: 'c5', name: 'Stealth Black', price: 3000, r: 4, c: ['#141518', '#9fd9ff'] },
];
const EFFECTS = [
  { id: 'f0', name: 'None', price: 0, r: 1, kind: 'none' }, { id: 'f1', name: 'Wingtip Vortices', price: 500, r: 2, kind: 'vortex' },
  { id: 'f2', name: 'Flare Salvo', price: 900, r: 2, kind: 'flares' }, { id: 'f3', name: 'Vapour Cone', price: 1600, r: 3, kind: 'cone' },
  { id: 'f4', name: 'Display Smoke', price: 2200, r: 4, kind: 'smoke' }, { id: 'f5', name: 'Night Pyrotechnics', price: 3800, r: 5, kind: 'pyro' },
  { id: 'f6', name: 'Victory Smoke', price: 0, r: 5, kind: 'victory', ach: true },
];
const BANNERS = [
  { id: 'b0', name: 'Flight School', price: 0, c: ['#1b2a41', '#6fa8dc'] }, { id: 'b1', name: 'Sunrise', price: 300, c: ['#ff7b39', '#ffd23f'] },
  { id: 'b2', name: 'Storm Front', price: 500, c: ['#22303f', '#8aa1b8'] }, { id: 'b3', name: 'Jungle', price: 500, c: ['#123d22', '#6fdc6f'] },
  { id: 'b4', name: 'Crimson Ace', price: 900, c: ['#3a0b12', '#ff3b4f'] }, { id: 'b5', name: 'High Altitude', price: 1200, c: ['#0b1630', '#7d9cd8'] },
  { id: 'b6', name: 'Golden Wings', price: 2500, c: ['#3a2a06', '#ffd23f'] }, { id: 'b7', name: 'Tournament Champion', price: 0, c: ['#2b1d00', '#fff1a8'], ach: true },
  { id: 'b8', name: 'Survivor', price: 0, c: ['#2a0e0e', '#ff8a3d'], ach: true }, { id: 'b9', name: 'Season Pioneer', price: 0, c: ['#101830', '#e0e6f0'], season: true },
];
const TITLES = [
  { id: 'ti0', name: 'Cadet' }, { id: 'ti1', name: 'Wingman', lvl: 5 }, { id: 'ti2', name: 'Flight Lead', lvl: 10 }, { id: 'ti3', name: 'Squadron Ace', lvl: 20 },
  { id: 'ti4', name: 'Sky Marshal', lvl: 35 }, { id: 'ti5', name: 'Living Legend', lvl: 50 }, { id: 'ti6', name: 'Ring Runner', ach: true }, { id: 'ti7', name: 'Last One Flying', ach: true },
  { id: 'ti8', name: 'Untouchable', ach: true }, { id: 'ti9', name: 'Wrecking Crew', ach: true }, { id: 'ti10', name: 'Champion', ach: true }, { id: 'ti11', name: 'Speed Demon', ach: true },
  { id: 'ti12', name: 'Storm Chaser', ach: true }, { id: 'ti13', name: 'Season Ace', season: true },
];
const COS = { paint: PAINTS, engine: ENGINES, trail: TRAILS, cockpit: COCKPITS, fx: EFFECTS, banner: BANNERS, title: TITLES };
const COSBY = {}; for (const k in COS) { COSBY[k] = {}; COS[k].forEach(c => { COSBY[k][c.id] = c; }); }

/* maps: size is the half-width of the playable square in metres (a soft boundary turns you back); ceil the flight ceiling.
   times: the times of day the map can use; weather: the weather it can use (12-world reads both). */
const MAPS = [
  { id: 'bay', name: 'Bay City International', desc: 'A coastal city of glass towers on a wide bay: a red suspension bridge, a container port, a stadium and a two-runway international airport, with golden hills behind.', size: 7000, ceil: 3800,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'rain', 'storm', 'fog'], col: '#3f6f8f', icon: '🌉', amb: 'city' },
  { id: 'alps', name: 'Snowpeak Alps', desc: 'A deep alpine valley between snow-covered peaks: a glacier, a ski town with lifts, a turquoise lake and an alpine airport on the valley floor.', size: 6800, ceil: 4800,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'snow', 'blizzard', 'storm'], col: '#8fa6c0', icon: '🏔️', amb: 'wind' },
  { id: 'coral', name: 'Coral Islands', desc: 'A chain of tropical islands and lagoons: a resort airstrip, a cruise port, overwater villas, a lighthouse reef and open ocean.', size: 7000, ceil: 3600,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'rain', 'storm'], col: '#2a8a9a', icon: '🏝️', amb: 'sea' },
  { id: 'mesa', name: 'Red Mesa', desc: 'Red desert mesas and a winding canyon: a desert air base with hangars and radar, a highway town, a solar farm and long empty skies.', size: 7200, ceil: 4200,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'haze', 'sandstorm', 'storm'], col: '#b8653a', icon: '🏜️', amb: 'sand' },
  { id: 'sierra', name: 'Sierra Lakes', desc: 'Granite ranges and pine forest around mountain lakes: a concrete dam and reservoir, a regional airport, wind turbines on the ridges.', size: 6800, ceil: 4000,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'rain', 'storm', 'fog'], col: '#4f7a5a', icon: '🌲', amb: 'wind' },
  { id: 'fjords', name: 'Northern Fjords', desc: 'Steep cliffs and deep fjords under snowy plateaus: a coastal airport on a headland, fishing villages, a ferry, a cable-stayed bridge and an offshore platform.', size: 7000, ceil: 4200,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'rain', 'storm', 'fog', 'snow'], col: '#4a6a80', icon: '🛳️', amb: 'sea' },
];
const MAPBY = {}; MAPS.forEach(m => { MAPBY[m.id] = m; });
/* ids of the old maps still resolve (saved settings, records), to the nearest modern map */
Object.entries({ pacific: 'coral', frozen: 'alps', desert: 'mesa', metro: 'bay', volcano: 'coral', sky: 'fjords' }).forEach(([o, n]) => Object.defineProperty(MAPBY, o, { value: MAPBY[n], enumerable: false }));
const TIMES = { dawn: 'Dawn', day: 'Midday', dusk: 'Dusk', night: 'Night' };
const WEATHERS = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', storm: 'Thunderstorm', snow: 'Snow', blizzard: 'Blizzard', haze: 'Heat haze', sandstorm: 'Sandstorm', fog: 'Fog' };

/* modes. team: two teams; armed: needs an armed aircraft (cannon + missiles); offline/online: where it can be played;
   bots: AI opponents (drones in combat, rival pilots in races). variants: sub-options shown in the setup screen. */
const MODES = [
  { id: 'free', name: 'Free Flight', icon: 'free', desc: 'No timer, no pressure. Start on the runway or in the air and explore.', offline: true, online: true, bots: false, team: false },
  { id: 'drones', name: 'Drone Challenge', icon: 'drones', desc: 'Waves of fictional unmanned target drones. Cannon and missiles; they break into sparks and parts.', offline: true, online: false, bots: false, team: false, armed: true,
    variants: [['waves', 'Waves'], ['time', 'Time attack']] },
  { id: 'race', name: 'Racing', icon: 'race', desc: 'Fly through the gates against rival pilots. Boost on the straights, three laps.', offline: true, online: true, bots: true, team: false },
  { id: 'course', name: 'Obstacle Course', icon: 'course', desc: 'A tight line of gates through canyons, towers and bridges. Beat the clock for a medal.', offline: true, online: false, bots: false, team: false },
  { id: 'stunt', name: 'Stunt Competition', icon: 'stunt', desc: 'Loops, rolls, knife-edge, inverted and low passes. Chain tricks for a combo before time runs out.', offline: true, online: false, bots: false, team: false },
  { id: 'rescue', name: 'Rescue Missions', icon: 'rescue', desc: 'Fly to people in trouble, land beside them, pick them up and bring them home. Hover aircraft shine here.', offline: true, online: false, bots: false, team: false },
  { id: 'landing', name: 'Landing Challenge', icon: 'landing', desc: 'Start on a long final approach. Scored on sink rate, speed, centreline and touchdown point.', offline: true, online: false, bots: false, team: false,
    variants: [['calm', 'Calm'], ['crosswind', 'Crosswind'], ['night', 'Night'], ['storm', 'Thunderstorm']] },
  { id: 'combat', name: 'Air Combat Practice', icon: 'combat', desc: 'Online: everyone against everyone with cannon and missiles. Empty seats are filled with drones.', offline: false, online: true, bots: true, team: false, armed: true },
  { id: 'team', name: 'Team Combat Practice', icon: 'team', desc: 'Online: two teams with cannon and missiles. Drones fill empty seats.', offline: false, online: true, bots: true, team: true, armed: true },
];
const MODEBY = {}; MODES.forEach(m => { MODEBY[m.id] = m; });
const DIFFS = {
  easy: { name: 'Easy', aim: .35, react: .9, turn: .7, dodge: .2, dart: .35, lead: .4, cred: .7 },
  normal: { name: 'Normal', aim: .6, react: .55, turn: .85, dodge: .45, dart: .6, lead: .75, cred: 1 },
  hard: { name: 'Hard', aim: .8, react: .35, turn: .95, dodge: .7, dart: .85, lead: .95, cred: 1.3 },
  expert: { name: 'Expert', aim: .95, react: .2, turn: 1.05, dodge: .9, dart: 1, lead: 1, cred: 1.6 },
};
// AI personalities change how drones and rival racers fly
const PERSONAS = [
  { id: 'ace', name: 'Ace', agg: .9, keep: 650, flair: .3, cow: .1, team: .5, desc: 'Chases the best player, flies clean.' },
  { id: 'hunter', name: 'Hunter', agg: 1, keep: 400, flair: .1, cow: 0, team: .2, desc: 'Locks on and never lets go.' },
  { id: 'showoff', name: 'Showoff', agg: .6, keep: 700, flair: 1, cow: .2, team: .3, desc: 'Barrel rolls and loops between passes.' },
  { id: 'cautious', name: 'Cautious', agg: .4, keep: 1000, flair: .1, cow: .7, team: .6, desc: 'Breaks off when hurt, fires missiles from range.' },
  { id: 'wingman', name: 'Wingman', agg: .6, keep: 600, flair: .2, cow: .3, team: 1, desc: 'Sticks to teammates and helps them out.' },
  { id: 'rookie', name: 'Rookie', agg: .5, keep: 500, flair: .4, cow: .4, team: .3, desc: 'Brave, wobbly and easily distracted.' },
];
const BOT_NAMES = ['Blue Heron', 'Copperhead', 'Static', 'Nimbus', 'Rocket Rae', 'Comet', 'Flicker', 'Tailspin', 'Jetstream', 'Halo', 'Kite', 'Thunder', 'Cirrus', 'Sundog', 'Echo', 'Gale', 'Wildcat', 'Monsoon', 'Starling', 'Vortex', 'Mirage', 'Squall', 'Kestrel', 'Updraft'];
// pilot levels: XP needed for the next level grows slowly; ranks are names for level bands
const xpFor = lvl => Math.round(400 + lvl * 160 + lvl * lvl * 6);
function levelOf(xp) { let l = 1, need = xpFor(1); while (xp >= need && l < 99) { xp -= need; l++; need = xpFor(l); } return { lvl: l, into: xp, need }; }
const RANKS = [[1, 'Student Pilot'], [5, 'Private Pilot'], [10, 'Flight Officer'], [15, 'Captain'], [20, 'Senior Captain'], [30, 'Flight Instructor'], [40, 'Test Pilot'], [50, 'Chief Test Pilot']];
const rankOf = lvl => { let r = RANKS[0][1]; for (const [l, n] of RANKS) if (lvl >= l) r = n; return r; };
// the aircraft's category and flags, with safe defaults for entries that predate them (treated as a fighter)
const GM_CATS = { fighter: 'Modern fighters', stealth: 'Stealth', vector: 'Thrust vectoring', vtol: 'Vertical takeoff', supersonic: 'Supersonic', classic: 'Classic jets', aerobatic: 'Aerobatic', airliner: 'Airliners', cargo: 'Cargo', experimental: 'Experimental' };
function gmFlags(jet) {
  const cat = GM_CATS[jet.cat] ? jet.cat : 'fighter';
  const eng = jet.eng || (cat === 'airliner' || cat === 'cargo' ? 'fan' : cat === 'aerobatic' ? 'prop' : 'ab');
  const heavy = jet.heavy !== undefined ? !!jet.heavy : cat === 'airliner' || cat === 'cargo';
  const armed = jet.armed !== undefined ? !!jet.armed : !(cat === 'airliner' || cat === 'cargo' || cat === 'aerobatic');
  return { cat, eng, heavy, armed, hover: !!jet.hover || cat === 'vtol', tv: !!jet.tv || cat === 'vector', prop: eng === 'prop' || eng === 'turboprop' || cat === 'aerobatic', rocket: eng === 'rocket' };
}
// turns 1-10 stats into flight numbers (metres, seconds); arcade, not a simulation
function jetSpec(jet) {
  const s = Object.assign({ spd: 5, acc: 5, turn: 5, roll: 5, hp: 5, bst: 5, gun: 5, dart: 5 }, jet.st || {}), f = gmFlags(jet);
  const o = {
    vmax: 125 + s.spd * 9, vmin: 45, acc: 18 + s.acc * 3.2, pitch: .55 + s.turn * .085, roll: 1.6 + s.roll * .28, yaw: .35 + s.turn * .02,
    hp: 60 + s.hp * 12, boostCap: 3 + s.bst * .55, boostMul: 1.45 + s.bst * .035, boostRegen: .16 + s.bst * .012,
    gunRate: 7 + s.gun * .7, gunDmg: 4.6 + s.gun * .5, gunHeat: 1 / (3 + s.gun * .35), guns: jet.guns || 2,
    darts: f.armed ? 2 + Math.round(s.dart / 3) : 0, dartReload: 9 - s.dart * .45, dartDmg: 34 + s.dart * 3.5, lockTime: 1.7 - s.dart * .06,
    stealth: !!jet.stealth || f.cat === 'stealth',
    /* ground and landing: thrust on the runway, rotation speed, the hardest touchdown the gear takes */
    gAcc: 5 + s.acc * .55, vrot: 0, sinkMax: 7.5, sinkHard: 3.2, lowPitch: .3, aoaMax: .35, hoverLift: 0,
  };
  Object.assign(o, f);
  if (f.heavy) { o.pitch *= .5; o.roll *= .42; o.yaw *= .6; o.vmin = 60; o.gAcc *= .7; o.sinkMax = 6; o.boostMul = Math.min(o.boostMul, 1.25); o.vmax = Math.min(o.vmax, 250); }
  if (f.prop) { o.roll *= 1.45; o.vmax = Math.min(o.vmax, 120 + s.spd * 2); o.vmin = 32; o.gAcc *= .9; o.pitch *= 1.15; o.boostMul = Math.min(o.boostMul, 1.25); }
  if (f.tv) { o.lowPitch = .8; o.vmin *= .78; o.aoaMax = .9; }
  if (f.hover) { o.hoverLift = 1; o.vmin *= .85; }
  if (f.rocket) { o.boostMul += .25; }
  if (!f.armed) { o.gunRate = 0; o.darts = 0; }
  o.vrot = o.vmin + (f.heavy ? 14 : 10);
  return o;
}
