/* ---------- Binder view: the collection as a ring binder of nine-pocket pages. Owned cards sit in their pockets,
   undiscovered ones lie face down, and pages turn with a 3D flip (instantly with reduced motion). ---------- */
const BD = { cat: 'all', page: 0, busy: false };
function binderCards() {
  if (BD.cat !== 'all') return CARDS.filter(c => c.cat === BD.cat).sort((a, b) => a.num - b.num);
  if (!binderCards.all) { const ci = {}; CATS.forEach((c, i) => { ci[c.id] = i; }); binderCards.all = CARDS.slice().sort((a, b) => ((ci[a.cat] ?? 99) - (ci[b.cat] ?? 99)) || (a.r === PRIME) - (b.r === PRIME) || a.num - b.num); }
  return binderCards.all;
}
/* pocket size from the room below the collection bar: the page, its padding, the page controls under it */
function binderLayout(top) {
  const two = GFX.w >= 760, availH = Math.max(150, GFX.h - (top || 110) - 63);
  const fit = compact => { const padV = compact ? 22 : 36, padH = compact ? 20 : 32, gap = compact ? 5 : 8, availW = (two ? GFX.w * 0.92 / 2 : GFX.w - 34) - padH; return Math.floor(Math.max(36, Math.min(150, ((availH - padV - 2 * gap) / 3 - 6) / 1.4, (availW - 2 * gap) / 3 - 6))); };
  let w = fit(false), compact = false;
  if (w < 80) { w = fit(true); compact = true; }
  return { two, w, compact };
}
function binderPage(list, p, w, o) {
  const pg = el('div', 'bpage' + (p % 2 ? ' odd' : ' even'));
  const cards = list.slice(p * 9, p * 9 + 9);
  for (let k = 0; k < 9; k++) {
    const c = cards[k], pocket = el('div', 'bpocket');
    pocket.style.setProperty('--w', w + 'px');
    if (c) {
      pocket.dataset.cid = c.id;
      const n = o[c.id] || 0;
      if (n) {
        const inst = S.cards.filter(i => i.id === c.id).sort((a, b) => cardValue(b) - cardValue(a))[0];
        const ce = cardEl(inst, { w, lite: true }); ce.onclick = () => { SFX.soft(); openInspect(inst.uid); };
        pocket.appendChild(ce);
        if (n > 1) pocket.appendChild(el('span', 'cnt', 'x' + n));
        pocket.classList.add('have');
      } else if (S.seen[c.id]) { const ce = cardEl(c.id, { w, lite: true, missing: true }); ce.onclick = () => { SFX.soft(); openInspect(c.id); }; pocket.appendChild(ce); pocket.title = 'Discovered, but you have no copy now'; }
      else { const me = mysteryEl(c.id, { w, lite: true }); me.onclick = () => { SFX.soft(); openInspect(c.id); }; pocket.appendChild(me); }
    }
    pg.appendChild(pocket);
  }
  pg.appendChild(el('div', 'bnum', `${p + 1}`));
  return pg;
}
function binderEl(top) {
  const list = binderCards(), pages = Math.max(1, Math.ceil(list.length / 9)), L = binderLayout(top), step = L.two ? 2 : 1;
  BD.page = Math.max(0, Math.min(pages - 1, BD.page - (BD.page % step)));
  const o = ownedCounts(), wrap = el('div', 'binder' + (L.two ? ' two' : '') + (L.compact ? ' compact' : ''));
  const book = el('div', 'bbook'), nav = el('div', 'bnav');
  const draw = () => { book.innerHTML = ''; for (let k = 0; k < step; k++) if (BD.page + k < pages) book.appendChild(binderPage(list, BD.page + k, L.w, o)); else book.appendChild(el('div', 'bpage blank')); if (L.two) book.appendChild(el('div', 'brings', '<i></i><i></i><i></i>')); label(); };
  const prev = el('button', 'btn small', '‹ Prev'), next = el('button', 'btn small', 'Next ›'), info = el('span', 'sub');
  const label = () => { const have = list.slice(BD.page * 9, (BD.page + step) * 9).filter(c => o[c.id]).length, tot = list.slice(BD.page * 9, (BD.page + step) * 9).length; info.textContent = `Page ${BD.page + 1}${step > 1 && BD.page + 2 <= pages ? '–' + (BD.page + 2) : ''} of ${pages} · ${have} / ${tot} here`; prev.classList.toggle('dis', BD.page <= 0); next.classList.toggle('dis', BD.page + step >= pages); };
  const turn = dir => {
    const to = BD.page + dir * step;
    if (BD.busy || to < 0 || to >= pages) return;
    SFX.whoosh();
    if (REDUCED) { BD.page = to; draw(); return; }
    BD.busy = true;
    const oldPages = [...book.querySelectorAll('.bpage')], from = dir > 0 ? oldPages[oldPages.length - 1] : oldPages[0];
    const leaf = el('div', 'bleaf ' + (dir > 0 ? 'fwd' : 'back'));
    const r = from.getBoundingClientRect(), br = book.getBoundingClientRect();
    leaf.style.left = (r.left - br.left) + 'px'; leaf.style.top = (r.top - br.top) + 'px'; leaf.style.width = r.width + 'px'; leaf.style.height = r.height + 'px';
    const front = el('div', 'bface front'), back = el('div', 'bface back');
    front.appendChild(from.cloneNode(true));
    const keep = L.two ? (dir > 0 ? oldPages[0] : oldPages[oldPages.length - 1]).cloneNode(true) : null;
    BD.page = to; draw();
    const newPages = [...book.querySelectorAll('.bpage')];
    if (L.two) back.appendChild((dir > 0 ? newPages[0] : newPages[newPages.length - 1]).cloneNode(true)); else back.appendChild(el('div', 'bpage blank'));
    leaf.append(front, back);
    let cover = null;
    if (keep) { cover = el('div', 'bcover'); const kr = (dir > 0 ? newPages[0] : newPages[newPages.length - 1]).getBoundingClientRect(); cover.style.left = (kr.left - br.left) + 'px'; cover.style.top = (kr.top - br.top) + 'px'; cover.style.width = kr.width + 'px'; cover.style.height = kr.height + 'px'; cover.appendChild(keep); book.appendChild(cover); }
    book.appendChild(leaf);
    requestAnimationFrame(() => leaf.classList.add('go'));
    setTimeout(() => { if (cover) cover.remove(); }, 330);
    setTimeout(() => { leaf.remove(); BD.busy = false; }, 680);
  };
  prev.onclick = () => turn(-1); next.onclick = () => turn(1);
  let sx = null;
  book.addEventListener('pointerdown', e => { sx = e.clientX; });
  book.addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 50) turn(e.clientX < sx ? 1 : -1); sx = null; });
  binderEl.key = e => { if (UI.screen !== 'coll' || CL.view !== 'binder' || !$('#modal').hidden || !$('#inspect').hidden) return; if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1); };
  nav.append(prev, info, next);
  wrap.append(book, nav);
  draw();
  return wrap;
}
window.addEventListener('keydown', e => { if (binderEl.key) binderEl.key(e); });
function binderClanSelect() {
  const sel = el('select', 'sel'); sel.setAttribute('aria-label', 'Binder clan');
  for (const [v, t] of [['all', 'All clans']].concat(CATS.map(c => [c.id, c.name + (mastered(c.id) ? ' ★' : '')]))) { const op = el('option', '', t); op.value = v; if (BD.cat === v) op.selected = true; sel.appendChild(op); }
  sel.onchange = () => { BD.cat = sel.value; BD.page = 0; SFX.soft(); RENDER.coll(); };
  return sel;
}
