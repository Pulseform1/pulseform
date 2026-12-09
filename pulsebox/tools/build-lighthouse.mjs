// Builds Lighthouse Keeper Rush: src/lib/mp.js (rooms) and src/games/lighthouse/NN-*.js joined in name order into shell.html.
//   node tools/build-lighthouse.mjs
import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), dir = path.join(root, 'src/games/lighthouse');
const parts = fs.readdirSync(dir).filter(f => /^\d\d-.*\.js$/.test(f)).sort(), code = parts.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n'), mp = fs.readFileSync(path.join(root, 'src/lib/mp.js'), 'utf8');
for (const f of parts) for (const [i, line] of fs.readFileSync(path.join(dir, f), 'utf8').split('\n').entries()) if (/ff4655/i.test(line)) throw new Error(`${f}:${i + 1} uses a banned colour`);
new Function('THREE', 'MP', 'window', 'document', 'localStorage', code);   // (a syntax check: throws here, not in the browser)
const out = path.join(root, 'public/games/lighthouse-keeper-rush.html');
fs.writeFileSync(out, fs.readFileSync(path.join(dir, 'shell.html'), 'utf8').replace('/*MP*/', () => mp).replace('/*CODE*/', () => code));
console.log(path.relative(root, out), Math.round(fs.statSync(out).size / 1024) + ' KB from', parts.length, 'scripts');
