'use strict';
(function(root){
 const pack=root.ggClassicPack;if(!pack)return;
 const active=()=>root.ggVisualTheme?.current()==='classic',original={draw:pack.draw,shop:pack.shop,cover:pack.cover};let entries=new Map(),images=new Map(),generation=0,revision=0;
 function changed(){revision++;root.dispatchEvent?.(new root.Event('gg:localPack'));}
 const MAX=64*1024*1024;
 // Persist only the visual pack in browser IndexedDB (not accounts or game state).
 let currentData=null,storedAtlas,storageNotice='',restoring=false,restored=false,storageQueue=Promise.resolve();
 function openStore(){
  return new Promise((resolve,reject)=>{
   const req=root.indexedDB.open('gg-classic-visuals',1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('packs'))req.result.createObjectStore('packs');};
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('IndexedDB no disponible'));req.onblocked=()=>reject(Error('Almacenamiento bloqueado por otra pestaña'));
  });
 }
 async function storage(action,value){
  if(!root.indexedDB)return undefined;
  const db=await openStore();
  try{return await new Promise((resolve,reject)=>{
   const tx=db.transaction('packs',action==='read'?'readonly':'readwrite'),store=tx.objectStore('packs');
   const req=action==='read'?store.get('classic'):value===null?store.delete('classic'):store.put(value,'classic');
   tx.oncomplete=()=>resolve(req.result);tx.onerror=tx.onabort=()=>reject(tx.error||req.error||Error('No se pudo guardar el MOD'));
  });}finally{db.close();}
 }
 function saveVisual(value){
  if(!root.indexedDB)return Promise.resolve();
  const job=storageQueue.catch(()=>{}).then(()=>storage('write',value));storageQueue=job;
  return job.then(()=>{storageNotice='';},()=>{storageNotice='No se pudo conservar el MOD en este navegador.';});
 }
 async function restoreVisual(){
  if(!root.indexedDB||!active()||restoring||restored||generation)return false;
  restoring=true;const token=generation;
  try{const data=await storage('read');if(token!==generation||!active())return false;restored=true;if(!data)return false;
   const raw=JSON.stringify(data);return await load({size:raw.length,text:async()=>raw},false);
  }catch{storageNotice='No se pudo recuperar el MOD guardado.';changed();return false;}
  finally{restoring=false;}
 }

 // Local visual correction, independent of authoritative movement and aiming.
 const shipOffsets=new Map([['nostromo',180],['vengeance',180]]);
 function shipId(key){return /^sprite:classic-ship-([a-z0-9-]+)(?::.*)?$/.exec(key)?.[1]||null;}
 function shipHeading(key){return shipOffsets.get(shipId(key))||0;}
 function setShipHeading(id,degrees){if(typeof id!=='string'||!shipIds.includes(id)||![0,90,180,270].includes(degrees))throw Error('Orientación inválida.');shipOffsets.set(id,degrees);changed();}
 const shipIds=['phoenix','yamato','defcom','liberator','piranha','nostromo','bigboy','leonov','vengeance','goliath','spearhead','aegis','citadel'];
 const calibrationKey='gg.rc131.goliath.calibration';
 let calibration={angle:0,reverse:false};try{const x=JSON.parse(root.localStorage?.getItem(calibrationKey)||'null');if(x&&Number.isFinite(x.angle)&&Math.abs(x.angle)<=360)calibration={angle:x.angle,reverse:x.reverse===true};}catch{}
 function setGoliathCalibration(angle,reverse){if(!Number.isFinite(angle)||Math.abs(angle)>360)throw Error('Ángulo inválido');calibration={angle,reverse:!!reverse};try{root.localStorage?.setItem(calibrationKey,JSON.stringify(calibration));}catch{}changed();}
 function frameIndex(e,key,a,t){
  const wrap=n=>((n%e.frames)+e.frames)%e.frames;
  const g=key==='sprite:classic-ship-goliath',off=(e.heading+shipHeading(key)+(g?calibration.angle:0))*Math.PI/180;
  return e.mode==='directional'?wrap(Math.round(((g&&calibration.reverse?-a:a)+off)*e.frames/(2*Math.PI))):e.mode==='animated'?wrap(Math.floor(t*e.fps/1000)):0;
 }
 function headingControls(doc){
  const row=doc.createElement('div'),label=doc.createElement('small'),pick=doc.createElement('select'),angle=doc.createElement('select');
  label.textContent='Orientación visual del MOD (ajuste por sesión)';
  for(const id of shipIds){const option=doc.createElement('option');option.value=id;option.textContent=id;pick.append(option);}
  for(const n of [0,90,180,270]){const option=doc.createElement('option');option.value=String(n);option.textContent=n+'°';angle.append(option);}
  pick.setAttribute('aria-label','Nave para corregir');angle.setAttribute('aria-label','Corrección de orientación');
  const sync=()=>{angle.value=String(shipOffsets.get(pick.value)||0);};
  pick.onchange=sync;angle.onchange=()=>setShipHeading(pick.value,Number(angle.value));pick.value='nostromo';sync();row.append(label,pick,angle);
  const detail=doc.createElement('details'),title=doc.createElement('summary'),info=doc.createElement('p'),preview=doc.createElement('canvas'),offset=doc.createElement('input'),reverse=doc.createElement('input'),revLabel=doc.createElement('label'),reset=doc.createElement('button'),direction=doc.createElement('select');
  title.textContent='Calibrar Goliath clásica (solo nave base)';info.textContent='La punta debe coincidir con la flecha. Ajusta el ángulo y, si gira al revés, invierte los fotogramas. Se guarda en este navegador.';preview.width=240;preview.height=180;
  offset.type='range';offset.min=-180;offset.max=180;offset.step=11.25;offset.value=String(calibration.angle);offset.setAttribute('aria-label','Desfase Goliath');
  const value=doc.createElement('span');reverse.type='checkbox';reverse.checked=calibration.reverse;revLabel.append(reverse,doc.createTextNode(' Invertir sentido de giro'));
  for(const n of [0,45,90,135,180,225,270,315]){const o=doc.createElement('option');o.value=String(n);o.textContent='Dirección '+n+'°';direction.append(o);}
  function paint(){const ctx=preview.getContext('2d'),a=Number(direction.value)*Math.PI/180;ctx.clearRect(0,0,240,180);ctx.save();ctx.translate(120,90);ctx.rotate(a);ctx.strokeStyle='#e8c578';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(90,0);ctx.lineTo(80,-6);ctx.moveTo(90,0);ctx.lineTo(80,6);ctx.stroke();draw(ctx,'sprite:classic-ship-goliath',{angle:a,rotated:true,callback:paint});ctx.restore();value.textContent=calibration.angle+'°';}
  offset.oninput=()=>{setGoliathCalibration(Number(offset.value),reverse.checked);paint();};reverse.onchange=()=>{setGoliathCalibration(Number(offset.value),reverse.checked);paint();};direction.onchange=paint;reset.textContent='Restaurar ajuste Goliath';reset.onclick=()=>{setGoliathCalibration(0,false);offset.value='0';reverse.checked=false;paint();};detail.ontoggle=()=>{if(detail.open)paint();};detail.append(title,info,preview,direction,offset,value,revLabel,reset);row.append(detail);return row;
 }
 function validate(data){
  if(!data||data.version!==1||!Array.isArray(data.assets)||!data.assets.length||data.assets.length>500)throw Error('MOD inválido.');
  if(data.atlas!==undefined&&(typeof data.atlas!=='string'||data.atlas.length>12*1024*1024||!/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(data.atlas)))throw Error('Atlas incluido inválido.');
  const result=new Map();let total=data.atlas?.length||0;
  for(const e of data.assets){
   if(!e||typeof e.key!=='string'||!/^(shop|sprite|npc|map|portal|projectile|impact|mine|loot|base|ui):[a-zA-Z0-9_.:-]{1,110}$/.test(e.key)||result.has(e.key)||typeof e.source!=='string'||!e.source.trim()||typeof e.data!=='string'||!/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(e.data))throw Error('Recurso inválido.');
   total+=e.data.length;if(total>MAX||e.data.length>12*1024*1024)throw Error('MOD demasiado grande.');
   const {frames=1,columns=1,mode='static',heading=0,width=100,height=100,fps=12}=e;
   if(!Number.isInteger(frames)||frames<1||frames>120||!Number.isInteger(columns)||columns<1||columns>frames||!['static','directional','animated'].includes(mode)||(mode==='static'&&frames!==1)||![width,height].every(n=>Number.isFinite(n)&&n>=1&&n<=2048)||!Number.isFinite(heading)||Math.abs(heading)>360||!Number.isFinite(fps)||fps<1||fps>60)throw Error('Metadatos inválidos.');
   result.set(e.key,{data:e.data,frames,columns,mode,heading,width,height,fps});
  }return result;
 }
 async function load(file,persist=true){if(!active())throw Error('Selecciona modo Clásico.');if(!file||file.size<1||file.size>MAX)throw Error('Selecciona un MOD de hasta 64 MB.');const token=++generation;let data=JSON.parse(await file.text());if(token!==generation)return false;if(data?.merge===true){validate(data);if(!currentData)throw Error('Carga primero tu MOD Clásico completo y luego el complemento de bases.');if(data.atlas!==undefined||data.assets.some(e=>!e.key.startsWith('base:')))throw Error('Complemento de bases inválido.');const all=new Map(currentData.assets.map(e=>[e.key,e]));for(const e of data.assets)all.set(e.key,e);data={...currentData,assets:[...all.values()]};}const next=validate(data);if(token!==generation)return false;if(data.atlas!==undefined){if(!root.ggLocalGoliath?.loadData)throw Error('No se puede cargar el atlas incluido.');if(!await root.ggLocalGoliath.loadData(data.atlas)||token!==generation)return false;storedAtlas=data.atlas;}entries=next;images.clear();restored=true;currentData={version:1,assets:data.assets,...(storedAtlas?{atlas:storedAtlas}:{})};if(persist){try{validate(currentData);await saveVisual(currentData);}catch{storageNotice='MOD activo, pero no se pudo conservar el atlas junto al paquete.';}if(token!==generation)return false;}changed();return true;}
 function clear(){generation++;restored=true;currentData=null;storedAtlas=undefined;entries.clear();images.clear();root.ggLocalGoliath?.clear();changed();if(root.indexedDB)void saveVisual(null).then(()=>{if(storageNotice)changed();});}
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
 function get(key,callback){
  if(!active())return null;const e=entries.get(key);if(!e)return null;
  let i=images.get(key);if(!i){if(images.size>=48){const stale=[...images].find(([,v])=>v.state!=='loading');if(!stale)return null;images.delete(stale[0]);}
   const img=new root.Image();i={img,state:'loading',callbacks:[]};images.set(key,i);const rows=Math.ceil(e.frames/e.columns);img.onload=()=>{i.state=img.naturalWidth<=8192&&img.naturalHeight<=8192&&img.naturalWidth*img.naturalHeight<=16000000&&img.naturalWidth%e.columns===0&&img.naturalHeight%rows===0?'ready':'failed';if(i.state==='ready'){try{i.drawable=warmLootImage(img,key);}catch{ i.state='failed'; }}for(const cb of i.callbacks.splice(0))if(i.state==='ready')cb();};img.onerror=()=>{i.state='failed';i.callbacks.length=0;};img.src=e.data;}
  if(i.state==='loading'&&callback&&i.callbacks.length<64)i.callbacks.push(callback);return i.state==='ready'?{e,img:i.img,drawable:i.drawable||i.img}:null;
 }
 function draw(c,key,o={}){const item=get(key,o.callback);if(!item)return false;const {e,img,drawable}=item,a=Number.isFinite(o.angle)?o.angle:0,t=Number.isFinite(o.time)?o.time:0,frame=frameIndex(e,key,a,t),sw=img.naturalWidth/e.columns,sh=img.naturalHeight/Math.ceil(e.frames/e.columns),w=o.width??e.width,h=o.height??e.height;c.save();if(o.rotated&&e.mode==='directional')c.rotate(-a);else if(o.rotated){const usa=key==='sprite:classic-ship-goliath:Champion-usa'&&e.mode==='static';const offset=shipHeading(key)+(key==='sprite:classic-ship-goliath'?calibration.angle:0)+(usa?e.heading:0);if(offset)c.rotate(offset*Math.PI/180);}c.drawImage(drawable,frame%e.columns*sw,Math.floor(frame/e.columns)*sh,sw,sh,-w/2,-h/2,w,h);c.restore();return true;}
 // RC129: known classic families share the original ship resource in do_es.sql.
 const sharedFamilies=new Set(['streuner','lordakia','saimon','mordon','devolarium','sibelon','sibelonit','lordakium','kristallin','kristallon']);
 function sharedNpcKey(key){const m=/^npc:(?:boss|uber)-(.+)$/.exec(key);return m&&sharedFamilies.has(m[1])?'npc:'+m[1]:null;}
 pack.draw=function(c,key,o={}){if(draw(c,key,o))return true;const base=sharedNpcKey(key);if(!entries.has(key)&&base&&draw(c,base,o))return true;return original.draw.call(pack,c,key,o);};
 function paintArt(c,key,w,h){
  let attempts=0,timer=null,done=false;const token=generation;
  const paint=()=>{if(done||token!==generation)return false;const i=get(key,paint);
   if(!i){if(active()&&entries.has(key)&&!images.has(key)&&attempts++<20&&timer===null)timer=root.setTimeout(()=>{timer=null;paint();},100);return false;}
   done=true;if(timer!==null)root.clearTimeout(timer);const cw=c.canvas?.width||w,ch=c.canvas?.height||h,sw=i.img.naturalWidth/i.e.columns,sh=i.img.naturalHeight/Math.ceil(i.e.frames/i.e.columns),scale=Math.min(cw/sw,ch/sh);c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);c.translate(cw/2,ch/2);draw(c,key,{width:sw*scale,height:sh*scale});c.restore();return true;
  };return paint();
 }
 // Champion cards can reuse the exact local flight sprite when no dedicated icon exists.
 pack.shop=function(c,category,id,w,h){
  const key='shop:'+category+':'+id;
  const alternate=category==='designs'&&/^Champion(?:-[a-z-]+)?$/.test(id)?'sprite:classic-ship-goliath:'+id:null;
  const selected=entries.has(key)?key:alternate&&entries.has(alternate)?alternate:key;
  return paintArt(c,selected,w,h)||original.shop.call(pack,c,category,id,w,h);
 };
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
 function controls(doc){const wrap=doc.createElement('section'),title=doc.createElement('strong'),hint=doc.createElement('small'),input=doc.createElement('input'),status=doc.createElement('small'),reset=doc.createElement('button');title.textContent='MOD Clásico completo · archivo único';hint.textContent='Importa el archivo .ggmod completo (incluye VANT y rangos). También admite los archivos anteriores. El archivo .ggmod se conserva en este navegador para la próxima sesión. Carga el MOD completo antes de añadir un complemento de bases. Solo gráficos locales, no se envía al servidor. Vuelve a abrir el hangar y la tienda después de cargar.';input.type='file';input.accept='.ggmod,application/json,image/png,image/webp';input.setAttribute('aria-label','MOD ampliado local');status.setAttribute('role','status');reset.type='button';reset.textContent='Restaurar gráficos del servidor';const sync=()=>{wrap.hidden=!active();status.textContent=(entries.size||root.ggLocalGoliath?.loaded())?entries.size+' recursos locales activos'+(root.ggLocalGoliath?.loaded()?' + atlas VANT y rangos':''):'Sin MOD local.';if(storageNotice)status.textContent+=' · '+storageNotice;};input.onchange=async()=>{try{status.textContent='Leyendo MOD…';const file=input.files?.[0];if(!file)return;if(['image/png','image/webp'].includes(file.type)){generation++;await root.ggLocalGoliath.load(file);changed();}else await load(file);sync();}catch(e){status.textContent=e.message;}finally{input.value='';}};reset.onclick=()=>{clear();sync();};const preview=lootPreview(doc);const audit=doc.createElement('a');audit.href='/texture-audit.html';audit.target='_blank';audit.rel='noopener';audit.textContent='Inspector de texturas y archivos ZIP';audit.style.cssText='display:block;color:#e8c578;margin:8px 0';wrap.append(title,hint,input,status,reset,audit,headingControls(doc),preview.details);const refresh=()=>{sync();preview.refresh();};root.addEventListener?.('gg:visualTheme',refresh);root.addEventListener?.('gg:localPack',refresh);sync();return wrap;}
 root.ggLocalPack={validate,load,clear,controls,count:()=>entries.size,revision:()=>revision,has:key=>active()&&entries.has(key),paintArt,warmLootPixels,setShipHeading,restoreVisual};
 root.addEventListener?.('gg:visualTheme',()=>{if(active())void restoreVisual();});
 if(root.indexedDB)void restoreVisual();
})(window);
