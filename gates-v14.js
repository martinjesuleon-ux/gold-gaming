'use strict';
const DEFS=Object.freeze(Object.fromEntries([
 ['alpha',34,10],['beta',48,10],['gamma',82,10],['delta',128,10],['epsilon',99,10],['zeta',111,10],['kappa',120,11],['lambda',45,7],['hades',45,3],['kronos',21,13]
].map(([id,pieces,waves])=>[id,{id,name:id[0].toUpperCase()+id.slice(1),pieces,waves,lives:3,price:100,countdown:3}])));
const GATES=Object.keys(DEFS),ALPHA=DEFS.alpha,SHARED=['alpha','beta','gamma'];
const KRONOS={alpha:4,beta:3,gamma:1,delta:1,epsilon:4,zeta:1,kappa:2,lambda:5};
let kronosOffset=0;
const kronosSlots=Object.fromEntries(Object.entries(KRONOS).map(([gate,count])=>[
 gate,Array.from({length:count},()=>++kronosOffset)
]));
const kronosGateBySlot=new Map(Object.entries(kronosSlots).flatMap(([gate,slots])=>slots.map(slot=>[slot,gate])));
function kronosProgress(pieces){
 const counts=new Map();
 for(const piece of pieces){
  const gate=kronosGateBySlot.get(piece);
  if(gate)counts.set(gate,(counts.get(gate)||0)+1);
 }
 return Object.entries(KRONOS).map(([gate,required])=>({gate,owned:counts.get(gate)||0,required}));
}
function kronosCompletionPieces(gate,factor){
 const slot=kronosSlots[gate]?.[0];
 return slot===undefined?[]:Array(factor===2?2:1).fill(slot);
}
function kronosPreviewPieces(progress){
 return progress.flatMap(({gate,owned})=>kronosSlots[gate].slice(0,owned));
}
function spendKronosPieces(pieces){
 const remaining={...KRONOS};
 return pieces.filter(piece=>{
  const gate=kronosGateBySlot.get(piece);
  if(!remaining[gate])return true;
  remaining[gate]--;
  return false;
 });
}
const AMMO=[['LCB-10',100],['MCB-25',100],['MCB-50',100],['UCB-100',100],['SAB-50',100],['PLT-2026',10],['PLT-2021',10],['ECO-10',10],['ACM-01',2]];
const alpha=[['Streuner',20],['Lordakia',20],['Mordon',24],['Saimon',40],['Devolarium',20],['Kristallin',40],['Sibelon',20],['Sibelonit',40],['Kristallon',16],['Protegit',20]];
const WAVES={alpha:alpha.map(g=>[g]),beta:alpha.map((g,i)=>[[g[0],i===2?40:i===3?20:g[1],2]]),gamma:alpha.map((g,i)=>[[g[0],i===7?20:g[1],3]]),
 delta:[[['Lordakia',5,2],['Saimon',15,2],['Mordon',10,2]],[['Streuner',11,2],['StreuneR',1,4]],[['Mordon',5,2],['Kristallin',15,2],['Saimon',10,2]],[['Lordakia',12,4],['Lordakium',1,2]],[['Boss Lordakia',10],['Boss Saimon',6],['Boss Mordon',8]],[['Sibelonit',15,2],['Sibelon',1,3]],[['Sibelonit',5,2],['Kristallin',10,3],['Boss StreuneR',5]],[['Kristallin',10,3],['Kristallon',1,2]],[['Protegit',15,2],['Boss Lordakium',3]],[['DemaNeR',3]]],
 zeta:[[['Infernal',10]],[['Infernal',9],['Scorher',3]],[['Infernal',5],['Scorher',7]],[['Scorher',9]],[['Scorher',8],['Melter',2]],[['Scorher',3],['Melter',6]],[['Melter',10]],[['Melter',13]],[['Devourer',1,1,true],['Infernal',6]],null],
 kappa:[[['Streuner',10],['Vagrant',10],['Infernal',10]],[['Marauder',6],['Scorher',7],['Boss Mordon',8]],[['Outcast',6],['Devolarium',3],['Icy',3]],[['Boss Sibelonit',5],['Corsair',5],['Scorher',7]],[['Hooligan',4],['Kristallin',5],['Melter',4]],[['Interceptor',8],['Barracuda',6],['Annihilator',3]],[['Boss Lordakium',6],['Protegit',8],['Boss Sibelon',2]],[['Kucurbium',6],['Uber Saimon',8]],[['Convict',5],['Boss Kristallin',5],['DemaNeR',1]],[['Boss Kucurbium',1]],[['Century-Falcon',1]]],
 hades:[['Sibelon','Boss Sibelon','Uber Sibelon','Emperor-Sibelon'],['Lordakium','Boss Lordakium','Uber-Lordakium','Emperor-Lordakium'],['Kristallon','Boss Kristallon','Uber-Kristallon','Emperor-Kristallon']].map(g=>g.map((n,i)=>[n,[30,10,4,1][i]]))};
// The wiki specifies the overall structure but not the exact composition of
// these sections. Explicitly flagged development-only arrangements.
const EPSILON_TYPES=['Vagrant','Marauder','Outcast','Corsair','Hooligan','Ravager','Convict'];
const epsilonLegacy=Array.from({length:30},(_,i)=>[EPSILON_TYPES[Math.floor(i*7/30)],3+Math.floor(i*4/29)]);
const epsilonSlots=[];
WAVES.epsilon=Array.from({length:DEFS.epsilon.waves},(_,wave)=>{
 const groups=[];
 for(const [name,count] of epsilonLegacy.slice(wave*3,wave*3+3)){
  const last=groups.at(-1);
  if(last?.[0]===name){
   epsilonSlots.push([groups.length-1,last[1]]);
   last[1]+=count;
  }else{
   epsilonSlots.push([groups.length,0]);
   groups.push([name,count]);
  }
 }
 return groups;
});
function migrateEpsilonCheckpoint(wave,kills){
 if(wave>=epsilonLegacy.length)return {wave:DEFS.epsilon.waves,kills:[]};
 const first=wave-wave%3,keys=[];
 for(let old=first;old<=wave;old++){
  const [group,offset]=epsilonSlots[old];
  for(let slot=0;slot<epsilonLegacy[old][1];slot++){
   if(old<wave||kills.includes('0:'+slot))keys.push(group+':'+(offset+slot));
  }
 }
 return {wave:Math.floor(wave/3),kills:keys};
}
WAVES.lambda=[
 [['Boss Streuner',5],['Boss Lordakia',5]],
 [['Boss Mordon',5]],
 [['Boss Saimon',5],['Boss Devolarium',3]],
 [['Boss Sibelonit',5],['Boss Sibelon',3]],
 [['Boss Lordakium',3]],
 [['Boss Kristallin',5]],
 [['Boss Kristallon',3]]
];
const ZETA_FINAL=['Streuner','Lordakia','Saimon','Mordon','Devolarium','Kristallin','Sibelon','Sibelonit','Kristallon','Lordakium','Boss Streuner','Boss Lordakia','Boss Saimon','Boss Mordon','Boss Devolarium','Boss Sibelonit','Boss Kristallin','Infernal','Scorher'];
WAVES.zeta[9]=[['Devourer',1,1,true],...ZETA_FINAL.map(n=>[n,1])];
// Fleet order supplied by the wiki; exact allocation among sections 1–12 is unspecified.
const SATURN_FLEET=['Phoenix','Yamato','Defcom','Liberator','Nostromo','Piranha','BigBoy','Vengeance','Leonov','Venom','Sentinel','Spectrum','Diminisher','Solace','Enforcer','Bastion','Crimson','Jade','Sapphire','Spearhead','Citadel','Aegis'];
WAVES.kronos=Array.from({length:12},(_,i)=>SATURN_FLEET.slice(Math.floor(i*SATURN_FLEET.length/12),Math.floor((i+1)*SATURN_FLEET.length/12)).map(n=>['Saturn '+n,1]));
WAVES.kronos.push([['Mirror',1],['Evil Iris',8]]);
const PROVISIONAL={kronos:'Distribución de la flota entre las primeras 12 secciones y estadísticas de las naves Saturn provisionales.',lambda:'Agrupación de jefes y cantidades por sección pendientes de confirmación.',zeta:'Los 19 tipos de la sección 10 son una selección provisional.'};
const PLAYABLE=['alpha','beta','gamma','delta','kappa','zeta','epsilon','lambda','kronos'];
const REWARDS={alpha:[20000,4000000,100000,20000,2,200,2,0],beta:[40000,8000000,200000,40000,4,400,4,0],gamma:[60000,12000000,300000,60000,10,600,6,0],delta:[45000,9000000,225000,45000,8,450,5,0],epsilon:[25000,5000000,150000,20000,10,0,0,5],zeta:[35000,6000000,200000,25000,50,0,0,25],kappa:[15000,9000000,325000,30000,10,0,0,5],lambda:[15000,2750000,100000,10000,3,0,0,5],hades:[20000,4000000,200000,15000,8,0,0,4],kronos:[25000,12000000,450000,25000,15,0,0,10]};
function spinGate(rows,gate,roll,random,useMultiplier=false){
 if(!DEFS[gate]||gate==='kronos'||!Number.isInteger(roll)||roll<0||roll>=100)throw Error('Tirada inválida');
 const current=rows[gate],multiplier=current.multiplier;
 const candidates=(SHARED.includes(gate)?SHARED:[gate]).filter(k=>(!SHARED.includes(gate)||!rows[k].built)&&rows[k].pieces.length<DEFS[k].pieces);
 if(roll>=67&&roll<80&&candidates.length){
  const target=candidates[random(candidates.length)],pieces=new Set(rows[target].pieces),amount=useMultiplier?multiplier:1;
  let awarded=0;for(let i=1;i<=DEFS[target].pieces&&awarded<amount;i++)if(!pieces.has(i)){pieces.add(i);awarded++;}
  return {target,pieces:[...pieces].sort((a,b)=>a-b),multiplier:useMultiplier?1:multiplier,reward:{code:'piece',gate:target,quantity:awarded}};
 }
 let reward;
 if(roll<67||(roll<80&&!candidates.length)){const [code,quantity]=AMMO[random(AMMO.length)];reward={code,quantity};}
 else if(roll<92)reward={code:'xenomit',quantity:10};
 else if(roll<96)reward={code:'nanohull-percent',quantity:2.5};
 else if(roll<99)reward={code:'repair-voucher',quantity:1};
 else reward={code:'log-disk',quantity:1};
 return {multiplier:Math.min(6,multiplier+1),reward};
}
function itemDraw(gate,first,roll){
 if(gate==='epsilon')return first||roll<250?'LF-4':null;
 if(gate==='zeta')return first||roll<450?'Havoc':null;
 if(gate==='hades')return roll<250?'LF-4':null;
 if(gate==='kappa')return roll<375?'Hercules':roll<625?'LF-4':roll<875?'MUL-B03':roll<975?'SG3N-B03':null;
 if(gate==='kronos')return roll<200?'Saturn':roll<400?'Spartan':null;
 return null;
}
module.exports={DEFS,GATES,ALPHA,SHARED,KRONOS,kronosProgress,kronosCompletionPieces,kronosPreviewPieces,spendKronosPieces,AMMO,WAVES,PLAYABLE,PROVISIONAL,SATURN_FLEET,REWARDS,spinGate,itemDraw,migrateEpsilonCheckpoint};
