# One-shot sounds of the world: weather, birds, steps, water, boat, fishing, body and small objects. Mono, dry, trimmed.
import numpy as np
from dsp import *

def pick(k, t0, dur, lo=60., hi=None, order=3, hush=None, floor=-18., pre=.3, **m):
    """a clean cut: high-pass (and low-pass) with run-up, optional background suppression. hush = (time, seconds) of pure background"""
    p = min(pre, t0); f = lambda x: lp(hp(x, lo, order), hi, 2) if hi else hp(x, lo, order); x = f(src(k, t0 - p, dur + p, **m))
    if hush: x = denoise(x, f(src(k, hush[0], hush[1], **m)), floor)
    return x[secs(p):]
def put(ids, xs, group, sources, top=-3., note='', lu=None, lead=None, kbps=None):
    if lead is not None: xs = [prompt(x, lead) for x in xs]
    per = sources if isinstance(sources, tuple) else (sources,) * len(ids)                   # a tuple credits every variant on its own
    for i, x, s in zip(ids, group_level(xs, top, lu), per): save(i, x, group, s, note=note, kbps=kbps)
def names(stem, n): return [f'{stem}_{i + 1}' for i in range(n)]
def ease(x, ms=2., cut=8.):
    """take the hardness off an attack: slower first milliseconds and a soft ceiling a few dB under the peak"""
    x = limit(x, peak(x) - cut, .003, .03); return fade(x, ms / 1000, .001)
def soft_thump(f=95., dur=.16, rng=None, body=.5):
    """a foot's weight on soft ground"""
    n = secs(dur); t = tt(n); s = np.sin(2 * np.pi * np.cumsum(f * (1 + .7 * np.exp(-t / .018))) / SR) * np.exp(-t / (dur * .23)); return fade(s + body * bp(white(n, rng), 90, 420, 1) * np.exp(-t / (dur * .2)), .006, .03)

# ---------------------------------------------------------------- sky
def thunder():
    a = [('thunder_b', 356.35, 11.5, 0.), ('thunder_b', 661.65, 10., 6.), ('thunder_a', 831.75, 9.6, 2.), ('thunder_b', 438.3, 12.5, 1.)]; X = []      # the second one is brightened to sound nearer
    for k, t, d, near in a: X.append(fade(eq(pick(k, t, d, 32, 9000, 2, (820., 6.) if k == 'thunder_a' else (344., 6.), -12.), ('high', 500, near), ('high', 1500, near)), .03, d * .5))
    put(names('thunder', 4), X, 'thunder', ('thunder_b', 'thunder_b', 'thunder_a', 'thunder_b'), note='recorded in the Rocky Mountains')

def gull():
    A, H = 'gulls_aldeburgh', 'gulls_hastings'; q, r = (69.7, 1.2), (249.9, .55); X = []
    for k, t, d, o in ((A, 65.55, 3.95, .45), (H, 257.6, 3.35, .25), (A, 118.28, 1.75, .3), (A, 182.3, 3.1, .5), (H, 240.02, 1.95, .25)): X.append(fade(eq(pick(k, t, d, 650, 13000, 3, q if k == A else r, -16.), ('high', 4500, -2)), .02, o))
    put(names('gull', 5), X, 'gull', (A, H, A, A, H), note='herring gulls')

# ---------------------------------------------------------------- steps: a different texture per ground, soft weight underneath
def step_wood():
    X = [pick('bridge_steps', t - .012, .46, 58, 5200, 2, (n, .3), -16.) for t, n in ((207.18, 206.8), (5.78, 5.3), (14.35, 13.9), (97.12, 96.7), (186.45, 186.05))]
    put(names('step_wood', 5), [fade(eq(ease(x, 1.5, 9), ('low', 160, 2), ('high', 2600, -3)), .002, .22) for x in X], 'step_wood', 'bridge_steps', note='boards of a wooden bridge', lu=-22.5, lead=.008)

def step_sand():
    rng = np.random.default_rng(21); X = []
    for t, f, r, tilt, w in ((2.02, 88, .95, -5, 2.6), (6.82, 98, 1.05, -3, 2.), (1.43, 82, 1., -7, 3.2), (5.065, 92, 1.12, -4, 2.3), (5.65, 104, .89, -2.5, 2.7)):     # start, foot, pace, brightness, weight
        x = speed(pick('sand_steps', t, .43 * r, 100, 10000, 2, (.0, .12), -12.), r); x = x * curve([(0, 0), (.15, 0), (.26, -4), (.43, -9)], len(x), True, .02)      # one crunch, then the sand running back
        x = eq(ease(x, 6, 6), ('low', 300, 6), ('high', 3500, tilt)); y = np.zeros(len(x)); place(y, soft_thump(f, .15, rng), .015, w * rms(x)); X.append(fade(x + y, .008, .16))
    put(names('step_sand', 5), X, 'step_sand', ['sand_steps', 'synth'], note='dry beach sand', lu=-20.5, lead=.01)

def step_grass():
    X = [fade(eq(ease(pick('owl_grass', t, d, 100, 12000, 5), 6, 8), ('high', 6000, 1)), .02, .12) for t, d in ((.06, .36), (.6, .36), (1.12, .4), (2.23, .4), (3.28, .38))]
    put(names('step_grass', 5), X, 'step_grass', 'owl_grass', note='grass', lu=-21., lead=.02)

def step_rock():
    X = []
    for i, (m, r) in enumerate((('StoneL1', .93), ('StoneR1', .9), ('StoneL3', .97), ('StoneR3', .88))):      # firm heel and toe, with a little grit on top
        x = src(f'owl_hard{i + 1}'); e = np.abs(x); j = max(0, int(np.argmax(e > e.max() * .12)) - secs(.012)); x = hp(x[j:j + secs(.38)], 95, 4); g = speed(hp(src('stone_steps', member=f'Fantozzi-{m}.flac'), 500, 2), r)[:len(x)]
        y = x / rms(x); place(y, g / rms(g), 0., .3); X.append(fade(eq(ease(y, 2, 9), ('high', 4000, -4), ('low', 160, 2)), .003, .16))
    put(names('step_rock', 4), X, 'step_rock', tuple([f'owl_hard{i + 1}', 'stone_steps'] for i in range(4)), note='bare rock', lu=-23., lead=.008)

def step_water():
    X = []; q = (62., 3.)
    for t, d in ((38.8, .78), (41.05, .62), (42.55, .62), (94.85, .85), (101.45, .8)): X.append(fade(eq(ease(pick('swim_noto', t, d, 170, 12000, 4, q, -16.), 5, 9), ('low', 350, 2), ('high', 5000, -2)), .012, d * .45))
    put(names('step_water', 5), X, 'step_water', 'swim_noto', note='wading in shallow water', lu=-18.5, lead=.02)

# ---------------------------------------------------------------- water
def water():
    q = (62., 3.); X = [fade(eq(pick('swim_noto', t, d, 62, None, 4, q, -14.), ('low', 140, -2)), .004, 2.6) for t, d in ((4.74, 3.9), (68.76, 4.2))]
    put(names('splash_in', 2), X, 'splash', 'swim_noto', note='a real dive from a jetty', lead=.03)
    save('splash_out_1', (lambda x: x * db(-3 - peak(x)))(fade(eq(ease(pick('swim_noto', 96.95, 2.9, 170, None, 4, q, -16.), 5, 5), ('low', 300, 2)), .06, 1.3)), 'splash', 'swim_noto', note='climbing out, dripping')
    X = []
    for t, d in ((19.15, 1.2), (22.75, 1.35), (32.35, 1.15), (36.75, 1.5)): X.append(fade(eq(ease(pick('swim_noto', t, d, 230, 9000, 4, (28.4, 1.2), -13.), 20, 6), ('high', 4500, -2)), .07, d * .45))
    put(names('swim', 4), X, 'swim', 'swim_noto', top=-4., note='quiet breast strokes', lead=.07)

def bubbles():
    """breath let out under water: hundreds of rising bubbles, each ringing at the pitch its size dictates (Minnaert) and climbing as it nears the surface"""
    rng = np.random.default_rng(23); X = []
    for dur, count, big in ((1.35, 420, .0085), (1.0, 300, .007), (1.75, 560, .0095)):
        n = secs(dur + .45); y = np.zeros(n); beat = rng.uniform(10, 13); puffs = np.cumsum(rng.normal(1 / beat, .25 / beat, int(dur * beat))); puffs = puffs[(puffs > 0) & (puffs < dur)]
        for _ in range(count):
            t0 = float(abs(rng.choice(puffs) + rng.gamma(1.4, .035))); r = min(big * rng.uniform(.7, 1), .0011 * (1 - rng.random()) ** -.75); f0 = 3.1 / r; dec = .13 / r + .0072 * r ** -1.5; m = secs(min(.16, 5 / dec)); t = tt(m)
            f = np.minimum(f0 * (1 + rng.uniform(.03, .22) * dec * t), f0 * 2); s = np.sin(2 * np.pi * np.cumsum(f) / SR + rng.uniform(0, 6)) * np.exp(-dec * t) * np.minimum(1, t * f0 * .6)
            if t0 < dur + .2: place(y, s, t0, (r / .003) ** .75 * rng.uniform(.25, 1.) * (1 - .6 * min(1, t0 / dur)))
        e = np.convolve(np.abs(y), np.ones(1200) / 1200, 'same'); y += bp(white(n, rng), 180, 900, 1) * e * 1.6 + bp(white(n, rng), 900, 4000, 1) * e * .35; X.append(fade(lp(hp(y, 110, 2), 7000, 1), .006, .4))
    put(names('bubbles', 3), X, 'bubbles', 'synth', note='breath let out under water')

# ---------------------------------------------------------------- boat
def oar():
    X = [fade(eq(ease(pick('row_vartio', t, d, 330, 14000, 5, (6.9, .7), -14.), 25, 6), ('high', 6000, -2.5), ('peak', 700, 2, .8)), .09, d * .42) for t, d in ((1.38, 1.25), (5.2, 1.2), (12.1, 1.15), (16.75, 1.2))]
    put(names('oar', 4), X, 'oar', 'row_vartio', note='blades pulled through calm water', lead=.08)

def oarlock():
    X = []
    for t, c, r in ((.73, 8.47, .8), (7.37, 15.62, .74), (28.88, 52.42, .84), (36.43, 30.83, .7)):       # a short creak of the pin, then the shaft settles with a knock
        k = fade(ease(pick('row_phewa', t, .34, 72, 3200, 2, (t - .5, .4), -16.), 1.5, 8), .002, .2); s = speed(pick('rope_caletta', c, .2, 260, 6000, 3, (c + 1.2, .6), -18.), r); s = fade(s, .03, .09); y = np.zeros(secs(.52)); place(y, s, 0., .34 * db(peak(k) - peak(s))); place(y, k, .13 + .02 * r); X.append(fade(y, .003, .12))
    put(names('oarlock', 4), X, 'oarlock', ['row_phewa', 'rope_caletta'], top=-4., note='creak and knock of an oar in its lock')

def boat_creak():
    J, R = 'jetty_tromso', 'rope_caletta'; X = [
        speed(pick(R, 14.72, .72, 120, 9000, 3, (16.4, 1.2), -20.), .72), pick(J, 22.2, 1.25, 105, 5000, 3, (77.2, .8), -16.),
        speed(pick(J, 24.5, 1.3, 105, 6000, 3, (77.2, .8), -16.), .88), speed(pick(R, 137.68, 1.35, 120, 9000, 3, (139.6, 1.), -20.), .8)]
    put(names('boat_creak', 4), [fade(eq(ease(x, 25, 7), ('high', 2400, -6), ('low', 200, 2)), .05, len(x) / SR * .35) for x in X], 'boat_creak', (R, J, J, R), top=-5., note='timber and rope working in a swell')

# ---------------------------------------------------------------- fishing
def cast():
    rng = np.random.default_rng(24); X = []; from loops import ticks; C = ticks()
    for m, r, run in (('swosh-19.flac', 1.5, 1.1), ('swosh-18.flac', 1.3, .95)):                    # a thin stick whipped through the air, then the line running off the spool
        w = speed(hp(src('bamboo', member=m), 240, 3), r); w /= np.abs(w).max(); e = np.sqrt(np.maximum(uniform_filter1d(w ** 2, secs(.03)), 0)); w = eq(w, ('high', 1000, 8)) + bp(white(len(w), rng), 900, 4200, 1) * (e / e.max()) ** 1.5 * .3
        t = tt(secs(run)); k = np.zeros(len(t) + 3000); u = 0.; y = np.zeros(secs(1.7)); w = fade(w * db(-20 - moment(w)), .05, .03); place(y, w, 0.)
        while u < run - .05: c = C[rng.integers(len(C))][:500]; place(k, fade(speed(c, 1.5), .0005, .006), float(u), (.4 + .6 * rng.random()) * np.exp(-u / run * 1.6)); u += 1 / (95 * np.exp(-u / run * 1.1) + 18) * rng.uniform(.85, 1.15)
        hiss = bp(white(len(k), rng), 1800, 7000, 1) * np.exp(-np.arange(len(k)) / SR / run * 2.6); z = fade(eq(hp(k, 800, 3), ('peak', 2600, 4, 2.)) * .2 + hiss * .055, .07, .3); place(y, z * db(-26.5 - moment(z)), len(w) / SR * .6); X.append(fade(y, .004, .3))
    put(names('cast', 2), X, 'cast', ['bamboo', 'winding1', 'winding2', 'winds1', 'winds2', 'winds3', 'synth'], note='rod through the air, line running out', lead=.04)

def bobber_plop():
    y = np.zeros(secs(.62)); place(y, fade(eq(hp(src('drops', 3.695, .34), 130, 2), ('high', 2500, 4)), .002, .12), 0.); s = hp(src('water_pack', member='/splash_12.ogg'), 500, 2); place(y, s / np.abs(s).max(), .012, .22 * np.abs(y).max())
    save('bobber_plop', fade(y, .001, .2) * db(-3 - peak(y)), 'fishing', ['drops', 'water_pack'], note='float landing on calm water')

def fish_splash():
    w = lambda i: (lambda x: x / rms(x))(hp(src('water_pack', member=f'/splash_{i}.ogg'), 160, 2)); q = (62., 3.); v = lambda t, d: (lambda x: x / rms(x))(fade(pick('swim_noto', t, d, 200, 12000, 4, q, -14.), .01, d * .5)); X = []
    for parts, d in ((((w('08'), 0., 1.), (v(84.5, .7), .16, .9), (w('07')[:secs(.5)], .34, .45)), 1.15), (((v(44.1, .75), 0., 1.), (w('11')[:secs(.8)], .2, .6), (w('08'), .43, .5)), 1.25), (((w('04')[:secs(.8)], 0., .8), (v(41.05, .5), .1, 1.), (v(42.6, .5), .33, .7)), 1.1)):
        y = np.zeros(secs(d))
        for x, t, g in parts: place(y, fade(x, .003, min(.25, len(x) / SR * .5)), t, g)
        X.append(fade(eq(ease(y, 3, 8), ('high', 6000, -3), ('low', 300, 2)), .003, d * .4))
    put(names('fish_splash', 3), X, 'fishing', ['water_pack', 'swim_noto'], note='a fish thrashing at the surface')

def line_sounds():
    x = pick('rope_frioul', 37.85, 1.5, 1500, 11000, 4, (43.2, .9), -20.); save('line_creak', (lambda x: x * db(-4 - peak(x)))(fade(ease(speed(x, 1.12), 40, 7), .06, .35)), 'fishing', 'rope_frioul', note='line and rod under strain')
    rng = np.random.default_rng(25); n = secs(.62); t = tt(n); y = np.zeros(n); c = src('wood_pack', member='wood_cracking_01.ogg'); place(y, hp(c / np.abs(c).max(), 700, 2), 0., .8)
    f = 330 + 610 * np.exp(-t / .045); tw = sum(np.sin(2 * np.pi * np.cumsum(f * h) / SR + h) * np.exp(-t * (13 + 7 * h)) / h for h in range(1, 7)); place(y, tw[:n - 200] * .22, .006)              # the slack line sings as it falls
    place(y, fade(bp(white(secs(.3), rng), 1800, 6000, 1), .02, .25) * .1, .02); y[:90] += rng.standard_normal(90) * np.exp(-np.arange(90) / 14) * .8; save('line_snap', limit(fade(y, .0005, .2) * db(1 - peak(y)), -3., .001, .03), 'fishing', ['wood_pack', 'synth'], note='line parting under load')

# ---------------------------------------------------------------- hands, body, house
def small_things():
    cl = lambda k, t, d: (lambda x: x / rms(x))(fade(pick(k, t, d, 170, 8000, 2), .03, d * .6)); X = []
    for cloth, knock, r in ((cl('owl_cloth6', .42, .32), 'wood_misc_01.ogg', .9), (cl('owl_cloth4', .5, .36), 'wood_misc_08.ogg', .78)):
        y = np.zeros(secs(.42)); place(y, cloth, 0., .5); k = hp(src('wood_pack', member=knock), 120, 2); place(y, fade(speed(k / rms(k), r), .002, .15), .06, .55); X.append(fade(eq(ease(y, 5, 9), ('high', 4000, -5)), .006, .16))
    put(names('pickup', 2), X, 'pickup', (['owl_cloth6', 'wood_pack'], ['owl_cloth4', 'wood_pack']), top=-5., note='something taken in the hand')
    c = lambda i: hp(src('coins', member=f'/coin.{i}.ogg'), 300, 2); X = []
    for a, b, d in ((9, 3, .11), (8, 11, .07)): y = np.zeros(secs(.78)); place(y, c(a) / np.abs(c(a)).max(), 0.); place(y, c(b) / np.abs(c(b)).max(), d, .7); X.append(fade(eq(ease(y, 1, 9), ('high', 7500, -6), ('peak', 3200, 2, 1.)), .004, .3))
    put(names('coin', 2), X, 'coin', 'coins', top=-4., note='a few coins in the palm', lead=.012)
    y = np.zeros(secs(1.5)); cr = lambda i: hp(src('crunch', member=f'/crunch.{i}.ogg'), 150, 2)
    for i, t, g, f, r in ((4, 0., 1., 9000, .92), (3, .5, .42, 3200, .85), (6, .93, .3, 2600, .82)): x = cr(i); e = np.abs(x); x = x[max(0, int(np.argmax(e > e.max() * .15)) - 200):][:secs(.42)]; place(y, fade(lp(speed(x / np.abs(x).max(), r), f, 2), .004, .2), t, g)
    save('eat_1', fade(ease(y, 2, 8), .003, .25) * db(-3 - peak(ease(y, 2, 8))), 'body', 'crunch', note='bite into fruit and two soft chews')
    y = np.zeros(secs(1.35)); a = pick('owl_gasp', .08, .4, 120, 11000, 2, (.55, .5), -16.); b = pick('owl_gasp', 1.17, .55, 120, 9000, 2, (.55, .5), -16.); a = speed(a, .84); place(y, fade(a / np.abs(a).max(), .02, .1), 0.); place(y, fade(b / np.abs(b).max(), .09, .28), .56, .36)
    y = prompt(eq(ease(y, 12, 6), ('high', 5000, -3)), .05, .02); save('gasp_1', fade(y, .001, .3) * db(-3 - peak(y)), 'body', 'owl_gasp', note='air at last: a gulp of breath, then a soft one out')
    n = secs(.86); t = tt(n); y = np.zeros(n)
    for t0, fs, g, d in ((.02, (52, 81, 126, 194), 1., .055), (.325, (66, 104, 161, 243), .64, .038)):        # closing of the first and second valves; the upper tones carry it on small speakers
        u = tt(secs(.4)); s = sum(np.sin(2 * np.pi * f * (u + .012 * np.exp(-u / .03)) + i) * np.exp(-u / (d * (1 - .17 * i))) * (1., .85, .7, .42)[i] for i, f in enumerate(fs)); s += .25 * lp(white(len(u), np.random.default_rng(26)), 160, 2) * np.exp(-u / (d * .7)) * 4; place(y, fade(s, .009, .1), t0, g)
    y = lp(drive(y * .9, 1.6), 520, 2); save('heartbeat', fade(y, .004, .12) * db(-3 - peak(y)), 'body', 'synth', note='one double beat; repeat it to taste')
    J = pick('jetty_tromso', 22.15, 1.2, 160, 6000, 3, (77.2, .8), -20.); y = np.zeros(secs(1.75)); l = hp(src('wood_pack', member='door_open_01.ogg'), 90, 2); place(y, fade(l / np.abs(l).max(), .002, .15), 0., .5); place(y, fade(ease(speed(J / np.abs(J).max(), 1.42), 60, 6), .1, .3), .2, .42)
    k = hp(src('doors', member='flac/qubodup-DoorClose02.flac'), 55, 2); place(y, fade(lp(k / np.abs(k).max(), 1800, 2)[:secs(.6)], .002, .3), 1.12, .8); save('door', fade(eq(y, ('high', 3500, -4)), .002, .3) * db(-3 - peak(eq(y, ('high', 3500, -4)))), 'house', ['jetty_tromso', 'wood_pack', 'doors'], note='plank door: latch, hinge, soft stop')
    x = prompt(eq(ease(pick('owl_page', 0., .56, 130, 13000, 2), 6, 6), ('high', 6000, -2)), .02); save('page_turn', fade(x, .008, .2) * db(-4 - peak(x)), 'house', 'owl_page', note='one paper page')

ALL = [thunder, gull, step_wood, step_sand, step_grass, step_rock, step_water, water, bubbles, oar, oarlock, boat_creak, cast, bobber_plop, fish_splash, line_sounds, small_things]
if __name__ == '__main__':
    import sys
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
