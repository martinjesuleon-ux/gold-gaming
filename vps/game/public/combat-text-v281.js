'use strict';
(function(root){
 function create(doc,{maxEntries=256,maxBytes=8*1024*1024}={}){
  const cache=new Map();let bytes=0,hits=0,misses=0;
  function clear(){cache.clear();bytes=0;}
  function draw(c,label,x,y,dpr=1){
   if(!doc?.createElement||!c?.drawImage||typeof label!=='string'||label.length>96||!Number.isFinite(x)||!Number.isFinite(y)||c.textAlign!=='center'||c.textBaseline!=='alphabetic'||typeof c.fillStyle!=='string'||typeof c.strokeStyle!=='string'||c.shadowBlur>0)return false;
   const scale=Math.min(2,Math.max(1,Number(dpr)||1)),key=JSON.stringify([label,c.font,c.fillStyle,c.strokeStyle,c.lineWidth,c.lineJoin,scale]);let entry=cache.get(key);
   if(entry){hits++;cache.delete(key);cache.set(key,entry);}else{
    misses++;
    try{
     const canvas=doc.createElement('canvas'),p=canvas.getContext('2d');if(!p)return false;
     p.font=c.font;p.textAlign='center';p.textBaseline='alphabetic';const m=p.measureText(label),font=Number.parseFloat(c.font.match(/([0-9.]+)px/)?.[1])||16;
     const pad=Math.ceil(c.lineWidth+3),half=Math.ceil(Math.max(m.width/2,Math.abs(m.actualBoundingBoxLeft||0),Math.abs(m.actualBoundingBoxRight||0)))+pad,above=Math.ceil(Math.max(font,m.actualBoundingBoxAscent||0))+pad,below=Math.ceil(Math.max(font*.35,m.actualBoundingBoxDescent||0))+pad;
     if(![half,above,below].every(Number.isFinite)||half>512||above+below>128)return false;
     canvas.width=Math.ceil(half*2*scale);canvas.height=Math.ceil((above+below)*scale);const size=canvas.width*canvas.height*4;if(size>maxBytes||maxEntries<1)return false;
     p.setTransform(scale,0,0,scale,0,0);p.font=c.font;p.textAlign='center';p.textBaseline='alphabetic';p.fillStyle=c.fillStyle;p.strokeStyle=c.strokeStyle;p.lineWidth=c.lineWidth;p.lineJoin=c.lineJoin;p.strokeText(label,half,above);p.fillText(label,half,above);
     entry={canvas,half,above,width:canvas.width/scale,height:canvas.height/scale,size};while(cache.size&&(cache.size>=maxEntries||bytes+size>maxBytes)){const k=cache.keys().next().value;bytes-=cache.get(k).size;cache.delete(k);}cache.set(key,entry);bytes+=size;
    }catch{return false;}
   }
   c.drawImage(entry.canvas,x-entry.half,y-entry.above,entry.width,entry.height);return true;
  }
  return {draw,clear,stats:()=>({entries:cache.size,bytes,hits,misses})};
 }
 const api={create};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ggText281=create(root.document);
})(typeof globalThis!=='undefined'?globalThis:this);
