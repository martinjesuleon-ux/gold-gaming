'use strict';
function start(now){return {start:now,end:now+22000,reasons:{},samples:0,lastSample:-Infinity,shots:[],attempts:[],damage:0,dbMs:[],canceled:0};}
function live(p,now){const t=p?.combatTrace;return t&&now<=t.end?t:null;}
function sample(p,n,now,interval,queue,range){
 const t=live(p,now);if(!t||now-t.lastSample<200)return;t.lastSample=now;t.samples++;
 let reason='listo';
 if(p.deadUntil||p.hp<=0)reason='destruido';
 else if(p.gatePending||p.gateWaiting||p.logoutSaving)reason='transicion';
 else if(!p.attack)reason='ataque apagado';
 else if(!n)reason='sin objetivo';
 else if(range> (p.v13?600:650))reason='fuera de alcance';
 else if(p.reloadPending||p.reloadRequested)reason='recarga equipo';
 else if(p.shotPending)reason='transaccion disparo';
 else if(p.upgradePending)reason='transaccion habilidad';
 else if(queue)reason='cola manual';
 else if(now-p.lastShot<interval)reason='cadencia normal';
 t.reasons[reason]=(t.reasons[reason]||0)+1;
}
function mark(p,key,now,value){const t=live(p,now);if(!t)return;if(key==='damage'||key==='canceled'||key==='miss'||key==='blocked'||key==='protected'){t[key]=(t[key]||0)+1;return;}const a=t[key];if(Array.isArray(a)&&a.length<100)a.push(key==='dbMs'?Math.max(0,value):now-t.start);}
function report(t,now){if(!t)return null;const intervals=t.shots.slice(1).map((x,i)=>x-t.shots[i]);return {duration:Math.min(now,t.end)-t.start,samples:t.samples,reasons:t.reasons,shots:t.shots.length,attempts:t.attempts.length,damage:t.damage,canceled:t.canceled,miss:t.miss||0,blocked:t.blocked||0,protected:t.protected||0,intervals,dbMs:t.dbMs};}
module.exports={start,sample,mark,report};
