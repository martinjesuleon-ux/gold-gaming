'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {laserInterval,canRunBackground,preservePassiveAttack}=require('../laser-cadence-rc147');
const ammo=[{id:'UCB-100',intervalMs:1000},{id:'RSB-75',intervalMs:3000}];
test('configured intervals are unchanged',()=>{assert.equal(laserInterval({v13:true,ammo:'UCB-100'},ammo),1000);assert.equal(laserInterval({v13:true,ammo:'RSB-75'},ammo),3000);assert.equal(laserInterval({},ammo),450);});
test('background tasks yield as next shot approaches',()=>{const p={attack:true,lastShot:1000};assert.equal(canRunBackground(p,1700,1000),true);assert.equal(canRunBackground(p,1750,1000),false);assert.equal(canRunBackground(p,2000,1000),false);assert.equal(canRunBackground({...p,attack:false},2000,1000),true);});
test('passive refresh preserves ongoing attack, not stopped or unequipped attacks',()=>{const p={attack:true,target:'n'};assert.equal(preservePassiveAttack(p,false,{lasers:15}),true);assert.equal(preservePassiveAttack(p,true,{lasers:15}),false);assert.equal(preservePassiveAttack({...p,attack:false},false,{lasers:15}),false);assert.equal(preservePassiveAttack(p,false,{lasers:0}),false);});
