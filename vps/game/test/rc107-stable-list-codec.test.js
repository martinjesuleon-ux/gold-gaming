'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {encoder,decoder}=require('../public/network-state-v280');
test('stable list fast path preserves updates, removal, insertion and reordering',()=>{
 const e=encoder(),d=decoder(),base=Array.from({length:60},(_,i)=>({id:'p'+i,x:i,y:i,hp:100,meta:{label:'pilot-'+i,description:'x'.repeat(80)}}));
 const changed=base.map((p,i)=>i===4?{...p,x:99}:p);
 const reordered=[...changed.slice(2),changed[0],{...changed[1],id:'new'}];
 const removed=reordered.filter(p=>p.id!=='p5');
 const snapshots=[base,changed,reordered,removed,[],base].map((players,i)=>({time:i,players,npcs:base,boxes:[],mines:[]}));
 for(let i=0;i<snapshots.length;i++){const frame=e.encode(snapshots[i],'1-1');if(i===1||i===2||i===3)assert.ok(frame.d,'expected delta');assert.deepEqual(d.decode(frame),snapshots[i]);}
});
