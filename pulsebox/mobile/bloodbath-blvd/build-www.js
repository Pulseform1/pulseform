// Builds www/ (what Capacitor packs into the app) from the web game, so the app needs no internet:
//  - the game page from public/games/wreck-city.html (the normal build, never the test site's money copy)
//  - three.js and the two fonts bundled locally instead of loaded from CDNs
//  - app-shell.js added first (phone controls on, Android back button)
// Run: node build-www.js   (after `python3 tools/build-games.py wreck-city` in pulsebox/)
const fs = require('fs'), path = require('path');
const HERE = __dirname, OUT = path.join(HERE, 'www'), NM = path.join(HERE, 'node_modules');
const SRC = path.join(HERE, '../../public/games/wreck-city.html');
let html = fs.readFileSync(SRC, 'utf8');
const must = (re, to, what) => { if (!re.test(html)) throw new Error('build-www: could not find ' + what); html = html.replace(re, to); };

// fonts: Google Fonts -> local woff2 files
must(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/, '', 'fonts preconnect');
must(/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*/, '', 'gstatic preconnect');
must(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]*">/, '<link rel="stylesheet" href="fonts/fonts.css">', 'fonts stylesheet');
// three.js: CDN -> local copy (both the preload and the loader with its fallback)
must(/<link rel="preload" href="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js" as="script">/, '<link rel="preload" href="three.min.js" as="script">', 'three preload');
html = html.split('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js').join('three.min.js').split('https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js').join('three.min.js');
if (/https?:\/\/(cdn|fonts|cdnjs)\./.test(html)) throw new Error('build-www: a CDN address is still in the page');
if (/wc-test-money|WRECK\.give\(\s*1e/.test(html)) throw new Error('build-www: test-site money code found; the app must not have it');
// the app shell goes in before anything else runs
must(/<meta charset="utf-8">/, '<meta charset="utf-8">\n<script src="app-shell.js"></script>', 'charset');
// a phone app is portrait only and never zooms
html = html.replace(/<meta name="viewport" content="[^"]*">/, '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">');

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.copyFileSync(path.join(HERE, 'app-shell.js'), path.join(OUT, 'app-shell.js'));
fs.copyFileSync(path.join(NM, 'three/build/three.min.js'), path.join(OUT, 'three.min.js'));
const fonts = [['Lilita One', 400, '@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2']].concat([600, 700, 800, 900].map(w => ['Nunito', w, `@fontsource/nunito/files/nunito-latin-${w}-normal.woff2`]));
let css = '';
for (const [fam, w, f] of fonts) { const name = path.basename(f); fs.copyFileSync(path.join(NM, f), path.join(OUT, 'fonts', name)); css += `@font-face{font-family:'${fam}';font-style:normal;font-weight:${w};font-display:swap;src:url(${name}) format('woff2')}\n`; }
fs.writeFileSync(path.join(OUT, 'fonts/fonts.css'), css);
let total = 0; const walk = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), s = fs.statSync(p); if (s.isDirectory()) walk(p); else total += s.size; } }; walk(OUT);
console.log('www ready: ' + (total / 1024).toFixed(0) + ' KB');
