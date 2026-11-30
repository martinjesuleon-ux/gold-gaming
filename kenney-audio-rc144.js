'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),zlib=require('node:zlib'),crypto=require('node:crypto');
const hashes=Object.freeze({"laserLarge_000":"a56d95794cd732d6c2d66ce488c14cf557fe526c282897c9a77675c2bd9b77e6","laserLarge_001":"e678aca631495b7dfef4ac625f0349875ccac81a60f538d530e072241af3e4bd","laserLarge_002":"e5e0b6ccc4d5720c8174a3e5b7cc6f9be3057352a89cbb2e99a00efc6fe5cc11","laserLarge_003":"3c7b3c9d856ee31fa1b92d29322f6ee472446627381595baeaba2af35c07135f","laserLarge_004":"86c749483b40e1bba9bfea6a04e884d479e5481e52efb6f113341141de516b3b","laserSmall_003":"cfa4391ca280933f567ce81c646b16f7cb2a090866eae674159a20f07641833c","forceField_002":"051b0eafc479695af4ca3607d41fd4be41bae7c21f4f9508d004722b09f1bd63","thrusterFire_000":"0fdc474d93f209debf1fc4ea77765a669dcb7676db31b4d8a0a509685bccf374","explosionCrunch_000":"4b597d658d0ae101f0a030fbeea5fc3a4292ab85f017470a8254a8e7959cbd69","lowFrequency_explosion_001":"cdda50600a4928f2f1b8371224d53c171ac799c1cf2c30b11999508985250b3b"});
const limit=8*1024*1024;
function extract(b){
 if(!Buffer.isBuffer(b)||b.length<22||b.length>limit)throw Error('ZIP inválido');
 let p=b.length-22;while(p>=Math.max(0,b.length-65557)&&(b.readUInt32LE(p)!==0x06054b50||p+22+b.readUInt16LE(p+20)!==b.length))p--;
 if(p<Math.max(0,b.length-65557))throw Error('Directorio ZIP inválido');
 const n=b.readUInt16LE(p+10),size=b.readUInt32LE(p+12),offset=b.readUInt32LE(p+16);if(n>300||offset+size>p)throw Error('Directorio fuera de límites');p=offset;
 const out=new Map();
 for(let i=0;i<n;i++){
  if(p+46>offset+size||b.readUInt32LE(p)!==0x02014b50)throw Error('Entrada ZIP inválida');
  const nl=b.readUInt16LE(p+28),xl=b.readUInt16LE(p+30),cl=b.readUInt16LE(p+32),end=p+46+nl+xl+cl;if(end>offset+size)throw Error('Entrada truncada');
  const name=b.toString('utf8',p+46,p+46+nl),match=/^Audio\/([A-Za-z0-9_]+)\.ogg$/.exec(name),flags=b.readUInt16LE(p+8),method=b.readUInt16LE(p+10),packed=b.readUInt32LE(p+20),raw=b.readUInt32LE(p+24),at=b.readUInt32LE(p+42);p=end;
  if(!match||!Object.hasOwn(hashes,match[1]))continue;
  if(flags&1||![0,8].includes(method)||raw>1024*1024||packed>1024*1024||at+30>b.length||b.readUInt32LE(at)!==0x04034b50)throw Error('Audio ZIP inválido');
  const pos=at+30+b.readUInt16LE(at+26)+b.readUInt16LE(at+28);if(pos+packed>offset)throw Error('Audio truncado');
  const data=method===0?b.subarray(pos,pos+packed):zlib.inflateRawSync(b.subarray(pos,pos+packed),{maxOutputLength:raw});
  if(data.length!==raw||crypto.createHash('sha256').update(data).digest('hex')!==hashes[match[1]])throw Error('Audio no coincide con el paquete verificado');
  out.set(match[1],data);
 }
 if(out.size!==Object.keys(hashes).length)throw Error('Paquete de audio incompleto');return out;
}
let loaded=null,pending=null,failedAt=0;
async function load(){
 if(loaded)return loaded;if(pending)return pending;if(Date.now()-failedAt<5000)throw Error('Biblioteca no disponible');
 pending=(async()=>{
 const home=os.homedir(),dirs=[process.cwd(),path.join(process.cwd(),'assets')];
 if(process.platform==='win32')dirs.push(path.dirname(process.cwd()),path.join(home,'Downloads'),path.join(home,'Desktop'),path.join(home,'Documents'),path.join(home,'OneDrive','Desktop'),...(process.env.OneDrive?[path.join(process.env.OneDrive,'Desktop'),path.join(process.env.OneDrive,'Documents')]:[]));
 for(const dir of new Set(dirs)){try{const names=await fs.readdir(dir,{withFileTypes:true});for(const e of names.filter(e=>e.isFile()&&/^kenney_sci-fi-sounds(?:\s*\(\d+\))?\.zip$/i.test(e.name)).slice(0,4)){try{const p=path.join(dir,e.name),st=await fs.stat(p);if(st.size>limit)continue;return loaded=extract(await fs.readFile(p));}catch{}}}catch{}}
 throw Error('Guarda kenney_sci-fi-sounds.zip en Descargas o la carpeta del juego');
 })().catch(e=>{failedAt=Date.now();throw e;}).finally(()=>{pending=null;});return pending;
}
async function route(req,res){
 const name=req.params.name;if(!Object.hasOwn(hashes,name))return res.sendStatus(404);
 try{const b=(await load()).get(name);res.set('Cache-Control','public, max-age=86400');res.set('Content-Type','audio/ogg');res.send(b);}catch{res.set('Cache-Control','no-store');res.status(503).json({error:'Guarda kenney_sci-fi-sounds.zip en Descargas o la carpeta del juego'});}
}
module.exports={extract,load,route,hashes};
