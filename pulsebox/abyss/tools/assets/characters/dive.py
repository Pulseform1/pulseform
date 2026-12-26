"""Diving clips, made here from joint angles and hand targets (no library motion): kicking, hovering, holding the camera housing or the
scooter, and climbing out of the floor pool.

Root convention, the same as `swim` and `tread`: the root stays where the feet would stand; the pelvis hangs about 0.93 m above it, the body
lies along +Z with the head in front. Turn the whole figure about (0, 0.95, 0) to aim it. `climb_out` does not move its root: put it at (0, 0, -1.78)
in the boat, facing the stern; the clip starts in the pool on the ladder and ends standing on the root.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator
import people
from people import NAMES, PARENT, FINGERS, SIDE, unit
from gait import rot, mv, T_

LEN = {'dive_kick': 40, 'dive_hover': 120, 'dive_cam': 120, 'dive_cam_kick': 44, 'dive_scoot': 60, 'climb_out': 57}          # frames at 30 per second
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


# the boat's pool seen from the root of climb_out (metres up, forward): a rail on each side at x = 0.24, steps 0.29 apart, a rim to step over
RAIL = np.array([(-2., -.680), (.10, -.680), (.62, -.650), (.76, -.590), (.84, -.530), (.875, -.450), (.88, -.400), (.85, -.340), (.78, -.300), (.0, -.300)]); RAIL_X = .240
STEP_Y, ANKLE_Z, SOLE = -.148, -.775, people.ANKLE + .002                                                    # top of the highest step; the ball of the foot stands on it


def on_rail(s):
    """point (up, forward) and lean (degrees) of the rail, s = length along it from floor height"""
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(RAIL, axis=0), axis=1))]; L = L - np.interp(0., RAIL[:3, 0], L[:3]); p = np.stack([np.interp(s, L, RAIL[:, i]) for i in (0, 1)], -1); d = np.stack([np.interp(s + .05, L, RAIL[:, i]) - np.interp(s - .05, L, RAIL[:, i]) for i in (0, 1)], -1); return p, np.degrees(np.arctan2(d[..., 1], d[..., 0]))


def climb(tgt, fist, idle):
    """1.9 s: from the ladder in the pool, chest at the water line, over the rim to standing"""
    from anims import fk_chain, leg_ik, m2q, q2m
    n = LEN['climb_out']; F = Figure(n, tgt, fist); t = np.arange(n + 1) / 30.; W1, P1 = idle; J, C = tgt.J, tgt.C; one = {b: np.asarray(W1[b])[None] for b in NAMES}; ease = lambda a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((t - a) / (b - a), 0, 1)); key = lambda T, V: PchipInterpolator(np.array(T, float), np.array(V, float))(np.clip(t, T[0], T[-1])); end = lambda *c: fk_chain(one, np.asarray(P1)[None], tgt, list(c))[c[-1]][0]; arm_chain = lambda q: ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle' + q, 'upperarm' + q, 'lowerarm' + q, 'hand' + q]

    def mixin(R, b, w): a, c = m2q(R), m2q(one[b])[0]; c = c * np.where((a * c).sum(-1, keepdims=True) < 0, -1, 1); return q2m(unit(a * (1 - w)[:, None] + c * w[:, None]))
    # pelvis: each push of a leg lifts it by one step and swings it over that foot
    pel = key([0, .30, .64, .98, 1.30, 1.62, 1.9], [[0, -.620, -1.060], [-.012, -.455, -1.055], [-.022, -.135, -1.045], [.022, .165, -1.000], [-.020, .455, -.660], [.016, .870, -.200], P1]); pit = key([0, .30, .64, .98, 1.30, 1.62, 1.9], [[4, 5, 6, 4, -2, -8], [8, 11, 13, 11, 0, -10], [9, 12, 15, 13, 0, -8], [15, 19, 23, 21, 6, -2], [22, 26, 29, 28, 16, 8], [8, 11, 13, 13, 9, 6], [0, 0, 0, 0, 0, 0]]); m = ease(1.42, 1.9); F.pitch = pit[:, 0]; sway = 5 * np.sin(2 * np.pi * (t - .13) / .68) * (1 - ease(1.2, 1.5)); F.trunk(pel, [pit[:, i] for i in range(6)], [sway * k for k in (1, .4, -.2, -.6, -.3, 0)]); F.shrug(6 * (1 - m), 6 * (1 - m))
    for b in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r'): F.W[b] = mixin(F.W[b], b, m); F.R[b] = F.W[b] @ C[b].T
    # feet: left, right, left, right on the steps, then both over the rim. (time, ankle x, y, z, foot pitch)
    y = lambda k: STEP_Y - .29 * k + SOLE; Z = ANKLE_Z; e = {q: end('pelvis', 'thigh' + q, 'calf' + q, 'foot' + q) for q in ('_l', '_r')}; X = .105
    step = {'_l': [(0, X, y(4), Z, 6), (.36, X, y(4), Z, 24), (.47, X, y(3) - .04, Z - .15, 44), (.60, X, y(2) + .05, Z - .04, 14), (.65, X, y(2), Z, 2), (1.00, X, y(2), Z, 24), (1.10, X, y(1) + .10, Z - .10, 46), (1.20, X + .02, .310, -.620, 40), (1.31, X + .02, SOLE, -.345, 0), (1.62, X + .02, SOLE, -.345, 16), (1.72, X + .02, SOLE + .070, -.230, 30), (1.84, *e['_l'], 0), (1.9, *e['_l'], 0)],
            '_r': [(0, -X, y(4) - .16, Z - .12, 40), (.12, -X, y(4) + .06, Z - .13, 42), (.26, -X, y(3) + .05, Z - .04, 14), (.31, -X, y(3), Z, 2), (.68, -X, y(3), Z, 24), (.78, -X, y(2) + .02, Z - .14, 44), (.92, -X, y(1) + .05, Z - .04, 14), (.98, -X, y(1), Z, 2), (1.32, -X, y(1), Z, 26), (1.42, -X, y(0) + .16, Z + .02, 50), (1.50, -X, .345, -.500, 44), (1.63, *e['_r'], 0), (1.9, *e['_r'], 0)]}
    for q, ks in step.items():
        ks = np.array(ks, float); a = key(ks[:, 0], ks[:, 1:4]); f = key(ks[:, 0], ks[:, 4]); hj = F.pel + mv(F.R['pelvis'], J['thigh' + q] - J['pelvis']); s = SIDE('foot' + q); ax = np.tile(unit(np.array([1., 0, -.20 * s])), (n + 1, 1)); Fr = np.stack([ax] * 3, -1); F.W['thigh' + q], F.W['calf' + q], got = leg_ik(hj, a, Fr, Fr, tgt.thigh, tgt.calf); F.info = {**getattr(F, 'info', {}), 'err' + q: np.abs(got - a).max()}; w = ease(1.45, 1.84); rr = m2q(rot('x', f)); T1 = m2q((one['foot' + q][0] @ C['foot' + q].T)[None])[0]; T1 = T1 * np.where((rr * T1).sum(-1, keepdims=True) < 0, -1, 1); F.put('foot' + q, q2m(unit(rr * (1 - w)[:, None] + T1 * w[:, None]))); toe = np.minimum(f, 26) * np.clip((SOLE + .05 - a[:, 1]) / .03, 0, 1) * (t > 1.31); F.put('ball' + q, F.R['foot' + q] @ rot('x', -toe))
        for b in ('thigh', 'calf'): F.W[b + q] = mixin(F.W[b + q], b + q, ease(1.80, 1.9))
    # hands: they climb the rails, hold on over the rim and let go
    grip = {'_l': [(0, .06), (.36, .06), (.58, .47), (.94, .47), (1.13, 1.07), (1.60, 1.07)], '_r': [(0, .20), (.10, .20), (.32, .36), (.72, .36), (.92, .66), (1.05, .66), (1.25, 1.11), (1.62, 1.11)]}; off = {'_l': (1.58, 1.88), '_r': (1.60, 1.88)}
    for q, s in (('_l', 1), ('_r', -1)):
        ks = np.array(grip[q]); (p, lean) = on_rail(key(ks[:, 0], ks[:, 1])); F.hold(q, np.stack([np.full(n + 1, s * RAIL_X), p[:, 0], p[:, 1]], 1), rot('x', np.minimum(lean, 78)) @ rot('y', np.full(n + 1, -s * 14.)), np.array([s * .70, -.62, -.25])); k = ease(*off[q]); H, held = F.W['hand' + q].copy(), F.at(*arm_chain(q)); F.arm(q, held * (1 - k)[:, None] + end(*arm_chain(q)) * k[:, None] + np.outer(np.sin(np.pi * k) * .05, [s, 0, 0]), np.array([s * .62, -.45, -.55]), mixin(H, 'hand' + q, k))
        for b in ('upperarm', 'lowerarm'): F.W[b + q] = mixin(F.W[b + q], b + q, ease(1.78, 1.9))
        F.fingers(q, .6, .92); L = {}
        for f in FINGERS:
            for i in (1, 2, 3): b = f'{f}_0{i}{q}'; a, c = m2q(T_(F.W[PARENT[b]]) @ F.W[b]), m2q(one[PARENT[b]][0].T[None] @ one[b])[0]; c = c * np.where((a * c).sum(-1, keepdims=True) < 0, -1, 1); w = np.clip(k * 2.2, 0, 1); L[b] = q2m(unit(a * (1 - w)[:, None] + c * w[:, None]))
        for b in L: F.W[b] = F.W[PARENT[b]] @ L[b]
    return F.result()
