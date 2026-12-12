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
const staggered=process.argv.includes('--staggered'),isolated=staggered||process.argv.includes('--isolated'),soak=process.argv.includes('--soak'),lite=isolated||process.argv.includes('--cadence-lite'),combat=soak||lite||process.argv.includes('--combat');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,ms,label)=>{const deadline=Date.now()+ms;while(Date.now()<deadline){if(await fn())return;await wait(100);}throw Error('Timeout: '+label);};
const db=new URL(process.env.DATABASE_URL||'postgresql://invalid');
assert.equal(process.env.GG_TEST_DB,'1');
assert.ok(['localhost','127.0.0.1'].includes(db.hostname)&&db.pathname==='/gg_test'&&db.username==='gg_test','Disposable CI database required');
async function main(){
 const pool=new Pool({connectionString:db.href,max:2});
 const ids=[],tokens=[],sockets=[],states=new Map(),network=new Map();let measuring=false,measurementStart=0;const damageByPilot=new Map();let npcLasers=0;
 let accounts,game,base;
 const tag=crypto.randomBytes(4).toString('hex');
 async function connect(i){
  const modern=i!==0,codec=decoder(),stats={modern,wire:0,full:0,frames:0,deltas:0,skipped:0,received:0,keyframes:0,decoded:0,lastStateAt:0,maxGapMs:0,lastSequence:null,sequenceGaps:0};
  const s=io(base,{transports:['websocket'],forceNew:true,reconnection:false,autoConnect:false,auth:modern?{stateProtocol:80}:{},extraHeaders:{Cookie:'gg_session='+tokens[i]}});network.set(s,stats);
  sockets.push(s);
  s.on('gg:laserDamage',e=>{if(combat&&measuring&&Number.isFinite(e?.amount)&&e.amount>0)damageByPilot.set(s.id,(damageByPilot.get(s.id)||0)+1);});
  s.on('laser',e=>{if(combat&&measuring&&i===0&&e?.kind==='drone')npcLasers++;});
  s.on('state',packet=>{stats.received++;if(packet?.v===80&&packet.f)stats.keyframes++;const state=modern?codec.decode(packet):packet;if(!state){if(measuring)stats.skipped++;return;}stats.decoded++;states.set(s.id,state);if(measuring){const now=performance.now();stats.maxGapMs=Math.max(stats.maxGapMs,now-(stats.lastStateAt||measurementStart));stats.lastStateAt=now;if(modern&&Number.isSafeInteger(packet.s)){if(stats.lastSequence!==null)stats.sequenceGaps+=Math.max(0,packet.s-stats.lastSequence-1);stats.lastSequence=packet.s;}stats.frames++;if(!lite){stats.wire+=Buffer.byteLength(JSON.stringify(packet));stats.full+=Buffer.byteLength(JSON.stringify(state));}if(packet.v===80&&packet.d)stats.deltas++;}});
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
   if(combat){const laser=crypto.randomUUID();await pool.query("INSERT INTO gg_v13_inventory(account_id,instance_id,code,category,level) VALUES($1,$2,'LF-1','lasers',1)",[id,laser]);await pool.query("INSERT INTO gg_v13_hangar(account_id,ship,configs,active) VALUES($1,'goliath',$2,0)",[id,JSON.stringify([[laser],[laser]])]);await pool.query("INSERT INTO gg_v13_ammo(account_id,code,quantity) VALUES($1,'LCB-10',1000)",[id]);}
   await pool.query("INSERT INTO player_sessions(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[crypto.createHash('sha256').update(token).digest('hex'),id]);
  }
  if(isolated){await accounts.close();accounts=null;game=await require('./isolated-game-ci').start({staggered});base=game.base;}
  else{game=createGame({accounts,npcCount:combat?42:0,boxCount:0});game.server.listen(0,'127.0.0.1');await once(game.server,'listening');base='http://127.0.0.1:'+game.server.address().port;}
  const pilots=await Promise.all(Array.from({length:40},(_,i)=>connect(i)));
  assert.equal(pilots.filter(x=>x.ack.ok).length,40,JSON.stringify(pilots.filter(x=>!x.ack.ok).map(x=>x.ack)));
  assert.equal((await health()).players,40);
  const overflow=await connect(40);assert.equal(overflow.ack.ok,false);assert.equal(overflow.ack.code,'SERVER_FULL');
  try{await until(()=>pilots.every(({s})=>states.get(s.id)?.players?.some(p=>p.id===s.id)),15000,'all pilots receive own state');}catch(e){console.error('STATE DIAGNOSTICS: '+JSON.stringify(pilots.map(({s,ack},i)=>({i,connected:s.connected,stats:network.get(s),own:states.get(s.id)?.players?.some(p=>p.id===ack.id)??false,players:states.get(s.id)?.players?.length??0}))));throw e;}
  // Five seconds of concurrent movement, measuring actual negotiated payloads.
  const deliveryStart=await game.stateDeliveryStats();measurementStart=performance.now();measuring=true;
  if(combat){
   await until(()=>pilots.every(({s})=>states.get(s.id)?.npcs?.length>0),15000,'all pilots receive populated map');
   const selected=new Map(),peak={npcs:0,attacking:0};
   const started=Date.now(),windows=[];let previousHits=0,previousWindow=started;
   for(let tick=0;tick<(soak?240:60);tick++){
    await Promise.all(pilots.map(async({s},i)=>{
     const state=states.get(s.id),me=state?.players?.find(p=>p.id===s.id);if(!me||me.deadUntil)return;
     const targets=(state.npcs||[]).filter(n=>n.hp>0).sort((a,b)=>Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(b.x-me.x,b.y-me.y));
     peak.npcs=Math.max(peak.npcs,targets.length);
     const n=targets.find(n=>n.id===selected.get(s.id))||targets[i%Math.min(4,targets.length)];if(!n)return;
     const d=Math.hypot(n.x-me.x,n.y-me.y);
     if(d>450)s.emit('move',{x:n.x,y:n.y});
     if(d<550&&(selected.get(s.id)!==n.id||!me.attack)){const a=await s.timeout(5000).emitWithAck('select',n.id);if(a.target===n.id){const b=await s.timeout(5000).emitWithAck('attack',true);if(b.attack)selected.set(s.id,n.id);}}
    }));
    peak.attacking=Math.max(peak.attacking,pilots.filter(({s})=>states.get(s.id)?.players?.some(p=>p.id===s.id&&p.attack)).length);
    await wait(500);
    if(soak&&(tick+1)%60===0){
     const hits=[...damageByPilot.values()].reduce((a,b)=>a+b,0),now=Date.now();
     const status=await health();assert.equal(status.players,40);assert.ok(pilots.every(({s})=>s.connected),'all authenticated pilots remain connected');
     const memory=process.memoryUsage(),timing=await game.performanceStats(),window={elapsedMs:now-previousWindow,damageEvents:hits-previousHits,connected:status.players,heapUsedBytes:memory.heapUsed,rssBytes:memory.rss,timing};
     windows.push(window);console.log('SOAK RC96 WINDOW: '+JSON.stringify(window));previousHits=hits;previousWindow=now;
    }
   }
   if(soak){assert.equal(windows.length,4);assert.ok(windows.every(w=>w.damageEvents>=10),'combat damage must continue throughout all four windows');}
   const hits=[...damageByPilot.values()].reduce((a,b)=>a+b,0);
   console.log('COMBAT RC93: '+JSON.stringify({durationMs:Date.now()-started,scenario:staggered?'staggered-30s':isolated?'isolated-30s':lite?'cadence-lite-30s':soak?'soak-120s':'combat-30s',clients:40,peakVisibleNpcs:peak.npcs,peakAttacking:peak.attacking,pilotsWithDamage:damageByPilot.size,confirmedDamageEvents:hits,npcLasers}));
   assert.ok(peak.npcs>=10,'populated map required');assert.ok(damageByPilot.size>=10&&hits>=40,'actual concurrent combat damage required');
   await Promise.all(pilots.map(({s})=>s.timeout(5000).emitWithAck('attack',false)));
  }else for(let tick=0;tick<20;tick++){
   for(const [i,{s}] of pilots.entries())s.emit('move',{x:6000+((i+tick)%20)*12,y:4000+((i+tick)%10)*12});
   await wait(250);
  }
  const measurementEnd=performance.now(),deliveryEnd=await game.stateDeliveryStats();measuring=false;
  assert.equal((await health()).players,40);
  assert.ok(pilots.every(({s})=>s.connected&&states.get(s.id)?.players?.some(p=>p.id===s.id)));
  const legacy=network.get(pilots[0].s);assert.ok(legacy.frames>0);assert.equal(legacy.wire,legacy.full);assert.equal(legacy.deltas,0);
  const modern=pilots.slice(1).map(({s})=>network.get(s));assert.ok(modern.every(m=>m.frames>0&&m.deltas>0),'all modern clients must decode deltas');
  const total=modern.reduce((a,m)=>({wire:a.wire+m.wire,full:a.full+m.full,frames:a.frames+m.frames,skipped:a.skipped+m.skipped}),{wire:0,full:0,frames:0,skipped:0});
  if(!lite)assert.ok(total.wire<total.full,'negotiated protocol must reduce payload bytes');if(soak)assert.ok(total.skipped===0,'all received protocol packets must decode');
  const deliveryCounters=Object.fromEntries(Object.keys(deliveryStart).map(k=>[k,deliveryEnd[k]-deliveryStart[k]]));
  const {opportunities,missingSocket,backpressureSkipped,keyframeAttempts,deltaAttempts,legacyAttempts}=deliveryCounters;
  assert.ok(Object.values(deliveryCounters).every(v=>Number.isSafeInteger(v)&&v>=0));
  assert.equal(opportunities,missingSocket+backpressureSkipped+keyframeAttempts+deltaAttempts+legacyAttempts,'all snapshot opportunities must be accounted for');
  assert.ok(keyframeAttempts>0&&deltaAttempts>0&&legacyAttempts>0);
  console.log('DELIVERY RC102 SERVER: '+JSON.stringify({...deliveryCounters,backpressurePercent:100*backpressureSkipped/Math.max(1,opportunities),payloadMeasurement:!lite,isolated,staggered}));
  const elapsedMs=measurementEnd-measurementStart;
  const delivery=pilots.map(({s},i)=>{const m=network.get(s);return {pilot:i,modern:m.modern,decodedHz:m.frames*1000/elapsedMs,maxGapMs:Math.max(m.maxGapMs,measurementEnd-(m.lastStateAt||measurementStart)),encodedSequenceGaps:m.sequenceGaps};});
  const hz=delivery.map(m=>m.decodedHz).sort((a,b)=>a-b),gaps=delivery.map(m=>m.maxGapMs).sort((a,b)=>a-b);
  console.log('DELIVERY RC99: '+JSON.stringify({elapsedMs:Math.round(elapsedMs),nominalHz:10,payloadMeasurement:!lite,isolated,staggered,minimumHz:hz[0],medianHz:(hz[19]+hz[20])/2,maximumHz:hz[39],worstGapMs:gaps[39],pilotsBelow5Hz:hz.filter(v=>v<5).length,encodedSequenceGaps:delivery.reduce((sum,m)=>sum+m.encodedSequenceGaps,0),perPilot:delivery}));
  assert.ok(delivery.every(m=>Number.isFinite(m.decodedHz)&&m.decodedHz>0&&Number.isFinite(m.maxGapMs)),'all pilots received measurable state updates');
  const timing=await game.performanceStats();assert.ok(timing.samples>0&&Number.isFinite(timing.workMs.p95)&&Number.isFinite(timing.intervalMs.p95));console.log('SERVER TICK RC83: '+JSON.stringify(timing));
  if(!lite)console.log('NETWORK RC80: '+JSON.stringify({...total,clients:modern.length,legacyClients:1,reductionPercent:Number((100*(1-total.wire/total.full)).toFixed(2))}));
  const first=pilots[0].s;first.disconnect();
  await until(async()=>(await health()).players===39,10000,'slot release');
  const replacement=await overflow.s.timeout(60000).emitWithAck('join',{});
  assert.equal(replacement.ok,true,JSON.stringify(replacement));assert.equal((await health()).players,40);
  await until(()=>states.get(overflow.s.id)?.players?.some(p=>p.id===overflow.s.id),15000,'replacement receives own decoded state');
  console.log('PASS: 40 simultaneous authenticated sockets, 41st rejected, '+(combat?'populated-map combat':'movement snapshots')+', health, slot reuse.');
 }finally{
  for(const s of sockets)s.disconnect();
  try{if(game)await game.close();else if(accounts)await accounts.close();}
  finally{try{if(ids.length)await pool.query('DELETE FROM accounts WHERE id=ANY($1::uuid[])',[ids]);}finally{await pool.end();}}
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
