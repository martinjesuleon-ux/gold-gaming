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
function html(s){const re=/(src=["'](?:\.\/)?game\.js)(?:\?[^"']*)?(["'])/;assert(re.test(s),'game.js no referenciado');return s.replace(re,'$1?v=8498$2');}
function install(root,texture,apply){
 const b=fs.readFileSync(texture);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),HASH,'La textura no es el F1282 original (minimap-112.jpg)');
 const changes=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gold-8498-'));
 try{
  for(const mode of ['game','classic']){
   for(const [name,fn] of [['public/game.js',patch],['public/index.html',html]]){
    const file=path.join(root,mode,name),old=fs.readFileSync(file),next=Buffer.from(fn(old.toString('utf8').replace(/\r\n/g,'\n')));
    if(old.equals(next))continue;
    if(name.endsWith('.js')){const t=path.join(tmp,mode+'.js');fs.writeFileSync(t,next);cp.execFileSync(process.execPath,['--check',t],{stdio:'pipe'});}
    changes.push({mode,name,file,old,next});
   }
   const file=path.join(root,mode,ASSET),old=fs.existsSync(file)?fs.readFileSync(file):null;
   if(!old?.equals(b))changes.push({mode,name:ASSET,file,old,next:b});
  }
  console.log('Validado: '+changes.length+' archivos en GOLD y PVP.');if(!apply||!changes.length)return;
  const backup=fs.mkdtempSync(path.join(root,'backup-uba-f1282-'));for(const c of changes)if(c.old){const f=path.join(backup,c.mode,c.name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,c.old);}
  const done=[];try{for(const c of changes){done.push(c);fs.mkdirSync(path.dirname(c.file),{recursive:true});fs.writeFileSync(c.file,c.next);}}catch(e){for(const c of done){if(c.old)fs.writeFileSync(c.file,c.old);else fs.rmSync(c.file,{force:true});}throw e;}
  console.log('RC84.9.8: fondo UBA F1282 instalado en GOLD y PVP. Respaldo: '+backup);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
if(require.main===module){const arg=process.argv.indexOf('--root'),tex=process.argv.indexOf('--texture');assert(tex>=0,'Indica --texture minimap-112.jpg');install(arg>=0?process.argv[arg+1]:'/opt/goldgaming',process.argv[tex+1],process.argv.includes('--apply'));}
module.exports={patch,html,install};