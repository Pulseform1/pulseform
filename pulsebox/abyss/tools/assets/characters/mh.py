"""Minimal MakeHuman (hm08) engine in numpy: base mesh, morph targets, fitted clothes, game rig and weights.

Reads the CC0 MakeHuman data files directly (base.obj, *.target.gz, *.mhclo, rig/weight JSON).
Coordinates are MakeHuman's own: decimetres, +Y up, facing +Z, the person's left is +X (the same axes as glTF).
"""
import gzip, json, os, glob, functools
import numpy as np

RAW = os.environ.get('ABYSS_RAW', '/tmp/claude-0/s/533474443866/scratchpad/ab/raw') + '/characters'
DATA = RAW + '/mpfb/data'
SRC = RAW + '/src'
SYS = SRC + '/makehuman_system_assets'


class Obj:
    """Polygon mesh: v (n,3), vt (m,2), faces as lists of (vertex, uv) index tuples, group name per face."""
    def __init__(self, path):
        v, vt, f, ft, grp, g = [], [], [], [], [], ''
        for ln in open(path, errors='ignore'):
            if ln.startswith('v '): v.append([float(x) for x in ln.split()[1:4]])
            elif ln.startswith('vt '): vt.append([float(x) for x in ln.split()[1:3]])
            elif ln.startswith('g '): g = ln[2:].strip()
            elif ln.startswith('f '):
                a, b = [], []
                for w in ln.split()[1:]:
                    p = w.split('/'); a.append(int(p[0]) - 1); b.append(int(p[1]) - 1 if len(p) > 1 and p[1] else -1)
                f.append(a); ft.append(b); grp.append(g)
        self.v, self.vt, self.f, self.ft, self.g = np.array(v, float), np.array(vt, float).reshape(-1, 2), f, ft, np.array(grp)


@functools.lru_cache(None)
def base():
    return Obj(DATA + '/3dobjs/base.obj')


@functools.lru_cache(None)
def vgroups():
    d = json.load(open(DATA + '/mesh_metadata/basemesh_vertex_groups.json'))
    return {k: np.concatenate([np.arange(a, b + 1) for a, b in v]) for k, v in d.items()}


@functools.lru_cache(None)
def _target(path):
    idx, d = [], []
    with gzip.open(path, 'rt', errors='ignore') as fh:
        for ln in fh:
            w = ln.split()
            if len(w) == 4 and w[0][0].isdigit(): idx.append(int(w[0])); d.append([float(x) for x in w[1:]])
    return np.array(idx, int), np.array(d, float).reshape(-1, 3)


TD = DATA + '/targets/'


def tpath(name):
    """'nose/nose-scale-horiz-incr' -> file path (raises when missing)"""
    p = TD + name + '.target.gz'
    if not os.path.exists(p): raise FileNotFoundError(p)
    return p


def _seg(value, parts):
    """MakeHuman macro interpolation: value 0..1 -> {name: weight}"""
    for p in parts:
        if p['lowest'] < value < p['highest']:
            r = (value - max(0, p['lowest'])) / (min(1, p['highest']) - max(0, p['lowest'])); r = min(1, max(0, r)); o = {}
            if p['low']: o[p['low']] = 1 - r
            if p['high']: o[p['high']] = r
            return o
    return {}


def macro(gender=1., age=.5, muscle=.5, weight=.5, height=.5, proportions=.5, race=None, cup=.5, firm=.5):
    """returns [(path, weight)] for the macro sliders (all 0..1)"""
    race = race or {'caucasian': 1.}
    m = json.load(open(TD + 'macrodetails/macro.json'))['macrotargets']
    G, A, M, W = (_seg(v, m[k]['parts']) for k, v in (('gender', gender), ('age', age), ('muscle', muscle), ('weight', weight)))
    H, P = _seg(height, m['height']['parts']), _seg(proportions, m['proportions']['parts'])
    C, F = _seg(cup, m['cupsize']['parts']), _seg(firm, m['firmness']['parts'])
    out = []

    def add(name, w):
        p = TD + name + '.target.gz'
        if w > 1e-4 and os.path.exists(p): out.append((p, w))
    for g, gw in G.items():
        for a, aw in A.items():
            for r, rw in race.items(): add(f'macrodetails/{r}-{g}-{a}', gw * aw * rw)
            for mu, mw in M.items():
                for we, ww in W.items():
                    k = gw * aw * mw * ww; b = f'{g}-{a}-{mu}-{we}'
                    add(f'macrodetails/universal-{b}', k)
                    for h, hw in H.items(): add(f'macrodetails/height/{b}-{h}', k * hw)
                    for p, pw in P.items(): add(f'macrodetails/proportions/{b}-{p}', k * pw)
                    if g == 'female':
                        for c, cw in C.items():
                            for f, fw in F.items(): add(f'breast/{b}-{c}-{f}', k * cw * fw)
    return out


def shape(macros, details=()):
    """base mesh vertices with macro targets and [(target name, weight)] details applied"""
    v = base().v.copy()
    for p, w in macros:
        i, d = _target(p); v[i] += d * w
    for n, w in details:
        i, d = _target(tpath(n)); v[i] += d * w
    return v


class Clothes:
    """A MakeClothes asset: a mesh whose vertices ride on body triangles."""
    def __init__(self, path):
        self.dir = os.path.dirname(path); self.path = path
        self.scale, self.delete, mode, refs, wts, off = {}, [], '', [], [], []
        self.mat = self.obj_file = None; self.shear = {}
        for ln in open(path, errors='ignore'):
            w = ln.split()
            if not w or w[0].startswith('#'): continue
            k = w[0]
            if k == 'verts': mode = 'v'; continue
            if k == 'delete_verts': mode = 'd'; continue
            if k in ('x_scale', 'y_scale', 'z_scale'): self.scale[k[0]] = (int(w[1]), int(w[2]), float(w[3])); mode = ''; continue
            if k == 'obj_file': self.obj_file = ln.split(None, 1)[1].strip(); continue
            if k == 'material': self.mat = ln.split(None, 1)[1].strip(); continue
            if mode == 'v':
                try: n = [float(x) for x in w]
                except ValueError: mode = ''; continue
                if len(n) == 1: refs.append([int(n[0])] * 3); wts.append([1, 0, 0]); off.append([0, 0, 0])
                else: refs.append([int(x) for x in n[:3]]); wts.append(n[3:6]); off.append(n[6:9] if len(n) >= 9 else [0, 0, 0])
            elif mode == 'd':
                i = 0
                while i < len(w):
                    if i + 2 < len(w) and w[i + 1] == '-': self.delete += range(int(w[i]), int(w[i + 2]) + 1); i += 3
                    else: self.delete.append(int(w[i])); i += 1
        self.refs, self.w, self.off = np.array(refs), np.array(wts, float), np.array(off, float)
        self.obj = Obj(os.path.join(self.dir, self.obj_file))
        n = min(len(self.refs), len(self.obj.v)); assert n == len(self.obj.v), (path, len(self.refs), len(self.obj.v))

    def fit(self, body):
        s = [abs(body[self.scale[a][0]][i] - body[self.scale[a][1]][i]) / self.scale[a][2] if a in self.scale else 1. for i, a in enumerate('xyz')]
        return np.einsum('nk,nkj->nj', self.w, body[self.refs]) + self.off * np.array(s)

    def material(self):
        """{key: path} of the textures named in the .mhmat"""
        o, p = {}, os.path.join(self.dir, self.mat)
        for ln in open(p, errors='ignore'):
            w = ln.split(None, 1)
            if len(w) == 2 and w[0].endswith('Texture') and not w[0].startswith('shader'):
                f = os.path.join(self.dir, w[1].strip())
                if os.path.exists(f): o[w[0][:-7].lower()] = f
        return o


def asset(rel):
    """first .mhclo in SRC/rel"""
    return Clothes(sorted(glob.glob(f'{SRC}/{rel}/*.mhclo'))[0])


@functools.lru_cache(None)
def rig():
    """ordered [(name, parent, head verts, tail verts)] of the game-engine rig ('Root' renamed 'root')"""
    r = json.load(open(DATA + '/rigs/standard/rig.game_engine.json')); G = vgroups(); out = []
    ren = lambda n: 'root' if n == 'Root' else n

    def idx(e): return tuple(G[e['cube_name']]) if e['strategy'] == 'CUBE' else tuple(e['vertex_indices']) if e['strategy'] == 'MEAN' else (e['vertex_index'],)

    def walk(p):
        for k, v in r.items():
            if v['parent'] == p: out.append((ren(k), ren(p) if p else None, idx(v['head']), idx(v['tail']))); walk(k)
    walk('')
    return out


def joints(body):
    """{bone: (head, tail)} in the shape's coordinates"""
    return {n: (body[list(h)].mean(0), body[list(t)].mean(0)) for n, _, h, t in rig()}


@functools.lru_cache(None)
def weights():
    """dense (n base vertices, n bones) skin weights in rig() order, normalised"""
    w = json.load(open(DATA + '/rigs/standard/weights.game_engine.json'))['weights']; names = [b[0] for b in rig()]
    W = np.zeros((len(base().v), len(names)))
    for k, l in w.items():
        j = names.index('root' if k == 'Root' else k)
        for i, x in l: W[i, j] = x
    s = W.sum(1, keepdims=True)
    return np.divide(W, s, out=np.zeros_like(W), where=s > 0)


def transfer_weights(c, W):
    """weights for a fitted Clothes asset from the body weights W"""
    k = np.clip(c.w, 0, None); k /= np.maximum(k.sum(1, keepdims=True), 1e-9)
    o = np.einsum('nk,nkj->nj', k, W[c.refs]); return o / np.maximum(o.sum(1, keepdims=True), 1e-9)
