// Builds SKYBREAK (a 3D arcade fighter jet game): private-builds/skybreak.html, one self-contained page.
// Source: src/games/skybreak/ (shell.html, style.css and numbered NN-name.js parts, joined in name order inside one function).
// three.js r128 is loaded at run time from cdnjs (jsdelivr as a fallback). Run from anywhere: node tools/build-skybreak.mjs
// Written outside public/ on purpose: it goes to a test link only until the owner approves it for the site.
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const here = resolve(import.meta.dirname, '..'), srcArg = process.argv.indexOf('--src'), dir = srcArg > 0 ? resolve(process.argv[srcArg + 1]) : resolve(here, 'src/games/skybreak');
const outArg = process.argv.indexOf('--out');
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : resolve(here, 'private-builds/skybreak.html');
const files = (await readdir(dir)).filter(f => /^\d\d-[\w-]+\.js$/.test(f)).sort();
let js = ''; const problems = [];
for (const f of files) {
  const src = await readFile(resolve(dir, f), 'utf8');
  src.split('\n').forEach((line, i) => { const t = line.trim(); if (!t.startsWith('//') && /[;{}),\]]\s*\/\/(\s|$)/.test(line)) problems.push(`${f}:${i + 1} has a // comment after code`); });
  js += `\n/* ===== ${f} ===== */\n` + src;
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const body = `(function () {\n'use strict';\n${js}\n})();`;
await mkdir(resolve(here, 'private-builds'), { recursive: true });
const tmp = out + '.check.js'; await writeFile(tmp, body);
try { execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); } catch (e) { console.error(String(e.stderr || e)); process.exit(1); } finally { (await import('node:fs')).unlinkSync(tmp); }
const css = await readFile(resolve(dir, 'style.css'), 'utf8');
let html = await readFile(resolve(dir, 'shell.html'), 'utf8');
html = html.replace('<!--STYLE-->', () => `<style>\n${css}</style>`).replace('<!--SCRIPT-->', () => `<script>\n${body.replace(/<\/script/gi, '<\\/script')}\n</script>`);
const kb = Buffer.byteLength(html) / 1024;
if (kb > 2500) throw new Error(`page is ${Math.round(kb)} KB, over the 2.5 MB budget`);
await writeFile(out, html);
console.log(`skybreak.html ${Math.round(kb)} KB from ${files.length} parts`);
