/* Decides between the full picture and the light one, from nothing but how long each frame took. tick(ms) says 'light', 'soft' (light and less sharp), 'full', or nothing at all.
   a hiccup is not a slow machine: it takes three seconds of it, or under two when it is very bad. and a lighter picture is only worth having if it helps. if it does not (a battery saver that holds everything at 30, say), the full one comes back and 30 is taken to be what this machine calls normal.
   when the light picture has run smoothly for a while the full one gets another go. if that fails, the wait before the next go is longer, and after the third it stops asking. pace.test.mjs tries it on made-up machines */
const SLOW = 27, SMOOTH = 21; export class Pace {
  constructor(mode = 'auto', light = false) { this.avg = 16.7; this.bad = 0; this.good = 0; this.age = 0; this.line = SLOW; this.fails = 0; this.before = 0; this.proof = false; this.soft = false; this.light = light; this.set(mode); }
  /* the setting. 'auto' starts from wherever the picture is now */
  set(mode) { this.mode = mode; this.bad = this.good = this.age = this.fails = 0; this.line = SLOW; this.proof = false; this.before = 0; if (mode !== 'auto') { const l = mode === 'light'; if (l !== this.light) return this.go(l ? 'light' : 'full'); } }
  go(to) { this.light = to !== 'full'; this.soft = to === 'soft'; this.bad = this.good = this.age = 0; this.rest = 1; return to; }
  /* it looks as if this might be too much, and there is still something that can be done about it */ get doubt() { return this.mode === 'auto' && !this.soft && (this.bad > .3 || this.rest > 0); }
  tick(ms) { if (ms <= 0 || ms > 200) return; /* a tab that was away, or a load. not play */ const s = ms / 1000; if (this.rest > 0) { this.rest -= s; this.avg = ms; return; } this.avg += (ms - this.avg) * Math.min(1, s * 2.5); this.age += s; if (this.mode !== 'auto') return; const slow = this.avg > this.line; this.bad = slow ? this.bad + s * (this.avg > 45 ? 1.7 : 1) /* this bad, and nobody should have to wait for it */ : Math.max(0, this.bad - s * 2); this.good = this.avg < SMOOTH ? this.good + s : 0;
    if (!this.light) { if (this.bad > 3) { this.before = this.avg; this.proof = true; this.fails = this.age > 300 ? 1 : this.fails + 1; return this.go('light'); } return; }
    // did it help? if not, and it was playable, there was no need
    if (this.proof && this.age > 3) { this.proof = false; if (this.avg > this.before * .88 && this.before < 45) { this.line = this.before * 1.3; return this.go('full'); } }
    if (!this.soft && !this.proof && this.bad > 3) return this.go('soft');
    if (this.fails < 3 && this.good > 20 * 3 ** this.fails) return this.go('full'); }
}
