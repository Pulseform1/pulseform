"""Give a narrator room to breathe: lengthen the pauses at the punctuation of each line, so a read that rushes
(Dia often does) lands like a storyteller's. Nothing is re-generated or stretched; silence is only added inside the
gaps that are already there (after a sentence, a comma, a colon, an ellipsis).

    python tools/pace.py <film> [id ...]          (no ids = every line)

Each line's `cap` (its caption, where "..." marks a held beat) says where the pauses go. Minimum pauses: after a
sentence 0.38 s, after "..." 0.5 s, after a comma or colon 0.2 s. A line's "pace" in script.json scales them (1 = as
above, 0 = leave it alone). The untouched takes are kept in vo/raw/<id>.wav, so running it again starts from those.
Writes the new public/films/<film>/vo/<id>.wav and the line's `dur`.
"""
import difflib, json, re, sys, shutil, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
import numpy as np, soundfile as sf, librosa
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent.parent
film, only = sys.argv[1], set(sys.argv[2:])
fdir = ROOT / "public" / "films" / film; spath = fdir / "script.json"; script = json.loads(spath.read_text())
raw = fdir / "vo" / "raw"; raw.mkdir(exist_ok=True)
asr = WhisperModel("base.en", device="cpu", compute_type="int8")
W = lambda s: re.sub(r"[^a-z0-9]+", "", s.lower())

def marks(cap):   # the caption's words, each with the pause it asks for after it
    out = []
    for tok in cap.replace("*", "").split():
        p = 0.6 if tok.endswith("...") else 0.42 if re.search(r"[.?!][\"']?$", tok) else 0.2 if re.search(r"[,:;]$", tok) else 0
        out.append((W(tok), p))
    return out

for line in script["lines"]:
    if only and line["id"] not in only: continue
    k = line.get("pace", 1)
    src = fdir / "vo" / f"{line['id']}.wav"; keep = raw / f"{line['id']}.wav"
    if not keep.exists(): shutil.copy(src, keep)
    w, sr = sf.read(keep); w = w if w.ndim == 1 else w.mean(1)
    if not k: sf.write(src, w, sr); line["dur"] = round(len(w) / sr, 3); continue
    words = [x for s in asr.transcribe(librosa.resample(w.astype(np.float32), orig_sr=sr, target_sr=16000), beam_size=5, word_timestamps=True)[0] for x in s.words]
    want = marks(line.get("cap", line["text"]))
    # line up what was heard with the caption's words (numbers are written differently, so match loosely)
    sm = difflib.SequenceMatcher(None, [W(x.word) for x in words], [m[0] for m in want], autojunk=False)
    pause = {}
    for a, b, n in sm.get_matching_blocks():
        for j in range(n): pause[a + j] = want[b + j][1]
    # whisper's own punctuation fills in where the words didn't match (e.g. "48,000" vs "forty-eight thousand")
    for i, x in enumerate(words):
        if i not in pause: pause[i] = 0.38 if re.search(r"[.?!]$", x.word.strip()) else 0.2 if re.search(r"[,:;]$", x.word.strip()) else 0
    pieces, at, added = [], 0, 0.0
    for i in range(len(words) - 1):
        need = pause.get(i, 0) * k
        if not need: continue
        gap0, gap1 = words[i].end, words[i + 1].start; gap = gap1 - gap0
        if gap >= need: continue
        # cut in real silence (whisper's word edges drift by a tenth of a second or so, so search around the gap),
        # at the FIRST quiet moment after the word: a breath before the next word stays right in front of it. (Cutting
        # after the breath left "inhale... silence... word", which sounds like the narrator choking.)
        a, b = max(at + 1, int((gap0 - 0.08) * sr)), min(len(w) - 1, int((gap1 + 0.1) * sr))
        n = int(sr * 0.02); pk = np.abs(w).max() + 1e-9
        if b - a < n * 2: continue
        js = list(range(a, b - n, n // 2)); e = [20 * np.log10(np.sqrt(np.mean(w[j:j + n] ** 2)) / pk + 1e-9) for j in js]
        quiet = [k for k in range(len(e) - 1) if e[k] < -40 and e[k + 1] < -40]   # 30 ms of real quiet, never inside a word
        if not quiet: continue
        c = js[quiet[0]] + n // 2   # a final t or k (its burst is louder than -40 dB) stays with its word
        f = int(sr * 0.02); seg = w[at:c].copy()
        if len(seg) > f: seg[-f:] *= np.linspace(1, 0, f)
        pieces += [seg, np.zeros(int(sr * (need - max(0, gap))))]; added += need - max(0, gap); at = c
        nxt = w[c:c + f]; w = w.copy(); w[c:c + len(nxt)] *= np.linspace(0, 1, len(nxt))
    pieces.append(w[at:]); out = np.concatenate(pieces)
    sf.write(src, out, sr); line["dur"] = round(len(out) / sr, 3)
    print(f"{line['id']}: +{added:.2f}s -> {line['dur']}s", flush=True)
spath.write_text(json.dumps(script, indent=1, ensure_ascii=False) + "\n")
