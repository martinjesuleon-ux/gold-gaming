'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {followGoal}=require('../npc-follow-rc149');
const p={godAllowed:true,npcFollow:true,attack:true,target:'n',hp:100,x:0,y:0};
const n={id:'n',hp:100,x:650,y:0};
const opts={sameZone:true,protectedZone:false};
test('follow restores range with a buffer and respects hysteresis',()=>{assert.deepEqual(followGoal(p,n,1000,opts),{x:220,y:0});assert.equal(followGoal(p,{...n,x:480},1000,opts),null);assert.deepEqual(followGoal({...p,npcFollowTracking:true},{...n,x:480},1000,opts),{x:50,y:0});assert.equal(followGoal({...p,npcFollowTracking:true},{...n,x:430},1000,opts),null);});
test('manual movement, stop attack, and disabled mode have priority',()=>{for(const changes of [{dest:{x:20,y:20}},{npcFollowManualUntil:1100},{attack:false},{npcFollow:false},{godAllowed:false},{target:'other'}])assert.equal(followGoal({...p,...changes},n,1000,opts),null);});
test('no chase in protected zones, across maps, during transitions or far away',()=>{for(const changes of [{sameZone:false},{protectedZone:true}])assert.equal(followGoal(p,n,1000,{...opts,...changes}),null);for(const changes of [{deadUntil:1200},{hp:0},{gatePending:true},{gateWaiting:true},{logoutRequest:{}},{logoutSaving:true}])assert.equal(followGoal({...p,...changes},n,1000,opts),null);for(const changes of [{hp:0},{gateShielded:true},{x:2000},{x:NaN}])assert.equal(followGoal(p,{...n,...changes},1000,opts),null);});
