const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf(" app.post('/api/admin/boss',admin,"),j=s.indexOf("app.use(express.static",i);let handler;
const npcs=new Map(Array.from({length:130},(_,i)=>['npc'+i,{id:'npc'+i,type:'boss',name:'Boss Kristallon',hp:100}]));
let seq=0;const players=new Map([['p',{id:'p',zone:'3-1',x:900,y:800}]]);
const ctx={Map,Set,npcs,players,MAPS:{'1-1':{},'3-1':{}},WORLD:{w:12000,h:8000},zoneOf:n=>n.zone||'1-1',admin:()=>{},app:{post:(path,auth,cb)=>handler=cb},io:{to:()=>({emit:()=>{}})},initMap:()=>{},clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),spawnNPC:()=>{const n={id:'t'+(++seq),name:'BOSS · TITAN',type:'boss',hp:100,maxHp:100,shield:50,maxShield:50,titanDamage:new Map(),x:1,y:2};npcs.set(n.id,n);return n;}};
vm.runInNewContext(s.slice(i,j),ctx);
function call(body){let status=200,data;handler({body},{status(n){status=n;return this},json(d){data=d;return this}});return {status,data}}
const first=call({action:'activate',playerId:'p'});assert.equal(first.status,200);assert.equal(first.data.map,'3-1');assert.equal(first.data.titans.length,1);
assert.equal(call({action:'deactivate',id:'npc0'}).status,404);
npcs.set('escort',{id:'escort',titanEscortOf:first.data.id});players.get('p').target='escort';players.get('p').attack=true;
assert.equal(call({action:'deactivate',id:first.data.id}).status,200);assert.equal(npcs.has('escort'),false);assert.equal(players.get('p').target,null);assert.equal(npcs.size,130);
for(let k=0;k<5;k++)assert.equal(call({action:'activate'}).status,200);assert.equal(call({action:'activate'}).status,409);assert.equal(call({action:'invalid'}).status,400);
console.log('OK TITAN: activacion con 130 NPC normales, desactivacion, escoltas, limites');
