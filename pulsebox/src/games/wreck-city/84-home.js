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
  // Endless Waves: a moonlit graveyard (the original card art): a glowing moon, flapping bats, tombstones, blinking
  // eyes between the graves, a zombie hand clawing up out of fresh dirt (faster on hover) and drifting fog
  // Dead Highway's card until its 3D picture is ready: a rusty landship on a road
  const ART_DH = `<svg viewBox="0 0 220 140" aria-hidden="true"><path d="M0 128h220v12H0z" fill="#3a3436"/><path d="M0 131h220" stroke="#e8d8a8" stroke-width="2" stroke-dasharray="14 10"/>
    <g stroke="#14161c" stroke-width="3" stroke-linejoin="round"><path d="M30 84h160v30H30z" fill="#8a4a2a"/><path d="M22 114l8-30h0v30z" fill="#d8b020"/><path d="M54 52h38v32H54z" fill="#7d7a72"/><path d="M60 58h26v10H60z" fill="#ffd27a"/>
    <path d="M100 70h30v14h-30zM138 66h40v18h-40z" fill="#5a5d62"/><path d="M112 70l10-12 4 3-10 12z" fill="#3a3d44"/><path d="M158 66v-30" fill="none"/><path d="M158 36l22 5-22 7z" fill="#c8c0a8"/>
    <circle cx="52" cy="118" r="14" fill="#1c1d21"/><circle cx="92" cy="118" r="14" fill="#1c1d21"/><circle cx="132" cy="118" r="14" fill="#1c1d21"/><circle cx="172" cy="118" r="14" fill="#1c1d21"/></g>
    <g fill="#9aa3ad"><circle cx="52" cy="118" r="5"/><circle cx="92" cy="118" r="5"/><circle cx="132" cy="118" r="5"/><circle cx="172" cy="118" r="5"/></g>
    <path d="M62 52v-14M84 52v-18" stroke="#3a3d44" stroke-width="5"/><circle cx="84" cy="26" r="7" fill="#8a8a8e" opacity=".7"/><circle cx="92" cy="16" r="9" fill="#8a8a8e" opacity=".5"/></svg>`;
  const ART_ZED = `<svg class="mc-art zart" viewBox="0 0 220 160" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
<defs><radialGradient id="mcZMoon" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#f4f7d0"/><stop offset=".7" stop-color="#d9ff9a" stop-opacity=".45"/><stop offset="1" stop-color="#b6ff6a" stop-opacity="0"/></radialGradient></defs>
<circle class="zm" cx="166" cy="40" r="44" fill="url(#mcZMoon)"/><circle cx="166" cy="40" r="24" fill="#eef3c2" stroke="#14161c" stroke-width="3"/><circle cx="158" cy="34" r="5" fill="#cfd7a0"/><circle cx="174" cy="48" r="3.5" fill="#cfd7a0"/><circle cx="172" cy="30" r="2.5" fill="#cfd7a0"/>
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
.wc-mode.city{background:radial-gradient(circle at 46% 36%,rgba(255,190,90,.38),transparent 42%),linear-gradient(172deg,#2a1d24 0%,#5a2e22 40%,#a3541e 78%,#d8862a 100%)}
.wc-mode .mc-art{position:absolute;right:0;bottom:0;height:100%;width:auto;max-width:78%;z-index:-1;pointer-events:none}
.wc-mode::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none}
.wc-mode.city::before{background:linear-gradient(90deg,rgba(42,22,20,.62) 12%,rgba(42,22,20,0) 52%)}
.wc-mode.city .mc-art{max-width:100%;width:100%}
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
.wc-mode.zed{background:radial-gradient(circle at 80% 26%,rgba(200,255,140,.32),transparent 38%),linear-gradient(172deg,#0f1424 0%,#18233a 38%,#1e3a24 72%,#2f6420 100%);animation:uIn .35s cubic-bezier(.2,.9,.3,1) .06s backwards,zGlow 3.2s ease-in-out infinite}
@keyframes zGlow{50%{box-shadow:var(--u-sh3),0 0 28px 2px rgba(155,255,80,.35)}}
.wc-mode.zed::before{background:linear-gradient(90deg,rgba(15,20,36,.55) 10%,rgba(15,20,36,0) 46%)}
.wc-mode.zed .mc-art{max-width:100%}
.wc-mode.zed .mc-t{position:relative;justify-self:start;color:#c6ff4a;font-family:'Lilita One','Arial Black',sans-serif;letter-spacing:.01em;text-shadow:0 0 14px rgba(170,255,70,.75),0 4px 0 #234d12}
.wc-mode.zed .mc-t:after{content:'';position:absolute;left:30%;top:93%;width:7px;height:9px;background:#9be15d;border:3px solid #14161c;border-top:0;border-radius:0 0 6px 6px;transform-origin:top;animation:zSlime 2.6s ease-in infinite}
@keyframes zSlime{0%{transform:scaleY(.3)}70%{transform:scaleY(1.6)}100%{transform:scaleY(.3)}}
.wc-mode.zed .mc-s{color:#d9ffb0;margin-top:8px}
.wc-mode.zed .mc-play{grid-column:1;justify-self:start;margin-top:8px;background:#c6ff4a;box-shadow:var(--u-sh2),0 0 16px rgba(198,255,74,.7),inset 0 -4px 0 rgba(0,0,0,.14)}
.wc-mode.zed .zhand{transform-box:fill-box;transform-origin:50% 100%;animation:zRise 3.4s ease-in-out infinite}
@keyframes zRise{0%,100%{transform:translateY(10px) rotate(-4deg)}45%{transform:translateY(-10px) rotate(5deg)}60%{transform:translateY(-7px) rotate(-6deg)}}
.wc-mode.zed .zf{transform-box:fill-box;transform-origin:50% 100%;animation:zClaw 1.3s ease-in-out infinite alternate}
.wc-mode.zed .f1{animation-delay:-.2s}.wc-mode.zed .f2{animation-delay:-.7s;animation-duration:1.1s}.wc-mode.zed .f3{animation-delay:-.4s;animation-duration:1.5s}.wc-mode.zed .f4{animation-delay:-1s}.wc-mode.zed .f5{transform-origin:100% 100%;animation-duration:1.7s}
@keyframes zClaw{0%{transform:rotate(-7deg)}55%{transform:rotate(4deg)}70%{transform:rotate(9deg) scaleY(.92)}100%{transform:rotate(-2deg)}}
.wc-mode.zed .zblood{animation:zDrip 2.2s ease-in infinite}
@keyframes zDrip{0%{stroke-dasharray:0 30}80%,100%{stroke-dasharray:30 0}}
.wc-mode.zed:hover .zf{animation-duration:.45s}.wc-mode.zed:hover .zhand,.wc-mode.zed:focus-visible .zhand{animation-duration:1.1s}
.wc-mode.zed .zbat{animation:zFly 7s linear infinite}
.wc-mode.zed .zbat path{transform-box:fill-box;transform-origin:center;animation:zFlap .22s ease-in-out infinite alternate}
.wc-mode.zed .b2{animation-duration:9.5s;animation-delay:-4s}
@keyframes zFly{0%{transform:translate(230px,30px) scale(.9)}25%{transform:translate(160px,14px) scale(.9)}50%{transform:translate(100px,40px) scale(.9)}75%{transform:translate(40px,18px) scale(.9)}100%{transform:translate(-30px,34px) scale(.9)}}
@keyframes zFlap{to{transform:scaleY(.35)}}
.wc-mode.zed .zeye{animation:zBlink 4s steps(1) infinite}.wc-mode.zed .e2{animation-delay:-2.3s}
@keyframes zBlink{0%,46%,54%,100%{opacity:1}48%,52%{opacity:0}}
.wc-mode.zed .zm{animation:zMoon 5s ease-in-out infinite}
@keyframes zMoon{50%{opacity:.6}}
.zfog{position:absolute;left:-50%;bottom:-8px;width:200%;height:46%;z-index:-1;pointer-events:none;background:radial-gradient(ellipse at 20% 70%,rgba(190,230,200,.3),transparent 45%),radial-gradient(ellipse at 60% 80%,rgba(190,230,200,.24),transparent 42%),radial-gradient(ellipse at 90% 65%,rgba(190,230,200,.28),transparent 40%);animation:zFog 14s linear infinite}
.zfog.f2{bottom:-18px;opacity:.7;animation-duration:22s;animation-direction:reverse}
@keyframes zFog{from{transform:translateX(0)}to{transform:translateX(25%)}}
@media (prefers-reduced-motion:reduce){.wc-mode.zed *,.wc-mode.zed,.wc-mode.zed .mc-t:after{animation:none!important}}
.wc-mode.dh{background:radial-gradient(circle at 78% 30%,rgba(255,190,90,.38),transparent 42%),linear-gradient(172deg,#2a1d24 0%,#5a2e22 40%,#a3541e 78%,#d8862a 100%);animation:uIn .35s cubic-bezier(.2,.9,.3,1) .12s backwards}
.wc-mode.dh::before{background:linear-gradient(90deg,rgba(42,22,20,.6) 12%,rgba(42,22,20,0) 50%)}
.wc-mode.dh .mc-art{max-width:100%;display:flex;align-items:flex-end;justify-content:flex-end}
.wc-mode.dh .mc-art img,.wc-mode.dh .mc-art svg{height:100%;width:auto;max-width:100%;object-fit:contain;object-position:right bottom}
.wc-mode.dh .mc-t{color:#ffb347}
.wc-mode.dh .mc-s{color:#ffe0b8}
.wc-mode.dh .mc-play,.wc-mode.city .mc-play{background:linear-gradient(#ffc56a,#ff962e 50%,#e0701a)!important}
.wc-mode.dh .mc-art{width:100%}.wc-mode.dh .mc-art img{width:100%;max-width:none;object-fit:cover;object-position:center}
@keyframes dhCard{50%{transform:translateY(-2px) rotate(-.4deg)}}
@media (prefers-reduced-motion:reduce){.wc-mode.dh .mc-art img{animation:none}}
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
@media (min-width:700px) and (orientation:portrait){.wc-menu{width:min(600px,100%);margin-left:auto;margin-right:auto}}
@media (min-width:700px) and (orientation:landscape){.wc-modes{flex-direction:row;max-height:300px}.wc-mode{min-height:clamp(150px,24vh,210px);max-height:none}.wc-mode .mc-art{max-width:70%}.mc-t{font-size:clamp(30px,5vh,42px)}}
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
/* the home screen in 3D (86d-home3d.js): toon-rendered pictures, and panels, buttons and titles with real depth */
.h3{display:contents}
.h3i{display:block;pointer-events:none;-webkit-user-drag:none;user-select:none;-webkit-user-select:none}
.wc-mode canvas.mc-art,.wc-mode img.mc-art{object-fit:contain;object-position:right bottom}
.wh-b .ic{display:grid;place-items:center;line-height:0}
.wh-b .h3i.tile{height:clamp(40px,6.4vh,58px);width:auto;margin:-8px 0 -6px;filter:drop-shadow(0 5px 3px rgba(0,0,0,.4))}
.h-gear .h3i.gear{width:34px;height:34px;filter:drop-shadow(0 2px 1px rgba(0,0,0,.4))}
.wp-bar .u-cash .h3i.coin{width:30px;height:30px;margin:-4px -1px -4px -3px;filter:drop-shadow(0 2px 1px rgba(0,0,0,.45))}
.hq-home .ha .h3i.hq{width:100%;height:100%;object-fit:contain;transform:scale(1.12) translateY(1px)}
.wc-car .h3i.car{width:128%;height:auto;margin:0 0 -8% -14%;filter:drop-shadow(0 6px 3px rgba(0,0,0,.35))}
.wc-mode.zed .zbat image{transform-box:fill-box;transform-origin:center;animation:zFlap .22s ease-in-out infinite alternate}
.wc-logo{filter:drop-shadow(0 2px 0 #4a1c08) drop-shadow(0 2px 0 #34130a) drop-shadow(0 2px 0 #220c05) drop-shadow(0 2px 0 #14161c) drop-shadow(0 10px 10px rgba(0,0,0,.55));will-change:transform}
.wc-title:not(.intro) .wc-logo{animation:wcLogo3d 7s ease-in-out infinite}
@keyframes wcLogo3d{0%,100%{transform:perspective(800px) rotateX(9deg) rotateY(-7deg)}50%{transform:perspective(800px) rotateX(6deg) rotateY(7deg) translateY(-3px)}}
.wc-mode{box-shadow:0 8px 0 #07080a,0 16px 26px rgba(0,0,0,.45),inset 0 3px 0 rgba(255,255,255,.2),inset 0 -7px 0 rgba(0,0,0,.28)}
@keyframes zGlow{0%,100%{box-shadow:0 8px 0 #07080a,0 16px 26px rgba(0,0,0,.45),inset 0 3px 0 rgba(255,255,255,.16),inset 0 -7px 0 rgba(0,0,0,.28)}50%{box-shadow:0 8px 0 #07080a,0 16px 26px rgba(0,0,0,.45),inset 0 3px 0 rgba(255,255,255,.16),inset 0 -7px 0 rgba(0,0,0,.28),0 0 28px 2px rgba(155,255,80,.35)}}
.wp-bar,.wh-b,.h-gear,.hq-home{box-shadow:0 6px 0 #07080a,0 11px 18px rgba(0,0,0,.42),inset 0 2px 0 rgba(255,255,255,.13),inset 0 -5px 0 rgba(0,0,0,.3)!important}
.wh-b,.h-gear{background:linear-gradient(#363c4a,#22262f 60%,#1c1f27)}
.wp-bar{background:linear-gradient(#232731,#16181e)}
.wh-b:active,.h-gear:active{transform:translateY(4px)!important;box-shadow:0 2px 0 #07080a,inset 0 2px 0 rgba(255,255,255,.13),inset 0 -3px 0 rgba(0,0,0,.3)!important}
.wh-b .lb{-webkit-text-stroke:3px var(--u-ink);paint-order:stroke fill;text-shadow:0 2px 0 var(--u-ink),0 3px 0 var(--u-ink),0 5px 4px rgba(0,0,0,.5)}
.mc-t{text-shadow:0 1px 0 #14161c,0 2px 0 #14161c,0 3px 0 #14161c,0 4px 0 #14161c,0 5px 0 #14161c,0 6px 0 #14161c,0 10px 10px rgba(0,0,0,.55)}
.wc-mode.zed .mc-t{text-shadow:0 0 14px rgba(170,255,70,.75),0 1px 0 #2f6a18,0 2px 0 #2a5e15,0 3px 0 #234d12,0 4px 0 #1d4210,0 5px 0 #14161c,0 6px 0 #14161c,0 10px 10px rgba(0,0,0,.55)}
.mc-play{background:linear-gradient(#ffe27a,#ffc531 45%,#f0a812);box-shadow:0 6px 0 var(--u-ink),0 10px 14px rgba(0,0,0,.4),inset 0 3px 0 rgba(255,255,255,.55),inset 0 -5px 0 rgba(0,0,0,.18)!important}
.wc-mode.zed .mc-play{background:linear-gradient(#e2ff9a,#c6ff4a 45%,#9fe02a);box-shadow:0 6px 0 var(--u-ink),0 0 16px rgba(198,255,74,.7),inset 0 3px 0 rgba(255,255,255,.6),inset 0 -5px 0 rgba(0,0,0,.16)!important}
.mc-play:active{transform:translateY(4px)!important;box-shadow:0 2px 0 var(--u-ink)!important}
.hq-home .hg{background:linear-gradient(#ffe27a,#ffc531 50%,#f0a812);box-shadow:0 4px 0 var(--u-ink),inset 0 2px 0 rgba(255,255,255,.55),inset 0 -3px 0 rgba(0,0,0,.18)}
.wp-ring b{-webkit-text-stroke:3px var(--u-ink);paint-order:stroke fill;text-shadow:0 2px 0 var(--u-ink),0 3px 0 var(--u-ink)}
.mc-chip{box-shadow:0 3px 0 var(--u-ink),inset 0 1px 0 rgba(255,255,255,.18)}
@media (orientation:landscape) and (max-height:560px){.wh-b .h3i.tile{height:32px;margin:-4px 0}}
`;
