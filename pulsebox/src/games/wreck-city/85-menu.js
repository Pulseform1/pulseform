  /* ================= the menus: start page, mode picker, game-over buttons and the shop ================= */
  // The kit's title card is replaced by Bloodbath Blvd's own start page (the bot's rampage keeps playing behind
  // it). The shop lives here, in the menus only: it is never open during a run.
  const MENU_CSS = `
#sTitle{background:radial-gradient(ellipse at 50% 40%,rgba(10,6,8,.15),rgba(10,6,8,.78))}
.wc-menu{width:min(860px,100%);max-height:100%;overflow:auto;text-align:center;padding:6px 4px 10px;scrollbar-width:none}
.wc-menu::-webkit-scrollbar{display:none}
.wc-sign{position:relative;display:inline-block;margin:0 auto clamp(14px,3vh,24px);padding-top:clamp(18px,4vh,30px);cursor:crosshair;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.wc-chain{position:absolute;top:0;width:6px;height:clamp(22px,4.6vh,34px);background:repeating-linear-gradient(#9aa3b2 0 5px,#4a505e 5px 8px);border:2px solid #14161c;border-radius:3px}
.wc-chain.l{left:22%}.wc-chain.r{right:22%}
.wc-swing{position:relative;transform-origin:50% -30px;animation:wcSway 4s ease-in-out infinite}
.wc-swing.hit{animation:wcHit .6s cubic-bezier(.3,1.8,.5,1)}
@keyframes wcSway{0%,100%{transform:rotate(-2.2deg)}50%{transform:rotate(1.6deg)}}
@keyframes wcHit{0%{transform:rotate(var(--hr,6deg))}40%{transform:rotate(calc(var(--hr,6deg) * -.6))}100%{transform:rotate(0)}}
.wc-plate{position:relative;overflow:hidden;background:linear-gradient(170deg,#2f9d55,#17703a 60%,#125c30);border:5px solid #14161c;border-radius:16px;padding:clamp(6px,1.6vh,12px) clamp(16px,3vw,30px) clamp(8px,1.8vh,14px);box-shadow:0 10px 0 rgba(0,0,0,.45),inset 0 0 0 4px #f3f5f2,inset 0 0 0 7px #17703a;font-family:'Lilita One','Arial Black',sans-serif;line-height:.9}
.wc-s1{display:block;font-size:clamp(46px,11.5vh,100px);color:#fff;letter-spacing:.02em;-webkit-text-stroke:5px #14161c;paint-order:stroke fill;text-shadow:0 5px 0 #0b3d1f}
.wc-s2{display:flex;align-items:center;justify-content:center;gap:12px;font-size:clamp(22px,5vh,42px);color:#ffd23f;-webkit-text-stroke:4px #14161c;paint-order:stroke fill;letter-spacing:.32em;margin-top:2px}
.wc-s2:before,.wc-s2:after{content:'';flex:1;height:5px;border-radius:3px;background:#f3f5f2;border:2px solid #14161c}
.wc-splat{position:absolute;pointer-events:none;opacity:.9}
.wc-s1,.wc-s2{position:relative;z-index:1}
.wc-hole{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:radial-gradient(circle,#050608 0 35%,#3b3f46 36% 52%,rgba(240,240,240,.85) 53% 60%,transparent 62%);pointer-events:none;animation:wcPop .12s ease-out}
.wc-hole:after{content:'';position:absolute;inset:-7px;background:conic-gradient(from 20deg,transparent 0 8%,rgba(255,255,255,.55) 8% 9%,transparent 9% 33%,rgba(255,255,255,.5) 33% 34%,transparent 34% 61%,rgba(255,255,255,.5) 61% 62%,transparent 62% 86%,rgba(255,255,255,.55) 86% 87%,transparent 87%);border-radius:50%}
@keyframes wcPop{from{transform:scale(2.2)}to{transform:scale(1)}}
.wc-drop{position:absolute;width:9px;margin-left:-4px;background:#d81c28;border:2px solid #14161c;border-top:0;border-radius:0 0 8px 8px;top:100%;pointer-events:none;animation:wcRun 1.6s ease-in forwards}
@keyframes wcRun{from{height:0}to{height:var(--dl,26px)}}
.wc-badge{position:absolute;right:-26px;top:clamp(10px,3vh,22px);background:#ff3b3b;color:#fff;font:400 clamp(13px,2.4vh,18px) 'Lilita One',sans-serif;padding:4px 10px;border-radius:10px;transform:rotate(14deg);border:3px solid #14161c;-webkit-text-stroke:0;z-index:2}
.wc-hint{display:block;margin-top:6px;font:800 11px Nunito,sans-serif;color:rgba(255,255,255,.7);letter-spacing:.1em;text-transform:uppercase;text-shadow:0 2px 0 #000}
.wc-tag{margin:0 0 clamp(8px,2vh,16px);font:800 clamp(13px,2.4vh,18px) Nunito,sans-serif;color:#fff;letter-spacing:.06em;text-transform:uppercase;text-shadow:0 2px 0 #000}
.wc-stats{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:clamp(10px,2.4vh,18px)}
.wc-stat{background:rgba(20,22,28,.85);border:2px solid #14161c;border-radius:12px;padding:5px 12px;font:800 12px Nunito,sans-serif;color:#cfd5df;letter-spacing:.05em}
.wc-stat b{font:400 18px 'Lilita One',sans-serif;color:#fff;margin-left:6px;letter-spacing:0}
.wc-stat.cash b{color:#7ad957}.wc-stat.kills b{color:#ff5a5a}
.wc-modes{display:flex;gap:clamp(10px,2vw,18px)}
.wc-mode{position:relative;flex:1;display:flex;flex-direction:column;align-items:flex-start;min-height:clamp(118px,27vh,200px);border:4px solid #14161c;border-radius:22px;padding:clamp(12px,2.4vh,20px) 18px;text-align:left;overflow:hidden;cursor:pointer;color:#fff;box-shadow:0 8px 0 #14161c;transition:transform .15s,box-shadow .15s;font-family:Nunito,sans-serif}
.wc-mode.city{background:linear-gradient(140deg,#ff7a3c 0%,#e0263a 55%,#8d0f1a 100%);transform:rotate(-1.2deg)}
.wc-mode.zed{background:linear-gradient(140deg,#9be15d 0%,#3f9a2a 50%,#173d12 100%);transform:rotate(1.2deg)}
.wc-mode:hover,.wc-mode:focus-visible{transform:translateY(-4px) rotate(0) scale(1.025);box-shadow:0 12px 0 #14161c,0 0 40px rgba(255,210,63,.35);outline:none}
.wc-mode:active{transform:translateY(4px) scale(.99);box-shadow:0 3px 0 #14161c}
.wc-mode::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.28) 45%,transparent 60%);transform:translateX(-120%);animation:wcShine 4.5s ease-in-out infinite}
.wc-mode.zed::after{animation-delay:2.2s}
@keyframes wcShine{0%,70%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
.wc-mode svg{position:absolute;right:-6px;bottom:-6px;height:96%;width:auto;opacity:.95;pointer-events:none}
.wc-mode .t{position:relative;display:block;font:400 clamp(24px,5.6vh,40px) 'Lilita One',sans-serif;line-height:.95;-webkit-text-stroke:5px #14161c;paint-order:stroke fill;max-width:62%}
.wc-mode .s{position:relative;display:block;margin:6px 0 10px;font-weight:900;font-size:clamp(11px,2vh,14px);letter-spacing:.06em;text-transform:uppercase;text-shadow:0 2px 0 rgba(0,0,0,.5);max-width:62%}
.wc-mode .go{position:relative;margin-top:auto;background:#14161c;color:#ffd23f;font:400 clamp(16px,3vh,22px) 'Lilita One',sans-serif;padding:5px 14px;border-radius:12px}
.wc-mode .bst{position:absolute;left:150px;bottom:clamp(14px,2.6vh,20px);font-weight:900;font-size:12px;text-shadow:0 2px 0 rgba(0,0,0,.6)}
.wc-row2{display:flex;gap:12px;margin-top:clamp(12px,2.6vh,20px)}
.wc-btn{flex:1;border:4px solid #14161c;border-radius:16px;padding:clamp(8px,1.6vh,12px);font:400 clamp(18px,3.4vh,24px) 'Lilita One',sans-serif;color:#14161c;box-shadow:0 6px 0 #14161c;cursor:pointer;transition:transform .12s}
.wc-btn:hover{transform:translateY(-2px)}.wc-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #14161c}
.wc-btn.gold{background:linear-gradient(#ffe27a,#f0a81e)}
.wc-btn.dark{background:#2e333e;color:#fff}
.wc-how{margin-top:12px;background:rgba(20,22,28,.9);border:3px solid #14161c;border-radius:16px;padding:12px 16px;text-align:left}
.wc-how ul{margin:0;padding-left:18px;color:#cfd5df;font:700 13px/1.5 Nunito,sans-serif}
@media (max-width:620px){.wc-modes{flex-direction:column}.wc-mode{transform:none!important}.wc-badge{right:-8px}}
#oText{white-space:pre-line}
.wc-kills{display:flex;gap:8px;justify-content:center;margin:8px 0 12px}
.wc-kills div{flex:1;background:#14161c;border-radius:12px;padding:6px 4px;font:800 10px Nunito,sans-serif;color:#aab2c0;letter-spacing:.08em}
.wc-kills b{display:block;font:400 26px 'Lilita One',sans-serif;color:#fff;letter-spacing:0}
.wc-kills .m b{color:#ff5a5a}.wc-kills .rec{outline:3px solid #ffd23f}.wc-kills .rec b{color:#ffd23f}
@media (max-height:460px){.wc-tag{display:none}.wc-s1{font-size:44px}.wc-s2{font-size:22px}.wc-hint{display:none}.wc-sign{margin-bottom:8px;padding-top:16px}.wc-chain{height:20px}.wc-stats{margin-bottom:8px}.wc-mode{min-height:104px}.wc-mode .s{margin:3px 0 6px}}
@media (max-height:460px){#sOver .card{padding:10px 16px!important}#sOver #oTitle{font-size:34px!important;margin:0}#oLabel,#oNew,#oHint,#sOver .stats{display:none!important}#sOver #oScore{font-size:30px;line-height:1;margin:0 0 6px}.wc-kills{margin:4px 0 8px}.wc-kills b{font-size:20px}#sOver .big{padding:6px!important;font-size:20px!important}#sOver #bOther{margin-top:6px}#sOver .row{margin-top:6px}}
#sOver .card{max-height:100%;overflow:auto}
/* game over */
#sOver .card{border:4px solid #14161c;background:rgba(24,26,33,.94);box-shadow:0 10px 0 #14161c,0 24px 70px rgba(0,0,0,.6)}
#sOver #oTitle{font-family:'Lilita One',sans-serif;color:#ff3b3b;-webkit-text-stroke:4px #14161c;paint-order:stroke fill;font-size:clamp(40px,9vh,64px)!important;transform:rotate(-2deg)}
#sOver .big{border:4px solid #14161c;box-shadow:0 6px 0 #14161c;color:#fff;-webkit-text-stroke:3px #14161c;paint-order:stroke fill}
#sOver #bAgain{background:linear-gradient(140deg,#ff7a3c,#e0263a)}
#sOver #bAgain.zed,#sOver #bOther.zed{background:linear-gradient(140deg,#9be15d,#3f9a2a)}
#sOver #bOther{margin-top:10px;background:linear-gradient(140deg,#ff7a3c,#e0263a)}
#sOver .row button{border:3px solid #14161c;border-radius:14px;font:400 18px 'Lilita One',sans-serif;box-shadow:0 4px 0 #14161c}
#sOver #bShop2{background:linear-gradient(#ffe27a,#f0a81e);color:#14161c}
#bSkins2,#sOver .stats .stat:nth-child(2){display:none}
/* the shop */
#wcShop{position:fixed;inset:0;z-index:50;display:flex;justify-content:center;align-items:stretch;padding:12px;background:radial-gradient(ellipse at 50% 30%,rgba(40,10,14,.88),rgba(8,8,12,.96));font-family:Nunito,sans-serif;color:#fff}
#wcShop[hidden]{display:none}
.ws-in{width:min(1080px,100%);display:flex;flex-direction:column;min-height:0}
.ws-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.ws-title{font:400 clamp(30px,6vh,46px) 'Lilita One',sans-serif;color:#ffd23f;-webkit-text-stroke:5px #14161c;paint-order:stroke fill;transform:rotate(-2deg)}
.ws-cash{margin-left:auto;background:#14161c;border-radius:12px;padding:4px 14px;font:400 clamp(20px,4vh,28px) 'Lilita One',sans-serif;color:#7ad957}
.ws-x{background:#e0453a;border:3px solid #14161c;border-radius:12px;color:#fff;font:400 20px 'Lilita One',sans-serif;padding:6px 14px;box-shadow:0 4px 0 #14161c;cursor:pointer}
.ws-tabs{display:flex;gap:8px;margin:10px 0;overflow-x:auto;scrollbar-width:none}
.ws-tab{flex:1;min-width:96px;background:#2e333e;border:3px solid #14161c;border-radius:12px;color:#cfd5df;font:400 clamp(15px,2.8vh,20px) 'Lilita One',sans-serif;padding:7px;cursor:pointer;box-shadow:0 4px 0 #14161c}
.ws-tab.on{background:#ff3b3b;color:#fff}
.ws-grid{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:12px;padding:4px 2px 12px;align-content:start}
.ws-card{position:relative;background:#262a34;border:3px solid #14161c;border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:5px;box-shadow:0 5px 0 #14161c}
.ws-card.own{border-color:#7ad957}
.ws-card.gold .ws-pic{background:#ffe9a8}
.ws-pic{background:#f3ead8;border-radius:10px;height:64px;display:grid;place-items:center}
.ws-pic canvas{width:170px;height:64px;max-width:100%}
.ws-name{font:400 18px 'Lilita One',sans-serif;line-height:1.05}
.ws-txt{font-weight:700;font-size:12px;color:#aab2c0;min-height:16px}
.ws-bar{display:flex;align-items:center;gap:6px;font-weight:800;font-size:10px;color:#aab2c0;letter-spacing:.04em}
.ws-bar span{width:44px}.ws-bar i{flex:1;height:7px;border-radius:4px;background:#14161c;overflow:hidden}.ws-bar i u{display:block;height:100%;background:linear-gradient(90deg,#ffd23f,#ff7a3c)}
.ws-buy{margin-top:auto;border:3px solid #14161c;border-radius:11px;padding:6px;font:400 16px 'Lilita One',sans-serif;color:#fff;background:#5fbf3f;cursor:pointer;box-shadow:0 3px 0 #14161c}
.ws-buy.no{background:#596170;cursor:default}.ws-buy.eq{background:#4a90e2}.ws-buy.done{background:#14161c;color:#7ad957;cursor:default}
.ws-tag{position:absolute;top:6px;right:8px;background:#14161c;color:#ffd23f;font:400 12px 'Lilita One',sans-serif;padding:2px 7px;border-radius:7px}
.ws-msg{min-height:20px;text-align:center;font-weight:900;color:#ffd23f;text-shadow:0 2px 0 #000}
`;
  const ICON_CITY = `<svg viewBox="0 0 200 160" aria-hidden="true"><g fill="#14161c" opacity=".55"><rect x="20" y="60" width="34" height="100"/><rect x="58" y="30" width="40" height="130"/><rect x="102" y="74" width="30" height="86"/><rect x="136" y="44" width="44" height="116"/></g><g fill="#ffd23f" opacity=".7"><rect x="66" y="44" width="8" height="8"/><rect x="82" y="44" width="8" height="8"/><rect x="66" y="64" width="8" height="8"/><rect x="146" y="58" width="8" height="8"/><rect x="162" y="78" width="8" height="8"/><rect x="28" y="76" width="7" height="7"/></g><g transform="translate(40 112)"><rect x="0" y="12" width="120" height="30" rx="10" fill="#f5f7fa" stroke="#14161c" stroke-width="5"/><rect x="28" y="0" width="58" height="22" rx="7" fill="#2c4f9e" stroke="#14161c" stroke-width="5"/><rect x="44" y="-8" width="12" height="9" fill="#ff3a3a"/><rect x="58" y="-8" width="12" height="9" fill="#3a8bff"/><circle cx="26" cy="44" r="11" fill="#14161c"/><circle cx="94" cy="44" r="11" fill="#14161c"/></g></svg>`;
  const ICON_ZED = `<svg viewBox="0 0 200 160" aria-hidden="true"><circle cx="150" cy="40" r="26" fill="#f3f0c8" opacity=".9"/><path d="M0 160 Q60 128 120 140 T200 132 V160Z" fill="#14161c" opacity=".6"/><rect x="34" y="70" width="34" height="56" rx="14" fill="#5a6b5a" stroke="#14161c" stroke-width="5"/><path d="M78 160 V92 a10 10 0 0 1 20 0 V70 a9 9 0 0 1 18 0 V64 a9 9 0 0 1 18 0 V74 a9 9 0 0 1 18 0 V112 q0 26-20 40 V160Z" fill="#8fbf6a" stroke="#14161c" stroke-width="6" stroke-linejoin="round"/><path d="M70 104 q-14 -10 -6 -26 q8 -8 18 2" fill="#8fbf6a" stroke="#14161c" stroke-width="6" stroke-linejoin="round"/><circle cx="114" cy="120" r="5" fill="#e01e2b"/><circle cx="130" cy="132" r="3.5" fill="#e01e2b"/></svg>`;
  const SPLAT_SVG = `<svg class="wc-splat" style="right:-18px;top:-22px;width:min(84px,16%)" viewBox="0 0 120 100" aria-hidden="true"><path d="M70 8c8 10 2 22 14 24s20-10 26 0-10 16-4 26 18 8 12 20-22 2-28 12 6 22-8 22-10-16-22-14-14 16-26 10 4-18-6-24-24 2-24-10 18-12 14-22-16-18-4-24 20 8 26 0S58-6 70 8z" fill="#d81c28" stroke="#14161c" stroke-width="4" opacity=".92"/><circle cx="20" cy="82" r="6" fill="#d81c28" stroke="#14161c" stroke-width="3"/><circle cx="8" cy="64" r="4" fill="#d81c28"/></svg><svg class="wc-splat" style="left:-12px;bottom:-14px;width:min(56px,11%)" viewBox="0 0 70 60" aria-hidden="true"><path d="M30 10c6 6 14-4 20 4s-6 12 0 18 16 2 14 12-16 4-22 10-14-2-18-8-16 0-18-10 10-10 6-18 12-14 18-8z" fill="#b5121c" stroke="#14161c" stroke-width="3" opacity=".9"/></svg>`;
  let holes = 0;
  // the sign on the start page is a target: each shot leaves a bullet hole, it swings, and sometimes it bleeds
  function shootSign(e) {
    const pl = $id('wcPlate'), sw = $id('wcSwing'); if (!pl) return; K.audio && K.audio();
    const r = pl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return;
    const h = document.createElement('i'); h.className = 'wc-hole'; h.style.left = x + 'px'; h.style.top = y + 'px';
    h.style.transform = 'rotate(' + Math.floor(Math.random() * 360) + 'deg)'; pl.appendChild(h);
    if (++holes > 40) { const o = pl.querySelector('.wc-hole'); if (o) o.remove(); }
    if (Math.random() < .35) { const d = document.createElement('i'); d.className = 'wc-drop'; d.style.left = x + 'px'; d.style.setProperty('--dl', (14 + Math.random() * 26) + 'px'); pl.parentNode.appendChild(d); setTimeout(() => d.remove(), 6000); d.style.left = (x + r.left - pl.parentNode.getBoundingClientRect().left) + 'px'; }
    sw.style.setProperty('--hr', ((x / r.width - .5) * -14).toFixed(1) + 'deg'); sw.classList.remove('hit'); void sw.offsetWidth; sw.classList.add('hit');
    K.sfx(180, .09, 'sawtooth', .13, -120); K.sfx(1400, .03, 'square', .05); K.sfx(90, .14, 'triangle', .1, 0, .02);
    $id('wcSign').classList.add('shot');
  }
  let menuBuilt = false, kitStart = null, shopEl = null, shopTab = 'guns', shopFrom = null, shopMsg = '', shopMsgT = 0;
  const $id = id => document.getElementById(id);
  function buildMenu() {
    if (menuBuilt || !$id('sTitle') || !$id('bPlay')) return; menuBuilt = true;
    kitStart = $id('bPlay').onclick;
    const st = document.createElement('style'); st.textContent = MENU_CSS; document.head.appendChild(st);
    // the start page
    $id('sTitle').innerHTML = `<div class="wc-menu">
      <div class="wc-sign" id="wcSign" title="Shoot the sign!"><i class="wc-chain l"></i><i class="wc-chain r"></i><div class="wc-swing" id="wcSwing"><span class="wc-badge">3D</span><div class="wc-plate" id="wcPlate">${SPLAT_SVG}<span class="wc-s1">BLOODBATH</span><span class="wc-s2">BLVD</span></div></div><span class="wc-hint">Tap the sign to shoot it</span></div>
      <div class="wc-tag">Steal cars · Blast everything · Survive the dead</div>
      <div class="wc-stats" id="wcStats"></div>
      <div class="wc-modes">
        <button class="wc-mode city" id="bPlay">${ICON_CITY}<span class="t">CITY<br>RAMPAGE</span><span class="s">Cops · Cars · Chaos</span><span class="go">PLAY ▶</span><span class="bst" id="wcBestC"></span></button>
        <button class="wc-mode zed" id="bZombie">${ICON_ZED}<span class="t">ZOMBIE<br>NIGHT</span><span class="s">Survive the waves</span><span class="go">PLAY ▶</span><span class="bst" id="wcBestZ"></span></button>
      </div>
      <div class="wc-row2"><button class="wc-btn gold" id="bShopT">SHOP</button><button class="wc-btn dark" id="bHow">HOW TO PLAY</button></div>
      <div class="wc-how" id="wcHow" hidden><ul>${GAME.how.map(h => `<li>${h}</li>`).join('')}</ul></div>
      <span hidden><b id="tBest"></b><b id="tCoins"></b><button id="bSkins"></button></span>
    </div>`;
    $id('wcSign').addEventListener('pointerdown', shootSign);
    $id('wcSwing').addEventListener('animationend', e => { if (e.animationName === 'wcHit') e.currentTarget.classList.remove('hit'); });
    $id('bPlay').onclick = () => { MODE = 'city'; kitStart(); };
    $id('bZombie').onclick = () => { MODE = 'zombie'; kitStart(); };
    $id('bShopT').onclick = () => openShopUI('guns', 'sTitle');
    $id('bHow').onclick = () => { const h = $id('wcHow'); h.hidden = !h.hidden; };
    // game over: play the same mode again, switch modes, or shop
    const again = $id('bAgain');
    again.insertAdjacentHTML('afterend', '<button class="big" id="bOther"></button>');
    $id('bOther').onclick = () => { MODE = MODE === 'zombie' ? 'city' : 'zombie'; kitStart(); };
    again.onclick = () => kitStart();
    $id('bMenu').insertAdjacentHTML('afterend', '<button id="bShop2">Shop</button>');
    $id('oText').insertAdjacentHTML('afterend', '<div class="wc-kills" id="wcKills"></div>');
    $id('bShop2').onclick = () => openShopUI('guns', 'sOver');
    const label = () => { const z = MODE === 'zombie'; $id('bOther').textContent = z ? 'City Rampage' : 'Zombie Night'; $id('bOther').className = 'big' + (z ? '' : ' zed'); again.textContent = z ? 'Zombies again' : 'Play again'; again.className = 'big' + (z ? ' zed' : ''); };
    new MutationObserver(() => { label(); menuStats(); overKills(); }).observe($id('sOver'), { attributes: true });
    new MutationObserver(menuStats).observe($id('sTitle'), { attributes: true });
    label(); menuStats();
    // the shop overlay
    shopEl = document.createElement('div'); shopEl.id = 'wcShop'; shopEl.hidden = true; document.body.appendChild(shopEl);
    shopEl.addEventListener('click', shopClick);
    addEventListener('keydown', e => { if (!shopEl.hidden && (e.code === 'Escape' || e.code === 'KeyB')) { e.stopPropagation(); closeShopUI(); } }, true);
  }
  // the game-over kill board: this match, your best match in this mode, and the account's all-time total
  function overKills() {
    const el = $id('wcKills'); if (!el || !GS || !S) return;
    const rec = GS.kRec && GS.kills > 0;
    el.innerHTML = `<div class="m${rec ? ' rec' : ''}">${rec ? 'NEW BEST!' : 'KILLS'}<b>${GS.kills}</b></div><div>BEST ${GS.mode === 'zombie' ? '(ZOMBIE)' : '(CITY)'}<b>${fmt(S.bk[GS.mode] || 0)}</b></div><div>ALL-TIME<b>${fmt(S.kills)}</b></div>`;
  }
  function menuStats() {
    if (!S || !$id('wcStats')) return;
    $id('wcStats').innerHTML = `<span class="wc-stat cash">CASH<b>${money(S.cash)}</b></span><span class="wc-stat kills">ALL-TIME KILLS<b>${fmt(S.kills)}</b></span><span class="wc-stat">GUNS<b>${S.owned.length}/${WEAPONS.length}</b></span><span class="wc-stat">UPGRADES<b>${UPGRADES.reduce((n, u) => n + (S.up[u.id] || 0), 0)}/${UPGRADES.reduce((n, u) => n + u.prices.length, 0)}</b></span>`;
    $id('wcBestC').textContent = S.bk.city ? 'Best ' + fmt(S.bk.city) + ' kills' : ''; $id('wcBestZ').textContent = S.bk.zombie || S.zbest ? 'Best ' + fmt(S.bk.zombie) + ' kills · wave ' + (S.zbest || 0) : '';
  }

  /* ---------- the shop ---------- */
  function openShopUI(tab, from) {
    if (!shopEl || K.state === 'play') return;
    shopTab = tab || shopTab; shopFrom = from || (K.state === 'over' ? 'sOver' : 'sTitle'); shopMsg = '';
    const f = $id(shopFrom); if (f) f.hidden = true;
    shopEl.hidden = false; renderShop(); K.audio && K.audio();
  }
  function closeShopUI() { if (!shopEl || shopEl.hidden) return; shopEl.hidden = true; const f = $id(shopFrom); if (f && (K.state === 'title' || K.state === 'over')) f.hidden = false; menuStats(); }
  const gunDesc = wp => wp.kind === 'throw' ? 'Throw and boom' : wp.kind === 'flame' ? 'Sets people alight' : wp.kind === 'rocket' ? (wp.shell ? 'Rapid explosive shells' : 'Blows up cars and crowds') : wp.gore === 'boom' ? 'Pops people like balloons' : wp.pierce > 2 ? 'Pierces ' + (wp.pierce > 9 ? 'everyone' : wp.pierce + ' people') : wp.head > .5 ? 'Headshot machine' : wp.pellets > 1 ? 'Blows limbs off up close' : wp.spin ? 'Spins up, then shreds' : wp.id === 'pistol' ? 'Your trusty sidearm' : 'Fast and reliable';
  const sbar = (name, k) => `<div class="ws-bar"><span>${name}</span><i><u style="width:${Math.round(Math.max(.06, Math.min(1, k)) * 100)}%"></u></i></div>`;
  function renderShop() {
    const cards = [];
    if (shopTab === 'guns') for (const wp of WEAPONS) {
      const own = S.owned.includes(wp.id), main = S.main === wp.id, shot = (wp.dmg || 0) * (wp.pellets || 1);
      const btnH = !own ? `<button class="ws-buy${S.cash < wp.price ? ' no' : ''}" data-a="gun:${wp.id}">BUY ${money(wp.price)}</button>` : main ? `<button class="ws-buy done">EQUIPPED</button>` : `<button class="ws-buy eq" data-a="main:${wp.id}">EQUIP</button>`;
      cards.push(`<div class="ws-card${own ? ' own' : ''}${wp.price >= 15000 ? ' gold' : ''}">${own ? '<span class="ws-tag">∞ AMMO</span>' : ''}<div class="ws-pic"><canvas data-gun="${wp.id}" width="340" height="128"></canvas></div><div class="ws-name">${wp.name.toUpperCase()}</div><div class="ws-txt">${gunDesc(wp)}</div>${sbar('POWER', Math.sqrt(shot / 420))}${sbar('RATE', Math.sqrt(1 / wp.rate / 30))}${sbar('RANGE', wp.range / 1500)}${btnH}</div>`);
    }
    else if (shopTab === 'up') for (const u of UPGRADES) {
      const lv = S.up[u.id] || 0, max = lv >= u.prices.length, pips = u.prices.map((_, k) => `<i style="display:inline-block;width:20px;height:20px;margin:0 4px;border-radius:50%;border:3px solid #14161c;background:${k < lv ? '#ffd23f' : '#4a505e'}"></i>`).join('');
      cards.push(`<div class="ws-card${max ? ' own' : ''}"><div class="ws-pic">${pips}</div><div class="ws-name">${u.name.toUpperCase()}</div><div class="ws-txt">${u.text}</div><div class="ws-txt" style="color:#ffd23f">Level ${lv} / ${u.prices.length}</div>${max ? '<button class="ws-buy done">MAXED</button>' : `<button class="ws-buy${S.cash < u.prices[lv] ? ' no' : ''}" data-a="up:${u.id}">BUY ${money(u.prices[lv])}</button>`}</div>`);
    }
    else if (shopTab === 'garage') for (const g of GARAGE) {
      const d = CARS[g.id], own = S.cars.includes(g.id), ride = S.ride === g.id;
      const btnH = !own ? `<button class="ws-buy${S.cash < g.price ? ' no' : ''}" data-a="car:${g.id}">BUY ${money(g.price)}</button>` : ride ? '<button class="ws-buy done">YOUR RIDE</button>' : `<button class="ws-buy eq" data-a="ride:${g.id}">MAKE IT YOUR RIDE</button>`;
      cards.push(`<div class="ws-card${own ? ' own' : ''}"><div class="ws-pic"><canvas data-car="${g.id}" width="340" height="128"></canvas></div><div class="ws-name">${d.name.toUpperCase()}</div>${sbar('SPEED', d.maxV / 650)}${sbar('ARMOR', d.hp / 760)}${sbar('GRIP', d.turn / 3.1)}${btnH}</div>`);
    }
    else for (const it of ITEMS) {
      const n = S.items[it.id] || 0, full = n >= ITEM_MAX;
      cards.push(`<div class="ws-card"><span class="ws-tag">KEY ${it.key}</span><div class="ws-pic"><canvas data-ic="${it.ic}" width="340" height="128"></canvas></div><div class="ws-name">${it.name.toUpperCase()}</div><div class="ws-txt">${it.text}</div><div class="ws-txt" style="color:#ffd23f">You have ${n} / ${ITEM_MAX}</div>${full ? '<button class="ws-buy done">FULL</button>' : `<button class="ws-buy${S.cash < it.price ? ' no' : ''}" data-a="item:${it.id}">BUY ${money(it.price)}</button>`}</div>`);
    }
    const note = { guns: 'Guns are yours forever, with unlimited ammo. EQUIP picks the gun you start each run holding.', up: 'Upgrades last forever, in both modes.', garage: 'Your ride is parked next to you when a run starts. Press C (or RIDE) in a run to call it over.', items: 'Items carry into your runs: use them with their key (or the buttons on touch).' }[shopTab];
    shopEl.innerHTML = `<div class="ws-in"><div class="ws-top"><span class="ws-title">SHOP</span><span class="ws-cash">${money(S.cash)}</span><button class="ws-x" data-a="close">BACK</button></div>
      <div class="ws-tabs">${SHOP_TABS.map(([id, n]) => `<button class="ws-tab${id === shopTab ? ' on' : ''}" data-a="tab:${id}">${n.toUpperCase()}</button>`).join('')}</div>
      <div class="ws-msg">${shopMsg && performance.now() - shopMsgT < 2500 ? shopMsg : note}</div>
      <div class="ws-grid">${cards.join('')}</div></div>`;
    for (const c of shopEl.querySelectorAll('canvas')) {
      const g = c.getContext('2d'); g.scale(2, 2);
      if (c.dataset.gun) gunIcon(g, c.dataset.gun, 85, 32, c.dataset.gun === 'sniper' || c.dataset.gun === 'rocket' ? 1.75 : 2, '#1f2229');
      else if (c.dataset.car) { g.translate(85, 32); g.rotate(-.12); carIcon(g, c.dataset.car, 0, 0, 1.45); }
      else if (c.dataset.ic) shopIcon(g, c.dataset.ic, 85, 32, 1.4);
    }
  }
  function say(s) { shopMsg = s; shopMsgT = performance.now(); }
  function spend(n) { if (S.cash < n) { say('Not enough cash yet: play a run to earn more!'); K.sfx(160, .12, 'square', .04); return false; } S.cash -= n; return true; }
  function shopClick(e) {
    const b = e.target.closest('[data-a]'); if (!b) return; K.audio && K.audio();
    const [a, id] = b.dataset.a.split(':');
    if (a === 'close') { closeShopUI(); return; }
    if (a === 'tab') { shopTab = id; shopMsg = ''; K.sfx(800, .04, 'square', .03); }
    else if (a === 'gun') { const w = WBY[id]; if (!S.owned.includes(id) && spend(w.price)) { S.owned.push(id); S.main = id; say(w.name + ' is yours forever!'); K.chime(659, [0, 4, 7, 12]); } }
    else if (a === 'main') { S.main = id; say(WBY[id].name + ' equipped'); K.sfx(900, .05, 'square', .04); }
    else if (a === 'up') { const u = UBY[id], lv = S.up[id] || 0; if (lv < u.prices.length && spend(u.prices[lv])) { S.up[id] = lv + 1; say(u.name + ' level ' + (lv + 1) + '!'); K.chime(659, [0, 4, 7, 12]); } }
    else if (a === 'car') { const g = GARAGE.find(q => q.id === id); if (!S.cars.includes(id) && spend(g.price)) { S.cars.push(id); S.ride = id; say('The ' + CARS[id].name + ' is in your garage'); K.chime(659, [0, 4, 7, 12]); } }
    else if (a === 'ride') { S.ride = id; say('The ' + CARS[id].name + ' is your ride'); K.sfx(900, .05, 'square', .04); }
    else if (a === 'item') { const it = ITEMS.find(q => q.id === id); if ((S.items[id] || 0) < ITEM_MAX && spend(it.price)) { S.items[id] = (S.items[id] || 0) + 1; say('+1 ' + it.name); K.chime(784, [0, 4, 7]); } }
    persist(); renderShop();
  }

