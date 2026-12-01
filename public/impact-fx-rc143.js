'use strict';
(function(root){
 const LIFE=760,SHIELD_LIFE=320,LIMIT=48;
 function transition(before,after){
  if(!before||!after||before.id!==after.id||before.deadUntil||!Number.isFinite(before.hp)||!Number.isFinite(after.hp))return null;
  if(after.hp<=0||after.deadUntil)return 'death';
  if(Number.isFinite(before.shield)&&Number.isFinite(after.shield)&&after.shield<before.shield)return 'shield';
  return null;
 }
 // Cosmetic workload only: leave targeting, projectiles and combat state untouched.
 function detailBudget(particles,shots,impacts){const p=Number.isFinite(particles)?particles:160,n=Math.max(0,Number(shots)||0)+Math.max(0,Number(impacts)||0)*2;return p<=40||n>=100?0:p<=80||n>=48?.5:1;}
 function create(){
  let effects=[];
  function clear(){effects=[];}
  function add(kind,x,y,now,large=false,id=null){
   if(!['death','shield'].includes(kind)||![x,y,now].every(Number.isFinite))return false;
   if(id&&effects.some(e=>e.id===id&&e.kind===kind&&now-e.born<120))return false;
   effects=effects.filter(e=>now-e.born<(e.kind==='death'?LIFE:SHIELD_LIFE));
   if(effects.length>=LIMIT)effects.shift();effects.push({kind,x,y,born:now,large:!!large,id});return true;
  }
  function draw(ctx,t,screen,visible,quality,resolve,detail=1){
   effects=effects.filter(e=>t-e.born<(e.kind==='death'?LIFE:SHIELD_LIFE));
   for(const e of effects){
    const current=e.kind==='shield'&&e.id?resolve?.(e.id):null,point=current||e,q=screen(point.x,point.y),f=Math.max(0,(t-e.born)/(e.kind==='death'?LIFE:SHIELD_LIFE)),fade=1-f,r=e.large?64:36;
    if(!visible(q,r*2+35))continue;
    ctx.save();ctx.translate(q.x,q.y);
    if(e.kind==='shield'){
     const radius=r*(1+.12*f);ctx.globalAlpha=fade*.65;ctx.strokeStyle='#53bcff';ctx.lineWidth=3*fade+1;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
     if(quality!=='low'&&detail>0){ctx.globalAlpha=fade*.18;ctx.fillStyle='#4d9bff';ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();ctx.globalAlpha=fade*.8;ctx.strokeStyle='#d5f9ff';ctx.lineWidth=1;for(let j=0;j<3;j++){const a=j*2.094+f*.3;ctx.beginPath();ctx.arc(0,0,radius,a,a+.48);ctx.stroke();}}
    }else{
     const radius=r*(.35+1.25*Math.sqrt(f));ctx.globalAlpha=fade*.8;ctx.strokeStyle='#ffb067';ctx.lineWidth=3*fade+1;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
     if(f<.38){ctx.globalAlpha=(1-f/.38)*.9;ctx.fillStyle='#fff0cf';ctx.beginPath();ctx.arc(0,0,r*(.25+f),0,Math.PI*2);ctx.fill();}
     const n=detail===0?4:detail<1||quality==='low'?5:quality==='medium'?8:12;for(let j=0;j<n;j++){const a=j*6.283185/n+e.x*.009,rr=r*(.25+f*(1.1+(j%3)*.38));ctx.globalAlpha=fade*.85;ctx.strokeStyle=j%3?'#e88343':'#ffe0a1';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);ctx.lineTo(Math.cos(a)*(rr+8*fade),Math.sin(a)*(rr+8*fade));ctx.stroke();}
    }
    ctx.restore();
   }
  }
  return {add,clear,draw,count:()=>effects.length};
 }
 const api={create,transition,detailBudget,LIFE,SHIELD_LIFE,LIMIT};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ggImpact143=api;
})(typeof globalThis!=='undefined'?globalThis:this);
