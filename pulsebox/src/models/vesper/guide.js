/* Learning to play, a line at a time. a tip comes up when it is wanted, in the corner, and goes when you have done it. nothing stops for it. each is only ever shown once (ST.tips), and all of them can be turned off in the settings.
   get() says what is going on; when: is it time, done: have they done it, s: how long it stays if there is nothing to do */
import { INK, BONE } from './flat.js';
const CSS = `#tip{position:absolute;z-index:4;left:max(1.4rem,env(safe-area-inset-left));bottom:max(2.2rem,env(safe-area-inset-bottom));max-width:min(35rem,56vw);padding:1.1rem 2.4rem 1.3rem 1.7rem;box-sizing:border-box;color:${BONE};font:600 1.75rem/1.28 Grenze,serif;pointer-events:none;isolation:isolate;transform:translateX(-120%) rotate(-1.4deg);transition:transform .34s cubic-bezier(.2,1.2,.4,1)}#tip.in{transform:rotate(-1.4deg)}#tip::before{content:"";position:absolute;inset:0;z-index:-1;background:${INK};clip-path:polygon(0 0,100% 9%,97.5% 100%,1.5% 93%)}#tip::after{content:"";position:absolute;inset:0;z-index:-2;background:#6fe6bd;transform:translate(-.4rem,.4rem);clip-path:polygon(0 0,100% 9%,97.5% 100%,1.5% 93%)}#tip.ok::after{background:#ffcf6a}#tip kbd{display:inline-block;margin:0 .15rem;padding:0 .55rem .15rem;font:italic 800 1.4rem/1.35 Grenze,serif;color:${INK};background:#c4a8ff;transform:skewX(-10deg)}#tip b{font-weight:600;color:#c9ffe9}#tip.ok{color:#ffe9b0}
#tip.fight{left:50%;bottom:auto;top:max(1.2rem,env(safe-area-inset-top));max-width:min(40rem,60vw);transform:translate(-50%,-160%) rotate(-1deg)}#tip.fight.in{transform:translate(-50%,0) rotate(-1deg)}body:has(#talk,#hold,#turn,#card,#rose,#did,#lesson,#line.open,#end.open) #tip{visibility:hidden}#field.taught #how{display:none}@media (max-aspect-ratio:4/5){#tip{max-width:88vw;bottom:auto;top:15rem;font-size:1.6rem}#tip.fight{max-width:90vw;top:16rem}}@media (max-height:450px){#tip{font-size:1.5rem;padding:.7rem 2rem .9rem 1.4rem}}body:has(#talk) :is(#snd,#look){visibility:hidden}`;
const k = q => `<kbd>${q}</kbd>`;
export function guide({ get, ST, snd, write, quiet }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); const e = document.createElement('div'); e.id = 'tip'; document.querySelector('#ui').append(e);
  const on = () => !quiet && ST.tips && !ST.tips.off, seen = id => ST.tips[id]; let now = null, t = 0, gap = 0, at = {};
  const TIPS = [
    { id: 'walk', when: s => s.foot && s.day, t: s => s.touch ? 'Drag on the <b>left</b> side to walk' : `Walk with ${k('W')}${k('A')}${k('S')}${k('D')}`, done: s => (at.d += s.went) > 1.6 },
    { id: 'use', when: s => s.foot && s.day && seen('walk'), t: s => s.touch ? 'Walk up to something and tap the round button' : `Walk up to something and press ${k('Space')}`, done: s => s.acts > at.acts },
    { id: 'look', when: s => s.foot && s.day && s.place !== 'room', t: s => s.touch ? 'Drag on the <b>right</b> side to look around' : `Move the ${k('mouse')} to look around`, done: s => Math.abs(s.cy - at.cy) > .7 },
    { id: 'run', when: s => s.foot && s.day && s.place !== 'room' && seen('look'), t: s => s.touch ? 'Tap <b>Sprint</b> to run faster' : `Hold ${k('Shift')} to sprint`, done: s => (at.d += s.v > 5.6 ? s.went : 0) > 5 },
    { id: 'train', when: s => s.foot && s.place === 'school' && s.t === 1, t: () => 'The <b>front doors</b> are at the end of the hall. Trains leave from there', done: s => s.place !== 'school', s: 30 },
    { id: 'menu', when: s => s.foot && s.day && s.place !== 'room' && s.step >= 2 && seen('run'), t: s => s.touch ? 'The button in the corner opens your <b>menu</b>' : `Press ${k('Esc')} for your menu: friends, items, traits and settings`, done: s => s.held, s: 12 },
    { id: 'traits', when: s => s.foot && s.place === 'school' && s.step >= 5 && s.t === 1, t: () => 'School raises your <b>Wits</b>. You have five traits, and each one helps your team in fights', s: 9 },
    { id: 'time', when: s => s.foot && s.place === 'town' && s.t === 1, t: () => 'Things with a <b>flame</b> over them take up part of your day. Jobs pay coins', s: 9 },
    { id: 'shops', when: s => s.foot && s.place === 'town' && s.step >= 5, t: () => 'The <b>chemist</b> sells healing items. <b>Mended Here</b> sells gear', s: 9 },
    { id: 'jump', when: s => s.foot && s.place === 'lobby', t: s => 'Walk to the hole and jump in', done: s => s.place !== 'lobby' },
    /* ---- a fight */
    { id: 'turn', f: 1, when: s => s.mode === 'menu', t: s => s.touch ? 'It\u2019s your turn. Tap <b>Summon</b> to use your cognito\u2019s skills' : `It\u2019s your turn. Press the key on a wing. Try ${k('E')} <b>Summon</b>`, done: s => s.mode === 'list' || s.mode === 'aim' },
    { id: 'skill', f: 1, when: s => s.mode === 'list' && s.pan === '#skills', t: s => s.touch ? 'Skills cost <b>glow</b>, the purple bar. Tap one to pick it, and again to use it' : `Skills cost <b>glow</b>, the purple bar. Pick with ${k('W')}${k('S')}, then ${k('Enter')}`, done: s => s.mode === 'aim' || s.mode === 'ally' },
    { id: 'aim', f: 1, when: s => s.mode === 'aim', t: s => s.touch ? 'Tap an enemy to choose it, then tap <b>Strike</b>' : `${k('A')}${k('D')} choose who to hit. ${k('Enter')} to strike`, done: s => s.mode !== 'aim' },
    { id: 'weak', f: 1, when: s => s.weak, t: () => 'That was a <b>weak spot</b>! It falls over, and you get another turn', s: 6 },
    { id: 'eyes', f: 1, when: s => s.mode === 'menu' && seen('aim') && s.turn > 2, t: () => 'Every enemy is weak to something. The <b>eyes</b> under its name open when you find out what', s: 9 },
    { id: 'steal', f: 1, when: s => s.mode === 'menu' && s.gl < .45, t: s => `Low on glow? ${s.touch ? 'Tap the third wing' : k('Q')} to steal some back`, done: s => s.mode !== 'menu', s: 9 },
    { id: 'heal', f: 1, when: s => s.mode === 'menu' && s.hp < .5, t: s => `Someone\u2019s hurt. ${s.touch ? 'Tap <b>Items</b>' : k('R')} to use an item`, done: s => s.mode !== 'menu', s: 9 },
    /* ---- the halls */
    { id: 'sneak', when: s => s.halls && s.told, t: s => `Sneak up <b>behind</b> a dark shape and ${s.touch ? 'tap <b>Strike</b>' : 'press ' + k('Space')} to get the first hit`, s: 12 },
    { id: 'jars', when: s => s.halls && s.told && seen('sneak'), t: () => 'Glowing <b>jars</b> hold useful things. They show up on your map', s: 9 },
    { id: 'down', when: s => s.halls && s.told && seen('jars'), t: () => 'Find the <b>stairs</b> to go down. They heal you a little. The boss is on floor 5', s: 10 }
  ];
  const hide = () => { e.classList.remove('in'); now = null; gap = .7; };
  let last = null; const step = dt => { const s = get(); document.querySelector('#field')?.classList.toggle('taught', on()); if (!on()) { if (now) hide(); return; } s.went = last && last.place === s.place ? Math.min(1, Math.hypot(s.x - last.x, s.z - last.z)) : 0; last = s; const busy = !!document.querySelector('#talk,#hold,#turn,#card,#rose,#did,#lesson');
    if (now) { if (!busy) t += dt; const ok = now.done && now.done(s), late = now.s && t > now.s; if (ok || late || t > 45) { ST.tips[now.id] = 1; if (ok) { e.classList.add('ok'); snd('up', { v: .35, r: 1.3 }); const q = now; now = { id: 'ok', f: q.f, when: () => 1, s: .65 }; t = 0; if (q.id === 'ok') hide(); } else { if (now.id === 'ok') delete ST.tips.ok; hide(); } write(); } else if (now.id !== 'ok' && !now.when(s) && !now.s && t > .3) hide(); return; }
    gap -= dt; if (busy || gap > 0) return; const n = TIPS.find(q => !seen(q.id) && q.when(s)); if (!n) return; now = n; t = 0; at = { d: 0, cy: s.cy, acts: s.acts }; e.className = n.f ? 'fight' : ''; e.innerHTML = n.t(s); void e.offsetWidth; e.classList.add('in'); snd('move', { v: .5, r: .8 }); };
  setInterval(() => step(.2), 200); return { step };
}
