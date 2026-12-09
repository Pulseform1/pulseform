  /* ---------- the game-over card: banner, run stats, score, best and big buttons ---------- */
  const OI = {
    cone: '<svg viewBox="0 0 64 72"><path d="M27 4h10l17 58H10z" fill="#ff7a1a" stroke="#14161c" stroke-width="4" stroke-linejoin="round"/><path d="M22 24h20l3 12H19zM16 46h32l3 10H13z" fill="#fff"/><rect x="3" y="60" width="58" height="9" rx="3" fill="#e85d0c" stroke="#14161c" stroke-width="4"/></svg>',
    bar: '<svg viewBox="0 0 90 70"><path d="M18 30l-8 38M72 30l8 38" stroke="#14161c" stroke-width="9" stroke-linecap="round"/><path d="M18 30l-8 38M72 30l8 38" stroke="#cfd4dc" stroke-width="4" stroke-linecap="round"/><rect x="4" y="8" width="82" height="24" rx="4" fill="#fff" stroke="#14161c" stroke-width="4"/><path d="M14 10l-8 12v6l14-18zM32 10L18 30h10l14-20zM52 10L38 30h10l14-20zM72 10L58 30h10l14-20z" fill="#e53935"/></svg>',
    skull: '<svg viewBox="0 0 24 24"><path d="M12 2C6.5 2 3 5.6 3 10.2c0 2.6 1.2 4.6 3 5.8V19a1 1 0 0 0 1 1h2v2h2v-2h2v2h2v-2h2a1 1 0 0 0 1-1v-3c1.8-1.2 3-3.2 3-5.8C21 5.6 17.5 2 12 2z" fill="#f2f4f7"/><circle cx="8.6" cy="11" r="2.4" fill="#14161c"/><circle cx="15.4" cy="11" r="2.4" fill="#14161c"/><path d="M12 13.6l-1.4 2.4h2.8z" fill="#14161c"/></svg>',
    bone: '<svg viewBox="0 0 24 24"><g fill="#f2f4f7"><circle cx="5" cy="17" r="2.6"/><circle cx="7" cy="19.4" r="2.6"/><circle cx="17" cy="4.6" r="2.6"/><circle cx="19.4" cy="7" r="2.6"/><path d="M5.5 16.5l11-11 2 2-11 11z"/></g></svg>',
    car: '<svg viewBox="0 0 32 20"><path d="M3 13v-3l4-1 4-5h10l5 5 3 1v3z" fill="#f2f4f7"/><path d="M12 5h4v4h-7zM18 5h3l3 4h-6z" fill="#3a4152"/><circle cx="9" cy="14" r="3" fill="#14161c" stroke="#f2f4f7" stroke-width="1.5"/><circle cx="23" cy="14" r="3" fill="#14161c" stroke="#f2f4f7" stroke-width="1.5"/></svg>',
    wave: '<svg viewBox="0 0 24 24"><path d="M12 2a6 6 0 0 0-6 6v3l-2 3h4l1 8h6l1-8h4l-2-3V8a6 6 0 0 0-6-6z" fill="#9be15d"/><circle cx="9.5" cy="9" r="1.6" fill="#14161c"/><circle cx="14.5" cy="9" r="1.6" fill="#14161c"/></svg>',
    cash: '<svg viewBox="0 0 56 40"><g stroke="#14161c" stroke-width="3" stroke-linejoin="round"><path d="M6 20l30-12 16 14-30 12z" fill="#2f9e3a"/><path d="M4 14l30-12 16 14-30 12z" fill="#5fd35a"/></g><ellipse cx="27" cy="15" rx="7" ry="4.5" fill="#2f9e3a" transform="rotate(-22 27 15)"/></svg>',
    aim: '<svg viewBox="0 0 24 24" fill="none" stroke="#ff4040" stroke-width="2.6"><circle cx="12" cy="12" r="7"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6"/><circle cx="12" cy="12" r="1.6" fill="#ff4040"/></svg>',
    city: '<svg viewBox="0 0 24 24"><path d="M3 22V9h6V3h8v8h4v11z" fill="#ffc531" stroke="#14161c" stroke-width="1.6"/><path d="M11 6h2v2h-2zM14 6h2v2h-2zM11 10h2v2h-2zM14 10h2v2h-2zM11 14h2v2h-2zM14 14h2v2h-2zM5 12h2v2H5zM5 16h2v2H5zM18 14h2v2h-2z" fill="#14161c"/></svg>',
    cup: '<svg viewBox="0 0 24 24"><path d="M6 3h12v5a6 6 0 0 1-12 0z" fill="#ffc531" stroke="#14161c" stroke-width="1.4"/><path d="M6 5H3a3 3 0 0 0 3 4M18 5h3a3 3 0 0 1-3 4" fill="none" stroke="#ffc531" stroke-width="2"/><path d="M10 14h4v3h3v4H7v-4h3z" fill="#ffc531" stroke="#14161c" stroke-width="1.4"/></svg>',
    crown: '<svg viewBox="0 0 32 22"><path d="M2 6l7 6 7-10 7 10 7-6-3 14H5z" fill="#ffc531" stroke="#14161c" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="13" r="2" fill="#e53935"/></svg>',
    laurel: '<svg viewBox="0 0 30 40"><path d="M24 38C10 34 4 22 7 6" fill="none" stroke="#e8a92a" stroke-width="2.4"/><g fill="#ffc531" stroke="#a66d0b" stroke-width="1"><ellipse cx="6" cy="9" rx="2.6" ry="5" transform="rotate(-10 6 9)"/><ellipse cx="4" cy="18" rx="2.6" ry="5" transform="rotate(-35 4 18)"/><ellipse cx="7" cy="27" rx="2.6" ry="5" transform="rotate(-60 7 27)"/><ellipse cx="14" cy="34" rx="2.6" ry="5" transform="rotate(-80 14 34)"/><ellipse cx="12" cy="13" rx="2.4" ry="4.6" transform="rotate(25 12 13)"/><ellipse cx="13" cy="22" rx="2.4" ry="4.6" transform="rotate(10 13 22)"/><ellipse cx="17" cy="29" rx="2.4" ry="4.6" transform="rotate(-15 17 29)"/></g></svg>',
    burst: '<svg viewBox="0 0 80 80"><path d="M78 40L50 46 70 70 44 52 36 78 32 52 6 66 26 44 2 30 30 32 18 8 40 28 52 4 52 30z" fill="#e8261e"/><path d="M62 40L46 43 56 56 40 47 35 62 33 47 18 54 30 42 16 33 33 35 27 20 40 32 48 18 47 35z" fill="#ff6a3d"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M6 3l15 9-15 9z" fill="#fff" stroke="#14161c" stroke-width="2.2" stroke-linejoin="round"/></svg>',
    inf: '<svg viewBox="0 0 40 22"><path d="M11 3C5 3 2 7 2 11s3 8 9 8c7 0 11-16 18-16 6 0 9 4 9 8s-3 8-9 8c-7 0-11-16-18-16z" fill="none" stroke="#14161c" stroke-width="7"/><path d="M11 3C5 3 2 7 2 11s3 8 9 8c7 0 11-16 18-16 6 0 9 4 9 8s-3 8-9 8c-7 0-11-16-18-16z" fill="none" stroke="#fff" stroke-width="3.6"/></svg>',
    town: '<svg viewBox="0 0 24 24"><path d="M2 22V10h5V5h7v6h3V7h5v15z" fill="#fff" stroke="#14161c" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M2 12L12 3l10 9h-3v9h-5v-6h-4v6H5v-9z" fill="#fff" stroke="#14161c" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M1 3h4l3 12h11l3-9H7" fill="none" stroke="#14161c" stroke-width="4" stroke-linejoin="round"/><path d="M1 3h4l3 12h11l3-9H7" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="9" cy="20" r="2" fill="#fff" stroke="#14161c" stroke-width="1.6"/><circle cx="18" cy="20" r="2" fill="#fff" stroke="#14161c" stroke-width="1.6"/></svg>',
    bars: '<svg viewBox="0 0 24 24"><g fill="#fff" stroke="#14161c" stroke-width="1.6"><rect x="3" y="12" width="5" height="10" rx="1"/><rect x="10" y="3" width="5" height="19" rx="1"/><rect x="17" y="8" width="5" height="14" rx="1"/></g></svg>',
    medal: '<svg viewBox="0 0 24 24"><path d="M7 14l-3 8 4-1 2 3 2-7zM17 14l3 8-4-1-2 3-2-7z" fill="#e8a92a" stroke="#14161c" stroke-width="1.2"/><circle cx="12" cy="9" r="7" fill="#ffc531" stroke="#14161c" stroke-width="1.6"/><path d="M12 5l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.4z" fill="#e85d0c"/></svg>'
  };
  const OVER_CSS = `
#sOver.wco .card>:not(#wcOver){display:none!important}
#sOver.wco{overflow-y:auto;align-items:safe center;padding:8px 0}
#sOver.wco .card{width:min(440px,94vw);max-width:none;max-height:none;padding:0 14px 14px!important;border-radius:26px;overflow:visible;background:linear-gradient(#262a33,#1b1e25)!important;margin-top:max(28px,min(64px,calc(100vh - 760px)))}
#wcOver{font-family:'Lilita One',sans-serif;color:#fff;text-align:center;-webkit-tap-highlight-color:transparent}
#wcOver svg{display:block}
#wcOver .st{-webkit-text-stroke:3px #14161c;paint-order:stroke fill}
.wo-ban{position:relative;height:clamp(64px,10vh,96px);margin:-26px -10px 6px;display:flex;align-items:center;justify-content:center;animation:woDrop .45s cubic-bezier(.2,1.6,.4,1)}
.wo-rib{position:relative;background:linear-gradient(#ef3a32,#c41d18);border:4px solid #14161c;box-shadow:0 6px 0 #14161c;padding:2px 34px 4px;transform:rotate(-3deg);clip-path:polygon(0 4%,4% 0,100% 0,98% 30%,100% 100%,3% 100%,0 70%)}
.wo-rib span{display:block;font-size:clamp(38px,7.4vh,62px);line-height:1.05;letter-spacing:.01em;-webkit-text-stroke:5px #14161c;paint-order:stroke fill;white-space:nowrap}
.wo-rib.gold{background:linear-gradient(#ffd54a,#f0a21e)}
.wo-cone{position:absolute;left:0;top:-14px;width:clamp(48px,8vh,70px);transform:rotate(-18deg);z-index:2}
.wo-bar{position:absolute;right:-4px;bottom:-8px;width:clamp(62px,10vh,92px);transform:rotate(10deg);z-index:2}
.wo-chips{display:flex;gap:6px;justify-content:center;margin:8px 0 4px}
.wo-chips div{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:5px;background:#16181e;border:2px solid #3a3f4b;border-radius:999px;padding:5px 6px;font-size:clamp(12px,1.7vh,15px);white-space:nowrap}
.wo-chips svg{width:clamp(17px,2.4vh,22px);flex:none}
.wo-sub{font:800 13px/1.35 Nunito,sans-serif;color:#cfd5df;margin:8px 4px 2px}
.wo-cash{display:flex;align-items:center;justify-content:center;gap:8px;margin:4px 0 6px}
.wo-cash svg{width:clamp(40px,6vh,54px)}
.wo-cash b{font-weight:400;font-size:clamp(30px,5vh,44px);color:#6dff5a;-webkit-text-stroke:4px #14161c;paint-order:stroke fill;text-shadow:0 0 14px rgba(109,255,90,.35)}
.wo-tiles{display:flex;gap:8px;margin:2px 0 8px}
.wo-tiles>div{position:relative;flex:1;border:3px solid;border-radius:14px;padding:clamp(14px,2.2vh,20px) 4px 6px;margin-top:12px}
.wo-tiles svg{position:absolute;left:50%;top:-14px;transform:translateX(-50%);width:28px;height:28px}
.wo-tiles small{display:block;font-size:clamp(12px,1.7vh,15px)}
.wo-tiles b{display:block;font-weight:400;font-size:clamp(24px,4vh,36px);line-height:1.1;-webkit-text-stroke:3px #14161c;paint-order:stroke fill}
.wo-tiles .k{border-color:#e53935;background:#2a1517}.wo-tiles .k b{color:#ff4a3d}
.wo-tiles .b{border-color:#ffc531;background:#2a2412}
.wo-tiles .a{border-color:#8f63ff;background:#1f1a33}
.wo-tiles .rec{box-shadow:0 0 0 3px #ffc531,0 0 18px rgba(255,197,49,.6)}.wo-tiles .rec small{color:#ffc531}
.wo-lab{display:inline-block;background:linear-gradient(#6b44d8,#4b2aa6);border:2px solid #14161c;padding:1px 20px;font-size:clamp(15px,2.2vh,19px);clip-path:polygon(8% 0,92% 0,100% 50%,92% 100%,8% 100%,0 50%)}
.wo-score{position:relative;display:flex;align-items:center;justify-content:center;margin:-2px 0 0}
.wo-score b{position:relative;z-index:1;font-weight:400;font-size:clamp(56px,10.5vh,96px);line-height:1;-webkit-text-stroke:7px #14161c;paint-order:stroke fill;text-shadow:0 6px 0 #14161c}
.wo-score .bl,.wo-score .br{position:absolute;top:50%;width:clamp(54px,9vh,80px);transform:translateY(-50%) scaleX(-1);animation:woPulse 1.1s ease-in-out infinite}
.wo-score .bl{left:2%}.wo-score .br{right:2%;transform:translateY(-50%)}
.wo-best{display:flex;align-items:center;justify-content:center;gap:4px;margin:2px 0 10px}
.wo-best .lf{width:26px}.wo-best .lr{width:26px;transform:scaleX(-1)}
.wo-best span{display:flex;align-items:center;gap:10px;border:3px solid #ffc531;border-radius:12px;padding:3px 18px;background:#16181e;font-size:clamp(17px,2.6vh,22px)}
.wo-best svg.c{width:34px}
.wo-best b{font-weight:400;font-size:1.25em}.wo-best em{white-space:nowrap}
.wo-best.nb span{background:linear-gradient(#ffd54a,#f0a21e);color:#14161c;-webkit-text-stroke:0}
#wcOver button{font-family:'Lilita One',sans-serif;color:#fff;border:4px solid #14161c;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:12px;width:100%;-webkit-text-stroke:4px #14161c;paint-order:stroke fill}
#wcOver button:active{transform:translateY(3px);box-shadow:0 2px 0 #14161c!important}
.wo-again{font-size:clamp(30px,5.2vh,46px);padding:clamp(6px,1.2vh,12px);border-radius:22px;background:linear-gradient(#a4f24a,#4fbf1f);box-shadow:0 7px 0 #14161c,inset 0 4px 0 rgba(255,255,255,.35)}
.wo-again svg{width:clamp(30px,5vh,44px)}
.wo-other{margin-top:12px;font-size:clamp(22px,3.8vh,32px);padding:clamp(4px,.9vh,9px);border-radius:18px;background:linear-gradient(#9a6bff,#6a3ce0);box-shadow:0 6px 0 #14161c,inset 0 3px 0 rgba(255,255,255,.3)}
.wo-other svg{width:clamp(40px,6vh,52px)}.wo-other.z svg{width:clamp(26px,4vh,34px)}
.wo-row{display:flex;gap:8px;margin-top:14px}
#wcOver .wo-row button{position:relative;flex-direction:column;gap:0;font-size:clamp(14px,2.1vh,18px);padding:6px 2px;border-radius:14px;background:linear-gradient(#3d4352,#2a2e39);box-shadow:0 5px 0 #14161c;-webkit-text-stroke:3px #14161c}
#wcOver .wo-row button.y{background:linear-gradient(#ffd54a,#f0a21e)}
.wo-row svg{width:clamp(26px,4vh,36px)}
.wo-row i{position:absolute;right:-6px;top:-8px;min-width:24px;height:24px;border-radius:12px;background:#e53935;border:3px solid #fff;font:400 15px/18px 'Lilita One',sans-serif;font-style:normal;-webkit-text-stroke:0;color:#fff;padding:0 4px}
@keyframes woDrop{from{transform:scale(1.8) translateY(-30px);opacity:0}}
@keyframes woPulse{50%{filter:brightness(1.3)}}
@media (max-height:640px) and (min-height:521px){
 #sOver.wco .card{margin-top:30px;padding-bottom:10px!important}.wo-ban{height:56px;margin-bottom:0}.wo-rib span{font-size:36px}.wo-chips{margin:4px 0 2px}.wo-cash{margin:0 0 2px}.wo-cash b{font-size:28px}.wo-tiles{margin-bottom:4px}.wo-tiles>div{padding:12px 2px 4px}.wo-tiles b{font-size:22px}.wo-score b{font-size:50px}.wo-best{margin:0 0 8px}.wo-again{font-size:26px;padding:4px}.wo-other{margin-top:8px;font-size:20px;padding:2px}.wo-row{margin-top:10px}
}
@media (max-height:520px){
 #sOver.wco .card{width:min(820px,96vw);margin-top:14px}
 #wcOver{display:grid;grid-template-columns:1fr 1fr;column-gap:16px;align-items:start}
 .wo-ban{grid-column:1/3;height:56px;margin:-20px auto 0;width:min(340px,100%)}.wo-rib span{font-size:38px}
 .wo-tiles>div{margin-top:10px;padding-top:12px}.wo-score b{font-size:58px}.wo-again{font-size:28px;padding:4px}.wo-other{margin-top:8px;font-size:20px;padding:2px}.wo-row{margin-top:10px}
}`;
  let overShown = null;
  function overInit() {
    const card = $id('sOver') && $id('sOver').querySelector('.card'); if (!card || $id('wcOver')) return;
    const st = document.createElement('style'); st.textContent = OVER_CSS; document.head.appendChild(st);
    card.insertAdjacentHTML('afterbegin', `<div id="wcOver"><div class="wo-ban"><span class="wo-cone">${OI.cone}</span><div class="wo-rib" id="woRib"><span id="woTitle">WASTED</span></div><span class="wo-bar">${OI.bar}</span></div><div class="wo-a">
      <div class="wo-chips st" id="woChips"></div><div class="wo-sub" id="woSub" hidden></div>
      <div class="wo-cash">${OI.cash}<b id="woCash">+$0</b></div>
      <div class="wo-tiles st" id="woTiles"></div></div>
      <div class="wo-b"><div class="wo-lab st" id="woLab">Mayhem</div>
      <div class="wo-score"><span class="bl">${OI.burst}</span><b id="woScore">0</b><span class="br">${OI.burst}</span></div>
      <div class="wo-best st" id="woBestW">${OI.laurel.replace('<svg', '<svg class="lf"')}<span>${OI.crown.replace('<svg', '<svg class="c"')}<em id="woBestL" style="font-style:normal">Best</em> <b id="woBest">0</b></span>${OI.laurel.replace('<svg', '<svg class="lr"')}</div>
      <button class="wo-again" id="woAgain">${OI.play}<span id="woAgainT">Play Again</span></button>
      <button class="wo-other" id="woOther"><span id="woOtherI"></span><span id="woOtherT"></span></button>
      <div class="wo-row"><button data-o="menu">${OI.home}Menu</button><button data-o="shop" class="y">${OI.cart}Shop<i id="woShopB" hidden>!</i></button><button data-o="stats">${OI.bars}Stats</button><button data-o="ch">${OI.medal}Challenges<i id="woChB" hidden></i></button></div>
    </div></div>`);
    $id('sOver').classList.add('wco');
    $id('woAgain').onclick = () => $id('bAgain').click();
    $id('woOther').onclick = () => $id('bOther').click();
    card.querySelector('.wo-row').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const o = b.dataset.o;
      if (o === 'menu') $id('bMenu').click(); else if (o === 'shop') openShopUI('guns', 'sOver'); else if (o === 'stats') openMeta('prof', 'sOver'); else if (o === 'ch') openMeta('ch', 'sOver');
    };
  }
  // count a number up for a little payoff
  function overCount(el, to, pre, dur) {
    const t0 = performance.now(), go = () => { const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = pre + full(Math.round(to * e)); if (k < 1 && K.state === 'over') requestAnimationFrame(go); else el.textContent = pre + full(to); };
    go();
  }
  const full = n => Math.floor(n).toLocaleString('en-US');
  function canShop() {
    if (!S) return false;
    if (WEAPONS.some(w => !S.owned.includes(w.id) && w.price > 0 && w.price <= S.cash)) return true;
    return UPGRADES.some(u => { const n = S.up[u.id] || 0; return n < u.prices.length && u.prices[n] <= S.cash; });
  }
  function overCard() {
    if (!$id('wcOver')) overInit();
    const so = $id('sOver'); if (!so || !GS || !S) return;
    // the badges and button labels can change while the card is up (after shopping or claiming)
    const sb = $id('woShopB'), cb = $id('woChB'), cr = chReady();
    if (sb) sb.hidden = !canShop(); if (cb) { cb.hidden = !cr; cb.textContent = cr; }
    const oth = $id('bOther').textContent, z = MODE === 'zombie';
    $id('woOtherT').textContent = oth; $id('woOtherI').innerHTML = oth === 'Endless Waves' ? OI.inf : OI.town; $id('woOther').classList.toggle('z', oth !== 'Endless Waves');
    $id('woAgainT').textContent = $id('bAgain').textContent.replace(/again$/, 'Again');
    const te = $id('wcToasts'); if (te) { te.classList.remove('play'); te.classList.add('menu', 'over'); }
    if (so.hidden || overShown === GS) return;
    overShown = GS;
    const title = $id('oTitle').textContent || 'WASTED', death = !!GS.wasted;
    $id('woTitle').textContent = title; $id('woRib').classList.toggle('gold', /MEDAL|RECORD|FINISHED/.test(title));
    const s = GS.stats || {}, chip = (i, n, t) => `<div>${OI[i]}<span>${fmt(n)} ${t}</span></div>`;
    $id('woChips').innerHTML = z && GS.z ? chip('wave', GS.z.cleared, GS.z.cleared === 1 ? 'Wave' : 'Waves') + chip('skull', s.heads || 0, 'Heads Off') + chip('bone', s.limbs || 0, 'Limbs')
      : chip('skull', s.heads || 0, 'Heads Off') + chip('bone', s.limbs || 0, 'Limbs') + chip('car', s.cars || 0, 'Cars Wrecked');
    // a run that ended without dying (time up, race) keeps its one-line summary
    const sub = $id('woSub'); sub.hidden = death; if (!death) sub.textContent = ($id('oText').textContent || '').replace(/ · \+\$[\d,]+$/, '');
    $id('woChips').hidden = !death;
    overCount($id('woCash'), Math.max(0, Math.round(GS.cashRun || 0)), '+$', 700);
    const rec = GS.kRec && GS.kills > 0;
    $id('woTiles').innerHTML = `<div class="k${rec ? ' rec' : ''}">${OI.aim}<small>${rec ? 'New Best!' : 'Kills'}</small><b>${fmt(GS.kills)}</b></div><div class="b">${OI.city}<small>Best (${z ? 'Zombie' : 'City'})</small><b>${fmt(S.bk[GS.mode] || 0)}</b></div><div class="a">${OI.cup}<small>All-Time</small><b>${fmt(S.kills)}</b></div>`;
    $id('woLab').textContent = $id('oLabel').textContent || 'Mayhem';
    const sc = Math.floor(K.score || 0), race = GS.sub === 'race', best = race ? +($id('oBest').textContent.replace(/\D/g, '')) || sc : Math.max(sc, Math.floor(GS.hiOld || 0)), nb = !race && sc > 0 && sc > (GS.hiOld || 0);
    overCount($id('woScore'), sc, '', 900);
    $id('woBest').textContent = full(best); $id('woBestL').textContent = nb ? 'New Best!' : 'Best'; $id('woBestW').classList.toggle('nb', nb);
  }
