'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),cp=require('node:child_process');
const MARK='GG_UBA_TEAMS_RC8493';
function rep(s,a,b){assert(s.includes(a),'Ancla ausente: '+a.slice(0,130));return s.replace(a,()=>b);}
function block(s,a,b,v){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,'Bloque ausente: '+a);return s.slice(0,i)+v+s.slice(j);}
function core(s){
 s=block(s,'function createMatch(','const RANKED_FROM',`const TEAM_SIZES=Object.freeze([1,2,5,10]);
function teamOf(m,id){return m?.teams?.findIndex(t=>t.includes(id))??-1;}
function isOpponent(m,a,b){const x=teamOf(m,a),y=teamOf(m,b);return x>=0&&y>=0&&x!==y;}
function createTeamMatch(a,b,now=Date.now()){
 const all=[...a,...b];if(!TEAM_SIZES.includes(a.length)||a.length!==b.length||new Set(all.map(p=>p?.id)).size!==all.length||all.some(p=>!p?.id||!Number.isInteger(p.level)||p.level<RULES.minLevel))throw fail('Pilotos no elegibles');
 const teams=[a.map(p=>p.id),b.map(p=>p.id)];
 return {id:crypto.randomUUID(),teamSize:a.length,teams,players:teams.flat(),round:1,score:[0,0],accepted:[],phase:'offer',until:now+RULES.acceptMs,winner:null};
}
function createMatch(a,b,now=Date.now()){return createTeamMatch([a],[b],now);}
function accept(m,id,now=Date.now()){
 if(m.phase!=='offer'||now>=m.until||!m.players.includes(id))throw fail('Oferta no disponible');
 if(!m.accepted.includes(id))m.accepted.push(id);
 if(m.accepted.length===m.players.length){m.phase='countdown';m.until=now+RULES.countdownMs;}return m;
}
function advance(m,now=Date.now()){
 if(now<m.until)return m;
 if(m.phase==='offer'){m.phase='cancelled';m.until=0;}
 else if(m.phase==='between'){m.phase='countdown';m.until=now+RULES.countdownMs;}
 else if(m.phase==='countdown'){m.phase='fight';m.until=now+RULES.roundMs;}
 else if(m.phase==='fight')finishRound(m,null,now);
 return m;
}
function finishRound(m,winner,now=Date.now()){
 if(m.phase!=='fight'||winner!==null&&teamOf(m,winner)<0)throw fail('Ronda no disponible');
 const team=winner===null?-1:teamOf(m,winner);
 if(team>=0)m.score[team]++;
 m.roundWinner=winner;
 if(m.score.includes(RULES.wins)){m.phase='finished';m.winner=winner;m.until=0;m.resultUntil=now+RULES.resultMs;}
 else{if(winner!==null)m.round++;m.phase='between';m.until=now+RULES.betweenMs;}return m;
}
function chooseRoundWinner(m,get,now=Date.now()){
 const live=m.teams.map(t=>t.map(get).filter(p=>p?.hp>0));
 if(!live[0].length&&!live[1].length)return null;
 if(!live[0].length||!live[1].length)return m.teams[live[0].length?0:1][0];
 if(now<m.until)return undefined;
 const metrics=live.map(t=>[t.length,t.reduce((n,p)=>n+p.hp/Math.max(1,p.maxHp),0),t.reduce((n,p)=>n+p.shield/Math.max(1,p.maxShield),0)]);
 for(let i=0;i<3;i++){const d=metrics[0][i]-metrics[1][i];if(Math.abs(d)>1e-9)return m.teams[d>0?0:1][0];}return null;
}
function forfeit(m,id){
 const team=teamOf(m,id);if(!m.started||team<0||!['fight','offer','countdown','between'].includes(m.phase))return false;
 m.winner=m.teams[1-team][0];m.phase='finished';m.until=0;m.reason='forfeit';return true;
}
function expireOffer(m,now){if(m.phase!=='offer'||now<m.until)return false;if(m.started)return forfeit(m,m.players.find(id=>!m.accepted.includes(id)));return false;}
function createLobby({eligible=()=>true}={}){
 const waiting=new Map(),matches=new Map();
 function enqueue(p,now=Date.now(),size=1){
  if(!TEAM_SIZES.includes(size))throw fail('Modo UBA invalido');
  if(!p||!Number.isInteger(p.level)||p.level<RULES.minLevel)throw fail('Nivel '+RULES.minLevel+' requerido');
  if(!eligible(p))throw fail('Piloto no disponible');
  if(matches.has(p.id))return matches.get(p.id);
  if(waiting.has(p.id)){if(waiting.get(p.id).size!==size)throw fail('Sal de la cola antes de cambiar de modo');return null;}
  prune();waiting.set(p.id,{p,size});
  const ready=[...waiting.values()].filter(q=>q.size===size).slice(0,size*2).map(q=>q.p);
  if(ready.length<size*2)return null;
  const m=createTeamMatch(ready.filter((_,i)=>i%2===0),ready.filter((_,i)=>i%2===1),now);
  for(const id of m.players){waiting.delete(id);matches.set(id,m);}return m;
 }
 function prune(){const removed=[];for(const [id,q] of waiting)if(!eligible(q.p)){waiting.delete(id);removed.push(id);}return removed;}
 function get(id){return matches.get(id)||null;}
 function remove(id){waiting.delete(id);const m=matches.get(id);if(m)for(const pid of m.players)matches.delete(pid);return m;}
 function tick(now=Date.now()){const unique=[...new Set(matches.values())];for(const m of unique)advance(m,now);return unique;}
 function previewTick(now=Date.now()){const unique=[...new Set(matches.values())];for(const m of unique){if(m.phase==='countdown'&&now>=m.until){m.phase='preview-complete';m.until=0;}else if(m.phase==='offer')advance(m,now);}return unique;}
 return {enqueue,get,remove,tick,previewTick,prune,all:()=>[...new Set(matches.values())],queued:id=>waiting.has(id),queuedMode:id=>waiting.get(id)?.size||null,queuedIds:()=>[...waiting.keys()],counts:()=>Object.fromEntries(TEAM_SIZES.map(size=>[size,[...waiting.values()].filter(q=>q.size===size).length]))};
}
`);
 s=rep(s,'CREATE TABLE IF NOT EXISTS gg_uba_ammo_batches','CREATE TABLE IF NOT EXISTS gg_uba_team_results(match_id uuid PRIMARY KEY,winners uuid[] NOT NULL,losers uuid[] NOT NULL,response jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());\n CREATE TABLE IF NOT EXISTS gg_uba_ammo_batches');
 s=rep(s,'plans.length>2','plans.length>20');
 s=rep(s,'async function settle(matchId,winner,loser){','async function settle(matchId,winner,loser){\n  if(Array.isArray(winner)||Array.isArray(loser))return settleTeam(matchId,winner,loser);');
 s=rep(s,' return {ready,status,settle,authorizeAmmo};',` async function settleTeam(matchId,winners,losers){
  if(!uuid(matchId)||!Array.isArray(winners)||!Array.isArray(losers)||![2,5,10].includes(winners.length)||winners.length!==losers.length||![...winners,...losers].every(uuid)||new Set([...winners,...losers]).size!==winners.length+losers.length)throw fail('Resultado equipo invalido');
  winners=[...winners].sort();losers=[...losers].sort();const ids=[...winners,...losers].sort();
  const c=await pool.connect();try{await c.query('BEGIN');await c.query('SELECT pg_advisory_xact_lock(71413005)');
   const prior=(await c.query('SELECT winners,losers,response FROM gg_uba_team_results WHERE match_id=$1',[matchId])).rows[0];
   if(prior){if(JSON.stringify(prior.winners)!==JSON.stringify(winners)||JSON.stringify(prior.losers)!==JSON.stringify(losers))throw fail('Resultado en conflicto');await c.query('COMMIT');return prior.response;}
   for(const id of ids)await c.query('INSERT INTO gg_uba_scores(account_id) VALUES($1) ON CONFLICT DO NOTHING',[id]);
   const rows=(await c.query('SELECT account_id,score FROM gg_uba_scores WHERE account_id=ANY($1::uuid[]) FOR UPDATE',[ids])).rows;
   const scores=new Map(rows.map(r=>[r.account_id,Number(r.score)]));if(scores.size!==ids.length)throw fail('Faltan pilotos');
   const avg=team=>team.reduce((n,id)=>n+scores.get(id),0)/team.length;
   const gain=avg(winners)-avg(losers)>=RULES.weakGap?RULES.weakWinPoints:RULES.winPoints;
   const result={winners,losers,gain,scores:{}};
   for(const id of ids){const won=winners.includes(id),next=won?scores.get(id)+gain:Math.max(RULES.minScore,scores.get(id)-RULES.lossPoints);
    await c.query('UPDATE gg_uba_scores SET score=$2,wins=wins+$3,losses=losses+$4 WHERE account_id=$1',[id,next,won?1:0,won?0:1]);result.scores[id]=next;}
   await c.query('INSERT INTO gg_uba_team_results(match_id,winners,losers,response) VALUES($1,$2,$3,$4)',[matchId,winners,losers,JSON.stringify(result)]);
   await c.query('COMMIT');return result;
  }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
 }
 return {ready,status,settle,authorizeAmmo};`);
 return rep(s,'module.exports={RULES,','module.exports={TEAM_SIZES,teamOf,isOpponent,chooseRoundWinner,createTeamMatch,RULES,');
}
function arena(s){
 s=rep(s,'{RULES,finishRound}','{RULES,finishRound,teamOf,isOpponent,chooseRoundWinner,TEAM_SIZES}');
 s=rep(s,'match.players.length!==2','!TEAM_SIZES.includes(match.teamSize)||match.players.length!==match.teamSize*2');
 s=rep(s,'return {id,name:String','const team=teamOf(match,id),slot=match.teams[team].indexOf(id),multi=match.teamSize>1;\n  return {id,team,name:String');
 s=rep(s,'x:i?WIDTH-300:300,y:i?HEIGHT-300:300','x:multi?(team?WIDTH-550:550):(i?WIDTH-300:300),y:multi?(400+slot*3200/(match.teamSize-1)):(i?HEIGHT-300:300)');
 s=rep(s,'f.id===data.target&&f.id!==id','f.id===data.target&&isOpponent(match,id,f.id)');
 s=s.split('arena.fighters.find(x=>x!==p)').join('arena.fighters.find(x=>x.hp>0&&isOpponent(match,p.id,x.id)&&(match.teamSize===1||p.target===x.id))');
 s=s.split('target.hp<=0').join('!target||target.hp<=0');
 s=rep(s,'const living=arena.fighters.filter(p=>p.hp>0);\n if(living.length<2||now>=match.until){arena.closed=true;finishRound(match,living.length===1?living[0].id:null,now);}','const winner=chooseRoundWinner(match,id=>arena.fighters.find(p=>p.id===id),now);\n if(winner!==undefined){arena.closed=true;finishRound(match,winner,now);}');
 s=rep(s,'const living=arena.fighters.filter(p=>p.hp>0);if(living.length<2||now>=match.until){arena.closed=true;finishRound(match,living.length===1?living[0].id:null,now);}','const winner=chooseRoundWinner(match,id=>arena.fighters.find(p=>p.id===id),now);if(winner!==undefined){arena.closed=true;finishRound(match,winner,now);}');
 return rep(s,'({id,name,x,y,hp,maxHp,shield,maxShield,attack,ammo,stock})=>({id,name,','({id,team,name,x,y,hp,maxHp,shield,maxShield,attack,ammo,stock})=>({id,team,name,');
}
function server(s){
 s=rep(s,'finishRound:finishUbaRound,RULES:ubaRules','finishRound:finishUbaRound,teamOf:ubaTeamOf,isOpponent:ubaIsOpponent,chooseRoundWinner:ubaRoundWinner,RULES:ubaRules');
 s=rep(s,'makeUBALobby({eligible:ubaEligible})','makeUBALobby({eligible:p=>ubaEligible(p)&&(!liveUBA()||!!MAPS[p.zone]&&safeZone(p)&&!p.attack)})');
 s=block(s,' function endUBA(m){',' function leaveUBA(', ` function endUBA(m){
  if(m.ending)return;m.ending=true;
  const team=ubaTeamOf(m,m.winner),sides=m.teams.map(t=>t.map(id=>players.get(id)?.accountId));
  restoreUBA(m);notifyUBA(m);ubaLobby.remove(m.players[0]);
  if(team>=0&&sides.flat().every(Boolean)&&accounts.ubaSettle){
   const ids=sides.flat();for(const id of ids)ubaSettling.add(id);
   const w=sides[team],l=sides[1-team],settle=()=>accounts.ubaSettle(m.id,m.teamSize===1?w[0]:w,m.teamSize===1?l[0]:l);
   const job=Promise.resolve().then(settle).catch(()=>settle());pending.add(job);
   job.then(r=>{for(const id of m.players){const account=players.get(id)?.accountId;io.to(id).emit('notice','UBA: resultado acreditado - '+(m.teamSize===1?r.winnerScore+' / '+r.loserScore:(r.scores?.[account]??'-')+' puntos'));}},()=>{for(const id of m.players)io.to(id).emit('notice','No se pudo acreditar resultado UBA');}).finally(()=>{for(const id of ids)ubaSettling.delete(id);pending.delete(job);});
  }
 }
 function ubaView(id,m=ubaLobby.get(id)){
  const team=ubaTeamOf(m,id),outcome=x=>x===null?'draw':ubaTeamOf(m,x)===team?'you':'opponent';
  return {queued:ubaLobby.queued(id),queuedMode:ubaLobby.queuedMode(id),counts:ubaLobby.counts(),match:m?{id:m.id,round:m.round,phase:m.phase,until:m.until,score:m.score,reason:m.reason||null,teamSize:m.teamSize,ownTeam:team,teams:m.teams.map(t=>t.map(pid=>({id:pid,name:players.get(pid)?.name||'Piloto'}))),winner:m.winner?outcome(m.winner):null,roundWinner:m.roundWinner===undefined?undefined:outcome(m.roundWinner),accepted:m.accepted.includes(id),acceptedCount:m.accepted.length,totalPlayers:m.players.length,opponentAccepted:m.accepted.some(x=>ubaTeamOf(m,x)!==team),opponent:players.get(m.teams[1-team]?.[0])?.name||'Piloto'}:null};
 }
 function notifyUBA(m){if(m)for(const id of m.players)io.to(id).emit('v127:ubaState',ubaView(id,m));}
 function notifyUBAQueue(extra=[]){for(const id of new Set([...ubaLobby.queuedIds(),...extra]))io.to(id).emit('v127:ubaState',ubaView(id));}
 function ubaOpponents(a,b){const m=ubaLobby.get(a?.id);return !!m&&m===ubaLobby.get(b?.id)&&ubaIsOpponent(m,a.id,b.id);}
 `);
 s=rep(s,"io.to(id).emit('v127:ubaState',ubaView(id));}\n function tickUBA", "io.to(id).emit('v127:ubaState',ubaView(id));notifyUBAQueue();}\n function tickUBA");
 s=rep(s,"if(process.env.GG_UBA_LOBBY_ENABLED!=='1')return;\n  if(!liveUBA())","if(process.env.GG_UBA_LOBBY_ENABLED!=='1')return;\n  const removed=ubaLobby.prune();if(removed.length)notifyUBAQueue(removed);\n  if(!liveUBA())");
 s=block(s,'    const living=m.players.filter','    finishUbaRound(m,winner,now);','    const winner=ubaRoundWinner(m,id=>players.get(id),now);if(winner===undefined)continue;\n');
 s=rep(s,'const m=ubaLobby.enqueue(p);notifyUBA(m);','const m=ubaLobby.enqueue(p,Date.now(),data.mode??1);notifyUBA(m);notifyUBAQueue();');
 s=rep(s,'function canPvp(a,b,area=false){return','function canPvp(a,b,area=false){if(a?.ubaReturn||b?.ubaReturn)return !!(a&&b&&ubaFighting(a)&&ubaFighting(b)&&sameZone(a,b)&&ubaOpponents(a,b)&&!a.deadUntil&&!b.deadUntil&&!a.gate&&!b.gate&&!b.gatePending&&!a.adminGateVisit&&!b.adminGateVisit&&!safeZone(a)&&!safeZone(b)&&!(b.protectedUntil>Date.now())&&(area||!empBlocked(a,b))&&!a.hadesPending&&!b.hadesPending);return');
 s=rep(s,"(m.code==='EMPM-01'&&v.cloaked&&eligible","(m.code==='EMPM-01'&&!owner.ubaReturn&&!v.ubaReturn&&v.cloaked&&eligible");
 s=rep(s,'if(q===p||q.deadUntil||!sameZone(p,q))continue;const inRange','if(q===p||q.deadUntil||!sameZone(p,q)||p.ubaReturn&&!ubaOpponents(p,q))continue;const inRange');
 s=rep(s,'if(!owner||owner.company===p.company||owner.cloaked','if(!owner||(!p.ubaReturn&&owner.company===p.company)||owner.cloaked');
 s=rep(s,'if(p.ubaReturn&&!ubaFighting(p)){if(p.reloadRequested)','if(p.ubaReturn&&!ubaFighting(p)){if(p.hp>0&&p.reloadRequested)');
 s=rep(s,'return p.reloadPending||p.reloadRequested||p.shotPending','return p.reloadPending||(p.hp>0&&p.reloadRequested)||p.shotPending');
 s=rep(s,'hp:p.maxHp,shield:p.maxShield,shieldByConfig:{}','hp:p.maxHp,shield:p.maxShield,ubaSpectator:false,shieldByConfig:{}');
 s=rep(s,'delete p.ubaReturn;','delete p.ubaReturn;delete p.ubaSpectator;');
 s=rep(s,'isHidden:()=>false,common:zone=>','isHidden:p=>!!p.ubaReturn&&p.hp<=0,common:zone=>');
 s=rep(s,"!(ubaPreparing(pilot)&&","!(pilot.ubaReturn&&pilot.hp<=0&&ubaLobby.get(pilot.id)?.phase==='fight'&&packet[0]==='move')&&!(ubaPreparing(pilot)&&");
 s=rep(s,'if(p.ubaReturn&&!ubaFighting(p)){if(p.hp>0&&p.reloadRequested)',"if(p.ubaReturn&&!ubaFighting(p)){if(p.hp<=0&&ubaLobby.get(p.id)?.phase==='fight'){if(!p.ubaSpectator){p.ubaSpectator=true;p.attack=false;p.dest=null;p.target=null;p.shield=0;p.repairOn=false;setPetMode(p,'off');const spawn=arenas.get(ubaLobby.get(p.id).id)?.fighters.find(f=>f.id===p.id);if(spawn){p.x=spawn.x;p.y=spawn.y;}io.to(p.id).emit('notice','UBA: modo espectador invisible hasta la siguiente ronda');notifyGroup(groups.status(p.id)?.members||[]);}move(p,p.dest,dt);if(p.dest&&distance(p,p.dest)<2)p.dest=null;continue;}if(p.hp>0&&p.reloadRequested)");
 s=rep(s,'if(v.accountId)v.flightDistance=','if(v.accountId&&!v.ubaSpectator)v.flightDistance=');
 s=rep(s,'pilot.zone===players.get(viewerId)?.zone&&sameZone(pilot,players.get(viewerId))','!pilot.ubaReturn&&pilot.zone===players.get(viewerId)?.zone&&sameZone(pilot,players.get(viewerId))');
 s=rep(s,'return (groups.status(p.id)?.members||[]).map','return (p.ubaReturn?(ubaLobby.get(p.id)?.teams[ubaTeamOf(ubaLobby.get(p.id),p.id)]||[]):(groups.status(p.id)?.members||[])).map');
 s=rep(s,'if(!v.group||!amount)return amount;','if((!v.group&&!v.ubaReturn)||!amount)return amount;');
 s=rep(s,'(q===p||q.company===p.company||p.group&&p.group===q.group))heal','(q===p||(p.ubaReturn?ubaTeamOf(ubaLobby.get(p.id),p.id)===ubaTeamOf(ubaLobby.get(p.id),q.id):q.company===p.company||p.group&&p.group===q.group)))heal');
 return s;
}
function menu(s){
 s=block(s,'function drawUBALobby(){','let invasionState=',`function drawUBALobby(){const panel=document.getElementById('gg-uba-lobby');if(!panel)return;panel.replaceChildren();const m=ubaState?.match;
 const run=async(action,matchId,mode)=>{if(busy)return;busy=true;try{ubaState=await window.gg127UBA({action,matchId,mode});drawUBALobby();}catch(e){status.textContent=e.message;}finally{busy=false;}};
 const size=m?.teamSize||1,label=size+' vs '+size,team=m?.ownTeam??0;
 const roster=()=>{if(size>1&&m?.teams)for(const i of [team,1-team])panel.append(el('p',(i===team?'Tu equipo: ':'Rivales: ')+m.teams[i].map(p=>p.name).join(', ')));};
 const score=()=>[m?.score?.[team]||0,m?.score?.[1-team]||0].join(' : ');
 if(m&&['fight','between'].includes(m.phase)){panel.append(el('h3','UBA '+label),el('p','Ronda '+m.round+' | Marcador '+score()));roster();panel.append(button('ABANDONAR',()=>{if(confirm('Abandonar despues de comenzar cuenta como derrota para tu equipo. Continuar?'))run('leave');}));}
 else if(m&&['offer','countdown'].includes(m.phase)){panel.append(el('h3','UBA '+label+(size===1?' | Rival: '+m.opponent:'')),el('p','Ronda '+m.round+' | '+(m.phase==='offer'?'Aceptacion':'Cuenta atras')+' hasta '+new Date(m.until).toLocaleTimeString()),el('p','Aceptados: '+m.acceptedCount+' / '+m.totalPlayers));roster();if(m.phase==='offer'){const b=button('ACEPTAR COMBATE',()=>run('accept',m.id));b.disabled=m.accepted;panel.append(b);}panel.append(button('CANCELAR',()=>run('leave')));}
 else{if(m?.phase==='finished')panel.append(el('p',(m.winner==='you'?'Victoria':m.winner==='opponent'?'Derrota':'Empate')+(m.reason==='forfeit'?' por abandono':'')+' | Actualiza la clasificacion.'));else if(m?.phase==='preview-complete')panel.append(el('p','Prueba completada. Sin cambios de puntos.'));else if(m?.phase==='cancelled')panel.append(el('p','Oferta cancelada o vencida.'));
 if(ubaState?.queued){const n=ubaState.queuedMode||1;panel.append(el('h3','Buscando '+n+' vs '+n),el('p','Pilotos en cola: '+(ubaState.counts?.[n]||1)+' / '+(2*n)),button('SALIR DE LA COLA',()=>run('leave')));}
 else{panel.append(el('h3','Selecciona tu modo UBA'));const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';for(const n of [1,2,5,10]){const b=button(n+' vs '+n+'  |  '+(ubaState?.counts?.[n]||0)+'/'+(2*n),()=>run('join',null,n));grid.append(b);}panel.append(grid,el('p','Equipos automaticos. Todos deben aceptar. Sin fuego aliado. Mejor de tres rondas.'));}}
}
`);
 return rep(s,'1 contra 1','1v1 / 2v2 / 5v5 / 10v10');
}
function flight(s){
 s=rep(s,'ubaMatch=null,ubaPilots=[];','ubaMatch=null,ubaPilots=[];\nfunction ubaEnemy(id){const own=ubaPilots.find(p=>p.id===meId),other=ubaPilots.find(p=>p.id===id);return !!own&&!!other&&own.team!==other.team;}');
 s=rep(s,'arena.fighters.map(({id,name})=>({id,name}))','arena.fighters.map(({id,name,team,maxHp,maxShield})=>({id,name,team,maxHp,maxShield}))');
 s=block(s,' const order=[...ubaPilots]',' const countdown=ubaMatch?',` const ownTeam=ubaPilots.find(p=>p.id===meId)?.team??0;
 const order=[ownTeam,1-ownTeam],size=ubaMatch?.teamSize||Math.max(1,ubaPilots.length/2);
 for(const [i,panel] of pilots.entries()){
  const team=order[i],members=ubaPilots.filter(p=>p.team===team),live=members.map(e=>state.players.find(p=>p.id===e.id)).filter(Boolean);
  const living=live.filter(p=>p.hp>0);
  setHudText(panel.name,size===1?(members[0]?.name||'-'):(i===0?'TU EQUIPO':'RIVALES')+' '+living.length+'/'+size);
  setHudText(panel.wins,'Rondas ganadas: '+(ubaMatch?.score?.[team]??0));
  for(const [bar,value,max] of [[panel.hp,living.reduce((n,p)=>n+(p.hp||0),0),members.reduce((n,e)=>n+(live.find(p=>p.id===e.id)?.maxHp||e.maxHp||0),0)],[panel.shield,living.reduce((n,p)=>n+(p.shield||0),0),members.reduce((n,e)=>n+(live.find(p=>p.id===e.id)?.maxShield||e.maxShield||0),0)]]){
   const limit=Math.max(1,max||0);if(bar.max!==limit)bar.max=limit;setHudValue(bar,Math.max(0,Math.min(limit,value||0)));
  }
 }
`);
 s=rep(s,"setHudText(round,'UBA | Ronda '","setHudText(round,'UBA '+size+'v'+size+' | Ronda '");
 s=rep(s,"if(!npc&&!isMe&&own?.company&&o.company&&own.company!==o.company)ctx.fillStyle='#ff5058';","if(!npc&&!isMe&&state.map==='UBA')ctx.fillStyle=ubaEnemy(o.id)?'#ff5058':'#6bbcff';else if(!npc&&!isMe&&own?.company&&o.company&&own.company!==o.company)ctx.fillStyle='#ff5058';");
 s=rep(s,'const enemy=!!me?.company&&!!p.company&&p.company!==me.company;',"const enemy=state.map==='UBA'?ubaEnemy(p.id):!!me?.company&&!!p.company&&p.company!==me.company;");
 s=rep(s,"setHudText(round,'UBA '+size+'v'+size+' | Ronda '+(ubaMatch?.round??ubaFlight?.round??1));","setHudText(round,'UBA '+size+'v'+size+' | Ronda '+(ubaMatch?.round??ubaFlight?.round??1)+(state.players.find(p=>p.id===meId)?.hp<=0?' | ESPECTADOR':''));");
 s=rep(s,"function sendCombatCommand(event,value){if(ubaPreviousWorld","function sendCombatCommand(event,value){if(ubaPreviousWorld&&state.players.find(p=>p.id===meId)?.hp<=0)return;if(ubaPreviousWorld");
 return rep(s,'owner.company===pilot.company||owner.cloaked'," (state.map==='UBA'?!ubaEnemy(owner.id):owner.company===pilot.company)||owner.cloaked");
}
const patches={'uba-v126.js':core,'uba-arena-v128.js':arena,'server.js':server,'public/gold-v13.js':menu,'public/game.js':flight};
function install(root,apply=false){
 const changes=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'uba-teams-check-'));
 try{for(const mode of ['game','classic'])for(const [name,fn] of Object.entries(patches)){
  const file=path.join(root,mode,name),old=fs.readFileSync(file,'utf8');if(old.includes(MARK))continue;
  const next='// '+MARK+'\n'+fn(old.replace(/\r\n/g,'\n'));const check=path.join(tmp,mode+'-'+name.replaceAll('/','-'));fs.writeFileSync(check,next);cp.execFileSync(process.execPath,['--check',check],{stdio:'pipe'});changes.push({file,old,next,mode,name});
 }
 console.log('Validado GAME y CLASSIC: '+changes.length+' archivos.');
 if(!apply||!changes.length)return;
 const backup=fs.mkdtempSync(path.join(root,'backup-uba-teams-'));for(const c of changes){const dest=path.join(backup,c.mode,c.name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(c.file,dest);}
 const written=[];try{for(const c of changes){written.push(c);fs.writeFileSync(c.file,c.next);}}catch(e){for(const c of written)fs.copyFileSync(path.join(backup,c.mode,c.name),c.file);throw e;}
 console.log('UBA 1v1 / 2v2 / 5v5 / 10v10 instalado. Respaldo: '+backup);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
if(require.main===module){const arg=process.argv.indexOf('--root');install(arg>=0?process.argv[arg+1]:'/opt/goldgaming',process.argv.includes('--apply'));}
module.exports={patches,install};