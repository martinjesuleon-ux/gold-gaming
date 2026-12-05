'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {createLobby,advance:advanceUBA,forfeit:forfeitUBA,expireOffer,accept}=require('../uba-v126');
const {createArena,assignConfig:assignUBAConfig,command:arenaCommand,tickArenaPaid,viewArena}=require('../uba-arena-v128');
const source=fs.readFileSync(require.resolve('../server.js'),'utf8');
const block=source.slice(source.indexOf(' const liveUBA='),source.indexOf(' const zoneOf=',source.indexOf(' const liveUBA=')));
test('server arena stays on the same map until final result and settles exactly once',async()=>{
 const old1=process.env.GG_UBA_LOBBY_ENABLED,old2=process.env.GG_UBA_COMBAT_ENABLED;
 process.env.GG_UBA_LOBBY_ENABLED=process.env.GG_UBA_COMBAT_ENABLED='1';
 try{
 for(const winners of [['a','a'],['a','b','a']]){
  const p=id=>({id,accountId:id,name:id,level:14,zone:'1-1',x:300,y:800,maxHp:100,maxShield:0,hp:100,shield:0,damage:1000,speed:500,lasers:1});
  const players=new Map([['a',p('a')],['b',p('b')]]),ubaLobby=createLobby(),arenas=new Map(),pending=new Set(),ubaSettling=new Set(),events=[],settled=[];
  const io={sockets:{sockets:new Map()},to:id=>({emit:(type,data)=>events.push({id,type,data})})};
  const accounts={ubaAuthorizeAmmo:async(key,plans)=>Object.fromEntries(plans.map(p=>[p.accountId,50])),ubaSettle:async(...args)=>{settled.push(args);return {winnerScore:60,loserScore:50};},combatLoadout:async(id,active)=>({active,maxHp:200,maxShield:20,damage:1000,speed:600,absorption:.8,lasers:1})};
  const context={players,ubaLobby,arenas,pending,ubaSettling,io,accounts,createArena,assignUBAConfig,tickArenaPaid,viewArena,advanceUBA,forfeitUBA,expireOffer,crypto:require('node:crypto'),ubaEligible:()=>true,MAPS:{'1-1':{}},safeZone:()=>true,setPetMode:()=>{},changeMap:(p,z,pos)=>{p.zone=z;p.x=pos.x;p.y=pos.y;},closing:false,applyLoadout:(p,l)=>Object.assign(p,l)};
  const {tickUBA,changeUBAConfig}=new Function(...Object.keys(context),block+';return {tickUBA,changeUBAConfig};')(...Object.values(context));
  const now=Date.now();ubaLobby.enqueue(players.get('a'),now);const m=ubaLobby.enqueue(players.get('b'),now);accept(m,'a',now);accept(m,'b',now);
  async function tick(t){tickUBA(t);await Promise.all([...pending]);}
  await tick(now+1);assert.equal(arenas.get(m.id).round,1);assert.ok([...players.values()].every(p=>p.zone==='uba:'+m.id));
  await changeUBAConfig(m,arenas.get(m.id),players.get('a'),1);assert.equal(arenas.get(m.id).fighters[0].config,1);
  for(let i=0;i<winners.length;i++){
   const t=m.until;await tick(t);let arena=arenas.get(m.id);assert.equal(m.phase,'fight');assert.equal(arena.round,i+1);arena.fighters[0].x=1000;arena.fighters[1].x=1300;arenaCommand(arena,m,winners[i],{action:'attack',on:true});arena.fighters.find(p=>p.id===winners[i]).lastShot=t-5000;
   // Make the test deterministic, regardless of ammo miss randomness.
   const loser=arena.fighters.find(p=>p.id!==winners[i]);loser.hp=0;
   await tick(t+100);
   assert.ok([...players.values()].every(p=>p.zone==='uba:'+m.id));
   if(i<winners.length-1){assert.equal(m.phase,'countdown');assert.equal(arenas.get(m.id).round,i+2);assert.ok(arenas.get(m.id).fighters.every(p=>p.hp===p.maxHp));assert.equal(arenas.get(m.id).fighters[0].config,1);assert.equal(events.filter(e=>e.type==='v129:arena'&&e.data===null).length,0);}
  }
  assert.equal(m.phase,'finished');assert.equal(m.winner,'a');assert.equal(settled.length,0);await tick(m.until-1);assert.equal(settled.length,0);await tick(m.until);await tick(m.until+1000);assert.equal(settled.length,1);assert.ok([...players.values()].every(p=>p.zone==='1-1'&&!p.ubaReturn));assert.equal(events.filter(e=>e.type==='v129:arena'&&e.data===null).length,2);
 }
 }finally{if(old1===undefined)delete process.env.GG_UBA_LOBBY_ENABLED;else process.env.GG_UBA_LOBBY_ENABLED=old1;if(old2===undefined)delete process.env.GG_UBA_COMBAT_ENABLED;else process.env.GG_UBA_COMBAT_ENABLED=old2;}
});
