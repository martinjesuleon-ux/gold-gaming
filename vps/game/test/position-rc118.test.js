'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {normalizePosition,capturePosition,restorePosition}=require('../position-rc118');
const maps={'1-1':{},'1-2':{}},world={w:12000,h:8000};
const pilot=()=>({company:1,zone:'1-2',x:1432.5,y:3298.25,angle:1.2,hp:100,dest:{x:6000,y:4100}});
test('reconnect restores exact coordinates heading and unfinished destination',()=>{
 const p=pilot(),saved=capturePosition(p,maps,world);p.x=6000;p.y=4000;p.dest=null;
 assert.equal(restorePosition(p,{map:saved.map,position:JSON.parse(JSON.stringify(saved.position))},world),true);
 assert.equal(p.x,1432.5);assert.equal(p.y,3298.25);assert.equal(p.angle,1.2);assert.deepEqual(p.dest,{x:6000,y:4100});
});
test('stationary pilot remains stationary on reconnect',()=>{
 const p=pilot();p.dest=null;const saved=capturePosition(p,maps,world);p.dest={x:200,y:200};
 assert.equal(restorePosition(p,{map:saved.map,position:saved.position},world),true);assert.equal(p.dest,null);
});
test('old accounts invalid positions and other maps fall back safely',()=>{
 const p=pilot();assert.equal(restorePosition(p,{map:'1-2'},world),false);
 assert.equal(restorePosition(p,{map:'1-1',position:p},world),false);
 assert.equal(normalizePosition({...p,x:NaN},world),null);
 assert.equal(normalizePosition({...p,y:9000},world),null);
 assert.equal(normalizePosition({...p,dest:{x:-1,y:100}},world).dest,null);
});
test('death and temporary combat instances never overwrite normal-map checkpoints',()=>{
 for(const flag of ['deadUntil','gate','gatePending','gateWaiting','ubaReturn','invasionReturn'])assert.equal(capturePosition({...pilot(),[flag]:true},maps,world),null);
 assert.equal(capturePosition({...pilot(),zone:'gate:x'},maps,world),null);
 assert.equal(capturePosition({...pilot(),hp:0},maps,world),null);
});
