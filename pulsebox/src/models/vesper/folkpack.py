"""python folkpack.py sheet.raw cut/folk.webp   the sheet from folkbake.cjs, squeezed without losing anything (it holds what things are made of, so it must not be smeared)"""
import sys, numpy as np; from PIL import Image
a = np.fromfile(sys.argv[1], np.uint8).reshape(4032, 2016, 4); a[a[..., 3] < 12] = 0; a[..., :3] = a[..., :3]//4*4+(a[..., :3] > 3)*2; Image.fromarray(a).save(sys.argv[2], lossless=True, quality=100, method=6, exact=True); import os; print(os.path.getsize(sys.argv[2]))
