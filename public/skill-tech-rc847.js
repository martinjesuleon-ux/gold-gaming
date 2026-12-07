'use strict';
(function(root){
 // RC84.7: independently created icons and routing to previously installed skill artwork.
 const originalSkills=new Set(['absorption','alien','optics','evade1','evade2','bounty1','bounty2']);
 const packSkills=new Set(['explosives','mine1','mine2','rocket','repair','shield','heat','cruel1','cruel2','luck1','luck2','tractor1','tractor2','hull1','hull2','greed','tactics','logistics']);
 const tech=new Set(['energy-leech','backup-shields','battle-repair','precision-targeter']);
 const cache=new Map(),counts=new Map(),active=()=>root.ggVisualTheme?.current()==='classic';
 function mark(c,key){c.canvas.dataset.ggTextureKey=key;c.canvas.dataset.ggTextureStatus='retro-gold-original';counts.set(key,(counts.get(key)||0)+1);}
 function paint(c,key){
  if(!active())return false;
  let e=cache.get(key);
  const draw=()=>{if(!active()||!e.ready||!e.img.naturalWidth)return false;
   const w=c.canvas.width,h=c.canvas.height,side=Math.min(w,h);
   c.save();try{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.fillStyle='#0b141e';c.fillRect(0,0,w,h);c.drawImage(e.img,(w-side)/2,(h-side)/2,side,side);mark(c,key);}finally{c.restore();}return true;};
  if(!e){e={img:new root.Image(),ready:false,callbacks:new Set()};cache.set(key,e);e.img.onload=()=>{e.ready=true;for(const f of e.callbacks)f();e.callbacks.clear();};e.img.onerror=()=>{e.callbacks.clear();};e.img.src='./assets/habilidades-rc847/'+key+'.svg?v=1';}
  if(e.ready)return draw();
  if(e.callbacks.size<300)e.callbacks.add(draw);
  return false;
 }
 function paintTech(c,code){return tech.has(code)&&paint(c,'tech-'+code);}
 function paintSkill(c,k){
  if(!active())return false;const id=k?.id;
  if(originalSkills.has(id))return paint(c,'skill-'+id);
  if(packSkills.has(id))return !!root.ggLocalPack?.paintArt?.(c,'shop:skills:'+id,96,96);
  return false;
 }
 root.ggSkillTech847={paintTech,paintSkill,report:()=>({theme:root.ggVisualTheme?.current(),originalSkills:[...originalSkills],packSkills:[...packSkills],tech:[...tech],loaded:[...cache].filter(([,e])=>e.ready).map(([k])=>k),drawn:Object.fromEntries(counts)})};
})(window);
