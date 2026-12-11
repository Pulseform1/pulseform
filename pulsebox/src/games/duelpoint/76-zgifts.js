  /* ---------- 76z gifts, codes and live events ----------
     The owner runs these from public/dp-admin.html; the server side is tools/deploy-live/dp-admin.py.
     Every copy of the game makes itself a gift ID (DP + 8 letters, shown in Settings) and a secret key, saved with the rest
     of the stats (so it follows a signed-in player to other devices). The game asks for its gifts when it opens and every
     few minutes, adds them, saves, and only then tells the server they arrived, remembering each gift's number so nothing
     is ever added twice. Codes go through the same "Enter a code" box as the family-friendly code. The live event (a
     message on the Play screen, a coin boost, a store sale, a gift for everyone) is read every minute. */
  const GIFT = { ev: {}, card: null, queue: [], polled: 0 };
  const giftWeb = () => /^https?:$/.test(location.protocol);
  function giftId() {
    if (!/^DP[A-Z2-9]{8}$/.test(STATS.pid || '') || !/^[A-Za-z0-9]{24}$/.test(STATS.pkey || '')) {
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', r = n => crypto.getRandomValues(new Uint8Array(n));
      STATS.pid = 'DP' + Array.from(r(8), x => A[x % A.length]).join(''); STATS.pkey = Array.from(r(24), x => B[x % B.length]).join(''); saveAll(true);
    }
    return { pid: STATS.pid, key: STATS.pkey };
  }
  const giftName = i => {
    if (i.t === 'coins') return `${(i.n | 0).toLocaleString()} COINS`;
    if (i.t === 'skin') { const [l, k] = i.id.split(':'), L = LINES[l]; return L ? (k === '*' && !L.only ? `${L.n.toUpperCase()} (EVERY GUN)` : skinName(k === '*' ? l + ':' + L.only[0] : i.id).toUpperCase()) : ''; }
    return i.t === 'banner' ? `${String(i.k).toUpperCase()} BANNER` : `TITLE: ${String(i.k).toUpperCase()}`;
  };
  // add what a gift gives (anything this version of the game does not know is skipped). Skins you already own pay half
  // their price in coins, as the daily spin does. Returns the lines to show.
  function giftApply(items) {
    const got = [];
    for (const i of items || []) {
      if (i.t === 'coins' && i.n > 0) { STATS.coins = (STATS.coins | 0) + Math.min(1e6, i.n | 0); got.push(giftName(i)); }
      else if (i.t === 'skin') { const [l, k] = String(i.id).split(':'); if (!LINES[l]) continue; let back = 0, n = 0;
        for (const g of k === '*' ? SKIN_GUNS : [k]) { const id = l + ':' + g; if (!skinOfId(id)) continue; if (STATS.skins.includes(id)) back += Math.round(skinPrice(id) / 2); else { STATS.skins.push(id); n++; } }
        if (back) STATS.coins = (STATS.coins | 0) + back; if (n || back) got.push(giftName(i) + (back && !n ? `  (YOU HAD IT: ${back} COINS)` : '')); }
      else if (i.t === 'banner' && BANNERS[i.k]) { STATS.banners = STATS.banners || []; if (!STATS.banners.includes(i.k)) STATS.banners.push(i.k); got.push(giftName(i)); }
      else if (i.t === 'title' && TITLES.includes(i.k)) { STATS.titles = STATS.titles || []; if (!STATS.titles.includes(i.k)) STATS.titles.push(i.k); got.push(giftName(i)); }
    }
    return got;
  }
  // remember what has been collected (gift numbers, and 'ev' + event id for an event's gift), the last 300
  const giftHad = k => (STATS.gotGifts || []).includes(k);
  const giftMark = k => { STATS.gotGifts = (STATS.gotGifts || []).concat([k]).slice(-300); };
  function giftShow(head, lines, note) { if (!lines.length) return; GIFT.queue.push({ head, lines, note: note || '', at: 0 }); try { K.chime(660, [0, 4, 7, 12]); } catch (e) {} }
  async function giftPost(path, body) { const r = await fetch('/api/dp/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign(giftId(), body || {})) }); return { ok: r.ok, status: r.status, j: await r.json().catch(() => ({})) }; }
  async function giftPoll() {
    if (!giftWeb() || !ready) return; GIFT.polled = Date.now();
    try {
      const r = await giftPost('inbox'); if (!r.ok || !Array.isArray(r.j.gifts)) return; const done = [];
      for (const g of r.j.gifts) { done.push(g.id); if (giftHad('g' + g.id)) continue; giftMark('g' + g.id); giftShow('A GIFT FOR YOU', giftApply(g.items), g.note); }
      if (done.length) { saveAll(true); await giftPost('ack', { ids: done }); }
    } catch (e) {}
  }
  async function eventPoll() {
    if (!giftWeb()) return;
    try { const r = await fetch('/api/dp/event', { cache: 'no-store' }); if (!r.ok) return; const e = await r.json(); GIFT.ev = e && e.until > Date.now() ? e : {};
      const ev = GIFT.ev; if (ev.gift && ev.id && ready && !giftHad('ev' + ev.id)) { giftMark('ev' + ev.id); const got = giftApply(ev.gift); saveAll(true); giftShow('EVENT GIFT', got, ev.msg); } } catch (e) {}
  }
  if (typeof window !== 'undefined') { setTimeout(() => { giftPoll(); eventPoll(); }, 5000); setInterval(eventPoll, 60000); setInterval(() => { if (screen !== 'play') giftPoll(); }, 180000); }
  // what the live event does to the game
  const evLive = () => GIFT.ev && GIFT.ev.until > Date.now() ? GIFT.ev : null;
  const coinBoost = () => { const e = evLive(); return e && e.coinX > 1 ? Math.min(5, e.coinX) : 1; };
  const salePct = () => { const e = evLive(); return e && e.sale > 0 ? Math.min(90, e.sale | 0) : 0; };
  const buyPrice = id => { const p = skinPrice(id), s = salePct(); return s ? Math.max(50, Math.round(p * (1 - s / 100) / 50) * 50) : p; };
  // codes: a gift code first; if no gift code matches, the family-friendly codes as before
  async function giftCode(code) {
    const r = await giftPost('redeem', { code });
    if (r.status === 404) return false;
    if (!r.ok) { toast(String(r.j.error || 'THAT CODE DID NOT WORK').toUpperCase().slice(0, 60)); return true; }
    giftShow('CODE ' + (r.j.code || code).toUpperCase(), giftApply(r.j.items), r.j.note); saveAll(true); return true;
  }
  // the event ribbon on the Play screen
  function drawEventRibbon(g, V, u) {
    const e = evLive(); if (!e) return; const bits = [e.msg, e.coinX > 1 ? `COINS x${e.coinX}` : '', e.sale ? `STORE ${e.sale}% OFF` : ''].filter(Boolean);
    if (!bits.length) return; const left = Math.max(0, e.until - Date.now()), h = Math.floor(left / 36e5), m = Math.floor(left / 6e4) % 60;
    const s = bits.join('  ·  ').toUpperCase().slice(0, 110), w = Math.min(V.x1 - V.x0 - 40 * u, 760 * u), x = 640 - w / 2, y = V.y0 + 8 * u, t = performance.now() / 1000;
    rr(g, x, y, w, 30 * u, 8, 'rgba(12,16,22,.9)', GOLD, 1.5); g.fillStyle = GOLD; g.globalAlpha = .55 + .45 * Math.sin(t * 3); g.fillRect(x + 10 * u, y + 11 * u, 8 * u, 8 * u); g.globalAlpha = 1;
    tx(g, 'EVENT', x + 26 * u, y + 15 * u, 11 * u, GOLD, 'left', 900); tx(g, s, x + 80 * u, y + 15 * u, 12 * u, BONE, 'left', 800); tx(g, h ? `${h}H ${m}M LEFT` : `${m}M LEFT`, x + w - 12 * u, y + 15 * u, 11 * u, DIM, 'right', 800);
  }
  // over the menus: the gift card, and the short messages (toasts) that until now only showed during a match
  function drawGiftLayer(g) {
    const V = K.view, u = uiScale(), now = performance.now();
    if (TOAST) { const t0 = (now - TOAST.at) / 1000; if (t0 > 4) TOAST = null; else { g.globalAlpha = cl(Math.min(t0 * 4, (4 - t0) * 2), 0, 1); rr(g, 640 - 260 * u, V.y1 - 120 * u, 520 * u, 38 * u, 8, 'rgba(12,16,22,.92)', GOLD, 1.5); tx(g, String(TOAST.s).slice(0, 64), 640, V.y1 - 101 * u, 14 * u, BONE, 'center', 800); g.globalAlpha = 1; } }
    const c = GIFT.queue[0]; if (!c) return; if (!c.at) c.at = now; const t = (now - c.at) / 1000, k = cl(t * 4, 0, 1);
    const w = 520 * u, h = (150 + c.lines.length * 26 + (c.note ? 30 : 0)) * u, x = 640 - w / 2, y = 360 - h / 2 - (1 - k) * 30 * u;
    g.fillStyle = `rgba(7,9,13,${.6 * k})`; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); zone(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0, () => {});
    g.globalAlpha = k; rr(g, x, y, w, h, 14, 'rgba(14,18,26,.98)', GOLD, 2.5);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + t * .6, r = (40 + (i % 3) * 18) * u; g.fillStyle = i % 2 ? GOLD : YOU; g.globalAlpha = k * .5; g.fillRect(640 + Math.cos(a) * r * 3.2 - 2, y + 34 * u + Math.sin(a) * r * .5 - 2, 4 * u, 4 * u); }
    g.globalAlpha = k; tx(g, c.head, 640, y + 36 * u, 26 * u, GOLD, 'center', 900);
    let yy = y + 78 * u; for (const l of c.lines) { tx(g, l, 640, yy, 16 * u, BONE, 'center', 800); yy += 26 * u; }
    if (c.note) { tx(g, `"${c.note.slice(0, 70)}"`, 640, yy + 2 * u, 13 * u, DIM, 'center', 700); yy += 30 * u; }
    btn(g, 640 - 90 * u, y + h - 56 * u, 180 * u, 40 * u, 'NICE!', () => { GIFT.queue.shift(); }, { on: true, fill: GOLD, solid: true, col: INK, px: 16 * u });
    g.globalAlpha = 1;
  }
