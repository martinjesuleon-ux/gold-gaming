// GG_UBA_TEAMS_RC8493
// GG_UBA_LIVE_SERIES_20261205
'use strict';
const crypto=require('node:crypto');
const RULES=Object.freeze({minLevel:process.env.GG_UBA_TEST_LEVEL_ONE==='1'?1:14,acceptMs:40000,nextAcceptMs:30000,betweenMs:3500,resultMs:4000,countdownMs:20000,roundMs:315000,maxRounds:3,wins:2,minScore:50,winPoints:10,weakWinPoints:5,lossPoints:5,weakGap:200});
const fail=message=>Object.assign(Error(message),{status:400});
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
function scoreResult(winner,loser){return {winner:Math.max(RULES.minScore,winner)+(winner-loser>=RULES.weakGap?RULES.weakWinPoints:RULES.winPoints),loser:Math.max(RULES.minScore,loser-RULES.lossPoints)};}
const TEAM_SIZES=Object.freeze([1,2,5,10]);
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
const RANKED_FROM=" FROM gg_uba_scores s JOIN accounts a ON a.id=s.account_id JOIN player_progress p ON p.account_id=s.account_id LEFT JOIN gg_rank_profiles r ON r.account_id=s.account_id WHERE NOT COALESCE(r.admin,false) AND p.honor>=0 AND s.wins>0";
const RANKED_ORDER=" ORDER BY s.score DESC,s.wins DESC,a.username ASC,s.account_id ASC";
async function champion(pool){return (await pool.query("SELECT s.account_id,a.username AS name,s.score,s.wins"+RANKED_FROM+RANKED_ORDER+" LIMIT 1")).rows[0]||null;}
function createUBA(pool){
 async function ready(){await pool.query(`CREATE TABLE IF NOT EXISTS gg_uba_scores(account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,score integer NOT NULL DEFAULT 50 CHECK(score>=50),wins integer NOT NULL DEFAULT 0,losses integer NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS gg_uba_team_results(match_id uuid PRIMARY KEY,winners uuid[] NOT NULL,losers uuid[] NOT NULL,response jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS gg_uba_ammo_batches(batch_id uuid PRIMARY KEY,response jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS gg_uba_results(match_id uuid PRIMARY KEY,winner uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,loser uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,response jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());`);}
 async function authorizeAmmo(batchId,plans){
  const codes=require('./data/catalog-v13.json').ammo.map(a=>a.id);
  if(!uuid(batchId)||!Array.isArray(plans)||plans.length<1||plans.length>20||new Set(plans.map(p=>p.accountId)).size!==plans.length||plans.some(p=>!uuid(p.accountId)||!codes.includes(p.code)||!Number.isSafeInteger(p.count)||p.count<1||p.count>100))throw fail('Munición inválida');
  const c=await pool.connect();try{await c.query('BEGIN');await c.query('SELECT pg_advisory_xact_lock(71413005)');
   const prior=(await c.query('SELECT response FROM gg_uba_ammo_batches WHERE batch_id=$1',[batchId])).rows[0];if(prior){await c.query('COMMIT');return prior.response;}
   const result={};for(const p of [...plans].sort((a,b)=>a.accountId.localeCompare(b.accountId))){
    const r=(await c.query('UPDATE gg_v13_ammo SET quantity=quantity-$3 WHERE account_id=$1 AND code=$2 AND quantity>=$3 RETURNING quantity',[p.accountId,p.code,p.count])).rows[0];result[p.accountId]=r?Number(r.quantity):null;
   }
   await c.query('INSERT INTO gg_uba_ammo_batches(batch_id,response) VALUES($1,$2)',[batchId,JSON.stringify(result)]);await c.query('COMMIT');return result;
  }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
 }
 async function status(id){
  const own=(await pool.query('SELECT score,wins,losses FROM gg_uba_scores WHERE account_id=$1',[id])).rows[0]||{score:50,wins:0,losses:0};
  const rows=(await pool.query('SELECT a.username AS name,s.score,s.wins,s.losses,s.account_id=$1 AS own'+RANKED_FROM+RANKED_ORDER+' LIMIT 100',[id])).rows;
  return {rules:RULES,own,rows,champion:rows[0]||null,enabled:process.env.GG_UBA_COMBAT_ENABLED==='1'&&process.env.GG_UBA_LOBBY_ENABLED==='1',lobbyEnabled:process.env.GG_UBA_LOBBY_ENABLED==='1'};
 }
 // Only the trusted game loop may settle a completed duel. No client score inputs.
 async function settle(matchId,winner,loser){
  if(Array.isArray(winner)||Array.isArray(loser))return settleTeam(matchId,winner,loser);
  if(![matchId,winner,loser].every(uuid)||winner===loser)throw fail('Resultado inválido');
  const c=await pool.connect();try{await c.query('BEGIN');await c.query('SELECT pg_advisory_xact_lock(71413005)');
   const prior=(await c.query('SELECT winner,loser,response FROM gg_uba_results WHERE match_id=$1',[matchId])).rows[0];if(prior){if(prior.winner!==winner||prior.loser!==loser)throw fail('Resultado en conflicto');await c.query('COMMIT');return prior.response;}
   for(const id of [winner,loser].sort())await c.query('INSERT INTO gg_uba_scores(account_id) VALUES($1) ON CONFLICT DO NOTHING',[id]);
   const rows=(await c.query('SELECT account_id,score FROM gg_uba_scores WHERE account_id=ANY($1::uuid[]) FOR UPDATE',[[winner,loser]])).rows;
   const next=scoreResult(rows.find(r=>r.account_id===winner).score,rows.find(r=>r.account_id===loser).score);
   await c.query('UPDATE gg_uba_scores SET score=$2,wins=wins+1 WHERE account_id=$1',[winner,next.winner]);
   await c.query('UPDATE gg_uba_scores SET score=$2,losses=losses+1 WHERE account_id=$1',[loser,next.loser]);
   const result={winner,loser,...{winnerScore:next.winner,loserScore:next.loser}};
   await c.query('INSERT INTO gg_uba_results(match_id,winner,loser,response) VALUES($1,$2,$3,$4)',[matchId,winner,loser,JSON.stringify(result)]);
   await c.query('COMMIT');return result;
  }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
 }
 async function settleTeam(matchId,winners,losers){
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
 return {ready,status,settle,authorizeAmmo};
}
module.exports={TEAM_SIZES,teamOf,isOpponent,chooseRoundWinner,createTeamMatch,RULES,scoreResult,createMatch,accept,advance,finishRound,forfeit,expireOffer,createLobby,createUBA,champion};
