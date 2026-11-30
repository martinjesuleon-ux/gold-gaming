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
  const anchor=classic?base+9:base,length=(classic?30+21*v:18+14*v)*pulse,width=(classic?12+5*v:17+6*v)*pulse;
  ctx.save();ctx.translate(-anchor,0);ctx.globalAlpha=classic?1:.8+.2*v;ctx.drawImage(art,-length*120/128,-width/2,length,width);
  if(v>.2&&glow>0){ctx.globalAlpha=(classic?.25:.19)*v*glow;ctx.strokeStyle='#7fd5ff';ctx.lineWidth=.9;for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(-length*.35,side*3.5);ctx.lineTo(-length-(classic?12:9)*v,side*4.5);ctx.stroke();}}
  ctx.restore();
 }
 const api={anchors,level,draw};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ggThruster143=api;
})(typeof globalThis!=='undefined'?globalThis:this);
