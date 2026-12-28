"""Every sound effect in the battle, made from nothing: noise, sines and struck-metal sums. Anything with a pitch is in A minor, like both songs.
   python sfx.py out.mp3 out.json [pictures.png]      one long file with a click at the front to measure the decoder's delay by, and where each sound lies in it"""
import sys, json, subprocess, numpy as np, scipy.signal as S
R = 44100; rng = np.random.default_rng(5); TAU = 2*np.pi; T = lambda d: np.arange(int(d*R))/R; N = dict(A2=110, C3=130.81, D3=146.83, E3=164.81, G3=196, A3=220, C4=261.63, D4=293.66, E4=329.63, G4=392, A4=440, B4=493.88, C5=523.25, D5=587.33, E5=659.26, G5=783.99, A5=880, C6=1046.5, D6=1174.7, E6=1318.5, G6=1568, A6=1760, E7=2637)
def env(d, a, dec, hold=0): t = T(d); return np.minimum(1, t/max(a, 1e-4))**1.2*np.exp(-np.maximum(0, t-a-hold)/dec)*np.minimum(1, (d-t)/(.3*d)).clip(0)
def curve(d, pts): t = T(d)/d; return np.exp(np.interp(t, [p[0] for p in pts], [np.log(p[1]) for p in pts]))
def shape(d, pts): return np.interp(T(d)/d, [p[0] for p in pts], [p[1] for p in pts])
def hiss(d, pts, bw=.8, seed=None):   # noise through a band that moves. pts: (0..1, Hz)
    n = int(d*R); x = (np.random.default_rng(seed) if seed else rng).standard_normal(n+4096); f, t, Z = S.stft(x, R, nperseg=1024, noverlap=768); c = np.exp(np.interp(np.linspace(0, 1, Z.shape[1]), [p[0] for p in pts], [np.log(p[1]) for p in pts])); b = np.interp(np.linspace(0, 1, Z.shape[1]), [0, 1], bw if isinstance(bw, tuple) else (bw, bw))
    Z *= np.exp(-.5*(np.log2(np.maximum(f, 20)[:, None]/c)/b)**2)/np.sqrt(np.maximum(c*b, 50))*30; return S.istft(Z, R, nperseg=1024, noverlap=768)[1][:n]
def tone(d, f, parts=(1,), vib=0): f = np.broadcast_to(f, int(d*R)) if np.ndim(f) == 0 else f[:int(d*R)]; p = np.cumsum(f)/R*TAU+vib*np.sin(TAU*5.5*T(d)); return sum(a*np.sin(p*(i+1)) for i, a in enumerate(parts))
def struck(d, f, modes, dec, amp=None):   # bells, glass, iron: partials that die at their own pace
    t = T(d); return sum((amp[i] if amp else 1/(1+i*.6))*np.sin(TAU*f*m*t+i*1.3)*np.exp(-t/(dec/(1+.55*i))) for i, m in enumerate(modes) if f*m < 17000)*np.minimum(1, t/.0012)*np.minimum(1, (d-t)/(.35*d)).clip(0)
BELL = (.5, 1, 1.19, 1.5, 2, 2.51, 2.66, 3.01, 4.1); IRON = (1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.22, 6.63, 8.2); GLASS = (1, 2.32, 4.25, 6.63, 9.38); CHIME = (1, 2.76, 5.40, 8.93); WOOD = (1, 2.57, 4.95)
def thump(d, f0, f1, dec, drive=1.5): return np.tanh(drive*tone(d, f1+(f0-f1)*np.exp(-T(d)/.035)))*env(d, .002, dec)
def at(x, *more):   # lay sounds over one another: (when, sound, loudness)
    n = max([len(x)]+[int(w*R)+len(y) for w, y, *_ in more]); o = np.zeros(n); o[:len(x)] = x
    for w, y, *g in more: i = int(w*R); o[i:i+len(y)] += y*(g[0] if g else 1)
    return o
def crack(d, dens, dec, lo=1500, hi=9000):   # sparks and splinters
    o = np.zeros(int(d*R)+2000); k = rng.exponential(1/dens, int(dens*d*3)).cumsum()
    for t in k[k < d]: f = np.exp(rng.uniform(np.log(lo), np.log(hi))); m = int(rng.uniform(.003, .014)*R); i = int(t*R); o[i:i+m] += np.sin(TAU*f*np.arange(m)/R)*np.exp(-np.arange(m)/m*5)*np.exp(-t/dec)*rng.uniform(.3, 1)
    return o[:int(d*R)]
def room(x, sec=.9, mix=.25, dark=5000, pre=.012, wide=1.):   # to stereo, with a hall behind it
    n = int(sec*1.3*R); r = [np.random.default_rng(90+c).standard_normal(n)*np.exp(-T(sec*1.3)[:n]*6.9/sec) for c in (0, 1)]; b, a = S.butter(2, dark/(R/2)); b2, a2 = S.butter(2, 180/(R/2), 'high'); out = []
    for c in (0, 1): h = S.lfilter(b2, a2, S.lfilter(b, a, r[c])); h /= np.sqrt((h**2).sum()); w = S.fftconvolve(x, h)*mix; w = np.concatenate([np.zeros(int(pre*R)), w]); y = np.zeros(len(w)); y[:len(x)] = x*(1-mix*.3); out.append(y+w*wide)
    return np.stack(out, 1)
flick = lambda d, f, dec: hiss(d, [(0, f), (1, f*.6)], .55)*env(d, .003, dec)
swing = lambda d, a, b, pk=.45, bw=.55: hiss(d, [(0, a), (pk, b), (1, a*.7)], bw)*shape(d, [(0, 0), (pk*.6, .35), (pk, 1), (min(.98, pk+.25), .3), (1, 0)])**1.5
ping = lambda f, d=.5, dec=.16, amp=None: struck(d, f, CHIME, dec, amp or [1, .35, .12, .05])
arp = lambda notes, gap, d=.9, dec=.32: at(np.zeros(10), *[(i*gap, ping(N[n], d, dec), .8+.2*i/len(notes)) for i, n in enumerate(notes)])
X = {}   # name: (sound, how loud its loudest moment is, in dB)
# ---- the menu and the choices
X['menu'] = room(at(np.zeros(10), *[(i*.045, flick(.12, 2300+i*420, .022), .8) for i in range(5)], (.05, swing(.30, 700, 3200, .35), .45), (.20, ping(N['E5'], .5, .12), .16)), .5, .16), -25
X['move'] = room(at(struck(.12, 1150, WOOD, .018), (0, flick(.04, 5200, .006), .5)), .25, .07), -26
X['pick'] = room(at(struck(.16, 620, WOOD, .03), (.0, flick(.05, 6000, .01), .6), (.012, ping(N['A5'], .5, .11), .5), (.055, ping(N['E6'], .55, .14), .5)), .5, .16), -22
X['back'] = room(at(struck(.14, 430, WOOD, .03), (.0, ping(N['E5'], .35, .07), .4), (.055, ping(N['A4'], .45, .10), .45), (.0, swing(.22, 1800, 600, .2), .25)), .45, .14), -25
X['no'] = room(at(thump(.16, 210, 120, .04), (0, struck(.1, 240, WOOD, .03), .8), (.105, thump(.18, 180, 100, .05), .9), (.105, struck(.1, 205, WOOD, .03), .7)), .3, .08), -23
X['target'] = room(at(swing(.13, 2500, 7500, .5, .4)*.7, (.055, struck(.42, 1864.7, IRON, .075), .34), (.055, ping(N['E6'], .4, .08), .4), (.055, flick(.03, 7000, .006), .7)), .5, .16), -23
X['lock'] = room(at(swing(.24, 900, 5200, .75, .5), (.17, struck(.5, 932, IRON, .10), .35), (.17, thump(.25, 190, 75, .06), .8), (.19, ping(N['A5'], .5, .12), .3)), .6, .18), -21
X['list'] = room(at(swing(.26, 700, 4600, .42, .6), (.10, flick(.16, 3400, .04), .8), (.12, thump(.2, 150, 70, .05), .5)), .5, .14), -23
X['hand'] = room(at(swing(.46, 500, 5200, .45, .6), (.20, struck(.7, 1244, IRON, .13), .16), (.21, thump(.4, 130, 48, .10), .8), (.21, hiss(.3, [(0, 7000), (1, 3000)], .5)*env(.3, .002, .07), .35)), .8, .20), -20
X['wing'] = room(at(np.zeros(10), *[(i*.075, swing(.24, 260+60*i, 1300+260*i, .5, .7), .7+.06*i) for i in range(4)]), .7, .18), -23
# ---- they are called
def riser(d, a, b, notes): t = T(d); return at(hiss(d, [(0, a), (1, b)], .5)*(t/d)**2.2, *[(d*(.25+.75*i/len(notes)), ping(N[n], .8, .22), .25+.25*i/len(notes)) for i, n in enumerate(notes)])
boom = lambda f=42, d=1.1, dec=.30: at(thump(d, 150, f, dec, 2.2), (0, hiss(.5, [(0, 900), (1, 160)], .9)*env(.5, .003, .11), .8))
chord = lambda ns, d=1.8, dec=.55, B=BELL: sum(struck(d, N[n], B, dec) for n in ns)/len(ns)
X['call_queen'] = room(at(riser(.52, 500, 6500, ['A4', 'C5', 'E5', 'A5', 'C6', 'E6']), (.50, boom()), (.50, chord(['A3', 'E4', 'C5', 'A5']), .9), (.52, hiss(1.1, [(0, 7000), (1, 2500)], .6)*env(1.1, .02, .30), .30)), 1.8, .34), -16
X['call_gate'] = room(at(hiss(.5, [(0, 120), (1, 520)], .6)*shape(.5, [(0, .1), (1, 1)])**2, *[(.07+.075*i+.01*(i % 2), struck(.35, 700+190*((i*5) % 4), IRON, .05), .28) for i in range(5)], (.49, boom(38, 1.3, .36), 1.1), (.49, struck(1.7, 98, IRON, .55), .8), (.50, struck(1.2, 233, IRON, .30), .5), (.60, np.tanh(4*tone(.85, curve(.85, [(0, 70), (.25, 128), (1, 62)]), (1, .8, .6, .5, .35, .3))*(1+.7*np.sin(TAU*31*T(.85))))*hiss(.85, [(0, 500), (.3, 900), (1, 350)], .8, 3)*shape(.85, [(0, 0), (.15, 1), (.6, .7), (1, 0)]), .75)), 1.5, .28, 3600), -15
X['call_bog'] = room(at(swing(.5, 1800, 200, .8, .5), (.48, boom(42, 1.1, .30), 1.1), (.48, hiss(.5, [(0, 1500), (1, 300)], .8)*env(.5, .004, .12), .9), *[(.86+.13*i, np.tanh(3.2*tone(.16, curve(.16, [(0, 96), (.5, 142), (1, 88)]), (1, .8, .7, .5, .35, .2))*(.55+.45*np.sin(2*np.pi*34*np.arange(int(.16*R))/R)))*env(.16, .008, .07), .5) for i in range(2)], *[(1.28+.16*i, struck(.25, 420, WOOD, .06), .9) for i in range(3)], (1.60, boom(60, .5, .12), .5)), 2.0, .30, 5200), -16
X['call_mart'] = room(at(np.zeros(10), *[(.09*i+.02*(i % 2), struck(.08, 1250 if i % 2 else 980, WOOD, .014), .40) for i in range(6)], *[(.10+.07*i, ping(N[n], .7, .16), .30) for i, n in enumerate(['E6', 'G6', 'A6', 'E7', 'A6', 'E7'])], (.46, swing(.5, 500, 2600, .8, .5), .9), (.52, hiss(1.0, [(0, 900), (.3, 2600), (1, 500)], .7)*env(1.0, .03, .32), .55), (.52, chord(['A2', 'E3', 'C4', 'E4', 'A4'], 1.8, .7), .9), (.52, boom(50, .8, .2), .6)), 2.0, .34, 6500), -16
# ---- what lands on them
X['card'] = room(at(swing(.10, 3500, 9000, .4, .4), (.055, flick(.07, 4200, .012), 1.1), (.055, struck(.2, 1480, IRON, .035), .28)), .4, .12), -19
X['punch'] = room(at(thump(.26, 230, 62, .055, 2.4), (0, hiss(.16, [(0, 2200), (1, 500)], .9)*env(.16, .001, .022), 1.1)), .4, .10, 3500), -15
X['e_hit'] = room(at(thump(.7, 200, 40, .17, 3), (0, hiss(.4, [(0, 1700), (1, 250)], 1)*env(.4, .001, .06), 1.2), (.01, struck(.6, 176, IRON, .13), .4), (.03, crack(.5, 70, .16, 400, 2600), .5)), .9, .20, 3200), -12
X['e_slash'] = room(at(swing(.17, 2600, 9500, .4, .45), (.06, struck(.8, 1318, IRON, .16), .30), (.06, struck(.7, 1975, IRON, .11), .2), (.065, hiss(.35, [(0, 8500), (1, 3000)], .5)*env(.35, .001, .07), .8), (.07, thump(.3, 170, 60, .07), .8)), 1.0, .22), -13
X['e_fire'] = room(at(hiss(1.3, [(0, 1100), (.15, 700), (1, 220)], (1.2, .8))*env(1.3, .015, .30)*(1+.35*hiss(1.3, [(0, 40), (1, 40)], .5, 8)), (0, thump(1, 140, 36, .26, 2.6), 1.), (.05, crack(1.1, 60, .40, 900, 5000), .55)), 1.2, .24, 3800), -12
X['e_ice'] = room(at(crack(.8, 150, .16, 2800, 11000)*1.1, *[(rng.uniform(0, .16), struck(.6, f, GLASS, .09), .26) for f in (1660, 2093, 2637, 3136, 3729, 4435)], (0, hiss(.3, [(0, 7500), (1, 5000)], .6)*env(.3, .001, .05), .9), (0, thump(.4, 210, 70, .08), .7)), 1.3, .28, 9000), -14
z = (hiss(.75, [(0, 5200), (1, 1700)], 1, 12)+.8*np.sign(np.sin(np.cumsum(180+160*(rng.random(int(.75*R)//300+1).repeat(300)[:int(.75*R)]))/R*TAU)))*(rng.random(int(.75*R)//420+1).repeat(420)[:int(.75*R)] > .35)
X['e_bolt'] = room(at(z*env(.75, .001, .13)*.6, (0, flick(.05, 7000, .008), 2.4), (.02, thump(1, 120, 38, .28, 2.6), 1.), (.06, hiss(1.1, [(0, 420), (1, 120)], .9)*env(1.1, .03, .32), 1.)), 1.4, .26, 6000), -12
X['e_gale'] = room(at(hiss(1.0, [(0, 380), (.35, 2100), (.6, 900), (1, 420)], .55)*shape(1.0, [(0, 0), (.25, 1), (.55, .6), (1, 0)]), (.05, hiss(.9, [(0, 900), (.3, 4200), (1, 1200)], .4)*shape(.9, [(0, 0), (.3, 1), (1, 0)])**1.5, .6), (.12, thump(.5, 130, 55, .12), .6), *[(.12+.07*i, flick(.08, 3000+500*i, .015), .45) for i in range(5)]), 1.0, .22), -14
X['e_moon'] = room(at(swing(.30, 900, 3500, .85, .5), (.24, boom(34, 1.6, .46), 1.15), (.24, chord(['A2', 'E3', 'A3', 'C4'], 2.2, .75), 1.), (.26, hiss(1.2, [(0, 8000), (1, 3000)], .5)*env(1.2, .03, .30), .25)), 2.2, .36, 5000), -11
X['e_lull'] = room(at(np.zeros(10), *[(.15*i, struck(1.3, N[n], (1, 1.004, 2.003, 3.01), .38), .55) for i, n in enumerate(['C6', 'A5', 'E5', 'G5', 'E5', 'A4'])]), 1.8, .36, 4500), -19
X['cast'] = room(at(swing(.42, 420, 2600, .6, .7), (.18, ping(N['A5'], .5, .12), .2)), .8, .2), -19
X['weak'] = room(at(struck(1.3, 554, IRON, .22), (0, hiss(.9, [(0, 9000), (1, 5000)], .7)*env(.9, .001, .20), .8), (0, chord(['A3', 'E4', 'A4', 'C5', 'E5'], 1.4, .35, (1, 2, 3, 4, 5)), .9), (0, thump(.6, 190, 48, .15, 2.6), 1.)), 1.3, .26), -13
X['shrug'] = room(at(struck(.5, 311, IRON, .07), (0, thump(.2, 170, 90, .05), .7)), .6, .16), -20
X['encore'] = room(at(hiss(.34, [(0, 700), (1, 8000)], .5)*(T(.34)/.34)**2, *[(.30+w, sum(np.tanh(2.2*tone(d, N[n]*(1+.002*k), (1, .7, .5, .4, .3, .2, .15))) for k, n in enumerate(ns))/len(ns)*env(d, .006, dc), g) for w, ns, d, dc, g in ((0, ('A3', 'C4', 'E4', 'A4'), .3, .07, .7), (.13, ('G3', 'D4', 'G4', 'B4'), .3, .07, .7), (.27, ('A3', 'E4', 'A4', 'C5', 'E5'), 1.1, .34, 1.))], (.30, thump(.3, 180, 60, .07), .7), (.57, boom(48, .9, .2), .8), (.57, hiss(1, [(0, 9500), (1, 6000)], .6)*env(1, .001, .24), .7)), 1.2, .26), -13
X['poof'] = room(at(hiss(.8, [(0, 1500), (1, 350)], .9)*env(.8, .02, .16), (.02, swing(.6, 1800, 500, .2, .5), .5), *[(.06*i, ping(N[n], .7, .15), .25) for i, n in enumerate(['E5', 'C5', 'A4'])]), 1.0, .28), -18
X['glass'] = room(at(crack(.9, 130, .22, 2200, 10000), *[(rng.uniform(0, .25), struck(.5, f, GLASS, .08), .28) for f in (1318, 1760, 2349, 2960, 3520, 4186, 4980)], (0, flick(.06, 5000, .012), 1.5)), 1.0, .22, 9000), -17
X['bossdie'] = room(at(np.tanh(3*tone(1.6, curve(1.6, [(0, 220), (.3, 150), (1, 45)]), (1, .7, .6, .4, .3)))*hiss(1.6, [(0, 1100), (1, 200)], .9, 4)*shape(1.6, [(0, 0), (.08, 1), (.6, .7), (1, 0)]), *[(.2+.28*i, struck(.9, 180+70*i, IRON, .2), .4) for i in range(4)], (1.25, boom(32, 2, .55), 1.4), (1.25, crack(1.3, 90, .40, 1200, 8000), .6), (1.32, arp(['A4', 'C5', 'E5', 'A5', 'C6', 'E6', 'A6'], .09, 1.2, .4), .6)), 2.4, .34), -11
# ---- what happens to us
X['heal'] = room(at(arp(['A4', 'C5', 'E5', 'A5', 'E6'], .068, 1.0, .30), (.0, hiss(.9, [(0, 2500), (1, 7500)], .4)*shape(.9, [(0, 0), (.4, .6), (1, 0)]), .22), (0, sum(tone(.95, N[n]) for n in ('A3', 'E4', 'C5'))/3*shape(.95, [(0, 0), (.25, 1), (1, 0)]), .35)), 1.5, .32), -18
X['wake'] = room(at(arp(['A3', 'E4', 'A4', 'C5', 'E5', 'A5', 'C6', 'E6', 'A6'], .075, 1.4, .42), (.45, chord(['A3', 'C5', 'E5'], 1.8, .6), .6), (0, hiss(1.3, [(0, 1200), (1, 8000)], .45)*shape(1.3, [(0, 0), (.6, .8), (1, 0)]), .3)), 2.0, .34), -16
X['glow'] = room(at(arp(['E6', 'A6', 'E7'], .05, .7, .18), (0, hiss(.5, [(0, 5000), (1, 9000)], .4)*shape(.5, [(0, 0), (.3, .5), (1, 0)]), .3)), 1.2, .30), -22
X['up'] = room(at(sum(np.tanh(1.8*tone(.75, curve(.75, [(0, N[n]*.75), (.35, N[n]), (1, N[n])]), (1, .5, .3, .2))) for n in ('A3', 'E4', 'A4'))/3*shape(.75, [(0, 0), (.3, 1), (.6, .7), (1, 0)]), (.22, ping(N['E5'], .8, .22), .5), (.29, ping(N['A5'], .8, .24), .5), (.0, swing(.5, 600, 3000, .55), .4)), 1.1, .26), -18
X['guard'] = room(at(thump(.35, 200, 80, .07), (.0, struck(.9, 392, IRON, .16), .35), (.03, struck(1.0, N['E5'], CHIME, .28), .35), (0, swing(.25, 900, 2600, .4), .5)), 1.0, .24), -18
X['gulp'] = room(at(np.zeros(10), (.0, flick(.05, 2500, .01), 1.2), *[(.16+.17*i, tone(.10, curve(.10, [(0, 210+25*i), (.5, 420+40*i), (1, 260)]))*env(.10, .008, .035), 1) for i in range(3)]), .3, .08), -21
X['roar'] = room(np.tanh(3.5*tone(.95, curve(.95, [(0, 95), (.2, 165), (.6, 150), (1, 85)]), (1, .9, .7, .6, .5, .4, .3))*(1+.6*np.sin(TAU*27*T(.95))))*hiss(.95, [(0, 600), (.25, 1100), (1, 450)], .9, 6)*shape(.95, [(0, 0), (.12, 1), (.6, .8), (1, 0)]), 1.1, .26, 3500), -15
X['ouch'] = room(at(thump(.35, 190, 55, .075, 2.4), (0, hiss(.22, [(0, 1500), (1, 350)], .9)*env(.22, .001, .035), 1.1), (.01, struck(.25, 146, WOOD, .05), .6)), .5, .13, 3000), -14
X['block'] = room(at(struck(.8, 466, IRON, .11), (0, thump(.25, 220, 85, .06), 1.1), (0, flick(.05, 5000, .01), .8)), .8, .2), -16
X['lunge'] = room(at(swing(.42, 300, 1900, .8, .6), (0, tone(.42, curve(.42, [(0, 240), (1, 520)]), (1, .3, .2), .8)*shape(.42, [(0, 0), (.7, 1), (1, 0)]), .12)), .5, .16), -18
X['claw'] = room(at(np.zeros(10), *[(.018*i, swing(.18, 2200+300*i, 6500+700*i, .4, .35), .6) for i in range(4)], *[(.05+.018*i, struck(.45, 1108+233*i, IRON, .07), .18) for i in range(4)]), .7, .18), -16
X['snuff'] = room(at(hiss(1.25, [(0, 3500), (.9, 350), (1, 250)], .6)*(T(1.25)/1.25)**1.6, (1.22, hiss(.4, [(0, 1200), (1, 200)], .8)*env(.4, .002, .07), 1.6), (1.22, thump(.8, 110, 34, .22, 2.4), 1.2)), 1.3, .26, 3500), -14
t_ = T(2.0); X['gather'] = room(at(sum(tone(2.0, curve(2.0, [(0, f), (1, f*1.5)]), (1, .6, .4, .3)) for f in (55, 58.3, 82.4))/3*(t_/2)**1.5*(1+.4*np.sin(np.cumsum(4+9*t_/2)/R*TAU)), (0, hiss(2.0, [(0, 250), (1, 2800)], .5)*(t_/2)**2.2, .6), *[(.35*i, struck(.5, 330, IRON, .07), .10+.03*i) for i in range(6)]), 1.2, .26, 4000), -17
X['doom'] = room(at(boom(28, 2.4, .70), (0, hiss(1.8, [(0, 2600), (.2, 700), (1, 90)], 1.2)*env(1.8, .003, .40), 1.3), (0, struck(2.2, 73, IRON, .6), .7), (.02, crack(1.2, 80, .35, 700, 5000), .5), (0, chord(['A2', 'C3', 'E3'], 2, .5), .5)), 2.4, .34, 3500), -9
# ---- beginnings and ends
X['title'] = room(at(swing(.30, 600, 3500, .85, .6), (.25, boom(36, 1.5, .42), 1.1), (.25, struck(1.8, 220, IRON, .5), .5), (.25, chord(['A2', 'E3', 'C4'], 2, .6), .7)), 1.9, .32), -13
win = [('A4', 0), ('C5', .13), ('E5', .26), ('A5', .39), ('G5', .65), ('A5', .78), ('C6', .91), ('E6', 1.17)]; X['win'] = room(at(np.zeros(10), *[(w, at(ping(N[n], 1.5, .45), (0, np.tanh(1.6*tone(.5, N[n]/2, (1, .6, .4, .3)))*env(.5, .008, .16), .45)), .8) for n, w in win], (1.17, chord(['A3', 'E4', 'A4', 'C5', 'E5'], 2.4, .9), .9), (1.17, boom(50, .9, .24), .6), (1.17, hiss(1.8, [(0, 9000), (1, 6000)], .5)*env(1.8, .01, .5), .3)), 2.2, .34), -14
X['lose'] = room(at(np.zeros(10), *[(.34*i, chord([n], 2.0, .6), .8) for i, n in enumerate(['E4', 'C4', 'A3'])], (1.02, boom(34, 1.6, .4), .9), (1.02, chord(['A2', 'E3'], 2.2, .8), .8)), 2.2, .36, 3200), -16
# ---- on foot in the Keep: a boot on stone, a shape noticing you, and the blow that stops everything
X['step'] = room(at(thump(.10, 190, 95, .022, 1.2)*.8, (0, flick(.05, 2600, .010), .5), (.012, flick(.05, 5200, .012), .22)), .5, .20), -34
X['alert'] = room(at(ping(N['E5'], .5, .10), (.07, ping(N['B4']*1.06, .6, .14)), (0, swing(.22, 700, 3200, .5), .35)), .7, .25), -20
X['clash'] = room(at(struck(1.6, 392, IRON, .42), (0, thump(.5, 210, 42, .13, 2.4), 1.3), (0, crack(.5, 160, .10), .6), (0, flick(.12, 6200, .03), 1.0), (.05, swing(.7, 5200, 700, .15, .7), .5)), 1.6, .34), -13
# ---- even them out: the loudest 60 ms of each, as an ear would weigh it, is put where it was asked to be
bk, ak = S.butter(1, 1700/(R/2), 'high'); bl, al = S.butter(2, 90/(R/2), 'high'); ear = lambda x: S.lfilter(bl, al, x+.55*S.lfilter(bk, ak, x, axis=0), axis=0)
gap = int(.09*R); parts = [np.zeros((int(.5*R), 2))]; parts[0][int(.2*R)] = .9; pos = {}; at_ = len(parts[0]); w = int(.06*R)
UI = 'menu move pick back no target lock list hand wing'.split()   # these have to be heard over a song
for k, (x, db) in X.items():
    db += 5 if k in UI else 1
    p = np.sqrt(S.fftconvolve((ear(x)**2).mean(1), np.ones(w)/w)[w-1:].max()); x = x*10**(db/20)/p; tail = np.flatnonzero(np.abs(x).max(1) > 10**(-62/20))[-1]+1; x = x[:tail]; n = min(len(x), int(.03*R)); x[-n:] *= np.linspace(1, 0, n)[:, None]; pk = np.abs(x).max(); x = np.where(np.abs(x) > .7, np.sign(x)*(.7+.27*np.tanh((np.abs(x)-.7)/.27)), x); assert np.isfinite(x).all(), k
    pos[k] = [round(at_/R, 4), round(len(x)/R, 3)]; print(f'{k:11s} {len(x)/R:5.2f} s  peak {20*np.log10(pk):6.1f} dB'); parts += [x, np.zeros((gap, 2))]; at_ += len(x)+gap
y = np.concatenate(parts); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', sys.argv[1]], input=y.astype(np.float32).tobytes(), check=True); json.dump(dict(mark=.2, at=pos), open(sys.argv[2], 'w'), separators=(',', ':')); print(len(X), 'sounds', round(len(y)/R, 1), 's')
if len(sys.argv) > 3:
    from PIL import Image
    c = 9; W, H = 210, 130; rows = -(-len(X)//c); im = Image.new('L', (c*W, rows*H))
    for i, (k, (s, d)) in enumerate(pos.items()): z = y[int(s*R):int((s+d)*R)].mean(1); f, t, Z = S.stft(z, R, nperseg=1024, noverlap=896); g = np.geomspace(50, 16000, H-8); Q = 20*np.log10(np.abs(Z[[int(v/R*1024) for v in g]])+1e-7); Q = np.clip((Q+95)/75, 0, 1)[::-1]*255; im.paste(Image.fromarray(Q.astype(np.uint8)).resize((min(W-6, max(8, int(d*80))), H-8)), (i % c*W, i//c*H))
    im.save(sys.argv[3])
