  /* ================= the menus: start page, mode picker, game-over buttons and the shop ================= */
  // The kit's title card is replaced by Dead End Blvd's own start page (the bot's rampage keeps playing behind
  // it). The shop lives here, in the menus only: it is never open during a run.
  const MENU_CSS = `
#sTitle{background:radial-gradient(ellipse at 50% 40%,rgba(10,6,8,.15),rgba(10,6,8,.78))}
.wc-menu{width:min(860px,100%);max-height:100%;overflow:auto;text-align:center;padding:6px 4px 10px;scrollbar-width:none}
.wc-menu::-webkit-scrollbar{display:none}
.wc-title{position:relative;display:inline-block;margin:clamp(6px,2vh,18px) auto clamp(12px,2.6vh,22px);font-family:'Lilita One','Arial Black',sans-serif;line-height:.86;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.wc-w1{display:flex;justify-content:center;font-size:min(clamp(50px,12.5vh,110px),15.5vw);transform:rotate(-2.5deg)}
.wc-lt{display:inline-block;color:#ff3b3b;-webkit-text-stroke:6px #14161c;paint-order:stroke fill;text-shadow:0 7px 0 #8d0f1a,0 12px 0 rgba(0,0,0,.35)}
.wc-title.intro .wc-lt{animation:wcIn .7s cubic-bezier(.3,1.6,.5,1) backwards;animation-delay:calc(var(--i) * 60ms + .15s)}
.wc-lane{position:absolute;left:0;right:0;bottom:0;top:-80%;overflow:hidden;border-radius:0 0 8px 8px;pointer-events:none}
@keyframes wcIn{from{transform:translateY(-110vh) rotate(-30deg)}}
.wc-road{position:relative;margin:4px auto 0;width:92%;height:min(clamp(40px,8.6vh,72px),11vw);background:#2b2e36;border:5px solid #14161c;border-radius:12px;box-shadow:0 7px 0 rgba(0,0,0,.4);transform:rotate(-2.5deg);display:flex;align-items:center;justify-content:center}
.wc-road:before{content:'';position:absolute;left:10px;right:10px;top:50%;height:5px;margin-top:-2px;background:repeating-linear-gradient(90deg,#ffd23f 0 26px,transparent 26px 46px);opacity:.55}
.wc-w2{position:relative;display:flex;gap:.28em;font-size:min(clamp(28px,6.6vh,56px),8vw);line-height:1}
.wc-w2 .wc-lt{color:#ffd23f;text-shadow:0 5px 0 #b37400;-webkit-text-stroke:5px #14161c}
.wc-car{position:absolute;left:0;bottom:-2px;width:min(clamp(96px,20vh,170px),25vw);pointer-events:none;z-index:3;transform:translateX(-200px);will-change:transform}
.wc-car svg{display:block;width:100%;height:auto;overflow:visible}
.wc-car .wh{transform-box:fill-box;transform-origin:center;animation:wcSpin .25s linear infinite}
@keyframes wcSpin{to{transform:rotate(360deg)}}
.wc-puff{position:absolute;width:22px;height:22px;border-radius:50%;background:#d9dde4;border:3px solid #14161c;pointer-events:none;z-index:2;animation:wcPuff .7s ease-out forwards}
@keyframes wcPuff{to{transform:translate(-30px,-26px) scale(1.8);opacity:0}}
.wc-badge{position:absolute;right:-22px;top:-22px;background:#14161c;color:#ffd23f;font:400 clamp(13px,2.4vh,18px) 'Lilita One',sans-serif;padding:4px 10px;border-radius:10px;transform:rotate(12deg);border:3px solid #ffd23f;z-index:4}
.wc-menu.hz .wc-w1 .wc-lt{color:#9be15d;text-shadow:0 7px 0 #2d5a1b,0 0 22px rgba(155,225,93,.6);animation:wcRot 1.1s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -130ms)}
@keyframes wcRot{from{transform:translateY(0) rotate(-5deg)}to{transform:translateY(7px) rotate(6deg)}}
.wc-tag{margin:0 0 clamp(8px,2vh,16px);font:800 clamp(13px,2.4vh,18px) Nunito,sans-serif;color:#fff;letter-spacing:.06em;text-transform:uppercase;text-shadow:0 2px 0 #000}
.wc-stats{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:clamp(10px,2.4vh,18px)}
.wc-stat{background:rgba(20,22,28,.85);border:2px solid #14161c;border-radius:12px;padding:5px 12px;font:800 12px Nunito,sans-serif;color:#cfd5df;letter-spacing:.05em}
.wc-stat b{font:400 18px 'Lilita One',sans-serif;color:#fff;margin-left:6px;letter-spacing:0}
.wc-stat.cash b{color:#7ad957}.wc-stat.kills b{color:#ff5a5a}
.wc-modes{display:flex;gap:clamp(10px,2vw,18px)}
.wc-mode{position:relative;flex:1;display:flex;flex-direction:column;align-items:flex-start;min-height:clamp(118px,27vh,200px);border:4px solid #14161c;border-radius:22px;padding:clamp(12px,2.4vh,20px) 18px;text-align:left;overflow:hidden;cursor:pointer;color:#fff;box-shadow:0 8px 0 #14161c;transition:transform .15s,box-shadow .15s;font-family:Nunito,sans-serif}
.wc-mode.city{background:linear-gradient(140deg,#ff7a3c 0%,#e0263a 55%,#8d0f1a 100%);transform:rotate(-1.2deg)}
.wc-mode.zed{background:radial-gradient(circle at 80% 26%,rgba(200,255,140,.32),transparent 38%),linear-gradient(172deg,#0f1424 0%,#18233a 38%,#1e3a24 72%,#2f6420 100%);transform:rotate(1.2deg);box-shadow:0 8px 0 #14161c,0 0 0 0 rgba(155,255,80,0);animation:zGlow 3.2s ease-in-out infinite}
@keyframes zGlow{50%{box-shadow:0 8px 0 #14161c,0 0 28px 2px rgba(155,255,80,.35)}}
.wc-mode.zed .t{color:#c6ff4a;text-shadow:0 0 14px rgba(170,255,70,.75),0 4px 0 #234d12;letter-spacing:.01em}
.wc-mode.zed .t:after{content:'';position:absolute;left:38%;top:93%;width:7px;height:9px;background:#9be15d;border:3px solid #14161c;border-top:0;border-radius:0 0 6px 6px;transform-origin:top;animation:zSlime 2.6s ease-in infinite}
@keyframes zSlime{0%{transform:scaleY(.3)}70%{transform:scaleY(1.6)}100%{transform:scaleY(.3)}}
.wc-mode.zed .s{color:#d9ffb0}
.wc-mode.zed .go{background:#c6ff4a;color:#14161c;box-shadow:0 0 16px rgba(198,255,74,.7)}
.wc-mode.zed svg{height:100%;right:0;bottom:0}
.wc-mode.zed .zhand{transform-box:fill-box;transform-origin:50% 100%;animation:zRise 3.4s ease-in-out infinite}
@keyframes zRise{0%,100%{transform:translateY(10px) rotate(-4deg)}45%{transform:translateY(-10px) rotate(5deg)}60%{transform:translateY(-7px) rotate(-6deg)}}
.wc-mode.zed .zf{transform-box:fill-box;transform-origin:50% 100%;animation:zClaw 1.3s ease-in-out infinite alternate}
.wc-mode.zed .f1{animation-delay:-.2s}.wc-mode.zed .f2{animation-delay:-.7s;animation-duration:1.1s}.wc-mode.zed .f3{animation-delay:-.4s;animation-duration:1.5s}.wc-mode.zed .f4{animation-delay:-1s}.wc-mode.zed .f5{transform-origin:100% 100%;animation-duration:1.7s}
@keyframes zClaw{0%{transform:rotate(-7deg)}55%{transform:rotate(4deg)}70%{transform:rotate(9deg) scaleY(.92)}100%{transform:rotate(-2deg)}}
.wc-mode.zed .zblood{animation:zDrip 2.2s ease-in infinite}
@keyframes zDrip{0%{stroke-dasharray:0 30}80%,100%{stroke-dasharray:30 0}}
.wc-mode.zed:hover .zf{animation-duration:.45s}
.wc-mode.zed:hover .zhand,.wc-mode.zed:focus-visible .zhand{animation-duration:1.1s}
.wc-mode.zed .zbat{animation:zFly 7s linear infinite}
.wc-mode.zed .zbat path{transform-box:fill-box;transform-origin:center;animation:zFlap .22s ease-in-out infinite alternate}
.wc-mode.zed .b2{animation-duration:9.5s;animation-delay:-4s}
@keyframes zFly{0%{transform:translate(230px,30px) scale(.9)}25%{transform:translate(160px,14px) scale(.9)}50%{transform:translate(100px,40px) scale(.9)}75%{transform:translate(40px,18px) scale(.9)}100%{transform:translate(-30px,34px) scale(.9)}}
@keyframes zFlap{to{transform:scaleY(.35)}}
.wc-mode.zed .zeye{animation:zBlink 4s steps(1) infinite}.wc-mode.zed .e2{animation-delay:-2.3s}
@keyframes zBlink{0%,46%,54%,100%{opacity:1}48%,52%{opacity:0}}
.wc-mode.zed .zm{animation:zMoon 5s ease-in-out infinite}
@keyframes zMoon{50%{opacity:.6}}
.zfog{position:absolute;left:-50%;bottom:-8px;width:200%;height:46%;pointer-events:none;background:radial-gradient(ellipse at 20% 70%,rgba(190,230,200,.3),transparent 45%),radial-gradient(ellipse at 60% 80%,rgba(190,230,200,.24),transparent 42%),radial-gradient(ellipse at 90% 65%,rgba(190,230,200,.28),transparent 40%);animation:zFog 14s linear infinite}
.zfog.f2{bottom:-18px;opacity:.7;animation-duration:22s;animation-direction:reverse}
@keyframes zFog{from{transform:translateX(0)}to{transform:translateX(25%)}}
.wc-mode.zed .go,.wc-mode.zed .t,.wc-mode.zed .s,.wc-mode.zed .bst{z-index:2}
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
.wc-btn.death{position:relative;background:radial-gradient(circle at 50% 120%,#ff3b3b,#7a0f16 60%,#2a0508);color:#fff;-webkit-text-stroke:3px #14161c;paint-order:stroke fill}
.wc-ready{position:absolute;top:-10px;right:-8px;background:#ffd23f;color:#14161c;font:400 12px 'Lilita One',sans-serif;-webkit-text-stroke:0;padding:2px 7px;border-radius:8px;border:3px solid #14161c;font-style:normal;white-space:nowrap}
.wc-ready.on{animation:wcBounce .9s ease-in-out infinite}.wc-ready:empty{display:none}
@keyframes wcBounce{50%{transform:translateY(-4px) scale(1.08)}}
#wcWheel{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(6px,1.6vh,14px);padding:12px;background:radial-gradient(ellipse at 50% 45%,rgba(120,10,20,.92),rgba(10,4,6,.97) 70%);font-family:Nunito,sans-serif;color:#fff;text-align:center}
#wcWheel[hidden]{display:none}
.ww-title{font:400 clamp(30px,7vh,56px) 'Lilita One',sans-serif;color:#ff3b3b;-webkit-text-stroke:5px #14161c;paint-order:stroke fill;text-shadow:0 6px 0 #4a0508,0 0 30px rgba(255,40,40,.6);letter-spacing:.03em;line-height:1}
.ww-sub{font-weight:800;font-size:clamp(11px,2vh,14px);color:#ffb0b0;letter-spacing:.08em;text-transform:uppercase}
.ww-stage{position:relative;width:min(60vh,84vw,440px);aspect-ratio:1;margin-top:18px}
.ww-wheel{width:100%;height:100%;border-radius:50%;box-shadow:0 0 0 6px #14161c,0 0 0 12px #c9a227,0 0 0 16px #14161c,0 0 50px rgba(255,40,40,.55);transition:transform 5.2s cubic-bezier(.12,.7,.08,1)}
.ww-wheel svg{width:100%;height:100%;display:block}
.ww-pin{position:absolute;left:50%;top:-22px;width:44px;margin-left:-22px;z-index:2;filter:drop-shadow(0 4px 0 rgba(0,0,0,.5))}
.ww-hub{position:absolute;left:50%;top:50%;width:22%;margin:-11% 0 0 -11%;aspect-ratio:1;border-radius:50%;background:#efe6cc;border:5px solid #14161c;display:grid;place-items:center;z-index:2}
.ww-hub svg{width:70%}
.ww-btns{display:flex;gap:10px}
.ww-spin{border:4px solid #14161c;border-radius:16px;padding:10px 28px;font:400 clamp(20px,4vh,28px) 'Lilita One',sans-serif;color:#14161c;background:linear-gradient(#ffe27a,#f0a81e);box-shadow:0 6px 0 #14161c;cursor:pointer}
.ww-spin:disabled{background:#4a4f5a;color:#aab2c0;cursor:default}
.ww-x{border:4px solid #14161c;border-radius:16px;padding:10px 18px;font:400 clamp(18px,3.4vh,24px) 'Lilita One',sans-serif;color:#fff;background:#2e333e;box-shadow:0 6px 0 #14161c;cursor:pointer}
.ww-res{min-height:1.3em;font:400 clamp(18px,3.6vh,28px) 'Lilita One',sans-serif;color:#ffd23f;-webkit-text-stroke:4px #14161c;paint-order:stroke fill}
.ww-res.pop{animation:wwPop .5s cubic-bezier(.3,1.8,.5,1)}
@keyframes wwPop{from{transform:scale(.3)}}
@media (max-width:620px){.wc-row2{flex-wrap:wrap}.wc-row2 .death{order:-1;flex-basis:100%}}
.wc-how{margin-top:12px;background:rgba(20,22,28,.9);border:3px solid #14161c;border-radius:16px;padding:12px 16px;text-align:left}
.wc-how ul{margin:0;padding-left:18px;color:#cfd5df;font:700 13px/1.5 Nunito,sans-serif}
@media (max-width:620px){.wc-modes{flex-direction:column;gap:10px}.wc-mode{transform:none!important;min-height:clamp(84px,15.5vh,150px);padding:10px 14px}.wc-mode .t{font-size:clamp(22px,4.2vh,34px)}.wc-mode .s{margin:3px 0 6px;font-size:11px}.wc-mode .go{font-size:16px;padding:4px 12px}.wc-mode .bst{left:118px}.wc-badge{right:-4px;top:-24px}
  .wc-menu{padding:4px 0}.wc-title{margin:4px auto 10px}.wc-tag{font-size:11px;margin-bottom:8px;letter-spacing:.03em}.wc-stats{gap:5px;margin-bottom:10px}.wc-stat{padding:3px 8px;font-size:10px}.wc-stat b{font-size:15px;margin-left:4px}
  .wc-row2{margin-top:10px;gap:10px}.wc-btn{font-size:17px;padding:7px;border-width:3px;box-shadow:0 4px 0 #14161c}}
@media (max-height:380px){.wc-menu .wc-mode{min-height:90px}.wc-menu .wc-w1{font-size:38px}.wc-menu .wc-title{margin:0 auto 6px}.wc-menu .wc-row2{margin-top:8px}.wc-menu .wc-stats{margin-bottom:6px}}
@media (max-width:620px) and (max-height:700px){.wc-tag{display:none}.wc-mode{min-height:78px}}
#oText{white-space:pre-line}
.wc-kills{display:flex;gap:8px;justify-content:center;margin:8px 0 12px}
.wc-kills div{flex:1;background:#14161c;border-radius:12px;padding:6px 4px;font:800 10px Nunito,sans-serif;color:#aab2c0;letter-spacing:.08em}
.wc-kills b{display:block;font:400 26px 'Lilita One',sans-serif;color:#fff;letter-spacing:0}
.wc-kills .m b{color:#ff5a5a}.wc-kills .rec{outline:3px solid #ffd23f}.wc-kills .rec b{color:#ffd23f}
@media (max-height:460px){.wc-tag{display:none}.wc-w1{font-size:46px}.wc-road{height:34px;border-width:4px}.wc-w2{font-size:24px}.wc-car{width:86px}.wc-title{margin:4px auto 10px}.wc-stats{margin-bottom:8px}.wc-mode{min-height:104px}.wc-mode .s{margin:3px 0 6px}}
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
@media (max-width:520px){.ws-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ws-tab{min-width:0;font-size:17px;padding:6px}}
.ws-grid{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:12px;padding:4px 2px 12px;align-content:start}
.ws-card{position:relative;background:#262a34;border:3px solid #14161c;border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:5px;box-shadow:0 5px 0 #14161c}
.ws-card.own{border-color:#7ad957}
.ws-card.gold .ws-pic{background:#ffe9a8}
.ws-card.mythic{border-color:#b13cff;box-shadow:0 5px 0 #14161c,0 0 18px rgba(177,60,255,.45)}.ws-card.mythic .ws-pic{background:linear-gradient(135deg,#e9d4ff,#ffd6f0)}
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
  // Endless Waves' card art: a moonlit graveyard with bats, blinking eyes between the graves and a hand clawing out of the dirt
  const ICON_ZED = `<svg viewBox="0 0 220 160" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
<defs><radialGradient id="zMoon" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#f4f7d0"/><stop offset=".7" stop-color="#d9ff9a" stop-opacity=".45"/><stop offset="1" stop-color="#b6ff6a" stop-opacity="0"/></radialGradient></defs>
<circle class="zm" cx="166" cy="40" r="44" fill="url(#zMoon)"/><circle cx="166" cy="40" r="24" fill="#eef3c2" stroke="#14161c" stroke-width="3"/><circle cx="158" cy="34" r="5" fill="#cfd7a0"/><circle cx="174" cy="48" r="3.5" fill="#cfd7a0"/><circle cx="172" cy="30" r="2.5" fill="#cfd7a0"/>
<g class="zbat b1"><path d="M0 0 q-6 -7 -14 -3 q4 1 4 5 q-4 -2 -7 1 q6 1 9 5 q4 -4 8 -4 q4 0 8 4 q3 -4 9 -5 q-3 -3 -7 -1 q0 -4 4 -5 q-8 -4 -14 3z" fill="#14161c"/></g>
<g class="zbat b2"><path d="M0 0 q-6 -7 -14 -3 q4 1 4 5 q-4 -2 -7 1 q6 1 9 5 q4 -4 8 -4 q4 0 8 4 q3 -4 9 -5 q-3 -3 -7 -1 q0 -4 4 -5 q-8 -4 -14 3z" fill="#14161c"/></g>
<path d="M0 160 V128 Q50 112 110 120 T220 112 V160Z" fill="#0c120d"/>
<g fill="#3a4152" stroke="#14161c" stroke-width="4" stroke-linejoin="round"><path d="M24 132 v-34 a16 16 0 0 1 32 0 v34z"/><path d="M182 128 v-26 a13 13 0 0 1 26 0 v26z"/><path d="M66 134 v-16 h-8 v-8 h8 v-8 h8 v8 h8 v8 h-8 v16z"/></g>
<text x="40" y="112" text-anchor="middle" font-family="Lilita One,Arial Black,sans-serif" font-size="12" fill="#6b7488">RIP</text>
<g class="zeye"><circle cx="150" cy="122" r="2.6" fill="#c6ff4a"/><circle cx="159" cy="122" r="2.6" fill="#c6ff4a"/></g>
<g class="zeye e2"><circle cx="38" cy="146" r="2.2" fill="#ff4a3a"/><circle cx="46" cy="146" r="2.2" fill="#ff4a3a"/></g>
<g class="zhand"><path d="M110 172 L112 126 Q131 118 150 126 L153 172Z" fill="#7d8f68" stroke="#14161c" stroke-width="5" stroke-linejoin="round"/><path d="M118 160 l4 -10 M126 158 l-3 -9 M134 156 l4 -9 M142 157 l-3 -9" stroke="#3b2a1e" stroke-width="2"/><path d="M117 155 L145 152" stroke="#3b2a1e" stroke-width="1.6"/><path d="M107 172 L108 146 l5 4 l4 -7 l5 6 l5 -8 l5 7 l6 -6 l4 7 l6 -5 l3 6 l5 -2 L156 172Z" fill="#4b3a5c" stroke="#14161c" stroke-width="4" stroke-linejoin="round"/><path d="M114 160 l3 10 M130 156 l-2 12 M146 158 l2 10" stroke="#2f2440" stroke-width="2"/><g class="zf f1"><polyline points="113,104 108,86 103,74" stroke="#14161c" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polyline points="113,104 108,86 103,74" stroke="#7d8f68" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M105 87 h6" stroke="#4f5e42" stroke-width="1.6"/><path d="M106.3 73.7 L101.4 67.1 L100.4 76.2Z" fill="#5b4a2c" stroke="#14161c" stroke-width="2" stroke-linejoin="round"/></g><g class="zf f2"><polyline points="124,100 123,78 119,63" stroke="#14161c" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polyline points="124,100 123,78 119,63" stroke="#7d8f68" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M120 79 h6" stroke="#4f5e42" stroke-width="1.6"/><path d="M122.3 63.1 L118.4 55.9 L116.2 64.8Z" fill="#5b4a2c" stroke="#14161c" stroke-width="2" stroke-linejoin="round"/></g><g class="zf f3"><polyline points="136,100 139,79 137,65" stroke="#14161c" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polyline points="136,100 139,79" stroke="#7d8f68" stroke-width="7" stroke-linecap="round" fill="none"/><polyline points="139,79 137,65" stroke="#14161c" stroke-width="7" stroke-linecap="round" fill="none"/><polyline points="139,79 137,65" stroke="#efe6cc" stroke-width="3.4" stroke-linecap="round" fill="none"/><circle cx="139" cy="79" r="3.6" fill="#efe6cc" stroke="#14161c" stroke-width="2"/><circle cx="139" cy="82" r="2.6" fill="#9b1a1f"/></g><g class="zf f4"><polyline points="147,104 152,88 155,77" stroke="#14161c" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polyline points="147,104 152,88 155,77" stroke="#7d8f68" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M149 89 h6" stroke="#4f5e42" stroke-width="1.6"/><path d="M157.8 78.8 L158.0 70.6 L151.6 77.1Z" fill="#5b4a2c" stroke="#14161c" stroke-width="2" stroke-linejoin="round"/></g><g class="zf f5"><polyline points="108,122 96,112 91,101" stroke="#14161c" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polyline points="108,122 96,112 91,101" stroke="#7d8f68" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M93 113 h6" stroke="#4f5e42" stroke-width="1.6"/><path d="M94.3 100.6 L89.2 94.1 L88.5 103.2Z" fill="#5b4a2c" stroke="#14161c" stroke-width="2" stroke-linejoin="round"/></g><path d="M106 128 Q103 110 110 100 Q130 92 150 100 Q157 112 152 128 Q130 136 106 128Z" fill="#7d8f68" stroke="#14161c" stroke-width="5" stroke-linejoin="round"/><path d="M116 104 q8 -4 12 3 q-6 6 -12 -3z" fill="#5f7350"/><path d="M140 118 q6 -2 8 4 q-5 3 -8 -4z" fill="#5f7350"/><path d="M114 124 q6 -8 4 -16 M128 126 q2 -10 -2 -18" stroke="#56684a" stroke-width="1.8" fill="none"/><ellipse cx="139" cy="110" rx="7" ry="5" fill="#9b1a1f" stroke="#14161c" stroke-width="2.5"/><ellipse cx="139" cy="110" rx="3.4" ry="2.2" fill="#e8dcc0"/><path d="M112 136 l8 -2 M114 132 l2 7 M119 131 l2 7 M124 130 l2 7" stroke="#14161c" stroke-width="1.8"/><path class="zblood" d="M140 115 q1 6 -1 10 q-2 3 1 6" stroke="#c4161e" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="147" cy="133" r="2.4" fill="#c4161e"/></g>
<path d="M84 160 q8 -18 22 -14 q10 -12 28 -6 q16 -10 30 4 q12 -2 16 16z" fill="#2a1f17" stroke="#14161c" stroke-width="4"/><circle cx="96" cy="150" r="3" fill="#4a3828"/><circle cx="150" cy="148" r="2.5" fill="#4a3828"/>
</svg><i class="zfog f1"></i><i class="zfog f2"></i>`;
  const letters = w => [...w].map((c, i) => `<span class="wc-lt" style="--i:${i}">${c}</span>`).join('');
  const CAR_SVG = (body, roof, cop) => `<svg viewBox="0 0 170 74" aria-hidden="true"><path d="M8 50 Q6 34 24 32 L52 30 L70 12 Q76 8 86 8 L116 8 Q126 8 132 16 L146 30 Q164 32 164 46 L164 54 Q164 58 158 58 L12 58 Q8 58 8 54Z" fill="${body}" stroke="#14161c" stroke-width="5" stroke-linejoin="round"/><path d="M60 30 L74 15 Q78 12 84 12 L98 12 L98 30Z M106 30 L106 12 L114 12 Q122 12 126 18 L136 30Z" fill="${roof}" stroke="#14161c" stroke-width="4" stroke-linejoin="round"/>${cop ? '<rect x="84" y="-2" width="12" height="9" rx="2" fill="#ff2e3a" stroke="#14161c" stroke-width="3"/><rect x="98" y="-2" width="12" height="9" rx="2" fill="#3a8bff" stroke="#14161c" stroke-width="3"/>' : '<path d="M30 44 H150" stroke="#fff" stroke-width="6" opacity=".7"/>'}<circle cx="160" cy="42" r="4" fill="#fff6b0" stroke="#14161c" stroke-width="2"/><g class="wh"><circle cx="42" cy="58" r="14" fill="#14161c"/><circle cx="42" cy="58" r="6" fill="#aab2c0"/><rect x="40" y="46" width="4" height="24" fill="#5a606c"/></g><g class="wh"><circle cx="132" cy="58" r="14" fill="#14161c"/><circle cx="132" cy="58" r="6" fill="#aab2c0"/><rect x="130" y="46" width="4" height="24" fill="#5a606c"/></g></svg>`;
  // the title's trick: a getaway car tears along the road under the name, smashing the BLVD letters into the air
  // and making DEAD END jump; every other run a dead cop's car is right behind it. Tap the title to send one now.
  let driving = false, runs = 0;
  function driveBy() {
    const tt = $id('wcTitle'); if (!tt || driving || !tt.offsetWidth) return; driving = true;
    const road = tt.querySelector('.wc-lane'), chase = runs++ % 2 === 1;
    const cars = [{ el: document.createElement('div'), cop: false, lag: 0 }]; if (chase) cars.push({ el: document.createElement('div'), cop: true, lag: 330 });
    for (const c of cars) { c.el.className = 'wc-car'; c.el.innerHTML = c.cop ? CAR_SVG('#f5f7fa', '#2c4f9e', true) : CAR_SVG(['#ff3b3b', '#ffd23f', '#9b5cff', '#1fd1a5'][runs % 4], '#9fd8ff', false); road.appendChild(c.el); }
    const lts = [...tt.querySelectorAll('.wc-w2 .wc-lt')], tops = [...tt.querySelectorAll('.wc-w1 .wc-lt')], hit = new Set();
    const W = road.clientWidth, cw = cars[0].el.offsetWidth, T = 1500, t0 = performance.now();
    const rr0 = road.getBoundingClientRect();
    const step = now => {
      let alive = false;
      for (const c of cars) {
        const k = Math.max(0, (now - t0 - c.lag) / T), x = -cw + (W + cw * 2) * k; if (k < 1) alive = true;
        c.el.style.transform = `translateX(${x}px) rotate(${Math.sin(now / 40) * 1.2}deg)`;
        if (c.cop || k <= 0 || k >= 1) continue;
        const nose = rr0.left + x + cw * .95;
        for (const el of lts.concat(tops)) {
          if (hit.has(el)) continue; const r = el.getBoundingClientRect(); if (nose < r.left + r.width * .5) continue; hit.add(el);
          if (tops.includes(el)) el.animate([{ transform: 'none' }, { transform: 'translateY(-22px) rotate(' + (Math.random() * 16 - 8) + 'deg)', offset: .35 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
          else { const h = 70 + Math.random() * 60, sp = (Math.random() < .5 ? -1 : 1) * (240 + Math.random() * 300); el.animate([{ transform: 'none' }, { transform: `translate(${30 + Math.random() * 40}px,-${h}px) rotate(${sp * .5}deg)`, offset: .4 }, { transform: `translate(0,8px) rotate(${sp}deg)`, offset: .8 }, { transform: 'translateY(-4px) rotate(' + sp + 'deg)', offset: .9 }, { transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.2,.7,.4,1)' }); }
        }
        if (Math.random() < .35) { const p = document.createElement('i'); p.className = 'wc-puff'; p.style.left = (x + 4) + 'px'; p.style.bottom = '2px'; road.appendChild(p); setTimeout(() => p.remove(), 800); }
      }
      if (alive) requestAnimationFrame(step); else { for (const c of cars) c.el.remove(); driving = false; }
    };
    requestAnimationFrame(step);
  }
  setInterval(() => { const t = $id('sTitle'); if (t && !t.hidden && document.visibilityState === 'visible' && (!shopEl || shopEl.hidden)) driveBy(); }, 7000);
  let menuBuilt = false, kitStart = null, shopEl = null, shopTab = 'guns', shopFrom = null, shopMsg = '', shopMsgT = 0;
  const $id = id => document.getElementById(id);
  function buildMenu() {
    if (menuBuilt || !$id('sTitle') || !$id('bPlay')) return; menuBuilt = true;
    kitStart = $id('bPlay').onclick;
    const st = document.createElement('style'); st.textContent = MENU_CSS + HOME_CSS; document.head.appendChild(st);
    // the start page
    $id('sTitle').innerHTML = `<div class="wc-menu">
      <button class="wh-rb wh-gear" id="bGear" aria-label="Settings">${IC('gear')}</button><button class="wh-rb wh-help" id="bHelp" aria-label="How to play">?</button><button class="wh-rb wh-wheel" id="bWheel2" aria-label="Death wheel">${IC('wheel')}<i class="wh-free" id="wcReady2"></i></button>
      <div class="wc-title intro" id="wcTitle" title="Tap me">${HOME_SKY}<span class="wc-badge">3D</span><div class="wc-w1">${letters('DEAD\u00a0END')}</div><div class="wc-road"><span class="wc-w2">${letters('BLVD')}</span><div class="wc-lane"></div></div></div>
      <div class="wc-tag">Steal cars · Blast everything · Survive the dead</div>
      <div class="wc-stats" id="wcStats"></div>
      <div class="wc-modes">
        <button class="wc-mode city" id="bPlay">${ICON_CITY}<span class="t">ZOMBIE<br>TOWN</span><span class="s">Free roam · Dead cops · Cars</span><span class="go">PLAY ${IC('play')}</span><span class="bst" id="wcBestC"></span></button>
        <button class="wc-mode zed" id="bZombie">${ICON_ZED}<span class="t">ENDLESS<br>WAVES</span><span class="s">Waves · Bosses</span><span class="go">PLAY ${IC('play')}</span><span class="bst" id="wcBestZ"></span></button>
      </div>
      <div class="wc-row2"><button class="wc-btn gold" id="bShopT">SHOP</button><button class="wc-btn death" id="bWheel">${IC('skull')} DEATH WHEEL<i class="wc-ready" id="wcReady"></i></button><button class="wc-btn dark" id="bHow">HOW TO PLAY</button></div>
      <div class="wc-how" id="wcHow" hidden><ul>${GAME.how.map(h => `<li>${h}</li>`).join('')}</ul></div>
      <span hidden><b id="tBest"></b><b id="tCoins"></b><button id="bSkins"></button></span>
    </div>`;
    $id('wcTitle').addEventListener('pointerdown', () => { if (!driving && S && !S.eggs.title) { S.eggs.titleN = (S.eggs.titleN || 0) + 1; if (S.eggs.titleN >= 10) { S.eggs.title = 1; asMenu(() => achCheck()); } persist(); } driveBy(); });
    setTimeout(() => $id('wcTitle').classList.remove('intro'), 1600); setTimeout(driveBy, 1700);
    // the title dresses up for the mode you point at: rotten green for the zombies (no flashing police lights)
    const mn = $id('sTitle').querySelector('.wc-menu');
    for (const [id, c] of [['bPlay', 'hc'], ['bZombie', 'hz']]) { const b = $id(id); b.addEventListener('pointerenter', () => mn.classList.add(c)); b.addEventListener('pointerleave', () => mn.classList.remove(c)); b.addEventListener('focus', () => mn.classList.add(c)); b.addEventListener('blur', () => mn.classList.remove(c)); }
    $id('bPlay').onclick = () => { MODE = 'city'; SUB = 'free'; kitStart(); };
    $id('bZombie').onclick = () => { MODE = 'zombie'; SUB = 'free'; kitStart(); };
    $id('bShopT').onclick = () => openShopUI('guns', 'sTitle');
    $id('bWheel').onclick = () => openWheel();
    $id('bHow').onclick = () => { const h = $id('wcHow'); h.hidden = !h.hidden; };
    $id('bHelp').onclick = () => { const h = $id('wcHow'); h.hidden = !h.hidden; if (!h.hidden) h.scrollIntoView({ block: 'nearest' }); };
    $id('bWheel2').onclick = () => openWheel(); $id('bGear').onclick = () => { K.audio && K.audio(); openMeta('prof'); };
    // game over: play the same mode again, switch modes, or shop
    const again = $id('bAgain');
    again.insertAdjacentHTML('afterend', '<button class="big" id="bOther"></button>');
    $id('bOther').onclick = () => { MODE = MODE === 'zombie' || SUB !== 'free' ? 'city' : 'zombie'; SUB = 'free'; kitStart(); };
    again.onclick = () => kitStart();
    $id('bMenu').insertAdjacentHTML('afterend', '<button id="bShop2">Shop</button>');
    $id('oText').insertAdjacentHTML('afterend', '<div class="wc-kills" id="wcKills"></div>');
    $id('bShop2').onclick = () => openShopUI('guns', 'sOver');
    const label = () => { const z = MODE === 'zombie', sb = !z && SUB !== 'free'; $id('bOther').textContent = z || sb ? 'Zombie Town' : 'Endless Waves'; $id('bOther').className = 'big' + (z || sb ? '' : ' zed'); again.textContent = z ? 'Zombies again' : SUB === 'blitz' ? 'Blitz again' : SUB === 'race' ? 'Race again' : SUB === 'explore' ? 'Explore again' : 'Play again'; again.className = 'big' + (z ? ' zed' : ''); };
    new MutationObserver(() => { label(); menuStats(); overKills(); overCard(); }).observe($id('sOver'), { attributes: true });
    new MutationObserver(menuStats).observe($id('sTitle'), { attributes: true });
    label(); menuStats();
    // the shop overlay
    shopEl = document.createElement('div'); shopEl.id = 'wcShop'; shopEl.hidden = true; document.body.appendChild(shopEl);
    shopEl.addEventListener('click', shopClick);
    metaMenu();
    // the shared mute button shows emoji: draw our own speaker instead
    const mb = $id('bMute'); if (mb) { const fix = () => { if (mb.textContent) mb.innerHTML = IC(K.save && K.save.mute ? 'mute' : 'sound'); }; new MutationObserver(fix).observe(mb, { childList: true, characterData: true, subtree: true }); fix(); }
    addEventListener('keydown', e => { if (metaEl && !metaEl.hidden && e.code === 'Escape') { e.stopPropagation(); closeMeta(); return; } if (wheelEl && !wheelEl.hidden && e.code === 'Escape') { e.stopPropagation(); closeWheel(); return; } if (!shopEl.hidden && (e.code === 'Escape' || e.code === 'KeyB')) { e.stopPropagation(); closeShopUI(); } }, true);
  }
  // the game-over kill board: this match, your best match in this mode, and the account's all-time total
  function overKills() {
    const el = $id('wcKills'); if (!el || !GS || !S) return;
    const rec = GS.kRec && GS.kills > 0;
    el.innerHTML = `<div class="m${rec ? ' rec' : ''}">${rec ? 'NEW BEST!' : 'KILLS'}<b>${GS.kills}</b></div><div>BEST ${GS.mode === 'zombie' ? '(ZOMBIE)' : '(CITY)'}<b>${fmt(S.bk[GS.mode] || 0)}</b></div><div>ALL-TIME<b>${fmt(S.kills)}</b></div>`;
  }
  function menuStats() {
    if (!S || !$id('wcStats')) return;
    if (profBar()) { wheelBadge(); $id('wcBestC').innerHTML = S.bk.city ? IC('crown') + ' Best: ' + fmt(S.bk.city) + ' Kills' : ''; $id('wcBestZ').innerHTML = S.zbest ? IC('crown') + ' Best: Wave ' + S.zbest : S.bk.zombie ? IC('crown') + ' Best: ' + fmt(S.bk.zombie) + ' Kills' : ''; return; }
    $id('wcStats').innerHTML = `<span class="wc-stat cash">CASH<b>${money(S.cash)}</b></span><span class="wc-stat kills">ALL-TIME KILLS<b>${fmt(S.kills)}</b></span><span class="wc-stat">GUNS<b>${S.owned.length}/${WEAPONS.length}</b></span><span class="wc-stat">UPGRADES<b>${UPGRADES.reduce((n, u) => n + (S.up[u.id] || 0), 0)}/${UPGRADES.reduce((n, u) => n + u.prices.length, 0)}</b></span>`;
    wheelBadge();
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
  const gunDesc = wp => wp.vortex ? 'Opens a black hole that eats crowds' : wp.id === 'nuke' ? 'Flattens a whole block' : wp.cluster ? 'Splits into a carpet of bombs' : wp.chain ? 'Lightning jumps zombie to zombie' : wp.xb ? 'Explosive rounds' : wp.burn ? 'Fire shells set zombies alight' : wp.id === 'crossbow' ? 'Silent bolts through 4 zombies' : wp.id === 'nailgun' ? 'Nails zombies to each other' : wp.id === 'dualpist' ? 'One in each hand' : wp.kind === 'throw' ? 'Throw and boom' : wp.kind === 'flame' ? 'Sets zombies alight' : wp.kind === 'rocket' ? (wp.shell ? 'Rapid explosive shells' : 'Blows up cars and hordes') : wp.gore === 'boom' ? 'Pops zombies like balloons' : wp.pierce > 2 ? 'Pierces ' + (wp.pierce > 9 ? 'everyone' : wp.pierce + ' zombies') : wp.head > .5 ? 'Headshot machine' : wp.pellets > 1 ? 'Blows limbs off up close' : wp.spin ? 'Spins up, then shreds' : wp.id === 'pistol' ? 'Your trusty sidearm' : 'Fast and reliable';
  const sbar = (name, k) => `<div class="ws-bar"><span>${name}</span><i><u style="width:${Math.round(Math.max(.06, Math.min(1, k)) * 100)}%"></u></i></div>`;
  function renderShop() {
    const cards = [];
    if (shopTab === 'guns') for (const wp of WEAPONS) {
      const own = S.owned.includes(wp.id), main = S.main === wp.id, shot = (wp.dmg || 0) * (wp.pellets || 1);
      const btnH = !own ? `<button class="ws-buy${S.cash < wp.price ? ' no' : ''}" data-a="gun:${wp.id}">BUY ${money(wp.price)}</button>` : main ? `<button class="ws-buy done">EQUIPPED</button>` : `<button class="ws-buy eq" data-a="main:${wp.id}">EQUIP</button>`;
      cards.push(`<div class="ws-card${own ? ' own' : ''}${wp.price >= 80000 ? ' mythic' : wp.price >= 15000 ? ' gold' : ''}">${own ? '<span class="ws-tag">∞ AMMO</span>' : ''}<div class="ws-pic"><canvas data-gun="${wp.id}" width="340" height="128"></canvas></div><div class="ws-name">${wp.name.toUpperCase()}</div><div class="ws-txt">${gunDesc(wp)}</div>${sbar('POWER', Math.sqrt(shot / 420))}${sbar('RATE', Math.sqrt(1 / wp.rate / 30))}${sbar('RANGE', wp.range / 1500)}${btnH}</div>`);
    }
    else if (shopTab === 'up') for (const u of UPGRADES) {
      const lv = S.up[u.id] || 0, max = lv >= u.prices.length, pips = u.prices.map((_, k) => `<i style="display:inline-block;width:20px;height:20px;margin:0 4px;border-radius:50%;border:3px solid #14161c;background:${k < lv ? '#ffd23f' : '#4a505e'}"></i>`).join('');
      cards.push(`<div class="ws-card${max ? ' own' : ''}"><div class="ws-pic">${pips}</div><div class="ws-name">${u.name.toUpperCase()}</div><div class="ws-txt">${u.text}</div><div class="ws-txt" style="color:#ffd23f">Level ${lv} / ${u.prices.length}</div>${max ? '<button class="ws-buy done">MAXED</button>' : `<button class="ws-buy${S.cash < u.prices[lv] ? ' no' : ''}" data-a="up:${u.id}">BUY ${money(u.prices[lv])}</button>`}</div>`);
    }
    else if (shopTab === 'garage') for (const g of VEHX.filter(v => !v.rare || S.cars.includes(v.id))) {
      const d = CARS[g.id], own = S.cars.includes(g.id), ride = S.ride === g.id, lk = !own && g.lvl && S.lvl < g.lvl;
      const btnH = lk ? `<button class="ws-buy no">LEVEL ${g.lvl}</button>` : !own ? `<button class="ws-buy${S.cash < g.price ? ' no' : ''}" data-a="car:${g.id}">BUY ${money(g.price)}</button>` : ride ? '<button class="ws-buy done">YOUR RIDE</button>' : `<button class="ws-buy eq" data-a="ride:${g.id}">MAKE IT YOUR RIDE</button>`;
      cards.push(`<div class="ws-card${own ? ' own' : ''}"><div class="ws-pic"><canvas data-car="${g.id}" width="340" height="128"></canvas></div><div class="ws-name">${d.name.toUpperCase()}</div>${sbar('SPEED', d.maxV / 650)}${sbar('ARMOR', d.hp / 760)}${sbar('GRIP', d.turn / 3.1)}${btnH}</div>`);
    }
    else for (const it of ITEMS) {
      const n = S.items[it.id] || 0, full = n >= ITEM_MAX;
      cards.push(`<div class="ws-card"><span class="ws-tag">KEY ${it.key}</span><div class="ws-pic"><canvas data-ic="${it.ic}" width="340" height="128"></canvas></div><div class="ws-name">${it.name.toUpperCase()}</div><div class="ws-txt">${it.text}</div><div class="ws-txt" style="color:#ffd23f">You have ${n} / ${ITEM_MAX}</div>${full ? '<button class="ws-buy done">FULL</button>' : `<button class="ws-buy${S.cash < it.price ? ' no' : ''}" data-a="item:${it.id}">BUY ${money(it.price)}</button>`}</div>`);
    }
    const note = { guns: 'Guns are yours forever, with unlimited ammo. EQUIP picks the gun you start each run holding.', up: 'Upgrades last forever, in both modes.', garage: 'Your ride is parked next to you when a run starts. Paint and mod your cars in the Garage (title page). Rare cars are hidden in the districts.', style: '', items: 'Items carry into your runs: use them with their key (or the buttons on touch).' }[shopTab];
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
  function spend(n) { if (S.cash < n) { say('Not enough cash yet: play a run to earn more!'); K.sfx(160, .12, 'square', .04); return false; } S.cash -= n; S.st.spent += n; return true; }
  function shopClick(e) {
    const b = e.target.closest('[data-a]'); if (!b) return; K.audio && K.audio();
    const [a, id] = b.dataset.a.split(':');
    if (a === 'close') { closeShopUI(); return; }
    if (a === 'tab' && id === 'style') { const f = shopFrom; closeShopUI(); openMeta('style', f); return; }
    if (a === 'tab') { shopTab = id; shopMsg = ''; K.sfx(800, .04, 'square', .03); }
    else if (a === 'gun') { const w = WBY[id]; if (!S.owned.includes(id) && spend(w.price)) { S.owned.push(id); S.main = id; say(w.name + (K.state === 'play' ? ' is yours! Equipped for your next match' : ' is yours forever!')); K.chime(659, [0, 4, 7, 12]); } }
    else if (a === 'main') { S.main = id; say(WBY[id].name + (K.state === 'play' ? ' equipped for your next match' : ' equipped')); K.sfx(900, .05, 'square', .04); }
    else if (a === 'up') { const u = UBY[id], lv = S.up[id] || 0; if (lv < u.prices.length && spend(u.prices[lv])) { S.up[id] = lv + 1; say(u.name + ' level ' + (lv + 1) + '!'); K.chime(659, [0, 4, 7, 12]); } }
    else if (a === 'car') { const g = VBY[id]; if (g && !g.rare && !(g.lvl && S.lvl < g.lvl) && !S.cars.includes(id) && spend(g.price)) { S.cars.push(id); S.ride = id; say('The ' + CARS[id].name + ' is in your garage'); K.chime(659, [0, 4, 7, 12]); } }
    else if (a === 'ride') { S.ride = id; say('The ' + CARS[id].name + ' is your ride'); K.sfx(900, .05, 'square', .04); }
    else if (a === 'item') { const it = ITEMS.find(q => q.id === id); if ((S.items[id] || 0) < ITEM_MAX && spend(it.price)) { S.items[id] = (S.items[id] || 0) + 1; say('+1 ' + it.name); K.chime(784, [0, 4, 7]); } }
    persist(); renderShop();
  }


  /* ---------- the Death Wheel: one free spin a day ---------- */
  // slices clockwise from the top; w = how likely it is. A prize is saved the moment you spin, so closing the
  // page mid-spin never loses it.
  const WHEEL = [
    { k: 'cash', v: 250, w: 22, t: '$250', c: '#7a0f16' },
    { k: 'death', w: 18, t: 'DEATH', c: '#0b0b0e' },
    { k: 'cash', v: 750, w: 16, t: '$750', c: '#7a0f16' },
    { k: 'cash', v: 500, w: 14, t: '$500', c: '#2a0d10' },
    { k: 'cash', v: 2500, w: 8, t: '$2,500', c: '#7a0f16' },
    { k: 'item', id: 'bribe', n: 1, w: 10, t: 'DECOY', c: '#2a0d10' },
    { k: 'gun', w: 4, t: 'FREE GUN', c: '#5a1fa0' },
    { k: 'cash', v: 10000, w: 3, t: 'JACKPOT', c: '#c9a227' },
  ];
  const SKULL = `<svg viewBox="0 0 40 40"><path d="M20 3C10 3 4 10 4 18c0 5 3 9 6 10v6h20v-6c3-1 6-5 6-10 0-8-6-15-16-15z" fill="#efe6cc" stroke="#14161c" stroke-width="3"/><circle cx="13.5" cy="18" r="5" fill="#14161c"/><circle cx="26.5" cy="18" r="5" fill="#14161c"/><path d="M20 22l-3 5h6z" fill="#14161c"/><path d="M14 34v-4M18 34v-4M22 34v-4M26 34v-4" stroke="#14161c" stroke-width="2"/></svg>`;
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const wheelReady = () => S && S.wheel !== today();
  let wheelEl = null, wheelRot = 0, spinning = false, wheelTimer = 0;
  function wheelBadge() {
    const r = $id('wcReady'); if (!r || !S) return;
    const r2 = $id('wcReady2'); if (r2) r2.textContent = wheelReady() ? 'FREE' : '';
    if (wheelReady()) { r.textContent = 'FREE SPIN!'; r.className = 'wc-ready on'; return; }
    const m = new Date(); m.setHours(24, 0, 0, 0); const left = Math.max(0, m - new Date()), h = Math.floor(left / 36e5), mi = Math.floor(left % 36e5 / 6e4);
    r.textContent = h + 'h ' + mi + 'm'; r.className = 'wc-ready';
  }
  setInterval(wheelBadge, 30000);
  function wheelSVG() {
    const n = WHEEL.length, R0 = 100, out = [];
    WHEEL.forEach((q, i) => {
      const a0 = (i / n) * TAU - Math.PI / 2 - Math.PI / n, a1 = a0 + TAU / n, x0 = 100 + Math.cos(a0) * R0, y0 = 100 + Math.sin(a0) * R0, x1 = 100 + Math.cos(a1) * R0, y1 = 100 + Math.sin(a1) * R0;
      out.push(`<path d="M100 100 L${x0.toFixed(2)} ${y0.toFixed(2)} A${R0} ${R0} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z" fill="${q.c}" stroke="#14161c" stroke-width="2"/>`);
      const am = (i / n) * 360;
      const label = q.k === 'death' ? `<g transform="translate(-9 -84) scale(.45)">${SKULL.replace(/<\/?svg[^>]*>/g, '')}</g>` : `<text x="0" y="-62" text-anchor="middle" font-family="Lilita One,Arial Black,sans-serif" font-size="${q.t.length > 7 ? 10 : 12.5}" fill="${q.k === 'cash' && q.v >= 10000 ? '#14161c' : '#fff'}" stroke="#14161c" stroke-width="${q.v >= 10000 ? 0 : 2.6}" paint-order="stroke">${q.t}</text>`;
      out.push(`<g transform="translate(100 100) rotate(${am})">${label}${q.k === 'death' ? '<text x="0" y="-48" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="10" fill="#ff3b3b" stroke="#14161c" stroke-width="2.4" paint-order="stroke">DEATH</text>' : ''}</g>`);
    });
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; out.push(`<circle cx="${(100 + Math.cos(a) * 94).toFixed(1)}" cy="${(100 + Math.sin(a) * 94).toFixed(1)}" r="2.2" fill="${i % 2 ? '#ffd23f' : '#fff6c8'}"/>`); }
    return `<svg viewBox="0 0 200 200">${out.join('')}</svg>`;
  }
  const PIN = `<svg viewBox="0 0 44 60"><path d="M22 58 L6 18 a16 16 0 1 1 32 0z" fill="#efe6cc" stroke="#14161c" stroke-width="4" stroke-linejoin="round"/><circle cx="22" cy="16" r="6" fill="#c4161e" stroke="#14161c" stroke-width="3"/></svg>`;
  function openWheel() {
    if (!S || K.state === 'play') return;
    if (!wheelEl) {
      wheelEl = document.createElement('div'); wheelEl.id = 'wcWheel'; wheelEl.hidden = true; document.body.appendChild(wheelEl);
      wheelEl.innerHTML = `<div class="ww-title">THE DEATH WHEEL</div><div class="ww-sub">One free spin a day. Spin it if you dare.</div>
        <div class="ww-stage"><div class="ww-pin">${PIN}</div><div class="ww-wheel" id="wwWheel">${wheelSVG()}</div><div class="ww-hub">${SKULL}</div></div>
        <div class="ww-res" id="wwRes"></div><div class="ww-btns"><button class="ww-spin" id="wwSpin">SPIN</button><button class="ww-x" id="wwX">BACK</button></div>`;
      $id('wwSpin').onclick = spinWheel; $id('wwX').onclick = closeWheel;
    }
    $id('sTitle').hidden = true; wheelEl.hidden = false; spinState();
    // menus are silent in the kit: open the sound up while the wheel is on screen
    if (K.audio() && K.master) K.master.gain.setTargetAtTime(1, K.ac.currentTime, .05);
  }
  function spinState() {
    const b = $id('wwSpin'), ok = wheelReady();
    b.disabled = !ok || spinning; b.textContent = spinning ? 'SPINNING...' : ok ? 'SPIN' : 'COME BACK TOMORROW';
    if (!ok && !spinning && !$id('wwRes').textContent) { const m = new Date(); m.setHours(24, 0, 0, 0); const left = m - new Date(); $id('wwRes').textContent = 'Next spin in ' + Math.floor(left / 36e5) + 'h ' + Math.floor(left % 36e5 / 6e4) + 'm'; }
  }
  function closeWheel() {
    if (!wheelEl || wheelEl.hidden || spinning) return;
    wheelEl.hidden = true; $id('wwRes').textContent = '';
    if (K.state === 'title') $id('sTitle').hidden = false;
    if (K.master && K.state !== 'play' && K.state !== 'over') K.master.gain.setTargetAtTime(0, K.ac.currentTime, .05);
    menuStats();
  }
  function pickSlice() { let t = R() * WHEEL.reduce((n, q) => n + q.w, 0); for (let i = 0; i < WHEEL.length; i++) { t -= WHEEL[i].w; if (t <= 0) return i; } return 0; }
  // hand the prize over and say what it was
  function award(q) {
    if (q.k === 'cash') { S.cash += q.v; return q.v >= 10000 ? 'JACKPOT! +' + money(q.v) : '+' + money(q.v); }
    if (q.k === 'item') { S.items[q.id] = Math.min(ITEM_MAX, (S.items[q.id] || 0) + q.n); return '+' + q.n + ' ' + ITEMS.find(i => i.id === q.id).name + (q.n > 1 ? 's' : ''); }
    if (q.k === 'gun') {
      const left = WEAPONS.filter(w => !S.owned.includes(w.id) && w.price <= 30000);
      if (!left.length) { S.cash += 5000; return 'You own them all: +' + money(5000); }
      const w = pick(left); S.owned.push(w.id); return 'FREE ' + w.name.toUpperCase() + '!';
    }
    S.st.deaths++; asMenu(() => achCheck());
    return 'DEATH... the wheel takes nothing but your hope';
  }
  function spinWheel() {
    if (spinning || !wheelReady()) return;
    spinning = true; const i = pickSlice(), q = WHEEL[i], msg = award(q); S.wheel = today(); persist();
    $id('wwRes').textContent = ''; $id('wwRes').className = 'ww-res'; spinState();
    const n = WHEEL.length, cur = ((wheelRot % 360) + 360) % 360, target = (360 - i * 360 / n + rr(-.38, .38) * 360 / n + 360) % 360;
    wheelRot += 360 * 6 + ((target - cur + 360) % 360);
    const wh = $id('wwWheel'); wh.style.transform = `rotate(${wheelRot}deg)`;
    // tick as each slice passes the pin
    let last = -1; const tick = () => {
      if (!spinning) return; const m = getComputedStyle(wh).transform; if (m && m !== 'none') { const v = m.split('(')[1].split(','), ang = (Math.atan2(+v[1], +v[0]) * 180 / Math.PI + 360) % 360, sl = Math.floor((ang + 180 / n) / (360 / n)); if (sl !== last) { last = sl; K.sfx(1100, .03, 'square', .05); } }
      requestAnimationFrame(tick);
    }; requestAnimationFrame(tick);
    setTimeout(() => {
      spinning = false; const r = $id('wwRes'); r.textContent = msg; r.className = 'ww-res pop';
      if (q.k === 'death') { K.sfx(140, .6, 'sawtooth', .1, -90); K.flash('#600', .5); } else { K.chime(q.v >= 10000 || q.k === 'gun' ? 784 : 523, [0, 4, 7, 12, 16]); }
      spinState(); wheelBadge();
    }, 5300);
  }
