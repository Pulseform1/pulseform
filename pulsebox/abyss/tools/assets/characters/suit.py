"""The divers' wetsuits: 5 mm neoprene pulled over the body. Shape, creases, panels, seams, zip, knee pads, collar, cuffs, gloves and boots.

The outside is found the way neoprene finds it: a smooth elastic sheet that is pushed out wherever the body is in the way, so it lies tight on
arms and thighs and bridges the hollows. Creases are pinches along curves on that surface; they bend the outline a little and are baked in full.
"""
import functools
import numpy as np
import mh, people, geom, skin, sim
from atlas import srgb2lin, smoothstep, Noise
from geom import Part, unit
from people import NAMES


def col(*c):
    """sRGB 0..255 -> linear. Dark greys are made exactly neutral, because block compression turns nearly grey dark tones purple"""
    c = np.array(c, float); return srgb2lin((c * 0 + c.mean() if c.max() < 80 and c.max() - c.min() < 9 else c) / 255)


bone = lambda *n: np.isin(NAMES, n)
g = lambda x, w: np.exp(-(x / w) ** 2)
CH = skin.CH
LOOK = {'char_player_a': dict(panel=(164, 76, 34), panel2=(138, 62, 30), seed=11, neck=.027), 'char_player_b': dict(panel=(30, 110, 112), panel2=(25, 88, 93), seed=23, neck=.044)}
# texels per metre at a 1024 atlas
DENS = dict(torso=690, arm=760, hand=1850, leg=600)


# ---------------------------------------------------------------- the elastic sheet


def press(P, F, zones, side, mid, limb):
    """replace the front (side 1) or back (-1) of the trunk by its blurred height map; hollows between two rises are bridged from side to side first
    zones: (centre height, half height, half width, blur, amount)"""
    from scipy.ndimage import gaussian_filter, gaussian_filter1d, grey_closing, map_coordinates
    st = .004; tree = geom.bvh([Part('t', P, F, np.zeros((len(F), 3, 2)), np.zeros((len(P), 1)))]); P = P.copy()
    for yc, hy, hx, sg, amount in zones:
        gx, gy = np.arange(-hx - .06, hx + .061, st), np.arange(yc - hy - .08, yc + hy + .081, st); Z = np.array([[(lambda h: h[0][2] * side if h[0] is not None else np.nan)(tree.ray_cast((a, b, .5 * side), (0, 0, -side), 1.)) for a in gx] for b in gy]); ok = ~np.isnan(Z); lo = np.nanmin(Z); Z = np.where(ok, Z, lo); C = grey_closing(Z, size=(1, 47)); m = ok.astype(float); q = (sg / st, sg / st * 1.3); S = gaussian_filter(C * m, q) / np.maximum(gaussian_filter(m, q), .05)
        rim = gaussian_filter1d(np.array([np.abs(gx[r]).max() if r.any() else .01 for r in ok]), 3); far = np.abs(P[:, 0]) / np.interp(P[:, 1], gy, rim)                 # 1 = the outline seen from the front
        at = map_coordinates(S, [(P[:, 1] - gy[0]) / st, (P[:, 0] - gx[0]) / st], order=1, mode='nearest'); w = smoothstep(1, .60, np.abs(P[:, 1] - yc) / hy) * smoothstep(1, .62, np.abs(P[:, 0]) / hx) * smoothstep(.93, .66, far) * smoothstep(.0, .035, (P[:, 2] - mid) * side) * smoothstep(.9, .4, limb) * amount; P[:, 2] += (at * side - P[:, 2]) * w
    return P


def hoop(P, F, J, limb, lo, hi, amount=1., sg=(.022, .16)):
    """the trunk between two heights as radius(angle, height): bridged from rise to rise like a tight sheet, blurred, and put back"""
    from scipy.ndimage import gaussian_filter
    from scipy.spatial import ConvexHull
    tree = geom.bvh([Part('t', P, F, np.zeros((len(F), 3, 2)), np.zeros((len(P), 1)))]); st, n = .006, 180; ys = np.arange(lo - .05, hi + .05, st); th = np.arange(n) / n * 2 * np.pi; cz = np.interp(ys, [J['pelvis'][1], J['spine_02'][1], J['spine_03'][1], J['neck_01'][1]], [J['pelvis'][2] + .01, J['spine_02'][2] + .02, J['spine_03'][2] + .03, J['neck_01'][2] + .03]); D = np.stack([np.sin(th), 0 * th, np.cos(th)], 1); R = np.full((len(ys), n), np.nan)
    for i, y in enumerate(ys):
        for j in range(n):
            h = tree.ray_cast((D[j, 0] * .5, y, cz[i] + D[j, 2] * .5), tuple(-D[j]), .47)
            if h[0] is not None: R[i, j] = .5 - h[3]
    for i in range(len(ys)):
        ok = ~np.isnan(R[i])
        if ok.sum() < 20: R[i] = R[i - 1]; continue
        R[i] = np.interp(th, np.r_[th[ok] - 2 * np.pi, th[ok], th[ok] + 2 * np.pi], np.tile(R[i][ok], 3)); q = np.stack([np.sin(th), np.cos(th)], 1) * R[i][:, None]; e = ConvexHull(q).equations; c = np.stack([np.sin(th), np.cos(th)], 1) @ e[:, :2].T; R[i] = np.where(c > 1e-6, -e[:, 2] / np.maximum(c, 1e-6), 9).min(1)
    S = gaussian_filter(R, (sg[0] / st, sg[1] / (2 * np.pi / n)), mode=('nearest', 'wrap')); c = np.interp(P[:, 1], ys, cz); x, z = P[:, 0], P[:, 2] - c; r = np.hypot(x, z); a = np.mod(np.arctan2(x, z), 2 * np.pi)
    from scipy.ndimage import map_coordinates
    t = map_coordinates(np.concatenate([S, S[:, :1]], 1), [(P[:, 1] - ys[0]) / st, a / (2 * np.pi / n)], order=1, mode='nearest'); w = smoothstep(lo, lo + .07, P[:, 1]) * smoothstep(hi, hi - .07, P[:, 1]) * smoothstep(.75, .25, limb) * amount; w = geom.smooth_verts(np.repeat(w[:, None], 3, 1), F, 3, .5)[:, 0]; k = 1 + (t / np.maximum(r, 1e-4) - 1) * w; Q = P.copy(); Q[:, 0] = x * k; Q[:, 2] = c + z * k; return Q


def shell(r):
    """vertices of the suit's outside for the 13380 body vertices, and the smooth normals of the body under it"""
    import scipy.sparse as sp; from scipy.sparse.linalg import splu
    t = skin.topology(); B0 = r['v'][:13380]; B = B0.copy(); F = t['F'][t['keep'] & (t['ch'] != CH['mouth'])]; W = mh.weights()[:13380]; J = r['J']; hand = W[:, [i for i, n in enumerate(NAMES) if n.startswith(('hand',) + people.FINGERS)]].sum(1); head = W[:, bone('head', 'neck_01')].sum(1); limb = W[:, [i for i, n in enumerate(NAMES) if n.startswith(('upperarm', 'lowerarm', 'thigh', 'calf', 'foot', 'ball'))]].sum(1)
    # what neoprene presses flat: chest, belly, crotch and seat become one soft surface
    y = B[:, 1]; top, hip = J['clavicle_l'][1], J['thigh_l'][1]; ft = F[(limb + hand)[F].max(1) < .75]; mid = J['spine_02'][2]; front = ((hip - .070, .130, .120, .032, 1.),); back = ((hip - .03, .14, .16, .024, .9),); lim = np.clip(limb + hand + head, 0, 1)
    tight = lambda B: hoop(press(press(B, ft, front, 1, mid, limb), ft, back, -1, mid, limb), ft, J, lim, hip + .02, top - .01)
    B = tight(B); k = (1 - hand) * smoothstep(top + .06, top, y) * smoothstep(hip - .22, hip - .12, y); B = B + (geom.smooth_verts(B, F, 14, .6) - B) * k[:, None]
    N = geom.normals(geom.smooth_verts(B, F, 4, .5), F); t0 = np.where(head > .3, .0045, .0052 * (1 - hand) + .0016 * hand); P = B + N * t0[:, None]
    # hoops: edges that run around the body pull much harder than edges along it. No point may go below its own patch of skin
    e = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); d = unit(B[e[:, 1]] - B[e[:, 0]]); trunk_v = 1 - np.clip(limb + hand + head, 0, 1); trunk = 1 - np.clip(limb + hand, 0, 1)[e].max(1); w = trunk * (.10 + 1.6 * (1 - d[:, 1] ** 2) ** 2) + (1 - trunk) * .30; w = w * (1 - hand[e].max(1) * .95); n = len(B)
    A = sp.coo_matrix((np.r_[w, w], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); L = sp.diags(np.asarray(A.sum(1)).ravel()) - A; used = np.unique(F); lu = splu((sp.identity(n) + 3.2 * L).tocsc())
    for it in range(14): P = lu.solve(P); P = P + N * np.maximum(t0 - ((P - B) * N).sum(1), 0)[:, None]
    P = B + N * ((P - B) * N).sum(1)[:, None] + (P - B - N * ((P - B) * N).sum(1)[:, None]) * (.5 * trunk_v)[:, None]                                       # do not let the sheet creep along the limbs
    P[used] = geom.smooth_verts(P, F, 2, .35 * (1 - .8 * hand)[:, None])[used]; P = tight(P); P[used] = geom.smooth_verts(P, F, 3, .4 * (1 - hand)[:, None])[used]; return P, N, B0


# ---------------------------------------------------------------- creases


class Creases:
    """pinches along curves: each is a list of points on the surface with a depth and a width; the cloth beside a pinch swells"""
    def __init__(s): s.c = []

    def add(s, pts, depth, width, soft=.35):
        pts = np.asarray(pts, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); n = max(4, int(L[-1] / .0022)); q = np.linspace(0, L[-1], n); P = np.stack([np.interp(q, L, pts[:, k]) for k in range(3)], 1); u = q / L[-1]; tap = smoothstep(0, soft, u) * smoothstep(1, 1 - soft, u); s.c.append((P, tap, depth, width))

    def __call__(s, X, seed=0):
        from scipy.spatial import cKDTree
        h = np.zeros(len(X)); nz = Noise(seed + 91, 48); Y = X + (np.stack([nz(X, 38, 2), nz(X + 3.1, 38, 2), nz(X + 7.7, 38, 2)], 1) - .5) * .010; tree = cKDTree(Y)
        for P, tap, d, w in s.c:
            R = w * 4.6; near = np.unique(np.concatenate([np.asarray(k, int) for k in tree.query_ball_point(P[::max(1, int(w / .0022))], R + w)] or [np.zeros(0, int)]))
            if not len(near): continue
            r, i = cKDTree(P).query(Y[near], distance_upper_bound=R)
            ok = np.isfinite(r); near, r, i = near[ok], r[ok], i[ok]; x = r / w; h[near] += tap[i] * d * (-np.exp(-np.abs(x) ** 1.5 * 1.15) + .62 * g(x - 2.0, .95))
        return h


def limb(r, a, b, P=None):
    """(axis distance from joint a, angle around the bone; 0 = the side it bends to) of points, or a function that gives points from those"""
    J, C = r['J'], people.canonical()['rest'][a]; ax = unit(J[b] - J[a]); z = unit(C[:, 2] - ax * (C[:, 2] @ ax)); x = np.cross(ax, z); q = P - J[a]; s = q @ ax; return s, np.arctan2(q @ x, q @ z), np.linalg.norm(q - s[:, None] * ax, axis=1)


def on_limb(r, a, b, rad, s, th):
    J, C = r['J'], people.canonical()['rest'][a]; ax = unit(J[b] - J[a]); z = unit(C[:, 2] - ax * (C[:, 2] @ ax)); x = np.cross(ax, z); s, th = np.broadcast_arrays(np.asarray(s, float), np.asarray(th, float)); return J[a] + ax * s[..., None] + (z * np.cos(th)[..., None] + x * np.sin(th)[..., None]) * rad


def onto(tree, P, away=.10):
    """drop points onto the surface"""
    return np.array([np.array(tree.find_nearest(p)[0]) for p in P])


def crease_set(r, tree, seed):
    """where neoprene pinches on a standing diver whose joints have bent ten thousand times; limbs are described on the left side"""
    rng = np.random.RandomState(seed); J = r['J']; K = Creases(); j = lambda a: rng.uniform(-a, a); scale = np.linalg.norm(J['lowerarm_l'] - J['upperarm_l']) / .267

    def ring(a, b, rad, s, mid, half, depth, width, slope=0., bow=0., soft=.4):
        th = np.linspace(-half, half, 26); K.add(onto(tree, on_limb(r, a, b, rad, s + slope * th + bow * th ** 2, mid + th)), depth, width, soft)
    Lu, Lt = np.linalg.norm(J['lowerarm_l'] - J['upperarm_l']), people.THIGH
    # elbow: tight pinches in the crook, short ones round the point
    for s, h, d, w in ((-.052, .75, .0024, .0075), (-.030, 1.15, .0037, .0072), (-.010, 1.40, .0046, .0068), (.010, 1.35, .0044, .0068), (.031, 1.1, .0036, .0074), (.056, .8, .0024, .0080)): ring('lowerarm_l', 'hand_l', .045, s * scale + j(.003), j(.18), h * (1 + j(.12)), d, w, slope=j(.010), bow=j(.006))
    for s, h, d, w in ((-.045, .7, .0016, .0095), (-.018, .8, .0021, .0085), (.014, .75, .0018, .0090)): ring('lowerarm_l', 'hand_l', .05, s * scale + j(.003), np.pi + j(.3), h, d, w, slope=j(.014))
    # upper arm and forearm: long slanting drag lines
    for s, m, h, d in ((.07, 1.9, .9, .0016), (.115, -1.4, 1.0, .0018), (.165, 1.2, .9, .0018), (.20, -2.3, .8, .0015)): ring('upperarm_l', 'lowerarm_l', .055, s * scale + j(.006), m + j(.2), h, d, .0105, slope=.016 + j(.012), bow=j(.006))
    for s, m, h, d in ((.085, 1.6, 1.1, .0015), (.12, -1.2, 1.1, .0017), (.158, 2.4, 1.2, .0019), (.182, -.3, 1.3, .0023), (.202, 2.0, 1.4, .0026), (.218, -1.0, 1.4, .0026)): ring('lowerarm_l', 'hand_l', .04, s * scale + j(.004), m + j(.3), h, d, .0080, slope=j(.010), bow=j(.004))
    # knee: hollow of the knee, then over and under the pad
    for s, h, d, w in ((-.085, .8, .0026, .0100), (-.055, 1.1, .0040, .0094), (-.026, 1.35, .0052, .0086), (-.002, 1.45, .0055, .0084), (.022, 1.35, .0052, .0086), (.050, 1.1, .0040, .0094), (.082, .8, .0026, .0100)): ring('calf_l', 'foot_l', .07, s + j(.004), j(.15), h * (1 + j(.10)), d, w, slope=j(.010), bow=j(.006))
    for s, h, d in ((-.105, .95, .0026), (-.082, .8, .0022), (.088, .85, .0024), (.112, .7, .0020)): ring('calf_l', 'foot_l', .07, s + j(.004), np.pi + j(.12), h, d, .0098, slope=j(.008), bow=.008 * np.sign(s))
    # thigh and calf: slanting drags; ankle: a stack of rings where the leg meets the boot
    for s, m, h, d in ((.13, 2.2, .8, .0021), (.17, -1.7, .9, .0021), (.225, 1.4, .8, .0020), (.265, -2.5, .8, .0019)): ring('thigh_l', 'calf_l', .085, s + j(.008), m + j(.2), h, d, .0130, slope=.022 + j(.012), bow=j(.006))
    for s, m, h, d in ((.17, 1.8, 1.0, .0018), (.215, -1.6, 1.1, .0020), (.255, 2.8, 1.3, .0024), (.280, .4, 1.4, .0028)): ring('calf_l', 'foot_l', .05, s + j(.005), m + j(.3), h, d, .0100, slope=j(.012), bow=j(.005))
    # armpit: a fan from under the arm to chest, back and side (both sides alike, the arms share one texture)
    A = J['upperarm_l']; pit = np.array([A[0] - .030, A[1] - .098, A[2] + .004]); fan = lambda ang, L, dirz: [pit + np.array([-.012, 0, dirz * .052]) + np.array([-np.cos(ang) * t, np.sin(ang) * t * 1.0, dirz * (.020 * np.sin(min(1, t / .06) * 1.2))]) for t in np.linspace(0, L, 14)]
    F = [(x, l, d, 1) for x, l, d in ((-1.15, .085, .0016), (-.55, .080, .0019), (.25, .075, .0022), (1.05, .105, .0026))] + [(x, l, d, -1) for x, l, d in ((-1.15, .115, .0026), (-.60, .100, .0030), (.05, .080, .0026), (.95, .110, .0024))]
    for ang, L, d, z in F:
        p = np.array(fan(ang + j(.14), L * scale * (1 + j(.18)), z))
        for m in (1, -1): K.add(onto(tree, p * [m, 1, 1]), d, .0105, .42)
    for s, h, d in ((.030, .9, .0030), (.052, .8, .0027)): th = np.pi / 2 - .25 + np.linspace(-h, h, 22); q = onto(tree, on_limb(r, 'upperarm_l', 'lowerarm_l', .06, s * scale + .012 * np.linspace(-h, h, 22), th)); [K.add(q * [m, 1, 1], d, .0100, .4) for m in (1, -1)]
    # waist: pinches of different length all the way round, deepest in the small of the back and at the sides
    y0 = (J['spine_01'][1] + J['spine_02'][1]) / 2; rx, rz = .15 * scale, .11
    for y, th, h, d, w in ((-.050, .15, .55, .0026, .0130), (-.022, -.55, .60, .0032, .0125), (-.004, .75, .60, .0034, .0120), (.022, .05, .62, .0030, .0130), (.045, -.95, .5, .0026, .0125), (.062, .9, .5, .0024, .0130),
                           (-.040, 3.0, .60, .0040, .0125), (-.012, 3.45, .62, .0046, .0120), (.012, 2.75, .62, .0046, .0120), (.036, 3.25, .60, .0040, .0125), (.064, 2.95, .5, .0030, .0135), (-.026, 1.75, .5, .0036, .0120), (.018, 1.62, .5, .0038, .0120), (-.030, -1.7, .5, .0036, .0120), (.014, -1.55, .5, .0038, .0120), (.050, -1.85, .45, .0030, .0125)):
        t = np.linspace(-h, h, 24); a = th + j(.10) + t; K.add(onto(tree, np.stack([np.sin(a) * rx, np.full(24, y0 + y + j(.004)) + t * .010 * rng.uniform(-1, 1), np.cos(a) * rz], 1)), d, w, .42)
    # hips: lines from the crotch to the hip bone, the fold under the seat
    for (x0, y0_), (x1, y1_), d in (((.052, -.075), (.150, -.006), .0022), ((.060, -.115), (.160, -.066), .0019)):
        t = np.linspace(0, 1, 16)[:, None]; p = np.array([x0, J['thigh_l'][1] + y0_, .14]) * (1 - t) + np.array([x1, J['thigh_l'][1] + y1_, .10]) * t + np.array([0, -.010, 0]) * np.sin(np.pi * t)
        for m in (1, -1): K.add(onto(tree, p * [m, 1, 1]), d, .0130, .45)
    for dy, L, d in ((-.012, .13, .0040), (-.040, .10, .0026)):
        t = np.linspace(0, 1, 18); p = np.stack([.018 + t * L, J['thigh_l'][1] - .098 + dy + .020 * np.sin(t * 2.2) - .004 * t, np.full(18, -.14)], 1)
        for m in (1, -1): K.add(onto(tree, p * [m, 1, 1]), d, .0125, .4)
    # shoulder blades and collar bones: soft drags
    for s0, s1, d in (((.055, .055, -.12), (.150, .005, -.10), .0022), ((.045, .010, -.12), (.130, -.045, -.11), .0022), ((.060, .030, .12), (.140, .000, .10), .0018)):
        a, b = np.array([J['clavicle_l'] * [0, 1, 0] + x for x in (s0, s1)]); p = np.array([a * (1 - t) + b * t + [0, .008 * np.sin(np.pi * t), 0] for t in np.linspace(0, 1, 14)])
        for m in (1, -1): K.add(onto(tree, p * [m, 1, 1]), d, .0135, .45)
    return K


def hand_creases(r, tree):
    """thin neoprene folds at every finger joint, at the palm side of the knuckles and round the wrist"""
    K = Creases(); J = r['J']; k = np.linalg.norm(J['middle_01_l'] - J['hand_l']) / .121

    def ring(a, b, rad, s, mid, half, depth, width, slope=0.):
        th = np.linspace(-half, half, 18); K.add(onto(tree, on_limb(r, a, b, rad * k, s * k + slope * th, mid + th)), depth, width * k, .35)
    for f in people.FINGERS:
        for i, w in ((2, 1.), (3, .8)):
            a = f'{f}_0{i}_l'; b = f'{f}_0{i + 1}_l' if i < 3 else None; z = b or a
            if b is None: J = dict(J); J['tip'] = 2 * J[a] - J[f'{f}_0{i - 1}_l']; r = dict(r); r['J'] = J; b = 'tip'
            for s, h, d in ((-.0042, .95, .00055), (.0002, 1.25, .00095), (.0046, .95, .00055)): ring(a, b, .010, s, 0, h, d * w, .0017)
            for s, h, d in ((-.0040, .6, .00035), (.0035, .6, .00035)): ring(a, b, .010, s, np.pi, h, d * w, .0020)
    return K


# ---------------------------------------------------------------- where each panel, seam and pad lies


polyline = lambda x, *p: np.interp(x, [a for a, _ in p], [b for _, b in p])


def neck_plane(r):
    """(axis of the neck, height of the collar's line along it)"""
    A = unit(r['J']['head'] - r['J']['neck_01']); return A, r['J']['neck_01'] @ A + LOOK[r['name']]['neck']


class Zones:
    """signed distances in metres (positive inside) on the suit of person r, for points on the smooth shell. Limbs are described on the left side"""
    def __init__(s, r, P):
        t = skin.topology(); s.r, s.J = r, r['J']; J = s.J; s.scale = np.linalg.norm(J['lowerarm_l'] - J['upperarm_l']) / .267; s.fore = np.linalg.norm(J['hand_l'] - J['lowerarm_l'])
        F, ch, k = t['F'], t['ch'], t['keep']; on = lambda c: np.unique(F[(ch == CH[c]) & k]); b = np.intersect1d(on('torso'), on('arm')); b = b[P[b, 0] > 0]; s.pit = P[b, 1].min(); s.ax, s.high = neck_plane(r); torso = P[on('torso')]; torso = torso[torso[:, 0] > 0]
        s.side = lambda y: polyline(y, (.90, -.004), (1.06, (J['spine_02'][2] + .016)), (s.pit, J['upperarm_l'][2] - .004)); s.wide = lambda y: polyline(y, (.585, -.004), (.66, .015), (.80, .034), (.93, .041), (1.06, .036), (s.pit - .10, .048), (s.pit, .068))
        near = lambda z: torso[np.argmin(np.linalg.norm(torso[:, 1:] - [s.pit + .01, z], axis=1) + (torso[:, 0] < .08) * 9)]; f, b = near(s.side(s.pit) + s.wide(s.pit)), near(s.side(s.pit) - s.wide(s.pit)); yn = lambda z: (s.high - z * s.ax[2]) / s.ax[1]; zn = J['neck_01'][2]; s.line = (np.array([.052, yn(zn + .058) - .010]), f[:2], np.array([.050, yn(zn - .010) - .008]), b[:2]); s.crest = J['clavicle_l'][2] - .012

    def loop(s, P):
        """how far below the line of the collar (metres)"""
        return s.high - P @ s.ax

    def panel(s, P, reg):
        """the coloured panel: shoulders, flanks, outside of the thighs to a point above the knee"""
        x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; d = np.full(len(P), -1.)
        def edge(a, b): u = (b - a) / np.linalg.norm(b - a); q = np.stack([x, y], 1) - a; return q[:, 0] * -u[1] + q[:, 1] * u[0]
        t = reg == CH['torso']; rr = .105; flank = s.wide(y) - rr * np.arcsin(np.clip((z - s.side(y)) / rr, -1, 1)) * np.sign(z - s.side(y)) - (x < .05) * 1.; up = np.where(z > s.crest, edge(s.line[0], s.line[1]), edge(s.line[2], s.line[3])); m = smoothstep(s.pit - .012, s.pit + .030, y); d = np.where(t, flank * (1 - m) + up * m, d)
        a = reg == CH['arm']; q, th, _ = limb(s.r, 'upperarm_l', 'lowerarm_l', P * [1, 1, 1]); d = np.where(a, .150 * s.scale - .020 * np.sin(th) - q, d)
        l = reg == CH['leg']; q, th, rad = limb(s.r, 'thigh_l', 'calf_l', P); w = np.mod(th - np.pi / 2 + np.pi, 2 * np.pi) - np.pi; ax = s.J['thigh_l'][2] + (s.J['calf_l'][2] - s.J['thigh_l'][2]) * np.clip(q / people.THIGH, 0, 1); dl = s.wide(y) - np.maximum(rad, .05) * np.abs(w); m = smoothstep(.70, .80, y); d = np.where(l, dl * (1 - m) + np.where(np.abs(w) < 1.7, flank, -.2) * m, d); return d

    def pad(s, P, reg):
        """knee pad: (signed distance, across, along) of a shield round the kneecap"""
        q, th, rad = limb(s.r, 'calf_l', 'foot_l', P); w = np.mod(th + 2 * np.pi, 2 * np.pi) - np.pi; u = w * np.maximum(rad, .04); v = q - .004; hw = polyline(v, (-.085, .040), (-.02, .056), (.10, .038)); a = np.stack([np.abs(u) - hw + .016, np.abs(v) - .088 + .016], 1); d = -(np.linalg.norm(np.maximum(a, 0), axis=1) + np.minimum(a.max(1), 0) - .016); return np.where(reg == CH['leg'], d, -1.), u, v


# ---------------------------------------------------------------- colour, roughness and height of every texel


def emblem(n=192):
    """the boat's round sleeve badge: a small hanging lamp and two waves (drawn here)"""
    from PIL import Image, ImageDraw
    q = 4; m = n * q; im = Image.new('RGB', (m, m), (206, 194, 165)); d = ImageDraw.Draw(im); k = m / 100; ink = (34, 40, 46); e = lambda x0, y0, x1, y1, **a: d.ellipse([x0 * k, y0 * k, x1 * k, y1 * k], **a); p = lambda pts, f: d.polygon([(x * k, y * k) for x, y in pts], fill=f)
    e(2, 2, 98, 98, outline=ink, width=int(5 * k)); e(10, 10, 90, 90, fill=ink); d.arc([42 * k, 15 * k, 58 * k, 31 * k], 180, 360, fill=(206, 194, 165), width=int(3.2 * k)); p([(38, 30), (62, 30), (56, 24), (44, 24)], (206, 194, 165)); p([(40, 33), (60, 33), (64, 56), (36, 56)], (236, 178, 74)); p([(34, 58), (66, 58), (62, 64), (38, 64)], (206, 194, 165))
    for y in (72, 80):
        x = np.linspace(20 if y < 75 else 30, 80 if y < 75 else 70, 60); d.line([(a * k, (y + 2.2 * np.sin(a * .42)) * k) for a in x], fill=(206, 194, 165), width=int(3 * k))
    return srgb2lin(np.asarray(im.resize((n, n), Image.LANCZOS), np.float32) / 255)


def seam(d, y, wide=.0030, step=.0062):
    """a flat stitched seam along the line d = 0, y = distance along it: (coverage, thread amount, height)"""
    c = smoothstep(wide, wide * .72, np.abs(d)); w = np.abs(np.mod(y / step, 1) * 2 - 1); t = c * (.40 + .60 * smoothstep(.25, .75, w)) * smoothstep(wide * .95, wide * .45, np.abs(d)); return c, t, c * .00030 - .0010 * g(np.abs(d) - wide * 1.25, wide * .42) + t * .00030


def shader(r, zones, K, hands, seed):
    """the whole suit: body and gloves share one function so that nothing changes at the borders of the charts"""
    look = LOOK[r['name']]; J = r['J']; nz = Noise(seed + 5, 48); badge = emblem(); base, base2, smooth, thread = col(47, 50, 54), col(40, 43, 47), col(30, 32, 34), col(86, 88, 89); pan, pan2 = col(*look['panel']), col(*look['panel2']); grid = people.canonical()['rest']['hand_l']

    def f(ctx):
        P, N, reg = ctx['P'], ctx['N'], ctx['reg']; n = len(P); x, y, z = P.T; nb, nm, nf, knit = nz(P, 5, 3), nz(P, 26, 3), nz(P, 210, 2), nz(P * [1, .55, 1], 900, 1); torso, arm, leg, hand = (reg == CH[k] for k in ('torso', 'arm', 'leg', 'hand'))
        k0 = K(P, seed); k0 = k0 + np.where(hand, hands(P, seed) if hands else 0, 0); su, tu, _ = limb(r, 'upperarm_l', 'lowerarm_l', P); sf, tf, rf = limb(r, 'lowerarm_l', 'hand_l', P); st, tt, rt = limb(r, 'thigh_l', 'calf_l', P); sc, tc, rc = limb(r, 'calf_l', 'foot_l', P); upper, thigh = sf < 0, sc < 0
        wrap = lambda a: np.mod(a + np.pi, 2 * np.pi) - np.pi; d = zones.panel(P, reg); m = smoothstep(-.0008, .0008, d); c = base * (1 - nb[:, None]) + base2 * nb[:, None]; R = np.full(n, .80); h = np.zeros(n)
        # chest and upper back: smooth neoprene that sheds water
        belly = zones.pit - .035 + .30 * x * x + np.where(z > zones.crest, 0, -.050); ch = np.where(torso, np.minimum(y - belly, -d), -1.); mc = smoothstep(-.0008, .0008, ch); c = c * (1 - mc[:, None]) + smooth * 1.15 * mc[:, None]; R = R - .17 * mc
        # the coloured panel, bleached by years of sun and salt
        fade = np.clip(smoothstep(-.1, 1., N[:, 1]) * .55 + (nm - .5) * .9 + .12, 0, 1)[:, None]; cp = pan * (1 - nb[:, None] * .6) + pan2 * nb[:, None] * .6; cp = cp * (1 - .30 * fade) + (cp * .55 + .16) * .30 * fade; c = c * (1 - m[:, None]) + cp * m[:, None]
        # collar, cuffs: bare smooth rubber
        lo = zones.loop(P); co = np.where(torso, smoothstep(.0310, .0300, lo), 0); glove = np.where(hand, 1., np.where(arm, smoothstep(zones.fore - .0335, zones.fore - .0325, sf), 0)); cuff = np.where(arm, smoothstep(zones.fore - .066, zones.fore - .065, sf) * (1 - glove), 0); ank = np.where(leg, smoothstep(.205, .204, y), 0); rub = np.maximum(np.maximum(co, cuff), ank); c = c * (1 - rub[:, None]) + smooth * rub[:, None]; R = R * (1 - rub) + .56 * rub; h = h - .0004 * rub
        # seams
        lines = [(np.where(rub + glove > .5, 1, d), np.where(torso, y + z * .7, np.where(arm, tu * .05, y))), (np.where(torso, np.where(d < -.004, y - belly, 1), 1), x), (np.where(arm & (glove < .5), wrap(np.where(upper, tu, tf) - np.pi / 2 + .15) * np.where(upper, .05, np.maximum(rf, .02)), 1), np.where(upper, su, sf)), (np.where(leg, wrap(np.where(thigh, tt, tc) + np.pi / 2) * np.where(thigh, np.maximum(rt, .03), np.maximum(rc, .025)), 1), y),
                 (np.where(torso & (d > .004) & (co < .5), z - zones.crest + .012, 1), x), (np.where(torso & (z < 0) & (d < -.006), y - (J['spine_02'][1] - .02 + .35 * x * x), 1), x), (np.where(arm & (glove < .5), sf - zones.fore + .066, 1), tf * .04), (np.where(torso, lo - .0305, 1), x + z), (np.where(leg, y - .2045, 1), tc * .05), (np.where(torso & (np.abs(x) < .06) & (y < .90), x, 1), y + z)]
        sm, th, hs = np.zeros(n), np.zeros(n), np.zeros(n)
        for a, b in lines: p = seam(a, b); sm, th, hs = np.maximum(sm, p[0]), np.maximum(th, p[1]), np.where(np.abs(p[2]) > np.abs(hs), p[2], hs)
        # knee pad: printed rubber bars, rubbed grey
        dp, u, v = zones.pad(P, reg); mp = smoothstep(0, .0012, dp); bar = np.mod(v + np.abs(u) * .55, .0135) / .0135; b = smoothstep(.10, .20, bar) * smoothstep(.90, .80, bar) * smoothstep(.0045, .0065, dp) * smoothstep(.0014, .0024, np.abs(u)); rubbed = np.clip(smoothstep(.052, .0, np.hypot(u, v * .8)) * (.4 + .9 * nm), 0, 1); cpad = col(37, 39, 41)[None] * (1 - .25 * b[:, None]) * (1 - rubbed[:, None] * b[:, None]) + col(92, 92, 90) * (rubbed * b)[:, None]; c = c * (1 - mp[:, None]) + cpad * mp[:, None]; R = R * (1 - mp) + (.62 - .08 * b) * mp; h = h + mp * .0009 + b * mp * .0011; q = seam(dp, u + v, .0026); q2 = seam(dp - .0085, u - v, .0016); k0 = k0 * (1 - .75 * mp)
        for w in (q, q2) if leg.any() else (): sm, th, hs = np.maximum(sm * (1 - mp), w[0]), np.maximum(th * (1 - mp), w[1]), np.where(np.abs(w[2]) > np.abs(hs) * (1 - mp), w[2], hs * (1 - mp))
        # glove: suede-like palm with grip dots, a coloured tab on the back
        if hand.any():
            pl = ctx['palm'] * ctx['thick']; mpal = smoothstep(-.0004, .0004, pl) * hand; e = smoothstep(.35, .60, nz(P + 2.2, 420, 1)); q = (P - J['hand_l']) @ grid; g0 = q[:, 1] / .0050; g1_ = q[:, 2] / .0058 + .5 * (np.floor(g0) % 2); dots = smoothstep(.36, .27, np.hypot((g0 % 1 - .5), (g1_ % 1 - .5) * 1.16)) * mpal * smoothstep(.0020, .0038, pl) * smoothstep(.45, .65, ctx['palm']); cg = col(38, 40, 43)[None] * (1 - mpal[:, None]) + col(66, 66, 65) * (.85 + .3 * e)[:, None] * mpal[:, None]; cg = cg * (1 - .50 * dots[:, None]); g1 = glove; c = c * (1 - g1[:, None]) + cg * g1[:, None]; R = R * (1 - g1) + (.80 - .10 * mpal - .22 * dots) * g1; h = h * (1 - g1) + dots * .00030; q = seam(np.where(hand, pl, 1), y * 1.3 + x, .0013); sm, th, hs = np.maximum(sm * (1 - g1), q[0]), np.maximum(th * (1 - g1), q[1] * .7), np.where(hand, q[2] * .55, hs * (1 - g1))
        elif glove.any(): c = c * (1 - glove[:, None]) + col(38, 40, 43) * glove[:, None]
        # badge on the sleeve
        a0 = wrap(tu + np.pi / 2 - .10) * .058; b0 = su - .098 * zones.scale; Rb = .0235 * zones.scale; q = np.hypot(a0, b0); mb = smoothstep(Rb, Rb - .0008, q) * arm * upper
        if mb.any(): c = c * (1 - mb[:, None]) + people_sample(badge, a0 / Rb, -b0 / Rb) * .92 * mb[:, None]; R = R * (1 - mb) + .72 * mb; h = h + mb * .0007 + .0004 * g(q - Rb, .0012) * arm
        # zip down the back
        zy = J['spine_02'][1] - .045; mz = np.where(torso & (z < zones.crest), smoothstep(.0165, .0155, np.abs(x)) * smoothstep(zy - .012, zy - .010, y), 0); tooth = smoothstep(.0042, .0034, np.abs(x)) * smoothstep(zy - .002, zy, y); per = np.mod(y / .0052 + .25 * np.sign(x), 1); tt_ = tooth * smoothstep(.0, .25, per) * smoothstep(.75, .5, per); cz = col(29, 30, 32) * (1 - tooth[:, None]) + (col(24, 25, 27) * (1 - tt_[:, None]) + col(126, 126, 122) * tt_[:, None]) * tooth[:, None]; c = c * (1 - mz[:, None]) + cz * mz[:, None]; R = R * (1 - mz) + (.74 - .32 * tt_) * mz; h = h * (1 - mz) + mz * (.0006 * tooth + .0010 * tt_ - .0010 * g(np.abs(x) - .0052, .0012)); q = seam(np.where(torso & (z < zones.crest) & (y > zy - .012), np.abs(x) - .0150, 1), y, .0016); sm, th, hs = np.maximum(sm * (1 - mz), q[0]), np.maximum(th * (1 - mz), q[1]), hs * (1 - mz) + q[2]
        # thread, wear, dirt, salt
        c = c * (1 - .34 * sm[:, None]); c = c * (1 - .60 * th[:, None]) + thread * (.75 + .5 * nf)[:, None] * .60 * th[:, None]; h = h + hs + k0
        cav = smoothstep(.0002, -.0030, k0) + .8 * smoothstep(.0001, -.0008, np.where(hand, k0, 1)); ridge = smoothstep(.0004, .0024, k0); worn = np.clip(ridge * .55 + smoothstep(.60, .80, nm) * .45, 0, 1) * (1 - mp) * (1 - .6 * rub); c = c * np.exp((nf - .5) * .22 + (knit - .5) * .16)[:, None]; c = c * (1 - .16 * worn[:, None]) + (c * 1.4 + .012) * .16 * worn[:, None] * 1.35; c = c * (1 - .28 * np.clip(cav, 0, 1))[:, None]
        salt = smoothstep(.55, .85, nz(P + 4.7, 21, 4)) * (1 - glove); c = c * (1 - .045 * salt[:, None]) + col(150, 152, 148) * .045 * salt[:, None]; R = R + (nm - .5) * .10 + .04 * worn; h = h + (knit - .5) * .00016 + (nf - .5) * .00014
        return dict(color=np.clip(c, .003, .9), rough=np.clip(R, .35, .95), hgt=h, ao=1 - .45 * np.clip(cav, 0, 1))
    return f


def people_sample(im, u, v):
    from atlas import sample
    return sample(im, np.stack([np.clip(u * .5 + .5, .002, .998), np.clip(v * .5 + .5, .002, .998)], 1), wrap=False)


def palm_side(r, N):
    """per body vertex: how much the glove faces the palm side (-1 .. 1), and the local half thickness in metres"""
    W = mh.weights()[:13380]; C = people.canonical()['rest']; M = skin.mirror_table()[:13380]; left = r['v'][:13380, 0] >= 0; p, k = np.zeros(13380), np.full(13380, .030)
    for i, n in enumerate(NAMES):
        if n.endswith('_l') and n.startswith(people.FINGERS): p += W[:, i] * (N @ C[n][:, 2]); k -= W[:, i] * .0215
        elif n in ('hand_l', 'lowerarm_l'): p += W[:, i] * (N @ C['hand_l'][:, 0])
    M = np.where(M < 13380, M, np.arange(13380)); return np.where(left, p, p[M]), np.where(left, k, k[M])


# ---------------------------------------------------------------- boots


def foot_frame(r):
    """left foot: origin on the ground under the ankle; columns: outward, up, toward the toes"""
    C = people.canonical()['rest']['foot_l']; J = r['J']; return J['foot_l'] * [1, 0, 1], C


def cut(V, F, o, a, b):
    """points (along a, along b) where a mesh crosses the plane through o spanned by a and b"""
    n = np.cross(a, b); d = (V - o) @ n; out = []
    for i, j in ((0, 1), (1, 2), (2, 0)): p, q = F[:, i], F[:, j]; m = d[p] * d[q] < 0; t = d[p[m]] / (d[p[m]] - d[q[m]]); out.append(V[p[m]] * (1 - t)[:, None] + V[q[m]] * t[:, None])
    x = np.concatenate(out) - o; return np.stack([x @ a, x @ b], 1)


@functools.lru_cache(8)
def boot_rings(k, off=.0048, m=36):
    """closed rings around the left foot in its own frame (outward, up, forward), from the shaft over heel and instep to the toes: a sock drawn over the foot"""
    from scipy.ndimage import gaussian_filter1d; from scipy.spatial import ConvexHull
    r = people.person(k); O, C = foot_frame(r); t = skin.topology(); V = (r['v'][:13380] - O) @ C; F = t['F'][np.isin(t['ch'], [CH['leg'], CH['foot']]) & (t['side'] > 0) & t['keep']]; F = F[(V[F][:, :, 1] < .30).all(1)]; toe = V[np.unique(F)][:, 2].max(); X = np.array([1., 0, 0]); piv = np.array([0, .122, .078]); fr = []
    for y in (.168, .158, .148, .137): fr.append((np.array([0, y, piv[2]]), np.array([0, 0, -1.])))
    for a in np.radians(np.linspace(0, 90, 13)): fr.append((piv, np.array([0, -np.sin(a), -np.cos(a)])))
    fs = np.concatenate([np.linspace(piv[2] + .014, toe - .030, 7), toe - np.array([.021, .014, .008])])
    for f in fs: fr.append((np.array([0, piv[1], f]), np.array([0, -1., 0])))
    al = np.arange(m) / m * 2 * np.pi; R = []
    for o, d in fr:
        q = cut(V, F, o, X, d); q = q[q[:, 1] > 0]; h = q[ConvexHull(q).vertices]; c = (h.min(0) + h.max(0)) / 2; e = ConvexHull(q - c).equations; D = np.stack([np.sin(al), -np.cos(al)], 1); den = D @ e[:, :2].T; rad = np.where(den > 1e-6, (-e[:, 2] + off) / np.maximum(den, 1e-6), 9).min(1); w = np.pad(rad, 6, mode='wrap'); rad = gaussian_filter1d(w, 1.1)[6:-6]; rad = rad - off * .85 * smoothstep(.134, .150, o[1]) * (d[2] < -.99); P2 = c + D * rad[:, None]; R.append(o + X * P2[:, :1] + d * P2[:, 1:])
    R = np.array(R); R[1:-1] = gaussian_filter1d(R, .8, axis=0, mode='nearest')[1:-1]; last = R[-1]; c = last.mean(0); tip = []
    for s, f in ((.90, .0055), (.70, .0095), (.40, .0122), (.10, .0132)): q = c + (last - c) * s; q[:, 2] = last[:, 2].mean() + f; tip.append(q)
    R = np.concatenate([R, tip]); return R, toe


SOLE = .0125                                                                                             # thickness of the rubber sole


def ball_weight(r, f, y=None):
    """how far the toes take a point of the boot along: 0 behind the ball of the foot, 1 at the toes (f = metres in front of the ankle)"""
    b = np.linalg.norm((r['J']['ball_l'] - r['J']['foot_l'])[[0, 2]]); return smoothstep(b - .034, b + .030, f)


def boot_weights(r, Q):
    """Q in the foot frame"""
    y, f = Q[:, 1], Q[:, 2]; W = np.zeros((len(Q), len(NAMES))); ix = NAMES.index; c = smoothstep(.055, .150, y) * smoothstep(.10, .02, f) * .92; b = ball_weight(r, f) * (1 - c); W[:, ix('calf_l')] = c; W[:, ix('ball_l')] = b; W[:, ix('foot_l')] = 1 - b - c; return W


def ring_surface(name, R, W, flip=False):
    k, m = R.shape[:2]; F, UV = [], []; d = lambda A, ax: np.linalg.norm(np.diff(A, axis=ax), axis=2); L = np.concatenate([[0], np.cumsum(np.concatenate([d(R, 1), np.linalg.norm(R[:, :1] - R[:, -1:], axis=2)], 1).mean(0))]); D = np.concatenate([[0], np.cumsum(d(R, 0).mean(1))])
    for j in range(k - 1):
        for i in range(m):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; ix = [(a % m) + b * m for a, b in q]; u = [(L[a], D[b]) for a, b in q]; F += [[ix[0], ix[1], ix[2]], [ix[0], ix[2], ix[3]]]; UV += [[u[0], u[1], u[2]], [u[0], u[2], u[3]]]
    p = Part(name, R.reshape(-1, 3), F, UV, W); c = R.mean(1).repeat(m, 0)
    if ((p.nrm() * (p.P - c)).sum(1)).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
    return p


def low_rings(k):
    """the sock of boot_rings, filled out near the ground so that it meets the sole without an undercut"""
    R, toe = boot_rings(k); R = R.copy(); c = R.mean(1, keepdims=True); d = (R - c) * [1, 0, 1]; d = unit(d) * np.clip(np.linalg.norm(d, axis=2, keepdims=True) / .02, 0, 1); low = np.clip(1 - R[..., 1] / .040, 0, 1) ** 1.5; R = R + d * (low * .0085)[..., None]; R[..., 1] = np.maximum(R[..., 1], SOLE - .005); return R, toe


def sole_outline(k, grow=.0022, n=19):
    """rows across the sole: (forward, inner edge, outer edge)"""
    from scipy.ndimage import gaussian_filter1d; from scipy.spatial import ConvexHull
    R, toe = low_rings(k); P = R.reshape(-1, 3); P = P[P[:, 1] < .030]; lo, hi = P[:, 2].min() - grow, P[:, 2].max() + grow; fs = np.linspace(lo, hi, 81); a, b, h0, h1 = [], [], [], []
    h = P[:, [0, 2]][ConvexHull(P[:, [0, 2]]).vertices]; h = h + unit(h - h.mean(0)) * grow; e = ConvexHull(h).equations
    for f in fs: n0, c = e[:, 0], -(e[:, 1] * f + e[:, 2]); up, dn = n0 > 1e-6, n0 < -1e-6; h0.append((c[dn] / n0[dn]).max()); h1.append((c[up] / n0[up]).min()); q = P[np.abs(P[:, 2] - f) < .009][:, 0]; a.append(q.min() - grow if len(q) else np.nan); b.append(q.max() + grow if len(q) else np.nan)
    a, b, h0, h1 = (np.array(v) for v in (a, b, h0, h1)); ok = ~np.isnan(a); a, b = np.interp(fs, fs[ok], a[ok]), np.interp(fs, fs[ok], b[ok]); a, b = gaussian_filter1d(a, 2.5, mode='nearest'), gaussian_filter1d(b, 2.5, mode='nearest'); t = (fs - lo) / (hi - lo); e = np.clip(smoothstep(.10, .24, t) * smoothstep(.90, .72, t), 0, 1); a, b = np.maximum(h0 * (1 - e) + a * e, h0), np.minimum(h1 * (1 - e) + b * e, h1); mid = (a + b) / 2; a, b = np.minimum(a, mid), np.maximum(b, mid)
    t = (1 - np.cos(np.linspace(0, np.pi, n))) / 2; f = lo + (hi - lo) * t; return f, np.interp(f, fs, a), np.interp(f, fs, b)


def mirrored(p):
    """add the right-hand copy: same texels, painted from the left"""
    if not hasattr(p, 'charts'): p.charts = geom.metric_charts(p, 700.)
    q = p.copy(); q.P = p.P * [-1, 1, 1]; q.F = p.F[:, ::-1]; q.UV = p.UV[:, ::-1]; q.N = p.nrm() * [-1, 1, 1]; W = np.zeros_like(p.W)
    for i, n in enumerate(NAMES): W[:, NAMES.index(people.other(n))] += p.W[:, i]
    q.W = W; o = geom.merge([p, q], p.name); o.side = np.r_[np.ones(len(p.F)), -np.ones(len(p.F))]; o.mirror = np.ones(len(o.F), bool)
    if hasattr(p, 'charts'): o.charts = np.concatenate([p.charts, p.charts[:, ::-1]])
    if hasattr(p, 'attr'): o.attr = {a: np.r_[b, b] for a, b in p.attr.items()}
    for a in ('mpp', 'lodw', 'dens', 'shader', 'lod'):
        if hasattr(p, a): setattr(o, a, getattr(p, a))
    return o


def boots(r):
    """neoprene ankle boots with a rubber sole, toe cap and heel"""
    k = r['name']; O, C = foot_frame(r); R, toe = low_rings(k); Q = R.reshape(-1, 3); up = ring_surface('boot', R, boot_weights(r, Q)); q0 = up.P.copy(); up.P = O + up.P @ C.T; up.N = None; up.attr = dict(fx=q0[:, 0], fy=q0[:, 1], fz=q0[:, 2])
    f, a, b = sole_outline(k); loop = np.concatenate([np.stack([b, 0 * f, f], 1), np.stack([a, 0 * f, f], 1)[-2:0:-1]]); base = np.zeros((len(loop), len(NAMES))); bw = ball_weight(r, loop[:, 2]); base[:, NAMES.index('ball_l')] = bw; base[:, NAMES.index('foot_l')] = 1 - bw
    side = geom.band('sole', loop, base, np.array([0, 1., 0]), [(.0016, -.0012), (.0034, .0006), (.0060, .0010), (SOLE - .0014, .0009), (SOLE + .0006, -.0004), (SOLE + .0012, -.0030), (SOLE - .0010, -.0190)]); q0 = side.P.copy(); side.P = O + side.P @ C.T; side.N = None; side.attr = dict(fx=q0[:, 0], fy=q0[:, 1], fz=q0[:, 2])
    n = len(f); V = np.concatenate([np.stack([a + .0012, 0 * f, f], 1), np.stack([(a + b) / 2, 0 * f, f], 1), np.stack([b - .0012, 0 * f, f], 1)]); V[:, 1] = 0; V[:, 2] = np.clip(V[:, 2], f[0] + .0012, f[-1] - .0012); rim = V.copy(); F = []
    for j in range(n - 1):
        for c in (0, 1): i0, i1 = c * n + j, (c + 1) * n + j; F += [[i0, i1, i1 + 1], [i0, i1 + 1, i0 + 1]]
    F = np.array(F); keep = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) > 1e-9; F = F[keep]; W = np.zeros((len(V), len(NAMES))); bw = ball_weight(r, V[:, 2]); W[:, NAMES.index('ball_l')] = bw; W[:, NAMES.index('foot_l')] = 1 - bw; bot = Part('tread', V, F, V[F][:, :, [0, 2]], W); nn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if nn[:, 1].mean() > 0: bot.F = bot.F[:, ::-1]; bot.UV = bot.UV[:, ::-1]
    # the edge of the tread is the lowest ring of the wall
    bot.N = np.tile([0, -1., 0], (len(V), 1)); bot.attr = dict(fx=V[:, 0], fy=V[:, 1], fz=V[:, 2]); bot.P = O + V @ C.T + [0, .0016, 0]; out = []
    for p, d in ((up, .85), (side, .8), (bot, .62)): p.mpp = d; out.append(mirrored(p))
    return out, toe


# ---------------------------------------------------------------- collar, hems, straps, cord


def on_skin(tree, N, F, V, q, off):
    """points q dropped on a mesh and lifted by off along its smooth normal; also returns (face, barycentrics)"""
    out, idx, bar = np.zeros_like(q), np.zeros(len(q), int), np.zeros((len(q), 3))
    for i, x in enumerate(q):
        c, _, f, _ = tree.find_nearest(x); c = np.array(c); t = V[F[f]]; e0, e1, e2 = t[1] - t[0], t[2] - t[0], c - t[0]; d00, d01, d11, d20, d21 = e0 @ e0, e0 @ e1, e1 @ e1, e2 @ e0, e2 @ e1; k = d00 * d11 - d01 * d01 + 1e-20; b1, b2 = (d11 * d20 - d01 * d21) / k, (d00 * d21 - d01 * d20) / k; b = np.array([1 - b1 - b2, b1, b2]); n = unit(b @ N[F[f]]); out[i] = c + n * off[i]; idx[i] = f; bar[i] = b
    return out, idx, bar


def collar(r, tree, body, over):
    """soft rubber neck seal: stands on the suit, runs up the neck and rolls in"""
    from scipy.ndimage import gaussian_filter1d
    A, h = neck_plane(r); J = r['J']; o = J['neck_01'] + A * (h - J['neck_01'] @ A) + unit(np.cross([1., 0, 0], A)) * .02; P0 = around(body.P, body.F, o, A, 48, .13); rows, W = [], []; prof = [(-.0196, -.0034), (-.0200, .0014), (-.0188, .0027), (-.0080, .0030), (.0030, .0066), (.0090, .0062), (.0118, .0046), (.0120, .0024), (.0090, .0006), (.0010, .0002)]; ot = geom.bvh([over])
    for a, b in prof: m = over if a < 0 else body; q, f, w = on_skin(ot if a < 0 else tree, m.nrm(), m.F, m.P, P0 + A * a, np.full(48, b)); q = gaussian_filter1d(q, 1., axis=0, mode='wrap'); rows.append(q); W.append((m.W[m.F[f]] * w[..., None]).sum(1))
    p = ring_surface('collar', np.array(rows), np.concatenate(W)); p.attr = dict(up=np.repeat([a for a, _ in prof], 48)); nz = Noise(77, 48)

    def f(ctx):
        P, u = ctx['P'], ctx['up']; n = nz(P, 40, 3); k = seam(u - .0095, P[:, 0] * 1.3 + P[:, 2], .0011); c = col(30, 32, 34) * np.exp((n - .5) * .3)[:, None]; tab = (P[:, 2] < J['neck_01'][2]) * smoothstep(.019, .018, np.abs(P[:, 0])); c = c * (1 - .25 * tab[:, None]); c = c * (1 - .5 * k[1][:, None]) + col(92, 93, 92) * .5 * k[1][:, None]; return dict(color=c, rough=np.clip(.55 + (n - .5) * .12 + .12 * tab, .3, 1), hgt=k[2] * .7 + tab * .0006)
    p.shader = f; p.mpp = .75; p.lodw = 1.25; return p


def around(P, F, o, ax, n=40, reach=.09):
    """evenly spaced points where a limb is cut at right angles to its axis"""
    from scipy.spatial import ConvexHull
    u = unit(np.cross(ax, [0, 0, 1.])); w = np.cross(ax, u); q = cut(P, F, o, u, w); q = q[np.linalg.norm(q, axis=1) < reach]; h = q[ConvexHull(q).vertices]; return geom.resample_loop(o + u * h[:, :1] + w * h[:, 1:], n)[0]


def near_weights(P, W, q, k=4):
    from scipy.spatial import cKDTree
    d, i = cKDTree(P).query(q, k); w = 1 / np.maximum(d, 1e-5); w /= w.sum(1, keepdims=True); return (W[i] * w[..., None]).sum(1)


def strip(name, C, S, Nn, w, t, W):
    """flat ribbon along points C: S = sideways, Nn = away from the body, w half width, t thickness"""
    R = np.stack([C - S * w, C - S * w * .86 + Nn * t, C + S * w * .86 + Nn * t, C + S * w], 1); k = len(C); F, UV = [], []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); x = np.array([0, w * .15 + t, w * 1.87 + t, w * 2 + 2 * t])
    for j in range(k - 1):
        for i in range(3): a, b, c, d = j * 4 + i, j * 4 + i + 1, j * 4 + i + 5, j * 4 + i + 4; u = [(x[i], L[j]), (x[i + 1], L[j]), (x[i + 1], L[j + 1]), (x[i], L[j + 1])]; F += [[a, b, c], [a, c, d]]; UV += [[u[0], u[1], u[2]], [u[0], u[2], u[3]]]
    p = Part(name, R.reshape(-1, 3), F, UV, np.repeat(W, 4, 0)); nn = p.nrm().reshape(k, 4, 3)[:, 1:3].mean(1)
    if (nn * Nn).sum(1).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
    return p


def rubber(c0, c1, rough=.6, seed=0, edge=None):
    nz = Noise(seed + 31, 48)

    def f(ctx):
        P = ctx['P']; n, m = nz(P, 34, 3), nz(P, 520, 2); return dict(color=(col(*c0) * (1 - n[:, None]) + col(*c1) * n[:, None]) * np.exp((m - .5) * .30)[:, None], rough=np.clip(rough + (n - .5) * .16, .3, 1), hgt=(m - .5) * .00018)
    return f


def boot_shader(r, toe, seed):
    look = LOOK[r['name']]; nz = Noise(seed + 41, 48); pan = col(*look['panel'])

    def f(ctx):
        x, y, z, P = ctx['fx'], ctx['fy'], ctx['fz'], ctx['P']; nb, nm, nf, knit = nz(P, 6, 3), nz(P, 30, 3), nz(P, 230, 2), nz(P, 900, 1); c = col(44, 47, 51) * (1 - nb[:, None]) + col(37, 40, 44) * nb[:, None]; R = np.full(len(P), .80); h = (knit - .5) * .00016
        # rubber: toe cap, heel counter and a rand all round
        cap = z - (toe - .046 + .010 * np.cos(x * 40)) - .55 * np.maximum(y - .02, 0); heel = np.minimum(-.004 - z - .25 * np.maximum(y - .03, 0), .058 - y); rand = .0245 + .003 * np.sin(z * 34) - y; d = np.maximum(np.maximum(np.minimum(cap, .062 - y), heel), rand); m = smoothstep(-.0005, .0005, d); rib = smoothstep(.25, .45, np.mod(np.where(d > rand + .001, y * 1. + z * .35, y) / .0062, 1)) * smoothstep(1., .8, np.mod(np.where(d > rand + .001, y * 1. + z * .35, y) / .0062, 1)) * smoothstep(.002, .004, d); cr = col(30, 31, 32) * (1 + .35 * rib)[:, None]; c = c * (1 - m[:, None]) + cr * m[:, None]; R = R * (1 - m) + (.62 - .06 * rib) * m; h = h + m * .0009 + rib * m * .0006
        sm = [seam(np.where(d < -.0015, x * np.where(z > .05, 1, 9), 1), z + y, .0022), seam(np.where(d < -.001, np.where(z < .02, y - .098 - z * .5, 1), 1), x + z, .0020), seam(d + .0022, x * 1.3 + z + y, .0012)]
        for a, t, q in sm: c = c * (1 - .3 * a[:, None]) * (1 - .55 * t[:, None]) + col(104, 105, 104) * .55 * t[:, None]; h = h + q
        # inner side: a short zip, and a coloured pull loop at the heel
        zz = np.abs(z - .004 - (y - .09) * .25); zm = smoothstep(.0068, .0062, zz) * (x < 0) * smoothstep(.040, .043, y) * (1 - m); t = zm * smoothstep(.0024, .0018, zz) * smoothstep(0, .3, np.mod(y / .0052, 1)) * smoothstep(.75, .5, np.mod(y / .0052, 1)); c = c * (1 - zm[:, None]) + (col(24, 25, 26) * (1 - t[:, None]) + col(118, 118, 114) * t[:, None]) * zm[:, None]; h = h * (1 - zm) + zm * (.0004 + .0008 * t)
        lp = smoothstep(.0068, .0062, np.abs(x)) * (z < -.01) * smoothstep(.066, .068, y) * smoothstep(.128, .126, y); c = c * (1 - lp[:, None]) + pan * .8 * lp[:, None]; h = h + lp * .0010
        # creases across the instep and round the ankle
        k = 0
        for o, a, w in ((.110, .0016, .0050), (.098, .0022, .0046), (.086, .0014, .0050)): k = k - a * g(np.hypot(y - .030 - .42 * (.16 - z), 0) - (o - .098) - .0035 * np.sin(x * 55), w) * smoothstep(.02, .05, z) * smoothstep(.15, .12, z) * smoothstep(.05, .02, np.abs(x))
        for o, a in ((.118, .0015), (.104, .0019), (.131, .0013)): k = k - a * g(y - o - .004 * np.sin(np.arctan2(x, z) * 2 + o * 90), .0040) * smoothstep(.045, .0, z)
        k = k * (1 - m); cav = smoothstep(.0, -.0018, k); worn = smoothstep(.55, .8, nm) * .5 + smoothstep(.02, .0, np.abs(d)) * m * nm * .6; c = c * np.exp((nf - .5) * .22 + (knit - .5) * .14)[:, None] * (1 - .25 * cav[:, None]); c = c * (1 - .18 * worn[:, None]) + (c * 1.5 + .015) * .18 * worn[:, None]; return dict(color=np.clip(c, .003, .9), rough=np.clip(R + (nm - .5) * .1, .35, .95), hgt=h + k + (nf - .5) * .00012, ao=1 - .4 * cav)
    return f


def sole_shader(r, seed):
    look = LOOK[r['name']]; nz = Noise(seed + 43, 48); pan = col(*look['panel'])

    def f(ctx):
        x, y, z, P = ctx['fx'], ctx['fy'], ctx['fz'], ctx['P']; n, m = nz(P, 40, 3), nz(P, 420, 2); c = col(33, 33, 34) * np.exp((n - .5) * .5 + (m - .5) * .3)[:, None]; bottom = y < .0008; line = np.where(bottom, 0, smoothstep(.0011, .0007, np.abs(y - .0088))); c = c * (1 - line[:, None]) + pan * .85 * line[:, None]
        # tread: chevrons under the ball and the heel, a smooth bridge between
        q = np.mod(z + np.abs(x) * .7, .0125) / .0125; tr = smoothstep(.06, .16, q) * smoothstep(.72, .62, q); br = smoothstep(.052, .058, z) * smoothstep(.098, .092, z); tr = np.where(bottom, tr * (1 - br) + .55 * br, 0); c = np.where(bottom[:, None], c * (.55 + .75 * tr)[:, None] + col(118, 110, 96) * (.10 * tr * n)[:, None], c); return dict(color=np.clip(c, .003, .9), rough=np.clip(.70 + (n - .5) * .2, .4, 1), hgt=np.where(bottom, tr * .0022, (m - .5) * .0002))
    return f


# ---------------------------------------------------------------- everything together


def dress(r):
    """all parts of the diver except the head, ready for the shared atlas"""
    k = r['name']; seed = LOOK[k]['seed']; J = r['J']; P, N, B0 = shell(r); t = skin.topology(); W = mh.weights()[:13380]; ch = t['ch']; s = t['keep'] & np.isin(ch, [1, 2, 3, 4]); full = Part('suit', P, t['F'][s], t['UV'][s], W, ch[s]); tree = geom.bvh([full]); Z = Zones(r, P); K = crease_set(r, tree, seed); H = hand_creases(r, tree)
    # the gauntlet of the glove lies over the sleeve
    lift = np.zeros(13380); axf = {}
    for q, sg in (('_l', 1), ('_r', -1)): axf[q] = unit(J['hand' + q] - J['lowerarm' + q]); a = (P - J['lowerarm' + q]) @ axf[q]; arm = W[:, bone('lowerarm' + q, 'hand' + q)].sum(1) > .5; lift += arm * smoothstep(Z.fore - .036, Z.fore - .030, a) * smoothstep(Z.fore + .035, Z.fore, a) * .0014
    full.P = full.P + geom.normals(P, full.F) * lift[:, None]; full.N = None; pa, th = palm_side(r, full.nrm()); full.attr = dict(palm=pa, thick=th); u = t['MUV'][s]; full.charts = np.zeros_like(u); full.side = t['side'][s]
    for c, d in ((1, 'torso'), (2, 'arm'), (3, 'hand'), (4, 'leg')):
        m = full.reg == c; x = full.P[full.F[m]]; area = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1).sum(); q = u[m]; ua = np.abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 2, 0] - q[:, 0, 0]) * (q[:, 1, 1] - q[:, 0, 1])).sum(); full.charts[m] = q * DENS[d] * np.sqrt(area / ua) + c * 9000
    # trouser legs end over the boots
    HEM = .146; body = clip_keep(full, HEM - full.P[:, 1], full.reg == CH['leg']); body = clip_keep(body, body.P @ Z.ax - Z.high + .0155, body.reg == CH['torso']); body.shader = shader(r, Z, K, H, seed); body.mirror = body.reg != CH['torso']; out = [body]; lp = geom.loops(body.F); top = max(lp, key=lambda l: body.P[l][:, 1].mean())
    skin_all = Part('skin', B0, t['F'][t['keep'] & (ch != CH['mouth'])], t['UV'][t['keep'] & (ch != CH['mouth'])], W); nk = skin_all.keep((np.abs((skin_all.P @ Z.ax - Z.high)[skin_all.F]) < .06).all(1) & (np.abs(skin_all.P[skin_all.F][:, :, 0]) < .14).all(1)); out.append(collar(r, geom.bvh([nk]), nk, body))
    leg = [l for l in lp if body.P[l][:, 1].max() < HEM + .01 and body.P[l][:, 0].mean() > 0]; l = max(leg, key=len); h = geom.band('hem', body.P[l], body.W[l], np.array([0, 1., 0]), [(.0040, -.0046), (-.0010, -.0040), (-.0021, -.0016), (-.0015, .0012), (.0006, .0024), (.0056, .0022), (.0074, .0008), (.0078, -.0030)], n=36); h.shader = rubber((30, 32, 34), (36, 38, 40), .56, seed); h.mpp = .8; h.lodw = .8; out.append(mirrored(h))
    LF = body.F[(body.reg == CH['arm'])]; LF = LF[(body.P[LF][:, :, 0] > 0).all(1)]; o = J['lowerarm_l'] + axf['_l'] * (Z.fore - .034); L = around(body.P, LF, o, axf['_l']); w = near_weights(body.P, body.W, L); e = geom.band('cuff', L, w, axf['_l'], [(.0012, -.0030), (-.0010, -.0006), (-.0014, .0018), (.0004, .0027), (.0052, .0026), (.0070, .0014), (.0074, -.0024)]); e.shader = rubber((36, 38, 41), (30, 32, 35), .72, seed + 1); e.mpp = 1.2; out.append(mirrored(e))
    HF = body.F[np.isin(body.reg, [CH['arm'], CH['hand']])]; HF = HF[(body.P[HF][:, :, 0] > 0).all(1)]; o = J['lowerarm_l'] + axf['_l'] * (Z.fore - .013); L = around(body.P, HF, o, axf['_l'], reach=.06); w = near_weights(body.P, body.W, L); b = geom.band('strap', L, w, axf['_l'], [(-.0100, -.0026), (-.0098, .0008), (-.0084, .0018), (.0084, .0018), (.0098, .0008), (.0100, -.0026)]); pan = LOOK[k]['panel']; b.attr = dict(across=np.repeat([-1, -.98, -.84, .84, .98, 1.], len(L))); C = people.canonical()['rest']['hand_l']; b.shader = strap_shader(o, C, pan, seed); b.mpp = 1.7; out.append(mirrored(b))
    bt, toe = boots(r); bt[0].shader = boot_shader(r, toe, seed); bt[1].shader = bt[2].shader = sole_shader(r, seed); out += bt
    # zip slider and pull cord
    y1 = body.P[top][:, 1].min() - .012; yy = np.linspace(y1, y1 - .270, 16); xx = .004 + .010 * np.sin((y1 - yy) * 14) * smoothstep(0, .1, y1 - yy); Q = np.array([[a, b, -.5] for a, b in zip(xx, yy)]); hit = np.array([np.array(tree.ray_cast(q, (0, 0, 1.), 1.)[0]) for q in Q]); from scipy.ndimage import gaussian_filter1d; hit[:, 2] = np.minimum(gaussian_filter1d(hit[:, 2], 1.5, mode='nearest'), hit[:, 2]) - .0010; T = unit(np.gradient(hit, axis=0)); S = unit(np.cross(T, [0, 0, -1.])); nn = unit(np.cross(S, T)); nn *= np.sign(-nn[:, 2:3]); w = near_weights(P, W, hit); c = strip('cord', hit, S, nn, .0062, .0018, w); c.shader = rubber(LOOK[k]['panel2'], LOOK[k]['panel'], .8, seed + 3); c.mpp = .8; c.lodw = 1.; out.append(c)
    s2 = strip('slider', hit[0] + np.linspace(.006, -.014, 3)[:, None] * [0, 1, 0] + np.array([0, 0, -.0012]), np.tile(S[:1], (3, 1)), np.tile(nn[:1], (3, 1)), .0055, .0042, np.tile(w[:1], (3, 1))); s2.shader = rubber((120, 120, 116), (96, 96, 92), .45, seed + 4); s2.mpp = 1.3; out.append(s2); return out, dict(shell=P, zones=Z, toe=toe)


def strap_shader(o, C, pan, seed):
    nz = Noise(seed + 47, 48)

    def f(ctx):
        P, a = ctx['P'], ctx['across']; q = (P - o) @ C; n, m = nz(P, 60, 3), nz(P, 900, 1); back = q[:, 0] < 0; tab = back * smoothstep(-.012, -.011, q[:, 2]) * smoothstep(.016, .015, q[:, 2]); c = col(33, 35, 37) * np.exp((n - .5) * .4 + (m - .5) * .35)[:, None]; c = c * (1 - tab[:, None]) + col(*pan) * .72 * np.exp((m - .5) * .3)[:, None] * tab[:, None]; lip = g(q[:, 2] - .0155, .0012) * back; return dict(color=c, rough=np.full(len(P), .82), hgt=(m - .5) * .0004 + tab * .0008 - lip * .0006)
    return f


def clip_keep(p, d, faces):
    """Part.clip that also carries charts, sides and per-vertex values through the cut"""
    q = p.copy(); attr = getattr(p, 'attr', {}); names = list(attr); q.W = np.concatenate([p.W] + [attr[a][:, None] for a in names], 1); q.reg = np.arange(len(p.F)); q.UV = np.concatenate([p.UV, p.charts], -1); o = q.clip(d, faces); src = o.reg; o.charts, o.UV = o.UV[..., 2:], o.UV[..., :2]; o.attr = {a: o.W[:, p.W.shape[1] + i] for i, a in enumerate(names)}; o.W = o.W[:, :p.W.shape[1]]; o.reg = p.reg[src]; o.side = p.side[src]; return o
