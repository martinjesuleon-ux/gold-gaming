'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const MARK='GG_RC8498_UBA_BACKGROUND',ASSET='public/retro/uba-f1282.jpg',HASH='c8bd32df50d08a1783e4360c6cee665cf969a4a8ecc6a210555d2940949477b4';
const helpers=`// GG_RC8498_UBA_BACKGROUND: isolated arena backdrop, original F1282 texture.
const ubaBackground8498=new Image();
ubaBackground8498.decoding='async';
ubaBackground8498.src='./retro/uba-f1282.jpg?v=8498';
function drawUbaBackground8498(g,w,h){
 if(!(w>0&&h>0&&ubaBackground8498.complete&&ubaBackground8498.naturalWidth>0&&ubaBackground8498.naturalHeight>0))return false;
 const iw=ubaBackground8498.naturalWidth,ih=ubaBackground8498.naturalHeight,scale=Math.max(w/iw,h/ih),dw=iw*scale,dh=ih*scale;
 g.save();try{g.globalAlpha=1;g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(ubaBackground8498,(w-dw)/2,(h-dh)/2,dw,dh);}finally{g.restore();}
 return true;
}
`;
function patch(s){
 if(s.includes(MARK))return s;
 const anchor="function stars(){const map=ubaPreviousWorld?'4-4':state.map??world.mapId??world.id,theme=window.ggVisualTheme?.current()||'gold';";
 const end='else drawClassicStars();ctx.globalAlpha=1;const corner=screen(0,0);';
 assert(s.split(anchor).length===2&&s.split(end).length===2,'Render de fondo incompatible; no se modifico ningun archivo');
 return s.replace(anchor,helpers+anchor+"if(!((state.map==='UBA'||ubaPreviousWorld)&&drawUbaBackground8498(ctx,W,H))){").replace(end,'else drawClassicStars();}ctx.globalAlpha=1;const corner=screen(0,0);');
}
const venomHelpers=`// GG_RC8499_VENOM_F0044: use the supplied 32 directional frames with original alpha.
const venomF0044Atlas=new Image();
venomF0044Atlas.decoding='async';
venomF0044Atlas.src='./retro/venom-f0044-atlas.png?v=8499';
function drawVenom8499(c,ship,design,angle){
 if(window.ggVisualTheme?.current()!=='classic')return false;
 const id=String(ship||'').toLowerCase(),skin=String(design||'').toLowerCase();
 if(!(id==='goliath'&&skin==='venom'||id==='venom'))return false;
 if(!venomF0044Atlas.complete||venomF0044Atlas.naturalWidth!==1536||venomF0044Atlas.naturalHeight!==768)return false;
 const a=Number.isFinite(angle)?angle:0,step=Math.PI/16,index=((Math.round(a/step)%32)+32)%32,cell=192,display=112;
 // The world renderer has already rotated by a. Choose the original frame and apply only the residual angle.
 const nearest=Math.round(a/step)*step;
 c.save();try{c.rotate(-nearest);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(venomF0044Atlas,index%8*cell,Math.floor(index/8)*cell,cell,cell,-display/2,-display/2,display,display);}finally{c.restore();}
 return true;
}
`;
function combined(s){
 s=patch(s);if(s.includes('GG_RC8499_VENOM_F0044'))return s;
 const anchor='function ship(v,isMe,npc,dt=0){',draw='else if(!npc&&window.ggSpecial8458?.draw(ctx,o.ship,o.design)){}';
 assert(s.split(anchor).length===2&&s.split(draw).length===2,'Render retro no compatible');
 return s.replace(anchor,venomHelpers+anchor).replace(draw,'else if(!npc&&drawVenom8499(ctx,o.ship,o.design,v.a)){}'+draw);
}
function html(s){const re=/(src=["'](?:\.\/)?game\.js)(?:\?[^"']*)?(["'])/;assert(re.test(s),'game.js no referenciado');return s.replace(re,'$1?v=8499$2');}
function install(root,texture,atlas,apply){
 const sprite=fs.readFileSync(atlas);assert.equal(crypto.createHash('sha256').update(sprite).digest('hex'),'936719a5d9925b291cf2138084bdc5d23f21f4dd0c35f538588dc096e9d50298','Atlas de Venom F0044 no valido');
 const b=fs.readFileSync(texture);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),HASH,'La textura no es el F1282 original (minimap-112.jpg)');
 const changes=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gold-8498-'));
 try{
  for(const mode of ['game','classic']){
   for(const [name,fn] of [['public/game.js',combined],['public/index.html',html]]){
    const file=path.join(root,mode,name),old=fs.readFileSync(file),next=Buffer.from(fn(old.toString('utf8').replace(/\r\n/g,'\n')));
    if(old.equals(next))continue;
    if(name.endsWith('.js')){const t=path.join(tmp,mode+'.js');fs.writeFileSync(t,next);cp.execFileSync(process.execPath,['--check',t],{stdio:'pipe'});}
    changes.push({mode,name,file,old,next});
   }
   const file=path.join(root,mode,ASSET),old=fs.existsSync(file)?fs.readFileSync(file):null;
   if(!old?.equals(b))changes.push({mode,name:ASSET,file,old,next:b});
   const name='public/retro/venom-f0044-atlas.png',spriteFile=path.join(root,mode,name),prev=fs.existsSync(spriteFile)?fs.readFileSync(spriteFile):null;if(!prev?.equals(sprite))changes.push({mode,name,file:spriteFile,old:prev,next:sprite});
  }
  console.log('Validado: '+changes.length+' archivos en GOLD y PVP.');if(!apply||!changes.length)return;
  const backup=fs.mkdtempSync(path.join(root,'backup-uba-venom-'));for(const c of changes)if(c.old){const f=path.join(backup,c.mode,c.name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,c.old);}
  const done=[];try{for(const c of changes){done.push(c);fs.mkdirSync(path.dirname(c.file),{recursive:true});fs.writeFileSync(c.file,c.next);}}catch(e){for(const c of done){if(c.old)fs.writeFileSync(c.file,c.old);else fs.rmSync(c.file,{force:true});}throw e;}
  console.log('RC84.9.9: fondo UBA F1282 y Venom retro F0044 instalados en GOLD y PVP. Respaldo: '+backup);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
if(require.main===module){const arg=process.argv.indexOf('--root'),tex=process.argv.indexOf('--texture');const sp=process.argv.indexOf('--atlas');assert(tex>=0&&sp>=0,'Indica --texture minimap-112.jpg --atlas venom-f0044-atlas.png');install(arg>=0?process.argv[arg+1]:'/opt/goldgaming',process.argv[tex+1],process.argv[sp+1],process.argv.includes('--apply'));}
module.exports={patch,combined,html,install};