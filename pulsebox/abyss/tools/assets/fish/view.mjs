// Renders fish-package models to a picture, several per sheet, with vertex colours used as data (not as tint).
//   node tools/assets/fish/view.mjs out.png '{"m":["red_snapper"],"views":[[90,0],[40,15]],"lod":0}'
//   m: ids (assets/models/fish_<id>.glb or <id>.glb), or paths to .glb files; raw:true reads $ABYSS_RAW/fish/out instead of the packed files
//   views: [azimuth, elevation, zoom, [look z, look y, look x]] (azimuth 90 = left side, 0 = nose on); show: "r" | "g" | "b" | "a" shows a weight; wire; plain (no colours); w, h, cols, bg
//   times: [0, .2, ...] and k: runs the model's own `move` at these moments (from the notes next to the raw file, or assets/meta); sea: light as under water
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';
const require = createRequire(import.meta.url), HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
let pw; try { pw = require('playwright'); } catch (e) { pw = createRequire('/opt/')('playwright'); }
const [, , out, json] = process.argv, o = JSON.parse(json);
const js = (await esbuild.build({ entryPoints: [path.join(HERE, 'view-client.js')], bundle: true, write: false, format: 'esm', logLevel: 'error' })).outputFiles[0].text;
const find = m => { if (m.endsWith('.glb')) return path.resolve(m); const c = [m, 'fish_' + m].map(n => path.join(o.raw ? path.join(process.env.ABYSS_RAW, 'fish/out') : path.join(ROOT, 'assets/models'), n + '.glb')); return c.find(f => fs.existsSync(f)) || c[0]; };
const notes = f => { for (const j of [f.replace(/\.glb$/, '.json'), path.join(ROOT, 'assets/meta', path.basename(f, '.glb') + '.json')]) if (fs.existsSync(j)) { const d = JSON.parse(fs.readFileSync(j)); if (d.move) return d.move; } return ''; };
o.items = o.m.map(m => { const f = find(m); return { name: path.basename(m, '.glb'), url: '/abs' + f, move: notes(f) }; });
const MIME = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') { s.setHeader('content-type', 'text/html'); return s.end('<!doctype html><body style="margin:0"><script type="module" src="/p.js"></script>'); }
  if (u === '/p.js') { s.setHeader('content-type', 'text/javascript'); return s.end(js); }
  const f = u.startsWith('/abs/') ? u.slice(4) : path.join(ROOT, u); if (!fs.existsSync(f)) { s.statusCode = 404; return s.end(); }
  s.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(s);
});
await new Promise(k => srv.listen(0, '127.0.0.1', k));
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: o.w || 1500, height: o.h || 900 } });
p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 400)); }); p.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 400)));
await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => window.view);
console.log((await p.evaluate(o => window.view(o), o)).join('\n')); await p.screenshot({ path: out }); await b.close(); srv.close();
