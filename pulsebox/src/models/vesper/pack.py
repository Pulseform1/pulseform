"""vesper.npz -> model.bin, for the viewer (the viewer page writes vesper.glb, see glb.cjs)"""
import sys, json, os, numpy as np
from rig import BONES
Z = np.load(sys.argv[1]); out = sys.argv[2]; names = sorted({k.split('__')[0] for k in Z.files if '__' in k}); head = []; blob = b''
COL = dict(brow='7c2326', skin='f3d3c0', hair='cfc6ea', coat='3b2450', satin='2c1a3d', trousers='38344f', boots='1f1a2b', vest='efe4d0', shirt='fbf7ee', belt='241a30', gold='d9a441', glove='7fe0bd', mint='7fe0bd', cravat='a9efd3', gem='2fb894', stripe='5f3d80', seam='15121f', strap='4a2b1f', trim='d9a441', trim2='5fd0aa', mask='2d1a3d', plum='5a2f73', white='ffffff', iris='4fd6a4', iris2='1b6b5c', pupil='10222a', shine='ffffff', lash='2a1c33', lips='a9605c', card='fffaf0', capeout='4a2c64', capein='8fe6c6')
for n in names:
    v, t, nn, uv = (Z[f'{n}__{k}'] for k in 'vtnu'); lo, hi = v.min(0), v.max(0); q = np.round((v-lo)/np.maximum(hi-lo, 1e-9)*65535).astype(np.uint16); m = np.round(np.clip(nn, -1, 1)*127).astype(np.int8); hasuv = bool(np.abs(uv).max() > 0)
    parts = [np.concatenate([q, np.zeros((len(q), 1), np.uint16)], 1).tobytes(), np.concatenate([m, np.zeros((len(m), 1), np.int8)], 1).tobytes(), t.astype(np.uint32).tobytes()]+([np.round(np.clip(uv, 0, 1)*65535).astype(np.uint16).tobytes()]  if hasuv else [])+[Z[f'{n}__j'].tobytes(), Z[f'{n}__i'].tobytes()]
    head.append(dict(n=n, c=COL[n], lo=lo.tolist(), hi=hi.tolist(), nv=len(v), nt=len(t), uv=hasuv)); blob += b''.join(parts)
h = json.dumps(dict(parts=head, bones=[[a, b, [round(float(q), 5) for q in c]] for a, b, c in BONES], cape=dict(n=list(Z['capegrid'].shape[:2]), p=[round(float(q), 4) for q in Z['capegrid'].reshape(-1)], uv=[round(float(q), 4) for q in Z['capeuv'].reshape(-1)]))).encode(); h += b' '*(-len(h) % 4); open(out+'/model.bin', 'wb').write(len(h).to_bytes(4, 'little')+h+blob); print(len(blob), 'bytes')
