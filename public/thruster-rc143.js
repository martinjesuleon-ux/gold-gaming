'use strict';
(function(root){
 const anchors=Object.freeze({phoenix:22,yamato:29,defcom:29,liberator:30,piranha:31,nostromo:34,bigboy:36,leonov:33,vengeance:35,goliath:31,spearhead:32,aegis:35,citadel:41,tank:28,scout:24});
 function level(previous,distance,dt){
  if(!Number.isFinite(dt)||dt<=0||dt>.25||!Number.isFinite(distance)||distance<0||distance>160)return 0;
  const target=Math.max(0,Math.min(1,(distance/dt-8)/260));
  return Math.max(0,Math.min(1,(Number.isFinite(previous)?previous:0)+(target-(Number.isFinite(previous)?previous:0))*(1-Math.exp(-dt*9))));
 }
 let sprite=null;
 function texture(doc){
  if(sprite)return sprite;const c=doc.createElement('canvas');c.width=128;c.height=64;const a=c.getContext('2d');if(!a)return null;a.translate(120,32);
  const halo=a.createLinearGradient(0,0,-116,0);halo.addColorStop(0,'rgba(95,186,255,.36)');halo.addColorStop(.45,'rgba(39,124,255,.18)');halo.addColorStop(1,'rgba(39,124,255,0)');a.fillStyle=halo;a.beginPath();a.moveTo(2,0);a.quadraticCurveTo(-20,29,-116,0);a.quadraticCurveTo(-20,-29,2,0);a.fill();
  const plasma=a.createLinearGradient(0,0,-99,0);plasma.addColorStop(0,'#f7feff');plasma.addColorStop(.19,'#c0f5ff');plasma.addColorStop(.54,'rgba(74,180,255,.9)');plasma.addColorStop(1,'rgba(30,102,245,0)');a.fillStyle=plasma;a.beginPath();a.moveTo(2,0);a.quadraticCurveTo(-14,16,-99,0);a.quadraticCurveTo(-14,-16,2,0);a.fill();
  const core=a.createLinearGradient(0,0,-65,0);core.addColorStop(0,'#ffffff');core.addColorStop(.45,'#e9fbff');core.addColorStop(1,'rgba(160,230,255,0)');a.fillStyle=core;a.beginPath();a.moveTo(1,0);a.quadraticCurveTo(-15,5,-65,0);a.quadraticCurveTo(-15,-5,1,0);a.fill();sprite=c;return c;
 }
 function draw(ctx,ship,power,time,glow=1,doc=root.document,classic=root.ggVisualTheme?.current()==='classic'){
  const art=texture(doc);if(!art)return;
  const v=Math.max(0,Math.min(1,Number(power)||0)),base=anchors[String(ship||'').toLowerCase()]||29,pulse=1+.04*Math.sin(time*.017);
  const remaster=['phoenix','leonov'].includes(String(ship||'').toLowerCase()),anchor=remaster?(ship==='phoenix'?(classic?29:47):classic?31:65):classic?base+9:base,length=(classic?30+21*v:18+14*v)*pulse,width=(classic?12+5*v:17+6*v)*pulse;
  ctx.save();if(ship==='vengeance-hd233'){const jet=(16+38*v)*pulse,jw=(8+6*v)*pulse;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.94;for(const y of [-9.5,9.5])ctx.drawImage(art,-34-jet*120/128,y-jw/2,jet,jw);ctx.restore();return;}if(ship==='nave-chile'){const jet=(15+31*v)*pulse,jw=(6+5*v)*pulse;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.92;for(const y of [-6,6])ctx.drawImage(art,-49-jet*120/128,y-jw/2,jet,jw);ctx.restore();return;}if(ship==='phoenix'&&!classic){const jet=(22+30*v)*pulse,jw=(13+8*v)*pulse;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.94;ctx.drawImage(art,-anchor-jet*120/128,-jw/2,jet,jw);ctx.restore();return;}if(ship==='leonov'){const jet=(classic?28+23*v:23+37*v)*pulse,jetWidth=(classic?9+5*v:10+7*v)*pulse;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.94+.06*v;for(const y of (classic?[-10,10]:[-14.3,14.3])){ctx.drawImage(art,-anchor-jet*120/128,y-jetWidth/2,jet,jetWidth);if(glow>0&&v>.2){ctx.globalAlpha=.45*v*Math.min(1,glow);ctx.drawImage(art,-anchor-jet*1.15*120/128,y-jetWidth*.7,jet*1.15,jetWidth*1.4);ctx.globalAlpha=.94+.06*v;}}ctx.restore();return;}ctx.translate(-anchor,0);ctx.globalAlpha=classic?1:.8+.2*v;ctx.drawImage(art,-length*120/128,-width/2,length,width);
  if(v>.2&&glow>0){ctx.globalAlpha=(classic?.25:.19)*v*glow;ctx.strokeStyle='#7fd5ff';ctx.lineWidth=.9;for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(-length*.35,side*3.5);ctx.lineTo(-length-(classic?12:9)*v,side*4.5);ctx.stroke();}}
  ctx.restore();
 }
 // RC202 cosmetic exhaust profiles; never read or modify combat statistics.
 const premiumProfiles=Object.freeze({
  base:['#61d8fa','#b7efff','spark'],Diminisher:['#ff4609','#ffdf38','ember'],Venom:['#d9e516','#fff58a','mist'],Sentinel:['#33c9ff','#c2f5ff','hex'],Spectrum:['#b74bff','#f6bdff','prism'],Solace:['#39ff72','#d9ffdc','cross'],Exalted:['#ff2347','#ffd56a','royal'],Veteran:['#a6c4e4','#f3f8ff','spark'],Bastion:['#187aff','#75e6ff','hex'],Enforcer:['#ff8b13','#ffe2a6','flare']
 });
 const nationalLanes203=Object.freeze({"Champion":["#d3a24b","#fff2bd","#d3a24b"],"Champion-albania":["#ff253c","#636a76","#ff253c"],"Champion-austria":["#f03a46","#ffffff","#f03a46"],"Champion-belgium":["#5a626d","#ffdc26","#ed3040"],"Champion-croatia":["#ed3040","#ffffff","#2867ee"],"Champion-czechia":["#ffffff","#ed3040","#2867ee"],"Champion-england":["#ffffff","#ed3040","#ffffff"],"Champion-france":["#2867ee","#ffffff","#ed3040"],"Champion-germany":["#626974","#ed3040","#ffcf29"],"Champion-hungary":["#ed3040","#ffffff","#37b96b"],"Champion-iceland":["#2867ee","#ffffff","#ed3040"],"Champion-ireland":["#2ed56b","#ffffff","#ff922e"],"Champion-italy":["#2ed56b","#ffffff","#ed3040"],"Champion-northern-ireland":["#ffffff","#ed3040","#ffffff"],"Champion-poland":["#ffffff","#ed3040","#ed3040"],"Champion-portugal":["#2ed56b","#ffcf29","#ed3040"],"Champion-romania":["#2867ee","#ffcf29","#ed3040"],"Champion-russia":["#ffffff","#2867ee","#ed3040"],"Champion-slovakia":["#ffffff","#2867ee","#ed3040"],"Champion-spain":["#ed3040","#ffcf29","#ed3040"],"Champion-sweden":["#2867ee","#ffcf29","#2867ee"],"Champion-switzerland":["#ed3040","#ffffff","#ed3040"],"Champion-turkey":["#ed3040","#ffffff","#ed3040"],"Champion-ukraine":["#2867ee","#ffcf29","#2867ee"],"Champion-usa":["#2867ee","#ffffff","#ed3040"],"Champion-wales":["#ffffff","#ed3040","#2ed56b"],"Champion-chile":["#2867ee","#ffffff","#ed3040"],"Champion-argentina":["#6ac7ff","#ffffff","#6ac7ff"],"Champion-brazil":["#2ed56b","#ffcf29","#2867ee"],"Champion-mexico":["#2ed56b","#ffffff","#ed3040"]});
 const extraProfiles203=Object.freeze({Centaur:['#bb8348','#ffdc9f','spark'],Saturn:['#ab72ff','#f3ccff','prism'],Goal:['#31d56d','#ffffff','spark'],Referee:['#d5e1ed','#ffffff','spark'],Kick:['#ff912a','#ffedbe','flare']});
 const premiumCache=new Map();
 function premiumTexture(doc,key,profile=premiumProfiles[key]){
  if(premiumCache.has(key))return premiumCache.get(key);
  const canvas=doc.createElement('canvas');canvas.width=160;canvas.height=56;const c=canvas.getContext('2d');if(!c)return null;
  const g=c.createLinearGradient(152,28,0,28);g.addColorStop(0,profile[1]);g.addColorStop(.20,profile[0]);g.addColorStop(.60,profile[0]+'66');g.addColorStop(1,profile[0]+'00');
  c.fillStyle=g;c.beginPath();c.moveTo(154,28);c.quadraticCurveTo(115,1,0,28);c.quadraticCurveTo(115,55,154,28);c.fill();
  const inner=c.createLinearGradient(152,28,54,28);inner.addColorStop(0,'#ffffff');inner.addColorStop(.35,profile[1]);inner.addColorStop(1,profile[0]+'00');c.fillStyle=inner;c.beginPath();c.moveTo(154,28);c.quadraticCurveTo(124,17,54,28);c.quadraticCurveTo(124,39,154,28);c.fill();premiumCache.set(key,canvas);return canvas;
 }
 function drawPremium(ctx,design,power,time,glow=1,doc=root.document){
  const key=design||'base',lanes=Object.hasOwn(nationalLanes203,key)?nationalLanes203[key]:null,p=Object.hasOwn(premiumProfiles,key)?premiumProfiles[key]:Object.hasOwn(extraProfiles203,key)?extraProfiles203[key]:lanes?[lanes[0],lanes[1],'royal']:null;if(!p||!Number.isFinite(time))return false;
  const arts=lanes?lanes.map(color=>premiumTexture(doc,'national:'+color,[color,'#fff6e8','royal'])):[premiumTexture(doc,key,p)];if(arts.some(a=>!a))return false;
  const v=Math.max(0,Math.min(1,Number(power)||0)),q=Math.max(0,Math.min(1,Number(glow)||0));
  ctx.save();try{ctx.globalCompositeOperation='lighter';
   for(let lane=-1;lane<=1;lane++){const y=lane*11.5,x=-67+Math.abs(lane)*3,length=(13+v*39)*(1+.07*Math.sin(time*.024+lane*1.6)),width=7+v*8;ctx.globalAlpha=.65+.35*v;ctx.drawImage(arts[lanes?lane+1:0],x-length*.95,y-width*.5,length,width);}
   const count=q>.6?10:q>.15?5:2;for(let i=0;i<count;i++){const age=((time*.0018+i/count)%1+1)%1,lane=i%3-1,x=-74-age*(15+v*64),y=lane*11.5+Math.sin(i*12.9+age*3)*(2+age*8),r=(1-age)*(1.3+q*1.2);ctx.globalAlpha=(1-age)*(.22+.65*v)*(.4+.6*q);ctx.fillStyle=lanes?lanes[lane+1]:i%3===0?p[1]:p[0];ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1;
    if(p[2]==='cross'){ctx.fillRect(x-r*.45,y-r,r*.9,r*2);ctx.fillRect(x-r,y-r*.45,r*2,r*.9);}
    else if(p[2]==='hex'||p[2]==='prism'){ctx.beginPath();const n=p[2]==='hex'?6:4;for(let j=0;j<n;j++){const a=j*Math.PI*2/n;j?ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.closePath();ctx.stroke();}
    else if(p[2]==='mist'){ctx.globalAlpha*=.5;ctx.beginPath();ctx.arc(x,y,2+r*2,0,Math.PI*2);ctx.fill();}
    else if(p[2]==='flare'){ctx.fillRect(x-r*2.5,y-r*.45,r*5,r*.9);}
    else{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
   }
  }finally{ctx.restore();}return true;
 }
 const api={anchors,level,draw,drawPremium,premiumProfiles,nationalLanes203,extraProfiles203};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ggThruster143=api;
})(typeof globalThis!=='undefined'?globalThis:this);
