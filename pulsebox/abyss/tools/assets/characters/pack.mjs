// Packs the finished GLBs with the shared packer and stores the measured numbers in the licence records.
// Normal maps are UASTC: 1024 px for the players and their gear, 512 px for the two others (512 px UASTC looks better on smooth cloth folds than 1024 px ETC1S).
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.resolve(here, '../../..'), out = (process.env.ABYSS_RAW || '/tmp/claude-0/s/533474443866/scratchpad/ab/raw') + '/characters/out', read = f => fs.existsSync(`${out}/${f}.json`) ? JSON.parse(fs.readFileSync(`${out}/${f}.json`)) : {}, meta = read('meta');
const MH = 'MakeHuman base mesh, targets, skins, hair and clothes (CC0 asset packs, static.makehumancommunity.org), re-cut, simulated, re-textured and baked for ABYSS', SUIT = 'MakeHuman base mesh, targets, skins and hair (CC0 asset packs, static.makehumancommunity.org); wetsuit, gloves and boots original (Python geometry and bake)', OWN = { source: 'original (Python geometry and bake)', author: 'original' };
const fine = { color: 1024, normal: 1024, data: 512 }, small = { color: 512, normal: 512, data: 256 }, soft = { color: 1024, normal: 512, data: 512 };
const jobs = {
  char_player_a: { tags: ['character', 'player'], source: SUIT, author: 'MakeHuman community (CC0), ABYSS', tex: fine },
  char_player_b: { tags: ['character', 'player'], source: SUIT, author: 'MakeHuman community (CC0), ABYSS', tex: fine },
  char_odessa: { tags: ['character', 'npc'], source: MH, author: 'MakeHuman community (CC0), ABYSS', tex: soft },
  char_tobias: { tags: ['character', 'npc'], source: MH + '; hat: https://polyhaven.com/a/fishermans_hat (CC0)', author: 'MakeHuman community, Poly Haven (CC0), ABYSS', tex: soft },
  anims: { tags: ['animation'], source: 'Quaternius Universal Animation Library 1 and 2, Standard (CC0, quaternius.com), retargeted; the jog (gait.py) and all diving clips (dive.py) are original', author: 'Quaternius (CC0), ABYSS', extra: { clips: meta.anims } },
  gear: { tags: ['wearable', 'diving'], ...OWN, tex: fine, extra: { triangles: read('gear'), rigid: { gear_mask_head: 'head' }, skinned: ['gear_set_a', 'gear_set_b', 'gear_fins', 'gear_fins_b'] } },
  dive_camera: { tags: ['prop', 'diving', 'held'], ...OWN, source: OWN.source + '; handwriting on the tape: La Belle Aurore (OFL 1.1)', tex: fine },
  dive_lamp: { tags: ['prop', 'diving', 'held'], ...OWN, tex: small },
  scooter: { tags: ['prop', 'diving', 'held'], ...OWN, tex: { color: 1024, normal: 512, data: 512 } },
};
for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(jobs)) {
  const o = { dir: 'models', ktx: { normal: { uastc: true } }, licence: 'CC0', extra: meta[id] || (fs.existsSync(`${out}/${id}.json`) ? read(id) : {}), ...jobs[id] };
  console.log(execFileSync('node', ['tools/assets/pack.mjs', `${out}/${id}.glb`, id, JSON.stringify(o)], { cwd: root, encoding: 'utf8' }).trim());
}
