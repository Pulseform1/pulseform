"""Small glTF 2.0 binary writer / reader (numpy only)."""
import io, json, struct
import numpy as np
from PIL import Image

CT = {np.dtype('float32'): 5126, np.dtype('uint32'): 5125, np.dtype('uint16'): 5123, np.dtype('uint8'): 5121}
NC = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}


class Glb:
    def __init__(self, generator='ABYSS characters'):
        self.j = {'asset': {'version': '2.0', 'generator': generator}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [],
                  'accessors': [], 'bufferViews': [], 'buffers': [{}], 'materials': [], 'textures': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]}
        self.b = bytearray()

    def view(self, data, target=None):
        while len(self.b) % 4: self.b.append(0)
        v = {'buffer': 0, 'byteOffset': len(self.b), 'byteLength': len(data)}
        if target: v['target'] = target
        self.b += data; self.j['bufferViews'].append(v); return len(self.j['bufferViews']) - 1

    def acc(self, a, target=None, minmax=False, norm=False):
        a = np.ascontiguousarray(a); n = 1 if a.ndim == 1 else a.shape[1]
        d = {'bufferView': self.view(a.tobytes(), target), 'componentType': CT[a.dtype], 'count': len(a), 'type': NC[n]}
        if norm: d['normalized'] = True
        if minmax: d['min'] = np.atleast_1d(a.min(0)).astype(float).tolist(); d['max'] = np.atleast_1d(a.max(0)).astype(float).tolist()
        self.j['accessors'].append(d); return len(self.j['accessors']) - 1

    def image(self, im, fmt='PNG', name=None, quality=95):
        """PIL image or array -> texture index"""
        if not isinstance(im, Image.Image): im = Image.fromarray(im)
        o = io.BytesIO(); im.save(o, fmt, **({'quality': quality, 'subsampling': 0} if fmt == 'JPEG' else {}))
        e = {'bufferView': self.view(o.getvalue()), 'mimeType': 'image/' + fmt.lower()}
        if name: e['name'] = name
        self.j['images'].append(e); self.j['textures'].append({'source': len(self.j['images']) - 1, 'sampler': 0}); return len(self.j['textures']) - 1

    def material(self, name, color=None, normal=None, orm=None, rgba=(1, 1, 1, 1), rough=1., metal=0., alpha=None, cutoff=.5, double=False, nscale=1., occ=1., emissive=None, ext=None):
        p = {'baseColorFactor': list(rgba), 'roughnessFactor': rough, 'metallicFactor': metal if orm is None else 1.}
        m = {'name': name, 'pbrMetallicRoughness': p}
        if color is not None: p['baseColorTexture'] = {'index': color}
        if orm is not None: p['metallicRoughnessTexture'] = {'index': orm}; m['occlusionTexture'] = {'index': orm, 'strength': occ}
        if normal is not None: m['normalTexture'] = {'index': normal, 'scale': nscale}
        if alpha: m['alphaMode'] = alpha
        if alpha == 'MASK': m['alphaCutoff'] = cutoff
        if double: m['doubleSided'] = True
        if emissive: m['emissiveFactor'] = list(emissive)
        if ext: m['extensions'] = ext; self.j['extensionsUsed'] = sorted(set(self.j.get('extensionsUsed', [])) | set(ext))
        self.j['materials'].append(m); return len(self.j['materials']) - 1

    def prim(self, pos, nrm, idx, mat, uv=None, joints=None, weights=None, color=None, tangent=None):
        A = {'POSITION': self.acc(pos.astype('f4'), 34962, True), 'NORMAL': self.acc(nrm.astype('f4'), 34962)}
        if uv is not None: A['TEXCOORD_0'] = self.acc(uv.astype('f4'), 34962)
        if tangent is not None: A['TANGENT'] = self.acc(tangent.astype('f4'), 34962)
        if joints is not None: A['JOINTS_0'] = self.acc(joints.astype('u1'), 34962); A['WEIGHTS_0'] = self.acc(weights.astype('f4'), 34962)
        if color is not None: A['COLOR_0'] = self.acc(color.astype('f4'), 34962)
        idx = np.asarray(idx).reshape(-1); it = idx.astype('u2' if len(pos) < 65535 else 'u4')
        return {'attributes': A, 'indices': self.acc(it, 34963), 'material': mat}

    def mesh(self, name, prims):
        self.j['meshes'].append({'name': name, 'primitives': prims}); return len(self.j['meshes']) - 1

    def node(self, name, parent=None, **k):
        self.j['nodes'].append({'name': name, **{a: b for a, b in k.items() if b is not None}}); i = len(self.j['nodes']) - 1
        if parent is None: self.j['scenes'][0]['nodes'].append(i)
        else: self.j['nodes'][parent].setdefault('children', []).append(i)
        return i

    def skin(self, name, joints, ibm, root):
        self.j.setdefault('skins', []).append({'name': name, 'joints': joints, 'inverseBindMatrices': self.acc(ibm.astype('f4').transpose(0, 2, 1).reshape(-1, 16)), 'skeleton': root}); return len(self.j['skins']) - 1

    def animation(self, name, times, tracks):
        """tracks: [(node, 'rotation'|'translation', array)]"""
        t = self.acc(times.astype('f4'), None, True); s, c = [], []
        for n, p, a in tracks: s.append({'input': t, 'output': self.acc(a.astype('f4')), 'interpolation': 'LINEAR'}); c.append({'sampler': len(s) - 1, 'target': {'node': n, 'path': p}})
        self.j.setdefault('animations', []).append({'name': name, 'samplers': s, 'channels': c})

    def save(self, path):
        while len(self.b) % 4: self.b.append(0)
        self.j['buffers'][0]['byteLength'] = len(self.b)
        j = {k: v for k, v in self.j.items() if v != []}; t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(self.b))); f.write(struct.pack('<I4s', len(t), b'JSON') + t); f.write(struct.pack('<I4s', len(self.b), b'BIN\0') + bytes(self.b))
        return path


class Read:
    """read-only view of a GLB"""
    def __init__(self, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; self.j = json.loads(b[20:20 + n]); self.b = b[28 + n:]

    def acc(self, i):
        a = self.j['accessors'][i]; v = self.j['bufferViews'][a['bufferView']]; dt = {5126: 'f4', 5125: 'u4', 5123: 'u2', 5121: 'u1', 5120: 'i1', 5122: 'i2'}[a['componentType']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); sz = np.dtype(dt).itemsize * n; st = v.get('byteStride') or sz
        if st == sz: x = np.frombuffer(self.b, dt, a['count'] * n, o)
        else: x = np.concatenate([np.frombuffer(self.b, dt, n, o + k * st) for k in range(a['count'])])
        return x.reshape(a['count'], n) if n > 1 else x
