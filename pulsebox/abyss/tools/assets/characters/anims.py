"""Retargets the CC0 Quaternius animation libraries onto the shared ABYSS skeleton and writes anims.glb (nodes + clips, no mesh).

For every bone an anatomical frame is known in both rest poses (bone direction + flexion axis). The target bone simply takes the
world orientation of the source frame, so T-pose against A-pose does not matter. Feet are placed with two-bone IK so that the sole
clearance of the source mesh is reproduced exactly on our foot. Forearm twist is shared between wrist and elbow.
"""
import json, os, sys
import numpy as np
import mh, glb, people
from people import NAMES, PARENT, NEXT, FINGERS, unit

DL = os.path.normpath(mh.RAW + '/../../dl')
UAL1, UAL2 = DL + '/ual/lib/Godot/AnimationLibrary_Godot_Standard.glb', DL + '/ual2/lib/Unreal-Godot/UAL2_Standard.glb'
FPS = 30
# clip: (library, source name, loop)
CLIPS = {
    'idle': (1, 'Idle_Loop', 1), 'walk': (1, 'Walk_Loop', 1), 'jog': (1, 'Jog_Fwd_Loop', 1), 'sprint': (1, 'Sprint_Loop', 1),
    'swim': (1, 'Swim_Fwd_Loop', 1), 'tread': (1, 'Swim_Idle_Loop', 1),
    'jump_start': (1, 'Jump_Start', 0), 'jump_loop': (1, 'Jump_Loop', 1), 'jump_land': (1, 'Jump_Land', 0),
    'sit': (1, 'Sitting_Idle_Loop', 1), 'sit_talk': (1, 'Sitting_Talking_Loop', 1), 'drive': (1, 'Driving_Loop', 1),
    'interact': (1, 'Interact', 0), 'pickup': (2, 'Farm_Harvest', 0), 'kneel_fix': (1, 'Fixing_Kneeling', 0),
    'torch_idle': (1, 'Idle_Torch_Loop', 1), 'lantern_idle': (2, 'Idle_Lantern_Loop', 1), 'talk': (1, 'Idle_Talking_Loop', 1),
    'fold_arms': (2, 'Idle_FoldArms_Loop', 1), 'rail_idle': (2, 'Idle_Rail_Loop', 1), 'carry_walk': (2, 'Walk_Carry_Loop', 1),
    'throw': (2, 'OverhandThrow', 0), 'eat': (2, 'Consume', 0), 'chest_open': (2, 'Chest_Open', 0), 'chop': (2, 'TreeChopping_Loop', 1),
    'crouch_idle': (1, 'Crouch_Idle_Loop', 1), 'crouch_walk': (1, 'Crouch_Fwd_Loop', 1), 'yes': (2, 'Yes', 0), 'no': (2, 'Idle_No_Loop', 1),
    'push': (1, 'Push_Loop', 1), 'hit': (1, 'Hit_Chest', 0),
}
GROUND = {'idle', 'walk', 'jog', 'sprint', 'jump_start', 'jump_land', 'sit', 'sit_talk', 'drive', 'interact', 'pickup', 'kneel_fix', 'torch_idle', 'lantern_idle', 'talk', 'fold_arms',
          'rail_idle', 'carry_walk', 'throw', 'eat', 'chest_open', 'chop', 'crouch_idle', 'crouch_walk', 'yes', 'no', 'push', 'hit'}

# ---------- small rotation library (matrices (...,3,3), quaternions xyzw)


def q2m(q):
    q = q / np.linalg.norm(q, axis=-1, keepdims=True); x, y, z, w = np.moveaxis(q, -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def m2q(M):
    M = np.asarray(M); o = np.zeros(M.shape[:-2] + (4,)); f = o.reshape(-1, 4)
    for i, m in enumerate(M.reshape(-1, 3, 3)):
        t = m[0, 0] + m[1, 1] + m[2, 2]
        if t > 0: s = np.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
        elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]: s = np.sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2; q = [s / 4, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s]
        elif m[1, 1] > m[2, 2]: s = np.sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2; q = [(m[0, 1] + m[1, 0]) / s, s / 4, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s]
        else: s = np.sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2; q = [(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, s / 4, (m[1, 0] - m[0, 1]) / s]
        f[i] = np.array(q) / np.linalg.norm(q)
    return o


def axis_rot(ax, a):
    """rotation matrices about unit axes ax (T,3) by angles a (T)"""
    x, y, z = np.moveaxis(ax, -1, 0); K = np.zeros(ax.shape[:-1] + (3, 3)); K[..., 0, 1], K[..., 0, 2], K[..., 1, 0], K[..., 1, 2], K[..., 2, 0], K[..., 2, 1] = -z, y, z, -x, -y, x
    a = np.asarray(a)[..., None, None]; return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


T_ = lambda M: np.swapaxes(M, -1, -2)
mv = lambda M, v: np.einsum('...ij,...j->...i', M, v)


def ours(n):
    """source node name -> our bone name"""
    n = n.replace('DEF-', '')
    f = {'hips': 'pelvis', 'spine.001': 'spine_01', 'spine.002': 'spine_02', 'spine.003': 'spine_03', 'neck': 'neck_01', 'head': 'head', 'Head': 'head'}
    if n in f: return f[n]
    s = '_l' if n.endswith('.L') else '_r' if n.endswith('.R') else ''
    if s:
        b = n[:-2]; m = {'shoulder': 'clavicle', 'upper_arm': 'upperarm', 'forearm': 'lowerarm', 'hand': 'hand', 'thigh': 'thigh', 'shin': 'calf', 'foot': 'foot', 'toe': 'ball'}
        return (m.get(b) or b.replace('f_', '').replace('.', '_')) + s
    return n if n in NAMES else None


class Source:
    def __init__(self, path):
        g = self.g = glb.Read(path); N = g.j['nodes']; self.n = len(N); self.par = [-1] * self.n
        for i, a in enumerate(N):
            for c in a.get('children', []): self.par[c] = i
        self.order = []
        def walk(i): self.order.append(i); [walk(c) for c in N[i].get('children', [])]
        for r in g.j['scenes'][0]['nodes']: walk(r)
        self.t0 = np.array([a.get('translation', [0, 0, 0]) for a in N], float); self.r0 = np.array([a.get('rotation', [0, 0, 0, 1]) for a in N], float)
        self.idx = {ours(a['name']): i for i, a in enumerate(N) if ours(a['name'])}
        self.R0, self.P0 = self.world(self.r0[None], self.t0[None]); self.R0, self.P0 = self.R0[0], self.P0[0]
        self.anim = {a['name']: a for a in g.j['animations']}
        # skinned mesh of the mannequin (for sole and seat clearance)
        s = g.j['skins'][0]; P = [p['attributes'] for m in g.j['meshes'] for p in m['primitives']]
        self.sj = s['joints']; self.ibm = g.acc(s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
        self.V = np.concatenate([g.acc(p['POSITION']) for p in P]).astype(float); self.J = np.concatenate([g.acc(p['JOINTS_0']) for p in P]); W = np.concatenate([g.acc(p['WEIGHTS_0']) for p in P]).astype(float)
        if W.max() > 2: W /= 255 if W.max() < 256 else 65535
        self.W = W / W.sum(1, keepdims=True)

    def world(self, r, t):
        R, P = np.zeros(r.shape[:2] + (3, 3)), np.zeros(t.shape); L = q2m(r)
        for i in self.order:
            p = self.par[i]
            if p < 0: R[:, i], P[:, i] = L[:, i], t[:, i]
            else: R[:, i] = R[:, p] @ L[:, i]; P[:, i] = P[:, p] + mv(R[:, p], t[:, i])
        return R, P

    def sample(self, name):
        """local TRS at 30 fps: (rot (T,n,4), pos (T,n,3))"""
        a = self.anim[name]; g = self.g; dur = max(g.acc(s['input'])[-1] for s in a['samplers']); T = int(round(dur * FPS)) + 1; tt = np.arange(T) / FPS
        r, t = np.tile(self.r0, (T, 1, 1)), np.tile(self.t0, (T, 1, 1))
        for c in a['channels']:
            s = a['samplers'][c['sampler']]; k = g.acc(s['input']).astype(float); v = g.acc(s['output']).astype(float); i, p = c['target']['node'], c['target']['path']
            if p == 'scale': continue
            if p == 'rotation':
                for j in range(1, len(v)):
                    if v[j] @ v[j - 1] < 0: v[j] = -v[j]
            x = np.stack([np.interp(tt, k, v[:, q]) for q in range(v.shape[1])], 1)
            if p == 'rotation': r[:, i] = x / np.linalg.norm(x, axis=1, keepdims=True)
            else: t[:, i] = x
        return r, t

    def skin(self, R, P, sel):
        """world positions (T, len(sel), 3) of mannequin vertices"""
        M = np.zeros((len(R), len(self.sj), 3, 4)); M[..., :3], M[..., 3] = R[:, self.sj], P[:, self.sj]
        M = M @ self.ibm[None]; h = np.concatenate([self.V[sel], np.ones((len(sel), 1))], 1); o = 0
        for k in range(4): o = o + self.W[sel, k][None, :, None] * np.einsum('tvij,vj->tvi', M[:, self.J[sel, k]], h)
        return o


def foot_verts(src, side):
    ids = [src.sj.index(src.idx[b + side]) for b in ('foot', 'ball')]; w = sum((src.W * (src.J == i)).sum(1) for i in ids); return np.where(w > .6)[0]


class Target:
    """our canonical skeleton with the reference man's proportions"""
    def __init__(self):
        r = people.person(people.REF); self.J = r['J']; self.C = people.canonical()['rest']; self.off = {n: self.J[n] - (self.J[PARENT[n]] if PARENT[n] else 0) for n in NAMES}
        W = mh.weights(); v = r['v'][:13380]; self.sole = {}
        for s in ('_l', '_r'):
            f, b = W[:13380, NAMES.index('foot' + s)], W[:13380, NAMES.index('ball' + s)]; m = (f + b > .9) & (v[:, 1] < .035); self.sole[s] = (v[m], (b / np.maximum(f + b, 1e-9))[m])
        self.thigh, self.calf = people.THIGH, people.CALF


def retarget(src, tgt, name, loop, ground, opt={}):
    r, t = src.sample(name); R, P = src.world(r, t); root = src.idx.get('root', [i for i, a in enumerate(src.g.j['nodes']) if a['name'] == 'root'][0]); T = len(R); I = src.idx
    P = P - (P[:, root] - P[:1, root])[:, None] * [1, 0, 1]                                                  # in place
    W = {}
    # ----- orientations
    for n in NAMES:
        if n == 'root': W[n] = np.tile(np.eye(3), (T, 1, 1)); continue
        i = I[n]; D = R[:, i] @ src.R0[i].T
        if n.startswith(('pelvis', 'spine', 'neck', 'head', 'clavicle')): W[n] = D @ tgt.C[n]
        elif n.startswith(('foot', 'ball')): W[n] = D                                                      # source feet point straight ahead at rest, so do our foot axes
        elif n.startswith('hand'):
            q = n[-2:]; a = src.P0; y = a[I['middle_01' + q]] - a[i]; W[n] = D @ people.frame(y, np.cross(y, a[I['index_01' + q]] - a[I['pinky_01' + q]]))
        else: W[n] = R[:, i]                                                                               # +Y along the bone, +X flexion: the same convention in both rigs
    # ----- pelvis
    hs, hs0 = (P[:, I['thigh_l']] + P[:, I['thigh_r']]) / 2, (src.P0[I['thigh_l']] + src.P0[I['thigh_r']]) / 2
    ht0 = (tgt.J['thigh_l'] + tgt.J['thigh_r']) / 2; leg_s = np.linalg.norm(src.t0[I['calf_l']]) + np.linalg.norm(src.t0[I['foot_l']]); s = (tgt.thigh + tgt.calf) / leg_s
    hip = ht0 + (hs - hs0) * s; pel = hip - mv(W['pelvis'], ht0 - tgt.J['pelvis'])
    info = {}
    if ground:                                                                                             # vertical: keep the bend of the legs, not the absolute height
        pass
    # ----- legs: sole clearance of the source, then IK
    for q in ('_l', '_r'):
        sel = src.sel[q]; cl = src.skin(R, P, sel)[..., 1].min(1); cl0 = src.V_rest[q]; clear = np.maximum((cl - cl0) * s, 0) if ground else (cl - cl0) * s
        v, wb = tgt.sole[q]; Cf, Cb = tgt.C['foot' + q], tgt.C['ball' + q]; Rf, Rb = W['foot' + q] @ Cf.T, W['ball' + q] @ Cb.T
        W['foot' + q], W['ball' + q] = Rf @ Cf, Rb @ Cb
        # our feet point out 1.3 degrees at rest; keep that heading
        lf = v - tgt.J['foot' + q]; bo = tgt.J['ball' + q] - tgt.J['foot' + q]; lb = v - tgt.J['ball' + q]
        y = np.einsum('tij,vj->tvi', Rf, lf)[..., 1] * (1 - wb) + (mv(Rf, bo)[:, None, 1] + np.einsum('tij,vj->tvi', Rb, lb)[..., 1]) * wb
        ay = clear - y.min(1)
        hj = pel + mv(W['pelvis'], tgt.J['thigh' + q] - tgt.J['pelvis'])
        a = np.stack([hj[:, 0] + (P[:, I['foot' + q], 0] - P[:, I['thigh' + q], 0]) * s, ay, P[:, I['foot' + q], 2] * s + (ht0[2] - hs0[2] * s)], 1)
        info['reach' + q] = np.linalg.norm(a - hj, axis=1).max() / (tgt.thigh + tgt.calf); info['ankle' + q], info['clear' + q] = a, clear
        W['thigh' + q], W['calf' + q], end = leg_ik(hj, a, W['thigh' + q], W['calf' + q], tgt.thigh, tgt.calf); info['err' + q] = np.abs(end - a).max()
        # the hip offset of each leg direction comes from the joints, our bones point along +Y exactly
    # ----- forearm takes part of the wrist twist
    for q in ('_l', '_r'):
        ax = W['lowerarm' + q][..., 1]; a, b = W['lowerarm' + q][..., 0], W['hand' + q][..., 0]
        per = lambda v: unit(v - ax * (v * ax).sum(-1, keepdims=True)); a, b = per(a), per(b)
        tw = np.unwrap(np.arctan2((np.cross(a, b) * ax).sum(-1), (a * b).sum(-1))); tw -= 2 * np.pi * np.round(tw.mean() / (2 * np.pi)); info['twist' + q] = np.degrees([tw.min(), tw.max()])
        W['lowerarm' + q] = axis_rot(ax, tw * opt.get('twist', .5)) @ W['lowerarm' + q]
    return W, pel, info


def leg_ik(h, a, Wt, Wc, L1, L2):
    """two-bone IK: hip h, ankle a (T,3); the knee stays in the plane given by the source thigh/calf frames"""
    d = a - h; D = np.linalg.norm(d, axis=1); Dc = np.minimum(D, (L1 + L2) * .9995); dn = d / D[:, None]
    x = unit(Wt[..., 0] + Wc[..., 0]); kn = np.cross(x, dn); kn = unit(kn)                                   # knee side: +X is the flexion axis, so the knee points to dn x X
    kn = -kn * np.sign((np.cross(dn, x) * -kn).sum(-1, keepdims=True) + 1e-12)
    c = (L1 * L1 + Dc * Dc - L2 * L2) / (2 * L1 * Dc); c = np.clip(c, -1, 1); k = h + dn * (L1 * c)[:, None] + kn * (L1 * np.sqrt(1 - c * c))[:, None]; e = h + dn * Dc[:, None]
    f = lambda y, x: np.stack([(X := unit(x - y * (x * y).sum(-1, keepdims=True))), y, np.cross(X, y)], -1)
    return f(unit(k - h), x), f(unit(e - k), x), e


def finish(W, pel, tgt, loop):
    """world matrices -> local quaternions and pelvis track, closed loops, continuous signs"""
    T = len(pel); Q = {}
    for n in NAMES:
        if n == 'root': continue
        p = PARENT[n]; L = T_(W[p]) @ W[n] if p != 'root' else W[n]; q = m2q(L)
        for i in range(1, T):
            if q[i] @ q[i - 1] < 0: q[i] = -q[i]
        Q[n] = q
    pel = pel.copy()
    if loop:                                                                                               # spread the tiny mismatch over the clip, then copy the first key
        for n, q in Q.items():
            e = q[0] * np.sign(q[0] @ q[-1]) - q[-1]
            if np.abs(e).max() < .12: q = q + np.linspace(0, 1, T)[:, None] * e; Q[n] = q / np.linalg.norm(q, axis=1, keepdims=True); Q[n][-1] = q[0] * np.sign(q[0] @ q[-1])
        pel += np.linspace(0, 1, T)[:, None] * (pel[0] - pel[-1])
    return Q, pel


def fk(Q, pel, J):
    """joint positions of a character with rest joints J playing local rotations Q"""
    T = len(pel); R, P = {'root': np.tile(np.eye(3), (T, 1, 1))}, {'root': np.zeros((T, 3))}; C = people.canonical()['rest']
    for n in NAMES[1:]:
        p = PARENT[n]; R[n] = R[p] @ q2m(Q[n]); P[n] = pel if n == 'pelvis' else P[p] + mv(R[p] @ C[p].T, J[n] - J[p])
    return R, P


def build():
    S = {1: Source(UAL1), 2: Source(UAL2)}; tgt = Target(); out = {}
    for s in S.values():
        s.sel = {q: foot_verts(s, q) for q in ('_l', '_r')}; s.V_rest = {}
        r, p = s.world(s.r0[None], s.t0[None])
        for q in ('_l', '_r'): s.V_rest[q] = s.skin(r, p, s.sel[q])[..., 1].min()
    for k, (lib, name, loop) in CLIPS.items():
        W, pel, info = retarget(S[lib], tgt, name, loop, k in GROUND); Q, pel = finish(W, pel, tgt, loop); out[k] = (Q, pel, info, loop)
    return out, S, tgt


def write(path, clips, J, extra_nodes=None):
    """anims.glb: the joint hierarchy in rest pose + one glTF animation per clip"""
    g = glb.Glb(); C = people.canonical()['rest']; ids = {}
    for n in NAMES:
        p = PARENT[n]; R = C[n] if p is None else C[p].T @ C[n]; t = J[n] if p is None else C[p].T @ (J[n] - J[p])
        ids[n] = g.node(n, ids[p] if p else None, translation=np.round(t, 6).tolist(), rotation=m2q(R).round(7).tolist())
    for k, (Q, pel, info, loop) in clips.items():
        tt = np.arange(len(pel)) / FPS; g.animation(k, tt, [(ids['pelvis'], 'translation', pel)] + [(ids[n], 'rotation', Q[n]) for n in NAMES if n != 'root'])
    g.save(path)


if __name__ == '__main__':
    np.set_printoptions(precision=3, suppress=True, linewidth=180)
    clips, S, tgt = build()
    for k, (Q, pel, i, loop) in clips.items():
        gap = max(np.degrees(2 * np.arccos(min(1, abs(q[0] @ q[-1])))) for q in Q.values())
        print(k.ljust(13), 'frames', str(len(pel)).ljust(4), 'pelvis y %.3f..%.3f z %.3f..%.3f' % (pel[:, 1].min(), pel[:, 1].max(), pel[:, 2].min(), pel[:, 2].max()), 'reach %.3f %.3f' % (i['reach_l'], i['reach_r']), 'ik err %.4f' % max(i['err_l'], i['err_r']), 'clear min %.3f %.3f' % (i['clear_l'].min(), i['clear_r'].min()), 'twist', i['twist_l'].round(), i['twist_r'].round(), 'loop gap %.2f' % gap if loop else '')
    os.makedirs(mh.RAW + '/out', exist_ok=True); write(mh.RAW + '/out/anims.glb', clips, tgt.J); print('sole rest', {k: (s.V_rest) for k, s in S.items()})
