#!/usr/bin/env python3
"""Adds avatars to the Pulsebox home page (public/index.html). Usage: python3 hub-avatar.py public/index.html

- A big "Make your avatar" banner (avatar lineup in pulsebox/avatar-studio/site/media/avatar-crew.webp, served at /media/avatar-crew.webp: one scene, the crowd and the two in suits) at the very top of the home page (under the header), for everyone: "Create my avatar", or "Edit my avatar" once there is one. "Not now" hides it for the visit.
  It opens the step-by-step creator (avatar-studio.html?site=1&wizard=1) full screen. Once the player saves,
  the card is gone for them (on every device: the avatar is kept under the 'avatar' key, which the page
  already copies to the player's account with the rest of their saves).
- The account button shows the avatar instead of the initial.
- The profile (account box) shows the avatar with "Edit avatar", which opens the full studio (?site=1).
"""
import sys

p = sys.argv[1]
s = open(p, encoding='utf8').read()
assert 'id="avCard"' not in s, 'already added'


def put(anchor, new, before=True):
    global s
    assert s.count(anchor) == 1, 'anchor not found once: ' + anchor[:60]
    s = s.replace(anchor, new + anchor if before else anchor + new)


CSS = r"""
<style id="av-style">
  /* the banner: big title, glowing button, a lineup of avatars made with the creator, sparkles and a moving light on the edge */
  .av-card { position: relative; isolation: isolate; display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); align-items: end; gap: 10px; margin: 0 0 22px; min-height: 380px;
    padding: 34px 34px 0 40px; border-radius: 26px; overflow: hidden; color: #fff;
    background: radial-gradient(60% 90% at 78% 100%, rgba(198,255,61,.32), transparent 70%), radial-gradient(50% 80% at 100% 0%, rgba(255,46,136,.38), transparent 70%),
      radial-gradient(70% 90% at 0% 100%, rgba(41,224,255,.28), transparent 70%), linear-gradient(135deg, #2a1259 0%, #161a3a 55%, #0b1a2e 100%);
    box-shadow: 0 18px 50px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.06) inset; }
  .av-card[hidden] { display: none; }
  .av-card::before { content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit; padding: 2px; pointer-events: none;
    background: conic-gradient(from var(--av-a, 0deg), #c6ff3d, #29e0ff, #ff2e88, #ffb020, #c6ff3d);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: av-ring 6s linear infinite; }
  @property --av-a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
  @keyframes av-ring { to { --av-a: 360deg; } }
  /* a big crowd far behind everything, even the words: dimmed, and fading out toward the top */
  /* one picture behind everything: the crowd across the whole banner, the two in suits standing in front on the right */
  .av-card .av-bg { position: absolute; inset: 0; z-index: 0; width: 100%; height: 100%; object-fit: cover; object-position: 100% 100%; pointer-events: none; }
  .av-card .av-txt::before { content: ''; position: absolute; inset: -30px -40px -10px -60px; z-index: -1; background: radial-gradient(closest-side, rgba(14,12,38,.82), rgba(14,12,38,.55) 60%, transparent); pointer-events: none; }
  .av-card p, .av-card .av-meta { text-shadow: 0 1px 3px rgba(0,0,0,.9), 0 0 12px rgba(0,0,0,.7); }
  .av-card .av-txt { align-self: center; padding-bottom: 34px; position: relative; z-index: 2; }
  .av-card .av-new { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: #c6ff3d; color: #0a0c12; font: 800 13px/1 'Chakra Petch', 'Barlow', system-ui, sans-serif; letter-spacing: .08em; box-shadow: 0 0 22px rgba(198,255,61,.6); }
  .av-card h2 { margin: 14px 0 10px; font: 700 clamp(34px, 5vw, 58px)/1 'Chakra Petch', 'Barlow', system-ui, sans-serif; text-transform: uppercase; letter-spacing: .01em; text-shadow: 0 4px 24px rgba(0,0,0,.4); }
  .av-card h2 em { font-style: normal; background: linear-gradient(90deg, #c6ff3d, #29e0ff 55%, #ff8fc4); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .av-card p { margin: 0 0 22px; max-width: 440px; font-size: 17px; line-height: 1.45; color: rgba(255,255,255,.86); }
  .av-card .av-btns { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .av-card .av-go { position: relative; overflow: hidden; display: inline-flex; align-items: center; gap: 10px; padding: 17px 28px; border-radius: 16px; border: 0; cursor: pointer;
    background: linear-gradient(180deg, #d8ff6e, #b6f21f); color: #0a0c12; font: 800 19px/1 'Barlow', system-ui, sans-serif; letter-spacing: .01em;
    box-shadow: 0 10px 30px rgba(198,255,61,.45), 0 0 0 4px rgba(198,255,61,.18); animation: av-pulse 2.4s ease-in-out infinite; transition: transform .15s; }
  .av-card .av-go:hover { transform: translateY(-2px) scale(1.03); }
  .av-card .av-go:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
  .av-card .av-go::after { content: ''; position: absolute; top: 0; bottom: 0; width: 40%; left: -60%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.75), transparent); transform: skewX(-20deg); animation: av-shine 3.2s ease-in-out infinite; }
  .av-card .av-go b { font-size: 22px; transition: transform .2s; } .av-card .av-go:hover b { transform: translateX(4px); }
  .av-card .av-meta { font-size: 14px; color: rgba(255,255,255,.7); font-weight: 600; }
  @keyframes av-pulse { 0%, 100% { box-shadow: 0 10px 30px rgba(198,255,61,.4), 0 0 0 4px rgba(198,255,61,.16); } 50% { box-shadow: 0 12px 40px rgba(198,255,61,.65), 0 0 0 9px rgba(198,255,61,.08); } }
  @keyframes av-shine { 0%, 55% { left: -60%; } 85%, 100% { left: 130%; } }
  .av-card .av-crew { position: relative; z-index: 1; align-self: end; display: flex; justify-content: center; min-width: 0; }
  .av-card .av-crew::before { content: ''; position: absolute; left: 8%; right: 8%; bottom: 6%; height: 70%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,255,255,.28), transparent); filter: blur(6px); z-index: -1; }
  .av-card .av-crew img { display: block; width: auto; max-width: 100%; max-height: 400px; height: auto; margin-top: 18px; animation: av-float 5s ease-in-out infinite; filter: drop-shadow(0 14px 24px rgba(0,0,0,.45)); }
  @keyframes av-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
  .av-card .av-spark { position: absolute; width: 10px; height: 10px; z-index: 1; pointer-events: none; background: #fff; clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%); animation: av-twinkle 2.6s ease-in-out infinite; opacity: 0; }
  .av-card .s1 { left: 54%; top: 16%; } .av-card .s2 { left: 88%; top: 22%; width: 14px; height: 14px; animation-delay: .7s; background: #c6ff3d; } .av-card .s3 { left: 70%; top: 8%; animation-delay: 1.3s; background: #29e0ff; }
  .av-card .s4 { left: 46%; top: 70%; animation-delay: 1.9s; width: 8px; height: 8px; } .av-card .s5 { left: 95%; top: 60%; animation-delay: .4s; background: #ff8fc4; } .av-card .s6 { left: 34%; top: 12%; animation-delay: 2.2s; width: 7px; height: 7px; }
  @keyframes av-twinkle { 0%, 100% { opacity: 0; transform: scale(.4) rotate(0deg); } 50% { opacity: 1; transform: scale(1) rotate(45deg); } }
  .av-card .av-x { position: absolute; top: 14px; right: 16px; z-index: 3; padding: 7px 12px; border-radius: 999px; border: 1px solid rgba(255,255,255,.22); background: rgba(10,12,18,.35); color: rgba(255,255,255,.85); font: 700 13px 'Barlow', system-ui, sans-serif; cursor: pointer; backdrop-filter: blur(4px); }
  .av-card .av-x:hover { background: rgba(10,12,18,.6); color: #fff; }
  @media (max-width: 760px) {
    .av-card { grid-template-columns: minmax(0, 1fr); padding: 22px 20px 0; min-height: 0; text-align: center; }
    .av-card .av-crew { order: -1; margin: 12px -6px 0; } .av-card .av-crew img { max-height: 190px; margin-top: 4px; }
    .av-card h2 { margin: 10px 0 8px; font-size: 34px; } .av-card .av-go { padding: 15px 22px; font-size: 18px; } .av-card p { margin-bottom: 16px; }
    .av-card .av-txt { padding-bottom: 22px; } .av-card p { display: none; }
    .av-card .av-btns { justify-content: center; } .av-card .av-go { width: 100%; justify-content: center; }
    .av-card .av-x { top: 10px; right: 10px; }
    .av-card { padding-top: 270px; } /* the picture at its natural shape (813px wide at 280px tall), placed so the point between the two in suits (x 1370 of 1800, 619px in)
       sits in the middle, but never so far left that its right edge leaves a gap */
    .av-card .av-bg { height: 280px; width: auto; max-width: none; bottom: auto; right: auto; left: max(calc(50% - 619px), calc(100% - 813px)); object-fit: fill; -webkit-mask: linear-gradient(#000 80%, transparent); mask: linear-gradient(#000 80%, transparent); }
  }
  @media (prefers-reduced-motion: reduce) { .av-card::before, .av-card .av-go, .av-card .av-go::after, .av-card .av-crew img, .av-card .av-spark { animation: none; } .av-card .av-spark { opacity: .7; } }
  .av-ov { position: fixed; inset: 0; z-index: 2147483000; background: #0a0c12; }
  .av-ov[hidden] { display: none; }
  .av-ov iframe { width: 100%; height: 100%; border: 0; display: block; }
  body.av-open { overflow: hidden; }
  .acct-btn .av.av-img { object-fit: cover; padding: 0; background: #1b1f2c; }
  .am-av { display: flex; align-items: center; gap: 14px; margin: 12px 0; padding: 12px; border-radius: 14px; background: rgba(255,255,255,.04); border: 1px solid var(--edge, #2a2f3d); }
  .am-av img, .am-av .am-av-none { width: 72px; height: 72px; border-radius: 50%; flex: none; }
  .am-av .am-av-none { display: grid; place-items: center; background: linear-gradient(135deg, var(--pink, #ff2e88), var(--cyan, #29e0ff)); font-size: 30px; font-weight: 800; color: #fff; }
  .am-av b { display: block; margin-bottom: 6px; }
  .am-av .alt { margin: 0; }
  .am-id { margin: 8px 0 4px; } .am-id button { width: 100%; }
  .am-id code { display: block; margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: rgba(255,255,255,.08); font: 600 13px/1.3 ui-monospace, monospace; word-break: break-all; user-select: all; -webkit-user-select: all; }
</style>
"""

CARD = """<section class="av-card" id="avCard" hidden aria-labelledby="avCardTitle">
      <span class="av-spark s1"></span><span class="av-spark s2"></span><span class="av-spark s3"></span><span class="av-spark s4"></span><span class="av-spark s5"></span><span class="av-spark s6"></span>
      <div class="av-txt"><span class="av-new">&#10022; NEW</span><h2 id="avCardTitle">Make your <em>avatar</em></h2>
        <p>Pick your face, hair, outfit and style, step by step. It becomes your picture everywhere on Pulsebox.</p>
        <div class="av-btns"><button class="av-go" type="button" data-av="start">Create my avatar <b aria-hidden="true">&rarr;</b></button><span class="av-meta">Free &middot; takes about a minute</span></div></div>
      <img class="av-bg" src="/media/avatar-crew.webp?v=2" width="1800" height="620" alt="A big crowd of avatars, with two in front in all-black suits with the Pulsebox logo, one fixing his tie with both hands and one with a lime lanyard checking his iced-out watch" decoding="async">
      <button class="av-x" type="button" data-av="later">Not now</button>
    </section>
    """

SCRIPT = r"""
<div class="av-ov" id="avOv" hidden role="dialog" aria-modal="true" aria-label="Avatar creator"><iframe id="avFrame" title="Avatar creator"></iframe></div>
<script id="av-script">
/* AVATARS: the creator runs on this site in a frame (avatar-studio.html). The avatar is kept under 'avatar' in this
   site's storage, which the account code copies to the player's account like any game save. */
(() => {
  const K = 'avatar', $ = id => document.getElementById(id);
  const get = () => { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } };
  const has = () => { const a = get(); return !!(a && a.cfg); };
  const icon = () => { const a = get(), s = a && a.pfp && a.pfp.icon; return typeof s === 'string' && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(s) ? s : ''; };
  const user = () => { try { return window.pbxUser ? window.pbxUser() : null; } catch (e) { return null; } };
  let ready = false;
  window.pbxAvIcon = () => { const s = icon(); return s ? '<img class="av av-img" src="' + s + '" alt="">' : ''; };
  window.pbxAvBlock = () => { const s = icon(), h = has(); return '<div class="am-av">' + (s ? '<img src="' + s + '" alt="Your avatar">' : '<span class="am-av-none" aria-hidden="true">?</span>') +
    '<div><b>' + (h ? 'Your avatar' : 'No avatar yet') + '</b><button class="alt" type="button" data-av="' + (h ? 'edit' : 'new') + '">' + (h ? 'Edit avatar' : 'Create my avatar') + '</button></div></div>' +
    '<div class="am-id"><button class="alt" type="button" data-avid="copy">Copy my account ID</button><code id="amId" hidden></code></div>'; };
  function later() { try { return sessionStorage.getItem('av-later') === '1'; } catch (e) { return false; } }
  function refresh() {
    const c = $('avCard'); if (c) c.hidden = !(ready && !later());
    if (c) { const h = has(), g = c.querySelector('.av-go');   // players who have an avatar see "Edit my avatar" instead
      $('avCardTitle').innerHTML = (h ? 'Your' : 'Make your') + ' <em>avatar</em>'; g.dataset.av = h ? 'edit' : 'start'; g.innerHTML = (h ? 'Edit' : 'Create') + ' my avatar <b aria-hidden="true">&rarr;</b>';
      c.querySelector('.av-meta').textContent = h ? 'Change it any time' : 'Free \u00b7 takes about a minute';
      c.querySelector('.av-txt p').textContent = h ? 'New hair, sunglasses and more. Change your look any time; it is your picture everywhere on Pulsebox.' : 'Pick your face, hair, outfit and style, step by step. It becomes your picture everywhere on Pulsebox.'; }
    const b = document.querySelector('#acctBtn.in .av:not(.av-img)'); if (b && icon()) b.outerHTML = window.pbxAvIcon();
    const i = icon(); if (i) document.querySelectorAll('#acctBtn .av-img, .am-av img').forEach(m => { if (m.src !== i) m.src = i; });
    upgrade();
  }
  // avatars saved before the sharper picture: redraw it once from the saved look, in a hidden frame (the creator does the drawing)
  let upgrading = false;
  function upgrade() {
    const a = get(); if (upgrading || !user() || !a || !a.cfg || (a.pfp && a.pfp.iv >= 4 && icon())) return;
    upgrading = true; const f = document.createElement('iframe'); f.hidden = true; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.title = 'Avatar picture';
    f.src = '/avatar-studio.html?site=1&upgrade=1'; document.body.appendChild(f); setTimeout(() => f.remove(), 30000);
  }
  function open(mode) {
    if (!user()) { if (window.pbxSignIn) window.pbxSignIn('Sign in to make your avatar.'); return; }
    $('avFrame').src = '/avatar-studio.html?site=1' + (mode === 'edit' ? '' : '&wizard=1');
    $('avOv').hidden = false; document.body.classList.add('av-open');
  }
  function close() { $('avOv').hidden = true; document.body.classList.remove('av-open'); $('avFrame').src = 'about:blank'; refresh(); }
  window.pbxOpenAvatar = open;
  addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data) return;
    const t = e.data.pbx;
    if (t === 'avatar-done' || t === 'avatar-saved') { close(); const b = document.querySelector('#acctBtn.in .av'); if (b && icon()) b.outerHTML = window.pbxAvIcon(); }
    else if (t === 'avatar-close') close();
    else if (t === 'avatar-icon') { document.querySelectorAll('iframe[src*="upgrade=1"]').forEach(f => f.remove()); refresh(); }
  });
  // "Copy my account ID": the account's id (not the email, not secret, can't sign in) so the owner can send it for the owner-only items
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-avid]'); if (!b) return;
    const u = user(), id = u && u.uid; if (!id) return;
    const show = $('amId'); if (show) { show.textContent = id; show.hidden = false; }
    let ok = false; try { await navigator.clipboard.writeText(id); ok = true; } catch (x) {}
    b.textContent = ok ? 'Copied! Paste it where you need it' : 'Here is your account ID:';
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-av]'); if (!b) return;
    const k = b.dataset.av;
    if (k === 'later') { try { sessionStorage.setItem('av-later', '1'); } catch (x) {} refresh(); return; }
    const m = $('acctModal'); if (m) m.hidden = true;
    open(k === 'edit' ? 'edit' : 'wizard');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('avOv').hidden) close(); });
  // the card waits for the account's saves to arrive, so a player who made an avatar on another device never sees it
  addEventListener('pbx-sync-done', () => { ready = true; refresh(); });
  addEventListener('pbx-auth', () => setTimeout(refresh, 60));
  addEventListener('pbx-synced', refresh);
  setTimeout(() => { ready = true; refresh(); }, 5000);
})();
</script>
<style>
  /* the leaderboard: a player's avatar where their level badge would be */
  .lvt.lv-av { width: 30px; height: 30px; min-width: 30px; margin: 0; padding: 0; border-radius: 50%; overflow: hidden; background: #1b1f2c; box-shadow: 0 0 0 1.5px var(--lime); animation: avPop .3s ease; }
  .lvt.lv-av::before { content: none; } .lvt.lv-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
  /* always the size of the level badge it stands in for, so no row grows and no name shifts */
  .lb-mini .lvt.lv-av, .xlb-list .lvt.lv-av { width: 24px; height: 24px; min-width: 24px; margin: -1px 0; } .lbv-you .lvt.lv-av { width: 34px; height: 34px; min-width: 34px; }
  .lvt.lv-av img { transform: scale(1.42); transform-origin: 50% 34%; }
  /* one width for avatars and level badges, so the names line up */
  .lbv-row { grid-template-columns: 52px 34px 1fr auto auto auto; } .lbv-row .lvt { justify-self: center; } .lb-mini .row .lvt { margin-inline: 2px; } .lb-mini .row .lvt.lv-av { margin-inline: 2px; }
  @media (max-width: 600px) { .lbv-row { grid-template-columns: 34px 34px 1fr auto; } }
/* phones: the whole header on one line, with small buttons */
  @media (max-width: 560px) {
    header.top { gap: 8px; padding: 8px 10px 8px 12px; } header.top .logo { gap: 8px; margin-right: auto; min-width: 0; } header.top .logo .mark { width: 30px; height: 30px; } header.top .logo .word { font-size: clamp(16px, 5.4vw, 22px); }
    header.top .bug-top { width: 36px; height: 36px; padding: 0; justify-content: center; font-size: 15px; } header.top .lvl-btn { padding: 2px; border-radius: 10px; } header.top .lvl-btn .lv { width: 30px; height: 30px; border-radius: 8px; font-size: 14px; } header.top .lvl-btn .pen { width: 14px; height: 14px; line-height: 14px; font-size: 8px; right: -4px; bottom: -4px; }
    header.top .acct-btn { height: 36px; padding: 0 10px; font-size: 13px; } header.top .acct-btn.in { position: relative; width: 36px; padding: 0; justify-content: center; } header.top .acct-btn.in .av { width: 26px; height: 26px; } header.top .acct-btn.in .sync { position: absolute; right: 1px; bottom: 1px; box-shadow: 0 0 0 2px var(--bg); }
  }
  @media (max-width: 345px) { header.top { gap: 5px; padding: 8px; } header.top .logo { gap: 6px; } header.top .logo .word { font-size: 14px; } header.top .acct-btn { padding: 0 8px; } }
  .pod .av .pod-av { grid-area: 1/1; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block; animation: avPop .3s ease; }
  @keyframes avPop { from { transform: scale(.7); opacity: 0; } } @media (prefers-reduced-motion: reduce) { .lvt.lv-av, .pod .av .pod-av { animation: none; } }
</style>
<script>
/* avatars on the leaderboard. The board sends each player's avatar choices (never a picture); a hidden copy of the avatar
   studio draws them, once each. Until a picture is ready, or when a player has no avatar, the level badge shows. */
(() => {
  const V = 'v1:', pics = new Map(), want = new Map(); let frame = null, ready = false, asked = new Set();
  const keyOf = p => { const t = (p.name || '') + JSON.stringify(p.av); let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return V + (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  const OK = d => typeof d === 'string' && /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(d);
  const pic = k => { if (pics.has(k)) return pics.get(k); let d = ''; try { d = sessionStorage.getItem('av-lb-' + k) || ''; } catch (e) {} if (!OK(d)) return ''; pics.set(k, d); return d; };
  const ask = (k, p) => { if (asked.has(k)) return; asked.add(k); want.set(k, { k, name: p.name, cfg: p.av }); clearTimeout(ask.t); ask.t = setTimeout(flush, 30); };
  function flush() {
    if (!want.size) return;
    if (!frame) { frame = document.createElement('iframe'); frame.hidden = true; frame.tabIndex = -1; frame.setAttribute('aria-hidden', 'true'); frame.title = 'Leaderboard avatars'; frame.src = '/avatar-studio.html?site=1&render=1'; document.body.appendChild(frame); return; }
    if (!ready) return; frame.contentWindow.postMessage({ pbx: 'avatar-render', list: [...want.values()] }, location.origin); want.clear();
  }
  addEventListener('message', e => {
    if (e.origin !== location.origin || !frame || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.pbx === 'avatar-render-ready') { ready = true; flush(); }
    else if (e.data.pbx === 'avatar-rendered' && OK(e.data.icon)) { const k = String(e.data.k); pics.set(k, e.data.icon); try { sessionStorage.setItem('av-lb-' + k, e.data.icon); } catch (x) {}
      document.querySelectorAll('[data-avk="' + CSS.escape(k) + '"]').forEach(el => { if (el.classList.contains('lvt')) { el.classList.add('lv-av'); el.innerHTML = '<img src="' + e.data.icon + '" alt="">'; } else if (!el.querySelector('.pod-av')) letter(el, e.data.icon); }); }
  });
  const letter = (el, d) => { [...el.childNodes].forEach(n => { if (n.nodeType === 3) n.remove(); }); el.insertAdjacentHTML('beforeend', '<img class="pod-av" src="' + d + '" alt="">'); };
  // the badge in a row: the avatar, or the level
  window.pbxLbFace = p => { const lv = +p.level || 1; if (!p.av) return '<span class="lvt">' + lv + '</span>'; const k = keyOf(p), d = pic(k); if (!d) ask(k, p);
    return '<span class="lvt' + (d ? ' lv-av' : '') + '" data-avk="' + k + '" title="Level ' + lv + '">' + (d ? '<img src="' + d + '" alt="">' : lv) + '</span>'; };
  // the big circle on the podium: the avatar, or the first letter of the name
  window.pbxLbPod = (p, l) => { if (!p.av) return ['', l]; const k = keyOf(p), d = pic(k); if (!d) ask(k, p); return [' data-avk="' + k + '"', d ? '<img class="pod-av" src="' + d + '" alt="">' : l]; };

  // tell the board about this player's own avatar: after making or changing it, and once for avatars made before this
  let busy = false;
  async function push() {
    let a = null; try { a = JSON.parse(localStorage.getItem('avatar') || 'null'); } catch (e) {}
    const u = window.pbxUser && window.pbxUser(); if (busy || !u || !a || !a.cfg || !window.pbxToken) return;
    const sig = keyOf({ name: u.uid, av: a.cfg }); try { if (localStorage.getItem('av-board') === sig) return; } catch (e) {}
    busy = true;
    try { const t = await window.pbxToken(); if (t) { const r = await fetch('/api/players/avatar', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t }, body: JSON.stringify({ cfg: a.cfg }) });
      if (r.ok) { localStorage.setItem('av-board', sig); if (window.pbxBoardShow && !document.getElementById('leaderboard').hidden) window.pbxBoardShow(); } else if (r.status === 429) setTimeout(push, 4000); } } catch (e) {}
    busy = false;
  }
  addEventListener('pbx-sync-done', () => setTimeout(push, 500));
  addEventListener('pbx-auth', () => setTimeout(push, 6000)); setTimeout(push, 7000);   // in case the saves never finish arriving, or they did before this was listening
  addEventListener('message', e => { if (e.origin === location.origin && e.data && (e.data.pbx === 'avatar-done' || e.data.pbx === 'avatar-saved')) setTimeout(push, 300); });
})();
</script>
"""

put('<main id="home" class="home">', '\n    ' + CARD, before=False)   # first thing on the home page, under the header
s = s.rstrip() + '\n' + CSS + SCRIPT
old = """b.innerHTML = `<span class="av">${esc(name[0].toUpperCase())}</span>"""
assert s.count(old) == 1, 'account button'
s = s.replace(old, """b.innerHTML = `${(window.pbxAvIcon && window.pbxAvIcon()) || '<span class="av">' + esc(name[0].toUpperCase()) + '</span>'}""")
# the leaderboard: avatars in place of the level badge (rows, the small lists, your own card), and in the podium's circles
for old, new in [
    ('<span class="lvt">${p.level}</span><span class="n">', '${window.pbxLbFace(p)}<span class="n">'),
    ('<span class="lvt">${me.level}</span>${esc(me.name)}', '${window.pbxLbFace(me)}${esc(me.name)}'),
]:
    assert s.count(old) == (3 if 'p.level' in old else 1), 'leaderboard: ' + old
    s = s.replace(old, new)
old = "return p ? `<div class=\"pod p${r}\"><div class=\"av\">"
assert s.count(old) == 1 and s.count('${esc(p.name[0].toUpperCase())}</div><div class="nm">') == 1, 'podium'
s = s.replace(old, "const [pk, pf] = p ? window.pbxLbPod(p, esc(p.name[0].toUpperCase())) : []; return p ? `<div class=\"pod p${r}\"><div class=\"av\"${pk}>").replace('${esc(p.name[0].toUpperCase())}</div><div class="nm">', '${pf}</div><div class="nm">')
put('account you use on Pulsebox.</p>', "${window.pbxAvBlock ? window.pbxAvBlock() : ''}", before=False)
open(p, 'w', encoding='utf8').write(s)
print('avatars added to', p)
