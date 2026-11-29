'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {pairedPilotGeometry,drawPairedPilot}=require('../public/projectiles-v238');
const shot=()=>({kind:'player',ship:'goliath',x:100,y:100,tx:500,ty:100,born:1000,ammo:'MCB-50'});
const screen=(x,y)=>({x,y}),camera={x:300,y:100};
function render(s,age,target=null){
 const calls=[],ctx=new Proxy({},{get:(o,k)=>o[k]||((...args)=>calls.push([k,...args])),set:(o,k,v)=>(o[k]=v,true)});
 const count=drawPairedPilot(ctx,s,s.born+age,screen,target,camera,1000,1000);return {calls,count};
}
test('two distinct cores narrow toward a merge point before impact',()=>{
 for(const enhanced of [false,true]){
  const s={...shot(),enhanced};s.pair=pairedPilotGeometry(s);
  const heads=age=>render(s,age).calls.filter(c=>c[0]==='lineTo');
  const early=heads(s.pair.travel*.15),late=heads(s.pair.travel*.55);
  assert.equal(early.length,4);assert.equal(late.length,4);
  assert.ok(Math.abs(early[0][2]-early[2][2])>25);
  assert.ok(Math.abs(late[0][2]-late[2][2])<Math.abs(early[0][2]-early[2][2]));
  assert.equal(render(s,s.pair.travel*.98).count,1);
  assert.equal(render(s,s.pair.travel*.2).count,2);
 }
});
test('one impact tracks a moving target',()=>{
 const s=shot();s.pair=pairedPilotGeometry(s);
 const calls=render(s,s.pair.travel+40,{x:520,y:110}).calls.filter(c=>c[0]==='arc');
 assert.equal(calls.length,2);assert.equal(calls[0][1],507);assert.equal(calls[0][2],110);
 assert.equal(render(s,490).calls.length,0);
});
test('two cannon origins join before target for all headings',()=>{
 for(const [tx,ty] of [[100,500],[500,500],[-300,100]]){
  const s={...shot(),tx,ty},g=pairedPilotGeometry(s),[a,b]=g.beams;
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>35);
  assert.equal(a.tx,b.tx);assert.equal(a.ty,b.ty);
  assert.ok(Math.hypot(g.end.x-g.merge.x,g.end.y-g.merge.y)>0);
 }
});
