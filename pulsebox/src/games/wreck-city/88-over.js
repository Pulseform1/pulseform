  /* ---------- the game-over card: title, the Mayhem score and best, a few run stats, XP, and four buttons ---------- */
  // The kit's own game-over card stays in the page (its ids are what the buttons press: #bAgain, #bOther, #bMenu),
  // but everything in it is hidden and this card is drawn on top, in the menus' look (84-home.js).
  const OI = {
    inf: '<svg viewBox="0 0 40 22"><path d="M11 3C5 3 2 7 2 11s3 8 9 8c7 0 11-16 18-16 6 0 9 4 9 8s-3 8-9 8c-7 0-11-16-18-16z" fill="none" stroke="#14161c" stroke-width="7"/><path d="M11 3C5 3 2 7 2 11s3 8 9 8c7 0 11-16 18-16 6 0 9 4 9 8s-3 8-9 8c-7 0-11-16-18-16z" fill="none" stroke="#fff" stroke-width="3.6"/></svg>',
    town: '<svg viewBox="0 0 24 24"><path d="M2 22V10h5V5h7v6h3V7h5v15z" fill="#fff" stroke="#14161c" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    crown: '<svg viewBox="0 0 24 24"><path d="M2 8l5 4 5-8 5 8 5-4-2.4 12H4.4z" fill="#0e1014"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M2 12L12 3l10 9h-3v9h-5v-6h-4v6H5v-9z" fill="#fff" stroke="#14161c" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  };
  const OVER_CSS = `
#sOver.wco{padding:calc(10px + env(safe-area-inset-top)) 12px calc(10px + env(safe-area-inset-bottom));background:rgba(10,11,15,.72)}
#sOver.wco .card>:not(#wcOver){display:none!important}
#sOver.wco .card{width:min(430px,100%);max-width:none;max-height:100%;overflow:auto;scrollbar-width:none;padding:14px 16px 16px!important;border-radius:var(--u-r4);background:var(--u-bg1)!important;border:var(--u-bd);box-shadow:var(--u-sh3);backdrop-filter:none;animation:uIn .3s cubic-bezier(.2,.9,.3,1)}
#wcOver{display:flex;flex-direction:column;gap:clamp(8px,1.5vh,12px);text-align:center;color:#fff;font-family:var(--u-fb)}
#wcOver svg{display:block}
.wo-head{display:flex;flex-direction:column;align-items:center;gap:6px}
.wo-title{display:block;font:400 clamp(48px,8.6vh,68px)/.95 var(--u-fh);color:var(--u-red);-webkit-text-stroke:7px var(--u-ink);paint-order:stroke fill;text-shadow:0 5px 0 var(--u-ink);transform:rotate(-2deg);letter-spacing:.02em;white-space:nowrap;animation:woDrop .5s cubic-bezier(.2,1.5,.4,1)}
.wo-title.gold{color:var(--u-gold)}.wo-title.white{color:#fff}
.wo-title.long{font-size:clamp(34px,6.4vh,52px)}
.wo-mode{font:400 var(--u-f1)/1 var(--u-fh);letter-spacing:.08em;padding:5px 10px;border-radius:999px;background:var(--c);color:#fff;border:2px solid var(--u-ink)}
.wo-sub{font:700 var(--u-f2)/1.35 var(--u-fb);color:var(--u-sub)}
.wo-score{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:8px 8px 10px;background:var(--u-bg2);border:var(--u-bd);border-radius:var(--u-r3);overflow:hidden}
.wo-lab{font:400 var(--u-f2)/1 var(--u-fh);letter-spacing:.12em;color:var(--u-sub);text-transform:uppercase}
.wo-score>b{font:400 clamp(46px,8.4vh,64px)/1 var(--u-fh);font-weight:400;-webkit-text-stroke:6px var(--u-ink);paint-order:stroke fill;font-variant-numeric:tabular-nums;transition:color .3s}
.wo-score.nb>b{color:var(--u-gold)}
.wo-best{display:flex;align-items:center;gap:6px;font:400 var(--u-f3)/1 var(--u-fh);color:var(--u-sub)}.wo-best svg{width:18px;height:18px}.wo-best b{font-weight:400;color:#fff}
.wo-rec{position:relative;display:none;align-items:center;gap:8px;padding:5px 16px;border:var(--u-bd);border-radius:999px;background:var(--u-gold);color:var(--u-ink);font:400 var(--u-f4)/1 var(--u-fh);box-shadow:var(--u-sh1);overflow:hidden}
.wo-rec svg{width:20px;height:20px}
.wo-score.nb .wo-best{display:none}.wo-score.nb .wo-rec{display:inline-flex;animation:woRec .6s cubic-bezier(.2,1.7,.4,1)}
.wo-rec::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.75) 50%,transparent 65%);transform:translateX(-120%);animation:woShine 2.6s ease-in-out .6s infinite}
.wo-spark{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px;border-radius:2px;background:var(--u-gold);pointer-events:none;animation:woSpark .8s ease-out forwards}
.wo-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.wo-stats>div{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 4px;background:var(--u-bg2);border:var(--u-bd);border-radius:var(--u-r2)}
.wo-stats small{font:400 var(--u-f1)/1 var(--u-fh);letter-spacing:.08em;color:var(--u-sub)}
.wo-stats b{font:400 clamp(20px,3.4vh,26px)/1 var(--u-fh);font-weight:400;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap}
.wo-stats .cash b{color:var(--u-gold)}
.wo-stats i{position:absolute;top:-8px;right:-4px;font:400 10px/1 var(--u-fh);font-style:normal;padding:3px 6px;border-radius:999px;background:var(--u-gold);color:var(--u-ink);border:2px solid var(--u-ink)}
.wo-xp{position:relative;display:flex;align-items:center;gap:10px}
.wo-up{position:absolute;left:50%;top:-11px;transform:translateX(-50%);display:none;padding:3px 9px;border-radius:999px;background:var(--u-gold);color:var(--u-ink);border:2px solid var(--u-ink);font:400 11px/1 var(--u-fh);letter-spacing:.06em;white-space:nowrap}
.wo-xp.up .wo-up{display:block;animation:woUpPop .5s cubic-bezier(.2,1.7,.4,1)}
@keyframes woUpPop{0%{transform:translateX(-50%) scale(.3);opacity:0}100%{transform:translateX(-50%);opacity:1}}
.wo-lv{flex:none;min-width:52px;padding:5px 8px;border-radius:var(--u-r1);background:var(--u-bg3);border:2px solid var(--u-ink);font:400 var(--u-f2)/1 var(--u-fh)}
.wo-lv.up{background:var(--u-gold);color:var(--u-ink);animation:woRec .5s cubic-bezier(.2,1.7,.4,1)}
.wo-xb{flex:1;height:12px;border-radius:6px;background:var(--u-ink);overflow:hidden;border:2px solid var(--u-ink)}
.wo-xb u{display:block;height:100%;width:0;border-radius:4px;background:#8fd0ff;transition:width .7s cubic-bezier(.3,.7,.3,1)}
.wo-xn{flex:none;font:400 var(--u-f3)/1 var(--u-fh);color:#8fd0ff;white-space:nowrap}
.wo-btns{display:flex;flex-direction:column;gap:10px;margin-top:2px}
#wcOver button{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;border:var(--u-bd);font-family:var(--u-fh);cursor:pointer;color:#fff;-webkit-text-stroke:3px var(--u-ink);paint-order:stroke fill}
#wcOver button:active{box-shadow:0 1px 0 var(--u-ink)!important}
.wo-again{font-size:clamp(26px,4.4vh,34px);padding:clamp(8px,1.4vh,12px);border-radius:var(--u-r3);background:var(--u-gold);color:var(--u-ink)!important;-webkit-text-stroke:0!important;box-shadow:var(--u-sh2),inset 0 -4px 0 rgba(0,0,0,.14)}
.wo-again svg{font-size:.8em}
.wo-other{font-size:clamp(20px,3.2vh,24px);padding:clamp(6px,1vh,9px);border-radius:var(--u-r3);background:var(--u-green);box-shadow:var(--u-sh2),inset 0 -4px 0 rgba(0,0,0,.18)}
.wo-other.z{background:var(--u-red)}
.wo-other svg{width:34px}.wo-other.z svg{width:24px}
.wo-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#wcOver .wo-row button{position:relative;font-size:clamp(16px,2.6vh,19px);padding:9px 4px;border-radius:var(--u-r2);background:var(--u-bg3);box-shadow:var(--u-sh1);gap:7px}
.wo-row svg{width:22px;height:22px;font-size:22px}
.wo-row i{position:absolute;right:-6px;top:-8px;min-width:22px;height:22px;border-radius:11px;background:var(--u-red);border:2px solid var(--u-ink);font:400 13px/18px var(--u-fh);font-style:normal;-webkit-text-stroke:0;color:#fff;padding:0 4px}
@keyframes woDrop{from{transform:scale(1.7) rotate(-2deg);opacity:0}}
@keyframes woRec{0%{transform:scale(.3);opacity:0}100%{transform:none;opacity:1}}
@keyframes woShine{0%,60%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
@keyframes woSpark{to{transform:translate(var(--x),var(--y)) rotate(200deg) scale(.4);opacity:0}}
@media (max-width:360px){#wcOver .wo-row button{font-size:15px;gap:5px}.wo-row svg{width:18px;height:18px}}
@media (max-height:700px) and (orientation:portrait){#sOver.wco .card{padding:10px 14px 14px!important}#wcOver{gap:8px}.wo-title{font-size:48px}.wo-score{padding:6px 8px 8px}.wo-score>b{font-size:48px}.wo-btns{gap:8px}}
@media (orientation:landscape) and (max-height:560px){
 #sOver.wco .card{width:min(780px,100%);padding:10px 16px 12px!important}
 #wcOver{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto auto 1fr;column-gap:16px;row-gap:8px;align-items:start}
 .wo-head{grid-column:1;grid-row:1}.wo-score{grid-column:1;grid-row:2/4}.wo-stats{grid-column:2;grid-row:1}.wo-xp{grid-column:2;grid-row:2}.wo-btns{grid-column:2;grid-row:3;gap:7px}
 .wo-title{font-size:clamp(32px,10vh,46px)}.wo-score>b{font-size:clamp(38px,12vh,54px)}
 .wo-again{font-size:24px;padding:6px}.wo-other{font-size:19px;padding:4px}#wcOver .wo-row button{padding:6px 4px}
}
@media (orientation:landscape) and (max-height:380px){.wo-sub{display:none}.wo-stats b{font-size:19px}.wo-stats>div{padding:5px 4px}}
`;
  let overShown = null;
  function overInit() {
    const card = $id('sOver') && $id('sOver').querySelector('.card'); if (!card || $id('wcOver')) return;
    const st = document.createElement('style'); st.textContent = OVER_CSS; document.head.appendChild(st);
    card.insertAdjacentHTML('afterbegin', `<div id="wcOver">
      <div class="wo-head"><span class="wo-title" id="woTitle">WASTED</span><span class="wo-mode" id="woMode"></span><div class="wo-sub" id="woSub" hidden></div></div>
      <div class="wo-score" id="woScoreW"><span class="wo-lab" id="woLab">Mayhem</span><b id="woScore">0</b>
        <span class="wo-best" id="woBestW">${IC('crown')}<span id="woBestL">BEST</span> <b id="woBest">0</b></span>
        <span class="wo-rec" id="woRec">${OI.crown}NEW RECORD!${OI.crown}</span></div>
      <div class="wo-stats" id="woTiles"></div>
      <div class="wo-xp"><span class="wo-up" id="woUp">LEVEL UP!</span><span class="wo-lv" id="woLv">LV 1</span><span class="wo-xb"><u id="woXb"></u></span><span class="wo-xn" id="woXp">+0 XP</span></div>
      <div class="wo-btns"><button class="wo-again" id="woAgain">${IC('play')}<span id="woAgainT">PLAY AGAIN</span></button>
        <button class="wo-other" id="woOther"><span id="woOtherI"></span><span id="woOtherT"></span></button>
        <div class="wo-row"><button data-o="menu">${OI.home}MAIN MENU</button><button data-o="shop">${IC('cart')}SHOP<i id="woShopB" hidden>!</i></button></div></div>
    </div>`);
    $id('sOver').classList.add('wco');
    $id('woAgain').onclick = () => $id('bAgain').click();
    $id('woOther').onclick = () => $id('bOther').click();
    card.querySelector('.wo-row').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const o = b.dataset.o;
      if (o === 'menu') { SFX('uiback'); $id('bMenu').click(); } else if (o === 'shop') openShopUI('guns', 'sOver');
    };
  }
  // count a number up for a little payoff (eased, short, and instant with reduced motion)
  function overCount(el, to, pre, dur, done) {
    const t0 = performance.now(), fin = () => { el.textContent = pre + full(to); done && done(); };
    if (reduced() || to <= 0) { fin(); return; }
    const go = () => { const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = pre + full(Math.round(to * e)); if (k < 1 && K.state === 'over') requestAnimationFrame(go); else fin(); };
    go();
  }
  const full = n => Math.floor(n).toLocaleString('en-US');
  function canShop() {
    if (!S) return false;
    if (WEAPONS.some(w => !S.owned.includes(w.id) && w.price > 0 && w.price <= S.cash)) return true;
    return UPGRADES.some(u => { const n = S.up[u.id] || 0; return n < u.prices.length && u.prices[n] <= S.cash; });
  }
  // the XP bar fills from where the run started to where it ended, rolling over on a level-up
  function overXP() {
    const x0 = isFinite(GS.xp0) ? GS.xp0 : S.xp, gain = Math.max(0, S.xp - x0), a = levelOf(x0), b = levelOf(S.xp);
    const lv = $id('woLv'), bar = $id('woXb'), set = (w, anim) => { bar.style.transition = anim ? '' : 'none'; bar.style.width = (w * 100).toFixed(1) + '%'; if (!anim) void bar.offsetWidth; };
    const row = lv.parentElement; row.classList.remove('up'); lv.textContent = 'LV ' + a.L; lv.classList.remove('up'); $id('woXp').textContent = '+' + full(gain) + ' XP';
    set(a.into / a.need, false);
    if (reduced()) { set(b.into / b.need, false); lv.textContent = 'LV ' + b.L; lv.classList.toggle('up', b.L > a.L); row.classList.toggle('up', b.L > a.L); return; }
    setTimeout(() => {
      if (b.L > a.L) { set(1, true); setTimeout(() => { lv.textContent = 'LV ' + b.L; lv.classList.add('up'); row.classList.add('up'); SFX('levelup'); set(0, false); set(b.into / b.need, true); }, 720); }
      else set(b.into / b.need, true);
    }, 500);
  }
  // NEW RECORD: the gold banner pops in with a burst of sparks
  function overRecord() {
    const w = $id('woScoreW'); w.classList.add('nb'); if (reduced()) return;
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('i'), a = i / 14 * TAU, d = 70 + Math.random() * 60; s.className = 'wo-spark';
      s.style.cssText = `--x:${(Math.cos(a) * d * 1.6).toFixed(0)}px;--y:${(Math.sin(a) * d * .7).toFixed(0)}px;animation-delay:${(Math.random() * .12).toFixed(2)}s;background:${i % 3 ? '#ffc531' : '#fff'}`;
      w.appendChild(s); setTimeout(() => s.remove(), 1100);
    }
  }
  function overCard() {
    if (!$id('wcOver')) overInit();
    const so = $id('sOver'); if (!so || !GS || !S) return;
    // the badge and button labels can change while the card is up (after shopping)
    const sb = $id('woShopB'); if (sb) sb.hidden = !canShop();
    const oth = $id('bOther').textContent;
    $id('woOtherT').textContent = oth.toUpperCase(); $id('woOtherI').innerHTML = oth === 'Endless Waves' ? OI.inf : OI.town; $id('woOther').classList.toggle('z', oth !== 'Endless Waves');
    $id('woAgainT').textContent = $id('bAgain').textContent.toUpperCase();
    const te = $id('wcToasts'); if (te) { te.classList.remove('play'); te.classList.add('menu', 'over'); }
    if (so.hidden || overShown === GS) return;
    overShown = GS;
    const z = GS.mode === 'zombie', title = $id('oTitle').textContent || 'WASTED', death = !!GS.wasted, tt = $id('woTitle');
    tt.textContent = title; tt.className = 'wo-title' + (/MEDAL|RECORD|FINISHED/.test(title) ? ' gold' : /TIME UP/.test(title) ? ' white' : '') + (title.length > 9 ? ' long' : '');
    tt.style.animation = 'none'; void tt.offsetWidth; tt.style.animation = '';
    const md = z ? ['ENDLESS WAVES', '#3c9e48'] : ({ blitz: ['BLITZ', '#e0701f'], race: ['RACE', '#2a9fb0'], explore: ['EXPLORE', '#3c9e48'] })[GS.sub] || ['ZOMBIE TOWN', '#e8383d'];
    $id('woMode').textContent = md[0]; $id('woMode').style.setProperty('--c', md[1]);
    // a run that ended without dying (time up, race) keeps its one-line summary
    const sub = $id('woSub'); sub.hidden = death; if (!death) sub.textContent = ($id('oText').textContent || '').replace(/ · \+\$[\d,]+$/, '');
    const s = GS.stats || {}, kb = GS.kRec && GS.kBest > 0 && GS.kills > 0;
    $id('woTiles').innerHTML = `<div class="cash"><small>CASH</small><b id="woCash">+$0</b></div><div><small>KILLS</small><b>${full(GS.kills)}</b>${kb ? '<i>BEST</i>' : ''}</div>` +
      (z && GS.z ? `<div><small>WAVES</small><b>${full(GS.z.cleared)}</b></div>` : `<div><small>HEADSHOTS</small><b>${full(s.heads || 0)}</b></div>`);
    overCount($id('woCash'), Math.max(0, Math.round(GS.cashRun || 0)), '+$', 800);
    $id('woLab').textContent = GS.sub === 'race' ? 'Race score' : GS.sub === 'blitz' ? 'Blitz score' : 'Mayhem';   // the kit's K.over keeps its own label (GAME.scoreLabel), so the mode's is set here
    const sc = Math.floor(K.score || 0), race = GS.sub === 'race', rbest = race && GS.race && (S.hi.race || {})[GS.race.tr.id], best = race ? (rbest ? Math.max(1, Math.round(10000 / Math.max(1, rbest.t))) : sc) : Math.max(sc, Math.floor(GS.hiOld || 0)), nb = !race && sc > 0 && sc > (GS.hiOld || 0);
    const w = $id('woScoreW'); w.classList.remove('nb');
    $id('woBest').textContent = full(best); $id('woBestL').textContent = 'BEST';
    overCount($id('woScore'), sc, '', 1000, () => { if (nb && K.state === 'over') overRecord(); });
    overXP();
  }
