"""Makes the two quiet pieces from nothing: no recording, no samples, only sums. sad: a slow piano for when somebody is low. tense: a drone with a heart in it, for when something is wrong.
   python calm.py sad|tense out.mp3      each goes round exactly: everything, the echo as well, is added up on a circle. the file holds one time round and a bit more, so the loop can be cut anywhere (music.js: CALM_)"""
import sys, subprocess, numpy as np
R = 44100; rng = np.random.default_rng(7); kind, out = sys.argv[1:3]; hz = lambda n: 440*2**((n-69)/12)
def room(x, secs, dark):   # the echo of a big soft room, on a circle
    n = len(x); m = int(secs*3*R); t = np.arange(m)/R; h = np.zeros((n, 2)); w = rng.standard_normal((m, 2))*np.exp(-t/secs*2.2)[:, None]*np.minimum(1, t/.02)[:, None]; np.add.at(h, np.arange(m) % n, w)
    H = np.fft.rfft(h, axis=0); f = np.fft.rfftfreq(n, 1/R); H *= (1/(1+(f/dark)**2))[:, None]*(f > 90)[:, None]; y = np.fft.irfft(np.fft.rfft(x, axis=0)*H, n, axis=0); return y/np.sqrt((y**2).mean())*np.sqrt((x**2).mean())
if kind == 'sad':
    BPM = 58; beat = 60/BPM; bars = 16; N = int(round(bars*4*beat*R)); x = np.zeros((N, 2))
    def key(b, n, v, d=5.):   # one soft hammer on one string
        b += rng.normal(0, .012); m = int(d*R); t = np.arange(m)/R; f = hz(n); y = np.zeros(m)
        for k in range(1, 9):
            fk = f*k*np.sqrt(1+.0004*k*k)
            if fk > 6000: break
            y += np.sin(2*np.pi*fk*t+rng.random()*.6)*np.exp(-t*(.55+.42*k)*(f/220)**.35)*np.exp(-.62*(k-1))*(1 if k < 3 else .8)
        y *= np.minimum(1, t/.006)*np.minimum(1, (d-t)/.5); y += np.convolve(rng.standard_normal(m), np.ones(40)/40, 'same')*np.exp(-t*60)*.10; p = np.clip((n-62)/40, -.5, .5); i = (int(b*beat*R)+np.arange(m)) % N; np.add.at(x, i, (y*v)[:, None]*[np.sqrt(.5-p*.5), np.sqrt(.5+p*.5)])
    # what the left hand does, a bar each, and what is sung over it: (beat, note, how hard)
    L = [[34, 53, 57, 62], [33, 53, 57, 60], [31, 53, 58, 62], [38, 53, 57, 62], [34, 53, 58, 62], [36, 52, 55, 62], [33, 52, 55, 60], [38, 50, 53, 57]]; L = L+[[31, 50, 58, 62], [34, 53, 57, 62], [41, 53, 57, 60], [36, 52, 55, 60], [31, 50, 53, 58], [34, 50, 53, 57], [33, 52, 57, 62], [33, 52, 55, 61]]
    M = [[(1, 69, .5), (3, 72, .4)], [(0, 74, .55), (2.5, 72, .4)], [(1, 70, .5), (3, 69, .4)], [(.5, 65, .5)], [(1, 69, .5), (2, 70, .45), (3, 72, .5)], [(0, 76, .55), (2.5, 74, .42)], [(1, 72, .5), (3, 67, .38)], [(0, 69, .5)], [(1, 74, .5), (3, 77, .5)], [(0, 76, .55), (2, 74, .45)], [(1, 72, .5), (3, 69, .4)], [(0, 67, .48), (2.5, 64, .36)], [(1, 65, .45), (3, 67, .4)], [(0, 69, .5), (2.5, 65, .36)], [(1, 64, .42), (3, 62, .36)], [(.5, 64, .4)]]
    for i, c in enumerate(L):
        key(i*4, c[0], .55, 6); key(i*4+.02, c[0]+12, .22, 6)
        for k, n in enumerate(c[1:]): key(i*4+1+k*.75, n, .26-.03*k)
        for b, n, v in M[i]: key(i*4+b, n, v*.62)
    t = np.arange(N)/N   # a breath of strings far behind it
    for i, c in enumerate(L):
        u = (t*bars-i+.5) % bars-.5; e = np.clip(np.minimum(u+.35, 1.35-u)/.7, 0, 1); e = e*e*(3-2*e)
        for n in c[1:]:
            for s, d in ((0, -.06), (1, .06)): f = np.round(hz(n+d)*N/R)*R/N; w = 2*np.pi*f*np.arange(N)/R; x[:, s] += e*.013*(np.sin(w)+.35*np.sin(2*w)+.12*np.sin(3*w))
    y = x+room(x, 2.6, 2600)*.55; G = .30
else:
    N = 32*R; t = np.arange(N)/R; x = np.zeros((N, 2)); on = lambda f: np.round(f*32)/32
    for f, v, r in ((36.71, .50, 3), (55, .30, 5), (73.42, .26, 2), (77.78, .10, 7), (110, .07, 4)):
        for s in (0, 1): x[:, s] += v*np.sin(2*np.pi*on(f*(1+.0011*(s*2-1)))*t+s)*(.72+.28*np.sin(2*np.pi*r*t/32+s*1.3))
    for k, (f, at) in enumerate(((587.3, 5), (622.3, 6.5), (880, 19), (932.3, 21), (1244.5, 22))):   # something thin, now and then, that never settles
        u = (t-at+16) % 32-16; e = np.exp(-(u/2.6)**2); s = k % 2
        for c in (0, 1): x[:, c] += e*(.034 if c == s else .016)*np.sin(2*np.pi*on(f)*t+.8*np.sin(2*np.pi*on(5.1)*t))
    for b in np.arange(0, 32, 4/3):   # a heart
        for a, v in ((0, 1), (.27, .62)): u = (t-b-a) % 32; x += (np.sin(2*np.pi*(44*u+5*(1-np.exp(-u*22))))*np.exp(-u*11)*np.minimum(1, u/.008)*.62*v)[:, None]
    w = np.fft.rfft(rng.standard_normal((N, 2)), axis=0); f = np.fft.rfftfreq(N, 1/R); w *= (np.exp(-((f-420)/260)**2))[:, None]; w = np.fft.irfft(w, N, axis=0); x += w/np.abs(w).max()*.10*(.5+.5*np.sin(2*np.pi*t/16))[:, None]
    y = x+room(x, 2.0, 1500)*.35; G = .34
y = y/np.sqrt((y**2).mean())*G*.42; y = np.tanh(y*1.1)/1.1; y = np.concatenate([y, y[:int(1.2*R)]]).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', out], input=y.tobytes(), check=True); print('LOOP', .6, round(.6+N/R, 5), 'peak', round(float(np.abs(y).max()), 3))
