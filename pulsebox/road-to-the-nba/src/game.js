// Game orchestrator: menus <-> matches, the fixed-step loop, human input -> intent, events -> audio/HUD/crowd.
import { createMatch, stepMatch, DT, byId, attackSide, boxScore, hoopFor } from './sim/match.js';
import { TEAMS, teamById, makeRoster, pickLineup } from './data/teams.js';
import { RULESETS } from './data/rulesets.js';
import { courtById } from './data/courts.js';
import { GameRenderer } from './render/renderer.js';
import { GameAudio } from './audio/audio.js';
import { Input } from './input/input.js';
import { Hud, periodLabel } from './ui/hud.js';
import { Menus } from './ui/menus.js';
import { loadSave, writeSave } from './save/save.js';
import { commentaryFor, ordinal } from './sim/commentary.js';
import { letter } from './sim/grade.js';
import { newCareer, finishWorkout, finishGame, forfeitGame, playerInfo, STAGES, nextGame, migrateCareer, resolvePending, finishDraftNight, DRILLS } from './career/career.js';
import { makeDrill, runMiniGame } from './career/drills.js';

export class Game {
  constructor(dom) {
    this.dom = dom;
    this.save = loadSave();
    this.save.career = migrateCareer(this.save.career);
    this.input = new Input(this.save.bindings);
    this.audio = new GameAudio(this.save.settings.volume);
    this.renderer = new GameRenderer(dom.canvas, this.save.settings);
    this.renderer.rig.setMode(this.save.settings.camera); this.renderer.rig.smooth = this.save.settings.cameraSmooth;
    this.hud = new Hud(dom.hud);
    this.menus = new Menus(dom.menu, this);
    this.state = 'menu'; this.match = null; this.acc = 0; this.last = performance.now();
    this.hype = [0.2, 0.2]; this.wave = 0;
    window.addEventListener('resize', () => this.renderer.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'playing') this.pause(); });
    window.addEventListener('beforeunload', e => { if (this.state === 'playing' || this.state === 'paused') { e.preventDefault(); e.returnValue = ''; } });
    const unlock = () => { this.audio.unlock(); if (this.state === 'menu') this.audio.music(true); };
    window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
    this.hud.show(false);
    this.menus.main();
    this.idleVenue();
    requestAnimationFrame(t => this.frame(t));
  }
  persist() { writeSave(this.save); }
  // a quiet court behind the menu while nothing is being played
  idleVenue() {
    const c = courtById('harbor-arena');
    this.renderer.loadVenue(c, RULESETS.pro, teamById('harbor'), teamById('ironvale'));
    this.renderer.setMarkers(null);
    this.renderer.rig.cinematic('follow');
    this.newAttract();
  }
  // attract mode: a real AI-vs-AI game plays in the arena behind the menu
  newAttract() {
    const t0 = teamById('harbor'), t1 = teamById('ironvale'), r0 = makeRoster(t0, 8), r1 = makeRoster(t1, 8);
    const m = createMatch({ mode: 'quick', rules: RULESETS.pro, periodMinutes: 6, difficulty: 'allstar', userTeam: 0, seed: (Math.random() * 1e9) | 0,
      teams: [{ team: t0, lineup: r0.slice(0, 5), bench: r0.slice(5) }, { team: t1, lineup: r1.slice(0, 5), bench: r1.slice(5) }] });
    m.userId = null; m.autoSwitch = false; m.spectate = true;
    this.menuMatch = m; this.menuAcc = 0;
  }
  applyGraphics() {
    const s = this.save.settings;
    this.renderer.setQuality(s.quality, s.dynamicResolution);
    // rebuild the current venue so the crowd/shadows match the new preset
    if (this.match && this.matchCfg) this.renderer.loadVenue(this.matchCfg.court, this.match.rules, this.match.teams[0].info, this.match.teams[1].info, { practice: this.matchCfg.opts.mode === 'practice' });
    else this.idleVenue();
  }
  toggleFullscreen() {
    const el = this.dom.app;
    if (!document.fullscreenElement) {
      (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.then?.(() => { try { navigator.keyboard?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyQ', 'KeyR', 'Tab', 'Space']); } catch (e) {} }).catch(() => {});
    } else (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
  }

  // ---------- starting games ----------
  startQuick(q) {
    const t0 = teamById(q.team), t1 = teamById(q.opp);
    const r0 = makeRoster(t0, 8), r1 = makeRoster(t1, 8);
    const l0 = pickLineup(r0, q.size), l1 = pickLineup(r1, q.size);
    const bench = (r, l) => r.filter(p => !l.includes(p));
    this.matchCfg = {
      kind: 'quick', q, court: courtById(q.court),
      opts: { mode: 'quick', rules: RULESETS[q.rules], periodMinutes: q.minutes, difficulty: q.difficulty, userTeam: 0, autoSwitch: this.save.settings.autoSwitch,
        teams: [{ team: t0, lineup: l0, bench: bench(r0, l0) }, { team: t1, lineup: l1, bench: bench(r1, l1) }] },
    };
    this.begin(true);
  }
  startPractice(st) {
    const t = teamById(st.team), ro = makeRoster(t, 5);
    const me = ro[st.player], reb = ro[(st.player + 4) % 5];
    const ghost = TEAMS.find(x => x.id !== t.id);
    this.matchCfg = {
      kind: 'practice', st, court: courtById(st.court),
      opts: { mode: 'practice', rules: { ...RULESETS.pro, shotClock: 0 }, periodMinutes: 999, difficulty: 'pro', userTeam: 0, autoSwitch: false, userPlayerId: me.id,
        teams: [{ team: t, lineup: [me, reb] }, { team: ghost, lineup: [] }] },
    };
    this.begin(false);
  }
  begin(intro) {
    const cfg = this.matchCfg;
    this.audio.unlock(); this.audio.music(false);
    this.match = createMatch({ ...cfg.opts, seed: (Math.random() * 1e9) | 0 });
    this.match.attackSideFn = t => attackSide(this.match, t);
    this.renderer.loadVenue(cfg.court, this.match.rules, this.match.teams[0].info, this.match.teams[1].info, { practice: cfg.opts.mode === 'practice' });
    this.renderer.rig.cinematic(intro);
    this.renderer.rig.setMode(this.save.settings.camera);
    this.menus.close();
    this.hud.setup(this.match, this.save.settings, this.save.bindings, cfg.opts.mode === 'practice');
    this.hud.show(true);
    this.hype = [0.25, 0.2]; this.finalShown = false; this.statsSaved = false; this.rec = []; this.pendingReplay = null; this.replay = null;
    document.getElementById('replay')?.remove(); document.getElementById('replayBars')?.remove();
    this.input.playing = true; this.input.clearPressed();
    this.dom.app.focus();
    if (intro) {
      this.state = 'intro'; this.introT = 0;
      const m = this.match, lineup = t => m.players.filter(p => p.team === t).map(p => `<div>#${p.info.number} ${p.info.name} <span style="color:#ffffff90">${p.info.position} · ${p.info.ovr}</span></div>`).join('');
      this.hud.center(`<div class="h">${m.teams[0].info.abbr} <span style="color:#ffffff80">vs</span> ${m.teams[1].info.abbr}</div>
        <div class="s">${cfg.court.name} · ${m.rules.name} rules · ${m.diff.label}</div>
        <div class="lineups"><div><h4 style="color:${m.teams[0].info.primary}">${m.teams[0].info.city} ${m.teams[0].info.name}</h4>${lineup(0)}</div><div><h4 style="color:${m.teams[1].info.primary}">${m.teams[1].info.city} ${m.teams[1].info.name}</h4>${lineup(1)}</div></div>
        <div class="skip">Starting lineups · press Space to skip</div>`);
      this.audio.setCrowd(0.5); this.audio.play('cheer', { level: 0.6 });
    } else {
      this.state = 'playing';
      this.audio.setCrowd(0.05);
      if (cfg.kind === 'practice') this.hud.ticker('Practice gym: shoot, dribble and finish. Your rebounder passes it back.');
    }
  }
  restart() { if (this.matchCfg.kind === 'career' || this.matchCfg.kind === 'drill') return; this.begin(this.matchCfg.kind !== 'practice'); }

  // ---------- My Journey ----------
  newCareer(p) { this.save.career = newCareer(p); this.persist(); this.goHub(); }
  goHub(flash) {
    this.cleanupMatch();
    this.state = 'menu'; this.idleVenue(); this.audio.music(true);
    this.menus.hub(flash);
  }
  cleanupMatch() {
    this.drill = null; this.renderer.setMarkers(null); this.hud.drill(null);
    this.input.playing = false; this.match = null; this.matchCfg = null;
    this.hud.show(false); this.hud.center(null); this.audio.setCrowd(0, false);
  }
  careerOpts(c) {
    const g = nextGame(c), st = STAGES[c.stage], my = teamById(c.team), opp = teamById(g.opp);
    const r0 = makeRoster(my, 8), r1 = makeRoster(opp, 8), me = playerInfo(c);
    const starters = r0.slice(0, 5); let idx = starters.findIndex(p => p.position === me.position); if (idx < 0) idx = 0;
    const bench = r0.slice(5).concat([starters[idx]]); starters[idx] = me;
    return { court: courtById(st.court), opts: { mode: 'quick', rules: RULESETS[st.rules], periodMinutes: c.settings.minutes, difficulty: c.settings.difficulty, userTeam: 0,
      autoSwitch: false, lockUser: true, userPlayerId: 'me', teams: [{ team: my, lineup: starters, bench }, { team: opp, lineup: r1.slice(0, 5), bench: r1.slice(5) }] } };
  }
  startCareerGame() {
    const c = this.save.career; if (!c || c.pending || !nextGame(c)) return;
    const o = this.careerOpts(c);
    this.matchCfg = { kind: 'career', court: o.court, opts: o.opts };
    this.begin(true);
  }
  // the whole game is played by the AI (your player too) with the real engine, then counted at half progress
  simCareerGame() {
    const c = this.save.career; if (!c || c.pending || !nextGame(c)) return;
    const o = this.careerOpts(c);
    const m = createMatch({ ...o.opts, seed: (Math.random() * 1e9) | 0 });
    m.userId = null; m.spectate = true; m.autoSwitch = false;
    let n = 0; while (m.phase !== 'final' && n++ < 120 * 60 * 90) { stepMatch(m, DT); m.events.length = 0; }
    const line = this.careerLine(m);
    const gs = Math.max(30, Math.min(95, 55 + line.pts * 0.8 + line.reb * 0.6 + line.ast * 1.0 + (line.stl + line.blk) * 1.5 - line.tov * 2 - (line.fga - line.fgm) * 0.6));
    const r = finishGame(c, line, m.winner === 0, gs, true); r.sim = true;
    this.persist(); this.menus.gameResult(r);
  }
  careerLine(m) {
    const me = m.players.find(p => p.id === 'me') || (m.subs || []).map(s => s.out).find(p => p.id === 'me');
    const s = me ? me.stats : {};
    return { pts: s.pts || 0, reb: s.reb || 0, ast: s.ast || 0, stl: s.stl || 0, blk: s.blk || 0, tov: s.tov || 0, fgm: s.fgm || 0, fga: s.fga || 0, tpm: s.tpm || 0, tpa: s.tpa || 0, ftm: s.ftm || 0, fta: s.fta || 0,
      myScore: m.teams[0].score, oppScore: m.teams[1].score };
  }
  careerAfterGame(m) {
    const c = this.save.career, line = this.careerLine(m);
    line.grade = letter(m.grade.score);
    const r = finishGame(c, line, m.winner === 0, m.grade.score, false);
    this.persist();
    this.cleanupMatch(); this.state = 'menu'; this.idleVenue();
    this.menus.gameResult(r);
  }
  careerDecision(choice) { const c = this.save.career; resolvePending(c, choice); this.persist(); this.menus.hub(); }
  careerDraftDone() { finishDraftNight(this.save.career); this.persist(); this.menus.hub('Welcome to the league. Every legend starts somewhere: now it gets real.'); }
  startDrill(kind) {
    const c = this.save.career; if (!c || c.energy <= 0 || c.pending || !DRILLS[kind]) return;
    if (kind === 'weights' || kind === 'defense') {
      this.input.playing = false;
      runMiniGame(kind, this.dom.mini, score => { const r = finishWorkout(c, kind, score); this.persist(); this.menus.workoutResult(r); });
      return;
    }
    const st = STAGES[c.stage], my = teamById(c.team), ro = makeRoster(my, 5), me = playerInfo(c);
    const reb = ro.find(p => p.position !== me.position) || ro[0];
    const ghost = TEAMS.find(x => x.id !== my.id);
    this.matchCfg = { kind: 'drill', drill: kind, court: courtById(st.court),
      opts: { mode: 'practice', rules: { ...RULESETS[st.rules], shotClock: 0 }, periodMinutes: 999, difficulty: 'pro', userTeam: 0, autoSwitch: false, lockUser: true, userPlayerId: 'me', teams: [{ team: my, lineup: [me, reb] }, { team: ghost, lineup: [] }] } };
    this.begin(false);
    this.drill = makeDrill(kind, this.match, c.stage); this.drillEvents = [];
    if (this.drill.start) { const u = byId(this.match, 'me'); u.x = this.drill.start.x + Math.sign(this.drill.start.x || 1) * 1.5; u.z = this.drill.start.z; }
    this.hud.ticker(DRILLS[kind].blurb);
  }
  endDrill() {
    const d = this.drill; if (!d) return;
    const c = this.save.career, score = d.result();
    const detail = d.kind === 'cones' ? (d.time !== undefined ? `${d.time.toFixed(1)} seconds` : `${d.makes} of 6 cones`) : `${d.makes} made of ${d.attempts}`;
    const r = finishWorkout(c, d.kind, score); r.detail = detail;
    this.persist();
    this.cleanupMatch(); this.state = 'menu'; this.idleVenue();
    this.menus.workoutResult(r);
  }
  pause() { if (this.state !== 'playing') return; this.state = 'paused'; this.input.playing = false; this.audio.setCrowd(0, false); this.menus.pause(); }
  resume() { this.menus.close(); this.state = 'playing'; this.input.playing = true; this.input.clearPressed(); this.last = performance.now(); this.dom.app.focus(); this.audio.setCrowd(this.crowdLevel || 0.3); }
  quitToMenu() {
    const kind = this.matchCfg?.kind;
    if (kind === 'drill') { this.endDrill(); return; }
    if (kind === 'career') {
      if (this.match && this.match.phase !== 'final') { const r = forfeitGame(this.save.career); this.persist(); this.goHub(r ? 'You left the game: it counts as a loss, with no progress.' : ''); return; }
      this.goHub(); return;
    }
    this.saveRecords();
    this.state = 'menu'; this.input.playing = false; this.match = null; this.matchCfg = null;
    this.hud.show(false); this.hud.center(null); this.audio.setCrowd(0, false); this.audio.music(true);
    this.idleVenue();
    this.menus.main();
  }
  box(t) { return boxScore(this.match, t); }

  // ---------- the loop ----------
  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    let dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    this.input.pollGamepad();
    const m = this.match;
    if (this.state === 'menu' || !m) {
      const am = this.menuMatch;
      this.menuAcc += dt; let n = 0;
      while (this.menuAcc >= DT && n++ < 6) { stepMatch(am, DT); this.menuAcc -= DT; am.events.length = 0; }
      if (am.phase === 'final' || am.phase === 'periodBreak') this.newAttract();
      this.renderer.render(am, dt, { hype0: 0.3, hype1: 0.2, side: 1, board: { a0: am.teams[0].info.abbr, a1: am.teams[1].info.abbr, s0: am.teams[0].score, s1: am.teams[1].score, clock: fmt(am.clock), shot: String(Math.ceil(am.shotClock)), period: periodLabel(am), f0: am.teams[0].fouls, f1: am.teams[1].fouls } });
      this.input.clearPressed();
      return;
    }
    if (this.input.consume('pause') && (this.state === 'playing')) { this.pause(); }
    if (this.state === 'replay') {
      const R = this.replay;
      R.acc += dt * R.speed;
      const i = Math.floor(R.acc * 30);
      if (i >= R.frames.length - 1 || this.input.consume('shoot') || this.input.consume('pause')) { this.endReplay(); }
      else {
        const f = R.frames[i];
        const fm = { ...m, players: f.players, ball: f.ball, userId: null, time: f.t };
        this.updateAtmosphere(dt);
        this.renderer.render(fm, dt * R.speed, { hype0: this.hype[0], hype1: this.hype[1], wave: false, side: 1 });
        this.input.clearPressed();
        return;
      }
    }
    if (this.state === 'intro') {
      this.introT += dt;
      if (this.input.consume('shoot') || this.introT > 6) { this.state = 'playing'; this.hud.center(null); this.renderer.rig.cinematic(false); this.input.clearPressed(); }
    }
    if (this.state === 'playing') {
      if (this.input.consume('camera')) this.hud.ticker(`Camera: ${this.renderer.rig.cycle()}`);
      if (this.input.consume('help')) { this.save.settings.hints = !this.save.settings.hints; this.hud.el.hint.classList.toggle('hidden', !this.save.settings.hints); this.hud.lastHint = ''; this.persist(); }
      if (this.input.consume('switch')) this.switchPlayer();
      this.applyUserIntent(true);
      this.acc += dt;
      let first = true;
      while (this.acc >= DT) {
        if (!first) this.applyUserIntent(false);
        stepMatch(m, DT); this.acc -= DT; first = false;
        if ((this.recN = (this.recN || 0) + 1) % 4 === 0) this.record(m);
        if (this.drill) this.drillEvents.push(...m.events);
        this.handleEvents(m);
      }
      if (this.pendingReplay && m.time >= this.pendingReplay.until) this.startReplay(m);
      if (this.drill) {
        this.drill.update(dt, this.drillEvents); this.drillEvents = [];
        this.renderer.setMarkers(this.drill.markers());
        this.hud.drill(this.drill.status());
        if (this.drill.done) { this.endDrill(); return; }
      }
    }
    this.updateAtmosphere(dt);
    const u = byId(m, m.userId);
    const st = {
      hype0: this.hype[0], hype1: this.hype[1], wave: this.wave > 0, side: u ? attackSide(m, u.team) : 1,
      board: m.mode === 'practice' ? null : { a0: m.teams[0].info.abbr, a1: m.teams[1].info.abbr, s0: m.teams[0].score, s1: m.teams[1].score, clock: fmt(m.clock), shot: m.rules.shotClock ? String(Math.ceil(m.shotClock)) : '', period: periodLabel(m), f0: m.teams[0].fouls, f1: m.teams[1].fouls },
    };
    this.renderer.render(m, this.state === 'paused' ? 0 : dt, st);
    this.hud.update(m, this.renderer, this.renderer.fps);
    this.input.clearPressed(); // presses not used this frame (e.g. movement keys) don't linger
  }

  // keyboard/gamepad -> the controlled player's intent (camera-relative movement)
  applyUserIntent(edges) {
    const m = this.match, p = byId(m, m.userId); if (!p) return;
    const I = this.input, it = p.intent;
    let ix = (I.isAny('right') ? 1 : 0) - (I.isAny('left') ? 1 : 0) + I.pad.lx;
    let iy = (I.isAny('up') ? 1 : 0) - (I.isAny('down') ? 1 : 0) - I.pad.ly;
    const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    const B = this.renderer.rig.basis();
    it.mx = B.rx * ix + B.fx * iy; it.mz = B.rz * ix + B.fz * iy;
    it.sprint = I.isAny('sprint'); it.stance = I.isAny('stance');
    const hasBall = m.ball.holder === p.id;
    if (!hasBall && m.phase === 'live' && m.possession >= 0 && m.possession !== p.team && this.save.settings.defAssist !== false) this.defAssist(m, p, it, Math.hypot(ix, iy));
    const shooting = p.action?.type === 'shoot' && !p.action.released;
    it.shoot = (hasBall || shooting) && I.isAny('shoot');
    if (!edges) return;
    if (I.consume('shoot') && !hasBall && !shooting) it.jump = true;
    if (I.consume('pass')) { if (hasBall) it.pass = true; else it.callPass = true; }
    if (I.consume('lob')) { if (hasBall) it.lob = true; }
    if (I.consume('cross')) it.move = 'cross';
    if (I.consume('spin')) it.move = 'spin';
    if (I.consume('move')) { if (hasBall) it.move = 'auto'; }
    if (I.consume('steal')) it.steal = true;
  }
  // ---------- instant replays ----------
  record(m) {
    const f = { t: m.time, players: m.players.map(p => ({ id: p.id, info: p.info, team: p.team, x: p.x, z: p.z, y: p.y, facing: p.facing, moveSpeed: p.moveSpeed, stance: p.stance,
      dribbleU: p.dribbleU, dribbleHand: p.dribbleHand, action: p.action ? { ...p.action } : null, stamina: p.stamina, stealCd: 1, ai: {}, intent: {}, stats: p.stats })),
      ball: { pos: { ...m.ball.pos }, vel: { ...m.ball.vel }, holder: m.ball.holder, netKick: [...m.ball.netKick], inFlight: m.ball.inFlight } };
    (this.rec = this.rec || []).push(f);
    if (this.rec.length > 200) this.rec.shift();
  }
  startReplay(m) {
    const P = this.pendingReplay; this.pendingReplay = null;
    const frames = (this.rec || []).filter(f => f.t >= P.at - 2.8 && f.t <= m.time);
    if (frames.length < 20 || this.state !== 'playing') return;
    this.replay = { frames, acc: 0, speed: 0.55 };
    this.state = 'replay';
    this.renderer.rig.cine = { t: 0, replay: true };
    const badge = document.createElement('div'); badge.id = 'replay'; badge.innerHTML = `REPLAY<small>${P.label} · Space to skip</small>`;
    const bars = document.createElement('div'); bars.id = 'replayBars';
    this.dom.hud.append(badge, bars);
    this.hud.el.meter.classList.add('hidden');
  }
  endReplay() {
    this.state = 'playing'; this.replay = null; this.renderer.rig.cine = null; this.rec = [];
    document.getElementById('replay')?.remove(); document.getElementById('replayBars')?.remove();
    this.input.clearPressed(); this.last = performance.now();
  }

  // Defensive assist: pulls you toward the spot between your man (or the ball handler, when he's close) and the
  // basket. Holding stance near him locks you in front and mirrors his slides; with no keys pressed you drift into
  // position instead of standing still. Your own steering always wins when you push the stick away.
  defAssist(m, p, it, inputMag) {
    const opp = 1 - p.team, h = m.ball.holder ? byId(m, m.ball.holder) : null;
    const T = m.tai?.[p.team]; let man = T?.guard?.[p.id] ? byId(m, T.guard[p.id]) : null;
    if (h && h.team === opp && Math.hypot(h.x - p.x, h.z - p.z) < 3.2) man = h;
    if (!man) return;
    const hoop = hoopFor(m, opp);
    const hx = hoop.x - man.x, hz = hoop.z - man.z, hl = Math.hypot(hx, hz) || 1;
    const gap = man === h ? (hl > 9.5 ? 2.0 : 1.15) : 1.6;
    const lead = man === h ? 0.28 : 0.1; // anticipate where he's going
    const tx = man.x + hx / hl * gap + man.vx * lead, tz = man.z + hz / hl * gap + man.vz * lead;
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    const lock = it.stance && man === h && Math.hypot(man.x - p.x, man.z - p.z) < 2.6;
    const k = lock ? 0.95 : inputMag < 0.15 ? 0.6 : 0.18;
    if (d < 0.08) return;
    const pull = Math.min(1, d / 0.9);
    it.mx = it.mx * (1 - k * 0.6) + dx / d * pull * k; it.mz = it.mz * (1 - k * 0.6) + dz / d * pull * k;
    if (lock && h) { it.mx += h.vx * 0.06; it.mz += h.vz * 0.06; } // mirror his slide
  }
  switchPlayer() {
    const m = this.match; if (m.mode === 'practice' || m.lockUser) return;
    const mine = m.players.filter(p => p.team === m.userTeam && p.id !== m.userId);
    if (!mine.length || m.ball.holder && byId(m, m.ball.holder)?.team === m.userTeam) return;
    const b = m.ball.pos;
    mine.sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
    // pressing again quickly cycles to the next closest
    const quick = performance.now() - (this.lastSwitch || 0) < 900;
    this.switchIdx = quick ? (this.switchIdx + 1) % mine.length : 0; this.lastSwitch = performance.now();
    m.userId = mine[this.switchIdx].id;
  }

  // ---------- events -> sound, HUD, crowd, commentary ----------
  handleEvents(m) {
    const A = this.audio, H = this.hud, name = id => byId(m, id)?.info.name || (m.subs || []).find(s => s.out.id === id)?.out.info.name || '';
    const userTeam = m.userTeam;
    for (const e of m.events) {
      switch (e.type) {
        case 'dribble': A.play('dribble', { gain: 0.8 }); break;
        case 'bounce': A.play('bounce', { speed: e.speed }); break;
        case 'rim': A.play('rim', { speed: e.speed }); break;
        case 'board': A.play('board', { speed: e.speed }); break;
        case 'squeak': if (Math.random() < 0.55) A.play('squeak'); break;
        case 'whistle': A.play('whistle', { soft: e.soft }); break;
        case 'buzzer': A.play('buzzer'); break;
        case 'land': break;
        case 'score': {
          A.play(e.swish ? 'swish' : 'net');
          const big = e.pts === 3 || e.shotType === 'dunk' || e.buzzer;
          this.bump(e.team, big ? 0.45 : e.pts === 1 ? 0.08 : 0.22);
          if (m.mode !== 'practice') A.play('cheer', { level: (e.team === 0 ? 0.55 : 0.3) + (big ? 0.35 : 0) });
          if (e.shotType === 'dunk') this.renderer.rig.shake = 0.6;
          if (e.team === userTeam && e.id === m.userId && e.pts > 1) H.toast(e.shotType === 'dunk' ? 'Slam!' : e.pts === 3 ? '+3' : '+2', e.andOne ? 'And one!' : e.assist ? `Assist: ${name(e.assist)}` : '', '#ffd23f');
          if (e.buzzer) H.toast('Buzzer beater!', name(e.id), '#ff6a1f');
          if (e.id === m.userId && e.shotType === 'dunk') this.firstDunk();
          const replayable = e.shotType === 'dunk' || e.andOne || e.buzzer || (this.lastOop && m.time - this.lastOop < 2);
          if (replayable && this.save.settings.replays !== false && this.matchCfg?.kind !== 'drill' && m.mode !== 'practice' && !this.pendingReplay) this.pendingReplay = { at: m.time, until: m.time + 1.4, label: e.buzzer ? 'Buzzer beater' : e.shotType === 'dunk' ? 'Slam dunk' : e.andOne ? 'And one' : 'Alley-oop' };
          break;
        }
        case 'miss': if (m.mode !== 'practice' && e.shotType !== 'freethrow' && Math.random() < 0.5) A.play('oohs', { gain: 0.6 }); if (e.shotType === 'freethrow' && m.ph?.shooter && byId(m, m.ph.shooter)?.team !== 0) A.play('cheer', { level: 0.3 }); break;
        case 'shotRelease':
          if (e.user && e.shotType !== 'dunk') {
            const col = e.timing === 'perfect' ? '#36f28a' : e.timing.startsWith('slight') ? '#ffd23f' : '#ff4d5e';
            H.toast(e.timingLabel, [e.contest, `${Math.round(e.chance * 100)}% shot`].filter(Boolean).join(' · '), col);
            if (e.timing === 'perfect') A.play('meterPerfect');
          }
          break;
        case 'block': A.play('cheer', { level: 0.7 }); this.bump(byId(m, e.id)?.team ?? 0, 0.35); if (byId(m, e.id)?.team === userTeam) H.toast('Blocked!', name(e.id), '#5ee0ff'); break;
        case 'steal': this.bump(byId(m, e.id)?.team ?? 0, 0.2); if (byId(m, e.id)?.team === userTeam) H.pop(`Steal: ${name(e.id)}`, true); else if (e.victim === m.userId) H.pop('Turnover', false); break;
        case 'beatDefender': if (e.big) { A.play('oohs'); this.bump(byId(m, e.id)?.team ?? 0, 0.3); if (byId(m, e.id)?.team === userTeam) H.toast('Ankle breaker!', e.label, '#ff6a1f'); } break;
        case 'foul': H.toast(e.label, `${name(e.id)} · ${e.pf} PF`, '#ff9a4a'); break;
        case 'violation': H.toast(e.label, '', '#ff9a4a'); break;
        case 'foulOut': H.ticker(`${name(e.id)} fouled out.`, 'alert'); break;
        case 'ftReady': if (e.user) H.ticker(`Free throw ${e.n} of ${e.total}: hold ${'Space'}, release at the top of the meter.`); break;
        case 'grade': if (e.changed) { H.gradePulse(); } { const labels = { stop: 'Defensive stop', allowed: 'Left your man open', assist: 'Assist', steal: 'Steal', block: 'Block', charge: 'Took a charge', reb: 'Rebound', oreb: 'Offensive rebound', makeGood: 'Good shot', makeBad: 'Tough shot made', missGood: 'Good look', missBad: 'Bad shot', turnover: 'Turnover', foul: 'Foul' }; if (labels[e.kind]) H.pop(`${labels[e.kind]} ${e.d > 0 ? '+' : ''}${e.d}`, e.d > 0); } break;
        case 'periodEnd': H.center(`<div class="h">End of ${e.ot ? 'regulation' : m.rules.periods === 2 ? ordinal(e.period) + ' half' : 'Q' + e.period}</div><div class="s">${m.teams[0].info.abbr} ${m.teams[0].score} – ${m.teams[1].score} ${m.teams[1].info.abbr}${e.ot ? ' · Overtime next' : ''}</div>`); setTimeout(() => this.match === m && m.phase !== 'final' && H.center(null), 3800); break;
        case 'final': this.onFinal(m); break;
        case 'commentary': H.ticker(e.text, e.tone); break;
        case 'substitution': H.ticker(`Substitution: ${name(e.in)} in.`); break;
        case 'pass': break;
        case 'alleyOop': this.lastOop = m.time; break;
        case 'stealTry': H.pop(e.result === 'whiff' ? 'Swiped at air: get closer' : e.result === 'far' ? 'Reach from the ball side' : 'Steal missed', false); break;
        case 'userContest': A.play('squeak'); break;
        case 'defStop': H.toast('Stop!', 'Your contest forced the miss', '#5ee0ff'); A.play('cheer', { level: 0.5 }); break;
        case 'leftOpen': H.pop('You left your man open', false); break;
      }
      const c = commentaryFor(m, e, name);
      if (c) H.ticker(c.text, c.tone);
    }
    m.events.length = 0;
  }
  bump(team, amt) { this.hype[team === 0 ? 0 : 1] = Math.min(1, this.hype[team === 0 ? 0 : 1] + amt); }
  updateAtmosphere(dt) {
    const m = this.match; if (!m || m.mode === 'practice') { this.hype = [0.05, 0.05]; return; }
    const close = Math.abs(m.teams[0].score - m.teams[1].score) <= 5 && m.period >= m.rules.periods && m.clock < 120;
    const base = close ? 0.45 : 0.18;
    for (let i = 0; i < 2; i++) this.hype[i] += (base * (i === 0 ? 1 : 0.7) - this.hype[i]) * (1 - Math.exp(-dt * 0.5));
    // the crowd starts a wave now and then when the home team is comfortably ahead
    this.wave = Math.max(0, this.wave - dt);
    if (m.phase === 'live' && this.wave <= 0 && m.teams[0].score - m.teams[1].score >= 10 && Math.random() < dt / 60) this.wave = 12;
    this.crowdLevel = Math.max(this.hype[0], this.hype[1] * 0.8);
    if (this.state === 'playing') this.audio.setCrowd(this.crowdLevel);
  }
  firstDunk() {
    const r = this.save.records; if (r.firstDunk) return;
    r.firstDunk = true; this.persist();
    setTimeout(() => this.hud.toast('First dunk!', 'A career milestone. Every legend starts somewhere.', '#ff6a1f'), 1200);
  }
  onFinal(m) {
    if (this.finalShown) return; this.finalShown = true;
    this.audio.play('buzzer'); this.audio.play('cheer', { level: 1 });
    this.hype[m.winner] = 1;
    const summary = this.saveRecords();
    this.hud.center(`<div class="h">Final</div><div class="s">${m.teams[0].info.abbr} ${m.teams[0].score} – ${m.teams[1].score} ${m.teams[1].info.abbr}</div>`);
    setTimeout(() => { if (this.match !== m) return; this.hud.center(null); this.state = 'final'; this.input.playing = false; if (this.matchCfg?.kind === 'career') this.careerAfterGame(m); else this.menus.final(summary); }, 3500);
  }
  saveRecords() {
    const m = this.match; if (!m || this.statsSaved) return null;
    if (this.matchCfg && (this.matchCfg.kind === 'career' || this.matchCfg.kind === 'drill')) return null; // career games count in the career
    const r = this.save.records;
    if (m.mode === 'practice') {
      if (m.practice.attempts) { r.practice.makes += m.practice.makes; r.practice.attempts += m.practice.attempts; r.practice.bestStreak = Math.max(r.practice.bestStreak, m.practice.best); }
      this.statsSaved = true; this.persist(); return null;
    }
    if (m.phase !== 'final') return null; // unfinished games don't count
    this.statsSaved = true;
    const all = [...boxScore(m, 0), ...boxScore(m, 1)];
    const gs = p => p.pts + 0.4 * p.fgm - 0.7 * p.fga - 0.4 * (p.fta - p.ftm) + 0.7 * p.oreb + 0.3 * (p.reb - p.oreb) + p.stl + 0.7 * p.ast + 0.7 * p.blk - 0.4 * p.pf - p.tov;
    const potg = all.sort((a, b) => gs(b) - gs(a))[0];
    const mine = boxScore(m, m.userTeam).reduce((a, p) => Math.max(a, p.pts), 0);
    r.games++; if (m.winner === m.userTeam) r.wins++; else r.losses++;
    let recordNote = '';
    if (mine > r.bestPoints) { r.bestPoints = mine; recordNote = `New personal record: ${mine} points by one player on your team.`; }
    const g = letter(m.grade.score), order = ['F', 'D-', 'D', 'D+', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'];
    if (!r.bestGrade || order.indexOf(g) > order.indexOf(r.bestGrade)) r.bestGrade = g;
    this.persist();
    return { potg, recordNote };
  }
}
const fmt = s => !isFinite(s) ? '' : s < 60 ? s.toFixed(1) : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
