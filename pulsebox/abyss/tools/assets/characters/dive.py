"""Diving clips, made here from joint angles and hand targets (no library motion): kicking, hovering, holding the camera housing or the
scooter, and climbing out of the floor pool.

Root convention, the same as `swim` and `tread`: the root stays where the feet would stand; the pelvis hangs about 0.93 m above it, the body
lies along +Z with the head in front. Turn the whole figure about (0, 0.95, 0) to aim it. `climb_out` ends standing on the root.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
import people
from people import NAMES, PARENT, FINGERS, SIDE, unit
from gait import rot, mv, T_

LEN = {'dive_kick': 40, 'dive_hover': 120, 'dive_cam': 120, 'dive_cam_kick': 44, 'dive_scoot': 60, 'climb_out': 48}          # frames at 30 per second
LOOP = {k: k != 'climb_out' for k in LEN}
# where the hands meet the props: bars of the camera housing and of the scooter in the prop's own frame (see props.py; both point along +Z)
CAM_HOLD, CAM_LEAN = np.array([.1010, .000, -.004]), (6., 8.)                                               # leaning in toward the top, and forward (degrees)
SCOOT_HOLD, SCOOT_LEAN = np.array([.1500, .000, .000]), (10., 14.)
EYE_TO_CAM = np.array([0, -.158, .335])                                                                      # from between the eyes to the middle of the housing


def body(pitch, spin=0., side=0.):
    """lean forward (90 = lying on the belly, head toward +Z), roll about the long axis, bend to the left"""
    p, y, z = np.broadcast_arrays(pitch, spin, side); return rot('x', p) @ rot('y', y) @ rot('z', z)


def frames(y, x):
    """bone frames from the bone direction and a flexion axis hint"""
    y = unit(y); x = unit(x - y * (x * y).sum(-1, keepdims=True)); return np.stack([x, y, np.cross(x, y)], -1)


def lean_frame(s, lean):
    """grip bar of side s: +Y along the bar with the thumb up, +Z the way the knuckles point"""
    return rot('x', lean[1]) @ rot('z', s * lean[0])


class Figure:
    """world rotations (T,3,3) of all bones, filled from the pelvis outward"""
    def __init__(s, n, tgt, fist): s.n, s.t, s.C, s.J, s.fist = n + 1, tgt, tgt.C, tgt.J, fist; s.p = np.arange(n + 1) / n; s.W = {'root': np.tile(np.eye(3), (s.n, 1, 1))}; s.R = {}

    def put(s, b, R): s.R[b] = np.broadcast_to(R, (s.n, 3, 3)); s.W[b] = s.R[b] @ s.C[b]

    def trunk(s, pel, pitch, spin=None, side=None):
        """pitch, spin, side: values for pelvis, spine_01, spine_02, spine_03, neck_01, head"""
        s.pel = np.broadcast_to(pel, (s.n, 3)).copy()
        for i, b in enumerate(('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head')): s.put(b, body(pitch[i], 0. if spin is None else spin[i], 0. if side is None else side[i]))
        for q in ('_l', '_r'): s.put('clavicle' + q, s.R['spine_03'])

    def at(s, *chain):
        from anims import fk_chain
        P = fk_chain(s.W, s.pel, s.t, list(chain)); return P[chain[-1]]

    def shoulder(s, q): return s.at('pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle' + q, 'upperarm' + q)

    def eyes(s): return s.at('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head') + mv(s.R['head'], people.EYE)

    def leg(s, q, hip, knee, ankle, toes, spread=0., spin=0., splay=0., foot_spin=0.):
        """degrees: hip and knee flexion, pointing of the foot, bend of the toes (fin tip up); spread outward, spin about the leg"""
        k = SIDE('thigh' + q); a = s.pitch - hip; f = lambda d, sp, z: rot('x', np.broadcast_to(d, s.n)) @ rot('y', np.broadcast_to(sp * k * 1., s.n)) @ rot('z', np.broadcast_to(z * k * 1., s.n)); s.put('thigh' + q, f(a, spin, spread)); s.put('calf' + q, f(a + knee, spin, spread + splay)); s.put('foot' + q, f(a + knee + ankle, foot_spin, 0.)); s.put('ball' + q, f(a + knee + ankle + toes, foot_spin, 0.))

    def shrug(s, up, forward):
        for q in ('_l', '_r'): k = SIDE('hand' + q); s.put('clavicle' + q, s.R['spine_03'] @ rot('y', -k * forward) @ rot('z', k * up))

    def arm(s, q, wrist, pole, hand, twist=.58):
        """two-bone reach of the wrist to a point, elbow toward pole, hand = world frame of the hand bone"""
        from anims import axis_rot
        J = s.J; S = s.shoulder(q); L1, L2 = np.linalg.norm(J['lowerarm' + q] - J['upperarm' + q]), np.linalg.norm(J['hand' + q] - J['lowerarm' + q]); d = wrist - S; D = np.linalg.norm(d, axis=-1); s.far = max(getattr(s, 'far', 0), D.max() / (L1 + L2)); D = np.minimum(D, (L1 + L2) * .9985); n = unit(d); b = np.broadcast_to(pole, d.shape); b = unit(b - n * (b * n).sum(-1, keepdims=True)); c = (L1 ** 2 + D ** 2 - L2 ** 2) / (2 * L1 * D); E = S + n * (L1 * c)[:, None] + b * (L1 * np.sqrt(1 - c * c))[:, None]; e = S + n * D[:, None]; ax = np.cross(E - S, e - E); s.W['upperarm' + q], s.W['lowerarm' + q] = frames(E - S, ax), frames(e - E, ax); H = np.broadcast_to(hand, (s.n, 3, 3)); s.W['hand' + q] = H
        ax = s.W['lowerarm' + q][..., 1]; a, b = s.W['lowerarm' + q][..., 0], H[..., 0]; per = lambda v: unit(v - ax * (v * ax).sum(-1, keepdims=True)); a, b = per(a), per(b); tw = np.unwrap(np.arctan2((np.cross(a, b) * ax).sum(-1), (a * b).sum(-1))); tw -= 2 * np.pi * np.round(tw.mean() / (2 * np.pi)); s.W['lowerarm' + q] = axis_rot(ax, tw * twist) @ s.W['lowerarm' + q]; s.info = {**getattr(s, 'info', {}), 'twist' + q: np.degrees([tw.min(), tw.max()]), 'wrist' + q: np.degrees(np.arccos(np.clip((ax * H[..., 1]).sum(-1), -1, 1))).max()}

    def hold(s, q, point, G, pole, twist=.58):
        """put the grip marker of the palm on a bar: point and frame G of the bar (thumb end = +Y, knuckles +Z)"""
        k = SIDE('hand' + q); L = np.linalg.norm(s.J['middle_01' + q] - s.J['hand' + q]); t = np.radians(18); y = np.array([0, np.sin(t), np.cos(t)]); z = np.array([0, np.cos(t), -np.sin(t)]); M = np.stack([np.cross(y, z), y, z], 1); H = np.broadcast_to(G, (s.n, 3, 3)) @ M.T; s.arm(q, np.broadcast_to(point, (s.n, 3)) - mv(H, np.array([k * .026, L * .86, .004])), pole, H, twist)

    def fingers(s, q, curl, fist=0.):
        """curl: 0 straight .. 1 loose; fist: 0 .. 1 toward the closed hand that holds a bar. Either may be a dict per finger"""
        from anims import LOOSE, axis_rot, m2q, q2m
        for f in FINGERS:
            c, g = (v.get(f, v.get('', 0.)) if isinstance(v, dict) else v for v in (curl, fist))
            for i in (1, 2, 3): n = f'{f}_0{i}{q}'; par = PARENT[n]; a = s.C[par].T @ s.C[n] @ axis_rot(np.array([[1., 0, 0]]), np.radians([LOOSE[f][i - 1] * c]))[0]; b = s.fist[n]; qa, qb = m2q(a[None])[0], m2q(b[None])[0]; qb = qb * (np.sign(qa @ qb) or 1); L = q2m(unit(qa * (1 - g) + qb * g)); s.W[n] = s.W[par] @ L

    def result(s):
        P = {}; from anims import fk_chain
        i = dict(reach_l=0., reach_r=0., err_l=0., err_r=0., clear_l=np.zeros(1), clear_r=np.zeros(1), twist_l=np.zeros(2), twist_r=np.zeros(2)); i.update(getattr(s, 'info', {})); i['arm'] = getattr(s, 'far', 0.); return s.W, s.pel, i


wave = lambda p, at=0.: np.cos(2 * np.pi * (p - at))                                                          # 1 at phase `at`


def flutter(F, amp, knee, ankle, whip, hip0=4., k0=9., inward=4.5, spin=0., phase=0.):
    """alternating kick from the hips. The lower leg trails the thigh, the fin trails the foot"""
    for q, h in (('_l', 0.), ('_r', .5)):
        p = F.p + h + phase; hip = hip0 + amp * wave(p); kn = k0 + knee * (.5 + .5 * wave(p, .80)); th, L1, L2 = np.radians(F.pitch - hip), F.t.thigh, F.t.calf; y = -L1 * np.cos(th) - L2 * np.cos(th + np.radians(kn)); v = -np.gradient(np.r_[y[:-1], y[:-1], y[:-1]])[len(y) - 1:2 * len(y) - 1]; v = np.roll(v / np.abs(v).max(), round(.05 * (len(y) - 1)))[:len(y) - 1]; v = np.r_[v, v[0]]; F.leg(q, hip, kn, ankle + 7 * v, 3 + whip * v, spread=-inward, foot_spin=spin)


def arms_back(F, swing=1.):
    """hands beside the thighs, thumbs down toward the belly side"""
    for q, s, h in (('_l', 1, 0.), ('_r', -1, .5)):
        B = F.R['pelvis']; w = F.pel + mv(B, np.stack([np.full(F.n, s * .232), -.045 + .010 * swing * wave(F.p, h + .1), .012 + .012 * swing * wave(F.p, h)], 1)); F.arm(q, w, mv(F.R['spine_03'], np.array([s * .55, 0, -.85])), B @ frames(np.array([s * .02, -1., .10]), np.array([-1., 0, -.18 * s]))); F.fingers(q, .75)


def hover_legs(F, scull=1.):
    """thighs in line with the body, shins up, blades flat; the ankles scull against each other"""
    for q, h in (('_l', 0.), ('_r', .37)): p = F.p + h; F.leg(q, 9 + 3 * scull * wave(p, .1), 86 + 7 * scull * wave(p), 20 + 6 * scull * wave(p, .2), 6 * scull * wave(2 * p, .1), spread=5 + 1.5 * scull * wave(p, .3), splay=3 + 3 * scull * wave(p, .4), foot_spin=9 + 9 * scull * wave(p, .25))


def with_camera(F, lens=0.):
    """both hands on the housing in front of the chin, first finger of the right hand on the release"""
    R = rot('x', lens); c = F.eyes() + mv(R, EYE_TO_CAM)
    for q, s in (('_l', 1), ('_r', -1)): F.hold(q, c + mv(R, CAM_HOLD * [s, 1, 1]), R @ lean_frame(s, CAM_LEAN), np.array([s * .80, -.62, -.12])); F.fingers(q, .6, {'': .86, 'index': .55 if s < 0 else .84, 'thumb': .9})
    return c


def build(tgt, fist, idle):
    """idle: (world rotations {bone: (3,3)}, pelvis) of the first frame of the standing clip, where climb_out ends"""
    out = {}; std = lambda p, *a: [np.broadcast_to(x, p.shape) for x in a]

    def trunk(F, y, z, pitch, roll=0., lag=.0, breathe=0.):
        p = F.p; F.pitch = pitch[0] + 0. * p; spin = [roll * wave(p, .08) * k for k in (1., .5, -.1, -.6, -.4, -.15)]; F.trunk(np.stack([0 * p, y, z], 1), [a + breathe * wave(p, .1) * k for a, k in zip(pitch, (0, .3, .7, 1., .4, .0))], spin)
    for k in ('dive_kick', 'dive_hover', 'dive_cam', 'dive_cam_kick', 'dive_scoot'):
        F = Figure(LEN[k], tgt, fist); p = F.p; two = wave(p, .12) + wave(p, .62)
        if k == 'dive_kick': trunk(F, .930 + .007 * wave(2 * p, .1), -.080 + 0 * p, (86, 85, 81, 76, 53, 22), 4.); F.shrug(-4, -4); flutter(F, 13, 25, 62, 19); arms_back(F)
        if k == 'dive_hover':
            trunk(F, .930 + .012 * wave(p), -.060 + .008 * wave(p, .3), (76, 75, 72, 67, 44, 12), 1.5, breathe=1.2); F.shrug(2, 8); hover_legs(F); c = (F.shoulder('_l') + F.shoulder('_r')) / 2
            for q, s, h in (('_l', 1, 0.), ('_r', -1, .45)): w = c + np.stack([s * (.092 + .016 * wave(p, h)), -.190 + .010 * wave(p, h + .2), .335 + .012 * wave(p, h + .4)], 1); F.arm(q, w, np.array([s * .72, -.70, -.10]), frames(np.array([-s * .34, .05, .94]), np.array([-.62, -s * .78, 0]))); F.fingers(q, .95)
        if k == 'dive_cam': trunk(F, .930 + .010 * wave(p), -.060 + .006 * wave(p, .3), (75, 74, 70, 64, 42, 10), 1.2, breathe=.8); F.shrug(3, 9); hover_legs(F, .8); with_camera(F)
        if k == 'dive_cam_kick': trunk(F, .930 + .005 * wave(2 * p, .1), -.070 + 0 * p, (83, 81, 76, 68, 43, 10), 2.2); F.shrug(3, 9); flutter(F, 9, 19, 62, 15, hip0=5); with_camera(F)
        if k == 'dive_scoot':
            trunk(F, .930 + .006 * wave(p, .1), -.080 + 0 * p, (87, 86, 82, 77, 52, 20), 1.8); F.shrug(9, 11); flutter(F, 4., 9, 64, 8, hip0=1.5, k0=9); c = (F.shoulder('_l') + F.shoulder('_r')) / 2 + np.stack([0 * p, -.105 + .004 * wave(p, .2), .470 + 0 * p], 1)
            for q, s in (('_l', 1), ('_r', -1)): F.hold(q, c + SCOOT_HOLD * [s, 1, 1], lean_frame(s, SCOOT_LEAN), np.array([s * .75, -.65, 0])); F.fingers(q, .6, .9)
            F.info['prop'] = c[0]
        if k.startswith('dive_cam'): e = F.eyes(); F.info['prop'] = (e + EYE_TO_CAM)[0]; F.info['eyes'] = e[0]
        out[k] = F.result()
    out['climb_out'] = climb(tgt, fist, idle); return out


def climb(tgt, fist, idle):
    """1.6 s: hangs in the pool with the hands on the rim, steps up the ladder, over the rim and stands"""
    n = LEN['climb_out']; F = Figure(n, tgt, fist); t = np.arange(n + 1) / 30.; key = lambda T, V: PchipInterpolator(np.array(T, float), np.array(V, float))(np.clip(t, T[0], T[-1])); W1, P1 = idle; J, C = tgt.J, tgt.C
    # pelvis: low and behind the rim -> pulled up -> over the feet; the body leans over the hands on the way
    pel = key([0, .30, .62, .95, 1.28, 1.6], [[0, -.400, -.520], [.014, -.270, -.515], [.020, .085, -.470], [-.018, .455, -.300], [.014, .865, -.060], P1]); pit = key([0, .30, .62, .95, 1.28, 1.6], [[6, 8, 10, 10, 0, -6], [18, 24, 28, 28, 10, -4], [27, 33, 38, 40, 20, 4], [33, 39, 43, 44, 25, 12], [10, 13, 15, 15, 9, 6], [0, 0, 0, 0, 0, 0]]); m = np.clip((t - 1.10) / (1.6 - 1.10), 0, 1); m = m * m * (3 - 2 * m)
    F.pitch = pit[:, 0]; F.trunk(pel, [pit[:, i] for i in range(6)], [3 * np.sin(t * 5) * (1 - m) * k for k in (1, .5, 0, -.3, -.2, 0)]); from anims import leg_ik, m2q, q2m
    def mixin(R, b, w): a, c = m2q(R), m2q(np.asarray(W1[b])[None])[0]; c = c * np.where((a * c).sum(-1, keepdims=True) < 0, -1, 1); return q2m(unit(a * (1 - w)[:, None] + c * w[:, None]))
    for b in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r'): F.W[b] = mixin(F.W[b], b, m); F.R[b] = F.W[b] @ C[b].T
    # feet on the rungs at z = -0.36: left, right, then the left on the floor. (time, ankle x, y, z, foot pitch)
    end = {q: P1 + 0 for q in ('_l', '_r')}; from anims import fk_chain
    for q in end: end[q] = fk_chain({b: np.asarray(W1[b])[None] for b in NAMES}, np.asarray(P1)[None], tgt, ['pelvis', 'thigh' + q, 'calf' + q, 'foot' + q])['foot' + q][0]
    step = {'_l': [(0, .130, -1.120, -.500, 40), (.14, .130, -.920, -.560, 46), (.30, .125, -.690, -.440, 6), (.60, .125, -.690, -.440, 16), (.70, .125, -.600, -.490, 48), (.84, .130, .030, -.390, 40), (.97, *end['_l'], 0), (1.6, *end['_l'], 0)],
            '_r': [(0, -.130, -1.060, -.440, 12), (.34, -.130, -1.050, -.445, 30), (.47, -.130, -.640, -.580, 48), (.62, -.125, -.330, -.440, 6), (.93, -.125, -.330, -.440, 20), (1.05, -.125, -.180, -.480, 50), (1.20, -.130, .190, -.300, 34), (1.36, *end['_r'], 0), (1.6, *end['_r'], 0)]}
    for q, ks in step.items():
        ks = np.array(ks, float); a = key(ks[:, 0], ks[:, 1:4]); f = key(ks[:, 0], ks[:, 4]); hj = F.pel + mv(F.R['pelvis'], J['thigh' + q] - J['pelvis']); s = SIDE('foot' + q); X = np.tile(unit(np.array([1., 0, -.16 * s])), (n + 1, 1)); Fr = np.stack([X, X, X], -1); F.W['thigh' + q], F.W['calf' + q], e = leg_ik(hj, a, Fr, Fr, tgt.thigh, tgt.calf); F.info = {**getattr(F, 'info', {}), 'err' + q: np.abs(e - a).max()}; R = rot('x', f); T1 = np.asarray(W1['foot' + q]) @ C['foot' + q].T; wb = np.clip((t - .9) / .5, 0, 1); T1q = m2q(T1[None])[0]
        rr = m2q(R); T1q = T1q * np.where((rr * T1q).sum(-1, keepdims=True) < 0, -1, 1); F.put('foot' + q, q2m(unit(rr * (1 - wb)[:, None] + T1q * wb[:, None]))); F.put('ball' + q, F.R['foot' + q] @ rot('x', -.35 * f * (wb > 0)))
        for b in ('thigh', 'calf'): F.W[b + q] = mixin(F.W[b + q], b + q, np.clip((t - 1.5) / .1, 0, 1))
    # hands: flat on the floor beyond the rim, pushing; then they swing back to the sides
    for q, s in (('_l', 1), ('_r', -1)):
        rest = fk_chain({b: np.asarray(W1[b])[None] for b in NAMES}, np.asarray(P1)[None], tgt, ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle' + q, 'upperarm' + q, 'lowerarm' + q, 'hand' + q])['hand' + q][0]; w = key([0, .92, 1.14, 1.36, 1.6], [[s * .265, .080, -.020], [s * .265, .084, -.010], [s * .310, .420, -.020], [s * .300, .760, .020], rest]); flat = frames(np.array([[-s * .10, -.10, 1.]]), np.array([[0., -s * 1., 0]]))[0]; k = np.clip((t - .86) / .5, 0, 1); k = k * k * (3 - 2 * k); H = mixin(np.tile(flat, (n + 1, 1, 1)), 'hand' + q, k); F.arm(q, w, np.array([s * .55, .15, -.85]), H)
        for b in ('upperarm', 'lowerarm'): F.W[b + q] = mixin(F.W[b + q], b + q, np.clip((t - 1.42) / .18, 0, 1))
        F.fingers(q, .15)
        for f in FINGERS:
            for i in (1, 2, 3): b = f'{f}_0{i}{q}'; L = T_(F.W[PARENT[b]]) @ F.W[b]; L1 = np.asarray(W1[PARENT[b]]).T @ np.asarray(W1[b]); a, c = m2q(L), m2q(L1[None])[0]; c = c * np.where((a * c).sum(-1, keepdims=True) < 0, -1, 1); F.fing = getattr(F, 'fing', {}); F.fing[b] = q2m(unit(a * (1 - k)[:, None] + c * k[:, None]))
        for f in FINGERS:
            for i in (1, 2, 3): b = f'{f}_0{i}{q}'; F.W[b] = F.W[PARENT[b]] @ F.fing[b]
    return F.result()
