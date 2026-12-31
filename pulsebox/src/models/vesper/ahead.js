/* Getting the places ready before he goes to them. The first visit to one used to stop the game for a second or two: a street has to be put up, the graphics card has to make a dozen shaders, and then it gets everything at once.
   here all of it is done beforehand, a few milliseconds in every frame, while he is somewhere else: put up (the places are generators, and stop between their steps), then its shaders, a few at a time, then every shape drawn once where nobody can see it, then its shadows.
   if he is at the door before it is done, now() does what is left there and then, so nothing has to wait for this and nothing breaks without it */
import { Vector4, DepthTexture, DepthFormat, UnsignedIntType, LessEqualCompare, LinearFilter } from 'three'; import { dawn } from './dawn.js'; import { LIFE } from './days.js';
/* all the steps of a place, for whoever cannot wait */
export const up = g => { let r = g.next(true); while (!r.done) r = g.next(true); return r.value; };
/* where he is likely to go, from where he is. the first of them is made ready to the last thing. of the others the graphics card only keeps the shaders, or it would have to hold all of them at the same time */
const ALL = ['home', 'school', 'town', 'street', 'chemist', 'mender'], NEXT = { title: () => ['home'], /* in the evening it is mostly the tower, and that is downtown */ room: () => LIFE.t > 1 ? ['home', 'street'] : LIFE.t ? ['home', 'town'] : ['home', 'school'], home: () => LIFE.t > 1 ? ['street', 'town'] : ['town', 'school'], town: () => ['chemist', 'mender'], school: () => ['home'], street: () => ['home'], chemist: () => ['town'], mender: () => ['town'], lobby: () => [] };
const MS = 4, DOTS = 40000;

export class Ahead {
  constructor(keep) { this.keep = keep; this.did = new Map(); this.work = null; this.log = null; /* put up by this, and nobody has been there */ this.mine = new Map(); this.low = keep.Q.low; }
  /* everything is thrown away when he goes into the tower */
  stop() { this.work = null; this.did.clear(); this.mine.clear(); }
  /* he is going there now */
  now(kind) { const K = this.keep, w = this.work; let q; if (w && w.kind === kind && w.steps) { q = w.q; up(w.steps); } else { q = K.unbuilt[kind](); if (q.steps) up(q.steps); } if (w && w.kind === kind) this.work = null; q.steps = null; this.add(kind, q); }
  add(kind, q) { const K = this.keep; dawn(q, kind); q.group.visible = false; K.sets[kind] = q; K.scene.add(q.group); }

  /* once a frame, after the picture is finished. ms: how long that frame took. what has been asked of the card already comes out in the next one, so on a slow machine it does less, not more */
  step(ms) { const K = this.keep; if (!K.sets || !K.unbuilt || window.STILL && !window.AHEAD || window.NOAHEAD) return; const t0 = performance.now(), end = t0 + (ms > 40 ? 1 : MS);
    /* the picture has been made simpler since. what he has not seen yet is put up again, the simple way */ if (K.Q.low && !this.low) { this.work = null; for (const [k, q] of this.mine) if (K.sets[k] === q && k !== K.kind_) { delete K.sets[k]; q.drop(); } this.mine.clear(); this.did.clear(); } this.low = K.Q.low;
    /* it stops for breath now and then, and whoever judges how fast this machine is (pace.js) only looks at those frames */ if (!this.work && !(this.work = this.pick())) return; this.turn = (this.turn || 0) + Math.min(ms, 200) / 1000; if (this.turn > 3.2) this.turn = 0; if (this.turn < 1 || HOOK.doubt) return; /* and the card needs a few frames to get to the end of it */ HOOK.busy = 10;
    /* every other frame, if they are slow */ if (ms > 24 && (this.odd = !this.odd)) return;
    this.mine.delete(K.kind_); /* he got there first */ if (this.work && this.work.kind === K.kind_) { this.did.set(K.kind_, 2); this.work = null; }
    try { do { if (!this.work && !(this.work = this.pick())) return; } while (this.some(end) && performance.now() < end); } catch (e) { /* then it is done at the door, as it used to be */ console.warn('not ahead', e); if (this.work) this.did.set(this.work.kind, 9); this.work = null; } if (this.log) this.log.push([this.last, performance.now() - t0]); }
  /* the card has let go of it, except for its shaders */ cold(kind) { if (this.did.get(kind) === 2) this.did.set(kind, 1); }
  pick() { const K = this.keep, at = K.kind_, near = (NEXT[at] || (() => []))(), L = [...near, ...ALL.filter(k => !near.includes(k))]; for (const kind of L) { if (kind === at || !K.unbuilt[kind]) continue; const d = this.did.get(kind) || 0, full = kind === near[0]; if (d < (full ? 2 : 1)) return { kind, full, go: this.make(kind, full) }; } return null; }
  /* one piece of it. false: that is enough for this frame */
  some() { const w = this.work, r = w.go.next(); if (r.done) { this.did.set(w.kind, w.full ? 2 : 1); this.work = null; return false; } w.n = (w.n || 0) + 1; this.last = w.kind + ' ' + r.value + ' ' + w.n; return r.value === 'step' || r.value === 'ready'; }

  *make(kind, full) { const K = this.keep, w = () => this.work; let q = K.sets[kind];
    if (!q) { q = K.unbuilt[kind](); if (q.steps) { w().q = q; w().steps = q.steps; let r; while (!(r = q.steps.next(false)).done) yield r.value || 'step'; w().steps = null; q.steps = null; } this.add(kind, q); this.mine.set(kind, q); yield 'built'; }
    /* the shaders. one of each kind, and then the card is left alone with them until it says they are done: asking for anything sooner makes everybody wait */
    /* its shadows come last. until then there is one dot of none, because the shaders will not have nothing */ if (q.U && q.U.uSh && !q.U.uSh.value) { if (!this.none) { const d = this.none = new DepthTexture(1, 1); d.format = DepthFormat; d.type = UnsignedIntType; d.compareFunction = LessEqualCompare; d.minFilter = d.magFilter = LinearFilter; d.needsUpdate = true; } q.U.uSh.value = this.none; }
    const R = K.R, G = q.group, M = new Map(), L = []; G.updateMatrixWorld(true); G.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.material) return; L.push(o); for (const m of [].concat(o.material)) if (!M.has(m)) M.set(m, o); }); const made = [];
    for (const [m, o] of M) { const vis = o.visible; o.visible = true; R.compile(o, K.cam, K.scene); o.visible = vis; made.push(m); yield 'shader'; }
    for (const m of made) { const t = performance.now(); while (performance.now() - t < 6000) { const p = R.properties.get(m).currentProgram; if (!p || p.isReady()) break; yield 'wait'; } }
    /* then every shape once, so that it is in the card's memory, and so that the shader has really been used. outside the edge of the picture. it goes with a shader nobody has seen yet one at a time, otherwise as many as make DOTS corners */
    const seen = new Set(); let bag = [], n = 0; for (const o of L) { if (this.keep.sets?.[kind] !== q) return; const m = [].concat(o.material)[0], fresh = !seen.has(m), c = o.geometry.attributes.position ? o.geometry.attributes.position.count * (o.geometry.isInstancedBufferGeometry ? 20 : 1) : 0; if (!fresh && !full) continue; seen.add(m); bag.push(o); n += c; if (fresh || n > DOTS) { this.show(q, bag); bag = []; n = 0; yield 'draw'; } } if (bag.length) { this.show(q, bag); yield 'draw'; }
    if (full && q.shade) { q.shade(); yield 'shade'; } else if (K.kind_ !== kind && K.lately !== kind) { K.shed(kind); yield 'shed'; }
  }
  /* draws just these, with everybody else hidden, into a corner of the picture that is cut off */
  show(q, L) { const K = this.keep, R = K.R, G = q.group, was = [], hide = o => { if (o.visible) { was.push(o); o.visible = false; } }, lit = o => { let y = false; o.traverse(c => { if (c.isLight) y = true; }); return y; }; for (const o of K.scene.children) if (o !== G && !(this.lights ||= new Map()).get(o)) { if (!this.lights.has(o) && lit(o)) { this.lights.set(o, true); continue; } this.lights.set(o, false); hide(o); }
    const own = new Map(); G.traverse(o => { if (o !== G && (o.isMesh || o.isPoints || o.isLine)) { own.set(o, [o.visible, o.frustumCulled]); o.visible = false; } }); const up_ = []; for (const o of L) { o.visible = true; o.frustumCulled = false; for (let p = o.parent; p && p !== G; p = p.parent) if (!p.visible) { up_.push(p); p.visible = true; } } const gv = G.visible, ac = R.autoClear, sa = R.shadowMap.autoUpdate, st = R.getScissorTest(), v = R.getViewport(this.v4 ||= new Vector4()), s = R.getScissor(this.s4 ||= new Vector4()), rt = R.getRenderTarget();
    try { G.visible = true; R.autoClear = false; R.shadowMap.autoUpdate = false; R.setRenderTarget(null); R.setViewport(0, 0, 1, 1); R.setScissor(2, 2, 1, 1); R.setScissorTest(true); R.render(K.scene, K.cam); }
    finally { R.setRenderTarget(rt); R.setViewport(v); R.setScissor(s); R.setScissorTest(st); R.autoClear = ac; R.shadowMap.autoUpdate = sa; G.visible = gv; for (const p of up_) p.visible = false; for (const [o, [a, b]] of own) { o.visible = a; o.frustumCulled = b; } for (const o of was) o.visible = true; } }
}
