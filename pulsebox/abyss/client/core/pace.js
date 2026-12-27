// Keeps the picture smooth on whatever it runs on. An even 60, 40 or 30 pictures a second looks smoother than an uneven 50, so the game draws on every
// first, second or third beat of the screen. When pictures come late there are three things to give up, in this order: sharpness, detail, and at last
// every second picture. When all is well for a while it carefully tries to take one of them back.
const RATES = [240, 165, 144, 120, 90, 75, 60, 50, 48, 40, 30].map(f => 1000 / f);
export class Pace {
  // o.size(d): draw with d times the pixels in each direction. o.lighter(): a lighter picture, false when there is none. o.slow(): nothing helped
  constructor(o) { Object.assign(this, o); this.hz = 1000 / 60; this.n = 1; this.ms = 16; this.cpu = 4; this.late = 0; this.dyn = 1; this.top = 1; this.least = 1; this.at = this.hold = this.good = this.bad = 0; this.rest = 4; this.trial = null; this.on = true; }
  // the screen's own rate from a few beats that were measured while nothing was drawn (a slow game looks like a slow screen)
  screen(L) { const s = [...L].sort((a, b) => a - b), m = s[Math.floor(s.length * .3)] || 1000 / 60, k = RATES.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); this.hz = Math.max(4, Math.min(34, Math.abs(k - m) < k * .08 ? k : m)); }
  // the fastest beat that is wanted: the limit from the settings, and about 60 on very fast screens unless one picture takes this device next to no time
  want(cap, one) { this.least = cap ? Math.max(1, Math.round(1000 / cap / this.hz)) : this.hz < 10 && !(one > 0 && one < this.hz * .55) ? Math.max(1, Math.round(16.7 / this.hz)) : 1; this.n = Math.max(this.n, this.least); if (cap || this.n < this.least) this.n = this.least; }
  // is it time for the next picture? ms: since the last one
  due(ms) { return ms >= (this.n - .5) * this.hz; }
  // time runs in whole beats, so that small errors of the clock do not show as jitter
  step(ms) { const n = Math.round(ms / this.hz); return n > 0 && n < 7 && Math.abs(ms / this.hz - n) < .25 ? n * this.hz : ms; }
  set(d) { d = Math.max(.5, Math.min(this.top, d)); if (Math.abs(d - this.dyn) < .004) return; this.dyn = d; this.size(d); }
  fresh() { this.dyn = 1; this.trial = null; this.hold = 4; this.late = 0; this.good = 0; }
  tick(ms) {
    const H = this.hz, want = this.n * H; this.ms += (Math.min(ms, 200) - this.ms) * .06; this.late += ((ms > want + H * .5 ? 1 : 0) - this.late) * .025; if (!this.on) return; this.at += ms; if (this.at < 1000) return; this.at = 0; this.hold = Math.max(0, this.hold - 1);
    const floor = this.n > 1 ? .6 : .7, cpu = this.cpu > want * .72;
    if (this.late > .08) {
      this.good = 0; if (this.trial) { const [k, v] = this.trial; this.trial = null; this.rest = Math.min(600, Math.max(12, this.rest * 2)); if (k === 'n') this.n = v; else this.set(v); this.hold = 3; this.late = .03; return; } if (this.hold) return;
      if (!cpu && this.dyn > floor + .01) { this.set(Math.max(floor, this.dyn * (this.late > .4 ? .82 : .92))); this.hold = 2; }
      else if (this.lighter()) this.hold = 6;
      else if (want + H < 36) { this.n++; this.set(Math.max(this.dyn, .85)); this.hold = 4; this.late = .03; }
      else if (!cpu && this.dyn > .51) { this.set(this.dyn * .9); this.hold = 2; }
      else if (++this.bad === 8) this.slow();
    } else if (this.late < .025) {
      this.bad = 0; this.good++; if (this.trial && this.good > 3) { this.trial = null; this.good = 0; } if (this.trial || this.hold || this.good < this.rest) return;
      if (this.n > this.least && this.cpu < (want - H) * .6) { this.trial = ['n', this.n]; this.n--; this.good = 0; } else if (this.dyn < this.top - .01) { this.trial = ['size', this.dyn]; this.set(this.dyn * 1.06); this.good = 0; }
    }
  }
}
