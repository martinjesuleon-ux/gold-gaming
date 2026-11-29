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
 assert.ok(p.npcTrail.length<=64);
 recordNpcPilotTrail(p,5050,'2-1');assert.equal(p.npcTrail.length,1);
});
