'use strict';
(async()=>{
 const A=window.GGTextureAudit,$=id=>document.getElementById(id);
 let catalog=[],pack=null,rows=[],archiveRows=[],metadata=null,recoveryDetails=[],matched=[],page=0,selected=null,chosen=null,resourceToken=0,archiveToken=0;
 const edits=new Map(),PAGE=100;
 const note=t=>{$('status').textContent=t;};
 const btn=(label,fn,cls='item')=>{const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;return b;};
 const assets=()=>new Map([...(pack?.assets||[]).map(e=>[e.key,e]),...edits]);
 const missing=()=>{const set=assets();return catalog.filter(e=>!set.has(e.key)&&!set.has(sharedKey(e.key)));};

 const classicIds={streuner:84,lordakia:71,saimon:75,mordon:73,devolarium:72,sibelon:74,sibelonit:76,lordakium:77,kristallin:78,kristallon:79,cubikon:80};
 const sharedKey=key=>{const m=/^npc:(?:boss|uber)-(.+)$/.exec(key);return m&&Object.hasOwn(classicIds,m[1])&&m[1]!=='cubikon'?'npc:'+m[1]:null;};
 function knownRows(e){const base=sharedKey(e.key)||e.key;const n=base.startsWith('npc:')?classicIds[base.slice(4)]:base==='sprite:classic-ship-goliath'?10:null;return n?rows.filter(r=>A.numberedShip(r.path)===String(n)&&r.path.startsWith('DarkOrbit-master/')):[];}
 $('recover').onclick=async()=>{
  if(!pack||!rows.length){note('Lee el MOD y carga los dos ZIP primero.');return;}
  const token=archiveToken,oldPack=pack;const pending=new Map(edits),log=[];recoveryDetails=[];$('recovery-previews').replaceChildren();$('recover').disabled=true;
  const targets=catalog.filter(e=>['npc:saimon','npc:sibelonit','sprite:classic-ship-goliath'].includes(e.key)&&!assets().has(e.key));
  try{
   for(const e of targets){
    if(token!==archiveToken||pack!==oldPack)return;
    const r=knownRows(e)[0];if(!r){log.push(e.name+': falta SWF de origen');continue;}
    note('Recuperando '+e.name+' desde '+r.path+'…');
    try{
     let asset=null,inspection=null;
     try{inspection=await A.inspectShip(r);}catch(err){log.push(e.name+': '+err.message);}
     const sib=inspection?.images||[];
     const sibCycle=e.key==='npc:sibelonit'&&inspection?.tags===10&&inspection.errors.length===0&&sib.length===10&&sib.every((x,i)=>x.w===82&&x.h===61&&x.id===1+i*2);
     const seq=sibCycle?{items:sib,reason:'10 poses originales verificadas en la vista previa',animated:true}:inspection?.sequence;
     recoveryDetails.push({key:e.key,path:r.path,tagCount:inspection?.tags,bitmaps:inspection?.images.map(({id,w,h})=>({id,w,h})),errors:inspection?.errors,sequence:seq?.reason});
     if(seq){
      const group=seq.items,w=Math.max(...group.map(x=>x.w)),h=Math.max(...group.map(x=>x.h));
      const count=group.length,columns=seq.animated?5:8;const sheet=document.createElement('canvas');sheet.width=w*columns;sheet.height=h*Math.ceil(count/columns);
      if(sheet.width*sheet.height>16000000)throw Error('atlas demasiado grande');
      const ctx=sheet.getContext('2d');group.forEach((x,i)=>ctx.drawImage(x.c,(i%columns)*w+Math.floor((w-x.w)/2),Math.floor(i/columns)*h+Math.floor((h-x.h)/2)));
      const data=sheet.toDataURL('image/png');if(data.length>12*1024*1024)throw Error('atlas supera 12 MB');
      const scale=Math.min(e.kind==='ship'?100:110,Math.max(w,h)/1.04)/Math.max(w,h);
      asset={key:e.key,data,source:r.path+' · '+seq.reason+'; orden por ID, giro pendiente de revisión',frames:count,columns,mode:seq.animated?'animated':'directional',heading:0,width:w*scale,height:h*scale,fps:seq.animated?10:12};
      log.push(e.name+': '+seq.reason+(seq.animated?'; ciclo animado preparado.':'; verificar giro.'));
     }else if(e.key==='sprite:classic-ship-goliath'){
      const top=rows.find(x=>x.path==='darkorbit-cms-master/do_img/global/items/ship/goliath_top.png')||rows.find(x=>x.path==='DarkOrbit-master/WEBCODE/do_es/do_img/global/items/ship/goliath_top.png');
      if(!top)throw Error('No se encontró la vista superior original');
      const c=await A.decode(await A.extract(top)),scale=100/Math.max(c.width,c.height),data=c.toDataURL('image/png');
      if(data.length>12*1024*1024)throw Error('Imagen demasiado grande');
      asset={key:e.key,data,source:top.path,frames:1,columns:1,mode:'static',heading:0,width:c.width*scale,height:c.height*scale,fps:12};
      log.push(e.name+': vista superior original recuperada; giro por rotación.');
     }else{
      const count=inspection?.images.length||0;log.push(e.name+': '+count+' bitmaps legibles, '+(inspection?.errors.length||0)+' no compatibles; sin secuencia inequívoca. Se muestran las vistas previas.');
      for(const x of (inspection?.images||[]).slice(0,80)){
       const button=btn(e.name+' · bitmap '+x.id+' · '+x.w+' × '+x.h,()=>{selected=e;$('target').textContent=e.name+' · '+e.key;selectImage(x.c,r.path+' · bitmap '+x.id);renderCatalog();});
       const thumb=document.createElement('canvas');thumb.width=120;thumb.height=90;const k=Math.min(116/x.w,86/x.h);thumb.getContext('2d').drawImage(x.c,(120-x.w*k)/2,(90-x.h*k)/2,x.w*k,x.h*k);button.prepend(thumb);$('recovery-previews').append(button);
      }continue;
     }
     const next=new Map(pending);next.set(e.key,asset);A.mergePack(oldPack,[...next.values()]);pending.set(e.key,asset);

    }catch(err){log.push(e.name+': '+err.message);}
   }
   if(token!==archiveToken||pack!==oldPack)return;
   for(const [key,e] of pending)if(!edits.has(key))edits.set(key,e);
   renderCatalog();$('recovery-result').textContent=log.join('\n')||'No hay nuevas texturas de este lote; las existentes se conservan.';
   note(edits.size?'Recuperación preparada. Exporta el MOD si hay cambios.':'Sin cambios nuevos. Revisa las miniaturas de recuperación.');
  }finally{$('recover').disabled=false;}
 };

 const championPrefix='sprite:classic-ship-goliath:';
 const championKey=k=>/^sprite:classic-ship-goliath:Champion(?:-[a-z-]+)?$/.test(k);
 const legendPath='darkorbit-cms-master/do_img/global/items/ship/g-champion/design/g-champion-legend_';
 function championList(){
  const select=$('champion-design'),previous=select.value;select.replaceChildren();
  for(const e of (pack?.assets||[]).filter(x=>championKey(x.key))){
   const id=e.key.slice(championPrefix.length),o=document.createElement('option');o.value=id;o.textContent=id;select.append(o);
  }
  if([...select.options].some(o=>o.value===previous))select.value=previous;
  const id=select.value,found=rows.filter(r=>r.path.startsWith(legendPath));
  $('champion-status').textContent=select.options.length+' diseños existentes · '+found.length+' archivos de Legend identificados (no se asignan a otro diseño).';
  $('champion-target').disabled=!id;$('champion-shop').disabled=!id;
 }

 const usaKeys=['sprite:classic-ship-goliath:Champion-usa','shop:designs:Champion-usa'];
 const usaPath='darkorbit-cms-master/spacemap/graphics/ships/ship57.swf';
 function saveUsaPair(data,heading){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('gg-classic-visuals',1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('packs'))req.result.createObjectStore('packs');};
   req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Almacenamiento bloqueado'));
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('packs','readwrite'),store=tx.objectStore('packs'),get=store.get('classic');let next,fail;
    get.onsuccess=()=>{try{
     const old=get.result;if(!old||old.version!==1||!Array.isArray(old.assets))throw Error('Primero importa tu MOD Clásico completo en el juego.');
     const previous=usaKeys.map(key=>old.assets.find(x=>x.key===key));
     if(previous.some(x=>!x))throw Error('No se encontraron ambas claves USA en el MOD guardado.');
     const replacements=previous.map((p,i)=>{const size=Math.max(Number(p.width)||112,Number(p.height)||112),scale=size/Math.max(data.w,data.h);return {...p,key:usaKeys[i],source:usaPath+' · bitmap 49 confirmado por el usuario',data:data.png,frames:1,columns:1,mode:'static',heading:i===0?heading:0,width:data.w*scale,height:data.h*scale,fps:12};});
     next=A.mergePack(old,replacements);
     store.put({assets:previous,created:new Date().toISOString()},'backup-champion-usa-rc133');
     store.put(next,'classic');
    }catch(e){fail=e;tx.abort();}};
    tx.oncomplete=()=>{db.close();resolve(next);};tx.onabort=tx.onerror=()=>{db.close();reject(fail||tx.error||Error('No se pudo guardar el MOD'));};
   };
  });
 }
 $('champion-usa').onclick=async()=>{
  if(edits.size){note('Exporta o descarta los cambios pendientes antes de aplicar USA.');return;}
  const r=rows.find(x=>x.path===usaPath);
  if(!r){note('Selecciona darkorbit-cms-master.zip. Se requiere exactamente ship57.swf de ese archivo.');return;}
  const token=archiveToken;$('champion-usa').disabled=true;
  try{
   const tags=await A.swf(await A.extract(r)),tag=tags.find(t=>t.id===49);
   if(!tag)throw Error('No se encontró el bitmap 49. No se modificó el MOD.');
   const c=await A.bitmap(tag);
   if(token!==archiveToken)return;
   const thumb=$('usa-preview'),ctx=thumb.getContext('2d');thumb.width=180;thumb.height=150;const k=Math.min(170/c.width,140/c.height);ctx.drawImage(c,(180-c.width*k)/2,(150-c.height*k)/2,c.width*k,c.height*k);
   const png=c.toDataURL('image/png');if(png.length>12*1024*1024)throw Error('Textura demasiado grande');
   const heading=Number($('usa-heading').value);if(!Number.isFinite(heading)||Math.abs(heading)>360)throw Error('Orientación inválida');
   const next=await saveUsaPair({png,w:c.width,h:c.height},heading);
   setPack(next);note('Champion USA actualizada en vuelo y tienda. Respaldo de las dos texturas anteriores guardado. Vuelve al juego y pulsa Ctrl + F5. Las demás siguen intactas.');
  }catch(e){note(e.message);}finally{$('champion-usa').disabled=false;}
 };

 $('bonus-compare').onclick=async()=>{
  const status=$('bonus-status'),results=$('bonus-results'),button=$('bonus-compare');
  results.replaceChildren();
  if(!rows.length){status.textContent='No hay archivos indexados. Selecciona ambos ZIP en el apartado 1 y espera a que termine el índice.';note(status.textContent);return;}
  const token=++resourceToken,archive=archiveToken;
  const candidates=rows.filter(r=>/(?:^|\/)(?:box[012]|bonus[-_]?box[-_]?sun)\.swf$/i.test(r.path)&&(/\/collectables\//i.test(r.path)||r.loose));
  if(!candidates.length){status.textContent='No se encontraron box0, box1, box2 ni Bonus Box Sun en '+rows.length+' recursos. Comprueba los ZIP seleccionados.';note(status.textContent);return;}
  button.disabled=true;let completed=0,readable=0;
  status.textContent='Encontrados '+candidates.length+' archivos. Preparando miniaturas…';
  try{
   for(const r of candidates){
    if(token!==resourceToken||archive!==archiveToken){status.textContent='Comparación interrumpida. Pulsa el botón para repetirla.';return;}
    const label=r.file.name+' / '+r.path.split('/').pop();
    const tile=btn(label,()=>{selected={name:'Bonus Box · textura',kind:'loot',key:'loot:bonus'};$('target').textContent=selected.name;openResource(r);$('resource').scrollIntoView({block:'start',behavior:'smooth'});});
    results.append(tile);
    try{
     const raw=r.loose?new Uint8Array(await r.file.arrayBuffer()):await A.extract(r),tags=await A.swf(raw);let best=null;
     for(const t of tags.slice(0,40)){try{const c=await A.bitmap(t);if(c.width>=4&&c.height>=4&&(!best||c.width*c.height>best.width*best.height))best=c;}catch{}}
     if(token!==resourceToken||archive!==archiveToken){status.textContent='Comparación interrumpida. Pulsa el botón para repetirla.';return;}
     if(best){const thumb=document.createElement('canvas');thumb.width=140;thumb.height=100;const k=Math.min(120/best.width,80/best.height);thumb.getContext('2d').drawImage(best,(140-best.width*k)/2,(100-best.height*k)/2,best.width*k,best.height*k);tile.prepend(thumb);readable++;}else tile.append(document.createTextNode(' · '+tags.length+' bitmaps; ninguno compatible'));
    }catch(e){tile.append(document.createTextNode(' · Error: '+String(e?.message||e)));}
    completed++;status.textContent='Procesados '+completed+' de '+candidates.length+' archivos · '+readable+' vistas previas.';
   }
   status.textContent='Comparación terminada: '+readable+' vistas previas de '+candidates.length+' archivos. '+(readable?'Envía una captura para identificar la Bonus Box.':'No se pudieron extraer imágenes compatibles; envía una captura de estos resultados.');
   note(status.textContent+' No se modificó el MOD.');
  }catch(e){status.textContent='Error de comparación: '+String(e?.message||e);note(status.textContent);}finally{button.disabled=false;}
 };

 $('champion-turkey').onclick=async()=>{
  const status=$('turkey-status'),button=$('champion-turkey');
  if(edits.size){status.textContent='Guarda o descarta primero los cambios pendientes.';return;}
  const path='DarkOrbit-CMS-main/spacemap/graphics/ships/ship_goliath_design_turkish.swf',r=rows.find(x=>x.path===path);
  if(!r){status.textContent='Carga DarkOrbit-CMS-main.zip. No se ha cambiado ninguna textura.';return;}
  const token=archiveToken;button.disabled=true;status.textContent='Extrayendo el diseño turco confirmado…';
  try{
   const result=await A.inspectShip(r),seq=result.sequence;if(token!==archiveToken)return;
   if(!seq||seq.items.length!==32){status.textContent='El archivo tiene '+result.images.length+' bitmaps legibles, pero no se ha confirmado una secuencia de 32. Elige la imagen manualmente.';selected={name:'Champion Turquía',key:'sprite:classic-ship-goliath:Champion-turkey',kind:'ship'};openResource(r);return;}
   const group=seq.items,w=Math.max(...group.map(x=>x.w)),h=Math.max(...group.map(x=>x.h)),sheet=document.createElement('canvas');sheet.width=w*8;sheet.height=h*4;
   if(sheet.width>8192||sheet.height>8192||sheet.width*sheet.height>16000000)throw Error('Atlas demasiado grande');
   const ctx=sheet.getContext('2d');group.forEach((x,i)=>ctx.drawImage(x.c,(i%8)*w+Math.floor((w-x.w)/2),Math.floor(i/8)*h+Math.floor((h-x.h)/2)));
   const first=group[0].c,portrait=$('turkey-preview');portrait.width=180;portrait.height=130;const p=portrait.getContext('2d'),k=Math.min(170/first.width,120/first.height);p.drawImage(first,(180-first.width*k)/2,(130-first.height*k)/2,first.width*k,first.height*k);
   const heading=Number($('turkey-heading').value);if(!Number.isFinite(heading)||Math.abs(heading)>360)throw Error('Orientación no válida');
   const old=await readStore(),keys=['sprite:classic-ship-goliath:Champion-turkey','shop:designs:Champion-turkey'];
   if(!old?.assets||keys.some(key=>!old.assets.some(e=>e.key===key)))throw Error('Primero carga el MOD Clásico completo con ambas claves Turquía.');
   const source=path+' · diseño identificado por usuario; poses por ID, orientación pendiente de prueba',scale=112/Math.max(w,h),scaleShop=112/Math.max(first.width,first.height);
   const replacement=[{key:keys[0],source,data:sheet.toDataURL('image/png'),frames:32,columns:8,mode:'directional',heading,width:w*scale,height:h*scale,fps:12},{key:keys[1],source,data:first.toDataURL('image/png'),frames:1,columns:1,mode:'static',heading:0,width:first.width*scaleShop,height:first.height*scaleShop,fps:12}];
   if(replacement.some(x=>x.data.length>12*1024*1024))throw Error('Textura superior a 12 MB');
   if(token!==archiveToken)return;
   setPack(await manualTransaction(replacement));status.textContent='Turquía guardada: 32 poses + miniatura, con respaldo individual. Recarga el juego y verifica el giro.';
  }catch(e){status.textContent=e.message;}finally{button.disabled=false;}
 };
 function chooseChampion(shop){
  const id=$('champion-design').value;if(!id)return;
  selected={name:id+(shop?' · tienda':' · vuelo'),kind:'ship',key:shop?'shop:designs:'+id:championPrefix+id};
  $('target').textContent=selected.name+' · '+selected.key;
  note('Destino preparado: '+selected.name+'. Selecciona el recurso correcto y confirma la asignación.');
 }
 $('champion-target').onclick=()=>chooseChampion(false);
 $('champion-shop').onclick=()=>chooseChampion(true);
 $('champion-legend').onclick=()=>{
  matched=rows.filter(r=>r.path.startsWith(legendPath));page=0;renderMatches();selected=null;chosen=null;$('settings').hidden=true;$('target').textContent='Legend: solo inspección; diseño nuevo aún no creado.';
  note(matched.length?'Selecciona las imágenes originales de Legend. No reemplazan las Champion nacionales.':'Carga el ZIP darkorbit-cms-master primero.');
 };
 $('champion-gallery').onclick=async()=>{
  if(!rows.length){note('Carga los ZIP primero.');return;}
  const token=++resourceToken,archive=archiveToken;chosen=null;$('settings').hidden=true;$('previews').replaceChildren();
  const candidates=rows.filter(r=>A.numberedShip(r.path)&&/\/graphics\/ships\//i.test(r.path));
  // Do not collapse equal numeric IDs from different archives: their images can differ.
  const ordered=candidates.sort((a,b)=>Number(A.numberedShip(a.path))-Number(A.numberedShip(b.path))||a.path.localeCompare(b.path));
  $('resource').textContent='Reconocimiento Champion · '+ordered.length+' SWF de ambas bibliotecas. Una miniatura no confirma identidad. Selecciona el archivo si reconoces el diseño.';
  $('champion-gallery').disabled=true;
  try{
   for(const r of ordered){
    if(token!==resourceToken||archive!==archiveToken)return;
    const label='ship'+A.numberedShip(r.path)+' · '+r.file.name;
    const button=btn(label,()=>{openResource(r);});$('previews').append(button);
    try{
     const tags=await A.swf(await A.extract(r));let best=null;
     for(const t of tags.slice(0,16)){try{const c=await A.bitmap(t);if(c.width>=24&&c.height>=24&&(!best||c.width*c.height>best.width*best.height))best=c;}catch{}}
     if(token!==resourceToken||archive!==archiveToken)return;
     if(best){const thumb=document.createElement('canvas');thumb.width=140;thumb.height=100;const k=Math.min(136/best.width,96/best.height);thumb.getContext('2d').drawImage(best,(140-best.width*k)/2,(100-best.height*k)/2,best.width*k,best.height*k);button.prepend(thumb);}else button.append(document.createTextNode(' · sin imagen compatible'));
    }catch{button.append(document.createTextNode(' · no compatible'));}
   }
   note('Galería lista. Reconoce los diseños por su bandera y selecciona destino de vuelo o tienda. Si no aparece, falta el archivo original.');
  }finally{$('champion-gallery').disabled=false;}
 };

 // Manual gallery: no automatic replacement based on filenames or CRC.
 let manualPage=0,manualRun=0;const pageSize=20;
 const fixedLoot=['cargo','bonus','event','pirate','paladio','endurium','prometium','terbium'];
 function manualTargets(){
  const all=new Map(catalog.map(e=>[e.key,e]));
  for(const [key,e] of assets())if(!all.has(key))all.set(key,{key,name:key,kind:key.split(':')[0]});
  for(const kind of fixedLoot)if(!all.has('loot:'+kind))all.set('loot:'+kind,{key:'loot:'+kind,name:'Caja / recurso · '+kind,kind:'loot'});
  return [...all.values()].sort((a,b)=>a.name.localeCompare(b.name));
 }
 function updateManualPreview(){
  const key=$('manual-target').value,e=assets().get(key);
  $('manual-current').hidden=!e;if(e)$('manual-current').src=e.data;else $('manual-current').removeAttribute('src');
  $('manual-current-info').textContent=key?(e?key+' · '+e.source:'Sin textura exacta: '+key):'Selecciona un destino.';
 }
 function refreshManualTargets(){
  const sel=$('manual-target'),prev=sel.value,q=$('manual-target-search').value.toLowerCase().trim();sel.replaceChildren();
  const empty=document.createElement('option');empty.value='';empty.textContent='Selecciona destino…';sel.append(empty);
  for(const e of manualTargets()){if(q&&!(e.name+' '+e.key).toLowerCase().includes(q))continue;const opt=document.createElement('option');opt.value=e.key;opt.textContent=e.name+' · '+(assets().has(e.key)?'incluida':'faltante');sel.append(opt);}
  if([...sel.options].some(o=>o.value===prev))sel.value=prev;updateManualPreview();
 }
 $('manual-target-search').oninput=refreshManualTargets;
 $('manual-target').onchange=()=>{const key=$('manual-target').value;selected=manualTargets().find(e=>e.key===key)||null;$('target').textContent=selected?selected.name+' · '+key:'Selecciona destino';updateManualPreview();};
 const manualStatus=t=>{$('manual-status').textContent=t;};
 function uniqueRows(input){
  const found=new Map(),out=[];
  for(const r of input){const key=Number.isInteger(r.crc32)&&r.size>0?r.crc32+':'+r.size:null;if(key&&found.has(key)){found.get(key).copies.push(r);continue;}const entry={row:r,copies:[]};out.push(entry);if(key)found.set(key,entry);}
  return out;
 }
 async function renderManualGallery(){
  const run=++manualRun,archive=archiveToken,view=$('manual-gallery-results');view.replaceChildren();
  const q=$('manual-source-search').value.trim().toLowerCase(),kind=$('manual-source-kind').value;
  const list=rows.filter(r=>(!q||(r.path+' '+r.file.name).toLowerCase().includes(q))&&(kind==='all'||kind==='swf'&&A.ext(r.path)==='swf'||kind==='image'&&A.ext(r.path)!=='swf'||kind==='ships'&&/\/ships\//i.test(r.path)||kind==='loot'&&/collectables|bonus|cargo|box/i.test(r.path)));
  const groups=uniqueRows(list),shown=$('manual-dedup').checked?groups:list.map(row=>({row,copies:[]}));
  manualPage=Math.max(0,Math.min(manualPage,Math.max(0,Math.ceil(shown.length/pageSize)-1)));
  const batch=shown.slice(manualPage*pageSize,(manualPage+1)*pageSize);
  $('manual-prev').disabled=manualPage===0;$('manual-next').disabled=(manualPage+1)*pageSize>=shown.length;
  const label=list.length+' archivos · '+(list.length-groups.length)+' coincidencias CRC/tamaño · página '+(manualPage+1)+' / '+Math.max(1,Math.ceil(shown.length/pageSize));
  manualStatus(list.length?label:'No hay coincidencias. Carga los ZIP o imágenes en el apartado 1.');
  for(const {row:r,copies} of batch){
   if(run!==manualRun||archive!==archiveToken)return;
   const tile=btn(r.file.name+' / '+r.path+(copies.length?' · '+copies.length+' posibles duplicados':''),()=>{
    const key=$('manual-target').value;selected=manualTargets().find(e=>e.key===key)||null;if(selected)$('target').textContent=selected.name+' · '+key;else $('target').textContent='Selecciona destino en el gestor manual';openResource(r);$('resource').scrollIntoView({block:'start',behavior:'smooth'});
   });
   tile.style.cssText='width:180px;overflow-wrap:anywhere;text-align:left;';view.append(tile);
   try{
    const raw=r.loose?new Uint8Array(await r.file.arrayBuffer()):await A.extract(r);let best=null;
    if(A.ext(r.path)==='swf'){const tags=await A.swf(raw);for(const t of tags.slice(0,12)){try{const c=await A.bitmap(t);if(!best||c.width*c.height>best.width*best.height)best=c;}catch{}}if(!best)tile.append(document.createTextNode(' · sin bitmap compatible; puede ser vectorial'));}
    else best=await A.decode(raw);
    if(run!==manualRun||archive!==archiveToken)return;
    if(best){const thumb=document.createElement('canvas');thumb.width=160;thumb.height=110;const k=Math.min(154/best.width,104/best.height);thumb.getContext('2d').drawImage(best,(160-best.width*k)/2,(110-best.height*k)/2,best.width*k,best.height*k);tile.prepend(thumb);}
   }catch(e){tile.append(document.createTextNode(' · '+e.message));}
  }
 }
 $('manual-search').onclick=()=>{manualPage=0;void renderManualGallery();};
 $('manual-prev').onclick=()=>{manualPage--;void renderManualGallery();};
 $('manual-next').onclick=()=>{manualPage++;void renderManualGallery();};
 $('manual-dedup').onchange=()=>{manualPage=0;void renderManualGallery();};
 function manualTransaction(change,restoreKey=null){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('gg-classic-visuals',1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('packs'))req.result.createObjectStore('packs');};
   req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Almacenamiento bloqueado'));
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('packs','readwrite'),store=tx.objectStore('packs'),get=store.get('classic');let next,fail;
    const abort=e=>{fail=e;tx.abort();};
    get.onsuccess=()=>{try{
     const old=get.result;if(!old||old.version!==1||!Array.isArray(old.assets))throw Error('Primero importa el MOD completo en el juego.');
     if(restoreKey){const backup=store.get('manual-backup:'+restoreKey);backup.onsuccess=()=>{try{
      if(!backup.result)throw Error('No existe respaldo manual de este destino.');
      const all=old.assets.filter(e=>e.key!==restoreKey);if(backup.result.asset)all.push(backup.result.asset);
      next={...old,assets:all};A.mergePack(next,[]);store.put(next,'classic');store.delete('manual-backup:'+restoreKey);
     }catch(e){abort(e);}};return;}
     next=A.mergePack(old,change);
     for(const e of change)store.put({asset:old.assets.find(x=>x.key===e.key)||null,at:new Date().toISOString()},'manual-backup:'+e.key);
     store.put(next,'classic');
    }catch(e){abort(e);}};
    tx.oncomplete=()=>{db.close();resolve(next);};tx.onabort=tx.onerror=()=>{db.close();reject(fail||tx.error||Error('No se pudo guardar el MOD'));};
   };
  });
 }
 $('manual-save').onclick=async()=>{
  if(!edits.size){manualStatus('Primero elige una imagen y pulsa Añadir textura seleccionada al MOD.');return;}
  const button=$('manual-save');button.disabled=true;
  try{const next=await manualTransaction([...edits.values()]);setPack(next);manualStatus('Cambios guardados en el MOD local con respaldo individual. Vuelve al juego y pulsa Ctrl + F5.');}catch(e){manualStatus(e.message);}finally{button.disabled=false;}
 };
 $('manual-restore').onclick=async()=>{
  const key=$('manual-target').value;if(!key){manualStatus('Selecciona el destino que deseas restaurar.');return;}if(edits.size){manualStatus('Guarda o descarta los cambios pendientes primero.');return;}
  if(!confirm('¿Restaurar la textura anterior de '+key+'?'))return;
  try{setPack(await manualTransaction([],key));manualStatus('Textura anterior restaurada. Recarga el juego.');}catch(e){manualStatus(e.message);}
 };
 function renderCatalog(){
  refreshManualTargets();championList();const set=assets(),q=$('filter').value.toLowerCase(),only=$('missing').checked&&!!pack;
  $('catalog').replaceChildren();
  for(const e of catalog){const has=set.has(e.key),shared=!has&&set.has(sharedKey(e.key));if(only&&(has||shared)||q&&!e.name.toLowerCase().includes(q))continue;
   $('catalog').append(btn(e.name+' · '+(has?'incluida':shared?'recurso de familia compartido':pack?'faltante':'sin comprobar'),()=>{selected=e;$('target').textContent=e.name+' · '+e.key;$('query').value=e.name;search();const known=knownRows(e);if(known.length){matched=known;page=0;renderMatches();}renderCatalog();},'item '+(has||shared?'present':'missing')+(selected===e?' chosen':'')));}
  $('summary').textContent=(pack?catalog.length-missing().length+' de '+catalog.length+' nombres cubiertos por el MOD · '+missing().length+' sin recurso conocido':'MOD no leído')+' · '+rows.length+' recursos de archivos';
  $('pending').textContent=edits.size+' cambios preparados.';$('export').disabled=!pack||!edits.size;
 }
 function readStore(){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('gg-classic-visuals',1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('packs'))req.result.createObjectStore('packs');};
   req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Almacenamiento bloqueado'));
   req.onsuccess=()=>{const db=req.result,tx=db.transaction('packs','readonly'),get=tx.objectStore('packs').get('classic');tx.oncomplete=()=>{db.close();resolve(get.result);};tx.onerror=()=>{db.close();reject(tx.error);};};
  });
 }
 function setPack(data){if(data?.merge===true||data?.version!==1||!Array.isArray(data.assets)||!data.assets.length)throw Error('Selecciona el MOD completo, no un complemento.');pack=data;edits.clear();renderCatalog();note('MOD cargado: '+data.assets.length+' recursos; atlas '+(data.atlas?'conservado':'no incluido')+'.');}
 $('stored').onclick=async()=>{try{setPack(await readStore());}catch(e){note('No se pudo leer el MOD guardado: '+e.message+' Selecciona tu archivo .ggmod completo.');}};
 $('mod').onchange=async()=>{try{if($('mod').files[0])setPack(JSON.parse(await $('mod').files[0].text()));}catch(e){note(e.message);}};
 $('archives').onchange=async()=>{const token=++archiveToken;try{
  const all=[];for(const f of $('archives').files){note('Indexando '+f.name+'…');if(A.ext(f.name)==='zip')all.push(...await A.unzip(f));else all.push({file:f,path:f.name,loose:true,size:f.size});}
  if(token!==archiveToken)return;archiveRows=all;rows=all.filter(e=>A.media(e.path));metadata=null;search();renderCatalog();note('Índice listo. Los recursos numéricos también se pueden explorar con Todos los recursos gráficos.');
 }catch(e){if(token===archiveToken)note(e.message);}};
 function search(all=false){const query=$('query').value.trim();matched=(all||!query)?rows:rows.map(e=>({e,score:A.score(e.path,query)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.e);page=0;renderMatches();}
 function renderMatches(){
  $('candidates').replaceChildren();const start=page*PAGE,end=Math.min(start+PAGE,matched.length);
  $('matches').textContent=matched.length+' coincidencias · '+(matched.length?start+1:0)+'–'+end;
  for(const r of matched.slice(start,end))$('candidates').append(btn(r.file.name+' / '+r.path,()=>openResource(r)));
  $('prev').disabled=page===0;$('next').disabled=end>=matched.length;
 }
 $('search').onclick=()=>search();$('all').onclick=()=>search(true);$('numbered').onclick=()=>{matched=rows.filter(e=>A.numberedShip(e.path)).sort((a,b)=>Number(A.numberedShip(a.path))-Number(A.numberedShip(b.path)));page=0;renderMatches();};$('query').onkeydown=e=>{if(e.key==='Enter')search();};
 $('prev').onclick=()=>{if(page>0){page--;renderMatches();}};$('next').onclick=()=>{if((page+1)*PAGE<matched.length){page++;renderMatches();}};
 $('filter').oninput=renderCatalog;$('missing').onchange=renderCatalog;
 function selectImage(c,source){
  chosen={c,source};const p=$('preview');p.width=c.width;p.height=c.height;p.getContext('2d').drawImage(c,0,0);
  $('settings').hidden=false;$('dimensions').textContent=c.width+' × '+c.height+' píxeles · '+source;
  $('mode').value='static';$('frames').value=$('columns').value=1;$('heading').value=0;
  const prev=selected&&assets().get(selected.key),size=prev?Math.max(prev.width||1,prev.height||1):selected?.key?.startsWith('loot:')?32:100,scale=size/Math.max(c.width,c.height);
  $('width').value=Math.max(1,Math.round(c.width*scale));$('height').value=Math.max(1,Math.round(c.height*scale));
 }
 async function openResource(r){
  const token=++resourceToken;$('settings').hidden=true;chosen=null;$('previews').replaceChildren();$('resource').textContent='Leyendo '+r.path+'…';
  try{
   const data=r.loose?new Uint8Array(await r.file.arrayBuffer()):await A.extract(r);
   if(token!==resourceToken)return;
   const source=r.file.name+' / '+r.path;
   if(A.ext(r.path)!=='swf'){const c=await A.decode(data);if(token!==resourceToken)return;selectImage(c,source);$('resource').textContent='Imagen lista.';return;}
   const tags=await A.swf(data);if(token!==resourceToken)return;
   $('resource').textContent=tags.length+' bitmaps SWF encontrados. Selecciona una miniatura. Máximo 100 vistas previas por archivo.';
   for(const tag of tags.slice(0,100)){
    if(token!==resourceToken)return;
    const b=btn('Bitmap '+tag.id,async()=>{try{const c=await A.bitmap(tag);if(token===resourceToken)selectImage(c,source+' · bitmap '+tag.id);}catch(e){note(e.message);}});
    try{const c=await A.bitmap(tag);if(token!==resourceToken)return;const thumb=document.createElement('canvas');thumb.width=120;thumb.height=90;const ctx=thumb.getContext('2d'),scale=Math.min(116/c.width,86/c.height);ctx.drawImage(c,(120-c.width*scale)/2,(90-c.height*scale)/2,c.width*scale,c.height*scale);b.prepend(thumb);b.append(document.createElement('br'),document.createTextNode(c.width+' × '+c.height));}catch{b.disabled=true;b.append(document.createTextNode(' · formato no compatible'));}
    $('previews').append(b);
   }
  }catch(e){if(token===resourceToken){$('resource').textContent=e.message;note('No se pudo abrir '+r.path);}}
 }
 $('assign').onclick=()=>{
  try{if(!pack||!selected||!chosen)throw Error('Selecciona el MOD, el NPC o nave y una imagen.');
   const frames=Number($('frames').value),columns=Number($('columns').value),mode=$('mode').value,heading=Number($('heading').value),width=Number($('width').value),height=Number($('height').value),c=chosen.c;
   if(!Number.isInteger(frames)||frames<1||frames>120||!Number.isInteger(columns)||columns<1||columns>frames||mode==='static'&&frames!==1||c.width%columns||c.height%Math.ceil(frames/columns)||!Number.isFinite(heading)||Math.abs(heading)>360||![width,height].every(x=>Number.isFinite(x)&&x>=1&&x<=2048))throw Error('Revisa la cuadrícula, dimensiones y orientación.');
   if(assets().has(selected.key)&&!confirm('¿Reemplazar '+selected.name+' en el archivo exportado?'))return;
   const data=c.toDataURL('image/png');if(data.length>12*1024*1024)throw Error('Textura superior a 12 MB. Usa una imagen de menor tamaño.');
   const e={key:selected.key,data,source:chosen.source,frames,columns,mode,heading,width,height,fps:12};
   const next=new Map(edits);next.set(e.key,e);A.mergePack(pack,[...next.values()]);edits.set(e.key,e);renderCatalog();note('Preparada: '+selected.name+'. Exporta el MOD para aplicar los cambios.');
  }catch(e){note(e.message);}
 };
 function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
 $('export').onclick=()=>{try{download(JSON.stringify(A.mergePack(pack,[...edits.values()])),'GOLD_GAMING_Clasico_RC137.ggmod','application/json');note('MOD exportado. Impórtalo desde el juego. Tu archivo anterior no se ha modificado.');}catch(e){note(e.message);}};
 $('undo').onclick=()=>{edits.clear();renderCatalog();note('Cambios preparados descartados.');};
 $('report').onclick=()=>{const set=assets();download(JSON.stringify({metadata,recoveryDetails,packSources:pack?.assets.map(({key,source,frames,columns,mode,heading,width,height})=>({key,source,frames,columns,mode,heading,width,height})),catalog:catalog.map(e=>({...e,present:pack?set.has(e.key):null,shared:pack&&!set.has(e.key)&&set.has(sharedKey(e.key))?sharedKey(e.key):null,knownPaths:knownRows(e).map(r=>r.path),candidates:rows.map(r=>({archive:r.file.name,path:r.path,score:A.score(r.path,e.name)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,30)})),files:rows.map(r=>({archive:r.file.name,path:r.path,size:r.size}))},null,2),'GOLD_GAMING_Informe_Texturas.json','application/json');};

 $('scan').onclick=async()=>{if(!archiveRows.length){note('Selecciona los ZIP originales primero.');return;}const token=archiveToken;$('scan').disabled=true;try{const result=await A.scanMetadata(archiveRows,catalog,(i,total,path)=>{if(token===archiveToken)note('Buscando referencias '+i+'/'+total+' · '+path);});if(token!==archiveToken)return;metadata=result;note('Referencias: '+result.results.length+' coincidencias en '+result.scanned+' archivos. Descarga el informe ampliado.');}catch(e){note(e.message);}finally{$('scan').disabled=false;}};
 $('gallery').onclick=async()=>{const token=++resourceToken;$('settings').hidden=true;chosen=null;$('previews').replaceChildren();const unique=new Map();for(const r of rows){const id=A.numberedShip(r.path);if(id&&!unique.has(id))unique.set(id,r);}const ordered=[...unique.entries()].sort((a,b)=>Number(a[0])-Number(b[0]));$('resource').textContent='Galería numerada · '+ordered.length+' archivos (primer bitmap compatible de mayor área por SWF; identidad pendiente de confirmar).';
 for(const [id,r] of ordered){if(token!==resourceToken)return;const b=btn('ship'+id+'.swf',()=>openResource(r));$('previews').append(b);try{const tags=await A.swf(await A.extract(r));let best=null;for(const tag of tags.slice(0,12)){try{const c=await A.bitmap(tag);if(!best||c.width*c.height>best.width*best.height)best=c;}catch{}}if(token!==resourceToken)return;if(best){const thumb=document.createElement('canvas');thumb.width=120;thumb.height=90;const k=Math.min(116/best.width,86/best.height);thumb.getContext('2d').drawImage(best,(120-best.width*k)/2,(90-best.height*k)/2,best.width*k,best.height*k);b.prepend(thumb);}else b.append(document.createTextNode(' · sin bitmap compatible'));}catch{b.append(document.createTextNode(' · no compatible'));}}
 };
 try{const r=await fetch('texture-audit-catalog.json',{cache:'no-store'});if(!r.ok)throw Error('Catálogo no disponible');catalog=await r.json();renderCatalog();try{const data=await readStore();if(data)setPack(data);}catch{}}
 catch(e){note(e.message);}
})();
