'use strict';
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { spawn, fork } = require('node:child_process');
const net = require('node:net');
const readline = require('node:readline');
const REPO = 'martinjesuleon-ux/gold-gaming';
const BRANCH = 'local-approved';
const BASE = 'efe1e9610a8a9a4ce7ba3634177cd3ec99ac8362';
const URL = 'http://127.0.0.1:3001';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const validSha = s => typeof s === 'string' && /^[0-9a-f]{40}$/.test(s);
function databaseUrl(password) { return 'postgresql://postgres:' + encodeURIComponent(password) + '@localhost:5432/gold_gaming_rc111'; }
function shouldUpdate(current, next, health, force = false) { return validSha(next) && next !== current && health?.ok === true && health?.database === true && (force || health.players === 0); }
function command(file, args, options = {}) { return new Promise((resolve,reject) => { const p = spawn(file,args,{stdio:'inherit',windowsHide:true,...options}); p.once('error',reject); p.once('exit',code=>code===0?resolve():reject(new Error(path.basename(file)+' termino con codigo '+code))); }); }
// Public repository: consult the Git transport instead of the rate-limited REST API.
const CHECK_MS=300000;
let apiResume=0;
async function request(url,options={}){
 const {timeout=30000,accept='*/*'}=options;
 const r=await fetch(url,{headers:{'User-Agent':'GoldGaming-local-updater','Accept':accept},signal:AbortSignal.timeout(timeout),cache:'no-store',redirect:'follow'});
 if(!r.ok){const e=new Error('HTTP '+r.status+' ('+new URL(url).hostname+')');e.status=r.status;e.headers=r.headers;throw e;}return r;
}
function parseRefAdvertisement(data,branch=BRANCH){
 const buf=Buffer.from(data);if(buf.length>8000000)throw Error('Referencias Git demasiado grandes');
 for(let off=0;off+4<=buf.length;){
  const hex=buf.toString('ascii',off,off+4);if(!/^[0-9a-f]{4}$/i.test(hex))throw Error('Respuesta Git invalida');
  const len=parseInt(hex,16);off+=4;if(len===0||len===1||len===2)continue;
  if(len<4||off+len-4>buf.length)throw Error('Respuesta Git incompleta');
  const line=buf.toString('utf8',off,off+len-4).split('\0')[0].trim();off+=len-4;
  const m=/^([0-9a-f]{40}) (refs\/heads\/.+)$/.exec(line);
  if(m&&m[2]==='refs/heads/'+branch&&validSha(m[1]))return m[1];
 }
 throw Error('Rama aprobada no encontrada en Git');
}
async function latest(){
 try{
  const r=await request('https://github.com/'+REPO+'.git/info/refs?service=git-upload-pack',{accept:'application/x-git-upload-pack-advertisement'});
  return parseRefAdvertisement(await r.arrayBuffer());
 }catch(gitError){
  if(Date.now()<apiResume)throw Error('Git no disponible; API en espera. '+gitError.message);
  try{
   const r=await request('https://api.github.com/repos/'+REPO+'/git/ref/heads/'+BRANCH,{accept:'application/vnd.github+json'});
   const j=await r.json();if(j.ref!=='refs/heads/'+BRANCH||j.object?.type!=='commit'||!validSha(j.object.sha))throw Error('Referencia de actualizacion invalida');return j.object.sha;
  }catch(e){
   if(e.status===403||e.status===429){const reset=Number(e.headers?.get('x-ratelimit-reset'))*1000;const delay=Number(e.headers?.get('retry-after'))*1000;apiResume=Math.max(Date.now()+900000,Number.isFinite(reset)?reset:0,Date.now()+(Number.isFinite(delay)?delay:0));}
   throw Error('Git: '+gitError.message+'; API: '+e.message);
  }
 }
}
async function downloadVersion(sha){
 if(!validSha(sha))throw Error('SHA invalido');
 const links=['https://codeload.github.com/'+REPO+'/zip/'+sha,'https://github.com/'+REPO+'/archive/'+sha+'.zip'];let last;
 for(const url of links){try{
  const r=await request(url,{timeout:120000,accept:'application/zip'});
  const data=Buffer.from(await r.arrayBuffer());if(data.length<22||data.readUInt32LE(0)!==0x04034b50)throw Error('La descarga no es un ZIP valido');
  return data;
 }catch(e){last=e;}}
 throw last||Error('Descarga no disponible');
}
async function portFree() { return new Promise(resolve=>{const s=net.createServer();s.once('error',()=>resolve(false));s.listen(3001,'127.0.0.1',()=>s.close(()=>resolve(true)));}); }
async function health(){try{const r=await fetch(URL+'/health',{signal:AbortSignal.timeout(4000),cache:'no-store'});return r.ok?await r.json():null;}catch{return null;}}
async function main(){
 if(process.platform!=='win32'||Number(process.versions.node.split('.')[0])<22)throw new Error('Se requiere Windows y Node.js 22 o superior.');
 const root=process.env.GG_LOCAL_ROOT, password=process.env.GG_LOCAL_DB_PASSWORD, admin=process.env.GG_LOCAL_ADMIN_PASSWORD;
 if(!root||!password||!admin)throw new Error('Abre GOLD-GAMING.bat para configurar las credenciales.');
 const cleanEnv={...process.env};for(const k of ['GG_LOCAL_DB_PASSWORD','GG_LOCAL_ADMIN_PASSWORD','DATABASE_URL','ADMIN_PASSWORD','PGPASSWORD'])delete cleanEnv[k];
 const serverEnv={...cleanEnv,DATABASE_URL:databaseUrl(password),ADMIN_PASSWORD:admin,NODE_ENV:'development',PORT:'3001'};
 const versions=path.join(root,'versiones'), backups=path.join(root,'respaldos'), pointer=path.join(root,'version.txt'), blocked=path.join(root,'revision-pendiente.txt');
 await fsp.mkdir(versions,{recursive:true});await fsp.mkdir(backups,{recursive:true});
 if(fs.existsSync(blocked))throw new Error('Hay una actualizacion fallida pendiente de revisar: '+blocked+'. No se modificara la base automaticamente.');
 if(!await portFree())throw new Error('El puerto 3001 esta ocupado. Cierra el CMD anterior con Ctrl+C y vuelve a abrir este iniciador. No se cerrara ningun proceso ajeno.');
 const pg=path.join(process.env.ProgramFiles||'C:\\Program Files','PostgreSQL','16','bin','pg_dump.exe');
 if(!fs.existsSync(pg))throw new Error('No se encontro pg_dump de PostgreSQL 16.');
 let current=fs.existsSync(pointer)?(await fsp.readFile(pointer,'utf8')).trim():null;
 if(current&&!validSha(current))throw new Error('Version local invalida.');
 let child=null, exiting=false, busy=false, pending=false, informed=null, force=false;
 async function prepare(sha){
   if(!validSha(sha))throw new Error('SHA invalido');const dest=path.join(versions,sha), marker=path.join(dest,'.gg-preparado');
   if(fs.existsSync(marker))return dest;
   const temp=await fsp.mkdtemp(path.join(versions,'temp-'));
   try {
     console.log('Descargando version aprobada '+sha.slice(0,8)+'...');
     const zip=path.join(temp,'fuente.zip');
     await fsp.writeFile(zip,await downloadVersion(sha));
     await command('powershell.exe',['-NoProfile','-NonInteractive','-Command','Expand-Archive -LiteralPath $env:GG_ZIP -DestinationPath $env:GG_UNZIP -ErrorAction Stop'],{env:{...cleanEnv,GG_ZIP:zip,GG_UNZIP:path.join(temp,'extraido')}});
     const dirs=await fsp.readdir(path.join(temp,'extraido'),{withFileTypes:true});if(dirs.length!==1||!dirs[0].isDirectory())throw new Error('ZIP inesperado');
     const src=path.join(temp,'extraido',dirs[0].name);for(const name of ['package.json','server.js','accounts.js'])if(!fs.existsSync(path.join(src,name)))throw new Error('Falta '+name);
     console.log('Instalando dependencias y verificando sintaxis...');
     const npm=fs.existsSync(path.join(src,'package-lock.json'))?'npm ci --no-audit --no-fund':'npm install --no-audit --no-fund';
     await command('cmd.exe',['/d','/c',npm],{cwd:src,env:cleanEnv});await command('cmd.exe',['/d','/c','npm run check'],{cwd:src,env:cleanEnv});
     await fsp.writeFile(path.join(src,'.gg-preparado'),sha);if(fs.existsSync(dest))throw new Error('Directorio de version incompleto: '+dest);await fsp.rename(src,dest);return dest;
   } finally {await fsp.rm(temp,{recursive:true,force:true});}
 }
 async function backup(){const file=path.join(backups,'gold_gaming_rc111-'+new Date().toISOString().replace(/[:.]/g,'-')+'.dump');console.log('Respaldando base de pruebas...');try{await command(pg,['-h','localhost','-p','5432','-U','postgres','-Fc','-f',file,'gold_gaming_rc111'],{env:{...cleanEnv,PGPASSWORD:password}});if((await fsp.stat(file)).size===0)throw new Error('Respaldo vacio');return file;}catch(e){await fsp.rm(file,{force:true});throw e;}}
 async function stop(){if(!child)return;const p=child;if(p.exitCode!==null||p.signalCode!==null){child=null;return;}await new Promise((res,rej)=>{let t=setTimeout(()=>rej(new Error('El servidor no cerro correctamente; actualizacion cancelada.')),45000);p.once('exit',()=>{clearTimeout(t);res();});p.send('stop',err=>{if(err){clearTimeout(t);rej(err);}});});child=null;}
 async function start(dir){if(!await portFree())throw new Error('Puerto ocupado');child=fork(path.join(__dirname,'servidor.cjs'),[dir],{cwd:dir,env:serverEnv,stdio:['ignore','inherit','inherit','ipc']});let p=child;for(let i=0;i<60;i++){if(p.exitCode!==null||p.signalCode!==null)throw new Error('El juego no pudo iniciar');const h=await health();if(h?.ok===true&&h?.database===true)return;await sleep(1000);}throw new Error('El servidor no paso /health');}
 async function apply(sha){const dir=await prepare(sha);if(exiting)return;await stop();const dump=await backup();await fsp.writeFile(blocked,'Version '+sha+'\nRespaldo '+dump+'\n');try{await start(dir);await fsp.writeFile(pointer,sha);await fsp.rm(blocked);current=sha;console.log('Version activa '+sha.slice(0,8)+'. Refresca el navegador: '+URL);}catch(e){await stop().catch(()=>{});throw e;}}
 let target;try{target=await latest();}catch(e){console.log('No se pudo consultar GitHub: '+e.message);target=current||BASE;}
 if(!current||target!==current){
  try{await apply(target);}catch(e){
   if(!current||fs.existsSync(blocked)||child)throw e;
   console.error('No se pudo instalar la nueva version: '+e.message+'. Iniciando la version local anterior.');
   await start(await prepare(current));console.log('Version activa '+current.slice(0,8)+'. Refresca el navegador: '+URL);
  }
 }else {await start(await prepare(current));console.log('Version activa '+current.slice(0,8)+'. Refresca el navegador: '+URL);}
 console.log('Juego disponible en '+URL+' | Actualizaciones cada 5 minutos (Git directo; API de reserva). Escribe actualizar para aplicar ahora o salir para cerrar.');
 spawn('cmd.exe',['/d','/c','start','',URL],{env:cleanEnv,stdio:'ignore',windowsHide:true}).on('error',()=>{});
 async function check(){if(busy||exiting)return;busy=true;try{const next=await latest();if(next===current){force=false;return;}const h=await health();if(!shouldUpdate(current,next,h,force)){if(informed!==next){console.log('Version nueva disponible. Cierra la pestana o escribe actualizar para reiniciar ahora.');informed=next;}return;}force=false;await apply(next);informed=null;}catch(e){console.error('Actualizacion:',e.message);if(!fs.existsSync(blocked)&&!child&&current&&!exiting){try{await start(await prepare(current));}catch(err){console.error(err.message);}}if(fs.existsSync(blocked)){exiting=true;console.error('Se requiere revisar el respaldo antes de reintentar.');process.exitCode=1;clearInterval(timer);rl.close();}}finally{busy=false;}}
 const timer=setInterval(check,CHECK_MS);const rl=readline.createInterface({input:process.stdin,output:process.stdout});
 async function quit(){if(exiting)return;exiting=true;clearInterval(timer);rl.close();while(busy)await sleep(250);try{await stop();}catch(e){console.error(e.message);process.exitCode=1;}}
 rl.on('line',line=>{const c=line.trim().toLowerCase();if(c==='actualizar'){force=true;void check();}else if(c==='salir')void quit();});process.on('SIGINT',()=>void quit());
}
module.exports={validSha,databaseUrl,shouldUpdate,parseRefAdvertisement};if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
