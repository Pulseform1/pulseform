/* ---------- Hall of Fame: your six most valuable cards on pedestals under spotlights, each with a brass plaque ---------- */
function hallPicks() {
  const best = {};
  for (const i of S.cards) { const v = cardValue(i); if (!best[i.id] || v > best[i.id].v) best[i.id] = { inst: i, v }; }
  return Object.values(best).sort((a, b) => b.v - a.v || rRank(CARD[b.inst.id].r) - rRank(CARD[a.inst.id].r)).slice(0, 6);
}
function hallOpen() {
  let ov = $('#hallfx'); if (ov) ov.remove();
  ov = el('div', ''); ov.id = 'hallfx'; document.body.appendChild(ov);
  const picks = hallPicks(), total = picks.reduce((a, p) => a + p.v, 0);
  const cols = GFX.w < 600 ? 2 : GFX.h < 500 && GFX.w >= 700 ? 6 : 3, rows = Math.ceil(6 / cols);
  const w = Math.round(Math.max(60, Math.min(150, ((GFX.h - 190) / rows - 84) / 1.4, (GFX.w - 40) / cols - 34))), pw = Math.max(w + 24, 112);
  const fests = festBadges(), mc = masteredCount();
  ov.innerHTML = `<div class="htitle">Hall of Fame<small>${picks.length ? `Your finest ${picks.length === 1 ? 'card' : picks.length + ' cards'} · ${fmt(total)} coins together` : 'Open packs to fill your hall'}</small></div><div class="hgrid"></div><div class="hbadges"><span class="hb gold">★ ${mc} / ${CATS.length} clans mastered</span>${fests.slice(0, 8).map(b => `<span class="hb" style="--fc:${CAT[b.cat].col}">${CAT[b.cat].name} Festival</span>`).join('')}</div><div class="btns"><button class="btn">Close</button></div>`;
  const grid = ov.querySelector('.hgrid');
  grid.style.gridTemplateColumns = `repeat(${cols}, ${pw}px)`;
  for (let k = 0; k < 6; k++) {
    const p = picks[k], d = el('div', 'hped' + (p ? '' : ' empty'));
    d.style.setProperty('--d', k * 0.12 + 's');
    if (p) {
      const c = CARD[p.inst.id];
      d.style.setProperty('--sc', rarityColor(c.r));
      d.innerHTML = '<div class="hbeam"></div><div class="hcard"></div><div class="hbase"></div>';
      const ce = cardEl(p.inst, { w });
      ce.onclick = () => { SFX.soft(); ov.remove(); openInspect(p.inst.uid); };
      d.querySelector('.hcard').appendChild(ce);
      const when = new Date(p.inst.at || NOW());
      d.appendChild(el('div', 'hplaque', `<b>${esc(c.name)}</b><span class="hr" style="--rc:${rarityColor(c.r)}">${RAR[c.r].name}${p.inst.foil ? ' · Foil' : ''}${p.inst.grade ? ' · Grade ' + p.inst.grade : ''}</span><em>${fmt(p.v)} coins</em><i>${when.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</i>`));
    } else d.innerHTML = `<div class="hcard"><div class="hslot" style="--w:${w}px">?</div></div><div class="hbase"></div><div class="hplaque"><b>Empty pedestal</b><span>Your next great pull goes here</span></div>`;
    grid.appendChild(d);
  }
  ov.querySelector('.btns .btn').onclick = () => { SFX.click(); ov.remove(); };
  SFX.reveal(Math.min(5, picks.length ? CARD[picks[0].inst.id].r : 2));
}
