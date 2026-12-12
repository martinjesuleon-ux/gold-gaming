// GG_RC100_COOPERATIVE
'use strict';
// GG_SPACEBALL_MISSION_V335
let missionHookV335=null;

function setMissionHookV335(fn){
 missionHookV335=typeof fn==='function'?fn:null;
}

function missionCreditV335(id,type,count){
 if(!missionHookV335||!id||!Number.isSafeInteger(count)||count<=0)return;
 try{
  missionHookV335(id,type,count);
 }catch(error){
  console.error('SPACEBALL MISSION',error.message);
 }
}

const crypto=require('node:crypto');
const {physicalPortals239}=require('./maps-v14');
const RULES=Object.freeze({map:'4-4',goalRadius:150,resetMs:10000,scoreLimit:20,durationMs:3600000,boxCount:15,boxTtl:300000,range:600,pushPx:30,coastMs:3000});
const PUSH=Object.freeze({'LCB-10':1,'MCB-25':2,'MCB-50':3,'UCB-100':4,'RSB-75':6});
const REWARDS=Object.freeze({'RSB-75':[100,500],gateEnergy:[10,20],jumpVouchers:[1,5],repairVouchers:[1,5],credits:[5000,50000],uridium:[500,1000]});
const fail=message=>Object.assign(Error(message),{status:400});
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function createGame(now=Date.now(),w=12000,h=8000){
 const surrounding=physicalPortals239('4-4',w,h).filter(p=>/^(?:[123]-5|4-[123])$/.test(p.to));
 const goals=surrounding.filter(p=>/^[123]-5$/.test(p.to)).map(p=>({company:Number(p.to[0]),x:p.x,y:p.y}));
 if(goals.length!==3)throw Error('Porterías no disponibles');
 const spawn={x:w/2,y:h/2};
 return {id:crypto.randomUUID(),w,h,goals,spawn,ball:{...spawn},damage:new Map(),leader:null,scores:{1:0,2:0,3:0},boxes:new Map(),resetAt:0,active:true,startedAt:now,endAt:now+RULES.durationMs};
}
function rewards(random=Math.random){return Object.fromEntries(Object.entries(REWARDS).map(([k,[a,b]])=>[k,a+Math.floor(clamp(random(),0,.999999999)*(b-a+1))]));}
function advance(g,now=Date.now()){
 for(const [id,b] of g.boxes)if(now>=b.expires&&!b.pending)g.boxes.delete(id);
 if(!g.active)return;
 if(now>=g.endAt){g.active=false;return;}
 const m=g.motion;
 if(!m)return;
 const elapsed=Math.max(0,Math.min(now,m.until)-m.at);
 if(now>m.until&&(!elapsed||m.at>=m.until)){
  const d=dist(g.ball,g.spawn),step=60*(now-Math.max(m.at,m.until))/1000;
  const fraction=d?Math.min(1,step/d):1;
  g.ball={x:g.ball.x+(g.spawn.x-g.ball.x)*fraction,y:g.ball.y+(g.spawn.y-g.ball.y)*fraction};
  m.at=now;g.damage.clear();g.leader=null;
  if(fraction===1)g.motion=null;
  return;
 }
 if(!elapsed)return;
 const goal=g.leader.company===0
  ? {company:0,x:g.w*0.4375,y:g.h*0.625}
  : g.goals.find(p=>p.company===g.leader.company);
 const dx=goal.x-g.ball.x,dy=goal.y-g.ball.y,d=Math.hypot(dx,dy);
 const step=m.speed*elapsed/1000;
 const fraction=d?Math.min(1,step/d):1;
 g.ball={x:g.ball.x+dx*fraction,y:g.ball.y+dy*fraction};
 m.at+=elapsed;
 if(d-step>RULES.goalRadius){
  if(now>m.until)return advance(g,now);
  return;
 }
 if(goal.company===0){
  g.cooperativeGoals=(g.cooperativeGoals||0)+1;
 }else{
  g.scores[goal.company]++;
 }
 for(const [accountId,entry] of g.damage){
       if(goal.company!==0&&entry.company!==goal.company)continue;

       const recent=(entry.hits||[]).some(
        h=>now-h.at<RULES.coastMs
       );

       if(recent&&entry.pilotId){
        missionCreditV335(accountId,'event-kill',1);
       }
      }

      const boxCount=goal.company===0?30:RULES.boxCount;
 const rotation=m.random()*Math.PI*2;
 const maxRadius=Math.max(0,Math.min(goal.x,g.w-goal.x,goal.y,g.h-goal.y)-24);
 for(let i=0;i<boxCount;i++){
  const angle=rotation+(i+m.random()*.45)*Math.PI*2/boxCount,id=crypto.randomUUID();
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const minRadius=maxRadius*.78;
  const radius=minRadius+m.random()*(maxRadius-minRadius);
  g.boxes.set(id,{id,x:goal.x+radius*dx,y:goal.y+radius*dy,expires:now+RULES.boxTtl,rewards:rewards(m.random)});
 }
 if(g.scores[goal.company]>=RULES.scoreLimit)g.active=false;
 g.ball={...g.spawn};g.damage.clear();g.leader=null;g.motion=null;
 return {scorer:goal.company,cooperative:goal.company===0};
}
function validateShot(g,p,code,now=Date.now()){
 advance(g,now);if(!g.active||g.resetAt||p?.zone!==RULES.map||![1,2,3].includes(p.company)||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Object.hasOwn(PUSH,code))throw fail('Disparo inválido');
 const d=dist(p,g.ball);if(d>RULES.range||d<1)throw fail('Fuera de alcance');
 return d;
}
function shot(g,p,code,now=Date.now(),random=Math.random,damage=PUSH[code]){
 validateShot(g,p,code,now);
 if(!Number.isSafeInteger(damage)||damage<=0)throw fail('Daño inválido');
 const key=p.accountId||p.id||p.company;
 const previous=g.damage.get(key);
 const hits=previous?.company===p.company&&Array.isArray(previous.hits)?previous.hits:[];
 hits.push({at:now,damage,push:PUSH[code]});
 g.damage.set(key,{company:p.company,hits,pilotId:p.id});
 const totals=new Map();
 for(const [pilot,entry] of g.damage){
  entry.hits=(entry.hits||[]).filter(hit=>now-hit.at<RULES.coastMs);
  if(!entry.hits.length){g.damage.delete(pilot);continue;}
  const score=totals.get(entry.company)||{company:entry.company,total:0,push:0};
  for(const hit of entry.hits){score.total+=hit.damage;score.push=Math.max(score.push,hit.push);}
  totals.set(entry.company,score);
 }
 let leader=totals.get(g.leader?.company);
 for(const score of totals.values())if(!leader||score.total>leader.total)leader=score;
 if(totals.size===3){
  leader={
   company:0,
   total:[...totals.values()].reduce((n,v)=>n+v.total,0),
   push:Math.max(...[...totals.values()].map(v=>v.push))
  };
 }
 g.leader=leader;

      if(p.accountId&&!p.godMode){
       missionCreditV335(
        p.accountId,'event-damage',damage
       );
      }
 g.motion={at:now,until:now+RULES.coastMs,speed:leader.push*RULES.pushPx/2,random};
 return {goal:null,ball:g.ball};
}
function view(g,now=Date.now()){advance(g,now);return {id:g.id,map:RULES.map,active:g.active,endAt:g.endAt,ball:!g.active||g.resetAt?null:g.ball,controlCompany:g.leader?.company??null,
 cooperative:g.leader?.company===0,
 cooperativeGoals:g.cooperativeGoals||0,
 cooperativePortal:{x:g.w*0.4375,y:g.h*0.625},
 cooperativePilots:g.leader?.company===0?[...g.damage.values()].map(v=>v.pilotId).filter(Boolean):[],goals:g.goals,scores:{...g.scores},resetAt:g.resetAt,boxes:[...g.boxes.values()].map(({id,x,y,expires})=>({id,x,y,expires}))};}
function reserveBox(g,p,id,now=Date.now()){const b=g?.boxes.get(id);if(!b||b.pending||now>=b.expires||p?.zone!=='4-4'||p.deadUntil||p.godMode||dist(p,b)>52)return null;b.pending=p.accountId;return b;}
function releaseBox(g,b,success){if(g.boxes.get(b.id)!==b)return;if(success)g.boxes.delete(b.id);else delete b.pending;}
function preview(){return {rules:RULES,push:PUSH,rewards:REWARDS,enabled:process.env.GG_SPACEBALL_ENABLED==='1',claimsEnabled:process.env.GG_SPACEBALL_ENABLED==='1'&&process.env.GG_SPACEBALL_CLAIMS_ENABLED==='1'};}
module.exports={setMissionHookV335,RULES,PUSH,REWARDS,createGame,advance,shot,validateShot,rewards,view,preview,reserveBox,releaseBox};
