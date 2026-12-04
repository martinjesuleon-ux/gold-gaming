'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {mountOwnedDrones}=require('../auto-drones-rc111');
test('purchased Iris mounts in both configs without moving existing gear',()=>{
 const before=[{ship:['laser1'],drones:[{id:'old',items:['laser2']}]},['laser3']];
 const items=[{instanceId:'old',code:'iris',category:'drones'},{instanceId:'new',code:'iris',category:'drones'}];
 const r=mountOwnedDrones(before,items);
 assert.equal(r.changed,true);
 assert.deepEqual(r.configs,[{ship:['laser1'],drones:[{id:'old',items:['laser2']},{id:'new',items:[]}]},{ship:['laser3'],drones:[{id:'old',items:[]},{id:'new',items:[]}]}]);
 assert.equal(mountOwnedDrones(r.configs,items).changed,false);
 assert.equal(before[0].drones.length,1);
});
test('ignore non-drones and preserve untouched legacy configs',()=>{
 assert.deepEqual(mountOwnedDrones([[],[]],[{instanceId:'x',code:'LF-4',category:'lasers'}]),{configs:[[],[]],changed:false});
});
