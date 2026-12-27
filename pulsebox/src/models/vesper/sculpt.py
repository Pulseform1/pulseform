"""Small sculpting kit: shapes are distance fields that melt into each other, turned into meshes at any detail."""
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
A = lambda *v: np.array(v, np.float32)
def length(p): return np.sqrt((p*p).sum(-1))
def smin(a, b, k):
    h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a, b, k): return -smin(-a, -b, k)
def step(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def ell(p, c, r):
    q = (p-A(*c)); r = A(*r); k0 = length(q/r); k1 = length(q/(r*r)); return k0*(k0-1)/np.maximum(k1, 1e-6)
def cone(p, a, b, ra, rb):
    a, b = A(*a), A(*b); ab = b-a; h = np.clip(((p-a)@ab)/(ab@ab), 0, 1); return length(p-a-h[..., None]*ab)-(ra+(rb-ra)*h)
def chain(p, pts, rs, k=.01):
    d = None
    for i in range(len(pts)-1):
        c = cone(p, pts[i], pts[i+1], rs[i], rs[i+1]); d = c if d is None else smin(d, c, k)
    return d
def along(p, a, b):
    a, b = A(*a), A(*b); ab = b-a; return ((p-a)@ab)/(ab@ab)
def loft(p, rows, n=2.3):
    """body made of stacked ovals. rows: (y, cx, cz, rx, rz)"""
    R = np.array(rows, np.float32); R = R[np.argsort(R[:, 0])]; y = p[..., 1]
    from scipy.interpolate import PchipInterpolator as P
    g = np.linspace(R[0, 0], R[-1, 0], 800); j = np.clip((y-R[0, 0])/(R[-1, 0]-R[0, 0])*799, 0, 798.999); i = j.astype(np.int32); f = (j-i).astype(np.float32)
    def at(k): t = P(R[:, 0], R[:, k])(g).astype(np.float32); return t[i]*(1-f)+t[i+1]*f
    cx, cz, rx, rz = at(1), at(2), at(3), at(4)
    q = (np.abs((p[..., 0]-cx)/rx)**n+np.abs((p[..., 2]-cz)/rz)**n)**(1/n); m = np.minimum(rx, rz)
    d = (q-1)*m*.92; cap = np.maximum(R[0, 0]-y, y-R[-1, 0]); return np.maximum(d, cap)
def spline(pts, per=10, closed=True):
    P = np.array(pts, float); n = len(P); out = []
    for i in range(n if closed else n-1):
        g = (lambda j: P[j % n]) if closed else (lambda j: P[min(max(j, 0), n-1)])
        a, b, c, d = g(i-1), g(i), g(i+1), g(i+2)
        for t in np.linspace(0, 1, per, endpoint=False): out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    if not closed: out.append(P[-1])
    return np.array(out)
_PC = {}
def poly(x, y, V):
    """like poly1, but big jobs look the answer up in a fine table"""
    if x.size < 300000: return poly1(x, y, V)
    V = np.asarray(V, np.float32); k = V.tobytes(); lo, hi = V.min(0)-.02, V.max(0)+.02; st = max(.0002, float((hi-lo).max())/700)
    if k not in _PC: _PC[k] = poly1(*np.meshgrid(np.arange(lo[0], hi[0], st, np.float32), np.arange(lo[1], hi[1], st, np.float32), indexing='ij'), V)
    T = _PC[k]; u, v = np.clip((x-lo[0])/st, 0, T.shape[0]-1.001), np.clip((y-lo[1])/st, 0, T.shape[1]-1.001); i, j = u.astype(np.int32), v.astype(np.int32); a, b = u-i, v-j
    return ((T[i, j]*(1-a)+T[i+1, j]*a)*(1-b)+(T[i, j+1]*(1-a)+T[i+1, j+1]*a)*b).astype(np.float32)
def poly1(x, y, V):
    """signed distance to a flat outline (negative inside)"""
    V = np.asarray(V, np.float32); d = np.full(x.shape, 1e9, np.float32); s = np.zeros(x.shape, bool)
    for i in range(len(V)):
        a, b = V[i], V[i-1]; e = b-a; wx, wy = x-a[0], y-a[1]; t = np.clip((wx*e[0]+wy*e[1])/max(e@e, 1e-12), 0, 1)
        d = np.minimum(d, (wx-e[0]*t)**2+(wy-e[1]*t)**2); c = (a[1] > y) != (b[1] > y)
        if e[1] != 0: s ^= c & (x < e[0]*(y-a[1])/e[1]+a[0])
    return np.sqrt(d)*np.where(s, -1, 1)
def grad(f, v, e=6e-4):
    n = np.stack([f(v+A(*(e if j == i else 0 for j in range(3))))-f(v-A(*(e if j == i else 0 for j in range(3)))) for i in range(3)], -1); return n/np.maximum(length(n), 1e-9)[:, None]
def mesh(f, lo, hi, res, tris=None, normal=None):
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi-lo)/res).astype(int)+1; xs = [np.linspace(lo[i], lo[i]+res*(n[i]-1), n[i], dtype=np.float32) for i in range(3)]
    V = np.empty(n, np.float32); Y, Z = np.meshgrid(xs[1], xs[2], indexing='ij')
    for i in range(0, n[0], 48):
        X = xs[0][i:i+48]; P = np.stack([np.broadcast_to(X[:, None, None], (len(X),)+Y.shape), np.broadcast_to(Y, (len(X),)+Y.shape), np.broadcast_to(Z, (len(X),)+Z.shape)], -1); V[i:i+48] = f(P)
    v, t, _, _ = marching_cubes(V, 0, spacing=(res,)*3); v = (v+lo).astype(np.float32); t = t[:, ::-1].astype(np.int32)
    if tris and len(t) > tris: v, t = fs.simplify(v, t, 1-tris/len(t))
    v = v.astype(np.float32); nn = grad(normal or f, v, 6e-4 if res < .0031 else res*3.4);   # cloth is cut coarsely and takes the light by its broad shape: small wrinkles would only break the edge of the shade into blotches
    q = v-v.mean(0)
    if (q[t[:, 0]]*np.cross(q[t[:, 1]], q[t[:, 2]])).sum() < 0: t = t[:, ::-1]
    return v, t, nn.astype(np.float32)
def vnormals(v, t):
    fn = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); n = np.zeros_like(v)
    for i in range(3): np.add.at(n, t[:, i], fn)
    return n/np.maximum(length(n), 1e-12)[:, None]
def grid(P, uv=None, thick=.004):
    """a sheet of cloth from a grid of points. gives outside, lining (with the same map) and the edge"""
    P = np.asarray(P, np.float32); a, b, _ = P.shape; I = np.arange(a*b).reshape(a, b); q = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); v = P.reshape(-1, 3); n = vnormals(v, t); w = v-n*thick
    rim = np.concatenate([I[0, :], I[1:, -1], I[-1, -2::-1], I[-2:0:-1, 0]]); m = len(rim); rv = np.concatenate([v[rim], w[rim]]); j = np.arange(m); k = (j+1) % m; rt = np.concatenate([np.stack([j, k, j+m], -1), np.stack([k, k+m, j+m], -1)])
    return (v, t, n, uv), (w, t[:, ::-1], -n, uv), (rv, rt, vnormals(rv, rt), None)
def strand(ctrl, w, th, out, steps=16, seg=8, prof=None):
    """a lock of hair or ribbon: a flat lens shape pulled along a curve. out(p) says which way is outwards"""
    c = spline(ctrl, max(2, steps//(len(ctrl)-1)), False); n = len(c); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; V = []; N = []
    for i in range(n):
        s = i/(n-1); o = out(c[i]); o = o-T[i]*(o@T[i]); o /= np.linalg.norm(o)+1e-9; b = np.cross(T[i], o); r = prof(s) if prof else (.55+.45*min(1, s/.3))*(1-s**2.6)**.8+.004
        for k in range(seg):
            a = k/seg*2*np.pi; ca, sa = np.cos(a), np.sin(a); V.append(c[i]+b*ca*w*r+o*(sa*th*r*(1 if sa > 0 else .5)-abs(ca)**2*th*.5*r)); m = b*ca*th+o*sa*w; N.append(m/np.linalg.norm(m))
    V.append(c[-1]); N.append(T[-1]); V.append(c[0]); N.append(-T[0]); t = []
    for i in range(n-1):
        for k in range(seg): a, b = i*seg+k, i*seg+(k+1) % seg; t += [[a, b, a+seg], [b, b+seg, a+seg]]
    for k in range(seg): t += [[(n-1)*seg+k, (n-1)*seg+(k+1) % seg, n*seg], [(k+1) % seg, k, n*seg+1]]
    V, N, t = np.array(V, np.float32), np.array(N, np.float32), np.array(t, np.int32); fn = np.cross(V[t[:, 1]]-V[t[:, 0]], V[t[:, 2]]-V[t[:, 0]])
    if (fn*N[t].mean(1)).sum() < 0: t = t[:, ::-1]
    return V, t, N
def join(L):
    V, T, N, U, o = [], [], [], [], 0
    for q in L: V.append(q[0]); T.append(q[1]+o); N.append(q[2]); U.append(q[3] if len(q) > 3 and q[3] is not None else np.zeros((len(q[0]), 2), np.float32)); o += len(q[0])
    return np.concatenate(V), np.concatenate(T), np.concatenate(N), np.concatenate(U)
def rot(ax, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax], np.float32)
def move(q, R=np.eye(3, dtype=np.float32), o=(0, 0, 0), about=(0, 0, 0)):
    c = A(*about); return ((q[0]-c)@R.T+c+A(*o), q[1], q[2]@R.T)+tuple(q[3:])
