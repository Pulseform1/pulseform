/* Shared by the online multiplayer games: the lobby (your name, play with bots, create or join a room by its 4-letter code,
   who is in, start) and the room connection (/api/room/CODE, relayed by the Rooms Durable Object in api.js).
   The first player in a room is the host: the host picks the seats and starts every match.
   A game fills in MP.opts and calls MP.show() from GAME.reset():
     { max, min, bots: seats to fill with bots (0 = none), solo: label of the offline button (false = none),
       config(): match settings the host sends, onStart(cfg, roster), onMsg(m), onLeave(id), onHost(id),
       onClose(): when set, a Back button (and Escape) closes the lobby, leaving any room, and this is called,
       custom: true for a game that draws its own lobby (no lobby box; it calls MP.create(), MP.join(code), MP.players()),
       onRoster(): someone joined, left or became host; onStatus(text): a connection message for the player,
       rejoin: true to get back into the same room by itself when the connection drops in the middle of a game (the game
         hears onDrop(true) when it drops, onRejoin(oldId, newId) when it is back, or onDrop(false) then onLeave(-1) when
         it gives up); everyone else hears the usual leave, then { t: 'mp-rejoin', old } from the new id }
   While a room is open the connection pings itself every 25 s, so a quiet lobby is never dropped as idle.
   A game with rejoin also keeps its own count of who is really there: everyone sends a heartbeat to the room every 2 s,
   anyone silent for 7 s is gone (a connection that died without closing stays listed on the server for minutes), and the
   host is the lowest id still there, which every device works out the same way.
   roster: [{ id, name, col, bot, seat }] in seat order, the same on every device. Bots are run by the host. */
const MP = (() => {
  const COLS = ['#ff4d6d', '#3ec5ff', '#ffd23f', '#5cf28a', '#c77dff', '#ff9f43', '#f2f2f2', '#ff7ad9'];
  const BOTS = ['Bot Blip', 'Bot Zap', 'Bot Mango', 'Bot Pixel', 'Bot Turbo', 'Bot Noodle', 'Bot Ziggy'];
  const WSHOST = /^https?:/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.host : 'box.pulseform.org';
  const opts = {};
  // ?room=CODE (from the hub's Play with friends): skip the title screen and walk straight into that room
  const AUTO = (() => { try { const q = new URLSearchParams(location.search).get('room') || ''; return /^[A-Za-z0-9]{4}$/.test(q) ? q.toUpperCase() : ''; } catch (e) { return ''; } })();
  let autoDone = false;
  let ws = null, me = 0, host = 0, code = '', pending = null, box = null, name = '', rejoin = null;   // rejoin: { old, n } while getting back in after a drop
  const players = new Map(), skinOf = new Map();
  const mySkin = () => (typeof K !== 'undefined' && K.save && K.save.skin) || 0;
  try { name = localStorage.getItem('pbx-mp-name') || ''; } catch (e) {}
  const $m = id => document.getElementById('mp-' + id), esc = s => String(s).replace(/[<>&"]/g, '');
  const online = () => !!(ws && ws.readyState === 1 && me);
  /* ---------- MENU START: the look of the lobby. tools/mp-menu.mjs puts this part into pages that carry an older mp.js, so it
     only uses what every version has: opts, list(), online(), me, host, code, name, COLS, connect, saveName, leave, start, send ---------- */
  // everyone's player icon: yours is the avatar made on the Pulsebox home page. A small copy goes to the others in the room
  const icons = new Map(), ICON_OK = d => typeof d === 'string' && d.length < 9000 && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d);
  let myIcon = '', iconAsked = false;
  function iconLoad() {
    if (iconAsked) return; iconAsked = true;
    try {
      const a = JSON.parse(localStorage.getItem('avatar') || 'null'), src = a && a.pfp && a.pfp.icon; if (typeof src !== 'string' || !/^data:image\/(webp|png|jpeg);base64,/.test(src)) return;
      const im = new Image(); im.onload = () => { try {
        const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, 96, 96);
        for (const q of [.85, .6, .4]) { const d = c.toDataURL('image/webp', q); if (ICON_OK(d)) { myIcon = d; break; } }
        refresh(); iconSend();
      } catch (e) {} }; im.src = src;
    } catch (e) {}
  }
  function iconSend(to) { if (!myIcon || opts.custom || !online()) return; const m = { t: 'mp-icon', d: myIcon }; if (to) m.to = to; send(m); }
  function iconGot(m) { if (m.from && ICON_OK(m.d)) { icons.set(m.from, m.d); if (box && !box.hidden) refresh(); } }
  const faceOf = (nm, icon, col) => icon ? `<span class="mp-face" style="--c:${col}"><img src="${icon}" alt=""></span>` : `<span class="mp-face" style="--c:${col}"><b>${esc((String(nm || '').trim()[0] || '?').toUpperCase())}</b></span>`;
  const SVG = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I_BACK = SVG('<path d="M15 5l-7 7 7 7"/>'), I_PEN = SVG('<path d="M4 20l1-4L16.500 4.500l3 3L8 19z"/>'), I_PLUS = SVG('<path d="M12 5v14M5 12h14"/>'), I_IN = SVG('<path d="M14 4h5v16h-5M4 12h10M10 8l4 4-4 4"/>'),
    I_COPY = SVG('<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V4.500H4.500V16H8"/>'), I_LINK = SVG('<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>'),
    I_CROWN = SVG('<path d="M4 17.500L3 8l5 3.500L12 5l4 6.500L21 8l-1 9.500z"/>'), I_BOT = SVG('<rect x="5" y="9" width="14" height="10" rx="3"/><path d="M12 9V5M9.500 14h.01M14.500 14h.01"/>');
  const MENU_CSS = `
#mp-box{backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);background:radial-gradient(90% 70% at 50% 0,color-mix(in srgb,var(--accent) 12%,transparent),transparent 70%),rgba(5,7,13,.72);font-family:Nunito,system-ui,-apple-system,'Segoe UI',sans-serif}
#mp-box .card{--ln:color-mix(in srgb,currentColor 13%,transparent);--fl:color-mix(in srgb,currentColor 6%,transparent);--fl2:color-mix(in srgb,currentColor 11%,transparent);width:min(460px,100%);max-width:none;padding:20px;border-radius:24px;border:1px solid var(--ln);background:linear-gradient(180deg,rgba(24,28,42,.97),rgba(12,14,23,.97));box-shadow:0 30px 80px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.07);text-align:left;touch-action:pan-y;scrollbar-width:thin;animation:mpIn .28s cubic-bezier(.2,.9,.3,1)}
@keyframes mpIn{from{opacity:0;transform:translateY(14px) scale(.985)}}
#mp-box svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
#mp-box small{font:700 12px/1.3 Nunito,system-ui,sans-serif;opacity:.62;letter-spacing:0;text-transform:none}
#mp-box .mp-top{display:flex;align-items:flex-start;gap:12px;margin:0 0 16px}
#mp-box .mp-top>div{min-width:0;flex:1}
#mp-box .title{font-size:clamp(23px,5.2vh,30px);line-height:1.05;margin:2px 0 4px;text-shadow:none;letter-spacing:0;overflow-wrap:anywhere}
#mp-box .sub{margin:0;font-size:13.5px;line-height:1.4;font-weight:600}
#mp-box #mp-back{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--fl);border:1px solid var(--ln);padding:0}
#mp-box button{transition:background .15s,border-color .15s,transform .1s,filter .15s}
#mp-box button:active{transform:scale(.98)}
#mp-box #mp-back:hover,#mp-box .mp-t:hover,#mp-box .mp-ch:hover,#mp-box #mp-leave:hover{background:var(--fl2)}
#mp-box .mp-me{display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:18px;background:var(--fl);border:1px solid var(--ln);margin:0 0 14px}
#mp-box .mp-me>div{flex:1;min-width:0}
#mp-box .mp-me>svg{opacity:.45;width:18px;height:18px}
#mp-box .mp-face{--s:38px;position:relative;display:grid;place-items:center;width:var(--s);height:var(--s);flex:none;border-radius:50%;background:color-mix(in srgb,var(--c) 26%,#10131f);box-shadow:0 0 0 2px var(--c);overflow:hidden;color:#fff}
#mp-box .mp-face img{width:100%;height:100%;object-fit:cover;display:block}
#mp-box #mp-list .mp-face img{transform:scale(1.42);transform-origin:50% 34%}
#mp-box .mp-face b{font:900 calc(var(--s)*.46)/1 Nunito,system-ui,sans-serif}
#mp-box .mp-me .mp-face{--s:60px;box-shadow:0 0 0 2.5px var(--c),0 0 22px color-mix(in srgb,var(--c) 38%,transparent)}
#mp-box input{display:block;width:100%;margin:0;border:0;border-radius:0;background:none;color:inherit;font:800 20px/1.25 Nunito,system-ui,sans-serif;text-align:left;padding:2px 0 3px;outline:0;border-bottom:2px solid transparent;user-select:text;-webkit-user-select:text;touch-action:auto}
#mp-box input::placeholder{color:inherit;opacity:.35}
#mp-box #mp-name{background:none!important;border:0!important;border-bottom:2px solid transparent!important;padding:2px 0 3px!important;color:inherit!important}
#mp-box #mp-name:focus{border-bottom-color:var(--accent)!important}
#mp-box #mp-out,#mp-box #mp-in{margin-top:14px}
#mp-box input:focus{border-bottom-color:var(--accent)}
#mp-box .big{font:800 18px/1.2 Nunito,system-ui,sans-serif;padding:15px 18px;border-radius:16px;text-shadow:none;box-shadow:0 10px 28px color-mix(in srgb,var(--accent) 24%,transparent);margin:0}
#mp-box .big:hover{transform:none;filter:brightness(1.08)}
#mp-box .big:disabled{opacity:.4!important;box-shadow:none;cursor:default;filter:none;transform:none}
#mp-box .or{display:flex;align-items:center;gap:12px;margin:16px 0 10px;opacity:1;font:700 12.5px/1 Nunito,system-ui,sans-serif;color:inherit}
#mp-box .or::before,#mp-box .or::after{content:'';flex:1;height:1px;background:var(--ln)}
#mp-box .or span{opacity:.62}
#mp-box .mp-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#mp-box .mp-t{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:14px;border-radius:16px;background:var(--fl);border:1px solid var(--ln);text-align:left;font:800 16px/1.25 Nunito,system-ui,sans-serif}
#mp-box .mp-t i{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;margin:0 0 8px;background:color-mix(in srgb,var(--accent) 18%,transparent);color:var(--accent)}
#mp-box .mp-t.on{border-color:var(--accent)}
#mp-box #mp-joinbox{display:flex;gap:10px;margin:10px 0 0;animation:mpIn .2s}
#mp-box #mp-code{flex:1;min-width:0;padding:11px 0 11px .32em;border-radius:16px;border:1px solid var(--ln);background:rgba(0,0,0,.28);font:900 24px/1.1 Nunito,system-ui,sans-serif;letter-spacing:.32em;text-align:center;text-transform:uppercase}
#mp-box #mp-code::placeholder{letter-spacing:.32em}
#mp-box #mp-code:focus{border-color:var(--accent)}
#mp-box #mp-joingo{width:auto;padding:12px 24px}
#mp-box .mp-room{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:color-mix(in srgb,var(--accent) 9%,transparent);border:1px solid color-mix(in srgb,var(--accent) 34%,transparent)}
#mp-box .mp-room>div:first-child{flex:1;min-width:0}
#mp-box .code{font:900 34px/1.05 Nunito,system-ui,sans-serif;letter-spacing:.16em;color:var(--accent);margin:0;user-select:text;-webkit-user-select:text}
#mp-box .mp-sh{display:grid;gap:7px}
#mp-box .mp-ch{display:flex;align-items:center;gap:7px;padding:8px 12px;border-radius:11px;background:var(--fl);border:1px solid var(--ln);font:800 13px/1.2 Nunito,system-ui,sans-serif;white-space:nowrap}
#mp-box .mp-ch svg{width:16px;height:16px}
#mp-box .mp-cnt{display:flex;justify-content:space-between;margin:15px 2px 8px;font:800 13px/1 Nunito,system-ui,sans-serif}
#mp-box .mp-cnt span:last-child{opacity:.62}
#mp-box #mp-list{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:7px}
#mp-box #mp-list li{display:flex;align-items:center;gap:11px;min-height:54px;padding:7px 12px 7px 9px;margin:0;border-radius:15px;background:var(--fl);border:1px solid var(--ln);font:800 16px/1.2 Nunito,system-ui,sans-serif}
#mp-box #mp-list li>.mp-nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mp-box #mp-list li.me{border-color:color-mix(in srgb,var(--accent) 45%,transparent)}
#mp-box #mp-list li.free{min-height:44px;border-style:dashed;background:none;font-size:14px;font-weight:700}
#mp-box #mp-list li.free>*{opacity:.55}
#mp-box #mp-list li.free .mp-face{--s:28px;background:none;box-shadow:0 0 0 1.5px currentColor;color:inherit}
#mp-box #mp-list li.free .mp-face svg{width:16px;height:16px}
#mp-box .mp-tag{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:99px;background:var(--fl2);font:800 12px/1.3 Nunito,system-ui,sans-serif}
#mp-box .mp-tag svg{width:14px;height:14px}
#mp-box .mp-tag.h{background:rgba(255,190,40,.24)}#mp-box .mp-tag.h svg{color:#eba512}
#mp-box .mp-two+#mp-joinbox+*,#mp-box .card>button{margin-top:12px}
#mp-box .hint{margin:10px 0 0;text-align:center;font-size:13.5px;font-weight:700}
#mp-box #mp-leave{display:block;margin:8px auto 0;padding:9px 16px;border-radius:12px;font:800 14px/1.2 Nunito,system-ui,sans-serif;opacity:.75}
#mp-box .msg{margin:12px 0 0;padding:10px 14px;border-radius:13px;background:rgba(255,190,70,.13);color:#ffd890;text-align:center;font:700 14px/1.35 Nunito,system-ui,sans-serif;min-height:0}
#mp-box .msg:empty{display:none}
#mp-box button:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
#mp-box #mp-in>.mp-r{margin-top:0}
@media (max-width:400px){#mp-box{padding:10px}#mp-box .card{padding:15px}#mp-box .code{font-size:28px}#mp-box .mp-ch{padding:8px 9px}}
@media (max-height:560px) and (min-width:620px){#mp-box{padding:8px 16px}#mp-box .card{width:min(780px,100%);padding:14px 18px}#mp-box .mp-top{margin-bottom:10px}#mp-box .mp-me{padding:8px 12px;margin-bottom:10px}#mp-box .mp-me .mp-face{--s:44px}#mp-box .or{margin:10px 0 8px}#mp-box .mp-t{padding:10px 12px}
#mp-box #mp-in:not([hidden]){display:grid;grid-template-columns:1fr 1.1fr;gap:0 16px;align-items:start}#mp-box #mp-in .mp-l{grid-column:2;grid-row:1/3}#mp-box .mp-cnt{margin-top:2px}#mp-box #mp-list{margin-bottom:0}#mp-box #mp-in .mp-r{margin-top:12px}#mp-box #mp-list li{min-height:44px}}
@media (prefers-reduced-motion:reduce){#mp-box .card,#mp-box #mp-joinbox{animation:none}}`;
  function build() {
    if (box) return;
    const st = document.createElement('style'); st.textContent = MENU_CSS; document.head.appendChild(st);
    box = document.createElement('div'); box.className = 'scr'; box.id = 'mp-box'; box.hidden = true;
    box.innerHTML = `<div class="card"><div class="mp-top"><span><button id="mp-back" aria-label="Back">${I_BACK}</button></span><div><h2 class="title" id="mp-title"></h2><p class="sub" id="mp-sub"></p></div></div>
      <div class="mp-me"><span id="mp-myface"></span><div><small>Playing as</small><input id="mp-name" maxlength="12" placeholder="Your name" aria-label="Your name" autocomplete="off" spellcheck="false"><small id="mp-noicon" hidden>Make an avatar on the Pulsebox home page to show it here</small></div>${I_PEN}</div>
      <div id="mp-out"><button class="big" id="mp-solo"></button><p class="or"><span id="mp-ortxt"></span></p>
        <div class="mp-two"><button class="mp-t" id="mp-create"><i>${I_PLUS}</i>Create a room<small>Get a code to share</small></button><button class="mp-t" id="mp-joinb"><i>${I_IN}</i>Join a room<small>Type a friend's code</small></button></div>
        <div id="mp-joinbox" hidden><input id="mp-code" maxlength="4" placeholder="CODE" aria-label="Room code" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="big" id="mp-joingo">Join</button></div></div>
      <div id="mp-in" hidden><div class="mp-room"><div><small>Room code</small><div class="code" id="mp-codeshow"></div></div><div class="mp-sh"><button class="mp-ch" id="mp-copy">${I_COPY}<span>Copy code</span></button><button class="mp-ch" id="mp-link">${I_LINK}<span>Invite link</span></button></div></div>
        <div class="mp-l"><div class="mp-cnt"><span>Players</span><span id="mp-count"></span></div><ul id="mp-list"></ul></div>
        <div class="mp-r"><button class="big" id="mp-start">Start game</button><p class="hint" id="mp-wait"></p><button id="mp-leave">Leave room</button></div></div>
      <p class="msg" id="mp-msg" role="status"></p></div>`;
    document.body.appendChild(box); iconLoad();
    // a game may add its own button right after the name box: it goes under the player card, full width
    const nm = $m('name'), meRow = box.querySelector('.mp-me'); new MutationObserver(() => { let e; while ((e = nm.nextElementSibling) && e.id !== 'mp-noicon') meRow.after(e); }).observe(nm.parentNode, { childList: true });
    const copy = (id, text) => { const s = $m(id).lastElementChild, was = s.dataset.t || (s.dataset.t = s.textContent), ok = () => { s.textContent = 'Copied!'; setTimeout(() => { s.textContent = was; }, 1500); };
      const old = () => { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; box.appendChild(t); t.select(); let y = false; try { y = document.execCommand('copy'); } catch (e) {} t.remove(); if (y) ok(); else msg(text); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, old); else old(); };
    $m('copy').onclick = () => copy('copy', code); $m('link').onclick = () => copy('link', 'https://box.pulseform.org/#join-' + code);
    for (const id of ['name', 'code']) $m(id).onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { if (id === 'code') $m('joingo').click(); else e.target.blur(); } };
    $m('name').oninput = () => { if (!myIcon) faceMe(); };
    $m('solo').onclick = () => { saveName(); leave(); K.audio && K.audio(); start(); };
    $m('create').onclick = () => { const A = 'BCDFGHJKLMNPQRSTVWXZ'; connect(Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('')); };
    $m('joinb').onclick = () => { $m('joinbox').hidden = false; $m('joinb').classList.add('on'); $m('code').focus(); };
    $m('joingo').onclick = () => { const c = ($m('code').value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 4) return msg('Room codes are 4 letters.'); connect(c); };
    $m('start').onclick = () => { K.audio && K.audio(); start(); };
    $m('leave').onclick = () => { leave(); refresh(); };
    $m('back').onclick = () => close();
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && box && !box.hidden && opts.onClose) { e.stopPropagation(); close(); } }, true);
  }
  function faceMe() { const i = online() ? Math.max(0, list().findIndex(p => p.id === me)) : 0; $m('myface').innerHTML = faceOf($m('name').value || name, myIcon, online() ? COLS[i % 8] : 'var(--accent)'); }
  function refresh() {
    if (opts.onRoster) opts.onRoster();
    if (!box) return;
    const on = online();
    $m('title').textContent = GAME.title; $m('sub').textContent = opts.sub || GAME.tagline;
    if (document.activeElement !== $m('name')) $m('name').value = name; box.querySelector('.mp-me').hidden = on; $m('out').hidden = on; $m('in').hidden = !on;
    $m('solo').hidden = opts.solo === false; $m('ortxt').textContent = opts.solo === false ? 'Play online with friends' : 'or play online with friends'; $m('back').parentNode.hidden = !opts.onClose; $m('solo').textContent = opts.solo || 'Play with bots';
    $m('noicon').hidden = !!myIcon; faceMe();
    if (!on) return;
    const ps = list(), free = Math.max(0, opts.max - ps.length), bots = !!opts.bots;
    $m('codeshow').textContent = code; $m('count').textContent = ps.length + ' of ' + opts.max;
    $m('list').innerHTML = ps.map((p, i) => `<li${p.id === me ? ' class="me"' : ''}>${faceOf(p.name, p.id === me ? myIcon : icons.get(p.id), COLS[i % 8])}<span class="mp-nm">${esc(p.name)}</span>${p.id === me ? '<span class="mp-tag">You</span>' : ''}${p.id === host ? `<span class="mp-tag h">${I_CROWN}Host</span>` : ''}</li>`).join('') +
      (free ? `<li class="free"><span class="mp-face">${bots ? I_BOT : I_PLUS}</span><span class="mp-nm">${bots ? (free === 1 ? 'A bot fills the last seat' : free + ' bots fill the empty seats') : free === 1 ? '1 seat open' : free + ' seats open'}</span></li>` : '');
    const enough = ps.length >= (opts.min || 1);
    $m('start').hidden = host !== me; $m('start').disabled = !enough;
    $m('wait').textContent = host !== me ? 'Waiting for the host to start.' : enough ? (ps.length > 1 ? 'Everyone in? Start when ready.' : 'Start now, or wait for friends to join.') : `Needs at least ${opts.min} players. Share the code!`;
  }
  /* ---------- MENU END ---------- */
  function saveName() { const el = $m('name'); if (!el) return name || 'Player'; name = (el.value || '').replace(/[^\w .'-]/g, '').trim().slice(0, 12) || 'Player'; try { localStorage.setItem('pbx-mp-name', name); } catch (e) {} return name; }
  function msg(s) { const el = $m('msg'); if (el) el.textContent = s || ''; if (opts.onStatus) opts.onStatus(s || ''); }
  function list() { return [...(online() ? [[me, { name }]] : []), ...[...players].filter(([id]) => !stale.has(id))].map(([id, p]) => ({ id, name: p.name })).sort((a, b) => a.id - b.id); }
  // keep the connection busy: networks and proxies drop a socket that has been silent for a minute or two
  setInterval(() => { if (online() && !opts.rejoin) send({ t: 'mp-ping', to: me }); }, 25000);
  // who is really there (games with rejoin): heard from in the last few seconds, and the host is the lowest of them
  // (a heartbeat every second; quiet for STALE ms counts as gone. A dead connection that never closes is the usual way a
  // player drops, so the sooner it is noticed the sooner the game can hand over the host's bots and clock)
  const seen = new Map(), stale = new Set(); let lastRx = 0;
  const STALE = () => opts.stale || 4000, DEAF = () => opts.deaf || 3500;   // (deaf before stale: a cut-off game reconnects before it decides everyone else has gone)
  function elect() {
    if (!opts.rejoin || !online()) return; let h = me; for (const id of players.keys()) if (!stale.has(id) && id < h) h = id;
    if (h !== host) { host = h; refresh(); if (opts.onHost) opts.onHost(host); }
  }
  setInterval(() => {
    if (!opts.rejoin || !online()) return; send({ t: 'mp-hb' }); send({ t: 'mp-ping', to: me }); const now = performance.now();
    // our own connection gone deaf: not even our own ping (which the room sends straight back to us) has come back for a
    // while. A connection that died without closing can take the browser a minute to notice, so drop it now and rejoin.
    // (Hearing nothing from the others is not enough on its own: they may be the ones who dropped.)
    if (lastRx && now - lastRx > DEAF() && typeof K !== 'undefined' && K.state === 'play') { dead(); return; }
    for (const id of players.keys()) if (!stale.has(id) && now - (seen.get(id) || now) > STALE()) { stale.add(id); refresh(); if (opts.onLeave) opts.onLeave(id); }   // gone quiet: as good as gone
    elect();
  }, 1000);
  function connect(c, again) {
    if (!again) rejoin = null;
    saveName(); leave(); K.audio && K.audio(); msg(again ? 'Reconnecting...' : 'Connecting...');
    try { ws = new WebSocket(`wss://${WSHOST}/api/room/${c}?n=${encodeURIComponent(name)}&g=${encodeURIComponent(GAME.id)}`); } catch (e) { msg('Could not connect.'); return; }
    code = c; const my = ws;
    lastRx = performance.now();
    ws.onmessage = e => { lastRx = performance.now(); let m; try { m = JSON.parse(e.data); } catch (err) { return; } onNet(m); };
    ws.onclose = () => { if (ws === my) closed(); };
  }
  // the connection is gone (closed, or given up on as deaf): in a game that rejoins, get back into the same room
  function closed() {
    const old = me; ws = null; me = 0; players.clear();
    if (rejoin) return;   // a try at getting back in failed: the next one is already on its way
    if (opts.rejoin && old && code && typeof K !== 'undefined' && K.state === 'play') { rejoin = { old, n: 0 }; if (opts.onDrop) opts.onDrop(true); setTimeout(retry, 300); return; }
    lost();
  }
  function dead() { const w = ws; if (!w) return; w.onclose = w.onmessage = null; try { w.close(); } catch (e) {} closed(); }
  function lost() { if (opts.onLeave && K.state === 'play' && (opts.custom || (box && box.hidden))) opts.onLeave(-1); else { refresh(); msg('Disconnected from the room.'); } }
  // the connection dropped mid-game: try the same room again for about fifteen seconds before giving up
  function retry() {
    if (!rejoin) return; if (me) { rejoin = null; return; }
    if (rejoin.n++ >= 7) { rejoin = null; if (opts.onDrop) opts.onDrop(false); lost(); return; }
    connect(code, true); setTimeout(retry, 2200);
  }
  function onNet(m) {
    if (m.from != null && players.has(m.from)) { seen.set(m.from, performance.now()); if (stale.has(m.from)) { stale.delete(m.from); refresh(); elect(); } }   // heard from: still here (or back)
    switch (m.t) {
      case 'full': msg('That room is full.'); leave(); refresh(); return;
      case 'hello':
        me = m.id; host = m.host; players.clear(); stale.clear(); m.players.forEach(p => { if (p.id !== me) { players.set(p.id, { name: p.name }); seen.set(p.id, performance.now()); } });
        if (rejoin && opts.rejoin) { stale.add(rejoin.old); }   // our own old connection may still be listed: it is not anyone
        if (players.size + 1 > opts.max && !rejoin) { msg(`This game takes up to ${opts.max} players.`); leave(); }
        msg(''); refresh(); send({ t: 'mp-skin', s: mySkin() }); iconSend();
        if (opts.rejoin) { host = 0; elect(); }
        if (rejoin) { const old = rejoin.old; rejoin = null; send({ t: 'mp-rejoin', old }); if (opts.onRejoin) opts.onRejoin(old, me); if (opts.onDrop) opts.onDrop(false); }
        return;
      case 'mp-ping': case 'mp-hb': return;
      case 'mp-rejoin': if (players.has(m.old)) { stale.add(m.old); refresh(); } elect(); break;   // back under a new id: the old one is nobody now (the game hears this too)
      case 'mp-icon': iconGot(m); return;
      case 'mp-skin': skinOf.set(m.from, m.s | 0); return;
      case 'join': players.set(m.id, { name: m.name }); seen.set(m.id, performance.now()); send({ t: 'mp-skin', s: mySkin() }); iconSend(m.id); refresh(); if (opts.onJoin) opts.onJoin(m.id, m.name); elect(); return;
      case 'leave': { const was = stale.has(m.id); players.delete(m.id); stale.delete(m.id); refresh(); if (opts.onLeave && !was) opts.onLeave(m.id); elect(); return; }
      case 'host': if (opts.rejoin) return; host = m.id; refresh(); if (opts.onHost) opts.onHost(m.id); return;   // games with rejoin pick their own host
      case 'mp-start': if (K.state !== 'play') pending = m; else begin(m); return;
    }
    if (opts.onMsg) opts.onMsg(m);
  }
  function begin(m) { if (box) box.hidden = true; opts.onStart(m.cfg || {}, m.roster); }
  function start() {
    const ps = online() ? list() : [{ id: 0, name: name || 'You' }];
    const nSk = (GAME.skins || []).length || 1;
    const roster = ps.slice(0, opts.max).map((p, i) => ({ id: p.id, name: p.name, col: COLS[i], seat: i, skin: p.id === (online() ? me : 0) ? mySkin() : (skinOf.get(p.id) || 0) }));
    const fill = online() ? (opts.bots ? opts.max : 0) : (opts.bots || opts.soloSeats || 1);
    let b = 0; while (roster.length < fill) roster.push({ id: 'b' + roster.length, name: BOTS[b++ % BOTS.length], col: COLS[roster.length], bot: true, seat: roster.length, skin: Math.floor(Math.random() * nSk) });
    const m = { t: 'mp-start', cfg: opts.config ? opts.config() : {}, roster };
    send(m); begin(m);
  }
  function send(m) { if (online()) ws.send(JSON.stringify(m)); }
  // back out of the lobby to the game's own menu (leaving any room); only for games that say where 'back' goes
  function close() { quit(); pending = null; if (box) box.hidden = true; msg(''); if (opts.onClose) opts.onClose(); }
  function leave() { const w = ws; ws = null; me = 0; host = 0; players.clear(); stale.clear(); if (w) try { w.close(); } catch (e) {} }
  function quit() { rejoin = null; leave(); }   // leaving on purpose: no getting back in
  function show() {
    if (opts.custom) { if (pending && online()) { const p = pending; pending = null; return begin(p); } if (AUTO && !autoDone && !online()) { autoDone = true; connect(AUTO); } return; }
    build();
    if (pending && online()) { const p = pending; pending = null; return begin(p); }
    box.hidden = false; refresh();
    if (AUTO && !autoDone && !online()) { autoDone = true; connect(AUTO); }
  }
  if (AUTO) { const go = () => { const b = document.getElementById('bPlay'); if (b && typeof K !== 'undefined' && K.state === 'title') b.click(); else setTimeout(go, 150); }; setTimeout(go, 250); }
  return {
    opts, show, start, send, leave: quit, close, online, colors: COLS,
    get rejoining() { return !!rejoin; }, _drop() { if (ws) ws.close(); },   // _drop: for tests, a connection that falls over
    // for games with their own lobby: make a room, join one by code, who is in (in join order), your name
    create() { const A = 'BCDFGHJKLMNPQRSTVWXZ'; connect(Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('')); },
    join(c) { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 4) return msg('Room codes are 4 letters.'); connect(c); },
    players: () => online() ? list() : [], setName(n) { name = String(n || '').replace(/[^\w .'-]/g, '').trim().slice(0, 12) || 'Player'; try { localStorage.setItem('pbx-mp-name', name); } catch (e) {} },
    get autoRoom() { return AUTO; },
    icon: id => id === me ? myIcon : icons.get(id) || '',   // a player's icon (a small data: picture), or ''
    hide() { if (box) box.hidden = true; },
    to(id, m) { m.to = id; send(m); },
    isHost: () => !online() || host === me,
    get id() { return online() ? me : 0; }, get hostId() { return online() ? host : 0; }, get code() { return code; }, get name() { return name || 'You'; },
  };
})();
