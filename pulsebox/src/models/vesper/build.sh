#!/bin/bash
# sculpt -> pack -> one self-contained page. needs python with numpy, scipy, scikit-image, fast-simplification, trimesh; and node
set -e; cd "$(dirname "$0")"; PY=${PY:-python3}; T=${T:-/tmp/vesper}; mkdir -p $T; [ "$1" = view ] || $PY vesper.py $T/vesper.npz; [ "$1" = view ] || $PY queen.py $T/queen.bin; $PY pack.py $T/vesper.npz $T
[ -d $T/node_modules/three ] || (cd $T && npm init -y >/dev/null && npm i --silent three@0.170 esbuild)
cp acts.js fit.js crew.js viewer.js motion.js ways.js summon.js cog.js vfx.js gap.js $T/; $T/node_modules/.bin/esbuild $T/viewer.js --bundle --minify --format=iife --log-level=error --outfile=$T/v.js
node -e "const f=require('fs'),T='$T';const m=f.readFileSync(T+'/model.bin').toString('base64'),q=f.readFileSync(T+'/queen.bin').toString('base64');f.writeFileSync(T+'/vesper.html',f.readFileSync('page.html','utf8').replace('/*JS*/',()=>'const MODEL=\"'+m+'\",QUEEN=\"'+q+'\";'+f.readFileSync(T+'/v.js','utf8').replace(/<\/script/g,'<\\\\/script')));console.log('vesper.html',f.statSync(T+'/vesper.html').size)"
