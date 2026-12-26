# Light baked into a second UV set: lays all patches of the given Geos out in one square atlas (no overlaps), lets Cycles gather diffuse light on the CPU,
# smooths inside each chart, stores sqrt(light / 3) as RGB.
import math, time
import numpy as np
from kit import *
SCALE = dict(half=.4, floor=1.35, top=1.35, tiny=.7)                       # more or less resolution by tag
def flatten(q):
    """flat coordinates in metres for a patch that has none"""
    P = q['P']
    if 'gs' in q:
        G = P.reshape(*q['gs'], 3); u = np.concatenate([np.zeros((G.shape[0], 1)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=-1), 1)], 1).mean(0); v = np.concatenate([np.zeros((1, G.shape[1])), np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=-1), 0)], 0).mean(1); return np.stack(np.broadcast_arrays(u[None], v[:, None]), -1).reshape(-1, 2)
    n = unit(q['N'].sum(0) + 1e-9); a = np.array([0, 1., 0]) if abs(n[1]) < .9 else np.array([1., 0, 0]); x = unit(np.cross(a, n)); y = np.cross(n, x); p = np.stack([P @ x, P @ y], 1); p = p - p.mean(0); w, V = np.linalg.eigh(p.T @ p + 1e-12 * np.eye(2)); return p @ V[:, ::-1]
def layout(geos, size=1024, margin=4, rho=90.):
    """gives every patch UV1; returns texels per metre and the chart number of every texel"""
    ch = {}
    for g in geos:
        for q in g.p:
            if 'lm' not in q: q['lm'] = flatten(q)
            ch.setdefault(q['lk'], []).append(q)
    box = {}
    for k, qs in ch.items():
        A = np.vstack([q['lm'][np.unique(q['I'])] if len(q['I']) else q['lm'] for q in qs]); lo, hi = A.min(0), A.max(0); box[k] = (lo, np.maximum(hi - lo, 1e-5), max(SCALE.get(q['tag'], 1.) for q in qs) if qs[0]['tag'] in SCALE else 1.)
    def place(rho):
        it = []
        for k, (lo, d, s) in box.items(): w, h = [max(2, int(round(v * rho * s))) for v in d]; sw = h > w; it.append((h, w, k, True) if not sw else (w, h, k, False)) if 0 else it.append((min(w, h), max(w, h), k, sw))
        it.sort(key=lambda t: (-t[0], -t[1])); shelves = []; y = 0; pos = {}
        for h, w, k, sw in it:
            m = margin if h > 7 else margin - 1                                                 # small charts sit a little closer
            if w + margin > size: return None
            for sh in shelves:                                             # first shelf with room (they are sorted by height)
                if sh[1] + w + m <= size and h <= sh[2]: break
            else:
                if y + h + m > size: return None
                sh = [y, 0, h]; shelves.append(sh); y += h + m
            pos[k] = (sh[1] + m // 2, sh[0] + m // 2, w, h, sw); sh[1] += w + m
        return pos
    lo, hi = 5., rho
    for _ in range(18):
        m = (lo + hi) / 2; lo, hi = (m, hi) if place(m) else (lo, m)
    pos = place(lo); ids = np.zeros((size, size), int)
    for i, (k, (x, y, w, h, sw)) in enumerate(pos.items()):
        o, d, _ = box[k]; ids[y:y + h, x:x + w] = i + 1
        for q in ch[k]: t = np.clip((q['lm'] - o) / d, 0, 1); t = t[:, ::-1] if sw else t; q['UV1'] = (np.array([x, y]) + t * [w, h]) / size
    return lo, ids
def bake(geos, pics, lamps, world, ids, size=1024, samples=160, threads=2, tints=True):
    """geos in place; pics = material -> PNG bytes of its colour; lamps = [(kind, position, direction, size, colour, watts)]; returns light, rows from the top"""
    import bpy, os, tempfile
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = False; c.max_bounces = c.diffuse_bounces = 7; c.sample_clamp_indirect = 6.; c.caustics_reflective = c.caustics_refractive = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = threads
    V, N, U0, U1, C, F, M = [], [], [], [], [], [], []; k = 0; names = list(pics)
    for g in geos:
        for q in g.p:
            if not len(q['I']): continue
            V.append(q['P']); N.append(q['N']); U0.append(q['UV']); U1.append(q['UV1']); C.append(q['C']); F.append(q['I'] + k); M += [names.index(q['mat'])] * len(q['I']); k += len(q['P'])
    V, N, U0, U1, C, F = [np.vstack(a) for a in (V, N, U0, U1, C, F)]; X = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)      # y up -> z up
    me = bpy.data.meshes.new('room'); me.from_pydata(X(V).tolist(), [], F.tolist()); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    for n, a in (('uv0', U0), ('lm', U1)): L = me.uv_layers.new(name=n); b = a[li] * [1, -1] + [0, 1]; L.data.foreach_set('uv', b.astype(np.float32).ravel())
    at = me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[C if tints else C * 0 + 1, np.ones(len(C))].astype(np.float32).ravel()); me.polygons.foreach_set('material_index', np.array(M)); me.polygons.foreach_set('use_smooth', np.ones(len(M), bool)); me.normals_split_custom_set_from_vertices(X(N).tolist())
    img = bpy.data.images.new('light', size, size, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'; tmp = tempfile.mkdtemp()
    for n in names:
        m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o, d = nt.nodes.new('ShaderNodeOutputMaterial'), nt.nodes.new('ShaderNodeBsdfDiffuse'); nt.links.new(d.outputs[0], o.inputs[0]); f = os.path.join(tmp, n + '.png'); open(f, 'wb').write(pics[n]); t, u, a, x = nt.nodes.new('ShaderNodeTexImage'), nt.nodes.new('ShaderNodeUVMap'), nt.nodes.new('ShaderNodeVertexColor'), nt.nodes.new('ShaderNodeMixRGB'); t.image = bpy.data.images.load(f); u.uv_map = 'uv0'; a.layer_name = 'tint'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1.; nt.links.new(u.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], x.inputs[1]); nt.links.new(a.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], d.inputs[0]); b = nt.nodes.new('ShaderNodeTexImage'); b.image = img; nt.nodes.active = b; me.materials.append(m)
    ob = bpy.data.objects.new('room', me); sc.collection.objects.link(ob); me.uv_layers.active = me.uv_layers['lm']; from mathutils import Vector
    for i, (kind, p, d, sz, col, w) in enumerate(lamps):
        l = bpy.data.lights.new(f'l{i}', {'ball': 'POINT', 'area': 'AREA', 'spot': 'SPOT'}[kind]); l.energy = w; l.color = col
        if kind == 'area': l.shape = 'RECTANGLE'; l.size, l.size_y = sz
        elif kind == 'spot': l.shadow_soft_size, l.spot_size, l.spot_blend = sz[0], math.radians(sz[1]), .6
        else: l.shadow_soft_size = sz
        o = bpy.data.objects.new(l.name, l); o.location = (p[0], -p[2], p[1]); d = np.asarray(d if d is not None else (0, -1, 0), float); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((d[0], -d[2], d[1])).to_track_quat('-Z', 'Y'); sc.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (*world[0], 1); bg.inputs[1].default_value = world[1]
    bpy.context.view_layer.objects.active = ob; ob.select_set(True); print(f'bake: scene ready {time.time() - t0:.0f}s, {len(F)} triangles', flush=True); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=0, use_clear=True); a = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(size, size, 4)[::-1, :, :3].astype(float); print(f'bake: done {time.time() - t0:.0f}s', flush=True); return a
def denoise(a, ids):
    """Open Image Denoise through Blender's compositor; the gaps between the charts are filled first so that they do not bleed"""
    import bpy, os, tempfile
    n = a.shape[0]; a = smooth(a, ids, r=0, spread=8); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.render.resolution_x = sc.render.resolution_y = n; sc.render.resolution_percentage = 100; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
    im = bpy.data.images.new('noisy', n, n, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([a[::-1], np.ones((n, n))]).astype(np.float32).ravel()); im.update(); f = os.path.join(tempfile.mkdtemp(), 'o.exr')
    t = bpy.data.node_groups.new('comp', 'CompositorNodeTree'); t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); i, d, o = t.nodes.new('CompositorNodeImage'), t.nodes.new('CompositorNodeDenoise'), t.nodes.new('NodeGroupOutput'); i.image = im; t.links.new(i.outputs[0], d.inputs[0]); t.links.new(d.outputs[0], o.inputs[0])
    sc.compositing_node_group = t; sc.render.use_compositing = True; sc.render.compositor_device = 'CPU'; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.filepath = f; bpy.ops.render.render(write_still=True); r = bpy.data.images.load(f); r.colorspace_settings.name = 'Non-Color'; b = np.empty(n * n * r.channels, np.float32); r.pixels.foreach_get(b); b = b.reshape(n, n, r.channels)[::-1, :, :3].astype(float); return np.clip(b, 0, None)
def smooth(a, ids, r=2, sig=1.1, spread=6):
    """blur that never crosses from one chart into another, holes filled, colours spread into the margins"""
    ok = (ids > 0) & (a.sum(-1) > 1e-6); o = np.zeros_like(a); w = np.zeros(ids.shape)
    for y in range(-r, r + 1):
        for x in range(-r, r + 1): k = math.exp(-(x * x + y * y) / (2 * sig * sig)); i2, a2, o2 = [np.roll(v, (y, x), (0, 1)) for v in (ids, a, ok)]; m = (i2 == ids) * o2 * k; o += a2 * m[..., None]; w += m
    out = np.where(w[..., None] > 1e-6, o / np.maximum(w, 1e-6)[..., None], 0); have = (w > 1e-6) & (ids > 0)
    # inside a chart: grow over texels that never got light samples; then outwards
    for step in range(40):
        s = np.zeros_like(out); n = np.zeros(ids.shape); lim = ids > 0
        for y, x in ((0, 1), (0, -1), (1, 0), (-1, 0)): h2, o2, i2 = np.roll(have, (y, x), (0, 1)), np.roll(out, (y, x), (0, 1)), np.roll(ids, (y, x), (0, 1)); m = h2 & (i2 == ids); s += o2 * m[..., None]; n += m
        new = lim & ~have & (n > 0)
        if not new.any(): break
        out[new] = s[new] / n[new][:, None]; have |= new
    for step in range(spread):
        s = np.zeros_like(out); n = np.zeros(ids.shape)
        for y in (-1, 0, 1):
            for x in (-1, 0, 1): h2, o2 = np.roll(have, (y, x), (0, 1)), np.roll(out, (y, x), (0, 1)); s += o2 * h2[..., None]; n += h2
        new = ~have & (n > 0); out[new] = s[new] / n[new][:, None]; have |= new
    return out
def encode(a): return png(np.sqrt(np.clip(a / 3., 0, 1)))
def to_vertices(geo, src, light, bias=.02):
    """light for the vertices of a simple model, read from the baked atlas of the detailed one at the nearest surface that faces the same way"""
    V, F, U = [], [], []; k = 0
    for g in src:
        for q in g.p: V.append(q['P']); U.append(q['UV1']); F.append(q['I'] + k); k += len(q['P'])
    V, U, F = np.vstack(V), np.vstack(U), np.vstack(F); fn = unit(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])); cen = V[F].mean(1); from scipy.spatial import cKDTree
    # sample points spread over the detailed surface
    ar = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) / 2; rng = np.random.default_rng(1); n = np.maximum(1, (ar * 400).astype(int)); t = np.repeat(np.arange(len(F)), n); b = rng.random((len(t), 2)); s = b.sum(1) > 1; b[s] = 1 - b[s]; w = np.c_[1 - b.sum(1), b]; P = (V[F[t]] * w[..., None]).sum(1); uv = (U[F[t]] * w[..., None]).sum(1); H = light.shape[0]; col = light[np.clip((uv[:, 1] * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * H).astype(int), 0, H - 1)]; Nn = fn[t]; tree = cKDTree(np.c_[P, Nn * .35])
    for q in geo.p:
        I = q['I']
        if not len(I): continue
        c = np.zeros_like(q['P']); cnt = np.zeros(len(c)); m = q['P'][I].mean(1)
        for j in range(3): np.add.at(c, I[:, j], m); np.add.at(cnt, I[:, j], 1)
        c = c / np.maximum(cnt, 1)[:, None]; d = c - q['P']; L = np.linalg.norm(d, axis=1, keepdims=True); p = q['P'] + d * np.minimum(.3, .12 / np.maximum(L, 1e-6)); dist, i = tree.query(np.c_[p, q['N'] * .35], k=10); ww = 1 / (dist + .03) ** 2; q['C'] = q['C'] * 0 + np.clip((col[i] * ww[..., None]).sum(1) / ww.sum(1)[:, None], 0, 1)
