// Builds the game: node build.mjs [--watch] [--serve [port]] [--out dir]
//   out/abyss.html         the page the hub opens (games/abyss.html)
//   out/abyss/             code split into chunks, the worker, assets, decoder
import * as esbuild from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { lite } from './tools/assets/lite.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]?.startsWith('--') === false ? process.argv[i + 1] : true; };
const OUT = path.resolve(typeof arg('--out') === 'string' ? arg('--out') : path.join(HERE, '../public/games')), DIR = path.join(OUT, 'abyss'), dev = !!arg('--watch') || !!arg('--dev');
fs.mkdirSync(DIR, { recursive: true });
// only models the game mentions are shipped
const SRC = (() => { let s = ''; const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.js')) s += fs.readFileSync(p, 'utf8'); } }; walk(path.join(HERE, 'client')); walk(path.join(HERE, 'shared')); return s; })();
const NOT = /^(bed|bench|compass|radio|table|char_odessa|char_tobias|music_day_\d|music_theme)$/, used = f => { const id = f.replace(/\.(glb|mp3)$/, '');  if (f.endsWith('.glb') && NOT.test(id)) return false; const k = /^fish_(?!knife|splash)/.test(id) ? id.slice(5) : f.endsWith('.mp3') ? id.replace(/_\d+$/, '') : id; return /^(char|music)_/.test(id) || new RegExp(`['"\`\\s{,]${k}['"\`:]`).test(SRC); };
const sync = (from, to, keep) => { fs.mkdirSync(to, { recursive: true }); for (const f of fs.readdirSync(from, { withFileTypes: true })) { const a = path.join(from, f.name), b = path.join(to, f.name); if (f.isDirectory()) sync(a, b, keep); else if (keep && !keep(f.name)) { if (fs.existsSync(b)) fs.unlinkSync(b); } else { const s = fs.statSync(a); if (!fs.existsSync(b) || fs.statSync(b).size !== s.size || fs.statSync(b).mtimeMs < s.mtimeMs) fs.copyFileSync(a, b); } } };
const common = { bundle: true, minify: !dev, format: 'esm', target: ['es2022'], legalComments: 'none', logLevel: 'warning', loader: { '.glsl': 'text', '.css': 'text', '.svg': 'text' }, define: { DEV: JSON.stringify(dev) } };
export async function build() {
  const w = await esbuild.build({ ...common, entryPoints: [path.join(HERE, 'client/world/terrain.worker.js')], write: false, format: 'iife' }); const wb = w.outputFiles[0].contents, wn = 'worker-' + crypto.createHash('sha1').update(wb).digest('hex').slice(0, 8) + '.js';
  for (const f of fs.readdirSync(DIR)) if (/^(worker|loader|main|chunk|dev)-.*\.js$/.test(f)) fs.unlinkSync(path.join(DIR, f)); fs.writeFileSync(path.join(DIR, wn), wb);
  const lw = await esbuild.build({ ...common, entryPoints: [path.join(HERE, 'client/ui/loading.worker.js')], write: false, format: 'iife' }), lb = lw.outputFiles[0].contents, ln = 'loader-' + crypto.createHash('sha1').update(lb).digest('hex').slice(0, 8) + '.js';
  const entries = process.env.ONLY_DEV ? {} : { main: path.join(HERE, 'client/main.js') }; if (dev && fs.existsSync(path.join(HERE, 'client/dev.js'))) entries.dev = path.join(HERE, 'client/dev.js');
  const r = await esbuild.build({ ...common, entryPoints: entries, outdir: DIR, splitting: true, entryNames: '[name]-[hash]', chunkNames: 'chunk-[hash]', metafile: true, define: { ...common.define, WORKER_FILE: JSON.stringify(wn), LOADER_FILE: JSON.stringify(ln) } });
  fs.writeFileSync(path.join(DIR, ln), lb);
  const out = Object.fromEntries(Object.entries(r.metafile.outputs).filter(([, v]) => v.entryPoint).map(([k, v]) => [path.basename(v.entryPoint, '.js'), path.basename(k)]));
  sync(path.join(HERE, 'assets/models'), path.join(DIR, 'models'), used); { const a = path.join(DIR, 'models'), b = path.join(DIR, 'lite'); fs.mkdirSync(b, { recursive: true }); for (const f of fs.readdirSync(b)) if (!fs.existsSync(path.join(a, f))) fs.unlinkSync(path.join(b, f)); for (const f of fs.readdirSync(a)) await lite(path.join(a, f), path.join(b, f)); } for (const d of ['ground', 'audio', 'img', 'fonts']) if (fs.existsSync(path.join(HERE, 'assets', d))) sync(path.join(HERE, 'assets', d), path.join(DIR, d), d === 'audio' ? used : null); sync(path.join(HERE, 'node_modules/three/examples/jsm/libs/basis'), path.join(DIR, 'lib/basis'));
  const page = fs.readFileSync(path.join(HERE, 'client/index.html'), 'utf8'); for (const [k, n] of [['main', 'abyss.html'], ['dev', 'abyss-dev.html']]) if (out[k]) fs.writeFileSync(path.join(OUT, n), page.replace('%ENTRY%', 'abyss/' + out[k]));
  const js = Object.values(r.metafile.outputs).reduce((a, o) => a + o.bytes, 0); console.log(new Date().toLocaleTimeString(), 'built', Object.values(out).join(' '), (js / 1024 | 0) + 'KB js', (wb.length / 1024 | 0) + 'KB worker');
}
await build();
