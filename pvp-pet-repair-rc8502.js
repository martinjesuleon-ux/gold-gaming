'use strict';
// GG_RC8502_PVP_PET_EQUIPMENT
(function runtime(){
 const crypto=require('node:crypto'),catalog=require('./data/catalog-v13.json');
 const {shipReservations,validatePetEquipment}=require('./pet-equipment-rules-v173');
 const gears=new Set(['G-AL1','G-KK1','G-REP1','G-AR1','G-RL1','G-EL1','CSR-02','CGM-02','G-TRA1']);
 const arr=x=>Array.isArray(x)?x:[];
 function valid(item,type){
  if(!item)return false;
  if(type==='gear')return item.category==='petGear'&&gears.has(item.code);
  const category=type==='laser'?'lasers':'shields',level=item.level??1;
  return item.category===category&&catalog[category].some(x=>x.id===item.code)&&Number.isInteger(level)&&level>=1&&(level<=16||level===20&&((category==='lasers'&&item.code==='LF-4')||(category==='shields'&&item.code==='SG3N-B03')));
 }
 function repairPlan(saved,configs,rows,p){
  const reserved=shipReservations(configs),map=new Map(rows.map(x=>[x.instanceId,x])),keep=new Set(),used=new Set(),codes=new Set();
  const inserted=[],out={laser:[],generator:[]},counts={replaced:0,added:0,removed:0};
  const old=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};
  for(const type of ['laser','generator','gear'])for(const id of arr(old[type]))if(!reserved.has(id)&&valid(map.get(id),type))keep.add(id);
  const free=(type,item)=>rows.filter(x=>valid(x,type)&&!reserved.has(x.instanceId)&&!used.has(x.instanceId)&&!keep.has(x.instanceId)&&(!item||x.code===item.code&&(x.level??1)===(item.level??1))).sort((a,b)=>(b.level??1)-(a.level??1))[0];
  for(const type of ['laser','generator','gear']){
   if(type==='gear'&&!Object.hasOwn(old,type))continue;
   out[type]=[];
   for(const id of arr(old[type])){
    if(out[type].length>=p.slots[type]){counts.removed++;continue;}
    const item=map.get(id);
    let next;
    if(valid(item,type)&&!reserved.has(id)&&!used.has(id)&&(type!=='gear'||!codes.has(item.code)))next=item;
    else if(type!=='gear'){
     next=free(type,valid(item,type)?item:null);
     // A legitimately owned piece assigned to both the ship and the PET by
     // the starter template needs a separate inventory instance in PVP.
     if(!next&&valid(item,type)&&reserved.has(id)){
      next={instanceId:crypto.randomUUID(),category:item.category,code:item.code,level:item.level??1};
      inserted.push(next);map.set(next.instanceId,next);counts.added++;
     }
    }
    else if(valid(item,type)&&!codes.has(item.code))next=free(type,item);
    if(!next){counts.removed++;continue;}
    if(type==='gear'){if(codes.has(next.code)){counts.removed++;continue;}codes.add(next.code);}
    if(next.instanceId!==id)counts.replaced++;
    used.add(next.instanceId);out[type].push(next.instanceId);
   }
  }
  validatePetEquipment(p,out,map,configs);
  const normalized={laser:arr(old.laser),generator:arr(old.generator)};
  if(Object.hasOwn(old,'gear'))normalized.gear=arr(old.gear);
  const changed=JSON.stringify(normalized)!==JSON.stringify(out)||Object.keys(old).some(k=>!['laser','generator','gear'].includes(k))||!Array.isArray(old.laser)||!Array.isArray(old.generator)||(Object.hasOwn(old,'gear')&&!Array.isArray(old.gear));
  return {equipment:out,inserted,changed,counts};
 }
 async function repairAll(pool,profile){
  if(!require('./classic-pvp').enabled)throw Error('RC8502 solo puede ejecutarse en PVP');
  const list=(await pool.query("SELECT e.account_id FROM gg_pet_equipment_v173 e WHERE EXISTS(SELECT 1 FROM gg_v13_inventory i WHERE i.account_id=e.account_id AND i.category='pet')")).rows;
  await pool.query('CREATE TABLE IF NOT EXISTS gg_pvp_pet_repair_backup_rc8502(id bigserial PRIMARY KEY,account_id uuid NOT NULL,old_equipment jsonb NOT NULL,new_equipment jsonb NOT NULL,added_items jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now())');
  const totals={accounts:0,replaced:0,added:0,removed:0,errors:0};
  for(const {account_id:id} of list){
   const c=await pool.connect();
   try{
    await c.query('BEGIN');
    const progress=await c.query('SELECT 1 FROM player_progress WHERE account_id=$1 FOR UPDATE',[id]);
    if(!progress.rowCount){await c.query('ROLLBACK');continue;}
    const configs=(await c.query('SELECT configs FROM gg_v13_hangar WHERE account_id=$1',[id])).rows[0]?.configs||[[],[]];
    const row=(await c.query('SELECT equipment FROM gg_pet_equipment_v173 WHERE account_id=$1 FOR UPDATE',[id])).rows[0];
    if(!row){await c.query('ROLLBACK');continue;}
    const s=(await c.query('SELECT experience,slots FROM gg_pet_progress_v173 WHERE account_id=$1',[id])).rows[0];
    const p=profile(Number(s?.experience??0),s?.slots??undefined);
    const rows=(await c.query("SELECT instance_id AS \"instanceId\",code,category,level FROM gg_v13_inventory WHERE account_id=$1 AND category IN ('lasers','shields','petGear')",[id])).rows;
    const r=repairPlan(row.equipment,configs,rows,p);
    if(r.changed){
     await c.query('INSERT INTO gg_pvp_pet_repair_backup_rc8502(account_id,old_equipment,new_equipment,added_items) VALUES($1,$2::jsonb,$3::jsonb,$4::jsonb)',[id,JSON.stringify(row.equipment),JSON.stringify(r.equipment),JSON.stringify(r.inserted)]);
     for(const x of r.inserted)await c.query('INSERT INTO gg_v13_inventory(account_id,instance_id,category,code,level) VALUES($1,$2,$3,$4,$5)',[id,x.instanceId,x.category,x.code,x.level]);
     await c.query('UPDATE gg_pet_equipment_v173 SET equipment=$2::jsonb WHERE account_id=$1',[id,JSON.stringify(r.equipment)]);
    }
    await c.query('COMMIT');
    if(r.changed){totals.accounts++;for(const k of ['replaced','added','removed'])totals[k]+=r.counts[k];}
   }catch(e){await c.query('ROLLBACK').catch(()=>{});totals.errors++;console.error('RC8502 PVP PET: error de reparacion',e.code||e.message);}
   finally{c.release();}
  }
  console.log('RC8502 PVP PET: '+JSON.stringify(totals));return totals;
 }
 module.exports={repairPlan,repairAll};
})();
