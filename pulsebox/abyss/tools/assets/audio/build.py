# Rebuild the whole sound package: python build.py            (downloads what is missing, renders everything, writes the licence file, checks the result)
#                                  python build.py loops foley  (only these parts, then licence file and check)
# Needs ffmpeg, git and Python with numpy and scipy (pillow for the pictures of qa.py --sheets). A full run takes about ten minutes; downloads and masters go to $ABYSS_RAW/audio (default .raw/audio).
import json, os, subprocess, sys
from dsp import HERE, META, NOTES, OUT, REG

PARTS = ['loops', 'foley', 'boat', 'dive', 'creatures', 'stingers', 'music', 'dread']
OWN = dict(source='tools/assets/audio (original)', author='ABYSS project', licence='Original work')
ALL = dict(id='audio', author='ABYSS sound package', licence='original work, CC0 and public domain', source='{} sounds and pieces of music from tools/assets/audio; the recordings in them are listed under Field recordings, and file by file in assets/meta/audio.json')

def licence_file():
    rows = []
    for f in sorted(os.listdir(NOTES)):
        r = json.load(open(os.path.join(NOTES, f))); mp3 = os.path.join(OUT, r['id'] + '.mp3')
        if not os.path.exists(mp3): continue
        own = 'synth' in r['sources'] or r['group'] in ('music', 'stinger', 'ui'); parts = []
        for k in r['sources']:
            if k == 'synth': continue
            e = dict(title=REG[k]['title'], source=REG[k]['page'], author=REG[k]['author'], licence=REG[k]['licence'])
            if e not in parts: parts.append(e)
        what = 'music' if r['group'] == 'music' else 'recording' if not own else 'synthesis' if not parts else 'recording and synthesis'; full = parts + ([dict(title='composed and rendered for this game' if r['group'] in ('music', 'stinger') else 'synthesised for this game', **OWN)] if own else [])
        join = lambda k: '; '.join(dict.fromkeys(p[k] for p in full))
        rows.append(dict(id=r['id'], file=f"audio/{r['id']}.mp3", group=r['group'], seconds=r['seconds'], loop=r['loop'], channels=r['channels'], kbps=r['kbps'], bytes=os.path.getsize(mp3), made=what, source=join('source'), author=join('author'), licence=join('licence'), parts=full, **({'note': r['note']} if r['note'] else {})))
    os.makedirs(os.path.dirname(META), exist_ok=True); head = json.dumps(dict(ALL, source=ALL['source'].format(len(rows))), ensure_ascii=False)[:-1]; open(META, 'w').write(head + ', "files": [\n' + ',\n'.join(' ' + json.dumps(r, ensure_ascii=False) for r in rows) + '\n]}\n'); print(f'{len(rows)} records in {META}')

if __name__ == '__main__':
    want = [a for a in sys.argv[1:] if a in PARTS] or PARTS; run = lambda *a: subprocess.run([sys.executable, *a], cwd=HERE, check=True)
    run('fetch.py')
    for p in want: print('--', p, flush=True); run(p + '.py')
    licence_file(); run('qa.py')
