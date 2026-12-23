#!/usr/bin/env python3
"""Adds avatars to the Pulsebox home page (public/index.html). Usage: python3 hub-avatar.py public/index.html

- A "Make your avatar" card at the very top of the home page (under the header), for signed-in players who have no avatar yet.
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
  .av-card { position: relative; display: flex; align-items: center; gap: 18px; margin: 0 0 18px; padding: 18px 20px; border-radius: 18px; overflow: hidden;
    background: radial-gradient(120% 140% at 0% 0%, rgba(198,255,61,.18), transparent 55%), linear-gradient(135deg, #1b1f2c, #121521); border: 1px solid rgba(198,255,61,.35); }
  .av-card[hidden] { display: none; }
  .av-card .av-art { flex: none; width: 76px; height: 76px; border-radius: 50%; display: grid; place-items: center; background: linear-gradient(135deg, var(--pink, #ff2e88), var(--cyan, #29e0ff)); box-shadow: 0 8px 24px rgba(0,0,0,.35); }
  .av-card .av-art svg { width: 44px; height: 44px; }
  .av-card .av-txt { flex: 1; min-width: 0; }
  .av-card h2 { margin: 0 0 4px; font-size: 22px; }
  .av-card p { margin: 0; color: var(--muted, #9aa2ad); }
  .av-card .av-btns { display: flex; gap: 8px; flex-wrap: wrap; }
  .av-card .av-go { padding: 12px 18px; border-radius: 12px; border: 0; background: var(--lime, #c6ff3d); color: #0a0c12; font-weight: 800; font-size: 15px; cursor: pointer; }
  .av-card .av-later { padding: 12px 14px; border-radius: 12px; border: 1px solid var(--edge, #2a2f3d); background: none; color: var(--text, #fff); font-weight: 700; cursor: pointer; }
  @media (max-width: 640px) { .av-card { flex-wrap: wrap; } .av-card .av-art { width: 56px; height: 56px; } .av-card .av-btns { width: 100%; } .av-card .av-go { flex: 1; } }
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
</style>
"""

CARD = """<section class="av-card" id="avCard" hidden aria-labelledby="avCardTitle">
      <span class="av-art" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 16 0v1"/></svg></span>
      <div class="av-txt"><h2 id="avCardTitle">Make your avatar</h2><p>Pick your look step by step. It becomes your profile picture all over Pulsebox.</p></div>
      <div class="av-btns"><button class="av-go" type="button" data-av="start">Create my avatar</button><button class="av-later" type="button" data-av="later">Not now</button></div>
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
  const icon = () => { const a = get(), s = a && a.pfp && a.pfp.icon; return typeof s === 'string' && /^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(s) ? s : ''; };
  const user = () => { try { return window.pbxUser ? window.pbxUser() : null; } catch (e) { return null; } };
  let ready = false;
  window.pbxAvIcon = () => { const s = icon(); return s ? '<img class="av av-img" src="' + s + '" alt="">' : ''; };
  window.pbxAvBlock = () => { const s = icon(), h = has(); return '<div class="am-av">' + (s ? '<img src="' + s + '" alt="Your avatar">' : '<span class="am-av-none" aria-hidden="true">?</span>') +
    '<div><b>' + (h ? 'Your avatar' : 'No avatar yet') + '</b><button class="alt" type="button" data-av="' + (h ? 'edit' : 'new') + '">' + (h ? 'Edit avatar' : 'Create my avatar') + '</button></div></div>'; };
  function later() { try { return sessionStorage.getItem('av-later') === '1'; } catch (e) { return false; } }
  function refresh() {
    const c = $('avCard'); if (c) c.hidden = !(ready && user() && !has() && !later());
    const b = document.querySelector('#acctBtn.in .av:not(.av-img)'); if (b && icon()) b.outerHTML = window.pbxAvIcon();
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
"""

put('<main id="home" class="home">', '\n    ' + CARD, before=False)   # first thing on the home page, under the header
s = s.rstrip() + '\n' + CSS + SCRIPT
old = """b.innerHTML = `<span class="av">${esc(name[0].toUpperCase())}</span>"""
assert s.count(old) == 1, 'account button'
s = s.replace(old, """b.innerHTML = `${(window.pbxAvIcon && window.pbxAvIcon()) || '<span class="av">' + esc(name[0].toUpperCase()) + '</span>'}""")
put('account you use on Pulsebox.</p>', "${window.pbxAvBlock ? window.pbxAvBlock() : ''}", before=False)
open(p, 'w', encoding='utf8').write(s)
print('avatars added to', p)
