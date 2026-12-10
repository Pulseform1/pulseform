  /* ================= the menu look: one design system for every menu, the home screen and its artwork ================= */
  // UI_CSS holds the tokens (colours, radii, spacing, shadows, type sizes) and the shared parts every menu is built
  // from: buttons, the overlay header with its back button and cash pill, the tab bar, cards, chips and badges.
  // Colour roles: charcoal backgrounds, red = Zombie Town, green = Endless Waves, gold = cash and rewards,
  // purple = special items, white = important text, grey = secondary text.
  const UI_CSS = `
:root{--u-ink:#0e1014;--u-bg0:#111318;--u-bg1:#191c23;--u-bg2:#22262f;--u-bg3:#2e3340;--u-bg4:#3a4050;--u-line:#3a404d;
--u-text:#fff;--u-sub:#a3abb9;--u-dim:#6c7484;
--u-red:#e8383d;--u-red2:#9c1720;--u-green:#3c9e48;--u-green2:#153a1d;--u-lime:#a6ea5c;
--u-gold:#ffc531;--u-gold2:#e0960f;--u-purple:#a35cff;--u-blue:#4da3ff;
--u-r1:8px;--u-r2:12px;--u-r3:16px;--u-r4:22px;--u-s1:4px;--u-s2:8px;--u-s3:12px;--u-s4:16px;--u-s5:24px;
--u-sh1:0 3px 0 var(--u-ink);--u-sh2:0 5px 0 var(--u-ink);--u-sh3:0 7px 0 var(--u-ink),0 14px 26px rgba(0,0,0,.35);
--u-fh:'Lilita One','Arial Black',sans-serif;--u-fb:Nunito,system-ui,sans-serif;
--u-f1:11px;--u-f2:13px;--u-f3:16px;--u-f4:20px;--u-f5:26px;--u-f6:34px;--u-bd:3px solid var(--u-ink)}
svg.ic{width:1em;height:1em;display:inline-block;vertical-align:-.16em;overflow:visible;flex:none}
.u-ui{font-family:var(--u-fb);color:var(--u-text);-webkit-tap-highlight-color:transparent}
.u-ui button{font-family:var(--u-fh);transition:transform .08s ease-out,box-shadow .08s ease-out;touch-action:manipulation}
.u-ui button:active:not(:disabled){transform:translateY(2px) scale(.97)}
.u-ol{-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill}
.u-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:var(--u-bd);border-radius:var(--u-r2);padding:7px 14px;font:400 var(--u-f3)/1.1 var(--u-fh);color:var(--u-text);background:var(--u-bg3);box-shadow:var(--u-sh1);cursor:pointer;white-space:nowrap}
.u-btn:active:not(:disabled){box-shadow:0 1px 0 var(--u-ink)}
.u-btn.pri{background:var(--u-gold);color:var(--u-ink);box-shadow:var(--u-sh1),inset 0 -3px 0 rgba(0,0,0,.14)}
.u-btn.ok{background:var(--u-green);box-shadow:var(--u-sh1),inset 0 -3px 0 rgba(0,0,0,.18)}
.u-btn.red{background:var(--u-red);box-shadow:var(--u-sh1),inset 0 -3px 0 rgba(0,0,0,.18)}
.u-btn.off,.u-btn:disabled{background:var(--u-bg2);color:var(--u-dim);cursor:default}
.u-btn.done{background:transparent;color:var(--u-lime);box-shadow:none;border-color:var(--u-line);cursor:default}
.u-btn.claim{animation:uPulse 1.1s ease-in-out infinite}
@keyframes uPulse{50%{transform:scale(1.06)}}
.u-scrim{position:fixed;inset:0;z-index:50;display:flex;justify-content:center;align-items:stretch;padding:calc(10px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left));background:rgba(10,11,15,.92)}
.u-scrim[hidden]{display:none}
.u-in{width:min(980px,100%);display:flex;flex-direction:column;min-height:0}
.u-scrim.enter .u-in{animation:uIn .26s cubic-bezier(.2,.9,.3,1)}
@keyframes uIn{from{opacity:0;transform:translateY(18px)}}
.u-head{display:flex;align-items:center;gap:var(--u-s3);min-height:46px}
.u-back{flex:none;width:44px;height:44px;display:grid;place-items:center;border:var(--u-bd);border-radius:var(--u-r2);background:var(--u-bg3);box-shadow:var(--u-sh1);color:#fff;font-size:20px;cursor:pointer;padding:0}
.u-title{flex:1;min-width:0;font:400 var(--u-f5)/1 var(--u-fh);letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill}
.u-cash{flex:none;display:inline-flex;align-items:center;gap:6px;background:var(--u-bg1);border:var(--u-bd);border-radius:999px;padding:3px 12px 3px 5px;font:400 var(--u-f4)/1.2 var(--u-fh);color:var(--u-gold);font-variant-numeric:tabular-nums}
.u-cash svg{font-size:24px}
.u-tabs{display:flex;gap:4px;margin:var(--u-s3) 0 var(--u-s2);padding:4px;background:var(--u-bg1);border:var(--u-bd);border-radius:var(--u-r3)}
.u-tab{position:relative;flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:5px;border:0;border-radius:var(--u-r2);padding:8px 4px;background:transparent;color:var(--u-sub);font:400 var(--u-f3)/1 var(--u-fh);cursor:pointer;white-space:nowrap}
.u-tab svg{font-size:18px}.u-tab span{overflow:hidden;text-overflow:ellipsis}
.u-tab.on{background:var(--u-gold);color:var(--u-ink);box-shadow:0 2px 0 var(--u-ink)}
.u-bd{position:absolute;top:-8px;right:-6px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--u-red);color:#fff;border:2px solid var(--u-ink);font:400 12px/16px var(--u-fh);text-align:center;-webkit-text-stroke:0;pointer-events:none}
.u-tab .u-bd{top:-6px;right:2px}
.u-msg{min-height:22px;margin:0 0 4px;text-align:center;font:800 var(--u-f2)/1.3 var(--u-fb);color:var(--u-sub)}
.u-msg.hot{color:var(--u-gold)}
.u-body{flex:1;min-height:0;overflow:auto;padding:4px 2px 18px;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:var(--u-bg4) transparent}
.u-h{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin:var(--u-s4) 2px var(--u-s2);font:400 var(--u-f4)/1.1 var(--u-fh);color:#fff}
.u-h:first-child{margin-top:4px}.u-h small{font:700 var(--u-f2)/1.3 var(--u-fb);color:var(--u-sub)}
.u-card{position:relative;background:var(--u-bg2);border:var(--u-bd);border-radius:var(--u-r3);box-shadow:var(--u-sh1)}
.u-chip{display:inline-flex;align-items:center;gap:4px;font:400 var(--u-f1)/1 var(--u-fh);letter-spacing:.04em;padding:4px 8px;border-radius:999px;background:var(--u-ink);color:var(--c,var(--u-gold));white-space:nowrap}
.u-reveal{animation:uReveal .6s cubic-bezier(.2,1.5,.4,1)}
@keyframes uReveal{0%{transform:scale(.8);filter:brightness(2)}60%{transform:scale(1.06)}}
.u-coin{position:fixed;left:-10px;top:-10px;z-index:80;width:20px;height:20px;pointer-events:none}
@media (prefers-reduced-motion:reduce){.u-ui *,.u-ui,.u-ui *::before,.u-ui *::after,#wcToasts *{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
/* the kit's pause card, in the same look */
#sPause .card{background:var(--u-bg1);border:var(--u-bd);border-radius:var(--u-r4);box-shadow:var(--u-sh3);backdrop-filter:none;width:min(360px,100%);animation:uIn .22s ease-out}
#sPause .title{font-family:var(--u-fh);color:#fff;-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill;text-shadow:0 4px 0 var(--u-ink);font-size:44px!important;margin-bottom:14px}
#sPause .big{background:var(--u-gold);color:var(--u-ink);border:var(--u-bd);border-radius:var(--u-r3);box-shadow:var(--u-sh2);font-family:var(--u-fh)}
#sPause .row button{background:var(--u-bg3);border:var(--u-bd);border-radius:var(--u-r2);box-shadow:var(--u-sh1);font:400 18px var(--u-fh);color:#fff;padding:10px}
#sPause button:active{transform:translateY(2px) scale(.97)}
#sPause .wc-pz{margin:0 0 14px;text-align:left;font:400 18px var(--u-fh);color:#fff}#sPause .wc-pz .wm-vol{width:min(58%,200px)}
#bMute{display:none!important}
`;

  /* ---------- the skyline behind the logo ---------- */
  const HOME_SKY = (() => {
    let b = '', w = '';
    const H = [40, 62, 48, 86, 58, 100, 70, 52, 92, 64, 44, 76, 54];
    for (let i = 0, x = 0; i < H.length; i++) {
      const wd = 22 + (i * 7 % 12), h = H[i]; b += `<rect x="${x}" y="${110 - h}" width="${wd}" height="${h}"/>`;
      if (i % 4 === 1) b += `<rect x="${x + wd / 2 - 1.5}" y="${110 - h - 12}" width="3" height="12"/>`;
      for (let wy = 110 - h + 8; wy < 100; wy += 12) for (let wx = x + 5; wx < x + wd - 6; wx += 8) if ((wx * 3 + wy * 7 + i) % 5 < 2) w += `<rect x="${wx}" y="${wy}" width="4" height="5"/>`;
      x += wd + 2;
    }
    return `<svg class="wh-sky" viewBox="0 0 400 110" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="#14161c">${b}</g><g fill="#ffc531" opacity=".85">${w}</g></svg>`;
  })();

  /* ---------- mode card artwork (inline SVG, drawn in the game's low-poly cartoon style) ---------- */
  // Zombie Town: an abandoned street. Overgrown low-poly blocks, a wrecked car and a flickering streetlight.
  const ART_CITY = `<svg class="mc-art" viewBox="0 0 260 160" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
<circle cx="196" cy="44" r="34" fill="#ff9a6a" opacity=".28"/>
<g stroke="#14161c" stroke-width="3" stroke-linejoin="round">
<path d="M70 160V62l12-10 10 6 8-4v106z" fill="#5a1119"/><path d="M100 54l10 6v100h-10z" fill="#430b12"/>
<path d="M150 160V40l14-8 12 8 6-6 10 10v116z" fill="#661620"/><path d="M192 44l14 10v106h-14z" fill="#470c14"/>
<path d="M214 160V78l20-10 18 10v82z" fill="#5a1119"/><path d="M234 68l18 10v82h-18z" fill="#430b12"/>
</g>
<g fill="#ffc531"><rect x="78" y="70" width="7" height="8"/><rect x="88" y="96" width="7" height="8"/><rect x="158" y="54" width="8" height="9"/><rect x="176" y="80" width="8" height="9"/><rect x="222" y="90" width="7" height="8"/></g>
<g fill="#2a070c"><rect x="88" y="70" width="7" height="8"/><rect x="78" y="96" width="7" height="8"/><rect x="158" y="80" width="8" height="9"/><rect x="176" y="54" width="8" height="9"/><rect x="158" y="106" width="8" height="9"/><rect x="236" y="90" width="7" height="8"/></g>
<g fill="#3e8a32" stroke="#14161c" stroke-width="2.4" stroke-linejoin="round">
<path d="M68 64l8-10 8 4 8-8 10 8 2 8-10-2-6 6-8-4-6 6z"/><path d="M148 42l10-12 10 6 12-6 6 8-8 4-10-2-8 6z"/><path d="M212 80l10-8 10 2 8-8 12 8-6 6-12-2-10 6z"/>
</g>
<g fill="none" stroke="#3e8a32" stroke-width="3" stroke-linecap="round"><path d="M80 60q-4 18 4 30t-2 26"/><path d="M166 36q6 22-2 40t4 34"/><path d="M230 76q-4 14 2 26"/></g>
<g fill="#5fb84a"><path d="M84 88l-6 3 5 3zM82 114l6 2-5 3zM162 74l-6 2 5 3zM166 104l6 2-5 3zM232 100l-6 2 5 3z"/></g>
<defs><linearGradient id="mcRoad" x2="1"><stop offset="0" stop-color="#2a0d12" stop-opacity="0"/><stop offset=".3" stop-color="#2a0d12"/></linearGradient><linearGradient id="mcCurb" x2="1"><stop offset="0" stop-color="#14161c" stop-opacity="0"/><stop offset=".3" stop-color="#14161c"/></linearGradient></defs><path d="M0 142h260v18H0z" fill="url(#mcRoad)"/><path d="M0 140h260v3H0z" fill="url(#mcCurb)"/>
<g transform="translate(108 0)"><g class="mc-lamp"><path d="M120 76l-30 66h60z" fill="#ffe9a0" opacity=".2"/></g>
<g stroke="#14161c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M128 142V66q0-8-8-8h-6" fill="none" stroke-width="7"/><path d="M128 142V66q0-8-8-8h-6" fill="none" stroke="#3a3f4b" stroke-width="3.4"/><path d="M106 56h14l-2 9h-10z" fill="#3a3f4b"/></g>
<rect class="mc-lamp" x="109" y="64" width="8" height="4" rx="1" fill="#ffe066"/></g>
<g transform="translate(-74 0)"><g transform="rotate(-7 200 128)" stroke="#14161c" stroke-width="3" stroke-linejoin="round">
<path d="M150 136v-12l10-4 10-14h38l14 14 10 3v13z" fill="#cfc6b4"/><path d="M176 109h14v12h-22zM196 109h10l9 12h-19z" fill="#1d2a36"/>
<path d="M178 112l6 6M200 111l-3 7" stroke="#6b8aa3" stroke-width="1.6"/><path d="M156 126h12M212 128l8 -2" stroke="#8a4a2a" stroke-width="3"/>
<circle cx="168" cy="138" r="9" fill="#14161c"/><path d="M206 146a9 9 0 0 1 18 0z" fill="#14161c"/><circle cx="168" cy="138" r="3" fill="#6c7484" stroke="none"/>
</g>
<g class="mc-smoke" fill="#8a8f99" opacity=".55"><circle cx="216" cy="104" r="6"/><circle cx="222" cy="94" r="8"/><circle cx="230" cy="82" r="10"/></g></g>
</svg>`;
  // Endless Waves: a moonlit graveyard. Moon, tombstones, a dead tree and drifting fog.
  const ART_ZED = `<svg class="mc-art" viewBox="0 0 260 160" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
<circle cx="200" cy="44" r="40" fill="#c9f08a" opacity=".1"/><circle cx="200" cy="44" r="26" fill="#eef3cf" stroke="#14161c" stroke-width="3"/>
<circle cx="192" cy="38" r="5" fill="#d3dbae"/><circle cx="208" cy="52" r="4" fill="#d3dbae"/><circle cx="206" cy="34" r="2.6" fill="#d3dbae"/>
<defs><linearGradient id="mcHill" x2="1"><stop offset="0" stop-color="#0d2214" stop-opacity="0"/><stop offset=".28" stop-color="#0d2214"/></linearGradient></defs><path d="M0 132q60-18 130-8t130-6v42H0z" fill="url(#mcHill)"/>
<g fill="#0a120c"><path d="M96 130l3-40-12-14 3-2 11 12 1-22-10-12 3-2 9 10 3-16 4 1-3 20 10-8 2 3-12 11-1 24 14-10 2 3-15 13-2 29z"/></g>
<g stroke="#14161c" stroke-width="3" stroke-linejoin="round">
<path d="M128 138v-26a12 12 0 0 1 24 0v26z" fill="#566070"/><path d="M178 140v-20a10 10 0 0 1 20 0v20z" fill="#4a5363"/>
<path d="M216 138v-14h-8v-8h8v-8h8v8h8v8h-8v14z" fill="#566070"/><path d="M60 140v-16a9 9 0 0 1 18 0v16z" fill="#4a5363"/>
</g>
<text x="140" y="124" text-anchor="middle" font-family="Lilita One,Arial Black,sans-serif" font-size="9" fill="#8d96a6">RIP</text>
<path d="M130 116h20M182 128h12" stroke="#3b4350" stroke-width="2"/>
<g class="mc-fog" fill="#cfe8d4"><ellipse cx="70" cy="146" rx="70" ry="10" opacity=".16"/><ellipse cx="190" cy="140" rx="80" ry="9" opacity=".14"/><ellipse cx="250" cy="150" rx="60" ry="8" opacity=".18"/></g>
<g class="mc-fog f2" fill="#cfe8d4"><ellipse cx="130" cy="152" rx="90" ry="9" opacity=".16"/><ellipse cx="20" cy="138" rx="50" ry="7" opacity=".12"/></g>
</svg>`;

  /* ---------- the home screen ---------- */
  const HOME_CSS = `
#sTitle{padding:0;background:linear-gradient(rgba(10,11,15,.35),rgba(10,11,15,.78))}
.wc-menu{position:relative;width:min(860px,100%);height:100%;max-height:100%;overflow:auto;scrollbar-width:none;display:flex;flex-direction:column;align-items:stretch;gap:clamp(8px,1.6vh,14px);padding:calc(8px + env(safe-area-inset-top)) calc(14px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left));text-align:center}
.wc-menu::-webkit-scrollbar{display:none}
.wc-head{display:flex;flex-direction:column;align-items:center;gap:clamp(8px,1.6vh,14px)}
.h-gear{position:absolute;top:calc(8px + env(safe-area-inset-top));right:calc(10px + env(safe-area-inset-right));z-index:6;width:42px;height:42px;padding:0;display:grid;place-items:center;border:var(--u-bd);border-radius:var(--u-r2);background:var(--u-bg3);box-shadow:var(--u-sh1);font-size:22px;cursor:pointer}
.wc-title{position:relative;display:inline-block;margin:clamp(14px,3vh,34px) auto 0;font-family:var(--u-fh);line-height:.86;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;isolation:isolate}
.wh-sky{position:absolute;left:50%;bottom:58%;width:116%;transform:translateX(-50%);z-index:-1;pointer-events:none;filter:drop-shadow(0 0 10px rgba(255,80,80,.3))}
.wp-bar{display:flex;align-items:center;gap:12px;width:100%;max-width:560px;margin:0 auto;padding:7px 12px;background:var(--u-bg1);border:var(--u-bd);border-radius:var(--u-r3);box-shadow:var(--u-sh2);cursor:pointer;text-align:left}
.wp-ring{position:relative;flex:none;width:48px;height:48px}.wp-ring svg{position:absolute;inset:0;transform:rotate(-90deg)}.wp-ring circle+circle{transition:stroke-dasharray .8s ease-out}
.wp-ring b{position:absolute;inset:0;display:grid;place-items:center;font:400 20px var(--u-fh);color:#fff}
.wp-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.wp-t{font:400 var(--u-f3)/1 var(--u-fh);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}.wp-t i{font-style:normal;color:var(--u-sub);font-size:var(--u-f2)}
.wp-x{display:block;height:8px;border-radius:4px;background:var(--u-ink);overflow:hidden}.wp-x u{display:block;height:100%;border-radius:4px;background:var(--u-gold);transition:width .8s ease-out}
.wp-s{font:700 var(--u-f1)/1 var(--u-fb);color:var(--u-sub);white-space:nowrap}
.wp-bar .u-cash{font-size:var(--u-f4)}
.wc-modes{flex:1 0 auto;display:flex;flex-direction:column;gap:clamp(10px,1.6vh,14px)}
.wc-mode{position:relative;flex:1 0 auto;max-height:250px;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto auto 1fr;align-items:start;min-height:clamp(132px,22vh,214px);padding:12px 12px 12px 16px;border:var(--u-bd);border-radius:var(--u-r4);box-shadow:var(--u-sh3);overflow:hidden;text-align:left;cursor:pointer;isolation:isolate;animation:uIn .35s cubic-bezier(.2,.9,.3,1) backwards}
.wc-mode.zed{animation-delay:.06s}
.wc-mode.city{background:linear-gradient(90deg,#c7262f 0,#c7262f 38%,#a81c25 100%)}
.wc-mode.zed{background:linear-gradient(90deg,#1c5a29 0,#1c5a29 38%,#143e1d 100%)}
.wc-mode .mc-art{position:absolute;right:0;bottom:0;height:100%;width:auto;max-width:78%;z-index:-1;pointer-events:none}
.wc-mode::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none}
.wc-mode.city::before{background:linear-gradient(90deg,#c7262f 22%,rgba(199,38,47,0) 58%)}
.wc-mode.zed::before{background:linear-gradient(90deg,#1c5a29 22%,rgba(28,90,41,0) 58%)}
.mc-t{grid-column:1/3;font:400 clamp(26px,4.2vh,36px)/.95 var(--u-fh);color:#fff;-webkit-text-stroke:5px var(--u-ink);paint-order:stroke fill;text-shadow:0 3px 0 var(--u-ink)}
.mc-s{grid-column:1/3;margin-top:4px;font:800 var(--u-f1)/1.2 var(--u-fb);letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.82);text-shadow:0 1px 0 var(--u-ink)}
.mc-r{grid-column:1;justify-self:start;display:inline-flex;align-items:center;gap:5px;margin-top:7px;padding:3px 9px 3px 6px;border-radius:999px;background:rgba(14,16,20,.55);font:400 var(--u-f2)/1.15 var(--u-fh);color:#fff;white-space:nowrap}
.mc-r svg{font-size:15px}.mc-r em{font-style:normal;color:var(--u-gold)}
.mc-ch{grid-column:1;align-self:end;display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.mc-chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;border:2px solid var(--u-ink);border-radius:999px;padding:5px 9px 5px 6px;background:rgba(14,16,20,.62);color:#fff;font:400 12.5px/1 var(--u-fh);cursor:pointer;white-space:nowrap;position:relative}
.mc-chip span{overflow:hidden;text-overflow:ellipsis}.mc-chip .l2{display:none}
@media (max-width:400px){.mc-chip .l1{display:none}.mc-chip .l2{display:inline}}.mc-chip svg{font-size:15px}.mc-chip .dn{font-size:12px;color:var(--u-sub)}
.mc-play{grid-column:2;grid-row:4;align-self:end;display:inline-flex;align-items:center;gap:7px;border:var(--u-bd);border-radius:var(--u-r3);padding:8px 18px;background:var(--u-gold);color:var(--u-ink);font:400 clamp(20px,3vh,26px)/1 var(--u-fh);box-shadow:var(--u-sh2),inset 0 -4px 0 rgba(0,0,0,.14);cursor:pointer}
.mc-play svg{font-size:.8em}
.mc-play:active{box-shadow:0 1px 0 var(--u-ink)!important}
.mc-lamp{animation:mcFlick 5s steps(1) infinite}@keyframes mcFlick{0%,62%,66%,70%,100%{opacity:1}64%,68%{opacity:.25}}
.mc-smoke{animation:mcSmoke 3.2s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:bottom}@keyframes mcSmoke{to{transform:translate(4px,-4px) scale(1.12);opacity:.3}}
.mc-fog{animation:mcFog 9s ease-in-out infinite alternate}.mc-fog.f2{animation-duration:13s;animation-direction:alternate-reverse}@keyframes mcFog{to{transform:translateX(-22px)}}
.wh-big{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(6px,1.8vw,12px);margin-top:auto}
.wh-b{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-width:0;padding:clamp(8px,1.4vh,12px) 2px clamp(7px,1.2vh,10px);border:var(--u-bd);border-radius:var(--u-r3);background:var(--u-bg2);box-shadow:var(--u-sh2);color:#fff;cursor:pointer}
.wh-b .ic{font-size:clamp(26px,4.2vh,36px);line-height:1}
.wh-b .lb{font:400 clamp(12px,3.5vw,16px)/1 var(--u-fh);letter-spacing:.02em;white-space:nowrap}
.wh-b:active{box-shadow:0 2px 0 var(--u-ink)!important}
.wh-b .u-bd{top:-8px;right:-5px;min-width:22px;height:22px;font-size:13px;line-height:18px}
@media (min-width:700px){.wc-modes{flex-direction:row;max-height:300px}.wc-mode{min-height:clamp(150px,24vh,210px);max-height:none}.wc-mode .mc-art{max-width:70%}.mc-t{font-size:clamp(30px,5vh,42px)}}
@media (max-height:760px) and (orientation:portrait){.mc-s{display:none}}
@media (max-width:360px){.wp-t i{display:none}.mc-chip[data-c=modes] span{display:none!important}.mc-chip[data-c=modes]{padding:5px 7px}.mc-play{padding:7px 12px}}
@media (max-height:600px) and (orientation:portrait){.wc-title{margin-top:6px}.wc-w1{font-size:min(44px,13vw)!important}.wc-road{height:32px!important;border-width:4px!important}.wc-w2{font-size:24px!important}.wh-sky{width:96%}.wc-menu{gap:8px}.wc-mode{min-height:112px}.mc-t{font-size:24px}.wh-b{padding:7px 2px 6px}.wh-b .ic{font-size:24px}}
@media (max-height:700px) and (orientation:portrait){.wc-title{margin-top:10px}.wc-w1{font-size:min(52px,14vw)!important}.wc-road{height:38px!important}.wc-w2{font-size:28px!important}.wp-bar{padding:5px 10px}.wp-ring{width:42px;height:42px}.wp-ring b{font-size:18px}.wc-mode{min-height:120px;padding:10px 10px 10px 14px}.mc-t{font-size:26px}.mc-r{margin-top:5px}.mc-chip{padding:4px 8px 4px 6px}.mc-play{padding:7px 14px;font-size:20px}}
@media (orientation:landscape) and (max-height:560px){
 .wc-menu{width:min(980px,100%);gap:8px}
 .wc-head{flex-direction:row;align-items:center;justify-content:center;gap:18px;padding-right:48px}
 .wc-title{margin:4px 0 0;flex:none}.wc-w1{font-size:clamp(34px,10vh,48px)!important}.wc-road{height:30px!important;border-width:4px!important}.wc-w2{font-size:22px!important}.wc-badge{display:none}
 .wh-sky{display:none}.wp-bar{flex:1;max-width:440px;margin:0;padding:5px 10px}.wp-ring{width:40px;height:40px}.wp-ring b{font-size:17px}
 .wc-modes{flex-direction:row}.wc-mode{min-height:clamp(100px,28vh,150px);max-height:none;padding:9px 10px 9px 14px}.mc-s{display:none}.mc-t{font-size:clamp(22px,7vh,30px)}.mc-r{margin-top:4px}.mc-ch{margin-top:6px}.mc-play{padding:6px 14px;font-size:19px}
 .wh-b{flex-direction:row;gap:8px;padding:8px 4px}.wh-b .ic{font-size:24px}.wh-b .lb{font-size:16px}
}
@media (orientation:landscape) and (max-height:380px){.wc-mode{min-height:92px}.mc-r{margin-top:3px}}
`;
