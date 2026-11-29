'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {npcPilotEligible}=require('../gate-npc-v196');
test('NPCs respect combat phases, cloaking and instance membership',()=>{
 const n={zone:'gate:a',gateNPC:true};
 const p={zone:n.zone,hp:100,gate:{wave:0,launchedWave:0}};
 const ctx={now:100,sameZone:(a,b)=>a.zone===b.zone,safeZone:p=>!!p.safe,cloaked:p=>!!p.ultimateCloak};
 assert.equal(npcPilotEligible(n,p,ctx),true);
 for(const key of ['countdownPending','closed','completed','transition'])assert.equal(npcPilotEligible(n,{...p,gate:{...p.gate,[key]:true}},ctx),false);
 for(const key of ['gatePending','gateWaiting','deadUntil','cloaked','safe','ultimateCloak'])assert.equal(npcPilotEligible(n,{...p,[key]:true},ctx),false);
 assert.equal(npcPilotEligible(n,{...p,hp:0},ctx),false);
 assert.equal(npcPilotEligible(n,{...p,zone:'gate:b'},ctx),false);
 assert.equal(npcPilotEligible(n,{...p,gate:{wave:1,launchedWave:0}},ctx),false);
 assert.equal(npcPilotEligible(n,{...p,gate:null},ctx),false);
 assert.equal(npcPilotEligible({zone:'1-2'},{zone:'1-2',hp:100},ctx),true);
 assert.equal(npcPilotEligible(n,null,ctx),false);
});
test('normal map limits pursuit per pilot, releases slots and does not cap gate waves',()=>{
 const {createNpcPursuitSlots,NORMAL_PURSUIT_LIMIT}=require('../gate-npc-v196');
 assert.equal(NORMAL_PURSUIT_LIMIT,4);
 const a={id:'a',x:0,zone:'1-2',hp:100},b={id:'b',x:10,zone:'1-2',hp:100},g={id:'g',x:0,zone:'gate:g',hp:100,gate:{wave:0,launchedWave:0}};
 const players=new Map([[a.id,a],[b.id,b],[g.id,g]]);
 const ctx={now:100,sameZone:(n,p)=>n.zone===p.zone,safeZone:()=>false,cloaked:()=>false};
 const distance=(n,p)=>Math.abs(n.x-p.x),normal=n=>n.zone==='1-2';
 const aliens=Array.from({length:7},(_,i)=>({id:'n'+i,x:i+1,zone:'1-2',hp:100,target:'a'}));
 const gates=Array.from({length:12},(_,i)=>({id:'g'+i,x:i,zone:'gate:g',hp:100,gateNPC:true,target:'g'}));
 let slots=createNpcPursuitSlots([...aliens,...gates],players,ctx,distance,normal);
 assert.equal(aliens.filter(n=>n.target==='a').length,4);
 assert.equal(slots.available(aliens[6],a),false);
 assert.equal(slots.available(aliens[6],b),true);
 for(const n of gates){assert.equal(slots.available(n,g),true);slots.claim(n,g);}
 assert.equal(gates.filter(n=>n.target==='g').length,12);
 aliens[0].hp=0;
 slots=createNpcPursuitSlots([...aliens,...gates],players,ctx,distance,normal);
 assert.equal(slots.available(aliens[6],a),true);
 slots.claim(aliens[6],a);
 assert.equal(slots.available(aliens[5],a),false);
});

test('pursuit goals stay separate, follow the moving pilot and respect map edges',()=>{
 const {createNpcFlightSlots}=require('../gate-npc-v196');
 const p={id:'p',x:1000,y:1000,hp:100,zone:'1-2'},players=new Map([[p.id,p]]);
 const ctx={now:100,sameZone:(a,b)=>a.zone===b.zone,safeZone:()=>false,cloaked:()=>false};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),world={w:3000,h:3000};
 const aliens=Array.from({length:4},(_,i)=>({id:'n'+i,target:'p',x:1400,y:1000,hp:100,zone:p.zone}));
 let slots=createNpcFlightSlots(aliens,players,ctx,distance,world);
 const goals=aliens.map(n=>slots.goal(n,p));
 for(let i=0;i<goals.length;i++)for(let j=i+1;j<goals.length;j++)assert.ok(distance(goals[i],goals[j])>60);
 p.x+=100;slots=createNpcFlightSlots(aliens,players,ctx,distance,world);
 for(let i=0;i<aliens.length;i++){const q=slots.goal(aliens[i],p);assert.ok(Math.abs(q.x-goals[i].x-100)<1e-6);assert.equal(q.y,goals[i].y);}
 p.x=p.y=25;slots=createNpcFlightSlots(aliens,players,ctx,distance,world);
 for(const n of aliens){const q=slots.goal(n,p);assert.ok(q.x>=25&&q.y>=25&&q.x<=2975&&q.y<=2975);}
});

test('overlapping pursuers separate during actual moving pursuit, without moving frozen NPCs',()=>{
 const {createNpcFlightSlots,separateNpcPursuers}=require('../gate-npc-v196');
 const p={id:'p',x:1600,y:1600,hp:100,zone:'1-2'},players=new Map([[p.id,p]]);
 const ctx={now:100,sameZone:(a,b)=>a.zone===b.zone,safeZone:()=>false,cloaked:()=>false};
 const world={w:5000,h:5000},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const ns=Array.from({length:4},(_,i)=>({id:String(i),target:p.id,x:1300,y:1600,hp:100,zone:p.zone}));
 const min=()=>Math.min(...ns.flatMap((a,i)=>ns.slice(i+1).map(b=>dist(a,b))));
 for(let t=0;t<40;t++)separateNpcPursuers(ns,players,ctx,world,.05);
 assert.ok(min()>159);
 for(let t=0;t<180;t++){
  p.x+=10;p.y+=Math.sin(t/20)*4;
  const slots=createNpcFlightSlots(ns,players,ctx,dist,world);
  for(const n of ns){const q=slots.goal(n,p),k=Math.min(1,12/Math.max(dist(n,q),1));n.x+=(q.x-n.x)*k;n.y+=(q.y-n.y)*k;}
  separateNpcPursuers(ns,players,ctx,world,.05);
  if(t>20)assert.ok(min()>150);
 }
 const frozen={...ns[0],x:100,y:100,freezeUntil:1000},other={...ns[1],x:100,y:100};
 for(let t=0;t<30;t++)separateNpcPursuers([frozen,other],players,ctx,world,.05);
 assert.equal(frozen.x,100);assert.equal(frozen.y,100);assert.ok(dist(frozen,other)>159);
});

test('pursuers retain world goals until individual reaction times elapse and vary their maneuvers',()=>{
 const {npcNavigation}=require('../gate-npc-v196');
 const n={id:'npc1',x:500,y:500,speed:400},p={id:'pilot',x:800,y:500,speed:300},w={w:5000,h:5000};
 const slot=()=>({x:p.x-270,y:p.y});
 let q=npcNavigation(n,p,slot(),0,w),period=n.navigation.period;
 assert.ok(period>=350&&period<=750);assert.deepEqual(q.goal,{x:500,y:500});assert.ok(q.scale*n.speed<=p.speed*.78+1e-8);
 p.x+=200;q=npcNavigation(n,p,slot(),period-1,w);assert.equal(q.goal.x,500);
 q=npcNavigation(n,p,slot(),period,w);const old={...q.goal};p.x+=200;
 q=npcNavigation(n,p,slot(),period+100,w);assert.deepEqual(q.goal,old);
 const goals=new Set();for(let i=2;i<30;i++){q=npcNavigation(n,p,slot(),period*i,w);goals.add(JSON.stringify(q.goal));}
 assert.ok(goals.size>20);
});

test('already attacking NPCs cannot react to a new pilot movement before their individual delay',()=>{
 const {recordNpcPilotTrail,npcNavigation}=require('../gate-npc-v196');
 const w={w:5000,h:5000},p={id:'p',x:1000,y:1000,speed:400},control={...p};
 const n={id:'n1',x:730,y:1000,speed:200},other={...n};
 const slot=p=>({x:p.x-270,y:p.y});
 for(let t=0;t<=2000;t+=50){
  recordNpcPilotTrail(p,t,'1-2');recordNpcPilotTrail(control,t,'1-2');
  npcNavigation(n,p,slot(p),t,w);npcNavigation(other,control,slot(control),t,w);
 }
 const delay=n.navigation.reaction;assert.ok(delay>=900&&delay<=1400);
 let detection=null,changed=null;
 for(let t=2050;t<=5000;t+=50){
  p.x+=20;recordNpcPilotTrail(p,t,'1-2');recordNpcPilotTrail(control,t,'1-2');
  const a=npcNavigation(n,p,slot(p),t,w),b=npcNavigation(other,control,slot(control),t,w);
  if(t<2050+delay){assert.equal(a.observed.x,1000);assert.deepEqual(a.goal,b.goal);}
  if(a.observed.x>1000&&detection===null)detection=t;
  if(a.goal.x!==b.goal.x&&changed===null)changed=t;
 }
 assert.ok(detection>=2050+delay&&detection<=2100+delay);
 assert.ok(changed>=detection&&changed<=detection+n.navigation.period+50);
 assert.ok(p.npcTrail.length<=128);
 recordNpcPilotTrail(p,5050,'2-1');assert.equal(p.npcTrail.length,1);
});

test('autonomous combat flight reacts only after independent delays and keeps maneuvering against a stationary pilot',()=>{
 const {recordNpcPilotTrail,npcCombatNavigation}=require('../gate-npc-v196');
 const w={w:6000,h:6000},p={id:'p',x:2000,y:2000},control={...p};
 const n={id:'alien-3',target:p.id,x:2250,y:2000,speed:180},other={...n};
 const move=(n,q)=>{const dx=q.goal.x-n.x,dy=q.goal.y-n.y,d=Math.hypot(dx,dy),k=Math.min(1,n.speed*q.scale*.05/Math.max(d,1));n.x+=dx*k;n.y+=dy*k;};
 const modes=new Set();let detected=null,changed=null,travel=0,maxRange=0,shots=0,lastShot=-1100;
 for(let t=0;t<=30000;t+=50){
  if(t>=10000&&t<11200)p.x+=15;
  recordNpcPilotTrail(p,t,'1-2');recordNpcPilotTrail(control,t,'1-2');
  const q=npcCombatNavigation(n,p,t,w),r=npcCombatNavigation(other,control,t,w);
  if(t>=10000&&q.observed.x>2000&&detected===null)detected=t;
  if(t>=10000&&(q.goal.x!==r.goal.x||q.goal.y!==r.goal.y)&&changed===null)changed=t;
  if(t>=10000&&t<10000+n.combatAI.reaction){assert.deepEqual(q.goal,r.goal);assert.equal(n.x,other.x);assert.equal(n.y,other.y);}
  const range=Math.hypot(n.x-p.x,n.y-p.y);
  if(t<10000){modes.add(q.mode);maxRange=Math.max(maxRange,range);if(range<460&&t-lastShot>1100){shots++;lastShot=t;}}
  const x=n.x,y=n.y;move(n,q);move(other,r);if(t<10000)travel+=Math.hypot(n.x-x,n.y-y);
 }
 assert.ok(n.combatAI.reaction>=1800&&n.combatAI.reaction<=2800);
 assert.ok(detected>=10000+n.combatAI.reaction);assert.ok(changed>=detected);
 assert.ok(changed<14000);assert.ok(travel>600);assert.ok(maxRange<460);assert.ok(shots>=8);
 assert.ok(modes.has('orbit'));assert.ok(modes.has('cross'));assert.equal(n.target,p.id);
 assert.ok(p.npcTrail.length<=128);
});
test('autonomous NPCs have different decision schedules and keep goals in bounds',()=>{
 const {recordNpcPilotTrail,npcCombatNavigation,separateNpcPursuers}=require('../gate-npc-v196');
 const w={w:5000,h:5000},p={id:'p',x:100,y:100,hp:100,zone:'1-2'};
 const ns=Array.from({length:4},(_,i)=>({id:'alien-'+i,x:400,y:400+i*160,speed:180,hp:100,target:p.id,zone:p.zone}));
 const ctx={now:100,sameZone:(a,b)=>a.zone===b.zone,safeZone:()=>false,cloaked:()=>false};
 const players=new Map([[p.id,p]]);
 for(let t=0;t<10000;t+=50){recordNpcPilotTrail(p,t,p.zone);ctx.now=t;
  for(const n of ns){const q=npcCombatNavigation(n,p,t,w);assert.ok(q.goal.x>=25&&q.goal.x<=4975&&q.goal.y>=25&&q.goal.y<=4975);const dx=q.goal.x-n.x,dy=q.goal.y-n.y,k=Math.min(1,n.speed*q.scale*.05/Math.max(Math.hypot(dx,dy),1));n.x+=dx*k;n.y+=dy*k;}
  separateNpcPursuers(ns,players,ctx,w,.05);
 }
 assert.ok(new Set(ns.map(n=>n.combatAI.reaction)).size>1);
 assert.ok(new Set(ns.map(n=>JSON.stringify(n.combatAI.goal))).size>1);
});

test('combat profiles retain distinct species speed and maneuver cadence',()=>{
 const {npcCombatProfile,npcCombatNavigation,recordNpcPilotTrail}=require('../gate-npc-v196');
 const w={w:12000,h:8000},p={id:'p',x:5000,y:4000},ns=[{id:'a',speed:100,x:5250,y:4000},{id:'b',speed:280,x:5250,y:4000},{id:'c',speed:600,x:5250,y:4000}];
 const profiles=ns.map(n=>npcCombatProfile(n));
 assert.deepEqual(profiles.map(p=>p.kind),['heavy','medium','fast']);
 assert.ok(profiles[0].decision>profiles[1].decision&&profiles[1].decision>profiles[2].decision);
 let travelled=[0,0,0];
 for(let t=0;t<10000;t+=50){recordNpcPilotTrail(p,t,'1-2');
  for(let i=0;i<ns.length;i++){const n=ns[i],q=npcCombatNavigation(n,p,t,w),dx=q.goal.x-n.x,dy=q.goal.y-n.y,k=Math.min(1,n.speed*q.scale*.05/Math.max(1,Math.hypot(dx,dy)));
   const d=Math.hypot(dx*k,dy*k);assert.ok(d<=n.speed*.05+1e-8);travelled[i]+=d;n.x+=dx*k;n.y+=dy*k;
  }
 }
 assert.ok(travelled.every(d=>d>250));assert.ok(travelled[2]>travelled[0]);
});
test('pursuit retention uses delayed observation before releasing a distant target',()=>{
 const {recordNpcPilotTrail,npcPursuitExpired}=require('../gate-npc-v196');
 const p={x:1000,y:1000},n={x:1100,y:1000,combatAI:{reaction:2300}},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 for(let t=0;t<=3000;t+=50)recordNpcPilotTrail(p,t,'1-2');
 p.x=2200; // use several samples so this is travel, not a teleport
 p.x=1600;recordNpcPilotTrail(p,3050,'1-2');p.x=2200;recordNpcPilotTrail(p,3100,'1-2');
 assert.equal(npcPursuitExpired(n,p,3100,dist),false);
 for(let t=3150;t<=5500;t+=50)recordNpcPilotTrail(p,t,'1-2');
 assert.equal(npcPursuitExpired(n,p,5500,dist),true);
});

test('classic passive and semi-passive aliens retaliate only when provoked',()=>{
 const {npcInteraction,npcDetectionRange,npcCanFire,npcProvoked,npcResetCombat}=require('../gate-npc-v196');
 const p={id:'p'},other={id:'q'};
 for(const name of ['Streuner','Kristallon','Cubikon']){
  const n={name,speed:250};
  assert.equal(npcCanFire(n,p),false);
  assert.equal(npcInteraction(n),name==='Streuner'?'passive':'semi-passive');
  assert.equal(npcDetectionRange(n)>0,name!=='Streuner');
  npcProvoked(n,p);assert.equal(n.target,p.id);assert.equal(npcCanFire(n,p),true);assert.equal(npcCanFire(n,other),false);
  npcResetCombat(n);assert.equal(npcCanFire(n,p),false);
 }
 for(const n of [{name:'Lordakia'},{name:'Saimon'},{name:'Mordon'},{name:'Streuner',gateNPC:true}]){
  assert.equal(npcInteraction(n),'aggressive');assert.equal(npcCanFire(n,p),true);assert.ok(npcDetectionRange(n)>0);
 }
});
test('circling preserves a player-only attack band and movement remains within species speed',()=>{
 const {npcAttackRange,npcCombatNavigation,recordNpcPilotTrail,npcProvoked}=require('../gate-npc-v196');
 const p={id:'p',x:6000,y:4000},w={w:12000,h:8000};
 for(const [name,speed] of [['Streuner',280],['Kristallon',250],['Interceptor',600],['Sibelon',100]]){
  const n={id:name,name,speed,x:6250,y:4000};npcProvoked(n,p);
  const range=npcAttackRange(n);assert.ok(range>=450&&range<=550);assert.ok(range<600);
  let path=0,shots=0,lastShot=-1100;
  for(let t=0;t<=15000;t+=50){
   recordNpcPilotTrail(p,t,'1-2');const q=npcCombatNavigation(n,p,t,w),dx=q.goal.x-n.x,dy=q.goal.y-n.y;
   const k=Math.min(1,speed*q.scale*.05/Math.max(1,Math.hypot(dx,dy)));const step=Math.hypot(dx*k,dy*k);
   assert.ok(step<=speed*.05+1e-8);path+=step;n.x+=dx*k;n.y+=dy*k;
   if(Math.hypot(n.x-p.x,n.y-p.y)<range&&t-lastShot>1100){shots++;lastShot=t;}
  }
  assert.ok(path>400);assert.ok(shots>=9);
 }
});
