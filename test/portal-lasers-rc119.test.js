'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {routes,portals,portalArrival}=require('../maps-v14');
const {capturePosition,restorePosition}=require('../position-rc118');
const {splitPilotShot,prepare,sample}=require('../public/projectiles-v238');
test('1-1 to 1-2 arrives at the return portal and reconnect restores it',()=>{
 const arrival=portalArrival({from:'1-1',to:'1-2'});
 assert.equal(arrival.portalId,'1-2>1-1');
 assert.equal(arrival.x,11350);assert.equal(arrival.y,4000);
 const world={w:12000,h:8000},maps={'1-2':{}},p={company:1,zone:'1-2',hp:100,angle:0,dest:null,...arrival};
 const saved=capturePosition(p,maps,world);p.x=6000;p.y=4000;
 assert.equal(restorePosition(p,{map:saved.map,position:saved.position},world),true);
 assert.equal(p.x,arrival.x);assert.equal(p.y,arrival.y);
});
test('all directed routes have a noncentral arrival and reverse portals take priority',()=>{
 for(const r of routes){
  const a=portalArrival(r),reverse=portals(r.to).find(p=>p.to===r.from);
  assert.ok(a&&a.x>=25&&a.x<=11975&&a.y>=25&&a.y<=7975);
  assert.ok(a.x!==6000||a.y!==4000);
  if(reverse){assert.equal(a.x,reverse.x);assert.equal(a.y,reverse.y);}
 }
});
test('pilot salvo uses two forward cannon positions and two visible target-side endpoints',()=>{
 const shot={kind:'player',pilotShot:true,ship:'goliath',x:100,y:100,tx:400,ty:100,born:1000,ammo:'MCB-50'};
 const pair=splitPilotShot(shot,{x:100,y:100,a:0},{x:400,y:100});
 assert.equal(pair.length,2);assert.equal(pair[0].x,126);assert.equal(pair[1].x,126);
 assert.equal(pair[0].y,90);assert.equal(pair[1].y,110);
 for(const p of pair){assert.equal(p.tx,384);assert.equal(prepare(p).impact,220);assert.equal(prepare(p).trail,58);assert.ok(sample(p,1150).impact!==null);}
 assert.equal(splitPilotShot({...shot,pilotShot:false}).length,1);
 assert.equal(splitPilotShot({...shot,kind:'boss'}).length,1);
});
test('cannon geometry rotates with rendered heading, without mutating the shot',()=>{
 const shot={kind:'player',pilotShot:true,ship:'goliath',x:100,y:100,tx:100,ty:400,born:1000};
 const original=JSON.stringify(shot),pair=splitPilotShot(shot,{x:100,y:100,a:Math.PI/2},{x:100,y:400});
 assert.ok(Math.abs(pair[0].y-126)<1e-8);assert.ok(Math.abs(pair[1].y-126)<1e-8);
 assert.ok(Math.abs(pair[0].x-pair[1].x)>19);assert.equal(JSON.stringify(shot),original);
});
