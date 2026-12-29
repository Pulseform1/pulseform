"""Makes the battle music from the owner's recordings: louder by the asked amount with a limiter at the very top, cut to where the song really starts, and joined to itself where the chorus comes round again.
   python bake.py a|b|c|d|day|night recording out.mp3      prints where the loop starts and ends, in seconds (music.js: LOOPS, HALLS for c, the song of the halls, DAY and NIGHT for the two for walking about outside; d is an older one that nothing plays now)"""
import sys, subprocess, numpy as np, scipy.signal as S
# gain in dB, first sound, and two moments in the song that are alike: it leaves at the later one and comes back in at the earlier one
G, T0, A, B = {'a': (13, 2.30, 51.8, 148.32), 'b': (14, .95, 66.0, 177.1), 'c': (13, .40, 54.6, 154.6), 'd': (12, .05, 17.0, 57.0), 'day': (12, .01, 18.8, 131.6), 'night': (12, 1.05, 29.0, 141.01)}[sys.argv[1]]; R = 48000; FADE = .20
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[2], '-vn', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float); m = x.mean(1)
def onsets(c, w): a = int((c-w)*R); y = m[a:int((c+w)*R)]; Z = np.log1p(300*np.abs(S.stft(y, R, nperseg=2048, noverlap=2048-96)[2])); o = np.maximum(0, np.diff(Z, axis=1)).sum(0); return np.maximum(0, o-S.medfilt(o, 251))
W = 3.4; fr = R/96; a = onsets(A, W); b = onsets(B, W+.5); a0 = (a-a.mean())/a.std(); q = []
for l in range(len(b)-len(a)): c = b[l:l+len(a)]; q.append(((a0*(c-c.mean())).mean()/c.std(), l))
if sys.argv[1] in ('day', 'night'): q = [v for v in q if abs((B-W-.5+v[1]/fr)-(A-W)-(B-A)) < .06]   # fifty-six bars exactly: left to itself it slips a beat
best, l = max(q); L = (B-W-.5+l/fr)-(A-W); c = a+b[l:l+len(a)]; i = int(.35*len(c)); j = i+int(np.argmax(c[i:int(.65*len(c))])); hit = A-W+j/fr   # the strongest hit the two share
print('passages agree', round(best, 3), ' loop', round(L, 3), 's  drum at', round(hit, 3))
ia = int((hit-.014)*R); ib = ia+int(round(L*R)); d = int(FADE*R); u = np.linspace(0, 1, d)[:, None]; y = x[:ib].copy(); y[ib-d:ib] = y[ib-d:ib]*np.cos(u*np.pi/2)+x[ia-d:ia]*np.sin(u*np.pi/2); y = np.concatenate([y, x[ia:ia+R//2]]); s = int(T0*R); y = y[s:]; n = int(.03*R); y[:n] *= np.linspace(0, 1, n)[:, None]
# the recording of the hall song jumps: from 5.0 to 6.5 s there is a burst of something else. the downbeat at 4 s is joined straight to its twin at 8 s, just before the pick-up, so the beat never stumbles
gone = 0
if sys.argv[1] == 'c':
    at, far = 3.66, 4.0; gone = int(round(far*R)); i = int(at*R); f = int(.09*R); u = np.linspace(0, 1, f)[:, None]; mix = y[i:i+f]*np.cos(u*np.pi/2)+y[i+gone:i+gone+f]*np.sin(u*np.pi/2); y = np.concatenate([y[:i], mix, y[i+gone+f:]]); print('cut', round(gone/R, 4), 's out at', at)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-af', f'volume={G}dB,aresample=192000,alimiter=limit=0.89:attack=4:release=60:level=disabled,aresample={R}', '-c:a', 'libmp3lame', *(['-ar', '44100', '-b:a', '80k', '-compression_level', '0'] if sys.argv[1] in ('day', 'night') else ['-b:a', '128k']), '-map_metadata', '-1', sys.argv[3]], input=y.astype(np.float32).tobytes(), check=True)
print('LOOP', round((ia-s-gone)/R, 5), round((ib-s-gone)/R, 5))
