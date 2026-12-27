# Alone on Lantern: the sounds of the dread. Knocks on the hull, wet steps, failing lamps, breath that is not yours, the hits, two uneasy beds and two pieces of music.
# Nothing here is gory; it works with weight, distance and timing. Most of it is the boat's own steel, water and breath, slowed, darkened or a beat late.
import numpy as np
from dsp import *
from dsp import _frames, _overlap
from boat import ROOM, modes, plate, slip
from creatures import hull
from dive import inhale, bubbling
from foley import pick, put, names, ease, soft_thump
from loops import at, around, finish, ring
from music import Piece, chords, drifted
import instruments as I

unit = lambda x: x / rms(x)
top = lambda x: x / np.abs(x).max()
to = lambda x, lu: x * db(lu - moment(x))                    # layers are mixed by how loud their loudest moment is, not by their peaks
def onset(x, share=.2, lead=.002):
    """cut a recording just before it speaks"""
    a = np.abs(x); return x[max(0, int(np.argmax(a > a.max() * share)) - secs(lead)):]
def misc(k): return src('vsco2', member=f'Misc 1/{k}.wav')
def upto(x, n): return np.pad(x, (0, max(0, n - len(x))))[:n]
def press(ms):
    """the push of something soft on something hard: half a sine, ms long"""
    n = secs(ms / 1000); return np.sin(np.pi * (np.arange(n) + .5) / n)
def bay(f0, T, dur, rng, tall=.5, at_=(.37, .42), hi=2600., soft=.62):
    """one bay of hull plating between its frames, struck once: the modes of a clamped plate (tall: height over width, squared), all of them starting at the blow.
    T: ring time of the lowest mode; higher ones die sooner. at_: where the blow lands"""
    n = secs(dur); t = tt(n); y = np.zeros(n)
    for a in range(1, 9):
        for b in range(1, 13):
            f = f0 * (a * a + tall * b * b) / (1 + tall) * rng.uniform(.975, 1.025)
            if f < hi: y += np.sin(np.pi * a * at_[0]) * np.sin(np.pi * b * at_[1]) * np.sin(2 * np.pi * f * t) * np.exp(-6.9 * t / (T * (f / f0) ** -soft * rng.uniform(.8, 1.2))) * (f / f0) ** -.25
    return y

# ---------------------------------------------------------------- somebody is out there: knocks
def knock():
    """one patient fist on an inch of steel, from the wrong side: a soft slow contact, the plate answers low, the boat's short room closes over it"""
    X = []
    for seed, f0, tall, xy, ms, hit, r in ((511, 127., .34, (.36, .44), 2.5, 'metal_hit13', .80), (512, 114., .42, (.42, .31), 2.9, 'metal_hit14', .72), (513, 139., .30, (.29, .47), 2.2, 'metal_hit10', .84)):
        rng = np.random.default_rng(seed); n = secs(1.1); f = press(ms); f = np.pad(f, (0, 80)); f[:secs(.0009)] += .7 * press(.9)                                    # flesh first, the knuckle inside it
        a = signal.fftconvolve(bay(f0, .52, 1.1, rng, tall, xy), f)[:n]; b = signal.fftconvolve(bay(f0 * .58, .7, 1.1, rng, .8, (.3, .4), 420.), press(7.))[:n]              # the plate, and the frames that carry it
        m = upto(lp(speed(onset(hp(misc(hit), 60, 2)), r), 2300, 2), n) * (.85 * np.exp(-tt(n) / .10) + .15 * np.exp(-tt(n) / .4)); z = upto(signal.fftconvolve(modes(np.array((588, 871, 1236, 1790)) * f0 / 127, .46, 1., rng, .5), f), n); c = upto(lp(signal.fftconvolve(modes((455, 742, 1190, 1730), .05, .12, rng, .35), f), 2600, 1), n)
        y = to(lp(a, 240, 2), -19.5) + to(hp(a, 240, 2), -20) + to(b, -27) + to(m, -22) + to(c, -24) + to(z, -32); y = mono(space(y, ROOM, .24, 1., 0.))[:n]; X.append(fade(eq(y, ('high', 2600, -4)), .0006, .4))
    put(names('knock', 3), X, 'knock', ['vsco2', 'synth'], note='one slow knock on the hull from outside', lu=-19.8, lead=.004, kbps=80)

def knock_in():
    """the same hand on the inner hatch: two steps away, no water between, a rubber gasket that swallows the ring"""
    X = []
    for seed, f0, xy, ms, hit, r in ((521, 163., (.45, .4), 2.4, 'metal_hit7', .92), (522, 148., (.4, .52), 2.8, 'metal_hit8', .84)):
        rng = np.random.default_rng(seed); n = secs(.62); f = press(ms); f = np.pad(f, (0, 60)); f[:secs(.001)] += .4 * press(1.); a = signal.fftconvolve(bay(f0, .16, .62, rng, .7, xy, 1700., .35), f)[:n]
        m = upto(lp(speed(onset(hp(misc(hit), 80, 2)), r), 1000, 2), n) * np.exp(-tt(n) / .045); y = to(lp(a, 260, 2), -19.5) + to(hp(a, 260, 2), -19.5) + to(m, -22.5) + to(upto(soft_thump(92, .12, rng, .2), n), -27); g = np.abs(y).max()
        for q, v in ((.034, .055), (.052, .03)): place(y, fade(modes((1240, 2130, 2980), .035, .06, rng), .0006, .03), q * rng.uniform(.9, 1.1), v * g)                 # the handle has a little play
        y = mono(space(y, ROOM, .07, 1., 0.))[:n]; X.append(fade(eq(y, ('high', 1700, -7)), .0006, .3))
    put(names('knock_in', 2), X, 'knock', ['vsco2', 'synth'], note='one knock on the inner hatch', lu=-19.5, lead=.004, kbps=80)

# ---------------------------------------------------------------- something is in here: steps
def drip(f, rng, floor):
    """a drop on a wet deck plate: a small tick in the steel, and the tiny bubble it closes, gone at once"""
    u = tt(secs(.06)); y = np.sin(2 * np.pi * np.cumsum(f * (1 + 7 * u)) / SR) * np.exp(-u / .007) * np.minimum(1, u / .0015); k = bp(white(130, rng), 900, 6000, 1) * np.exp(-np.arange(130) / 24); w = signal.fftconvolve(k, floor[:secs(.12)] * np.exp(-tt(secs(.12)) / .025)); z = np.zeros(secs(.14))
    place(z, w / np.abs(w).max(), 0, .8); place(z, k / np.abs(k).max(), 0, .5); place(z, y, .005, .45); return fade(z, .0006, .04)
def step_wet():
    """a bare foot, heavy, in no hurry: heel, then the wet sole laid down on the plate, the skin letting go again, a drop that follows. The plates are the same ones the diver walks on (step_metal)"""
    X = []; S = lambda k, r: speed(onset(hp(src('water_pack', member=f'/{k}.ogg'), 90, 2), .12, .004), r); W = lambda i, r: speed(hp(src('sfx2_pack', member=f'footstep_wet_0{i}.ogg'), 200, 2), r)
    for seed, pl, heel, slap, r, gap, wet, peel, pr, at_, drops in ((531, 61, 78, 'slime_04', .80, .100, 3, 'slime_13', .72, .33, ((.63, 1130, 0.),)), (532, 62, 86, 'slime_08', .78, .125, 1, 'slime_06', .66, .39, ((.60, 1310, -2.), (.83, 980, -5.))),
                                                                (533, 63, 74, 'slime_16', .60, .090, 2, 'slime_01', .70, .32, ((.71, 1210, 0.),)), (534, 64, 82, 'slime_15', .72, .110, 3, 'slime_02', .62, .37, ((.57, 940, -4.), (.72, 1380, 0.)))):
        rng = np.random.default_rng(seed); n = secs(1.12); y = np.zeros(n); floor = plate(pl); u = upto(lp(S(slap, r), 4400, 1), secs(.5)); u = fade(u, .002, .25); u = u - .5 * lp(u, 160, 1); q = lp(W(wet, .8), 5200, 1)
        place(y, to(soft_thump(heel, .20, rng, .8), -28), 0.); place(y, to(fade(bp(white(secs(.09), rng), 180, 900, 1) * np.exp(-tt(secs(.09)) / .02), .004, .03), -31), .002); place(y, to(soft_thump(heel * 1.5, .15, rng, .5), -26), gap); place(y, to(u, -20.5), gap); place(y, to(fade(q, .01, .1), -29), gap + .02)
        w = signal.fftconvolve(lp(y, 1900, 1), floor)[:n]; y = y + to(w, -23.5); place(y, to(fade(lp(S(peel, pr), 3200, 1), .03, .12), -31), at_); y = mono(space(y, ROOM, .20, 1., 0.))[:n]
        for q, f, g in drops: place(y, mono(space(to(drip(f, rng, floor), -34 + g), ROOM, .12, 1., 0.)), q)
        X.append(fade(eq(y, ('high', 3800, -4)), .003, .16))
    put(names('step_wet', 4), X, 'step_wet', ['water_pack', 'sfx2_pack', 'synth'], note='a wet bare foot on the deck plates', lu=-20.5, lead=.01, kbps=80)

# ---------------------------------------------------------------- the boat's nerves: lamps, power, the tape deck
MAINS = 110.13                                                 # the lamps hum on the same A as the boat (boat_inside)
def arc(f, p, rng, tilt=1.3, hi=5200.):
    """a lamp's hum with a bad contact in the line. f: pitch curve, p: chance that a half-wave gets through"""
    n = len(f); ph = np.cumsum(f) / SR; y = np.zeros(n)
    for h in range(1, int(hi / f.max()) + 1): y += np.sin(2 * np.pi * h * ph + .4 * h) * h ** -tilt * (1. if h % 2 else .7)
    k = np.floor(2 * ph).astype(int); g = np.where(rng.random(k[-1] + 2)[k] < p, 1., .10) * np.exp(rng.normal(0, .16, k[-1] + 2))[k]; return eq(hp(y * uniform_filter1d(g, 40), 90, 1), ('peak', 880, 5, 1.4), ('peak', 2250, 2, 2.))
def relay(i, r=1.): x = speed(onset(hp(src('clicks10', member=f'/click.{i}.ogg'), 300, 3), .15, .001), r)[:secs(.05)]; return top(fade(x, .0004, .03))
def glass(f, T, rng): return fade(modes((f, f * 1.57, f * 2.36), T, T * 1.3, rng, .7), .0005, T * .5)       # an envelope of thin glass, tapped by its own filament
def flicker():
    """lamps losing their nerve: the hum starts, breaks, starts again; every start has its tick"""
    X = []
    for seed, spans in ((541, ((0., .10, .98), (.150, .03, .9), (.245, .17, .95), (.448, .022, .9), (.56, .27, .90), (.845, .05, .75), (.92, .09, .70))), (542, ((0., .028, .95), (.105, .055, .9), (.205, .31, .94), (.655, .03, .9), (.72, .024, .8), (.79, .26, .86), (1.085, .11, .65)))):
        rng = np.random.default_rng(seed); n = secs(spans[-1][0] + spans[-1][1] + .19); t = tt(n); y = np.zeros(n); f = np.full(n, MAINS); k = np.zeros(n); p = np.full(n, .02); e = np.full(n, .035)
        for i, (a, d, q) in enumerate(spans):
            u = t - a; on = (u >= 0) & (u < d); f = f * np.where(on, 1 - .05 * np.exp(-np.maximum(u, 0) / .02), 1.); p[on] = (q * (1 - .55 * np.clip(u / d, 0, 1) ** 3))[on]; e = np.maximum(e, np.where(on, 1 + .8 * np.exp(-np.maximum(u, 0) / .012), 0) * np.where(u > d - .05, .75, 1.))
            place(k, relay((3, 7, 4, 8)[i % 4], rng.uniform(.85, 1.15)), a, rng.uniform(.5, 1.)); place(k, relay((5, 8, 7)[i % 3], rng.uniform(1.1, 1.35)), a + d, rng.uniform(.25, .5)); place(k, glass(rng.uniform(2300, 3100), .07, rng), a + .003, .10)
        e = uniform_filter1d(e, secs(.0016)) * curve([(0, 1), (spans[-1][0], 1), (n / SR, 0)], n); y = arc(f, p, rng) * e; y = to(y, -23) + to(lp(k, 6500, 1), -29); y = mono(space(y, ROOM, .16, 1., 0.))[:n]; X.append(fade(eq(y, ('high', 3500, -5)), .001, .12))
    put(names('flicker', 2), X, 'lamp', ['clicks10', 'synth'], note='lamps stuttering, relay ticks', lu=-23., lead=.004, kbps=64)

def lamp_die():
    """the hand lamp goes: a tick, the filament buzzes, thinner and lower, a last tick, dark"""
    rng = np.random.default_rng(551); n = secs(.56); t = tt(n); c = tt(secs(.12)); box = sum(np.sin(2 * np.pi * f * c + p) * np.exp(-6.9 * c / d) * g for f, d, g, p in ((284, .08, 1., 0), (478, .07, .8, 1), (790, .055, .7, 2), (1260, .04, .5, 3), (1980, .03, .3, 4)))       # its housing
    f = curve([(0, 236), (.12, 240), (.34, 168), (.56, 120)], n, smooth=.02); y = arc(f, curve([(0, .95), (.12, .85), (.3, .45), (.4, .1), (.56, 0)], n), rng, .85, 4800.) * curve([(0, 0), (.055, 0), (.06, 1.), (.12, .55), (.2, .9), (.24, .4), (.29, .75), (.37, .12), (.42, 0), (.56, 0)], n, smooth=.004); k = np.zeros(n)
    for at_, i, g, z in ((0., 4, .8, 2900), (.056, 7, .55, 2500), (.236, 5, .35, 3300), (.392, 3, 1., 2050)): place(k, relay(i, 1.1), at_, g); place(k, glass(z, .09, rng), at_ + .001, .3 * g)
    y = to(y, -23.5) + to(k, -25); w = signal.fftconvolve(y, box)[:n]; y = to(y, -23) + to(w, -26); y = fade(lp(hp(y, 150, 2), 5200, 1), .0008, .08); save('lamp_die', limit(y * db(-23 - moment(y)), -3., .001, .03), 'lamp', ['clicks10', 'synth'], note='a dive lamp burns out', kbps=64)

def still_fan(t0, dur):
    """the ventilator from boat_inside without its own tones"""
    x = src('fan_hotel', t0, dur)
    for q in (43.7, 99.9, 143.7, 199.9, 243.6, 274.2, 299.8, 327.7, 399.7, 439.1, 475.4, 499.6, 587.5, 614.7): x = eq(x, ('peak', q, -26, 14 + q / 12))
    return lp(hp(x, 110, 2), 2600, 1)
def spin(x, s): return warp(x, np.cumsum(s) - s[0])[:len(s)]                 # play a recording with a changing speed
def stroke(rng, f=54., soft=1.):
    """one beat of the circulation pump, as in boat_inside"""
    u = tt(secs(.34 * soft)); return fade(np.sin(2 * np.pi * np.cumsum(f + 26 * np.exp(-u / .03)) / SR) * np.exp(-u / (.07 * soft)) + bp(white(len(u), rng), 200, 800, 1) * .5 * np.exp(-((u - .06) / .045) ** 2), .012, .12)
def machine(s, rng, h=((1, .9), (1.5, .62), (2, .6), (3, .42), (4, .3), (6, .22), (8, .12), (12, .05))):
    """the hum of the boat (D and A) at speed s (1 = as in boat_inside), with the overtones that let small speakers follow it"""
    ph = 2 * np.pi * np.cumsum(73.42 * s) / SR; return sum(g * np.sin(q * ph + rng.uniform(0, 6)) for q, g in h)
def breaker(on, r=.8): x = onset(hp(src('breaker', member='/switch on.wav' if on else '/switch off.wav'), 90, 2), .15, .002); return top(fade(speed(x[:secs(.42)], r), .0005, .3))
def power():
    """the breaker falls, and everything you had stopped hearing lets go: lamps first, then the hum sinks, last the fan. And back again"""
    rng = np.random.default_rng(561); n = secs(2.6); t = tt(n); u = np.maximum(0, t - .03); s = np.exp(-(u / .95) ** 1.45); v = np.exp(-(u / 1.12) ** 1.2); y = np.zeros(n)
    m = machine(s, rng) * s ** 1.1; a = spin(still_fan(17.4, 3.), v) * v ** 1.3; z = arc(MAINS * np.maximum(s, .3), np.clip(1.1 - u / .5, .25, 1), rng) * np.exp(-(u / .26) ** 1.6); w = np.sin(2 * np.pi * np.cumsum(612 * v) / SR + .5 * np.sin(2 * np.pi * np.cumsum(73.4 * v) / SR)) * v ** 1.6       # a whine so thin that you only notice it going
    y = to(m, -19.5) + to(a, -23) + to(z, -26) + to(w, -33); k = np.zeros(n); place(k, breaker(False), 0., 1.); place(k, soft_thump(96, .16, rng, .3), .002, .8); place(k, relay(7, .8), .37, .34); place(k, relay(4, .75), 1.12, .2)
    for q, g in ((.30, 1.), (1.0, .5), (1.86, .11)): place(y, to(stroke(rng, 54 * (1 - .2 * q)), -25), q, g)
    for q, f in ((1.52, 2350), (1.71, 2900), (2.13, 2120)): place(k, glass(f, .06, rng), q, .035)                                                                            # glass and tin, cooling
    y = mono(space(y + to(k, -20), ROOM, .22, 1., 0.))[:n]; y = fade(eq(y, ('high', 3800, -4)), .0008, .5); save('power_down', limit(y * db(-18.5 - moment(y)), -3.), 'power', ['fan_hotel', 'breaker', 'clicks10', 'synth'], note='the boat goes dark: lamps, hum and fan sink to nothing', kbps=64)
    rng = np.random.default_rng(562); n = secs(2.15); t = tt(n); u = np.maximum(0, t - .24); s = np.where(t < .24, 0, 1 - .72 * np.exp(-u / .10) + .06 * np.exp(-((u - .34) / .16) ** 2)); v = 1 - np.exp(-(u / .52) ** 1.3)
    m = machine(s, rng) * np.minimum(1, u / .05) * (1 + .7 * np.exp(-u / .14)); a = spin(still_fan(21., 3.), v) * v ** 1.2; on = np.zeros(n)
    for q, d in ((.24, .05), (.335, .028), (.41, .11), (.56, 9.)): on[(t >= q) & (t < q + d)] = 1
    z = arc(MAINS * np.where(s > 0, np.maximum(s, .5), 1.), np.clip(.55 + u * .6, 0, 1), rng) * uniform_filter1d(on, 90) * (.35 + .9 * np.exp(-u / .3)); w = np.sin(2 * np.pi * np.cumsum(612 * v) / SR) * v ** 1.6
    y = to(m, -20.5) + to(a, -23) + to(z, -25) + to(w, -36); k = np.zeros(n)
    for q, x, g in ((0., breaker(True), 1.), (.135, relay(3, .8), .4), (.235, breaker(False, .92), .5), (.337, relay(8, 1.), .25), (.41, relay(5, 1.1), .2), (.56, relay(7, .9), .3)): place(k, x, q, g)
    for q, f in ((.243, 2700), (.337, 2450), (.412, 2850), (.562, 2600)): place(k, glass(f, .08, rng), q, .05)
    for q, g in ((.70, .7), (1.46, .8)): place(y, to(stroke(rng), -26), q, g)
    y = mono(space(y + to(k, -20), ROOM, .22, 1., 0.))[:n]; y = fade(eq(y, ('high', 3800, -4)), .0008, .6); save('power_up', limit(y * db(-18.5 - moment(y)), -3.), 'power', ['fan_hotel', 'breaker', 'clicks10', 'synth'], note='power returns: relays, hum, lamps, fan', kbps=64)

def tape():
    """an old reel machine under the thumb: the key goes down, the motor takes the reels along; and the key springs up, a felt brake stops them"""
    rng = np.random.default_rng(571); key = lambda k, a, d, r: top(fade(speed(lp(hp(src('sfx2_pack', member=f'sfx100v2_{k}.ogg'), 110, 2), 4200, 1)[secs(a):secs(a + d)], r), .003, .06))
    def motor(s, n): ph = 2 * np.pi * np.cumsum(49. * s) / SR; return sum(g * np.sin(h * ph + rng.uniform(0, 6)) for h, g in ((1, .5), (2, 1.), (4, .6), (6, .45), (8, .2), (12, .16), (18, .1), (23, .07))) + .05 * np.sin(17.3 * ph + 2 * np.sin(ph)) 
    n = secs(.80); t = tt(n); y = np.zeros(n); place(y, key('metal_05', .02, .34, 1.12), 0., .8); c = .112; place(y, breaker(True, .95)[:secs(.2)], c, .55); place(y, soft_thump(128, .12, rng, .3), c, .6); place(y, relay(4, .85), c + .034, .3)
    s = np.clip((t - c - .02) / .30, 0, 1) ** .75; m = motor(s, n) * s ** .8 * (1 + .1 * wander(n, rng, 9)); r = bp(white(n, rng), 500, 2600, 1) * s * (1 + .35 * np.sin(2 * np.pi * np.cumsum(11 * s) / SR)); h = bp(white(n, rng), 2200, 6500, 1) * np.clip((t - .3) / .2, 0, 1)      # reels, and the hiss of old tape
    y = to(y, -21.5) + to(m, -27) + to(r, -33) + to(h, -40); y = mono(space(y, ROOM, .12, 1., 0.))[:n]; X = [fade(eq(y, ('high', 4200, -4)), .001, .2)]
    n = secs(.72); t = tt(n); y = np.zeros(n); place(y, key('door_02', .108, .12, .84), 0., .9); place(y, top(hp(src('wood_pack', member='metal_spring_01.ogg'), 300, 2)[secs(.024):secs(.3)]) * np.exp(-tt(secs(.3) - secs(.024)) / .07), .012, .28); place(y, soft_thump(112, .1, rng, .3), .002, .5)
    s = np.clip(1 - t / .36, 0, 1) ** .8; m = motor(s, n) * s ** .7; q = bp(white(n, rng), 420, 2400, 1) * np.exp(-((t - .13) / .085) ** 2) * (1 + .5 * np.sin(2 * np.pi * np.cumsum(47 * s) / SR)); place(y, relay(8, .7), .392, .22); place(y, relay(5, .8), .447, .10)            # brake felt on the hub; the reels nod once and are still
    y = to(y, -21.5) + to(m, -27) + to(q, -29); y = mono(space(y, ROOM, .12, 1., 0.))[:n]; X.append(fade(eq(y, ('high', 4200, -4)), .001, .2))
    put(['tape_on', 'tape_off'], X, 'tape', (['sfx2_pack', 'breaker', 'clicks10', 'synth'], ['sfx2_pack', 'wood_pack', 'clicks10', 'synth']), note='the key of an old reel tape deck', lu=-22., lead=.003, kbps=80)

# ---------------------------------------------------------------- mouths: a breath and a whisper that nobody aboard has made
def tract(w, F, B, N=1024, hop=256):
    """noise w through a throat and mouth whose resonances move. F: list of curves in Hz (or plain numbers), B: their widths"""
    n = len(w); f, win = _frames(w, N, hop); c = np.clip(np.arange(len(f)) * hop - N // 2, 0, n - 1); q = np.fft.rfftfreq(N, 1 / SR)[None]; H = np.ones((len(f), q.shape[1]))
    for x, b in zip(F, B): x = (np.asarray(x)[c] if np.ndim(x) else np.full(len(c), float(x)))[:, None]; b = b / 2; H *= (x * x + b * b) / np.sqrt(((q - x) ** 2 + b * b) * ((q + x) ** 2 + b * b))
    return _overlap(np.fft.rfft(f, axis=1) * H, win, N, hop, n)
def spit(n, rng, e, rate, r=.62):
    """small wet clicks and strings, cut out of recordings of slime and laid along a breath. e: how much is going on, rate: clicks a second"""
    y = np.zeros(n + SR); S = [hp(src('water_pack', member=f'/slime_{k}.ogg'), 700, 3) for k in ('06', '02', '13', '01')]; t = 0.
    while True:
        t += rng.exponential(1 / rate)
        if t >= n / SR: return lp(y[:n], 4200, 1)
        x = S[rng.integers(4)]; d = secs(rng.uniform(.012, .05)); i = int(rng.integers(secs(.02), len(x) - d - secs(.08))); z = fade(x[i:i + d], .002, d / SR * .6); z = speed(z / (np.abs(z).max() + 1e-6), r * rng.uniform(.8, 1.25)); place(y, z, float(t), e[secs(t)] * rng.uniform(.2, 1.) ** 1.5)
def rattle(n, rng, hz=17., depth=.5):
    """the flutter of something loose in a throat: soft pulses that never come evenly"""
    ph = np.cumsum(hz * (1 + .35 * wander(n, rng, 3.))) / SR; g = np.exp(rng.normal(0, .5, int(ph[-1]) + 2))[ph.astype(int)]; return 1 - depth * (.5 + .5 * np.cos(2 * np.pi * ph)) ** .7 * uniform_filter1d(np.minimum(g, 1.6), 400)
def throat(e, F, rng, size=1., wet=.5, dull=5200.):
    """one long breath: e is its flow (0 to 1), F the three resonances that matter, size > 1 a longer neck than yours"""
    n = len(e); w = coloured(n, rng, -.6); y = tract(w, [np.asarray(x) / size for x in F] + [3050 / size, 3900 / size, 5100 / size, 6400 / size], (120, 95, 130, 230, 300, 460, 600)); lo = lp(y, 900 / size, 2); y = (y - lo) * (1 + .10 * wander(n, rng, 11.)) + lo * rattle(n, rng, 15. / size, wet)
    y = lp(y, dull, 1) * e ** 1.5 + bp(white(n, rng), 90, 260, 1) * e ** 2 * .02 * rms(y) / rms(bp(white(n, rng), 90, 260, 1)); return y / rms(y)
def breath_other():
    """close behind you, without a mouthpiece: two throats that do not quite agree, slow, with something loose in them. A recorded human breath, slowed to a third, sits inside"""
    X = []; G = lambda t, d, r: (lambda x: fade(x / rms(x), .12 * len(x) / SR, .4 * len(x) / SR))(speed(pick('owl_gasp', t, d, 330, 9000, 3, (.55, .5), -20.), r)); go = lambda d, *p: np.maximum(0, curve(p, secs(d), smooth=.03))
    rng = np.random.default_rng(601); d = 2.55; n = secs(d); e = go(d, (0, 0), (.05, .30), (.22, 1.), (.7, .82), (1.35, .55), (1.9, .26), (2.3, .06), (d, 0)); g = lambda a, b: np.linspace(a, b, n)      # out: it lets go of a breath it has held for a long time
    y = to(throat(e, (g(640, 500), g(1180, 960), g(2150, 1800)), rng, 1.18, .55), -21); z = np.zeros(n); place(z, throat(go(d, (0, 0), (.09, .2), (.36, .9), (.9, .7), (1.7, .34), (2.4, 0), (d, 0)), (g(560, 440), g(900, 1010), g(2000, 1700)), rng, 1.5, .7, 2300.), .06); y = y + to(z, -28); place(y, to(G(3.86, .56, .30), -28), .10)
    y = y + to(spit(n, rng, e ** .7, 13.), -29); place(y, to(fade(speed(hp(src('water_pack', member='/slime_13.ogg'), 500, 2)[secs(.0):secs(.09)], .7), .002, .06), -34), 2.30); X.append(y)
    rng = np.random.default_rng(602); d = 1.95; n = secs(d); e = go(d, (0, 0), (.06, .12), (.5, .42), (1.05, .8), (1.45, 1.), (1.7, 1.), (d, 1.)) * np.clip((1.52 - tt(n)) / .012, 0, 1); g = lambda a, b: np.linspace(a, b, n)       # in: drawn slowly past the teeth, and it stops because it has noticed you
    y = to(throat(e, (g(430, 700), g(1000, 1500), g(2100, 2500)), rng, 1.10, .45, 6000.), -21); y = y + to(throat(go(d, (0, 0), (.3, .2), (1.2, .9), (1.45, 1.), (d, 1.)) * np.clip((1.56 - tt(n)) / .02, 0, 1), (g(380, 560), g(800, 1200), g(1900, 2150)), rng, 1.42, .75, 2300.), -28); place(y, to(G(1.2, .5, .36), -28), .18)
    y = y + to(spit(n, rng, e ** .8, 10.), -30); place(y, to(fade(speed(hp(src('water_pack', member='/slime_16.ogg'), 260, 2)[:secs(.14)], .75), .002, .08), -31), 1.60); X.append(y)
    rng = np.random.default_rng(603); d = 2.95; n = secs(d); m = secs(1.20); e = go(1.20, (0, 0), (.05, .22), (.35, .75), (.75, 1.), (1.05, .5), (1.20, 0)); g = lambda a, b: np.linspace(a, b, m)          # in, a pause that is a little too long, and out: the same breath, run backwards and lower
    a = throat(e, (g(470, 660), g(1050, 1420), g(2150, 2450)), rng, 1.12, .5, 5600.); a2 = speed(a[::-1], .80); y = np.zeros(n); place(y, to(a, -21.5), 0.); place(y, to(a2, -21), 1.42); z = throat(go(d, (0, 0), (.3, .6), (.8, .9), (1.3, .05), (1.5, .05), (2.0, .9), (2.6, .3), (d, 0)), (460, 860, 1900), rng, 1.5, .8, 2100.)
    y = y + to(z, -28); place(y, to(G(2.6, .28, .26), -29), 1.55); y = y + to(spit(n, rng, go(d, (0, .1), (.7, 1.), (1.25, .1), (1.4, .1), (1.9, 1.), (2.7, .3), (d, 0)), 11.), -30); X.append(y)
    put(names('breath_other', 3), [fade(mono(space(eq(hp(y, 110, 2), ('low', 260, 2), ('high', 4200, -4)), ROOM, .07, 1., 0.))[:len(y)], .012, .12) for y in X], 'breath', ['owl_gasp', 'water_pack', 'synth'], note='a slow breath close behind, not yours', lu=-20.5, lead=.012, kbps=64)

VOWEL = dict(a=(860, 1340, 2520), e=(620, 1780, 2560), i=(430, 2150, 2850), o=(640, 1010, 2420), u=(470, 900, 2300), y=(600, 1480, 2480), q=(560, 1180, 2100))        # whispered vowels lie higher than spoken ones
HISS = dict(s=(5000, .36, 0.), z=(2900, .50, 0.), f=(2600, 1.3, -9.), x=(1600, .45, -1.), h=(1300, 1.0, -8.))                                                                # centre, width in octaves, level: s, sh, f, ch, h
def murmur(text, rng, size=1., pace=1.):
    """whispered sounds that mean nothing. text: tokens like 'sa', 'ti', 'xo', '-' (a pause); the mouth glides from one shape to the next. Consonants: s z(sh) f x h, t k p (stops), l r w j (glides)"""
    T, V, A, S, B = [0.], [VOWEL['y']], [-60.], [], []; t = .02; G = dict(l=(420, 1250, 2700), r=(480, 1150, 1650), w=(400, 720, 2200), j=(360, 2250, 3000))
    def key(dt, v, a): T.append(T[-1] + dt if dt > 0 else T[-1] + .001); V.append(v); A.append(a)
    for w in text.split():
        if w == '-': key(.04, V[-1], -48); key(rng.uniform(.06, .11) / pace, V[-1], -60); continue
        c, v = w[0], VOWEL[w[1]]; v = tuple(q * rng.uniform(.95, 1.05) for q in v); d = rng.uniform(.075, .125) / pace * (1.7 if len(w) > 2 else 1.); m = tuple(.5 * a + .5 * b for a, b in zip(V[-1], v))
        if c in HISS: q = rng.uniform(.075, .12) / pace; key(.022, V[-1], -20); S.append((T[-1], q + .02, c)); key(q * .5, m, -28); key(q * .5, m, -19)
        elif c in 'tkp': key(.022, V[-1], -44); key(rng.uniform(.045, .07) / pace, m, -62); B.append((T[-1], c)); key(.012, m, -8)
        else: key(rng.uniform(.05, .08) / pace, G[c], -16)
        key(.04, v, rng.uniform(-3, 1)); key(d, tuple(q * rng.uniform(.96, 1.04) for q in v), -7. + rng.uniform(-3, 1))
    key(.10, V[-1], -30); key(.06, V[-1], -60); n = secs(T[-1] + .05); t = tt(n); F = [uniform_filter1d(np.interp(t, T, [v[k] for v in V]), secs(.03)) / size for k in range(3)]; e = db(uniform_filter1d(np.interp(t, T, A), secs(.012)))
    y = tract(coloured(n, rng, -.4), F + [3350 / size, 4300 / size, 5600 / size, 6900 / size], (170, 120, 170, 260, 360, 520, 700), 512, 128); y = y / rms(y[secs(.05):]) * e * (1 + .12 * wander(n, rng, 14.))
    for a, d, c in S: f, o, g = HISS[c]; k = secs(d); x = bp(white(k + 800, rng), f * 2 ** -o / size, min(f * 2 ** o / size, 9500), 2)[800:]; place(y, x / rms(x) * np.sin(np.pi * np.minimum(1, (np.arange(k) + .5) / k)) ** 1.2 * db(g), a)
    for a, c in B: f, o = dict(t=(3900, .5), k=(1900, .4), p=(900, .9))[c]; k = secs(.028); x = bp(white(k + 400, rng), f * 2 ** -o / size, f * 2 ** o / size, 2)[400:]; place(y, x / rms(x) * np.exp(-np.arange(k) / secs(.007)) * db(-1.), a)
    return y
def backwards(x, ir, g):
    """a room that answers before the word is said"""
    w = mono(conv(x[::-1], ir))[::-1]; m = len(w) - len(x); y = w * rms(x) / rms(w) * g; y[m:] += x; return y, m
def whisper():
    """something that has heard talking through the hull and practises it: the shapes of speech with nothing in them (vowels from the middle of the mouth that make no word anywhere), most of it run backwards, two mouths of different size almost together"""
    X = []; near = hall((.5, .45, .3), .0, 611, .02, 6000, 0)
    for seed, parts in ((612, (('sq ky', 1), ('hqq', 0), ('xy zqa', 1))), (613, (('fy tq -', 1), ('sq xyy rq', 1), ('hy', 0), ('zq lyy', 1))), (614, (('sy hqa', 1), ('kq', 1), ('ry fqq', 1)))):
        rng = np.random.default_rng(seed); state = rng.bit_generator.state; Z = []
        for size, pace in ((1.06, 1.12), (1.34, 1.10)):
            rng.bit_generator.state = state; y = np.zeros(secs(4.)); u = 0.                # the second mouth says the same thing
            for text, rev in parts: x = murmur(text, rng, size, pace); x = x[::-1] if rev else x; place(y, x, float(u)); u += len(x) / SR - .115
            Z.append(y[:secs(u + .115)])
        n = max(map(len, Z)) + secs(.05); y = np.zeros(n); place(y, to(Z[0], -21), 0.); place(y, to(lp(Z[1], 3200, 1), -29), .030); y = lp(eq(hp(y, 270, 2), ('high', 4600, -7)), 7800, 2); y, m = backwards(y, near, .16); y = y[max(0, m - secs(.16)):]; puff = lp(np.abs(y), 14, 1); y = y + to(bp(white(len(y), rng), 70, 190, 1) * puff ** 1.3, -36)
        X.append(fade(limit(y, peak(y) - 3, .003, .04), .02, .10))
    put(names('whisper', 3), X, 'whisper', 'synth', note='breathy murmuring without words', lu=-21.5, lead=.012, kbps=64)

def answer_breath():
    """your own regulator, given back by the dark: the same valve and the same bubbles, slower, lower, far off, and the breath out comes a beat too late"""
    far = hall((3.4, 2.3, .6), .035, 621, .10, 1700, 0); X = []
    for seed, i, o, r, gap in ((431, (1.02, 1., 3.86, .56), ('bubbles4', .04, 1.45, 1.), .76, .30), (432, (.94, .93, 1.2, .54), ('bubbles2', .02, 1.35, 1.08), .69, .24)):
        rng = np.random.default_rng(seed); a = speed(inhale(i[0], rng, *i[1:]), r); b = speed(bubbling(*o, rng, .35), r * .92); y = np.zeros(secs(2.98)); place(y, to(a, -21.), 0.); place(y, to(b, -21.), len(a) / SR + gap - .16)
        near = lp(eq(hp(y, 120, 2), ('peak', 520, 3, .8)), 1150, 1); near = lp(near, 2100, 2); w = mono(conv(near, far))[:len(y)]; y = to(near, -22.2) + to(w, -23.2); X.append(fade(eq(y, ('peak', 420, 2, .7)), .03, .85))
    put(names('answer_breath', 2), X, 'breath', (['owl_gasp', 'vsco2', 'water_pack', 'synth'],) * 2, note="the diver's breath, copied from far away", lu=-21., lead=.012, kbps=48)

# ---------------------------------------------------------------- the hits
DARK = hall((3.4, 2.4, .8), .006, 631, .012, 3800, 9, .06)
def held(name, m, dur, s=1., t0=1.1):
    """the steady middle of a bowed note, cut in cold, for clusters. s: speed curve, so that it can slide and tear"""
    x = mono(I.tone(name, I.midi(m) if isinstance(m, str) else m)); n = secs(dur); s = np.broadcast_to(np.asarray(s, float), (n,)); q = np.cumsum(s) + secs(t0); k = len(x) - secs(.6); return unit(warp(x[:k], np.minimum(q, k - 40), .9))
def tear(k, t0, d, s, push=3., **m):
    """metal giving way: a recorded scrape or creak, bent downwards and overdriven until it frays"""
    x = hp(src(k, t0, d, **m), 200, 2); x = spin(top(x), s) if np.ndim(s) else speed(top(x), s); x = drive(top(x) * .9, push); return unit(lp(hp(x, 160, 2), 3400, 2))
def boom(dur, f0, f1, rng, T=1.):
    """the floor drops: a falling tone with enough grit in it to be heard on small speakers"""
    n = secs(dur); t = tt(n); y = np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / .085)) / SR) * np.exp(-6.9 * t / (T * 1.6)) * np.minimum(1, t / .0012); y = drive(y * 1.2, 3.2); return y + lp(white(n, rng), 230, 2) * np.exp(-t / .09) * 2.
def sting():
    """a door kicked open in your head: everything starts in the same millisecond, the floor drops, strings and steel go through each other above it"""
    X = []; J = 'jetty_tromso'
    for seed, dur, hits, low, metals, chord in (
        (641, 3.0, (('metal_hit14', .72, -13.), ('metal_hit13', .55, -15.)), (128, 47, 1.15), ((J, 78.98, 1.9, (1.05, .42), -15.), ('vsco2', 0.04, 2.6, (.62, .40), -20.)), ((('cello', 'D3'), -1.), (('cello', 'Eb3'), -1.), (('viola', 'G#4'), 0.), (('viola', 'A4'), 0.), (('violin', 'D5'), 0.), (('violin', 75.5), 0.), (('violin', 'A5'), -3.), (('violin', 82.4), -4.))),
        (642, 2.6, (('metal_hit10', .80, -13.), ('metal_hit2', .60, -16.)), (146, 55, .9), ((J, 83.46, 1.25, (.95, .50), -14.5), (J, 37.7, 1.5, (1.25, .70), -17.5)), ((('cello', 'A3'), -1.), (('cello', 'Bb3'), -1.), (('viola', 'E4'), -1.), (('viola', 'F4'), -1.), (('violin', 'B4'), 0.), (('violin', 72.5), 0.), (('violin', 'F#5'), -1.), (('violin', 79.45), -1.), (('violin', 'C6'), -5.)))):
        rng = np.random.default_rng(seed); n = secs(dur); t = tt(n); y = np.zeros(n); h = np.zeros(n)
        for k, r, l in hits: place(h, to(speed(onset(hp(misc(k), 55, 2), .3, .0004), r), l), 0)
        for i, (k, t0, d, (a, b), l) in enumerate(metals): m = secs(min(dur, d / ((a + b) / 2) - .05)); c = b + (a - b) * np.exp(-tt(m) / .30); x = tear(k, t0, d, c, 3.5, **({'member': '/gong_scrape_3.wav'} if k == 'vsco2' else {})); place(y, to(x * np.exp(-tt(len(x)) / (.5 + .2 * i)) * np.minimum(1, tt(len(x)) / .002), l), 0)
        v = np.zeros(n)
        for (nm, m), g in chord:
            bend = 1 + .035 * np.exp(-t / .05) + .010 * wander(n, rng, 6.5) * np.exp(-t / .5) - .055 * np.clip((t - .35) / dur, 0, 1) ** 1.3 * rng.uniform(.4, 1.2); v += held(nm, m, dur, bend, rng.uniform(.9, 1.5)) * db(g) * (1 + .5 * np.sin(2 * np.pi * np.cumsum(rng.uniform(10.5, 14.5) * (1 + .1 * wander(n, rng, 3.))) / SR) * np.exp(-t / .9))      # bows digging in, shaking
        v = drive(top(v) * .95, 1.9); v = v * np.minimum(1, t / .002) * (.68 * np.exp(-t / .20) + .32 * np.exp(-t / .8)); v = lp(eq(hp(v, 150, 2), ('peak', 1500, 4.5, .7), ('peak', 3300, -7, .9)), 4800, 2); g = np.zeros(n); place(g, bp(white(900, rng), 350, 3600, 1) * np.exp(-np.arange(900) / 170), 0)            # the first crack
        y = y + to(boom(dur, *low[:2], rng, low[2]), -14.5) + h + to(v, -11.3) + to(g, -19.); w = mono(conv(lp(y, 2800, 1), DARK))[:n]; y = y + to(w, -18.5); y = y * (1 + .8 * np.exp(-t / .045)); y = eq(y, ('peak', 3300, -3, .8), ('low', 70, -3)); X.append(np.pad(fade(hp(y, 34, 2), .0003, dur * .45), (secs(.003), 0)))
    for i, x in zip(names('sting', 2), X):
        for _ in range(3): x = limit(drive(x * db(-10. - moment(x)) * .8, 1.1), -3.8, .0012, .05)
        save(i, x, 'sting', ['jetty_tromso', 'vsco2', 'synth'], note='the jump: boom, torn metal, a string cluster', kbps=96)

def sting_soft():
    """was that there before? wine glasses a quarter-tone apart, lit for a moment"""
    n = secs(2.15); t = tt(n); y = np.zeros(n); rng = np.random.default_rng(651)
    for nm, m, g, at_ in (('glass', 86., 0., 0.), ('glass', 87.45, -2., .05), ('glass', 80.5, -5., .02), ('glass', 98.2, -15., .07), ('violin', 93.0, -12., .08), ('violin', 94.5, -14., .1)): x = held(nm, m, 2.05, 1 + .0035 * np.sin(2 * np.pi * rng.uniform(.6, 1.1) * tt(secs(2.05)) + rng.uniform(0, 6)) - .012 * np.clip(tt(secs(2.05)) / 2, 0, 1) ** 2, 1.4); place(y, x, at_, db(g))
    y = y * curve([(0, -34), (.10, -20), (.34, -4), (.52, 0), (.8, -4), (1.4, -15), (2.0, -34), (2.15, -60)], n, True, .06); y = mono(space(lp(hp(y, 420, 2), 5200, 1), hall((2.6, 2.6, 1.2), .012, 652, .05, 5200), .55, 1., 0.))[:n]; y = fade(y, .006, .6); save('sting_soft', y * db(-24.5 - moment(y)), 'sting', ['vcsl', 'vsco2', 'synth'], note='a cold glint: something moved', kbps=64)

def riser():
    """six seconds of something coming nearer: the ground, breath, steel run backwards and a cluster that closes like a hand. Cut off dead"""
    T = 6.17; n = secs(T); t = tt(n); u = t / T; rng = np.random.default_rng(661); y = np.zeros(n)
    beat = np.cumsum(1.6 * (9.5 / 1.6) ** (u ** 1.3)) / SR; a = lp(hp(coloured(n, rng, -4., None, 30), 34, 2), 170, 2); a = unit(a) * (1 - .75 * (.5 + .5 * np.cos(2 * np.pi * beat)) ** .8) * (.2 + u ** 1.5); s = np.zeros(n)            # blows that crowd together
    for nm, m0, m1, g in (('cello', 'D2', 53.0, 0.), ('cello', 'A2', 54.5, 0.), ('viola', 'D3', 57.0, -1.), ('viola', 'G#3', 58.4, -1.), ('viola', 'C4', 63.6, -2.), ('violin', 'F4', 69.0, -3.), ('violin', 'B4', 70.5, -3.), ('violin', 'G5', 75.4, -6.)):
        m0 = I.midi(m0); base = (m0 + m1) / 2; c = m0 + (m1 - m0) * u ** 1.7 + .30 * wander(n, rng, .9) * (1 - u); q = 2 ** ((c - round(base)) / 12); x = np.zeros(n)
        tone_ = mono(I.tone(nm, round(base))); L0, L1 = secs(1.1), len(tone_) - secs(.9); pos = np.cumsum(q); span = L1 - L0; tri = np.abs((pos + rng.uniform(0, span)) % (2 * span) - span) + L0; x = unit(warp(tone_, tri, .9)); s += x * db(g) * (1 + .5 * u ** 2 * np.sin(2 * np.pi * (6 * t + 5 * u ** 3 * T / 4) + rng.uniform(0, 6)))       # every player slides on alone, the bows begin to shake
    s = eq(hp(s, 90, 2), ('high', 2600, -4), ('peak', 3200, -4, .9)) * u ** 1.6; z = tract(white(n, rng), [curve([(0, 320), (3, 480), (T, 1000)], n), curve([(0, 760), (3, 1100), (T, 2250)], n), 3000.], (160, 220, 900)); z = unit(z) * u ** 2.4; r = np.zeros(n)
    for k, sp, g in (('metal_hit13', .34, 1.), ('metal_hit10', .27, .8), ('metal_hit14', .5, .9)): x = lp(speed(onset(hp(misc(k), 60, 2), .3, .001), sp), 2400, 1)[::-1]; x = x[-n:]; place(r, unit(x) * g, n - len(x))
    j = tear('jetty_tromso', 78.95, 2., np.linspace(.36, .62, secs(3.9)), 2.5); place(r, unit(j) * tt(len(j)) ** 2 / 14, n - len(j), .8); y = to(a, -17) + to(s, -13) + to(z, -17.5) + to(r, -15.5); y = y * db(-24 * (1 - u) ** 1.15 - 8 * (1 - np.minimum(1, t / .7)))
    y = drive(top(y) * .95, 1.3); y = eq(y, ('peak', 3300, -3, .8)); w = mono(conv(lp(y, 2200, 1), DARK))[:n]; y = y + to(w, moment(y) - 9); y[-secs(.004):] *= np.linspace(1, 0, secs(.004)); y = y * db(-11.8 - moment(y)); y = np.concatenate([limit(y, -3., .002, .06), np.zeros(secs(.04))]); save('riser', y, 'sting', ['vsco2', 'jetty_tromso', 'synth'], note='something comes closer; ends dead', kbps=64)

# ---------------------------------------------------------------- along the outside
def rub():
    """something large leans on the boat and slides past: skin on steel, dragging, holding, going on; the frames complain a little. Heard through the hull, so nothing sharp gets in"""
    X = []; C = lambda k, r: (lambda x: unit(x))(speed(hp(src(k), 70, 2), r)); P = lambda t, d, r: (lambda z: unit(z))(speed(pick('pontoon', t, d, 420, 5200, 4), r))
    for seed, dur, lo, flow, jud, cloth, skin in ((671, 3.7, 71., ((0, .10), (.35, .5), (1.0, 1.), (1.55, .55), (1.8, .35), (2.3, .95), (2.9, .6), (3.7, 0)), (13., 7.), ('owl_cloth4', .56), ((34.28, .78, .30, .55, 1.), (19.18, .32, .22, 1.9, .8))),
                                                  (672, 2.9, 83., ((0, .10), (.2, .35), (.6, .9), (1.1, 1.), (1.7, .62), (2.2, .25), (2.9, 0)), (17., 9.), ('owl_cloth6', .42), ((35.42, .34, .24, .5, 1.),))):
        rng = np.random.default_rng(seed); n = secs(dur); t = tt(n); e = np.maximum(0, curve(flow, n, smooth=.08)); w = coloured(n, rng, -2.6)
        g = np.exp(.8 * wander(n, rng, 5.) + .55 * wander(n, rng, 13.)); skin_ = bp(w, 140, 1300, 1) * g * e ** 1.2                               # the grain of the skin
        j = slip(dur, [(0, jud[0]), (dur * .45, jud[0] * 1.5), (dur, jud[1])], rng, 1.6); j = unit(j) * e ** 1.6 * (.62 + .38 * wander(n, rng, 1.3)); k = np.zeros(n); place(k, C(*cloth), .05); k = upto(k, n) * e ** .8                      # it catches and lets go; wet cloth
        h = hull(seed, lo, 1300., 40, .75); dry = to(skin_, -21.5) + to(j, -20.5) + to(k, -23.5); a = signal.fftconvolve(dry, h)[:n]; low = lp(hp(coloured(n, rng, -5., None, 24), 30, 2), 95, 2) * e ** .8 * (1 + .4 * wander(n, rng, 1.)); y = to(dry, -23) + to(a, -20.5) + to(low, -26)
        for t0, d, r, at_, v in skin: z = P(t0, d, r); z = signal.fftconvolve(lp(z, 900, 1), h)[:len(z)]; place(y, to(fade(z, .3 * len(z) / SR, .5 * len(z) / SR), -24.5), at_, v)
        y = mono(space(y, ROOM, .22, 1., 0.))[:n]; y = eq(lp(hp(y, 38, 2), 2300, 2), ('low', 105, -4), ('peak', 380, 3, .8), ('high', 1500, -4)); X.append(fade(limit(y, peak(y) - 4, .006, .08), .025, dur * .3))
    put(names('rub', 2), X, 'hull', (['owl_cloth4', 'pontoon', 'synth'], ['owl_cloth6', 'pontoon', 'synth']), top=-4., lu=-18., note='something large sliding along the hull', kbps=48)

def scratch_glass():
    """one nail, one slow line down the port, with the water between: it sticks and lets go a hundred times a second, and the pane sings back"""
    rng = np.random.default_rng(681); d = 1.62; n = secs(d); t = tt(n); e = np.maximum(0, curve([(0, 0), (.03, .55), (.12, .8), (.45, .62), (.62, 1.), (.66, .35), (.75, .9), (1.2, .7), (1.45, .9), (1.52, .15), (d, 0)], n, smooth=.012))
    x = slip(d, [(0, 118), (.4, 96), (.64, 150), (.70, 92), (1.2, 74), (1.5, 58), (d, 50)], rng, .12); x = unit(hp(x, 300, 1)); g = bp(white(n, rng), 900, 5200, 1) * (.35 + np.minimum(1.5, np.sqrt(np.maximum(0, uniform_filter1d(x ** 2, 90)))))       # the nail's own rasp, in step with the slips
    c = np.linspace(0, 1, n); f1 = curve([(0, 2050), (.6, 1880), (.68, 2140), (1.5, 1330), (d, 1250)], n, smooth=.03); y = hp(tract(unit(x) + .55 * unit(g), [f1, f1 * 1.62], (60, 110), 512, 128), 900, 2); y = unit(y) + .4 * unit(signal.fftconvolve(y, modes((1187, 1743, 2391, 3105), .09, .2, rng, .2))[:n])
    ph = 2 * np.pi * np.cumsum(f1 * (1 + .009 * wander(n, rng, 9.))) / SR; q = np.clip(curve([(0, 0), (.08, .1), (.2, 1.), (.46, .7), (.58, 0), (.67, 0), (.74, 1.), (1.02, .8), (1.3, .35), (1.48, 0), (d, 0)], n, smooth=.02), 0, 1); y = y + .8 * unit((np.sin(ph) + .2 * np.sin(2 * ph + 1)) * q * (.45 + .55 * uniform_filter1d(g ** 2, 200) / np.percentile(uniform_filter1d(g ** 2, 200), 95)))        # where the nail holds the same angle for a while, it squeals
    y = y * e * (1 + .25 * wander(n, rng, 9.)); y = lp(hp(y, 520, 2), 3000, 2); y = mono(space(y, hall((.5, .5, .25), .001, 682, .004, 3500, 5, .02), .35, 1., 0.))[:n]; y = fade(y, .008, .12); save('scratch_glass', y * db(-25.5 - moment(y)), 'glass', 'synth', note='a fingernail down the window, outside', kbps=64)

# ---------------------------------------------------------------- two beds. Rings like those of the boat; the game overlaps their ends (see seam in dsp.py)
def dread():
    """Nothing you could name. Low tones around the boat's own D and A, each beating slowly against its double, each giving way to its neighbour a half-step up and coming back, all on slow clocks of their own, so that it is never the same chord twice; pressure, and air that moves like a sleeper's"""
    T = 15 * LAP; n = secs(T); t = tt(n); rng = np.random.default_rng(691); y = np.zeros((2, n)); slow = lambda k, p: 2 * np.pi * k * t / T + p
    def tone(f, g, e, i):
        """one low tone and its double 0.66 Hz above; both close at the loop point. e: its swell, left and right"""
        q = rng.uniform(0, 6, 4); a = np.sin(2 * np.pi * grid(f) * t + q[0] + .35 * np.sin(slow(1 + i % 3, q[1]))) + .34 * np.sin(2 * np.pi * (grid(f) + 1 / LAP) * t + q[2]); return g * a * e
    for i, (f, g, up, h, k) in enumerate(((73.42, .72, 77.78, .58, 3), (110.0, .64, 116.54, .52, 2), (146.83, .68, 155.56, .60, 5), (220.0, .56, 233.08, .48, 3), (293.66, .52, 311.13, .46, 4), (440.0, .19, 466.16, .14, 1))):       # pairs that take turns: together they would flutter
        p = rng.uniform(0, 2 * np.pi); w = np.stack([slow(k, p), slow(k, p + .9)]); y += tone(f, g, .10 + .90 * (.5 + .5 * np.cos(w)) ** 1.6, i) + tone(up, h, (.5 - .5 * np.cos(w)) ** 1.9, i + 1)
    for i, (f, g, k, d) in enumerate(((36.71, .42, 1, .35), (55.0, .48, 2, .7), (174.61, .24, 2, .95), (349.23, .30, 5, .95), (415.3, .18, 3, .97))): p = rng.uniform(0, 2 * np.pi); y += tone(f, g, 1 - d * (.5 + .5 * np.cos(np.stack([slow(k, p), slow(k, p + 1.1)]))), i)
    noise = lambda sl, lo, f: around(ring(coloured(secs(T + 1.5), rng, sl, 2, lo), T), f); w = noise(-5., 28, lambda x: lp(hp(x, 30, 2), 105, 2)) * (.75 + .25 * np.sin(slow(2, 1.)))
    air = noise(-2.4, 20, lambda x: bp(x, 420, 1700, 1)) * (.25 + .75 * np.stack([.5 - .5 * np.cos(slow(5, -q)) for q in (0., .5)]) ** 1.6)
    finish('dread', at(steady(y), -24.) + at(w, -30.) + at(air, -41.), ['synth'], kbps=64, note='barely there: low tones that lean on each other')

BEAT = 60 / 54
def hunt():
    """It is looking for you. A pulse like a door in another house, 54 to the minute, and something heavy grinding slowly from one side to the other"""
    P = 12 * BEAT; T = P + LAP; n = secs(T); t = tt(n); rng = np.random.default_rng(692); pre = 5 * BEAT; m = secs(pre + T + 1.); z = np.zeros(m); far = hall((2.6, 1.7, .5), .015, 693, .09, 620, 4, .10)
    def blow(f0, f1, d, g): u = tt(secs(1.)); x = np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-u / .07)) / SR) * np.exp(-u / d); x = drive(x + .35 * np.sin(2 * np.pi * np.cumsum(2.02 * f1 + 1.6 * (f0 - f1) * np.exp(-u / .05)) / SR) * np.exp(-u / (.7 * d)), 3.4) + 3.4 * lp(bp(white(len(u), np.random.default_rng(int(f0 * 10))), 170, 560, 1), 560, 2) * np.exp(-u / .055); return fade(x, .018, .3) * g
    for i in range(-5, 14):
        j = i % 12; a = (1., .74, .90, .70, .96, .78, .86, .66, 1., .80, .92, .60)[j]; place(z, blow(78, 47, .17, a), pre + i * BEAT); place(z, blow(92, 58, .10, a * (.42 if j % 2 else .34)), pre + i * BEAT + .345)                 # the second, smaller blow of each beat
    z = eq(lp(z, 620, 2), ('peak', 260, 6, .7), ('low', 70, -4)); w = conv(z, far)[:, :m]; q = wide(z) * .7 + w * rms(z) / rms(w) * .85; q = q[:, secs(pre):secs(pre) + n]; sway = lambda k, p=0.: np.sin(2 * np.pi * k * t / P + p)
    N = secs(T + 1.5); r = lambda sd: np.random.default_rng(sd); g = [signal.fftconvolve(np.pad(slip((N + SR) / SR, [(0, a), (T * .5, b), (T + 2.5, a)], r(sd), 1.4), 0), hull(sd, lo, 760., 34, .9))[SR:SR + N] for sd, lo, a, b in ((694, 58., 8.5, 13.), (695, 66., 11., 7.5))]       # two frames, two paces of sticking and letting go
    g = np.stack([around(ring(x, T), lambda v: eq(lp(hp(v, 45, 2), 760, 2), ('low', 90, -5), ('peak', 380, 4, .8))) for x in g]); g = np.stack([unit(g[0]), unit(g[1])]); side = .5 + .5 * sway(1, -.8); e = (.30 + .70 * (.5 + .5 * sway(2, .6)) ** 1.5)
    k = np.stack([g[0] * np.cos(side * np.pi / 2) + g[1] * .35 * np.sin(side * np.pi / 2), g[1] * np.sin(side * np.pi / 2) + g[0] * .35 * np.cos(side * np.pi / 2)]) * e; low = around(ring(coloured(N, rng, -5., 2, 26), T), lambda x: lp(hp(x, 28, 2), 92, 2)) * (.5 + .5 * (.5 + .5 * sway(2, .2)))
    dust = around(ring(coloured(N, rng, -2.5, 2), T), lambda x: bp(x, 350, 1500, 1)) * e; finish('hunt', at(steady(q), -24.5) + at(k, -27.) + at(low, -30.) + at(dust, -41.), ['synth'], kbps=64, note='it is looking for you: a pulse at 54 a minute, slow grinding')

# ---------------------------------------------------------------- music. The motif is that of music.py (fifth, octave, seventh, third: A D C# F#), which here never gets as far as its last note, or gets the wrong one
def wreck(m, dur, vel=.4, rr=0, **_):
    """a note of the piano that went down with the ship: its strings have slipped, each key by its own amount, the felt has rotted and there is water in the case"""
    m = I.midi(m); q = np.random.default_rng(int(m) * 7 + 3); a, b = q.uniform(-.20, .08), q.uniform(.08, .18) * q.choice([-1, 1]); x, y = I.piano(m + a, dur, vel, rr, 1.7), I.piano(m + a + b, dur, vel, rr + 1, 1.7); n = min(x.shape[1], y.shape[1]); x = x[:, :n] + .62 * y[:, :n]
    k = soft_thump(104, .16, q, .7); g = rms(x[:, :secs(.3)]) * .3 / rms(k); x[:, :min(n, len(k))] += k[:n] * g; return lp(x, 850 + 2500 * vel, 1)
def cold(name, m, dur, vel=.4, attack=1., release=1.6, **k):
    """bowed strings without their fifth partial. That overtone is a major third, and a long low D that carries an F sharp comforts you; without it the note is only there"""
    f = I.hz(I.midi(m)); return eq(I.bowed(name, m, dur, vel, min(attack, dur * .5), release, **k), ('peak', 5 * f, -20., 8.), ('peak', 10 * f, -16., 9.), ('peak', 15 * f, -12., 10.))
def phrase(notes, dur):
    """notes: (seconds, name, held, strength), played on the wreck's piano into a buffer of its own, so that it can also be given back slower"""
    y = np.zeros((2, secs(dur)))
    for i, (t, m, d, v) in enumerate(notes): place(y, wreck(m, d, v, i), float(t))
    return y
FAR = hall((7.5, 5., 1.1), .09, 701, .30, 1500, 0)
def copied(x, r=.794):
    """what the deep makes of it: the same playing, slower and a third lower, from very far away"""
    y = speed(lp(x, 2400, 1), r); return conv(lp(hp(y, 90, 2), 1000, 1), FAR, 5.)
def music_dread():
    """Night. Somebody tries the first notes of the old song on the piano in the wreck, and stops. After a while it comes back out of the dark, too slow and too low, and with an ending that nobody played"""
    p = Piece('music_dread', 60, 4, 16, 8.4, 702); B = lambda st, nm, t, n, d, v, at_=3.5, rel=3.8, **k: p.lay(st, t, cold(nm, n, d, v, at_, rel, **k))
    a = phrase(((0., 'A3', 1.9, .46), (1.75, 'D4', 2.6, .50), (4.15, 'C#4', 3.4, .43)), 10.); p.lay('piano', 4.6, a); p.lay('other', 14.6, copied(a))                                         # fifth, octave, seventh. And then nothing
    p.lay('other', 23.5, copied(phrase(((0., 'F3', 5., .36),), 7.)))                                                                                     # the ending it has made up
    p.lay('piano', 30.2, phrase(((0., 'A4', 1.3, .36), (1.25, 'D5', .9, .42), (2.15, 'D5', .35, .27), (2.72, 'D5', 1.1, .20)), 5.))                                                     # a key that sticks
    p.lay('piano', 37.2, phrase(((0., 'D1', 6., .27), (.03, 'D2', 6., .20)), 9.))
    p.lay('piano', 42.8, phrase(((0., 'A3', 1.6, .40), (1.6, 'D4', 2.2, .45), (3.75, 'C4', 2.4, .40), (6.1, 'F#3', 4.2, .36)), 12.)); p.lay('other', 55.2, copied(phrase(((0., 'A3', 1.6, .40), (1.6, 'D4', .9, .45)), 3.4)))      # this time the seventh is flat and the third is the old one: it no longer fits. The answer breaks off too
    p.lay('piano', 62.4, phrase(((0., 'A4', 2.2, .30), (2.3, 'Eb5', 5., .26)), 9.))
    B('low', 'bass', .0, 'D1', 5.2, .42, 3.4, 3.8, swell=2., dark=1.4); B('low', 'cello', .5, 'D2', 4.6, .30, 3.4, 3.2, dark=1.7)
    B('low', 'bass', 17.4, 'D1', 8.4, .38, 4., 3.6, swell=2., dark=1.5); B('low', 'cello', 19.6, 'Eb2', 6., .36, 3.4, 3.4, swell=4., dark=1.6)
    B('low', 'bass', 38.4, 'D1', 8.4, .42, 4., 4., swell=3., dark=1.4); B('low', 'cello', 40.2, 'Eb2', 7., .38, 3.6, 3.8, swell=4., dark=1.5); B('low', 'cello', 42.4, 'A2', 5., .28, 3.2, 3.4, swell=3., dark=1.6); B('thin', 'viola', 44.8, 'G#3', 4., .20, 2.8, 2.8, dark=2.)
    B('low', 'cello', 59.6, 'D2', 7.6, .32, 3.4, 4.4, dark=1.6); B('low', 'cello', 61., 'Eb2', 7., .30, 3.8, 4.2, dark=1.6); B('thin', 'violin', 63.4, 'G#4', 4.2, .12, 3., 3.4, dark=2.2)
    for t, n, d in ((.4, 'D1', 4.6), (38.6, 'D1', 7.5)): p.lay('sub', t, I.sub(n, d, .5, 3.4, 4.))
    m = lp(speed(decode(os.path.join(I.LIB, 'VSCO 1 Percussion/varMetal/Gong/gong_scrape_1.wav'), ch=2), .30), 1100, 2)[:, :secs(9.)]; p.lay('metal', 33.2, fade(m[:, ::-1], 4., .8) / rms(m) * .05); p.lay('metal', 51.6, fade(m, .4, 6.) / rms(m) * .03)               # the wreck shifts
    p.b['piano'] = lp(drifted(p.b['piano'], .0040, .27, 5), 2600, 1)
    p.finish(dict(piano=(-21., .8), other=(-26., .25), low=(-26.5, .5), thin=(-34., 1.), sub=(-39., 0.), metal=(-38., 1.)), hall((6.2, 4.4, 1.2), .045, 703, .14, 2800), lu=-22., air=0., low=-2., ride=[(0, -2), (6, 0), (34, 0), (46, 1.), (58, 0), (72, -2)], note='the piano in the wreck; the old motif, unfinished', lib=('vsco2', 'synth'), out=4.5)

def voice(line, dur, seed, size=1.):
    """a far voice without words, for one long line: (seconds, note) steps with glides between them, None is a breath. Five singers who are nearly one"""
    n = secs(dur); t = tt(n); y = np.zeros(n); T_ = [a for a, _ in line]
    for v in range(5):
        rng = np.random.default_rng(seed + v); e = np.zeros(n); last = next(I.midi(q) for _, q in line if q); m = np.full(n, float(last))
        for (a, q), z in zip(line, T_[1:] + [dur]):
            i, j = secs(a), min(n, secs(z)); last = I.midi(q) if q else last; m[i:] = last; e[i:j] = 1. if q else 0.
        m = uniform_filter1d(uniform_filter1d(m, secs(.13)), secs(.11)); e = np.clip(uniform_filter1d(uniform_filter1d(e, secs(.55)), secs(.35)), 0, 1); since = np.zeros(n)
        for a in T_: since[secs(a):] = t[secs(a):] - a
        m = m + .30 * np.clip((since - .5) / 1.2, 0, 1) * np.sin(2 * np.pi * np.cumsum(4.9 + .35 * wander(n, rng, .5)) / SR + v) + .06 * wander(n, rng, 2.) + (-.085, .05, 0., .095, -.04)[v]; f = 440 * 2 ** ((m - 69) / 12); ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros(n)
        for h in range(1, 9): x += np.sin(h * ph + h) * h ** -.9 * np.clip((5200 - h * f) / 800, 0, 1)
        o = .5 + .5 * wander(n, rng, .25); x = x / rms(x) + .16 * unit(coloured(n, rng, -1.)); x = tract(x, [np.maximum(560 + 240 * o, f * 1.06) / size, (1080 + 280 * o) / size, 2800 / size, 3600 / size], (140, 130, 190, 260)); y += np.roll(x * e ** 1.3, secs((0., .031, .012, .047, .022)[v]))
    return y / rms(y)
def music_dark():
    """Title. The theme an octave down and a third slower: the drowned piano begins alone, the cellos take it over, and when the water opens there is a voice in it. It stops on the flat second, over the abyss"""
    p = Piece('music_dark', 44, 4, 14, 5.2, 711, {4: 1.03, 12: 1.04}); T = p.time; W = lambda text, bar, v, **k: p.line('piano', wreck, text, bar, vel=v, ped=4, loose=.014, **k); S = lambda st, nm, text, bar, v, at_=.8, rel=1.6, **k: p.line(st, lambda n, d, u: cold(nm, n, d, u, at_, rel, **k), text, bar, vel=v, loose=0., shape=.10)
    W('A3:1.5 D4:2.5 C#4:2 F3:2 E3:4', 2, .50); W('D1+D2:4 r:4 A1:4', 2, .40); W('D1+D2:4 Bb1:4 Eb2:4 G1:4 A1:4 F1:4 Bb1:2 A1:2 A1+E2:4 D1+D2:4 r:4', 5, .40)
    W('r:2.5 D5:.5@.30 C#5:1@.30 r:4 r:3 D5:1@.28 r:4 C#4:1.5 F4:1.5 E4:1 A3:3 Bb3:1 D4:1.5 C#4:1.5 Bb3:1 A3:4', 5, .46, shape=.04); W('A3:1.5@.44 D4:1.5@.42 C4:1@.38 r:1 A3:1@.34 Eb4:6@.36', 13, .4)
    S('tune', 'cello', 'A2:1.5 D3:1.5 C#3:1 F2:3 A2:1 Bb2:1.5 Eb3:1.5 D3:1 G2:3 A2:.5 Bb2:.5 C#3:1.5 F3:1.5 E3:1 A2:3 Bb2:1 D3:1.5 C#3:1.5 Bb2:1 A2:4', 5, .50, .45, 1.3, dark=1.35, swell=1.5)
    S('over', 'viola', 'Bb3:1.5 Eb4:1.5 D4:1 G3:3 A3:.5 Bb3:.5 C#4:1.5 F4:1.5 E4:1 A3:3 Bb3:1 D4:1.5 C#4:1.5 Bb3:1 A3:4', 7, .36, .5, 1.4, dark=1.7, swell=1.5)                                      # an octave above them, for speakers that have no bass
    S('low', 'bass', 'D1:8 D1:4 A1:4 D1:4 Bb1:4 Eb1:4 G1:4 A1:4 F1:4 Bb1:2 A1:2 A1:4 D1:4 D1:6', 1, .46, 2.2, 2.6, dark=1.4, swell=2.); S('low', 'cello', 'D2:8 D2:4 E2:4', 1, .34, 2.6, 2.6, dark=1.6)
    S('mid', 'viola', 'F3:4 D3:4 G3:4 D3:4 E3:4 C3:4 D3:2 E3:2 E3:4 F3:4 G#3:5', 5, .34, 1.4, 2.4, dark=1.6)
    chords(p, 'pad', 1, 'D2 A2 D3 | D2 A2 F3 | D2 A2 F3 | A2 E3 | D3 F3 A3 | D3 F3 Bb3 | Eb3 G3 Bb3 | D3 G3 Bb3 | E3 A3 C#4 | F3 A3 C4 | D3 G3 Bb3 | E3 A3 | D3 A3 Bb3 | D3 A3 Eb4', 4, .5, 720, open_=.35)
    q = 60 / 44; h = T(9, 1.); L = [(0., 'Bb4'), (q, 'D5'), (2 * q, 'F5'), (4 * q, 'E5'), (6.6 * q, 'D5'), (9.5 * q, 'C#5'), (12 * q, 'A5'), (14 * q, 'F5'), (16.4 * q, None), (17.5 * q, 'D5'), (19 * q, 'Eb5'), (22. * q, None)]; d = 23.5 * q; v = voice([(a + .4, b_) for a, b_ in L], d, 712); far = conv(lp(v, 3000, 1), FAR, 4.); near = conv(lp(v, 3600, 1), hall((4.5, 3.8, 1.4), .06, 713, .10, 4200, 0), 2.); far[:, :near.shape[1]] += near[:, :far.shape[1]] * rms(far) / rms(near) * .8; p.lay('voice', h - .4, far)
    for a, b_ in zip(L, L[1:]):                                                                                     # a real section of violins breathes underneath the voice, so that it is never quite sure what it was
        if a[1]: p.lay('halo', h + a[0], I.bowed('violin', a[1], b_[0] - a[0] + .1, .20, .7, 1.4, 1., 2.)); p.log.append((h + a[0], h + b_[0], I.midi(a[1]), 'voice'))
    for b_, n, dd in ((1, 'D1', 9.), (5, 'D1', 4.6), (6, 'Bb1', 4.6), (7, 'Eb1', 4.6), (8, 'G1', 4.6), (9, 'A1', 4.6), (10, 'F1', 4.6), (12, 'A1', 4.8), (13, 'D1', 9.)): p.lay('sub', T(b_), I.sub(n, dd, .5, 1.6, 2.4))
    p.b['piano'] = lp(drifted(p.b['piano'], .0030, .23, 6), 3000, 1)
    p.finish(dict(piano=(-21., .7), tune=(-23.5, .5), over=(-28.5, .7), low=(-26.5, .4), mid=(-31., .6), pad=(-30.5, .35), voice=(-28.5, .25), halo=(-34., 1.), sub=(-37., 0.)), hall((5.6, 4.4, 1.5), .04, 714, .09, 4200), lu=-19.8, air=1., low=-1., ride=[(0, -4), (8, -1.5), (24, 0), (46, 1.2), (60, 1.6), (70, -1), (81, -3)], note='the title theme an octave darker; D minor, ends open', lib=('vsco2', 'synth'), out=5.)

ALL = [knock, knock_in, step_wet, flicker, lamp_die, power, tape, breath_other, whisper, answer_breath, sting, sting_soft, riser, rub, scratch_glass, dread, hunt, music_dread, music_dark]
if __name__ == '__main__':
    import sys
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
