// Menus: main menu, quick play setup, practice setup, settings (graphics, audio, camera, key remapping),
// pause, and the postgame box score. Features from later roadmap phases are shown as "coming", never faked.
import { TEAMS, teamById, makeRoster } from '../data/teams.js';
import { COURTS } from '../data/courts.js';
import { RULESETS } from '../data/rulesets.js';
import { DIFFICULTY } from '../sim/match.js';
import { QUALITY } from '../render/renderer.js';
import { CAMERA_MODES } from '../render/camera.js';
import { ACTIONS, DEFAULT_BINDINGS, keyLabel } from '../input/input.js';
import { letter } from '../sim/grade.js';
import { POSITIONS } from '../data/attributes.js';
import { installCareerUI } from './career-ui.js';
import { STAGES, ovr as careerOvr, yearLabel } from '../career/career.js';

// The animated title: letters rise in one by one, "THE NBA" burns with a moving shine,
// a speed streak runs under it and a little basketball bounces on the last letter.
export function titleHTML() {
  let i = 0;
  const word = (w, cls) => `<span class="word ${cls}">${[...w].map(ch => `<span class="ch" style="--i:${i++}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('')}</span>`;
  return `<div class="title-wrap"><h1 class="brand" aria-label="Road to the NBA">${word('Road to', 'road')} ${word('the NBA', 'hot')}<span class="bball" aria-hidden="true"></span></h1>
    <div class="streak" aria-hidden="true"><i></i></div><p class="tagline">Every legend starts somewhere.</p></div>`;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class Menus {
  constructor(root, game) { this.root = root; this.game = game; }
  open(html, overGame = false, seeThrough = false) {
    this.root.classList.remove('hidden'); this.root.classList.toggle('over-game', overGame); this.root.classList.toggle('see-through', seeThrough);
    this.root.innerHTML = `<div class="bgcourt"></div><div class="ball-glow"></div><div class="screen">${html}</div>`;
    this.root.scrollTop = 0;
    this.root.querySelectorAll('button').forEach(b => b.addEventListener('mouseenter', () => this.game.audio.play('hover')));
    const first = this.root.querySelector('[data-focus]') || this.root.querySelector('button:not([disabled])'); first?.focus({ preventScroll: true });
  }
  close() { this.root.classList.add('hidden'); this.root.innerHTML = ''; }
  on(sel, fn) { this.root.querySelectorAll(sel).forEach(el => el.addEventListener('click', e => { this.game.audio.unlock(); this.game.audio.play('click'); fn(e, el); })); }

  main() {
    const s = this.game.save, r = s.records;
    const items = [
      ['continue', 'Continue Career', 'Phase 3'], ['journey', 'My Journey', 'Phase 3'], ['online', 'Play Online', 'Phase 4'],
      ['quick', 'Quick Play', 'Play now', true], ['practice', 'Training Facility', 'Practice gym'], ['myplayer', 'My Player', 'Phase 3'],
      ['challenges', 'Challenges', 'Phase 3'], ['leaders', 'Leaderboards', 'Phase 4'], ['settings', 'Settings', ''],
    ];
    const car = s.career;
    if (car) { items[0][2] = `${car.player.name} · ${STAGES[car.stage].label} ${yearLabel(car)}`; items[0][3] = true; items[3][3] = false; items[1][2] = 'New career'; items[5][2] = `${careerOvr(car)} OVR`; }
    else { items[1][2] = 'Start here'; items[1][3] = true; items[3][3] = false; }
    const live = new Set(['quick', 'practice', 'settings', 'journey', ...(car ? ['continue', 'myplayer'] : [])]);
    this.open(`
      <div class="top-actions"><button class="btn" data-act="fs">⛶ Fullscreen</button></div>
      ${titleHTML()}
      <div class="main-grid">
        <nav class="menu-list" aria-label="Main menu">
          ${items.map(([id, label, tag, primary]) => `<button class="mi ${primary ? 'primary' : ''}" data-id="${id}" ${live.has(id) ? '' : 'disabled aria-disabled="true"'} ${primary ? 'data-focus' : ''}><span>${label}</span>${tag ? `<span class="tag">${live.has(id) ? tag : 'Coming in ' + tag}</span>` : ''}</button>`).join('')}
        </nav>
        <div style="display:grid;gap:14px">
          <div class="side-card">
            <h3>Your record</h3>
            <div class="kv"><b>${r.wins}-${r.losses}</b><span>Quick Play wins-losses</span><b>${r.bestPoints}</b><span>Most points in a game</span><b>${r.bestGrade || '—'}</b><span>Best teammate grade</span><b>${r.practice.makes}/${r.practice.attempts}</b><span>Practice makes / attempts (best streak ${r.practice.bestStreak})</span></div>
          </div>
          <div class="side-card">
            <h3>Development status</h3>
            <p><b style="color:var(--ink)">My Journey is open:</b> start as an unknown high school freshman, work out in the gym, earn recruiting stars and college offers, then get drafted. College and pro teams unlock in Quick Play when your career gets there.</p>
            <p>Online multiplayer, challenges and leaderboards are next on the roadmap and stay greyed out until they really work.</p>
          </div>
          <div class="side-card">
            <h3>Controls</h3>
            <p><kbd>WASD</kbd> move · <kbd>Shift</kbd> sprint · hold & release <kbd>Space</kbd> to shoot · <kbd>E</kbd> pass · <kbd>Q</kbd> lob · <kbd>C</kbd> <kbd>X</kbd> <kbd>F</kbd> dribble moves · <kbd>R</kbd> steal · <kbd>Ctrl</kbd> stance · <kbd>Tab</kbd> switch · <kbd>V</kbd> camera · <kbd>Esc</kbd> pause. Remap everything in Settings. Gamepads work too.</p>
          </div>
        </div>
      </div>`, false, true);
    this.on('[data-id="quick"]', () => this.quick());
    this.on('[data-id="continue"]', () => this.hub());
    this.on('[data-id="myplayer"]', () => this.hub());
    this.on('[data-id="journey"]', () => this.newJourney());
    this.on('[data-id="practice"]', () => this.practice());
    this.on('[data-id="settings"]', () => this.settings(() => this.main()));
    this.on('[data-act="fs"]', () => this.game.toggleFullscreen());
  }

  seg(name, options, value) {
    return `<div class="seg" data-seg="${name}">${options.map(([v, l]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${String(v) === String(value)}">${esc(l)}</button>`).join('')}</div>`;
  }
  bindSegs(state, onChange) {
    this.root.querySelectorAll('[data-seg]').forEach(seg => seg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true');
      const k = seg.dataset.seg, v = b.dataset.v; state[k] = isNaN(+v) || v === '' ? v : +v; this.game.audio.play('click'); onChange?.(k);
    })));
  }

  quick() {
    const q = { ...this.game.save.quickPlay };
    // the road is earned: college and pro teams and arenas unlock as your career reaches them
    const reached = this.game.save.career ? ['highschool', 'college', 'pro'].indexOf(this.game.save.career.stage) : 0;
    const open = lvl => lvl === 'street' || ['highschool', 'college', 'pro'].indexOf(lvl) <= reached;
    if (!open(teamById(q.team).level)) q.team = 'lincoln';
    if (!open(teamById(q.opp).level)) q.opp = 'cedar';
    if (!open(COURTS.find(c => c.id === q.court)?.level || 'pro')) q.court = 'lincoln-gym';
    if (!open(RULESETS[q.rules] ? ({ highschool: 'highschool', college: 'college', pro: 'pro' }[q.rules] || 'highschool') : 'highschool')) q.rules = 'highschool';
    const lockNote = reached < 2 ? `<p class="note">${reached === 0 ? 'College and pro teams and arenas unlock when your My Journey career reaches college and the pros.' : 'Pro teams and the pro arena unlock when your career reaches the pros.'}</p>` : '';
    const teamOpts = sel => TEAMS.map(t => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''} ${open(t.level) ? '' : 'disabled'}>${open(t.level) ? '' : '🔒 '}${esc(t.city)} ${esc(t.name)} (${t.level === 'pro' ? 'Pro' : t.level === 'college' ? 'College' : 'High school'}, ${t.rating} OVR)</option>`).join('');
    this.open(`
      <button class="btn back" data-act="back">‹ Back</button>
      <h2 class="title">Quick Play</h2>
      <p class="sub">Jump straight into a game. You control the ball handler on offense and switch defenders with ${keyLabel(this.game.save.bindings.switch[0])} on defense.</p>
      <div class="setup">
        <div class="field"><span class="lbl">Game</span>${this.seg('size', [[1, '1 v 1'], [2, '2 v 2'], [3, '3 v 3'], [5, '5 v 5']], q.size)}</div>
        <div class="field"><label for="qTeam">Your team</label><select id="qTeam">${teamOpts(q.team)}</select><div class="preview-row" id="qTeamPrev"></div></div>
        <div class="field"><label for="qOpp">Opponent</label><select id="qOpp">${teamOpts(q.opp)}</select><div class="preview-row" id="qOppPrev"></div></div>
        <div class="field"><label for="qCourt">Venue</label><select id="qCourt">${COURTS.map(c => `<option value="${c.id}" ${c.id === q.court ? 'selected' : ''} ${open(c.level) ? '' : 'disabled'}>${open(c.level) ? '' : '🔒 '}${esc(c.name)} · ${esc(c.kind)}</option>`).join('')}</select><div class="preview-row" id="qCourtPrev"></div></div>
        <div class="field"><span class="lbl">Rules</span>${this.seg('rules', Object.values(RULESETS).map(r => [r.id, r.name]), q.rules)}<div class="preview-row" id="qRulesPrev"></div></div>
        <div class="field"><span class="lbl">Period length (minutes)</span>${this.seg('minutes', [[2, '2'], [3, '3'], [5, '5'], [8, '8'], [12, '12']], q.minutes)}</div>
        <div class="field"><span class="lbl">Difficulty</span>${this.seg('difficulty', Object.values(DIFFICULTY).map(d => [d.id, d.label]), q.difficulty)}<div class="preview-row">Harder levels think faster, help and contest better, and choose better shots. They never get better dice.</div></div>
      </div>
      ${lockNote}<div class="actions"><button class="btn go" data-act="start" data-focus>Tip off ›</button></div>`);
    this.root.querySelectorAll('[data-seg="rules"] button').forEach(b => { if (!open({ highschool: 'highschool', college: 'college', pro: 'pro', beginner: 'highschool' }[b.dataset.v])) { b.disabled = true; b.textContent = '🔒 ' + b.textContent; } });
    const upd = () => {
      const t = teamById(q.team), o = teamById(q.opp), c = COURTS.find(c => c.id === q.court), r = RULESETS[q.rules];
      const prev = (t) => { const ro = makeRoster(t, 5); return `<span class="swatch" style="background:${t.primary}"></span><span class="swatch" style="background:${t.secondary}"></span><span>${ro.map(p => `${p.position} ${esc(p.name.split(' ')[1])} ${p.ovr}`).join(' · ')}</span>`; };
      this.root.querySelector('#qTeamPrev').innerHTML = prev(t); this.root.querySelector('#qOppPrev').innerHTML = prev(o);
      this.root.querySelector('#qCourtPrev').textContent = c.blurb;
      this.root.querySelector('#qRulesPrev').textContent = r.simplified ? 'Only shooting fouls on clear contact. No shot clock, backcourt or 3-second violations.' : `${r.periods} × ${r.periods === 2 ? 'halves' : 'quarters'}, ${r.shotClock}s shot clock, 3-pt line ${r.threeArc} m, foul out at ${r.foulOut}, bonus at ${r.bonusAt} team fouls.`;
    };
    this.root.querySelector('#qTeam').addEventListener('change', e => { q.team = e.target.value; upd(); });
    this.root.querySelector('#qOpp').addEventListener('change', e => { q.opp = e.target.value; upd(); });
    this.root.querySelector('#qCourt').addEventListener('change', e => { q.court = e.target.value; upd(); });
    this.bindSegs(q, upd); upd();
    this.on('[data-act="back"]', () => this.main());
    this.on('[data-act="start"]', () => { if (q.team === q.opp) { q.opp = TEAMS.find(t => t.id !== q.team).id; } this.game.save.quickPlay = q; this.game.persist(); this.game.startQuick(q); });
  }

  practice() {
    const reached = this.game.save.career ? ['highschool', 'college', 'pro'].indexOf(this.game.save.career.stage) : 0;
    const practiceOpen = lvl => lvl === 'street' || ['highschool', 'college', 'pro'].indexOf(lvl) <= reached;
    const st = { court: practiceOpen(COURTS.find(c => c.id === this.game.save.quickPlay.court)?.level) ? this.game.save.quickPlay.court : 'lincoln-gym', team: practiceOpen(teamById(this.game.save.quickPlay.team).level) ? this.game.save.quickPlay.team : 'lincoln', player: 0 };
    const team = () => teamById(st.team);
    this.open(`
      <button class="btn back" data-act="back">‹ Back</button>
      <h2 class="title">Training Facility</h2>
      <p class="sub">The practice gym: free shooting, dribbling and finishing with a rebounder who passes the ball back. Structured drills that raise your attributes arrive with My Journey (Phase 3).</p>
      <div class="setup">
        <div class="field"><label for="pTeam">Team</label><select id="pTeam">${TEAMS.filter(t => practiceOpen(t.level)).map(t => `<option value="${t.id}" ${t.id === st.team ? 'selected' : ''}>${esc(t.city)} ${esc(t.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="pPlayer">Player</label><select id="pPlayer"></select><div class="preview-row" id="pPrev"></div></div>
        <div class="field"><label for="pCourt">Gym</label><select id="pCourt">${COURTS.filter(c => practiceOpen(c.level)).map(c => `<option value="${c.id}" ${c.id === st.court ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      </div>
      <div class="actions"><button class="btn go" data-act="start" data-focus>Start practice ›</button></div>`);
    const fill = () => {
      const ro = makeRoster(team(), 5);
      this.root.querySelector('#pPlayer').innerHTML = ro.map((p, i) => `<option value="${i}" ${i === st.player ? 'selected' : ''}>${esc(p.name)} · ${POSITIONS[p.position].name} · ${p.ovr} OVR</option>`).join('');
      const p = ro[st.player], a = p.attrs;
      this.root.querySelector('#pPrev').textContent = `3PT ${a.three} · MID ${a.mid} · LAY ${a.layup} · DNK ${a.dunk} · HND ${a.handle} · ${(p.height * 100).toFixed(0)} cm · ${a.dunk >= 55 && p.height * 1.33 + 0.35 + (a.vertical - 25) / 74 * 0.6 >= 3.23 ? 'can dunk' : 'cannot dunk yet'}`;
    };
    this.root.querySelector('#pTeam').addEventListener('change', e => { st.team = e.target.value; st.player = 0; fill(); });
    this.root.querySelector('#pPlayer').addEventListener('change', e => { st.player = +e.target.value; fill(); });
    this.root.querySelector('#pCourt').addEventListener('change', e => { st.court = e.target.value; });
    fill();
    this.on('[data-act="back"]', () => this.main());
    this.on('[data-act="start"]', () => this.game.startPractice(st));
  }

  settings(back, overGame = false) {
    const s = this.game.save.settings, b = this.game.save.bindings;
    const vol = (k, l) => `<div class="field"><label for="v_${k}">${l} <span id="vv_${k}">${Math.round(s.volume[k] * 100)}%</span></label><input type="range" id="v_${k}" min="0" max="1" step="0.05" value="${s.volume[k]}"></div>`;
    this.open(`
      <button class="btn back" data-act="back">‹ Back</button>
      <h2 class="title">Settings</h2>
      <p class="sub">Saved automatically on this device.</p>
      <div class="setup">
        <div class="field"><span class="lbl">Graphics</span>${this.seg('quality', Object.values(QUALITY).map(q => [q.id, q.label]), s.quality)}<div class="preview-row">Low turns off real-time shadows and thins the crowd. Ultra uses 4K shadow maps and full resolution.</div></div>
        <div class="field"><span class="lbl">Dynamic resolution</span>${this.seg('dynamicResolution', [['1', 'On'], ['0', 'Off']], s.dynamicResolution ? '1' : '0')}<div class="preview-row">Lowers the render resolution when the frame rate drops.</div></div>
        <div class="field"><span class="lbl">Show FPS</span>${this.seg('showFps', [['1', 'On'], ['0', 'Off']], s.showFps ? '1' : '0')}</div>
        <div class="field"><span class="lbl">Default camera</span>${this.seg('camera', CAMERA_MODES.map(c => [c.id, c.label]), s.camera)}</div>
        <div class="field"><label for="camS">Camera smoothing <span id="camSv">${s.cameraSmooth}</span></label><input type="range" id="camS" min="1.5" max="9" step="0.5" value="${s.cameraSmooth}"></div>
        <div class="field"><span class="lbl">Commentary ticker</span>${this.seg('commentary', [['1', 'On'], ['0', 'Off']], s.commentary ? '1' : '0')}<div class="preview-row">Text play-by-play. Spoken commentary is a Phase 5 item.</div></div>
        <div class="field"><span class="lbl">Control hints</span>${this.seg('hints', [['1', 'On'], ['0', 'Off']], s.hints ? '1' : '0')}</div>
        <div class="field"><span class="lbl">Defensive assist</span>${this.seg('defAssist', [['1', 'On'], ['0', 'Off']], s.defAssist !== false ? '1' : '0')}<div class="preview-row">Hold stance near your man to lock in front of him; with no keys pressed you slide into guarding position.</div></div>
        <div class="field"><span class="lbl">Instant replays</span>${this.seg('replays', [['1', 'On'], ['0', 'Off']], s.replays !== false ? '1' : '0')}<div class="preview-row">Dunks, alley-oops, and-ones and buzzer beaters. Space skips.</div></div>
        <div class="field"><span class="lbl">Control follows the ball</span>${this.seg('autoSwitch', [['1', 'On'], ['0', 'Off']], s.autoSwitch ? '1' : '0')}<div class="preview-row">On: you take over whoever gets the ball on your team.</div></div>
        ${vol('master', 'Master volume')}${vol('sfx', 'Game effects')}${vol('crowd', 'Crowd')}${vol('music', 'Menu music')}
      </div>
      <h2 class="title" style="font-size:26px;margin-top:28px">Controls</h2>
      <p class="sub">Click a key, then press the new key. Each action also keeps its second default key where it has one.</p>
      <div class="field"><table class="ctl-table">${ACTIONS.map(([a, l]) => `<tr><td>${l}</td><td><button class="keybtn" data-bind="${a}">${keyLabel(b[a][0])}</button> ${b[a][1] ? `<span style="color:var(--faint)">or ${keyLabel(b[a][1])}</span>` : ''}</td></tr>`).join('')}</table>
      <div class="actions"><button class="btn" data-act="resetKeys">Reset to defaults</button></div>
      <p class="note">Gamepad: left stick move, A shoot/jump, X pass, Y lob, B dribble move or steal, RB crossover, LB spin, RT sprint, LT stance, D-pad switch player, Back camera, Start pause.</p></div>`, overGame);
    const st = {};
    this.bindSegs(st, k => {
      const v = st[k];
      if (k === 'quality') { s.quality = v; this.game.applyGraphics(); }
      else if (k === 'camera') { s.camera = v; this.game.renderer.rig.setMode(v); }
      else { s[k] = v === '1' || v === 1; if (k === 'dynamicResolution') this.game.applyGraphics(); }
      this.game.persist();
    });
    for (const k of ['master', 'sfx', 'crowd', 'music']) this.root.querySelector(`#v_${k}`).addEventListener('input', e => { s.volume[k] = +e.target.value; this.root.querySelector(`#vv_${k}`).textContent = Math.round(s.volume[k] * 100) + '%'; this.game.audio.setVolumes(s.volume); this.game.persist(); });
    this.root.querySelector('#camS').addEventListener('input', e => { s.cameraSmooth = +e.target.value; this.root.querySelector('#camSv').textContent = s.cameraSmooth; this.game.renderer.rig.smooth = s.cameraSmooth; this.game.persist(); });
    this.root.querySelectorAll('[data-bind]').forEach(btn => btn.addEventListener('click', () => {
      btn.classList.add('listening'); btn.textContent = 'Press a key…';
      this.game.input.captureNext(code => {
        const act = btn.dataset.bind;
        if (code !== 'Escape' || act === 'pause') {
          // move the key away from any action that used it
          for (const [a, codes] of Object.entries(b)) if (a !== act && codes[0] === code) b[a][0] = b[act][0];
          b[act] = [code, ...(b[act].slice(1).filter(c => c !== code))];
          this.game.input.setBindings(b); this.game.persist();
        }
        this.settings(back, overGame);
      });
    }));
    this.on('[data-act="resetKeys"]', () => { this.game.save.bindings = JSON.parse(JSON.stringify(DEFAULT_BINDINGS)); this.game.input.setBindings(this.game.save.bindings); this.game.persist(); this.settings(back, overGame); });
    this.on('[data-act="back"]', back);
  }

  pause() {
    const m = this.game.match, kind = this.game.matchCfg?.kind;
    this.open(`<div class="pause-box">
      <h2 class="title">Paused</h2>
      <p class="sub">${kind === 'drill' ? 'Workout' : m.mode === 'practice' ? 'Practice gym' : `${esc(m.teams[0].info.abbr)} ${m.teams[0].score} - ${m.teams[1].score} ${esc(m.teams[1].info.abbr)}`}</p>
      <nav class="menu-list">
        <button class="mi primary" data-act="resume" data-focus><span>Resume</span></button>
        ${kind === 'career' || kind === 'drill' ? '' : '<button class="mi" data-act="restart"><span>Restart</span></button>'}
        ${kind === 'drill' ? '' : `<button class="mi" data-act="box" ${m.mode === 'practice' ? 'disabled' : ''}><span>Box score</span></button>`}
        <button class="mi" data-act="settings"><span>Settings & controls</span></button>
        <button class="mi" data-act="fs"><span>Fullscreen</span></button>
        <button class="mi" data-act="quit"><span>${kind === 'career' ? 'Leave game' : kind === 'drill' ? 'End workout' : 'Quit to menu'}</span>${kind === 'career' ? '<span class="tag">Counts as a loss</span>' : kind === 'drill' ? '<span class="tag">Scores what you did</span>' : ''}</button>
      </nav></div>`, true);
    this.on('[data-act="resume"]', () => this.game.resume());
    this.on('[data-act="restart"]', () => this.game.restart());
    this.on('[data-act="box"]', () => this.boxScore(() => this.pause()));
    this.on('[data-act="settings"]', () => this.settings(() => this.pause(), true));
    this.on('[data-act="fs"]', () => this.game.toggleFullscreen());
    this.on('[data-act="quit"]', () => this.game.quitToMenu());
  }

  boxTable(m, t) {
    const rows = this.game.box(t);
    const cols = ['MIN', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'TO', 'PF', 'FG', '3PT', 'FT'];
    return `<table class="box-score"><thead><tr><th>${esc(m.teams[t].info.city)} ${esc(m.teams[t].info.name)}</th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(p => `<tr class="${p.user ? 'me' : ''}"><td>${esc(p.name)} <span style="color:var(--faint)">${p.pos}</span></td><td>${Math.round(p.sec / 60)}</td><td>${p.pts}</td><td>${p.reb}</td><td>${p.ast}</td><td>${p.stl}</td><td>${p.blk}</td><td>${p.tov}</td><td>${p.pf}</td><td>${p.fgm}-${p.fga}</td><td>${p.tpm}-${p.tpa}</td><td>${p.ftm}-${p.fta}</td></tr>`).join('')}</tbody></table>`;
  }
  boxScore(back) {
    const m = this.game.match;
    this.open(`<button class="btn back" data-act="back" data-focus>‹ Back</button><h2 class="title">Box score</h2>
      <div class="field" style="overflow-x:auto">${this.boxTable(m, 0)}</div><div class="field" style="overflow-x:auto;margin-top:14px">${this.boxTable(m, 1)}</div>`, true);
    this.on('[data-act="back"]', back);
  }

  final(summary) {
    const m = this.game.match, [a, b] = m.teams;
    const won = m.winner === m.userTeam;
    this.open(`
      <h2 class="title">${won ? 'Victory' : 'Final'}</h2>
      <div class="final-head">
        <div class="final-score"><span style="color:${a.info.primary}">${esc(a.info.abbr)}</span> ${a.score} – ${b.score} <span style="color:${b.info.primary}">${esc(b.info.abbr)}</span></div>
        <div><div class="sub" style="margin:0">Teammate grade</div><div class="grade-big">${letter(m.grade.score)}</div></div>
      </div>
      <p class="sub">Player of the game: <b style="color:var(--ink)">${esc(summary.potg.name)}</b> (${summary.potg.pts} PTS, ${summary.potg.reb} REB, ${summary.potg.ast} AST). ${summary.recordNote}</p>
      <div class="field" style="overflow-x:auto">${this.boxTable(m, 0)}</div>
      <div class="field" style="overflow-x:auto;margin-top:14px">${this.boxTable(m, 1)}</div>
      <div class="actions"><button class="btn" data-act="menu">Main menu</button><button class="btn go" data-act="again" data-focus>Play again ›</button></div>`, true);
    this.on('[data-act="menu"]', () => this.game.quitToMenu());
    this.on('[data-act="again"]', () => this.game.restart());
  }
}

installCareerUI(Menus);
