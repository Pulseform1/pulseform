"""The four people of ABYSS: body and face recipes, and the shared canonical skeleton.

All characters get exactly the same rest directions for every bone and the same leg lengths / ankle height, so one animation
file fits them all with the feet on the ground. Units from here on: metres, +Y up, +Z forward, the person's left is +X.
"""
import functools
import numpy as np
import mh

both = lambda n, w: [('/'.join((n.split('/')[0], s + n.split('/')[1])), w) for s in ('l-', 'r-')]
unit_ = lambda n, w: [('expression/units/caucasian/' + n, w)]

# canonical leg (metres): thigh, calf, ankle joint height over the sole, ball joint height
THIGH, CALF, ANKLE = .413, .4315, .080
HIP = .920                              # resulting hip joint height
PELVIS = np.array([0, .930, 0.])         # pelvis pivot, the same for everybody (the shared animation moves it); hips sit 6 mm behind it
HIPZ = -.006
EYE = np.array([0, .040, .080])          # the point between the eyes in head-bone space, the same for everybody

# height: standing height, barefoot, skull top. The upper body is scaled to reach it; the legs are the shared ones.
PEOPLE = {
    'char_player_a': dict(
        height=1.78, head=.955, macro=dict(gender=1, age=.56, muscle=.70, weight=.44, height=.42, proportions=.70, race={'caucasian': .82, 'african': .08, 'asian': .10}),
        detail=both('cheek/cheek-bones-incr', .45) + both('cheek/cheek-volume-decr', .35) + both('eyes/eye-height2-decr', .12) + unit_('mouth-corner-puller', .10) + unit_('eye-left-slit', .05) + unit_('eye-right-slit', .05) + [
            ('head/head-rectangular', .12), ('chin/chin-prominent-incr', .25), ('chin/chin-width-incr', .15), ('chin/chin-cleft-incr', .25), ('nose/nose-hump-incr', .30), ('nose/nose-scale-vert-decr', .25), ('nose/nose-width2-decr', .20), ('nose/nose-point-width-decr', .15), ('eyebrows/eyebrows-trans-down', .25),
            ('mouth/mouth-scale-horiz-incr', .15), ('mouth/mouth-lowerlip-height-decr', .20), ('forehead/forehead-scale-vert-decr', .10), ('asym/asym-nose-1-l', .25), ('asym/asym-mouth-1-r', .20), ('asym/asym-brown-1-l', .25), ('neck/neck-scale-horiz-decr', .15)]),
    'char_player_b': dict(
        height=1.71, foot=1.15, head=.97, macro=dict(gender=0, age=.55, muscle=.66, weight=.40, height=.62, proportions=.75, cup=.40, firm=.62, race={'caucasian': .55, 'african': .25, 'asian': .20}),
        detail=both('cheek/cheek-bones-incr', .40) + both('cheek/cheek-volume-decr', .20) + both('eyes/eye-scale-incr', .15) + unit_('mouth-corner-puller', .14) + [
            ('head/head-oval', .55), ('chin/chin-width-decr', .40), ('chin/chin-height-decr', .20), ('chin/chin-bones-decr', .30), ('mouth/mouth-upperlip-volume-incr', .20), ('mouth/mouth-lowerlip-volume-incr', .15), ('nose/nose-width1-decr', .25), ('nose/nose-width3-decr', .30), ('nose/nose-point-up', .20),
            ('nose/nose-scale-horiz-decr', .15), ('eyebrows/eyebrows-angle-up', .25), ('asym/asym-mouth-1-l', .15), ('asym/asym-brown-1-r', .15), ('neck/neck-scale-horiz-decr', .20)]),
    'char_odessa': dict(
        height=1.69, foot=1.07, macro=dict(gender=0, age=.74, muscle=.52, weight=.60, height=.66, proportions=.65, cup=.55, firm=.30, race={'caucasian': .42, 'african': .50, 'asian': .08}),
        detail=both('cheek/cheek-bones-incr', .30) + both('cheek/cheek-volume-incr', .20) + both('eyes/eye-bag-incr', .55) + both('eyes/eye-scale-incr', .12) + both('eyes/eye-height3-decr', .30) + unit_('mouth-corner-puller', .16) + [
            ('head/head-age-incr', .45), ('head/head-oval', .30), ('head/head-fat-incr', .15), ('chin/chin-width-decr', .30), ('chin/chin-bones-decr', .25), ('neck/neck-double-incr', .25), ('mouth/mouth-upperlip-volume-incr', .25), ('mouth/mouth-lowerlip-volume-incr', .25), ('mouth/mouth-laugh-lines-in', .45),
            ('nose/nose-width3-incr', .20), ('nose/nose-point-width-incr', .20), ('asym/asym-brown-1-l', .20), ('asym/asym-cheek-1-r', .15)]),
    'char_tobias': dict(
        height=1.74, macro=dict(gender=1, age=.93, muscle=.48, weight=.60, height=.50, proportions=.5, race={'caucasian': 1.}),
        detail=both('cheek/cheek-bones-incr', .45) + both('cheek/cheek-volume-decr', .30) + both('eyes/eye-bag-incr', .45) + both('ears/ear-scale-incr', .35) + both('ears/ear-lobe-incr', .50) + unit_('mouth-corner-puller', .18) + unit_('eye-left-slit', .22) + unit_('eye-right-slit', .22) + unit_('eyebrows-left-inner-up', .20) + unit_('eyebrows-right-inner-up', .20) + [
            ('nose/nose-volume-incr', .35), ('nose/nose-point-width-incr', .40), ('nose/nose-hump-incr', .35), ('nose/nose-point-down', .15), ('forehead/forehead-scale-vert-decr', .15), ('asym/asym-nose-2-r', .25), ('asym/asym-brown-2-l', .25), ('asym/asym-eye-3-l', .15), ('mouth/mouth-angles-up', .20)]),
}
REF = 'char_player_a'
NAMES = [b[0] for b in mh.rig()]
PARENT = {b[0]: b[1] for b in mh.rig()}
SIDE = lambda n: 1 if n.endswith('_l') else -1 if n.endswith('_r') else 0
FINGERS = ('thumb', 'index', 'middle', 'ring', 'pinky')
# the joint that gives each bone its direction
NEXT = {'root': None, 'pelvis': 'spine_01', 'spine_01': 'spine_02', 'spine_02': 'spine_03', 'spine_03': 'neck_01', 'neck_01': 'head', 'head': None}
for s in ('_l', '_r'):
    NEXT.update({'clavicle' + s: 'upperarm' + s, 'upperarm' + s: 'lowerarm' + s, 'lowerarm' + s: 'hand' + s, 'hand' + s: 'middle_01' + s,
                 'thigh' + s: 'calf' + s, 'calf' + s: 'foot' + s, 'foot' + s: 'ball' + s, 'ball' + s: None})
    for f in FINGERS: NEXT.update({f'{f}_01{s}': f'{f}_02{s}', f'{f}_02{s}': f'{f}_03{s}', f'{f}_03{s}': None})

unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def frame(y, x):
    """rotation whose +Y column is y and whose +X column is x made perpendicular"""
    y = unit(y); x = unit(x - y * np.dot(x, y)); return np.stack([x, y, np.cross(x, y)], 1)


def natural(k):
    """(vertices, joints, tails) of the person, feet at y = 0, before the canonical rest pose
    (scaled by the body above the hips; person() then fits the legs)"""
    p = PEOPLE[k]; v = mh.shape(mh.macro(**p['macro']), p['detail']) * .1; b = v[:13380, 1]
    v = v - [0, b.min(), 0]; hip = mh.joints(v)['thigh_l'][0][1]; v = v * ((p['height'] - HIP) / (b.max() - b.min() - hip))
    J = mh.joints(v); return v, {n: j[0] for n, j in J.items()}, {n: j[1] for n, j in J.items()}


mirror = lambda a: a * np.array([-1, 1, 1.])
other = lambda n: n[:-2] + ('_r' if n.endswith('_l') else '_l') if n[-2:] in ('_l', '_r') else n


def symmetric(J): return {n: (J[n] + mirror(J[other(n)])) / 2 for n in J}


@functools.lru_cache(None)
def canonical():
    """Shared rest pose, taken from the reference man and made symmetric.
    dir: unit vector per bone. rest: 3x3 world rest rotation per bone (columns = local axes in the world):
      pelvis, spine, neck, head: the world axes (X left, Y up, Z forward); feet and toes: Y up, Z toward the toes
      arms, fingers, legs: +Y along the bone, a positive turn about +X bends the elbow, finger or knee
      hands: +Y to the knuckles, +Z to the thumb side, +X out of the left palm / out of the back of the right hand"""
    _, J, T = natural(REF); J, T = symmetric(J), symmetric(T); D, C = {}, {}
    for n in NAMES: D[n] = unit(J[NEXT[n]] - J[n]) if NEXT[n] else unit(T[n] - J[n]) if n != 'root' else np.array([0, 1., 0])
    for n in NAMES:
        q = n[-2:]
        if n.startswith(('upperarm', 'lowerarm')): C[n] = frame(D[n], np.cross(D['upperarm' + q], D['lowerarm' + q]))
        elif n.startswith('clavicle'): C[n] = frame(D[n], np.array([0, 0, 1.]) * SIDE(n))
        elif n.startswith('hand'): C[n] = frame(D[n], np.cross(D[n], J['index_01' + q] - J['pinky_01' + q]))
        elif n.startswith(FINGERS): continue
        elif n.startswith(('thigh', 'calf')): C[n] = frame(D[n], np.array([1., 0, 0]))
        elif n.startswith(('foot', 'ball')):
            z = unit((J['ball' + q] - J['foot' + q]) * [1, 0, 1]); C[n] = np.stack([np.cross([0, 1., 0], z), [0, 1., 0], z], 1)
        else: C[n] = np.eye(3)
    for q in ('_l', '_r'):
        palm = C['hand' + q][:, 0] * (1 if q == '_l' else -1)
        for f in FINGERS:
            a, c = D[f'{f}_01{q}'], D[f'{f}_03{q}']; x = np.cross(a, c) if f == 'thumb' else np.cross(D[f'{f}_02{q}'], palm)
            for i in (1, 2, 3): C[f'{f}_0{i}{q}'] = frame(D[f'{f}_0{i}{q}'], x)
    return {'dir': D, 'rest': C, 'J': J}


@functools.lru_cache(None)
def person(k):
    """re-pose a person onto the canonical rest: returns dict(v, J, T, affine) with the per-bone affine used (also for clothes)"""
    v, J, T = natural(k); S = symmetric(J); C = canonical(); W = mh.weights(); A, P = {}, {}
    # rotation that takes this person's bone directions to the canonical ones, with leg lengths made exact
    def turn(a, b):
        a, b = unit(a), unit(b); c = np.cross(a, b); d = np.dot(a, b); K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + K + K @ K / (1 + d)
    P['root'] = np.zeros(3); A['root'] = np.eye(3)
    for n in NAMES[1:]:
        p = PARENT[n]; nx = NEXT[n]; L = 1.
        d = unit(S[nx] - S[n]) if nx else None
        if n == 'pelvis' or n.startswith(('spine', 'neck', 'head')): R = np.eye(3)
        elif n.startswith('hand'):                                                                        # match the whole knuckle frame
            s = n[-2:]; q = lambda X: frame(X['middle_01' + s] - X[n], np.cross(X['middle_01' + s] - X[n], X['index_01' + s] - X['pinky_01' + s])); R = q(C['J']) @ q(S).T
        elif d is None: R = A[p] if not n.startswith('ball') else np.eye(3)
        elif n.startswith('foot'):
            f = lambda X: unit((X[nx] - X[n]) * [1, 0, 1]); R = turn(f(S), f(C['J']))
        else: R = turn(d, C['dir'][n])
        if n.startswith('thigh'): L = THIGH / np.linalg.norm(S[nx] - S[n])
        if n.startswith('calf'): L = CALF / np.linalg.norm(S[nx] - S[n])
        St = np.eye(3) if L == 1 else np.eye(3) + (L - 1) * np.outer(d, d)
        if n == 'head': St = np.eye(3) * PEOPLE[k].get('head', 1.)
        if n.startswith(('foot', 'ball')):                                                                # ankle height: scale the foot vertically
            fs = PEOPLE[k].get('foot', 1.); St = np.diag([fs, ANKLE / S['foot' + n[-2:]][1], fs])
        A[n] = R @ St
        P[n] = S[n].copy() if n == 'pelvis' else P[p] + A[p] @ (S[n] - S[p])
    # pelvis height from the canonical legs, sole at y = 0
    off = ANKLE - (P['foot_l'][1] + P['foot_r'][1]) / 2; P = {n: q + (0 if n == 'root' else np.array([0, off, 0])) for n, q in P.items()}
    dz = np.array([0, 0, HIPZ - (P['thigh_l'][2] + P['thigh_r'][2]) / 2]); P = {n: q + (0 if n == 'root' else dz) for n, q in P.items()}
    aff = {n: (A[n], S[n], P[n]) for n in NAMES}; P = {**P, 'pelvis': PELVIS.copy()}                      # only the pivot moves, not the skin
    r = dict(name=k, J=P, S=S, affine=aff, natural=v); r['v'] = close_lips(repose(r, v, W)); r['J'] = {**P, 'head': r['v'][[i for q in 'lr' for i in mh.vgroups()[f'joint-{q}-eye']]].mean(0) - EYE}; r['T'] = {n: (A[n] @ (T[n] - J[n]) + P[n]) for n in NAMES}
    return r


@functools.lru_cache(None)
def lip_ring():
    """base vertices of the inner lip contour (where the face meets the mouth cavity)"""
    import skin
    t = skin.topology(); return np.intersect1d(t['F'][t['ch'] == skin.CH['mouth']], t['F'][t['ch'] == skin.CH['head']])


def close_lips(v, press=.0003):
    """MakeHuman's neutral face has slightly parted lips: bring them together smoothly"""
    q = v[lip_ring()]; gx = np.linspace(q[:, 0].min(), q[:, 0].max(), 21); up = np.array([q[np.abs(q[:, 0] - x) < .0045, 1].max() for x in gx]); lo = np.array([q[np.abs(q[:, 0] - x) < .0045, 1].min() for x in gx])
    k = np.array([.25, .5, .25]); up[1:-1], lo[1:-1] = np.convolve(up, k, 'valid'), np.convolve(lo, k, 'valid'); m = np.where((np.abs(v[:, 0]) < gx[-1] * 1.05) & (np.abs(v[:, 1] - q[:, 1].mean()) < .03) & (v[:, 2] > q[:, 2].min() - .03) & (np.arange(len(v)) < 13606))[0]
    P = v[m]; U, L = np.interp(P[:, 0], gx, up), np.interp(P[:, 0], gx, lo); mid, g = (U + L) / 2, (U - L) / 2 + press; edge = np.clip((gx[-1] * 1.05 - np.abs(P[:, 0])) / .006, 0, 1); a = P[:, 1] - mid; d = np.maximum(np.abs(a) - g, 0); f = np.exp(-(d / .0065) ** 2) * edge; v = v.copy(); v[m, 1] -= np.sign(a) * np.minimum(g, np.abs(a) + press) * f; return v


def repose(r, v, W):
    """apply a person's canonical-rest affine to any vertices (natural pose) with bone weights W"""
    o = np.zeros_like(v)
    for i, n in enumerate(NAMES):
        w = W[:, i]
        if n == 'root' or not w.any(): o += w[:, None] * v; continue
        A, s, p = r['affine'][n]; m = w > 0; o[m] += w[m, None] * ((v[m] - s) @ A.T + p)
    return o


def rest_matrices(r):
    """4x4 world rest matrices (n bones) of a person, bone order NAMES"""
    C = canonical()['rest']; M = np.tile(np.eye(4), (len(NAMES), 1, 1))
    for i, n in enumerate(NAMES): M[i, :3, :3] = C[n]; M[i, :3, 3] = r['J'][n]
    return M


if __name__ == '__main__':
    import json
    C = canonical(); np.set_printoptions(precision=3, suppress=True)
    for k in PEOPLE:
        r = person(k); J = r['J']; b = r['v'][:13380]; L = lambda a, c: np.linalg.norm(J[a] - J[c])
        print(k, 'height %.4f min %.4f' % (b[:, 1].max(), b[:, 1].min()), 'pelvis', J['pelvis'], 'hip', J['thigh_l'], 'knee', J['calf_l'], 'ankle', J['foot_l'], 'ball', J['ball_l'], 'legs %.4f %.4f' % (L('thigh_l', 'calf_l'), L('calf_l', 'foot_l')), 'arm %.3f %.3f' % (L('upperarm_l', 'lowerarm_l'), L('lowerarm_l', 'hand_l')), 'eye', r['v'][mh.vgroups()['joint-l-eye']].mean(0))
        print('   max direction error (deg)', max((np.degrees(np.arccos(np.clip(np.dot(unit(J[NEXT[n]] - J[n]), C['dir'][n]), -1, 1))), n) for n in NAMES if NEXT[n] and not n.startswith(('pelvis', 'spine', 'neck', 'hand', 'foot'))))
        print('   leg scale thigh %.3f calf %.3f ankle %.3f' % (THIGH / np.linalg.norm(r['S']['calf_l'] - r['S']['thigh_l']), CALF / np.linalg.norm(r['S']['foot_l'] - r['S']['calf_l']), ANKLE / r['S']['foot_l'][1]))
