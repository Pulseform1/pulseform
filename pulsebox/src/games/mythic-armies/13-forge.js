/* ---------- the Dragon Forge: five spare copies of one rarity fuse into one card of a higher rarity, up to Mythic.
   It never makes an Insane or better card, a Primeval or the Cataclysm card. ---------- */
const FORGE_UP = [0.92, 0.07, 0.01], FORGE_FEE = [0, 10, 40, 250, 1000], FORGE_LVL = 5;
function forgeOut(r, R) { const x = R(); return Math.min(5, r + (x < FORGE_UP[0] ? 1 : x < FORGE_UP[0] + FORGE_UP[1] ? 2 : 3)); }
function forgeOdds(r) { const o = {}; FORGE_UP.forEach((p, k) => { const t = Math.min(5, r + 1 + k); o[t] = (o[t] || 0) + p; }); return o; }
function forgeInputs(r) { return spareCopies(true).filter(i => CARD[i.id].r === r && !i.grade && !i.foil && !locked(i.uid)).sort((a, b) => cardValue(a) - cardValue(b)); }
function forge(r, R) {
  R = R || Math.random;
  if (!(r >= 0 && r <= 4)) return null;
  const ins = forgeInputs(r).slice(0, 5);
  if (ins.length < 5 || S.level < FORGE_LVL || S.coins < FORGE_FEE[r]) return null;
  if (FORGE_FEE[r]) { S.coins -= FORGE_FEE[r]; S.stats.spent += FORGE_FEE[r]; refreshCurrency(); }
  for (const i of ins) removeCard(i.uid);
  const out = forgeOut(r, R), c = pickCard('mixed', 0.6, out, ownedCounts(), new Set(), R);
  const rv = addCard(c.id, false, 'forge');
  S.stats.forged = (S.stats.forged || 0) + 1; gainXp(2 + r * 2); questEvent('forge', 1); passXp(6 + r * 3, 'forge');
  saveNow();
  return { rv, used: ins.map(i => i.id), out };
}
function forgePanel() {
  const rows = [0, 1, 2, 3, 4].map(r => { const n = forgeInputs(r).length, o = forgeOdds(r); return `<div class="frow"><b style="color:${RAR[r].col}">5 ${RAR[r].name}</b><span class="sub">${n} spare · makes ${Object.keys(o).map(t => `<b style="color:${RAR[t].col}">${RAR[t].name}</b> ${Math.round(o[t] * 100)}%`).join(' · ')}</span><button class="btn small ${n >= 5 && S.coins >= FORGE_FEE[r] ? 'gold' : 'dis'}" data-r="${r}">Fuse${FORGE_FEE[r] ? ' · ' + fmt(FORGE_FEE[r]) : ''}</button></div>`; }).join('');
  if (S.level < FORGE_LVL) { showModal({ title: 'Dragon Forge', html: `<p>The forge opens at shop level ${FORGE_LVL}. Keep your spare copies: five of one rarity fuse into one card of a higher rarity, and it leans towards cards you have never found.</p>`, buttons: [{ t: 'OK' }] }); return; }
  const box = showModal({ title: 'Dragon Forge', html: `<p class="sub">Feed five spare copies of one rarity (and a small fee to stoke the fire) into the forge for one random card of a higher rarity. It leans towards cards you have never found. Spares are your extra copies; your last copy, foils, graded cards and cards in use are never used. The forge never makes cards above Mythic.</p><div class="flist">${rows}</div>`, buttons: [{ t: 'Close' }] });
  box.querySelectorAll('.frow .btn').forEach(b => { b.onclick = () => { const r = +b.dataset.r; if (forgeInputs(r).length < 5) { toast(`You need 5 spare ${RAR[r].name} copies.`); return; } if (S.coins < FORGE_FEE[r]) { toast(`Stoking the forge for ${RAR[r].name} cards costs ${fmt(FORGE_FEE[r])} coins.`); return; } closeModal(); forgeShow(r); }; });
}
/* the fusion: five cards fly into the anvil, three hammer blows in the fire, and the new card rises out of it */
async function forgeShow(r) {
  const res = forge(r);
  if (!res) return;
  const ov = el('div', ''); ov.id = 'forgefx'; document.body.appendChild(ov);
  ov.innerHTML = `<div class="ftitle">Dragon Forge</div><div class="fstage"><div class="fire"></div><svg class="anvil" viewBox="0 0 200 110"><path d="M20 20 H150 Q190 22 196 40 Q170 44 150 46 L140 60 H120 L128 86 H160 V104 H40 V86 H72 L80 60 H60 Q30 56 20 20 Z" fill="#3a3a48" stroke="#8a8aa0" stroke-width="3"/><path d="M28 24 H148" stroke="#b8b8d0" stroke-width="3" opacity=".6"/></svg><div class="hammer"></div><div class="fcards"></div><div class="fout"></div></div><div class="fbtns"></div>`;
  const fc = ov.querySelector('.fcards');
  for (let i = 0; i < 5; i++) { const b = cardBackEl(54, null); b.style.setProperty('--i', i); b.classList.add('fin'); fc.appendChild(b); }
  SFX.whoosh(); await wait(REDUCED ? 100 : 900);
  fc.innerHTML = '';
  for (let k = 0; k < 3; k++) { ov.classList.remove('hit'); void ov.offsetWidth; ov.classList.add('hit'); SFX.hit(); SFX.thud(k === 2); vibrate(k === 2 ? 40 : 15); await wait(REDUCED ? 80 : 420); }
  const out = ov.querySelector('.fout'), card = cardEl(res.rv.inst, { w: Math.min(200, Math.round(GFX.w * 0.45)) });
  out.appendChild(card); ov.classList.add('done');
  SFX.reveal(Math.min(5, res.out)); if (res.out >= 4) SFX.boom(); flashBody(res.out);
  const btns = ov.querySelector('.fbtns');
  btns.appendChild(el('div', 'sub', `<b style="color:${RAR[res.out].col}">${RAR[res.out].name}</b> · ${esc(res.rv.c.name)}${res.rv.isNew ? ' · NEW' : ''}`));
  const again = el('button', 'btn gold', 'Forge again'), done = el('button', 'btn', 'Done');
  again.onclick = () => { ov.remove(); forgePanel(); }; done.onclick = () => { ov.remove(); if (UI.screen === 'coll') rerender(); };
  btns.append(again, done);
}
function flashBody(r) { const f = el('div', 'fflash'); f.style.background = rarityColor(r); document.body.appendChild(f); setTimeout(() => f.remove(), 700); }
