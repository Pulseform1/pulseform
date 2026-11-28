/* ---------- the shop level emblem: a winged metal crest with the level number, whose metal evolves as the shop grows
   (bronze, silver, gold, platinum, diamond, then a prismatic crest that shifts through the rainbow), a segmented XP bar
   with a running shine, and a big celebration on every level-up. All CSS and SVG: nothing runs per frame in script. ---------- */
const LV_TIERS = [
  { min: 1, id: 'bronze', name: 'Bronze', g: ['#ffe2bc', '#d8894a', '#8a4a1c', '#4a2008'] },
  { min: 10, id: 'silver', name: 'Silver', g: ['#ffffff', '#d4dce8', '#8a96aa', '#3e4656'] },
  { min: 20, id: 'gold', name: 'Gold', g: ['#fff8cc', '#ffd75a', '#c88a18', '#5a3404'] },
  { min: 30, id: 'plat', name: 'Platinum', g: ['#ffffff', '#cdf2f6', '#7ab8c8', '#2a4e5e'] },
  { min: 40, id: 'diam', name: 'Diamond', g: ['#ffffff', '#9ae8ff', '#3a8ae8', '#122a6a'] },
  { min: 60, id: 'prism', name: 'Prismatic', g: ['#fff0ff', '#ff9ae8', '#8a7aff', '#2a1060'] }
];
function lvTier(l) { let t = LV_TIERS[0]; for (const x of LV_TIERS) if (l >= x.min) t = x; return t; }
/* the gradients live once in an always-rendered SVG, like the logo's gold */
function lvDefs() {
  if (document.getElementById('lvg-bronze')) return;
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('aria-hidden', 'true'); s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  s.innerHTML = '<defs>' + LV_TIERS.map(t => `<linearGradient id="lvg-${t.id}" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${t.g[0]}"/><stop offset=".38" stop-color="${t.g[1]}"/><stop offset=".5" stop-color="${t.g[2]}"/><stop offset=".72" stop-color="${t.g[1]}"/><stop offset="1" stop-color="${t.g[3]}"/></linearGradient>`).join('') +
    `<linearGradient id="lvg-shine" x1="0" y1="0" x2="1" y2="0.6"><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset=".65" stop-color="#fff" stop-opacity="0"/>${REDUCED ? '' : '<animateTransform attributeName="gradientTransform" type="translate" values="-1.2 0;-1.2 0;1.2 0" keyTimes="0;.55;1" dur="4.2s" repeatCount="indefinite"/>'}</linearGradient>` +
    '<linearGradient id="lvg-prism-x" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7ad8"/><stop offset=".25" stop-color="#ffe36a"/><stop offset=".5" stop-color="#6affc8"/><stop offset=".75" stop-color="#6ad8ff"/><stop offset="1" stop-color="#b88aff"/></linearGradient></defs>';
  document.body.prepend(s);
}
/* the crest: a shield between two bat wings, three finger bones each, a scalloped edge; a gem on top from platinum up.
   viewBox 64 x 52, the shield centred at x 32 */
const LV_WING = 'M20 15 C14 9 8 5 1 3 C4 8 4 12 2 16 C6 16 8 19 7 23 C10 22 13 24 13 28 C15 26 18 27 20 29 Z';
const LV_BONES = 'M19 17 L2 4 M18 20 L3 15 M18 24 L8 22';
const LV_SHIELD = 'M32 3 L46 9 L46 26 C46 36 40 43 32 48 C24 43 18 36 18 26 L18 9 Z';
const LV_INNER = 'M32 7 L42.5 11.6 L42.5 26 C42.5 33.6 38 39.3 32 43.4 C26 39.3 21.5 33.6 21.5 26 L21.5 11.6 Z';
function lvEmblem(l, cls) {
  const t = lvTier(l), fill = `url(#lvg-${t.id})`, ink = '#160a04';
  const wing = `<path d="${LV_WING}" fill="${fill}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><path class="lv-bones" d="${LV_BONES}" stroke="${ink}" stroke-opacity=".45" stroke-width="1" fill="none" stroke-linecap="round"/>`;
  const gem = l >= 30 ? `<path d="M32 -1 L35.5 3 L32 7 L28.5 3 Z" fill="${l >= 60 ? 'url(#lvg-prism-x)' : l >= 40 ? '#bff4ff' : '#ffffff'}" stroke="${ink}" stroke-width="1"/>` : '';
  const horns = l >= 20 ? `<path d="M23 9 L20 1 L26 7 Z M41 9 L44 1 L38 7 Z" fill="${fill}" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/>` : '';
  return `<span class="lv-emb t-${t.id}${cls ? ' ' + cls : ''}" aria-hidden="true"><svg viewBox="-1 -3 66 54">${horns}<g>${wing}</g><g transform="translate(64 0) scale(-1 1)">${wing}</g>` +
    `<path d="${LV_SHIELD}" fill="${fill}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="${LV_INNER}" fill="rgba(0,0,0,.28)" stroke="rgba(255,255,255,.55)" stroke-width="1"/>${gem}` +
    `${l >= 60 ? `<path d="${LV_SHIELD}" fill="url(#lvg-prism-x)" opacity=".38" style="mix-blend-mode:screen"/>` : ''}<path class="lv-sh" d="${LV_SHIELD}" fill="url(#lvg-shine)"/></svg><b>${l}</b></span>`;
}
/* the top bar */
const LVB = { lv: 0, xp: -1 };
function lvBar() {
  const box = $('#lvlBox'); if (!box || !S) return;
  const l = S.level, need = xpNeed(l), pc = Math.min(100, S.xp / need * 100), t = lvTier(l);
  if (LVB.lv !== l) {
    lvDefs();
    $('#cEmb').innerHTML = lvEmblem(l);
    $('#cTier').textContent = t.name;
    box.className = 'lvl t-' + t.id;
    LVB.lv = l;
  }
  $('#cXp').style.width = pc.toFixed(1) + '%';
  $('#cSpark').style.left = pc.toFixed(1) + '%';
  const tip = `Level ${l} · ${t.name} emblem · ${fmt(S.xp)} / ${fmt(need)} XP · ${fmt(need - S.xp)} XP to level ${l + 1}`;
  $('#cTip').textContent = tip; box.setAttribute('aria-label', tip);
  /* a few sparkles rise from the tip of the bar as it fills */
  if (LVB.xp >= 0 && S.xp > LVB.xp && !REDUCED && !document.hidden) {
    const bar = box.querySelector('.xpbar');
    for (let i = 0; i < 3; i++) { const sp = el('i', 'xp-spk'); sp.style.left = pc + '%'; sp.style.setProperty('--dx', ((Math.random() - 0.5) * 16).toFixed(1) + 'px'); sp.style.animationDelay = (i * 0.08) + 's'; bar.appendChild(sp); setTimeout(() => sp.remove(), 900); }
  }
  LVB.xp = S.xp;
}
function lvBarInit() {
  const box = $('#lvlBox'); if (!box || box._init) return;
  box._init = true;
  /* a tap shows the XP tooltip for a moment on touch screens */
  box.onclick = () => { box.classList.add('tip'); clearTimeout(box._tt); box._tt = setTimeout(() => box.classList.remove('tip'), 2600); };
}
/* the level-up: the crest flips from the old number to the new one in a burst of light rays and coins, with a fanfare;
   reaching a new metal adds a banner and a bigger fanfare */
function levelUpFx(lv, bonus) {
  lvDefs();
  const old = $('.lvlup'); if (old) old.remove();
  const tierUp = lvTier(lv).id !== lvTier(lv - 1).id, t = lvTier(lv), unlock = PRODUCTS.find(p => p.lvl === lv);
  if (SFX.fanfare) SFX.fanfare(tierUp ? 3 : 1); SFX.levelUp();
  let coins = '';
  if (!REDUCED) for (let i = 0; i < (tierUp ? 22 : 14); i++) { const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 150; coins += `<i class="lu-coin" style="--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d * 0.8 - 40).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;animation-delay:${(0.35 + Math.random() * 0.15).toFixed(2)}s"></i>`; }
  const d = el('div', 'lvlup t-' + t.id + (tierUp ? ' tierup' : ''), `<div class="lu-rays"></div><div class="lu-in">
    <div class="lu-emb"><div class="lu-flip"><div class="lu-f">${lvEmblem(lv - 1)}</div><div class="lu-b">${lvEmblem(lv)}</div></div></div>
    <div class="lu-t">LEVEL ${lv}!</div>
    ${tierUp ? `<div class="lu-banner"><span>${t.name.toUpperCase()} EMBLEM UNLOCKED</span></div>` : ''}
    <small>+${fmt(bonus)} coins${unlock ? ' · ' + unlock.name + ' unlocked' : ''}</small></div>${coins}`);
  document.body.appendChild(d);
  setTimeout(() => d.remove(), tierUp ? 3800 : 2900);
  const box = $('#lvlBox'); if (box) { box.classList.remove('lvpop'); void box.offsetWidth; box.classList.add('lvpop'); }
  refreshCurrency();
}
