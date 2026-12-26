"""Cloth simulation with Blender (cached): drapes a garment Part over a body so that it hangs and folds like real cloth."""
import hashlib, os
import numpy as np
import mh, people, geom

CACHE = mh.RAW + '/sim'
Z = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
Y = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)


def drape(p, colliders, pin, frames=50, grow=.03, mass=.18, stretch=15., bend=.08, quality=7, thick=.004, friction=12., push=.004, self_col=True, gravity=1., damp=1., key=''):
    """p: Part (all triangles). pin: 0..1 per vertex (1 = stays). grow: how much larger the cloth is than the body-tight pattern. Returns new positions."""
    h = hashlib.md5(b''.join([np.round(p.P, 4).tobytes(), p.F.tobytes(), np.round(pin, 3).tobytes()] + [np.round(c.P[np.unique(c.F)], 4).tobytes() for c in colliders] + [repr((frames, grow, mass, stretch, bend, quality, thick, friction, push, self_col, gravity, damp, key)).encode()])).hexdigest()[:16]; os.makedirs(CACHE, exist_ok=True); f = f'{CACHE}/{p.name}_{h}.npy'
    if os.path.exists(f): return np.load(f)
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.gravity = (0, 0, -9.81 * gravity)

    def obj(n, v, F):
        m = bpy.data.meshes.new(n); m.from_pydata(Z(v).tolist(), [], F.tolist()); m.update(); o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); return o
    for i, c in enumerate(colliders):
        b = obj(f'body{i}', c.P, c.F); b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = thick; b.collision.thickness_inner = .03; b.collision.cloth_friction = friction
    o = obj('cloth', p.P + p.nrm() * push, p.F); m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = quality; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stretch; s.shear_stiffness = stretch * .5; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = s.shear_damping = 8 * damp; s.bending_damping = .6 * damp; s.air_damping = 2 * damp; s.shrink_min = -grow
    c = m.collision_settings; c.collision_quality = 3; c.distance_min = thick; c.use_self_collision = self_col; c.self_distance_min = .0025
    g = o.vertex_groups.new(name='pin')
    for i in np.where(pin > .01)[0]: g.add([int(i)], float(pin[i]), 'REPLACE')
    s.vertex_group_mass = 'pin'; s.pin_stiffness = 1.; sc.frame_start, sc.frame_end = 1, frames; m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    for k in range(1, frames + 1): sc.frame_set(k)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = np.empty(len(p.P) * 3, 'f4'); e.data.vertices.foreach_get('co', q); q = Y(q.reshape(-1, 3).astype(float)); np.save(f, q); return q


def body_part(r, whole=False):
    """body skin of a person as a collider; without the head unless whole (so faces can change without a new simulation)"""
    from skin import topology
    t = topology(); W = mh.weights()[:13380]; k = t['keep'] if whole else t['keep'] & (W[:, people.NAMES.index('head')][t['F']].max(1) < .5); return geom.Part('body', r['v'][:13380], t['F'][k], t['UV'][k], W)


def settle_out(p, inner, gap=.004, it=3, only=None):
    """push cloth vertices out of the layers below it"""
    t = geom.bvh(inner); P = p.P.copy()
    for _ in range(it):
        for i in range(len(P)) if only is None else np.where(only)[0]:
            c, n, f, d = t.find_nearest(P[i], .06)
            if f is None: continue
            c, n = np.array(c), np.array(n); h = (P[i] - c) @ n
            if h < gap: P[i] = P[i] + n * (gap - h)
    return P


def uncrumple(P, F, before, it=25):
    """smooth places where the cloth folded over itself (faces turned against the direction they had before the simulation); hems are left alone"""
    from scipy.spatial import cKDTree
    rim = np.concatenate(geom.loops(F)); inner = cKDTree(P[rim]).query(P)[0] > .050
    for _ in range(3):
        n = geom.unit(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])); bad = (n * before[F].mean(1)).sum(1) < .25
        if not bad.any(): break
        m = np.zeros(len(P), bool); m[F[bad]] = True; m &= inner
        for _ in range(3): m[F[m[F].any(1)]] = True
        m &= inner
        P = geom.smooth_verts(P, F, it, .6, lock=~m)
    return P
