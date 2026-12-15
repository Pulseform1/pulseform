// My Journey screens: create your player, the career hub (this week's workouts and game, attributes, season, news),
// workout and game results, and the big decisions (college offers, declaring for the draft, draft night).
import { POSITIONS, POSITION_ORDER, ATTRIBUTES } from '../data/attributes.js';
import { teamById } from '../data/teams.js';
import { DIFFICULTY } from '../sim/match.js';
import { STAGES, DRILLS, WORKOUTS_PER_WEEK, ovr, yearLabel, stageCap, nextGame, draftProjection, attrName, canDunkNow } from '../career/career.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SKINS = ['#f1c9a5', '#e0ac7e', '#c68a5d', '#a26a42', '#7d4e2d', '#5a3720', '#3f2616'];
const HAIRS = [['buzz', 'Buzz'], ['short', 'Short'], ['fade', 'Fade'], ['afro', 'Afro'], ['curly', 'Curly'], ['twists', 'Twists'], ['braids', 'Braids'], ['bald', 'Bald']];
const HAIR_COLORS = ['#141010', '#2b1d14', '#4a3020', '#7a5230', '#c9a15a', '#9c3b1b', '#d9d9d9'];
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const avg = (v, gp) => gp ? (v / gp).toFixed(1) : '0.0';
const teamTag = t => `<span class="tteam"><span class="swatch" style="background:${t.primary}"></span><span class="swatch" style="background:${t.secondary}"></span>${esc(t.city)} ${esc(t.name)}</span>`;
const upsList = ups => { const e = Object.entries(ups || {}); return e.length ? `<div class="ups">${e.map(([k, v]) => `<span>+${v} ${esc(attrName(k))}</span>`).join('')}</div>` : '<p class="sub" style="margin:8px 0 0">No rating went up this time, but the progress is saved: it adds up.</p>'; };

export function installCareerUI(Menus) {
  const P = Menus.prototype;

  P.newJourney = function () {
    const has = this.game.save.career;
    if (has) {
      this.open(`<button class="btn back" data-act="back">‹ Back</button><h2 class="title">Start a new journey?</h2>
        <p class="sub">You already have a career: ${esc(has.player.name)}, ${esc(STAGES[has.stage].label)} ${esc(yearLabel(has))}, ${ovr(has)} overall. Starting over replaces it.</p>
        <div class="actions" style="justify-content:flex-start"><button class="btn go" data-act="cont" data-focus>Continue my career</button><button class="btn" data-act="new">Start over</button></div>`);
      this.on('[data-act="back"]', () => this.main());
      this.on('[data-act="cont"]', () => this.hub());
      this.on('[data-act="new"]', () => this.createPlayer());
      return;
    }
    this.createPlayer();
  };

  P.createPlayer = function () {
    const st = { name: '', number: 23, position: 'SG', height: 1.94, skin: SKINS[3], hair: 'fade', hairColor: HAIR_COLORS[0], headband: false, sleeve: false };
    const sw = (k, list) => `<div class="seg swatches" data-sw="${k}">${list.map(c => `<button type="button" data-v="${c}" aria-label="${c}" aria-pressed="${c === st[k]}" style="background:${c}"></button>`).join('')}</div>`;
    this.open(`
      <button class="btn back" data-act="back">‹ Back</button>
      <h2 class="title">My Journey</h2>
      <p class="sub">Every legend starts somewhere. You start as an unknown freshman at Lincoln Heights High. Train in the gym, play your games, earn your recruiting stars, pick a college from the offers you earn, and get drafted. There are no shortcuts: the road goes high school, college, then the pros.</p>
      <div class="setup">
        <div class="field"><label for="cName">Name</label><input id="cName" class="txt" maxlength="22" placeholder="Your player's name" autocomplete="off"></div>
        <div class="field"><label for="cNum">Jersey number</label><input id="cNum" class="txt" type="number" min="0" max="99" value="23"></div>
        <div class="field"><span class="lbl">Position</span>${this.seg('position', POSITION_ORDER.map(p => [p, p]), st.position)}<div class="preview-row" id="cPosInfo"></div></div>
        <div class="field"><label for="cHeight">Height <span id="cHv"></span></label><input type="range" id="cHeight" step="0.01"></div>
        <div class="field"><span class="lbl">Skin tone</span>${sw('skin', SKINS)}</div>
        <div class="field"><span class="lbl">Hair</span>${this.seg('hair', HAIRS, st.hair)}</div>
        <div class="field"><span class="lbl">Hair color</span>${sw('hairColor', HAIR_COLORS)}</div>
        <div class="field"><span class="lbl">Accessories</span>${this.seg('headband', [['0', 'No headband'], ['1', 'Headband']], '0')}<div style="height:8px"></div>${this.seg('sleeve', [['0', 'No sleeve'], ['1', 'Arm sleeve']], '0')}</div>
      </div>
      <p class="note">Taller players rebound, block and finish better but are slower; dunking needs height, vertical jump and dunk rating, so most players have to earn it in the gym.</p>
      <div class="actions"><button class="btn go" data-act="start" data-focus>Start my journey ›</button></div>`);
    const h = this.root.querySelector('#cHeight');
    const updPos = () => {
      const [a, b] = POSITIONS[st.position].height;
      h.min = (a - 0.05).toFixed(2); h.max = (b + 0.05).toFixed(2);
      if (st.height < +h.min || st.height > +h.max) st.height = +((a + b) / 2).toFixed(2);
      h.value = st.height; this.root.querySelector('#cHv').textContent = `${Math.round(st.height * 100)} cm (${Math.floor(st.height / 0.3048)}'${Math.round((st.height / 0.0254) % 12)}")`;
      this.root.querySelector('#cPosInfo').textContent = POSITIONS[st.position].name + ({ PG: ': handles and passes the best.', SG: ': the purest shooter.', SF: ': does a bit of everything.', PF: ': strong, rebounds and finishes.', C: ': protects the rim, owns the glass.' }[st.position]);
    };
    h.addEventListener('input', () => { st.height = +h.value; updPos(); });
    this.bindSegs(st, k => { if (k === 'position') updPos(); });
    this.root.querySelectorAll('[data-sw]').forEach(seg => seg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); st[seg.dataset.sw] = b.dataset.v;
    })));
    updPos();
    this.root.querySelector('#cName').focus();
    this.on('[data-act="back"]', () => this.main());
    this.on('[data-act="start"]', () => {
      const name = this.root.querySelector('#cName').value.trim().replace(/[<>]/g, '');
      if (!name) { this.root.querySelector('#cName').focus(); this.root.querySelector('#cName').placeholder = 'Give your player a name first'; return; }
      st.name = name; st.number = +this.root.querySelector('#cNum').value || 0;
      st.headband = st.headband === 1 || st.headband === '1'; st.sleeve = st.sleeve === 1 || st.sleeve === '1';
      this.game.newCareer(st);
    });
  };

  P.hub = function (flash) {
    const g = this.game, c = g.save.career; if (!c) { this.createPlayer(); return; }
    const team = teamById(c.team), S = STAGES[c.stage], next = nextGame(c), o = ovr(c), cap = stageCap(c);
    const seas = c.season;
    const scout = c.stage === 'highschool' ? `<b>${stars(c.stars || 0)}</b><span>Recruiting (updates after each season)</span>`
      : c.stage === 'college' ? `<b>${esc(draftProjection(c).label)}</b><span>Draft projection</span>` : `<b>#${c.draft?.pick ?? '-'}</b><span>Draft pick (${esc(teamById(c.draft?.team || c.team).name)})</span>`;
    const pending = c.pending;
    let weekCard;
    if (pending) weekCard = this.pendingCard(c);
    else weekCard = `
      <div class="side-card week">
        <h3>Week ${c.week + 1} of ${c.schedule.length} · ${esc(yearLabel(c))} season</h3>
        <div class="energy" aria-label="${c.energy} workouts left">${Array.from({ length: WORKOUTS_PER_WEEK }, (_, i) => `<i class="${i < c.energy ? 'on' : ''}"></i>`).join('')}<span>${c.energy} workout${c.energy === 1 ? '' : 's'} left before the game</span></div>
        <div class="nextgame"><div><div class="sub" style="margin:0">${next.label ? esc(next.label) + ' · ' : ''}${next.home ? 'Home' : 'Away'}</div><div class="vs">vs ${teamTag(teamById(next.opp))}</div></div></div>
        <div class="actions" style="justify-content:flex-start;margin-top:12px"><button class="btn go" data-act="play" ${c.energy > 0 ? '' : 'data-focus'}>Play game ›</button><button class="btn" data-act="sim" title="The game is simulated with your player on AI: half the progress">Sim game</button></div>
        <p class="note" style="margin-top:10px">Workouts you don't use are lost when the game is played. A simulated game gives half the progress.</p>
      </div>`;
    const drills = Object.entries(DRILLS).map(([k, d]) => `<button class="drill" data-drill="${k}" ${!c.energy || pending ? 'disabled' : ''}><b>${esc(d.label)}</b><span>${esc(Object.keys(d.trains).map(attrName).join(' · '))}</span></button>`).join('');
    const bars = ATTRIBUTES.map(([k, l]) => { const v = c.player.attrs[k], pr = Math.min(0.99, c.progress[k] || 0); return `<div class="abar"><span>${esc(l)}</span><b>${v}</b><i><em style="width:${(v - 25) / 74 * 100}%"></em><u style="left:${(v - 25) / 74 * 100}%;width:${pr / 74 * 100}%"></u><s style="left:${(cap - 25) / 74 * 100}%"></s></i></div>`; }).join('');
    this.open(`
      <button class="btn back" data-act="menu">‹ Main menu</button>
      <div class="career-head" style="--tc:${team.primary}">
        <div class="jersey"><span>${esc(c.player.number)}</span></div>
        <div><h2 class="title" style="margin:0">${esc(c.player.name)}</h2>
          <div class="sub" style="margin:4px 0 0">${esc(POSITIONS[c.player.position].name)} · ${Math.round(c.player.height * 100)} cm · ${teamTag(team)} · ${esc(S.label)} ${esc(yearLabel(c))}</div></div>
        <div class="ovr"><b>${o}</b><span>OVR</span></div>
      </div>
      <div class="road">${['highschool', 'college', 'pro'].map(s => `<div class="${s === c.stage ? 'here' : (['highschool', 'college', 'pro'].indexOf(s) < ['highschool', 'college', 'pro'].indexOf(c.stage) ? 'done' : '')}"><b>${esc(STAGES[s].label)}</b><span>${s === 'pro' ? 'The league' : s === 'college' ? 'Offers, then the draft' : '4 seasons, recruiting stars'}</span></div>`).join('')}</div>
      ${flash ? `<div class="flash">${flash}</div>` : ''}
      <div class="hub-grid">
        <div class="hub-col">
          ${weekCard}
          <div class="side-card"><h3>The gym</h3><p style="margin:0 0 10px">Each workout uses one of this week's ${WORKOUTS_PER_WEEK} slots. Better scores mean bigger gains; ratings rise more slowly as they near the ${esc(S.label.toLowerCase())} ceiling of ${cap}.</p><div class="drills">${drills}</div></div>
          <div class="side-card"><h3>Game settings</h3><div class="setup" style="grid-template-columns:1fr 1fr"><div><span class="lbl">Period length</span>${this.seg('minutes', [[2, '2 min'], [3, '3 min'], [5, '5 min'], [8, '8 min']], c.settings.minutes)}</div><div><span class="lbl">Difficulty</span>${this.seg('difficulty', Object.values(DIFFICULTY).map(d => [d.id, d.label]), c.settings.difficulty)}</div></div></div>
        </div>
        <div class="hub-col">
          <div class="side-card"><h3>Status</h3><div class="kv">${scout}<b>${seas.w}-${seas.l}</b><span>This season</span><b>${avg(seas.pts, seas.gp)} / ${avg(seas.reb, seas.gp)} / ${avg(seas.ast, seas.gp)}</b><span>Points / rebounds / assists per game</span><b>${c.career.gp}</b><span>Career games (${c.career.pts} points)</span><b>${canDunkNow(c) ? 'Yes' : 'Not yet'}</b><span>Can dunk</span></div></div>
          <div class="side-card"><h3>Attributes <span class="capnote">ceiling ${cap} at this level</span></h3><div class="bars">${bars}</div></div>
          <div class="side-card"><h3>News</h3><div class="news">${c.news.slice(0, 6).map(n => `<p>${esc(n.text)}</p>`).join('')}</div></div>
        </div>
      </div>`, false, false);
    this.root.classList.add('career');
    const set = {};
    this.bindSegs(set, k => { c.settings[k] = set[k]; g.persist(); });
    this.on('[data-act="menu"]', () => this.main());
    this.on('[data-act="play"]', () => g.startCareerGame());
    this.on('[data-act="sim"]', () => g.simCareerGame());
    this.root.querySelectorAll('[data-drill]').forEach(b => b.addEventListener('click', () => { g.audio.unlock(); g.audio.play('click'); g.startDrill(b.dataset.drill); }));
    this.bindPending(c);
  };

  P.pendingCard = function (c) {
    const p = c.pending, seas = c.seasons[c.seasons.length - 1];
    const recap = seas ? `<p>${esc(STAGES[seas.stage].label)} ${esc(seas.stage === 'pro' ? 'season ' + seas.year : STAGES[seas.stage].yearNames[seas.year - 1])} done: ${seas.line.w}-${seas.line.l}, ${avg(seas.line.pts, seas.line.gp)} points per game, ${seas.ovr} overall.</p>` : '';
    switch (p.type) {
      case 'nextYear': return `<div class="side-card week"><h3>Season over</h3>${recap}<div class="actions" style="justify-content:flex-start"><button class="btn go" data-pend="next" data-focus>Start next season ›</button></div></div>`;
      case 'college': return `<div class="side-card week"><h3>Signing day</h3>${recap}<p>You're a <b>${stars(c.stars)}</b> recruit. Pick your college from the offers you earned:</p>
        <div class="offers">${c.offers.map(id => { const t = teamById(id); return `<button class="offer" data-pend="${id}">${teamTag(t)}<span>Program rating ${t.rating}</span></button>`; }).join('')}</div>
        <p class="note">Better programs only offer to better prospects. You can't skip college: the draft comes after.</p></div>`;
      case 'declare': return `<div class="side-card week"><h3>The draft is calling</h3>${recap}<p>Scouts have you as a <b>${esc(p.projection.label)}</b>. Declare now, or stay another year to improve your stock.</p>
        <div class="actions" style="justify-content:flex-start"><button class="btn go" data-pend="declare">Declare for the draft ›</button><button class="btn" data-pend="stay">Stay in college</button></div></div>`;
      case 'draft': return `<div class="side-card week"><h3>Senior season done</h3>${recap}<p>Your college eligibility is over. Time for the draft.</p><div class="actions" style="justify-content:flex-start"><button class="btn go" data-pend="draft" data-focus>Go to draft night ›</button></div></div>`;
      case 'draftNight': return `<div class="side-card week"><h3>Draft night</h3><p>The commissioner steps to the podium…</p><div class="actions" style="justify-content:flex-start"><button class="btn go" data-pend="night" data-focus>Watch the pick ›</button></div></div>`;
    }
    return '';
  };
  P.bindPending = function (c) {
    const g = this.game;
    this.root.querySelectorAll('[data-pend]').forEach(b => b.addEventListener('click', () => {
      g.audio.play('click');
      const v = b.dataset.pend;
      if (v === 'night') { this.draftNight(); return; }
      g.careerDecision(v === 'next' ? null : v === 'stay' ? 'stay' : v);
    }));
  };

  P.draftNight = function () {
    const c = this.game.save.career, d = c.draft, t = teamById(d.team);
    this.open(`<div class="draft">
      <div class="sub" style="margin:0">Draft night</div>
      <div class="pick">With pick number <b>${d.pick}</b>…</div>
      <div class="reveal" style="--tc:${t.primary}"><div class="r-team">the ${esc(t.city)} ${esc(t.name)}</div><div class="r-sel">select</div><div class="r-name">${esc(c.player.name)}</div><div class="sub">${esc(POSITIONS[c.player.position].name)} · ${esc(teamById(d.from).city)} ${esc(teamById(d.from).name)}</div></div>
      <div class="actions" style="justify-content:center"><button class="btn go" data-act="go" data-focus>Start your pro career ›</button></div></div>`);
    this.game.audio.play('cheer', { level: 1 });
    this.on('[data-act="go"]', () => this.game.careerDraftDone());
  };

  P.workoutResult = function (r) {
    const d = DRILLS[r.kind], pct = Math.round(r.score * 100);
    this.open(`<div class="pause-box" style="max-width:640px">
      <h2 class="title">${esc(d.label)}</h2>
      <p class="sub">Workout score: <b style="color:var(--ink)">${pct}%</b>${r.detail ? ' · ' + esc(r.detail) : ''}</p>
      ${upsList(r.ups)}
      <p class="sub" style="margin-top:12px">Overall ${r.ovrBefore}${r.ovrAfter !== r.ovrBefore ? ` → <b style="color:var(--good)">${r.ovrAfter}</b>` : ''}</p>
      <div class="actions" style="justify-content:flex-start"><button class="btn go" data-act="hub" data-focus>Back to the hub ›</button></div></div>`, true);
    this.on('[data-act="hub"]', () => this.game.goHub());
  };
  P.gameResult = function (r) {
    const L = r.line, opp = teamById(r.opp);
    this.open(`<div class="pause-box" style="max-width:720px">
      <h2 class="title">${r.won ? 'Win' : 'Loss'} vs ${esc(opp.name)}</h2>
      <p class="sub">${L.myScore}-${L.oppScore}${r.label ? ' · ' + esc(r.label) : ''}${r.sim ? ' · simulated (half progress)' : ''}</p>
      <div class="kv" style="margin:8px 0 14px"><b>${L.pts} PTS · ${L.reb} REB · ${L.ast} AST · ${L.stl} STL · ${L.blk} BLK</b><span>${L.fgm}-${L.fga} FG, ${L.tpm}-${L.tpa} 3PT, ${L.ftm}-${L.fta} FT${L.grade ? ` · grade ${esc(L.grade)}` : ''}</span></div>
      ${upsList(r.ups)}
      <p class="sub" style="margin-top:12px">Overall ${r.ovrBefore}${r.ovrAfter !== r.ovrBefore ? ` → <b style="color:var(--good)">${r.ovrAfter}</b>` : ''}</p>
      <div class="actions" style="justify-content:flex-start"><button class="btn go" data-act="hub" data-focus>${r.seasonOver ? 'Season wrap-up ›' : 'Back to the hub ›'}</button></div></div>`, true);
    this.on('[data-act="hub"]', () => this.game.goHub());
  };
}
