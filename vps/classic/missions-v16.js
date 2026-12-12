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
MISSIONS.push(...LEGENDARY.MISSIONS.map(m=>({
   ...m,
   conditions:m.conditions.map(c=>c.type==='pilot'
    ?{...c,type:'legendary-pilot'}
    :c)
  })));
const LEGENDARY_OWNER="72ad8b84-e2d8-410f-99ed-c2ca8bff5ce1";


 // GG_NORMAL_MISSIONS_18

 const normalLevels=[
  [11,1500,500000,1500000,15000],
  [12,2500,750000,2000000,20000],
  [13,3500,1000000,3000000,30000],
  [14,4500,1500000,4000000,40000],
  [15,6000,2000000,5000000,50000],
  [16,8000,3000000,7500000,75000],
  [17,10000,5000000,10000000,100000],
  [18,13500,8000000,15000000,150000]
 ];

 const alien=(target,count)=>({
  type:'alien',target,count
 });

 const gate=(target,count)=>({
  type:'gate',target,count
 });

 const box=(target,count)=>({
  type:'box',target,count
 });

 const objectives=[
 [
  [alien('Devolarium',80)],
  [alien('Sibelon',60)],
  [alien('Kristallin',100)],
  [alien('Sibelonit',120)],
  [alien('Kristallon',25)]
 ],
 [
  [alien('Devolarium',150)],
  [alien('Sibelon',100)],
  [alien('Kristallin',200)],
  [alien('Boss Mordon',40)],
  [alien('Kristallon',50)]
 ],
 [
  [alien('Boss Devolarium',50)],
  [alien('Boss Sibelon',40)],
  [alien('Kristallin',300)],
  [alien('Kristallon',75)],
  [box('pirate',15)]
 ],
 [
  [alien('Boss Kristallin',80)],
  [alien('Boss Kristallon',25)],
  [alien('Kristallon',120)],
  [alien('Sibelon',200)],
  [gate('alpha',1)]
 ],
 [
  [alien('Uber Sibelonit',40)],
  [alien('Boss Kristallon',50)],
  [alien('Kristallin',500)],
  [alien('Kristallon',180)],
  [gate('beta',1)]
 ],
 [
  [alien('Uber Kristallin',60)],
  [alien('Uber Kristallon',20)],
  [alien('Boss Kristallin',150)],
  [alien('Kristallon',250)],
  [gate('gamma',1)]
 ],
 [
  [alien('Uber Kristallon',40)],
  [alien('Boss Kristallon',100)],
  [alien('Kristallin',750)],
  [alien('Kristallon',350)],
  [gate('alpha',2),gate('beta',1)]
 ],
 [
  [alien('Uber Kristallon',75)],
  [alien('Uber Kristallin',150)],
  [alien('Boss Kristallon',180)],
  [alien('Kristallon',500)],
  [gate('alpha',2),gate('beta',2),gate('gamma',1)]
 ]
 ];

 const names=[
  'Frontera estelar',
  'Sector hostil',
  'Fuerza de asalto',
  'Amenaza galactica',
  'Operacion especial'
 ];

 for(let i=0;i<normalLevels.length;i++){

  const [level,uri,xp,credits,honor]=normalLevels[i];

  for(let j=0;j<5;j++){

   const factor=0.8+j*0.1;

   MISSIONS.push({
    id:'normal-'+level+'-'+(j+1),
    name:names[j]+' '+level,
    level,
    conditions:objectives[i][j],
    reward:{
     uridium:Math.round(uri*factor),
     experience:Math.round(xp*factor),
     credits:Math.round(credits*factor),
     honor:Math.round(honor*factor),
     'UCB-100':Math.round((level-10)*500*factor)
    }
   });
  }
 }

 // Mejora moderada de misiones originales.
 for(const m of MISSIONS){

  if(m.legendary||m.id.startsWith('normal-'))continue;

  for(const key of [
   'uridium','credits','experience','honor'
  ]){
   const value=m.reward?.[key];

   if(Number.isFinite(value)&&value>0){
    m.reward[key]=Math.round(value*1.20);
   }
  }
 }

 // Metadatos de recompensas especiales.
 for(const m of MISSIONS){

  if(!m.legendary)continue;

  m.highlight=true;
  m.rarity='legendary';
  m.rewardTitle=m.title;

  if(m.unlock){

   m.specialReward=true;

   m.rewardItems=[{
    code:m.unlock,
    category:m.unlock==='cyborg'
     ?'ships':'designs',
    quantity:1
   }];

  }
 }
 

// GG_PERIODIC_MISSIONS_V32
{
 const a=(target,count)=>({type:'alien',target,count});
 const b=(count)=>({type:'box',target:'bonus',count});
 const add=(category,id,name,level,conditions,uridium,credits,experience,honor,extra={})=>{
  MISSIONS.push({
   id:category+'-'+id,
   category,name,level,conditions,
   reward:{uridium,credits,experience,honor,...extra}
  });
 };

 add('daily','supplies','Recoleccion estelar',1,
 [
       {type:'mineral',target:'prometium',count:40},
       {type:'mineral',target:'endurium',count:40},
       {type:'mineral',target:'terbium',count:40}
      ],1000,100000,10000,1000);
      // GG_MINERALS_V333

 add('daily','patrol','Patrulla de reconocimiento',2,
 [a('Streuner',50),a('Lordakia',35)],
 1500,300000,20000,2000);

 add('daily','devolarium','Amenaza alienigena',5,
 [a('Devolarium',10),a('Boss Devolarium',5)],
 2000,500000,50000,3000);

 add('daily','sibelon','Invasion oscura',8,
 [a('Sibelonit',25),a('Sibelon',15)],
 3000,750000,100000,4000);

 add('daily','crystals','Cazador de cristales',10,
 [a('Kristallin',30),a('Kristallon',10)],
 4000,1500000,200000,5000,{'gate-energy':20});

 add('daily','combat','Superioridad espacial',8,
 [{type:'legendary-pilot',target:'*',count:8}],
 5000,2000000,300000,10000,{'UCB-100':5000});

 add('weekly','saimon','Operacion Saimon',4,
 [a('Saimon',650),a('Boss Saimon',200)],
 5000,1000000,300000,10000,{'gate-energy':20});

 add('weekly','devolarium','Exterminio Devolarium',6,
 [a('Devolarium',500),a('Boss Devolarium',200)],
 10000,3000000,1500000,30000,{'gate-energy':50});

 add('weekly','sibelonit','Dominio Sibelonit',8,
 [a('Sibelonit',400),a('Boss Sibelonit',200)],
 15000,7000000,6000000,70000,{'gate-energy':80});

 add('weekly','kristallin','Tormenta de cristales',10,
 [a('Kristallin',700),a('Boss Kristallin',200)],
 25000,14000000,8000000,120000,{'gate-energy':120});

 add('weekly','kristallon','Asedio Kristallon',12,
 [a('Kristallon',500),a('Boss Kristallon',200)],
 35000,20000000,10000000,170000,{'gate-energy':160});

 add('weekly','cubikon','Destructor de Cubikon',12,
 [a('Cubikon',350)],
 50000,35000000,15000000,300000,{'gate-energy':300});
}

function missionPeriodV32(m,now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{
  timeZone:'America/Santiago',
  year:'numeric',month:'2-digit',day:'2-digit'
 }).formatToParts(now);

 const get=k=>parts.find(x=>x.type===k).value;
 const date=new Date(Date.UTC(
  Number(get('year')),Number(get('month'))-1,Number(get('day'))
 ));

 if(m.category==='weekly'){
  date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
 }

 if(m.category==='daily'||m.category==='weekly'){
  return m.id+'@'+date.toISOString().slice(0,10);
 }

 return m.id;
}


// GG_EVENT_MISSIONS_V332
{
 const kill=(target,count)=>({
  type:'event-kill',target,count
 });

 const damage=(target,count)=>({
  type:'event-damage',target,count
 });

 const add=(id,name,level,conditions,reward,title)=>{
  MISSIONS.push({
   id:'event-'+id,
   category:'event',
   name,level,conditions,reward,
   eventTitle:title
  });
 };

 add('ice','Domador de hielo',10,[
  kill('ICE',15),
  damage('ICE',150000000)
 ],{
  experience:13000000,
  credits:68000000,
  honor:550000,
  uridium:70000
 },'DOMADOR DE HIELO');

 add('titan','Caida de los Titanes',12,[
  kill('TITAN',20),
  damage('TITAN',250000000)
 ],{
  experience:20000000,
  credits:100000000,
  honor:750000,
  uridium:100000
 },'VERDUGO DE TITANES');

 add('apocalypse','Apocalipsis galactico',15,[
  kill('ICE',30),
  kill('TITAN',30),
  damage('ICE',500000000),
  damage('TITAN',500000000)
 ],{
  experience:50000000,
  credits:250000000,
  honor:2000000,
  uridium:250000
 },'APOCALIPSIS GALACTICO');
}


// GG_INVASION_MISSION_V334
MISSIONS.push({
 id:'event-invasion',
 category:'event',
 name:'Rey de la invasion',
 level:10,
 conditions:[
  {type:'event-kill',target:'INVASION',count:1000}
 ],
 reward:{
  credits:75000000,
  experience:15000000,
  honor:500000,
  uridium:100000,
  'gate-energy':150
 }
});


// GG_SPACEBALL_MISSION_V335
MISSIONS.push({
 id:'event-spaceball',
 category:'event',
 name:'Leyenda del Spaceball',
 level:10,
 conditions:[
  {type:'event-kill',target:'SPACEBALL',count:25},
  {type:'event-damage',target:'SPACEBALL',count:100000000}
 ],
 reward:{
  credits:50000000,
  experience:10000000,
  honor:400000,
  uridium:75000,
  'gate-energy':100
 }
});


// GG_PVP_MISSION_V336
MISSIONS.push({
 id:'event-pvp',
 category:'event',
 name:'Supremacia galactica',
 level:12,
 conditions:[
  {type:'event-kill',target:'PVP',count:100}
 ],
 reward:{
  credits:150000000,
  experience:25000000,
  honor:1000000,
  uridium:150000,
  'UCB-100':25000,
  'RSB-75':5000
 }
});

function match(c,type,target){return c.type===type&&(c.target==='*'||c.target===target||(c.target==='*-3'&&/^[123]-3$/.test(target)));}
function advance(def,progress,type,target,count){return def.conditions.map((c,i)=>Math.min(c.count,(progress[i]||0)+(match(c,type,target)?count:0)));}
function createMissions(pool){
 const fail=message=>Object.assign(Error(message),{status:400});
 async function ready(){
   await pool.query(`
    CREATE TABLE IF NOT EXISTS gg_legendary_pvp_pair(
     attacker uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
     victim uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
     last_at timestamptz NOT NULL DEFAULT now(),
     PRIMARY KEY(attacker,victim)
    )
   `);
  await pool.query(`CREATE TABLE IF NOT EXISTS gg_v16_missions(account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,mission text NOT NULL,progress jsonb NOT NULL DEFAULT '[]',claimed boolean NOT NULL DEFAULT false,PRIMARY KEY(account_id,mission));`);}
 async function tx(id,fn){const c=await pool.connect();try{await c.query('BEGIN');const p=(await c.query('SELECT credits,uridium,experience,honor,level FROM player_progress WHERE account_id=$1 FOR UPDATE',[id])).rows[0];if(!p)throw fail('Piloto no disponible');const out=await fn(c,p);await c.query('COMMIT');return out;}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}}
 async function view(id){const periodNow=new Date();const p=(await pool.query('SELECT level FROM player_progress WHERE account_id=$1',[id])).rows[0];const rows=(await pool.query('SELECT mission,progress,claimed FROM gg_v16_missions WHERE account_id=$1',[id])).rows;const factor=await rewardFactorRead(pool,id,'mission');return {provisional:true,rewardFactor:factor,missions:MISSIONS.map(m=>{const r=rows.find(x=>x.mission===missionPeriodV32(m,periodNow));return {...m,accepted:!!r,claimed:!!r?.claimed,progress:r?.progress||m.conditions.map(()=>0),available:((m.legendary&&id===LEGENDARY_OWNER)||Number(p?.level)>=m.level)&&(!m.requires||rows.some(x=>x.mission===m.requires&&x.claimed))};})};}
 async function action(id,{action,mission}={}){const m=MISSIONS.find(x=>x.id===mission);if(!m)throw fail('Misión inválida');
 await tx(id,async(c,p)=>{const periodId=missionPeriodV32(m,new Date());const row=(await c.query('SELECT progress,claimed FROM gg_v16_missions WHERE account_id=$1 AND mission=$2',[id,periodId])).rows[0];
 if(action==='accept'){
     // GG_MISSION_LIMIT_V331
     const current=(await c.query(
      'SELECT mission FROM gg_v16_missions WHERE account_id=$1 AND NOT claimed',
      [id]
     )).rows;

     const now=new Date();
     const activeKeys=new Set(
      MISSIONS.map(x=>missionPeriodV32(x,now))
     );

     const activeCount=current.filter(
      x=>activeKeys.has(x.mission)
     ).length;

     if(activeCount>=5)
      throw fail('Limite de 5 misiones activas alcanzado');
    if(p.level<m.level&&!(m.legendary&&id===LEGENDARY_OWNER))throw fail('Nivel insuficiente');if(m.requires&&!(await c.query('SELECT 1 FROM gg_v16_missions WHERE account_id=$1 AND mission=$2 AND claimed',[id,m.requires])).rowCount)throw fail('Completa y reclama la misión anterior');if(row)throw fail('Misión ya aceptada');await c.query('INSERT INTO gg_v16_missions(account_id,mission,progress) VALUES($1,$2,$3)',[id,periodId,JSON.stringify(m.conditions.map(()=>0))]);}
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
  await c.query('UPDATE gg_v16_missions SET claimed=true WHERE account_id=$1 AND mission=$2',[id,periodId]);}
 else throw fail('Acción inválida');});return view(id);}
 async function event(id,type,target,count=1){

   if(!Number.isSafeInteger(count)||count<1)return;

   await tx(id,async c=>{

    if(type==='legendary-pilot'){

     if(count!==1||typeof target!=='string')return;

     const parts=target.split('|');
     const victim=parts[0];

     if(!/^[a-f0-9-]{36}$/i.test(victim))return;
     if(victim===id)return;

     const pilots=(await c.query(
      'SELECT account_id,company FROM gg_v14_location WHERE account_id=ANY($1::uuid[])',
      [[id,victim]]
     )).rows;

     const own=Number(
      pilots.find(x=>x.account_id===id)?.company
     );

     const enemy=Number(
      pilots.find(x=>x.account_id===victim)?.company
     );

     if(![1,2,3].includes(own))return;
     if(![1,2,3].includes(enemy))return;
     if(own===enemy)return;

     const accepted=await c.query(
      `INSERT INTO gg_legendary_pvp_pair(attacker,victim,last_at)
       VALUES($1,$2,now())
       ON CONFLICT(attacker,victim)
       DO UPDATE SET last_at=now()
       
       RETURNING attacker`,
      [id,victim]
     );

     if(!accepted.rowCount)return;

     const opponents=[1,2,3].filter(x=>x!==own);

     target='enemy-'+(opponents.indexOf(enemy)+1);
    }
  const rows=(await c.query('SELECT mission,progress FROM gg_v16_missions WHERE account_id=$1 AND NOT claimed',[id])).rows;
 const periodNow=new Date();for(const row of rows){const m=MISSIONS.find(x=>missionPeriodV32(x,periodNow)===row.mission);if(m?.legendary&&type==='pilot')continue;if(!m||!m.conditions.some(x=>match(x,type,target)))continue;const progress=advance(m,row.progress,type,target,count);await c.query('UPDATE gg_v16_missions SET progress=$3 WHERE account_id=$1 AND mission=$2',[id,row.mission,JSON.stringify(progress)]);}});}
 return {ready,view,action,event};
}
module.exports={MISSIONS,advance,createMissions};
