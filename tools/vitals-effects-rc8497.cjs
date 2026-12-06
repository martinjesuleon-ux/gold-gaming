'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),assert=require('node:assert/strict');
const M='GG_RC8497_REAL_HITS';
function rep(s,a,b){assert(s.includes(a),'Ancla no compatible: '+a.slice(0,100));return s.replace(a,()=>b);}
function all(s,a,b){assert(s.includes(a),'Ancla no compatible: '+a.slice(0,100));return s.split(a).join(b);}
function cut(s,a,b,v){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,'Bloque no compatible: '+a);return s.slice(0,i)+v+s.slice(j);}
const serverHelpers=`// GG_RC8497_REAL_HITS: server-authoritative combat and actual recovery totals.
 function vitalsMap8497(p){return p.ubaReturn?'UBA':MAPS[zoneOf(p)]?zoneOf(p):null;}
 function recovery8497(p,key,amount,now=Date.now()){
  if(!p||players.get(p.id)!==p||p.deadUntil||!Number.isFinite(amount)||amount<=0)return;
  const zone=zoneOf(p);let r=p.recovery8497;
  if(!r||r.zone!==zone)r=p.recovery8497={zone,due:now+2000,hp:0,shield:0,shieldDrain:0};
  r[key]+=amount;
 }
 function flushRecovery8497(p,now){
  const r=p.recovery8497;if(!r)return;
  if(p.deadUntil||zoneOf(p)!==r.zone){delete p.recovery8497;return;}
  if(now<r.due)return;delete p.recovery8497;
  const hp=Math.round(r.hp),shield=Math.round(r.shield),shieldDrain=Math.round(r.shieldDrain);
  if(hp||shield||shieldDrain)io.to(p.id).emit('gg8497:recovery',{id:p.id,map:vitalsMap8497(p),hp,shield,shieldDrain});
 }
 function heal(p,key,amount){const before=p?.[key],result=baseHeal8497(p,key,amount);if(Number.isFinite(before))recovery8497(p,key,p[key]-before);return result;}
 function combatHit8497(p,amount,shieldLoss=0){
  if(!p||players.get(p.id)!==p||!Number.isFinite(amount)||amount<=0)return;
  const e={id:p.id,amount:Math.max(1,Math.round(amount)),shieldLoss:Math.max(0,Number(shieldLoss)||0),tier:p.shieldFx||p.pilotBonus?.shieldFx||0,map:vitalsMap8497(p)};
  io.to(p.cloaked?p.id:zoneOf(p)).emit('gg8497:hit',e);
 }
 function applyShieldRecovery8497(p,next){
  const before=p.shield;p.shield=next;const delta=p.shield-before;
  if(delta>0)recovery8497(p,'shield',delta);else if(delta<0)recovery8497(p,'shieldDrain',-delta);
 }
 `;
function server(s){
 if(s.includes(M))return s;
 s=rep(s,'activate:activateAbility,heal,speedFactor','activate:activateAbility,heal:baseHeal8497,speedFactor');
 s=rep(s,'function damage(v,amount){if(immune(v))return;',''+serverHelpers+'function damage(v,amount,direct=false){if(immune(v))return;const before=direct?{hp:v.hp,shield:v.shield}:null;');
 s=rep(s,'v.lastHit=Date.now();return amount;}','v.lastHit=Date.now();if(before)combatHit8497(v,actualLaserDamage(before,v),Math.max(0,before.shield-v.shield));return amount;}');
 s=rep(s,"function laserDamage(p,n,amount,offset=64,weapon='laser'){if(!Number.isFinite(amount)||amount<=0)return;","function laserDamage(p,n,amount,offset=64,weapon='laser',before=null){if(!Number.isFinite(amount)||amount<=0)return;combatHit8497(n,amount,before?Math.max(0,before.shield-n.shield):0);");
 for(const [a,b] of [
  ['damage(target,u.damage);','damage(target,u.damage,true);'],
  ['damage(p,q.damage);','damage(p,q.damage,true);'],
  ['damage(v,q.damage);','damage(v,q.damage,true);'],
  ["damage(target,n.damage*(abilityActive(target,'prism',now)?.1:1));","damage(target,n.damage*(abilityActive(target,'prism',now)?.1:1),true);"],
  ['damage(p,shot.damage);','damage(p,shot.damage,true);'],
  ["laserDamage(p,n,actual);","laserDamage(p,n,actual,64,'laser',before);"],
  ["laserDamage(p,n,actual,n.type==='boss'?100:64);","laserDamage(p,n,actual,n.type==='boss'?100:64,'laser',before);"],
  ["laserDamage(p,n,actualLaserDamage(before,n),n.type==='boss'?100:64,'launcher');","laserDamage(p,n,actualLaserDamage(before,n),n.type==='boss'?100:64,'launcher',before);"],
  ["laserDamage(p,n,actualLaserDamage(before,n),n.type==='boss'?100:64,'rocket');","laserDamage(p,n,actualLaserDamage(before,n),n.type==='boss'?100:64,'rocket',before);"],
  ["laserDamage(p,n,actualLaserDamage(before,n),n.type==='boss'?100:64);","laserDamage(p,n,actualLaserDamage(before,n),n.type==='boss'?100:64,'laser',before);"],
  ["laserDamage(p,n,amount,64,'kamikaze');","laserDamage(p,n,amount,64,'kamikaze',before);"],
  ["laserDamage(p,n,applied,n.type==='boss'?100:64);","laserDamage(p,n,applied,n.type==='boss'?100:64,'laser',before);"],
  ['const before=v.hp+v.shield;Object.assign(v,mineImpact','const before=v.hp+v.shield,beforeShield=v.shield;Object.assign(v,mineImpact'],
  ['if(v.hp+v.shield<before)v.lastHit=now;','if(v.hp+v.shield<before){v.lastHit=now;combatHit8497(v,before-v.hp-v.shield,Math.max(0,beforeShield-v.shield));}'],
  ['recordTitanDamage(p,n,actualLaserDamage(before,n));n.lastHit=Date.now();','recordTitanDamage(p,n,actualLaserDamage(before,n));combatHit8497(n,actualLaserDamage(before,n),Math.max(0,before.shield-n.shield));n.lastHit=Date.now();'],
  ['p.shield=clamp(p.shield+shieldDelta(p,dt)+naturalShield161(p,now,dt),0,p.maxShield);','applyShieldRecovery8497(p,clamp(p.shield+shieldDelta(p,dt)+naturalShield161(p,now,dt),0,p.maxShield));'],
  ['p.shield=Math.min(p.maxShield,p.shield+drain);','applyShieldRecovery8497(p,Math.min(p.maxShield,p.shield+drain));'],
  ['p.shield=Math.min(p.maxShield,p.shield+drained);','applyShieldRecovery8497(p,Math.min(p.maxShield,p.shield+drained));'],
  ['for(const p of players.values()){if(p.attack)p.lastAttackModeAt=now;','for(const p of players.values()){flushRecovery8497(p,now);if(p.attack)p.lastAttackModeAt=now;'],
  ['function spawnPlayer(p){','function spawnPlayer(p){delete p.recovery8497;']
 ])s=all(s,a,b);
 return s;
}
const petHelpers=`// GG_RC8497_PET_PVP: legal active target or recent confirmed hostile pilot.
 function petPilotTarget8497(p,n,now,range=600,fromOwner=false){
  if(!p||!n||p.id===n.id||!['guard','combo-guard'].includes(p.petMode)||p.petUntil<=now||p.hp<=0||p.deadUntil||p.gate||p.gatePending||p.gateWaiting||p.adminGateVisit||p.invasionReturn||p.petVitals?.destroyed||p.cloaked||p.petTradePending||n.hp<=0||n.deadUntil||n.cloaked||!sameZone(p,n)||safeZone(p)||immune(n)||abilityActive(p,'ultimate-cloak',now)||abilityActive(n,'ultimate-cloak',now)||!canPvp(p,n))return false;
  const at=p.petAggressors?.get(n.id),active=p.attack===true&&p.target===n.id;
  return (active||Number.isFinite(at)&&now>=at&&now-at<=5000)&&distance(p,n)<=range&&distance(fromOwner?p:{x:p.petX,y:p.petY},n)<=range;
 }
 function petPilotSelect8497(p,now,fromOwner=false){
  const target=p.attack===true?players.get(p.target):null;
  if(petPilotTarget8497(p,target,now,600,fromOwner))return target;
  let best=null,d=Infinity;
  for(const id of p.petAggressors?.keys()||[]){const n=players.get(id);if(!petPilotTarget8497(p,n,now,600,fromOwner))continue;const next=distance(fromOwner?p:{x:p.petX,y:p.petY},n);if(next<d){best=n;d=next;}}
  return best;
 }
 `;
function pet(s){
 if(s.includes('GG_RC8497_PET_PVP'))return s;
 s=rep(s,'function shootPetGuard(p,now,candidates){',petHelpers+'function shootPetGuard(p,now,candidates){');
 s=all(s,"const pilotEnabled=require('./pet-test-kit-v175').testKitEnabled(p.accountId)||process.env.GG_PET_GUARD_PVP_ENABLED==='1';",'');
 s=rep(s,'pilot=pilotEnabled?selectPilotGuardTarget(p,candidates.pilotsFor(p,now),now,600,(a,b)=>canPvp(a,b)&&!immune(b)):null','pilot=petPilotSelect8497(p,now)');
 s=rep(s,'pilot&&(!npc||distance({x:p.petX,y:p.petY},pilot)<distance({x:p.petX,y:p.petY},npc))','pilot&&(p.attack&&p.target===pilot.id||!npc||distance({x:p.petX,y:p.petY},pilot)<distance({x:p.petX,y:p.petY},npc))');
 s=rep(s,'pilotGuardTarget(p,n,Date.now(),600,canPvp)','petPilotTarget8497(p,n,Date.now())');
 s=rep(s,'pilot=pilotEnabled?selectPilotGuardTarget(nearOwner,petCandidates.pilotsFor(p,now),now,600,(a,b)=>canPvp(a,b)&&!immune(b)):null','pilot=petPilotSelect8497(p,now,true)');
 s=rep(s,'pilot&&(!npc||distance(p,pilot)<distance(p,npc))','pilot&&(p.attack&&p.target===pilot.id||!npc||distance(p,pilot)<distance(p,npc))');
 s=rep(s,'combatHit8497(n,amount,before?Math.max(0,before.shield-n.shield):0);','combatHit8497(n,amount,before?Math.max(0,before.shield-n.shield):0);if(players.get(n.id)===n&&players.get(p.id)===p)recordPilotAggression(n,p,Date.now());');
 s=rep(s,'const test=p.godAllowed&&!!npcTarget;','const test=request?.test===true&&p.godAllowed&&!!npcTarget;');
 s=rep(s,'n.id!==p.id&&n.company!==p.company&&n.hp>0','n.id!==p.id&&(p.ubaReturn||n.company!==p.company||n===pilotTarget)&&n.hp>0');
 s=rep(s,'if(pilotTarget){\n    for(const n of players.values()){','if(!test&&!p.gate&&!p.adminGateVisit){\n    for(const n of players.values()){');
 s=rep(s,"if(pilotTarget)io.to(p.id).emit('notice','Kamikaze: '","if(pilotTarget||pilotsHit)io.to(p.id).emit('notice','Kamikaze: '");
 return s;
}
const clientHelpers=`// GG_RC8497_REAL_HITS: recovery totals and confirmed attacks only, never infer hits from changing ship stats.
let damageNumbers=[],ownVitals161=[];
function pushVital8497(key,sign,amount,t=performance.now()){
 if(!Number.isFinite(amount)||amount<=0)return;
 if(ownVitals161.length>=12)ownVitals161.shift();
 ownVitals161.push({key,sign,amount,born:t,lane:0});
}
function recordVitals161(){} // Snapshot deltas are not damage or repair events.
socket.on('gg8497:recovery',e=>{
 if(!joined||e?.id!==meId||e.map!=null&&state.map!=null&&e.map!==state.map)return;
 const t=performance.now();pushVital8497('hp',1,e.hp,t);pushVital8497('shield',1,e.shield,t);pushVital8497('shieldDrain',-1,e.shieldDrain,t);
});
socket.on('gg8497:hit',e=>{
 if(!joined||!e||!Number.isFinite(e.amount)||e.amount<=0||e.map!=null&&state.map!=null&&e.map!==state.map)return;
 const t=performance.now();if(e.id===meId)pushVital8497('damage',-1,e.amount,t);
 const v=entities.get('p'+e.id);if(!v||v.data.deadUntil||v.data.cloaked&&e.id!==meId)return;
 if(e.shieldLoss>0&&impact143?.add('shield',v.x,v.y,t,false,'p'+e.id))window.ggCombatAudio?.impact?.('shield',v.x,v.y,camera,e.id===meId);
 if(e.shieldLoss>0&&e.tier){if(pilotShieldImpacts.length>=64)pilotShieldImpacts.shift();pilotShieldImpacts.push({id:e.id,tier:e.tier,born:t});}
});
`;
function client(s){
 if(s.includes(M))return s;
 s=cut(s,'let damageNumbers=[],ownVitals161=[];','function drawVitals161(t){',clientHelpers);
 s=rep(s,'lanes={damage:0,hp:0,shield:0}','lanes={damage:0,hp:0,shield:0,shieldDrain:0}');
 s=rep(s,"n=lanes[v.key]++;","n=lanes[v.key==='shieldDrain'?'shield':v.key]++;");
 s=rep(s,"ctx.fillStyle=isDamage?'#ff645d':v.key==='shield'?'#69eaff':'#55f99a';","ctx.fillStyle=isDamage?'#ff645d':v.key==='shieldDrain'?'#e8c978':v.key==='shield'?'#69eaff':'#55f99a';");
 s=cut(s,'function recordPilotShieldImpacts(prev,next,t){','function drawPilotShieldImpacts(t){',"function recordPilotShieldImpacts(prev,next,t){if(prev.map!==next.map)pilotShieldImpacts.length=0;}\n");
 s=rep(s,"if((kind==='shield'||(kind==='death'&&prefix==='p'))&&impact143?.add","if(((kind==='shield'&&prefix==='n')||(kind==='death'&&prefix==='p'))&&impact143?.add");
 return s;
}
function html(s){const re=/(src=["'](?:\.\/)?game\.js)(?:\?[^"']*)?(["'])/;assert(re.test(s),'game.js no referenciado');return s.replace(re,'$1?v=8497$2');}
function install(root,apply){
 const changes=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gold8497-'));
 try{for(const mode of ['game','classic'])for(const [name,fn] of Object.entries({'server.js':s=>pet(server(s)),'public/game.js':client,'public/index.html':html})){
  const file=path.join(root,mode,name),old=fs.readFileSync(file,'utf8'),next=fn(old.replace(/\r\n/g,'\n'));if(old===next)continue;
  if(name.endsWith('.js')){const check=path.join(tmp,mode+'-'+name.replaceAll('/','-'));fs.writeFileSync(check,next);cp.execFileSync(process.execPath,['--check',check]);}changes.push({mode,name,file,old,next});
 }
 console.log('Validado: '+changes.length+' archivos en GOLD y PVP.');if(!apply||!changes.length)return;
 const backup=fs.mkdtempSync(path.join(root,'backup-vitals-8497-'));for(const c of changes){const b=path.join(backup,c.mode,c.name);fs.mkdirSync(path.dirname(b),{recursive:true});fs.copyFileSync(c.file,b);}
 const written=[];try{for(const c of changes){written.push(c);fs.writeFileSync(c.file,c.next);}}catch(e){for(const c of written)fs.copyFileSync(path.join(backup,c.mode,c.name),c.file);throw e;}
 console.log('RC84.9.7: reparacion cada 2 segundos, impactos confirmados, PET y kamikaze PvP. Respaldo: '+backup);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
if(require.main===module){const i=process.argv.indexOf('--root');install(i>=0?process.argv[i+1]:'/opt/goldgaming',process.argv.includes('--apply'));}
module.exports={server,pet,client,html,install};