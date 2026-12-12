
// GG_RC1291_TECH_TEXTURES
(()=>{
 const textures={
  'energy-leech':'leech_cloud.png',
  'battle-repair':'aegis-repair-cross_glow_256.png',
  'precision-targeter':'mark_target.png',
  'backup-shields':'shield_build_up_gradient.png'
 };

 const base='/assets/effects-rc117/';
 const images={};

 for(const [code,file] of Object.entries(textures)){
  const img=new Image();
  img.src=base+file;
  images[code]=img;
 }

 function paint(ctx,code){
  const img=images[code];

  if(!ctx||!img||!img.complete||!img.naturalWidth)
   return false;

  const w=ctx.canvas.width;
  const h=ctx.canvas.height;

  ctx.save();

  try{
   ctx.clearRect(0,0,w,h);

   const scale=Math.min(
    w*.94/img.naturalWidth,
    h*.94/img.naturalHeight
   );

   const iw=img.naturalWidth*scale;
   const ih=img.naturalHeight*scale;

   ctx.imageSmoothingEnabled=true;
   ctx.imageSmoothingQuality='high';

   ctx.drawImage(
    img,(w-iw)/2,(h-ih)/2,iw,ih
   );

   return true;
  }finally{
   ctx.restore();
  }
 }

 window.gg1291PaintTech=paint;

 function update(){

  const nodes=document.querySelectorAll(
   '.gg-quick-wrap [data-gg128-item],'+
   '#gg-premium-slots [data-gg128-item],'+
   '.gg-tech-card153[data-tech]'
  );

  for(const node of nodes){

   const code=node.dataset.gg128Item||
              node.dataset.tech;

   if(!textures[code])continue;

   for(const canvas of node.querySelectorAll('canvas')){
    paint(canvas.getContext('2d'),code);
   }

   for(const img of node.querySelectorAll('img')){
    const src=img.getAttribute('src')||'';

    if(!src.includes('tech-'+code+'.svg'))
     continue;

    img.src=base+textures[code];
    img.style.objectFit='contain';
   }
  }
 }

 function init(){
  update();

  let pending=false;

  const observer=new MutationObserver(()=>{
   if(pending)return;

   pending=true;

   requestAnimationFrame(()=>{
    pending=false;
    update();
   });
  });

  observer.observe(document.body,{
   childList:true,
   subtree:true,
   attributes:true,
   attributeFilter:['data-gg128-item','data-tech']
  });

  for(const img of Object.values(images)){
   img.addEventListener('load',update);
  }

  window.addEventListener('gg:visualTheme',update);
 }

 if(document.readyState==='loading')
  document.addEventListener('DOMContentLoaded',init);
 else init();

})();
