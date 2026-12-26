// Checking renders for this package: free cameras, sun shadows and a real sky, several views in one picture.
//   node tools/assets/built/look.mjs out.png '{"file":"x.glb"|"id":"rowboat","show":"hull_LOD0|oar","views":[{"cam":[2,1.5,3],"at":[0,0,0],"fov":40}],"cols":2,"w":1600,"h":900}'
//   mask:"palm" shows COLOR_0 as wind data (R sway, G phase, B occlusion) instead of multiplying it; ground:y; sun:[x,y,z]; copies:[[x,z,ry,s]...]; wire:true
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';
const require = createRequire(import.meta.url), HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..'), RAW = path.join(process.env.ABYSS_RAW || path.join(ROOT, '.raw'), 'built');
let pw; try { pw = require('playwright'); } catch (e) { pw = createRequire('/opt/')('playwright'); }
const [, , out, json] = process.argv, o = JSON.parse(json);
const hdr = path.join(RAW, 'sky.hdr'); if (!fs.existsSync(hdr)) fs.writeFileSync(hdr, Buffer.from(await (await fetch('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kloofendal_48d_partly_cloudy_puresky_1k.hdr')).arrayBuffer()));
const js = (await esbuild.build({ entryPoints: [path.join(HERE, 'look-client.js')], bundle: true, write: false, format: 'esm', logLevel: 'error' })).outputFiles[0].text;
const MIME = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { s.setHeader('content-type', 'text/html'); return s.end('<!doctype html><body style="margin:0"><script type="module" src="/p.js"></script>'); } if (u === '/p.js') { s.setHeader('content-type', 'text/javascript'); return s.end(js); }
  const f = u.startsWith('/abs/') ? u.slice(4) : path.join(ROOT, u); if (!fs.existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(s); });
await new Promise(k => srv.listen(0, '127.0.0.1', k)); const port = srv.address().port;
o.sky = '/abs' + hdr; for (const m of o.items || (o.items = [o])) m.url = m.id ? '/assets/models/' + m.id + '.glb' : '/abs' + path.resolve(RAW, m.file);
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: o.w ||= 1600, height: o.h ||= 900 } });
p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 300)));
await p.goto('http://127.0.0.1:' + port + '/'); await p.waitForFunction(() => window.look); const info = await p.evaluate(o => window.look(o), o); await p.screenshot({ path: out }); console.log(info.join('\n')); await b.close(); srv.close();
