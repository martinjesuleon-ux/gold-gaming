'use strict';
// Dedicated disposable CI database; never run against a deployed service.
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const {once}=require('node:events');
const {Pool}=require('pg');
const {io}=require('socket.io-client');
const {createAccounts}=require('../accounts');
const {createGame}=require('../server');
const {decoder}=require('../public/network-state-v280');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,ms,label)=>{const deadline=Date.now()+ms;while(Date.now()<deadline){if(await fn())return;await wait(100);}throw Error('Timeout: '+label);};
const db=new URL(process.env.DATABASE_URL||'postgresql://invalid');
assert.equal(process.env.GG_TEST_DB,'1');
assert.ok(['localhost','127.0.0.1'].includes(db.hostname)&&db.pathname==='/gg_test'&&db.username==='gg_test','Disposable CI database required');
async function main(){
 const pool=new Pool({connectionString:db.href,max:2});
 const ids=[],tokens=[],sockets=[],states=new Map(),network=new Map();let measuring=false;
 let accounts,game,base;
 const tag=crypto.randomBytes(4).toString('hex');
 async function connect(i){
  const modern=i!==0,codec=decoder(),stats={modern,wire:0,full:0,frames:0,deltas:0,skipped:0,received:0,keyframes:0,decoded:0};
  const s=io(base,{transports:['websocket'],forceNew:true,reconnection:false,autoConnect:false,auth:modern?{stateProtocol:80}:{},extraHeaders:{Cookie:'gg_session='+tokens[i]}});network.set(s,stats);
  sockets.push(s);
  s.on('state',packet=>{stats.received++;if(packet?.v===80&&packet.f)stats.keyframes++;const state=modern?codec.decode(packet):packet;if(!state){if(measuring)stats.skipped++;return;}stats.decoded++;states.set(s.id,state);if(measuring){stats.frames++;stats.wire+=Buffer.byteLength(JSON.stringify(packet));stats.full+=Buffer.byteLength(JSON.stringify(state));if(packet.v===80&&packet.d)stats.deltas++;}});
  const connection=once(s,'connect');s.connect();
  await Promise.race([connection,wait(10000).then(()=>{if(!s.connected)throw Error('connect timeout');})]);
  const ack=await s.timeout(60000).emitWithAck('join',{});
  return {s,ack};
 }
 async function health(){const response=await fetch(base+'/health',{signal:AbortSignal.timeout(10000)});assert.equal(response.status,200);return response.json();}
 try{
  accounts=createAccounts(db.href);await accounts.ready();
  for(let i=0;i<41;i++){
   const id=crypto.randomUUID(),token=crypto.randomBytes(32).toString('hex');ids.push(id);tokens.push(token);
   await pool.query('INSERT INTO accounts(id,username,email,password_hash) VALUES($1,$2,$3,$4)',[id,'Load'+tag+i,'load'+tag+i+'@example.invalid','ci-only']);
   await pool.query("INSERT INTO player_progress(account_id,ship) VALUES($1,'scout')",[id]);
   await pool.query("INSERT INTO player_sessions(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[crypto.createHash('sha256').update(token).digest('hex'),id]);
  }
  game=createGame({accounts,npcCount:0,boxCount:0});
  game.server.listen(0,'127.0.0.1');await once(game.server,'listening');base='http://127.0.0.1:'+game.server.address().port;
  const pilots=await Promise.all(Array.from({length:40},(_,i)=>connect(i)));
  assert.equal(pilots.filter(x=>x.ack.ok).length,40,JSON.stringify(pilots.filter(x=>!x.ack.ok).map(x=>x.ack)));
  assert.equal((await health()).players,40);
  const overflow=await connect(40);assert.equal(overflow.ack.ok,false);assert.equal(overflow.ack.code,'SERVER_FULL');
  try{await until(()=>pilots.every(({s})=>states.get(s.id)?.players?.some(p=>p.id===s.id)),15000,'all pilots receive own state');}catch(e){console.error('STATE DIAGNOSTICS: '+JSON.stringify(pilots.map(({s,ack},i)=>({i,connected:s.connected,stats:network.get(s),own:states.get(s.id)?.players?.some(p=>p.id===ack.id)??false,players:states.get(s.id)?.players?.length??0}))));throw e;}
  // Five seconds of concurrent movement, measuring actual negotiated payloads.
  measuring=true;
  for(let tick=0;tick<20;tick++){
   for(const [i,{s}] of pilots.entries())s.emit('move',{x:6000+((i+tick)%20)*12,y:4000+((i+tick)%10)*12});
   await wait(250);
  }
  measuring=false;
  assert.equal((await health()).players,40);
  assert.ok(pilots.every(({s})=>s.connected&&states.get(s.id)?.players?.some(p=>p.id===s.id)));
  const legacy=network.get(pilots[0].s);assert.ok(legacy.frames>0);assert.equal(legacy.wire,legacy.full);assert.equal(legacy.deltas,0);
  const modern=pilots.slice(1).map(({s})=>network.get(s));assert.ok(modern.every(m=>m.frames>0&&m.deltas>0),'all modern clients must decode deltas');
  const total=modern.reduce((a,m)=>({wire:a.wire+m.wire,full:a.full+m.full,frames:a.frames+m.frames,skipped:a.skipped+m.skipped}),{wire:0,full:0,frames:0,skipped:0});
  assert.ok(total.wire<total.full,'negotiated protocol must reduce payload bytes');
  const timing=game.performanceStats();assert.ok(timing.samples>0&&Number.isFinite(timing.workMs.p95)&&Number.isFinite(timing.intervalMs.p95));console.log('SERVER TICK RC83: '+JSON.stringify(timing));
  console.log('NETWORK RC80: '+JSON.stringify({...total,clients:modern.length,legacyClients:1,reductionPercent:Number((100*(1-total.wire/total.full)).toFixed(2))}));
  const first=pilots[0].s;first.disconnect();
  await until(async()=>(await health()).players===39,10000,'slot release');
  const replacement=await overflow.s.timeout(60000).emitWithAck('join',{});
  assert.equal(replacement.ok,true,JSON.stringify(replacement));assert.equal((await health()).players,40);
  await until(()=>states.get(overflow.s.id)?.players?.some(p=>p.id===overflow.s.id),15000,'replacement receives own decoded state');
  console.log('PASS: 40 simultaneous authenticated sockets, 41st rejected, movement snapshots, health, slot reuse.');
 }finally{
  for(const s of sockets)s.disconnect();
  try{if(game)await game.close();else if(accounts)await accounts.close();}
  finally{try{if(ids.length)await pool.query('DELETE FROM accounts WHERE id=ANY($1::uuid[])',[ids]);}finally{await pool.end();}}
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
