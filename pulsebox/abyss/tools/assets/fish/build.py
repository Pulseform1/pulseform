"""Builds the plain GLBs of the fish package into $ABYSS_RAW/fish/out.   python build.py [id ...]   (called by build.mjs)
DUMP=1 also writes the textures as pictures into $ABYSS_RAW/fish/work."""
import importlib, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from core import RAW

# where each animal is made; the 20 fish are parameter sets in species.py
MODULES = dict(animals=('gull', 'crab', 'turtle', 'eagle_ray', 'jelly'), sharks=('reef_shark', 'manta', 'hammerhead'), whales=('leviathan', 'dolphin', 'humpback'), molluscs=('octopus', 'cuttlefish', 'giant_squid', 'nautilus'), eels=('moray', 'gulper_eel', 'garden_eel', 'garden_eels'), oddfish=('seahorse', 'lionfish', 'sardine', 'anemonefish', 'anglerfish'), inverts=('anemone', 'lobster', 'isopod', 'tubeworms'))
ANIMALS = {i: m for m, ids in MODULES.items() for i in ids}


def make(i):
    if i in ANIMALS:
        return getattr(importlib.import_module(ANIMALS[i]), i)(f'{RAW}/out/{i}.glb')
    from fish import Fish
    from species import SPECIES
    f = Fish(SPECIES[i]).build()
    tris = f.write(f'{RAW}/out/fish_{i}.glb')
    if os.environ.get('DUMP'):
        os.makedirs(f'{RAW}/work', exist_ok=True)
        for k, im in f.at.textures().items():
            im.save(f'{RAW}/work/{i}_{k}.png')
    return tris


if __name__ == '__main__':
    ids = sys.argv[1:]
    if not ids:
        from species import SPECIES
        ids = list(SPECIES) + list(ANIMALS)
    for i in ids:
        t = time.time()
        tris = make(i)
        print(i, json.dumps(tris), f'{time.time() - t:.1f}s', flush=True)
