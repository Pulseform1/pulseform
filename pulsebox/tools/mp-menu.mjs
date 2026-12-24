// Puts the current multiplayer menu (the MENU part of src/lib/mp.js) into built game pages, whatever version of mp.js they
// carry. Only the menu's looks and the player icons change: each game keeps its own room and connection code.
//   node tools/mp-menu.mjs public/games            every page in the folder that shows the shared menu
import fs from 'node:fs'; import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname), src = fs.readFileSync(path.join(here, '../src/lib/mp.js'), 'utf8');
export const menuOf = s => { const a = s.indexOf('  /* ---------- MENU START'), e = '  /* ---------- MENU END ---------- */\n', b = s.indexOf(e); return a < 0 || b < 0 ? null : s.slice(a, b + e.length); };
const fnOut = (s, name) => { const a = s.indexOf(`\n  function ${name}() {\n`) + 1, b = s.indexOf('\n  }\n', a) + 5; if (!a || b < 5) throw Error('no ' + name); return [a, b]; };
export function graft(page) {
  const at = page.indexOf('const MP = (() => {'), end = page.indexOf('\n})();', at); if (at < 0) return null; let m = page.slice(at, end); const menu = menuOf(src), old = menuOf(m);
  if (old) m = m.replace(old, () => menu);
  else {
    const [ra, rb] = fnOut(m, 'refresh'); m = m.slice(0, ra) + m.slice(rb); const [ba, bb] = fnOut(m, 'build'); m = m.slice(0, ba) + menu + m.slice(bb);
    const one = (a, b, n = 1) => { const c = m.split(a).length - 1; if (c !== n) throw Error(c + ' x ' + a); m = m.split(a).join(b); };
    one("refresh(); send({ t: 'mp-skin', s: mySkin() });", "refresh(); send({ t: 'mp-skin', s: mySkin() }); iconSend();");
    one("send({ t: 'mp-skin', s: mySkin() }); refresh();", "send({ t: 'mp-skin', s: mySkin() }); iconSend(m.id); refresh();");
    one("      case 'mp-skin':", "      case 'mp-icon': iconGot(m); return;\n      case 'mp-skin':");
  }
  return page.slice(0, at) + m + page.slice(end);
}
// games that draw their own lobby and never show this one
const OWN = new Set(['lighthouse-keeper-rush', 'strata', 'duelpoint']);
if (process.argv[2]) { const dir = process.argv[2]; let n = 0;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort()) { const p = path.join(dir, f), s = fs.readFileSync(p, 'utf8'); if (!s.includes('mp-title') || OWN.has(f.slice(0, -5))) continue;
    const o = graft(s); if (o && o !== s) { fs.writeFileSync(p, o); n++; } }
  console.log('new multiplayer menu in', n, 'pages'); }
