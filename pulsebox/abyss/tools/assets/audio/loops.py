# Ambient and machine loops. The game overlaps the last 1.4 s of a loop with its first 1.4 s; cuts, rhythms and engine phase are chosen for that (see seam in dsp.py).
import numpy as np
from dsp import *

LU = -23.          # common loudness of all loops; the game sets the mix

def seg(k, t0, T, pre=1.5, ch=2, **m):
    """T seconds from t0 with a little run-up so that filters are settled; returns the audio and the run-up length"""
    p = min(pre, t0); return src(k, t0 - p, T + p, ch, **m), secs(p)
def at(x, lu): return x * db(lu - lufs(x))
def finish(id, x, sources, ceil=-3., lu=LU, kbps=None, note=''):
    x = limit(at(x, lu), ceil); save(id, limit(at(x, lu), ceil), 'loop', sources, True, kbps, note)
def duck(x, t, dur, lo, hi, amount=.85):
    """take a band out of the recording for a moment (a knock on the microphone, a far dog)"""
    n = secs(dur); w = np.hanning(n); y = x.copy(); i = secs(t); y[..., i:i + n] -= amount * w * np.stack([signal.sosfiltfilt(signal.butter(2, (lo, hi), 'bp', fs=SR, output='sos'), c) for c in np.atleast_2d(x)])[..., i:i + n]; return y
def ring(x, T, ov=1.5):
    """make generated material circular: x must be T + ov long; its tail is folded into its head with an equal-power fade"""
    n, k = secs(T), secs(ov); a = np.arange(k) / k * np.pi / 2; y = x[..., :n].copy(); y[..., :k] = y[..., :k] * np.sin(a) + x[..., n:n + k] * np.cos(a); return y

def around(x, f):
    """run filters over circular material so that it stays circular: they start in the state they will end in"""
    k = secs(1.); return f(np.concatenate([x[..., -k:], x], -1))[..., k:]
def round_seg(k, t0, T, f, ch=2, **m):
    """a stretch of a recording, filtered by f and closed into a ring of T seconds"""
    x, p = seg(k, t0, T + 1.5, ch=ch, **m); return ring(f(x)[..., p:], T)

# Single loud drops or leaf hits are held back in the layers: in a loop they would turn into a tick that everybody notices.
# ---------------------------------------------------------------- sea
def waves_shore():
    T = 37.; a, p = seg('shore_klong', 76.75, T); a = eq(hp(a, 45), ('low', 170, -4.5), ('high', 5000, 2.))[:, p:]
    b, p = seg('shore_tubkaek', 28.5, T); b = eq(hp(b, 260), ('high', 6000, 1.5))[:, p:]            # small lapping details close to the ear
    finish('waves_shore', level(limit(at(a, -20) + at(b, -26), -9., .003, .05), LU, 3., 6., .35), ['shore_klong', 'shore_tubkaek'], note='gentle tropical beach')

def waves_open():
    T = 32.; n = secs(T); rng = np.random.default_rng(5)
    a, p = seg('sea_gulf', 206., T); a = eq(lp(hp(a, 55), 1500, 1), ('low', 160, -5))[:, p:]        # far water, darkened
    swell = db(3.5 * np.sin(2 * np.pi * tt(n) / (T - LAP) * 4 + .6) + wander(n, rng, .12, 2.))      # slow swell, four rises per loop
    b, p = seg('sea_stern', 81.5, T); b = eq(hp(b, 130), ('peak', 5700, -11, 3.), ('peak', 10300, -8, 3.), ('low', 220, -3))[:, p:]   # wash along a hull
    c, p = seg('canoes', 197., T); c = eq(hp(c, 170, 2), ('high', 3000, -3), ('peak', 1160, -16, 9.)); c = limit(c * db(-16 - peak(c)), -26.)[:, p:]            # laps on wood
    finish('waves_open', at(a, -26) * swell + at(b, -27.5) + at(c, -27), ['sea_gulf', 'sea_stern', 'canoes'], note='open water heard from a small boat')

def waves_storm():
    T = 28.; a, p = seg('storm_north', 300., T); a = eq(hp(a, 38), ('low', 120, -4), ('high', 2500, 5))[:, p:]
    b, p = seg('storm_rocks', 203., T); b = eq(hp(b, 45), ('low', 150, -2), ('high', 5000, 1))[:, p:]
    finish('waves_storm', level(at(a, -23) + at(b, -20.5), LU, 3., 5., .3), ['storm_north', 'storm_rocks'], note='heavy sea')

# ---------------------------------------------------------------- weather
def wind_light():
    T = 26.; n = secs(T); a, p = seg('wind_trnovo', 106.5, T); a = eq(hp(a, 90), ('low', 200, -5), ('high', 3000, 3))[:, p:]      # one long breath of wind
    b, p = seg('palm_wind', 64.6, T); b = eq(hp(b, 1500, 3), ('peak', 6500, 2.))[:, p:]; b *= curve([(0, -4), (7, -1), (11, 3), (15, 3), (19, 0), (23, -3), (T, -4)], n, True, .8)   # dry palm leaves
    finish('wind_light', at(a, -24) + limit(at(b, -26.5), -21.5, .003, .05), ['wind_trnovo', 'palm_wind'], note='breeze in palms')

def wind_strong():
    T = 26.; a, p = seg('wind_yell', 97., T); a = eq(hp(a, 70, 3), ('low', 160, -5), ('high', 2500, 3))[:, p:]
    b, p = seg('cabin_howl', 40., T); b = eq(hp(b, 260, 4), ('high', 2500, -4))[:, p:]              # wind howling through a cabin at sea
    finish('wind_strong', level(at(a, -22) + at(b, -26.5), LU, 3., 5., .3), ['wind_yell', 'cabin_howl'], note='gale with a howl')

def rain():
    T = 24.; a, p = seg('rain_banana', 300., T); a = eq(hp(a, 140), ('high', 4500, 4))[:, p:]; b, p = seg('rain_banana', 431., T); b = eq(hp(b, 1100, 2), ('high', 4500, 5))[:, p:][::-1]     # the same shower twice, minutes apart, for a thicker fall
    c, p = seg('rain_banana', 512., T); c = eq(hp(c, 2200, 2), ('high', 5000, 6))[:, p:]
    finish('rain', level(limit(at(a, -22), -13., .002, .04) + limit(at(b, -25), -17., .002, .04) + limit(at(c, -27), -19., .002, .04), LU, 3., 4., .6), 'rain_banana', note='steady tropical rain on leaves')

# ---------------------------------------------------------------- land
def jungle_day():
    T = 36.; a, p = seg('forest_serinha', 30.2, T); a = lp(eq(hp(a, 230, 3), ('peak', 5600, -5, 1.2), ('low', 300, -3)), 13500, 8)[:, p:]; a = duck(duck(a, 24.55, .6, 450, 1500, .5), 26.95, .5, 60, 500, .6)
    b = np.zeros((2, secs(T)))
    for t, at_, g in ((27.15, 3.4, 1.), (35.85, 14.6, .8), (53.65, 25.2, .95)): place(b, fade(bp(src('dawn_acima', t, 1.7, 2), 370, 960, 3), .3, .4), at_, g * .32)                      # a soft far coo now and then
    finish('jungle_day', at(a, -22.5) + b * db(-22 - peak(b)), ['forest_serinha', 'dawn_acima'], note='tropical wood by day')

def night_insects():
    T = 28.; a, p = seg('night_chacahua', 300., T); a = eq(hp(a, 1400, 3), ('high', 6500, -5))[:, p:]
    b, p = seg('frogs_martinique', 8., T); b = eq(hp(b, 1300, 4), ('high', 5000, -3))[:, p:]        # Lesser Antillean whistling frogs
    finish('night_insects', at(a, -24) + at(b, -28), ['night_chacahua', 'frogs_martinique'], note='crickets and whistling frogs')

# ---------------------------------------------------------------- under water
def underwater():
    T = 28.; n = secs(T); m = secs(T + 1.5); rng = np.random.default_rng(11)
    a = eq(lp(hp(src('shore_far', ch=2), 48), 330, 4), ('peak', 240, 4, .8)); a = cut(a, loop_start(a, T, lo=2.), T)      # surf heard from below: only its low push is left
    b = ring(lp(coloured(m, rng, -4.5, 2, 40), 190, 2) * db(wander(m, rng, .25, 3.)), T)                                   # pressure of the water
    c, p = seg('reef_samoa', 1., T, ch=1); c = denoise(c, src('reef_samoa', 21.2, 1.4), -16.); c = limit(hp(c, 200, 2) * db(-10 - peak(c)), -24); c = conv(lp(c, 1150, 2), hall((1.2, .9, .4), .004, 21, .02, 3000), 0.)[:, p:p + n]   # reef fish, distant snaps
    d, p = seg('reef_sarasota', 28., T, ch=1); d = limit(bp(d, 1300, 7000, 2) * db(-3 - peak(d)), -19); d = conv(d, hall((.7, .5, .35), .003, 22, .01, 6500), 0.)[:, p:p + n]   # snapping shrimp, the faint crackle of warm water
    finish('underwater', at(a, -24.5) + at(b, -28) + at(c, -35) + at(d, -38), ['shore_far', 'reef_samoa', 'reef_sarasota', 'synth'], kbps=96, note='shallow tropical water, muffled')

def underwater_deep():
    T = 32.; n = secs(T); m = secs(T + 1.5); rng = np.random.default_rng(12); far = hall((7., 4.5, 1.2), .05, 31, .4, 1500, 0)
    def around(x, t0):                                                                                                    # wrap long tails so the loop closes on itself
        w = np.zeros((2, n))
        for i in range(0, x.shape[1], n): w[:, :min(n, x.shape[1] - i)] += x[:, i:i + n]
        return np.roll(w, secs(t0), 1)
    a = lp(coloured(m, rng, -5., 2, 28), 150, 2) * db(2.5 * np.sin(2 * np.pi * tt(m) / T * 3) + wander(m, rng, .2, 2.)); a = ring(eq(hp(a, 28), ('peak', 95, 3, 1.)), T)     # slow heavy movement
    ice = lambda t0, dur, r, lo, hi: conv(fade(bp(speed(denoise(src('lake_ice', t0, dur, 2), src('lake_ice', 108., 3., 2), -14.), r), lo, hi, 3), 3., 3.5), far)
    w = around(at(ice(50., 9.5, .27, 60, 200), -26), 1.) + around(at(ice(96., 9., .42, 95, 330), -30), 14.) + around(at(ice(1.5, 8., .36, 80, 300), -31), 25.)               # singing lake ice, one to two octaves down
    z = around(conv(fade(lp(speed(hp(src('pool_thumps', 9.6, 8.), 30), .62), 260, 2), .5, 2.), far), 9.)                    # dull blows from far away
    h = ring(bp(coloured(m, rng, -2., 2), 260, 900, 1) * db(wander(m, rng, .3, 4.)), T)
    finish('underwater_deep', at(a, -26.5) + at(w, -25.5) + at(z, -31) + at(h, -38), ['lake_ice', 'pool_thumps', 'synth'], kbps=96, note='abyss: weight, distance, something groaning')

# ---------------------------------------------------------------- machines and small things
def fire():
    T = 22.; n = secs(T); m = secs(T + 1.5); rng = np.random.default_rng(13)
    a, p = seg('campfire', 65.5, T); a = eq(hp(a, 520, 4), ('high', 2500, 5))[:, p:]; b, p = seg('fire_yell', 22., T); b = hp(b, 900, 3)[:, p:]
    f = bp(coloured(m, rng, -3., 2), 70, 330, 2) * (1 + .55 * wander(m, rng, 7., 1.) + .3 * wander(m, rng, 1.3, 1.)) * db(wander(m, rng, .5, 2.))     # soft flutter of the flames
    finish('fire', limit(at(a, -22), -7) + limit(at(b, -27), -13) + at(ring(f, T), -33.), ['campfire', 'fire_yell', 'synth'], note='small camp fire')

def radio_static():
    T = 20.; m = secs(T + 1.5); rng = np.random.default_rng(14); t = tt(m); x = white(m, rng)
    path = lambda hz, lo, hi: warp(x, np.arange(m) - secs(.0002) - SR * (lo + (hi - lo) * (.5 + .5 * wander(m, rng, hz))))                       # two faint drifting echoes, the slow swish of short wave
    y = x + .3 * path(.35, .0002, .0009) + .16 * path(.2, .0009, .0024); y *= db(wander(m, rng, .7, 3.) + wander(m, rng, .15, 3.))
    k = np.zeros(m)
    for _ in range(int(T * 5)):                                       # crackles from far lightning
        q = secs(rng.uniform(.001, .022)); i = rng.integers(0, m - q); k[i:i + q] += rng.standard_normal(q) * np.exp(-np.arange(q) / q * 4) * db(rng.uniform(-6, 15))
    for f0, f1, a0, a1 in ((1180, 760, 3., 9.), (640, 1020, 11.5, 18.)):  # faint heterodyne whistles
        u = np.clip((t - a0) / (a1 - a0), 0, 1); x1 = np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * u ** 1.5 + 14 * wander(m, rng, 1.)) / SR); y += .16 * x1 * np.sin(np.pi * u) ** 2
    y = drive(bp(y + .5 * k, 280, 3300, 3) * .35, 1.4); y = eq(y, ('peak', 780, 6, 1.6), ('peak', 2100, 4, 2.2), ('peak', 1350, -4, 2.)); y += .006 * np.sin(2 * np.pi * 100 * t) * (1 + .5 * np.sin(2 * np.pi * 200 * t))
    y = ring(y, T); finish('radio_static', np.stack([y, y]), ['synth'], ceil=-5., kbps=96, note='portable short-wave radio between stations')

def ticks():
    """single ratchet clicks cut out of recordings of a small clock being wound"""
    C = []
    for k in ('winding1', 'winding2', 'winds1', 'winds2', 'winds3'):
        x = hp(src(k), 350, 2); e = np.convolve(np.abs(x), np.ones(64) / 64, 'same'); th = e.max() * .22; i = 0
        while i < len(e) - 900:
            if e[i] > th and e[i] >= e[i:i + 500].max() * .5:
                a = max(0, i - 60); C.append(fade(x[a:a + 1700], .0006, .02) / (np.abs(x[a:a + 1700]).max() + 1e-9)); i += 1700
            i += 16
    knock = [rms(bp(c, 150, 900)) / rms(bp(c, 1000, 9000)) for c in C]; return [c for c, k in zip(C, knock) if k < 1.6 * np.median(knock)]      # without the thuds of the hand
def reel_loop():
    T = 20.; P = T - LAP; n = secs(T); rng = np.random.default_rng(15); C = ticks(); y = np.zeros(n + SR); turns = 34; teeth = 9; per = P / turns      # about 1.8 turns a second
    tick = [(per * (i + (j + .13 * np.sin(2 * np.pi * j / teeth)) / teeth)) for i in range(turns + 4) for j in range(teeth)]     # same rhythm every P seconds, so the overlap stays in step
    for q, u in enumerate(tick):
        j = q % teeth; g = .62 + .3 * np.sin(2 * np.pi * j / teeth) ** 2 + (.35 if j == 0 else 0); c = C[rng.integers(len(C))]; c = speed(c, rng.uniform(.86, 1.02) * (.94 if j % 2 else 1.))
        place(y, c * g * rng.uniform(.75, 1.1), float(u + rng.normal(0, .0009)))
    y = y[:n]; t = tt(n); ph = 2 * np.pi * t / per; w = coloured(n, rng, -2.)
    gear = sum(np.sin(38 * ph * h + .25 * np.sin(ph) + h) / h ** 1.3 for h in range(1, 6)) * (.6 + .4 * np.sin(ph))                  # light whine of the gears
    whir = bp(w, 700, 3200, 2) * (.55 + .3 * np.sin(ph) + .15 * np.sin(teeth * ph))
    body = lambda x: eq(x, ('peak', 1150, 5, 2.5), ('peak', 2700, 3, 3.), ('high', 6500, -7), ('low', 400, -3))
    x = body(y) * .5 + body(whir) * .035 + lp(gear, 1500, 2) * .006; r = hall((.18, .16, .1), .001, 41, .002, 7000); finish('reel_loop', space(x, r, .25, 1., 0.), ['winding1', 'winding2', 'winds1', 'winds2', 'winds3', 'synth'], ceil=-4., note='fishing reel being wound in')

def grains(x, T, f0, bad, rng, L=.26, ov=.5):
    """extend a short steady recording by joining random pieces of it in phase; bad lists (from, to) seconds to avoid"""
    n = secs(T); g = secs(L); h = int(g * (1 - ov)); k = g - h; per = int(SR / f0 * 1.05); y = x[:0]; w = .5 - .5 * np.cos(np.pi * (np.arange(k) + .5) / k); ok = []
    for i in range(per, len(x) - g - per, 97):
        if all(i / SR > b or (i + g) / SR < a for a, b in bad): ok.append(i)
    i = ok[0]; y = x[i:i + g].copy(); last = i
    while len(y) < n + g:
        i = ok[rng.integers(len(ok))]
        if abs(i - last) < g * .6: continue
        tail = y[-k:]; best = max(range(i - per, i + per, 3), key=lambda j: np.dot(tail, x[j:j + k]) / (np.linalg.norm(x[j:j + k]) + 1e-9)); s = x[best:best + g]; y[-k:] = tail * (1 - w) + s[:k] * w; y = np.concatenate([y, s[k:]]); last = i
    return y[:n]
def motor_loop():
    T = 20.; rng = np.random.default_rng(16); x = hp(src('outboard', .3, 3.25), 55, 3); f0 = 85.25; bad = [(.0, .02), (.82, 1.02), (1.3, 1.62)]
    a = grains(x, T + 4., f0, bad, rng); n, o, p, k = secs(T), secs(LAP), secs(SKIP), secs(FOLD)
    j = max(range(n, n + secs(1.), 3), key=lambda j: np.dot(a[j - o + p:j - o + p + k], a[p:p + k])); y = a[:j]                      # end where the engine is in phase with the start once the two overlap
    y = lp(y, 7500, 2); r = hall((.25, .2, .12), .002, 51, .004, 5000); y = space(eq(y, ('low', 130, 2.5), ('high', 3500, -2)), r, .35, 1., 0.)[:, :j]
    s, e = y[:, p:p + k], y[:, j - o + p:j - o + p + k]; q = np.sum(s * e) / np.sqrt(np.sum(s * s) * np.sum(e * e)); g = 1 / np.sqrt(1 + q * np.sin(np.pi * np.arange(k) / k)); s *= g; e *= g      # two halves in phase add up louder than noise does: take that back
    v, p = seg('sea_stern', 86., j / SR); v = eq(hp(v, 320, 2), ('peak', 5700, -11, 3.))[:, p:p + j]
    finish('motor_loop', at(y, -23) + at(v, -33), ['outboard', 'sea_stern'], ceil=-4., kbps=96, note='small outboard at a steady pace; engine note 85 Hz')

ALL = [waves_shore, waves_open, waves_storm, wind_light, wind_strong, rain, jungle_day, night_insects, underwater, underwater_deep, fire, radio_static, reel_loop, motor_loop]
if __name__ == '__main__':
    import sys
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
