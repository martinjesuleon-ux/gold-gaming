'use strict';
const COUNT=4,RADIUS=320,DEFENSE_RANGE=700,FIRE_RANGE=520,MARGIN=25;
function positions(titan,world){
 const point=a=>({x:titan.x+Math.cos(a)*RADIUS,y:titan.y+Math.sin(a)*RADIUS});
 const valid=p=>p.x>=MARGIN-.0001&&p.x<=world.w-MARGIN+.0001&&p.y>=MARGIN-.0001&&p.y<=world.h-MARGIN+.0001;
 const square=Array.from({length:COUNT},(_,i)=>point(Math.PI/4+i*Math.PI/2));
 if(square.every(valid))return square;
 const steps=72,delta=2*Math.PI/steps,allowed=Array.from({length:steps},(_,i)=>valid(point(i*delta)));
 let start=0,len=0,run=0;
 for(let i=0;i<2*steps;i++){run=allowed[i%steps]?Math.min(steps,run+1):0;if(run>len){len=run;start=i-run+1;}}
 if(len<COUNT)return square.map(p=>({x:Math.max(MARGIN,Math.min(world.w-MARGIN,p.x)),y:Math.max(MARGIN,Math.min(world.h-MARGIN,p.y))}));
 return Array.from({length:COUNT},(_,i)=>point((start+(len-1)*i/(COUNT-1))*delta));
}
function makeEscorts(titan,world,stats,create){
 if(titan.titanEscortsSpawned||titan.hp<=0)return [];
 const rows=positions(titan,world).map((pos,slot)=>Object.assign(create(pos),{type:'drone',name:'MINI TITAN',zone:titan.zone,titanEscortOf:titan.id,titanEscortSlot:slot,hp:stats.hp,maxHp:stats.hp,shield:stats.shield,maxShield:stats.shield,speed:stats.speed,damage:stats.damage,reward:stats.credits,xpReward:stats.xp,uridiumReward:stats.uridium,honorReward:stats.honor,mapNPC:false}));
 titan.titanEscortsSpawned=true;return rows;
}
function canDefend(titan,target,eligible){return !!target&&eligible&&Math.hypot(titan.x-target.x,titan.y-target.y)<=DEFENSE_RANGE;}
module.exports={COUNT,RADIUS,DEFENSE_RANGE,FIRE_RANGE,positions,makeEscorts,canDefend};
