'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),Module=require('node:module');
const ROOT=process.env.GG_PVP_ROOT||'/opt/goldgaming',OWNER='14733365-e185-4d81-90a8-b3c95baf0af7';
const MARK='GG_PVP_READY_RC8482';
function runtime(){
 const crypto=require('node:crypto'),catalog=require('./data/catalog-v13.json'),{configurations}=require('./equipment-v13'),{SKILLS}=require('./pilot-v19');
 const allowed={lasers:'lasers',shields:'shields',engines:'engines',launchers:'launchers',cpus:'cpus',robots:'robots'};
 function check(x,msg){if(!x)throw Error(msg);}
 function validItem(x){
  if(x.category==='drones')return ['iris','flax','apis','zeus'].includes(x.code)&&Number.isInteger(x.level)&&x.level>=1&&x.level<=16;
  if(x.category==='drone-designs')return ['Havoc','Hercules','Spartan'].includes(x.code)&&x.level===1;
  return Object.hasOwn(allowed,x.category)&&catalog[allowed[x.category]]?.some(i=>i.id===x.code)&&!(x.category==='lasers'&&x.code==='LF-P01')&&Number.isInteger(x.level)&&x.level>=1&&(x.level<=16||x.level===20&&['LF-4','SG3N-B03'].includes(x.code));
 }
 function normalize(config){return Array.isArray(config)?{ship:config,drones:[]}:{ship:config?.ship||[],drones:config?.drones||[]};}
 function validateTree(p){
  check(Number.isInteger(p.points)&&p.points>=0&&p.points<=50&&p.skills&&typeof p.skills==='object'&&!Array.isArray(p.skills),'Arbol de investigacion invalido');
  let used=0;for(const [id,n] of Object.entries(p.skills)){const def=SKILLS.find(x=>x.id===id);check(def&&Number.isInteger(n)&&n>=0&&n<=def.max,'Habilidad no compatible: '+id);used+=n;}
  check(used<=p.points,'Puntos de investigacion insuficientes');
  for(const def of SKILLS)if(p.skills[def.id]>0&&def.requires){const parent=SKILLS.find(x=>x.id===def.requires);check(p.skills[def.requires]>=parent.max,'Requisito de habilidad incompleto: '+def.id);}
 }
 function plan(t,inventory){
  validateTree(t.pilot);
  const existing=inventory.map(x=>({...x})), used=new Set(), mapping=new Map(), inserts=[],designs=[];
  const byId=new Map(t.items.map(x=>[x.id,x]));
  const take=id=>{
   if(mapping.has(id))return mapping.get(id);
   const ref=byId.get(id);check(ref&&validItem(ref),'Equipo no permitido o desconocido: '+(ref?.code||id));
   let row=existing.find(x=>!used.has(x.id)&&x.category===ref.category&&x.code===ref.code&&Number(x.level)===ref.level);
   if(!row&&ref.category==='drones')row=existing.find(x=>!used.has(x.id)&&x.category===ref.category&&x.code===ref.code);
   if(!row){
    row={id:crypto.randomUUID(),category:ref.category,code:ref.code,level:ref.level,points:0,designId:null,designId2:null};
    // Ordinary legal equipment missing from starter inventory can be added.
    // Do not multiply unique drone types or exceed the normal fleet limit.
    if(ref.category==='drones'){
     check(!['apis','zeus'].includes(ref.code)||!existing.some(x=>x.category==='drones'&&x.code===ref.code),'VANT unico no disponible');
     check(existing.filter(x=>x.category==='drones').length<10,'No se puede agregar un VANT adicional');
    }
    inserts.push(row);existing.push(row);
   }
   used.add(row.id);mapping.set(id,row.id);return row.id;
  };
  const ownedShip=id=>id==='phoenix'||existing.some(x=>x.category==='ships'&&x.code===id);
  const ship=catalog.ships.some(x=>x.id===t.ship)&&ownedShip(t.ship)?t.ship:'goliath';
  check(catalog.ships.some(x=>x.id===ship),'Nave base no disponible');
  const design=t.design&&catalog.designs.some(x=>x.id===t.design&&x.ship===ship)&&existing.some(x=>x.category==='ship-designs'&&x.code===t.design)?t.design:null;
  const configs=t.configs.map(raw=>{const cfg=normalize(raw);return {ship:cfg.ship.map(take),drones:cfg.drones.map(d=>({id:take(d.id),items:d.items.map(take)}))};});
  for(const ref of t.items.filter(x=>x.category==='drones'&&mapping.has(x.id))){
   const a=ref.designId?take(ref.designId):null,b=ref.designId2?take(ref.designId2):null;
   const points=Math.max(0,Math.min(3100,Number(ref.points)||0)),id=mapping.get(ref.id);designs.push({id,a,b,points});
   const x=existing.find(x=>x.id===id);x.points=points;x.designId=a;x.designId2=b;
  }
  const all=new Map(existing.map(x=>[x.id,{...x,instanceId:x.id,design:existing.find(y=>y.id===x.designId)?.code||null,design2:existing.find(y=>y.id===x.designId2)?.code||null}]));
  const stats=configurations(ship,configs,all);
  check(stats.length===2&&stats.every(s=>s.hp>0)&&stats.some(s=>s.lasers>0),'La referencia no tiene una configuracion lista para combate');
  const formation=t.formation&&existing.some(x=>x.category==='formations'&&x.code===t.formation)?t.formation:'normal';
  return {ship,design,active:t.active===1?1:0,configs,inserts,designs,formation,stats,pilot:t.pilot};
 }
 async function inventory(c,id){return (await c.query('SELECT instance_id AS id,category,code,level,drone_points AS points,drone_design AS "designId",drone_design_config2 AS "designId2" FROM gg_v13_inventory WHERE account_id=$1',[id])).rows;}
 async function apply(c,id,t=require('./pvp-starter-template.json')){
  const p=plan(t,await inventory(c,id));
  for(const x of p.inserts)await c.query('INSERT INTO gg_v13_inventory(account_id,instance_id,category,code,level) VALUES($1,$2,$3,$4,$5)',[id,x.id,x.category,x.code,x.level]);
  // Clear references first so swapping designs cannot violate the unique indexes.
  await c.query("UPDATE gg_v13_inventory SET drone_design=NULL,drone_design_config2=NULL WHERE account_id=$1 AND category='drones'",[id]);
  for(const d of p.designs)await c.query("UPDATE gg_v13_inventory SET drone_design=$3,drone_design_config2=$4,drone_points=$5 WHERE account_id=$1 AND instance_id=$2 AND category='drones'",[id,d.id,d.a,d.b,d.points]);
  await c.query('UPDATE gg_v13_hangar SET ship=$2,design=$3,configs=$4,active=$5,switched_ms=0 WHERE account_id=$1',[id,p.ship,p.design,JSON.stringify(p.configs),p.active]);
  await c.query('INSERT INTO gg_v19_pilot(account_id,points,skills) VALUES($1,$2,$3) ON CONFLICT(account_id) DO UPDATE SET points=EXCLUDED.points,skills=EXCLUDED.skills',[id,p.pilot.points,JSON.stringify(p.pilot.skills)]);
  await c.query('INSERT INTO gg_v19_formations(account_id,active,ready_at) VALUES($1,$2,0) ON CONFLICT(account_id) DO UPDATE SET active=EXCLUDED.active,ready_at=0',[id,p.formation]);
  return p;
 }
 function untouched(h){
  return h.ship==='goliath'&&!h.design&&h.points===0&&Object.keys(h.skills||{}).length===0&&Array.isArray(h.configs)&&h.configs.length===2&&h.configs.every(x=>{const c=normalize(x);return c.ship.length===0&&c.drones.every(d=>d.items.length===0);});
 }
 module.exports={plan,apply,inventory,untouched};
}
const generated="'use strict';\n// "+MARK+"\n("+runtime.toString()+")();\n";
function compile(file,code){const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(code,file);return m.exports;}
function patch(code){
 if(code.includes(MARK))return code;
 const a='if(classic.enabled){await classic.provision(c,id);return ship;}';
 if(code.split(a).length!==2)throw Error('Version de inicializacion PVP incompatible');
 return code.replace(a,"if(classic.enabled){await classic.provision(c,id);await require('./pvp-starter-rc8482').apply(c,id);return ship;} // "+MARK);
}
function database(service,dir){
 const pid=Number(cp.execFileSync('systemctl',['show','-p','MainPID','--value',service],{encoding:'utf8'}).trim());
 if(!Number.isInteger(pid)||pid<2)throw Error('Servicio no activo: '+service);
 const raw=fs.readFileSync('/proc/'+pid+'/environ','utf8').split('\0');
 const entry=raw.find(x=>x.startsWith('DATABASE_URL='));
 if(!entry)throw Error('DATABASE_URL no disponible en '+service+'; no se modifico nada');
 const url=entry.slice('DATABASE_URL='.length);
 const {Pool}=require(path.join(dir,'node_modules','pg'));
 return {url,env:raw,pool:new Pool({connectionString:url,max:2,connectionTimeoutMillis:10000,statement_timeout:20000})};
}
async function template(c,rt){
 const h=(await c.query('SELECT ship,design,configs,active FROM gg_v13_hangar WHERE account_id=$1',[OWNER])).rows[0];
 if(!h||!Array.isArray(h.configs)||h.configs.length!==2)throw Error('No se encontro el hangar de la cuenta propietaria GOLD');
 const raw=await rt.inventory(c,OWNER),byId=new Map(raw.map(x=>[x.id,x])),refs=new Map(),items=[];
 function take(id){
  if(!id)return null;
  if(refs.has(id))return refs.get(id);
  const x=byId.get(id);if(!x)throw Error('Referencia de equipo GOLD ausente');
  const key='i'+items.length;refs.set(id,key);
  const row={id:key,category:x.category,code:x.code,level:Number(x.level),points:Number(x.points)||0};items.push(row);
  if(x.category==='drones'){row.designId=take(x.designId);row.designId2=take(x.designId2);}
  return key;
 }
 const configs=h.configs.map(v=>{const cfg=Array.isArray(v)?{ship:v,drones:[]}:v;return {ship:cfg.ship.map(take),drones:(cfg.drones||[]).map(d=>({id:take(d.id),items:d.items.map(take)}))};});
 const pilot=(await c.query('SELECT points,skills FROM gg_v19_pilot WHERE account_id=$1',[OWNER])).rows[0]||{points:0,skills:{}};
 const formation=(await c.query('SELECT active FROM gg_v19_formations WHERE account_id=$1',[OWNER])).rows[0]?.active||'normal';
 return {version:1,ship:h.ship,design:h.design,active:h.active,configs,items,pilot,formation};
}
async function main(){
 const game=path.join(ROOT,'game'),classic=path.join(ROOT,'classic'),file=path.join(classic,'inventory-v13.js'),mod=path.join(classic,'pvp-starter-rc8482.js'),preset=path.join(classic,'pvp-starter-template.json'),applying=process.argv.includes('--apply');
 const old=fs.readFileSync(file,'utf8'),next=patch(old),rt=compile(mod,generated);
 const g=database('goldgaming.service',game),p=database('goldgaming-classic.service',classic);
 let gc,pc,backup,changed=false,committed=false;
 try{
  gc=await g.pool.connect();pc=await p.pool.connect();
  const identify=async c=>(await c.query("SELECT current_database() AS db,current_schema() AS schema,inet_server_addr()::text AS host,inet_server_port() AS port")).rows[0];
  const ga=await identify(gc),pa=await identify(pc);
  if(JSON.stringify(ga)===JSON.stringify(pa))throw Error('GOLD y PVP no son bases separadas; operacion detenida');
  await gc.query('BEGIN READ ONLY');
  const t=await template(gc,rt);
  await gc.query('COMMIT');
  // Exercise the actual PVP provisioning in a rolled-back transaction using a
  // synthetic account. No player account or login is created permanently.
  await pc.query('BEGIN');
  const mock=crypto.randomUUID(),tag='preset_'+mock.slice(0,8);
  await pc.query('INSERT INTO accounts(id,username,email,password_hash) VALUES($1,$2,$3,$4)',[mock,tag,tag+'@example.invalid','disabled-preset-test']);
  await pc.query('INSERT INTO player_progress(account_id,ship,credits,uridium) VALUES($1,$2,$3,$4)',[mock,'goliath',1000000000,1000000000]);
  await pc.query('INSERT INTO gg_v13_hangar(account_id,ship) VALUES($1,$2)',[mock,'goliath']);
  await pc.query('INSERT INTO gg_v14_location(account_id,company,map,company_chosen) VALUES($1,1,$2,true)',[mock,'1-1']);
  for(const entry of p.env){const i=entry.indexOf('=');if(i>0&&/^(GG_|CLASSIC_|PVP_|NODE_ENV$)/.test(entry.slice(0,i)))process.env[entry.slice(0,i)]=entry.slice(i+1);}
  const provision=require(path.join(classic,'classic-pvp.js'));
  if(typeof provision.provision!=='function')throw Error('Modulo PVP no compatible');
  await provision.provision(pc,mock);
  const trial=await rt.apply(pc,mock,t);
  await pc.query('ROLLBACK');
  console.log('Referencia GOLD validada en inventario PVP real: '+trial.ship+'; C1 '+trial.stats[0].lasers+' lasers, C2 '+trial.stats[1].lasers+' lasers; investigacion '+t.pilot.points+' puntos ('+Object.values(t.pilot.skills).reduce((a,b)=>a+b,0)+' usados).');
  console.log('Configuracion inicial '+(trial.active+1)+'; diseno de nave '+(trial.design||'normal')+'; formacion '+trial.formation+'.');
  if(!applying){console.log('Diagnostico correcto; no se guardaron cambios.');return;}
  // Explicitly requested: apply to every existing initialized PVP account.
  await pc.query('BEGIN');
  const candidates=(await pc.query("SELECT account_id FROM gg_v13_hangar ORDER BY account_id")).rows;
  backup=fs.mkdtempSync(path.join(ROOT,'backup-pvp-starter-'));
  fs.chmodSync(backup,0o700);
  const snapshots=[];
  let count=0;
  for(const row of candidates){
   const id=row.account_id;
   await pc.query('SELECT account_id FROM player_progress WHERE account_id=$1 FOR UPDATE',[id]);
   const hangar=(await pc.query('SELECT ship,design,configs,active,switched_ms FROM gg_v13_hangar WHERE account_id=$1',[id])).rows[0];
   const pilot=(await pc.query('SELECT points,skills,resets FROM gg_v19_pilot WHERE account_id=$1',[id])).rows[0]||null;
   const formation=(await pc.query('SELECT active,ready_at FROM gg_v19_formations WHERE account_id=$1',[id])).rows[0]||null;
   const droneRows=(await rt.inventory(pc,id)).filter(x=>x.category==='drones');
   const result=await rt.apply(pc,id,t);
   snapshots.push({accountId:id,hangar,pilot,formation,drones:droneRows,added:result.inserts.map(x=>x.id)});
   count++;
  }
  fs.writeFileSync(path.join(backup,'previous-pvp-loadouts.json'),JSON.stringify(snapshots,null,2)+'\n',{mode:0o600});
  // Syntax check before installing.
  for(const f of [file,mod,preset])if(fs.existsSync(f))fs.copyFileSync(f,path.join(backup,path.basename(f)));
  const tmp=path.join(backup,'check.js');fs.writeFileSync(tmp,next);cp.execFileSync(process.execPath,['--check',tmp],{stdio:'pipe'});fs.writeFileSync(tmp,generated);cp.execFileSync(process.execPath,['--check',tmp],{stdio:'pipe'});
  changed=true;
  fs.writeFileSync(mod,generated);fs.writeFileSync(preset,JSON.stringify(t,null,2)+'\n',{mode:0o644});fs.writeFileSync(file,next);
  const stat=fs.statSync(file);for(const f of [mod,preset]){fs.chmodSync(f,stat.mode&0o777);if(process.getuid?.()===0)fs.chownSync(f,stat.uid,stat.gid);}
  await pc.query('COMMIT');committed=true;
  console.log('PVP LISTO PARA COMBATIR RC84.8.2. Cuentas PVP existentes actualizadas: '+count+'. Nuevas cuentas: plantilla automatica. Respaldo: '+backup);
 }catch(e){
  if(pc)await pc.query('ROLLBACK').catch(()=>{});
  if(changed&&!committed)for(const f of [file,mod,preset]){const b=path.join(backup,path.basename(f));if(fs.existsSync(b))fs.copyFileSync(b,f);else if(fs.existsSync(f))fs.unlinkSync(f);}
  throw e;
 }finally{gc?.release();pc?.release();await Promise.allSettled([g.pool.end(),p.pool.end()]);}
}
if(require.main===module)main().catch(e=>{console.error('PVP no instalado: '+(e.code?'Error '+e.code:e.message));process.exitCode=1;});
module.exports={generated,patch,compile};
