import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../../public/local-pack-v274.js',import.meta.url),'utf8');
test('multipage NPC animation, lazy loading and legacy compatibility',async()=>{
 const pending=[],calls=[];let theme='classic',fallback=0;
 class Image {constructor(){this.naturalWidth=64;this.naturalHeight=32;}set src(value){this.uri=value;pending.push(this);}}
 const window={Image,Event:class{},dispatchEvent(){},ggVisualTheme:{current:()=>theme},ggClassicPack:{draw(){fallback++;return false;},shop(){return false;},cover(){return false;}}};
 runInNewContext(source,{window});
 const uri='data:image/webp;base64,AAAA';
 const base={key:'npc:ice',source:'qa',frames:61,columns:8,mode:'animated',fps:12,cellWidth:8,cellHeight:8,pages:[{data:uri,frames:32,columns:8},{data:uri,frames:29,columns:8}]};
 const legacy={key:'npc:old',source:'qa',frames:1,columns:1,data:uri};
 assert.equal(await window.ggLocalPack.load({size:1000,text:async()=>JSON.stringify({version:1,assets:[base,legacy]})}),true);
 const ctx={save(){},restore(){},rotate(){},drawImage(...args){calls.push(args);}};
 const draw=f=>window.ggClassicPack.draw(ctx,'npc:ice',{time:(f+.1)*1000/12});
 const expectFrame=(frame,x,y)=>{assert.equal(draw(frame),true);assert.equal(calls.at(-1)[1],x);assert.equal(calls.at(-1)[2],y);};
 assert.equal(draw(0),false);pending.shift().onload();
 expectFrame(0,0,0);expectFrame(31,56,24);
 assert.equal(draw(32),false);pending.shift().onload();
 expectFrame(32,0,0);expectFrame(60,32,24);expectFrame(61,0,0);expectFrame(-1,32,24);
 assert.equal(window.ggClassicPack.draw(ctx,'npc:old'),false);pending.shift().onload();
 assert.equal(window.ggClassicPack.draw(ctx,'npc:old'),true);
 theme='gold';assert.equal(draw(0),false);theme='classic';
 window.ggLocalPack.clear();assert.equal(draw(0),false);assert.equal(fallback,5);
});
