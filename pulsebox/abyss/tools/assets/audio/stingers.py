# Interface sounds and small musical rewards. They share the music's instruments and its motif (fifth, octave, seventh, third).
import numpy as np
from dsp import *
from foley import pick
import instruments as I

WET = hall((3.2, 2.6, 1.3), .02, 91, .05, 7000)
def tap(f, dur=.05, rng=None, hard=1.):
    """a fingertip on a small piece of wood: a few quickly damped modes and a breath of skin noise"""
    n = secs(.16); t = tt(n); y = sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-t / (dur * d)) for r, a, d, p in ((1, 1, .26, 0), (2.76, .62, .15, 1), (5.4, .3 * hard, .09, 2), (8.9, .12 * hard, .06, 3)))
    y += lp(white(n, rng), 2600, 1) * np.exp(-t / .005) * .6 * hard; y[:22] *= np.linspace(0, 1, 22); return fade(y, .0004, .05)
def ui():
    rng = np.random.default_rng(31); P = {}
    y = tap(560, .055, rng, .6); P['ui_click'] = limit(y, peak(y) - 4, .0008, .03)         # so short that it needs some weight to be noticed at all
    cloth = lambda t, d, r: (lambda x: x / np.abs(x).max())(fade(speed(pick('owl_cloth4', t, d, 500, 7000, 2), r), .03, d * .6)); h = lambda n, v: mono(I.harp(n, .5, v))
    def two(a, b, na, nb, c):                                     # wood, cloth and two nearly silent harp notes: up to open, down to close
        y = np.zeros(secs(.62)); place(y, c, 0., .13); place(y, tap(a, .05, rng, .7), .01, .55); place(y, tap(b, .05, rng, .7), .085, .5)
        for n, t in ((na, .02), (nb, .1)): x = h(n, .4); place(y, fade(x, .002, .3) / np.abs(x).max(), t, .34)
        return fade(y, .001, .25)
    P['ui_open'] = two(430, 610, 'A4', 'D5', cloth(.5, .3, 1.15)); P['ui_close'] = two(610, 410, 'D5', 'A4', cloth(1.1, .3, .95))
    y = np.zeros(secs(.36)); place(y, tap(205, .1, rng, .45), 0., 1.); place(y, tap(172, .11, rng, .4), .115, .85); P['ui_deny'] = fade(lp(y, 1500, 2), .001, .12)
    for k, x in P.items(): x = eq(hp(x, 90, 2), ('high', 5000, -3)); save(k, x * db({'ui_click': -4}.get(k, -6) - peak(x)), 'ui', ['synth'] + (['owl_cloth4', 'vsco2'] if k in ('ui_open', 'ui_close') else []), note='')

def mix(dur, parts, wet=.32, bright=0.):
    """parts: (seconds, stereo audio, gain dB)"""
    y = np.zeros((2, secs(dur)))
    for t, x, g in parts: place(y, x, float(t), db(g))
    y = space(y, WET, wet * .9, 1., 0.)[:, :secs(dur)]; return mono(eq(hp(y, 45, 2), ('high', 5000, bright)))
def run(f, notes, t0, step, vel, dur=2.5, g=0., grow=.03): return [(t0 + i * step + .006 * (i % 3), f(n, dur, vel + grow * i), g) for i, n in enumerate(notes)]
def out(id, y, top, tail, sources=('vsco2',), note='', kbps=None): y = limit(y * db(top + 1.5 - peak(y)), top); save(id, fade(y, .002, tail), 'stinger', list(sources), note=note, kbps=kbps)

def rewards():
    H, G, P, B = I.harp, I.glock, I.piano, I.bowed
    d = hp(src('drops', 6.56, .3), 160, 2); d = wide(d / np.abs(d).max()) * db(-30)
    out('catch_small', mix(2.3, [(0., d, 0.)] + run(H, ['D5', 'A5', 'F#6'], .05, .115, .5, 1.8) + [(.28, G('A6', 1.4, .2), -7)], .3), -5., 1.1, ('vsco2', 'drops'), 'a fifth and a third, light as spray')
    out('catch_rare', mix(5., [(0., I.pad(['D3', 'A3', 'E4', 'F#4'], 2.2, .5, .5, 2.4, 1), 1.)] + run(H, ['D4', 'A4', 'C#5', 'E5', 'F#5', 'A5', 'D6'], .05, .105, .4, 3.) + [(.95, P('A4', 1.1, .55), 1.), (1.4, P('D5', .5, .6), 1.), (1.62, P('C#5', .5, .55), 1.), (2.0, P('F#5', 2.6, .62), 2.), (1.0, G('E6', 2.5, .22), -6), (2.02, G('C#7', 2.4, .18), -8),
        (.5, B('violin', 'F#5', 2.2, .4, .9, 1.8, 3), -8), (.5, B('viola', 'A4', 2.2, .4, .9, 1.8, 3), -8), (.3, B('cello', 'D3', 2.4, .45, .8, 1.8, 2), -6)], .4), -4., 2., note='the motif blooming in D major')
    out('level_up', mix(4.6, [(0., B('cello', 'G2', 1.1, .5, .15, .7), -5), (0., B('viola', 'D4', 1.1, .45, .2, .7), -8), (0., B('viola', 'B3', 1.1, .45, .2, .7), -8), (0., P('G2', 1.3, .5), 0.), (1.24, B('cello', 'D3', 1.7, .55, .15, 1.6), -5), (1.24, B('viola', 'F#4', 1.7, .5, .2, 1.6), -8), (1.24, B('violin', 'A4', 1.7, .5, .2, 1.6), -8), (1.24, P('D2', 2.6, .55), 0.), (1.24, P('D3', 2.6, .5), 0.)]
        + run(P, ['B4', 'D5', 'E5', 'G5'], .02, .3, .5, .8, 1.) + [(1.24, P('A5', 2.6, .66), 2.), (1.27, P('F#5', 2.6, .5), 0.)] + run(H, ['D5', 'F#5', 'A5', 'D6', 'F#6'], 1.3, .07, .38, 2.4), .34), -4., 1.9, note='plagal lift, G to D')
    out('discovery', mix(7.4, [(0., I.sub('D2', 3.4, .5, 1.2, 2.6), -9.), (0., I.pad(['D3', 'A3', 'E4', 'G#4'], 3.6, .55, 1.5, 3., 2), 3.), (.1, B('cello', 'D3', 3.4, .5, 1.3, 2.4, 3), -4), (.1, B('cello', 'A2', 3.4, .45, 1.3, 2.4, 3), -5), (.9, B('viola', 'E4', 3., .45, 1.3, 2.3, 3), -8), (1.4, B('violin', 'G#5', 2.6, .35, 1.4, 2.3, 3), -13),
        (.9, P('A4', 1.4, .5), 2.), (1.75, P('D5', 1.2, .55), 2.), (2.55, P('C#5', 1.3, .5), 2.), (3.35, P('F#4', 3.6, .5), 2.), (.95, H('D4', 3, .35), -2), (1.78, H('A5', 3, .3), -3), (3.38, H('D6', 3, .28), -4), (3.4, G('G#6', 3., .13), -9)], .5), -4., 3., note='something vast comes into view: the motif over a raised fourth')
    out('quest_done', mix(5.4, [(0., B('cello', 'E3', .95, .5, .2, .6), -6), (0., B('viola', 'G4', .95, .45, .25, .6), -9), (.0, P('E2', 1.1, .5), 0.), (1.05, B('cello', 'A2', .95, .5, .2, .6), -6), (1.05, B('viola', 'G4', .95, .45, .25, .6), -9), (1.05, P('A2', 1.1, .5), 0.), (2.1, B('cello', 'D3', 1.7, .5, .2, 1.9), -5), (2.1, B('viola', 'F#4', 1.7, .45, .25, 1.9), -8), (2.1, B('violin', 'E5', 1.7, .35, .4, 1.9), -12), (2.1, P('D2', 3., .5), 0.),
        (0., P('F#5', .8, .55), 1.), (.52, P('G5', .5, .5), 1.), (.79, P('F#5', .3, .45), 1.), (1.05, P('E5', .8, .55), 1.), (1.58, P('C#5', .5, .5), 1.), (2.1, P('D5', 3., .6), 2.), (2.13, P('A4', 3., .42), 0.)] + run(H, ['D4', 'A4', 'E5', 'F#5', 'A5'], 2.16, .085, .36, 2.8), .36), -4., 2.2, note='a quiet full close in D')

def research():
    """the camera and the notebook: a sparkle for a perfect picture, pencil and a warm chord for a finished note"""
    V, H, G, P, B, Q = I.vibes, I.harp, I.glock, I.piano, I.bowed, I.squeeze
    out('photo_star', mix(2.4, [(0., I.pad(['D4', 'A4', 'E5'], .7, .4, .12, 1.2, 7), -5.), (.0, V('A5', 1.6, .42), 0.), (.085, V('D6', 1.7, .46), 0.), (.18, V('F#6', 1.9, .5), 1.), (.0, H('A4', 1.4, .32), -4), (.09, H('D5', 1.5, .32), -4), (.185, H('F#5', 1.8, .36), -3), (.30, G('E7', 1.3, .12), -7)], .3, -2.), -8., 1.2, ('vcsl', 'vsco2', 'synth'), 'three stars: small and warm', 80)
    k = lp(hp(src('pencil', .32, .93, member='flac/pencil_write.flac'), 240, 2), 6800, 2); k = limit(k, peak(k) - 5, .002, .04); k = fade(k / np.abs(k).max(), .02, .05); t0 = .92
    y = mix(3.6, [(t0, P('D3', 1.7, .42), 0.), (t0 + .02, P('A3', 1.6, .36), -1.), (t0 + .045, P('F#4', 1.6, .4), 0.), (t0 + .075, P('C#5', 1.7, .44), 1.), (t0 + .02, B('cello', 'D3', 1.2, .42, .25, 1.1), -8), (t0 + .02, B('viola', 'A3', 1.2, .38, .3, 1.1), -11), (t0 + .03, Q('F#4', 1.1, .35, .2, .9, 1.), -12), (t0 + .03, Q('E4', 1.1, .32, .25, .9, 1.), -14), (t0 + .30, V('F#5', 1.5, .26), -7)], .3, -1.)
    w = np.zeros(len(y)); place(w, k, .0); y = y * db(-6 - peak(y)) + w * db(-15); out('note_done', y, -5., 1.3, ('pencil', 'vsco2', 'vcsl', 'synth'), 'pencil, then the thought settles', 80)

ALL = [ui, rewards, research]
if __name__ == '__main__':
    import sys
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
