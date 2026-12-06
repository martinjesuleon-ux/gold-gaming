'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process'),os=require('node:os');
const MARK='GG_RC8496_ARSENAL_UP';
const css=`
/* GG_RC8496_ARSENAL_UP: the battle rows stay in place; only the item tray scrolls. */
#hud .arsenal[data-quick-arsenal=true]{overflow:visible!important;align-content:start!important}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-wrap{position:relative!important;align-content:start!important;overflow:visible!important;min-height:0!important}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-expanded{
 position:absolute!important;bottom:calc(100% + 2px)!important;top:auto!important;left:0!important;right:0!important;
 width:100%!important;max-width:100%!important;height:auto!important;min-width:0!important;
 display:grid!important;gap:2px;overflow:visible!important;z-index:10;
}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-expanded[hidden]{display:none!important}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-tray{
 display:flex!important;flex-flow:row nowrap!important;align-items:stretch;gap:2px;
 width:100%!important;max-width:100%!important;min-width:0!important;
 overflow-x:auto!important;overflow-y:hidden!important;
 scrollbar-width:thin!important;scrollbar-color:#748ea1 #11202c;
 height:auto!important;min-height:0!important;padding:0 0 2px!important;
}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-tray:empty{display:none!important}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-tray::-webkit-scrollbar{display:block!important;height:7px!important;width:0!important}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-tray::-webkit-scrollbar-track{background:#11202c;border-radius:2px}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-tray::-webkit-scrollbar-thumb{background:#748ea1;border-radius:3px;border:1px solid #32495b}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-tray .gg-quick-item{
 flex:0 0 var(--slot)!important;width:var(--slot)!important;min-width:var(--slot)!important;max-width:var(--slot)!important
}
#hud .arsenal[data-quick-arsenal=true] .gg-quick-categories,
#hud .arsenal[data-quick-arsenal=true] .gg-quick-bar,
#hud .arsenal[data-quick-arsenal=true] .gg-premium-slots{overflow:visible!important;scrollbar-width:none!important}
`;
const js=`// GG_RC8496_ARSENAL_UP: expansion is out of flow; keep the actual combat bars inside the viewport.
(function(){
 function start(){
  const panel=document.querySelector('#hud .arsenal[data-quick-arsenal=true]'),wrap=panel?.querySelector('.gg-quick-wrap');
  if(!panel||!wrap)return;
  const bar=wrap.querySelector('.gg-quick-bar'),premium=wrap.querySelector('.gg-premium-slots'),tray=wrap.querySelector('.gg-quick-tray');let frame=0;
  function fit(){
   frame=0;if(panel.hidden||!bar||!panel.classList.contains('gg213-placed'))return;
   const rect=panel.getBoundingClientRect(),base=bar.getBoundingClientRect();
   if(!rect.width||!base.height)return;
   const bottom=Math.max(base.bottom,premium&&!premium.hidden?premium.getBoundingClientRect().bottom:0);
   const dy=Math.max(0,bottom-(window.innerHeight-6));
   if(dy>1){const top=Math.max(4,rect.top-dy);if(Math.abs(top-rect.top)>1)panel.style.setProperty('top',top+'px','important');}
  }
  function queue(){if(!frame)frame=requestAnimationFrame(fit);}
  if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(queue);ro.observe(panel);ro.observe(wrap);if(bar)ro.observe(bar);if(premium)ro.observe(premium);}
  if(typeof MutationObserver==='function'){const mo=new MutationObserver(queue);mo.observe(panel,{attributes:true,attributeFilter:['style','hidden','class']});if(premium)mo.observe(premium,{attributes:true,attributeFilter:['hidden']});}
  if(tray)tray.addEventListener('wheel',e=>{
   if(tray.scrollWidth<=tray.clientWidth)return;
   const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
   if(!delta)return;e.preventDefault();e.stopPropagation();tray.scrollLeft+=delta*(e.deltaMode===1?16:1);
  },{passive:false});
  window.addEventListener('resize',queue);queue();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
`;
function patchJs(s){
 if(s.includes(MARK))return s;
 const i=s.indexOf('// GG_RC8494_KUCURBIUM_ARSENAL: ensure stored small windows');
 if(i>=0){const tail=s.indexOf('})();',i);assert(tail>=0,'Adaptador anterior incompleto');return s.slice(0,i)+js+s.slice(tail+5);}
 assert(s.includes('gg-quick-wrap'),'Arsenal no compatible');return s+'\n'+js;
}
function patchCss(s){return s.includes(MARK)?s:s+css;}
function html(s){for(const file of ['quick-arsenal-v234.js','quick-arsenal-v234.css']){const re=new RegExp('((?:src|href)=["\x27](?:\\./)?'+file.replaceAll('.','\\.')+')(?:\\?[^"\x27]*)?(["\x27])');assert(re.test(s),'No se encontro '+file);s=s.replace(re,'$1?v=8496$2');}return s;}
function install(root,apply){
 const changes=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gold8496-'));
 try{
  for(const mode of ['game','classic'])for(const [name,fn] of Object.entries({'quick-arsenal-v234.js':patchJs,'quick-arsenal-v234.css':patchCss,'index.html':html})){
   const file=path.join(root,mode,'public',name),old=fs.readFileSync(file,'utf8'),next=fn(old);if(next===old)continue;
   if(name.endsWith('.js')){const check=path.join(tmp,mode+'.js');fs.writeFileSync(check,next);cp.execFileSync(process.execPath,['--check',check]);}
   changes.push({mode,name,file,old,next});
  }
  console.log('Validado: '+changes.length+' archivos en GOLD y PVP.');
  if(!apply||!changes.length)return;
  const backup=fs.mkdtempSync(path.join(root,'backup-arsenal-up-'));for(const c of changes){const dest=path.join(backup,c.mode,c.name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(c.file,dest);}
  const written=[];try{for(const c of changes){written.push(c);fs.writeFileSync(c.file,c.next);}}catch(e){for(const c of written)fs.copyFileSync(path.join(backup,c.mode,c.name),c.file);throw e;}
  console.log('RC84.9.6: arsenal hacia arriba, barras fijas, bandeja horizontal. Respaldo: '+backup);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
if(require.main===module){const i=process.argv.indexOf('--root');install(i>=0?process.argv[i+1]:'/opt/goldgaming',process.argv.includes('--apply'));}
module.exports={patchJs,patchCss,html,install};