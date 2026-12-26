// Rebuilds the fish package: 20 fish, gull, crab, turtle, eagle ray, jelly, and the larger animals of the dive.
//   ABYSS_RAW=... node tools/assets/fish/build.mjs [id ...]        (no ids = everything; two at a time)
//   JOBS=1: one at a time; PACK=1: only pack the raw models that are there; PYTHON: an interpreter with numpy, scipy and pillow (default: the venv next to ABYSS_RAW)
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, '../../..'), RAW = process.env.ABYSS_RAW || path.join(ROOT, '.raw');
const PY = process.env.PYTHON || path.join(RAW, '../venv/bin/python'), src = fs.readFileSync(path.join(HERE, 'species.py'), 'utf8');
const fish = new Map([...src.matchAll(/id='(\w+)', name='([^']+)', latin='([^']+)'/g)].map(m => [m[1], { common: m[2], latin: m[3] }]));
const animals = { gull: ['bird'], crab: ['shore'], turtle: ['sea'], eagle_ray: ['sea'], jelly: ['sea'] };
// the animals of the dive bring their notes along (names, length, speed, movement) in a .json next to the raw model
const dive = { reef_shark: ['shark'], manta: ['ray'], leviathan: ['whale', 'glow'], dolphin: ['whale'], humpback: ['whale'], octopus: ['mollusc'], moray: ['fish', 'eel'], seahorse: ['fish'], lionfish: ['fish'], sardine: ['fish'], anemonefish: ['fish'], anemone: ['reef'], lobster: ['shore'], cuttlefish: ['mollusc'], hammerhead: ['shark'], anglerfish: ['fish', 'glow'], gulper_eel: ['fish', 'eel', 'glow'], giant_squid: ['mollusc'], isopod: ['shore'], nautilus: ['mollusc'], tubeworms: ['reef'], garden_eel: ['fish', 'eel'], garden_eels: ['fish', 'eel'] }, finest = new Set(['leviathan']);   // finest: seen from very close, so its colours are stored almost untouched
const run = (cmd, args) => new Promise((ok, no) => { const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ABYSS_RAW: RAW }, stdio: ['ignore', 'pipe', 'inherit'] }); let o = ''; p.stdout.on('data', d => o += d); p.on('close', c => c ? no(new Error(cmd + ' ' + args.join(' ') + ' failed\n' + o)) : ok(o.trim())); });
const todo = process.argv.slice(2).length ? process.argv.slice(2) : [...fish.keys(), ...Object.keys(animals), ...Object.keys(dive)], jobs = +process.env.JOBS || 2;
async function one(id) {
  const f = fish.get(id), out = f ? 'fish_' + id : id;
  if (!process.env.PACK) await run(PY, [path.join(HERE, 'build.py'), id]);
  const notes = dive[id] ? JSON.parse(fs.readFileSync(path.join(RAW, 'fish/out', id + '.json'))) : f || {};
  const o = { tex: { color: 1024, normal: 1024, data: 256 }, ktx: { ...(finest.has(id) ? { color: { uastc: true } } : {}), normal: { uastc: true }, data: { uastc: true } }, keepAttributes: true, source: 'original (built by tools/assets/fish)', author: 'original', licence: 'CC0', tags: f ? ['fish'] : ['animal', ...(animals[id] || dive[id])], extra: notes };
  console.log((await run('node', ['tools/assets/pack.mjs', path.join(RAW, 'fish/out', out + '.glb'), out, JSON.stringify(o)])).split('\n').pop());
}
await Promise.all(Array.from({ length: jobs }, async () => { while (todo.length) await one(todo.shift()); }));
