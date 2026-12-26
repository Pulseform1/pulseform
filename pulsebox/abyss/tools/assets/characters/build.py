"""Builds one character: parts -> shared atlas -> LODs -> baked textures -> skinned GLB (nodes <id>_LOD0, <id>_LOD1).
    python -I build.py char_player_a [--draft]"""
import json, os, subprocess, sys, time
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))                                                # runs in isolated mode (python -I): the inputs are downloads
import mh, people, geom, atlas, glb, skin, wear, hair, anims
from atlas import lin2srgb, srgb2lin, smoothstep
from people import NAMES
from geom import unit
from config import CONFIG

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = mh.RAW + '/out'; TMP = mh.RAW + '/tmp'
T0 = time.time()
log = lambda *a: print('[%5.1f]' % (time.time() - T0), *a, flush=True)


def uv_islands(UV):
    """islands by shared UV edges only, so mirrored or duplicated pieces that use the same texels count as one"""
    k = np.round(UV * 1e4).astype(np.int64); n = len(UV); par = np.arange(n)
    def find(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    e = {}
    for i in range(n):
        for a in range(3):
            p, q = (k[i, a, 0], k[i, a, 1]), (k[i, (a + 1) % 3, 0], k[i, (a + 1) % 3, 1]); key = (p, q) if p < q else (q, p)
            if key in e: par[find(i)] = find(e[key])
            else: e[key] = i
    return np.unique([find(i) for i in range(n)], return_inverse=True)[1]


class Group:
    """parts that share one material and atlas"""
    def __init__(s, name, parts, size, ppm=700., margin=4):
        s.name, s.parts, s.size = name, parts, size; al, own, sheets = [], [], {}
        for i, p in enumerate(parts):
            A = getattr(p, 'charts', None); A = geom.metric_charts(p, ppm) if A is None else A; al.append(A + sheets.setdefault(getattr(p, 'sheet', None) or f'#{i}', i) * 1e5); own.append(np.full(len(p.F), i))
        A = np.concatenate(al); isl = uv_islands(A); ch = [A[isl == k] for k in range(isl.max() + 1)]; pl, s.scale = atlas.pack(ch, size, margin, 256 if size >= 1024 else 128)
        R = np.zeros_like(A)
        for k, q in enumerate(pl): R[isl == k] = q
        s.auv, s.own = R, np.concatenate(own); n = 0; F = []
        for p in parts: F.append(p.F + n); n += len(p.P)
        s.F = np.concatenate(F); s.P = np.concatenate([p.P for p in parts]); s.N = np.concatenate([p.nrm() for p in parts]); s.W = np.concatenate([p.W for p in parts]); s.UV = np.concatenate([p.UV[..., :2] for p in parts]); s.ST = np.concatenate([p.UV[..., -2:] for p in parts]); s.reg = np.concatenate([p.reg for p in parts])
        s.side = np.concatenate([getattr(p, 'side', np.ones(len(p.F))) for p in parts]); s.vcol = np.concatenate([getattr(p, 'vcol', np.ones(len(p.P))) for p in parts]); s.mir = np.concatenate([getattr(p, 'mirror', np.isin(p.reg, [2, 3, 4, 5]) if p.name == 'skin' else np.zeros(len(p.F), bool)) for p in parts])
        x = s.P[s.F]; u = R * size; a3 = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1); a2 = np.abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 2, 0] - u[:, 0, 0]) * (u[:, 1, 1] - u[:, 0, 1])); s.ppm = np.sqrt(a2 / np.maximum(a3, 1e-12))
        log(f'group {name}: {len(s.F)} tris, {len(ch)} charts, atlas scale {s.scale:.3f}, median {np.median(s.ppm):.0f} px/m')

    def visible(s): return ~(s.mir & (s.side < 0))                                                         # mirrored charts are painted from the left side

    def vertices(s):
        """unique (vertex, atlas uv) pairs for export"""
        k = np.concatenate([s.F.reshape(-1, 1).astype(np.int64), np.round(s.auv.reshape(-1, 2) * 65536).astype(np.int64)], 1); u, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); s.vi = s.F.reshape(-1)[i]; s.vuv = s.auv.reshape(-1, 2)[i]; s.I = inv.reshape(-1, 3); s.vown = s.own.repeat(3)[i]
        good = (s.I[:, 0] != s.I[:, 1]) & (s.I[:, 1] != s.I[:, 2]) & (s.I[:, 2] != s.I[:, 0]); s.I = s.I[good]; s.Iown = s.own[good]; s.Imir = (s.mir & (s.side < 0))[good]
        s.lodof = np.array([{None: -1}.get(getattr(p, 'lod', None), getattr(p, 'lod', None)) for p in s.parts])          # -1: simplified for both LODs, 0 / 1: made for that LOD only


def priority_warp(r, P, W, k):
    """space warp for the simplifier: faces, hands and feet are enlarged (k = how much) so they keep more triangles"""
    J = r['J']; Q = P.copy(); w = lambda *n: W[:, np.isin(NAMES, n)].sum(1)
    e = r['v'][mh.vgroups()['joint-l-eye']].mean(0); f = w('head') * smoothstep(e[2] - .075, e[2] - .02, P[:, 2]); Q += (P - np.array([0, e[1] - .02, e[2]])) * (f * k[0])[:, None]
    for s in ('_l', '_r'):
        h = W[:, [i for i, n in enumerate(NAMES) if n.endswith(s) and n.startswith(('hand',) + people.FINGERS)]].sum(1); Q += (P - J['middle_01' + s]) * (h * k[1])[:, None]; Q += (P - J['ball' + s]) * (w('foot' + s, 'ball' + s) * k[2])[:, None]
    return Q


def simplify(groups, r, cfg):
    H, B = {'groups': []}, bytearray()
    def put(a):
        while len(B) % 4: B.append(0)
        o = len(B); B.extend(a.tobytes()); return o
    for g in groups:
        g.vertices(); P, W, N = g.P[g.vi], g.W[g.vi], g.N[g.vi]; Q = (priority_warp(r, P, W, cfg.get('warp', (1., 1.15, .1))) if g.name in ('skin', 'body') else P) * np.array([getattr(p, 'lodw', 1.) for p in g.parts])[g.vown][:, None]
        att = np.concatenate([N, g.vuv], 1); fix = [int((g.lodof[g.Iown] == l).sum()) for l in (0, 1)]; t = [max(60, a - b) for a, b in zip(cfg['tris'][g.name], fix)]; free = g.I[g.lodof[g.Iown] == -1]
        H['groups'].append(dict(name=g.name, nv=len(P), ni=free.size, na=5, w=[.45, .45, .45, 6., 6.] if g.name == 'body' else [.45, .45, .45] + [cfg.get('straight', .6)] * 2 if g.name != 'hair' else [.2, .2, .2, .5, .5], pos=put(Q.astype('f4')), att=put(att.astype('f4')), idx=put(free.astype('u4')), lock=None, targets=t, flags=cfg.get('flags') or (['RegularizeLight'] if g.name != 'hair' else ['Prune'])))
    open(TMP + f'/lod_{cfg["seed"]}.json', 'w').write(json.dumps(H)); open(TMP + f'/lod_{cfg["seed"]}.bin', 'wb').write(B); o = subprocess.run(['node', HERE + '/lod.mjs', TMP + f'/lod_{cfg["seed"]}.json', TMP + f'/lod_{cfg["seed"]}.bin', TMP + f'/lod_{cfg["seed"]}.out'], capture_output=True, text=True)
    if o.returncode: raise RuntimeError(o.stderr)
    inf = json.loads(o.stdout); raw = np.fromfile(TMP + f'/lod_{cfg["seed"]}.out', 'u4'); k = 0
    for g in groups:
        g.lods = []
        for l in (0, 1):
            n = inf[0]['tris'] * 3; t = raw[k:k + n].reshape(-1, 3).astype(int); k += n; t = t[~np.array([l == 1 and getattr(p, 'near', False) for p in g.parts])[g.vown[t[:, 0]]]]                 # `near`: small things that only LOD0 shows
            g.lods.append(np.concatenate([t, g.I[g.lodof[g.Iown] == l]])); log('  lod', g.name, inf[0]['tris'], 'err %.4f' % inf[0]['err'], {p.name: int(c) for p, c in zip(g.parts, np.bincount(g.vown[g.lods[-1][:, 0]], minlength=len(g.parts)))}); inf.pop(0)


def tangents(P, uv):
    """per-face (T, B) numerators as three.js derives them; combine with the shading normal later"""
    e1, e2 = P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]; d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; return e1, e2, d1, d2


def to_tangent(n, N, f, tan):
    """object-space normals n -> three.js derivative tangent frame of faces f with shading normals N"""
    e1, e2, d1, d2 = (t[f] for t in tan); a, b = np.cross(e2, N), np.cross(N, e1); T = a * d1[:, :1] + b * d2[:, :1]; B = a * d1[:, 1:] + b * d2[:, 1:]; s = 1 / np.sqrt(np.maximum(np.maximum((T * T).sum(1), (B * B).sum(1)), 1e-30)); T, B = T * s[:, None], B * s[:, None]
    tt, bb, tb = (T * T).sum(1), (B * B).sum(1), (T * B).sum(1); nt, nb = (n * T).sum(1), (n * B).sum(1); D = np.maximum(tt * bb - tb * tb, 1e-9); return unit(np.stack([(nt * bb - nb * tb) / D, (nb * tt - nt * tb) / D, np.maximum((n * N).sum(1), .05)], 1))


def bake(g, r, cfg, tree, draft, ctxf):
    """run the shaders of every part for each texel; returns sRGB(A) colour, tangent normal, ORM images"""
    S = g.size if draft else g.size * 2; vis = np.where(g.visible())[0]; idx, bar = atlas.raster(g.auv[vis], S); m = idx >= 0; f = vis[idx[m]]; b = bar[m]; b = b / b.sum(1, keepdims=True)
    lerp = lambda A: np.einsum('nk,nkj->nj', b, A[g.F[f]]); P, N = lerp(g.P), unit(lerp(g.N)); uv = np.einsum('nk,nkj->nj', b, g.UV[f]); n = len(P); C, R, M, A, H, AO = np.zeros((n, 3)), np.full(n, .8), np.zeros(n), np.ones(n), np.zeros(n), np.ones(n); TS = np.tile([0, 0, 1.], (n, 1)); hasts, sharedt, SC = np.zeros(n, bool), np.zeros(n, bool), np.zeros(n); NO, hasn = np.zeros((n, 3)), np.zeros(n, bool)
    log(f'  {g.name}: {n} texels'); vo = np.cumsum([0] + [len(p.P) for p in g.parts])
    for i, p in enumerate(g.parts):
        s = np.where(g.own[f] == i)[0]
        if not len(s): continue
        c = dict(P=P[s], N=N[s], uv=uv[s], st=np.einsum('nk,nkj->nj', b[s], g.ST[f[s]]), reg=g.reg[f[s]])
        for k, v in getattr(p, 'attr', {}).items(): c[k] = (v[g.F[f[s]] - vo[i]] * b[s]).sum(1)
        if p.name == 'skin': c.update(ctxf(c, g)); SC[s] = c['scalp']; col, ro, hg = skin.shade(r, cfg, c); o = dict(color=col, rough=ro, hgt=hg); o.update({k: c[k] for k in ('tsn',) if k in c})
        else: o = p.shader(c)
        C[s] = o['color']; R[s] = o['rough']; M[s] = o.get('metal', 0); A[s] = o.get('alpha', 1); H[s] = o.get('hgt', 0); AO[s] = o.get('ao', 1)
        if 'tsn' in o: TS[s] = o['tsn']; hasts[s] = True
        if 'nrm' in o: NO[s] = o['nrm']; hasn[s] = True
        if getattr(p, 'shared', False): sharedt[s] = True
    # ambient occlusion by rays, at lower resolution, blurred
    if g.name != 'eyes':
        q = 256 if draft else 512; i2, b2 = atlas.raster(g.auv[vis], q); m2 = i2 >= 0; f2 = vis[i2[m2]]; bb = b2[m2]; l2 = lambda A: np.einsum('nk,nkj->nj', bb, A[g.F[f2]]); ao = geom.occlusion(tree, l2(g.P), unit(l2(g.N)), 24 if draft else 48, cfg.get('ao_dist', .30)); im = np.ones((q, q)); im[m2] = ao; im = atlas.dilate(im, m2); im = ndimage.gaussian_filter(im, .6); y, x = np.where(m)
        rao = ndimage.map_coordinates(im, [(y + .5) * q / S - .5, (x + .5) * q / S - .5], order=1, mode='nearest'); rao = np.clip(rao * 1.12 + .02, 0, 1); rao[sharedt] = 1; rao = np.where(SC > 0, np.maximum(rao, .5), rao) * (1 - .38 * SC); rao = np.maximum(rao, .45) if g.name == 'hair' else rao; AO = AO * np.maximum(rao, .16) * (.55 if g.name == 'hair' else 1.); k = cfg.get('ao_color', .30) if g.name != 'hair' else .55; C = C * (1 - k * (1 - rao))[:, None]
    # object-space normal: smooth full-resolution mesh, then the garment's own tangent map
    no = np.where(hasn[:, None], NO, N)
    if hasts.any():
        s = np.where(hasts)[0]; x = g.P[g.F[f[s]]]; w = g.UV[f[s]]; e1, e2 = x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]; d1, d2 = w[:, 1] - w[:, 0], w[:, 2] - w[:, 0]; a, c = np.cross(e2, N[s]), np.cross(N[s], e1); T, B = a * d1[:, :1] + c * d2[:, :1], a * d1[:, 1:] + c * d2[:, 1:]; no[s] = unit(unit(T) * TS[s, :1] + unit(B) * TS[s, 1:2] + N[s] * TS[s, 2:])
    # relative to the shading normals of LOD0
    I = np.concatenate([g.lods[0], g.I[g.lodof[g.Iown] == 1]]) if g.name != 'hair' else g.lods[0]; vis0 = np.ones(len(I), bool)
    if g.mir.any(): sd = g.P[g.vi[I]].mean(1)[:, 0]; key = np.zeros(len(g.vi), bool); key[g.I[g.Imir].ravel()] = True; vis0 = ~(key[I].all(1) & (sd < 0))
    I0 = I[vis0]; i0, b0 = atlas.raster(g.vuv[I0], S); m0 = i0 >= 0; ix = ndimage.distance_transform_edt(~m0, return_distances=False, return_indices=True); i0, b0 = i0[tuple(ix)], b0[tuple(ix)]; f0, w0 = i0[m], b0[m]; w0 = w0 / w0.sum(1, keepdims=True); NL = unit(np.einsum('nk,nkj->nj', w0, g.N[g.vi][I0[f0]])); tan = tangents(g.P[g.vi][I0], g.vuv[I0]); t = to_tangent(no, NL, f0, tan); t[sharedt] = [0, 0, 1]
    # height detail
    im = np.zeros((S, S)); im[m] = H; im = atlas.dilate(im, m); im = ndimage.gaussian_filter(im, .5 if draft else .9); dx, dy = ndimage.sobel(im, 1) / 8, -ndimage.sobel(im, 0) / 8; k = (g.ppm[f] * S / g.size * cfg.get('bump', 1.))[:, None]; d = unit(np.stack([-dx[m] * k[:, 0], -dy[m] * k[:, 0], np.ones(n)], 1)); t = unit(np.stack([t[:, 0] + d[:, 0], t[:, 1] + d[:, 1], t[:, 2] * d[:, 2]], 1))

    def image(v, blank=0.):
        im = np.full((S, S, v.shape[1]), blank, np.float32); im[m] = v; return atlas.dilate(im, m)
    down = lambda im: im if draft else im.reshape(g.size, 2, g.size, 2, -1).mean((1, 3))
    for i, p in enumerate(g.parts):                                                                        # `tone`: one hue, on the 5 bit grid of ETC1S, light and dark added as grey: no coloured blocks after compression
        if getattr(p, 'tone', None) is not None: s = g.own[f] == i; hue = np.array(p.tone) / 255; C[s] = srgb2lin(np.clip(hue + (lin2srgb(C[s]) - hue).mean(-1, keepdims=True), 0, 1))
    q8 = lambda x: (np.clip(x, 0, 1) * 255).round().astype('u1'); cimg = q8(lin2srgb(down(image(C))))
    if g.name == 'hair': a = np.zeros((S, S, 1), np.float32); a[m] = A[:, None]; cimg = np.concatenate([cimg, q8(down(a))], -1)
    ni = down(image(t)); ni = unit(ni); return cimg, q8(ni * .5 + .5), q8(down(image(np.stack([AO, R, M], 1))))


def anchors(g, r, ids):
    """empties for the game: 'eyes' on the head; 'grip_l' / 'grip_r' in the palms: +Y is the axis of a held rod, torch or handle (thumb side up), +Z points where the knuckles point"""
    C = people.canonical()['rest']; J = r['J']; g.node('eyes', ids['head'], translation=people.EYE.tolist())
    for q, s in (('_l', 1), ('_r', -1)):
        L = np.linalg.norm(J['middle_01' + q] - J['hand' + q]); t = np.radians(18); y = np.array([0, np.sin(t), np.cos(t)]); z = np.array([0, np.cos(t), -np.sin(t)]); R = np.stack([np.cross(y, z), y, z], 1); g.node('grip' + q, ids['hand' + q], translation=[round(s * .026, 4), round(L * .86, 4), .004], rotation=anims.m2q(R).round(6).tolist())


def skeleton(g, r):
    C = people.canonical()['rest']; J = r['J']; ids = {}
    for n in NAMES:
        p = people.PARENT[n]; R = C[n] if p is None else C[p].T @ C[n]; t = J[n] if p is None else C[p].T @ (J[n] - J[p]); ids[n] = g.node(n, ids[p] if p else None, translation=np.round(t, 6).tolist(), rotation=anims.m2q(R).round(7).tolist())
    M = people.rest_matrices(r); return ids, np.linalg.inv(M)


def top4(W):
    i = np.argsort(-W, 1, kind='stable')[:, :4]; w = np.take_along_axis(W, i, 1); w = np.where(w < .01, 0, w); w /= w.sum(1, keepdims=True); i = np.where(w > 0, i, 0); return i, w


def upper_only(p):
    """keep the upper lash strips"""
    pc = wear.pieces(p); m = np.zeros(len(p.F), bool); c = [p.P[np.unique(p.F[q])].mean(0) for q in pc]
    for q, a in zip(pc, c): m |= q & (a[1] > np.mean([b[1] for b in c if b[0] * a[0] > 0]))
    q = p.keep(m); q.asset, q.img, q.alpha = p.asset, p.img, p.alpha; return q


def lash_shorten(p, r, k):
    for q in 'lr': e = r['v'][mh.vgroups()[f'joint-{q}-eye']].mean(0); m = p.P[:, 0] * e[0] > 0; d = p.P[m] - e; L = np.linalg.norm(d, axis=1, keepdims=True); L0 = L.min(); p.P[m] = e + d / L * (L0 + (L - L0) * k)
    p.N = None


def eyeball_part(r, cfg, px=128):
    """both eyes as one more part of the shared atlas (same texels)"""
    e = hair.eyes(r); c, o = (np.asarray(im, float) / 255 for im in hair.eye_texture(cfg['iris'], seed=cfg.get('seed', 1))); c = srgb2lin(c); e.charts = e.UV * px; e.mirror = np.ones(len(e.F), bool); e.side = np.sign(e.P[e.F].mean(1)[:, 0]); e.shared = True; e.shader = lambda ctx: dict(color=atlas.sample(c, ctx['uv']), rough=atlas.sample(o[..., 1:2], ctx['uv'])[:, 0], ao=atlas.sample(o[..., :1], ctx['uv'])[:, 0]); return e


def build(k, draft=False):
    cfg = CONFIG[k]; r = people.person(k); diver = cfg.get('diver')
    if diver: import suit; parts, _ = suit.dress(r); sk = skin.head(r, cfg.get('dens'))
    else: parts, hidden = wear.OUTFIT[k](r); sk = skin.part(r, hidden, cfg.get('dens'))
    log('outfit', [(p.name, len(p.F)) for p in parts]); log('skin', len(sk.F))
    hp = cfg['hairparts'](r); lash = hair.cards(r, 'makehuman_system_assets/eyelashes/' + cfg.get('lash', 'eyelashes01'), 'lashes'); lash = upper_only(lash); lash.shader = hair.strands(lash, cfg.get('lash_color', (28, 20, 16)), contrast=.2, gain=1.25); lash.mpp = 2.6; lash.twoside = True; lash_shorten(lash, r, cfg.get('lash_len', .6)); eye = eyeball_part(r, cfg) if diver else hair.eyes(r)
    for p in parts:
        if p.name == 'hat': wear.under_hat(p, hp + [sk], r)
    gh = Group('hair', hp + [lash], cfg.get('hair_size', 1024), cfg.get('hair_ppm', 1500), margin=6); groups = [Group('body', [sk] + parts + [eye], 1024, cfg.get('cloth_ppm', 700), margin=4), gh] if diver else [Group('skin', [sk], 1024, margin=5), Group('cloth', parts, 1024, cfg.get('cloth_ppm', 760), margin=4), gh]
    simplify(groups, r, cfg); hard = [p for p in parts if getattr(p, 'solid', True)]; tree = geom.bvh([sk] + hard + [p for p in hp if getattr(p, 'solid', True)] + [eye]); bare = geom.bvh([sk] + hard + [p for p in hp if getattr(p, 'solid', True) and not getattr(p, 'hl', None) and p.name not in ('beard', 'bun')] + [eye]); G = mh.vgroups()

    def ctxf(c, g):
        P, N, reg = c['P'], c['N'], c['reg']; h = np.where(reg == skin.CH['head'])[0]; sc, br, bl, lid = (np.zeros(len(P)) for _ in range(4)); X = P[h] - r['v'][G['joint-l-eye']].mean(0) * [0, 1, 1]
        s = h[(X[:, 1] > -.10) & ((X[:, 1] > .035) | (X[:, 2] < -.03))]; hl = next((p.hl for p in hp if getattr(p, 'hl', None)), None); sd = np.full(len(P), -1.); sd[s] = hl(P[s])[0] if hl else -1.; sc[s] = smoothstep(-.006, .010, sd[s])
        s = h[(np.abs(X[:, 1] - .022) < .035) & (X[:, 2] > -.02) & (np.abs(X[:, 0]) < .075)]; br[s], bl[s] = skin.brow_layer(r, 'makehuman_system_assets/eyebrows/' + cfg['brow'], P[s], N[s])
        for q in 'lr': e = r['v'][G[f'joint-{q}-eye']].mean(0); d = np.linalg.norm(P - e, axis=1); R = np.linalg.norm(r['v'][G[f'helper-{q}-eye']] - e, axis=1).mean(); lid = np.maximum(lid, smoothstep(R + .0022, R + .0006, d) * (reg == skin.CH['head']))
        o = dict(scalp=sc, brow=(br, bl), lid=lid, sd=sd)
        if cfg.get('hand_normal'): t = np.tile([0, 0, 1.], (len(P), 1)); s = np.isin(reg, [skin.CH['hand'], skin.CH['arm'], skin.CH['foot']]); n = atlas.sample(skin.tex(skin.HANDN), c['uv'][s]) * 2 - 1; J = r['J']; w = smoothstep(-.075, .020, (P[s] - J['hand_l']) @ unit(J['hand_l'] - J['lowerarm_l'])); w = np.where(reg[s] == skin.CH['foot'], .8, .5 + .5 * w); n[:, :2] *= (cfg['hand_normal'] * w)[:, None]; t[s] = unit(n); o['tsn'] = t
        return o
    imgs = {}
    for g in groups: imgs[g.name] = bake(g, r, cfg, bare if g.name in ('skin', 'body') else tree, draft, ctxf); log('  baked', g.name)
    out = glb.Glb(); ids, ibm = skeleton(out, r); anchors(out, r, ids); rig = out.skin('rig', [ids[n] for n in NAMES], ibm, ids['root']); mats = {}
    half = lambda im, k: im if draft else np.asarray(Image.fromarray(im).resize((im.shape[1] // k, im.shape[0] // k), Image.LANCZOS)); c, nm, orm = imgs['hair']; imgs['hair'] = (c, half(nm, 2), half(orm, 4)); imgs = {n: (c, nm, orm if n == 'hair' else half(orm, 2)) for n, (c, nm, orm) in imgs.items()}
    for n, (c, nm, orm) in imgs.items(): mats[n] = out.material(n, color=out.image(c, name=n + '_color'), normal=out.image(nm, name=n + '_normal'), orm=out.image(orm, name=n + '_orm'), **cfg.get('mat', {}).get(n, {}), **({'alpha': 'MASK', 'cutoff': cfg.get('cutoff', .42)} if n == 'hair' else {'double': True} if n == 'cloth' else {}))
    tot = []
    if not diver: ec, eo = hair.eye_texture(cfg['iris'], seed=cfg.get('seed', 1)); mats['eyes'] = out.material('eyes', color=out.image(ec, name='eyes_color'), orm=out.image(eo, name='eyes_orm'))
    for l in (0, 1):
        pr = []
        for g in groups:
            I = g.lods[l]; tw = np.array([getattr(p, 'twoside', False) for p in g.parts])[g.vown[I[:, 0]]] if g.name == 'hair' else np.zeros(len(I), bool); I = np.concatenate([I, I[tw][:, ::-1]]); u, inv = np.unique(I, return_inverse=True); vi = g.vi[u]; j, w = top4(g.W[vi]); uv = g.vuv[u].copy(); uv[:, 1] = 1 - uv[:, 1]; pr.append(out.prim(g.P[vi], g.N[vi], inv.reshape(-1, 3), mats[g.name], uv, j, w, np.repeat(np.clip(g.vcol[vi], 0, 1)[:, None], 3, 1) if g.name == 'hair' and g.vcol.min() < 1 else None))
        if not diver: e = eye if l == 0 else hair.eyes(r, 8, (0, 20, 45, 92)); u, inv = np.unique(np.concatenate([e.F.reshape(-1, 1), np.round(e.UV.reshape(-1, 2) * 1e5).astype(int)], 1), axis=0, return_index=True, return_inverse=True)[1:]; vi = e.F.reshape(-1)[u]; uv = e.UV.reshape(-1, 2)[u].copy(); uv[:, 1] = 1 - uv[:, 1]; j, w = top4(e.W[vi]); pr.append(out.prim(e.P[vi], e.nrm()[vi], inv.reshape(-1, 3), mats['eyes'], uv, j, w))
        out.node(f'{k}_LOD{l}', None, mesh=out.mesh(f'{k}_LOD{l}', pr), skin=rig); tot.append(sum(out.j['accessors'][q['indices']]['count'] // 3 for q in pr))
    os.makedirs(OUT, exist_ok=True); out.save(f'{OUT}/{k}.glb'); log(k, 'triangles', tot, 'MB %.1f' % (os.path.getsize(f'{OUT}/{k}.glb') / 1e6))
    for n, (c, nm, orm) in imgs.items(): Image.fromarray(c).save(f'{mh.RAW}/renders/{k}_{n}_c.png'); Image.fromarray(nm).save(f'{mh.RAW}/renders/{k}_{n}_n.png'); Image.fromarray(orm).save(f'{mh.RAW}/renders/{k}_{n}_o.png')


if __name__ == '__main__':
    d = '--draft' in sys.argv
    for k in [a for a in sys.argv[1:] if not a.startswith('--')] or list(CONFIG): build(k, d)
