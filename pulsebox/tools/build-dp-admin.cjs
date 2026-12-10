// Builds public/dp-admin.html (the Duelpoint admin page) from tools/dp-admin.src.html with the game's current catalogue
// (skin lines, guns, banners, titles) baked in. Run again whenever skins are added: node tools/build-dp-admin.cjs
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const cat = execFileSync('node', [path.join(__dirname, 'dp-catalog.cjs')]).toString().trim();
const src = fs.readFileSync(path.join(__dirname, 'dp-admin.src.html'), 'utf8'), out = path.join(__dirname, '../public/dp-admin.html');
if (!src.includes('/*CATALOG*/null')) throw new Error('no catalogue slot');
fs.writeFileSync(out, src.replace('/*CATALOG*/null', () => cat)); console.log(path.relative(process.cwd(), out), fs.statSync(out).size, 'bytes');
