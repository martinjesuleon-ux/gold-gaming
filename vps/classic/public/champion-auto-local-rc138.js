'use strict';
(function(root){
 if(!['localhost','127.0.0.1'].includes(location.hostname)||location.port!=='3001')return;
 const A=root.GGTextureAudit,keys=['sprite:classic-ship-goliath:Champion-usa','shop:designs:Champion-usa'],marker='RC138 USA original automático · ';
 let started=false;
 function status(message){root.ggChampionAutoStatus=message;const label=document.getElementById('gg-champion-auto-status');if(label)label.textContent=message;console.info('Champion USA:',message);}
 function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open('gg-classic-visuals',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('packs'))r.result.createObjectStore('packs');};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('MOD bloqueado'));});}
 async function read(){const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction('packs','readonly'),r=t.objectStore('packs').get('classic');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}}
 async function write(before,assets){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('packs','readwrite'),s=tx.objectStore('packs'),r=s.get('classic');let next,err;
  r.onsuccess=()=>{try{const old=r.result;if(!old?.assets||[...keys,turkeyKey].some(k=>old.assets.find(x=>x.key===k)?.data!==before.assets.find(x=>x.key===k)?.data))throw Error('El MOD cambió durante la búsqueda; recarga el juego.');
   next=A.mergePack(old,assets);root.ggLocalPack.validate(next);
   for(const e of assets){const backup={asset:old.assets.find(x=>x.key===e.key)||null,at:new Date().toISOString()};s.put(backup,'manual-backup:'+e.key);s.put(backup,'rc140-usa-original:'+e.key);}
   s.put(next,'classic');
  }catch(e){err=e;tx.abort();}};
  tx.oncomplete=()=>resolve(next);tx.onabort=tx.onerror=()=>reject(err||tx.error||Error('No se guardó el MOD'));});}finally{db.close();}}
 async function candidate(item){const raw=Uint8Array.from(atob(item.swf),c=>c.charCodeAt(0)),tags=await A.swf(raw);if(tags.length>120)throw Error('Demasiados bitmaps');const images=[];
  for(const tag of tags){try{const c=await A.bitmap(tag);if(c.width>=16&&c.height>=16&&c.width<=512&&c.height<=512)images.push({id:tag.id,w:c.width,h:c.height,c});}catch{}}
  const seq=A.candidateSequence(images);if(!seq||seq.items.length!==32)return null;return {item,group:seq.items};}
 function atlas(c){const g=c.group,w=Math.max(...g.map(x=>x.w)),h=Math.max(...g.map(x=>x.h)),sheet=document.createElement('canvas');sheet.width=w*8;sheet.height=h*4;if(sheet.width*sheet.height>16000000)throw Error('Atlas demasiado grande');const ctx=sheet.getContext('2d');g.forEach((x,i)=>ctx.drawImage(x.c,(i%8)*w+Math.floor((w-x.w)/2),Math.floor(i/8)*h+Math.floor((h-x.h)/2)));const first=g[0].c,scale=112/Math.max(w,h),s=112/Math.max(first.width,first.height),source=marker+c.item.source;return [{key:keys[0],source,data:sheet.toDataURL('image/png'),frames:32,columns:8,mode:'directional',heading:180,width:w*scale,height:h*scale,fps:12},{key:keys[1],source,data:first.toDataURL('image/png'),frames:1,columns:1,mode:'static',heading:0,width:first.width*s,height:first.height*s,fps:12}];}

 const turkeyKey='sprite:classic-ship-goliath:Champion-turkey',usaLivery='RC140 USA · silueta Turquía, pintura propia';
 function decodeImage(src){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Atlas Turquía no legible'));i.src=src;});}
 function star(u,v,cx,cy,rx,ry){
  const x=(u-cx)/rx,y=(v-cy)/ry,r=Math.hypot(x,y),a=Math.atan2(y,x);
  return r<.52+.33*Math.cos(5*(a+Math.PI/2));
 }
 function paintPose(p,w,h,angle){
  const c=Math.cos(angle),s=Math.sin(angle);let lo=Infinity,hi=-Infinity,side=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(p[i+3]<48)continue;const dx=x+.5-w/2,dy=y+.5-h/2,f=dx*c+dy*s,t=-dx*s+dy*c;lo=Math.min(lo,f);hi=Math.max(hi,f);side=Math.max(side,Math.abs(t));}
  if(!Number.isFinite(lo)||hi-lo<5||side<2)throw Error('Pose Turquía vacía');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,a=p[i+3];if(!a)continue;
   const r=p[i],g=p[i+1],b=p[i+2],max=Math.max(r,g,b),min=Math.min(r,g,b);
   if(r<g+8||r<b+8||max-min<16)continue;
   const dx=x+.5-w/2,dy=y+.5-h/2,u=(dx*c+dy*s-lo)/(hi-lo),v=(-dx*s+dy*c)/side;
   const light=Math.max(0,Math.min(1,max/255)),shade=.30+.70*light;
   let rgb;
   if(u<.37){
    const isStar=star(u,v,.23,.25,.095,.21)||star(u,v,.23,-.25,.095,.21)||star(u,v,.12,0,.07,.16);
    rgb=isStar?[240,245,255]:[43,89,215];
   }else if(u>.50){
    // White inner hull with red trim and flag-style bands on the outer panels.
    const band=Math.floor((u-.5)*13)%2===0;
    rgb=Math.abs(v)>.63?(band?[238,239,247]:[218,35,49]):[232,235,244];
   }else rgb=[204,31,45];
   for(let k=0;k<3;k++)p[i+k]=Math.round(rgb[k]*shade);
  }return p;
 }
 async function usaFromTurkey(old){
  const e=old.assets.find(x=>x.key===turkeyKey);
  if(!e||e.mode!=='directional'||e.frames!==32||e.columns!==8||!/ship_goliath_design_turkish\.swf/i.test(e.source))throw Error('Falta el atlas Turquía confirmado de 32 poses');
  const im=await decodeImage(e.data),w=im.naturalWidth/8,h=im.naturalHeight/4;
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||im.naturalWidth*im.naturalHeight>16000000)throw Error('Atlas Turquía inválido');
  const sheet=document.createElement('canvas');sheet.width=im.naturalWidth;sheet.height=im.naturalHeight;const ctx=sheet.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
  for(let i=0;i<32;i++){const x=i%8*w,y=Math.floor(i/8)*h,frame=ctx.getImageData(x,y,w,h);paintPose(frame.data,w,h,(i*360/32-e.heading)*Math.PI/180);ctx.putImageData(frame,x,y);}
  const index=((Math.round(e.heading*32/360)%32)+32)%32,thumb=document.createElement('canvas');thumb.width=w;thumb.height=h;thumb.getContext('2d').drawImage(sheet,index%8*w,Math.floor(index/8)*h,w,h,0,0,w,h);
  const source=usaLivery+' · '+e.source,flight={...e,key:keys[0],source,data:sheet.toDataURL('image/png')},shop={key:keys[1],source,data:thumb.toDataURL('image/png'),frames:1,columns:1,mode:'static',heading:0,width:e.width,height:e.height,fps:12};
  if([flight,shop].some(x=>x.data.length>12*1024*1024))throw Error('Textura superior a 12 MB');
  return [flight,shop];
 }

 async function run(){
  if(started||!A||!root.ggLocalPack?.count()||root.ggVisualTheme?.current()!=='classic')return;started=true;
  try{
   const revision=root.ggLocalPack.revision(),old=await read();if(!old?.assets||keys.some(k=>!old.assets.some(x=>x.key===k)))return status('USA: falta el MOD completo');
   const flight=old.assets.find(x=>x.key===keys[0]);
   if(flight.source.startsWith(usaLivery)&&old.assets.find(x=>x.key===keys[1])?.source.startsWith(usaLivery))return status('USA: misma silueta y giro que Turquía · pintura USA');
   status('USA: preparando pintura sobre las 32 poses Turquía…');
   const replacement=await usaFromTurkey(old);
   if(root.ggLocalPack.revision()!==revision||root.ggVisualTheme?.current()!=='classic')throw Error('MOD cambió; recarga');
   const next=await write(old,replacement);
   if(root.ggLocalPack.revision()!==revision||root.ggVisualTheme?.current()!=='classic')return status('USA guardada; recarga para verla');
   const raw=JSON.stringify(next);if(!await root.ggLocalPack.load({size:raw.length,text:async()=>raw},false))return status('USA guardada; recarga para verla');
   status('USA: misma silueta y giro que Turquía · pintura USA');
  }catch(e){status('USA: '+e.message+'; revisa el gestor');}
 }
 root.addEventListener('gg:localPack',run);root.addEventListener('gg:visualTheme',run);root.addEventListener('DOMContentLoaded',run);void run();
})(window);
