# outboard: small vintage motor. Origin on the middle of the transom top edge, motor hangs aft (-Z), tiller forward (+Z). `prop` turns about its own Z axis
import numpy as np
from kit import *
import sheets, ph
M = 'motor'; AX = -.128; PY, PZ = -.660, -.272           # shaft line, propeller centre
class Bench:
    def __init__(s, R, L): s.R, s.L, s.g = R, L, Geo()
    def row(s, n, t=None): r = s.R[n]; return Row(r.v0, r.v1, r.h, t or r.tile)
    def n(s, k): return k if s.L == 0 else max(5, k // 2 - 1)
    def turn(s, prof, row, c=(0, 0, 0), axis='y', seg=18, hard=None, sc=(1, 1, 1), tile=.5, u=.1, col=(1, 1, 1), g=None, R=None):
        prof = np.asarray(prof, float); ro = s.R[row]
        if s.L and len(prof) > 6: k = sorted({0, len(prof) // 4, len(prof) // 2, 3 * len(prof) // 4, len(prof) - 1}); prof, hard = prof[k], None
        Ln = np.r_[0, np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]; q = Geo(); rep = max(1, round(np.pi * prof[:, 0].max() / ro.h)); lathe(q, prof, s.n(seg), lambda k, a, r, y: (u + Ln[k] / tile + 0 * a, lerp(ro.v0, ro.v1, .04 + .92 * (1 - np.abs(2 * ((a * rep) % 1) - 1)))), M, hard=hard, C=np.asarray(col, float)); orient(q); q.move(scale=sc)
        if axis == 'x': q.move(R=rotm((0, 0, 1), -90))
        if axis == 'z': q.move(R=rotm((1, 0, 0), 90))
        if R is not None: q.move(R=R)
        q.move(c); (s.g if g is None else g).__iadd__(q)
    def tube(s, p, r, row='cast', k=8, **o): pole(s.g, p, r, k if s.L == 0 else 4, s.row(row, .6), M, o.pop('u0', .2), **o)
    def slab(s, poly, t, O, X, Y, row='cast', bev=.0025, col=(1, 1, 1), g=None):
        ro = s.R[row]; poly = np.asarray(poly, float); lo, hi = poly.min(0), poly.max(0); k = (ro.v1 - ro.v0) / max(ro.h, (hi - lo)[1] * 1.02)
        def f(p): q = p[:, 1] - lo[1]; return np.stack([.3 + p[:, 0] / .6, ro.v0 + (ro.v1 - ro.v0) * .02 + k * q], 1)
        prism(s.g if g is None else g, poly, t, O, X, Y, f, s.row(row, .6), M, bev if s.L == 0 else 0, C=np.asarray(col, float))
    def bolt(s, c, n, r=.006, row='steel'):
        if s.L: return
        n = unit(np.asarray(n, float)); a = unit(np.cross(n, [.3, .9, .4])); b = np.cross(n, a); t = np.arange(6) * np.pi / 3; rg = np.asarray(c, float) + (np.outer(np.cos(t), a) + np.outer(np.sin(t), b)) * r; ro = s.R[row]; h = n * r * .7; tp = rg + h
        for i in range(6): j = (i + 1) % 6; s.g.add([rg[i], rg[j], tp[j], tp[i]], unit((rg[i] + rg[j]) / 2 - c), [[.1, ro.v0], [.12, ro.v0], [.12, ro.v1], [.1, ro.v1]], [[0, 1, 2], [0, 2, 3]], M, (.8, .8, .8))
        q = Geo(); fan(q, tp, n, [[.1 + .01 * np.cos(x), lerp(ro.v0, ro.v1, .5 + .2 * np.sin(x))] for x in t], M); s.g += q

def build(L, R):
    s = Bench(R, L); hi = L == 0; X, Y, Z = np.eye(3)
    # clamp: two hooks over the transom, thumb screws, tilt tube
    hook = [(-.058, -.135), (-.034, -.135), (-.034, .003), (.036, .003), (.036, -.105), (.058, -.105), (.060, .012), (.048, .028), (-.046, .028), (-.058, .014)]
    for x in (-.068, .068):
        s.slab([(-a, b) for a, b in hook][::-1], .024, (x, 0, 0), -Z, Y, 'cast', .004); s.turn([(.001, -.012), (.011, -.012), (.013, -.009), (.013, .010), (.009, .012)], 'cast', (x, -.080, .064), 'z', 12, [1, 3]); s.tube([(x, -.080, .030), (x, -.080, .118)], .0062, 'steel', 7); s.turn([(.001, -.004), (.017, -.004), (.017, .002), (.001, .004)], 'steel', (x, -.080, .034), 'z', 10, [1, 2]); s.tube([(x - .030, -.080 + .010 * np.sign(x), .114), (x - .024, -.080 + .008 * np.sign(x), .114), (x + .024, -.080 - .008 * np.sign(x), .114), (x + .030, -.080 - .010 * np.sign(x), .114)], [.0035, .0055, .0055, .0035], 'steel', 7, caps='ab')
    s.tube([(-.098, .010, -.062), (.098, .010, -.062)], .0125, 'steel', 9, caps='ab'); [s.bolt((sg * .098, .010, -.062), (sg, 0, 0), .013) for sg in (-1, 1)]; s.slab([(-.050, -.150), (.050, -.150), (.040, .022), (-.040, .022)], .026, (0, 0, -.074), X, Y, 'cast', .004)
    # swivel tube, leg and head
    s.turn([(.030, -.170), (.0375, -.165), (.0375, -.140), (.032, -.130), (.032, .020), (.038, .030), (.038, .048), (.030, .055)], 'cast', (0, 0, AX), 'y', 16, [2, 3, 4, 6]); s.turn([(.0205, -.545), (.0215, -.40), (.0225, -.165)], 'cast', (0, 0, AX), 'y', 14, sc=(1, 1, 1.25), u=.4)
    s.turn([(.030, .050), (.036, .066), (.058, .078), (.098, .086), (.112, .094), (.114, .112), (.108, .118), (.02, .120)], 'cast', (0, 0, AX - .004), 'y', 22, [4, 5], sc=(1, 1, 1.12))
    # streamlined strut, plate, gear case, skeg
    n = 6 if hi else 2; yy = np.linspace(-.50, PY + .026, n); a = np.linspace(0, 2 * np.pi, 13 if hi else 7); zf = np.interp(yy, [PY, -.50], [AX + .052, AX + .026]); zb = np.interp(yy, [PY, -.50], [AX - .090, AX - .030]); th = np.interp(yy, [PY, -.50], [.015, .023]); c_, s_ = np.cos(a), np.sin(a); P = np.stack([th[:, None] * s_ * np.where(c_ > 0, 1, (1 + c_) ** .7), np.broadcast_to(yy[:, None], (n, len(a))), np.where(c_ > 0, lerp(zf * .7 + zb * .3, zf, 0)[:, None] + (zf - zb)[:, None] * .30 * c_, (zf * .7 + zb * .3)[:, None] + (zf - zb)[:, None] * .70 * c_)], -1); ro = R['cast']; q = Geo(); q.grid(P, np.stack([.5 + P[..., 2] / .6, np.broadcast_to(lerp(ro.v0, ro.v1, np.abs(np.linspace(-1, 1, len(a)))), P.shape[:2])], -1), M, wrap_j=True); k = q.p[0]; k['N'] *= np.sign((k['N'] * (P - [0, 0, AX - .01]).reshape(-1, 3) * [1, 0, 1]).sum(1).mean()); orient(q); s.g += q
    s.slab([(-.030, .052), (.030, .052), (.066, .0), (.072, -.070), (.052, -.150), (0, -.178), (-.052, -.150), (-.072, -.070), (-.066, .0)], .007, (0, -.528, AX), X, Z, 'cast', .002)
    s.turn([(.001, -.126), (.029, -.125), (.0330, -.113), (.0355, -.080), (.0355, -.020), (.033, .022), (.024, .055), (.012, .073), (.001, .078)], 'cast', (0, PY, -.107), 'z', 16, [1], u=.6)
    s.slab([(-(AX + .040), PY - .028), (-(AX - .088), PY - .028), (-(AX - .100), PY - .110), (-(AX - .095), PY - .152), (-(AX - .040), PY - .150), (-(AX + .020), PY - .075)], .009, (0, 0, 0), -Z, Y, 'cast', .0025)
    for z in (AX + .015, AX - .055): [s.bolt((sg * .031, PY + .012, z), (sg, .3, 0), .0055) for sg in (-1, 1)]
    # power head: crank case, finned cylinders to the rear, carburettor, plugs and leads
    s.turn([(.050, .118), (.062, .124), (.064, .165), (.054, .176), (.05, .182)], 'cast', (0, 0, AX), 'y', 18, [1, 2])
    for x in (-.044, .044):
        pr = [(.034, 0)]
        for i in range(7 if hi else 1): z = .010 + i * .0105; pr += [(.034, z), (.045, z + .0012), (.045, z + .0042), (.034, z + .0054)] if hi else [(.044, .005), (.044, .080)]
        pr += [(.036, .088), (.030, .098), (.012, .102), (.001, .102)]; q0 = len(s.g.p); s.turn(pr, 'cast', (0, 0, 0), 'y', 16, None if not hi else [i for i in range(1, 29) if i % 4 in (1, 2, 3, 0)], u=.3, col=(.80, .78, .76)); w = Geo(); w.p = s.g.p[q0:]; w.move(R=rotm((1, 0, 0), -90)); w.move((x, .148, AX - .040)); hi and s.turn([(.0075, 0), (.0075, .006), (.0050, .007), (.0050, .024), (.0032, .026), (.0032, .034), (.001, .035)], 'cream', (x, .148, AX - .142), 'y', 9, [1, 2, 4], R=rotm((1, 0, 0), -90))
        if hi: s.tube(spline([(x, .148, AX - .172), (x, .160, AX - .196), (x * .8, .205, AX - .190), (x * .5, .262, AX - .150), (x * .3, .285, AX - .09)], 10), .0036, 'rubber', 5)
    if hi:
        s.turn([(.001, -.022), (.017, -.022), (.019, -.018), (.019, .012), (.012, .018), (.012, .030)], 'cast', (.078, .150, AX + .040), 'z', 12, [1, 3, 4]); s.turn([(.001, 0), (.015, 0), (.016, .003), (.016, .026), (.001, .028)], 'steel', (.078, .112, AX + .040), 'y', 10, [1, 3]); s.tube(spline([(.078, .112, AX + .040), (.082, .098, AX + .034), (.070, .110, AX + .075), (.040, .190, AX + .085), (.030, .215, AX + .062)], 9), .0032, 'dark', 5); s.tube([(-.070, .150, AX + .02), (-.105, .150, AX + .04), (-.118, .150, AX + .044)], [.0035, .0035, .008], 'steel', 6, caps='b')
        s.tube(spline([(.0, .140, AX - .062), (0, .100, AX - .100), (0, .060, AX - .085), (0, -.02, AX - .048)], 8), .012, 'dark', 7)
    # fuel tank: a flat rounded drum hugging the head, with a cream band and brass cap
    tk = [(.001, .186), (.080, .186), (.112, .192), (.128, .206), (.134, .226), (.134, .240)]; s.turn(tk, 'green', (0, 0, AX), 'y', 26, sc=(1.12, 1, 1.0), u=.05); s.turn([(.134, .240), (.1365, .242), (.1365, .256), (.134, .258)], 'cream', (0, 0, AX), 'y', 26, [1, 2], sc=(1.12, 1, 1.0)); s.turn([(.134, .258), (.131, .274), (.118, .288), (.092, .295), (.060, .297), (.001, .297)], 'green', (0, 0, AX), 'y', 26, sc=(1.12, 1, 1.0), u=.45)
    s.turn([(.017, 0), (.017, .008), (.021, .009), (.021, .019), (.017, .022), (.001, .022)], 'bronze', (-.098, .288, AX + .020), 'y', 12, [1, 2, 3, 4]); hi and s.tube([(-.098, .311, AX + .006), (-.098, .316, AX + .012), (-.098, .316, AX + .028), (-.098, .311, AX + .034)], .0028, 'bronze', 5)
    # recoil pulley on the flywheel
    s.turn([(.040, .290), (.040, .302), (.070, .303), (.074, .306), (.066, .311), (.066, .317), (.074, .322), (.070, .326), (.046, .327), (.040, .323), (.001, .322)], 'steel', (0, 0, AX), 'y', 24, [1, 2, 3, 6, 7, 8]); s.turn([(.013, .322), (.013, .334), (.010, .337), (.001, .337)], 'steel', (0, 0, AX), 'y', 6, [1, 2]); [s.bolt((.032 * np.cos(q), .323, AX + .032 * np.sin(q)), (0, 1, 0), .0045) for q in (0, 2.09, 4.19)]
    # tiller
    s.slab([(-.024, 0), (.024, 0), (.018, .085), (-.018, .085)], .022, (0, .098, AX + .100), X, Z, 'cast', .004); t = spline([(0, .098, AX + .160), (0, .106, AX + .215), (0, .124, AX + .33), (0, .136, AX + .45)], 8 if hi else 3); s.tube(t, np.interp(np.arange(len(t)), [0, len(t) - 1], [.0125, .0100]), 'cast', 9); d = unit(t[-1] - t[-2]); g0 = t[-1]; s.tube([g0 - d * .004, g0, g0 + d * .118, g0 + d * .124], [.012, .0165, .0165, .012], 'rubber', 12, caps='ab', mirror=True); s.tube([g0 - d * .022, g0 - d * .004], .0145, 'red', 10, caps='ab')
    if hi: s.tube(spline([(.012, .108, AX + .19), (.020, .096, AX + .13), (.050, .104, AX + .085), (.078, .130, AX + .062)], 9), .0030, 'dark', 5); s.tube([(-.05, .118, AX + .108), (-.05, .150, AX + .122), (0, .160, AX + .126), (.05, .150, AX + .122), (.05, .118, AX + .108)], .0055, 'steel', 6)
    return s
def prop(R):
    s = Bench(R, 0); g = s.g; s.turn([(.001, -.066), (.008, -.064), (.013, -.052), (.0135, -.036), (.021, -.034), (.0245, -.028), (.0275, .020), (.0275, .034), (.001, .036)], 'bronze', (0, 0, 0), 'z', 16, [3, 4, 7]); q = Geo(); q.p = g.p[:]; ro = R['bronze']
    for b in range(3):
        n, m = 8, 7; t = np.linspace(0, 1, n); f = np.linspace(-1, 1, m); r = lerp(.022, .104, t); ch = np.interp(t, [0, .25, .55, .8, .95, 1], [.030, .047, .062, .060, .040, .012]); pit = np.arctan2(.105 / 6.283, r); sk = .012 * t ** 2
        for sg in (1, -1):
            u = f[None] * ch[:, None] * .5 + sk[:, None]; x = u * np.cos(pit)[:, None]; z = u * np.sin(pit)[:, None] + sg * (.0032 * (1 - f[None] ** 2) ** .5 * (1 - .7 * t)[:, None] + .0004); w = x / r[:, None]; P = np.stack([r[:, None] * np.sin(w), r[:, None] * np.cos(w), z], -1); k = Geo(); k.grid(P, np.stack([np.broadcast_to((.1 + b * .2 + t * .16)[:, None], (n, m)), np.broadcast_to(lerp(ro.v0, ro.v1, .5 + f * .46), (n, m))], -1), M); e = k.p[0]; e['N'] *= np.sign((e['N'][:, 2] * sg).mean()); orient(k); k.move(R=rotm((0, 0, 1), b * 120)); g += k
    s.tube([(-.014, 0, -.045), (.014, 0, -.045)], .0018, 'steel', 5); return g
def main(out):
    R, c, n, o = sheets.cached('motor_sheet'); S = [build(L, R) for L in (0, 1)]; pr = prop(R); piv = (0, PY, PZ); bvh = occluder([S[0].g, pr.copy().move(piv)])
    for s in S: apply_ao(s.g, bake_ao(s.g, bvh, 40, .22, 1., .15, inset=.004, bias=.0006 if s.L == 0 else .006), .85)
    apply_ao(pr, bake_ao(pr, occluder([pr]), 28, .08, 1., .3, inset=.002, bias=.0005), .7); print('outboard', [s.g.tris for s in S], 'prop', pr.tris, *[np.round(b, 3) for b in S[0].g.bounds()])
    write_glb(out, [Node(f'motor_LOD{s.L}', s.g) for s in S] + [Node('prop', t=piv, children=[Node('prop_mesh', pr)]), anchor('tiller_grip', (0, .143, AX + .52))], {M: Mat(M, c, n, o)})
if __name__ == '__main__': main(str(ph.RAW / 'outboard.glb'))
