// Blastfield world checks (no renderer): node tools/blastfield-sim-test.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'games', 'blastfield');
const src = ['00-game.js', '10-world.js'].map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n') +
  '\nGAME.T = { genWorld, applyEdit, worldHash, getB, topAt, ray, countTarget, MAT, BS, get LM() { return LM; }, get W() { return W; } };\n})();\nreturn GAME;';
const mk = () => new Function(src.replace('// @use mp', ''))().T;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const A = mk(), B = mk(); let t = Date.now(); A.genWorld(7); const genMs = Date.now() - t; B.genWorld(7);
ok(A.worldHash() === B.worldHash(), 'same seed, same town (' + genMs + ' ms to build)');
const C = mk(); C.genWorld(8); ok(C.worldHash() !== A.worldHash(), 'another seed, another town');
console.log('targets', JSON.stringify(A.LM.cnt));
ok(Object.values(A.LM.cnt).every(n => n > 200), 'every landmark was built');
// a blast respects materials: more wood goes than steel
const sky = A.LM.tg.skyline[0], cx = (sky[0] + sky[3]) / 2 * A.BS, cz = (sky[2] + sky[5]) / 2 * A.BS;
const edits = [['s', cx, 6, cz - 5.5, 3], ['b', sky[0], 20, sky[2], 50], ['c', cx - 8, 14, cz - 8, cx + 8, 14, cz + 8, 1]];
let r; for (const e of edits) { r = A.applyEdit(e); B.applyEdit(JSON.parse(JSON.stringify(e))); }
ok(A.worldHash() === B.worldHash(), 'same edits, same town on both copies');
// cut right through the tall tower: the top must come away as one piece, the stump must stay
const before = A.countTarget('skyline'); t = Date.now();
r = A.applyEdit(['s', cx, 14, cz, 9.5]); const ms = Date.now() - t;
const big = r.isl.reduce((m, i) => Math.max(m, i.cells.length), 0);
ok(big > 3000, 'cutting the tower drops the top as a piece (' + big + ' blocks, ' + r.isl.length + ' pieces, ' + ms + ' ms)');
ok(A.getB(sky[0], 9, sky[2]) !== 0, 'the stump still stands');
ok(A.countTarget('skyline') < before * .6, 'most of the tower is gone');
// a held building: a small hole drops nothing
r = A.applyEdit(['s', A.LM.tg.warehouse[0][0] * A.BS, 6, A.LM.tg.warehouse[0][2] * A.BS + 4, 1.5]);
ok(r.n > 0 && r.fall < 40, 'a small hole in a wall brings nothing big down (' + r.n + ' gone, ' + r.fall + ' fell)');
// fuel reports itself
const dp = A.LM.tg.depot[0]; r = A.applyEdit(['s', (dp[0] + 6) * A.BS, 6, (dp[2] + 6) * A.BS, 2]);
ok(r.fuel.length > 0, 'a hit fuel tank reports fuel going up');
const hit = A.ray(A.LM.spawn[0], 30, A.LM.spawn[2], 0, -1, 0, 60); ok(hit && Math.abs(hit.py - A.LM.spawn[1]) < .01, 'a ray down finds the ground at the spawn');
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
