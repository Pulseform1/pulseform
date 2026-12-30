/* What they do in the story, when nobody is walking or fighting: one small piece of acting each, built on however that person stands (B), so the same nod looks like Harrow on Harrow.
   ones with a len play once and go back to standing; the others are held until something else is asked for. ways.js gives them to everybody. see them all with acts.cjs */
import { P as P_, vec, keyed, IX, REST, FIST, FLAT } from './motion.js';
const sin = Math.sin, cos = Math.cos, side = (s, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [s + k, v])), OFF = { Lh: 0, Lg: 0, Rg: 0, card: 0 };
const SOFTR = side('R', { fi: .35, fm: .42, fr: .5, ft: .35 }), SOFTL = side('L', { fi: .35, fm: .42, fr: .5, ft: .35 }), FR = side('R', FIST), FL = side('L', FIST), OPENR = side('R', FLAT), OPENL = side('L', FLAT);
/* arms folded, for anybody */ const FOLDED = { Rax: -.225, Ray: -.205, Raz: .205, Rpx: 1, Rpy: -.9, Rpz: .1, Rwf: 6, Rwt: 0, Lax: -.205, Lay: -.165, Laz: .250, Lpx: 1, Lpy: -.9, Lpz: .1, Lwf: 6, Lwt: 0, ...SOFTR, ...SOFTL, Rc: -2, Lc: -2, Rb: 10, Lb: 10 };
/* everybody is a different size, so each of these is moved a little for each of them until no hand or arm goes into anything: metres, turns and degrees to add at each key. worked out by fit.cjs, not by hand */
import { FIT } from './fit.js'; import { firsts } from './first.js';
export function acts(B, id) {
  const fit = (name, keys) => { const f = FIT[id] && FIT[id][name]; if (f) keys.forEach((k, i) => { if (f[i] && k[1] !== B) { const o = k[1] = { ...k[1] }; for (const n in f[i]) o[n] = (o[n] ?? REST[n]) + f[i][n]; } }); return keys; };
  const P = (o, b = B) => P_({ ...OFF, ...o }, b), hold = (keys, f, o = {}) => { return { g: 'Story', loop: 1, live: .7, view: 'full', ...o, keys, add: f }; }, once = (len, keys, o = {}) => ({ g: 'Story', live: .6, view: 'full', len, ...o, keys });
  /* an arm on its way: out and round, not through */ const OUT = { Rax: .13, Ray: -.20, Raz: .27, Rpx: .9, Rpy: -.6, Rpz: -.3, ...SOFTR }, OUTL = { Lax: .13, Lay: -.20, Laz: .27, Lpx: .9, Lpy: -.6, Lpz: -.3, ...SOFTL }, HIGH = { Rax: .17, Ray: .13, Raz: .15, Rpx: 1, Rpy: .2, Rpz: 0, ...SOFTR };
  const up = { ax: .10, ay: .47, az: .02, px: .9, py: 0, pz: .3, wt: 0, ...FIST }, wave = x => P({ np: 1, nr: 5, sp: -1, Rax: x, Ray: .13, Raz: .17, Rpx: .5, Rpy: -1, Rpz: -.2, Rwf: -8, Rwt: 88, Rwd: (x - .16) * 260, ...OPENR });
  const chin = { np: 6, nr: 5, sp: 3, Rax: -.105, Ray: .085, Raz: .205, Rpx: .35, Rpy: -1, Rpz: 0, Rwf: 14, Rwt: 10, ...side('R', { fi: .25, fm: .75, fr: .85, ft: .2 }), Lax: -.185, Lay: -.215, Laz: .205, Lpx: 1, Lpy: -.5, Lpz: 0, Lwf: 10, Lwt: 0, ...SOFTL };
  const crouch = { hy: -.36, hz: -.10, hp: 40, sp: 26, np: -8, Rax: .04, Ray: -.46, Raz: .27, Rpx: .5, Rpy: 0, Rpz: -1, ...SOFTR, Lax: .04, Lay: -.26, Laz: .24, Lpx: .8, Lpy: -.2, Lpz: -.6, Rlz: -.20, Rly: .15, Rlp: 38, Llz: .16, lw: 10, k: .1 }, card_ = { Rax: -.045, Ray: -.115, Raz: .285, Rpx: .4, Rpy: -1, Rpz: 0, Rwf: 6, Rwt: -40, ...side('R', { fi: .35, fm: .5, fr: .7, ft: .5 }) };
  const seat = { hx: 0, hy: -.425, hz: 0, hp: 4, hw: 0, hr: 0, sp: 10, sw: 0, sr: 0, np: 6, nw: 0, nr: 0, lu: 0, ax: .02, ay: -.30, az: .30, px: .8, py: -.4, pz: -.6, wf: 10, wt: 0, fi: .25, fm: .3, fr: .35, ft: .2, Rlx: .10, Llx: .11, Rly: .10, Lly: .10, Rlz: .40, Llz: .34, lw: 8, lp: 0, k: .05 };
  /* the side of a bed is higher than a chair */ const bed = { ...seat, hy: -.360, hz: -.02, sp: 9, ax: .025, ay: -.365, az: .335, wf: 22, Rlz: .385, Llz: .345 };
  const all = {
    /* the two films, in first.js: different for each of them */ ...firsts(id, B, { P, hold }),
    /* arms up, a long stretch, and down again */
    a_yawn: once(3.4, [[0, B], [.55, P({ sp: 2, np: 8, ax: .10, ay: -.02, az: .24, px: .8, py: -.8, pz: 0, ...FIST })], [1.25, P({ hy: .0, sp: -13, sr: 5, np: -24, nr: 6, ...up })], [2.15, P({ hy: .0, sp: -15, sr: -5, np: -26, nr: -5, ...up })], [2.75, P({ sp: 3, np: 6, ax: .22, ay: -.22, az: .10 })], [3.4, B]]),
    a_wave: once(1.9, [[0, B], [.34, wave(.13)], [.62, wave(.21)], [.90, wave(.13)], [1.18, wave(.20)], [1.40, wave(.16)], [1.9, B]]),
    a_shrug: once(1.7, [[0, B], [.32, P({ c: 15, ax: .19, ay: -.25, az: .20, px: .6, py: -.6, pz: -.8, wt: -70, wf: -14, ...FLAT, np: 3, nr: 9, sp: -2 })], [.95, P({ c: 13, ax: .19, ay: -.26, az: .20, px: .6, py: -.6, pz: -.8, wt: -70, wf: -14, ...FLAT, np: 3, nr: 10, sp: -2 })], [1.7, B]]),
    a_nod: once(1.0, [[0, B], [.22, P({ np: 17, sp: 3 })], [.46, P({ np: -3 })], [.66, P({ np: 10, sp: 1 })], [1.0, B]]),
    a_no: once(1.2, [[0, B], [.2, P({ nw: 20, np: 5 })], [.46, P({ nw: -18, np: 5 })], [.72, P({ nw: 12, np: 4 })], [1.2, B]]),
    a_think: hold([[0, B], [.28, P({ ...OUT, ...OUTL })], [.62, P(chin)]], (a, t) => { a('nr', sin(t * .8) * 2); a('nw', sin(t * .47) * 5); a('Rwf', sin(t * 2.1) * 3); }),
    a_look: hold([[0, B], [.7, P({ hz: -.02, sp: -7, np: -27, nr: 2, c: -3 })]], (a, t) => { a('nw', sin(t * .5) * 5); a('np', sin(t * .37) * 2); }),
    a_around: hold([[0, B], [.3, P({ np: 2, sw: 0 })]], (a, t) => { const k = Math.sign(sin(t * 1.1)) * Math.pow(Math.abs(sin(t * 1.1)), .45); a('nw', k * 34); a('sw', k * 10); }),
    /* down on one knee for something small, and up again with it in his hand */
    a_pick: hold([[0, B], [.22, P({ hy: -.12, hz: -.06, hp: 16, sp: 12, ...OUT, ...OUTL, Rax: .16, Lax: .16, Raz: .33, Laz: .33 })], [.48, P(crouch)], [.80, P(crouch)], [1.10, P({ hy: -.12, hp: 16, sp: 14, np: 8, ...OUT, ...OUTL, Lax: .17, Raz: .34, Laz: .30 })], [1.55, P({ np: 20, nr: -3, ...card_ })]], null),
    a_show: hold([[0, B], [.4, P({ np: 21, nr: -4, sp: 5, ...card_ })]], (a, t) => { a('np', sin(t * .9) * 1.5); }),
    a_offer: hold([[0, B], [.35, P({ sp: 4, sw: 12, np: 0, Rax: -.02, Ray: -.10, Raz: .43, Rpx: .4, Rpy: -1, Rpz: 0, Rwf: -6, Rwt: -60, ...side('R', { fi: .25, fm: .4, fr: .6, ft: .45 }) })]], (a, t) => { a('Ray', sin(t * 1.4) * .006); }),
    /* out, and straight back to his chest */
    a_take: hold([[0, B], [.16, P({ sp: 8, sw: 16, Rax: .0, Ray: -.08, Raz: .45, Rpx: .4, Rpy: -1, ...OPENR })], [.26, P({ sp: 8, sw: 14, Rax: .0, Ray: -.08, Raz: .44, Rpx: .4, Rpy: -1, ...FR })], [.66, P({ sp: 3, sw: -8, np: 8, nw: 12, Rax: -.10, Ray: -.125, Raz: .225, Rpx: .7, Rpy: -1, ...FR })]], null),
    a_fist: hold([[0, B], [.5, P({ np: 23, nw: -10, sp: 5, Rax: -.02, Ray: -.095, Raz: .27, Rpx: .35, Rpy: -1, Rpz: 0, Rwt: -50, ...side('R', { fi: .3, fm: .3, fr: .35, ft: .3 }) })], [1.15, P({ np: 21, nw: -10, sp: 5, c: 3, Rax: -.02, Ray: -.085, Raz: .26, Rpx: .35, Rpy: -1, Rpz: 0, Rwt: -50, ...FR })]], (a, t) => { if (t > 1.1) a('Raz', sin(t * 34) * .0012); }),
    /* his back against a wall, arms folded, one foot up behind him */
    a_lean: hold([[0, B], [.28, P({ ...OUT, ...OUTL, Rax: .02, Raz: .32, Lax: .0, Laz: .38 })], [.66, P({ hx: 0, hy: -.030, hz: -.10, hp: -9, hw: 0, hr: 0, sp: 6, sw: 0, sr: 0, np: 9, nw: 0, ...FOLDED, Rlx: .08, Rlz: .16, Rlw: 10, Llx: .08, Llz: -.10, Lly: .27, Llp: 34, Llw: 6 })]], (a, t) => { a('nw', sin(t * .4) * 5); }),
    a_folded: hold([[0, B], [.26, P({ ...OUT, ...OUTL, Rax: .02, Raz: .32, Lax: .0, Laz: .38 })], [.62, P(FOLDED)]], (a, t) => { a('hx', sin(t * .5) * .008); }),
    /* one step back with his hands up */
    a_back: hold([[0, B], [.10, P({ hy: -.05, sp: -10, np: -10, c: 10, ax: .16, ay: -.10, az: .26, px: .5, py: -.8, pz: -.2, wt: 60, ...FLAT })], [.36, P({ rz: -.34, hy: -.09, hz: -.05, hp: -3, sp: -8, np: -8, c: 7, Rax: .10, Ray: -.03, Raz: .30, Lax: .14, Lay: -.10, Laz: .27, px: .5, py: -.9, pz: -.2, wf: -20, wt: 70, ...FLAT, Rlz: -.26, Rly: .115, Rlp: 14, Llz: .15 })], [1.0, P({ rz: -.36, hy: -.07, hz: -.04, sp: -5, np: -10, c: 4, Rax: .10, Ray: -.09, Raz: .27, Lax: .14, Lay: -.20, Laz: .22, px: .5, py: -.9, pz: -.2, wf: -12, wt: 60, ...FLAT, Rlz: -.24, Rly: .11, Rlp: 10, Llz: .14 })]], (a, t) => { a('sp', sin(t * 3.4) * 1.4); }),
    a_point: hold([[0, B], [.34, P({ sw: 16, sp: -2, np: -4, nw: -6, Rax: .15, Ray: .05, Raz: .47, Rpx: .5, Rpy: -1, Rpz: 0, Rwf: 0, Rwt: 10, ...side('R', { fi: 0, fm: .92, fr: .96, ft: .7 }) })]], (a, t) => { a('Ray', sin(t * 1.3) * .006); }),
    a_neck: once(2.5, [[0, B], [.24, P(HIGH)], [.50, P({ np: 10, nr: 9, nw: -6, sp: 2, Rax: .035, Ray: .27, Raz: -.035, Rpx: 1, Rpy: .5, Rpz: .1, Rwf: 20, ...SOFTR })], [.85, P({ np: 12, nr: 10, nw: -8, sp: 2, Rax: .025, Ray: .245, Raz: -.045, Rpx: 1, Rpy: .5, Rpz: .1, Rwf: 34, ...SOFTR })], [1.2, P({ np: 10, nr: 9, nw: -6, sp: 2, Rax: .035, Ray: .27, Raz: -.035, Rpx: 1, Rpy: .5, Rpz: .1, Rwf: 18, ...SOFTR })], [1.55, P({ np: 11, nr: 9, nw: -8, sp: 2, Rax: .025, Ray: .245, Raz: -.045, Rpx: 1, Rpy: .5, Rpz: .1, Rwf: 34, ...SOFTR })], [1.86, P(HIGH)], [2.12, P(OUT)], [2.5, B]]),
    /* winding tape round his left hand */
    a_tape: hold([[0, B], [.5, P({ np: 24, sp: 6, Lax: -.10, Lay: -.135, Laz: .265, Lpx: .5, Lpy: -1, Lpz: 0, Lwf: 0, Lwt: 0, ...FL, Rax: -.05, Ray: -.10, Raz: .30, Rpx: .7, Rpy: -.9, Rpz: 0, ...side('R', { fi: .6, fm: .75, fr: .85, ft: .7 }) })]], (a, t) => { const q = t * 5.2; a('Raz', cos(q) * .055); a('Ray', sin(q) * .060); a('Lwt', sin(q) * 7); a('np', sin(t * .7) * 1.5); }),
    /* a hand on the strap of his bag, not sure where to look. how somebody stands on their first day */
    a_new: hold([[0, B], [.26, P(OUT)], [.58, P({ hw: 4, sp: 3, np: 7, nw: -6, nr: 4, Rc: 4, Rax: -.045, Ray: -.045, Raz: .172, Rpx: .7, Rpy: -1, Rpz: 0, Rwf: 26, Rwt: 0, ...side('R', { fi: .8, fm: .85, fr: .9, ft: .6 }) })]], (a, t) => { a('hx', sin(t * .9) * .010); a('nw', sin(t * .55) * 9); a('np', sin(t * .73) * 3); }),
    a_whisper: hold([[0, B], [.35, P({ hp: 7, sp: 12, sr: -5, np: -5, nr: -6, Rax: .0, Ray: .135, Raz: .215, Rpx: .6, Rpy: -1, Rpz: 0, Rwf: 0, Rwt: 60, ...OPENR })]], null),
    a_laugh: once(1.8, [[0, B], [.22, P({ sp: -8, np: -14, c: 6 })], [.42, P({ sp: 2, np: -4, c: 2 })], [.60, P({ sp: -6, np: -12, c: 6 })], [.80, P({ sp: 4, np: -2, c: 2 })], [1.0, P({ sp: -3, np: -8, c: 5 })], [1.8, B]]),
    /* hands on knees, getting his breath back */
    a_puff: hold([[0, B], [.24, P({ hy: -.05, hp: 14, sp: 10, ...OUT, ...OUTL, Raz: .33, Laz: .33 })], [.55, P({ hy: -.13, hz: -.12, hp: 36, sp: 20, np: -22, c: 6, ax: .06, ay: -.36, az: .20, px: .9, py: .1, pz: -.6, ...FLAT, wf: 20, lx: .12, Rlz: .02, Llz: .08, lw: 16 })]], (a, t) => { const b = sin(t * 3.6); a('sp', b * 3); a('c', 0); a('np', -b * 1.6); a('Rc', b * 3); a('Lc', b * 3); }),
    /* somebody whose light has gone */
    a_empty: hold([[0, B], [.8, P({ hx: 0, sp: 13, sr: 0, np: 20, nw: 0, nr: 6, c: -13, ax: .075, ay: -.515, az: .10, px: .4, py: 0, pz: -1, fi: .3, fm: .35, fr: .4, ft: .3 })]], null, { live: .1 }),
    /* on the edge of a bed, hands on his knees. and the same, stretching */
    a_sit: hold([[0, P(bed)]], (a, t) => { a('np', sin(t * .6) * 2.5); a('nw', sin(t * .4) * 6); }),
    /* at a desk, arms on it, talking to somebody */
    a_desk: hold([[0, P({ ...seat, hy: -.425, hp: 6, sp: 12, np: -2, Rax: .02, Ray: -.175, Raz: .33, Rpx: 1, Rpy: -.1, Rwt: -20, Lax: -.05, Lay: -.180, Laz: .32, Lpx: 1, Lpy: -.1, Lwt: -20 })]], (a, t) => { a('np', sin(t * .7) * 2); a('sr', sin(t * .5) * 1.5); }),
    /* sideways on the chair, turned to talk to whoever is behind: hands in the lap */
    a_side: hold([[0, P({ ...seat, hp: 3, sp: 5, np: 0, Rax: -.06, Ray: -.27, Raz: .25, Lax: -.03, Lay: -.26, Laz: .27, wf: 6, lw: 6 })]], (a, t) => { a('np', sin(t * .7) * 2); a('sr', sin(t * .5) * 1.5); }),
    a_woke: hold([[0, P({ ...bed, sp: 24, np: 26, c: -6 })], [1.0, P({ ...bed, sp: 22, np: 24, c: -6 })], [1.4, P({ ...bed, sp: 8, np: 0, ax: .17, ay: -.12, az: .26, px: .9, py: -.4, pz: -.3 })], [1.9, P({ ...bed, sp: -4, np: -20, ...up })], [2.8, P({ ...bed, sp: -6, sr: 6, np: -22, nr: -5, ...up })], [3.3, P({ ...bed, sp: 4, np: 0, ax: .18, ay: -.10, az: .28, px: .9, py: -.4, pz: -.3 })], [3.8, P(bed)]], null)
  };
  for (const [k, m] of Object.entries(all)) { const g = keyed(m.keys = fit(k, m.keys)), f = m.add; m.f = f ? (t, q) => { g(t, q); f((n, v) => { q[IX[n]] += v; }, t); return q; } : g; m.keys = m.keys.map(([t, o]) => [t, vec(o)]); }
  return all;
}
