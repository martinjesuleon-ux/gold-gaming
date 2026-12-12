'use strict';
const ABILITIES={
 aegis:[
 {id:'repair-hp',name:'Reparar PV',duration:7000,cooldown:90000},
 {id:'repair-shield',name:'Reparar escudo',duration:5000,cooldown:30000},
 {id:'repair-pod',name:'Cápsula de reparación',duration:10000,cooldown:120000}],
 citadel:[
 {id:'draw-fire',name:'Atraer fuego',duration:5000,cooldown:40000},
 {id:'fortify',name:'Atrincherarse',duration:10000,cooldown:360000},
 {id:'protect',name:'Protección',duration:10000,cooldown:60000},
 {id:'travel',name:'Viaje',duration:5000,cooldown:45000}],
 spearhead:[
 {id:'recon',name:'Reconocimiento',duration:30000,cooldown:90000},
 {id:'jam',name:'JAM-X',duration:8000,cooldown:180000},
 {id:'mark',name:'Marca de objetivo',duration:15000,cooldown:90000},
 {id:'ultimate-cloak',name:'Camuflaje Definitivo',duration:15000,cooldown:300000}],
 cyborg:[
 {id:'singularity-ii',name:'Singularidad II',duration:30000,cooldown:270000}]
};
const DESIGN_ABILITIES={Diminisher:{id:'weaken',name:'Debilitar escudos',duration:15000,cooldown:90000},Sentinel:{id:'fortress',name:'Fortaleza',duration:35000,cooldown:180000},Solace:{id:'nano-repair',name:'Nano-Clúster de reparación',duration:0,cooldown:90000},Spectrum:{id:'prism',name:'Escudo prismático',duration:10000,cooldown:180000},Venom:{id:'singularity',name:'Singularidad II',duration:35000,cooldown:120000},Lightning:{id:'afterburner',name:'Postcombustión',duration:5000,cooldown:180000}};
function definitions(p){const d=DESIGN_ABILITIES[p.design];return [...(ABILITIES[p.ship]||[]),...(d&&p.ship===(p.design==='Lightning'?'vengeance':'goliath')?[d]:[])];}
function active(p,id,now){return (p.abilities?.[id]?.until||0)>now;}
function activate(p,id,now,extra={}){
 const a=definitions(p).find(x=>x.id===id);
 if(!a)throw Error('Habilidad no disponible para esta nave');
 if(p.jamUntil>now)throw Error('Habilidades bloqueadas por JAM-X');
 if((p.abilities?.[id]?.readyAt||0)>now)throw Error('Habilidad en recarga');
 p.abilities??={};
 const scale=p.design==='aegis-elite'?(id==='repair-hp'?.9:id==='repair-shield'?.8:1):1;
 return p.abilities[id]={until:now+a.duration,readyAt:now+Math.round(a.cooldown*scale),...extra};
}
function heal(v,kind,amount){const max=kind==='hp'?v.maxHp:v.maxShield;v[kind]=Math.min(max,v[kind]+amount);}
function speedFactor(p,now){return active(p,'fortify',now)?0:active(p,'travel',now)||active(p,'afterburner',now)?1.5:1;}
function incoming(p,now){return active(p,'fortify',now)?.5:1;}
function breakCloak(p){p.cloaked=false;if(p.abilities?.['ultimate-cloak'])p.abilities['ultimate-cloak'].until=0;}
// RC104 · Singularidad II de Cyborg. Implementación independiente de la Singularidad de Venom.
// Parámetro ajustado: incremento por impacto 300 -> 29300/117 (~250,43). Con +300 el total sería 329.800.
const SINGULARITY_II=Object.freeze({id:'singularity-ii',duration:30000,cooldown:270000,intervalMs:1000,impacts:30,initial:6900,cap:13600,total:315000,stepNum:29300,stepDen:117});
function singularityIISchedule(c=SINGULARITY_II){
 const out=[];for(let k=0;k<c.impacts;k++)out.push(Math.min(c.cap,c.initial+Math.round(k*c.stepNum/c.stepDen)));
 return out;
}
const SINGULARITY_II_DAMAGE=Object.freeze(singularityIISchedule());
function singularityIIStart(p,target,now,zone){return {target:target?.id,zone,next:now,ticks:0,dealt:0};}
function cancelSingularityII(p,reason){const s=p?.abilities?.['singularity-ii'];if(!s)return false;s.until=0;s.cancelled=reason;return true;}
// Devuelve los impactos que corresponden en este instante y el motivo de cancelación, si lo hay.
// env: {zone,portalProtected,safe,immune,gateShielded,sameZone,canPvp}
function singularityIITick(p,effect,n,now,env){
 const hits=[];
 const cancel=reason=>{effect.until=0;effect.cancelled=reason;return {hits,cancelled:reason};};
 if(!n||n.hp<=0)return cancel('target-lost');
 if(p.deadUntil||p.hp<=0)return cancel('attacker-dead');
 if(p.target!==effect.target)return cancel('target-change');
 if(p.jamUntil>now)return cancel('jamx');
 if(env.portalProtected||p.gatePending||p.gateWaiting||p.gate||env.zone!==effect.zone)return cancel('portal');
 if(env.safe||env.immune||env.gateShielded||!env.sameZone||!env.canPvp)return cancel('invalid-target');
 let hp=n.hp;
 while(now>=effect.next&&effect.ticks<SINGULARITY_II_DAMAGE.length&&hp>0){
  const damage=Math.min(hp,SINGULARITY_II_DAMAGE[effect.ticks]);
  effect.ticks++;effect.next+=SINGULARITY_II.intervalMs;effect.dealt=(effect.dealt||0)+damage;hp-=damage;hits.push(damage);
 }
 if(hp<=0)effect.until=0;
 return {hits,cancelled:null};
}
module.exports={ABILITIES,DESIGN_ABILITIES,definitions,active,activate,heal,speedFactor,incoming,breakCloak,SINGULARITY_II,SINGULARITY_II_DAMAGE,singularityIISchedule,singularityIIStart,singularityIITick,cancelSingularityII};
