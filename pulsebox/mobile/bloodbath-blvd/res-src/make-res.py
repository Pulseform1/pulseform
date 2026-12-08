"""Writes the rendered art (out/*.png, from render.cjs) into the Android and iOS projects."""
from PIL import Image
import os
R = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(R, '..', 'android/app/src/main/res'); I = os.path.join(R, '..', 'ios/App/App/Assets.xcassets')
BG = (20, 22, 28, 255)
icon = Image.open(f'{R}/out/icon.png').convert('RGBA'); fg = Image.open(f'{R}/out/fg.png').convert('RGBA'); splash = Image.open(f'{R}/out/splash.png').convert('RGB')
def rounded(im, n):
    im = im.resize((n, n), Image.LANCZOS); m = Image.new('L', (n, n), 0)
    from PIL import ImageDraw; ImageDraw.Draw(m).ellipse((0, 0, n - 1, n - 1), fill=255); im.putalpha(m); return im
for d, n in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    icon.resize((n, n), Image.LANCZOS).save(f'{A}/mipmap-{d}/ic_launcher.png')
    rounded(icon, n).save(f'{A}/mipmap-{d}/ic_launcher_round.png')
    f = round(n * 108 / 48); fg.resize((f, f), Image.LANCZOS).save(f'{A}/mipmap-{d}/ic_launcher_foreground.png')
def small(im):  # flat art: a 64-colour palette keeps the look at a third of the size
    return im.convert('RGB').quantize(64, method=Image.MEDIANCUT, dither=Image.NONE)
def cover(im, w, h):
    s = max(w / im.width, h / im.height); r = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (r.width - w) // 2, (r.height - h) // 2; return r.crop((x, y, x + w, y + h))
for f in os.listdir(A):
    p = f'{A}/{f}/splash.png'
    if f.startswith('drawable') and os.path.exists(p):  # landscape folders are removed: the app is portrait-only
        w, h = Image.open(p).size
        small(cover(splash, w, h)).save(p, optimize=True)
icon.convert('RGB').save(f'{I}/AppIcon.appiconset/AppIcon-512@2x.png')
sq = cover(splash, 2732, 2732)
sq = small(sq)
for n in ('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'): sq.save(f'{I}/Splash.imageset/{n}')
# colour behind the adaptive icon foreground
v = f'{A}/values/ic_launcher_background.xml'
open(v, 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#14161C</color>\n</resources>\n')
print('ok')
