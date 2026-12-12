'use strict';
// GOLD GAMING original procedural artwork. No external sprites.
(function(root){
 const active=()=>root.ggVisualTheme?.current()==='classic';
 const names=['alpha','beta','gamma','delta','epsilon','zeta','kappa','lambda','kronos','hades','kuiper'];
 const aliases={alfa:'alpha',alfa1:'alpha',gama:'gamma',épsilon:'epsilon'};
 const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function gateType(p,insideGate=''){
  const kind=norm(p?.kind),fields=[p?.gate,p?.gateId,p?.galaxyGate,p?.to,p?.id,p?.name,p?.type];
  for(const field of fields){const tokens=norm(field).split(/[^a-z0-9]+/);for(const tok of tokens){const k=aliases[tok]||tok;if(names.includes(k))return k;}}
  if(kind==='exit')return 'exit';if(kind==='arrival')return 'arrival';
  if(kind==='galaxy'){const fallback=norm(insideGate);return names.includes(fallback)?fallback:'galaxy';}
  return 'normal';
 }
 const specs={
  normal:[6,44,12,'#7cc6dc',0],arrival:[4,43,10,'#99c8ef',1],exit:[4,38,12,'#77e0ac',1],
  galaxy:[8,51,13,'#d8bb78',0],alpha:[3,53,14,'#96d8fa',2],beta:[4,52,15,'#e9b981',1],
  gamma:[5,50,14,'#b9a8ed',3],delta:[6,52,12,'#8fe3cc',2],epsilon:[3,54,10,'#4ed3ce',4],
  zeta:[5,53,15,'#f16b69',4],kappa:[4,52,18,'#8cb5f4',3],lambda:[9,51,10,'#cad4dd',0],
  kronos:[6,54,14,'#e9c96c',5],hades:[7,51,16,'#a48dc3',3],kuiper:[8,50,11,'#76d0ba',2]
 };
 function polygon(c,pts,fill,stroke='#566b84',line=1){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}}
 function ring(c,r,w,color){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=w;c.stroke();}
// RC84.5.6: per-gate texture routing, using locally provided authorized PNG/WebP assets.
 const portalTextureSources={"normal":{"url":"./assets/portales-rc8456/normal-29df0da10a14.png","size":112},"galaxy":{"url":"./assets/portales-rc8456/galaxy-2b38cea5524a.png","size":132},"alpha":{"url":"./assets/portales-rc8456/alpha-3d085c36e262.png","size":132},"beta":{"url":"./assets/portales-rc8456/beta-a89f16b0a017.png","size":132},"gamma":{"url":"./assets/portales-rc8456/gamma-39703d23e68f.png","size":132},"delta":{"url":"./assets/portales-rc8456/delta-5197b1549bea.png","size":132},"epsilon":{"url":"./assets/portales-rc8456/epsilon-bd427c2926d8.png","size":132},"zeta":{"url":"./assets/portales-rc8456/zeta-7d5f0c67248a.png","size":132},"kappa":{"url":"./assets/portales-rc8456/kappa-b7d6a4c5da7b.png","size":132},"lambda":{"url":"./assets/portales-rc8456/lambda-3692c0ba305e.png","size":132},"kronos":{"url":"./assets/portales-rc8456/kronos-2d3a1b73ea4d.png","size":132},"hades":{"url":"./assets/portales-rc8456/hades-522187fb2ee1.png","size":132}};
 const portalTextureCache=new Map(),portalTextureDraws={};
 function portalTexture(key,c){
  // Entrance/exit stages and Kuiper intentionally retain their existing treatment.
  const entry=portalTextureSources[key];if(!entry)return false;
  let img=portalTextureCache.get(key);
  if(!img){img=new root.Image();img.decoding='async';img.src=entry.url;portalTextureCache.set(key,img);}
  if(!img.complete||!img.naturalWidth||!img.naturalHeight)return false;
  const scale=entry.size/Math.max(img.naturalWidth,img.naturalHeight);
  const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(img,-w/2,-h/2,w,h);}finally{c.restore();}
  portalTextureDraws[key]=(portalTextureDraws[key]||0)+1;
  return true;
 }
 function portalTextureReport(){
  return Object.fromEntries(Object.entries(portalTextureSources).map(([k,e])=>{
   const img=portalTextureCache.get(k);
   return [k,{url:e.url,estado:!img?'sin visitar':!img.complete?'cargando':img.naturalWidth?'textura cargada':'error',dibujos:portalTextureDraws[k]||0}];
  }));
 }

 function portal(c,p,t,insideGate){
  if(!active())return null;
  const key=gateType(p,insideGate);if(portalTexture(key,c))return key;
  const [n,r,w,color,form]=specs[key];c.save();
  try{
   c.scale(1,.84);
   const metal=c.createLinearGradient(-r,-r,r,r);metal.addColorStop(0,'#9aaec1');metal.addColorStop(.3,'#354b60');metal.addColorStop(.56,'#101c2d');metal.addColorStop(.82,'#566d85');metal.addColorStop(1,'#a8bfd0');
   ring(c,r-5,w+7,'#101b29');ring(c,r,w,metal);ring(c,r-9,2,'#7c91a8');ring(c,r+6,2,'#34475e');
   for(let j=0;j<n;j++){c.save();c.rotate(j*Math.PI*2/n+Math.PI/n);
    const a=form===4?15:form===2?11:form===5?13:9,outer=r+(form===4?16:form===3?12:form===5?10:7);
    polygon(c,[[-a,r-8],[-a-3,r+2],[-a+2,outer],[a-2,outer],[a+3,r+2],[a,r-8]],metal,'#8a9caf',1);
    polygon(c,[[-a+3,r-3],[a-3,r-3],[a-5,r+2],[-a+5,r+2]],'#142234',color,1);
    if(form===1||form===3||form===5){c.fillStyle=color;c.fillRect(-2,r+4,4,5);}
    c.restore();
   }
   // Inset emissive segments, not a decorative outer halo.
   for(let j=0;j<n;j++){const a=j*Math.PI*2/n+.1;c.beginPath();c.arc(0,0,r-13,a,a+Math.PI/n*.86);c.strokeStyle=color;c.lineWidth=2.4;c.stroke();}
   if(form===5){for(let j=0;j<6;j++){c.save();c.rotate(j*Math.PI/3);c.fillStyle=color;c.fillRect(-4,-r+18,8,3);c.restore();}}
   const phase=(Number(t)||0)/1800;for(let i=0;i<3;i++){const a=phase+i*Math.PI*2/3;c.fillStyle=color;c.globalAlpha=.65;c.beginPath();c.arc(Math.cos(a)*(r-13),Math.sin(a)*(r-13),1.8,0,Math.PI*2);c.fill();}
  }finally{c.restore();}return key;
 }
 // Server spawnBox emits id, zone, x, y, value, with no kind/type.
 function isBonusBox(b){
  if(!b||typeof b!=='object')return false;
  const kinds=[b.kind,b.type].filter(x=>x!=null&&String(x).trim()!=='').map(x=>norm(x).replace(/[^a-z]/g,''));
  if(kinds.length)return kinds.some(k=>['bonus','bonusbox','bonusboxes'].includes(k));
  return b.id!=null&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&(b.value==null||Number.isFinite(b.value)&&b.value>=0);
 }
 const calls={bonus:0,rank:0,spartan:0};
 // RC84.5.5: reuse the user-supplied RC82 sprite for all Spartan variants.
 const spartanImages=new Map(),spartanSources={};
 function spartanKey(code,rank,design){
  if(norm(design)!=='spartan')return null;
  return './assets/vant-rc204/spartan-rc82-3fb5d170.webp';
 }
 function spartanImage(url){
  if(!spartanImages.has(url)){
   const img=new root.Image();img.decoding='async';img.src=url;spartanImages.set(url,img);
  }
  return spartanImages.get(url);
 }
 function imageReady(img){return img?.complete&&img.naturalWidth>0&&img.naturalHeight>0;}
 function renderSpartan(c,img,width){
  const h=width*img.naturalHeight/img.naturalWidth;
  c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(img,-width/2,-h/2,width,h);}finally{c.restore();}
 }
 function spartan(c,design,width=32,code='iris',rank=6){
  if(!active())return false;const url=spartanKey(code,rank,design);
  if(!url)return false;
  const img=spartanImage(url),fallback=img.complete&&!img.naturalWidth&&url!==spartanKey('iris',6,'Spartan')?spartanImage(spartanKey('iris',6,'Spartan')):img;
  if(imageReady(fallback)){renderSpartan(c,fallback,width);calls.spartan++;spartanSources[norm(code)||'iris']=fallback===img?url:spartanKey('iris',6,'Spartan');}
  // Suppress the previous sprite only while the approved RC82 image is loading.
  return !fallback.complete || imageReady(fallback);
 }
 function spartanArt(c,category,p){
  if(!active())return false;
  const url=category==='droneDesigns'&&norm(p?.id)==='spartan'?spartanKey('iris',6,'Spartan'):category==='drones'?spartanKey(p?.id,p?.rank,p?.design):null;
  if(!url)return false;
  const img=spartanImage(url),canvas=c.canvas;
  const paint=(source)=>{if(!active()||!imageReady(source))return;
   const w=canvas.width,h=canvas.height,scale=Math.min(w*.83/source.naturalWidth,h*.83/source.naturalHeight);
   c.save();try{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.translate(w/2,h/2);renderSpartan(c,source,source.naturalWidth*scale);}finally{c.restore();}
   if(canvas.dataset){canvas.dataset.ggTextureKey='drone:spartan';canvas.dataset.ggTextureStatus='RC82-recuperado';}
  };
  const fallback=()=>{const alt=spartanImage(spartanKey('iris',6,'Spartan'));if(imageReady(alt))paint(alt);else if(!alt.complete)alt.addEventListener('load',()=>paint(alt),{once:true});};
  if(imageReady(img))paint(img);else if(img.complete)return false;else{img.addEventListener('load',()=>paint(img),{once:true});img.addEventListener('error',fallback,{once:true});}
  return true;
 }
// RC84.5.7: use the existing RC112 faction base sprites in Retro.
 const baseSources8457={"MMO":"./assets/bases-rc112/mmo-8662edc406eb.webp","EIC":"./assets/bases-rc112/eic-a16efa015a92.webp","VRU":"./assets/bases-rc112/vru-948526ea39b2.webp"};
 const baseImages8457=new Map(),baseDraws8457={};
 function base8457(c,b){
  if(!active())return false;
  const key=String(b?.name||b?.company||'').trim().toUpperCase(),src=baseSources8457[key];
  if(!src)return false;
  let img=baseImages8457.get(key);
  if(!img){img=new root.Image();img.decoding='async';img.src=src;baseImages8457.set(key,img);}
  if(!imageReady(img))return false;
  const scale=340/Math.max(img.naturalWidth,img.naturalHeight);
  const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(img,-w/2,-h/2,w,h);
    c.shadowBlur=0;c.fillStyle='#fff';c.font='bold 13px system-ui';c.textAlign='center';c.fillText('BASE '+key+' · ZONA SEGURA',0,h/2+17);
  }finally{c.restore();}
  baseDraws8457[key]=(baseDraws8457[key]||0)+1;
  return true;
 }
 function baseReport8457(){
  return Object.fromEntries(Object.entries(baseSources8457).map(([k,url])=>{
   const img=baseImages8457.get(k);return [k,{url,estado:!img?'sin visitar':!img.complete?'cargando':imageReady(img)?'textura cargada':'error',dibujos:baseDraws8457[k]||0}];
  }));
 }

 function bonus(c,b,t){
  if(!active()||!isBonusBox(b))return false;
  c.save();try{
   const metal=c.createLinearGradient(-15,-13,15,15);metal.addColorStop(0,'#e1d0a8');metal.addColorStop(.45,'#8e6241');metal.addColorStop(1,'#3a2928');
   polygon(c,[[-14,-5],[0,-14],[14,-5],[0,4]],metal,'#d6b77b');
   polygon(c,[[-14,-5],[0,4],[0,15],[-14,6]],'#64442f','#b18a5d');
   polygon(c,[[0,4],[14,-5],[14,6],[0,15]],'#3f3940','#b18a5d');
   polygon(c,[[-8,-4],[0,-9],[8,-4],[0,1]],'#2c423e','#8fd9c9');
   c.fillStyle='#b6f6e9';c.globalAlpha=.8+.2*Math.sin((Number(t)||0)/280);c.fillRect(-2,-5,4,4);
  }finally{c.restore();}calls.bonus++;return true;
 }
 const skillIds=Object.freeze({absorption:'shield-mechanics',alien:'alien-hunter',evade1:'evasion-i',evade2:'evasion-ii',optics:'electro-optics',bounty1:'bounty-i',bounty2:'bounty-ii'});
 function skill(c,k){
  if(!active())return false;const code=skillIds[k?.id];if(!code)return false;
  const color=code.startsWith('evasion')||code==='shield-mechanics'?'#75d6ef':'#ff8b74';
  c.save();try{
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);c.scale(c.canvas.width/96,c.canvas.height/96);
   const g=c.createLinearGradient(0,0,96,96);g.addColorStop(0,'#28384e');g.addColorStop(.65,'#0b1725');g.addColorStop(1,'#182c3b');
   polygon(c,[[15,3],[80,3],[94,17],[94,80],[80,94],[15,94],[2,80],[2,17]],g,'#556b83',2);
   c.translate(48,48);c.strokeStyle=color;c.lineWidth=3;c.lineCap='round';
   function line(points){c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();}
   if(code==='shield-mechanics'){polygon(c,[[0,-27],[25,-15],[18,14],[0,26],[-18,14],[-25,-15]],'#294862',color,2);ring(c,12,3,color);line([[-7,5],[0,12],[13,-8]]);}
   else if(code.startsWith('evasion')){polygon(c,[[0,-28],[18,12],[0,6],[-18,12]],'#9fb9d0',color,2);line([[-27,4],[-20,20],[-14,25]]);line([[27,4],[20,20],[14,25]]);if(code.endsWith('ii'))line([[-30,19],[-23,30],[-14,34]]);}
   else if(code==='alien-hunter'){polygon(c,[[0,-25],[12,-11],[29,-8],[13,18],[0,11],[-13,18],[-29,-8],[-12,-11]],'#3e566c',color,2);line([[-12,-3],[-6,3],[0,-3],[6,3],[12,-3]]);}
   else if(code==='electro-optics'){polygon(c,[[-31,0],[-18,-12],[0,-18],[18,-12],[31,0],[18,12],[0,18],[-18,12]],'#283c51',color,2);ring(c,10,3,color);line([[-27,-20],[-27,-29],[-16,-29]]);line([[27,20],[27,29],[16,29]]);}
   else {ring(c,24,3,color);ring(c,13,2,'#96adc2');for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2);line([[0,-31],[0,-19]]);c.restore();}polygon(c,[[0,-7],[7,0],[0,7],[-7,0]],color,null);if(code.endsWith('ii'))ring(c,31,1,'#d5aeb1');}
   if(/-i{1,2}$/.test(code)){c.font='bold 13px sans-serif';c.fillStyle='#eaf8ff';c.textAlign='right';c.fillText(code.endsWith('ii')?'II':'I',36,35);}
  }finally{c.restore();}if(c.canvas?.dataset){c.canvas.dataset.ggTextureKey='skill:'+code;c.canvas.dataset.ggTextureStatus='retro-original';}return true;
 }
 function rank(c,value,x,y){
  if(!active())return false;const n=Number(value);if(!Number.isInteger(n)||n<1||n>23)return false;
  c.save();try{c.translate(x+9,y+7);const tier=Math.floor((n-1)/3),grade=(n-1)%3+1;
   polygon(c,[[-8,-7],[8,-7],[8,4],[0,9],[-8,4]],'#1c2e45','#9dbbd6',.8);
   c.strokeStyle=tier>=4?'#e7d095':'#c9e0ef';c.lineWidth=1.2;
   for(let i=0;i<grade;i++){const yy=-4+i*3;c.beginPath();c.moveTo(-4,yy);c.lineTo(0,yy-2);c.lineTo(4,yy);c.stroke();}
   if(tier){c.fillStyle=tier>=4?'#e7d095':'#94c8e2';for(let i=0;i<Math.min(tier,6);i++)c.fillRect(-6+i*2.2,5,1.5,1.5);}
  }finally{c.restore();}return true;
 }
 function visibleBadge(badge){
  if(!badge||!(badge.width>0)||!(badge.height>0))return false;
  try{const a=badge.getContext?.('2d')?.getImageData(0,0,badge.width,badge.height)?.data;if(a){for(let i=3;i<a.length;i+=4)if(a[i])return true;return false;}}catch{}
  return !!(badge.naturalWidth||badge.width);
 }
 const rankCache=new Map();
 function retroBadge(n){
  const revision=root.ggLocalGoliath?.revision?.()||0,key=revision+':'+n;
  if(rankCache.has(key))return rankCache.get(key);
  if(!root.document?.createElement)return null;
  const canvas=root.document.createElement('canvas');canvas.width=canvas.height=48;
  const c=canvas.getContext('2d');if(!c)return null;
  c.translate(24,24);
  // Restore the already installed rank renderer; reject transparent atlas cells.
  let drawn=!!root.ggLocalGoliath?.rank?.(c,n,48);
  if(!drawn||!visibleBadge(canvas)){
   c.clearRect(-24,-24,48,48);
   if(typeof root.ggClassicHud?.rank==='function'){root.ggClassicHud.rank(c,n);drawn=visibleBadge(canvas);}
   else drawn=false;
  }
  if(!drawn){c.clearRect(-24,-24,48,48);c.scale(48/18,48/18);rank(c,n,-9,-7);}
  if(rankCache.size>50)rankCache.clear();rankCache.set(key,canvas);return canvas;
 }
 function drawRank(c,api,badge,value,x,y,t){
  if(!active()){
   if(typeof api?.drawBadge==='function'&&badge){api.drawBadge(c,badge,value,x,y,t);return true;}
   if(visibleBadge(badge)){c.drawImage(badge,x,y,18,18);return true;}return false;
  }
  const n=Number(value);if(!Number.isInteger(n)||n<1||n>23)return false;
  const image=retroBadge(n);
  c.save();try{
   c.globalAlpha=1;c.imageSmoothingEnabled=true;
   if(image)c.drawImage(image,x,y,18,18);
   else if(visibleBadge(badge))c.drawImage(badge,x,y,18,18);
   else rank(c,n,x,y);
  }finally{c.restore();}
  calls.rank++;return true;
 }
 function rankIcon(value){
  const api=root.ggRankVisual;
  if(!active())return api.icon(value);
  const canvas=root.document.createElement('canvas');canvas.width=canvas.height=48;canvas.className='gg-rank-icon';
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',api?.names?.[value]||'Rango');const c=canvas.getContext('2d');
  const image=retroBadge(Number(value));if(c&&image)c.drawImage(image,0,0,48,48);
  canvas.dataset.ggRankRetro=String(value);return canvas;
 }
 function rankList(current){
  const api=root.ggRankVisual;if(!active())return api.list(current);
  const el=root.document.createElement('div');el.className='gg-rank-list';
  for(let i=1;i<(api?.names?.length||24);i++){const row=root.document.createElement('div');row.className='gg-rank-row';row.dataset.current=String(Number(current)===i);const label=root.document.createElement('span');label.textContent=api?.names?.[i]||String(i);row.append(rankIcon(i),label);el.append(row);}
  return el;
 }
 root.ggRetro845=Object.freeze({base:base8457,baseReport:baseReport8457,gateType,portal,bonus,isBonusBox,spartan,spartanKey,spartanArt,rankIcon,rankList,skill,rank,drawRank,retroBadge,report:()=>({...calls,spartanSources:{...spartanSources}}),skillIds,portalTypes:Object.keys(specs),portalTextureReport});
})(window);
