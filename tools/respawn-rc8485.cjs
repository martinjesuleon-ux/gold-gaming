'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),vm=require('node:vm'),assert=require('node:assert/strict');
const MARK='GG_RESPAWN_BASE_RC8485';
const helper=" function respawnFraction(mode){return mode==='position'?.3:mode==='portal'?.2:.1;}\n function applyRespawnVitals(p,mode){\n  const ratio=respawnFraction(mode);p.respawnShieldFraction=ratio;\n  p.hp=Math.max(1,Math.round(p.maxHp*ratio));p.shield=Math.round(p.maxShield*ratio);\n  p.shieldByConfig={[p.activeConfig??0]:p.shield};\n }\n function startRespawnProtection(p,now=Date.now()){p.respawnProtectionUntil=now+5000;p.protectedUntil=p.respawnProtectionUntil;}\n function endRespawnProtection(p,now=Date.now()){if(p.respawnProtectionUntil>now){p.respawnProtectionUntil=0;p.protectedUntil=0;}}\n ";
function patch(file,s){
 if(s.includes(MARK))return s;
 function r(a,b){const at=s.indexOf(a);if(at<0||s.indexOf(a,at+a.length)>=0)throw Error('Ancla incompatible o ambigua en '+file+': '+a.slice(0,100));s=s.slice(0,at)+b+s.slice(at+a.length);}
 if(file==='server.js'){
  r("function respawnDestination(p,mode){if(mode==='base')return {zone:p.company+'-1',x:WORLD.w/2,y:WORLD.h/2};",helper+"function respawnDestination(p,mode){if(mode==='base'){const zone=p.company+'-1',b=homeBase(zone,WORLD.w,WORLD.h);return {zone,x:b?.x??WORLD.w/2,y:b?.y??WORLD.h/2};}");
  r("const pos=receipt?.destination||(mode==='position'?{x:p.x,y:p.y}:mode==='portal'?require('./respawn-v222').nearestRepairPortal(portals(p.zone,WORLD.w,WORLD.h),p.x,p.y):null);changeMap(p,zone,pos);spawnPlayer(p);if(pos){p.x=pos.x;p.y=pos.y;}p.protectedUntil=Date.now()+3000;", "const pos=receipt?.destination||respawnDestination(p,mode);changeMap(p,zone,pos);spawnPlayer(p);if(pos){p.x=pos.x;p.y=pos.y;}applyRespawnVitals(p,mode);startRespawnProtection(p);");
  r('function spawnPlayer(p){p.shieldByConfig={};','function spawnPlayer(p){p.respawnShieldFraction=1;p.respawnProtectionUntil=0;p.shieldByConfig={};');
  r('if(switching)p.shield=Math.min(p.maxShield,p.shieldByConfig[l.active]??p.maxShield);','if(switching)p.shield=Math.min(p.maxShield,p.shieldByConfig[l.active]??Math.round(p.maxShield*(p.ubaReturn?1:(p.respawnShieldFraction??1))));');
  r('p.deadUntil||Date.now()+4000','p.deadUntil||Date.now()+3000');
  const deaths=(s.match(/deadUntil=(?:Date\.now\(\)|now)\+4000/g)||[]).length;
  if(deaths<5)throw Error('No se localizaron las rutas normales de muerte');
  s=s.replace(/(deadUntil=(?:Date\.now\(\)|now))\+4000/g,'$1+3000');
  s=s.replace(/Reaparici\u00f3n en 4 segundos/g,'Reaparici\u00f3n en 3 segundos');
  r('p.companyChosen=loc.company_chosen;p.zone=loc.map;initMap(p.zone);',"p.companyChosen=loc.company_chosen;p.zone=p.company+'-1';initMap(p.zone);");
  r('spawnPlayer(p);const restoredPosition=restorePosition(p,loc,WORLD);',"spawnPlayer(p);const base=respawnDestination(p,'base');p.x=base.x;p.y=base.y;");
  r('p.zone=recovered.destination.zone;p.x=recovered.destination.x;p.y=recovered.destination.y;p.dest=null;initMap(p.zone);p.recoveredRespawnId=recovered.deathId;',"p.dest=null;applyRespawnVitals(p,recovered.response?.mode||'base');p.recoveredRespawnId=recovered.deathId;");
  r("p.protectedUntil=Date.now()+3000;console.info('RC119 session position:',p.zone,Math.round(p.x),Math.round(p.y),p.deadUntil?'death':p.recoveredRespawnId?'respawn receipt':restoredPosition?'restored':'no checkpoint');","if(!p.deadUntil)startRespawnProtection(p);console.info('RC8485 session position:',p.zone,Math.round(p.x),Math.round(p.y),p.deadUntil?'pending death':p.recoveredRespawnId?'respawn receipt at base':'company base');");
  r('if(p.attack)p.lastAttackModeAt=Date.now();if(on&&portalProtected(p))','if(p.attack)p.lastAttackModeAt=Date.now();if(on)endRespawnProtection(p);if(on&&portalProtected(p))');
  r('function immune(v){return !!v.adminGateVisit||v.godMode===true||v.ishUntil>Date.now()||portalProtected(v);}','function immune(v){return !!v.adminGateVisit||v.godMode===true||v.respawnProtectionUntil>Date.now()||v.ishUntil>Date.now()||portalProtected(v);}');
  if((s.match(/breakCloak\(p\);/g)||[]).length<5)throw Error('No se localizaron las rutas ofensivas');
  s=s.replace(/breakCloak\(p\);/g,'endRespawnProtection(p);breakCloak(p);');
 }else if(file==='public/game.js'){
  r("const names={base:'Base de tu compa\u00f1\u00eda',portal:'Portal m\u00e1s cercano',position:'Lugar de destrucci\u00f3n'};","const names={base:'Base de tu compa\u00f1\u00eda (10 % vida y escudo)',portal:'Portal m\u00e1s cercano (20 % vida y escudo)',position:'Lugar de destrucci\u00f3n (30 % vida y escudo)'};");
  r("info.textContent='Selecciona d\u00f3nde reaparecer. La base es gratuita.';","info.textContent='Selecciona d\u00f3nde reaparecer. La base es gratuita. Protecci\u00f3n durante 5 segundos o hasta activar el ataque.';");
 }else throw Error('Archivo inesperado '+file);
 return '// '+MARK+'\n'+s;
}
function verify(s){
 const begin=s.indexOf('function respawnFraction('),end=s.indexOf('function respawnDestination(',begin);
 assert(begin>=0&&end>begin);
 const start=s.indexOf('function applyLoadout(p,l){'),stop=s.indexOf('function rememberDeath(p)',start);
 assert(start>=0&&stop>start);
 const f=vm.runInNewContext(s.slice(begin,end)+'\n'+s.slice(start,stop)+'\n({applyRespawnVitals,startRespawnProtection,endRespawnProtection,applyLoadout})',{
  cpuEnabled:()=>false,applyFormation:p=>{p.maxHp=Math.round(p.unformedStats.hp);p.maxShield=Math.round(p.unformedStats.shield);p.hp=Math.min(p.hp,p.maxHp);}
 });
 const a={active:0,ship:'goliath',hp:1000,shield:2000,damage:100,speed:100,lasers:1,formation:'normal'};
 const b={...a,active:1,hp:2000,shield:5000};
 for(const [mode,ratio] of [['base',.1],['portal',.2],['position',.3]]){
  const p={maxHp:a.hp,maxShield:a.shield,hp:a.hp,shield:a.shield,activeConfig:0,v13:true};
  f.applyRespawnVitals(p,mode);assert.equal(p.hp,a.hp*ratio);assert.equal(p.shield,a.shield*ratio);
  f.applyLoadout(p,b);assert.equal(p.hp,b.hp*ratio);assert.equal(p.shield,b.shield*ratio);
  p.shield-=10;f.applyLoadout(p,a);assert.equal(p.hp,a.hp*ratio);assert.equal(p.shield,a.shield*ratio);
  f.applyLoadout(p,b);assert.equal(p.shield,b.shield*ratio-10);
  f.startRespawnProtection(p,100);assert.equal(p.protectedUntil,5100);assert.equal(p.respawnProtectionUntil,5100);
  f.endRespawnProtection(p,2000);assert.equal(p.protectedUntil,0);assert.equal(p.respawnProtectionUntil,0);
 }
 assert(!/deadUntil=(?:Date\.now\(\)|now)\+4000/.test(s));
 assert(s.includes("p.zone=p.company+'-1';initMap(p.zone)"));
 assert(s.includes('p.ubaReturn?1:'));
}
function main(){
 const root=process.env.GG_RESPAWN_ROOT||'/opt/goldgaming',apply=process.argv.includes('--apply'),plan=[];
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'gg-respawn-'));
 try{
  for(const mode of ['game','classic']){
   for(const file of ['server.js','public/game.js']){
    const full=path.join(root,mode,file),raw=fs.readFileSync(full,'utf8'),nl=raw.includes('\r\n')?'\r\n':'\n',before=raw.replace(/\r\n/g,'\n'),after=patch(file,before);
    const check=path.join(temp,mode+'-'+path.basename(file));fs.writeFileSync(check,after);cp.execFileSync(process.execPath,['--check',check],{stdio:'pipe'});
    if(file==='server.js')verify(after);
    if(before!==after)plan.push({mode,file,full,data:after.replace(/\n/g,nl)});
   }
   const file='public/index.html',full=path.join(root,mode,file);
   if(fs.existsSync(full)){const before=fs.readFileSync(full,'utf8'),data=before.replace(/(\bgame\.js)(\?[^"'<> ]*)?(?=["'])/g,'$1?v=respawn-rc8485');if(before!==data)plan.push({mode,file,full,data});}
   console.log(mode+': muerte 3 s, base inicial, 10/20/30 %, C1/C2 y 5 s de proteccion: OK');
  }
  console.log('Validacion correcta: '+plan.length+' archivos.');
  if(!apply||!plan.length)return;
  const backup=fs.mkdtempSync(path.join(root,'backup-respawn-rc8485-'));fs.chmodSync(backup,0o700);
  for(const x of plan){const dest=path.join(backup,x.mode,x.file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(x.full,dest);}
  try{for(const x of plan)fs.writeFileSync(x.full,x.data);}catch(e){for(const x of plan)fs.copyFileSync(path.join(backup,x.mode,x.file),x.full);throw e;}
  console.log('REAPARICION RC84.8.5 INSTALADA EN GOLD Y PVP. Respaldo: '+backup);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
if(require.main===module)main();
module.exports={patch,verify};
