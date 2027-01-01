"""Vesper's skeleton, and how strongly every point follows which bones (up to four each)."""
import numpy as np
from sculpt import step, cone
S = lambda c, s: (c[0]*s, c[1], c[2])
HIP, KNE, ANK, SHO, ELB, WRI = (.078, .940, 0), (.092, .530, .012), (.098, .10, -.030), (.180, 1.452, -.012), (.357, 1.232, -.026), (.520, 1.020, .007)
BONES = [('root', None, (0, 0, 0)), ('hips', 'root', (0, .96, 0)), ('spine', 'hips', (0, 1.08, 0)), ('chest', 'spine', (0, 1.24, -.005)), ('neck', 'chest', (0, 1.495, -.018)), ('head', 'neck', (0, 1.575, -.016))]
FS = [.15, .035, -.075, -.18]; FB = [(.0280, .084), (.0098, .092), (-.0088, .086), (-.0265, .069)]; FN = ['ix', 'md', 'rg', 'pk']; HAND = {}
for s, L in ((-1, 'R'), (1, 'L')):
    BONES += [('clav'+L, 'chest', S((.035, 1.46, -.01), s)), ('arm'+L, 'clav'+L, S(SHO, s)), ('fore'+L, 'arm'+L, S(ELB, s)), ('hand'+L, 'fore'+L, S(WRI, s))]
    f = np.array(S(WRI, s))-np.array(S(ELB, s)); f /= np.linalg.norm(f); t = np.array([0, 0, 1.]); t = t-f*(t@f); t /= np.linalg.norm(t); n = np.cross(t, f)*(1 if s < 0 else -1); at = lambda a, b, c: tuple(np.array(S(WRI, s))+f*a+t*b+n*c); HAND[L] = (np.array(S(WRI, s)), f, t, n)
    for k, (b, ln), sp in zip(FN, FB, FS): BONES += [(k+'1'+L, 'hand'+L, at(.080, b, 0)), (k+'2'+L, k+'1'+L, at(.080+ln*.46, b+sp*ln*.46, .004))]
    BONES += [('th1'+L, 'hand'+L, at(.020, .024, 0)), ('th2'+L, 'th1'+L, at(.075, .058, .012))]
    if L == 'R': BONES += [('card', 'handR', at(.200, .016, .004))]
    BONES += [('thigh'+L, 'hips', S(HIP, s)), ('shin'+L, 'thigh'+L, S(KNE, s)), ('foot'+L, 'shin'+L, S(ANK, s)), ('toe'+L, 'foot'+L, S((.123, .035, .098), s))]
    BONES += [('eye'+L, 'head', S((.0325, 1.6655, .078), s)), ('lid'+L, 'head', S((.0325, 1.673, .078), s)), ('ant'+L, 'head', S((.012, 1.700, .098), s))]
    BONES += [('flapF'+L, 'hips', S((.10, 1.13, .07), s)), ('flapB'+L, 'hips', S((.07, 1.13, -.09), s))]
HA = np.arange(8)*45.; [BONES.append((f'hair{i}', 'head', (float(np.sin(np.radians(a))*.080), 1.735, float(-.010+np.cos(np.radians(a))*.098)))) for i, a in enumerate(HA)]
BR = [(.040, 1.575, -.088), (.082, 1.565, -.035), (.110, 1.528, .046), (.106, 1.45, .118), (.104, 1.37, .136), (.100, 1.29, .140), (.097, 1.235, .146)]; [BONES.append((f'braid{i}', 'head' if i == 0 else f'braid{i-1}', p)) for i, p in enumerate(BR)]
BONES += [('ear', 'head', (.081, 1.627, -.004)), ('crav', 'chest', (0, 1.462, .100)), ('hch', 'hips', (-.090, .968, .085))]
ID = {b[0]: i for i, b in enumerate(BONES)}
def weights(V, tags, name, torso):
    V = np.asarray(V, np.float32); n = len(V); W = np.zeros((n, len(BONES)), np.float32); tags = np.array(tags); x, y, z = V.T
    def add(m, b, w): W[m, ID[b]] += np.broadcast_to(w, V.shape[:1])[m]
    for tg in np.unique(tags):
        m = tags == tg
        if tg == 'head':   # face, mask and neck
            k = step(1.50, 1.585, y) if name == 'skin' else np.ones(n, np.float32); add(m, 'head', k); add(m, 'neck', 1-k)
        elif tg[:3] in ('eye', 'lid'): add(m, tg, 1)
        elif tg[:3] == 'ant': k = step(.0, .11, np.linalg.norm(V-np.array([0, 1.70, .098], np.float32), axis=1)); add(m, tg, k); add(m, 'head', 1-k)
        elif tg == 'ear': add(m, 'ear', 1)
        elif tg == 'hch': add(m, 'hch', 1)
        elif tg == 'card': add(m, 'card', 1)
        elif tg in ('chest', 'hips', 'spine'): add(m, tg, 1)
        elif tg == 'trunk':  # padded clothes that must not be pulled out of shape by an arm
            s1 = step(1.06, 1.18, y); c1 = step(1.18, 1.32, y); add(m, 'hips', 1-s1); add(m, 'spine', s1*(1-c1)); add(m, 'chest', c1)
        elif tg == 'plate':  # iron on a shoulder: it goes where the arm goes
            sd_ = 'R' if x.mean() < 0 else 'L'; add(m, 'clav'+sd_, .08); add(m, 'arm'+sd_, .92)
        elif tg == 'tails':  # a long coat, open in front: each side goes with its own leg, or the thigh comes through it
            h1 = step(1.03, .70, y)*.95; l1 = step(-.15, .15, x); k1 = step(.66, .36, y)
            for w, L in ((1-l1, 'R'), (l1, 'L')): add(m, 'thigh'+L, h1*w*(1-k1)); add(m, 'shin'+L, h1*w*k1)
            add(m, 'hips', 1-h1)
        elif tg == 'skirt':  # one bell of cloth: the legs push it, they never split it
            h1 = step(1.02, .42, y)*.92; l1 = step(-.21, .21, x); k1 = step(.72, .34, y)
            for w, L in ((1-l1, 'R'), (l1, 'L')): add(m, 'thigh'+L, h1*w*(1-k1)); add(m, 'shin'+L, h1*w*k1)
            add(m, 'hips', 1-h1)
        elif tg == 'crav': k = step(1.45, 1.36, y); add(m, 'crav', k); add(m, 'chest', 1-k)
        elif tg == 'hair':  # locks loosen the further they are from the skull
            q = (V-np.array([0, 1.707, -.010], np.float32))/np.array([.0775, .088, .097], np.float32); o = step(1.10, 1.75, np.linalg.norm(q, axis=1))*step(1.80, 1.68, y)*.95; a = np.degrees(np.arctan2(x, z+.01)) % 360/45; i = np.floor(a).astype(int); f = a-i
            for k in range(8): add(m, f'hair{k}', o*((i % 8 == k)*(1-f)+((i+1) % 8 == k)*f))
            add(m, 'head', 1-o)
        elif tg == 'braid':
            P = np.array(BR, np.float32); d = np.linalg.norm(V[:, None]-P[None], axis=2); best = np.full(n, 9.); seg = np.zeros(n, int); tt = np.zeros(n)
            for i in range(len(P)-1): e = P[i+1]-P[i]; t = np.clip(((V-P[i])@e)/(e@e), 0, 1); dd = np.linalg.norm(V-P[i]-t[:, None]*e, axis=1); u = dd < best; best[u] = dd[u]; seg[u] = i; tt[u] = t[u]
            for i in range(len(P)): k = np.where(seg == i, 1-step(.55, 1.45, tt), 0)+np.where(seg == i-1, step(.55, 1.45, tt), 0)+np.where((seg == i+1) & (i < len(P)-1), 1-step(-.45, .45, tt), 0); add(m, f'braid{i}', k)
        elif tg[:4] == 'hand':
            L = tg[4]; O, f, t, nn = HAND[L]; q = V-O.astype(np.float32); a, b, c = q@f, q@t, q@nn; k = step(-.030, .012, a); add(m, 'fore'+L, 1-k); th = step(.028, .036, b)*step(.012, .030, a)*step(.135, .12, a); th = np.where(a > .072, step(.0435, .0485, b)*(a < .118), th); fg = step(.072, .090, a)*(1-th); e2 = step(.05, .085, a); add(m, 'hand'+L, k*(1-th)*(1-fg)); add(m, 'th1'+L, k*th*(1-e2)); add(m, 'th2'+L, k*th*e2)
            C = np.array([[fb*(1+max(0, (.0))) for fb, _ in FB]]); sp = np.array(FS); cen = np.array([fb for fb, _ in FB])[None]+np.maximum(0, a-.08)[:, None]*sp[None]; near = np.argmin(np.abs(b[:, None]-cen), 1)
            for i, (fn, (_, ln)) in enumerate(zip(FN, FB)): u = (near == i)*fg*k; j = step(ln*.46-.012, ln*.46+.012, a-.08); add(m, fn+'1'+L, u*(1-j)); add(m, fn+'2'+L, u*j)
        else:
            sd = np.where(x < 0, -1, 1); ax = np.abs(x); Q = np.stack([ax, y, z], 1); dT = torso(Q); dA = np.minimum(cone(Q, SHO, ELB, .056, .049), cone(Q, ELB, WRI, .049, .042)); up = np.array(ELB)-np.array(SHO); up = up/np.linalg.norm(up); qs = (Q-np.array(SHO, np.float32))@up.astype(np.float32)
            arm = step(-.03, .035, dT-dA)*step(-.055, .045, qs)*step(.10, .16, ax); fwd = np.array(WRI)-np.array(ELB); fwd = fwd/np.linalg.norm(fwd); mid = up+fwd; mid = mid/np.linalg.norm(mid); fo = step(-.045, .045, (Q-np.array(ELB, np.float32))@mid.astype(np.float32)); fo = np.where(arm > .5, fo, 0)
            cl = step(.05, .16, ax)*step(1.36, 1.46, y)*(1-arm)*.65
            low = (y < 1.03) & (ax < .26); kn = step(KNE[1]+.055, KNE[1]-.055, y); boot = name in ('boots', 'mint') or (y < .45); side = step(-.022, .022, x)
            hipk = step(.985, .865, y); lat = np.where(y > .80, side, (x > 0).astype(np.float32)); ft = step(ANK[1]+.062, ANK[1]-.005, y); yaw = np.radians(11)*sd; fq = (x-sd*ANK[0])*np.sin(yaw)+(z-ANK[2])*np.cos(yaw); toe = step(.105, .150, fq)
            sp = step(1.06, 1.18, y); ch = step(1.18, 1.32, y); fl = step(1.13, 1.04, y)*(name in ('coat', 'satin', 'trim'))*(y > .98)*(1-(arm > .02)) if name in ('coat', 'satin') else np.zeros(n)
            trunk = (1-arm)*(1-cl)*np.where(low, 0, 1); 
            for s, L in ((-1, 'R'), (1, 'L')):
                o = sd == s; g = m & o; add(g, 'arm'+L, arm*(1-fo)); add(g, 'fore'+L, arm*fo); add(g, 'clav'+L, cl); fr = step(-.03, .03, z); add(g, 'flapF'+L, trunk*fl*fr); add(g, 'flapB'+L, trunk*fl*(1-fr))
                w = lat if s > 0 else 1-lat; lg = m & low; add(lg, 'thigh'+L, hipk*w*(1-kn)); add(lg, 'shin'+L, hipk*w*kn*(1-ft)); add(lg, 'foot'+L, hipk*w*kn*ft*(1-toe)); add(lg, 'toe'+L, hipk*w*kn*ft*toe)
            add(m & low, 'hips', 1-hipk); t2 = trunk*(1-fl); add(m, 'hips', t2*(1-sp)); add(m, 'spine', t2*sp*(1-ch)); add(m, 'chest', t2*ch)
    j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w = w/np.maximum(w.sum(1, keepdims=True), 1e-6); zero = W.sum(1) < 1e-4
    if zero.any(): print('  unweighted points in', name, int(zero.sum())); w[zero] = (1, 0, 0, 0); j[zero, 0] = ID['chest']
    q = np.round(w*255).astype(int); q[:, 0] += 255-q.sum(1); return j.astype(np.uint8), q.astype(np.uint8)   # the shares must come to exactly 255, or the point slides
