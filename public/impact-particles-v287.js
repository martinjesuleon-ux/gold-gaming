'use strict';
(function(root){
 // Visual-only impact sparks. Deterministic in world space and capped per render pass.
 const MAX_PARTICLES=160,PRESETS=Object.freeze({low:0,medium:4,high:8,ultra:12});
 function seed(x,y,kind){let h=(Math.imul(Math.round(x*8),73856093)^Math.imul(Math.round(y*8),19349663))>>>0;for(let i=0;i<kind.length;i++)h=(Math.imul(h,33)^kind.charCodeAt(i))>>>0;return h||1;}
 function build(events,quality='high',budget=MAX_PARTICLES){
  const limit=Math.max(0,Math.min(MAX_PARTICLES,Math.floor(Number(budget)||0))),n=PRESETS[quality]||0,out=[];
  if(!n||!limit||!Array.isArray(events))return out;
  for(const e of events){
   if(out.length>=limit)break;
   if(!e||![e.x,e.y,e.progress].every(Number.isFinite)||e.progress<0||e.progress>=1)continue;
   const kind=e.kind==='rocket'?'rocket':e.kind==='kamikaze'?'kamikaze':'laser',count=Math.min(n,limit-out.length),color=/^#[0-9a-f]{6}$/i.test(e.color||'')?e.color:'#ffcf68',f=e.progress;
   const radius=kind==='kamikaze'?Math.min(90,Math.max(12,Number(e.radius)||40)):kind==='rocket'?38:24;
   let state=seed(e.x,e.y,kind);const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
   for(let i=0;i<count;i++){
    const angle=2*Math.PI*(i/n+random()*.6/n),speed=.55+random()*.45,dist=radius*(.15+.85*f)*speed,size=(kind==='laser'?2:3)*(1-.6*f),alpha=(1-f)**2;
    out.push({x:e.x+Math.cos(angle)*dist,y:e.y+Math.sin(angle)*dist,angle,size,alpha,color});
   }
  }return out;
 }
 function drawCanvas(ctx,particles,screen){
  if(!particles.length)return;ctx.save();try{for(const p of particles){const q=screen(p.x,p.y);ctx.globalAlpha=p.alpha;ctx.fillStyle=p.color;ctx.beginPath();ctx.moveTo(q.x+Math.cos(p.angle)*p.size*2,q.y+Math.sin(p.angle)*p.size*2);ctx.lineTo(q.x-Math.sin(p.angle)*p.size*.6,q.y+Math.cos(p.angle)*p.size*.6);ctx.lineTo(q.x-Math.cos(p.angle)*p.size,q.y-Math.sin(p.angle)*p.size);ctx.lineTo(q.x+Math.sin(p.angle)*p.size*.6,q.y-Math.cos(p.angle)*p.size*.6);ctx.closePath();ctx.fill();}}finally{ctx.restore();}
 }
 function vertices(particles,screen){const data=new Float32Array(particles.length*36);let i=0;for(const p of particles){const q=screen(p.x,p.y),c=Math.cos(p.angle),s=Math.sin(p.angle),r=parseInt(p.color.slice(1,3),16)/255,g=parseInt(p.color.slice(3,5),16)/255,b=parseInt(p.color.slice(5,7),16)/255,points=[[2*p.size,0],[0,.6*p.size],[-p.size,0],[0,-.6*p.size]];for(const k of [0,1,2,0,2,3]){const [x,y]=points[k];data.set([q.x+x*c-y*s,q.y+x*s+y*c,r,g,b,p.alpha],i);i+=6;}}return data;}
 const api={build,drawCanvas,vertices,MAX_PARTICLES,PRESETS};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ggImpactParticles287=api;
})(typeof globalThis!=='undefined'?globalThis:this);
