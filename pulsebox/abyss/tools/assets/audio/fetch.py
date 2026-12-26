# Download every recording listed in sources.json (public domain or CC0 only) into $ABYSS_RAW/audio/src. Safe to run again.
import glob, json, os, struct, subprocess, time, urllib.request, venv, zipfile, zlib
from dsp import SRC, RAW, HERE

UA = {'User-Agent': 'Mozilla/5.0 (compatible; asset-pipeline)'}
REG = json.load(open(os.path.join(HERE, 'sources.json')))
LIBRARIES = {      # what is needed out of the big sample libraries (entries with "git" in sources.json)
    'vsco2': ['LICENSE', 'Keys/Upright Nr1/*_pp_*.wav', 'Strings/Harp/*.wav', 'Strings/Cello Section/susvib/*_v1_*.wav', 'Strings/Viola Section/susvib/*_v1_*.wav', 'Strings/Violin Section/susVib/*_v1.wav', 'Strings/Solo Contrabass/SusNV/*_v3_*.wav', 'Brass/F Horn/sus/*_v[12]_*.wav',
              'Woodwinds/Flute/susNV/*_v1_*.wav', 'Percussion/Glock/*.wav', 'VSCO 1 Percussion/varMetal/Gong/gong_scrape_*.wav', 'VSCO 1 Percussion/varMetal/Cymbals/susp/susp_FX_scrape_2.wav', 'Miscellania Raw/Misc 1/bubbles*.wav', 'Miscellania Raw/Misc 1/metal_hit*.wav'],
    'vcsl': ['LICENSE', 'Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Soft/*.wav', 'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/*.wav', 'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/*_v1_*.wav']}

def get(e):
    p = os.path.join(SRC, e['file'])
    if os.path.exists(p) and os.path.getsize(p): return p
    for i in range(5):
        try:
            if 'zip_range' in e:                          # one member of a big archive: fetch only its bytes
                a, l = e['zip_range']
                with urllib.request.urlopen(urllib.request.Request(e['url'], headers=dict(UA, Range=f'bytes={a}-{a + l - 1}')), timeout=120) as r: b = r.read()
                n, x = struct.unpack('<HH', b[26:30]); open(p, 'wb').write(zlib.decompress(b[30 + n + x:], -15)); return p
            h = dict(UA, **({'Range': f"bytes=0-{e['bytes'] - 1}"} if 'bytes' in e else {}))   # long recordings: only the first part is needed
            with urllib.request.urlopen(urllib.request.Request(e['url'], headers=h), timeout=120) as r, open(p + '.part', 'wb') as f:
                n = 0
                while (b := r.read(1 << 20)) and n < e.get('bytes', 1 << 40): f.write(b[:e.get('bytes', 1 << 40) - n]); n += len(b)
            os.replace(p + '.part', p); return p
        except Exception as x: err = x; time.sleep(4 * (i + 1))
    raise RuntimeError(f"{e['url']}: {err}")

def unpack(k, p):
    d = os.path.join(SRC, k)
    if os.path.isdir(d): return
    if p.endswith('.zip'): zipfile.ZipFile(p).extractall(d + '.tmp')
    else:                               # 7z needs py7zr, kept in a private environment
        env = os.path.join(RAW, 'venv'); py = os.path.join(env, 'bin/python')
        if not os.path.exists(py): venv.create(env, with_pip=True)
        if subprocess.run([py, '-c', 'import py7zr'], capture_output=True).returncode: subprocess.run([py, '-m', 'pip', 'install', '-q', 'py7zr'], check=True)
        subprocess.run([py, '-I', '-c', 'import sys, py7zr; py7zr.SevenZipFile(sys.argv[1]).extractall(sys.argv[2])', p, d + '.tmp'], check=True)
    os.replace(d + '.tmp', d)

def library(k, e):
    d = os.path.join(SRC, k)
    if not os.path.isdir(os.path.join(d, '.git')):
        subprocess.run(['git', 'clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', e['git'], d], check=True); subprocess.run(['git', '-C', d, 'config', 'gc.auto', '0'], check=True)
    miss = [x for x in LIBRARIES[k] if not glob.glob(os.path.join(d, x))]
    if miss: subprocess.run(['git', '-C', d, 'checkout', '-q', 'HEAD', '--', *miss], check=True)

def main():
    for k, e in REG.items():
        if 'git' in e: library(k, e); continue
        p = get(e)
        if p.endswith(('.zip', '.7z')): unpack(k, p)
    print(f'{len(REG)} sources ready in {SRC}')
if __name__ == '__main__': main()
