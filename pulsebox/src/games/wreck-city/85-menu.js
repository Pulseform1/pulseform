  /* ================= the menus: start page, mode cards, game-over buttons, the shop and the Death Wheel ================= */
  // The kit's title card is replaced by Dead End Blvd's own start page (the bot's rampage keeps playing behind it).
  // The home screen is the logo, a profile bar, the two mode cards and four big buttons (Missions, Garage, Rewards,
  // Shop); a gear in the corner opens Settings and How to Play. The shop lives in the menus only: never during a run.
  // Every overlay uses the shared look from 84-home.js (UI_CSS).
  const MENU_CSS = `
.wc-w1{display:flex;justify-content:center;font-size:min(clamp(50px,11.5vh,104px),15vw);transform:rotate(-2.5deg)}
.wc-lt{display:inline-block;color:#ff3b3b;-webkit-text-stroke:6px #14161c;paint-order:stroke fill;text-shadow:0 7px 0 #8d0f1a,0 12px 0 rgba(0,0,0,.35)}
.wc-logo{display:block;width:min(calc(100% - 64px),660px,calc(26vh * 2.63));height:auto;margin:6px auto 0;filter:drop-shadow(0 6px 0 rgba(0,0,0,.35)) drop-shadow(0 0 16px rgba(0,0,0,.4));pointer-events:none;-webkit-user-drag:none}
.wc-title.intro .wc-logo{animation:wcLogoIn .8s cubic-bezier(.2,1.3,.4,1) backwards}@keyframes wcLogoIn{from{opacity:0;transform:scale(1.2)}}
.wc-title .wc-lane{top:auto;height:46%;border-radius:0}
.wc-title.intro .wc-lt{animation:wcIn .7s cubic-bezier(.3,1.6,.5,1) backwards;animation-delay:calc(var(--i) * 60ms + .15s)}
.wc-lane{position:absolute;left:0;right:0;bottom:0;top:-80%;overflow:hidden;border-radius:0 0 8px 8px;pointer-events:none}
@keyframes wcIn{from{transform:translateY(-110vh) rotate(-30deg)}}
.wc-road{position:relative;margin:4px auto 0;width:92%;height:min(clamp(40px,8vh,68px),11vw);background:#2b2e36;border:5px solid #14161c;border-radius:12px;box-shadow:0 7px 0 rgba(0,0,0,.4);transform:rotate(-2.5deg);display:flex;align-items:center;justify-content:center}
.wc-road:before{content:'';position:absolute;left:10px;right:10px;top:50%;height:5px;margin-top:-2px;background:repeating-linear-gradient(90deg,#ffc531 0 26px,transparent 26px 46px);opacity:.55}
.wc-w2{position:relative;display:flex;gap:.28em;font-size:min(clamp(28px,6.2vh,52px),8vw);line-height:1}
.wc-w2 .wc-lt{color:#ffc531;text-shadow:0 5px 0 #b37400;-webkit-text-stroke:5px #14161c}
.wc-car{position:absolute;left:0;bottom:-2px;width:min(clamp(96px,20vh,170px),25vw);pointer-events:none;z-index:3;transform:translateX(-200px);will-change:transform}
.wc-car svg{display:block;width:100%;height:auto;overflow:visible;transform:scaleX(-1)}   /* nose first: the drawing faces left, the cars drive right */
.wc-car .wh{transform-box:fill-box;transform-origin:center;animation:wcSpin .25s linear infinite}
@keyframes wcSpin{to{transform:rotate(360deg)}}
.wc-puff{position:absolute;width:22px;height:22px;border-radius:50%;background:#d9dde4;border:3px solid #14161c;pointer-events:none;z-index:2;animation:wcPuff .7s ease-out forwards}
@keyframes wcPuff{to{transform:translate(-30px,-26px) scale(1.8);opacity:0}}
.wc-badge{position:absolute;right:-20px;top:-18px;background:#14161c;color:#ffc531;font:400 clamp(12px,2.2vh,16px) var(--u-fh);padding:3px 8px;border-radius:9px;transform:rotate(12deg);border:3px solid #ffc531;z-index:4}
.wc-menu.hz .wc-w1 .wc-lt{color:#a6ea5c;text-shadow:0 7px 0 #1f4a14}
#oText{white-space:pre-line}
/* the Death Wheel */
#wcWheel .u-in{width:min(560px,100%);align-items:center}
#wcWheel .u-head{width:100%}
.ww-body{flex:1;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2vh,16px);padding:6px 0}
.ww-sub{font:700 var(--u-f2)/1.35 var(--u-fb);color:var(--u-sub);text-align:center}
#wcWheel{background:radial-gradient(ellipse at 50% 40%,#3d4220 0%,#1c1f12 52%,#070805 100%)!important;overflow:hidden}
#wcWheel:before{content:'';position:absolute;left:50%;top:42%;width:170vmax;height:170vmax;margin:-85vmax 0 0 -85vmax;background:repeating-conic-gradient(rgba(220,210,140,.05) 0 6deg,transparent 6deg 18deg);animation:wwRay 40s linear infinite;pointer-events:none;-webkit-mask:radial-gradient(circle,#000 8%,transparent 46%);mask:radial-gradient(circle,#000 8%,transparent 46%)}
#wcWheel:after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 45%,rgba(0,0,0,.65) 100%)}
#wcWheel .u-in{position:relative;z-index:1}
.ww-emb{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}
.ww-emb i{position:absolute;bottom:-12px;width:4px;height:4px;border-radius:50%;background:#b9b8a6;box-shadow:0 0 4px 1px rgba(170,190,120,.35);opacity:0;animation:wwEmb linear infinite}
@keyframes wwEmb{0%{transform:translate(0,0) scale(1);opacity:0}10%{opacity:.9}100%{transform:translate(var(--dx),-105vh) scale(.3);opacity:0}}
.ww-stage{position:relative;width:min(44vh,72vw,360px);aspect-ratio:1;margin:clamp(30px,5vh,44px) 0 clamp(40px,7vh,64px);transform:perspective(1000px) rotateX(15deg)}
/* 3D and legendary dressing: a slow rune halo behind, an iron stand under it, a crown on the pin, a shine sweeping the face */
.ww-halo{position:absolute;inset:-25%;z-index:-2;pointer-events:none;animation:wwRay 70s linear infinite;opacity:.75;transition:opacity .4s,filter .4s}.ww-halo svg{width:100%;height:100%;display:block;overflow:visible}
.ww-halo .in{transform-origin:150px 150px;animation:wwRay 38s linear infinite reverse}
.ww-stage.spin .ww-halo{opacity:1;filter:brightness(1.6)}.ww-stage.dead .ww-halo{opacity:.25;filter:grayscale(1)}
.ww-stand{position:absolute;left:50%;top:87%;width:72%;height:24%;margin-left:-36%;z-index:-1;pointer-events:none;filter:drop-shadow(0 10px 12px rgba(0,0,0,.7))}.ww-stand svg{width:100%;height:100%;display:block}
.ww-crown{position:absolute;left:50%;top:-23.5%;width:23%;margin-left:-11.5%;z-index:4;pointer-events:none;filter:drop-shadow(0 4px 0 rgba(0,0,0,.5)) drop-shadow(0 0 10px rgba(255,170,40,.6));animation:wwCrown 1.2s ease-in-out infinite}.ww-crown svg{width:100%;display:block}
@keyframes wwCrown{50%{filter:drop-shadow(0 4px 0 rgba(0,0,0,.5)) drop-shadow(0 0 18px rgba(255,170,40,.95))}}
.ww-crown .ww-beam{transform-origin:40px 22px;animation:wwBeam 1.2s linear infinite}@keyframes wwBeam{0%{transform:scaleX(1)}25%{transform:scaleX(.08)}50%{transform:scaleX(-1)}75%{transform:scaleX(.08)}100%{transform:scaleX(1)}}
.ww-stage.spin .ww-crown .ww-beam{animation-duration:.45s}
.ww-gloss:after{content:'';position:absolute;inset:0;border-radius:50%;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.28) 47%,rgba(255,250,220,.08) 52%,transparent 60%);background-size:300% 100%;background-position:110% 0;animation:wwShine 5.5s ease-in-out infinite}
@keyframes wwShine{0%,62%{background-position:110% 0}100%{background-position:-10% 0}}
#wcWheel .u-title.ww-t{color:#f2c21b;padding-bottom:6px;letter-spacing:.06em;text-shadow:0 1px 0 #b88a0e,0 2px 0 #8a6408,0 3px 0 #5a4206,0 4px 0 #2e2604,0 5px 0 #14161c,0 8px 12px rgba(0,0,0,.75),0 0 18px rgba(160,200,60,.35)}
.ww-frame{position:absolute;inset:-9%;z-index:0;pointer-events:none;filter:drop-shadow(0 12px 18px rgba(0,0,0,.7))}
.ww-frame svg{width:100%;height:100%;display:block}
.ww-frame .b{animation:wwBulb .9s steps(1) infinite}.ww-frame .b.o{animation-delay:-.45s}
@keyframes wwBulb{0%{fill:#ffc34a;filter:url(#wwFG)}50%{fill:#5a3410;filter:none}}
.ww-stage.spin .ww-frame .b{animation-duration:.18s}.ww-stage.spin .ww-frame .b.o{animation-delay:-.09s}
.ww-stage.won .ww-frame .b{animation:wwBulbW .5s steps(1) infinite}@keyframes wwBulbW{0%{fill:#fff;filter:url(#wwFG)}50%{fill:#ffd23f;filter:url(#wwFG)}}
.ww-stage.dead .ww-frame .b{animation:none;fill:#1e3a10}
.ww-wheel{position:absolute;inset:0;border-radius:50%;z-index:1;box-shadow:0 0 0 3px #14161c,0 0 30px 6px rgba(150,190,60,.22);transition:transform 5.2s cubic-bezier(.12,.7,.08,1);will-change:transform}
.ww-wheel svg{width:100%;height:100%;display:block}
.ww-gloss{position:absolute;inset:0;border-radius:50%;z-index:2;pointer-events:none;overflow:hidden;background:radial-gradient(ellipse 70% 50% at 34% 20%,rgba(255,255,255,.26),transparent 58%),conic-gradient(from 0deg,transparent 0 28deg,rgba(255,255,255,.09) 44deg,transparent 62deg,transparent 200deg,rgba(255,255,255,.07) 222deg,transparent 244deg),linear-gradient(180deg,rgba(255,255,255,.06),transparent 42%,rgba(0,0,0,.32)),radial-gradient(circle at 50% 50%,transparent 58%,rgba(0,0,0,.45) 100%)}
.ww-hit{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0}
.ww-hit svg{width:100%;height:100%;display:block}
.ww-stage.won .ww-hit{animation:wwHit 1s ease-in-out 3}@keyframes wwHit{50%{opacity:1}}
.ww-pin{position:absolute;left:50%;top:-13%;width:15%;margin-left:-7.5%;z-index:4;transform-origin:50% 22%;filter:drop-shadow(0 5px 0 rgba(0,0,0,.55)) drop-shadow(0 0 8px rgba(255,60,40,.5))}
.ww-pin svg{width:100%;display:block}
.ww-hub{position:absolute;left:50%;top:50%;width:26%;margin:-13% 0 0 -13%;aspect-ratio:1;border-radius:50%;z-index:3;background:radial-gradient(circle at 38% 32%,#7a6a52,#3a2c1e 55%,#1a140e 85%);border:4px solid #14161c;box-shadow:0 0 0 2px #9aa0a8,0 0 0 4px #5d636c,0 0 0 6px #2a2d33,0 0 0 8.5px #14161c,0 8px 16px rgba(0,0,0,.7),0 0 18px 4px rgba(140,255,80,.22),inset 0 4px 5px rgba(255,255,255,.22),inset 0 -9px 12px rgba(0,0,0,.65);display:grid;place-items:center}
.ww-hub svg{width:74%;overflow:visible}
.ww-hub .eye{fill:#8dff4a;animation:wwEye 1.6s ease-in-out infinite;filter:url(#wwHG)}@keyframes wwEye{50%{fill:#2f6a12}}
.ww-stage.spin .ww-hub .eye{animation-duration:.25s}
.ww-burst{position:absolute;left:50%;top:50%;width:0;height:0;z-index:5;pointer-events:none}
.ww-burst i{position:absolute;left:-5px;top:-5px;width:10px;height:10px;border-radius:2px;animation:wwBurst 1.3s cubic-bezier(.15,.7,.3,1) forwards}
@keyframes wwBurst{0%{transform:translate(0,0) rotate(0) scale(.4);opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1);opacity:0}}
.ww-stage.shake{animation:wwShake .55s}@keyframes wwShake{10%,50%,90%{transform:perspective(1000px) rotateX(15deg) translate(-7px,3px)}30%,70%{transform:perspective(1000px) rotateX(15deg) translate(7px,-3px)}}
.ww-side{display:flex;flex-direction:column;align-items:center;gap:clamp(6px,1.4vh,12px);width:100%}
body:has(#wcWheel:not([hidden])) #wcTapPill{display:none!important}
.ww-res{min-height:1.3em;text-align:center;font:400 clamp(18px,3.4vh,26px)/1.2 var(--u-fh);color:var(--u-gold);-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill}
.ww-res.pop{animation:uReveal .5s cubic-bezier(.3,1.8,.5,1)}
.ww-res.gold{color:#fff3a6;text-shadow:0 0 12px #ffd23f}
.ww-res.dead{color:#ff3b3b;text-shadow:0 0 14px rgba(255,0,0,.6)}
#wcWheel .ww-spin{min-width:min(300px,78vw);font-size:clamp(22px,3.6vh,30px);letter-spacing:2px;background:linear-gradient(#ffb02e,#d0661a 60%,#a8460e);color:#fff;-webkit-text-stroke:3px #14161c;paint-order:stroke fill;box-shadow:0 0 0 3px #14161c,0 6px 0 #5a2a06,0 0 22px 4px rgba(255,160,40,.35),inset 0 3px 0 rgba(255,255,255,.35)}
#wcWheel .ww-spin:not(:disabled){animation:wwPulse 1.4s ease-in-out infinite}@keyframes wwPulse{50%{transform:scale(1.05);box-shadow:0 0 0 3px #14161c,0 6px 0 #5a2a06,0 0 34px 10px rgba(255,170,50,.5),inset 0 3px 0 rgba(255,255,255,.35)}}
#wcWheel .ww-spin:disabled{background:linear-gradient(#4a4d55,#2a2c32);color:#c9ccd3;font-size:clamp(15px,2.4vh,19px);-webkit-text-stroke:0;box-shadow:0 0 0 3px #14161c,0 5px 0 #111}
.ww-odds{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:min(420px,92vw)}
.ww-odds span{display:flex;align-items:center;gap:5px;padding:3px 9px;border-radius:99px;background:rgba(0,0,0,.45);border:2px solid #14161c;font:700 12px/1.2 var(--u-fb);color:#e9dcc8}
.ww-odds b{width:10px;height:10px;border-radius:3px;border:1.5px solid #14161c}
@media (prefers-reduced-motion:reduce){.ww-halo,.ww-halo .in,.ww-crown,.ww-crown .ww-beam,.ww-gloss:after,#wcWheel:before,.ww-emb i,.ww-frame .b,#wcWheel .ww-spin{animation:none!important}}
.ww-prize{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:rgba(8,9,12,.72);animation:wwPf .25s ease-out}@keyframes wwPf{from{opacity:0}}
.ww-pc{position:relative;width:min(380px,88vw);padding:16px 16px 14px;border:4px solid var(--u-ink);border-radius:var(--u-r3);background:radial-gradient(circle at 50% 38%,#5a1fa0,#24113f 70%);box-shadow:0 0 0 3px #ffd23f,0 0 34px 6px rgba(255,210,63,.45),var(--u-sh2);text-align:center;animation:uReveal .55s cubic-bezier(.3,1.8,.5,1)}
.ww-pc.g{background:radial-gradient(circle at 50% 38%,#ffe98a,#b8860b 75%)}
.ww-pc .k{position:relative;font:400 clamp(16px,2.6vh,20px)/1 var(--u-fh);color:#ffd23f;-webkit-text-stroke:3px var(--u-ink);paint-order:stroke fill;letter-spacing:1px}
.ww-pc .rays{position:absolute;left:50%;top:44%;width:150%;aspect-ratio:1;margin:-75% 0 0 -75%;background:repeating-conic-gradient(rgba(255,240,170,.16) 0 10deg,transparent 10deg 24deg);border-radius:50%;animation:wwRay 9s linear infinite;pointer-events:none;-webkit-mask:radial-gradient(circle,#000 30%,transparent 68%);mask:radial-gradient(circle,#000 30%,transparent 68%)}@keyframes wwRay{to{transform:rotate(360deg)}}
.ww-pc canvas{position:relative;display:block;width:100%;aspect-ratio:424/160;margin:6px 0 4px;filter:drop-shadow(0 6px 0 rgba(0,0,0,.35))}
.ww-pc .n{position:relative;font:400 clamp(24px,4.2vh,34px)/1.05 var(--u-fh);color:#fff;-webkit-text-stroke:5px var(--u-ink);paint-order:stroke fill}
.ww-pc .t{position:relative;margin:6px 0 12px;font:700 var(--u-f2)/1.35 var(--u-fb);color:#f1e6ff}.ww-pc.g .t{color:#3a2600}
.ww-pc .bs{position:relative;display:flex;gap:8px;justify-content:center}.ww-pc .bs .u-btn{flex:1}
@media (prefers-reduced-motion:reduce){.ww-pc .rays{animation:none}.ww-pc{animation:none}}
.ww-gold{animation:wwGold 1.4s ease-in-out infinite alternate}@keyframes wwGold{from{opacity:.82}to{opacity:1}}
.ww-spin{min-width:min(280px,80vw);font-size:clamp(22px,3.6vh,28px)!important;padding:10px 28px!important;border-radius:var(--u-r3)!important;box-shadow:var(--u-sh2)!important}
.ww-spin:disabled{background:var(--u-bg2)!important;color:var(--u-sub)!important;box-shadow:var(--u-sh1)!important}
@media (orientation:landscape) and (max-height:560px){.ww-body{flex-direction:row;flex-wrap:wrap;gap:6px 24px}.ww-stage{width:min(64vh,300px);margin-top:20px}.ww-side{display:flex;flex-direction:column;align-items:center;gap:10px;max-width:300px}}
.ww-side{display:contents}
@media (orientation:landscape) and (max-height:560px){.ww-side{display:flex}}
/* the shop */
.ws-filt{display:flex;justify-content:center;gap:8px;margin:0 0 8px}.ws-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 16px;border:3px solid var(--u-ink);border-radius:999px;background:var(--u-bg2);color:var(--u-sub);font:400 15px/1 var(--u-fh);box-shadow:var(--u-sh1);cursor:pointer}.ws-chip.on{background:var(--u-gold);color:var(--u-ink)}.ws-chip b{font:inherit;opacity:.75}.ws-empty{grid-column:1/-1;padding:28px 12px;text-align:center;font:800 var(--u-f2)/1.4 var(--u-fb);color:var(--u-sub)}
.ws-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:var(--u-s3);align-content:start}
.ws-card{position:relative;display:flex;flex-direction:column;gap:5px;padding:9px;background:var(--u-bg2);border:var(--u-bd);border-radius:var(--u-r3);box-shadow:var(--u-sh1);min-width:0}
.ws-card.own{border-color:#2f6a2a}
.ws-card.mythic{border-color:var(--u-purple)}
.ws-pic{position:relative;height:66px;display:grid;place-items:center;border-radius:var(--u-r2);background:#d4d9e1;overflow:hidden}
.ws-card.gold .ws-pic{background:#f6e2a8}.ws-card.mythic .ws-pic{background:#dccbff}
.ws-pic canvas{width:170px;height:64px;max-width:100%}
.ws-pic.g3{height:80px}.ws-pic.g3 canvas{width:212px;height:auto}
.ws-pic.o3{height:76px}.ws-pic.o3 canvas{position:absolute;left:50%;top:50%;width:160px;height:70px;max-width:none;transform:translate(-50%,-50%)}.ws-pic.up.on .up-art{visibility:hidden}
.ws-pic.up .up-art{height:62px;width:auto;max-width:100%}.ws-pic.up .pips{position:absolute;right:7px;bottom:6px;gap:3px}.ws-pic.up .pips i{width:11px;height:11px;border-width:2px}
.ws-pic .pips{display:flex;gap:6px}.ws-pic .pips i{width:18px;height:18px;border-radius:50%;border:3px solid var(--u-ink);background:#9aa3ad}.ws-pic .pips i.f{background:var(--u-gold)}
.ws-name{font:400 var(--u-f3)/1.05 var(--u-fh);color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ws-txt{font:700 var(--u-f1)/1.3 var(--u-fb);color:var(--u-sub);min-height:14px}
.ws-txt.g{color:var(--u-gold)}
.ws-bar{display:flex;align-items:center;gap:6px;font:800 10px/1 var(--u-fb);color:var(--u-sub);letter-spacing:.04em}
.ws-bar span{width:44px}.ws-bar i{flex:1;height:6px;border-radius:3px;background:var(--u-ink);overflow:hidden}.ws-bar i u{display:block;height:100%;background:var(--u-gold)}
.ws-buy{margin-top:auto;width:100%;padding:7px 6px;font-size:15px}
.ws-tag{position:absolute;top:5px;right:6px;z-index:1;background:var(--u-ink);color:var(--u-gold);font:400 11px var(--u-fh);padding:2px 7px;border-radius:999px}
.ws-tag.p{color:#d7b8ff}
.ws-card.wheelg{border-color:#ffd23f;box-shadow:0 0 0 2px #14161c,0 0 14px 2px rgba(255,210,63,.55)}
.ws-card.wheelg .ws-pic{background:linear-gradient(115deg,#ffb3b3,#ffd9a0,#fff3a6,#bff5c4,#b8e4ff,#dcc4ff)}
.ws-tag.w{color:#14161c;background:linear-gradient(90deg,#ffd23f,#ff9a2a)}
.ws-card.relic{border-color:#ffd23f;background:linear-gradient(165deg,#3a0c14,#14080c 55%,#241608);box-shadow:0 0 0 2px #14161c,0 0 16px 2px rgba(220,40,40,.5)}
.ws-card.relic .ws-pic{background:radial-gradient(ellipse at 50% 62%,#ffe9b0,#e0a23a 55%,#8a1a1a 120%)}
.ws-card.relic.lock .ws-pic{background:radial-gradient(ellipse at 50% 60%,#4a0e18,#14060a 70%)}
.ws-card.relic .ws-name{color:#ffd23f;text-shadow:0 0 8px rgba(255,90,58,.7)}
.ws-card.relic .ws-txt{color:#e9c9c0}
.ws-tag.r{color:#14161c;background:linear-gradient(90deg,#ffd23f,#ff5a3a)}
.ws-txt.q{display:flex;gap:5px;align-items:flex-start;color:#ffb3a0;min-height:30px}.ws-txt.q .ic,.ws-txt.q svg{flex:none;width:13px;height:13px;margin-top:1px}
.ws-prog{display:flex;align-items:center;gap:6px;font:800 11px/1 var(--u-fb);color:#ffd23f;white-space:nowrap}.ws-prog i{flex:1;min-width:30px;height:8px;border-radius:4px;background:#000;border:1px solid #6a1420;overflow:hidden}.ws-prog u{display:block;height:100%;background:linear-gradient(90deg,#c4161e,#ffd23f)}
.ws-card.relic .ws-buy.off{background:#1e070b;color:#ff8a7a;border-color:#000;cursor:default}
.ws-buy.gem.pri{background:var(--u-purple);color:#fff}.ws-buy.gem .ic{filter:drop-shadow(0 1px 0 rgba(0,0,0,.35))}
`;
  const letters = w => [...w].map((c, i) => `<span class="wc-lt" style="--i:${i}">${c}</span>`).join('');
  const CAR_SVG = (body, roof, cop) => `<svg viewBox="0 0 170 74" aria-hidden="true"><path d="M8 50 Q6 34 24 32 L52 30 L70 12 Q76 8 86 8 L116 8 Q126 8 132 16 L146 30 Q164 32 164 46 L164 54 Q164 58 158 58 L12 58 Q8 58 8 54Z" fill="${body}" stroke="#14161c" stroke-width="5" stroke-linejoin="round"/><path d="M60 30 L74 15 Q78 12 84 12 L98 12 L98 30Z M106 30 L106 12 L114 12 Q122 12 126 18 L136 30Z" fill="${roof}" stroke="#14161c" stroke-width="4" stroke-linejoin="round"/>${cop ? '<rect x="84" y="-2" width="12" height="9" rx="2" fill="#ff2e3a" stroke="#14161c" stroke-width="3"/><rect x="98" y="-2" width="12" height="9" rx="2" fill="#3a8bff" stroke="#14161c" stroke-width="3"/>' : '<path d="M30 44 H150" stroke="#fff" stroke-width="6" opacity=".7"/>'}<circle cx="160" cy="42" r="4" fill="#fff6b0" stroke="#14161c" stroke-width="2"/><g class="wh"><circle cx="42" cy="58" r="14" fill="#14161c"/><circle cx="42" cy="58" r="6" fill="#aab2c0"/><rect x="40" y="46" width="4" height="24" fill="#5a606c"/></g><g class="wh"><circle cx="132" cy="58" r="14" fill="#14161c"/><circle cx="132" cy="58" r="6" fill="#aab2c0"/><rect x="130" y="46" width="4" height="24" fill="#5a606c"/></g></svg>`;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // the title's trick: a getaway car tears along the road under the name, smashing the BLVD letters into the air
  // and making DEAD END jump; every other run a dead cop's car is right behind it. Tap the title to send one now.
  let driving = false, runs = 0;
  function driveBy() {
    const tt = $id('wcTitle'); if (!tt || driving || !tt.offsetWidth) return; driving = true;
    const road = tt.querySelector('.wc-lane'), chase = runs++ % 2 === 1;
    const cars = [{ el: document.createElement('div'), cop: false, lag: 0 }]; if (chase) cars.push({ el: document.createElement('div'), cop: true, lag: 330 });
    for (const c of cars) { const pt = ['#ff3b3b', '#ffd23f', '#9b5cff', '#1fd1a5'][runs % 4]; c.el.className = 'wc-car'; c.el.innerHTML = c.cop ? h3Html('img', 'car:police|', CAR_SVG('#f5f7fa', '#2c4f9e', true), 'car') : h3Html('img', 'car:sedan|' + pt, CAR_SVG(pt, '#9fd8ff', false), 'car'); road.appendChild(c.el); }
    const lts = [...tt.querySelectorAll('.wc-w2 .wc-lt')], tops = [...tt.querySelectorAll('.wc-w1 .wc-lt')], hit = new Set();
    const W = road.clientWidth, cw = cars[0].el.offsetWidth, T = 1500, t0 = performance.now();
    const rr0 = road.getBoundingClientRect();
    const step = now => {
      let alive = false;
      for (const c of cars) {
        const k = Math.max(0, (now - t0 - c.lag) / T), x = -cw + (W + cw * 2) * k; if (k < 1) alive = true;
        c.el.style.transform = `translateX(${x}px) rotate(${Math.sin(now / 40) * 1.2}deg)`;
        if (c.cop || k <= 0 || k >= 1) continue;
        if (k > .45 && !hit.has(tt)) { hit.add(tt); const lg = tt.querySelector('.wc-logo'); if (lg) lg.animate([{ transform: 'none' }, { transform: 'translateY(-10px) rotate(-1.5deg) scale(1.03)', offset: .35 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' }); }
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
  setInterval(() => { const t = $id('sTitle'); if (t && !t.hidden && document.visibilityState === 'visible' && !reduced()) driveBy(); }, 9000);
  let menuBuilt = false, kitStart = null, shopEl = null, shopTab = 'guns', shopOwn = false, shopFrom = null, shopMsg = '', shopMsgT = 0, shopReveal = '';
  const $id = id => document.getElementById(id);

  /* ---------- shared bits: the cash counter that rolls, coins that fly to it ---------- */
  let cashShown = null;
  // roll a cash pill (its <b>) from what was last shown to the real balance
  function rollCash(el, delay) {
    const b = el && (el.querySelector('b') || el); if (!b || !S) return;
    const to = Math.floor(S.cash); if (cashShown === null || reduced() || cashShown === to) { cashShown = to; b.textContent = money(to); return; }
    const from = cashShown; b.textContent = money(from);
    const t0 = performance.now() + (delay || 0), dur = Math.min(900, 350 + Math.abs(to - from) / 40);
    const step = now => {
      if (!b.isConnected) return; const k = Math.max(0, Math.min(1, (now - t0) / dur)), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      cashShown = v; b.textContent = money(v); if (k < 1) requestAnimationFrame(step); else b.parentElement && b.parentElement.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 220 });
    };
    requestAnimationFrame(step);
  }
  // a few coins fly from a button to a cash pill
  function flyCoins(fromEl, toEl, n) {
    if (!fromEl || !toEl || reduced()) return; const a = fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : fromEl, z = toEl.getBoundingClientRect(); if (!z.width) return;
    for (let i = 0; i < (n || 7); i++) {
      const el = document.createElement('i'); el.className = 'u-coin'; el.innerHTML = IC('coin'); el.firstChild.style.cssText = 'width:100%;height:100%'; document.body.appendChild(el);
      const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = z.left + 16, y1 = z.top + z.height / 2, mx = x0 + (Math.random() - .5) * 120, my = y0 - 40 - Math.random() * 60;
      el.animate([{ transform: `translate(${x0}px,${y0}px) scale(.5)` }, { transform: `translate(${mx}px,${my}px) scale(1.1)`, offset: .4 }, { transform: `translate(${x1}px,${y1}px) scale(.7)` }], { duration: 560 + i * 50, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' }).onfinish = () => el.remove();
    }
  }
  const cashPill = id => `<span class="u-cash" id="${id}">${IC('coin')}<b>${money(cashShown === null ? S.cash : cashShown)}</b></span>`;

  function buildMenu() {
    if (menuBuilt || !$id('sTitle') || !$id('bPlay')) return; menuBuilt = true;
    kitStart = $id('bPlay').onclick;
    const st = document.createElement('style'); st.textContent = UI_CSS + HOME_CSS + MENU_CSS; document.head.appendChild(st);
    // the start page
    $id('sTitle').innerHTML = `<div class="wc-menu u-ui">
      <button class="h-gear" id="bGear" aria-label="Settings and how to play">${h3Html('img', 'h_gear', IC('gear'), 'gear')}</button>
      <div class="wc-head"><div class="wc-title intro" id="wcTitle" title="Tap me"><img class="wc-logo" src="${LOGO_IMG}" alt="Dead End 3D Blvd" draggable="false"><div class="wc-lane"></div></div>
      <div class="wp-bar" id="wcStats" role="button" aria-label="Your profile and stats"></div></div>
      <div class="wc-modes">
        <div class="wc-mode city" id="wcCity">${h3Html('city', 'h_city car:sedan|#8a5a3a car:taxi| car:compact|#6cc4ff', ART_CITY)}<span class="mc-t">ZOMBIE TOWN</span><span class="mc-s">Free roam · Missions · Dead cops</span><span class="mc-r" id="wcBestC"></span>
          <div class="mc-ch"><button class="mc-chip" data-c="dist" id="wcDist"></button><button class="mc-chip" data-c="modes">${IC('grid')}<span class="l1">More modes</span><span class="l2">Modes</span></button></div>
          <button class="mc-play" id="bPlay">PLAY ${IC('play')}</button></div>
        <div class="wc-mode zed" id="wcZed">${h3Html('zed', 'h_zed h_hand h_dirt h_bat', ART_ZED)}<span class="mc-t">ENDLESS<br>WAVES</span><span class="mc-s">Wave after wave · Bosses</span><span class="mc-r" id="wcBestZ"></span>
          <button class="mc-play" id="bZombie">PLAY ${IC('play')}</button></div>
        <div class="wc-mode dh" id="wcDh"><span class="mc-art dh-art" id="wcDhArt">${dhCardPic()}</span><span class="mc-t">DEAD<br>HIGHWAY</span><span class="mc-s">Rolling fortress · Endless road</span><span class="mc-r" id="wcBestH"></span>
          <button class="mc-play" id="bDh">PLAY ${IC('play')}</button></div>
      </div>
      <div id="hqHomeSlot" style="display:contents"><!-- HQ --></div>
      <nav class="wh-big" id="wcTiles"></nav>
      <span hidden><b id="tBest"></b><b id="tCoins"></b><button id="bSkins"></button></span>
    </div>`;
    $id('wcTitle').addEventListener('pointerdown', () => { if (!driving && S && !S.eggs.title) { S.eggs.titleN = (S.eggs.titleN || 0) + 1; if (S.eggs.titleN >= 10) { S.eggs.title = 1; asMenu(() => achCheck()); } persist(); } driveBy(); });
    setTimeout(() => $id('wcTitle').classList.remove('intro'), 1600);
    for (const k of ['car:police|', 'car:sedan|#ff3b3b', 'car:sedan|#ffd23f', 'car:sedan|#9b5cff', 'car:sedan|#1fd1a5']) h3Want(k);   // the cars that drive past the logo, ready before they come if (!reduced()) setTimeout(driveBy, 1700);
    // the title dresses up for the mode you point at: rotten green for the zombies
    const mn = $id('sTitle').querySelector('.wc-menu'), zc = $id('wcZed');
    zc.addEventListener('pointerenter', () => mn.classList.add('hz')); zc.addEventListener('pointerleave', () => mn.classList.remove('hz'));
    $id('bPlay').onclick = e => { e && e.stopPropagation(); MODE = 'city'; SUB = 'free'; kitStart(); };
    $id('bZombie').onclick = e => { e && e.stopPropagation(); MODE = 'zombie'; SUB = 'free'; kitStart(); };
    $id('bDh').onclick = e => { e && e.stopPropagation(); K.audio && K.audio(); dhOpen(); };
    $id('wcDh').addEventListener('click', e => { if (!e.target.closest('.mc-play')) $id('bDh').click(); });
    // the whole card plays too; its chips open the district picker and the other modes
    for (const [cid, pid] of [['wcCity', 'bPlay'], ['wcZed', 'bZombie']]) $id(cid).addEventListener('click', e => {
      const c = e.target.closest('.mc-chip'); K.audio && K.audio();
      if (c) { openMeta(c.dataset.c, 'sTitle'); return; }
      if (!e.target.closest('.mc-play')) $id(pid).click();
    });
    $id('wcTiles').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; K.audio && K.audio(); openCat(b.dataset.v, 'sTitle'); });
    $id('wcStats').addEventListener('click', () => { K.audio && K.audio(); openMeta('prof', 'sTitle'); });
    $id('bGear').onclick = () => { K.audio && K.audio(); openMeta('set', 'sTitle'); };
    // game over: play the same mode again, switch modes, menu or shop (the card itself is drawn by 88-over.js)
    const again = $id('bAgain');
    again.insertAdjacentHTML('afterend', '<button class="big" id="bOther"></button>');
    $id('bOther').onclick = () => { MODE = MODE === 'zombie' || SUB !== 'free' ? 'city' : 'zombie'; SUB = 'free'; kitStart(); };
    again.onclick = () => kitStart();
    const label = () => { const z = MODE === 'zombie', sb = !z && SUB !== 'free'; $id('bOther').textContent = z || sb ? 'Zombie Town' : 'Endless Waves'; again.textContent = z ? 'Play again' : SUB === 'blitz' ? 'Blitz again' : SUB === 'race' ? 'Race again' : SUB === 'explore' ? 'Explore again' : 'Play again'; };
    new MutationObserver(() => { label(); menuStats(); overCard(); }).observe($id('sOver'), { attributes: true });
    new MutationObserver(menuStats).observe($id('sTitle'), { attributes: true });
    for (const id of ['sOver', 'sPause']) { const e = $id(id); if (e) e.classList.add('u-ui'); }
    // the camera zoom on the pause screen too, so it can be set mid-run
    { const card = $id('sPause') && $id('sPause').querySelector('.card'), res = $id('bResume');
      if (card && res) {
        res.insertAdjacentHTML('beforebegin', '<div class="wm-tg wc-pz"><span class="ic">' + IC('zoom') + '</span><span>Zoom</span><span class="wm-vol"><input type="range" min="0" max="100" step="1" data-vol="zoom" aria-label="Camera zoom"><output></output></span></div>');
        const row = card.querySelector('.wc-pz'), inp = row.querySelector('input'), out = row.querySelector('output');
        const show = () => { const v = Math.round(camZoomV() * 100); inp.value = v; inp.style.setProperty('--p', v + '%'); out.textContent = zoomTxt(v / 100); };
        inp.addEventListener('input', () => { S.set.zoom = Math.round(+inp.value) / 100; inp.style.setProperty('--p', inp.value + '%'); out.textContent = zoomTxt(S.set.zoom); });
        inp.addEventListener('change', () => persist());
        new MutationObserver(() => { if (!$id('sPause').hidden) show(); }).observe($id('sPause'), { attributes: true }); show();
      } }
    // the shop overlay (made before the other overlay, so it comes first in the page)
    shopEl = document.createElement('div'); shopEl.id = 'wcShop'; shopEl.className = 'u-scrim u-ui'; shopEl.hidden = true; document.body.appendChild(shopEl);
    shopEl.addEventListener('click', shopClick);
    metaMenu();
    label(); menuStats();
    // the shared mute button shows emoji: draw our own speaker instead (it lives in Settings now)
    const mb = $id('bMute'); if (mb) { const fix = () => { if (mb.textContent) mb.innerHTML = IC(K.save && K.save.mute ? 'mute' : 'sound'); }; new MutationObserver(fix).observe(mb, { childList: true, characterData: true, subtree: true }); fix(); }
    addEventListener('keydown', e => { if (e.code !== 'Escape' && e.code !== 'KeyB') return; if (wheelEl && !wheelEl.hidden) { e.stopPropagation(); closeWheel(); return; } if (metaEl && !metaEl.hidden && e.code === 'Escape') { e.stopPropagation(); closeMeta(); return; } if (!shopEl.hidden) { e.stopPropagation(); closeShopUI(); } }, true);
  }
  // the home screen's live parts: profile bar, records on the mode cards, the district chip and the four buttons
  const H3TILE = { mis: 'h_mis', garage: 'h_gar', rewards: 'h_rew', shop: 'h_shop' };
  function menuStats() {
    if (!S || !$id('wcStats')) return;
    profBar();
    const hi = S.hi || {};
    $id('wcBestC').innerHTML = hi.city ? `${IC('crown')}Record <em>${full(hi.city)}</em>` : S.bk.city ? `${IC('crown')}Best <em>${fmt(S.bk.city)} kills</em>` : `${IC('star')}Set your first record`;
    $id('wcBestZ').innerHTML = S.zbest ? `${IC('crown')}Highest wave <em>${S.zbest}</em>` : `${IC('star')}Survive your first wave`;
    { const d = S.dh; $id('wcBestH').innerHTML = d && d.best ? `${IC('crown')}Level <em>${d.best}</em>` : `${IC('star')}Hit the road`; }
    try { dhCardArt(); } catch (e) {}
    const d = DBY[S.dist.cur] || DISTS[0], nd = DISTS.filter(q => q.lvl <= S.lvl && !S.dist.seen[q.id]).length;
    $id('wcDist').innerHTML = `${IC(d.ic)}<span>${esc(d.name)}</span><span class="dn">${IC('chevD')}</span>${nd ? `<span class="u-bd">${nd}</span>` : ''}`;
    const sn = storyNext(), cr = chReady() + (wheelReady() ? 1 : 0);
    const B4 = [['mis', 'target', 'MISSIONS', S.ch && S.ch.daily ? S.ch.daily.filter(q => !q.done).length || '' : ''], ['garage', 'car', 'GARAGE', ''], ['rewards', 'gift', 'REWARDS', cr || ''], ['shop', 'cart', 'SHOP', canShop() ? '!' : '']];
    $id('wcTiles').innerHTML = B4.map(([v, ic, lb, bd]) => `<button class="wh-b" data-v="${v}"><span class="ic">${h3Html('img', H3TILE[v], IC(ic), 'tile')}</span><span class="lb">${lb}</span>${bd ? `<span class="u-bd">${bd}</span>` : ''}</button>`).join('');
    typeof hqHomeBtn === 'function' && hqHomeBtn();   /* HQ */
    // the 3D coin in the cash pill and the 3D hideout (86d-home3d.js)
    const cs = $id('wpCash') && $id('wpCash').querySelector(':scope > svg'); if (cs) cs.outerHTML = h3Html('img', 'h_coin', cs.outerHTML, 'coin');
    home3d();
    homeFitSoon();
  }
  /* the whole start page fits on the screen, no scrolling: when it is taller than the screen, its parts are zoomed down
     together (the cards still fill the width); taller screens leave it at full size */
  let homeFitQ = 0, homeFitRO = null;
  function homeFit() {
    homeFitQ = 0; const t = $id('sTitle'), m = t && t.querySelector('.wc-menu'); if (!m || !m.clientHeight) return;
    if (!homeFitRO && typeof ResizeObserver === 'function') { homeFitRO = new ResizeObserver(homeFitSoon); homeFitRO.observe(m); for (const k of m.children) homeFitRO.observe(k); }
    const kids = [...m.children].filter(k => { const p = getComputedStyle(k).position; return p !== 'absolute' && p !== 'fixed'; });
    for (const k of kids) k.style.zoom = '';
    let z = 1; for (let i = 0; i < 6; i++) { const H = m.scrollHeight, C = m.clientHeight; if (H <= C + 1) break; z = Math.max(.55, z * C / H * (i > 2 ? .99 : 1)); for (const k of kids) k.style.zoom = z.toFixed(3); }
  }
  function homeFitSoon() { if (!homeFitQ) homeFitQ = requestAnimationFrame(homeFit); }
  addEventListener('resize', () => homeFitSoon());
  addEventListener('load', () => homeFitSoon());

  /* ---------- the shop: guns, upgrades and items (and the car dealer for the Garage) ---------- */
  function openShopUI(tab, from, quiet) {
    if (!shopEl || K.state === 'play') return;
    asMenu(() => questCheck());   // an old save that already meets a legendary gun's quest gets it now
    shopTab = tab || shopTab; shopFrom = from || (K.state === 'over' ? 'sOver' : 'sTitle'); shopMsg = '';
    const f = $id(shopFrom); if (f) f.hidden = true;
    shopEl.hidden = false; renderShop(); K.audio && K.audio();
    const body = shopEl.querySelector('.u-body'); if (body) body.scrollTop = 0;
    if (!quiet) { shopEl.classList.add('enter'); setTimeout(() => shopEl.classList.remove('enter'), 300); }
  }
  function closeShopUI() { if (!shopEl || shopEl.hidden) return; shopEl.hidden = true; const f = $id(shopFrom); if (f && (K.state === 'title' || K.state === 'over')) f.hidden = false; SFX('uiback'); menuStats(); }
  const gunDesc = wp => wp.desc ? wp.desc : wp.vortex ? 'Opens a black hole that eats crowds' : wp.id === 'nuke' ? 'Flattens a whole block' : wp.cluster ? 'Splits into a carpet of bombs' : wp.chain ? 'Lightning jumps zombie to zombie' : wp.xb ? 'Explosive rounds' : wp.burn ? 'Fire shells set zombies alight' : wp.id === 'crossbow' ? 'Silent bolts through 4 zombies' : wp.id === 'nailgun' ? 'Nails zombies to each other' : wp.id === 'dualpist' ? 'One in each hand' : wp.kind === 'throw' ? 'Throw and boom' : wp.kind === 'flame' ? 'Sets zombies alight' : wp.kind === 'rocket' ? (wp.shell ? 'Rapid explosive shells' : 'Blows up cars and hordes') : wp.gore === 'boom' ? 'Pops zombies like balloons' : wp.pierce > 2 ? 'Pierces ' + (wp.pierce > 9 ? 'everyone' : wp.pierce + ' zombies') : wp.head > .5 ? 'Headshot machine' : wp.pellets > 1 ? 'Huge knockback up close' : wp.spin ? 'Spins up, then shreds' : wp.id === 'pistol' ? 'Your trusty sidearm' : 'Fast and reliable';
  const sbar = (name, k) => `<div class="ws-bar"><span>${name}</span><i><u style="width:${Math.round(Math.max(.06, Math.min(1, k)) * 100)}%"></u></i></div>`;
  // the gem guns' button: a price in Red Gems (the headquarters' wallet, 92-hq-core.js)
  const gemsNow = () => { try { return hqGems() || 0; } catch (e) { return 0; } };
  const gemBtn = (n, a) => `<button class="u-btn ws-buy gem ${gemsNow() < n ? 'off' : 'pri'}" data-a="${a}">${IC('rgem')} ${n.toLocaleString('en-US')} GEMS</button>`;
  const buyBtn = (price, a, cls) => `<button class="u-btn ws-buy ${S.cash < price ? 'off' : 'pri'}${cls || ''}" data-a="${a}">${IC('coin')} ${money(price)}</button>`;
  // the upgrades' pictures (cartoon, outlined in the game's ink), so you can see what you are buying
  const UP_ART = (() => {
    const O = 'stroke="#14161c" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"';
    const A = {
      // a big red heart with a plus: more health
      hp: `<path d="M60 56 C38 42 30 32 30 23 a11 11 0 0 1 30 -6 a11 11 0 0 1 30 6 c0 9 -8 19 -30 33z" fill="#e8413a" ${O}/><path d="M42 20 q4 -6 10 -4" stroke="#ff9a90" stroke-width="3.4" fill="none" stroke-linecap="round"/><rect x="76" y="8" width="20" height="20" rx="5" fill="#7ad957" ${O}/><path d="M86 12v12M80 18h12" stroke="#14161c" stroke-width="3.4" stroke-linecap="round"/>`,
      // a bulletproof vest with a dented plate
      kev: `<path d="M38 10 l12 -2 l10 8 l10 -8 l12 2 l-2 46 h-40z" fill="#3d6fb8" ${O}/><path d="M50 8 l10 8 l10 -8" fill="none" ${O}/><rect x="47" y="24" width="26" height="22" rx="4" fill="#9aa8bc" ${O}/><path d="M47 34h26" stroke="#14161c" stroke-width="2"/><circle cx="66" cy="29" r="2.4" fill="#5b6575"/><circle cx="54" cy="40" r="2" fill="#5b6575"/><path d="M34 22h-8M33 30h-10M34 38h-8" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>`,
      // a running shoe with speed lines
      feet: `<path d="M18 22h12M12 32h16M18 42h10" stroke="#3a8bff" stroke-width="3.4" stroke-linecap="round"/><path d="M38 20 q8 -2 12 6 l12 6 q22 4 30 10 q4 4 0 10 h-56 q-4 0 -4 -6z" fill="#ff5a3a" ${O}/><path d="M34 46 h60" stroke="#14161c" stroke-width="3"/><path d="M34 46 v6 h56 q6 0 4 -6" fill="#f5f7fa" ${O}/><path d="M52 28 l6 -4 M58 31 l6 -4 M64 34 l6 -4" stroke="#f5f7fa" stroke-width="2.6" stroke-linecap="round"/>`,
      // a jeans pocket stuffed with cash, and a coin
      cash: `<rect x="44" y="6" width="34" height="22" rx="3" fill="#7ad957" ${O} transform="rotate(-12 61 17)"/><rect x="50" y="8" width="34" height="22" rx="3" fill="#8be86a" ${O} transform="rotate(8 67 19)"/><text x="67" y="25" text-anchor="middle" font-family="Lilita One,Arial Black,sans-serif" font-size="14" fill="#2f7a1e" transform="rotate(8 67 19)">$</text><path d="M36 22 h52 v20 q0 12 -26 16 q-26 -4 -26 -16z" fill="#3a6fc4" ${O}/><path d="M40 26 h44" stroke="#ffd23f" stroke-width="2" stroke-dasharray="4 3"/><circle cx="96" cy="44" r="10" fill="#ffd23f" ${O}/><text x="96" y="49" text-anchor="middle" font-family="Lilita One,Arial Black,sans-serif" font-size="13" fill="#9a6a10">$</text>`,
      // a police siren, switched off and struck through: fewer zombie cops
      heat: `<rect x="40" y="40" width="40" height="12" rx="3" fill="#3a3f4b" ${O}/><path d="M44 40 v-12 a16 16 0 0 1 32 0 v12z" fill="#e8413a" ${O}/><path d="M60 40 v-26" stroke="#14161c" stroke-width="2.4"/><path d="M50 26 q2 -6 6 -8" stroke="#ff9a90" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="60" cy="32" r="27" fill="none" stroke="#14161c" stroke-width="7"/><circle cx="60" cy="32" r="27" fill="none" stroke="#ffd23f" stroke-width="3.4"/><path d="M41 13 l38 38" stroke="#14161c" stroke-width="7" stroke-linecap="round"/><path d="M41 13 l38 38" stroke="#ffd23f" stroke-width="3.4" stroke-linecap="round"/>`,
      // a pistol with a lightning bolt: faster fire
      mags: `<path d="M28 18 h44 v12 h-30 l-4 22 h-12 l2 -22 h-0z" fill="#3a3f4c" ${O}/><path d="M72 21 h8 v6 h-8z" fill="#2a2d34" ${O}/><path d="M44 30 q2 8 8 8" fill="none" ${O}/><path d="M32 22 h36" stroke="#5a606c" stroke-width="2"/><path d="M90 8 l-12 22 h10 l-6 22 l18 -28 h-10 l6 -16z" fill="#ffd23f" ${O}/>`,
      // a tyre behind a shield: tougher cars
      wheels: `<circle cx="46" cy="33" r="22" fill="#2a2d34" ${O}/><circle cx="46" cy="33" r="10" fill="#aab2c0" ${O}/><path d="M46 13 v6 M46 47 v6 M26 33 h6 M60 33 h6 M32 19 l4 4 M56 43 l4 4 M32 47 l4 -4 M56 23 l4 -4" stroke="#4a4f5a" stroke-width="2.6"/><path d="M80 10 l16 6 v14 q0 16 -16 24 q-16 -8 -16 -24 v-14z" fill="#3d6fb8" ${O}/><path d="M73 30 l5 6 l10 -12" fill="none" stroke="#f5f7fa" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`,
      // the new ones (only seen while the 3D picture is on its way, or without 3D)
      regen: `<path d="M60 52 C42 40 36 32 36 25 a9 9 0 0 1 24 -5 a9 9 0 0 1 24 5 c0 7 -6 15 -24 27z" fill="#e8413a" ${O}/><path d="M86 14 a28 28 0 1 1 -8 -6" fill="none" stroke="#6fd14a" stroke-width="5" stroke-linecap="round"/>`,
      magnet: `<path d="M34 14 v20 a16 16 0 0 0 32 0 v-20 h-10 v20 a6 6 0 0 1 -12 0 v-20z" fill="#e8413a" ${O}/><path d="M34 14h10v8h-10zM56 14h10v8h-10z" fill="#a9b3c2" ${O}/><circle cx="88" cy="40" r="8" fill="#ffc531" ${O}/>`,
      skin: `<path d="M26 46 a34 30 0 0 1 68 0z" fill="#3f9a2c" ${O}/><path d="M46 30 l7 -6 h14 l7 6 l-7 7 h-14z" fill="#6fd14a" ${O}/><path d="M22 46h76" stroke="#e6c25a" stroke-width="6" stroke-linecap="round"/>`,
      medi: `<rect x="30" y="18" width="46" height="34" rx="6" fill="#f4f6f9" ${O}/><path d="M53 24v22M42 35h22" stroke="#e8413a" stroke-width="6"/><path d="M92 10 l10 12 h-6 v18 h-8 v-18 h-6z" fill="#6fd14a" ${O}/>`,
      engine: `<circle cx="60" cy="34" r="24" fill="#2b2f38" ${O}/><path d="M42 40 a19 19 0 0 1 36 -6" fill="none" stroke="#6fd14a" stroke-width="5"/><path d="M60 34 l14 -12" stroke="#e8413a" stroke-width="4" stroke-linecap="round"/>`,
      ram: `<path d="M36 54v-34q24 -10 48 0v34M36 32h48M36 46h48" fill="none" stroke="#14161c" stroke-width="8" stroke-linecap="round"/><path d="M36 54v-34q24 -10 48 0v34M36 32h48M36 46h48" fill="none" stroke="#a9b3c2" stroke-width="4" stroke-linecap="round"/><path d="M40 18 q-14 -2 -16 -14 M80 18 q14 -2 16 -14" stroke="#f3ead0" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      blast: `<circle cx="56" cy="38" r="18" fill="#2b2f38" ${O}/><path d="M66 22 q6 -10 14 -8" fill="none" stroke="#d8b07a" stroke-width="3"/><circle cx="82" cy="13" r="5" fill="#ffd23f"/>`,
      loot: `<path d="M32 30 h56 v26 h-56z" fill="#c8955a" ${O}/><rect x="40" y="16" width="18" height="16" rx="3" fill="#f4f6f9" ${O}/><circle cx="74" cy="24" r="8" fill="#ffc531" ${O}/>`,
      // a zombie's head in the crosshairs: more damage to the dead
      slayer: `<circle cx="60" cy="33" r="20" fill="#8fb36a" ${O}/><path d="M42 26 q8 -14 24 -12 q8 2 12 10" fill="#3a3a2a" ${O}/><circle cx="53" cy="33" r="4.4" fill="#ffe14a" stroke="#14161c" stroke-width="2.4"/><circle cx="68" cy="31" r="3.4" fill="#ffe14a" stroke="#14161c" stroke-width="2.4"/><path d="M52 44 h14 M55 42 v4 M60 42 v4 M64 42 v4" stroke="#14161c" stroke-width="2.2"/><circle cx="60" cy="33" r="26" fill="none" stroke="#e8413a" stroke-width="3.6"/><path d="M60 2 v14 M60 50 v14 M29 33 h14 M77 33 h14" stroke="#e8413a" stroke-width="3.6" stroke-linecap="round"/>`,
    };
    return id => A[id] ? `<svg class="up-art" viewBox="0 0 120 64" aria-hidden="true">${A[id]}</svg>` : '';
  })();
  function renderShop() {
    const cards = [];
    // the cash guns in their order, then the mythic gem guns, cheapest first
    // (and last, the Death Wheel's prize: never for sale, shown locked until the wheel gives it)
    // (then the legendary quest guns: a black silhouette, the quest and how far along it you are, until the quest gives it)
    if (shopTab === 'guns') for (const wp of WEAPONS.filter(w => !w.gems && !w.wheel && !w.quest).concat(WEAPONS.filter(w => w.gems).sort((a, b) => a.gems - b.gems), WEAPONS.filter(w => w.wheel), WEAPONS.filter(w => w.quest))) {
      const own = S.owned.includes(wp.id), main = S.main === wp.id, shot = (wp.dmg || 0) * (wp.pellets || 1), myth = !!wp.gems, wg = !!wp.wheel, qg = !!wp.quest;
      if (qg && !own) {
        if (shopOwn) continue;
        const n = wp.quest.n, v = Math.min(n, Math.floor(questV(wp)));
        cards.push(`<div class="ws-card relic lock" data-k="gun:${wp.id}"><span class="ws-tag r">LEGENDARY QUEST</span><div class="ws-pic g3"><canvas data-gun="${wp.id}" data-sil="1" width="424" height="160"></canvas></div><div class="ws-name">${esc(wp.name.toUpperCase())}</div><div class="ws-txt q">${IC('lock')}<span>${esc(wp.quest.t)}</span></div><div class="ws-prog"><i><u style="width:${(v / n * 100).toFixed(1)}%"></u></i><b>${fmt(v)} / ${fmt(n)}</b></div><button class="u-btn ws-buy off" disabled>${IC('lock')} QUEST</button></div>`);
        continue;
      }
      const btnH = !own ? (wg ? `<button class="u-btn ws-buy off">${IC('lock')} WHEEL ONLY</button>` : myth ? gemBtn(wp.gems, 'gun:' + wp.id) : buyBtn(wp.price, 'gun:' + wp.id)) : main ? `<button class="u-btn ws-buy done">${IC('tick')} EQUIPPED</button>` : `<button class="u-btn ws-buy" data-a="main:${wp.id}">EQUIP</button>`;
      if (shopOwn && !own) continue;
      cards.push(`<div class="ws-card${own ? ' own' : ''}${qg ? ' relic' : wg ? ' wheelg' : myth ? ' mythic' : wp.price >= 15000 ? ' gold' : ''}" data-k="gun:${wp.id}">${qg ? '<span class="ws-tag r">LEGENDARY</span>' : own ? '<span class="ws-tag">UNLIMITED AMMO</span>' : wg ? '<span class="ws-tag w">DEATH WHEEL</span>' : myth ? '<span class="ws-tag p">MYTHIC</span>' : ''}<div class="ws-pic g3"><canvas data-gun="${wp.id}" width="424" height="160"></canvas></div><div class="ws-name">${wp.name.toUpperCase()}</div><div class="ws-txt">${gunDesc(wp)}</div>${sbar('POWER', Math.sqrt(shot / 420))}${sbar('RATE', Math.sqrt(1 / wp.rate / 30))}${sbar('RANGE', wp.range / 1500)}${btnH}</div>`);
    }
    else if (shopTab === 'up') for (const u of UPGRADES) {
      const lv = S.up[u.id] || 0; if (shopOwn && !lv) continue; const max = lv >= u.prices.length, pips = u.prices.map((_, k) => `<i class="${k < lv ? 'f' : ''}"></i>`).join('');
      cards.push(`<div class="ws-card${max ? ' own' : ''}" data-k="up:${u.id}"><div class="ws-pic up o3">${g3Ok() ? `<canvas data-o3="${u.id}" width="${O3W}" height="${O3H}"></canvas>` : ''}${UP_ART(u.id)}<span class="pips">${pips}</span></div><div class="ws-name">${u.name.toUpperCase()}</div><div class="ws-txt">${u.text}</div><div class="ws-txt g">Level ${lv} / ${u.prices.length}</div>${max ? `<button class="u-btn ws-buy done">${IC('tick')} MAXED</button>` : buyBtn(u.prices[lv], 'up:' + u.id)}</div>`);
    }
    else if (shopTab === 'garage') {
      for (const g of VEHX.filter(v => !v.rare || S.cars.includes(v.id)).sort((a, b) => (a.rare ? 2e9 : a.gems ? 1e9 + a.gems : a.price) - (b.rare ? 2e9 : b.gems ? 1e9 + b.gems : b.price))) {   // cheapest first, then the gem cars
        const d = CARS[g.id], own = S.cars.includes(g.id), ride = S.ride === g.id, lk = !own && g.lvl && S.lvl < g.lvl; if (shopOwn && !own) continue;
        const btnH = lk ? `<button class="u-btn ws-buy off">${IC('lock')} LEVEL ${g.lvl}</button>` : !own ? (g.gems ? gemBtn(g.gems, 'car:' + g.id) : buyBtn(g.price, 'car:' + g.id)) : ride ? `<button class="u-btn ws-buy done">${IC('tick')} YOUR RIDE</button>` : `<button class="u-btn ws-buy" data-a="ride:${g.id}">MAKE IT YOUR RIDE</button>`;
        cards.push(`<div class="ws-card${own ? ' own' : ''}${g.rare || g.gems ? ' mythic' : ''}" data-k="car:${g.id}">${g.gems && !own ? '<span class="ws-tag p">MYTHIC</span>' : ''}<div class="ws-pic"><canvas data-car="${g.id}" width="340" height="128"></canvas></div><div class="ws-name">${d.name.toUpperCase()}</div>${sbar('SPEED', d.maxV / 650)}${sbar('ARMOR', d.hp / 760)}${sbar('GRIP', d.turn / 3.1)}${btnH}</div>`);
      }
      // rare cars are never for sale: say where to look
      if (!shopOwn) for (const v of VEHX.filter(q => q.rare && !S.cars.includes(q.id))) cards.push(`<div class="ws-card mythic"><span class="ws-tag p">RARE</span><div class="ws-pic" style="font-size:36px">${IC('unknown')}</div><div class="ws-name">???</div><div class="ws-txt">${esc(v.rare)}</div><button class="u-btn ws-buy off">${IC('lock')} FIND IT</button></div>`);
    }
    else for (const it of ITEMS.concat(KIT).filter(q => q.id !== 'bribe')) {
      const n = S.items[it.id] || 0, fl = n >= ITEM_MAX, kit = !it.key; if (shopOwn && !n) continue;
      cards.push(`<div class="ws-card" data-k="item:${it.id}"><span class="ws-tag">${kit ? (it.start ? 'NEXT RUN' : 'AUTO') : 'BUTTON'}</span><div class="ws-pic o3"><canvas data-o3="${it.id}" data-ic="${it.ic}" width="${O3W}" height="${O3H}"></canvas></div><div class="ws-name">${it.name.toUpperCase()}</div><div class="ws-txt">${it.text}</div><div class="ws-txt g">You have ${n} / ${ITEM_MAX}</div>${fl ? `<button class="u-btn ws-buy done">FULL</button>` : buyBtn(it.price, 'item:' + it.id)}</div>`);
    }
    const note = { guns: 'Guns are yours forever, with unlimited ammo. EQUIP picks the gun you start each run holding. The purple mythic guns cost Red Gems: you have ' + gemsNow().toLocaleString('en-US') + '. The golden one is only ever won on the Death Wheel. The five legendary guns are never for sale: finish their super-hard quests to earn them.', up: 'Upgrades last forever, in both modes.', garage: 'Your ride is parked next to you when a run starts. Paint and mod it in My Cars. Rare cars are hidden in the districts. The purple mythic cars cost Red Gems: you have ' + gemsNow().toLocaleString('en-US') + '.', items: 'Items carry into your runs. Decoys go off with their key (or the button on touch); the rest of the kit works by itself.' }[shopTab];
    const cat = shopTab === 'garage' ? 'garage' : 'shop', hot = shopMsg && performance.now() - shopMsgT < 2500;
    // ALL / OWNED: OWNED lists only what you have (guns and cars owned, upgrades bought, items in your bag)
    const ownN = shopTab === 'guns' ? WEAPONS.filter(w => S.owned.includes(w.id)).length : shopTab === 'up' ? UPGRADES.filter(u => S.up[u.id]).length : shopTab === 'garage' ? VEHX.filter(v => S.cars.includes(v.id)).length : ITEMS.concat(KIT).filter(i => S.items[i.id]).length;
    const filt = `<div class="ws-filt"><button class="ws-chip${shopOwn ? '' : ' on'}" data-a="own:0" aria-pressed="${!shopOwn}">ALL</button><button class="ws-chip${shopOwn ? ' on' : ''}" data-a="own:1" aria-pressed="${shopOwn}">${IC('tick')} OWNED <b>${ownN}</b></button></div>`;
    if (shopOwn && !cards.length) cards.push(`<div class="ws-empty">You don't own any ${{ guns: 'guns', up: 'upgrades', garage: 'cars', items: 'items' }[shopTab]} here yet. Tap ALL to see what you can get.</div>`);
    shopEl.innerHTML = `<div class="u-in">${uiHead(cat, 'wsCash')}${uiTabs(cat, 's', shopTab)}
      <div class="u-msg${hot ? ' hot' : ''}">${esc(hot ? shopMsg : note)}</div>
      <div class="u-body">${filt}<div class="ws-grid">${cards.join('')}</div></div></div>`;
    for (const c of shopEl.querySelectorAll('canvas')) {
      const g = c.getContext('2d');
      // an upgrade's or an item's 3D picture (until it is ready: the item's flat icon, or the upgrade's drawing under it)
      if (c.dataset.o3) { if (!obj3dDraw(c, c.dataset.o3) && c.dataset.ic) { g.scale(c.width / 160, c.height / 70); kitIcon(g, c.dataset.ic, 80, 35, 1.45); } continue; }
      g.scale(c.width / 170, c.height / 64);
      if (c.dataset.gun) { if (!gun3dDraw(c, c.dataset.gun)) { gunIcon(g, c.dataset.gun, 85, 32, c.dataset.gun === 'sniper' || c.dataset.gun === 'rocket' ? 1.75 : 2); if (c.dataset.sil) gunSil(c); } }
      else if (c.dataset.car) { if (!car3dDraw(c, c.dataset.car)) { g.translate(85, 32); g.rotate(-.12); const d = CARS[c.dataset.car]; carIcon(g, c.dataset.car, 0, 0, Math.min(1.45, 140 / (d.len || 60))); } }
      else if (c.dataset.ic) kitIcon(g, c.dataset.ic, 85, 32, 1.4);
    }
    rollCash($id('wsCash'));
    if (shopReveal) { const el = shopEl.querySelector(`[data-k="${shopReveal}"]`); if (el) el.classList.add('u-reveal'); shopReveal = ''; }
  }
  function say(s) { shopMsg = s; shopMsgT = performance.now(); }
  function spendGems(n, id) {
    const have = gemsNow(); let ok = false;
    if (have >= n) try { ok = hqGemSpend(n, String(id).includes(':') ? id : 'gun:' + id); } catch (e) { ok = false; }
    if (!ok) { say('Not enough Red Gems: ' + (n - have).toLocaleString('en-US') + ' more needed. Earn them from missions, challenges, level-ups, achievements, new districts and the red gem caches in your runs.'); K.sfx(160, .12, 'square', .04); }
    return ok;
  }
  function spend(n) { if (S.cash < n) { say('Not enough cash yet: play a run to earn more!'); K.sfx(160, .12, 'square', .04); return false; } S.cash -= n; S.st.spent += n; return true; }
  function shopClick(e) {
    const b = e.target.closest('[data-a]'); if (!b) return; K.audio && K.audio();
    const [a, id] = b.dataset.a.split(':');
    if (a === 'close') { closeShopUI(); return; }
    // a tab that belongs to the other overlay (Style, My Cars): swap over without leaving the shop feel
    if (a === 'view') { const f = shopFrom; shopEl.hidden = true; SFX('ui'); openMeta(id, f, true); return; }
    if (a === 'own') { shopOwn = id === '1'; SFX('ui'); renderShop(); shopEl.querySelector('.u-body').scrollTop = 0; return; }
    if (a === 'tab') { shopTab = id; shopMsg = ''; SFX('ui'); renderShop(); shopEl.querySelector('.u-body').scrollTop = 0; return; }
    const body = shopEl.querySelector('.u-body'), top = body ? body.scrollTop : 0;
    if (a === 'gun') { const w = WBY[id]; if (w && !w.wheel && !w.quest && !S.owned.includes(id) && (w.gems ? spendGems(w.gems, id) : spend(w.price))) { S.owned.push(id); S.main = id; asMenu(() => track('buygun')); say(w.name + ' is yours forever, and equipped!'); shopReveal = 'gun:' + id; SFX('unlock'); K.chime(659, [0, 4, 7, 12]); } }
    else if (a === 'main') { S.main = id; say(WBY[id].name + ' equipped'); K.sfx(900, .05, 'square', .04); }
    else if (a === 'up') { const u = UBY[id], lv = S.up[id] || 0; if (lv < u.prices.length && spend(u.prices[lv])) { S.up[id] = lv + 1; asMenu(() => track('buyup')); say(u.name + ' level ' + (lv + 1) + '!'); shopReveal = 'up:' + id; K.chime(659, [0, 4, 7, 12]); } }
    else if (a === 'car') { const g = VBY[id]; if (g && !g.rare && !(g.lvl && S.lvl < g.lvl) && !S.cars.includes(id) && (g.gems ? spendGems(g.gems, 'car:' + id) : spend(g.price))) { S.cars.push(id); S.ride = id; say('The ' + CARS[id].name + ' is in your garage'); shopReveal = 'car:' + id; SFX('unlock'); K.chime(659, [0, 4, 7, 12]); asMenu(() => achCheck()); } }
    else if (a === 'ride') { S.ride = id; say('The ' + CARS[id].name + ' is your ride'); K.sfx(900, .05, 'square', .04); }
    else if (a === 'item') { const it = ITEMS.concat(KIT).find(q => q.id === id); if ((S.items[id] || 0) < ITEM_MAX && spend(it.price)) { S.items[id] = (S.items[id] || 0) + 1; say('+1 ' + it.name); shopReveal = 'item:' + id; K.chime(784, [0, 4, 7]); } }
    persist(); renderShop(); const nb = shopEl.querySelector('.u-body'); if (nb) nb.scrollTop = top;
  }

  /* ---------- the Death Wheel: one free spin a day ---------- */
  // slices clockwise from the top; w = how likely it is. A prize is saved the moment you spin, so closing the
  // page mid-spin never loses it.
  const WHEEL = [
    { k: 'cash', v: 250, w: 22, t: '$250', c: '#8a4318' },
    { k: 'death', w: 18, t: 'DEATH', c: '#0b0b0e' },
    { k: 'cash', v: 750, w: 16, t: '$750', c: '#8a4318' },
    { k: 'cash', v: 500, w: 14, t: '$500', c: '#3f4a22' },
    { k: 'cash', v: 2500, w: 8, t: '$2,500', c: '#8a4318' },
    { k: 'cash', v: 1000, w: 10, t: '$1,000', c: '#3f4a22' },
    { k: 'gun', w: 4, t: 'FREE GUN', c: '#24606a' },
    { k: 'cash', v: 10000, w: 3, t: 'JACKPOT', c: '#c9a227' },
    // the super-rare slot: a thin golden sliver worth the Grim Fortune (10-data.js, wheel: true); w 1 of 96, so about
    // 1 spin in 96. Already own it: the slot pays WHEEL_GUN_CASH instead
    { k: 'wgun', id: 'fortune', w: 1, t: '', c: '#ffd23f', span: 13 },
  ];
  const WHEEL_GUN_CASH = 25000;
  // each slice's [centre, half width] in degrees clockwise from the top: the thin slots keep their span, the rest share
  // what is left. The pin always stops inside the slice that was picked (spinWheel), so what you see is what you get
  const WSPAN = (() => { const fix = WHEEL.reduce((n, q) => n + (q.span || 0), 0), rest = (360 - fix) / WHEEL.filter(q => !q.span).length; let a = -rest / 2; return WHEEL.map(q => { const w = q.span || rest, c = a + w / 2; a += w; return [c, w / 2]; }); })();
  const SKULL = `<svg viewBox="0 0 40 40"><path d="M20 3C10 3 4 10 4 18c0 5 3 9 6 10v6h20v-6c3-1 6-5 6-10 0-8-6-15-16-15z" fill="#efe6cc" stroke="#14161c" stroke-width="3"/><circle cx="13.5" cy="18" r="5" fill="#14161c"/><circle cx="26.5" cy="18" r="5" fill="#14161c"/><path d="M20 22l-3 5h6z" fill="#14161c"/><path d="M14 34v-4M18 34v-4M22 34v-4M26 34v-4" stroke="#14161c" stroke-width="2"/></svg>`;
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const wheelReady = () => !!S && S.wheel !== today();
  const wheelLeft = () => { const m = new Date(); m.setHours(24, 0, 0, 0); const left = Math.max(0, m - new Date()); return Math.floor(left / 36e5) + 'h ' + Math.floor(left % 36e5 / 6e4) + 'm'; };
  let wheelEl = null, wheelRot = 0, spinning = false, wheelMeta = false;
  function wheelBadge() { if (S && $id('wcTiles') && $id('sTitle') && !$id('sTitle').hidden) menuStats(); }
  setInterval(wheelBadge, 30000);
  // the wheel face (it turns): shaded slices, an icon and a label per slice, gold dividers with rivets, the golden sliver
  const wwMix = (a, b, k) => { const p = h => [1, 3, 5].map(o => parseInt(h.slice(o, o + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, n) => Math.round(v + (y[n] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const WWIC = {   // slice icons, drawn around (0,0), pointing out from the hub
    cash: `<g stroke="#14161c" stroke-width="1.6"><rect x="-9" y="-5" width="18" height="10" rx="1.5" fill="#5fbf4a"/><circle r="2.8" fill="#2f7a2a"/><ellipse cx="6" cy="6" rx="6" ry="2.4" fill="#ffd23f"/><ellipse cx="6" cy="3.6" rx="6" ry="2.4" fill="#ffe58a"/></g>`,
    jack: `<g stroke="#14161c" stroke-width="1.6" stroke-linejoin="round"><path d="M-10 5 L-11 -6 L-5 -1 L0 -9 L5 -1 L11 -6 L10 5Z" fill="#fff3a6"/><rect x="-10" y="5" width="20" height="4" rx="1" fill="#ff9a2a"/><circle cx="0" cy="-1" r="1.8" fill="#d8402e"/></g>`,
    item: `<g stroke="#14161c" stroke-width="1.6"><circle r="9" fill="#efe6cc"/><circle r="6" fill="#d8402e"/><circle r="3" fill="#efe6cc"/><circle r="1.2" fill="#14161c" stroke="none"/></g>`,
    gun: `<g stroke="#14161c" stroke-width="1.5" stroke-linejoin="round"><path d="M-12 -4 H9 V-1 H12 V2 H-3 L-5 8 H-10 L-8 2 H-12Z" fill="#c9b8ff"/><rect x="-7" y="-6.5" width="9" height="2.5" fill="#8a5cd1"/></g>`,
  };
  // the slice pictures as lit 3-D models (97c), or the flat drawings where 3-D pictures can't be made
  const wwIco3 = k => { const n = { cash: 'wcash', jack: 'wjack', item: 'witem', gun: 'wgun', death: 'wzom' }[k]; try { return n && typeof dhIco3 === 'function' ? dhIco3(n) : null; } catch (e) { return null; } };
  function wheelSVG() {
    const R0 = 100, defs = [`<filter id="wwGl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><radialGradient id="wwSt" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".35" stop-color="#a9b0ba"/><stop offset=".8" stop-color="#4a4f58"/><stop offset="1" stop-color="#1e2026"/></radialGradient><linearGradient id="wwTw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f1f1f4"/><stop offset="1" stop-color="#b9bcc6"/></linearGradient><linearGradient id="wwTg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffe27a"/><stop offset="1" stop-color="#e0a020"/></linearGradient><linearGradient id="wwRm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a6"/><stop offset=".5" stop-color="#c9a227"/><stop offset="1" stop-color="#6a4a08"/></linearGradient><linearGradient id="wwRb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a6"/><stop offset=".35" stop-color="#ffd23f"/><stop offset=".7" stop-color="#ff9a2a"/><stop offset="1" stop-color="#b06bff"/></linearGradient>`], out = [], top = [], lines = [];
    WHEEL.forEach((q, i) => {
      const [cd, hw] = WSPAN[i], a0 = (cd - hw - 90) * Math.PI / 180, a1 = (cd + hw - 90) * Math.PI / 180, x0 = 100 + Math.cos(a0) * R0, y0 = 100 + Math.sin(a0) * R0, x1 = 100 + Math.cos(a1) * R0, y1 = 100 + Math.sin(a1) * R0;
      const d = `M100 100 L${x0.toFixed(2)} ${y0.toFixed(2)} A${R0} ${R0} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z`;
      const lx = (100 + Math.cos(a0) * 97).toFixed(2), ly = (100 + Math.sin(a0) * 97).toFixed(2), l0x = (100 + Math.cos(a0) * 36).toFixed(2), l0y = (100 + Math.sin(a0) * 36).toFixed(2);   // a raised gold bar between slices, with a stud on it
      lines.push(`<line x1="${l0x}" y1="${l0y}" x2="${lx}" y2="${ly}" stroke="#14161c" stroke-width="4.4"/><line x1="${l0x}" y1="${l0y}" x2="${lx}" y2="${ly}" stroke="#5d636c" stroke-width="2.6"/><line x1="${l0x}" y1="${l0y}" x2="${lx}" y2="${ly}" stroke="#c9ced6" stroke-width=".8"/><circle cx="${(100 + Math.cos(a0) * 86).toFixed(2)}" cy="${(100 + Math.sin(a0) * 86).toFixed(2)}" r="3" fill="url(#wwSt)" stroke="#14161c" stroke-width="1"/>`);
      if (q.k === 'wgun') {   // the golden sliver: drawn last so its glow sits over its neighbours, with a star at the rim
        top.push(`<path d="${d}" fill="url(#wwRb)" stroke="#14161c" stroke-width="1.6" filter="url(#wwGl)"/><g transform="translate(100 100) rotate(${cd.toFixed(2)})"><path d="M0 -89 L2.6 -83.6 L8.4 -83 L4 -79 L5.2 -73.2 L0 -76.2 L-5.2 -73.2 L-4 -79 L-8.4 -83 L-2.6 -83.6Z" fill="#fff" stroke="#14161c" stroke-width="1.4"/><circle cx="0" cy="-60" r="2.2" fill="#14161c"/><circle cx="0" cy="-48" r="1.6" fill="#14161c"/></g>`);
        return;
      }
      const c = q.c, hi = q.k === 'death' ? '#2a2a33' : wwMix(c, '#ffffff', .28), lo = wwMix(c, '#000000', .55);
      defs.push(`<radialGradient id="wwS${i}" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="100"><stop offset=".18" stop-color="${lo}"/><stop offset=".72" stop-color="${c}"/><stop offset=".93" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></radialGradient>`);
      out.push(`<path d="${d}" fill="url(#wwS${i})"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.2" transform="translate(100 100) scale(.965) translate(-100 -100)"/>`);
      const big = q.k === 'cash' && q.v >= 10000, ic = q.k === 'death' ? '' : WWIC[big ? 'jack' : q.k] || '';
      const im3 = q.k === 'death' ? null : wwIco3(big ? 'jack' : q.k), zom3 = q.k === 'death' ? wwIco3('death') : null;
      const label = q.k === 'death'
        ? (zom3 ? `<image href="${zom3}" x="-16" y="-92" width="32" height="32"/>` : `<g transform="translate(-11 -86) scale(.55)">${WWZOM}</g>`) + `<text x="0" y="-50" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="11" fill="#9cff5a" stroke="#14161c" stroke-width="2.6" paint-order="stroke" filter="url(#wwGl)">DEATH</text>`
        : `<text x="0" y="-70" text-anchor="middle" font-family="Lilita One,Arial Black,sans-serif" font-size="${q.t.length > 7 ? 10.5 : 13}" fill="#14161c" stroke="#14161c" stroke-width="3" paint-order="stroke" transform="translate(0 1.8)">${q.t}</text><text x="0" y="-70" text-anchor="middle" font-family="Lilita One,Arial Black,sans-serif" font-size="${q.t.length > 7 ? 10.5 : 13}" fill="${big ? '#5e3a04' : '#3a3d48'}" transform="translate(0 .9)">${q.t}</text><text x="0" y="-70" text-anchor="middle" font-family="Lilita One,Arial Black,sans-serif" font-size="${q.t.length > 7 ? 10.5 : 13}" fill="${big ? 'url(#wwTg)' : 'url(#wwTw)'}" stroke="#14161c" stroke-width="2.4" paint-order="stroke">${q.t}</text>${im3 ? (big ? `<image href="${im3}" x="-20" y="-69" width="40" height="40"/>` : `<image href="${im3}" x="-17" y="-66" width="34" height="34"/>`) : `<g transform="translate(0 -50)">${ic}</g>`}`;
      out.push(`<g transform="translate(100 100) rotate(${cd.toFixed(2)})">${label}</g>`);
    });
    out.push(...lines, ...top);
    out.push(`<circle cx="100" cy="100" r="98.5" fill="none" stroke="#14161c" stroke-width="3"/><circle cx="100" cy="100" r="96.2" fill="none" stroke="#7a7f88" stroke-width="1.6"/><circle cx="100" cy="100" r="95.2" fill="none" stroke="#d8dce2" stroke-opacity=".4" stroke-width=".5"/><circle cx="100" cy="100" r="37" fill="none" stroke="#14161c" stroke-width="6"/><circle cx="100" cy="100" r="37" fill="none" stroke="#f2c21b" stroke-width="4"/><circle cx="100" cy="100" r="37" fill="none" stroke="#14161c" stroke-width="4" stroke-dasharray="4.2 4.2"/><circle cx="100" cy="100" r="32" fill="none" stroke="#6a6f78" stroke-width="1.2" stroke-dasharray="2 3"/>`);
    return `<svg viewBox="0 0 200 200"><defs>${defs.join('')}</defs>${out.join('')}</svg>`;
  }
  // the frame that stays still: an iron ring with chasing bulbs, spikes and bolts
  function wheelFrame() {
    const o = [`<defs><filter id="wwFG" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><linearGradient id="wwIr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6a42"/><stop offset=".45" stop-color="#5e3a20"/><stop offset="1" stop-color="#2a180c"/></linearGradient><pattern id="wwRu" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="5" cy="6" r="2.6" fill="#b8642a" opacity=".55"/><circle cx="15" cy="14" r="1.8" fill="#3a2010" opacity=".6"/><circle cx="17" cy="4" r="1.2" fill="#d07a3a" opacity=".5"/><circle cx="7" cy="17" r="1.4" fill="#8a4a20" opacity=".6"/></pattern><linearGradient id="wwGd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe58a"/><stop offset=".5" stop-color="#c9a227"/><stop offset="1" stop-color="#7a5a10"/></linearGradient><linearGradient id="wwSd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0c0806"/><stop offset=".3" stop-color="#3a2414"/><stop offset=".5" stop-color="#5e3a20"/><stop offset=".7" stop-color="#3a2414"/><stop offset="1" stop-color="#0c0806"/></linearGradient><linearGradient id="wwBv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient><radialGradient id="wwBl" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>`];
    // the rim's thickness: the same ring stacked downward, a gold band along its edge
    for (let k = 18; k >= 2; k -= 2) o.push(`<circle cx="120" cy="${120 + k}" r="110" fill="url(#wwSd)"${k === 18 ? ' stroke="#14161c" stroke-width="4"' : ''}/>`);
    o.push(`<circle cx="120" cy="129" r="110" fill="none" stroke="#8a5a34" stroke-width="1.6" stroke-opacity=".8"/>`);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 360 + 15; o.push(`<g transform="rotate(${a} 120 120)"><path d="M113 10 L120 -5 L127 10Z" fill="#14161c" stroke="#14161c" stroke-width="3.4" stroke-linejoin="round"/><path d="M113 10 L120 -5 L120 10Z" fill="#a89a8a"/><path d="M120 -5 L127 10 L120 10Z" fill="#4a3a2c"/><path d="M117.5 4 L119 1" stroke="#8a4a20" stroke-width="1.4"/><path d="M119.4 -1 L116 8" stroke="#fff" stroke-width=".8" opacity=".8"/></g>`); }
    o.push(`<circle cx="120" cy="120" r="110" fill="url(#wwIr)" stroke="#14161c" stroke-width="4"/><circle cx="120" cy="120" r="110" fill="url(#wwRu)"/><circle cx="120" cy="120" r="108" fill="none" stroke="url(#wwBv)" stroke-width="2"/><circle cx="120" cy="120" r="102" fill="none" stroke="#14161c" stroke-width="7"/><circle cx="120" cy="120" r="102" fill="none" stroke="#f2c21b" stroke-width="5"/><circle cx="120" cy="120" r="102" fill="none" stroke="#14161c" stroke-width="5" stroke-dasharray="6 6" transform="rotate(8 120 120)"/><circle cx="120" cy="120" r="102.6" fill="none" stroke="url(#wwBv)" stroke-width="1.6"/><circle cx="120" cy="120" r="99" fill="#14161c"/>`);
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU - Math.PI / 2, x = 120 + Math.cos(a) * 106, y = 120 + Math.sin(a) * 106; o.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#4a4f58" stroke="#14161c" stroke-width="1.2"/><circle class="b${i % 2 ? ' o' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5"/><circle cx="${(x - .8).toFixed(1)}" cy="${(y - .9).toFixed(1)}" r="1.1" fill="url(#wwBl)" opacity=".9"/>`); }
    return `<svg viewBox="0 0 240 240" overflow="visible">${o.join('')}</svg>`;
  }
  // the winning-slice glow at the pin (static: the picked slice always stops at the top)
  const WWHIT = `<svg viewBox="0 0 200 200"><defs><radialGradient id="wwHg" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="100"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff6c8" stop-opacity=".75"/></radialGradient></defs><path d="M100 100 L${(100 + Math.sin(-.3) * 100).toFixed(1)} ${(100 - Math.cos(.3) * 100).toFixed(1)} A100 100 0 0 1 ${(100 + Math.sin(.3) * 100).toFixed(1)} ${(100 - Math.cos(.3) * 100).toFixed(1)}Z" fill="url(#wwHg)"/></svg>`;
  const HUBSKULL = `<svg viewBox="0 0 40 40"><defs><filter id="wwHG" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g fill="none" stroke-linecap="round">${[0, 120, 240].map(a => `<g transform="rotate(${a} 20 20)"><circle cx="20" cy="12.2" r="7.4" stroke="#14161c" stroke-width="5.2"/><circle cx="20" cy="12.2" r="7.4" stroke="#8dff4a" stroke-width="2.8"/></g>`).join('')}<circle cx="20" cy="20" r="11" stroke="#14161c" stroke-width="4.4" stroke-dasharray="7 4.5"/><circle cx="20" cy="20" r="11" stroke="#8dff4a" stroke-width="2" stroke-dasharray="7 4.5"/></g><circle cx="20" cy="20" r="4" fill="#14161c"/><circle class="eye" cx="20" cy="20" r="2.4"/></svg>`;
  const PIN = `<svg viewBox="0 0 44 66"><defs><linearGradient id="wwPn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f96a3"/><stop offset=".45" stop-color="#f1f4f8"/><stop offset="1" stop-color="#5d6470"/></linearGradient><linearGradient id="wwGd2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a6"/><stop offset=".5" stop-color="#d9a92a"/><stop offset="1" stop-color="#6a4a08"/></linearGradient><radialGradient id="wwPg" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#fff2c8"/><stop offset=".3" stop-color="#ffa020"/><stop offset=".8" stop-color="#8a4a04"/><stop offset="1" stop-color="#3a1e02"/></radialGradient></defs><path d="M22 64 L9 22 L35 22Z" fill="#14161c" stroke="#14161c" stroke-width="3.5" stroke-linejoin="round"/><path d="M22 63 L10 23 L22 23Z" fill="#eef2f7"/><path d="M22 63 L34 23 L22 23Z" fill="#69707c"/><path d="M22 61 L22 25" stroke="#4a4f58" stroke-width="1.2"/><path d="M13 25 L20 50" stroke="#fff" stroke-width="1" opacity=".7"/><circle cx="22" cy="15" r="13" fill="#5e3a20" stroke="#14161c" stroke-width="3.5"/><circle cx="22" cy="15" r="10.6" fill="none" stroke="url(#wwPn)" stroke-width="1.4"/><circle cx="22" cy="15" r="8" fill="#4a4f58" stroke="#14161c" stroke-width="2.5"/><circle cx="22" cy="15" r="4.6" fill="url(#wwPg)" stroke="#14161c" stroke-width="1"/><circle cx="20.6" cy="13.4" r="1.3" fill="#fff" opacity=".85"/></svg>`;
  // the rune halo turning behind the wheel: two gold rings of marks
  // a coil of barbed wire turning slowly behind the wheel
  const WWHALO = (() => {
    const o = [`<svg viewBox="0 0 300 300"><g fill="none" stroke-linecap="round"><circle cx="150" cy="150" r="142" stroke="#14161c" stroke-width="3.4" opacity=".7"/><circle cx="150" cy="150" r="142" stroke="#8a8e94" stroke-width="1.6"/><circle cx="150" cy="150" r="140.6" stroke="#5a5e64" stroke-width="1" stroke-dasharray="7 5"/>`];
    for (let i = 0; i < 36; i++) o.push(`<g transform="rotate(${i * 10} 150 150)"><path d="M145 3.5 L155 12.5 M155 3.5 L145 12.5" stroke="#14161c" stroke-width="3"/><path d="M145 3.5 L155 12.5 M155 3.5 L145 12.5" stroke="#a9adb3" stroke-width="1.3"/><circle cx="150" cy="8" r="1.6" fill="#6a4a30" stroke="none"/></g>`);
    o.push(`<g class="in"><circle cx="150" cy="150" r="128" stroke="#3a3d22" stroke-width="1" stroke-dasharray="3 8" opacity=".8"/></g></g></svg>`); return o.join('');
  })();
  // the iron stand the wheel is mounted on: two braced legs on a stone-and-gold plinth
  const WWSTAND = `<svg viewBox="0 0 200 84" preserveAspectRatio="none"><defs><linearGradient id="wwLg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a180c"/><stop offset=".45" stop-color="#8a5a34"/><stop offset="1" stop-color="#2e1c0e"/></linearGradient><linearGradient id="wwWd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8865a"/><stop offset="1" stop-color="#5e4428"/></linearGradient></defs>
    <path d="M78 0 L44 62 h12 L86 0z" fill="url(#wwLg)" stroke="#14161c" stroke-width="2.4" stroke-linejoin="round"/><path d="M122 0 L156 62 h-12 L114 0z" fill="url(#wwLg)" stroke="#14161c" stroke-width="2.4" stroke-linejoin="round"/><path d="M60 40 h80" stroke="#14161c" stroke-width="7"/><path d="M60 40 h80" stroke="#f2c21b" stroke-width="4.4"/><path d="M60 40 h80" stroke="#14161c" stroke-width="4.4" stroke-dasharray="5 5"/>
    <path d="M14 62 h172 v7 H14z M14 76 h172 v7 H14z" fill="url(#wwWd)" stroke="#14161c" stroke-width="2"/><path d="M22 69 h14 v7 H22z M93 69 h14 v7 H93z M164 69 h14 v7 h-14z" fill="#4a3420" stroke="#14161c" stroke-width="1.6"/><path d="M30 65 h40 M110 65 h50 M40 79 h50 M120 79 h44" stroke="#5e4428" stroke-width="1"/><circle cx="20" cy="65.5" r="1.2" fill="#14161c"/><circle cx="180" cy="65.5" r="1.2" fill="#14161c"/></svg>`;
  // a spinning amber warning beacon riding on the pin
  const WWCROWN = `<svg viewBox="0 0 80 50" overflow="visible"><defs><radialGradient id="wwBc" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff8d8"/><stop offset=".35" stop-color="#ffb52e"/><stop offset="1" stop-color="#a85a06"/></radialGradient><linearGradient id="wwBr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb52e" stop-opacity="0"/><stop offset=".5" stop-color="#fff2b0" stop-opacity=".85"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></linearGradient></defs>
    <g class="ww-beam"><path d="M40 22 L-30 6 L-30 38Z" fill="url(#wwBr)" opacity=".55"/><path d="M40 22 L110 6 L110 38Z" fill="url(#wwBr)" opacity=".55"/></g>
    <path d="M22 30 Q22 6 40 6 Q58 6 58 30Z" fill="url(#wwBc)" stroke="#14161c" stroke-width="3.2" stroke-linejoin="round"/><path d="M28 26 Q28 12 38 10" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/><path d="M32 30 V14 M40 30 V8 M48 30 V14" stroke="#c87a10" stroke-width="1.4" opacity=".6"/>
    <path d="M16 30 h48 v8 H16z" fill="#4a4f58" stroke="#14161c" stroke-width="3" stroke-linejoin="round"/><path d="M18 32 h44" stroke="#9aa0a8" stroke-width="1"/><path d="M12 38 h56 v7 H12z" fill="#f2c21b" stroke="#14161c" stroke-width="3"/><path d="M18 38 l-5 7 M28 38 l-5 7 M38 38 l-5 7 M48 38 l-5 7 M58 38 l-5 7 M68 38 l-5 7" stroke="#14161c" stroke-width="3"/></svg>`;
  // the death slot's zombie head (same 40x40 box the skull used)
  const WWZOM = `<path d="M20 4C11 4 5 10 5 18c0 5 2 8 5 10l1 7h18l1-7c3-2 5-5 5-10 0-8-6-14-15-14z" fill="#7fa35a" stroke="#14161c" stroke-width="3"/><path d="M9 11c2-3 5-5 9-5" stroke="#c4e69c" stroke-width="2" fill="none" opacity=".7"/><path d="M8 7l3 2 1-3 3 2 1-3 3 2" fill="none" stroke="#2e3b1e" stroke-width="2"/><circle cx="13.5" cy="18" r="4.4" fill="#14161c"/><circle cx="26.5" cy="18" r="4.4" fill="#14161c"/><circle cx="13.5" cy="18" r="2" fill="#ff4a2a"/><circle cx="26.5" cy="18.4" r="1.4" fill="#e8e0c8"/><path d="M12 28h16l-1 4H13z" fill="#2a0e0e" stroke="#14161c" stroke-width="1.6"/><path d="M15 28v2.5M18.5 28v3M22 28v3M25.5 28v2.5" stroke="#efe6cc" stroke-width="1.4"/><path d="M28 9l4 3M30 8l-1 4" stroke="#2e3b1e" stroke-width="1.2"/>`;
  // a burst of confetti (wins) or red embers (death) from the hub
  function wheelBurst(stage, cols, n) {
    const b = document.createElement('div'); b.className = 'ww-burst';
    for (let k = 0; k < n; k++) { const a = Math.random() * TAU, r = 90 + Math.random() * 170; b.insertAdjacentHTML('beforeend', `<i style="--x:${(Math.cos(a) * r).toFixed(0)}px;--y:${(Math.sin(a) * r - 40).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;background:${cols[k % cols.length]};animation-delay:${(Math.random() * .12).toFixed(2)}s"></i>`); }
    stage.appendChild(b); setTimeout(() => b.remove(), 1600);
  }
  function openWheel() {
    if (!S || K.state === 'play') return;
    if (!wheelEl) {
      wheelEl = document.createElement('div'); wheelEl.id = 'wcWheel'; wheelEl.className = 'u-scrim u-ui'; wheelEl.hidden = true; document.body.appendChild(wheelEl);
      wheelEl.innerHTML = `<div class="u-in"><div class="u-head"><button class="u-back" id="wwX" aria-label="Back">${IC('back')}</button><span class="u-title ww-t">DEATH WHEEL</span>${cashPill('wwCash')}</div>
        <div class="ww-body"><div class="ww-stage" id="wwStage"><div class="ww-halo">${WWHALO}</div><div class="ww-stand">${WWSTAND}</div><div class="ww-frame">${wheelFrame()}</div><div class="ww-wheel" id="wwWheel">${wheelSVG()}</div><div class="ww-gloss"></div><div class="ww-hit">${WWHIT}</div><div class="ww-pin" id="wwPin">${PIN}</div><div class="ww-crown">${WWCROWN}</div><div class="ww-hub">${HUBSKULL}</div></div>
        <div class="ww-side"><div class="ww-sub">One free spin every day. Hit the thin golden slot to win the Grim Fortune, a gun no shop sells.</div><div class="ww-res" id="wwRes"></div><button class="u-btn pri ww-spin" id="wwSpin">SPIN</button>
        <div class="ww-odds"><span><b style="background:#b35a22"></b>Cash</span><span><b style="background:#c9a227"></b>Jackpot</span><span><b style="background:#2f7a86"></b>Free gun</span><span><b style="background:#56632e"></b>Decoy</span><span><b style="background:#0b0b0e"></b>Death</span><span><b style="background:linear-gradient(#fff3a6,#b06bff)"></b>Grim Fortune</span></div></div></div></div>
        <div class="ww-emb">${Array.from({ length: 16 }, () => `<i style="left:${(Math.random() * 100).toFixed(1)}%;--dx:${(Math.random() * 80 - 40).toFixed(0)}px;animation-duration:${(5 + Math.random() * 6).toFixed(1)}s;animation-delay:-${(Math.random() * 10).toFixed(1)}s"></i>`).join('')}</div>`;
      $id('wwSpin').onclick = spinWheel; $id('wwX').onclick = closeWheel;
    }
    // it opens over the home screen or over the Rewards page, and goes back to where it came from
    wheelMeta = !!(metaEl && !metaEl.hidden); if (wheelMeta) metaEl.hidden = true; else $id('sTitle').hidden = true;
    wheelEl.hidden = false; wheelEl.classList.add('enter'); setTimeout(() => wheelEl.classList.remove('enter'), 300);
    rollCash($id('wwCash')); spinState();
    // menus are silent in the kit: open the sound up while the wheel is on screen
    if (K.audio() && K.master) K.master.gain.setTargetAtTime(1, K.ac.currentTime, .05);
  }
  function spinState() {
    const b = $id('wwSpin'), ok = wheelReady();
    b.disabled = !ok || spinning; b.textContent = spinning ? 'SPINNING...' : ok ? 'SPIN' : 'NEXT SPIN IN ' + wheelLeft();
  }
  // the gun the wheel just gave: its picture (the same 3D shop render), its name, and EQUIP
  function prizeClose() { const p = wheelEl && wheelEl.querySelector('.ww-prize'); if (p) p.remove(); }
  function prizeShow(id, gold) {
    const w = WBY[id]; if (!w || !wheelEl || wheelEl.hidden) return; prizeClose();
    const d = document.createElement('div'); d.className = 'ww-prize';
    d.innerHTML = `<div class="ww-pc${gold ? ' g' : ''}"><div class="rays"></div><div class="k">${gold ? 'GOLDEN SLOT!' : 'YOU WON A FREE GUN!'}</div><canvas width="424" height="160"></canvas><div class="n">${esc(w.name.toUpperCase())}</div><div class="t">${gunDesc(w).replace(/([^.!?])$/, '$1.')} Yours forever, with unlimited ammo.</div><div class="bs">${S.main === id ? `<button class="u-btn" data-p="ok">${IC('tick')} EQUIPPED</button>` : `<button class="u-btn" data-p="ok">NICE!</button><button class="u-btn pri" data-p="eq">EQUIP</button>`}</div></div>`;
    wheelEl.appendChild(d);
    const c = d.querySelector('canvas'), g = c.getContext('2d');
    if (!gun3dDraw(c, id)) { g.scale(c.width / 170, c.height / 64); gunIcon(g, id, 85, 32, id === 'sniper' || id === 'rocket' ? 1.75 : 2); }
    d.onclick = e => { const b = e.target.closest('[data-p]'); if (!b && e.target !== d) return; if (b && b.dataset.p === 'eq') { S.main = id; persist(); SFX('unlock'); } else SFX('ui'); prizeClose(); };
  }
  function closeWheel() {
    if (!wheelEl || wheelEl.hidden || spinning) return;
    if (wheelEl.querySelector('.ww-prize')) { prizeClose(); return; }
    wheelEl.hidden = true; $id('wwRes').textContent = ''; SFX('uiback');
    if (wheelMeta && metaEl) { metaEl.hidden = false; renderMeta(); }
    else if (K.state === 'title') $id('sTitle').hidden = false;
    if (K.master && K.state !== 'play' && K.state !== 'over') K.master.gain.setTargetAtTime(0, K.ac.currentTime, .05);
    menuStats();
  }
  let wheelForce = -1, wheelWon = '';   // tests: the next spin lands on this slice (GAME.test.wheel)
  function pickSlice() {
    if (wheelForce >= 0) { const i = wheelForce; wheelForce = -1; return i; }
    let t = R() * WHEEL.reduce((n, q) => n + q.w, 0); for (let i = 0; i < WHEEL.length; i++) { t -= WHEEL[i].w; if (t <= 0) return i; } return 0;
  }
  // hand the prize over and say what it was
  function award(q) {
    if (q.k === 'cash') { S.cash += q.v; S.st.earned += q.v; return q.v >= 10000 ? 'JACKPOT! +' + money(q.v) : '+' + money(q.v); }
    if (q.k === 'item') { S.items[q.id] = Math.min(ITEM_MAX, (S.items[q.id] || 0) + q.n); return '+' + q.n + ' ' + ITEMS.find(i => i.id === q.id).name + (q.n > 1 ? 's' : ''); }
    if (q.k === 'gun') {
      const left = WEAPONS.filter(w => !S.owned.includes(w.id) && w.price <= 30000);
      if (!left.length) { S.cash += 5000; S.st.earned += 5000; return 'You own them all: +' + money(5000); }
      const w = pick(left); S.owned.push(w.id); wheelWon = w.id; return 'FREE ' + w.name.toUpperCase() + '!';
    }
    if (q.k === 'wgun') {
      const w = WBY[q.id];
      if (S.owned.includes(q.id)) { S.cash += WHEEL_GUN_CASH; S.st.earned += WHEEL_GUN_CASH; return 'GOLDEN SLOT! You own the ' + w.name + ': +' + money(WHEEL_GUN_CASH); }
      S.owned.push(q.id); S.main = q.id; wheelWon = q.id; asMenu(() => track('buygun')); return 'GOLDEN SLOT! THE ' + w.name.toUpperCase() + ' IS YOURS!';
    }
    S.st.deaths++; asMenu(() => achCheck());
    return 'BITTEN! You walk away with nothing';
  }
  function spinWheel() {
    if (spinning || !wheelReady()) return;
    spinning = true; wheelWon = ''; prizeClose(); const i = pickSlice(), q = WHEEL[i], c0 = S.cash, msg = award(q), paid = S.cash > c0; S.wheel = today(); persist();
    $id('wwRes').textContent = ''; $id('wwRes').className = 'ww-res'; spinState();
    const n = WHEEL.length, cur = ((wheelRot % 360) + 360) % 360, target = (360 - WSPAN[i][0] + rr(-.76, .76) * WSPAN[i][1] + 720) % 360;
    wheelRot += 360 * 6 + ((target - cur + 360) % 360);
    const wh = $id('wwWheel'), st = $id('wwStage'), pin = $id('wwPin'); wh.style.transform = `rotate(${wheelRot}deg)`; st.classList.remove('won', 'dead', 'shake'); st.classList.add('spin'); K.sfx(220, .35, 'sawtooth', .06, 500);
    // tick as each slice passes the pin
    let last = -1; const tick = () => {
      if (!spinning) return; const m = getComputedStyle(wh).transform; if (m && m !== 'none') { const v = m.split('(')[1].split(','), ang = (Math.atan2(+v[1], +v[0]) * 180 / Math.PI + 360) % 360, up = (360 - ang) % 360, sl = WSPAN.findIndex(([c, h]) => Math.abs(((up - c + 540) % 360) - 180) <= h); if (sl !== last) { last = sl; K.sfx(1100, .03, 'square', .05); if (pin.animate) pin.animate([{ transform: 'rotate(-22deg)' }, { transform: 'rotate(0deg)' }], { duration: 140, easing: 'ease-out' }); } }
      requestAnimationFrame(tick);
    }; requestAnimationFrame(tick);
    setTimeout(() => {
      spinning = false; const r = $id('wwRes'); r.textContent = msg; r.className = 'ww-res pop'; st.classList.remove('spin');
      if (q.k === 'death') { K.sfx(140, .6, 'sawtooth', .1, -90); K.flash('#1a3008', .5); r.classList.add('dead'); st.classList.add('dead', 'shake'); wheelBurst(st, ['#8dff4a', '#3a6a12', '#9a9a8a', '#2a2a1e'], 26); }
      else { st.classList.add('won'); wheelBurst(st, q.k === 'wgun' || (q.v || 0) >= 10000 ? ['#ffd23f', '#fff3a6', '#ff9a2a', '#b06bff', '#ffffff'] : ['#ffd23f', '#ff4a3d', '#5fbf4a', '#b06bff', '#ffffff', '#3d7fd6'], q.k === 'wgun' || (q.v || 0) >= 10000 || q.k === 'gun' ? 60 : 34); }
      if (q.k !== 'death') { K.chime(q.v >= 10000 || q.k === 'gun' || q.k === 'wgun' ? 784 : 523, [0, 4, 7, 12, 16]); if (q.k === 'wgun') { K.flash('#ffd23f', .35); r.classList.add('gold'); } if (paid) { SFX('cash'); flyCoins(r, $id('wwCash'), 8); rollCash($id('wwCash'), 450); } else SFX('unlock'); }
      spinState(); menuStats(); if (wheelWon) setTimeout(() => prizeShow(wheelWon, q.k === 'wgun'), 650);
    }, 5300);
  }
