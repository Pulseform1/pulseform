  /* ================= DEAD HIGHWAY: the screens =================
     All DOM, over the 3D view: the garage (your fortress parked, the DRIVE button and the menus), the HUD in a level
     (level, wave, zombies left, condition, gears, distance, pause, steering), the break between waves, the shop, the
     builder (a grid of the deck to drag pieces on), expansions and tiers, the paint shop, records, the level list and
     the end screens. Every button does what it says; anything that costs gears asks first. */
  const DHU = { el: null, tab: null, E: null, toastN: 0, brkT: 0, gv: null };
  const dhuE = id => document.getElementById(id);
  const DHU_PLAY = '<svg class="dh-pa" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6c0-1.2 1.3-1.9 2.3-1.3l11 7.4c.9.6.9 2 0 2.6l-11 7.4c-1 .7-2.3 0-2.3-1.3z" fill="currentColor"/></svg>';
  const dhuG = n => `<span class="dh-g">${IC('gear')}<b>${fmt(n)}</b></span>`;
  const DHU_CSS = `.dh-tile{background:linear-gradient(180deg,#56607a 0%,#3a4254 46%,#2a303d 100%)!important;border:2px solid #0e1014!important;border-radius:16px!important;box-shadow:inset 0 2px 0 rgba(255,255,255,.22),inset 0 -5px 0 rgba(0,0,0,.32),0 5px 0 #0e1014,0 9px 14px rgba(0,0,0,.45)!important;transform:translateY(-2px);transition:transform .08s,box-shadow .08s;-webkit-text-stroke:3px #0e1014;paint-order:stroke fill;text-shadow:0 2px 0 #0e1014;gap:2px!important;padding:6px 4px 8px!important}
.dh-tile:active{transform:translateY(3px);box-shadow:inset 0 2px 0 rgba(255,255,255,.18),inset 0 -2px 0 rgba(0,0,0,.3),0 0 0 #0e1014,0 3px 6px rgba(0,0,0,.4)!important}
.dh-tile .ic3{width:46px;height:46px;margin:-4px 0 -2px;pointer-events:none;-webkit-user-drag:none}
.dh-rep{background:linear-gradient(180deg,#5cc46a 0%,#2f9a42 50%,#227a34 100%)!important}.dh-rep.full{background:linear-gradient(180deg,#4a5266,#2a303d)!important}
.dh-rep .ic3{width:40px;height:40px;margin:-4px 0 -4px}.dh-cond .dh-rep{flex-direction:row!important;gap:6px;border:2px solid #0e1014;box-shadow:inset 0 2px 0 rgba(255,255,255,.25),inset 0 -4px 0 rgba(0,0,0,.3),0 4px 0 #0e1014;-webkit-text-stroke:3px #0e1014;paint-order:stroke fill}.dh-cond .dh-rep .ic3{width:32px;height:32px;margin:-6px 0}
.dh-ban.env{top:40%}.dh-ban.env b{font-size:clamp(24px,7vw,40px);color:#9bff8a;padding:0 12px}.dh-ban.env span{color:#fff}
.dh-g4{grid-template-columns:repeat(4,1fr)!important}.dh-rep{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#fff;font:400 13px/1.1 var(--u-fh)}.dh-rep svg{width:20px;height:20px}.dh-rep .dh-g{font-size:12px}.dh-rep .dh-g svg{width:12px;height:12px}.dh-rep.full{opacity:.75}
.dh-cond{display:flex;gap:8px;align-items:center;margin:2px 0 8px}.dh-cbar{position:relative;flex:1;height:22px;border:3px solid #0e1014;border-radius:11px;background:#2c1418;overflow:hidden}.dh-cbar b{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#a6f27a,#2f9a3e)}.dh-cbar b.mid{background:linear-gradient(#ffeb7a,#d8901a)}.dh-cbar b.low{background:linear-gradient(#ff8a7a,#a82020)}.dh-cbar span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:400 12px/1 var(--u-fh);color:#fff;-webkit-text-stroke:2px #0e1014;paint-order:stroke fill}
#dhRepG{flex-direction:row;gap:6px;padding:6px 10px;font-size:13px;min-height:34px}#dhRepG svg{width:16px;height:16px}
.dh-hb{flex-wrap:wrap;gap:6px}.dh-hb .u-btn{flex:1 1 auto;min-width:0;padding-left:8px;padding-right:8px}.dh-hst{display:flex;flex-wrap:wrap;gap:3px 8px;font:800 11px/1.3 var(--u-fb);color:#aab3c0;margin:2px 0 6px}.dh-hst b{color:#ffe27a}.dh-pa{width:.9em;height:.9em;vertical-align:-.08em;margin-left:.15em;filter:drop-shadow(0 1.5px 0 rgba(255,255,255,.35))}
.dh-hp{display:flex;align-items:center;gap:0;height:38px;position:relative;filter:drop-shadow(0 3px 0 rgba(0,0,0,.45))}
.dh-hpi{position:relative;z-index:2;width:40px;height:44px;margin-right:-12px;color:#7be06a;display:grid;place-items:center}.dh-hpi svg{width:40px;height:44px}
.dh-hp.mid .dh-hpi{color:#ffd23f}.dh-hp.low .dh-hpi{color:#ff5a4a;animation:dhBeat .7s infinite}
.dh-hpb{position:relative;flex:1;height:26px;border:3px solid #0e1014;border-radius:0 14px 14px 0;background:linear-gradient(#1b0f12,#2c1418);overflow:hidden;box-shadow:inset 0 3px 6px rgba(0,0,0,.6)}
.dh-hpb i,.dh-hpb b{position:absolute;left:0;top:0;bottom:0}
.dh-hpb i{background:#fff3d0;transition:width .5s .35s ease-out;opacity:.85}
.dh-hpb b{background:linear-gradient(#a6f27a 0%,#5fd04e 45%,#2f9a3e 100%);transition:width .12s;box-shadow:inset -2px 0 0 rgba(0,0,0,.25)}
.dh-hp.mid .dh-hpb b{background:linear-gradient(#ffeb7a 0%,#ffc83a 45%,#d8901a 100%)}
.dh-hp.low .dh-hpb b{background:linear-gradient(#ff8a7a 0%,#f04a3a 45%,#a82020 100%);animation:dhLow .7s infinite alternate}
.dh-hpb s{position:absolute;left:0;top:0;height:8px;background:repeating-linear-gradient(-45deg,#9ae4ff 0 5px,#4ab8f0 5px 10px);box-shadow:0 0 8px #7fd0ff;transition:width .15s;border-radius:0 4px 4px 0}
.dh-hpb u{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 2px),rgba(14,16,20,.55) calc(10% - 2px) 10%);pointer-events:none}
.dh-hpb em{position:absolute;left:4px;right:4px;top:2px;height:35%;border-radius:8px;background:linear-gradient(rgba(255,255,255,.4),rgba(255,255,255,0));pointer-events:none}
.dh-hpb span{position:absolute;left:18px;top:0;bottom:0;display:flex;align-items:center;font:400 13px/1 var(--u-fh);letter-spacing:.04em;color:#fff;-webkit-text-stroke:2.5px #0e1014;paint-order:stroke fill}
.dh-hpn{position:relative;margin-left:-10px;min-width:58px;height:32px;padding:0 9px 0 12px;border:3px solid #0e1014;border-radius:12px;background:linear-gradient(#3a404c,#252a33);display:flex;align-items:baseline;justify-content:center;gap:1px;line-height:26px}
.dh-hpn b{font:400 17px/26px var(--u-fh);color:#fff}.dh-hpn small{font:800 10px/26px var(--u-fb);color:#aab3c0}
.dh-hp.hit .dh-hpb{animation:dhShake .25s}.dh-hp.hit .dh-hpb b{filter:brightness(1.7)}
.dh-vig{position:absolute;inset:0;pointer-events:none!important;opacity:0;transition:opacity .4s;background:radial-gradient(ellipse at center,transparent 55%,rgba(200,20,20,.45) 100%)}.dh-vig.on{opacity:1;animation:dhLow .7s infinite alternate}
@keyframes dhBeat{50%{transform:scale(1.15)}}@keyframes dhLow{to{filter:brightness(1.35)}}
.u-btn.pri .dh-g,.u-btn.pri .dh-g b,.dh-go .dh-g b{color:var(--u-ink)!important}.dh-lk{display:flex;align-items:flex-start;gap:5px;font-size:11px;line-height:1.25;color:#c9b38a;margin:2px 0 6px;white-space:normal;overflow-wrap:anywhere}.dh-lk svg{width:13px;height:13px;flex:none;margin-top:1px}
body:has(#dhUI:not([hidden])) #wcTapPill{display:none!important}
#dhUI{position:fixed;inset:0;z-index:40;pointer-events:none;font-family:var(--u-fb);color:#fff;-webkit-user-select:none;user-select:none}
#dhUI>*{pointer-events:auto}
#dhUI .dh-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px}
#dhUI .dh-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border:var(--u-bd);border-radius:99px;background:rgba(17,19,24,.88);font:400 17px/1 var(--u-fh);box-shadow:var(--u-sh1)}
.dh-g{display:inline-flex;align-items:center;gap:4px;color:#ffd23f}.dh-g svg{color:#e0a020}.dh-g b{font:400 1em/1 var(--u-fh);color:#ffe27a}
#dhUI .dh-ib{width:44px;height:44px;border:var(--u-bd);border-radius:12px;background:var(--u-bg3);color:#fff;font:400 20px/1 var(--u-fh);display:grid;place-items:center;box-shadow:var(--u-sh1);cursor:pointer}
#dhUI .dh-title{flex:1;min-width:0;text-align:center;font:400 22px/1 var(--u-fh);color:#ffb347;-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill;text-shadow:0 3px 0 var(--u-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dhUI .dh-sub{font:700 12px/1.2 var(--u-fb);color:var(--u-sub)}
.dh-gar{position:absolute;left:0;right:0;bottom:0;padding:10px 12px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(10,11,15,.88) 26%);display:flex;flex-direction:column;gap:9px;align-items:stretch}
.dh-name{text-align:center;font:400 24px/1 var(--u-fh);-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill;text-shadow:0 3px 0 var(--u-ink)}
.dh-tier{text-align:center;font:800 13px/1.2 var(--u-fb);color:#ffd27a}
.dh-drive{border:var(--u-bd);border-radius:18px;padding:12px;background:linear-gradient(#ffb347,#ff8a1e 55%,#d8640e);color:var(--u-ink);font:400 30px/1 var(--u-fh);box-shadow:0 6px 0 var(--u-ink),inset 0 3px 0 rgba(255,255,255,.45);cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px}
.dh-drive small{font:800 12px/1 var(--u-fb);color:#3a1a00}
.dh-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.dh-tile{border:var(--u-bd);border-radius:14px;padding:8px 4px 7px;background:linear-gradient(#3a4050,#262a34);color:#fff;font:400 15px/1 var(--u-fh);box-shadow:var(--u-sh1);display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;position:relative}
.dh-tile svg{font-size:22px;color:#ffb347;-webkit-text-stroke:0}.dh-tile i{position:absolute;top:-6px;right:-4px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:var(--u-red);border:2px solid var(--u-ink);font:800 11px/14px var(--u-fb);font-style:normal}
.dh-hud{position:absolute;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top)) 10px 0;display:flex;flex-direction:column;gap:6px;pointer-events:none}
.dh-hud>*{pointer-events:auto}
.dh-hr{display:flex;align-items:center;gap:7px}
.dh-lv{font:400 18px/1 var(--u-fh);-webkit-text-stroke:3px var(--u-ink);paint-order:stroke fill}
.dh-lv small{display:block;font:800 11px/1.3 var(--u-fb);-webkit-text-stroke:0;color:#d8dde6}
.dh-left{margin-left:auto;text-align:right;white-space:nowrap;min-width:0}#dhGP{flex:none}@media (max-width:380px){.dh-lv{font-size:15px}.dh-lv small{font-size:10px}}
.dh-bar{position:relative;height:16px;border:3px solid var(--u-ink);border-radius:10px;background:#2a1012;overflow:hidden;box-shadow:var(--u-sh1)}
.dh-bar b{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#7be06a,#3c9e48);transition:width .15s}
.dh-bar.low b{background:linear-gradient(#ffb347,#e8383d)}
.dh-bar s{position:absolute;left:0;top:0;height:5px;background:#7fd0ff;opacity:.95}
.dh-bar span{position:absolute;inset:0;text-align:center;font:800 10px/10px var(--u-fb);color:#fff;text-shadow:0 1px 0 #000}
.dh-bar.hit{animation:dhShake .25s}@keyframes dhShake{25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
.dh-boss{display:none;text-align:center}.dh-boss.on{display:block}.dh-boss p{margin:0 0 3px;font:400 15px/1 var(--u-fh);color:#ffd040;-webkit-text-stroke:3px var(--u-ink);paint-order:stroke fill}
.dh-boss .dh-bar b{background:linear-gradient(#ffd040,#d8640e)}
.dh-steer{position:absolute;left:0;right:0;bottom:0;top:30%;touch-action:none}
.dh-hint{position:absolute;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:6px 14px;border-radius:99px;background:rgba(10,11,15,.7);font:800 13px/1 var(--u-fb);pointer-events:none;transition:opacity .6s}
.dh-auto{position:absolute;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));border:var(--u-bd);border-radius:12px;padding:8px 12px;background:var(--u-bg3);color:#fff;font:400 15px/1 var(--u-fh);box-shadow:var(--u-sh1)}
.dh-auto.on{background:var(--u-green)}
.dh-dist{position:absolute;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));font:400 16px/1 var(--u-fh);-webkit-text-stroke:3px var(--u-ink);paint-order:stroke fill;pointer-events:none}
.dh-ban{position:absolute;left:0;right:0;top:34%;text-align:center;pointer-events:none;animation:dhBan 2.2s ease-out forwards}
.dh-ban b{display:block;font:400 clamp(34px,10vw,56px)/1 var(--u-fh);color:#ffb347;-webkit-text-stroke:6px var(--u-ink);paint-order:stroke fill;text-shadow:0 5px 0 var(--u-ink)}
.dh-ban span{display:block;margin-top:6px;font:400 18px/1.1 var(--u-fh);-webkit-text-stroke:3px var(--u-ink);paint-order:stroke fill}
.dh-ban.red b{color:#ff4a3a}.dh-ban.gold b{color:#ffd040}
@keyframes dhBan{0%{opacity:0;transform:scale(1.6)}12%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-20px)}}
.dh-sheet{position:absolute;left:0;right:0;bottom:0;max-height:86%;display:flex;flex-direction:column;background:linear-gradient(#22262f,#15171c);border-top:3px solid var(--u-ink);border-radius:20px 20px 0 0;box-shadow:0 -8px 24px rgba(0,0,0,.5);padding:12px 12px calc(12px + env(safe-area-inset-bottom));animation:dhUp .25s cubic-bezier(.2,.9,.3,1)}
.dh-sheet.full{top:0;max-height:none;border-radius:0;padding-top:calc(10px + env(safe-area-inset-top))}
@keyframes dhUp{from{transform:translateY(40px);opacity:0}}
.dh-sh{display:flex;align-items:center;gap:8px;margin-bottom:8px}.dh-sh h2{flex:1;margin:0;font:400 24px/1 var(--u-fh);-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill}
.dh-tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;flex:none;scrollbar-width:none}.dh-tabs::-webkit-scrollbar{display:none}
.dh-tabs button{flex:none;border:2px solid var(--u-ink);border-radius:99px;padding:6px 12px;background:var(--u-bg3);color:#cfd5df;font:400 14px/1 var(--u-fh)}
.dh-tabs button.on{background:#ffb347;color:var(--u-ink)}
.dh-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;min-height:0;padding-bottom:6px}
.dh-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:9px}
.dh-card{position:relative;border:var(--u-bd);border-radius:14px;background:linear-gradient(#2e3340,#22262f);padding:8px;display:flex;flex-direction:column;gap:5px;box-shadow:var(--u-sh1)}
.dh-card.lock{opacity:.62}
.dh-card .pic{height:92px;display:grid;place-items:center;background:radial-gradient(circle at 50% 60%,rgba(255,180,70,.18),transparent 65%);border-radius:10px}
.dh-card .pic img{max-width:100%;max-height:92px}
.dh-card h3{margin:0;font:400 16px/1 var(--u-fh)}.dh-card p{margin:0;font:700 11px/1.25 var(--u-fb);color:var(--u-sub)}
.dh-card .row{display:flex;align-items:center;justify-content:space-between;gap:6px}
.dh-tag{font:800 10px/1 var(--u-fb);padding:3px 6px;border-radius:6px;background:var(--u-bg4);color:#dfe4ec}
.dh-tag.own{background:var(--u-green)}.dh-tag.leg{background:#a35cff}
.dh-list{display:flex;flex-direction:column;gap:8px}
.dh-li{display:flex;align-items:center;gap:10px;border:var(--u-bd);border-radius:14px;background:#262a34;padding:9px 10px}
.dh-li .tx{flex:1;min-width:0}.dh-li h3{margin:0;font:400 16px/1.1 var(--u-fh)}.dh-li p{margin:2px 0 0;font:700 11.5px/1.3 var(--u-fb);color:var(--u-sub)}
.dh-li.done{border-color:#3c9e48}.dh-pips{display:flex;gap:3px;margin-top:4px}.dh-pips i{width:14px;height:6px;border-radius:3px;background:#3a4050}.dh-pips i.on{background:#ffb347}
.dh-prog{height:6px;border-radius:3px;background:#3a4050;margin-top:5px;overflow:hidden}.dh-prog b{display:block;height:100%;background:#7be06a}
.dh-dlg{position:absolute;inset:0;background:rgba(5,6,9,.72);display:grid;place-items:center;padding:20px;z-index:5}
.dh-dlg>div{width:min(360px,100%);border:var(--u-bd);border-radius:18px;background:#22262f;padding:16px;text-align:center;box-shadow:var(--u-sh3)}
.dh-dlg h3{margin:0 0 8px;font:400 22px/1.1 var(--u-fh)}.dh-dlg p{margin:0 0 14px;font:700 14px/1.35 var(--u-fb);color:#d8dde6}
.dh-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.dh-end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;background:rgba(8,9,12,.78);text-align:center;animation:dhFade .3s}
@keyframes dhFade{from{opacity:0}}
.dh-end h1{margin:0;font:400 clamp(34px,10vw,50px)/1 var(--u-fh);color:#ffb347;-webkit-text-stroke:6px var(--u-ink);paint-order:stroke fill;text-shadow:0 5px 0 var(--u-ink)}
.dh-end.fail h1{color:#ff5a4a}
.dh-end .card{width:min(380px,100%);border:var(--u-bd);border-radius:18px;background:#22262f;padding:12px;display:flex;flex-direction:column;gap:7px}
.dh-end .ln{display:flex;justify-content:space-between;font:800 14px/1.2 var(--u-fb)}
.dh-end .big{font:400 30px/1 var(--u-fh);color:#ffe27a}
.dh-unl{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.dh-unl span{padding:4px 8px;border-radius:8px;background:#3a2a5a;border:2px solid #a35cff;font:800 12px/1 var(--u-fb)}
.dh-brk{position:absolute;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));border:var(--u-bd);border-radius:18px;background:rgba(24,27,34,.95);padding:10px;display:flex;flex-direction:column;gap:8px;box-shadow:var(--u-sh3);animation:dhUp .25s}
.dh-brk h3{margin:0;text-align:center;font:400 20px/1 var(--u-fh);color:#7be06a}
.dh-brk .dh-grid button{font-size:13px}
.dh-go{border:var(--u-bd);border-radius:14px;padding:11px;background:linear-gradient(#ffb347,#ff8a1e);color:var(--u-ink);font:400 22px/1 var(--u-fh);box-shadow:var(--u-sh2)}
.dh-toasts{position:absolute;left:50%;top:calc(96px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:min(340px,90vw)}
.dh-toast{padding:7px 12px;border:2px solid var(--u-ink);border-radius:12px;background:rgba(20,22,28,.94);font:800 13px/1.25 var(--u-fb);display:flex;gap:7px;align-items:center;animation:dhUp .25s}
.dh-toast svg{color:#ffb347;flex:none;font-size:18px}
.dh-pop{position:absolute;font:400 20px/1 var(--u-fh);color:#ffe27a;-webkit-text-stroke:3px var(--u-ink);paint-order:stroke fill;pointer-events:none;animation:dhPop .9s ease-out forwards}
.dh-pop.red{color:#ff5a4a;font-size:26px}.dh-pop.gem{color:#ff7ad8;font-size:28px;text-shadow:0 0 12px #ff4dd2}
@keyframes dhPop{0%{opacity:0;transform:translate(-50%,0) scale(.6)}15%{opacity:1;transform:translate(-50%,-10px) scale(1.15)}100%{opacity:0;transform:translate(-50%,-60px) scale(1)}}
.dh-g.bump{animation:dhBump .25s}@keyframes dhBump{50%{transform:scale(1.25)}}
.dh-bld{position:absolute;left:0;right:0;bottom:0;top:calc(64px + env(safe-area-inset-top));display:flex;flex-direction:column;background:#15171c;border-top:3px solid var(--u-ink);border-radius:18px 18px 0 0;padding:8px 8px calc(8px + env(safe-area-inset-bottom))}
.dh-bld canvas{flex:1;min-height:0;width:100%;touch-action:none;border-radius:12px;background:#0c0d10}
.dh-acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-height:46px;padding-top:6px}
.dh-acts .u-btn{padding:7px 10px;font-size:14px;flex:none}
.dh-acts .msg{flex:1 1 100%;min-width:120px;font:800 12px/1.25 var(--u-fb);color:var(--u-sub)}
.dh-tray{display:flex;gap:6px;overflow-x:auto;padding-top:6px;min-height:58px;scrollbar-width:none}
.dh-tray button{flex:none;width:64px;border:2px solid var(--u-ink);border-radius:10px;background:#262a34;color:#fff;font:800 9px/1.1 var(--u-fb);padding:3px;display:flex;flex-direction:column;align-items:center;gap:1px}
.dh-tray img{width:52px;height:38px;object-fit:contain}
.dh-tray .none{font:700 12px/1.3 var(--u-fb);color:var(--u-dim);padding:10px}
.dh-sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.dh-swc{border:var(--u-bd);border-radius:12px;background:#262a34;padding:6px;text-align:center;font:800 11px/1.2 var(--u-fb);display:flex;flex-direction:column;gap:4px;align-items:center;cursor:pointer}
.dh-swc .chip{width:100%;height:34px;border-radius:8px;border:2px solid var(--u-ink)}
.dh-swc.on{border-color:#ffb347;box-shadow:0 0 0 2px #ffb347}.dh-swc.lock{opacity:.55}
.dh-lvls{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:6px}
.dh-lvls button{border:2px solid var(--u-ink);border-radius:10px;padding:8px 0;font:400 17px/1 var(--u-fh);color:#fff;box-shadow:0 3px 0 var(--u-ink)}
.dh-lvls button.next{background:#ff8a1e!important;color:var(--u-ink)}
.dh-intro{position:absolute;inset:0;display:grid;place-items:center;background:rgba(6,7,10,.75);padding:18px}
.dh-intro>div{width:min(390px,100%);border:var(--u-bd);border-radius:20px;background:#22262f;padding:16px;display:flex;flex-direction:column;gap:9px}
.dh-intro h2{margin:0;text-align:center;font:400 28px/1 var(--u-fh);color:#ffb347;-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill}
.dh-intro p{margin:0;font:700 14px/1.4 var(--u-fb);color:#dfe4ec}
.dh-stat{display:grid;grid-template-columns:1fr auto;gap:6px 10px;font:800 13px/1.2 var(--u-fb)}.dh-stat span:nth-child(even){color:#ffe27a;text-align:right}
.dh-input{width:100%;box-sizing:border-box;border:var(--u-bd);border-radius:10px;padding:9px;background:#0f1115;color:#fff;font:800 16px/1 var(--u-fb)}
/* the garage */
.dh-gar{padding:0 12px calc(12px + env(safe-area-inset-bottom))!important;gap:8px!important;background:linear-gradient(rgba(10,11,15,0),rgba(10,11,15,.72) 64px,rgba(12,13,18,.96) 150px)!important}
#dhUI .dh-top{background:linear-gradient(rgba(10,11,15,.55),rgba(10,11,15,0))}
#dhUI .dh-title{font-size:24px!important;letter-spacing:.03em;color:#ffc24a!important;-webkit-text-stroke:5px #0e1014!important;text-shadow:0 3px 0 #0e1014,0 0 18px rgba(255,150,40,.35)!important;overflow:visible!important}
.dh-plate{display:flex;align-items:center;gap:10px;padding-top:28px}
.dh-tb{flex:none;width:54px;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;font:400 26px/1 var(--u-fh);color:#3a2200;background:linear-gradient(#ffe68a,#ffb92e 55%,#d8840e);clip-path:polygon(50% 0,100% 18%,100% 70%,50% 100%,0 70%,0 18%);filter:drop-shadow(0 3px 0 #0e1014);position:relative}
.dh-tb small{font:800 8.5px/1 var(--u-fb);letter-spacing:.12em;margin-bottom:1px;opacity:.85}
.dh-pn{min-width:0;flex:1}
.dh-gar .dh-name{text-align:left!important;font-size:25px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:2px 0 3px}
.dh-gar .dh-tier{text-align:left!important;font:800 12.5px/1.2 var(--u-fb)!important;color:#c9d2df!important;letter-spacing:.03em}.dh-gar .dh-tier span{color:#ffd27a}
.dh-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.dh-stats span{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px 5px;border-radius:12px;background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.08);font:800 9.5px/1 var(--u-fb);letter-spacing:.1em;color:#97a2b3}
.dh-stats b{font:400 18px/1 var(--u-fh);color:#fff;letter-spacing:.01em}
.dh-gar .dh-cond{margin:0!important}
.dh-gar .dh-cbar{height:30px!important;border-radius:15px!important;background:linear-gradient(#1b0f12,#2c1418)!important;box-shadow:inset 0 3px 6px rgba(0,0,0,.6),0 3px 0 rgba(0,0,0,.4)}
.dh-gar .dh-cbar b{background:linear-gradient(#a6f27a 0%,#5fd04e 45%,#2f9a3e 100%)!important;box-shadow:inset -2px 0 0 rgba(0,0,0,.25)}
.dh-gar .dh-cbar.mid b{background:linear-gradient(#ffeb7a 0%,#ffc83a 45%,#d8901a 100%)!important}.dh-gar .dh-cbar.low b{background:linear-gradient(#ff8a7a 0%,#f04a3a 45%,#a82020 100%)!important}
.dh-gar .dh-cbar u{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 2px),rgba(14,16,20,.5) calc(10% - 2px) 10%)}
.dh-gar .dh-cbar em{position:absolute;left:6px;right:6px;top:3px;height:35%;border-radius:8px;background:linear-gradient(rgba(255,255,255,.45),rgba(255,255,255,0))}
.dh-gar .dh-cbar span{font-size:14px!important;-webkit-text-stroke:3px #0e1014!important;z-index:1}
.dh-gar .dh-rep{height:42px;padding:0 12px!important;border-radius:14px!important}
.dh-drive{flex-direction:row!important;align-items:center!important;gap:12px!important;padding:10px 12px!important;border-radius:20px!important;border:3px solid #0e1014!important;background:linear-gradient(180deg,#ffd36a 0%,#ffa62e 38%,#ff7d14 70%,#d8580a 100%)!important;box-shadow:inset 0 3px 0 rgba(255,255,255,.55),inset 0 -6px 0 rgba(120,40,0,.35),0 6px 0 #0e1014,0 12px 22px rgba(255,120,20,.28)!important;position:relative;overflow:hidden;transform:translateY(-3px);transition:transform .08s,box-shadow .08s;text-align:left}
.dh-drive:active{transform:translateY(2px);box-shadow:inset 0 3px 0 rgba(255,255,255,.55),inset 0 -6px 0 rgba(120,40,0,.35),0 1px 0 #0e1014!important}
.dh-drive::after{content:"";position:absolute;top:0;bottom:0;width:38%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.4),transparent);transform:skewX(-20deg);animation:dhShine 3.6s ease-in-out infinite;pointer-events:none}
@keyframes dhShine{0%,62%{left:-60%}100%{left:130%}}
.dh-dp{flex:none;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 50% 35%,#3a2a1a,#1a0f06);border:3px solid #0e1014;box-shadow:inset 0 2px 0 rgba(255,255,255,.15),0 2px 0 rgba(0,0,0,.3);color:#ffc24a}
.dh-dp svg{width:26px;height:26px;margin-left:4px;filter:drop-shadow(0 0 6px rgba(255,180,60,.6))}
.dh-dt{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;font:400 34px/1 var(--u-fh);color:#1a0f06;letter-spacing:.02em;text-shadow:0 2px 0 rgba(255,255,255,.35)}
.dh-dt small{font:800 12.5px/1.15 var(--u-fb)!important;color:#4a2200!important;letter-spacing:0;text-shadow:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dh-dl{flex:none;min-width:62px;padding:6px 8px 7px;border-radius:14px;background:#1a0f06;border:2px solid #0e1014;color:#ffd36a;display:flex;flex-direction:column;align-items:center;font:400 28px/1 var(--u-fh);box-shadow:inset 0 2px 0 rgba(255,255,255,.12)}
.dh-dl small{font:800 8.5px/1 var(--u-fb)!important;letter-spacing:.14em;color:#c9a060!important;margin-bottom:2px}
.dh-dl em{font:800 8px/1.1 var(--u-fb);font-style:normal;color:#ff8a7a;margin-top:3px;text-align:center;max-width:70px}
.dh-gar .dh-grid{gap:9px!important}
.dh-gar .dh-tile{font-size:16px!important}
.dh-tile[data-c=b]{background:linear-gradient(180deg,#5a8ff0 0%,#3366cc 50%,#244c9e 100%)!important}
.dh-tile[data-c=r]{background:linear-gradient(180deg,#f07a5a 0%,#cc4a33 50%,#9e3224 100%)!important}
.dh-tile[data-c=g]{background:linear-gradient(180deg,#6ad27a 0%,#36a04a 50%,#267a36 100%)!important}
.dh-tile[data-c=p]{background:linear-gradient(180deg,#b07af0 0%,#7f4acc 50%,#5f349e 100%)!important}
.dh-tile[data-c=t]{background:linear-gradient(180deg,#4ac8cc 0%,#22949a 50%,#18707a 100%)!important}
.dh-tile[data-c=y]{background:linear-gradient(180deg,#ffd25a 0%,#e0a020 50%,#a87210 100%)!important}
.dh-tile[data-c]::before{content:"";position:absolute;left:6px;right:6px;top:3px;height:38%;border-radius:12px 12px 20px 20px;background:linear-gradient(rgba(255,255,255,.28),rgba(255,255,255,0));pointer-events:none}
.dh-tile .ic3{filter:drop-shadow(0 3px 2px rgba(0,0,0,.4))}
@media (max-height:600px){.dh-stats{display:none}.dh-plate{padding-top:18px}.dh-dp{width:44px;height:44px}.dh-dt{font-size:30px}}

`;
  function dhuCss() { if (dhuE('dhCss')) return; const s = document.createElement('style'); s.id = 'dhCss'; s.textContent = DHU_CSS; document.head.appendChild(s); }
  function dhUiEnter() {
    dhuCss(); if (!DHU.el) { DHU.el = document.createElement('div'); DHU.el.id = 'dhUI'; DHU.el.className = 'u-ui'; document.body.appendChild(DHU.el); }
    DHU.el.hidden = false; DHU.tab = null; DH.cover = false; dhuGarage();
    if (!dhS().intro) dhuIntro();
  }
  function dhUiExit() { if (DHU.el) { DHU.el.innerHTML = ''; DHU.el.hidden = true; } DHU.E = null; DH.cover = false; clearInterval(DHU.brkI); }
  const dhuClick = (el, f) => { el.addEventListener('click', e => { e.stopPropagation(); try { K.audio && K.audio(); } catch (er) {} dhSfx('ui'); f(e); }); };
  function dhuToast(text, icon) {
    let box = DHU.el && DHU.el.querySelector('.dh-toasts'); if (!DHU.el) return; if (!box) { box = document.createElement('div'); box.className = 'dh-toasts'; DHU.el.appendChild(box); }
    const t = document.createElement('div'); t.className = 'dh-toast'; t.innerHTML = IC(icon || 'star') + '<span>' + esc(text) + '</span>'; box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = 0; setTimeout(() => t.remove(), 450); }, 2600);
  }
  function dhuAchToast(a) { dhuToast(`Achievement: ${a.n}  +${fmt(a.g)} gears`, 'trophy'); }
  // a confirm dialog (spending gears, selling); f runs on yes
  function dhuAsk(title, text, yes, f, red) {
    const d = document.createElement('div'); d.className = 'dh-dlg'; d.innerHTML = `<div><h3>${esc(title)}</h3><p>${text}</p><div class="dh-row"><button class="u-btn" data-a="n">Cancel</button><button class="u-btn ${red ? 'red' : 'pri'}" data-a="y">${yes}</button></div></div>`;
    DHU.el.appendChild(d); d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b && e.target !== d) return; e.stopPropagation(); d.remove(); if (b && b.dataset.a === 'y') { try { K.audio && K.audio(); } catch (er) {} f(); } });
  }
  function dhuNoGears(n) { dhSfx('no'); dhuToast(`You need ${fmt(n - dhS().gears)} more gears`, 'gear'); }

  /* ---------- the garage ---------- */
  function dhuGarage() {
    if (!DH.run) dhUcOff(); DH.ph = 'garage'; DH.cover = false; DHU.tab = null; const d0 = dhS(); if (d0 && typeof dhUcTierL === 'function') d0.tier = Math.max(d0.tier || 0, dhUcTierL((d0.best || 0) + 1));   // the tier is earned on the road now
    const d = dhS(), T = DH_TIERS[d.tier], L = d.cur, env = dhEnvOf(L);
    try { dhWorldSetEnv(env); } catch (e) {}
    // regions reached before the world map existed (or since the last visit) are found and paid for once
    try { const up = dhRegCatchUp(); if (up.length) { let g = 0; for (const u of up) g += u.g; setTimeout(() => dhuToast(`World map: +${fmt(g)} gears for regions you have reached`, 'gear'), 700); } } catch (e) {}
    try { dhuCraftCatchUp(); } catch (e) {}
    try { dhuCrewGate(); } catch (e) {}   // survivors (97j)
    const newAch = 0;
    const hk = Math.round(d.hpK * 100), cls = d.hpK < .3 ? 'low' : d.hpK < .6 ? 'mid' : '', note = L % 10 === 0 ? 'Milestone boss' : L % 5 === 0 ? 'Challenge wave' : d.lr[L] ? 'Replay' : '';
    DHU.el.innerHTML = `<div class="dh-top"><button class="dh-ib" id="dhX" aria-label="Back to the menu">${IC('back')}</button><div class="dh-title">DEAD HIGHWAY</div><span class="dh-pill" id="dhGP">${dhuG(d.gears)}</span></div>
      <div class="dh-gar">
      <div class="dh-plate"><div class="dh-tb" title="Tier ${d.tier + 1} of 10"><small>TIER</small>${d.tier + 1}</div><div class="dh-pn"><div class="dh-name">${esc(d.name || 'The Rolling Fortress')}</div><div class="dh-tier">${esc(T.n)}${d.title ? ' · <span>' + esc(d.title) + '</span>' : ''}</div></div></div>
      <div class="dh-stats"><span><b>${fmt(d.best)}</b>BEST LEVEL</span><span><b>${(d.st.dist / DH_MILE_U).toFixed(d.st.dist / DH_MILE_U < 100 ? 1 : 0)}</b>MILES</span><span><b>${fmt(d.st.kills)}</b>ZOMBIES</span></div>
      <div class="dh-cond"><div class="dh-cbar ${cls}"><b style="width:${hk}%"></b><u></u><em></em><span>CONDITION ${hk}%</span></div><button class="u-btn dh-rep" id="dhRepG"></button></div>
      <button class="dh-drive" id="dhGo"><span class="dh-dp">${DHU_PLAY}</span><span class="dh-dt">DRIVE<small>${esc(env.n)}</small></span><span class="dh-dl"><small>LEVEL</small>${L}${note ? `<em>${note}</em>` : ''}</span></button>
      <div class="dh-cc"><div class="dh-cch"><b>CONVOY COMMAND CENTER</b><button id="dhCC"><i></i>OVERVIEW</button></div><div class="dh-grid g5" style="grid-template-columns:repeat(3,1fr)">
        <button class="dh-tile" data-v="map" data-c="t">${IC3('map')}Map</button><button class="dh-tile" data-v="skins" data-c="p">${IC3('skins')}Skins${dhSkClaimable() ? '<i>!</i>' : ''}</button><button class="dh-tile" data-v="records" data-c="y">${IC3('trophy')}Records</button>
      </div></div></div>`;
    dhuClick(dhuE('dhX'), () => dhClose()); dhuClick(dhuE('dhGo'), () => dhuStart(L)); dhuRepBtn(dhuE('dhRepG'), () => dhuGarage());
    for (const b of DHU.el.querySelectorAll('.dh-tile')) dhuClick(b, () => dhuOpen(b.dataset.v));
    dhuClick(dhuE('dhCC'), () => dhuCcHome());
    try { dhuZoomMount(); } catch (e) {}   // zoom and the section picker (97i)
    DHW.camSnap = false;
  }
  const dhuExpReady = () => { const d = dhS(); return (!dhTierWhy() && dhTierNext() && d.gears >= dhTierNext().cost) || (dhPlats().length < dhPlatMax() && d.gears >= dhPlatCost('std')); };
  function dhuIntro() {
    const w = document.createElement('div'); w.className = 'dh-intro'; w.innerHTML = `<div><h2>DEAD HIGHWAY</h2>
      <p>Your fortress never stops rolling. The dead pour onto the highway and try to climb aboard: the equipment on your deck fights them off.</p>
      <p><b>Drag</b> left and right to steer (or leave <b>Auto</b> on). Dodge wrecks, line up the plow, survive every wave.</p>
      <p>Defeated zombies drop <b>gears</b>: spend them on equipment, a bigger fortress and new looks. Glowing <b style="color:#ff5a4a">red zombies</b> are rare: each one gives a Red Gem.</p>
      <button class="dh-go" id="dhIn">LET'S ROLL</button></div>`;
    DHU.el.appendChild(w); dhuClick(w.querySelector('#dhIn'), () => { w.remove(); dhS().intro = true; dhSave(); });
  }
  function dhuGP() { const g = dhuE('dhGP'); if (g) g.innerHTML = dhuG(dhS().gears); }

  /* ---------- in a level ---------- */
  function dhuStart(L) { dhRunStart(L); dhuHud(); const r = DH.run; dhuBanner('LEVEL ' + r.L, r.lv.env.n, ''); }
  function dhuHud() {
    DHU.tab = null; DH.cover = false; const r = DH.run;
    DHU.el.innerHTML = `<div class="dh-steer" id="dhSteer"></div>
      <div class="dh-hud"><div class="dh-hr"><button class="dh-ib" id="dhP" aria-label="Pause">II</button><div class="dh-lv" id="dhLv"></div><div class="dh-lv dh-left" id="dhLeft"></div><span class="dh-pill" id="dhGP">${dhuG(dhS().gears)}</span></div>
      <div class="dh-hp" id="dhHp"><div class="dh-hpi"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2.5l11 4v8.6c0 7-4.7 12.2-11 14.4C9.7 27.3 5 22.1 5 15.1V6.5z" fill="#2e3440" stroke="#0e1014" stroke-width="2"/><path d="M16 6l7.6 2.8v6.4c0 5-3.2 8.9-7.6 10.6-4.4-1.7-7.6-5.6-7.6-10.6V8.8z" fill="currentColor"/><path d="M11 15.5h10M16 10.5v10" stroke="#0e1014" stroke-width="2.6" stroke-linecap="round"/></svg></div><div class="dh-hpb"><i></i><b></b><s></s><u></u><em></em><span>FORTRESS</span></div><div class="dh-hpn"><b>0</b><small>/0</small></div></div><div class="dh-xp" id="dhXp" hidden><b></b><span>NEXT UPGRADE</span><em></em></div><div class="dh-boss" id="dhBoss"><p></p><div class="dh-bar"><b></b></div></div></div>
      <div class="dh-vig" id="dhVig"></div><div class="dh-dist" id="dhDist"></div><div class="dh-hint" id="dhHint">Drag to steer</div>`;
    dhuClick(dhuE('dhP'), () => dhuPause());
    const st = dhuE('dhSteer'); let sx = 0, s0 = 0, id = null;
    st.addEventListener('pointerdown', e => { if (!DH.run) return; id = e.pointerId; sx = e.clientX; s0 = DH.run.F.x; st.setPointerCapture(id); const h = dhuE('dhHint'); if (h) h.style.opacity = 0; });
    st.addEventListener('pointermove', e => { if (e.pointerId !== id || !DH.run) return; const k = (DH_RW * 2) / Math.max(320, innerWidth) * 1.25; dhSteer(s0 + (e.clientX - sx) * k); });
    const up = e => { if (e.pointerId === id) id = null; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    setTimeout(() => { const h = dhuE('dhHint'); if (h) h.style.opacity = 0; }, 4000);
    dhuHudTick(true);
  }
  // the HUD's numbers, a few times a second (from the frame loop)
  function dhuHudTick(force) {
    const r = DH.run; if (!r || !DHU.el) return; if (!force && (DHU.hT = (DHU.hT || 0) + 1) % 6) return;
    const lv = dhuE('dhLv'); if (!lv) return;
    const wn = Math.max(1, r.wi + 1); lv.innerHTML = `LEVEL ${r.L}<small>Wave ${Math.min(wn, r.lv.nW)}/${r.lv.nW}${r.wave && r.wave.chal ? ' · ' + esc(r.wave.chal.n) : ''}</small>`;
    const alive = r.zs.reduce((n, z) => n + (z.die ? 0 : 1), 0), left = r.ph === 'wave' ? r.left + alive : 0;
    dhuE('dhLeft').innerHTML = r.ph === 'wave' ? `${IC('zombie')} ${left}<small>zombies left</small>` : r.ph === 'break' ? `CLEAR<small>wave done</small>` : '';
    const hp = dhuE('dhHp'), k = Math.max(0, r.F.hp / r.F.max), pc = (k * 100).toFixed(1) + '%';
    hp.querySelector('.dh-hpb b').style.width = pc; hp.querySelector('.dh-hpb i').style.width = pc;
    hp.querySelector('.dh-hpb s').style.width = (r.F.shMax ? r.F.sh / r.F.shMax * 100 : 0).toFixed(1) + '%';
    hp.querySelector('.dh-hpn b').textContent = fmt(Math.ceil(r.F.hp)); hp.querySelector('.dh-hpn small').textContent = '/' + fmt(Math.round(r.F.max));
    hp.querySelector('.dh-hpb span').textContent = r.F.sh > 0 ? 'FORTRESS · SHIELD ' + Math.ceil(r.F.sh) : 'FORTRESS ' + Math.ceil(k * 100) + '%';
    hp.classList.toggle('mid', k < .6 && k >= .3); hp.classList.toggle('low', k < .3); const vg = dhuE('dhVig'); if (vg) vg.classList.toggle('on', k < .3 && r.ph !== 'dead');
    if (r.F.hitT > .05 && !hp.classList.contains('hit')) { hp.classList.add('hit'); setTimeout(() => hp.classList.remove('hit'), 260); }
    dhuE('dhDist').innerHTML = dhuHudMi(r); dhUcHud();
    const bb = dhuE('dhBoss'); if (r.boss && !r.boss.die) { bb.classList.add('on'); bb.querySelector('p').textContent = r.boss.boss.n; bb.querySelector('b').style.width = Math.max(0, r.boss.hp / r.boss.max * 100) + '%'; } else bb.classList.remove('on'); dhuBossBar();
  }
  function dhuBanner(a, b, cls) { if (!DHU.el) return; const e = document.createElement('div'); e.className = 'dh-ban ' + (cls || ''); e.innerHTML = `<b>${esc(a)}</b>${b ? '<span>' + esc(b) + '</span>' : ''}`; DHU.el.appendChild(e); setTimeout(() => e.remove(), 2300); }
  function dhuWaveBanner(r) { const w = r.wave; if (w.boss) dhuBanner('WAVE ' + (r.wi + 1), 'Milestone boss: ' + w.boss.n + (w.chal ? ' · ' + w.chal.n : ''), 'gold'); else if (w.chal) dhuBanner(w.chal.n, 'Challenge wave · ' + w.chal.d, 'red'); else dhuBanner('WAVE ' + (r.wi + 1), r.wi + 1 === r.lv.nW ? 'Last wave' : '', ''); dhuHudTick(true); }
  function dhuBoss(z) { }   // the boss's own entrance card (97k) takes this over
  function dhuGearPop(n) {
    const g = dhuE('dhGP'); if (!g) return; g.innerHTML = dhuG(dhS().gears); const s = g.querySelector('.dh-g'); if (s) { s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); }
    const r = g.getBoundingClientRect(), p = document.createElement('div'); p.className = 'dh-pop'; p.textContent = '+' + n; p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.bottom + 4) + 'px'; DHU.el.appendChild(p); setTimeout(() => p.remove(), 950);
  }
  function dhuGemPop(z, got) {
    if (!DHU.el) return; const [x, y] = dhScreen(z.x, 2.5, z.z), p = document.createElement('div'); p.className = 'dh-pop gem'; p.textContent = got ? '+1 RED GEM' : 'GEM ZOMBIE'; p.style.left = x + 'px'; p.style.top = y + 'px'; DHU.el.appendChild(p); setTimeout(() => p.remove(), 950);
  }
  function dhuRedGem(z, got) {
    if (!DHU.el) return; const [x, y] = dhScreen(z.x, 2.5, z.z), p = document.createElement('div'); p.className = 'dh-pop red'; p.textContent = got ? '+1 RED GEM' : 'RED ZOMBIE'; p.style.left = x + 'px'; p.style.top = y + 'px'; DHU.el.appendChild(p); setTimeout(() => p.remove(), 950);
    if (!got) dhuToast('Today\u2019s red gem limit is reached: come back tomorrow', 'diamond');
  }

  /* ---------- the break between waves ---------- */
  function dhuBreak(r) {
    if (!DHU.el) return; const old = DHU.el.querySelector('.dh-brk'); if (old) old.remove();
    const b = document.createElement('div'); b.className = 'dh-brk'; DHU.brkT = 12;
    b.innerHTML = `<h3>WAVE ${r.wi + 1} CLEARED</h3><div class="dh-sub" style="text-align:center">Next: wave ${r.wi + 2} of ${r.lv.nW} · damage stays until you repair it</div>
      <div class="dh-grid" style="grid-template-columns:1fr"><button class="dh-tile dh-rep" id="dhRep"></button></div>
      <button class="dh-go" id="dhCont">CONTINUE ${DHU_PLAY} <span id="dhCT">12</span></button>`;
    DHU.el.appendChild(b);
    for (const t of b.querySelectorAll('.dh-tile[data-v]')) dhuClick(t, () => { clearInterval(DHU.brkI); dhuOpen(t.dataset.v); });
    dhuRepBtn(dhuE('dhRep'), () => dhuHudTick(true));
    dhuClick(b.querySelector('#dhCont'), () => dhuCont());
    clearInterval(DHU.brkI); DHU.brkI = setInterval(() => { if (DH.pause || DHU.tab) return; DHU.brkT--; const c = dhuE('dhCT'); if (c) c.textContent = DHU.brkT; if (DHU.brkT <= 0) dhuCont(); }, 1000);
  }
  // the repair button (break panel and garage): the condition and the price; tapping it asks first
  // a button's icon as its 3-D picture (the flat one if 3-D pictures can't be made here)
  function IC3(n) { const u = typeof dhIco3 === 'function' ? dhIco3(n) : null; return u ? `<img class="ic3" src="${u}" alt="" draggable="false">` : IC(n === 'wrench' ? 'wrench' : n); }
  function dhuRepBtn(el, after) {
    if (!el) return; const draw = () => { const c = dhRepairCost(), r = DH.run, k = r ? r.F.hp / r.F.max : dhS().hpK; el.classList.toggle('full', !c);
      el.innerHTML = `${IC3(c ? 'wrench' : 'check')}${c ? 'Repair +' + Math.round(Math.min(1 - k, DH_REPC) * 100) + '%' : 'Full condition'}${c ? `<span class="dh-g">${IC('gear')}<b>${fmt(c)}</b></span>` : ''}`; };
    draw(); el.onclick = null;
    dhuClick(el, () => { const c = dhRepairCost(); if (!c) return; if (dhS().gears < c) return dhuNoGears(c);
      const was = DHU.brkI; if (was) clearInterval(DHU.brkI);
      const P = dhRepairPart(), to = Math.round(Math.min(P.max, P.hp + P.fix) / P.max * 100);
      dhuAsk('Repair the fortress?', `Patch it up to ${to}% condition for ${dhuG(c)}. A repair fixes a third of the hull at most, and each one costs more until your next level. Damage stays from wave to wave and level to level.`, 'Repair', () => { if (dhRepair()) { dhuToast('Fortress patched up', 'check'); dhuRefreshG(); } draw(); if (after) after(); });
      if (was && DH.run && DH.run.ph === 'break') DHU.brkI = setInterval(() => { if (DH.pause || DHU.tab || document.querySelector('#dhUI .dh-dlg')) return; DHU.brkT--; const t = dhuE('dhCT'); if (t) t.textContent = DHU.brkT; if (DHU.brkT <= 0) dhuCont(); }, 1000);
    });
  }
  function dhuCont() { clearInterval(DHU.brkI); const b = DHU.el && DHU.el.querySelector('.dh-brk'); if (b) b.remove(); if (DH.run && DH.run.ph === 'break') { if (DHW.fortV !== DH.ver) dhRunRefit(); dhWaveGo(); } }
  // the fortress changed mid-level (built, bought, expanded): its numbers follow, keeping its damage as a share
  function dhRunRefit() { const r = DH.run; if (!r) return; const k = r.F.hp / r.F.max; DHK.statV = -1; r.st = dhStat(); r.F.max = r.st.hp; r.F.hp = r.st.hp * k; r.F.shMax = r.st.sh; r.F.sh = Math.min(r.F.sh, r.F.shMax); }

  /* ---------- pause ---------- */
  function dhuPause() {
    if (!DH.run) return; DH.pause = true; const d = dhS(), w = document.createElement('div'); w.className = 'dh-dlg';
    const tg = (k, l) => `<button class="u-btn ${d.set[k] ? 'ok' : ''}" data-t="${k}">${l}: ${d.set[k] ? 'ON' : 'OFF'}</button>`;
    w.innerHTML = `<div><h3>PAUSED</h3><p>Level ${DH.run.L} · ${esc(DH.run.lv.env.n)}</p><div class="dh-row" style="flex-direction:column">
      <button class="dh-go" data-a="go">RESUME</button><div class="dh-row">${tg('sfx', 'Sound')}${tg('shake', 'Shake')}</div>
      <div class="dh-row"><button class="u-btn" data-a="re">Restart level</button><button class="u-btn red" data-a="q">Quit to garage</button></div></div><p style="margin:10px 0 0;font-size:12px;color:#a3abb9">Gears you collected are already yours.</p></div>`;
    DHU.el.appendChild(w);
    w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); dhSfx('ui');
      if (b.dataset.t) { const k = b.dataset.t; d.set[k] = !d.set[k]; if (k === 'sfx' && !d.set.sfx) dhEngine(false); dhSave(); b.className = 'u-btn ' + (d.set[k] ? 'ok' : ''); b.textContent = b.textContent.replace(/(ON|OFF)$/, d.set[k] ? 'ON' : 'OFF'); return; }
      w.remove(); DH.pause = false;
      if (b.dataset.a === 're') { const L = DH.run.L; dhRunAbandon(); dhuStart(L); }
      else if (b.dataset.a === 'q') { dhRunAbandon(); dhuGarage(); } });
  }

  /* ---------- the end of a level ---------- */
  function dhuEnd(r) {
    if (!DHU.el || DH.run !== r) return; clearInterval(DHU.brkI); const d = dhS(), win = r.ph === 'done', w = document.createElement('div'); w.className = 'dh-end' + (win ? '' : ' fail');
    if (win) {
      const res = r.res, m = res.mile;
      w.innerHTML = `<h1>LEVEL ${r.L} COMPLETE</h1><div class="card"><div class="ln"><span>Zombies defeated</span><span>${fmt(r.kills)}</span></div><div class="ln"><span>Gears collected</span><span>${dhuG(r.gears)}</span></div>
        <div class="ln"><span>${res.first ? 'Level reward' : 'Replay reward'}</span><span>${dhuG(res.g)}</span></div>${m ? `<div class="ln"><span>Milestone: level ${m.L}</span><span>${dhuG(m.g)}</span></div>` : ''}${res.reg ? `<div class="ln"><span>${esc(res.reg.reg.n)} complete!</span><span>${dhuG(res.reg.g)}</span></div>` : ''}
        ${res.mats && Object.keys(res.mats).length ? `<div class="ln parts"><span>Parts found</span><span>${Object.keys(res.mats).map(k => `<i title="${esc(DH_MBY[k].n)}">${dhMatIco(k, 18)}${res.mats[k]}</i>`).join('')}</span></div>` : ''}
        ${r.bossWin ? `<div class="ln"><span>${r.bossWin.first ? 'Boss defeated: first time!' : 'Boss defeated'}</span><span style="color:${r.bossWin.b.c}">${esc(r.bossWin.b.n)}</span></div>` : ''}${r.bossCos ? `<div class="ln"><span>Boss reward</span><span style="color:#9bff5a">${esc(r.bossCos.n)}</span></div>` : ''}${r.golds && dhBx() ? `<div class="ln"><span>Golden zombies</span><span style="color:#ffd040">${r.goldK || 0} downed</span></div>` : ''}
        ${res.crew ? `<div class="ln"><span>Survivor found</span><span style="color:${DH_RAR[res.crew.rar].c}">${esc(res.crew.n)} (${DH_PROF[res.crew.p].n})</span></div>` : ''}
        ${res.crewUp ? `<div class="ln"><span>Crew</span><span style="color:#5ac8ff">${res.crewUp} ready for promotion</span></div>` : ''}
        ${res.kitsP ? `<div class="ln"><span>Workshop platform</span><span style="color:#9bff5a">+${res.kitsP} repair kit${res.kitsP > 1 ? 's' : ''}</span></div>` : ''}
        ${res.bps && res.bps.length ? `<div class="ln"><span>Blueprint found</span><span style="color:#8ac0ff">${res.bps.map(b => esc(b.n)).join(', ')}</span></div>` : ''}
        <div class="ln"><span>Distance</span><span>${(r.dist / DH_MILE_U).toFixed(2)} mi</span></div>
        ${res.cos.length || res.title ? `<div class="dh-sub">Unlocked</div><div class="dh-unl">${res.cos.map(c => `<span>${esc(c.n)}</span>`).join('')}${res.title ? `<span>Title: ${esc(res.title)}</span>` : ''}</div>` : ''}
        ${res.ach && res.ach.length ? `<div class="dh-unl">${res.ach.map(a => `<span style="border-color:#ffb347;background:#4a3a1a">${esc(a.n)}</span>`).join('')}</div>` : ''}</div>
        <button class="dh-go" data-a="next" style="width:min(380px,100%)">NEXT LEVEL ${DHU_PLAY}</button><div class="dh-row"><button class="u-btn" data-a="re">Replay</button><button class="u-btn" data-a="gar">Garage</button></div>`;
    } else {
      w.innerHTML = `<h1>FORTRESS DOWN</h1><div class="card"><div class="ln"><span>Level</span><span>${r.L}</span></div><div class="ln"><span>Waves cleared</span><span>${r.cleared}/${r.lv.nW}</span></div>
        <div class="ln"><span>Zombies defeated</span><span>${fmt(r.kills)}</span></div><div class="ln"><span>Gears kept</span><span>${dhuG(r.gears)}</span></div>
        <div class="dh-sub">Every level starts fresh: try different cards. Your gears are kept.</div></div>
        <button class="dh-go" data-a="re" style="width:min(380px,100%)">RETRY ${DHU_PLAY}</button><div class="dh-row"><button class="u-btn" data-a="gar">Garage</button></div>`;
      dhSfx('fail');
    }
    DHU.el.appendChild(w);
    w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); dhSfx('ui'); const L = r.L; dhRunAbandon();
      if (b.dataset.a === 'next') dhuStart(Math.min(dhS().best + 1, L + 1)); else if (b.dataset.a === 're') dhuStart(L); else if (b.dataset.a === 'shop') { dhuGarage(); dhuOpen('shop'); } else dhuGarage(); });
  }

  /* ---------- the panels (shop, expand, paint, records, levels, build) ---------- */
  function dhuOpen(v) {
    if (v === 'paint' || v === 'skins') return dhSkOpen();   // the paint shop is now the skin garage (97q)
    DHU.tab = v; { const zz = DHU.el.querySelector('.dh-zoom'); if (zz) zz.remove(); } if (v === 'build') v = DHU.tab = 'deck';
    const sh = document.createElement('div'); sh.className = 'dh-sheet full'; sh.id = 'dhSheet'; sh.style.zIndex = 20;   /* above the garage's labels */
    const title = { deck: 'UPGRADE CARDS', home: 'OVERVIEW', shop: 'EQUIPMENT', expand: 'EXPAND', paint: 'PAINT SHOP', records: 'RECORDS', levels: 'WORLD MAP', map: 'WORLD MAP', craft: 'WORKSHOP', inv: 'INVENTORY', crew: 'CREW', journal: 'JOURNAL' }[v];
    sh.innerHTML = `<div class="dh-sh"><h2><small>CONVOY COMMAND CENTER</small>${title}</h2><span class="dh-pill" id="dhGP2">${dhuG(dhS().gears)}</span><button class="dh-ib" id="dhSX" aria-label="Close">${IC('close')}</button></div>${dhuCcRail(dhCcKey(v))}<div class="dh-tabs" id="dhTabs"></div><div class="dh-body" id="dhBody"></div>`;
    const old = dhuE('dhSheet'); if (old) old.remove(); else dhSfx8('shutter'); DHU.el.appendChild(sh); DH.cover = true; dhuCcWire(sh);
    dhuClick(sh.querySelector('#dhSX'), dhuClose);
    ({ deck: () => dhuDeck(), shop: dhuShop, expand: dhuExpand, paint: dhuPaint, records: dhuRecords, levels: () => dhuMap(), map: () => dhuMap(), craft: () => dhuCraftOpen(), inv: () => dhuInv(), crew: () => { dhuE('dhTabs').innerHTML = ''; dhuCrew(); }, journal: () => dhuJournal(), home: () => dhuCcHomeBody() })[v]();
  }
  function dhuClose() {
    const s = dhuE('dhSheet'); if (s) s.remove(); const b = DHU.el.querySelector('.dh-bld'); if (b) b.remove(); DHU.tab = null; DHU.E = null; DH.cover = false;
    if (DH.ph === 'build') DH.ph = DH.run ? 'run' : 'garage';
    if (DH.run) { dhRunRefit(); dhuHudTick(true); const g = dhuE('dhGP'); if (g) g.innerHTML = dhuG(dhS().gears); if (DH.run.ph === 'break') { DHU.brkT = Math.max(DHU.brkT, 8); dhuBreak(DH.run); } }
    else dhuGarage();
  }
  const dhuRefreshG = () => { for (const id of ['dhGP', 'dhGP2']) { const g = dhuE(id); if (g) g.innerHTML = dhuG(dhS().gears); } };
  function dhuTabs(list, cur, f) {
    const t = dhuE('dhTabs'); t.innerHTML = list.map(([k, n]) => `<button data-k="${k}" class="${k === cur ? 'on' : ''}">${esc(n)}</button>`).join('');
    for (const b of t.children) dhuClick(b, () => { for (const c of t.children) c.classList.toggle('on', c === b); f(b.dataset.k); dhuCcSync(b.dataset.k); });
  }
  const dhuPic = (id, lv) => { const u = dhEqPic(id, lv); return u ? `<img src="${u}" alt="">` : IC('gear'); };
  const DHU_STAT = { dmg: 'Damage', dps: 'Damage/s', rate: 'Shots/s', rng: 'Range', hp: 'Hull', red: 'Damage cut', hps: 'Repair/s', pct: 'Gear bonus', sh: 'Shield', rg: 'Shield/s', rad: 'Blast', chain: 'Chain' };
  function dhuStats(q, lv) {
    const out = []; for (const k of ['dmg', 'dps', 'rate', 'rng', 'hp', 'red', 'hps', 'pct', 'sh', 'rg']) if (q[k] !== undefined) { const v = k === 'rng' ? q.rng * (1 + .05 * (lv - 1)) : dhQStat(q, k, lv); out.push([DHU_STAT[k], k === 'red' || k === 'pct' ? Math.round(v * 100) + '%' : v >= 10 ? Math.round(v) : v.toFixed(1)]); }
    return out;
  }
  // the shop: every piece by category, with its price, footprint, what it needs and how many you own
  function dhuShop(cat) {
    cat = cat || DHU.shopCat || 'turret'; DHU.shopCat = cat; dhuTabs(DH_QCATS, cat, dhuShop);
    if (cat === 'hull') return dhuHullShop();
    const d = dhS(), body = dhuE('dhBody'), list = DH_EQ.filter(q => q.cat === cat);
    body.innerHTML = `<div class="dh-cards">${list.map(q => { const lk = dhEqLocked(q), own = dhOwnN(q.id), best = own ? d.items.filter(x => x.id === q.id).sort((a, b) => b.lv - a.lv)[0] : null, free = q.cat !== 'gear' && q.lv === 0 && q.c <= 260;
      return `<div class="dh-card${lk ? ' lock' : ''}" data-id="${q.id}"><div class="pic">${dhuPic(q.id, 1)}</div><div class="row"><h3>${esc(q.n)}</h3>${q.cat === 'legendary' ? '<span class="dh-tag leg">LEGEND</span>' : ''}</div>
        <p>${esc(q.d)}</p><div class="row"><span class="dh-tag">${q.w}×${q.l}</span>${best ? `<span class="dh-tag own">CARD LV ${best.lv}</span>` : free ? '<span class="dh-tag">ON YOUR CARDS</span>' : ''}${q.cat === 'gear' ? '<span class="dh-tag">GARAGE ONLY</span>' : ''}</div>
        ${lk ? `<div class="dh-lk">${IC('lock')}<span>${esc(lk)}</span></div><div class="row"><button class="u-btn" data-a="info">Details</button></div>` : `<div class="row"><button class="u-btn" data-a="info">Details</button>${best ? (best.lv < DH_QMAX ? `<button class="u-btn pri" data-a="up">Lv ${best.lv + 1} ${dhuG(dhUpCost(best))}</button>` : '<span class="dh-tag own">MAX</span>') : `<button class="u-btn pri" data-a="buy">${free ? 'Own it ' : 'Unlock '}${dhuG(q.c)}</button>`}</div>`}</div>`; }).join('')}</div>`;
    for (const c of body.querySelectorAll('.dh-card')) c.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; e.stopPropagation(); dhSfx('ui'); const q = DH_QBY[c.dataset.id]; if (b.dataset.a === 'buy') dhuBuy(q); else if (b.dataset.a === 'up') dhuEqUp(q); else dhuInfo(q); });
  }
  // hull add-ons: bolted to the outside (no deck space). One of each, raised to level 5, removed for half back
  const DHU_HSTAT = { dps: 'Damage/s', slow: 'Slows', ram: 'Ram bonus', knock: 'Throw-off', mine: 'Mines/s', dmg: 'Mine blast' };
  const dhuHStats = (h, lv) => Object.keys(DHU_HSTAT).filter(k => h[k] !== undefined).map(k => { const v = dhHStat(h, k, lv); return [DHU_HSTAT[k], k === 'slow' || k === 'ram' ? Math.round(Math.min(.8, v) * 100) + '%' : k === 'knock' && h.spot === 'front' ? 'Always' : k === 'knock' ? v.toFixed(2) + '/s' : v >= 10 ? Math.round(v) : v.toFixed(1)]; });
  const DHU_SPOT = { side: 'Both sides', front: 'The plow', rear: 'The back' };
  function dhuHullShop() {
    const d = dhS(), body = dhuE('dhBody');
    body.innerHTML = `<div class="dh-sub" style="margin-bottom:8px">Bolted to the outside of the hull: they take no deck space. You see them on your fortress.</div><div class="dh-cards">${DH_HULL.map(h => {
      const lk = dhHullLocked(h), lv = d.hull[h.id] || 0, u = DHU.hpic(h.id, Math.max(1, lv)), st = dhuHStats(h, Math.max(1, lv));
      return `<div class="dh-card${lk ? ' lock' : ''}${lv ? ' own' : ''}" data-id="${h.id}"><div class="pic">${u ? `<img src="${u}" alt="">` : IC('gear')}</div><div class="row"><h3>${esc(h.n)}</h3></div>
        <p>${esc(h.d)}</p><div class="row"><span class="dh-tag">${DHU_SPOT[h.spot]}</span>${lv ? `<span class="dh-tag own">LV ${lv}</span>` : ''}</div>
        <div class="dh-hst">${st.map(x => `<span>${x[0]} <b>${x[1]}</b></span>`).join('')}</div>
        ${lk ? `<div class="dh-lk">${IC('lock')}<span>${esc(lk)}</span></div>` : !lv ? `<div class="row"><button class="u-btn pri" data-a="buy" style="flex:1">${dhuG(h.c)}</button></div>`
          : `<div class="row dh-hb">${lv < DH_HMAX ? `<button class="u-btn pri" data-a="up">Up ${dhuG(dhHUp(h, lv))}</button>` : '<span class="dh-tag own">MAX</span>'}<button class="u-btn" data-a="sell">Remove</button></div>`}</div>`; }).join('')}</div>`;
    for (const c of body.querySelectorAll('.dh-card')) c.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; e.stopPropagation(); dhSfx('ui'); const h = DH_HBY[c.dataset.id], lv = d.hull[h.id] || 0;
      if (b.dataset.a === 'buy') { if (d.gears < h.c) return dhuNoGears(h.c); dhuAsk('Buy ' + h.n + '?', `It costs ${dhuG(h.c)} and goes on ${DHU_SPOT[h.spot].toLowerCase()} straight away.`, 'Buy', () => { if (!dhHullBuy(h.id)) return dhuNoGears(h.c); dhuToast(h.n + ' bolted on', 'check'); dhuRefreshG(); dhuHullShop(); }); }
      else if (b.dataset.a === 'up') { const c2 = dhHUp(h, lv); if (d.gears < c2) return dhuNoGears(c2); dhuAsk('Upgrade ' + h.n + '?', `Level ${lv} to ${lv + 1} for ${dhuG(c2)}: ${dhuHStats(h, lv + 1).map(x => x[0] + ' ' + x[1]).join(', ')}.`, 'Upgrade', () => { if (!dhHullUp(h.id)) return dhuNoGears(c2); dhuRefreshG(); dhuHullShop(); }); }
      else if (b.dataset.a === 'sell') dhuAsk('Remove ' + h.n + '?', `You get back ${dhuG(Math.floor(dhHullSpent(h, lv) * .5))} (half of what you spent on it).`, 'Remove', () => { const g = dhHullSell(h.id); dhuToast('+' + fmt(g) + ' gears back', 'gear'); dhuRefreshG(); dhuHullShop(); });
    });
  }
  DHU.hpic = (id, lv) => dhHullPic(id, lv);
  function dhuBuy(q) {
    if (dhS().gears < q.c) return dhuNoGears(q.c);
    const gear = q.cat === 'gear';
    dhuAsk((gear ? 'Buy ' : 'Unlock ') + q.n + '?', gear ? `It costs ${dhuG(q.c)}. Gear makers stay in the garage: they are never dealt as upgrade cards.` : `It costs ${dhuG(q.c)}. It joins your upgrade cards: on the road it can be dealt and goes on your truck by itself. Raise its level here and it arrives stronger.`, gear ? 'Buy' : 'Unlock', () => {
      const it = dhBuyEq(q.id); if (!it) return dhuNoGears(q.c); dhuRefreshG(); dhAchCheck(); dhuToast(q.n + (gear ? ' bought' : ' added to your cards'), 'check');
      dhuShop();
    });
  }
  // raising a piece's level in the garage: it is dealt at that level on the road
  function dhuEqUp(q) {
    const d = dhS(), it = d.items.filter(x => x.id === q.id).sort((a, b) => b.lv - a.lv)[0]; if (!it || it.lv >= DH_QMAX) return; const c = dhUpCost(it);
    if (d.gears < c) return dhuNoGears(c);
    dhuAsk('Upgrade ' + q.n + '?', `Level ${it.lv} to ${it.lv + 1} for ${dhuG(c)}: ${dhuStats(q, it.lv + 1).slice(0, 3).map(x => x[0] + ' ' + x[1]).join(', ')}. Your upgrade cards deal it at the new level.`, 'Upgrade', () => { if (!dhUpgrade(it.u)) return dhuNoGears(c); dhuRefreshG(); dhuShop(); });
  }
  // a piece's details: what it does at every level, with its picture at level 1 and level 5
  function dhuInfo(q) {
    const rows = [1, 2, 3, 4, 5].map(lv => `<tr><td>Lv ${lv}</td>${dhuStats(q, lv).map(s => `<td>${s[1]}</td>`).join('')}<td>${lv === 1 ? dhuG(q.c) : dhuG(dhQUp(q, lv - 1))}</td></tr>`).join('');
    const hd = dhuStats(q, 1).map(s => `<th>${s[0]}</th>`).join('');
    dhuAsk(q.n, `<div style="display:flex;justify-content:center;gap:6px"><div style="width:46%">${dhuPic(q.id, 1)}<div class="dh-sub">Level 1</div></div><div style="width:46%">${dhuPic(q.id, 5)}<div class="dh-sub">Level 5</div></div></div>
      <span style="display:block;margin:6px 0">${esc(q.d)}</span><table style="width:100%;font:800 11px/1.5 Nunito,sans-serif;color:#dfe4ec;border-collapse:collapse"><tr><th></th>${hd}<th>Price</th></tr>${rows}</table>
      <span class="dh-sub">Footprint ${q.w}×${q.l} cells · turns all the way round to aim</span>`, dhOwnN(q.id) ? 'Upgrade' : q.cat === 'gear' ? 'Buy' : 'Unlock', () => dhOwnN(q.id) ? dhuEqUp(q) : dhuBuy(q));
  }
  // expansions and the tier
  function dhuExpand(tab) {
    tab = tab || DHU.xTab || 'fort'; DHU.xTab = tab; dhuTabs([['fort', 'Fortress'], ['conv', 'Convoy (' + dhPlats().length + '/' + dhPlatMax() + ')']], tab, dhuExpand);
    if (tab === 'conv') return dhuConvoy(); dhuE('dhBody').onclick = null;
    const d = dhS(), T = DH_TIERS[d.tier], nt = dhTierNext(), why = dhTierWhy(), body = dhuE('dhBody');
    body.innerHTML = `<div class="dh-list"><div class="dh-li" style="background:linear-gradient(90deg,#3a2a12,#262a34)"><div class="tx"><h3>Tier ${d.tier + 1}: ${esc(T.n)}</h3><p>${esc(T.d)}</p>
      ${nt ? `<p>Next: <b>${esc(nt.n)}</b>: ${esc(nt.d)} ${why ? '(' + esc(why) + ')' : ''}</p>` : '<p>The top tier. Long may it reign.</p>'}</div>${nt ? `<button class="u-btn ${why ? 'off' : 'pri'}" data-t="1" ${why ? 'disabled' : ''}>${why ? IC('lock') : dhuG(nt.cost)}</button>` : ''}</div>
      <div class="dh-sub">Growing the fortress never moves a piece you placed. The camera pulls back as it grows.</div>
      ${DH_EXP.map(e => { const lv = d.exp[e.id], cap = dhExpCap(e.id), c = dhExpCost(e.id), max = lv >= cap;
        return `<div class="dh-li"><div class="tx"><h3>${esc(e.n)} <span class="dh-tag">${lv}/${cap}</span></h3><p>${esc(e.fx)}</p><div class="dh-pips">${Array.from({ length: Math.max(cap, lv) }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>
        ${max ? `<button class="u-btn off" disabled>${cap === 0 || lv < Math.round(DH_EBY[e.id].cap(DH_TIERS[DH_TIERS.length - 1])) ? 'Next tier' : 'MAX'}</button>` : `<button class="u-btn pri" data-e="${e.id}">${dhuG(c)}</button>`}</div>`; }).join('')}</div>`;
    for (const b of body.querySelectorAll('button[data-e]')) dhuClick(b, () => { const e = DH_EBY[b.dataset.e], c = dhExpCost(e.id); if (d.gears < c) return dhuNoGears(c);
      dhuAsk(e.n + '?', `${esc(e.fx)}. Costs ${dhuG(c)}.`, 'Build it', () => { if (dhExpand(e.id)) { dhuToast(e.n + ' built!', 'garage'); DHW.camSnap = false; } dhuRefreshG(); dhuExpand(); }); });
    const tb = body.querySelector('button[data-t]'); if (tb) dhuClick(tb, () => { if (d.gears < nt.cost) return dhuNoGears(nt.cost);
      dhuAsk('Upgrade to ' + nt.n + '?', `${esc(nt.d)} It raises every expansion's limit and keeps your layout. Costs ${dhuG(nt.cost)}.`, 'Upgrade', () => { if (dhTierUp()) { dhuBanner(nt.n.toUpperCase(), 'Tier ' + (dhS().tier + 1), 'gold'); } dhuRefreshG(); dhuExpand(); }); });
  }
  // the paint shop: looks only
  function dhuPaint(cat) {
    cat = cat || DHU.pCat || 'paint'; DHU.pCat = cat; dhuTabs(DH_CCATS.concat([['name', 'Name']]), cat, dhuPaint);
    const d = dhS(), body = dhuE('dhBody');
    if (cat === 'name') return dhuNameTab(body, () => dhuPaint('name'));
    const list = DH_COS.filter(c => c.cat === cat);
    const chip = c => { const v = c.v; if (cat === 'rust') return `background:linear-gradient(90deg,#7d7a72 ${100 - v * 100}%,#8a4a2a 0)`; if (typeof v === 'string' && v[0] === '#') return 'background:' + v; if (v === 'aurora') return 'background:linear-gradient(90deg,#5aff9a,#5ac8ff,#a85aff,#ff5ac8)'; if (v === 'rainbow') return 'background:linear-gradient(90deg,#f44,#fb4,#4f4,#4bf,#a4f)'; return 'background:#3a4050'; };
    body.innerHTML = `<div class="dh-sub" style="margin-bottom:8px">Looks only: no cosmetic changes how the fortress fights.</div><div class="dh-sw">${list.map(c => { const own = d.cown[c.id], on = d.cos[cat] === c.id, why = dhCosWhy(c);
      return `<div class="dh-swc${on ? ' on' : ''}${!own && why ? ' lock' : ''}" data-id="${c.id}"><div class="chip" style="${chip(c)}">${typeof c.v === 'string' && c.v && c.v[0] !== '#' && c.v !== 'rainbow' ? '<span style="font:800 10px/30px Nunito">' + esc(c.v.toUpperCase()) + '</span>' : ''}</div>${esc(c.n)}
        <span class="dh-tag ${own ? 'own' : ''}">${on ? 'WEARING' : own ? 'OWNED' : why ? esc(why) : c.how.g ? fmt(c.how.g) + ' gears' : 'Free'}</span></div>`; }).join('')}</div>`;
    for (const el of body.querySelectorAll('.dh-swc')) dhuClick(el, () => { const c = DH_CBY[el.dataset.id];
      if (d.cown[c.id]) { dhCosWear(c.id); dhuPaint(cat); return; }
      const why = dhCosWhy(c); if (why) { dhSfx('no'); dhuToast(why, 'lock'); return; }
      if (c.how.g) { if (d.gears < c.how.g) return dhuNoGears(c.how.g); dhuAsk(c.n + '?', `Unlock it for ${dhuG(c.how.g)}.`, 'Unlock', () => { if (dhCosGet(c.id)) { dhCosWear(c.id); dhuRefreshG(); } dhuPaint(cat); }); }
      else { dhCosGet(c.id); dhCosWear(c.id); dhuPaint(cat); } });
  }
  // the fortress's name and the title worn under it (in Records, since the paint shop became the skin garage)
  function dhuNameTab(body, again) {
    const d = dhS();
    body.innerHTML = `<div class="dh-list"><div class="dh-li"><div class="tx"><h3>Fortress name</h3><input class="dh-input" id="dhNm" maxlength="22" value="${esc(d.name)}" placeholder="The Rolling Fortress"></div></div><button class="dh-go" id="dhNs">SAVE NAME</button>
      </div>${dhuTitlesHtml()}`;
    dhuTitlesWire(body, again);
    dhuClick(dhuE('dhNs'), () => { d.name = dhuE('dhNm').value.replace(/[\u0000-\u001f<>&"`\\]/g, '').trim().slice(0, 22); dhSave(); dhuToast('Name saved', 'check'); });
  }
  // records: statistics, achievements and milestones
  function dhuRecords(tab) {
    tab = tab || 'stats'; DHU.rTab = tab; dhuTabs([['stats', 'Statistics'], ['ach', 'Achievements'], ['odo', 'Mileage'], ['coll', 'Collection'], ['mile', 'Levels'], ['name', 'Name & Title'], ['set', 'Settings']], tab, dhuRecords);
    if (tab === 'name') return dhuNameTab(dhuE('dhBody'), () => dhuRecords('name'));
    const d = dhS(), st = d.st, body = dhuE('dhBody');
    if (tab === 'stats') {
      const R = [['Highest level', d.best], ['Fortress tier', DH_TIERS[d.tier].n], ['Zombies defeated', fmt(st.kills)], ['Rammed with the plow', fmt(st.rams)], ['Gears collected', fmt(st.gearsAll)], ['Gears now', fmt(d.gears)], ['Miles driven', (st.dist / DH_MILE_U).toFixed(1)],
        ['Waves cleared', fmt(st.waves)], ['Challenge waves', fmt(st.chal)], ['Bosses defeated', fmt(st.bosses)], ['Red zombies (all modes)', fmt(redzS().tot)], ['Red gems today', redzS().n + '/' + REDZ_CAP], ['Levels started', fmt(st.runs)], ['Fortresses lost', fmt(st.fails)],
        ['Equipment upgrades', fmt(st.ups)], ['Equipment owned', d.items.length], ['Environments seen', Object.keys(d.envs).length + '/10'], ['Most kills in a level', fmt(st.bestRun)], ['Time on the road', Math.floor(st.time / 60) + ' min'], ['Achievements', Object.keys(d.ach).length + '/' + DH_ACH.length]];
      body.innerHTML = `<div class="dh-stat">${R.map(r => `<span>${esc(r[0])}</span><span>${esc(String(r[1]))}</span>`).join('')}</div>`;
    } else if (tab === 'ach') { dhuAch8(body);
    } else if (tab === 'odo') { dhuOdo(body);
    } else if (tab === 'coll') { dhuColl(body);
    } else if (tab === 'mile') {
      body.innerHTML = `<div class="dh-list">${DH_MILE.map(m => { const done = d.mile[m.L];
        return `<div class="dh-li${done ? ' done' : ''}"><div class="tx"><h3>${done ? IC('check') + ' ' : ''}Level ${m.L}</h3><p>${dhuG(m.g)} · ${m.cos.map(id => esc(DH_CBY[id].n)).join(', ')}${m.t ? ' · Title: ' + esc(m.t) : ''}</p></div></div>`; }).join('')}</div>`;
    } else {
      const tg = (k, l, s) => `<div class="dh-li"><div class="tx"><h3>${l}</h3><p>${s}</p></div><button class="u-btn ${d.set[k] ? 'ok' : ''}" data-k="${k}">${d.set[k] ? 'ON' : 'OFF'}</button></div>`;
      body.innerHTML = `<div class="dh-list">${tg('sfx', 'Sound effects', 'The engine, the equipment and the road (the game\u2019s volume and mute still apply).')}${tg('shake', 'Screen shake', 'Hits and explosions shake the camera.')}${tg('buzz', 'Vibration', 'A light tap for rewards, hits and big moments (on phones that support it).')}${tg('wfx', 'Full weather effects', 'Rain streaks, puddles, cloud shadows and lightning bolts. Turn off on slower devices for lighter weather.')}<div class="dh-li" style="flex-wrap:wrap"><div class="tx"><h3>Theme music</h3><p>The song in the garage and on the menus. Tap one to hear it (the game\u2019s music volume applies).</p></div><div style="display:flex;flex-wrap:wrap;gap:6px;width:100%">${SONG_LIST.map(([q, n, sub]) => `<button class="u-btn ${(S.set.song || 'dust') === q ? 'ok' : ''}" data-song="${q}" style="flex:1 1 45%;line-height:1.15">${n}<br><small style="opacity:.75;font-weight:600">${sub}</small></button>`).join('')}</div></div></div>`;
      for (const b of body.querySelectorAll('button[data-k]')) dhuClick(b, () => { const k = b.dataset.k; d.set[k] = !d.set[k]; dhSave(); dhuRecords('set'); });
      for (const b of body.querySelectorAll('button[data-song]')) dhuClick(b, () => { S.set.song = b.dataset.song; dhSave(); dhuRecords('set'); });
    }
  }
  // every level you have reached, to play again
  function dhuLevels() {
    const d = dhS(), top = d.best + 1, per = 60, pages = Math.ceil(top / per); DHU.lp = Math.min(DHU.lp === undefined ? pages - 1 : DHU.lp, pages - 1);
    if (pages > 1) dhuTabs(Array.from({ length: pages }, (_, i) => ['' + i, (i * per + 1) + '-' + Math.min(top, (i + 1) * per)]), '' + DHU.lp, k => { DHU.lp = +k; dhuLevels(); }); else dhuE('dhTabs').innerHTML = '';
    const a = DHU.lp * per + 1, b = Math.min(top, a + per - 1), body = dhuE('dhBody');
    let h = `<div class="dh-sub" style="margin-bottom:8px">Replays pay 20% of the level reward. Every 5th level has a challenge wave, every 10th a boss.</div><div class="dh-lvls">`;
    for (let L = a; L <= b; L++) { const e = dhEnvOf(L); h += `<button data-l="${L}" class="${L === top ? 'next' : ''}" style="background:${dhMix(e.ground, '#262a34', .45)}">${L}${L % 10 === 0 ? '★' : ''}</button>`; }
    body.innerHTML = h + '</div>';
    for (const btn of body.querySelectorAll('button[data-l]')) dhuClick(btn, () => { const L = +btn.dataset.l; dhuClose(); if (DH.run) dhRunAbandon(); d.cur = L; dhuStart(L); });
  }

  /* ---------- the builder: the deck as a grid, pieces dragged and dropped ---------- */
  function dhuBuild() {
    DH.ph = 'build'; DH.cover = false; const brk = DHU.el.querySelector('.dh-brk'); if (brk) brk.remove();
    { const gg = DHU.el.querySelector('.dh-gar'); if (gg) gg.style.visibility = 'hidden'; }   // the garage's labels no longer show through the grid
    const el = document.createElement('div'); el.className = 'dh-bld';
    el.innerHTML = `<div class="dh-sh" style="margin:0 0 6px"><h2 style="font-size:20px">BUILD</h2><div class="dh-tabs" id="dhBT" style="padding:0;flex:1"></div><span class="dh-pill" id="dhGP2">${dhuG(dhS().gears)}</span><button class="dh-ib" id="dhBX" aria-label="Done">${IC('check')}</button></div>
      <canvas id="dhCv"></canvas><div class="dh-acts" id="dhActs"></div><div class="dh-tray" id="dhTray"></div>`;
    DHU.el.appendChild(el);
    DHU.E = { s: 0, sel: null, held: null, drag: null, pan: 0, cell: 24 };
    dhuClick(el.querySelector('#dhBX'), dhuClose);
    const cv = el.querySelector('#dhCv');
    cv.addEventListener('pointerdown', dhuBDown); cv.addEventListener('pointermove', dhuBMove); cv.addEventListener('pointerup', dhuBUp); cv.addEventListener('pointercancel', dhuBUp);
    dhuBRefresh();
  }
  function dhuBRefresh() {
    const E = DHU.E; if (!E) return; const deck = dhDeckNow(), secs = [['0', deck.secs.length > 2 ? 'Main' : 'Main deck']].concat(deck.secs.map(s => ['' + s.s, s.s + '. ' + DH_PBY[s.t].sn]));
    if (E.s > deck.secs.length) E.s = 0;
    const bt = dhuE('dhBT'); bt.innerHTML = secs.length > 1 ? secs.map(([k, n]) => `<button data-k="${k}" class="${+k === E.s ? 'on' : ''}">${n}</button>`).join('') : '';
    for (const b of bt.children) dhuClick(b, () => { E.s = +b.dataset.k; E.sel = null; if (E.held && !E.held.isNew) E.held = null; E.pan = 0; dhuBRefresh(); });
    dhuBTray(); dhuBActs(); dhuBDraw(); dhuRefreshG();
  }
  // the section's grid geometry: columns, rows, cell size in CSS pixels, and the pan
  function dhuBGeo() {
    const E = DHU.E, deck = dhDeckNow(), cv = dhuE('dhCv'); if (!cv) return null;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const k of deck.cells.keys()) { const [s, x, z] = k.split(':').map(Number); if (s !== E.s) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const W = cv.clientWidth, H = cv.clientHeight, cols = x1 - x0 + 1, rows = z1 - z0 + 1, cell = Math.max(10, Math.min(64, (W - 16) / cols, Math.max((H - 16) / rows, 22)));
    const gw = cols * cell, gh = rows * cell, ox = (W - gw) / 2, maxPan = Math.max(0, gh + 16 - H); E.pan = cl(E.pan, 0, maxPan);
    const oy = gh + 16 <= H ? (H - gh) / 2 : 8 - E.pan;
    return { x0, x1, z0, z1, cell, ox, oy, W, H, cv, maxPan };
  }
  const DHU_CATC = { turret: '#c8642a', rotary: '#d8a020', flame: '#e8502a', pulse: '#4a9ad8', shield: '#5ac8e8', repair: '#5ab84a', gear: '#c8a030', armor: '#8a9099', drone: '#b8a030', experimental: '#9a5ad8', legendary: '#a35cff' };
  function dhuBDraw() {
    const E = DHU.E, G = dhuBGeo(); if (!G) return; const { cv, cell, ox, oy } = G, dpr = Math.min(2, devicePixelRatio || 1); cv.width = G.W * dpr; cv.height = G.H * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, G.W, G.H);
    const d = dhS(), deck = dhDeckNow(), px = x => ox + (x - G.x0) * cell, pz = z => oy + (z - G.z0) * cell, has = (x, z) => deck.cells.has(deck.key(E.s, x, z));
    // the road under it, then the deck seen from above: steel plates with rivets, the platforms a shade apart
    g.fillStyle = '#2b2d31'; g.fillRect(0, 0, G.W, G.H); g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 3; g.setLineDash([16, 14]);
    for (const lx of [G.W * .12, G.W * .88]) { g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, G.H); g.stroke(); } g.setLineDash([]);
    const TC = { deck: ['#666c75', '#575c64'], front: ['#6e6650', '#5c5542'], rear: ['#665a4e', '#574c42'], side: ['#55657a', '#475668'], trailer: ['#5e6a58', '#505b4b'], cab: ['#1c1d21', '#1c1d21'] };
    const cellsHere = []; for (const [k, t] of deck.cells) { const [s, x, z] = k.split(':').map(Number); if (s === E.s) cellsHere.push([x, z, t]); }
    // the hull's shadow and its rim
    g.fillStyle = 'rgba(0,0,0,.45)'; for (const [x, z] of cellsHere) g.fillRect(px(x) + 4, pz(z) + 5, cell, cell);
    g.fillStyle = '#16181c'; for (const [x, z] of cellsHere) g.fillRect(px(x) - 3, pz(z) - 3, cell + 6, cell + 6);
    for (const [x, z, t] of cellsHere) {
      const X = px(x), Z = pz(z), c = TC[t] || TC.deck, gr = g.createLinearGradient(X, Z, X + cell, Z + cell); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
      g.fillStyle = gr; g.fillRect(X, Z, cell, cell);
      if (t !== 'cab') { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.strokeRect(X + .5, Z + .5, cell - 1, cell - 1);
        g.strokeStyle = 'rgba(255,255,255,.07)'; g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(X + i * cell / 4, Z + 3); g.lineTo(X + i * cell / 4 - 3, Z + cell - 3); } g.stroke();
        g.fillStyle = 'rgba(20,20,24,.55)'; const rv = Math.max(1.2, cell * .045); for (const [a2, b2] of [[.12, .12], [.88, .12], [.12, .88], [.88, .88]]) { g.beginPath(); g.arc(X + a2 * cell, Z + b2 * cell, rv, 0, TAU); g.fill(); } }
    }
    // the hull add-ons along the outside edges (seen from above)
    const H = d.hull || {}, sideK = ['wire', 'spikes', 'saws', 'shock', 'grease', 'lamps'].filter(k => H[k]), rearK = ['tail', 'mines', 'wire'].filter(k => H[k] && (k !== 'wire' || H.wire >= 2));
    for (const [x, z, t] of cellsHere) for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      if (has(x + dx, z + dz)) continue; const side = dx !== 0, rear = dz > 0; if (!side && !rear) continue;
      const ks = side ? sideK : rearK; if (!ks.length) continue; const X = px(x), Z = pz(z);
      ks.forEach((k, i) => { const off = 5 + i * 5, ex = dx > 0 ? X + cell + off : dx < 0 ? X - off : 0, ez = dz > 0 ? Z + cell + off : 0;
        g.strokeStyle = k === 'shock' ? '#7fe8ff' : k === 'grease' ? '#1a1a1c' : k === 'lamps' ? '#fff2b0' : k === 'mines' ? '#e83a2a' : '#b8bec6'; g.fillStyle = g.strokeStyle; g.lineWidth = 2; g.beginPath();
        if (k === 'wire') { for (let j = 0; j <= 8; j++) { const tt = j / 8, wob = (j & 1 ? 2.5 : -2.5); if (side) g.lineTo(ex + wob, Z + tt * cell); else g.lineTo(X + tt * cell, ez + wob); } g.stroke(); }
        else if (k === 'spikes' || k === 'tail') { for (let j = 0; j < 3; j++) { const tt = (j + .5) / 3; if (side) { const yy = Z + tt * cell, s2 = Math.sign(dx); g.moveTo(ex - s2 * 3, yy - 3); g.lineTo(ex + s2 * 4, yy); g.lineTo(ex - s2 * 3, yy + 3); } else { const xx = X + tt * cell; g.moveTo(xx - 3, ez - 3); g.lineTo(xx, ez + 4); g.lineTo(xx + 3, ez - 3); } } g.fill(); }
        else if (k === 'saws') { g.arc(side ? ex : X + cell / 2, side ? Z + cell / 2 : ez, Math.min(6, cell * .2), 0, TAU); g.fill(); }
        else { if (side) { g.moveTo(ex, Z + 3); g.lineTo(ex, Z + cell - 3); } else { g.moveTo(X + 3, ez); g.lineTo(X + cell - 3, ez); } g.stroke(); } });
    }
    // the cab from above: its roof, a hatch, the smokestacks
    if (E.s === 0) {
      const X = px(-1), Z = pz(0), cw = cell * 2, ch = cell * 2, gr = g.createLinearGradient(X, Z, X, Z + ch); gr.addColorStop(0, '#4a4f58'); gr.addColorStop(1, '#30343b');
      g.fillStyle = gr; g.beginPath(); if (g.roundRect) g.roundRect(X + 3, Z + 3, cw - 6, ch - 6, 6); else g.rect(X + 3, Z + 3, cw - 6, ch - 6); g.fill(); g.strokeStyle = '#0e1014'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#ffd27a'; g.fillRect(X + cw * .15, Z + 5, cw * .7, Math.max(3, ch * .07));
      g.fillStyle = '#5a5f66'; g.fillRect(X + cw * .32, Z + ch * .35, cw * .36, ch * .3); g.strokeStyle = '#1c1d21'; g.strokeRect(X + cw * .32, Z + ch * .35, cw * .36, ch * .3);
      for (const sx of [.15, .85]) { g.fillStyle = '#2a2626'; g.beginPath(); g.arc(X + cw * sx, Z + ch * .88, Math.max(3, cell * .14), 0, TAU); g.fill(); g.fillStyle = '#0e0e10'; g.beginPath(); g.arc(X + cw * sx, Z + ch * .88, Math.max(1.5, cell * .07), 0, TAU); g.fill(); }
      g.fillStyle = '#ffb347'; g.font = `400 ${Math.max(9, cell * .3)}px 'Lilita One',sans-serif`; g.textAlign = 'center'; g.fillText('CAB', X + cw / 2, Z + ch * .3 + 4);
      g.fillStyle = '#c8b030'; g.beginPath(); const fz = pz(G.z0) - 2; g.moveTo(G.W / 2, Math.max(2, fz - 12)); g.lineTo(G.W / 2 - 7, Math.max(2, fz - 12) + 9); g.lineTo(G.W / 2 + 7, Math.max(2, fz - 12) + 9); g.fill();
    }
    const drawPiece = (it, x, z, r, mode) => {
      const q = DH_QBY[it.id], [w, l] = dhFoot(q, r), X0 = px(x), Z0 = pz(z), Wd = w * cell, Ld = l * cell, cx = X0 + Wd / 2, cz = Z0 + Ld / 2;
      // its footprint: a tinted pad (green or red while moving it)
      g.fillStyle = mode === 'ok' ? 'rgba(90,230,90,.45)' : mode === 'bad' ? 'rgba(240,56,61,.55)' : 'rgba(0,0,0,.22)';
      g.beginPath(); if (g.roundRect) g.roundRect(X0 + 2, Z0 + 2, Wd - 4, Ld - 4, 5); else g.rect(X0 + 2, Z0 + 2, Wd - 4, Ld - 4); g.fill();
      const im = dhEqTop(it.id, it.lv);
      if (im) { g.save(); g.translate(cx, cz); g.rotate(r * Math.PI / 2); const mw = q.w * cell * (1 + .6 / q.w), ml = q.l * cell * (1 + .6 / q.l); if (mode === 'ok' || mode === 'bad') g.globalAlpha = .85; g.drawImage(im, -mw / 2, -ml / 2, mw, ml); g.restore(); }
      else { g.fillStyle = DHU_CATC[q.cat]; g.fillRect(X0 + 4, Z0 + 4, Wd - 8, Ld - 8); g.fillStyle = '#fff'; g.font = `400 ${Math.max(8, Math.min(14, cell * .4))}px 'Lilita One',sans-serif`; g.textAlign = 'center'; g.fillText(q.n.split(' ').map(s2 => s2[0]).join('').slice(0, 3), cx, cz + 4); }
      if (mode === 'sel' || mode === 'ok' || mode === 'bad') { g.strokeStyle = mode === 'sel' ? '#ffd23f' : mode === 'ok' ? '#7bff6a' : '#ff4a4a'; g.lineWidth = 3; g.beginPath(); if (g.roundRect) g.roundRect(X0 + 1.5, Z0 + 1.5, Wd - 3, Ld - 3, 6); else g.rect(X0 + 1.5, Z0 + 1.5, Wd - 3, Ld - 3); g.stroke(); }
      // its level, as pips in a corner, and which way it fires (pieces that only fire forward)
      for (let i = 0; i < it.lv; i++) { g.fillStyle = '#0e1014'; g.fillRect(X0 + 3 + i * 6, Z0 + Ld - 8, 5, 5); g.fillStyle = i < 4 ? '#9bff5a' : '#ffd23f'; g.fillRect(X0 + 4 + i * 6, Z0 + Ld - 7, 3, 3); }
      if (q.dir) { const a = -r * Math.PI / 2, ar = Math.min(Wd, Ld) * .5 - 4, tx = cx - Math.sin(a) * ar, tz = cz - Math.cos(a) * ar; g.fillStyle = '#ffd040'; g.strokeStyle = '#0e1014'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx - Math.sin(a) * 6, tz - Math.cos(a) * 6); g.lineTo(tx + Math.cos(a) * 5, tz - Math.sin(a) * 5); g.lineTo(tx - Math.cos(a) * 5, tz + Math.sin(a) * 5); g.closePath(); g.fill(); g.stroke(); }
    };
    for (const it of d.items) if (it.on && it.s === E.s && !(E.held && E.held.u === it.u)) drawPiece(it, it.x, it.z, it.r, E.sel === it.u ? 'sel' : '');
    if (E.held && E.held.s === E.s) { const Hh = E.held, ok = dhFits(d, deck, Hh.it, Hh.s, Hh.x, Hh.z, Hh.r, Hh.u); Hh.ok = ok; drawPiece(Hh.it, Hh.x, Hh.z, Hh.r, ok ? 'ok' : 'bad'); }
    if (G.maxPan > 0) { g.fillStyle = 'rgba(255,255,255,.35)'; const h = G.H * G.H / (G.H + G.maxPan); g.fillRect(G.W - 5, (E.pan / G.maxPan) * (G.H - h), 3, h); }
  }
  const dhuBCell = (G, cx, cy) => [Math.floor((cx - G.ox) / G.cell) + G.x0, Math.floor((cy - G.oy) / G.cell) + G.z0];
  function dhuBDown(e) {
    const E = DHU.E, G = dhuBGeo(); if (!E || !G) return; const r = G.cv.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top, [x, z] = dhuBCell(G, cx, cy), d = dhS();
    G.cv.setPointerCapture(e.pointerId);
    if (E.held && E.held.s === E.s) { const q = DH_QBY[E.held.it.id], [w, l] = dhFoot(q, E.held.r); if (x >= E.held.x - 1 && x <= E.held.x + w && z >= E.held.z - 1 && z <= E.held.z + l) { E.drag = { k: 'held', dx: x - E.held.x, dz: z - E.held.z }; return; } }
    const hit = d.items.find(it => { if (!it.on || it.s !== E.s) return false; const [w, l] = dhFoot(DH_QBY[it.id], it.r); return x >= it.x && x < it.x + w && z >= it.z && z < it.z + l; });
    if (hit && !E.held) { E.sel = hit.u; E.drag = { k: 'sel', u: hit.u, sx: cx, sy: cy, x, z, moved: false }; dhuBActs(); dhuBDraw(); return; }
    E.drag = { k: 'pan', sy: cy, p0: E.pan, sx: cx, moved: false };
  }
  function dhuBMove(e) {
    const E = DHU.E, D = E && E.drag; if (!D) return; const G = dhuBGeo(), r = G.cv.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
    if (D.k === 'held') { const [x, z] = dhuBCell(G, cx, cy); const nx = x - D.dx, nz = z - D.dz; if (nx !== E.held.x || nz !== E.held.z) { E.held.x = nx; E.held.z = nz; dhuBDraw(); dhuBActs(); } }
    else if (D.k === 'sel') { if (Math.hypot(cx - D.sx, cy - D.sy) > 8 && !D.moved) { D.moved = true; const it = dhS().items.find(q => q.u === D.u); if (it) { dhuBHold(it); E.drag = { k: 'held', dx: D.x - it.x, dz: D.z - it.z }; } } }
    else if (D.k === 'pan') { if (Math.abs(cy - D.sy) > 4) D.moved = true; E.pan = D.p0 - (cy - D.sy); dhuBDraw(); }
  }
  function dhuBUp() {
    const E = DHU.E; if (!E || !E.drag) return; const D = E.drag; E.drag = null;
    if (D.k === 'pan' && !D.moved && !E.held) { E.sel = null; dhuBActs(); dhuBDraw(); }
  }
  // pick a piece up (a placed one to move, or one from storage), keeping it where it is or putting it on a free spot
  function dhuBHold(it) {
    const E = DHU.E; if (!E) return; const d = dhS(), deck = dhDeckNow();
    let sp = it.on ? { s: it.s, x: it.x, z: it.z, r: it.r } : dhFreeSpot(d, deck, it, 0) || { s: E.s, x: 0, z: 2, r: 0 };
    E.held = { u: it.u, it, s: sp.s, x: sp.x, z: sp.z, r: sp.r, isNew: !it.on }; E.s = sp.s; E.sel = null; dhuBRefresh();
  }
  function dhuBActs() {
    const E = DHU.E, a = dhuE('dhActs'); if (!E || !a) return; const d = dhS();
    if (E.held) {
      const H = E.held, ok = dhFits(d, dhDeckNow(), H.it, H.s, H.x, H.z, H.r, H.u);
      a.innerHTML = `<span class="msg">${esc(DH_QBY[H.it.id].n)}: ${ok ? 'drag it, then place it' : 'it does not fit here (no overlaps, nothing on the cab, nothing off the deck)'}</span><button class="u-btn" data-a="rot">⟳ Turn</button><button class="u-btn" data-a="cancel">Cancel</button><button class="u-btn ${ok ? 'ok' : 'off'}" data-a="place" ${ok ? '' : 'disabled'}>Place ✓</button>`;
    } else if (E.sel) {
      const it = d.items.find(q => q.u === E.sel); if (!it) { E.sel = null; return dhuBActs(); } const q = DH_QBY[it.id], uc = dhUpCost(it);
      const nx = it.lv < DH_QMAX ? dhuStats(q, it.lv).map((s, i) => s[0] + ' ' + s[1] + '→' + dhuStats(q, it.lv + 1)[i][1]).slice(0, 2).join(', ') : 'Max level';
      a.innerHTML = `<span class="msg"><b style="color:#fff">${esc(q.n)} Lv ${it.lv}</b><br>${esc(nx)}</span><button class="u-btn" data-a="move">Move</button><button class="u-btn" data-a="rot1">⟳</button>${uc ? `<button class="u-btn pri" data-a="up">Up ${dhuG(uc)}</button>` : ''}<button class="u-btn" data-a="store">Store</button><button class="u-btn red" data-a="sell">Sell +${fmt(dhRefund(it))}</button>`;
    } else a.innerHTML = `<span class="msg">Tap a piece to move, turn, upgrade or sell it. Tap one in storage below to place it. Drag the grid to scroll.</span><button class="u-btn pri" data-a="shop">${IC('cart')} Shop</button>`;
    for (const b of a.querySelectorAll('button')) dhuClick(b, () => dhuBAct(b.dataset.a));
  }
  function dhuBAct(k) {
    const E = DHU.E, d = dhS(); if (!E) return;
    if (k === 'rot' && E.held) { const q = DH_QBY[E.held.it.id]; E.held.r = (E.held.r + 1) & 3; dhSfx('ui'); }
    else if (k === 'cancel') E.held = null;
    else if (k === 'place' && E.held) { const H = E.held; if (dhPlace(H.u, H.s, H.x, H.z, H.r)) { E.held = null; E.sel = H.u; if (DH.run) dhRunRefit(); } else { dhSfx('no'); } }
    else if (k === 'move') { const it = d.items.find(q => q.u === E.sel); if (it) dhuBHold(it); return; }
    else if (k === 'rot1') { const it = d.items.find(q => q.u === E.sel); if (it) { let done = false; for (let i = 1; i <= 3 && !done; i++) { const r = (it.r + i) & 3; if (dhFits(d, dhDeckNow(), it, it.s, it.x, it.z, r, it.u)) { dhPlace(it.u, it.s, it.x, it.z, r); done = true; } } if (!done) { dhSfx('no'); dhuToast('No room to turn it here: move it first', 'help'); } } }
    else if (k === 'up') { const it = d.items.find(q => q.u === E.sel); if (!it) return; const c = dhUpCost(it); if (d.gears < c) return dhuNoGears(c);
      return dhuAsk('Upgrade ' + DH_QBY[it.id].n + '?', `Level ${it.lv} → ${it.lv + 1} for ${dhuG(c)}. It looks tougher too.`, 'Upgrade', () => { if (dhUpgrade(it.u)) { dhuToast(DH_QBY[it.id].n + ' is level ' + it.lv, 'star'); if (DH.run) dhRunRefit(); } dhuBRefresh(); }); }
    else if (k === 'store') { dhStore(E.sel); E.sel = null; if (DH.run) dhRunRefit(); }
    else if (k === 'sell') { const it = d.items.find(q => q.u === E.sel); if (!it) return; return dhuAsk('Sell ' + DH_QBY[it.id].n + '?', `It is removed for good and you get back ${dhuG(dhRefund(it))} (half of what it cost you).`, 'Sell', () => { dhSell(it.u); E.sel = null; if (DH.run) dhRunRefit(); dhuBRefresh(); }, true); }
    else if (k === 'shop') { dhuClose(); dhuOpen('shop'); return; }
    dhuBRefresh();
  }
  function dhuBTray() {
    const t = dhuE('dhTray'), d = dhS(); if (!t) return; const st = d.items.filter(q => !q.on);
    t.innerHTML = st.length ? st.map(it => `<button data-u="${it.u}">${dhuPic(it.id, it.lv)}<span>${esc(DH_QBY[it.id].n)}</span></button>`).join('') : `<div class="none">Storage is empty. Pieces you store or buy without room wait here.</div>`;
    for (const b of t.querySelectorAll('button')) dhuClick(b, () => { const it = d.items.find(q => q.u === +b.dataset.u); if (it) dhuBHold(it); });
  }
  // the HUD and the build grid follow the frame loop
  function dhUiFrame() { if (!DH.on || !DHU.el) return; if (DH.run && !DHU.tab) { dhuHudTick(); dhUcTick(); if ((DHU.rf = (DHU.rf || 0) + 1) % 4 === 0) dhRoamUi(); } if (DHU.E && (DHU.bf = (DHU.bf || 0) + 1) % 30 === 0) { const G = dhuE('dhCv'); if (G && (G.clientWidth * Math.min(2, devicePixelRatio || 1) | 0) !== G.width) dhuBDraw(); } }
  addEventListener('resize', () => { if (DHU.E) dhuBDraw(); });
  // the home card's picture: your own fortress on a stretch of road, rendered once (again when it changes)
  // The picture is kept on the device, so the home screen shows it straight away next time instead of waiting for the
  // 3D renderer to load (until a first one is made, a picture of the starting fortress built into the game is shown)
  const DHC = { k: '', busy: false }, DHC_KEY = 'deb-dh-card', DHC_V = 3;   // DHC_V: raise it whenever the scene changes, so saved pictures are made again
  const dhCardKey = () => { const d = dhS(); return d ? DHC_V + ':' + DH.ver + ':' + JSON.stringify(d.cos) + d.tier + ':' + (d.skin || '') : ''; };
  function dhCardSaved() { try { const o = JSON.parse(localStorage.getItem(DHC_KEY) || 'null'); return o && typeof o.u === 'string' && o.u.startsWith('data:image/') ? o : null; } catch (e) { return null; } }
  function dhCardPic() { const o = dhCardSaved(); return `<img src="${o && String(o.k).startsWith(DHC_V + ':') ? o.u : DH_CARD0}" alt="">`; }   // an out-of-date saved picture gives way to the built-in one at once
  function dhCardArt() {
    const el = document.getElementById('wcDhArt'); if (!el || DH.on || DHC.busy) return;
    const k = dhCardKey(); if (!el.querySelector('img')) el.innerHTML = dhCardPic();
    if (!DHC.k) { const o = dhCardSaved(); if (o && o.k === k) DHC.k = k; }
    if (DHC.k === k || typeof g3Ok !== 'function' || !g3Ok()) return;
    const d = dhS();
    DHC.busy = true;
    setTimeout(() => {
      try {
        dhwInit(); if (!G3.scene) g3Setup();
        dhwFortBuild(); const F = DHW.fort, grp = new THREE.Group(); DHW.sc.remove(F.g); grp.add(F.g);
        for (const o of [F.hl, F.sh, F.dome]) if (o) o.visible = false;
        // the highway: a long stretch of cracked road between two concrete walls, lamps, a sign gantry ahead, wrecks
        // on the shoulders and the dead walking at you; your fortress drives up the middle of it
        const FAR = -1, RW = F.half + 7, zc0 = F.maxZ + 62, zc1 = F.minZ - 66, z0 = zc0 + 45, z1 = zc1 - 45, LEN = z0 - z1, zc = (z0 + z1) / 2, geos = [];
        const tex = DHW.M.road.map.clone(); tex.needsUpdate = true; tex.repeat.set(1, LEN / DH_RL); tex.offset.set(0, .37);
        const roadG = new THREE.BoxGeometry(RW * 2, .4, LEN); geos.push(roadG); const road = new THREE.Mesh(roadG, lam(0xb8b8bc, { map: tex })); road.position.set(0, -.2, zc); grp.add(road);
        const shG = new THREE.BoxGeometry(RW * 2 + 130, .3, LEN); geos.push(shG); const sh = new THREE.Mesh(shG, toon(0x6e6258)); sh.position.set(0, -.5, zc); grp.add(sh);
        const inst = (k, list, tint) => { const b = new GB(); DH_PROP[k](b); const g = b.build(); geos.push(g); const m = new THREE.InstancedMesh(g, DHW.M.v, list.length);
          m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3).fill(1), 3);
          list.forEach((q, i) => { De.set(q[4] || 0, q[3] || 0, q[5] || 0); Dq.setFromEuler(De); m.setMatrixAt(i, Dm4.compose(Dv.set(q[0], q[1] || 0, q[2]), Dq, Ds.set(q[6] || 1, q[7] || q[6] || 1, q[6] || 1))); m.setColorAt(i, col(q[8] || tint || '#ffffff')); });
          m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; grp.add(m); return m; };
        const walls = [], lamps = [], wl = [];
        for (let z = z0 - 4; z > z1 + 4; z -= 8) { walls.push([RW + .6, 0, z, 0, 0, 0, 1, .7]); walls.push([-RW - .6, 0, z, Math.PI, 0, 0, 1, .7]); }
        for (let z = z0 - 10, i = 0; z > z1 + 8; z -= 26, i++) lamps.push([(i & 1 ? 1 : -1) * (RW - .4), 0, z, i & 1 ? Math.PI : 0, 0, 0, .8]);
        inst('wall', walls, '#d8d2c4'); inst('lamp', lamps);
        inst('carB', [[RW - 3, 0, F.minZ - 22, .6], [-RW + 3, 0, F.minZ - 40, 2.4]], null).setColorAt(1, col('#8a4a2a'));
        inst('barrier', [[-RW + 2.2, 0, F.minZ - 10, .3], [RW - 2.2, 0, F.minZ - 44, -.4]]);
        inst('cones', [[RW - 1.6, 0, F.maxZ - 6, 0, 0, 0, .8], [-RW + 1.8, 0, F.maxZ + 18, 0, 0, 0, .8]]);
        inst('carB', [[-RW + 3.2, 0, F.maxZ + 12, 2.9], [RW - 3, 0, F.maxZ + 26, .4]], null).setColorAt(0, col('#3a5a7a'));
        inst('barrier', [[RW - 2.2, 0, F.maxZ + 6, .5]]);
        // the sign gantry, sized to this road
        { const b = new GB(); for (const x of [-RW - .4, RW + .4]) dB(b, x, 5.5, 0, .5, 11, .5, '#6b7078'); dB(b, 0, 10.6, 0, RW * 2 + 2, .4, .4, '#6b7078'); dB(b, 0, 10.1, 0, RW * 2 + 2, .2, .2, '#6b7078');
          dB(b, -RW * .4, 10.3, .3, RW * .7, 3.2, .2, '#2f6b44'); dB(b, RW * .42, 10.1, .3, RW * .55, 2.8, .2, '#2f6b44'); for (const x of [-RW * .55, -RW * .4, -RW * .25]) dB(b, x, 10.6, .42, RW * .1, .32, .05, '#e8efe8'); dB(b, RW * .42, 10.2, .42, RW * .35, .45, .05, '#e8efe8');
          const g = b.build(); geos.push(g); const m = new THREE.InstancedMesh(g, DHW.M.v, 1); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); m.setMatrixAt(0, Dm4.makeTranslation(0, 0, F.minZ - 30)); grp.add(m); }
        // zombies shambling down the road at you: simple figures, arms out
        { const b = new GB(); const Z = (x, z, s, sk, sh) => { dB(b, x - .22 * s, .55 * s, z, .3 * s, 1.1 * s, .34 * s, '#3a3f4b'); dB(b, x + .22 * s, .55 * s, z, .3 * s, 1.1 * s, .34 * s, '#3a3f4b'); dB(b, x, 1.55 * s, z, .8 * s, .95 * s, .5 * s, sh);
            dB(b, x, 2.3 * s, z + .05 * s, .6 * s, .6 * s, .6 * s, sk); dB(b, x - .1 * s, 2.36 * s, z + .36 * s, .12 * s, .1 * s, .04 * s, '#ff3a2a'); dB(b, x + .14 * s, 2.36 * s, z + .36 * s, .12 * s, .1 * s, .04 * s, '#ff3a2a');
            for (const sd of [-1, 1]) dB(b, x + sd * .5 * s, 1.85 * s, z + .45 * s, .24 * s, .24 * s, 1 * s, sk); };
          const zs = [[-3, -9, 1, '#8fbf6a', '#5a6a7a'], [3, -14, 1, '#a9d47a', '#8a3a2a'], [-6, -19, 1.1, '#7aa85a', '#5a4a2a'], [6, -24, 1, '#86b066', '#7f8894'], [0, -34, 1.5, '#e7a6ff', '#3a1450'], [-4, -42, 1, '#8fbf6a', '#4a5a3a'], [5, -47, 1, '#a9d47a', '#5a6a7a']];
          for (const q of zs) Z(q[0], F.minZ + q[1], q[2] * 1.3, q[3], q[4]); const g = b.build(); geos.push(g); const m = new THREE.Mesh(g, toon(0xffffff, { vertexColors: true })); grp.add(m); }
        // a torn-down city outside the walls: burnt-out shells with broken tops and dark windows, bent rebar, rubble heaps,
        // a leaning power pole and a dead tree. Tall ruins on the far side; on the near side only low rubble and stumps, so
        // the road stays in view
        { const b = new GB(), R = (i, n) => dhHash(i, n), cols = ['#7a6e66', '#6a5e58', '#8a7a6a', '#5e5450', '#7d6a5a', '#665a52'];
          const shell = (x, z, w, d, h, seed) => { const c = cols[seed % cols.length], dk = '#2a2624';
            dB(b, x, h * .5, z, w, h, d, c);
            for (let k = 0; k < 4; k++) { const hh = h * (.2 + R(seed, k) * .5); dB(b, x - w / 2 + (k + .5) * w / 4, h + hh / 2 - .05, z, w / 4 + .02, hh, d, c); }   // the broken top
            const fl = Math.max(1, Math.floor(h / 2.2)); for (let f = 0; f < fl; f++) for (let q = 0; q < 3; q++) { const wy = 1.3 + f * 2.2, wx = x - w / 2 + (q + .5) * w / 3; if (wy < h - .6) for (const sd of [-1, 1]) dB(b, wx, wy, z + sd * (d / 2 + .02), w / 3 * .6, 1.1, .06, R(seed + f, q) < .2 ? '#d8862a' : dk); for (let q = 0; q < 3; q++) if (wy < h - .6) dB(b, x - FAR * (w / 2 + .03), wy, z - d / 2 + (q + .5) * d / 3, .08, 1.1, d / 3 * .55, R(seed + f + 40, q) < .18 ? '#e8963a' : dk); }
            dB(b, x, h * .35, z - FAR * 0, w * 1.01, .12, d * 1.01, '#3a302c'); dB(b, x + w * .25, h * .7, z, w * .3, h * .25, d * 1.02, '#3e3632');   // scorch and a blown-out hole
            for (let k = 0; k < 3; k++) dB(b, x - w / 3 + k * w / 3, h + .9, z + d * .2, .06, 1.4 + R(seed, k + 9), .06, '#4a3a30');   // rebar
            for (let k = 0; k < 6; k++) dB(b, x + (R(seed, k + 20) - .5) * w * 1.3, .3, z + (R(seed, k + 30) - .5) * d * 1.4, .6 + R(seed, k) * .8, .5 + R(seed, k + 1) * .5, .6 + R(seed, k + 2) * .7, k % 2 ? c : '#5a504a'); };
          const heap = (x, z, s, seed) => { for (let k = 0; k < 7; k++) dB(b, x + (R(seed, k) - .5) * 3 * s, .25 + R(seed, k + 5) * .4 * s, z + (R(seed, k + 9) - .5) * 3 * s, (.5 + R(seed, k + 2)) * s, (.4 + R(seed, k + 3) * .6) * s, (.5 + R(seed, k + 4)) * s, cols[(seed + k) % cols.length]); };
          let i = 0; for (let z = z0 - 4; z > z1 + 4; z -= 6.5 + R(i, 3) * 4, i++) {
            const w = 3.5 + R(i, 1) * 3, h = 2.5 + R(i, 2) * 4.5, fx = FAR * (RW + 2.6 + w / 2 + R(i, 4) * 1.5);
            if (R(i, 5) < .8) shell(fx, z, w, 4 + R(i, 6) * 3, h, i * 7 + 1); else heap(fx, z, 1.4, i);
            heap(-FAR * (RW + 3.5 + R(i, 7) * 4), z + 3, .7, i + 50);
            if (R(i, 11) < .6) { const nx = -FAR * (RW + 2.6 + R(i, 12) * 2), L = 2 + R(i, 13) * 3; for (let k = 0; k < 4; k++) dB(b, nx, .4 + R(i, k + 14) * .5, z - 1 - k * L / 4, .5, .8 + R(i, k + 18) * 1.2, L / 4 + .02, cols[(i + k) % cols.length]); }   // a broken low wall
            if (i % 3 === 1) { const px = FAR * (RW + 2), lean = .18 * (R(i, 8) < .5 ? -1 : 1); dR(b, px, 4, z - 4, .22, 8, .22, '#4a3a30', 0, 0, lean); dR(b, px - Math.sin(lean) * 3.7, 7.4, z - 4, .12, .12, 2.4, '#4a3a30', lean, 0, 0); }
            if (i % 4 === 2) { const tx = -FAR * (RW + 3.5); dC(b, tx, 1.4, z - 2, .2, 2.8, '#3a2c24', .1, 0, 6); dR(b, tx + .5, 2.6, z - 2, .1, 1.4, .1, '#3a2c24', 0, 0, -.8); dR(b, tx - .4, 2.4, z - 2, .1, 1.1, .1, '#3a2c24', 0, 0, .9); }
          }
          // and the city goes on, block after ruined block, to the edges of the picture: taller toward the back; on the
          // near side each ruin is kept low enough for its distance that it never hides the road
          for (const sd of [FAR, -FAR]) for (let j = 0; j < 5; j++) { let n = 0; for (let z = z0 - 2 - j * 3; z > z1 + 2; z -= 7 + R(j * 97 + n, 3 + (sd > 0 ? 1 : 0)) * 5, n++) {
            const q = j * 1000 + n * 7 + (sd > 0 ? 500 : 0), off = 12 + j * 9 + R(q, 1) * 3, w = 4 + R(q, 2) * 4, d = 4 + R(q, 3) * 3;
            const h = sd === FAR ? 3 + R(q, 4) * (5 + j * 1.6) : Math.min(2 + R(q, 4) * 6, (off - 4) * .45);
            if (R(q, 5) < .82) shell(sd * (RW + off + w / 2), z, w, d, h, q); else heap(sd * (RW + off + 2), z, 1.5, q);
            if (R(q, 6) < .5) heap(sd * (RW + off - 3), z - 4, .8, q + 3);
            if (sd === FAR && R(q, 7) < .12) { const px = sd * (RW + off - 2); dR(b, px, 4.5, z - 3, .24, 9, .24, '#4a3a30', 0, 0, .15); } } }
          const g = b.build(); geos.push(g); grp.add(new THREE.Mesh(g, toon(0xffffff, { vertexColors: true }))); }
        F.wheels.forEach((w, i) => F.wm.setMatrixAt(i, Dm4.compose(Dv.set(w[0], w[1], w[2]), Dq.set(0, 0, 0, 1), Ds.set(w[3], F.wr, F.wr)))); F.wm.instanceMatrix.needsUpdate = true;
        grp.rotation.set(.55, -1.32, 0);
        // framed on the road itself (as before), so the city fills the whole card around it and runs off its edges
        const pg = new THREE.BoxGeometry(RW * 2 + 2, 1, zc0 - zc1), pm = new THREE.Mesh(pg); pm.position.set(0, 0, (zc0 + zc1) / 2); grp.add(pm); grp.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(pm); grp.remove(pm); pg.dispose();
        const hw = (bb.max.x - bb.min.x) / 2 / .98, hh = hw * 240 / 820, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2 + hh * .08;
        const c = g3Shoot(grp, geos, 820, 240, [cx - hw, cy - hh, cx + hw, cy + hh]); grp.remove(F.g); DHW.fortV = -1; tex.dispose();
        if (c) { const u = c.toDataURL(); el.innerHTML = `<img src="${u}" alt="">`; DHC.k = k; try { localStorage.setItem(DHC_KEY, JSON.stringify({ k, u })); } catch (e) {} }
      } catch (e) { console.error('[DH] card', e); }
      DHC.busy = false;
    }, 400);
  }
  // test hooks (the build's own tests drive the mode through these)
  GAME.test.dh = { DH: () => DH, DHW: () => DHW, DHX: () => DHX, wx: k => { DHX.from = DHX.w = k; DHX.k = 1; DHX.t = 999; const W = DH_WXT[k]; if (W) { DHX.wet = W.wet ? 1 : 0; DHX.snow = W.snow ? 1 : 0; } }, clock: h => { dhS().reg.clock = h; }, reg: () => DH_REG, S: () => dhS(), open: () => dhOpen(true), close: () => dhClose(true), start: L => dhuStart(L), step: dhStep, stat: () => dhStat(), deck: () => dhDeckNow(), redz: () => redzS(),
    buy: dhBuyEq, up: dhUpgrade, sell: dhSell, place: dhPlace, store: dhStore, expand: dhExpand, tierUp: dhTierUp, gears: n => { dhGearAdd(n); dhSave(); }, level: dhLevel, done: dhLevelDone, ach: dhAchCheck, panel: v => dhuOpen(v), close2: () => dhuClose(),
    killAll: () => { const r = DH.run; if (r) for (const z of r.zs) if (!z.die) dhKill(z, 'shot'); }, redMake: () => { const r = DH.run; if (!r) return null; const z = dhZMake('red', DH.run.F.x, DHW.fort.minZ - 6); return z; }, kill: z => dhKill(z, 'shot'), hit: n => dhHullHit(n), hbuy: dhHullBuy, hup: dhHullUp, hsell: dhHullSell, top: (id, lv) => dhEqTop(id, lv), hpic: (id, lv) => dhHullPic(id, lv),
    fix: s => dhFix(s), cardArt: () => { DHC.k = ''; dhCardArt(); }, pic: (id, lv) => dhEqPic(id, lv), redzMake: p => redzMake(p), redzPay: (p, w) => redzPay(p, w),
    gemMake: (dx, dz) => DH.run ? dhZMake('gem', DH.run.F.x + (dx || 4), DHW.fort.minZ - (dz || 12)) : null, envGo: id => { const e = dhEnvAny(id); if (e) dhwZoneRun(e, DH.run ? DH.run.L : 1); },
    // the road out there: put a station or an event just ahead, force a fork, collect, pick a route
    sup: (id, side, ahead) => { const r = DH.run; if (!r) return null; dhSupPlace(r, DH_SBY[id] || DH_SUP[0], r.dist + (ahead || 240)); const it = r.ro.items[r.ro.items.length - 1]; if (side) it.side = side; return it; },
    ev: (id, ahead) => { const r = DH.run; if (!r) return; dhEvent(r, DH_EVBY[id], r.dist + (ahead || 240)); },
    fork: () => { const Z = DHW.zone, r = DH.run; if (!r) return null; Z.zi = Math.max(Z.zi, 1); r.ro.route = null; dhwZoneNext(r.dist + 230 - 120 + 160); return r.ro.fork; },
    collect: () => dhSupCollect(), pick: i => DH.run && DH.run.ro.fork && dhForkPick(DH.run, i, true), ro: () => DH.run && DH.run.ro, bon: (id, t) => dhBonAdd(id, t), K: k => dhRoamK(k) };
