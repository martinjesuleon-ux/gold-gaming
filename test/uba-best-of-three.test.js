'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createMatch,accept,advance,finishRound,RULES}=require('../uba-v126');
const {createArena,command,assignConfig,tickArenaPaid,viewArena}=require('../uba-arena-v128');
const pilots=[{id:'a',name:'A',level:14,maxHp:100,maxShield:40,damage:200,speed:500,lasers:1,activeConfig:0},{id:'b',name:'B',level:14,maxHp:100,maxShield:40,damage:200,speed:500,lasers:1}];
function duel(){const m=createMatch(...pilots,0);accept(m,'a',1);accept(m,'b',1);return m;}
test('best of three starts subsequent rounds automatically and retains a winner result',()=>{
 for(const winners of [['a','a'],['a','b','a']]){
  const m=duel();
  for(let i=0;i<winners.length;i++){assert.equal(m.phase,'countdown');assert.equal(m.round,i+1);advance(m,m.until);finishRound(m,winners[i],m.until-1);}
  assert.equal(m.phase,'finished');assert.equal(m.winner,'a');assert.equal(m.score[0],2);assert.ok(m.until>0);
 }
});
test('countdown allows movement, ammo and trusted configuration, but not shots',async()=>{
 const m=duel(),a=createArena(m,pilots,1);
 command(a,m,'a',{action:'move',x:900,y:800});command(a,m,'a',{action:'ammo',code:'MCB-50'});
 assert.throws(()=>command(a,m,'a',{action:'attack',on:true}),/comienzo/);
 const stats={config:1,maxHp:200,maxShield:80,damage:300,speed:400,absorption:.8,lasers:2};
 assignConfig(a,m,'a',stats);assert.equal(a.fighters[0].hp,200);assert.equal(a.fighters[0].shield,80);
 await tickArenaPaid(a,m,()=>{throw Error('paid during countdown');},101);
 assert.equal(a.fighters[0].x,340);assert.equal(viewArena(a,'a',m).fighters[0].config,1);assert.equal(viewArena(a,'b',m).fighters[0].config,undefined);
 advance(m,m.until);a.fighters[0].hp=60;a.fighters[0].shield=12;
 assignConfig(a,m,'a',{...stats,config:0,maxHp:300,maxShield:100});assert.equal(a.fighters[0].hp,60);assert.equal(a.fighters[0].shield,12);
});
test('death repairs both fighters for next countdown, preserves configuration and never changes regular pilots',async()=>{
 const m=duel();let a=createArena(m,pilots,1);advance(m,m.until);a.fighters[0].x=1000;a.fighters[1].x=1300;command(a,m,'a',{action:'attack',on:true});command(a,m,'a',{action:'ammo',code:'MCB-50'});
 await tickArenaPaid(a,m,async()=>({a:10}),15002,()=>.99);
 assert.equal(m.phase,'countdown');assert.equal(m.round,2);assert.equal(a.closed,true);a=createArena(m,a.fighters,15002);assert.ok(a.fighters.every(p=>p.hp===p.maxHp&&!p.attack));assert.equal(a.fighters[0].ammo,'MCB-50');assert.equal(pilots[1].hp,undefined);
});
test('simultaneous eliminations replay without counting a decisive round',()=>{const m=duel();advance(m,m.until);finishRound(m,null,m.until);assert.equal(m.round,1);assert.deepEqual(m.score,[0,0]);assert.equal(m.phase,'countdown');});
