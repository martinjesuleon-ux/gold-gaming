'use strict';
const START=490,STOP=430,MAX=1800;
function followGoal(p,n,now,{sameZone=false,protectedZone=false}={}){
 if(!p?.godAllowed||!p.npcFollow||!p.attack||!n||p.target!==n.id||!sameZone||protectedZone||p.deadUntil||p.hp<=0||n.hp<=0||n.gateShielded||p.gatePending||p.gateWaiting||p.logoutRequest||p.logoutSaving||p.dest||now<(p.npcFollowManualUntil||0)||![p.x,p.y,n.x,n.y].every(Number.isFinite))return null;
 const dx=n.x-p.x,dy=n.y-p.y,d=Math.hypot(dx,dy);
 if(d>MAX||d<=(p.npcFollowTracking?STOP:START))return null;
 const step=d-STOP;return {x:p.x+dx/d*step,y:p.y+dy/d*step};
}
module.exports={followGoal,START,STOP,MAX};
