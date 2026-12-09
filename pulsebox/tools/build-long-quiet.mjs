// Builds The Long Quiet's test page: src/games/long-quiet/NN-*.js joined in name order into shell.html.
// The page is a private test build ("-lab-" in its name keeps it out of the hub and off the live site).
//   node tools/build-long-quiet.mjs
import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), dir = path.join(root, 'src/games/long-quiet');
const parts = fs.readdirSync(dir).filter(f => /^\d\d-.*\.js$/.test(f)).sort(), code = parts.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
for (const f of parts) for (const [i, line] of fs.readFileSync(path.join(dir, f), 'utf8').split('\n').entries()) if (/ff4655/i.test(line)) throw new Error(`${f}:${i + 1} uses a banned colour`);
new Function('THREE', 'window', 'document', 'location', code);   // (a syntax check: throws here, not in the browser)
const out = path.join(root, 'public/games/long-quiet-lab-m0.html'); fs.writeFileSync(out, fs.readFileSync(path.join(dir, 'shell.html'), 'utf8').replace('/*CODE*/', () => code));
console.log(path.relative(root, out), Math.round(fs.statSync(out).size / 1024) + ' KB from', parts.length, 'scripts');
