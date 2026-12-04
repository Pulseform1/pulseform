const fs=require('fs');global.document={};
const src=fs.readFileSync(process.argv[2] || __dirname + '/critters.js','utf8').replace(/^'use strict';/m,'');
const api=new Function(src+';return {gen,tierChances,TIERS,TAIL:OTAIL};')();
console.log('bins',api.TAIL.length,'rarest share',api.TAIL[api.TAIL.length-2]);
api.tierChances().forEach((p,i)=>console.log(api.TIERS[i].n.padEnd(11),(p*100).toPrecision(3)+'%','1 in',Math.round(1/p).toLocaleString()));
const cnt=new Array(9).fill(0);for(let i=0;i<200000;i++)cnt[api.gen(i).tier]++;console.log('sim 200k',cnt.join(' '));
for(const lk of [1,1.5,2,2.5]){const c=new Array(9).fill(0);for(let i=0;i<20000;i++)c[api.gen(i,{},lk).tier]++;console.log('luck',lk,c.join(' '));}
