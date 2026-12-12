'use strict';
(function(root){
 const names=['','Piloto espacial básico','Piloto espacial','Piloto espacial jefe','Sargento básico','Sargento','Sargento jefe','Teniente básico','Teniente','Teniente jefe','Capitán básico','Capitán','Capitán jefe','Comandante básico','Comandante','Comandante jefe','Coronel básico','Coronel','Coronel jefe','General básico','General','General jefe','Buscado','Administrador'];
 const cache=new Map(),companyCache=new Map();
 function star(g,x,y,r){
  g.beginPath();
  for(let i=0;i<10;i++){
   const a=(i/5-.5)*Math.PI,d=i%2?r*.46:r;
   g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);
  }
  g.closePath();g.fill();
 }
 function badge(rank){
  rank=Number(rank);
  if(!Number.isInteger(rank)||rank<1||rank>23)return null;
  if(cache.has(rank))return cache.get(rank);
  const c=document.createElement('canvas');c.height=48;c.width=rank===21?72:48;
  const g=c.getContext('2d');g.translate(c.width/2,24);
  const colors=rank<=9?['#e3eff4','#748899']:rank<=12?['#eff6ff','#91abcb']:rank<=18?['#fff0a3','#ad6824']:rank<=21?['#fff7c8','#dc8e34']:rank===22?['#ffaaa1','#a93636']:['#adf5ff','#1689ae'];
  const metal=g.createLinearGradient(0,-20,0,20);metal.addColorStop(0,colors[0]);metal.addColorStop(1,colors[1]);
  if(rank===21){
   g.fillStyle=metal;
   for(const side of [-1,1]){
    for(let feather=0;feather<3;feather++){
     const tip=35-feather*4;
     const y=-13+feather*6;
     g.beginPath();
     g.moveTo(side*14,y+5);
     g.lineTo(side*tip,y);
     g.lineTo(side*(tip-2),y+4);
     g.lineTo(side*14,y+8);
     g.closePath();
     g.fill();
    }
   }
  }
  g.beginPath();g.moveTo(-17,-16);g.lineTo(17,-16);g.lineTo(15,8);g.lineTo(0,20);g.lineTo(-15,8);g.closePath();
  g.fillStyle='#111a23';g.fill();g.strokeStyle=metal;g.lineWidth=2.5;g.stroke();
  // GG: insignia de propietario independiente de los rangos militares.
  if(rank===23){g.fillStyle=metal;g.font='bold 14px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('ADM',0,0);g.fillRect(-8,10,16,2);cache.set(rank,c);return c;}
  const grade=(rank-1)%3+1;
  if(rank>=17&&rank<=21){
   const positions={
    17:[[0,-2,10]],
    18:[[-8,-2,7.4],[8,-2,7.4]],
    19:[[0,-9,7.2],[-8,5,7.2],[8,5,7.2]],
    20:[[0,-1,13]]
   }[Math.min(rank,20)];
   g.fillStyle='#291d1a';g.fillRect(-14,-13,28,25);
   g.fillStyle=metal;
   for(const [x,y,r] of positions)star(g,x,y,r);
   g.fillRect(-6,14,12,1.5);
   cache.set(rank,c);return c;
  }

  g.fillStyle=metal;
  if(rank<=6){
   g.lineWidth=2.7;
   for(let i=0;i<grade;i++){const y=-10+i*7;g.beginPath();g.moveTo(-10,y);g.lineTo(0,y+5);g.lineTo(10,y);g.stroke();}
   if(rank>3)g.fillRect(-5,12,10,2);
  }else{
   for(let i=0;i<grade;i++)star(g,(i-(grade-1)/2)*9,-6,4.5);
   for(let i=0;i<Math.min(5,Math.floor((rank-7)/3)+1);i++)g.fillRect(-12+i*5,5,4,5);
  }
  cache.set(rank,c);return c;
 }
 function companyBadge(company){
  const id=Number(company),color=['','#ff685f','#65bcff','#87e566'][id];
  if(!color)return null;
  if(companyCache.has(id))return companyCache.get(id);
  const c=document.createElement('canvas');c.width=c.height=32;
  const g=c.getContext('2d');g.translate(16,16);
  g.fillStyle='#0c141d';g.strokeStyle=color;g.lineWidth=2.5;
  g.beginPath();
  for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(Math.cos(a)*13,Math.sin(a)*13);}
  g.closePath();g.fill();g.stroke();
  g.fillStyle=color;g.strokeStyle=color;g.lineWidth=3;
  if(id===1){g.beginPath();g.moveTo(-7,6);g.lineTo(0,-7);g.lineTo(7,6);g.closePath();g.stroke();}
  if(id===2){g.rotate(Math.PI/4);g.fillRect(-5,-5,10,10);}
  if(id===3){g.beginPath();g.moveTo(-7,-5);g.lineTo(0,7);g.lineTo(7,-5);g.stroke();}
  companyCache.set(id,c);return c;
 }
 function drawBadge(ctx,image,rank,x,y,time){
  const local=root.ggLocalPack,key='ui:rank:'+Number(rank);
  if(Number(rank)===23&&local?.has(key)&&local.drawRC81){ctx.save();try{ctx.translate(x+9,y+9);if(local.drawRC81(ctx,key,{width:18,height:18}))return;}finally{ctx.restore();}}
  const width=18*image.width/image.height;
  ctx.drawImage(image,x+(18-width)/2,y,width,18);
  if(Number(rank)<13||Number(rank)>21)return;
  const phase=(time+Number(rank)*137)%4400;
  if(phase>=560)return;
  const f=phase/560;
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.sin(f*Math.PI)*.7;
  ctx.fillStyle='#fff0b5';star(ctx,x+3+12*f,y+5,2.7);ctx.restore();
 }
 function icon(rank){const c=document.createElement('canvas');c.height=48;c.width=Number(rank)===21?72:48;c.className='gg-rank-icon';if(Number(rank)===21)c.style.width='33px';c.setAttribute('role','img');c.setAttribute('aria-label',names[rank]||'Rango sin consultar');c.title=names[rank]||'Rango sin consultar';const img=badge(rank);if(img)c.getContext('2d').drawImage(img,0,0);const local=root.ggLocalPack,key='ui:rank:'+Number(rank);if(Number(rank)===23&&local?.has(key))local.paintArt(c.getContext('2d'),key,c.width,c.height);return c;}
 function list(current){const out=document.createElement('div');out.className='gg-rank-list';for(let i=1;i<names.length;i++){const row=document.createElement('div');row.className='gg-rank-row';row.dataset.current=String(Number(current)===i);const label=document.createElement('span');label.textContent=names[i];row.append(icon(i),label);out.append(row);}return out;}
 const gateOrder=['alpha','beta','gamma','delta','epsilon','zeta','kappa','lambda','hades'];
 function gateMarks(completed,preferred,preview=false){
  const set=new Set(Array.isArray(completed)?completed:[]);
  const gates=gateOrder.filter(g=>set.has(g)).slice(0,6);
  const triangle=gates.length===6||preview,crown=set.has('kronos')||preview;
  const emblem=preferred==='triangle'&&triangle?'triangle':crown?'crown':triangle?'triangle':null;
  return {gates,rows:Math.ceil(gates.length/3),crown,triangle,emblem};
 }
 function drawGateEmblem(ctx,emblem,x,y){
  ctx.save();ctx.translate(x,y);
  const gold=ctx.createLinearGradient(-8,-18,7,0);
  gold.addColorStop(0,'#bb7822');gold.addColorStop(.45,'#fff2a2');gold.addColorStop(1,'#d99828');
  ctx.fillStyle=ctx.strokeStyle=gold;ctx.lineWidth=1.4;
  ctx.beginPath();
  if(emblem==='triangle'){
   ctx.scale(.72,.72);
   ctx.moveTo(0,-18);ctx.lineTo(10,0);ctx.lineTo(-10,0);ctx.closePath();ctx.stroke();
   for(const [dx,dy] of [[0,-9.2],[-3.5,-3.7],[3.5,-3.7]]){
    ctx.beginPath();ctx.arc(dx,dy,1.8,0,Math.PI*2);ctx.stroke();
   }
  }else{
   ctx.moveTo(-8,-10);ctx.lineTo(-4,-5);ctx.lineTo(-3,-11);ctx.lineTo(0,-5);
   ctx.lineTo(3,-11);ctx.lineTo(4,-5);ctx.lineTo(8,-10);
   ctx.lineTo(5.5,-2.5);ctx.lineTo(-5.5,-2.5);ctx.closePath();ctx.fill();
   ctx.fillRect(-5.5,-1.75,11,.7);ctx.fillRect(-5.5,-.45,11,.7);
  }
  ctx.restore();
 }
 function drawGateMarks(ctx,marks,x,nameY){if(marks.emblem){drawGateEmblem(ctx,marks.emblem,x,nameY-12);return;}ctx.save();ctx.strokeStyle='#f5dc83';ctx.lineWidth=1.2;ctx.shadowColor='#060a12';ctx.shadowBlur=2;for(let row=0;row<marks.rows;row++){const count=Math.min(3,marks.gates.length-row*3);for(let col=0;col<count;col++){ctx.beginPath();ctx.arc(x+(col-(count-1)/2)*8,nameY-15-(marks.rows-1-row)*8,2.5,0,Math.PI*2);ctx.stroke();}}ctx.restore();}
 root.ggRankVisual={names,badge,companyBadge,drawBadge,icon,list,gateMarks,drawGateMarks};
})(window);