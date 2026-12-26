# Painted atlases of the research boat: `things` (chart, papers, photographs, books, instrument faces, labels, plain colours) and `glow` (lit dials, sonar, lamps).
# Drawn with Pillow at twice the size; the lettering is Pillow's own typeface (Aileron, CC0). All pictures are original.
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import gaussian_filter
from kit import Patch, lerp, png, sstep
from tex import fbm
Q = 2
rng = np.random.default_rng(77)
def font(px): return ImageFont.load_default(px * Q)
def sheet(w, h, bg): im = Image.new('RGB', (w * Q, h * Q), tuple(int(v * 255) for v in bg)); return im, ImageDraw.Draw(im)
def P(*a): return [v * Q for v in a]
def rgb(*c): return tuple(int(max(0, min(1, v)) * 255) for v in c)
def text(d, x, y, t, px, col, anchor='mm', bold=0): d.text((x * Q, y * Q), t, font=font(px), fill=rgb(*col), anchor=anchor, stroke_width=bold, stroke_fill=rgb(*col))
def arr(im): return np.asarray(im.convert('RGB').resize((im.width // Q, im.height // Q), Image.LANCZOS)) / 255.
def age(a, k=.5, grain=.02):
    """paper that has seen some years: grain, yellowed and dirty edges"""
    h, w = a.shape[:2]; n = fbm(h, w, 1.2, 1.2, rng, 2)[..., None] * grain; y, x = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(x, w - 1 - x) / 14., np.minimum(y, h - 1 - y) / 14.); e = np.exp(-e * (1.2 + .5 * fbm(h, w, 12, 12, rng))); return np.clip(a * (1 + n) * lerp(np.ones(3), np.array([.80, .70, .52]), (e * k + .10 * k * sstep(0, 1, fbm(h, w, 30, 30, rng)))[..., None]), 0, 1)
def scribble(d, x0, y0, x1, y1, step, col, w=1, dens=.85):
    """handwriting seen from too far to read"""
    y = y0
    while y < y1:
        x = x0 + rng.uniform(0, 3); end = x1 - (rng.uniform(0, .35) * (x1 - x0) if rng.random() < .4 else 0)
        while x < end:
            n = rng.integers(2, 8); pts = []
            for i in range(n * 3): pts.append(((x + i * .72) * Q, (y + rng.uniform(-.30, .30) * step * (1.5 if rng.random() < .16 else .8)) * Q))
            d.line(pts, fill=rgb(*col), width=w, joint='curve'); x += n * 2.2 + 2.4
        y += step
def fish(d, x, y, s, col, tail=1, eye=(0, 0, 0), deep=.42):
    t = np.linspace(0, 1, 18); up = [((x + s * (.5 - q)) * Q, (y - s * deep * .5 * math.sin(math.pi * q ** .8) ** .9) * Q) for q in t]; dn = [((x + s * (.5 - q)) * Q, (y + s * deep * .5 * math.sin(math.pi * q ** .8) ** .9) * Q) for q in t[::-1]]; d.polygon(up + dn, fill=rgb(*col)); d.polygon([((x - s * .42) * Q, y * Q), ((x - s * .72) * Q, (y - s * .24) * Q), ((x - s * .62) * Q, y * Q), ((x - s * .72) * Q, (y + s * .24) * Q)], fill=rgb(*col)); d.polygon([((x + s * .12) * Q, (y - s * deep * .42) * Q), ((x - s * .18) * Q, (y - s * deep * .82) * Q), ((x - s * .25) * Q, (y - s * deep * .34) * Q)], fill=rgb(*col)); r = max(.6, s * .035); d.ellipse(P(x + s * .33 - r, y - s * .05 - r, x + s * .33 + r, y - s * .05 + r), fill=rgb(*eye))
def chart():
    w, h = 480, 300; H = fbm(h, w, 60, 50, np.random.default_rng(5), 4) + np.linspace(-1.1, 1.3, w)[None] * .8 + np.linspace(.5, -.4, h)[:, None] * .6; col = np.array([.90, .86, .73]) * np.ones((h, w, 3)); lv = np.linspace(-1.2, 1.8, 11)
    for i, (t, c) in enumerate(((-.55, (.80, .86, .82)), (-.05, (.70, .81, .82)), (.45, (.58, .74, .79)), (.95, (.46, .65, .74)))): col = lerp(col, np.array(c), sstep(t - .012, t + .012, H)[..., None])
    gy, gx = np.gradient(H); g = np.hypot(gx, gy) + 1e-6
    for t in lv: col = lerp(col, np.array([.28, .42, .52]), (np.exp(-(np.abs(H - t) / g / .75) ** 2) * .75)[..., None])
    im = Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).resize((w * Q, h * Q), Image.LANCZOS); d = ImageDraw.Draw(im); ink = (.18, .22, .28); mag = (.62, .16, .38); red = (.75, .13, .08)
    for x in range(40, w, 80): d.line(P(x, 0, x, h), fill=rgb(.45, .52, .55), width=1)
    for y in range(30, h, 80): d.line(P(0, y, w, y), fill=rgb(.45, .52, .55), width=1)
    r = np.random.default_rng(6)
    for _ in range(130):
        x, y = r.uniform(14, w - 14), r.uniform(14, h - 14); text(d, x, y, str(int(max(3, 38 + 75 * (H[int(y), int(x)] + .6)))), 7, ink)
    cx, cy = 396, 70; d.ellipse(P(cx - 38, cy - 38, cx + 38, cy + 38), outline=rgb(*mag), width=2); d.ellipse(P(cx - 30, cy - 30, cx + 30, cy + 30), outline=rgb(*mag), width=1)
    for k in range(36): a = k * math.pi / 18; l = 30 if k % 3 else 25; d.line(P(cx + l * math.cos(a), cy + l * math.sin(a), cx + 38 * math.cos(a), cy + 38 * math.sin(a)), fill=rgb(*mag), width=1)
    for a in range(4): b = a * math.pi / 2; d.polygon(P(cx + 28 * math.cos(b), cy + 28 * math.sin(b), cx + 5 * math.cos(b + .8), cy + 5 * math.sin(b + .8), cx + 5 * math.cos(b - .8), cy + 5 * math.sin(b - .8)), fill=rgb(*mag))
    pts = [(62, 236), (120, 214), (168, 226), (214, 176), (268, 168), (318, 128), (352, 140)]; d.line([(x * Q, y * Q) for x, y in pts], fill=rgb(*red), width=3)
    for i, (x, y) in enumerate(pts): d.line(P(x - 4, y - 4, x + 4, y + 4), fill=rgb(*red), width=3); d.line(P(x - 4, y + 4, x + 4, y - 4), fill=rgb(*red), width=3)
    d.ellipse(P(334, 122, 372, 158), outline=rgb(*red), width=4); scribble(d, 300, 176, 372, 200, 9, red, 2); d.rectangle(P(14, 14, 150, 62), fill=rgb(.90, .86, .73), outline=rgb(*ink), width=2); text(d, 82, 27, 'THE LONG DROP', 13, ink, bold=1); text(d, 82, 42, 'SOUNDINGS IN METRES', 8, ink); text(d, 82, 53, 'SHEET 4', 7, ink); d.rectangle(P(5, 5, w - 5, h - 5), outline=rgb(*ink), width=2)
    a = arr(im); Y, X = np.mgrid[0:h, 0:w]
    for u in (160, 320): a *= (1 - .10 * np.exp(-((X - u) / 1.2) ** 2) + .05 * np.exp(-((X - u - 3) / 1.6) ** 2))[..., None]
    a *= (1 - .10 * np.exp(-((Y - 150) / 1.2) ** 2))[..., None]; q = np.hypot(X - 238, Y - 252); a = lerp(a, a * np.array([.72, .56, .38]), (np.exp(-((q - 21) / 1.6) ** 2) * .7)[..., None]); return age(a, .7)
def crackle(w, h, c, n=.04): return np.clip(np.asarray(c) * (1 + n * fbm(h, w, 1.1, 1.1, rng, 1) + .04 * fbm(h, w, 40, 40, rng))[..., None], 0, 1)
def panel(w, h, c, n=.05): a = crackle(w, h, c, n); im = Image.fromarray((a * 255).astype(np.uint8)).resize((w * Q, h * Q), Image.LANCZOS); return im, ImageDraw.Draw(im)
def screw(d, x, y, r=2.2): d.ellipse(P(x - r, y - r, x + r, y + r), fill=rgb(.55, .53, .48), outline=rgb(.05, .05, .05)); d.line(P(x - r * .7, y - r * .4, x + r * .7, y + r * .4), fill=rgb(.12, .12, .12), width=1)
def toggle(d, x, y, on=True):
    d.ellipse(P(x - 4, y - 4, x + 4, y + 4), fill=rgb(.62, .60, .55), outline=rgb(.04, .04, .04)); s = -1 if on else 1; d.line(P(x, y, x, y + s * 6), fill=rgb(.88, .86, .80), width=5); d.ellipse(P(x - 2.4, y + s * 7 - 2.4, x + 2.4, y + s * 7 + 2.4), fill=rgb(.95, .93, .88))
def knob(d, x, y, r, a=.6): d.ellipse(P(x - r - 1, y - r, x + r + 1, y + r + 2), fill=rgb(.015, .015, .016)); d.ellipse(P(x - r, y - r, x + r, y + r), fill=rgb(.10, .10, .105), outline=rgb(.24, .24, .24)); d.ellipse(P(x - r * .6, y - r * .6, x + r * .6, y + r * .6), fill=rgb(.17, .17, .175)); d.line(P(x + r * .2 * math.cos(a), y + r * .2 * math.sin(a), x + r * .95 * math.cos(a), y + r * .95 * math.sin(a)), fill=rgb(.95, .92, .85), width=2)
def dial(d, x, y, r, face=(.05, .055, .055), ink=(.85, .82, .72), a0=2.4, a1=7.0, needle=None, n=10, ring=(.60, .46, .24), red=None):
    d.ellipse(P(x - r - 3, y - r - 3, x + r + 3, y + r + 3), fill=rgb(*ring), outline=rgb(.05, .04, .03)); d.ellipse(P(x - r, y - r, x + r, y + r), fill=rgb(*face))
    for i in range(n * 2 + 1): a = lerp(a0, a1, i / (n * 2)); l = .70 if i % 2 == 0 else .80; d.line(P(x + r * l * math.cos(a), y + r * l * math.sin(a), x + r * .92 * math.cos(a), y + r * .92 * math.sin(a)), fill=rgb(*(red if red and i > 1.6 * n else ink)), width=2 if i % 2 == 0 else 1)
    if needle is not None: a = lerp(a0, a1, needle); d.line(P(x - r * .2 * math.cos(a), y - r * .2 * math.sin(a), x + r * .78 * math.cos(a), y + r * .78 * math.sin(a)), fill=rgb(*((.92, .30, .12) if sum(ink) > 1.5 else (.12, .10, .10))), width=3); d.ellipse(P(x - r * .09, y - r * .09, x + r * .09, y + r * .09), fill=rgb(.3, .3, .3))
# places of the lit faces on the two helm consoles and the radio, as fractions of the panel (x from the inboard side, y from the far edge) and radius as a fraction of the width
CONSOLE = (264, 168); DIALS = dict(l=[(.155, .30, .095), (.385, .30, .095), (.72, .36, .17)], r=[(1 - .155, .30, .095), (1 - .385, .30, .095), (1 - .72, .36, .17)]); LEDS = [(.08 + .062 * i, .60) for i in range(8)]
def console(side):
    w, h = CONSOLE; m = (lambda x: x) if side == 'l' else (lambda x: 1 - x); im, d = panel(w, h, (.095, .105, .105)); d.rectangle(P(3, 3, w - 3, h - 3), outline=rgb(.30, .30, .28), width=2)
    for x in (8, w - 8):
        for y in (8, h - 8): screw(d, x, y)
    for x, y, r in DIALS[side]: dial(d, x * w, y * h, r * w)
    for x, y in LEDS: x = m(x); d.ellipse(P(x * w - 3.4, y * h - 3.4, x * w + 3.4, y * h + 3.4), fill=rgb(.04, .04, .04), outline=rgb(.45, .42, .36))
    n = ['PUMP', 'TRIM', 'FANS', 'LAMP', 'HEAT', 'LOCK', 'ARM', 'BILGE'] if side == 'l' else ['SONAR', 'GAIN', 'TOWER', 'BOW', 'FLOOD', 'MAST', 'TAPE', 'HYD']
    for i in range(8): x = w * m(.08 + .062 * i); toggle(d, x, h * .80, rng.random() < .6); text(d, x, h * .935, n[i], 5.4, (.80, .77, .68))
    for i in range(3): knob(d, w * m(.62 + .13 * i), h * .84, 9, rng.uniform(-2.6, .4))
    d.line(P(w * min(m(.05), m(.55)), h * .69, w * max(m(.05), m(.55)), h * .69), fill=rgb(.62, .59, .5), width=1); a = arr(im); return a
def overhead():
    w, h = 264, 118; im, d = panel(w, h, (.10, .11, .11)); d.rectangle(P(3, 3, w - 3, h - 3), outline=rgb(.30, .30, .28), width=2); t = ['MAIN', 'BATT 1', 'BATT 2', 'SCRUBBER', 'O2 FLOW', 'BALLAST', 'BLOW', 'VENT', 'POOL', 'CABIN']
    for j in range(2):
        for i in range(10):
            x, y = 22 + i * 24.4, 36 + j * 46
            if (i + j) % 5 == 4: d.rectangle(P(x - 6, y - 9, x + 6, y + 9), fill=rgb(.45, .09, .06), outline=rgb(.03, .03, .03)); toggle(d, x, y, True)
            else: toggle(d, x, y, rng.random() < .65)
            text(d, x, y + 18, t[(i + j * 3) % 10], 4.6, (.80, .77, .68))
    text(d, w / 2, 13, 'POWER AND AIR', 7, (.86, .82, .72)); [screw(d, x, y) for x in (8, w - 8) for y in (8, h - 8)]; return arr(im)
def radio():
    w, h = 236, 132; im, d = panel(w, h, (.155, .175, .15)); d.rectangle(P(3, 3, w - 3, h - 3), outline=rgb(.36, .37, .32), width=2); d.rectangle(P(14, 14, 142, 46), fill=rgb(.05, .05, .045), outline=rgb(.62, .5, .3), width=2)
    for j in range(9):
        for i in range(11): d.ellipse(P(156 + i * 6.4 - 1.7, 18 + j * 6.4 - 1.7, 156 + i * 6.4 + 1.7, 18 + j * 6.4 + 1.7), fill=rgb(.03, .03, .03))
    dial(d, 34, 78, 17, (.80, .77, .66), (.12, .11, .10), 3.6, 5.8, .62, 6); dial(d, 80, 78, 17, (.80, .77, .66), (.12, .11, .10), 3.6, 5.8, .30, 6); knob(d, 122, 80, 14, -.8)
    for i in range(5): knob(d, 24 + 24 * i, 114, 7, rng.uniform(-3, 0))
    for i in range(4): toggle(d, 166 + 17 * i, 112, i % 2 == 0)
    text(d, 188, 90, 'HYDROPHONE RECEIVER', 5.6, (.80, .78, .68)); text(d, 78, 101, 'TUNE   GAIN   BASS   NOTCH   LEVEL', 4.6, (.80, .78, .68)); [screw(d, x, y) for x in (8, w - 8) for y in (8, h - 8)]; return arr(im)
def tape():
    w = h = 152; im, d = panel(w, h, (.50, .49, .46), .03)
    for x, k in ((42, .74), (110, .46)):
        d.ellipse(P(x - 32, 46 - 32, x + 32, 46 + 32), fill=rgb(.16, .15, .15), outline=rgb(.7, .69, .66), width=3); r = 30 * k; d.ellipse(P(x - r, 46 - r, x + r, 46 + r), fill=rgb(.27, .17, .11))
        for i in range(3): a = i * 2.094 + k * 3; q = 20; d.ellipse(P(x + q * .5 * math.cos(a) - 4.4, 46 + q * .5 * math.sin(a) - 4.4, x + q * .5 * math.cos(a) + 4.4, 46 + q * .5 * math.sin(a) + 4.4), fill=rgb(.60, .59, .56))
        d.ellipse(P(x - 4, 42, x + 4, 50), fill=rgb(.80, .79, .75))
    d.line(P(20, 66, 58, 96, 94, 96, 132, 66), fill=rgb(.20, .12, .08), width=3); d.rectangle(P(56, 88, 96, 108), fill=rgb(.12, .12, .12), outline=rgb(.75, .74, .7), width=2)
    for i in range(6): d.rectangle(P(20 + i * 19, 122, 35 + i * 19, 138), fill=rgb(*((.70, .14, .10) if i == 1 else (.13, .13, .13))), outline=rgb(.85, .84, .80), width=1)
    dial(d, 24, 102, 11, (.84, .80, .66), (.15, .13, .1), 3.6, 5.8, .5, 4); dial(d, 128, 102, 11, (.84, .80, .66), (.15, .13, .1), 3.6, 5.8, .36, 4); return arr(im)
def cork():
    h, w = 116, 256; n, m, f = fbm(h, w, .7, .7, rng, 1), fbm(h, w, 1.5, 1.5, rng, 2), fbm(h, w, 60, 40, rng); c = np.array([.60, .43, .27]) * (1 + .11 * n + .07 * m + .035 * f)[..., None]; k = sstep(.75, 1.1, fbm(h, w, .8, .8, rng, 1)); return np.clip(lerp(c, np.array([.38, .25, .15]), (k * .55)[..., None]), 0, 1)
def page(kind, w=84, h=118):
    im, d = sheet(w, h, (.91, .885, .80)); ink, blue, red = (.15, .15, .17), (.14, .20, .42), (.70, .15, .10)
    if kind == 'typed': text(d, w / 2, 11, 'STATION FOUR', 7, ink, bold=1); [d.line(P(9, y, w - 9 - rng.uniform(0, 22) * (i % 4 == 3), y), fill=rgb(.35, .35, .36), width=2) for i, y in enumerate(np.arange(21, h - 10, 4.4)) if i % 7 != 6]; d.ellipse(P(50, 86, 74, 110), outline=rgb(.5, .15, .2), width=3)
    if kind == 'sketch': fish(d, 44, 40, 46, (.42, .42, .44), deep=.5); fish(d, 44, 40, 40, (.80, .78, .71), deep=.44); d.arc(P(28, 28, 44, 52), 280, 80, fill=rgb(*ink), width=2); [d.line(P(54 - 5 * i, 32 + i, 52 - 5 * i, 48 - i), fill=rgb(*ink), width=1) for i in range(6)]; scribble(d, 8, 70, 76, 110, 6.5, blue, 2); d.line(P(60, 44, 70, 62), fill=rgb(*red), width=2)
    if kind == 'graph':
        for x in range(10, 80, 7): d.line(P(x, 14, x, 66), fill=rgb(.66, .76, .74), width=1)
        for y in range(14, 70, 7): d.line(P(10, y, 78, y), fill=rgb(.66, .76, .74), width=1)
        d.line(P(10, 12, 10, 66, 80, 66), fill=rgb(*ink), width=2); t = np.linspace(0, 1, 60); d.line([((10 + 68 * q) * Q, (60 - 38 * math.exp(-((q - .62) / .09) ** 2) - 8 * q - 3 * math.sin(q * 40)) * Q) for q in t], fill=rgb(*red), width=3); scribble(d, 10, 76, 76, 110, 6.5, ink, 2)
    if kind == 'log':
        for i in range(13): d.line(P(7, 16 + 7.6 * i, w - 7, 16 + 7.6 * i), fill=rgb(.45, .55, .62), width=1)
        for x in (7, 24, 41, w - 7): d.line(P(x, 16, x, 108), fill=rgb(.45, .55, .62), width=1)
        [scribble(d, a, 21, b, 106, 7.6, ink, 2) for a, b in ((9, 22), (26, 39), (43, 74))]; text(d, w / 2, 9, 'DIVE LOG', 7, ink, bold=1)
    return age(arr(im), .55)
def notebook():
    w, h = 172, 120; im, d = sheet(w, h, (.90, .87, .77)); [d.line(P(6, y, w - 6, y), fill=rgb(.68, .74, .76), width=1) for y in np.arange(13, h - 5, 7.)]; d.line(P(18, 2, 18, h - 2), fill=rgb(.78, .45, .42), width=1); scribble(d, 21, 17, 80, 112, 7., (.14, .17, .36), 2)
    for k in range(7):                                                                                                                # a drawing of a large jellyfish over the right page
        x = 112 + k * 6; d.line([((x + 3 * math.sin(q * 7 + k)) * Q, (44 + 58 * q * (1 - .06 * abs(k - 3))) * Q) for q in np.linspace(0, 1, 20)], fill=rgb(.22, .22, .30), width=2)
    d.pieslice(P(100, 14, 162, 76), 180, 360, fill=rgb(.80, .79, .76), outline=rgb(.2, .2, .28), width=3); [d.arc(P(131 - r, 45 - 28, 131 + r, 45 + 28), 180, 360, fill=rgb(.45, .45, .52), width=2) for r in (9, 19)]; scribble(d, 142, 92, 166, 112, 6.5, (.62, .14, .10), 2); a = arr(im); X = np.arange(w)[None]; a = a * (1 - .32 * np.exp(-((X - w / 2) / 3.5) ** 2) - .10 * np.exp(-((X - w / 2) / 14.) ** 2))[..., None]; return age(a, .45)
def photo(k, w=100, h=76):
    """small prints with a white border: people, sea, animals; simple shapes, soft focus, faded colours"""
    b = 5; W, H = w - 2 * b, h - 2 * b; y, x = np.mgrid[0:H * Q, 0:W * Q] / Q; g = lambda c0, c1, a=0, c=H: lerp(np.array(c0), np.array(c1), sstep(a, c, y)[..., None]); r = np.random.default_rng(90 + k)
    base = [g((.55, .70, .80), (.86, .84, .74), 0, 36), g((.10, .42, .52), (.01, .07, .13)), g((.93, .60, .36), (.36, .24, .30), 0, 44), g((.12, .46, .52), (.05, .20, .26)), g((.62, .74, .78), (.82, .82, .76), 0, 30), g((.02, .05, .10), (.01, .02, .05)), g((.62, .76, .84), (.86, .82, .70), 0, 34), g((.16, .10, .22), (.04, .04, .10))][k]
    im = Image.fromarray((np.clip(base, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
    def person(px, py, s, coat, hair=(.22, .14, .09), hold=0): d.ellipse(P(px - 2.6 * s, py - 14 * s, px + 2.6 * s, py - 8.6 * s), fill=rgb(.80, .58, .45)); d.pieslice(P(px - 3 * s, py - 14.8 * s, px + 3 * s, py - 8.6 * s), 170, 370, fill=rgb(*hair)); d.polygon(P(px - 3.8 * s, py - 8 * s, px + 3.8 * s, py - 8 * s, px + 3.2 * s, py + 3 * s, px - 3.2 * s, py + 3 * s), fill=rgb(*coat)); d.rectangle(P(px - 2.8 * s, py + 2 * s, px - .4 * s, py + 12 * s), fill=rgb(.16, .18, .26)); d.rectangle(P(px + .4 * s, py + 2 * s, px + 2.8 * s, py + 12 * s), fill=rgb(.16, .18, .26)); hold and d.line(P(px + 3.4 * s, py - 6 * s, px + hold, py + 1 * s), fill=rgb(*coat), width=int(2.6 * s * Q))
    if k == 0: d.rectangle(P(0, 38, W, H), fill=rgb(.24, .42, .50)); d.rectangle(P(0, 52, W, H), fill=rgb(.52, .44, .36)); [d.line(P(0, 52 + 4 * i, W, 52 + 4 * i), fill=rgb(.36, .30, .25)) for i in range(4)]; person(38, 47, 1.15, (.80, .55, .14)); person(56, 53, .72, (.70, .18, .14), (.45, .28, .12)); d.line(P(41, 46, 53, 50), fill=rgb(.80, .58, .45), width=5)
    if k == 1:
        for i in range(6): a = 16 + i * 13; d.polygon(P(a, 0, a + 5, 0, a + 14 - i * 4, H, a - 5 - i * 3, H), fill=(170, 225, 230, 26))
        d.ellipse(P(46, 27, 54, 34), fill=rgb(.03, .08, .11)); d.polygon(P(47, 32, 28, 40, 26, 45, 46, 41), fill=rgb(.03, .08, .11)); d.polygon(P(28, 41, 12, 49, 9, 46, 26, 40), fill=rgb(.03, .08, .11)); d.polygon(P(12, 48, 2, 56, 0, 51), fill=rgb(.75, .62, .12)); d.line(P(46, 38, 60, 44), fill=rgb(.03, .08, .11), width=6); d.ellipse(P(59, 40, 66, 46), fill=rgb(.95, .95, .80)); [d.ellipse(P(50 + 2 * math.sin(i), 24 - i * 4, 53 + 2 * math.sin(i), 27 - i * 4), outline=(210, 240, 245, 190)) for i in range(6)]
    if k == 2: d.rectangle(P(0, 44, W, H), fill=rgb(.20, .16, .24)); [d.line(P(r.uniform(0, W), q, r.uniform(0, W), q), fill=rgb(.80, .46, .30), width=2) for q in np.arange(46, H, 2.4)]; d.polygon(P(42, 48, 46, 30, 30, 20, 22, 23, 32, 27, 40, 33, 48, 34, 56, 26, 66, 21, 74, 22, 62, 27, 52, 33, 54, 48), fill=rgb(.09, .07, .11))
    if k == 3:
        for _ in range(26): a, q, s = r.uniform(0, W), H - r.uniform(-4, 18), r.uniform(4, 11); d.ellipse(P(a - s, q - s * .8, a + s, q + s), fill=rgb(*[(.78, .30, .26), (.86, .56, .20), (.46, .24, .46), (.30, .45, .34), (.80, .62, .50)][r.integers(5)]))
        [fish(d, r.uniform(8, W - 8), r.uniform(8, 38), r.uniform(6, 12), [(.93, .72, .16), (.88, .88, .80), (.90, .44, .14)][r.integers(3)]) for _ in range(9)]
    if k == 4: d.rectangle(P(0, 44, W, H), fill=rgb(.30, .36, .38)); d.polygon(P(14, 36, 18, 28, 78, 28, 84, 34, 78, 42, 22, 42), fill=rgb(.36, .48, .43)); d.rectangle(P(18, 34, 80, 36), fill=rgb(.80, .36, .12)); d.rectangle(P(40, 18, 54, 29), fill=rgb(.36, .48, .43)); d.line(P(47, 18, 47, 8), fill=rgb(.2, .2, .2), width=2); d.pieslice(P(70, 26, 88, 43), 270, 90, fill=rgb(.72, .84, .86)); [d.ellipse(P(26 + 10 * i, 29.5, 30 + 10 * i, 33.5), fill=rgb(.95, .84, .5)) for i in range(4)]; d.line(P(47, 0, 30, 27), fill=rgb(.2, .2, .2)); d.line(P(47, 0, 66, 27), fill=rgb(.2, .2, .2)); person(12, 50, .8, (.62, .16, .12))
    if k == 5:
        im2 = Image.new('RGB', im.size); e = ImageDraw.Draw(im2); e.pieslice(P(28, 10, 62, 46), 180, 360, fill=rgb(.30, .75, .95)); [e.line([((32 + 3.6 * i + 2.6 * math.sin(q * 6 + i)) * Q, (28 + 34 * q) * Q) for q in np.linspace(0, 1, 16)], fill=rgb(.35, .62, .95), width=2) for i in range(8)]; g2 = np.asarray(im2.filter(ImageFilter.GaussianBlur(7))) * 1.5 + np.asarray(im2); im = Image.fromarray(np.clip(np.asarray(im) + g2, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA'); [d.point(P(r.uniform(0, W), r.uniform(0, H)), fill=(200, 230, 250, 160)) for _ in range(60)]
    if k == 6: d.rectangle(P(0, 34, W, 46), fill=rgb(.30, .52, .60)); d.rectangle(P(0, 46, W, H), fill=rgb(.86, .78, .60)); d.ellipse(P(32, 38, 58, 52), fill=rgb(.46, .28, .14)); d.ellipse(P(52, 28, 66, 42), fill=rgb(.46, .28, .14)); d.ellipse(P(61, 34, 71, 40), fill=rgb(.60, .42, .24)); d.ellipse(P(68, 34, 71, 37), fill=rgb(.05, .04, .04)); d.polygon(P(52, 29, 48, 42, 56, 38), fill=rgb(.30, .17, .08)); [d.line(P(a, 48, a, 60), fill=rgb(.42, .25, .12), width=6) for a in (36, 41, 51, 55)]; d.line(P(33, 42, 24, 32), fill=rgb(.42, .25, .12), width=5); d.ellipse(P(60, 31, 62, 33), fill=rgb(.04, .03, .03))
    if k == 7: [d.point(P(r.uniform(0, W), r.uniform(0, 34)), fill=(240, 240, 220, 230)) for _ in range(70)]; d.rectangle(P(0, 46, W, H), fill=rgb(.05, .08, .14)); d.ellipse(P(60, 8, 72, 20), fill=rgb(.94, .92, .80)); [d.line(P(66 - r.uniform(2, 9), q, 66 + r.uniform(2, 9), q), fill=rgb(.75, .74, .62), width=2) for q in np.arange(48, H, 2.6)]; d.polygon(P(14, 48, 22, 48, 34, 42, 40, 48, 44, 48, 40, 53, 18, 53), fill=rgb(.02, .02, .04))
    a = arr(im.filter(ImageFilter.GaussianBlur(1.3))); f = np.ones((h, w, 3)) * np.array([.90, .88, .81]); a = lerp(np.array([.10, .09, .08]), np.array([.93, .90, .80]), a); f[b:b + a.shape[0], b:b + a.shape[1]] = a; return age(f, .25, .012)
BOOKS = []
def spines(w=512, h=64):
    im, d = sheet(w, h, (.1, .1, .1)); x = 0; r = np.random.default_rng(12); C = [(.46, .11, .09), (.12, .22, .32), (.15, .28, .20), (.72, .62, .42), (.50, .30, .13), (.10, .10, .12), (.60, .42, .14), (.30, .14, .24), (.80, .77, .68), (.16, .36, .38)]; BOOKS.clear()
    while x < w - 6:
        t = int(min(r.integers(9, 21), w - x)); t = w - x if w - x - t < 9 else t; c = C[r.integers(len(C))]; d.rectangle(P(x, 0, x + t, h), fill=rgb(*c)); hi = (.86, .70, .34) if sum(c) < 1.5 else (.30, .12, .10)
        for y in ((6, 9, h - 9, h - 6) if r.random() < .6 else (12, h - 14)): d.line(P(x + 1, y, x + t - 1, y), fill=rgb(*hi), width=2)
        m = x + t / 2; d.rectangle(P(m - t * .18, 16, m + t * .18, h - 20 - r.uniform(0, 12)), fill=rgb(*[lerp(a, b, .75) for a, b in zip(c, hi)])) if r.random() < .75 else None; d.line(P(x, 0, x, h), fill=rgb(.02, .02, .02), width=2); d.line(P(x + 2, 0, x + 2, h), fill=rgb(*[min(1, v * 1.35 + .04) for v in c]), width=2); BOOKS.append((x / w, (x + t) / w, c)); x += t
    a = arr(im); return np.clip(a * (1 + .05 * fbm(h, w, 2, 8, rng, 2) - .10 * sstep(0, 1, fbm(h, w, 8, 8, rng)))[..., None], 0, 1)
def rug(w=200, h=130):
    y, x = np.mgrid[0:h, 0:w]; u, v = np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y); e = np.minimum(u, v); c = np.array([.46, .12, .09]) * np.ones((h, w, 3)); navy, crm, oc = np.array([.10, .14, .24]), np.array([.78, .70, .54]), np.array([.68, .45, .14])
    for a, b, k in ((6, 9, crm), (9, 21, navy), (21, 24, crm), (26, 28, oc)): c = np.where(((e >= a) & (e < b))[..., None], k, c)
    s = np.where(u < v, y, x); z = np.abs((s % 12) - 6); c = np.where(((e >= 11) & (e < 19) & (np.abs(e - 15) + z < 5))[..., None], oc, c); X, Y = x - w / 2, y - h / 2
    for cx in (-44, 0, 44): q = np.abs(X - cx) / 18 + np.abs(Y) / 28; c = np.where((q < 1)[..., None], navy, c); c = np.where((q < .78)[..., None], crm, c); c = np.where((q < .58)[..., None], np.array([.46, .12, .09]), c); c = np.where((q < .28)[..., None], oc, c)
    for cx in (-22, 22):
        for cy in (-20, 20): q = np.abs(X - cx) + np.abs(Y - cy); c = np.where((q < 8)[..., None], crm, c); c = np.where((q < 5)[..., None], navy, c)
    fr = (x < 5) | (x > w - 6); c = np.where(fr[..., None], crm * (.55 + .5 * (y % 3 > 0))[..., None], c); n = .10 * ((x + y) % 2) - .05 + .10 * fbm(h, w, 1, 1, rng, 1) + .07 * fbm(h, w, 26, 26, rng); worn = sstep(.1, 1., fbm(h, w, 34, 26, rng) + .5 * np.exp(-(Y / 22.) ** 2)); return np.clip(lerp(c, c * .75 + .10, (worn * .5)[..., None]) * (.92 + n)[..., None], 0, 1)
def slate():
    w, h = 120, 86; im, d = sheet(w, h, (.075, .09, .095)); ch = (.82, .84, .80); text(d, 8, 12, 'AIR IN', 9, ch, 'lm'); text(d, 8, 28, 'AIR OUT', 9, ch, 'lm'); text(d, 8, 44, 'WHO', 9, ch, 'lm'); [scribble(d, 60, y, 108, y + 3, 9, ch, 3) for y in (12, 28, 44)]; fish(d, 86, 68, 26, (.66, .70, .68)); d.line(P(8, 58, 46, 58), fill=rgb(*ch), width=2); scribble(d, 8, 68, 52, 78, 9, ch, 3); a = arr(im); return np.clip(a + (.05 * sstep(0, 1, fbm(h, w, 14, 8, rng)))[..., None], 0, 1)
def calendar():
    w, h = 84, 116; im, d = sheet(w, h, (.90, .88, .81)); im.paste(Image.fromarray((photo(3, 76, 50) * 255).astype(np.uint8)).resize((74 * Q, 46 * Q)), (5 * Q, 5 * Q)); text(d, w / 2, 58, 'NOVEMBER', 7, (.5, .12, .1), bold=1)
    for i in range(30): x, y = 11 + (i % 7) * 10.4, 69 + (i // 7) * 9.4; text(d, x, y, str(i + 1), 5.4, (.16, .16, .18)); i < 19 and d.line(P(x - 3.4, y + 3, x + 3.4, y - 3), fill=rgb(.72, .14, .1), width=2)
    return age(arr(im), .4)
LABELS = ['BALLAST AIR', 'FRESH WATER', 'HYDRAULICS', 'OXYGEN', 'TRIM TANK', 'BREATHING AIR', 'MIND THE POOL', 'BILGE', 'SPECIMENS', 'DARKROOM']
def label(t, c=(.045, .05, .055), k=(.90, .88, .80)): im, d = sheet(112, 26, c); d.rectangle(P(1.5, 1.5, 110.5, 24.5), outline=rgb(*k), width=2); text(d, 56, 13, t, 11 if len(t) < 12 else 9.5, k, bold=1); a = arr(im); return np.clip(a * (1 + .06 * fbm(26, 112, 3, 3, rng))[..., None], 0, 1)
def keyboard():
    w, h = 152, 60; im, d = sheet(w, h, (.62, .60, .53))
    for j in range(5):
        x = 5.
        while x < w - 34: k = 8.2 if rng.random() < .85 or j < 3 else 15; d.rounded_rectangle(P(x, 6 + j * 10, x + k, 14.6 + j * 10), 2, fill=rgb(.80, .78, .70) if k < 9 else rgb(.55, .54, .49), outline=rgb(.33, .32, .28)); x += k + 1.4
        for i in range(3): d.rounded_rectangle(P(w - 31 + i * 9.4, 6 + j * 10, w - 23 + i * 9.4, 14.6 + j * 10), 2, fill=rgb(.55, .54, .49), outline=rgb(.33, .32, .28))
    return arr(im)
def gauge(k):
    im, d = sheet(76, 76, (.55, .42, .22)); dial(d, 38, 38, 33, (.88, .85, .75), (.12, .11, .10), 2.4, 7.0, (.32, .58, .74)[k], (10, 8, 6)[k], red=(.70, .12, .08)); text(d, 38, 54, ('METRES', 'BAR', 'HOURS')[k], 6.4, (.14, .13, .12)); return arr(im)
def poster():
    w, h = 128, 172; im, d = sheet(w, h, (.86, .82, .70)); text(d, w / 2, 14, 'FISH OF THE REEF', 11, (.12, .24, .32), bold=1); r = np.random.default_rng(3); C = [(.86, .52, .14), (.16, .34, .52), (.70, .20, .16), (.84, .72, .22), (.24, .46, .40), (.42, .30, .50), (.55, .52, .46), (.10, .14, .22)]
    for i in range(12): x, y = 24 + (i % 3) * 40, 36 + (i // 3) * 36; fish(d, x + 2, y, 26 + 4 * (i % 2), C[r.integers(len(C))], deep=.32 + .3 * r.random()); scribble(d, x - 12, y + 15, x + 14, y + 17, 9, (.3, .3, .3), 1)
    return age(arr(im), .7)
def sticky(c): im, d = sheet(40, 40, c); scribble(d, 4, 9, 36, 34, 7, (.16, .18, .32), 2); a = arr(im); return np.clip(a * (1.03 - .10 * (np.arange(40) / 40.)[:, None, None]), 0, 1)
def chess(): y, x = np.mgrid[0:68, 0:68]; c = np.where((((x - 2) // 8 + (y - 2) // 8) % 2 == 0)[..., None], np.array([.80, .66, .44]), np.array([.30, .16, .09])); e = (np.minimum(np.minimum(x, 67 - x), np.minimum(y, 67 - y)) < 2); return np.where(e[..., None], np.array([.22, .12, .07]), c)
def aid(): im, d = sheet(68, 52, (.88, .87, .82)); d.rectangle(P(22, 8, 46, 44), fill=rgb(.10, .42, .26)); d.rectangle(P(31, 14, 37, 38), fill=rgb(.95, .95, .92)); d.rectangle(P(26, 23, 42, 29), fill=rgb(.95, .95, .92)); return age(arr(im), .3)
def leaf():
    w, h = 40, 76; y, x = np.mgrid[0:h, 0:w]; c = np.array([.16, .33, .12]) * np.ones((h, w, 3)); m = np.exp(-((x - w / 2) / 1.4) ** 2); v = np.clip(np.sin((y + np.abs(x - w / 2) * .9) / 3.6), 0, 1) ** 6; c = lerp(c, np.array([.50, .60, .30]), np.clip(m * .8 + v * .35, 0, 1)[..., None]); return np.clip(c * (1 + .16 * fbm(h, w, 5, 9, rng))[..., None], 0, 1)
SW = dict(white=(.86, .85, .80), cream=(.80, .73, .58), red=(.62, .10, .07), blue=(.12, .26, .44), teal=(.14, .42, .42), mustard=(.74, .52, .13), green=(.18, .32, .18), brown=(.30, .17, .10), black=(.075, .078, .085), grey=(.36, .37, .37), silver=(.62, .63, .62), orange=(.82, .34, .08), pink=(.78, .48, .44), copper=(.62, .32, .18), sky=(.50, .66, .72), paper=(.86, .83, .73), dark=(.14, .147, .152), glass=(.34, .44, .40), amber=(.50, .26, .06), skin=(.66, .46, .34))
def things():
    """rows (name -> Patch in metres), colour picture. 1024 x 1024"""
    it = dict(chart=(chart(), 1.50, .94), cons_l=(console('l'), .82, .52), cons_r=(console('r'), .82, .52), over=(overhead(), .98, .44), radio=(radio(), .62, .35), tape=(tape(), .40, .40), cork=(cork(), 2.1, .92), typed=(page('typed'), .21, .297), sketch=(page('sketch'), .21, .297), graph=(page('graph'), .21, .297), log=(page('log'), .21, .297), notebook=(notebook(), .36, .25), spines=(spines(), 2., .25), rug=(rug(), 1.5, .95), slate=(slate(), .42, .30), calendar=(calendar(), .24, .33), keyboard=(keyboard(), .43, .17), poster=(poster(), .42, .56), chess=(chess(), .34, .34), aid=(aid(), .34, .26), leaf=(leaf(), .08, .15))
    it |= {f'photo{k}': (photo(k), .20, .15) for k in range(8)} | {f'gauge{k}': (gauge(k), .2, .2) for k in range(3)} | {f'note{k}': (sticky(c), .08, .08) for k, c in enumerate(((.90, .80, .32), (.86, .56, .52), (.56, .74, .78)))} | {'lb_' + t.split()[0].lower() + ('2' if t == 'BREATHING AIR' else ''): (label(t), .22, .05) for t in LABELS}
    A = np.ones((1024, 1024, 3)) * .4; rows = {}; x = y = hh = 0; sw = 20
    for k, (a, w, h) in sorted(it.items(), key=lambda q: -q[1][0].shape[0]):
        H, W_ = a.shape[:2]
        if x + W_ + 4 > 1024: x, y, hh = 0, y + hh, 0
        assert y + H + 4 <= 1024, (k, 'atlas full'); B = np.pad(a, ((2, 2), (2, 2), (0, 0)), 'edge'); A[y:y + H + 4, x:x + W_ + 4] = B; g = .6; rows[k] = Patch((x + 2 + g) / 1024, (y + 2 + g) / 1024, (x + 2 + W_ - g) / 1024, (y + 2 + H - g) / 1024, w, h); x += W_ + 4; hh = max(hh, H + 4)
    y += hh; x = 0; n = 0
    for k, c in SW.items():
        if x + sw > 1024: x, y = 0, y + sw
        v = np.clip((np.arange(sw) - 4.5) / (sw - 10.), 0, 1)[:, None]; g = np.exp(-((v - .42) / .13) ** 2); gl = 0. if k in ('paper', 'white', 'cream', 'skin') else 1.                         # each colour is a small ramp: plain, highlight, darker underside
        q = np.asarray(c) * (1 + .03 * fbm(sw, sw, 2, 2, rng) + gl * .45 * g - .20 * sstep(.62, 1, v))[..., None] + (gl * .085 * g)[..., None]; A[y:y + sw, x:x + sw] = np.clip(q, 0, 1); rows['c_' + k] = Patch((x + 6) / 1024, (y + 5) / 1024, (x + sw - 6) / 1024, (y + sw - 5) / 1024, .1, .1); x += sw
    print('things used', y + sw, 'of 1024'); return rows, png(np.clip(A, 0, 1)), list(BOOKS)
GLOW = dict(warm=(1., .72, .38), white=(.86, .96, 1.), red=(1., .10, .05), green=(.25, 1., .45), amber=(1., .52, .08), blue=(.3, .7, 1.), dim=(.45, .27, .11), ember=(1., .32, .08), teal=(.12, .75, .70), rose=(1., .55, .45), dome=(.40, .37, .30), helm=(.12, .20, .20))
def glow():
    """512 x 512 emissive picture: plain colours for lamps, lit dial faces, sonar, radio scale"""
    A = np.zeros((512, 512, 3)); rows = {}
    for i, (k, c) in enumerate(GLOW.items()): A[0:32, i * 32:i * 32 + 32] = c; rows[k] = Patch((i * 32 + 10) / 512, 10 / 512, (i * 32 + 22) / 512, 22 / 512, .1, .1)
    def put(k, a, x, y): h, w = a.shape[:2]; A[y:y + h, x:x + w] = a; rows[k] = Patch((x + 1) / 512, (y + 1) / 512, (x + w - 1) / 512, (y + h - 1) / 512, 1, 1)
    def face(k, c, ne, n, big=0):
        s = 100; im, d = sheet(s, s, (0, 0, 0)); yy, xx = np.mgrid[0:s * Q, 0:s * Q] / Q - s / 2; r = np.hypot(xx, yy); g = np.asarray(c) * np.clip(.62 - .0075 * r, 0, 1)[..., None]; im = Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im); a0, a1 = 2.4, 7.0
        for i in range(n * 2 + 1): a = lerp(a0, a1, i / (2 * n)); l = 33 if i % 2 == 0 else 38; d.line(P(50 + l * math.cos(a), 50 + l * math.sin(a), 50 + 44 * math.cos(a), 50 + 44 * math.sin(a)), fill=(8, 7, 5), width=4 if i % 2 == 0 else 2)
        for i in range(0, n + 1, 2): a = lerp(a0, a1, i / n); text(d, 50 + 25 * math.cos(a), 50 + 25 * math.sin(a), str(i), 9, (.03, .03, .02), bold=1)
        a = lerp(a0, a1, ne); d.line(P(50 - 8 * math.cos(a), 50 - 8 * math.sin(a), 50 + 36 * math.cos(a), 50 + 36 * math.sin(a)), fill=(110, 12, 4), width=5); d.ellipse(P(45, 45, 55, 55), fill=(14, 12, 9)); return arr(im)
    for i, (k, c, ne, n) in enumerate((('dial_a', (1., .78, .45), .42, 10), ('dial_b', (1., .78, .45), .66, 8), ('dial_c', (.55, 1., .70), .30, 10), ('dial_d', (1., .78, .45), .18, 6))): put(k, face(k, c, ne, n), 4 + i * 104, 40)
    s = 160; y, x = np.mgrid[0:s, 0:s] - (s - 1) / 2; r, a = np.hypot(x, y) / (s / 2), np.arctan2(y, x); g = .05 + .16 * np.exp(-((r % .25 - .125) / .012) ** 2) * (r < .98) + .10 * (np.minimum(abs(x), abs(y)) < .7); sw = ((a + 2.2) % (2 * np.pi)) / (2 * np.pi); g = g + .55 * sw ** 5 * (r < .97); q = np.random.default_rng(4)
    for _ in range(26): u, v, z = q.uniform(-.8, .8), q.uniform(-.2, .85), q.uniform(.015, .05); g = g + .55 * np.exp(-(((x / (s / 2) - u) / (z * 2.2)) ** 2 + ((y / (s / 2) - v) / z) ** 2)) * (r < .95)
    put('sonar', np.clip(g, 0, 1)[..., None] ** .9 * np.array([.35, 1., .62]) * (r < 1)[..., None], 4, 148)
    im, d = sheet(200, 50, (.66, .44, .17)); [d.line(P(8 + 6.2 * i, 30, 8 + 6.2 * i, 40 if i % 5 else 45), fill=(20, 12, 4), width=2) for i in range(30)]; [text(d, 14 + 28.6 * i, 17, t, 10, (.06, .03, .01), bold=1) for i, t in enumerate(('10', '16', '24', '40', '63', '100', '160'))]; d.line(P(126, 4, 126, 47), fill=(170, 10, 2), width=4); put('scale', arr(im) * np.clip(1.15 - np.abs(np.arange(200) - 100) / 190., 0, 1)[None, :, None], 172, 148)
    return rows, png(np.clip(A, 0, 1))
def cached(name):
    import hashlib, inspect, pickle, ph
    f = ph.RAW / f'sub{name}_{hashlib.md5(inspect.getsource(inspect.getmodule(cached)).encode()).hexdigest()[:10]}.pkl'
    if f.exists(): return pickle.loads(f.read_bytes())
    for o in ph.RAW.glob(f'sub{name}_*.pkl'): o.unlink()
    r = globals()[name](); f.write_bytes(pickle.dumps(r)); (ph.RAW / f'sub_{name}.png').write_bytes(r[1]); return r
if __name__ == '__main__': cached('things'); cached('glow')
