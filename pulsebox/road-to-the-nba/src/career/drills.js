// Court drills for the gym. Each one watches the practice match's events and your player's position,
// keeps its own clock and score, and reports a 0..1 score when it ends.
import { COURT, RULESETS } from '../data/rulesets.js';
import { attackSide, byId } from '../sim/match.js';
import { DRILLS } from './career.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function makeDrill(kind, m, stage) {
  const s = attackSide(m, m.userTeam), rimX = s * COURT.rimX;
  const local = (u, w) => ({ x: rimX - s * u, z: w });
  const me = () => byId(m, m.userId);
  const rules = RULESETS[stage === 'pro' ? 'pro' : stage === 'college' ? 'college' : 'highschool'];
  const d = { kind, title: DRILLS[kind].label, t: 0, limit: 60, score: 0, attempts: 0, makes: 0, markers: [], done: false, msg: '', msgT: 0 };
  const say = text => { d.msg = text; d.msgT = 2.2; };

  if (kind === 'shooting') {
    const R = rules.threeArc + 0.35;
    const spots = [-78, -42, 0, 42, 78].map(a => { const r = a * Math.PI / 180; const p = local(Math.cos(r) * R, Math.sin(r) * R); p.z = Math.max(-COURT.halfW + 0.5, Math.min(COURT.halfW - 0.5, p.z)); return p; });
    let i = 0, pending = false;
    d.limit = 60;
    d.markers = () => spots.map((p, k) => ({ ...p, type: 'spot', active: k === i }));
    d.goal = 'Makes';
    d.onEvent = e => {
      if (e.type === 'shotRelease' && e.id === m.userId) {
        if (dist(me(), spots[i]) < 1.4) { d.attempts++; pending = true; i = (i + 1) % spots.length; }
        else say('Shoot from the glowing spot');
      }
      if (e.type === 'score' && e.id === m.userId && pending) { d.makes++; pending = false; }
      if (e.type === 'miss' && e.id === m.userId) pending = false;
    };
    d.result = () => Math.min(1, d.makes / 9);
  }
  if (kind === 'freethrows') {
    const spot = { x: s * (COURT.boardX - COURT.ftFromBoard) - s * 0.25, z: 0 };
    let pending = false;
    d.limit = 150; d.goal = 'Made';
    d.markers = () => [{ ...spot, type: 'spot', active: true }];
    d.onEvent = e => {
      if (e.type === 'shotRelease' && e.id === m.userId) {
        if (dist(me(), spot) < 0.9) { d.attempts++; pending = true; } else say('Shoot from the free-throw line');
      }
      if (e.type === 'score' && e.id === m.userId && pending) { d.makes++; pending = false; }
      if (e.type === 'miss' && e.id === m.userId) pending = false;
      if (d.attempts >= 10 && !pending) d.finishSoon = 1.6;
    };
    d.result = () => Math.pow(d.makes / 10, 1.3);
  }
  if (kind === 'finishing') {
    d.limit = 45; d.goal = 'Finishes';
    const lane = local(5.5, 0);
    d.markers = () => [{ ...lane, type: 'spot', active: true }];
    d.onEvent = e => {
      if (e.type === 'shotRelease' && e.id === m.userId) { if (['layup', 'dunk', 'floater', 'hook'].includes(e.shotType)) d.attempts++; else say('Attack the rim: drive in and shoot close'); }
      if (e.type === 'score' && e.id === m.userId && ['layup', 'dunk', 'floater', 'hook', 'tip'].includes(e.shotType)) { d.makes++; if (e.shotType === 'dunk') say('Slam!'); }
    };
    d.result = () => Math.min(1, d.makes / 9);
  }
  if (kind === 'cones') {
    const cones = [0, 1, 2, 3, 4, 5].map(k => local(12.5 - k * 2.0, (k % 2 ? 1 : -1) * 2.6));
    let i = 0, bonus = 0, usedMove = new Set();
    d.limit = 40; d.goal = 'Cones';
    d.markers = () => cones.map((p, k) => ({ ...p, type: 'cone', active: k === i, done: k < i }));
    d.onEvent = e => {
      if (e.type === 'dribbleMove' && e.id === m.userId && i < cones.length && dist(me(), cones[i]) < 2.6 && !usedMove.has(i)) { usedMove.add(i); bonus += 0.6; say(`${e.label}! -0.6s`); }
    };
    d.tick = () => {
      const p = me(); if (!p || i >= cones.length) return;
      if (m.ball.holder !== p.id) { if (d.t > 1) say('Keep the ball: dribble through the cones'); return; }
      if (dist(p, cones[i]) < 1.0) { i++; d.makes = i; if (i >= cones.length) { d.time = Math.max(0, d.t - bonus); d.finishSoon = 0.4; say(`Done in ${d.time.toFixed(1)}s`); } }
    };
    d.result = () => i < cones.length ? (i / cones.length) * 0.3 : Math.max(0.1, Math.min(1, (24 - d.time) / 12));
    d.start = cones[0];
  }
  d.update = (dt, events) => {
    d.t += dt; d.msgT -= dt;
    for (const e of events) d.onEvent?.(e);
    d.tick?.();
    if (d.finishSoon !== undefined) { d.finishSoon -= dt; if (d.finishSoon <= 0) d.done = true; }
    if (d.t >= d.limit) d.done = true;
  };
  d.status = () => {
    const left = Math.max(0, d.limit - d.t);
    const goal = kind === 'cones' ? `${d.makes}/6 cones` : kind === 'freethrows' ? `${d.makes}/${d.attempts} of 10` : `${d.makes} ${d.goal.toLowerCase()} (${d.attempts} tries)`;
    return { title: d.title, time: kind === 'freethrows' ? '' : `${left.toFixed(left < 10 ? 1 : 0)}s`, goal, msg: d.msgT > 0 ? d.msg : DRILLS[kind].blurb };
  };
  return d;
}

// Timing mini-games for the weight room and defensive slides (DOM overlays).
// Calls done(score 0..1). Keys come straight from the keyboard; Escape quits with what you've done.
export function runMiniGame(kind, root, done) {
  root.classList.remove('hidden');
  let reps = 0, hits = 0, raf = 0, last = performance.now(), t = 0, finished = false;
  const total = kind === 'weights' ? 10 : 12;
  root.innerHTML = kind === 'weights'
    ? `<div class="mg"><h2>Weight room</h2><p>Press <kbd>Space</kbd> when the needle is in the green zone. ${total} reps.</p><div class="mg-bar"><div class="mg-zone"></div><div class="mg-needle"></div></div><div class="mg-stat"></div><p class="mg-msg"></p></div>`
    : `<div class="mg"><h2>Defensive slides</h2><p>Slide the way the coach points: <kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>, before the bar runs out. ${total} reps.</p><div class="mg-arrow"></div><div class="mg-timer"><i></i></div><div class="mg-stat"></div><p class="mg-msg"></p></div>`;
  const $ = s => root.querySelector(s);
  const stat = () => { $('.mg-stat').textContent = `${hits} / ${reps} good reps`; };
  const msg = (text, good) => { const e = $('.mg-msg'); e.textContent = text; e.style.color = good ? '#36f28a' : '#ff4d5e'; };
  let zone = { c: 0.5, w: 0.22 }, speed = 0.9, needle = 0, dir = 1, prompt = null, promptT = 0, window_ = 1.3;
  const newZone = () => { zone = { c: 0.2 + Math.random() * 0.6, w: Math.max(0.08, 0.22 - reps * 0.013) }; speed = 0.9 + reps * 0.09; const z = $('.mg-zone'); z.style.left = `${(zone.c - zone.w / 2) * 100}%`; z.style.width = `${zone.w * 100}%`; };
  const DIRS = { left: '←', right: '→', up: '↑', down: '↓' };
  const newPrompt = () => { const k = Object.keys(DIRS); prompt = k[Math.floor(Math.random() * 4)]; promptT = 0; window_ = Math.max(0.55, 1.3 - reps * 0.06); $('.mg-arrow').textContent = DIRS[prompt]; };
  const end = () => { if (finished) return; finished = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', key, true); setTimeout(() => { root.classList.add('hidden'); root.innerHTML = ''; done(reps ? hits / total : 0); }, 700); };
  const key = e => {
    if (finished) return;
    if (e.code === 'Escape') { e.preventDefault(); end(); return; }
    if (kind === 'weights' && e.code === 'Space') {
      e.preventDefault(); if (e.repeat) return;
      reps++; const ok = Math.abs(needle - zone.c) <= zone.w / 2;
      if (ok) { hits++; msg('Clean rep!', true); } else msg('Missed the zone', false);
      stat(); if (reps >= total) end(); else newZone();
    } else if (kind === 'defense') {
      const map = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
      const d = map[e.code]; if (!d || !prompt) return; e.preventDefault(); if (e.repeat) return;
      reps++; if (d === prompt) { hits++; msg('Good slide!', true); } else msg('Wrong way', false);
      stat(); prompt = null; if (reps >= total) end(); else setTimeout(() => !finished && newPrompt(), 350);
    }
  };
  window.addEventListener('keydown', key, true);
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (kind === 'weights') { needle += dir * speed * dt; if (needle > 1) { needle = 1; dir = -1; } if (needle < 0) { needle = 0; dir = 1; } $('.mg-needle').style.left = `${needle * 100}%`; }
    else if (prompt) {
      promptT += dt; $('.mg-timer i').style.width = `${Math.max(0, 1 - promptT / window_) * 100}%`;
      if (promptT > window_) { reps++; msg('Too slow', false); stat(); prompt = null; if (reps >= total) end(); else setTimeout(() => !finished && newPrompt(), 350); }
    }
    raf = requestAnimationFrame(frame);
  };
  stat();
  if (kind === 'weights') newZone(); else setTimeout(newPrompt, 600);
  raf = requestAnimationFrame(frame);
  return { stop: end };
}
