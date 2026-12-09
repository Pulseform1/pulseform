  /* ================= the loading screen ================= */
  // Shown the moment the page opens, over everything, until the 3D city has drawn its first frames: a dusk view of the
  // abandoned town (CSS and inline SVG only, no canvas loop), the logo, and a road-marking progress bar.
  // The bar shows REAL progress only (LOAD.p, 0..1): the three.js download as it streams in (0-70%, see bootGfx in
  // 75-gfx.js), building the city (70-85%), then the first rendered frames (85-100%, LOAD.frames counted in GAME.draw).
  // It eases toward LOAD.p but never ahead of it, and stays up for at least LOAD.min ms (6.5 s) from the page opening. GAME.load is LOAD (for tests).
  const LOAD = { el: null, t0: performance.now(), min: 6500, p: 0, frames: 0, need: 6, done: false, m: { start: Math.round(performance.now()) } };   // m: load timings (ms since the page opened), for the dev dashboard
  GAME.load = LOAD;
  (function loadingScreen() {
    if (!document.body || document.getElementById('wcLoad')) return;
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const O = '#14161c';
    // a building: wall, ledge, windows (dark, boarded or dimly lit), vines from the roof, sometimes a torn awning
    const bld = (x, w, h, c, o = {}) => {
      const top = 500 - h; let s = `<rect x="${x}" y="${top}" width="${w}" height="${h + 6}" fill="${c}" stroke="${O}" stroke-width="5"/><rect x="${x - 6}" y="${top - 10}" width="${w + 12}" height="12" fill="${c}" stroke="${O}" stroke-width="5"/>`;
      if (o.tank) s += `<path d="M${x + w * .6} ${top - 10}v-24m26 24v-24" stroke="${O}" stroke-width="4"/><rect x="${x + w * .6 - 6}" y="${top - 62}" width="38" height="34" rx="4" fill="#5a4a48" stroke="${O}" stroke-width="4"/><path d="M${x + w * .6 - 10} ${top - 62}l23-14 23 14z" fill="#4a3b3c" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>`;
      const cols = Math.max(1, Math.floor((w - 16) / 30)), gx = (w - cols * 30 + 14) / 2;
      for (let y = top + 22; y < 500 - (o.shop ? 100 : 40); y += 38) for (let i = 0; i < cols; i++) {
        const r = rnd(), wx = x + gx + i * 30;
        s += `<rect x="${wx}" y="${y}" width="16" height="22" fill="${r < .1 ? '#e2a25c' : r < .22 ? '#7d6248' : '#2a2431'}" stroke="${O}" stroke-width="3"${r < .1 ? ` class="wl-lit" style="animation-delay:-${(r * 90).toFixed(1)}s"` : ''}/>`;
        if (r >= .1 && r < .22) s += `<path d="M${wx} ${y + 7}h16M${wx} ${y + 15}h16" stroke="${O}" stroke-width="2"/>`;
      }
      if (o.shop) s += `<rect x="${x + 12}" y="428" width="${w - 24}" height="72" fill="#211c27" stroke="${O}" stroke-width="4"/><path d="M${x + 26} 440l22 30 -8 22M${x + w - 40} 436l-14 26" stroke="#4b4456" stroke-width="2" fill="none"/><path d="M${x + 6} 400h${w - 12}l-10 26h-${w - 32}z" fill="#7a4044" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><path d="M${x + 30} 400l-6 26M${x + 60} 400l-6 26M${x + 90} 400l-6 26" stroke="#5c2f34" stroke-width="7"/>`;
      for (const vx of o.vines || []) {   // a vine hanging from the roof, with leaves
        const L = h * (.35 + rnd() * .45); let d = `M${x + vx} ${top}`, lv = '';
        for (let y = 0; y < L; y += 26) { const sw = (y / 26 % 2 ? 7 : -7); d += ` q${sw} 13 0 26`; lv += `<ellipse cx="${x + vx + sw * .9}" cy="${top + y + 12}" rx="7" ry="4.5" transform="rotate(${sw * 4} ${x + vx + sw * .9} ${top + y + 12})"/>`; }
        s += `<path d="${d}" fill="none" stroke="${O}" stroke-width="6"/><path d="${d}" fill="none" stroke="#3f6a35" stroke-width="3"/><g fill="#5d8f43" stroke="${O}" stroke-width="2">${lv}</g>`;
      }
      if (o.bush) for (let i = 0; i < 5; i++) s += `<circle cx="${x + o.bush + i * 11 - 22}" cy="${top - 12 - (i % 2) * 6}" r="${9 + (i % 3) * 2}" fill="${i % 2 ? '#4f7f3b' : '#5d8f43'}" stroke="${O}" stroke-width="3"/>`;
      return s;
    };
    const shade = id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#1a0f24" stop-opacity="0"/><stop offset="1" stop-color="#0c0812" stop-opacity=".55"/></linearGradient></defs>`;
    const cluster = (id, b) => `<svg class="wl-cl wl-${id}" viewBox="0 0 560 500" preserveAspectRatio="xMidYMax meet">${shade('wlg' + id)}<g>${b}</g><rect width="560" height="500" fill="url(#wlg${id})"/></svg>`;
    const left = cluster('a', bld(-10, 130, 400, '#5e5a69', { vines: [30, 96] }) + bld(124, 118, 300, '#6d5f5b', { tank: 1, bush: 30 }) + bld(246, 150, 440, '#4f5961', { vines: [128] }) + bld(400, 160, 230, '#685e6f', { shop: 1, vines: [20, 140], bush: 120 }));
    const right = cluster('b', bld(-10, 150, 250, '#62596a', { shop: 1, vines: [28], bush: 40 }) + bld(144, 140, 410, '#566069', { vines: [24, 110] }) + bld(288, 120, 310, '#6f625c', { tank: 1, bush: 80 }) + bld(412, 160, 380, '#5b5766', { vines: [60] }));
    // the far skyline, hazy, a few windows still lit
    let sky = '', skw = '';
    for (let x = 0, i = 0; x < 1600; i++) {
      const w = 34 + rnd() * 50, back = i % 2, h = back ? 70 + rnd() * 120 : 36 + rnd() * 130;
      sky += back ? `<rect x="${x}" y="${260 - h - 26}" width="${w}" height="${h + 26}" fill="#6b3f62"/>` : `<rect x="${x}" y="${260 - h}" width="${w}" height="${h}" fill="#3e2a4a"/>`;
      if (!back && rnd() < .4) sky += `<rect x="${x + w / 2 - 1.5}" y="${260 - h - 22}" width="3" height="22" fill="#3e2a4a"/>`;
      if (!back) for (let k = 0; k < 3; k++) if (rnd() < .5) skw += `<rect x="${(x + 5 + rnd() * (w - 12)).toFixed(0)}" y="${(260 - h + 10 + rnd() * (h - 20)).toFixed(0)}" width="4" height="5"/>`;
      x += back ? w * .45 : w + 4;
    }
    sky += `<path d="M1180 260V120l14-30 10 22 8-40 12 30v158z" fill="#3e2a4a"/><path d="M420 260V96h6v164zM426 100h120v6H426zM530 106v40" stroke="#3e2a4a" stroke-width="5" fill="#3e2a4a"/>`;
    const zed = (k, flip) => `<i class="wl-z" style="--d:${46 + k * 11}s;animation-delay:-${k * 13}s;bottom:calc(var(--st) + ${3.6 + k % 3 * 1.1}vh);height:${5.4 - k % 3 * 1.2}vh;${flip ? 'animation-name:wlWalkB' : ''}"><svg viewBox="0 0 40 80" style="${flip ? 'transform:scaleX(-1)' : ''}"><g class="wl-zb" style="animation-delay:-${k * .37}s"><circle cx="21" cy="12" r="8"/><path d="M14 22q10-6 16 2l3 26-5 2 2 26h-7l-3-22-4 22H9l2-28-3-2z"/><path d="M26 26l14 8-2 4-13-5zM22 30l15 11-2 4-15-9z"/></g></svg></i>`;
    const lamp = (pos, k) => `<i class="wl-lamp" style="${pos};--f:${k}"><svg viewBox="0 0 80 300"><path class="wl-beam" d="M50 44L8 296h84z" fill="url(#wlBeam)"/><defs><linearGradient id="wlBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd59a" stop-opacity=".42"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></linearGradient></defs><path d="M14 300V40q0-26 26-26h12" fill="none" stroke="${O}" stroke-width="9"/><path d="M14 300V40q0-26 26-26h12" fill="none" stroke="#3b3a44" stroke-width="4"/><path d="M38 30h30l-6 14H44z" fill="#2c2b33" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><rect class="wl-bulb" x="45" y="43" width="16" height="5" rx="2" fill="#ffe3a8"/><rect x="6" y="284" width="16" height="16" fill="#2c2b33" stroke="${O}" stroke-width="4"/></svg></i>`;
    const car = `<svg class="wl-car wl-c1" viewBox="0 0 220 96"><path d="M10 66q-2-20 20-22l34-4 26-24q6-5 16-5h46q12 0 18 9l18 22q24 3 26 18v14q0 6-6 6H16q-6 0-6-6z" fill="#4f6a68" stroke="${O}" stroke-width="6" stroke-linejoin="round"/><path d="M76 42l22-22q4-3 9-3h18v25zM135 42V17h18q9 0 13 6l14 19z" fill="#2a2633" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><path d="M104 22l10 10-6 8M148 22l6 12" stroke="#6d6680" stroke-width="2" fill="none"/><path d="M30 52q18-4 30 4M160 58q10-6 22 0" stroke="#8a5536" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M40 44q-6-14 6-24 6 10 2 22M178 46q4-12 16-12-2 10-10 14" fill="#5d8f43" stroke="${O}" stroke-width="3"/><ellipse cx="54" cy="84" rx="19" ry="12" fill="${O}"/><circle cx="168" cy="80" r="17" fill="${O}"/><circle cx="168" cy="80" r="7" fill="#7d8290"/><circle cx="54" cy="83" r="6" fill="#7d8290"/><circle cx="206" cy="58" r="4" fill="#3a3640" stroke="${O}" stroke-width="2"/></svg>`;
    const van = `<svg class="wl-car wl-c2" viewBox="0 0 230 110"><g transform="rotate(-5 115 80)"><path d="M14 90V34q0-14 14-14h118q10 0 16 8l28 30q26 4 28 22v10q0 6-6 6H20q-6 0-6-6z" fill="#8a7a5c" stroke="${O}" stroke-width="6" stroke-linejoin="round"/><path d="M150 32l24 28h-34V32z" fill="#2a2633" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><path d="M28 34h104v36H28z" fill="#7a6b50" stroke="${O}" stroke-width="3"/><path d="M40 70l20-30M74 70l14-22M196 76l14-6" stroke="#5a4c38" stroke-width="5"/><path d="M14 46q20 6 26-8 4 22 22 18" fill="none" stroke="#3f6a35" stroke-width="5"/><circle cx="58" cy="94" r="17" fill="${O}"/><circle cx="58" cy="94" r="7" fill="#7d8290"/><circle cx="182" cy="94" r="17" fill="${O}"/><circle cx="182" cy="94" r="7" fill="#7d8290"/></g></svg>`;
    const cone = `<svg class="wl-cone" viewBox="0 0 40 46"><path d="M14 4h12l8 34H6z" fill="#d8692e" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><path d="M11 20h18" stroke="#e8e0d0" stroke-width="5"/><rect x="2" y="37" width="36" height="7" rx="2" fill="#2c2b33" stroke="${O}" stroke-width="3"/></svg>`;
    const vineSign = `<svg class="wl-sv" viewBox="0 0 60 90"><path d="M8 4q20 10 14 30t10 34q6 10 2 20" fill="none" stroke="${O}" stroke-width="6"/><path d="M8 4q20 10 14 30t10 34q6 10 2 20" fill="none" stroke="#3f6a35" stroke-width="3"/><g fill="#5d8f43" stroke="${O}" stroke-width="2"><ellipse cx="28" cy="16" rx="8" ry="5" transform="rotate(30 28 16)"/><ellipse cx="14" cy="38" rx="8" ry="5" transform="rotate(-30 14 38)"/><ellipse cx="38" cy="58" rx="8" ry="5" transform="rotate(25 38 58)"/><ellipse cx="26" cy="80" rx="7" ry="4.5" transform="rotate(-20 26 80)"/></g></svg>`;
    const css = `
#wcLoad{--st:max(29vh,118px);--bh:max(40vh,23vw);position:fixed;inset:0;z-index:2147483000;overflow:hidden;background:#0d0a14;color:#fff;font-family:'Lilita One','Arial Black',sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overscroll-behavior:none;transition:opacity .55s ease .1s}
#wcLoad *{box-sizing:border-box}#wcLoad i{display:block;position:absolute}
#wcLoad .wl-scene{position:absolute;inset:0;background:linear-gradient(180deg,#140c26 0%,#2b1742 24%,#5a2452 44%,#9a3f52 58%,#d26a48 calc(100% - var(--st) - 8vh),#e9945a calc(100% - var(--st) - 3vh));transition:filter .5s ease}
#wcLoad .wl-sun{left:50%;bottom:calc(var(--st) + 3vh);width:min(56vmin,420px);aspect-ratio:1;margin-left:min(-28vmin,-210px);border-radius:50%;background:radial-gradient(circle,#ffc27a 0 44%,rgba(255,170,100,.35) 45%,rgba(255,140,90,0) 70%);transform:translateY(46%)}
#wcLoad .wl-cloud{height:3.2vh;background:radial-gradient(closest-side,rgba(222,118,138,.42),rgba(222,118,138,0));animation:wlDrift 70s linear infinite alternate}
@keyframes wlDrift{from{transform:translateX(-8vw)}to{transform:translateX(8vw)}}
#wcLoad .wl-sky{left:-4%;width:108%;bottom:calc(var(--st) + 6vh);height:max(24vh,15vw);animation:wlDrift 90s ease-in-out infinite alternate}
#wcLoad .wl-sky svg,#wcLoad .wl-cl,#wcLoad .wl-lamp svg,#wcLoad .wl-z svg{display:block;width:100%;height:100%}
#wcLoad .wl-lit{animation:wlLit 9s steps(1) infinite}@keyframes wlLit{0%,100%{opacity:1}47%{opacity:.25}50%{opacity:1}83%{opacity:.5}}
#wcLoad .wl-far{left:0;right:0;bottom:var(--st);height:calc(6vh + 2px);background:linear-gradient(180deg,#5a3550,#2a1d33)}
#wcLoad .wl-z{left:0;aspect-ratio:1/2;color:#1f1527;fill:currentColor;animation:wlWalk var(--d) linear infinite}
@keyframes wlWalk{from{transform:translateX(-10vw)}to{transform:translateX(110vw)}}@keyframes wlWalkB{from{transform:translateX(110vw)}to{transform:translateX(-10vw)}}
#wcLoad .wl-zb{transform-origin:50% 100%;animation:wlSham 1.5s ease-in-out infinite}
@keyframes wlSham{0%,100%{transform:rotate(-5deg) translateY(0)}50%{transform:rotate(4deg) translateY(-3%)}}
#wcLoad .wl-fog{left:-30%;width:160%;bottom:calc(var(--st) - 2vh);height:16vh;background:radial-gradient(40% 50% at 25% 60%,rgba(196,170,205,.32),transparent 70%),radial-gradient(35% 45% at 70% 55%,rgba(196,170,205,.26),transparent 70%);animation:wlFog 26s ease-in-out infinite alternate;pointer-events:none}
#wcLoad .wl-fog.f2{bottom:-2vh;height:22vh;opacity:.6;animation-duration:34s;animation-direction:alternate-reverse}
@keyframes wlFog{from{transform:translateX(-7%)}to{transform:translateX(7%)}}
#wcLoad .wl-cl{position:absolute;bottom:calc(var(--st) + 1.8vh);height:var(--bh);width:calc(var(--bh)*1.12)}
#wcLoad .wl-a{left:min(0px,50vw - 9vw - var(--bh)*1.12)}#wcLoad .wl-b{right:min(0px,50vw - 9vw - var(--bh)*1.12)}
#wcLoad .wl-walk{left:0;right:0;bottom:var(--st);height:2vh;background:#3d3846;border-top:3px solid ${O};box-shadow:inset 0 -3px 0 #6f6a74}
#wcLoad .wl-road0{left:0;right:0;bottom:0;height:var(--st);background:linear-gradient(180deg,#2c2932,#16141b 70%)}
#wcLoad .wl-road0:before{content:'';position:absolute;left:0;right:0;top:3vh;height:5px;background:repeating-linear-gradient(90deg,rgba(255,210,63,.13) 0 46px,transparent 46px 84px)}
#wcLoad .wl-lamp{bottom:calc(var(--st) + 1vh);height:calc(var(--bh)*.78);aspect-ratio:80/300}
#wcLoad .wl-lamp .wl-beam,#wcLoad .wl-lamp .wl-bulb{animation:wlFlick calc(5s + var(--f)*2.3s) steps(1) infinite}
@keyframes wlFlick{0%,100%{opacity:1}61%{opacity:.15}63%{opacity:1}66%{opacity:.3}68%{opacity:1}90%{opacity:.6}}
#wcLoad .wl-car{position:absolute;width:min(38vw,26vh,250px);bottom:calc(var(--st) - 6.5vh)}
#wcLoad .wl-c1{left:2vw}#wcLoad .wl-c2{right:1vw;width:min(40vw,27vh,262px);bottom:calc(var(--st) - 7.5vh)}
#wcLoad .wl-cone{position:absolute;width:min(6vw,4.4vh);left:calc(2vw + min(38vw,26vh,250px));bottom:calc(var(--st) - 5vh)}
#wcLoad .wl-vig{inset:0;background:linear-gradient(180deg,transparent 62%,rgba(8,5,12,.5)),radial-gradient(130% 90% at 50% 42%,transparent 55%,rgba(6,3,12,.7))}
#wcLoad .wl-logo{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top) + max(7vh,14px));display:flex;flex-direction:column;align-items:center;text-align:center;transition:transform .5s cubic-bezier(.3,0,.2,1),opacity .4s ease;animation:wlIn .9s cubic-bezier(.2,1.3,.4,1) backwards}
@keyframes wlIn{from{opacity:0;transform:scale(1.25)}}
#wcLoad .wl-lg{position:relative;display:flex;flex-direction:column;align-items:center;transform:rotate(-2.5deg)}
#wcLoad .wl-t1{font-size:min(16vw,12vh,120px);line-height:.92;color:#ff3b3b;letter-spacing:.01em;-webkit-text-stroke:.11em ${O};paint-order:stroke fill;text-shadow:0 .065em 0 #8d0f1a,0 .11em 0 rgba(0,0,0,.45)}
#wcLoad .wl-sign{position:relative;margin-top:.1em;width:100%;display:flex;justify-content:center;padding:.16em 0 .2em;font-size:min(8vw,6vh,60px);line-height:1;background:#2b2e36;border:.09em solid ${O};border-radius:.22em;box-shadow:0 .13em 0 rgba(0,0,0,.45)}
#wcLoad .wl-sign:before{content:'';position:absolute;left:.25em;right:.25em;top:50%;height:.09em;margin-top:-.045em;background:repeating-linear-gradient(90deg,#ffd23f 0 .5em,transparent .5em .9em);opacity:.55}
#wcLoad .wl-sign span{position:relative;color:#ffd23f;letter-spacing:.3em;margin-right:-.3em;-webkit-text-stroke:.16em ${O};paint-order:stroke fill;text-shadow:0 .09em 0 #b37400}
#wcLoad .wl-sv{position:absolute;left:-.42em;top:-.62em;width:.9em}#wcLoad .wl-sv.r{left:auto;right:-.3em;top:-.3em;width:.7em;transform:scaleX(-1) rotate(-20deg)}
#wcLoad .wl-tag{margin-top:max(1.6vh,8px);font:800 clamp(10px,1.7vh,14px) Nunito,system-ui,sans-serif;letter-spacing:.34em;color:#e8c9b8;text-shadow:0 2px 0 rgba(0,0,0,.6);padding-left:.34em}
#wcLoad .wl-ui{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + max(2.4vh,12px));width:min(calc(100vw - 32px - env(safe-area-inset-left) - env(safe-area-inset-right)),520px);transform:translateX(-50%);transition:opacity .3s ease}
#wcLoad .wl-row{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:6px;padding:0 2px}
#wcLoad .wl-msg{font:900 clamp(11px,1.8vh,14px) Nunito,system-ui,sans-serif;letter-spacing:.16em;color:#d9cfc4;text-transform:uppercase;text-shadow:0 2px 0 #000}
#wcLoad .wl-pct{font-size:clamp(22px,3.8vh,32px);line-height:1;color:#ffd23f;-webkit-text-stroke:5px ${O};paint-order:stroke fill;font-variant-numeric:tabular-nums}#wcLoad .wl-pct small{font-size:.6em}
#wcLoad .wl-bar{position:relative;height:clamp(28px,4.4vh,38px);border:3px solid ${O};border-radius:8px;overflow:hidden;background:radial-gradient(circle at 30% 40%,rgba(255,255,255,.05) 1px,transparent 1.5px) 0 0/7px 7px,radial-gradient(circle at 70% 70%,rgba(0,0,0,.35) 1px,transparent 1.5px) 0 0/5px 5px,linear-gradient(180deg,#34323a 0 28%,#25232b 28%,#1c1a21);box-shadow:0 4px 0 rgba(0,0,0,.45)}
#wcLoad .wl-bar:before{content:'';position:absolute;left:0;right:0;top:0;height:28%;background:repeating-linear-gradient(90deg,#b8b3aa 0 30px,${O} 30px 32px,#99948c 32px 62px,${O} 62px 64px);border-bottom:2px solid ${O}}
#wcLoad .wl-line,#wcLoad .wl-paint{position:absolute;left:10px;top:calc(28% + 2px);bottom:0;right:10px}
#wcLoad .wl-line:before,#wcLoad .wl-paint:before{content:'';position:absolute;left:0;width:calc(100vw);max-width:500px;top:50%;height:6px;margin-top:-3px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 24px,transparent 24px 40px)}
#wcLoad .wl-paint{right:auto;width:0;overflow:hidden}
#wcLoad .wl-paint:before{background:repeating-linear-gradient(90deg,#ffd23f 0 24px,transparent 24px 40px);box-shadow:none;border-radius:1px}
#wcLoad .wl-head{position:absolute;top:calc(28% + 2px);bottom:0;left:10px;width:0}
#wcLoad .wl-head:before{content:'';position:absolute;left:-5px;top:50%;width:10px;height:10px;margin-top:-5px;border-radius:50%;background:#ffe27a;border:2px solid ${O};animation:wlPulse 1s ease-in-out infinite}
@keyframes wlPulse{50%{transform:scale(.7)}}
#wcLoad .wl-tip{display:flex;align-items:center;gap:10px;margin-top:10px;min-height:44px;padding:7px 12px;border-radius:12px;background:rgba(12,9,18,.78);border:2px solid rgba(255,255,255,.09);font:700 clamp(12px,1.9vh,15px)/1.3 Nunito,system-ui,sans-serif;color:#ddd5cb}
#wcLoad .wl-tip b{flex:none;font:400 13px 'Lilita One',sans-serif;letter-spacing:.08em;color:${O};background:#ffd23f;border:2px solid ${O};border-radius:6px;padding:2px 7px 1px}
#wcLoad .wl-tt{transition:opacity .35s ease}
#wcLoad .wl-err{text-align:center;font:800 15px Nunito,system-ui,sans-serif;color:#f1e6da;text-shadow:0 2px 0 #000;padding:12px;border-radius:12px;background:rgba(12,9,18,.84);border:2px solid rgba(255,255,255,.1)}
#wcLoad .wl-err button{display:block;margin:12px auto 0;font:400 20px 'Lilita One',sans-serif;padding:10px 26px;border-radius:12px;border:4px solid ${O};background:#ffd23f;color:${O};box-shadow:0 4px 0 ${O};cursor:pointer}
#wcLoad.wl-out{opacity:0;pointer-events:none}#wcLoad.wl-out .wl-scene{filter:brightness(.35)}#wcLoad.wl-out .wl-logo{transform:scale(1.14);opacity:0}#wcLoad.wl-out .wl-ui{opacity:0}
@media (min-aspect-ratio:7/5){#wcLoad{--st:max(27vh,100px)}#wcLoad .wl-logo{top:calc(env(safe-area-inset-top) + max(4vh,10px))}#wcLoad .wl-t1{font-size:min(13vh,10vw,120px)}#wcLoad .wl-sign{font-size:min(6.4vh,5vw,60px)}#wcLoad .wl-tip{min-height:0}}
@media (prefers-reduced-motion:reduce){#wcLoad *{animation:none!important}}`;
    const el = document.createElement('div'); el.id = 'wcLoad'; el.setAttribute('role', 'progressbar'); el.setAttribute('aria-label', 'Loading Dead End Blvd');
    el.innerHTML = `<style>${css}</style><div class="wl-scene"><i class="wl-sun"></i><i class="wl-cloud" style="left:8%;width:42%;top:22%"></i><i class="wl-cloud" style="left:46%;width:48%;top:31%;animation-duration:90s;animation-direction:alternate-reverse"></i><i class="wl-cloud" style="left:20%;width:30%;top:39%;height:2vh;animation-duration:60s"></i>
      <i class="wl-sky"><svg viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax slice">${sky}<g fill="#d99a62" opacity=".55">${skw}</g></svg></i><i class="wl-far"></i>
      ${[0, 1, 2, 3, 4, 5, 6].map(k => zed(k, k % 2)).join('')}<i class="wl-fog"></i>${left}${right}
      ${lamp('left:max(3vw,calc(50vw - 9vw - var(--bh)*.3))', 0)}${lamp('right:max(5vw,calc(50vw - 9vw - var(--bh)*.36))', 1)}
      <i class="wl-walk"></i><i class="wl-road0"></i>${car}${cone}${van}<i class="wl-fog f2"></i><i class="wl-vig"></i></div>
      <div class="wl-logo"><div class="wl-lg"><div class="wl-t1">DEAD&nbsp;END</div><div class="wl-sign">${vineSign}${vineSign.replace('wl-sv', 'wl-sv r')}<span>BLVD</span></div></div><div class="wl-tag">THE LAST ONE ALIVE</div></div>
      <div class="wl-ui"><div class="wl-row"><span class="wl-msg">Loading the engine</span><b class="wl-pct">0<small>%</small></b></div>
        <div class="wl-bar"><i class="wl-line"></i><i class="wl-paint"></i><i class="wl-head"></i></div>
        <div class="wl-tip"><b>TIP</b><span class="wl-tt"></span></div></div>`;
    el.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault());
    try { seaLoading(el); } catch (e) {}   // the season's look (73-season.js)
    document.body.appendChild(el); LOAD.el = el;
    const TIPS = ['Explore alleyways to discover hidden collectibles.', 'Complete missions to earn additional cash.', 'Visit your garage to customize your vehicles.', 'Discover new districts as you level up.', 'Check your challenges for new objectives.',
      'Guns you buy are yours forever, with unlimited ammo.', 'The town is full of abandoned cars. Take any one you find.', 'Medkits heal you the moment you walk over them.', 'Noise brings the dead cops and SWAT. A respray shop clears your stars.',
      'Bosses wind up before they strike: watch for the flash.', 'Spin the Death Wheel once a day for free cash, items or even a gun.', 'Kill quickly to chain mayhem combos.'];
    let ti = Math.floor(Math.random() * TIPS.length); const tt = el.querySelector('.wl-tt');
    tt.textContent = TIPS[ti++ % TIPS.length];
    const tipT = setInterval(() => { tt.style.opacity = 0; setTimeout(() => { tt.textContent = TIPS[ti++ % TIPS.length]; tt.style.opacity = 1; }, 350); }, 3800);
    const q = s => el.querySelector(s), paint = q('.wl-paint'), head = q('.wl-head'), pct = q('.wl-pct'), msg = q('.wl-msg'), ui = q('.wl-ui');
    let shown = 0, last = performance.now(), lastPct = -1;
    const finish = () => {
      LOAD.done = true; LOAD.m.ready = Math.round(performance.now()); clearInterval(tipT); el.classList.add('wl-out');
      setTimeout(() => el.remove(), 650);
    };
    const step = () => {
      if (LOAD.done) return;
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
      const g = typeof gfx === 'number' ? gfx : 0;
      if (g === 3) {
        clearInterval(tipT); ui.innerHTML = '<div class="wl-err">Could not load the 3D engine.<br>Check your connection and try again.<button type="button">TRY AGAIN</button></div>';
        ui.querySelector('button').onclick = () => location.reload(); return;
      }
      if (g === 2) LOAD.p = Math.max(LOAD.p, .85 + .15 * Math.min(1, LOAD.frames / LOAD.need));
      const p = Math.min(1, LOAD.p);
      // ease toward the real value, never past it. The screen also stays up for at least LOAD.min ms, so the bar fills
      // steadily over that time (and the tips get read) even when everything loads at once
      const tc = Math.min(1, (now - LOAD.t0) / LOAD.min), cap = Math.min(p, 1 - Math.pow(1 - tc, 1.35));
      shown = cap >= 1 ? 1 : Math.min(cap, shown + Math.max(.002, (cap - shown) * Math.min(1, dt * 6)));
      const w = `calc((100% - 20px) * ${shown.toFixed(4)})`; paint.style.width = w; head.style.left = `calc(10px + ${w})`;
      const n = Math.floor(shown * 100); if (n !== lastPct) { lastPct = n; pct.firstChild.nodeValue = n; el.setAttribute('aria-valuenow', n); }
      msg.textContent = shown < .45 ? 'Loading the engine' : shown < .75 ? 'Building the city' : 'Waking the dead';
      if (shown >= 1) { finish(); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  })();
