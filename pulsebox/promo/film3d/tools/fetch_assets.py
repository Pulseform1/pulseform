"""Download the photoreal assets a film uses into public/assets/ (git-ignored; the manifest is what's committed).

    python3 tools/fetch_assets.py <film>        reads tools/assets/<film>.json

Manifest entries (all free to use):
  "models":   Poly Haven models, CC0  -> public/assets/ph/<id>/<id>.gltf (+ bin, textures)   e.g. ["street_lamp_01", "2k"]
  "textures": Poly Haven textures, CC0 -> public/assets/tex/<id>/<map>.jpg (diff, nor_gl, rough, ao, arm, disp)
  "hdris":    Poly Haven HDRIs, CC0    -> public/assets/hdri/<id>_<res>.hdr
  "three":    models from the three.js examples (Mixamo characters and animations, see their licence notes there)
              -> public/assets/three/<name>
Files that are already there are skipped.
"""
import json, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "assets"
film = sys.argv[1]
man = json.loads((ROOT / "tools" / "assets" / f"{film}.json").read_text())
UA = {"User-Agent": "pulsebox-film-tools"}

def get(url, dest):
    dest = Path(dest)
    if dest.exists() and dest.stat().st_size > 0: return
    dest.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(5):   # big files over a flaky connection: try again
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as r: data = r.read()
            break
        except Exception as e:
            if attempt == 4: raise
            print(f"  retry {url} ({e})", flush=True); time.sleep(2 * (attempt + 1))
    tmp = dest.with_suffix(dest.suffix + ".part"); tmp.write_bytes(data); tmp.rename(dest)
    print(f"  {dest.relative_to(ROOT)}  {len(data) // 1024} KB", flush=True)

def api(path):
    with urllib.request.urlopen(urllib.request.Request("https://api.polyhaven.com/" + path, headers=UA), timeout=60) as r: return json.loads(r.read())

for mid, res in man.get("models", []):
    f = api(f"files/{mid}")["gltf"][res]["gltf"]; d = OUT / "ph" / mid
    get(f["url"], d / f"{mid}.gltf")
    for rel, inc in f["include"].items(): get(inc["url"], d / rel)

for tid, res in man.get("textures", []):
    f = api(f"files/{tid}"); d = OUT / "tex" / tid
    for key, name in [("Diffuse", "diff"), ("nor_gl", "nor_gl"), ("Rough", "rough"), ("AO", "ao"), ("arm", "arm"), ("Displacement", "disp")]:
        if key in f and res in f[key]:
            fmt = f[key][res].get("jpg") or f[key][res].get("png")
            if fmt: get(fmt["url"], d / f"{name}.{'jpg' if 'jpg' in f[key][res] else 'png'}")

for hid, res in man.get("hdris", []):
    f = api(f"files/{hid}")["hdri"][res]["hdr"]; get(f["url"], OUT / "hdri" / f"{hid}_{res}.hdr")

for name in man.get("three", []):
    get(f"https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/models/{name}", OUT / "three" / Path(name).name)
print("done", flush=True)
