# Lantern, the old research boat: what she sounds like inside, her drive, the pool in the floor, decks, switches, workshop.
import numpy as np
from dsp import *
from loops import at, around, finish, ring, round_seg
from foley import pick, put, names, ease, soft_thump
from creatures import hull

ROOM = hall((.62, .5, .28), .0015, 401, .004, 6500, 9, .028)         # a steel tube full of books, bunks and wetsuits: short and warm
def modes(f, T, dur, rng, tilt=.6):
    """a struck piece of metal: damped partials. f: frequencies, T: ring time of the lowest"""
    n = secs(dur); t = tt(n); return sum(np.sin(2 * np.pi * q * t + rng.uniform(0, 6)) * np.exp(-6.9 * t / (T * (q / f[0]) ** -.5)) * (q / f[0]) ** -tilt for q in f)

# ---------------------------------------------------------------- loops. All of them are rings: they close on themselves whether the game overlaps the ends or simply repeats the file
def boat_inside():
    """Home. Air in old ducts, a hum tuned to the music (D and A), a circulation pump you would only notice if it stopped, now and then steel ticking."""
    T = 16 * LAP; n = secs(T); t = tt(n); rng = np.random.default_rng(402); sway = lambda k, p=0.: np.sin(2 * np.pi * k * t / T + p)
    a = around(ring(coloured(secs(T + 1.5), rng, -4.4, 2, 70), T), lambda x: eq(lp(hp(x, 55, 2), 900, 1), ('peak', 190, 3, .8), ('peak', 420, 3, 1.2), ('high', 2200, -6))) * db(.9 * sway(2, .7) + .5 * sway(5))                                  # the air itself
    def still(x):                                                                                                      # a real ventilator without its own tones
        for q in (43.7, 99.9, 143.7, 199.9, 243.6, 274.2, 299.8, 327.7, 399.7, 439.1, 475.4, 499.6, 587.5, 614.7): x = eq(x, ('peak', q, -26, 14 + q / 12))
        return lp(hp(x, 120, 2), 1500, 1)
    f = round_seg('fan_hotel', 17.4, T, still); h = np.zeros((2, n))
    for q, g, w, k in ((73.42, 1., .1, 3), (110.13, .62, -.15, 4), (146.84, .34, .3, 2), (220.26, .22, -.3, 5), (293.7, .07, .4, 3)):
        for s, e, v in ((-1, 0., 1.), (1, 1 / LAP, .3)): z = np.sin(2 * np.pi * (grid(q) + e * (q > 100)) * t + rng.uniform(0, 6)) * g * v * (1 + .16 * sway(k, q)); c = w + s * .25; h += np.stack([z * (1 - c), z * (1 + c)]) * .5
    u = tt(secs(.34)); stroke = np.sin(2 * np.pi * np.cumsum(54 + 26 * np.exp(-u / .03)) / SR) * np.exp(-u / .07) + bp(white(len(u), rng), 240, 900, 1) * .5 * np.exp(-((u - .06) / .045) ** 2); stroke = fade(stroke, .012, .12); b = np.zeros(n + SR)
    for i in range(int(round(T / (LAP / 2)))): place(b, stroke * (1. if i % 2 else .72), .2 + i * LAP / 2)                                              # two chambers, one a little weaker
    b[:SR] += b[n:]; b = around(wide(b[:n]), lambda x: conv(x, ROOM, 0.)) * (.62 + .38 * sway(1, -1.2)); k = np.zeros((2, n))
    for at_, fr, dur, g, w in ((4.35, (1180, 1985, 3130), .22, .8, .5), (9.9, (740, 1310, 2240), .32, 1., -.6), (10.34, (790, 1420, 2350), .26, .5, -.5), (17.25, (1340, 2210, 3390), .2, .7, .2)): x = fade(modes(fr, dur, .4, rng, .8), .003, .15); place(k, np.stack([x * (1 - w), x * (1 + w)]) * .5, at_, g)      # plates giving a little
    k = lp(space(k, ROOM, .9, .5, 0.), 3400, 2)[:, :n]
    y = at(a, -26.5) + at(f, -29.5) + at(steady(h), -26.) + at(steady(b), -30.5) + k * db(-16 - peak(k)); finish('boat_inside', around(y, lambda x: hp(x, 40, 2)), ['fan_hotel', 'synth'], kbps=64, note='inside Lantern: air, a hum in D, a faint pump')

def boat_engine():
    """Two electric motors that are never quite in step, their gears, and the slow wash of the propellers. Made to be played between 0.6 and 1.4 times its speed."""
    T = 9 * LAP; n = secs(T); t = tt(n); rng = np.random.default_rng(403); y = np.zeros((2, n)); step = 1 / LAP; tone = lambda f, p=0.: np.sin(2 * np.pi * grid(f) * t + p); noise = lambda sl, lo: ring(coloured(secs(T + 1.5), rng, sl, 2, lo), T)
    for side, f0 in ((-1, grid(58.55)), (1, grid(58.55) + step)):
        s = np.zeros(n)
        for h, g in ((1, .8), (2, 1.), (3, .42), (4, .55), (5, .2), (6, .4), (8, .16), (10, .1), (12, .13), (16, .05), (18, .045)): s += g * np.sin(2 * np.pi * f0 * h * t + rng.uniform(0, 6) + .10 * h ** .5 * tone(9.87, side)) * (1 + .10 * np.sin(2 * np.pi * (2 + h % 3) * t / T + h))
        s += .07 * np.sin(2 * np.pi * grid(702.6) * t + .5 * np.sin(2 * np.pi * f0 * t)) + .022 * np.sin(2 * np.pi * grid(1405.3) * t + 1. * np.sin(2 * np.pi * f0 * t) + side); c = side * .45; y += np.stack([s * (1 - c), s * (1 + c)]) * (.5 if side < 0 else .3)
    y = around(y, lambda x: lp(eq(x, ('peak', 230, 2.5, .8)), 1500, 1)); w = around(noise(-4., 60), lambda x: bp(x, 90, 1100, 1)) * (1 + .34 * tone(9.87) + .2 * tone(3.29, 1)) * db(.8 * np.sin(2 * np.pi * 2 * t / T))      # blades passing
    g = around(noise(-1., 20), lambda x: bp(x, 620, 2400, 1)) * (1 + .5 * tone(58.55))                                                                                                                                       # brushes and gear teeth, only a breath of them
    finish('boat_engine', around(at(steady(y), -24.) + at(w, -28.5) + at(g, -40), lambda x: hp(x, 32, 2)), ['synth'], kbps=64, note='electric drive at half speed; pitch it 0.6 to 1.4')

def pool():
    """The open pool in the floor: small water against steel plates, a glug under the rim, once in a while a drip."""
    T = 12 * LAP; n = secs(T); rng = np.random.default_rng(404); well = hall((.9, .75, .4), .001, 405, .003, 7000, 9, .02); q = np.zeros(secs(.5)); q[0] = 1; tube = eq(q, ('peak', 148, 9, 7.), ('peak', 312, 7, 7.), ('peak', 505, 5, 8.), ('peak', 890, 4, 8.))
    def laps(x): x = eq(hp(x, 190, 3), ('peak', 1160, -16, 9.), ('high', 5200, -3)); x = limit(x * db(-14 - peak(x)), -25., .004, .06); return np.stack([signal.fftconvolve(v, tube)[:len(v)] for v in x])
    a = round_seg('canoes', 205., T, laps); b = round_seg('sea_stern', 96., T, lambda x: eq(hp(x, 320, 2), ('peak', 5700, -12, 3.), ('peak', 10300, -9, 3.), ('high', 3000, -4)))                                            # laps under a landing stage, wash along a hull
    c = np.zeros(n)
    for t0, i, r, g in ((3.1, 1, .8, .5), (6.4, 3, .72, .35), (9.7, 2, .85, .42), (13.2, 1, .66, .4), (15.6, 3, .9, .3)): x = src('water_pack', member=f'/bubble_0{i}.ogg'); x = speed(hp(x / np.abs(x).max(), 90, 2), r); place(c, fade(x, .01, .15), t0, g)                                     # glugs where the swell meets the rim
    for t0, f in ((5.35, 1480), (11.55, 1710), (12.02, 1390), (16.4, 1620)): u = tt(secs(.16)); place(c, fade(np.sin(2 * np.pi * np.cumsum(f * (1 + .22 * u / .1)) / SR) * np.exp(-u / .022), .001, .05), t0, .16)                                                                             # drips
    d = conv(lp(c, 4200, 1), well, 0.)[:, :n]; y = at(a, -24.5) + at(b, -30) + at(d, -30.5) + at(lp(c, 3000, 1), -33); y = around(y, lambda x: space(x, well, .22, 1., 0.)[:, :x.shape[1]])
    finish('pool', around(y, lambda x: hp(x, 70, 2)), ['canoes', 'sea_stern', 'water_pack', 'synth'], kbps=80, note='water moving in the floor pool')

# ---------------------------------------------------------------- the pool in the floor
def veil(x, pts):
    """the head goes under, or comes out: a low-pass that moves. pts: (seconds, cutoff in Hz)"""
    t, f = np.array(pts, float).T; c = np.exp(np.interp(tt(len(x)), t, np.log(f))); lo, mid = lp(x, 520, 2), lp(x, 1900, 2); a, b = np.clip((c - 520) / 1400, 0, 1), np.clip((c - 1900) / 7000, 0, 1) ** .5; return lo * (1 - a) + mid * a * (1 - b) + x * a * b
def gloop(f, dur, rng):
    """the hole in the water closing: one big slow bubble"""
    n = secs(dur); t = tt(n); return fade(np.sin(2 * np.pi * np.cumsum(f * (1 + .9 * (t / dur) ** 2)) / SR) * np.exp(-t / (dur * .34)), .02, dur * .4)
def pool_steps():
    rng = np.random.default_rng(411); q = (62., 3.); w = lambda t, d, r=1.: (lambda x: x / rms(x))(speed(pick('swim_noto', t, d * r, 190, None, 5, q, -14.), r)); m = lambda k, r=1.: (lambda x: x / rms(x))(speed(hp(src('water_pack', member=f'/{k}.ogg'), 110, 2), r)); X = []
    bub = lambda k, t0, d, r: (lambda x: fade(x / rms(x), .06, d * .5))(speed(lp(hp(src('vsco2', t0, d * r, member=f'Misc 1/{k}.wav'), 110, 3), 3000, 2), r))
    for a, b, c, f in ((w(68.86, .95), m('splash_04', .8), bub('bubbles4', .04, 1.7, .92), 96), (w(4.86, .9, .9), m('splash_08', .72), bub('bubbles2', .5, 1.6, .85), 84)):                      # feet first: slap, the water closes, breath and bubbles go up past the ears
        y = np.zeros(secs(2.05)); place(y, fade(a, .004, .5), 0., .95); place(y, fade(b, .003, .2), .01, .5); air = veil(y, [(0, 9000), (.14, 6000), (.3, 900), (2, 520)]); y = mono(space(air, ROOM, .3, 1., 0.))[:len(y)]; y = y * curve([(0, 0), (.25, 0), (.42, -7), (2.05, -12)], len(y), True, .03)
        place(y, gloop(f, .5, rng), .12, 1.9); place(y, c, .26, .55); X.append(fade(ease(y, 1.5, 7), .002, .7))
    put(names('pool_in', 2), X, 'pool', ['swim_noto', 'water_pack', 'vsco2', 'synth'], note='dropping out through the floor', lu=-18., lead=.012, kbps=64)
    X = []; rung = lambda f, g: fade(modes((f, f * 1.83, f * 2.71, f * 4.1), .22, .3, rng), .002, .1) * g
    for parts, clank in ((((101.42, 1.05, 0., .95, .92), (97.3, 1.6, .42, 1., 1.)), ((.5, 214, .5), (1.02, 238, .42))), (((84.5, .8, 0., .9, .9), (98.05, 1.55, .3, 1., .94)), ((.44, 226, .45), (.93, 204, .5)))):      # out of the water, up two rungs, dripping on the plates
        y = np.zeros(secs(2.5))
        for t, d, at_, g, r in parts: place(y, fade(w(t, d, r), .06, d * .55), at_, g)
        y = veil(y, [(0, 620), (.16, 900), (.34, 7000), (2.5, 9000)])
        for at_, f, g in clank: place(y, rung(f, g), at_, 1.2); place(y, soft_thump(88, .14, rng), at_, g)
        for at_ in np.sort(rng.uniform(1.1, 2.25, 7)): u = tt(secs(.12)); f = rng.uniform(1100, 2100); place(y, fade(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * u)) / SR) * np.exp(-u / .016), .001, .03), float(at_), rng.uniform(.15, .42))
        X.append(fade(ease(mono(space(y, ROOM, .34, 1., 0.))[:len(y)], 10, 7), .03, .9))
    put(names('pool_out', 2), X, 'pool', ['swim_noto', 'synth'], note='climbing out onto the deck, dripping', lu=-17., lead=.03, kbps=64)

# ---------------------------------------------------------------- deck, hull, hands
def plate(seed, lo=176., hi=3100., count=30, ring_=.34):
    """a thick deck plate on frames: many short, slightly doubled modes"""
    rng = np.random.default_rng(seed); n = secs(ring_ * 1.5); t = tt(n); y = np.zeros(n)
    for f in np.geomspace(lo, hi, count) * rng.uniform(.93, 1.07, count):
        for d in (1, 1 + rng.uniform(.004, .012)): y += np.sin(2 * np.pi * f * d * t + rng.uniform(0, 6)) * np.exp(-6.9 * t / (ring_ * (f / lo) ** -.4 * rng.uniform(.6, 1.2))) * (f / lo) ** -.12
    return y / np.sqrt((y ** 2).sum())
def step_metal():
    rng = np.random.default_rng(412); X = []
    for i, (k, r, seed, big, g) in enumerate((('owl_hard1', .86, 61, 6, .3), ('owl_hard2', .92, 62, 9, .22), ('owl_hard3', .82, 63, 10, .26), ('owl_hard4', .95, 64, 7, .2), ('owl_hard2', .78, 65, 11, .3))):      # rubber soles: a boot recording drives the plate, a little of a real plate under it
        x = src(k); e = np.abs(x); j = max(0, int(np.argmax(e > e.max() * .12)) - secs(.01)); x = lp(hp(speed(x[j:j + secs(.42)], r), 120, 3), 3200, 1)[:secs(.44)]; w = signal.fftconvolve(x, plate(seed))[:len(x)]
        h = lp(hp(src('vsco2', member=f'Misc 1/metal_hit{big}.wav'), 110, 2), 1700, 2); h = h[max(0, int(np.argmax(np.abs(h) > np.abs(h).max() * .2)) - 80):][:len(x)]; y = x / rms(x) * .55 + w / rms(w) * .85; place(y, h / rms(h), .004, g); y = mono(space(y, ROOM, .16, 1., 0.))[:len(x)]
        X.append(fade(eq(ease(y, 2.5, 9), ('high', 2800, -5)), .003, .2))
    put(names('step_metal', 5), X, 'step_metal', (['owl_hard1', 'vsco2', 'synth'], ['owl_hard2', 'vsco2', 'synth'], ['owl_hard3', 'vsco2', 'synth'], ['owl_hard4', 'vsco2', 'synth'], ['owl_hard2', 'vsco2', 'synth']), note='boots on a deck plate', lu=-23., lead=.008, kbps=80)

def slip(dur, pts, rng, soft=.5):
    """stick and slip: two steel edges letting go of each other 20 to 70 times a second, never quite evenly. pts: (seconds, times per second)"""
    n = secs(dur); r = curve(pts, n, smooth=.18); y = np.zeros(n + 400); ph = np.cumsum(r * (1 + .05 * wander(n, rng, 2.) + .02 * wander(n, rng, 11.))) / SR; k = np.flatnonzero(np.diff(np.floor(ph)) > 0); g = 1 + .3 * rng.standard_normal(len(k)); g[rng.random(len(k)) < .06] *= .2
    for i, v in zip(k, g): y[i:i + 60] += v * np.hanning(60) * (1 - np.arange(60) / 70)
    return lp(y[:n] - lp(y[:n], 18, 1), 900 / soft ** .5, 1)
def hull_groan():
    """depth leaning on an old hull: friction somewhere in the frames, the whole tube answering, now and then a plate that gives"""
    rng = np.random.default_rng(413); P = lambda t, d: pick('pontoon', t, d, 420, 5200, 4); J = lambda t, d: pick('jetty_tromso', t, d, 185, 6000, 5, (77.2, .8), -22.); X = []
    def groan(dur, slips, reals, seed, lo, pops=()):
        y = np.zeros(secs(dur))
        for t, d, pts, env, g in slips: z = slip(d, pts, rng); place(y, z / rms(z) * curve(env, len(z), True, .12), t, g)
        w = signal.fftconvolve(y, hull(seed, lo, 1500., 44, 1.7))[:len(y)]; y = w / rms(w) + .12 * y / rms(y)
        for x, r, t, g in reals: z = speed(x / rms(x), r); z = signal.fftconvolve(fade(z, .35 * len(z) / SR, .5 * len(z) / SR), hull(seed + 40, lo * 1.4, 1700., 34, .9)); place(y, fade(z / rms(z), .05, .5), t, g)                                                     # a real creak in the middle of it
        for t, f, g in pops: place(y, fade(modes((f, f * 1.52, f * 2.24, f * 3.1), .24, .6, rng), .004, .3), t, g)
        y = mono(space(y, ROOM, .28, 1., 0.))[:len(y)]; return fade(eq(limit(hp(y, 44, 2), peak(y) - 6, .006, .08), ('low', 110, -3), ('peak', 330, 3, .8), ('high', 1500, -5)), .22, dur * .32)
    X.append(groan(5., ((0., 4.8, [(0, 36), (1.2, 31), (2.4, 43), (3.3, 39), (4.8, 26)], [(0, -26), (.9, -4), (2.2, 0), (3.1, -5), (3.7, -2), (4.8, -30)], 1.),), ((P(34.28, .8), .34, 1.1, .4),), 81, 74.))
    X.append(groan(4.2, ((0., 1.5, [(0, 64), (.5, 58), (1.5, 45)], [(0, -22), (.35, 0), (1.5, -26)], 1.), (1.45, 2.4, [(0, 40), (1., 53), (2.4, 34)], [(0, -26), (.7, -3), (1.5, -5), (2.4, -32)], .9)), ((J(24.5, 1.1), .5, .1, .45), (P(35.42, .34), .3, 1.9, .3)), 82, 88.))
    X.append(groan(5.4, ((0., 5.2, [(0, 21), (1.6, 27), (3.4, 46), (3.9, 49), (4.3, 30), (5.2, 22)], [(0, -30), (1.6, -9), (3.3, 0), (3.95, -1), (4.4, -14), (5.2, -34)], 1.),), ((P(19.16, .36), .2, 1.7, .35),), 83, 66.))
    X.append(groan(4., ((1.05, 2.2, [(0, 52), (.8, 44), (2.2, 33)], [(0, -26), (.6, -4), (1.3, -7), (2.2, -34)], .8),), ((P(36.84, .34), .32, 1.2, .3),), 84, 80., ((.16, 112, 2.6), (.62, 127, 1.2), (3.05, 98, .9))))
    put(names('hull_groan', 4), X, 'hull', (['pontoon', 'synth'], ['jetty_tromso', 'pontoon', 'synth'], ['pontoon', 'synth'], ['pontoon', 'synth']), top=-5., note='the hull under pressure', kbps=48)

def switches():
    X = []
    for k, r in ((2, .8), (7, .74)):
        x = hp(src('clicks10', member=f'/click.{k}.ogg'), 140, 2); j = max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .2)) - secs(.006)); y = np.zeros(secs(.3)); place(y, speed(x[j:j + secs(.12)], r), 0); y = y / np.abs(y).max(); place(y, fade(modes((310, 640, 1180), .05, .1, np.random.default_rng(k)), .0006, .04), .004, .35)      # a toggle in a thin steel panel
        X.append(fade(eq(ease(mono(space(y, ROOM, .22, 1., 0.))[:len(y)], .6, 7), ('high', 4200, -5)), .0008, .14))
    put(names('switch', 2), X, 'switch', ['clicks10', 'synth'], note='toggle switch on a console', lu=-24., lead=.005, kbps=80)

def upgrade():
    from loops import ticks
    rng = np.random.default_rng(414); C = ticks(); y = np.zeros(secs(2.)); u = 0
    for a, n_, r in ((0., 9, 1.), (.47, 10, 1.05)):                                    # two pulls of the ratchet, the second one tighter
        for i in range(n_): c = speed(C[(u := u + 5) % len(C)][:900], r * (.92 + .012 * i)); place(y, fade(c, .0006, .008), a + .036 * i - .0004 * i * i, .75 + .06 * i)
    z = np.zeros(secs(2.)); t0 = .98; b = src('breaker', member='/switch on.wav'); b = hp(speed(b[max(0, int(np.argmax(np.abs(b) > np.abs(b).max() * .15)) - 100):][:secs(.4)], .72), 90, 2); m = hp(src('mechanical1', .34, .4), 120, 2)
    h = lp(hp(src('vsco2', member='Misc 1/metal_hit13.wav'), 60, 2), 1200, 1); h = h[max(0, int(np.argmax(np.abs(h) > np.abs(h).max() * .2)) - 60):][:secs(.8)]
    place(z, b / np.abs(b).max(), t0, .8); place(z, m / np.abs(m).max(), t0 + .004, .45); place(z, fade(h / np.abs(h).max(), .001, .4), t0 + .003, .6); place(z, soft_thump(68, .26, rng, .25), t0 + .002, .75)                  # home
    y = mono(space(y * .8 + z, ROOM, .32, 1., 0.))[:len(y)]; save('upgrade', fade(eq(ease(y, .8, 5), ('high', 5000, -4)), .001, .5) * db(-3 - peak(eq(ease(y, .8, 5), ('high', 5000, -4)))), 'boat', ['winding1', 'winding2', 'winds1', 'winds2', 'winds3', 'breaker', 'mechanical1', 'vsco2', 'synth'], note='workshop: ratchet, then it seats', kbps=80)

def tank_fill():
    """three seconds of air: the valve cracks open, the bottle's own note climbs as it fills, the valve closes"""
    rng = np.random.default_rng(415); T = 3.05; n = secs(T); t = tt(n); q = np.interp(t, [0, .04, .16, .5, 2.5, 2.68, 2.76, T], [0, .5, 1, .8, .72, .6, .08, 0]) ** 1.2; w = white(n, rng); y = bp(w, 700, 5200, 1) * .7
    f = np.linspace(560, 1120, 9); 
    for i, c in enumerate(f): g = np.clip(1 - np.abs(t / 2.7 * 8 - i), 0, 1); y += bp(w, c * .9, c * 1.1, 1) * 2.6 * g + bp(w, c * 2.72, c * 2.95, 1) * 1.1 * g                                                                                         # resonance of the bottle
    a = src('sfx2_pack', member='sfx100v2_air_01.ogg'); a = hp(a, 420, 2)[:n]; r = np.zeros(n); place(r, a / rms(a)); place(r, a[::-1] / rms(a), 1.2, .8); y = y / rms(y) + .5 * r / rms(r); y = y * q * (1 + .1 * wander(n, rng, 9)); y = lp(y, 5600, 2) + 0.
    for at_, fr, g in ((.0, (620, 1180, 2350), .35), (2.72, (540, 1010, 2100), .55)): place(y, fade(modes(fr, .06, .16, rng), .001, .05), at_, g * np.abs(y).max() * .8)
    y = mono(space(y, ROOM, .2, 1., 0.))[:n]; save('tank_fill', limit(fade(y, .008, .25) * db(-19.5 - moment(y)), -3.), 'boat', ['sfx2_pack', 'synth'], note='filling a tank', kbps=64)

def low_air():
    """the wrist computer: two soft notes, a falling third. Noticed, not feared."""
    y = np.zeros(secs(.62))
    for at_, f in ((0., 880.), (.17, 739.99)): u = tt(secs(.3)); x = (np.sin(2 * np.pi * f * u) + .22 * np.sin(4 * np.pi * f * u + .5) + .07 * np.sin(6 * np.pi * f * u)) * np.minimum(1, u / .012) * np.exp(-np.maximum(0, u - .075) / .055); place(y, fade(x, .004, .1), at_)
    y = lp(y, 3000, 1); save('low_air', fade(y, .001, .1) * db(-24 - moment(y)), 'boat', 'synth', note='air is getting low', kbps=64)

ALL = [boat_inside, boat_engine, pool, pool_steps, step_metal, hull_groan, switches, upgrade, tank_fill, low_air]
if __name__ == '__main__':
    import sys
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
