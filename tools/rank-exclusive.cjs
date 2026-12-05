'use strict';
// Restringe la textura de administrador al rank 23 y recupera los rangos militares originales GOLD.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const args=process.argv.slice(2),apply=args.includes('--apply'),at=args.indexOf('--root');
const root=path.resolve(at<0?'/opt/goldgaming':args[at+1]);
const changes=[
  [
    "if(local?.has(key)&&local.drawRC81)",
    "if(Number(rank)===23&&local?.has(key)&&local.drawRC81)"
  ],
  [
    "if(local?.has(key))local.paintArt(c.getContext('2d'),key,c.width,c.height);",
    "if(Number(rank)===23&&local?.has(key))local.paintArt(c.getContext('2d'),key,c.width,c.height);"
  ],
  [
    "c.setAttribute('aria-label',names[rank]||'Rango sin consultar');",
    "c.setAttribute('aria-label',names[rank]||'Rango sin consultar');c.title=names[rank]||'Rango sin consultar';"
  ],
  [
    "  const grade=(rank-1)%3+1;",
    "  // GG: insignia de propietario independiente de los rangos militares.\n  if(rank===23){g.fillStyle=metal;g.font='bold 14px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('ADM',0,0);g.fillRect(-8,10,16,2);cache.set(rank,c);return c;}\n  const grade=(rank-1)%3+1;"
  ]
];
function swap(s,a,b,label){if(s.includes(b))return s;if(s.split(a).length!==2)throw Error('Versión no compatible: '+label);return s.replace(a,b);}
function patchRank(s,file){
 for(const [before,after] of changes)s=swap(s,before,after,file);
 const line='  const width=18*image.width/image.height;';
 const draw='  ctx.drawImage(image,x+(18-width)/2,y,width,18);';
 if(!s.includes(draw))s=swap(s,line,line+'\n'+draw,file);
 return s;
}
function patchIndex(s,file){
 const marker='gg-rank-exclusive=1';
 if(s.includes(marker))return s;
 const refs=s.match(/rank-visual-v164\.js(?:\?[^"'\s<>]*)?/g)||[];
 if(refs.length!==1)throw Error('Referencia visual inesperada: '+file);
 return s.replace(refs[0],refs[0]+(refs[0].includes('?')?'&amp;':'?')+marker);
}
const files=[];
for(const mode of ['game','classic']){
 const base=path.join(root,mode);
 for(const relative of ['public/rank-visual-v164.js','public/index.html']){
  const file=path.join(base,relative);
  if(!fs.statSync(file).isFile()||!fs.realpathSync(file).startsWith(fs.realpathSync(base)+path.sep))throw Error('Ruta inesperada: '+file);
  const original=fs.readFileSync(file,'utf8'), crlf=original.includes('\r\n');
  const clean=original.replaceAll('\r\n','\n');
  let updated=relative.endsWith('.js')?patchRank(clean,file):patchIndex(clean,file);
  if(crlf)updated=updated.replaceAll('\n','\r\n');
  files.push({mode,relative,file,original,updated});
 }
}
const stage=fs.mkdtempSync(path.join(os.tmpdir(),'gold-rank-exclusive-check-'));
try{for(const [i,f] of files.entries())if(f.relative.endsWith('.js')){const p=path.join(stage,i+'.js');fs.writeFileSync(p,f.updated);cp.execFileSync(process.execPath,['--check',p],{stdio:'inherit'});}}finally{fs.rmSync(stage,{recursive:true,force:true});}
const pending=files.filter(f=>f.original!==f.updated);
console.log('Validado GAME y CLASSIC: '+pending.length+' archivos a modificar.');
if(!apply||!pending.length){console.log(apply?'Corrección ya instalada.':'Simulación; ningún archivo modificado.');process.exit(0);}
const backup=fs.mkdtempSync(path.join(root,'backup-rank-exclusive-'));
for(const f of pending){const dest=path.join(backup,f.mode,f.relative);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(f.file,dest);}
for(const f of pending)if(fs.readFileSync(f.file,'utf8')!==f.original)throw Error('Archivo modificado durante la operación: '+f.file);
const touched=[];
try{for(const f of pending){touched.push(f);fs.writeFileSync(f.file,f.updated);}}catch(e){for(const f of touched)fs.copyFileSync(path.join(backup,f.mode,f.relative),f.file);throw e;}
console.log('PLACAS CORREGIDAS EN GAME Y CLASSIC. Textura especial solo en rango 23; rangos 1–22 usan placas GOLD individuales.');
console.log('RESPALDO: '+backup+'\nCtrl+F5 para recargar. No requiere reinicio de Node.');
