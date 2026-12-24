// Builds Pulsebox Avatar Studio (Development Preview): private-builds/avatar-studio.html, one self-contained page.
// A separate test site: it is not part of the hub, has no production services and is never deployed by build-worker.py.
//   node pulsebox/tools/build-avatar-studio.mjs [--out path]
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
const here = resolve(import.meta.dirname, '..'), dir = resolve(here, 'avatar-studio');
const outArg = process.argv.indexOf('--out'), out = outArg > 0 ? resolve(process.argv[outArg + 1]) : resolve(here, 'private-builds/avatar-studio.html');
const files = (await readdir(resolve(dir, 'src'))).filter(f => /^\d\d-.*\.js$/.test(f)).sort();
/* the new hand-drawn style (avatar-studio/v2) is joined in first; src/77-av2-swap.js switches the drawing over to it */
let js = '';
for (const f of ['av2.js', 'av2-hair.js', 'av2-hats.js', 'av2-clothes.js', 'av2-acc.js']) js += `\n/* ---- v2/${f} ---- */\n` + await readFile(resolve(dir, 'v2', f), 'utf8');
for (const f of files) js += `\n/* ---- ${f} ---- */\n` + await readFile(resolve(dir, 'src', f), 'utf8');
const tmp = resolve(here, 'private-builds/.avatar-check.js');
await mkdir(dirname(out), { recursive: true }); await mkdir(resolve(here, 'private-builds'), { recursive: true });
await writeFile(tmp, js); execFileSync(process.execPath, ['--check', tmp], { stdio: 'inherit' });
const shell = await readFile(resolve(dir, 'shell.html'), 'utf8');
let css = '';   /* style.css first, then any other .css in the folder (scenes.css: frame animations) */
for (const f of ['style.css', ...(await readdir(dir)).filter(f => f.endsWith('.css') && f !== 'style.css').sort()]) css += await readFile(resolve(dir, f), 'utf8') + '\n';
const page = shell.replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'));
await writeFile(out, page);
console.log('avatar-studio.html', Math.round(page.length / 1024), 'KB from', files.length, 'parts');
