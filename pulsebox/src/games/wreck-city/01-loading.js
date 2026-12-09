  /* ================= the loading screen ================= */
  // Shown the moment the page opens, over everything, until the 3D city has drawn its first frames. The bar follows the
  // real steps: fetching the 3D engine, building the city, then the first frames (the dead waking up).
  // A car drives along the road as it fills, leaving a blood trail; tips rotate underneath.
  const LOAD_MIN = 5;
  const LOAD = { el: null, t0: performance.now(), shown: 0, frames: 0, done: false };
  (function loadingScreen() {
    if (!document.body || document.getElementById('wcLoad')) return;
    const css = `
#wcLoad{position:fixed;inset:0;z-index:2147483000;overflow:hidden;background:radial-gradient(120% 80% at 70% 18%,#3a1418 0%,#16090c 45%,#07060a 100%);color:#fff;font-family:'Lilita One','Arial Black',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:opacity .55s ease,transform .55s ease;touch-action:none;user-select:none;-webkit-user-select:none}
#wcLoad.wl-out{opacity:0;transform:scale(1.08);pointer-events:none}
#wcLoad .wl-moon{position:absolute;right:12%;top:9%;width:min(26vw,170px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 38% 35%,#fff7e0,#f2d9a8 55%,#c9a46a);box-shadow:0 0 60px 18px rgba(255,190,120,.25),0 0 160px 60px rgba(200,40,40,.18);opacity:.92}
#wcLoad .wl-moon:after{content:'';position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 62% 60%,rgba(140,90,50,.35) 0 9%,transparent 10%),radial-gradient(circle at 35% 70%,rgba(140,90,50,.3) 0 6%,transparent 7%),radial-gradient(circle at 55% 30%,rgba(140,90,50,.25) 0 5%,transparent 6%)}
#wcLoad .wl-sky{position:absolute;left:0;right:0;bottom:0;height:34%;pointer-events:none}
#wcLoad .wl-sky svg{position:absolute;bottom:0;left:0;width:100%;height:100%}
#wcLoad .wl-win{animation:wlWin 3s steps(1) infinite}
@keyframes wlWin{0%,100%{opacity:1}40%{opacity:.2}44%{opacity:1}70%{opacity:.5}}
#wcLoad .wl-fog{position:absolute;left:-50%;width:200%;height:30%;bottom:6%;background:radial-gradient(50% 50% at 30% 50%,rgba(150,160,150,.22),transparent 70%),radial-gradient(40% 50% at 75% 60%,rgba(150,160,150,.18),transparent 70%);animation:wlFog 14s linear infinite alternate;pointer-events:none}
@keyframes wlFog{to{transform:translateX(18%)}}
#wcLoad .wl-hand{position:absolute;bottom:-8px;width:min(15vw,84px);animation:wlHand 2.6s ease-in-out infinite;transform-origin:50% 100%}
@keyframes wlHand{0%,100%{transform:translateY(46%) rotate(-6deg)}50%{transform:translateY(8%) rotate(5deg)}}
#wcLoad .wl-ttl{position:relative;text-align:center;line-height:.86;margin-top:-8vh}#wcLoad .wl-w1,#wcLoad .wl-road{filter:drop-shadow(0 10px 0 rgba(0,0,0,.55))}
#wcLoad .wl-w1{font-size:clamp(54px,15vw,120px);color:#f3ead8;-webkit-text-stroke:7px #14161c;paint-order:stroke fill;letter-spacing:.02em;animation:wlFlick 4.5s infinite}
#wcLoad .wl-w1 span{display:inline-block;animation:wlDrop .7s cubic-bezier(.3,1.6,.5,1) backwards}
@keyframes wlDrop{from{transform:translateY(-70vh) rotate(-25deg)}}
@keyframes wlFlick{0%,92%,100%{opacity:1}93%{opacity:.55}94%{opacity:1}96%{opacity:.7}}
#wcLoad .wl-road{position:relative;display:inline-block;margin-top:6px;padding:4px 26px 8px;background:#2b2d33;border:6px solid #14161c;border-radius:14px;transform:rotate(-2deg)}
#wcLoad .wl-w2{font-size:clamp(34px,9vw,70px);color:#ff3b3b;-webkit-text-stroke:6px #14161c;paint-order:stroke fill;text-shadow:0 0 28px rgba(255,40,40,.55)}
#wcLoad .wl-drip{position:absolute;top:100%;width:7px;border-radius:0 0 6px 6px;background:#b3121c;animation:wlDrip 2.8s ease-in infinite}
@keyframes wlDrip{0%{height:0}60%{height:34px}100%{height:34px;opacity:0}}
#wcLoad .wl-tag{margin-top:clamp(12px,2.4vh,22px);font:800 clamp(12px,3.2vw,16px) Nunito,system-ui,sans-serif;letter-spacing:.22em;color:#cfc6b4;text-transform:uppercase}
#wcLoad .wl-bar{position:relative;width:min(84vw,460px);height:34px;margin-top:clamp(26px,6vh,54px);background:#2b2d33;border:5px solid #14161c;border-radius:12px;overflow:visible}
#wcLoad .wl-bar:before{content:'';position:absolute;left:10px;right:10px;top:50%;height:4px;margin-top:-2px;background:repeating-linear-gradient(90deg,#ffd23f 0 18px,transparent 18px 32px);opacity:.75;border-radius:2px}
#wcLoad .wl-fill{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:7px;background:linear-gradient(180deg,#d4202b,#8d0f1a);box-shadow:inset 0 3px 0 rgba(255,255,255,.18)}
#wcLoad .wl-car{position:absolute;bottom:13px;left:0;width:64px;margin-left:-40px;transition:none}
#wcLoad .wl-car .wl-wh{transform-box:fill-box;transform-origin:center;animation:wlSpin .3s linear infinite}
@keyframes wlSpin{to{transform:rotate(360deg)}}
#wcLoad .wl-stat{margin-top:14px;font:800 clamp(13px,3.6vw,17px) Nunito,system-ui,sans-serif;color:#fff;letter-spacing:.06em;text-shadow:0 2px 0 #000;display:flex;gap:10px;align-items:baseline}
#wcLoad .wl-stat b{font-family:'Lilita One',sans-serif;font-weight:400;font-size:1.2em;color:#ffd23f}
#wcLoad .wl-tip{position:relative;z-index:3;margin-top:clamp(14px,3vh,26px);max-width:calc(100% - 32px);box-sizing:border-box;padding:8px 14px;border-radius:12px;background:rgba(8,6,10,.78);border:2px solid rgba(255,255,255,.12);text-align:center;font:700 clamp(12px,3.3vw,15px) Nunito,system-ui,sans-serif;color:#d9d2c3;text-shadow:0 2px 0 #000;transition:opacity .35s}
#wcLoad .wl-tip i{font-style:normal;color:#ff6a5a;font-weight:900;letter-spacing:.1em;margin-right:6px}
#wcLoad .wl-err button{margin-top:14px;font:400 18px 'Lilita One',sans-serif;padding:10px 22px;border-radius:12px;border:4px solid #14161c;background:#ffd23f;color:#14161c}
@media (max-height:460px){#wcLoad .wl-ttl{margin-top:0}#wcLoad .wl-w1{font-size:clamp(40px,11vh,80px)}#wcLoad .wl-w2{font-size:clamp(26px,7vh,48px)}#wcLoad .wl-bar{margin-top:16px}#wcLoad .wl-moon{width:90px}}`;
    const hand = flip => `<svg class="wl-hand" viewBox="0 0 60 110" style="${flip}"><path d="M14 110 L16 62 Q8 58 8 46 L6 22 Q6 16 11 16 Q15 16 16 22 L17 40 L18 12 Q18 6 23 6 Q28 6 28 12 L28 38 L30 8 Q30 2 35 2 Q40 2 40 8 L39 38 L42 16 Q43 10 48 11 Q52 12 51 18 L48 50 Q47 60 40 64 L42 110Z" fill="#5d7f43" stroke="#14161c" stroke-width="4" stroke-linejoin="round"/><path d="M18 80 L36 78 M17 94 L38 92" stroke="#3d5a2b" stroke-width="4"/><path d="M22 66 Q26 72 22 78" stroke="#8a1a1a" stroke-width="4" fill="none"/></svg>`;
    // a skyline: buildings with a few lit (flickering) windows
    let bld = '', wins = '';
    for (let i = 0, x = 0; x < 400; i++) {
      const w = 12 + (i * 37 % 13), h = 34 + (i * 53 % 120) * (i % 4 === 1 ? 1.25 : 1); bld += `<rect x="${x}" y="${200 - h}" width="${w}" height="${h}"/>`;
      if (i % 5 === 2) bld += `<rect x="${x + w / 2 - 1}" y="${200 - h - 12}" width="2" height="12"/>`;   // an antenna
      for (let wy = 200 - h + 6; wy < 194; wy += 7) for (let wx = x + 3; wx < x + w - 4; wx += 5) if ((wx * 7 + wy * 13 + i) % 9 === 0) wins += `<rect class="${(wx + wy) % 3 ? '' : 'wl-win'}" x="${wx}" y="${wy}" width="2.4" height="3.4" style="animation-delay:-${(wx % 7) * .4}s"/>`;
      x += w + 1;
    }
    const car = `<svg class="wl-car" viewBox="0 0 170 74"><path d="M8 50 Q6 34 24 32 L52 30 L70 12 Q76 8 86 8 L116 8 Q126 8 132 16 L146 30 Q164 32 164 46 L164 54 Q164 58 158 58 L12 58 Q8 58 8 54Z" fill="#f3ead8" stroke="#14161c" stroke-width="6" stroke-linejoin="round"/><path d="M60 30 L74 15 Q78 12 84 12 L98 12 L98 30Z M106 30 L106 12 L114 12 Q122 12 126 18 L136 30Z" fill="#3d5a7a" stroke="#14161c" stroke-width="4" stroke-linejoin="round"/><path d="M14 46 Q40 40 60 50" stroke="#8d0f1a" stroke-width="7" fill="none"/><circle cx="160" cy="42" r="4" fill="#fff6b0" stroke="#14161c" stroke-width="2"/><g class="wl-wh"><circle cx="42" cy="58" r="14" fill="#14161c"/><circle cx="42" cy="58" r="6" fill="#aab2c0"/><rect x="40" y="46" width="4" height="24" fill="#5a606c"/></g><g class="wl-wh"><circle cx="132" cy="58" r="14" fill="#14161c"/><circle cx="132" cy="58" r="6" fill="#aab2c0"/><rect x="130" y="46" width="4" height="24" fill="#5a606c"/></g></svg>`;
    const el = document.createElement('div'); el.id = 'wcLoad';
    el.innerHTML = `<style>${css}</style><div class="wl-moon"></div><div class="wl-sky"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice"><g fill="#1a1620">${bld}</g><g fill="#ffcf6a" opacity=".75">${wins}</g></svg></div><div class="wl-fog"></div>
      ${hand('left:6%;animation-delay:-.4s')}${hand('left:24%;animation-delay:-1.5s;width:min(12vw,64px)')}${hand('right:20%;animation-delay:-.9s;transform:scaleX(-1)')}${hand('right:4%;animation-delay:-2s;width:min(13vw,72px)')}
      <div class="wl-ttl"><div class="wl-w1">${[...'DEAD END'].map((c, i) => `<span style="animation-delay:${.1 + i * .06}s">${c}</span>`).join('')}</div>
        <div class="wl-road"><span class="wl-w2">BLVD</span><i class="wl-drip" style="left:22%"></i><i class="wl-drip" style="left:58%;animation-delay:-1.1s"></i><i class="wl-drip" style="left:81%;animation-delay:-2s"></i></div>
        <div class="wl-tag">The last one alive</div></div>
      <div class="wl-bar"><div class="wl-fill"></div>${car}</div>
      <div class="wl-stat"><span class="wl-msg">Loading the engine</span><b class="wl-pct">0%</b></div>
      <div class="wl-tip"><i>TIP</i><span class="wl-tt"></span></div>`;
    document.body.appendChild(el); LOAD.el = el;
    const TIPS = ['Hold the fire button to shoot the nearest zombie.', 'Drag anywhere on the screen to move.', 'Medkits heal you the moment you walk over them.', 'Run the dead over: cars are weapons too.', 'Blow up a dead cop car for big mayhem.', 'Headshots pay more and drop them faster.', 'Spin the Death Wheel once a day for free loot.', 'Buy your own ride in the Garage, then call it in.', 'Bosses show up every few waves. Bring a big gun.'];
    let ti = Math.floor(Math.random() * TIPS.length); const tt = el.querySelector('.wl-tt'), tip = el.querySelector('.wl-tip');
    const nextTip = () => { tip.style.opacity = 0; setTimeout(() => { tt.textContent = TIPS[ti++ % TIPS.length]; tip.style.opacity = 1; }, 350); };
    tt.textContent = TIPS[ti++ % TIPS.length]; const tipT = setInterval(nextTip, 2600);
    const fill = el.querySelector('.wl-fill'), carEl = el.querySelector('.wl-car'), pct = el.querySelector('.wl-pct'), msg = el.querySelector('.wl-msg');
    let shown = 0, last = performance.now();
    const step = () => {
      if (LOAD.done) return;
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
      const g = typeof gfx === 'number' ? gfx : 0, el2 = (now - LOAD.t0) / 1000;
      if (g === 3) { clearInterval(tipT); el.querySelector('.wl-stat').innerHTML = '<span class="wl-err" style="text-align:center">Could not load the 3D engine. Check your connection.<br><button onclick="location.reload()">TRY AGAIN</button></span>'; return; }
      // where the bar is heading: creeping up while the engine downloads, then the city, then the first frames
      // it also stays up for at least LOAD_MIN seconds, filling steadily, so the title gets its moment
      const target = Math.min(g < 2 ? Math.min(62, 8 + el2 * 22) : LOAD.frames < 6 ? 72 + LOAD.frames * 4 : 100, 4 + el2 / LOAD_MIN * 96);
      msg.textContent = shown < 40 ? 'Loading the engine' : shown < 75 ? 'Building the city' : 'Waking the dead';
      shown += (target - shown) * Math.min(1, dt * (target === 100 ? 5 : 3)); if (target === 100 && shown > 99.2) shown = 100;
      fill.style.width = shown + '%'; carEl.style.left = shown + '%'; pct.textContent = Math.floor(shown) + '%';
      // gone once full (and shown for at least a moment, so it never just flashes)
      if (shown >= 100 && el2 >= LOAD_MIN) { LOAD.done = true; clearInterval(tipT); el.classList.add('wl-out'); setTimeout(() => el.remove(), 600); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  })();
