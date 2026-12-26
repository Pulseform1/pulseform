"""Measures the exported files (not the recipes) and writes the numbers the game needs to <raw>/out/meta.json."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))                                                # runs in isolated mode (python -I): the inputs are downloads
import mh, glb, anims, people
from anims import q2m, mv
from config import CONFIG

HANDS = {'torch_idle': 'left', 'lantern_idle': 'right', 'interact': 'left', 'yes': 'left', 'carry_walk': 'both', 'drive': 'both', 'push': 'both', 'dive_cam': 'both', 'dive_cam_kick': 'both', 'dive_scoot': 'both'}
HELD = {'dive_cam': 'dive_camera', 'dive_cam_kick': 'dive_camera', 'dive_scoot': 'scooter'}                                      # prop that lies in the hands during a clip


class Char:
    def __init__(s, path):
        g = s.g = glb.Read(path); N = s.N = g.j['nodes']; s.name = {n['name']: i for i, n in enumerate(N)}; s.par = [-1] * len(N)
        for i, n in enumerate(N):
            for c in n.get('children', []): s.par[c] = i
        s.t = np.array([n.get('translation', [0, 0, 0]) for n in N], float); s.r = np.array([n.get('rotation', [0, 0, 0, 1]) for n in N], float); k = g.j['skins'][0]; s.joints = k['joints']; s.ibm = g.acc(k['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)

    def pose(s, rot=None, pelvis=None):
        """world matrices with some node rotations replaced ({name: quat})"""
        r, t = s.r.copy(), s.t.copy()
        for n, q in (rot or {}).items(): r[s.name[n]] = q
        if pelvis is not None: t[s.name['pelvis']] = pelvis
        L = q2m(r); R, P = np.zeros((len(r), 3, 3)), np.zeros((len(r), 3))
        for i in range(len(r)):                                                                            # parents are always written before their children
            p = s.par[i]; R[i], P[i] = (L[i], t[i]) if p < 0 else (R[p] @ L[i], P[p] + R[p] @ t[i])
        return R, P

    def verts(s, R, P, lod=0, mats=None):
        o = []
        for p in s.g.j['meshes'][s.N[s.name[next(n for n in s.name if n.endswith(f'_LOD{lod}'))]]['mesh']]['primitives']:
            if mats and s.g.j['materials'][p['material']]['name'] not in mats: continue
            a = p['attributes']; V, J, W = s.g.acc(a['POSITION']).astype(float), s.g.acc(a['JOINTS_0']), s.g.acc(a['WEIGHTS_0']).astype(float); M = np.zeros((len(s.joints), 3, 4)); M[:, :3, :3], M[:, :3, 3] = R[s.joints], P[s.joints]; M = M @ s.ibm; h = np.concatenate([V, np.ones((len(V), 1))], 1); o.append(np.einsum('vk,vkij,vj->vi', W, M[J], h))
        return np.concatenate(o)


def load_clips(path):
    g = glb.Read(path); nm = [n['name'] for n in g.j['nodes']]; out = {}
    for a in g.j['animations']:
        d = {}; t = None
        for c in a['channels']:
            s = a['samplers'][c['sampler']]; d[(nm[c['target']['node']], c['target']['path'])] = g.acc(s['output']).astype(float); t = g.acc(s['input'])
        out[a['name']] = (t, d)
    return out


if __name__ == '__main__':
    O = mh.RAW + '/out/'; clips = load_clips(O + 'anims.glb'); res = {}; rnd = lambda x, k=3: np.round(np.asarray(x, float), k).tolist()

    def frame(c, name, i):
        t, d = clips[name]; i = int(i) % len(t); return c.pose({n: q[i] for (n, p), q in d.items() if p == 'rotation'}, d[('pelvis', 'translation')][i])
    for k in CONFIG:
        try: c = Char(O + k + '.glb')
        except FileNotFoundError: continue
        R, P = c.pose(); V = c.verts(R, P, mats=['skin', 'body']); A = c.verts(R, P); e = P[c.name['eyes']]; m = dict(standingHeight=rnd(V[:, 1].max()), topWithHairOrHat=rnd(A[:, 1].max()), eyeHeight=rnd(e[1]), eyeInHead=rnd(people.EYE), pelvisHeight=rnd(P[c.name['pelvis']][1]), soleY=rnd(A[:, 1].min(), 4), clipEyes={}, soleRange={})
        for n in ('idle', 'walk', 'jog', 'crouch_idle', 'crouch_walk', 'sit', 'drive', 'tread', 'swim', 'talk', 'torch_idle', 'dive_kick', 'dive_hover', 'dive_cam', 'dive_cam_kick', 'dive_scoot'):
            T = len(clips[n][0]); E = np.array([frame(c, n, i)[1][c.name['eyes']] for i in range(0, T, 2)]); m['clipEyes'][n] = rnd(E.mean(0))
        for n in ('idle', 'talk', 'fold_arms', 'torch_idle', 'yes', 'rail_idle', 'walk', 'jog', 'sit', 'pickup', 'kneel_fix', 'jump_land'): T = len(clips[n][0]); m['soleRange'][n] = rnd([c.verts(*frame(c, n, i))[:, 1].min() for i in range(0, T, 3)], 3); m['soleRange'][n] = [min(m['soleRange'][n]), max(m['soleRange'][n])]
        V = c.verts(*frame(c, 'sit', 5), mats=['cloth', 'body']); s = (np.abs(V[:, 0]) < .20) & (V[:, 2] > -.16) & (V[:, 2] < .05); m['seatHeight'] = rnd(np.quantile(V[s, 1], .01)); res[k] = m
        m['anchors'] = dict(eyes='in head: the point between the eyes', grip_l='in hand_l: centre of the fist, +Y along a held rod toward the thumb side, +Z forward from the knuckles', grip_r='in hand_r: same'); m['handAxes'] = '+Y to the knuckles, +Z to the thumb side'
        if k.startswith('char_player'):                                                                     # where a prop is when it lies in the right hand, and how far the left hand is from its other grip
            m['held'] = {}
            for n, prop in HELD.items():
                h = glb.Read(O + prop + '.glb').j['nodes']; at = {x['name']: (np.array(x['translation'], float), q2m(np.array(x['rotation'], float)[None])[0]) for x in h if x['name'].startswith('hold')}; R, P = frame(c, n, 0); g = {q: (P[c.name['grip_' + q]], R[c.name['grip_' + q]]) for q in 'lr'}; M = g['r'][1] @ at['hold_r'][1].T; o = g['r'][0] - M @ at['hold_r'][0]; m['held'][n] = dict(prop=prop, origin=rnd(o), leftHandOff=rnd(np.linalg.norm(o + M @ at['hold_l'][0] - g['l'][0])))
        print(k, json.dumps(m))
    # clips
    cl, S, tgt = anims.build(); A = {}
    for k, (Q, pel, info, loop) in cl.items():
        d = dict(seconds=round((len(pel) - 1) / anims.FPS, 3), loop=bool(loop))
        if k in ('walk', 'jog', 'carry_walk', 'crouch_walk', 'push'):
            R, P = anims.fk(Q, pel, tgt.J); v = []
            for q in ('_l', '_r'): p = info['planted' + q]; v += list(-np.diff(P['ball' + q][:, 2])[p[:-1] & p[1:]] * anims.FPS)
            d['groundSpeed'] = round(float(np.median(v)), 2); print(k, 'ground speed %.3f, planted foot %.3f..%.3f m/s' % (np.median(v), min(v), max(v)))
        if k in HANDS: d['hand'] = HANDS[k]
        A[k] = d
    res['anims'] = A; print(json.dumps(A)); json.dump(res, open(O + 'meta.json', 'w'), indent=1)
