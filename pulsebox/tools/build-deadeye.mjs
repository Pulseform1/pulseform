// Builds DEADEYE: 8000 (a 3D arcade sniper game): private-builds/deadeye-8000.html, one self-contained page.
// Source: src/games/deadeye-8000/ (shell.html, style.css and numbered NN-name.js parts, joined in name order inside one function).
// three.js r128 is loaded at run time from cdnjs (jsdelivr as a fallback). Run from anywhere: node tools/build-deadeye.mjs
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const here = resolve(import.meta.dirname, '..'), dir = resolve(here, 'src/games/deadeye-8000');
// written outside public/ on purpose: this game is for a private test link only, never the site
const out = resolve(here, 'private-builds/deadeye-8000.html');
const files = (await readdir(dir)).filter(f => /^\d\d-[\w-]+\.js$/.test(f)).sort();
let js = '';
for (const f of files) js += `\n/* ===== ${f} ===== */\n` + await readFile(resolve(dir, f), 'utf8');
const css = await readFile(resolve(dir, 'style.css'), 'utf8');
let html = await readFile(resolve(dir, 'shell.html'), 'utf8');
html = html.replace('<!--STYLE-->', () => `<style>\n${css}</style>`)
  .replace('<!--SCRIPT-->', () => `<script>\n(function () {\n'use strict';\n${js.replace(/<\/script/gi, '<\\/script')}\n})();\n</script>`);
const kb = Buffer.byteLength(html) / 1024;
if (kb > 1500) throw new Error(`page is ${Math.round(kb)} KB, over the 1.5 MB budget`);
await mkdir(resolve(here, 'private-builds'), { recursive: true }); await writeFile(out, html);
console.log(`deadeye-8000.html ${Math.round(kb)} KB from ${files.length} parts`);
