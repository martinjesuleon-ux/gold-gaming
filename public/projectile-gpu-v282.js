'use strict';
(function(root){
 // Gold-only experimental batch: beams, pulses, rocket salvos and impact rings; SAB remains on Canvas.
 function eligible(s){if(s?.kind==='kamikaze-visual')return Number.isFinite(s.radius)&&s.radius>=2&&s.radius<=1500&&Number.isFinite(s.fade)&&s.fade>=0&&s.fade<=1;return !!s&&s.ammo!=='SAB-50'&&/^#[0-9a-f]{6}$/i.test(s.color||'')&&(s.impact===null?(!s.rocket||[1,3,5].includes(s.count)&&[s.progress,s.tailProgress,s.sideX,s.sideY].every(Number.isFinite)):Number.isFinite(s.impact)&&s.impact>=0&&s.impact<=1);}
 function rgb(hex){return [parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255];}
 // Reuse unit-circle directions between impacts and consecutive blast frames.
 const circleCache=new Map();
 function circleDirections(segments){
  if(circleCache.has(segments))return circleCache.get(segments);
  const points=new Float64Array((segments+1)*2);
  for(let i=0;i<=segments;i++){const a=2*Math.PI*i/segments;points[i*2]=Math.cos(a);points[i*2+1]=Math.sin(a);}
  if(circleCache.size>=64)circleCache.delete(circleCache.keys().next().value);
  circleCache.set(segments,points);return points;
 }
 function mesh(samples,screen,glow=0){const out=[];
  function poly(points,x,y,a,color,alpha=1){const cos=Math.cos(a),sin=Math.sin(a);const v=([dx,dy])=>out.push(x+dx*cos-dy*sin,y+dx*sin+dy*cos,color[0],color[1],color[2],alpha);for(let i=1;i<points.length-1;i++){v(points[0]);v(points[i]);v(points[i+1]);}}
  function ring(x,y,r,width,c,alpha,segments=32){const inner=Math.max(0,r-width/2),outer=r+width/2,points=circleDirections(segments);
   for(let i=0;i<segments;i++){const j=i*2,ax=points[j],ay=points[j+1],bx=points[j+2],by=points[j+3],ix=x+inner*ax,iy=y+inner*ay,ox=x+outer*ax,oy=y+outer*ay,nx=x+outer*bx,ny=y+outer*by,jx=x+inner*bx,jy=y+inner*by;
    // Same two triangles, same ordering and colors as the previous polygon fan.
    out.push(ix,iy,c[0],c[1],c[2],alpha,ox,oy,c[0],c[1],c[2],alpha,nx,ny,c[0],c[1],c[2],alpha,ix,iy,c[0],c[1],c[2],alpha,nx,ny,c[0],c[1],c[2],alpha,jx,jy,c[0],c[1],c[2],alpha);
   }
  }
  for(const s of samples){if(!eligible(s))continue;const h=screen(s.head.x,s.head.y);if(s.kind==='kamikaze-visual'){if(![h.x,h.y].every(Number.isFinite)||s.fade===0)continue;const r=s.radius,alpha=s.fade,n=Math.max(32,Math.min(256,Math.ceil(Math.PI*Math.sqrt(r))));ring(h.x,h.y,r/2,r,rgb('#ffab38'),alpha*32/255,n);if(glow>0)ring(h.x,h.y,r,7+24*glow,rgb('#ff9b40'),alpha*.18,n);ring(h.x,h.y,r,7,rgb('#ffd27a'),alpha,n);continue;}if(s.impact!==null){if(![h.x,h.y].every(Number.isFinite))continue;const f=s.impact,r=2+f*(s.rocket?24:13),c=rgb(s.color),alpha=(1-f)*.85;if(alpha>0){if(!s.alien&&glow>0)ring(h.x,h.y,r,2+8*glow,c,alpha*.18);ring(h.x,h.y,r,2,c,alpha);}continue;}const t=screen(s.tail.x,s.tail.y),l=Math.hypot(h.x-t.x,h.y-t.y);if(![h.x,h.y,t.x,t.y,s.angle,l].every(Number.isFinite)||l<=.1)continue;if(s.rocket){
    const n=s.count,spread=(i,p)=>(i-(n-1)/2)*12*Math.sin(Math.PI*Math.max(0,Math.min(1,p))),style=root.ggProjectiles238?.rocketStyle?.(s.ammo)||{tip:s.ammo==='PLT-3030'?'#ff493d':s.ammo==='R-IC3'?'#b8efff':s.ammo==='PLD-8'?'#cda8ff':'#d9e6ef',halo:s.ammo==='PLT-3030'?'#ffad68':s.ammo==='R-IC3'?'#67bfff':s.ammo==='PLD-8'?'#9e70ff':s.color,width:s.ammo==='PLT-3030'?3:s.ammo==='R-IC3'?2.5:2},c=rgb(style.halo),half=style.width/2;
    for(let i=0;i<n;i++){
     const a=spread(i,s.progress),b=spread(i,s.tailProgress),x=h.x+s.sideX*a,y=h.y+s.sideY*a,tx=t.x+s.sideX*b,ty=t.y+s.sideY*b,angle=Math.atan2(y-ty,x-tx),len=Math.hypot(x-tx,y-ty);
     if(glow>0)poly([[-len,-3*glow-1],[0,-3*glow-1],[0,3*glow+1],[-len,3*glow+1]],x,y,angle,c,.17*glow);
     poly([[-len,-half],[0,-half],[0,half],[-len,half]],x,y,angle,c);
     // Split the concave missile silhouette into convex body and fins.
     poly([[6,0],[1,-2.8],[-9,-2.8],[-9,2.8],[1,2.8]],x,y,angle,rgb('#b9c8d4'));
     poly([[-7,-2.8],[-10,-4],[-9,0],[-10,4],[-7,2.8]],x,y,angle,rgb('#b9c8d4'));
     poly([[-7,-1.5],[-2,-1.5],[-2,1.5],[-7,1.5]],x,y,angle,rgb(s.color));
     poly([[6,0],[1,-2.8],[1,2.8]],x,y,angle,rgb(style.tip));
    }continue;
   }
   const c=rgb(s.color),w=s.alien?(s.kind==='boss'?5:3.5):(s.ammo==='RSB-75'?3.5:2)*(s.enhanced?3:1);
   const count=s.ammo==='RSB-75'&&!s.alien?Math.max(1,Math.min(3,Math.floor(l/12))):1,gap=count===1?0:Math.min(5,l*.09),segment=(l-gap*(count-1))/count;
   const pulses=s.alien?[{offset:0,length:l,width:w}]:root.ggProjectiles238?.laserPulseLayout?.(s.ammo,l,s.enhanced)||Array.from({length:count},(_,i)=>({offset:i*(segment+gap),length:segment,width:w}));
   for(const {offset:d,length:q,width:v} of pulses){
    const hull=(r)=>s.alien?[[0,0],[-q*.30,-r],[-q*.72,-r*.72],[-q,0],[-q*.72,r*.72],[-q*.30,r]]:[[0,0],[-q*.16,-r],[-q*.72,-r*.65],[-q,0],[-q*.72,r*.65],[-q*.16,r]];
    const x=h.x-d*Math.cos(s.angle),y=h.y-d*Math.sin(s.angle);
    if(!s.alien&&glow>0)poly(hull(v+6*glow),x,y,s.angle,c,.18*glow);
    poly(hull(v),x,y,s.angle,c);
    const core=s.alien?[[-q*.12,0],[-q*.39,-v*.43],[-q*.67,0],[-q*.39,v*.43]]:[[-q*.06,0],[-q*.22,-v*.38],[-q*.85,0],[-q*.22,v*.38]];
    poly(core,x,y,s.angle,rgb(s.alien?(s.kind==='boss'?'#d7eeff':'#ffd2b0'):'#fff7df'));
   }
  }return new Float32Array(out);
 }
 // Physical-pixel bounds of the complete triangle batch, including glow and sparks.
 // Two pixels of padding accommodate edge antialiasing.
 function meshBounds(data,w,h,width,height){
  if(!data.length||![w,h,width,height].every(v=>Number.isFinite(v)&&v>0))return null;
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(let i=0;i<data.length;i+=6){const x=data[i],y=data[i+1];if(!Number.isFinite(x)||!Number.isFinite(y))return null;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
  if(maxX<0||maxY<0||minX>w||minY>h)return null;
  const sx=width/w,sy=height/h,x=Math.max(0,Math.floor(minX*sx)-2),y=Math.max(0,Math.floor(minY*sy)-2),r=Math.min(width,Math.ceil(maxX*sx)+2),b=Math.min(height,Math.ceil(maxY*sy)+2);
  return r>x&&b>y?{x,y,width:r-x,height:b-y}:null;
 }
 function create(doc){let canvas,gl,program,buffer,loc,position,color,failed=false;let attempts=0,successes=0,fallbacks=0,elapsedMs=0;
  function initialize(){
   if(failed)return false;if(gl)return !gl.isContextLost();
   try{canvas=doc.createElement('canvas');gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false,stencil:false,preserveDrawingBuffer:true,failIfMajorPerformanceCaveat:true});if(!gl)throw Error('webgl');
    canvas.addEventListener('webglcontextlost',()=>{failed=true;});
    const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('shader');}return s;};
    program=gl.createProgram();const v=shader(gl.VERTEX_SHADER,'attribute vec2 pos;attribute vec4 rgba;uniform vec2 viewport;varying vec4 c;void main(){gl_Position=vec4(pos.x/viewport.x*2.0-1.0,1.0-pos.y/viewport.y*2.0,0.0,1.0);c=rgba;}'),f=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec4 c;void main(){gl_FragColor=vec4(c.rgb*c.a,c.a);}');gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');
    buffer=gl.createBuffer();loc=gl.getUniformLocation(program,'viewport');position=gl.getAttribLocation(program,'pos');color=gl.getAttribLocation(program,'rgba');if(!buffer||loc===null||position<0||color<0)throw Error('buffer');return true;
   }catch{failed=true;return false;}
  }
  function render(ctx,samples,screen,w,h,dpr,glow,extraVertices=null){if(!samples.length&&!extraVertices?.length)return true;if(![w,h,dpr].every(Number.isFinite)||w<=0||h<=0||dpr<=0||!initialize())return false;
   try{const width=Math.round(w*dpr),height=Math.round(h*dpr),max=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);if(width<1||height<1||width>max||height>max||width*height>16777216)return false;if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
    let data=mesh(samples,screen,glow);if(extraVertices?.length){if(!(extraVertices instanceof Float32Array)||extraVertices.length>160*36||extraVertices.length%36!==0)return false;const combined=new Float32Array(data.length+extraVertices.length);combined.set(data);combined.set(extraVertices,data.length);data=combined;}if(!data.length)return true;if(!data.every(Number.isFinite))return false;const bounds=meshBounds(data,w,h,width,height);if(!bounds)return true;
    gl.viewport(0,0,width,height);gl.enable(gl.SCISSOR_TEST);gl.scissor(bounds.x,height-bounds.y-bounds.height,bounds.width,bounds.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(program);gl.uniform2f(loc,w,h);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,4,gl.FLOAT,false,24,8);gl.drawArrays(gl.TRIANGLES,0,data.length/6);
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR){failed=true;return false;}const {x,y,width:sw,height:sh}=bounds;ctx.drawImage(canvas,x,y,sw,sh,x*w/width,y*h/height,sw*w/width,sh*h/height);return true;
   }catch{failed=true;return false;}
  }
  function draw(ctx,samples,screen,w,h,dpr,glow,extraVertices=null){if(!samples.length&&!extraVertices?.length)return true;const start=globalThis.performance?.now()??0;const ok=render(ctx,samples,screen,w,h,dpr,glow,extraVertices);attempts++;if(ok)successes++;else fallbacks++;elapsedMs+=Math.max(0,(globalThis.performance?.now()??start)-start);return ok;}
  function resetMetrics(){attempts=successes=fallbacks=elapsedMs=0;}
  function metrics(){return {attempts,successes,fallbacks,elapsedMs,failed};}
  return {draw,eligible,metrics,resetMetrics};
 }
 const api={create,eligible,mesh,meshBounds};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ggProjectileGPU282=api;
})(typeof globalThis!=='undefined'?globalThis:this);
