'use strict';
// Browser smoke test, not a gaming-GPU performance benchmark.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:256,height:128}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setContent('<canvas id="test" width="256" height="128"></canvas>');
  for(const file of ['projectiles-v238.js','impact-particles-v287.js','projectile-gpu-v282.js'])await page.addScriptTag({path:path.join(__dirname,'../public',file)});
  const result=await page.evaluate(()=>{
   const c=document.querySelector('#test'),ctx=c.getContext('2d'),screen=(x,y)=>({x,y});
   const shot={head:{x:100,y:64},tail:{x:60,y:64},angle:0,kind:'player',ammo:'LCB-10',impact:null,color:'#ef4643',rocket:false,alien:false,enhanced:false};
   // The production policy rejects software-only GL; explicitly allow SwiftShader ONLY in this CI fixture.
   const testDoc={createElement(name){const el=document.createElement(name),get=el.getContext.bind(el);el.getContext=(kind,options)=>get(kind,{...options,failIfMajorPerformanceCaveat:false});return el;}};
   const gpu=ggProjectileGPU282.create(testDoc);
   function render(s,engine){ctx.clearRect(0,0,256,128);const ok=engine(s);const px=ctx.getImageData(0,0,256,128).data;let visible=0,red=0,blue=0;for(let i=0;i<px.length;i+=4)if(px[i+3]>100){visible++;if(px[i]>px[i+2]+30)red++;if(px[i+2]>px[i]+30)blue++;}return {ok,visible,red,blue};}
   const draw=s=>gpu.draw(ctx,[s],screen,256,128,1,0);
   const normal=render(shot,draw),wide=render({...shot,enhanced:true},draw),boss=render({...shot,alien:true,kind:'boss',color:'#79aaff'},draw);
   const fallback=render(shot,s=>{const unavailable=ggProjectileGPU282.create({createElement:()=>({getContext:()=>null})});const ok=unavailable.draw(ctx,[s],screen,256,128,1,0);if(!ok)ggProjectiles238.draw(ctx,s,screen,0,false);return !ok;});
   const rocket={...shot,rocket:true,kind:'rocket',ammo:'PLT-2021',color:'#ef6b47',count:1,progress:.5,tailProgress:0,sideX:0,sideY:1};
   const single=render(rocket,draw),salvo=render({...rocket,count:5},draw);
   const impact=render({...shot,impact:.25},draw),rocketImpact=render({...rocket,impact:.25},draw),expired=render({...shot,impact:1},draw);
   const blast=render({kind:'kamikaze-visual',head:{x:128,y:64},radius:36,fade:.8},draw),blastExpired=render({kind:'kamikaze-visual',head:{x:128,y:64},radius:36,fade:0},draw);
   const sparks=ggImpactParticles287.build([{x:128,y:64,kind:'rocket',progress:.15,color:'#ef6b47'}],'high');const sparkPixels=render(null,()=>gpu.draw(ctx,[],screen,256,128,1,0,ggImpactParticles287.vertices(sparks,screen)));const sparkFallback=render(null,()=>{ggImpactParticles287.drawCanvas(ctx,sparks,screen);return true;});
   const cropped=ggProjectileGPU282.create(testDoc);const hi=document.createElement('canvas');hi.width=512;hi.height=256;const hc=hi.getContext('2d');hc.scale(2,2);
   const first=cropped.draw(hc,[shot],screen,256,128,2,1);const firstPixel=hc.getImageData(160,128,1,1).data[3];hc.clearRect(0,0,256,128);
   const shifted={...shot,head:{x:210,y:100},tail:{x:170,y:100}};
   const second=cropped.draw(hc,[shifted],screen,256,128,2,1),oldPixel=hc.getImageData(160,128,1,1).data[3],newPixel=hc.getImageData(380,200,1,1).data[3];
   hc.clearRect(0,0,256,128);const edge=cropped.draw(hc,[{...shot,head:{x:15,y:1},tail:{x:-25,y:1}}],screen,256,128,2,1),edgePixel=hc.getImageData(8,2,1,1).data[3];
   hc.clearRect(0,0,256,128);const outside=cropped.draw(hc,[{...shot,head:{x:400,y:64},tail:{x:360,y:64}}],screen,256,128,2,1),outsideVisible=hc.getImageData(0,0,512,256).data.some((v,i)=>i%4===3&&v>0);
   return {normal,wide,boss,fallback,single,salvo,impact,rocketImpact,expired,blast,blastExpired,sparkPixels,sparkFallback,cropped:{first,firstPixel,second,oldPixel,newPixel,edge,edgePixel,outside,outsideVisible}};
  });
  assert.deepEqual(errors,[]);assert.equal(result.normal.ok,true,'GPU failed to draw in browser fixture');assert.ok(result.normal.visible>0&&result.normal.red>0);assert.ok(result.wide.ok&&result.wide.visible>result.normal.visible*1.5,'enhanced laser must visibly widen');assert.ok(result.boss.ok&&result.boss.blue>0);assert.ok(result.fallback.ok&&result.fallback.red>0);assert.ok(result.single.ok&&result.single.red>0);assert.ok(result.salvo.ok&&result.salvo.visible>result.single.visible*2);assert.ok(result.impact.ok&&result.impact.red>0);assert.ok(result.rocketImpact.ok&&result.rocketImpact.visible>result.impact.visible);assert.ok(result.expired.ok&&result.expired.visible===0);assert.ok(result.blast.ok&&result.blast.visible>100);assert.ok(result.blastExpired.ok&&result.blastExpired.visible===0);assert.ok(result.sparkPixels.ok&&result.sparkPixels.red>0);assert.ok(result.sparkFallback.ok&&result.sparkFallback.red>0);
  assert.ok(result.cropped.first&&result.cropped.firstPixel>0&&result.cropped.second&&result.cropped.newPixel>0);assert.equal(result.cropped.oldPixel,0,'old batch must not leak into next composite');assert.ok(result.cropped.edge&&result.cropped.edgePixel>0);assert.equal(result.cropped.outside,true);assert.equal(result.cropped.outsideVisible,false);
  console.log('WEBGL BROWSER SMOKE: '+JSON.stringify(result));console.log('PASS: actual WebGL pixel output, enhanced beam width, boss pulse color, Canvas fallback. Software GL only; no hardware FPS claims.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
