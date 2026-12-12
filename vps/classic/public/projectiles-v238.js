'use strict';
(function(root){
 const LIFE=500,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const colors={'LCB-10':'#ef4643','MCB-25':'#ef4643','MCB-50':'#83e83f','UCB-100':'#fff0c1','RSB-75':'#ffc04f','SAB-50':'#73e8ee'};
 const geometry=new WeakMap();
 const rocketColors={'R-310':'#e5b46a','PLT-2026':'#f49c57','PLT-2021':'#ef6b47','PLT-3030':'#e7d0a4','PLD-8':'#cda8ff','DCR-250':'#71deba','R-IC3':'#a2d7ff','ECO-10':'#ffcf68','SAR-01':'#67d5ef','SAR-02':'#a3b7ff','HSTRM-01':'#ef925f','UBR-100':'#ffb34e','CBR':'#e99bff'};

 // Visual-only paired cannon pulses. The server still resolves one salvo.
 function splitPilotShot(shot,source,target){
  if(!shot?.pilotShot||shot.kind!=='player')return [shot];
  const usable=(p,x,y)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.hypot(p.x-x,p.y-y)<250;
  const o=usable(source,shot.x,shot.y)?source:{x:shot.x,y:shot.y,a:shot.heading};
  const d=usable(target,shot.tx,shot.ty)?target:{x:shot.tx,y:shot.ty};
  const dx=d.x-o.x,dy=d.y-o.y,len=Math.hypot(dx,dy);
  if(len<12)return [shot];
  const aim=Math.atan2(dy,dx),heading=Number.isFinite(o.a)?o.a:aim;
  const c=Math.cos(heading),v=Math.sin(heading),ux=dx/len,uy=dy/len;
  const forward=Math.min(len*.3,({spearhead:34,goliath:26,citadel:23,vengeance:28,phoenix:20})[shot.ship]||23);
  const spread=shot.ship==='citadel'?13:shot.ship==='spearhead'?6:10;
  const edge=Math.min(len*.2,target?.data?.type==='boss'?30:16);
  return [-1,1].map(side=>({...shot,dual:true,side,x:o.x+c*forward-v*spread*side,y:o.y+v*forward+c*spread*side,
   tx:d.x-ux*edge-uy*side*6,ty:d.y-uy*edge+ux*side*6,impactX:d.x,impactY:d.y}));
 }
 function drawPilotImpact(ctx,s,screen,target,shot){
  const dx=target&&Number.isFinite(target.x)&&Math.hypot(target.x-shot.impactX,target.y-shot.impactY)<180?target.x-shot.impactX:0;
  const dy=target&&Number.isFinite(target.y)&&Math.hypot(target.x-shot.impactX,target.y-shot.impactY)<180?target.y-shot.impactY:0;
  const p=screen(s.head.x+dx,s.head.y+dy),f=s.impact;
  ctx.save();ctx.globalAlpha=Math.max(0,1-f);ctx.strokeStyle=s.color;ctx.fillStyle='#fff4d8';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,4+f*15,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=(1-f)*.8;ctx.beginPath();ctx.arc(p.x,p.y,3+3*(1-f),0,Math.PI*2);ctx.fill();ctx.restore();
 }

 // Render an entire two-cannon salvo in one Canvas pass, independent of sprite
 // textures, GPU batching and the per-projectile effect budget.
 function pairedPilotGeometry(shot,source,target){
  const usable=(v,x,y)=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Math.hypot(v.x-x,v.y-y)<250;
  const a=usable(source,shot.x,shot.y)?source:{x:shot.x,y:shot.y};
  const b=usable(target,shot.tx,shot.ty)?target:{x:shot.tx,y:shot.ty};
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),ux=d>0?dx/d:1,uy=d>0?dy/d:0;
  const ship=shot.ship||source?.data?.ship,baseVengeance=ship==='vengeance'&&!!source?.data&&!source.data.design,forward=Math.min(d*.28,baseVengeance?25:(({spearhead:34,goliath:27,citadel:25,vengeance:28,phoenix:39,leonov:54,'nave-chile':49})[ship]||24));
  const spread=baseVengeance?16:['nave-chile','nave-chile-esmeralda'].includes(ship)?13:ship==='citadel'?15:ship==='spearhead'?8:11;
  const edge=Math.min(d*.18,target?.data?.type==='boss'?30:13);
  const tip={x:a.x+ux*forward,y:a.y+uy*forward};
  const end={x:b.x-ux*edge,y:b.y-uy*edge},mergeAt=.72;
  const merge={x:tip.x+(end.x-tip.x)*mergeAt,y:tip.y+(end.y-tip.y)*mergeAt};
  const beams=[-1,1].map(side=>({x:tip.x-uy*spread*side,y:tip.y+ux*spread*side,tx:merge.x,ty:merge.y}));
  return {beams,merge,end,mergeAt,targetX:b.x,targetY:b.y,length:Math.hypot(end.x-tip.x,end.y-tip.y),travel:clamp(d/2.7,100,290),impact:160,color:playerColor(shot),width:shot.enhanced?12:3.5};
 }
 // A single authoritative salvo is represented by a train of short, separate
 // plasma pulses. No extra game shots or damage events are generated.
 function drawPairedPilot(ctx,shot,now,screen,target,camera,w,h,glow=1){
  const g=shot.pair,age=now-shot.born;if(!g||!Number.isFinite(age)||age<0)return 0;
  const q=Number.isFinite(glow)?clamp(glow,0,1):1,pulses=q>.3?3:2,stagger=42,flight=g.travel+(pulses-1)*stagger;
  if(age>=flight+g.impact)return 0;
  const delta=target&&Number.isFinite(target.x)&&Number.isFinite(target.y)&&Math.hypot(target.x-g.targetX,target.y-g.targetY)<180?{x:target.x-g.targetX,y:target.y-g.targetY}:{x:0,y:0};
  const end={x:g.end.x+delta.x,y:g.end.y+delta.y};
  let drawn=0;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowBlur=0;
  function capsule(x,y,len,width,color,alpha){
   ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-len*.18,y-width*.5);ctx.lineTo(x-len*.78,y-width*.42);ctx.lineTo(x-len,y);ctx.lineTo(x-len*.78,y+width*.42);ctx.lineTo(x-len*.18,y+width*.5);ctx.closePath();ctx.fill();
  }
  for(let lane=0;lane<g.beams.length;lane++)for(let j=0;j<pulses;j++){
   const elapsed=age-j*stagger;if(elapsed<0||elapsed>=g.travel)continue;
   const u=clamp(elapsed/g.travel,0,1),a=g.beams[lane],dx=end.x-a.x,dy=end.y-a.y,d=Math.hypot(dx,dy)||1;
   const fan=(j-(pulses-1)/2)*3*Math.sin(Math.PI*u),x=a.x+dx*u-dy/d*fan,y=a.y+dy*u+dx/d*fan;
   const len=Math.min(29,Math.max(14,d*.085),Math.max(5,d*u+5)),width=Math.max(2.5,g.width*.85),tail={x:x-dx/d*len,y:y-dy/d*len};
   if(!visible({head:{x,y},tail,impact:null},camera,w,h,70))continue;
   const p=screen(x,y);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(dy,dx));ctx.globalCompositeOperation='lighter';
   const pack=typeof window!=='undefined'&&window.ggVisualTheme?.current()==='classic'?window.ggClassicPack:null;
   if(pack){ctx.save();ctx.translate(-len/2,0);ctx.globalAlpha=1;const id=shot.ammo||'default',opts={width:len+5,height:Math.max(6,width*2.6),angle:Math.atan2(dy,dx),rotated:true,time:elapsed};const art=(shot.enhanced&&pack.draw(ctx,'projectile:laser:'+id+':wide',opts))||pack.draw(ctx,'projectile:laser:'+id,opts)||pack.draw(ctx,'projectile:laser:default',opts);ctx.restore();if(art){ctx.restore();drawn++;continue;}}
   if(q>0){capsule(3,0,len+8,width*3.3,g.color,.13*q);capsule(1,0,len+4,width*1.9,g.color,.34*q);}
   capsule(0,0,len,width,g.color,.98);capsule(-2,0,len*.74,Math.max(1.2,width*.34),'#fff8e8',.96);
   if(q>.3){ctx.globalAlpha=.78;ctx.fillStyle='#fff8ee';ctx.beginPath();ctx.arc(-3,0,Math.max(1,width*.23),0,Math.PI*2);ctx.fill();}
   ctx.restore();drawn++;
  }
  if(age>=g.travel){const f=clamp((age-g.travel)/(flight+g.impact-g.travel),0,1),a=1-f;
   if(visible({head:end,tail:end,impact:f},camera,w,h,60)){const p=screen(end.x,end.y);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*.9;ctx.strokeStyle=g.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,4+f*16,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff5df';ctx.globalAlpha=a*.9;ctx.beginPath();ctx.arc(p.x,p.y,2+4*a,0,Math.PI*2);ctx.fill();
    if(q>0){ctx.globalAlpha=a*.2*q;ctx.strokeStyle=g.color;ctx.lineWidth=7;ctx.stroke();}drawn=Math.max(1,drawn);}
  }
  ctx.restore();return drawn;
 }

 // Dedicated rocket effect. Every authorized launcher round has its own
 // departure, flight trail and impact; damage remains server authoritative.
 const ROCKET_LIFE=1050;
 const rocketProfiles=Object.freeze({
 'R-310':['#8e9aa6','#ff9b45','#fff0c4',0,'fire'],
 'PLT-2026':['#2158ff','#35c9ff','#baf9ff',1,'plasma'],
 'PLT-2021':['#6334ff','#b76aff','#f4caff',2,'plasma'],
 'PLT-3030':['#ff8220','#ffd05a','#ff3025',3,'fire'],
 'PLD-8':['#a02bff','#e66bff','#ffe2ff',2,'electric'],
 'DCR-250':['#128b60','#4cff9a','#c8ffdf',2,'electric'],
 'R-IC3':['#2b7bff','#80e7ff','#e6ffff',3,'ice'],
 'ECO-10':['#ac6733','#ffb652','#fff1ba',0,'fire'],
 'SAR-01':['#00778e','#39d6e4','#b5ffff',1,'drain'],
 'SAR-02':['#354dff','#658bff','#d4e5ff',2,'drain'],
 'HSTRM-01':['#b64718','#ff7a34','#fff0aa',2,'fire'],
 'UBR-100':['#ce1328','#ff526c','#fff0b8',3,'fire'],
 'CBR':['#9b24ad','#ed61c9','#fff0ff',3,'drain']
 });
 function rocketProfile(ammo){return Object.hasOwn(rocketProfiles,ammo)?rocketProfiles[ammo]:['#a47742','#ffcf68','#fff0ca',1,'fire'];}
 const launcherAmmo=new Set(['ECO-10','SAR-01','SAR-02','HSTRM-01','UBR-100','CBR']);
 function rocketGeometry(shot,source,target){
  const usable=(v,x,y)=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Math.hypot(v.x-x,v.y-y)<250;
  const a=usable(source,shot.x,shot.y)?source:{x:shot.x,y:shot.y};
  const b=usable(target,shot.tx,shot.ty)?target:{x:shot.tx,y:shot.ty};
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),ux=len?dx/len:1,uy=len?dy/len:0;
  const launcher=shot.launcher===true||launcherAmmo.has(shot.ammo),count=launcher&&[3,5].includes(shot.count)?shot.count:1;
  const forward=Math.min(len*.22,launcher?16:25),edge=Math.min(len*.12,target?.data?.type==='boss'?27:12);
  return {x:a.x+ux*forward,y:a.y+uy*forward,tx:b.x-ux*edge,ty:b.y-uy*edge,targetX:b.x,targetY:b.y,ux,uy,angle:Math.atan2(uy,ux),length:Math.max(0,len-forward-edge),count,launcher,stagger:32,travel:clamp(len/1.5,260,440),impact:420,color:rocketColors[shot.ammo]||'#ffcf68',ammo:shot.ammo,fusion:shot.fusion===true};
 }
 function rocketFrame(g,age,index){
 const elapsed=age-index*g.stagger;if(elapsed<0||elapsed>=g.travel+g.impact)return null;
 const p=clamp(elapsed/g.travel,0,1),lane=index-(g.count-1)/2;
 const arch=Math.min(g.launcher?92:178,g.length*(g.launcher?.27:.48));
 // Screen-space lift: the missile rises and returns to the authorized impact point.
 const pos=t=>{const offset=g.launcher?lane*(9*(1-t)+24*Math.sin(Math.PI*t)):0;const lift=arch*Math.sin(Math.PI*t);return {x:g.x+(g.tx-g.x)*t-g.uy*offset,y:g.y+(g.ty-g.y)*t+g.ux*offset-lift};};
 const head=pos(p),tail=pos(Math.max(0,p-Math.min(.65,140/Math.max(1,g.length))));
 const ahead=pos(Math.min(1,p+.015)),behind=pos(Math.max(0,p-.015));
 return {head,tail,progress:p,angle:Math.atan2(ahead.y-behind.y,ahead.x-behind.x),impact:elapsed>=g.travel?(elapsed-g.travel)/g.impact:null,elapsed};
}
 
 const privateRocketPlayed=new WeakMap();

function rocketTrailRC075(g,age,index){
 const elapsed=age-index*g.stagger;
 if(elapsed<0||elapsed>=g.travel+g.impact)return null;
 const p=clamp(elapsed/g.travel,0,1);
 const lane=index-(g.count-1)/2;
 const arch=Math.min(g.launcher?92:178,g.length*(g.launcher?.27:.48));
 const offset=g.launcher?lane*(9*(1-p)+24*Math.sin(Math.PI*p)):0;
 const lift=arch*Math.sin(Math.PI*p);
 return {head:{
  x:g.x+(g.tx-g.x)*p-g.uy*offset,
  y:g.y+(g.ty-g.y)*p+g.ux*offset-lift
 }};
}
function drawRocketSalvo(ctx,shot,now,screen,target,camera,w,height,pack,glow=1){
 const g=shot.rocketVisual;if(!g)return 0;
 const age=now-shot.born;if(age<0||age>=ROCKET_LIFE)return 0;
 const [outer,trail,tip,tier,family]=rocketProfile(g.ammo),quality=Number.isFinite(glow)?clamp(glow,0,1):1;
 let drawn=0;
 const follow=target&&Number.isFinite(target.x)&&Number.isFinite(target.y)&&Math.hypot(target.x-g.targetX,target.y-g.targetY)<200?{x:target.x-g.targetX,y:target.y-g.targetY}:{x:0,y:0};
 function radial(x,y,r,stops,alpha){if(r<=0||alpha<=0)return;const gr=ctx.createRadialGradient(x,y,0,x,y,r);for(const [n,color] of stops)gr.addColorStop(n,color);ctx.globalAlpha=clamp(alpha,0,1);ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,2*r,2*r);}
 function ring(x,y,r,color,width,alpha){ctx.globalAlpha=clamp(alpha,0,1);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,Math.max(.1,r),0,Math.PI*2);ctx.stroke();}
 ctx.save();ctx.shadowBlur=0;ctx.lineCap='round';ctx.lineJoin='round';
 for(let i=0;i<g.count;i++){
  const s=rocketFrame(g,age,i);if(!s)continue;
  if(s.impact!==null){s.head.x+=follow.x;s.head.y+=follow.y;}
  if(s.impact!==null){
   let played=privateRocketPlayed.get(shot);
   if(!played){
    played=new Set();
    privateRocketPlayed.set(shot,played);
   }
   if(!played.has(i)){
    played.add(i);
    window.ggCombatAudio?.privateEffect?.(
     
     /PLT-3030|UBR-100|HSTRM-01/.test(g.ammo)
      ?'rocket_impact2'
      :g.launcher?'rocket_impact1':'rocket_impact',
     s.head.x,s.head.y,camera,false

    );
   }
  }

  if(!visible(s,camera,w,height,180))continue;
  const h=screen(s.head.x,s.head.y),t=screen(s.tail.x,s.tail.y);drawn++;
  if(s.impact!==null){
   const f=s.impact,alpha=1-f,r=(g.launcher?30:38)+tier*10;
   ctx.save();ctx.globalCompositeOperation='lighter';
   if(quality>0){
    radial(h.x,h.y,Math.max(5,r*(.5+f)),[[0,'#fffaf0'],[.16,tip],[.42,trail],[.72,outer],[1,'rgba(0,0,0,0)']],alpha*.75*quality);
    const lobes=g.launcher?3:5+tier;
    for(let k=0;k<lobes;k++){const a=k*6.283/lobes+i*1.7,rr=r*(.16+f*.68)*(.75+.25*Math.sin(k*73+2)**2),size=r*(.18+f*.22);radial(h.x+Math.cos(a)*rr,h.y+Math.sin(a)*rr,size,[[0,tip],[.3,trail],[.65,outer],[1,'rgba(0,0,0,0)']],alpha*.46*quality);}
    if(f<.32){const flash=(1-f/.32)*quality;ctx.globalAlpha=flash*.85;ctx.strokeStyle='#fff9e9';ctx.lineWidth=2+tier;ctx.beginPath();ctx.moveTo(h.x-r*flash,h.y);ctx.lineTo(h.x+r*flash,h.y);ctx.moveTo(h.x,h.y-r*.56*flash);ctx.lineTo(h.x,h.y+r*.56*flash);ctx.stroke();}
    if(family==='electric'||family==='ice'||family==='drain'){
     const rays=g.launcher?4:7;
     for(let k=0;k<rays;k++){const a=k*6.283/rays+i*.5,reach=r*(.35+f*.65),x=Math.cos(a),y=Math.sin(a);ctx.globalAlpha=alpha*.9;ctx.strokeStyle=k%2?trail:tip;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(h.x,h.y);for(let j=1;j<=5;j++){const u=j/5,jitter=family==='ice'?0:Math.sin(k*43+j*17+Math.floor(now/55))*reach*.13;ctx.lineTo(h.x+x*reach*u-y*jitter,h.y+y*reach*u+x*jitter);}ctx.stroke();if(family==='drain')ring(h.x,h.y,Math.max(2,r*(1-f)*(.7+k*.04)),trail,1,alpha*.28);}
    }
   }
   if(pack?.draw){ctx.save();ctx.translate(h.x,h.y);ctx.globalAlpha=alpha*.8;const diameter=2*r*(.4+f);pack.draw(ctx,'impact:rocket',{width:diameter,height:diameter,time:age});ctx.restore();}
   ring(h.x,h.y,5+f*r,trail,2+tier*.6,alpha*.85);
   if(tier>=2&&quality>0)ring(h.x,h.y,4+f*r*.72,tip,1.5,alpha*.85);
   if(tier===3&&quality>0)ring(h.x,h.y,7+f*r*1.22,outer,3,alpha*.65);
   const n=quality>0?(g.launcher?6+tier*2:10+tier*5):4;
   for(let j=0;j<n;j++){const a=j*Math.PI*2/n+i*.6,rr=4+f*r*(.75+.4*Math.sin(j*13)**2);ctx.globalAlpha=alpha*.85;ctx.strokeStyle=j%3?trail:'#fff1c5';ctx.lineWidth=j%3?1.5:2.5;ctx.beginPath();ctx.moveTo(h.x+Math.cos(a)*rr*.65,h.y+Math.sin(a)*rr*.65);ctx.lineTo(h.x+Math.cos(a)*rr,h.y+Math.sin(a)*rr);ctx.stroke();}
   ctx.restore();continue;
  }
  const duration=Math.min(s.elapsed,g.travel*Math.min(.8,(160+tier*26)/Math.max(1,g.length))),segments=quality>0?10:4;
  let previous=t;const tailFrame=rocketTrailRC075(g,age-duration,i);if(tailFrame)previous=screen(tailFrame.head.x,tailFrame.head.y);
  for(let j=1;j<=segments;j++){
   const u=j/segments,frame=rocketTrailRC075(g,age-duration*(1-u),i),next=frame?screen(frame.head.x,frame.head.y):h;
   if(![previous.x,previous.y,next.x,next.y].every(Number.isFinite))continue;
   ctx.beginPath();ctx.moveTo(previous.x,previous.y);ctx.lineTo(next.x,next.y);
   if(quality>0){ctx.globalAlpha=(tier? .17:.11)*quality*u;ctx.strokeStyle=outer;ctx.lineWidth=(g.launcher?8:12+tier*2)*(1.35-u*.55);ctx.stroke();}
   ctx.globalAlpha=.25+.44*u;ctx.strokeStyle=trail;ctx.lineWidth=(g.launcher?3:4+tier*.65)*(.55+u*.45);ctx.stroke();
   ctx.globalAlpha=.22+.7*u;ctx.strokeStyle=tier&&u>.65?tip:'#fff0c4';ctx.lineWidth=1+u*1.5;ctx.stroke();
   if(tier>=2&&quality>0&&j%2===0){const dx=next.x-previous.x,dy=next.y-previous.y,len=Math.hypot(dx,dy)||1;ctx.globalAlpha=.65*u;ctx.fillStyle=j%3?trail:'#fff7dd';ctx.beginPath();ctx.arc(next.x-dy/len*Math.sin(j*12+age*.013)*7,next.y+dx/len*Math.sin(j*12+age*.013)*7,1.1+u,0,Math.PI*2);ctx.fill();}
   previous=next;
  }
  if(tier>=2&&quality>0){
   for(let j=0;j<(tier===3?3:2);j++){const delay=35+j*37,pulse=rocketFrame(g,age-delay,i);if(!pulse||pulse.impact!==null)continue;const z=screen(pulse.head.x,pulse.head.y);ctx.save();ctx.translate(z.x,z.y);ctx.rotate(pulse.angle);ctx.globalAlpha=(.68-j*.15)*quality;ctx.strokeStyle=j%2?outer:trail;ctx.lineWidth=2-j*.3;ctx.beginPath();ctx.ellipse(0,0,4+j*2,9+j*5,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
  }
  if(g.fusion){
   ctx.save();
   ctx.translate(h.x,h.y);
   ctx.rotate(s.angle);
   ctx.globalCompositeOperation='lighter';
   ctx.strokeStyle='#ffd56a';
   ctx.lineWidth=2;
   ctx.globalAlpha=.8;
   for(let j=0;j<3;j++){
    ctx.beginPath();
    ctx.ellipse(-8-j*7,0,4,8+j*2+2*Math.sin(age*.035+j),0,0,Math.PI*2);
    ctx.stroke();
   }
   ctx.restore();
  }
  ctx.globalAlpha=1;ctx.save();ctx.translate(h.x,h.y);ctx.rotate(Number.isFinite(s.angle)?s.angle:g.angle);
  const size=(g.launcher?24:30)+tier*2,keys=['projectile:rocket:'+g.ammo,'projectile:rocket:default'];
  let art=false;
   const retroWeaponRC=root.ggVisualTheme?.current()==='classic';
   const localWeaponRC=retroWeaponRC?root.ggLocalPack:null;
   const weaponPackRC=retroWeaponRC?(pack||root.ggClassicPack):null;
   const weaponOptsRC={
       width:size*1.25,
       height:size*.60,
       angle:s.angle,
       rotated:true,
       time:s.elapsed
   };
   if(retroWeaponRC){
       ctx.imageSmoothingEnabled=true;
       ctx.imageSmoothingQuality='high';
       for(const key of keys){
           if(localWeaponRC?.drawExact?.(ctx,key,weaponOptsRC)||
              weaponPackRC?.draw?.(ctx,key,weaponOptsRC)){
               art=true;
               break;
           }
       }
   }
  if(!art){const k=size/30;ctx.scale(k,k);ctx.fillStyle='#d8e4ed';ctx.strokeStyle='#6d8193';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(5,-5);ctx.lineTo(-12,-5);ctx.lineTo(-12,5);ctx.lineTo(5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#758a9b';ctx.beginPath();ctx.moveTo(-7,-5);ctx.lineTo(-15,-9);ctx.lineTo(-12,0);ctx.lineTo(-15,9);ctx.lineTo(-7,5);ctx.closePath();ctx.fill();ctx.fillStyle=trail;ctx.fillRect(0,-4,5,8);}
  ctx.globalAlpha=1;ctx.fillStyle=trail;ctx.beginPath();ctx.moveTo(-size*.42,-3.8);ctx.lineTo(-size*.93-Math.sin(age*.055+i)*3,0);ctx.lineTo(-size*.42,3.8);ctx.closePath();ctx.fill();
  ctx.fillStyle='#fff0b8';ctx.beginPath();ctx.moveTo(-size*.42,-1.8);ctx.lineTo(-size*.69,0);ctx.lineTo(-size*.42,1.8);ctx.closePath();ctx.fill();
  if(tier||g.launcher){ctx.globalCompositeOperation='lighter';if(quality>0)radial(size*.48,0,9+tier*5,[[0,tip],[.22,tip],[.50,trail],[1,'rgba(0,0,0,0)']],.85*quality);ctx.globalAlpha=1;ctx.fillStyle=tip;ctx.beginPath();ctx.arc(size*.48,0,2+tier*.55,0,Math.PI*2);ctx.fill();if(tier===3){ring(size*.48,0,8+Math.sin(age*.022)*1.5,tip,1.4,.8);}}
  ctx.restore();
 }
 ctx.restore();return drawn;
}
 function countFor(shot){return shot.kind==='rocket'&&[3,5].includes(shot.count)?shot.count:1;}
 function salvoOffsets(count,progress){const n=[3,5].includes(count)?count:1;return Array.from({length:n},(_,i)=>(i-(n-1)/2)*12*Math.sin(Math.PI*clamp(progress,0,1)));}
 function playerColor(shot){return shot.allLF3===true&&['LCB-10','MCB-25'].includes(shot.ammo)?'#579dff':Object.hasOwn(colors,shot.ammo)?colors[shot.ammo]:'#83ffb5';}

 // RC225 visual profiles only: fixed launch coordinates, no homing or extra damage.
 const npcProfiles225=Object.freeze({
 streuner:['#ff493c',3,24,1,'bolt'],lordakia:['#b87aff',3.5,29,2,'pulse'],saimon:['#ffad39',3,26,2,'bolt'],mordon:['#93ef53',5,34,1,'orb'],devolarium:['#c3e94a',5,42,2,'pulse'],sibelon:['#ff922d',6,44,2,'orb'],sibelonit:['#41f598',3.5,26,2,'bolt'],lordakium:['#d395ff',6,46,3,'pulse'],kristallin:['#55ceff',3.5,34,2,'crystal'],kristallon:['#39aaff',6,48,3,'crystal'],cubikon:['#ffcc52',7,42,1,'orb'],kucurbium:['#72dfff',5.5,42,2,'pulse'],'streuner-heavy':['#ff8a35',4,34,2,'bolt'],'evil iris':['#ff324e',4,32,1,'orb'],ufonit:['#4be5ee',4,34,2,'pulse'],infernal:['#ff6124',5,40,2,'bolt'],outcast:['#ff5145',4,36,2,'bolt'],scorher:['#ff8a20',5,42,2,'orb'],corsair:['#47ddff',4,38,2,'pulse'],ravager:['#c477ff',6,48,3,'pulse'],convict:['#ffc24d',6.5,46,2,'orb'],hooligan:['#99ef38',3.5,30,3,'bolt'],demaner:['#ff8a38',5.5,44,3,'bolt'],melter:['#ff781f',5,42,2,'orb'],'impulse ii':['#44baff',5,46,3,'pulse'],'demon drone':['#ff3556',7,46,2,'orb'],'attend xi':['#c995ff',7,54,3,'pulse'],devourer:['#76f34d',6,48,3,'crystal'],'century-falcon':['#75d6ff',7,62,3,'pulse'],'century-falcon (kappa)':['#ba8aff',6,56,3,'pulse'],'frightful curcubitor':['#ff952b',7,48,2,'orb'],'strokelight barrage':['#ff424d',8,65,1,'pulse'],'emperor-sibelon':['#ffc44e',7,58,3,'orb'],'emperor-lordakium':['#db8aff',7,58,3,'pulse'],'emperor-kristallon':['#92eaff',8,64,3,'crystal'],'super ice meteoroid':['#8edfff',6,44,2,'crystal'],interceptor:['#ff6653',2.6,24,2,'bolt'],vagrant:['#e69c49',3,28,1,'bolt'],marauder:['#ff8a32',4,32,2,'bolt'],barracuda:['#49dbdf',4,36,2,'pulse'],saboteur:['#b76cff',4,34,2,'pulse'],annihilator:['#ff373c',5,42,3,'bolt'],'deadly battleray':['#ffc64e',7,48,3,'pulse'],hitac:['#da72ff',6,48,3,'pulse'],icy:['#8cecff',3,28,2,'crystal'],ice:['#58cfff',6,40,1,'crystal']});
 function npcProfile225(name,kind){const raw=String(name||'').toLowerCase(),n=raw.replace(/^(boss|uber|emperor)[- ]+/,'');const key=Object.hasOwn(npcProfiles225,raw)?raw:String(name||'').trim().endsWith('StreuneR')?'streuner-heavy':n.startsWith('hitac')?'hitac':n.startsWith('ice')?'ice':n.startsWith('kristallin')?'kristallin':n.startsWith('kucurbium')?'kucurbium':n;const a=npcProfiles225[key]||['#ff7766',3.5,24,1,'bolt'],elite=/^(boss|uber|emperor)[- ]/.test(raw)||kind==='boss';return {color:key==='kucurbium'?(elite?'#b9f4ff':'#72dfff'):/^uber[- ]/.test(raw)?'#c28aff':/^boss[- ]/.test(raw)?'#ffd073':a[0],width:a[1]*(elite?1.25:1),trail:a[2],count:a[3],style:a[4]};}
 function drawNpcShot225(ctx,s,h,tail,glow){const p=s.npcProfile;ctx.save();ctx.lineCap='round';ctx.globalCompositeOperation='lighter';if(s.impact!==null){const f=s.impact;ctx.globalAlpha=(1-f)*.85;ctx.strokeStyle=p.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(h.x,h.y,3+f*(p.width*3+9),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=(1-f)*.5;ctx.fillStyle='#fff5e8';ctx.beginPath();ctx.arc(h.x,h.y,Math.max(1,p.width*(1-f)),0,Math.PI*2);ctx.fill();ctx.restore();return;}
 const len=Math.max(1,Math.hypot(h.x-tail.x,h.y-tail.y));ctx.translate(h.x,h.y);ctx.rotate(s.angle);for(let i=0;i<p.count;i++){const y=(i-(p.count-1)/2)*(p.width*2+2);ctx.save();ctx.translate(0,y);ctx.strokeStyle=p.color;ctx.fillStyle=p.color;ctx.globalAlpha=.24*Math.max(.4,Math.min(1,glow));ctx.lineWidth=p.width*3;ctx.beginPath();ctx.moveTo(-len,0);ctx.lineTo(0,0);ctx.stroke();ctx.globalAlpha=.95;if(p.style==='orb'){ctx.beginPath();ctx.ellipse(-p.width*.65,0,p.width*1.6,p.width,0,0,Math.PI*2);ctx.fill();}else if(p.style==='pulse'){ctx.lineWidth=p.width*1.4;ctx.beginPath();ctx.moveTo(-len*.8,0);ctx.lineTo(0,0);ctx.stroke();}else{ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-len*.28,-p.width);ctx.lineTo(-len,0);ctx.lineTo(-len*.28,p.width);ctx.closePath();ctx.fill();}ctx.globalAlpha=.9;ctx.strokeStyle='#f3fbff';ctx.lineWidth=Math.max(1,p.width*.45);ctx.beginPath();ctx.moveTo(-len*.45,0);ctx.lineTo(-1,0);ctx.stroke();ctx.restore();}ctx.restore();}

 function prepare(shot){
  if(!shot||![shot.x,shot.y,shot.tx,shot.ty,shot.born].every(Number.isFinite))return null;
  const prev=geometry.get(shot);
  if(prev&&prev.x===shot.x&&prev.y===shot.y&&prev.tx===shot.tx&&prev.ty===shot.ty&&prev.kind===shot.kind&&prev.ammo===shot.ammo&&prev.count===countFor(shot)&&prev.enhanced===(shot.enhanced===true)&&prev.allLF3===(shot.allLF3===true)&&prev.dual===(shot.dual===true))return prev;
  const dx=shot.tx-shot.x,dy=shot.ty-shot.y,len=Math.hypot(dx,dy),rocket=shot.kind==='rocket',alien=!rocket&&shot.kind!=='player',angle=Math.atan2(dy,dx),npcProfile=alien&&shot.npcName?npcProfile225(shot.npcName,shot.kind):null;
  const g=Object.freeze({x:shot.x,y:shot.y,tx:shot.tx,ty:shot.ty,kind:shot.kind,ammo:shot.ammo,dual:shot.dual===true,count:countFor(shot),enhanced:shot.enhanced===true,allLF3:shot.allLF3===true,len,rocket,alien,npcProfile,angle,ux:len?dx/len:0,uy:len?dy/len:0,sideX:-Math.sin(angle),sideY:Math.cos(angle),travel:clamp(len/(rocket?3.8:7),rocket?100:45,rocket?330:200),impact:rocket?150:shot.dual?220:100,trail:rocket?30:alien?Math.min(npcProfile?.trail||(shot.kind==='boss'?30:22),len*.65):Math.min(shot.dual?58:85,len*.65),color:npcProfile?.color||(rocket?(rocketColors[shot.ammo]||'#ffcf68'):shot.kind==='boss'?'#79aaff':shot.kind==='player'?playerColor(shot):'#ff7766')});
  geometry.set(shot,g);return g;
 }
 function sample(shot,now){
  if(!Number.isFinite(now))return null;const g=prepare(shot);if(!g)return null;
  const age=now-shot.born;if(age<0||age>=g.travel+g.impact)return null;
  const progress=clamp(age/g.travel,0,1),head=g.len*progress,tail=Math.max(0,head-g.trail);
  return {rocket:g.rocket,alien:g.alien,npcProfile:g.npcProfile,kind:g.kind,ammo:g.ammo,dual:g.dual,count:g.count,enhanced:g.enhanced,progress,tailProgress:g.len?tail/g.len:0,angle:g.angle,sideX:g.sideX,sideY:g.sideY,head:{x:g.x+g.ux*head,y:g.y+g.uy*head},tail:{x:g.x+g.ux*tail,y:g.y+g.uy*tail},impact:age>=g.travel?clamp((age-g.travel)/g.impact,0,1):null,color:g.color};
 }
 // Cull the currently rendered trail, not the entire original shot path.
 function visible(s,camera,w,h,padding=45){
  if(!s||!camera||
 !Number.isFinite(camera.x)||
 !Number.isFinite(camera.y)||
 !Number.isFinite(w)||
 !Number.isFinite(h)||
 !Number.isFinite(padding))return false;
  const left=camera.x-w/2-padding,right=camera.x+w/2+padding,top=camera.y-h/2-padding,bottom=camera.y+h/2+padding;
  const a=s.head,b=s.impact!==null?a:s.tail;
  return Math.max(a.x,b.x)>=left&&Math.min(a.x,b.x)<=right&&Math.max(a.y,b.y)>=top&&Math.min(a.y,b.y)<=bottom;
 }
 // External art uses the same sampled trajectory and salvo geometry.
 function drawPack(ctx,s,screen,pack,time=0){
  if(!s||!pack?.draw)return false;
  const h=screen(s.head.x,s.head.y),tail=screen(s.tail.x,s.tail.y),id=s.ammo||s.kind;
  const at=(keys,x,y,angle,options)=>{ctx.save();ctx.translate(x,y);ctx.rotate(angle);const drawn=keys.some(key=>pack.draw(ctx,key,{angle,rotated:true,time,...options}));ctx.restore();return drawn;};
  if(s.impact!==null)return at(['impact:'+id,'impact:'+(s.rocket?'rocket':s.alien?'alien':'laser')],h.x,h.y,0,{time:s.impact*(s.rocket?150:100)});
  const length=Math.hypot(h.x-tail.x,h.y-tail.y);
  if(length<=.1)return false;
  if(s.rocket){
   // Verify the first sprite before committing to replacing this whole salvo.
   const ho=salvoOffsets(s.count,s.progress),to=salvoOffsets(s.count,s.tailProgress);
   const keys=['projectile:rocket:'+id,'projectile:rocket:default'];
   for(let i=0;i<ho.length;i++){
    const x=h.x+s.sideX*ho[i],y=h.y+s.sideY*ho[i],tx=tail.x+s.sideX*to[i],ty=tail.y+s.sideY*to[i];
    const ok=at(keys,x,y,Math.atan2(y-ty,x-tx),{width:18,height:9});
    if(!ok)return false;
   }
   return true;
  }
  const family=s.alien?'alien':'laser',wide=s.enhanced&&!s.alien;
  const keys=[...(wide?['projectile:laser:'+id+':wide']:[]),'projectile:'+family+':'+id,'projectile:'+family+':default'];
  return at(keys,(h.x+tail.x)/2,(h.y+tail.y)/2,s.angle,{width:length,height:s.alien?10:s.dual?(wide?25:7):wide?30:6});
 }
 function draw(ctx,s,screen,glow=1,classic=false){
  if(!s)return;const h=screen(s.head.x,s.head.y),tail=screen(s.tail.x,s.tail.y);if(s.npcProfile){drawNpcShot225(ctx,s,h,tail,glow);return;}
  ctx.save();ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.shadowColor=s.color;ctx.shadowBlur=s.alien?0:9*glow;ctx.lineCap='round';
  if(s.impact!==null){const f=s.impact;ctx.globalAlpha=(1-f)*.85;ctx.lineWidth=2;ctx.beginPath();ctx.arc(h.x,h.y,2+f*(s.rocket?24:13),0,Math.PI*2);ctx.stroke();}
  else if(s.alien){
   // A compact, single faceted energy pulse, visually distinct from player beams.
   const length=Math.hypot(h.x-tail.x,h.y-tail.y),width=s.kind==='boss'?5:3.5;
   if(length>.1){
    ctx.translate(h.x,h.y);ctx.rotate(s.angle);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-length*.30,-width);ctx.lineTo(-length*.72,-width*.72);ctx.lineTo(-length,0);ctx.lineTo(-length*.72,width*.72);ctx.lineTo(-length*.30,width);ctx.closePath();ctx.fill();
    ctx.shadowBlur=0;ctx.fillStyle=s.kind==='boss'?'#d7eeff':'#ffd2b0';ctx.beginPath();ctx.moveTo(-length*.12,0);ctx.lineTo(-length*.39,-width*.43);ctx.lineTo(-length*.67,0);ctx.lineTo(-length*.39,width*.43);ctx.closePath();ctx.fill();
   }
  }
  else if(s.rocket){
   const headOffsets=salvoOffsets(s.count,s.progress),tailOffsets=salvoOffsets(s.count,s.tailProgress);
   for(let i=0;i<headOffsets.length;i++){
    const x=h.x+s.sideX*headOffsets[i],y=h.y+s.sideY*headOffsets[i],tx=tail.x+s.sideX*tailOffsets[i],ty=tail.y+s.sideY*tailOffsets[i];
    ctx.strokeStyle=s.color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y-ty,x-tx));ctx.shadowBlur=4*glow;ctx.fillStyle='#b9c8d4';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(1,-2.8);ctx.lineTo(-7,-2.8);ctx.lineTo(-10,-4);ctx.lineTo(-9,0);ctx.lineTo(-10,4);ctx.lineTo(-7,2.8);ctx.lineTo(1,2.8);ctx.closePath();ctx.fill();ctx.fillStyle=s.color;ctx.fillRect(-7,-1.5,5,3);ctx.restore();
   }
  }
  else{
   const length=Math.hypot(h.x-tail.x,h.y-tail.y),wide=s.enhanced?5:1;
   ctx.translate(h.x,h.y);ctx.rotate(s.angle);
   if(s.ammo==='SAB-50'){
    ctx.lineWidth=1.8*wide;const rings=s.enhanced?2:1;for(let i=0;i<rings;i++){ctx.beginPath();ctx.ellipse(-6-i*13,0,4,11*wide,0,0,Math.PI*2);ctx.stroke();}
   }else if(length>.1){
    const w=(s.ammo==='RSB-75'?3.5:s.dual?2.6:2)*wide;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-length*.16,-w);ctx.lineTo(-length*.72,-w*.65);ctx.lineTo(-length,0);ctx.lineTo(-length*.72,w*.65);ctx.lineTo(-length*.16,w);ctx.closePath();ctx.fill();
    ctx.shadowBlur=0;ctx.fillStyle='#fff7df';ctx.beginPath();ctx.moveTo(-length*.06,0);ctx.lineTo(-length*.22,-w*.38);ctx.lineTo(-length*.85,0);ctx.lineTo(-length*.22,w*.38);ctx.closePath();ctx.fill();
   }
  }ctx.restore();
 }
 const api={LIFE,prepare,sample,visible,draw,drawPack,salvoOffsets,playerColor,splitPilotShot,drawPilotImpact,pairedPilotGeometry,drawPairedPilot,ROCKET_LIFE,rocketGeometry,rocketFrame,drawRocketSalvo,rocketProfile};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ggProjectiles238=api;
})(typeof globalThis!=='undefined'?globalThis:this);
