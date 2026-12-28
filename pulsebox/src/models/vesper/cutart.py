"""The shapes for the cut-in: takes the clear pictures cutshot.cjs made and turns them into flat print. everybody is only an outline. ours are kept as a mask (cutin.js gives them their colour), and each runner is one long strip: twelve steps of a sprint, two of pulling up, one of standing ready. the other side is black with its eyes burning.
   python cutart.py indir outdir"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as N
I, O = sys.argv[1:3]; os.makedirs(O, exist_ok=True); H = lambda s: np.array([int(s[i:i+2], 16) for i in (1, 3, 5)])/255; names = sorted({f[:-6] for f in os.listdir(I) if f.endswith('-k.png')}); total = 0
def load(n):
    k, w = [np.asarray(Image.open(f'{I}/{n}-{c}.png').convert('RGB')).astype(float)/255 for c in 'kw']; a = np.clip(1-(w-k).mean(-1), 0, 1); h, w_ = a.shape; dn = lambda x: np.asarray(Image.fromarray(x.astype(np.float32)).resize((w_//2, h//2), Image.LANCZOS)); return np.stack([dn(k[..., c]) for c in range(3)], -1), np.clip(dn(a), 0, 1)
# a clean edge: the little gaps and hairs of the model are closed up, as a brush would
def tidy(a, r=2.2): b = N.gaussian_filter(np.pad(a, 12), r); return np.clip((b-.42)/.16, 0, 1)
def save(n, rgb, al, **q): global total; im = Image.fromarray((np.dstack([rgb, al])*255+.5).clip(0, 255).astype(np.uint8), 'RGBA'); im.save(f'{O}/{n}.webp', method=6, **q); total += os.path.getsize(f'{O}/{n}.webp'); return im.size
for n in names:
    if n.startswith('run_'): continue
    k, a = load(n)
    if not n.startswith('e_'): m = tidy(a, 1.6); y, x = np.where(m > .02); m = m[y.min():y.max()+1, x.min():x.max()+1]; print(n, save(n, np.ones((*m.shape, 3)), m, quality=60, alpha_quality=90)); continue
    P = 20; a = np.pad(a, P); k = np.pad(k, ((P, P), (P, P), (0, 0))); D = N.distance_transform_edt(a < .5); ln = lambda t: np.clip(t-D+.5, 0, 1); body = np.maximum(ln(3), a); edge = ln(8); e = np.clip(k.max(-1)*1.15, 0, 1); hue = np.clip(k/np.maximum(k.max(-1), .02)[..., None], 0, 1); glow = np.clip(N.gaussian_filter(e, 7)*1.1, 0, .55); base = H('#0d0320')*(1-glow[..., None])+hue_blur(hue, e)*glow[..., None] if False else np.ones((*a.shape, 3))*H('#0d0320')
    gl = np.stack([N.gaussian_filter(k[..., c], 7) for c in range(3)], -1); rgb = np.clip(base+gl*.75, 0, 1); rgb = rgb*(1-e[..., None])+hue*e[..., None]; rgb = rgb*body[..., None]+H('#ff2f78')*(1-body[..., None]); y, x = np.where(edge > .02); s = np.s_[y.min():y.max()+1, x.min():x.max()+1]; print(n, save(n, rgb[s], edge[s], quality=82, alpha_quality=88))
for who in [w for w in ('vesper', 'harrow', 'gus', 'poppy') if any(n.startswith(f'run_{w}_') for n in names)]:
    F = [tidy(load(n)[1]) for n in names if n.startswith(f'run_{who}_')]; U = np.maximum.reduce(F); y, x = np.where(U > .02); x0, x1, y0, y1 = x.min(), x.max()+1, y.min(), y.max()+1; foot = max(np.where(f.max(1) > .5)[0].max() for f in F[-1:]); S = np.concatenate([f[y0:y1, x0:x1] for f in F], 1); print(who, len(F), 'frames of', x1-x0, y1-y0, 'middle', round((U.shape[1]/2-x0)/(x1-x0), 4), 'floor', round((foot-y0)/(y1-y0), 4), save('run_'+who, np.ones((*S.shape, 3)), S, quality=50, alpha_quality=88))
print(total//1024, 'KB')
