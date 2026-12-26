"""Shared maths, texture-atlas baking and GLB writing for the fish package.

Everything is built from "patches": a rectangle of the texture atlas with a smooth surface P(v, u) in metres, a relief height
on top of it and its colours. Low-detail meshes are sampled from the same surfaces, and the normal map is baked so that
mesh normal + map = the detailed surface, in the tangent frame three.js derives from the UVs.
"""
import io, itertools, json, os, struct
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree

F = np.float32
RAW = os.path.join(os.environ.get('ABYSS_RAW', '/tmp/abyss_raw'), 'fish')


# ---------------------------------------------------------------- small maths
def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bell(x, w):
    return np.exp(-(x / w) ** 2)


def rgb_(c):
    """'#rrggbb' or an array of colours, as floats."""
    return hexc(c) if isinstance(c, str) else np.asarray(c, F)


def mix(a, b, t):
    t = np.asarray(t, F)
    a, b = rgb_(a), rgb_(b)
    if t.ndim and (a.ndim == 1 or a.ndim == t.ndim + 1 or b.ndim == t.ndim + 1):
        t = t[..., None]
    return a + (b - a) * t


def hexc(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], F)


def pwc(stops, x):
    """Colour ramp through [(x, '#rrggbb'), ...]."""
    xs = [s[0] for s in stops]
    cs = np.array([hexc(s[1]) if isinstance(s[1], str) else s[1] for s in stops])
    return np.stack([np.interp(x, xs, cs[:, k]) for k in range(3)], -1).astype(F)


def unit(v, ax=-1):
    return v / np.maximum(np.linalg.norm(v, axis=ax, keepdims=True), 1e-9)


def pw(pts, x, kind='pchip'):
    """Piecewise curve through [(x, y), ...], held constant outside the ends."""
    p = np.array(pts, float)
    x = np.clip(x, p[0, 0], p[-1, 0])
    if kind == 'lin' or len(p) < 3:
        return np.interp(x, p[:, 0], p[:, 1])
    return PchipInterpolator(p[:, 0], p[:, 1])(x)


def spline(pts, n=600):
    """Centripetal Catmull-Rom through 2-D points, resampled evenly by arc length."""
    p = np.array(pts, float)
    if len(p) == 2:
        return p[0] + (p[1] - p[0]) * np.linspace(0, 1, n)[:, None]
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        t0 = 0
        t1 = t0 + max(np.linalg.norm(b - a), 1e-9) ** .5
        t2 = t1 + max(np.linalg.norm(c - b), 1e-9) ** .5
        t3 = t2 + max(np.linalg.norm(d - c), 1e-9) ** .5
        t = np.linspace(t1, t2, 80)[:, None]
        A1 = (t1 - t) / (t1 - t0) * a + (t - t0) / (t1 - t0) * b
        A2 = (t2 - t) / (t2 - t1) * b + (t - t1) / (t2 - t1) * c
        A3 = (t3 - t) / (t3 - t2) * c + (t - t2) / (t3 - t2) * d
        B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2
        B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3
        out.append((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
    c = np.vstack(out)
    k = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    q = np.linspace(0, k[-1], n)
    return np.stack([np.interp(q, k, c[:, 0]), np.interp(q, k, c[:, 1])], 1)


def curve_dist(x, y, pts, reach=None, n=500):
    """Signed distance to a curve (positive on its left: behind a curve drawn downwards, above one drawn backwards) and 0..1 along it."""
    c = np.asarray(pts, float) if len(pts) > 60 else spline(pts, n)
    t = cKDTree(c)
    q = np.stack([x.ravel(), y.ravel()], 1)
    d, i = t.query(q, distance_upper_bound=reach if reach else np.inf, workers=2)
    miss = i >= len(c)
    i = np.where(miss, 0, i)
    tan = np.gradient(c, axis=0)
    tan /= np.maximum(np.linalg.norm(tan, axis=1, keepdims=True), 1e-12)
    r = q - c[i]
    sgn = np.sign(-tan[i, 1] * r[:, 0] + tan[i, 0] * r[:, 1])
    d = np.where(miss, reach or 0, d) * np.where(sgn == 0, 1, sgn)
    return d.reshape(x.shape).astype(F), (i / (len(c) - 1)).reshape(x.shape).astype(F)


def inside(x, y, pts, soft=0.0, n=400):
    """Soft mask (0..1) of a closed outline."""
    c = spline(list(pts) + [pts[0]], n)
    d, _ = cKDTree(c).query(np.stack([x.ravel(), y.ravel()], 1), workers=2)
    d = d.reshape(x.shape)
    w = np.zeros(x.shape, bool)
    j = len(c) - 1
    for i in range(len(c)):
        xi, yi, xj, yj = c[i, 0], c[i, 1], c[j, 0], c[j, 1]
        if yi != yj:
            w ^= ((yi > y) != (yj > y)) & (x < (xj - xi) * (y - yi) / (yj - yi) + xi)
        j = i
    d = np.where(w, d, -d)
    return ss(-soft, soft, d).astype(F) if soft else w.astype(F)


def blur(A, sig):
    """Gaussian blur of a 2-D array; wide ones are done with three box passes (much faster). sig: number or (v, u)."""
    A = np.asarray(A, F)
    for ax, s in enumerate((sig, sig) if np.isscalar(sig) else sig):
        if s < .3:
            continue
        if s < 5:
            A = ndimage.gaussian_filter1d(A, s, ax, mode='nearest')
        else:
            n = max(int(round(np.sqrt(4 * s * s + 1))), 1) | 1
            for _ in range(3):
                A = ndimage.uniform_filter1d(A, n, ax, mode='nearest')
    return A


# ---------------------------------------------------------------- noise
def hash2(i, j, seed=0):
    n = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + int(seed) * 982451653) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return (((n ^ (n >> 16)) & 0xffffffff) / 4294967295.0).astype(F)


def vnoise(x, y, seed=0):
    xi, yi = np.floor(x), np.floor(y)
    fx, fy = (x - xi).astype(F), (y - yi).astype(F)
    fx, fy = fx * fx * fx * (fx * (fx * 6 - 15) + 10), fy * fy * fy * (fy * (fy * 6 - 15) + 10)
    a, b, c, d = hash2(xi, yi, seed), hash2(xi + 1, yi, seed), hash2(xi, yi + 1, seed), hash2(xi + 1, yi + 1, seed)
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy


def fbm(x, y, octaves=4, seed=0, gain=.5):
    s, a, t = 0, 1, 0
    for o in range(octaves):
        s = s + a * vnoise(x * 2.03 ** o + 17.3 * o, y * 2.03 ** o - 9.1 * o, seed + o * 31)
        t += a
        a *= gain
    return (s / t).astype(F)


def cells(x, y, seed=0, jitter=.8):
    """Nearest jittered lattice point: distance, two random numbers of that cell, offset."""
    xi, yi = np.floor(x), np.floor(y)
    best = np.full(x.shape, 9., F)
    r1, r2, ox, oy = (np.zeros(x.shape, F) for _ in range(4))
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cx, cy = xi + dx, yi + dy
            px = (cx + .5 + jitter * (hash2(cx, cy, seed) - .5) - x).astype(F)
            py = (cy + .5 + jitter * (hash2(cx, cy, seed + 7) - .5) - y).astype(F)
            d = np.sqrt(px * px + py * py)
            k = d < best
            best = np.where(k, d, best)
            r1, r2 = np.where(k, hash2(cx, cy, seed + 13), r1), np.where(k, hash2(cx, cy, seed + 29), r2)
            ox, oy = np.where(k, -px, ox), np.where(k, -py, oy)
    return best, r1, r2, ox, oy


def cells3(p, seed=0, jitter=.8):
    """Distance to the nearest point of a jittered 3-D lattice, and a random number of that point: round spots on any surface."""
    c = np.floor(p)
    best, r1 = np.full(p.shape[:-1], 9., F), np.zeros(p.shape[:-1], F)
    for dz in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                q = c + [dx, dy, dz]
                h = [hash2(q[..., 0] + 57 * q[..., 2], q[..., 1] + 131 * q[..., 2], seed + 7 * k) for k in range(4)]
                d = np.sqrt(sum((q[..., k] + .5 + jitter * (h[k] - .5) - p[..., k]) ** 2 for k in range(3))).astype(F)
                k = d < best
                best, r1 = np.where(k, d, best), np.where(k, h[3], r1)
    return best, r1


# ---------------------------------------------------------------- surfaces
def normals(P, flip=False):
    """Unit normals of a surface grid P[v, u, 3]; for u running to the tail and v running down on the +X side they point outwards."""
    du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0)
    n = np.cross(dv, du)
    return unit(-n if flip else n)


def sample(A, u, v):
    """Bilinear sample of a grid at u, v in 0..1 (texel centres)."""
    H, W = A.shape[:2]
    c = [np.clip(np.asarray(v) * H - .5, 0, H - 1), np.clip(np.asarray(u) * W - .5, 0, W - 1)]
    if A.ndim == 2:
        return ndimage.map_coordinates(A, c, order=1, mode='nearest')
    return np.stack([ndimage.map_coordinates(A[..., k], c, order=1, mode='nearest') for k in range(A.shape[2])], -1)


class Mesh:
    """Triangle soup collector for one detail level."""

    def __init__(self):
        self.pos, self.nrm, self.uv, self.col, self.idx, self.n = [], [], [], [], [], 0
        self.solid = []          # triangles that take part in the normal bake

    def add(self, pos, nrm, uv, col, idx, bake=True):
        pos, nrm, uv, col, idx = (np.asarray(a) for a in (pos, nrm, uv, col, idx))
        k = np.linalg.norm(np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]]), axis=1) > 1e-10
        idx = idx[k]
        self.pos.append(pos.astype(F)); self.nrm.append(unit(nrm).astype(F)); self.uv.append(uv.astype(F)); self.col.append(col.astype(F))
        self.idx.append(idx + self.n)
        if bake:
            self.solid.append(idx + self.n)
        self.n += len(pos)

    def arrays(self):
        return (np.concatenate(self.pos), np.concatenate(self.nrm), np.concatenate(self.uv), np.clip(np.concatenate(self.col), 0, 1), np.concatenate(self.idx).astype(np.uint32))

    def tris(self):
        return sum(len(i) for i in self.idx)

    def join(self, o):
        """Both meshes in one (for a bake that covers several poses)."""
        m = Mesh()
        for k in ('pos', 'nrm', 'uv', 'col'):
            setattr(m, k, getattr(self, k) + getattr(o, k))
        m.idx, m.solid, m.n = self.idx + [i + self.n for i in o.idx], self.solid + [i + self.n for i in o.solid], self.n + o.n
        return m


def grid_idx(nv, nu, flip=False):
    """Two triangles per cell of a (nv, nu) vertex grid; diagonals alternate for smoother shading."""
    i = np.arange(nv * nu).reshape(nv, nu)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel()
    alt = ((np.add.outer(np.arange(nv - 1), np.arange(nu - 1)) % 2) == 1).ravel()
    t = np.where(alt[:, None], np.stack([a, c, b, b, c, d], 1), np.stack([a, c, d, a, d, b], 1)).reshape(-1, 3)
    return t[:, ::-1] if flip else t


def hull_idx(P, N, nv, nu):
    """Like grid_idx, but every cell is split along the diagonal that stands further out, so coarse bodies stay full."""
    i = np.arange(nv * nu).reshape(nv, nu)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel()
    out = (((P[b] + P[c]) - (P[a] + P[d])) * (N[a] + N[b] + N[c] + N[d])).sum(1) > 0
    return np.where(out[:, None], np.stack([a, c, b, b, c, d], 1), np.stack([a, c, d, a, d, b], 1)).reshape(-1, 3)


# ---------------------------------------------------------------- atlas
class Atlas:
    def __init__(self, w=1024, h=512, s=2):
        self.w, self.h, self.s = w, h, s
        W, H = w * s, h * s
        self.rgb = np.full((H, W, 3), .5, F)
        self.alpha = np.zeros((H, W), F)
        self.orm = np.dstack([np.ones((H, W), F), np.full((H, W), .5, F), np.zeros((H, W), F)])
        self.nhi = np.zeros((H, W, 3), F)
        self.em = np.zeros((H, W, 3), F)
        self.known = np.zeros((H, W), bool)
        self.rect, self.solid = {}, .35      # solid: alpha above which a texel's colour is trusted

    def shape(self, name):
        x, y, w, h = self.rect[name]
        return h * self.s, w * self.s

    def grid(self, name):
        H, W = self.shape(name)
        u, v = np.meshgrid((np.arange(W) + .5) / W, (np.arange(H) + .5) / H)
        return u.astype(F), v.astype(F)

    def uv(self, name, u, v):
        x, y, w, h = self.rect[name]
        return np.stack([(x + np.asarray(u) * w) / self.w, (y + np.asarray(v) * h) / self.h], -1)

    def put(self, name, rgb, alpha=1., rough=.4, metal=0., ao=1., P=None, height=None, flip=False, em=None, nhi=None):
        x, y, w, h = (k * self.s for k in self.rect[name])
        q = np.s_[y:y + h, x:x + w]
        self.rgb[q] = rgb
        self.alpha[q] = alpha
        self.orm[q] = np.dstack([np.broadcast_to(np.asarray(k, F), (h, w)) for k in (ao, rough, metal)])
        if nhi is None:
            n = normals(P, flip)
            nhi = normals(P + n * height[..., None], flip) if height is not None else n
        self.nhi[q] = nhi
        if em is not None:
            self.em[q] = em
        self.known[q] = True

    def bake(self, mesh, max_tilt=.12):
        """Tangent-space normal map for a mesh whose UVs are in this atlas."""
        pos, nrm, uv, _, _ = mesh.arrays()
        idx = np.concatenate(mesh.solid)
        H, W = self.alpha.shape
        N = np.zeros((H, W, 3), F); T = np.zeros((H, W, 3), F); B = np.zeros((H, W, 3), F); hit = np.zeros((H, W), bool)
        px = uv * [W, H] - .5
        for t in idx:
            p, q = px[t], uv[t]
            e1, e2 = q[1] - q[0], q[2] - q[0]
            det = e1[0] * e2[1] - e2[0] * e1[1]
            if abs(det) < 1e-12:
                continue
            x0, x1 = max(int(np.floor(p[:, 0].min())), 0), min(int(np.ceil(p[:, 0].max())), W - 1)
            y0, y1 = max(int(np.floor(p[:, 1].min())), 0), min(int(np.ceil(p[:, 1].max())), H - 1)
            if x1 < x0 or y1 < y0:
                continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
            d1, d2 = p[1] - p[0], p[2] - p[0]
            D = d1[0] * d2[1] - d2[0] * d1[1]
            b1 = ((X - p[0, 0]) * d2[1] - d2[0] * (Y - p[0, 1])) / D
            b2 = (d1[0] * (Y - p[0, 1]) - (X - p[0, 0]) * d1[1]) / D
            m = (b1 >= -.02) & (b2 >= -.02) & (b1 + b2 <= 1.02)
            if not m.any():
                continue
            P1, P2 = pos[t[1]] - pos[t[0]], pos[t[2]] - pos[t[0]]
            Pu, Pv = (P1 * e2[1] - P2 * e1[1]) / det, (P2 * e1[0] - P1 * e2[0]) / det
            n = unit(nrm[t[0]] + (nrm[t[1]] - nrm[t[0]]) * b1[m][:, None] + (nrm[t[2]] - nrm[t[0]]) * b2[m][:, None])
            sg = np.sign((n * np.cross(Pu, Pv)).sum(1, keepdims=True))
            tt, bb = np.cross(Pv, n) * sg, np.cross(n, Pu) * sg
            k = 1 / np.maximum(np.maximum(np.linalg.norm(tt, axis=1), np.linalg.norm(bb, axis=1)), 1e-9)[:, None]
            Ys, Xs = Y[m], X[m]
            N[Ys, Xs], T[Ys, Xs], B[Ys, Xs], hit[Ys, Xs] = n, tt * k, bb * k, True
        use = self.known & hit
        nz = (self.nhi * N).sum(2)
        t = self.nhi - nz[..., None] * N
        a, b, c = (T * T).sum(2), (T * B).sum(2), (B * B).sum(2)
        d1, d2 = (t * T).sum(2), (t * B).sum(2)
        D = np.maximum(a * c - b * b, 1e-6)
        nx, ny = (d1 * c - d2 * b) / D, (d2 * a - d1 * b) / D
        out = np.dstack([nx, ny, np.maximum(nz, max_tilt)])
        out[~use] = [0, 0, 1]
        out = unit(out)
        self.tn = _fill(out, use)
        return self.tn

    def textures(self, nsize=(512, 256), osize=(256, 128)):
        s = self.s
        col = _fill(self.rgb, self.known & (self.alpha > self.solid))
        d, i = ndimage.distance_transform_edt(~self.known, return_indices=True)       # carry alpha a little past the patch edges: no pinholes along seams
        c = np.dstack([col, np.where(d <= 3 * s, self.alpha[i[0], i[1]], 0)])
        size = (self.w, self.h)
        r = np.stack([np.asarray(Image.fromarray(c[..., k]).resize(size, Image.LANCZOS if k < 3 else Image.BOX)) for k in range(4)], -1)
        n = np.stack([np.asarray(Image.fromarray(self.tn[..., k].astype(F)).resize(nsize, Image.BOX)) for k in range(3)], -1)
        n = unit(n) * [1, -1, 1]                       # glTF green points up the picture
        o = np.stack([np.asarray(Image.fromarray(_fill(self.orm, self.known)[..., k].astype(F)).resize(osize, Image.BOX)) for k in range(3)], -1)
        d = np.random.default_rng(1).uniform(-.5, .5, r.shape) / 255
        out = dict(color=Image.fromarray(_u8(r + d * [1, 1, 1, 0]), 'RGBA'), normal=Image.fromarray(_u8(n * .5 + .5), 'RGB'), orm=Image.fromarray(_u8(o), 'RGB'))
        if self.em.any():
            e = np.stack([np.asarray(Image.fromarray(self.em[..., k]).resize((self.w // 2, self.h // 2), Image.BOX)) for k in range(3)], -1)
            out['emissive'] = Image.fromarray(_u8(e), 'RGB')
        return out


def _u8(a):
    return (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)


def _fill(img, known):
    i = ndimage.distance_transform_edt(~known, return_distances=False, return_indices=True)
    return img[i[0], i[1]]


def shelves(items, width, height, fixed=0, gap=8):
    """Lays {name: (w, h) relative sizes} out on 1-3 shelves of the given area at the largest common scale, then stretches them to
    fill it. A fixed x fixed square ('eye') goes at the end of one shelf. Returns {name: (x, y, w, h)}."""
    names, best = list(items), None
    for way in itertools.product(range(3), repeat=len(names)):
        m = max(way) + 1
        if len(set(way)) < m:
            continue
        rows = [[n for n, k in zip(names, way) if k == i] for i in range(m)]
        W, H = [sum(items[n][0] for n in r) for r in rows], [max(items[n][1] for n in r) for r in rows]
        free = height - gap * (m - 1)
        for e in range(m) if fixed else [-1]:
            room = [width - gap * (len(r) - 1) - (fixed + gap if i == e else 0) for i, r in enumerate(rows)]
            k = min(min(a / b for a, b in zip(room, W)), free / sum(H))
            hs = [free * h / sum(H) for h in H]
            if fixed and hs[e] < fixed:
                hs = [fixed if i == e else (free - fixed) * h / max(sum(H) - H[e], 1e-9) for i, h in enumerate(H)]
                k = min([k] + [hs[i] / H[i] for i in range(m) if i != e])
            if best is None or k > best[0]:
                best = (k, rows, room, W, hs, e)
    _, rows, room, W, hs, e = best
    out, y = {}, 0
    for i, r in enumerate(rows):
        x, h = 0, int(hs[i]) // 4 * 4
        for n in r:
            w = int(items[n][0] / W[i] * room[i]) // 4 * 4
            out[n] = (x, y, w, h)
            x += w + gap
        if i == e:
            out['eye'] = (width - fixed, y, fixed, fixed)
        y += h + gap
    return out


# ---------------------------------------------------------------- GLB
def write_glb(path, nodes, tex, material='fish', cutoff=.4, double=True, emissive=1., blend=False):
    """nodes: [(name, Mesh or None, extras)] each at identity; tex: PIL pictures color, normal, orm[, emissive]."""
    blob, views, acc = bytearray(), [], []

    def view(b, target=None):
        while len(blob) % 4:
            blob.append(0)
        v = dict(buffer=0, byteOffset=len(blob), byteLength=len(b))
        if target:
            v['target'] = target
        blob.extend(b); views.append(v)
        return len(views) - 1

    def accessor(a, typ, comp, target, mm=False):
        d = dict(bufferView=view(a.tobytes(), target), componentType=comp, count=len(a) if typ != 'SCALAR' else a.size, type=typ)
        if mm:
            d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(d)
        return len(acc) - 1

    g = dict(asset=dict(version='2.0', generator='ABYSS fish builder'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], images=[], textures=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)])
    ti = {}
    for k, im in tex.items():
        b = io.BytesIO(); im.save(b, 'PNG')
        g['images'].append(dict(bufferView=view(b.getvalue()), mimeType='image/png', name=k))
        g['textures'].append(dict(source=len(g['images']) - 1, sampler=0)); ti[k] = len(g['textures']) - 1
    m = dict(name=material, pbrMetallicRoughness=dict(baseColorTexture=dict(index=ti['color']), metallicRoughnessTexture=dict(index=ti['orm']), metallicFactor=1, roughnessFactor=1), occlusionTexture=dict(index=ti['orm']), normalTexture=dict(index=ti['normal']), doubleSided=double)
    if blend:
        m['alphaMode'] = 'BLEND'
    elif cutoff:
        m['alphaMode'], m['alphaCutoff'] = 'MASK', cutoff
    if 'emissive' in ti:
        m['emissiveTexture'], m['emissiveFactor'] = dict(index=ti['emissive']), [emissive] * 3
    g['materials'] = [m]
    for name, mesh, *ex in nodes:
        n = dict(name=name)
        if isinstance(mesh, Mesh):
            p, nr, uv, c, i = mesh.arrays()
            p, nr, uv, c, i = _weld(p, nr, uv, c, i)
            if c.shape[1] == 4 and not c[:, 3].any():                     # a fourth movement weight only where it is used
                c = np.ascontiguousarray(c[:, :3])
            g['meshes'].append(dict(name=name, primitives=[dict(attributes=dict(POSITION=accessor(p, 'VEC3', 5126, 34962, True), NORMAL=accessor(nr, 'VEC3', 5126, 34962), TEXCOORD_0=accessor(uv, 'VEC2', 5126, 34962), COLOR_0=accessor(c, f'VEC{c.shape[1]}', 5126, 34962)), indices=accessor(i, 'SCALAR', 5125, 34963), material=0)]))
            n['mesh'] = len(g['meshes']) - 1
        elif mesh is not None:
            n['translation'] = [float(k) for k in mesh]
        if ex and ex[0]:
            n['extras'] = ex[0]
        g['nodes'].append(n); g['scenes'][0]['nodes'].append(len(g['nodes']) - 1)
    g['bufferViews'], g['accessors'] = views, acc
    while len(blob) % 4:
        blob.append(0)
    g['buffers'] = [dict(byteLength=len(blob))]
    j = json.dumps(g, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))


def _weld(p, n, uv, c, i):
    k = np.round(np.concatenate([p * 2e5, n * 500, uv * 16384, c * 255], 1)).astype(np.int64)
    _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    order = np.argsort(first)                       # keep the original order (nice for the vertex cache)
    rank = np.empty_like(order); rank[order] = np.arange(len(order))
    f = first[order]
    t = rank[inv.ravel()][i]
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    return p[f], n[f], uv[f], c[f], t.astype(np.uint32)
