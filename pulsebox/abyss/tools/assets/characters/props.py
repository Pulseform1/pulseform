"""What the divers carry, modelled here with distance functions: the camera housing, the hand lamp and the scooter.
Frame of every prop: metres, Y up, forward = +Z, the diver's left = +X, origin between the two grips (lamp: in the palm).
Grips are empties like the ones in the hands of the characters: +Y along the bar with the thumb end up, +Z the way the knuckles point.
    python -I props.py [dive_camera dive_lamp scooter] [--draft]"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))                                                # runs in isolated mode (python -I): the inputs are downloads
import mh, geom, glb, suit, dive, anims
import solid as sd
from geom import Part, unit
from atlas import smoothstep, Noise, srgb2lin, sample
from build import Group, bake, simplify, log
from gear import matte, metal, grime, nz_, FONT

col = suit.col; HERE = os.path.dirname(os.path.abspath(__file__)); HAND = os.path.normpath(HERE + '/../../../assets/fonts/hand.woff2')


# ---------------------------------------------------------------- helpers


def solid(name, shapes, lo, hi, mats, extra=None, h=.0010, keep=20000, ppm=1000, facing={}, lodw=1., mirror=False, small=.00006, half=False):
    """shapes: [(distance function, material)]. facing: {chart label: density factor} (labels: 0 +X, 1 -X, 2 +Y, 3 -Y, 4 +Z, 5 -Z). mirror: add the twin at -X with the same texels; half: the shapes cross x = 0, keep only the left half (and mirror it)"""
    f = sd.join(*[s for s, _ in shapes]); p = halved(name, f, lo, hi, h, keep, small) if half else sd.part(name, f, lo, hi, np.zeros(1), h, keep, small=small); lab = sd.box_charts(p.P, p.F, small=small)[0]; mirror = mirror or half; k = np.array([facing.get(i, 1.) for i in range(6)])[lab]; one = np.array([np.median(k[p.iso == c]) for c in range(p.iso.max() + 1)])[p.iso]; p.charts = p.UV * (ppm * one)[:, None, None] + (p.iso * 7000.)[:, None, None]; ids = np.array([m for _, m in shapes])

    def shader(ctx):
        P, N = ctx['P'], ctx['N']; q = P.astype(np.float32); D = np.stack([s(q) for s, _ in shapes]); i = ids[D.argmin(0)]; out = dict(color=np.zeros((len(P), 3)), rough=np.zeros(len(P)), metal=np.zeros(len(P)), hgt=np.zeros(len(P)), ao=np.ones(len(P))); e = np.clip((f((P - N * .006).astype(np.float32)) + .006) / .0009, 0, 1)          # 0 on flat faces, 1 on outer edges
        for m in np.unique(i):
            s = i == m; r = mats[m](dict(P=P[s], N=N[s], edge=e[s]))
            for a, v in r.items(): out[a][s] = v
        if extra: extra(P, i, out, N)
        return out
    p.shader = shader; p.lodw = lodw; return twin(p) if mirror else p


def halved(name, f, lo, hi, h, keep, small):
    """mesh of the part at x > 0; the cut lies exactly on x = 0 and stays open"""
    P, F, N = sd.mesh(sd.both(f, lambda P: -P[:, 0]), (-3 * h, lo[1], lo[2]), hi, h); c = P[F].mean(1); n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F[~((c[:, 0] < h * .45) & (unit(n)[:, 0] < -.7))]; u, inv = np.unique(F, return_inverse=True); P, F, N = P[u], inv.reshape(-1, 3), N[u]; e = P[:, 0] < h * .6; P[e, 0] = 0; N[e] = unit(sd.normal(f, P[e], h * .5) * [0, 1, 1] + 1e-9); P, F, N = sd.thin(P, F, N, keep, name) if len(F) > keep else (P, F, N); lab, UV, c = sd.box_charts(P, F, small=small); p = Part(name, P, F, UV, np.zeros((len(P), 1)), N=N); p.charts = UV * 1.; p.iso = c; return p


def far(name, shapes, lo, hi, tris, like, h=.0028, ppm=260, mirror=False):
    """a plain stand-in for the second detail level: few triangles, coloured by the full model `like`, with the exact normals of its own shapes"""
    f = sd.join(*shapes); P, F, N = sd.mesh(f, lo, hi, h); P, F, N = sd.thin(P, F, N, tris, name, .25); lab, UV, c = sd.box_charts(P, F, small=.0002); p = Part(name, P, F, UV, np.zeros((len(P), 1)), N=N); p.charts = UV * ppm + (c * 7000.)[:, None, None]; p.lod = 1; log('  far', name, len(F))

    def shader(ctx):
        P, N = ctx['P'], ctx['N']; n = sd.normal(f, P, .0008); r = like.shader(dict(P=P, N=n)); r['hgt'] = 0 * r['hgt']; r['nrm'] = n; return r
    p.shader = shader; q = twin(p) if mirror else p; q.lod = 1; return q


def twin(p):
    """mirror copy at -X that shares the texels"""
    q = p.copy(); q.P = p.P * [-1, 1, 1]; q.N = p.nrm() * [-1, 1, 1]; q.F = p.F[:, ::-1]; q.UV = p.UV[:, ::-1]; o = geom.merge([p, q], p.name); o.side = np.r_[np.ones(len(p.F)), -np.ones(len(p.F))]; o.mirror = np.ones(len(o.F), bool); o.charts = np.concatenate([p.charts, p.charts[:, ::-1]]); o.shader, o.lodw = p.shader, p.lodw
    if hasattr(p, 'attr'): o.attr = {a: np.r_[b, b] for a, b in p.attr.items()}
    return o


def paint(tone, tone2, rough=.52, seed=0, wear=.6, dimple=.00016):
    """hammered enamel on aluminium, rubbed bright along the edges"""
    def f(ctx):
        P = ctx['P']; a, b, c = grime(P, seed); h = nz_(P + 1.7, 260); k = col(*tone)[None] * (1 - a[:, None]) + col(*tone2) * a[:, None]; k = k * np.exp((c - .5) * .10 + (b - .5) * .12)[:, None]; e = ctx.get('edge', np.zeros(len(P))); w = smoothstep(.62, .80, e * .95 + (b - .5) * .55 + .10 * wear) * wear; s = smoothstep(.80, .84, nz_(P * [1, .16, 1] + 3.3, 130)) * .35 * wear; w = np.clip(np.maximum(w, s), 0, 1); al = col(168, 170, 170) * np.exp((c - .5) * .3)[:, None]; k = k * (1 - w[:, None]) + al * w[:, None]; dirt = smoothstep(.5, .75, a) * .12; k = k * (1 - dirt)[:, None]; return dict(color=np.clip(k, .004, .9), rough=np.clip(rough + (b - .5) * .12 - w * .14, .2, 1), metal=np.clip(w * .85, 0, 1), hgt=(h - .5) * dimple * (1 - w) - w * .00006)
    return f


def anodised(tone=(52, 52, 52), rough=.38, seed=0, wear=.5):
    def f(ctx):
        P = ctx['P']; a, b, c = grime(P, seed); e = ctx.get('edge', np.zeros(len(P))); w = smoothstep(.66, .84, e * .95 + (b - .5) * .5 + .08 * wear) * wear; k = col(*tone)[None] * np.exp((c - .5) * .15 + (b - .5) * .2)[:, None]; k = k * (1 - w[:, None]) + col(158, 158, 156) * w[:, None]; return dict(color=np.clip(k, .004, .9), rough=np.clip(rough + (b - .5) * .15 - w * .08, .15, 1), metal=np.clip(.35 + w * .5, 0, 1), hgt=(c - .5) * .00004)
    return f


flat = lambda c, rough=.5, metal_=0.: lambda ctx: dict(color=np.tile(col(*c), (len(ctx['P']), 1)), rough=np.full(len(ctx['P']), rough), metal=np.full(len(ctx['P']), metal_), hgt=np.zeros(len(ctx['P'])))


def hold_of(c, lean, s):
    """(position, rotation) of the grip empty on side s"""
    return c * [s, 1, 1], dive.lean_frame(s, lean)


def ribs(shape, axis_o, R, n, depth):
    """fluted knob: shape in a local frame (axis = Z) with n grooves"""
    return lambda P: (lambda q: shape(q) + np.float32(depth) * (.5 + .5 * np.cos(np.arctan2(q[:, 1], q[:, 0]) * n)))((P - np.float32(axis_o)) @ np.float32(R))


def tube_part(name, way, rad, n, seg, shader, ppm=500, lodw=1., mirror=False):
    from gear import tube
    C = sd.curve(np.array(way, float), n); p = tube(name, C, rad, seg, np.zeros((n, 1))); p.charts = geom.metric_charts(p, ppm); p.shader = shader; p.lodw = lodw; return twin(p) if mirror else p


def quad(name, c, x, y, w, h):
    """a flat rectangle: UV 0..1 with v up; x to the right as seen by its reader, y up"""
    c, x, y = (np.array(a, float) for a in (c, x, y)); P = np.array([c - x * w - y * h, c + x * w - y * h, c + x * w + y * h, c - x * w + y * h]); return P, np.tile(np.cross(x, y), (4, 1)), np.array([[0, 1, 2], [0, 2, 3]]), np.array([[0, 1], [1, 1], [1, 0], [0, 0]], float)


def write(name, parts, tris, nodes, empties, size=1024, seed=60, draft=False, extra=None, blockers=(), ppm=900, ao=.07):
    """bake one atlas and save <name>.glb. nodes: {node: (part indices, origin or None)}; extra(G) may add more meshes"""
    for p in parts: p.W = np.zeros((len(p.P), 1))
    g = Group(name, parts, size, ppm, margin=3); cfg = dict(ao_dist=ao, bump=1., ao_color=.35, seed=seed, tris={name: tris}); simplify([g], None, cfg); c, n, o = bake(g, None, cfg, geom.bvh(parts + list(blockers)), draft, None); G = glb.Glb(); half = lambda im: np.asarray(Image.fromarray(im).resize((im.shape[1] // 2, im.shape[0] // 2), Image.LANCZOS)); m = G.material(name, color=G.image(c, name=name + '_color'), normal=G.image(n, name=name + '_normal'), orm=G.image(half(o), name=name + '_orm')); info = {}
    for nm, (sel, lod, org) in nodes.items():
        I = g.lods[lod]; I = I[np.isin(g.vown[I[:, 0]], sel)]; u, inv = np.unique(I, return_inverse=True); v = g.vi[u]; uv = g.vuv[u].copy(); uv[:, 1] = 1 - uv[:, 1]; org = np.zeros(3) if org is None else np.array(org, float); G.node(nm, None, translation=org.tolist(), mesh=G.mesh(nm, [G.prim(g.P[v] - org, g.N[v], inv.reshape(-1, 3), m, uv)])); info[nm] = len(I)
    if extra: info.update(extra(G) or {})
    for nm, (p, R) in empties.items(): G.node(nm, None, translation=np.round(p, 5).tolist(), rotation=anims.m2q(np.array(R)[None])[0].round(6).tolist())
    os.makedirs(mh.RAW + '/out', exist_ok=True); G.save(f'{mh.RAW}/out/{name}.glb'); json.dump(dict(tris=info, empties={k: np.round(p, 4).tolist() for k, (p, _) in empties.items()}), open(f'{mh.RAW}/out/{name}.json', 'w')); log(name, info)
    for x, y in (('c', c), ('n', n), ('o', o)): Image.fromarray(y).save(f'{mh.RAW}/renders/{name}_{x}.png')


# ---------------------------------------------------------------- the camera housing


SCREEN = np.array([.0120, -.0050]), np.array([.0330, .0220]), -.0522                                       # middle, half size, depth of the rear display


BUTTONS = [(.0635, .0235, .0046), (.0635, .0070, .0046), (.0635, -.0095, .0046), (.0635, -.0260, .0046), (-.0585, -.0375, .0048), (-.0400, -.0375, .0048), (-.0530, .0345, .0058)]                 # x, y, radius; the last one is red


def back_decal():
    """engraved words and the owner's strip of tape on the rear door (150 x 116 mm, 12 px per mm, seen from behind)"""
    k = 12; W, H = 150 * k, 116 * k; ink = Image.new('L', (W, H), 0); d = ImageDraw.Draw(ink); at = lambda x, y: (W / 2 - x * 1000 * k, H / 2 - y * 1000 * k); jost = ImageFont.truetype(FONT, int(2.3 * k)); T = lambda t, x, y, a='mm': d.text(at(x, y), t, fill=255, font=jost, anchor=a)
    for (x, y, r), t in zip(BUTTONS, ('PLAY', 'MENU', 'INFO', 'DEL', 'ISO', 'WB', 'REC')): T(t, x, y + r + .0032)
    d.line([at(.0660, -.0430), at(.0610, -.0430)], fill=255, width=4)
    tape = Image.new('RGB', (64 * k, 16 * k), (214, 204, 172)); td = ImageDraw.Draw(tape); hand = ImageFont.truetype(HAND, int(13.2 * k)); td.text((32 * k, 8.3 * k), 'L. VALE', fill=(28, 34, 58), font=hand, anchor='mm', stroke_width=int(.16 * k), stroke_fill=(28, 34, 58)); return np.asarray(ink, np.float32)[..., None] / 255, srgb2lin(np.asarray(tape, np.float32) / 255)


def dive_camera(draft=False):
    cyl, box, join, cut = sd.cyl, sd.box, sd.join, sd.cutout; ink, tape = back_decal(); (sx, sy), (sw, sh), sz = SCREEN; Z = lambda x, y, z0, z1, r, e=.0008: cyl((x, y, z0), (x, y, z1), r, e); Y = lambda x, z, y0, y1, r, e=.0008: cyl((x, y0, z), (x, y1, z), r, e)
    # the box: front shell, rear door with a groove between them, viewfinder hump
    shell = join(box((0, 0, .0020), (.0740, .0560, .0400), .0130), box((0, -.001, .0400), (.0610, .0500, .0110), .0110), box((0, .0640, -.0040), (.0285, .0125, .0290), .0085), k=.006); door = box((0, 0, -.0445), (.0755, .0575, .0070), .0034); eye = cut(Z(0, .0660, -.0580, -.0300, .0165, .0018), Z(0, .0660, -.0700, -.0545, .0122)); shoe = cut(box((0, .0785, -.004), (.0125, .0035, .0120), .0012), box((0, .0820, -.002), (.0085, .0035, .0200)), box((0, .0790, -.002), (.0100, .0014, .0200)))
    bez = cut(box((sx, sy, -.0520), (sw + .0070, sh + .0068, .0024), .0020), box((sx, sy, -.0560), (sw + .0010, sh + .0010, .0054), .0016)); window = box((sx, sy, sz + .0050), (sw + .002, sh + .002, .0048))
    port = join(Z(0, 0, .0460, .0590, .0535, .0012), Z(0, 0, .0700, .0835, .0590, .0022)); ring = ribs(sd.revolve([(0, -.0055), (.0545, -.0055), (.0545, .0055), (0, .0055)], .0006), (0, 0, .0648), np.eye(3), 40, .0009); knob1 = ribs(sd.revolve([(0, 0), (.0130, 0), (.0130, .0125), (0, .0125)], .0010), (-.0500, .0555, -.0100), sd.frame(0, y=(0, 0, 1), z=(0, 1, 0)), 14, .0011); knob2 = ribs(sd.revolve([(0, 0), (.0100, 0), (.0100, .0100), (0, .0100)], .0010), (.0500, .0555, -.0120), sd.frame(0, y=(0, 0, 1), z=(0, 1, 0)), 12, .0010); plugs = sd.either(join(Y(.0450, .0200, .0540, .0610, .0095), Y(.0450, .0200, .0600, .0720, .0068)))
    wheel = ribs(cut(sd.revolve([(0, -.0010), (.0142, -.0010), (.0142, .0052), (0, .0052)], .0010), sd.revolve([(0, .0030), (.0082, .0030), (.0082, .02), (0, .02)])), (-.0485, -.0085, -.0510), sd.frame(0, y=(0, 1, 0), z=(0, 0, -1)), 22, .0007); rocker = join(box((-.0485, .0180, -.0530), (.0105, .0048, .0034), .0024))
    latch = join(box((-.0790, .0000, -.0330), (.0030, .0190, .0080), .0024), cyl((-.0720, -.0130, -.0330), (-.0835, -.0130, -.0330), .0075, .0012)); hinge = join(*[cyl((.0775, y - .009, -.0370), (.0775, y + .009, -.0370), .0045, .0010) for y in (.028, -.028)]); lever = join(sd.capsule((-.0700, .0330, .0240), (-.0960, .0420, .0350), .0036), box((-.1000, .0400, .0380), (.0095, .0085, .0022), .0018), cyl((-.0720, .0330, .0150), (-.0720, .0330, .0300), .0062, .001), k=.002)
    tray = join(box((0, -.0620, .000), (.0960, .0042, .0135), .0022), sd.either(box((.0880, .0490, .0040), (.0200, .0040, .0075), .0020)), sd.either(cyl((.0350, -.0700, 0), (.0350, -.0600, 0), .0075, .001)), k=.0)
    S = [(shell, 0), (door, 0), (eye, 7), (shoe, 4), (bez, 7), (window, 6), (port, 7), (ring, 7), (knob1, 7), (knob2, 7), (plugs, 4), (wheel, 7), (rocker, 2), (latch, 4), (hinge, 4), (lever, 4), (tray, 1)]; mats = [paint((126, 134, 134), (108, 116, 117), .50, 61, .7), anodised((50, 50, 50), .40, 62), matte((40, 40, 40), .50, 63, salt=.15), None, metal((.60, .60, .59), .28, 64), matte((168, 44, 30), .42, 65, salt=.1, wear=.3), flat((7, 7, 8), .10), anodised((44, 44, 44), .42, 67, 0.)]

    def rear(P, i, o, n):
        x, y, z = P.T; back = (n[:, 2] < -.6) & (i == 0) & (z < -.046); u = np.stack([.5 - x / .150, .5 + y / .116], 1); t = sample(ink, u, False)[:, 0] * back; o['color'] = o['color'] * (1 - .85 * t[:, None]) + col(238, 236, 226) * .85 * t[:, None]; o['hgt'] -= t * .00012
        # screws in the corners of the door
        for a in (1, -1):
            for b in (1, -1): r = np.hypot(x - a * .0672, y - b * .0492); s = back & (r < .0036); o['color'][s] = np.array([.42, .42, .41]); o['metal'][s] = .9; o['rough'][s] = .32; sl = s & (np.abs((x - a * .0672) * .6 + (y - b * .0492) * .8) < .00055); o['color'][sl] *= .12; o['hgt'] -= np.exp(-((r - .0040) / .0005) ** 2) * back * .0004 + sl * .0006
        for j, (a, b, r0) in enumerate(BUTTONS):
            r = np.hypot(x - a, y - b); s = back & (r < r0 + .0030)
            if not s.any(): continue
            rr = r[s]; cap = smoothstep(r0 + .0001, r0 - .0003, rr); gap = np.exp(-((rr - r0 - .0003) / .00035) ** 2); coll = smoothstep(r0 + .0006, r0 + .0009, rr) * smoothstep(r0 + .0027, r0 + .0023, rr); tone = col(150, 40, 28) if j == 6 else col(44, 44, 44); o['color'][s] = o['color'][s] * (1 - cap - coll)[:, None].clip(0) + (tone * (1 + .5 * smoothstep(r0 * .9, r0 * .5, rr)[:, None])) * cap[:, None] + np.array([.40, .40, .39]) * coll[:, None]; o['color'][s] *= (1 - .85 * gap)[:, None]; o['metal'][s] = o['metal'][s] * (1 - cap - coll).clip(0) + .85 * coll; o['rough'][s] = o['rough'][s] * (1 - cap - coll).clip(0) + .42 * cap + .28 * coll; o['hgt'][s] = o['hgt'][s] * (1 - cap - coll).clip(0) + cap * (.0010 + .0007 * smoothstep(r0, r0 * .3, rr)) + coll * .0008 - gap * .0006
        # the strip of tape
        ca, sa = np.cos(np.radians(1.8)), np.sin(np.radians(1.8)); a, b = x - .0165, y - .0395; tx, ty = a * ca + b * sa, -a * sa + b * ca; fr = nz_(P + 7.7, 420); w = back * smoothstep(.0315, .0311, np.abs(tx) + (fr - .5) * .0016) * smoothstep(.0071, .0068, np.abs(ty) + (fr - .5) * .0004); tc = sample(tape, np.stack([.5 - tx / .064, .5 + ty / .016], 1), False) * np.exp((nz_(P, 90) - .5) * .30 + np.sin(tx * 5200) * .025)[:, None]; soil = smoothstep(.55, .8, nz_(P + 2.2, 60)) * .30 + smoothstep(.0045, .0072, np.abs(ty)) * .22; tc = tc * (1 - soil[:, None] * np.array([.8, 1., 1.15])); w3 = w[:, None]; o['color'] = o['color'] * (1 - w3) + tc * w3; o['rough'] = o['rough'] * (1 - w) + .78 * w; o['metal'] = o['metal'] * (1 - w); o['hgt'] = o['hgt'] * (1 - w) + w * (.00028 + (fr - .5) * .00005)
        g_ = np.exp(-((z + .0378) / .0007) ** 2) * (i == 0) * (np.abs(n[:, 2]) < .5); o['hgt'] -= g_ * .0009; o['color'] *= (1 - .55 * g_)[:, None]                                                                    # joint between shell and door
        gl = (i == 7) & (np.hypot(x, y - .066) < .0123) & (z < -.050) & (n[:, 2] < -.8); o['color'][gl] = np.array([.006, .008, .012]); o['rough'][gl] = .06; o['metal'][gl] = 0
        mk = (n[:, 1] > .8) & (i == 7) & (np.hypot(x + .050, z + .010) < .012); ln = mk & (np.abs(x + .050) < .0009) & (z > -.010); o['color'][ln] = .55
    B = solid('cam_body', S, (-.114, -.074, -.062), (.112, .104, .088), mats, rear, .00085, 26000, 1300, {5: 2.75, 2: 1.45, 4: .85, 3: .6}, small=.00005)
    # grip with finger grooves, its end caps and the ball for the arm
    o, R = hold_of(dive.CAM_HOLD, dive.CAM_LEAN, 1); L = lambda f: sd.at(o, R, f); groove = lambda P: (lambda y, a, r: np.maximum(r - (.0158 + .0018 * np.sin(a) ** 2 + .0009 * np.cos((y + .004) / .0215 * 2 * np.pi) * np.clip(np.sin(a), 0, 1) - .22 * np.maximum(np.abs(y) - .036, 0) ** 1.4), np.abs(y) - .0480))(P[:, 1], np.arctan2(P[:, 2], P[:, 0]), np.hypot(P[:, 0], P[:, 2])) * .85 - .0010; caps = lambda P: np.minimum(sd.cyl((0, .0470, 0), (0, .0560, 0), .0172, .0014)(P), sd.cyl((0, -.0580, 0), (0, -.0480, 0), .0172, .0014)(P)); ball = join(sd.cyl((0, .0540, 0), (0, .0660, 0), .0060, .0006), sd.sphere((0, .0725, 0), .0108)); top = o + R @ np.array([0, .0725, 0])

    def chequer(P, i, o_, n): q = (P - o) @ R; a = np.arctan2(q[:, 2], q[:, 0]) * .0165; v = np.maximum(np.abs(np.mod((a + q[:, 1]) / .0030, 1) - .5), np.abs(np.mod((a - q[:, 1]) / .0030, 1) - .5)); s = (i == 2) * smoothstep(.030, .026, np.abs(q[:, 1])); o_['hgt'] -= s * smoothstep(.36, .48, v) * .00045; o_['color'] *= (1 - .35 * s * smoothstep(.36, .48, v))[:, None]
    G1 = solid('cam_grip', [(L(groove), 2), (L(caps), 1), (L(ball), 1)], (.066, -.066, -.036), (.130, .090, .034), mats, chequer, .0009, 9000, 1100, {5: 2.0, 2: 1.4}, .9, True)
    # jointed arm and strobe
    b1, b2 = np.array([.1580, .1080, -.0220]), np.array([.2060, .0980, .0260]); S0 = np.array([.2140, .0560, .0540]); clamp = lambda c, a: sd.cyl(c - a * .0085, c + a * .0085, .0145, .0025); bar = lambda a, b: (lambda d: join(sd.capsule(a + d * .010, b - d * .010, .0078)))(unit(b - a)); ax1 = unit(np.cross(b1 - top, b2 - b1)); arm = join(bar(top, b1), bar(b1, b2), k=.0); clamps = join(clamp(top, ax1), clamp(b1, ax1), clamp(b2, unit(np.array([.75, .1, -.65])))); neck = sd.capsule(b2, S0 + [-.002, .034, -.010], .0070); T = sd.frame(0, y=(0, 1, 0), z=(.07, 0, 1.)); A = lambda f: sd.at(S0, T, f)
    lamp = A(sd.revolve([(0, -.0460), (.0300, -.0460), (.0375, -.0400), (.0385, .0300), (0, .0300)], .0020)); head = A(sd.revolve([(0, .0280), (.0405, .0280), (.0425, .0330), (.0425, .0470), (.0370, .0480), (.0360, .0440), (0, .0440)], .0010)); dials = A(join(*[ribs(sd.revolve([(0, 0), (.0082, 0), (.0082, .0070), (0, .0070)], .0008), (x, .008, -.0455), sd.frame(0, y=(0, 1, 0), z=(0, 0, -1)), 10, .0009) for x in (.0135, -.0135)])); plug = A(sd.cyl((0, -.0170, -.0420), (0, -.0170, -.0560), .0070, .0008)); led = A(sd.sphere((0, -.0005, -.0465), .0030))

    def strobe(P, i, o_, n): q = (P - S0) @ T; r = np.hypot(q[:, 0], q[:, 1]); f = (q[:, 2] > .0425) & (r < .0356) & (i == 7); th = np.arctan2(q[:, 1], q[:, 0]); o_['color'][f] = (np.array([.62, .64, .62]) * (.80 + .20 * smoothstep(.2, .8, np.sin(q[:, 0] * 1150) * np.sin(q[:, 1] * 1150) * .5 + .5))[:, None])[f]; o_['rough'][f] = .22; o_['metal'][f] = 0; o_['hgt'][f] = ((np.sin(q[:, 0] * 1150) * np.sin(q[:, 1] * 1150)) * .0003)[f]; g_ = (i == 8) & (np.abs(q[:, 2] + .004) < .022); o_['hgt'] += g_ * smoothstep(.0, .5, np.sin(q[:, 2] / .0045 * np.pi)) * .0007; s = (i == 8) * smoothstep(.0014, .0010, np.abs(q[:, 2] - .0245)); o_['color'] = o_['color'] * (1 - s[:, None]) + col(176, 88, 40) * s[:, None]
    mats2 = mats + [matte((38, 38, 38), .46, 66, salt=.35), flat((190, 60, 34), .3)];
    G2 = solid('cam_strobe', [(arm, 1), (clamps, 4), (neck, 1), (lamp, 8), (head, 7), (dials, 7), (plug, 4), (led, 9)], (.076, .006, -.046), (.264, .132, .110), mats2, strobe, .0010, 14000, 930, {5: 2.1, 2: 1.3, 4: 1.15, 3: .6}, .95, True)
    B1 = far('far_body', [box((0, 0, -.004), (.0745, .0565, .0480), .008), box((0, .0650, -.0060), (.0270, .0130, .0320), .005), Z(0, 0, .0400, .0830, .0570, .003), Z(0, .0660, -.0580, -.0300, .0160, .002), box((0, -.0600, 0), (.0980, .0060, .0130), .002)], (-.12, -.08, -.075), (.12, .10, .10), 170, B); B2 = far('far_grip', [L(sd.cyl((0, -.0580, 0), (0, .0780, 0), .0170, .003))], (.06, -.075, -.045), (.14, .095, .045), 36, G1, mirror=True); B3 = far('far_strobe', [bar(top, b1), bar(b1, b2), sd.capsule(b2, S0 + [-.002, .034, -.010], .0090), A(sd.cyl((0, 0, -.0460), (0, 0, .0470), .0410, .003))], (.07, .0, -.055), (.27, .14, .115), 84, G2, mirror=True)
    wire = S0 + T @ np.array([0, -.0170, -.0560]); C1 = tube_part('cam_cable', [wire, wire + [-.006, -.002, -.016], [.1500, .0420, -.0380], [.1050, .0900, -.0200], [.0650, .0980, .0060], [.0450, .0860, .0200], [.0450, .0700, .0200]], .0030, 13, 4, coil(), 520, 4., True); parts = [B, G1, G2, C1, B1, B2, B3]
    P, N, F, U = quad('screen', (sx, sy, sz), (-1, 0, 0), (0, 1, 0), sw, sh)

    def more(G):
        m = G.material('screen', rgba=(.02, .03, .035, 1), rough=.12); G.node('screen', None, mesh=G.mesh('screen', [G.prim(P, N, F, m, U)])); a = np.radians([0, 14, 28, 43, 59, 82]); Rd = .0585; dome = dome_mesh(Rd, a, 26, .0720); g_ = G.material('lens', rgba=(.010, .016, .020, 1), rough=.05); G.node('dome', None, mesh=G.mesh('dome', [G.prim(*dome[:3], g_, dome[3])])); return {'screen': 2, 'dome': len(dome[2])}
    f = lambda s: (S0 * [s, 1, 1] + np.diag([s, 1, 1]) @ T @ np.array([0, 0, .0490]), sd.frame(0, y=(0, 1, 0), z=(.07 * s, 0, 1.))); write('dive_camera', parts, [3180, 430], {'dive_camera_LOD0': ([0, 1, 2, 3], 0, None), 'dive_camera_LOD1': ([4, 5, 6], 1, None)}, {'hold_l': hold_of(dive.CAM_HOLD, dive.CAM_LEAN, 1), 'hold_r': hold_of(dive.CAM_HOLD, dive.CAM_LEAN, -1), 'flash_l': f(1), 'flash_r': f(-1), 'port': (np.array([0, 0, .0700]), np.eye(3))}, 1024, 61, draft, more, ppm=900)


def dome_mesh(R, a, seg, z0):
    """glass cap of a sphere, open side toward -Z"""
    th = np.arange(seg) / seg * 2 * np.pi; P = np.concatenate([[[0, 0, z0 + R]]] + [np.stack([np.sin(t) * R * np.cos(th), np.sin(t) * R * np.sin(th), np.full(seg, z0 + np.cos(t) * R)], 1) for t in a[1:]]); N = unit(P - [0, 0, z0]); F = [[0, 1 + i, 1 + (i + 1) % seg] for i in range(seg)]
    for j in range(len(a) - 2):
        for i in range(seg): p, q, r, s = 1 + j * seg + i, 1 + j * seg + (i + 1) % seg, 1 + (j + 1) * seg + (i + 1) % seg, 1 + (j + 1) * seg + i; F += [[p, s, r], [p, r, q]]
    return P, N, np.array(F), (P[:, :2] / R * .5 + .5)


def coil(tone=(36, 36, 36), period=.0050):
    base = matte(tone, .58, 71, salt=.2)

    def f(ctx): r = base(ctx); w = np.sin(ctx['run'] / period * 2 * np.pi) * .5 + .5; r['hgt'] = r['hgt'] + w * .0011; r['color'] = r['color'] * (.5 + .5 * w)[:, None]; return r
    return f


# ---------------------------------------------------------------- the hand lamp


def dive_lamp(draft=False):
    """a lamp on a hard handle: the bar lies in the fist of the left hand, the lamp on the back of that hand"""
    cyl, box, join = sd.cyl, sd.box, sd.join; X = .0840; loop = join(sd.either(box((.0275, .0505, 0), (.0330, .0024, .0085), .0016), 1), box((.0590, 0, .0020), (.0024, .0529, .0140), .0016), k=.002); saddle = join(box((.0665, 0, -.0060), (.0090, .0110, .0190), .002), sd.at((X, 0, -.0060), np.eye(3), lambda P: np.maximum(np.abs(np.hypot(P[:, 0], P[:, 1]) - .0228) - .0022, np.abs(P[:, 2]) - .0120)), k=.002); S = [(loop, 0), (saddle, 0)]; mats = [anodised((58, 58, 58), .36, 81), matte((38, 38, 38), .72, 82, salt=.3), anodised((46, 46, 46), .36, 83, 0.), matte((186, 84, 36), .55, 84, salt=.3)]; turned = sd.frame(0, y=(0, 0, 1), x=(1, 0, 0))

    def look(P, i, o, n):
        z = P[:, 2]; r = np.hypot(P[:, 0] - X, P[:, 1]); t = i == 2; fin = t & (z > .0215) & (z < .0480); w = smoothstep(-.1, .4, np.sin(z / .0044 * 2 * np.pi)) * smoothstep(.0215, .0230, z) * smoothstep(.0480, .0465, z) * fin; o['hgt'] -= w * .0012; o['color'] *= (1 - .55 * w)[:, None]; kn = t & (z < -.0400) & (z > -.0500); a = np.arctan2(P[:, 1], P[:, 0] - X); o['hgt'] += kn * smoothstep(-.3, .3, np.sin(a * 26)) * .0004
        g = t & (r < .0221) & (z > .0560) & (n[:, 2] > .7); led = np.exp(-(r / .0062) ** 4); ring = np.exp(-((r - .0135) / .0040) ** 2); o['color'][g] = (np.array([.44, .46, .46]) * (.35 + .65 * ring)[:, None] * (1 - led)[:, None] + np.array([.78, .74, .50]) * led[:, None])[g]; o['rough'][g] = .10; o['metal'][g] = (ring * .6)[g]; o['hgt'][g] = 0
        s = (i == 1) * smoothstep(.35, .47, np.maximum(np.abs(np.mod((np.arctan2(P[:, 2], P[:, 0]) * .0122 + P[:, 1]) / .0034, 1) - .5), np.abs(np.mod((np.arctan2(P[:, 2], P[:, 0]) * .0122 - P[:, 1]) / .0034, 1) - .5))); o['hgt'] -= s * .0004; o['color'] *= (1 - .3 * s)[:, None]; b = t * smoothstep(.0012, .0008, np.abs(z + .0330)); o['color'] = o['color'] * (1 - b[:, None]) + col(176, 88, 40) * b[:, None]
    def part(name, pts, seg, at, R, which, ppm):
        p = lathe(name, pts, seg); p.P = at + p.P @ R.T; p.N = None
        if ((p.P - at - ((p.P - at) @ R[:, 1])[:, None] * R[:, 1]) * p.nrm()).sum(1).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
        p.charts = geom.metric_charts(p, ppm); p.attr = {}

        def shader(ctx):
            P, N = ctx['P'], ctx['N']; i = which(P); o = dict(color=np.zeros((len(P), 3)), rough=np.zeros(len(P)), metal=np.zeros(len(P)), hgt=np.zeros(len(P)), ao=np.ones(len(P)))
            for m in np.unique(i):
                for a, v in mats[m](dict(P=P[i == m], N=N[i == m])).items(): o[a][i == m] = v
            look(P, i, o, N); return o
        p.shader = shader; return p
    from gear import lathe
    body = part('lamp_body', [(0, -.0690), (.0092, -.0688), (.0105, -.0676), (.0105, -.0641), (.0178, -.0640), (.0190, -.0626), (.0190, -.0512), (.0208, -.0500), (.0208, .0080), (.0268, .0200), (.0273, .0215), (.0273, .0622), (.0262, .0640), (.0232, .0640), (.0223, .0630), (.0223, .0598), (0, .0598)], 20, np.array([X, 0, 0]), turned, lambda P: np.where(P[:, 2] < -.0641, 3, 2), 1150); bar = part('lamp_bar', [(0, -.0480), (.0085, -.0480), (.0085, -.0394), (.0114, -.0386), (.0123, -.0362), (.0123, .0362), (.0114, .0386), (.0085, .0394), (.0085, .0480), (0, .0480)], 12, np.zeros(3), np.eye(3), lambda P: np.where(np.abs(P[:, 1]) < .0393, 1, 0), 900)
    p = solid('lamp', S, (-.012, -.060, -.024), (.114, .060, .020), mats, None, .0009, 9000, 800, lodw=.55, small=.0002)
    like = Part('like', p.P, p.F, p.UV, p.W); near = lambda P: np.stack([np.minimum(loop(P.astype(np.float32)), saddle(P.astype(np.float32))), np.abs(np.hypot(P[:, 0] - X, P[:, 1]) - .023), np.abs(np.hypot(P[:, 0], P[:, 2]) - .0115)]).argmin(0)

    def together(ctx):
        k = near(ctx['P']); out = None
        for j, q in enumerate((p, body, bar)):
            s = k == j
            if not s.any(): continue
            r = q.shader(dict(P=ctx['P'][s], N=ctx['N'][s])); out = out or {a: np.zeros((len(k),) + v.shape[1:]) for a, v in r.items()}
            for a, v in r.items(): out[a][s] = v
        return out
    like.shader = together; q = far('far_lamp', [cyl((0, -.05, 0), (0, .05, 0), .0110, .001), box((.0275, .0505, 0), (.0330, .0030, .0085), .001), box((.0275, -.0505, 0), (.0330, .0030, .0085), .001), box((.0600, 0, .0020), (.0030, .0529, .0140), .001), cyl((X, 0, -.0640), (X, 0, .0640), .0240, .002)], (-.03, -.07, -.08), (.125, .07, .08), 150, like, .0022, 330)
    write('dive_lamp', [body, bar, p, q], [1180, 150], {'dive_lamp_LOD0': ([0, 1, 2], 0, None), 'dive_lamp_LOD1': ([3], 1, None)}, {'hold': (np.zeros(3), np.eye(3)), 'beam': (np.array([X, 0, .0640]), np.eye(3))}, 512, 62, draft)


# ---------------------------------------------------------------- the scooter


def scooter(draft=False):
    """a torpedo with a shrouded propeller, held by two upright grips above it, so that its wash passes under the diver"""
    cyl, box, join = sd.cyl, sd.box, sd.join; A = -.1180; o0 = np.array([0, A, 0]); hull = sd.at(o0, np.eye(3), sd.revolve([(0, -.2350), (.0300, -.2350), (.0420, -.2100), (.0620, -.1700), (.0790, -.1150), (.0868, -.0500), (.0880, .0200), (.0880, .2100), (.0850, .2650), (.0760, .3150), (.0610, .3560), (.0420, .3850), (.0200, .4020), (0, .4070)], .0)); lipz = [(.1085, -.2900), (.1150, -.2920), (.1195, -.2800), (.1200, -.2200), (.1170, -.1880), (.1110, -.1800), (.1070, -.1900), (.1060, -.2500)]; shroud = sd.at(o0, np.eye(3), sd.revolve(lipz, .0012)); vanes = [sd.at(o0, np.stack([[np.cos(a), np.sin(a), 0], [-np.sin(a), np.cos(a), 0], [0, 0, 1.]], 1), box((.0800, 0, -.2130), (.0320, .0026, .0200), .0020)) for a in np.radians([45, 135, 225, 315])]
    saddle = join(box((0, -.0330, .0000), (.0300, .0100, .0480), .008), box((0, -.0400, .0000), (.0340, .0100, .0560), .006), k=.006); hc, R = hold_of(dive.SCOOT_HOLD, dive.SCOOT_LEAN, 1); L = lambda f: sd.at(hc, R, f); foot = hc + R @ np.array([0, -.0600, 0]); wing = sd.either(join(sd.capsule((.0200, -.0340, .0020), foot, .0120, .0100), sd.capsule((.0200, -.0340, -.0180), foot + [0, 0, -.004], .0085, .0085), k=.010)); grip = L(lambda P: (lambda y, a, r: np.maximum(r - (.0162 + .0009 * np.cos((y + .004) / .0215 * 2 * np.pi) * np.clip(np.sin(a), 0, 1)), np.abs(y) - .0500) * .9 - .0008)(P[:, 1], np.arctan2(P[:, 2], P[:, 0]), np.hypot(P[:, 0], P[:, 2]))); caps = L(join(cyl((0, .0490, 0), (0, .0590, 0), .0182, .003), cyl((0, -.0640, 0), (0, -.0490, 0), .0182, .002))); trig = L(join(box((0, .0300, .0235), (.0065, .0150, .0040), .003))); lamp = join(cyl((0, -.0370, .0400), (0, -.0300, .0920), .0190, .004)); clip = box((.0880, A + .0100, .0180), (.0050, .0150, .0260), .003); keel = box((0, A - .0880, .0600), (.0120, .0100, .1100), .006)
    S = [(hull, 0), (shroud, 1), (join(*vanes), 1), (saddle, 2), (wing, 2), (grip, 3), (caps, 2), (trig, 4), (lamp, 2), (clip, 5), (keel, 3)]; mats = [paint((206, 198, 176), (190, 180, 154), .44, 91, .8, .00006), paint((86, 104, 98), (72, 90, 85), .48, 92, .8, .00006), anodised((48, 48, 48), .40, 93, .6), matte((36, 36, 36), .66, 94, salt=.4), matte((172, 78, 36), .5, 95, salt=.3), metal((.60, .60, .58), .27, 96)]

    def look(P, i, o, n):
        z = P[:, 2]; q = P - o0; r = np.hypot(q[:, 0], q[:, 1]); hu = i == 0; a_, b, c = grime(P, 97); rear = hu * smoothstep(.0205, .0195, z); g = col(86, 104, 98) * (1 - a_[:, None]) + col(72, 90, 85) * a_[:, None]; bare = o['metal'] > .3; w = (rear * ~bare)[:, None]; o['color'] = o['color'] * (1 - w) + g * np.exp((c - .5) * .12)[:, None] * w; band = hu * smoothstep(.0160, .0152, np.abs(z - .0560)) * ~bare; thin = hu * smoothstep(.0022, .0016, np.abs(z - .0820)) * ~bare; k = np.clip(band + thin, 0, 1)[:, None]; o['color'] = o['color'] * (1 - k) + col(172, 80, 38) * np.exp((b - .5) * .4)[:, None] * k
        j = hu * np.exp(-((z - .0200) / .0012) ** 2); o['hgt'] -= j * .0011; o['color'] *= (1 - .65 * j)[:, None]; ch = hu * smoothstep(.70, .73, nz_(P * [1, 1, .6] + 2.4, 34) * .6 + nz_(P, 120) * .4) * .9; steel = col(118, 118, 114); o['color'] = o['color'] * (1 - ch[:, None]) + steel * ch[:, None]; o['metal'] = np.maximum(o['metal'], ch * .7); o['hgt'] -= ch * .00016; sh = (i == 1) * smoothstep(.0040, .0034, np.abs(z + .2050)) * (r > .112); o['color'] = o['color'] * (1 - sh[:, None]) + col(172, 80, 38) * sh[:, None]
        gl = (i == 2) & (np.hypot(P[:, 0], P[:, 1] + .0335) < .0165) & (z > .0880); o['color'][gl] = np.array([.03, .05, .05]); o['rough'][gl] = .07; o['metal'][gl] = 0; scr = (i == 5) * smoothstep(.0014, .0009, np.abs(np.abs(P[:, 1] - A - .010) - .0060)); o['hgt'] -= scr * .0008; o['color'] *= (1 - .6 * scr)[:, None]
    p = solid('scooter', S, (-.01, -.245, -.300), (.180, .075, .415), mats, look, .0016, 30000, 560, {2: 1.25, 5: 1.1, 3: .7}, half=True, small=.0002)
    # propeller: three twisted blades on a hub, turning about Z
    c0 = np.array([0, A, -.2500]); V, F, UV, N_ = [], [], [], 0; ns, nc = 7, 5
    for b in range(3):
        rot_ = np.radians(120 * b); U = np.linspace(0, 1, ns); t = np.linspace(-1, 1, nc); G = []
        for sgn in (1, -1):
            for u in U: rad = .0200 + .0820 * u; chord = .0200 + .0125 * np.sin(np.pi * min(1, u * .85 + .12)) - .010 * u ** 4; tw = np.radians(62 - 34 * u); th = .0032 * (1 - .55 * u); sweep = .16 * u ** 2; ang = t * chord / max(rad, .03) * np.cos(tw * .0) * np.cos(tw) + sweep; z = t * chord * np.sin(tw) + sgn * th * (1 - t ** 2) ** .5; x, y = np.cos(ang + rot_) * rad, np.sin(ang + rot_) * rad; G.append(np.stack([x, y, z], 1))
        G = np.array(G).reshape(2, ns, nc, 3); m = N_; V.append(G.reshape(-1, 3)); ix = lambda s, i, j: m + s * ns * nc + i * nc + j
        for s_ in (0, 1):
            for i in range(ns - 1):
                for j in range(nc - 1): q = [ix(s_, i, j), ix(s_, i, j + 1), ix(s_, i + 1, j + 1), ix(s_, i + 1, j)]; q = q if s_ == 0 else q[::-1]; uv = lambda k: ((((k - m) % (ns * nc)) % nc) * .010 + s_ * .09, (((k - m) % (ns * nc)) // nc) * .0137); F += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]; UV += [[uv(k) for k in (q[0], q[1], q[2])], [uv(k) for k in (q[0], q[2], q[3])]]
        for j in range(nc - 1): q = [ix(0, ns - 1, j), ix(0, ns - 1, j + 1), ix(1, ns - 1, j + 1), ix(1, ns - 1, j)]; F += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]; UV += [[(.2, .0), (.21, 0), (.21, .002)], [(.2, 0), (.21, .002), (.2, .002)]]
        N_ += 2 * ns * nc
    V = np.concatenate(V); F = np.array(F); bl = Part('blades', c0 + V, F, np.array(UV, float), np.zeros((len(V), 1))); k = 2 * ns * nc; nn = bl.nrm()[:ns * nc, 2].mean()
    if nn < 0: bl.F = bl.F[:, ::-1]; bl.UV = bl.UV[:, ::-1]; bl.N = None
    n1 = len(F) // 3; bl.charts = np.concatenate([geom.metric_charts(Part('b', bl.P, bl.F[:n1], bl.UV[:n1], np.zeros((len(V), 1))), 520.)] * 3); bl.shader = lambda ctx: (lambda r: r)(metal((.52, .50, .42), .34, 98)(ctx)); from gear import lathe; hb = lathe('hub', [(0, -.0300), (.0090, -.0290), (.0165, -.0210), (.0220, -.0080), (.0235, .0100), (.0235, .0160), (0, .0160)], 12); hb.P = c0 + hb.P @ sd.frame(0, y=(0, 0, 1), x=(1, 0, 0)).T; hb.N = None
    if ((hb.P - c0) * hb.nrm()).sum(1).mean() < 0: hb.F = hb.F[:, ::-1]; hb.UV = hb.UV[:, ::-1]; hb.N = None
    hb.charts = geom.metric_charts(hb, 420.); hb.shader = anodised((52, 52, 52), .4, 99, 0.); hb.attr = {}
    ball = lambda a, b, r: cyl(a, b, r, .002); q = far('far_scooter', [sd.at(o0, np.eye(3), sd.revolve([(0, -.2350), (.0300, -.2350), (.0620, -.1700), (.0880, -.0400), (.0880, .2300), (.0700, .3350), (.0300, .3980), (0, .4070)])), shroud, sd.either(ball((.0200, -.0340, 0), tuple(foot), .0110)), sd.either(L(ball((0, -.0640, 0), (0, .0590, 0), .0180)))], (-.20, -.25, -.31), (.20, .08, .43), 380, p, .0036, 150); tris = len(bl.F) + len(hb.F)
    for x in (bl, hb): x.lodw = 3.
    write('scooter', [p, bl, hb, q], [2500, 380], {'scooter_LOD0': ([0], 0, None), 'scooter_LOD1': ([3], 1, None), 'prop': ([1, 2], 0, c0)}, {'hold_l': hold_of(dive.SCOOT_HOLD, dive.SCOOT_LEAN, 1), 'hold_r': hold_of(dive.SCOOT_HOLD, dive.SCOOT_LEAN, -1)}, 1024, 63, draft, ao=.12)


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')] or ['dive_camera', 'dive_lamp', 'scooter']
    for k in a: globals()[k]('--draft' in sys.argv)
