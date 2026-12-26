"""UV atlas packing, rasterising and texture sampling in numpy."""
import numpy as np
from scipy import ndimage, signal


def raster(uv, size):
    """uv (m,3,2) with v up, in 0..1 -> (face index map (-1 = empty), barycentrics (size,size,3)); row 0 is v = 1"""
    p = uv.copy(); p[..., 0] = p[..., 0] * size - .5; p[..., 1] = (1 - p[..., 1]) * size - .5
    idx = np.full((size, size), -1, np.int32); bar = np.zeros((size, size, 3), np.float32)
    lo = np.floor(p.min(1)).astype(int); hi = np.ceil(p.max(1)).astype(int); ext = (hi - lo).max(1) + 1
    d = (p[:, 1, 0] - p[:, 0, 0]) * (p[:, 2, 1] - p[:, 0, 1]) - (p[:, 2, 0] - p[:, 0, 0]) * (p[:, 1, 1] - p[:, 0, 1]); ok = np.abs(d) > 1e-9
    for k in (4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048):
        s = np.where(ok & (ext <= k) & (ext > (k // 2 if k > 4 else 0)))[0]
        if not len(s): continue
        yy, xx = np.mgrid[0:k, 0:k]; xx, yy = xx.ravel(), yy.ravel(); step = max(1, 4_000_000 // (k * k))
        for a in range(0, len(s), step):
            q = s[a:a + step]; X, Y = lo[q, 0][:, None] + xx, lo[q, 1][:, None] + yy; A, B, C = p[q, 0], p[q, 1], p[q, 2]
            b1 = ((X - A[:, :1]) * (C[:, 1:] - A[:, 1:]) - (C[:, :1] - A[:, :1]) * (Y - A[:, 1:])) / d[q][:, None]; b2 = ((B[:, :1] - A[:, :1]) * (Y - A[:, 1:]) - (X - A[:, :1]) * (B[:, 1:] - A[:, 1:])) / d[q][:, None]; b0 = 1 - b1 - b2
            m = (b0 >= -1e-4) & (b1 >= -1e-4) & (b2 >= -1e-4) & (X >= 0) & (Y >= 0) & (X < size) & (Y < size); r, c = np.where(m)
            idx[Y[r, c], X[r, c]] = q[r]; bar[Y[r, c], X[r, c]] = np.stack([b0[r, c], b1[r, c], b2[r, c]], 1)
    return idx, bar


def dilate(img, mask, px=None):
    """fill empty texels with the nearest filled one"""
    if mask.all(): return img
    i = ndimage.distance_transform_edt(~mask, return_distances=False, return_indices=True); return img[tuple(i)]


def sample(img, uv, wrap=True):
    """bilinear lookup; img (h,w,c) float, uv (...,2) v up"""
    h, w = img.shape[:2]; x = uv[..., 0] * w - .5; y = (1 - uv[..., 1]) * h - .5; x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    g = (lambda a, n: a % n) if wrap else (lambda a, n: np.clip(a, 0, n - 1))
    X0, X1, Y0, Y1 = g(x0, w), g(x0 + 1, w), g(y0, h), g(y0 + 1, h)
    return (img[Y0, X0] * (1 - fx) + img[Y0, X1] * fx) * (1 - fy) + (img[Y1, X0] * (1 - fx) + img[Y1, X1] * fx) * fy


def pack(charts, size=1024, margin=4, grid=256, rot=(0, 1, 2, 3), order=None, verbose=False):
    """charts: list of (k,3,2) triangle UVs in texels at the wanted density. Returns (placed charts in 0..1, scale).
    Bitmap packer: finds the largest common scale <= 1 at which everything fits."""
    base = [c - c.reshape(-1, 2).min(0) for c in charts]; area = [np.prod(c.reshape(-1, 2).max(0)) for c in base]; od = np.argsort(area)[::-1]; cell = size / grid

    def turned(c, r):
        if r == 0: q = c
        elif r == 1: q = np.stack([-c[..., 1], c[..., 0]], -1)
        elif r == 2: q = -c
        else: q = np.stack([c[..., 1], -c[..., 0]], -1)
        return q - q.reshape(-1, 2).min(0)

    def mask(c, s):
        e = c.reshape(-1, 2).max(0) * s; n = int(np.ceil((max(e) + 2 * margin) / cell)) + 1
        if n > grid + 2: return None
        i, _ = raster((c * s + margin) / (n * cell), n * 2); m = i >= 0; m = m[::-1]                                       # row 0 = lowest v
        # triangles thinner than a cell: also mark their vertices
        v = ((c.reshape(-1, 2) * s + margin) / cell * 2).astype(int); m[np.clip(v[:, 1], 0, n * 2 - 1), np.clip(v[:, 0], 0, n * 2 - 1)] = True
        m = m.reshape(n, 2, n, 2).any((1, 3)); r = max(1, int(np.ceil(margin / cell))); m = ndimage.binary_dilation(m, np.ones((3, 3)), r); y, x = np.where(m); return m[:y.max() + 1, :x.max() + 1]

    def attempt(s):
        occ = np.zeros((grid, grid)); res = {}
        for i in od:
            best = None
            for r in rot:
                c = turned(base[i], r); m = mask(c, s)
                if m is None or m.shape[0] > grid or m.shape[1] > grid: continue
                f = signal.fftconvolve(occ, m[::-1, ::-1].astype(float), 'valid') < .5; y, x = np.where(f)
                if not len(y): continue
                j = np.argmin(y + m.shape[0] + .02 * (x + m.shape[1])); k = (y[j] + m.shape[0] + .02 * (x[j] + m.shape[1]), y[j], x[j], r, m)
                if best is None or k[0] < best[0]: best = k
            if best is None: return None
            _, y, x, r, m = best; occ[y:y + m.shape[0], x:x + m.shape[1]] += m; res[i] = (turned(base[i], r) * s + margin + np.array([x, y]) * cell) / size
        return res
    lo, hi, got = 0., 1., attempt(1.)
    if got is not None: lo = 1.
    else:
        s = .7
        for _ in range(9):
            g = attempt(s)
            if g is not None: got, lo = g, s
            else: hi = s
            s = (lo + hi) / 2 if lo else s * .7
    if verbose: print('   atlas scale %.3f, %d charts' % (lo, len(charts)))
    return [got[i] for i in range(len(charts))], lo


srgb2lin = lambda c: np.where(c <= .04045, c / 12.92, ((np.maximum(c, 0) + .055) / 1.055) ** 2.4)
lin2srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)


class Noise:
    """tileable 3D value noise, smooth interpolation"""
    def __init__(s, seed=0, n=32): s.n = n; s.g = np.random.RandomState(seed).rand(n, n, n).astype('f4')
    def __call__(s, p, freq=1., octaves=1, gain=.5):
        o, a, t = 0, 1., 0.
        for k in range(octaves):
            q = np.asarray(p) * freq * 2 ** k + k * 7.3; i = np.floor(q).astype(int); f = q - i; f = f * f * (3 - 2 * f); i %= s.n; j = (i + 1) % s.n; g = s.g
            x0, y0, z0, x1, y1, z1 = i[..., 0], i[..., 1], i[..., 2], j[..., 0], j[..., 1], j[..., 2]; fx, fy, fz = f[..., 0], f[..., 1], f[..., 2]
            v = ((g[x0, y0, z0] * (1 - fx) + g[x1, y0, z0] * fx) * (1 - fy) + (g[x0, y1, z0] * (1 - fx) + g[x1, y1, z0] * fx) * fy) * (1 - fz) + ((g[x0, y0, z1] * (1 - fx) + g[x1, y0, z1] * fx) * (1 - fy) + (g[x0, y1, z1] * (1 - fx) + g[x1, y1, z1] * fx) * fy) * fz
            o = o + v * a; t += a; a *= gain
        return o / t


smoothstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
