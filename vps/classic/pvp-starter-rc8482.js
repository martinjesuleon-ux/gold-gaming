'use strict';
// GG_PVP_READY_RC8482
(function runtime(){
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
 function plan(t,inventory,petEquipment=null){ // GG_RC8502_PVP_PET_EQUIPMENT
  validateTree(t.pilot);
  const existing=inventory.map(x=>({...x})), used=new Set(['laser','generator'].flatMap(k=>Array.isArray(petEquipment?.[k])?petEquipment[k]:[])), mapping=new Map(), inserts=[],designs=[];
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
  const petEquipment=(await c.query('SELECT equipment FROM gg_pet_equipment_v173 WHERE account_id=$1',[id])).rows[0]?.equipment;
  const p=plan(t,await inventory(c,id),petEquipment);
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
})();
