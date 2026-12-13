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
ok(A.getB(sky[0] + 5, 9, sky[2] + 5) !== 0 && A.getB(sky[0], 8, sky[2]) !== 0, 'the stump still stands (its steel core and its base)');
// a sliver left between two holes snaps by itself
{ const C2 = mk(); C2.genWorld(7); const w = C2.LM.tg.warehouse[0], y = 5.5, z = w[2] * C2.BS + .25, x = (w[0] + 12) * C2.BS; C2.applyEdit(['s', x - 1.6, y, z, 1.5]); C2.applyEdit(['s', x + 1.6, y, z, 1.5]); let left = 0; for (let yy = 9; yy <= 13; yy++) if (C2.getB(Math.floor(x / C2.BS), yy, w[2])) left++; ok(left > 0, 'only what is hit breaks: the sliver of wall between two holes stays (' + left + ' blocks of it)');
  const P1 = mk(), P2 = mk(); P1.genWorld(7); P2.genWorld(7); const ix = 130 + 1152 * (200 + 1152 * 20), e = ['p', 64, [ix, ix + 1, ix + 1152], [7, 6, 5]]; P1.applyEdit(e); P2.applyEdit(JSON.parse(JSON.stringify(e))); ok(P1.getB(130, 20, 200) === 7 && P1.getB(131, 20, 200) === 6 && P1.worldHash() === P2.worldHash(), 'rubble placed back into the world is the same on every copy'); }
ok(A.countTarget('skyline') < before * .6, 'most of the tower is gone');
// a held building: a small hole drops nothing
r = A.applyEdit(['s', A.LM.tg.warehouse[0][0] * A.BS, 6, A.LM.tg.warehouse[0][2] * A.BS + 4, 1.5]);
ok(r.n > 0 && r.fall < 40, 'a small hole in a wall brings nothing big down (' + r.n + ' gone, ' + r.fall + ' fell)');
// fuel reports itself
const dp = A.LM.tg.depot[0]; r = A.applyEdit(['s', (dp[0] + 6) * A.BS, 6, (dp[2] + 6) * A.BS, 2]);
ok(r.fuel.length > 0, 'a hit fuel tank reports fuel going up');
const hit = A.ray(A.LM.spawn[0], 30, A.LM.spawn[2], 0, -1, 0, 60); ok(hit && Math.abs(hit.py - A.LM.spawn[1]) < .01, 'a ray down finds the ground at the spawn');
for (const mp of ['frost', 'sun']) { const M1 = mk(), M2 = mk(); let t1 = Date.now(); M1.genWorld(7, mp); const ms2 = Date.now() - t1; M2.genWorld(7, mp);
  ok(M1.worldHash() === M2.worldHash(), mp + ': same town twice (' + ms2 + ' ms)'); console.log(mp, 'targets', JSON.stringify(M1.LM.cnt));
  ok(Object.values(M1.LM.cnt).every(n => n > 150), mp + ': every landmark was built'); ok(M1.LM.spawn[1] > 1 && M1.LM.pads.length >= 6, mp + ': a spawn on the ground and vehicle pads (spawn y ' + M1.LM.spawn[1] + ')');
  const tg = Object.keys(M1.LM.tg)[0], b = M1.LM.tg[tg][0], r = M1.applyEdit(['s', (b[0] + b[3]) / 4, (b[1] + 3) * M1.BS, (b[2] + b[5]) / 4, 6]); ok(r.n > 50, mp + ': a blast on ' + tg + ' breaks it (' + r.n + ' blocks, ' + r.fall + ' fell)'); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
