// Renders assets to a picture so they can be checked by eye.
//   node tools/assets/preview.mjs out.png '{"models":[{"id":"crate"},{"id":"fern"}],"az":35,"el":18}'      (id = assets/models/<id>.glb, or "path" = any .glb under the project or ABYSS_RAW)
//   per model: pick (regex of node names, default _LOD0$), whole:true (everything, for characters), anim, time, az, el, look:[x,y,z], dist
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';
const require = createRequire(import.meta.url), HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../..');
let pw; try { pw = require('playwright'); } catch (e) { pw = createRequire('/opt/')('playwright'); }
const [, , out, json] = process.argv, o = JSON.parse(json);
const js = (await esbuild.build({ entryPoints: [path.join(HERE, 'preview-client.js')], bundle: true, write: false, format: 'esm', logLevel: 'error' })).outputFiles[0].text;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { s.setHeader('content-type', 'text/html'); return s.end('<!doctype html><body style="margin:0;background:#333"><script type="module" src="/p.js"></script>'); } if (u === '/p.js') { s.setHeader('content-type', 'text/javascript'); return s.end(js); }
  const f = u.startsWith('/abs/') ? u.slice(4) : path.join(ROOT, u); if (!fs.existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(s); });
await new Promise(k => srv.listen(0, '127.0.0.1', k)); const port = srv.address().port;
for (const m of o.models) m.url = m.path ? '/abs/' + path.resolve(m.path) : '/assets/models/' + m.id + '.glb', m.name ??= m.id || path.basename(m.path);
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: o.w || 1400, height: o.h || 900 } });
p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 300)));
await p.goto('http://127.0.0.1:' + port + '/'); await p.waitForFunction(() => window.preview); const info = await p.evaluate(o => window.preview(o), o); await p.screenshot({ path: out }); console.log(info.join('\n')); await b.close(); srv.close();
