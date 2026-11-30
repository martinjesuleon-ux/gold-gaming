'use strict';
(function(root){
 const ext=p=>String(p).split('.').at(-1).toLowerCase();
 const media=p=>['png','jpg','jpeg','webp','gif','swf'].includes(ext(p));
 const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
 const dv=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
 const u16=(v,p)=>v.getUint16(p,true),u32=(v,p)=>v.getUint32(p,true);
 const bytes=async(file,a,b)=>new Uint8Array(await file.slice(a,b).arrayBuffer());
 async function unzip(file){
  const tail=await bytes(file,Math.max(0,file.size-65557),file.size),v=dv(tail);let p=tail.length-22;
  while(p>=0&&(u32(v,p)!==0x06054b50||p+22+u16(v,p+20)!==tail.length))p--;
  if(p<0)throw Error('ZIP sin directorio central válido');
  const n=u16(v,p+10),size=u32(v,p+12),offset=u32(v,p+16);
  if(n===65535||size===4294967295||offset===4294967295||size>40000000||offset+size>file.size)throw Error('ZIP64 o directorio demasiado grande');
  const data=await bytes(file,offset,offset+size),d=dv(data),rows=[];p=0;
  for(let i=0;i<n;i++){
   if(p+46>data.length||u32(d,p)!==0x02014b50)throw Error('Directorio ZIP dañado');
   const nl=u16(d,p+28),xl=u16(d,p+30),cl=u16(d,p+32);
   if(p+46+nl+xl+cl>data.length)throw Error('Entrada ZIP inválida');
   const path=new TextDecoder().decode(data.slice(p+46,p+46+nl));
   if(!path.endsWith('/'))rows.push({file,path,method:u16(d,p+10),flags:u16(d,p+8),crc32:u32(d,p+16),packed:u32(d,p+20),size:u32(d,p+24),offset:u32(d,p+42)});
   p+=46+nl+xl+cl;
  }return rows;
 }
 async function inflate(data,format,limit=64000000){
  const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream(format)).getReader(),chunks=[];let length=0;
  try{for(;;){const r=await reader.read();if(r.done)break;length+=r.value.length;if(length>limit)throw Error('Recurso descomprimido demasiado grande');chunks.push(r.value);}}finally{await reader.cancel().catch(()=>{});}
  const out=new Uint8Array(length);let off=0;for(const c of chunks){out.set(c,off);off+=c.length;}return out;
 }
 async function extract(e){
  if(e.flags&1||e.size>64000000||e.packed>64000000)throw Error('Entrada cifrada o demasiado grande');
  const hdr=dv(await bytes(e.file,e.offset,e.offset+30));
  if(hdr.byteLength<30||u32(hdr,0)!==0x04034b50)throw Error('Cabecera ZIP inválida');
  const at=e.offset+30+u16(hdr,26)+u16(hdr,28);
  if(at+e.packed>e.file.size)throw Error('Entrada ZIP fuera del archivo');
  const data=await bytes(e.file,at,at+e.packed);
  const out=e.method===0?data:e.method===8?await inflate(data,'deflate-raw',e.size):null;
  if(!out||out.length!==e.size)throw Error('Compresión no compatible o tamaño inválido');return out;
 }
 function swfTags(data){
  const view=dv(data);if(data.length<5)throw Error('SWF vacío');
  const nbits=data[0]>>3;let p=Math.ceil((5+4*nbits)/8)+4;const tags=[];
  while(p+2<=data.length){
   const header=u16(view,p);p+=2;const type=header>>6;let size=header&63;
   if(size===63){if(p+4>data.length)break;size=u32(view,p);p+=4;}
   if(p+size>data.length)throw Error('SWF truncado');
   if([20,21,35,36,90].includes(type)&&size>=2)tags.push({type,id:u16(view,p),data:data.subarray(p,p+size)});
   p+=size;if(type===0)break;
  }return tags;
 }
 async function swf(data){
  if(data.length<8)throw Error('SWF inválido');
  const signature=String.fromCharCode(...data.subarray(0,3)),length=u32(dv(data),4);
  if(length<8||length>64000000)throw Error('SWF demasiado grande');
  const body=signature==='CWS'?await inflate(data.subarray(8),'deflate',length-8):signature==='FWS'?data.subarray(8):null;
  if(!body)throw Error('SWF LZMA no compatible');
  return swfTags(body);
 }
 function canvas(w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>16000000||w>8192||h>8192)throw Error('Dimensiones no válidas');const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
 async function decode(data){
  const b=await createImageBitmap(new Blob([data]));try{const c=canvas(b.width,b.height);c.getContext('2d').drawImage(b,0,0);return c;}finally{b.close();}
 }
 async function bitmap(tag){
  const d=tag.data,v=dv(d),type=tag.type;
  if(type===20||type===36){
   if(d.length<7)throw Error('Bitmap SWF incompleto');
   const fmt=d[2],w=u16(v,3),h=u16(v,5),c=canvas(w,h),ctx=c.getContext('2d'),im=ctx.createImageData(w,h),alpha=type===36;
   if(fmt===5){
    const pixels=await inflate(d.subarray(7),'deflate',w*h*4);
    if(pixels.length!==w*h*4)throw Error('Bitmap SWF incompleto');
    for(let i=0;i<pixels.length;i+=4){const a=alpha?pixels[i]:255;im.data[i+3]=a;for(let j=0;j<3;j++)im.data[i+j]=alpha?(a?Math.min(255,Math.round(pixels[i+j+1]*255/a)):0):pixels[i+j+1];}
   }else if(fmt===3){
    if(d.length<8)throw Error('Paleta SWF incompleta');
    const count=d[7]+1,channels=alpha?4:3,stride=Math.ceil(w/4)*4,offset=count*channels;
    const p=await inflate(d.subarray(8),'deflate',offset+stride*h);
    if(p.length!==offset+stride*h)throw Error('Paleta SWF de tamaño incorrecto');
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const index=p[offset+y*stride+x];if(index>=count)throw Error('Índice de paleta inválido');const j=index*channels,i=(y*w+x)*4,a=alpha?p[j+3]:255;im.data[i+3]=a;for(let k=0;k<3;k++)im.data[i+k]=alpha?(a?Math.min(255,Math.round(p[j+k]*255/a)):0):p[j+k];}
   }else if(fmt===4&&!alpha){
    const stride=Math.ceil(w*2/4)*4,p=await inflate(d.subarray(7),'deflate',stride*h);
    if(p.length!==stride*h)throw Error('Bitmap RGB15 incompleto');
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=y*stride+x*2,n=p[j]|p[j+1]<<8,i=(y*w+x)*4;im.data[i]=Math.round(((n>>10)&31)*255/31);im.data[i+1]=Math.round(((n>>5)&31)*255/31);im.data[i+2]=Math.round((n&31)*255/31);im.data[i+3]=255;}
   }else throw Error('Formato SWF no compatible: '+fmt);
   ctx.putImageData(im,0,0);return c;
  }
  if(type===21)return decode(d.subarray(2));
  if(type===35||type===90){
   if(d.length<8)throw Error('JPEG SWF incompleto');
   const off=type===90?8:6,end=6+u32(v,2);if(end<off||end>d.length)throw Error('JPEG SWF inválido');
   const c=await decode(d.subarray(off,end)),ctx=c.getContext('2d'),alpha=await inflate(d.subarray(end),'deflate',c.width*c.height);
   if(alpha.length!==c.width*c.height)throw Error('Canal alfa incompleto');
   const im=ctx.getImageData(0,0,c.width,c.height);for(let i=0;i<alpha.length;i++)im.data[i*4+3]=alpha[i];ctx.putImageData(im,0,0);return c;
  }
  throw Error('Bitmap SWF no compatible');
 }
 function score(path,name){
  const p=String(path).toLowerCase(),file=norm(p.split('/').at(-1).replace(/\.[^.]+$/,'')),n=norm(name);
  if(!n)return 0;if(file===n)return 100;
  const variants=[n,n.replace('saimon','simon'),n.replace('sibelon','sivelon'),n.replace('uber','ub er')].map(norm);
  if(variants.some(q=>q&&file===q))return 95;
  if(variants.some(q=>q&&file.includes(q)))return 70;
  if(variants.some(q=>q&&norm(p).includes(q)))return 50;
  return 0;
 }
 function mergePack(pack,assets){
  if(pack?.version!==1||!Array.isArray(pack.assets)||!pack.assets.length)throw Error('Primero carga tu MOD completo.');
  const all=new Map(pack.assets.map(e=>[e.key,e]));
  for(const e of assets){if(!e||!e.key||typeof e.data!=='string'||!e.data.startsWith('data:image/'))throw Error('Recurso no válido');all.set(e.key,e);}
  const next={...pack,version:1,assets:[...all.values()]};delete next.merge;
  if(next.assets.length>500||new Blob([JSON.stringify(next)]).size>64*1024*1024)throw Error('El MOD supera el límite actual de 64 MB. Reduce o divide las texturas.');
  return next;
 }

 function metadataFile(e){
  const p=e.path.toLowerCase();
  return e.size>0&&e.size<=8000000&&/\.(xml|json|sql|as|cs|php|ini|txt|csv|js)$/.test(p)&&
   !/(node_modules|vendor|jquery|bootstrap|\/lang\/|\/locale\/|\/logs?\/)/.test(p)&&
   /npc|alien|ship|asset|resource|catalog|config|database|dump|\.sql$|\/xml\/|translation/.test(p);
 }
 function numberedShip(path){return /\/graphics\/ships\/ship(\d+)\.swf$/i.exec(path)?.[1]||null;}
 function clues(text,entries){
  const out=[],lines=String(text).split(/\r?\n/);
  const names=entries.map(e=>({key:e.key,name:e.name,regex:new RegExp('(?:^|[^a-z0-9])'+e.name.replace(/[.*+?^$\u007b\u007d()|[\]\\]/g,'\\ const api={media,ext,unzip,extract,swf,swfTags,decode,bitmap,score,mergePack};').replace(/[- ]/g,'[- _]')+'(?:$|[^a-z0-9])','i')}));
  for(let i=0;i<lines.length&&out.length<250;i++){
   const line=lines[i];if(!line||line.length>250000)continue;
   for(const e of names){const m=e.regex.exec(line);if(!m)continue;
    const start=Math.max(0,m.index-250),end=Math.min(line.length,m.index+m[0].length+300);
    const excerpt=(line.length<600?lines.slice(Math.max(0,i-1),i+2).join('\n'):line.slice(start,end)).slice(0,1000);
    const numbers=[...excerpt.matchAll(/(?:ship(\d+)\.swf|(?:gfx|graphic(?:Id)?|asset(?:Id)?|ship(?:Id|Type)|sprite(?:Id)?|resource(?:Id)?)["']?\s*[:=]\s*["']?(\d+))/gi)].map(v=>v[1]||v[2]);
    out.push({key:e.key,name:e.name,line:i+1,excerpt,shipNumbers:[...new Set(numbers)]});if(out.length>=250)break;
   }
  }return out;
 }
 async function scanMetadata(rows,entries,progress=()=>{}){
  const todo=rows.filter(metadataFile).sort((a,b)=>Number(!/\.sql$|npc|alien|ship|resource|asset/.test(a.path.toLowerCase()))-Number(!/\.sql$|npc|alien|ship|resource|asset/.test(b.path.toLowerCase()))||a.size-b.size);
  const results=[],errors=[];let total=0,scanned=0;
  for(const e of todo.slice(0,700)){
   if(total+e.size>80000000)continue;total+=e.size;progress(scanned+1,todo.length,e.path);
   try{const data=e.loose?new Uint8Array(await e.file.arrayBuffer()):await extract(e);
    for(const m of clues(new TextDecoder().decode(data),entries))if(results.length<5000)results.push({...m,archive:e.file.name,path:e.path});
   }catch(err){if(errors.length<30)errors.push({path:e.path,error:err.message});}
   scanned++;
  }return {scanned,eligible:todo.length,totalBytes:total,results,errors};
 }

 function candidateSequence(images){
  const sorted=images.filter(x=>x.w>=16&&x.h>=16&&x.w<=512&&x.h<=512).sort((a,b)=>a.id-b.id);
  const groups=new Map();
  for(const x of sorted){const k=x.w+'x'+x.h;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
  const same=[...groups.values()].filter(g=>g.length===32);
  if(same.length===1)return {items:same[0],reason:'32 bitmaps de iguales dimensiones'};
  if(sorted.length===32){
   const widths=sorted.map(x=>x.w),heights=sorted.map(x=>x.h);
   if(Math.max(...widths)<=Math.min(...widths)*2.5&&Math.max(...heights)<=Math.min(...heights)*2.5)return {items:sorted,reason:'32 bitmaps de dimensiones variables, centrados'};
  }
  return null;
 }
 async function inspectShip(row){
  const tags=await swf(await extract(row)),images=[],errors=[];
  if(tags.length>240)throw Error('Demasiados bitmaps: '+tags.length);
  let pixels=0;
  for(const t of tags){try{const c=await bitmap(t);if(c.width*c.height>2000000||pixels+c.width*c.height>24000000)throw Error('Límite de memoria');pixels+=c.width*c.height;images.push({id:t.id,w:c.width,h:c.height,c});}catch(e){errors.push({id:t.id,error:e.message});}}
  return {tags:tags.length,images,errors,sequence:candidateSequence(images)};
 }
 const api={media,ext,unzip,extract,swf,swfTags,decode,bitmap,score,mergePack,metadataFile,numberedShip,clues,scanMetadata,candidateSequence,inspectShip};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GGTextureAudit=api;
})(typeof globalThis!=='undefined'?globalThis:this);
