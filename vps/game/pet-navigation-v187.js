'use strict';
// Navigation tuning is independent of damage, fuel and equipment.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function followGoal(p,world){
 const a=Number.isFinite(p.angle)?p.angle:0;
 return {x:clamp(p.x-170*Math.cos(a)-105*Math.sin(a),25,world.w-25),y:clamp(p.y-170*Math.sin(a)+105*Math.cos(a),25,world.h-25)};
}
function travelGoal(p,target,now,world){
 const d=Math.hypot(p.petX-p.x,p.petY-p.y),passive=p.petMode==='passive';
 if(d>(passive?900:480))p.petFollowing=true;
 if(d<(passive?480:260))p.petFollowing=false;
 // Return to the owner before pursuing a remote pickup or hostile target.
 if(d>900)return { ...followGoal(p,world),kind:'follow'};
 if(target&&Number.isFinite(target.x)&&Number.isFinite(target.y)){
  if(target.kind==='combat'){
   const x=p.petX-target.x,y=p.petY-target.y,r=Math.hypot(x,y);
   if(r<=420)return {x:p.petX,y:p.petY,kind:'combat'};
   const a=r?Math.atan2(y,x):0;
   return {x:clamp(target.x+360*Math.cos(a),25,world.w-25),y:clamp(target.y+360*Math.sin(a),25,world.h-25),kind:'combat'};
  }
  return {x:clamp(target.x,25,world.w-25),y:clamp(target.y,25,world.h-25),kind:'pickup'};
 }
 if(p.petFollowing||p.dest)return {...followGoal(p,world),kind:'follow'};
 if(passive||p.petMode==='repair')return {x:p.petX,y:p.petY,kind:'hold'};
 const phase=now/6500+(p.petPatrolPhase||0);
 return {x:clamp(p.x+310*Math.cos(phase),25,world.w-25),y:clamp(p.y+310*Math.sin(phase),25,world.h-25),kind:'patrol'};
}

// GG_RC1246_PET_SMOOTH_MOVEMENT
function advance(p,goal,dt){
 dt=Math.max(0,Math.min(.15,Number(dt)||0));
 if(!dt)return;

 const dx=goal.x-p.petX;
 const dy=goal.y-p.petY;
 const len=Math.hypot(dx,dy);
 const pickup=goal.kind==='pickup';
 const follow=goal.kind==='follow';
 const deadzone=pickup?1:follow?12:22;

 const ownerSpeed=Math.max(0,Number(p.speed)||0);
 const max=Math.max(550,ownerSpeed*1.30);
 const acceleration=1250;
 const braking=1600;

 if(len<=deadzone){
  p.petSpeed=0;
  return;
 }

 const remaining=Math.max(0,len-deadzone);
 const brakingSpeed=Math.sqrt(2*braking*remaining);

 const desired=Math.min(
  max,
  brakingSpeed,
  pickup?max:Math.max(25,remaining*4)
 );

 const current=Math.max(0,Number(p.petSpeed)||0);

 const speed=desired>current
  ?Math.min(desired,current+acceleration*dt)
  :Math.max(desired,current-braking*dt);

 const heading=Math.atan2(dy,dx);
 const oldAngle=Number.isFinite(p.petAngle)
  ?p.petAngle:heading;

 const delta=Math.atan2(
  Math.sin(heading-oldAngle),
  Math.cos(heading-oldAngle)
 );

 const turnRate=10;
 const turn=Math.max(
  -turnRate*dt,
  Math.min(turnRate*dt,delta)
 );

 p.petAngle=oldAngle+turn;

 const alignment=Math.max(.15,Math.cos(delta));
 const step=Math.min(remaining,speed*alignment*dt);

 p.petX+=dx/len*step;
 p.petY+=dy/len*step;
 p.petSpeed=speed;

 if(remaining-step<.05){
  if(pickup){
   p.petX=goal.x;
   p.petY=goal.y;
  }
  p.petSpeed=0;
 }
}

module.exports={followGoal,travelGoal,advance};
