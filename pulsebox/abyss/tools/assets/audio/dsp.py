# Shared audio tools for the ABYSS sound package: load, filter, denoise, pitch, reverb, loudness, loops, export.
# Mono signals are arrays (n,), stereo signals are (2, n); float64, full scale = 1.0, 44.1 kHz.
import os, json, subprocess
import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
RAW = os.path.join(os.environ.get('ABYSS_RAW') or os.path.join(ROOT, '.raw'), 'audio')   # downloads, masters, pictures
SRC, MASTER, PICS = (os.path.join(RAW, d) for d in ('src', 'master', 'pics'))
OUT, META, NOTES = os.path.join(ROOT, 'assets/audio'), os.path.join(ROOT, 'assets/meta/audio.json'), os.path.join(RAW, 'records')
for d in (SRC, MASTER, PICS, NOTES, OUT): os.makedirs(d, exist_ok=True)

# ---------------------------------------------------------------- basics
db = lambda d: 10 ** (np.asarray(d) / 20)
todb = lambda a: 20 * np.log10(np.asarray(a) + 1e-12)
rms = lambda x: float(np.sqrt(np.mean(np.square(x)))) if np.size(x) else 0.
secs = lambda t: int(round(t * SR))
tt = lambda n: np.arange(n) / SR
mono = lambda x: x.mean(0) if x.ndim == 2 else x
wide = lambda x: x if x.ndim == 2 else np.stack([x, x])

def decode(path, t0=0., dur=None, ch=1):
    """decode to float; seeking is done after decoding because compressed files cannot be entered exactly"""
    cutting = (['-ss', f'{t0:.4f}'] if t0 else []) + (['-t', f'{dur:.4f}'] if dur else []); pre, post = (cutting, []) if path.endswith('.wav') else ([], cutting)
    c = ['ffmpeg', '-v', 'error', *pre, '-i', path, *post, '-map', '0:a:0', '-af', f'aresample={SR}:resampler=soxr:precision=28', '-ac', str(ch), '-f', 'f32le', '-']
    b = subprocess.run(c, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL).stdout; x = np.frombuffer(b, np.float32).astype(np.float64)
    if not len(x): raise RuntimeError(f'no audio in {path} at {t0}')
    return x.reshape(-1, ch).T.copy() if ch > 1 else x.copy()

REG = json.load(open(os.path.join(HERE, 'sources.json')))
def src(k, t0=0., dur=None, ch=1, member=None):
    """part of a registered recording; member picks a file inside an archive by the end of its name"""
    if member is None: return decode(os.path.join(SRC, REG[k]['file']), t0, dur, ch)
    hits = sorted(p for d, _, fs in os.walk(os.path.join(SRC, k)) for f in fs if (p := os.path.join(d, f)).endswith(member))
    if not hits: raise FileNotFoundError(f'{k}: {member}')
    return decode(hits[0], t0, dur, ch)

def fade(x, a=.005, b=.02):
    """raised-cosine fade in over a seconds and out over b seconds"""
    x = x.copy(); n = x.shape[-1]; i, o = min(secs(a), n), min(secs(b), n)
    if i: x[..., :i] *= .5 - .5 * np.cos(np.pi * (np.arange(i) + .5) / i)
    if o: x[..., n - o:] *= .5 + .5 * np.cos(np.pi * (np.arange(o) + .5) / o)
    return x

def curve(pts, n, log=False, smooth=0.):
    """envelope through (seconds, value) points; log=True takes values in dB and returns amplitude"""
    t, v = np.array(pts, float).T; e = np.interp(tt(n), t, v)
    if smooth: k = max(1, secs(smooth)); e = uniform_filter1d(uniform_filter1d(e, k, mode='nearest'), k, mode='nearest')
    return db(e) if log else e

def place(buf, x, t=0, g=1.):
    """add x into buf at t seconds"""
    i = secs(t) if isinstance(t, float) else int(t); j = max(0, -i); i = max(0, i); n = min(buf.shape[-1] - i, x.shape[-1] - j)
    if n > 0: buf[..., i:i + n] += g * (x[..., j:j + n] if x.ndim == buf.ndim or x.ndim == 1 else mono(x)[j:j + n])
    return buf

# ---------------------------------------------------------------- filters (causal, second-order sections)
def _but(x, f, kind, order): return signal.sosfilt(signal.butter(order, f, kind, fs=SR, output='sos'), x)
hp = lambda x, f, order=2: _but(x, f, 'hp', order)
lp = lambda x, f, order=2: _but(x, min(f, SR * .49), 'lp', order)
bp = lambda x, lo, hi, order=2: _but(x, (lo, min(hi, SR * .49)), 'bp', order)

def _rbj(kind, f, q, g):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; c, s = np.cos(w), np.sin(w); a = s / (2 * q); r = 2 * np.sqrt(A) * a
    b0, b1, b2, a0, a1, a2 = {
        'peak': (1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A),
        'low': (A * (A + 1 - (A - 1) * c + r), 2 * A * (A - 1 - (A + 1) * c), A * (A + 1 - (A - 1) * c - r), A + 1 + (A - 1) * c + r, -2 * (A - 1 + (A + 1) * c), A + 1 + (A - 1) * c - r),
        'high': (A * (A + 1 + (A - 1) * c + r), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - r), A + 1 - (A - 1) * c + r, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - r)}[kind]
    return np.array([[b0, b1, b2, a0, a1, a2]]) / a0
def eq(x, *bands):
    """eq(x, ('low', hz, dB), ('peak', hz, dB, q), ('high', hz, dB))"""
    for k, f, g, *q in bands: x = signal.sosfilt(_rbj(k, f, q[0] if q else .7, g), x)
    return x

# ---------------------------------------------------------------- noise
def white(n, rng, ch=None): return rng.standard_normal((ch, n) if ch else n)
def coloured(n, rng, slope=-3., ch=None, lo=20.):
    """noise with a spectral slope in dB per octave (0 white, -3 pink, -6 brown), rms 1"""
    X = np.fft.rfft(white(n, rng, ch)); f = np.fft.rfftfreq(n, 1 / SR); X *= np.maximum(f, lo) ** (slope / 6.0206); X[..., 0] = 0
    x = np.fft.irfft(X, n); return x / rms(x)
def wander(n, rng, hz, depth=1.):
    """smooth random curve with energy up to hz, roughly within +-depth"""
    k = max(4, int(n / SR * hz * 2) + 4); p = rng.standard_normal(k + 4)
    from scipy.interpolate import CubicSpline
    e = CubicSpline(np.arange(k + 4), p)(np.linspace(1, k + 1, n)); return depth * np.tanh(e * .8)

# ---------------------------------------------------------------- short-time Fourier work
def _frames(x, n, hop):
    p = np.pad(x, (n, n + hop)); k = (len(p) - n) // hop + 1; w = np.sqrt(np.hanning(n + 1)[:-1])
    return np.lib.stride_tricks.sliding_window_view(p, n)[::hop][:k] * w, w
def _overlap(F, w, n, hop, length):
    y = np.zeros((F.shape[0] - 1) * hop + n); s = np.zeros_like(y); f = np.fft.irfft(F, n) * w
    for i in range(F.shape[0]): y[i * hop:i * hop + n] += f[i]; s[i * hop:i * hop + n] += w * w
    return (y / np.maximum(s, 1e-3))[n:n + length]
def denoise(x, noise, floor=-20., n=2048, hop=512, alpha=.94, over=1.2):
    """background suppression (decision-directed Wiener filter). noise: a clip that holds only the background"""
    if x.ndim == 2: return np.stack([denoise(c, m, floor, n, hop, alpha, over) for c, m in zip(x, wide(noise))])
    N = np.mean(np.abs(np.fft.rfft(_frames(noise, n, hop)[0][2:-3], axis=1)) ** 2, 0) * over + 1e-12; N = uniform_filter1d(N, 3)
    f, w = _frames(x, n, hop); X = np.fft.rfft(f, axis=1); g = np.abs(X) ** 2 / N; lo = db(floor); G = np.empty_like(g); prev = np.maximum(g[0] - 1, 0)
    for t in range(len(g)):
        xi = alpha * prev + (1 - alpha) * np.maximum(g[t] - 1, 0); G[t] = np.maximum(xi / (1 + xi), lo); prev = G[t] ** 2 * g[t]
    G = uniform_filter1d(G, 3, axis=1); return _overlap(X * G, w, n, hop, len(x))

# ---------------------------------------------------------------- pitch and time
def warp(x, pos, bw=1.):
    """read x at fractional positions pos with a windowed sinc; bw < 1 lowers the cutoff (needed when reading fast)"""
    if x.ndim == 2: return np.stack([warp(c, pos, bw) for c in x])
    H = int(np.ceil(16 / bw)); p = np.pad(x, (H + 1, H + 2)); out = np.empty(len(pos)); k = np.arange(-H + 1, H + 1)
    for a in range(0, len(pos), 1 << 15):
        q = np.clip(pos[a:a + (1 << 15)], -1, len(x)); i = np.floor(q).astype(np.int64); d = q[:, None] - i[:, None] - k
        out[a:a + (1 << 15)] = np.sum(p[i[:, None] + k + H + 1] * bw * np.sinc(bw * d) * (.5 + .5 * np.cos(np.pi * np.clip(d / H, -1, 1))), 1)
    return out
def speed(x, r):
    """play r times faster (higher and shorter), like a tape"""
    return warp(x, np.arange(int(x.shape[-1] / r)) * r, min(1., .97 / r) if r > 1 else 1.)

# ---------------------------------------------------------------- space
def hall(t60=(3.4, 2.8, 1.5), pre=.02, seed=1, build=.05, bright=9000., early=9, spread=.09, corr=.0):
    """synthetic stereo hall impulse response. t60: decay at 125 Hz, 1 kHz and 8 kHz"""
    rng = np.random.default_rng(seed); n = secs(max(t60) * 1.15 + pre); t = tt(n); w = white(n, rng, 2); m = white(n, rng); w = np.sqrt(1 - corr) * w + np.sqrt(corr) * m
    f = np.fft.rfftfreq(n, 1 / SR); W = np.fft.rfft(w); c = np.geomspace(63, 16000, 9); lf = np.log2(np.maximum(f, 1.)); y = np.zeros((2, n))
    for i, fc in enumerate(c):      # sum of octave bands, each with its own decay
        g = np.clip(1 - np.abs(lf - np.log2(fc)), 0, 1)
        if i == 0: g[f < fc] = 1
        if i == len(c) - 1: g[f > fc] = 1
        T = np.interp(np.log2(fc), np.log2([125, 1000, 8000]), t60); y += np.fft.irfft(W * np.sqrt(g), n) * np.exp(-6.908 * t / T)
    y *= np.clip(t / build, 0, 1) ** .7; y = lp(hp(y, 40), bright)
    e = np.zeros((2, n))
    for k in range(early):
        s = secs(.008 + spread * ((k + rng.random()) / early) ** 1.3); a = .8 * .82 ** k * rng.choice([-1, 1]); q = rng.uniform(.15, .85); e[0, s] += a * q; e[1, s + int(rng.integers(0, 30))] += a * (1 - q)
    y = y / np.sqrt((y ** 2).sum(1).mean()) + .35 * lp(e, 5000) / max(1e-9, np.sqrt((e ** 2).sum(1).mean())) * (early > 0)
    p = secs(pre); return np.concatenate([np.zeros((2, p)), y], 1)[:, :n]
def conv(x, ir, tail=None):
    """convolve with a stereo impulse response; output is longer by the tail (seconds, default the whole response)"""
    x = wide(x); y = np.stack([signal.fftconvolve(x[c], ir[c]) for c in (0, 1)]); return y if tail is None else y[:, :x.shape[1] + secs(tail)]
def space(x, ir, wet=.3, dry=1., tail=None):
    y = conv(x, ir, tail) * wet; y[:, :x.shape[-1]] += dry * wide(x)[:, :y.shape[1]]; return y

# ---------------------------------------------------------------- level
def _kw(x):
    K = np.tan(np.pi * 1681.974450955533 / SR); Vh = 10 ** (3.999843853973347 / 20); Vb = Vh ** .4996667741545416; Q = .7071752369554196; a0 = 1 + K / Q + K * K
    x = signal.lfilter([(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x)
    K = np.tan(np.pi * 38.13547087602444 / SR); Q = .5003270373238773; a0 = 1 + K / Q + K * K
    return signal.lfilter([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x)
def loud_curve(x, win=.4, hop=.1, pad=False):
    """K-weighted loudness (LUFS) in sliding windows"""
    x = np.atleast_2d(x); w, h = secs(win), secs(hop)
    if pad or x.shape[1] < w: x = np.pad(x, ((0, 0), (w // 2, w)))
    c = np.concatenate([[0.], np.cumsum((_kw(x) ** 2).sum(0))]); i = np.arange(0, x.shape[1] - w + 1, h); return -.691 + 10 * np.log10((c[i + w] - c[i]) / w + 1e-14)
def lufs(x):
    """integrated loudness, BS.1770 gating"""
    l = loud_curve(x); e = 10 ** (l / 10); k = l > -70
    if not k.any(): return -99.
    k &= l > 10 * np.log10(e[k].mean()) - 10; return float(10 * np.log10(e[k].mean()))
def moment(x): """loudest 0.4 s, for short sounds"""; return float(loud_curve(x, hop=.01, pad=True).max())
def peak(x): return float(todb(np.abs(x).max()))
def truepeak(x): return float(todb(max(np.abs(signal.resample_poly(c, 4, 1)).max() for c in np.atleast_2d(x))))
def limit(x, ceil=-3., look=.004, rel=.08):
    """look-ahead limiter, transparent on single peaks"""
    c = db(ceil); a = np.abs(np.atleast_2d(x)).max(0); k = secs(look); need = np.minimum(1, c / np.maximum(maximum_filter1d(a, 2 * k + 1), 1e-9)); g = np.empty_like(need); r = np.exp(-1 / (rel * SR)); v = 1.
    if need.min() >= 1: return x
    for i, n in enumerate(need.tolist()): v = n if n < v else 1 - (1 - v) * r if (1 - (1 - v) * r) < n else n; g[i] = v
    return x * np.minimum(uniform_filter1d(g, k), 1)
def level(x, target, tol=6., win=3., amount=.5):
    """slow ride: pull long-term drifts part of the way towards the mean loudness"""
    l = loud_curve(x, win, .25, pad=True); m = np.median(l); g = np.clip((m - l) * amount, -tol, tol); g = uniform_filter1d(g, 9, mode='nearest')
    y = x * db(np.interp(np.arange(x.shape[-1]), np.arange(len(g)) * secs(.25), g)); return y * db(target - lufs(y))
def drive(x, d): """gentle odd saturation""" ; return np.tanh(x * d) / np.tanh(d)

# ---------------------------------------------------------------- loops
BANDS = [(60, 200), (200, 600), (600, 1800), (1800, 5000), (5000, 12000)]
def _band_env(x, hop=.25):
    h = secs(hop); E = [np.sqrt(np.add.reduceat(bp(mono(x), *b) ** 2, np.arange(0, x.shape[-1] - h + 1, h)) / h) for b in BANDS]; return todb(np.array(E))
def loop_start(x, T, ov=1.5, lo=0., hi=None, hop=.25, quiet=0.):
    """pick the start time so that the last ov seconds of a T-second cut match the first ov seconds in level and colour.
    quiet > 0 also prefers cuts that begin and end in a lull"""
    E = _band_env(x, hop); k, K = int(ov / hop), int(T / hop); hi = x.shape[-1] / SR - T if hi is None else hi; best = None
    for i in range(int(lo / hop), int(hi / hop) + 1):
        a, b = E[:, i:i + k], E[:, i + K - k:i + K]
        if b.shape[1] < k: break
        s = np.abs(a.mean(1) - b.mean(1)).mean() + .5 * np.abs(a - b).mean() + quiet * (a.mean() + b.mean() - 2 * E[:, i:i + K].mean())
        if best is None or s < best[0]: best = (s, i * hop)
    return best[1]
def cut(x, t0, T): i = secs(t0); return x[..., i:i + secs(T)]
FOLD, SKIP = 1.4, .06; LAP = FOLD + 2 * SKIP       # how the game joins a loop (loopBuf in client/audio/audio.js): it skips 60 ms at both ends and overlaps 1.4 s, so a loop repeats every length - 1.52 s
def seam(x):
    """the loop point as the game plays it: 3 s before, the equal-power overlap, 3 s after"""
    x = np.atleast_2d(x); k, p, q = secs(FOLD), secs(SKIP), secs(3); n = x.shape[1] - k - 2 * p; a = np.arange(k) / k * np.pi / 2
    return np.concatenate([x[:, p + n - q:p + n], x[:, p:p + k] * np.sin(a) + x[:, p + n:p + n + k] * np.cos(a), x[:, p + k:p + k + q]], 1)
def grid(f):
    """nearest pitch that stays in phase at the loop point, whether the game overlaps the ends or the file is simply repeated; for loops whose length is a multiple of LAP"""
    return np.round(np.asarray(f, float) * LAP) / LAP
def steady(x):
    """for hums and rhythms that repeat every length - LAP: two halves in step add up louder than noise does where the game overlaps them, so take that back"""
    x = np.atleast_2d(x).copy(); k, p, n = secs(FOLD), secs(SKIP), x.shape[1] - secs(LAP); a = np.arange(k) / k * np.pi / 2; g = 1 / (np.sin(a) + np.cos(a)); x[:, p:p + k] *= g; x[:, p + n:p + n + k] *= g; return x

# ---------------------------------------------------------------- export
def trim(x, floor=-56., tail=.03):
    """drop dead air: start just before the sound begins, stop once it has fallen below the floor (relative to the peak)"""
    e = np.sqrt(np.maximum(uniform_filter1d(mono(x) ** 2, 220), 0)); k = np.flatnonzero(e > np.abs(x).max() * db(floor)); a, b = max(0, k[0] - 60), min(x.shape[-1], k[-1] + secs(tail)); y = x[..., a:b].copy()
    m = min(secs(tail), y.shape[-1]); y[..., -m:] *= .5 + .5 * np.cos(np.pi * np.arange(1, m + 1) / m); return y
RATE = {'one': 96, 'loop': 112, 'low': 96, 'music': 128}
def save(id, x, group, sources, loop=False, kbps=None, note=''):
    """write the float master, the MP3 and a note of what it was made from (build.py turns the notes into assets/meta/audio.json)"""
    x = np.asarray(x); x = x if loop else trim(x); x = x - x.mean(-1, keepdims=x.ndim == 2); st = x.ndim == 2; rate = kbps or RATE['loop' if loop else 'music' if group == 'music' else 'one']
    if not np.isfinite(x).all(): raise ValueError(id + ': not finite')
    wav, mp3 = os.path.join(MASTER, id + '.wav'), os.path.join(OUT, id + '.mp3'); wavfile.write(wav, SR, (x.T if st else x).astype(np.float32))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{rate}k', '-compression_level', '0', '-ac', '2' if st else '1', '-id3v2_version', '0', mp3], check=True)
    json.dump(dict(id=id, group=group, seconds=round(x.shape[-1] / SR, 2), loop=bool(loop), channels=2 if st else 1, kbps=rate, sources=sources if isinstance(sources, list) else [sources], note=note), open(os.path.join(NOTES, id + '.json'), 'w'))
    print(f'{id:16s} {x.shape[-1] / SR:6.2f}s  {"stereo" if st else "mono":6s} {rate}k  {lufs(x) if x.shape[-1] > SR else moment(x):6.1f} LUFS  peak {peak(x):5.1f}  {os.path.getsize(mp3) / 1024:6.0f} KB', flush=True)
def group_level(xs, top=-3., lu=None):
    """bring variants to the same loudness with peaks near top dBFS; the odd spike is held back by the limiter. lu: aim at this loudness instead of at the peak"""
    for _ in range(3):
        m = [moment(x) for x in xs]; ref = lu if lu is not None else np.mean(m); xs = [x * db(ref - v) for x, v in zip(xs, m)]
        g = 0 if lu is not None else top - 1.2 - np.median([peak(x) for x in xs]); xs = [limit(x * db(g), top, .003, .05) for x in xs]
    return xs
def prompt(x, lead=.012, rise=.004):
    """start lead seconds before the sound speaks up (20 dB under its loudest moment), so it answers a trigger at once"""
    e = np.sqrt(np.maximum(uniform_filter1d(x ** 2, 441), 0)); i = max(0, int(np.argmax(e > e.max() * db(-20))) - secs(lead)); return fade(x[i:], rise, .001)
