'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),assert=require('node:assert/strict');
const ROOT=process.env.GG_ROOT||'/opt/goldgaming',MARK='GG_OWNER_ABILITIES_RC8488';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const nameArg=process.argv.indexOf('--owner'),goldArg=process.argv.indexOf('--gold-id');
const ownerName=nameArg<0?'PRUEBA':process.argv[nameArg+1],ownerGold=goldArg<0?'GOLD00':process.argv[goldArg+1];
function patchServer(s,id){assert(UUID.test(id),'Identidad no valida');const re=/godAllowed:\s*a\.id\s*===\s*['"][0-9a-f-]{36}['"]/ig;const matches=s.match(re)||[];assert.equal(matches.length,1,'Asignacion de propietario no compatible');return s.replace(re,'godAllowed:a.id==='+JSON.stringify(id));}
function patchInventory(s,id){assert(UUID.test(id));const re=/if\(test&&id===\s*(?:require\(['"]\.\/pet-test-kit-v175['"]\)\.TEST_ACCOUNT|['"][0-9a-f-]{36}['"])\)/g;assert.equal((s.match(re)||[]).length,1,'Validacion Kamikaze no compatible');return s.replace(re,'if(test&&id==='+JSON.stringify(id)+')');}
function patchClient(s){if(s.includes(MARK))return s;const anchor='function updateHud(p){';assert.equal(s.split(anchor).length,2,'HUD no compatible');assert(s.includes('gg15Pilot'),'Estado autenticado del piloto no disponible');return s.replace(anchor,`// ${MARK}
function ownerAbilities8488(p){const mount=document.getElementById('gg-user-stats');if(!mount)return;let b=document.getElementById('gg8488-owner-abilities');if(!p?.godAllowed){if(b)b.remove();return;}if(!b){b=document.createElement('button');b.type='button';b.id='gg8488-owner-abilities';b.textContent='HABILIDADES';b.title='Habilidades exclusivas del administrador';b.style.cssText='grid-column:1/-1;color:#eac66d;border:1px solid #8e713c;background:#182130;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer';b.onclick=()=>{if(window.gg15Pilot?.()?.godAllowed)window.gg13Open?.('Habilidades');};mount.append(b);}}
function updateHud(p){ownerAbilities8488(p);`);}
function patchMenu(s){if(s.includes(MARK))return s;assert(s.includes('admin-kami'),'Menu de habilidades existente no localizado');return '// '+MARK+'\n'+s.replace("['admin-kami','Kamikaze de prueba']","['admin-kami','Kamikaze administrador (10 millones)']");}
function goldNumber(v){return v==null?null:String(v).replace(/^GOLD/i,'').replace(/^0+(?=\d)/,'');}
async function identify(c,name){const a=(await c.query('SELECT id,username,email,password_hash FROM accounts WHERE lower(username)=lower($1)',[name])).rows;assert.equal(a.length,1,'No se encontro una cuenta unica con ese nombre');assert(UUID.test(a[0].id),'Identidad de cuenta incompatible');const cols=(await c.query("SELECT table_name,array_agg(column_name) AS columns FROM information_schema.columns WHERE table_schema=current_schema() AND column_name IN ('gold_number','account_id','id') GROUP BY table_name HAVING bool_or(column_name='gold_number')")).rows;const quote=x=>'"'+String(x).replaceAll('"','""')+'"';const numbers=new Set();for(const r of cols){const key=r.table_name==='accounts'&&r.columns.includes('id')?'id':r.columns.includes('account_id')?'account_id':null;if(!key)continue;const row=(await c.query('SELECT gold_number::text AS n FROM '+quote(r.table_name)+' WHERE '+quote(key)+'=$1',[a[0].id])).rows[0];if(row?.n!=null)numbers.add(goldNumber(row.n));}return {...a[0],numbers};}
async function identifyGold(c,goldId){const target=goldNumber(goldId),cols=(await c.query("SELECT table_name,array_agg(column_name) AS columns FROM information_schema.columns WHERE table_schema=current_schema() AND column_name IN ('gold_number','account_id','id') GROUP BY table_name HAVING bool_or(column_name='gold_number')")).rows;const quote=x=>'"'+String(x).replaceAll('"','""')+'"';const ids=new Set();for(const r of cols){const key=r.table_name==='accounts'&&r.columns.includes('id')?'id':r.columns.includes('account_id')?'account_id':null;if(!key)continue;const rows=(await c.query('SELECT '+quote(key)+'::text AS id FROM '+quote(r.table_name)+" WHERE gold_number IS NOT NULL AND regexp_replace(gold_number::text,'^GOLD','','i') ~ '^[0-9]+$' AND ltrim(regexp_replace(gold_number::text,'^GOLD','','i'),'0')=ltrim($1,'0') LIMIT 3",[target])).rows;for(const row of rows)if(UUID.test(row.id))ids.add(row.id);}assert.equal(ids.size,1,'El ID indicado no identifica una cuenta unica (coincidencias: '+ids.size+')');const id=[...ids][0],rows=(await c.query('SELECT id,username FROM accounts WHERE id=$1',[id])).rows;assert.equal(rows.length,1,'El identificador GOLD no tiene una cuenta asociada');return {...rows[0],numbers:new Set([target])};}
function verify(g,p,goldId){const target=goldNumber(goldId);assert(g.numbers.size===1&&g.numbers.has(target),'El identificador GOLD no coincide con la cuenta propietaria; no se realizaron cambios');const mail=x=>String(x||'').trim().toLowerCase();const sameEmail=!!mail(g.email)&&mail(g.email)===mail(p.email);const sameAuth=!!g.password_hash&&g.password_hash===p.password_hash;const sameId=g.id===p.id;const sameGold=p.numbers.size===1&&p.numbers.has(target);assert(sameId||(sameEmail&&(sameAuth||sameGold)),'No se pudo verificar que la cuenta PVP pertenece al mismo propietario. No se realizaron cambios.');return {game:g.id,classic:p.id};}
function database(service,dir){
 const pid=Number(cp.execFileSync('systemctl',['show','-p','MainPID','--value',service],{encoding:'utf8'}).trim());
 if(!Number.isInteger(pid)||pid<2)throw Error('Servicio no activo: '+service);
 const actual=Object.fromEntries(fs.readFileSync('/proc/'+pid+'/environ','utf8').split('\0').filter(x=>x.includes('=')).map(x=>{const i=x.indexOf('=');return [x.slice(0,i),x.slice(i+1)];}));
 const cwd=fs.realpathSync('/proc/'+pid+'/cwd'),args=fs.readFileSync('/proc/'+pid+'/cmdline','utf8').split('\0');
 const candidates=[...args.filter(a=>/^--env-file(?:-if-exists)?=/.test(a)).map(a=>path.resolve(cwd,a.slice(a.indexOf('=')+1))),path.join(cwd,'.env'),path.join(dir,'.env'),path.join(dir,'.env.vps')];
 for(const f of new Set(candidates))if(fs.existsSync(f)&&fs.statSync(f).isFile())for(const [k,v] of Object.entries(require('node:util').parseEnv(fs.readFileSync(f,'utf8'))))if(actual[k]===undefined)actual[k]=v;
 if(!actual.DATABASE_URL)throw Error('DATABASE_URL no disponible en '+service);
 const uid=Number(fs.readFileSync('/proc/'+pid+'/status','utf8').match(/^Uid:\s+(\d+)/m)?.[1]);
 if(!Number.isInteger(uid))throw Error('No se pudo identificar usuario de '+service);
 const username=cp.execFileSync('getent',['passwd',String(uid)],{encoding:'utf8'}).split(':')[0];
 const env=Object.entries(actual).map(([k,v])=>k+'='+v);
 const worker=String.raw`const {Client}=require(process.argv[1]),readline=require('node:readline');let client;
 const io=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
 (async()=>{for await(const line of io){let r;try{r=JSON.parse(line);let value;if(r.op==='connect'){client=new Client(r.config);await client.connect();value={};}else if(r.op==='query'){const x=await client.query(r.sql,r.params);value={rows:x.rows,rowCount:x.rowCount};}else if(r.op==='end'){await client?.end();value={};}process.stdout.write(JSON.stringify({id:r.id,ok:true,value})+'\n');if(r.op==='end')break;}catch(e){process.stdout.write(JSON.stringify({id:r?.id,ok:false,code:e.code||'WORKER',message:e.code?'Consulta rechazada':'Error del cliente PostgreSQL'})+'\n');}}})().catch(()=>{process.exitCode=1;});`;
 const children=new Set();
 function start(user,config,asAdmin=false){
  const childEnv={...process.env};
  for(const k of Object.keys(childEnv))if(k.startsWith('PG')||k==='DATABASE_URL')delete childEnv[k];
  if(!asAdmin)for(const [k,v] of Object.entries(actual))if(k.startsWith('PG')||k==='DATABASE_URL')childEnv[k]=v;
  const argv=['-e',worker,path.join(dir,'node_modules','pg')];
  const child=cp.spawn(user==='root'?process.execPath:'runuser',user==='root'?argv:['-u',user,'--',process.execPath,...argv],{env:childEnv,stdio:['pipe','pipe','ignore']});
  children.add(child);let seq=0,buf='',closed=false;const pending=new Map();
  const fail=e=>{closed=true;for(const x of pending.values())x.reject(e);pending.clear();};
  child.stdin.on('error',fail);child.stdout.setEncoding('utf8');child.on('error',fail);child.on('exit',()=>{children.delete(child);fail(Error('Conexion de servicio terminada: '+service));});
  child.stdout.on('data',chunk=>{buf+=chunk.toString('utf8');let at;while((at=buf.indexOf('\n'))>=0){const line=buf.slice(0,at);buf=buf.slice(at+1);let r;try{r=JSON.parse(line);}catch{continue;}const x=pending.get(r.id);if(!x)continue;pending.delete(r.id);if(r.ok)x.resolve(r.value);else{x.reject(Object.assign(Error(r.message),{code:r.code}));}}});
  function rpc(op,extra={}){return new Promise((resolve,reject)=>{if(closed)return reject(Error('Conexion cerrada: '+service));const id=++seq;pending.set(id,{resolve,reject});child.stdin.write(JSON.stringify({id,op,...extra})+'\n',error=>{if(error){pending.delete(id);reject(error);}});});}
  return {connect:()=>rpc('connect',{config}),query:(sql,params=[])=>rpc('query',{sql,params}),release(){},async end(){try{if(!closed)await rpc('end');}catch{}finally{child.stdin.end();if(!closed)child.kill();}}};
 }
 const pool={async connect(){
   const config={connectionString:actual.DATABASE_URL,connectionTimeoutMillis:10000,statement_timeout:20000};
   let db=start(username,config);
   try{await db.connect();console.log(service+': conexion con identidad del servicio OK');return db;}
   catch(e){await db.end();if(!['28000','28P01'].includes(e.code))throw Error(service+': '+(e.code||e.message));
    let u;try{u=new URL(actual.DATABASE_URL);}catch{throw Error(service+': autenticacion no disponible');}
    const host=u.searchParams.get('host')||u.hostname||actual.PGHOST||'localhost';
    if(!['localhost','127.0.0.1','::1','[::1]'].includes(host)&&!host.startsWith('/'))throw Error(service+': autenticacion remota no disponible');
    const name=decodeURIComponent(u.pathname.replace(/^\//,''))||actual.PGDATABASE;
    if(!name||! /^[A-Za-z0-9_.-]+$/.test(name))throw Error(service+': nombre de base no compatible');
    const socket=host.startsWith('/')?host:'/var/run/postgresql';
    // Local VPS administrator uses the normal PostgreSQL OS account over the
    // Unix socket, without changing pg_hba.conf, passwords, or network access.
    db=start('postgres',{host:socket,port:Number(u.port||u.searchParams.get('port')||actual.PGPORT||5432),database:name,user:'postgres',connectionTimeoutMillis:10000,statement_timeout:20000},true);
    try{await db.connect();console.log(service+': conexion PostgreSQL local autorizada OK');return db;}catch(err){await db.end();throw Error(service+': '+(err.code||err.message));}
   }
  },async end(){for(const child of children){child.stdin.end();child.kill();}}};
 return {url:actual.DATABASE_URL,env,pool};
}

async function main(){
 const pos=process.argv.indexOf('--pvp-id'),id=pos<0?null:process.argv[pos+1];
 assert(typeof id==='string'&&/^GOLD\d{2,18}$/i.test(id),'Indica el ID exacto de tu piloto en PVP con --pvp-id GOLDxx');
 const p=database('goldgaming-classic.service',path.join(ROOT,'classic'));let db,ids;
 try{db=await p.pool.connect();await db.query('BEGIN READ ONLY');const owner=await identifyGold(db,id);ids={classic:owner.id};await db.query('COMMIT');console.log('PVP: identidad propietaria confirmada por '+id+' (cuenta '+owner.username+')');}
 finally{await db?.end();await p.pool.end();} const plans=[];for(const mode of Object.keys(ids))for(const [file,fn] of [['server.js',s=>patchServer(s,ids[mode])],['inventory-v13.js',s=>patchInventory(s,ids[mode])],['public/game.js',patchClient],['public/gold-v13.js',patchMenu]]){const target=path.join(ROOT,mode,file),before=fs.readFileSync(target,'utf8');let after;try{after=fn(before.replace(/\r\n/g,'\n'));}catch(e){throw Error(mode+'/'+file+': '+e.message);}if(before!==after)plans.push({mode,file,target,before,after,permissions:fs.statSync(target).mode});}const temp=fs.mkdtempSync(path.join(os.tmpdir(),'gg-owner-abilities-'));for(let i=0;i<plans.length;i++){const f=path.join(temp,i+'.js');fs.writeFileSync(f,plans[i].after);cp.execFileSync(process.execPath,['--check',f],{stdio:'inherit'});}console.log('Validado '+Object.keys(ids).join(' y ')+': '+plans.length+' archivos');if(!process.argv.includes('--apply'))return;if(!plans.length){console.log('Actualizacion ya instalada');return;}const backup=fs.mkdtempSync(path.join(ROOT,'backup-owner-abilities-rc8488-'));for(const p of plans){const b=path.join(backup,p.mode,p.file);fs.mkdirSync(path.dirname(b),{recursive:true});fs.copyFileSync(p.target,b);assert.equal(fs.readFileSync(p.target,'utf8'),p.before,'El archivo cambio durante la validacion');}try{for(const p of plans)fs.writeFileSync(p.target,p.after,{mode:p.permissions});}catch(err){for(const p of plans)fs.copyFileSync(path.join(backup,p.mode,p.file),p.target);throw err;}console.log('RC8488 PVP V3 HABILIDADES EXCLUSIVAS RESTAURADAS en '+Object.keys(ids).join(' y ')+'. Respaldo: '+backup);}
module.exports={patchServer,patchInventory,patchClient,patchMenu,verify,goldNumber,identifyGold};if(require.main===module)main().catch(e=>{console.error('No instalado: '+(e.code==='ERR_ASSERTION'?e.message:e.code||e.message));process.exitCode=1;});

