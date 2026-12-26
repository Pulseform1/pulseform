# The score of ABYSS: short pieces composed for this game and rendered from CC0 instrument recordings (see instruments.py).
# One motif runs through all of them: fifth, octave, seventh, third. Bright over the island (A D C# F#), minor at night, and in the deep its
# last note slips a half-step the wrong way.
# Notation: "A4:1.5 D5:1.5 r:1 D3+A3:4@.4" is a line of notes with lengths in beats, r is a rest, + stacks a chord, @ sets the strength.
import numpy as np
from dsp import *
import instruments as I

class Piece:
    def __init__(s, id, bpm, beats, bars, tail, seed, slow={}):
        s.id, s.beats, s.rng = id, beats, np.random.default_rng(seed); q = 60 / bpm; L = [q * beats * slow.get(b, 1.) for b in range(1, bars + 2)]; s.start = np.concatenate([[0], np.cumsum(L)]); s.len = L; s.n = secs(s.start[bars] + tail); s.b, s.log = {}, []
    def time(s, bar, beat=1.):
        x = (bar - 1) * s.beats + beat - 1; b = int(x // s.beats); b = min(b, len(s.len) - 1); return float(s.start[b] + (x - b * s.beats) / s.beats * s.len[b])
    def lay(s, stem, t, x, g=0.): place(s.b.setdefault(stem, np.zeros((2, s.n))), x, float(max(0, t)), db(g))
    def line(s, stem, f, text, bar, beat=1., vel=.5, ped=None, loose=.009, gain=0., shape=0., **k):
        """play a line of notes with f(note, seconds, strength). ped: hold every note until the pedal lifts, every ped beats. shape: swell the line towards its middle"""
        x = (bar - 1) * s.beats + beat - 1; toks = text.split(); total = sum(float(t.split('@')[0].split(':')[1]) for t in toks); x0 = x
        for i, tok in enumerate(toks):
            tok, v = (tok.split('@') + [None])[:2]; notes, d = tok.split(':'); d = float(d); at = lambda u: s.time(1, u + 1)
            if notes != 'r':
                t = at(x); end = at((np.floor(x / ped + 1e-6) + 1) * ped) + .12 if ped else at(x + d); nx = toks[i + 1].split('@')[0].split(':')[0].split('+') if i + 1 < len(toks) else ['r']
                if ped and 'r' not in nx and any(abs(I.midi(a) - I.midi(b)) == 1 for a in nx for b in notes.split('+')): end = min(end, at(x + d) + .22)      # let go before the line moves by a half-step
                u = float(v or vel) + shape * np.sin(np.pi * (x - x0) / total); u += (.035 if abs(x % s.beats) < 1e-6 else 0) + s.rng.normal(0, .018)
                if f is I.piano: k['rr'] = k.get('rr', 0) + 1                                          # never the same recording twice in a row
                for j, nt in enumerate(notes.split('+')):
                    s.log.append((t, end, I.midi(nt), stem)); s.lay(stem, t + s.rng.normal(0, loose) + j * .011 * (loose > 0), f(nt, max(.2, end - t), float(np.clip(u - .02 * j, .05, 1)), **k), gain)
            x += d
    def finish(s, levels, ir, lu=-19., air=0., low=0., ride=None, note='', lib=('vsco2', 'synth'), kbps=None, out=4.):
        """levels: stem -> (loudness in LUFS, reverb amount); ride: (seconds, dB) moves of the conductor's hand"""
        dry, wet = np.zeros((2, s.n)), np.zeros((2, s.n))
        for k, x in s.b.items(): l, w = levels[k]; x = x * db(l - lufs(x)); dry += x; wet += w * x
        w = conv(hp(wet, 90, 1), ir, 0.); y = dry + w * rms(dry) / max(rms(w), 1e-9) * min(1., .9 * rms(wet) / rms(dry)); y = eq(hp(y, 27, 2), ('low', 110, low), ('high', 2100, air * .8), ('high', 5200, air)); y = y * curve(ride, s.n, True, 1.5) if ride else y; y = fade(y, .01, min(out, s.n / SR * .1))
        y = y * db(lu - lufs(y)); y = limit(y, -2., .006, .15); save(s.id, limit(y * db(lu - lufs(y)), -2., .006, .15), 'music', list(lib), kbps=kbps, note=note)
piano, harp, glock = I.piano, I.harp, I.glock
def strings(name, attack=.45, release=.9, **k): return lambda n, d, v, **q: I.bowed(name, n, d, v, **{**dict(attack=min(attack, d * .5), release=release), **k, **q})
def chords(p, stem, bar, text, dur, vel=.5, seed=0, **k):
    """pad chords, one after the other: 'D3 A3 E4 | ...' ; each lasts dur beats and overlaps the next"""
    for i, c in enumerate(text.split('|')):
        a, b = p.time(bar, 1 + i * dur), p.time(bar, 1 + (i + 1) * dur); p.log += [(a, b, I.midi(n), stem) for n in c.split()]; p.lay(stem, a, I.pad(c.split(), b - a, vel, k.get('attack', 1.8), k.get('release', 2.8), seed + i, k.get('open_', 1.)))

def theme():
    """Menu. Quiet awe on the water, a long look outwards, and then the ground goes out from under it. D major that ends in D with a flat second."""
    p = Piece('music_theme', 58, 4, 23, 6., 101, {4: 1.05, 12: 1.06, 18: 1.12, 20: 1.03, 22: 1.08, 23: 1.15})
    chords(p, 'pad', 1, 'D3 A3 E4 F#4 | D3 A3 E4 F#4 | D3 A3 C#4 F#4 | D3 A3 B3 E4 | D3 F#3 A3 E4 | B2 F#3 A3 D4 | E3 G3 B3 F#4 | E3 G3 A3 D4 | F#3 A3 C#4 E4 | F#3 A3 B3 D4 | G3 A3 B3 D4 | E3 G3 A3 E4 | G3 B3 D4 F#4 | G3 A3 C#4 E4 | F#3 A3 C#4 E4 | F#3 B3 C#4 F#4 | G3 B3 D4 E4 | G3 A3 B3 E4', 4, .5, 200)
    chords(p, 'pad', 19, 'F3 A3 D4 E4 | F3 Bb3 D4 A4 | Eb3 Bb3 G4 | D3 F3 A3 E4 | D3 A3 Eb4', 4, .5, 230, open_=.55)
    P = lambda text, bar, v, **k: p.line('piano', piano, text, bar, vel=v, ped=4, **k)
    P('A4:1.5 D5:2.5 C#5:2 F#4:2 E4:4', 2, .5); P('D3+A3:4 D2+A2:4', 3, .34)                                             # alone on the water
    P('A4:1.5 D5:1.5 C#5:1 F#4:3 A4:1 B4:1.5 E5:1.5 D5:1 G4:3 A4:.5 B4:.5 C#5:1.5 F#5:1.5 E5:1 A4:3 B4:1 D5:1.5 C#5:1.5 B4:1 A4:4', 5, .54, shape=.07)
    P('D2:1 A2:1 F#3:2 B1:1 F#2:1 D3:2 E2:1 B2:1 G3:2 A2:1 E3:1 G3:1 D4:1 F#2:1 C#3:1 A3:2 B1:1 F#2:1 D3:2 G2:1 D3:1 B3:2 A1:1 E2:1 D3:1 C#3:1', 5, .38)
    P('G2:.5@.45 D3:.5 B3:.5 F#4:.5 A4:.5 F#4:.5 B3:.5 D3:.5 G2:.5@.46 E3:.5 A3:.5 C#4:.5 E4:.5 C#4:.5 A3:.5 E3:.5 F#2:.5@.47 C#3:.5 A3:.5 E4:.5 A4:.5 E4:.5 A3:.5 C#3:.5 B1:.5@.48 F#2:.5 D3:.5 C#4:.5 F#4:.5 C#4:.5 D3:.5 F#2:.5 E2:.5@.45 B2:.5 G3:.5 D4:.5 F#4:.5 D4:.5 G3:.5 B2:.5 A1:.5@.42 E2:.5 D3:.5 G3:.5 B3:1 A3:1', 13, .33)
    p.line('high', strings('violin', .5, 1.1, dark=1.15), 'B4:1 D5:1 F#5:2 E5:3 D5:1 C#5:2 A5:2 F#5:4 G5:2 F#5:1 E5:1 E5:4', 13, vel=.42, loose=0., shape=.16)   # the view opens
    p.line('low', strings('cello', .6, 1.1), 'C#4:4 D4:4 B3:4 E3:2 E3:2 D3:4 C#3:4 A2:4 B2:4 G2:4 A2:4 Bb2:4 G2:4 D2:4 A2:4 D2:5', 9, vel=.42, loose=0., shape=.12)
    p.line('mid', strings('viola', .6, 1.2), 'A3:4 A3:4 G3:4 G3:4 B3:4 A3:4 A3:4 F#3:4 B3:4 G3:4 A3:4 Bb3:4 Bb3:4 A3:4 A3:5', 9, vel=.36, loose=0., shape=.1)
    P('A4:1.5@.55 D5:1.5@.5 C5:1@.48 F4:4@.46 A4:1.5@.46 Eb5:2.5@.5 D5:1.5@.42 Bb4:1.5@.4 A4:1@.38 A3:1.5@.4 D4:1.5@.38 Eb4:5@.44', 19, .5)               # the same call, answered wrongly
    P('Bb1:1 F2:1 D3:2 G1:1 D2:1 Bb2:2 D2:1 Bb2:1 G3:2 D2:1 A2:1 F3:2 D1+D2:4', 19, .36)
    for b, n, v in ((20, 'A5', .16), (21, 'Bb5', .2), (22, 'A5', .18), (23, 'Bb5', .16)): p.lay('far', p.time(b), I.bowed('violin', n, 4.6, v, 1.8, 2.2, 3., 1.3))
    for b, n, d in ((1, 'D2', 3.6), (5, 'D2', 4), (9, 'F#1', 3.5), (10, 'B1', 3.6), (13, 'G1', 7.6), (15, 'F#1', 3.4), (16, 'B1', 3.6), (17, 'E1', 3.6), (18, 'A1', 4.), (19, 'Bb1', 3.6), (20, 'G1', 3.6), (21, 'D1', 14.5)): p.lay('sub', p.time(b), I.sub(n, d, .5))
    p.finish(dict(piano=(-20.5, .55), pad=(-27.5, .35), high=(-25., .8), low=(-25.5, .6), mid=(-29., .6), far=(-34., 1.), sub=(-37., 0.)), hall((4.6, 3.8, 1.7), .035, 301, .06, 7500), air=3., ride=[(0, -4), (10, -2), (20, -.8), (36, 0), (50, .5), (60, 2.5), (72, 3.2), (78, .2), (88, -1.5), (101, -3)], note='D major to D phrygian, 58 bpm')

def day_1():
    """Island by day. Open hands on the keys, a harp picking out the light. G major, 76 bpm."""
    p = Piece('music_day_1', 76, 4, 17, 5.5, 102, {4: 1.02, 12: 1.05, 16: 1.1, 17: 1.1}); P = lambda text, bar, v, **k: p.line('piano', piano, text, bar, vel=v, ped=4, **k); e = lambda s: ' '.join(f'{n}:.5' for n in s.split())
    P(e('G2 D3 A3 B3 D4 B3 A3 D3 G2 E3 G3 B3 D4 B3 G3 E3 G2 D3 A3 B3 D4 B3 A3 D3 G2 E3 G3 B3 D4 B3 G3 E3 G2 D3 G3 B3 D4 B3 G3 D3 F#2 D3 A3 D4 F#4 D4 A3 D3 E2 B2 G3 B3 D4 B3 G3 B2 C2 G2 E3 B3 D4 B3 E3 G2 B1 G2 D3 G3 B3 G3 D3 G2 A1 E2 C3 G3 A3 G3 C3 E2 C2 G2 E3 G3 B3 G3 E3 G2 D2 A2 G3 A3 C4 A3 G3 A2 E2 B2 G3 B3 D4 B3 G3 B2 C2 G2 E3 G3 D4 G3 E3 G2 B1 G2 D3 G3 D4 G3 D3 G2 A1 E2 C3 G3 D2 A2 G3 C4'), 1, .31, shape=.06)
    P('D5:1.5 G5:1.5 F#5:1 B4:3 r:1 D5:1 E5:1 G5:2 F#5:1.5 E5:.5 D5:2 B4:1.5 E5:1.5 D5:1 G4:2 A4:1 B4:1 D5:1.5 G5:1.5 F#5:1 E5:2 C5:2 G4:1 B4:1 E5:2 D5:3 r:1 G5:1.5 F#5:.5 E5:1 D5:1 E5:1.5 D5:.5 C5:1 G4:1 B4:1 D5:1 G5:2 A5:1 G5:1 E5:1 D5:1 B4:1 D5:1 G5:4', 3, .53, shape=.07); P('G1+D2+A2+B3:5', 17, .4)
    H = lambda text, bar, v=.34: p.line('harp', harp, text, bar, vel=v, ped=4); H('r:2 A5:1 D6:1 r:2.5 B5:.5 G5:1 r:2 A5:1 D6:1 r:2 D5:.5 G5:.5 B5:1', 1); H('r:3 B5:1 r:2 A5:.5 D6:.5 r:1 r:2.5 G5:.5 B5:1 r:2 D5:.5 E5:.5 G5:1', 5, .28); H('r:3 D6:.5 B5:.5 r:2 C6:.5 G5:.5 E5:1 r:2.5 G5:.5 B5:.5 E6:.5 r:1 A4:.5 C5:.5 D5:.5 G5:.5 A5:.5 D6:.5', 9, .3); H('r:2.5 B5:.5 D6:.5 G6:.5 r:3 G5:.5 D6:.5 r:2 D5:.5 G5:.5 B5:1 r:4 G4:.33 D5:.33 A5:.34 B5:.5 D6:.5 G6:1', 13, .32)
    chords(p, 'pad', 3, 'G3 B3 D4 A4 | G3 B3 E4 | G3 B3 D4 | F#3 A3 D4 | G3 B3 D4 | G3 B3 E4 | G3 B3 D4 | G3 A3 E4 | G3 B3 E4 | G3 A3 C4 D4 | G3 B3 D4 E4 | G3 C4 D4 E4 | G3 B3 D4 | G3 A3 C4 D4 | G3 A3 B3 D4', 4, .5, 260, attack=1.3)
    p.line('low', strings('cello', .5, .9), 'G2:4 F#2:4 E3:4 C3:4 B2:4 A2:4 C3:4 D3:2 C3:2 E3:4 C3:4 B2:4 A2:2 D3:2 G2:5', 5, vel=.42, loose=0., shape=.1); p.line('mid', strings('viola', .6, 1.), 'B3:4 A3:4 B3:4 G3:4 D4:4 C4:4 B3:4 A3:4 B3:4 G3:4 D4:4 C4:4 B3:5', 5, vel=.34, loose=0., shape=.1)
    p.line('high', strings('violin', .6, 1.1, dark=1.2), 'D5:4 C5:4 B4:4 A4:4 G4:4 G4:4 G4:4 A4:2 C5:2 B4:5', 9, vel=.3, loose=0., shape=.12)
    for b, n, d in ((5, 'G1', 2.8), (6, 'F#1', 2.8), (7, 'E1', 2.8), (8, 'C2', 2.8), (9, 'B1', 2.8), (10, 'A1', 2.8), (11, 'C2', 2.8), (12, 'D2', 3.), (13, 'E1', 2.8), (14, 'C2', 2.8), (15, 'B1', 2.8), (17, 'G1', 4.)): p.lay('sub', p.time(b), I.sub(n, d, .4, .5, 1.2))
    p.finish(dict(piano=(-20.5, .45), harp=(-27., .7), pad=(-29.5, .3), low=(-27., .5), mid=(-31., .5), high=(-31., .7), sub=(-39., 0.)), hall((3.4, 2.9, 1.5), .025, 302, .05, 8500), air=4.5, low=-1., ride=[(0, -2), (12, -.5), (28, .5), (44, 1.6), (50, .6), (58, -1)], note='G major, 76 bpm')

def day_2():
    """Rowing song. A barcarolle: the harp sways like a hull, the cellos sing, the piano answers from the shore. A major, 6/8."""
    p = Piece('music_day_2', 138, 6, 21, 5.5, 103, {2: 1.02, 10: 1.05, 18: 1.05, 20: 1.08, 21: 1.1}); H = lambda t, b, v=.36: p.line('harp', harp, t, b, vel=v, ped=6, shape=.05); w = lambda s: ' '.join(f'{n}:1' for n in s.split())
    H(w('A2 E3 C#4 E3 A3 C#4 A2 E3 B3 E3 A3 C#4 A2 E3 C#4 E3 A3 C#4 F#2 C#3 A3 C#3 E3 A3 D3 A3 E4 F#3 A3 D4 D3 B3 E4 G#3 B3 E4 C#3 G#3 B3 E3 G#3 B3 F#2 C#3 A3 C#3 E3 A3 B2 F#3 D4 F#3 A3 D4 E2 B2 A3 E3 G#3 B3'), 1)
    H(w('A2 E3 C#4 E3 A3 E4 G#2 E3 B3 E3 G#3 E4 F#2 C#3 A3 C#3 E3 A3 E2 C#3 A3 E3 A3 C#4 D3 A3 E4 F#3 A3 C#4 C#3 A3 E4 E3 A3 C#4 B2 F#3 C#4 D3 F#3 B3 E2 B2 A3 D3 F#3 B3 D3 A3 C#4 F#3 A3 E4 D3 A3 B3 F3 A3 D4 A2 E3 B3 C#4 E4 A4'), 11, .38)
    p.line('song', strings('cello', .32, .6, swell=2.), 'C#4:4 E4:2 E4:4 C#4:2 D4:4 F#4:2 E4:3 B3:3 G#3:4 B3:2 A3:4 C#4:2 D4:3 C#4:2 B3:1 B3:5 r:1 E4:4 A4:2 G#4:4 E4:2 C#4:3 F#4:3 E4:6 F#4:4 E4:2 C#4:4 A3:2 B3:3 C#4:3 D4:3 B3:3 C#4:6 B3:6 A3:7', 3, vel=.5, loose=0., shape=.12)
    P = lambda t, b, v, **k: p.line('piano', piano, t, b, vel=v, ped=6, **k); P('E5:3 A5:3 G#5:4 C#5:2', 1, .5); P('r:3 B4:1 E5:1 G#5:1', 6, .42); P('r:2 E5:1 G#5:1 B5:2', 10, .44); P('r:3 E5:1 A5:2', 12, .4); P('E5:3 A5:3 G#5:4 C#5:2 r:3 E5:1 C#5:2 r:6 r:3 E5:3 F#5:3 E5:3 D5:3 F5:3 E5:7', 14, .5)
    P('A2+E3:6 r:6 A1+A2:6 F#2:6 D2:6 r:6 C#2:6 F#2:6 B1:6 E2:6 A1+A2:6 G#1:6 F#1+F#2:6 r:6 D2:6 C#2:6 B1:6 E2:6 D2:6 D2:6 A1+E2:7', 1, .3)
    chords(p, 'pad', 3, 'E3 A3 C#4 | E3 A3 C#4 | F#3 A3 E4 | G#3 B3 E4 | E3 G#3 B3 | E3 A3 C#4 | F#3 A3 D4 | E3 B3 E4 | E3 A3 C#4 | E3 G#3 B3 | E3 A3 C#4 | E3 A3 C#4 | F#3 A3 C#4 E4 | E3 A3 C#4 | D3 F#3 A3 C#4 | D3 F#3 B3 | F#3 A3 C#4 | F3 A3 B3 | E3 A3 B3 C#4', 6, .45, 280, attack=1., release=2.)
    p.line('mid', strings('viola', .5, .9), 'C#4:6 B3:6 A3:6 A3:6 C#4:6 A3:6 F#3:6 A3:3 G#3:3 A3:6 A3:6 E3:7', 11, vel=.32, loose=0.); p.line('high', strings('violin', .7, 1.2, dark=1.25), 'E5:6 E5:6 C#5:6 C#5:6 A4:6 A4:6 B4:6 B4:6 C#5:6 D5:6 C#5:7', 11, vel=.26, loose=0., shape=.1)
    p.finish(dict(harp=(-24., .5), song=(-22.5, .5), piano=(-22.5, .55), pad=(-31., .3), mid=(-32., .5), high=(-32., .8)), hall((3.4, 2.9, 1.5), .025, 303, .05, 8500), air=4.5, low=-1., ride=[(0, -1.5), (14, 0), (34, 1.2), (46, 1), (58, -1.5)], note='A major barcarolle, 6/8')

def night():
    """Phosphorescence. Few notes, much dark between them; bells like sparks in a wake. E minor, 50 bpm."""
    p = Piece('music_night', 50, 4, 12, 5.5, 104, {8: 1.05, 12: 1.1}); P = lambda t, b, v, **k: p.line('piano', piano, t, b, vel=v, ped=4, **k)
    P('r:1 B4:1 E5:2 D5:2 F#5:2 B4:3 D5:1 C5:2 E5:2 r:1 B4:1 G5:2 E5:2 G4:2 D5:1.5 E5:1.5 B4:1 A4:2 F#4:2 B4:1.5 E5:1.5 D5:1 G4:2 F#4:2 E5:1.5 C5:1.5 B4:1 F#4:1 B4:5', 1, .42, shape=.05)
    P('E2+B2:2 G3:2 C2+G2:2 B3:2 B1+G2:2 D3:2 A1+E2:2 G3:2 D2+B2:2 G3:2 C#2+G2:2 B3:2 C2+G2:2 E3:2 B1+F#2:2 D3:2 E2+B2:2 G3:2 C2+G2:2 B3:2 A1+E2:2 C3:2 E1+E2+B2:5', 1, .3)
    for b, q, n, v in ((2, 4.5, 'F#6', .2), (4, 3.6, 'B6', .16), (4, 4.3, 'E6', .14), (6, 4., 'E6', .17), (7, 4.4, 'G6', .16), (8, 3.5, 'F#6', .13), (10, 3.6, 'F#6', .18), (10, 4.3, 'B6', .13), (12, 2.6, 'E6', .16), (12, 3.6, 'B6', .12)): p.lay('bell', p.time(b, q), glock(n, 3., v))
    chords(p, 'pad', 1, 'E3 G3 B3 F#4 | E3 G3 B3 F#4 | D3 G3 B3 F#4 | E3 G3 C4 E4 | D3 G3 B3 E4 | E3 G3 B3 C#4 | E3 G3 B3 D4 | D3 F#3 A3 D4 | E3 G3 B3 F#4 | E3 G3 B3 D4 | E3 G3 C4 E4 | E3 G3 B3 F#4', 4, .5, 320, open_=.6, attack=2.4, release=3.4)
    p.line('low', strings('cello', 1.2, 1.8, swell=3., dark=1.3), 'E2:4 C2:4 B2:4 A2:4 D2:4 C#2:4 C2:4 B2:4 E2:4 C2:4 A2:4 E2:5', 1, vel=.36, loose=0.); p.line('mid', strings('viola', 1.2, 1.8, swell=2., dark=1.3), 'B3:4 B3:4 G3:4 F#3:4 G3:4 G3:4 E3:4 G3:5', 5, vel=.28, loose=0.)
    for b, n, d in ((5, 'B4', 5.), (7, 'D5', 4.6), (10, 'F#5', 4.8), (12, 'B4', 5.2)): p.lay('air', p.time(b, 2.), I.bowed('flute', n, d, .22, 1.4, 2.2, 2., 1.5))
    p.finish(dict(piano=(-21., .8), bell=(-34., 1.), pad=(-26.5, .4), low=(-27., .6), mid=(-31., .7), air=(-35., 1.)), hall((5.2, 4.4, 2.), .04, 304, .08, 6500), lu=-20., air=3., low=-1., ride=[(0, -1.5), (20, 0), (36, 1.2), (62, -1.5)], note='E minor, 50 bpm')

def drifted(x, depth=.0011, hz_=.17, seed=0):
    """slow uneven pitch drift, as if the instrument hung in water"""
    n = x.shape[-1]; rng = np.random.default_rng(seed); return warp(x, np.clip(np.arange(n) - SR * depth * (1 + np.sin(2 * np.pi * hz_ * tt(n)) + .6 * wander(n, rng, .3)), 0, n - 1))
def under():
    """Weightless. No beat; chords float into each other through shared notes while single tones rise like air. D flat lydian."""
    p = Piece('music_under', 60, 6, 10, 6., 105); C = 'Db3 Ab3 Eb4 F4 | C3 Ab3 C4 Eb4 G4 | Gb3 Bb3 Db4 F4 C5 | Eb3 Bb3 Db4 Gb4 Ab4 | F3 Ab3 C4 Eb4 | Gb3 Bb3 F4 Ab4 | Bb2 F3 Ab3 Db4 | Ab2 Eb3 Bb3 C4 Eb4 | Gb2 Db3 Ab3 Bb3 F4 | Db3 Ab3 Eb4 F4'
    chords(p, 'pad', 1, C, 6, .55, 340, attack=3.2, release=4.6, open_=.8)
    P = lambda t, b, v: p.line('piano', piano, t, b, vel=v, ped=6, loose=.02); P('r:2 Ab4:2 Db5:2 C5:6 F4:3 Bb4:3 r:1.5 Ab4:2 Db5:2.5 Ab4:6 r:2 Ab4:2 Db5:2 C5:3 F5:3 Eb5:6 r:1 Db5:2 Bb4:3 Ab4:8', 1, .42); P('Db2:6 C2:6 Gb1:6 Eb2:6 F2:6 Gb2:6 Bb1:6 Ab1:6 Gb1:6 Db2:7', 1, .3)
    H = lambda t, b, v=.3: p.line('harp', harp, t, b, vel=v, ped=6, loose=.03, shape=.05); H('r:3.5 Ab4:.7 Db5:.6 Eb5:.5 F5:.7 r:3 Eb5:.8 G5:.7 Bb5:.6 C6:.9 r:3 F4:.6 Bb4:.55 C5:.5 F5:.45 Ab5:.9 r:3.4 Db5:.8 Gb5:.7 Ab5:1.1 r:2.6 F4:.6 Ab4:.55 C5:.5 Eb5:.45 Ab5:1.3 r:3 F5:.8 Ab5:.7 C6:.6 F6:.9 r:3.2 F4:.7 Bb4:.6 F5:.5 Ab5:1. r:3.5 Bb4:.7 Eb5:.6 Bb5:1.2 r:2.8 Db5:.7 F5:.6 Ab5:.5 Bb5:1.4 r:2 F5:.8 Ab5:.8 Eb6:2.4', 1)
    for b, n in ((2, 'Eb4'), (4, 'Db4'), (6, 'F4'), (8, 'Eb4'), (9, 'Ab3'), (10, 'Ab4')): x = piano(n, 2.6, .5)[:, :secs(2.6)]; x = fade(x[:, ::-1], .9, .02); p.lay('turn', p.time(b) - x.shape[1] / SR, x)                       # piano tones played backwards draw each chord in
    p.line('glass', strings('violin', 2.4, 3., swell=3., dark=1.6), 'r:6 G5:6 F5:6 Gb5:6 Ab5:6 F5:6 F5:6 Eb5:6 Db5:6 F5:7', 1, vel=.22, loose=0.); p.line('low', strings('cello', 2.2, 2.8, swell=3., dark=1.4), 'Db3:6 C3:6 Gb2:6 Eb3:6 F2:6 Gb2:6 Bb2:6 Ab2:6 Gb2:6 Db2:7', 1, vel=.34, loose=0.)
    for i, n in enumerate(('Db2', 'C2', 'Gb1', 'Eb1', 'F1', 'Gb1', 'Bb1', 'Ab1', 'Gb1', 'Db1')): p.lay('sub', p.time(i + 1), I.sub(n, 5.4, .45, 2., 2.4))
    for k, s in (('piano', 1), ('harp', 2)): p.b[k] = lp(drifted(p.b[k], .0014, .13 + .05 * s, s), 3200 if k == 'piano' else 4800, 1)
    p.finish(dict(pad=(-24., .5), piano=(-24., 1.), harp=(-28., 1.), turn=(-31., .9), glass=(-34., 1.), low=(-29., .6), sub=(-37., 0.)), hall((7., 5.6, 2.2), .05, 305, .16, 5200), lu=-20., air=1., ride=[(0, -1.5), (24, .5), (46, 1), (65, -1)], note='D flat lydian, free time')

def deep():
    """Pressure. A low D that will not move, a half-step breathing against it, a line that climbs too slowly to notice, and the motif from the surface, wrong and far below."""
    p = Piece('music_deep', 60, 5, 12, 2.5, 106); T = p.time; B = lambda st, nm, bar, n, d, v, at=2.4, rel=3., **k: p.lay(st, T(bar), I.bowed(nm, n, d, v, at, rel, **k))
    for b, n, d, v in ((1, 'D2', 13., .4), (3.6, 'A2', 12., .34), (6, 'D2', 14., .46), (8.6, 'Eb2', 9., .4), (10.4, 'D2', 8., .36)): B('drone', 'cello', b, n, d, v, 3.5, 4.5, swell=4., dark=1.6)
    for b, d in ((1.4, 11.), (4.2, 12.), (7.2, 13.), (10., 9.)): p.lay('floor', T(b), I.bowed('bass', 'D1', d, .5, 3., 4., 4., 1.5)); p.lay('sub', T(b), I.sub('D1', d, .5, 3., 4.))
    for b, a, c in ((2.2, 'D3', 'Eb3'), (4., 'A3', 'Bb3'), (5.8, 'D3', 'Eb3'), (7.4, 'G#3', 'A3'), (9., 'Eb4', 'D4')): B('breath', 'viola', b, a, 6., .3, 2.6, 3., swell=5., dark=1.5); B('breath', 'viola', b + .25, c, 5., .26, 2.8, 3., swell=6., dark=1.5)      # half-steps swelling and sinking
    for i, n in enumerate(('A4', 'Bb4', 'B4', 'C5', 'C#5', 'D5', 'Eb5')): B('climb', 'violin', 3 + i * 1.02, n, 6., .14 + .035 * i, 2.8, 2.6, swell=2., dark=1.7)                                                                                                   # the line nobody notices until it is loud
    P = lambda t, b, v, **k: p.line('piano', piano, t, b, vel=v, loose=.015, felt=1.5, **k); P('D1+D2:9@.5', 1, .5, beat=3.5); P('A2:3 D3:3 C3:2 Eb3:9', 3, .42); P('D1+A1:9@.52', 5, .5, beat=4.); P('A3:2.5 D4:2.5 Eb4:7', 7, .4, beat=2.); P('D1+Eb1:10@.56', 9, .55, beat=3.); P('A2:3 D3:3 Eb3:9', 10, .4, beat=2.5); P('D1:9@.46', 12, .45, beat=2.)
    g = lambda f, r, lo, hi: bp(speed(decode(os.path.join(I.LIB, 'VSCO 1 Percussion/varMetal', f), ch=2), r), lo, hi, 2)
    for b, f, r, back in ((2.3, 'Gong/gong_scrape_1.wav', .42, False), (4.75, 'Gong/gong_scrape_3.wav', .36, True), (6.5, 'Cymbals/susp/susp_FX_scrape_2.wav', .3, False), (8.15, 'Gong/gong_scrape_2.wav', .34, True), (10.7, 'Gong/gong_scrape_1.wav', .3, False)):   # metal under strain, far away
        x = g(f, r, 90, 2200)[:, :secs(8.)]; x = fade(x[:, ::-1] if back else x, 1.2 if back else .5, .25 if back else 3.); p.lay('metal', T(b), x / rms(x) * .05)
    p.line('breath', strings('viola', 2.6, 3., swell=4., dark=1.5), 'r:12.5 F3:9 r:8 F3:9 r:4 F4:8', 1, vel=.24, loose=0.)                              # the minor third, barely there
    for k in ('drone', 'floor'): p.b[k] = eq(p.b[k], *[('peak', 36.71 * h, -20., 9.) for h in (5, 10, 15, 20)])                                         # a bowed low D carries a faint F sharp in its overtones; without it the note loses all comfort
    p.finish(dict(drone=(-24., .6), floor=(-25., .4), sub=(-34., 0.), breath=(-27.5, .9), climb=(-30.5, 1.), piano=(-24., 1.), metal=(-33., 1.)), hall((9., 6., 1.8), .06, 306, .2, 3600), lu=-20., air=0., ride=[(0, -6), (14, -3), (30, -.5), (44, 2.5), (49, 3), (53, -3), (60, -5)], note='D phrygian, free time')

def lantern():
    """At home under water. A slow waltz for a kitchen the size of a cupboard: felt piano, a squeeze-box breathing in the corner, strings when the kettle is on. D major, in tune with the boat's own hum. Loops."""
    p = Piece('music_lantern', 72, 3, 30, 0., 107, {10: 1.03, 18: 1.05, 24: 1.08, 29: 1.05}); P = lambda t, b, v, **k: p.line('piano', piano, t, b, vel=v, ped=3, felt=1.25, **k); Q = lambda t, b, v, **k: p.line('box', I.squeeze, t, b, vel=v, loose=0., gain=k.pop('gain', 0.), **k)
    P('r:2 A4:1 D5:2 C#5:1 F#4:2 A4:1 B4:2 D5:1 A4:3 A4:1 D5:1 E5:1 F#5:2 D5:1 E5:1.5 D5:.5 B4:1 C#5:2 A4:1 D5:2 C#5:1 F#4:1 A4:1 D5:1 B4:2 A4:.5 B4:.5 C#5:2 A4:1 G4:2 B4:1 A4:2 D5:1 E5:1 D5:1 B4:1 A4:3', 2, .46, shape=.05)       # the motif, gone domestic
    P('D2:1 F#3:2 B1:1 D3:2 G2:1 B3:2 A2:1 G3:2 F#2:1 A3:2 G2:1 B3:2 E2:1 G3:2 A2:1 E3:1 C#4:1 D2:1 A2:1 F#3:1 B1:1 F#2:1 D3:1 G2:1 D3:1 F#3:1 F#2:1 C#3:1 A3:1 E2:1 B2:1 D3:1 F#2:1 D3:1 A3:1 G2:1 D3:1 B3:1 A2:1 E3:1 A3:1', 3, .31)
    P('B1:1 F#2:1 D3:1 A1:1 F#2:1 C#3:1 G2:1 D3:1 F#3:1 G2:1 D3:1 Bb3:1 A2:1 D3:1 F#3:1 A2:1 E3:1 G3:1 D2:1 A2:1 F#3:1 D2:1 B2:1 G3:1 D2:1 A2:1 F#3:1 D2:1 B2:1 G3:1 D2+A2:3', 19, .3, shape=.03)
    P('r:1 A4:.5@.3 D5:1.5@.32 r:3 r:1 F#4:.5@.3 B4:1.5@.32 r:3 r:1 A4:.5@.28 D5:1.5@.3 r:3 D5:2 A4:1 r:1 B4:1 D5:1 A4:3 r:1 G4:1 B4:1 F#4:3', 19, .4)
    Q('D4+A4:3 D4+E4+A4:3', 1, .34, attack=1.2, release=1.2); Q('r:3 G4+B4:3 E4+A4:2.6', 8, .24, attack=.6, release=.9); Q('D4+F#4:3 C#4+F#4:3 D4+B4:3 D4+Bb4:3 D4+A4:3 C#4+G4:2.7', 19, .3, attack=.5, release=.7); Q('D4+F#4:3 D4+G4:3 D4+F#4:3 D4+E4+G4:3 D4+A4:3', 25, .33, attack=.6, release=1.4)       # it leans on every chord, never on the beat
    p.line('low', strings('cello', .7, 1.2, dark=1.35), 'F#2:3 G2:3 E2:3 A2:3 D3:3 B2:3 G2:3 F#2:3 E2:3 F#2:3 G2:3 A2:3 B2:3 A2:3 G2:3 G2:3 A2:3 A2:3 D2:3 D2:3 D2:3 D2:3 D2:3', 7, vel=.36, loose=0., shape=.08)
    p.line('mid', strings('viola', .8, 1.2, dark=1.35), 'A3:3 A3:3 B3:3 A3:3 B3:3 A3:3 B3:3 D4:2 C#4:1 D4:3 C#4:3 B3:3 Bb3:3 A3:3 G3:3 A3:3 B3:3 A3:3 B3:3 A3:3', 11, vel=.3, loose=0., shape=.08)
    p.line('song', strings('violin', .55, 1.1, dark=1.45), 'F#5:3 E5:2 C#5:1 D5:3 D5:2 E5:1 F#5:2 A5:1 E5:3 D5:4', 19, vel=.36, loose=0., shape=.12)
    chords(p, 'pad', 1, 'D3 A3 E4 | D3 A3 E4 | D3 F#3 A3 | D3 F#3 B3 | G3 B3 D4 | G3 A3 D4 | F#3 A3 D4 | G3 B3 D4 | G3 B3 D4 | E3 A3 C#4 | D3 F#3 A3 | D3 F#3 B3 | D3 B3 D4 | F#3 A3 C#4 | G3 B3 D4 | F#3 A3 D4 | G3 B3 E4 | E3 G3 A3 | F#3 B3 D4 | F#3 A3 C#4 | D3 B3 D4 | G3 Bb3 D4 | F#3 A3 D4 | G3 A3 C#4 | F#3 A3 D4 | G3 B3 D4 | F#3 A3 D4 | G3 B3 D4', 3, .42, 360, open_=.55, attack=1., release=1.8)
    p.finish(dict(piano=(-20.5, .42), box=(-26., .5), low=(-29., .45), mid=(-32., .45), song=(-29., .6), pad=(-34., .3)), hall((1.9, 1.6, .8), .012, 308, .03, 7000), lu=-20., air=2.5, low=-1.5, ride=[(0, -.5), (25, 0), (47, 1.4), (58, .8), (75, -1.5)], note='D major waltz, 72 bpm, loops', lib=('vsco2', 'vcsl', 'synth'), kbps=96, out=2.6)

def wonder():
    """Something grand comes out of the blue for the first time. The motif opens upwards instead of falling, and the harmony steps where you do not expect it. Plays once."""
    p = Piece('music_wonder', 60, 4, 6, 4.2, 108, {4: 1.06, 5: 1.06}); T = p.time; B = lambda st, nm, bar, beat, n, d, v, at=1.2, rel=1.8, **k: p.lay(st, T(bar, beat), I.bowed(nm, n, d, v, at, rel, **k))
    for b, n, d in ((1, 'D2', 7.6), (3, 'Bb1', 3.6), (4, 'C2', 3.8), (5, 'D2', 7.)): B('bass', 'cello', b, 1, n, d, .46, 1. if b > 1 else 2.4, 1.6, dark=1.3); p.lay('sub', T(b), I.sub(I.midi(n) - 12, d * .9, .5, 1., 1.8))
    p.line('horn', lambda n, d, v, **k: I.bowed('horn', n, d, v, min(.35, d * .4), .55, dark=1.15), 'r:1 A3:1 D4:1.5 C#4:.5 F#4:3 r:1 F4:2 G4:1 A4:1 G4:2 A4:1 B4:1 A4:4', 1, vel=.44, loose=0., shape=.16)                                          # fifth, octave, seventh, and then up
    for b, beat, ns, d, v in ((2, 1, ('A3', 'D4'), 3.8, .28), (3, 1, ('Bb3', 'D4', 'F4'), 3.8, .36), (4, 1, ('C4', 'E4', 'G4'), 3.9, .42), (5, 1, ('D4', 'F#4', 'A4'), 5.6, .46)):
        for n in ns: B('mid', 'viola', b, beat, n, d, v, 1.1, 1.8, dark=1.25)
    for b, beat, n, d, v in ((2, 3, 'A4', 2., .2), (3, 1, 'D5', 3.8, .28), (3, 1, 'A4', 3.8, .26), (4, 1, 'E5', 3.9, .36), (4, 1, 'B4', 3.9, .3), (5, 1, 'F#5', 5.8, .46), (5, 1, 'A5', 5.8, .4), (5, 3, 'E5', 3.6, .3)): B('high', 'violin', b, beat, n, d, v, 1.2, 2.2, dark=1.3)
    H = lambda t, bar, beat, v: p.line('harp', harp, t, bar, beat, vel=v, ped=4, shape=.08); e = lambda s_, d: ' '.join(f'{n}:{d}' for n in s_.split())
    H(e('D3 A3 E4 A4 B4 E5', '.5'), 1, 2, .3); H(e('A3 D4 F#4 A4 D5 E5 F#5 A5', '.5'), 2, 1, .34); H(e('Bb2 F3 D4 F4 A4 C5 D5 F5', '.5'), 3, 1, .38); H(e('C3 G3 E4 G4 B4 D5 E5 G5 B5 D6 E6 G6 B6', '.3'), 4, 1, .42); H(e('D3 A3 D4 F#4 A4 D5 E5 F#5 A5 D6 E6 F#6 A6', '.25'), 5, 1, .46)
    P = lambda t, b, v, **k: p.line('piano', piano, t, b, vel=v, ped=4, **k); P('D1+D2:4 r:4 Bb1:4 C2:4 D1+D2+A2:5', 1, .42); P('r:4 r:4 r:4 r:4 F#4+A4:1 D5:1 E5:1 A5:4', 1, .42)
    for t, n, d, v in ((1.2, 'D5', 5., .3), (5.6, 'A5', 4.5, .3), (9., 'D5', 3.6, .26), (17.6, 'A5', 6.5, .4), (18.4, 'E5', 6., .32), (20.2, 'D6', 5., .3)): p.lay('glass', t, I.bowed('glass', n, d, v, 1.6, 2.6, dark=1.2))
    for t, n, v in ((17.2, 'A5', .3), (17.75, 'E6', .26), (18.5, 'F#6', .24), (19.6, 'A6', .16)): p.lay('spark', t, I.vibes(n, 3., v))
    chords(p, 'pad', 1, 'D3 A3 E4 | D3 F#3 A3 E4 | Bb2 F3 A3 D4 | C3 G3 B3 E4 | D3 A3 E4 F#4 | D3 A3 E4', 4, .5, 380, attack=1.6, release=2.6)
    p.finish(dict(bass=(-25., .5), sub=(-36., 0.), horn=(-22.5, .8), mid=(-27., .6), high=(-25., .8), harp=(-26., .6), piano=(-25., .7), glass=(-33., 1.), spark=(-34., 1.), pad=(-28., .4)), hall((4.8, 4., 1.8), .035, 309, .07, 7500), lu=-19., air=4., low=-1., ride=[(0, -4), (6, -2), (12, 1.), (17.2, 4.), (20, 2.5), (24, -1.), (29, -3)], note='D major by way of B flat and C, 60 bpm', lib=('vsco2', 'vcsl', 'synth'), kbps=96, out=3.2)

ALL = [theme, day_1, day_2, night, under, deep, lantern, wonder]
if __name__ == '__main__':
    import sys
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
