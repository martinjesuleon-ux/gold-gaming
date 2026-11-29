'use strict';
// Gate NPCs only engage pilots in an active combat phase of their own instance.
function gatePilotEligible(n,p){
 if(!n?.gateNPC)return true;
 const g=p?.gate;
 return !!g&&!g.closed&&!g.completed&&!g.countdownPending&&!g.transition&&!p.gatePending&&!p.gateWaiting&&!p.deadUntil&&p.hp>0&&g.launchedWave===g.wave;
}
function npcPilotEligible(n,p,{now,sameZone,safeZone,cloaked}){
 return !!p&&p.hp>0&&!p.deadUntil&&!p.gatePending&&!p.cloaked&&!cloaked(p,now)&&sameZone(n,p)&&!safeZone(p)&&gatePilotEligible(n,p);
}
// Normal-map pursuit cap is per pilot, not per zone. Gate waves remain unlimited.
const NORMAL_PURSUIT_LIMIT=4;
function createNpcPursuitSlots(npcs,players,ctx,distance,isNormalMap){
 const occupied=new Map();
 const limited=n=>!n.gateNPC&&isNormalMap(n);
 const key=p=>p.id;
 const eligible=(n,p)=>npcPilotEligible(n,p,ctx)&&(!n.gateNPC?distance(n,p)<=1000:true);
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

module.exports={gatePilotEligible,npcPilotEligible,NORMAL_PURSUIT_LIMIT,createNpcPursuitSlots,createNpcFlightSlots};
