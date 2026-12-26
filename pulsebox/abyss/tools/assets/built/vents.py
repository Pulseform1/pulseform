# Hot vent chimneys, 3, 5 and 8 m: overlapping cones and lumps, fused (voxel remesh), eaten by noise, reduced to three levels. One file, one material.   python vents.py [quick]
import hashlib, inspect, math, pickle, sys, time
import bpy
import numpy as np
from mathutils import noise, Vector
import ph, tex, wrecktex
from sub import *
from tex import addn, fbm, lum
from wrecktex import W, gw, orm, swrap, tiled
def crust():
    """3 x 3 m of sulphide crust, repeats both ways: near black, rust and ochre in the hollows, white and yellowish mats"""
    rng = np.random.default_rng(61); A, B = tiled('coral_fort_wall_03', 3, (11, 200)), tiled('coral_ground_02', 2, (300, 40), True); f = lambda sx, sy, o=4: fbm(W, W, sx, sy, rng, o, True); big, mid, fine = f(120, 130), f(24, 28), f(2.2, 2.2, 2); La, Lb = lum(A['color']), lum(B['color']); da, db = (La - gw(La, 26)) / (La.std() + 1e-6), (Lb - gw(Lb, 26)) / (Lb.std() + 1e-6); c = np.array([.205, .188, .175]) * (1 + .22 * da + .12 * mid + .10 * fine)[..., None]; r = np.clip(.62 * mid + .55 * big + .30 * db + .12 * fine, -2, 2)
    m = sstep(.42, 1.0, r); c = lerp(c, np.array([.40, .205, .095]) * (1 + .22 * db + .15 * fine)[..., None], (m * .80)[..., None]); o = sstep(.62, 1.1, .7 * f(34, 40) + .45 * db + .3 * big); c = lerp(c, np.array([.56, .39, .16]) * (1 + .18 * db)[..., None], (o * .72)[..., None]); w = sstep(.58, .92, .85 * f(56, 46) + .30 * da + .15 * fine); c = lerp(c, np.array([.70, .685, .61]) * (1 + .13 * da + .06 * fine)[..., None], (w * .85)[..., None]); s = w * sstep(.1, .6, f(20, 20)); c = lerp(c, np.array([.66, .60, .33]) * (1 + .1 * da)[..., None], (s * .45)[..., None])
    hg = .9 * da + .7 * db * m + 1.1 * w * (1 + .5 * fine) + .3 * fine; pits = sstep(.9, 1.4, f(5, 5, 2)); c = c * (1 - .6 * pits)[..., None]; hg -= 2.2 * pits; n = np.stack([A['normal'][..., 0] * .9 + B['normal'][..., 0] * .7 * m, A['normal'][..., 1] * .9 + B['normal'][..., 1] * .7 * m, A['normal'][..., 2]], -1); n = n / np.linalg.norm(n, axis=-1, keepdims=True); return dict(color=np.clip(c, 0, 1), normal=addn(n, swrap(gw(hg, .6), .8)), rough=np.clip(.80 - .1 * w + .05 * fine, .4, 1), ao=np.clip(A['ao'] * (1 - .5 * pits), .2, 1), metal=np.zeros((W, W)))
def cached():
    k = hashlib.md5((inspect.getsource(tex) + inspect.getsource(wrecktex) + inspect.getsource(crust)).encode()).hexdigest()[:10]; f = ph.RAW / f'v_crust_{k}.pkl'
    if f.exists(): return pickle.loads(f.read_bytes())
    r = crust(); q = (png(r['color']), png(r['normal'] * .5 + .5), shrink(png(orm(r)), 512, 512)); f.write_bytes(pickle.dumps(q)); (ph.RAW / 'v_crust.png').write_bytes(q[0]); return q
def solid(parts, voxel):
    """union of the parts as one closed mesh in Blender (y up kept as is). part = (points along a stem, radii) or a ball ((c,), (r,))"""
    V, F, k = [], [], 0; rng = np.random.default_rng(2)
    for pts, rad in parts:
        pts, rad = np.asarray(pts, float), np.asarray(rad, float); n = 14
        if len(pts) == 1: a = np.linspace(-1, 1, 7); pts = pts + np.outer(a * rad[0], (0, 1, 0)); rad = rad[0] * np.sqrt(np.clip(1 - a * a, .003, 1))
        S, U, _ = frames(pts); an = np.arange(n) / n * 2 * np.pi; P = pts[:, None] + (S[:, None] * np.cos(an)[None, :, None] + U[:, None] * np.sin(an)[None, :, None]) * rad[:, None, None]; m = len(pts); V.append(P.reshape(-1, 3))
        F += [[k + i * n + j, k + i * n + (j + 1) % n, k + (i + 1) * n + (j + 1) % n, k + (i + 1) * n + j] for i in range(m - 1) for j in range(n)] + [[k + j for j in range(n)][::-1], [k + (m - 1) * n + j for j in range(n)]]; k += m * n
    me = bpy.data.meshes.new('v'); me.from_pydata(np.vstack(V).tolist(), [], F); ob = bpy.data.objects.new('v', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.use_smooth_shade = True; return ob
def baked(ob): dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); return me
def arrays(me): me.calc_loop_triangles(); V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', T); return V.reshape(-1, 3), T.reshape(-1, 3)
def normals(V, T): return facet_normals(V, T)
def noise3(P, s, seed, octaves=3): o = Vector((seed * 17.3, seed * 5.1, seed * 9.7)); return np.array([noise.fractal(Vector(p) * s + o, 1., 2., octaves, noise_basis='PERLIN_ORIGINAL') for p in P.tolist()])
def chimney(kind):
    """stems, shelves, mound; returns the parts and the mouths (place, radius)"""
    rng = np.random.default_rng(dict(a=3, b=8, c=15)[kind]); H = dict(a=3., b=5., c=8.)[kind]; parts, mouths = [], []
    def stem(x, z, h, r0, r1, lean, n=9, y0=-.6):
        t = np.linspace(0, 1, n); a = rng.uniform(0, 6.28); w = np.cumsum(rng.normal(0, .055, (n, 2)), 0) * h * .16; p = np.stack([x + lean[0] * t ** 1.3 + w[:, 0], y0 + (h - y0) * t, z + lean[1] * t ** 1.3 + w[:, 1]], 1); r = lerp(r0, r1, t ** .75) * (1 + .20 * np.sin(t * 9 + a) * (1 - t * .4) + rng.normal(0, .07, n)); parts.append((p, r)); mouths.append((p[-1], r[-1]))
        for i in range(2, n - 1):                                                  # lumps and small side spouts on the stem
            if rng.random() < .8: b = rng.uniform(0, 6.28); q = p[i] + np.array([math.cos(b), rng.uniform(-.3, .3), math.sin(b)]) * r[i] * .75; parts.append(((q,), (r[i] * rng.uniform(.45, .75),)))
            if rng.random() < .42: b = rng.uniform(0, 6.28); d = np.array([math.cos(b), 0, math.sin(b)]); l = r[i] * rng.uniform(1.2, 1.9); q = p[i] + d * r[i] * .5; parts.append(((q, q + d * l * .55 + [0, l * .25, 0], q + d * l * .75 + [0, l * .95, 0]), (r[i] * .42, r[i] * .30, r[i] * .15)))
            if rng.random() < .30: q = p[i] + [0, 0, 0]; b = rng.uniform(0, 6.28); d = np.array([math.cos(b), 0, math.sin(b)]); parts.append(((q + d * r[i] * .4 - [0, .10, 0], q + d * r[i] * 1.05 + [0, .02, 0], q + d * r[i] * 1.5 + [0, .05, 0]), (r[i] * .8, r[i] * .62, r[i] * .16)))            # ledge
        return p
    k = H / 5.; stem(0, 0, H, .62 * k ** .7, .115 + .02 * k, (rng.uniform(-.3, .3), rng.uniform(-.3, .3)), 10 + int(H))
    for i in range(dict(a=2, b=4, c=6)[kind]): b = i * 2.399 + rng.uniform(-.4, .4); R = rng.uniform(.45, .95) * k ** .6; h = H * rng.uniform(.28, .72); stem(R * math.cos(b), R * math.sin(b), h, .36 * k ** .6 * rng.uniform(.7, 1.1), .08 + .02 * rng.random(), (rng.uniform(-.35, .15) * math.cos(b), rng.uniform(-.35, .15) * math.sin(b)), 7)
    for i in range(12 + int(H)): b = rng.uniform(0, 6.28); R = rng.uniform(.3, 1.35) * k ** .6; s = rng.uniform(.28, .62) * k ** .55; parts.append(((np.array([R * math.cos(b), rng.uniform(-.28, .02) * k ** .4, R * math.sin(b)]),), (s,)))
    parts.append(((np.array([0, -.75 * k ** .4, 0]), np.array([0, -.05, 0]), np.array([0, .30 * k ** .5, 0])), (1.7 * k ** .6, 1.25 * k ** .6, .55 * k ** .6))); return parts, mouths, H
TARGET = dict(a=(3400, 900, 220), b=(5200, 1300, 300), c=(8000, 2000, 420))
def build(kind):
    parts, mouths, H = chimney(kind); vox = dict(a=.034, b=.048, c=.066)[kind]; ob = solid(parts, vox); me = baked(ob); V, T = arrays(me); keep = V[T].mean(1)[:, 1] > -.45; N = normals(V, T); d = .085 * noise3(V, 2.1, 1) + .050 * noise3(V, 5.5, 2, 2) - .030 * np.abs(noise3(V, 9.5, 3, 2)); s_ = np.stack([V[:, 0] * 3.2, V[:, 1] * .55, V[:, 2] * 3.2], 1); d += .038 * noise3(s_, 1., 4, 2); V = V + N * (d * min(1.25, .8 + H * .06))[:, None]
    for p, r in mouths: q = np.hypot(V[:, 0] - p[0], V[:, 2] - p[2]); up_ = np.clip((V[:, 1] - (p[1] - r * 1.3)) / (r * 1.3), 0, 1); V[:, 1] -= up_ * np.clip(1 - q / (r * .62), 0, 1) ** .7 * r * 2.2                                       # hollow mouths
    me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.update(); high = bpy.data.objects.new('h', me); bpy.context.scene.collection.objects.link(high); out = []; tot = len(T)
    for L, n in enumerate(TARGET[kind]):
        m = high.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, n * 1.12 / tot); m.use_collapse_triangulate = True; v, t = arrays(baked(high)); high.modifiers.remove(m); t = t[v[t].mean(1)[:, 1] > -.42]; u, i = np.unique(t, return_inverse=True); out.append((v[u], i.reshape(-1, 3)))
    bpy.data.objects.remove(ob); bpy.data.objects.remove(high); return out, mouths, H
def dress(v, t, kind, mouths, H, seed):
    """box mapped texture (3 m tile), colour rules as vertex tint"""
    N = normals(v, t); fn = unit(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])); ax = np.argmax(np.abs(unit(N[t].sum(1) + fn)) * [1, .8, 1], 1); y = v[:, 1]; big, mid = noise3(v, .9, seed, 2), noise3(v, 2.6, seed + 3, 2); C = np.ones((len(v), 3)); C = lerp(C, np.array([1., .74, .52]), (np.clip(1.05 - y / (H * .62) + .7 * big, 0, 1) * .85)[:, None]); C = lerp(C, np.array([1., .62, .36]), (sstep(.12, .5, noise3(v, 1.5, seed + 7, 2) + .2 * mid) * .7)[:, None]); C = lerp(C, np.array([.62, .60, .58]), (sstep(.05, .5, -big + .3 * mid) * .7)[:, None])
    near = np.zeros(len(v)); [np.maximum(near, np.exp(-(((v - (p - [0, r * .6, 0])) / [r * 2.6, r * 5.5, r * 2.6]) ** 2).sum(1)), out=near) for p, r in mouths]; C = lerp(C, np.array([.34, .31, .30]), (near * .85)[:, None]); lip = np.zeros(len(v)); [np.maximum(lip, np.exp(-((np.hypot(v[:, 0] - p[0], v[:, 2] - p[2]) - r) / (r * .5)) ** 2 - ((v[:, 1] - p[1]) / (r * .9)) ** 2), out=lip) for p, r in mouths]; C = lerp(C, np.array([1., .70, .42]), (lip * .6)[:, None]); g = Geo()
    for a, (i, j) in enumerate(((2, 1), (0, 2), (0, 1))): T_ = t[ax == a]; len(T_) and g.add(v, N, np.stack([v[:, i] / 3. + .37 * a, -v[:, j] / 3.], 1), T_, 'crust', C)
    for q in g.p: u, i = np.unique(q['I'], return_inverse=True); q.update({k: q[k][u] for k in ('P', 'N', 'UV', 'C')}, I=i.reshape(-1, 3))
    return g
def main():
    T0 = time.time(); say = lambda *a: print(f'{time.time() - T0:5.0f}s', *a, flush=True); c, n, o = cached(); say('texture'); bpy.ops.wm.read_factory_settings(use_empty=True); N = []; gap = dict(a=0, b=0, c=0)
    for s, k in enumerate('abc'):
        lods, mouths, H = build(k); G = [dress(v, t, k, mouths, H, 20 + s) for v, t in lods]; say(k, [g.tris for g in G], 'height', round(float(G[0].bounds()[1][1]), 2), 'width', np.round(np.ptp(np.array(G[0].bounds()), axis=0), 2).tolist())
        if 'quick' not in sys.argv: occ = occluder([G[0]], ground=0.); [apply_ao(g, bake_ao(g, occ, 40 if L == 0 else 20, 1.6, 1.15, .08, bias=.01 if L == 0 else .10), tintdark=(.95, .96, 1.)) for L, g in enumerate(G)]
        N += [Node(f'chimney_{k}_LOD{L}', g) for L, g in enumerate(G)]; big_ = sorted(mouths, key=lambda m: -m[0][1])[:4]; N += [anchor(f'vent_{k}{i + 1}', p - [0, r * .3, 0], quat((1, 0, 0), -90)) for i, (p, r) in enumerate(big_)]; v = G[0].p; P = np.vstack([q['P'] for q in v])
        for i, (y0, y1) in enumerate(zip((lv := np.linspace(-.1, H * .98, dict(a=4, b=5, c=6)[k])), lv[1:])): q = P[(P[:, 1] >= y0) & (P[:, 1] <= y1)]; lo, hi = np.percentile(q, 6, 0), np.percentile(q, 94, 0); N.append(tbox(f'OUT_{k}{i}', (lo[0], y0, lo[2]), (hi[0], y1, hi[2])))
    f = ph.RAW / 'chimneys.glb'; write_glb(str(f), N, {'crust': Mat('vent_crust', c, n, o)}); say('written', f.stat().st_size // 1024, 'kB')
if __name__ == '__main__': main()
