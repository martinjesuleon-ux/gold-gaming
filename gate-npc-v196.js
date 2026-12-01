'use strict';
// Gate NPCs only engage pilots in an active combat phase of their own instance.
function gatePilotEligible(n,p){
 if(!n?.gateNPC)return true;
 const g=p?.gate;
 return !!g&&!g.closed&&!g.completed&&!g.countdownPending&&!g.transition&&!p.gatePending&&!p.gateWaiting&&!p.deadUntil&&p.hp>0&&g.launchedWave===g.wave;
}
function npcPilotEligible(n,p,{now,sameZone,safeZone,cloaked}){
 return !!p&&p.hp>0&&!p.deadUntil&&(!p.gatePending||!!p.portalJump239)&&!p.cloaked&&!cloaked(p,now)&&sameZone(n,p)&&!safeZone(p)&&gatePilotEligible(n,p);
}
// Normal-map pursuit cap is per pilot, not per zone. Gate waves remain unlimited.
const NORMAL_PURSUIT_LIMIT=4;
function createNpcPursuitSlots(npcs,players,ctx,distance,isNormalMap){
 const occupied=new Map();
 const limited=n=>!n.gateNPC&&isNormalMap(n);
 const key=p=>p.id;
 const eligible=(n,p)=>npcPilotEligible(n,p,ctx)&&!npcPursuitExpired(n,p,ctx.now,distance);
 // Preserve existing eligible pursuers first; if a mass taunt overfills the
 // cap, retain the nearest four (with stable ordering for ties).
 const groups=new Map();
 for(const n of npcs){
  if(!limited(n)||!n.target)continue;
  const p=players.get(n.target);
  if(n.hp<=0||n.empUntil>ctx.now||!eligible(n,p)){n.target=null;continue;}
  if(!groups.has(key(p)))groups.set(key(p),[]);
  groups.get(key(p)).push(n);
 }
 for(const [id,list] of groups){
  const p=players.get(id);
  list.sort((a,b)=>distance(a,p)-distance(b,p));
  const keep=list.slice(0,NORMAL_PURSUIT_LIMIT);
  occupied.set(id,new Set(keep));
  for(const n of list.slice(NORMAL_PURSUIT_LIMIT))n.target=null;
 }
 return {
  available(n,p){const set=occupied.get(key(p));return !limited(n)||!set||set.has(n)||set.size<NORMAL_PURSUIT_LIMIT;},
  claim(n,p){if(!limited(n))return;if(!occupied.has(key(p)))occupied.set(key(p),new Set());occupied.get(key(p)).add(n);}
 };
}

const FLIGHT_SLOTS=[{r:270,n:14},{r:355,n:18},{r:420,n:22},{r:185,n:10}]
 .flatMap(({r,n},ring)=>Array.from({length:n},(_,i)=>({r,a:(i+(ring%2)*.5)*2*Math.PI/n})));
function createNpcFlightSlots(npcs,players,ctx,distance,world){
 const groups=new Map();
 const group=p=>{let g=groups.get(p.id);if(!g){g=new Map();groups.set(p.id,g);}return g;};
 const point=(p,i)=>{const s=FLIGHT_SLOTS[i];return {x:p.x+Math.cos(s.a)*s.r,y:p.y+Math.sin(s.a)*s.r};};
 const inside=q=>q.x>=25&&q.x<=world.w-25&&q.y>=25&&q.y<=world.h-25;
 for(const n of npcs){
  const p=players.get(n.target),i=n.flightSlot?.index;
  if(n.hp<=0||n.empUntil>ctx.now||!npcPilotEligible(n,p,ctx)||(!n.gateNPC&&distance(n,p)>1000)||n.flightSlot?.target!==p.id||!Number.isInteger(i)||!FLIGHT_SLOTS[i]||!inside(point(p,i)))continue;
  const g=group(p);if(!g.has(i))g.set(i,n);
 }
 return {goal(n,p){
   const g=group(p),old=n.flightSlot;
   if(old?.target===p.id&&g.get(old.index)===n)return point(p,old.index);
   let best=-1,score=Infinity;const a=Math.atan2(n.y-p.y,n.x-p.x);
   for(let i=0;i<FLIGHT_SLOTS.length;i++){
    if(g.has(i))continue;
    const s=FLIGHT_SLOTS[i],q=point(p,i);if(!inside(q))continue;
    const angular=Math.abs(Math.atan2(Math.sin(a-s.a),Math.cos(a-s.a)));
    const cost=angular*145+Math.abs(s.r-270)*1.1;
    if(cost<score){score=cost;best=i;}
   }
   if(best<0){n.flightSlot=null;return {x:Math.max(25,Math.min(world.w-25,p.x+270*Math.cos(a))),y:Math.max(25,Math.min(world.h-25,p.y+270*Math.sin(a)))};}
   n.flightSlot={target:p.id,index:best};g.set(best,n);return point(p,best);
 }};
}


 // Resolve actual overlap after pursuit movement, not just the desired destinations.
 // Only active pursuers of the same pilot participate; frozen units stay stationary.
function separateNpcPursuers(npcs,players,ctx,world,dt){
 const groups=new Map(),step=Math.min(.1,Math.max(0,dt||0))*220;
 if(!step)return;
 for(const n of npcs){
  const p=players.get(n.target);
  if(n.hp<=0||n.empUntil>ctx.now||!npcPilotEligible(n,p,ctx))continue;
  if(!groups.has(p.id))groups.set(p.id,[]);
  groups.get(p.id).push(n);
 }
 const bound=(v,max)=>Math.max(25,Math.min(max-25,v));
 const radius=n=>n.type==='boss'?110:80;
 const mobility=n=>n.freezeUntil>ctx.now?0:n.mineSlowUntil>ctx.now?.5:n.slowUntil>ctx.now?.7:1;
 for(const [id,list] of groups){
  if(list.length<2)continue;
  const p=players.get(id);
  for(let pass=0;pass<3;pass++)for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const a=list[i],b=list[j],min=radius(a)+radius(b);
   let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
   if(d>=min)continue;
   if(d<.001){
    const anchor=a.combatAI?.anchor||a.navigation?.observed||p;
    const bearing=Math.atan2(a.y-anchor.y,a.x-anchor.x)+Math.PI/2+(i+j)*.618;
    dx=Math.cos(bearing);dy=Math.sin(bearing);d=0;
   }else{dx/=d;dy/=d;}
   const wa=mobility(a),wb=mobility(b),total=wa+wb;if(!total)continue;
   const correction=Math.min(min-d,step);
   const ax=bound(a.x-dx*correction*wa/total,world.w),ay=bound(a.y-dy*correction*wa/total,world.h);
   const bx=bound(b.x+dx*correction*wb/total,world.w),by=bound(b.y+dy*correction*wb/total,world.h);
   a.x=ax;a.y=ay;b.x=bx;b.y=by;
  }
  for(const n of list){if(n.combatAI)continue;const aim=n.navigation?.observed||p;n.angle=Math.atan2(aim.y-n.y,aim.x-n.x);}
 }
}



 // Record actual positions, not click intent. A pursuer cannot observe a move
 // until its individual reaction delay has elapsed.
function recordNpcPilotTrail(p,now,zone){
 if(!Number.isFinite(now)||!Number.isFinite(p.x)||!Number.isFinite(p.y))return;
 const last=p.npcTrail?.at(-1);
 if(!last||last.zone!==zone||now<last.t||now-last.t>500||Math.hypot(p.x-last.x,p.y-last.y)>1100||p.deadUntil){
  p.npcTrail=[{x:p.x,y:p.y,t:now,zone}];return;
 }
 if(now===last.t)return;
 p.npcTrail.push({x:p.x,y:p.y,t:now,zone});
 while(p.npcTrail.length>1&&(p.npcTrail.length>128||p.npcTrail[1].t<now-5000))p.npcTrail.shift();
}
function delayedNpcPilot(p,now,delay){
 const trail=p.npcTrail;if(!trail?.length)return {x:p.x,y:p.y};
 const cutoff=now-delay;
 for(let i=trail.length-1;i>=0;i--)if(trail[i].t<=cutoff)return trail[i];
 return trail[0];
}

 // Each pursuer owns a delayed observation and a maneuver cadence.
 // Holding world-space goals prevents the formation from moving rigidly with its target.
function npcNavigation(n,p,slot,now,world){
 let v=n.navigation;
 if(!v||v.target!==p.id||now<v.last||now-v.last>2000){
  let seed=0;for(const c of String(n.id))seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  const period=350+seed%401,dir=seed%2?1:-1,reaction=900+seed%501;
  v=n.navigation={target:p.id,seed,period,dir,reaction,step:0,anchor:delayedNpcPilot(p,now,reaction),next:now+period,last:now,goal:{x:n.x,y:n.y}};
 }
 v.last=now;
 const observed=delayedNpcPilot(p,now,v.reaction);v.observed=observed;
 if(now>=v.next){
  const a=p.npcTrail?.length?observed:v.anchor;v.anchor=observed;v.step++;
  const fixed=n.flightSlot?.target===p.id?FLIGHT_SLOTS[n.flightSlot.index]:null;
  const dx=slot.x-p.x,dy=slot.y-p.y,bearing=fixed?.a??Math.atan2(dy,dx),base=fixed?.r??Math.hypot(dx,dy);
  const phase=v.seed%628/100+v.step*.24*v.dir;
  const sweep=Math.sin(phase)*.95+Math.sin(phase*.43)*.35;
  const cross=(v.step+v.seed%13)%17===0;
  const r=cross?Math.max(85,base*.33):Math.max(125,base+Math.sin(phase*1.3)*65);
  const heading=bearing+sweep+(cross?Math.PI:0);
  const bound=(x,max)=>Math.max(25,Math.min(max-25,x));
  v.goal={x:bound(a.x+Math.cos(heading)*r,world.w),y:bound(a.y+Math.sin(heading)*r,world.h)};
  v.next=now+v.period;
 }
 const scale=n.gateNPC?1:Math.min(.86,Number.isFinite(p.speed)&&p.speed>0&&n.speed>0?Math.max(.35,p.speed*.78/n.speed):.86);
 return {goal:v.goal,scale,observed};
}


 // Autonomous combat flight: movement and weapon tracking are independent.
 // Decisions use only delayed world coordinates, never the current mouse or pilot position.
 // Combat movement uses the species' own base speed. Fast species turn sooner;
// heavy species choose shorter, less frequent maneuvers. Weapon range stays unchanged.

// Explicit species interactions for classic maps; gates retain their combat rules.
function npcInteraction(n){
 if(n.gateNPC)return 'aggressive';
 const name=String(n.name||'');
 if(['Streuner','Boss Streuner'].includes(name))return 'semi-passive';
 if(['Kristallon','Boss Kristallon','Uber-Kristallon','Cubikon'].includes(name))return 'semi-passive';
 return 'aggressive';
}
function npcDetectionRange(n){
 if(n.gateNPC)return Infinity;
 if(npcInteraction(n)==='passive')return 0;
 return n.type==='boss'?850:npcInteraction(n)==='semi-passive'?650:310;
}
function npcProvoked(n,p){
 n.provokedBy=p.id;n.target=p.id;
}
function npcCanFire(n,p){
 return npcInteraction(n)==='aggressive'||n.provokedBy===p.id;
}
function npcAttackRange(n){
 if(n.gateNPC||!n.name)return 460;
 const speed=Number(n.speed)||0;
 if(speed<=250&&/kristallon|cubikon|sibelon|lordakium|devolarium/i.test(n.name))return 520;
 if(speed>=350||/kristallin/i.test(n.name))return 450;
 return 480;
}
function npcResetCombat(n){
 n.navigation=null;n.flightSlot=null;n.combatAI=null;n.provokedBy=null;n.aiSpeed=0;
}

function npcCombatProfile(n){
 const speed=Math.max(0,Number(n.speed)||0);
 if(n.name&&!n.gateNPC){const range=npcAttackRange(n),kind=speed<=200?'heavy':speed>=350?'fast':'medium';return {kind,radius:range-95,approach:range-65,orbitScale:kind==='heavy'?.82:kind==='fast'?.73:.78,arc:kind==='heavy'?.58:kind==='fast'?1.05:.8,decision:kind==='heavy'?650:kind==='fast'?250:360};}
 if(speed<=50)return {kind:'heavy',radius:220,approach:175,orbitScale:.8,arc:.65,decision:650};
 if(speed<=200)return {kind:'heavy',radius:265,approach:235,orbitScale:.85,arc:.8,decision:500};
 if(speed>=350)return {kind:'fast',radius:215,approach:150,orbitScale:.68,arc:1.4,decision:230};
 return {kind:'medium',radius:245,approach:185,orbitScale:.76,arc:1.05,decision:330};
}
function npcPursuitExpired(n,p,now,distance){
 if(n.gateNPC)return false;
 return !p||distance(n,p)>1000;
}
function npcCombatNavigation(n,p,now,world){
  let ai=n.combatAI;
  if(!ai||ai.target!==p.id||now<ai.last||now-ai.last>2000){
   let seed=2166136261;for(const c of String(n.id))seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
   const reaction=120+seed%131,seen=delayedNpcPilot(p,now,reaction);
   ai=n.combatAI={target:p.id,seed,reaction,dir:seed%2?1:-1,step:0,last:now,anchor:{x:seen.x,y:seen.y},goal:{x:n.x,y:n.y},next:now,mode:'observe'};
  }
  ai.last=now;
  const profile=npcCombatProfile(n);ai.profile=profile.kind;
  const seen=delayedNpcPilot(p,now,ai.reaction);
  const random=()=>{ai.seed=(Math.imul(ai.seed,1664525)+1013904223)>>>0;return ai.seed/4294967296;};
  const bound=(v,max)=>Math.max(25,Math.min(max-25,v));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  if(npcCanFire(n,p)&&dist(n,p)>profile.radius+45){const angle=Math.atan2(n.y-p.y,n.x-p.x);ai.goal={x:bound(p.x+Math.cos(angle)*profile.approach,world.w),y:bound(p.y+Math.sin(angle)*profile.approach,world.h)};ai.anchor={x:p.x,y:p.y};ai.mode='pursue';ai.scale=1;ai.next=now;return {goal:ai.goal,scale:1,observed:p,mode:ai.mode};}
  if(now>=ai.next){
   const old=ai.anchor,delta=dist(seen,old);
   if(delta>45)ai.anchor={x:seen.x,y:seen.y};
   const a=ai.anchor,d=dist(n,a),remaining=dist(n,ai.goal);
   // A target that has actually moved, after the reaction delay, gets a fresh intercept.
   // Otherwise finish the current maneuver rather than recomputing a formation each tick.
   if(delta>45||remaining<18||now>=ai.expires||ai.mode==='observe'){
    ai.step++;
    const angle=Math.atan2(n.y-a.y,n.x-a.x);
    const far=d>profile.radius+65,close=d<100;
    const cross=!far&&!close&&ai.step%4===0&&npcCanFire(n,p);
    if(!far&&!close&&ai.step%5===0)ai.dir*=-1;
    const heading=angle+(far?0:close?.65*ai.dir:cross?Math.PI+ai.dir*.18:ai.dir*(profile.arc+random()*.55));
    const radius=far?profile.approach+random()*25:cross?Math.min(235,profile.radius*.55):profile.radius-25+random()*50;
    ai.goal={x:bound(a.x+Math.cos(heading)*radius,world.w),y:bound(a.y+Math.sin(heading)*radius,world.h)};
    ai.mode=far?'pursue':cross?'cross':'orbit';
    ai.scale=far?1:profile.orbitScale*(.9+random()*.18);
    ai.expires=now+Math.max(2200,dist(n,ai.goal)/Math.max(40,(n.speed||150)*ai.scale)*1000+600);
   }
   ai.next=now+profile.decision+Math.floor(random()*180);
  }
  // Point weapons at the actual target in range while the flight AI follows its own path.
  return {goal:ai.goal,scale:ai.scale??.7,observed:seen,mode:ai.mode};
 }

module.exports={gatePilotEligible,npcPilotEligible,NORMAL_PURSUIT_LIMIT,createNpcPursuitSlots,createNpcFlightSlots,separateNpcPursuers,npcNavigation,recordNpcPilotTrail,delayedNpcPilot,npcCombatNavigation,npcCombatProfile,npcPursuitExpired,npcInteraction,npcDetectionRange,npcProvoked,npcCanFire,npcAttackRange,npcResetCombat};
