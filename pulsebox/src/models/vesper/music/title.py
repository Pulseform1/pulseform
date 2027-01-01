"""The song on the front page, out of the owner's recording: python music/title.py recording out.mp3
cuts it to where it starts, brings it up to the others, and goes round after 64 bars, from a beat to the same beat. prints the loop for OUTSIDE in music.js"""
import sys, subprocess, numpy as np
SR, A, BEAT, BARS, FADE, PAD, LIKE = 32000, 9.50, .2077, int((sys.argv+['']*2)[3] or 64), .024, .9, -16.5
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-vn', '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)[int(A*SR):].astype(np.float64)
# the beat: a strong, steady pulse about every .2077 s (fast: 289 a minute), four of them to a bar. where it falls is measured over six seconds round each of the two places, so the join is from a beat to the same beat of the bar, 64 bars on
H = 160; m = x.mean(1); n = (len(m)-1024)//H; S = np.stack([np.log1p(2000*np.abs(np.fft.rfft(m[i*H:i*H+1024]*np.hanning(1024)))/1024) for i in range(n)]); on = np.maximum(0, np.diff(S, axis=0)).mean(1); on -= np.convolve(on, np.ones(100)/100, 'same'); t = (np.arange(len(on))*H+H+512)/SR
def pulse(at, p=BEAT, w=3.): k = abs(t-at) < w; z = (on[k]*np.hanning(k.sum())*np.exp(-2j*np.pi*(t[k]-at)/p)).sum(); return at-np.angle(z)/2/np.pi*p
B = np.array([pulse(a) for a in np.arange(4, 70, 1.)]); K = np.round((B-B[0])/BEAT); BEAT = np.polyfit(K, B, 1)[0]; sh = lambda q: np.stack([S[int((q+d)*SR/H)] for d in np.arange(-.3, 2.5, .02)])
got = []
for a in np.arange(6, len(x)/SR-4-BARS*4*BEAT, BEAT): q = pulse(a); e = pulse(q+BARS*4*BEAT); got.append((float(((sh(q)-sh(e))**2).mean()), q, e))
like, q, e = min(got); J = int((q-.008)*SR); E = int((e-.008)*SR); lag = E-J
f = int(FADE*SR); u = np.linspace(0, np.pi/2, f)[:, None]; y = np.concatenate([x[:E-f], x[E-f:E]*np.cos(u)+x[J-f:J]*np.sin(u), x[J:J+int(PAD*SR)]])
g = int(.012*SR); y[:g] *= np.linspace(0, 1, g)[:, None]
L = float(subprocess.run(['ffmpeg', '-v', 'info', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=y.astype('<f4').tobytes(), capture_output=True).stderr.decode().rsplit('I:', 1)[1].split()[0]); y *= 10**((LIKE-L)/20); s = np.abs(y); y = np.where(s > .8, np.sign(y)*(.8+.18*np.tanh((s-.8)/.18)), y)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '80k', '-joint_stereo', '1', sys.argv[2]], input=y.astype('<f4').tobytes(), check=True)
# put the points a little way in, so that whatever an mp3 adds to its beginning does no harm
print('beat %.5f s (%.1f a minute), %d bars is %.3f, joined %.3f to %.3f, out by %.1f ms, unlike by %.4f (on the whole %.4f)' % (BEAT, 60/BEAT, BARS, BARS*4*BEAT, q, e, (e-q-BARS*4*BEAT)*1000, like, np.median([g_[0] for g_ in got])), 'was', L, 'LUFS'); print('loop', round(J/SR+.3, 5), round(E/SR+.3, 5), 'of', round(len(y)/SR, 2))
