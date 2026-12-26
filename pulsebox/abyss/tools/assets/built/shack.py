# shack: the player's beach shack. Room 5 x 4 m, floor 0.7 m up on posts, 1.6 m porch in front (+Z) under rusty iron, thatched gable roof.
import sys
import numpy as np
from kit import *
from carpentry import *
import ph

FY = .70; TAN = np.tan(np.radians(40)); PL = 3.16; base = lambda z: PL + (2.05 - abs(z)) * TAN      # floor height, roof plane under the thatch
DOOR = (-1.45, -.45, FY + 2.10); WIN = (.85, 1.85, FY + .92, FY + 1.78); SIDE = (-.35, .55, FY + .92, FY + 1.78)
SEA, WHITE, SAND = (.50, .74, .72), (.92, .92, .90), (1., .93, .80)

def door(R):
    """hinge line at the origin, leaf along +X, outside face +Z"""
    s = Yard(R, 0, 77); w, h = 1.0 - .02, 2.10 - .035; s.shutter((.008, .02, 0), (1, 0, 0), UP, w, h, SEA, ledges=3, n=5)
    a, b = np.array([.07, .37, -.030]), np.array([w - .07, 1.10, -.030]); T = unit(b - a); s.board(a, b, .10, .022, (0, 0, -1), 'paint_b', 1, .004, s.tint(.8, .95, SEA), crook=0, twist=0); a, b = a + UP * .86, b + UP * .84; s.board(a, b, .10, .022, (0, 0, -1), 'paint_b', 1, .004, s.tint(.8, .95, SEA), crook=0, twist=0)
    I = R['iron_row']
    for sg in (1, -1): z = .013 if sg > 0 else -.013; pole(s.g, [(w - .09, .98, z), (w - .09, 1.0, z + sg * .045), (w - .09, 1.09, z + sg * .055), (w - .09, 1.18, z + sg * .045), (w - .09, 1.20, z)], [.007, .008, .009, .008, .007], 6, I, 'timber', I.u0 + .02); [s.nail((w - .09, y, z), (0, 0, sg), .014, 'iron', 7) for y in (.975, 1.205)]
    a = bake_ao(s.g, occluder([s.g]), 32, .5, 1., .3); apply_ao(s.g, a, .8); return s.g

def build(L, R):
    s = Yard(R, L, 12); g = s.g; r = s.rng; hi = L == 0; odd = ((.10, 'paint_b', SEA), (.10, 'paint_b', WHITE))
    # ---- posts, bearers and floor
    zs = (-1.95, 0, 2.05, 3.55); xs = (-2.45, -.82, .82, 2.45)
    if L < 2:
        for z in zs:
            for x in xs: s.pole([(x + r.normal(0, .02), -.55, z), (x, FY - .19, z)], (.105, .092), 'pole', 9, 2, 'b', s.tint(.62, .8))
            s.pole([(-2.72, FY - .115, z), (2.72, FY - .115, z)], .075, 'pole', 8, 4, 'ab', s.tint(.6, .75))
        if hi:
            for x in np.linspace(-2.5, 2.5, 6): s.beam((x, FY - .055, -2.12), (x, FY - .055, 3.66), .06, .05, UP, 'beam', 1, s.tint(.6, .75))
    else:
        for z in (-1.95, 3.55):
            for x in (-2.45, 2.45): s.pole([(x, -.5, z), (x, FY - .1, z)], .1, 'pole')
    if hi:
        z = -2.09
        while z < 3.70:
            w = min(r.uniform(.15, .185), 3.725 - z); porch = z > 2.05; x0, x1 = (-2.62, 2.62) if porch else (-2.56, 2.56); cut = r.uniform(-1.6, 1.6); last = z + w > 3.70; c0 = np.array([1, .985, .95]) * (.96 if porch else .9)
            for a, b in ((x0 + (r.normal(0, .02) if porch else 0), cut - .002), (cut + .002, x1 + (r.normal(0, .02) if porch else 0))): s.board((a, FY - .015 + r.normal(0, .0012), z + w / 2), (b, FY - .015 + r.normal(0, .0012), z + w / 2), w - .005, .03, UP, 'floor', 2, .004, s.tint(.84, 1., c0), faces='ts' if last else 't', caps=('a' if a == x0 else 'ab') if porch else '', crook=.002, twist=.5)
            plank(g, (x0, FY - .031, z + w / 2), (x1, FY - .031, z + w / 2), w, .002, UP, R['plank_b'], 'timber', 0, 1, r.random(), faces='b', caps='', C=np.ones(3) * .55); z += w
    else:
        n = 14 if L == 1 else 5
        for i in range(n): w = 5.80 / n; z = -2.09 + (i + .5) * w; plank(g, (-2.6, FY - .015, z), (2.6, FY - .015, z), w, .03, UP, R['floor'], 'timber', 0, 1, r.random(), faces='tbs' if i in (0, n - 1) else 'tb', caps='ab' if L == 1 else '', C=s.tint(.85, .96))
    if L < 2: D = R['dark']; P = np.array([[[-2.5, FY - .029, z], [2.5, FY - .029, z]] for z in (-2.02, 3.66)]); g.grid(P, np.broadcast_to(D.uv(.5, .5), (2, 2, 2)), 'timber', N=np.broadcast_to(UP, P.shape), flip=True, tag='dark')
    # ---- walls
    hd = (DOOR[0] + 2.58, DOOR[1] + 2.58, 0, DOOR[2]); hw = (WIN[0] + 2.58, WIN[1] + 2.58, WIN[2], WIN[3]); hs = (SIDE[0] + 2.05, SIDE[1] + 2.05, SIDE[2], SIDE[3]); top = 3.075; yb = FY - .13
    s.wall((-2.58, 2.071), (2.58, 2.071), yb + .06, top, (0, 1), (hd, hw), odd=odd); s.wall((2.58, -2.071), (-2.58, -2.071), yb, top, (0, -1), odd=odd)
    s.wall((2.571, -2.05), (2.571, 2.05), yb, top, (1, 0), (hs,), odd=odd); s.wall((-2.571, 2.05), (-2.571, -2.05), yb, top, (-1, 0), odd=odd)
    for x in (2.571, -2.571):   # gables, lapped over the wall below
        if L < 2: s.wall((x + .022 * np.sign(x), -2.02), (x + .022 * np.sign(x), 2.02), top - .07, 0, (np.sign(x), 0), top=lambda q: base(q - 2.02) - .03, rows=('plank_b', 'plank_a'), seg=0, c0=(.96, .96, .96), wr=(.16, .22))
        else: P = np.array([[x, top - .05, -2.02], [x, top - .05, 2.02], [x, base(0) - .03, 0]]); ro = R['plank_b']; fan(g, P, (np.sign(x), 0, 0), [[0, ro.v0], [1, ro.v0], [.5, ro.v1]], 'timber', np.ones(3) * .8)
    if L < 2:   # corner boards
        for sx in (-1, 1):
            for sz in (-1, 1): s.board((sx * 2.545, yb + .02, sz * 2.094), (sx * 2.545, top - .06, sz * 2.094), .11, .022, (0, 0, sz), 'plank_b', 2, .004); s.board((sx * 2.593, yb + .02, sz * 2.05), (sx * 2.593, top - .07, sz * 2.05), .11, .022, (sx, 0, 0), 'plank_b', 2, .004)
    if L < 2:   # frame seen from inside
        Pz = [(-2.50, -2.0), (2.50, -2.0), (-2.50, 2.0), (2.50, 2.0), (DOOR[0] - .055, 2.0), (DOOR[1] + .055, 2.0), (WIN[0] - .05, 2.0), (WIN[1] + .05, 2.0), (2.50, SIDE[0] - .05), (2.50, SIDE[1] + .05), (-2.50, 0), (-.85, -2.0), (.85, -2.0)]
        for x, z in Pz: s.beam((x, FY, z), (x, 3.02, z), .095, .095, (0, 0, 1) if abs(z) > 1.9 else (1, 0, 0), 'beam', 2, s.tint(.78, .95), faces='tbs', caps='')
        for a, b in (((-2.55, 3.07, -2.0), (2.55, 3.07, -2.0)), ((-2.55, 3.07, 2.0), (2.55, 3.07, 2.0)), ((-2.50, 3.07, -2.0), (-2.50, 3.07, 2.0)), ((2.50, 3.07, -2.0), (2.50, 3.07, 2.0))): s.beam(a, b, .10, .11, UP, 'beam', 3)
        for a, b, u in (((-2.45, FY + 1.05, -2.02), (2.45, FY + 1.05, -2.02), (0, 0, 1)), ((-2.52, FY + 1.05, -1.95), (-2.52, FY + 1.05, 1.95), (1, 0, 0)), ((-.4, FY + .88, 2.02), (2.45, FY + .88, 2.02), (0, 0, -1)), ((2.52, FY + .88, -1.95), (2.52, FY + .88, 1.95), (-1, 0, 0)), ((DOOR[0], DOOR[2] + .05, 2.02), (DOOR[1], DOOR[2] + .05, 2.02), (0, 0, -1))): s.beam(a, b, .085, .05, u, 'beam', 3 if hi else 1, faces='tbs', caps='')
        for x in (-1.25, 0., 1.25): s.pole([(x, 3.15, -2.08), (x, 3.15, 2.08)], .055, 'pole', 8, 4)
        s.pole([(-2.98, base(0) - .055, 0), (2.98, base(0) - .055, 0)], .05, 'pole', 8, 4)
        for x in (np.linspace(-2.92, 2.92, 8) if hi else np.linspace(-2.92, 2.92, 4)):
            for sg, ze in ((1, 2.10), (-1, -2.60)): s.pole([(x, base(ze) - .035, ze), (x, base(0) - .02, sg * .03)], (.036, .03), 'pole', 7, 3, 'a')
        if hi:
            for sg, ze in ((1, 2.0), (-1, 2.5)):
                for z in np.linspace(.25, ze, 6): s.pole([(-2.96, base(z) + .012, sg * z), (2.96, base(z) + .012, sg * z)], .015, 'bamboo', 5, 3, 'ab', bend=.008)
            for x in (-1.25, 0., 1.25): s.lash((x, 3.15, 2.0), (1, 0, 0.2), .07, .05); s.lash((x, base(0) - .055, 0), (1, 0, 0), .052, .06)
    # ---- roofs
    s.thatch((0, base(2.14), 2.14), (0, base(0) + .02, 0), (1, 0, 0), 3.02, n=8, fringe=0); s.thatch((0, base(2.62), -2.62), (0, base(0) + .02, 0), (1, 0, 0), 3.02, n=9, fringe=2); s.lining((0, base(2.08) - .004, 2.08), (0, base(0) - .004, 0), (1, 0, 0), 2.98, 6); s.lining((0, base(2.58) - .004, -2.58), (0, base(0) - .004, 0), (1, 0, 0), 2.98, 7); s.ridge((-3.08, base(0) + .075, 0), (3.08, base(0) + .075, 0), .15, 6)
    if L < 2:
        for x in (-2.99, 2.99):
            for sg, ze in ((1, 2.16), (-1, 2.66)): s.pole([(x, base(ze) - .03, sg * ze), (x, base(0) + .05, -sg * .16)], (.034, .028), 'bamboo', 7, 3)
    yi = lambda z: 3.142 - (z - 1.98) * .140; x = -2.96
    k = 0
    while x < 2.85: w = .82 if L < 2 else 5.9; ln = 2.02 + r.uniform(-.05, .05); s.corrugated((x, yi(1.98) + .003 * (k % 2) + r.normal(0, .002), 1.98), unit([1, r.normal(0, .004), 0]), (0, -.140, 1), w + .055, ln, s.tint(.8, 1.)); x += w; k += 1
    # ---- porch
    pz = 3.62; PX = (-2.52, -1.70, -.20, 2.52)
    if L < 2:
        for x in PX: s.pole([(x, FY - .15, pz), (x + r.normal(0, .015), yi(pz) - .10, pz)], (.058, .05), 'pole', 9, 5, 'b')
        s.pole([(-2.95, yi(pz) - .075, pz), (2.95, yi(pz) - .075, pz)], .048, 'pole', 8, 6)
        for x in (np.linspace(-2.78, 2.78, 6) if hi else (-2.78, 0, 2.78)): s.pole([(x, yi(2.05) - .045, 2.09), (x, yi(3.9) - .04, 3.90)], .03, 'pole', 7, 3)
        for h in (.92, .48):
            for a, b in (((-2.52, pz), (-1.70, pz)), ((-.20, pz), (2.52, pz)), ((-2.52, 2.12), (-2.52, pz)), ((2.52, 2.12), (2.52, pz))): a, b = [np.array([q[0], FY + h + r.normal(0, .012), q[1]]) for q in (a, b)]; d = unit(b - a) * .10; s.pole([a - d * (h > .9), b + d * (h > .9)], .032 if h > .9 else .025, 'pole', 7, 4)
        if hi:
            for x in PX: s.lash((x, FY + .92, pz), (.2, 1, 0), .052, .06); s.lash((x, yi(pz) - .11, pz), (0, 1, .15), .052, .07)
            for x in (.70, 1.62): s.pole([(x, FY, pz), (x, FY + .92, pz)], .024, 'pole', 6, 3)
    else:
        for x in (PX[0], PX[2], PX[3]): s.pole([(x, FY, pz), (x, yi(pz), pz)], .055, 'pole')
    s.steps((-.95, FY, 3.725), (0, 0, 1), (1, 0, 0), 1.30, 3 if L < 2 else 3, .175, .28)
    # ---- openings
    s.frame(((DOOR[0] + DOOR[1]) / 2, FY, 2.086), (1, 0, 0), 1.0, 2.10, (0, 0, 1), sill=False, tint=WHITE); s.frame(((WIN[0] + WIN[1]) / 2, WIN[2], 2.086), (1, 0, 0), WIN[1] - WIN[0], WIN[3] - WIN[2], (0, 0, 1), tint=WHITE); s.frame((2.586, SIDE[2], (SIDE[0] + SIDE[1]) / 2), (0, 0, 1), SIDE[1] - SIDE[0], SIDE[3] - SIDE[2], (1, 0, 0), tint=WHITE)
    for sg, x in ((-1, WIN[0] - .02), (1, WIN[1] + .02)): a = np.radians(168 if sg < 0 else 160); s.shutter((x, WIN[2], 2.125), (-np.cos(a) * -sg * -1 * -1 if False else sg * abs(np.cos(a)), 0, np.sin(a)), UP, .50, WIN[3] - WIN[2], SEA, back=sg > 0)
    a = np.radians(52); hz = (SIDE[0] + SIDE[1]) / 2; s.shutter((2.615, SIDE[3] + .03, SIDE[1] + .02), (0, 0, -1), (np.sin(a), -np.cos(a), 0), SIDE[1] - SIDE[0] + .04, .90, SEA, back=False)
    if L < 2: s.pole([(2.59, SIDE[2] + .02, hz + .1), (2.615 + .84 * np.sin(a), SIDE[3] + .02 - .84 * np.cos(a), hz + .1)], .013, 'bamboo', 6, 2)
    # ---- fittings: wall shelves, pegs, a coil of rope and net floats by the door
    if L < 2:
        for y, z in ((FY + 1.28, -1.90), (FY + 1.70, -1.915)):
            s.board((.55, y, z), (2.05, y, z), .24 if y < 2.1 else .20, .026, UP, 'plank_c', 2, .004)
            for x in (.80, 1.80): s.beam((x, y - .02, -2.03), (x, y - .02, -1.83), .05, .035, UP, 'beam', 1); hi and s.board((x, y - .20, -2.035), (x, y - .03, -1.86), .045, .03, (0, .7, .7), 'beam', 1)
    if hi:
        s.beam((-2.35, FY + 1.62, 2.10), (-1.62, FY + 1.62, 2.10), .09, .03, (0, 0, 1), 'plank_c', 1)
        for x in (-2.22, -1.98, -1.74): s.pole([(x, FY + 1.62, 2.11), (x, FY + 1.65, 2.20)], (.012, .010), 'pole', 6, 2, 'b')
        q = []; c = np.array([-2.22, FY + 1.40, 2.165])
        for i in range(74): a = i / 74 * 4.6 * 2 * np.pi; k = i / 74; q.append(c + [(.115 + .018 * np.sin(a * .37 + 1)) * np.sin(a), (.215 + .022 * np.cos(a * .41)) * np.cos(a) - .012 * np.sin(a * .2), .010 * np.sin(a * .29) + .022 * k + .010 * np.cos(a)])
        s.rope(spline(q, 80), .0068, 4)
        for x, dy, rad in ((-1.98, .30, .052), (-1.955, .43, .046)): p = np.array([x, FY + 1.62 - dy, 2.165]); lathe(g, [(.001, rad), (rad * .55, rad * .84), (rad * .92, rad * .35), (rad, 0), (rad * .92, -rad * .35), (rad * .55, -rad * .84), (.001, -rad)], 9, lambda k, a, r_, y: (R['paint_b'].u0 + a * .10 + .3, lerp(R['paint_b'].v0, R['paint_b'].v1, .15 + .5 * (y / rad * .5 + .5)) + 0 * a), 'timber', tuple(p), C=np.array([1., .55, .38]) if dy < .4 else np.array([.95, .85, .5]))
        s.rope([(-1.98, FY + 1.66, 2.185), (-1.979, FY + 1.45, 2.168), (-1.965, FY + 1.14, 2.165)], .004, 4); s.pole([(0, 3.10, .0), (0, 3.02, 0)], .006, 'iron_row', 5, 2, '', u0=R['iron_row'].u0 + .02)
        a = np.linspace(.2, 2 * np.pi - 1.2, 8); pole(g, np.stack([0 * a, 3.0 + .018 * np.cos(a), .018 * np.sin(a)], 1), .0045, 5, R['iron_row'], 'timber', R['iron_row'].u0 + .02)
    return s

def anchors():
    return [anchor('bed', (-1.95, FY, -.92)), anchor('table', (1.32, FY, 1.52)), anchor('shelf', (1.30, FY + 1.294, -1.90)), anchor('radio', (1.55, FY + .80, 1.55)), anchor('lamp', (0, 2.98, 0)), anchor('chest', (1.35, FY, -1.62))]
def collision():
    B = [((0, .20, .79), (5.24, 1.0, 5.87)), ((0, 1.9, -2.03), (5.2, 2.42, .16)), ((-2.53, 1.9, 0), (.16, 2.42, 4.2)), ((2.53, 1.9, 0), (.16, 2.42, 4.2)), ((-2.03, 1.9, 2.04), (1.15, 2.42, .15)), ((1.075, 1.9, 2.04), (3.05, 2.42, .15)), ((-.95, 2.95, 2.04), (1.0, .28, .15)),
         ((-2.11, FY + .5, 3.62), (.90, 1.0, .10)), ((1.16, FY + .5, 3.62), (2.80, 1.0, .10)), ((-2.52, FY + .5, 2.87), (.10, 1.0, 1.55)), ((2.52, FY + .5, 2.87), (.10, 1.0, 1.55))] + [((x, 1.75, 3.62), (.12, 2.1, .12)) for x in (-2.52, -1.70, -.20, 2.52)]
    N = [col(i, c, z) for i, (c, z) in enumerate(B)]; n = len(N); L = np.hypot(2.4, 2.4 * TAN)
    N += [col(n, (0, base(1.15) + .10, 1.15), (6.1, .22, L * 1.03), (1, 0, 0), 40), col(n + 1, (0, base(1.35) + .10, -1.35), (6.1, .22, 3.62), (1, 0, 0), -40), col(n + 2, (0, 3.0, 2.95), (5.9, .08, 2.0), (1, 0, 0), 8)]
    a = np.degrees(np.arctan2(.175, .28)); ln = np.hypot(1.12, .70); N.append(col(n + 3, (-.95, .35 - .10 * np.cos(np.radians(a)), 3.72 + .56 - .10 * np.sin(np.radians(a))), (1.30, .20, ln + .06), (1, 0, 0), a)); return N

def main(out):
    R, M = load(True, True); S = [build(L, R) for L in (0, 1, 2)]; bvh = occluder([S[0].g])
    for s in S: s.ao(bvh, rays=48 if s.L == 0 else 40, dist=2.6, strength=.88, lo=.10, falloff=.75)
    d = door(R); print(S[0].count()); print('shack', [s.g.tris for s in S], 'door', d.tris, *[np.round(b, 2) for b in S[0].g.bounds()])
    write_glb(out, [Node(f'shack_LOD{s.L}', s.g) for s in S] + [Node('door', t=(DOOR[0], FY, 2.071), children=[Node('door_mesh', d)])] + anchors() + collision(), M)
if __name__ == '__main__': main(str(ph.RAW / 'shack.glb'))
