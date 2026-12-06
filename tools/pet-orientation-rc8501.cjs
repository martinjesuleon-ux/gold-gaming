'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),assert=require('node:assert/strict');
const MARK='GG_RC8501_PET_ORIENTATION';
const original='function petArt8500(g,level,design,size){const id=petCode8500(level,design);return !!id&&bitmap8500(g,id,0,0,size,Math.PI);}';
const replacement=`// GG_RC8501_PET_ORIENTATION: mirror the supplied left-facing side view instead of rotating it upside-down.
function petArt8500(g,level,design,size,angle=0){
 const id=petCode8500(level,design);if(!id||!ready8500(textures8500[id]))return false;
 const a=Number.isFinite(angle)?Math.atan2(Math.sin(angle),Math.cos(angle)):0,right=Math.cos(a)>=0;
 const tilt=right?a:(a>=0?a-Math.PI:a+Math.PI);
 g.save();try{
  // The caller already rotates the world canvas by the flight heading.
  g.rotate(-a);g.rotate(tilt);if(right)g.scale(-1,1);
  return bitmap8500(g,id,0,0,size,0);
 }finally{g.restore();}
}`;
function patch(s){
 if(s.includes(MARK))return s;
 const call='petArt8500(ctx,level,p.petDesign,size)';
 assert(s.split(original).length===2&&s.split(call).length===2,'Se requiere RC85.0 instalado; no se realizaron cambios');
 return s.replace(original,replacement).replace(call,'petArt8500(ctx,level,p.petDesign,size,angle)');
}
function html(s){const re=/(src=["'](?:\.\/)?game\.js)(?:\?[^"']*)?(["'])/;assert(re.test(s),'game.js no localizado');return s.replace(re,'$1?v=8501$2');}
function install(root,apply){
 const changes=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gg8501-'));
 try{for(const mode of ['game','classic'])for(const [name,fn] of [['public/game.js',patch],['public/index.html',html]]){
  const file=path.join(root,mode,name),old=fs.readFileSync(file),next=Buffer.from(fn(old.toString('utf8').replace(/\r\n/g,'\n')));if(old.equals(next))continue;
  if(name.endsWith('.js')){const t=path.join(tmp,mode+'.js');fs.writeFileSync(t,next);cp.execFileSync(process.execPath,['--check',t],{stdio:'pipe'});}
  changes.push({mode,name,file,old,next});
 }
 console.log('Validado: '+changes.length+' archivos en GOLD y PVP.');if(!apply||!changes.length)return;
 const backup=fs.mkdtempSync(path.join(root,'backup-pet-8501-'));
 for(const c of changes){const dest=path.join(backup,c.mode,c.name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,c.old);}
 const written=[];try{for(const c of changes){written.push(c);fs.writeFileSync(c.file,c.next);}}catch(e){for(const c of written)fs.writeFileSync(c.file,c.old);throw e;}
 console.log('RC85.0.1: P.E.T. derecho e izquierdo corregidos en GOLD y PVP. Respaldo: '+backup);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
if(require.main===module){const i=process.argv.indexOf('--root');install(i>=0?process.argv[i+1]:'/opt/goldgaming',process.argv.includes('--apply'));}
module.exports={patch,html,install};