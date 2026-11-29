"""Make a narrator's lines sound like someone telling a scary story, not reading: a touch slower and a semitone lower
(formants kept, so it's still his voice), warmer low end, longer pauses where he already pauses, a faint whispered
double of the same words under the voice (breath on every word), and a small dark room around it.

    python tools/spooky_voice.py <film> [id ...]

Reads public/films/<film>/vo/<id>.wav, keeps the untouched take as vo/raw/<id>.wav (and always works from that, so it
can be re-run), writes the processed line back and updates the line's `dur` in script.json. Needs ffmpeg with
rubberband. A line can set "spooky": {"whisper": 0.25, "pause": 1.4, "tempo": 0.95, "pitch": 0.94} to change the defaults.
"""
import json, shutil, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = Path(__file__).resolve().parent.parent
film, only = sys.argv[1], set(sys.argv[2:])
fdir = ROOT / "public" / "films" / film; spath = fdir / "script.json"; script = json.loads(spath.read_text())
raw = fdir / "vo" / "raw"; raw.mkdir(exist_ok=True)
rng = np.random.default_rng(7)

def rubber(w, sr, tempo, pitch):   # time-stretch and pitch-shift with formants preserved
    tmp_in, tmp_out = fdir / "vo" / "_in.wav", fdir / "vo" / "_out.wav"; sf.write(tmp_in, w, sr)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(tmp_in), "-af", f"rubberband=tempo={tempo}:pitch={pitch}:formant=preserved:pitchq=quality", str(tmp_out)], check=True)
    o, _ = sf.read(tmp_out); tmp_in.unlink(); tmp_out.unlink(); return o if o.ndim == 1 else o.mean(1)

def stretch_pauses(w, sr, k):   # make the pauses he already takes longer (not the gaps between syllables)
    n = int(sr * 0.02); e = np.array([np.sqrt(np.mean(w[i:i + n] ** 2)) for i in range(0, len(w) - n, n)]); thr = e.max() * 0.04
    quiet = e < thr; out = []; i = 0; last = 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            if (j - i) * 0.02 >= 0.16 and i > 0 and j < len(quiet):   # a real pause, inside the line
                mid = (i + j) // 2 * n; out.append(w[last:mid]); out.append(np.zeros(int((j - i) * n * (k - 1)))); last = mid
            i = j
        else: i += 1
    out.append(w[last:]); return np.concatenate(out)

def whisper(w, sr):   # the same words with the voicing taken out: keep each frame's spectrum, randomize the phase
    N, H = 1024, 256; win = np.hanning(N); out = np.zeros(len(w) + N); norm = np.zeros(len(w) + N)
    for i in range(0, len(w) - N, H):
        X = np.fft.rfft(w[i:i + N] * win); mag = np.abs(X)
        mag = np.convolve(mag, np.ones(9) / 9, mode="same")   # smear the harmonics so it's breath, not a voice
        y = np.fft.irfft(mag * np.exp(1j * rng.uniform(0, 2 * np.pi, len(mag))), N) * win; out[i:i + N] += y; norm[i:i + N] += win ** 2
    out = out[: len(w)] / np.maximum(norm[: len(w)], 1e-3)
    return sosfilt(butter(2, [1200, 9000], btype="bandpass", fs=sr, output="sos"), out)

def room(w, sr, wet):   # a small, dark room
    L = int(sr * 0.55); t = np.arange(L) / sr; ir = rng.standard_normal(L) * np.exp(-t / 0.13)
    ir = sosfilt(butter(2, 3500, btype="lowpass", fs=sr, output="sos"), ir); ir[: int(sr * 0.012)] = 0; ir /= np.sqrt(np.sum(ir ** 2))
    r = fftconvolve(w, ir); r = np.concatenate([r, np.zeros(len(w) + L - len(r))])[: len(w) + L]; o = np.concatenate([w, np.zeros(L)]); return o * (1 - wet * 0.5) + r * wet

def shelf(w, sr):   # warmer: a little more low end, a little less hiss on top
    low = sosfilt(butter(2, 180, btype="lowpass", fs=sr, output="sos"), w); high = sosfilt(butter(2, 6500, btype="highpass", fs=sr, output="sos"), w)
    return w + low * 0.35 - high * 0.25

def level(w, sr, target):
    n = int(sr * 0.05); r = np.array([np.sqrt(np.mean(w[i:i + n] ** 2)) for i in range(0, len(w) - n, n)]); r = r[r > r.max() * 0.1]
    g = 10 ** ((target - 20 * np.log10(np.sqrt(np.mean(r ** 2)))) / 20); return w * min(g, 0.89 / (np.abs(w).max() + 1e-9))

def trim_tail(w, sr):
    idx = np.where(np.abs(w) > np.abs(w).max() * 0.004)[0]; return w[: idx[-1] + int(sr * 0.05)] if len(idx) else w

for line in script["lines"]:
    if only and line["id"] not in only: continue
    src = fdir / "vo" / f"{line['id']}.wav"; keep = raw / f"{line['id']}.wav"
    if not keep.exists():
        if not src.exists(): continue
        shutil.copy(src, keep)
    w, sr = sf.read(keep); w = w if w.ndim == 1 else w.mean(1)
    o = {"whisper": 0.24, "pause": 1.4, "tempo": 0.95, "pitch": 0.92, "room": 0.16, **line.get("spooky", {})}
    v = rubber(w, sr, o["tempo"], o["pitch"])
    v = stretch_pauses(v, sr, o["pause"])
    v = shelf(v, sr)
    wh = whisper(v, sr); wh *= o["whisper"] * np.sqrt(np.mean(v ** 2)) / (np.sqrt(np.mean(wh ** 2)) + 1e-9)
    v = room(v + wh, sr, o["room"])
    v = trim_tail(v, sr); f = int(sr * 0.03); v[-f:] *= np.linspace(1, 0, f)
    v = level(v, sr, script["voices"][line["who"]].get("level", -22))
    sf.write(src, v, sr); line["dur"] = round(len(v) / sr, 3)
    print(f"{line['id']}: {len(w)/sr:.2f}s -> {line['dur']}s", flush=True)
spath.write_text(json.dumps(script, indent=1, ensure_ascii=False) + "\n")
