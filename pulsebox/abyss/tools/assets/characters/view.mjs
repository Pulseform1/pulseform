// Character viewer: many cameras / poses of the same files in one picture, clips bound by bone name from a separate file (as the game does).
//   node tools/assets/characters/view.mjs out.png '{"models":{"a":"path or id"},"anims":"path or id","cols":4,"views":[{"m":"a","look":[0,1,0],"dist":4,"az":20,"el":5,"clip":"walk","t":0.3,"fp":true,"hide":"_LOD1","x":0}]}'
//   view: m = model key, or a list of {m,x,z,ry,clip,t,gear}; fp:true = first person (head bone scaled to 0, camera at eye height); lod: 0|1; wire:true; gear: 'a' | 'b' | 'a:mask,set,fins' = dress in gear.glb; hold: model key of a prop for the hands; sea: under water light; props: test rods on the grip anchors (+Y rod, yellow = +Z)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';
const require = createRequire(import.meta.url), HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..');
let pw; try { pw = require('playwright'); } catch (e) { pw = createRequire('/opt/')('playwright'); }
const [, , out, json] = process.argv, o = JSON.parse(json.startsWith('@') ? fs.readFileSync(json.slice(1), 'utf8') : json);
const js = (await esbuild.build({ entryPoints: [path.join(HERE, 'view-client.js')], bundle: true, write: false, format: 'esm', logLevel: 'error' })).outputFiles[0].text;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { s.setHeader('content-type', 'text/html'); return s.end('<!doctype html><body style="margin:0;background:#333"><script type="module" src="/p.js"></script>'); } if (u === '/p.js') { s.setHeader('content-type', 'text/javascript'); return s.end(js); }
  const f = u.startsWith('/abs/') ? u.slice(4) : path.join(ROOT, u); if (!fs.existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(s); });
await new Promise(k => srv.listen(0, '127.0.0.1', k)); const port = srv.address().port;
const url = p => /\.glb$/.test(p) ? '/abs' + path.resolve(p) : '/assets/models/' + p + '.glb';
for (const k in o.models) o.models[k] = url(o.models[k]); if (o.anims) o.anims = url(o.anims); if (o.gear) o.gear = url(o.gear);
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: o.w || 1600, height: o.h || 1000 } });
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 300)));
await p.goto('http://127.0.0.1:' + port + '/'); await p.waitForFunction(() => window.view); const info = await p.evaluate(o => window.view(o), o); await p.screenshot({ path: out }); console.log(info.join('\n')); await b.close(); srv.close();
