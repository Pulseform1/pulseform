// Builds ROAD TO THE NBA for box.pulseform.org: public/games/road-to-the-nba.html, one self-contained page
// (the game, three.js and the stylesheet). The game's source lives in road-to-the-nba/ (run `npm ci` there first).
// Run from anywhere: node tools/build-road-to-the-nba.mjs
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const here = resolve(import.meta.dirname, '..'), root = resolve(here, 'road-to-the-nba');
const { build } = createRequire(resolve(root, 'package.json'))('esbuild');
const result = await build({ absWorkingDir: root, entryPoints: ['src/main.js'], bundle: true, write: false, minify: true, format: 'esm', target: 'es2020', legalComments: 'none' });
const css = await readFile(resolve(root, 'src/ui/style.css'), 'utf8');
let html = await readFile(resolve(root, 'index.html'), 'utf8');
const from = ['<link rel="stylesheet" href="/src/ui/style.css">', /<script type="importmap">.*?<\/script>\n/, '<script type="module" src="/src/main.js"></script>'];
if (!html.includes(from[0]) || !from[1].test(html) || !html.includes(from[2])) throw new Error('road-to-the-nba/index.html changed shape; update tools/build-road-to-the-nba.mjs');
html = html.replace(from[0], () => `<style>${css}</style>`).replace(from[1], '')
  .replace(from[2], () => `<script type="module">${result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
await writeFile(resolve(here, 'public/games/road-to-the-nba.html'), html);
console.log(`public/games/road-to-the-nba.html ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
