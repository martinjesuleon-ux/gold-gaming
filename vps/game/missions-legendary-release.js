'use strict';
const {randomUUID}=require('node:crypto');
const {rewardFactorRead,scaleReward}=require('./boosters-v112');
// The wiki lists 435 normal/23 daily missions but not their individual definitions.
// These development-only starter missions are not represented as the original catalog.
const MISSIONS=[
 {"id":"academy-lf3-1","name":"Academia I: Primer LF-3","level":1,"conditions":[{"type":"alien","target":"Streuner","count":15}],"reward":{"LF-3":1,"credits":12000,"experience":1000,"LCB-10":600}},
 {"id":"academy-lf3-2","name":"Academia II: Patrulla de sector","level":2,"requires":"academy-lf3-1","conditions":[{"type":"alien","target":"Streuner","count":24},{"type":"box","target":"*","count":10}],"reward":{"LF-3":1,"credits":16000,"experience":1600,"LCB-10":650}},
 {"id":"academy-lf3-3","name":"Academia III: Caza de Lordakia","level":3,"requires":"academy-lf3-2","conditions":[{"type":"alien","target":"Lordakia","count":18}],"reward":{"LF-3":1,"credits":20000,"experience":2200,"LCB-10":700}},
 {"id":"academy-lf3-4","name":"Academia IV: Blindaje pesado","level":4,"requires":"academy-lf3-3","conditions":[{"type":"alien","target":"Mordon","count":15},{"type":"alien","target":"Lordakia","count":12}],"reward":{"LF-3":1,"credits":25000,"experience":3000,"LCB-10":800}},
 {"id":"academy-lf3-5","name":"Academia V: Ruta de suministros","level":5,"requires":"academy-lf3-4","conditions":[{"type":"map","target":"*-3","count":1},{"type":"box","target":"*","count":18}],"reward":{"LF-3":1,"credits":30000,"experience":3800,"LCB-10":900}},
 {"id":"academy-lf3-6","name":"Academia VI: Defensa del sector","level":6,"requires":"academy-lf3-5","conditions":[{"type":"alien","target":"Mordon","count":27}],"reward":{"LF-3":1,"credits":35000,"experience":4600,"LCB-10":1000}},
 {"id":"academy-lf3-7","name":"Academia VII: Graduación de la Academia","level":7,"requires":"academy-lf3-6","conditions":[{"type":"alien","target":"Lordakia","count":30},{"type":"alien","target":"Mordon","count":30}],"reward":{"LF-3":1,"credits":45000,"experience":5500,"LCB-10":1200}},
 {id:'intro-streuner',name:'Primer combate',level:1,conditions:[{type:'alien',target:'Streuner',count:10}],reward:{credits:20000,experience:1300,uridium:200,honor:400}},
 {id:'intro-boxes',name:'Recuperación espacial',level:1,conditions:[{type:'box',target:'*',count:20}],reward:{credits:25000,uridium:250,'LCB-10':1000}},
 {id:'intro-explore',name:'Explorar el sector',level:2,conditions:[{type:'map',target:'*-3',count:1}],reward:{credits:30000,experience:3000,uridium:300}},
 {id:'intro-alpha',name:'Desafío Alpha',level:3,conditions:[{type:'gate',target:'alpha',count:1}],reward:{uridium:1500,experience:20000,'gate-energy':20}},
 {id:'intro-pvp',name:'Combate espacial',level:5,conditions:[{type:'pilot',target:'*',count:3}],reward:{credits:50000,uridium:500,honor:500}},
 ...[
  [1,'Patrulla de entrenamiento','Streuner',10,2500,8000,25,50],
  [2,'Defensa de la frontera','Lordakia',6,2500,12000,40,75],
  [3,'Interceptar a los Saimon','Saimon',6,5000,18000,65,125],
  [4,'Romper el blindaje','Mordon',7,10000,30000,100,200],
  [5,'Frenar a los Devolarium','Devolarium',8,20000,50000,160,300],
  [6,'Defender el sistema','Sibelon',9,40000,80000,250,450],
  [7,'Cacería de Devolarium','Devolarium',20,80000,120000,350,650],
  [8,'Asalto al escuadrón Mordon','Boss Mordon',18,160000,180000,500,900],
  [9,'Operación Sibelon','Boss Sibelon',12,320000,260000,700,1250],
  [10,'Operación Lordakium','Lordakium',30,640000,380000,1000,1800]
 ].flatMap(([level,name,target,count,experience,credits,uridium,honor])=>{
  const baseId=`level-progression-${level}`;
  const rewards={experience,credits,uridium,honor};
  const reinforcements=[null,null,'Boss Streuner','Boss Saimon','Saimon','Boss Devolarium','Mordon','Boss Sibelon','Devolarium','Sibelon','Sibelonit'];
  return [0,1,2].map(step=>{
   const conditions=[{type:'alien',target,count:Math.ceil(count*(1+step/2))}];
   if(level===1&&step>0)conditions.push({type:'box',target:'bonus',count:step*5});
   if(level>1&&step===1)conditions.push(level%2===0
    ?{type:'map',target:'*-3',count:1}
    :{type:'box',target:'bonus',count:5});
   if(level>1&&step===2)conditions.push({type:'alien',target:reinforcements[level],count:Math.ceil(count/3)});
   return {
    id:step===0?baseId:`${baseId}-${step+1}`,
    name:`Progreso Nv. ${level} (${step+1}/3): ${[name,level>1&&level%2===0?'Reconocimiento del sector':'Recuperación de suministros',level===1?'Patrulla final':'Cortar los refuerzos'][step]}`,level,
    ...(step>0&&{requires:step===1?baseId:`${baseId}-2`}),conditions,
    reward:Object.fromEntries(Object.entries(rewards).map(([key,total])=>[
     key,Math.floor(total*[0.25,0.55,1][step])-Math.floor(total*[0,0.25,0.55][step])
    ]))
   };
  });
 })
];

const LEGENDARY = require('./legendary-missions');
MISSIONS.push(...LEGENDARY.MISSIONS.filter(m=>!m.conditions.some(c=>c.type==='pilot')));
const LEGENDARY_OWNER="d5930450-f8f9-4fbf-a8ab-d3c1dc71a460";

function match(c,type,target){return c.type===type&&(c.target==='*'||c.target===target||(c.target==='*-3'&&/^[123]-3$/.test(target)));}
function advance(def,progress,type,target,count){return def.conditions.map((c,i)=>Math.min(c.count,(progress[i]||0)+(match(c,type,target)?count:0)));}
function createMissions(pool){
 const fail=message=>Object.assign(Error(message),{status:400});
 async function ready(){await pool.query(`CREATE TABLE IF NOT EXISTS gg_v16_missions(account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,mission text NOT NULL,progress jsonb NOT NULL DEFAULT '[]',claimed boolean NOT NULL DEFAULT false,PRIMARY KEY(account_id,mission));`);}
 async function tx(id,fn){const c=await pool.connect();try{await c.query('BEGIN');const p=(await c.query('SELECT credits,uridium,experience,honor,level FROM player_progress WHERE account_id=$1 FOR UPDATE',[id])).rows[0];if(!p)throw fail('Piloto no disponible');const out=await fn(c,p);await c.query('COMMIT');return out;}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}}
 async function view(id){const p=(await pool.query('SELECT level FROM player_progress WHERE account_id=$1',[id])).rows[0];const rows=(await pool.query('SELECT mission,progress,claimed FROM gg_v16_missions WHERE account_id=$1',[id])).rows;const factor=await rewardFactorRead(pool,id,'mission');return {provisional:true,rewardFactor:factor,missions:MISSIONS.map(m=>{const r=rows.find(x=>x.mission===m.id);return {...m,accepted:!!r,claimed:!!r?.claimed,progress:r?.progress||m.conditions.map(()=>0),available:((m.legendary&&id===LEGENDARY_OWNER)||Number(p?.level)>=m.level)&&(!m.requires||rows.some(x=>x.mission===m.requires&&x.claimed))};})};}
 async function action(id,{action,mission}={}){const m=MISSIONS.find(x=>x.id===mission);if(!m)throw fail('Misión inválida');
 await tx(id,async(c,p)=>{const row=(await c.query('SELECT progress,claimed FROM gg_v16_missions WHERE account_id=$1 AND mission=$2',[id,m.id])).rows[0];
 if(action==='accept'){if(p.level<m.level&&!(m.legendary&&id===LEGENDARY_OWNER))throw fail('Nivel insuficiente');if(m.requires&&!(await c.query('SELECT 1 FROM gg_v16_missions WHERE account_id=$1 AND mission=$2 AND claimed',[id,m.requires])).rowCount)throw fail('Completa y reclama la misión anterior');if(row)throw fail('Misión ya aceptada');await c.query('INSERT INTO gg_v16_missions(account_id,mission,progress) VALUES($1,$2,$3)',[id,m.id,JSON.stringify(m.conditions.map(()=>0))]);}
 else if(action==='claim'){if(!row||row.claimed||!m.conditions.every((x,i)=>row.progress[i]>=x.count))throw fail('Misión no disponible para reclamar');
 const r=scaleReward(m.reward,await rewardFactorRead(c,id,'mission'));await c.query('UPDATE player_progress SET credits=credits+$2,uridium=uridium+$3,experience=experience+$4,honor=honor+$5,level=CASE WHEN experience+$4<10000 THEN 1 ELSE 2+FLOOR(LOG(2,((experience+$4)::numeric/10000)))::int END,updated_at=now() WHERE account_id=$1',[id,r.credits||0,r.uridium||0,r.experience||0,r.honor||0]);
 for(let i=0;i<(r['LF-3']||0);i++){
  await c.query("INSERT INTO gg_v13_inventory(account_id,instance_id,code,category) VALUES($1,$2,'LF-3','lasers')",[id,randomUUID()]);
 }
 for(const [code,n] of Object.entries(r))if(!['credits','uridium','experience','honor','LF-3'].includes(code))await c.query('INSERT INTO gg_v13_ammo(account_id,code,quantity) VALUES($1,$2,$3) ON CONFLICT(account_id,code) DO UPDATE SET quantity=gg_v13_ammo.quantity+EXCLUDED.quantity',[id,code,n]);
 if(m.legendary&&m.unlock){
   const category=m.unlock==='cyborg'?'ships':'ship-designs';
   await c.query(
    'INSERT INTO gg_v13_inventory(account_id,instance_id,code,category) SELECT $1,$2,$3,$4 WHERE NOT EXISTS (SELECT 1 FROM gg_v13_inventory WHERE account_id=$1 AND code=$3 AND category=$4)',
    [id,randomUUID(),m.unlock,category]
   );
  }
  await c.query('UPDATE gg_v16_missions SET claimed=true WHERE account_id=$1 AND mission=$2',[id,m.id]);}
 else throw fail('Acción inválida');});return view(id);}
 async function event(id,type,target,count=1){if(!Number.isSafeInteger(count)||count<1)return;await tx(id,async c=>{const rows=(await c.query('SELECT mission,progress FROM gg_v16_missions WHERE account_id=$1 AND NOT claimed',[id])).rows;
 for(const row of rows){const m=MISSIONS.find(x=>x.id===row.mission);if(m?.legendary&&type==='pilot')continue;if(!m||!m.conditions.some(x=>match(x,type,target)))continue;const progress=advance(m,row.progress,type,target,count);await c.query('UPDATE gg_v16_missions SET progress=$3 WHERE account_id=$1 AND mission=$2',[id,row.mission,JSON.stringify(progress)]);}});}
 return {ready,view,action,event};
}
module.exports={MISSIONS,advance,createMissions};
