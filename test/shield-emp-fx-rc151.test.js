'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../public/game.js'),'utf8');
const code=source.slice(source.indexOf('function premiumBlast144('),source.indexOf('function specialBlast143('));
const {premiumBlast144:blast,premiumShield144:shield}=vm.runInNewContext(code+';({premiumBlast144,premiumShield144})');
function canvas(){let depth=0,calls=0;const c=new Proxy({save(){depth++},restore(){depth--;assert.ok(depth>=0)},createRadialGradient(...a){assert.ok(a.every(Number.isFinite));return {addColorStop(){}}}},{get(o,k){return k in o?o[k]:(...a)=>{calls++;assert.ok(a.filter(v=>typeof v==='number').every(Number.isFinite));};},set(o,k,v){if(k==='globalAlpha')assert.ok(Number.isFinite(v)&&v>=0&&v<=1);o[k]=v;return true}});return {c,check(){assert.equal(depth,0);assert.ok(calls>0)}}}
test('EMP renders all quality levels and themes with finite geometry',()=>{for(const level of [0,1,2])for(const classic of [false,true])for(const f of [0,.1,.35,.7,.99]){const {c,check}=canvas();blast(c,{code:'EMP-01',x:100,y:200,radius:450},{x:300,y:300},f,1000,level,classic,[{x:450,y:330}]);check()}});
test('shield opens, scans and closes without corrupting canvas state',()=>{for(const level of [0,1,2])for(const classic of [false,true])for(const remaining of [3000,2900,1500,100,1]){const {c,check}=canvas();shield(c,{x:300,y:300},65,1000,remaining,level,classic);check()}});
test('smart bomb renderer remains operational',()=>{const {c,check}=canvas();blast(c,{code:'SMB-01',x:100,y:200,radius:450},{x:300,y:300},.5,1000,2,false,[]);check()});
