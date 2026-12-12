'use strict';
(function(root){
 const manifest={"arrow": "./assets/formaciones-rc82/arrow.webp?v=b1dcd875dc58", "barrage": "./assets/formaciones-rc82/barrage.webp?v=6514d1f57396", "bat": "./assets/formaciones-rc82/bat.webp?v=b1efed7b850c", "chevron": "./assets/formaciones-rc82/chevron.webp?v=ab867027d6ae", "crab": "./assets/formaciones-rc82/crab.webp?v=177ec7b8a70e", "diamond": "./assets/formaciones-rc82/diamond.webp?v=a5fb9b60595c", "dome": "./assets/formaciones-rc82/dome.png?v=64b45143d2c7", "double-arrow": "./assets/formaciones-rc82/double-arrow.webp?v=e2acc61705fd", "drill": "./assets/formaciones-rc82/drill.png?v=18777ed007ff", "heart": "./assets/formaciones-rc82/heart.webp?v=1cd07e880943", "lance": "./assets/formaciones-rc82/lance.webp?v=81829fdf53f3", "moth": "./assets/formaciones-rc82/moth.webp?v=31a2a66efde9", "pincer": "./assets/formaciones-rc82/pincer.webp?v=645f9499de6e", "ring": "./assets/formaciones-rc82/ring.png?v=e4cf2ea6ae24", "star": "./assets/formaciones-rc82/star.webp?v=e3c7d7b7fa7a", "turtle": "./assets/formaciones-rc82/turtle.webp?v=9ddedf0c9bf4", "veteran": "./assets/formaciones-rc82/veteran.png?v=56626a57a2a9", "wave": "./assets/formaciones-rc82/wave.png?v=656efeecf6e1", "wheel": "./assets/formaciones-rc82/wheel.png?v=e01fb83f6600"},images=new Map(),hits={};
 const active=()=>root.ggVisualTheme?.current()==='classic';
 function record(id){
  if(!Object.hasOwn(manifest,id))return null;
  if(!images.has(id)){const img=new Image();img.src=manifest[id];images.set(id,img);}
  return images.get(id);
 }
 function paint(canvas,id){
  if(!active()||!canvas||!Object.hasOwn(manifest,id))return false;
  const img=record(id);
  const draw=()=>{if(!active()||!img.naturalWidth)return;const c=canvas.getContext('2d');if(!c)return;const w=canvas.width,h=canvas.height,s=Math.min(w/img.naturalWidth,h/img.naturalHeight);c.save();try{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.fillStyle='#101820';c.fillRect(0,0,w,h);c.drawImage(img,(w-img.naturalWidth*s)/2,(h-img.naturalHeight*s)/2,img.naturalWidth*s,img.naturalHeight*s);hits[id]=(hits[id]||0)+1;canvas.dataset.ggFormationRetro=id;}finally{c.restore();}};
  if(img.complete&&img.naturalWidth)draw();else img.addEventListener('load',draw,{once:true});
  return true;
 }
 function art(id,w,h,label){
  if(!active()||!Object.hasOwn(manifest,id))return null;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;canvas.className='gg-item-art';if(label){canvas.setAttribute('role','img');canvas.setAttribute('aria-label',label);}paint(canvas,id);return canvas;
 }
 root.ggFormationRetro8477={paint,art,report:()=>({theme:root.ggVisualTheme?.current(),available:Object.keys(manifest),loaded:[...images].filter(([k,v])=>v.complete&&v.naturalWidth).map(([k])=>k),draws:{...hits},fallback:['normal','x']})};
})(window);
