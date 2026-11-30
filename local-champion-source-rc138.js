'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),zlib=require('node:zlib');
const MAX=6*1024*1024;
const zipName=/^(?:darkorbit-cms-(?:main|master)|darkorbit-master|openorbit-main|darkorbit-resource-downloader-main)(?:\s*\(\d+\))?\.zip$/i;
const namedUSA=/(?:^|\/)(?=[^/]*(?:goliath|champion))(?=[^/]*(?:american|america|united[_ -]?states|[_-]usa?(?:[_-]|\.)))[^/]+\.swf$/i;
async function readAt(f,offset,size,total){
 if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(size)||offset<0||size<0||offset+size>total)throw Error('ZIP fuera de límites');
 const out=Buffer.alloc(size);const {bytesRead}=await f.read(out,0,size,offset);if(bytesRead!==size)throw Error('ZIP truncado');return out;
}
async function readZip(file,related=new Set()){
 const f=await fs.open(file,'r');try{
  const {size}=await f.stat();if(size<22||size>2*1024*1024*1024)return [];
  const tail=await readAt(f,Math.max(0,size-65557),Math.min(size,65557),size);let p=tail.length-22;
  while(p>=0&&(tail.readUInt32LE(p)!==0x06054b50||p+22+tail.readUInt16LE(p+20)!==tail.length))p--;
  if(p<0)return [];
  const n=tail.readUInt16LE(p+10),len=tail.readUInt32LE(p+12),off=tail.readUInt32LE(p+16);
  if(n===65535||len>40*1024*1024)return [];
  const cd=await readAt(f,off,len,size),out=[];p=0;
  for(let i=0;i<n;i++){
   if(p+46>cd.length||cd.readUInt32LE(p)!==0x02014b50)throw Error('Directorio ZIP inválido');
   const nl=cd.readUInt16LE(p+28),xl=cd.readUInt16LE(p+30),cl=cd.readUInt16LE(p+32),end=p+46+nl+xl+cl;
   if(end>cd.length)throw Error('Entrada ZIP inválida');
   const name=cd.toString('utf8',p+46,p+46+nl),flags=cd.readUInt16LE(p+8),method=cd.readUInt16LE(p+10),crc=cd.readUInt32LE(p+16),packed=cd.readUInt32LE(p+20),raw=cd.readUInt32LE(p+24),at=cd.readUInt32LE(p+42);p=end;
   if(/(?:^|\/)ships\//i.test(name)&&/(?:goliath|champion)/i.test(name.split('/').at(-1))&&/\.swf$/i.test(name)&&related.size<160)related.add(path.basename(file)+' / '+name);
   if(!namedUSA.test(name)||!/(?:^|\/)ships\//i.test(name)||flags&1||raw<8||raw>MAX||packed>MAX||![0,8].includes(method))continue;
   const hdr=await readAt(f,at,30,size);if(hdr.readUInt32LE(0)!==0x04034b50)continue;
   const compressed=await readAt(f,at+30+hdr.readUInt16LE(26)+hdr.readUInt16LE(28),packed,size);
   const bytes=method===0?compressed:zlib.inflateRawSync(compressed,{maxOutputLength:raw});
   if(bytes.length!==raw||!['FWS','CWS'].includes(bytes.toString('ascii',0,3)))continue;
   out.push({source:path.basename(file)+' / '+name,crc,raw,swf:bytes.toString('base64')});
   if(out.length>4)throw Error('Demasiados candidatos USA');
  }return out;
 }finally{await f.close();}
}
async function findUSA(){
 const home=os.homedir(),dirs=[process.cwd(),path.dirname(process.cwd()),path.join(home,'Downloads'),path.join(home,'Desktop'),path.join(home,'Documents'),path.join(home,'OneDrive','Desktop'),path.join(home,'OneDrive','Documents')];
 if(process.env.OneDrive)dirs.push(path.join(process.env.OneDrive,'Desktop'),path.join(process.env.OneDrive,'Documents'));
 const files=new Set(),seen=new Map(),related=new Set();let errors=0;
 for(const dir of new Set(dirs)){try{for(const entry of await fs.readdir(dir,{withFileTypes:true})){if(entry.isFile()&&zipName.test(entry.name))files.add(path.join(dir,entry.name));}}catch{}}
 for(const f of [...files].slice(0,16)){try{for(const c of await readZip(f,related)){const key=c.crc+':'+c.raw;if(!seen.has(key))seen.set(key,c);if(seen.size>4)return {archives:files.size,candidates:[],ambiguous:true,errors,related:[...related]};}}catch{errors++;}}
 return {archives:files.size,candidates:[...seen.values()],errors,related:[...related]};
}
function allowed(req){const loop=v=>['127.0.0.1','::1','::ffff:127.0.0.1'].includes(v);return process.platform==='win32'&&loop(req.socket.remoteAddress)&&loop(req.socket.localAddress)&&['127.0.0.1:3001','localhost:3001'].includes(req.headers.host)&&!req.headers['x-forwarded-for']&&(!req.headers['sec-fetch-site']||['same-origin','none'].includes(req.headers['sec-fetch-site']));}
let pending=null;
async function route(req,res){
 res.set('Cache-Control','no-store');if(!allowed(req))return res.status(404).json({error:'No disponible'});
 try{if(!pending)pending=findUSA().finally(()=>{pending=null;});res.json(await pending);}catch{res.status(503).json({error:'No se pudo revisar la biblioteca local'});}
}
module.exports={readZip,findUSA,allowed,route};
