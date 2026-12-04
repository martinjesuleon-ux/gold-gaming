'use strict';
const {npcInteraction,npcCanFire,npcAttackRange}=require('./gate-npc-v196');
// One projection per entity and one common snapshot per occupied zone per broadcast.
function buildZoneSnapshots({players,npcs,mines,boxes,boxesForZone,zoneOf,publicPlayer,isHidden,common}){
 const zones=new Map();
 for(const p of players){const zone=zoneOf(p);let z=zones.get(zone);if(!z){z={viewers:[],visible:[],hidden:new Map(),npcs:[],mines:[],boxes:[]};zones.set(zone,z);}const view=publicPlayer(p);z.viewers.push(p);if(isHidden(p))z.hidden.set(p.id,{view,index:z.visible.length});else z.visible.push(view);}
 for(const n of npcs){const z=zones.get(zoneOf(n));if(z){const {dest,lastShot,damage,reward,speed,lastHit,target,zone,combatAI,navigation,flightSlot,aiSpeed,provokedBy,...view}=n;if(target&&npcCanFire(n,{id:target})){view.target=target;view.attack=true;}if(combatAI&&target){view.ai={mode:combatAI.mode,profile:combatAI.profile,delay:combatAI.reaction,step:combatAI.step,speed:aiSpeed||0,baseSpeed:speed,interaction:npcInteraction(n),armed:npcCanFire(n,{id:target}),range:npcAttackRange(n)};}z.npcs.push(view);}}
 for(const m of mines){const z=zones.get(m.zone);if(z){const {id,x,y,code,armedAt}=m;z.mines.push({id,x,y,code,armedAt});}}
 if(boxesForZone){for(const [zone,z] of zones)for(const b of boxesForZone(zone)){if(b.zone!==zone)continue;const {id,x,y,kind}=b;z.boxes.push({id,x,y,kind});}}
 else for(const b of boxes){const z=zones.get(b.zone);if(z){const {id,x,y,kind}=b;z.boxes.push({id,x,y,kind});}}
 for(const [zone,z] of zones){z.common={...common(zone),npcs:z.npcs,mines:z.mines,boxes:z.boxes};}
 return zones;
}
function snapshotFor(z,viewer){if(!z.hidden.size)return {...z.common,players:z.visible};const own=z.hidden.get(viewer.id);return {...z.common,players:own?[...z.visible.slice(0,own.index),own.view,...z.visible.slice(own.index)]:z.visible};}
module.exports={buildZoneSnapshots,snapshotFor};
