'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
test('network diagnostics are measured only when visible; decoding stays active',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../public/game.js'),'utf8').split('\n');
 const pick=start=>{const line=source.find(l=>l.startsWith(start));assert.ok(line,start);return line;};
 const panel={hidden:true,label:{},querySelector(){return this.label;}};
 let encoded=0,decoded=0,listener;
 const ctx=vm.createContext({document:{hidden:false,getElementById:()=>panel},performance:{now:()=>100},networkTextEncoder:{encode(s){encoded++;return Buffer.from(s);}},networkDecoder:{decode(p){decoded++;return p;}},socket:{on(n,fn){listener=fn;}},joined:true,networkBytes:0,networkFrames:0,networkSkipped:0,networkSince:null,state:{map:'1-1',players:[],npcs:[]},entities:new Map(),meId:null,setHudText(n,v){if(n)n.textContent=v;}});
 vm.runInContext([pick('function networkDiagnosticsVisible('),pick('function networkPerformanceFrame('),pick("socket.on('state',packet=>")].join('\n'),ctx);
 const packet={map:'1-1',players:[],npcs:[]};
 listener(packet);assert.equal(encoded,0);assert.equal(decoded,1);
 panel.hidden=false;listener(packet);assert.equal(encoded,1);assert.equal(decoded,2);assert.equal(ctx.networkFrames,1);
 ctx.document.hidden=true;listener(packet);assert.equal(encoded,1);assert.equal(decoded,3);
 vm.runInContext('networkPerformanceFrame(1200)',ctx);assert.equal(ctx.networkSince,null);assert.equal(ctx.networkFrames,0);
 ctx.document.hidden=false;vm.runInContext('networkPerformanceFrame(1300)',ctx);assert.equal(ctx.networkSince,1300);
 listener(packet);vm.runInContext('networkPerformanceFrame(2300)',ctx);assert.match(panel.label.textContent,/1 Hz/);
 panel.hidden=true;listener(packet);assert.equal(encoded,2);assert.equal(decoded,5);
});
