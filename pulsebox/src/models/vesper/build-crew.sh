#!/bin/bash
# sculpt the rest of the crew (crew.py) and pack them.  ./build-crew.sh [names]     then ./build-crew.sh page  makes a page with all four for cast.cjs
set -e; cd "$(dirname "$0")"; PY=${PY:-python3}; T=${T:-/tmp/vesper}; mkdir -p $T/crew
if [ "$1" != page ]; then for w in hush gate baro; do $PY cog.py $w $T/$w.bin; done; for w in ${@:-tawny harrow pip}; do $PY crew.py $w $T/crew/$w.npz > $T/crew/$w.log; done; fi
for w in tawny harrow pip; do mkdir -p $T/crew/$w; $PY pack.py $T/crew/$w.npz $T/crew/$w; done
cp viewer.js motion.js ways.js summon.js cog.js vfx.js gap.js crew.js $T/; $T/node_modules/.bin/esbuild $T/viewer.js --bundle --minify --format=iife --log-level=error --outfile=$T/v.js
node -e "const f=require('fs'),T='$T',b=n=>f.readFileSync(T+'/'+n).toString('base64');f.writeFileSync(T+'/crew.html',f.readFileSync('page.html','utf8').replace('/*JS*/',()=>'const PARTY=['+['model.bin','crew/tawny/model.bin','crew/harrow/model.bin','crew/pip/model.bin'].map(n=>'\"'+b(n)+'\"').join()+'],QUEEN=\"'+b('queen.bin')+'\",COGBIN={'+['hush','gate','baro'].filter(k=>f.existsSync(T+'/'+k+'.bin')).map(k=>k+':\"'+b(k+'.bin')+'\"').join()+'};'+f.readFileSync(T+'/v.js','utf8').replace(/<\/script/g,'<\\\\/script')))"
