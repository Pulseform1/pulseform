"""Catch a narrator choking on words: stutters, swallowed or slurred syllables, a half-started extra word at the end,
and reads so fast the words run together. Whisper alone misses most of these (its language model hears the sentence
it expects), so every take is also transcribed letter by letter with a CTC model that has no language model and
writes down exactly the sounds it hears.

    python tools/vocheck.py <film> [id ...]          report on the finished lines (vo/raw when it exists)

Used by tools/voices_dia.py to score every take. Per line:
  lit    how closely the literal (letter-by-letter) transcript matches the script, 0..1
  extra  words in the literal transcript the script doesn't have (a stutter, "the al- alley", a fragment at the end)
  wp     whisper's confidence in its least-sure word of the line (a slurred word scores low)
  rate   words per second while speaking (pauses longer than a quarter second don't count)
A take is clean when lit >= 0.9, extra == 0, wp >= 0.5 and rate <= 3.6 (a fast but clear storyteller reads ~2.8).
"""
import difflib, json, re, sys, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
import numpy as np

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def say(n):   # 0..999999 in words
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + say(n % 100))
    return say(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + say(n % 1000))

def spoken(text):   # the words a listener should hear, the way a reader says them
    s = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", text)
    s = s.replace("box.pulseform.org", "box dot pulseform dot org")
    s = re.sub(r"\b(\d{1,2}):(\d\d)\b", lambda m: say(int(m[1])) + " " + ("o'clock" if m[2] == "00" else ("oh " + ONES[int(m[2])]) if m[2][0] == "0" else say(int(m[2]))), s)
    s = re.sub(r"\b(1[89]|20)(\d\d)\b", lambda m: say(int(m[1])) + " " + (say(int(m[2])) if m[2] != "00" else "hundred"), s)   # years
    s = re.sub(r"\$(\d+)", lambda m: say(int(m[1])) + " dollars", s)
    s = re.sub(r"(\d+)%", lambda m: say(int(m[1])) + " percent", s)
    s = re.sub(r"\b(\d+),(\d{3})\b", r"\1\2", s)
    s = re.sub(r"\b\d+\b", lambda m: say(int(m[0])), s)
    s = re.sub(r"\bAM\b", "a m", s); s = re.sub(r"\bPM\b", "p m", s)
    s = s.lower().replace("-", " ").replace("'", "")
    return re.sub(r"[^a-z ]+", " ", s).split()

_ctc = None; _asr = None
def models():
    global _ctc, _asr
    if _ctc is None:
        import torch
        from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
        from faster_whisper import WhisperModel
        ck = "facebook/wav2vec2-large-960h-lv60-self"
        _ctc = (Wav2Vec2Processor.from_pretrained(ck), Wav2Vec2ForCTC.from_pretrained(ck).eval())
        _asr = WhisperModel("small.en", device="cpu", compute_type="int8")
    return _ctc, _asr

def literal(y16):   # letter-by-letter transcript, no language model
    import torch
    (proc, model), _ = models()
    x = proc(y16, sampling_rate=16000, return_tensors="pt").input_values
    with torch.inference_mode(): ids = model(x).logits.argmax(-1)[0]
    return proc.decode(ids).lower().replace("'", "").split()

def check(w, sr, text):
    """Score one take (mono float array at sr) against the line's script text. Returns a dict (see the module doc)."""
    import librosa
    want = spoken(text)
    y16 = librosa.resample(np.asarray(w, dtype=np.float32), orig_sr=sr, target_sr=16000)
    y16 = y16 / (np.abs(y16).max() + 1e-9) * 0.9
    lit_words = literal(y16)
    _, asr = models()
    segs, _ = asr.transcribe(y16, beam_size=5, word_timestamps=True, condition_on_previous_text=False)
    words = [x for s in segs for x in s.words]
    heard = [re.sub(r"[^a-z]", "", x.word.lower().replace("-", " ")) for x in words]
    # literal match, letters only (a split or joined word isn't an error; an extra syllable is)
    a, b = "".join(lit_words), "".join(want)
    lit = difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()
    extra = []; sm = difflib.SequenceMatcher(None, lit_words, want, autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "insert" or op == "equal": continue
        got = "".join(lit_words[i1:i2]); exp = "".join(want[j1:j2])
        if op == "delete" or len(got) > len(exp) + 2: extra.append(" ".join(lit_words[i1:i2]))
    # a repeated word or syllable run, e.g. "the the", "al alley"
    for i in range(1, len(lit_words)):
        p, c = lit_words[i - 1], lit_words[i]
        if (p == c or (len(p) >= 2 and c.startswith(p) and len(p) < len(c))) and not any(want[j - 1:j + 1] == [p, c] for j in range(1, len(want))):
            extra.append(p + " " + c)
    wp = min((x.probability for x in words), default=0.0)
    # speaking rate: words over the time spent talking (long pauses removed)
    talk = 0.0
    for i, x in enumerate(words):
        talk += x.end - x.start
        if i + 1 < len(words): talk += min(0.25, max(0.0, words[i + 1].start - x.end))
    rate = len(want) / talk if talk > 0.3 else 0.0
    ok = lit >= 0.9 and not extra and wp >= 0.5 and rate <= 3.6
    return {"lit": round(lit, 3), "extra": extra, "wp": round(float(wp), 2), "rate": round(rate, 2), "ok": ok,
            "heard": " ".join(lit_words), "whisper": " ".join(heard)}

if __name__ == "__main__":
    import soundfile as sf
    ROOT = Path(__file__).resolve().parent.parent
    film, only = sys.argv[1], set(sys.argv[2:])
    fdir = ROOT / "public" / "films" / film; script = json.loads((fdir / "script.json").read_text())
    bad = 0
    for line in script["lines"]:
        if only and line["id"] not in only: continue
        p = fdir / "vo" / "raw" / f"{line['id']}.wav"; p = p if p.exists() else fdir / "vo" / f"{line['id']}.wav"
        if not p.exists(): continue
        w, sr = sf.read(p); w = w if w.ndim == 1 else w.mean(1)
        r = check(w, sr, line["text"]); bad += not r["ok"]
        print(f"{line['id']:4} {'ok ' if r['ok'] else 'BAD'} lit {r['lit']:.2f} wp {r['wp']:.2f} rate {r['rate']:.2f} extra {r['extra']}  | {r['heard']}", flush=True)
    print(f"{bad} line(s) flagged")
