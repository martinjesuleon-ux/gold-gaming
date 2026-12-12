// GG_RC129_MISSILE_PRECISION
// GG_CYBORG_RC104
// GG_RC8500_TEXTURES
// GG_UBA_TEAMS_RC8493
// GG_INVASION_ACCESS_RC8487
// GG_INVASION_NATIVE_RC8486
// GG_RESPAWN_BASE_RC8485
// GG_VANT_CONFIG_BONUS_RC8481
// GG_UBA_LIVE_SERIES_20261205
'use strict';
const {eligibleForNpcXp,guardTarget,selectGuardTarget,npcRetaliatesAgainstPet,recordPilotAggression,pilotGuardTarget,selectPilotGuardTarget}=require('./pet-combat-rules-v173');
const {factors:boosterFactors,rocketCooldown}=require('./boosters-v112');const {logoutDelay,logoutBlocked,logoutState}=require('./logout-v222');const {clanStationEffects}=require('./stations-v113');const express=require('express');const http=require('node:http');const path=require('node:path');const crypto=require('node:crypto');const {Server}=require('socket.io');const {createAccounts}=require('./accounts');
const catalogV13=require('./data/catalog-v13.json');const {DEFS,WAVES,SHARED}=require('./gates-v14');const {MAPS,homeBase,galaxyPortals,portals,portalArrival,physicalPortals239,linkedPortalArrival239,mapJumpArrival,requiredLevel,population}=require('./maps-v14');const {eligible,damageFactor}=require('./pvp-v15');const {createGroups}=require('./groups-v15');const {npcCargo}=require('./minerals-v17');const {factor}=require('./upgrades-v18');const {MINES,RULES:MR,mineImpact}=require('./mines-v18');const {repairRate}=require('./cpus-v18');const {cpuEnabled,setCpu,cpuState,autoWeapons,extraView}=require('./cpu-controls-v235');const {TECH,isActive:techActive,leechAmount}=require('./assembly-v19');const {points:dronePoints}=require('./drones-v19');const {get:formationDef,bonuses:formationBonus,stats:formationStats,absorption:formationAbsorption,combatFactor,shieldDelta}=require('./formations-v19');const {ABILITIES,definitions:abilityDefinitions,active:abilityActive,activate:activateAbility,heal:baseHeal8497,speedFactor,incoming,breakCloak}=require('./abilities-v18');const alienStats=require('./data/npcs-v14.json');const {createHadesLobbies}=require('./hades-lobby-v14');const {salvo,hit}=require('./equipment-v13');const {enhancedLaser}=require('./pilot-v19');
const {laserInterval,canRunBackground,preservePassiveAttack}=require('./laser-cadence-rc147');
const combatTrace148=require('./combat-trace-rc148');
const {followGoal}=require('./npc-follow-rc149');
const titanEscort=require('./titan-escort');
const WORLD={w:12000,h:8000};const SHIPS={scout:{hp:900,shield:450,speed:420,damage:110},tank:{hp:1800,shield:950,speed:255,damage:155}};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),random=(a,b)=>a+Math.random()*(b-a),point=()=>({x:random(150,WORLD.w-150),y:random(150,WORLD.h-150)}),validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const {createJoinReservations}=require('./join-reservations-v203');const {buildZoneSnapshots,snapshotFor}=require('./zone-snapshot-v163');const {groupByZone,nearestEligible}=require('./npc-targeting-v163');const {BoxIndex,petEligible,petResourceEligible}=require('./box-index-v163');const {runDue}=require('./event-calendar-v158');const {runMaintenance,onceAsync,trackPending,drainPending}=require('./stability-v160');const {upcomingEvents,createSnapshotCache}=require('./event-feed-v159');const {pirateEventsForDay}=require('./loot-v14');
const {encoder:networkEncoder}=require('./public/network-state-v280');const {createTickMetrics}=require('./tick-metrics-v283');const {performance}=require('node:perf_hooks');
function createGame({savedEvents=null,password=process.env.ADMIN_PASSWORD||'',npcCount=42,boxCount=75,accounts=createAccounts(process.env.DATABASE_URL)}={}){
 const app=express(),server=http.createServer(app),io=new Server(server,{maxHttpBufferSize:8192});const hadesLobbies=createHadesLobbies(),groups=createGroups();const players=new Map(),npcs=new Map(),boxes=new BoxIndex(),mines=new Map(),active=new Map(),joinReservations=createJoinReservations({capacity:40}),pending=new Set(),unpersistedDeaths=new Map();const stateEncoders=new WeakMap();const snapshotCadence=require('./snapshot-cadence-v305').createSnapshotCadence(process.env.GG_STAGGER_SNAPSHOTS==='1');const tickMetrics=createTickMetrics();const stateDelivery={opportunities:0,missingSocket:0,backpressureSkipped:0,keyframeAttempts:0,deltaAttempts:0,legacyAttempts:0};let seq=0,tick=0,closing=false;const timers=new Set(),attempts=new Map();const ajpCooldowns=new Map(),AJP_CHARGE_MS=10000,AJP_COOLDOWN_MS=60000;
 const {createLobby:makeUBALobby,accept:acceptUBA,advance:advanceUBA,forfeit:forfeitUBA,expireOffer,finishRound:finishUbaRound,teamOf:ubaTeamOf,isOpponent:ubaIsOpponent,chooseRoundWinner:ubaRoundWinner,RULES:ubaRules}=require('./uba-v126');const {createArena,viewArena}=require('./uba-arena-v128');
 const ubaEligible=p=>!!p&&players.get(p.id)===p&&p.level>=ubaRules.minLevel&&!invasionZone(p.zone)&&!p.invasionReturn&&!ubaSettling.has(p.accountId)&&!p.deadUntil&&!p.gate&&!p.gatePending&&!p.hadesPending&&!p.godMode&&!p.shotPending&&!p.reloadPending&&!p.upgradePending&&!p.cbsBusy&&!p.petPending;
 const ubaLobby=makeUBALobby({eligible:p=>ubaEligible(p)&&(!liveUBA()||!!MAPS[p.zone]&&safeZone(p)&&!p.attack)}),arenas=new Map(),ubaSettling=new Set();
 const ice=require('./ice-v146'),iceEnabled=()=>process.env.GG_ICE_ENABLED==='1';let iceRun=null;
 const iceTarget=id=>typeof id==='string'&&id.startsWith('ice:');
 function iceUnit(id){const e=iceRun;if(!e||!iceTarget(id))return null;const key=id.slice(4);return key===e.boss.id?e.boss:e.icy.get(key);}
 function icePilot(p,e=iceRun,allowTransit=true){return !!p&&!!e&&iceEnabled()&&e.phase==='active'&&p.zone===e.map&&p.hp>0&&!p.deadUntil&&!p.gate&&(!p.gatePending||(allowTransit&&!combatGateBlocked(p)))&&!p.ubaReturn&&!p.invasionReturn&&!p.godMode&&!safeZone(p);}
 function iceView(zone){return iceEnabled()&&iceRun?.map===zone?ice.view(iceRun):null;}
 function syncProgress(p){if(!p||!accounts.progressRead||closing||p.progressSyncPending)return Promise.resolve();p.progressSyncPending=true;
 const job=p.writes.catch(()=>{}).then(async()=>{const r=await accounts.progressRead(p.accountId);if(!r||players.get(p.id)!==p)return;const values={credits:Number(r.credits),experience:Number(r.experience),level:Number(r.level),honor:Number(r.honor),uridium:Number(r.uridium)};if(!Object.values(values).every(Number.isSafeInteger))throw Error('Progreso fuera de rango');Object.assign(p,values);}).finally(()=>{p.progressSyncPending=false;pending.delete(job);});p.writes=job;pending.add(job);return job;}

// GG_EVENT_PROGRESS_V332

const eventMissionJobsV332=new Set();

function eventMissionCreditV332(kind,eventId,rows){
 if(!eventId||!Array.isArray(rows))return;

 for(const row of rows){
  const accountId=row.accountId;
  const damage=Math.floor(Number(row.damage));

  if(!accountId||!Number.isSafeInteger(damage)||damage<=0)
   continue;

  const key=kind+':'+eventId+':'+accountId;

  if(eventMissionJobsV332.has(key))continue;
  eventMissionJobsV332.add(key);

  const job=Promise.resolve().then(async()=>{
   await accounts.missionEvent(
    accountId,'event-damage',kind,damage
   );

   await accounts.missionEvent(
    accountId,'event-kill',kind,1
   );

   const current=active.get(accountId);

   if(current){
    io.to(current.id).emit('gg:missionProgress');
   }
  });

  pending.add(job);

  job.catch(error=>{
   console.error('EVENT MISSION V332',error.message);
  }).finally(()=>{
   pending.delete(job);
  });
 }
}



// GG_SPACEBALL_MISSION_V335
require('./spaceball-v138').setMissionHookV335(
 (accountId,type,count)=>{
  const job=Promise.resolve().then(()=>
   accounts.missionEvent(
    accountId,type,'SPACEBALL',count
   )
  );

  pending.add(job);

  job.catch(error=>{
   console.error('SPACEBALL MISSION V335',error.message);
  }).finally(()=>pending.delete(job));
 }
);


 function settleIce(e){if(e.settling||e.settled||!accounts.iceSettle||process.env.GG_ICE_REWARDS_ENABLED!=='1')return;e.settling=true;const rows=[...e.contributors].map(([accountId,damage])=>({accountId,damage}));const pay=()=>accounts.iceSettle(e.id,rows);e.nextSettlement=Date.now()+30000;const job=Promise.resolve().then(pay).catch(pay).then(r=>{
       e.settled=true;

       eventMissionCreditV332('ICE',e.id,rows);

       for(const x of r.rewards){const p=[...players.values()].find(p=>p.accountId===x.accountId);if(!p)continue;syncProgress(p).catch(()=>{});emitReward(p,'Meteorito',x);}}).catch(()=>{io.to(e.map).emit('notice','No se pudo guardar el reparto del meteorito');}).finally(()=>{e.settling=false;pending.delete(job);});pending.add(job);}
 function collectIce(p,now){const e=iceRun;if(!e||!iceEnabled()||process.env.GG_ICE_REWARDS_ENABLED!=='1'||!accounts.iceBoxClaim||p.iceBoxPending)return;
 for(const b of e.boxes.values()){if(!ice.reserveBox(e,p,b.id,now))continue;p.iceBoxPending=true;const pay=()=>accounts.iceBoxClaim(p.accountId,e.id,b.id);const job=p.writes.catch(()=>{}).then(()=>Promise.resolve().then(pay).catch(pay)).then(r=>{ice.releaseBox(e,b,true);io.to(p.id).emit('notice','Caja de hielo: +'+r.uridium+' uridium');}).catch(err=>{ice.releaseBox(e,b,err.status===409);}).finally(()=>{p.iceBoxPending=false;pending.delete(job);});p.writes=job;pending.add(job);break;}
 }
 function tickIce(now,dt){const e=iceRun;if(!e||!iceEnabled())return;
 if(e.phase==='countdown'){const left=Math.max(0,Math.ceil((e.startAt-now)/1000));if([60,30,15,10,5,4,3,2,1].includes(left)&&e.lastCountdownNotice!==left){e.lastCountdownNotice=left;io.emit('notice','¡Un ICE METEOROID caerá en el mapa '+e.map+' dentro de '+left+' segundos!');}}
 const prev=e.phase,signals=ice.advance(e,now);
 if(prev!==e.phase){io.emit('notice',e.phase==='active'?'¡El ICE METEOROID ha caído en el mapa '+e.map+'! Su escolta está despertando.':e.phase==='expired'?'ICE METEOROID finalizado en '+e.map:'Evento de Hielo actualizado');if(e.phase==='active')io.emit('notice','ICE METEOROID en el mapa '+e.map+', posición '+Math.round(e.boss.x)+'/'+Math.round(e.boss.y));}
 if(e.phase==='defeated'&&!e.settled&&!e.settling&&now>=(e.nextSettlement||0)&&process.env.GG_ICE_REWARDS_ENABLED==='1')settleIce(e);if(e.phase==='expired'||(e.phase==='defeated'&&!e.boxes.size&&!e.settling&&(e.settled||process.env.GG_ICE_REWARDS_ENABLED!=='1'))){iceRun=null;return;}if(e.phase!=='active')return;
 if(signals.notice)io.emit('notice','ICE METEOROID en el mapa '+e.map+', posición '+Math.round(e.boss.x)+'/'+Math.round(e.boss.y));
 if(signals.ping)io.to(e.map).emit('v147:icePing',signals.ping);
 // GG_RC1261_ICE_NAVIGATION
 const ps=[...players.values()].filter(p=>
  icePilot(p,e,true)&&!p.cloaked&&
  !abilityActive(p,'ultimate-cloak',now)&&
  !(p.protectedUntil>now));

 if(!ps.length)return;

 for(const u of [e.boss,...e.icy.values()]){

  u.zone=e.map;
  u.type=u===e.boss?'boss':'drone';
  // GG_RC1265_NATIVE_ICE

  if(u!==e.boss){

   u.speed=250;
   u.mapNPC=true;

   const context={
    now,sameZone,safeZone,
    cloaked:(p,t)=>abilityActive(p,'ultimate-cloak',t)
   };

   const eligible=p=>
    !!p&&npcPilotEligible(u,p,context)&&
    !npcPursuitExpired(u,p,now,distance);

   let pilot=ps.find(p=>p.id===u.target);

   if(!eligible(pilot)){

    npcResetCombat(u);
    u.target=null;
    pilot=null;

    let best=650;

    for(const p of ps){

     if(!eligible(p))continue;

     let pursuing=0;

     for(const other of e.icy.values()){
      if(other!==u&&other.target===p.id)
       pursuing++;
     }

     if(pursuing>=4)continue;

     const d=distance(u,p);

     if(d<best){
      best=d;
      pilot=p;
     }
    }

    u.target=pilot?.id||null;
   }

   const bx=u.x,by=u.y;

   if(!pilot){

    if(!u.dest||distance(u,u.dest)<8){

     const a=Math.random()*Math.PI*2;
     const r=300+Math.random()*500;

     u.dest={
      x:clamp(e.boss.x+Math.cos(a)*r,25,WORLD.w-25),
      y:clamp(e.boss.y+Math.sin(a)*r,25,WORLD.h-25)
     };
    }

    move(u,u.dest,dt);

   }else{

    const nav=npcCombatNavigation(u,pilot,now,WORLD);

    if(nav.goal&&distance(u,nav.goal)>8)
     move(u,nav.goal,dt*nav.scale);

    u.angle=Math.atan2(pilot.y-u.y,pilot.x-u.x);

    if(!u.nextIceShot)
     u.nextIceShot=now+Math.random()*1100;

    if(npcCanFire(u,pilot)&&
       distance(u,pilot)<=npcAttackRange(u)&&
       now>=u.nextIceShot){

     u.nextIceShot=now+1100;

     laser(u,pilot);
     damage(pilot,u.damage,true);

     if(pilot.hp<=0&&!pilot.deadUntil){

      recordRankDeath(pilot);
      pilot.deadUntil=now+3000;
      pilot.attack=false;
      pilot.target=null;
      pilot.dest=null;
      setPetMode(pilot,'off');

      io.to(pilot.id).emit(
       'notice','Tu nave ha sido eliminada.'
      );
     }
    }
   }

   u.aiSpeed=Math.round(
    Math.hypot(u.x-bx,u.y-by)/Math.max(dt,.001)
   );

   continue;
  }

  u.damage=60000;

  let target=ps.find(p=>p.id===u.target);

  if(!target||distance(u,target)>1400){

   npcResetCombat(u);

   target=null;
   let best=1000;

   for(const p of ps){
    const d=distance(u,p);
    if(d<best){
     target=p;
     best=d;
    }
   }

   u.target=target?.id||null;
  }

  if(!target){

   if(!u.dest||distance(u,u.dest)<8)
    u.dest=point();

   move(u,u.dest,dt);
   continue;
  }

  const nav=npcCombatNavigation(u,target,now,WORLD);

  const beforeX=u.x,beforeY=u.y;

  if(nav.goal&&distance(u,nav.goal)>8)
   move(u,nav.goal,dt*nav.scale);

  const d=distance(u,target);

  if(d>0.01)
   u.angle=Math.atan2(target.y-u.y,target.x-u.x);

  u.aiSpeed=Math.round(
   Math.hypot(u.x-beforeX,u.y-beforeY)/
   Math.max(dt,0.001)
  );

  if(!npcCanFire(u,target)||
     d>600||
     now-(u.lastShot||0)<1100)continue;

 u.lastShot=now;laser({...u,zone:e.map,type:u===e.boss?'boss':'drone'},target);damage(target,u.damage,true);
 if(target.hp<=0&&!target.deadUntil){recordRankDeath(target);target.deadUntil=now+3000;target.attack=false;target.target=null;target.dest=null;setPetMode(target,'off');io.to(target.id).emit('notice','Tu nave ha sido eliminada por un NPC.');}}
 }
 function shootIce(p,now){const e=iceRun,u=iceUnit(p.target),code=p.ammo,count=p.lasers,a=catalogV13.ammo.find(a=>a.id===code);if(!icePilot(p,e)||!u||!p.attack||!a||a.shieldOnly||manualCombat.has(p)||p.shotPending||p.reloadPending||p.reloadRequested||p.upgradePending||!Number.isInteger(count)||count<1||count>100||!laserReady164(p,now,a.intervalMs))return;
 try{ice.validateShot(e,p,u.id,now);}catch{return;}markLaser164(p,now);p.shotPending=true;endRespawnProtection(p);breakCloak(p);const job=accounts.upgradedShot(p.accountId,code,count,'laser',{autoMineral:cpuEnabled(p,'NC-AWB'),aim:cpuEnabled(p,'AIM-02')}).then(shot=>{const stock=shot?.stock??null;if(shot){applyMineralStats(p,shot.upgrades);for(const [code,quantity] of Object.entries(shot.resources||{}))io.to(p.id).emit('v13:ammoStock',{code,quantity});}if(stock==null){p.attack=false;return io.to(p.id).emit('notice','Munición insuficiente');}io.to(p.id).emit('v13:ammoStock',{code,quantity:stock});if(closing||iceRun!==e||players.get(p.id)!==p||!icePilot(p,e)||p.target!=='ice:'+u.id||!p.attack)return;
 try{ice.validateShot(e,p,u.id);p.angle=Math.atan2(u.y-p.y,u.x-p.x);laser(p,u,a.id);if(Math.random()<a.miss)return;const amount=Math.max(1,Math.round(p.damage*a.multiplier*(p.boost?.damage||1)*shot.factor)),beforeIce1266={hp:u.hp,shield:u.shield},
  result=ice.hit(e,p,u.id,amount);

  // GG_RC1266_UNIVERSAL_LEECH

  if(result.dealt>0){
   technologyLeech(
    p,{...u,zone:e.map},beforeIce1266
   );
  }
  
 if(result.killed&&!result.boss&&
    process.env.GG_ICE_REWARDS_ENABLED==='1'){

  const reward=require('./data/npcs-v14.json').Icy;

  award(
   p,
   reward.credits,
   reward.xp,
   'Icy eliminado',
   reward.uridium,
   reward.honor
  ).then(()=>{

   io.to(p.id).emit('notice',
    'Icy: +25600 creditos | +32 Uridium | +6400 EXP | +32 Honor');

   syncProgress(p).catch(console.error);

  }).catch(error=>{

   console.error('RC1262 ICY REWARD:',error);

   io.to(p.id).emit('notice',
    'Error al guardar recompensa Icy');
  });
 }
 if(result.dealt>0)laserDamage(p,u,result.dealt,u===e.boss?100:54);if(result.killed){p.attack=false;p.target=null;if(result.boss){e.settlement=result.shares;settleIce(e);io.emit('notice','¡El ICE METEOROID del mapa '+e.map+' ha sido destruido! Recoge las cajas de hielo.');}else{
  
 // Recompensa procesada inmediatamente despues de ice.hit.
 }}}catch{}}).catch(()=>{p.attack=false;io.to(p.id).emit('notice','Disparo de Hielo no disponible');}).finally(()=>{p.shotPending=false;pending.delete(job);});pending.add(job);}
 const hitac=require('./hitac-v141'),hitacEnabled=()=>process.env.GG_HITAC_ENABLED==='1';let hitacRun=null;
 const hitacTarget=id=>typeof id==='string'&&id.startsWith('hitac:');
 function hitacUnit(id){return hitacTarget(id)?hitacRun?.units.get(id.slice(6)):null;}
 function hitacView(zone){return hitacEnabled()&&hitacRun?.phase==='active'&&hitacRun.map===zone?hitac.view(hitacRun):null;}
 function hitacPilot(p,c=hitacRun,allowTransit=false){return !!p&&!!c&&hitacEnabled()&&c.phase==='active'&&p.zone===c.map&&p.hp>0&&!p.deadUntil&&!p.gate&&(!p.gatePending||(allowTransit&&!combatGateBlocked(p)))&&!p.ubaReturn&&!p.invasionReturn&&!p.godMode&&!safeZone(p);}
 function hitacDeath(p,now){if(p.hp>0||p.deadUntil)return;recordRankDeath(p);p.deadUntil=now+3000;p.attack=false;p.target=null;p.dest=null;setPetMode(p,'off');io.to(p.id).emit('notice','Nave destruida por Hitac');}
 function tickHitac(now){const c=hitacRun;if(!c||!hitacEnabled())return;const ps=[...players.values()].filter(p=>hitacPilot(p,c,true)&&!safeZone(p)&&!p.cloaked&&!abilityActive(p,'ultimate-cloak',now)&&!(p.protectedUntil>now)),old=c.map,e=hitac.effects(c,ps,now);
 if(c.phase!=='active'){io.emit('notice','Hitac: '+(c.phase==='defeated'?'nodriza destruida':'convoy retirado'));hitacRun=null;return;}if(old!==c.map)io.emit('notice','Hitac ha llegado a '+c.map);
 for(const q of e.slows){const p=players.get(q.pilotId);if(p&&hitacPilot(p,c,true)&&!immune(p))p.slowUntil=Math.max(p.slowUntil||0,q.until);}
 for(const q of e.targets){const u=c.units.get(q.unitId),p=players.get(q.pilotId);if(!u||!hitacPilot(p,c,true)||now-(u.lastShot||0)<1100||distance(u,p)>hitac.RULES.attackRange)continue;u.lastShot=now;laser({...u,zone:c.map,type:u.boss?'boss':'drone'},p);damage(p,q.damage,true);hitacDeath(p,now);}
 if(e.ping)io.emit('v142:hitacPing',e.ping);
 }
 function shootHitac(p,now){const c=hitacRun,u=hitacUnit(p.target),code=p.ammo,count=p.lasers,a=catalogV13.ammo.find(a=>a.id===code);if(!hitacPilot(p,c)||!u||!p.attack||!a||a.shieldOnly||manualCombat.has(p)||p.shotPending||p.reloadPending||p.reloadRequested||p.upgradePending||!Number.isInteger(count)||count<1||count>100||!laserReady164(p,now,a.intervalMs))return;
 try{hitac.validateShot(c,p,u.id,now);}catch{return;}markLaser164(p,now);p.shotPending=true;endRespawnProtection(p);breakCloak(p);const job=accounts.upgradedShot(p.accountId,code,count,'laser',{autoMineral:cpuEnabled(p,'NC-AWB'),aim:cpuEnabled(p,'AIM-02')}).then(shot=>{const stock=shot?.stock??null;if(shot){applyMineralStats(p,shot.upgrades);for(const [code,quantity] of Object.entries(shot.resources||{}))io.to(p.id).emit('v13:ammoStock',{code,quantity});}if(stock==null){p.attack=false;return io.to(p.id).emit('notice','Munición insuficiente');}io.to(p.id).emit('v13:ammoStock',{code,quantity:stock});if(closing||hitacRun!==c||players.get(p.id)!==p||!hitacPilot(p,c)||p.target!=='hitac:'+u.id||!p.attack)return;
 try{hitac.validateShot(c,p,u.id);p.angle=Math.atan2(u.y-p.y,u.x-p.x);laser(p,u,a.id);if(Math.random()<a.miss)return;const amount=Math.max(1,Math.round(p.damage*a.multiplier*(p.boost?.damage||1)*shot.factor)),beforeHitac1266={hp:u.hp,shield:u.shield},
  result=hitac.hit(c,p,u.id,amount);

  if(!result.blocked&&result.damage>0){
   technologyLeech(
    p,{...u,zone:c.map},beforeHitac1266
   );
  }
  if(!result.blocked&&result.damage>0)laserDamage(p,u,amount,u.boss?100:64);if(result.blocked){io.to(p.id).emit('notice','Hitac protegido');return;}if(result.killed){p.attack=false;p.target=null;io.to(p.id).emit('notice',u.name+' eliminado');if(process.env.GG_HITAC_REWARDS_ENABLED==='1'&&accounts.hitacReward){const pay=()=>accounts.hitacReward(p.accountId,u.id);const job=p.writes.catch(()=>{}).then(()=>Promise.resolve().then(pay).catch(pay)).then(r=>{Object.assign(p,{credits:Number(r.balance.credits),experience:Number(r.balance.experience),level:Number(r.balance.level),honor:Number(r.balance.honor)});emitReward(p,'Hitac eliminado',r.reward);});p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>{pending.delete(job);io.to(p.id).emit('notice','No se pudo guardar recompensa Hitac');});}if(process.env.GG_HITAC_LOTTERY_ENABLED==='1'&&accounts.hitacCapsuleGrant){const grant=()=>accounts.hitacCapsuleGrant(p.accountId,u.id);const reward=p.writes.catch(()=>{}).then(()=>Promise.resolve().then(grant).catch(grant));p.writes=reward;pending.add(reward);reward.then(r=>{if(r.granted)io.to(p.id).emit('notice','Hitac: cápsula obtenida');},()=>io.to(p.id).emit('notice','No se pudo guardar cápsula Hitac')).finally(()=>pending.delete(reward));}for(const q of hitac.explosionTargets(c,result.explosion,[...players.values()])){const v=players.get(q.pilotId);if(!v||safeZone(v)||v.protectedUntil>Date.now())continue;damage(v,q.damage,true);hitacDeath(v,Date.now());}}}catch{}}).catch(()=>{p.attack=false;io.to(p.id).emit('notice','Disparo Hitac no disponible');}).finally(()=>{p.shotPending=false;pending.delete(job);});pending.add(job);}
 const spaceball=require('./spaceball-v138'),spaceballEnabled=()=>process.env.GG_SPACEBALL_ENABLED==='1';let spaceballGame=null;
 function restoreLiveEvent(value){
  return value&&JSON.parse(JSON.stringify(value),(key,item)=>item?.__ggMap?new Map(item.__ggMap):item);
 }
 if(iceEnabled())iceRun=restoreLiveEvent(savedEvents?.ice);
 if(hitacEnabled()){hitacRun=restoreLiveEvent(savedEvents?.hitac);if(hitacRun)hitacRun.last=Date.now();}
 if(spaceballEnabled()){
  spaceballGame=restoreLiveEvent(savedEvents?.spaceball);
  if(spaceballGame){spaceballGame.motion=null;spaceball.advance(spaceballGame,Date.now());}
 }
 let checkpoint=Promise.resolve(),lastCheckpoint='',checkpointAt=0;
 function saveLiveEvents(){
  if(!accounts.saveLiveEvents)return checkpoint;
  const state=JSON.stringify({spaceball:spaceballGame,ice:iceRun,hitac:hitacRun},(key,value)=>{
   if(key==='pending'||typeof value==='function')return undefined;
   return value instanceof Map?{__ggMap:[...value]}:value;
  });
  if(state===lastCheckpoint)return checkpoint;
  lastCheckpoint=state;
  checkpoint=checkpoint.then(()=>accounts.saveLiveEvents(state)).catch(e=>{
   if(lastCheckpoint===state)lastCheckpoint='';
   console.error('No se pudo guardar eventos:',e.code||e.message);
  });
  return checkpoint;
 }
 const ballTarget='event:spaceball';
 function spaceballView(now=Date.now()){return spaceballEnabled()&&spaceballGame?spaceball.view(spaceballGame,now):null;}
 function canShootBall(p,g=spaceballGame,ordnanceInFlight=false){return !!g&&spaceballEnabled()&&g.active&&p.zone==='4-4'&&!p.deadUntil&&!combatGateBlocked(p)&&!p.gate&&!p.ubaReturn&&!p.invasionReturn&&!p.godMode&&!portalProtected(p)&&!p.reloadPending&&!p.reloadRequested&&(ordnanceInFlight||!p.upgradePending)&&!p.shotPending;}
 function shootBall(p,now){const g=spaceballGame,ammo=p.ammo,count=p.lasers,a=catalogV13.ammo.find(a=>a.id===ammo);if(!canShootBall(p,g)||manualCombat.has(p)||p.shotPending||!p.attack||!a||!Number.isInteger(count)||count<1||count>100||!laserReady164(p,now,a.intervalMs)||g.busy)return;try{spaceball.validateShot(g,p,ammo,now);}catch{return;}markLaser164(p,now);p.shotPending=true;g.busy=true;endRespawnProtection(p);breakCloak(p);const key=crypto.randomUUID(),batch=[{accountId:p.accountId,code:ammo,count}];const pay=()=>accounts.ubaAuthorizeAmmo(key,batch);const job=Promise.resolve().then(pay).catch(pay).then(r=>{const stock=r[p.accountId];if(stock==null){p.attack=false;io.to(p.id).emit('notice','Munición insuficiente');return;}io.to(p.id).emit('v13:ammoStock',{code:ammo,quantity:stock});if(closing||spaceballGame!==g||players.get(p.id)!==p||p.deadUntil||p.zone!=='4-4'||p.target!==ballTarget||!p.attack||p.godMode||portalProtected(p))return;try{spaceball.validateShot(g,p,ammo);laser(p,{id:ballTarget,...g.ball},ammo);const damage=Math.max(1,Math.round(p.damage*a.multiplier*(p.boost?.damage||1)));const impact={id:ballTarget,...g.ball};const result=spaceball.shot(g,p,ammo,Date.now(),Math.random,damage);laserDamage(p,impact,damage,58);if(result.goal){io.to('4-4').emit('notice',result.scorer?(g.active?'Spaceball: gol de ':'Spaceball: victoria de ')+['','MMO','EIC','VRU'][result.scorer]:'Spaceball: autogol');}}catch{}}).catch(()=>{p.attack=false;io.to(p.id).emit('notice','No se pudo procesar disparo Spaceball');}).finally(()=>{p.shotPending=false;g.busy=false;pending.delete(job);});pending.add(job);}
 function collectSpaceball(p,now){const g=spaceballGame;if(!g||!spaceballEnabled()||process.env.GG_SPACEBALL_CLAIMS_ENABLED!=='1'||!accounts.spaceballClaim||p.spaceballPending||p.zone!=='4-4'||p.deadUntil||p.godMode)return;
 const b=g.boxes.get(p.spaceballBox);if(!b){p.spaceballBox=null;return;}if(!spaceball.reserveBox(g,p,b.id,now))return;p.spaceballBox=null;p.spaceballPending=true;const claim=()=>accounts.spaceballClaim(p.accountId,g.id,b.id,b.rewards);const job=p.writes.catch(()=>{}).then(()=>Promise.resolve().then(claim).catch(claim)).then(r=>{spaceball.releaseBox(g,b,true);p.credits=Number(r.balance.credits);if(!r.duplicate)io.to(p.id).emit('spaceball:reward',r.rewards);io.to(p.id).emit('v13:inventoryChanged');}).catch(e=>{spaceball.releaseBox(g,b,e.status===409);io.to(p.id).emit('notice','No se pudo recoger caja Spaceball');}).finally(()=>{p.spaceballPending=false;pending.delete(job);});p.writes=job;pending.add(job);
 }
 const invasion=require('./invasion-v134'),invasionRuns=new Map();
 process.env.GG_INVASION_LOBBY_ENABLED='1';process.env.GG_INVASION_COMBAT_ENABLED='1';
 const invasionEnabled=()=>true,liveInvasion=()=>true;
 const invasionMaps={easy:'INV-1',medium:'INV-2',hard:'INV-3'};
 const invasionZone=z=>Object.values(invasionMaps).includes(z);
 for(const z of Object.values(invasionMaps))MAPS[z]={id:z,company:0,pvp:false,base:false,invasion:true};
 const invasionBoss={easy:{hp:2000000,shield:1000000,damage:7000},medium:{hp:8000000,shield:6000000,damage:15000},hard:{hp:20000000,shield:20000000,damage:30000}};
 function invasionRun(p){return p&&[...invasionRuns.values()].find(c=>!c.closed&&c.fighters.has(p.accountId)&&!c.fighters.get(p.accountId).left);}
 function invasionRunAt(z){return [...invasionRuns.values()].find(c=>!c.closed&&c.event.map===z);}
 function invasionEligible(p){return !!p&&players.get(p.id)===p&&p.hp>0&&!p.deadUntil&&!p.gate&&!p.gatePending&&!p.hadesPending&&!p.ubaReturn&&!p.shotPending&&!p.reloadPending&&!p.upgradePending&&!p.petPending&&!p.godMode&&!p.logoutRequest&&!p.logoutSaving&&!p.ajpPreparing&&/^[123]-1$/.test(p.zone);}
 function invasionPortal(zone){return /^[123]-1$/.test(zone)&&[...invasionRuns.values()].some(c=>!c.closed)?[{id:'invasion:jump',kind:'invasion',to:'INVASION',x:WORLD.w/2,y:WORLD.h/2}]:[];}
 function invasionView(p){const c=invasionRun(p)||[...invasionRuns.values()].find(c=>!c.closed&&c.event.difficulty===invasion.tier(p?.level));return {enabled:true,joined:!!invasionRun(p),event:c?{id:c.event.id,difficulty:c.event.difficulty,map:c.event.map,phase:c.event.phase,entryUntil:c.event.entryUntil,participants:c.fighters.size,capacity:null}:null};}
 function notifyInvasion(){for(const p of players.values())io.to(p.id).emit('v135:invasion',invasionView(p));}
 const invasionLobby={list:()=>[...invasionRuns.values()].filter(c=>c.event.phase==='entry'&&!c.closed).map(c=>({id:c.event.id,difficulty:c.event.difficulty,map:c.event.map,phase:c.event.phase,entryUntil:c.event.entryUntil,participants:c.fighters.size})),leave:()=>false};
 function invasionBoard(c){return [...c.fighters.entries()].map(([accountId,f])=>({accountId,name:f.name,points:f.points,left:f.left})).filter(f=>!f.left).sort((a,b)=>b.points-a.points||a.accountId.localeCompare(b.accountId));}
 function invasionState(c,p,now=Date.now()){return {id:c.event.id,map:c.event.map,phase:c.event.phase,wave:c.event.wave+1,total:invasion.WAVES[c.event.difficulty].length+1,until:c.event.phase==='entry'?c.event.entryUntil:c.next||0,serverNow:now,inside:p.zone===c.event.map,remaining:[...npcs.values()].filter(n=>n.invasionId===c.event.id&&n.hp>0).length,board:invasionBoard(c).map(({name,points})=>({name,points}))};}
 function invasionJump(p,ack){try{if(!p||!players.has(p.id))throw Error('Conectate primero');if(!/^[123]-1$/.test(p.zone))throw Error('Ve al centro de un mapa X-1');if(distance(p,{x:WORLD.w/2,y:WORLD.h/2})>300)throw Error('Acercate al portal de invasion en el centro del mapa X-1');if(p.godMode)throw Error('Desactiva el modo Dios para entrar en invasion');if(!invasionEligible(p))throw Error('Tu nave esta ocupada o destruida; espera antes de saltar');const tier=invasion.tier(p.level);if(!tier)throw Error('Invasion requiere nivel 5');const c=invasionRun(p)||[...invasionRuns.values()].find(c=>!c.closed&&c.event.difficulty===tier);if(!c)throw Error('No hay invasion abierta para tu nivel');const prior=c.fighters.get(p.accountId);if(prior?.left)throw Error('Abandonaste esta invasion');if(!prior){c.fighters.set(p.accountId,{name:p.name,points:0,left:false});}changeMap(p,c.event.map,{x:WORLD.w/2,y:WORLD.h/2});p.protectedUntil=Date.now()+5000;io.to(p.id).emit('gg8486:invasion',invasionState(c,p));notifyInvasion();ack({ok:true,map:p.zone,...invasionView(p)});}catch(e){ack({ok:false,error:e.message});}}
 function invasionReturnBase(p){const z=p.company+'-1',b=homeBase(z,WORLD.w,WORLD.h);changeMap(p,z,{x:b?.x??WORLD.w/2,y:b?.y??WORLD.h/2});p.protectedUntil=Date.now()+5000;}
 function leaveInvasion(p){if(!p)return;const c=invasionRun(p);if(!c||c.closed)return;const f=c.fighters.get(p.accountId);f.left=true;if(p.zone===c.event.map&&!p.deadUntil)invasionReturnBase(p);io.to(p.id).emit('gg8486:invasion',null);notifyInvasion();}
 function invasionDamage(p,n,amount){if(!n?.invasionId||!Number.isFinite(amount)||amount<=0)return;const c=invasionRuns.get(n.invasionId),f=c?.fighters.get(p.accountId);if(f&&!f.left&&!c.closed&&p.zone===c.event.map)f.points=Math.min(Number.MAX_SAFE_INTEGER,f.points+Math.round(amount));}
 function invasionSpawn(c,now){const e=c.event,waves=invasion.WAVES[e.difficulty],boss=e.wave===waves.length,defs=boss?[['Boss Kucurbium',1],['Kucurbium',4]]:[waves[e.wave]];let i=0;const total=defs.reduce((sum,d)=>sum+d[1],0);for(const [name,count] of defs)for(let j=0;j<count;j++){const a=2*Math.PI*i++/total,s=alienStats[name];if(!s)throw Error('NPC desconocido '+name);const n=spawnNPC(false,{x:WORLD.w/2+Math.cos(a)*5000,y:WORLD.h/2+Math.sin(a)*3000});const stats=name==='Boss Kucurbium'?{...s,...invasionBoss[e.difficulty]}:s;Object.assign(n,{zone:e.map,name,type:name.startsWith('Boss')?'boss':'drone',hp:stats.hp,maxHp:stats.hp,shield:stats.shield,maxShield:stats.shield,speed:stats.speed,damage:stats.damage,reward:s.credits,xpReward:s.xp,uridiumReward:s.uridium,honorReward:s.honor,mapNPC:true,invasionId:e.id,dest:{x:WORLD.w/2,y:WORLD.h/2}});}e.phase=boss?'boss':'wave';c.next=0;c.rechargeAt=now+invasion.RULES.bossRechargeMs;io.to(e.map).emit('gg8486:invasionStart',{wave:e.wave+1});}
 function invasionFinish(c,phase){if(c.closed)return;c.closed=true;c.event.phase=phase;const e=c.event,board=invasionBoard(c),inside=new Set([...players.values()].filter(p=>p.zone===e.map&&c.fighters.has(p.accountId)&&!c.fighters.get(p.accountId).left).map(p=>p.accountId));const result={id:e.id,difficulty:e.difficulty,phase,pilots:[...c.fighters].map(([accountId,f])=>({accountId,points:f.points,left:f.left||!inside.has(accountId)})),completionReward:true};const audience=[...players.values()].filter(p=>c.fighters.has(p.accountId)&&!c.fighters.get(p.accountId).left);for(const [id,n] of npcs)if(n.invasionId===e.id)npcs.delete(id);for(const [id,m] of mines)if(m.zone===e.map)mines.delete(id);for(const b of boxes.inZone(e.map))boxes.delete(b.id);for(const p of audience){if(p.zone===e.map){if(p.deadUntil)finishRespawn(p,'base');else invasionReturnBase(p);}io.to(p.id).emit('gg8486:invasion',null);}invasionRuns.delete(e.id);notifyInvasion();const publish=(saved)=>{for(const p of audience){const current=active.get(p.accountId);if(!current)continue;const reward=phase==='finished'&&inside.has(p.accountId)&&saved;io.to(current.id).emit('gg8486:invasionResult',{map:e.map,phase,board:board.map(({name,points})=>({name,points})),reward,pending:phase==='finished'&&inside.has(p.accountId)&&!saved});if(reward)io.to(current.id).emit('v13:inventoryChanged');}};if(!result.pilots.length)return;const save=()=>accounts.invasionSettle(result);const job=Promise.resolve().then(save).catch(save);pending.add(job);job.then(()=>publish(true),()=>publish(false)).finally(()=>pending.delete(job));}
 function tickInvasion(now){for(const c of [...invasionRuns.values()]){if(c.closed)continue;const e=c.event;try{if(e.phase==='entry'&&now>=e.entryUntil){e.phase='intermission';c.next=now+10000;}if(e.phase==='intermission'&&now>=c.next)invasionSpawn(c,now);if(e.phase==='wave'||e.phase==='boss'){const alive=[...npcs.values()].filter(n=>n.invasionId===e.id&&n.hp>0);if(!alive.length){if(e.phase==='boss'){invasionFinish(c,'finished');continue;}e.wave++;e.phase='intermission';c.next=now+10000;}else if(e.phase==='boss'&&now>=c.rechargeAt){for(const n of alive)if(n.name==='Boss Kucurbium')n.shield=n.maxShield;c.rechargeAt=now+invasion.RULES.bossRechargeMs;}}if(now>=(c.broadcastAt||0)){c.broadcastAt=now+500;for(const p of players.values())if(c.fighters.has(p.accountId)&&!c.fighters.get(p.accountId).left)io.to(p.id).emit('gg8486:invasion',invasionState(c,p,now));}}catch(err){console.error('Invasion RC8486:',err.message);invasionFinish(c,'cancelled');}}}
 function openInvasion(difficulty){if([...invasionRuns.values()].some(c=>c.event.difficulty===difficulty))throw Error('Ya hay una invasion activa');const event=invasion.createEvent(difficulty);invasionRuns.set(event.id,{event,fighters:new Map(),closed:false,next:0});return event;}

 const liveUBA=()=>process.env.GG_UBA_COMBAT_ENABLED==='1'&&process.env.GG_UBA_LOBBY_ENABLED==='1';
 function ubaFighting(p){
  return !!p?.ubaReturn&&ubaLobby.get(p.id)?.phase==='fight'&&p.hp>0;
 }
 function ubaPreparing(p){return !!p?.ubaReturn&&ubaLobby.get(p.id)?.phase==='countdown'&&p.hp>0;}
 function enterUBA(m){
  const pilots=m.players.map(id=>players.get(id));
  if(pilots.some(p=>!p||(!p.ubaReturn&&(!ubaEligible(p)||!MAPS[p.zone]||!safeZone(p)||p.attack))))throw Error('Entra desde cualquier zona segura, sin atacar');
  const arena=createArena(m,pilots.map(p=>({...p,damage:Math.max(1,p.damage)})),Date.now());
  arenas.set(m.id,arena);
  for(const p of pilots){
   if(!p.ubaReturn){
    p.ubaReturn={zone:p.zone,x:p.x,y:p.y,hp:p.hp,shield:p.shield,shieldByConfig:p.shieldByConfig,activeConfig:p.activeConfig};
    setPetMode(p,'off');
    const socket=io.sockets.sockets.get(p.id);
    socket?.leave(p.zone);p.zone='uba:'+m.id;socket?.join(p.zone);
   }
   const spawn=arena.fighters.find(f=>f.id===p.id);
   Object.assign(p,{x:spawn.x,y:spawn.y,angle:Math.atan2(WORLD.h/4-spawn.y,WORLD.w/4-spawn.x),
    hp:p.maxHp,shield:p.maxShield,ubaSpectator:false,shieldByConfig:{},deadUntil:0,target:null,dest:null,attack:false,freezeUntil:0,slowUntil:0,mineSlowUntil:0,empUntil:0,accuracyUntil:0,weakenUntil:0,
    repairOn:false,portalShelter:null,protectedUntil:0,moveSequence:undefined});
   io.to(p.id).emit('v129:arena',{...viewArena(arena,p.id),countdownUntil:m.until});
   io.to(p.id).emit('gg:shipStats',{damage:p.damage*(p.boost?.damage||1),speed:p.speed,config:(p.activeConfig||0)+1});
  }
 }
 function restoreUBA(m){
  arenas.delete(m.id);
  for(const [id,mine] of mines)if(mine.zone==='uba:'+m.id)mines.delete(id);
  for(const id of m.players){
   const p=players.get(id),origin=p?.ubaReturn;
   if(!origin)continue;
   delete p.ubaReturn;delete p.ubaSpectator;
   p.hp=Math.min(origin.hp,p.maxHp);
   p.shieldByConfig=origin.shieldByConfig||{};
   p.shield=Math.min(p.maxShield,(origin.activeConfig===p.activeConfig?origin.shield:p.shieldByConfig[p.activeConfig])??0);
   changeMap(p,origin.zone,origin);
   p.protectedUntil=Date.now()+3000;
   io.to(id).emit('v129:arena',null);
  }
 }
 function endUBA(m){
  if(m.ending)return;m.ending=true;
  const team=ubaTeamOf(m,m.winner),sides=m.teams.map(t=>t.map(id=>players.get(id)?.accountId));
  restoreUBA(m);notifyUBA(m);ubaLobby.remove(m.players[0]);
  if(team>=0&&sides.flat().every(Boolean)&&accounts.ubaSettle){
   const ids=sides.flat();for(const id of ids)ubaSettling.add(id);
   const w=sides[team],l=sides[1-team],settle=()=>accounts.ubaSettle(m.id,m.teamSize===1?w[0]:w,m.teamSize===1?l[0]:l);
   const job=Promise.resolve().then(settle).catch(()=>settle());pending.add(job);
   job.then(r=>{for(const id of m.players){const account=players.get(id)?.accountId;io.to(id).emit('notice','UBA: resultado acreditado - '+(m.teamSize===1?r.winnerScore+' / '+r.loserScore:(r.scores?.[account]??'-')+' puntos'));}},()=>{for(const id of m.players)io.to(id).emit('notice','No se pudo acreditar resultado UBA');}).finally(()=>{for(const id of ids)ubaSettling.delete(id);pending.delete(job);});
  }
 }
 function ubaView(id,m=ubaLobby.get(id)){
  const team=ubaTeamOf(m,id),outcome=x=>x===null?'draw':ubaTeamOf(m,x)===team?'you':'opponent';
  return {queued:ubaLobby.queued(id),queuedMode:ubaLobby.queuedMode(id),counts:ubaLobby.counts(),match:m?{id:m.id,round:m.round,phase:m.phase,until:m.until,score:m.score,reason:m.reason||null,teamSize:m.teamSize,ownTeam:team,teams:m.teams.map(t=>t.map(pid=>({id:pid,name:players.get(pid)?.name||'Piloto'}))),winner:m.winner?outcome(m.winner):null,roundWinner:m.roundWinner===undefined?undefined:outcome(m.roundWinner),accepted:m.accepted.includes(id),acceptedCount:m.accepted.length,totalPlayers:m.players.length,opponentAccepted:m.accepted.some(x=>ubaTeamOf(m,x)!==team),opponent:players.get(m.teams[1-team]?.[0])?.name||'Piloto'}:null};
 }
 function notifyUBA(m){if(m)for(const id of m.players)io.to(id).emit('v127:ubaState',ubaView(id,m));}
 function notifyUBAQueue(extra=[]){for(const id of new Set([...ubaLobby.queuedIds(),...extra]))io.to(id).emit('v127:ubaState',ubaView(id));}
 function ubaOpponents(a,b){const m=ubaLobby.get(a?.id);return !!m&&m===ubaLobby.get(b?.id)&&ubaIsOpponent(m,a.id,b.id);}
  function leaveUBA(id,voluntary=false){const current=ubaLobby.get(id);if(!closing&&liveUBA()&&voluntary&&current?.phase==='finished'){endUBA(current);return;}if(!closing&&liveUBA()&&voluntary&&current&&forfeitUBA(current,id)){endUBA(current);return;}const m=ubaLobby.remove(id);if(m){m.phase='cancelled';m.until=0;restoreUBA(m);notifyUBA(m);}io.to(id).emit('v127:ubaState',ubaView(id));notifyUBAQueue();}
 function tickUBA(now){
  if(process.env.GG_UBA_LOBBY_ENABLED!=='1')return;
  const removed=ubaLobby.prune();if(removed.length)notifyUBAQueue(removed);
  if(!liveUBA()){
   for(const m of ubaLobby.previewTick(now)){
    if(m.players.some(id=>!ubaEligible(players.get(id))))leaveUBA(m.players[0]);
    else if(['cancelled','preview-complete'].includes(m.phase)){notifyUBA(m);ubaLobby.remove(m.players[0]);}
   }
   return;
  }
  for(const m of ubaLobby.all()){
   if(m.players.some(id=>!players.has(id))){leaveUBA(m.players[0]);continue;}
   if(expireOffer(m,now)){endUBA(m);continue;}
   if(m.phase==='finished'){if(now>=(m.resultUntil||0))endUBA(m);continue;}
   const old=m.phase;
   if((old==='between'||old==='countdown')&&now>=m.until&&m.players.some(id=>{const p=players.get(id);return p.reloadPending||(p.hp>0&&p.reloadRequested)||p.shotPending||p.upgradePending||p.petPending||manualCombat.has(p);}))continue;
   if(old==='fight'){
    const winner=ubaRoundWinner(m,id=>players.get(id),now);if(winner===undefined)continue;
    finishUbaRound(m,winner,now);
    for(const [id,mine] of mines)if(mine.zone==='uba:'+m.id)mines.delete(id);
    for(const id of m.players){
     const p=players.get(id);p.dest=null;p.attack=false;p.target=null;setPetMode(p,'off');
     // Keep UBA world open during the round result.
    }
   }else advanceUBA(m,now);
   if(old==='between'&&m.phase==='countdown'){try{enterUBA(m);}catch(error){log('UBA next round',error);leaveUBA(m.players[0]);continue;}}
   if(old==='countdown'&&m.phase==='fight'){
    const arena=arenas.get(m.id);
    if(!arena){leaveUBA(m.players[0]);continue;}
    m.started=true;
    for(const id of m.players)io.to(id).emit('v129:arena',viewArena(arena,id));
   }
   if(m.phase!==old)notifyUBA(m);
   if(m.phase==='finished'&&now>=(m.resultUntil||0))endUBA(m);
   else if(m.phase==='cancelled')leaveUBA(m.players[0]);
  }
 }
 const zoneOf=o=>o?.zone||'1-1';const sameZone=(a,b)=>zoneOf(a)===zoneOf(b);
 const later=(fn,ms)=>{if(closing)return;const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);};const id=()=>String(++seq);
 const titan={hp:10000000,shield:4000000,credits:10000000,xp:10000000,uridium:15000,honor:50000};
 function recordTitanDamage(p,n,amount){
  if(!n.titanDamage||!p?.accountId||!Number.isFinite(amount)||amount<=0)return;
  const hit=n.titanDamage.get(p.accountId);
  n.titanDamage.set(p.accountId,{pilot:p,damage:(hit?.damage||0)+amount});
 }
 function awardTitan(n){
  const hits=[...n.titanDamage.values()];

       eventMissionCreditV332(
        'TITAN',
        n.id,
        hits.map(x=>({
         accountId:x.pilot?.accountId,
         damage:x.damage
        }))
       );
  const total=hits.reduce((sum,hit)=>sum+hit.damage,0);
  if(!total)return;
  const shares=hits.map(()=>[]);
  for(const budget of [titan.credits,titan.xp,titan.uridium,titan.honor]){
   const portions=hits.map((hit,index)=>{
    const exact=budget*(hit.damage/total),whole=Math.floor(exact);
    return {index,whole,remainder:exact-whole};
   });
   const left=budget-portions.reduce((sum,part)=>sum+part.whole,0);
   portions.sort((a,b)=>b.remainder-a.remainder||a.index-b.index);
   portions.forEach((part,index)=>shares[part.index].push(part.whole+Number(index<left)));
  }
  hits.forEach(({pilot},index)=>{
   const current=active.get(pilot.accountId);
   const recipient=current||pilot;
   if(!shares[index].some(Boolean))return;
   const petEligible=!!current&&sameZone(current,n)&&eligibleForNpcXp(current,Date.now());
   const [credits,xp,uridium,honor]=shares[index];
   award(recipient,credits,xp,'BOSS TITAN eliminado',uridium,honor,0,petEligible).catch(error=>log('TITAN reward',error));
  });
 }
 function spawnNPC(boss=false,pos=point()){const n={id:id(),type:boss?'boss':'drone',name:boss?'BOSS · TITAN':'Stellar Drone',x:pos.x,y:pos.y,angle:0,hp:boss?titan.hp:650,maxHp:boss?titan.hp:650,shield:boss?titan.shield:220,maxShield:boss?titan.shield:220,speed:boss?105:155,damage:boss?50000:55,reward:boss?titan.credits:180,titanDamage:boss?new Map():null,target:null,dest:point(),lastShot:Date.now()-Math.random()*1100};npcs.set(n.id,n);return n;}
 function spawnBox(pos=point(),zone='1-1'){const b={id:id(),zone,x:pos.x,y:pos.y,value:Math.floor(random(35,101))};boxes.set(b.id,b);return b;}
 function updateBoosters(p,now=Date.now()){
  if(!p.rawBoosters)p.rawBoosters={};
  const nearby=[...players.values()].filter(q=>q!==p&&!q.deadUntil&&q.company===p.company&&sameZone(p,q)&&distance(p,q)<=1000).map(q=>q.rawBoosters);
  const next=boosterFactors(p.rawBoosters,nearby,now),old=p.boost||{},cbs=stationEffects(p,now);
  next.damage*=cbs.damage;next.xp*=cbs.xp;next.honor*=cbs.honor;
  if(old.hp!==next.hp||old.shield!==next.shield){
   p.boost=next;
   if(p.unformedStats)applyFormation(p,p.formation);
   else{const base=SHIPS[p.ship];if(base){p.maxHp=Math.round(base.hp*next.hp);p.hp=Math.min(p.hp??p.maxHp,p.maxHp);p.baseShield=base.shield*next.shield;applyMineralStats(p,p.mineralUpgrades);}}
  }else p.boost=next;
 }
 
 // GG_LEGENDS_COMBAT_V16

 const legendsOwnersV16=new Map();
 let legendsQueueV16=Promise.resolve();
 let legendsReadyV16=false;

 function legendsFactorV16(p,code){
   return p.accountId && legendsOwnersV16.get(code)===p.accountId ? 1.10 : 1;
 }

 function legendsRefreshPilotV16(p){
   if(!p || !p.unformedStats)return;
   applyFormation(p,p.formation);
 }

 async function legendsRefreshV16(){
   const rows=await accounts.legends.list();
   if(!Array.isArray(rows)||rows.length!==3)
     throw Error('Catalogo GOLD LEGENDS incorrecto');
   const previous=new Map(legendsOwnersV16);

   legendsOwnersV16.clear();

   for(const row of rows){
     if(row.owner_id)
       legendsOwnersV16.set(row.code,row.owner_id);
   }

   legendsReadyV16=true;

   for(const p of players.values()){
     const changed=['DOMINATOR','IMMORTAL','ETERNAL'].some(
       code=>(previous.get(code)===p.accountId)!==
             (legendsOwnersV16.get(code)===p.accountId)
     );

     if(changed){
       legendsRefreshPilotV16(p);
       io.to(p.id).emit('goldLegends:personal',legendsPublicV17(p));
       if(p.shieldByConfig){
         for(const key of Object.keys(p.shieldByConfig)){
           if(previous.get('IMMORTAL')===p.accountId &&
              legendsOwnersV16.get('IMMORTAL')!==p.accountId){
             p.shieldByConfig[key]=Math.floor(p.shieldByConfig[key]/1.10);
           }
         }
       }
       io.to(p.id).emit('v13:inventoryChanged');
     }
   }
 }

 function legendsSerializeV16(fn){
   const job=legendsQueueV16.catch(()=>{}).then(fn);
   legendsQueueV16=job;
   return job;
 }

 function legendsConquestV16(p,n){
   if(!legendsReadyV16 || !p || !n)return;
   if(!p.accountId || !n.accountId)return;
   if(p.accountId===n.accountId)return;
   if(p.godMode || n.godMode || p.adminGateVisit || n.adminGateVisit)return;
   if(p.ubaReturn || n.ubaReturn || p.invasionReturn || n.invasionReturn)return;
   if(p.gate || n.gate || p.gatePending || n.gatePending)return;
   if(!sameZone(p,n) || !Object.hasOwn(MAPS,n.zone))return;
   if(invasionZone(n.zone))return;
   if((groups.status(p.id)?.members||[]).includes(n.id))return;

   const map=n.zone;
   const killer=p.accountId;
   const victim=n.accountId;
   const winnerName=String(p.name||'Piloto');
   const loserName=String(n.name||'Piloto');

   const job=legendsSerializeV16(async()=>{
     const codes=await accounts.legends.transfer(victim,killer,map);

     if(!codes.length)return;

     await legendsRefreshV16();

     for(const code of codes){
       io.to(map).emit('goldLegends:conquest',{
         code,
         winner:winnerName,
         loser:loserName,
         map
       });

       io.to(map).emit(
         'notice',
         'GOLD '+code+' CONQUISTADO: '+winnerName+
         ' ha derrotado a '+loserName
       );
     }
   });

   pending.add(job);

   job.catch(e=>{
     console.error('GOLD LEGENDS:',e.code||e.message);
   }).finally(()=>pending.delete(job));
 }

 function applyFormation(p,formation){p.formation=p.droneCount>=6&&formationDef(formation)?formation:'normal';const b=p.unformedStats;if(!b)return;const q=formationStats(b,p.formation);p.maxHp=Math.round(q.hp*(p.boost?.hp||1)*legendsFactorV16(p,'ETERNAL'));p.baseShield=q.shield*(p.boost?.shield||1)*legendsFactorV16(p,'IMMORTAL');p.baseSpeed=q.speed;p.damage=q.damage*legendsFactorV16(p,'DOMINATOR');p.absorption=q.absorption;p.hp=Math.min(p.maxHp,Math.max(0,p.hp));applyMineralStats(p,p.mineralUpgrades);}
 function applyLoadout(p,l){if(!l)return;if(p.ship!==l.ship||p.design!==l.design)for(const a of Object.values(p.abilities||{}))a.until=0;const ratio=Number.isFinite(p.hp)&&p.maxHp>0?p.hp/p.maxHp:1;p.nextUpgradeAt=l.nextUpgradeAt||0;p.ship=l.ship;p.design=l.design||null;p.designBonus=l.designBonus||{};p.pilotBonus=l.pilotBonus||{};p.droneCount=l.droneCount||0;p.droneRank=l.droneRank||1;p.droneVisuals=l.droneVisuals||[];p.formationReadyAt=l.formationReadyAt||0;p.unformedStats={hp:(l.hp+(p.pilotBonus.hp||0)*(l.droneDesignBonus?.hp||1))*(p.designBonus.hp||1),shield:l.shield*(p.designBonus.shield||1)*(p.pilotBonus.shield||1),speed:l.speed,damage:l.damage*(p.designBonus.damage||1),absorption:l.absorption+(p.pilotBonus.absorption||0)};p.lasers=l.lasers;p.allLF3=l.allLF3===true;p.launcher=l.launcher||null;const oldRobot=p.robot,oldConfig=p.activeConfig;p.cpus=l.cpus||[];p.robot=l.robot||null;if(!p.robot||oldRobot!==p.robot||oldConfig!==l.active||cpuEnabled(p,'NC-RRB'))p.repairOn=false;
 const switching=p.v13&&oldConfig!==l.active;
 if(switching){
  p.shieldByConfig??={};
  p.shieldByConfig[oldConfig]=p.shield;
 }
 applyFormation(p,l.formation);
 if(switching)p.shield=Math.min(p.maxShield,p.shieldByConfig[l.active]??Math.round(p.maxShield*(p.ubaReturn?1:(p.respawnShieldFraction??1))));
 p.hp=Math.min(p.maxHp,Math.max(0,Math.round(p.maxHp*ratio)));p.activeConfig=l.active;p.v13=true;p.ammo=p.ammo||'LCB-10';}
 function rememberDeath(p){if(invasionZone(p.zone)||!accounts.respawnMarkDeath||p.gate||p.gatePending||p.ubaReturn||p.invasionReturn||!Object.hasOwn(MAPS,p.zone)||p.deathPersistence)return;const deathId=p.deathRequestId||crypto.randomUUID();p.deathRequestId=deathId;const death={deathId,destination:{zone:p.zone,x:p.x,y:p.y},readyAt:p.deadUntil||Date.now()+3000};p.deathPersistence=death;unpersistedDeaths.set(p.accountId,death);const job=p.writes.catch(()=>{}).then(()=>flushDeath(p.accountId));p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>{pending.delete(job);io.to(p.id).emit('notice','No se pudo guardar destrucción; se reintentará');});}
 async function flushDeath(accountId){const d=unpersistedDeaths.get(accountId);if(!d)return;await accounts.respawnMarkDeath(accountId,d.deathId,d.destination,d.readyAt);if(unpersistedDeaths.get(accountId)===d)unpersistedDeaths.delete(accountId);}
  function respawnFraction(mode){return mode==='position'?.3:mode==='portal'?.2:.1;}
 function applyRespawnVitals(p,mode){
  const ratio=respawnFraction(mode);p.respawnShieldFraction=ratio;
  p.hp=Math.max(1,Math.round(p.maxHp*ratio));p.shield=Math.round(p.maxShield*ratio);
  p.shieldByConfig={[p.activeConfig??0]:p.shield};
 }
 function startRespawnProtection(p,now=Date.now()){p.respawnProtectionUntil=now+5000;p.protectedUntil=p.respawnProtectionUntil;}
 function endRespawnProtection(p,now=Date.now()){if(p.respawnProtectionUntil>now){p.respawnProtectionUntil=0;p.protectedUntil=0;}}
 function respawnDestination(p,mode){if(mode==='base'){const zone=p.company+'-1',b=homeBase(zone,WORLD.w,WORLD.h);return {zone,x:b?.x??WORLD.w/2,y:b?.y??WORLD.h/2};}const pos=mode==='position'?{x:p.x,y:p.y}:require('./respawn-v222').nearestRepairPortal(portals(p.zone,WORLD.w,WORLD.h),p.x,p.y);return pos?{zone:p.zone,x:pos.x,y:pos.y}:null;}
 function requestRepair(p,mode,ack=()=>{}){const deathId=p.deathRequestId,death=p.deathPersistence,destination=mode==='base'&&!death?null:respawnDestination(p,mode);if(!destination&&mode!=='base')return ack({ok:false,error:'Destino no disponible'});p.respawnPending=true;p.respawnAttempt=mode;const job=p.writes.catch(()=>{}).then(async()=>{if(death){await flushDeath(p.accountId);await accounts.respawnMarkDeath(p.accountId,deathId,death.destination,death.readyAt);}return accounts.respawnCharge(p.accountId,deathId,mode,destination,!!death);});p.writes=job;pending.add(job);job.then(result=>{if(players.get(p.id)===p&&p.deadUntil&&p.deathRequestId===deathId){finishRespawn(p,mode,destination?{deathId,destination}:null);ack({ok:true,result});}}).catch(e=>{if(e.status>=400&&e.status<500){p.respawnAttempt=null;p.respawnChoiceUntil=Date.now()+30000;}ack({ok:false,retrySame:!!p.respawnAttempt,error:e.status?e.message:'No se pudo confirmar; reintenta la misma opción'});}).finally(()=>{p.respawnPending=false;pending.delete(job);});}
 function finishRespawn(p,mode,receipt=null){const home=p.company+'-1',zone=receipt?.destination?.zone||(mode==='base'?home:p.zone);const pos=receipt?.destination||respawnDestination(p,mode);changeMap(p,zone,pos);spawnPlayer(p);if(pos){p.x=pos.x;p.y=pos.y;}applyRespawnVitals(p,mode);startRespawnProtection(p);if(receipt)p.recoveredRespawnId=receipt.deathId;io.to(p.id).emit('v222:respawnDone',{mode,deathId:receipt?.deathId});io.to(p.id).emit('v13:inventoryChanged');const job=p.writes.catch(()=>{}).then(()=>accounts.saveLocation(p.accountId,p.company,zone,normalizePosition(p,WORLD)));p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>pending.delete(job));}
 function offerRespawn(p,now){if(p.respawnChoiceUntil)return;p.respawnChoiceUntil=now+30000;const deathId=p.deathRequestId;const available=['base','position',...(portals(p.zone,WORLD.w,WORLD.h).length?['portal']:[])];Promise.resolve().then(()=>accounts.respawnOptions(p.accountId)).then(options=>{if(players.get(p.id)===p&&p.deadUntil&&p.deathRequestId===deathId)io.to(p.id).emit('v222:respawnOffer',{deathId,until:p.respawnChoiceUntil,options:options.filter(x=>available.includes(x.mode))});}).catch(()=>{if(players.get(p.id)===p&&p.deadUntil&&p.deathRequestId===deathId)io.to(p.id).emit('v222:respawnOffer',{deathId,until:p.respawnChoiceUntil,options:[{mode:'base',uridium:0,vouchers:0}]});});}
 function spawnPlayer(p){delete p.recovery8497;p.respawnShieldFraction=1;p.respawnProtectionUntil=0;p.shieldByConfig={};p.portalShelter=null;p.deathPersistence=null;p.respawnChoiceUntil=0;p.respawnPending=false;p.respawnAttempt=null;p.petAggressors=new Map();p.deathRecorded=false;p.deathRequestId=crypto.randomUUID();p.cloaked=false;p.ishUntil=0;p.repairOn=false;for(const a of Object.values(p.abilities||{}))a.until=0;p.petMode='off';p.petUntil=0;p.petGeneration=(p.petGeneration||0)+1;Object.assign(p,{x:WORLD.w/2+random(-180,180),y:WORLD.h/2+random(-180,180),hp:p.maxHp,shield:p.maxShield,angle:0,dest:null,target:null,attack:false,deadUntil:0,lastHit:Date.now()});}
 function applyMineralStats(p,upgrades){p.mineralUpgrades=upgrades||{};const max=Math.round((p.baseShield??p.maxShield)*factor(upgrades,'shield'));p.maxShield=max;p.shield=Math.min(max,p.shield);p.speed=(p.baseSpeed??p.speed)*factor(upgrades,'speed');}
 function generatorTick(p,now){
  if(manualCombat.has(p)||p.upgradePending||p.shotPending||now<(p.nextGeneratorRound||0)||!canRunBackground(p,now,laserInterval(p,catalogV13.ammo)))return;
  const u=p.mineralUpgrades||{},slots=[];
  if(u.speed?.rounds>0&&p.dest)slots.push('speed');
  if(u.shield?.rounds>0&&now-p.lastHit<10000&&!p.godMode)slots.push('shield');
  if(!slots.length)return;
  p.nextGeneratorRound=now+10000;p.upgradePending=true;
  const job=p.writes.catch(()=>{}).then(()=>accounts.generatorRound(p.accountId,slots)).then(r=>{if(players.get(p.id)===p)applyMineralStats(p,r.upgrades);});
  p.writes=job;pending.add(job);job.catch(()=>{}).finally(()=>{p.upgradePending=false;pending.delete(job);});
 }
 function immune(v){return !!v.adminGateVisit||v.godMode===true||v.respawnProtectionUntil>Date.now()||v.ishUntil>Date.now()||portalProtected(v);}
 // GG_RC8497_REAL_HITS: server-authoritative combat and actual recovery totals.
 function vitalsMap8497(p){return p.ubaReturn?'UBA':MAPS[zoneOf(p)]?zoneOf(p):null;}
 function recovery8497(p,key,amount,now=Date.now()){
  if(!p||players.get(p.id)!==p||p.deadUntil||!Number.isFinite(amount)||amount<=0)return;
  const zone=zoneOf(p);let r=p.recovery8497;
  if(!r||r.zone!==zone)r=p.recovery8497={zone,due:now+2000,hp:0,shield:0,shieldDrain:0};
  r[key]+=amount;
 }
 function flushRecovery8497(p,now){
  const r=p.recovery8497;if(!r)return;
  if(p.deadUntil||zoneOf(p)!==r.zone){delete p.recovery8497;return;}
  if(now<r.due)return;delete p.recovery8497;
  const hp=Math.round(r.hp),shield=Math.round(r.shield),shieldDrain=Math.round(r.shieldDrain);
  if(hp||shield||shieldDrain)io.to(p.id).emit('gg8497:recovery',{id:p.id,map:vitalsMap8497(p),hp,shield,shieldDrain});
 }
 function heal(p,key,amount){const before=p?.[key],result=baseHeal8497(p,key,amount);if(Number.isFinite(before))recovery8497(p,key,p[key]-before);return result;}
 function combatHit8497(p,amount,shieldLoss=0){
  if(!p||players.get(p.id)!==p||!Number.isFinite(amount)||amount<=0)return;
  const e={id:p.id,amount:Math.max(1,Math.round(amount)),shieldLoss:Math.max(0,Number(shieldLoss)||0),tier:p.shieldFx||p.pilotBonus?.shieldFx||0,map:vitalsMap8497(p)};
  io.to(p.cloaked?p.id:zoneOf(p)).emit('gg8497:hit',e);
 }
 function applyShieldRecovery8497(p,next){
  const before=p.shield;p.shield=next;const delta=p.shield-before;
  if(delta>0)recovery8497(p,'shield',delta);else if(delta<0)recovery8497(p,'shieldDrain',-delta);
 }
 function damage(v,amount,direct=false){if(immune(v))return;const before=direct?{hp:v.hp,shield:v.shield}:null;amount=protectDamage(v,amount*incoming(v,Date.now()));const absorbed=Math.min(v.shield,amount*(v.absorption??1));v.shield-=absorbed*(abilityActive(v,'fortress',Date.now())?.7:1);v.hp=Math.max(0,v.hp-(amount-absorbed));v.lastHit=Date.now();if(before)combatHit8497(v,actualLaserDamage(before,v),Math.max(0,before.shield-v.shield));return amount;}
 function awaitAchievementHades(p){if(!accounts.achievementAdd)return;const job=p.writes.catch(()=>{}).then(()=>accounts.achievementAdd(p.accountId,'alien',1));p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>pending.delete(job));}

 const {capturePosition,restorePosition,normalizePosition}=require('./position-rc118');
 function reloadPilotLoadout(p,now){
  if((p.reloadRequested||p.nextUpgradeAt&&now>=p.nextUpgradeAt)&&!p.reloadPending&&!p.shotPending&&!p.upgradePending&&!manualCombat.has(p)){const explicit=!!p.reloadRequested;p.nextUpgradeAt=0;p.reloadRequested=false;p.reloadPending=true;const job=Promise.resolve().then(()=>accounts.combatLoadout(p.accountId)).then(l=>{if(players.get(p.id)!==p)return;if(p.deadUntil){p.reloadRequested=true;return;}if(!l)throw Error('Sin configuración guardada');const keep=preservePassiveAttack(p,explicit,l);applyLoadout(p,l);if(!keep&&!l.lasers)p.attack=false;if(explicit)io.to(p.id).emit('notice','Configuración '+(l.active+1)+' activa · '+l.lasers+' láseres');io.to(p.id).emit('v13:loadoutApplied',{active:l.active,lasers:l.lasers,damage:l.damage});}).catch(()=>{if(players.get(p.id)===p)io.to(p.id).emit('notice','No se pudo activar el equipo. Guarda de nuevo en el hangar.');}).finally(()=>{p.reloadPending=false;pending.delete(job);});pending.add(job);}
 }
 function checkpointPosition(p,force=false,now=Date.now()){
  if(!accounts.savePosition||!p||invasionZone(p.zone))return;
  if(!force&&(p.positionPending||now<(p.nextPositionAt||0)))return;
  const snapshot=capturePosition(p,MAPS,WORLD);if(!snapshot)return;
  const stamp=JSON.stringify(snapshot);if(!force&&stamp===p.savedPositionStamp)return;
  p.nextPositionAt=now+2000;
  p.positionPending=true;
  const job=p.writes.catch(()=>{}).then(async()=>{if(force){await accounts.saveLocation(p.accountId,snapshot.company,snapshot.map,snapshot.position);return true;}return accounts.savePosition(p.accountId,snapshot.company,snapshot.map,snapshot.position);});
  p.writes=job;pending.add(job);
  job.then(ok=>{if(ok)p.savedPositionStamp=stamp;},e=>console.error('Position checkpoint:',e.code||e.message)).finally(()=>{p.positionPending=false;pending.delete(job);});return job;
 }
 function flushFlight(p){if(!accounts.achievementAdd)return;const n=Math.floor(p.flightDistance||0);if(n<1)return;p.flightDistance-=n;const job=p.writes.catch(()=>{}).then(()=>accounts.achievementAdd(p.accountId,'distance',n));p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>{pending.delete(job);p.flightDistance+=n;});}
 function movementSpeed(v,now){return v.speed*speedFactor(v,now)*(v.freezeUntil>now?0:v.mineSlowUntil>now?.5:v.slowUntil>now?.7:1);}
 function move(v,d,dt){if(!d)return;const dx=d.x-v.x,dy=d.y-v.y,len=Math.hypot(dx,dy);if(len<1)return;v.angle=Math.atan2(dy,dx);const step=Math.min(len,movementSpeed(v,Date.now())*dt);const x=v.x,y=v.y;const scale=v.ubaReturn?.5:1;v.x=clamp(v.x+dx/len*step,25,WORLD.w*scale-25);v.y=clamp(v.y+dy/len*step,25,WORLD.h*scale-25);if(v.accountId&&!v.ubaSpectator)v.flightDistance=(v.flightDistance||0)+Math.hypot(v.x-x,v.y-y);}
 function adminTestDamage(p,n,pvp){if(n.invasionId||n.titanDamage||pvp||!p.godAllowed||!p.oneShot||n.gateShielded||immune(n)||n.hp<=0)return 0;const amount=Math.max(0,n.hp)+Math.max(0,n.shield);n.hp=0;n.shield=0;return amount;}
 function laserDamage(p,n,amount,offset=64,weapon='laser',before=null){if(!Number.isFinite(amount)||amount<=0)return;combatHit8497(n,amount,before?Math.max(0,before.shield-n.shield):0);if(players.get(n.id)===n&&players.get(p.id)===p)recordPilotAggression(n,p,Date.now());invasionDamage(p,n,amount);recordTitanDamage(p,n,amount);if(p.combatTrace)combatTrace148.mark(p,'damage',Date.now());io.to(p.id).emit('gg:laserDamage',{targetId:n.id,x:n.x,y:n.y,amount:Math.max(1,Math.round(amount)),offset,weapon,map:p.ubaReturn?'UBA':MAPS[zoneOf(p)]?zoneOf(p):null});}
 function reportLaserOutcome(p,n,outcome){if(p.combatTrace)combatTrace148.mark(p,outcome,Date.now());io.to(p.id).emit('gg:laserDamage',{targetId:n.id,x:n.x,y:n.y,amount:0,outcome,weapon:'laser',map:MAPS[zoneOf(p)]?zoneOf(p):null});}
 
 // GG_RC131_COOLDOWNS
 function saveCooldown131(p,code,until){
  if(!p?.accountId||!accounts.saveCooldown131||
     !Number.isFinite(until)||until<=Date.now())return;
  const job=Promise.resolve().then(()=>
   accounts.saveCooldown131(p.accountId,code,until)
  );
  pending.add(job);
  const previous=p.writes;
  p.writes=Promise.all([
   Promise.resolve(previous).catch(()=>{}),
   job
  ]);
  p.writes.catch(()=>{});
  job.then(
   ()=>pending.delete(job),
   e=>{
    pending.delete(job);
    console.error('RC131 cooldown:',code,e.message);
    io.to(p.id).emit('notice','Error guardando enfriamiento');
   }
  );
  return job;
 }

 async function restoreCooldowns131(p){
  if(!accounts.loadCooldowns131)return;
  const data=await accounts.loadCooldowns131(p.accountId);
  for(const [key,value] of Object.entries(data)){
   if(value<=Date.now())continue;
   if(key.startsWith('ability:')){
    const id=key.slice(8);
    p.abilities??={};
    p.abilities[id]={
     ...(p.abilities[id]||{}),
     until:0,
     readyAt:value
    };
   }else if(key.startsWith('special:')){
    p.specialReady??={};
    p.specialReady[key.slice(8)]=value;
   }else if(key.startsWith('ordnance:')){
    p.ordnanceUntil??={};
    p.ordnanceUntil[key.slice(9)]=value;
   }else if(key==='ajp'){
    ajpCooldowns.set(p.accountId,value);
   }else if([
    'empUntil','mineUntil','rocketUntil',
    'rsbReadyAt','cloakReadyAt'
   ].includes(key)){
    p[key]=Math.max(p[key]||0,value);
   }
  }
 }

 function laserReady164(p,now,interval,ammo=p.ammo){return ammo==='RSB-75'?now>=(p.rsbReadyAt||0):now-(p.lastShot||0)>=interval;}
 function markLaser164(p,now){p.lastShot=now;}
 function confirmRsb164(p,ammo,now){if(ammo!=='RSB-75'||!p.accountId)return;p.rsbReadyAt=now+laserInterval({...p,ammo},catalogV13.ammo);
  saveCooldown131(p,'rsbReadyAt',p.rsbReadyAt);io.to(p.id).emit('gg164:rsbCooldown',{readyAt:p.rsbReadyAt,remaining:p.rsbReadyAt-now});}
 function actualLaserDamage(before,n){return Math.max(0,before.hp-n.hp)+Math.max(0,before.shield-n.shield);}
 function laser(a,b,ammo){if(ammo==='RSB-75'&&!a.type)confirmRsb164(a,ammo,Date.now());if(a.combatTrace)combatTrace148.mark(a,'shots',Date.now());io.to(zoneOf(a)).emit('laser',{x:a.x,y:a.y,tx:b.x,ty:b.y,kind:a.type||'player',...(a.type&&a.type!=='player'?{npcName:a.name||'',npcSourceId:a.id,targetId:b.id,heading:Math.atan2(b.y-a.y,b.x-a.x)}:{}),...(a.accountId&&!a.type?{pilotShot:true,sourceId:a.id,targetId:b.id,ship:a.ship,heading:a.angle}:a.type==='player'?{pilotShot:false}:{}),...(ammo?{ammo}: {}),...(!a.type?{allLF3:a.allLF3===true,enhanced:enhancedLaser(a.pilotBonus,!!b?.accountId)}: {})});}
 const initializedMaps=new Set();
 function removeTitanEscorts(parentId){const removed=new Set();for(const [id,n] of npcs)if(n.titanEscortOf===parentId){npcs.delete(id);removed.add(id);}if(removed.size)for(const p of players.values())if(removed.has(p.target)){p.target=null;p.attack=false;}}
 function summonTitanEscorts(n){if(!isAdminTitan(n)||n.titanEscortsSpawned)return;titanEscort.makeEscorts(n,WORLD,alienStats.Kristallon,pos=>spawnNPC(false,pos));io.to(zoneOf(n)).emit('notice','¡El TITAN ha desplegado cuatro escoltas!');}
 function tickTitanEscorts(now,dt,npcContext){const slots=new Map();for(const n of npcs.values()){
  if(!n.titanEscortOf)continue;
  const boss=npcs.get(n.titanEscortOf);
  if(!isAdminTitan(boss)||boss.hp<=0||!sameZone(n,boss)){removeTitanEscorts(n.titanEscortOf);continue;}
  if(n.hp<=0)continue;
  if(!slots.has(boss.id))slots.set(boss.id,titanEscort.positions(boss,WORLD));
  const goal=slots.get(boss.id)[n.titanEscortSlot];const oldX=n.x,oldY=n.y;
  n.x=goal.x;n.y=goal.y;n.aiSpeed=Math.round(Math.hypot(n.x-oldX,n.y-oldY)/Math.max(dt,.001));
  const target=players.get(boss.target);
  if(n.empUntil>now||!titanEscort.canDefend(boss,target,npcPilotEligible(n,target,npcContext))||target.protectedUntil>now){n.target=null;n.angle=boss.angle;continue;}
  n.target=target.id;n.angle=Math.atan2(target.y-n.y,target.x-n.x);
  if(distance(n,target)>titanEscort.FIRE_RANGE||now-n.lastShot<=1100)continue;
  n.lastShot=now;if(target.petMode==='repair')setPetMode(target,'passive');if(hitGuardPet(n,target,now))continue;
  laser(n,target);if(Math.random()<(n.accuracyUntil>now?.6:1)*(1-(formationBonus(target.formation).evasion||0))*(1-(target.pilotBonus?.evasion||0)))damage(target,n.damage*(abilityActive(target,'prism',now)?.1:1),true);
  if(target.hp<=0&&!target.deadUntil){recordRankDeath(target);target.deadUntil=now+3000;setPetMode(target,'off');target.attack=false;target.target=null;target.dest=null;io.to(target.id).emit('notice','Nave destruida por MINI TITAN. Reaparición en 3 segundos.');}
 }}
 
 // GG_CUBIKON_FIXED_V1

 const ggCubeSlots=new Map();

 function ggCubeMap(zone){
  return /^[123]-6$/.test(zone);
 }

 function assertCubeSlot(slot){
   if(!Number.isInteger(slot)||slot<0||slot>=6){
    throw Error('Cubikon: posicion invalida '+slot);
   }
  }

  function ggCubePosition(slot){
  return {
   x:WORLD.w*([2,4,6][slot%3])/8,
   y:WORLD.h*(slot<3?1:4)/6
  };
 }

 function ggCubeLimit(pos,center,radius){
  const dx=pos.x-center.x;
  const dy=pos.y-center.y;
  const d=Math.hypot(dx,dy);

  if(d<=radius)return pos;

  return {
   x:center.x+dx/d*radius,
   y:center.y+dy/d*radius
  };
 }

 function ggCubeGoal(n,goal){
  if(n.ggCubeHome){
   return ggCubeLimit(goal,n.ggCubeHome,200);
  }

  if(n.ggCubeParent){
   const parent=npcs.get(n.ggCubeParent);

   if(parent){
    return ggCubeLimit(goal,parent,450);
   }
  }

  return goal;
 }

 function ggCubeClamp(n){
  const pos=ggCubeGoal(n,n);
  n.x=pos.x;
  n.y=pos.y;
 }

 function ggCubeWave(n,p){

  if(!n.ggCubeHome||n.hp<=0||
     npcs.get(n.id)!==n)return;

  n.ggCubeWaves??=0;

  const ratio=n.hp/n.maxHp;

  const required=ratio<=.30?3:
                 ratio<=.60?2:1;

  while(n.ggCubeWaves<required){

   const wave=n.ggCubeWaves++;
   const a=alienStats.Protegit;

   for(let i=0;i<10;i++){

    const angle=(i/10)*Math.PI*2+wave*.35;

    const pos={
     x:n.x+Math.cos(angle)*150,
     y:n.y+Math.sin(angle)*150
    };

    const escort=spawnNPC(false,pos);

    Object.assign(escort,{
     zone:n.zone,
     name:'Protegit',
     type:'drone',
     hp:25000,maxHp:25000,
     shield:a.shield,
     maxShield:a.shield,
     speed:a.speed,
     damage:a.damage,
     reward:a.credits,
     xpReward:a.xp,
     uridiumReward:a.uridium,
     honorReward:a.honor,
     mapNPC:false,
     ggCubeParent:n.id,
     target:p.id,
     dest:pos
    });
   }
  }
 }

 function ggCubeCleanup(n){

  if(!n.ggCubeHome)return;

  const removed=new Set();

  for(const [id,e] of npcs){
   if(e.ggCubeParent===n.id){
    npcs.delete(id);
    removed.add(id);
   }
  }

  for(const p of players.values()){
   if(removed.has(p.target)){
    p.target=null;
    p.attack=false;
   }
  }
 }
 
 function spawnMapNPC(name,zone,slot=null){
  const a=alienStats[name];if(!a)return;
  let pos=point();

   const fixed=name==='Cubikon'&&ggCubeMap(zone);

   if(fixed){

    if(slot===null){
     slot=ggCubeSlots.get(zone)||0;
     ggCubeSlots.set(zone,slot+1);
    }

    assertCubeSlot(slot);
    pos=ggCubePosition(slot);
   }

   const n=spawnNPC(false,pos);

   if(fixed){
    n.ggCubeSlot=slot;
    n.ggCubeHome={...pos};
    n.ggCubeWaves=0;
    n.dest={...pos};
   }

   Object.assign(n,{zone,name,type:name.startsWith('Boss')?'boss':'drone',hp:a.hp,maxHp:a.hp,shield:a.shield,maxShield:a.shield,speed:a.speed,damage:a.damage,reward:a.credits,xpReward:a.xp,uridiumReward:a.uridium,honorReward:a.honor,mapNPC:true});
 }
 function spawnPirate(zone){const b=spawnBox(point(),zone);b.kind='pirate';return b;}
 function spawnPalladium(){const q={x:random(WORLD.w*.15,WORLD.w*.85),y:random(WORLD.h*.2,WORLD.h*.8)};const b=spawnBox(q,'5-3');b.kind='paladio';b.contents={paladio:1};return b;}
 function dropCargo(p,n){const b=spawnBox(n,n.zone);b.kind='cargo';b.owner=p.accountId;b.contents=npcCargo(n.name,n.reward);b.expires=Date.now()+90000;later(()=>boxes.delete(b.id),90000);}
 function spawnMine(zone,position,code,owner=null){const now=Date.now(),m={id:id(),zone,x:position.x,y:position.y,code,owner,armedAt:now+(owner?MR.armMs:0),expires:owner?now+MR.lifetimeMs:Infinity};mines.set(m.id,m);return m;}
 
function combatEffectRC04(v,code,ok,until,source){
    const now=Date.now();
    const payload={
        id:v.id,
        player:players.get(v.id)===v,
        code,
        ok:!!ok,
        remaining:Math.max(0,until-now),
        time:now
    };
    if(v.cloaked){
        io.to(v.id).emit('gg:combatEffectRC04',payload);
        if(source&&source.id!==v.id)
            io.to(source.id).emit('gg:combatEffectRC04',payload);
    }else{
        io.to(zoneOf(v)).emit('gg:combatEffectRC04',payload);
    }
}
function updateMines(now){
  const pilotsByZone=groupByZone(players.values(),p=>p.zone);let npcsByZone=null;
  for(const m of mines.values()){
   const owner=m.owner?players.get(m.owner):null;
   if(now>=m.expires||(m.owner&&(!owner||owner.zone!==m.zone))){mines.delete(m.id);continue;}
   if(now<m.armedAt||(owner&&portalProtected(owner)))continue;
   const candidates=(pilotsByZone.get(m.zone)||[]).filter(v=>v.zone===m.zone&&!v.deadUntil&&(!v.gatePending||!!v.portalJump239)&&v.hp>0&&!safeZone(v)&&!(v.protectedUntil>now)&&(!owner||v!==owner&&(canPvp(owner,v,true)||(m.code==='EMPM-01'&&!owner.ubaReturn&&!v.ubaReturn&&v.cloaked&&eligible(owner,{...v,safe:safeZone(v)})&&!safeZone(owner)&&!abilityActive(v,'ultimate-cloak',now)))));
   if(owner){npcsByZone??=groupByZone(npcs.values(),n=>n.zone);for(const n of npcsByZone.get(m.zone)||[])if(npcs.get(n.id)===n&&n.zone===m.zone&&!n.gateShielded&&n.hp>0)candidates.push(n);}
   if(!candidates.some(v=>distance(m,v)<=MR.triggerRadius))continue;
   mines.delete(m.id);const spec=MINES.find(x=>x.id===m.code);
   
   for(const v of candidates)if(distance(m,v)<=(m.radius||MR.blastRadius)){
    if(immune(v)){
        combatEffectRC04(v,m.code,false,now+2000,owner);
        continue;
    }
    const oldSlowRC04=v.mineSlowUntil||0;
    const oldCloakRC04=!!v.cloaked;

    const before=v.hp+v.shield,beforeShield=v.shield;Object.assign(v,mineImpact(v,{...spec,fraction:(spec.fraction||0)*(m.multiplier||1)},now));if(v.hp+v.shield<before){v.lastHit=now;combatHit8497(v,before-v.hp-v.shield,Math.max(0,beforeShield-v.shield));}
    
    const appliedRC04=v.hp+v.shield<before||
        (v.mineSlowUntil||0)>oldSlowRC04||
        (oldCloakRC04&&!v.cloaked);
    combatEffectRC04(v,m.code,appliedRC04,
        appliedRC04&&m.code==='SLM-01'?
        v.mineSlowUntil:now+2000,owner);
    if(owner&&npcs.get(v.id)===v&&v.hp+v.shield<before){
     if(v.invasionId){invasionDamage(owner,v,before-v.hp-v.shield);if(v.hp<=0)finishNPC(owner,v);else npcProvoked(v,owner);}
     else if(v.titanDamage){
      recordTitanDamage(owner,v,before-v.hp-v.shield);
      if(v.hp<=0)finishNPC(owner,v);
      else npcProvoked(v,owner);
     }else{
    npcProvoked(v,owner);
    if(v.ggCubeHome){
     if(v.hp<=0)finishNPC(owner,v);
     else ggCubeWave(v,owner);
    }
   }
    }
    if(players.get(v.id)===v&&v.hp<=0&&!v.deadUntil&&!v.ubaReturn){if(owner)finishCombat(owner,v,true);else{recordRankDeath(v);v.deadUntil=now+3000;v.attack=false;v.target=null;v.dest=null;setPetMode(v,'off');}}
   }
   io.to(m.zone).emit('v18:mineBlast',{x:m.x,y:m.y,radius:m.radius||MR.blastRadius,code:m.code});
   if(!owner)later(()=>spawnMine(m.zone,m,m.code),60000);
  }
 }
 function initMap(zone){if(invasionZone(zone)||initializedMaps.has(zone)||!MAPS[zone])return;initializedMaps.add(zone);
  for(let i=0;i<({'5-1':85,'5-3':66}[zone]||0);i++)spawnMine(zone,point(),'ACM-01');
  if(npcCount>0)for(const [name,count] of population(zone))for(let i=0;i<count;i++)spawnMapNPC(name,zone);
  if(boxCount>0)for(let i=0;i<15;i++)spawnPirate(zone);
   if(boxCount>0&&zone==='5-3')for(let i=0;i<50;i++)spawnPalladium();
  if(boxCount>0&&!['4-4','4-5'].includes(zone))for(let i=0;i<(/^4-[123]$/.test(zone)?100:boxCount);i++)spawnBox(point(),zone);
 }
 function adminGateHost(p){
  const visit=p.adminGateVisit;
  const host=visit&&players.get(visit.hostId);
  return host?.gate&&host.gate.gate===visit.gateCode&&host.zone===p.zone?host:null;
 }
 function leaveAdminGate(p){
  const visit=p.adminGateVisit;
  if(!visit)return;
  delete p.adminGateVisit;
  changeMap(p,visit.origin.zone,visit.origin);
 }
 function changeMap(p,zone,pos){const sock=io.sockets.sockets.get(p.id);sock?.leave(zoneOf(p));p.zone=zone;p.portalShelter=null;p.petAggressors=new Map();initMap(zone);sock?.join(zone);p.x=pos?.x??WORLD.w/2;p.y=pos?.y??WORLD.h/2;p.dest=null;p.target=null;p.attack=false;setPetMode(p,'off');sock?.emit('v14:map',{map:zone});sock?.emit('v16:basePortals',{map:zone,portals:personalPortals(p)});const group=groups.status(p.id);if(group)notifyGroup(group.members);}
 function groupEligible(p){return !!p&&!p.gate&&!p.gatePending&&!p.gateWaiting&&!p.deadUntil&&!p.ubaReturn&&!p.invasionReturn&&p.hp>0;}
 function groupActive101(p,now=Date.now()){return !!p&&p.hp>0&&!p.deadUntil&&(!!p.attack||(p.lastHit>0&&now-p.lastHit<5000));}
 function groupView(id){const viewerId=id;const g=groups.status(id);return {group:g?{...g,members:g.members.map(id=>{
  const pilot=players.get(id);
  if(!pilot)return {id,name:'Piloto'};
  const target=npcs.get(pilot.target)||players.get(pilot.target);
  const visible=target&&sameZone(pilot,target)&&!target.cloaked&&!abilityActive(target,'ultimate-cloak',Date.now());
  return {id,name:pilot.name,map:pilot.zone,...(!pilot.ubaReturn&&pilot.zone===players.get(viewerId)?.zone&&sameZone(pilot,players.get(viewerId))?{x:pilot.x,y:pilot.y}:{}),hp:pilot.hp,maxHp:pilot.maxHp,shield:pilot.shield,maxShield:pilot.maxShield,combat101:groupActive101(pilot),
   selectedTarget:visible?{name:target.name,hp:target.hp,maxHp:target.maxHp,shield:target.shield,maxShield:target.maxShield}:null};
 })}:null,invite:(()=>{const i=groups.pending(id);return i?{...i,name:players.get(i.from)?.name||'Piloto'}:null;})(),pilots:[...players.values()].filter(p=>p.id!==id&&groupEligible(p)&&!groups.status(p.id)).map(p=>({id:p.id,name:p.name}))};}
 function notifyGroup(ids){for(const id of ids){const p=players.get(id);if(p){p.group=groups.status(id)?.id||null;io.to(id).emit('v15:group',groupView(id));}}}
 function empBlocked(a,b,now=Date.now()){return !!b&&b.empLockUntil>now&&b.empBlockedIds?.has(a?.id);}
 function combatGateBlocked(p){return p.gatePending&&(!p.portalJump239||p.portalJump239.transferring);}
 function inspectTarget239(p,n){return !!(p&&n&&(!p.adminGateVisit||n.gateNPC)&&!n.adminGateVisit&&p.id!==n.id&&!n.deadUntil&&n.hp>0&&sameZone(p,n)&&distance(p,n)<1800&&!empBlocked(p,n));}
 function canPvp(a,b,area=false){if(a?.ubaReturn||b?.ubaReturn)return !!(a&&b&&ubaFighting(a)&&ubaFighting(b)&&sameZone(a,b)&&ubaOpponents(a,b)&&!a.deadUntil&&!b.deadUntil&&!a.gate&&!b.gate&&!b.gatePending&&!a.adminGateVisit&&!b.adminGateVisit&&!safeZone(a)&&!safeZone(b)&&!(b.protectedUntil>Date.now())&&(area||!empBlocked(a,b))&&!a.hadesPending&&!b.hadesPending);return !invasionZone(a?.zone)&&!invasionZone(b?.zone)&&!!b&&!a?.adminGateVisit&&!b.adminGateVisit&&(!a?.ubaReturn&&!b.ubaReturn||ubaFighting(a)&&ubaFighting(b))&&(area||!empBlocked(a,b))&&eligible(a,{...b,safe:safeZone(b)})&&!safeZone(a)&&!(a.hadesPending||b.hadesPending);}
 function groupMates(p,radius){return (p.ubaReturn?(ubaLobby.get(p.id)?.teams[ubaTeamOf(ubaLobby.get(p.id),p.id)]||[]):(groups.status(p.id)?.members||[])).map(id=>players.get(id)).filter(q=>q&&q!==p&&!q.deadUntil&&!q.gatePending&&q.hp>0&&sameZone(q,p)&&distance(p,q)<=radius);}
 function protectDamage(v,amount){if((!v.group&&!v.ubaReturn)||!amount)return amount;const protector=groupMates(v,700).find(q=>!portalProtected(q)&&abilityActive(q,'protect',Date.now()));if(!protector)return amount;const redirected=Math.min(protector.shield,amount*.25);if(!protector.godMode){protector.shield-=redirected;protector.lastHit=Date.now();}return amount-redirected;}
 function technologyLeech(p,n,before){

  if(!p||!n||!before||
     p.deadUntil||p.hp<=0||
     !Number.isFinite(p.hp)||
     !Number.isFinite(n.hp)||
     !Number.isFinite(n.shield)||
     actualLaserDamage(before,n)<=0)
   return;

 if(techActive(p.technologies,'energy-leech',Date.now())){const hp=p.hp;heal(p,'hp',leechAmount(before,n));if(p.hp>hp&&sameZone(p,n))io.to(p.cloaked?p.id:zoneOf(p)).emit('gg153:techFx',{code:'energy-leech',id:p.id,x:p.x,y:p.y,tx:n.x,ty:n.y});}}
 function markFactor(p,n,now){return n.markUntil>now&&n.markGroup&&n.markGroup===p.group?1.05:1;}
 function outOfCombat161(p,now,delay){return !p.attack&&!p.shotPending&&!p.deadUntil&&p.hp>0&&now-Math.max(p.lastHit||0,p.lastShot||0,p.lastRocket||0,p.lastRocketShot||0)>=delay;}
 function repairRequested161(p){return !!p.robot&&(cpuEnabled(p,'NC-RRB')||p.repairOn===true);}
 function naturalShield161(p,now,dt){return outOfCombat161(p,now,6500)&&Number.isFinite(p.maxShield)&&p.maxShield>0&&Number.isFinite(dt)&&dt>0?p.maxShield*.02*dt:0;}
 function abilityTick(p,now,dt){
  const a=p.abilities||{};
  if(techActive(p.technologies,'battle-repair',now))heal(p,'hp',10000*dt);
  if(repairRequested161(p)&&outOfCombat161(p,now,5000)&&p.hp<p.maxHp)heal(p,'hp',repairRate(p.robot,p.maxHp)*(p.pilotBonus?.repair||1)*(p.boost?.repair||1)*dt);
  if(abilityActive(p,'singularity',now)){const effect=a.singularity,n=npcs.get(effect.target)||players.get(effect.target);const pvp=!!n&&players.get(n.id)===n;if(portalProtected(p)||!n||n.hp<=0||immune(n)||n.gateShielded||!sameZone(p,n)||(pvp&&!canPvp(p,n))){effect.until=0;}else if(now>=(effect.next||0)){effect.next=now+1000;effect.ticks=(effect.ticks||0)+1;const damage=Math.min(n.hp,500*effect.ticks);n.hp-=damage;laserDamage(p,n,damage,n.type==='boss'?100:64,'singularity');n.lastHit=now;finishCombat(p,n,pvp);if(n.hp<=0)effect.until=0;}}
  /*RC104-S2-BEGIN*/if(abilityActive(p,'singularity-ii',now)){const effect=a['singularity-ii'],n=npcs.get(effect.target)||players.get(effect.target);const pvp=!!n&&players.get(n.id)===n;const r=require('./abilities-v18').singularityIITick(p,effect,n,now,{zone:zoneOf(p),portalProtected:portalProtected(p),safe:safeZone(p),immune:!!n&&immune(n),gateShielded:!!n&&!!n.gateShielded,sameZone:!!n&&sameZone(p,n),canPvp:!pvp||canPvp(p,n)});for(const damage of r.hits){n.hp-=damage;laserDamage(p,n,damage,n.type==='boss'?100:64,'singularity-ii');n.lastHit=now;finishCombat(p,n,pvp);if(n.hp<=0)break;}}/*RC104-S2-END*/
  for(const [key,kind,selfRate,otherRate] of [['repair-hp','hp',20000,40000],['repair-shield','shield',15000,25000]]){
   if(!abilityActive(p,key,now))continue;const q=players.get(a[key].target);
   if(q&&groupMates(p,700).includes(q))heal(q,kind,otherRate*dt);else heal(p,kind,selfRate*dt);
  }
  if(abilityActive(p,'repair-pod',now)&&a['repair-pod'].zone===p.zone){const pod=a['repair-pod'];for(const q of players.values())if(!q.deadUntil&&!q.gatePending&&q.hp>0&&sameZone(p,q)&&distance(pod,q)<=350&&(q===p||(p.ubaReturn?ubaTeamOf(ubaLobby.get(p.id),p.id)===ubaTeamOf(ubaLobby.get(p.id),q.id):q.company===p.company||p.group&&p.group===q.group)))heal(q,'hp',18000*dt);}
  if(abilityActive(p,'draw-fire',now)&&!safeZone(p)){for(const n of npcs.values())if(sameZone(p,n)&&distance(p,n)<=500&&!(n.empUntil>now)){npcProvoked(n,p);}}
 }
 const portalSafety=require('./portal-safety-rc143');
 function portalProtected(p){return portalSafety.active(p,Date.now());}
 function safeZone(p){return portalProtected(p)||baseSafeZone(p);}
 function baseSafeZone(p){if(stationEffects(p).safe)return true;const b=homeBase(p.zone,WORLD.w,WORLD.h);return b?distance(p,b)<b.radius:!!MAPS[p.zone]?.base&&distance(p,{x:WORLD.w/2,y:WORLD.h/2})<450;}
 function personalPortals(p){return galaxyPortals(p.zone,p.company,p.ggBuilt||[],WORLD.w,WORLD.h);}
 function atGalaxyPortal(p,gate){const q=galaxyPortals(p.zone,p.company,[gate],WORLD.w,WORLD.h)[0];return !!q&&distance(p,q)<=125;}
 function syncSoloGateLives(p,g,snapshot){if(!g||p.gate!==g||g.gate==='hades'||g.closed||g.completed||p.gatePending||!snapshot?.built||snapshot.wave!==g.wave||!Number.isInteger(snapshot.lives)||snapshot.lives<1||snapshot.lives>10||snapshot.lives<=g.lives)return false;g.lives=snapshot.lives;return true;}
 async function refreshGalaxy(p){const gate=p.gate;const data=await accounts.gateStatus(p.accountId);if(accounts.achievementRead){const a=await accounts.achievementRead(p.accountId);p.pilotTitle=a.title;p.gateRings=a.rings;}if(players.get(p.id)!==p)return;if(syncSoloGateLives(p,gate,data.states[gate?.gate]))io.to(p.id).emit('v214:gateLives',{gate:gate.gate,wave:gate.wave+1,lives:gate.lives});p.ggBuilt=data.gates.filter(g=>data.states[g].built);io.to(p.id).emit('v16:basePortals',{map:p.zone,portals:personalPortals(p)});}

 const KAMIKAZE={damage:25000,radius:500,cooldown:30000};
 function recordRankDeath(p,radiation=false){rememberDeath(p);if(p.deathRecorded||!accounts.recordDeath)return;p.deathRecorded=true;const requestId=p.deathRequestId||crypto.randomUUID();const job=p.writes.catch(()=>{}).then(()=>accounts.recordDeath(p.accountId,radiation,requestId));p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>{pending.delete(job);io.to(p.id).emit('notice','No se pudo registrar la baja');});}
 function finishCombat(p,n,pvp,independentPet=false){if(pvp){if(n.ubaReturn){n.lastHit=Date.now();if(n.hp<=0){n.attack=false;n.dest=null;n.target=null;setPetMode(n,'off');}return;}n.lastHit=Date.now();if(!independentPet&&!immune(n)&&canPvp(p,n))recordPilotAggression(n,p,n.lastHit);if(n.hp<=0&&!n.deadUntil){n.deadUntil=Date.now()+3000;rememberDeath(n);n.attack=false;n.target=null;n.dest=null;setPetMode(n,'off');if(!independentPet||p.target===n.id){p.attack=false;p.target=null;}const job=p.writes.catch(()=>{}).then(()=>accounts.pvpReward(p.accountId,n.accountId,n.ship,(formationBonus(p.formation).honor||1)*(p.pilotBonus?.honor||1)*(p.designBonus?.honor||1),dronePoints(p.ship,n.ship,true))).then(async r=>{if(r.rankChanged)p.reloadRequested=true;Object.assign(p,{credits:Number(r.balance.credits),experience:Number(r.balance.experience),level:Number(r.balance.level),honor:Number(r.balance.honor)});emitReward(p,'Piloto eliminado',r.reward);if(r.reward.honor>=0){
   await saveMissionProgress(p,'pilot',n.ship);
  }

  if(r.legendaryEligible&&p.accountId!==n.accountId){legendsConquestV16(p,n);
    // GG_PVP_MISSION_V336
    if(
     typeof g!=='undefined' &&
     g?.active===true &&
     Date.now()<g.endAt &&
     p.zone==='4-4' &&
     n.zone==='4-4' &&
     p.company!==n.company &&
     !p.godMode &&
     !n.godMode &&
     !p.gate &&
     !n.gate
    ){
     await accounts.missionEvent(
      p.accountId,'event-kill','PVP',1
     ).catch(error=>{
      console.error('PVP MISSION V336',error.message);
     });
    }
    
   await saveMissionProgress(
    p,
    'legendary-pilot',
    String(n.accountId)+'|validated',
    1
   );
  }});p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>{pending.delete(job);io.to(p.id).emit('notice','No se pudo guardar recompensa PvP');});io.to(n.id).emit('notice','Nave destruida por '+p.name);}return;}finishNPC(p,n);}
 function gatePetRecipients(g){const now=Date.now();return new Set(groupPilots(g).filter(p=>eligibleForNpcXp(p,now,true)).map(p=>p.accountId));}
 function notifyGatePetXp(p,payout){if(payout?.petXp>0&&players.get(p.id)===p)io.to(p.id).emit("v185:petXp",{gained:payout.petXp});}
 function finishNPC(p,n,deferGate=false,independentPet=false){
  if(p.adminGateVisit){
   const host=adminGateHost(p);
   if(n.hp<=0&&npcs.get(n.id)===n&&n.gateNPC&&host&&!host.gatePending&&sameZone(host,n)){
    p.target=null;p.attack=false;
    finishNPC(host,n,deferGate,true);
   }
   return;
  }
  npcProvoked(n,p);

   if(n.ggCubeHome&&npcs.get(n.id)===n){
    if(n.hp>0)ggCubeWave(n,p);
    else ggCubeCleanup(n);
   }

   if(n.hp<=0&&npcs.get(n.id)===n){io.to(zoneOf(n)).emit('gg143:npcDestroyed',{x:n.x,y:n.y,id:n.id,large:n.type==='boss'||/uber|kristallon|sibelon/i.test(n.name||'')});npcs.delete(n.id);

      // GG_INVASION_MISSION_V334
      if(n.invasionId&&p.invasionReturn&&!p.godMode&&p.accountId){
       const job=Promise.resolve().then(()=>
        accounts.missionEvent(
         p.accountId,'event-kill','INVASION',1
        )
       );

       pending.add(job);

       job.catch(error=>{
        console.error('INVASION MISSION V334',error.message);
       }).finally(()=>pending.delete(job));
      }

      if(p.gate&&n.gateNPC&&n.gateKillKey){(p.gate.observedKills??=new Set()).add(n.gateKillKey);}if(!p.gate&&!n.titanDamage)dropCargo(p,n);if(!independentPet||p.target===n.id){p.target=null;p.attack=false;}if(n.titanDamage){removeTitanEscorts(n.id);awardTitan(n);missionEvent(p,'alien',n.name);return;}if(p.gate?.gate==='hades'){const g=p.gate,wave=g.wave,eligiblePets=gatePetRecipients(g);queueHades(g,()=>accounts.hadesKill(g.accounts,wave,n.gateKillKey,{credits:n.reward,xp:n.xpReward,uridium:n.uridiumReward,honor:n.honorReward},p.accountId,dronePoints(p.ship,n.name),eligiblePets)).then(r=>{if(r.rankChanged)p.reloadRequested=true;if(!r.duplicate)awaitAchievementHades(p);if(r.balances)for(const member of groupPilots(g)){const b=r.balances[member.accountId];if(b){Object.assign(member,{credits:Number(b.credits),experience:Number(b.experience),level:Number(b.level)});if(r.payouts?.[member.accountId]){emitReward(member,n.name+' eliminado',r.payouts[member.accountId]);notifyGatePetXp(member,r.payouts[member.accountId]);}}}}).catch(()=>{});if(!deferGate&&!([...npcs.values()].some(x=>sameZone(p,x)&&!x.gateShielded)))nextGateGroup(p);return;}if(p.gate){const g=p.gate,petEligible=eligibleForNpcXp(p,Date.now(),true);const job=p.writes.catch(()=>{}).then(()=>accounts.gateKill(p.accountId,g.gate,g.wave,n.gateKillKey,{credits:Math.round(n.reward*(p.pilotBonus?.credits||1)),xp:Math.round(n.xpReward*(formationBonus(p.formation).npcXp||1)*(p.pilotBonus?.xp||1)*(p.boost?.xp||1)),uridium:n.uridiumReward,honor:Math.round(n.honorReward*(formationBonus(p.formation).honor||1)*(p.pilotBonus?.honor||1)*(p.boost?.honor||1)*(p.designBonus?.honor||1))},dronePoints(p.ship,n.name),petEligible)).then(async r=>{if(r.rankChanged)p.reloadRequested=true;if(!r.duplicate)notifyGatePetXp(p,r.payout);if(!r.duplicate)await saveMissionProgress(p,'alien',n.name).catch(()=>{});if(r.balance){Object.assign(p,{credits:Number(r.balance.credits),experience:Number(r.balance.experience),level:Number(r.balance.level)});if(!r.duplicate&&r.payout){emitReward(p,n.name+' eliminado',r.payout);}}});p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>{pending.delete(job);if(players.get(p.id)===p&&p.gate===g&&!p.gatePending){returnFromGate(p);io.to(p.id).emit('v14:gateState',{inside:false});io.to(p.id).emit('notice','No se pudo guardar el enemigo. Vuelve a entrar.');}});if(!deferGate&&!([...npcs.values()].some(x=>sameZone(p,x)&&!x.gateShielded)))nextGateGroup(p);return;}awardGroup(p,n.reward,n.xpReward??(n.type==='boss'?500:50),n.name+' eliminado',n.uridiumReward||0,n.honorReward||0,dronePoints(p.ship,n.name)).catch(()=>{});missionEvent(p,'alien',n.name);for(const id of groups.status(p.id)?.members||[]){const mate=players.get(id);if(mate!==p&&groupActive101(mate))missionEvent(mate,'alien',n.name);}if(n.mapNPC&&!n.invasionId)later(()=>spawnMapNPC(n.name,n.zone,n.ggCubeSlot??null),5000);}}
 const petNavigation=require('./pet-navigation-v187');const {createTickCandidates}=require('./pet-target-index-v188');
 function petFollowGoal(p){return petNavigation.followGoal(p,WORLD);}
 function tickPetRepair(p,now){
  if(p.petMode!=='repair'||p.petUntil<=now||!p.petRepairStarted||p.petRepairTickPending)return;
  if(p.deadUntil||p.attack||p.lastHit>=p.petRepairStarted||p.petRepairUntil&&now>=p.petRepairUntil||p.petVitals?.destroyed||p.petVitals?.hp>=p.petVitals?.maxHp){setPetMode(p,'passive');return;}
  if(now<p.petRepairNext||!accounts.petRepairHullTick)return;
  const generation=p.petGeneration,started=p.petRepairStarted;
  const valid=()=>!closing&&players.get(p.id)===p&&p.petGeneration===generation&&p.petMode==='repair'&&p.petUntil>Date.now()&&!p.deadUntil&&!p.attack&&(p.lastHit||0)<started;
  p.petRepairTickPending=true;p.petRepairNext=now+1000;
  const job=p.writes.catch(()=>{}).then(()=>valid()?accounts.petRepairHullTick(p.accountId):null).then(v=>{
   if(!v||!valid())return;
   p.petVitals=v;if(!p.petRepairUntil)p.petRepairUntil=started+v.durationMs;
   io.to(p.id).emit('v14:petState',{mode:p.petMode,fuel:p.petFuel,pending:false,vitals:v});
   if(v.hp>=v.maxHp)setPetMode(p,'passive');
  }).catch(e=>{if(valid()){setPetMode(p,'passive');io.to(p.id).emit('notice',e.status?e.message:'Reparación del P.E.T. interrumpida');}}).finally(()=>{p.petRepairTickPending=false;pending.delete(job);});
  p.writes=job;pending.add(job);
 }
 // GG_RC8497_PET_PVP: legal active target or recent confirmed hostile pilot.
 function petPilotTarget8497(p,n,now,range=600,fromOwner=false){
  if(!p||!n||p.id===n.id||!['guard','combo-guard'].includes(p.petMode)||p.petUntil<=now||p.hp<=0||p.deadUntil||p.gate||p.gatePending||p.gateWaiting||p.adminGateVisit||p.invasionReturn||p.petVitals?.destroyed||p.cloaked||p.petTradePending||n.hp<=0||n.deadUntil||n.cloaked||!sameZone(p,n)||safeZone(p)||immune(n)||abilityActive(p,'ultimate-cloak',now)||abilityActive(n,'ultimate-cloak',now)||!canPvp(p,n))return false;
  const at=p.petAggressors?.get(n.id),active=p.attack===true&&p.target===n.id;
  return (active||Number.isFinite(at)&&now>=at&&now-at<=5000)&&distance(p,n)<=range&&distance(fromOwner?p:{x:p.petX,y:p.petY},n)<=range;
 }
 function petPilotSelect8497(p,now,fromOwner=false){
  const target=p.attack===true?players.get(p.target):null;
  if(petPilotTarget8497(p,target,now,600,fromOwner))return target;
  let best=null,d=Infinity;
  for(const id of p.petAggressors?.keys()||[]){const n=players.get(id);if(!petPilotTarget8497(p,n,now,600,fromOwner))continue;const next=distance(fromOwner?p:{x:p.petX,y:p.petY},n);if(next<d){best=n;d=next;}}
  return best;
 }
 function shootPetGuard(p,now,candidates){
  if(!require('./pet-test-kit-v175').guardEnabled(p.accountId)||!accounts.petGuardShot||p.petShotPending||now<(p.petNextShot||0))return;
  
  const npc=selectGuardTarget(p,candidates.npcFor(p).filter(n=>!immune(n)),now,600),pilot=petPilotSelect8497(p,now);
  const n=pilot&&(p.attack&&p.target===pilot.id||!npc||distance({x:p.petX,y:p.petY},pilot)<distance({x:p.petX,y:p.petY},npc))?pilot:npc,pvp=!!n&&n===pilot,generation=p.petGeneration;
  const valid=()=>!!n&&!closing&&players.get(p.id)===p&&p.petGeneration===generation&&!p.petTradePending&&(pvp?players.get(n.id)===n&&petPilotTarget8497(p,n,Date.now()):npcs.get(n.id)===n&&guardTarget(p,n,Date.now(),600))&&!safeZone(p)&&!immune(n)&&!abilityActive(p,'ultimate-cloak',Date.now());
  if(!valid()){if(p.petGuardStatus){p.petGuardStatus=null;io.to(p.id).emit('v14:petGuard',{target:null});}return;}
  p.petShotPending=true;p.petNextShot=now+1000;
  const job=p.writes.catch(()=>{}).then(()=>valid()?accounts.petGuardShot(p.accountId,p.ammo):null).then(shot=>{
   if(!shot||shot.blocked){p.petNextShot=Date.now()+5000;if(valid()){p.petGuardStatus=shot?.blocked||'Guardia no disponible';io.to(p.id).emit('v14:petGuard',{target:n.name,blocked:p.petGuardStatus});}return;}
   if(players.get(p.id)!==p)return;
   io.to(p.id).emit('v13:ammoStock',{code:shot.code,quantity:shot.stock});
   if(!valid())return;
   endRespawnProtection(p);breakCloak(p);p.petAngle=Math.atan2(n.y-p.petY,n.x-p.petX);
   io.to(zoneOf(p)).emit('laser',{x:p.petX,y:p.petY,tx:n.x,ty:n.y,kind:'player',pilotShot:true,
    petSourceId:p.id,targetId:n.id,ship:'pet',heading:p.petAngle,ammo:shot.code});
   const result=salvo({damage:shot.damage*(pvp?damageFactor(p.honor)*incoming(n,Date.now())*(abilityActive(n,'prism',Date.now())?.1:1):1),lasers:shot.count,accuracyFactor:pvp?(1-(formationBonus(n.formation).evasion||0))*(1-(n.pilotBonus?.evasion||0)):1},n,shot.code,shot.stock+shot.count,Math.random());
   p.petGuardStatus=n.name;const report=damage=>io.to(p.id).emit('v14:petGuard',{target:n.name,damage,lasers:shot.count});
   if(result.damage<=0){report(0);return;}
   const before={hp:n.hp,shield:n.shield};
   if(pvp){const amount=protectDamage(n,result.damage),resolved=hit(n,amount,formationAbsorption(p,n)),shieldLoss=n.shield-resolved.shield;resolved.shield=Math.max(0,n.shield-shieldLoss*(n.weakenUntil>Date.now()?1.5:1)*(abilityActive(n,'fortress',Date.now())?.7:1));Object.assign(n,resolved);const actual=actualLaserDamage(before,n);report(actual);laserDamage(p,n,actual,64,'laser',before);finishCombat(p,n,true,true);return;}
   Object.assign(n,result.target);n.lastHit=Date.now();p.petLastHitNpc=n.id;p.petLastAttackAt=n.lastHit;
   const actual=actualLaserDamage(before,n);report(actual);laserDamage(p,n,actual,n.type==='boss'?100:64,'laser',before);
   finishNPC(p,n,false,true);
  }).catch(()=>{p.petNextShot=Date.now()+5000;if(valid())io.to(p.id).emit('v14:petGuard',{target:n.name,blocked:'No se pudo confirmar el disparo'});}).finally(()=>{p.petShotPending=false;pending.delete(job);});
  p.writes=job;pending.add(job);
 }
 function hitGuardPet(n,p,now){
  if(!require('./pet-test-kit-v175').vitalsEnabled(p.accountId)||!accounts.petDamage||!npcRetaliatesAgainstPet(p,n,now)||immune(p))return false;
  let amount=Math.max(0,Math.round(n.damage));
  const combo=p.petComboRepair?.until>now?p.petComboRepair:null;
  if(combo)amount=require('./pet-combos-v180').deflectedDamage(amount,'CSR-02',combo.level);
  else if(p.petMode==='combo-guard'&&p.petComboGuardLevel)amount=require('./pet-combos-v180').deflectedDamage(amount,'CGM-02',p.petComboGuardLevel);
  if(!Number.isSafeInteger(amount)||!amount)return false;
  laser(n,{x:p.petX,y:p.petY});
  return persistPetDamage(p,amount);
 }
 function persistPetDamage(p,amount,report){
  p.petDamagePending=true;
  // The shot is accepted now. Persist even if the pilot subsequently switches the PET off.
  const job=p.writes.catch(()=>{}).then(()=>accounts.petDamage(p.accountId,amount)).then(v=>{
   if(!v||players.get(p.id)!==p)return;
   const before=p.petVitals;
   p.petVitals={...before,...v};
   if(report)report(actualLaserDamage(before,p.petVitals));
   if(v.destroyed){setPetMode(p,'off');io.to(p.id).emit('notice','P.E.T. destruido. Repáralo antes de volver a activarlo.');}
   io.to(p.id).emit('v14:petState',{mode:p.petMode,fuel:p.petFuel??null,pending:!!p.petPending,vitals:p.petVitals});
  }).catch(()=>{if(players.get(p.id)===p){setPetMode(p,'off');io.to(p.id).emit('notice','No se pudo confirmar el daño del P.E.T.');}}).finally(()=>{p.petDamagePending=false;pending.delete(job);});
  p.writes=job;pending.add(job);return true;
 }
 const isPetTarget=id=>typeof id==='string'&&id.startsWith('pet:');
 function enemyPet(p,id,now=Date.now()){
  const owner=players.get(id.slice(4));
  if(!owner||(!p.ubaReturn&&owner.company===p.company)||owner.cloaked||owner.deadUntil||owner.petMode==='off'||
   owner.petTradePending||owner.petUntil<=now||!owner.petVitals?.enabled||owner.petVitals.destroyed||
   !accounts.petDamage||!canPvp(p,owner)||portalProtected(owner)||immune(owner))return null;
  const target={id,x:owner.petX,y:owner.petY,hp:owner.petVitals.hp,shield:owner.petVitals.shield};
  return validPoint(target)&&distance(p,target)<1800?{owner,target}:null;
 }
 function shootEnemyPet(p,pet,now){
  if(pet.owner.petDamagePending||p.shotPending||p.upgradePending||p.reloadPending||p.reloadRequested||
   manualCombat.has(p)||portalProtected(p)||distance(p,pet.target)>600||
   !laserReady164(p,now,laserInterval(p,catalogV13.ammo)))return;
  const ammo=p.ammo,count=p.lasers,id=p.target;
  if(!count||ammo==='SAB-50'){
   p.attack=false;io.to(p.id).emit('notice','Equipa un laser y municion de dano para atacar al PET');return;
  }
  markLaser164(p,now);p.shotPending=true;endRespawnProtection(p);breakCloak(p);
  const job=accounts.upgradedShot(p.accountId,ammo,count,'laser',{autoMineral:cpuEnabled(p,'NC-AWB'),aim:cpuEnabled(p,'AIM-02')}).then(shot=>{
   if(shot?.stock==null){p.attack=false;io.to(p.id).emit('notice','Municion insuficiente');return;}
   io.to(p.id).emit('v13:ammoStock',{code:ammo,quantity:shot.stock});
   applyMineralStats(p,shot.upgrades);
   for(const [code,quantity] of Object.entries(shot.resources||{}))io.to(p.id).emit('v13:ammoStock',{code,quantity});
   if(closing||players.get(p.id)!==p||p.deadUntil||combatGateBlocked(p)||portalProtected(p)||!p.attack||p.target!==id)return;
   const current=enemyPet(p,id);
   if(!current||current.owner.petDamagePending||distance(p,current.target)>600)return;
   const result=salvo({...p,aimBoost:shot.aimBoost,damage:p.damage*(p.boost?.damage||1)*shot.factor*combatFactor(p,true)*damageFactor(p.honor)},current.target,ammo,shot.stock+count,Math.random());
   laser(p,current.target,ammo);
   const amount=Math.round(result.damage||0);
   if(amount>0)persistPetDamage(current.owner,amount,dealt=>laserDamage(p,current.target,dealt,50));
  }).catch(()=>{p.attack=false;io.to(p.id).emit('notice','No se pudo confirmar el disparo al PET');})
   .finally(()=>{p.shotPending=false;pending.delete(job);});
  pending.add(job);
 }
 function setPetMode(p,mode){
  if(p.kamiFlight){p.kamiFlight=null;io.to(p.id).emit('v184:petKami',{pending:false,readyAt:p.kamiUntil||0});}
  const preserve=mode!=='off'&&p.petMode&&p.petMode!=='off';p.petMode=mode;p.petUntil=0;p.petFollowing=false;p.petSpeed=0;if(!preserve){p.petX=null;p.petY=null;p.petAngle=null;}p.petGeneration=(p.petGeneration||0)+1;p.petLastHitNpc=null;p.petLastAttackAt=0;p.petGuardStatus=null;p.petNextShot=0;p.petRepairStarted=0;p.petRepairNext=0;p.petRepairUntil=0;p.petLocateNext=0;p.petComboRepair=null;p.petComboGuardLevel=null;io.to(p.id).emit('v14:petCombo',null);io.to(p.id).emit('v14:petLocator',null);io.to(p.id).emit('v14:petGuard',{target:null});
  io.to(p.id).emit('v14:petState',{mode,fuel:p.petFuel??null,pending:mode!=='off',vitals:p.petVitals||null});
 }
 // Section groups spawn in order. Protegit combat statistics remain provisional.
 function clearGateNPCs(p){for(const [id,n] of npcs)if(n.zone===p.zone&&p.zone!=='world')npcs.delete(id);for(const [id,m] of mines)if(m.zone===p.zone&&p.zone!=='world')mines.delete(id);}
 const gateWaveRules=require('./gate-wave-v194'),{waveProgress}=require('./gate-progress-v195'),{npcPilotEligible,createNpcPursuitSlots,separateNpcPursuers,npcCombatNavigation,npcPursuitExpired,recordNpcPilotTrail,npcDetectionRange,npcProvoked,npcCanFire,npcAttackRange,npcResetCombat}=require('./gate-npc-v196');
 function spawnGateGroup(p,group,groupIndex){
  const [name,count,scale=1,shielded=false]=group;
  const key=p.gate.gate==='kappa'&&['Boss Kucurbium','Century-Falcon'].includes(name)?name+' (Kappa)':name;
  let base=alienStats[key]||{hp:650,shield:220,damage:55,speed:155,credits:0,uridium:0,xp:0,honor:0};
  if(name==='Mirror')base={hp:p.maxHp,shield:p.maxShield,damage:p.damage,speed:p.speed,credits:0,uridium:0,xp:0,honor:0};
  else if(name.startsWith('Saturn ')){
   const variant=name.slice(7).toLowerCase(),hull=catalogV13.ships.find(x=>x.id===variant)||catalogV13.ships.find(x=>x.id==='goliath');
   // Temporary combat parameters, no unverified alien payout.
   base={hp:hull.hp,shield:hull.generators*10000,damage:hull.lasers*200,speed:hull.speed,credits:0,uridium:0,xp:0,honor:0};
  }
  let spawned=0;
  const existing=[...npcs.values()].filter(n=>sameZone(p,n)&&n.gateNPC).map(n=>n.gateKillKey);
  for(const {i,key:killKey} of gateWaveRules.missingKillKeys(groupIndex,count,p.gate.kills,existing)){
   const a=i*Math.PI*2/count,n=spawnNPC(false,{x:WORLD.w/2+Math.cos(a)*850,y:WORLD.h/2+Math.sin(a)*850});
   n.zone=p.zone;n.name=name;n.target=p.id;n.gateNPC=true;n.hp=n.maxHp=base.hp*scale;n.shield=n.maxShield=base.shield*scale;n.damage=base.damage*scale;n.speed=base.speed;
   n.reward=base.credits*scale;n.xpReward=base.xp*scale;n.uridiumReward=base.uridium*scale;n.honorReward=base.honor*scale;n.gateShielded=shielded;n.gateKillKey=killKey;spawned++;
  }
  return spawned;
 }
 function nextGateGroup(p){
  if(!p.gate||p.gatePending||p.gateWaiting||p.gate.closed||p.gate.countdownPending||p.gate.completed||p.gate.transition)return;
  const g=p.gate,queue=g.groups||[];
  const step=gateWaveRules.waveStep([...npcs.values()].filter(n=>sameZone(p,n)&&n.gateNPC),queue,(group,index)=>spawnGateGroup(p,group,index));
  if(step==='clear')saveGate(p,'clear');
 }
 function gateWave(p,withCountdown=true){
  if(!p.gate)return;
  const g=p.gate,def=DEFS[g.gate];if(g.countdownPending||g.completed||g.closed||g.launchedWave===g.wave)return;g.countdownPending=true;
  if(g.gate==='hades')for(const member of groupPilots(g))member.gateWaiting=false;
  else p.gateWaiting=false;
  const launch=()=>{
   if(players.get(p.id)!==p||p.gate!==g||p.gateWaiting)return;
   g.countdownPending=false;g.launchedWave=g.wave;g.observedKills=new Set();
   const groups=WAVES[g.gate][g.wave];
   if(!Array.isArray(groups)||!groups.length){returnFromGate(p);io.to(p.id).emit('notice','Esta sección aún no está disponible');return;}
   const indexedGroups=groups.map((group,index)=>[group,index]);
   const simultaneous=g.gate==='epsilon';
   g.groups=simultaneous?[]:indexedGroups.filter(([group])=>!group[3]);
   for(const [group,index] of indexedGroups){
    if(simultaneous||group[3])spawnGateGroup(p,group,index);
   }
   nextGateGroup(p);
   if(p.gatePending||g.transition||p.gate!==g)return;
   if(g.gate==='hades')groupState(g,'combat');else io.to(p.id).emit('v14:gateState',{inside:true,gate:g.gate,wave:g.wave+1,total:def.waves,lives:g.lives,phase:'combat'});
  };
  if(withCountdown){if(g.gate==='hades')groupState(g,'countdown',{seconds:def.countdown});else io.to(p.id).emit('v14:gateState',{inside:true,gate:g.gate,wave:g.wave+1,total:def.waves,lives:g.lives,phase:'countdown',seconds:def.countdown});later(launch,def.countdown*1000);}
  else launch();
 }
 // Intermission starts only after the database confirms the completed wave.
 function gateIntermission(p,completed=false){
  const g=p.gate;if(!g||g.closed)return;
  const leader=g.gate==='hades'?players.get(g.leader):p;if(!leader||leader.gate!==g)return;
  const members=g.gate==='hades'?groupPilots(g):[p];
  const until=Date.now()+10000;
  g.exitPortal={id:'gg:exit',kind:'exit',to:'BASE',x:clamp(leader.x+(leader.x>WORLD.w/2?-90:90),25,WORLD.w-25),y:leader.y};
  g.intermissionUntil=until;g.completed=completed;
  for(const member of members){
   member.gateWaiting=true;member.attack=false;member.target=null;
   io.to(member.id).emit('v14:gateState',{inside:true,gate:g.gate,wave:completed?DEFS[g.gate].waves:g.wave+1,total:DEFS[g.gate].waves,lives:g.lives,phase:'between',seconds:10,until,completed,exitPortal:g.exitPortal,leader:member.id===leader.id});
  }
  later(()=>{
   if(players.get(leader.id)!==leader||leader.gate!==g||g.closed||!leader.gateWaiting||g.intermissionUntil!==until)return;
   if(completed){if(g.gate==='hades')endHades(g,'Hades completada');else{returnFromGate(leader);refreshGalaxy(leader).catch(()=>{});io.to(leader.id).emit('v14:gateState',{inside:false});}return;}
   g.intermissionUntil=0;g.exitPortal=null;gateWave(leader,false);
  },10000);
 }
 function returnFromGate(p,repair=false){
  const old={hp:p.hp,shield:p.shield,lastHit:p.lastHit};const home=p.gateReturn;
  clearGateNPCs(p);const sock=io.sockets.sockets.get(p.id);
  sock?.leave(p.zone);p.zone=repair?(p.company+'-1'):(home?.zone||p.company+'-1');initMap(p.zone);sock?.join(p.zone);sock?.emit('v14:map',{map:p.zone});sock?.emit('v16:basePortals',{map:p.zone,portals:personalPortals(p)});p.gate=null;p.gateWaiting=false;p.gateReturn=null;p.attack=false;p.target=null;spawnPlayer(p);if(!repair){p.hp=Math.max(1,old.hp);p.shield=old.shield;p.lastHit=old.lastHit;if(home){p.x=home.x;p.y=home.y;}}setPetMode(p,'off');if(repair){const job=p.writes.catch(()=>{}).then(()=>accounts.saveLocation(p.accountId,p.company,p.zone,normalizePosition(p,WORLD)));p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>pending.delete(job));}
 }
 function groupPilots(g){return g.members.map(id=>players.get(id)).filter(p=>p&&p.gate===g);}
 function groupState(g,phase,extra={}){for(const p of groupPilots(g))io.to(p.id).emit('v14:gateState',{inside:true,gate:'hades',wave:g.wave+1,total:3,lives:g.lives,phase,leader:p.id===g.leader,...extra});}
 function endHades(g,message){if(g.closed)return;g.closed=true;for(const p of groupPilots(g)){returnFromGate(p,p.hp<=0);refreshGalaxy(p).catch(()=>{});p.gatePending=false;io.to(p.id).emit('v14:gateState',{inside:false});io.to(p.id).emit('notice',message);}}
 function queueHades(g,fn){
  const members=groupPilots(g),prior=[g.writes,...members.map(p=>p.writes)];
  const job=Promise.all(prior).then(fn);g.writes=job;
  for(const p of members)p.writes=job;
  pending.add(job);job.then(()=>pending.delete(job),()=>{pending.delete(job);endHades(g,'No se pudo guardar Hades. El progreso confirmado se conserva.');});return job;
 }
 function saveHades(p,outcome){
  const g=p.gate;if(!g||g.closed||g.transition)return;
  g.transition=true;
  const wave=g.wave,deadId=p.id,eligiblePets=gatePetRecipients(g);
  for(const member of groupPilots(g)){member.gatePending=true;member.attack=false;member.target=null;member.dest=null;}
  queueHades(g,()=>accounts.hadesAdvance(g.accounts,wave,outcome,eligiblePets)).then(result=>{
   if(g.closed)return;
   g.lives=result.lives;g.wave=result.wave;g.kills=result.kills;
   if(result.complete){for(const member of groupPilots(g)){const pay=result.payouts[member.accountId];if(pay){Object.assign(member,{credits:Number(pay.balance.credits),experience:Number(pay.balance.experience),level:Number(pay.balance.level),honor:Number(pay.balance.honor)});notifyGatePetXp(member,pay);io.to(member.id).emit('v17:gateReward',{gate:'hades',payout:pay});}}for(const member of groupPilots(g)){member.gatePending=false;io.to(member.id).emit('notice','Hades completada · +20.000 uridium por piloto');}g.transition=false;gateIntermission(p,true);return;}
   if(result.failed){endHades(g,'Hades cerrada: el grupo agotó sus vidas');return;}
   if(outcome==='death'){const dead=players.get(deadId);if(dead?.gate===g){dead.hp=dead.maxHp;dead.shield=dead.maxShield;dead.deathRecorded=false;dead.deathRequestId=crypto.randomUUID();dead.lastHit=Date.now();dead.dest=null;dead.target=null;dead.attack=false;dead.protectedUntil=Date.now()+3000;setPetMode(dead,'off');}groupState(g,'combat');}
   else gateIntermission(p);
   g.transition=false;for(const member of groupPilots(g))member.gatePending=false;
  }).catch(()=>{});
 }
 function saveGate(p,outcome){
  if(p.gate?.gate==='hades'){saveHades(p,outcome);return;}
  if(!p.gate||p.gatePending)return;
  const petEligible=eligibleForNpcXp(p,Date.now(),true);
  p.gatePending=true;p.attack=false;p.target=null;p.dest=null;
  const wave=p.gate.wave,gate=p.gate.gate;
  const job=p.writes.catch(()=>{}).then(()=>accounts.gateAdvance(p.accountId,wave,outcome,gate,petEligible)).then(async r=>{if(r.complete)await saveMissionProgress(p,'gate',gate).catch(()=>{});
   if(players.get(p.id)!==p)return;
   if(r.complete){if(r.payout?.item==='MUL-B03'){try{p.rawBoosters=await accounts.boosterRead(p.accountId);updateBoosters(p);io.to(p.id).emit('gg:boosterTimes',{active:p.rawBoosters,now:Date.now()});}catch{}}if(r.payout?.balance)Object.assign(p,{credits:Number(r.payout.balance.credits),experience:Number(r.payout.balance.experience),level:Number(r.payout.balance.level),honor:Number(r.payout.balance.honor)});notifyGatePetXp(p,r.payout);io.to(p.id).emit('v17:gateReward',{gate:r.gate,completion:r.completions,payout:r.payout});gateIntermission(p,true);}
   else if(outcome==='death'||r.failed){if(r.payout?.balance)Object.assign(p,{credits:Number(r.payout.balance.credits),experience:Number(r.payout.balance.experience),level:Number(r.payout.balance.level)});returnFromGate(p,outcome==='death');refreshGalaxy(p).catch(()=>{});io.to(p.id).emit('v14:gateState',{inside:false,...r});io.to(p.id).emit('notice',r.complete?DEFS[r.gate].name+' completada · +'+r.payout.uridium+' uridium':r.failed?'Puerta perdida':'Vida perdida · vuelve a entrar desde Portales');}
   else{p.gate={gate:r.gate,wave:r.wave,lives:r.lives,kills:[]};gateIntermission(p);}
  }).catch(()=>{if(players.get(p.id)===p){returnFromGate(p,outcome==='death');io.to(p.id).emit('v14:gateState',{inside:false});io.to(p.id).emit('notice','No se pudo guardar la puerta. Vuelve a entrar.');}}).finally(()=>{p.gatePending=false;pending.delete(job);});
  p.writes=job;pending.add(job);
 }
 async function refreshPilotSummaries(pilots){if(!accounts.pilotSummary||!pilots.length)return;const rows=await accounts.pilotSummary(pilots.map(p=>p.accountId));const byId=new Map(rows.map(r=>[r.account_id,r]));for(const p of pilots){const r=byId.get(p.accountId);if(!r||players.get(p.id)!==p)continue;p.rank=Number(r.rank);io.to(p.id).emit('gg:pilotSummary',{id:p.accountId,points:r.points,uridium:r.uridium,kills:r.kills,deaths:r.deaths,aliens:r.aliens,keys:r.keys,premiumSeconds:r.premium_seconds,cargo:r.cargo});}}
 const publicPlayer=p=>({id:p.id,moveSequence:p.moveSequence,chatBubble:p.chatBubble?.until>Date.now()?p.chatBubble:null,name:p.flightSelection?.displayName||p.name,rank:p.rank||1,title:p.pilotTitle||null,gateRings:p.gateRings||[],adminGateVisit:!!p.adminGateVisit,gateEmblem:p.flightSelection?.gateEmblem||null,petDesign:p.flightSelection?.petDesign||'basic',godAllowed:!!p.godAllowed,godMode:!!p.godMode,oneShot:!!p.oneShot,portalSafety:portalSafety.view(p,Date.now()),cpus:p.cpus||[],robot:p.robot,repairOn:!!p.repairOn,cloaked:!!p.cloaked||abilityActive(p,'ultimate-cloak',Date.now()),ishUntil:p.ishUntil||0,mineUntil:p.mineUntil||0,specialReady:p.specialReady||{},empReadyAt:p.empUntil||0,abilities:p.abilities||{},technologies:p.technologies||{},jamUntil:p.jamUntil||0,mineralUpgrades:p.mineralUpgrades||{},clanTag:p.clanTag||'',ship:p.ship,design:p.design||null,formation:p.formation||'normal',droneCount:p.droneCount||0,droneRank:p.droneRank||1,droneVisuals:p.droneVisuals||[],formationReadyAt:p.formationReadyAt||0,company:p.company,companyChosen:p.companyChosen,honor:p.honor,x:p.x,y:p.y,angle:p.angle,moveSpeed:movementSpeed(p,Date.now()),hp:p.hp,maxHp:p.maxHp,shield:p.shield,maxShield:p.maxShield,shieldFx:p.pilotBonus?.shieldFx||0,credits:p.credits,experience:p.experience,level:p.level,target:p.target,attack:p.attack,deadUntil:p.deadUntil,premiumUntil:Number(p.rawBoosters?.PREMIUM||0),petHealTotal:p.petHealTotal||0,pet:p.petUntil>Date.now()&&p.petMode!=='off'&&!p.deadUntil?{name:p.flightSelection?.petName||'P.E.T.',mode:p.petMode,x:p.petX,y:p.petY,repairUntil:p.petComboRepair?.until||0,angle:Number.isFinite(p.petAngle)?p.petAngle:p.angle,vitals:p.petVitals||null,level:p.petLevel??0}:null});
 async function saveMissionProgress(p,type,target,count){
  await accounts.missionEvent(p.accountId,type,target,count);
  if(players.get(p.id)===p)io.to(p.id).emit('gg:missionProgress');
 }
 function missionEvent(p,type,target,count=1){
  const job=p.writes.catch(()=>{}).then(()=>saveMissionProgress(p,type,target,count));p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>{pending.delete(job);io.to(p.id).emit('notice','No se pudo guardar el progreso de misión');});return job;
 }
 function collectCargo(p,b,byPet){
  if(closing||b.pending||boxes.get(b.id)!==b||p.cargoBusy||p.cargoRetry>Date.now())return;
  b.pending=true;p.cargoBusy=true;
  const job=p.writes.catch(()=>{}).then(async()=>{
   if(byPet&&(players.get(p.id)!==p||p.deadUntil||!sameZone(p,b)||!['loot','resource'].includes(p.petMode)||p.petUntil<=Date.now()||Math.hypot(p.petX-b.x,p.petY-b.y)>=35))return;
   const r=await accounts.collectMinerals(p.accountId,b.contents,b.owner);p.honor=Number(r.balance.honor);
   if(!Object.keys(r.taken).length){p.cargoRetry=Date.now()+5000;io.to(p.id).emit('notice','Bodega llena');return;}
   for(const [k,n] of Object.entries(r.taken)){
       // GG_MINERALS_V333
       if(Number.isSafeInteger(n)&&n>0){
        await accounts.missionEvent(
         p.accountId,'mineral',String(k).toLowerCase(),n
        ).catch(error=>{
         console.error('Mineral mission V333',error.message);
        });
       }
       b.contents[k]-=n;if(b.contents[k]<=0)delete b.contents[k];}
   if(!Object.keys(b.contents).length){boxes.delete(b.id);if(b.kind==='paladio')later(spawnPalladium,6500);}
   else p.cargoRetry=Date.now()+3000;
   io.to(p.id).emit('notice',(byPet?'P.E.T.':'Carga')+': '+Object.entries(r.taken).map(([k,n])=>n+' '+k).join(' · ')+(r.penalty?' · Honor -'+r.penalty:''));
  });p.writes=job;pending.add(job);job.catch(()=>{p.cargoRetry=Date.now()+3000;io.to(p.id).emit('notice','No se pudo recoger la carga');}).finally(()=>{b.pending=false;p.cargoBusy=false;pending.delete(job);});
 }
 function collectPirate(p,b){
   if(closing||b.pending||boxes.get(b.id)!==b||p.pirateBusy||p.pirateRetry>Date.now())return;
   b.pending=true;p.pirateBusy=true;
   const retire=()=>{if(boxes.delete(b.id))later(()=>spawnPirate(b.zone),30000);};
   const job=p.writes.catch(()=>{}).then(async()=>{
    if(closing||players.get(p.id)!==p||p.deadUntil||p.gatePending||!sameZone(p,b)||distance(p,b)>=52)return;
    const r=await accounts.awardBox(p.accountId,b.zone,p.level,'pirate');
    retire();p.credits=Number(r.balance.credits);
    io.to(p.id).emit('v13:ammoStock',{code:'green-key',quantity:r.keys});
    io.to(p.id).emit('notice','Cofre pirata: +'+r.loot.quantity+' '+r.loot.code+' · Llaves restantes: '+r.keys);
    io.to(p.id).emit('v14:loot',r);
    await saveMissionProgress(p,'box','pirate').catch(()=>{});
   });
   p.writes=job;pending.add(job);
   job.catch(e=>{
    p.pirateRetry=Date.now()+5000;
    if(e.code==='NO_GREEN_KEY')io.to(p.id).emit('notice','Cofre pirata: necesitas una llave verde');
    else{retire();io.to(p.id).emit('notice','No se pudo confirmar el cofre. Revisa tu inventario.');}
   }).finally(()=>{b.pending=false;p.pirateBusy=false;pending.delete(job);});
 }
 function collectBox(p,b,byPet=false){
   if(b.kind==='pirate'){if(!byPet)collectPirate(p,b);return;}
  if(b.kind==='cargo'||b.kind==='paladio'){collectCargo(p,b,byPet);return;}
  if(!boxes.delete(b.id))return;
  if(closing)return;
  const job=p.writes.catch(()=>{}).then(async()=>{
   const r=await accounts.awardBox(p.accountId,b.zone,p.level,'bonus',p.boost?.box||1);p.credits=Number(r.balance.credits);await saveMissionProgress(p,'box','bonus').catch(()=>{});
   const label=({'credits':'créditos','uridium':'uridium','gate-energy':'energía de puerta'})[r.loot.code]||r.loot.code;
   io.to(p.id).emit('notice',(byPet?'P.E.T.':'Caja')+': +'+r.loot.quantity+' '+label);
   io.to(p.id).emit('v14:loot',r);
  });
  p.writes=job;pending.add(job);
  job.then(()=>{pending.delete(job);later(()=>spawnBox(point(),b.zone),6500);},()=>{pending.delete(job);later(()=>spawnBox(point(),b.zone),6500);io.to(p.id).emit('notice','No se pudo confirmar la recompensa');});
 }
 function emitReward(p,title,payout){
  const amounts={};for(const key of ['xp','honor','credits','uridium','ammo','disks','xenomit','vouchers','keys']){const n=Number(payout?.[key]);if(payout?.[key]!=null&&Number.isFinite(n)&&n!==0)amounts[key]=n;}
  if(typeof payout?.item==='string'&&payout.item){amounts.item=payout.item;amounts.itemQuantity=payout.itemQuantity||1;}if(payout?.extras&&typeof payout.extras==='object')amounts.extras=payout.extras;
  if(Object.keys(amounts).length)io.to(p.id).emit('v171:reward',{title,amounts});
  else io.to(p.id).emit('notice',title);
 }
 function awardGroup(p,credits,xp,message,uridium=0,honor=0,points=0){
  const ids=(groups.status(p.id)?.members||[p.id]).filter(id=>{const m=players.get(id);return m&&(m===p||groupActive101(m))&&sameZone(p,m)&&m.hp>0&&!m.deadUntil&&!m.gate&&!m.gatePending&&!m.ubaReturn&&!m.invasionReturn;});if(!ids.includes(p.id))ids.push(p.id);
  const petEligibility=new Map(ids.map(id=>[id,eligibleForNpcXp(players.get(id),Date.now())]));
  const shares=[credits,xp,uridium,honor].map(n=>groups.split(n,ids,p.id));return Promise.allSettled(ids.map(id=>award(players.get(id),Math.round(shares[0][id]*(players.get(id).pilotBonus?.credits||1)),Math.round(shares[1][id]*(formationBonus(players.get(id).formation).npcXp||1)*(players.get(id).pilotBonus?.xp||1)*(players.get(id).boost?.xp||1)),message,shares[2][id],Math.round(shares[3][id]*(formationBonus(players.get(id).formation).honor||1)*(players.get(id).pilotBonus?.honor||1)*(players.get(id).boost?.honor||1)*(players.get(id).designBonus?.honor||1)),id===p.id?points:0,petEligibility.get(id)===true)));
 }
 function award(p,credits,xp,message,uridium=0,honor=0,points=0,petEligible=false){if(closing)return Promise.reject(Error('Servidor cerrando'));const job=p.writes.catch(()=>{}).then(async()=>{const r=await accounts.reward(p.accountId,credits,xp,uridium,honor,points,petEligible);if(r.rankChanged)p.reloadRequested=true;Object.assign(p,{credits:Number(r.credits),experience:Number(r.experience),level:Number(r.level),honor:Number(r.honor??p.honor)});emitReward(p,message,r.payout||{credits,xp,honor});if(r.petXp>0&&players.get(p.id)===p)io.to(p.id).emit('v185:petXp',{gained:r.petXp});return p.credits;});p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>{pending.delete(job);io.to(p.id).emit('notice','No se pudo confirmar una recompensa en la base de datos.');});return job;}
 if(process.env.GG_REFERRAL_TRUST_PROXY==='1')app.set('trust proxy',1);
 app.disable('x-powered-by');app.use((req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"});next();});app.use(express.json({limit:'8kb'}));accounts.endpoints(app);
 app.get('/api/local/champion-usa',require('./local-champion-source-rc138').route);
 app.get('/api/build',(_req,res)=>res.set('Cache-Control','no-store').json({build:'RC138',laserProtocol:2,npcAI:'circling-v4'}));
 app.get('/health',async(req,res)=>{res.set('Cache-Control','no-store');if(closing)return res.status(503).json({ok:false,database:false});try{await (accounts.health?accounts.health():accounts.ready());res.json({ok:true,database:true,players:players.size,version:require('./package.json').version});}catch{res.status(503).json({ok:false,database:false});}});
 app.get('/admin',(req,res)=>{res.set('Cache-Control','no-store').sendFile(path.join(__dirname,'public','admin.html'));});
 const admin=(req,res,next)=>{res.set('Cache-Control','no-store');if(!password)return res.status(503).json({error:'ADMIN_PASSWORD no configurada'});const now=Date.now();for(const[k,v]of attempts)if(v.until<now)attempts.delete(k);const key='global',a=attempts.get(key)||{count:0,until:now+60000};if(a.count>=20)return res.status(429).json({error:'Demasiados intentos. Reintenta en un minuto.'});const supplied=req.get('Authorization')||'',hash=s=>crypto.createHash('sha256').update(s).digest();if(!crypto.timingSafeEqual(hash(supplied),hash('Bearer '+password))){a.count++;attempts.set(key,a);return res.status(401).json({error:'Contraseña incorrecta'});}next();};
 // GG_ADMIN_SWITCH_RC8484: fixed loopback relay; both servers check the same admin bearer.
 app.get('/admin-panel-rc8484.html',(req,res)=>{
  res.set({'Cache-Control':'no-store','X-Frame-Options':'SAMEORIGIN','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'"});
  res.sendFile(path.join(__dirname,'public','admin-panel-rc8484.html'));
 });
 app.use('/api/admin-pvp',admin,async(req,res)=>{
  if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'Metodo no permitido'});
  const suffix=req.url.split('?')[0];
  if(!/^\/[a-z0-9-]+$/.test(suffix))return res.status(400).json({error:'Ruta PVP no valida'});
  const target=new URL('http://127.0.0.1:3002/api/admin'+suffix);
  const q=req.url.indexOf('?');if(q!==-1)target.search=req.url.slice(q);
  try{
   const upstream=await fetch(target,{method:req.method,headers:{Authorization:req.get('Authorization')||'',Accept:'application/json','Content-Type':'application/json'},...(req.method==='POST'?{body:JSON.stringify(req.body??{})}:{}),redirect:'error',signal:AbortSignal.timeout(20000)});
   const data=await upstream.json().catch(()=>({error:'Respuesta PVP no valida'}));res.status(upstream.status).json(data);
  }catch{res.status(503).json({error:'Servidor PVP no disponible; vuelve a intentarlo'});}
 });
 const proxyProbe=require('./referral-proxy-probe-v226').createProxyProbe();
 app.post('/api/admin/referral-proxy-probe',admin,(req,res)=>{try{res.json(proxyProbe(req,req.body?.nonce));}catch(e){res.status(e.status||503).json({error:e.status?e.message:'Diagnóstico no disponible'});}});
 function goldId(number){return number==null?'':'GOLD'+String(number).padStart(2,'0');}
 async function goldPilot(value){
  if(typeof value!=='string'||!/^\d{1,18}$/.test(value))throw Object.assign(Error('Escribe solo los números del ID GOLD.'),{status:400});
  const pilot=await accounts.findGoldPilot(value);
  if(!pilot)throw Object.assign(Error('Piloto no encontrado.'),{status:404});
  return pilot;
 }
 app.get('/api/admin/pilot-by-id',admin,async(req,res)=>{
  try{
   const pilot=await goldPilot(req.query.goldNumber);
   const online=active.get(pilot.id);
   res.json({goldId:goldId(pilot.gold_number),name:online?.flightSelection?.displayName||pilot.display_name||pilot.username});
  }catch(error){res.status(error.status||503).json({error:error.status?error.message:'No se pudo buscar el piloto'});}
 });
 app.get('/api/admin/champion',admin,(req,res)=>{
  const catalog=require('./data/catalog-v13.json');
  const designs=['ships','designs'].flatMap(category=>catalog[category]
   
   .map(({id,name,ship})=>({id,name:name||id,category,ship})));
  res.json({designs});
 });
 app.post('/api/admin/champion',admin,async(req,res)=>{try{if(!accounts.grantChampion)return res.status(503).json({error:'No disponible'});const pilot=await goldPilot(req.body?.goldNumber);const result=await accounts.grantChampion({...req.body,username:pilot.username});const p=active.get(pilot.id);if(p)io.to(p.id).emit('v13:inventoryChanged');res.json(result);}catch(e){res.status(e.status||503).json({error:e.status?e.message:'No se pudo asignar diseño'});}});
 app.get('/api/admin/premium',admin,async(req,res)=>{try{if(!accounts.premiumAdmin)return res.status(503).json({error:'Premium no disponible'});const pilot=req.query.goldNumber===undefined?null:await goldPilot(req.query.goldNumber);const result=await accounts.premiumAdmin.status(pilot?.username,req.query.code);if(result.pilot&&pilot)result.pilot.goldId=goldId(pilot.gold_number);res.json(result);}catch(e){res.status(e.status||503).json({error:e.status?e.message:'No se pudo consultar el beneficio'});}});
 
 // GG_LEGENDS_ADMIN_V15
 
 legendsSerializeV16(legendsRefreshV16).catch(e=>{
   console.error('GOLD LEGENDS inicializacion:',e.code||e.message);
 });

 
 // GG_LEGENDS_SYNC_V17

 function legendsPublicV17(p){
   const definitions=[
     {code:'DOMINATOR',name:'GOLD DOMINATOR',color:'#FF4141',bonus:'damage'},
     {code:'IMMORTAL',name:'GOLD IMMORTAL',color:'#419DFF',bonus:'shield'},
     {code:'ETERNAL',name:'GOLD ETERNAL',color:'#38EF7D',bonus:'hp'}
   ];

   return definitions.filter(
     t=>p.accountId && legendsOwnersV16.get(t.code)===p.accountId
   ).map(t=>({...t,percent:10}));
 }

 app.get('/api/v13/gold-legends',async(req,res)=>{
   res.set('Cache-Control','no-store');

   try{
     const pilot=await accounts.authenticate(req.headers);

     if(!pilot)
       return res.status(401).json({error:'Sesion requerida'});

     const rows=await accounts.legends.list();

     return res.json({
       ready:legendsReadyV16,
       titles:rows.map(t=>({
         code:t.code,
         name:t.name,
         color:t.color,
         bonus:t.bonus_type,
         percent:t.bonus_percent,
         owned:t.owner_id===pilot.id,
         assigned:!!t.owner_id
       }))
     });
   }catch(e){
     return res.status(503).json({
       error:'GOLD LEGENDS no disponible'
     });
   }
 });

 
 // GG_LEGENDS_V20

 function legendsMapStateV20(){
   if(!legendsReadyV16)return;

   const byMap=new Map();

   for(const p of players.values()){
     if(!p.zone)continue;

     if(!byMap.has(p.zone))
       byMap.set(p.zone,[]);

     const titles=legendsPublicV17(p);

     io.to(p.id).emit('goldLegends:personal',titles);

     if(titles.length &&
        !p.deadUntil &&
        p.hp>0 &&
        !p.cloaked &&
        !p.camouflaged &&
        !p.camouflage &&
        !p.ubaSpectator &&
        !p.ubaReturn &&
        !p.gate &&
        !p.invasionReturn){
       byMap.get(p.zone).push({
         id:p.id,
         name:p.name,
         titles
       });
     }
   }

   for(const [map,owners] of byMap){
     io.to(map).emit('goldLegends:map',owners);
   }
 }

 // GG_LEGENDS_RUNTIME_V21
 const legendsRetryTimerV21=setInterval(()=>{
   if(!legendsReadyV16){
     legendsSerializeV16(legendsRefreshV16).catch(e=>{
       console.error('GOLD LEGENDS RETRY:',e.code||e.message);
     });
   }
 },10000);
 legendsRetryTimerV21.unref();

 const legendsMapTimerV20=setInterval(()=>{
   try{
     legendsMapStateV20();
   }catch(e){
     console.error('GOLD LEGENDS MAP:',e.message);
   }
 },2000);

 legendsMapTimerV20.unref();

 app.get('/api/admin/legends',admin,async(req,res)=>{
   try{
     res.json({titles:await accounts.legends.list()});
   }catch(e){
     res.status(503).json({error:'GOLD LEGENDS no disponible'});
   }
 });

 app.post('/api/admin/legends',admin,async(req,res)=>{
   try{
     const code=String(req.body?.code||'');
     if(!['DOMINATOR','IMMORTAL','ETERNAL'].includes(code))
       return res.status(400).json({error:'Titulo invalido'});

     const pilot=await goldPilot(req.body?.goldNumber);
     const granted=await legendsSerializeV16(async()=>{
          if(!legendsReadyV16){
            const error=new Error('GOLD LEGENDS inicializando');
            error.status=503;
            throw error;
          }
          const result=await accounts.legends.grant(code,pilot.id);
          if(result)await legendsRefreshV16();
          return result;
        });

     if(!granted)
       return res.status(409).json({error:'Este titulo ya tiene propietario'});

     res.json({ok:true,code,username:pilot.username});
   }catch(e){
     res.status(e.status||503).json({
       error:e.status?e.message:'No se pudo entregar el titulo'
     });
   }
 });

 app.post('/api/admin/premium',admin,async(req,res)=>{try{if(!accounts.premiumAdmin)return res.status(503).json({error:'Premium no disponible'});const pilot=await goldPilot(req.body?.goldNumber);const result=await accounts.premiumAdmin.grant({...req.body,username:pilot.username});const p=active.get(pilot.id);if(p){const code=result.code||'PREMIUM';p.rawBoosters={...p.rawBoosters,[code]:Math.max(Number(p.rawBoosters?.[code]||0),result.until)};updateBoosters(p);io.to(p.id).emit('v13:inventoryChanged');}res.json(result);}catch(e){res.status(e.status||503).json({error:e.status?e.message:'No se pudo asignar Premium'});}});
 app.get('/api/admin/bank',admin,async(req,res)=>{try{if(!accounts.bankAdmin)return res.status(503).json({error:'Banco no disponible'});return res.json(await accounts.bankAdmin.list());}catch{return res.status(503).json({error:'No se pudo consultar el banco'});}});
 app.post('/api/admin/bank',admin,async(req,res)=>{try{if(!accounts.bankAdmin)return res.status(503).json({error:'Banco no disponible'});const action=req.body?.action;if(action==='create')return res.json(await accounts.bankAdmin.create(req.body));if(action==='enable')return res.json(await accounts.bankAdmin.setEnabled(req.body));return res.status(400).json({error:'Acción inválida'});}catch(e){return res.status(e.status||503).json({error:e.status?e.message:'No se pudo guardar el código'});}});
 app.get('/api/admin/uridium-x2',admin,async(req,res)=>{try{if(!accounts.uridiumEventStatus)return res.status(503).json({error:'Evento no disponible'});return res.json(await accounts.uridiumEventStatus());}catch{return res.status(503).json({error:'No se pudo consultar el evento'});}});
 app.post('/api/admin/uridium-x2',admin,async(req,res)=>{try{if(!accounts.uridiumEventChange)return res.status(503).json({error:'Evento no disponible'});const state=await accounts.uridiumEventChange(req.body);readEventFeed.invalidate();io.emit('notice',state.active?'Evento Uridium x2 activo (NPC)':'Configuración de Uridium x2 actualizada');return res.json(state);}catch(e){return res.status(e.status||503).json({error:e.status?e.message:'No se pudo guardar el evento'});}});
 app.get('/api/admin/gate-special-x2',admin,async(req,res)=>{try{if(!accounts.gateSpecialEventStatus)return res.status(503).json({error:'Evento no disponible'});return res.json(await accounts.gateSpecialEventStatus());}catch{return res.status(503).json({error:'No se pudo consultar el evento'});}});
 app.post('/api/admin/gate-special-x2',admin,async(req,res)=>{try{if(!accounts.gateSpecialEventChange)return res.status(503).json({error:'Evento no disponible'});const state=await accounts.gateSpecialEventChange(req.body);readEventFeed.invalidate();io.emit('notice',state.active?'Evento recompensas especiales de Galaxy Gates x2 activo':'Configuración de Galaxy Gates x2 actualizada');return res.json(state);}catch(e){return res.status(e.status||503).json({error:e.status?e.message:'No se pudo guardar el evento'});}});
 app.get('/api/admin/events',admin,async(req,res)=>{let lotteryState=null,lotteryError=false;try{lotteryState=await accounts.hitacLotteryStatus?.()||null;}catch{lotteryError=true;}return res.json({
 maps:Object.keys(MAPS),
 hitac:{enabled:hitacEnabled(),rewards:process.env.GG_HITAC_REWARDS_ENABLED==='1',active:hitacRun?{id:hitacRun.id,map:hitacRun.map,phase:hitacRun.phase,units:hitacRun.units.size}:null},
 lottery:{enabled:hitacEnabled()&&process.env.GG_HITAC_LOTTERY_ENABLED==='1',state:lotteryState,unavailable:lotteryError},
 ice:{enabled:iceEnabled(),rewards:process.env.GG_ICE_REWARDS_ENABLED==='1',active:iceRun?{id:iceRun.id,map:iceRun.map,phase:iceRun.phase,startAt:iceRun.startAt,endAt:iceRun.endAt,icy:iceRun.icy.size,boxes:iceRun.boxes.size}:null},
 spaceball:{enabled:spaceballEnabled(),rewards:process.env.GG_SPACEBALL_CLAIMS_ENABLED==='1',active:spaceballGame?.active?{id:spaceballGame.id,map:'4-4',scores:spaceballGame.scores,boxes:spaceballGame.boxes.size}:null},
 invasion:{enabled:invasionEnabled(),combat:liveInvasion(),lobbies:invasionLobby.list(),runs:[...invasionRuns.values()].map(c=>({id:c.event.id,difficulty:c.event.difficulty,phase:c.event.phase,wave:c.event.wave+1,participants:c.fighters.size}))},
 uba:{enabled:liveUBA(),matches:arenas.size}
 });}); 
 const iceAction=(req,res)=>{if(!iceEnabled())return res.status(403).json({error:'Evento deshabilitado'});if(req.body?.action==='stop'){iceRun=null;saveLiveEvents();io.emit('notice','Meteorito de Hielo cerrado');return res.json({ok:true});}if(req.body?.action!=='start')return res.status(400).json({error:'Acción inválida'});if(iceRun)return res.status(409).json({error:'Evento activo'});try{iceRun=ice.createEvent(req.body?.map,Date.now(),WORLD.w,WORLD.h);iceRun.lastCountdownNotice=60;io.emit('notice','¡Un ICE METEOROID caerá en el mapa '+iceRun.map+' dentro de 60 segundos!');res.json({ok:true,id:iceRun.id,startAt:iceRun.startAt});}catch(e){res.status(400).json({error:e.message});}};
 app.post('/api/admin/ice',admin,iceAction);
 const lotteryAction=async(req,res)=>{if(!hitacEnabled()||process.env.GG_HITAC_LOTTERY_ENABLED!=='1')return res.status(403).json({error:'Lotería deshabilitada'});try{if(req.body?.action==='open')return res.json(await accounts.hitacLotteryOpen());if(req.body?.action==='close')return res.json(await accounts.hitacLotteryClose());res.status(400).json({error:'Acción inválida'});}catch(e){res.status(e.status||503).json({error:e.status?e.message:'No se pudo actualizar la bolsa'});}};
 app.post('/api/admin/hitac-lottery',admin,lotteryAction);
 const hitacAction=(req,res)=>{if(!hitacEnabled())return res.status(403).json({error:'Hitac deshabilitado'});if(req.body?.action==='stop'){hitacRun=null;saveLiveEvents();io.emit('notice','Hitac finalizado');return res.json({ok:true});}if(req.body?.action!=='start')return res.status(400).json({error:'Acción inválida'});if(hitacRun)return res.status(409).json({error:'Hitac activo'});hitacRun=hitac.createConvoy(Date.now(),WORLD.w,WORLD.h);io.emit('notice','Convoy Hitac abierto en '+hitacRun.map);return res.json({ok:true,id:hitacRun.id});};
 app.post('/api/admin/hitac',admin,hitacAction);
 const spaceballAction=(req,res)=>{if(!spaceballEnabled())return res.status(403).json({error:'Spaceball deshabilitado'});if(req.body?.action==='stop'){if(spaceballGame)spaceballGame.active=false;spaceballGame=null;saveLiveEvents();io.emit('notice','Spaceball finalizado');return res.json({ok:true});}if(req.body?.action!=='start')return res.status(400).json({error:'Acción inválida'});if(spaceballGame?.active||spaceballGame?.boxes.size)return res.status(409).json({error:'Spaceball activo o con cajas pendientes'});spaceballGame=spaceball.createGame(Date.now(),WORLD.w,WORLD.h);saveLiveEvents();io.emit('notice','Spaceball abierto en 4-4');return res.json({ok:true,id:spaceballGame.id});};
 app.post('/api/admin/spaceball',admin,spaceballAction);
 const invasionAction=(req,res)=>{try{const difficulty=req.body?.difficulty,action=req.body?.action||'start',tiers=difficulty==='all'?Object.keys(invasion.WAVES):[difficulty];if(tiers.some(d=>!Object.hasOwn(invasion.WAVES,d)))throw Error('Dificultad invalida');if(action==='stop'){const runs=[...invasionRuns.values()].filter(c=>tiers.includes(c.event.difficulty));if(!runs.length)return res.status(409).json({error:'No hay invasion activa'});for(const c of runs)invasionFinish(c,'cancelled');return res.json({ok:true});}if(action!=='start')throw Error('Accion invalida');if([...invasionRuns.values()].some(c=>tiers.includes(c.event.difficulty)))return res.status(409).json({error:'Ya hay una invasion activa'});const events=tiers.map(openInvasion);notifyInvasion();io.emit('notice','Portal de invasion abierto en el centro de las bases');return res.json({ok:true,id:events[0].id,entryUntil:events[0].entryUntil});}catch(e){return res.status(400).json({error:e.message});}};
 app.post('/api/admin/invasion',admin,invasionAction);
 const calendarActions={ice:iceAction,hitac:hitacAction,spaceball:spaceballAction,invasion:invasionAction,'hitac-lottery':lotteryAction};
 async function dispatchScheduled(kind,body){const handler=calendarActions[kind];if(!handler)return {ok:false,detail:'Evento inválido'};let code=200,data;const response={status(n){code=n;return this;},json(v){data=v;return this;}};await handler({body},response);return {ok:code>=200&&code<300,detail:code>=200&&code<300?'Evento iniciado':data?.error||'Inicio rechazado'};}
 const readEventFeed=createSnapshotCache(async()=>{const [u,g,rows,lottery]=await Promise.all([accounts.uridiumEventStatus?.(),accounts.gateSpecialEventStatus?.(),accounts.eventCalendar?.upcoming?.(),hitacEnabled()&&process.env.GG_HITAC_LOTTERY_ENABLED==='1'?accounts.hitacLotteryStatus?.():null]);const bonus=x=>x?.active?{active:true,endAt:x.endAt||null}:null;const events={uridium:bonus(u),gateSpecial:bonus(g),hitac:hitacEnabled()&&hitacRun?{active:true,map:hitacRun.map}:null,ice:iceEnabled()&&iceRun&&['countdown','active'].includes(iceRun.phase)?{active:true,map:iceRun.map,endAt:new Date(iceRun.endAt).toISOString()}:null,spaceball:spaceballEnabled()&&spaceballGame?.active?{active:true,map:'4-4'}:null,invasion:invasionEnabled()&&(invasionLobby.list().length||invasionRuns.size)?{active:true}:null,'hitac-lottery':lottery?.bag?{active:true}:null};const now=Date.now();return {events,upcoming:upcomingEvents(rows,{uridium:u,gateSpecial:g},now),serverTime:now};});
 app.get('/api/events/live',async(req,res)=>{res.set('Cache-Control','no-store');try{res.json({...await readEventFeed(),serverTime:Date.now()});}catch{return res.status(503).json({error:'Estado no disponible'});}});
 app.get('/api/admin/calendar',admin,async(req,res)=>{try{if(!accounts.eventCalendar)return res.status(503).json({error:'Calendario no disponible'});res.json({entries:await accounts.eventCalendar.list()});}catch{return res.status(503).json({error:'No se pudo consultar el calendario'});}});
 app.post('/api/admin/calendar',admin,async(req,res)=>{try{if(!accounts.eventCalendar)return res.status(503).json({error:'Calendario no disponible'});if(req.body?.action==='cancel'){const result=await accounts.eventCalendar.cancel(req.body.id);readEventFeed.invalidate();return res.json(result);}if(req.body?.action!=='schedule')return res.status(400).json({error:'Acción inválida'});const result=await accounts.eventCalendar.add(req.body);readEventFeed.invalidate();res.json(result);}catch(e){res.status(e.status||503).json({error:e.status?e.message:'No se pudo guardar la programación'});}});
 app.post('/api/admin/jump-to-player',admin,async(req,res)=>{
  const pilots=[...players.values()].filter(p=>p.godAllowed);
  if(pilots.length!==1)return res.status(409).json({error:'Conecta una sola nave administradora al juego.'});
  const [pilot]=pilots,target=players.get(req.body?.playerId);
  if(!target||target===pilot||target.deadUntil)return res.status(409).json({error:'Piloto de destino no disponible.'});
  const destination=target.zone;
  const error=require('./admin-map-jump').validateAdminJump(pilot,destination,{allowSameMap:true});
  if(error||closing||pilot.logoutSaving)return res.status(409).json({error:error||'Salto no disponible.'});
  pilot.gatePending=true;
  pilot.attack=false;pilot.dest=null;pilot.target=null;
  const job=pilot.writes.catch(()=>{}).then(async()=>{
   if(closing||players.get(pilot.id)!==pilot||players.get(target.id)!==target||target.deadUntil||target.zone!==destination){
    throw Object.assign(Error('El piloto cambió de mapa o se desconectó.'),{status:409});
   }
   const arrival={x:target.x,y:target.y};
   await accounts.saveLocation(pilot.accountId,pilot.company,destination,{...arrival,angle:pilot.angle,dest:null});
   if(players.get(pilot.id)===pilot){
    changeMap(pilot,destination,arrival);
    pilot.protectedUntil=Date.now()+3000;
   }
  });
  pilot.writes=job;pending.add(job);
  try{await job;res.json({ok:true,map:destination});}
  catch(error){res.status(error.status||503).json({error:error.status?error.message:'No se pudo guardar el salto.'});}
  finally{pilot.gatePending=false;pending.delete(job);}
 });
 const isAdminTitan=n=>n?.type==='boss'&&n.name==='BOSS · TITAN'&&n.titanDamage instanceof Map;
 const activeTitans=()=>[...npcs.values()].filter(n=>isAdminTitan(n)&&n.hp>0).map(n=>({id:n.id,map:zoneOf(n),hp:n.hp,maxHp:n.maxHp,shield:n.shield,maxShield:n.maxShield}));
 app.get('/api/admin/players',admin,(req,res)=>res.json({titans:activeTitans(),players:[...players.values()].map(p=>({...publicPlayer(p),goldId:goldId(p.goldNumber),uridium:p.uridium,map:p.gate?.gate?'Puerta '+p.gate.gate.toUpperCase():p.ubaReturn?'UBA':p.invasionReturn?'Invasión':p.zone})),npcs:npcs.size,boxes:boxes.size}));
 app.post('/api/admin/uridium',admin,async(req,res)=>{
  const {goldNumber,amount}=req.body||{};
  if(!Number.isSafeInteger(amount)||amount<1||amount>1000000)return res.status(400).json({error:'Monto inválido'});
  if(closing||!accounts.adminGrantUridium)return res.status(503).json({error:'Envío no disponible'});
  let job;
  try{
   const pilot=await goldPilot(goldNumber),p=active.get(pilot.id);
   if(closing)return res.status(503).json({error:'Envío no disponible'});
   job=(p?.writes||Promise.resolve()).catch(()=>{}).then(()=>accounts.adminGrantUridium(pilot.id,amount));
   if(p)p.writes=job;
   pending.add(job);
   const balance=await job;
   const current=active.get(pilot.id);
   if(current){current.uridium=Math.max(Number(current.uridium)||0,Number(balance));emitReward(current,'Administración: +'+amount+' uridium',{uridium:amount});}
   res.json({ok:true,uridium:balance,goldId:goldId(pilot.gold_number)});
  }catch(error){res.status(error.status||503).json({error:error.status?error.message:'No se pudo confirmar el envío de Uridium'});}
  finally{if(job)pending.delete(job);}
 });
 app.post('/api/admin/credits',admin,async(req,res)=>{const{playerId,amount}=req.body||{},p=players.get(playerId);if(!p||!Number.isSafeInteger(amount)||amount<1||amount>1000000||!Number.isSafeInteger(p.credits+amount))return res.status(400).json({error:'Jugador o monto inválido'});try{const credits=await award(p,amount,0,`Administración: +${amount} créditos`);res.json({ok:true,credits});}catch{res.status(503).json({error:'No se pudo confirmar el guardado'});}});
 app.get('/api/admin/performance',admin,(req,res)=>res.json({tick:tickMetrics.stats(),stateDelivery:{...stateDelivery},players:players.size,npcs:npcs.size,memory:process.memoryUsage()}));
 app.post('/api/admin/boss',admin,(req,res)=>{
  const isTitan=n=>n?.type==='boss'&&n.name==='BOSS · TITAN'&&n.titanDamage instanceof Map;
  const state=()=>[...npcs.values()].filter(n=>isTitan(n)&&n.hp>0).map(n=>({id:n.id,map:zoneOf(n),hp:n.hp,maxHp:n.maxHp,shield:n.shield,maxShield:n.maxShield}));
  const action=req.body?.action||'activate';
  if(action==='deactivate'){
   const n=npcs.get(req.body?.id);
   if(!isTitan(n))return res.status(404).json({error:'TITAN no encontrado'});
   const removed=new Set([n.id]);
   for(const [id,escort] of npcs)if(escort.titanEscortOf===n.id)removed.add(id);
   for(const id of removed)npcs.delete(id);
   for(const p of players.values())if(removed.has(p.target)){p.target=null;p.attack=false;}
   io.to(zoneOf(n)).emit('notice','El TITAN ha sido retirado del sector.');
   return res.json({ok:true,titans:state()});
  }
  if(action!=='activate')return res.status(400).json({error:'Acción inválida'});
  if(state().length>=5)return res.status(409).json({error:'Límite de 5 TITAN activos alcanzado'});
  const p=players.get(req.body?.playerId);
  if(req.body?.playerId&&(!p||!MAPS[zoneOf(p)]||p.gate||p.ubaReturn||p.invasionReturn||p.adminGateVisit))return res.status(400).json({error:'Selecciona un piloto en un mapa normal'});
  const pos=p?{x:clamp(p.x+650,80,WORLD.w-80),y:p.y}:{x:WORLD.w/2+700,y:WORLD.h/2};
  const n=spawnNPC(true,pos);n.zone=p?zoneOf(p):'1-1';initMap(n.zone);
  io.to(n.zone).emit('notice','¡Un TITAN ha aparecido en el sector!');
  return res.json({ok:true,id:n.id,x:n.x,y:n.y,map:zoneOf(n),titans:state()});
 });
 app.use(express.static(path.join(__dirname,'public'),{setHeaders(res,file){if(/(?:index\.html|game\.js|projectiles-v238\.js)$/.test(file))res.setHeader('Cache-Control','no-store');}}));
 const manualCombat=require('./combat-queue-rc146').createCombatQueue({
  valid:p=>!closing&&players.get(p.id)===p&&!p.deadUntil&&p.hp>0&&!combatGateBlocked(p)&&!p.gateWaiting&&!p.logoutSaving&&!p.reloadRequested&&(!p.ubaReturn||ubaFighting(p))&&!p.invasionReturn,
  busy:p=>p.shotPending||p.upgradePending||p.reloadPending
 });
 function runAutoWeapons(p){if(players.get(p.id)===p&&p.attack&&!p.deadUntil&&!combatGateBlocked(p)&&!p.upgradePending&&!p.reloadPending&&!manualCombat.has(p)&&canRunBackground(p,Date.now(),laserInterval(p,catalogV13.ammo))&&Date.now()>=(p.autoRetry||0)){const now=Date.now();const choices=autoWeapons(p,now);if(choices.length){const choice=choices[p.autoTurn%choices.length||0];p.autoTurn=(p.autoTurn||0)+1;const ack=r=>{if(!r.ok)p.autoRetry=Date.now()+2000;};if(choice==='rocket')shootRocket(p,p.autoRocket||'R-310',ack);else shootOrdnance(p,p.autoShell||'ECO-10',ack);}}}
 function validOrdnanceBall(p,g,inFlight=false){
  if(!g||spaceballGame!==g||players.get(p.id)!==p||p.target!==ballTarget||!canShootBall(p,g,inFlight)||portalProtected(p))return false;
  try{spaceball.validateShot(g,p,'LCB-10');return true;}catch{return false;}
 }
 function hitOrdnanceBall(p,g,ammo,count,launcher,amount){
  if(!validOrdnanceBall(p,g,true))return 0;
  const impact={id:ballTarget,...g.ball};
  io.to(p.zone).emit('laser',{x:p.x,y:p.y,tx:impact.x,ty:impact.y,kind:'rocket',ammo,count,launcher,sourceId:p.id,targetId:ballTarget,ship:p.ship});
  if(amount<=0)return 0;
  const result=spaceball.shot(g,p,'LCB-10',Date.now(),Math.random,amount);
  laserDamage(p,impact,amount,58,launcher?'launcher':'rocket');
  if(result.scorer)io.to('4-4').emit('notice',(g.active?'Spaceball: gol de ':'Spaceball: victoria de ')+['','MMO','EIC','VRU'][result.scorer]);
  return amount;
 }
 function shootOrdnance(p,code,ack){
  const special=catalogV13.specialRockets.find(r=>r.id===code),shell=catalogV13.launcherAmmo.find(r=>r.id===code);
  if(!p||(!special&&!shell)||p.deadUntil||combatGateBlocked(p)||p.gateWaiting||p.shotPending||p.upgradePending||p.reloadPending)return ack({ok:false,error:'Arma no disponible ahora'});if(portalProtected(p))return ack({ok:false,error:'Arma no disponible en zona protegida'});
  if(p.target===ballTarget&&special)return ack({ok:false,error:'Spaceball requiere municion que inflija dano'});
 const ball=p.target===ballTarget?spaceballGame:null;
  if(p.target===ballTarget&&!validOrdnanceBall(p,ball))return ack({ok:false,error:'Spaceball fuera de alcance'});
  const n=ball?{id:ballTarget,...ball.ball}:npcs.get(p.target)||players.get(p.target),pvp=!!n&&players.get(n.id)===n;
  if(!n||n.gateShielded||(!ball&&(!sameZone(p,n)||distance(p,n)>600||(pvp&&!canPvp(p,n)))))return ack({ok:false,error:'Selecciona un objetivo válido a menos de 600 unidades'});
  const launcher=catalogV13.launchers.find(l=>l.id===p.launcher);
  if(ball&&shell&&!(shell.damage>0))return ack({ok:false,error:'Spaceball requiere misiles de dano'});
  if(shell&&!launcher)return ack({ok:false,error:'Equipa un Hellstorm en el hangar'});
  const key=special?code:'hellstorm',cooldown=special?special.cooldown:Math.round(5000*(formationBonus(p.formation).launcherCooldown||1)),count=special?1:launcher.capacity,zone=p.zone;
  p.ordnanceUntil??={};
  if(Date.now()<(p.ordnanceUntil[key]||0))return ack({ok:false,error:'Arma en recarga'});
  p.upgradePending=true;
  const job=p.writes.catch(()=>{}).then(()=>accounts.consumeOrdnance(p.accountId,code,count));p.writes=job;pending.add(job);
  job.then(stock=>{
   if(stock===null)return ack({ok:false,error:'Necesitas '+count+' '+code});
   p.ordnanceUntil[key]=Date.now()+cooldown;
  saveCooldown131(p,'ordnance:'+key,p.ordnanceUntil[key]);endRespawnProtection(p);breakCloak(p);
   io.to(p.id).emit('v13:ammoStock',{code,quantity:stock});
   if(ball){const amount=Math.round(shell.damage*count*(p.boost?.damage||1)*combatFactor(p,false));return ack({ok:true,damage:hitOrdnanceBall(p,ball,code,count,true,amount),stock,cooldown,count,key});}
   if(players.get(p.id)!==p||p.deadUntil||combatGateBlocked(p)||p.zone!==zone||portalProtected(p)||!sameZone(p,n)||distance(p,n)>600||n.gateShielded||(pvp?players.get(n.id)!==n||!canPvp(p,n):npcs.get(n.id)!==n))return ack({ok:true,damage:0,stock,cooldown,count,key});
   io.to(zone).emit('laser',{x:p.x,y:p.y,tx:n.x,ty:n.y,kind:'rocket',ammo:code,count,launcher:!!shell,sourceId:p.id,targetId:n.id,ship:p.ship});
   let amount=0;
   if(!immune(n)){
    if(special){const field={accuracy:'accuracyUntil',slow:'slowUntil',freeze:'freezeUntil'}[special.effect];n[field]=Math.max(n[field]||0,Date.now()+(code==='R-IC3'?3000:special.duration));if(code==='R-IC3'&&field==='freezeUntil')io.to(n.cloaked?n.id:zone).emit('gg8500:freeze',{id:n.id,player:pvp,until:n[field],map:p.ubaReturn?'UBA':MAPS[zone]?zone:null});combatEffectRC04(n,code,true,n[field],p);if(!pvp)npcProvoked(n,p);}
    else{const before={hp:n.hp,shield:n.shield};const scale=(p.boost?.damage||1)*(pvp?damageFactor(p.honor):1)*markFactor(p,n,Date.now())*combatFactor(p,pvp);const drain=Math.min(n.shield,Math.round((shell.drain||0)*count*scale));n.shield-=drain;applyShieldRecovery8497(p,Math.min(p.maxShield,p.shield+drain));amount=Math.round((shell.damage||0)*count*scale);if(amount)damage(n,amount);laserDamage(p,n,actualLaserDamage(before,n),n.type==='boss'?100:64,'launcher',before);technologyLeech(p,n,before);if(drain||amount)finishCombat(p,n,pvp);}
   }
   if(special&&immune(n))combatEffectRC04(n,code,false,Date.now()+2000,p);
   ack({ok:true,damage:amount,stock,cooldown,count,key,effect:immune(n)?null:special?.effect||null});
  }).catch(()=>ack({ok:false,error:'No se pudo confirmar el disparo'})).finally(()=>{p.upgradePending=false;pending.delete(job);});
 }
 function shootRocket(p,code,ack){
  const rocket=catalogV13.rockets.find(r=>r.id===code);
  if(!p||!rocket||p.deadUntil||combatGateBlocked(p)||p.gateWaiting||p.shotPending||p.upgradePending||p.reloadPending)return ack({ok:false,error:'Cohete no disponible ahora'});if(portalProtected(p))return ack({ok:false,error:'Cohete no disponible en zona protegida'});
  const ball=p.target===ballTarget?spaceballGame:null;
  if(p.target===ballTarget&&!validOrdnanceBall(p,ball))return ack({ok:false,error:'Spaceball fuera de alcance'});
  const n=ball?{id:ballTarget,...ball.ball}:npcs.get(p.target)||players.get(p.target),pvp=!!n&&players.get(n.id)===n;
  if(!n||n.gateShielded||(!ball&&(!sameZone(p,n)||distance(p,n)>600||(pvp&&!canPvp(p,n)))))return ack({ok:false,error:'Selecciona un objetivo válido a menos de 600 unidades'});
  if(Date.now()<(p.rocketUntil||0))return ack({ok:false,error:'Cohete en recarga'});
  const zone=p.zone;p.upgradePending=true;
  const job=p.writes.catch(()=>{}).then(()=>accounts.upgradedShot(p.accountId,code,1,'rocket',{autoMineral:cpuEnabled(p,'NC-AWB')}));
  p.writes=job;pending.add(job);
  job.then(shot=>{
   if(!shot)return ack({ok:false,error:'No tienes '+code});
   const cd=rocketCooldown(cpuEnabled(p,'R0K-T01'),formationBonus(p.formation).rocketCooldown||1,shot.premium===true);p.rocketUntil=Date.now()+cd;
  saveCooldown131(p,'rocketUntil',p.rocketUntil);endRespawnProtection(p);breakCloak(p);applyMineralStats(p,shot.upgrades);for(const [code,quantity] of Object.entries(shot.resources||{}))io.to(p.id).emit('v13:ammoStock',{code,quantity});
   io.to(p.id).emit('v13:ammoStock',{code,quantity:shot.stock});
   if(ball){const amount=(!techActive(p.technologies,'precision-targeter',Date.now())&&Math.random()<rocket.miss)?0:Math.round(rocket.damage*(p.boost?.damage||1)*shot.factor*(p.pilotBonus?.rocket||1)*(formationBonus(p.formation).rocket||1)*combatFactor(p,false));return ack({ok:true,damage:hitOrdnanceBall(p,ball,code,1,false,amount),stock:shot.stock,cooldown:cd});}
   if(players.get(p.id)!==p||p.deadUntil||combatGateBlocked(p)||p.zone!==zone||portalProtected(p)||!sameZone(p,n)||distance(p,n)>600||n.gateShielded||(pvp?!canPvp(p,n):npcs.get(n.id)!==n))return ack({ok:true,damage:0,stock:shot.stock,cooldown:cd});
   const amount=!techActive(p.technologies,'precision-targeter',Date.now())&&Math.random()<1-(1-rocket.miss)*(p.accuracyUntil>Date.now()?.6:1)*(1-(formationBonus(n.formation).evasion||0))*(1-(n.pilotBonus?.evasion||0))*(1+(p.pilotBonus?.rocketAccuracy||0))?0:Math.round(rocket.damage*(p.boost?.damage||1)*shot.factor*(p.pilotBonus?.rocket||1)*(formationBonus(p.formation).rocket||1)*combatFactor(p,pvp)*markFactor(p,n,Date.now())*(pvp?damageFactor(p.honor):1));
   io.to(zone).emit('laser',{x:p.x,y:p.y,tx:n.x,ty:n.y,kind:'rocket',ammo:code,count:1,launcher:false,fusion:p.pilotBonus?.rocketFusion===true,sourceId:p.id,targetId:n.id,ship:p.ship});
   if(amount&&!immune(n)){const before={hp:n.hp,shield:n.shield};damage(n,amount);laserDamage(p,n,actualLaserDamage(before,n),n.type==='boss'?100:64,'rocket',before);technologyLeech(p,n,before);finishCombat(p,n,pvp);}
   ack({ok:true,damage:immune(n)?0:amount,stock:shot.stock,cooldown:cd});
  }).catch(()=>ack({ok:false,error:'No se pudo confirmar el disparo'})).finally(()=>{p.upgradePending=false;pending.delete(job);});
 }

 io.on('connection',socket=>{socket.use((packet,next)=>{const p=players.get(socket.id);if(p?.recoveredRespawnId&&!['v223:respawnAck','gg:latency','join'].includes(packet[0])){const ack=packet.at(-1);if(typeof ack==='function')ack({ok:false,error:'Confirmando reaparición; reintenta'});return;}next();});socket.use((packet,next)=>{if(players.get(socket.id)?.invasionReturn&&!['v136:invasionCommand','v135:invasion','gg:latency','v16:kamikaze','v14:pet','select'].includes(packet[0])){const ack=packet.at(-1);if(typeof ack==='function')ack({ok:false,error:'Acción no disponible durante Invasión'});return;}const pilot=players.get(socket.id);if(pilot?.adminGateVisit&&!['admin:gateVisit','gg:latency','move','select','attack','v13:ammo','v14:pet','v16:kamikaze','v13:reload'].includes(packet[0])){const ack=packet.at(-1);if(typeof ack==='function')ack({ok:false,error:'Accion no disponible durante una visita administrativa'});return;}if(pilot?.ubaReturn&&!['v127:uba','v13:reload','gg:latency'].includes(packet[0])&&!(pilot.ubaReturn&&pilot.hp<=0&&ubaLobby.get(pilot.id)?.phase==='fight'&&packet[0]==='move')&&!(ubaPreparing(pilot)&&['move','select','v13:ammo','v19:formation','v235:cpuToggle'].includes(packet[0]))&&!(ubaFighting(pilot)&&['move','select','attack','v13:ammo','v18:ability','v18:cpu','v235:cpuToggle','v18:mine','v18:ordnance','v18:rocket','v110:emp','v19:formation','v19:technology','v14:pet','v16:kamikaze'].includes(packet[0]))){const ack=packet.at(-1);if(typeof ack==='function')ack({ok:false,error:'Acción no disponible durante UBA'});return;}next();});let budget=50,windowStart=Date.now(),joining=false;const allowed=()=>{const now=Date.now();if(now-windowStart>=1000){budget=50;windowStart=now;}return --budget>=0;};let lastLatencyProbe=0;socket.on('gg:latency',ack=>{const now=Date.now();if(typeof ack!=='function'||!players.has(socket.id)||now-lastLatencyProbe<2500||!allowed())return;lastLatencyProbe=now;ack({ok:true});});
 socket.on('join',(data,ack)=>{trackPending(pending,async()=>{if(typeof ack!=='function'||!allowed()||!socket.connected)return;if(closing)return ack({ok:false,code:'SERVER_UNAVAILABLE',error:'Servidor no disponible'});if(joining)return ack({ok:false,code:'ACCOUNT_BUSY',error:'Cuenta cargando. Reintenta.'});if(players.has(socket.id))return ack({ok:true,id:socket.id,world:WORLD,selection:players.get(socket.id).flightSelection,map:players.get(socket.id).zone});joining=true;let lease;try{const a=await accounts.authenticate(socket.handshake.headers);if(!socket.connected)return;if(!a)return ack({ok:false,code:'AUTH_REQUIRED',error:'Inicia sesión o regístrate primero'});if(closing)return ack({ok:false,code:'SERVER_UNAVAILABLE',error:'Servidor no disponible'});
// GG_RC1257_SINGLE_SESSION
const previous1257=active.get(a.id);

if(previous1257&&previous1257.id!==socket.id){
 const oldSocket=io.sockets.sockets.get(previous1257.id);

 if(oldSocket?.connected){
  oldSocket.emit('notice',
   'Tu sesion se ha cerrado porque has iniciado sesion desde otro dispositivo.');
  oldSocket.emit('gg:sessionReplaced');
  oldSocket.disconnect(true);
 }

 try{
  await previous1257.writes;
 }catch(error){
  return ack({
   ok:false,
   code:'ACCOUNT_BUSY',
   error:'Guardando la sesion anterior. Reintenta.'
  });
 }

 if(!socket.connected||closing)return;

 if(active.get(a.id)===previous1257){
  if(players.has(previous1257.id)){
   return ack({
    ok:false,
    code:'ACCOUNT_BUSY',
    error:'Cerrando la sesion anterior. Reintenta.'
   });
  }
  active.delete(a.id);
 }
}

const reservation=joinReservations.acquire(a.id,socket.id,active,players.size);if(!reservation.ok)return ack(reservation.code==='ACCOUNT_BUSY'?{ok:false,code:'ACCOUNT_BUSY',error:'Cuenta conectada, cargando o guardando. Reintenta.'}:{ok:false,code:'SERVER_FULL',error:'Servidor lleno (40 pilotos)'});lease=reservation.lease;await flushDeath(a.id);const ship=Object.hasOwn(SHIPS,a.ship)?a.ship:'scout',s=SHIPS[ship];const p={id:socket.id,accountId:a.id,goldNumber:a.gold_number,name:a.username,godAllowed:a.id==="d5930450-f8f9-4fbf-a8ab-d3c1dc71a460",godMode:false,oneShot:false,ship,maxHp:s.hp,maxShield:s.shield,speed:s.speed,damage:s.damage,credits:Number(a.credits),experience:Number(a.experience),level:Number(a.level),honor:Number(a.honor),lastShot:0,writes:Promise.resolve()};p.rawBoosters=await accounts.boosterRead(a.id);p.boost=boosterFactors(p.rawBoosters);const loadout=await accounts.combatLoadout?.(a.id);p.mineralUpgrades=(await accounts.upgradeStatus(a.id)).upgrades;p.technologies=(await accounts.assemblyStatus(a.id)).active;p.baseSpeed=s.speed;p.baseShield=s.shield;const loc=await accounts.location(a.id);if(!socket.connected||closing)return;const daily=await accounts.dailyClaim(a.id);p.credits=Number(daily.balance.credits);p.company=loc.company;p.companyChosen=loc.company_chosen;
 p.zone=Object.hasOwn(MAPS,loc.map)?loc.map:p.company+'-1';
 initMap(p.zone);
 if(!socket.connected||closing||active.has(a.id)||players.size>=40)return ack({ok:false,code:'SERVER_UNAVAILABLE',error:'Cuenta o servidor no disponible'});applyLoadout(p,loadout);if(!loadout){p.maxHp=Math.round(s.hp*p.boost.hp);p.baseShield=s.shield*p.boost.shield;applyMineralStats(p,p.mineralUpgrades);}spawnPlayer(p);const base=respawnDestination(p,'base');p.x=base.x;p.y=base.y;const recovered=accounts.respawnRecovery?await accounts.respawnRecovery(a.id):null;if(recovered&&Object.hasOwn(MAPS,recovered.destination.zone)){p.dest=null;applyRespawnVitals(p,recovered.response?.mode||'base');p.recoveredRespawnId=recovered.deathId;}else if(accounts.respawnDeathState){const death=await accounts.respawnDeathState(a.id);if(death&&Object.hasOwn(MAPS,death.destination.zone)){p.deathPersistence=death;p.deathRequestId=death.deathId;p.deathRecorded=true;p.zone=death.destination.zone;p.x=death.destination.x;p.y=death.destination.y;p.dest=null;p.hp=0;p.shield=0;p.deadUntil=Math.max(1,death.readyAt);initMap(p.zone);}}p.petTradeUntil=accounts.petTradeStatus?(await accounts.petTradeStatus(a.id)).until:0;const cooldowns=accounts.petCooldowns?await accounts.petCooldowns(a.id):{};p.kamiUntil=cooldowns.kamiReadyAt||0;
  await restoreCooldowns131(p);if(!socket.connected||closing||active.has(a.id)||players.size>=40)return ack({ok:false,code:'SERVER_UNAVAILABLE',error:'Cuenta o servidor no disponible'});
 /* RC05.6 - RECUPERAR POSICION */
 if(!p.deadUntil&&!p.recoveredRespawnId){
  if(restorePosition(p,loc,WORLD)){
   p.dest=null;
   console.info('[RC05.6] Posicion recuperada:',p.zone,Math.round(p.x),Math.round(p.y));
  }else{
   p.zone=p.company+'-1';
   initMap(p.zone);
   const home=homeBase(p.zone,WORLD.w,WORLD.h);
   p.x=home?.x??WORLD.w/2;
   p.y=home?.y??WORLD.h/2;
   p.dest=null;
  }
 }
 if(!p.deadUntil)startRespawnProtection(p);
 console.info('RC8485 session position:',p.zone,Math.round(p.x),Math.round(p.y),p.deadUntil?'pending death':p.recoveredRespawnId?'respawn receipt at base':'company base');active.set(a.id,p);joinReservations.release(lease);lease=null;players.set(socket.id,p);socket.join(p.zone);
 p.flightSelection={...a.flight_selection};
 p.ammo=p.flightSelection.ammo||p.ammo;
 p.autoRocket=p.flightSelection.rocket||p.autoRocket;
 p.autoShell=p.flightSelection.launcher||p.autoShell;
 ack({ok:true,id:socket.id,world:WORLD,map:p.zone,selection:p.flightSelection});if(p.recoveredRespawnId){const job=p.writes.catch(()=>{}).then(()=>accounts.saveLocation(p.accountId,p.company,p.zone,normalizePosition(p,WORLD)));p.writes=job;pending.add(job);job.then(()=>pending.delete(job),()=>pending.delete(job));io.to(p.id).emit('v222:respawnDone',{mode:recovered.response.mode,deathId:p.recoveredRespawnId,recovered:true});}if(p.rsbReadyAt>Date.now())io.to(p.id).emit('gg164:rsbCooldown',{
   readyAt:p.rsbReadyAt,
   remaining:p.rsbReadyAt-Date.now()
  });
  io.to(p.id).emit('v181:petTradeState',{until:p.petTradeUntil||0});io.to(p.id).emit('v184:petKami',{pending:false,readyAt:p.kamiUntil||0});io.to(p.id).emit('v189:petCooldowns',{comboReadyAt:cooldowns.comboReadyAt||0});refreshGalaxy(p).catch(()=>{});refreshPilotSummaries([p]).catch(()=>{});if(!daily.already)io.to(p.id).emit('notice','Recompensa diaria '+daily.day+'/28 acreditada');}catch(e){console.error('Join session:',e?.code||e?.name||'error',e?.message||'Error desconocido');ack({ok:false,code:'DB_UNAVAILABLE',error:'No se pudo cargar la sesión. Revisa la consola del servidor.'});}finally{joinReservations.release(lease);joining=false;}});});
 socket.on('gg:chat',async(data,ack)=>{
  if(typeof ack!=='function')return;
  const p=players.get(socket.id);
  const text=typeof data?.text==='string'?data.text.trim().replace(/\s+/g,' '):'';
  const channel=data?.channel;
  const sticker=data?.sticker;
  const hasSticker=sticker!==undefined;
  if(!p||closing||!allowed())return ack({error:'Chat no disponible'});
  if(!['global','es','company','clan','ship'].includes(channel) ||
     (hasSticker ? channel!=='ship'||text||!Number.isInteger(sticker)||sticker<0||sticker>=16 : !text||text.length>160))
   return ack({error:'Mensaje inválido'});
  if(channel==='ship'&&!p.godAllowed)return ack({error:'Opción reservada a la cuenta administradora'});
  const now=Date.now();
  if((p.chatAt||0)>now)return ack({error:'Espera un momento antes de enviar otro mensaje'});
  p.chatAt=now+1200;
  if(channel==='ship'){
   p.chatBubble={...(hasSticker?{sticker}:{text}),until:now+5000};
   return ack({ok:true});
  }
  try{
   let recipients=[...players.values()];
   if(channel==='company')recipients=recipients.filter(other=>other.company===p.company);
   if(channel==='clan'){
    const tags=await accounts.clanTags(recipients.map(other=>other.accountId));
    const byId=new Map(tags.map(row=>[row.account_id,row.tag]));
    const tag=byId.get(p.accountId);
    if(!tag)return ack({error:'Necesitas pertenecer a un clan'});
    recipients=recipients.filter(other=>byId.get(other.accountId)===tag);
   }
   if(players.get(p.id)!==p)return ack({error:'Chat no disponible'});
   const message={channel,text,name:p.flightSelection?.displayName||p.name};
   for(const other of recipients)if(players.get(other.id)===other)io.to(other.id).emit('gg:chat',message);
   ack({ok:true});
  }catch{ack({error:'No se pudo enviar el mensaje'});}
 });
 socket.on('gg:pilotIdentity',(data,ack)=>{
  const p=players.get(socket.id);
  if(!p||typeof ack!=='function'||!allowed())return;
  trackPending(pending,async()=>{
   try{
    if(data!=null){
     const displayName=typeof data.displayName==='string'?data.displayName.trim():null;
     const petName=typeof data.petName==='string'?data.petName.trim():null;
     const valid=name=>name!==null&&(!name||/^[\p{L}\p{N} _-]{2,18}$/u.test(name));
     if(!valid(displayName)||!valid(petName))return ack({error:'Usa de 2 a 18 letras, números, espacios o guiones.'});
     const job=p.writes.catch(()=>{}).then(async()=>{
      await accounts.savePilotIdentity(p.accountId,displayName,petName);
      Object.assign(p.flightSelection,{displayName,petName});
     });
     p.writes=job;
     await job;
    }
    const account=await accounts.readPilotIdentity(p.accountId);
    if(players.get(socket.id)!==p)return;
    ack({id:goldId(p.goldNumber),username:p.name,email:account?.email||'',rank:p.rank||1,
     displayName:p.flightSelection?.displayName||'',petName:p.flightSelection?.petName||''});
   }catch{ack({error:'No se pudo completar la operación del perfil.'});}
  });
 });
 socket.on('spaceball:selectBox',(id,ack)=>{
  const reply=typeof ack==='function'?ack:()=>{};
  const p=players.get(socket.id);
  if(p?.godMode)return reply({ok:false,error:'Desactiva el modo Dios para recoger premios de Spaceball'});
  if(!allowed()||!p||p.zone!=='4-4'||p.deadUntil||combatGateBlocked(p)||p.logoutSaving)return reply({ok:false,error:'No puedes recoger esta caja ahora'});
  if(!spaceballEnabled()||process.env.GG_SPACEBALL_CLAIMS_ENABLED!=='1'||!accounts.spaceballClaim)return reply({ok:false,error:'Los premios de Spaceball estan deshabilitados'});
  const b=typeof id==='string'&&spaceballGame?.boxes.get(id);
  if(!b||b.pending||b.expires<=Date.now())return reply({ok:false,error:'Esta caja ya no esta disponible'});
  p.spaceballBox=id;
  p.npcFollowManualUntil=Date.now()+1500;
  p.npcFollowTracking=false;
  p.dest={x:clamp(b.x,25,WORLD.w-25),y:clamp(b.y,25,WORLD.h-25)};
  reply({ok:true});
 });
 socket.on('move',data=>{const p=players.get(socket.id);if(!allowed()||!p||p.deadUntil||p.logoutSaving||(p.gatePending&&!p.portalJump239)||!validPoint(data))return;p.spaceballBox=null;p.moveSequence=Number.isSafeInteger(data.moveSequence)?data.moveSequence:undefined;p.npcFollowManualUntil=Date.now()+1500;p.npcFollowTracking=false;const scale=p.ubaReturn?.5:1;p.dest={x:clamp(data.x,25,WORLD.w*scale-25),y:clamp(data.y,25,WORLD.h*scale-25)};});socket.on('select',(target,ack)=>{const p=players.get(socket.id);try{if(!allowed()||!p||p.deadUntil||combatGateBlocked(p))return;if(iceTarget(target)){const u=iceUnit(target);p.target=iceEnabled()&&iceRun?.phase==='active'&&p.zone===iceRun.map&&u&&u.hp>0&&distance(p,u)<1800?target:null;p.attack=false;return;}if(hitacTarget(target)){const u=hitacUnit(target);p.target=hitacEnabled()&&hitacRun?.phase==='active'&&p.zone===hitacRun.map&&u&&u.hp>0&&distance(p,u)<1800?target:null;p.attack=false;return;}if(target===ballTarget){p.target=canShootBall(p)&&!spaceballGame.resetAt&&distance(p,spaceballGame.ball)<1800?ballTarget:null;p.attack=false;return;}if(isPetTarget(target)){p.target=enemyPet(p,target)?target:null;p.attack=false;return;}const n=npcs.get(target)||players.get(target);p.target=inspectTarget239(p,n)?n.id:null;p.attack=false;}finally{if(typeof ack==='function')ack({target:p?.target??null,attack:!!p?.attack});}});socket.on('attack',(on,ack)=>{const p=players.get(socket.id);try{if(!allowed()||!p||p.deadUntil||p.logoutSaving||combatGateBlocked(p)||typeof on!=='boolean')return;if(p.attack)p.lastAttackModeAt=Date.now();if(on)endRespawnProtection(p);if(on&&portalProtected(p)){p.attack=false;io.to(p.id).emit('notice','Zona de no ataque');return;}if(iceTarget(p.target)){p.attack=on&&icePilot(p)&&!!iceUnit(p.target);if(p.attack){p.protectedUntil=0;endRespawnProtection(p);breakCloak(p);}return;}if(hitacTarget(p.target)){p.attack=on&&hitacPilot(p)&&!!hitacUnit(p.target);if(p.attack){p.protectedUntil=0;endRespawnProtection(p);breakCloak(p);}return;}if(p.target===ballTarget){p.attack=on&&canShootBall(p)&&!spaceballGame.resetAt;if(p.attack){p.protectedUntil=0;endRespawnProtection(p);breakCloak(p);}return;}if(isPetTarget(p.target)){p.attack=on&&!!enemyPet(p,p.target);if(p.attack){p.protectedUntil=0;endRespawnProtection(p);breakCloak(p);}return;}const n=npcs.get(p.target)||players.get(p.target);p.attack=on&&!!n&&sameZone(p,n)&&!combatGateBlocked(p)&&(npcs.has(p.target)||canPvp(p,n));if(p.attack){p.protectedUntil=0;endRespawnProtection(p);breakCloak(p);}}finally{if(typeof ack==='function')ack({target:p?.target??null,attack:!!p?.attack});}});
 socket.on('gg149:follow',(enabled,ack)=>{if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);if(!p?.godAllowed||typeof enabled!=='boolean')return ack({ok:false,error:'Seguimiento reservado a pruebas'});p.npcFollow=enabled;p.npcFollowTracking=false;ack({ok:true,enabled:p.npcFollow});});
 socket.on('gg148:trace',(action,ack)=>{if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);if(!p?.godAllowed)return ack({ok:false,error:'Reservado a pruebas'});const now=Date.now();if(action==='start'){if(p.combatTrace&&now<p.combatTrace.end)return ack({ok:false,error:'Ya hay una prueba activa'});p.combatTrace=combatTrace148.start(now);return ack({ok:true});}if(action==='report'){const report=combatTrace148.report(p.combatTrace,now);return ack({ok:!!report,report});}ack({ok:false});});
 socket.on('gg164:rsbStatus',ack=>{if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);ack({remaining:Math.max(0,(p?.rsbReadyAt||0)-Date.now())});});
 socket.on('gold:petDesign',(choice,ack)=>{
  const p=players.get(socket.id);
  if(typeof ack!=='function'||!allowed()||!p)return;
  if(!['basic','classic','frost','inferno'].includes(choice))return ack({ok:false});
  const job=p.writes.catch(()=>{}).then(async()=>{
   await accounts.saveFlightSelection(p.accountId,'petDesign',choice);
   p.flightSelection.petDesign=choice;
  });
  p.writes=job;pending.add(job);
  job.then(()=>ack({ok:true}),error=>{log('save pet design',error);ack({ok:false});})
   .finally(()=>pending.delete(job));
 });
 socket.on('gold:gateEmblem',(choice,ack)=>{
  const p=players.get(socket.id);
  if(typeof ack!=='function'||!allowed()||!p)return;
  const rings=new Set(p.gateRings||[]);
  const six=['alpha','beta','gamma','delta','epsilon','zeta','kappa','lambda','hades']
   .filter(gate=>rings.has(gate)).length>=6;
  const unlocked=choice===''||(choice==='triangle'&&(six||p.godAllowed))||
   (choice==='crown'&&(rings.has('kronos')||p.godAllowed));
  if(!unlocked)return ack({ok:false,error:'Insignia bloqueada'});
  const job=p.writes.catch(()=>{}).then(async()=>{
   await accounts.saveFlightSelection(p.accountId,'gateEmblem',choice);
   p.flightSelection.gateEmblem=choice;
  });
  p.writes=job;pending.add(job);
  job.then(()=>{pending.delete(job);ack({ok:true});},error=>{
   pending.delete(job);log('save gate emblem',error);
   ack({ok:false,error:'No se pudo guardar la insignia'});
  });
 });
 socket.on('v13:ammo',code=>{const p=players.get(socket.id);if(allowed()&&p&&catalogV13.ammo.some(a=>a.id===code)){p.ammo=code;rememberSelection(p,'ammo',code);}});
 socket.on('v19:formation',(code,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);
  if(!p||p.deadUntil||p.gatePending||p.gateWaiting||p.upgradePending||p.shotPending||p.reloadPending||p.reloadRequested)return ack({ok:false,error:'Formación no disponible ahora'});
  p.upgradePending=true;const job=p.writes.catch(()=>{}).then(()=>accounts.selectFormation(p.accountId,code));p.writes=job;pending.add(job);
  job.then(r=>{if(players.get(p.id)!==p)return;p.formationReadyAt=r.readyAt;applyFormation(p,r.active);ack({ok:true,...r});io.to(p.id).emit('notice','Formación: '+(formationDef(p.formation)?.name||'Normal'));}).catch(e=>ack({ok:false,error:e.status?e.message:'No se pudo cambiar formación'})).finally(()=>{p.upgradePending=false;pending.delete(job);});
 });
 socket.on('v19:technology',(code,ack)=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id);if(!p||!Object.hasOwn(TECH,code))return ack({ok:false,error:'Tecnología no disponible'});
  manualCombat.enqueue(p,'tech:'+code,ack,ack=>{
  p.upgradePending=true;const job=p.writes.catch(()=>{}).then(()=>accounts.activateTechnology(p.accountId,code));p.writes=job;pending.add(job);
  job.then(r=>{if(players.get(p.id)!==p)return ack({ok:false,error:'Sesión desconectada'});p.technologies=r.active;
   if(code==='backup-shields'&&!p.deadUntil)heal(p,'shield',75000);
   if(!p.deadUntil)io.to(p.cloaked?p.id:zoneOf(p)).emit('gg153:techFx',{code,id:p.id,x:p.x,y:p.y});
   io.to(p.id).emit('v13:ammoStock',{code,quantity:r.stock});ack({ok:true,...r});io.to(p.id).emit('notice',TECH[code].name+' activada');
  }).catch(e=>ack({ok:false,error:e.status?e.message:'No se pudo activar tecnología'})).finally(()=>{p.upgradePending=false;pending.delete(job);});
  });
 });
 socket.on('v18:advancedJump',(destination,ack)=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id),now=Date.now();
  if(!p||closing||!p.cpus?.includes('AJP-01')||p.gate||p.gatePending||p.deadUntil||p.logoutSaving||p.ubaReturn||p.invasionReturn||p.upgradePending||p.shotPending||p.reloadPending||!outOfCombat161(p,now,5000))return ack({ok:false,error:'Equipa AJP-01 y espera a estar fuera de combate'});
  if(p.ajpPreparing)return ack({ok:false,error:'Ya hay un salto en preparación'});
  const readyAt=ajpCooldowns.get(p.accountId)||0;if(readyAt>now)return ack({ok:false,error:'AJP-01 en enfriamiento: '+Math.ceil((readyAt-now)/1000)+' s'});
  if(invasionZone(destination)||invasionZone(p.zone)||typeof destination!=='string'||!Object.hasOwn(MAPS,destination)||destination===p.zone||/^5-|^B-L/.test(destination)||/^5-|^B-L/.test(p.zone))return ack({ok:false,error:'Mapa no permitido para AJP'});
  const incomingRoutes=Object.keys(MAPS).flatMap(map=>portals(map,WORLD.w,WORLD.h)).filter(r=>r.to===destination);
  const level=incomingRoutes.length?Math.min(...incomingRoutes.map(r=>requiredLevel(r,p.company))):1;
  if(p.level<level)return ack({ok:false,error:'Necesitas nivel '+level});
  const origin=p.zone,config=p.activeConfig,charge={destination,endsAt:now+AJP_CHARGE_MS};p.ajpPreparing=charge;p.dest=null;
  io.to(p.id).emit('notice','AJP-01: preparando salto a '+destination+' · 10 s');
  later(()=>{
  if(p.ajpPreparing!==charge)return;p.ajpPreparing=null;
  if(closing||players.get(p.id)!==p)return;
  if(!p.cpus?.includes('AJP-01')||p.zone!==origin||p.activeConfig!==config||p.gate||p.gatePending||p.deadUntil||p.logoutSaving||p.ubaReturn||p.invasionReturn||p.upgradePending||p.shotPending||p.reloadPending||p.attack||p.hp<=0||Math.max(p.lastHit||0,p.lastShot||0,p.lastRocket||0,p.lastRocketShot||0)>=now||p.level<level)return ack({ok:false,error:'Salto cancelado: combate, cambio de configuración o estado no válido'});
  // AJP arrival is server-selected inside the destination map, not at a portal.
  const arrival={x:Math.round(500+Math.random()*(WORLD.w-1000)),y:Math.round(500+Math.random()*(WORLD.h-1000))};
  p.gatePending=true;p.dest=null;p.attack=false;
  const job=p.writes.catch(()=>{}).then(()=>accounts.useCpu(p.accountId,'AJP-01',destination,{...arrival,angle:p.angle,dest:null}));p.writes=job;pending.add(job);
  job.then(remaining=>{const until=Date.now()+AJP_COOLDOWN_MS;ajpCooldowns.set(p.accountId,until);
  saveCooldown131(p,'ajp',until);later(()=>{if(ajpCooldowns.get(p.accountId)===until)ajpCooldowns.delete(p.accountId);},AJP_COOLDOWN_MS);if(players.get(p.id)!==p)return;changeMap(p,destination,arrival);p.protectedUntil=Date.now()+3000;missionEvent(p,'map',destination);io.to(p.id).emit('v13:ammoStock',{code:'jump-voucher',quantity:remaining['jump-voucher']});ack({ok:true,map:destination,cooldownMs:AJP_COOLDOWN_MS});}).catch(e=>ack({ok:false,error:e.status?e.message:'No se pudo guardar el salto'})).finally(()=>{p.gatePending=false;pending.delete(job);});
  },AJP_CHARGE_MS);
 });
 socket.on('v235:cpuToggle',(data,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);
  if(!p||p.deadUntil||p.gatePending||p.gateWaiting)return ack({ok:false,error:'CPU no disponible ahora'});
  if(!setCpu(p,data?.code,data?.enabled))return ack({ok:false,error:'CPU no equipado o no conmutable'});
  if(data.code==='NC-RRB')p.repairOn=false;
  ack({ok:true,cpuStates:cpuState(p)});
 });
 socket.on('v18:cpu',(code,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);
  if(!['repair','ISH-01','SMB-01','CLO4K-CPU','CLO4K-XL-CPU'].includes(code))return ack({ok:false,error:'CPU desconocido'});
  manualCombat.enqueue(p,'cpu:'+code,ack,ack=>{const now=Date.now();
  if(!p||p.deadUntil||p.gatePending||p.gateWaiting||p.upgradePending||p.shotPending||p.reloadPending)return ack({ok:false,error:'CPU no disponible ahora'});
  if(code==='repair'){if(!p.robot)return ack({ok:false,error:'Equipa un robot primero'});if(cpuEnabled(p,'NC-RRB'))return ack({ok:false,error:'Reparación automática activa. Desactiva NC-RRB para usar el modo manual'});p.repairOn=!p.repairOn;return ack({ok:true,repairOn:p.repairOn});}
  if(!p.cpus?.includes(code)||!['ISH-01','SMB-01','CLO4K-CPU','CLO4K-XL-CPU'].includes(code))return ack({ok:false,error:'Equipa el CPU en el hangar'});
  const mineBased=['ISH-01','SMB-01'].includes(code),zone=p.zone;
  if(mineBased&&now<(p.specialReady?.[code]||0))return ack({ok:false,error:code+' en recarga: '+Math.ceil((p.specialReady[code]-now)/1000)+' s'});
  if(code==='SMB-01'&&safeZone(p))return ack({ok:false,error:'No disponible en zona segura'});
  if(!mineBased&&p.cloaked)return ack({ok:false,error:'El camuflaje ya esta activo'});
  if(!mineBased&&now<(p.cloakReadyAt||0))return ack({ok:false,error:'Camuflaje en recarga: '+Math.ceil((p.cloakReadyAt-now)/1000)+' s',readyAt:p.cloakReadyAt});
  if(!mineBased&&abilityActive(p,'ultimate-cloak',now))return ack({ok:false,error:'Ya estás camuflado'});
  p.upgradePending=true;const job=p.writes.catch(()=>{}).then(()=>accounts.useCpu(p.accountId,code));p.writes=job;pending.add(job);
  job.then(remaining=>{
   if(!mineBased){p.reloadRequested=true;io.to(p.id).emit('v13:cloakInventory');}
   if(mineBased){
   (p.specialReady??={})[code]=Date.now()+(cpuEnabled(p,'MIN-T02')?30000:60000);
   saveCooldown131(p,'special:'+code,p.specialReady[code]);
  }
   if(players.get(p.id)!==p||p.deadUntil||p.zone!==zone||(code==='SMB-01'&&portalProtected(p)))return ack({ok:true,remaining});
   if(code==='ISH-01'){p.ishUntil=Date.now()+3000;io.to(zone).emit('gg143:shieldStart',{id:p.id,x:p.x,y:p.y});}
   else if(code==='SMB-01'){endRespawnProtection(p);breakCloak(p);const spec=MINES.find(x=>x.id==='ACM-01');for(const n of [...npcs.values(),...players.values()])if(n!==p&&sameZone(p,n)&&distance(p,n)<=250&&n.hp>0&&!n.deadUntil&&!immune(n)&&!n.gateShielded&&(npcs.has(n.id)||canPvp(p,n,true))){const before={hp:n.hp,shield:n.shield};Object.assign(n,mineImpact(n,spec,Date.now()));recordTitanDamage(p,n,actualLaserDamage(before,n));combatHit8497(n,actualLaserDamage(before,n),Math.max(0,before.shield-n.shield));n.lastHit=Date.now();if(n.hp<=0)finishCombat(p,n,players.get(n.id)===n);}io.to(zone).emit('v18:mineBlast',{x:p.x,y:p.y,radius:250,code});}
   else{p.cloaked=true;p.cloakReadyAt=Date.now()+20000;
  saveCooldown131(p,'cloakReadyAt',p.cloakReadyAt);p.attack=false;}
   for(const [code,quantity] of Object.entries(remaining))io.to(p.id).emit('v13:ammoStock',{code,quantity});
   ack({ok:true,remaining,readyAt:mineBased?p.specialReady?.[code]||0:p.cloakReadyAt});io.to(p.id).emit('notice',code+' activado');
  }).catch(e=>ack({ok:false,error:e.status?e.message:'No se pudo activar CPU'})).finally(()=>{p.upgradePending=false;pending.delete(job);});
  });
 });
 socket.on('v18:ability',(code,ack)=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id),now=Date.now();
  if(!p||p.deadUntil||p.gatePending||p.gateWaiting||p.hp<=0)return ack({ok:false,error:'Habilidad no disponible ahora'});
  const target=npcs.get(p.target)||players.get(p.target);
  try{
   if(['draw-fire','jam','mark','weaken','singularity','singularity-ii'].includes(code)&&safeZone(p))throw Error('No disponible en zona segura');
   if(code==='protect'&&!groupMates(p,700).length)throw Error('Necesitas un compañero de grupo a 700 unidades');
   if(code==='mark'&&(!p.group||!target||!sameZone(p,target)||target.gateShielded||distance(p,target)>1500||(players.has(target.id)&&!canPvp(p,target))))throw Error('Selecciona un enemigo y pertenece a un grupo');
   if(['weaken','singularity','singularity-ii'].includes(code)&&(!target||!sameZone(p,target)||target.gateShielded||target.godMode||distance(p,target)>600||(players.has(target.id)&&!canPvp(p,target))))throw Error('Selecciona un enemigo válido a menos de 600 unidades');
   const extra=code==='singularity-ii'?require('./abilities-v18').singularityIIStart(p,target,now,zoneOf(p)):code==='singularity'?{target:target?.id,next:now+1000,ticks:0}:code==='repair-pod'?{x:p.x,y:p.y,zone:p.zone}:['repair-hp','repair-shield','mark','weaken'].includes(code)?{target:target?.id}:{};const a=activateAbility(p,code,now,extra);
  saveCooldown131(p,'ability:'+code,a.readyAt);
   if(code==='jam'){for(const q of players.values())if(q!==p&&sameZone(p,q)&&distance(p,q)<=1000&&canPvp(p,q)&&!q.godMode){q.jamUntil=Math.max(q.jamUntil||0,now+8000);/*RC104-JAM-BEGIN*/require('./abilities-v18').cancelSingularityII(q,'jamx');/*RC104-JAM-END*/}}
   if(code==='mark'){target.markUntil=now+15000;target.markGroup=p.group;}
   if(code==='weaken')target.weakenUntil=now+15000;
   if(code==='nano-repair'){heal(p,'hp',p.maxHp*.35);a.healed=[];for(const q of groupMates(p,Infinity)){const before=q.hp;heal(q,'hp',q.maxHp*.15);if(q.hp>before)a.healed.push(q.id);}}
   if(code==='fortify')p.dest=null;
   if(code==='ultimate-cloak'){p.attack=false;p.target=null;for(const q of players.values())if(q.target===p.id){q.target=null;q.attack=false;}for(const n of npcs.values())if(n.target===p.id)n.target=null;}
   ack({ok:true,ability:a});io.to(p.id).emit('notice',abilityDefinitions(p).find(x=>x.id===code).name+' activada');
  }catch(e){ack({ok:false,error:e.message});}
 });
 socket.on('v18:mine',(code,ack)=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id),spec=MINES.find(m=>m.id===code);
  if(!p||!spec||p.deadUntil||p.gatePending||p.gateWaiting||p.upgradePending||p.shotPending||safeZone(p))return ack({ok:false,error:'No puedes poner una mina aquí'});
  
  if(Date.now()<(p.mineUntil||0))return ack({ok:false,error:'Minas en recarga'});
  const zone=p.zone,pos={x:clamp(p.x-Math.cos(p.angle)*65,25,WORLD.w-25),y:clamp(p.y-Math.sin(p.angle)*65,25,WORLD.h-25)};
  p.upgradePending=true;const job=p.writes.catch(()=>{}).then(()=>accounts.consumeOrdnance(p.accountId,code,1));p.writes=job;pending.add(job);
  job.then(stock=>{
   if(stock===null)return ack({ok:false,error:'No tienes '+code});
   const cd=cpuEnabled(p,'MIN-T02')?MR.cooldownMs/2:MR.cooldownMs;p.mineUntil=Date.now()+cd;
  saveCooldown131(p,'mineUntil',p.mineUntil);endRespawnProtection(p);breakCloak(p);io.to(p.id).emit('v13:ammoStock',{code,quantity:stock});
   if(players.get(p.id)===p&&!p.deadUntil&&!p.gatePending&&p.zone===zone){const m=spawnMine(zone,pos,code,p.id);m.multiplier=(formationBonus(p.formation).mine||1)*(p.pilotBonus?.mine||1);m.radius=MR.blastRadius*(p.pilotBonus?.mineRadius||1);}
   ack({ok:true,stock,cooldown:cd});
  }).catch(()=>ack({ok:false,error:'No se pudo colocar la mina'})).finally(()=>{p.upgradePending=false;pending.delete(job);});
 });
 socket.on('v120:cbsSell',(data,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);
  if(process.env.GG_CBS_COMBAT_ENABLED!=='1'||!p||p.deadUntil||p.gate||p.gatePending||p.cbsBusy)return ack({ok:false,error:'Comercio CBS no disponible'});
  p.cbsBusy=true;const zone=p.zone,request={action:'cbs-sell',code:data?.code,quantity:data?.quantity,asteroidId:data?.asteroidId,requestId:data?.requestId};
  const job=p.writes.catch(()=>{}).then(()=>{
   if(players.get(p.id)!==p||p.deadUntil||p.zone!==zone||p.gatePending||p.gate)throw Object.assign(Error('Comercio no disponible'),{status:400});
   return accounts.stationMineralSale(p.accountId,request,{zone:p.zone,x:p.x,y:p.y});
  });p.writes=job;pending.add(job);
  job.then(r=>{p.credits=Number(r.balance.credits);ack({ok:true,...r});}).catch(e=>ack({ok:false,error:e.status?e.message:'No se pudo vender el mineral'})).finally(()=>{p.cbsBusy=false;pending.delete(job);});
 });
  socket.on('v136:invasionCommand',(data,ack)=>{if(typeof ack==='function')ack({ok:false,error:'Usa los controles normales del juego'});});
  socket.on('v135:invasion',(data,ack)=>{if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);if(!p)return ack({ok:false,error:'Conectate primero'});if(data?.action==='join')return invasionJump(p,ack);if(data?.action==='leave')leaveInvasion(p);else if(data?.action!=='status')return ack({ok:false,error:'Accion invalida'});ack({ok:true,...invasionView(p)});});
 socket.on('v127:uba',(data,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);
  if(!p)return ack({ok:false,error:'Conéctate primero'});
  if(process.env.GG_UBA_LOBBY_ENABLED!=='1')return ack({ok:false,error:'Sala UBA en pruebas'});
  try{if(data?.action==='leave'){leaveUBA(p.id,true);return ack({ok:true,...ubaView(p.id)});}
   if(data?.action==='status')return ack({ok:true,...ubaView(p.id)});
   if(!ubaEligible(p))throw Error('Nivel '+ubaRules.minLevel+' y nave disponible requeridos');
   if(data?.action==='join'){if(liveUBA()&&!p.ubaReturn&&(!MAPS[p.zone]||!safeZone(p)||p.attack))throw Error('Entra desde cualquier zona segura, sin atacar');const m=ubaLobby.enqueue(p,Date.now(),data.mode??1);notifyUBA(m);notifyUBAQueue();return ack({ok:true,...ubaView(p.id)});}
   if(data?.action==='accept'){const m=ubaLobby.get(p.id);if(!m||m.id!==data.matchId||m.players.some(id=>!ubaEligible(players.get(id))))throw Error('Oferta no disponible');if(liveUBA()&&m.players.some(id=>{const q=players.get(id);return !q.ubaReturn&&(!MAPS[q.zone]||!safeZone(q)||q.attack);}))throw Error('Ambos pilotos deben estar en una zona segura y sin atacar');acceptUBA(m,p.id);if(liveUBA()&&m.phase==='countdown'){try{enterUBA(m);}catch(error){leaveUBA(p.id);throw error;}}notifyUBA(m);return ack({ok:true,...ubaView(p.id)});}
   throw Error('Acción inválida');
  }catch(e){ack({ok:false,error:e.message});}
 });
 socket.on('v116:cbsShot',(data,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id),now=Date.now();
  if(process.env.GG_CBS_COMBAT_ENABLED!=='1')return ack({ok:false,error:'Combate CBS en pruebas'});
  if(!p||p.deadUntil||p.gate||p.gatePending||p.shotPending||p.upgradePending||p.reloadPending||p.reloadRequested||p.cbsBusy||p.godMode||safeZone(p)||!p.v13||!p.lasers)return ack({ok:false,error:'Arma no disponible'});
  const ammo=catalogV13.ammo.find(a=>a.id===p.ammo);
  if(!ammo||ammo.shieldOnly||!laserReady164(p,now,ammo.intervalMs||1000,ammo.id))return ack({ok:false,error:'Espera la recarga o cambia munición'});
  const asteroidId=data?.asteroidId,slot=data?.slot;
  if(typeof asteroidId!=='string'||!Number.isInteger(slot)||slot<0||slot>9)return ack({ok:false,error:'Objetivo inválido'});
  const a=require('./stations-v113').ASTEROIDS.find(x=>x.id===asteroidId);
  if(!a||p.zone!==a.map||distance(p,a)>600)return ack({ok:false,error:'Acércate a la estación'});
  const count=p.lasers,code=ammo.id,damage=Math.max(1,Math.round(p.damage*(p.boost?.damage||1)*combatFactor(p,true)*ammo.multiplier));
  const requestId=crypto.randomUUID();
  markLaser164(p,now,ammo.id);p.shotPending=true;p.cbsBusy=true;p.attack=false;p.target=null;p.protectedUntil=0;endRespawnProtection(p);breakCloak(p);
  const job=p.writes.catch(()=>{}).then(()=>{
   if(players.get(p.id)!==p||p.deadUntil||portalProtected(p)||p.zone!==a.map||distance(p,a)>600)throw Object.assign(Error('Fuera de alcance'),{status:400});
   return accounts.stationHit(p.accountId,{asteroidId,slot,damage,requestId},{x:p.x,y:p.y,zone:p.zone},{code,count});
  });p.writes=job;pending.add(job);
  job.then(r=>{io.to(p.id).emit('v13:ammoStock',{code,quantity:r.stock});if(players.get(p.id)===p){p.angle=Math.atan2(a.y-p.y,a.x-p.x);laser(p,a,code);}ack({ok:true,...r});}).catch(e=>ack({ok:false,error:e.status?e.message:'No se pudo guardar el disparo'})).finally(()=>{p.shotPending=false;p.cbsBusy=false;pending.delete(job);});
 });
 socket.on('v115:cbs',(data,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);
  if(!p||p.deadUntil||p.gatePending||p.gate||p.cbsBusy)return ack({ok:false,error:'Estación no disponible'});
  if(!['build','lower','emergency'].includes(data?.action))return ack({ok:false,error:'Acción inválida'});
  if(data.action==='emergency'?process.env.GG_CBS_COMBAT_ENABLED!=='1':process.env.GG_CBS_BUILD_ENABLED!=='1')return ack({ok:false,error:'Función CBS en pruebas'});
  p.cbsBusy=true;const position={x:p.x,y:p.y,zone:p.zone};
  const job=p.writes.catch(()=>{}).then(()=>accounts[data.action==='build'?'stationBuild':data.action==='emergency'?'stationEmergency':'stationLower'](p.accountId,data,position));p.writes=job;pending.add(job);
  job.then(r=>ack({ok:true,...r})).catch(e=>ack({ok:false,error:e.status?e.message:'No se pudo guardar la estación'})).finally(()=>{p.cbsBusy=false;pending.delete(job);});
 });
 socket.on('v114:bid',(data,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);if(!p||p.auctionBusy||p.deadUntil)return ack({ok:false,error:'Subasta no disponible'});
  p.auctionBusy=true;const job=p.writes.catch(()=>{}).then(()=>accounts.auctionBid(p.accountId,data));p.writes=job;pending.add(job);
  job.then(r=>{p.credits=r.credits;ack({ok:true,...r});}).catch(e=>ack({ok:false,error:e.status?e.message:'No se pudo confirmar puja'})).finally(()=>{p.auctionBusy=false;pending.delete(job);});
 });
 socket.on('v112:booster',(data,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);
  if(!p||p.deadUntil||p.gatePending||p.boosterBusy)return ack({ok:false,retryable:true,error:'Booster no disponible; reintenta la misma solicitud'});
  if(data?.expectedAccountId!==p.accountId)return ack({ok:false,status:409,error:'La solicitud corresponde a otra cuenta o versión anterior. Actualiza el juego.'});
  p.boosterBusy=true;const job=p.writes.catch(()=>{}).then(()=>accounts.boosterAction(p.accountId,data)).then(()=>accounts.boosterStatus(p.accountId));p.writes=job;pending.add(job);
  job.then(r=>{if(players.get(p.id)===p){p.rawBoosters=r.active;updateBoosters(p);}ack({ok:true,...r});}).catch(e=>ack({ok:false,status:e.status||503,retryable:!e.status||e.status>=500,error:e.status?e.message:'No se pudo confirmar booster; reintenta la misma solicitud'})).finally(()=>{p.boosterBusy=false;pending.delete(job);});
 });
 socket.on('v110:emp',ack=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id);
  manualCombat.enqueue(p,'emp',ack,ack=>{const now=Date.now();
  if(!p||p.deadUntil||p.gatePending||p.gateWaiting||p.upgradePending||p.shotPending||p.reloadPending||portalProtected(p))return ack({ok:false,error:'EMP no disponible'});
  if(now<(p.empUntil||0))return ack({ok:false,error:'EMP en recarga'});
  p.upgradePending=true;const zone=p.zone;
  const job=p.writes.catch(()=>{}).then(()=>accounts.consumeAmmo(p.accountId,'EMP',1));p.writes=job;pending.add(job);
  job.then(stock=>{
   if(stock===null)return ack({ok:false,error:'Necesitas un EMP-01'});
   p.empUntil=Date.now()+35000;
  saveCooldown131(p,'empUntil',p.empUntil);
   if(players.get(p.id)===p&&!p.deadUntil&&!p.gatePending&&p.zone===zone&&!portalProtected(p)){
    if(p.freezeUntil>Date.now())io.to(zoneOf(p)).emit('gg8500:freeze',{id:p.id,player:true,until:0,map:p.ubaReturn?'UBA':MAPS[zoneOf(p)]?zoneOf(p):null});p.slowUntil=p.freezeUntil=p.accuracyUntil=p.mineSlowUntil=0;
        combatEffectRC04(p,'CLEAR',true,Date.now(),p);
    const t=Date.now(),arcs=[];p.empLockUntil=t+5000;p.empBlockedIds=new Set();for(const q of players.values()){if(q===p||q.deadUntil||!sameZone(p,q)||p.ubaReturn&&!ubaOpponents(p,q))continue;const inRange=distance(p,q)<=500;if(inRange&&(q.cloaked||abilityActive(q,'ultimate-cloak',t)))breakCloak(q);if(!canPvp(q,p,true))continue;if(q.target!==p.id&&p.target!==q.id&&!inRange)continue;p.empBlockedIds.add(q.id);/*RC104-EMP-BEGIN*/if(q.abilities?.['singularity-ii']?.target===p.id)require('./abilities-v18').cancelSingularityII(q,'emp-01');/*RC104-EMP-END*/if(q.target===p.id){q.target=null;q.attack=false;io.to(q.id).emit('gg143:empUnlock',{id:p.id});}if(arcs.length<12)arcs.push({x:q.x,y:q.y,id:q.id});}for(const n of npcs.values())if(sameZone(p,n)&&distance(p,n)<=500){n.target=null;n.empUntil=t+5000;if(arcs.length<12)arcs.push({x:n.x,y:n.y,id:n.id});}
    io.to(zone).emit('v18:mineBlast',{x:p.x,y:p.y,radius:500,code:'EMP-01',arcs});
    io.to(p.id).emit('v13:ammoStock',{code:'EMP',quantity:stock});
    io.to(p.id).emit('notice','EMP-01 activado · 35 s de recarga');
   }
   ack({ok:true,stock,cooldown:35000});
  }).catch(()=>ack({ok:false,error:'No se pudo confirmar EMP'})).finally(()=>{p.upgradePending=false;pending.delete(job);});
  });
 });
 socket.on('v222:logout',(action,ack)=>{if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id),now=Date.now();if(!p)return ack({ok:false,error:'Piloto no disponible'});if(action==='cancel'){p.logoutRequest=null;return ack({ok:true,cancelled:true});}if(action!=='start'||logoutBlocked(p,now))return ack({ok:false,error:'Detén el movimiento y combate; no puedes salir desde este sector'});if(!p.logoutRequest)p.logoutRequest={until:now+logoutDelay(Number(p.rawBoosters?.PREMIUM||0)>now),zone:p.zone,x:p.x,y:p.y,lastHit:p.lastHit};ack({ok:true,until:p.logoutRequest.until});});
 socket.on('v223:respawnAck',deathId=>{const p=players.get(socket.id);if(!allowed()||!p||!accounts.respawnAcknowledge||p.recoveredRespawnId!==deathId||p.respawnAckPending)return;p.respawnAckPending=true;const job=p.writes.catch(()=>{}).then(()=>accounts.respawnAcknowledge(p.accountId,deathId));p.writes=job;pending.add(job);job.then(()=>{if(p.recoveredRespawnId===deathId){p.recoveredRespawnId=null;io.to(p.id).emit('v223:respawnAcknowledged',{deathId});}},()=>{}).finally(()=>{p.respawnAckPending=false;pending.delete(job);});});
 socket.on('v222:respawn',(data,ack)=>{if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id),mode=data?.mode;if(!p||invasionZone(p.zone)||!p.deadUntil||p.gate||p.gatePending||p.ubaReturn||p.invasionReturn||!p.respawnChoiceUntil||Date.now()<p.deadUntil||data?.deathId!==p.deathRequestId||!['base','portal','position'].includes(mode))return ack({ok:false,error:'Reaparición no disponible'});if(p.respawnPending)return ack({ok:false,retrySame:true,error:'Reaparición en proceso'});if(mode==='portal'&&!portals(p.zone,WORLD.w,WORLD.h).length)return ack({ok:false,error:'No hay portales disponibles'});if(p.respawnAttempt&&p.respawnAttempt!==mode)return ack({ok:false,error:'Confirma primero la opción anterior'});if(mode==='base'&&!p.respawnAttempt&&!p.deathPersistence){finishRespawn(p,mode);return ack({ok:true});}requestRepair(p,mode,ack);});
 function rememberSelection(p,key,code){
  p.flightSelection??={};
  if(p.flightSelection[key]===code)return;
  p.flightSelection[key]=code;
  const job=p.writes.catch(()=>{}).then(()=>accounts.saveFlightSelection?.(p.accountId,key,code));
  p.writes=job;pending.add(job);
  job.then(()=>pending.delete(job),()=>{pending.delete(job);if(p.flightSelection[key]===code)delete p.flightSelection[key];io.to(p.id).emit('notice','No se pudo guardar la selección de munición');});
 }
 socket.on('gg:selectMissile',code=>{
  const p=players.get(socket.id);
  if(!p||!allowed())return;
  if(catalogV13.rockets.some(x=>x.id===code)){p.autoRocket=code;rememberSelection(p,'rocket',code);}
  else if(catalogV13.launcherAmmo.some(x=>x.id===code)){p.autoShell=code;rememberSelection(p,'launcher',code);}else if(catalogV13.specialRockets.some(x=>x.id===code))rememberSelection(p,'special',code);
 });
 socket.on('v18:ordnance',(code,ack)=>{if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);if(p&&catalogV13.launcherAmmo.some(x=>x.id===code))p.autoShell=code;if(!catalogV13.launcherAmmo.some(x=>x.id===code)&&!catalogV13.specialRockets.some(x=>x.id===code))return ack({ok:false,error:'Arma desconocida'});manualCombat.enqueue(p,'ordnance',ack,done=>shootOrdnance(p,code,done),true);});
 socket.on('v18:rocket',(code,ack)=>{if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);if(!catalogV13.rockets.some(x=>x.id===code))return ack({ok:false,error:'Cohete desconocido'});if(p)p.autoRocket=code;manualCombat.enqueue(p,'rocket',ack,done=>shootRocket(p,code,done),true);});
 socket.on('v13:reload',()=>{const p=players.get(socket.id);if(!allowed()||!p)return;
  p.reloadRequested=true;io.to(p.id).emit('notice','Equipamiento guardado. Activando configuración…');});

 socket.on('v18:upgrade',async(data,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);if(!p||p.deadUntil||p.gatePending||p.upgradePending||p.shotPending)return ack({ok:false,error:'Espera a que termine la acción actual'});
  p.upgradePending=true;const job=p.writes.catch(()=>{}).then(()=>accounts.chargeMineral(p.accountId,data));p.writes=job;pending.add(job);
  try{const r=await job;if(players.get(p.id)!==p)return;applyMineralStats(p,r.upgrades);p.nextGeneratorRound=Date.now()+10000;ack({ok:true,...r});}
  catch(e){ack({ok:false,error:e.status?e.message:'No se pudo cargar el mineral'});}finally{p.upgradePending=false;pending.delete(job);}
 });
 socket.on('admin:gateVisit',(request,ack)=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id);
  if(!p?.godAllowed)return ack({ok:false,error:'Acceso reservado'});
  const available=host=>host!==p&&host.gate&&!host.deadUntil&&
   (host.zone.startsWith('gate:')||host.zone.startsWith('hades:'));
  if(request?.action==='list')return ack({ok:true,visiting:!!p.adminGateVisit,
   gates:[...players.values()].filter(available).map(host=>({id:host.id,name:host.name,gate:host.gate.gate,wave:host.gate.wave+1}))});
  if(request?.action==='leave'){
   leaveAdminGate(p);
   return ack({ok:true});
  }
  const host=players.get(request?.id);
  if(request?.action!=='visit'||!host||!available(host)){
   return ack({ok:false,error:'El piloto ya no esta en esa puerta. Actualiza la lista.'});
  }
  if(p.adminGateVisit||p.deadUntil||p.gate||p.gatePending||p.hadesPending||
   p.ubaReturn||p.invasionReturn||p.portalJump239||p.logoutSaving||!MAPS[p.zone]){
   return ack({ok:false,error:'Vuelve a un mapa normal antes de visitar la puerta.'});
  }
  p.adminGateVisit={origin:{zone:p.zone,x:p.x,y:p.y},hostId:host.id,gateCode:host.gate.gate};
  endRespawnProtection(p);breakCloak(p);
  changeMap(p,host.zone,host);
  ack({ok:true,gate:host.gate.gate});
 });
 socket.on('admin:mapList',ack=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id);if(!p?.godAllowed)return ack({ok:false,error:'Acceso reservado'});
  ack({ok:true,maps:require('./admin-map-jump').mapList(),current:p.zone});
 });
 socket.on('admin:mapJump',(destination,ack)=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id),error=invasionZone(destination)||invasionZone(p?.zone)?'Mapa de invasion reservado':require('./admin-map-jump').validateAdminJump(p,destination);
  if(error||closing)return ack({ok:false,error:error||'Servidor cerrando'});
  const arrival=mapJumpArrival(p.zone,destination,p,WORLD.w,WORLD.h);if(!arrival)return ack({ok:false,error:'Destino no disponible'});
  p.gatePending=true;p.attack=false;p.dest=null;p.target=null;
  const job=p.writes.catch(()=>{}).then(()=>accounts.saveLocation(p.accountId,p.company,destination,{...arrival,angle:p.angle,dest:null}));p.writes=job;pending.add(job);
  job.then(()=>{if(players.get(p.id)!==p)return;changeMap(p,destination,arrival);p.protectedUntil=Date.now()+3000;ack({ok:true,map:p.zone});}).catch(()=>ack({ok:false,error:'No se pudo guardar el salto'})).finally(()=>{p.gatePending=false;pending.delete(job);});
 });
 socket.on('admin:oneShot',(enabled,ack)=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id);
  if(!p?.godAllowed||typeof enabled!=='boolean')return ack({ok:false,error:'Acceso reservado a la cuenta de pruebas'});
  if(p.deadUntil)return ack({ok:false,error:'Espera a reaparecer'});
  p.oneShot=enabled;ack({ok:true,enabled:p.oneShot});
 });
 socket.on('v17:god',(enabled,ack)=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id);
  if(!p||!p.godAllowed||typeof enabled!=='boolean')return ack({ok:false,error:'Habilidad reservada a la cuenta de pruebas'});
  if(p.deadUntil)return ack({ok:false,error:'Espera a reaparecer'});
  if(enabled&&invasionZone(p.zone))return ack({ok:false,error:'Modo Dios no disponible en invasion'});p.godMode=enabled;
  ack({ok:true,enabled:p.godMode});io.to(p.id).emit('notice',enabled?'DIOS ACTIVADO · Inmune a todo daño':'DIOS DESACTIVADO');
 });
 socket.on('v16:kamikaze',request=>{
  const p=players.get(socket.id);if(!allowed()||!p||p.deadUntil||p.gatePending||p.gateWaiting||p.petPending||p.kamiPending||p.kamiFlight||p.petTradePending||portalProtected(p))return;
  // GG_RC1267_UNIVERSAL_KAMI
  const eventUnits1267=()=>{
   const units=[];
   if(iceRun&&icePilot(p,iceRun)&&iceRun.phase==='active'){
    for(const u of [...iceRun.icy.values(),iceRun.boss]){
     if(u.hp>0)units.push({kind:'ice',event:iceRun,u});
    }
   }
   if(hitacRun&&hitacPilot(p,hitacRun)&&hitacRun.phase==='active'){
    for(const u of hitacRun.units.values()){
     if(u.hp>0)units.push({kind:'hitac',event:hitacRun,u});
    }
   }
   return units;
  };

  const eventTarget1267=eventUnits1267().find(
   q=>p.target===q.kind+':'+q.u.id
  );

  const npcTarget=npcs.get(p.target)||eventTarget1267?.u,
  pilotTarget=npcTarget||p.gate||p.adminGateVisit?null:players.get(p.target);
  const now=Date.now();
  const test=request?.test===true&&p.godAllowed&&!!npcTarget&&!eventTarget1267;
  if(request?.test===true&&!test)return;
  if(!test&&p.kamiUntil>now){io.to(p.id).emit('notice','Kamikaze en recarga');return;}
  if(p.petMode==='off'||p.petUntil<=now||!Number.isFinite(p.petX)||!Number.isFinite(p.petY)){io.to(p.id).emit('notice','Activa tu P.E.T. primero');return;}
  const target=npcTarget||pilotTarget;
  const eligiblePilot=n=>!p.gate&&!p.adminGateVisit&&!n.gate&&!n.adminGateVisit&&n.id!==p.id&&(
   (
    n.company!==p.company&&
    !(p.group&&p.group===n.group)&&
    !(groups.status(p.id)?.members||[]).includes(n.id)
   )||
   (
    n.attack&&n.target===p.id&&
    Date.now()-(p.petAggressors?.get(n.id)||0)<=5000
   )
  )&&n.hp>0&&!n.deadUntil&&
   sameZone(p,n)&&canPvp(p,n,true)&&!n.cloaked&&!immune(n);
  const targetAvailable=()=>target&&(!p.adminGateVisit||!!adminGateHost(p)&&!adminGateHost(p).gatePending)&&(pilotTarget?players.get(target.id)===target&&eligiblePilot(target):
   (eventTarget1267?
    eventUnits1267().some(q=>q.u===target):
    npcs.get(target.id)===target&&target.hp>0&&
    !target.gateShielded&&sameZone(p,target)));
  if(!targetAvailable()){io.to(p.id).emit('notice','Selecciona un NPC o una nave enemiga para el Kamikaze');return;}
  const zone=p.zone,generation=p.petGeneration;p.kamiPending=true;io.to(p.id).emit('v184:petKami',{pending:true,readyAt:p.kamiUntil||0});
  const valid=(inFlight=false)=>!closing&&players.get(p.id)===p&&p.zone===zone&&p.hp>0&&!p.deadUntil&&!p.gatePending&&!p.gateWaiting&&p.petGeneration===generation&&!portalProtected(p)&&p.petMode!=='off'&&(p.petUntil>Date.now()||inFlight&&p.petPending)&&!p.petVitals?.destroyed&&!p.petTradePending;
  const job=p.writes.catch(()=>{}).then(()=>valid()?accounts.petKamikaze(p.accountId,test):null).then(r=>{
   if(!r)return;if(!test)p.kamiUntil=r.readyAt;p.petFuel=r.fuel;
   if(!valid())return;
   if(!targetAvailable())return;
   endRespawnProtection(p);breakCloak(p);
   const kami=test?{damage:10000000,radius:5000,cooldown:0}:r.kamikaze||KAMIKAZE;p.kamiFlight=(dt)=>{
    if(!valid(true)||!targetAvailable()){
     p.kamiFlight=null;io.to(p.id).emit('v184:petKami',{pending:false,readyAt:p.kamiUntil});return;
    }
    const dx=target.x-p.petX,dy=target.y-p.petY,length=Math.hypot(dx,dy);
    const speed=Math.max(700,(p.speed||0)*1.6),step=speed*dt;
    p.petAngle=Math.atan2(dy,dx);p.petSpeed=speed;
    if(length>step){p.petX+=dx*step/length;p.petY+=dy*step/length;return;}
    const center={x:target.x,y:target.y};
    if(test){
     p.kamiFlight=null;
     io.to(p.id).emit('v184:petKami',{pending:false,readyAt:0});
    }else setPetMode(p,'off');
   const targets=[...npcs.values()].filter(n=>sameZone(p,n)&&(!p.adminGateVisit||n.gateNPC)&&!n.gateShielded&&distance(center,n)<=kami.radius);
   let kills=0;for(const n of targets){const before={hp:n.hp,shield:n.shield};damage(n,kami.damage);laserDamage(p,n,actualLaserDamage(before,n),n.type==='boss'?100:64,'laser',before);if(n.hp<=0)kills++;finishNPC(p,n,true,true);}
   
   let eventHits1267=0;

   if(!test){

    for(const q of eventUnits1267()){

     const u=q.u,e=q.event;

     if(e.phase!=='active'||
        u.hp<=0||
        distance(center,u)>kami.radius)
      continue;

     const amount=Math.max(1,Math.round(kami.damage));

     const before={hp:u.hp,shield:u.shield};

     // Posicion de detonacion validada por el servidor.
     const source={...p,x:center.x,y:center.y};

     try{

      if(q.kind==='ice'){

       const result=ice.hit(e,source,u.id,amount);

       if(result.dealt<=0)continue;

       eventHits1267++;

       laserDamage(p,u,result.dealt,64,'kamikaze',before);

       if(result.killed){

        kills++;

        if(result.boss){

         e.settlement=result.shares;
         settleIce(e);

         io.emit('notice',
          'El ICE METEOROID del mapa '+e.map+
          ' ha sido destruido! Recoge las cajas de hielo.');

        }else if(process.env.GG_ICE_REWARDS_ENABLED==='1'){

         const r=require('./data/npcs-v14.json').Icy;

         award(p,r.credits,r.xp,'Icy eliminado',
          r.uridium,r.honor)
          .then(()=>syncProgress(p))
          .catch(console.error);
        }

        if(p.target==='ice:'+u.id){
         p.target=null;
         p.attack=false;
        }
       }

      }else{

       const result=hitac.hit(e,source,u.id,amount);

       if(result.blocked||result.damage<=0)continue;

       // Registrar contribucion sobre el piloto real.
       eventHits1267++;

       laserDamage(p,u,result.damage,64,'kamikaze',before);

       if(result.killed){

        kills++;

        if(p.target==='hitac:'+u.id){
         p.target=null;
         p.attack=false;
        }

        if(process.env.GG_HITAC_REWARDS_ENABLED==='1'&&
           accounts.hitacReward){

         const pay=()=>accounts.hitacReward(p.accountId,u.id);

         const job=p.writes.catch(()=>{})
          .then(()=>Promise.resolve().then(pay).catch(pay))
          .then(r=>{
           emitReward(p,'Hitac eliminado',r.reward);
          });

         p.writes=job;
         pending.add(job);

         job.then(()=>pending.delete(job),err=>{
          pending.delete(job);
          console.error('Kamikaze Hitac:',err);
         });
        }

        if(process.env.GG_HITAC_LOTTERY_ENABLED==='1'&&
           accounts.hitacCapsuleGrant){

         const job=p.writes.catch(()=>{})
          .then(()=>accounts.hitacCapsuleGrant(p.accountId,u.id));

         p.writes=job;
         pending.add(job);

         job.then(r=>{
          if(r.granted)io.to(p.id).emit('notice',
           'Hitac: capsula obtenida');
         },console.error).finally(()=>pending.delete(job));
        }

        for(const q of hitac.explosionTargets(
          e,result.explosion,[...players.values()])){

         const v=players.get(q.pilotId);

         if(!v||safeZone(v)||v.protectedUntil>Date.now())
          continue;

         damage(v,q.damage,true);
         hitacDeath(v,Date.now());
        }
       }
      }

     }catch(err){
      console.error('RC1267 Kamikaze evento:',err.message);
     }
    }

    if(eventHits1267)
     io.to(p.id).emit('notice',
      'Kamikaze: '+eventHits1267+' NPC de evento afectados');
   }

   let pilotsHit=0;
   
   if(!test&&!p.gate&&!p.adminGateVisit){
    for(const n of players.values()){
     if(!eligiblePilot(n)||distance(center,n)>kami.radius)continue;
     const before={hp:n.hp,shield:n.shield};
     damage(n,kami.damage*damageFactor(p.honor));
     const amount=actualLaserDamage(before,n);
     if(amount<=0)continue;
     pilotsHit++;laserDamage(p,n,amount,64,'kamikaze',before);finishCombat(p,n,true,true);
    }
   }
   io.to(zone).emit('v16:kamikazeEffect',{...center,radius:kami.radius});
   if(pilotTarget||pilotsHit)io.to(p.id).emit('notice','Kamikaze: '+pilotsHit+' naves enemigas afectadas');
   io.to(p.id).emit('notice','Kamikaze · '+targets.length+' NPC afectados · '+kills+' eliminados · recarga '+(kami.cooldown/1000)+' s');
   const gatePilot=p.adminGateVisit?adminGateHost(p):p;
   if(targets.length&&gatePilot?.gate&&!gatePilot.gatePending&&![...npcs.values()].some(n=>sameZone(p,n)&&!n.gateShielded))nextGateGroup(gatePilot);
   };
  }).catch(e=>io.to(p.id).emit('notice',e.status?e.message:'Kamikaze no disponible')).finally(()=>{p.kamiPending=false;if(players.get(p.id)===p){io.to(p.id).emit('v184:petKami',{pending:!!p.kamiFlight,readyAt:p.kamiUntil||0});io.to(p.id).emit('v14:petState',{mode:p.petMode,fuel:p.petFuel??null,pending:!!p.petPending,vitals:p.petVitals||null});}pending.delete(job);});
  p.writes=job;pending.add(job);
 });
 socket.on('v180:comboRepair',()=>{
  const p=players.get(socket.id),now=Date.now();
  if(!allowed()||!p||p.deadUntil||p.gatePending||p.gateWaiting||p.petMode==='off'||p.petMode==='repair'||p.petUntil<=now||p.petPending||p.petComboPending||p.petTradePending||p.petVitals?.destroyed||p.ubaReturn||p.invasionReturn||!accounts.petComboRepair)return;
  const generation=p.petGeneration;
  const valid=()=>!closing&&players.get(p.id)===p&&!p.deadUntil&&!p.gatePending&&p.petGeneration===generation&&p.petMode!=='off'&&!p.petVitals?.destroyed;
  p.petComboPending=true;
  const job=p.writes.catch(()=>{}).then(()=>{
   if(!valid())return null;
   const now=Date.now(),delay=5000;
   if(!outOfCombat161(p,now,delay)||now-(p.lastAttackModeAt||0)<delay){
    io.to(p.id).emit('notice','Combo de reparacion: espera 5 s fuera de combate');
    return null;
   }
   return accounts.petComboRepair(p.accountId);
  }).then(r=>{
   if(!r)return;
   p.petFuel=r.stock;if(players.get(p.id)===p)io.to(p.id).emit('v189:petCooldowns',{comboReadyAt:r.readyAt});if(!valid())return;p.petComboRepair={...r,nextPulseAt:r.until-(r.durationMs??5000)+1000};
   io.to(p.id).emit('v14:petCombo',{until:r.until,readyAt:r.readyAt,repairPerSecond:r.repairPerSecond});
   io.to(p.id).emit('v14:petState',{mode:p.petMode,fuel:p.petFuel,pending:false,vitals:p.petVitals||null});
  }).catch(e=>{if(valid())io.to(p.id).emit('notice',e.status?e.message:'Combo reparación no disponible');}).finally(()=>{p.petComboPending=false;pending.delete(job);});
  p.writes=job;pending.add(job);
 });
 socket.on('v181:petTrade',(requestId,ack)=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id),now=Date.now();
  if(!p||p.deadUntil||p.gate||p.gatePending||p.gateWaiting||p.ubaReturn||p.invasionReturn||p.petMode==='off'||p.petUntil<=now||p.petPending||p.kamiPending||p.petComboPending||p.petTradePending||p.petDamagePending||p.petShotPending||p.petVitals?.destroyed||!accounts.petTrade)return ack({ok:false,error:'Activa el P.E.T. en un mapa normal primero'});
  if(p.petTradeUntil>now)return ack({ok:false,error:'El P.E.T. sigue comerciando'});
  p.petTradePending=true;const generation=p.petGeneration;
  const job=p.writes.catch(()=>{}).then(()=>{
   if(closing||players.get(p.id)!==p||p.deadUntil||p.gate||p.gatePending||p.petGeneration!==generation||p.petMode==='off')throw Object.assign(Error('P.E.T. no disponible'),{status:400});
   return accounts.petTrade(p.accountId,requestId);
  }).then(r=>{
   if(players.get(p.id)!==p)return;
   p.credits=Number(r.balance.credits);p.petTradeUntil=r.until>Date.now()?r.until:0;if(p.petTradeUntil)setPetMode(p,'off');
   io.to(p.id).emit('v181:petTradeState',{until:r.until});
   ack({ok:true,until:p.petTradeUntil,credits:r.credits,bonus:r.bonus,sold:r.sold,duplicate:!!r.duplicate});
  }).catch(e=>ack({ok:false,error:e.status?e.message:'No se pudo confirmar la venta'})).finally(()=>{p.petTradePending=false;pending.delete(job);});
  p.writes=job;pending.add(job);
 });
 socket.on('v14:pet',mode=>{const p=players.get(socket.id);if(!allowed()||!p||!['off','passive','guard','loot','repair','resource','locate-resource','locate-enemy','combo-guard'].includes(mode))return;if(p.petTradePending||p.kamiPending||p.petComboPending)return;if(mode==='off'){setPetMode(p,mode);return;}if(p.deadUntil||p.petPending||p.petMode===mode)return;if(p.petTradeUntil>Date.now()){io.to(p.id).emit('notice','El P.E.T. sigue comerciando');return;}setPetMode(p,mode);});
 function broadcastHades(room){if(room)for(const member of room.players)io.to(member.id).emit('v14:hadesLobby',room);}
 socket.on('v14:hadesLobby',async(data,ack)=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id);if(!p||p.gate||p.deadUntil||p.hadesPending||p.gatePending)return ack({ok:false,error:'Piloto no disponible'});
  p.hadesPending=true;
  try{
   const action=data?.action;let room;
   if(action==='status')room=hadesLobbies.status(p.id);
   else if(action==='leave'){room=hadesLobbies.leave(p.id);socket.emit('v14:hadesLobby',null);broadcastHades(room);return ack({ok:true,room:null});}
   else if(action==='ready')room=hadesLobbies.ready(p.id,data.ready);
   else if(action==='start'){
    const locked=hadesLobbies.lock(p.id),team=locked.players.map(m=>players.get(m.id));let frozen=false;
    try{
     if(team.some(m=>!m||m.gate||m.deadUntil||m.attack||m.shotPending||m.reloadPending||m.gatePending||!atGalaxyPortal(m,'hades')))throw Error('Todos los pilotos deben estar junto a su portal Hades y fuera de combate');
     for(const m of team)m.gatePending=true;frozen=true;
     await Promise.all(team.map(m=>m.writes));
     const accountIds=team.map(m=>m.accountId),state=await accounts.hadesStart(accountIds);
     const current=hadesLobbies.status(p.id);
     if(!current||current.players.length!==team.length||team.some(m=>players.get(m.id)!==m))throw Error('Un piloto se desconectó');
     const g={gate:'hades',wave:state.wave,lives:state.lives,kills:state.kills,members:team.map(m=>m.id),accounts:accountIds,leader:p.id,writes:Promise.resolve(),closed:false};
     hadesLobbies.consume(p.id);
     for(const m of team){const sock=io.sockets.sockets.get(m.id),old={hp:m.hp,shield:m.shield,lastHit:m.lastHit};m.gateReturn={x:m.x,y:m.y,zone:m.zone};sock?.leave(m.zone);m.zone='hades:'+locked.code;sock?.join(m.zone);m.gate=g;spawnPlayer(m);Object.assign(m,old);setPetMode(m,'off');m.gatePending=false;sock?.emit('v14:hadesLobby',null);}
     gateWave(p,true);return ack({ok:true,room:null,started:true});
    }catch(e){broadcastHades(hadesLobbies.unlock(p.id));throw e;}finally{if(frozen)for(const m of team)if(m)m.gatePending=false;}
   }
   else if(action==='create'||action==='join'){
    const eligible=await accounts.hadesEligibility(p.accountId);
    if(players.get(p.id)!==p||p.gate||p.deadUntil||p.gatePending)return ack({ok:false,error:'Piloto no disponible'});
    const member={id:p.id,name:p.name,wave:eligible.wave,checkpoint:eligible.checkpoint};
    room=action==='create'?hadesLobbies.create(member):hadesLobbies.join(data.code,member);
   }else throw Error('Acción inválida');
   broadcastHades(room);ack({ok:true,room});
  }catch(e){ack({ok:false,error:e.status?e.message:String(e.message||'No disponible')});}
  finally{p.hadesPending=false;}
 });
 socket.on('v16:refreshGalaxy',()=>{const p=players.get(socket.id);if(!allowed()||!p||p.ggRefreshing)return;p.ggRefreshing=true;refreshGalaxy(p).catch(()=>{}).finally(()=>{p.ggRefreshing=false;});});
 socket.on('v14:gateEnter',async(gate,ack)=>{
  const p=players.get(socket.id);if(typeof ack!=='function'||!allowed()||!p||p.gatePending||p.gate||p.deadUntil||p.attack||p.shotPending||p.reloadPending)return;
  if(!atGalaxyPortal(p,gate))return ack({ok:false,error:'Acércate al portal galáctico de tu base'});
  p.gatePending=true;
  try{const checkpoint=await accounts.gateCheckpoint(p.accountId,gate);if(players.get(p.id)!==p||p.deadUntil||p.attack||p.shotPending)return ack({ok:false,error:'No se puede entrar ahora'});
   const old={hp:p.hp,shield:p.shield,lastHit:p.lastHit};p.gateReturn={x:p.x,y:p.y,zone:p.zone};socket.leave(p.zone);p.zone='gate:'+p.id;socket.join(p.zone);p.gate=checkpoint;spawnPlayer(p);Object.assign(p,old);setPetMode(p,'off');gateWave(p,true);ack({ok:true});
  }catch(e){ack({ok:false,error:e.status?e.message:'No se pudo abrir la puerta'});}finally{p.gatePending=false;}
 });
 socket.on('v15:group', (data,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);if(!p)return ack({ok:false,error:'Conéctate primero'});
  try{
   const action=data?.action,old=groups.status(p.id)?.members||[p.id];let affected=[...old,...groups.invitees(p.id)];
   if(action==='create')groups.create(p.id);
   else if(action==='invite'){const target=players.get(data.target);if(!groupEligible(p)||!groupEligible(target))throw Error('Piloto no disponible');groups.invite(p.id,target.id);affected.push(target.id);io.to(target.id).emit('notice',p.name+' te invitó a un grupo');}
   else if(action==='accept'){if(!groupEligible(p)||!groupEligible(players.get(data.from)))throw Error('Piloto no disponible; sal de la puerta o del combate especial');const g=groups.accept(p.id,data.from);affected.push(...g.members);}
   else if(action==='decline')groups.decline(p.id,data.from);
   else if(action==='transfer')groups.transfer(p.id,data.target);
   else if(action==='leave')groups.leave(p.id);
   else if(action==='inviteLock'){const g=groups.status(p.id);affected.push(...(g?.members.flatMap(id=>groups.invitees(id))||[]));groups.inviteLock(p.id,data.locked);}
   else if(action==='kick'){groups.kick(p.id,data.target);affected.push(data.target);}
   else if(action!=='status')throw Error('Acción inválida');
   if(action!=='status')notifyGroup(new Set(affected));ack({ok:true,...groupView(p.id)});
  }catch(e){ack({ok:false,error:e.message});}
 });
 socket.on('v15:company',async(company,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);
  if(!p||p.gate||p.gatePending||p.attack||p.shotPending||p.deadUntil||p.hadesPending||!baseSafeZone(p))return ack({ok:false,error:'Cambia de compañía desde una base segura y fuera de combate'});
  p.gatePending=true;
  const job=p.writes.catch(()=>{}).then(()=>accounts.chooseCompany(p.accountId,company));p.writes=job;pending.add(job);
  try{const r=await job;if(players.get(p.id)!==p)return;p.company=r.company;p.companyChosen=true;p.honor=Number(r.balance.honor);p.credits=Number(r.balance.credits);changeMap(p,r.map);p.protectedUntil=Date.now()+3000;ack({ok:true,...r});}
  catch(e){ack({ok:false,error:e.status?e.message:'No se pudo cambiar de compañía'});}finally{p.gatePending=false;pending.delete(job);}
 });
 // Read-only stellar chart: use the same routes and restrictions as actual portal travel.
 socket.on('v171:starMap',ack=>{
  if(typeof ack!=='function'||!allowed())return;
  const p=players.get(socket.id);if(!p)return ack({ok:false,error:'Inicia sesión'});
  const maps=Object.values(MAPS).map(({id,company,pvp,base})=>({id,company,pvp,base}));
  const links=maps.flatMap(m=>portals(m.id,WORLD.w,WORLD.h).map(r=>({from:r.from,to:r.to,level:requiredLevel(r,p.company)})));
  const advancedJump=!!p.cpus?.includes('AJP-01');
  const jumpTargets=Object.fromEntries(maps.map(m=>{const incoming=links.filter(r=>r.to===m.id);return [m.id,{allowed:m.id!==p.zone&&!/^5-|^B-L/.test(m.id)&&!/^5-|^B-L/.test(p.zone),level:incoming.length?Math.min(...incoming.map(r=>r.level)):1}];}));
  ack({ok:true,current:MAPS[p.zone]?p.zone:null,company:p.company,level:p.level,insideGate:!!p.gate,advancedJump,jumpTargets,ajpCooldownMs:Math.max(0,(ajpCooldowns.get(p.accountId)||0)-Date.now()),maps,links});
 });

 socket.on('v14:jump',(portalId,ack)=>{
  if(typeof ack!=='function'||!allowed())return;const p=players.get(socket.id);if(portalId==='invasion:jump')return invasionJump(p,ack);
  if(closing||!p||p.gate||p.gatePending||p.logoutSaving||p.logoutRequest||p.deadUntil||p.shotPending||p.reloadPending||p.ubaReturn||p.invasionReturn)return ack({ok:false,error:'Salto no disponible'});
  const portal=portals(p.zone,WORLD.w,WORLD.h).find(x=>x.id===portalId);
  if(!portal||distance(p,portal)>180)return ack({ok:false,error:'Acércate al portal'});
  const level=requiredLevel(portal,p.company);if(p.level<level)return ack({ok:false,error:'Necesitas nivel '+level});
  const arrival=linkedPortalArrival239(portal,WORLD.w,WORLD.h);if(!arrival)return ack({ok:false,error:'Portal de llegada no disponible'});
  const from=p.zone,company=p.company,token={id:portal.id};let completed=false;
  p.gatePending=true;p.portalJump239=token;p.npcFollowTracking=false;
  io.to(from).emit('gg239:portalFx',{map:from,id:portal.id,phase:'charge',duration:3000,pilotId:p.id,to:portal.to});
  const charge=new Promise(resolve=>setTimeout(resolve,3000));
  const valid=()=>!closing&&players.get(p.id)===p&&p.portalJump239===token&&p.zone===from&&!p.deadUntil&&p.hp>0&&!p.logoutSaving&&!p.logoutRequest;
  const job=charge.then(()=>{
   token.transferring=true;
   const transfer=p.writes.catch(()=>{}).then(async()=>{
    if(!valid())throw Error('Salto interrumpido');
    await accounts.saveLocation(p.accountId,company,portal.to,{x:arrival.x,y:arrival.y,angle:p.angle,dest:null});
    if(!valid())throw Error('Salto interrumpido');
    changeMap(p,portal.to,arrival);completed=true;missionEvent(p,'map',portal.to);p.protectedUntil=portalSafety.ownCompanyMap(p)?Date.now()+3000:0;
    io.to(portal.to).emit('gg239:portalFx',{map:portal.to,id:arrival.portalId,phase:'arrival',duration:1000,pilotId:p.id,from});
    ack({ok:true,map:p.zone,x:p.x,y:p.y,portalId:arrival.portalId});
   });
   p.writes=transfer;return transfer;
  }).catch(()=>{if(players.get(p.id)===p&&!closing)ack({ok:false,error:'Salto interrumpido o no guardado'});}).finally(()=>{
   if(!completed)io.to(from).emit('gg239:portalFx',{map:from,id:portal.id,phase:'cancel',pilotId:p.id});
   if(p.portalJump239===token){delete p.portalJump239;p.gatePending=false;}pending.delete(job);
  });
  pending.add(job);
 });
 socket.on('v14:gateNext',()=>{const p=players.get(socket.id);if(allowed()&&p?.gateWaiting)io.to(p.id).emit('notice','La siguiente ronda comienza automáticamente');});
 socket.on('v14:gateLeave',()=>{const p=players.get(socket.id);if(allowed()&&p?.gate&&p.gateWaiting&&!p.gatePending&&!p.shotPending&&!p.deadUntil&&p.gate.exitPortal&&Date.now()<p.gate.intermissionUntil){if(distance(p,p.gate.exitPortal)>125){io.to(p.id).emit('notice','Acércate al portal de salida');return;}if(p.gate.gate==='hades'){if(p.gate.leader===p.id)endHades(p.gate,'El grupo regresó a la base');}else{returnFromGate(p);refreshGalaxy(p).catch(()=>{});socket.emit('v14:gateState',{inside:false});}}});
 socket.on('disconnect',()=>{if(invasionLobby.leave(socket.id))notifyInvasion();leaveUBA(socket.id,true);const p=players.get(socket.id);if(p?.gate?.gate==='hades')endHades(p.gate,'Hades en pausa: un piloto se desconectó');else if(p?.gate)clearGateNPCs(p);broadcastHades(hadesLobbies.leave(socket.id));const oldGroup=[...(groups.status(socket.id)?.members||[]),...groups.invitees(socket.id)];groups.leave(socket.id);if(p){checkpointPosition(p,true);flushFlight(p);}players.delete(socket.id);notifyGroup(oldGroup);if(p)p.writes.catch(()=>{}).finally(()=>{if(active.get(p.accountId)===p)active.delete(p.accountId);});});});
 // Run independently of simulation; never overlap or block a simulation tick.
 let calendarBusy=false;const calendarTimer=setInterval(()=>{if(closing||calendarBusy||!accounts.eventCalendar)return;calendarBusy=true;const job=runDue(accounts.eventCalendar,dispatchScheduled).catch(e=>console.error('Calendar:',e.code||e.message)).finally(()=>{calendarBusy=false;pending.delete(job);});pending.add(job);},5000);
 let boosterSyncBusy=false;
 const boosterSync=setInterval(async()=>{
  if(closing||boosterSyncBusy||!players.size||!accounts.boosterReadMany)return;
  boosterSyncBusy=true;
  const pilots=new Map([...players.values()].map(p=>[p.accountId,p]));
  const job=accounts.boosterReadMany([...pilots.keys()]);pending.add(job);
  try{
   const changed=new Set();
   for(const row of await job){
    const p=pilots.get(row.account_id),until=Number(row.until_ms);
    if(!p||players.get(p.id)!==p||until<=(p.rawBoosters[row.code]||0))continue;
    p.rawBoosters[row.code]=until;changed.add(p);
   }
   for(const p of changed){updateBoosters(p);io.to(p.id).emit('gg:boosterTimes',{active:p.rawBoosters,now:Date.now()});}
  }catch(e){console.error('Booster sync:',e.code||e.message);}finally{pending.delete(job);boosterSyncBusy=false;}
 },3000);
 let rankingBusy=false;
 const rankingTimer=setInterval(()=>{
  if(closing||rankingBusy||!players.size||!accounts.rankingRefresh)return;
  rankingBusy=true;
  const job=Promise.resolve().then(()=>accounts.rankingRefresh()).then(()=>refreshPilotSummaries([...players.values()])).catch(e=>console.error('Ranking:',e.code||e.message)).finally(()=>{rankingBusy=false;pending.delete(job);});
  pending.add(job);
 },3000);

 // GG_TITLE_LIVE_V1

 process.on('gg:title-selected-v1',(id,result)=>{

  const p=active.get(id);

  if(!p||players.get(p.id)!==p)return;

  p.pilotTitle=result.title||null;
  p.gateRings=result.rings||[];

 });

  let maintenanceBusy=false;
 const maintenance=setInterval(()=>{
  if(closing||maintenanceBusy)return;maintenanceBusy=true;
  const log=(name,e)=>console.error('Maintenance '+name+':',e.code||e.message);
  const job=runMaintenance([
   ['pending destruction saves',async()=>{for(const id of [...unpersistedDeaths.keys()].slice(0,40)){try{await flushDeath(id);}catch(e){log('destruction save',e);}}}],
   ['event settlements',()=>accounts.eventDrain?.()],
   ['auctions',()=>accounts.auctionSettle()],
   ['flight and achievements',async()=>{const pilots=[...players.values()];for(const p of pilots)flushFlight(p);
    if(accounts.achievementReadMany&&pilots.length){try{const rows=await accounts.achievementReadMany(pilots.map(p=>p.accountId));for(const p of pilots){const a=rows.get(p.accountId);if(a&&players.get(p.id)===p){p.pilotTitle=a.title;p.gateRings=a.rings;}}return;}catch(e){log('batch pilot achievements',e);}}
    if(accounts.achievementRead)for(const p of pilots){if(players.get(p.id)!==p)continue;try{const a=await accounts.achievementRead(p.accountId);if(players.get(p.id)===p){p.pilotTitle=a.title;p.gateRings=a.rings;}}catch(e){log('pilot achievements',e);}}
   }],
   ['clan taxes',async()=>{const charges=await accounts.collectClanTaxes();for(const charge of charges){const p=active.get(charge.id);if(p)io.to(p.id).emit('notice','Impuesto del clan: '+charge.credits+' créditos / '+charge.uridium+' uridium');}}],
   ['referral settlements',async()=>{if(!accounts.referralSettleDue)return;const deliveries=await accounts.referralSettleDue();for(const {recruitId,referrerId} of deliveries){for(const [id,message] of [[recruitId,'Referidos: nivel 15 alcanzado · recompensa acreditada'],[referrerId,'Referidos: un piloto alcanzó nivel 15 · recompensa acreditada']]){const p=active.get(id);if(!p||players.get(p.id)!==p)continue;io.to(p.id).emit('notice',message);io.to(p.id).emit('v13:inventoryChanged');}}}],
   ['Skylab deliveries',async()=>{if(!accounts.skylabDeliverDue||!active.size)return;const deliveries=await accounts.skylabDeliverDue([...active.keys()]);for(const {accountId,delivery} of deliveries){const p=active.get(accountId);if(!p||players.get(p.id)!==p)continue;io.to(p.id).emit('notice','Skylab: entrega completada · '+delivery.quantity+' '+delivery.code+(delivery.fee?' · refinado '+delivery.fee+' créditos':''));io.to(p.id).emit('v13:inventoryChanged');}}],
   ['progress sync',()=>Promise.allSettled([...players.values()].map(syncProgress))],
   ['clan tags',async()=>{const tags=await accounts.clanTags([...active.keys()]);const byId=new Map(tags.map(t=>[t.account_id,t.tag]));for(const p of players.values())p.clanTag=byId.get(p.accountId)||'';}]
  ],log);pending.add(job);job.catch(e=>console.error('Maintenance:',e.code||e.message)).finally(()=>{maintenanceBusy=false;pending.delete(job);});
 },30000);
 const cbsDefense=require('./stations-v113').defenseShots;
 let defenseSnapshot=null,defenseMembers=new Map(),defenseBusy=false,defenseNext=0;const defenseCooldowns=new Map();
 function stationEffects(p,now=Date.now()){if(process.env.GG_CBS_COMBAT_ENABLED!=='1'||!defenseSnapshot||now-defenseSnapshot.at>1500||p.gate)return {safe:false,xp:1,honor:1,damage:1};return clanStationEffects(defenseSnapshot.stations,defenseMembers.get(p.accountId),p.zone,p,now);}
 function updateDefense(now){
  if(process.env.GG_CBS_COMBAT_ENABLED!=='1'||!players.size)return;
  if(!defenseBusy&&now>=defenseNext){
   defenseNext=now+1000;defenseBusy=true;
   const job=accounts.stationDefense([...active.keys()]).then(r=>{defenseSnapshot=r;defenseMembers=new Map(r.members.map(m=>[m.account_id,m.clan_id]));const keys=new Set(r.stations.flatMap(s=>s.modules.map(m=>s.asteroid_id+':'+m.instanceId)));for(const key of defenseCooldowns.keys())if(!keys.has(key))defenseCooldowns.delete(key);}).catch(()=>{defenseSnapshot=null;defenseMembers.clear();}).finally(()=>{defenseBusy=false;pending.delete(job);});pending.add(job);
  }
  if(!defenseSnapshot||now-defenseSnapshot.at>1500)return;
  const candidates=[...players.values()].map(p=>({...p,safe:safeZone(p),protected:p.protectedUntil>now||abilityActive(p,'ultimate-cloak',now)}));
  for(const station of defenseSnapshot.stations)for(const shot of cbsDefense(station,candidates,defenseCooldowns,now)){
   const p=players.get(shot.targetId);if(!p||p.deadUntil||p.zone!==shot.zone||safeZone(p)||p.cloaked||p.godMode||p.protectedUntil>now)continue;
   io.to(shot.zone).emit('laser',{x:shot.x,y:shot.y,tx:p.x,ty:p.y,kind:shot.kind});
   if(shot.damage)damage(p,shot.damage,true);
   if(p.hp<=0){recordRankDeath(p);p.deadUntil=now+3000;p.attack=false;p.target=null;p.dest=null;setPetMode(p,'off');io.to(p.id).emit('notice','Nave destruida por estación CBS. Reaparición en 3 segundos.');}
  }
 }
 let last=Date.now();const loop=setInterval(()=>{if(closing)return;const now=Date.now(),dt=Math.min((now-last)/1000,.1);last=now;const tickStarted=performance.now();let snapshotStarted=null;const petCandidates=createTickCandidates(npcs,players);
 for(const p of players.values()){flushRecovery8497(p,now);if(p.attack)p.lastAttackModeAt=now;if(p.combatTrace&&now<=p.combatTrace.end){const target=npcs.get(p.target)||players.get(p.target);combatTrace148.sample(p,target,now,laserInterval(p,catalogV13.ammo),manualCombat.has(p),target?distance(p,target):0);}if(p.logoutRequest){const result=logoutState(p,now);if(result==='cancel'){p.logoutRequest=null;io.to(p.id).emit('v222:logoutCancelled');}else if(result==='done'){p.logoutRequest=null;p.logoutSaving=true;const save=checkpointPosition(p,true,now);Promise.resolve(save).then(()=>{if(players.get(p.id)!==p)return;if(p.deadUntil||p.hp<=0){io.to(p.id).emit('v222:logoutCancelled');return;}const sock=io.sockets.sockets.get(p.id);console.info('RC119 logout saved:',p.zone,Math.round(p.x),Math.round(p.y));sock?.emit('v222:logoutDone');sock?.disconnect(true);}).catch(()=>{if(players.get(p.id)===p){io.to(p.id).emit('v222:logoutCancelled');io.to(p.id).emit('notice','No se pudo guardar la posición. Intenta salir nuevamente.');}}).finally(()=>{p.logoutSaving=false;});continue;}}if(p.logoutSaving)continue;if(p.adminGateVisit){
   const host=adminGateHost(p);
   if(!host){leaveAdminGate(p);io.to(p.id).emit('notice','La visita termino: el piloto salio de la puerta');continue;}
   if(host.gatePending||host.deadUntil){p.attack=false;move(p,p.dest,dt);continue;}
  }if(p.invasionReturn)continue;if(p.ubaReturn&&!ubaFighting(p)){if(p.hp<=0&&ubaLobby.get(p.id)?.phase==='fight'){if(!p.ubaSpectator){p.ubaSpectator=true;p.attack=false;p.dest=null;p.target=null;p.shield=0;p.repairOn=false;setPetMode(p,'off');const spawn=arenas.get(ubaLobby.get(p.id).id)?.fighters.find(f=>f.id===p.id);if(spawn){p.x=spawn.x;p.y=spawn.y;}io.to(p.id).emit('notice','UBA: modo espectador invisible hasta la siguiente ronda');notifyGroup(groups.status(p.id)?.members||[]);}move(p,p.dest,dt);if(p.dest&&distance(p,p.dest)<2)p.dest=null;continue;}if(p.hp>0&&p.reloadRequested)reloadPilotLoadout(p,now);if(ubaPreparing(p)){p.hp=p.maxHp;p.shield=p.maxShield;move(p,p.dest,dt);if(p.dest&&distance(p,p.dest)<2)p.dest=null;if(now>=(p.nextBoosterCheck||0)){p.nextBoosterCheck=now+1000;io.to(p.id).volatile.emit('gg:shipStats',{damage:p.damage*(p.boost?.damage||1),speed:p.speed,config:(p.activeConfig||0)+1});}}continue;}if(now>=(p.nextBoosterCheck||0)){p.nextBoosterCheck=now+1000;updateBoosters(p,now);io.to(p.id).volatile.emit('gg:shipStats',{damage:p.damage*(p.boost?.damage||1),speed:p.speed,config:(p.activeConfig||0)+1});}if(p.portalJump239){
      if(!p.deadUntil&&p.hp>0){
        move(p,p.dest,dt);
        portalSafety.update(p,physicalPortals239(
          p.zone,WORLD.w,WORLD.h),now);
        if(p.dest&&distance(p,p.dest)<2)p.dest=null;
      }
      if(p.deadUntil||p.hp<=0||p.portalJump239.transferring)continue;
    }else{
    if(p.gatePending)continue;if(p.deadUntil){if(now>=p.deadUntil&&!p.gatePending){if(invasionZone(p.zone)){finishRespawn(p,'base');p.hp=Math.max(1,Math.round(p.maxHp*.1));p.shield=Math.round(p.maxShield*.1);p.shieldByConfig={[p.activeConfig??0]:p.shield};p.respawnShieldFraction=.1;p.respawnProtectionUntil=Date.now()+5000;p.protectedUntil=p.respawnProtectionUntil;io.to(p.id).emit('notice','Vuelve al portal de invasion: conservas tus puntos');}else if(p.gate||!accounts.respawnOptions||!accounts.respawnCharge)finishRespawn(p,'base');else if(!p.respawnChoiceUntil)offerRespawn(p,now);else if(now>=p.respawnChoiceUntil&&!p.respawnPending&&!p.respawnAttempt){if(p.deathPersistence)requestRepair(p,'base');else finishRespawn(p,'base');}}if(p.deadUntil)continue;}reloadPilotLoadout(p,now);generatorTick(p,now);let pursuitGoal=null;if(p.npcFollow){const target=npcs.get(p.target);pursuitGoal=followGoal(p,target,now,{sameZone:!!target&&sameZone(p,target),protectedZone:safeZone(p)});}p.npcFollowTracking=!!pursuitGoal;move(p,p.dest||pursuitGoal,dt);const shelter=portalSafety.update(p,MAPS[p.zone]?[...physicalPortals239(p.zone,WORLD.w,WORLD.h),...personalPortals(p)]:[],now);if(shelter?.active){p.attack=false;}abilityTick(p,now,dt);if(p.dest&&distance(p,p.dest)<2)p.dest=null;checkpointPosition(p,false,now);applyShieldRecovery8497(p,clamp(p.shield+shieldDelta(p,dt)+naturalShield161(p,now,dt),0,p.maxShield));
 if(p.petTradeUntil&&now>=p.petTradeUntil){p.petTradeUntil=0;io.to(p.id).emit('v181:petTradeState',{until:0});io.to(p.id).emit('notice','El P.E.T. ha vuelto del comercio');if(!p.deadUntil&&!p.gate&&!p.gateWaiting&&!p.gatePending&&!p.petVitals?.destroyed&&p.petMode==='off')setPetMode(p,'passive');}
 if(p.petMode&&p.petMode!=='off'&&now>=p.petUntil&&!p.petPending&&!p.petTradePending){
  const mode=p.petMode,generation=p.petGeneration;p.petPending=true;
  const job=p.writes.catch(()=>{}).then(()=>accounts.petInterval(p.accountId,mode)).then(async result=>{
   if(require('./pet-test-kit-v175').vitalsEnabled(p.accountId)&&accounts.petVitals){
    const v=await accounts.petVitals(p.accountId);
    if(v.destroyed)throw Object.assign(Error('El P.E.T. está destruido. Repáralo primero'),{status:400});
    if(players.get(p.id)!==p||p.petGeneration!==generation||p.deadUntil)return;
    const recovered=accounts.petRegenerate&&p.petVitals&&!p.attack&&!p.petDamagePending?await accounts.petRegenerate(p.accountId):null;
    if(players.get(p.id)===p&&p.petGeneration===generation)p.petVitals={...v,...(recovered||{})};
   }
   if(closing||players.get(p.id)!==p||p.deadUntil||p.petGeneration!==generation)return;
   p.petFuel=result.fuel;p.petLevel=result.level;p.petLootRange=result.lootRange||700;p.petComboGuardLevel=result.guardLevel||null;p.petUntil=Date.now()+10000;if(mode==='repair'&&!p.petRepairStarted){p.petRepairStarted=Date.now();p.petRepairNext=p.petRepairStarted+1000;}
   if(!Number.isFinite(p.petX)||!Number.isFinite(p.petY)){const home=petFollowGoal(p);p.petX=home.x;p.petY=home.y;p.petAngle=p.angle;}
   io.to(p.id).emit('v14:petState',{mode,fuel:p.petFuel,pending:false,vitals:p.petVitals||null});
  }).catch(e=>{if(players.get(p.id)!==p||p.petGeneration!==generation)return;setPetMode(p,'off');io.to(p.id).emit('notice',e.status===400?e.message:'P.E.T. no disponible');}).finally(()=>{p.petPending=false;pending.delete(job);});p.writes=job;pending.add(job);
 }
 if(p.kamiFlight){p.kamiFlight(dt);}else if(p.petUntil>now&&p.petMode!=='off'&&!p.petTradePending){
  let targetBox=null;
  if(p.petMode==='loot'&&!p.gate)targetBox=nearestEligible(p,boxes.inZone(zoneOf(p)),p.petLootRange||700,b=>petEligible(p,b));
  if(p.petMode==='resource'&&!p.gate)targetBox=nearestEligible(p,boxes.inZone(zoneOf(p)),p.petLootRange||700,b=>petResourceEligible(p,b,now));
  if(!Number.isFinite(p.petX)||!Number.isFinite(p.petY)){const home=petFollowGoal(p);p.petX=home.x;p.petY=home.y;p.petAngle=p.angle;}
  let pursuit=null;
  if(['guard','combo-guard'].includes(p.petMode)&&require('./pet-test-kit-v175').guardEnabled(p.accountId)&&!safeZone(p)&&!abilityActive(p,'ultimate-cloak',now)){
   // Pursuit uses the same owner range and aggression rules as firing, but evaluates from the owner's position.
   const nearOwner={...p,petX:p.x,petY:p.y};
   const npc=selectGuardTarget(nearOwner,petCandidates.npcFor(p).filter(n=>!immune(n)),now,600);
   
   const pilot=petPilotSelect8497(p,now,true);
   const target=pilot&&(p.attack&&p.target===pilot.id||!npc||distance(p,pilot)<distance(p,npc))?pilot:npc;
   if(target)pursuit={x:target.x,y:target.y,kind:'combat'};
  }
  const goal=petNavigation.travelGoal(p,targetBox||pursuit,now,WORLD);
  petNavigation.advance(p,goal,dt);
  if(targetBox&&goal.kind==='pickup'&&Math.hypot(p.petX-targetBox.x,p.petY-targetBox.y)<35)collectBox(p,targetBox,true);
  if(['guard','combo-guard'].includes(p.petMode))shootPetGuard(p,now,petCandidates);
  if(p.petComboRepair){
   const combo=p.petComboRepair;
   if(!p.deadUntil&&!p.petVitals?.destroyed){
    while(combo.nextPulseAt<=Math.min(now,combo.until)){
     combo.nextPulseAt+=1000;
     const before=p.hp;heal(p,'hp',combo.repairPerSecond);
     const amount=p.hp-before;
     if(amount>0){
      p.petHealTotal=(p.petHealTotal||0)+amount;
      io.to(p.id).emit('v14:petHeal',{amount});
     }
    }
   }
   if(now>=combo.until||p.deadUntil||p.petVitals?.destroyed){p.petComboRepair=null;io.to(p.id).emit('v14:petCombo',null);}
  }if(p.petMode==='repair')tickPetRepair(p,now);
  if(['locate-resource','locate-enemy'].includes(p.petMode)&&now>=(p.petLocateNext||0)){p.petLocateNext=now+1000;const mode=p.petMode;const marker=!p.gate?require('./pet-support-gears-v178').locatorMarker(p,mode==='locate-resource'?boxes.inZone(zoneOf(p)):npcs.values(),p.petLootRange,mode,now):null;io.to(p.id).emit('v14:petLocator',marker); }
 }
 if(!p.gate)for(const b of boxes.inZone(zoneOf(p)))if(distance(p,b)<52)collectBox(p,b);
 collectSpaceball(p,now);collectIce(p,now);
 }
 // Movement controls translation; active combat controls heading every tick.
 if(p.attack&&p.target){const aim=iceTarget(p.target)?iceUnit(p.target):hitacTarget(p.target)?hitacUnit(p.target):p.target===ballTarget?spaceballGame?.ball:npcs.get(p.target)||players.get(p.target);if(aim&&validPoint(aim)&&distance(p,aim)>.01&&(iceTarget(p.target)||hitacTarget(p.target)||p.target===ballTarget||sameZone(p,aim)))p.angle=Math.atan2(aim.y-p.y,aim.x-p.x);}
 if(iceTarget(p.target)){const u=iceUnit(p.target);if(!iceEnabled()||iceRun?.phase!=='active'||p.zone!==iceRun.map||!u||u.hp<=0||distance(p,u)>=1800){p.target=null;p.attack=false;}else if(!icePilot(p))p.attack=false;else shootIce(p,now);continue;}
 if(hitacTarget(p.target)){const u=hitacUnit(p.target);if(!hitacEnabled()||hitacRun?.phase!=='active'||p.zone!==hitacRun.map||!u||u.hp<=0||distance(p,u)>=1800){p.target=null;p.attack=false;}else if(!hitacPilot(p))p.attack=false;else shootHitac(p,now);continue;}
 if(p.target===ballTarget){if(!spaceballGame||p.zone!=='4-4'){p.target=null;p.attack=false;}else{runAutoWeapons(p);shootBall(p,now);}continue;}
 if(isPetTarget(p.target)){
  const pet=enemyPet(p,p.target,now);
  if(!pet){p.target=null;p.attack=false;}
  else if(p.attack){p.angle=Math.atan2(pet.target.y-p.y,pet.target.x-p.x);shootEnemyPet(p,pet,now);}
  continue;
 }
 const n=npcs.get(p.target)||players.get(p.target),pvp=!!n&&players.get(n.id)===n;if(!inspectTarget239(p,n)){p.target=null;p.attack=false;}else if(p.attack&&(portalProtected(p)||(pvp&&!canPvp(p,n)))){p.attack=false;}else if(p.attack&&(!pvp||canPvp(p,n))&&!p.reloadPending&&!p.reloadRequested&&distance(p,n)<=(p.v13?600:650)&&laserReady164(p,now,laserInterval(p,catalogV13.ammo))&&!p.shotPending&&!p.upgradePending&&!manualCombat.has(p)){
 markLaser164(p,now);endRespawnProtection(p);breakCloak(p);
 const finish=()=>finishCombat(p,n,pvp);
 if(n.gateShielded){p.attack=false;io.to(p.id).emit('notice','El jefe está protegido: elimina los demás alienígenas');}
 else if(!p.v13){p.angle=Math.atan2(n.y-p.y,n.x-p.x);laser(p,n);const before={hp:n.hp,shield:n.shield};if(!adminTestDamage(p,n,pvp))damage(n,p.damage*(p.boost?.damage||1)*(pvp?damageFactor(p.honor):1));laserDamage(p,n,actualLaserDamage(before,n),n.type==='boss'?100:64,'laser',before);finish();}
 else if(!p.lasers){p.attack=false;io.to(p.id).emit('notice','Equipa un láser en el hangar');}
 else{p.shotPending=true;const ammo=p.ammo,count=p.lasers,traceStart=Date.now();if(p.combatTrace)combatTrace148.mark(p,'attempts',traceStart);const job=accounts.upgradedShot(p.accountId,ammo,count,'laser',{autoMineral:cpuEnabled(p,'NC-AWB'),aim:cpuEnabled(p,'AIM-02')}).then(shot=>{if(p.combatTrace)combatTrace148.mark(p,'dbMs',Date.now(),Date.now()-traceStart);const stock=shot?.stock??null;if(shot){applyMineralStats(p,shot.upgrades);for(const [code,quantity] of Object.entries(shot.resources||{}))io.to(p.id).emit('v13:ammoStock',{code,quantity});}
 if(stock===null){p.attack=false;io.to(p.id).emit('notice','Munición insuficiente');return;}
 io.to(p.id).emit('v13:ammoStock',{code:ammo,quantity:stock});
 if(closing||players.get(p.id)!==p||p.deadUntil||combatGateBlocked(p)||!sameZone(p,n)||portalProtected(p)||!p.attack||p.target!==n.id||distance(p,n)>600||(pvp?players.get(n.id)!==n||!canPvp(p,n):npcs.get(n.id)!==n)){if(p.combatTrace)combatTrace148.mark(p,'canceled',Date.now());return;}
 const result=salvo({...p,aimBoost:shot.aimBoost,accuracyFactor:(p.accuracyUntil>Date.now()?.6:1)*(1-(formationBonus(n.formation).evasion||0))*(1-(n.pilotBonus?.evasion||0))*(1+(p.pilotBonus?.accuracy||0)),damage:p.damage*(p.boost?.damage||1)*shot.factor*combatFactor(p,pvp)*(pvp?p.pilotBonus?.pvp||1:p.pilotBonus?.npc||1)*markFactor(p,n,Date.now())*incoming(n,Date.now())*(abilityActive(p,'prism',Date.now())?.75:1)*(abilityActive(n,'prism',Date.now())?.1:1)*(pvp?damageFactor(p.honor):1)},n,ammo,stock+count,Math.random());p.angle=Math.atan2(n.y-p.y,n.x-p.x);laser(p,n,ammo);if(!immune(n)){const before={hp:n.hp,shield:n.shield};let displayDamage=ammo==='SAB-50'?0:adminTestDamage(p,n,pvp);if(displayDamage>0){}else if(result.damage>0){displayDamage=protectDamage(n,result.damage);const resolved=hit(n,displayDamage,formationAbsorption(p,n));const shieldLoss=n.shield-resolved.shield;resolved.shield=Math.max(0,n.shield-shieldLoss*(n.weakenUntil>Date.now()?1.5:1)*(abilityActive(n,'fortress',Date.now())?.7:1));Object.assign(n,resolved);}else if(result.drained>0){const drained=protectDamage(n,result.drained);n.shield=Math.max(0,n.shield-drained);applyShieldRecovery8497(p,Math.min(p.maxShield,p.shield+drained));displayDamage=actualLaserDamage(before,n);}const applied=actualLaserDamage(before,n);if(applied>0)laserDamage(p,n,applied,n.type==='boss'?100:64,'laser',before);else reportLaserOutcome(p,n,result.damage>0||result.drained>0?'blocked':'miss');technologyLeech(p,n,before);if(pvp||applied>0)finish();}else reportLaserOutcome(p,n,'protected');
 }).catch(()=>{p.attack=false;io.to(p.id).emit('notice','No se pudo confirmar el consumo de munición');}).finally(()=>{p.shotPending=false;pending.delete(job);runAutoWeapons(p);});pending.add(job);}
 }}
 const npcPilotsByZone=groupByZone(players.values(),zoneOf),npcContext={now,sameZone,safeZone,cloaked:(p,t)=>abilityActive(p,'ultimate-cloak',t)};
 for(const p of players.values())recordNpcPilotTrail(p,now,zoneOf(p));
 const normalNPCs=[...npcs.values()].filter(n=>!n.titanEscortOf);const pursuit=createNpcPursuitSlots(normalNPCs,players,npcContext,distance,n=>!!MAPS[zoneOf(n)]&&!n.invasionId);
 for(const n of normalNPCs){if(n.hp<=0||n.empUntil>now){n.target=null;npcResetCombat(n);continue;}if(n.mapNPC&&!npcPilotsByZone.has(zoneOf(n))){n.target=null;npcResetCombat(n);continue;}let target=players.get(n.target);if(!npcPilotEligible(n,target,npcContext)||npcPursuitExpired(n,target,now,distance)){npcResetCombat(n);const detection=n.invasionId?15000:npcDetectionRange(n);target=detection>0?nearestEligible(n,npcPilotsByZone.get(zoneOf(n))||[],detection,p=>npcPilotEligible(n,p,npcContext)&&pursuit.available(n,p)):null;n.target=target?.id||null;}if(target){pursuit.claim(n,target);const nav=npcCombatNavigation(n,target,now,WORLD);const beforeX=n.x,beforeY=n.y;if(distance(n,nav.goal)>8)move(n,ggCubeGoal(n,nav.goal),dt*nav.scale);ggCubeClamp(n);const d=distance(n,target);if(npcCanFire(n,target)&&d>.01)n.angle=Math.atan2(target.y-n.y,target.x-n.x);n.aiSpeed=Math.round(Math.hypot(n.x-beforeX,n.y-beforeY)/Math.max(dt,.001));if(npcCanFire(n,target)&&d<npcAttackRange(n)&&now-n.lastShot>1100&&!safeZone(target)&&!(target.protectedUntil>now)){n.lastShot=now;summonTitanEscorts(n);if(target.petMode==='repair')setPetMode(target,'passive');if(hitGuardPet(n,target,now))continue;laser(n,target);if(Math.random()<(n.accuracyUntil>now?.6:1)*(1-(formationBonus(target.formation).evasion||0))*(1-(target.pilotBonus?.evasion||0)))damage(target,n.damage*(abilityActive(target,'prism',now)?.1:1),true);if(target.hp<=0&&!target.deadUntil){recordRankDeath(target);if(target.gate){saveGate(target,'death');continue;}target.deadUntil=now+3000;setPetMode(target,'off');target.attack=false;target.target=null;target.dest=null;io.to(target.id).emit('notice','Nave destruida. Reaparición en 3 segundos.');}}}else{npcResetCombat(n);if(!n.gateNPC){if(n.ggCubeHome||n.ggCubeParent){

    const center=n.ggCubeHome||
     npcs.get(n.ggCubeParent);

    if(center){

     if(distance(n,n.dest)<8||
        distance(n.dest,center)>150){

      const angle=Math.random()*Math.PI*2;

      n.dest={
       x:center.x+Math.cos(angle)*100,
       y:center.y+Math.sin(angle)*100
      };
     }

     move(n,ggCubeGoal(n,n.dest),dt*.35);
     ggCubeClamp(n);
    }

   }else{
    if(distance(n,n.dest)<8)n.dest=point();
    move(n,n.dest,dt);
   }}}}
 separateNpcPursuers(normalNPCs,players,npcContext,WORLD,dt);
 tickTitanEscorts(now,dt,npcContext);
 for(const n of npcs.values()){const p=players.get(n.target);if(npcPilotEligible(n,p,npcContext)&&npcCanFire(n,p)&&distance(n,p)>.01)n.angle=Math.atan2(p.y-n.y,p.x-n.x);}
 updateMines(now);updateDefense(now);tickUBA(now);tickInvasion(now);tickHitac(now);tickIce(now,dt);if(spaceballGame){const wasActive=spaceballGame.active;const goal=spaceball.advance(spaceballGame,now);if(goal?.cooperative)io.to('4-4').emit('notice','SPACEBALL COOPERATIVO: MMO + EIC + VRU | 30 CAJAS');
    else if(goal)io.to('4-4').emit('notice',(spaceballGame.active?'Spaceball: gol de ':'Spaceball: victoria de ')+['','MMO','EIC','VRU'][goal.scorer]);else if(wasActive&&!spaceballGame.active)io.emit('notice','Spaceball finalizado por tiempo');if(!spaceballGame.active&&!spaceballGame.boxes.size)spaceballGame=null;}
 if(tick%10===0&&players.size){const progressByGate=new Map();for(const p of players.values()){const g=p.gate;if(!g||g.closed||g.completed||p.gateWaiting||p.gatePending)continue;if(!progressByGate.has(g))progressByGate.set(g,waveProgress(WAVES[g.gate]?.[g.wave],g.kills||[],g.observedKills||[]));const progress=progressByGate.get(g);if(progress)io.to(p.id).volatile.emit('v195:gateProgress',{gate:g.gate,wave:g.wave+1,lives:g.lives,...progress});}}
 if(now>=checkpointAt){checkpointAt=now+5000;saveLiveEvents();}if(snapshotCadence.broadcast(++tick)&&players.size){snapshotStarted=performance.now();const zones=buildZoneSnapshots({players:players.values(),npcs:npcs.values(),mines:mines.values(),boxesForZone:zone=>MAPS[zone]?boxes.inZone(zone):[],zoneOf,publicPlayer,isHidden:p=>!!p.ubaReturn&&p.hp<=0,common:zone=>({time:now,pirateApisZeus:pirateEventsForDay(new Date(now)).apisZeus,map:zone.startsWith('uba:')?'UBA':MAPS[zone]?zone:null,spaceball:zone==='4-4'?spaceballView(now):null,hitac:hitacView(zone),ice:iceView(zone),base:homeBase(zone,WORLD.w,WORLD.h),portals:MAPS[zone]?[...physicalPortals239(zone,WORLD.w,WORLD.h),...invasionPortal(zone)]:[]})});for(const z of zones.values())for(const viewer of z.viewers){if(!snapshotCadence.due(viewer,tick))continue;stateDelivery.opportunities++;const socket=io.sockets.sockets.get(viewer.id);if(!socket){stateDelivery.missingSocket++;continue;}const modern=socket.handshake.auth?.stateProtocol===80;
 if(modern&&(!socket.conn.transport.writable||socket.conn.writeBuffer.length)){stateDelivery.backpressureSkipped++;continue;}
 const snapshot={...snapshotFor(z,viewer),extras:extraView(viewer)};
 if(modern){let enc=stateEncoders.get(viewer);if(!enc){enc=networkEncoder();stateEncoders.set(viewer,enc);}const frame=enc.encode(snapshot,zoneOf(viewer));if(frame.f){stateDelivery.keyframeAttempts++;socket.emit('state',frame);}else{stateDelivery.deltaAttempts++;socket.volatile.emit('state',frame);}}else{stateDelivery.legacyAttempts++;socket.volatile.emit('state',snapshot);}}}tickMetrics.record(tickStarted,performance.now(),snapshotStarted);},50);
 const close=onceAsync(async()=>{closing=true;clearInterval(loop);

 /* POSITION_SHUTDOWN_RC052 */
 const positionJobsRC052=[];

 for(const pilot of players.values()){
  const job=checkpointPosition(pilot,true);
  if(job)positionJobsRC052.push(job);
 }

 const positionResultsRC052=
  await Promise.allSettled(positionJobsRC052);

 const positionErrorsRC052=
  positionResultsRC052.filter(r=>r.status==='rejected');

 console.log(
  '[RC05.2] Posiciones guardadas:',
  positionResultsRC052.length-positionErrorsRC052.length,
  'Errores:',positionErrorsRC052.length
 );

clearInterval(maintenance);clearInterval(calendarTimer);clearInterval(rankingTimer);clearInterval(boosterSync);for(const t of timers)clearTimeout(t);await new Promise(resolve=>io.close(resolve));await drainPending(pending);await saveLiveEvents();await accounts.close();});return{app,server,io,close,performanceStats:tickMetrics.stats,stateDeliveryStats:()=>({...stateDelivery})};}
 if(require.main===module){const accounts=createAccounts(process.env.DATABASE_URL);accounts.ready().then(async()=>{const savedEvents=await accounts.loadLiveEvents();const game=createGame({accounts,savedEvents}),PORT=process.env.PORT||3000;game.server.listen(PORT,'0.0.0.0',()=>console.log(`GOLD GAMING escuchando en ${PORT}`));for(const sig of ['SIGTERM','SIGINT'])process.once(sig,()=>game.close().then(()=>process.exit(0)));}).catch(async e=>{console.error('No se pudo conectar a PostgreSQL:',e.code||e.message);await accounts.close();process.exitCode=1;});}module.exports={createGame,WORLD,SHIPS};
