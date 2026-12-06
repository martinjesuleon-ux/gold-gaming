'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process'),os=require('node:os');
const MARK='GG_RC8495_KUCURBIUM_CLEAN';
const code=`// GG_RC8495_KUCURBIUM_CLEAN: preserve the complete catalog silhouette and its upright orientation.
let kucurbium8494=null,kucurbiumLoading8494=false;
function drawKucurbium8494(c,name,angle=0){
 if(String(name||'').trim().toLowerCase()!=='boss kucurbium')return false;
 if(!kucurbium8494&&!kucurbiumLoading8494){
  kucurbiumLoading8494=true;const img=new Image();img.decoding='async';
  img.onload=()=>{try{
   const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const g=canvas.getContext('2d',{willReadFrequently:true});
   g.drawImage(img,0,0);const w=canvas.width,h=canvas.height,d=g.getImageData(0,0,w,h),p=d.data,bg=[p[0],p[1],p[2]];
   // The supplied preview is a convex, round hull. Keep all pixels between the exterior boundary of each row, including dark armor matching the background.
   const rows=[];let l=w,r=-1,t=h,b=-1;
   for(let y=0;y<h;y++){let left=w,right=-1,count=0;
    for(let x=0;x<w;x++){const j=(y*w+x)*4;if(Math.hypot(p[j]-bg[0],p[j+1]-bg[1],p[j+2]-bg[2])>18){left=Math.min(left,x);right=Math.max(right,x);count++;}}
    rows.push(count>=3?{left,right}:null);
   }
   for(let y=0;y<h;y++){const a=rows[y];if(a){l=Math.min(l,a.left);r=Math.max(r,a.right);t=Math.min(t,y);b=Math.max(b,y);}
    for(let x=0;x<w;x++){const j=(y*w+x)*4;if(!a||x<a.left||x>a.right)p[j+3]=0;else p[j+3]=255;}
   }
   if(r<l||b<t)throw Error('Empty texture');g.putImageData(d,0,0);kucurbium8494={canvas,x:l,y:t,w:r-l+1,h:b-t+1};
  }catch(error){console.warn('F0048:',error.message);}};
  img.onerror=()=>console.warn('F0048 texture unavailable');img.src='./retro/npc-f0048.jpg?v=8494';
 }
 if(!kucurbium8494)return false;const a=kucurbium8494,W=82,H=W*a.h/a.w;c.save();try{
  // The surrounding world renderer rotates the hull with travel heading; this radial bitmap is always displayed upright.
  if(Number.isFinite(angle))c.rotate(-angle);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(a.canvas,a.x,a.y,a.w,a.h,-W/2,-H/2,W,H);
 }finally{c.restore();}return true;
}
`;
function game(s){
 if(s.includes(MARK))return s;
 const start=s.indexOf('// GG_RC8494_KUCURBIUM_ARSENAL: Use the existing F0048'),end=s.indexOf('function ship(v,isMe,npc,dt=0){',start);
 assert(start>=0&&end>start,'No se encontro la actualizacion RC84.9.4');
 assert(s.includes('drawKucurbium8494(ctx,o.name)'),'Ancla de dibujo no encontrada');
 return s.slice(0,start)+code+s.slice(end).replace('drawKucurbium8494(ctx,o.name)','drawKucurbium8494(ctx,o.name,v.a)');
}
function html(s){const re=/((?:src)=["'](?:\.\/)?game\.js)(?:\?[^"']*)?(["'])/;assert(re.test(s),'game.js no referenciado');return s.replace(re,'$1?v=8495$2');}
function install(root,apply){
 const changes=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gold8495-'));
 try{
  for(const mode of ['game','classic']){const p=path.join(root,mode,'public');assert(fs.existsSync(path.join(p,'retro/npc-f0048.jpg')),'F0048 no instalado en '+mode);
   for(const [name,fn] of Object.entries({'game.js':game,'index.html':html})){const file=path.join(p,name),old=fs.readFileSync(file,'utf8'),next=fn(old);if(old===next)continue;if(name==='game.js'){const check=path.join(tmp,mode+'.js');fs.writeFileSync(check,next);cp.execFileSync(process.execPath,['--check',check]);}changes.push({mode,name,file,old,next});}
  }
  console.log('Validado: '+changes.length+' archivos en GOLD y PVP.');
  if(!apply||!changes.length)return;
  const backup=fs.mkdtempSync(path.join(root,'backup-kucurbium-8495-'));for(const c of changes){const dest=path.join(backup,c.mode,c.name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(c.file,dest);}
  const written=[];try{for(const c of changes){written.push(c);fs.writeFileSync(c.file,c.next);}}catch(e){for(const c of written)fs.copyFileSync(path.join(backup,c.mode,c.name),c.file);throw e;}
  console.log('RC84.9.5: casco completo y orientacion original. Respaldo: '+backup);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
if(require.main===module){const i=process.argv.indexOf('--root');install(i>=0?process.argv[i+1]:'/opt/goldgaming',process.argv.includes('--apply'));}
module.exports={game,html,install};