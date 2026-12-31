// node pace.test.mjs   the picture switch on made-up machines. each is (light?, soft?, seconds in) => milliseconds a frame
import { Pace } from './pace.js'; let bad = 0; const run = (cost, secs, mode, light) => { const p = new Pace(mode, light), log = []; let t = 0, n = 0; while (t < secs) { const ms = cost(p.light, p.soft, t) * (1 + .06 * Math.sin(n++ * 1.7)); t += ms / 1000; const a = p.tick(ms); if (a) log.push([Math.round(t), a]); } return { p, log }; }, ok = (n, v, l) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, '|', l.map(q => q.join('s ')).join(', ') || 'never switches'); };
const vs = ms => Math.max(16.7, Math.ceil(ms / 16.7 - .05) * 16.7); let r;
r = run(() => 16.7, 600); ok('fast machine stays full', !r.log.length, r.log);
r = run((l, s, t) => t > 30 && t < 31.5 ? 60 : 16.7, 600); ok('a second and a half of trouble is ignored', !r.log.length, r.log);
r = run((l, s, t) => t > 30 && t < 45 ? (l ? 30 : 60) : 16.7, 600); ok('fifteen bad seconds: light, then full again for good', !r.p.light && r.log.length <= 3, r.log);
r = run(() => 33.3, 600); ok('battery saver at 30: ends up full', !r.p.light && r.log.length === 2, r.log);
r = run(l => l ? vs(15) : vs(45), 1200); ok('slow machine: light, and stops trying', r.p.light && r.log.filter(q => q[1] === 'full').length <= 3, r.log);
r = run((l, s) => s ? 24 : l ? 40 : 90, 600); ok('very slow machine: light, then soft, and no flicker', r.p.soft && r.log.length === 2, r.log);
r = run((l, s, t) => l ? 16.7 : t % 180 < 90 ? 16.7 : 40, 3600); ok('fine in the halls, slow in fights: at most three goes in an hour', r.log.length <= 8 && r.p.light, r.log);
r = run(() => 16.7, 600, 'auto', true); ok('lightened by mistake while loading: comes back', !r.p.light && r.log.length === 1, r.log);
r = run(() => 80, 300, 'full'); ok('set to full: stays full however slow', !r.log.length, r.log);
r = run(() => 8, 300, 'light', true); ok('set to light: stays light however fast', !r.log.length, r.log);
r = run(() => 6.9, 300); ok('144 a second', !r.log.length, r.log); { /* only looked at for a moment in every three seconds, while places are got ready (ahead.js) */ const p = new Pace(); let t = 0, at = 0; while (t < 60 && !at) { t += .045; if ((t % 3.2 < .55 || p.doubt) && p.tick(45)) at = t; } ok('slow machine is noticed while it is busy, within 6 s', at && at < 6, [[Math.round(at), 'light']]); } process.exit(bad ? 1 : 0);
