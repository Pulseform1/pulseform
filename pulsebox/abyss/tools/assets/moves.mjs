// Collects the "move" text of every animal into client/world/moves.js:  node tools/assets/moves.mjs
import fs from 'node:fs'; import path from 'node:path'; const HERE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), F = path.join(HERE, 'client/world/moves.js'), head = fs.readFileSync(F, 'utf8').split('export default')[0], keep = { ...(await import(F)).default };
for (const f of fs.readdirSync(path.join(HERE, 'assets/meta'))) { const m = JSON.parse(fs.readFileSync(path.join(HERE, 'assets/meta', f))); if (m.move) keep[m.id] = m.move; }
fs.writeFileSync(F, head + 'export default {\n' + Object.keys(keep).sort().map(k => `  ${k}: ${JSON.stringify(keep[k])},`).join('\n') + '\n};\n'); console.log('moves:', Object.keys(keep).sort().join(' '));
