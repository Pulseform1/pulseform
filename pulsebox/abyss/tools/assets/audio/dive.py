# Outside the boat: the places, the scooter, and everything the diver carries (regulator, camera, strobe).
import numpy as np
from dsp import *
from loops import at, around, finish, ring, round_seg
from foley import pick, put, names, ease

SEA = hall((2.6, 1.9, .55), .012, 421, .05, 3200, 7, .12)            # open water: things fade, nothing rings

# ---------------------------------------------------------------- loops (rings, like those of the boat)
def reef():
    """A healthy reef never stops crackling: thousands of snapping shrimp, damselfish grumbling over their gardens, once a grouper far off."""
    T = 13 * LAP; n = secs(T); rng = np.random.default_rng(422); snaps = lambda x, lo, by: limit(hp(x, lo, 2) * db(-6 - peak(hp(x, lo, 2))), by, .001, .02)
    a = np.stack([round_seg('shrimp_kalk', t0, T, lambda x: lp(eq(snaps(x, 1700, -27), ('high', 4600, -11), ('peak', 2500, 4, .8)), 5600, 1), 1) for t0 in (64., 96.)])                                                # near crackle, a different patch in each ear
    room = hall((.8, .6, .4), .004, 423, .02, 6000); b = round_seg('reef_grays', 4.2, T, lambda x: conv(lp(eq(snaps(x, 1500, -26), ('high', 4200, -12)), 5000, 1), room, 0.), 1)                                          # the far carpet of it
    hush = src('reef_samoa', 21.2, 1.4)
    def grumble(x): x = hp(denoise(x, hush, -18.), 170, 2); return conv(lp(limit(x * db(-8 - peak(x)), -22, .003, .05), 1000, 2), SEA, 0.)
    c = round_seg('reef_samoa', 1.2, T, grumble, 1); d = np.zeros(n + SR * 4)                                                                                                                                              # damselfish
    for k, t0, dur, at_, g in (('grouper', 2.75, 1.7, 5.4, 1.), ('toadfish', 1.36, .62, 11.9, .5), ('grouper', 21.0, 1.5, 14.6, .8)): x = pick(k, t0, dur, 60, 700, 2); place(d, fade(x / np.abs(x).max(), .03, .3), at_, g)                         # and somebody bigger
    d = conv(d, SEA, 0.)[:, :n]; w = around(ring(coloured(secs(T + 1.5), rng, -5., 2, 45), T), lambda x: lp(x, 260, 1)) * db(1.6 * np.sin(2 * np.pi * 2 * tt(n) / T))
    finish('reef', at(a, -24.5) + at(b, -27.5) + at(c, -34) + at(d, -37) + at(w, -36.5), ['shrimp_kalk', 'reef_grays', 'reef_samoa', 'grouper', 'toadfish', 'synth'], kbps=80, note='living reef, soft')

def kelp():
    """Under the canopy: the swell leans on the stems, holds, lets go."""
    T = 15 * LAP; n = secs(T); t = tt(n); rng = np.random.default_rng(424); s = lambda lag: (.5 - .5 * np.cos(2 * np.pi * 2 * (t - lag) / T)) ** 1.25; w = ring(coloured(secs(T + 1.5), rng, -3.6, 2, 45), T); f = lambda c, k: around(w[c], k)
    y = np.stack([f(c, lambda x: lp(x, 95, 2)) * (.55 + .45 * s(lag)) + 1.5 * f(c, lambda x: bp(x, 95, 300, 1)) * (.18 + .82 * s(lag)) + 1.3 * f(c, lambda x: bp(x, 300, 900, 1)) * (.06 + .94 * s(lag + .5) ** 1.6) for c, lag in ((0, 0.), (1, .9))])     # the push comes from the left and opens up as it passes
    r = round_seg('shore_far', 20., T, lambda x: lp(hp(x, 60, 2), 480, 3)); k = np.zeros((2, n + SR * 4)); hold = T / 4
    for k0, t0, dur, sp, at_, g, pan_ in (('pontoon', 34.28, .78, .36, hold - .9, 1., -.5), ('pontoon', 19.18, .32, .3, hold + 1.9, .55, .3), ('rope_caletta', 14.72, .7, .42, hold + 4.2, .5, .6), ('pontoon', 35.42, .34, .33, 3 * hold - .5, .8, .5), ('rope_caletta', 137.7, 1.1, .5, 3 * hold + 1.6, .55, -.3)):
        x = pick(k0, t0, dur, 380, 5200, 3); x = fade(speed(x / np.abs(x).max(), sp), .12, dur / sp * .5); place(k, np.stack([x * (1 - pan_), x * (1 + pan_)]) * .5, float(at_), g)                                                               # stems and holdfasts, pitched down until they are as thick as an arm
    k = lp(k[:, :n], 850, 2); k = k + .8 * conv(k, SEA, 0.)[:, :n]; c = round_seg('shrimp_kalk', 120., T, lambda x: conv(lp(limit(hp(x, 1800, 2) * db(-6 - peak(x)), -26, .001, .02), 3000, 2), SEA, 0.), 1)
    finish('kelp', at(y, -24) + at(r, -31) + at(k, -31.5) + at(c, -42), ['shore_far', 'pontoon', 'rope_caletta', 'shrimp_kalk', 'synth'], kbps=64, note='kelp forest: slow swell, creaking stems')

def deep():
    """Next to nothing. Pressure, and very far below something that moves once."""
    T = 16 * LAP; n = secs(T); t = tt(n); rng = np.random.default_rng(425); far = hall((8., 5., 1.), .08, 426, .5, 900, 0); sway = lambda k, p=0.: np.sin(2 * np.pi * k * t / T + p); noise = lambda sl, lo, f: around(ring(coloured(secs(T + 1.5), rng, sl, 2, lo), T), f)
    a = noise(-5.5, 26, lambda x: lp(hp(x, 27, 2), 120, 2)) * db(1.8 * sway(1) + 1.2 * sway(3, 2)); b = noise(-3., 20, lambda x: bp(x, 130, 430, 1)) * db(2.4 * sway(2, 1) + 1.2 * sway(5))
    d = 6.5; u = tt(secs(d)); f = 47 - 9 * (u / d) ** 1.4 + .5 * wander(len(u), rng, .7); ph = 2 * np.pi * np.cumsum(f) / SR; x = sum(g * np.sin(h * ph + h) for h, g in ((1, 1.), (2, .7), (3, .42), (4, .3), (5, .14), (6, .08))) * np.sin(np.pi * u / d) ** 1.6 * (1 + .25 * wander(len(u), rng, 1.5))
    z = np.zeros((2, n)); w = conv(x, far)
    for j in range(0, w.shape[1], n): v = w[:, j:j + n]; z[:, :v.shape[1]] += v                                                                                                                                             # its long tail runs round the loop
    z = np.roll(z, secs(7.4), 1); h = noise(-2., 20, lambda x: bp(x, 1500, 4200, 1))
    finish('deep', at(a, -28.5) + at(b, -27) + at(z, -25) + at(h, -50), ['synth'], kbps=64, note='the plain at the bottom: pressure, one far movement')

def scooter():
    """A small electric motor in water, close to the chest: a real one lowered to a purr, with the wash of its propeller."""
    T = 8 * LAP; n = secs(T); t = tt(n); rng = np.random.default_rng(427); tone = lambda f, p=0.: np.sin(2 * np.pi * grid(f) * t + p)
    a = np.stack([ring(lp(eq(speed(hp(src('motor_electric', t0, 6.6), 500, 2), .44), ('peak', 820, -5, 1.)), 2100, 1)[secs(.1):], T) for t0 in (12., 27.)]); f0 = grid(103.3)
    s = sum(g * np.sin(2 * np.pi * f0 * h * t + rng.uniform(0, 6) + .16 * tone(11.8)) * (1 + .12 * np.sin(2 * np.pi * (1 + h % 3) * t / T + h)) for h, g in ((1, 1.), (2, .75), (3, .5), (4, .22), (6, .2), (8, .06), (12, .05))) * (1 + .10 * tone(35.5))
    w = around(ring(coloured(secs(T + 1.5), rng, -2.6, 2, 80), T), lambda x: bp(x, 180, 1500, 1)) * (1 + .38 * tone(35.5) + .15 * tone(11.8, 1))
    finish('scooter', around(at(a, -28.5) + at(steady(wide(s)), -25.5) + at(w, -28.5), lambda x: hp(x, 60, 2)), ['motor_electric', 'synth'], kbps=64, note='dive scooter; pitch follows speed')

def vents():
    """The Chimneys: the roar of a real fumarole heard through water, the slow breath of a hot spring under it, hiss on top."""
    T = 10 * LAP; n = secs(T); t = tt(n); rng = np.random.default_rng(428); a = np.stack([round_seg('fumarole', t0, T, lambda x: lp(eq(hp(x, 60, 2), ('high', 2400, -3), ('peak', 300, 2, .8)), 3800, 1), 1) for t0 in (6.2, 19.9)])
    b = np.stack([round_seg('dragon_spring', t0, T, lambda x: limit(lp(hp(x, 34, 2), 330, 2) * db(-6 - peak(lp(hp(x, 34, 2), 330, 2))), -11, .02, .2), 1) for t0 in (30.5, 49.)]); b = b * .75 + b[::-1] * .25
    h = around(ring(coloured(secs(T + 1.5), rng, -1.5, 2), T), lambda x: bp(x, 1900, 5200, 1)) * db(2.2 * np.sin(2 * np.pi * 3 * t / T) + 1.4 * np.sin(2 * np.pi * 8 * t / T + 1))
    finish('vents', at(a, -24.) + at(b, -28.) + at(h, -36.), ['fumarole', 'dragon_spring', 'synth'], kbps=80, note='hot vents: rumble and hiss')

# ---------------------------------------------------------------- the diver. These play all the time: soft edges, nothing above 6 kHz that insists
def draw(dur, rng, size=1., hurry=0.):
    """air through a demand valve: the flow opens with a flutter, runs through mouthpiece and hose, closes"""
    n = secs(dur + .1); t = tt(n); q = np.interp(t, [0, .05, .16 - .06 * hurry, dur * .55, dur * .86, dur, dur + .1], [0, .5, 1, .86, .5, .08, 0]); k = secs(.05); q = np.convolve(np.pad(q, k, mode='edge'), np.hanning(k) / np.hanning(k).sum(), 'same')[k:-k]
    w = white(n, rng); m = q ** 1.3; vowel = lambda a, b, c: reson(w, a * size, 4.5) * 3.4 + reson(w, b * size, 5.) * 2.3 + reson(w, c * size, 6.) * 1.2
    y = bp(w, 1300, 4000, 1) * .45 + vowel(560, 1290, 2500) * (1 - m) + vowel(690, 1650, 2950) * m      # the hollow colour of mouth and hose climbs with the flow
    y = y * q ** 1.6 * (1 + .14 * wander(n, rng, 13)) * (1 + .4 * np.exp(-t / .06) * np.sin(2 * np.pi * 29 * t))
    y += lp(white(n, rng), 340, 2) * q * .7; c = tt(secs(.03)); place(y, np.sin(2 * np.pi * 1750 * c) * np.exp(-c / .004) * .5, .012); return fade(lp(hp(y, 160, 2), 4800, 2), .02, .08)
def inhale(dur, rng, size, t0, d, hurry=0.):
    """the valve, and behind it a real breath slowed to fit: that is what makes it somebody"""
    a = draw(dur, rng, size, hurry); r = d / dur; x = fade(eq(speed(pick('owl_gasp', t0, d, 330, 11000, 3, (.55, .5), -20.), r), ('peak', 1450 * r, -6, 3.)), .06 * dur, .25 * dur); y = np.zeros(len(a)); place(y, x / rms(x), .02)
    e = np.sqrt(np.maximum(uniform_filter1d(a ** 2, secs(.08)), 0)); return fade(lp(a / rms(a) * .62 + y * np.minimum(1, e / e.max() * 1.6) * .6, 5200, 2), .015, .1 * dur)
def reson(x, f, q): return bp(x, f * (1 - .5 / q), f * (1 + .5 / q), 1)
def bubbling(k, t0, dur, r, rng, hold=.45):
    """breath let go under water: recorded bubbles, big ones first, a few stragglers"""
    m = f'Misc 1/{k}.wav'; x = src('vsco2', member=m); x = hp(lp(x, 3400, 2), 115, 3); x = speed(x[secs(t0):secs(t0 + dur * r)], r); f = src('water_pack', rng.uniform(.3, 4.), dur + .1, member='/loop_bubbles_02.ogg'); f = lp(hp(f, 260, 2), 2600, 2)[:len(x)]
    n = len(x); t = tt(n); e = np.interp(t, [0, .07, hold, dur], [0, 1, .8, 0]) ** 1.3; y = x / rms(x) + .32 * f / rms(f); y = y * e; y += lp(hp(white(n, rng), 140, 2), 620, 2) * np.exp(-t / .13) * np.minimum(1, t / .03) * 1.1 * rms(y); return fade(y, .015, dur * .3)
def breath():
    rng = np.random.default_rng(431)
    put(names('breath_in', 3), [inhale(*a) for a in ((1.12, rng, 1., 3.86, .56), (1.28, rng, .93, 1.2, .54), (1.0, rng, 1.07, 2.62, .42))], 'breath', ['owl_gasp', 'synth'], note='regulator, a calm breath in', lu=-20.5, lead=.02, kbps=64)
    put(names('breath_out', 3), [ease(bubbling(*a, rng), 12, 6) for a in (('bubbles4', .04, 1.75, 1.), ('bubbles2', .02, 1.95, 1.08), ('bubbles4', .5, 1.55, .86))], 'breath', ['vsco2', 'water_pack', 'synth'], note='bubbles out', lu=-20.5, lead=.02, kbps=56)
    X = []
    for d1, z, k, t0, r, b in ((.42, 1.14, 'bubbles4', .06, 1.3, 2.0), (.36, 1.2, 'bubbles2', .1, 1.35, 2.62)): i = inhale(d1, rng, z, b, .3, 1.); o = ease(bubbling(k, t0, .72, r, rng, .2), 8, 6); y = np.zeros(secs(1.25)); place(y, i / rms(i), 0., .95); place(y, o / rms(o), d1 + .07, .85); X.append(fade(y, .01, .2))
    put(names('breath_fast', 2), X, 'breath', ['owl_gasp', 'vsco2', 'water_pack', 'synth'], note='short of air: quick in, quick out', lu=-19.5, lead=.015, kbps=64)

def camera():
    rng = np.random.default_rng(432); c = tt(secs(.16)); box = sum(np.sin(2 * np.pi * f * c + p) * np.exp(-6.9 * c / d) * g for f, d, g, p in ((236, .11, 1., 0), (402, .09, .8, 1), (655, .07, .7, 2), (1010, .05, .5, 3), (1560, .035, .35, 4), (2380, .025, .2, 5))); X = []       # the housing: a small aluminium box in water
    for t0, r in ((1.862, .94), (4.396, .87)):
        x = speed(src('shutter_e1', t0, .33), r); x = x * curve([(0, 0), (.085, 0), (.13, -5), (.36, -9)], len(x), True, .01); w = signal.fftconvolve(hp(x, 120, 2), box)[:len(x)]; y = lp(hp(x, 180, 2), 5200, 1); y = y / rms(y) * .5 + w / rms(w) * .8
        X.append(fade(eq(ease(y, .6, 9), ('high', 4500, -5)), .001, .12))
    put(names('shutter', 2), X, 'camera', ['shutter_e1', 'synth'], note='mirror and curtain inside a housing', lu=-18.5, lead=.006, kbps=80)
    n = secs(1.35); t = tt(n); f = 1750 * (2.75 ** (1 - np.exp(-t / .42))) * (1 + .003 * np.sin(2 * np.pi * 31 * t)); ph = 2 * np.pi * np.cumsum(f) / SR; y = (np.sin(ph) + .16 * np.sin(2 * ph + 1) + .05 * np.sin(3 * ph)) * curve([(0, 0), (.05, .5), (.5, 1.), (.85, .7), (1.35, 0)], n, smooth=.05); w = signal.fftconvolve(y, box)[:n]
    y = lp(y + .5 * w / rms(w) * rms(y), 5200, 1); place(y, signal.fftconvolve(white(60, rng), box)[:secs(.12)] * .02, .0); y = fade(y, .004, .45); save('strobe', y * db(-24 - moment(y)), 'camera', 'synth', note='the strobe charging', kbps=48)
    y = np.zeros(secs(.2))
    for at_, z, g in ((0., 1., .8), (.066, 1.12, 1.)): u = tt(secs(.05)); x = sum(np.sin(2 * np.pi * q * z * u + i) * np.exp(-u / d) * a for i, (q, d, a) in enumerate(((1480, .006, 1.), (2310, .0045, .6), (3650, .003, .3), (520, .008, .5)))); place(y, fade(x, .0006, .01), at_, g)
    save('focus', fade(lp(y, 5000, 1), .0005, .03) * db(-8 - peak(y)), 'camera', 'synth', note='focus found')

ALL = [reef, kelp, deep, scooter, vents, breath, camera]
if __name__ == '__main__':
    import sys
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
