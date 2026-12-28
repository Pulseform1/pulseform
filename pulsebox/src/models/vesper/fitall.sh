cd /tmp/vesper; D=/home/user/pulseform/pulsebox/src/models/vesper
[ -n "$KEEPFIT" ] || printf '/* made by fit.cjs: see acts.js */\nexport const FIT = {};\n' > $D/fit.js
SKIP=1 bash mk/go.sh 2>&1 | grep -i error
for w in 0 1 2 3; do timeout 110 node mk/fit.cjs $w fit/$w.json > fit/$w.log 2>&1 & done; wait
node -e "const f=require('fs'),o={};for(const w of [0,1,2,3]){const [n,r]=JSON.parse(f.readFileSync('fit/'+w+'.json'));o[n]=r}const J=v=>JSON.stringify(v).replace(/\"([A-Za-z_]+)\":/g,'\$1: ').replace(/,/g,', ');f.writeFileSync('$D/fit.js','/* how far each arm is moved at each key of each piece of acting (acts.js), for each of them. made by fit.cjs: do not edit by hand */\nexport const FIT = {\n'+Object.entries(o).map(([n,r])=>'  '+n+': {\n'+Object.entries(r).map(([k,v])=>'    '+k+': '+J(v)).join(',\n')+'\n  }').join(',\n')+'\n};\n')"
cat fit/*.log | awk '{split($0,a," -> "); split(a[2],b," "); if (b[1]>40) print}'; SKIP=1 bash mk/go.sh 2>&1 | grep -i error
