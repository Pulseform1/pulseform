// Packs the finished GLBs with the shared packer and stores the measured numbers in the licence records.
// Normal maps: 512 px UASTC looks better on smooth cloth folds than 1024 px ETC1S (no stair-steps) at about the same download size.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.resolve(here, '../../..'), out = (process.env.ABYSS_RAW || '/tmp/claude-0/s/533474443866/scratchpad/ab/raw') + '/characters/out', meta = JSON.parse(fs.readFileSync(out + '/meta.json'));
const MH = 'MakeHuman base mesh, targets, skins, hair and clothes (CC0 asset packs, static.makehumancommunity.org), re-cut, simulated, re-textured and baked for ABYSS';
const jobs = {
  char_player_a: { tags: ['character', 'player'], source: MH, author: 'MakeHuman community (CC0), ABYSS' },
  char_player_b: { tags: ['character', 'player'], source: MH, author: 'MakeHuman community (CC0), ABYSS' },
  char_odessa: { tags: ['character', 'npc'], source: MH, author: 'MakeHuman community (CC0), ABYSS' },
  char_tobias: { tags: ['character', 'npc'], source: MH + '; hat: https://polyhaven.com/a/fishermans_hat (CC0)', author: 'MakeHuman community, Poly Haven (CC0), ABYSS' },
  anims: { tags: ['animation'], source: 'Quaternius Universal Animation Library 1 and 2, Standard (CC0, quaternius.com), retargeted; jog and sprint are original (gait.py) with the library arm swing', author: 'Quaternius (CC0), ABYSS' },
  gear: { tags: ['wearable', 'diving'], source: 'original (Python geometry and bake)', author: 'original' },
};
for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(jobs)) {
  const j = jobs[id], o = { dir: 'models', tex: { color: 1024, normal: 512, data: 512 }, ktx: id === 'gear' ? {} : { normal: { uastc: true } }, licence: 'CC0', ...j, extra: id === 'anims' ? { clips: meta.anims } : id === 'gear' ? { bones: { gear_mask_head: 'head', gear_fin_foot_l: 'foot_l', gear_fin_foot_r: 'foot_r' } } : meta[id] || {} };
  console.log(execFileSync('node', ['tools/assets/pack.mjs', `${out}/${id}.glb`, id, JSON.stringify(o)], { cwd: root, encoding: 'utf8' }).trim());
}
