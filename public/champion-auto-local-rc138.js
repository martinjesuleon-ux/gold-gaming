'use strict';
(function(root){
 if(!['localhost','127.0.0.1'].includes(location.hostname)||location.port!=='3001')return;
 const A=root.GGTextureAudit,keys=['sprite:classic-ship-goliath:Champion-usa','shop:designs:Champion-usa'],marker='RC138 USA original automático · ';
 let started=false;
 function status(message){root.ggChampionAutoStatus=message;const label=document.getElementById('gg-champion-auto-status');if(label)label.textContent=message;console.info('Champion USA:',message);}
 function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open('gg-classic-visuals',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('packs'))r.result.createObjectStore('packs');};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('MOD bloqueado'));});}
 async function read(){const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction('packs','readonly'),r=t.objectStore('packs').get('classic');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}}
 async function write(before,assets){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('packs','readwrite'),s=tx.objectStore('packs'),r=s.get('classic');let next,err;
  r.onsuccess=()=>{try{const old=r.result;if(!old?.assets||keys.some(k=>old.assets.find(x=>x.key===k)?.data!==before.assets.find(x=>x.key===k)?.data))throw Error('El MOD cambió durante la búsqueda; recarga el juego.');
   next=A.mergePack(old,assets);root.ggLocalPack.validate(next);
   for(const e of assets){const backup={asset:old.assets.find(x=>x.key===e.key)||null,at:new Date().toISOString()};s.put(backup,'manual-backup:'+e.key);s.put(backup,(e.source.includes('RC139 orientación USA')?'rc139-heading-backup:':'rc138-backup:')+e.key);}
   s.put(next,'classic');
  }catch(e){err=e;tx.abort();}};
  tx.oncomplete=()=>resolve(next);tx.onabort=tx.onerror=()=>reject(err||tx.error||Error('No se guardó el MOD'));});}finally{db.close();}}
 async function candidate(item){const raw=Uint8Array.from(atob(item.swf),c=>c.charCodeAt(0)),tags=await A.swf(raw);if(tags.length>120)throw Error('Demasiados bitmaps');const images=[];
  for(const tag of tags){try{const c=await A.bitmap(tag);if(c.width>=16&&c.height>=16&&c.width<=512&&c.height<=512)images.push({id:tag.id,w:c.width,h:c.height,c});}catch{}}
  const seq=A.candidateSequence(images);if(!seq||seq.items.length!==32)return null;return {item,group:seq.items};}
 function atlas(c){const g=c.group,w=Math.max(...g.map(x=>x.w)),h=Math.max(...g.map(x=>x.h)),sheet=document.createElement('canvas');sheet.width=w*8;sheet.height=h*4;if(sheet.width*sheet.height>16000000)throw Error('Atlas demasiado grande');const ctx=sheet.getContext('2d');g.forEach((x,i)=>ctx.drawImage(x.c,(i%8)*w+Math.floor((w-x.w)/2),Math.floor(i/8)*h+Math.floor((h-x.h)/2)));const first=g[0].c,scale=112/Math.max(w,h),s=112/Math.max(first.width,first.height),source=marker+c.item.source;return [{key:keys[0],source,data:sheet.toDataURL('image/png'),frames:32,columns:8,mode:'directional',heading:180,width:w*scale,height:h*scale,fps:12},{key:keys[1],source,data:first.toDataURL('image/png'),frames:1,columns:1,mode:'static',heading:0,width:first.width*s,height:first.height*s,fps:12}];}
 async function run(){
  if(started||!A||!root.ggLocalPack?.count()||root.ggVisualTheme?.current()!=='classic')return;started=true;
  try{
   const revision=root.ggLocalPack.revision(),old=await read();if(!old?.assets||keys.some(k=>!old.assets.some(x=>x.key===k)))return status('USA: falta el MOD completo');
   const flight=old.assets.find(x=>x.key===keys[0]),calibration=' · RC139 orientación USA -90°';
   if(flight.source.includes(calibration))return status('USA: orientación corregida -90° · prueba visual');
   // Only migrate the two ship57 variants already observed in the local test.
   if(/ship57\.swf/i.test(flight.source)&&((flight.mode==='directional'&&flight.frames===32&&/bitmaps impares 1–63/.test(flight.source)&&flight.heading===180)||(flight.mode==='static'&&flight.frames===1&&/bitmap 49 confirmado/.test(flight.source)&&flight.heading===0))){
    const replacement={...flight,heading:flight.heading-90,source:flight.source+calibration};
    if(root.ggLocalPack.revision()!==revision||root.ggVisualTheme?.current()!=='classic')throw Error('MOD cambió; recarga');
    const next=await write(old,[replacement]);if(root.ggLocalPack.revision()!==revision||root.ggVisualTheme?.current()!=='classic')return status('USA orientación guardada; recarga');
    const raw=JSON.stringify(next);if(!await root.ggLocalPack.load({size:raw.length,text:async()=>raw},false))return status('USA orientación guardada; recarga');
    return status('USA: orientación corregida -90° · prueba visual');
   }
   if(keys.every(k=>old.assets.find(x=>x.key===k)?.source?.startsWith(marker)))return status('USA: textura automática cargada');
   status('USA: buscando textura original en los ZIP locales…');const r=await fetch('/api/local/champion-usa',{cache:'no-store'});if(!r.ok)throw Error('Biblioteca local no disponible');
   const result=await r.json();if(result.ambiguous||result.candidates.length>1)return status('USA: varios originales posibles; no se modificó');
   if(!result.candidates.length)return status('USA: '+result.archives+' ZIP revisados; sin alternativa identificada');
   const c=await candidate(result.candidates[0]);if(!c)return status('USA: archivo encontrado, 32 poses no verificadas');
   const replacement=atlas(c);if(root.ggLocalPack.revision()!==revision||root.ggVisualTheme?.current()!=='classic')throw Error('MOD cambió; recarga');
   const next=await write(old,replacement);if(root.ggLocalPack.revision()!==revision||root.ggVisualTheme?.current()!=='classic')return status('USA guardada; recarga para verla');
   const raw=JSON.stringify(next);if(!await root.ggLocalPack.load({size:raw.length,text:async()=>raw},false))return status('USA guardada; recarga para verla');
   status('USA: original cargado · prueba el giro');
  }catch(e){status('USA: '+e.message+'; revisa el gestor');}
 }
 root.addEventListener('gg:localPack',run);root.addEventListener('gg:visualTheme',run);root.addEventListener('DOMContentLoaded',run);void run();
})(window);
