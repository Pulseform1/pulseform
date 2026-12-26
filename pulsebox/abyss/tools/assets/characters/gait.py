"""Walking and running cycles whose planted feet move at one exact, known ground speed, so nothing slides in the game.

run()     jog and sprint, built here from the joint angles of human running (thigh, knee and foot over one stride), a pelvis that
          sinks at mid-stance and rises in flight, and a counter-rotating chest. Only the arm swing comes from the CC0 library clip,
          taken relative to its chest, made left-right symmetric and scaled.
relock()  a library walk, re-timed, with its stride length matched to the wanted speed and the planted feet held to the ground.

One stride = 0..1, starting when the left foot lands; every leg is solved on a fine grid in its own phase (0 = it lands).
"""
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d
import people
from people import NAMES, PARENT, FINGERS, SIDE, unit

FINE = 8                                                                                                   # grid steps per frame
MIR = np.diag([-1., 1, 1])
# percent of the stride: degrees. thigh: forward of vertical; knee: flexion; foot: heel up / toes down; toes: bend of the toe joint
RUNS = {
    'jog': dict(v=3.3, frames=22, duty=.33, hip=.878, bob=.031, lean=(5, 9), yaw=(6, 8), roll=3.0, out=4, step=.050, arms=.80, elbow=4, arm=(20, 24, 16),
                thigh={0: 27, 8: 19, 17: 5, 25: -9, 33: -22, 39: -25, 46: -17, 54: 3, 63: 24, 72: 38, 80: 42, 88: 38, 95: 32}, knee={0: 18, 7: 34, 15: 44, 24: 36, 33: 21, 39: 30, 47: 62, 55: 90, 62: 103, 69: 100, 77: 80, 85: 50, 93: 24},
                foot={0: -7, 5: 0, 10: 0, 18: 1, 24: 12, 29: 31, 33: 50, 39: 72, 47: 86, 56: 78, 66: 46, 76: 16, 86: -3, 94: -9}, toes={0: 10, 6: 0, 20: 0, 25: 9, 29: 24, 33: 32, 40: 14, 52: 4, 80: 6, 92: 11}),
    'sprint': dict(v=5.6, frames=18, duty=.25, hip=.884, bob=.027, lean=(8, 17), yaw=(8, 12), roll=3.5, out=3, step=.040, arms=.95, elbow=0, arm=(17, 22, 13),
                   thigh={0: 32, 7: 21, 13: 5, 19: -11, 25: -26, 31: -31, 38: -24, 47: 4, 57: 34, 66: 54, 74: 61, 83: 54, 92: 42}, knee={0: 22, 6: 36, 12: 44, 18: 35, 25: 17, 31: 26, 39: 62, 48: 98, 56: 113, 64: 106, 73: 82, 82: 52, 92: 27},
                   foot={0: 0, 5: 0, 10: 4, 16: 18, 21: 40, 25: 60, 31: 80, 40: 98, 49: 100, 58: 80, 68: 42, 78: 10, 88: -5, 95: -4}, toes={0: 8, 6: 0, 12: 4, 17: 14, 21: 28, 25: 36, 33: 16, 46: 4, 80: 6, 92: 10}),
}
# library walks: ground speed, new length in frames, stance share, bob = share of the vertical pelvis movement that is kept, heel = degrees the
# heel lifts more before push-off (a longer step without sinking hips)
WALKS = {'walk': dict(v=1.45, frames=32, duty=.57, bob=.9, heel=24), 'carry_walk': dict(v=1.45, frames=32, duty=.58, bob=.45, heel=26), 'crouch_walk': dict(v=.75, frames=56, duty=.62, bob=1., heel=0),
         'push': dict(v=.36, frames=72, duty=.70, bob=1., heel=0)}


def curve(k):
    """smooth periodic curve through {percent: value}"""
    x = np.array(sorted(k)) / 100.; y = np.array([k[i] for i in sorted(k)], float); c = CubicSpline(np.r_[x, x[0] + 1], np.r_[y, y[0]], bc_type='periodic'); return lambda p: c(np.mod(np.asarray(p) - x[0], 1) + x[0])


def rot(axis, deg):
    a = np.radians(np.asarray(deg, float)); c, s, o, i = np.cos(a), np.sin(a), np.zeros_like(a), np.ones_like(a)
    m = {'x': [[i, o, o], [o, c, -s], [o, s, c]], 'y': [[c, o, s], [o, i, o], [-s, o, c]], 'z': [[c, -s, o], [s, c, o], [o, o, i]]}[axis]; return np.stack([np.stack(r, -1) for r in m], -2)


def turn(yaw, pitch, roll=0.):
    """yaw to the left, pitch forward, roll: left side up"""
    yaw, pitch, roll = np.broadcast_arrays(yaw, pitch, roll); return rot('y', yaw) @ rot('x', pitch) @ rot('z', roll)


mv = lambda M, v: np.einsum('...ij,...j->...i', M, v)
T_ = lambda M: np.swapaxes(M, -1, -2)


def lerpq(q, p):
    """closed quaternion track q (T+1 keys over one stride) at phases p"""
    q = q.copy(); n = len(q) - 1
    for i in range(1, n + 1): q[i] *= np.sign(q[i] @ q[i - 1]) or 1.
    f = np.mod(p, 1) * n; i = np.minimum(f.astype(int), n - 1); t = (f - i)[:, None]; return unit(q[i] * (1 - t) + q[i + 1] * t)


def lerpv(v, p):
    n = len(v) - 1; f = np.mod(p, 1) * n; i = np.minimum(f.astype(int), n - 1); t = (f - i)[:, None]; return v[i] * (1 - t) + v[i + 1] * t


def scaled(q, s):
    """swing of a closed quaternion track around its mean, scaled by s"""
    q = q * np.sign(q @ q[0])[:, None]; m = unit(q.mean(0)); d = q @ m; w = np.where(d < 0, -1, 1)[:, None]; return unit(m * (1 - s) + q * w * s)


class Leg:
    """ankle path of one leg on the fine grid of its own phase"""
    def __init__(s, q, tgt, g, hip, ankle, Rf, Rb, v, period, duty, lift=.010):
        J = tgt.J; sole, wb = tgt.sole[q]; lf, lb, bo = sole - J['foot' + q], sole - J['ball' + q], J['ball' + q] - J['foot' + q]
        low = (np.einsum('tij,vj->tvi', Rf, lf)[..., 1] * (1 - wb) + (mv(Rf, bo)[:, None, 1] + np.einsum('tij,vj->tvi', Rb, lb)[..., 1]) * wb).min(1); ground = -low
        st = g <= duty + 1e-9; n = st.sum(); z = ankle[:, 2] + mv(Rf, bo)[:, 2]; zc = (z + v * period * g)[st].mean(); lock = np.stack([zc - v * period * g - mv(Rf, bo)[:, 2], ground], 1); e = lock - ankle[:, [2, 1]]; h = g[1] - g[0]; sw = np.where(~st)[0]; u = (g[sw] - g[n - 1]) / (1 - g[n - 1]); L = 1 - g[n - 1]
        a, b, da, db = e[n - 1], e[0], (e[n - 1] - e[n - 2]) / h * L, (e[1] - e[0]) / h * L; k = lambda m: np.clip(m, -.16, .16); da, db = k(da), k(db) * [1, 0]; u = u[:, None]              # (z, y); the drop onto the ground may stop at once
        off = a * (2 * u ** 3 - 3 * u ** 2 + 1) + da * (u ** 3 - 2 * u ** 2 + u) + b * (3 * u ** 2 - 2 * u ** 3) + db * (u ** 3 - u ** 2)
        A = ankle.copy(); A[st, 2], A[st, 1] = lock[st, 0], lock[st, 1]; A[sw, 2] += off[:, 0]; y = A[sw, 1] + off[:, 1]; need = ground[sw] + lift * np.sin(np.pi * u[:, 0]) ** .5; d = y - need; soft = .02 * np.sin(np.pi * u[:, 0]) + 1e-6; A[sw, 1] = need + np.where(d > soft, d, soft * np.exp(np.minimum(d, soft) / soft - 1)); s.A, s.ground, s.st, s.off = A, ground, st, np.abs(np.concatenate([e[st], off])).max(0)


def reach(hip, legs, L, limit=.994):
    """how far the pelvis has to sink so that no leg is overstretched (per grid step)"""
    need = np.zeros(len(hip[0]))
    for h, a in zip(hip, legs): d = a - h; r = (limit * L) ** 2 - d[:, 0] ** 2 - d[:, 2] ** 2; need = np.maximum(need, h[:, 1] - (a[:, 1] + np.sqrt(np.maximum(r, 1e-4))))
    if need.max() <= 1e-4: return np.zeros_like(need)
    k = len(need) / 14; m = need
    for _ in range(4): m = np.maximum(gaussian_filter1d(m, k, mode='wrap'), need)
    return gaussian_filter1d(m, k * .5, mode='wrap')


def assemble(W, tgt, pelvis_R, hipc, legs, knee_x):
    """solve both legs on the frames; hipc = centre between the hip joints"""
    from anims import leg_ik
    J = tgt.J; c0 = (J['thigh_l'] + J['thigh_r']) / 2; W['pelvis'] = pelvis_R; pel = hipc - mv(pelvis_R, c0 - J['pelvis']); err = 0
    for q, (A, Rf, Rb) in legs.items():
        h = pel + mv(pelvis_R, J['thigh' + q] - J['pelvis']); X = knee_x[q]; F = np.stack([X, X, X], -1); W['thigh' + q], W['calf' + q], end = leg_ik(h, A, F, F, tgt.thigh, tgt.calf); err = max(err, np.abs(end - A).max()); W['foot' + q], W['ball' + q] = Rf @ tgt.C['foot' + q], Rb @ tgt.C['ball' + q]
    return pel, err


def arms(src, shift, p, amount, elbow):
    """arm and finger rotations of a retargeted clip relative to its chest: symmetric, scaled, at phases p. Returns {bone: local rotation}"""
    from anims import m2q, q2m
    C = people.canonical()['rest']; out = {}; names = [n for n in NAMES if n.endswith('_l') and n.startswith(('clavicle', 'upperarm', 'lowerarm', 'hand') + FINGERS)]; loc = lambda n: T_(src[PARENT[n]]) @ src[n] @ (C[PARENT[n]].T @ C[n]).T            # rotation away from the rest pose, in the parent's axes
    for n in names:
        o = n[:-2] + '_r'; a, b = lerpq(m2q(loc(n)), p + shift), lerpq(m2q(mirrored(loc(o), n, C)), p + shift + .5); b *= np.sign((a * b).sum(1, keepdims=True)); m = unit(a + b); k = amount if n.startswith(('clavicle', 'upperarm', 'lowerarm')) else .5; q = scaled(m, k); f = n[:-5] in FINGERS; q = unit(q * np.sign(q[:, 3:]) * .66 + np.array([0, 0, 0, .34])) if f else q; R = q2m(q)          # fists half open
        if n.startswith('lowerarm') and elbow: R = R @ rot('x', np.full(len(p), float(elbow)))
        out[n] = R @ (C[PARENT[n]].T @ C[n]); half = np.roll(np.arange(len(p)), len(p) // 2); out[o] = mirrored(R[half], n, C, back=True) @ (C[PARENT[o]].T @ C[o])
    return out


def mirrored(R, n, C, back=False):
    """a rotation given in the axes of the parent bone, carried over to the other side of the body"""
    a, b = PARENT[n], PARENT[n[:-2] + '_r']; M = C[a].T @ MIR @ C[b]; return M @ R @ M.T if not back else M.T @ R @ M


def run(name, src, shift, tgt):
    """src: world rotations of the library run {bone: (T,3,3)}, shift: phase at which its left foot lands"""
    o = RUNS[name]; n = o['frames']; G = n * FINE; g = np.arange(G) / G; period = n / 30; J = tgt.J; c0 = (J['thigh_l'] + J['thigh_r']) / 2; d = o['duty']; cos = lambda p: np.cos(2 * np.pi * p)
    pr = turn(-o['yaw'][0] * cos(g), o['lean'][0] + 1.2 * cos(2 * (g - .02)), o['roll'] * cos(g - d / 2)); hc = np.stack([.011 * cos(g - d / 2), o['hip'] + o['bob'] * cos(2 * (g - (d + .5) / 2)), .006 * cos(2 * (g - .12))], 1); th, kn, ft, to = (curve(o[k]) for k in ('thigh', 'knee', 'foot', 'toes')); legs, hips, knee = {}, {}, {}
    for it in range(4):
        for q, s, half in (('_l', 1, 0), ('_r', -1, G // 2)):
            a, b, f, t = np.radians(th(g)), np.radians(kn(g)), ft(g), to(g); r = np.roll(np.arange(G), -half); R, H = pr[r], hc[r]; h = H + mv(R, J['thigh' + q] - c0); sw = np.sin(np.pi * np.clip((g - d) / (1 - d), 0, 1)) ** 2                          # this leg's own phase
            x = s * (o['step'] + .030 * sw); A = np.stack([np.broadcast_to(x, g.shape), h[:, 1] - tgt.thigh * np.cos(a) - tgt.calf * np.cos(a - b), h[:, 2] + tgt.thigh * np.sin(a) + tgt.calf * np.sin(a - b)], 1); Rf, Rb = turn(s * o['out'], f), turn(s * o['out'], f - t)
            L = Leg(q, tgt, g, h, A, Rf, Rb, o['v'], period, d); legs[q], hips[q] = L, h
        drop = reach([hips['_l'], np.roll(hips['_r'], G // 2, 0)], [legs['_l'].A, np.roll(legs['_r'].A, G // 2, 0)], tgt.thigh + tgt.calf)
        if it < 3: hc[:, 1] -= drop
    k = np.arange(n + 1) * FINE % G; p = np.arange(n + 1) / n; W = {'root': np.tile(np.eye(3), (n + 1, 1, 1))}; F = {}
    for q, s, half in (('_l', 1, 0), ('_r', -1, G // 2)):
        i = (k + half) % G; f, t = ft(g[i]), to(g[i]); F[q] = (legs[q].A[i], turn(s * o['out'], f), turn(s * o['out'], f - t)); knee[q] = np.tile(rot('y', s * o['out'] * 1.2) @ [1., 0, 0], (n + 1, 1))
    pel, err = assemble(W, tgt, pr[k], hc[k], F, knee); cy = -o['yaw'][0] * cos(p), o['yaw'][1] * cos(p); cp = o['lean'][0] + 1.2 * cos(2 * (p - .02)), o['lean'][1] + 1.5 * cos(2 * (p - .10)); cr = o['roll'] * cos(p - d / 2), -1.2 * cos(p - d / 2)
    for b, w in (('spine_01', .30), ('spine_02', .65), ('spine_03', 1.)): W[b] = turn(*(x * (1 - w) + y * w for x, y in (cy, cp, cr)))
    W['neck_01'] = turn(cy[1] * .45, cp[1] * .55 + 1, 0); W['head'] = turn(cy[1] * .10, np.full(n + 1, 3.) + .8 * cos(2 * (p - .1)), 0); C = tgt.C
    for b in ('spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'): W[b] = W[b] @ C[b]
    A = arms(src, shift, p[:-1], o['arms'], o['elbow'])
    for b in NAMES:
        if b in A:
            a = np.concatenate([A[b], A[b][:1]]); W[b] = W[PARENT[b]] @ a; z = SIDE(b)
            if b.startswith('upperarm'): i, u, tk = o['arm']; W[b] = rot('z', np.full(n + 1, -z * float(tk))) @ rot('x', np.full(n + 1, float(i))) @ W[b] @ rot('y', np.full(n + 1, z * float(u)))   # elbows back, hands inward, elbows in
    info = {}
    for q, half in (('_l', 0), ('_r', G // 2)): i = (k + half) % G; info['clear' + q] = legs[q].A[i, 1] - legs[q].ground[i]; info['planted' + q] = legs[q].st[i]; info['reach' + q] = np.linalg.norm(F[q][0] - (pel + mv(pr[k], J['thigh' + q] - J['pelvis'])), axis=1).max() / (tgt.thigh + tgt.calf); info['err' + q] = err; info['twist' + q] = np.zeros(2); info['moved' + q] = legs[q].off
    info['speed'] = o['v']; info['sink'] = drop.max(); return W, pel, info


def relock(name, W0, pel0, info0, tgt, shiftz=0.):
    """W0, pel0: retargeted library walk (T+1 keys, closed)"""
    from anims import m2q, q2m
    o = WALKS[name]; n = o['frames']; G = n * FINE; g = np.arange(G) / G; T = len(pel0) - 1; period = n / 30; J = tgt.J; c0 = (J['thigh_l'] + J['thigh_r']) / 2; Q0 = {b: m2q(W0[b]) for b in NAMES if b != 'root'}; at = lambda b, p: q2m(lerpq(Q0[b], p)); hc0 = pel0 + mv(W0['pelvis'], c0 - J['pelvis']) - [0, 0, shiftz]
    ball = {q: info0['ankle' + q] + mv(W0['foot' + q] @ tgt.C['foot' + q].T, J['ball' + q] - J['foot' + q]) for q in ('_l', '_r')}; land, sp = {}, {}
    for q in ball:                                                                                         # the foot lands where its longest time on the ground starts
        z = ball[q][:, 2]; c = info0['clear' + q][:-1] < .006; sp[q] = np.median(-(np.roll(z[:-1], -1) - z[:-1])[c]) * T; r = [k for k in range(T) if c[k] and not c[k - 1]]; land[q] = r[int(np.argmax([next((j for j in range(T) if not c[(k + j) % T]), T) for k in r]))] / T
    if abs((land['_r'] - land['_l']) % 1 - .5) < .06: a = land['_l'] + (((land['_r'] - land['_l']) % 1) - .5) / 2; land = {'_l': a, '_r': a + .5}
    land = {q: round(x * G) / G for q, x in land.items()}; k_ = o['v'] * period / np.mean(list(sp.values())); m = hc0.mean(0); P = lambda p: m + (lerpv(hc0, p) - m) * [1, o['bob'], 1]; hc, legs, hips = P(g), {}, {}; d = o['duty']; extra = lambda x: o['heel'] * np.where(x < d, np.clip((x - d + .24) / .24, 0, 1) ** 2, np.clip((d + .20 - x) / .20, 0, 1) ** 2 * (1 + 2 * np.clip((x - d) / .20, 0, 1)))
    for it in range(4):
        for q in ('_l', '_r'):
            p = g + land[q]; i = np.mod(np.round(p * G).astype(int), G); R, H = at('pelvis', p), hc[i]; h = H + mv(R, J['thigh' + q] - c0); a0 = lerpv(info0['ankle' + q], p); h0 = lerpv(hc0, p); A = a0 + (H - h0) * [1, 0, 1]; A[:, 2] = H[:, 2] + (a0[:, 2] - h0[:, 2]) * k_
            legs[q] = Leg(q, tgt, g, h, A, rot('x', extra(g)) @ at('foot' + q, p) @ tgt.C['foot' + q].T, at('ball' + q, p) @ tgt.C['ball' + q].T, o['v'], period, o['duty'], lift=.016); hips[q] = (h, i)
        un = lambda a, i: a[np.argsort(i, kind='stable')]; drop = reach([un(*hips[q]) for q in hips], [un(legs[q].A, hips[q][1]) for q in hips], tgt.thigh + tgt.calf)
        if it < 3: hc[:, 1] -= drop
    p = np.arange(n + 1) / n; W = {b: at(b, p) for b in NAMES if b != 'root'}; W['root'] = np.tile(np.eye(3), (n + 1, 1, 1)); F, X, info = {}, {}, {}; kk = np.arange(n + 1) * FINE % G
    for q in ('_l', '_r'): i = np.mod(np.round((p - land[q]) * G).astype(int), G); W['foot' + q] = rot('x', extra(g[i])) @ W['foot' + q]; F[q] = (legs[q].A[i], W['foot' + q] @ tgt.C['foot' + q].T, W['ball' + q] @ tgt.C['ball' + q].T); X[q] = unit(W['thigh' + q][..., 0] + W['calf' + q][..., 0]); info['clear' + q] = legs[q].A[i, 1] - legs[q].ground[i]; info['planted' + q] = legs[q].st[i]; info['moved' + q] = legs[q].off; info['twist' + q] = info0['twist' + q]
    pel, err = assemble(W, tgt, W['pelvis'], hc[kk], F, X)
    for q in ('_l', '_r'): info['reach' + q] = np.linalg.norm(F[q][0] - (pel + mv(W['pelvis'], J['thigh' + q] - J['pelvis'])), axis=1).max() / (tgt.thigh + tgt.calf); info['err' + q] = err
    info.update(speed=o['v'], sink=drop.max(), stride=k_, land=land); return W, pel + [0, 0, shiftz], info
