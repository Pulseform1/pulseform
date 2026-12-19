  /* ================= SANDBOX HEADQUARTERS: the interface (95-hq-ui.js, UI) =================
     The home-screen HEADQUARTERS strip (hqHomeBtn, called from menuStats) and, while the headquarters is open, one overlay
     (#hqUi) over the 3D plot:
       - the top bar: close, the town name with its land level and prestige rank, the Red Gem counter;
       - the intro mission card (hqIntro) with an arrow toward its target;
       - the bottom tab bar: BUILD, DECORATE (the shop and catalog), EXPAND (land levels), MANAGE (residents, facilities,
         missions, storage, settings) and SHOWCASE (camera, photos, stats, prestige, town name). No tab open = walk mode;
       - build mode: the ghost (hqSetPreview) dragged with a finger, rotate/colour/grid/story, buy-confirm, placing again and
         again, selecting placed things (move, rotate, colour, duplicate, store, info) and undo/redo (purchases are never undone);
       - prompts, toasts, dialogs, the purchase confirm card, the expansion banner and the photo card.
     Outside the overlay, #hqFx is the Red Gem earn animation (hqGemFx): it works over the city as well.
     Nothing here writes S.hq: every change goes through CORE (92-hq-core.js); the 3D side (94-hq-world.js) and LIFE
     (96-hq-life.js, 96b-hq-town.js) are called through their contract functions, each guarded, so a missing part never
     breaks the menus. Pointers on the 3D view come in through hqPointer (CORE forwards them): walk mode hands them to the
     world, build and view modes drag the ghost and move the camera (hqCamGesture). */
  // the CSS is written with short tokens (~x), expanded once by hquCss: the design tokens of 84-home.js and a few common runs
  const HQU_CSSK = {'i': 'var(--u-ink)', 'h': 'var(--u-fh)', 'g': 'var(--u-gold)', 'b': 'var(--u-fb)', 'd': 'var(--u-bd)', 's': 'var(--u-sub)', '1': 'var(--u-sh1)', '2': 'var(--u-sh2)', '3': 'var(--u-sh3)', 'R': 'var(--hq-pr)', 'B': 'var(--hq-pb)', 'L': 'var(--hq-pl)', 'T': 'var(--hq-pt)', 'r': 'var(--u-r2)', 'k': 'var(--u-bg2)', 'K': 'var(--u-bg3)', 'j': 'var(--u-bg1)', '!': '!important', 'e': 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis', 'f': 'display:flex;align-items:center', 'x': 'border-radius:', 'p': 'position:absolute;', 'a': 'animation:', 'G': 'var(--hq-gem)', 'o': '-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill'};
  const HQU_CSS = `
#hqUi{position:fixed;inset:0;z-index:40;pointer-events:none;--hq-pt:calc(8px + env(safe-area-inset-top));--hq-pb:calc(6px + env(safe-area-inset-bottom));--hq-pl:calc(8px + env(safe-area-inset-left));--hq-pr:calc(8px + env(safe-area-inset-right));--hq-tab:62px;
--hq-tex:repeating-linear-gradient(118deg,rgba(255,255,255,.022) 0 2px,transparent 2px 11px),repeating-linear-gradient(28deg,rgba(0,0,0,.12) 0 1px,transparent 1px 7px);
--hq-pan:var(--hq-tex),linear-gradient(180deg,#272b35,#1b1e25);--hq-haz:repeating-linear-gradient(-45deg,~g 0 9px,~i 9px 18px)}
#hqUi,#hqFx{--hq-gem:#ff3b4e}
#hqUi[hidden]{display:none}
:where(#hqUi)>*{pointer-events:auto}
#hqUi .hq-hide,#hqFx .hq-hide{display:none~!}
#hqUi button{color:#fff;cursor:pointer;-webkit-user-select:none;user-select:none;font-family:~h}
#hqUi button:disabled{cursor:default}
.hq-pan{background:var(--hq-pan);border:~d;box-shadow:~2}
.hq-ib{flex:none;width:44px;height:44px;display:grid;place-items:center;padding:0;border:~d;~x~r;background:~K;box-shadow:~1;font-size:20px}
.hq-ib.on{background:~g;color:~i~!}
/* top bar */
.hq-top{~pleft:0;right:0;top:0;display:flex;align-items:center;gap:6px;padding:~T ~R 0 ~L;pointer-events:none;transition:transform .3s,opacity .3s}
.hq-top>*{pointer-events:auto}
.hq-town{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:5px 10px 6px 12px;~x~r;text-align:left;position:relative;overflow:hidden;min-height:44px}
.hq-town::before{content:'';~pleft:0;top:0;bottom:0;width:5px;background:var(--hq-haz)}
.hq-town b{font:400 16px/1.05 ~h;~e;max-width:100%;font-weight:400}
.hq-town span{display:flex;gap:4px;max-width:100%;min-width:0}
.hq-town i{font:800 10px/1.25 ~b;font-style:normal;letter-spacing:.04em;color:~s;~e;min-width:0}
.hq-town i.rk{color:~g;flex:none;max-width:56%}
.hq-gem{flex:none;~f;gap:5px;height:44px;padding:0 12px 0 6px;border:~d;~x999px;background:~j;box-shadow:~1;font:400 21px/1 ~h;color:#fff;font-variant-numeric:tabular-nums;~o}
.hq-gem svg{font-size:27px;-webkit-text-stroke:0}
.hq-gem.bump{~ahqBump .28s ease-out}
@keyframes hqBump{40%{transform:scale(1.14)}}
/* intro card */
.hq-intro{~pleft:~L;right:~R;top:calc(~T + 52px);~f;gap:8px;min-height:48px;padding:6px 6px 6px 8px;~x14px;border-color:~i;~ahqDrop .3s cubic-bezier(.2,.9,.3,1)}
#hqUi.rail .hq-intro{right:calc(~R + 54px)}
.hq-intro .st{flex:none;min-width:34px;height:34px;padding:0 4px;display:grid;place-items:center;~x10px;background:~g;color:~i;font:400 13px/1 ~h}
.hq-intro .tx{flex:1;min-width:0;font:800 12.5px/1.25 ~b;color:#fff}
.hq-intro .tx>span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.hq-intro .tx small{display:block;font:400 10px/1.2 ~h;letter-spacing:.08em;color:~g}
.hq-intro .ar{flex:none;width:34px;height:34px;display:grid;place-items:center;font-size:22px;color:~g;transition:transform .2s}
.hq-intro .u-btn{flex:none;padding:7px 12px;font-size:15px;min-height:44px}
.hq-intro.hot{border-color:~g;box-shadow:0 0 0 2px ~g,~2}
@keyframes hqDrop{from{transform:translateY(-14px);opacity:0}}
.hq-arrow{~pleft:0;top:0;width:44px;height:44px;margin:-44px 0 0 -22px;display:grid;place-items:center;pointer-events:none~!;color:~g;font-size:38px;filter:drop-shadow(0 3px 0 #0e1014);transition:opacity .2s}
.hq-arrow svg{~ahqBob 1s ease-in-out infinite}
.hq-arrow.edge{margin:-22px 0 0 -22px}.hq-arrow.edge svg{~anone}
@keyframes hqBob{50%{transform:translateY(-8px)}}
.hq-tabs .hq-tb.hq-hint,.hq-it.hq-hint,.hq-pb .go.hq-hint{~ahqHint 1s ease-in-out infinite}
@keyframes hqHint{50%{box-shadow:0 0 0 4px ~g,0 0 22px ~g}}
/* toasts and the prompt */
.hq-toasts{~pleft:50%;top:var(--hq-tt,calc(~T + 108px));transform:translateX(-50%);width:min(360px,calc(100% - 128px));display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none~!;z-index:3}
.hq-toast{~f;gap:8px;max-width:100%;padding:7px 14px 7px 7px;~x999px;font:800 13px/1.25 ~b;color:#fff;~ahqDrop .25s ease-out}
.hq-toast .ti{flex:none;width:28px;height:28px;~x50%;display:grid;place-items:center;background:~i;font-size:17px}
.hq-toast.out{opacity:0;transform:translateY(-8px);transition:.35s}
.hq-prompt{~pleft:50%;transform:translateX(-50%);bottom:calc(~B + var(--hq-tab) + 12px);~f;gap:9px;min-height:54px;max-width:calc(100% - 24px);padding:5px 20px 5px 6px;border:~d;~x999px;background:~g;color:~i~!;box-shadow:~3,inset 0 -4px 0 rgba(0,0,0,.14);font:400 18px/1 ~h;~ahqPop .32s cubic-bezier(.2,1.5,.4,1)}
.hq-prompt .pi{flex:none;width:42px;height:42px;~x50%;background:~i;display:grid;place-items:center;font-size:23px}
.hq-prompt span{~e}
@keyframes hqPop{from{transform:translateX(-50%) scale(.6);opacity:0}}
/* the tab bar */
.hq-tabs{~pleft:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:6px ~R ~B ~L;border-width:3px 0 0;~x18px 18px 0 0;transition:transform .25s,opacity .25s}
.hq-tb{position:relative;min-width:0;height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:0 1px;border:0;~x12px;background:transparent;font:400 clamp(10.5px,3.1vw,13px)/1 ~h;color:#dfe3ea~!}
.hq-tb .ic{font-size:24px}.hq-tb span{~e;max-width:100%}
.hq-tb.on{background:~g;color:~i~!;box-shadow:0 2px 0 ~i}
.hq-tb.on .ic{filter:drop-shadow(1.5px 0 0 ~i) drop-shadow(-1.5px 0 0 ~i) drop-shadow(0 1.5px 0 ~i) drop-shadow(0 -1.5px 0 ~i)}
.hq-tb .u-bd{top:-4px;right:2px}
/* the bottom sheet */
.hq-sheet{~pleft:0;right:0;bottom:calc(var(--hq-tab) + ~B);max-height:calc(100% - 150px - env(safe-area-inset-top) - env(safe-area-inset-bottom));display:flex;flex-direction:column;border-width:3px 0 0;~x20px 20px 0 0;padding:0 ~R 4px ~L;box-shadow:0 -10px 30px rgba(0,0,0,.45);~ahqUp .26s cubic-bezier(.2,.9,.3,1)}
.hq-sheet.cat{height:min(50%,460px)}.hq-sheet.tall{height:min(64%,620px)}
@keyframes hqUp{from{transform:translateY(30%);opacity:0}}
.hq-sh-h{~f;gap:8px;padding:8px 0 4px;min-height:52px}
.hq-sh-t{flex:1;min-width:0;font:400 20px/1 ~h;~e;~o}
.hq-sh-t small{display:block;margin-top:3px;font:800 11px/1.2 ~b;color:~s;-webkit-text-stroke:0;~e}
.hq-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:none;flex:none}
.hq-chips::-webkit-scrollbar{display:none}
.hq-chip{flex:none;~f;gap:5px;min-height:44px;padding:3px 12px 3px 8px;border:~d;~x999px;background:~K;box-shadow:~1;font:400 14px/1 ~h;white-space:nowrap}
.hq-chip .ic{font-size:18px}
.hq-chip.sm{min-height:32px;padding:2px 11px;font-size:13px;background:~j;box-shadow:none;border-width:2px}
.hq-chip.on{background:~g;color:~i~!}
.hq-chip .u-bd{position:static;margin-left:2px}
.hq-srch{flex:1;min-width:0;~f;gap:6px;height:44px;padding:0 10px;border:~d;~x999px;background:~j;color:~s;font-size:17px}
.hq-srch input{flex:1;min-width:0;height:100%;border:0;outline:0;background:transparent;color:#fff;font:800 15px/1 ~b}
.hq-srch input::placeholder{color:var(--u-dim)}
.hq-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:4px 2px 12px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--u-bg4) transparent}
.hq-h{~f;gap:8px;margin:12px 2px 6px;font:400 17px/1.1 ~h;color:#fff}
.hq-h:first-child{margin-top:2px}.hq-h small{font:800 11.5px/1.2 ~b;color:~s}
.hq-t{font:700 12.5px/1.35 ~b;color:~s}.hq-t b{color:#fff}
.hq-n{font:400 16px/1.1 ~h;color:#fff;min-width:0;~e}
.hq-row{~f;gap:10px;min-width:0}.hq-f{flex:1;min-width:0}
.hq-list{display:flex;flex-direction:column;gap:8px}
.hq-c{position:relative;padding:10px;border:~d;~x14px;background:~k;box-shadow:~1;display:flex;flex-direction:column;gap:8px;min-width:0}
.hq-c.gold{border-color:~g;box-shadow:0 0 0 1px ~g inset,~1}
.hq-c.dim{opacity:.62}
.hq-c.cur{background:linear-gradient(180deg,#3a3220,#2a2620)}
.hq-ic{flex:none;width:42px;height:42px;~x12px;display:grid;place-items:center;background:~i;font-size:24px}
.hq-bs{display:flex;flex-wrap:wrap;gap:6px}
.hq-bs .u-btn{flex:1 1 auto;min-height:42px;padding:6px 10px;font-size:15px}
.hq-p{height:10px;~x6px;background:~i;overflow:hidden;flex:1;min-width:40px}
.hq-p u{display:block;height:100%;background:var(--c,~g);~x6px}
.hq-rw{display:flex;flex-wrap:wrap;gap:5px}
.hq-m{display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:2px 9px 2px 5px;~x999px;background:~i;font:400 13px/1 ~h;color:#fff;white-space:nowrap}
.hq-m svg{font-size:16px}.hq-m.g{color:#ff8a95}.hq-m.y{color:~g}
.hq-empty{align-items:center;text-align:center;padding:18px 12px}
.hq-empty>.ic{font-size:40px}
.hq-tg{flex:none;width:52px;height:30px;~x999px;border:~d;background:~i;position:relative;padding:0}
.hq-tg::after{content:'';~pleft:3px;top:3px;width:18px;height:18px;~x50%;background:#6c7484;transition:transform .15s}
.hq-tg.on{background:var(--u-green)}.hq-tg.on::after{transform:translateX(22px);background:#fff}
/* catalog cards */
.hq-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.hq-it{position:relative;min-width:0;display:flex;flex-direction:column;align-items:stretch;gap:3px;padding:0 0 6px;border:~d;~x14px;background:~k;box-shadow:~1;overflow:hidden;text-align:left}
.hq-it::before{content:'';~pleft:0;right:0;top:0;height:4px;background:var(--r)}
.hq-it .th{display:block;aspect-ratio:1;width:100%;background:radial-gradient(circle at 50% 60%,rgba(255,255,255,.1),transparent 66%),linear-gradient(180deg,#2c313c,#22262f);position:relative}
.hq-it .th canvas{display:block;width:100%;height:100%}
.hq-it .th>.ic{~pleft:50%;top:50%;font-size:30px;transform:translate(-50%,-50%);opacity:.45}
.hq-it .nm{padding:0 6px;font:800 11.5px/1.2 ~b;color:#fff;height:2.4em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.hq-it .pr{~f;gap:3px;padding:0 6px;font:400 14px/1 ~h;color:#fff;min-width:0}
.hq-it .pr svg{font-size:16px}.hq-it .pr.no{color:#ff8a95}.hq-it .pr i{font:800 10px/1 ~b;font-style:normal;color:~s;margin-left:auto;~e}
.hq-it .ow{~pleft:4px;top:8px;padding:2px 6px;~x999px;background:~i;font:400 11.5px/1.1 ~h;color:var(--u-lime)}
.hq-it .rr{~pright:4px;top:8px;width:9px;height:9px;~x50%;background:var(--r);border:2px solid ~i}
.hq-it .sw{~pright:5px;top:calc(100% - 92px);display:none}
.hq-it .cs{display:flex;gap:3px;padding:0 6px;height:10px}
.hq-it .cs i{width:10px;height:10px;~x50%;border:1.5px solid ~i;flex:none}
.hq-it.lk .th{filter:grayscale(.85) brightness(.6)}
.hq-it .lkt{~pleft:4px;right:4px;top:calc(50% - 46px);display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;~x8px;background:rgba(14,16,20,.86);font:800 10px/1.2 ~b;color:#fff;text-align:center}
.hq-it .lkt svg{font-size:18px}
.hq-it.on{border-color:~g;box-shadow:0 0 0 2px ~g}
/* placement and selection bars */
.hq-pb,.hq-sb{~pleft:0;right:0;bottom:0;padding:8px ~R ~B ~L;border-width:3px 0 0;~x20px 20px 0 0;display:flex;flex-direction:column;gap:8px;~ahqUp .22s cubic-bezier(.2,.9,.3,1)}
.hq-bi{~f;gap:8px;min-width:0}
.hq-bi .pic{flex:none;width:44px;height:44px;~x10px;overflow:hidden;background:~K;border:2px solid ~i}
.hq-bi .pic canvas{width:100%;height:100%;display:block}
.hq-bi .tx{flex:1;min-width:0}
.hq-bi .tx b{display:block;font:400 16px/1.1 ~h;~e;font-weight:400}
.hq-bi .tx span{display:block;margin-top:3px;font:800 12px/1.2 ~b;color:~s;~e}
.hq-bi .tx span.ok{color:var(--u-lime)}.hq-bi .tx span.bad{color:#ff8a8a}
.hq-bi .tx span svg{font-size:13px}
.hq-br{display:flex;gap:6px;align-items:stretch}
.hq-br .hq-ib{width:48px;height:52px;flex-direction:column;gap:2px;display:flex;align-items:center;justify-content:center;font-size:20px}
.hq-br .hq-ib small{font:400 9.5px/1 ~h;letter-spacing:.02em}
.hq-pb .go{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:52px;padding:4px 8px;border:~d;~x14px;background:var(--u-green);box-shadow:~2,inset 0 -4px 0 rgba(0,0,0,.18);font:400 17px/1 ~h;~o}
.hq-pb .go small{display:flex;align-items:center;gap:3px;font:400 13px/1 ~h;-webkit-text-stroke:3px ~i;max-width:100%;~e}
.hq-pb .go small svg{font-size:15px;-webkit-text-stroke:0}
.hq-pb .go.bad{background:var(--u-red)}
.hq-pb .go.buy{background:var(--u-green)}
.hq-pb .go.shake{~ahqShake .32s}
@keyframes hqShake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.hq-sw{display:flex;gap:8px;overflow-x:auto;padding:2px;scrollbar-width:none}
.hq-sw button{flex:none;width:38px;height:38px;~x50%;border:~d;box-shadow:~1;padding:0}
.hq-sw button.on{box-shadow:0 0 0 3px ~g,~1}
.hq-sa{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}
.hq-sa .hq-ib{width:auto;height:54px;display:flex;flex-direction:column;gap:3px;font-size:21px;min-width:0}
.hq-sa .hq-ib small{font:400 10px/1 ~h;~e;max-width:100%}
.hq-sa .hq-ib.red{background:#5a2226}
.hq-pk{border-color:#c8463c~!}.hq-pk .pkr{display:flex;align-items:center;gap:10px}.hq-pk .pkr>span+span{flex:1;font:400 15px/1.2 ~h}.hq-pk .pkr small{display:block;font:12px/1.3 system-ui,sans-serif;opacity:.75}.hq-chip.pk{background:#5a2226;color:#fff}
/* the build rail (undo, redo, story, grid) */
.hq-rail{~pright:~R;top:calc(~T + 52px);display:flex;flex-direction:column;gap:6px;align-items:center}
.hq-rail.cat>:nth-child(n+4){display:none}
.hq-rail .pkb{width:64px;height:62px;display:flex~!;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:#c8463c;color:#fff;font-size:24px;border-radius:14px}.hq-rail .pkb small{font:400 10.5px/1 ~h;letter-spacing:.02em}.hq-rail .pkb.on{background:#3a8f3a}
.hq-rail .pkb.new{animation:hqPkP 1.1s ease-in-out infinite}@keyframes hqPkP{50%{box-shadow:0 0 0 4px #ffd23f,0 0 18px 4px rgba(255,210,63,.7)}}
@media (prefers-reduced-motion:reduce){.hq-rail .pkb.new{animation:none;box-shadow:0 0 0 4px #ffd23f}}
.hq-rail .lv{width:44px;padding:3px 0;~x8px;background:~i;text-align:center;font:400 12px/1.1 ~h;color:~g}
.hq-rail .hq-ib:disabled{opacity:.4}
/* dialogs and the confirm card */
.hq-dlg{~pinset:0;display:grid;place-items:center;padding:~T ~R ~B ~L;background:rgba(8,9,12,.6);z-index:6;~ahqFade .18s}
@keyframes hqFade{from{opacity:0}}
.hq-dc{position:relative;width:min(380px,100%);max-height:100%;overflow:auto;padding:16px 14px 14px;~xvar(--u-r4);box-shadow:~3;~ahqIn .26s cubic-bezier(.2,1.3,.4,1)}
@keyframes hqIn{from{transform:scale(.88);opacity:0}}
.hq-dt{font:400 22px/1.1 ~h;text-align:center;margin:0 0 10px;~o}
.hq-dh{font:700 14px/1.4 ~b;color:#dfe3ea}
.hq-dh p{margin:0 0 8px}
.hq-dc>.hq-bs{margin-top:12px}
.hq-dc>.hq-bs .u-btn{flex:1 1 40%}
.hq-cf{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
.hq-cf .pic{width:120px;height:120px;~x16px;overflow:hidden;background:~K;border:~d}
.hq-cf .pic canvas{width:100%;height:100%;display:block}
.hq-cf .cost{~f;gap:6px;font:400 30px/1 ~h;~o}
.hq-cf .cost svg{font-size:34px;-webkit-text-stroke:0}
.hq-cf .bal{display:grid;grid-template-columns:1fr auto;gap:4px 14px;padding:8px 12px;~x12px;background:~i;font:800 13px/1.2 ~b;color:~s;text-align:left;min-width:200px}
.hq-cf .bal b{font:400 15px/1.2 ~h;color:#fff;text-align:right;display:flex;align-items:center;gap:4px;justify-content:flex-end}
.hq-cf .bal b.no{color:#ff8a8a}
/* banner (expansions, ranks) */
.hq-ban{~pleft:0;right:0;top:28%;display:flex;flex-direction:column;align-items:center;gap:6px;padding:16px 12px;pointer-events:none~!;text-align:center;background:linear-gradient(90deg,transparent,rgba(14,16,20,.85) 18%,rgba(14,16,20,.85) 82%,transparent);~ahqBan .5s cubic-bezier(.2,1.4,.4,1)}
.hq-ban small{font:400 14px/1 ~h;letter-spacing:.18em;color:~g}
.hq-ban b{font:400 clamp(28px,9vw,46px)/1 ~h;color:#fff;~o;font-weight:400;max-width:100%}
.hq-ban i{font:800 13px/1.3 ~b;font-style:normal;color:#dfe3ea}
.hq-ban.out{opacity:0;transition:opacity .5s}
@keyframes hqBan{from{transform:scaleY(.2);opacity:0}}
/* showcase */
.hq-sg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.hq-sg div{padding:8px 4px;~x10px;background:~i;text-align:center;font:700 10.5px/1.2 ~b;color:~s;min-width:0}
.hq-sg b{display:block;font:400 18px/1.1 ~h;color:#fff;~e}
.hq-rng{width:100%;accent-color:#ffc531;height:30px}
.hq-in{width:100%;height:44px;padding:0 12px;border:~d;~x12px;background:~j;color:#fff;font:800 16px/1 ~b;outline:0}
.hq-in:focus{border-color:~g}
.hq-shot{display:block;max-width:100%;max-height:calc(100dvh - 270px);min-height:120px;margin:0 auto;object-fit:contain;~x12px;border:~d;background:#000}
.hq-face{flex:none;width:46px;height:46px;~x50%;overflow:hidden;background:#3a4050;border:2px solid ~i}
.hq-face svg{width:100%;height:100%;display:block}
.hq-cars{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
.hq-cc{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border:~d;~x12px;background:~k;min-width:0}
.hq-cc.on{border-color:~g}
.hq-cc canvas{width:100%;height:auto;aspect-ratio:200/104}
.hq-cc .nm{font:400 13px/1.1 ~h;~e;max-width:100%}
.hq-cc .tag{~pleft:6px;top:6px;padding:2px 6px;~x999px;background:~g;color:~i;font:400 10px/1 ~h}
.hq-car canvas{width:46%;max-width:180px;flex:none}
/* fortress: the stage chip (in the town plate), the DEFEND button, card stats, the upgrade button, the defence HUD */
.hq-town span.sg{display:flex;align-items:center;gap:6px;width:100%;min-width:0}
.hq-town span.sg i{flex:0 1 auto;color:#dfe3ea}
.hq-town span.sg i.n{flex:none;color:~g}
.hq-town span.sg u{display:block;flex:1 1 30px;min-width:22px;max-width:96px;height:6px;~x3px;background:~i;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.08)}
.hq-town span.sg u s{display:block;height:100%;background:linear-gradient(90deg,#b8862a,~g);~x3px}
.hq-def{flex:none;position:relative;width:60px;height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0;border:~d;~x~r;background:linear-gradient(180deg,#7a2a26,#541c1a);box-shadow:~1;font:400 11px/1 ~h;letter-spacing:.04em;color:#fff}
.hq-def svg{font-size:19px}
.hq-def .u-bd{top:-5px;right:-4px;min-width:12px;height:12px;padding:0}
#hqUi.nodef .hq-def{display:none}
.hq-it .tb{~pright:4px;top:8px;min-width:24px;padding:3px 5px 2px;~x6px;background:~i;border:2px solid var(--r);font:400 11.5px/1 ~h;color:#fff;text-align:center}
.hq-it .sx{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;padding:0 5px;min-height:24px}
.hq-it .sx span{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:2px 0;~x5px;background:rgba(0,0,0,.3);font:400 11.5px/1 ~h;color:#fff;min-width:0;white-space:nowrap}
.hq-it .sx span i{font:800 7.5px/1 ~b;font-style:normal;color:~s;letter-spacing:.05em}
.hq-it .sx.one{grid-template-columns:1fr}.hq-it .sx.one span{flex-direction:row;gap:5px;font-size:12.5px}.hq-it .sx.one span i{font-size:9px}
.hq-it .sx.no{min-height:0}
.hq-it.stg .lkt{color:~g}
.hq-bi{flex-wrap:wrap}
.hq-upb{order:5;flex:1 1 100%;display:flex;align-items:center;justify-content:center;gap:7px;min-height:46px;padding:4px 12px;border:~d;~x14px;background:var(--u-green);box-shadow:~2,inset 0 -4px 0 rgba(0,0,0,.18);font:400 17px/1 ~h;~o;min-width:0}
.hq-upb svg{font-size:19px;-webkit-text-stroke:0;flex:none}
.hq-upb>span{~e;min-width:0}
.hq-upb .c{flex:none;~f;gap:3px;padding:3px 9px 3px 4px;~x999px;background:rgba(0,0,0,.28);font:400 16px/1 ~h}
.hq-upb .c svg{font-size:18px}
.hq-upb small{flex:none;font:800 11px/1.15 ~b;-webkit-text-stroke:0;color:#d8f5c8;max-width:45%;~e}
.hq-upb:disabled{background:#353a45;color:#b9c0cc~!;-webkit-text-stroke:0;box-shadow:~1}
.hq-upb:disabled small{color:#ff9a9a}
.hq-upb.mx:disabled{background:#3a3220;color:~g~!}
.hq-sb.upfl{~ahqUpFl .7s ease-out}
@keyframes hqUpFl{0%{box-shadow:0 0 0 0 ~g,0 0 0 rgba(255,197,49,0)}25%{box-shadow:0 0 0 4px ~g,0 0 40px rgba(255,197,49,.8)}100%{box-shadow:0 -10px 30px rgba(0,0,0,.45)}}
.hq-cmp{display:grid;grid-template-columns:auto 1fr auto 1fr;align-items:center;gap:5px 8px;padding:8px 12px;~x12px;background:~i;font:800 12px/1.2 ~b;color:~s;min-width:220px}
.hq-cmp b{font:400 15px/1.1 ~h;color:#fff;text-align:right}.hq-cmp b.up{color:var(--u-lime);text-align:left}
.hq-cmp em{font-style:normal;color:~g;text-align:center}
.hq-stg{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.hq-stg div{~f;gap:8px;padding:7px 10px;~x10px;background:~i;font:400 14px/1.15 ~h;color:#8a93a3}
.hq-stg div.dn{color:#fff}.hq-stg div.cur{color:~i;background:~g}
.hq-stg div span{flex:1;min-width:0}.hq-stg div small{flex:none;font:800 11px/1 ~b}
.hq-dlist{margin:0 0 8px;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.hq-dlist li{display:flex;gap:8px;align-items:flex-start;font:700 13px/1.35 ~b;color:#dfe3ea}
.hq-dlist li svg{flex:none;font-size:18px;margin-top:1px}
.hq-cool{~f;justify-content:center;gap:6px;margin-top:4px;padding:8px 10px;~x12px;background:~i;font:400 15px/1.1 ~h;color:#fff}
.hq-cool.rdy{color:var(--u-lime)}
.hq-res{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:4px 0 8px}
.hq-res div{padding:8px 4px;~x10px;background:~i;text-align:center;font:700 10.5px/1.2 ~b;color:~s}
.hq-res b{display:block;font:400 20px/1.1 ~h;color:#fff}
.hq-dc.win .hq-dt{color:var(--u-lime)}.hq-dc.lost .hq-dt{color:#ff8a8a}
.hq-dhud{~pleft:~L;right:~R;top:calc(~T + 52px);display:flex;align-items:stretch;gap:6px;padding:5px;~x14px;border-color:#7a2a26;~ahqDrop .3s cubic-bezier(.2,.9,.3,1)}
.hq-dhud>div{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:3px;padding:4px 8px;~x10px;background:~i}
.hq-dhud small{font:800 9.5px/1 ~b;letter-spacing:.08em;color:~s}
.hq-dhud b{font:400 19px/1 ~h;color:#fff;font-variant-numeric:tabular-nums;~e}
.hq-dhud .br b{color:#ff9a8a}
.hq-dhud .br u{display:block;height:5px;~x3px;background:#2a1414;overflow:hidden}.hq-dhud .br u s{display:block;height:100%;background:#e0453a;transition:width .25s}
.hq-dhud .u-btn{flex:none;min-height:44px;padding:6px 12px;font-size:15px;background:#5a2226}
.hq-dhud.hot{box-shadow:0 0 0 2px #e0453a,~2}
#hqUi.dfn .hq-tabs,#hqUi.dfn .hq-intro,#hqUi.dfn .hq-prompt,#hqUi.dfn .hq-sheet,#hqUi.dfn .hq-arrow,#hqUi.dfn .hq-def,#hqUi.dfn .hq-rail{display:none~!}
@media (max-width:350px){.hq-def{width:50px}.hq-dhud b{font-size:17px}.hq-dhud>div{padding:4px 6px}}
@media (orientation:landscape) and (max-height:500px){.hq-bi{flex-wrap:nowrap}.hq-upb{order:0;flex:0 1 auto;min-height:44px;font-size:15px;padding:4px 10px}.hq-upb small{max-width:110px}.hq-sa .hq-ib{height:46px}.hq-rail .pkb{height:50px}.hq-dhud{left:50%;right:auto;width:min(520px,calc(100% - 120px));transform:translateX(-50%)}}
@media (max-height:500px){.hq-dc{width:min(520px,100%);padding:10px 12px}.hq-dt{font-size:18px;margin-bottom:6px}.hq-dh p{margin-bottom:5px}.hq-cf{gap:5px}.hq-cf .pic{width:68px;height:68px}.hq-cf .cost{font-size:24px}.hq-cf .cost svg{font-size:26px}.hq-cf .bal{padding:5px 10px}.hq-dc>.hq-bs{margin-top:8px}.hq-stg{gap:3px;margin-top:4px}.hq-stg div{padding:4px 8px}.hq-dlist{gap:3px}.hq-dlist li{font-size:12px}.hq-cmp{padding:5px 10px}}
/* hidden UI, cutscenes, placement: what shows when */
#hqUi.hide>*:not(.hq-dlg){opacity:0;pointer-events:none~!}
#hqUi.show>*:not(.hq-ban):not(.hq-dlg){opacity:0;pointer-events:none~!;transition:opacity .3s}
#hqUi.mode-pl .hq-tabs,#hqUi.mode-pl .hq-prompt{transform:translateY(110%);opacity:0;pointer-events:none~!}
#hqUi.busy button{pointer-events:none}
/* the gem layer (over everything, also the city) */
#hqFx{position:fixed;inset:0;z-index:95;pointer-events:none;overflow:hidden}
.hq-fg{~pleft:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;will-change:transform;filter:drop-shadow(0 2px 0 #0e1014)}
.hq-fg svg{width:100%;height:100%;display:block}
.hq-fl{~pleft:50%;top:40%;transform:translate(-50%,-50%);~f;gap:8px;padding:8px 16px 8px 8px;~x999px;background:rgba(14,16,20,.9);border:3px solid ~G;box-shadow:0 0 24px rgba(255,59,78,.5);white-space:nowrap;max-width:calc(100% - 24px);~ahqFl 1.7s ease-out forwards}
.hq-fl svg{font-size:30px;flex:none}
.hq-fl b{font:400 22px/1 ~h;color:#fff;~o}
.hq-fl i{font:800 12px/1.2 ~b;font-style:normal;color:#ffb3ba;~e;min-width:0}
@keyframes hqFl{0%{transform:translate(-50%,-50%) scale(.4);opacity:0}14%{transform:translate(-50%,-50%) scale(1.08);opacity:1}24%{transform:translate(-50%,-50%) scale(1)}78%{opacity:1}100%{transform:translate(-50%,-90%);opacity:0}}
.hq-fp{~pleft:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);~f;gap:5px;height:40px;padding:0 14px 0 6px;~x999px;background:#191c23;border:3px solid #0e1014;box-shadow:0 3px 0 #0e1014;font:400 20px/1 ~h;color:#fff;font-variant-numeric:tabular-nums;transition:opacity .4s,transform .4s}
.hq-fp svg{font-size:26px}
.hq-fp.off{opacity:0;transform:translate(-50%,-20px)}
/* over the headquarters: the game's own notifications sit under the top bar, the music hint goes */
body.hq-in #wcTapPill{display:none~!}
body.hq-on #wcToasts,body.hq-on #wcToasts.menu{top:var(--hq-nt,calc(env(safe-area-inset-top) + 110px));bottom:auto;left:50%;width:min(340px,calc(100vw - 24px));flex-direction:column;transition:top .2s}
body.hq-on #wcToasts.menu .wt{animation-name:wtIn}body.hq-on #wcToasts.menu .wt.out,body.hq-on #wcToasts.menu .wt.level.out{animation-name:wtOut}body.hq-on #wcToasts.menu .wt.level{animation-name:wtPop}
/* the home screen strip */
.hq-home{position:relative;flex:none;~f;gap:10px;width:100%;min-height:54px;padding:4px 12px 4px 6px;border:~d;~xvar(--u-r3);background:var(--hq-tex,none),linear-gradient(100deg,#2b2a22,#1d2027 55%,#24211a);box-shadow:~2;color:#fff;text-align:left;cursor:pointer;overflow:hidden;isolation:isolate;--hq-gem:#ff3b4e;~auIn .35s cubic-bezier(.2,.9,.3,1) .1s backwards}
.hq-home::before{content:'';~pleft:0;top:0;bottom:0;width:7px;background:repeating-linear-gradient(-45deg,~g 0 7px,~i 7px 14px)}
.hq-home .ha{flex:none;width:58px;height:44px;margin-left:6px;~x9px;border:2px solid ~i;overflow:hidden;background:linear-gradient(#2c4a6b,#8a5a3a 80%,#3a2e24 80%);display:grid;place-items:center}
.hq-home .ha svg{display:block;width:100%;height:100%}
.hq-home .ht{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.hq-home .ht b{font:400 18px/1 ~h;letter-spacing:.04em;color:~g;~o;font-weight:400;~e}
.hq-home .ht i{font:800 11.5px/1.15 ~b;font-style:normal;color:#dfe3ea;~e;display:flex;align-items:center;gap:3px}
.hq-home .ht i svg{font-size:14px}
.hq-home .hg{flex:none;display:inline-flex;align-items:center;gap:4px;padding:7px 12px;border:~d;~x~r;background:~g;color:~i;font:400 15px/1 ~h;box-shadow:0 3px 0 ~i}
.hq-home .hg svg{font-size:13px}
.hq-home .u-bd{top:4px;right:auto;left:52px}
.hq-home.ready .hg{~auPulse 1.3s ease-in-out infinite}
@media (max-height:700px) and (orientation:portrait){.hq-home{min-height:46px}.hq-home .ha{width:50px;height:36px}.hq-home .ht b{font-size:16px}.hq-home .hg{padding:5px 10px;font-size:14px}.hq-home .u-bd{left:44px}}
@media (max-height:600px) and (orientation:portrait){.hq-home{min-height:42px;padding-top:2px;padding-bottom:2px}.hq-home .ht i{font-size:10.5px}}
@media (max-width:350px){.hq-home .ha{display:none}.hq-home .u-bd{left:12px}.hq-gem{font-size:18px;padding:0 9px 0 4px}.hq-gem svg{font-size:23px}.hq-town{padding-left:10px}.hq-tb .ic{font-size:22px}.hq-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.hq-br .hq-ib{width:44px}.hq-sh-t{font-size:18px}}
@media (max-height:640px){#hqUi{--hq-tab:56px}.hq-tb{height:46px}.hq-tb .ic{font-size:21px}.hq-sheet.cat{height:min(54%,460px)}}
@media (min-width:760px){.hq-sheet,.hq-pb,.hq-sb{left:50%;right:auto;width:720px;margin-left:-360px;border-width:3px 3px 0}.hq-tabs{left:50%;right:auto;width:560px;margin-left:-280px;border-width:3px 3px 0}}
/* room for the strip: the home screen tightens a little while it is there */
.wc-menu.hqm .wc-logo{width:min(calc(100% - 84px),660px,calc(22vh * 2.63))}
@media (max-height:900px) and (orientation:portrait){.wc-menu.hqm .mc-s{display:none}.wc-menu.hqm .mc-r{margin-top:5px}.wc-menu.hqm .wc-mode{min-height:clamp(118px,19vh,200px)}}
@media (max-height:700px) and (orientation:portrait){.wc-menu.hqm{gap:7px}.wc-menu.hqm .wc-logo{width:min(calc(100% - 120px),660px,calc(17vh * 2.63))}.wc-menu.hqm .mc-r{display:none}.wc-menu.hqm .wc-head{gap:6px}.wc-menu.hqm .wc-modes{gap:8px}.wc-menu.hqm .wc-mode{min-height:108px}.wc-menu.hqm .mc-ch{margin-top:5px}}
@media (prefers-reduced-motion:reduce){#hqUi *,#hqUi *::before,#hqUi *::after,#hqFx *,.hq-home,.hq-home *{animation-duration:.01ms~!;animation-iteration-count:1~!;transition-duration:.01ms~!}}
`;
  /* ---------- icons the headquarters needs (the same flat style as 11-icons.js) ---------- */
  Object.assign(ICS, {
    hammer: '<path d="M13.5 9.5l7.8 7.8a2 2 0 0 1-2.8 2.8l-7.8-7.8z" fill="#c98a5a"/><path d="M4 7l5-5 3 1 4 4-3 3-2-2-2 2-3-1z" fill="#aab2c0"/><path d="M9 2l3 1 4 4-1.5 1.5" fill="none" stroke="#6c7484" stroke-width="1.2"/>',
    paint: '<path d="M3 4h14v6H3z" fill="#ffc531"/><path d="M17 6h3v6h-9v3" fill="none" stroke="#cfd5df" stroke-width="2.2" stroke-linejoin="round"/><rect x="9" y="14" width="4" height="8" rx="1.4" fill="#c98a5a"/><path d="M3 10h14v1.5H3z" fill="#e0960f"/>',
    couch: '<path d="M4 10V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3" fill="#4da3ff"/><path d="M2 11a2 2 0 0 1 4 0v3h12v-3a2 2 0 0 1 4 0v6H2z" fill="#2f7fd8"/><path d="M4 17v3M20 17v3" stroke="#cfd5df" stroke-width="2.2" stroke-linecap="round"/>',
    bed: '<path d="M2 20V6M22 20v-5" stroke="#c98a5a" stroke-width="2.4" stroke-linecap="round"/><path d="M2 12h20v5H2z" fill="#4da3ff"/><rect x="4" y="9" width="6" height="4" rx="1.6" fill="#fff"/>',
    wrench: '<path d="M14.5 3a5 5 0 0 0-4.6 6.9L3 16.8 7.2 21l6.9-6.9A5 5 0 0 0 21 9.5l-3 3-3.5-1-1-3.5 3-3a5 5 0 0 0-2-.5z" fill="#cfd5df"/>',
    leaf: '<path d="M4 20C4 9 11 3 21 3c0 10-6 17-17 17z" fill="#5fb84a"/><path d="M4 20L15 9" stroke="#2f6a1a" stroke-width="1.6"/>',
    ball: '<circle cx="12" cy="12" r="10" fill="#ff8a3d"/><path d="M2 12h20M12 2v20M5 5c3 3 3 11 0 14M19 5c-3 3-3 11 0 14" fill="none" stroke="#14161c" stroke-width="1.4"/>',
    sun: '<circle cx="12" cy="12" r="5" fill="#ffc531"/><g stroke="#ffc531" stroke-width="2.2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></g>',
    wave: '<path d="M2 9c3-3 5 3 8 0s5 3 8 0 4 0 4 0M2 15c3-3 5 3 8 0s5 3 8 0 4 0 4 0" fill="none" stroke="#4da3ff" stroke-width="2.6" stroke-linecap="round"/>',
    heli: '<path d="M2 5h20" stroke="#cfd5df" stroke-width="2" stroke-linecap="round"/><path d="M12 5v3" stroke="#cfd5df" stroke-width="2"/><path d="M5 12a5 4 0 0 1 5-4h3a5 5 0 0 1 5 5v1H8a3 3 0 0 1-3-2z" fill="#3c9e48"/><path d="M18 12h4M8 18h10M10 14v4M16 14v4" stroke="#cfd5df" stroke-width="1.8" stroke-linecap="round"/><path d="M13 9h3l1.5 3H13z" fill="#bfe6ff"/>',
    shield: '<path d="M12 2l9 3.5V12c0 5-4 8.5-9 10-5-1.5-9-5-9-10V5.5z" fill="#4da3ff"/><path d="M12 2v20c5-1.5 9-5 9-10V5.5z" fill="#2f7fd8"/>',
    tree: '<path d="M12 2l7 9h-4l5 7H4l5-7H5z" fill="#3c9e48"/><rect x="10.5" y="18" width="3" height="4" fill="#8a5a26"/>',
    game: '<path d="M6 7h12a4 4 0 0 1 4 4l-1 6a2.5 2.5 0 0 1-4.4 1.2L15 16H9l-1.6 2.2A2.5 2.5 0 0 1 3 17l-1-6a4 4 0 0 1 4-4z" fill="#a35cff"/><path d="M7 10v4M5 12h4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="11" r="1.3" fill="#ffc531"/><circle cx="18" cy="13.4" r="1.3" fill="#4dfcff"/>',
    plank: '<path d="M2 8l14-5 6 3-14 5z" fill="#c98a5a"/><path d="M2 8v5l6 3v-5z" fill="#8a5a26"/><path d="M8 11v5l14-5V6z" fill="#b07a45"/><path d="M2 14l14-5 6 3-14 5z" fill="#c98a5a" opacity=".0"/>',
    scrap: '<path d="M3 15l5-9 6 2 4-3 3 8-6 6-7-1z" fill="#8f98a6"/><path d="M8 6l3 7 7 1M11 13l-3 7" fill="none" stroke="#5a606c" stroke-width="1.4"/><circle cx="16" cy="9" r="1.2" fill="#cfd5df"/>',
    brick: '<rect x="2" y="5" width="20" height="14" rx="1.5" fill="#b8b2a6"/><path d="M2 9.7h20M2 14.3h20M9 5v4.7M16 5v4.7M5.5 9.7v4.6M12.5 9.7v4.6M19 9.7v4.6M9 14.3V19M16 14.3V19" stroke="#7d776c" stroke-width="1.3"/>',
    glass: '<path d="M5 3h14l-2 18H7z" fill="#8fd8ff" opacity=".85"/><path d="M8 6l1 9" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path d="M5 3h14" stroke="#cfeeff" stroke-width="1.6"/>',
    chip: '<rect x="5" y="5" width="14" height="14" rx="2" fill="#2a7a45"/><rect x="9" y="9" width="6" height="6" rx="1" fill="#5fe08a"/><path d="M8 2v3M12 2v3M16 2v3M8 19v3M12 19v3M16 19v3M2 8h3M2 12h3M2 16h3M19 8h3M19 12h3M19 16h3" stroke="#cfd5df" stroke-width="1.6"/>',
    cloth: '<path d="M3 6c4-3 14-3 18 0v13c-4-3-14-3-18 0z" fill="#e0709a"/><path d="M3 10c4-3 14-3 18 0M3 14c4-3 14-3 18 0" fill="none" stroke="#b04a72" stroke-width="1.3"/>',
    mgear: '<path d="M10.3 1.5h3.4l.6 3 2 .9 2.6-1.7 2.4 2.4-1.7 2.6.9 2 3 .6v3.4l-3 .6-.9 2 1.7 2.6-2.4 2.4-2.6-1.7-2 .9-.6 3h-3.4l-.6-3-2-.9-2.6 1.7-2.4-2.4 1.7-2.6-.9-2-3-.6v-3.4l3-.6.9-2L3.7 6.2l2.4-2.4 2.6 1.7 2-.9z" fill="#ffb14a"/><circle cx="12" cy="12" r="3.6" fill="#7a4a10"/>',
    gem: '<path d="M6 3h12l4 6-10 12L2 9z" fill="#ff4d6d"/><path d="M2 9h20M8 3l4 18M16 3l-4 18M6 3l2 6M18 3l-2 6" fill="none" stroke="#a8203a" stroke-width="1.1"/>',
    rotate: '<path d="M19 12a7 7 0 1 1-2.1-5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M14 2.5l4 4.2-5 1.6z" fill="currentColor"/>',
    undo: '<path d="M9 5L4 10l5 5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 10h10a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
    redo: '<path d="M15 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 10H10a6 6 0 0 0 0 12h3" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
    move: '<path d="M12 2v20M2 12h20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M12 1l3.5 4h-7zM12 23l3.5-4h-7zM1 12l4-3.5v7zM23 12l-4-3.5v7z" fill="currentColor"/>',
    store: '<path d="M3 8l9-5 9 5v12H3z" fill="#d9a45a"/><path d="M8 13h8v7H8z" fill="#8a5a26"/><path d="M12 9v8M9 14l3 3 3-3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    snap: '<path d="M3 3h18v18H3z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18" stroke="currentColor" stroke-width="1.2" opacity=".7"/><rect x="9" y="9" width="6" height="6" fill="#ffc531"/>',
    plus: '<path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>',
    exit: '<path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M16 7l5 5-5 5M21 12H9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    hq: '<path d="M2 11l10-8 10 8v11H2z" fill="#ffc531"/><path d="M6 13h12v9H6z" fill="#3a3f4b"/><path d="M6 15.6h12M6 18.3h12" stroke="#6c7484" stroke-width="1.3"/><rect x="10" y="7" width="4" height="3" rx=".6" fill="#3a3f4b"/>',
    people: '<circle cx="8" cy="7" r="3.4" fill="#fff"/><path d="M1.5 20a6.5 6 0 0 1 13 0z" fill="#fff"/><circle cx="17" cy="8.5" r="2.8" fill="#cfd5df"/><path d="M13.5 20a5.5 5 0 0 1 9 0z" fill="#cfd5df"/>',
    dots: '<circle cx="5" cy="12" r="2.4" fill="currentColor"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/><circle cx="19" cy="12" r="2.4" fill="currentColor"/>',
    door: '<rect x="5" y="2" width="14" height="20" rx="1.5" fill="#c98a5a"/><rect x="7.5" y="4.5" width="9" height="7" rx=".8" fill="#8a5a26"/><circle cx="16" cy="13.5" r="1.3" fill="#ffc531"/>',
    window: '<rect x="3" y="3" width="18" height="18" rx="2" fill="#8fd8ff"/><path d="M12 3v18M3 12h18" stroke="#3a3f4b" stroke-width="2.2"/><path d="M6 6l3 3" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>',
    wall: '<rect x="2" y="3" width="20" height="18" rx="1.5" fill="#9a5a44"/><path d="M2 7.5h20M2 12h20M2 16.5h20M8 3v4.5M15 3v4.5M5 7.5V12M12 7.5V12M19 7.5V12M8 12v4.5M15 12v4.5M5 16.5V21M12 16.5V21M19 16.5V21" stroke="#6a3a2c" stroke-width="1.2"/>',
    floor: '<path d="M2 14l10-6 10 6-10 6z" fill="#b07a45"/><path d="M7 11l10 6M12 8l10 6M4.5 12.5l10 6" stroke="#7a4a20" stroke-width="1.1"/>',
    house: '<path d="M2 12l10-9 10 9" fill="none" stroke="#e8e4dc" stroke-width="2.2" stroke-linejoin="round"/><path d="M5 10.5V21h14V10.5L12 4.5z" fill="#9b5543"/><rect x="10" y="14" width="4" height="7" fill="#3a2c22"/><rect x="6.5" y="12" width="3" height="3" fill="#8fd8ff"/><rect x="14.5" y="12" width="3" height="3" fill="#8fd8ff"/>',
    lamp: '<path d="M7 3h10l3 8H4z" fill="#ffc531"/><path d="M12 11v9M8 21h8" stroke="#cfd5df" stroke-width="2.4" stroke-linecap="round"/><path d="M6 11h12" stroke="#e0960f" stroke-width="1.6"/>',
    eye: '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" fill="#fff"/><circle cx="12" cy="12" r="4" fill="#4da3ff"/><circle cx="12" cy="12" r="1.8" fill="#14161c"/>',
    talk: '<path d="M3 4h18v12H9l-5 4v-4H3z" fill="#fff"/><path d="M7 8.5h10M7 12h6" stroke="#4da3ff" stroke-width="2" stroke-linecap="round"/>',
    key: '<circle cx="7" cy="12" r="5" fill="#ffc531"/><circle cx="7" cy="12" r="2" fill="#14161c"/><path d="M11.5 12H22M18 12v4M21 12v3" stroke="#ffc531" stroke-width="2.6" stroke-linecap="round"/>',
    flame: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" fill="#ff7a1a"/><path d="M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-1.5 1-2.5 1.6-3 .2 1 .8 1.5 1.4 1.5-.4-1.5-.4-2.5 0-3.5z" fill="#ffd23f"/>',
    heart: '<path d="M12 21C5 15.5 2 12.5 2 8.5A5 5 0 0 1 12 6a5 5 0 0 1 10 2.5c0 4-3 7-10 12.5z" fill="#ff4d6d"/>',
    boot: '<path d="M6 2h7v10l7 3c1.5.6 2 1.6 2 3v2H3V4a2 2 0 0 1 2-2z" fill="#8a5a26"/><path d="M3 20h19" stroke="#3a2c22" stroke-width="2.4"/><path d="M6 7h7" stroke="#c98a5a" stroke-width="1.6"/>',
    medal: '<path d="M7 2h4l1 6-4 1zM17 2h-4l-1 6 4 1z" fill="#4da3ff"/><circle cx="12" cy="15" r="7" fill="#ffc531"/><path d="M12 11l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.5-2.5 1.5.6-2.8-2.1-1.9 2.8-.3z" fill="#e0960f"/>',
    // the Red Gem: the headquarters' own currency (a cut ruby with a bright facet and a glint)
    rgem: '<path d="M7 2.5h10l5 6.5-10 13L2 9z" fill="#e0233a"/><path d="M2 9h20L12 22z" fill="#b0122a"/><path d="M7 2.5L9.5 9h5L17 2.5z" fill="#ff5a6c"/><path d="M2 9h7.5L12 22z" fill="#ff3b4e"/><path d="M9.5 9h5L12 22z" fill="#ff7684"/><path d="M7 2.5h10l5 6.5-10 13L2 9z" fill="none" stroke="#5a0614" stroke-width="1.3" stroke-linejoin="round"/><path d="M5 5.5l1.2-1.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>',
    home: '<path d="M2 11.5L12 3l10 8.5" fill="none" stroke="#e8e2d6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 10v11h14V10l-7-5.6z" fill="#e8b45a"/><path d="M10 21v-6h4v6" fill="#8a5a26"/><rect x="6.5" y="12" width="3" height="3" fill="#8fd8ff"/><rect x="14.5" y="12" width="3" height="3" fill="#8fd8ff"/>',
    road: '<path d="M8 2h8l5 20H3z" fill="#4a4f5a"/><path d="M12 3.5v3M12 10v3.5M12 17v4" stroke="#ffc531" stroke-width="1.8" stroke-linecap="round"/><path d="M8 2L3 22M16 2l5 20" stroke="#cfd5df" stroke-width="1.4"/>',
    search: '<circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z" fill="#cfd5df"/><circle cx="12" cy="13" r="4.6" fill="#3a3f4b"/><circle cx="12" cy="13" r="2.6" fill="#4da3ff"/><rect x="17" y="9" width="2.4" height="1.6" fill="#ff5a4a"/>',
    land: '<path d="M2 17l5-3 5 3 5-3 5 3v4H2z" fill="#6ab04c"/><path d="M2 17l5-3 5 3 5-3 5 3" fill="none" stroke="#3a6b2a" stroke-width="1.4"/><path d="M5 3h14v8H5z" fill="none" stroke="#ffc531" stroke-width="2" stroke-dasharray="3 2"/><path d="M12 5v4M10 7h4" stroke="#ffc531" stroke-width="2" stroke-linecap="round"/>',
    manage: '<rect x="4" y="3" width="16" height="19" rx="2" fill="#cfd5df"/><rect x="8" y="1.5" width="8" height="4" rx="1.2" fill="#6c7484"/><path d="M7.5 10l1.5 1.5L12 8.5M7.5 16l1.5 1.5L12 14.5" fill="none" stroke="#3c9e48" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 10.5h3M14 16.5h3" stroke="#6c7484" stroke-width="2" stroke-linecap="round"/>',
    show: '<path d="M12 2l2.7 6.2 6.8.6-5.2 4.5 1.6 6.6L12 16.4l-5.9 3.5 1.6-6.6-5.2-4.5 6.8-.6z" fill="#ffc531"/><path d="M12 6.5v6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2" fill="#4da3ff"/><path d="M5 16H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M14.5 11.5v6M11.5 14.5h6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
    info: '<circle cx="12" cy="12" r="10" fill="#4da3ff"/><rect x="10.7" y="10" width="2.6" height="8" rx="1.2" fill="#fff"/><circle cx="12" cy="6.8" r="1.7" fill="#fff"/>',
    up: '<path d="M5 15l7-7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
    down: '<path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
    walk: '<circle cx="13" cy="4" r="2.4" fill="#fff"/><path d="M12 8l-3 5 3 2-1 7M12 8l3 4 3 1M9 13l-4 1M12 15l4 3 1 4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    top: '<path d="M12 2l9 5v10l-9 5-9-5V7z" fill="#6ab04c"/><path d="M12 2l9 5-9 5-9-5z" fill="#8fd068"/><path d="M12 12v10" stroke="#3a6b2a" stroke-width="1.4"/><rect x="9.5" y="5" width="5" height="4" fill="#e8b45a" transform="rotate(45 12 7)"/>',
    orbit: '<ellipse cx="12" cy="14" rx="10" ry="4.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 13V8l4-3 4 3v5z" fill="#e8b45a"/><path d="M19 10.5l3 3.5-4.4.6z" fill="currentColor"/>',
    film: '<rect x="2" y="5" width="15" height="14" rx="2" fill="#cfd5df"/><path d="M17 10l5-3v10l-5-3z" fill="#cfd5df"/><circle cx="6.5" cy="9.5" r="2" fill="#3a3f4b"/><circle cx="12" cy="9.5" r="2" fill="#3a3f4b"/>',
    hide: '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" fill="#6c7484"/><circle cx="12" cy="12" r="3.6" fill="#3a3f4b"/><path d="M3 21L21 3" stroke="#ff4a3d" stroke-width="2.6" stroke-linecap="round"/>',
    share: '<circle cx="18" cy="5" r="3" fill="#4da3ff"/><circle cx="6" cy="12" r="3" fill="#4da3ff"/><circle cx="18" cy="19" r="3" fill="#4da3ff"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4" stroke="currentColor" stroke-width="2"/>',
    dl: '<path d="M12 3v12M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 17v3h16v-3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    layers: '<path d="M12 3l10 5-10 5L2 8z" fill="#ffc531"/><path d="M2 12l10 5 10-5M2 16l10 5 10-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    arrowUp: '<path d="M12 3l8 9h-5v9H9v-9H4z" fill="currentColor" stroke="#0e1014" stroke-width="1.6" stroke-linejoin="round"/>',
  });

  /* ---------- state ---------- */
  const HQU = {
    el: null, fx: null, tab: null, msub: 'res', ssub: 'cam', cat: { build: 'walls', decorate: 'barr' }, isub: {}, q: '', own: false,
    prompt: null, dlg: null, busy: false, evts: false, hide: false, story: 0, garSel: null, misF: 'mission', raf: 0, introK: '', ban: null, io: null,
    g: null, pm: 'new', sel: null, ok: null, colOpen: false, his: [], red: [], ptr: new Map(), drag: null, gest: null, pinch: null, gv: 0, gpend: 0, gbump: 0,
    show: false, shot: null, last: 0, pick: false, pickN: 0, buying: false, upBusy: false, def: false, defK: '', defT: 0, defDone: null,
  };
  const HQU_TABS = [['build', 'hammer', 'BUILD'], ['decorate', 'paint', 'DECORATE'], ['expand', 'land', 'EXPAND'], ['manage', 'manage', 'MANAGE'], ['showcase', 'show', 'SHOWCASE']];
  const HQU_VW = { land: 'Outside your land', overlap: 'Something is in the way', support: 'Needs support underneath', wall: 'Needs a wall to hang on', story: 'Only on the ground floor', locked: 'Locked', gems: 'Not enough Red Gems', busy: 'One moment…', stage: 'Fortress stage too low', max: 'Limit reached', heli: 'Max 4 helicopters', defence: 'Not during a defence', path: 'Blocks the way in' };
  const hquVW = w => HQU_VW[w] || (w ? String(w).charAt(0).toUpperCase() + String(w).slice(1) : 'Does not fit here');
  const hquE = id => document.getElementById(id);
  const hquRed = () => typeof reduced === 'function' ? reduced() : false;
  const hquTry = (f, d) => { try { return f(); } catch (e) { console.error('[HQ UI]', e); return d; } };
  const HQU_SRC = { city: 'City run', cache: 'City cache', intro: 'Your plot', mission: 'Mission', hq: 'HQ mission', challenge: 'Challenge', weekly: 'Weekly challenge', level: 'Level up', achievement: 'Achievement', collectible: 'Collectible', secret: 'Secret', record: 'Personal best', district: 'New district', season: 'Seasonal challenge', garden: 'Harvest', rank: 'Prestige rank' };
  const hquSrcName = s => HQU_SRC[s] || (typeof HQ_GEMSRC !== 'undefined' && HQ_GEMSRC[s]) || hquCap(String(s).replace(/[_-]+/g, ' '));
  const hquCap = s => s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : '';
  // the other parts' functions, looked up once (they may be missing while a part is rewritten): hquX(name, ...args) calls one safely
  const hquFN = () => HQU.fn || (HQU.fn = {
    hqS: typeof hqS === 'function' && hqS, hqItem: typeof hqItem === 'function' && hqItem, hqItems: typeof hqItems === 'function' && hqItems, hqGems: typeof hqGems === 'function' && hqGems,
    hqPrice: typeof hqPrice === 'function' && hqPrice, hqLocked: typeof hqLocked === 'function' && hqLocked, hqCanBuy: typeof hqCanBuy === 'function' && hqCanBuy, hqBuy: typeof hqBuy === 'function' && hqBuy,
    hqOwned: typeof hqOwned === 'function' && hqOwned, hqStored: typeof hqStored === 'function' && hqStored, hqPlacedN: typeof hqPlacedN === 'function' && hqPlacedN, hqLand: typeof hqLand === 'function' && hqLand,
    hqExpandInfo: typeof hqExpandInfo === 'function' && hqExpandInfo, hqExpand: typeof hqExpand === 'function' && hqExpand, hqValid: typeof hqValid === 'function' && hqValid, hqPlace: typeof hqPlace === 'function' && hqPlace,
    hqMove: typeof hqMove === 'function' && hqMove, hqStore: typeof hqStore === 'function' && hqStore, hqSell: typeof hqSell === 'function' && hqSell, hqSellPrice: typeof hqSellPrice === 'function' && hqSellPrice, hqRecolor: typeof hqRecolor === 'function' && hqRecolor, hqObj: typeof hqObj === 'function' && hqObj,
    hqPrestige: typeof hqPrestige === 'function' && hqPrestige, hqMissions: typeof hqMissions === 'function' && hqMissions, hqClaim: typeof hqClaim === 'function' && hqClaim, hqIntro: typeof hqIntro === 'function' && hqIntro,
    hqResidents: typeof hqResidents === 'function' && hqResidents, hqResidentPool: typeof hqResidentPool === 'function' && hqResidentPool, hqCapacity: typeof hqCapacity === 'function' && hqCapacity,
    hqFacilities: typeof hqFacilities === 'function' && hqFacilities, hqSet: typeof hqSet === 'function' && hqSet, hqTownName: typeof hqTownName === 'function' && hqTownName, hqStats: typeof hqStats === 'function' && hqStats,
    hqTrack: typeof hqTrack === 'function' && hqTrack, hqClose: typeof hqClose === 'function' && hqClose, hqDriveOut: typeof hqDriveOut === 'function' && hqDriveOut, hqTrophies: typeof hqTrophies === 'function' && hqTrophies,
    hqFocus: typeof hqFocus === 'function' && hqFocus, hqCamMode: typeof hqCamMode === 'function' && hqCamMode, hqCamGesture: typeof hqCamGesture === 'function' && hqCamGesture, hqSetPreview: typeof hqSetPreview === 'function' && hqSetPreview,
    hqHighlight: typeof hqHighlight === 'function' && hqHighlight, hqShowExpand: typeof hqShowExpand === 'function' && hqShowExpand, hqSetTime: typeof hqSetTime === 'function' && hqSetTime, hqShot: typeof hqShot === 'function' && hqShot,
    hqStoryView: typeof hqStoryView === 'function' && hqStoryView, hqPick: typeof hqPick === 'function' && hqPick, hqScreenOf: typeof hqScreenOf === 'function' && hqScreenOf, hqWorldPointer: typeof hqWorldPointer === 'function' && hqWorldPointer,
    hqTalk: typeof hqTalk === 'function' && hqTalk, hqUse: typeof hqUse === 'function' && hqUse, hqUseLabel: typeof hqUseLabel === 'function' && hqUseLabel, hqActivity: typeof hqActivity === 'function' && hqActivity,
    hqLifePeople: typeof hqLifePeople === 'function' && hqLifePeople, hqIntroNext: typeof hqIntroNext === 'function' && hqIntroNext, hqShowNext: typeof hqShowNext === 'function' && hqShowNext, hqSnap: typeof hqSnap === 'function' && hqSnap, hqRebuild: typeof hqRebuild === 'function' && hqRebuild, hqModel: typeof hqModel === 'function' && hqModel, hqSeason: typeof hqSeason === 'function' && hqSeason,
    // the fortress (A: economy, C: defence events); any of them may be missing while a part is rewritten
    hqUpgrade: typeof hqUpgrade === 'function' && hqUpgrade, hqUpInfo: typeof hqUpInfo === 'function' && hqUpInfo, hqFortStage: typeof hqFortStage === 'function' && hqFortStage, hqDefCool: typeof hqDefCool === 'function' && hqDefCool,
    hqDefStart: typeof hqDefStart === 'function' && hqDefStart, hqDefStop: typeof hqDefStop === 'function' && hqDefStop, hqDefState: typeof hqDefState === 'function' && hqDefState, hqFortItems: typeof hqFortItems === 'function' && hqFortItems, hqSave: typeof hqSave === 'function' && hqSave,
  });
  const hquHas = n => !!hquFN()[n];
  function hquX(n, ...a) { const f = hquFN()[n]; if (!f) return undefined; try { return f(...a); } catch (e) { console.error('[HQ UI] ' + n, e); return undefined; } }
  const hquSv = () => hquX('hqS') || (typeof S !== 'undefined' && S && S.hq) || null;
  const hquSetv = () => (hquSv() || {}).set || {};
  const hquGemN = () => { const n = hquX('hqGems'); return typeof n === 'number' ? n : (hquSv() || {}).gems || 0; };
  const hquIt = id => hquX('hqItem', id) || (typeof HQ_IBY !== 'undefined' && HQ_IBY && HQ_IBY[id]) || (typeof HQ_ITEMS_NEW !== 'undefined' ? HQ_ITEMS_NEW.find(q => q.id === id) : null) || null;
  const hquAll = () => (typeof HQ_ITEMS !== 'undefined' && HQ_ITEMS && HQ_ITEMS.length ? HQ_ITEMS : typeof HQ_ITEMS_NEW !== 'undefined' ? HQ_ITEMS_NEW : []);
  const hquItemsOf = (cat, sub) => { const L = hquX('hqItems', cat, sub); return Array.isArray(L) ? L : hquAll().filter(q => q.cat === cat && (!sub || q.sub === sub)); };
  const hquPriceOf = id => { const p = hquX('hqPrice', id); if (typeof p === 'number') return p; const it = hquIt(id); return it ? it.gem || 0 : 0; };
  const hquOwnN = id => { const n = hquX('hqOwned', id); return typeof n === 'number' ? n : ((hquSv() || {}).own || {})[id] || 0; };
  const hquStoN = id => { const n = hquX('hqStored', id); return typeof n === 'number' ? n : 0; };
  const hquPlN = id => { const n = hquX('hqPlacedN', id); return typeof n === 'number' ? n : (((hquSv() || {}).placed) || []).filter(o => o.id === id).length; };
  const hquLockOf = id => hquX('hqLocked', id) || null;
  const hquObjOf = u => u === null || u === undefined ? null : hquX('hqObj', u) || (((hquSv() || {}).placed) || []).find(o => o.u === u) || null;
  const hquRar = r => { const L = typeof HQ_RAR !== 'undefined' ? HQ_RAR : []; return L[cl(r | 0, 0, Math.max(0, L.length - 1))] || { n: 'Common', c: '#b9c0cc' }; };
  const hquCatOf = id => (typeof HQ_ICATS !== 'undefined' ? HQ_ICATS : []).find(c => c.id === id) || null;
  const hquGrid = () => hquSetv().grid !== false;
  const hquSfxOn = () => hquSetv().sfx !== false;
  const hquLandOf = l => hquX('hqLand', l) || (typeof HQ_LAND !== 'undefined' ? HQ_LAND[cl((l || (hquSv() || {}).land || 1) - 1, 0, HQ_LAND.length - 1)] : null);
  const hquGemsTxt = n => fmt(Math.max(0, Math.round(n)));
  const hquGI = () => IC('rgem');
  const hquMisL = f => { const L = hquX('hqMissions', f); return Array.isArray(L) ? L : []; };
  const hquMisReady = () => hquMisL().filter(m => m.done && !m.got).length;
  const hquGroundOnly = it => !!it && (!!it.fort || hquFortCat() || it.cat === 'buildings' || it.cat === 'vehicles' || it.cat === 'property' || !!it.bp);
  // the fortress catalog is in (HQ_ICATS has walls): no stories, fortress words
  const hquFortCat = () => typeof HQ_ICATS !== 'undefined' && HQ_ICATS.some(c => c.id === 'walls');
  const hquSave = () => { if (hquHas('hqSave')) hquX('hqSave'); else hquPersist(); };
  // fortress stages: { i, n, score, need, next } from CORE, or a stand-in from the save
  const hquStages = () => typeof HQ_STAGES !== 'undefined' && Array.isArray(HQ_STAGES) ? HQ_STAGES : [];
  const hquStN = i => { const L = hquStages(); return L[i] ? L[i].n : 'Stage ' + ((i | 0) + 1); };
  function hquStage() { const h = hquSv(), F = h ? hquX('hqFortStage', h) : null; if (F && typeof F.i === 'number') return F; const i = h && h.stage | 0 || 0; return { i, n: hquStN(i), score: 0, need: null, next: null, none: !hquStages().length }; }
  const hquStageI = () => hquStage().i | 0;
  // a list of [label, value] for a card / the info: defences and helis range/damage/rate, walls and gates HP, homes
  function hquStatsOf(it) {
    if (!it) return []; const d = it.def, f1 = v => { v = +v || 0; return Math.abs(v - Math.round(v)) < .05 ? String(Math.round(v)) : v.toFixed(1); };
    if (d) return [['RANGE', f1(d.range)], ['DMG', f1(d.dmg)], ['RATE', f1(d.rate) + '/s']];
    if (it.whp) return [['HP', fmt(it.whp)]];
    if (it.cap) return [['HOUSES', String(it.cap)]];
    return [];
  }
  // T1-T5 for walls and gates, L1-L3 for defences and helicopters
  const hquTierOf = it => !it ? '' : (it.fort === 'wall' || it.fort === 'gate') && it.tier ? 'T' + it.tier : (it.fort === 'def' || it.fort === 'heli') ? 'L' + (it.lv || 1) : '';
  // what an upgrade of this id would be: { it, nit (next item), next (id), cost, stage, max, chain }
  function hquUpInf(id) {
    const it = hquIt(id); if (!it) return null; const U = hquX('hqUpInfo', id) || null;
    let next = U && U.next !== undefined ? U.next : it.upTo; if (next && typeof next === 'object') next = next.id;
    const nit = next ? hquIt(next) : null, chain = !!(it.chain || it.upTo || nit);
    const cost = U && typeof U.cost === 'number' ? U.cost : it.upGem || (nit ? Math.max(1, (nit.gem || 0) - (it.gem || 0)) : 0);
    const stage = U && typeof U.stage === 'number' ? U.stage : nit ? nit.stage | 0 : 0;
    return { it, nit, next: nit ? nit.id : null, cost, stage, max: !nit || !!(U && U.max), chain };
  }
  const hquNextLbl = (it, nit) => nit ? (nit.fort === 'wall' || nit.fort === 'gate') && nit.tier ? 'T' + nit.tier : nit.lv ? 'L' + nit.lv : nit.tier ? 'T' + nit.tier : 'NEXT' : '';
  // milliseconds as "3h 12m"
  const hquDur = ms => { const m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60); return h ? h + 'h ' + (m % 60) + 'm' : m + 'm'; };
  const hquPersist = () => { try { typeof persist === 'function' && persist(); } catch (e) {} };

  /* ---------- 3D thumbnails of the catalog (rendered with the game's renderer into a small target, cached, a few per frame) ---------- */
  const HQUP = { pics: new Map(), q: [], on: false, rt: null, sc: null, cam: null, buf: null, fail: false };
  const HQUP_N = 144;
  const hqupOk = () => !HQUP.fail && hquHas('hqModel') && typeof X !== 'undefined' && !!X && !!X.renderer && !!window.THREE;
  function hqupSetup() {
    HQUP.rt = new THREE.WebGLRenderTarget(HQUP_N, HQUP_N, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false });
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x7d7468, .62));
    const k = new THREE.DirectionalLight(0xfff2dc, .6); k.position.set(-.5, 1, .8); sc.add(k);
    const r2 = new THREE.DirectionalLight(0xcfe0ff, .25); r2.position.set(.9, .3, -.6); sc.add(r2);
    HQUP.sc = sc; HQUP.cam = new THREE.PerspectiveCamera(28, 1, 1, 9000); HQUP.buf = new Uint8Array(HQUP_N * HQUP_N * 4);
  }
  // one picture (a canvas) of a catalog id in colour c, seen from 3/4 above
  function hqupMake(id, c) {
    if (!HQUP.rt) hqupSetup();
    const m = hquX('hqModel', id, 0, c || 0); if (!m) return null;
    const grp = new THREE.Group(), N = HQUP_N; grp.add(m); grp.rotation.y = -.62; grp.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(grp); if (box.isEmpty()) return null;
    const cen = box.getCenter(new THREE.Vector3()), rad = Math.max(6, box.getBoundingSphere(new THREE.Sphere()).radius);
    const cam = HQUP.cam, dist = rad / Math.sin(THREE.MathUtils.degToRad(14)) * 1.04, dir = new THREE.Vector3(0, .62, 1).normalize();
    cam.position.copy(cen).addScaledVector(dir, dist); cam.near = dist * .2; cam.far = dist * 3; cam.updateProjectionMatrix(); cam.lookAt(cen);
    HQUP.sc.add(grp);
    const r = X.renderer, oRT = r.getRenderTarget(), oC = r.getClearColor(new THREE.Color()), oA = r.getClearAlpha();
    try { r.setRenderTarget(HQUP.rt); r.setClearColor(0x000000, 0); r.clear(true, true, false); r.render(HQUP.sc, cam); r.readRenderTargetPixels(HQUP.rt, 0, 0, N, N, HQUP.buf); }
    finally { r.setRenderTarget(oRT); r.setClearColor(oC, oA); HQUP.sc.remove(grp); }
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), img = g.createImageData(N, N), row = N * 4;
    for (let y = 0; y < N; y++) img.data.set(HQUP.buf.subarray((N - 1 - y) * row, (N - y) * row), y * row);
    g.putImageData(img, 0, 0); return cv;
  }
  const hqupKey = el => el.dataset.th + '#' + (el.dataset.c || 0);
  function hqupPut(el, pic) { if (!el || el.dataset.ok) return; const c = document.createElement('canvas'); c.width = c.height = HQUP_N; c.getContext('2d').drawImage(pic, 0, 0); el.textContent = ''; el.appendChild(c); el.dataset.ok = 1; }
  // ask for a holder's picture: from the cache now, or queued (built a few per frame)
  function hqupWant(el) {
    if (!el || el.dataset.ok || !hqupOk()) return; const k = hqupKey(el), p = HQUP.pics.get(k);
    if (p) { hqupPut(el, p); return; } if (!HQUP.q.includes(k)) HQUP.q.push(k);
    if (!HQUP.on) { HQUP.on = true; requestAnimationFrame(hqupPump); }
  }
  // holders in a scrolling list: only those scrolled into view (IntersectionObserver), the rest when they come in
  function hqupLazy(root, scroller) {
    if (HQU.io) { HQU.io.disconnect(); HQU.io = null; } if (!root) return;
    const L = root.querySelectorAll('[data-th]'); if (!L.length) return;
    if (typeof IntersectionObserver !== 'function' || !scroller) { L.forEach(hqupWant); return; }
    HQU.io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { hqupWant(e.target); HQU.io && HQU.io.unobserve(e.target); } }, { root: scroller, rootMargin: '120px 0px' });
    L.forEach(el => { const p = HQUP.pics.get(hqupKey(el)); if (p) hqupPut(el, p); else HQU.io.observe(el); });
  }
  function hqupPump() {
    const t0 = performance.now();
    while (HQUP.q.length && performance.now() - t0 < 8) {
      const k = HQUP.q.shift(), i = k.lastIndexOf('#'), id = k.slice(0, i), c = +k.slice(i + 1) || 0; let pic = null;
      try { pic = hqupMake(id, c); } catch (e) { console.error('[HQ UI] picture failed', id, e); HQUP.fail = HQUP.fail || !window.THREE; }
      if (!pic) continue; HQUP.pics.set(k, pic);
      if (HQUP.pics.size > 420) HQUP.pics.delete(HQUP.pics.keys().next().value);   // a cap on memory: the oldest go first
      for (const el of document.querySelectorAll(`[data-th="${CSS.escape(id)}"]`)) if (!el.dataset.ok && (+el.dataset.c || 0) === c) hqupPut(el, pic);
    }
    if (HQUP.q.length && HQ.on) requestAnimationFrame(hqupPump); else { HQUP.on = false; if (!HQ.on) HQUP.q.length = 0; }
  }
  const hquTh = (id, c, ic) => `<span class="th" data-th="${esc(id)}" data-c="${c | 0}">${IC(ic || 'box')}</span>`;

  /* ---------- pictures: the home strip's little lot, residents' faces, trophies ---------- */
  function hquLotArt(l) {
    const k = cl((l || 1) - 1, 0, 9) / 9, g = Math.round(90 + k * 60), b = 6 + Math.round(k * 5);
    let h = `<svg viewBox="0 0 60 44" aria-hidden="true"><rect width="60" height="44" fill="#3c5a78"/><rect y="30" width="60" height="14" fill="rgb(70,${g},60)"/>`;
    for (let i = 0; i < b; i++) { const x = 4 + i * (52 / b), hh = 6 + ((i * 7 + l * 3) % 10) * (0.5 + k); h += `<rect x="${x.toFixed(1)}" y="${(31 - hh).toFixed(1)}" width="${(46 / b).toFixed(1)}" height="${hh.toFixed(1)}" fill="${i % 3 ? '#8a6a4a' : '#9aa3ad'}" stroke="#14161c" stroke-width=".8"/>`; }
    return h + '<path d="M0 30h60" stroke="#14161c" stroke-width="1.2"/></svg>';
  }
  function hquFace(L) {
    L = L || {}; const skin = L.skin || '#d9a27a', hair = L.hair || '#3a2c22', top = L.top || '#4da3ff', st = 'stroke="#14161c" stroke-width="2"', hst = L.hairStyle || 'short';
    const hs = hst === 'long' ? `<path d="M15 26c0-12 7-17 15-17s15 5 15 17v14h-5V26H20v14h-5z" fill="${hair}" ${st}/>` : hst === 'bald' ? '' : hst === 'mohawk' ? `<path d="M27 6h6v12h-6z" fill="${hair}" ${st}/>` : `<path d="M17 24c0-10 6-15 13-15s13 5 13 15c-4-4-9-5-13-5s-9 1-13 5z" fill="${hair}" ${st}/>`;
    const hat = L.hat ? `<path d="M16 18c2-7 8-10 14-10s12 3 14 10z" fill="${L.hat}" ${st}/><path d="M14 18h32" stroke="#14161c" stroke-width="3"/>` : '';
    return `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M8 62c0-12 10-19 22-19s22 7 22 19z" fill="${top}" ${st}/><rect x="26" y="36" width="8" height="8" fill="${skin}" ${st}/><ellipse cx="30" cy="27" rx="12" ry="13" fill="${skin}" ${st}/>${hs}${hat}<circle cx="25.5" cy="28" r="1.6" fill="#14161c"/><circle cx="34.5" cy="28" r="1.6" fill="#14161c"/><path d="M26 34q4 3 8 0" fill="none" stroke="#14161c" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  }
  const HQU_TRO_IC = { cup: 'trophy', skull: 'skull', car: 'car', wave: 'wave', star: 'star', key: 'key', medal: 'medal', gem: 'gem', crown: 'crown', building: 'city', wrench: 'wrench', flame: 'flame', heart: 'heart', target: 'target', book: 'book', boot: 'boot' };
  function hquTroSvg(tr) {
    const c = ['#d98a4a', '#cfd5df', '#ffc531', '#8fe8ff'][cl(tr.tier | 0, 0, 3)], ic = ICS[HQU_TRO_IC[tr.kind] || 'trophy'] || ICS.trophy;
    return `<svg viewBox="0 0 60 60" width="56" height="56" aria-hidden="true"><path d="M14 8h32v12a16 16 0 0 1-32 0z" fill="${c}" stroke="#14161c" stroke-width="2.6"/><path d="M14 12H7a7 7 0 0 0 9 9M46 12h7a7 7 0 0 1-9 9" fill="none" stroke="#14161c" stroke-width="2.6"/><path d="M26 35h8v8h-8z" fill="${c}" stroke="#14161c" stroke-width="2.2"/><rect x="17" y="43" width="26" height="10" rx="2" fill="#3a3f4b" stroke="#14161c" stroke-width="2.6"/><g transform="translate(21.5 11) scale(.71)">${ic}</g></svg>`;
  }
  function hquCarCanvases(root) {
    for (const c of root.querySelectorAll('canvas[data-car]')) { const g = c.getContext('2d'), s = c.width / 200, id = c.dataset.car, d = typeof CARS !== 'undefined' && CARS[id]; if (!d || typeof carIcon !== 'function') continue; if (typeof car3dDraw === 'function' && hquTry(() => car3dDraw(c, id, c.dataset.paint || undefined))) continue; g.setTransform(s, 0, 0, s, 0, 0); g.translate(100, 56); g.rotate(-.12); hquTry(() => carIcon(g, id, 0, 0, Math.min(2.2, 150 / (d.len || 60)), c.dataset.paint || undefined)); }
  }

  /* ---------- the home screen strip ---------- */
  function hqHomeBtn() {
    const slot = hquE('hqHomeSlot'); if (!slot || typeof S === 'undefined' || !S) return;
    hquCss(); const mn = slot.closest('.wc-menu');
    if (typeof hqOpen !== 'function') { slot.innerHTML = ''; return; }
    if (mn) mn.classList.add('hqm');
    const h = hquSv() || {}, l = h.land || 1, ld = hquLandOf(l) || { n: 'Empty Plot' }, I = hquX('hqIntro'), bd = hquMisReady() + (I && !I.done ? 1 : 0);
    const name = h.name || 'My Hideout';
    slot.innerHTML = `<button class="hq-home${bd ? ' ready' : ''}" id="hqHomeB" aria-label="Headquarters: ${esc(name)}"><span class="ha">${hquLotArt(l)}</span><span class="ht"><b>${esc(name).toUpperCase()}</b><i>${hquGI()}<b style="font:400 13px/1 var(--u-fh);color:#fff;-webkit-text-stroke:0">${hquGemsTxt(hquGemN())}</b> · ${esc(hquStages().length ? hquStage().n || ld.n : ld.n)}</i></span><span class="hg">${I && !I.done ? 'START' : 'ENTER'} ${IC('chevR')}</span>${bd ? `<span class="u-bd">${bd}</span>` : ''}</button>`;
    hquE('hqHomeB').onclick = e => { e.stopPropagation(); K.audio && K.audio(); hquTry(() => hqOpen()); };
  }
  function hquCss() { if (hquE('hqCss')) return; const st = document.createElement('style'); st.id = 'hqCss'; st.textContent = HQU_CSS.replace(/~(.)/g, (q, k) => HQU_CSSK[k] || q); document.head.appendChild(st); }

  /* ---------- the overlay ---------- */
  function hquBuild() {
    if (HQU.el) return; hquCss();
    const el = document.createElement('div'); el.id = 'hqUi'; el.className = 'u-ui'; el.hidden = true;
    el.innerHTML = `<div class="hq-top" id="hqTop"><button class="hq-ib" data-a="exit" aria-label="Leave the headquarters">${IC('close')}</button><button class="hq-town hq-pan" data-a="stage" id="hqTown"></button><button class="hq-def" id="hqDef" data-a="defopen" aria-label="Defend the fortress">${IC('shield')}<span>DEFEND</span></button><button class="hq-gem" id="hqGem" data-a="gems" aria-label="Red Gems">${hquGI()}<b>0</b></button></div>
      <div class="hq-intro hq-pan hq-hide" id="hqIntro"></div>
      <div class="hq-dhud hq-pan hq-hide" id="hqDH"></div>
      <div class="hq-rail hq-hide" id="hqRail"></div>
      <div class="hq-arrow hq-hide" id="hqArrow">${IC('down')}</div>
      <div class="hq-toasts" id="hqToasts"></div>
      <button class="hq-prompt hq-hide" id="hqPrompt" data-a="prompt"></button>
      <div class="hq-sheet hq-pan hq-hide" id="hqSheet"></div>
      <div class="hq-pb hq-pan hq-hide" id="hqPB"></div>
      <div class="hq-sb hq-pan hq-hide" id="hqSB"></div>
      <div class="hq-sb hq-pk hq-pan hq-hide" id="hqPK"></div>
      <div class="hq-tabs hq-pan" id="hqTabs" role="tablist"></div>
      <div class="hq-ban hq-hide" id="hqBan"></div>
      <div class="hq-dlg hq-hide" id="hqDlg"></div>`;
    document.body.appendChild(el); HQU.el = el;
    el.addEventListener('click', hquClick);
    el.addEventListener('input', hquInput);
    el.addEventListener('change', hquChange);
    // a menu that covered the headquarters (the garage's paint shop, the car dealer) went away: freshen up
    new MutationObserver(() => { document.body.classList.toggle('hq-on', !el.hidden && HQ.on); document.body.classList.toggle('hq-in', !!HQ.on); if (!el.hidden && HQ.on) { hquTop(); hquRender(); hqNotePos(); } }).observe(el, { attributes: true, attributeFilter: ['hidden'] });
    addEventListener('resize', () => { if (HQ.on) { hqNotePos(); if (HQU.g) hquCheck(); } });
    addEventListener('keydown', hquKey, true);
    addEventListener('wheel', e => { if (!HQ.on || el.hidden || !e.target || e.target.tagName !== 'CANVAS') return; hquX('hqCamGesture', { zoom: e.deltaY > 0 ? 1 / 1.12 : 1.12 }); }, { passive: true });
    addEventListener('keydown', e => { const t = e.target; if (t && t.id === 'hqName' && e.key === 'Enter') { e.preventDefault(); hquName(); } else if (t && t.id === 'hqQ' && e.key === 'Enter') t.blur(); });
    addEventListener('contextmenu', e => { if (HQ.on && e.target && e.target.tagName === 'CANVAS') e.preventDefault(); });
  }
  function hquKey(e) {
    if (!HQ.on || !HQU.el || HQU.el.hidden) return;
    if (typeof metaEl !== 'undefined' && metaEl && !metaEl.hidden) return;
    const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
    if (e.code === 'Escape') { if (document.getElementById('hqlPan')) return; e.stopPropagation(); if (typing) t.blur(); hquBack(); return; }
    if (typing) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? hquRedo() : hquUndo(); return; }
    if (ctrl && e.code === 'KeyY') { e.preventDefault(); hquRedo(); return; }
    if (e.code === 'KeyR' && (HQU.g || HQU.sel !== null)) { HQU.g ? hquRotate() : hquSelRotate(); return; }
    if (e.code === 'Enter' && HQU.g) { hquPlaceGo(); return; }
    if ((e.code === 'Delete' || e.code === 'Backspace') && HQU.sel !== null && !HQU.g) { hquSelStore(); return; }
  }
  // the hardware back / Escape: close the top-most thing
  function hquBack() {
    // the town's talk card and the life activity panels sit above the HQ UI: they close first
    const td = document.getElementById('hqlDlg'); if (td) { if (typeof hqtTalkClose === 'function') hqtTalkClose(); else td.remove(); return; }
    if (document.getElementById('hqlPan')) { if (typeof hqlClose === 'function') hquTry(hqlClose); return; }
    if (HQU.dlg) { hquDlgClose(); return; }
    if (HQU.show) return;
    if (HQU.def) { hquDefStopAsk(); return; }
    if (HQU.hide) { hquHideUi(false); return; }
    if (HQU.g) { hquGhostCancel(); return; }
    if (HQU.sel !== null) { hquDeselect(); return; }
    if (HQU.pick) { hquPick(false); return; }
    if (HQU.tab) { hquTabGo(null); return; }
    hquExit();
  }
  function hquEvents() {
    if (HQU.evts || typeof hqOn !== 'function') return; HQU.evts = true;
    const re = () => { if (!HQ.on || !HQU.el || HQU.el.hidden) return; hquTop(); hquTabsDraw(); if (!HQU.busy) hquRender(); if (HQU.g) hquPBDraw(); if (HQU.sel !== null) hquSBDraw(); hquIntroDraw(); };
    for (const n of ['buy', 'place', 'move', 'store', 'recolor', 'expand', 'mission', 'claim', 'resident', 'set', 'upgrade', 'sell']) hqOn(n, re);
    for (const ev of ['gems', 'spend']) hqOn(ev, () => { hquTop(); if (HQ.on && HQU.el && !HQU.el.hidden && HQU.tab && /build|decorate|expand/.test(HQU.tab)) hquRenderSoon(); if (!HQ.on) hquHomeBtnSoon(); });
    hqOn('intro', () => { hquIntroDraw(); if (!HQ.on) hquHomeBtnSoon(); });
    hqOn('rank', d => { const R = typeof HQ_RANKS !== 'undefined' && d ? HQ_RANKS[d.i] : null; if (R && HQ.on && !HQU.def) hquBanner('NEW PRESTIGE RANK', R.n, 'Word of your fortress is spreading', 3200); re(); });
    // a new fortress stage: the celebration banner (after the defence result if one is up), a toast with what it opened
    hqOn('stage', d => { if (!d) return; const go = () => hquStageCheer(d); if (HQ.on && HQU.el && !HQU.el.hidden) { if (HQU.def || HQU.dlg) setTimeout(go, 1600); else go(); } re(); });
    hqOn('close', () => { if (HQU.el && !HQU.el.hidden) hqUiExit(); });
  }
  function hquRenderSoon() { if (HQU.rs) return; HQU.rs = setTimeout(() => { HQU.rs = 0; if (HQ.on && !HQU.busy) hquRender(); }, 120); }
  function hquHomeBtnSoon() { if (HQU.hs) return; HQU.hs = setTimeout(() => { HQU.hs = 0; if (!HQ.on && typeof K !== 'undefined' && K.state !== 'play') hqHomeBtn(); }, 200); }
  function hqUiEnter() {
    hquBuild(); hquEvents(); const el = HQU.el;
    HQU.tab = null; HQU.g = null; HQU.sel = null; HQU.his.length = HQU.red.length = 0; HQU.hide = false; HQU.show = false; HQU.dlg = null; HQU.ptr.clear(); HQU.drag = HQU.gest = HQU.pinch = null;
    HQU.gv = hquGemN(); HQU.gpend = Math.min(HQU.gpend, HQU.gv); HQU.story = 0;
    el.className = 'u-ui'; el.hidden = false; HQU.pick = false; for (const id of ['hqSheet', 'hqPB', 'hqSB', 'hqPK', 'hqDlg', 'hqBan', 'hqArrow', 'hqRail', 'hqDH']) hquE(id).classList.add('hq-hide'); HQU.def = false; HQU.defDone = null; HQU.defK = ''; HQU.buying = HQU.upBusy = false;
    hquE('hqToasts').textContent = ''; HQ.tab = null; HQ.mode = 'walk'; HQ.sel = null; HQ.photo = false;
    hquTop(); hquTabsDraw(); hquPromptDraw(); hquIntroDraw(); document.body.classList.add('hq-on', 'hq-in'); requestAnimationFrame(hqNotePos);
    HQU.curCam = null; hquCamSet('walk'); hquX('hqStoryView', 3);
    if (!hquRed()) { hquE('hqTop').animate([{ transform: 'translateY(-30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' }); hquE('hqTabs').animate([{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' }); }
    hquTickGo(); hquDefBtn(); hquDefPoll(true);
    // the one-time Fortress update card (the migration refunded the old pieces)
    setTimeout(() => { if (HQ.on && HQU.el && !HQU.el.hidden) hquFortMsg(); }, 450);
  }
  function hqUiExit() {
    if (!HQU.el) return;
    if (HQU.g) { HQU.g = null; hquX('hqSetPreview', null); }
    if (HQU.sel !== null) { HQU.sel = null; hquX('hqHighlight', null); }
    if (HQU.io) { HQU.io.disconnect(); HQU.io = null; }
    HQU.tab = null; HQU.prompt = null; HQU.dlg = null; HQU.show = false; HQU.hide = false; HQU.el.hidden = true; HQUP.q.length = 0;
    if (HQU.def) { HQU.def = false; HQU.defDone = null; HQU.el.classList.remove('dfn'); hquE('hqDH').classList.add('hq-hide'); }
    document.body.classList.remove('hq-on', 'hq-in'); hquNoteGo();
    typeof menuStats === 'function' && menuStats();
  }
  function hquExit() { if (HQU.def) { hquX('hqDefStop'); HQU.def = false; } if (HQU.g) hquGhostCancel(true); if (hquHas('hqClose')) hquX('hqClose'); else hqUiExit(); }

  /* ---------- the top bar and the Red Gem counter ---------- */
  function hquTop() {
    if (!HQU.el) return; const h = hquSv() || {}, ld = hquLandOf(h.land || 1) || { n: 'Empty Plot' }, P = hquX('hqPrestige'), rk = P && P.rank ? P.rank.n : '';
    const F = hquStage(), L = hquStages();
    if (!F.none && L.length) {
      // the fortress stage chip: stage number, its name and a bar to the next stage
      const cur = L[F.i] || { need: 0 }, k = F.need ? cl(((F.score || 0) - (cur.need || 0)) / Math.max(1, F.need - (cur.need || 0)), 0, 1) : 1;
      hquE('hqTown').innerHTML = `<b>${esc(h.name || 'My Hideout')}</b><span class="sg"><i class="n">${F.i + 1}/${L.length}</i><i>${esc(F.n || hquStN(F.i))}</i><u title="${F.need ? fmt(F.score || 0) + ' / ' + fmt(F.need) : 'Top stage'}"><s style="width:${(k * 100).toFixed(1)}%"></s></u></span>`;
      hquE('hqTown').setAttribute('aria-label', 'Fortress stage ' + (F.i + 1) + ': ' + (F.n || '') + '. ' + (h.name || 'My Hideout'));
    } else {
      hquE('hqTown').innerHTML = `<b>${esc(h.name || 'My Hideout')}</b><span><i>${esc(ld.n)}</i>${rk ? `<i class="rk">${IC('star')} ${esc(rk)}</i>` : ''}</span>`;
      hquE('hqTown').setAttribute('aria-label', 'Showcase: ' + (h.name || 'My Hideout'));
    }
    hquDefBtn();
  }
  // the stage card (tap the town plate): every stage, where you are, what the next needs
  function hquStageCard() {
    const F = hquStage(), L = hquStages(); if (!L.length) { hquTabGo('showcase'); return; }
    const rows = L.map((s, i) => `<div class="${i < F.i ? 'dn' : i === F.i ? 'cur' : ''}">${IC(i <= F.i ? 'tick' : 'lock')}<span>${esc(s.n)}</span><small>${i ? fmt(s.need) + ' pts' : 'start'}${s.gem ? ' · +' + s.gem + ' ' : ''}${s.gem ? hquGI() : ''}</small></div>`).join('');
    hqDialog({ title: 'Fortress stage ' + (F.i + 1) + ' / ' + L.length, html: `<p style="text-align:center">${F.need ? `<b>${fmt(F.score || 0)}</b> / ${fmt(F.need)} fortress points to <b>${esc(F.next || hquStN(F.i + 1))}</b>.` : 'Top stage. Nothing out there is getting in.'}</p><p class="hq-t" style="text-align:center">Every wall, gate, defence and structure you own adds its worth in gems. Land adds more. New stages unlock heavier walls and defences.</p><div class="hq-stg">${rows}</div>`,
      buttons: [{ label: 'SHOWCASE', icon: 'show', act: () => hquTabGo('showcase') }, { label: 'OK', cls: 'pri' }] });
  }
  function hquStageCheer(d) {
    const i = d.i | 0, n = d.n || hquStN(i), S = hquStages()[i] || {};
    hquBanner('FORTRESS STAGE ' + (i + 1), n, S.gem ? '+' + S.gem + ' Red Gems · heavier walls and defences unlocked' : 'Heavier walls and defences unlocked', 3600);
    hqToast('New stage: ' + n, 'flag'); hquTop();
  }
  // the counter shows hqGems() minus what is still flying in (so it ticks up as each gem lands), tweened every frame
  function hquTickGo() { if (!HQU.raf) HQU.raf = requestAnimationFrame(hquTick); }
  function hquTick(t) {
    if (HQUG.on && performance.now() - HQUG.t > 6000) { HQUG.q.length = 0; HQUG.on = false; HQU.gpend = 0; }   // a burst that never finished (hidden tab): never leave the counter behind
    else if (!HQUG.on && !HQUG.q.length) HQU.gpend = 0;
    HQU.raf = 0; const dt = Math.min(.1, ((t || 0) - (HQU.last || t || 0)) / 1000); HQU.last = t;
    const goal = Math.max(0, hquGemN() - HQU.gpend), d = goal - HQU.gv;
    if (Math.abs(d) < .5) HQU.gv = goal; else HQU.gv += d * Math.min(1, dt * 9) + Math.sign(d) * Math.min(Math.abs(d), dt * 6);
    const txt = hquGemsTxt(HQU.gv);
    if (HQU.el && !HQU.el.hidden) { const b = hquE('hqGem').lastElementChild; if (b.textContent !== txt) b.textContent = txt; hquArrowStep(); hquDefPoll(); }
    const fp = HQU.fx && HQU.fx.querySelector('.hq-fp b'); if (fp && fp.textContent !== txt) fp.textContent = txt;
    if (HQ.on || HQUG.on || Math.abs(goal - HQU.gv) >= .5) hquTickGo();
  }
  function hquGemBump() { const el = HQU.el && !HQU.el.hidden ? hquE('hqGem') : HQU.fx && HQU.fx.querySelector('.hq-fp'); if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  /* ---------- the Red Gem earn animation: works over the city too (its own fixed layer), bursts wait their turn ---------- */
  const HQUG = { q: [], on: false, off: 0 };
  function hqGemFx(n, src) {
    n = Math.round(+n || 0); if (n <= 0) return;
    if (!HQU.fx) { hquCss(); const f = document.createElement('div'); f.id = 'hqFx'; f.className = 'u-ui'; document.body.appendChild(f); HQU.fx = f; }
    if (!HQUG.q.length && !HQUG.on && !HQU.gpend) HQU.gv = Math.max(0, hquGemN() - n);   // the counter starts from before this burst
    HQU.gpend += n; HQUG.q.push({ n, src: src ? String(src) : '' });
    if (!HQUG.on) hquGemNext();
    hquTickGo();
  }
  function hquGemTarget() {
    if (HQU.el && !HQU.el.hidden && HQ.on && !HQU.hide) { clearTimeout(HQUG.off); const p = HQU.fx.querySelector('.hq-fp'); if (p) p.classList.add('off'); return hquE('hqGem').querySelector('svg'); }
    let p = HQU.fx.querySelector('.hq-fp');
    if (!p) { p = document.createElement('div'); p.className = 'hq-fp off'; p.innerHTML = `${hquGI()}<b>${hquGemsTxt(HQU.gv)}</b>`; HQU.fx.appendChild(p); void p.offsetWidth; }
    clearTimeout(HQUG.off); p.classList.remove('off'); return p.querySelector('svg');
  }
  function hquGemNext() {
    const b = HQUG.q.shift();
    if (!b) { HQUG.on = false; HQU.gpend = 0; HQUG.off = setTimeout(() => { const p = HQU.fx && HQU.fx.querySelector('.hq-fp'); if (p) p.classList.add('off'); }, 1600); return; }
    HQUG.on = true; HQUG.t = performance.now(); const fx = HQU.fx, tg = hquGemTarget(), red = hquRed();
    const lb = document.createElement('div'); lb.className = 'hq-fl';
    lb.innerHTML = `${hquGI()}<b>+${fmt(b.n)}</b><i>Red Gem${b.n === 1 ? '' : 's'}${b.src ? ' · ' + esc(hquSrcName(b.src)) : ''}</i>`; fx.appendChild(lb);
    setTimeout(() => lb.remove(), 1800);
    const k = red ? 1 : cl(Math.round(3 + Math.sqrt(b.n) * 1.2), 3, 14), per = b.n / k; let left = b.n, got = 0;
    hquGemSnd(-1);
    const fly = i => {
      const r0 = lb.getBoundingClientRect(), r1 = tg.getBoundingClientRect(), x0 = r0.left + 24 + Math.random() * Math.max(10, r0.width - 48), y0 = r0.top + r0.height / 2, x1 = r1.left + r1.width / 2, y1 = r1.top + r1.height / 2;
      const gm = document.createElement('div'); gm.className = 'hq-fg'; gm.innerHTML = `<svg viewBox="0 0 24 24">${ICS.rgem}</svg>`; fx.appendChild(gm);
      const mx = (x0 + x1) / 2 + (Math.random() - .5) * 160, my = Math.min(y0, y1) - 40 - Math.random() * 80, dur = red ? 10 : (HQUG.q.length ? 380 : 620) + Math.random() * 200;
      const a = gm.animate([{ transform: `translate(${x0}px,${y0}px) scale(.4)`, opacity: 0 }, { transform: `translate(${mx}px,${my}px) scale(1.25) rotate(160deg)`, opacity: 1, offset: .45 }, { transform: `translate(${x1}px,${y1}px) scale(.7) rotate(340deg)`, opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.5,0,.6,1)' });
      a.onfinish = () => { gm.remove(); const add = i === k - 1 ? left : Math.round(per); left -= add; got++; HQU.gpend = Math.max(0, HQU.gpend - add); hquGemBump(); hquGemSnd(got); if (got >= k) setTimeout(hquGemNext, red || HQUG.q.length ? 50 : 380); };
    };
    for (let i = 0; i < k; i++) setTimeout(() => fly(i), (red ? 0 : 380) + i * 70);
  }
  function hquGemSnd(i) {
    if (!hquSfxOn()) return; const b = hquBus(); if (!b) return; const c = AU.ctx, t = c.currentTime + .005;
    try {
      if (i < 0) { auRing(1568, [[1, 1], [2.01, .4], [3.02, .2]], .5, .06, b, t); auRing(2093, [[1, 1], [2.02, .3]], .6, .06, b, t + .08); auNoise(.25, .03, 'highpass', 6000, 9000, b, t, .7); }
      else { const f = 1760 * Math.pow(1.06, Math.min(12, i)); auRing(f, [[1, 1], [2.4, .3], [3.9, .12]], .22, .045, b, t); }
      setTimeout(() => { try { b.disconnect(); } catch (e) {} }, 1200);
    } catch (e) {}
  }

  /* ---------- the intro mission card ---------- */
  // the rail sits under the first-steps card while that card is up
  function hquRailPos() { const r = hquE('hqRail'), i = hquE('hqIntro'); if (!r) return; r.style.top = !r.classList.contains('cat') && i && !i.classList.contains('hq-hide') && i.offsetHeight ? Math.round(i.getBoundingClientRect().bottom + 8) + 'px' : ''; }
  function hquIntroDraw() {
    const el = HQU.el && hquE('hqIntro'); if (!el) return;
    const I = hquX('hqIntro'), show = I && !I.done && HQ.on && !HQU.show && !HQU.def;
    if (!show) { el.classList.add('hq-hide'); el.dataset.k = ''; HQU.intro = null; hquHint(null); hqNotePos(); hquRailPos(); return; }
    HQU.intro = I;
    const steps = I.steps || [], n = steps.length, si = typeof I.step === 'number' ? I.step : 0, last = n && si >= n - 1;
    const k = [si, I.text].join('|');
    if (el.dataset.k !== k) {
      el.dataset.k = k; el.classList.remove('hq-hide');
      const btn = si === 0 ? `<button class="u-btn pri" data-a="introok">OK ${IC('chevR')}</button>` : last ? `<button class="u-btn pri claim" data-a="introclaim">${hquGI()} ${I.target && I.target.gem ? '+' + fmt(I.target.gem) : 'CLAIM'}</button>` : `<span class="ar" id="hqIntroAr">${IC('arrowUp')}</span>`;
      el.innerHTML = `<span class="st">${n ? Math.min(n, si + 1) + '/' + n : IC('target')}</span><span class="tx"><small>${esc(steps[si] && steps[si].n ? String(steps[si].n).toUpperCase() : 'FIRST STEPS')}</small><span>${esc(I.text || '')}</span></span>${btn}`;
      if (!hquRed()) el.animate([{ transform: 'scale(.96)', filter: 'brightness(1.6)' }, { transform: 'none', filter: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.4,.4,1)' });
      hqNotePos(); hquRailPos();
    }
    HQU.hintK = null;
  }
  // what the intro points at right now: a spot on the plot ({ x, z } cells: the nearest gem cache) or a control ('tab:build', 'item:wall_wood', 'place'...)
  function hquIntroGoal() {
    const I = HQU.intro; if (!I || I.done || HQU.show) return null; const t = I.target || {}, i = I.step;
    if (Array.isArray(t.caches)) { const C = typeof HQ_CELL !== 'undefined' ? HQ_CELL : 20, A = typeof hqAvatar !== 'undefined' ? hqAvatar : { x: 0, z: 0 }; let b = null, bd = 1e9;
      for (const c of t.caches) { const d = hyp(c.x - A.x / C, c.z - A.z / C); if (d < bd) { bd = d; b = c; } } return b ? { x: b.x, z: b.z } : null; }
    if (t.id && hquIt(t.id)) {
      const it = hquIt(t.id), c = hquCatOf(it.cat), tab = c ? c.tab : 'build';
      if (HQU.g) { const gi = hquIt(HQU.g.id); return gi && (HQU.g.id === t.id || HQU.g.id === t.alt || gi.sub === it.sub) ? 'place' : null; }
      if (HQU.sel !== null) return null;
      if (HQU.tab !== tab) return 'tab:' + tab;
      if (HQU.q.trim()) return 'item:' + t.id;
      if (HQU.cat[tab] !== it.cat) return 'cat:' + it.cat;
      if (HQU.isub[it.cat] && HQU.isub[it.cat] !== it.sub) return 'sub:' + it.sub;
      return 'item:' + t.id;
    }
    return typeof t.ui === 'string' ? t.ui : null;
  }
  // a control the intro points at pulses
  function hquHint(t) {
    if (!HQU.el) return; for (const e of HQU.el.querySelectorAll('.hq-hint')) e.classList.remove('hq-hint'); if (!t) return null;
    const [k, v] = String(t).split(':');
    const sel = k === 'tab' ? `.hq-tb[data-a="tab:${v}"]` : k === 'item' ? `.hq-it[data-a="pick:${v}"]` : k === 'place' ? '.hq-pb .go' : k === 'cat' ? `.hq-chip[data-a="cat:${v}"]` : k === 'sub' ? `.hq-chip[data-a="sub:${v}"]` : k === 'expand' ? '[data-a="expand"]' : null;
    const e = sel && HQU.el.querySelector(sel); if (e) e.classList.add('hq-hint'); return e || null;
  }
  // every frame: the arrow over the goal on the plot (or at the screen edge pointing to it), the card's arrow turned toward it, the control pulsing
  function hquArrowStep() {
    const a = hquE('hqArrow'), ar = hquE('hqIntroAr'), g = hquIntroGoal(), gk = g && typeof g === 'object' ? 'w' : g;
    if (gk !== HQU.hintK) { HQU.hintK = gk; HQU.hintEl = typeof g === 'string' ? hquHint(g) : hquHint(null); }
    let x, y, edge = false, ang = 0, p = null;
    if (g && typeof g === 'object' && !HQU.hide && hquHas('hqScreenOf')) {
      const C = typeof HQ_CELL !== 'undefined' ? HQ_CELL : 20, W = innerWidth, H = innerHeight, top = 130, bot = H - 120; p = hquX('hqScreenOf', g.x * C, 34, g.z * C);
      if (p && p[0] >= 20 && p[0] <= W - 20 && p[1] >= top && p[1] <= bot) { x = p[0]; y = p[1]; }
      else { const cx = W / 2, cy = (top + bot) / 2, dx = p ? p[0] - cx : 0, dy = p ? p[1] - cy : 1, s = Math.min((W / 2 - 34) / Math.max(1e-3, Math.abs(dx)), ((bot - top) / 2) / Math.max(1e-3, Math.abs(dy)));
        x = cx + dx * s; y = cy + dy * s; edge = true; ang = Math.atan2(dy, dx) * 180 / Math.PI - 90; }
      a.classList.remove('hq-hide'); a.classList.toggle('edge', edge);
      a.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` + (edge ? ` rotate(${ang.toFixed(1)}deg)` : '');
    } else if (!a.classList.contains('hq-hide')) a.classList.add('hq-hide');
    if (ar) {
      if (x === undefined && HQU.hintEl && HQU.hintEl.isConnected) { const r = HQU.hintEl.getBoundingClientRect(); if (r.width) { x = r.left + r.width / 2; y = r.top + r.height / 2; } }
      if (x !== undefined) { const r = ar.getBoundingClientRect(), d = Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2)) * 180 / Math.PI + 90; ar.style.transform = `rotate(${d.toFixed(0)}deg)`; ar.style.opacity = 1; }
      else ar.style.opacity = .35;
    }
  }

  /* ---------- the context prompt, toasts, dialogs, the confirm card, banners ---------- */
  function hqPrompt(o) { HQU.prompt = o && o.label ? o : null; if (HQU.el) hquPromptDraw(); }
  function hquPromptDraw() {
    const b = hquE('hqPrompt'), o = HQU.prompt; if (!b) return;
    if (!o || HQU.tab || HQU.g || HQU.sel !== null || HQU.show || HQU.def) { b.classList.add('hq-hide'); b.dataset.k = ''; return; }
    const k = o.label + '|' + (o.icon || ''); if (b.dataset.k === k && !b.classList.contains('hq-hide')) return; b.dataset.k = k;
    b.innerHTML = `<span class="pi">${IC(o.icon || 'hand') || IC('chevR')}</span><span>${esc(o.label)}</span>`; b.classList.remove('hq-hide');
  }
  function hqToast(text, icon) {
    if (!text) return;
    if (!HQU.el || HQU.el.hidden || !HQ.on) { if (typeof notify === 'function' && typeof K !== 'undefined' && K.state !== 'title') hquTry(() => notify({ kind: 'info', title: String(text), sub: '', col: '#ff3b4e' })); return; }
    const box = hquE('hqToasts'), t = document.createElement('div'); t.className = 'hq-toast hq-pan';
    t.innerHTML = `<span class="ti">${IC(icon || 'hq') || IC('star')}</span><span>${esc(text)}</span>`; box.appendChild(t);
    while (box.children.length > (innerHeight < 700 ? 2 : 3)) box.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
  }
  // where the game's notify() cards (#wcToasts) and our toasts go: under the top bar and the intro card
  function hqNotePos() {
    if (!HQU.el || HQU.el.hidden || !HQ.on) return; const R = document.documentElement.style;
    let y = 0; for (const c of [hquE('hqTop'), hquE('hqIntro'), hquE('hqDH')]) { if (!c || c.classList.contains('hq-hide')) continue; const r = c.getBoundingClientRect(); if (r.height) y = Math.max(y, r.bottom); }
    y += 8; const wt = document.getElementById('wcToasts'), wh = wt && wt.children.length ? wt.getBoundingClientRect().height + 6 : 0;
    R.setProperty('--hq-nt', y + 'px'); HQU.el.style.setProperty('--hq-tt', (y + wh) + 'px');
    if (!HQU.ro && typeof ResizeObserver === 'function' && wt) { HQU.ro = new ResizeObserver(() => hqNotePos()); HQU.ro.observe(wt); }
  }
  // the game's notifications wait while the expansion show runs (the banner stays clear)
  function hqNoteHold() { return !!(HQ.on && HQU.el && !HQU.el.hidden && (HQU.show || HQ.mode === 'show')); }
  function hquNoteGo() { setTimeout(() => { if (typeof pumpToast === 'function') hquTry(() => pumpToast()); }, 350); }
  // a modal card: { title, html, buttons: [{ label, cls, icon, act, keep }] } (keep: the card stays open after act); returns a closer
  function hqDialog(o) {
    hquBuild(); o = o || {}; const d = hquE('hqDlg'); let bs = o.buttons && o.buttons.length ? o.buttons : [{ label: 'OK', cls: 'pri' }];
    if (bs.every(b => b.act) && !o.noClose) bs = bs.concat([{ label: 'CLOSE' }]);   // always a way out
    HQU.dlg = { bs, cancel: o.cancel };
    d.innerHTML = `<div class="hq-dc hq-pan${o.cls ? ' ' + o.cls : ''}" role="dialog" aria-modal="true" aria-label="${esc(o.title || '')}">${o.title ? `<div class="hq-dt">${esc(o.title)}</div>` : ''}<div class="hq-dh">${o.html || ''}</div><div class="hq-bs">${bs.map((b, i) => b.href ? `<a class="u-btn ${b.cls || ''}" href="${b.href}" download="${esc(b.download || '')}" data-a="dlgl:${i}">${b.icon ? IC(b.icon) : ''}${esc(b.label)}</a>` : `<button class="u-btn ${b.cls || (bs.length === 1 ? 'pri' : '')}" data-a="dlg:${i}"${b.off ? ' disabled' : ''}>${b.icon ? IC(b.icon) : ''}${esc(b.label)}</button>`).join('')}</div></div>`;
    d.classList.remove('hq-hide'); for (const el of d.querySelectorAll('[data-th]')) hqupWant(el); hquCarCanvases(d);
    return hquDlgClose;
  }
  function hquDlgClose(how) { const d = hquE('hqDlg'), o = HQU.dlg; if (d) { d.classList.add('hq-hide'); d.innerHTML = ''; } HQU.dlg = null; if (how !== 'act' && o && typeof o.cancel === 'function') hquTry(() => o.cancel()); }
  // the purchase card: { title, text, gem (each), id (picture), ok(n), cancel, multi: offer 5 when cheap }. Shows the cost and the balance after
  function hqConfirm(o) {
    o = o || {}; const g = Math.max(0, Math.round(o.gem || 0)), have = hquGemN(), can = have >= g, five = (o.multi !== false) && o.id && g > 0 && g <= 10, can5 = have >= g * 5;
    const html = `<div class="hq-cf">${o.id ? `<span class="pic">${hquTh(o.id, o.c || 0).replace('class="th"', 'class="th" style="display:block;width:100%;height:100%"')}</span>` : ''}${o.text ? `<div class="hq-t">${esc(o.text)}</div>` : ''}<div class="cost">${hquGI()}${fmt(g)}</div>
      <div class="bal"><span>Your Red Gems</span><b>${hquGI()}${fmt(have)}</b><span>After buying</span><b class="${can ? '' : 'no'}">${hquGI()}${can ? fmt(have - g) : 'need ' + fmt(g - have) + ' more'}</b></div>
      ${can ? '' : `<div class="hq-t">Earn Red Gems with missions, challenges, records and secrets in the city, with HQ missions and by holding off defence waves here.</div>`}</div>`;
    const bs = [];
    if (five) bs.push({ label: 'BUY 5 · ' + fmt(g * 5), icon: 'rgem', cls: can5 ? '' : 'off', off: !can5, act: () => o.ok && o.ok(5) });
    bs.push({ label: can ? (o.okLabel || 'BUY') : 'NOT ENOUGH', icon: can ? 'rgem' : 'lock', cls: can ? 'ok' : 'off', off: !can, act: () => o.ok && o.ok(1) });
    if (!can) bs.push({ label: 'EARN GEMS', icon: 'target', act: () => hqPanel('missions') });
    bs.push({ label: 'CANCEL', act: () => o.cancel && o.cancel() });
    hqDialog({ title: o.title || 'Buy', html, buttons: bs, noClose: true, cancel: o.cancel });
  }
  function hquBanner(top, big, sub, ms) {
    const b = hquE('hqBan'); if (!b) return; clearTimeout(HQU.banT);
    b.className = 'hq-ban'; b.innerHTML = `<small>${esc(top || '')}</small><b>${esc(big || '')}</b>${sub ? `<i>${esc(sub)}</i>` : ''}`;
    if (hquSfxOn() && typeof SFX === 'function') hquTry(() => SFX('levelup'));
    HQU.banT = setTimeout(() => { b.classList.add('out'); HQU.banT = setTimeout(() => b.classList.add('hq-hide'), 520); }, ms || 2800);
  }
  function hquGemsInfo() {
    hqDialog({ title: 'Red Gems', html: `<div class="hq-cf"><div class="cost">${hquGI()}${fmt(hquGemN())}</div></div><p style="margin-top:10px">Red Gems are scarce out here. They buy walls, defences and land for your fortress, and the shop's purple mythic guns. You earn them by playing:</p><div class="hq-rw">${['Missions', 'Daily & weekly challenges', 'Secrets', 'Level milestones', 'Achievements', 'Collectibles', 'Records', 'Seasonal events', 'New districts', 'HQ missions', 'Defence wins', 'Fortress stages'].map(s => `<span class="hq-m">${IC('rgem')}${s}</span>`).join('')}</div><p class="hq-t" style="margin-top:10px">Earned so far: <b>${fmt((hquSv() || {}).gemLife || 0)}</b> · spent: <b>${fmt((hquSv() || {}).gemSpent || 0)}</b></p>`,
      buttons: [{ label: 'HQ MISSIONS', icon: 'target', cls: 'pri', act: () => hqPanel('missions') }] });
  }

  /* ---------- the defence event (C runs it: hqDefStart / hqDefStop / hqDefState): the DEFEND button, its card, the HUD, the result ---------- */
  const hquDefOk = () => hquHas('hqDefStart') && hquHas('hqDefState');
  const hquDefCoolMs = () => { const v = hquX('hqDefCool'); return typeof v === 'number' && isFinite(v) ? Math.max(0, v) : null; };
  // the button shows in walk and view modes only (never while building, placing, picking up or during the event)
  function hquDefBtn() {
    const el = HQU.el; if (!el) return; const b = hquE('hqDef');
    const off = !hquDefOk() || HQU.def || HQU.show || /^(build|decorate)$/.test(HQU.tab || '') || !!HQU.g || HQU.sel !== null || HQU.pick;
    el.classList.toggle('nodef', off); if (off || !b) return;
    const c = hquDefCoolMs(), rdy = c === 0, has = !!b.querySelector('.u-bd'); if (rdy !== has) { if (rdy) b.insertAdjacentHTML('beforeend', '<span class="u-bd"></span>'); else b.querySelector('.u-bd').remove(); }
  }
  function hquDefOpen() {
    if (!hquDefOk()) { hqToast('Defence drills are not ready yet', 'shield'); return; }
    if (HQU.def) return; if (HQU.g) hquGhostCancel(true); if (HQU.sel !== null) hquDeselect(true);
    const c = hquDefCoolMs(), F = hquX('hqFortItems', 'def+heli'), n = Array.isArray(F) ? F.length : -1;
    const cool = c === null ? '' : c > 0 ? `<div class="hq-cool">${IC('clock')} Next reward in ${hquDur(c)}</div>` : `<div class="hq-cool rdy">${hquGI()} Rewards ready</div>`;
    hqDialog({ title: 'Defend the fortress', html: `<ul class="hq-dlist">
      <li>${IC('zombie') || IC('skull')}<span>5 waves of the dead come at your walls. Wave 5 brings a brute.</span></li>
      <li>${IC('shield')}<span>Towers and helicopters fight on their own. Nothing gets destroyed: everything is patched up when it ends.</span></li>
      <li>${IC('flame')}<span>If 12 of them reach the campfire, the fortress falls.</span></li>
      <li>${IC('rgem')}<span>Hold all 5 waves for Red Gems (one paid win every 6 hours, extra for your first wins each week).</span></li></ul>
      ${n === 0 ? `<p class="hq-t" style="text-align:center;color:#ffb3a0">You have no defences yet. Your walls will have to hold alone.</p>` : ''}${cool}`,
      buttons: [{ label: 'START', icon: 'shield', cls: 'ok', act: hquDefGo }, { label: 'CANCEL' }] });
  }
  function hquDefGo() {
    if (HQU.def || !hquDefOk()) return;
    if (HQU.g) hquGhostCancel(true); if (HQU.sel !== null) hquDeselect(true); if (HQU.pick) hquPick(false); if (HQU.tab) hquTabGo(null);
    const ok = hquX('hqDefStart'); if (!ok) { hqToast('Can’t start a defence right now', 'cross'); hquSnd('err'); return; }
    hquDefEnter(); hquDefPoll(true);
  }
  function hquDefEnter() {
    HQU.def = true; HQU.defDone = null; HQU.defStop = false; HQU.defK = '';
    HQU.el.classList.add('dfn'); hquE('hqDH').classList.remove('hq-hide'); hquDefBtn(); hquPromptDraw(); requestAnimationFrame(hqNotePos);
    if (typeof SFX === 'function' && hquSfxOn()) hquTry(() => SFX('levelup'));
  }
  function hquDefLeave() {
    HQU.def = false; HQU.defDone = null; HQU.defK = ''; HQU.defFake = false; if (!HQU.el) return;
    HQU.el.classList.remove('dfn'); hquE('hqDH').classList.add('hq-hide'); hquDefBtn(); hquTop(); hquLayout(); hquIntroDraw(); hquPromptDraw(); requestAnimationFrame(hqNotePos);
  }
  // a few times a second while the HQ is open: follow C's state (an event started elsewhere also gets the HUD)
  function hquDefPoll(force) {
    if (!HQU.el || HQU.el.hidden || !HQ.on || !hquHas('hqDefState') || HQU.defFake) return;
    const t = performance.now(); if (!force && t - HQU.defT < 150) return; HQU.defT = t;
    if (!HQU.def && !force && (t - (HQU.defB || 0) > 5000)) { HQU.defB = t; hquDefBtn(); }   // the "rewards ready" dot
    const D = hquX('hqDefState'); if (!D) return;
    if (!HQU.def) { if (D.on && !D.done) hquDefEnter(); else return; }
    if (D.done) { if (!HQU.defDone) { HQU.defDone = true; hquDefDraw(D); hquDefResult(D.done); } return; }
    if (HQU.defDone) return;
    if (!D.on) { hquDefLeave(); return; }   // stopped without a result
    hquDefDraw(D);
  }
  function hquDefDraw(D) {
    const el = hquE('hqDH'); if (!el) return; const W = D.waves || 5, B = D.breachMax || 12, br = Math.min(B, D.breach | 0);
    const k = [D.wave, W, D.left, br].join('|'); if (k === HQU.defK) return; HQU.defK = k;
    el.innerHTML = `<div class="w"><small>WAVE</small><b>${Math.max(1, Math.min(W, D.wave | 0 || 1))}/${W}</b></div><div class="z"><small>ZOMBIES</small><b>${fmt(Math.max(0, D.left | 0))}</b></div><div class="br"><small>AT CAMP</small><b>${br}/${B}</b><u><s style="width:${(br / B * 100).toFixed(0)}%"></s></u></div><button class="u-btn" data-a="defstop" aria-label="Stop the defence">STOP</button>`;
    el.classList.toggle('hot', br >= B * .66);
  }
  function hquDefStopAsk() {
    if (!HQU.def) return;
    hqDialog({ title: 'Call it off?', html: '<p style="text-align:center">The dead pull back and the walls are patched up. A stopped defence pays no gems.</p>',
      buttons: [{ label: 'STOP', icon: 'close', cls: 'off', act: () => { HQU.defStop = true; hquX('hqDefStop'); setTimeout(() => { hquDefPoll(true); if (HQU.def && !HQU.defDone) hquDefLeave(); }, 450); } }, { label: 'KEEP FIGHTING', cls: 'pri' }] });
  }
  function hquDefResult(r) {
    r = r || {}; const win = !!r.win, gems = r.gems | 0, c = hquDefCoolMs(), leave = () => hquDefLeave();
    const t = win ? 'FORTRESS HELD' : HQU.defStop ? 'CALLED OFF' : 'OVERRUN';
    const line = win ? (gems > 0 ? `<b>+${fmt(gems)} Red Gem${gems === 1 ? '' : 's'}</b> for holding the line.` : `No gems: reward cooldown${c ? ' (next in ' + hquDur(c) + ')' : ''}.`) : HQU.defStop ? 'No gems for a stopped defence.' : 'No gems this time. They broke through, but nothing was lost: the walls are back up.';
    if (win && hquSfxOn() && typeof SFX === 'function') hquTry(() => SFX('levelup'));
    hqDialog({ title: t, cls: win ? 'win' : 'lost', html: `<div class="hq-res"><div><b>${Math.min(5, r.waves | 0)}/5</b>Waves</div><div><b>${fmt(r.kills | 0)}</b>Kills</div><div><b style="color:${gems ? '#ff8a95' : '#8a93a3'}">${gems ? '+' + fmt(gems) : '0'}</b>Red Gems</div></div><p style="text-align:center;margin:0">${line}</p>${r.boss && win ? '<p class="hq-t" style="text-align:center">The brute went down.</p>' : ''}`,
      buttons: [{ label: 'OK', cls: 'pri', act: leave }], noClose: true, cancel: leave });
  }

  /* ---------- the one-time Fortress update card (A's migration sets h.fortMsg) ---------- */
  function hquFortMsg(again) {
    const h = hquSv(); if (!h || !h.fortMsg) return; if (HQU.dlg || HQU.show) { if (!again) setTimeout(() => hquFortMsg(true), 2000); return; }
    const n = h.fortRef | 0, m = h.fortN | 0, free = hquStoN('st_tent') > 0 || hquStoN('st_fire') > 0;
    const done = () => { const s = hquSv(); if (s && s.fortMsg) { delete s.fortMsg; hquSave(); } };
    hqDialog({ title: 'The Fortress update', html: `<div class="hq-cf"><span class="hq-ic" style="width:64px;height:64px;font-size:38px">${IC('shield')}</span><p style="margin:0">Your HQ was cleared for the Fortress update.${m ? ` Refunded <b>${fmt(n)} Red Gem${n === 1 ? '' : 's'}</b> for <b>${fmt(m)} old item${m === 1 ? '' : 's'}</b>.` : ''}</p>${free ? '<p class="hq-t" style="margin:0">A Survivor Tent and a Campfire wait in storage. Wall in your camp, then put up defences.</p>' : ''}</div>`,
      buttons: [{ label: 'OK', cls: 'pri', act: done }], noClose: true, cancel: done });
  }

  /* ---------- the five tabs. No tab = walk mode; Build/Decorate = build mode (orbit camera, the catalog, placing); Expand/Manage/Showcase = view mode ---------- */
  function hquTabsDraw() {
    const el = hquE('hqTabs'); if (!el) return; const I = hquX('hqIntro'), ready = hquMisReady(), ex = hquX('hqExpandInfo');
    const bd = { manage: ready || '', expand: ex && ex.can ? '!' : '' };
    el.innerHTML = HQU_TABS.map(([id, ic, n]) => `<button class="hq-tb${HQU.tab === id ? ' on' : ''}" role="tab" aria-selected="${HQU.tab === id}" data-a="tab:${id}">${IC(ic)}<span>${n}</span>${bd[id] ? `<span class="u-bd">${bd[id]}</span>` : ''}</button>`).join('');
    HQU.hintK = null;
  }
  function hquTabGo(t) {
    if (HQU.show) return;
    if (HQU.def && t) { hqToast('Not while the dead are at the gates', 'shield'); hquSnd('err'); return; }
    if (t && t === HQU.tab && !HQU.g && HQU.sel === null) t = null;   // the open tab again: close it
    if (HQU.g) hquGhostCancel(true); if (HQU.sel !== null) hquDeselect(true); HQU.pick = false;
    if (HQU.hide) hquHideUi(false);
    const was = HQU.tab; HQU.tab = t; HQ.tab = t;
    const build = t === 'build' || t === 'decorate';
    HQ.mode = !t ? 'walk' : build ? 'build' : 'view';
    if (t === 'showcase' && was !== 'showcase') HQU.cam = 'orbit';
    hquCamSet(!t ? 'walk' : t === 'expand' ? 'top' : t === 'showcase' ? HQU.cam : 'orbit');
    if (!t) hquX('hqStoryView', 3);
    if (t === 'expand') hquX('hqFocus', 'sheet', 900);
    hquX('hqShowNext', t === 'expand');
    if (build) hquX('hqStoryView', HQU.story); else if (t) hquX('hqStoryView', 3);
    if (t !== 'showcase' && was === 'showcase') hquX('hqSetTime', null);
    if (t) { HQU.q = HQU.q && build ? HQU.q : ''; if (typeof SFX === 'function' && hquSfxOn()) hquTry(() => SFX('ui')); }
    hquLayout(); hquRender(true); hquTabsDraw(); hquPromptDraw(); hquIntroDraw();
  }
  // which bars show (classes on the overlay)
  function hquLayout() {
    const el = HQU.el; if (!el) return; if (HQU.pick && (HQU.g || !/^(build|decorate)$/.test(HQU.tab || ''))) HQU.pick = false;
    const pk = HQU.pick, pl = !!HQU.g, se = HQU.sel !== null && !pl && !pk, cat = !pl && !se && !pk && /^(build|decorate)$/.test(HQU.tab || '') && (!HQU.intro || (HQU.his.length + HQU.red.length) > 0);   // during the first-steps card the catalog keeps the old rail (it has no room for more)
    el.classList.toggle('mode-pl', pl || se || pk); el.classList.toggle('rail', pl || se || cat || pk);
    hquE('hqSheet').classList.toggle('hq-hide', !HQU.tab || pl || se || pk); hquE('hqPK').classList.toggle('hq-hide', !pk); if (pk) hquPKDraw();
    hquE('hqPB').classList.toggle('hq-hide', !pl); hquE('hqSB').classList.toggle('hq-hide', !se); hquE('hqRail').classList.toggle('hq-hide', !(pl || se || cat || pk)); hquE('hqRail').classList.toggle('cat', cat);   // over the catalog: only undo and redo
    if (pl || se || cat || pk) hquRailDraw(); hquRailPos(); hquPromptDraw(); hquDefBtn(); requestAnimationFrame(hqNotePos);
  }
  function hquRender(top) {
    const sh = hquE('hqSheet'); if (!sh || !HQU.tab || HQU.g || HQU.sel !== null || HQU.pick) return;
    const t = HQU.tab, v = t === 'build' || t === 'decorate' ? hquVCat() : t === 'expand' ? hquVExpand() : t === 'manage' ? hquVManage() : t === 'showcase' ? hquVShow() : t === 'garage' ? hquVGarage() : t === 'trophies' ? hquVTro() : null; if (!v) return;
    const keep = sh.querySelector('.hq-body'), st = keep && !top ? keep.scrollTop : 0;
    const head = `<div class="hq-sh-h">${v.head || `<span class="hq-sh-t">${esc(v.t)}${v.sub ? `<small>${v.sub}</small>` : ''}</span>`}<button class="hq-ib" data-a="close" aria-label="Close">${IC('close')}</button></div>${v.chips || ''}`;
    // the catalog keeps its search field (and the keyboard) while the list below changes
    const hk = t + '|' + head; if (sh.dataset.hk !== hk || !keep) { sh.innerHTML = head + '<div class="hq-body"></div>'; sh.dataset.hk = hk; }
    sh.className = 'hq-sheet hq-pan ' + (v.cls || 'tall');
    const body = sh.querySelector('.hq-body'); body.innerHTML = v.body; body.scrollTop = st;
    for (const r of sh.querySelectorAll('.hq-chips')) { const on = r.querySelector('.on'); if (on && r.scrollWidth > r.clientWidth && top) r.scrollLeft = Math.max(0, on.offsetLeft - r.offsetLeft - (r.clientWidth - on.offsetWidth) / 2); }
    hqupLazy(body, body); hquCarCanvases(body);
    HQU.hintK = null;
  }
  const hquChips = (L, cur, key, sm) => `<div class="hq-chips">${L.map(([id, n, ic, bd]) => `<button class="hq-chip${sm ? ' sm' : ''}${cur === id ? ' on' : ''}" data-a="${key}:${id}">${ic ? IC(ic) : ''}${esc(n)}${bd ? `<span class="u-bd">${bd}</span>` : ''}</button>`).join('')}</div>`;

  /* ---------- Build and Decorate: the shop and catalog ---------- */
  function hquVCat() {
    const tab = HQU.tab, cats = (typeof HQ_ICATS !== 'undefined' ? HQ_ICATS : []).filter(c => c.tab === tab);
    if (!cats.find(c => c.id === HQU.cat[tab])) HQU.cat[tab] = cats[0] ? cats[0].id : '';
    const cat = HQU.cat[tab], subs = (typeof HQ_ISUBS !== 'undefined' && HQ_ISUBS[cat]) || [], sub = subs.find(s => s[0] === HQU.isub[cat]) ? HQU.isub[cat] : '', q = HQU.q.trim().toLowerCase();
    const head = `<label class="hq-srch">${IC('search')}<input id="hqQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="Search" value="${esc(HQU.q)}" aria-label="Search"></label><button class="hq-chip${HQU.own ? ' on' : ''}" data-a="own" aria-pressed="${HQU.own}">${IC('box')}Owned</button><button class="hq-chip pk" data-a="pickup" aria-label="Pick-up tool: tap builds to put them in storage">${IC('store')}Pick up</button>`;
    let chips = q ? '' : hquChips(cats.map(c => [c.id, c.n, c.ic]), cat, 'cat');
    if (!q && subs.length) chips += hquChips([['', 'All']].concat(subs), sub, 'sub', true);
    return { head, chips, cls: 'cat', body: hquCatBody() };
  }
  function hquCatList() {
    const tab = HQU.tab, q = HQU.q.trim().toLowerCase(), cat = HQU.cat[tab];
    let L;
    if (q) { const cs = (typeof HQ_ICATS !== 'undefined' ? HQ_ICATS : []).filter(c => c.tab === tab).map(c => c.id); L = hquAll().filter(it => cs.includes(it.cat) && (String(it.n).toLowerCase().includes(q) || String(it.sub || '').toLowerCase().includes(q))); }
    else L = hquItemsOf(cat, HQU.isub[cat] || undefined);
    // retired pieces never show; upgrade-only levels (hide) only under Owned when you have one
    L = L.filter(it => !it.ret && (!it.hide || (HQU.own && hquOwnN(it.id) > 0)));
    if (HQU.own) L = L.filter(it => hquOwnN(it.id) > 0);
    return L;
  }
  function hquCatBody() {
    const L = hquCatList(), gems = hquGemN();
    if (!L.length) return `<div class="hq-c hq-empty"><span class="ic">${IC(HQU.own ? 'box' : 'search')}</span><div class="hq-n">${HQU.own ? 'Nothing owned here yet' : 'Nothing found'}</div><div class="hq-t">${HQU.own ? 'Pieces you buy stay yours: placed or in storage.' : 'Try another word or category.'}</div></div>`;
    return `<div class="hq-grid">${L.map(it => hquCard(it, gems)).join('')}</div>`;
  }
  // a stage lock: { text } when the piece needs a fortress stage you have not reached
  function hquStageLock(it) { const n = it && it.stage | 0; return n > hquStageI() ? { why: 'stage', text: 'Needs ' + hquStN(n), stage: n } : null; }
  function hquCard(it, gems) {
    const id = it.id, own = hquOwnN(id), pl = hquPlN(id), slk = own ? null : hquStageLock(it), lk = own ? null : slk || hquLockOf(id), pr = hquPriceOf(id), r = hquRar(it.rar), cat = hquCatOf(it.cat);
    const SX = hquStatsOf(it), tb = hquTierOf(it);
    const cols = SX.length ? `<span class="sx${SX.length === 1 ? ' one' : ''}">${SX.map(([k, v]) => `<span><i>${k}</i>${esc(v)}</span>`).join('')}</span>`
      : Array.isArray(it.cols) && it.cols.length > 1 ? `<span class="cs">${it.cols.slice(0, 6).map(c => `<i style="background:${esc(c)}"></i>`).join('')}</span>` : it.fort ? '<span class="sx no"></span>' : '<span class="cs"></span>';
    const price = own ? `<span class="pr">${IC('box')}${own - pl > 0 ? (own - pl) + ' stored' : 'all placed'}</span>` : pr > 0 ? `<span class="pr${pr > gems ? ' no' : ''}">${hquGI()}${fmt(pr)}</span>` : `<span class="pr"><i>${it.how ? 'Earned, not sold' : 'Free'}</i></span>`;
    return `<button class="hq-it${lk ? ' lk' : ''}${slk ? ' stg' : ''}${HQU.g && HQU.g.id === id ? ' on' : ''}" style="--r:${r.c}" data-a="pick:${esc(id)}" aria-label="${esc(it.n)}${tb ? ' ' + tb : ''}">${hquTh(id, 0, cat && cat.ic)}${own ? `<span class="ow">×${own}${pl ? ' · ' + pl + ' placed' : ''}</span>` : ''}${tb ? `<span class="tb">${tb}</span>` : `<span class="rr" title="${esc(r.n)}"></span>`}${lk ? `<span class="lkt">${IC('lock')}${esc(lk.text || 'Locked')}</span>` : ''}<span class="nm">${esc(it.n)}</span>${price}${cols}</button>`;
  }

  /* ---------- placing: the ghost (hqSetPreview), dragged with a finger, then bought (hqConfirm) and placed (hqPlace) again and again ---------- */
  // the footprint's extent along x and z after rotation (cells)
  function hquExt(g) { const it = hquIt(g.id) || { w: 1, d: 1 }, a = (g.r | 0) * Math.PI / 4, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [it.w * c + it.d * s, it.w * s + it.d * c]; }
  const hquR2 = v => Math.round(v * 100) / 100;
  // grid snap on: a footprint edge on the 0.5-cell grid and 90° turns; off: 0.1 cells and 45° turns
  function hquSnap(g) {
    const q = g.id ? hquX('hqSnap', Object.assign({}, g)) : null; if (q && isFinite(q.x) && isFinite(q.z)) { g.x = q.x; g.z = q.z; g.r = q.r; return g; }   // CORE's own snap, the same one it checks with
    if (hquGrid()) { g.r = (Math.round((g.r | 0) / 2) * 2) % 8; const [ex, ez] = hquExt(g); g.x = hquR2(Math.round((g.x - ex / 2) * 2) / 2 + ex / 2); g.z = hquR2(Math.round((g.z - ez / 2) * 2) / 2 + ez / 2); }
    else { g.x = hquR2(Math.round(g.x * 10) / 10); g.z = hquR2(Math.round(g.z * 10) / 10); }
    return g;
  }
  // the middle of the 3D view left free by the bars (where a new ghost appears)
  function hquViewMid() {
    const top = hquE('hqTop').getBoundingClientRect().bottom; let bot = innerHeight;
    for (const id of ['hqPB', 'hqSB', 'hqSheet', 'hqTabs']) { const e = hquE(id); if (e && !e.classList.contains('hq-hide')) { const r = e.getBoundingClientRect(); if (r.height) bot = Math.min(bot, r.top); } }
    return [innerWidth / 2, (top + Math.max(top + 60, bot)) / 2];
  }
  function hquPickAt(cx, cy, y) { const p = hquX('hqPick', cx, cy, y === undefined ? HQU.story : y); return p || null; }
  function hquPlaceStart(id, o) {
    o = o || {}; const it = hquIt(id); if (!it) { hqToast('That piece is not in the catalog', 'cross'); return; }
    if (HQU.def) { hqToast('Not while the dead are at the gates', 'shield'); hquSnd('err'); return; }
    if (it.ret) { hqToast(it.n + ' is no longer sold', 'lock'); hquSnd('err'); return; }
    const lk = hquStoN(id) < 1 ? hquStageLock(it) || hquLockOf(id) : null;
    if (lk) { hqToast(it.n + ': ' + (lk.text || 'Locked'), 'lock'); hquSnd('err'); return; }
    if (HQU.sel !== null) hquDeselect(true);
    if (!HQU.tab || !/build|decorate/.test(HQU.tab)) { const c = hquCatOf(it.cat); HQU.tab = HQ.tab = c && c.tab || 'build'; HQ.mode = 'build'; hquCamSet('orbit'); }
    const y = hquGroundOnly(it) ? 0 : cl(o.y !== undefined ? o.y : HQU.story, 0, 3);
    const g = { id, x: 0, z: 0, y, r: o.r | 0, c: o.c | 0 };
    if (o.x !== undefined) { g.x = o.x; g.z = o.z; }
    else { const [mx, my] = hquViewMid(), p = hquPickAt(mx, my, y); if (p && p.cell) { g.x = p.cell[0]; g.z = p.cell[1]; } }
    // never start outside the land (on a short screen the middle of the view can be past the plot's far edge)
    const half = typeof hqLandHalf === 'function' ? hquTry(() => hqLandHalf(), 0) : 0, m = Math.max(0, half - Math.max(it.w || 1, it.d || 1) / 2 - .5);
    if (half > 0) { g.x = cl(g.x, -m, m); g.z = cl(g.z, -m, m); }
    hquSnap(g); HQU.g = g; HQU.pm = 'new'; HQU.colOpen = false; HQU.story = y; HQ.story = y; hquX('hqStoryView', y);
    hquLayout(); hquCheck(); hquPBDraw(); hquTabsDraw(); hquSnd('pick');
  }
  function hquMoveStart(u) {
    const o = hquObjOf(u); if (!o) return;
    HQU.sel = null; HQ.sel = null; hquX('hqHighlight', null);
    HQU.g = { id: o.id, x: o.x, z: o.z, y: o.y | 0, r: o.r | 0, c: o.c | 0, u }; HQU.pm = 'move'; HQU.colOpen = false; HQU.story = o.y | 0; hquX('hqStoryView', HQU.story);
    hquLayout(); hquCheck(); hquPBDraw(); hquSnd('pick');
  }
  function hquGhostCancel(quiet) {
    const g = HQU.g; HQU.g = null; HQU.drag = null; hquX('hqSetPreview', null);
    if (!quiet && g && HQU.pm === 'move' && g.u !== undefined && hquObjOf(g.u)) { hquSelect(g.u); return; }
    if (!quiet) { hquLayout(); hquRender(); hquSnd('drop'); }
  }
  // is it allowed where it is? WORLD tints the ghost from the same answer
  function hquCheck() {
    const g = HQU.g; if (!g) return; const v = hquX('hqValid', Object.assign({}, g), g.u !== undefined ? { ignore: g.u } : undefined) || { ok: false, why: hquHas('hqValid') ? 'error' : 'busy' };
    HQU.ok = v; hquX('hqSetPreview', Object.assign({}, g)); hquPBLite();
  }
  function hquPBDraw() {
    const b = hquE('hqPB'), g = HQU.g; if (!b || !g) return; const it = hquIt(g.id) || { n: g.id }, cols = Array.isArray(it.cols) ? it.cols : [];
    b.innerHTML = `<div class="hq-bi"><span class="pic">${hquTh(g.id, g.c, 'box').replace('class="th"', 'class="th" style="display:block;width:100%;height:100%"')}</span><span class="tx"><b>${esc(it.n)}</b><span class="v"></span></span><span class="hq-m y" id="hqPBn"></span></div>
      ${HQU.colOpen && cols.length ? `<div class="hq-sw" role="radiogroup" aria-label="Colour">${cols.map((c, i) => `<button class="${i === (g.c | 0) ? 'on' : ''}" style="background:${esc(c)}" data-a="gcol:${i}" aria-label="Colour ${i + 1}"></button>`).join('')}</div>` : ''}
      <div class="hq-br"><button class="hq-ib" data-a="gcancel" aria-label="Cancel">${IC('close')}<small>CANCEL</small></button><button class="hq-ib" data-a="rot" aria-label="Rotate">${IC('rotate')}<small>ROTATE</small></button>${cols.length > 1 ? `<button class="hq-ib${HQU.colOpen ? ' on' : ''}" data-a="colour" aria-label="Colour">${IC('paint')}<small>COLOUR</small></button>` : ''}<button class="go" data-a="place"></button></div>`;
    for (const el of b.querySelectorAll('[data-th]')) hqupWant(el);
    hquPBLite(); hquRailDraw();
  }
  // while dragging only the words and colours change (no re-render: the drag stays smooth)
  function hquPBLite() {
    const b = hquE('hqPB'), g = HQU.g; if (!b || !g) return; const v = HQU.ok || {}, st = hquStoN(g.id), mv = HQU.pm === 'move', pr = hquPriceOf(g.id);
    const s = b.querySelector('.tx .v'); if (s) { s.className = 'v ' + (v.ok ? 'ok' : 'bad'); s.innerHTML = v.ok ? IC('tick') + ' Fits here' + (g.y ? ' · story ' + (g.y + 1) : '') : IC('cross') + ' ' + esc(hquVW(v.why)); }
    const n = hquE('hqPBn'); if (n) n.innerHTML = mv ? `${IC('move')}MOVING` : st > 0 ? `${IC('box')}${st} stored` : pr > 0 ? `${hquGI()}${fmt(pr)}` : '';
    const go = b.querySelector('.go'); if (!go) return;
    go.classList.toggle('bad', !v.ok);
    go.innerHTML = !v.ok ? `CAN'T PLACE<small>${esc(hquVW(v.why))}</small>` : mv ? 'MOVE HERE' : st > 0 ? `PLACE<small>${st} in storage</small>` : `BUY & PLACE<small>${hquGI()}${fmt(pr)}</small>`;
  }
  // walls and gates turn in 90° steps whatever the grid setting
  const hquRotStep = id => { const it = hquIt(id); return hquGrid() || (it && (it.fort === 'wall' || it.fort === 'gate')) ? 2 : 1; };
  function hquRotate() {
    const g = HQU.g; if (!g) return; g.r = ((g.r | 0) + hquRotStep(g.id)) % 8; if (hquRotStep(g.id) === 2) g.r = (Math.round(g.r / 2) * 2) % 8; hquSnap(g); hquCheck(); hquSnd('rot');
  }
  function hquPlaceGo() {
    const g = HQU.g; if (!g || HQU.busy) return;
    if (!HQU.ok || !HQU.ok.ok) { const go = hquE('hqPB').querySelector('.go'); if (go) { go.classList.remove('shake'); void go.offsetWidth; go.classList.add('shake'); } hqToast(hquVW(HQU.ok && HQU.ok.why), 'cross'); hquSnd('err'); return; }
    if (HQU.pm === 'move') {
      const o = hquObjOf(g.u); if (!o) { hquGhostCancel(true); hquLayout(); return; }
      const a = { x: o.x, z: o.z, y: o.y | 0, r: o.r | 0 }, b = { x: g.x, z: g.z, y: g.y, r: g.r };
      if (!hquX('hqMove', g.u, b)) { hqToast('Can’t move it there', 'cross'); hquSnd('err'); return; }
      hquHis({ k: 'move', u: g.u, a, b });
      const c0 = o.c | 0; if (c0 !== (g.c | 0) && hquX('hqRecolor', g.u, g.c) !== false) hquHis({ k: 'col', u: g.u, a: c0, b: g.c | 0 });
      const u = g.u; HQU.g = null; hquX('hqSetPreview', null); hquSelect(u); return;
    }
    if (hquStoN(g.id) > 0) { hquDoPlace(); return; }
    if (HQU.buying) return;
    const it = hquIt(g.id) || { n: g.id }, lk = hquStageLock(it) || hquLockOf(g.id); if (lk) { hqToast(lk.text || 'Locked', 'lock'); hquSnd('err'); return; }
    hquBuyAsk(g.id, g.c, () => hquDoPlace());
  }
  // the purchase confirmation ("Buy Scrap Watchtower for 40 Red Gems?" BUY / CANCEL): one purchase per card, none while one is in flight
  function hquBuyAsk(id, c, then, title) {
    if (HQU.buying || HQU.dlg) return false;
    const it = hquIt(id) || { n: id }, g = hquPriceOf(id); let used = false;
    const multi = !it.fort || it.fort === 'wall' || it.fort === 'barr' || it.fort === 'deco' || it.fort === 'light';
    hqConfirm({ title: title || `Buy ${it.n} for ${fmt(g)} Red Gem${g === 1 ? '' : 's'}?`, id, c: c | 0, gem: g, multi, text: hquStatsOf(it).map(([k, v]) => k.charAt(0) + k.slice(1).toLowerCase() + ' ' + v).join(' · '),
      ok: n => { if (used || HQU.buying) return; used = true; if (hquBuyN(id, n)) then && hquTry(then); } });
    return true;
  }
  // pays (CORE refuses double taps too); purchases are never undone. HQU.buying blocks a second purchase for a moment
  function hquBuyN(id, n) {
    if (HQU.buying) return false; HQU.buying = true; clearTimeout(HQU.buyT); HQU.buyT = setTimeout(() => { HQU.buying = false; }, 700);
    const ok = hquX('hqBuy', id, n || 1);
    if (!ok) { const c = hquX('hqCanBuy', id, n || 1), w = c && c.why; hqToast(w === 'gems' ? 'Not enough Red Gems' : w === 'locked' ? 'Locked' : w === 'busy' ? 'Hold on, that purchase is still going through' : w ? hquVW(w) : 'Could not buy that', 'cross'); hquSnd('err'); return false; }
    hquSnd('buy'); return true;
  }
  function hquDoPlace() {
    const g = HQU.g; if (!g) return;
    const o = hquX('hqPlace', { id: g.id, x: g.x, z: g.z, y: g.y, r: g.r, c: g.c });
    if (!o) { const v = hquX('hqValid', Object.assign({}, g)) || {}; hqToast(v.ok === false ? hquVW(v.why) : 'Couldn’t place it', 'cross'); hquSnd('err'); hquCheck(); return; }
    hquHis({ k: 'place', u: o.u, o: { id: o.id, x: o.x, z: o.z, y: o.y | 0, r: o.r | 0, c: o.c | 0 } });
    // ready for the next one: one footprint along the piece's own x (walls and fences go on in a row)
    const it = hquIt(g.id) || { w: 1 }, a = g.r * Math.PI / 4; g.x += it.w * Math.cos(a); g.z -= it.w * Math.sin(a); hquSnap(g);
    hquCheck(); hquPBDraw();
  }
  function hquStory(d) {
    const g = HQU.g, it = g ? hquIt(g.id) : null;
    if (g && hquGroundOnly(it)) { hqToast('This one stands on the ground only', 'cross'); hquSnd('err'); return; }
    const y = cl(HQU.story + d, 0, 3); if (y === HQU.story) return; HQU.story = y; HQ.story = y; hquX('hqStoryView', y);
    if (g) { g.y = y; hquCheck(); hquPBLite(); }
    hquRailDraw(); hquSnd('rot');
  }
  function hquRailDraw() {
    const r = hquE('hqRail'); if (!r) return; const s = HQU.story;
    r.innerHTML = `<button class="hq-ib" data-a="undo" aria-label="Undo"${HQU.his.length ? '' : ' disabled'}>${IC('undo')}</button><button class="hq-ib" data-a="redo" aria-label="Redo"${HQU.red.length ? '' : ' disabled'}>${IC('redo')}</button>
      ${hquFortCat() ? '' : `<button class="hq-ib" data-a="sup" aria-label="Story up"${s >= 3 ? ' disabled' : ''}>${IC('up')}</button><span class="lv">${s ? 'STORY<br>' + (s + 1) : 'GROUND'}</span><button class="hq-ib" data-a="sdown" aria-label="Story down"${s <= 0 ? ' disabled' : ''}>${IC('down')}</button>`}
      <button class="hq-ib${hquGrid() ? ' on' : ''}" data-a="grid" aria-label="Grid snap" aria-pressed="${hquGrid()}">${IC('snap')}</button>`;
    // the pick-up tool, always on the rail while Build or Decorate is open (it glows until it has been used once)
    if (/^(build|decorate)$/.test(HQU.tab || '') && !HQU.g && !(HQU.intro && !HQU.pick && HQU.sel === null)) { let seen = true; try { seen = !!localStorage.getItem('wcPickSeen'); } catch (e) {}
      r.insertAdjacentHTML('afterbegin', `<button class="hq-ib pkb${HQU.pick ? ' on' : seen ? '' : ' new'}" data-a="${HQU.pick ? 'pickdone' : 'pickup'}" aria-label="${HQU.pick ? 'Done picking up' : 'Pick-up tool: tap builds to put them in storage'}">${IC(HQU.pick ? 'tick' : 'store')}<small>${HQU.pick ? 'DONE' : 'PICK UP'}</small></button>`); }
  }

  /* ---------- a placed thing, selected: move, rotate, colour, duplicate, store, info ---------- */
  function hquSelect(u) {
    const o = hquObjOf(u); if (!o) return; if (HQU.g) { HQU.g = null; hquX('hqSetPreview', null); }
    HQU.sel = u; HQ.sel = u; HQU.colOpen = false; hquX('hqHighlight', u);
    if (o.y !== undefined && (o.y | 0) !== HQU.story) { HQU.story = o.y | 0; HQ.story = HQU.story; hquX('hqStoryView', HQU.story); }
    hquLayout(); hquSBDraw(); hquSnd('pick');
  }
  function hquDeselect(quiet) { HQU.sel = null; HQ.sel = null; HQU.colOpen = false; hquX('hqHighlight', null); if (!quiet) { hquLayout(); hquRender(); } }
  function hquSBDraw() {
    const b = hquE('hqSB'), o = hquObjOf(HQU.sel); if (!b) return; if (!o) { hquDeselect(); return; }
    const it = hquIt(o.id) || { n: o.id }, cols = Array.isArray(it.cols) ? it.cols : [], st = hquStoN(o.id), use = hquX('hqUseLabel', o.u);
    const tb = hquTierOf(it), SX = hquStatsOf(it), sub = [tb, SX.map(([k, v]) => k + ' ' + v).join(' · ')].filter(Boolean).join(' · ');
    b.innerHTML = `<div class="hq-bi"><span class="pic">${hquTh(o.id, o.c, 'box').replace('class="th"', 'class="th" style="display:block;width:100%;height:100%"')}</span><span class="tx"><b>${esc(it.n)}</b><span>${o.y ? 'Story ' + ((o.y | 0) + 1) + ' · ' : ''}${sub ? esc(sub) + (st ? ' · ' + st + ' stored' : '') : st ? st + ' more in storage' : hquRar(it.rar).n}</span></span>${hquUpBtn(o)}<button class="hq-ib" data-a="desel" aria-label="Done">${IC('tick')}</button></div>
      ${HQU.colOpen && cols.length ? `<div class="hq-sw">${cols.map((c, i) => `<button class="${i === (o.c | 0) ? 'on' : ''}" style="background:${esc(c)}" data-a="scol:${i}" aria-label="Colour ${i + 1}"></button>`).join('')}</div>` : ''}
      <div class="hq-sa"${cols.length > 1 || !it.fort ? '' : ' style="grid-template-columns:repeat(5,minmax(0,1fr))"'}><button class="hq-ib" data-a="smove">${IC('move')}<small>MOVE</small></button><button class="hq-ib" data-a="srot">${IC('rotate')}<small>ROTATE</small></button>${cols.length > 1 || !it.fort ? `<button class="hq-ib${HQU.colOpen ? ' on' : ''}" data-a="scolour"${cols.length > 1 ? '' : ' disabled'}>${IC('paint')}<small>COLOUR</small></button>` : ''}<button class="hq-ib" data-a="sdup">${IC('copy')}<small>COPY</small></button><button class="hq-ib red" data-a="sstore">${IC('store')}<small>REMOVE</small></button><button class="hq-ib" data-a="sinfo">${use ? IC('hand') || IC('info') : IC('info')}<small>${use ? 'USE' : 'INFO'}</small></button></div>`;
    for (const el of b.querySelectorAll('[data-th]')) hqupWant(el); hquRailDraw();
  }
  // the UPGRADE button of a placed piece: "UPGRADE to T3 · 10", or disabled with the reason (max, stage, gems)
  function hquUpBtn(o) {
    const U = hquUpInf(o.id); if (!U || !U.chain) return '';
    if (U.max) return `<button class="hq-upb mx" disabled aria-label="Max level">${IC('star')}<span>MAX LEVEL</span></button>`;
    const lbl = hquNextLbl(U.it, U.nit), gems = hquGemN(), stg = U.stage > hquStageI(), poor = gems < U.cost;
    const why = stg ? 'Needs ' + hquStN(U.stage) : poor ? 'Need ' + fmt(U.cost - gems) + ' more' : '';
    return `<button class="hq-upb" data-a="supg" aria-label="Upgrade to ${esc(lbl)} for ${U.cost} Red Gems"${why ? ' disabled' : ''}>${IC('up')}<span>UPGRADE to ${esc(lbl)}</span><span class="c">${hquGI()}${fmt(U.cost)}</span>${why ? `<small>${esc(why)}</small>` : ''}</button>`;
  }
  // confirm, then hqUpgrade(u): before → after stats, the cost and the balance after
  function hquUpAsk(u) {
    const o = hquObjOf(u); if (!o || HQU.upBusy || HQU.dlg) return false; const U = hquUpInf(o.id); if (!U || !U.chain) return false;
    if (U.max) { hqToast(U.it.n + ' is at its top level', 'star'); return false; }
    if (U.stage > hquStageI()) { hqToast('Upgrade needs ' + hquStN(U.stage), 'lock'); hquSnd('err'); return false; }
    const have = hquGemN(), can = have >= U.cost, A = hquStatsOf(U.it), B = hquStatsOf(U.nit), lbl = hquNextLbl(U.it, U.nit), cur = hquTierOf(U.it);
    const rows = B.map(([k, v], i) => `<span>${k}</span><b>${esc(A[i] ? A[i][1] : '-')}</b><em>${IC('chevR')}</em><b class="up">${esc(v)}</b>`).join('');
    let used = false;
    hqDialog({ title: `Upgrade to ${U.nit.n} for ${fmt(U.cost)} Red Gem${U.cost === 1 ? '' : 's'}?`, html: `<div class="hq-cf"><span class="pic">${hquTh(U.next, o.c).replace('class="th"', 'class="th" style="display:block;width:100%;height:100%"')}</span><div class="hq-t">${esc(cur || '')}${cur ? ' ' : ''}${IC('chevR')} <b>${esc(lbl)}</b> · stays where it stands</div>${rows ? `<div class="hq-cmp">${rows}</div>` : ''}
      <div class="bal"><span>Your Red Gems</span><b>${hquGI()}${fmt(have)}</b><span>After upgrading</span><b class="${can ? '' : 'no'}">${hquGI()}${can ? fmt(have - U.cost) : 'need ' + fmt(U.cost - have) + ' more'}</b></div></div>`,
      buttons: [{ label: can ? 'UPGRADE · ' + fmt(U.cost) : 'NOT ENOUGH', icon: can ? 'rgem' : 'lock', cls: can ? 'ok' : 'off', off: !can, act: () => { if (used) return; used = true; hquUpGo(u); } }, { label: 'CANCEL' }] });
    return true;
  }
  function hquUpGo(u) {
    if (HQU.upBusy) return null; const o = hquObjOf(u); if (!o) return null;
    if (!hquHas('hqUpgrade')) { hqToast('Upgrades are not ready yet', 'cross'); return null; }
    HQU.upBusy = true; setTimeout(() => { HQU.upBusy = false; }, 600);
    const r = hquX('hqUpgrade', u) || { ok: false, why: 'error' };
    if (!r.ok) { hqToast(r.why === 'gems' ? 'Not enough Red Gems' : r.why === 'stage' ? 'Your fortress stage is too low' : r.why === 'max' ? 'Already at the top level' : 'Couldn’t upgrade that', 'cross'); hquSnd('err'); if (HQU.sel === u) hquSBDraw(); return r; }
    const n = hquObjOf(u), it = hquIt(n ? n.id : r.id) || { n: 'it' };
    hquSnd('buy'); if (typeof SFX === 'function' && hquSfxOn()) hquTry(() => SFX('unlock'));
    hqToast('Upgraded: ' + it.n + (hquTierOf(it) ? ' (' + hquTierOf(it) + ')' : ''), 'up');
    hquX('hqHighlight', u);
    if (HQU.sel === u) { hquSBDraw(); const b = hquE('hqSB'); if (b && !hquRed()) { b.classList.remove('upfl'); void b.offsetWidth; b.classList.add('upfl'); setTimeout(() => b.classList.remove('upfl'), 800); } }
    hquTop(); return r;
  }
  function hquSelRotate() {
    const o = hquObjOf(HQU.sel); if (!o) return; const a = { x: o.x, z: o.z, y: o.y | 0, r: o.r | 0 }, g = Object.assign({ id: o.id, c: o.c }, a);
    g.r = ((g.r | 0) + hquRotStep(o.id)) % 8; if (hquRotStep(o.id) === 2) hquSnap(g);
    const b = { x: g.x, z: g.z, y: g.y, r: g.r };
    if (!hquX('hqMove', o.u, b)) { const v = hquX('hqValid', Object.assign({}, g), { ignore: o.u }) || {}; hqToast('Can’t turn it here: ' + hquVW(v.why).toLowerCase(), 'cross'); hquSnd('err'); return; }
    hquHis({ k: 'move', u: o.u, a, b }); hquSnd('rot'); hquSBDraw();
  }
  function hquSelColour(c) { const o = hquObjOf(HQU.sel); if (!o || (o.c | 0) === c) return; const c0 = o.c | 0; if (hquX('hqRecolor', o.u, c) === false) return; hquHis({ k: 'col', u: o.u, a: c0, b: c }); hquSnd('rot'); hquSBDraw(); }
  function hquSelDup() {
    const o = hquObjOf(HQU.sel); if (!o) return; const it = hquIt(o.id) || { w: 1 }, a = (o.r | 0) * Math.PI / 4;
    const at = { x: o.x + it.w * Math.cos(a), z: o.z - it.w * Math.sin(a), y: o.y | 0, r: o.r | 0, c: o.c | 0 };
    if (hquStoN(o.id) > 0) { hquPlaceStart(o.id, at); return; }
    if (it.ret || it.hide) { hqToast(it.ret ? 'No longer sold' : 'Buy the base level and upgrade it', 'lock'); hquSnd('err'); return; }
    const lk = hquStageLock(it) || hquLockOf(o.id); if (lk) { hqToast(lk.text || 'Locked', 'lock'); hquSnd('err'); return; }
    hquBuyAsk(o.id, o.c, () => hquPlaceStart(o.id, at), `Another ${it.n} for ${fmt(hquPriceOf(o.id))} Red Gem${hquPriceOf(o.id) === 1 ? '' : 's'}?`);
  }
  function hquSelStore() {
    const o = hquObjOf(HQU.sel); if (!o) return; const snap = { id: o.id, x: o.x, z: o.z, y: o.y | 0, r: o.r | 0, c: o.c | 0 };
    const it = hquIt(o.id) || { n: 'It' }, back = hquX('hqSellPrice', o.id) || 0;
    const keep = () => { if (!hquObjOf(o.u)) return; if (hquX('hqStore', o.u) === false) { hqToast('Can’t store that now', 'cross'); return; }
      hquHis({ k: 'store', u: o.u, o: snap }); hquSnd('store'); hqToast(it.n + ' went to storage', 'store'); hquDeselect(); };
    if (!back) { keep(); return; }   // a reward piece with no gem price: it can only go to storage
    const sell = () => { if (!hquObjOf(o.u)) return; const n = hquX('hqSell', o.u); if (!n) { hqToast('Can’t sell that now', 'cross'); return; }
      // a sold piece is gone: drop undo steps that point at it
      HQU.his = HQU.his.filter(e => e.u !== o.u); HQU.red.length = 0; hquRailDraw();
      hquSnd('buy'); hqToast('Sold ' + it.n + ' for ' + fmt(n) + ' Red Gem' + (n === 1 ? '' : 's'), 'gem'); hquDeselect(); };
    hqDialog({ title: 'Take down ' + it.n + '?', html: `<div class="hq-cf"><span class="pic">${hquTh(o.id, o.c)}</span></div><p style="margin:10px 0 0;text-align:center">Keep it in storage to place again later, or scrap it for <b>${fmt(back)} Red Gem${back === 1 ? '' : 's'}</b> (half of what went into it).</p>`,
      buttons: [{ label: 'KEEP IN STORAGE', icon: 'store', cls: 'pri', act: keep }, { label: 'SELL FOR ' + fmt(back), icon: 'rgem', act: sell }] });
  }
  // the pick-up tool: while it is on, every build tapped goes straight to storage (undo brings it back)
  function hquPick(on) {
    if (on && HQU.g) hquGhostCancel(true); if (HQU.sel !== null) hquDeselect(true);
    HQU.pick = !!on; HQU.pickN = 0; if (on) try { localStorage.setItem('wcPickSeen', '1'); } catch (e) {} hquX('hqHighlight', null); hquSnd(on ? 'pick' : 'rot'); hquLayout(); if (!on) hquRender();
  }
  function hquPKDraw() {
    const b = hquE('hqPK'); if (!b) return; const n = HQU.pickN;
    b.innerHTML = `<div class="pkr"><span class="hq-ic">${IC('store')}</span><span>PICK-UP TOOL<small>${n ? n + ' build' + (n === 1 ? '' : 's') + ' put in storage. Tap more, or Undo.' : 'Tap any build to put it in your storage.'}</small></span><button class="u-btn ok" data-a="pickdone">DONE</button></div>`;
  }
  function hquPickTap(u) {
    const o = hquObjOf(u); if (!o) return; const it = hquIt(o.id) || { n: 'It' }, snap = { id: o.id, x: o.x, z: o.z, y: o.y | 0, r: o.r | 0, c: o.c | 0 };
    if (hquX('hqStore', o.u) === false) { hqToast('Can’t pick up ' + it.n, 'cross'); hquSnd('err'); return; }
    hquHis({ k: 'store', u: o.u, o: snap }); HQU.pickN++; hquSnd('store'); hqToast(it.n + ' → storage', 'store'); hquPKDraw();
  }
  function hquInfo(u) {
    const o = hquObjOf(u); if (!o) return; const it = hquIt(o.id) || { n: o.id }, r = hquRar(it.rar), c = hquCatOf(it.cat), use = hquX('hqUseLabel', o.u);
    const facts = [['Category', c ? c.n : hquCap(it.cat)], ['Rarity', `<span style="color:${r.c}">${esc(r.n)}</span>`], ['Size', `${it.w} × ${it.d} cells${it.st ? ' · ' + it.st + ' stor' + (it.st === 1 ? 'y' : 'ies') : ''}`], ['Price', it.gem ? hquGI() + ' ' + fmt(hquPriceOf(o.id)) : 'Not sold'], ['Owned', `${hquOwnN(o.id)} (${hquPlN(o.id)} placed)`]];
    if (it.fort) { facts.splice(1, 1); const tb = hquTierOf(it); if (tb) facts.splice(1, 0, [it.fort === 'wall' || it.fort === 'gate' ? 'Tier' : 'Level', tb]);
      const d = it.def; if (d) facts.push(['Range', (+d.range || 0) + ' cells'], ['Damage', String(d.dmg || 0) + (d.splash ? ' · splash' : '')], ['Rate', (+d.rate || 0) + ' per second']); else if (it.whp) facts.push(['Wall HP', fmt(it.whp)]);
      const sp = hquX('hqSellPrice', o.id); if (typeof sp === 'number') facts.push(['Sells for', hquGI() + ' ' + fmt(sp)]); }
    if (it.cap) facts.push([it.fort ? 'Houses' : 'Homes', it.cap + ' survivor' + (it.cap === 1 ? '' : 's')]);
    hqDialog({ title: it.n, html: `<div class="hq-cf"><span class="pic">${hquTh(o.id, o.c).replace('class="th"', 'class="th" style="display:block;width:100%;height:100%"')}</span></div><div class="bal" style="display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin-top:10px;padding:10px;border-radius:12px;background:#0e1014">${facts.map(([k, v]) => `<span class="hq-t">${k}</span><b style="text-align:right;font:400 14px/1.2 var(--u-fh)">${v}</b>`).join('')}</div>`,
      buttons: use ? [{ label: String(use).toUpperCase(), icon: 'chevR', cls: 'pri', act: () => { hquDeselect(); hquX('hqUse', o.u); } }] : [{ label: 'OK', cls: 'pri' }] });
  }

  /* ---------- undo / redo: places, moves, turns, stores and colours (never purchases: undoing a place puts the copy in storage) ---------- */
  function hquHis(e) { HQU.his.push(e); if (HQU.his.length > 100) HQU.his.shift(); HQU.red.length = 0; hquRailDraw(); }
  function hquRemap(a, b) { for (const e of HQU.his.concat(HQU.red)) if (e.u === a) e.u = b; if (HQU.sel === a) HQU.sel = b; }
  function hquHisDo(e, back) {
    if (e.k === 'place' || e.k === 'store') {
      const put = e.k === 'place' ? !back : back;   // place forward / store back = put it out again
      if (!put) { hquX('hqStore', e.u); return !hquObjOf(e.u); }
      const o = hquX('hqPlace', Object.assign({}, e.o)); if (!o) return false; hquRemap(e.u, o.u); return true;
    }
    if (e.k === 'move') return !!hquX('hqMove', e.u, Object.assign({}, back ? e.a : e.b));
    if (e.k === 'col') return hquX('hqRecolor', e.u, back ? e.a : e.b) !== false;
    return false;
  }
  function hquUndo() { const e = HQU.his.pop(); if (!e) return; if (HQU.g && HQU.pm === 'move') hquGhostCancel(true); if (hquHisDo(e, true)) { HQU.red.push(e); hquSnd('rot'); hqToast('Undone', 'undo'); } else { hqToast('Can’t undo that any more', 'cross'); hquSnd('err'); } hquAfterHis(); }
  function hquRedo() { const e = HQU.red.pop(); if (!e) return; if (HQU.g && HQU.pm === 'move') hquGhostCancel(true); if (hquHisDo(e, false)) { HQU.his.push(e); hquSnd('rot'); hqToast('Redone', 'redo'); } else { hqToast('Can’t redo that here', 'cross'); hquSnd('err'); } hquAfterHis(); }
  function hquAfterHis() { if (HQU.sel !== null && !hquObjOf(HQU.sel)) hquDeselect(true); hquLayout(); if (HQU.g) { hquCheck(); hquPBDraw(); } else if (HQU.sel !== null) hquSBDraw(); else hquRender(); hquRailDraw(); }

  /* ---------- input: walk mode goes to the world; build and view modes drag the ghost and move the camera ---------- */
  function hqPointer(type, x, y, e) {
    if (HQU.trace) HQU.trace.push([type, HQ.on, HQU.show, HQ.mode, HQU.tab, e && e.pointerType, e && e.isPrimary, e && Math.round(e.timeStamp)].join(','));
    if (!HQ.on || HQU.show || HQ.mode === 'show' || HQ.mode === 'act') return;
    const cx = e && e.clientX !== undefined ? e.clientX : x, cy = e && e.clientY !== undefined ? e.clientY : y, id = e && e.pointerId !== undefined ? e.pointerId : 0;
    if ((HQ.mode === 'walk' || !HQU.tab || HQU.tab === 'showcase' && HQU.cam === 'walk') && !HQU.hide) { hquX('hqWorldPointer', type, x, y, e); return; }
    hquCamPtr(type, cx, cy, id, e);
  }
  // one finger on the ghost drags it; one finger elsewhere pans; two fingers pinch (zoom) and twist (turn); a quick tap picks
  function hquCamPtr(type, cx, cy, id, e) {
    const P = HQU.ptr;
    if (type === 'down') {
      if (!e || e.isPrimary !== false) { P.clear(); HQU.pinch = null; HQU.drag = null; }   // a new first finger: forget pointers whose 'up' went elsewhere
      P.set(id, { sx: cx, sy: cy, x: cx, y: cy, t0: e && e.timeStamp || performance.now(), moved: false, rb: e && e.pointerType === 'mouse' && e.button === 2 });
      if (P.size >= 2) { HQU.drag = null; const [a, b] = [...P.values()]; HQU.pinch = { d: Math.max(20, hyp(a.x - b.x, a.y - b.y)), a: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; return; }
      const g = HQU.g; if (g && !HQU.hide) { const p = hquPickAt(cx, cy, g.y); if (p && p.cell && hquOnGhost(g, p.cell[0], p.cell[1])) HQU.drag = { id, ox: p.cell[0] - g.x, oz: p.cell[1] - g.z }; }
      return;
    }
    const p = P.get(id);
    if (type === 'move') {
      if (!p) return; const dx = cx - p.x, dy = cy - p.y; p.x = cx; p.y = cy; if (hyp(cx - p.sx, cy - p.sy) > 8) p.moved = true;
      if (HQU.drag && HQU.drag.id === id) {
        const g = HQU.g; if (!g) { HQU.drag = null; return; } const q = hquPickAt(cx, cy, g.y); if (!q || !q.cell) return;
        const nx = q.cell[0] - HQU.drag.ox, nz = q.cell[1] - HQU.drag.oz, n = hquSnap({ id: g.id, x: nx, z: nz, r: g.r });
        if (n.x !== g.x || n.z !== g.z) { g.x = n.x; g.z = n.z; hquCheck(); if (hquSfxOn() && performance.now() - (HQU.tk || 0) > 60) { HQU.tk = performance.now(); hquSnd('tick'); } }
        return;
      }
      if (HQU.pinch && P.size >= 2) {
        const [a, b] = [...P.values()], d = Math.max(20, hyp(a.x - b.x, a.y - b.y)), an = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, k = HQU.pinch;
        let da = an - k.a; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
        hquX('hqCamGesture', { zoom: d / Math.max(1, k.d), rot: da, pan: [mx - k.mx, my - k.my] }); k.d = d; k.a = an; k.mx = mx; k.my = my; return;
      }
      if (p.moved && P.size === 1) { if (p.rb || (e && e.shiftKey)) hquX('hqCamGesture', { rot: dx * .01, tilt: dy * .006 }); else hquX('hqCamGesture', { pan: [dx, dy] }); }
      return;
    }
    // up / cancel
    P.delete(id);
    if (HQU.drag && HQU.drag.id === id) { HQU.drag = null; hquSnd('drop'); hquPBLite(); return; }
    if (HQU.pinch) { if (P.size < 2) HQU.pinch = null; return; }
    if (!p || p.moved || (e && e.type === 'pointercancel') || (e && e.timeStamp || performance.now()) - p.t0 > 500) return;   // event times, so a slow frame doesn't turn a tap into a hold
    hquTap(cx, cy);
  }
  function hquOnGhost(g, px, pz) {
    const it = hquIt(g.id) || { w: 1, d: 1 }, a = (g.r | 0) * Math.PI / 4, dx = px - g.x, dz = pz - g.z;
    const lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
    return Math.abs(lx) <= Math.max(1, it.w / 2 + .6) && Math.abs(lz) <= Math.max(1, it.d / 2 + .6);
  }
  function hquTap(cx, cy) {
    if (HQU.hide) { hquHideUi(false); return; }
    const build = HQ.mode === 'build', g = HQU.g, p = hquPickAt(cx, cy, g ? g.y : HQU.story); if (!p) return;
    const hit = p.hit || null, hu = hit && typeof hit.u === 'number' ? hit.u : typeof hit === 'number' ? hit : null;
    if (g) { if (p.cell) { g.x = p.cell[0]; g.z = p.cell[1]; hquSnap(g); hquCheck(); hquSnd('drop'); } return; }
    if (hit && hit.npc !== undefined) { hquX('hqTalk', hit.npc); return; }
    if (build && HQU.pick) { if (hu !== null) hquPickTap(hu); return; }
    if (build) { if (hu !== null) hquSelect(hu); else if (HQU.sel !== null) hquDeselect(); return; }
    if (hu !== null) { if (hquX('hqUse', hu) === false) { const o = hquObjOf(hu), it = o && hquIt(o.id); if (it) hqToast(it.n, 'info'); } }
  }

  /* ---------- Expand: the 10 land levels ---------- */
  function hquVExpand() {
    const h = hquSv() || {}, cur = h.land || 1, I = hquX('hqExpandInfo') || {}, L = typeof HQ_LAND !== 'undefined' ? HQ_LAND : [], gems = hquGemN();
    let b = '<div class="hq-list">';
    for (const d of L) {
      const done = d.l <= cur, next = d.l === cur + 1, cost = next && typeof I.gem === 'number' ? I.gem : d.gem;
      const st = done ? (d.l === cur ? `<span class="hq-m y">${IC('pin')}YOU ARE HERE</span>` : `<span class="hq-m" style="color:var(--u-lime)">${IC('tick')}DONE</span>`) : next ? `<span class="hq-m y">${IC('chevR')}NEXT</span>` : `<span class="hq-m">${IC('lock')}LOCKED</span>`;
      b += `<div class="hq-c${next ? ' gold' : d.l === cur ? ' cur' : done ? '' : ' dim'}"><div class="hq-row"><span class="hq-ic" style="color:var(--u-gold);font:400 18px/1 var(--u-fh)">${d.l}</span><div class="hq-f"><div class="hq-n">${esc(d.n)}</div><div class="hq-t">${d.s} × ${d.s} cells${d.l > 1 ? ' · ' + hquGI() + ' ' + fmt(cost) : ' · your start'}</div></div>${st}</div>`;
      if (next || d.l === cur) b += `<div class="hq-t">${esc(d.txt || '')}</div>`;
      if (next) b += `<div class="hq-bs"><button class="u-btn ${I.can ? 'ok' : 'off'}" data-a="expand"${I.can ? '' : ''}>${hquGI()} EXPAND · ${fmt(cost)}</button></div>${I.can ? '' : `<div class="hq-t">${I.why === 'gems' || gems < cost ? 'You need ' + hquGI() + ' <b>' + fmt(Math.max(0, cost - gems)) + '</b> more Red Gems.' : esc(I.why ? hquVW(I.why) : '')}</div>`}`;
      b += '</div>';
    }
    b += '</div>';
    return { t: 'Expand your land', sub: `Level ${cur} / ${L.length} · ${esc((hquLandOf(cur) || {}).n || '')}`, body: b, cls: 'tall' };
  }
  function hquExpandGo() {
    const I = hquX('hqExpandInfo'); if (!I || !I.next) { hqToast('Your land is as big as it gets', 'land'); return; }
    const d = I.next, gem = typeof I.gem === 'number' ? I.gem : d.gem;
    hqConfirm({ title: 'Expand to ' + d.n, text: `${d.s} × ${d.s} cells. ${d.txt || ''}`, gem, okLabel: 'EXPAND', multi: false, ok: () => {
      if (!hquX('hqExpand')) { const J = hquX('hqExpandInfo') || {}; hqToast(J.why === 'gems' ? 'Not enough Red Gems' : 'Can’t expand right now', 'cross'); hquSnd('err'); return; }
      hquExpandShow(d.l);
    } });
  }
  // the land show: WORLD moves the camera and raises the new land; the banner names it
  function hquExpandShow(l) {
    const d = hquLandOf(l) || { n: 'New land', s: 0 }; let over = false;
    HQU.show = true; HQU.el.classList.add('show'); hquIntroDraw(); hquPromptDraw();
    const mode = HQ.mode; HQ.mode = 'show';
    hquBanner('LAND EXPANDED · LEVEL ' + l, d.n, d.s ? `${d.s} × ${d.s} cells of new ground` : '', 4200);
    const done = () => { if (over) return; over = true; HQU.show = false; HQU.el.classList.remove('show'); if (HQ.mode === 'show') HQ.mode = mode === 'show' ? 'view' : mode; HQU.curCam = null; hquCamSet(HQU.tab ? 'top' : 'walk'); hquTop(); hquTabsDraw(); hquRender(true); hquIntroDraw(); hquNoteGo(); };
    if (hquHas('hqShowExpand')) hquX('hqShowExpand', l, done);
    setTimeout(done, hquHas('hqShowExpand') ? 12000 : 2600);   // never stuck if the show does not call back
  }

  /* ---------- Manage: residents, facilities, missions & achievements, storage, settings ---------- */
  function hquVManage() {
    const s = HQU.msub, ready = hquMisReady(), stN = hquAll().filter(it => !it.ret && hquStoN(it.id) > 0).length;
    const chips = hquChips([['res', 'Residents', 'people'], ['fac', 'Facilities', 'game'], ['mis', 'Missions', 'target', ready || ''], ['store', 'Storage', 'box', stN || ''], ['set', 'Settings', 'gear']], s, 'msub');
    const v = s === 'fac' ? hquVFac() : s === 'mis' ? hquVMis() : s === 'store' ? hquVStore() : s === 'set' ? hquVSet() : hquVRes();
    return { t: 'Manage', sub: v.sub, chips, body: v.body, cls: 'tall' };
  }
  const hquEmpty = (ic, n, t, btn) => `<div class="hq-c hq-empty"><span class="ic">${IC(ic)}</span><div class="hq-n">${esc(n)}</div><div class="hq-t">${t}</div>${btn || ''}</div>`;
  // CORE's pool: status 'home' | 'waiting' (here, no home yet) | 'rescue' (waves for help in the city) | 'pool' (comes when there is room)
  function hquPool() {
    const P = hquX('hqResidentPool'), all = Array.isArray(P) ? P : [];
    return { all, wait: all.filter(r => r.status === 'waiting'), rescue: all.filter(r => r.status === 'rescue'), pool: all.filter(r => r.status === 'pool') };
  }
  function hquVRes() {
    const R = hquX('hqResidents') || [], cap = hquX('hqCapacity'), { all, wait, rescue, pool } = hquPool(), here = new Set(R.map(r => r.id));
    let b = '';
    if (R.length) {
      b += `<div class="hq-h">Living here <small>${R.length}${typeof cap === 'number' ? ' / ' + cap + ' homes' : ''}</small></div><div class="hq-list">`;
      for (const r of R) { const ho = r.home !== null && r.home !== undefined ? hquObjOf(r.home) : null, hi = ho && hquIt(ho.id);
        b += `<div class="hq-c"><div class="hq-row"><span class="hq-face">${hquFace(r.look)}</span><div class="hq-f"><div class="hq-n">${esc(r.n)}</div><div class="hq-t"><b>${esc(hquCap(r.role || 'Survivor'))}</b>${r.pers ? ' · ' + esc(r.pers) : ''}</div><div class="hq-t">${hi ? 'Lives in the ' + esc(hi.n) : 'No home of their own yet'}</div></div></div>${r.line ? `<div class="hq-t">“${esc(r.line)}”</div>` : ''}<div class="hq-bs"><button class="u-btn" data-a="rfind:${esc(r.id)}">${IC('eye')} FIND</button>${hquHas('hqTalk') ? `<button class="u-btn pri" data-a="talk:${esc(r.id)}">${IC('talk')} TALK</button>` : ''}</div></div>`; }
      b += '</div>';
    }
    const W = wait.filter(r => !here.has(r.id));
    const card = (r, t) => `<div class="hq-c dim"><div class="hq-row"><span class="hq-face">${hquFace(r.look)}</span><div class="hq-f"><div class="hq-n">${esc(r.n || 'A survivor')}</div><div class="hq-t"><b>${esc(hquCap(r.role || 'Survivor'))}</b></div><div class="hq-t">${t}</div></div></div></div>`;
    if (W.length) b += `<div class="hq-h">Waiting for a home <small>${W.length}</small></div><div class="hq-list">${W.map(r => card(r, hquFortCat() ? 'Here already: put up a tent or shack with a free bunk and they move in.' : 'Here already: place a building with a free home and they move in.')).join('')}</div>`;
    if (rescue.length) b += `<div class="hq-h">Out in the city <small>${rescue.length}</small></div><div class="hq-list">${rescue.slice(0, 12).map(r => card(r, IC('pin') + ' ' + esc(r.find || 'Somewhere in the city: they wave for help'))).join('')}</div>`;
    if (R.length && pool.length) b += `<div class="hq-t" style="margin-top:10px">${pool.length} more survivors move in as you add shelter.</div>`;
    if (!R.length && !W.length) b = hquEmpty('people', 'Nobody lives here yet', hquFortCat() ? `Survivors move in when there is a roof for them: put up a tent, a shack or barracks (Build › Structures).${all.length ? ' ' + all.length + ' survivors are out there.' : ''}` : `Survivors move in when there is a home for them: place a building with homes (Build › Buildings).${all.length ? ' ' + all.length + ' survivors are out there.' : ''}`, `<div class="hq-bs" style="justify-content:center"><button class="u-btn pri" data-a="gocat:${hquFortCat() ? 'struct' : 'buildings'}">${IC('tent') || IC('home')} ${hquFortCat() ? 'STRUCTURES' : 'BUILDINGS'}</button></div>`);
    return { body: b, sub: R.length + ' resident' + (R.length === 1 ? '' : 's') };
  }
  function hquVFac() {
    const L = hquX('hqFacilities') || [];
    if (!L.length) return { sub: 'Places that do something', body: hquFortCat() ? hquEmpty('wrench', 'No facilities yet', 'A garden plot grows food, a salvage workshop turns scrap into something useful. Find them in Build › Structures.', `<div class="hq-bs" style="justify-content:center"><button class="u-btn pri" data-a="gocat:struct">${IC('wrench')} STRUCTURES</button></div>`)
      : hquEmpty('game', 'No facilities yet', 'Garages show your cars; courts, arcades, greenhouses, museums and the town hall all have something to do. Find them in Build › Buildings.', `<div class="hq-bs" style="justify-content:center"><button class="u-btn pri" data-a="gocat:buildings">${IC('home')} BUILDINGS</button></div>`) };
    const b = `<div class="hq-list">${L.map(({ o, it }) => { it = it || hquIt(o.id) || { n: o.id }; const lb = hquX('hqUseLabel', o.u);
      return `<div class="hq-c"><div class="hq-row"><span class="hq-ic" style="width:52px;height:52px;padding:0;overflow:hidden">${hquTh(o.id, o.c, 'home').replace('class="th"', 'class="th" style="display:block;width:100%;height:100%"')}</span><div class="hq-f"><div class="hq-n">${esc(it.n)}</div><div class="hq-t">${esc(lb || hquCap(it.fac || ''))}</div></div></div><div class="hq-bs"><button class="u-btn" data-a="ffind:${o.u}">${IC('eye')} FIND</button>${lb ? `<button class="u-btn pri" data-a="fuse:${o.u}">${IC('chevR')} ${esc(String(lb).toUpperCase())}</button>` : ''}</div></div>`; }).join('')}</div>`;
    return { sub: L.length + ' facilit' + (L.length === 1 ? 'y' : 'ies'), body: b };
  }
  function hquVMis() {
    const all = hquMisL(), f = HQU.misF === 'achievement' ? 'achievement' : 'mission', L = all.filter(m => (m.kind || 'mission') === f);
    const rd = k => all.filter(m => (m.kind || 'mission') === k && m.done && !m.got).length;
    let b = hquChips([['mission', 'Missions', 'target', rd('mission') || ''], ['achievement', 'Achievements', 'trophy', rd('achievement') || '']], f, 'misf', true);
    const ord = m => m.done && !m.got ? 0 : !m.done ? 1 : 2, kk = m => m.need ? (m.prog || 0) / m.need : 0;
    L.sort((a, c) => ord(a) - ord(c) || (ord(a) === 1 ? kk(c) - kk(a) : 0));
    if (!L.length) b += hquEmpty('target', 'Nothing here yet', 'Missions arrive as your town grows.');
    else b += `<div class="hq-list">${L.map(hquMisCard).join('')}</div>`;
    const got = L.filter(m => m.got).length;
    return { body: b, sub: `${got} / ${L.length} ${f === 'achievement' ? 'achievements' : 'missions'} claimed${rd(f) ? ' · ' + rd(f) + ' ready' : ''}` };
  }
  function hquMisCard(m) {
    const k = m.need ? Math.min(1, (m.prog || 0) / m.need) : m.done ? 1 : 0, r = m.rew || {}, it = r.item && hquIt(r.item);
    const rew = `${r.gems ? `<span class="hq-m g">${hquGI()}+${fmt(r.gems)}</span>` : ''}${it ? `<span class="hq-m" style="color:${hquRar(it.rar).c}">${IC('gift')}${esc(it.n)}</span>` : ''}${r.title ? `<span class="hq-m y">${IC('crown')}${esc(typeof r.title === 'string' ? r.title : r.title.n || 'Title')}</span>` : ''}${r.cos ? `<span class="hq-m">${IC('shirt')}${esc(typeof r.cos === 'string' ? r.cos : r.cos.n || 'Cosmetic')}</span>` : ''}`;
    return `<div class="hq-c${m.got ? ' dim' : m.done ? ' gold' : ''}"><div class="hq-row"><span class="hq-ic">${IC(m.got ? 'tick' : m.done ? 'gift' : m.kind === 'achievement' ? 'trophy' : 'target')}</span><div class="hq-f"><div class="hq-n" style="white-space:normal">${esc(m.n || m.id)}</div><div class="hq-t">${esc(m.text || '')}</div></div></div>
      ${m.got || !m.need ? '' : `<div class="hq-row"><div class="hq-p"><u style="width:${(k * 100).toFixed(1)}%"></u></div><span class="hq-t" style="flex:none"><b>${fmt(Math.min(m.prog || 0, m.need))}</b> / ${fmt(m.need)}</span></div>`}
      <div class="hq-row" style="flex-wrap:wrap"><div class="hq-rw hq-f">${rew}</div>${m.got ? `<span class="hq-m" style="color:var(--u-lime)">${IC('tick')}CLAIMED</span>` : m.done ? `<button class="u-btn pri claim" data-a="claim:${esc(m.id)}">CLAIM</button>` : ''}</div></div>`;
  }
  function hquVStore() {
    const L = hquAll().filter(it => !it.ret && hquStoN(it.id) > 0), gems = hquGemN();
    if (!L.length) return { sub: 'Bought, not placed', body: hquEmpty('box', 'Storage is empty', 'Pieces you buy and don’t place, and things you store, wait here.', `<div class="hq-bs" style="justify-content:center"><button class="u-btn pri" data-a="tab:build">${IC('hammer')} BUILD</button></div>`) };
    return { sub: L.reduce((n, it) => n + hquStoN(it.id), 0) + ' pieces · tap one to place it', body: `<div class="hq-grid">${L.map(it => hquCard(it, gems)).join('')}</div>` };
  }
  function hquVSet() {
    const s = hquSetv(), lc = s.lights || '#ffd27a', LC = typeof HQ_COL !== 'undefined' && HQ_COL.light ? HQ_COL.light : ['#ffd27a', '#fff3d6', '#7ad8ff', '#ff7ad1', '#9bff7a', '#ff5a4a'];
    const row = (k, n, t, on) => `<div class="hq-c"><div class="hq-row"><div class="hq-f"><div class="hq-n">${n}</div><div class="hq-t">${t}</div></div><button class="hq-tg${on ? ' on' : ''}" data-a="set:${k}" role="switch" aria-checked="${!!on}" aria-label="${esc(n)}"></button></div></div>`;
    const b = `<div class="hq-list">${row('grid', 'Grid snap', 'Pieces line up on a half-cell grid and turn in 90° steps. Off: free positions and 45° turns.', s.grid !== false)}
      ${row('zombies', 'Zombie stragglers', 'Now and then a few of the dead shuffle up to your fence line. Defences and barricades see them off.', s.zombies !== false)}
      ${row('sfx', 'Headquarters sounds', 'Building, gem and menu sounds here.', s.sfx !== false)}
      <div class="hq-c"><div class="hq-n">Light colour</div><div class="hq-t">Floodlights, string bulbs and fires at night.</div><div class="hq-sw">${LC.map(c => `<button class="${c.toLowerCase() === String(lc).toLowerCase() ? 'on' : ''}" style="background:${esc(c)}" data-a="setl:${esc(c)}" aria-label="Light ${esc(c)}"></button>`).join('')}</div></div></div>`;
    return { sub: 'Your headquarters, your rules', body: b };
  }

  /* ---------- Showcase: camera, hide UI, photo, time of day, town name, prestige, stats ---------- */
  function hquVShow() {
    const h = hquSv() || {}, cm = HQU.cam || 'orbit', t = HQU.time;
    const cams = [['orbit', 'Orbit', 'orbit'], ['top', 'Top', 'top'], ['walk', 'Walk', 'walk'], ['cinema', 'Cinema', 'film']];
    let b = `<div class="hq-c"><div class="hq-h" style="margin:0">${IC('camera')} Camera</div>${hquChips(cams, cm, 'cam')}<div class="hq-bs"><button class="u-btn" data-a="hideui">${IC('hide')} HIDE UI</button><button class="u-btn pri" data-a="photo">${IC('camera')} TAKE PHOTO</button></div>
      <div class="hq-row"><span class="hq-t" style="flex:none">${IC('sun')}</span><input class="hq-rng" id="hqTime" type="range" min="0" max="24" step="0.25" value="${t === null || t === undefined ? hquNowH() : t}" aria-label="Time of day"><button class="hq-chip sm${t === null || t === undefined ? ' on' : ''}" data-a="tlive" style="flex:none">${t === null || t === undefined ? 'LIVE' : hquHM(t)}</button></div></div>`;
    b += `<div class="hq-c"><div class="hq-h" style="margin:0">${IC('home')} Town name</div><div class="hq-row"><input class="hq-in" id="hqName" maxlength="24" value="${esc(h.name || 'My Hideout')}" aria-label="Town name" enterkeyhint="done"><button class="u-btn pri" data-a="name" style="flex:none;min-height:44px">SAVE</button></div></div>`;
    const P = hquX('hqPrestige');
    if (P && P.rank) {
      const nx = P.next, k = nx ? cl((P.score - P.rank.at) / Math.max(1, nx.at - P.rank.at), 0, 1) : 1, parts = P.parts || {};
      const rw = nx ? hquAll().filter(it => it.how === 'rank:' + nx.i) : [];
      b += `<div class="hq-c gold"><div class="hq-row"><span class="hq-ic" style="color:var(--u-gold)">${IC('star')}</span><div class="hq-f"><div class="hq-t">BASE PRESTIGE · RANK ${(P.rank.i | 0) + 1} / ${typeof HQ_RANKS !== 'undefined' ? HQ_RANKS.length : 10}</div><div class="hq-n" style="font-size:19px">${esc(P.rank.n)}</div></div><div class="hq-n" style="flex:none;font-size:22px;color:var(--u-gold)">${fmt(P.score)}</div></div>
        <div class="hq-row"><div class="hq-p"><u style="width:${(k * 100).toFixed(1)}%"></u></div><span class="hq-t" style="flex:none">${nx ? `<b>${fmt(nx.at)}</b> for ${esc(nx.n)}` : 'Top rank'}</span></div>
        <div class="hq-sg">${Object.keys(parts).map(q => `<div><b>${fmt(parts[q])}</b>${esc(hquCap(q))}</div>`).join('')}</div>
        ${nx ? `<div class="hq-t">Next rank reward: ${rw.length ? rw.map(it => `<b>${esc(it.n)}</b>`).join(', ') + ' (exclusive)' : '<b>bragging rights</b>'}</div>` : ''}</div>`;
    }
    const St = hquX('hqStats');
    if (St) { const F = [['items', 'Pieces owned'], ['placed', 'Placed'], ['buildings', 'Buildings'], ['residents', 'Residents'], ['facilities', 'Facilities'], ['missionsDone', 'Missions done'], ['gemsEarned', 'Gems earned'], ['gemsSpent', 'Gems spent'], ['photos', 'Photos']].filter(([k]) => St[k] !== undefined);
      b += `<div class="hq-h">${IC('chart')} Stats</div><div class="hq-sg">${F.map(([k, n]) => `<div><b>${typeof St[k] === 'number' ? fmt(St[k]) : esc(St[k])}</b>${n}</div>`).join('')}</div>`; }
    return { t: 'Showcase', sub: 'Show it off: camera, photos, prestige', body: b, cls: 'tall' };
  }
  const hquNowH = () => { const d = new Date(); return Math.round((d.getHours() + d.getMinutes() / 60) * 4) / 4; };
  const hquHM = t => { const h = Math.floor(t) % 24, m = Math.round((t - Math.floor(t)) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
  function hquCamSet(m) { if (HQU.curCam !== m) { HQU.curCam = m; hquX('hqCamMode', m); } }
  function hquCam(m) { HQU.cam = m; hquCamSet(m); if (m === 'top' || m === 'orbit') hquX('hqFocus', 'all', 900); if (m === 'walk') hquX('hqFocus', 'avatar', 700); hquRender(); }
  function hquHideUi(on) {
    HQU.hide = !!on; HQU.el.classList.toggle('hide', HQU.hide);
    if (on) hqToast('Tap anywhere to bring the buttons back', 'eye');
  }
  // the photo: one clean frame (no UI) from WORLD, then a card to save or share it
  function hquPhoto() {
    if (!hquHas('hqShot')) { hqToast('Photos need the 3D view', 'camera'); return; }
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.min(1080, Math.round(innerWidth * dpr)), h = Math.round(w * innerHeight / innerWidth);
    const url = hquX('hqShot', w, h); if (!url) { hqToast('Couldn’t take the photo', 'cross'); return; }
    hquX('hqTrack', 'photo'); hquSnd('shutter');
    if (!hquRed()) { const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:96;pointer-events:none'; document.body.appendChild(f); f.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 380 }).onfinish = () => f.remove(); }
    HQU.shot = url; const name = ((hquSv() || {}).name || 'my-hideout').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'hideout';
    const T = hquShareTargets(url, name);
    hqDialog({ title: 'Photo', html: `<img class="hq-shot" src="${url}" alt="Photo of ${esc((hquSv() || {}).name || 'your town')}"><p class="hq-t" style="margin:8px 0 0;text-align:center">${esc((hquSv() || {}).name || 'My Hideout')} · ${new Date().toLocaleDateString()}</p>`, buttons: T });
  }
  // where a photo can go: saved as an image and (where the phone offers it) the share sheet. An online target slots in here later
  function hquShareTargets(url, name) {
    const fn = 'dead-end-blvd-' + name + '.png', L = [{ label: 'SAVE IMAGE', icon: 'dl', cls: 'pri', href: url, download: fn }];
    if (navigator.share && typeof File === 'function') L.push({ label: 'SHARE', icon: 'share', act: () => hquShareFile(url, fn), keep: true });
    L.push({ label: 'DONE' });
    return L;
  }
  async function hquShareFile(url, fn) {
    try { const blob = await (await fetch(url)).blob(), file = new File([blob], fn, { type: 'image/png' });
      if (navigator.canShare && !navigator.canShare({ files: [file] })) { hqToast('This phone can’t share images: use Save image', 'cross'); return; }
      await navigator.share({ files: [file], title: (hquSv() || {}).name || 'My Hideout' });
    } catch (e) { if (e && e.name !== 'AbortError') hqToast('Sharing didn’t work: use Save image', 'cross'); }
  }

  /* ---------- the garage (LIFE opens it from a garage facility) and the trophy shelf ---------- */
  function hquVGarage() {
    const own = (typeof S !== 'undefined' && S && S.cars || []).filter(c => typeof CARS !== 'undefined' && CARS[c]);
    if (!HQU.garSel || !own.includes(HQU.garSel)) HQU.garSel = (own.includes(S.ride) ? S.ride : own[0]) || null;
    const id = HQU.garSel; let h = '';
    if (id) { const d = CARS[id], paint = S.veh && S.veh.paint && S.veh.paint[id] || d.cols && d.cols[0], mods = S.veh && S.veh.mods && S.veh.mods[id] || [];
      h += `<div class="hq-c gold hq-car"><div class="hq-row"><canvas data-car="${esc(id)}" data-paint="${esc(paint || '')}" width="256" height="144"></canvas><div class="hq-f"><div class="hq-n" style="font-size:18px;white-space:normal">${esc(d.name)}</div><div class="hq-t">${S.ride === id ? '<b>Your ride</b> · ' : ''}${mods.length} mod${mods.length === 1 ? '' : 's'}</div></div></div>
        <div class="hq-bs">${S.ride === id ? `<button class="u-btn done">${IC('tick')} YOUR RIDE</button>` : `<button class="u-btn" data-a="gride">${IC('key')} SET AS RIDE</button>`}${typeof openMeta === 'function' ? `<button class="u-btn" data-a="gcust">${IC('paint')} CUSTOMISE</button>` : ''}<button class="u-btn pri" data-a="gdrive"${hquHas('hqDriveOut') ? '' : ' disabled'}>${IC('car')} DRIVE OUT</button></div></div>`; }
    h += `<div class="hq-h">Your cars <small>${own.length}</small></div>`;
    if (!own.length) h += hquEmpty('car', 'Your first ride parks here', 'Pick a car at the dealer and it waits in your garage, ready to drive out.');
    else h += `<div class="hq-cars">${own.map(c => `<button class="hq-cc${c === id ? ' on' : ''}" data-a="gsel:${esc(c)}">${S.ride === c ? '<span class="tag">RIDE</span>' : ''}<canvas data-car="${esc(c)}" data-paint="${esc(S.veh && S.veh.paint && S.veh.paint[c] || CARS[c].cols && CARS[c].cols[0] || '')}" width="200" height="104"></canvas><span class="nm">${esc(CARS[c].name)}</span></button>`).join('')}</div>`;
    if (typeof openShopUI === 'function') h += `<div class="hq-bs" style="margin-top:10px"><button class="u-btn" data-a="gdeal">${IC('coin')} CAR DEALER</button></div>`;
    return { t: 'Garage', sub: own.length + ' car' + (own.length === 1 ? '' : 's') + ' · pick one and drive out', body: h, cls: 'tall' };
  }
  function hquVTro() {
    const L = hquX('hqTrophies') || [];
    const b = L.length ? `<div class="hq-grid">${L.map(q => `<button class="hq-it" style="--r:${['#d98a4a', '#cfd5df', '#ffc531', '#8fe8ff'][cl(q.tier | 0, 0, 3)]};align-items:center;padding-top:10px" data-a="tro:${esc(q.id)}">${hquTroSvg(q)}<span class="nm" style="text-align:center">${esc(q.name || '')}</span></button>`).join('')}</div>` : hquEmpty('trophy', 'No trophies yet', 'Every achievement you earn becomes a trophy here.');
    return { t: 'Trophies', sub: L.length + ' earned', body: b, cls: 'tall' };
  }

  /* ---------- panels other parts open: hqPanel(name, arg) ---------- */
  function hqPanel(name, arg) {
    hquBuild(); if (!HQ.on) return;
    if (HQU.dlg) hquDlgClose();
    if (name === 'inspect') { const u = typeof arg === 'number' ? arg : arg && arg.u; if (u !== undefined && hquObjOf(u)) { if (!HQU.tab || !/build|decorate/.test(HQU.tab)) hquTabGo('build'); hquSelect(u); } return; }
    if (name === 'activity') { hquX('hqActivity', arg && arg.kind || arg, arg && arg.u); return; }
    if (name === 'photo') { hquTabGo('showcase'); hquPhoto(); return; }
    const sub = { residents: 'res', facilities: 'fac', missions: 'mis', achievements: 'mis', storage: 'store', inventory: 'store', settings: 'set' }[name];
    if (sub) { HQU.msub = sub; if (name === 'achievements') HQU.misF = 'achievement'; else if (name === 'missions' && arg !== 'keep') HQU.misF = 'mission'; if (HQU.tab !== 'manage') hquTabGo('manage'); else { hquLayout(); hquRender(true); } return; }
    if (name === 'build' || name === 'decorate') { if (typeof arg === 'string' && hquCatOf(arg)) HQU.cat[name] = arg; hquTabGo(name); return; }
    if (name === 'expand' || name === 'manage' || name === 'showcase') { hquTabGo(name); return; }
    if (name === 'garage') { if (typeof arg === 'string') HQU.garSel = arg; hquPseudo('garage'); return; }
    if (name === 'trophies') { if (hquHas('hqTrophies')) hquPseudo('trophies'); else hqPanel('achievements'); return; }
  }
  // a sheet that is not one of the five tabs (garage, trophies): view mode, no tab lit
  function hquPseudo(t) {
    if (HQU.g) hquGhostCancel(true); if (HQU.sel !== null) hquDeselect(true);
    HQU.tab = t; HQ.tab = t; HQ.mode = 'view'; hquCamSet('orbit'); hquX('hqStoryView', 3);
    hquLayout(); hquRender(true); hquTabsDraw();
  }

  /* ---------- sounds (synthesised like 78-audio.js, on the menu path so the SFX volume and mute apply; the HQ sound setting too) ---------- */
  function hquBus() {
    try { if (typeof auUiOut !== 'function') return null; const o = auUiOut(); if (!o || !AU.ctx) return null; const g = AU.ctx.createGain(); g.gain.value = 1; g.connect(o); return g; } catch (e) { return null; }
  }
  function hquSnd(k) {
    if (!hquSfxOn()) return;
    if (k === 'err') { K.sfx && K.sfx(160, .12, 'square', .04); return; }
    const b = hquBus(); if (!b) return; const c = AU.ctx, t = c.currentTime + .005;
    try {
      if (k === 'rot') { auNoise(.06, .12, 'bandpass', 1800, 2600, b, t, 3); auTone('triangle', 520, 680, .05, .08, b, t, .002); }
      else if (k === 'drop') auTone('sine', 300, 160, .06, .18, b, t, .002);
      else if (k === 'tick') auTone('sine', 900, 900, .02, .05, b, t, .001);
      else if (k === 'pick') { auTone('sine', 660, 990, .06, .12, b, t, .002); auTone('sine', 990, 990, .08, .07, b, t + .06, .002); }
      else if (k === 'store') { auTone('sine', 520, 260, .1, .18, b, t, .002); auNoise(.12, .1, 'lowpass', 900, 200, b, t + .05, .8, true); }
      else if (k === 'buy') { auRing(1319, [[1, 1], [2.01, .3]], .3, .07, b, t); auRing(1760, [[1, 1], [2.01, .3]], .4, .07, b, t + .07); }
      else if (k === 'shutter') { auNoise(.03, .3, 'highpass', 2000, 3000, b, t, .7); auNoise(.05, .2, 'bandpass', 1200, 800, b, t + .06, 1.5); }
      setTimeout(() => { try { b.disconnect(); } catch (e) {} }, 900);
    } catch (e) {}
  }

  /* ---------- taps on the overlay ---------- */
  function hquLock(f) { if (HQU.busy) return; HQU.busy = true; HQU.el.classList.add('busy'); try { f(); } catch (e) { console.error('[HQ UI]', e); } finally { setTimeout(() => { HQU.busy = false; HQU.el.classList.remove('busy'); }, 300); } }
  function hquClick(e) {
    const b = e.target.closest('[data-a]'); if (!b || !HQU.el.contains(b) || b.disabled) return;
    const a = b.dataset.a, i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), id = i < 0 ? '' : a.slice(i + 1);
    if (k !== 'dlgl') { K.audio && K.audio(); }
    switch (k) {
      case 'exit': hquExit(); return;
      case 'close': hquTabGo(null); return;
      case 'tab': hquTabGo(id); return;
      case 'gems': hquGemsInfo(); return;
      case 'prompt': { const o = HQU.prompt; if (o && typeof o.act === 'function') hquTry(() => o.act()); return; }
      case 'dlg': { const o = HQU.dlg, bt = o && o.bs[+id]; if (!bt) { hquDlgClose(); return; } if (!bt.keep) hquDlgClose(bt.act ? 'act' : undefined); if (typeof bt.act === 'function') hquTry(() => bt.act()); return; }
      case 'dlgl': hquX('hqTrack', 'photo_save'); return;   // the download link does its own work
      case 'introok': hquX('hqIntroNext'); hquIntroDraw(); return;
      case 'introclaim': hquLock(() => { const r = hquX('hqClaim', 'intro'); if (!r) hqToast('Finish the steps first', 'target'); else hqToast('Camp’s set up. Now wall it in and dig in.', 'hammer'); hquIntroDraw(); }); return;
      // catalog
      case 'cat': HQU.cat[HQU.tab] = id; hquRender(true); return;
      case 'sub': HQU.isub[HQU.cat[HQU.tab]] = id; hquRender(true); return;
      case 'own': HQU.own = !HQU.own; hquRender(true); return;
      case 'pick': hquPlaceStart(id); return;
      case 'gocat': HQU.cat.build = id; hquTabGo('build'); return;
      // placing
      case 'gcancel': hquGhostCancel(); return;
      case 'rot': hquRotate(); return;
      case 'colour': HQU.colOpen = !HQU.colOpen; hquPBDraw(); return;
      case 'gcol': if (HQU.g) { HQU.g.c = +id; hquCheck(); hquPBDraw(); } return;
      case 'place': hquPlaceGo(); return;
      case 'undo': hquUndo(); return;
      case 'redo': hquRedo(); return;
      case 'sup': hquStory(1); return;
      case 'sdown': hquStory(-1); return;
      case 'grid': hquX('hqSet', { grid: !hquGrid() }); if (HQU.g) { hquSnap(HQU.g); hquCheck(); } hquRailDraw(); hqToast(hquGrid() ? 'Grid snap on' : 'Grid snap off: free placing', 'snap'); return;
      // selection
      case 'desel': hquDeselect(); return;
      case 'smove': hquMoveStart(HQU.sel); return;
      case 'srot': hquSelRotate(); return;
      case 'scolour': HQU.colOpen = !HQU.colOpen; hquSBDraw(); return;
      case 'scol': hquSelColour(+id); return;
      case 'sdup': hquSelDup(); return;
      case 'sstore': hquSelStore(); return;
      case 'pickup': hquPick(true); return;
      case 'pickdone': hquPick(false); return;
      case 'sinfo': hquInfo(HQU.sel); return;
      case 'supg': hquUpAsk(HQU.sel); return;
      // fortress: stage card, defence
      case 'stage': hquStageCard(); return;
      case 'defopen': hquDefOpen(); return;
      case 'defstop': hquDefStopAsk(); return;
      // expand
      case 'expand': hquExpandGo(); return;
      // manage
      case 'msub': HQU.msub = id; hquRender(true); return;
      case 'misf': HQU.misF = id; hquRender(true); return;
      case 'claim': {
        if (HQU.busy) return; const m = hquMisL().find(q => q.id === id); if (!m || !m.done || m.got) return;
        hquLock(() => { const r = hquX('hqClaim', id); if (!r) { hquSnd('err'); return; }
          const it = r.item && hquIt(r.item), parts = [it ? it.n + ' (in storage)' : '', r.title ? 'Title: ' + (typeof r.title === 'string' ? r.title : r.title.n || '') : '', r.cos ? 'Cosmetic unlocked' : ''].filter(Boolean);
          if (parts.length) hqToast(parts.join(' · '), 'gift'); else if (!r.gems) hqToast('Claimed', 'gift');
          if (typeof SFX === 'function' && hquSfxOn()) hquTry(() => SFX('unlock')); hquTabsDraw(); hquRender(); });
        return; }
      case 'talk': hquX('hqTalk', id); return;
      case 'rfind': { const P = (hquX('hqLifePeople') || []).find(p => p.id === id); if (P) hquFocusAt({ x: P.x, z: P.z, dist: 160 }); else hqToast('They are out right now', 'people'); return; }
      case 'ffind': hquFocusU(+id); return;
      case 'fuse': hquTabGo(null); hquX('hqUse', +id); return;
      case 'set': { const s = hquSetv(), v = s[id] === false; hquX('hqSet', { [id]: v }); hquRender(); return; }
      case 'setl': hquX('hqSet', { lights: id }); hquRender(); return;
      // showcase
      case 'cam': hquCam(id); return;
      case 'hideui': hquHideUi(true); return;
      case 'photo': hquPhoto(); return;
      case 'tlive': HQU.time = null; hquX('hqSetTime', null); hquRender(); return;
      case 'name': hquName(); return;
      // garage and trophies
      case 'gsel': HQU.garSel = id; hquRender(); return;
      case 'gride': if (HQU.garSel && S.cars.includes(HQU.garSel)) { S.ride = HQU.garSel; hquPersist(); hqToast('The ' + CARS[HQU.garSel].name + ' is your ride', 'key'); hquRender(); } return;
      case 'gdrive': { const c = HQU.garSel; if (!c || !hquHas('hqDriveOut')) return; hquTabGo(null); hquX('hqDriveOut', c); return; }
      case 'gcust': { const c = HQU.garSel; if (!c || typeof openMeta !== 'function') return; if (typeof garSel !== 'undefined') garSel = c; openMeta('garage', 'hqUi'); return; }
      case 'gdeal': if (typeof openShopUI === 'function') openShopUI('garage', 'hqUi'); return;
      case 'tro': { const q = (hquX('hqTrophies') || []).find(t => t.id === id); if (q) hqDialog({ title: q.name || 'Trophy', html: `<div style="text-align:center">${hquTroSvg(q).replace('width="56" height="56"', 'width="110" height="110"')}</div><p style="text-align:center">${esc(q.text || '')}</p>${q.date ? `<p class="hq-t" style="text-align:center">Earned ${new Date(q.date).toLocaleDateString()}</p>` : ''}` }); return; }
    }
  }
  // a facility on the map: the sheet steps aside while the camera goes there
  function hquFocusU(u) { if (!hquObjOf(u)) return; hquFocusAt(u); hquX('hqHighlight', u); setTimeout(() => { if (HQU.sel === null && !HQU.g) hquX('hqHighlight', null); }, 2400); }
  function hquFocusAt(tg) { const t = HQU.tab; hquX('hqFocus', tg, 900); if (t) { hquE('hqSheet').classList.add('hq-hide'); hquBackSoon(t); } }
  // after a FIND the sheet comes back on the next tap of its tab (or by itself after a moment)
  function hquBackSoon(t) { clearTimeout(HQU.bk); if (!t) return; HQU.bk = setTimeout(() => { if (HQ.on && HQU.tab === t && !HQU.g && HQU.sel === null) { hquLayout(); hquRender(); } }, 2600); }
  function hquName() { const el = hquE('hqName'); if (!el) return; const v = el.value.replace(/\s+/g, ' ').trim(); if (!v) { el.value = (hquSv() || {}).name || ''; return; } hquX('hqTownName', v); hquTop(); hqToast('Your town is now ' + ((hquSv() || {}).name || v), 'home'); el.blur(); }
  function hquInput(e) {
    const t = e.target;
    if (t.id === 'hqQ') { HQU.q = t.value; const sh = hquE('hqSheet'), body = sh && sh.querySelector('.hq-body'); if (!body) return;
      // the chips hide while searching (it covers the whole tab): then a re-render, with the field's focus kept
      if (!!sh.querySelector('.hq-chips') !== !HQU.q.trim()) { hquRender(true); const q = hquE('hqQ'); if (q && document.activeElement !== q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } return; }
      body.innerHTML = hquCatBody(); body.scrollTop = 0; hqupLazy(body, body); return; }
    if (t.id === 'hqTime') { const v = +t.value; HQU.time = v; hquX('hqSetTime', v); const c = HQU.el.querySelector('[data-a="tlive"]'); if (c) { c.textContent = hquHM(v); c.classList.remove('on'); } }
  }
  function hquChange(e) { if (e.target.id === 'hqName') hquName(); }
  // ?hqtest: the UI's handle for Playwright (state, and the same actions the buttons run)
  if (/hqtest/.test(location.search)) window.HQUI = { st: HQU, tab: t => hquTabGo(t || null), panel: (n, a) => hqPanel(n, a), place: (id, o) => hquPlaceStart(id, o), go: () => hquPlaceGo(), sel: u => hquSelect(u),
    undo: () => hquUndo(), redo: () => hquRedo(), gemFx: (n, s) => hqGemFx(n, s), confirm: o => hqConfirm(o), ghost: () => HQU.g && Object.assign({}, HQU.g, { ok: HQU.ok }), pics: () => HQUP.pics.size, back: () => hquBack(),
    // where a placed thing is on screen (the middle of its footprint, a little up), for tapping it
    scrAt: (x, z, y) => { const C = typeof HQ_CELL !== 'undefined' ? HQ_CELL : 20, sy = typeof HQ_STORY !== 'undefined' ? HQ_STORY : 3; return hquX('hqScreenOf', x * C, ((y | 0) * sy + .3) * C, z * C); },
    // fortress hooks
    buyConfirm: id => hquBuyAsk(id || (HQU.g && HQU.g.id), HQU.g ? HQU.g.c : 0, () => { if (HQU.g) hquDoPlace(); }), buying: () => HQU.buying,
    upgrade: u => hquUpAsk(u === undefined ? HQU.sel : u), upgradeGo: u => hquUpGo(u === undefined ? HQU.sel : u), upInfo: id => { const U = hquUpInf(id); return U && { next: U.next, cost: U.cost, stage: U.stage, max: U.max, chain: U.chain }; },
    stage: () => hquStage(), stageCard: () => hquStageCard(), stageCheer: d => hquStageCheer(d || { i: 1 }), fortMsg: () => hquFortMsg(true),
    defOpen: () => hquDefOpen(), defGo: () => hquDefGo(), defStop: () => hquDefStopAsk(), defOn: () => HQU.def, defBtn: () => !!HQU.el && !HQU.el.classList.contains('nodef'),
    defHud: D => { HQU.defFake = true; if (!HQU.def) hquDefEnter(); HQU.defK = ''; hquDefDraw(D || { wave: 2, waves: 5, left: 7, breach: 3 }); },
    defResult: r => { HQU.defFake = true; if (!HQU.def) hquDefEnter(); HQU.defDone = true; hquDefResult(r || { win: true, waves: 5, kills: 48, gems: 3 }); }, defReal: () => { HQU.defFake = false; },
    dlg: () => { const d = HQU.dlg && hquE('hqDlg'); return d ? { title: (d.querySelector('.hq-dt') || {}).textContent || '', buttons: [...d.querySelectorAll('.hq-bs [data-a]')].map(b => b.textContent.trim()) } : null; },
    dlgTap: i => { const b = hquE('hqDlg').querySelectorAll('.hq-bs [data-a]')[i]; if (b) b.click(); return !!b; },
    pick: (x, y) => hquPickAt(x, y), pickTool: on => hquPick(on), pickTap: u => hquPickTap(u), pickOn: () => HQU.pick, mode: () => [HQ.mode, HQU.tab, HQU.story, HQU.hide, !!HQU.g],
    scr: (u, f) => { const o = hquObjOf(u), C = typeof HQ_CELL !== 'undefined' ? HQ_CELL : 20; if (!o) return null; const y = typeof hqBaseY === 'function' ? hqBaseY(o) : 0, it = hquIt(o.id) || { h: 1 }; return hquX('hqScreenOf', o.x * C, y + Math.min(2, it.h || 1) * C * (f === undefined ? .5 : f), o.z * C); } };
