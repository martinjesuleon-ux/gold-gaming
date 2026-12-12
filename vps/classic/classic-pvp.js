'use strict';
const {randomUUID}=require('node:crypto');
const catalog=require('./data/catalog-v13.json');
const {GEARS}=require('./pet-gear-levels-v177');
const {levels}=require('./data/pet-progression-v173.json');
const enabled=process.env.GG_SERVER_MODE==='classic-pvp';
const unlimitedCodes=[...new Set([
 ...['ammo','rockets','specialRockets','launcherAmmo','mines'].flatMap(category=>catalog[category].map(item=>item.id)),
 'xenomit','seprom','promerium','pet-fuel'
])];
async function checkDatabase(c){
 await c.query("CREATE TABLE IF NOT EXISTS gg_server_mode (singleton boolean PRIMARY KEY CHECK(singleton), mode text NOT NULL)");
 const {rows}=await c.query('SELECT mode FROM gg_server_mode');
 const mode=enabled?'classic-pvp':'gold';
 if(rows.length){
  if(rows[0].mode!==mode)throw Error('La base de datos pertenece a otro servidor');
  return;
 }
 if(enabled&&(await c.query('SELECT 1 FROM accounts LIMIT 1')).rowCount)throw Error('Clásico requiere una base independiente sin cuentas');
 await c.query('INSERT INTO gg_server_mode VALUES(true,$1)',[mode]);
}
async function ready(pool){
 if(!enabled)return;
 const codes=unlimitedCodes.map(code=>"'"+code.replaceAll("'","''")+"'").join(',');
 await pool.query(`CREATE OR REPLACE FUNCTION gg_classic_keep_stock() RETURNS trigger LANGUAGE plpgsql AS $$
 BEGIN
  IF OLD.code IN (${codes}) AND NEW.quantity < OLD.quantity THEN NEW.quantity := OLD.quantity; END IF;
  RETURN NEW;
 END; $$;
 CREATE OR REPLACE TRIGGER gg_classic_keep_stock BEFORE UPDATE OF quantity ON gg_v13_ammo
 FOR EACH ROW EXECUTE FUNCTION gg_classic_keep_stock();`);
}
async function provision(c,id){
 await c.query("UPDATE player_progress SET level=20,experience=2621440000 WHERE account_id=$1",[id]);
 const items=[
  ['ships','goliath',1,1],
  
  ['lasers','LF-4',60,16],['shields','SG3N-B03',40,16],['engines','G3N-7900',15,1],
  ['drones','iris',8,16],['drones','apis',1,16],['drones','zeus',1,16],
  ['launchers','HST-2',2,1],['robots','REP-4',1,1],['pet','pet-10',1,1],
  ...['Havoc','Hercules','Spartan'].map(code=>['drone-designs',code,10,1]),
  ...Object.keys(GEARS).map(code=>['petGear',code,1,3])
 ];
 const inventory=items.flatMap(([category,code,count,level])=>Array.from({length:count},()=>({
  instance_id:randomUUID(),category,code,level,drone_points:category==='drones'?3100:0
 })));
 await c.query(`INSERT INTO gg_v13_inventory(account_id,instance_id,category,code,level,drone_points)
 SELECT $1,instance_id,category,code,level,drone_points FROM jsonb_to_recordset($2::jsonb)
 AS i(instance_id uuid,category text,code text,level integer,drone_points integer)`,[id,JSON.stringify(inventory)]);
 await c.query(`INSERT INTO gg_v13_ammo(account_id,code,quantity)
 SELECT $1,code,CASE WHEN code='pet-fuel' THEN 50000 ELSE 1000000000 END FROM unnest($2::text[]) AS stock(code)`,[id,unlimitedCodes]);
 const top=levels.at(-1);
 const slots=Object.fromEntries(['laser','generator','gear','protocol'].map(key=>[key,top[key]]));
 await c.query('INSERT INTO gg_pet_progress_v173(account_id,experience,slots,paid_hull_tier) VALUES($1,$2,$3::jsonb,$4)',[id,top.experience,JSON.stringify(slots),top.level]);
}
module.exports={enabled,checkDatabase,ready,provision};
