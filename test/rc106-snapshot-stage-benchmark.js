'use strict';
// RC106 synthetic CPU diagnostic. No sockets, DB, production data, or performance assertions.
const {performance}=require('node:perf_hooks');
const {buildZoneSnapshots,snapshotFor}=require('../zone-snapshot-v163');
const {encoder,decoder}=require('../public/network-state-v280');
const assert=require('node:assert/strict');
function benchmark({clients=40,npcCount=60,ticks=100,staggered=false}={}){
 const players=Array.from({length:clients},(_,i)=>({id:'p'+i,zone:'1-1',x:i*10,y:i*5,hp:10000,shield:5000,hidden:i%13===0}));
 const npcs=Array.from({length:npcCount},(_,i)=>({id:'n'+i,zone:'1-1',x:i*11,y:i*7,hp:20000,type:'boss'}));
 const enc=players.map(()=>encoder()),dec=players.map(()=>decoder()),counts=players.map(()=>0);
 const times={projection:[],privateView:[],encode:[],wire:[]};let bytes=0,projections=0;
 for(let tick=0;tick<ticks;tick++){
  for(const p of players){p.x+=2;p.hp-=1;}
  for(const n of npcs){n.x+=1;n.hp-=2;}
  if(!staggered&&tick%2)continue;
  let start=performance.now();
  const zones=buildZoneSnapshots({players,npcs,mines:[],boxes:[],zoneOf:p=>p.zone,publicPlayer:({zone,hidden,...p})=>({...p}),isHidden:p=>p.hidden,common:zone=>({map:zone,time:tick*50})});
  times.projection.push(performance.now()-start);projections++;
  let privateMs=0,encodeMs=0,wireMs=0;
  for(let i=0;i<players.length;i++){
   if(staggered&&i%2!==tick%2)continue;
   const p=players[i],z=zones.get(p.zone);
   start=performance.now();const snapshot={...snapshotFor(z,p),extras:{id:p.id,energy:100-tick}};privateMs+=performance.now()-start;
   start=performance.now();const frame=enc[i].encode(snapshot,p.zone);encodeMs+=performance.now()-start;
   start=performance.now();const wire=JSON.stringify(frame);bytes+=Buffer.byteLength(wire);wireMs+=performance.now()-start;
   // Verify outside the measured stages: per-viewer identity and cloak isolation.
   const decoded=dec[i].decode(JSON.parse(wire));
   assert.deepEqual(decoded,snapshot);
   assert.ok(decoded.players.some(row=>row.id===p.id));
   assert.ok(decoded.players.every(row=>row.id===p.id||!players[Number(row.id.slice(1))].hidden));
   counts[i]++;
  }
  times.privateView.push(privateMs);times.encode.push(encodeMs);times.wire.push(wireMs);
 }
 const stages=Object.fromEntries(Object.entries(times).map(([name,values])=>{
  const sorted=[...values].sort((a,b)=>a-b);
  return [name,{totalMs:values.reduce((a,b)=>a+b,0),p95ActiveTickMs:sorted[Math.ceil(sorted.length*.95)-1]??0}];
 }));
 return {clients,npcCount,ticks,staggered,projections,frames:counts.reduce((a,b)=>a+b,0),minFrames:Math.min(...counts),maxFrames:Math.max(...counts),bytes,stages};
}
if(require.main===module){
 // Warm both paths before reporting; alternate order to reduce simple warm-up bias.
 benchmark({clients:10,ticks:20});benchmark({clients:10,ticks:20,staggered:true});
 for(const clients of [40,60,80,100]){
  const samples=[];
  for(let repeat=0;repeat<3;repeat++)for(const staggered of (repeat%2?[true,false]:[false,true]))samples.push(benchmark({clients,staggered}));
  console.log(JSON.stringify({scenario:'synthetic-cpu-only',clients,samples}));
 }
}
module.exports={benchmark};
