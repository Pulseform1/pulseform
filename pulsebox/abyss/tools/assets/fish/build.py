"""Builds the plain GLBs of the fish package into $ABYSS_RAW/fish/out.   python build.py [id ...]   (called by build.mjs)
DUMP=1 also writes the textures as pictures into $ABYSS_RAW/fish/work."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from core import RAW
from fish import Fish
from species import SPECIES
from animals import ANIMALS

for i in sys.argv[1:] or list(SPECIES) + list(ANIMALS):
    t = time.time()
    if i in ANIMALS:
        tris = ANIMALS[i](f'{RAW}/out/{i}.glb')
    else:
        f = Fish(SPECIES[i]).build()
        tris = f.write(f'{RAW}/out/fish_{i}.glb')
        if os.environ.get('DUMP'):
            os.makedirs(f'{RAW}/work', exist_ok=True)
            for k, im in f.at.textures().items():
                im.save(f'{RAW}/work/{i}_{k}.png')
    print(i, json.dumps(tris), f'{time.time() - t:.1f}s', flush=True)
