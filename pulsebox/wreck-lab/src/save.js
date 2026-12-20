// Saving: one versioned object in localStorage, written a moment after anything changes.
// Purchases go through buy(), which checks ownership and balance first, so nothing is bought twice and coins are never lost.
import { STARTING_COINS } from './data/items.js';

const KEY = 'wreckLab.save';
export const DEFAULT = () => ({
  v: 1, coins: STARTING_COINS, level: 1, xp: 0, prestige: 0,
  items: [], cosmetics: ['skin:scrap-classic', 'shirt:no-shirt', 'hat:no-hat', 'acc:none', 'face:happy', 'anim:standard-wobble', 'fx:no-effect'],
  look: { skin: 'skin:scrap-classic', shirt: 'shirt:no-shirt', hat: 'hat:no-hat', acc: 'acc:none', face: 'face:happy', anim: 'anim:standard-wobble', fx: 'fx:no-effect' },
  labs: ['abandoned-laboratory'], lab: 'abandoned-laboratory',
  combos: {}, achievements: {}, stats: {}, usedItems: [], seenItems: [],
  challenges: null,
  settings: { music: 0.6, sfx: 0.9, voice: 0.8, haptics: true, quality: 'auto', tips: true },
  firstRun: true,
});
export function load() {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
  const d = DEFAULT(); if (!s || typeof s !== 'object') return d;
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  s.settings = { ...d.settings, ...s.settings }; s.look = { ...d.look, ...s.look };
  for (const k of ['items', 'cosmetics', 'labs', 'usedItems', 'seenItems']) if (!Array.isArray(s[k])) s[k] = d[k];
  for (const c of d.cosmetics) if (!s.cosmetics.includes(c)) s.cosmetics.push(c);
  if (!Number.isFinite(s.coins) || s.coins < 0) s.coins = 0;
  return s;
}
let timer = null;
export function persist(s, now) {
  clearTimeout(timer);
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode: keep playing without saving */ } };
  if (now) write(); else timer = setTimeout(write, 400);
}
export function wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
