'use strict';
(function(root){
 const pack=root.ggClassicPack;if(!pack)return;
 const active=()=>root.ggVisualTheme?.current()==='classic',original={draw:pack.draw,shop:pack.shop,cover:pack.cover};let entries=new Map(),images=new Map(),generation=0,revision=0,autoAttempted=false,autoDisabled=false,autoPending=null,origin='none';
 function changed(){revision++;root.dispatchEvent?.(new root.Event('gg:localPack'));}
 const MAX=64*1024*1024, PAGE_MAX=12*1024*1024;
 const validImage=data=>typeof data==='string'&&/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(data);
 function validate(data){
  if(!data||data.version!==1||!Array.isArray(data.assets)||!data.assets.length||data.assets.length>500)throw Error('MOD inválido.');
  if(data.atlas!==undefined&&(typeof data.atlas!=='string'||data.atlas.length>12*1024*1024||!/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(data.atlas)))throw Error('Atlas incluido inválido.');
  const result=new Map();let total=data.atlas?.length||0;
  for(const e of data.assets){
   if(!e||typeof e.key!=='string'||!/^(shop|sprite|npc|map|portal|projectile|impact|mine|loot|base|ui):[a-zA-Z0-9_.:-]{1,110}$/.test(e.key)||result.has(e.key)||typeof e.source!=='string'||!e.source.trim())throw Error('Recurso inválido.');
   const {frames=1,columns=1,mode='static',heading=0,width=100,height=100,fps=12}=e;
   if(!Number.isInteger(frames)||frames<1||frames>120||!Number.isInteger(columns)||columns<1||columns>frames||!['static','directional','animated'].includes(mode)||(mode==='static'&&frames!==1)||![width,height].every(n=>Number.isFinite(n)&&n>=1&&n<=2048)||!Number.isFinite(heading)||Math.abs(heading)>360||!Number.isFinite(fps)||fps<1||fps>60)throw Error('Metadatos inválidos.');
   let pages;
   if(e.pages!==undefined){
    if(e.data!==undefined||!e.key.startsWith('npc:')||mode==='static'||!Array.isArray(e.pages)||e.pages.length<2||e.pages.length>8||!Number.isInteger(e.cellWidth)||!Number.isInteger(e.cellHeight)||e.cellWidth<1||e.cellHeight<1||e.cellWidth>2048||e.cellHeight>2048)throw Error('Páginas inválidas.');
    let start=0;
    pages=e.pages.map(p=>{
     if(!p||!validImage(p.data)||!Number.isInteger(p.frames)||p.frames<1||!Number.isInteger(p.columns)||p.columns<1||p.columns>p.frames)throw Error('Página inválida.');
     const w=p.columns*e.cellWidth,h=Math.ceil(p.frames/p.columns)*e.cellHeight;
     if(w>8192||h>8192||w*h>16000000)throw Error('Dimensiones de página inválidas.');
     total+=p.data.length;if(total>MAX||p.data.length>PAGE_MAX)throw Error('MOD demasiado grande.');
     const page={data:p.data,frames:p.frames,columns:p.columns,start,w,h};start+=p.frames;return page;
    });
    if(start!==frames)throw Error('Cantidad de fotogramas inválida.');
   }else{
    if(!validImage(e.data))throw Error('Recurso inválido.');
    total+=e.data.length;if(total>MAX||e.data.length>PAGE_MAX)throw Error('MOD demasiado grande.');
    pages=[{data:e.data,frames,columns,start:0}];
   }
   result.set(e.key,{data:e.data,frames,columns,mode,heading,width,height,fps,pages});
  }return result;
 }
 async function load(file){if(!active())throw Error('Selecciona modo Clásico.');if(!file||file.size<1||file.size>MAX)throw Error('Selecciona un MOD de hasta 64 MB.');const token=++generation;const data=JSON.parse(await file.text()),next=validate(data);if(token!==generation)return false;if(data.atlas!==undefined){if(!root.ggLocalGoliath?.loadData)throw Error('No se puede cargar el atlas incluido.');if(!await root.ggLocalGoliath.loadData(data.atlas)||token!==generation)return false;}entries=next;origin='manual';images.clear();changed();return true;}
 function clear(){generation++;autoDisabled=true;origin='none';entries.clear();images.clear();root.ggLocalGoliath?.clear();changed();}
 async function autoLoad83(){
  if(!active()||autoDisabled||autoAttempted||entries.size||!root.fetch)return false;
  if(autoPending)return autoPending;
  autoAttempted=true;const token=++generation;
  const job=(async()=>{
   try{
    const response=await root.fetch('./retro/rc83/manifest.json',{credentials:'same-origin',cache:'no-cache'});
    if(!response.ok)return false;
    const length=Number(response.headers?.get('content-length')||0);
    if(length>4096)return false;
    const raw=await response.text();if(raw.length>4096)return false;
    const manifest=JSON.parse(raw);
    if(manifest.version!==1||manifest.enabled!==true||manifest.file!=='pack.ggmod'||!Number.isInteger(manifest.bytes)||manifest.bytes<1||manifest.bytes>MAX||typeof manifest.sha256!=='string'||!/^[0-9a-f]{64}$/.test(manifest.sha256)||!root.crypto?.subtle)return false;
    if(token!==generation||!active())return false;
    const packResponse=await root.fetch('./retro/rc83/pack.ggmod',{credentials:'same-origin',cache:'no-cache'});
    if(!packResponse.ok||!packResponse.body?.getReader)return false;
    const reader=packResponse.body.getReader(),chunks=[];let size=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>manifest.bytes||token!==generation||!active()){await reader.cancel();return false;}chunks.push(value);}}finally{reader.releaseLock();}
    if(size!==manifest.bytes||token!==generation||!active())return false;
    const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
    const digest=Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
    if(digest!==manifest.sha256||token!==generation||!active())return false;
    const data=JSON.parse(new TextDecoder().decode(bytes)),next=validate(data);
    if(data.atlas!==undefined){if(!root.ggLocalGoliath?.loadData)return false;if(!await root.ggLocalGoliath.loadData(data.atlas)||token!==generation||!active())return false;}
    if(token!==generation||!active())return false;
    entries=next;origin='server';images.clear();changed();return true;
   }catch{return false;}
  })();
  autoPending=job;try{return await job;}finally{if(autoPending===job)autoPending=null;}
 }
 // Correct blue/cyan loot pixels once per decoded sheet, preserving alpha, highlights and animation.
 function warmLootPixels(pixels,key){
  const tone=key==='loot:cargo'?.48:key==='loot:bonus'?.76:null;
  if(tone===null)return pixels;
  for(let i=0;i<pixels.length;i+=4){const r=pixels[i],g=pixels[i+1],b=pixels[i+2],lo=Math.min(r,g,b),hi=Math.max(r,g,b);
   if(pixels[i+3]&&hi-lo>=18&&b>r+12&&g>r+8){pixels[i]=hi;pixels[i+1]=Math.round(lo+(hi-lo)*tone);pixels[i+2]=lo;}
  }return pixels;
 }
 function warmLootImage(img,key){
  if(!['loot:cargo','loot:bonus'].includes(key))return img;
  const canvas=root.document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  const c=canvas.getContext('2d',{willReadFrequently:true});if(!c)throw Error('Canvas unavailable');
  c.drawImage(img,0,0);const p=c.getImageData(0,0,canvas.width,canvas.height);warmLootPixels(p.data,key);c.putImageData(p,0,0);
  return canvas;
 }
 function get(key,callback,frame=0){
  if(!active())return null;const e=entries.get(key);if(!e)return null;
  const page=e.pages.find(p=>frame>=p.start&&frame<p.start+p.frames);if(!page)return null;
  const cacheKey=key+'#'+page.start;
  let i=images.get(cacheKey);if(!i){if(images.size>=48){const stale=[...images].find(([,v])=>v.state!=='loading');if(!stale)return null;images.delete(stale[0]);}
   const img=new root.Image();i={img,state:'loading',callbacks:[]};images.set(cacheKey,i);const rows=Math.ceil(page.frames/page.columns);img.onload=()=>{if(images.get(cacheKey)!==i)return;i.state=img.naturalWidth>0&&img.naturalHeight>0&&img.naturalWidth<=8192&&img.naturalHeight<=8192&&img.naturalWidth*img.naturalHeight<=16000000&&img.naturalWidth%page.columns===0&&img.naturalHeight%rows===0&&(page.w===undefined||(img.naturalWidth===page.w&&img.naturalHeight===page.h))?'ready':'failed';if(i.state==='ready'){try{i.drawable=warmLootImage(img,key);}catch{i.state='failed';}}for(const cb of i.callbacks.splice(0))if(i.state==='ready')cb();};img.onerror=()=>{i.state='failed';i.callbacks.length=0;};img.src=page.data;}
  if(i.state==='loading'&&callback&&i.callbacks.length<64)i.callbacks.push(callback);return i.state==='ready'?{e,page,img:i.img,drawable:i.drawable||i.img}:null;
 }
 function draw(c,key,o={}){
  const e=entries.get(key);if(!active()||!e)return false;
  const a=Number.isFinite(o.angle)?o.angle:0,t=Number.isFinite(o.time)?o.time:0,wrap=n=>((n%e.frames)+e.frames)%e.frames;
  const frame=e.mode==='directional'?wrap(Math.round((a%(2*Math.PI)+e.heading*Math.PI/180)*e.frames/(2*Math.PI))):e.mode==='animated'?wrap(Math.floor((t%(e.frames*1000/e.fps))*e.fps/1000)):0;
  const item=get(key,o.callback,frame);if(!item)return false;const {page,img,drawable}=item,local=frame-page.start,sw=img.naturalWidth/page.columns,sh=img.naturalHeight/Math.ceil(page.frames/page.columns),w=o.width??e.width,h=o.height??e.height;
  c.save();try{if(o.rotated&&e.mode==='directional')c.rotate(-a);c.drawImage(drawable,local%page.columns*sw,Math.floor(local/page.columns)*sh,sw,sh,-w/2,-h/2,w,h);}finally{c.restore();}return true;
 }
 pack.draw=function(c,key,o={}){return draw(c,key,o)||original.draw.call(pack,c,key,o);};
 function paintArt(c,key,w,h){const paint=()=>{const i=get(key,paint);if(!i)return false;const cw=c.canvas?.width||w,ch=c.canvas?.height||h,scale=Math.min(cw/i.img.naturalWidth,ch/i.img.naturalHeight);c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);c.translate(cw/2,ch/2);draw(c,key,{width:i.img.naturalWidth*scale,height:i.img.naturalHeight*scale});c.restore();return true;};return paint();}
 pack.shop=function(c,category,id,w,h){return paintArt(c,'shop:'+category+':'+id,w,h)||original.shop.call(pack,c,category,id,w,h);};
 pack.cover=function(c,key,w,h){const i=get(key);if(!i||i.e.mode!=='static')return original.cover.call(pack,c,key,w,h);const scale=Math.max(w/i.img.naturalWidth,h/i.img.naturalHeight),dw=i.img.naturalWidth*scale,dh=i.img.naturalHeight*scale;c.drawImage(i.img,(w-dw)/2,(h-dh)/2,dw,dh);return true;};
 const lootPreviewItems=[['loot:pirate-blue','Cofre azul'],['loot:pirate-red','Cofre rojo'],['loot:pirate-gold','Cofre dorado'],['loot:pirate-obsidian','Cofre obsidiana'],['loot:pirate-apocalypse','Cofre apocalipsis'],['loot:pirate-apis','Cofre Apis'],['loot:pirate-zeus','Cofre Zeus'],['loot:event-halloween','Halloween'],['loot:event-christmas','Navidad'],['shop:consumables:blue-key','Llave azul'],['shop:consumables:red-key','Llave roja'],['shop:consumables:gold-key','Llave dorada'],['shop:consumables:obsidian-key','Llave obsidiana'],['shop:consumables:apocalypse-key','Llave apocalipsis']];
 function lootPreview(doc){
  const details=doc.createElement('details'),summary=doc.createElement('summary'),hint=doc.createElement('small'),grid=doc.createElement('div');
  summary.textContent='Galería del MOD · botín especial RC79';hint.textContent='Vista previa gráfica. Los cofres Apis y Zeus son variantes del cofre verde durante su evento (misma llave y recompensas del evento). Los demás son recursos pendientes de reglas y activación.';
  grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:6px;margin:6px 0';
  const refresh=()=>{grid.replaceChildren();if(!details.open||!active())return;const rev=revision;
   for(const [key,label] of lootPreviewItems){if(!entries.has(key))continue;const tile=doc.createElement('div'),canvas=doc.createElement('canvas'),name=doc.createElement('small');tile.style.cssText='display:grid;justify-items:center;text-align:center;border:1px solid #445569;padding:4px;background:#14202c';canvas.width=100;canvas.height=72;canvas.setAttribute('aria-label',label);name.textContent=label;tile.append(canvas,name);grid.append(tile);const c=canvas.getContext('2d');if(!c)continue;const e=entries.get(key),scale=Math.min(82/e.width,62/e.height);const paint=()=>{if(rev!==revision||!details.open||!active())return;c.clearRect(0,0,100,72);c.save();c.translate(50,36);draw(c,key,{width:e.width*scale,height:e.height*scale,time:0,callback:paint});c.restore();};paint();}
   if(!grid.childElementCount)grid.textContent='Importa el MOD RC79 o posterior.';
  };
  details.append(summary,hint,grid);details.addEventListener('toggle',refresh);return {details,refresh};
 }
 function controls(doc){const wrap=doc.createElement('section'),title=doc.createElement('strong'),hint=doc.createElement('small'),input=doc.createElement('input'),status=doc.createElement('small'),reset=doc.createElement('button');title.textContent='MOD Clásico completo · archivo único';hint.textContent='Importa el archivo .ggmod completo (incluye VANT y rangos). También admite los archivos anteriores. Solo gráficos locales, no se envía al servidor. Vuelve a abrir el hangar y la tienda después de cargar.';input.type='file';input.accept='.ggmod,application/json,image/png,image/webp';input.setAttribute('aria-label','MOD ampliado local');status.setAttribute('role','status');reset.type='button';reset.textContent='Restaurar gráficos del servidor';const sync=()=>{wrap.hidden=!active();status.textContent=(entries.size||root.ggLocalGoliath?.loaded())?entries.size+' recursos '+(origin==='server'?'del servidor':'locales')+' activos'+(root.ggLocalGoliath?.loaded()?' + atlas VANT y rangos':''):'Sin MOD local.';};input.onchange=async()=>{try{status.textContent='Leyendo MOD…';const file=input.files?.[0];if(!file)return;if(['image/png','image/webp'].includes(file.type)){generation++;await root.ggLocalGoliath.load(file);changed();}else await load(file);sync();}catch(e){status.textContent=e.message;}finally{input.value='';}};reset.onclick=()=>{clear();sync();};const preview=lootPreview(doc);wrap.append(title,hint,input,status,reset,preview.details);const refresh=()=>{sync();preview.refresh();};root.addEventListener?.('gg:visualTheme',refresh);root.addEventListener?.('gg:localPack',refresh);sync();return wrap;}
 root.ggLocalPack={validate,load,clear,controls,count:()=>entries.size,revision:()=>revision,has:key=>active()&&entries.has(key),paintArt,warmLootPixels,autoLoad83,origin:()=>origin};
 root.addEventListener?.('gg:visualTheme',()=>{if(active())void autoLoad83();});
 if(root.document?.readyState==='loading')root.document.addEventListener('DOMContentLoaded',()=>{void autoLoad83();},{once:true});else if(root.document)void autoLoad83();
})(window);
