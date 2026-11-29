'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('local MOD validates metadata, preserves original renderer and isolates GOLD',async()=>{
 let theme='classic',fallback=0;const window={ggVisualTheme:{current:()=>theme},ggClassicPack:{draw(){fallback++;return false},shop(){return false},cover(){return false}},Image:class{set src(v){this.naturalWidth=64;this.naturalHeight=32;this.onload();}}};
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../public/local-pack-v274.js'),'utf8'),{window});const m=window.ggLocalPack;
 const asset={key:'sprite:classic-ship-phoenix',source:'ship1.swf',data:'data:image/webp;base64,AAAA',mode:'directional',frames:2,columns:2,width:30,height:30};
 const data={version:1,assets:[asset]};await m.load({size:100,text:async()=>JSON.stringify(data)});assert.equal(m.count(),1);
 const calls=[],c={save(){},restore(){},rotate(a){calls.push(a)},drawImage(...args){calls.push(args)}};
 assert.equal(window.ggClassicPack.draw(c,asset.key,{angle:Math.PI,rotated:true}),true);assert.deepEqual(calls[1].slice(1,5),[32,0,32,32]);
 assert.equal(window.ggClassicPack.draw(c,'sprite:classic-ship-goliath'),false);
 theme='gold';assert.equal(window.ggClassicPack.draw(c,asset.key),false);await assert.rejects(m.load({size:100,text:async()=>JSON.stringify(data)}),/Clásico/);theme='classic';
 assert.throws(()=>m.validate({version:1,assets:[{...asset,data:'https://example.com/a.png'}]}),/inválido/);
 assert.throws(()=>m.validate({version:1,assets:[asset,asset]}),/inválido/);
 assert.throws(()=>m.validate({version:1,assets:[{...asset,frames:0}]}),/inválidos/);assert.equal(m.count(),1);
 m.clear();assert.equal(window.ggClassicPack.draw(c,asset.key),false);assert.equal(fallback,3);
});

test('unified MOD loads the embedded VANT atlas and preserves older packages',async()=>{
 let installed=null,clears=0;const window={ggVisualTheme:{current:()=> 'classic'},ggClassicPack:{draw(){return false},shop(){return false},cover(){return false}},ggLocalGoliath:{async loadData(v){installed=v;return true;},clear(){clears++;installed=null;}}};
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../public/local-pack-v274.js'),'utf8'),{window});const m=window.ggLocalPack;
 const atlas='data:image/webp;base64,AAAA',asset={key:'map:1-1',source:'background1.swf',data:'data:image/webp;base64,AAAA'};
 const file=data=>({size:100,text:async()=>JSON.stringify(data)});
 await m.load(file({version:1,atlas,assets:[asset]}));assert.equal(installed,atlas);assert.equal(m.count(),1);
 await assert.rejects(m.load(file({version:1,atlas:'https://example.com/a.png',assets:[asset]})),/Atlas incluido inválido/);assert.equal(installed,atlas);assert.equal(m.count(),1);
 await m.load(file({version:1,assets:[asset]}));assert.equal(installed,atlas);
 m.clear();assert.equal(m.count(),0);assert.equal(installed,null);assert.equal(clears,1);
});

test('local pack publishes revision after import and clear for existing arsenal slots',async()=>{
 const events=[];const window={ggVisualTheme:{current:()=> 'classic'},ggClassicPack:{draw(){return false},shop(){return false},cover(){return false}},Event:class{constructor(type){this.type=type}},dispatchEvent(e){events.push(e.type)}};
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../public/local-pack-v274.js'),'utf8'),{window});const m=window.ggLocalPack;
 const asset={key:'shop:ammo:LCB-10',source:'icon.png',data:'data:image/webp;base64,AAAA'},file={size:100,text:async()=>JSON.stringify({version:1,assets:[asset]})};
 assert.equal(m.revision(),0);await m.load(file);assert.equal(m.revision(),1);assert.equal(m.has(asset.key),true);
 await m.load(file);assert.equal(m.revision(),2);m.clear();assert.equal(m.revision(),3);assert.equal(m.has(asset.key),false);assert.deepEqual(events,['gg:localPack','gg:localPack','gg:localPack']);
});

 test('Champion shop uses exact local country sprite only when a dedicated icon is absent',async()=>{
 let fallback=0;const window={ggVisualTheme:{current:()=> 'classic'},ggClassicPack:{draw(){return false},shop(){fallback++;return false},cover(){return false}},Image:class{set src(v){this.source=v;this.naturalWidth=112;this.naturalHeight=112;this.onload();}}};
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../public/local-pack-v274.js'),'utf8'),{window});
 const asset=(key,data)=>({key,source:'local.png',data:'data:image/webp;base64,'+data});
 const assets=[asset('sprite:classic-ship-goliath:Champion-chile','AAAA'),asset('sprite:classic-ship-goliath:Champion-france','BBBB'),asset('shop:designs:Champion-france','CCCC')];
 await window.ggLocalPack.load({size:100,text:async()=>JSON.stringify({version:1,assets})});
 const drawn=[],c={save(){},restore(){},setTransform(){},clearRect(){},translate(){},drawImage(img){drawn.push(img.source)}};
 assert.equal(window.ggClassicPack.shop(c,'designs','Champion-chile',144,96),true);
 assert.equal(drawn.at(-1),'data:image/webp;base64,AAAA');
 assert.equal(window.ggClassicPack.shop(c,'designs','Champion-france',144,96),true);
 assert.equal(drawn.at(-1),'data:image/webp;base64,CCCC');
 assert.equal(window.ggClassicPack.shop(c,'designs','Champion-brazil',144,96),false);
 assert.equal(fallback,1);
 });

 test('local ship orientation is selective and can be calibrated without changing movement',async()=>{
 const window={ggVisualTheme:{current:()=> 'classic'},ggClassicPack:{draw(){return false},shop(){return false},cover(){return false}},Image:class{set src(v){this.naturalWidth=120;this.naturalHeight=30;this.onload();}}};
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../public/local-pack-v274.js'),'utf8'),{window});
 const asset=id=>({key:'sprite:classic-ship-'+id,source:'local.png',data:'data:image/webp;base64,AAAA',mode:'directional',frames:4,columns:4});
 await window.ggLocalPack.load({size:100,text:async()=>JSON.stringify({version:1,assets:['nostromo','vengeance','goliath','aegis'].map(asset)})});
 const coords=[],rot=[],c={save(){},restore(){},rotate(a){rot.push(a)},drawImage(img,x){coords.push(x)}};
 for(const id of ['nostromo','vengeance','goliath','aegis'])assert.equal(window.ggClassicPack.draw(c,asset(id).key,{angle:0,rotated:true}),true);
 assert.deepEqual(coords,[60,60,0,0]);assert.ok(rot.every(a=>a===0));
 window.ggLocalPack.setShipHeading('nostromo',90);
 window.ggClassicPack.draw(c,asset('nostromo').key,{angle:0,rotated:true});assert.equal(coords.at(-1),30);
 assert.throws(()=>window.ggLocalPack.setShipHeading('nostromo',45),/Orientación/);
 });

test('classic visual MOD survives reload and clear through IndexedDB',async()=>{
 const data=new Map();
 const indexedDB={open(){const req={};queueMicrotask(()=>{req.result={objectStoreNames:{contains:()=>true},close(){},transaction(){const tx={objectStore(){return {get(k){const r={};queueMicrotask(()=>{r.result=data.get(k);tx.oncomplete();});return r;},put(v,k){queueMicrotask(()=>{data.set(k,v);tx.oncomplete();});return {};},delete(k){queueMicrotask(()=>{data.delete(k);tx.oncomplete();});return {};}};}};return tx;}};req.onsuccess();});return req;}};
 const source=fs.readFileSync(require('node:path').join(__dirname,'../public/local-pack-v274.js'),'utf8');
 const make=(theme)=>{let active=theme;const handlers={};const w={indexedDB,ggVisualTheme:{current:()=>active},ggClassicPack:{draw(){return false},shop(){return false},cover(){return false}},addEventListener(name,fn){handlers[name]=fn;}};vm.runInNewContext(source,{window:w});return {w,classic(){active='classic';handlers['gg:visualTheme']?.();}};};
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 const asset={key:'base:MMO',source:'redStation.png',data:'data:image/png;base64,AAAA'};
 const a=make('classic');await flush();
 assert.equal(await a.w.ggLocalPack.load({size:100,text:async()=>JSON.stringify({version:1,assets:[asset]})}),true);
 assert.equal(data.get('classic').assets[0].key,'base:MMO');
 const b=make('gold');await flush();assert.equal(b.w.ggLocalPack.count(),0);b.classic();await flush();
 assert.equal(b.w.ggLocalPack.has('base:MMO'),true);
 b.w.ggLocalPack.clear();await flush();assert.equal(data.has('classic'),false);
 const c=make('classic');await flush();assert.equal(c.w.ggLocalPack.count(),0);
});

test('base-only supplement merges without replacing ship art or accepting unrelated assets',async()=>{
 const window={ggVisualTheme:{current:()=> 'classic'},ggClassicPack:{draw(){return false},shop(){return false},cover(){return false}}};
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../public/local-pack-v274.js'),'utf8'),{window});
 const m=window.ggLocalPack,asset=key=>({key,source:'local.png',data:'data:image/png;base64,AAAA'}),file=d=>({size:100,text:async()=>JSON.stringify(d)});
 await assert.rejects(m.load(file({version:1,merge:true,assets:[asset('base:MMO')]})),/Carga primero/);
 await m.load(file({version:1,assets:[asset('sprite:classic-ship-goliath')]}));
 await m.load(file({version:1,merge:true,assets:['MMO','EIC','VRU'].map(c=>asset('base:'+c))}));
 assert.equal(m.count(),4);assert.equal(m.has('sprite:classic-ship-goliath'),true);assert.equal(m.has('base:VRU'),true);
 await assert.rejects(m.load(file({version:1,merge:true,assets:[asset('npc:test')]})),/Complemento/);
 assert.equal(m.count(),4);
});
