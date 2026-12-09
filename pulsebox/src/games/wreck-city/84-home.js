  /* ---------- the home screen look: corner buttons, skyline logo, big bottom buttons ---------- */
  const HOME_SKY = (() => {
    let b = '', w = '';
    const H = [40, 62, 48, 86, 58, 100, 70, 52, 92, 64, 44, 76, 54];
    for (let i = 0, x = 0; i < H.length; i++) {
      const wd = 22 + (i * 7 % 12), h = H[i]; b += `<rect x="${x}" y="${110 - h}" width="${wd}" height="${h}"/>`;
      if (i % 4 === 1) b += `<rect x="${x + wd / 2 - 1.5}" y="${110 - h - 12}" width="3" height="12"/>`;
      for (let wy = 110 - h + 8; wy < 100; wy += 12) for (let wx = x + 5; wx < x + wd - 6; wx += 8) if ((wx * 3 + wy * 7 + i) % 5 < 2) w += `<rect x="${wx}" y="${wy}" width="4" height="5"/>`;
      x += wd + 2;
    }
    return `<svg class="wh-sky" viewBox="0 0 400 110" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="#14161c">${b}</g><g fill="#ffd23f" opacity=".9">${w}</g></svg>`;
  })();
  const HOME_CSS = `
.wc-menu{position:relative}
.wc-tag,.wc-row2{display:none!important}
.wh-rb{position:absolute;top:calc(4px + env(safe-area-inset-top));z-index:5;width:clamp(44px,6.4vh,56px);height:clamp(44px,6.4vh,56px);display:grid;place-items:center;border:4px solid #14161c;border-radius:14px;background:linear-gradient(#3d4352,#262a34);box-shadow:0 5px 0 #14161c;cursor:pointer;color:#fff;font:400 26px 'Lilita One',sans-serif;padding:0}
.wh-rb svg{width:62%;height:62%}.wh-rb:active{transform:translateY(3px);box-shadow:0 2px 0 #14161c}
.wh-gear{left:6px}.wh-help{left:calc(14px + clamp(44px,6.4vh,56px))}.wh-wheel{right:6px}
.wh-wheel svg{width:74%;height:74%;animation:whSpin 9s linear infinite}@keyframes whSpin{to{transform:rotate(360deg)}}
.wh-free{position:absolute;bottom:-11px;left:50%;transform:translateX(-50%);background:#ffd23f;color:#14161c;border:3px solid #14161c;border-radius:8px;font:400 11px 'Lilita One',sans-serif;font-style:normal;padding:0 5px;line-height:15px;animation:wcBounce .9s ease-in-out infinite}.wh-free:empty{display:none}
.wc-title{margin-top:clamp(40px,7vh,64px)!important;isolation:isolate}
.wh-sky{position:absolute;left:50%;bottom:62%;width:118%;transform:translateX(-50%);z-index:-1;pointer-events:none;filter:drop-shadow(0 0 18px rgba(255,90,90,.45))}
.wp-bar{width:100%!important;max-width:560px;padding:8px 14px!important;border-radius:20px!important;border-width:4px!important;box-shadow:0 6px 0 #14161c!important;background:linear-gradient(#262a34,#1b1e25)!important;gap:12px!important}
.wp-ring{width:clamp(50px,7.4vh,62px)!important;height:clamp(50px,7.4vh,62px)!important}.wp-ring b{font-size:clamp(20px,3.2vh,26px)!important}
.wp-t{font-size:clamp(14px,4vw,20px)!important;text-overflow:clip!important}.wp-s{font-size:clamp(11px,1.7vh,13px)!important;margin-top:1px}.wp-x{height:9px!important;margin:4px 0 0!important}
.wp-mid>span{display:block}
.wc-mode .bst svg,.wc-mode .go svg{position:static!important;opacity:1!important;flex:none}
.wp-div{flex:none;width:3px;align-self:stretch;margin:6px 0;border-radius:2px;background:#3a3f4b}
.wp-cash{display:flex;align-items:center;gap:6px;font-size:clamp(18px,5.4vw,28px)!important;color:#6dff5a!important;-webkit-text-stroke:3px #14161c;paint-order:stroke fill}.wp-cash svg{width:1.4em;height:1.4em}
.wc-mode .go{background:linear-gradient(#ffe27a,#f5b414)!important;color:#14161c!important;border:3px solid #14161c;border-radius:999px!important;padding:4px 18px!important;box-shadow:0 4px 0 #14161c!important;font-style:italic;display:inline-flex;align-items:center;gap:6px}
.wc-mode .go svg{width:.8em;height:.8em}
.wc-mode .bst{left:auto!important;right:10px;top:10px;bottom:auto!important;z-index:2;display:flex;align-items:center;gap:5px;background:rgba(14,16,22,.72);border:2px solid rgba(255,255,255,.18);border-radius:999px;padding:3px 10px;font:400 clamp(12px,1.9vh,15px) 'Lilita One',sans-serif!important;color:#fff;text-shadow:none}
.wc-mode .bst:empty{display:none}.wc-mode .bst svg{width:1.3em;height:1.3em}
#wcTiles{display:block;margin-top:clamp(12px,2.2vh,20px)}
.wh-big{display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(6px,1.6vw,12px)}
.wt-tile.wh-b{padding:clamp(8px,1.6vh,14px) 2px clamp(6px,1.2vh,10px);border-width:4px;border-radius:18px;box-shadow:0 6px 0 #14161c;background:linear-gradient(#3a4050,#252932);gap:4px}
.wt-tile.wh-b .ic{font-size:clamp(30px,5vh,44px)}.wt-tile.wh-b .lb{font-size:clamp(12px,3.6vw,17px);letter-spacing:0;overflow:visible;-webkit-text-stroke:3px #14161c;paint-order:stroke fill}
.wt-tile.wh-b.y{background:linear-gradient(#ffd54a,#f0a21e);border-color:#14161c;box-shadow:0 6px 0 #14161c,0 0 18px rgba(255,200,60,.35)}
.wt-tile.wh-b .bd{top:-10px;right:-8px;min-width:26px;height:26px;border-radius:13px;font-size:15px;border:3px solid #fff}
.wh-sm{display:flex;gap:6px;margin-top:clamp(10px,1.8vh,14px)}
.wt-tile.wh-s{flex:1 1 auto;flex-direction:row;justify-content:center;gap:3px;padding:5px 4px;border-radius:11px;border-width:3px;box-shadow:0 3px 0 #14161c;font-size:clamp(10px,1.5vh,12px)}
.wt-tile.wh-s .ic{font-size:14px;filter:none}.wt-tile.wh-s .lb{overflow:visible;letter-spacing:0}.wt-tile.wh-s .bd{top:-8px;right:-5px;min-width:18px;height:18px;font-size:11px}
@media (max-height:700px){.wc-title{margin-top:34px!important}.wh-sky{width:100%}}
@media (max-height:620px){.wc-title{margin-top:44px!important;margin-bottom:6px!important}.wc-w1{font-size:40px!important}.wh-sky{width:84%}.wp-bar{padding:5px 10px!important}.wc-mode{min-height:70px!important;padding:8px 12px!important}.wc-mode .t{font-size:22px!important}.wc-mode .s{display:none!important}.wc-mode .go{margin-top:6px}.wh-sky{display:none}.wh-big{gap:6px}.wt-tile.wh-b{padding:6px 2px}.wt-tile.wh-b .ic{font-size:26px}}
@media (max-height:460px){.wc-title{margin-top:6px!important}.wh-sky{display:none}.wh-rb{width:40px;height:40px}.wt-tile.wh-b .ic{font-size:24px}}`;
