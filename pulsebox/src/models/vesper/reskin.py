"""after changing rig.py only: redo the skinning on the last sculpt.  python reskin.py vesper.npz"""
import sys, numpy as np, re
f = sys.argv[1]; Z = dict(np.load(f, allow_pickle=True)); src = open('vesper.py').read(); ns = {}
from sculpt import *
i = src.index('TORSO = ['); j = src.index('def folds('); k = src.index('SL, EL, WL ='); exec(src[src.index('def mirror('):src.index('def folds(')], globals())
from rig import weights
for n in {q.split('__')[0] for q in Z if '__' in q}: w, a = weights(Z[n+'__v'], list(Z[n+'__g']), n, torso); Z[n+'__j'], Z[n+'__i'] = w, a
np.savez_compressed(f, **Z); print('reskinned')
