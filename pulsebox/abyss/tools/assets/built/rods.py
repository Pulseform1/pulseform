# Fishing rods with reels (first-person props), float, baited hook. Rods stand along +Y, hand at the origin, reel and guides on +Z.
import numpy as np
from kit import *
import sheets, ph
M = 'rods'
class Tackle:
    def __init__(s, R): s.R, s.g = R, Geo()
    def row(s, n, tile=None): r = s.R[n]; return Row(r.v0, r.v1, r.h, tile or r.tile)
    def rod(s, y, r, row, sides=10, tile=None, **k): y = np.asarray(y, float); pole(s.g, np.stack([0 * y, y, 0 * y], 1), r, sides, s.row(row, tile), M, k.pop('u0', .1), **k)
    def wire(s, p, r, row='alu', sides=6, **k): pole(s.g, p, r, sides, s.row(row), M, k.pop('u0', .3), **k)
    def turn(s, prof, row, c=(0, 0, 0), axis='y', seg=18, hard=None, g=None, tile=.12, sx=1.):
        """lathe about y, x or z at c; every quad takes its colour from one row"""
        q = Geo(); ro = s.R[row]; prof = np.asarray(prof, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]
        lathe(q, prof, seg, lambda k, a, r_, y: (.13 + L[k] / tile * .4 + 0 * a, lerp(ro.v0, ro.v1, .06 + .88 * (1 - np.abs(2 * ((a * 2) % 1) - 1)))), M, hard=hard); orient(q); q.move(scale=(sx, 1, 1))
        if axis == 'x': q.move(R=rotm((0, 0, 1), -90))
        if axis == 'z': q.move(R=rotm((1, 0, 0), 90))
        q.move(c); (s.g if g is None else g).__iadd__(q)
    def guide(s, y, ring, r, row='alu', wrap='thread', sides=12):
        """line guide: ring on two legs, bound to the blank"""
        z = r + ring + .006; a = np.linspace(0, 2 * np.pi, sides + 1)[:-1]; pole(s.g, np.stack([ring * np.cos(a), y + .001 + 0 * a, z + ring * np.sin(a)], 1), max(.0009, ring * .13), 4, s.row(row), M, .3, closed=True)
        for sg in (1, -1): s.wire([(0, y + sg * (ring * .6 + .015), r + .0008), (0, y + sg * (ring * .35 + .004), r + .003), (sg * ring * .55 * .0, y, z - ring * .98)], [.0009, .0009, .0009], row, 4)
        yy = np.array([y - ring * .6 - .017, y - ring * .6 - .006, y + ring * .6 + .006, y + ring * .6 + .017])
        for i in (0, 2): s.rod(yy[i:i + 2], [r + .0011] * 2, wrap, 8, .12)
    def line(s, pts): s.wire(pts, .00035, 'line', 3)

def spinning_reel(s, z0, body, trim, spool, k=1.):
    """open-face reel under the rod; returns the crank geometry and its pivot"""
    zc = z0 + .072 * k; g = s.g; p = lambda x, y, z: (x * k, y * k, z0 + z * k)
    plank(g, p(0, -.034, .0015), p(0, .040, .0015), .013 * k, .0036 * k, (0, 0, 1), s.R[body], M, .0014, 2, .2, fit=False, taper=.8)
    pole(g, spline([p(0, .002, .001), p(0, .004, .020), p(0, -.003, .040), p(0, -.016, .056)], 7), np.array([.0105, .0075, .0062, .0062, .0068, .0085, .0105]) * k, 10, s.R[body], M, .4, squash=.8)
    c = p(0, -.022, .072); s.turn(np.array([(.0004, -.034), (.007, -.0325), (.0125, -.027), (.0170, -.016), (.0195, -.002), (.0200, .012), (.0185, .022), (.017, .026)]) * k, body, c, 'y', 18); s.turn(np.array([(.0004, -.0225), (.0105, -.0225), (.0150, -.0195), (.0158, -.012), (.0158, .010), (.0150, .0165), (.0105, .0190), (.0004, .0190)]) * k, body, (c[0], c[1] + .004 * k, c[2]), 'x', 18, hard=[1, 6]); s.turn(np.array([(.0085, .0188), (.0085, .0215), (.006, .0225), (.0004, .0225)]) * k, trim, (c[0], c[1] + .004 * k, c[2]), 'x', 14, hard=[1])
    y = c[1] + .027 * k; s.turn([(a * k, y - c[1] + b * k) for a, b in ((.0175, 0), (.0225, .002), (.0235, .010), (.0235, .017), (.0225, .0185), (.020, .0185))], body, c, 'y', 20, hard=[4])
    for sg in (1, -1): plank(g, (sg * .0245 * k, y + .004 * k, zc), (sg * .0275 * k, y + .044 * k, zc), .013 * k, .0045 * k, (sg, 0, 0), s.R[body], M, .0016, 2, .3, fit=False, taper=.75); s.turn(np.array([(.0004, -.004), (.0052, -.004), (.0060, -.002), (.0060, .002), (.0045, .0040), (.0004, .0045)]) * k, trim, (sg * .0285 * k, y + .044 * k, zc), 'x', 10)
    a = np.linspace(0, np.pi, 13); pole(g, np.stack([.0285 * k * np.cos(a), y + (.044 + .012 * np.sin(a) ** .8) * k, zc + (.036 * np.sin(a)) * k], 1), .0013 * k, 5, s.row('alu'), M, .5)
    s.turn([(q * k, y - c[1] + b * k) for q, b in ((.0195, .021), (.0225, .022), (.0228, .025), (.0185, .0262))], spool, c, 'y', 22, hard=[1]); s.turn([(q * k, y - c[1] + b * k) for q, b in ((.0180, .0262), (.0197, .030), (.0200, .038), (.0190, .0440))], 'line', c, 'y', 22, tile=.05); s.turn([(q * k, y - c[1] + b * k) for q, b in ((.0190, .0440), (.0228, .0455), (.0232, .0475), (.0215, .0490), (.0130, .0500))], spool, c, 'y', 22, hard=[1])
    s.turn([(q * k, y - c[1] + b * k) for q, b in ((.0118, .0495), (.0118, .0560), (.0105, .0585), (.0004, .0590))], trim, c, 'y', 14, hard=[1, 2])
    cr = Geo(); t = Tackle(s.R); t.g = cr; t.turn(np.array([(.0004, -.004), (.0060, -.004), (.0066, 0), (.0066, .0065), (.0050, .0080), (.0004, .0082)]) * k, trim, (0, 0, 0), 'x', 12); pole(cr, spline([(.004 * k, 0, 0), (.0075 * k, .020 * k, 0), (.0085 * k, .038 * k, 0), (.0085 * k, .052 * k, 0)], 6), np.array([.0042, .0036, .0034, .0034, .0036, .0040]) * k, 7, s.row(trim), M, .4, caps='b', squash=.7); t.turn(np.array([(.0030, .0060), (.0062, .0075), (.0082, .013), (.0088, .021), (.0080, .029), (.0058, .0335), (.0004, .0350)]) * k, 'foam' if trim != 'alu' else 'black', (0, .052 * k, 0), 'x', 12)
    s.top = (0, y + .044 * k, zc + .034 * k); return cr, (.0215 * k, c[1] + .004 * k, zc)

def bamboo(R):
    s = Tackle(R); rng = np.random.default_rng(3); y = np.r_[np.linspace(-.36, .30, 5), np.linspace(.42, 2.06, 17)]; r = np.interp(y, [-.36, 0, .8, 1.5, 2.06], [.0130, .0122, .0082, .0048, .0019]); p = np.stack([.006 * np.sin(y * 2.1), y, .004 * np.sin(y * 3.3 + 1)], 1) * np.array([1, 1, 1]) - [[.006 * np.sin(0), 0, .004 * np.sin(1)]]
    pole(s.g, p, r, 9, s.row('cane', 1.45), M, .02, caps='ab', dome=.004)
    for yn in (-.27, -.05, .24, .50, .74, 1.0, 1.22, 1.45, 1.66, 1.84): q = np.array([np.interp(yn, y, p[:, i]) for i in range(3)]); rr = np.interp(yn, y, r); pole(s.g, q + np.array([[0, -.005, 0], [0, 0, 0], [0, .004, 0]]), [rr, rr * 1.14 + .0004, rr], 9, s.row('cane', 1.45), M, .02 + (yn + .355) / 1.45, C=np.ones(3) * .8)
    s.rod([-.165, -.16, .115, .12], [.0128, .0158, .0152, .0125], 'cord', 12, .42); [s.rod([a, a + .02], [.0150] * 2, 'thread', 10, .12) for a in (-.185, .125)]
    # wooden centre-pin reel lashed under the grip
    zc = .061; c = (0, .045, zc); plank(s.g, (0, -.010, .0165), (0, .100, .0165), .015, .004, (0, 0, 1), R['brass'], M, .0014, 2, .1, fit=False, taper=.8); [s.rod([a, a + .016], [.0205] * 2, 'cord', 10, .42) for a in (-.012, .084)]
    for sg in (1, -1): plank(s.g, (sg * .006, .045, .018), (sg * .0165, .045, zc + .006), .013, .0026, (sg, 0, 0), R['brass'], M, .001, 1, .3, fit=False)
    s.turn([(.0004, -.0160), (.034, -.0160), (.0385, -.0135), (.0385, -.0105), (.0340, -.0092), (.0150, -.0092)], 'walnut', c, 'x', 26, hard=[1, 4]); s.turn([(.0225, -.0095), (.0262, -.003), (.0262, .003), (.0225, .0095)], 'line', c, 'x', 22, tile=.05)
    cr = Geo(); t = Tackle(R); t.g = cr; t.turn([(.0150, .0092), (.0340, .0092), (.0385, .0105), (.0385, .0138), (.034, .0160), (.012, .0165), (.0004, .0165)], 'walnut', (0, 0, 0), 'x', 26, hard=[1, 4]); t.turn([(.0110, .0160), (.0110, .0180), (.0060, .0195), (.0004, .0200)], 'brass', (0, 0, 0), 'x', 14, hard=[1])
    for a in (0, 180): t.turn([(.0020, .0155), (.0026, .0190), (.0052, .0210), (.0062, .0300), (.0048, .0390), (.0004, .0410)], 'cork', (0, .027 * np.cos(np.radians(a)), .027 * np.sin(np.radians(a))), 'x', 10)
    gs = [(.42, .0105), (.78, .0080), (1.12, .0062), (1.44, .0048), (1.72, .0038), (1.92, .0032)]
    for yy, rg in gs: q = np.array([np.interp(yy, y, p[:, i]) for i in range(3)]); n0 = len(s.g.p); s.guide(yy, rg, np.interp(yy, y, r), 'brass', 'cord'); [w['P'].__iadd__([q[0], 0, q[2]]) for w in s.g.p[n0:]]
    tip = np.array([p[-1, 0], 2.066, p[-1, 2] + .0045]); a = np.linspace(0, 2 * np.pi, 10)[:-1]; pole(s.g, tip + np.stack([.0032 * np.cos(a), 0 * a, .0032 * np.sin(a)], 1), .0008, 4, s.row('brass'), M, .3, closed=True); s.rod([2.035, 2.052], [.0031] * 2, 'cord', 7, .42)
    s.line([(0, .068, zc + .020)] + [(np.interp(yy, y, p[:, 0]), yy, np.interp(yy, y, r) + rg + .006 + np.interp(yy, y, p[:, 2])) for yy, rg in gs] + [tip]); return s, tip, cr, (0, .045, zc)

def modern(R, kind):
    s = Tackle(R); glass = kind == 'glass'; H = 1.84 if glass else 2.12; blank = 'glass' if glass else 'carbon'; y = np.r_[.13, np.linspace(.20, H, 20)]; r = np.interp(y, [.13, .6, 1.2, H], [.0068, .0056, .0036, .0012] if glass else [.0062, .0050, .0030, .0010]); s.rod(y, r, blank, 9, 1. if glass else .12, caps='b')
    ck = 'cork'
    if glass:
        s.turn([(.0095, -.332), (.0135, -.330), (.0150, -.322), (.0142, -.29), (.0128, -.18), (.0132, -.10), (.0125, -.075)], ck, tile=.4); s.turn([(.0005, -.336), (.0100, -.336), (.0118, -.333), (.0118, -.318)], 'foam', hard=[1]); s.turn([(.0120, -.078), (.0126, -.074), (.0126, .050), (.0120, .054)], 'alu'); [s.turn([(.0126, a), (.0146, a + .001), (.0146, a + .010), (.0126, a + .011)], 'alu', hard=[1, 2]) for a in (-.050, .036)]; s.turn([(.0125, .052), (.0140, .058), (.0138, .085), (.0112, .125), (.0080, .150), (.0068, .154)], ck, tile=.4)
        s.rod([.152, .185], [.0078] * 2, 'thread', 9, .12); s.rod([.188, .196], [.0076] * 2, 'brass', 9)
    else:
        s.turn([(.0005, -.338), (.0110, -.338), (.0142, -.334), (.0150, -.322), (.0140, -.290), (.0118, -.262), (.0092, -.255)], 'foam', hard=[1]); s.turn([(.0140, -.2885), (.0146, -.2875), (.0146, -.2835), (.0138, -.2825)], 'alu'); s.rod([-.256, -.105], [.0082] * 2, 'carbon', 10, .12); s.turn([(.0084, -.112), (.0122, -.106), (.0132, -.085), (.0126, -.060)], 'foam'); s.turn([(.0122, -.061), (.0128, -.056), (.0128, .046), (.0118, .050)], 'black'); s.turn([(.0128, .030), (.0150, .032), (.0150, .044), (.0126, .047)], 'alu', hard=[1, 2]); s.turn([(.0120, .049), (.0136, .056), (.0128, .082), (.0088, .112), (.0064, .118)], 'foam')
        s.rod([.118, .150], [.0072] * 2, 'brass', 9); s.rod([.153, .158], [.0070] * 2, 'thread', 9, .12)
    cr, piv = spinning_reel(s, .0128, 'green' if glass else 'black', 'alu' if glass else 'brass', 'alu' if glass else 'brass', .98 if glass else 1.04)
    gs = [(.52, .0125), (.84, .0092), (1.10, .0070), (1.33, .0054), (1.53, .0044), (1.70, .0036)] if glass else [(.55, .0130), (.92, .0094), (1.22, .0070), (1.47, .0054), (1.68, .0044), (1.86, .0036), (2.01, .0031)]
    for yy, rg in gs: s.guide(yy, rg, np.interp(yy, y, r), 'alu' if glass else 'black', 'thread' if glass else 'brass')
    tip = np.array([0, H + .006, .0040]); a = np.linspace(0, 2 * np.pi, 10)[:-1]; pole(s.g, tip + np.stack([.0030 * np.cos(a), 0 * a, .0030 * np.sin(a)], 1), .0008, 4, s.row('alu'), M, .3, closed=True); s.rod([H - .025, H - .006], [.0021] * 2, 'thread' if glass else 'brass', 7, .12)
    s.line([s.top] + [(0, yy, np.interp(yy, y, r) + rg + .006) for yy, rg in gs] + [tip]); return s, tip, cr, piv

def bobber(R):
    s = Tackle(R); s.turn([(.0166, .0005), (.0158, .0075), (.0128, .0145), (.0075, .0190), (.0032, .0205), (.0026, .0230)], 'red', seg=16); s.turn([(.0166, -.0025), (.0169, -.0018), (.0169, -.0002), (.0166, .0005)], 'black', seg=16); s.turn([(.0024, -.0260), (.0034, -.0230), (.0080, -.0205), (.0130, -.0150), (.0160, -.0085), (.0166, -.0025)], 'white', seg=16)
    s.wire([(0, -.044, 0), (0, -.024, 0), (0, .022, 0), (0, .046, 0)], [.0014, .0015, .0015, .0013], 'white', 6, caps='ab'); s.turn([(.0012, .0400), (.0026, .0410), (.0026, .0475), (.0004, .0490)], 'red', seg=8); a = np.linspace(-1.9, 1.9, 8); s.wire(np.stack([0 * a, -.0465 - .0025 * np.cos(a), .0025 * np.sin(a)], 1), .0005, 'alu', 4); return s.g
def hook(R):
    s = Tackle(R); a = np.linspace(0, 2 * np.pi, 9)[:-1]; pole(s.g, np.stack([.0021 * np.cos(a), -.0021 + .0021 * np.sin(a), 0 * a], 1), .0005, 5, s.row('alu'), M, .2, closed=True)
    J = spline([(0, -.0040, 0), (0, -.014, 0), (0, -.0260, .0002), (.0008, -.0315, .0022), (.0008, -.0345, .0062), (.0006, -.0325, .0105), (.0002, -.0280, .0125), (0, -.0225, .0120)], 18); r = np.r_[np.full(15, .00068), .00055, .00036, .00008]; pole(s.g, J, r, 6, s.row('alu'), M, .2); s.wire([J[-3], J[-3] + [0, -.0022, -.0016]], [.0004, .0001], 'alu', 4)
    w = spline([(0, -.0085, -.0065), (.0008, -.0110, .0010), (.0002, -.0165, .0014), (-.0010, -.0220, -.0012), (0, -.0290, .0008), (.0010, -.0335, .0058), (0, -.0310, .0118), (.0030, -.0350, .0175), (.0075, -.0415, .0165), (.0060, -.0490, .0140), (.0010, -.0530, .0160)], 26); rr = .0019 * np.interp(np.arange(26), [0, 2, 7, 9, 22, 25], [.45, .9, 1., 1.15, .85, .25]); pole(s.g, w, rr, 7, s.row('worm', .30), M, .1, caps='ab', dome=.0006); return s.g

def main(out):
    R, c, n, o = sheets.cached('rods_sheet'); mats = {M: Mat(M, c, n, o)}; N = []
    for nme, q in (('rod_bamboo', bamboo(R)), ('rod_glass', modern(R, 'glass')), ('rod_carbon', modern(R, 'carbon'))):
        s, tip, cr, piv = q; bvh = occluder([s.g, cr.copy().move(piv)])
        apply_ao(s.g, bake_ao(s.g, bvh, 28, .06, 1., .25, bias=.0004), .8); print(nme, s.g.tris, 'crank', cr.tris, 'tip', np.round(tip, 3), 'crank pivot', np.round(piv, 3)); N.append(Node(nme, children=[Node(nme + '_mesh', s.g), Node(nme + '_crank', t=piv, children=[Node(nme + '_crank_mesh', cr)]), anchor(nme + '_tip', tip)]))
    b, h = bobber(R), hook(R); print('bobber', b.tris, 'hook', h.tris); N += [Node('bobber', children=[Node('bobber_mesh', b)]), Node('hook_bait', children=[Node('hook_bait_mesh', h)])]
    write_glb(out, N, mats)
if __name__ == '__main__': main(str(ph.RAW / 'rods.glb'))
