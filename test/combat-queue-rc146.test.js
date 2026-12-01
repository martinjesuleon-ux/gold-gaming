'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createCombatQueue}=require('../combat-queue-rc146');
function setup(){
 let now=0;const timers=[],p={zone:'1-2',target:'npc',busy:true,valid:true},log=[];
 const q=createCombatQueue({valid:p=>p.valid,busy:p=>p.busy,clock:()=>now,schedule:(fn,ms)=>timers.push({fn,at:now+ms})});
 function advance(ms){const end=now+ms;let count=0;while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>end)break;const t=timers.shift();now=t.at;t.fn();if(++count>1000)throw Error('timer loop');}now=end;}
 const request=(key,targeted=false,run=done=>{log.push(key);done({ok:true});})=>q.enqueue(p,key,r=>log.push(r.ok?'ok':r.error),run,targeted);
 return {p,q,log,advance,request};
}
test('manual rocket waits for in-flight laser without duplicate consumption',()=>{const {p,q,log,advance,request}=setup();request('rocket',true);request('rocket',true);assert.equal(q.has(p),true);assert.deepEqual(log,['Acción ya solicitada']);p.busy=false;advance(20);assert.deepEqual(log,['Acción ya solicitada','rocket','ok']);assert.equal(q.has(p),false);});
test('EMP, bomb, shield and launcher are independent FIFO actions',()=>{const {p,q,log,advance,request}=setup();for(const k of ['emp','cpu:SMB-01','cpu:ISH-01','ordnance'])request(k);p.busy=false;advance(20);assert.deepEqual(log,['emp','ok','cpu:SMB-01','ok','cpu:ISH-01','ok','ordnance','ok']);assert.equal(q.has(p),false);});
test('queued targeted shot is canceled on target change',()=>{const {p,log,advance,request}=setup();request('rocket',true);p.target='other';p.busy=false;advance(20);assert.deepEqual(log,['Acción cancelada: cambió el estado o el objetivo']);});
test('queued skill is canceled after disconnect or sector change',()=>{for(const change of [p=>p.valid=false,p=>p.zone='1-3']){const {p,log,advance,request}=setup();request('emp');change(p);advance(20);assert.deepEqual(log,['Acción cancelada: cambió el estado o el objetivo']);}});
test('busy timeout drops only undispatched request',()=>{const {p,q,log,advance,request}=setup();request('rocket');advance(2500);assert.deepEqual(log,['Acción ocupada; vuelve a intentarlo']);assert.equal(q.has(p),false);});
test('no second dispatch until prior action acknowledges, duplicate ack ignored',()=>{const {p,q,log,advance,request}=setup();let finish;p.busy=false;request('rocket',true,done=>{log.push('rocket');finish=done;});request('emp');advance(200);assert.deepEqual(log,['rocket']);finish({ok:true});finish({ok:true});advance(0);assert.deepEqual(log,['rocket','ok','emp','ok']);assert.equal(q.has(p),false);});
