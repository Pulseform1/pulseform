"""Builds fish GLBs into $ABYSS_RAW/fish/out.   python build.py [id ...]"""
import sys, time, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from core import RAW
from fish import Fish
from species import SPECIES

for i in sys.argv[1:] or SPECIES:
    t = time.time()
    f = Fish(SPECIES[i]).build()
    tris = f.write(f'{RAW}/out/fish_{i}.glb')
    if os.environ.get('DUMP'):
        for k, im in f.at.textures().items():
            im.save(f'{RAW}/work/{i}_{k}.png')
    print(i, tris, f'{time.time() - t:.1f}s', flush=True)
