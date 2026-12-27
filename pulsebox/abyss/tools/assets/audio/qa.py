# Check every finished file (format, level, silence, DC, loop points, group balance, licence record) and draw contact sheets.
#   python qa.py            numbers only, exit code 1 on a failure
#   python qa.py --sheets   also writes spectrogram sheets to $ABYSS_RAW/audio/pics/sheet_*.png
import json, os, re, subprocess, sys
import numpy as np
from dsp import *

n = lambda s, k: [f'{s}_{i + 1}' for i in range(k)]
SEA_LOOPS = 'boat_inside boat_engine pool reef kelp deep scooter vents'.split()                                   # the under-water game: 12 to 25 s
DREAD_LOOPS = 'dread hunt'.split()                                                                                    # alone on Lantern: 12 to 30 s
LOOPS = 'waves_shore waves_open waves_storm wind_light wind_strong rain jungle_day night_insects underwater underwater_deep fire radio_static reel_loop motor_loop'.split() + SEA_LOOPS + DREAD_LOOPS
MUSIC = 'music_theme music_day_1 music_day_2 music_night music_under music_deep music_lantern music_wonder'.split() + (DREAD_MUSIC := ['music_dread', 'music_dark'])
SETS = [n('thunder', 4), n('gull', 5), n('step_sand', 5), n('step_wood', 5), n('step_grass', 5), n('step_rock', 4), n('step_water', 5), n('splash_in', 2), ['splash_out_1'], n('swim', 4), n('bubbles', 3), n('oar', 4), n('oarlock', 4), n('boat_creak', 4), n('cast', 2), ['bobber_plop'], n('fish_splash', 3),
        ['line_creak'], ['line_snap'], n('pickup', 2), n('coin', 2), ['eat_1'], ['gasp_1'], ['heartbeat'], ['door'], ['ui_click'], ['ui_open', 'ui_close'], ['ui_deny'], ['page_turn'], ['catch_small'], ['catch_rare'], ['level_up'], ['discovery'], ['quest_done'], n('whale', 2), n('metal_groan', 2), ['sonar_ping'], ['deep_call']]
SEA = [n('breath_in', 3), n('breath_out', 3), n('breath_fast', 2), n('shutter', 2), ['strobe'], ['focus'], ['photo_star'], ['note_done'], ['upgrade'], ['tank_fill'], ['low_air'], n('pool_in', 2), n('pool_out', 2), n('step_metal', 5), n('hull_groan', 4), n('switch', 2), n('dolphin', 3), n('whale_song', 3), n('school', 2), n('leviathan', 3), ['leviathan_pass']]
DREAD = [n('knock', 3), n('knock_in', 2), n('step_wet', 4), n('flicker', 2), ['power_down'], ['power_up'], n('breath_other', 3), n('whisper', 3), ['tape_on', 'tape_off'], n('sting', 2), ['sting_soft'], ['riser'], n('rub', 2), ['scratch_glass'], ['lamp_die'], n('answer_breath', 2)]
SETS += SEA + DREAD; STEREO = ['leviathan_pass']
ONES = [i for s in SETS for i in s]; ALL = LOOPS + ONES + MUSIC

def probe(p):
    r = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', p], capture_output=True, text=True).stdout); s = r['streams'][0]; return s['codec_name'], int(s['sample_rate']), int(s['channels']), int(s['bit_rate']) // 1000
def quiet_run(x, floor=-62., win=.02):
    """longest stretch under the floor, in seconds, ignoring the last second"""
    w = secs(win); a = np.abs(np.atleast_2d(x)).max(0); a = a[:len(a) // w * w].reshape(-1, w).max(1) < db(floor); a = a[:max(1, len(a) - int(1 / win))]; best = c = 0
    for v in a: c = c + 1 if v else 0; best = max(best, c)
    return best * win

def main():
    bad, info, total = [], {}, 0; rec = {r['id']: r for r in json.load(open(META))['files']} if os.path.exists(META) else {}
    for i in ALL:
        p = os.path.join(OUT, i + '.mp3'); F = lambda m: bad.append(f'{i}: {m}')
        if not os.path.exists(p): F('missing'); continue
        total += os.path.getsize(p); codec, sr, ch, kb = probe(p); x = decode(p, ch=ch); X = np.atleast_2d(x); T = X.shape[1] / SR; pk = peak(X); l = lufs(X) if T > 1 else moment(X); loop, mus = i in LOOPS, i in MUSIC; r = rec.get(i)
        if codec != 'mp3' or sr != 44100: F(f'{codec} {sr}')
        if ch != (2 if loop or mus or i in STEREO else 1): F(f'{ch} channels')
        if r and r['kbps'] != kb: F(f"{kb} kbps, record says {r['kbps']}")
        if pk > -.8 or truepeak(X) > -.5: F(f'peak {pk:.1f} dBFS, true peak {truepeak(X):.1f}')
        hot = float(loud_curve(X, .1, .01, True).max())                       # loudest tenth of a second
        if not (loop or mus) and hot < -28: F(f'quiet, {hot:.1f} LUFS at its loudest')
        if np.abs(X.mean(1)).max() > 1e-3: F('DC offset')
        if (np.abs(X) > .999).sum() > 0: F('clipped')
        if not r: F('no licence record')
        elif not r['licence'] or not all(re.search(r'CC0|Public [Dd]omain|Original', q['licence']) for q in r['parts']): F(f"licence {r['licence']}")
        note = ''
        if loop or mus:
            g = quiet_run(X); 
            if g > (.25 if loop else 5. if i == 'music_dread' else 1.2): F(f'silent for {g:.1f} s')
        if loop:
            if not ((12 <= T <= 25) if i in SEA_LOOPS else (12 <= T <= 30) if i in DREAD_LOOPS else (19.5 <= T <= 45)): F(f'length {T:.1f}')
            k = secs(1.5); E = lambda y: np.array([todb(rms(bp(y, *b))) for b in BANDS[:4]]); d = E(X[:, -k:]) - E(X[:, :k]); s = loud_curve(seam(X), .4, .1); near = loud_curve(X, .4, .1); note = f'ends {np.abs(d).mean():.1f} dB apart, seam {s[25:50].min():.0f}..{s[25:50].max():.0f} within {near.min():.0f}..{near.max():.0f}'
            if s[25:50].max() > near.max() + 1.5 or s[25:50].min() < near.min() - 2.5: F('seam stands out: ' + note)
            if abs(l + 23) > 1.8: F(f'loudness {l:.1f}')
        if mus and abs(l + (22. if i == 'music_dread' else 19.5)) > 1.6: F(f'loudness {l:.1f}')
        if not (loop or mus):
            a = np.abs(X).max(0); on = np.argmax(a > a.max() * db(-40)) / SR; 
            if on > .16 and i not in STEREO: F(f'starts {on * 1000:.0f} ms late')
            if a[:3].max() > .06 or a[-3:].max() > .02: F('edge is not at rest')
        info[i] = (T, l, pk, l if loop or mus else moment(X)); print(f'{i:17s}{T:7.2f}s {ch}ch {kb:4d}k {l:7.1f} LUFS {pk:6.1f} dBFS {os.path.getsize(p) / 1024:6.0f} KB  {note}')
    for s in SETS:
        v = [info[i][1] for i in s if i in info]
        if len(v) > 1 and max(v) - min(v) > 4.: bad.append(f'{s[0]}..: loudness spread {max(v) - min(v):.1f} dB')
    new = sum(os.path.getsize(os.path.join(OUT, i + '.mp3')) for i in SEA_LOOPS + [i for s in SEA for i in s] + ['music_lantern', 'music_wonder'] if i in info)
    if new > 3.5e6: bad.append(f'the under-water set is {new / 1e6:.2f} MB, more than 3.5')
    late = sum(os.path.getsize(os.path.join(OUT, i + '.mp3')) for i in DREAD_LOOPS + DREAD_MUSIC + [i for s in DREAD for i in s] if i in info)
    if late > 3.2e6: bad.append(f'the dread set is {late / 1e6:.2f} MB, more than 3.2')
    hit = min((info[i][3] for i in ('sting_1', 'sting_2') if i in info), default=99); bad += [f'{i}: louder than the hits ({info[i][3]:.1f} LUFS)' for i in ONES if i in info and i[:6] != 'sting_' and info[i][3] > hit]
    x = np.atleast_2d(decode(os.path.join(OUT, 'music_lantern.mp3'), ch=2)); q = secs(.05)
    if max(peak(x[:, :q]), peak(x[:, -q:])) > -40: bad.append('music_lantern: does not meet itself quietly')
    extra = sorted(set(f[:-4] for f in os.listdir(OUT) if f.endswith('.mp3')) - set(ALL)); bad += [f'{e}: not in the brief' for e in extra]
    print(f'\n{len(info)} of {len(ALL)} files, {total / 1e6:.2f} MB (under-water set {new / 1e6:.2f} MB, dread set {late / 1e6:.2f} MB)' + (f'\n{len(bad)} problems:\n  ' + '\n  '.join(bad) if bad else '\nall checks passed')); 
    if '--sheets' in sys.argv: sheets()
    return 1 if bad else 0

def sheets():
    from PIL import Image, ImageDraw
    pal = np.array([[np.interp(v, [0, .25, .45, .62, .78, .9, 1], c) for c in ([4, 38, 120, 204, 248, 252, 255], [6, 22, 34, 70, 142, 214, 255], [22, 92, 110, 72, 40, 90, 225])] for v in np.linspace(0, 1, 256)], np.uint8)
    def tile(i, w, h):
        x = mono(decode(os.path.join(OUT, i + '.mp3'), ch=2)); N = 1024 if len(x) < SR * 4 else 4096; x = np.pad(x, (0, max(0, N + 1 - len(x)))); j = np.linspace(0, len(x) - N - 1, w).astype(int); P = np.abs(np.fft.rfft(np.stack([x[a:a + N] for a in j]) * np.hanning(N), axis=1)); f = np.geomspace(35, 16000, h); L = todb(np.stack([np.interp(f, np.fft.rfftfreq(N, 1 / SR), p) for p in P], 1)[::-1]); return Image.fromarray(pal[np.clip((L - L.max() + 72) / 72 * 255, 0, 255).astype(np.uint8)])
    for name, ids, cols, w, h in (('loops', LOOPS, 2, 560, 90), ('music', MUSIC, 1, 1120, 130), ('ones', ONES, 8, 140, 60)):
        ids = [i for i in ids if os.path.exists(os.path.join(OUT, i + '.mp3'))]; im = Image.new('RGB', (cols * (w + 6), -(-len(ids) // cols) * (h + 16)), (18, 18, 20)); d = ImageDraw.Draw(im)
        for q, i in enumerate(ids): a, b = q % cols * (w + 6), q // cols * (h + 16); d.text((a + 2, b + 2), i, fill=(235, 235, 235)); im.paste(tile(i, w, h), (a, b + 15))
        im.save(os.path.join(PICS, f'sheet_{name}.png')); print('sheet', os.path.join(PICS, f'sheet_{name}.png'))
if __name__ == '__main__': sys.exit(main())
