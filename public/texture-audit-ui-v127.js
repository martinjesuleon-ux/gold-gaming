'use strict';
(async()=>{
 const A=window.GGTextureAudit,$=id=>document.getElementById(id);
 let catalog=[],pack=null,rows=[],matched=[],page=0,selected=null,chosen=null,resourceToken=0,archiveToken=0;
 const edits=new Map(),PAGE=100;
 const note=t=>{$('status').textContent=t;};
 const btn=(label,fn,cls='item')=>{const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;return b;};
 const assets=()=>new Map([...(pack?.assets||[]).map(e=>[e.key,e]),...edits]);
 const missing=()=>{const set=assets();return catalog.filter(e=>!set.has(e.key));};
 function renderCatalog(){
  const set=assets(),q=$('filter').value.toLowerCase(),only=$('missing').checked&&!!pack;
  $('catalog').replaceChildren();
  for(const e of catalog){const has=set.has(e.key);if(only&&has||q&&!e.name.toLowerCase().includes(q))continue;
   $('catalog').append(btn(e.name+' · '+(has?'incluida':pack?'faltante':'sin comprobar'),()=>{selected=e;$('target').textContent=e.name+' · '+e.key;$('query').value=e.name;search();renderCatalog();},'item '+(has?'present':'missing')+(selected===e?' chosen':'')));}
  $('summary').textContent=(pack?catalog.length-missing().length+' de '+catalog.length+' nombres cubiertos por el MOD · '+missing().length+' sin clave exacta':'MOD no leído')+' · '+rows.length+' recursos de archivos';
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
  const all=[];for(const f of $('archives').files){note('Indexando '+f.name+'…');if(A.ext(f.name)==='zip')all.push(...(await A.unzip(f)).filter(e=>A.media(e.path)));else if(A.media(f.name))all.push({file:f,path:f.name,loose:true,size:f.size});}
  if(token!==archiveToken)return;rows=all;search();renderCatalog();note('Índice listo. Los recursos numéricos también se pueden explorar con Todos los recursos gráficos.');
 }catch(e){if(token===archiveToken)note(e.message);}};
 function search(all=false){const query=$('query').value.trim();matched=(all||!query)?rows:rows.map(e=>({e,score:A.score(e.path,query)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.e);page=0;renderMatches();}
 function renderMatches(){
  $('candidates').replaceChildren();const start=page*PAGE,end=Math.min(start+PAGE,matched.length);
  $('matches').textContent=matched.length+' coincidencias · '+(matched.length?start+1:0)+'–'+end;
  for(const r of matched.slice(start,end))$('candidates').append(btn(r.file.name+' / '+r.path,()=>openResource(r)));
  $('prev').disabled=page===0;$('next').disabled=end>=matched.length;
 }
 $('search').onclick=()=>search();$('all').onclick=()=>search(true);$('query').onkeydown=e=>{if(e.key==='Enter')search();};
 $('prev').onclick=()=>{if(page>0){page--;renderMatches();}};$('next').onclick=()=>{if((page+1)*PAGE<matched.length){page++;renderMatches();}};
 $('filter').oninput=renderCatalog;$('missing').onchange=renderCatalog;
 function selectImage(c,source){
  chosen={c,source};const p=$('preview');p.width=c.width;p.height=c.height;p.getContext('2d').drawImage(c,0,0);
  $('settings').hidden=false;$('dimensions').textContent=c.width+' × '+c.height+' píxeles · '+source;
  $('mode').value='static';$('frames').value=$('columns').value=1;$('heading').value=0;
  const size=selected?.kind==='ship'?100:100,scale=size/Math.max(c.width,c.height);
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
 $('export').onclick=()=>{try{download(JSON.stringify(A.mergePack(pack,[...edits.values()])),'GOLD_GAMING_Clasico_RC127.ggmod','application/json');note('MOD exportado. Impórtalo desde el juego. Tu archivo anterior no se ha modificado.');}catch(e){note(e.message);}};
 $('undo').onclick=()=>{edits.clear();renderCatalog();note('Cambios preparados descartados.');};
 $('report').onclick=()=>{const set=assets();download(JSON.stringify({catalog:catalog.map(e=>({...e,present:pack?set.has(e.key):null,candidates:rows.map(r=>({archive:r.file.name,path:r.path,score:A.score(r.path,e.name)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,30)})),files:rows.map(r=>({archive:r.file.name,path:r.path,size:r.size}))},null,2),'GOLD_GAMING_Informe_Texturas.json','application/json');};
 try{const r=await fetch('texture-audit-catalog.json',{cache:'no-store'});if(!r.ok)throw Error('Catálogo no disponible');catalog=await r.json();renderCatalog();try{const data=await readStore();if(data)setPack(data);}catch{}}
 catch(e){note(e.message);}
})();
