// Rebuilds the fish package: 20 fish, gull, crab, turtle, eagle ray, jelly.
//   ABYSS_RAW=... node tools/assets/fish/build.mjs [id ...]        (no ids = everything; two at a time)
//   PYTHON: an interpreter with numpy, scipy and pillow (default: the venv next to ABYSS_RAW)
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..'), RAW = process.env.ABYSS_RAW || path.join(ROOT, '.raw');
const PY = process.env.PYTHON || path.join(RAW, '../venv/bin/python'), src = fs.readFileSync(path.join(HERE, 'species.py'), 'utf8');
const fish = new Map([...src.matchAll(/id='(\w+)', name='([^']+)', latin='([^']+)'/g)].map(m => [m[1], { common: m[2], latin: m[3] }]));
const animals = { gull: ['bird'], crab: ['shore'], turtle: ['sea'], eagle_ray: ['sea'], jelly: ['sea'] };
const run = (cmd, args) => new Promise((ok, no) => { const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ABYSS_RAW: RAW }, stdio: ['ignore', 'pipe', 'inherit'] }); let o = ''; p.stdout.on('data', d => o += d); p.on('close', c => c ? no(new Error(cmd + ' ' + args.join(' ') + ' failed\n' + o)) : ok(o.trim())); });
const todo = process.argv.slice(2).length ? process.argv.slice(2) : [...fish.keys(), ...Object.keys(animals)];
async function one(id) {
  const f = fish.get(id), out = f ? 'fish_' + id : id;
  await run(PY, [path.join(HERE, 'build.py'), id]);
  const o = { tex: { color: 1024, normal: 512, data: 256 }, ktx: { normal: { uastc: true }, data: { uastc: true } }, keepAttributes: true, source: 'original (built by tools/assets/fish)', author: 'original', licence: 'CC0', tags: f ? ['fish'] : ['animal', ...animals[id]], extra: f || {} };
  console.log((await run('node', ['tools/assets/pack.mjs', path.join(RAW, 'fish/out', out + '.glb'), out, JSON.stringify(o)])).split('\n').pop());
}
await Promise.all([0, 1].map(async () => { while (todo.length) await one(todo.shift()); }));
