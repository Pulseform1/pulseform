// Builds WRECK LAB for box.pulseform.org: public/games/wreck-lab.html, one self-contained page
// (the game, three.js, cannon-es and the stylesheet). Source lives in wreck-lab/ (run `npm ci` there first).
// Run from anywhere: node tools/build-wreck-lab.mjs
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const here = resolve(import.meta.dirname, '..'), root = resolve(here, 'wreck-lab');
const { build } = createRequire(resolve(root, 'package.json'))('esbuild');
const result = await build({ absWorkingDir: root, entryPoints: ['src/main.js'], bundle: true, write: false, minify: true, format: 'esm', target: 'es2020', legalComments: 'none' });
const css = await readFile(resolve(root, 'src/style.css'), 'utf8');
let html = await readFile(resolve(root, 'index.html'), 'utf8');
const from = ['<link rel="stylesheet" href="/src/style.css">', '<script type="module" src="/src/main.js"></script>'];
if (!from.every(f => html.includes(f))) throw new Error('wreck-lab/index.html changed shape; update tools/build-wreck-lab.mjs');
html = html.replace(from[0], () => `<style>${css}</style>`)
  .replace(from[1], () => `<script type="module">${result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
await writeFile(resolve(here, 'public/games/wreck-lab.html'), html);
console.log(`public/games/wreck-lab.html ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
