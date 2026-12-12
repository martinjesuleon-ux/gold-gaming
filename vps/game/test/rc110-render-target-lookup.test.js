'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('render resolves each active target once and clears cached targets after attack stops',()=>{
 const src=fs.readFileSync(require.resolve('../public/game.js'),'utf8').split('\n').find(l=>l.startsWith('function frame(t)'));
 assert.ok(src);
 const make=(id,attack,deadUntil=0)=>({x:30,y:30,a:0,tx:30,ty:30,ta:0,data:{id,attack,target:'enemy',deadUntil}});
 const me=make('me',false),other=make('other',true),dead=make('dead',true,1000);
 const enemy={x:100,y:100};let lookups=0,headings=0;
 const ctx=vm.createContext({window:{ggMotion236:{position(){return {x:30,y:30,a:0};},combatHeading(v,target){assert.equal(target,enemy);headings++;return 1;}}},entities:new Map([['pme',me],['pother',other],['pdead',dead]]),meId:'me',attacking:true,selected:'enemy',dest:null,joined:false,document:{hidden:false},world:{w:500,h:500},camera:{x:30,y:30},W:100,H:100,last:0,fpsLimiter:null,effectBudget:null,adaptQuality(){},networkPerformanceFrame(){},performanceFrame(){},combatTargetVisual(id){assert.equal(id,'enemy');lookups++;return enemy;},clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),advanceVisual(){},stars(){},requestAnimationFrame(){}});
 vm.runInContext(src+'\nframe(16);',ctx);
 assert.equal(lookups,2);assert.equal(headings,2);assert.equal(dead.frameTarget,null);assert.equal(me.a,1);assert.equal(other.a,1);
 ctx.attacking=false;other.data.attack=false;vm.runInContext('frame(32);',ctx);
 assert.equal(lookups,2);assert.equal(headings,2);assert.equal(me.frameTarget,null);assert.equal(other.frameTarget,null);
});
