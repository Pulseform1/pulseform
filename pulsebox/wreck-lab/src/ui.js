// The interface: HUD, shop drawers (equipment, Bolt's wardrobe, labs), Experiment Journal, settings,
// purchase confirmations with animated 3D previews, coin pops, toasts and banners.
import * as THREE from 'three';
import { ITEMS, ITEM, CATEGORIES, RARITIES } from './data/items.js';
import { COSMETIC, COSMETIC_TYPES } from './data/cosmetics.js';
import { LABS } from './data/labs.js';
import { COMBOS } from './data/combos.js';
import { ACHIEVEMENTS, CHALLENGE_POOL, CHALLENGE_REWARD, xpForLevel, MAX_LEVEL, MAX_PRESTIGE } from './data/progress.js';
import { buildModel } from './models.js';
import { drawFace } from './bolt.js';
import * as Save from './save.js';

const ICON = {
  coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffd23f" stroke="#b8860b" stroke-width="2"/><path d="M13 6l-4 7h3l-1 5 4-7h-3z" fill="#b8860b"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zm8.9 4.6l-1.8-.4a7.6 7.6 0 00-.7-1.7l1-1.6-1.8-1.8-1.6 1a7.6 7.6 0 00-1.7-.7l-.4-1.8h-2.5l-.4 1.8a7.6 7.6 0 00-1.7.7l-1.6-1-1.8 1.8 1 1.6a7.6 7.6 0 00-.7 1.7l-1.8.4v2.5l1.8.4c.2.6.4 1.2.7 1.7l-1 1.6 1.8 1.8 1.6-1c.5.3 1.1.5 1.7.7l.4 1.8h2.5l.4-1.8c.6-.2 1.2-.4 1.7-.7l1.6 1 1.8-1.8-1-1.6c.3-.5.5-1.1.7-1.7l1.8-.4z"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 4h7a2 2 0 012 2v14a2 2 0 00-2-2H4zm16 0h-5a2 2 0 00-2 2v14a2 2 0 012-2h5z"/></svg>',
  wrench: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M21 7a5 5 0 01-7 4.6L6.4 19.2a2 2 0 01-2.8-2.8L11.2 9A5 5 0 0117 2l-3 3 1 3 3 1z"/></svg>',
  bot: '<svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12" rx="3" fill="currentColor"/><rect x="7" y="9" width="10" height="6" rx="1.5" fill="#0d1b24"/><circle cx="10" cy="12" r="1.2" fill="#3ef0ff"/><circle cx="14" cy="12" r="1.2" fill="#3ef0ff"/><path d="M12 6V3" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="3" r="1.5" fill="#ff4f4f"/></svg>',
  flask: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 2h6v2h-1v5l5.5 9.5A2 2 0 0117.8 21H6.2a2 2 0 01-1.7-2.5L10 9V4H9z"/><path d="M7.5 16h9l1.3 2.5H6.2z" fill="#5fd38d"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M5 12a7 7 0 1 0 2-5M5 4v4h4"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
};
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 10000 ? Math.round(n / 1000) + 'K' : n.toLocaleString();
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const KIND_TEXT = { prop: 'Drops into the lab. Tap again for more.', launcher: 'Aims at Bolt and fires while switched on.', fixture: 'A machine for the lab. Tap to switch it on or off.', liquid: 'Fills the tank. Throw Bolt in.', field: 'Changes the laws of the lab while it is on.', weather: 'Weather inside the lab.', creature: 'Little visitors with minds of their own.', theme: 'Transforms the whole lab.', combo: 'A legendary machine: several experiments in one.' };

export class UI {
  constructor(game, root) {
    this.game = game; this.root = root; this.panel = null; this.thumbs = new Map(); this.recent = [];
    root.innerHTML = '';
    // HUD
    this.hud = el('div', 'hud');
    this.hud.innerHTML = `<div class="hud-left"><div class="pill coins" id="coins">${ICON.coin}<b>0</b></div><div class="pill level"><span class="lv">LV <b id="lvl">1</b></span><div class="xp"><i id="xp"></i></div></div></div>
      <div class="brand"><i>WRECK<span>LAB</span></i></div>
      <div class="hud-right"><button class="ib" id="journalBtn" aria-label="Experiment Journal">${ICON.book}</button><button class="ib" id="settingsBtn" aria-label="Settings">${ICON.gear}</button></div>`;
    root.append(this.hud);
    this.quick = el('div', 'quick'); root.append(this.quick);
    this.bar = el('div', 'bar');
    this.bar.innerHTML = `<button class="big" id="equipBtn">${ICON.wrench}<span>Equipment</span></button><button class="big" id="boltBtn">${ICON.bot}<span>Customize</span></button><button class="big" id="labsBtn">${ICON.flask}<span>Labs</span></button><button class="big alt" id="resetBtn">${ICON.reset}<span>Reset</span></button>`;
    root.append(this.bar);
    this.fx = el('div', 'fxlayer'); root.append(this.fx);
    this.toasts = el('div', 'toasts'); root.append(this.toasts);
    const $ = id => root.querySelector('#' + id);
    $('equipBtn').onclick = () => this.open('equip'); $('boltBtn').onclick = () => this.open('bolt'); $('labsBtn').onclick = () => this.open('labs');
    $('journalBtn').onclick = () => this.open('journal'); $('settingsBtn').onclick = () => this.open('settings');
    $('resetBtn').onclick = () => { this.game.resetLab(); this.renderQuick(); this.toast('Lab reset. Everything is switched off.'); };
    this.coinsEl = $('coins'); this.lvlEl = $('lvl'); this.xpEl = $('xp');
    this.shownCoins = game.save.coins; this.renderQuick();
    if (game.save.firstRun) this.welcome();
  }
  sfx(n = 'ui') { this.game.audio.unlock(); this.game.audio.play(n); }
  update(dt) {
    const s = this.game.save; this.shownCoins += (s.coins - this.shownCoins) * Math.min(1, dt * 8); if (Math.abs(s.coins - this.shownCoins) < 0.5) this.shownCoins = s.coins;
    this.coinsEl.querySelector('b').textContent = fmt(Math.round(this.shownCoins));
    this.lvlEl.textContent = s.level + (s.prestige ? ` ★${s.prestige}` : ''); this.xpEl.style.width = (s.level >= MAX_LEVEL ? 100 : Math.min(100, s.xp / xpForLevel(s.level) * 100)) + '%';
    for (const b of this.quick.children) b.classList.toggle('on', this.game.gadgets.isOn(b.dataset.id));
  }
  // recently used equipment for one-tap access
  renderQuick() {
    const s = this.game.save, ids = [...new Set([...this.recent, ...s.usedItems.slice().reverse(), ...s.items])].filter(id => s.items.includes(id)).slice(0, 8);
    this.quick.innerHTML = ''; if (!ids.length) { this.quick.classList.add('empty'); return; } this.quick.classList.remove('empty');
    for (const id of ids) { const it = ITEM[id], b = el('button', 'q'); b.dataset.id = id; b.title = it.name; b.style.setProperty('--rc', RARITIES[it.rarity].color); b.append(this.thumb(it)); b.onclick = () => this.useItem(id); this.quick.append(b); }
  }
  useItem(id) {
    const r = this.game.useItem(id); this.recent = [id, ...this.recent.filter(x => x !== id)].slice(0, 8);
    if (r === 'on' || r === 'spawned') this.renderQuick();
    if (this.panel && this.panel.kind === 'equip') this.refresh();
  }
  // ---------- thumbnails: little 3D renders for objects, badges for everything else ----------
  thumb(it) {
    if (this.thumbs.has(it.id)) { const i = new Image(); i.src = this.thumbs.get(it.id); i.alt = ''; return i; }
    const model = it.kind === 'prop' ? it.p : it.kind === 'launcher' && it.p.proj ? it.p.proj : null;
    let url;
    if (model) { url = this.render3D(model); }
    else { // a badge: rarity-coloured tile, the category's symbol and what kind of gadget it is
      const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), col = RARITIES[it.rarity].color, cat = CATEGORIES.find(x => x.id === it.cat);
      const gr = g.createLinearGradient(0, 0, 0, 96); gr.addColorStop(0, col); gr.addColorStop(1, '#0f2930'); g.fillStyle = gr; g.beginPath(); g.roundRect(6, 6, 84, 84, 18); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.stroke();
      g.save(); g.globalAlpha = 0.18; g.fillStyle = '#000'; for (let i = -96; i < 96; i += 16) { g.beginPath(); g.moveTo(i, 96); g.lineTo(i + 10, 96); g.lineTo(i + 106, 0); g.lineTo(i + 96, 0); g.fill(); } g.restore();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 44px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillStyle = '#ffffff'; g.fillText(cat.icon, 48, 42); g.shadowColor = 'transparent';
      const tag = { launcher: 'LAUNCHER', fixture: 'MACHINE', liquid: 'LIQUID', field: 'FIELD', weather: 'WEATHER', creature: 'CREATURE', theme: 'THEME', combo: 'MEGA' }[it.kind] || '';
      g.font = 'bold 12px system-ui, sans-serif'; const tw = g.measureText(tag).width + 12; g.fillStyle = 'rgba(10,26,31,0.85)'; g.beginPath(); g.roundRect(48 - tw / 2, 68, tw, 17, 8); g.fill(); g.fillStyle = '#ffd23f'; g.fillText(tag, 48, 77); url = c.toDataURL(); }
    this.thumbs.set(it.id, url); const i = new Image(); i.src = url; i.alt = ''; return i;
  }
  previewRenderer() {
    if (!this.pr) { this.pr = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); this.pr.setSize(160, 160); this.pr.outputColorSpace = THREE.SRGBColorSpace; this.pr.toneMapping = THREE.ACESFilmicToneMapping;
      this.ps = new THREE.Scene(); this.ps.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.5); d.position.set(2, 3, 4); this.ps.add(d); this.pc = new THREE.PerspectiveCamera(35, 1, 0.01, 100); }
    return this.pr;
  }
  frameModel(m) { const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3()).length(), c = box.getCenter(new THREE.Vector3()); m.position.sub(c); this.pc.position.set(0, size * 0.35, size * 1.55); this.pc.lookAt(0, 0, 0); }
  render3D(p) { const r = this.previewRenderer(), m = buildModel(p); m.rotation.set(0.4, 0.6, 0); this.ps.add(m); this.frameModel(m); r.render(this.ps, this.pc); const url = r.domElement.toDataURL(); this.ps.remove(m); return url; }

  // ---------- panels ----------
  open(kind, tab) {
    this.sfx(); this.close(true);
    const p = this.panel = { kind, tab, el: el('div', 'panel ' + kind) };
    p.el.innerHTML = `<div class="ph"><h2></h2><div class="wallet">${ICON.coin}<b></b></div><button class="ib close" aria-label="Close">${ICON.close}</button></div><div class="tabs"></div><div class="pb"></div>`;
    p.el.querySelector('.close').onclick = () => this.close(); this.root.append(p.el); requestAnimationFrame(() => p.el.classList.add('show'));
    if (kind === 'bolt') { this.game.world.camPosSaved = this.game.world.camPos.clone(); this.game.world.camPos.set(0, 2.6, 7.5); this.game.resetBolt(); }
    this.refresh();
  }
  close(quick) {
    const p = this.panel; if (!p) return; this.panel = null; this.stopPreview();
    if (p.kind === 'bolt' && this.game.world.camPosSaved) { this.game.world.camPos.copy(this.game.world.camPosSaved); this.game.world.resize(); }
    p.el.classList.remove('show'); setTimeout(() => p.el.remove(), quick ? 0 : 220);
  }
  tabs(list, cur, onPick) {
    const t = this.panel.el.querySelector('.tabs'); t.innerHTML = '';
    for (const [id, label] of list) { const b = el('button', 'tab' + (id === cur ? ' on' : ''), label); b.onclick = () => { this.sfx(); onPick(id); }; t.append(b); }
  }
  refresh() {
    const p = this.panel; if (!p) return; const s = this.game.save, body = p.el.querySelector('.pb'), h2 = p.el.querySelector('h2');
    p.el.querySelector('.wallet b').textContent = fmt(s.coins); body.innerHTML = '';
    const lvl = s.level + s.prestige * MAX_LEVEL;
    if (p.kind === 'equip') {
      h2.textContent = 'Equipment'; p.tab = p.tab || 'owned';
      const owned = ITEMS.filter(i => s.items.includes(i.id)).length;
      this.tabs([['owned', `Mine (${owned})`], ...CATEGORIES.map(c => [c.id, `${c.icon} ${c.name}`])], p.tab, id => { p.tab = id; this.refresh(); });
      const list = p.tab === 'owned' ? ITEMS.filter(i => s.items.includes(i.id)) : ITEMS.filter(i => i.cat === p.tab);
      if (p.tab === 'owned' && !list.length) body.append(el('p', 'empty', 'Nothing yet. Pick a category above: your coins can already buy a <b>Basketball</b> in Bouncy.'));
      if (p.tab === 'owned' && list.length) body.append(el('p', 'hint', `Tap to use. Up to ${this.game.maxActive()} gadgets can run at once; objects drop straight in.`));
      const grid = el('div', 'grid'); body.append(grid);
      for (const it of list) {
        const own = s.items.includes(it.id), locked = lvl < it.level, on = this.game.gadgets.isOn(it.id), c = el('button', 'card' + (own ? ' own' : '') + (on ? ' on' : '') + (locked && !own ? ' locked' : ''));
        c.style.setProperty('--rc', RARITIES[it.rarity].color); c.append(this.thumb(it));
        c.append(el('span', 'nm', it.name), el('span', 'rt', RARITIES[it.rarity].name));
        c.append(el('span', 'pr', own ? (on ? 'ON' : it.kind === 'prop' ? 'DROP' : 'USE') : locked ? `${ICON.lock} Lv ${it.level}` : `${ICON.coin}${fmt(it.price)}`));
        c.onclick = () => own ? this.useItem(it.id) : this.confirmItem(it);
        grid.append(c);
      }
    } else if (p.kind === 'bolt') {
      h2.textContent = 'Customize Bolt'; p.tab = p.tab || 'skin';
      this.tabs(COSMETIC_TYPES.map(t => [t.type, t.name]), p.tab, id => { p.tab = id; this.refresh(); });
      const T = COSMETIC_TYPES.find(t => t.type === p.tab), grid = el('div', 'grid'); body.append(grid);
      for (const c of T.list) {
        const own = s.cosmetics.includes(c.id); if (c.prestige && !own) continue;
        const worn = s.look[T.slot] === c.id, locked = lvl < c.level, card = el('button', 'card cos' + (own ? ' own' : '') + (worn ? ' on' : '') + (locked && !own ? ' locked' : ''));
        card.append(this.cosmeticIcon(c), el('span', 'nm', c.name), el('span', 'pr', worn ? 'WEARING' : own ? 'WEAR' : locked ? `${ICON.lock} Lv ${c.level}` : `${ICON.coin}${fmt(c.price)}`));
        card.onclick = () => own ? (this.game.equip(c.id), this.refresh()) : this.confirmCosmetic(c);
        grid.append(card);
      }
    } else if (p.kind === 'labs') {
      h2.textContent = 'Laboratories'; this.tabs([], null, () => {});
      const grid = el('div', 'grid wide'); body.append(grid);
      for (const L of LABS) {
        const own = s.labs.includes(L.id), here = s.lab === L.id, locked = lvl < L.level, card = el('button', 'card lab' + (own ? ' own' : '') + (here ? ' on' : '') + (locked && !own ? ' locked' : ''));
        const sw = el('div', 'labsw'); sw.style.background = `linear-gradient(180deg, ${L.wall} 0 55%, ${L.accent} 55% 60%, ${L.floor} 60%)`; sw.innerHTML = `<i style="background:${L.light}"></i>`;
        card.append(sw, el('span', 'nm', L.name), el('span', 'pr', here ? 'YOU ARE HERE' : own ? 'GO' : locked ? `${ICON.lock} Lv ${L.level}` : `${ICON.coin}${fmt(L.price)}`));
        card.onclick = () => { if (here) return; if (own) { this.game.setLab(L.id); this.close(); this.toast(`Welcome to the ${L.name}!`); } else this.confirm({ title: L.name, desc: 'A whole new lab with its own look, sounds and a special interactive feature.', price: L.price, level: L.level, visual: sw.cloneNode(true), buy: () => this.game.buyLab(L.id) }); };
        grid.append(card);
      }
    } else if (p.kind === 'journal') this.renderJournal(body, h2);
    else if (p.kind === 'settings') this.renderSettings(body, h2);
  }
  cosmeticIcon(c) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 72; const g = cv.getContext('2d'); g.fillStyle = '#16343c'; g.fillRect(0, 0, 72, 72);
    if (c.type === 'skin') { g.fillStyle = c.body; g.beginPath(); g.roundRect(14, 12, 44, 40, 9); g.fill(); g.fillStyle = c.screen; g.fillRect(20, 18, 32, 22); g.fillStyle = c.glow || '#3ef0ff'; g.fillRect(26, 25, 5, 5); g.fillRect(41, 25, 5, 5); g.fillStyle = c.accent; g.fillRect(14, 54, 44, 8); g.fillStyle = c.joint; g.fillRect(30, 4, 12, 8); }
    else if (c.type === 'shirt') { if (c.style === 'none') { g.strokeStyle = '#557'; g.lineWidth = 4; g.beginPath(); g.moveTo(16, 16); g.lineTo(56, 56); g.stroke(); } else { g.fillStyle = c.color; g.beginPath(); g.moveTo(22, 14); g.lineTo(50, 14); g.lineTo(64, 26); g.lineTo(56, 34); g.lineTo(52, 30); g.lineTo(52, 60); g.lineTo(20, 60); g.lineTo(20, 30); g.lineTo(16, 34); g.lineTo(8, 26); g.closePath(); g.fill(); g.fillStyle = c.color2; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText(c.number || '★', 36, 46); } }
    else if (c.type === 'face') { const f = document.createElement('canvas'); f.width = 128; f.height = 96; drawFace(f.getContext('2d'), c, null, 0, c.color); g.drawImage(f, 4, 12, 64, 48); }
    else if (c.type === 'hat' || c.type === 'acc') { g.fillStyle = c.color || '#555'; if (c.model === 'none') { g.strokeStyle = '#557'; g.lineWidth = 4; g.beginPath(); g.moveTo(16, 16); g.lineTo(56, 56); g.stroke(); } else { g.beginPath(); g.ellipse(36, 44, 26, 8, 0, 0, 7); g.fill(); g.beginPath(); g.roundRect(20, 16, 32, 28, 8); g.fill(); g.fillStyle = c.color2 || '#fff'; g.fillRect(20, 34, 32, 6); } }
    else if (c.type === 'anim') { g.fillStyle = '#ffd23f'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♫', 36, 38); }
    else if (c.type === 'fx') { (c.colors || ['#557']).forEach((col, i) => { g.fillStyle = col; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(14 + ((i * 17 + k * 23) % 46), 12 + ((i * 29 + k * 13) % 48), 4, 0, 7); g.fill(); } }); }
    return cv;
  }
  confirmItem(it) {
    const visual = el('div', 'visual'); const p = it.kind === 'prop' ? it.p : it.kind === 'launcher' && it.p.proj ? it.p.proj : null;
    if (p) this.livePreview(visual, p); else visual.append(this.thumb(it));
    this.confirm({ title: it.name, sub: `${RARITIES[it.rarity].name} · ${CATEGORIES.find(c => c.id === it.cat).name}`, color: RARITIES[it.rarity].color, desc: KIND_TEXT[it.kind], price: it.price, level: it.level, visual,
      buy: () => this.game.buyItem(it.id), after: () => { this.toast(`${it.name} added to your equipment!`, 'gold'); this.renderQuick(); } });
  }
  confirmCosmetic(c) { const v = el('div', 'visual'); v.append(this.cosmeticIcon(c)); this.confirm({ title: c.name, sub: COSMETIC_TYPES.find(t => t.type === c.type).name.replace(/s$/, ''), desc: 'Stays yours forever. Mix and match with anything.', price: c.price, level: c.level, visual: v, buy: () => this.game.buyCosmetic(c.id), after: () => this.game.equip(c.id) }); }
  livePreview(host, p) { // a slowly spinning 3D model in the purchase window
    const r = this.previewRenderer(), m = buildModel(p); this.ps.add(m); this.frameModel(m); const cv = document.createElement('canvas'); cv.width = cv.height = 160; host.append(cv); const ctx = cv.getContext('2d');
    const spin = () => { if (!this.previewing) return; m.rotation.y += 0.02; m.rotation.x = 0.35; r.render(this.ps, this.pc); ctx.clearRect(0, 0, 160, 160); ctx.drawImage(r.domElement, 0, 0); requestAnimationFrame(spin); };
    this.stopPreview(); this.previewing = { m }; spin();
  }
  stopPreview() { if (this.previewing) { this.ps.remove(this.previewing.m); this.previewing = null; } }
  confirm(o) {
    const s = this.game.save, lvl = s.level + s.prestige * MAX_LEVEL, can = s.coins >= o.price && lvl >= o.level;
    const m = el('div', 'modal'); m.innerHTML = `<div class="box"><div class="vis"></div><h3></h3><div class="sub"></div><p></p><div class="cost">${ICON.coin}<b>${fmt(o.price)}</b></div><div class="why"></div><div class="row"><button class="btn ghost">Not now</button><button class="btn buy">Buy</button></div></div>`;
    m.querySelector('.vis').append(o.visual); m.querySelector('h3').textContent = o.title; m.querySelector('.sub').textContent = o.sub || ''; if (o.color) m.querySelector('.sub').style.color = o.color; m.querySelector('p').textContent = o.desc || '';
    const why = m.querySelector('.why'), buy = m.querySelector('.buy');
    if (lvl < o.level) why.textContent = `Unlocks at level ${o.level}.`; else if (s.coins < o.price) why.textContent = `You need ${fmt(o.price - s.coins)} more coins.`;
    buy.disabled = !can; const done = () => { m.remove(); this.stopPreview(); };
    m.querySelector('.ghost').onclick = () => { this.sfx(); done(); }; m.onclick = e => { if (e.target === m) done(); };
    buy.onclick = () => { const r = o.buy(); if (r === 'ok') { done(); o.after && o.after(); this.refresh(); this.coinsEl.classList.add('spend'); setTimeout(() => this.coinsEl.classList.remove('spend'), 400); } else { this.game.audio.play('error'); } };
    this.root.append(m);
  }
  renderJournal(body, h2) {
    const s = this.game.save, p = this.panel; h2.textContent = 'Experiment Journal'; p.tab = p.tab || 'combos';
    const found = Object.keys(s.combos).length, ach = Object.keys(s.achievements).length;
    this.tabs([['combos', `Discoveries ${found}/${COMBOS.length}`], ['challenges', 'Challenges'], ['achievements', `Achievements ${ach}/${ACHIEVEMENTS.length}`], ['stats', 'Stats']], p.tab, id => { p.tab = id; this.refresh(); });
    if (p.tab === 'combos') {
      body.append(el('p', 'hint', 'Run equipment at the same time to discover combinations. Hidden ones show as ??? until you find them.'));
      const list = el('div', 'list'); body.append(list);
      for (const c of [...COMBOS].sort((a, b) => (!!s.combos[b.id]) - (!!s.combos[a.id]))) {
        const got = !!s.combos[c.id], row = el('div', 'row-item' + (got ? ' got' : ''));
        row.innerHTML = `<div class="dot">${got ? '★' : c.hidden ? '?' : '·'}</div><div><b></b><small></small></div><span class="rw">${ICON.coin}${c.reward}</span>`;
        row.querySelector('b').textContent = got || !c.hidden ? c.name : '???'; row.querySelector('small').textContent = got ? 'Discovered!' : c.hint; list.append(row);
      }
    } else if (p.tab === 'challenges') {
      this.game.ensureChallenges();
      for (const [label, kind] of [['Daily', 'daily'], ['Weekly', 'weekly']]) {
        body.append(el('h4', null, `${label} challenges <small>${kind === 'daily' ? 'new ones every day' : 'new ones every week'} · no penalty for missing one</small>`));
        const list = el('div', 'list'); body.append(list);
        for (const ch of s.challenges[kind] || []) { const def = CHALLENGE_POOL.find(c => c.id === ch.id); if (!def) continue; const prog = Math.min(ch.target, this.game.challengeProgress(ch)), row = el('div', 'row-item' + (ch.done ? ' got' : ''));
          row.innerHTML = `<div class="dot">${ch.done ? '✓' : '!'}</div><div><b></b><div class="bar"><i style="width:${prog / ch.target * 100}%"></i></div><small>${prog} / ${ch.target}</small></div><span class="rw">${ICON.coin}${CHALLENGE_REWARD[kind]}</span>`;
          row.querySelector('b').textContent = def.text(ch.target); list.append(row); }
      }
    } else if (p.tab === 'achievements') {
      const list = el('div', 'list'); body.append(list);
      const sorted = [...ACHIEVEMENTS].sort((a, b) => (!!s.achievements[a.id]) - (!!s.achievements[b.id]) || this.game.getStat(b.stat) / b.target - this.game.getStat(a.stat) / a.target);
      for (const a of sorted) { const got = !!s.achievements[a.id], v = Math.min(a.target, this.game.getStat(a.stat)), row = el('div', 'row-item' + (got ? ' got' : ''));
        row.innerHTML = `<div class="dot">${got ? '🏆' : '·'}</div><div><b></b><small></small>${got ? '' : `<div class="bar"><i style="width:${v / a.target * 100}%"></i></div>`}</div><span class="rw">${ICON.coin}${fmt(a.reward)}</span>`;
        row.querySelector('b').textContent = a.name; row.querySelector('small').textContent = a.desc + (got ? '' : ` (${fmt(v)} / ${fmt(a.target)})`); list.append(row); }
    } else {
      const st = this.game.stats, rows = [['Level', `${s.level}${s.prestige ? ` (prestige ${s.prestige})` : ''}`], ['Coins earned', fmt(Math.floor(st.coinsEarned || 0))], ['Equipment owned', `${s.items.length} / ${ITEMS.length}`], ['Cosmetics owned', `${s.cosmetics.length - 7}`], ['Labs owned', `${s.labs.length} / ${LABS.length}`],
        ['Times Bolt was thrown', fmt(st.tosses || 0)], ['Bonks', fmt(st.impacts || 0)], ['Huge impacts', fmt(st.bigImpacts || 0)], ['Objects dropped', fmt(st.spawned || 0)], ['Fastest throw', `${Math.round(st.maxSpeed || 0)} m/s`], ['Highest flight', `${(st.maxHeight || 0).toFixed(1)} m`], ['Time experimenting', `${Math.floor((st.playSeconds || 0) / 60)} min`]];
      const t = el('div', 'stats'); for (const [k, v] of rows) t.append(el('span', null, k), el('b', null, v)); body.append(t);
    }
  }
  renderSettings(body, h2) {
    const s = this.game.save, st = s.settings; h2.textContent = 'Settings'; this.tabs([], null, () => {});
    const box = el('div', 'settings'); body.append(box);
    for (const [k, label] of [['music', 'Music'], ['sfx', 'Sound effects'], ['voice', "Bolt's voice"]]) {
      const r = el('label', 'set'); r.innerHTML = `<span>${label}</span><input type="range" min="0" max="1" step="0.05" value="${st[k]}">`; r.querySelector('input').oninput = e => { st[k] = +e.target.value; this.game.audio.applyVolumes(); this.game.persist(); }; box.append(r);
    }
    const hp = el('label', 'set'); hp.innerHTML = `<span>Vibration (phones)</span><input type="checkbox" ${st.haptics ? 'checked' : ''}>`; hp.querySelector('input').onchange = e => { st.haptics = e.target.checked; this.game.persist(); this.game.audio.buzz(30); }; box.append(hp);
    const q = el('div', 'set'); q.innerHTML = '<span>Graphics</span><div class="seg"></div>'; for (const lv of ['low', 'medium', 'high']) { const b = el('button', st.quality === lv ? 'on' : '', lv[0].toUpperCase() + lv.slice(1)); b.onclick = () => { st.quality = lv; this.game.world.setQuality(lv); this.game.persist(); this.refresh(); }; q.querySelector('.seg').append(b); } box.append(q);
    if (s.level >= MAX_LEVEL && s.prestige < MAX_PRESTIGE) { const pr = el('button', 'btn buy', `Prestige (${s.prestige + 1}/${MAX_PRESTIGE})`); pr.onclick = () => { const skin = this.game.prestige(); if (skin) { this.toast(`Prestige! You unlocked the ${skin.name} skin and +10% coins forever.`, 'gold'); this.refresh(); } }; box.append(el('p', 'hint', 'You reached level 500! Prestige starts your level over at 1 for an exclusive skin and +10% coins. You keep everything you own.'), pr); }
    const about = el('p', 'hint', 'Your progress saves automatically on this device and works offline. No ads, no real-money purchases.'); box.append(about);
    const wipe = el('button', 'btn danger', 'Erase all progress'); let armed = false; wipe.onclick = () => { if (!armed) { armed = true; wipe.textContent = 'Tap again to erase everything'; return; } Save.wipe(); location.reload(); }; box.append(wipe);
  }
  // ---------- feedback ----------
  coinPop(pt, n, label) {
    const t = el('div', 'pop', `+${n}${label ? ` <em>${label}</em>` : ''}`); t.style.left = pt.x + 'px'; t.style.top = pt.y + 'px'; this.fx.append(t); setTimeout(() => t.remove(), 1100);
    const target = this.coinsEl.getBoundingClientRect(), k = Math.min(6, 1 + Math.floor(n / 6));
    for (let i = 0; i < k; i++) { const c = el('div', 'flycoin', ICON.coin); c.style.left = pt.x + 'px'; c.style.top = pt.y + 'px'; this.fx.append(c);
      requestAnimationFrame(() => requestAnimationFrame(() => { c.style.transitionDelay = i * 50 + 'ms'; c.style.transform = `translate(${target.left + 14 - pt.x + (Math.random() - 0.5) * 30}px, ${target.top + 14 - pt.y}px) scale(0.6)`; c.style.opacity = '0.2'; }));
      setTimeout(() => c.remove(), 900 + i * 50); }
    this.coinsEl.classList.remove('bump'); void this.coinsEl.offsetWidth; this.coinsEl.classList.add('bump');
  }
  toast(text, kind) { const t = el('div', 'toast' + (kind ? ' ' + kind : '')); t.textContent = text; this.toasts.append(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3100); while (this.toasts.children.length > (innerWidth < 560 ? 2 : 3)) this.toasts.firstChild.remove(); }
  banner(title, sub, cls) { // one big banner at a time; the rest wait their turn
    (this.bannerQ = this.bannerQ || []).push([title, sub, cls]); if (!this.bannerBusy) this.nextBanner(); }
  nextBanner() { const n = this.bannerQ.shift(); this.bannerBusy = !!n; if (!n) return; this.showBanner(...n); setTimeout(() => this.nextBanner(), this.bannerQ.length ? 1600 : 2900); }
  showBanner(title, sub, cls) { const b = el('div', 'banner ' + (cls || '')); b.innerHTML = `<small></small><b></b>`; b.querySelector('small').textContent = sub; b.querySelector('b').textContent = title; if (this.curBanner) this.curBanner.remove(); this.curBanner = b; this.fx.append(b); setTimeout(() => b.remove(), 2900); }
  discover(c) { this.banner(c.name, c.hidden ? 'HIDDEN DISCOVERY!' : 'NEW DISCOVERY!', 'disc'); if (this.panel && this.panel.kind === 'journal') this.refresh(); }
  achievement(a) { this.toast(`🏆 ${a.name} · +${fmt(a.reward)}`, 'gold'); }
  levelUp(level, unlocks) { this.banner(`Level ${level}`, 'LEVEL UP!', 'lvl'); if (unlocks.length) setTimeout(() => this.toast(`Unlocked: ${unlocks.slice(0, 3).join(', ')}${unlocks.length > 3 ? ' and more' : ''}`, 'gold'), 1200); if (this.panel) this.refresh(); }
  welcome() {
    const m = el('div', 'modal'); m.innerHTML = `<div class="box welcome"><div class="logo">WRECK<span>LAB</span></div><p>Meet <b>Bolt</b>, the clumsiest robot in the lab.</p>
      <ul><li><b>Drag</b> Bolt (or anything) to pick it up. Let go while moving to <b>throw</b> it.</li><li>Scroll, or twist with two fingers, to <b>spin</b> what you're holding.</li><li>Every bonk, bounce and experiment earns <b>coins</b>. Doing the same thing again pays less, so keep trying new things.</li><li>Open <b>Equipment</b> to buy your first gadget, and mix gadgets to fill your <b>Experiment Journal</b>.</li></ul>
      <button class="btn buy">Start experimenting</button></div>`;
    m.querySelector('button').onclick = () => { this.game.audio.unlock(); this.game.save.firstRun = false; this.game.persist(true); m.remove(); this.game.audio.play('beep', { mood: 'excited' }); };
    this.root.append(m);
  }
}
