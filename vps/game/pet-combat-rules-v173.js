'use strict';
// No XP percentage is assumed from the reference table. Missing/invalid settings disable grants.
function xpPercent(raw){
 if(typeof raw==='string')raw=raw.trim();
 if(typeof raw!=='string'||!/^\d{1,3}$/.test(raw))return 0;
 const n=Number(raw);return n>=1&&n<=100?n:0;
}
function eligibleForNpcXp(p,now,allowGate=false){
 return !!p&&!p.deadUntil&&p.hp>0&&!p.godMode&&!p.oneShot&&(allowGate||!p.gate)&&!p.gatePending&&!p.ubaReturn&&!p.invasionReturn&&['passive','guard','loot','combo-guard'].includes(p.petMode)&&p.petUntil>now&&!p.petVitals?.destroyed;
}
function petXpFromReward(xp,eligible,raw){
 const percent=xpPercent(raw);
 if(!eligible||!percent||!Number.isSafeInteger(xp)||xp<=0)return 0;
 return Number(BigInt(xp)*BigInt(percent)/100n);
}
// Guard defends its owner independently of their selected target or firing state.
function guardTarget(p,n,now,range){
 if(!p||!['guard','combo-guard'].includes(p.petMode)||p.petUntil<=now||p.hp<=0||p.deadUntil||p.gatePending||p.gateWaiting||p.ubaReturn||p.invasionReturn||p.petVitals?.destroyed||p.safe||!n||n.target!==p.id||p.zone!==n.zone||n.hp<=0||n.gateShielded||n.accountId||n.godMode||n.empUntil>now||!Number.isFinite(range)||range<=0)return false;
 const pursuing=p.petLastHitNpc===n.id;
 if(!pursuing&&(!Number.isFinite(n.lastShot)||now-n.lastShot>2500||n.lastShot>now))return false;
 return Math.hypot(p.petX-n.x,p.petY-n.y)<=range&&Math.hypot(p.x-n.x,p.y-n.y)<=range;
}
function selectGuardTarget(p,npcs,now,range){
 let best=null,dist=Infinity;
 for(const n of npcs){if(!guardTarget(p,n,now,range))continue;if(n.id===p.petLastHitNpc)return n;const d=Math.hypot(p.petX-n.x,p.petY-n.y);if(d<dist){best=n;dist=d;}}
 return best;
}
// Experimental NPC retaliation: only the NPC recently hit by this guard PET may target it.
function npcRetaliatesAgainstPet(p,n,now){
 return !!p?.petVitals?.enabled&&!p.petVitals.destroyed&&!p.petDamagePending&&p.petLastHitNpc===n?.id&&Number.isFinite(p.petLastAttackAt)&&now>=p.petLastAttackAt&&now-p.petLastAttackAt<=3000&&guardTarget(p,n,now,460);
}
// Only recent server-confirmed hostile pilot actions qualify; a selected target alone is insufficient.
function recordPilotAggression(victim,attacker,now){
 if(!victim||!attacker||victim===attacker||!attacker.id||!Number.isFinite(now))return;
 const recent=victim.petAggressors instanceof Map?victim.petAggressors:(victim.petAggressors=new Map());
 for(const [id,at] of recent)if(now-at>5000)recent.delete(id);
 recent.set(attacker.id,now);
}
function pilotGuardTarget(p,n,now,range,eligible){
 if(!p||!n||p===n||!['guard','combo-guard'].includes(p.petMode)||p.petUntil<=now||p.hp<=0||p.deadUntil||p.gate||p.gatePending||p.gateWaiting||p.ubaReturn||p.invasionReturn||p.petVitals?.destroyed||p.safe||p.petTradePending||p.zone!==n.zone||n.hp<=0||n.deadUntil||n.godMode||n.cloaked||!Number.isFinite(range)||range<=0)return false;
 const at=p.petAggressors?.get(n.id);
 return Number.isFinite(at)&&now>=at&&now-at<=5000&&Math.hypot(p.petX-n.x,p.petY-n.y)<=range&&Math.hypot(p.x-n.x,p.y-n.y)<=range&&eligible(p,n);
}
function selectPilotGuardTarget(p,pilots,now,range,eligible){
 let best=null,dist=Infinity;
 for(const n of pilots){if(!pilotGuardTarget(p,n,now,range,eligible))continue;const d=Math.hypot(p.petX-n.x,p.petY-n.y);if(d<dist){best=n;dist=d;}}
 return best;
}
module.exports={xpPercent,eligibleForNpcXp,petXpFromReward,guardTarget,selectGuardTarget,npcRetaliatesAgainstPet,recordPilotAggression,pilotGuardTarget,selectPilotGuardTarget};
