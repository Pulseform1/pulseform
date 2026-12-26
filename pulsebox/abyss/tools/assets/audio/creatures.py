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

def dolphin():
    """whistles and a burst of clicks, slowed by a third so they sing instead of pierce"""
    r = hall((1.7, 1.4, .7), .008, 441, .02, 7000, 7, .08); q = lambda k, t, d, h: lp(pick(k, t, d, 3300, None, 6, h, -24.), 15500, 6); X = []
    a = speed(q('dolphin_spotted', 2.28, 1.74, (2.04, .24)), .65); X.append(a)
    b = speed(q('dolphin_beaked', 1.76, 1.5, (1.2, .5)), .64); c = hp(src('dolphin_beaked', 7.735, .05), 1500, 3); c = fade(speed(c, .8), .001, .02); y = np.zeros(secs(2.95)); place(y, b / np.abs(b).max(), .55, 1.); u = 0.
    while u < .62: place(y, c / np.abs(c).max(), float(u), .16 + .22 * np.sin(np.pi * u / .62)); u += 1 / (16 + 74 * (u / .62) ** 1.5)                    # looking at you with sound first
    X.append(y); d = q('dolphin_bottlenose', 1.24, 1.6, (.95, .25)); d = denoise(d, q('dolphin_bottlenose', .62, .5, (.95, .25)), -16., over=1.6); d = speed(d, .66); w = curve([(0, 1), (.24, 1), (.36, 0), (3, 0)], len(d)); d = d * w + hp(d, 4100, 6) * (1 - w);        # the hydrophone's own faint tones lie under the whistles
    d = d * curve([(0, -7), (.18, -7), (.27, 0), (2.5, 0)], len(d), True, .03); X.append(d)
    put(names('dolphin', 3), [fade(mono(space(lp(eq(limit(x, peak(x) - 5, .002, .04), ('high', 7000, -5)), 9500, 1), r, .5, 1., .9)), .02, .9) for x in X], 'dolphin', ('dolphin_spotted', 'dolphin_beaked', 'dolphin_bottlenose'), top=-5., lu=-16., note='dolphins, slowed a little', kbps=64)

def whale_song():
    """a humpback, kilometres off: recorded phrases, lowered and left to the water"""
    far = hall((3.8, 4.2, 1.1), .07, 442, .2, 1500, 0); W = lambda t, d: denoise(hp(src('whale_song', t, d), 95, 4), hp(src('whale_song', 29.2, 1.4), 95, 4), -20.); X = []
    for parts in (((46.85, 2.5, .84, 0., 1.), (49.25, .95, .84, 3.05, .6), (50.75, 2.75, .8, 4.25, .95)), ((12.95, 2.5, .8, 0., .9), (17.25, 1.95, .74, 3.3, 1.)), ((31.0, 1.9, .72, 0., .85), (38.6, 1.95, .7, 2.75, 1.), (43.6, 1.8, .72, 5.55, .7))):
        y = np.zeros(secs(10.5))
        for t, d, r, at_, g in parts: x = speed(W(t, d), r); place(y, fade(x / rms(x), .14, .5), float(at_), g)
        y = y[:np.flatnonzero(np.abs(y) > 0)[-1]]; y = lp(eq(hp(limit(y, peak(y) - 7, .01, .1), 125, 3), ('low', 210, -5), ('peak', 460, 3, .8)), 1250, 1); w = mono(conv(y, far, 3.)); y = np.pad(y, (0, len(w) - len(y))); X.append(fade(y + .62 * w / rms(w) * rms(y), .3, 3.))
    put(names('whale_song', 3), [x[:secs(9.6)] * curve([(0, 0), (7.6, 0), (9.6, -40)], min(len(x), secs(9.6)), True, .3) for x in X], 'whale_song', 'whale_song', top=-4., note='humpback whale, far away', kbps=48)

def school():
    """hundreds of small bodies turning in the same instant"""
    rng = np.random.default_rng(443); X = []
    for dur, mid, seed, t0 in ((2.1, .72, 1, 1.38), (2.5, .95, 2, 5.2)):
        n = secs(dur); t = tt(n); e = np.where(t < mid, np.exp(-((t - mid) / (.34 * mid)) ** 2), np.exp(-((t - mid) / (.44 * (dur - mid))) ** 2)); w = white(n, rng); lo, hi = bp(w, 160, 480, 1), bp(w, 480, 1500, 1); y = (lo * .9 + hi * 1.1 * e) * e ** 1.2      # water pushed aside, brightest in the turn
        k = np.zeros(n + SR)
        for _ in range(900):
            at_ = float(np.clip(rng.choice([rng.normal(mid, .15 * dur), rng.normal(mid * .92, .07 * dur)]), .02, dur - .1)); d = secs(rng.uniform(.008, .03)); f = 480 * 2 ** rng.uniform(0, 2.2); u = np.arange(d) / SR; z = np.sin(2 * np.pi * f * u + np.cumsum(rng.standard_normal(d)) * .22) * np.hanning(d); place(k, z, at_, np.exp(rng.normal(-1.2, .6)) * e[secs(at_)] ** 1.3)      # tail flicks: grains of moving water
        o = pick('row_vartio', t0, 1.1, 300, 9000, 4, (6.9, .7), -14.); o = lp(speed(o / rms(o), .52), 1500, 1); r = np.zeros(n); place(r, fade(o, .3, .7), max(0., mid - .55)); y = y / rms(y) + .55 * k[:n] / rms(k[:n]) + .55 * r / rms(r)
        X.append(fade(lp(hp(y, 130, 2), 3200, 1), .12, .5))
    put(names('school', 2), [ease_in(x) for x in X], 'school', ['row_vartio', 'synth'], top=-6., note='a school of fish turning as one', kbps=64)

def giant(T, pitch, loud, mouth, rng, sub_=.5):
    """a calm voice of impossible size. pitch: (seconds, Hz) of the throat; mouth: (seconds, Hz) of the one resonance that wanders over the overtones and sings with them"""
    n = secs(T); t = tt(n); f0 = np.exp(curve([(a, np.log(b)) for a, b in pitch], n, smooth=.5)) * (1 + .0045 * np.sin(2 * np.pi * 3.1 * t + .6 * wander(n, rng, .5)) * np.clip(t / 3 - .3, 0, 1) + .003 * wander(n, rng, .9)); ph = 2 * np.pi * np.cumsum(f0) / SR; a = curve(loud, n, True, .35); m = np.exp(curve([(q, np.log(f)) for q, f in mouth], n, smooth=.5)); y = np.zeros(n)
    for h, v in ((1, 1.), (2, 1.), (3, .3), (4, 1.), (5, .03), (6, 1.1), (8, 1.2), (10, .05), (12, 1.), (16, .7)):      # the overtones stand apart from each other: close together they would growl
        f = f0 * h; g = v * h ** -.8 * (.34 + 1.15 * np.exp(-.5 * (np.log2(f / 128) / .75) ** 2) + 2.3 * np.exp(-.5 * (np.log2(f / m) / .2) ** 2) + .5 * np.exp(-.5 * (np.log2(f / (2.6 * m)) / .2) ** 2)) * np.clip((980 - f) / 380, 0, 1) * (1 + .08 * wander(n, rng, 1.1)); y += g * np.sin(h * ph + .22 * wander(n, rng, .8) + h * h * .7)
    y += sub_ * np.sin(ph * .5 + 1) * np.clip((f0 - 34) / 20, 0, 1); b = bp(coloured(n, rng, -3.), 110, 700, 1) * (.6 + .4 * np.sin(ph)) * .05; return (y / rms(y) + b / rms(b) * .025) * a
def leviathan():
    """It is not angry. It is very old and has been calling for a long time; the only one who answers is its own echo."""
    rng = np.random.default_rng(1112); far = hall((4., 3., 1.), .1, 444, .18, 1100, 0); X = []
    for T, pitch, loud, mouth, back, end in (
        (4.1, [(0, 50), (.6, 55), (1.3, 54.5), (2.5, 44.5), (3.5, 37.4), (4.1, 36)], [(0, -46), (.75, -5), (1.4, 0), (2.6, -2), (3.4, -9), (4.1, -46)], [(0, 230), (1.1, 390), (2.4, 262), (3.6, 185), (4.1, 170)], 4.05, 8.7),
        (3.4, [(0, 60), (.5, 65.4), (1.1, 64), (1.6, 55.4), (2.4, 53), (3.4, 43.6)], [(0, -44), (.6, -4), (1.15, 0), (1.65, -4), (2.2, -1), (3.4, -46)], [(0, 260), (.9, 460), (1.7, 330), (2.5, 270), (3.4, 190)], 3.35, 7.2),
        (4.4, [(0, 36), (.8, 42), (1.5, 54), (2., 55), (3.2, 42), (4., 33.5), (4.4, 32)], [(0, -40), (.9, -9), (1.8, 0), (2.9, -2), (3.8, -9), (4.4, -46)], [(0, 175), (1.4, 330), (2.1, 415), (3.3, 250), (4.4, 160)], 4.3, 9.)):
        x = giant(T, pitch, loud, mouth, rng); n = secs(end); y = np.zeros(n); place(y, lp(x, 820, 1)); y = y + .30 * mono(conv(y, far))[:n] / rms(mono(conv(x, far))) * rms(x)
        e = np.zeros(n); place(e, lp(speed(x, .985), 460, 2), back); e = e * .25 + .22 * mono(conv(e, far))[:n] / rms(mono(conv(x, far))) * rms(x); y = drive((y + e) / np.abs(y).max() * .8, 1.15)                    # a wall somewhere far below gives it back, darker
        X.append(fade(eq(hp(y, 21, 2), ('peak', 210, 3.5, .7), ('peak', 420, 3., .8), ('low', 52, -3)), .3, 1.6))
    put(names('leviathan', 3), [ease_in(x) for x in X], 'leviathan', 'synth', top=-4., note='the creature calling, its echo answering; original synthesis', kbps=48)

def leviathan_pass():
    """Twelve seconds in the dark while something longer than the boat goes by: the water pushed ahead of it, five slow beats of a tail, skin, then the hole it leaves. Stereo, left to right."""
    T = 12.8; n = secs(T); t = tt(n); rng = np.random.default_rng(1113); near = np.exp(-((t - 5.9) / 2.5) ** 2); body = np.exp(-(np.maximum(0, np.abs(t - 6.1) - 1.6) / 1.5) ** 2); beat = .5 + .5 * np.sin(2 * np.pi * (t - .5) / 2.35 + .5 * np.sin(2 * np.pi * t / 12)); x_ = np.tanh((t - 5.9) / 2.1)      # where it is
    s = coloured(n, rng, -5., None, 24); low = lp(hp(s, 24, 2), 85, 2); low = low / rms(low) * (.05 + near ** .8 * (.28 + .95 * beat)); a = coloured(n, rng, -3.6); mid = bp(a, 85, 260, 1); mid = mid / rms(mid) * body * (.12 + 1.05 * beat ** 1.8); high = bp(coloured(n, rng, -3.), 260, 1000, 1); high = high / rms(high) * near ** 1.7 * (.1 + 1. * beat ** 2.4) * .5
    g = src('hull_deep', 17.6, 3.2); g = lp(hp(speed(g, .5), 26, 2), 300, 2); r = np.zeros(n); place(r, fade(g / rms(g), .8, 3.), 3.6)                                                                   # weight: a steel hull lifting on a swell, an octave down
    k = np.zeros(n)
    for t0, d, sp, at_, gg in ((34.28, .7, .17, 4.3, 1.), (19.18, .32, .12, 6.9, .8)): z = pick('pontoon', t0, d, 420, 5200, 4); z = lp(speed(z / rms(z), sp), 420, 2); place(k, fade(z / rms(z), .9, 1.3), at_, gg)          # skin like old leather
    v = giant(7., [(0, 37.5), (2.5, 38.5), (4.2, 36.2), (7., 33.5)], [(0, -40), (2.6, 0), (4.4, -3), (7., -40)], [(0, 150), (3., 225), (7., 150)], rng, .2); o = np.zeros(n); place(o, v / rms(v), 2.9)          # it hums to itself
    p = lambda z, w: np.stack([z * np.cos((1 + w * x_) * np.pi / 4), z * np.sin((1 + w * x_) * np.pi / 4)]) * 2 ** .5; y = p(low, .15) * 1.05 + p(mid, .75) * .85 + p(high, .95) * .62 + p(r, .4) * .3 + p(k * near, .8) * .22 + p(o * (.3 + near), .5) * .36
    y = space(lp(y, 1500, 1), hall((5., 3.4, .8), .03, 445, .2, 1400, 0), .4, 1., 0.)[:, :n]; y = eq(hp(y, 25, 2), ('peak', 190, 3, .7), ('low', 60, -5)); y = fade(y, 1.2, 2.2); y = limit(y, peak(y) - 4, .02, .2); save('leviathan_pass', y * db(-5.5 - peak(y)), 'leviathan', ['hull_deep', 'pontoon', 'synth'], kbps=64, note='something immense going by, left to right')

ALL = [whale, metal_groan, sonar_ping, deep_call, dolphin, whale_song, school, leviathan, leviathan_pass]
if __name__ == '__main__':
    import sys
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
