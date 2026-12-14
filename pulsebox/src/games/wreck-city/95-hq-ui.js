  /* ================= SURVIVOR HEADQUARTERS: the menus, build mode and the construction show (the UI side) =================
     The home-screen HEADQUARTERS strip (hqHomeBtn, called from menuStats), and while the headquarters is open one overlay
     (#hqUi) over the 3D scene: the top bar (exit, tier, cash, materials), the floor buttons, the dock of five grouped
     buttons with their pop-up menus, the panels (a bottom sheet on phones, a side panel on wide screens), build and
     decorate mode, the context prompt, toasts, dialogs and the construction show. Nothing here writes S.hq: every change
     goes through the CORE functions (92-hq-core.js); the 3D side (94-hq-world.js) is called through its API, each call
     guarded so a part that is missing never breaks the menus.
     Input: CORE hands every pointer on the 3D view to hqPointer (walk mode: on to the world's stick and taps; build mode:
     dragging the ghost, tapping furniture). The overlay itself lets pointers through except on its own controls. */
  // (written with short tokens, ~x, expanded once by hqCss: the design tokens of 84-home.js and a few common runs)
  const HQ_CSSK = {'i': 'var(--u-ink)', 'h': 'var(--u-fh)', 'g': 'var(--u-gold)', 'b': 'var(--u-fb)', 'd': 'var(--u-bd)', 's': 'var(--u-sub)', '1': 'var(--u-sh1)', '2': 'var(--u-sh2)', '3': 'var(--u-sh3)', 'R': 'var(--hq-pr)', 'B': 'var(--hq-pb)', 'L': 'var(--hq-pl)', 'T': 'var(--hq-pt)', 'r': 'var(--u-r2)', 'k': 'var(--u-bg2)', 'K': 'var(--u-bg3)', 'j': 'var(--u-bg1)', '!': '!important', 'o': '-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill', 'e': 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis', 'f': 'display:flex;align-items:center', 'x': 'border-radius:', 'p': 'position:absolute;', 'a': 'animation:'};
  const HQ_CSS = `
#hqUi{position:fixed;inset:0;z-index:40;pointer-events:none;--hq-pt:calc(8px + env(safe-area-inset-top));--hq-pb:calc(8px + env(safe-area-inset-bottom));--hq-pl:calc(10px + env(safe-area-inset-left));--hq-pr:calc(10px + env(safe-area-inset-right));
--hq-tex:repeating-linear-gradient(118deg,rgba(255,255,255,.022) 0 2px,transparent 2px 11px),repeating-linear-gradient(28deg,rgba(0,0,0,.12) 0 1px,transparent 1px 7px);
--hq-pan:var(--hq-tex),linear-gradient(180deg,#272b35,#1b1e25);--hq-haz:repeating-linear-gradient(-45deg,~g 0 9px,~i 9px 18px)}
#hqUi[hidden]{display:none}
#hqUi>*{pointer-events:auto}
#hqUi .hq-hide{display:none~!}
.hq-pan{background:var(--hq-pan);border:~d;box-shadow:~2}
#hqUi button{color:#fff;cursor:pointer;-webkit-user-select:none;user-select:none}
#hqUi button:disabled{cursor:default}
.hq-ib{flex:none;width:46px;height:46px;display:grid;place-items:center;padding:0;border:~d;~x~r;background:~K;box-shadow:~1;font-size:21px}
.hq-top{~pleft:0;right:0;top:0;display:flex;align-items:flex-start;gap:8px;padding:~T ~R 0 ~L;pointer-events:none;transition:transform .3s,opacity .3s}
.hq-top>*{pointer-events:auto}
.hq-tier{flex:0 1 auto;min-width:0;max-width:calc(100% - 190px);display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:5px 12px 6px 10px;~x~r;text-align:left;position:relative;overflow:hidden}
.hq-tier::after{content:'';~pleft:0;top:0;bottom:0;width:5px;background:var(--hq-haz)}
.hq-tier small{font:800 10px/1 ~b;letter-spacing:.14em;color:~g;padding-left:4px;white-space:nowrap}
.hq-tier b{font:400 17px/1.05 ~h;~e;max-width:100%;padding-left:4px;font-weight:400}
.hq-pills{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:5px;pointer-events:none}
.hq-pills>*{pointer-events:auto}
#hqUi .u-cash{font-size:18px;padding:2px 11px 2px 4px}#hqUi .u-cash svg{font-size:21px}
.hq-mp{display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:2px 10px 2px 6px;border:~d;~x999px;background:~j;font:400 15px/1 ~h}
.hq-mp svg{font-size:19px}.hq-mp i{font-style:normal;color:~s;font-size:12px}
.hq-side{~pright:~R;top:calc(~T + 92px);display:flex;flex-direction:column;gap:6px}
.hq-fb{width:48px;height:44px;border:~d;~x~r;background:~k;box-shadow:~1;font:400 14px/1 ~h;padding:0}
.hq-fb.on{background:~g;color:~i~!}
.hq-dock{~pleft:50%;bottom:0;transform:translateX(-50%);width:min(620px,100%);padding:0 ~R ~B ~L;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;transition:transform .3s,opacity .3s}
.hq-db{position:relative;min-width:0;height:66px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:0 1px;~x15px;font:400 clamp(10.5px,3.05vw,13.5px)/1 ~h}
.hq-db .ic{font-size:27px}.hq-db span{~e;max-width:100%}
.hq-db.on{background:~g;color:~i~!;box-shadow:0 2px 0 ~i}
.hq-db .u-bd,.hq-pi .u-bd{top:-7px;right:-4px}
.hq-prompt{~pright:~R;bottom:calc(~B + 78px);~f;gap:9px;min-height:58px;max-width:calc(100% - 20px);padding:6px 20px 6px 7px;border:~d;~x999px;background:~g;color:~i~!;box-shadow:~3,inset 0 -4px 0 rgba(0,0,0,.14);font:400 19px/1 ~h;~ahqPop .32s cubic-bezier(.2,1.5,.4,1)}
.hq-prompt .pi{flex:none;width:44px;height:44px;~x50%;background:~i;display:grid;place-items:center;font-size:24px}
.hq-prompt span{~e}
@keyframes hqPop{from{transform:scale(.6);opacity:0}}
.hq-pop{~pleft:50%;bottom:calc(~B + 76px);transform:translateX(-50%);width:min(440px,calc(100% - 20px));padding:10px;~xvar(--u-r4);display:grid;grid-template-columns:1fr 1fr;gap:7px;~ahqRise .22s cubic-bezier(.2,.9,.3,1)}
.hq-pop h4{grid-column:1/-1;margin:0 2px 2px;font:400 16px/1 ~h;color:~g;letter-spacing:.06em}
.hq-pi{position:relative;~f;gap:10px;min-height:56px;padding:6px 10px;border:~d;~x~r;background:~K;box-shadow:~1;text-align:left;font:400 15px/1.05 ~h}
.hq-pi .ic{font-size:28px}.hq-pi small{display:block;font:700 10.5px/1.2 ~b;color:~s;margin-top:2px}
@keyframes hqRise{from{opacity:0;transform:translate(-50%,16px)}}
.hq-sheet{~pleft:6px;right:6px;bottom:calc(~B + 72px);max-height:calc(100% - 150px - env(safe-area-inset-top) - env(safe-area-inset-bottom));display:flex;flex-direction:column;~x24px;padding:0 calc(~R - 6px) 8px calc(~L - 6px);box-shadow:0 -10px 34px rgba(0,0,0,.5),~2;~ahqUp .28s cubic-bezier(.2,.9,.3,1)}
#hqUi.bld .hq-sheet{left:0;right:0;bottom:0;border-bottom:0;~x24px 24px 0 0;padding-bottom:~B}
.hq-sheet.half{max-height:min(52%,calc(100% - 70px))}
@keyframes hqUp{from{transform:translateY(40%);opacity:0}}
.hq-sh-h{position:relative;~f;gap:10px;padding:14px 0 6px}
.hq-sh-h::before{content:'';~ptop:5px;left:50%;width:46px;height:5px;margin-left:-23px;~x3px;background:var(--u-bg4)}
.hq-sh-i{flex:none;width:40px;height:40px;display:grid;place-items:center;~x12px;background:~i;font-size:24px}
.hq-sh-t{flex:1;min-width:0;font:400 22px/1 ~h;letter-spacing:.02em;-webkit-text-stroke:4px ~i;paint-order:stroke fill;~e}
.hq-sh-t small{display:block;-webkit-text-stroke:0;font:700 11.5px/1.3 ~b;color:~s;letter-spacing:0;margin-top:2px}
#hqUi .u-tabs{margin:2px 0 8px;overflow-x:auto;scrollbar-width:none}#hqUi .u-tabs::-webkit-scrollbar{display:none}
#hqUi .u-tab{min-height:40px;font-size:14px;flex:1 0 auto;padding:8px 9px}
.hq-body{flex:1;min-height:0;overflow:auto;padding:2px 2px 14px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--u-bg4) transparent}
.hq-msg{margin:0 0 6px;padding:7px 11px;border-radius:12px;background:rgba(0,0,0,.28);font:800 12.5px/1.35 ~b;color:~s}.hq-msg:empty{display:none}.hq-msg.hot{color:~g}.hq-msg.bad{color:#ff7a6a;background:rgba(255,60,40,.12)}
.hq-h{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin:14px 2px 7px;font:400 17px/1.1 ~h}.hq-h:first-child{margin-top:2px}.hq-h small{font:700 12px/1.3 ~b;color:~s}
.hq-c{position:relative;display:flex;flex-direction:column;gap:7px;min-width:0;padding:10px 12px;background:~k;border:~d;~xvar(--u-r3);box-shadow:~1}
.hq-c.gold{border-color:~g}.hq-c.done{border-color:#2f6a2a}.hq-c.dim{opacity:.62}
.hq-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:9px}
.hq-row{~f;gap:10px;min-width:0}.hq-f{flex:1;min-width:0}
.hq-n{font:400 16px/1.12 ~h;overflow-wrap:anywhere}.hq-t{font:700 12px/1.38 ~b;color:~s}.hq-t b{color:#fff;font-weight:800}
.hq-ic{flex:none;width:42px;height:42px;display:grid;place-items:center;~x~r;background:~j;border:2px solid ~i;font-size:25px}
.hq-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:none;min-height:44px;border:~d;~x~r;padding:7px 14px;font:400 15px/1 ~h;background:~K;box-shadow:~1;white-space:nowrap}
.hq-b.pri{background:~g;color:~i~!;box-shadow:~1,inset 0 -3px 0 rgba(0,0,0,.14)}
.hq-b.ok{background:var(--u-green)}.hq-b.red{background:var(--u-red)}
.hq-b.done{background:transparent;border-color:var(--u-line);color:var(--u-lime)~!;box-shadow:none}
.hq-b:disabled,.hq-b.off{background:~k~!;color:var(--u-dim)~!;box-shadow:~1}
.hq-b.claim{~auPulse 1.1s ease-in-out infinite}
.hq-b:active:not(:disabled),.hq-db:active,.hq-pi:active,.hq-bb button:active:not(:disabled){transform:translateY(2px) scale(.97)}
.hq-bs{display:flex;gap:7px;flex-wrap:wrap}.hq-bs .hq-b{flex:1 1 auto}
.hq-p{height:9px;~x5px;background:~i;box-shadow:inset 0 0 0 1px var(--u-line);overflow:hidden;flex:1}.hq-p u{display:block;height:100%;~x5px;background:var(--c,~g);transition:width .6s ease-out}
.hq-m{display:inline-flex;align-items:center;gap:3px;padding:3px 8px 3px 4px;~x999px;background:~i;font:400 12.5px/1 ~h;white-space:nowrap}
.hq-m svg{font-size:15px}.hq-m.no{color:#ff7a6a}.hq-m.cash{color:~g}.hq-m.xp{color:#8fd0ff}.hq-m.ok{color:var(--u-lime)}
.hq-ms{display:flex;flex-wrap:wrap;gap:4px}
.hq-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 1px 9px;scrollbar-width:none;flex:none}.hq-chips::-webkit-scrollbar{display:none}
.hq-chip{flex:none;display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:4px 13px;border:3px solid ~i;~x999px;background:~K;box-shadow:0 2px 0 ~i;font:400 14px/1 ~h;white-space:nowrap}
.hq-chip.on{background:~g;color:~i~!}.hq-chip svg{font-size:18px}.hq-chip .u-bd{position:static;margin-left:2px}
.hq-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.hq-it{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;padding:5px 4px 7px;border:3px solid ~i;border-top:5px solid var(--r,~i);~x13px;background:var(--hq-tex),~k;box-shadow:~1;text-align:center}
.hq-it.on{border-color:~g;background:#2f2a1c}.hq-it.lk .hq-th{filter:grayscale(1) brightness(.5)}
.hq-th{width:82px;height:82px;display:grid;place-items:center;~x10px;background:radial-gradient(circle at 50% 62%,#4a5062,#20232b 72%);font-size:40px;overflow:hidden}
.hq-th canvas{width:82px;height:82px;display:block}
.hq-it .nm{font:400 12.5px/1.05 ~h;max-width:100%;overflow-wrap:anywhere;min-height:2.1em;~f}
.hq-it .pr{font:800 10.5px/1.2 ~b;color:~s;~f;gap:3px;flex-wrap:wrap;justify-content:center}
.hq-it .pr.ok{color:~g}.hq-it .pr.own{color:var(--u-lime)}.hq-it .pr.no{color:#ff7a6a}
.hq-it .rr{~ptop:4px;left:6px;font:400 9px ~h;letter-spacing:.06em;color:var(--r);text-shadow:0 1px 0 ~i;z-index:2}
.hq-it .cn{~ptop:3px;right:4px;min-width:22px;height:20px;padding:0 5px;~x10px;background:var(--u-green);border:2px solid ~i;font:400 12px/16px ~h}
.hq-it .lkb{~ptop:30px;left:50%;transform:translateX(-50%);font-size:26px}
.hq-sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:8px}
.hq-swb{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;min-height:44px;padding:5px 3px 6px;border:3px solid ~i;~x12px;background:~k;box-shadow:~1;font:400 11.5px/1.05 ~h;text-align:center}
.hq-swb i{display:block;width:100%;height:38px;~x8px;border:2px solid ~i}
.hq-swb small{font:800 10px/1.1 ~b;color:~s}.hq-swb small.ok{color:~g}.hq-swb small.own{color:var(--u-lime)}
.hq-swb.on{border-color:~g;background:#2f2a1c}.hq-swb.cur::after{content:'';~ptop:-6px;right:-6px;width:18px;height:18px;~x50%;background:var(--u-green) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7' fill='none' stroke='%23fff' stroke-width='4' stroke-linecap='round'/%3E%3C/svg%3E") center/12px no-repeat;border:2px solid ~i}
.hq-swb.lk i{filter:grayscale(.7) brightness(.55)}
.hq-pv{display:flex;gap:12px;align-items:center;padding:8px;margin-bottom:8px;border:~d;~xvar(--u-r3);background:radial-gradient(circle at 50% 30%,#3a4050,#15171d 75%);box-shadow:~1}
.hq-pv canvas{flex:none;width:150px;height:116px}
.hq-seg{display:flex;gap:4px;padding:4px;background:~j;border:~d;~x~r;flex-wrap:wrap}.hq-seg button{flex:1 1 40%;min-width:0;min-height:42px;border:0;~x8px;padding:6px 4px;background:transparent;color:~s~!;font:400 14px/1.05 ~h}.hq-seg button.on{background:~g;color:~i~!}
.hq-tg{width:60px;height:34px;flex:none;~x17px;border:3px solid ~i;background:var(--u-bg4);position:relative;padding:0}.hq-tg::after{content:'';~ptop:3px;left:3px;width:22px;height:22px;~x50%;background:#fff;transition:left .15s}.hq-tg.on{background:var(--u-green)}.hq-tg.on::after{left:29px}
.hq-tl{display:flex;flex-direction:column;gap:0;position:relative}
.hq-tc{display:flex;gap:11px;padding:10px 11px;margin-bottom:9px;align-items:flex-start}
.hq-tc .art{flex:none;width:104px;height:64px;~x10px;border:2px solid ~i;background:linear-gradient(#3b5b7c,#a6704a 78%,#4a3a2c 78%);overflow:hidden}
.hq-tc .art svg{width:100%;height:100%;display:block}
.hq-tc.cur{border-color:~g;background:var(--hq-tex),#2f2a1c}.hq-tc.past .art{filter:saturate(.6)}.hq-tc.fut{opacity:.78}
.hq-tn{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.hq-tn em{font:400 11px ~h;font-style:normal;color:~g;letter-spacing:.08em}
.hq-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:7px}.hq-st>div{display:flex;flex-direction:column;gap:3px;padding:8px 10px;background:~k;border:2px solid ~i;~x~r;font:700 11px/1.25 ~b;color:~s}.hq-st b{~f;gap:5px;font:400 19px/1.1 ~h;color:#fff}.hq-st b svg{font-size:20px}
.hq-hero{display:flex;gap:12px;align-items:center;padding:10px;border:~d;~xvar(--u-r3);background:var(--hq-tex),linear-gradient(135deg,#3a2f14,#1d1f26 60%);box-shadow:~1;margin-bottom:6px}
.hq-hero .art{flex:none;width:132px;height:80px;~x12px;border:3px solid ~i;overflow:hidden;background:linear-gradient(#3b5b7c,#a6704a 78%,#4a3a2c 78%)}.hq-hero .art svg{width:100%;height:100%;display:block}
.hq-car canvas{width:128px;height:72px;flex:none;~x10px;border:3px solid ~i;background:#cfd5de}
.hq-cars{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.hq-cc{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 6px 8px;border:3px solid ~i;border-top:5px solid var(--r,~i);~x13px;background:~k;box-shadow:~1}
.hq-cc.on{border-color:~g;background:#2f2a1c}.hq-cc canvas{width:120px;height:62px}.hq-cc .nm{font:400 13px/1.05 ~h;text-align:center}
.hq-cc .tag{~ptop:4px;left:6px;font:400 9.5px ~h;letter-spacing:.05em;color:~g}.hq-cc .tag.off{color:var(--u-dim)}
.hq-face{flex:none;width:58px;height:58px;~x14px;border:3px solid ~i;background:radial-gradient(circle at 50% 35%,#4a5062,#1a1d24);overflow:hidden}.hq-face svg{width:100%;height:100%;display:block}
.hq-tro{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:8px}
.hq-tb{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 4px 8px;min-height:44px;border:3px solid ~i;~x13px;background:var(--hq-tex),~k;box-shadow:~1;text-align:center}
.hq-tb svg.tr{width:56px;height:56px}.hq-tb .nm{font:400 12px/1.05 ~h}.hq-tb .dt{font:800 9.5px/1 ~b;color:~s}.hq-tb.hid{opacity:.45}
.hq-bb{~pleft:50%;bottom:0;transform:translateX(-50%);width:min(620px,100%);padding:0 ~R ~B ~L;display:flex;flex-direction:column;gap:7px;~ahqUp .25s ease-out}
.hq-bst{~f;gap:10px;min-height:56px;padding:6px 10px 6px 6px;~x16px;border-left-width:7px}
.hq-bst.ok{border-left-color:#5fd35a}.hq-bst.bad{border-left-color:#ff4d4d}
.hq-bst canvas,.hq-bst .hq-th{flex:none;width:48px;height:48px;~x10px;font-size:26px}
.hq-bst .tx{flex:1;min-width:0}.hq-bst .tx b{display:block;font:400 16px/1.1 ~h;~e;font-weight:400}
.hq-bst .tx span{~f;gap:5px;font:800 12px/1.3 ~b;color:~s}.hq-bst.ok .tx span.v{color:#7ad957}.hq-bst.bad .tx span.v{color:#ff7a6a}
.hq-br{display:flex;gap:6px}
.hq-br button{flex:1 1 0;min-width:0;min-height:50px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:4px 2px;border:~d;~x14px;background:var(--hq-pan);box-shadow:~2;font:400 12.5px/1 ~h;letter-spacing:.03em}
.hq-br button .ic{font-size:22px}.hq-br.hq-bg button{min-height:62px;font-size:15px}.hq-br.hq-bg button .ic{font-size:25px}
.hq-br button.pri{flex:1.8 1 0;background:~g;color:~i~!;box-shadow:~2,inset 0 -4px 0 rgba(0,0,0,.14)}
.hq-br button.on{background:var(--u-green)}.hq-br button:disabled{opacity:1;background:~k~!;color:var(--u-dim)~!}
.hq-br button.pri .sub{font:800 10.5px/1 ~b;letter-spacing:0;color:rgba(0,0,0,.6)}.hq-br button:disabled .sub{color:inherit}
.hq-pay{display:flex;gap:5px;flex:none}.hq-pay button{min-height:36px;padding:2px 9px;border:2px solid ~i;~x999px;background:~K;font:400 11.5px/1 ~h}.hq-pay button.on{background:~g;color:~i~!}
.hq-toasts{~ptop:var(--hq-tt,calc(~T + 92px));left:var(--hq-nl,50%);transform:translateX(-50%);width:var(--hq-nw,min(420px,calc(100% - 24px)));transition:top .2s;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none~!;z-index:5}
.hq-toast{~f;gap:9px;max-width:100%;padding:7px 15px 7px 7px;~x999px;font:400 15px/1.15 ~h;~ahqToast .3s cubic-bezier(.2,1.4,.4,1)}
.hq-toast .ti{flex:none;width:32px;height:32px;~x50%;background:~i;display:grid;place-items:center;font-size:19px}
.hq-toast.out{transition:opacity .35s,transform .35s;opacity:0;transform:translateY(-10px)}
@keyframes hqToast{from{opacity:0;transform:translateY(-16px) scale(.9)}}
.hq-dlg{~pinset:0;z-index:8;~f;justify-content:center;padding:~T ~R ~B ~L;background:rgba(8,9,12,.62)}
.hq-dc{width:min(420px,100%);max-height:100%;display:flex;flex-direction:column;gap:10px;padding:16px;~xvar(--u-r4);box-shadow:~3;~ahqPop .3s cubic-bezier(.2,1.3,.4,1);position:relative;overflow:hidden}
.hq-dc::before{content:'';~pleft:0;right:0;top:0;height:6px;background:var(--hq-haz)}
.hq-dt{font:400 24px/1.05 ~h;text-align:center;-webkit-text-stroke:4px ~i;paint-order:stroke fill;margin-top:4px}
.hq-dh{flex:1;min-height:0;overflow:auto;font:700 14px/1.45 ~b;color:#dfe3ea}
.hq-show{~pinset:0;z-index:7;pointer-events:none~!}
.hq-show>*{pointer-events:auto}
.hq-skip{~ptop:~T;right:~R;min-height:48px;padding:6px 18px;border:~d;~x999px;background:~K;box-shadow:~2;font:400 17px/1 ~h;~f;gap:6px}
.hq-cap{~pleft:50%;bottom:calc(~B + 16px);transform:translateX(-50%);width:min(440px,calc(100% - 24px));padding:12px 16px;~xvar(--u-r3);text-align:center;pointer-events:none~!}
.hq-cap b{display:block;font:400 22px/1.1 ~h;color:~g;-webkit-text-stroke:4px ~i;paint-order:stroke fill;font-weight:400}.hq-cap span{display:block;font:700 13px/1.4 ~b;color:~s;margin:3px 0 8px}
.hq-cap .hq-p{height:12px}.hq-cap .hq-p u{transition:none;background:var(--hq-haz)}
.hq-dust{~pinset:0;pointer-events:none~!;background:radial-gradient(ellipse at 50% 70%,rgba(200,180,150,.35),transparent 60%);~ahqDust 1.2s ease-in-out infinite alternate}
@keyframes hqDust{to{opacity:.4;transform:scale(1.05)}}
.hq-show.fb{background:radial-gradient(circle at 50% 45%,#2a2d36,#0d0e12)}
.hq-show .fbart{~pleft:50%;top:44%;width:min(340px,80vw);transform:translate(-50%,-50%);~x18px;border:4px solid ~i;overflow:hidden;background:linear-gradient(#3b5b7c,#a6704a 78%,#4a3a2c 78%)}
.hq-show .fbart svg{display:block;width:100%}
.hq-done .nw{display:flex;flex-direction:column;gap:6px}
.hq-done .nw div{~f;gap:9px;padding:6px 9px;~x12px;background:~j;border:2px solid ~i;font:400 14.5px/1.15 ~h}.hq-done .nw div svg{font-size:22px;flex:none}.hq-done .nw small{display:block;font:700 11px/1.3 ~b;color:~s}
.hq-burst{~pleft:50%;top:-30px;width:240px;height:240px;margin-left:-120px;background:repeating-conic-gradient(rgba(255,197,49,.16) 0 10deg,transparent 10deg 20deg);~x50%;~ahqSpin 9s linear infinite;pointer-events:none}
@keyframes hqSpin{to{transform:rotate(360deg)}}
.hq-empty{text-align:center;align-items:center;padding:18px 12px}.hq-empty>.ic{font-size:40px}
#hqUi.show .hq-top,#hqUi.show .hq-dock,#hqUi.show .hq-side,#hqUi.show .hq-prompt{opacity:0;pointer-events:none;transform:translateY(-12px)}
#hqUi.show .hq-dock{transform:translate(-50%,20px)}
#hqUi.bld .hq-dock,#hqUi.bld .hq-prompt{display:none}
#hqUi.busy [data-a]{pointer-events:none}
@media (min-width:900px) and (min-height:520px){
 .hq-sheet,.hq-sheet.half{left:auto;right:~R;top:calc(~T + 88px);bottom:~B;width:440px;max-height:none;~x22px;border-bottom:~d;box-shadow:~3;~ahqSide .28s cubic-bezier(.2,.9,.3,1)}
 .hq-sh-h::before{display:none}
 .hq-dock{left:~L;transform:none;width:560px;padding:0 0 ~B}
 #hqUi.show .hq-dock{transform:translateY(20px)}
 .hq-pop{left:~L;transform:none;~anone}
 .hq-bb{left:~L;transform:none;width:560px;padding:0 0 ~B}
 #hqUi.sheet .hq-side{right:calc(~R + 452px)}
 #hqUi.sheet .hq-prompt{right:calc(~R + 452px)}
}
@keyframes hqSide{from{transform:translateX(40px);opacity:0}}
@media (max-width:380px){.hq-db{height:60px;font-size:11.5px}.hq-db .ic{font-size:24px}.hq-tier b{font-size:15px}.hq-grid{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}.hq-th,.hq-th canvas{width:76px;height:76px}.hq-pv canvas{width:128px;height:100px}}
@media (max-height:600px){.hq-db{height:56px}.hq-prompt{bottom:calc(~B + 66px);min-height:50px}.hq-prompt .pi{width:38px;height:38px}.hq-side{top:calc(~T + 84px)}}
@media (max-width:340px){.hq-home .ha{width:56px}.hq-home .ht b{font-size:16px}}
@media (prefers-reduced-motion:reduce){#hqUi *,#hqUi *::before,#hqUi *::after,.hq-home,.hq-home *{animation-duration:.01ms~!;animation-iteration-count:1~!;transition-duration:.01ms~!}}
/* over the headquarters: the game's own notifications sit under the top bar (clear of the dock and the panels), the music hint goes */
body.hq-in #wcTapPill{display:none~!}
body.hq-on #wcToasts,body.hq-on #wcToasts.menu{top:var(--hq-nt,calc(env(safe-area-inset-top) + 96px));bottom:auto;left:var(--hq-nl,50%);width:var(--hq-nw,min(340px,calc(100vw - 128px)));flex-direction:column;transition:top .2s}
body.hq-on #wcToasts.menu .wt{animation-name:wtIn}body.hq-on #wcToasts.menu .wt.out,body.hq-on #wcToasts.menu .wt.level.out{animation-name:wtOut}body.hq-on #wcToasts.menu .wt.level{animation-name:wtPop}
/* the home screen strip */
.hq-home{position:relative;flex:none;~f;gap:10px;width:100%;min-height:54px;padding:4px 12px 4px 6px;border:~d;~xvar(--u-r3);background:var(--hq-tex,none),linear-gradient(100deg,#2b2a22,#1d2027 55%,#24211a);box-shadow:~2;color:#fff;text-align:left;cursor:pointer;overflow:hidden;isolation:isolate;~auIn .35s cubic-bezier(.2,.9,.3,1) .1s backwards}
.hq-home::before{content:'';~pleft:0;top:0;bottom:0;width:7px;background:repeating-linear-gradient(-45deg,~g 0 7px,~i 7px 14px)}
.hq-home .ha{flex:none;width:76px;height:44px;margin-left:6px;~x9px;border:2px solid ~i;overflow:hidden;background:linear-gradient(#2c4a6b,#8a5a3a 80%,#3a2e24 80%)}
.hq-home .ha svg{display:block;width:100%;height:100%}
.hq-home .ht{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.hq-home .ht b{font:400 19px/1 ~h;letter-spacing:.04em;color:~g;-webkit-text-stroke:4px ~i;paint-order:stroke fill;font-weight:400;white-space:nowrap}
.hq-home .ht i{font:800 11.5px/1.15 ~b;font-style:normal;color:#dfe3ea;~e}
.hq-home .ht i em{font-style:normal;color:~g}
.hq-home .hg{flex:none;display:inline-flex;align-items:center;gap:4px;padding:7px 12px;border:~d;~x~r;background:~g;color:~i;font:400 15px/1 ~h;box-shadow:0 3px 0 ~i}
.hq-home .hg svg{font-size:13px}
.hq-home .u-bd{top:4px;right:auto;left:66px}
.hq-home.ready .hg{~auPulse 1.3s ease-in-out infinite}
@media (max-height:700px) and (orientation:portrait){.hq-home{min-height:46px}.hq-home .ha{width:62px;height:36px}.hq-home .ht b{font-size:17px}.hq-home .hg{padding:5px 10px;font-size:14px}.hq-home .u-bd{left:52px}}
@media (max-height:600px) and (orientation:portrait){.hq-home{min-height:42px;padding-top:2px;padding-bottom:2px}.hq-home .ht i{font-size:10.5px}}
@media (orientation:landscape) and (max-height:560px){.hq-home{min-height:42px}.hq-home .ha{height:32px;width:56px}}
/* room for the strip: the home screen tightens a little while it is there (logo, subtitles, gaps) */
.wc-menu.hqm .wc-logo{width:min(calc(100% - 84px),660px,calc(22vh * 2.63))}
@media (max-height:900px) and (orientation:portrait){.wc-menu.hqm .mc-s{display:none}.wc-menu.hqm .mc-r{margin-top:5px}.wc-menu.hqm .wc-mode{min-height:clamp(118px,19vh,200px)}}
@media (max-height:700px) and (orientation:portrait){.wc-menu.hqm{gap:7px}.wc-menu.hqm .wc-logo{width:min(calc(100% - 120px),660px,calc(17vh * 2.63))}.wc-menu.hqm .mc-r{display:none}.wc-menu.hqm .wc-head{gap:6px}.wc-menu.hqm .wc-modes{gap:8px}.wc-menu.hqm .wc-mode{min-height:108px}.wc-menu.hqm .mc-ch{margin-top:5px}}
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
  });
  const HQ_MAT_IC = { wood: 'plank', scrap: 'scrap', concrete: 'brick', glass: 'glass', elec: 'chip', fabric: 'cloth', mech: 'mgear', rare: 'gem' };
  const HQ_MAT_WHERE = {
    wood: 'Crates, fences and broken furniture all over town', scrap: 'Wrecked cars, junk piles and dead police cruisers',
    concrete: 'Ruined buildings and rubble piles', glass: 'Shop fronts, offices and car windows',
    elec: 'Garages, offices, arcades and the police station', fabric: 'Houses, laundromats and clothes shops',
    mech: 'Garages, warehouses and wrecked trucks', rare: 'Bosses, rare crates and the hardest missions',
  };
  const HQ_CAT_IC = { seat: 'couch', bed: 'bed', table: 'hammer', tech: 'radio', kitchen: 'box', games: 'game', light: 'bulb', decor: 'star', plant: 'leaf', outdoor: 'tree', holiday: 'gift' };
  const HQ_TRO_IC = { cup: 'trophy', skull: 'skull', car: 'car', wave: 'wave', star: 'star', key: 'key', medal: 'medal', gem: 'gem', crown: 'crown', building: 'city', wrench: 'wrench', flame: 'flame', heart: 'heart', target: 'target', book: 'book', boot: 'boot' };
  const HQ_TRO_C = ['#d98a4a', '#cfd5df', '#ffc531', '#8fe8ff'];

  /* ---------- state ---------- */
  const HQU = {
    el: null, built: false, panel: null, arg: null, tab: {}, pop: null, prompt: null, busy: false, msg: '', msgK: '', msgT: 0, evts: false,
    cat: 'seat', pay: 'cash', snap: true, deco: { kind: 'wall', room: null, pick: null }, garSel: null, troHid: false, rmv: null,
    showing: null, floors: [0],
  };
  // build mode: ghost = the object being placed or moved ({ id, f, x, z, r, room, u? }); mode 'new' | 'move'; sel = a placed u
  const HQBM = { on: false, cat: false, ghost: null, mode: 'new', sel: null, ok: null, drag: null, pend: null, his: [], red: [], spin: 0 };
  const hqE = id => document.getElementById(id);
  const hqRed = () => typeof reduced === 'function' ? reduced() : false;
  const hqSave_ = () => typeof hqS === 'function' ? hqS() : null;
  const hqT = () => typeof hqTier === 'function' ? hqTier() : 1;
  const hqTD = t => (typeof hqTierDef === 'function' ? hqTierDef(t) : null) || HQ_TIERS[cl(t, 1, HQ_TIERS.length) - 1];
  // a call into another part (WORLD, LIFE, CORE) that may be missing: skipped quietly when it is, logged when it throws
  const hqXF = () => HQU.xf || (HQU.xf = { hqAssign: typeof hqAssign === 'function' && hqAssign, hqBuy: typeof hqBuy === 'function' && hqBuy, hqFocus: typeof hqFocus === 'function' && hqFocus, hqRebuild: typeof hqRebuild === 'function' && hqRebuild, hqSetFloor: typeof hqSetFloor === 'function' && hqSetFloor, hqSetLight: typeof hqSetLight === 'function' && hqSetLight, hqSetPreview: typeof hqSetPreview === 'function' && hqSetPreview, hqTalk: typeof hqTalk === 'function' && hqTalk });
  function hqX(n, ...a) { const f = hqXF()[n]; if (!f) return undefined; try { return f(...a); } catch (e) { console.error('[HQ UI] ' + n, e); } }
  const hqTry = (f, d) => { try { return f(); } catch (e) { console.error('[HQ UI]', e); return d; } };
  const hqCap = s => s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : '';
  const HQ_VW = { none: 'Nothing to place', item: 'Unknown item', floor: 'Not on this floor', outside: 'Outside the building', rooms: 'Spans two rooms', locked: 'Room not built yet', outdoor: 'Outdoor item: put it outside', indoor: 'Indoor item: keep it inside', blocked: 'Something is in the way', overlap: 'Overlaps another object', car: 'That is a parking spot', stairs: 'Blocks the stairs', door: 'Blocks a doorway', wall: 'Needs a solid wall behind it', path: 'Would block the way through', error: 'Can’t place here' };
  const hqVW = w => HQ_VW[w] || (w ? hqCap(w) : 'Does not fit here');
  const hqRoomName = id => (HQ_RBY[id] || { n: id === 'yard' ? 'Yard' : hqCap(id || '') }).n;
  const hqStoredN = id => typeof hqStored === 'function' ? hqTry(() => hqStored(id), 0) : 0;
  const hqOwnN = id => { const s = hqSave_(); return s && s.own ? s.own[id] || 0 : 0; };
  const hqMatHave = id => { const s = hqSave_(); return s && s.mats ? s.mats[id] || 0 : 0; };
  const hqMatTotal = () => HQ_MATS.reduce((n, m) => n + hqMatHave(m.id), 0);
  const hqMisList = () => typeof hqMissions === 'function' ? hqTry(hqMissions, []) || [] : [];
  const hqMisReady = () => hqMisList().filter(m => m.done && !m.got).length;
  const hqNextCost = () => hqT() < HQ_TIERS.length && typeof hqCost === 'function' ? hqTry(() => hqCost('tier'), null) : null;
  const hqCanC = c => !c ? { ok: false, why: 'max' } : typeof hqCan === 'function' ? hqTry(() => hqCan(c), { ok: false, why: '' }) : { ok: S.cash >= (c.cash || 0), why: 'cash' };
  const hqUpReady = () => { const c = hqNextCost(); return !!c && hqCanC(c).ok; };
  const hqOpenRooms = () => typeof hqRoomsOpen === 'function' ? hqTry(hqRoomsOpen, []) || [] : hqRoomsAt(hqT());

  /* ---------- small pictures: the tier art, survivors' faces, trophies ---------- */
  // a headquarters drawn for a tier, getting bigger and fancier with each one (viewBox 120x64, ground at y 50)
  function hqTierArt(t) {
    const O = 'stroke="#14161c" stroke-width="2" stroke-linejoin="round"', p = [];
    const wall = t >= 7 ? '#dfe4ea' : t >= 5 ? '#b9b3a6' : t >= 3 ? '#9a8f80' : '#7d6a5a', roof = t >= 4 ? '#3a3f4b' : '#5a4a3c';
    const bw = Math.min(96, 34 + t * 7), x0 = 60 - bw / 2, h1 = t >= 4 ? 20 : 16, y1 = 50 - h1;
    p.push('<rect x="0" y="0" width="120" height="50" fill="' + (t >= 8 ? '#26365a' : '#3b5b7c') + '"/>');
    if (t >= 8) p.push('<circle cx="100" cy="12" r="5" fill="#f4f7d0"/><g fill="#fff" opacity=".7"><circle cx="20" cy="8" r=".8"/><circle cx="44" cy="14" r=".7"/><circle cx="76" cy="6" r=".8"/><circle cx="88" cy="20" r=".6"/></g>');
    else p.push('<circle cx="98" cy="14" r="7" fill="#ffcf8a" opacity=".55"/>');
    p.push('<rect x="0" y="50" width="120" height="14" fill="' + (t >= 6 ? '#4a6a38' : '#4a3a2c') + '"/>');
    if (t >= 9) p.push(`<rect x="${x0 + 6}" y="52" width="${bw - 12}" height="10" fill="#22252c" ${O}/><g fill="#ffc531"><rect x="${x0 + 14}" y="55" width="5" height="3"/><rect x="${x0 + 30}" y="55" width="5" height="3"/><rect x="${x0 + bw - 24}" y="55" width="5" height="3"/></g>`);
    if (t >= 10) for (const tx of [x0 - 8, x0 + bw - 2]) p.push(`<rect x="${tx}" y="10" width="10" height="40" fill="#5a606c" ${O}/><path d="M${tx + 5} 10v-7l7 3-7 2" fill="#e8383d" stroke="#14161c" stroke-width="1.2"/><g fill="#ffc531"><rect x="${tx + 3}" y="16" width="4" height="3"/><rect x="${tx + 3}" y="26" width="4" height="3"/><rect x="${tx + 3}" y="36" width="4" height="3"/></g>`);
    if (t >= 6) p.push(`<path d="M2 50v-7h116v7" fill="none" stroke="#8f9196" stroke-width="3"/><path d="M2 43h116" stroke="#14161c" stroke-width="1"/>`);
    else if (t >= 3) p.push(`<g stroke="#8a6a4a" stroke-width="1.6"><path d="M4 50v-8M10 50v-8M16 50v-8M104 50v-8M110 50v-8M116 50v-8"/><path d="M3 44h14M103 44h14"/></g>`);
    // the main block
    if (t <= 1) p.push(`<path d="M${x0} 50V${y1 + 2}l${bw * .3} -4 ${bw * .2} 3 ${bw * .3} -5 ${bw * .2} 4V50z" fill="${wall}" ${O}/>`);
    else if (t === 4) p.push(`<path d="M${x0} 50V${y1}l${bw / 4} -6v6l${bw / 4} -6v6l${bw / 4} -6v6l${bw / 4} -6V50z" fill="${wall}" ${O}/>`);
    else p.push(`<rect x="${x0}" y="${y1}" width="${bw}" height="${h1}" fill="${wall}" ${O}/><rect x="${x0 - 2}" y="${y1 - 3}" width="${bw + 4}" height="4" fill="${roof}" ${O}/>`);
    // a second storey and up
    if (t >= 5) { const w2 = bw * .62, x2 = 60 - w2 / 2; p.push(`<rect x="${x2}" y="${y1 - 15}" width="${w2}" height="15" fill="${t >= 7 ? '#9fd4f0' : wall}" ${O}/>`);
      if (t >= 7) p.push(`<path d="M${x2 + w2 / 3} ${y1 - 15}v15M${x2 + w2 * 2 / 3} ${y1 - 15}v15" stroke="#14161c" stroke-width="1.2"/>`);
      else p.push(`<g fill="#ffd27a"><rect x="${x2 + 5}" y="${y1 - 11}" width="6" height="5"/><rect x="${x2 + w2 - 11}" y="${y1 - 11}" width="6" height="5"/></g>`);
      p.push(`<path d="M${x2 + w2 - 6} ${y1 - 15}v-9M${x2 + w2 - 9} ${y1 - 21}h6" stroke="#14161c" stroke-width="1.4"/>`);
      if (t >= 8) p.push(`<path d="M${x2 + 4} ${y1 - 15}a7 7 0 0 1 14 0z" fill="#cfd5df" ${O}/><ellipse cx="${x2 + w2 - 16}" cy="${y1 - 16}" rx="8" ry="2" fill="#3a3f4b"/><path d="M${x2 + w2 - 18} ${y1 - 17}h4" stroke="#ffc531" stroke-width="1.2"/>`); }
    // the garage door and windows
    const gw = Math.min(26, bw * .34), gx = x0 + 6;
    p.push(`<rect x="${gx}" y="${50 - 13}" width="${gw}" height="13" fill="${t <= 1 ? '#6d4a35' : '#8f98a6'}" ${O}/><path d="M${gx} ${50 - 9}h${gw}M${gx} ${50 - 5}h${gw}" stroke="#14161c" stroke-width="1" opacity=".6"/>`);
    if (t <= 1) p.push(`<path d="M${gx + 4} ${50 - 12}l6 5M${gx + gw - 6} ${50 - 8}l-3 6" stroke="#14161c" stroke-width="1"/>`);
    const wn = Math.max(1, Math.floor((bw - gw - 18) / 13));
    for (let i = 0; i < wn; i++) { const wx = gx + gw + 6 + i * 13; p.push(t <= 1 ? `<rect x="${wx}" y="${y1 + 5}" width="8" height="6" fill="#7a5534" ${O}/>` : `<rect x="${wx}" y="${y1 + 5}" width="8" height="6" fill="${t >= 2 ? '#ffd27a' : '#2a2d34'}" ${O}/>`); }
    if (t >= 2) p.push(`<circle cx="${gx + gw / 2}" cy="${50 - 16}" r="1.8" fill="#ffe066"/>`);
    if (t >= 3) p.push(`<rect x="${x0 + bw + 2}" y="42" width="9" height="8" fill="#5d6b43" ${O}/><path d="M${x0 + bw + 4} 45h5" stroke="#ffc531" stroke-width="1.2"/>`);
    if (t >= 5 && t < 7) p.push(`<path d="M${x0 - 14} 50v-10l7-5 7 5v10z" fill="#9fe0b0" opacity=".9" ${O}/>`);
    if (t >= 7) p.push(`<rect x="${x0 - 18}" y="47" width="16" height="3" rx="1" fill="#4dc3ff" ${O}/>`);
    if (t <= 1) p.push('<g fill="#5fb84a"><path d="M14 50l2-6 2 6zM96 50l3-7 2 7zM104 50l2-4 2 4z"/></g>');
    return `<svg viewBox="0 0 120 64" aria-hidden="true">${p.join('')}</svg>`;
  }
  // a survivor's face from their look (a dark silhouette with a question mark until rescued)
  function hqFace(sv) {
    const k = !!(sv && sv.rescued), L = (sv && sv.look) || {}, skin = k ? L.skin || '#d9a27a' : '#0e1014', hair = k ? L.hair || '#3a2c22' : '#0e1014', top = k ? L.top || '#4da3ff' : '#0e1014';
    const st = k ? 'stroke="#14161c" stroke-width="2"' : 'stroke="#3a404d" stroke-width="2"';
    let hs = '';
    const hst = L.hairStyle || 'short';
    if (hst === 'long') hs = `<path d="M15 26c0-12 7-17 15-17s15 5 15 17v14h-5V26H20v14h-5z" fill="${hair}" ${st}/>`;
    else if (hst === 'bald') hs = '';
    else if (hst === 'mohawk') hs = `<path d="M27 6h6v12h-6z" fill="${hair}" ${st}/>`;
    else hs = `<path d="M17 24c0-10 6-15 13-15s13 5 13 15c-4-4-9-5-13-5s-9 1-13 5z" fill="${hair}" ${st}/>`;
    const hat = k && L.hat ? `<path d="M16 18c2-7 8-10 14-10s12 3 14 10z" fill="${L.hat}" ${st}/><path d="M14 18h32" stroke="#14161c" stroke-width="3"/>` : '';
    return `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M8 62c0-12 10-19 22-19s22 7 22 19z" fill="${top}" ${st}/><rect x="26" y="36" width="8" height="8" fill="${skin}" ${st}/><ellipse cx="30" cy="27" rx="12" ry="13" fill="${skin}" ${st}/>${hs}${hat}${k ? '<circle cx="25.5" cy="28" r="1.6" fill="#14161c"/><circle cx="34.5" cy="28" r="1.6" fill="#14161c"/><path d="M26 34q4 3 8 0" fill="none" stroke="#14161c" stroke-width="1.6" stroke-linecap="round"/>' : '<text x="30" y="33" text-anchor="middle" font-family="Lilita One,Arial Black,sans-serif" font-size="16" fill="#ffc531">?</text>'}</svg>`;
  }
  // a trophy: a cup or a plaque by tier (bronze, silver, gold, platinum) with the trophy's emblem
  function hqTroSvg(tr) {
    const c = HQ_TRO_C[cl(tr.tier | 0, 0, 3)], ic = ICS[HQ_TRO_IC[tr.kind] || 'trophy'] || ICS.trophy;
    return `<svg class="tr" viewBox="0 0 60 60" aria-hidden="true"><path d="M14 8h32v12a16 16 0 0 1-32 0z" fill="${c}" stroke="#14161c" stroke-width="2.6"/><path d="M14 12H7a7 7 0 0 0 9 9M46 12h7a7 7 0 0 1-9 9" fill="none" stroke="#14161c" stroke-width="2.6"/><path d="M26 35h8v8h-8z" fill="${c}" stroke="#14161c" stroke-width="2.2"/><rect x="17" y="43" width="26" height="10" rx="2" fill="#3a3f4b" stroke="#14161c" stroke-width="2.6"/><path d="M20 11q2 10 7 14" stroke="#fff" stroke-width="2" opacity=".35" fill="none"/><g transform="translate(21.5 11) scale(.71)">${ic}</g></svg>`;
  }

  /* ---------- 3D pictures of the furniture (rendered once each with the game's renderer, like the shop's guns) ---------- */
  const HQP = { pics: new Map(), q: [], on: false, rt: null, sc: null, cam: null, buf: null, fail: false };
  const HQP_N = 168;
  const hqpOk = () => !HQP.fail && typeof hqModel === 'function' && gfx === 2 && !!X && !!window.THREE;
  function hqpSetup() {
    HQP.rt = new THREE.WebGLRenderTarget(HQP_N, HQP_N, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false });
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x7d7468, .75));
    const k = new THREE.DirectionalLight(0xfff2dc, .7); k.position.set(-.5, 1, .8); sc.add(k);
    const r2 = new THREE.DirectionalLight(0xcfe0ff, .3); r2.position.set(.9, .3, -.6); sc.add(r2);
    HQP.sc = sc; HQP.cam = new THREE.PerspectiveCamera(28, 1, 1, 6000); HQP.buf = new Uint8Array(HQP_N * HQP_N * 4);
  }
  // one picture (a canvas) of a furniture id seen from 3/4 (ang turns it)
  function hqpMake(id, ang) {
    if (!HQP.rt) hqpSetup();
    const m = hqModel(id, 0); if (!m) return null;
    const grp = new THREE.Group(), N = HQP_N; grp.add(m); grp.rotation.y = ang === undefined ? -.62 : ang; grp.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(grp), cen = box.getCenter(new THREE.Vector3()), rad = Math.max(8, box.getBoundingSphere(new THREE.Sphere()).radius);
    const cam = HQP.cam, dist = rad / Math.sin(THREE.MathUtils.degToRad(14)) * 1.04, dir = new THREE.Vector3(0, .62, 1).normalize();
    cam.position.copy(cen).addScaledVector(dir, dist); cam.near = dist * .2; cam.far = dist * 3; cam.updateProjectionMatrix(); cam.lookAt(cen);
    HQP.sc.add(grp);
    const r = X.renderer, oRT = r.getRenderTarget(), oC = r.getClearColor(new THREE.Color()), oA = r.getClearAlpha();
    try { r.setRenderTarget(HQP.rt); r.setClearColor(0x000000, 0); r.clear(true, true, false); r.render(HQP.sc, cam); r.readRenderTargetPixels(HQP.rt, 0, 0, N, N, HQP.buf); }
    finally { r.setRenderTarget(oRT); r.setClearColor(oC, oA); HQP.sc.remove(grp); }
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), img = g.createImageData(N, N), row = N * 4;
    for (let y = 0; y < N; y++) img.data.set(HQP.buf.subarray((N - 1 - y) * row, (N - y) * row), y * row);
    g.putImageData(img, 0, 0); return cv;
  }
  // fill every [data-th=id] holder with the picture (queued, a few per frame)
  function hqpPaint(root) {
    if (!root || !hqpOk()) return;
    for (const el of root.querySelectorAll('[data-th]')) { const id = el.dataset.th; if (el.dataset.ok) continue; const p = HQP.pics.get(id); if (p) hqpPut(el, p); else if (!HQP.q.includes(id)) HQP.q.push(id); }
    if (HQP.q.length && !HQP.on) { HQP.on = true; requestAnimationFrame(hqpPump); }
  }
  function hqpPut(el, pic) { const c = document.createElement('canvas'); c.width = c.height = HQP_N; c.getContext('2d').drawImage(pic, 0, 0); el.textContent = ''; el.appendChild(c); el.dataset.ok = 1; }
  function hqpPump() {
    const t0 = performance.now();
    while (HQP.q.length && performance.now() - t0 < 9) {
      const id = HQP.q.shift(); let pic = null;
      try { pic = hqpMake(id); } catch (e) { console.error('[HQ UI] picture failed', id, e); }
      if (!pic) continue; HQP.pics.set(id, pic);
      if (HQU.el) for (const el of HQU.el.querySelectorAll(`[data-th="${id}"]`)) if (!el.dataset.ok) hqpPut(el, pic);
    }
    if (HQP.q.length && HQU.el && !HQU.el.hidden) requestAnimationFrame(hqpPump); else HQP.on = false;
  }
  // the selected item turning slowly in the build bar (12 angles, made once)
  function hqpSpin() {
    const cv = HQU.el && HQU.el.querySelector('.hq-bst canvas'); if (!cv || !HQBM.ghost) { HQBM.spin = 0; return; }
    const id = HQBM.ghost.id, k = Math.floor(performance.now() / 140) % 12, key = id + '@' + k;
    let p = HQP.pics.get(key); if (!p && hqpOk()) { try { p = hqpMake(id, -.62 + k * TAU / 12); if (p) HQP.pics.set(key, p); } catch (e) { HQP.fail = true; } }
    if (p) { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(p, 0, 0, cv.width, cv.height); }
    HQBM.spin = hqRed() ? 0 : requestAnimationFrame(hqpSpin);
  }

  /* ---------- the room preview for walls, floors, doors, windows and the outside (2D, isometric) ---------- */
  function hqPat(g, pat, w, h, col) {
    g.lineWidth = .045; g.strokeStyle = 'rgba(0,0,0,.28)';
    const L = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    if (pat === 'brick' || pat === 'stone') { const rh = pat === 'stone' ? .5 : .28; for (let v = 0, i = 0; v < h; v += rh, i++) { L(0, v, w, v); for (let u = (i % 2) * .3; u < w; u += .6) L(u, v, u, v + rh); } }
    else if (pat === 'plank') { for (let u = 0, i = 0; u < w; u += .34, i++) { L(u, 0, u, h); L(u, (i * .7) % h, u + .34, (i * .7) % h); } }
    else if (pat === 'tile' || pat === 'check') { for (let u = 0; u <= w; u += .5) L(u, 0, u, h); for (let v = 0; v <= h; v += .5) L(0, v, w, v); if (pat === 'check') { g.fillStyle = 'rgba(20,22,28,.75)'; for (let u = 0, i = 0; u < w; u += .5, i++) for (let v = 0, j = 0; v < h; v += .5, j++) if ((i + j) % 2) g.fillRect(u, v, .5, .5); } }
    else if (pat === 'plate') { for (let u = 0; u <= w; u += 1) L(u, 0, u, h); for (let v = 0; v <= h; v += 1) L(0, v, w, v); g.fillStyle = 'rgba(0,0,0,.35)'; for (let u = .12; u < w; u += 1) for (let v = .12; v < h; v += 1) { g.fillRect(u, v, .07, .07); g.fillRect(u + .76, v + .76, .07, .07); } }
    else if (pat === 'stripe') { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = '#1b1d22'; for (let u = -h; u < w + h; u += .7) { g.beginPath(); g.moveTo(u, 0); g.lineTo(u + .35, 0); g.lineTo(u + .35 + h, h); g.lineTo(u + h, h); g.fill(); } g.restore(); }
    else if (pat === 'marble') { g.strokeStyle = 'rgba(120,120,130,.4)'; g.lineWidth = .03; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(i * .9, 0); g.bezierCurveTo(i * .9 + .6, h * .3, i * .9 - .3, h * .6, i * .9 + .5, h); g.stroke(); } }
    else if (pat === 'gold') { g.fillStyle = '#d9a72c'; g.fillRect(0, h * .3, w, .08); g.fillRect(0, h * .75, w, .08); for (let u = .5; u < w; u += 1) g.fillRect(u, h * .3, .05, h * .45); }
    else if (pat === 'crack') { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .04; g.beginPath(); g.moveTo(.4, .6); g.lineTo(1.2, 1.1); g.lineTo(1.5, 1.9); g.lineTo(2.3, 2.3); g.moveTo(2.6, .4); g.lineTo(3.1, 1.2); g.lineTo(3.6, 1.3); g.stroke(); }
    else if (pat === 'fleck') { for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.3)'; g.fillRect((i * 37 % 97) / 97 * w, (i * 61 % 89) / 89 * h, .05, .05); } }
    else if (pat === 'gloss') { g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(.6, 0); g.lineTo(1.4, 0); g.lineTo(.4, h); g.lineTo(-.4, h); g.fill(); }
    else if (pat === 'camo') { const cs = ['#3e4a2c', '#7a7450', '#2a3020']; for (let i = 0; i < 14; i++) { g.fillStyle = cs[i % 3]; g.beginPath(); g.ellipse((i * 41 % 97) / 97 * w, (i * 29 % 83) / 83 * h, .35, .2, i, 0, TAU); g.fill(); } }
  }
  const hqSurf = (L, id) => L.find(q => q.id === id) || L[0];
  // draw a room corner (two walls and the floor) or, for the outside, the building's corner, into a canvas
  function hqRoomDraw(cv, o) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, K = W / 9.4, cx = W / 2, oy = o.ext ? H * .2 : H * .42;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    const face = (a, b, c, d, w, h, col, pat, shade, extra) => {
      g.save(); g.setTransform(a, b, c, d, cx, oy + (o.ext ? 0 : 0)); g.beginPath(); g.rect(0, 0, w, h); g.clip();
      g.fillStyle = col; g.fillRect(0, 0, w, h); if (pat) hqPat(g, pat, w, h, col); if (extra) extra(g);
      if (shade) { g.fillStyle = shade; g.fillRect(0, 0, w, h); }
      g.restore(); g.save(); g.setTransform(a, b, c, d, cx, oy); g.lineWidth = 2.4 / K; g.strokeStyle = '#14161c'; g.strokeRect(0, 0, w, h); g.restore();
    };
    const door = (g2, x, w, col) => { g2.fillStyle = col; g2.fillRect(x, 0, w, 2.15); g2.lineWidth = .06; g2.strokeStyle = '#14161c'; g2.strokeRect(x, 0, w, 2.15); g2.fillStyle = '#ffc531'; g2.fillRect(x + w - .2, 1.05, .1, .1); };
    const win = (g2, x, y, w, h, s) => { g2.fillStyle = s.c; g2.fillRect(x, y, w, h); g2.lineWidth = .06; g2.strokeStyle = '#14161c'; g2.strokeRect(x, y, w, h);
      if (s.id === 'win_board') { g2.fillStyle = '#8a5d38'; for (let i = 0; i < 3; i++) g2.fillRect(x - .05, y + .1 + i * h / 3, w + .1, h / 5); }
      else if (s.id === 'win_bars') { for (let i = 1; i < 5; i++) { g2.beginPath(); g2.moveTo(x + i * w / 5, y); g2.lineTo(x + i * w / 5, y + h); g2.stroke(); } }
      else { g2.beginPath(); g2.moveTo(x + w / 2, y); g2.lineTo(x + w / 2, y + h); g2.moveTo(x, y + h / 2); g2.lineTo(x + w, y + h / 2); g2.stroke(); g2.strokeStyle = 'rgba(255,255,255,.6)'; g2.beginPath(); g2.moveTo(x + .15, y + .45); g2.lineTo(x + .45, y + .15); g2.stroke(); } };
    const dS = hqSurf(HQ_DOORS, o.door), wS = hqSurf(HQ_WINDOWS, o.win);
    if (o.ext) {
      const eS = hqSurf(HQ_EXT, o.wall); g.fillStyle = '#4a3a2c'; g.beginPath(); g.moveTo(cx, oy + 4 * K + 2.6 * K); g.lineTo(cx - 4.6 * K, oy + 2.3 * K + 2.6 * K); g.lineTo(cx, oy + 2.6 * K); g.lineTo(cx + 4.6 * K, oy + 2.3 * K + 2.6 * K); g.fill();
      // the outside: the front (z = 4 plane, to the left) and the side (x = 4, to the right), flipped so y goes down
      face(-K, K / 2, 0, K, 4, 2.6, eS.c, eS.pat, 'rgba(0,0,0,.18)', g2 => { g2.save(); g2.translate(0, 2.6); g2.scale(1, -1); win(g2, 1.2, 1.1, 1.3, .9, wS); win(g2, 2.8, 1.1, .8, .9, wS); g2.restore(); });
      face(K, K / 2, 0, K, 4, 2.6, eS.c, eS.pat, null, g2 => { g2.save(); g2.translate(0, 2.6); g2.scale(1, -1); door(g2, 1.6, .9, dS.c); g2.restore(); });
      g.save(); g.setTransform(K, K / 2, -K, K / 2, cx, oy - 0 * K); g.fillStyle = '#3a3f4b'; g.fillRect(0, 0, 4, 4); g.lineWidth = 2.4 / K; g.strokeStyle = '#14161c'; g.strokeRect(0, 0, 4, 4); g.restore();
      return;
    }
    const wS2 = hqSurf(HQ_WALLS, o.wall), fS = hqSurf(HQ_FLOORS, o.floor);
    // floor (x along right-down, z along left-down), then the left wall (x = 0) and the right wall (z = 0), y up
    face(K, K / 2, -K, K / 2, 4, 4, fS.c, fS.pat, 'rgba(0,0,0,.08)');
    face(-K, K / 2, 0, -K, 4, 3, wS2.c, wS2.pat, 'rgba(0,0,0,.2)', g2 => win(g2, 1.3, 1.1, 1.4, 1.1, wS));
    face(K, K / 2, 0, -K, 4, 3, wS2.c, wS2.pat, null, g2 => door(g2, 2.4, .9, dS.c));
  }

  /* ---------- the home screen strip ---------- */
  function hqHomeBtn() {
    const slot = hqE('hqHomeSlot'); if (!slot || !S) return;
    hqCss(); const mn = slot.closest('.wc-menu');
    if (typeof hqOpen !== 'function') { slot.innerHTML = ''; return; }
    if (mn) mn.classList.add('hqm');
    const t = hqT(), d = hqTD(t), bd = hqMisReady() + (hqUpReady() ? 1 : 0);
    slot.innerHTML = `<button class="hq-home${bd ? ' ready' : ''}" id="hqHomeB" aria-label="Headquarters: ${esc(d.n)}"><span class="ha">${hqTierArt(t)}</span><span class="ht"><b>HEADQUARTERS</b><i><em>TIER ${t}</em> · ${esc(d.n)}</i></span><span class="hg">ENTER ${IC('chevR')}</span>${bd ? `<span class="u-bd">${bd}</span>` : ''}</button>`;
    hqE('hqHomeB').onclick = e => { e.stopPropagation(); K.audio && K.audio(); hqTry(() => hqOpen()); };
  }
  function hqCss() { if (hqE('hqCss')) return; const st = document.createElement('style'); st.id = 'hqCss'; st.textContent = HQ_CSS.replace(/~(.)/g, (q, k) => HQ_CSSK[k] || q); document.head.appendChild(st); }

  /* ---------- the overlay ---------- */
  function hqBuild() {
    if (HQU.el) return; hqCss();
    const el = document.createElement('div'); el.id = 'hqUi'; el.className = 'u-ui'; el.hidden = true;
    el.innerHTML = `<div class="hq-top"><button class="hq-ib" data-a="exit" aria-label="Back to the street">${IC('back')}</button><button class="hq-tier hq-pan" data-a="p:overview" id="hqTierB"></button>
        <div class="hq-pills"><span class="u-cash" id="hqCash">${IC('coin')}<b></b></span><button class="hq-mp" data-a="p:inventory:mats" id="hqMatB" aria-label="Materials"></button></div></div>
      <div class="hq-side" id="hqSide"></div>
      <div class="hq-toasts" id="hqToasts"></div>
      <button class="hq-prompt hq-hide" id="hqPrompt" data-a="prompt"></button>
      <div class="hq-dock" id="hqDock"></div>
      <div class="hq-pop hq-pan hq-hide" id="hqPop"></div>
      <div class="hq-bb hq-hide" id="hqBB"></div>
      <div class="hq-sheet hq-pan hq-hide" id="hqSheet"></div>
      <div class="hq-show hq-hide" id="hqShow"></div>
      <div class="hq-dlg hq-hide" id="hqDlg"></div>`;
    document.body.appendChild(el); HQU.el = el;
    el.addEventListener('click', hqClick);
    // a menu that covered the headquarters (the garage's paint shop) went away: freshen up
    new MutationObserver(() => { document.body.classList.toggle('hq-on', !el.hidden && HQ.on); document.body.classList.toggle('hq-in', !!HQ.on); if (!el.hidden && HQ.on) { hqTop(); if (HQU.panel) hqRender(); hqX('hqRebuild', 'cars'); hqNotePos(); } }).observe(el, { attributes: true, attributeFilter: ['hidden'] });
    addEventListener('resize', () => { if (HQ.on) hqNotePos(); });
    addEventListener('keydown', e => {
      if (!HQ.on || el.hidden || (e.code !== 'Escape' && e.code !== 'KeyB')) return;
      if (typeof metaEl !== 'undefined' && metaEl && !metaEl.hidden) return;
      e.stopPropagation(); hqBack();
    }, true);
  }
  // the hardware back / Escape: close the top-most thing
  function hqBack() {
    if (!hqE('hqDlg').classList.contains('hq-hide')) { hqDlgClose(); return; }
    if (HQU.showing) { hqSkip(); return; }
    if (HQU.pop) { hqPopClose(); return; }
    if (HQBM.on) { if (HQBM.ghost) hqGhostCancel(); else if (HQBM.sel !== null) { HQBM.sel = null; hqBBar(); } else if (HQBM.cat) hqCatClose(); else hqBuildEnd(); return; }
    if (HQU.panel) { hqSheetClose(); return; }
    hqExit();
  }
  function hqEvents() {
    if (HQU.evts || typeof hqOn !== 'function') return; HQU.evts = true;
    const re = () => { if (!HQ.on || !HQU.el) return; hqTop(); hqDock(); if (HQU.panel && !HQU.busy) hqRender(); if (HQBM.on) hqBBar(); };
    for (const n of ['tier', 'buy', 'place', 'move', 'store', 'surf', 'light', 'mats', 'mission', 'rescue', 'assign']) hqOn(n, re);
    hqOn('mats', () => { if (HQ.on) { const b = hqE('hqMatB'); if (b) b.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 300 }); } });
  }
  function hqUiEnter() {
    hqBuild(); hqEvents(); const el = HQU.el;
    HQU.panel = null; HQU.pop = null; HQU.showing = null; HQBM.on = false; HQBM.ghost = null; HQBM.sel = null; HQBM.his.length = HQBM.red.length = 0;
    el.className = 'u-ui'; el.hidden = false; for (const id of ['hqPop', 'hqBB', 'hqSheet', 'hqShow', 'hqDlg']) hqE(id).classList.add('hq-hide');
    hqE('hqToasts').textContent = ''; hqTop(); hqDock(); hqPromptDraw(); document.body.classList.add('hq-on', 'hq-in'); requestAnimationFrame(hqNotePos);
    el.querySelector('.hq-top').animate([{ transform: 'translateY(-30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: hqRed() ? 1 : 380, easing: 'cubic-bezier(.2,.9,.3,1)' });
    hqE('hqDock').animate([{ transform: getComputedStyle(hqE('hqDock')).transform === 'none' ? 'translateY(40px)' : 'translate(-50%,40px)', opacity: 0 }, { opacity: 1 }], { duration: hqRed() ? 1 : 380, easing: 'cubic-bezier(.2,.9,.3,1)' });
  }
  function hqUiExit() {
    if (!HQU.el) return;
    if (HQBM.on) hqBuildEnd(true);
    if (HQU.snd) { HQU.snd.stop(); HQU.snd = null; }
    HQU.panel = null; HQU.pop = null; HQU.showing = null; HQU.prompt = null; HQU.el.hidden = true; document.body.classList.remove('hq-on', 'hq-in'); hqNoteGo();
    typeof menuStats === 'function' && menuStats();
  }
  function hqExit() { if (HQBM.on) hqBuildEnd(true); if (typeof hqClose === 'function') hqTry(() => hqClose()); else hqUiExit(); }

  /* ---------- top bar, floors, dock, prompt ---------- */
  function hqTop() {
    if (!HQU.el) return; const t = hqT(), d = hqTD(t);
    hqE('hqTierB').innerHTML = `<small>TIER ${t} / ${HQ_TIERS.length} · HQ</small><b>${esc(d.n)}</b>`;
    { const nb = hqE('hqTierB').lastChild; for (let fs = parseFloat(getComputedStyle(nb).fontSize) || 17; fs > 11 && nb.scrollWidth > nb.clientWidth + 1; fs--) nb.style.fontSize = (fs - 1) + 'px'; }   // long names shrink to fit (phones) before they are cut
    const cp = hqE('hqCash'); if (cp && S) rollCash(cp);
    hqE('hqMatB').innerHTML = `${IC('box')}${fmt(hqMatTotal())}<i>MATS</i>`;
    hqFloorBtns();
  }
  function hqFloorList() {
    let L = null;
    try { if (typeof hqFloors === 'function') L = hqFloors(); } catch (e) {}
    if (!Array.isArray(L)) try { if (typeof hqLay === 'function') { const lay = hqLay(hqT()); if (lay && lay.floors) L = Array.isArray(lay.floors) ? lay.floors.map((f, i) => typeof f === 'number' ? f : f && f.f !== undefined ? f.f : i) : Object.keys(lay.floors).map(Number); } } catch (e) {}
    return Array.isArray(L) && L.length ? L.slice().sort((a, b) => b - a) : [0];
  }
  function hqFloorBtns() {
    const side = hqE('hqSide'); if (!side) return; const L = hqFloorList(); HQU.floors = L;
    side.innerHTML = L.length < 2 ? '' : L.map(f => `<button class="hq-fb${HQ.floor === f ? ' on' : ''}" data-a="floor:${f}" aria-label="Floor ${f}">${f < 0 ? 'B' + -f : f === 0 ? 'G' : f >= 2 && f === L[0] ? 'ROOF' : f + 'F'}</button>`).join('');
  }
  const HQ_DOCK = [['build', 'hammer', 'BUILD'], ['deco', 'paint', 'DECORATE'], ['garage', 'garage', 'GARAGE'], ['missions', 'target', 'MISSIONS'], ['more', 'dots', 'MORE']];
  function hqDock() {
    if (!HQU.el) return; const mr = hqMisReady(), up = hqUpReady() ? '!' : '';
    const bd = { missions: mr || '', more: up, build: '' }, cur = HQU.pop || ({ build: 'build', upgrades: 'build', inventory: 'build', decorate: 'deco', garage: 'garage', missions: 'missions', overview: 'more', residents: 'more', trophies: 'more' })[HQU.panel] || '';
    hqE('hqDock').innerHTML = HQ_DOCK.map(([k, ic, n]) => `<button class="hq-db hq-pan${cur === k ? ' on' : ''}" data-a="dock:${k}">${IC(ic)}<span>${n}</span>${bd[k] ? `<span class="u-bd">${bd[k]}</span>` : ''}</button>`).join('');
  }
  const HQ_POPS = {
    build: { t: 'BUILD', it: [['p:build', 'couch', 'Furniture', 'Buy and place'], ['edit', 'move', 'Rearrange', 'Move, turn, store'], ['p:upgrades', 'hq', 'Upgrades', 'Next tier'], ['p:inventory', 'box', 'Inventory', 'Stored and materials']] },
    deco: { t: 'DECORATE', it: [['p:decorate:wall', 'wall', 'Walls', 'Each room'], ['p:decorate:floor', 'floor', 'Floors', 'Each room'], ['p:decorate:door', 'door', 'Doors & Windows', 'The whole place'], ['p:decorate:ext', 'house', 'Exterior', 'Outside walls'], ['p:decorate:light', 'lamp', 'Lighting', 'Mode, tint, neon'], ['p:build:outdoor', 'tree', 'Plants & Outdoor', 'Trees, gardens']] },
    more: { t: 'HEADQUARTERS', it: [['p:overview', 'hq', 'Overview', 'Your progress'], ['p:upgrades', 'bolt', 'Upgrades', 'Tier ladder'], ['p:residents', 'people', 'Residents', 'Survivors'], ['p:trophies', 'trophy', 'Trophies', 'Your awards'], ['p:inventory', 'box', 'Inventory', 'Stored and materials'], ['p:missions', 'target', 'Missions', 'Jobs and rewards']] },
  };
  function hqPopOpen(k) {
    if (HQU.pop === k) { hqPopClose(); return; }
    const P = HQ_POPS[k]; if (!P) return; HQU.pop = k; const pop = hqE('hqPop'), up = hqUpReady(), mr = hqMisReady();
    pop.innerHTML = `<h4>${P.t}</h4>` + P.it.map(([a, ic, n, s]) => { const bd = a === 'p:upgrades' && up ? '!' : a === 'p:missions' && mr ? mr : ''; return `<button class="hq-pi" data-a="${a}">${IC(ic)}<span>${n}<small>${s}</small></span>${bd ? `<span class="u-bd">${bd}</span>` : ''}</button>`; }).join('');
    pop.classList.remove('hq-hide'); hqDock();
  }
  function hqPopClose() { if (!HQU.pop) return; HQU.pop = null; hqE('hqPop').classList.add('hq-hide'); hqDock(); }
  // the context button: WORLD and LIFE call this when you walk up to something
  function hqPrompt(o) { HQU.prompt = o && o.label ? o : null; if (HQU.el) hqPromptDraw(); }
  function hqPromptDraw() {
    const b = hqE('hqPrompt'), o = HQU.prompt; if (!b) return;
    if (!o || HQBM.on || HQU.showing) { b.classList.add('hq-hide'); b.dataset.k = ''; return; }
    const k = o.label + '|' + (o.icon || ''); if (b.dataset.k === k && !b.classList.contains('hq-hide')) return; b.dataset.k = k;
    b.innerHTML = `<span class="pi">${IC(o.icon || 'hand') || IC('chevR')}</span><span>${esc(o.label)}</span>`; b.classList.remove('hq-hide');
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  }

  /* ---------- toasts and dialogs ---------- */
  function hqToast(text, icon) {
    if (!HQU.el || HQU.el.hidden) { if (typeof notify === 'function' && K.state !== 'title') hqTry(() => notify({ t: text })); return; }
    hqNotePos(); const box = hqE('hqToasts'), t = document.createElement('div'); t.className = 'hq-toast hq-pan';
    t.innerHTML = `<span class="ti">${IC(icon || 'hq') || IC('star')}</span><span>${esc(text)}</span>`; box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
  }
  // where the toasts go (CSS variables, for HQ toasts and for the game's notify() cards in #wcToasts): under the top bar, in the
  // middle between the tier card and the floor buttons; on a phone with a panel open they move up over the top bar (the panel
  // reaches right up to it); next to a side panel on a wide screen they centre in the space left of it
  function hqNotePos() {
    if (!HQU.el || HQU.el.hidden || !HQ.on) return; const R = document.documentElement.style, W = innerWidth;
    const top = HQU.el.querySelector('.hq-top'), show = HQU.el.classList.contains('show');
    let y = 8, l = W / 2, w = Math.min(340, W - 128);
    if (!show && top) { let b = 0; for (const c of top.querySelectorAll('.hq-tier,.hq-pills>*')) { const r = c.getBoundingClientRect(); if (r.height) b = Math.max(b, r.bottom); } y = b + 8; }
    const sh = hqE('hqSheet'), sr = sh && !sh.classList.contains('hq-hide') ? sh.getBoundingClientRect() : null;
    if (sr && sr.height) {
      if (sr.left > W * .35) { l = sr.left / 2; w = Math.min(360, sr.left - 32); }
      else if (sr.top < y + 56) { y = Math.max(6, (parseFloat(getComputedStyle(HQU.el).getPropertyValue('--hq-pt')) || 8)); w = Math.min(380, W - 20); }
    }
    const wt = document.getElementById('wcToasts'), wh = wt && wt.children.length ? wt.getBoundingClientRect().height + 6 : 0;
    R.setProperty('--hq-nt', y + 'px'); R.setProperty('--hq-tt', (y + wh) + 'px'); R.setProperty('--hq-nl', l + 'px'); R.setProperty('--hq-nw', w + 'px');
    if (!HQU.ro && typeof ResizeObserver === 'function' && wt) { HQU.ro = new ResizeObserver(() => hqNotePos()); HQU.ro.observe(wt); }
  }
  // the game's notifications wait while the construction show (and its result card) is on screen
  function hqNoteHold() { return !!(HQ.on && HQU.el && !HQU.el.hidden && (HQU.showing || HQ.mode === 'show' || (HQU.dlg && hqE('hqDlg').querySelector('.hq-done')))); }
  // cards already up when the show starts go back in the queue (shown again when it ends) so nothing covers SKIP
  function hqNoteStash() { const wt = document.getElementById('wcToasts'); if (!wt || typeof toastQ === 'undefined') return; const back = []; for (const el of [...wt.children]) if (el._o && !el.classList.contains('out')) { back.push(el._o); el._o = null; el.remove(); } toastQ.unshift(...back); }
  function hqNoteGo() { setTimeout(() => { if (typeof pumpToast === 'function') hqTry(() => pumpToast()); }, 350); }
  // a modal card: { title, html, buttons: [{ label, cls, act }] }; returns a function that closes it
  function hqDialog(o) {
    hqBuild(); o = o || {}; const d = hqE('hqDlg'); let bs = o.buttons && o.buttons.length ? o.buttons : [{ label: 'OK', cls: 'pri' }];
    if (bs.every(b => b.act)) { bs = bs.map((b, i) => i ? b : Object.assign({ cls: 'pri' }, b)).concat([{ label: 'CLOSE' }]); }   // always a way out
    HQU.dlg = bs;
    d.innerHTML = `<div class="hq-dc hq-pan${o.cls ? ' ' + o.cls : ''}" role="dialog" aria-modal="true">${o.burst ? '<i class="hq-burst"></i>' : ''}<div class="hq-dt">${esc(o.title || '')}</div><div class="hq-dh">${o.html || ''}</div><div class="hq-bs">${bs.map((b, i) => `<button class="hq-b ${b.cls || (i === bs.length - 1 ? 'pri' : '')}" data-a="dlg:${i}">${b.icon ? IC(b.icon) : ''}${esc(b.label)}</button>`).join('')}</div></div>`;
    d.classList.remove('hq-hide'); hqpPaint(d);
    return hqDlgClose;
  }
  function hqDlgClose() { const d = hqE('hqDlg'), done = d && d.querySelector('.hq-done'); if (d) { d.classList.add('hq-hide'); d.innerHTML = ''; } HQU.dlg = null; if (done) hqNoteGo(); }

  /* ---------- panels ---------- */
  const HQ_PANELS = {
    overview: { t: 'OVERVIEW', ic: 'hq', f: () => hqVOverview() }, build: { t: 'FURNITURE', ic: 'couch', f: () => hqVCatalog() },
    decorate: { t: 'DECORATE', ic: 'paint', f: () => hqVDeco() }, garage: { t: 'GARAGE', ic: 'garage', f: () => hqVGarage() },
    inventory: { t: 'INVENTORY', ic: 'box', f: () => hqVInv() }, upgrades: { t: 'UPGRADES', ic: 'hq', f: () => hqVUpgrades() },
    residents: { t: 'RESIDENTS', ic: 'people', f: () => hqVRes() }, trophies: { t: 'TROPHIES', ic: 'trophy', f: () => hqVTro() },
    missions: { t: 'MISSIONS', ic: 'target', f: () => hqVMis() },
  };
  function hqPanel(name, arg) {
    hqBuild();
    hqPopClose();
    if (name === 'inspect') { hqInspect(arg); return; }
    if (name === 'activity') { if (typeof hqActivity === 'function') hqTry(() => hqActivity(arg && arg.kind || arg, arg && arg.spot)); else hqToast('Nothing to do here yet', 'game'); return; }
    if (name === 'build') { hqBuildStart(true, arg); return; }
    if (!HQ_PANELS[name]) return;
    if (HQBM.on && name !== 'build') hqBuildEnd(true);
    HQU.panel = name; HQU.arg = arg; HQU.msg = '';
    if (name === 'decorate' && arg) { HQU.deco.kind = arg; HQU.deco.pick = null; }
    if (name === 'inventory' && arg) HQU.tab.inventory = arg;
    if (name === 'garage' && arg) HQU.garSel = arg;
    const sh = hqE('hqSheet'); sh.classList.remove('hq-hide', 'half'); HQU.el.classList.add('sheet');
    hqRender(true); hqDock(); hqPromptDraw(); hqNotePos();
  }
  function hqSheetClose() {
    if (HQU.panel === 'decorate') hqDecoPreview(null);
    HQU.panel = null; HQU.el.classList.remove('sheet'); hqE('hqSheet').classList.add('hq-hide'); hqE('hqSheet').innerHTML = ''; hqDock(); hqPromptDraw(); hqNotePos();
  }
  function hqRender(top) {
    const sh = hqE('hqSheet'), P = HQ_PANELS[HQU.panel]; if (!P) return;
    const keep = sh.querySelector('.hq-body'), st = keep && !top ? keep.scrollTop : 0, v = P.f(), hot = HQU.msg && performance.now() - HQU.msgT < 3000;
    sh.innerHTML = `<div class="hq-sh-h"><span class="hq-sh-i">${IC(P.ic)}</span><span class="hq-sh-t">${v.t || P.t}${v.sub ? `<small>${v.sub}</small>` : ''}</span><button class="hq-ib" data-a="close" aria-label="Close">${IC('close')}</button></div>${v.tabs || ''}${hot ? `<div class="hq-msg ${HQU.msgK || 'hot'}">${esc(HQU.msg)}</div>` : ''}<div class="hq-body">${v.body}</div>`;
    sh.querySelector('.hq-body').scrollTop = st;
    for (const t of sh.querySelectorAll('.u-tab.on,.hq-chip.on')) { const r = t.parentElement; if (r && r.scrollWidth > r.clientWidth) r.scrollLeft = Math.max(0, t.offsetLeft - r.offsetLeft - (r.clientWidth - t.offsetWidth) / 2); }
    hqpPaint(sh); hqCanvases(sh);
    if (HQU.panel === 'decorate') hqDecoCanvas();
  }
  function hqSay(s, k) { HQU.msg = s; HQU.msgK = k || 'hot'; HQU.msgT = performance.now(); }
  const hqTabs = (key, L, cur) => `<div class="u-tabs" role="tablist">${L.map(([id, n, ic, bd]) => `<button class="u-tab${cur === id ? ' on' : ''}" role="tab" data-a="tab:${key}:${id}">${ic ? IC(ic) : ''}<span>${n}</span>${bd ? `<span class="u-bd">${bd}</span>` : ''}</button>`).join('')}</div>`;
  const hqMatChip = (id, n, have) => { const m = HQ_MBY[id] || { n: id }; return `<span class="hq-m${have !== undefined && have < n ? ' no' : ''}" title="${esc(m.n)}">${IC(HQ_MAT_IC[id] || m.ic)}${have !== undefined ? fmt(have) + '/' : ''}${fmt(n)}</span>`; };
  function hqCostH(c, noHave) {
    if (!c) return ''; const h = [];
    if (c.cash) h.push(`<span class="hq-m cash${!noHave && S.cash < c.cash ? ' no' : ''}">${IC('coin')}${money(c.cash)}</span>`);
    for (const k in (c.mats || {})) if (c.mats[k]) h.push(hqMatChip(k, c.mats[k], noHave ? undefined : hqMatHave(k)));
    if (c.lvl && c.lvl > 1) h.push(`<span class="hq-m${!noHave && S.lvl < c.lvl ? ' no' : ' xp'}">LV ${c.lvl}</span>`);
    return h.length ? `<span class="hq-ms">${h.join('')}</span>` : `<span class="hq-m ok">FREE</span>`;
  }
  function hqWhy(why, c) {
    if (why === 'cash') return 'Not enough cash: ' + money(Math.max(0, (c && c.cash || 0) - S.cash)) + ' more';
    if (why === 'mats') { const miss = []; for (const k in (c && c.mats || {})) { const n = c.mats[k] - hqMatHave(k); if (n > 0) miss.push(n + ' ' + (HQ_MBY[k] || { n: k }).n); } return 'Missing ' + (miss.join(', ') || 'materials') + ': scavenge the city'; }
    if (why === 'lvl') return 'Reach level ' + (c && c.lvl || '?') + ' first';
    if (why === 'max') return 'Already at the top';
    if (why === 'locked') return 'Not unlocked yet';
    return why ? hqCap(why) : 'Not possible right now';
  }
  // how a not-for-sale item is earned
  function hqHowTxt(how) {
    if (!how) return ''; const [k, v] = how.split(':');
    if (k === 'start') return 'Starter item';
    if (k === 'mis') { const m = (typeof hqMissions === 'function' ? hqTry(() => hqMissions(true), []) || [] : []).find(q => q.id === v); return 'Mission: ' + (m ? m.n : hqCap(v.replace(/_/g, ' '))); }
    if (k === 'ach') return 'Achievement: ' + (typeof ACBY !== 'undefined' && ACBY[v] ? ACBY[v].name : v);
    if (k === 'find') return 'Hidden somewhere in the city';
    if (k === 'sea') return 'Seasonal: ' + hqCap(v);
    if (k === 'surv') return 'A gift from a survivor';
    if (k === 'tier') return 'Reach tier ' + v;
    return 'Special';
  }
  function hqCanvases(root) {
    for (const c of root.querySelectorAll('canvas[data-car]')) { const g = c.getContext('2d'), s = c.width / 200, id = c.dataset.car, d = CARS[id]; if (!d || typeof carIcon !== 'function') continue; g.scale(s, s); g.translate(100, 56); g.rotate(-.12); carIcon(g, id, 0, 0, Math.min(2.2, 150 / (d.len || 60)), c.dataset.paint || undefined); }
  }

  /* ---------- overview ---------- */
  function hqVOverview() {
    const s = hqSave_() || {}, t = hqT(), d = hqTD(t), nx = t < HQ_TIERS.length ? hqTD(t + 1) : null, c = hqNextCost(), can = hqCanC(c);
    const rooms = hqOpenRooms(), sv = typeof hqSurvivors === 'function' ? hqTry(hqSurvivors, []) || [] : [], resc = sv.filter(q => q.rescued).length;
    const decos = HQ_FURN.filter(f => hqOwnN(f.id) > 0).length, cap = d.cars || 1, shown = Math.min(cap, (s.cars || []).length || S.cars.length);
    let h = `<div class="hq-hero"><span class="art">${hqTierArt(t)}</span><div class="hq-f"><div class="hq-tn"><em>TIER ${t} OF ${HQ_TIERS.length}</em></div><div class="hq-n" style="font-size:21px">${esc(d.n)}</div><div class="hq-t">${esc(d.txt || '')}</div></div></div>`;
    if (nx) h += `<div class="hq-c${can.ok ? ' gold' : ''}"><div class="hq-row"><span class="hq-ic">${IC('bolt')}</span><div class="hq-f"><div class="hq-n">Next: ${esc(nx.n)}</div><div class="hq-t">${hqAddsTxt(t + 1)}</div></div></div>${hqCostH(c)}<div class="hq-bs"><button class="hq-b ${can.ok ? 'pri claim' : ''}" data-a="p:upgrades">${IC('hq')} ${can.ok ? 'UPGRADE NOW' : 'SEE UPGRADES'}</button></div>${can.ok ? '' : `<div class="hq-t">${esc(hqWhy(can.why, c))}</div>`}</div>`;
    else h += `<div class="hq-c gold"><div class="hq-n">Fully upgraded</div><div class="hq-t">Apocalypse City is yours. You made it.</div></div>`;
    h += `<div class="hq-h">Your headquarters</div><div class="hq-st">
      <div data-a="p:garage" style="cursor:pointer"><b>${IC('car')}${S.cars.length}</b>Vehicles owned · ${shown}/${cap} on display</div>
      <div data-a="p:build" style="cursor:pointer"><b>${IC('couch')}${decos}/${HQ_FURN.length}</b>Decorations collected</div>
      <div><b>${IC('hq')}${rooms.length}</b>Rooms unlocked</div>
      <div data-a="p:residents" style="cursor:pointer"><b>${IC('people')}${resc}/${sv.length || '?'}</b>Survivors rescued</div>
      <div data-a="p:trophies" style="cursor:pointer"><b>${IC('trophy')}${typeof hqTrophies === 'function' ? (hqTry(hqTrophies, []) || []).length : 0}</b>Trophies</div>
      <div data-a="p:missions" style="cursor:pointer"><b>${IC('target')}${hqMisList().filter(m => m.got).length}/${hqMisList().length}</b>Missions done</div></div>`;
    h += `<div class="hq-h">Rooms <small>${rooms.length} unlocked</small></div><div class="hq-ms">${rooms.map(r => `<span class="hq-m">${IC((HQ_RBY[r] || {}).ic || 'hq')}${esc(hqRoomName(r))}</span>`).join('')}</div>`;
    h += `<div class="hq-h">Materials <small>found in the city</small></div>${hqMatsGrid()}`;
    return { body: h, sub: 'Tier ' + t + ' · ' + d.n };
  }
  const hqAddsTxt = t => { const d = hqTD(t); if (!d) return ''; const pr = hqTD(t - 1) || { cars: 0 }; const r = (d.rooms || []).map(hqRoomName); return [r.length ? 'Adds ' + r.join(', ') : '', d.cars > pr.cars ? (d.cars - pr.cars) + ' more car slot' + (d.cars - pr.cars === 1 ? '' : 's') + ' (' + d.cars + ')' : ''].filter(Boolean).join(' · ') || esc(d.txt || ''); };
  const hqMatsGrid = () => `<div class="hq-st">${HQ_MATS.map(m => `<div><b style="color:${m.c}">${IC(HQ_MAT_IC[m.id] || m.ic)}${fmt(hqMatHave(m.id))}</b>${esc(m.n)}</div>`).join('')}</div>`;

  /* ---------- upgrades: the tier ladder ---------- */
  function hqVUpgrades() {
    const t = hqT(); let h = '';
    for (const d of HQ_TIERS) {
      const past = d.t < t, cur = d.t === t, nx = d.t === t + 1, c = nx ? hqNextCost() : { cash: d.cash, mats: d.mats, lvl: d.lvl }, can = nx ? hqCanC(c) : null;
      const rooms = (d.rooms || []).map(r => `<span class="hq-m">${IC((HQ_RBY[r] || {}).ic || 'hq')}${esc(hqRoomName(r))}</span>`).join('');
      h += `<div class="hq-c hq-tc ${past ? 'past done' : cur ? 'cur' : nx ? 'nx' : 'fut'}" id="hqTier${d.t}"><span class="art">${hqTierArt(d.t)}</span><div class="hq-f" style="display:flex;flex-direction:column;gap:5px">
        <div class="hq-tn"><em>TIER ${d.t}</em>${past ? `<span class="hq-m ok">${IC('tick')}BUILT</span>` : cur ? '<span class="hq-m cash">YOU ARE HERE</span>' : ''}</div><div class="hq-n">${esc(d.n)}</div><div class="hq-t">${esc(d.txt || '')}</div>
        ${rooms || d.cars ? `<div class="hq-ms">${rooms}<span class="hq-m">${IC('car')}${d.cars} car${d.cars === 1 ? '' : 's'}</span></div>` : ''}
        ${!past && !cur && d.t > 1 ? `<div class="hq-t" style="margin-top:2px">Cost</div>${hqCostH(c, !nx)}` : ''}
        ${nx ? `<div class="hq-bs"><button class="hq-b ${can.ok ? 'pri claim' : 'off'}" data-a="upgrade" ${HQU.busy ? 'disabled' : ''}>${IC('hammer')} UPGRADE TO TIER ${d.t}</button></div>${can.ok ? '' : `<div class="hq-t" style="color:#ff9a8a">${esc(hqWhy(can.why, c))}</div>`}` : ''}</div></div>`;
    }
    setTimeout(() => { const n = hqE('hqTier' + Math.min(HQ_TIERS.length, t + 1)), b = hqE('hqSheet').querySelector('.hq-body'); if (n && b && !b.dataset.sc) { b.dataset.sc = 1; b.scrollTop = Math.max(0, n.offsetTop - 80); } }, 0);
    return { body: `<div class="hq-tl">${h}</div>`, sub: 'Upgrades keep everything you placed' };
  }

  /* ---------- missions ---------- */
  function hqVMis() {
    const L = hqMisList(); if (!L.length) return { body: `<div class="hq-c hq-empty"><span class="ic">${IC('target')}</span><div class="hq-n">No jobs yet</div><div class="hq-t">Come back after your next run.</div></div>` };
    const ready = L.filter(m => m.done && !m.got), open = L.filter(m => !m.done), got = L.filter(m => m.got);
    const card = m => { const k = m.need ? Math.min(1, (m.prog || 0) / m.need) : m.done ? 1 : 0, r = m.rew || {}, it = r.item && HQ_FBY[r.item];
      return `<div class="hq-c${m.got ? ' done dim' : m.done ? ' gold' : ''}" data-mis="${esc(m.id)}"><div class="hq-row"><span class="hq-ic">${IC(m.got ? 'tick' : m.done ? 'gift' : 'target')}</span><div class="hq-f"><div class="hq-n">${esc(m.n)}</div><div class="hq-t">${esc(m.t || '')}</div></div></div>
        ${m.got ? '' : `<div class="hq-row"><div class="hq-p"><u style="width:${(k * 100).toFixed(1)}%"></u></div><span class="hq-t" style="flex:none"><b>${fmt(Math.min(m.prog || 0, m.need || 0))}</b> / ${fmt(m.need || 0)}</span></div>`}
        <div class="hq-row" style="flex-wrap:wrap"><div class="hq-ms hq-f">${r.cash ? `<span class="hq-m cash">${IC('coin')}+${money(r.cash)}</span>` : ''}${r.xp ? `<span class="hq-m xp">+${fmt(r.xp)} XP</span>` : ''}${Object.keys(r.mats || {}).map(k2 => hqMatChip(k2, r.mats[k2])).join('')}${it ? `<span class="hq-m" style="color:${HQ_RAR[it.r].c}">${IC('gift')}${esc(it.n)}</span>` : ''}</div>
        ${m.got ? `<button class="hq-b done">${IC('tick')} CLAIMED</button>` : m.done ? `<button class="hq-b pri claim" data-a="claim:${esc(m.id)}">CLAIM</button>` : ''}</div></div>`; };
    let h = '';
    if (ready.length) h += `<div class="hq-h">Ready to claim <small>${ready.length}</small></div><div class="hq-list">${ready.map(card).join('')}</div>`;
    if (open.length) h += `<div class="hq-h">In progress</div><div class="hq-list">${open.map(card).join('')}</div>`;
    if (got.length) h += `<div class="hq-h">Done <small>${got.length}</small></div><div class="hq-list">${got.map(card).join('')}</div>`;
    return { body: h, sub: ready.length ? ready.length + ' reward' + (ready.length === 1 ? '' : 's') + ' waiting' : 'Jobs for the headquarters' };
  }

  /* ---------- inventory ---------- */
  function hqVInv() {
    const tab = HQU.tab.inventory === 'mats' ? 'mats' : 'furn', st = HQ_FURN.filter(f => hqStoredN(f.id) > 0);
    const tabs = hqTabs('inventory', [['furn', 'Stored', 'box', st.length || ''], ['mats', 'Materials', 'brick', '']], tab);
    if (tab === 'mats') return { tabs, body: `<div class="hq-list">${HQ_MATS.map(m => `<div class="hq-c"><div class="hq-row"><span class="hq-ic" style="color:${m.c}">${IC(HQ_MAT_IC[m.id] || m.ic)}</span><div class="hq-f"><div class="hq-n">${esc(m.n)} <span style="color:${m.c}">×${fmt(hqMatHave(m.id))}</span></div><div class="hq-t">${esc(HQ_MAT_WHERE[m.id] || 'Found in the city')}</div></div></div></div>`).join('')}</div>`, sub: 'Crafting and upgrades use these' };
    if (!st.length) return { tabs, body: `<div class="hq-c hq-empty"><span class="ic">${IC('box')}</span><div class="hq-n">Nothing in storage</div><div class="hq-t">Furniture you buy or store waits here until you place it.</div><div class="hq-bs" style="justify-content:center"><button class="hq-b pri" data-a="p:build">${IC('plus')} GET FURNITURE</button></div></div>`, sub: 'Stored furniture' };
    return { tabs, sub: st.length + ' kind' + (st.length === 1 ? '' : 's') + ' stored', body: `<div class="hq-grid">${st.map(f => `<button class="hq-it" style="--r:${HQ_RAR[f.r].c}" data-a="pick:${f.id}"><span class="rr">${HQ_RAR[f.r].n.toUpperCase()}</span><span class="cn">×${hqStoredN(f.id)}</span><span class="hq-th" data-th="${f.id}">${IC(HQ_CAT_IC[f.c] || 'box')}</span><span class="nm">${esc(f.n)}</span><span class="pr ok">${IC('plus')} PLACE</span></button>`).join('')}</div>` };
  }

  /* ---------- residents ---------- */
  function hqVRes() {
    const L = typeof hqSurvivors === 'function' ? hqTry(hqSurvivors, []) || [] : [], rooms = hqOpenRooms().filter(r => !(HQ_RBY[r] || {}).out), sel = HQU.arg && typeof HQU.arg === 'string' ? HQU.arg : null;
    if (!L.length) return { body: `<div class="hq-c hq-empty"><span class="ic">${IC('people')}</span><div class="hq-n">No survivors yet</div><div class="hq-t">Survivors you rescue in the city come to live here.</div></div>` };
    const res = L.filter(s => s.rescued), lost = L.filter(s => !s.rescued);
    let h = `<div class="hq-h">Living here <small>${res.length} / ${L.length}</small></div><div class="hq-list">`;
    for (const s of res) {
      h += `<div class="hq-c${sel === s.id ? ' gold' : ''}"><div class="hq-row"><span class="hq-face">${hqFace(s)}</span><div class="hq-f"><div class="hq-n">${esc(s.n)}</div><div class="hq-t"><b>${esc(hqCap(s.role || 'Survivor'))}</b>${s.bonus ? ' · ' + esc(typeof s.bonus === 'string' ? s.bonus : s.bonus.t || s.bonus.n || '') : ''}</div><div class="hq-t">${s.room ? 'Works in the ' + esc(hqRoomName(s.room)) : 'No room yet'}</div></div></div>
        <div class="hq-chips" style="padding-bottom:2px">${rooms.map(r => `<button class="hq-chip${s.room === r ? ' on' : ''}" data-a="assign:${s.id}:${r}">${IC((HQ_RBY[r] || {}).ic || 'hq')}${esc(hqRoomName(r))}</button>`).join('')}${s.room ? `<button class="hq-chip" data-a="assign:${s.id}:">${IC('close')}Free</button>` : ''}</div>
        <div class="hq-bs">${typeof hqTalk === 'function' ? `<button class="hq-b" data-a="talk:${s.id}">${IC('talk')} TALK</button>` : ''}${typeof hqFocus === 'function' ? `<button class="hq-b" data-a="sfind:${s.id}">${IC('eye')} FIND</button>` : ''}</div></div>`;
    }
    h += '</div>';
    if (lost.length) h += `<div class="hq-h">Still out there <small>${lost.length}</small></div><div class="hq-list">${lost.map(s => `<div class="hq-c dim"><div class="hq-row"><span class="hq-face">${hqFace(s)}</span><div class="hq-f"><div class="hq-n">${esc(s.n || '???')}</div><div class="hq-t"><b>${esc(hqCap(s.role || 'Survivor'))}</b></div><div class="hq-t">${IC('pin')} ${esc(s.find || s.hint || 'Somewhere in the city: keep exploring')}</div></div></div></div>`).join('')}</div>`;
    return { body: h, sub: res.length + ' rescued · give each a room' };
  }

  /* ---------- trophies ---------- */
  function hqVTro() {
    const L = typeof hqTrophies === 'function' ? hqTry(hqTrophies, []) || [] : [], s = hqSave_() || {}, hid = s.troph || {}, show = HQU.troHid ? L : L.filter(q => !hid[q.ach || q.id]);
    const nH = L.length - L.filter(q => !hid[q.ach || q.id]).length;
    let h = `<div class="hq-row" style="margin-bottom:8px"><div class="hq-f hq-t">${L.length} earned${nH ? ' · ' + nH + ' hidden' : ''}. Tap one to see it on its shelf.</div>${nH ? `<span class="hq-t">Show hidden</span><button class="hq-tg${HQU.troHid ? ' on' : ''}" data-a="trohid" aria-label="Show hidden trophies"></button>` : ''}</div>`;
    if (!L.length) h += `<div class="hq-c hq-empty"><span class="ic">${IC('trophy')}</span><div class="hq-n">No trophies yet</div><div class="hq-t">Every achievement you earn becomes a real trophy here.</div></div>`;
    else h += `<div class="hq-tro">${show.map(q => `<button class="hq-tb${hid[q.ach || q.id] ? ' hid' : ''}" data-a="tro:${esc(q.id)}">${hqTroSvg(q)}<span class="nm">${esc(q.name)}</span><span class="dt">${q.date ? new Date(q.date).toLocaleDateString() : ''}</span></button>`).join('')}</div>`;
    return { body: h, sub: 'Your achievements, on display' };
  }
  function hqTroOpen(id) {
    const q = (typeof hqTrophies === 'function' ? hqTry(hqTrophies, []) || [] : []).find(t => t.id === id); if (!q) return;
    hqX('hqFocus', { trophy: id }, 900);
    const s = hqSave_() || {}, hid = !!(s.troph || {})[q.ach || q.id], canHide = typeof hqTrophyHide === 'function';
    hqDialog({ title: q.name, html: `<div style="text-align:center">${hqTroSvg(q).replace('class="tr"', 'class="tr" style="width:110px;height:110px"')}</div><p style="margin:4px 0;text-align:center">${esc(q.text || '')}</p><p class="hq-t" style="text-align:center;margin:0">${['Bronze', 'Silver', 'Gold', 'Platinum'][cl(q.tier | 0, 0, 3)]} trophy${q.date ? ' · earned ' + new Date(q.date).toLocaleDateString() : ''}</p>`,
      buttons: (canHide ? [{ label: hid ? 'SHOW ON SHELF' : 'HIDE', icon: 'eye', cls: '', act: () => { hqTry(() => hqTrophyHide(q.ach || q.id, !hid)); hqRender(); } }] : []).concat([{ label: 'NICE', cls: 'pri' }]) });
  }

  /* ---------- garage ---------- */
  function hqVGarage() {
    const s = hqSave_() || {}, cap = hqTD(hqT()).cars || 1, own = S.cars.slice(), disp = (s.cars && s.cars.length ? s.cars : own).filter(id => own.includes(id)).slice(0, cap);
    if (!HQU.garSel || !own.includes(HQU.garSel)) HQU.garSel = (s.gar && s.gar.sel && own.includes(s.gar.sel) ? s.gar.sel : null) || S.ride || own[0] || null;
    const id = HQU.garSel, canSet = typeof hqCarOrder === 'function';
    let h = `<div class="hq-row" style="margin-bottom:8px"><div class="hq-f"><div class="hq-t">On display</div><div class="hq-p" style="margin-top:4px;--c:var(--u-gold)"><u style="width:${Math.min(100, disp.length / cap * 100).toFixed(1)}%"></u></div></div><div class="hq-n" style="flex:none">${disp.length} / ${cap}</div></div>`;
    if (id && CARS[id]) {
      const d = CARS[id], paint = S.veh && S.veh.paint[id] || d.cols[0], mods = S.veh && S.veh.mods[id] || [], on = disp.includes(id);
      h += `<div class="hq-c gold hq-car"><div class="hq-row"><canvas data-car="${id}" data-paint="${paint}" width="256" height="144"></canvas><div class="hq-f"><div class="hq-n" style="font-size:19px">${esc(d.name)}</div><div class="hq-t">${S.ride === id ? '<b>Your ride</b> · ' : ''}${mods.length} mod${mods.length === 1 ? '' : 's'}${on ? ' · on display' : ' · in storage'}</div>${typeof sbar === 'function' ? sbar('SPEED', d.maxV / 650) + sbar('ARMOR', d.hp / 760) : ''}</div></div>
        <div class="hq-bs"><button class="hq-b" data-a="ginsp">${IC('eye')} INSPECT</button><button class="hq-b" data-a="gcust">${IC('paint')} CUSTOMISE</button><button class="hq-b pri" data-a="gdrive" ${typeof hqDriveOut === 'function' ? '' : 'disabled'}>${IC('car')} DRIVE OUT</button></div></div>`;
    }
    h += `<div class="hq-h">Your cars <small>${own.length} owned${own.length > cap ? ' · ' + cap + ' fit the garage: ' + (canSet ? 'pick which are on display' : 'the first ' + cap + ' are shown') : ''}</small></div><div class="hq-cars">`;
    for (const c of own) { const on = disp.includes(c), pos = disp.indexOf(c);
      h += `<div class="hq-cc${c === id ? ' on' : ''}" style="--r:${typeof RAR !== 'undefined' && typeof VBY !== 'undefined' ? RAR[vehRar(VBY[c] || { price: 0 })].c : '#b8c0cc'}"><span class="tag${on ? '' : ' off'}">${on ? 'SLOT ' + (pos + 1) : 'STORED'}</span><button class="hq-b" style="all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;min-height:44px" data-a="gsel:${c}"><canvas data-car="${c}" data-paint="${S.veh && S.veh.paint[c] || CARS[c].cols[0]}" width="200" height="104"></canvas><span class="nm">${esc(CARS[c].name)}</span></button>
        ${own.length > cap && canSet ? `<button class="hq-b ${on ? '' : 'pri'}" style="min-height:40px;padding:4px 10px;font-size:13px" data-a="gshow:${c}">${on ? 'TAKE OFF' : 'PUT ON DISPLAY'}</button>` : ''}${on && pos > 0 && canSet ? `<button class="hq-b" style="min-height:40px;padding:4px 10px;font-size:13px" data-a="gup:${c}">${IC('chevR')} MOVE UP</button>` : ''}</div>`; }
    if (!own.length) h += `<div class="hq-c gold hq-empty" style="grid-column:1/-1">${IC('car')}<div class="hq-n">Your first ride goes here</div><div class="hq-t">The bay is swept and waiting. Pick a car at the dealer and it parks right here, ready to drive out.</div><button class="hq-b pri" data-a="gdeal">${IC('coin')} VISIT THE DEALER</button></div>`;
    h += '</div>';
    if (own.length) h += `<div class="hq-bs" style="margin-top:10px"><button class="hq-b" data-a="gdeal">${IC('coin')} CAR DEALER</button></div>`;
    return { body: h, sub: 'Capacity ' + cap + ' at tier ' + hqT() };
  }
  // put a car on display or take it off, or move it up the order (needs CORE's hqCarOrder(list))
  function hqGarSet(kind, id) {
    if (typeof hqCarOrder !== 'function') return; const s = hqSave_() || {}, cap = hqTD(hqT()).cars || 1;
    let L = (s.cars && s.cars.length ? s.cars : S.cars).filter(c => S.cars.includes(c)).slice(0, cap);
    if (kind === 'show') { if (L.includes(id)) L = L.filter(c => c !== id); else { if (L.length >= cap) L.pop(); L.push(id); } }
    else { const i = L.indexOf(id); if (i > 0) { L.splice(i, 1); L.splice(i - 1, 0, id); } }
    hqTry(() => hqCarOrder(L)); hqX('hqRebuild', 'cars');
  }

  /* ---------- decorate: walls, floors, doors, windows, the outside and the lights ---------- */
  const HQ_DK = { wall: ['Walls', 'wall', HQ_WALLS], floor: ['Floors', 'floor', HQ_FLOORS], door: ['Doors', 'door', HQ_DOORS], win: ['Windows', 'window', HQ_WINDOWS], ext: ['Exterior', 'house', HQ_EXT], light: ['Lighting', 'lamp', null] };
  const hqDecoRoom = () => { const rs = hqOpenRooms().filter(r => !(HQ_RBY[r] || {}).out); let r = HQU.deco.room; if (!rs.includes(r)) r = rs.includes(HQ.room) ? HQ.room : rs[0] || null; HQU.deco.room = r; return r; };
  // what a surface is now (per room for walls and floors, else for the whole property)
  function hqSurfCur(kind, room) {
    const s = hqSave_() || {};
    if (kind === 'wall' || kind === 'floor') return (s.surf && s.surf[room] && s.surf[room][kind]) || (kind === 'wall' ? HQ_WALLS[0].id : HQ_FLOORS[0].id);
    return s[kind] || HQ_DK[kind][2][0].id;
  }
  function hqVDeco() {
    const kind = HQ_DK[HQU.deco.kind] ? HQU.deco.kind : 'wall'; HQU.deco.kind = kind;
    const tabs = hqTabs('deco', Object.keys(HQ_DK).map(k => [k, HQ_DK[k][0], HQ_DK[k][1]]), kind);
    if (kind === 'light') {
      const L = (hqSave_() || {}).light || { mode: 'cycle', tint: 'warm', neon: true };
      return { tabs, sub: 'Free: changes right away', body: `<div class="hq-h">When the lights come on</div><div class="hq-seg">${HQ_LIGHTS.modes.map(m => `<button class="${L.mode === m.id ? 'on' : ''}" data-a="lmode:${m.id}">${esc(m.n)}</button>`).join('')}</div>
        <div class="hq-h">Light colour</div><div class="hq-sw">${HQ_LIGHTS.tints.map(t => `<button class="hq-swb${L.tint === t.id ? ' on cur' : ''}" data-a="ltint:${t.id}"><i style="background:radial-gradient(circle at 50% 40%,#fff,${t.c} 45%,#1a1c22 100%)"></i>${esc(t.n)}</button>`).join('')}</div>
        <div class="hq-h">Neon signs</div><div class="hq-c"><div class="hq-row"><span class="hq-ic">${IC('neon')}</span><div class="hq-f"><div class="hq-n">Neon ${L.neon ? 'on' : 'off'}</div><div class="hq-t">Every neon sign you have placed</div></div><button class="hq-tg${L.neon ? ' on' : ''}" data-a="lneon" aria-label="Neon on or off"></button></div></div>` };
    }
    const per = kind === 'wall' || kind === 'floor', room = per ? hqDecoRoom() : null, list = HQ_DK[kind][2], cur = hqSurfCur(kind, room), pick = HQU.deco.pick && list.some(q => q.id === HQU.deco.pick) ? HQU.deco.pick : cur, it = list.find(q => q.id === pick) || list[0];
    const t = hqT(), lockT = q => q.tier && q.tier > t;
    let h = '';
    if (per) h += `<div class="hq-chips">${hqOpenRooms().filter(r => !(HQ_RBY[r] || {}).out).map(r => `<button class="hq-chip${r === room ? ' on' : ''}" data-a="droom:${r}">${IC((HQ_RBY[r] || {}).ic || 'hq')}${esc(hqRoomName(r))}</button>`).join('')}</div>`;
    const c = typeof hqCost === 'function' ? hqTry(() => hqCost('surf', it.id), null) : { cash: it.p }, can = hqCanC(c), same = pick === cur, lk = lockT(it);
    h += `<div class="hq-pv"><canvas id="hqDecoCv" width="300" height="232"></canvas><div class="hq-f" style="display:flex;flex-direction:column;gap:6px"><div class="hq-n">${esc(it.n)}</div><div class="hq-t">${per ? esc(hqRoomName(room)) : kind === 'ext' ? 'The outside walls' : 'Every ' + (kind === 'door' ? 'door' : 'window')}${same ? ' · <b>in use</b>' : ' · preview'}</div>
      ${same ? `<button class="hq-b done">${IC('tick')} IN USE</button>` : lk ? `<button class="hq-b off">${IC('lock')} TIER ${it.tier}</button>` : `${c && (c.cash || Object.keys(c.mats || {}).length) ? hqCostH(c) : ''}<button class="hq-b ${can.ok ? 'pri' : 'off'}" data-a="dapply" ${HQU.busy ? 'disabled' : ''}>${c && c.cash ? IC('coin') + ' BUY & APPLY' : IC('tick') + ' APPLY'}</button>${can.ok ? '' : `<span class="hq-t" style="color:#ff9a8a">${esc(hqWhy(can.why, c))}</span>`}`}</div></div>`;
    h += `<div class="hq-sw">${list.map(q => { const L2 = lockT(q), cc = q.id === cur; return `<button class="hq-swb${q.id === pick ? ' on' : ''}${cc ? ' cur' : ''}${L2 ? ' lk' : ''}" data-a="dpick:${q.id}"><i style="background:${q.c}"></i>${esc(q.n)}<small class="${cc ? 'own' : L2 ? '' : 'ok'}">${cc ? 'IN USE' : L2 ? 'TIER ' + q.tier : q.p ? money(q.p) : 'FREE'}</small></button>`; }).join('')}</div>`;
    if (kind === 'door') h += `<div class="hq-h">Windows</div><div class="hq-bs"><button class="hq-b" data-a="tab:deco:win">${IC('window')} WINDOW STYLES</button></div>`;
    return { tabs, body: h, sub: per ? 'Tap a colour to preview it' : 'Tap a style to preview it' };
  }
  function hqDecoCanvas() {
    const cv = hqE('hqDecoCv'); if (!cv) return; const k = HQU.deco.kind, room = HQU.deco.room, pick = HQU.deco.pick, s = hqSave_() || {};
    const o = { wall: hqSurfCur('wall', room), floor: hqSurfCur('floor', room), door: s.door, win: s.win, ext: false };
    if (k === 'ext') { o.ext = true; o.wall = pick || s.ext; } else if (pick) o[k] = pick;
    hqRoomDraw(cv, o);
  }
  // the live preview in the 3D world, when WORLD offers one (hqPreviewSurf(kind, room, id | null))
  function hqDecoPreview(id) { if (typeof hqPreviewSurf === 'function') hqTry(() => hqPreviewSurf(HQU.deco.kind, HQU.deco.room, id)); }
  function hqDecoApply() {
    const k = HQU.deco.kind, id = HQU.deco.pick, per = k === 'wall' || k === 'floor'; if (!id || HQU.busy || typeof hqSetSurf !== 'function') return;
    const c = typeof hqCost === 'function' ? hqTry(() => hqCost('surf', id), null) : null, can = hqCanC(c);
    if (!can.ok) { hqSay(hqWhy(can.why, c), 'bad'); hqSnd('err'); hqRender(); return; }
    hqLock(() => { const ok = hqTry(() => hqSetSurf(k, per ? HQU.deco.room : null, id), false);
      if (ok) { hqDecoPreview(null); const it = HQ_DK[k][2].find(q => q.id === id); hqToast((it ? it.n : 'New look') + ' applied', HQ_DK[k][1]); if (c && c.cash) { SFX('cash'); } else hqSnd('place'); HQU.deco.pick = null; }
      else { hqSay('Could not apply that', 'bad'); hqSnd('err'); } });
  }

  /* ---------- build mode: the catalog, the ghost, placing, moving, undo and redo ---------- */
  function hqBuildStart(cat, catId) {
    if (HQU.panel) hqSheetClose(); hqPopClose();
    HQBM.on = true; HQBM.ghost = null; HQBM.sel = null; HQ.mode = 'build'; HQU.el.classList.add('bld');
    HQU.payP = catId && catId.pay || ''; if (catId && typeof catId === 'object') catId = catId.cat;
    if (catId && HQ_FCATS.some(c => c.id === catId)) HQU.cat = catId;
    if (cat) hqCatOpen(); else { HQBM.cat = false; hqE('hqSheet').classList.add('hq-hide'); }
    hqBBar(); hqPromptDraw();
  }
  function hqBuildEnd(quiet) {
    HQBM.on = false; HQBM.ghost = null; HQBM.sel = null; HQBM.cat = false; HQBM.drag = HQBM.pend = null; if (HQBM.spin) cancelAnimationFrame(HQBM.spin); HQBM.spin = 0;
    if (HQ.mode === 'build') HQ.mode = 'walk'; hqX('hqSetPreview', null);
    if (!HQU.el) return; HQU.el.classList.remove('bld', 'sheet'); hqE('hqBB').classList.add('hq-hide');
    if (HQU.panel === 'build' || !HQU.panel) { HQU.panel = null; hqE('hqSheet').classList.add('hq-hide'); }
    if (!quiet) { hqDock(); hqPromptDraw(); } hqNotePos();
  }
  function hqCatOpen() {
    HQBM.cat = true; HQU.panel = 'build'; const sh = hqE('hqSheet'); sh.classList.remove('hq-hide'); sh.classList.add('half'); HQU.el.classList.add('sheet');
    hqE('hqBB').classList.add('hq-hide'); hqRender(true); hqNotePos();
  }
  function hqCatClose() { HQBM.cat = false; HQU.panel = null; HQU.el.classList.remove('sheet'); hqE('hqSheet').classList.add('hq-hide'); hqBBar(); hqNotePos(); }
  function hqVCatalog() {
    const cat = HQ_FCATS.some(c => c.id === HQU.cat) ? HQU.cat : 'seat'; HQU.cat = cat;
    const nIn = c => HQ_FURN.filter(f => f.c === c && hqStoredN(f.id) > 0).length;
    const tabs = `<div class="hq-chips">${HQ_FCATS.map(c => { const n = nIn(c.id); return `<button class="hq-chip${c.id === cat ? ' on' : ''}" data-a="cat:${c.id}">${IC(HQ_CAT_IC[c.id] || 'box')}${esc(c.n)}${n ? `<span class="u-bd">${n}</span>` : ''}</button>`; }).join('')}</div>`;
    const L = HQ_FURN.filter(f => f.c === cat).map(f => { const own = hqOwnN(f.id), st = hqStoredN(f.id), lock = !!f.how && own < 1; return { f, own, st, lock }; }).sort((a, b) => (a.lock - b.lock) || (b.st > 0) - (a.st > 0));
    const AT = { in: 'Indoor', out: 'Outdoor', any: 'In or out', wall: 'On a wall' };
    const body = `<div class="hq-grid">${L.map(({ f, own, st, lock }) => {
      const c = !lock && st < 1 && typeof hqCost === 'function' ? hqTry(() => hqCost('buy', f.id), null) : null, can = c ? hqCanC(c).ok : true;
      const pr = lock ? `<span class="pr">${IC('lock')} ${esc(hqHowTxt(f.how))}</span>` : st > 0 ? `<span class="pr own">${IC('tick')} ${st} STORED</span>` : c && c.locked && f.m ? `<span class="pr">${IC('wrench')} CRAFT ONLY</span>` : !(c ? c.cash : f.p) && !f.m ? `<span class="pr own">${IC('tick')} ${st + hqOwnN(f.id) ? 'PLACED' : 'FREE'}</span>` : `<span class="pr ${can ? 'ok' : 'no'}">${IC('coin')}${money(c ? c.cash : f.p || 0)}${f.m ? ` <span style="color:var(--u-sub)">or craft</span>` : ''}</span>`;
      return `<button class="hq-it${lock ? ' lk' : ''}" style="--r:${HQ_RAR[f.r].c}" data-a="pick:${f.id}" title="${esc(f.n)} · ${AT[f.at] || ''}"><span class="rr">${HQ_RAR[f.r].n.toUpperCase()}</span>${own ? `<span class="cn" title="owned">×${own}</span>` : ''}<span class="hq-th" data-th="${f.id}">${IC(HQ_CAT_IC[f.c] || 'box')}</span>${lock ? `<span class="lkb">${IC('lock')}</span>` : ''}<span class="nm">${esc(f.n)}</span>${pr}</button>`; }).join('')}</div>`;
    const own = HQ_FURN.filter(f => hqOwnN(f.id) > 0).length;
    return { t: 'FURNITURE', tabs, body, sub: `${own} / ${HQ_FURN.length} collected · tap one to try it in place` };
  }
  const hqFp = g => { const f = HQ_FBY[g.id] || { w: 1, d: 1 }; return g.r % 2 ? [f.d, f.w] : [f.w, f.d]; };
  const hqSnapV = v => HQU.snap ? Math.round(v) : Math.round(v * 2) / 2;
  function hqGhostCheck() {
    const g = HQBM.ghost; if (!g) return;
    const [w, d] = hqFp(g); g.room = typeof hqRoomAt === 'function' ? hqTry(() => hqRoomAt(Math.floor(g.x + w / 2), Math.floor(g.z + d / 2), g.f), null) : null;
    HQBM.ok = typeof hqValid === 'function' ? hqTry(() => hqValid(Object.assign({}, g)), { ok: false, why: 'error' }) || { ok: false, why: '' } : { ok: true, why: '' };
    hqX('hqSetPreview', Object.assign({}, g, { ok: HQBM.ok.ok, why: HQBM.ok.why }));
  }
  // a new ghost for an item, on the nearest free spot in front of the avatar
  function hqGhostNew(id) {
    const f = HQ_FBY[id]; if (!f) return;
    HQBM.cat = false; HQU.panel = null; hqE('hqSheet').classList.add('hq-hide'); HQU.el.classList.remove('sheet');
    HQBM.sel = null; HQBM.mode = 'new'; HQU.pay = f.m && (HQU.payP === 'craft' || (typeof hqCost === 'function' && (hqTry(() => hqCost('buy', id), {}) || {}).locked)) ? 'craft' : 'cash';
    const av = typeof hqAvatar !== 'undefined' && hqAvatar ? hqAvatar : { x: 0, z: 0, f: HQ.floor, a: 0 }, fl = HQ.floor;
    const ax = av.x / HQ_CELL + Math.sin(av.a || 0) * 2.5, az = av.z / HQ_CELL + Math.cos(av.a || 0) * 2.5;
    HQBM.ghost = { id, f: fl, x: Math.round(ax - f.w / 2), z: Math.round(az - f.d / 2), r: 0, room: null };
    hqGhostCheck();
    // not there: the nearest spot that fits anywhere on this floor (and the yard for outdoor things), in the room you are in if it can be
    if (!HQBM.ok.ok && typeof hqFindSpotAll === 'function') { const same = (av.f | 0) === fl, cv = typeof HQW !== 'undefined' && HQW.cv, sp = hqTry(() => hqFindSpotAll({ id, f: fl, r: 0 }, same || !cv ? { x: ax, z: az } : { x: cv.x / HQ_CELL, z: cv.z / HQ_CELL }, same ? HQ.room : null), null); if (sp) { Object.assign(HQBM.ghost, { x: sp.x, z: sp.z, r: sp.r }); hqGhostCheck(); } }
    // search outward for a spot that fits
    if (!HQBM.ok.ok) { const x0 = HQBM.ghost.x, z0 = HQBM.ghost.z; let found = false;
      for (let rad = 1; rad <= 7 && !found; rad++) for (let dx = -rad; dx <= rad && !found; dx++) for (let dz = -rad; dz <= rad && !found; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad) continue; HQBM.ghost.x = x0 + dx; HQBM.ghost.z = z0 + dz;
        const v = typeof hqValid === 'function' ? hqTry(() => hqValid(Object.assign({}, HQBM.ghost, { room: typeof hqRoomAt === 'function' ? hqRoomAt(Math.floor(HQBM.ghost.x + f.w / 2), Math.floor(HQBM.ghost.z + f.d / 2), fl) : null })), null) : null; if (v && v.ok) found = true; }
      if (!found) { HQBM.ghost.x = x0; HQBM.ghost.z = z0; } hqGhostCheck(); }
    hqX('hqFocus', { x: (HQBM.ghost.x + f.w / 2) * HQ_CELL, z: (HQBM.ghost.z + f.d / 2) * HQ_CELL, f: fl, near: true }, 600);
    hqSnd('pick'); hqBBar();
  }
  function hqGhostCancel() {
    HQBM.ghost = null; HQBM.drag = null; hqX('hqSetPreview', null);
    if (HQBM.mode === 'move' && HQBM.sel !== null) { HQBM.mode = 'new'; } hqBBar();
  }
  function hqRotate() {
    if (HQBM.ghost) { HQBM.ghost.r = (HQBM.ghost.r + 1) % 4; const f = HQ_FBY[HQBM.ghost.id]; if (f && f.w !== f.d) { const s = (f.w - f.d) / 2 * (HQBM.ghost.r % 2 ? 1 : -1); HQBM.ghost.x = hqSnapV(HQBM.ghost.x + s); HQBM.ghost.z = hqSnapV(HQBM.ghost.z - s); } hqGhostCheck(); hqSnd('rot'); hqBBar(); return; }
    const p = hqPlaced(HQBM.sel); if (!p) return;
    const r = (p.r + 1) % 4, v = typeof hqValid === 'function' ? hqTry(() => hqValid(Object.assign({}, p, { r })), { ok: true }) : { ok: true };
    if (!v.ok) { hqToast('Can’t turn it: ' + hqVW(v.why || 'blocked'), 'rotate'); hqSnd('err'); return; }
    const from = { x: p.x, z: p.z, r: p.r, f: p.f };
    if (hqTry(() => hqMove(p.u, p.x, p.z, r, p.f), false) !== true) { hqToast('Can’t turn it here', 'rotate'); hqSnd('err'); return; }
    hqHis({ t: 'move', u: p.u, from, to: { x: p.x, z: p.z, r, f: p.f } }); hqSnd('rot'); hqBBar();
  }
  const hqPlaced = u => { const s = hqSave_(); return u === null || u === undefined || !s ? null : (s.placed || []).find(p => p.u === u) || null; };
  // PLACE / BUY & PLACE / move here
  function hqPlaceGo() {
    const g = HQBM.ghost; if (!g || HQU.busy) return; hqGhostCheck();
    if (!HQBM.ok.ok) { hqToast(hqVW(HQBM.ok.why), 'cross'); hqSnd('err'); return; }
    if (HQBM.mode === 'move') {
      const p = hqPlaced(g.u); if (!p) { hqGhostCancel(); return; }
      const from = { x: p.x, z: p.z, r: p.r, f: p.f };
      if (hqTry(() => hqMove(p.u, g.x, g.z, g.r, g.f), false) !== true) { hqToast('Can’t move it there', 'cross'); hqSnd('err'); return; }
      hqHis({ t: 'move', u: p.u, from, to: { x: g.x, z: g.z, r: g.r, f: g.f } }); HQBM.ghost = null; HQBM.mode = 'new'; hqX('hqSetPreview', null); hqSnd('place'); hqBBar(); return;
    }
    hqLock(() => {
      if (hqStoredN(g.id) < 1) {
        const f = HQ_FBY[g.id]; if (f.how) { hqToast(hqHowTxt(f.how), 'lock'); hqSnd('err'); return; }
        const how = HQU.pay === 'craft' && f.m ? 'craft' : 'cash', c = typeof hqCost === 'function' ? hqTry(() => hqCost(how === 'craft' ? 'craft' : 'buy', g.id), null) : null, can = hqCanC(c);
        if (!can.ok) { hqToast(hqWhy(can.why, c), how === 'craft' ? 'box' : 'coin'); hqSnd('err'); return; }
        const ok = (hqX('hqBuy', g.id, how) ?? false);
        if (!ok) { hqToast('Purchase failed', 'cross'); hqSnd('err'); return; }
        SFX('cash'); const cp = hqE('hqCash'); if (cp) rollCash(cp);
      }
      const o = typeof hqPlace === 'function' ? hqTry(() => hqPlace({ id: g.id, f: g.f, x: g.x, z: g.z, r: g.r, room: g.room }), null) : null;
      if (!o) { hqToast('Could not place it: it is in your storage', 'box'); hqSnd('err'); return; }
      hqHis({ t: 'place', u: o.u, id: g.id, pos: { f: g.f, x: g.x, z: g.z, r: g.r, room: g.room } });
      hqSnd('place'); hqToast(HQ_FBY[g.id].n + ' placed', 'tick');
      // keep placing the same item while there are more in storage, else back to arranging
      if (hqStoredN(g.id) < 1) { HQBM.ghost = null; hqX('hqSetPreview', null); } else hqGhostCheck();
    });
    hqBBar();
  }
  function hqStoreSel() {
    const p = hqPlaced(HQBM.sel); if (!p || typeof hqStore !== 'function') return;
    hqHis({ t: 'store', u: p.u, id: p.id, pos: { f: p.f, x: p.x, z: p.z, r: p.r, room: p.room } });
    hqTry(() => hqStore(p.u)); HQBM.sel = null; hqSnd('store'); hqToast(HQ_FBY[p.id] ? HQ_FBY[p.id].n + ' stored' : 'Stored', 'store'); hqBBar();
  }
  function hqMoveSel() {
    const p = hqPlaced(HQBM.sel); if (!p) return;
    HQBM.mode = 'move'; HQBM.ghost = { id: p.id, f: p.f, x: p.x, z: p.z, r: p.r, room: p.room, u: p.u }; hqGhostCheck(); hqBBar();
  }
  // the history: every place / move / store, undone and redone through CORE (a re-placed object gets a new u)
  function hqHis(e) { HQBM.his.push(e); if (HQBM.his.length > 80) HQBM.his.shift(); HQBM.red.length = 0; }
  function hqRemap(a, b) { for (const e of HQBM.his.concat(HQBM.red)) if (e.u === a) e.u = b; if (HQBM.sel === a) HQBM.sel = b; }
  function hqHisDo(e, back) {
    const put = () => { const o = typeof hqPlace === 'function' ? hqTry(() => hqPlace(Object.assign({ id: e.id }, e.pos)), null) : null; if (o) { hqRemap(e.u, o.u); return true; } return false; };
    if (e.t === 'move') { const p = back ? e.from : e.to; return !!hqPlaced(e.u) && hqTry(() => hqMove(e.u, p.x, p.z, p.r, p.f), false) === true; }   // false: that spot is taken now
    if ((e.t === 'place') === !back) return put();
    if (!hqPlaced(e.u)) return false; hqTry(() => hqStore(e.u)); return true;
  }
  function hqUndo() { const e = HQBM.his.pop(); if (!e) return; if (HQBM.ghost) hqGhostCancel(); HQBM.sel = null; if (hqHisDo(e, true)) { HQBM.red.push(e); hqSnd('rot'); hqToast('Undone', 'undo'); } else { hqToast('Can’t undo that any more', 'cross'); hqSnd('err'); } hqBBar(); }
  function hqRedo() { const e = HQBM.red.pop(); if (!e) return; if (HQBM.ghost) hqGhostCancel(); HQBM.sel = null; if (hqHisDo(e, false)) { HQBM.his.push(e); hqSnd('rot'); hqToast('Redone', 'redo'); } else { hqToast('Can’t redo that here', 'cross'); hqSnd('err'); } hqBBar(); }
  // the build bar: what you are placing (or arranging) and the big buttons
  function hqBBar() {
    if (!HQBM.on || !HQU.el) return; const bb = hqE('hqBB');
    if (HQBM.cat) { bb.classList.add('hq-hide'); return; } bb.classList.remove('hq-hide');
    const g = HQBM.ghost, tools = `<div class="hq-br"><button data-a="undo" ${HQBM.his.length ? '' : 'disabled'}>${IC('undo')}UNDO</button><button data-a="redo" ${HQBM.red.length ? '' : 'disabled'}>${IC('redo')}REDO</button><button class="${HQU.snap ? 'on' : ''}" data-a="snap" aria-pressed="${HQU.snap}">${IC('snap')}${HQU.snap ? 'GRID ON' : 'GRID OFF'}</button><button data-a="catalog">${IC('plus')}CATALOG</button></div>`;
    let h = '';
    if (g) {
      const f = HQ_FBY[g.id], v = HQBM.ok || { ok: false }, st = hqStoredN(g.id), mv = HQBM.mode === 'move';
      const craft = !mv && st < 1 && f.m && !f.how, how = HQU.pay === 'craft' && craft ? 'craft' : 'cash', c = !mv && st < 1 && !f.how && typeof hqCost === 'function' ? hqTry(() => hqCost(how === 'craft' ? 'craft' : 'buy', g.id), null) : null, can = c ? hqCanC(c) : { ok: true };
      const lbl = mv ? 'MOVE HERE' : st > 0 ? 'PLACE' : f.how ? 'LOCKED' : how === 'craft' ? 'CRAFT & PLACE' : 'BUY & PLACE';
      const sub = !mv && st < 1 && c ? (how === 'craft' ? Object.keys(c.mats || {}).map(k => c.mats[k] + ' ' + (HQ_MBY[k] || { n: k }).n.split(' ')[0]).join(' + ') + (c.cash ? ' + ' + money(c.cash) : '') : money(c.cash || 0)) : st > 0 && !mv ? st + ' in storage' : '';
      h = `<div class="hq-bst hq-pan ${v.ok ? 'ok' : 'bad'}"><canvas width="96" height="96"></canvas><div class="tx"><b>${esc(f.n)}</b><span class="v">${v.ok ? IC('tick') + ' Fits here' : IC('cross') + ' ' + esc(hqVW(v.why))}</span>${!v.ok || can.ok ? '' : `<span style="color:#ff9a8a">${esc(hqWhy(can.why, c))}</span>`}</div>${craft ? `<span class="hq-pay"><button class="${how === 'cash' ? 'on' : ''}" data-a="pay:cash">${IC('coin')}CASH</button><button class="${how === 'craft' ? 'on' : ''}" data-a="pay:craft">${IC('wrench')}CRAFT</button></span>` : ''}</div>
        ${tools}<div class="hq-br hq-bg"><button data-a="gcancel">${IC('close')}CANCEL</button><button data-a="rot">${IC('rotate')}ROTATE</button><button class="pri" data-a="place" ${v.ok && can.ok && !(f.how && st < 1 && !mv) && !HQU.busy ? '' : 'disabled'}>${IC(mv ? 'move' : st > 0 ? 'tick' : 'coin')}${lbl}${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</button></div>`;
    } else if (HQBM.sel !== null && hqPlaced(HQBM.sel)) {
      const p = hqPlaced(HQBM.sel), f = HQ_FBY[p.id] || { n: p.id, r: 0 };
      h = `<div class="hq-bst hq-pan ok"><span class="hq-th" data-th="${p.id}">${IC(HQ_CAT_IC[f.c] || 'box')}</span><div class="tx"><b>${esc(f.n)}</b><span>${esc(hqRoomName(p.room))} · ${HQ_RAR[f.r || 0].n}</span></div></div>
        ${tools}<div class="hq-br hq-bg"><button data-a="esel">${IC('close')}DONE</button><button data-a="emove">${IC('move')}MOVE</button><button data-a="rot">${IC('rotate')}ROTATE</button><button data-a="estore">${IC('store')}STORE</button></div>`;
    } else {
      h = `<div class="hq-bst hq-pan ok"><span class="hq-th">${IC('hammer')}</span><div class="tx"><b>Build mode</b><span>Tap furniture to move, turn or store it. Drag to look around.</span></div></div>
        ${tools}<div class="hq-br hq-bg"><button data-a="bdone">${IC('tick')}DONE</button><button class="pri" data-a="catalog">${IC('plus')}ADD FURNITURE</button></div>`;
    }
    bb.innerHTML = h; hqpPaint(bb);
    if (g && !HQBM.spin) { const cv = bb.querySelector('.hq-bst canvas'); if (cv) { const p = HQP.pics.get(g.id); if (p) cv.getContext('2d').drawImage(p, 0, 0, cv.width, cv.height); } HQBM.spin = requestAnimationFrame(hqpSpin); }
  }
  function hqInspect(a) {
    if (a === null || a === undefined) return;
    if (typeof a === 'number' || (a && a.u !== undefined)) { const u = typeof a === 'number' ? a : a.u; if (!HQBM.on) hqBuildStart(false); HQBM.sel = u; HQBM.ghost = null; hqBBar(); return; }
    if (a.car) { hqPanel('garage', a.car); return; }
    if (a.trophy) { hqTroOpen(a.trophy); return; }
    if (a.npc) { if (typeof hqTalk === 'function') hqTry(() => hqTalk(a.npc)); else hqPanel('residents', a.npc); return; }
    if (a.station) { hqPanel('activity', a.station); return; }
  }

  /* ---------- input: walk mode goes to the world; build mode drags the ghost and picks furniture ---------- */
  function hqPointer(type, x, y, e) {
    if (!HQ.on) return;
    if (HQ.mode === 'show') return;
    if (type === 'down') hqPopClose();
    if (!HQBM.on) { if (typeof hqWorldPointer === 'function') hqTry(() => hqWorldPointer(type, x, y, e)); return; }
    const cx = e ? e.clientX : 0, cy = e ? e.clientY : 0, id = e ? e.pointerId : 0;
    const pick = () => typeof hqPick === 'function' ? hqTry(() => hqPick(cx, cy), null) : null;
    if (type === 'down') {
      if (HQBM.drag || HQBM.pend) { if (HQBM.pend && HQBM.pend.fwd && typeof hqWorldPointer === 'function') hqTry(() => hqWorldPointer('down', x, y, e)); return; }   // a second finger: pinch goes to the camera
      const g = HQBM.ghost, p = g ? pick() : null;
      if (g && p && p.cell) { const [w, d] = hqFp(g); const px = p.cell[0], pz = p.cell[1];
        if (px >= g.x - .6 && px <= g.x + w + .6 && pz >= g.z - .6 && pz <= g.z + d + .6) { HQBM.drag = { id, ox: px - g.x, oz: pz - g.z }; return; } }
      HQBM.pend = { id, x, y, cx, cy, t: performance.now(), fwd: false }; return;
    }
    if (type === 'move') {
      if (HQBM.drag && HQBM.drag.id === id) { const p = pick(); if (!p || !p.cell) return; const g = HQBM.ghost, nx = hqSnapV(p.cell[0] - HQBM.drag.ox), nz = hqSnapV(p.cell[1] - HQBM.drag.oz);
        if (nx !== g.x || nz !== g.z || (p.f !== undefined && p.f !== g.f)) { g.x = nx; g.z = nz; if (p.f !== undefined) g.f = p.f; hqGhostCheck(); hqBBarLite(); } return; }
      const q = HQBM.pend; if (!q) { if (typeof hqWorldPointer === 'function') hqTry(() => hqWorldPointer('move', x, y, e)); return; }
      if (!q.fwd && q.id === id && hyp(cx - q.cx, cy - q.cy) > 10) { q.fwd = true; if (typeof hqWorldPointer === 'function') hqTry(() => hqWorldPointer('down', q.x, q.y, Object.assign({}, { clientX: q.cx, clientY: q.cy, pointerId: id, pointerType: e && e.pointerType, button: 0 }))); }
      if (q.fwd && typeof hqWorldPointer === 'function') hqTry(() => hqWorldPointer('move', x, y, e)); return;
    }
    // up
    if (HQBM.drag && HQBM.drag.id === id) { HQBM.drag = null; hqBBar(); hqSnd('drop'); return; }
    const q = HQBM.pend; if (!q) { if (typeof hqWorldPointer === 'function') hqTry(() => hqWorldPointer('up', x, y, e)); return; }
    if (q.id !== id) { if (q.fwd && typeof hqWorldPointer === 'function') hqTry(() => hqWorldPointer('up', x, y, e)); return; }
    HQBM.pend = null;
    if (q.fwd) { if (typeof hqWorldPointer === 'function') hqTry(() => hqWorldPointer('up', x, y, e)); return; }
    if (e && e.type === 'pointercancel') return;
    // a tap: furniture → select it; anywhere else with a ghost → the ghost jumps there
    const p = pick(); if (!p) return;
    const hu = typeof p.hit === 'number' ? p.hit : p.hit && typeof p.hit.u === 'number' ? p.hit.u : null;
    if (hu !== null && (!HQBM.ghost || HQBM.mode === 'new' && hqStoredN(HQBM.ghost.id) < 1 && false)) { if (HQBM.ghost) hqGhostCancel(); HQBM.sel = hu; HQBM.mode = 'new'; hqSnd('pick'); hqBBar(); return; }
    if (HQBM.ghost && p.cell) { const g = HQBM.ghost, [w, d] = hqFp(g); g.x = hqSnapV(p.cell[0] - w / 2 + (Number.isInteger(p.cell[0]) ? .5 : 0)); g.z = hqSnapV(p.cell[1] - d / 2 + (Number.isInteger(p.cell[1]) ? .5 : 0)); if (p.f !== undefined) g.f = p.f; hqGhostCheck(); hqSnd('drop'); hqBBar(); return; }
    if (hu === null && HQBM.sel !== null) { HQBM.sel = null; hqBBar(); return; }
    if (hu !== null) { HQBM.sel = hu; hqSnd('pick'); hqBBar(); return; }
    if (p.hit && p.hit.car) hqToast('Cars are arranged in the Garage', 'car');
  }
  // while dragging only the words change (no re-render, so the drag stays smooth)
  function hqBBarLite() {
    const b = HQU.el.querySelector('.hq-bst'), v = HQBM.ok || {}; if (!b) return;
    b.classList.toggle('ok', !!v.ok); b.classList.toggle('bad', !v.ok);
    const s = b.querySelector('.tx span.v'); if (s) s.innerHTML = v.ok ? IC('tick') + ' Fits here' : IC('cross') + ' ' + esc(hqVW(v.why));
    const pb = HQU.el.querySelector('[data-a="place"]'); if (pb && HQBM.ghost) { const f = HQ_FBY[HQBM.ghost.id]; pb.disabled = !v.ok || (f.how && hqStoredN(f.id) < 1 && HQBM.mode !== 'move'); }
  }

  /* ---------- the upgrade and the construction show ---------- */
  function hqUpgradeGo() {
    if (HQU.busy || HQU.showing || typeof hqUpgrade !== 'function') return; const from = hqT(), c = hqNextCost(), can = hqCanC(c);
    if (!can.ok) { hqSay(hqWhy(can.why, c), 'bad'); hqSnd('err'); hqRender(); return; }
    HQU.busy = true; HQU.el.classList.add('busy'); let ok = false;
    try { ok = hqUpgrade(from + 1); } catch (e) { console.error('[HQ UI] upgrade', e); }
    HQU.busy = false; HQU.el.classList.remove('busy');
    if (!ok || hqT() === from) { hqSay('The upgrade did not go through', 'bad'); hqSnd('err'); hqRender(); return; }
    hqShow(from, hqT());
  }
  function hqShow(from, to) {
    if (HQBM.on) hqBuildEnd(true); if (HQU.panel) hqSheetClose(); hqPopClose(); hqDlgClose();
    const d = hqTD(to), el = hqE('hqShow'), world = typeof hqShowConstruction === 'function';
    HQU.showing = { from, to, done: false, t0: performance.now() }; HQ.mode = 'show'; HQU.el.classList.add('show'); hqPromptDraw(); hqNoteStash(); hqNotePos();
    el.className = 'hq-show' + (world ? '' : ' fb');
    el.innerHTML = `${world ? '' : `<div class="fbart">${hqTierArt(from)}</div><div class="hq-dust"></div>`}<button class="hq-skip" data-a="skip">SKIP ${IC('chevR')}</button><div class="hq-cap hq-pan"><b>BUILDING TIER ${to}</b><span>${esc(d.n)}</span><div class="hq-p"><u id="hqShowP" style="width:0"></u></div></div>`;
    const D = world ? 7 : 4.2; HQU.snd = hqConstrSnd(D);
    const sh = HQU.showing, fin = () => hqShowDone(sh);
    // the progress bar follows the time (the world's show takes about D seconds); the fallback swaps the picture halfway
    const tick = () => { if (HQU.showing !== sh || sh.done) return; const k = Math.min(1, (performance.now() - sh.t0) / (D * 1000)); const p = hqE('hqShowP'); if (p) p.style.width = (k * 100).toFixed(1) + '%';
      if (!world && k > .5 && !sh.sw) { sh.sw = 1; const a = el.querySelector('.fbart'); if (a) { a.innerHTML = hqTierArt(to); a.animate([{ transform: 'translate(-50%,-50%) scale(.9)', filter: 'brightness(2)' }, { transform: 'translate(-50%,-50%)', filter: 'none' }], { duration: 500 }); } }
      if (!world && k >= 1) { fin(); return; } requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    if (world) { try { hqShowConstruction(from, to, false, fin); } catch (e) { console.error('[HQ UI] show', e); fin(); } }
    sh.guard = setTimeout(fin, (D + 14) * 1000);   // never stuck if the show forgets to call back
  }
  function hqSkip() {
    const sh = HQU.showing; if (!sh || sh.done) return; if (HQU.snd) { HQU.snd.stop(); HQU.snd = null; }
    if (typeof hqShowConstruction === 'function') { try { hqShowConstruction(sh.from, sh.to, true, () => hqShowDone(sh)); } catch (e) { console.error(e); } setTimeout(() => hqShowDone(sh), 900); }
    else hqShowDone(sh);
  }
  function hqShowDone(sh) {
    if (!sh || sh.done) return; sh.done = true; clearTimeout(sh.guard); if (HQU.snd) { HQU.snd.stop(); HQU.snd = null; }
    if (HQU.showing === sh) HQU.showing = null; HQ.mode = 'walk';
    const el = hqE('hqShow'); el.classList.add('hq-hide'); el.innerHTML = ''; HQU.el.classList.remove('show'); hqTop(); hqDock(); hqPromptDraw(); hqNotePos();
    hqFanfare(); typeof menuStats === 'function' && menuStats();
    const to = sh.to, d = hqTD(to), pr = hqTD(sh.from), nw = [];
    for (const r of d.rooms || []) nw.push([(HQ_RBY[r] || {}).ic || 'hq', hqRoomName(r), (HQ_RBY[r] || {}).fn || '']);
    if (d.cars > pr.cars) nw.push(['car', 'Garage: ' + d.cars + ' car slots', '+' + (d.cars - pr.cars) + ' places to show off your cars']);
    const sv = [HQ_WALLS, HQ_FLOORS, HQ_DOORS, HQ_WINDOWS, HQ_EXT].flat().filter(q => q.tier === to); if (sv.length) nw.push(['paint', sv.length + ' new finish' + (sv.length === 1 ? '' : 'es'), sv.map(q => q.n).join(', ')]);
    const fi = HQ_FURN.filter(f => f.how === 'tier:' + to); for (const f of fi) nw.push(['gift', f.n, 'A gift for the new tier']);
    if (!nw.length) nw.push(['star', 'A whole new look', d.txt || '']);
    hqDialog({ title: 'UPGRADE COMPLETE', cls: 'hq-done', burst: !hqRed(), html: `<div style="text-align:center;margin-bottom:8px"><div class="hq-hero" style="display:inline-flex;margin:0"><span class="art">${hqTierArt(to)}</span></div><div class="hq-n" style="font-size:20px;margin-top:6px;color:var(--u-gold)">TIER ${to} · ${esc(d.n)}</div><div class="hq-t">${esc(d.txt || '')}</div></div><div class="hq-t" style="margin:2px 0 6px"><b>What's new</b></div><div class="nw">${nw.map(([ic, n, s]) => `<div>${IC(ic)}<span>${esc(n)}<small>${esc(s)}</small></span></div>`).join('')}</div>`,
      buttons: [{ label: 'LOOK AROUND', icon: 'eye', act: () => { hqX('hqFocus', { all: true }, 1400); } }, { label: 'CONTINUE', cls: 'pri' }] });
  }

  /* ---------- sounds: construction, placing, errors (synthesised like 78-audio.js, on the menu path so the SFX volume and mute apply) ---------- */
  function hqBus() {
    try { if (typeof auUiOut !== 'function') return null; const o = auUiOut(); if (!o || !AU.ctx) return null; const g = AU.ctx.createGain(); g.gain.value = 1; g.connect(o); return g; } catch (e) { return null; }
  }
  function hqSnd(k) {
    if (k === 'err') { K.sfx && K.sfx(160, .12, 'square', .04); return; }
    const b = hqBus(); if (!b) return; const c = AU.ctx, t = c.currentTime + .005;
    try {
      if (k === 'place') { auTone('sine', 190, 70, .14, .5, b, t, .002); auNoise(.05, .22, 'lowpass', 1400, 300, b, t, .7, true); auNoise(.02, .12, 'bandpass', 3200, 2600, b, t + .02, 2); }
      else if (k === 'rot') { auNoise(.06, .12, 'bandpass', 1800, 2600, b, t, 3); auTone('triangle', 520, 680, .05, .08, b, t, .002); }
      else if (k === 'drop') auTone('sine', 300, 160, .06, .18, b, t, .002);
      else if (k === 'pick') { auTone('sine', 660, 990, .06, .12, b, t, .002); auTone('sine', 990, 990, .08, .07, b, t + .06, .002); }
      else if (k === 'store') { auTone('sine', 520, 260, .1, .18, b, t, .002); auNoise(.12, .1, 'lowpass', 900, 200, b, t + .05, .8, true); }
      setTimeout(() => { try { b.disconnect(); } catch (e) {} }, 900);
    } catch (e) {}
  }
  // a building site for D seconds: rubble coming down, hammering, a saw, a drill, clanks; returns { stop }
  function hqConstrSnd(D) {
    const b = hqBus(); if (!b) return { stop() {} }; const c = AU.ctx, t0 = c.currentTime + .06;
    const ham = t => { auNoise(.035, .34, 'bandpass', rr(1900, 2600), 1500, b, t, 2.2); auTone('sine', rr(150, 210), 80, .07, .38, b, t, .001); auRing(rr(1700, 2300), [[1, 1], [2.71, .4], [4.1, .2]], .14, .045, b, t + .004); };
    const saw = (t, n) => { for (let i = 0; i < n; i++) { const tt = t + i * .26, f = i % 2 ? 2400 : 3300; auNoise(.22, .13, 'bandpass', f, f * 1.25, b, tt, 4); auTone('sawtooth', i % 2 ? 140 : 170, i % 2 ? 170 : 140, .22, .02, b, tt, .02); } };
    const drill = (t, dur) => { auTone('sawtooth', 260, 640, dur, .035, b, t, .05); auTone('square', 130, 320, dur, .018, b, t, .05); auNoise(dur, .05, 'bandpass', 3000, 4200, b, t, 3, false, .05); };
    const rubble = (t, big) => { auNoise(big ? .9 : .5, big ? .42 : .26, 'lowpass', 900, 120, b, t, .7, true); for (let i = 0; i < (big ? 9 : 5); i++) auNoise(.025, rr(.08, .2), 'bandpass', rr(700, 2600), 600, b, t + rr(.02, big ? .7 : .4), 3); };
    const clank = t => auRing(rr(400, 700), [[1, 1], [2.3, .6], [3.9, .3], [5.2, .15]], .5, .06, b, t);
    try {
      rubble(t0, true); clank(t0 + .7);
      for (let t = t0 + .5; t < t0 + D - .4; t += 1.7) { for (let i = 0; i < 4; i++) ham(t + i * rr(.17, .24)); }
      for (let t = t0 + 1.3; t < t0 + D - .6; t += 2.6) saw(t, 4);
      for (let t = t0 + 2.1; t < t0 + D - .6; t += 2.9) drill(t, .9);
      for (let t = t0 + 3.1; t < t0 + D - .8; t += 2.4) { rubble(t, false); clank(t + .35); }
    } catch (e) {}
    let off = false;
    return { stop() { if (off) return; off = true; try { b.gain.cancelScheduledValues(c.currentTime); b.gain.setTargetAtTime(0, c.currentTime, .05); setTimeout(() => { try { b.disconnect(); } catch (e) {} }, 500); } catch (e) {} } };
  }
  // the finish: a bright ding and a short fanfare over a soft brass chord
  function hqFanfare() {
    const b = hqBus(); if (!b) return; const c = AU.ctx, t = c.currentTime + .03;
    try {
      auRing(mtof(91), [[1, 1], [2.01, .4], [3.02, .18]], 1.3, .08, b, t);
      [72, 76, 79, 84].forEach((m, i) => { auTone('triangle', mtof(m), mtof(m), .2, .1, b, t + .12 + i * .09, .004); auTone('sine', mtof(m + 12), mtof(m + 12), .14, .03, b, t + .12 + i * .09, .004); });
      const t2 = t + .5; for (const m of [60, 64, 67, 72]) auSwell(mtof(m), t2, .08, 1.2, .028, b, 400, 2800);
      auTone('sine', 98, 55, .35, .3, b, t2, .003); auNoise(.3, .06, 'lowpass', 1200, 200, b, t2, .7, true);
      auRing(mtof(84), [[1, 1], [2, .35], [3, .15]], 1.4, .06, b, t2 + .05);
      setTimeout(() => { try { b.disconnect(); } catch (e) {} }, 3000);
    } catch (e) {}
  }

  /* ---------- taps ---------- */
  function hqLock(f) { if (HQU.busy) return; HQU.busy = true; HQU.el.classList.add('busy'); try { f(); } catch (e) { console.error('[HQ UI]', e); } finally { setTimeout(() => { HQU.busy = false; HQU.el.classList.remove('busy'); if (HQU.panel) hqRender(); if (HQBM.on) hqBBar(); }, 260); } }
  function hqClick(e) {
    const b = e.target.closest('[data-a]'); if (!b || !HQU.el.contains(b) || b.disabled) return; K.audio && K.audio();
    const a = b.dataset.a, i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), id = i < 0 ? '' : a.slice(i + 1);
    if (k !== 'dock' && HQU.pop && !b.closest('#hqPop')) hqPopClose();
    switch (k) {
      case 'exit': hqExit(); return;
      case 'close': hqSheetClose(); if (HQBM.on && HQBM.cat) hqCatClose(); return;
      case 'dock': if (id === 'garage' || id === 'missions') { HQU.panel === id ? hqSheetClose() : hqPanel(id); } else { if (HQU.panel && !HQBM.on) hqSheetClose(); hqPopOpen(id); } return;
      case 'p': { hqPopClose(); const [n, ar] = id.split(':'); if (HQBM.on && n !== 'build') hqBuildEnd(true); hqPanel(n, ar || undefined); return; }
      case 'edit': hqPopClose(); hqBuildStart(false); return;
      case 'floor': HQ.floor = +id; hqX('hqSetFloor', +id); hqFloorBtns(); if (HQBM.ghost) { HQBM.ghost.f = +id; hqGhostCheck(); hqBBar(); } return;
      case 'prompt': { const o = HQU.prompt; if (o && typeof o.act === 'function') hqTry(() => o.act()); return; }
      case 'tab': { const [key, v] = id.split(':'); if (key === 'deco') { HQU.deco.kind = v; HQU.deco.pick = null; hqDecoPreview(null); } else HQU.tab[key] = v; hqRender(true); return; }
      case 'dlg': { const bt = HQU.dlg && HQU.dlg[+id]; hqDlgClose(); if (bt && typeof bt.act === 'function') hqTry(() => bt.act()); return; }
      case 'skip': hqSkip(); return;
      // build
      case 'cat': HQU.cat = id; hqRender(true); return;
      case 'pick': { const f = HQ_FBY[id]; if (!f) return; if (f.how && hqOwnN(id) < 1) { hqSay(f.n + ': ' + hqHowTxt(f.how), 'bad'); hqSnd('err'); hqRender(); return; } if (!HQBM.on) hqBuildStart(false); hqGhostNew(id); return; }
      case 'catalog': HQBM.ghost && hqGhostCancel(); HQBM.sel = null; hqCatOpen(); return;
      case 'rot': hqRotate(); return;
      case 'place': hqPlaceGo(); return;
      case 'gcancel': hqGhostCancel(); return;
      case 'undo': hqUndo(); return;
      case 'redo': hqRedo(); return;
      case 'snap': HQU.snap = !HQU.snap; if (HQBM.ghost) { HQBM.ghost.x = hqSnapV(HQBM.ghost.x); HQBM.ghost.z = hqSnapV(HQBM.ghost.z); hqGhostCheck(); } hqBBar(); return;
      case 'pay': HQU.pay = id; hqBBar(); return;
      case 'bdone': hqBuildEnd(); return;
      case 'esel': HQBM.sel = null; hqBBar(); return;
      case 'emove': hqMoveSel(); return;
      case 'estore': hqStoreSel(); return;
      // decorate
      case 'droom': HQU.deco.room = id; HQU.deco.pick = null; hqDecoPreview(null); hqX('hqFocus', { room: id }, 700); hqRender(); return;
      case 'dpick': HQU.deco.pick = id; hqDecoPreview(id); if (HQU.deco.kind === 'wall' || HQU.deco.kind === 'floor') hqX('hqFocus', { room: HQU.deco.room }, 700); hqRender(); return;
      case 'dapply': hqDecoApply(); return;
      case 'lmode': hqX('hqSetLight', { mode: id }); hqRender(); return;
      case 'ltint': hqX('hqSetLight', { tint: id }); hqRender(); return;
      case 'lneon': { const L = (hqSave_() || {}).light || {}; hqX('hqSetLight', { neon: !L.neon }); hqRender(); return; }
      // garage
      case 'gsel': HQU.garSel = id; hqX('hqFocus', { car: id }, 800); hqRender(); return;
      case 'ginsp': { const c = HQU.garSel; if (!c) return; hqX('hqFocus', { car: c, near: true }, 900); hqSheetClose(); hqToast('Inspecting the ' + CARS[c].name, 'eye'); return; }
      case 'gdrive': { const c = HQU.garSel; if (!c || typeof hqDriveOut !== 'function') return; hqSheetClose(); hqTry(() => hqDriveOut(c)); return; }
      case 'gcust': { const c = HQU.garSel; if (!c || typeof openMeta !== 'function') return; if (typeof garSel !== 'undefined') garSel = c; openMeta('garage', 'hqUi'); return; }
      case 'gdeal': if (typeof openShopUI !== 'function') return; hqSheetClose(); openShopUI('garage', 'hqUi'); return;
      case 'gshow': hqGarSet('show', id); hqRender(); return;
      case 'gup': hqGarSet('up', id); hqRender(); return;
      // residents, trophies, missions
      case 'assign': { const [sid, r] = id.split(':'); hqX('hqAssign', sid, r || null); hqRender(); return; }
      case 'talk': hqX('hqTalk', id); return;
      case 'sfind': hqSheetClose(); hqX('hqFocus', { npc: id }, 900); return;
      case 'tro': hqTroOpen(id); return;
      case 'trohid': HQU.troHid = !HQU.troHid; hqRender(); return;
      case 'claim': {
        if (HQU.busy || typeof hqClaim !== 'function') return; const m = hqMisList().find(q => q.id === id); if (!m || !m.done || m.got) return;
        const r0 = b.getBoundingClientRect(), c0 = S.cash;
        hqLock(() => { const ok = hqTry(() => hqClaim(id), false); if (ok === false) { hqSnd('err'); return; }
          const cp = hqE('hqCash'); if (S.cash > c0) { SFX('cash'); flyCoins(r0, cp, 8); rollCash(cp, 450); } else SFX('unlock');
          const r = m.rew || {}; hqToast('Claimed: ' + [r.cash ? money(r.cash) : '', r.xp ? r.xp + ' XP' : '', Object.keys(r.mats || {}).map(q => r.mats[q] + ' ' + (HQ_MBY[q] || { n: q }).n).join(', '), r.item && HQ_FBY[r.item] ? HQ_FBY[r.item].n : ''].filter(Boolean).join(' · '), 'gift'); hqDock(); });
        return; }
      case 'upgrade': hqUpgradeGo(); return;
    }
  }
