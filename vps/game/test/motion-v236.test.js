'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {record,position,angle,anticipate,preview,steer}=require('../public/motion-v236');
const p=(x,y=0,angle=0)=>({x,y,angle});
test('remote movement fills the gaps between authoritative snapshots',()=>{
 let h=record(null,p(0),1000,0);h=record(h,p(100),1100,100);
 assert.equal(position(h,170).x,50);assert.equal(position(h,190).x,70);
});
test('local visual lead is bounded during dropped packets',()=>{
 let h=record(null,p(0),1000,0);h=record(h,p(100),1100,100);
 assert.equal(position(h,120,true).x,120);assert.equal(position(h,900,true).x,148);
 assert.equal(position(h,1000,true).x,148);
});
test('stopped ships do not continue to drift',()=>{
 let h=record(null,p(40),1000,0);h=record(h,p(40),1100,100);
 assert.equal(position(h,500,true).x,40);
});
test('rotation uses the shortest angular path',()=>assert.ok(Math.abs(angle(Math.PI-.1,-Math.PI+.1,.5)-Math.PI)<1e-8));
test('stale packets do not replace history; long gaps and teleports reset it',()=>{
 let h=record(null,p(0),1000,0);h=record(h,p(100),1100,100);
 assert.equal(record(h,p(99),1050,120),h);assert.equal(h.samples.length,2);
 h=record(h,p(5000),1200,200);assert.equal(h.samples.length,1);assert.equal(position(h,200).x,5000);
 h=record(h,p(5001),2200,1200);assert.equal(h.samples.length,1);
});
test('history stays bounded and render clock does not reverse on jitter',()=>{
 let h=null;for(let i=0;i<30;i++)h=record(h,p(i*10),1000+i*100,i*100+(i%2)*25);
 assert.equal(h.samples.length,8);const a=position(h,2950);const b=position(h,2940);assert.ok(b.x>=a.x);
});
test('render integration leaves server data untouched and loads helper first',()=>{
 const game=fs.readFileSync(require.resolve('../public/game.js'),'utf8'),html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 assert.ok(game.includes('ggMotion236?.record'));assert.ok(game.includes('ggMotion236?.position'));
 const motionAt=html.search(/<script\b[^>]*\bsrc="(?:\.\/)?motion-v236\.js\?v=\d+[^"\s]*"/),gameAt=html.search(/<script\b[^>]*\bsrc="(?:\.\/)?game\.js\?v=\d+[^"\s]*"/);assert.ok(motionAt>=0&&gameAt>motionAt);assert.ok(game.includes('old.data=o'));
});

test('mouse anticipation begins immediately and never exceeds 24 world units',()=>{
 const a=p(100,100),intent={x:200,y:100,at:0};assert.deepEqual(anticipate(a,intent,0,400),{x:100,y:100,a:0});
 assert.equal(anticipate(a,intent,20,400).x,108);assert.equal(anticipate(a,intent,90,400).x,124);
 assert.equal(anticipate(a,intent,101,400),null);assert.deepEqual(a,p(100,100));
});
test('short clicks do not overshoot; invalid or stale intent is ignored',()=>{
 const a=p(100,100);assert.equal(anticipate(a,{x:103,y:100,at:0},80,400).x,103);
 assert.equal(anticipate(a,{x:100,y:100,at:0},80,400),null);
 assert.equal(anticipate(a,{x:NaN,y:100,at:0},80,400),null);
 assert.equal(anticipate(a,{x:120,y:100,at:100},80,400),null);
});
test('local anticipation is disabled during attack and does not mutate server data',()=>{
 const game=fs.readFileSync(require.resolve('../public/game.js'),'utf8');
 assert.ok(game.includes('local&&!v.data.deadUntil&&!attacking&&dest'));
 assert.ok(game.includes('distance(me.data,dest)<8'));assert.ok(game.includes('me.visualIntent={...dest,at:performance.now()}'));
});

test('drag preview changes direction without extending prediction lifetime or mutating intent',()=>{const intent={x:200,y:100,at:10},a=p(100,100);const next=preview(intent,100,200,50);assert.deepEqual(next,{x:100,y:200,at:10});assert.deepEqual(intent,{x:200,y:100,at:10});assert.equal(anticipate(a,next,50,400).y,116);assert.equal(anticipate(a,next,111,400),null);assert.equal(preview(intent,100,200,111),intent);assert.equal(preview(intent,NaN,200,50),intent);});

test('direction changes do not reset interpolated translation at each drag packet',()=>{
 const q={x:132,y:115,a:0};
 for(const at of [0,90,180,270]){
  const next=steer(q,{x:132,y:300,at},0);
  assert.equal(next.x,132);assert.equal(next.y,115);assert.equal(next.a,Math.PI/2);
 }
 assert.deepEqual(q,{x:132,y:115,a:0});
 assert.equal(steer(q,{x:133,y:114},1.2).a,1.2);
 assert.equal(steer(q,null,1.2),q);
});
test('live drag uses direction-only preview and never draws a destination marker',()=>{
 const game=fs.readFileSync(require.resolve('../public/game.js'),'utf8');
 assert.ok(game.includes('ggMotion236?.steer(q,v.visualIntent,v.ta)'));
 assert.ok(!game.includes('ggMotion236?.anticipate(v.data'));
 assert.ok(!game.includes("ctx.strokeStyle='#7fe5c7a0'"));
 assert.ok(game.includes('!dragging&&distance(me.data,dest)<8'));
 assert.ok(game.includes('local?alpha:motionAlpha'));
});

test('combat heading follows enemy independently of movement and uses shortest turn',()=>{const {combatHeading}=require('../public/motion-v236');const ship={x:50,y:50,a:0};assert.equal(combatHeading(ship,{x:50,y:100},true,1),Math.PI/2);assert.equal(combatHeading(ship,{x:50,y:100},false,1),0);assert.equal(combatHeading(ship,null,true,1),0);assert.equal(combatHeading(ship,{x:50,y:50},true,1),0);assert.equal(combatHeading(ship,{x:0,y:50},true,.5),Math.PI/2);assert.deepEqual(ship,{x:50,y:50,a:0});const src=fs.readFileSync(require.resolve('../server.js'),'utf8');assert.match(src,/if\(p.attack&&p.target\)\{const aim=/);});

 test('local interpolation bridges a 90 ms packet gap without increasing maximum drift',()=>{let h=record(null,p(0),1000,0);h=record(h,p(40),1100,100);assert.equal(position(h,190,true).x,76);assert.equal(position(h,500,true).x,78);});

test('pilot render clock maintains continuous steps across regular snapshots',()=>{
 const {pilotPosition}=require('../public/motion-v236');let h=null,last=-1,steps=[];
 for(let t=0;t<2000;t+=10){
  if(t%100===0)h=record(h,p(t*.3),1000+t,t);
  const q=pilotPosition(h,t);
  if(t>200){assert.ok(q.x>=last);steps.push(q.x-last);}last=q.x;
 }
 assert.ok(Math.max(...steps)<4);assert.ok(Math.min(...steps)>2);
});
