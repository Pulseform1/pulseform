# Instruments for the music and the short cues: a softly struck upright piano, bowed strings, harp, horn, flute and bells, a small squeeze-box and wine glasses
# from the CC0 libraries "VSCO 2 Community Edition" and "VCSL" (Versilian Studios), plus a warm synthetic pad and a sub tone. Everything returns stereo arrays.
import functools, re
from fractions import Fraction
import numpy as np
from dsp import *

LIB = os.path.join(SRC, 'vsco2'); VC = os.path.join(SRC, 'vcsl'); STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n):
    """'F#4' -> 66 (C4 = 60); numbers pass through"""
    if not isinstance(n, str): return n
    m = re.fullmatch(r'([A-G])([#b]*)(-?\d)', n); return STEP[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def _cents(x, m, r=.03, top=40):
    """how far a sample is from its nominal pitch, measured on its first partials"""
    w = x[secs(.12):secs(2.2)]; w = hp(w, hz(m) * .6, 2) * np.hanning(len(w)); n = 1 << 19; X = np.abs(np.fft.rfft(w, n)); e, c = [], []
    for h in (1, 2, 3):
        a, b = int(hz(m) * h * (1 - r) * n / SR), int(hz(m) * h * (1 + r) * n / SR); i = a + int(np.argmax(X[a:b])); e.append(X[i]); c.append(1200 * np.log2(i * SR / n / (hz(m) * h)))
    return float(np.clip(np.average(c, weights=np.array(e) * [1, .6, .2]), -top, top))

ZONES = {  # name: (folder, file pattern, octaves to add because the library labels some instruments an octave low)
    'piano_pp': ('Keys/Upright Nr1', r'UR1_([A-G]#?)(\d)_pp_RR(\d)', 0),
    'cello': ('Strings/Cello Section/susvib', r'susvib_([A-G]#?)(\d)_v1_(\d)', 1), 'viola': ('Strings/Viola Section/susvib', r'ViolaEns_susvib_([A-G]#?)(\d)_v1_(\d)', 1),
    'violin': ('Strings/Violin Section/susVib', r'VlnEns_susVib_([A-G]#?)(\d)_v(1)\.', 1), 'bass': ('Strings/Solo Contrabass/SusNV', r'BKCtbss_SusNV_([A-G]#?)(\d)_v3_rr(\d)', 1),
    'harp': ('Strings/Harp', r'KSHarp_([A-G]#?)(\d)_m?[pf]()', 0), 'flute': ('Woodwinds/Flute/susNV', r'LDFlute_susNV_([A-G]#?)(\d)_v1_(\d)', 1), 'glock': ('Percussion/Glock', r'glock_medium_([A-G]#?)(\d)()', 1), 'horn': ('Brass/F Horn/sus', r'MOHorn_sus_([A-G]#?)(\d)_v1_(\d)', 1),
    'reed': (VC + '/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Soft', r'Hohner-Special20_Soft_([A-G]#?)(\d)()', 1), 'vibes': (VC + '/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets', r'Vibes_soft_([A-G]#?)(\d)_v1_rr(\d)', 1),
    'glass': (VC + '/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow', r'glass\d_([A-G]#?)(\d)_Slow_(\d)', 1)}
HELD, LOOSE = ('cello', 'viola', 'violin', 'bass', 'flute', 'horn', 'reed', 'glass'), ('reed', 'vibes', 'glass')      # instruments that sustain; sets whose recorded pitch strays further from the label
@functools.lru_cache(None)
def zones(name):
    d, pat, octv = ZONES[name]; Z = {}
    for f in sorted(os.listdir(os.path.join(LIB, d))):
        if (g := re.match(pat, f)) and f.endswith('.wav'): Z.setdefault(midi(g[1] + str(int(g[2]) + octv)), []).append(os.path.join(LIB, d, f))
    return Z
@functools.lru_cache(None)
def sample(name, root, rr):
    """one recorded note: cleaned below its fundamental, cut at its attack, tuned and brought to a common loudness"""
    x = decode(zones(name)[root][rr], ch=2); x = hp(x, min(150, hz(root) * .62), 4 if hz(root) > 90 else 2); e = np.abs(mono(x)); k = e > e.max() * (.02 if name.startswith(('piano', 'harp', 'glock', 'vibes')) else .012); a = max(0, int(np.argmax(k)) - secs(.004)); x = x[:, a:]
    held = name in HELD; body = x[:, secs(1.):secs(5.)] if held else x[:, :secs(1.2)]; x = x * db(-24 - lufs(body)); x[:, -secs(.4):] *= np.linspace(1, 0, secs(.4)) ** 2
    return x, _cents(mono(x), root, .04, 65) if name in LOOSE else _cents(mono(x), root)
@functools.lru_cache(600)
def tone(name, m, rr=0):
    """the recorded note nearest to m, moved to m by resampling"""
    Z = zones(name); root = min(Z, key=lambda r: (abs(r - m), r)); x, c = sample(name, root, rr % len(Z[root])); q = Fraction(2 ** (-(m - root - c / 100) / 12)).limit_denominator(480); return signal.resample_poly(x, q.numerator, q.denominator, axis=1)

# ---------------------------------------------------------------- players: (pitch, seconds held, strength 0..1) -> stereo audio
def piano(m, dur, vel=.5, rr=0, felt=1.):
    """felt piano: the softest layer, darkened; louder notes open up a little"""
    m = midi(m); x = tone('piano_pp', m, rr); n = min(x.shape[1], secs(dur + 1.6)); x = x[:, :n].copy(); fc = (1500 + 5200 * vel ** 1.3 + 2.4 * hz(m)) / felt; x = lp(x, min(fc, 9000), 1); x = lp(x, min(fc * 2.2, 12000), 1)
    r = secs(dur); 
    if r < n: x[:, r:] *= np.exp(-np.arange(n - r) / SR / .28)                                      # damper falls
    x[:, :secs(.004)] *= np.linspace(0, 1, secs(.004)); x[:, -secs(.05):] *= np.linspace(1, 0, secs(.05)); p = np.clip((m - 60) / 60, -.45, .45); return x * db(-13 + 15 * vel) * np.array([[1 - p], [1 + p]])
def bowed(name, m, dur, vel=.5, attack=.7, release=1.2, swell=0., dark=1.):
    """bowed strings of any length; the middle of the sample is looped with long equal-power fades. swell: extra dB reached two thirds through"""
    m = midi(m); x = tone(name, m); n = secs(dur + release); a0, a1 = secs(1.2), int(x.shape[1] * .8); y = x[:, :a1].copy(); k = secs(.9); w = np.arange(k) / k * np.pi / 2
    while y.shape[1] < n: s = x[:, a0:a1]; y[:, -k:] = y[:, -k:] * np.cos(w) + s[:, :k] * np.sin(w); y = np.concatenate([y, s[:, k:]], 1)
    y = y[:, :n]; t = tt(n); e = np.clip(t / attack, 0, 1) ** 1.5 * np.where(t > dur, np.maximum(0, 1 - (t - dur) / release) ** 1.6, 1); e = e * db(swell * np.sin(np.pi * np.clip(t / (dur + release), 0, 1) ** .8))
    y = y * e; fc = (1100 + 3300 * vel + 1.6 * hz(m)) / dark; return lp(lp(y, fc, 1), fc * 1.8, 1) * db(-14 + 14 * vel)
def struck(name, m, dur, vel=.5, bright=1.):
    m = midi(m); x = tone(name, m); n = min(x.shape[1], secs(dur + .6)); x = x[:, :n].copy(); r = secs(dur); x[:, r:] *= np.exp(-np.arange(max(0, n - r)) / SR / .2) if r < n else 1; x[:, -secs(.03):] *= np.linspace(1, 0, secs(.03))
    return lp(x, min(16000, (1800 + 6000 * vel + 2 * hz(m)) * bright), 1) * db(-13 + 14 * vel)
harp = functools.partial(struck, 'harp'); glock = functools.partial(struck, 'glock'); vibes = functools.partial(struck, 'vibes')
def squeeze(m, dur, vel=.4, attack=.3, release=.4, swell=2.5, wet=7., dark=1.7, seed=0):
    """a small squeeze-box: free reeds in pairs, the second a few cents sharp so the note shimmers, leaning on the bellows"""
    m = midi(m); x = bowed('reed', m, dur, vel, attack, release, swell, dark); y = bowed('reed', m + wet / 100, dur, vel, attack * 1.1, release, swell, dark); n = min(x.shape[1], y.shape[1]); t = tt(n)
    b = 1 + .05 * np.sin(2 * np.pi * .31 * t + seed) + .03 * np.sin(2 * np.pi * .83 * t + 2 * seed); return (x[:, :n] + .8 * y[::-1, :n]) * b * .7

def pad(notes, dur, vel=.5, attack=2.5, release=3.5, seed=0, open_=1., voices=4, shimmer=1.):
    """warm pad: soft detuned partials that drift against each other, with the filter opening and closing over the chord"""
    rng = np.random.default_rng(seed); n = secs(dur + release); t = tt(n); y = np.zeros((2, n)); env = np.clip(t / attack, 0, 1); env = env * env * (3 - 2 * env); out = np.clip((dur + release - t) / release, 0, 1); env = env * out * out * (3 - 2 * out)
    arc = np.sin(np.pi * np.clip(t / (dur + release), 0, 1)) ** .8
    for m in notes:
        f = hz(midi(m)); top = min(14, int(5200 / f))
        for v in range(voices):
            c = rng.uniform(-7, 7); q = rng.uniform(0, 1); drift = 1 + (2 ** (c / 1200) - 1) + .0009 * np.sin(2 * np.pi * rng.uniform(.07, .23) * t + rng.uniform(0, 6)); ph = 2 * np.pi * np.cumsum(f * drift) / SR; s = np.zeros(n)
            for h in range(1, top + 1): s += np.sin(ph * h + rng.uniform(0, 6)) * h ** -(1.55 + .5 * (h % 2 == 0)) * np.exp(-(h - 1) * f / (900 + 2600 * open_ * arc))
            s *= 1 + .18 * shimmer * np.sin(2 * np.pi * rng.uniform(.11, .37) * t + rng.uniform(0, 6)); y += np.stack([s * np.cos(q * np.pi / 2), s * np.sin(q * np.pi / 2)])
    return y * env * db(-43 + 14 * vel) / np.sqrt(len(notes) * voices / 8)
def sub(m, dur, vel=.5, attack=1.5, release=2.5):
    n = secs(dur + release); t = tt(n); f = hz(midi(m)); s = np.sin(2 * np.pi * f * t) + .22 * np.sin(4 * np.pi * f * t + .4) + .06 * np.sin(6 * np.pi * f * t); e = np.clip(t / attack, 0, 1) ** 1.5 * np.clip((dur + release - t) / release, 0, 1) ** 1.5; return wide(s * e * db(-34 + 14 * vel))
