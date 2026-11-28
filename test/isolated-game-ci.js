'use strict';
// Disposable local test server in a separate process to isolate simulation and client CPU.
const assert=require('node:assert/strict'),{fork}=require('node:child_process'),{once}=require('node:events');
function guard(){const db=new URL(process.env.DATABASE_URL||'postgresql://invalid');assert.equal(process.env.GG_TEST_DB,'1');assert.ok(['localhost','127.0.0.1'].includes(db.hostname)&&db.pathname==='/gg_test'&&db.username==='gg_test','Disposable CI database required');}
async function worker(){guard();const {createAccounts}=require('../accounts'),{createGame}=require('../server');const accounts=createAccounts(process.env.DATABASE_URL);await accounts.ready();const game=createGame({accounts,npcCount:42,boxCount:0});game.server.listen(0,'127.0.0.1');await once(game.server,'listening');process.send({ready:true,port:game.server.address().port});let closing=false;
 async function stop(){if(closing)return;closing=true;try{await game.close();}finally{if(process.connected)process.disconnect();}}
 process.on('disconnect',()=>{stop().catch(()=>process.exitCode=1);});
 process.on('message',async m=>{try{if(m.kind==='stats')process.send({id:m.id,value:game.performanceStats()});else if(m.kind==='delivery')process.send({id:m.id,value:game.stateDeliveryStats()});else if(m.kind==='close'){await stop();}}catch{process.exitCode=1;await stop();}});
}
async function start({staggered=false}={}){guard();const child=fork(__filename,[],{env:{...process.env,GG_STAGGER_SNAPSHOTS:staggered?'1':'0'},stdio:['ignore','inherit','inherit','ipc']});let seq=0,closed=false;const pending=new Map();let readyResolve,readyReject;
 const ready=new Promise((resolve,reject)=>{readyResolve=resolve;readyReject=reject;});
 const fail=()=>{readyReject(Error('Isolated server exited'));for(const p of pending.values())p.reject(Error('Isolated server exited'));pending.clear();};
 child.on('exit',fail);child.on('error',fail);child.on('message',m=>{if(m.ready)readyResolve(m.port);else if(pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);p.resolve(m.value);}});
 const timer=setTimeout(()=>readyReject(Error('Isolated server startup timeout')),30000);let port;try{port=await ready;}catch(e){child.kill();throw e;}finally{clearTimeout(timer);}
 function request(kind){return new Promise((resolve,reject)=>{const id=++seq;const t=setTimeout(()=>{pending.delete(id);reject(Error('Isolated server stats timeout'));},5000);pending.set(id,{resolve:v=>{clearTimeout(t);resolve(v);},reject:e=>{clearTimeout(t);reject(e);}});child.send({id,kind},error=>{if(error&&pending.has(id)){pending.get(id).reject(error);pending.delete(id);}});});}
 async function close(){if(closed)return;closed=true;if(child.exitCode!==null||child.signalCode!==null)return;const exited=once(child,'exit');const t=setTimeout(()=>child.kill('SIGKILL'),15000);try{child.send({kind:'close'},()=>{});await exited;}finally{clearTimeout(t);}}
 return {base:'http://127.0.0.1:'+port,performanceStats:()=>request('stats'),stateDeliveryStats:()=>request('delivery'),close};
}
module.exports={start};if(require.main===module)worker().catch(e=>{console.error(e.message);process.exit(1);});
