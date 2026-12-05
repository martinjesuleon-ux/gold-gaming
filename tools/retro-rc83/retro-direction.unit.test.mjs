import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRetroDirectionSelector} from './retro-direction.mjs';
const group=(id,baseDeg)=>({id,baseDeg,stepDeg:11.25,frameCount:32,frames:Array.from({length:32},(_,bitmap)=>({bitmap,offset_px:[-10,-20]}))});
const verified=group('verified',180),candidate=group('candidate',0);
const manifest={previously_verified:[verified],additional_visual_candidates:[candidate]};
const rad=d=>d*Math.PI/180;
test('direction, wrap-around and nearest frame for both initial headings',()=>{
 const select=createRetroDirectionSelector(manifest,{allowCandidates:true});
 for(const g of [verified,candidate]) for(let i=0;i<32;i++) for(const delta of [-0.49,0,0.49]) for(const turn of [-2,0,2]) {
  const result=select(g.id,rad(g.baseDeg+(i+delta)*g.stepDeg+turn*360));
  assert.equal(result.index,i);assert.equal(result.bitmap,i);assert.deepEqual(result.offset_px,[-10,-20]);
 }
});
test('experimental, unknown and invalid inputs fall back',()=>{
 const select=createRetroDirectionSelector(manifest);
 assert.equal(select('candidate',0),null);assert.equal(select('unknown',0),null);
 for(const bad of [NaN,Infinity,-Infinity,undefined,null,'0']) assert.equal(select('verified',bad),null);
});
test('malformed or duplicate calibration is rejected',()=>{
 for(const bad of [{...verified,stepDeg:0},{...verified,frameCount:31},{...verified,baseDeg:Infinity},{...verified,stepDeg:10}]) assert.throws(()=>createRetroDirectionSelector({...manifest,previously_verified:[bad]}));
 assert.throws(()=>createRetroDirectionSelector({...manifest,previously_verified:[verified,verified]}));
});
