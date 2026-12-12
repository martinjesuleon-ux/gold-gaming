'use strict';
// Mount acquired VANT in both independent configurations, retaining their gear.
function mountOwnedDrones(configs,items){
 const ids=items.filter(i=>i.category==='drones'&&['flax','iris','apis','zeus'].includes(i.code)).map(i=>i.instanceId);
 let changed=false;
 const next=configs.map(c=>{
  const old=Array.isArray(c)?{ship:c,drones:[]}:c;
  const mounted=new Set((old.drones||[]).map(d=>d.id));
  const missing=ids.filter(id=>!mounted.has(id));
  if(!missing.length)return c;
  if((old.drones||[]).length+missing.length>10)throw Error('Límite de VANT excedido');
  changed=true;return {...old,drones:[...(old.drones||[]),...missing.map(id=>({id,items:[]}))]};
 });
 return {configs:next,changed};
}
module.exports={mountOwnedDrones};
