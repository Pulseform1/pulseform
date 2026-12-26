# Voices of the deep: whales, groaning metal, sonar, and the signature call of the abyss.
import numpy as np
from dsp import *
from foley import pick, put, names

def whale():
    a = pick('whale_song', 33.6, 7.3, 70, 1400, 3, (29.2, 1.4), -18.); a = fade(speed(a, .86), .15, 1.6)                    # three phrases of a humpback's song, a little slower
    x = hp(src('whale_samoa'), 120, 3); e = np.convolve(np.abs(hp(x, 1200, 3)), np.ones(400) / 400, 'same'); g = np.minimum(1, np.median(e) * 2.2 / (e + 1e-9)); g = np.convolve(g, np.ones(300) / 300, 'same')
    lo, hi = lp(x, 620, 4), x - lp(x, 620, 4); b = denoise(lo * (.35 + .65 * g) + hi * g ** 2, (lo * (.35 + .65 * g) + hi * g ** 2)[secs(5.15):secs(5.95)], -14.); b = fade(speed(b[secs(.02):secs(5.6)], .74), .12, 1.6)       # snapping shrimp held back, pitch lowered by a third
    r = hall((3.2, 2.4, .8), .03, 61, .12, 2500); X = [mono(space(x, r, .4, 1., 2.)) for x in (a, b)]; put(names('whale', 2), [fade(x, .1, 2.2) for x in X], 'whale', ('whale_song', 'whale_samoa'), note='humpback whale')

def hull(seed, lo=82., hi=1900., count=46, ring=2.2):
    """impulse response of a big steel shell: many slightly detuned pairs of plate modes"""
    rng = np.random.default_rng(seed); n = secs(ring * 1.6); t = tt(n); y = np.zeros(n)
    for f in np.geomspace(lo, hi, count) * rng.uniform(.94, 1.06, count):
        T = ring * (f / lo) ** -.38 * rng.uniform(.6, 1.2)
        for d in (1, 1 + rng.uniform(.002, .006)): y += np.sin(2 * np.pi * f * d * t + rng.uniform(0, 6)) * np.exp(-6.9 * t / T) * (f / lo) ** -.25
    return y / np.sqrt((y ** 2).sum())
def metal_groan():
    J = lambda t, d: pick('jetty_tromso', t, d, 185, 7000, 5, (77.2, .8), -22.); X = []
    for parts, seed, d in ((((J(78.95, 2.), .4, 0., 1.),), 71, 6.2), (((J(37.65, 2.3), .5, 0., .8), (J(83.45, 1.3), .34, 2.1, 1.)), 72, 6.8)):      # a creaking jetty, lowered more than an octave and rung through a steel shell
        y = np.zeros(secs(d))
        for x, r, t, g in parts: s = speed(x, r); place(y, fade(s / np.abs(s).max(), .35, len(s) / SR * .4), t, g)
        w = signal.fftconvolve(y, hull(seed))[:len(y)]; y = y / rms(y) * .45 + w / rms(w) * .8; X.append(fade(eq(ease_in(hp(y, 48, 2)), ('low', 130, -5), ('high', 1500, -3)), .12, 2.4))
    put(names('metal_groan', 2), X, 'metal', ['jetty_tromso', 'synth'], note='a wreck settling')
def ease_in(x): return limit(x, peak(x) - 5, .006, .08)

def sonar_ping():
    n = secs(4.4); t = tt(n); f = 1046 * (1 - .012 * np.minimum(1, t / .5)); ph = 2 * np.pi * np.cumsum(f) / SR; e = np.minimum(1, t / .006) * (np.exp(-t / .16) + .16 * np.exp(-t / .75))
    y = (np.sin(ph) + .16 * np.sin(2 * ph + .5) + .05 * np.sin(3.01 * ph)) * e; r = hall((3.6, 3.2, 1.6), .03, 73, .02, 3800); w = mono(conv(y, r))[:n]; back = np.roll(lp(y, 1300, 2), secs(1.62)); back[:secs(1.62)] = 0
    y = y + w * .5 * rms(y) / rms(w) + .055 * back + .035 * np.roll(back, secs(.23)); save('sonar_ping', fade(hp(y, 300, 2), .001, 2.) * db(-3 - peak(hp(y, 300, 2))), 'metal', 'synth', note='one ping, water answering, a faint echo')

def deep_call():
    """The signature sound. An imagined animal of impossible size: two slow syllables, a long climb that falters like a breath and a higher answer that sinks away.
    Built as a voice: a throat tone of 20 to 55 Hz with moving mouth resonances, rough period doubling when it strains, a second thin voice sliding against the first, breath, and miles of water."""
    T = 11.6; n = secs(T); t = tt(n); rng = np.random.default_rng(1997 + 41)
    f0 = curve([(0, 23), (1.0, 25), (2.6, 35), (3.7, 43.5), (4.4, 45), (5.0, 37), (5.45, 28.5), (5.9, 31), (6.9, 49), (7.6, 54), (8.2, 51), (9.2, 37), (10.4, 26), (T, 21)], n, smooth=.16) * (1 + .013 * wander(n, rng, .8) + .004 * wander(n, rng, 6.))
    ph = 2 * np.pi * np.cumsum(f0) / SR; amp = curve([(0, -60), (.35, -34), (1.4, -13), (2.8, -4), (4.0, 0), (4.7, -5), (5.4, -17), (5.75, -15), (6.7, -3), (7.6, 1), (8.5, -4), (9.5, -13), (10.5, -28), (T, -60)], n, True, .12)
    strain = curve([(0, 0), (2.4, .05), (3.6, .55), (4.5, .75), (5.2, .25), (6.3, .3), (7.3, .9), (8.2, .6), (9.3, .15), (T, 0)], n, smooth=.2)                # how hard the voice is pushed
    F = [(curve([(0, 74), (3.9, 128), (5.4, 88), (7.6, 150), (10.5, 78), (T, 72)], n, smooth=.3), .34, 1.), (curve([(0, 175), (3.9, 262), (5.4, 200), (7.6, 318), (10.5, 176), (T, 170)], n, smooth=.3), .2, .62), (curve([(0, 380), (3.9, 455), (5.4, 400), (7.6, 540), (T, 360)], n, smooth=.3), .16, .3)]     # mouth: (centre, width in octaves/2, strength)
    def mouth(f): L = np.log2(np.maximum(f, 1)); return .12 + 1.5 * np.exp(-.5 * ((L - 5.35) / .62) ** 2) + sum(g * np.exp(-.5 * ((L - np.log2(c)) / w) ** 2) for c, w, g in F)     # the first term is the chest, around 40 Hz
    y = np.zeros(n)
    for h in range(1, 25):
        f = f0 * h; g = h ** -.62 * (1 + .85 * (h == 1)) * mouth(f) * np.clip((900 - f) / 300, 0, 1) * (1 + .22 * wander(n, rng, 3.5)); y += g * np.sin(h * ph + rng.uniform(0, 6) + .35 * wander(n, rng, 1.5))
        k = h - .5; f = f0 * k; g = .75 * strain * h ** -.6 * mouth(f) * np.clip((700 - f) / 300, 0, 1) * (1 + .4 * wander(n, rng, 5.)); y += g * np.sin(k * ph + rng.uniform(0, 6) + .5 * wander(n, rng, 2.))      # half-steps between the harmonics: the throat doubling its period
    v = curve([(0, 150), (2.9, 158), (4.2, 139), (5.6, 126), (7.0, 171), (8.0, 163), (9.4, 124), (T, 104)], n, smooth=.3) * (1 + .012 * wander(n, rng, 1.2) + .006 * np.sin(2 * np.pi * 5.3 * t)); pv = 2 * np.pi * np.cumsum(v) / SR            # second, thinner voice, drifting against the first
    y += (np.sin(pv) + .5 * np.sin(2 * pv + 1) + .22 * np.sin(3 * pv + 2)) * curve([(0, -60), (1.8, -44), (3.4, -19), (4.6, -17), (5.5, -30), (6.8, -16), (8.2, -14), (9.6, -26), (T, -60)], n, True, .2) * (1 + .3 * wander(n, rng, 4.))
    b = coloured(n, rng, -4.); b = bp(b, 70, 620, 1) * (.45 + .55 * np.clip(np.sin(ph), 0, 1) ** 2) * curve([(0, -34), (.9, -21), (2.5, -25), (4.4, -22), (5.4, -15), (6.1, -21), (7.6, -20), (9.6, -24), (T, -50)], n, True, .15); y = y * amp + b * .8 * np.maximum(amp, .05)
    y = drive(y / np.abs(y).max() * .9, 1.7); d = lp(eq(hp(y, 17, 2), ('peak', 240, 4, .6)), 1100, 1); far = hall((8.5, 5., 1.4), .11, 81, .35, 1300, 0); w = mono(conv(d, far))[:n]; e1 = np.roll(lp(d, 300, 2), secs(1.55)); e1[:secs(1.55)] = 0
    y = d / rms(d) + .62 * w / rms(w) + .17 * e1 / rms(e1); y = eq(y, ('peak', 250, 4.5, .6), ('peak', 480, 3, .8)); y = fade(y, .5, 1.9); save('deep_call', y * db(-3 - peak(y)), 'deep_call', 'synth', note='signature sound; original synthesis')

ALL = [whale, metal_groan, sonar_ping, deep_call]
if __name__ == '__main__':
    import sys
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
