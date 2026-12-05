'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {ranks,createRankings,OWNER_ACCOUNT_ID}=require('../rankings-v123');
test('owner alone receives admin badge even if stored admin flags are wrong',()=>{
 const normal='00000000-0000-4000-8000-000000000001',wanted='00000000-0000-4000-8000-000000000002';
 const result=ranks([{id:normal,company:1,admin:true,honor:20,level:2},{id:wanted,company:1,admin:true,honor:-1},{id:OWNER_ACCOUNT_ID,company:1,admin:false,honor:-1}]);
 assert.deepEqual(result.map(r=>[r.rank,r.admin]),[[21,false],[22,false],[23,true]]);
});
test('snapshot rank uses only the configured owner ID, not database admin flags',async()=>{
 let query,args; const normal='00000000-0000-4000-8000-000000000001';
 const rankings=createRankings({query:async(sql,params)=>{query=sql;args=params;return {rows:[]};}},{ownerId:OWNER_ACCOUNT_ID});
 await rankings.pilotSummary([normal,OWNER_ACCOUNT_ID]);
 assert.match(query,/CASE WHEN p\.account_id=\$2::uuid THEN 23/);
 assert.match(query,/WHEN r\.rank BETWEEN 1 AND 21/);
 assert.deepEqual(args,[[normal,OWNER_ACCOUNT_ID],OWNER_ACCOUNT_ID]);
});
test('menu name labels start enabled in both styles and respect explicit saved choices',()=>{
 const source=fs.readFileSync(require.resolve('../public/gold-hud.js'),'utf8');
 const load=source.match(/function loadPreferences\(\)\{.*\}\}/)[0];
 for(const theme of ['gold','classic'])for(const [raw,expected] of [[null,true],[{},true],[{labels:false},false],[{labels:true},true]]){
  const ctx={window:{ggVisualTheme:{current:()=>theme}},preferenceKey:()=>theme,localStorage:{getItem:()=>raw===null?null:JSON.stringify(raw)}};
  assert.equal(vm.runInNewContext(load+';loadPreferences().labels',ctx),expected);
 }
});
