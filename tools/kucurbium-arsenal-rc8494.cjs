'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process'),os=require('node:os');
const mark='GG_RC8494_KUCURBIUM_ARSENAL';
function asset(file){
 const src=fs.readFileSync(file,'utf8'),found=src.match(/\["F0048"[^\]]+\]/);
 assert(found,'F0048 no encontrado en el catalogo visual');
 const row=JSON.parse(found[0]);assert(row[2]==='ship83.swf'&&typeof row[7]==='string','F0048 no coincide con ship83.swf');
 const b=Buffer.from(row[7],'base64');assert(b.length>1000&&b[0]===255&&b[1]===216&&b.at(-2)===255&&b.at(-1)===217,'Bitmap F0048 invalido');return b;
}
const drawCode=`// GG_RC8494_KUCURBIUM_ARSENAL: Use the existing F0048 catalog bitmap, not an invented model.
let kucurbium8494=null,kucurbiumLoading8494=false;
function drawKucurbium8494(c,name){
 if(String(name||'').trim().toLowerCase()!=='boss kucurbium')return false;
 if(!kucurbium8494&&!kucurbiumLoading8494){
  kucurbiumLoading8494=true;const img=new Image();img.decoding='async';
  img.onload=()=>{try{
   // The original catalog has a solid preview background; make only the border-connected background transparent for in-game compositing.
   const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const g=canvas.getContext('2d',{willReadFrequently:true});
   g.drawImage(img,0,0);const w=canvas.width,h=canvas.height,d=g.getImageData(0,0,w,h),p=d.data,bg=[p[0],p[1],p[2]],seen=new Uint8Array(w*h),q=new Int32Array(w*h);let head=0,tail=0;
   const visit=i=>{if(seen[i])return;seen[i]=1;const j=i*4;if(Math.hypot(p[j]-bg[0],p[j+1]-bg[1],p[j+2]-bg[2])>29)return;q[tail++]=i;p[j+3]=0;};
   for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
   while(head<tail){const i=q[head++],x=i%w,y=Math.floor(i/w);if(x)visit(i-1);if(x<w-1)visit(i+1);if(y)visit(i-w);if(y<h-1)visit(i+w);}
   let l=w,r=-1,t=h,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]>0){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
   if(r<l||b<t)throw Error('Empty texture');g.putImageData(d,0,0);kucurbium8494={canvas,x:l,y:t,w:r-l+1,h:b-t+1};
  }catch(error){console.warn('F0048:',error.message);}};
  img.onerror=()=>console.warn('F0048 texture unavailable');img.src='./retro/npc-f0048.jpg?v=8494';
 }
 if(!kucurbium8494)return false;const a=kucurbium8494,W=82,H=W*a.h/a.w;c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(a.canvas,a.x,a.y,a.w,a.h,-W/2,-H/2,W,H);}finally{c.restore();}return true;
}
`;
function game(s){
 if(s.includes(mark))return s;
 const tag='function ship(v,isMe,npc,dt=0){',anchor='if(!npc&&window.ggSpecial8458?.draw';
 assert(s.includes(tag)&&s.includes(anchor),'Render NPC no compatible');
 return s.replace(tag,drawCode+tag).replace(anchor,'if(npc&&drawKucurbium8494(ctx,o.name)){}else '+anchor);
}
const css=`
/* GG_RC8494_KUCURBIUM_ARSENAL: show complete rows, no scrollbars. */
#hud .arsenal[data-quick-arsenal=true]{
 overflow:visible!important;min-height:max-content!important;max-height:none!important;
 min-width:min(250px,calc(100vw - 70px))!important;container-type:inline-size;
 scrollbar-width:none!important;
}
#hud .arsenal[data-quick-arsenal=true]::-webkit-scrollbar,#hud .gg-quick-wrap *::-webkit-scrollbar{display:none!important}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-wrap{
 --slot:clamp(20px,calc((100cqi - 20px)/11),82px);
 width:100%;min-width:0;overflow:visible!important;gap:2px;
}
#hud .gg-quick-wrap,#hud .gg-quick-expanded,#hud .gg-quick-categories,#hud .gg-quick-bar,#hud .gg-quick-wrap .gg-premium-slots{overflow:visible!important;scrollbar-width:none!important;min-width:0}
#hud .gg-quick-wrap .gg-quick-tray{
 display:grid!important;grid-template-columns:repeat(11,minmax(0,1fr));gap:2px;
 overflow:visible!important;scrollbar-width:none!important;min-height:0!important;height:auto!important;padding:0!important
}
#hud .gg-quick-wrap .gg-quick-tray:empty,#hud .gg-quick-expanded[hidden],#hud .gg-quick-wrap .gg-premium-slots[hidden]{display:none!important}
#hud .gg-quick-wrap .gg-quick-item{width:100%;min-width:0}
#hud .gg-quick-wrap .gg-quick-category{font-size:clamp(12px,calc(var(--slot)*.52),36px)!important}
#hud .gg-quick-wrap .gg-quick-count{font-size:clamp(6px,calc(var(--slot)*.2),13px)}
#hud .gg-quick-wrap .gg-quick-state{font-size:clamp(6px,calc(var(--slot)*.17),12px)}
`;
const quickExtra=`
// GG_RC8494_KUCURBIUM_ARSENAL: ensure stored small windows grow to fit, keep their resize handles and bring bottom back onto the viewport.
(function(){
 function fit(){const panel=document.querySelector('#hud .arsenal[data-quick-arsenal=true]');if(!panel||panel.hidden)return;const r=panel.getBoundingClientRect();
  if(!r.width||!r.height||!panel.classList.contains('gg213-placed'))return;
  const h=window.innerHeight;if(r.bottom>h-5&&r.top>5){const top=Math.max(5,h-r.height-5);if(Math.abs(top-r.top)>1)panel.style.setProperty('top',top+'px','important');}
 }
 function start(){const panel=document.querySelector('#hud .arsenal[data-quick-arsenal=true]');if(!panel)return;const wrap=panel.querySelector('.gg-quick-wrap');if(!wrap)return;
  if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(()=>requestAnimationFrame(fit));observer.observe(panel);observer.observe(wrap);}
  window.addEventListener('resize',fit);requestAnimationFrame(fit);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
`;
function quick(s){if(s.includes(mark))return s;
 // Open the category/shortcut menu by default; the original toggle still works.
 assert(s.includes('expanded.hidden=true;')&&s.includes('open=false,extraStamp=')&&s.includes('refresh();root.ggArsenalKeys?.decorate();'),'Arsenal no compatible');
 s=s.replace('expanded.hidden=true;','expanded.hidden=false;').replace('open=false,extraStamp=','open=true,extraStamp=');
 assert(s.includes("toggle.setAttribute('aria-expanded','false');"),'Arsenal toggle no compatible');
 s=s.replace("toggle.setAttribute('aria-expanded','false');","toggle.setAttribute('aria-expanded','true');");
 s=s.replace('refresh();root.ggArsenalKeys?.decorate();','buildTray();root.ggArsenalKeys?.decorate();');
 // The existing toggle text uses the appropriate close glyph; simulate its original state without toggling other settings.
 s=s.replace(/toggle\.textContent=(['"])([^\n]*?)\1;toggle\.setAttribute\('aria-expanded','true'\);expanded\.hidden=false;/,"toggle.textContent='\\u25be';toggle.setAttribute('aria-expanded','true');expanded.hidden=false;");
 return s+quickExtra;
}
function html(s){for(const f of ['game.js','quick-arsenal-v234.js','quick-arsenal-v234.css']){
 const re=new RegExp('((?:src|href)=["\x27](?:\\./)?'+f.replaceAll('.','\\.')+')(?:\\?[^"\x27]*)?(["\x27])');assert(re.test(s),'No encontrado en HTML: '+f);s=s.replace(re,'$1?v=8494$2');
 }return s;}
const patches={'public/game.js':game,'public/quick-arsenal-v234.css':s=>s.includes(mark)?s:s+css,'public/quick-arsenal-v234.js':quick,'public/index.html':html};
function install(root,catalog,apply=false){
 const texture=asset(catalog),changes=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gold8494-'));
 try{for(const mode of ['game','classic']){
  for(const [name,fn] of Object.entries(patches)){const f=path.join(root,mode,name),prev=fs.readFileSync(f),old=prev.toString('utf8'),next=fn(old.replace(/\r\n/g,'\n'));if(next===old)continue;if(name.endsWith('.js')){const check=path.join(tmp,mode+'-'+path.basename(name));fs.writeFileSync(check,next);cp.execFileSync(process.execPath,['--check',check]);}changes.push({mode,name,f,prev,next:Buffer.from(next)});}
  const name='public/retro/npc-f0048.jpg',f=path.join(root,mode,name),prev=fs.existsSync(f)?fs.readFileSync(f):null;if(!prev?.equals(texture))changes.push({mode,name,f,prev,next:texture});
 }
 console.log('Validado: '+changes.length+' archivos para GOLD y PVP.');
 if(!apply||!changes.length)return;
 const backup=fs.mkdtempSync(path.join(root,'backup-npc-arsenal-'));
 for(const c of changes)if(c.prev){const b=path.join(backup,c.mode,c.name);fs.mkdirSync(path.dirname(b),{recursive:true});fs.writeFileSync(b,c.prev);}
 const written=[];try{for(const c of changes){written.push(c);fs.mkdirSync(path.dirname(c.f),{recursive:true});fs.writeFileSync(c.f,c.next);}}catch(e){for(const c of written){if(c.prev)fs.writeFileSync(c.f,c.prev);else fs.rmSync(c.f,{force:true});}throw e;}
 console.log('RC84.9.4: Boss Kucurbium F0048 y arsenal adaptable instalados. Respaldo: '+backup);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
if(require.main===module){const arg=process.argv.indexOf('--root'),cat=process.argv.indexOf('--catalog');assert(cat>=0,'Indica --catalog archivo.html');install(arg>=0?process.argv[arg+1]:'/opt/goldgaming',process.argv[cat+1],process.argv.includes('--apply'));}
module.exports={asset,game,quick,html,install,css};