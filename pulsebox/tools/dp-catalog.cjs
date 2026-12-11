// Pulls Duelpoint's catalogue (skin lines with their rarity, the guns that take skins, banners and titles) out of the
// game's own source, for the Duelpoint admin page. Prints JSON. Run: node tools/dp-catalog.cjs
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../src/games/duelpoint');
// evaluate one source part with every name it does not define standing in as a harmless dummy
const run = (file, want) => {
  const dummy = new Proxy(function () { return dummy; }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : dummy, apply: () => dummy, construct: () => dummy });
  const env = new Proxy({}, { has: (t, k) => !['Math', 'JSON', 'Object', 'Array', 'String', 'Number', 'Set', 'Map', 'Symbol', 'parseInt', 'isNaN', 'Infinity', 'undefined'].includes(k), get: (t, k) => k === Symbol.unscopables ? undefined : dummy });
  return new Function('E', `with (E) { ${fs.readFileSync(path.join(dir, file), 'utf8')}\n return { ${want} }; }`)(env);
};
const d = run('20-data.js', 'GUNS'), s = run('22-skins.js', 'LINES, SKIN_GUNS, RARITY'), p = run('26-progress.js', 'BANNERS, TITLES');
const out = { rarity: Object.fromEntries(Object.entries(s.RARITY).map(([k, r]) => [k, { n: r.n, col: r.col }])),
  lines: Object.entries(s.LINES).map(([k, L]) => Object.assign({ k, n: L.n, r: L.r }, L.only ? { only: L.only } : {}, L.ex ? { ex: 1 } : {})), guns: s.SKIN_GUNS.map(k => ({ k, n: (d.GUNS[k] && d.GUNS[k].n) || (k === 'knife' ? 'Knife' : k) })),
  banners: Object.keys(p.BANNERS), titles: p.TITLES };
console.log(JSON.stringify(out));
