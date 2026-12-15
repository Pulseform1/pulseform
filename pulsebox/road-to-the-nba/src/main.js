// Entry point. Embedding: put the page in an <iframe> (allow="fullscreen; gamepad") or load it directly.
// Optional runtime config (no secrets ever live in the client): window.RTTN_CONFIG = { backendUrl: 'https://...' }
// backendUrl is reserved for Phase 4 (multiplayer rooms, cloud careers, leaderboards).
import { Game } from './game.js';

function boot() {
  const dom = { app: document.getElementById('app'), canvas: document.getElementById('c'), hud: document.getElementById('hud'), menu: document.getElementById('menu'), mini: document.getElementById('mini') };
  let ok = true;
  try { const t = document.createElement('canvas'); ok = !!(t.getContext('webgl2') || t.getContext('webgl')); } catch (e) { ok = false; }
  const loading = document.getElementById('loading');
  if (!ok) { loading.innerHTML = '<div class="logo">Road to the NBA</div><p style="text-align:center;color:#9aa3b5;max-width:360px">This game needs WebGL. Turn on hardware acceleration in your browser settings, or try another browser.</p>'; return; }
  window.rttn = new Game(dom);
  loading.style.opacity = '0'; setTimeout(() => loading.remove(), 450);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
