"""vesper.npz -> model.bin (small, for the viewer) and vesper.glb (opens in Blender and most 3D programs)"""
import sys, json, os, numpy as np, trimesh
from PIL import Image
Z = np.load(sys.argv[1]); out = sys.argv[2]; names = sorted({k.split('__')[0] for k in Z.files}); head = []; blob = b''
COL = dict(skin='f3d3c0', hair='cfc6ea', coat='3b2450', satin='2c1a3d', trousers='38344f', boots='1f1a2b', vest='efe4d0', shirt='fbf7ee', belt='241a30', gold='d9a441', glove='7fe0bd', mint='7fe0bd', cravat='a9efd3', gem='2fb894', stripe='5f3d80', seam='15121f', strap='4a2b1f', trim='d9a441', trim2='5fd0aa', mask='fbf6ea', plum='5a2f73', white='ffffff', iris='4fd6a4', iris2='1b6b5c', pupil='10222a', shine='ffffff', lash='2a1c33', lips='a9605c', card='fffaf0', capeout='4a2c64', capein='8fe6c6')
sc = trimesh.Scene()
for n in names:
    v, t, nn, uv = (Z[f'{n}__{k}'] for k in 'vtnu'); lo, hi = v.min(0), v.max(0); q = np.round((v-lo)/np.maximum(hi-lo, 1e-9)*65535).astype(np.uint16); m = np.round(np.clip(nn, -1, 1)*127).astype(np.int8); hasuv = bool(np.abs(uv).max() > 0)
    parts = [np.concatenate([q, np.zeros((len(q), 1), np.uint16)], 1).tobytes(), np.concatenate([m, np.zeros((len(m), 1), np.int8)], 1).tobytes(), t.astype(np.uint32).tobytes()]+([np.round(np.clip(uv, 0, 1)*65535).astype(np.uint16).tobytes()] if hasuv else [])
    head.append(dict(n=n, c=COL[n], lo=lo.tolist(), hi=hi.tolist(), nv=len(v), nt=len(t), uv=hasuv)); blob += b''.join(parts)
    c = [int(COL[n][i:i+2], 16) for i in (0, 2, 4)]; lin = [(x/255)**2.2 for x in c]; art = f'{out}/{n}.png'; img = Image.open(art).convert('RGB') if hasuv and os.path.exists(art) else None; sc.add_geometry(trimesh.Trimesh(v, t, vertex_normals=nn, process=False, visual=trimesh.visual.TextureVisuals(uv=np.stack([uv[:, 0], 1-uv[:, 1]], -1), material=trimesh.visual.material.PBRMaterial(name=n, baseColorFactor=[255]*4 if img else c+[255], baseColorTexture=img, roughnessFactor=.35 if n in ('gold', 'boots', 'gem') else .8, metallicFactor=.8 if n == 'gold' else 0))), node_name=n, geom_name=n)
h = json.dumps(head).encode(); h += b' '*(-len(h) % 4); open(out+'/model.bin', 'wb').write(len(h).to_bytes(4, 'little')+h+blob); sc.export(out+'/vesper.glb'); print(len(blob), 'bytes')
