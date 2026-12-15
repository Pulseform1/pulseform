// In-game HUD: score bug, clocks, possession, fouls/bonus, player card (stamina, grade), shot meter,
// feedback toasts, commentary ticker, grade pop-ups and contextual control hints.
import { letter } from '../sim/grade.js';
import { keyLabel } from '../input/input.js';
import { attackSide } from '../sim/match.js';
const keyLabelOf = c => keyLabel(c);

const $ = (sel, root = document) => root.querySelector(sel);
export const fmtClock = s => {
  if (!isFinite(s)) return '--';
  if (s < 60) return s.toFixed(1);
  const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}:${String(r).padStart(2, '0')}`;
};
export function periodLabel(m) {
  if (m.period > m.rules.periods) { const k = m.period - m.rules.periods; return k === 1 ? 'OT' : `${k}OT`; }
  return m.rules.periods === 2 ? `${m.period === 1 ? '1st' : '2nd'} Half` : `Q${m.period}`;
}

export class Hud {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
      <div id="ticker"></div>
      <div id="fps" class="hidden"></div>
      <div id="toast"><div class="big"></div><div class="small"></div></div>
      <div id="center" class="hidden"></div>
      <div id="meter" class="hidden"><div class="zone"></div><i></i></div>
      <div id="pops"></div>
      <div id="pcard"><div class="nm"><span class="pn"></span><span class="grade" title="Teammate grade">C+</span></div><div class="stam"><i></i></div><div class="line"></div></div>
      <div id="scorebug">
        <div class="tm left"><span class="stripe"></span><span class="ab"></span><span class="sc">0</span><span class="fouls"></span><span class="bonus"></span><span class="poss"></span></div>
        <div class="mid"><span class="per"></span><span class="clk"></span><span class="shot"></span></div>
        <div class="tm right"><span class="stripe"></span><span class="ab"></span><span class="sc">0</span><span class="fouls"></span><span class="bonus"></span><span class="poss"></span></div>
      </div>
      <div id="hint"></div>
      <div id="cue" class="hidden">R</div>
      <div id="drill" class="hidden"><b class="dt"></b><span class="dtime"></span><span class="dgoal"></span><p class="dmsg"></p></div>`;
    this.el = {
      ticker: $('#ticker', root), fps: $('#fps', root), toast: $('#toast', root), center: $('#center', root), meter: $('#meter', root),
      pops: $('#pops', root), pcard: $('#pcard', root), bug: $('#scorebug', root), hint: $('#hint', root), drill: $('#drill', root), cue: $('#cue', root),
    };
    this.lastHint = ''; this.tickerItems = [];
  }
  show(on) { this.root.classList.toggle('hidden', !on); }
  drill(st) {
    const d = this.el.drill; if (!st) { d.classList.add('hidden'); return; }
    d.classList.remove('hidden');
    d.querySelector('.dt').textContent = st.title; d.querySelector('.dtime').textContent = st.time; d.querySelector('.dgoal').textContent = st.goal; d.querySelector('.dmsg').textContent = st.msg;
  }
  setup(m, settings, bindings, practice) {
    this.m = m; this.settings = settings; this.bindings = bindings; this.practice = practice;
    const [L, R] = this.el.bug.querySelectorAll('.tm');
    [L, R].forEach((el, i) => { const t = m.teams[i].info; el.querySelector('.stripe').style.background = t.primary; el.querySelector('.ab').textContent = t.abbr; });
    this.el.bug.classList.toggle('hidden', !!practice);
    this.el.ticker.innerHTML = ''; this.el.pops.innerHTML = ''; this.tickerItems = [];
    this.el.fps.classList.toggle('hidden', !settings.showFps);
    this.el.hint.classList.toggle('hidden', !settings.hints);
    this.lastHint = '';
  }
  toast(big, small = '', color = '#fff') {
    const t = this.el.toast; t.classList.remove('show'); void t.offsetWidth;
    t.querySelector('.big').textContent = big; t.querySelector('.big').style.color = color; t.querySelector('.small').textContent = small; t.classList.add('show');
  }
  ticker(text, tone = '') {
    if (!this.settings.commentary) return;
    const d = document.createElement('div'); d.textContent = text; if (tone) d.className = tone;
    this.el.ticker.prepend(d); this.tickerItems.push({ d, t: performance.now() });
    while (this.el.ticker.children.length > 3) this.el.ticker.lastChild.remove();
    setTimeout(() => d.remove(), 6500);
  }
  pop(text, up) { const d = document.createElement('div'); d.textContent = text; d.className = up ? 'up' : 'down'; this.el.pops.prepend(d); setTimeout(() => d.remove(), 2200); while (this.el.pops.children.length > 4) this.el.pops.lastChild.remove(); }
  center(html) { const c = this.el.center; if (!html) { c.classList.add('hidden'); return; } c.innerHTML = html; c.classList.remove('hidden'); }
  gradePulse() { const g = this.el.pcard.querySelector('.grade'); g.classList.remove('pulse'); void g.offsetWidth; g.classList.add('pulse'); }
  update(m, renderer, fps) {
    const [L, R] = this.el.bug.querySelectorAll('.tm');
    [L, R].forEach((el, i) => {
      const t = m.teams[i];
      el.querySelector('.sc').textContent = t.score;
      const fo = el.querySelector('.fouls'), bonusAt = Math.min(m.rules.bonusAt, 10);
      if (fo.childElementCount !== bonusAt) fo.innerHTML = '<i></i>'.repeat(bonusAt);
      [...fo.children].forEach((x, k) => x.classList.toggle('on', k < t.fouls));
      el.querySelector('.bonus').textContent = t.fouls >= m.rules.bonusAt ? 'BONUS' : '';
      el.querySelector('.poss').classList.toggle('on', m.possession === i && m.phase !== 'final');
    });
    const mid = this.el.bug.querySelector('.mid');
    mid.querySelector('.per').textContent = periodLabel(m);
    mid.querySelector('.clk').textContent = fmtClock(m.clock);
    const sc = mid.querySelector('.shot');
    const showShot = m.rules.shotClock && !m.shotClockOff && m.possession >= 0;
    sc.textContent = showShot ? Math.ceil(m.shotClock) : '';
    sc.classList.toggle('hidden', !showShot); sc.classList.toggle('low', m.shotClock < 5);
    // player card
    const u = m.players.find(p => p.id === m.userId);
    if (u) {
      this.el.pcard.querySelector('.pn').innerHTML = `${u.info.name} <small>#${u.info.number} · ${u.info.position}</small>`;
      const st = this.el.pcard.querySelector('.stam i'); st.style.width = `${Math.round(u.stamina * 100)}%`; st.classList.toggle('low', u.stamina < 0.3);
      const g = this.el.pcard.querySelector('.grade');
      g.textContent = this.practice ? '' : letter(m.grade.score);
      const s = u.stats;
      this.el.pcard.querySelector('.line').innerHTML = this.practice
        ? `<span>Makes <b>${m.practice.makes}/${m.practice.attempts}</b></span><span>Streak <b>${m.practice.streak}</b></span><span>Best <b>${m.practice.best}</b></span>`
        : `<span><b>${s.pts}</b> PTS</span><span><b>${s.reb}</b> REB</span><span><b>${s.ast}</b> AST</span><span><b>${s.pf}</b> PF</span>`;
    }
    // shot meter over the shooter's head (the human's shots only)
    const a = u?.action;
    const meter = this.el.meter;
    if (u && a && a.type === 'shoot' && a.shot !== 'dunk' && (!a.released || a.t - a.relT < 0.6) && a.aiRelease === undefined) {
      const sp = renderer.project(u.x, u.info.height + 0.6 + u.y, u.z);
      meter.classList.remove('hidden');
      meter.style.left = `${sp.x + 46}px`; meter.style.top = `${sp.y + 40}px`;
      const tt = a.released ? a.relT : a.t;
      const fill = Math.min(1.25, tt / a.peak) / 1.25;
      meter.querySelector('i').style.height = `${fill * 100}%`;
      const zoneC = 1 / 1.25, zoneH = (a.win / a.peak) / 1.25;
      const z = meter.querySelector('.zone'); z.style.bottom = `${(zoneC - zoneH) * 100}%`; z.style.height = `${zoneH * 200}%`;
      meter.classList.toggle('good', a.released && Math.abs(a.relT - a.peak) <= a.win);
      meter.classList.toggle('bad', a.released && Math.abs(a.relT - a.peak) > a.win * 2.6);
    } else meter.classList.add('hidden');
    // steal cue: the ball handler you're on is dribbling on your side, within reach
    const cue = this.el.cue, h = m.ball.holder ? m.players.find(p => p.id === m.ball.holder) : null;
    let showCue = false;
    if (u && h && h.team !== u.team && m.phase === 'live' && u.stealCd <= 0 && (!h.action || h.action.type === 'move')) {
      const d = Math.hypot(h.x - u.x, h.z - u.z);
      const hx = h.x + Math.cos(h.facing) * 0.3 * h.dribbleHand, hz = h.z - Math.sin(h.facing) * 0.3 * h.dribbleHand;
      if (d < 1.35 && Math.hypot(hx - u.x, hz - u.z) < d) {
        showCue = true; const sp = renderer.project(h.x, h.info.height + 0.45, h.z);
        cue.style.left = `${sp.x}px`; cue.style.top = `${sp.y}px`; cue.textContent = keyLabelOf(this.bindings.steal[0]);
      }
    }
    cue.classList.toggle('hidden', !showCue);
    if (this.settings.showFps) this.el.fps.textContent = `${Math.round(fps)} FPS · ${renderer.q.label}${renderer.dynScale < 1 ? ` · ${Math.round(renderer.dynScale * 100)}% res` : ''}`;
    // contextual hints
    if (this.settings.hints) {
      const b = this.bindings, k = a => keyLabel(b[a][0]);
      let mode = 'none';
      if (m.phase === 'freethrow' && m.ph.shooter === m.userId) mode = 'ft';
      else if (u && m.ball.holder === u.id) mode = 'offense';
      else if (m.possession === m.userTeam) mode = 'offball';
      else mode = 'defense';
      if (this.practice && mode !== 'offense') mode = 'practice';
      if (mode !== this.lastHint) {
        this.lastHint = mode;
        const rows = {
          offense: [[`${k('shoot')} hold & release`, 'Shoot'], [k('pass'), 'Pass'], [k('lob'), 'Lob / alley-oop'], [`${k('cross')} / ${k('spin')} / ${k('move')}`, 'Cross / Spin / Move'], [k('sprint'), 'Sprint'], [k('camera'), 'Camera']],
          offball: [[k('pass'), 'Call for the ball'], [k('shoot'), 'Jump / rebound'], [k('sprint'), 'Sprint']],
          defense: [[`${k('stance')} hold`, 'Stance: lock in front'], [k('steal'), 'Steal (when R shows)'], [k('shoot'), 'Contest / block'], [k('switch'), 'Switch player'], [k('sprint'), 'Sprint']],
          ft: [[`${k('shoot')} hold`, 'Release at the top of the meter']],
          practice: [[k('shoot'), 'Jump / rebound'], [k('pass'), 'Call for the ball']],
        }[mode] || [];
        this.el.hint.innerHTML = rows.map(([key, what]) => `<div class="row"><span>${what}</span><b>${key}</b></div>`).join('') + `<div class="row"><span>Hide hints</span><b>${k('help')}</b></div>`;
      }
    }
  }
}
