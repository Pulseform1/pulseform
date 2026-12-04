"""The narrator, without the choking. Same voice as before (Chatterbox clones it from voices/refs/narrator-dia.wav, the
narrator's Dia reference), but read by an engine that doesn't stumble, and every take is checked letter by letter.

    python tools/voices_narrator.py <film> [id ...]        (no ids = every line whose speaker has "engine": "narrator")

Why the old narrator choked: Dia copies the pace of its voice prompt, and that prompt reads at ~270 words a minute, so
lines came out at 240-390 wpm with the words crushed together; it also repeats or half-starts the last word (the extra
word padding we cut off again), and tools/pace.py could splice silence in right after a breath, which sounds like a
gulp. Here:
  * Chatterbox (MIT, Resemble AI) reads each line from its plain text: no padding words, nothing to cut off.
  * Every take is scored by tools/vocheck.py (a literal CTC transcript catches stutters and swallowed syllables that
    whisper papers over). A take with a wrong, extra or missing sound is thrown away.
  * A take must also sound like a clean studio read (TorchAudio SQUIM's PESQ estimate >= 3.0) and like the same man
    (speaker-embedding similarity to the reference >= 0.8, Chatterbox's own voice encoder). Takes that fail either
    sound echoey, robotic or like somebody else, and are thrown away.
  * Of the clean takes, the clearest one wins, with a bonus for sounding most like the reference and for being close
    to `rate` words a second. Takes are NEVER time-stretched: stretching (even 4-8%) made lines sound like an echoey
    robot (PESQ ~1.2 against ~3.8 for the untouched takes in The Thirteenth Camper), and the voice flipped between
    natural and robotic line to line. A line that reads too fast gets more takes and a lower cfg instead.
  * Pauses come from tools/pace.py, which now cuts only in true silence right after a word, before any breath.
Speaker settings in script.json: {"engine": "narrator", "ref": "narrator-dia.wav", "ex": 0.55, "cfg": 0.4,
"rate": 3.7, "takes": 3, "level": -20}. Line settings: "takes" (more tries), "rate" (its own pace), "ex".
Writes public/films/<film>/vo/<id>.wav and the line's `dur`; the scores go to vo/check.json.
"""
import json, os, subprocess, sys, tempfile, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
import numpy as np, soundfile as sf, torch
sys.path.insert(0, str(Path(__file__).resolve().parent))
import vocheck
from chatterbox.tts import ChatterboxTTS

ROOT = Path(__file__).resolve().parent.parent
film, only = sys.argv[1], set(sys.argv[2:])
fdir = ROOT / "public" / "films" / film; spath = fdir / "script.json"; (fdir / "vo").mkdir(parents=True, exist_ok=True)
script = json.loads(spath.read_text())
torch.set_num_threads(int(os.environ.get("THREADS", "4")))
tts = ChatterboxTTS.from_pretrained(device="cpu")
cpath = fdir / "vo" / "check.json"; checks = json.loads(cpath.read_text()) if cpath.exists() else {}

def trim(w, sr):   # leading/trailing silence off, a little air kept, short fades
    db = 20 * np.log10(np.abs(w) + 1e-7); thr = db.max() - 42
    win = int(sr * 0.02); env = np.convolve((db > thr).astype(float), np.ones(win), "same") > 0
    idx = np.where(env)[0]
    if not len(idx): return w
    a, b = max(0, idx[0] - int(sr * 0.04)), min(len(w), idx[-1] + int(sr * 0.14))
    w = w[a:b].copy(); f = int(sr * 0.008); w[:f] *= np.linspace(0, 1, f); f = int(sr * 0.03); w[-f:] *= np.linspace(1, 0, f)
    return w

def stretch(w, sr, k):   # k > 1: slower. Rubber Band, high quality, formants preserved
    with tempfile.TemporaryDirectory() as d:
        a, b = f"{d}/a.wav", f"{d}/b.wav"; sf.write(a, w, sr)
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", a, "-af",
                        f"rubberband=tempo={1 / k:.4f}:transients=smooth:detector=soft:window=long:formant=preserved:pitchq=quality:smoothing=on", "-ar", str(sr), b], check=True)
        out, _ = sf.read(b)
    return out if out.ndim == 1 else out.mean(1)

def level(w, sr, target):   # the same loudness line to line (speech RMS), peaks under -1 dBFS
    n = int(sr * 0.05); r = np.array([np.sqrt(np.mean(w[i:i + n] ** 2)) for i in range(0, max(1, len(w) - n), n)]); r = r[r > r.max() * 0.1]
    g = 10 ** ((target - 20 * np.log10(np.sqrt(np.mean(r ** 2)) + 1e-9)) / 20); return w * min(g, 0.89 / (np.abs(w).max() + 1e-9))

def tail_db(w, sr):   # loud right at the very end = cut off mid-word
    n = int(sr * 0.1); return 20 * np.log10(np.sqrt(np.mean(w[-n:] ** 2)) / (np.abs(w).max() + 1e-9) + 1e-9)

def merit(r, td, target):   # higher is better: exact and confident first, then not rushed
    return r["lit"] * 4 + min(r["wp"], 0.6) - max(0.0, r["rate"] - target * 1.08) * 0.5 - (0.5 if td > -26 else 0)

from safetensors.torch import load_file
from huggingface_hub import hf_hub_download
from chatterbox.models.voice_encoder import VoiceEncoder
from torchaudio.pipelines import SQUIM_OBJECTIVE
import librosa
VE = VoiceEncoder(); VE.load_state_dict(load_file(hf_hub_download("ResembleAI/chatterbox", "ve.safetensors"))); VE.eval()
SQ = SQUIM_OBJECTIVE.get_model().eval()
def to16(w, sr): return librosa.resample(np.asarray(w, dtype=np.float32), orig_sr=sr, target_sr=16000)
def spk(w, sr):   # unit speaker embedding
    e = VE.embeds_from_wavs([to16(w, sr)], sample_rate=16000)[0]; return e / np.linalg.norm(e)
def pesq(w, sr):   # SQUIM's no-reference PESQ estimate (1 = robotic mush, 4.5 = studio clean)
    with torch.no_grad(): return float(SQ(torch.from_numpy(to16(w, sr))[None])[1])
REFE = {}

def lively(w, sr):   # how much the pitch moves (semitones SD): a speaker setting "lively" prefers the most animated clean take
    import librosa
    f0, _, _ = librosa.pyin(w.astype(np.float32), fmin=60, fmax=320, sr=sr, frame_length=1024); f0 = f0[~np.isnan(f0)]
    return float(np.std(12 * np.log2(f0 / np.median(f0)))) if len(f0) > 10 else 0.0

for line in script["lines"]:
    v = dict(script["voices"].get(line["who"], {}))
    if v.get("engine") != "narrator" or (only and line["id"] not in only): continue
    ref = str(ROOT / "voices" / "refs" / v.get("ref", "narrator-dia.wav"))
    ex, cfg = line.get("ex", v.get("ex", 0.55)), line.get("cfg", v.get("cfg", 0.4))
    target = line.get("rate", v.get("rate", 3.7)); want_takes = line.get("takes", v.get("takes", 3))
    seed0 = 4000 + sum(map(ord, line["id"])) * 13
    clean, allt = [], []
    for k in range(want_takes + line.get("extra", v.get("extra", 7))):   # stop once `takes` clean takes exist
        torch.manual_seed(seed0 + k * 101)
        w = tts.generate(line["text"], audio_prompt_path=ref, exaggeration=ex, cfg_weight=cfg).squeeze(0).numpy()
        w = trim(w, tts.sr); r = vocheck.check(w, tts.sr, line["text"]); td = tail_db(w, tts.sr)
        if ref not in REFE: rw, rsr = sf.read(ref); REFE[ref] = spk(rw if rw.ndim == 1 else rw.mean(1), rsr)
        sim, pq = float(spk(w, tts.sr) @ REFE[ref]), pesq(w, tts.sr); r["sim"], r["pesq"] = round(sim, 3), round(pq, 2)
        ok = r["lit"] >= 0.95 and not r["extra"] and r["wp"] >= 0.05 and td < -22 and pq >= v.get("minPesq", 3.0) and sim >= v.get("minSim", 0.8)
        print(f"  {line['id']} take {k + 1}: {'clean' if ok else 'reject'} lit {r['lit']:.2f} wp {r['wp']:.2f} rate {r['rate']:.2f} pesq {pq:.2f} sim {sim:.3f} tail {td:.0f}dB extra {r['extra']} | {r['heard']}", flush=True)
        mm = merit(r, td, target) + (sim - 0.85) * 6 + min(pq, 4.0) * 0.3 + (min(lively(w, tts.sr), 4.5) * 0.12 if v.get("lively") else 0)
        allt.append((mm, w, r)); (clean.append((mm, w, r)) if ok else None)
        if r["rate"] > target * 1.12: cfg = max(0.2, cfg - 0.04)   # rushing: lower cfg reads slower (never stretch)
        if len(clean) >= want_takes: break
    m, w, r = max(clean or allt, key=lambda x: x[0])
    note = "clean" if clean else "BEST-OF-REJECTS"
    w = level(w, tts.sr, v.get("level", -20) - (2 if line.get("mood") == "whisper" else 0))
    raw = fdir / "vo" / "raw" / f"{line['id']}.wav"
    if raw.exists(): raw.unlink()   # a fresh take: pace.py starts again from this one
    sf.write(fdir / "vo" / f"{line['id']}.wav", w.astype(np.float32), tts.sr, subtype="PCM_16"); line["dur"] = round(len(w) / tts.sr, 3)
    checks[line["id"]] = {"note": note, **{k: r[k] for k in ("lit", "extra", "wp", "rate", "sim", "pesq", "heard")}}
    print(f"{line['id']}: {line['dur']}s {note} (lit {r['lit']:.2f}, {r['rate']:.2f} w/s, pesq {r['pesq']}, sim {r['sim']})", flush=True)
    spath.write_text(json.dumps(script, indent=1, ensure_ascii=False) + "\n"); cpath.write_text(json.dumps(checks, indent=1) + "\n")
