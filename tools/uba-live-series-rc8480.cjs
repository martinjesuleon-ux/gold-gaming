'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const MARK='GG_UBA_LIVE_SERIES_20261205';
function replace(src,old,next,label){
 const i=src.indexOf(old);
 if(i<0||src.indexOf(old,i+old.length)>=0)throw Error('Ancla no compatible o ambigua: '+label);
 return src.slice(0,i)+next+src.slice(i+old.length);
}
function patch(file,s){
 if(s.includes(MARK))return s;
 const r=(a,b)=>{s=replace(s,a,b,file+' / '+a.slice(0,100));};
 if(file==='uba-v126.js'){
  r('nextAcceptMs:30000,countdownMs:20000','nextAcceptMs:30000,betweenMs:3500,resultMs:4000,countdownMs:20000');
  r("else if(m.phase==='countdown'){m.phase='fight';m.until=now+RULES.roundMs;}","else if(m.phase==='between'){m.phase='countdown';m.until=now+RULES.countdownMs;}\\n else if(m.phase==='countdown'){m.phase='fight';m.until=now+RULES.roundMs;}".replace('\\n','\n'));
  r("if(m.score.includes(RULES.wins)||m.round>=RULES.maxRounds){\n  m.phase='finished';m.winner=m.score[0]===m.score[1]?null:m.players[m.score[0]>m.score[1]?0:1];m.until=0;\n }else{m.round++;m.phase='offer';m.accepted=[];m.until=now+RULES.nextAcceptMs;}return m;",
    "m.roundWinner=winner;\n if(m.score.includes(RULES.wins)){\n  m.phase='finished';m.winner=winner;m.until=0;m.resultUntil=now+RULES.resultMs;\n }else{if(winner!==null)m.round++;m.phase='between';m.until=now+RULES.betweenMs;}return m;");
  r("['fight','offer','countdown'].includes(m.phase)","['fight','offer','countdown','between'].includes(m.phase)");
 }else if(file==='server.js'){
  r("function enterUBA(m){","function ubaPreparing(p){return !!p?.ubaReturn&&ubaLobby.get(p.id)?.phase==='countdown'&&p.hp>0;}\n function enterUBA(m){");
  r("if(pilots.some(p=>!ubaEligible(p)||!p.ubaReturn&&(!MAPS[p.zone]||!baseSafeZone(p)||p.attack)))","if(pilots.some(p=>!p||(!p.ubaReturn&&(!ubaEligible(p)||!MAPS[p.zone]||!baseSafeZone(p)||p.attack))))");
  r("const arena=createArena(m,pilots,Date.now());","const arena=createArena(m,pilots.map(p=>({...p,damage:Math.max(1,p.damage)})),Date.now());");
  r("activeConfig:p.activeConfig};","activeConfig:p.activeConfig};"); // validate origin snapshot anchor
  r("arenas.delete(m.id);\n  for(const id of m.players){","arenas.delete(m.id);\n  for(const [id,mine] of mines)if(mine.zone==='uba:'+m.id)mines.delete(id);\n  for(const id of m.players){");
  r("hp:p.maxHp,shield:p.maxShield,shieldByConfig:{},target:null,dest:null,attack:false,","hp:p.maxHp,shield:p.maxShield,shieldByConfig:{},deadUntil:0,target:null,dest:null,attack:false,freezeUntil:0,slowUntil:0,mineSlowUntil:0,empUntil:0,accuracyUntil:0,weakenUntil:0,");
  r("io.to(p.id).emit('v129:arena',{...viewArena(arena,p.id),countdownUntil:m.until});","io.to(p.id).emit('v129:arena',{...viewArena(arena,p.id),countdownUntil:m.until});\n   io.to(p.id).emit('gg:shipStats',{damage:p.damage*(p.boost?.damage||1),speed:p.speed,config:(p.activeConfig||0)+1});");
  r("const current=ubaLobby.get(id);if(!closing&&liveUBA()&&voluntary&&current&&forfeitUBA(current,id))","const current=ubaLobby.get(id);if(!closing&&liveUBA()&&voluntary&&current?.phase==='finished'){endUBA(current);return;}if(!closing&&liveUBA()&&voluntary&&current&&forfeitUBA(current,id))");
  r("if(expireOffer(m,now)){endUBA(m);continue;}\n   const old=m.phase;","if(expireOffer(m,now)){endUBA(m);continue;}\n   if(m.phase==='finished'){if(now>=(m.resultUntil||0))endUBA(m);continue;}\n   const old=m.phase;\n   if((old==='between'||old==='countdown')&&now>=m.until&&m.players.some(id=>{const p=players.get(id);return p.reloadPending||p.reloadRequested||p.shotPending||p.upgradePending||p.petPending||manualCombat.has(p);}))continue;");
  r("finishUbaRound(m,living.length===1?living[0]:null,now);","let winner=living.length===1?living[0]:null;\n    if(living.length===2){const [a,b]=m.players.map(id=>players.get(id));const health=p=>p.hp/Math.max(1,p.maxHp);const shield=p=>p.shield/Math.max(1,p.maxShield);winner=health(a)!==health(b)?(health(a)>health(b)?a.id:b.id):shield(a)!==shield(b)?(shield(a)>shield(b)?a.id:b.id):null;}\n    finishUbaRound(m,winner,now);");
  r("io.to(id).emit('v129:arena',{closed:true});","// Keep UBA world open during the round result.");
  r("finishUbaRound(m,winner,now);","finishUbaRound(m,winner,now);\n    for(const [id,mine] of mines)if(mine.zone==='uba:'+m.id)mines.delete(id);");
  r("}else advanceUBA(m,now);\n   if(old==='countdown'&&m.phase==='fight'){","}else advanceUBA(m,now);\n   if(old==='between'&&m.phase==='countdown'){try{enterUBA(m);}catch(error){log('UBA next round',error);leaveUBA(m.players[0]);continue;}}\n   if(old==='countdown'&&m.phase==='fight'){");
  r("if(m.phase==='finished')endUBA(m);\n   else if(m.phase==='cancelled')","if(m.phase==='finished'&&now>=(m.resultUntil||0))endUBA(m);\n   else if(m.phase==='cancelled')");
  r("&&!(ubaFighting(pilot)&&['move'","&&!(ubaPreparing(pilot)&&['move','select','v13:ammo','v19:formation','v235:cpuToggle'].includes(packet[0]))&&!(ubaFighting(pilot)&&['move'");
  r("if(p.ubaReturn&&!ubaFighting(p)){if(p.reloadRequested&&p.hp>0)reloadPilotLoadout(p,now);continue;}","if(p.ubaReturn&&!ubaFighting(p)){if(p.reloadRequested)reloadPilotLoadout(p,now);if(ubaPreparing(p)){p.hp=p.maxHp;p.shield=p.maxShield;move(p,p.dest,dt);if(p.dest&&distance(p,p.dest)<2)p.dest=null;if(now>=(p.nextBoosterCheck||0)){p.nextBoosterCheck=now+1000;io.to(p.id).volatile.emit('gg:shipStats',{damage:p.damage*(p.boost?.damage||1),speed:p.speed,config:(p.activeConfig||0)+1});}}continue;}");
  r("winner:m.winner?m.winner===id?'you':'opponent':null,accepted:","winner:m.winner?m.winner===id?'you':'opponent':null,roundWinner:m.roundWinner===undefined?undefined:m.roundWinner===null?'draw':m.roundWinner===id?'you':'opponent',accepted:");
 }else if(file==='public/game.js'){
  r("if(ubaPreviousWorld&&(!ubaFlight||ubaFlight.countdownUntil))return;if(!groupMove)","if(ubaPreviousWorld&&(!ubaFlight||!['fight','countdown'].includes(ubaMatch?.phase)))return;if(!groupMove)");
  r("if(ubaPreviousWorld&&(!ubaFlight||ubaFlight.countdownUntil))return;const serial","if(ubaPreviousWorld&&(!ubaFlight||!(ubaMatch?.phase==='fight'||(ubaMatch?.phase==='countdown'&&event==='select'))))return;const serial");
  r("let ubaFlight=null,ubaPreviousWorld=null,ubaBanner=null,ubaMatch=null,ubaPilots=[];","let ubaFlight=null,ubaPreviousWorld=null,ubaBanner=null,ubaMatch=null,ubaPilots=[];\nlet ubaAnnouncement=null,ubaAnnouncementTimer=null,ubaLastAnnouncement='';\nfunction announceUba(text){clearTimeout(ubaAnnouncementTimer);ubaAnnouncement?.remove();const n=document.createElement('div');n.setAttribute('role','status');n.style.cssText='position:fixed;top:44%;left:50%;transform:translate(-50%,-50%);z-index:10000;pointer-events:none;text-align:center;color:#ffe5a0;font:bold clamp(24px,5vw,52px) sans-serif;text-shadow:0 2px 5px #000,0 0 18px #c88823;background:rgba(12,16,24,.8);border:1px solid #c89943;padding:14px 30px;border-radius:8px;white-space:nowrap';n.textContent=text;document.body.append(n);ubaAnnouncement=n;ubaAnnouncementTimer=setTimeout(()=>{n.remove();if(ubaAnnouncement===n)ubaAnnouncement=null;},3000);}");
  r("const countdown=ubaFlight?.countdownUntil;","const countdown=ubaMatch?.phase==='countdown'?ubaMatch.until:null;");
  r("const deadline=countdown||(ubaMatch?.phase==='fight'?ubaMatch.until:null);","const deadline=countdown||(['fight','between'].includes(ubaMatch?.phase)?ubaMatch.until:null);");
  r("(countdown?'Salida en ':'')","(countdown?'Salida en ':ubaMatch?.phase==='between'?'Siguiente ronda en ':'')");
  r("else setHudText(timer,'Entre rondas');","else setHudText(timer,ubaMatch?.phase==='finished'?(ubaMatch.winner==='you'?'Victoria':'Derrota'):'Entre rondas');");
  r("socket.on('v127:ubaState',state=>{ubaMatch=state.match;window.dispatchEvent","socket.on('v127:ubaState',state=>{const next=state.match;const previous=ubaMatch;ubaMatch=next;if(next&&['fight','between','finished'].includes(next.phase)){const key=next.id+':'+next.round+':'+next.phase+':'+next.until;if(key!==ubaLastAnnouncement){ubaLastAnnouncement=key;if(next.phase==='fight'&&previous?.phase!=='fight')announceUba('\\u00a1COMIENCEN!');else if(next.phase==='between'){dest=null;selected=null;attacking=false;announceUba(next.roundWinner==='draw'?'EMPATE - REPETIR RONDA':next.roundWinner==='you'?'RONDA GANADA':'RONDA PERDIDA');}else if(next.phase==='finished'){dest=null;selected=null;attacking=false;announceUba(next.winner==='you'?'\\u00a1VICTORIA!':next.winner==='opponent'?'DERROTA':'EMPATE');}}}window.dispatchEvent");
 }else if(file==='public/gold-v13.js'){
  r("if(m?.phase==='fight'){panel.append","if(m&&['fight','between'].includes(m.phase)){panel.append");
  r("rondas siguientes 30 s","rondas siguientes autom\u00e1ticas");
 }else throw Error('Archivo inesperado '+file);
 return '// '+MARK+'\n'+s;
}
function main(){
 const root=process.env.GG_UBA_ROOT||'/opt/goldgaming',apply=process.argv.includes('--apply');
 const files=['uba-v126.js','server.js','public/game.js','public/gold-v13.js'],plan=[];
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'gold-uba-validate-'));
 try{
  for(const mode of ['game','classic']){
   for(const file of files){
    const full=path.join(root,mode,file),raw=fs.readFileSync(full,'utf8'),nl=raw.includes('\r\n')?'\r\n':'\n';
    const before=raw.replace(/\r\n/g,'\n'),after=patch(file,before);
    if(after!==before){
     const check=path.join(temp,mode+'-'+path.basename(file));fs.writeFileSync(check,after);
     cp.execFileSync(process.execPath,['--check',check],{stdio:'pipe'});
     plan.push({mode,file,full,data:after.replace(/\n/g,nl)});
    }
   }
   const file='public/index.html',full=path.join(root,mode,file);
   if(fs.existsSync(full)){
    const before=fs.readFileSync(full,'utf8');
    const after=before.replace(/(\b(?:game\.js|gold-v13\.js))(\?[^"'<> ]*)?(?=["'])/g,'$1?v=uba-live-series-20261205');
    if(after!==before)plan.push({mode,file,full,data:after});
   }
  }
  // Functional checks against independently patched sources in both modes.
  for(const mode of ['game','classic']){
   const file=path.join(temp,mode+'-uba-v126.js');
   const uba=require(fs.existsSync(file)?file:path.join(root,mode,'uba-v126.js'));
   const assert=require('node:assert/strict'), rules=uba.RULES;
   const a={id:'A',level:14},b={id:'B',level:14};
   const make=()=>{const m=uba.createMatch(a,b,0);uba.accept(m,'A',1);uba.accept(m,'B',1);uba.advance(m,m.until);m.started=true;return m;};
   const next=m=>{assert.equal(m.phase,'between');uba.advance(m,m.until);assert.equal(m.phase,'countdown');uba.advance(m,m.until);assert.equal(m.phase,'fight');};
   let m=make();uba.finishRound(m,'A',100);assert.deepEqual(m.score,[1,0]);next(m);uba.finishRound(m,'B',200);assert.equal(m.round,3);next(m);uba.finishRound(m,'A',300);assert.equal(m.winner,'A');assert.equal(m.phase,'finished');assert.deepEqual(m.score,[2,1]);
   m=make();uba.finishRound(m,'B',100);next(m);uba.finishRound(m,'B',200);assert.equal(m.winner,'B');assert.deepEqual(m.score,[0,2]);
   m=make();uba.finishRound(m,null,100);assert.equal(m.round,1);next(m);uba.finishRound(m,'A',200);assert.equal(uba.forfeit(m,'B'),true);assert.equal(m.winner,'A');
   assert.equal(rules.countdownMs,20000);
   console.log(mode+': sintaxis y series 2-0, 2-1, empate y abandono OK.');
  }
  console.log('Validado GAME y CLASSIC: '+plan.length+' archivos a modificar.');
  if(!apply||!plan.length)return;
  const backup=fs.mkdtempSync(path.join(root,'backup-uba-live-series-'));
  for(const item of plan){const dest=path.join(backup,item.mode,item.file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(item.full,dest);}
  try{for(const item of plan)fs.writeFileSync(item.full,item.data);}
  catch(error){for(const item of plan)fs.copyFileSync(path.join(backup,item.mode,item.file),item.full);throw error;}
  console.log('UBA SERIES INSTALADO EN GAME Y CLASSIC. RESPALDO: '+backup);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
if(require.main===module)main();
module.exports={patch};
