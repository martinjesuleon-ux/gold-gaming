'use strict';
const RADIUS=250,DELAY=5000;
function eligible(p){return !!p&&!!p.zone&&!p.deadUntil&&p.hp>0&&!p.gate&&!p.gatePending&&!p.ubaReturn&&!p.invasionReturn&&Number.isFinite(p.x)&&Number.isFinite(p.y);}
function inside(p,q){return Math.hypot(p.x-q.x,p.y-q.y)<=RADIUS;}
function update(p,portals,now){
 if(!eligible(p)){p.portalShelter=null;return null;}
 const previous=p.portalShelter;
 let q=null;if(previous?.zone===p.zone)q=portals.find(q=>q.id===previous.id&&inside(p,q));
 if(!q){let best=Infinity;for(const item of portals){const d=Math.hypot(p.x-item.x,p.y-item.y);if(d<=RADIUS&&d<best){q=item;best=d;}}}
 if(!q){p.portalShelter=null;return null;}
 if(previous?.zone!==p.zone||previous.id!==q.id){p.portalShelter={zone:p.zone,id:q.id,x:q.x,y:q.y,since:now};}
 return view(p,now);
}
function view(p,now){
 const q=p?.portalShelter;if(!q||!eligible(p)||p.zone!==q.zone||!inside(p,q))return null;
 const remaining=Math.max(0,DELAY-(now-q.since));
 return {id:q.id,remaining:Math.ceil(remaining/1000),active:remaining===0};
}
function active(p,now){return view(p,now)?.active===true;}
module.exports={RADIUS,DELAY,update,view,active};
