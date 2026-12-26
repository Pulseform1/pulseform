# Poly Haven (CC0) texture maps with a disk cache in $ABYSS_RAW/built/ph
import json, os, sys, time, requests
from pathlib import Path
import numpy as np
from PIL import Image
RAW = Path(os.environ.get('ABYSS_RAW', '/tmp/claude-0/s/533474443866/scratchpad/ab/raw')) / 'built'
PH = RAW / 'ph'; PH.mkdir(parents=True, exist_ok=True)
KEYS = {'color': 'Diffuse', 'normal': 'nor_gl', 'arm': 'arm', 'height': 'Displacement', 'rough': 'Rough', 'ao': 'AO'}

def _get(url, file, tries=4):
    if file.exists() and file.stat().st_size > 0: return file
    for i in range(tries):
        try:
            r = requests.get(url, headers={'user-agent': 'asset-pipeline'}, timeout=60); r.raise_for_status()
            tmp = file.with_suffix(file.suffix + '.part'); tmp.write_bytes(r.content); tmp.rename(file); return file
        except Exception:
            if i == tries - 1: raise
            time.sleep(1.5 * (i + 1))

def path(tid, kind='color', res='1k'):
    meta = json.loads(_get(f'https://api.polyhaven.com/files/{tid}', PH / f'{tid}.json').read_text())
    key = KEYS[kind]
    if key not in meta: key = {k.lower(): k for k in meta}.get(key.lower())
    f = meta[key][res]; ext = 'jpg' if 'jpg' in f and kind != 'height' else ('png' if 'png' in f else 'jpg')
    return _get(f[ext]['url'], PH / f'{tid}_{kind}_{res}.{ext}')

def load(tid, kind='color', res='1k'):
    """float image 0..1, (h, w, 3) or (h, w) for height"""
    im = Image.open(path(tid, kind, res))
    if kind in ('height', 'rough', 'ao'):
        a = np.asarray(im).astype(np.float32); a = a[..., 0] if a.ndim == 3 else a
        return a / (65535. if a.max() > 255 else 255.)
    return np.asarray(im.convert('RGB')).astype(np.float32) / 255.

if __name__ == '__main__':
    for t in sys.argv[2:]:
        try: print(path(t, 'color', sys.argv[1]))
        except Exception as e: print('ERR', t, repr(e)[:200])
