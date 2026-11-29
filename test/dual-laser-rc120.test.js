'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {pairedPilotGeometry,drawPairedPilot}=require('../public/projectiles-v238');
const shot=()=>({kind:'player',ship:'goliath',x:100,y:100,tx:500,ty:100,born:1000,ammo:'MCB-50'});
const screen=(x,y)=>({x,y}),camera={x:300,y:100};
function render(s,age,target=null){
 const calls=[],ctx=new Proxy({},{get:(o,k)=>o[k]||((...args)=>calls.push([k,...args])),set:(o,k,v)=>(o[k]=v,true)});
 drawPairedPilot(ctx,s,s.born+age,screen,target,camera,1000,1000);return calls;
}
test('two independently visible parallel laser cores persist through travel',()=>{
 for(const enhanced of [false,true]){
  const s={...shot(),enhanced};s.pair=pairedPilotGeometry(s);
  for(const age of [25,60,100]){
   const heads=render(s,age).filter(c=>c[0]==='lineTo');
   assert.equal(heads.length,4);assert.equal(new Set(heads.map(c=>c[2])).size,2);
   assert.ok(Math.abs(heads[0][2]-heads[2][2])>=30);
  }
 }
});
test('two impacts remain visible and track a moving target',()=>{
 const s=shot();s.pair=pairedPilotGeometry(s);
 const calls=render(s,s.pair.travel+40,{x:520,y:110}).filter(c=>c[0]==='arc');
 assert.equal(calls.length,4);assert.equal(new Set(calls.map(c=>c[2])).size,2);assert.equal(calls[0][1],507);
 assert.equal(render(s,490).length,0);
});
test('dual geometry remains separate for diagonal and vertical fire',()=>{
 for(const [tx,ty] of [[100,500],[500,500],[-300,100]]){
  const s={...shot(),tx,ty},g=pairedPilotGeometry(s),[a,b]=g.beams;
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>35);
  assert.ok(Math.hypot(a.tx-b.tx,a.ty-b.ty)>35);
 }
});
