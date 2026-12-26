# Research boat LANTERN: puts the outside, the inside, glass, lights, boxes and empties together.   python lantern.py [quick]
import sys, time
import lightmap, ph, subtex, subthings
from sub import *
from hull import outside, far, prop, PROP, TOWER_L, SEARCH_L, FLOOD
from cabin import inside, yoke, basis, festoon, BOARD, BW, BH, SCREEN
from subthings import DIALS, LEDS
OUT = ph.RAW; QUICK = 'quick' in sys.argv; T0 = time.time(); D = math.radians
def say(*a): print(f'{time.time() - T0:5.0f}s', *a, flush=True)
G, GPNG = subthings.cached('glow')
def glow(k): p = G[k]; return np.array([(p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2])
def lens(g, o, d, r, k, n=16, dome=.02):
    o, d = np.asarray(o, float), unit(np.asarray(d, float)); u = unit(np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0))); w = np.cross(d, u); a = np.arange(n) / n * 2 * np.pi; R = o + r * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w); q = Geo(); q.add(np.vstack([o + d * dome, R]), d, glow(k), [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)], 'glow'); orient(q); g += q
def bulb(g, c, r, k, seg=8): v = glow(k); around(g, [(0, -r), (r * .75, -r * .66), (r, 0), (r * .75, r * .66), (0, r)], seg, 'glow', Row(.1, .1, 1, 1e9), c, (0, 1, 0), hard=False, uvf=lambda a, l, q: (v[0], v[1]))
def face_disc(g, o, n, up, r, k, seg=16): M = basis(n, up); a = np.arange(seg) / seg * 2 * np.pi; e = np.stack([np.cos(a), np.sin(a)], 1); fan(g, np.asarray(o, float) + r * e @ M[:, :2].T, n, G[k].uv(.5 + .5 * e[:, 0], .5 - .5 * e[:, 1]), 'glow')
WARM, DESK = (1., .77, .52), (1.40, 1.215, 4.41)
def lamps():
    """everything that shines: outside lights, bulbs, dial faces, small signal lamps"""
    g = Geo()
    for sd in (1, -1): lens(g, TOWER_L * [sd, 1, 1], (sd * .10, -.16, 1), .115, 'white'); lens(g, SEARCH_L * [sd, 1, 1], (sd * .08, -.22, 1), .124, 'white')
    for x, z in ((1, 1), (-1, 1), (1, -1), (-1, -1)): lens(g, FLOOD * [x, 1, z], (x * .22, -1, z * .22), .096, 'white', 12)
    around(g, [(.052, 0), (.055, .02), (.055, .10), (.045, .118)], 10, 'glow', Row(.12, .12, 1, 1e9), (0, 6.05, -.15), (0, 1, 0), uvf=lambda a, l, r: (glow('red')[0], glow('red')[1]))
    for z in (4.4, -4.2): bulb(g, (0, 2.725, z), .055, 'warm', 10)
    bulb(g, (0, 2.70, 6.85), .045, 'warm'); bulb(g, (0, 2.62, 0), .085, 'warm', 12); d = unit(np.array([-.22, -1., .10])); lens(g, np.array(DESK) + d * .012, d, .062, 'warm', 12)
    for y in (.95, 1.86): d = unit(np.array([.25, -1, .3])); lens(g, np.array([-1.84, y - .075, -6.22]) + d * .010, d, .036, 'warm', 8, .008)
    p = festoon()
    for i in range(1, len(p) - 1, 2): bulb(g, p[i] - [0, .030, 0], .019, ('warm', 'warm', 'rose', 'warm', 'amber')[i // 2 % 5], 5)
    for side, sd in (('l', 1), ('r', -1)):
        n = unit(np.array([-sd * .47, .883, 0])); c = np.array([sd * .845, .805, 7.53]); M = basis(n, (sd, 0, 0)); w, h = .84 * .94, .53 * .94; at = lambda x, y, k=.0030: c + M @ ((x - .5) * w, (.5 - y) * h, k)
        for (x, y, r), k in zip(DIALS[side], ('dial_a', 'dial_b', 'sonar') if side == 'l' else ('dial_d', 'dial_a', 'dial_c')): face_disc(g, at(x, y), n, (sd, 0, 0), r * w * .97, k, 20 if r > .1 else 14)
        for i, (x, y) in enumerate(LEDS): lens(g, at(x if side == 'l' else 1 - x, y, .002), n, .0085, ('green', 'green', 'amber', 'green', 'red', 'green', 'green', 'blue')[(i + 3 * (sd < 0)) % 8], 6, .005)
    n = unit(np.array([.80, .60, 0])); M = basis(n); c = np.array([-1.085, .855, 2.98]); w, h = .64 * .94, .37 * .94; P = c + np.array([[M @ (-.4322 * w, .3864 * h, .003), M @ (.0932 * w, .3864 * h, .003)], [M @ (-.4322 * w, .1591 * h, .003), M @ (.0932 * w, .1591 * h, .003)]]); q = Geo(); q.grid(P, G['scale'].uv(np.array([[0, 1], [0, 1]]), np.array([[0, 0], [1, 1]])), 'glow', N=np.broadcast_to(n, P.shape)); orient(q); g += q
    for x, y, k in ((.235, .30, 'green'), (.30, .30, 'green'), (.365, .30, 'amber')): lens(g, c + M @ (x * w, y * h - .47 * h, .003), n, .008, k, 6, .005)
    n = unit(np.array([0, -.80, -.60])); M = basis(n, (0, -.6, .8))
    for i in range(5): lens(g, np.array([0, 2.42, 7.30]) + M @ (-.38 + .19 * i, .175, .002), n, .008, ('green', 'green', 'amber', 'green', 'red')[i], 6, .005)
    return g
# lamps for the bake: kind, position, direction, size, colour, watts
BAKE = [('ball', (0, 2.722, 4.4), None, .05, WARM, 235), ('ball', (0, 2.722, -4.2), None, .05, (1., .72, .45), 190), ('ball', (0, 2.60, 0), None, .08, (1., .82, .62), 140), ('ball', (0, 2.655, 6.85), None, .04, (1., .70, .42), 26),
        ('spot', (1.40, 1.205, 4.41), (-.22, -1., .10), (.03, 128), (1., .75, .47), 36), ('area', (0, -1.75, 0), (0, 1, 0), (2.2, 3.0), (.14, .74, .72), 74), ('spot', (-1.835, .845, -6.205), (.45, -1, .5), (.02, 150), WARM, 16), ('spot', (-1.835, 1.755, -6.205), (.45, -1, .5), (.02, 150), WARM, 14),
        ('area', (1.585, 1.13, 5.0), (-1, 0, 0), (.54, .40), (.30, .75, .85), 2.4), ('area', (1.0, .98, 7.75), (-.47, .883, 0), (.25, .25), (.25, 1., .55), 1.4), ('area', (-1.0, .98, 7.45), (.47, .883, 0), (.5, .25), (1., .75, .45), 1.4)] + [('ball', tuple(p - [0, .032, 0]), None, .02, (1., .72, .42), 2.4) for p in festoon()[1:-1:4]]
WORLD = ((.10, .34, .52), .45)
def glass():
    """the dome from its ring forwards and ten round panes"""
    g = Geo(); t = np.linspace(math.acos(.045 / DR), 0, 12); a = np.linspace(0, 2 * np.pi, 41); n = np.stack([np.outer(np.sin(t), np.cos(a)), np.outer(np.sin(t), np.sin(a)), np.outer(np.cos(t), np.ones(41))], -1); g.grid(DOME + n * DR, np.stack([.5 + .5 * n[..., 0], .5 - .5 * n[..., 1]], -1), 'glass', N=n)
    for z in WINZ:
        for f in (D(12.5), D(167.5)): d, o = hole_axis(z, f); a_ = np.arange(16) / 16 * 2 * np.pi; y = np.cross(d, (0, 0, 1.)); R = .305 * (np.cos(a_)[:, None] * np.array([0, 0, 1.]) + np.sin(a_)[:, None] * y); c = o + d * 2.20; g.add(np.vstack([c + d * .02, c + R]), unit(np.vstack([d, d + R * .3])), np.vstack([[.5, .5], .5 + .5 * np.stack([np.cos(a_), np.sin(a_)], 1)]), [[0, 1 + i, 1 + (i + 1) % 16] for i in range(16)], 'glass')
    orient(g); return g
def screen():
    g = Geo(); c, w, h = SCREEN; x, y = np.array([0, 0, 1.]), np.array([0, 1., 0]); P = np.array([[c + y * h / 2 - x * w / 2, c + y * h / 2 + x * w / 2], [c - y * h / 2 - x * w / 2, c - y * h / 2 + x * w / 2]]); g.grid(P, [[[0, 0], [1, 0]], [[0, 1], [1, 1]]], 'screen', N=np.broadcast_to((-1., 0, 0), P.shape)); orient(g); return g
def boxes():
    C, O = (lambda n, lo, hi, **k: tbox('COL_' + n, lo, hi, **k)), (lambda n, lo, hi, **k: tbox('OUT_' + n, lo, hi, **k)); x, z = POOL; r = []
    r += [C('floor_fore', (-1.75, -.3, z), (1.75, 0, 8.35)), C('floor_aft', (-1.75, -.3, ZA), (1.75, 0, -z)), C('floor_port', (x, -.3, -z), (1.75, 0, z)), C('floor_star', (-1.75, -.3, -z), (-x, 0, z)), C('ceiling', (-1.2, 2.95, ZA), (1.2, 3.3, 7.6)), C('bulkhead_aft', (-2.1, 0, ZA - .3), (2.1, 3.2, ZA)), C('dome_front', (-1.7, 0, 8.35), (1.7, 3, 8.65))]
    for s, n in ((1, 'port'), (-1, 'star')):
        r += [C('wall_' + n, (s * 1.69, 0, ZA), (s * 2.3, 2.2, 7.42)), C('shoulder_' + n, (s * 1.20, 2.15, ZA), (s * 2.2, 3.1, 7.42)), C('dome_' + n, (s * 1.40, 0, 7.42), (s * 2.0, 2.4, 8.35)), C('rim_' + n, (s * x, -1.2, -z - .09), (s * (x + .09), .16, z + .09)), C('console_' + n, (s * .60, 0, 7.02), (s * 1.66, .92, 8.02))]
        for q, zf in zip('abc', FRAMES): r += [C(f'frame_{q}_{n}', (s * 1.27, 0, zf - .085), (s * 2.1, 2.2, zf + .085))]
    for q, zf in zip('abc', FRAMES): r += [C(f'frame_{q}_top', (-1.4, 2.78, zf - .085), (1.4, 3.2, zf + .085))]
    r += [C('rim_fore', (-x, -1.2, z), (x, .16, z + .09)), C('rim_aft', (-x, -1.2, -z - .09), (x, .16, -z)), C('ladder_rail', (-.27, 0, -1.53), (.27, .88, -1.29)), C('seat', (-.27, 0, 6.98), (.27, 1.10, 7.56)), C('column', (-.10, 0, 7.86), (.10, .92, 8.08)),
          C('desk', (.80, 0, 3.95), (1.96, .76, 6.15)), C('desk_top', (1.35, .76, 3.95), (1.96, 1.40, 6.15)), C('cabinet', (.93, 0, 2.60), (1.96, 1.45, 3.87)), C('chart', (-1.98, 0, 3.95), (-.85, .92, 6.15)), C('radio', (-1.98, 0, 2.60), (-.93, 1.45, 3.87)),
          C('tanks', (1.62, 0, -1.12), (1.95, 1.25, 1.06)), C('suits', (-1.75, .6, -.45), (-1.50, 2.3, .85)), C('workbench', (-1.75, 0, 1.38), (-.80, 1.0, 2.28)), C('fins', (1.20, 0, 1.38), (1.75, .75, 2.28)), C('locker', (1.10, 0, -2.08), (1.76, 1.95, -1.36)), C('compressor', (-1.75, 0, -2.08), (-.98, 1.05, -1.36)),
          C('bunks', (-1.98, 0, -6.30), (-.90, 2.0, -4.13)), C('nook', (-1.90, 0, -4.05), (-1.03, .50, -2.42)), C('galley', (.92, 0, -4.57), (1.98, 1.2, -2.43)), C('table', (1.03, 0, -5.87), (1.92, .78, -5.13)), C('bench_a', (1.0, 0, -6.32), (1.85, .45, -5.88)), C('bench_b', (1.0, 0, -5.14), (1.85, .45, -4.70))]
    B = [(.94, -1.20, -.75), (1.60, -.75, -.25), (2.02, -.25, .35), (2.27, .35, 1.95), (2.02, 1.95, 2.55), (1.60, 2.55, 3.05), (.94, 3.05, 3.45)]
    for i, (w, a, b) in enumerate(B):
        if b <= 1.96:                                                                                              # leave the pool shaft open, from under the boat up to the ceiling of the wet room
            r += [O(f'hull{i}_fore', (-w, a, z), (w, b, 7.5)), O(f'hull{i}_aft', (-w, a, -6.6), (w, b, -z))]
            for s, n in ((1, 'port'), (-1, 'star')): r += [O(f'hull{i}_{n}', (s * x, a, -z), (s * max(w, x + .13), b, z))]
        else: r += [O(f'hull{i}', (-w, a, -6.6), (w, b, 7.5))]
    for i, (z0, z1, w) in enumerate(((7.5, 8.3, 1.62), (8.3, 8.95, 1.30), (8.95, 9.5, .72))): r += [O(f'dome{i}', (-w, CY - w, z0), (w, CY + w, z1))]
    r += [O('dome_side', (-1.86, .45, 7.5), (1.86, 1.85, 8.2))]
    for i, (z0, z1, w) in enumerate(((-7.6, -6.6, 1.75), (-8.5, -7.6, 1.15), (-9.4, -8.5, .52))): r += [O(f'stern{i}', (-w, CY - w, z0), (w, CY + w, z1))]
    for s, n in ((1, 'port'), (-1, 'star')):
        r += [O('tank_' + n, (s * 1.7, -.50, -4.6), (s * 2.80, .42, 5.3)), O('skid_' + n, (s * 1.44, -2.70, -3.95), (s * 1.66, -2.48, 4.9)), O('skid_up_' + n, (s * 1.44, -2.62, 4.7), (s * 1.66, -1.95, 5.45)), O('duct_' + n, (s * 1.24, CY - .60, -8.62), (s * 2.46, CY + .60, -8.08)), O('plane_' + n, (s * 2.4, CY - .06, -8.74), (s * 2.86, CY + .06, -8.14))]
        for q, zs in zip('abc', (-2.75, .15, 3.05)): r += [O(f'strut_{q}_{n}', (s * 1.42, -2.6, zs - .13), (s * 1.60, -.5, zs + .13))]
    r += [O('tower', (-.66, 3.2, -1.5), (.66, 4.90, 1.2)), O('mast', (-.05, 4.8, -.20), (.05, 6.15, -.10)), O('fin_up', (-.08, 2.2, -9.45), (.08, 4.0, -7.6)), O('fin_low', (-.08, -1.7, -9.45), (.08, .1, -7.6)), O('basket', (-.62, -1.68, 7.20), (.62, -1.22, 8.08)), O('chin', (-1.0, -1.05, 7.2), (1.0, -.55, 8.40))]; return r
def empties():
    q = dict(px=quat((0, 1, 0), 90), nx=quat((0, 1, 0), -90), pz=[0, 0, 0, 1.], nz=quat((0, 1, 0), 180), dn=quat((1, 0, 0), 90), up=quat((1, 0, 0), -90)); A = lambda n, t, k: anchor(n, t, q[k] if isinstance(k, str) else face(k)); c, n = BOARD
    r = [A('desk', (.42, 0, 5.05), 'px'), A('chart', (-.45, 0, 5.05), 'nx'), Node('board', t=c + n * .022, q=face(n), scale=(BW, BH, 1)), A('seat', (0, .50, 7.32), 'pz'), A('eye_helm', (0, 1.30, 7.48), 'pz'), A('locker', (.60, 0, -1.72), 'px'), A('tanks', (1.28, 0, 0), 'px'), A('bench', (-.48, 0, 2.12), 'nx'), A('bunk', (-.48, 0, -5.2), 'nx'), A('radio', (-.62, 0, 3.22), 'nx'), A('galley', (.50, 0, -3.5), 'px'),
         A('ladder_top', (0, 0, -1.72), 'pz'), A('ladder_bottom', (0, -2.0, -.80), 'nz'), A('odessa', (-.50, 0, 4.2), 'nx'), A('tobias', (-.50, .58, 1.65), 'nx'), A('lamp_helm', (0, 2.62, 6.85), 'dn'), A('lamp_lab', (0, 2.72, 4.4), 'dn'), A('lamp_wet', (0, 2.56, 0), 'dn'), A('lamp_quarters', (0, 2.66, -4.2), 'dn'), A('beacon', (0, 6.11, -.15), 'up')]
    for i, (x, z) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1))): r += [A(f'flood_{i + 1}', FLOOD * [x, 1, z], (x * .22, -1, z * .22))]
    for s, k in ((1, 'l'), (-1, 'r')): r += [A('search_' + k, SEARCH_L * [s, 1, 1], (s * .08, -.22, 1)), A('tower_' + k, TOWER_L * [s, 1, 1], (s * .10, -.16, 1))]
    return r
def main():
    H, hc, hn, ho = subtex.cached('hull_sheet'); K, kc, kn, ko = subtex.cached('cabin_sheet'); TH, tc, BK = subthings.cached('things'); sh = subtex.shrink; say('sheets')
    hull = [outside(H, 0), outside(H, 1), far(H, glow)]; room = [inside(K, TH, BK, 0), inside(K, TH, BK, 1)]; pr = prop(H); yk = yoke(K, TH); lm = lamps(); say('hull', [g.tris for g in hull], 'interior', [g.tris for g in room], 'prop', pr.tris, 'yoke', yk.tris, 'lamps', lm.tris)
    rho, ids = lightmap.layout([room[0], yk]); say(f'light map: {rho:.1f} texels per metre, {(ids > 0).mean():.0%} used, {ids.max()} charts'); here = [room[0], yk.copy().move((0, .78, 7.95))]; f = OUT / 'lantern_light.npy'
    if 'bake' in sys.argv: L = lightmap.bake(here, {'cabin': kc, 'things': tc}, BAKE, WORLD, ids, samples=int(next((a[2:] for a in sys.argv if a.startswith('s=')), 128))); np.save(f, L.astype(np.float32)); say('baked')
    L = np.load(f).astype(float) if f.exists() else np.ones((1024, 1024, 3)) * .5; L = lightmap.smooth(lightmap.denoise(L, ids), ids, 1, .45) + .010; say('light: median', np.round(np.median(L[ids > 0], 0), 3), '99%', np.round(np.percentile(L[ids > 0], 99, axis=0), 2)); lightmap.to_vertices(room[1], here, L)
    if not QUICK:
        bo = occluder([hull[0]])
        for i, g in enumerate(hull): apply_ao(g, bake_ao(g, bo, 40 if i == 0 else 24, 2.2, 1.1, .12, bias=.004 if i == 0 else .06, insets={'skin': .10}))
        apply_ao(pr, bake_ao(pr, occluder([pr]), 24, .5)); say('hull ao')
    lp = lightmap.encode(L); (OUT / 'lantern_light.png').write_bytes(lp)
    M = {'hull': Mat('hull', hc, sh(hn, 1024, 1024), sh(ho, 512, 512)), 'cabin': Mat('interior', kc, sh(kn, 1024, 1024), sh(ko, 512, 512), light=lp), 'things': Mat('things', tc, rough=.72, metal=0., light=lp), 'glass': Mat('glass', factor=(.62, .80, .80, .14), mode='BLEND', rough=.06, metal=0., double=True), 'screen': Mat('screen', factor=(.02, .03, .035, 1), rough=.25, metal=0.), 'glow': Mat('glow', factor=(.02, .02, .02, 1), emissive=(1, 1, 1), emissive_tex=GPNG, rough=.4, metal=0.)}
    px = np.array(PROP); N = [*[Node(f'hull_LOD{i}', g) for i, g in enumerate(hull)], *[Node(f'interior_LOD{i}', g, colors=i > 0) for i, g in enumerate(room)], Node('glass', glass(), colors=False), Node('prop_l', t=px, children=[Node('prop_l_mesh', pr)]), Node('prop_r', t=px * [-1, 1, 1], children=[Node('prop_r_mesh', pr.copy().move(scale=(-1, 1, 1)))]), Node('yoke', t=(0, .78, 7.95), children=[Node('yoke_mesh', yk, colors=False)]), Node('screen', screen(), colors=False), Node('lamps', lm, colors=False), *empties(), *boxes()]
    write_glb(str(OUT / 'lantern.glb'), N, M); say('written', (OUT / 'lantern.glb').stat().st_size // 1024, 'kB')
if __name__ == '__main__': main()
