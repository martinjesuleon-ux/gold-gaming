'use strict';
function validPoint(p,world){return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=25&&p.x<=world.w-25&&p.y>=25&&p.y<=world.h-25;}
function normalizePosition(p,world){
 if(!validPoint(p,world)||!Number.isFinite(p.angle))return null;
 return {x:p.x,y:p.y,angle:p.angle,dest:validPoint(p.dest,world)?{x:p.dest.x,y:p.dest.y}:null};
}
function capturePosition(p,maps,world){
 if(!p||p.deadUntil||p.hp<=0||p.gate||p.gatePending||p.gateWaiting||p.ubaReturn||p.invasionReturn||!Object.hasOwn(maps,p.zone))return null;
 const position=normalizePosition(p,world);
 return position?{company:p.company,map:p.zone,position}:null;
}
function restorePosition(p,loc,world){
 const position=normalizePosition(loc?.position,world);
 if(!position||loc.map!==p.zone)return false;
 Object.assign(p,position);return true;
}
module.exports={normalizePosition,capturePosition,restorePosition};
