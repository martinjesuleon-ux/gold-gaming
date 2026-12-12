'use strict';
// Gate NPCs only engage pilots in an active combat phase of their own instance.
function gatePilotEligible(n,p){
 if(!n?.gateNPC)return true;
 const g=p?.gate;
 return !!g&&!g.closed&&!g.completed&&!g.countdownPending&&!g.transition&&!p.gatePending&&!p.gateWaiting&&!p.deadUntil&&p.hp>0&&g.launchedWave===g.wave;
}
function npcPilotEligible(n,p,{now,sameZone,safeZone,cloaked}){
 return !!p&&!p.adminGateVisit&&p.hp>0&&!p.deadUntil&&(!p.gatePending||!!p.portalJump239)&&(!p.cloaked||(!!p.id&&n.target===p.id))&&!cloaked(p,now)&&sameZone(n,p)&&!safeZone(p)&&gatePilotEligible(n,p);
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
 .flatMap(({r,n},ring)=>Array.from({length:n},(_,i)=>{
 const a=(i+(ring%2)*.5)*2*Math.PI/n;
 return {r,a,dx:Math.cos(a)*r,dy:Math.sin(a)*r};
 }));
function createNpcFlightSlots(npcs,players,ctx,distance,world){
 const groups=new Map();
 const group=p=>{let g=groups.get(p.id);if(!g){g=new Map();groups.set(p.id,g);}return g;};
 const point=(p,i)=>{const s=FLIGHT_SLOTS[i];return {x:p.x+s.dx,y:p.y+s.dy};};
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
  if(n.hp<=0||n.empUntil>ctx.now||n.combatAI||!npcPilotEligible(n,p,ctx))continue;
  if(!groups.has(p.id))groups.set(p.id,[]);
  groups.get(p.id).push(n);
 }
 const bound=(v,max)=>Math.max(25,Math.min(max-25,v));
 const radius=n=>n.gateNPC?(n.type==='boss'?42:34):n.type==='boss'?58:40;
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
  ai=n.combatAI={target:p.id,seed,reaction,last:now,anchor:{x:seen.x,y:seen.y},mode:'pursue'};
 }
 ai.last=now;
 const profile=npcCombatProfile(n);ai.profile=profile.kind;
 const seen=delayedNpcPilot(p,now,ai.reaction);
 const dx=seen.x-ai.anchor.x,dy=seen.y-ai.anchor.y;
 const observedTravel=Math.hypot(dx,dy),pilotMoving=!!p.dest||observedTravel>45;
 if(pilotMoving){
  ai.anchor={x:seen.x,y:seen.y};
  ai.packUntil=now+650;
  const vx=p.dest?p.dest.x-p.x:dx,vy=p.dest?p.dest.y-p.y:dy;
  if(Math.hypot(vx,vy)>3)ai.moveAngle=Math.atan2(vy,vx);
 }
 const followPack=pilotMoving||now<(ai.packUntil||0);
 const tau=Math.PI*2,numericId=Number(n.id);
 const phase=Number.isSafeInteger(numericId)&&numericId>0?(numericId*2.399963229728653)%tau:(ai.seed/4294967296)*tau;
 const moveAngle=ai.moveAngle??0;
 const attackRadius=Math.max(175,Math.min(285,npcAttackRange(n)*.58));
 if(followPack){
  const depth=125+(ai.seed%11)*10;
  const lateral=((ai.seed>>>12)%15-7)*10;
  const centerX=p.x-Math.cos(moveAngle)*depth-Math.sin(moveAngle)*lateral;
  const centerY=p.y-Math.sin(moveAngle)*depth+Math.cos(moveAngle)*lateral;
  ai.goal={x:Math.max(25,Math.min(world.w-25,centerX)),y:Math.max(25,Math.min(world.h-25,centerY))};
  ai.mode='pursue';ai.scale=1;
 }else{
  ai.goal={x:Math.max(25,Math.min(world.w-25,p.x+Math.cos(phase)*attackRadius)),y:Math.max(25,Math.min(world.h-25,p.y+Math.sin(phase)*attackRadius))};
  ai.mode='orbit';ai.scale=1;

  // RC079: gradual combat maneuvers.
  if(!n.gateNPC){
   const elapsed=Math.max(0,Math.min(.1,
    (now-(ai.orbitAtRC079??now))/1000));
   const rate=profile.kind==='fast'?.42:
    profile.kind==='heavy'?.16:.28;
   const direction=ai.seed%2?1:-1;

   ai.orbitPhaseRC079=(ai.orbitPhaseRC079||0)
    +elapsed*rate*direction;

   const angle=phase+ai.orbitPhaseRC079;

   ai.goal.x=Math.max(25,Math.min(world.w-25,
    p.x+Math.cos(angle)*attackRadius));

   ai.goal.y=Math.max(25,Math.min(world.h-25,
    p.y+Math.sin(angle)*attackRadius));
  }
  ai.orbitAtRC079=now;

 }
 // RC078: continuous pursuit in all sectors.
 {
  const elapsed=Math.max(0,Math.min(.1,(now-(ai.smoothAtRC077??now))/1000));
  ai.smoothAtRC077=now;
  const rate=n.gateNPC
   ?(profile.kind==='fast'?18:profile.kind==='heavy'?10:14)
   :(profile.kind==='fast'?14:profile.kind==='heavy'?6:10);
  const blend=1-Math.exp(-elapsed*rate);
  if(!ai.smoothGoalRC077){
   ai.smoothGoalRC077={x:ai.goal.x,y:ai.goal.y};
  }else{
   ai.smoothGoalRC077.x+=(ai.goal.x-ai.smoothGoalRC077.x)*blend;
   ai.smoothGoalRC077.y+=(ai.goal.y-ai.smoothGoalRC077.y)*blend;
  }
  return {goal:ai.smoothGoalRC077,scale:ai.scale,observed:seen,mode:ai.mode};
 }
 return {goal:ai.goal,scale:ai.scale,observed:seen,mode:ai.mode};
}
module.exports={gatePilotEligible,npcPilotEligible,NORMAL_PURSUIT_LIMIT,createNpcPursuitSlots,createNpcFlightSlots,separateNpcPursuers,npcNavigation,recordNpcPilotTrail,delayedNpcPilot,npcCombatNavigation,npcCombatProfile,npcPursuitExpired,npcInteraction,npcDetectionRange,npcProvoked,npcCanFire,npcAttackRange,npcResetCombat};
