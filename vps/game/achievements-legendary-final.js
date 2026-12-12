'use strict';
const {champion}=require('./uba-v126');
const TITLES={uba:'Campeón de UBA',kappa:'Campeón de Kappa',lambda:'Campeón de Lambda',hades:'Campeón de Hades',kronos:'Campeón de Kronos'};
const LEGENDARY=require('./legendary-missions');
const LEGENDARY_TITLES=Object.fromEntries(
 LEGENDARY.MISSIONS.map(m=>[m.id,m.title])
);
Object.assign(TITLES,LEGENDARY_TITLES);
const LEGENDARY_OWNER="d5930450-f8f9-4fbf-a8ab-d3c1dc71a460";
TITLES['gold-founder']='FUNDADOR GOLD GAMING';
const OWNER_TITLES=[
 ...LEGENDARY.MISSIONS.map(m=>({id:m.id,name:m.title})),
 {id:'gold-founder',name:TITLES['gold-founder']}
];
const TYPES=['alien','box','distance'];
const fail=message=>Object.assign(Error(message),{status:400});
function createAchievements(pool){
 async function ready(){await pool.query(`CREATE TABLE IF NOT EXISTS gg_achievement_counters(account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,kind text NOT NULL,value bigint NOT NULL DEFAULT 0 CHECK(value>=0),PRIMARY KEY(account_id,kind));
 CREATE TABLE IF NOT EXISTS gg_achievement_titles(account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,title text);`);}
 async function add(id,kind,count=1){if(!TYPES.includes(kind)||!Number.isSafeInteger(count)||count<1||count>10000000)throw fail('Contador inválido');await pool.query('INSERT INTO gg_achievement_counters(account_id,kind,value) VALUES($1,$2,$3) ON CONFLICT(account_id,kind) DO UPDATE SET value=gg_achievement_counters.value+EXCLUDED.value',[id,kind,count]);}
 async function legendaryUnlocked(id){
   if(id===LEGENDARY_OWNER)return OWNER_TITLES;
   const rows=(await pool.query(
    'SELECT mission FROM gg_v16_missions WHERE account_id=$1 AND claimed=true',
    [id]
   )).rows;
   return rows.filter(r=>Object.hasOwn(
    LEGENDARY_TITLES,r.mission
   )).map(r=>({
    id:r.mission,
    name:LEGENDARY_TITLES[r.mission]
   }));
  }
 async function read(id){
  const gates=(await pool.query('SELECT gate,completions FROM gg_v14_gates WHERE account_id=$1 AND completions>0 ORDER BY gate',[id])).rows;
  const unlocked=gates.filter(g=>Object.hasOwn(TITLES,g.gate)).map(g=>({id:g.gate,name:TITLES[g.gate]}));
  const leader=await champion(pool);if(leader?.account_id===id)unlocked.push({id:'uba',name:TITLES.uba});
  unlocked.push(...await legendaryUnlocked(id));
  const selected=(await pool.query('SELECT title FROM gg_achievement_titles WHERE account_id=$1',[id])).rows[0]?.title;
  const title=unlocked.find(t=>t.id===selected)||null;
  return {rings:gates.map(g=>g.gate),gates,unlocked,selected:title?.id||null,title:title?.name||null};
 }
 async function readMany(ids){
  const unique=[...new Set(ids)];const result=new Map();if(!unique.length)return result;
  const gates=(await pool.query('SELECT account_id,gate,completions FROM gg_v14_gates WHERE account_id=ANY($1::uuid[]) AND completions>0 ORDER BY account_id,gate',[unique])).rows;
  const leader=await champion(pool);
  const selections=(await pool.query('SELECT account_id,title FROM gg_achievement_titles WHERE account_id=ANY($1::uuid[])',[unique])).rows;
  const legendaryRows=(await pool.query(
   'SELECT account_id,mission FROM gg_v16_missions WHERE account_id=ANY($1::uuid[]) AND claimed=true',
   [unique]
  )).rows;
  const legendaryByAccount=new Map();
  for(const r of legendaryRows){
   if(!Object.hasOwn(LEGENDARY_TITLES,r.mission))continue;
   const list=legendaryByAccount.get(r.account_id)||[];
   list.push({
    id:r.mission,
    name:LEGENDARY_TITLES[r.mission]
   });
   legendaryByAccount.set(r.account_id,list);
  }
  const byAccount=new Map(),selectedByAccount=new Map(selections.map(x=>[x.account_id,x.title]));
  for(const {account_id,...gate} of gates){let list=byAccount.get(account_id);if(!list){list=[];byAccount.set(account_id,list);}list.push(gate);}
  for(const id of unique){const list=byAccount.get(id)||[],unlocked=list.filter(g=>Object.hasOwn(TITLES,g.gate)).map(g=>({id:g.gate,name:TITLES[g.gate]}));if(leader?.account_id===id)unlocked.push({id:'uba',name:TITLES.uba});unlocked.push(...(id===LEGENDARY_OWNER?OWNER_TITLES:(legendaryByAccount.get(id)||[])));const title=unlocked.find(t=>t.id===selectedByAccount.get(id))||null;result.set(id,{rings:list.map(g=>g.gate),gates:list,unlocked,selected:title?.id||null,title:title?.name||null});}
  return result;
 }
 async function status(id){const d=await read(id),rows=(await pool.query('SELECT kind,value FROM gg_achievement_counters WHERE account_id=$1',[id])).rows;
  const counters=Object.fromEntries(TYPES.map(k=>[k,Number(rows.find(r=>r.kind===k)?.value||0)]));
  const pvp=(await pool.query('SELECT count(*) AS n FROM gg_rank_kills WHERE attacker=$1',[id])).rows[0];
  return {...d,counters:{...counters,pvp:Number(pvp.n),gates:d.gates.reduce((n,g)=>n+Number(g.completions),0)}};
 }
 async function select(id,title){if(title!==null&&!Object.hasOwn(TITLES,title))throw fail('Título inválido');const d=await read(id);if(title!==null&&!d.unlocked.some(t=>t.id===title))throw fail('Título no desbloqueado');
  await pool.query('INSERT INTO gg_achievement_titles(account_id,title) VALUES($1,$2) ON CONFLICT(account_id) DO UPDATE SET title=EXCLUDED.title',[id,title]);return status(id);}
 return {ready,add,read,readMany,status,select};
}
module.exports={TITLES,createAchievements};
