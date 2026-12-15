// Versioned local save. On Pulsebox, signed-in players' localStorage is synced to their account by the hub,
// so this also follows them across devices. Competitive data (ranked results, multiplayer leaderboards) must be
// validated by a server and is not stored here (see ROADMAP.md, Phase 4).
import { DEFAULT_BINDINGS } from '../input/input.js';

const KEY = 'rttn.save';
export const SAVE_VERSION = 1;

export function defaultSave() {
  return {
    version: SAVE_VERSION,
    settings: {
      quality: guessQuality(), dynamicResolution: true, showFps: false, camera: 'broadcast', cameraSmooth: 4,
      volume: { master: 0.8, sfx: 0.9, crowd: 0.7, music: 0.5 }, commentary: true, hints: true, autoSwitch: true, defAssist: true, replays: true,
    },
    bindings: DEFAULT_BINDINGS,
    quickPlay: { size: 5, team: 'lincoln', opp: 'cedar', court: 'lincoln-gym', rules: 'highschool', minutes: 3, difficulty: 'pro' },
    career: null, // My Journey (src/career/career.js), one slot
    records: { games: 0, wins: 0, losses: 0, bestPoints: 0, bestGrade: null, practice: { makes: 0, attempts: 0, bestStreak: 0 } },
  };
}

function guessQuality() {
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 4;
  if (mem <= 4 || cores <= 4) return 'low';
  return 'medium';
}

// Upgrade older saves step by step instead of throwing careers away.
const MIGRATIONS = {
  // 1: s => { ...; s.version = 2; return s; },
};
export function migrate(s) {
  const base = defaultSave();
  if (!s || typeof s !== 'object') return base;
  while (s.version < SAVE_VERSION && MIGRATIONS[s.version]) s = MIGRATIONS[s.version](s);
  // fill in anything new with defaults (deep merge of plain objects)
  const merge = (d, v) => { if (Array.isArray(d)) return Array.isArray(v) ? v : d; if (d && typeof d === 'object') { const o = { ...d }; if (v && typeof v === 'object') for (const k of Object.keys(v)) o[k] = k in d ? merge(d[k], v[k]) : v[k]; return o; } return v === undefined ? d : v; };
  const out = merge(base, s); out.version = SAVE_VERSION;
  // bindings: keep only known actions, with array values
  for (const k of Object.keys(DEFAULT_BINDINGS)) if (!Array.isArray(out.bindings[k])) out.bindings[k] = DEFAULT_BINDINGS[k];
  return out;
}
export function loadSave() {
  try { return migrate(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return defaultSave(); }
}
export function writeSave(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
}
