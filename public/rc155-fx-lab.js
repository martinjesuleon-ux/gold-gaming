'use strict';
(()=>{
 const $=id=>document.getElementById(id),canvas=$('gl'),overlay=$('overlay'),ctx=overlay.getContext('2d'),stats=$('stats');
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false});
 const fail=message=>{$('fallback').hidden=false;$('fallback').textContent=message;stats.textContent='GPU no disponible';};
 if(!gl||!ctx){fail('WebGL no disponible. Activa la aceleración gráfica del navegador.');return;}
 const vertex=`attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
 const fragment=`precision highp float;
 uniform vec2 uRes;uniform float uTime,uMode,uFx,uQuality,uBurst,uMotion;
 const float PI=3.14159265359;
 float sq(float x){return x*x;}
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
 float box(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
 float ell(vec3 p,vec3 r){return (length(p/r)-1.)*min(r.x,min(r.y,r.z));}
 float hull(vec3 p){
  float d=ell(p,vec3(.15,.30,.085));
  vec3 w=p;w.x=abs(w.x)-.17;w.y+=.045;w.xy=rot(-.38)*w.xy;
  d=min(d,box(w,vec3(.17,.115,.035)));
  vec3 e=p;e.x=abs(e.x)-.12;e.y+=.22;
  d=min(d,ell(e,vec3(.055,.105,.055)));
  return d;
 }
 vec3 color(){if(uFx<.5)return vec3(.64,.12,1.);if(uFx<1.5)return vec3(.08,.62,1.);if(uFx<2.5)return vec3(.08,1.,.45);return vec3(1.,.63,.08);}
 vec3 center(){return vec3(sin(uTime*.68)*.46*uMotion,cos(uTime*.49)*.15*uMotion,0.);}
 vec3 local(vec3 p){p-=center();p.xy=rot(sin(uTime*.4)*.25)*p.xy;return p;}
 float field(vec3 p){
  float rr=length(p/vec3(1.,1.,.76)),theta=atan(p.y,p.x),z=p.z;
  float strand=sin(theta*7.+z*10.+uTime*2.6+sin(theta*3.-uTime)*1.7);
  float fine=sin(theta*17.-z*19.-uTime*3.1);
  float filament=pow(max(0.,strand),7.)*.85+pow(max(0.,fine),12.)*.45;
  float shell=exp(-sq((rr-.53)*15.));
  if(uFx<.5)return shell*(.15+filament*1.7)+exp(-sq((rr-.70)*10.))*.11;
  if(uFx<1.5){float radius=.28+.43*clamp(uBurst/1.8,0.,1.);return exp(-sq((rr-radius)*24.))*(.35+filament)*max(0.,1.-uBurst/1.8);}
  if(uFx<2.5)return shell*(.25+pow(.5+.5*sin(z*24.-uTime*5.),8.)*1.6);
  return shell*(.14+pow(max(0.,sin(theta*8.+uTime*1.5)),15.)*.9);
 }
 void main(){
  vec2 uv=(gl_FragCoord.xy-uRes*.5)/uRes.y*2.6;
  vec2 tile=floor(gl_FragCoord.xy/4.);float star=step(.9975,hash(tile));
  vec3 bg=vec3(.016,.025,.050)+vec3(.05,.018,.09)*exp(-length(uv+vec2(.5,.1))*1.4)+star*vec3(.29,.38,.56);
  vec3 right=vec3(1.,0.,0.),up=normalize(vec3(0.,.89,-.46)),forward=normalize(vec3(0.,-.46,-.89));
  vec3 ro=right*uv.x+up*uv.y-forward*2.8,rd=forward;
  vec3 oc=ro-center();float b=dot(oc,rd),c=dot(oc,oc)-.82*.82,disc=b*b-c;
  float hullDisc=b*b-dot(oc,oc)+.45*.45,t=0.,hit=0.;
  if(hullDisc>0.){
   t=max(0.,-b-sqrt(hullDisc));float endHull=-b+sqrt(hullDisc);
   for(int i=0;i<48;i++){vec3 p=local(ro+rd*t);float d=hull(p);if(d<.0015){hit=1.;break;}t+=max(.004,d*.8);if(t>endHull)break;}
  }
  vec3 col=bg;
  if(hit>.5){
   vec3 p=local(ro+rd*t);vec2 e=vec2(.002,0.);
   vec3 n=normalize(vec3(hull(p+e.xyy)-hull(p-e.xyy),hull(p+e.yxy)-hull(p-e.yxy),hull(p+e.yyx)-hull(p-e.yyx)));
   vec3 l=normalize(vec3(-.7,.8,1.));float lit=max(0.,dot(n,l)),spec=pow(max(0.,dot(reflect(-l,n),normalize(-rd))),22.);
   col=vec3(.13,.19,.28)+vec3(.43,.53,.68)*lit+vec3(.82,.9,1.)*spec*.7;
   float strip=step(abs(p.x),.027)*step(abs(p.y),.19);
   col+=strip*vec3(.12,.42,.65)*(1.1+sin(uTime*2.)*.25);
   col+=vec3(.07,.3,.68)*exp(-sq((abs(p.x)-.12)*35.)-sq((p.y+.28)*25.))*1.8;
  }
  // Integrate luminous density through an actual 3D sphere, clipped by the ship.
  if(disc>0.){
   float entry=max(0.,-b-sqrt(disc)),exitT=-b+sqrt(disc);if(hit>.5)exitT=min(exitT,t);
   if(exitT>entry){
    float samples=uQuality<.5?12.:24.,stepLen=(exitT-entry)/samples;vec3 glow=vec3(0.);float opacity=0.;
    for(int i=0;i<24;i++){if(float(i)>=samples)break;vec3 p=ro+rd*(entry+(float(i)+.5)*stepLen)-center();
     float d=field(p)*stepLen*(uMode<.5?2.:uMode<1.5?3.5:5.);
     vec3 hue=mix(color(),vec3(.35,1.,1.),.22+.20*sin(p.z*12.+uTime*2.));
     glow+=hue*d*(1.-opacity*.6);opacity=clamp(opacity+d*.24,0.,.82);
    }
    col=col*(1.-opacity*.32)+glow;
   }
  }
  if(uMode<.5)col=mix(col,vec3(dot(col,vec3(.3,.59,.11)))*vec3(.72,.87,1.),.13);
  col=1.-exp(-col*1.45);gl_FragColor=vec4(pow(max(col,0.),vec3(.85)),1.);
 }`;
 function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'Shader inválido');return s;}
 let program;try{program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}catch(e){fail('No fue posible compilar el efecto: '+e.message);return;}
 gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const attr=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
 const uniforms=Object.fromEntries(['uRes','uTime','uMode','uFx','uQuality','uBurst','uMotion'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const descriptions=['Corona de plasma tridimensional, filamentos animados y estela persistente.','Energía convergente sobre la nave y destello de recarga.','Pulsos verdes, haces verticales y partículas de reparación.','Retícula holográfica y segmentos dorados que orbitan la nave.'];
 const palettes=[['#c474ff','#ff5ade','#93ffff'],['#53bfff','#a1eaff','#efffff'],['#5aff9b','#b1ffd1','#d9ffed'],['#ffc354','#ffe2a0','#fff8e4']];
 let fx=0,mode=2,burst=performance.now(),motion=1,quality='auto',scale=.65,last=0,frames=0,windowStart=performance.now(),fps=0,trail=[],running=true;
 $('description').textContent=descriptions[0];
 $('mode').onchange=e=>{mode=Number(e.target.value);trail=[];};
 $('quality').onchange=e=>{quality=e.target.value;scale=quality==='low'?.48:quality==='high'?.9:.65;};
 $('motion').onchange=e=>{motion=e.target.checked?1:0;trail=[];};
 $('burst').onclick=()=>{burst=performance.now();trail=[];};
 for(const b of $('effects').querySelectorAll('button'))b.onclick=()=>{fx=Number(b.dataset.fx);burst=performance.now();trail=[];$('description').textContent=descriptions[fx];for(const other of $('effects').querySelectorAll('button'))other.setAttribute('aria-pressed',String(other===b));};
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(1.5,window.devicePixelRatio||1),factor=Math.min(scale*dpr,1);const gw=Math.max(1,Math.round(w*factor)),gh=Math.max(1,Math.round(h*factor));if(canvas.width!==gw||canvas.height!==gh){canvas.width=gw;canvas.height=gh;gl.viewport(0,0,gw,gh);}const ow=Math.max(1,Math.round(w*dpr)),oh=Math.max(1,Math.round(h*dpr));if(overlay.width!==ow||overlay.height!==oh){overlay.width=ow;overlay.height=oh;}return {w:ow,h:oh};}
 function center(t){return {x:Math.sin(t*.68)*.46*motion,y:Math.cos(t*.49)*.15*motion};}
 function project(x,y,z,w,h){const unit=h/2.6;return {x:w/2+x*unit,y:h/2-(y*.89-z*.46)*unit};}
 function renderOverlay(t,age,now,w,h){
  ctx.clearRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  const pos=center(t),p=project(pos.x,pos.y,0,w,h),unit=h/2.6,colors=palettes[fx],count=(scale<.55?24:mode===2?72:mode===1?48:24);
  if(fx===0){const previous=trail.at(-1);if(!previous||now-previous.t>=42&&Math.hypot(previous.x-pos.x,previous.y-pos.y)>.006)trail.push({x:pos.x,y:pos.y,t:now});trail=trail.filter(a=>now-a.t<1900).slice(-45);
   for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i],q=project(a.x,a.y,0,w,h),r=project(b.x,b.y,0,w,h),f=Math.max(0,1-(now-a.t)/1900);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(r.x,r.y);for(const [width,alpha,col] of [[.10,.12,colors[0]],[.045,.30,colors[1]],[.012,.85,colors[2]]]){ctx.globalAlpha=f*alpha;ctx.strokeStyle=col;ctx.lineWidth=Math.max(1,width*unit*f);ctx.stroke();}if(i%2===0){ctx.fillStyle=colors[i%3];ctx.globalAlpha=f*.65;ctx.beginPath();ctx.arc(r.x+Math.sin(i*4+t)*unit*.06,r.y+Math.cos(i*7+t)*unit*.06,Math.max(.5,unit*.008*f),0,Math.PI*2);ctx.fill();}}
  }
  for(let i=0;i<count;i++){
   const phase=(i*.61803398875+t*(fx===2?.4:.18))%1,theta=i*2.39996323+t*(i%2?1.3:-.85),radius=fx===1?.22+.55*(1-Math.min(1,age/1.8)):.46+.15*Math.sin(i*4.8+t*2.5),z=fx===2?-.32+phase*.78:Math.sin(i*2.14+t*1.7)*.37;
   if(fx===1&&age>1.8)continue;const q=project(pos.x+Math.cos(theta)*radius,pos.y+Math.sin(theta)*radius,z,w,h),tail=project(pos.x+Math.cos(theta-.08)*radius,pos.y+Math.sin(theta-.08)*radius,z-.035,w,h);
   const opacity=(.36+.55*Math.sin(phase*Math.PI))*(fx===1?Math.max(0,1-age/1.8):1);ctx.strokeStyle=colors[i%3];ctx.globalAlpha=opacity*.55;ctx.lineWidth=Math.max(1,unit*.012);ctx.beginPath();ctx.moveTo(tail.x,tail.y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.fillStyle=colors[i%3];ctx.globalAlpha=opacity;ctx.beginPath();ctx.arc(q.x,q.y,Math.max(.7,unit*(.006+i%3*.003)),0,Math.PI*2);ctx.fill();
  }
  if(fx===3){for(let i=0;i<8;i++){const a=i*Math.PI/4+t*.35;ctx.globalAlpha=.68;ctx.strokeStyle=colors[1];ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(p.x,p.y,.66*unit,.55*unit,0,a,a+.28);ctx.stroke();}}
  if(fx===1&&age<1.8){const f=age/1.8;ctx.globalAlpha=Math.max(0,1-f);ctx.strokeStyle=colors[2];ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,(.2+.6*(1-f))*unit,(.17+.51*(1-f))*unit,0,0,Math.PI*2);ctx.stroke();}
  ctx.restore();
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();running=false;fail('La GPU perdió el contexto. Recarga el laboratorio.');});
 document.addEventListener('visibilitychange',()=>{last=0;frames=0;windowStart=performance.now();trail=[];});
 function frame(now){
  if(!running)return;requestAnimationFrame(frame);if(document.hidden)return;
  const gap=last?now-last:16;last=now;frames++;const elapsed=now-windowStart;if(elapsed>=1500){fps=Math.round(frames*1000/elapsed);frames=0;windowStart=now;if(quality==='auto'){if(fps<38)scale=Math.max(.42,scale-.08);else if(fps>55)scale=Math.min(.85,scale+.04);}stats.textContent=fps+' FPS · resolución GPU '+Math.round(scale*100)+' % · WebGL';}
  const {w,h}=resize(),t=now/1000,age=Math.max(0,(now-burst)/1000);
  gl.uniform2f(uniforms.uRes,canvas.width,canvas.height);for(const [k,v] of Object.entries({uTime:t,uMode:mode,uFx:fx,uQuality:scale<.55?0:1,uBurst:age,uMotion:motion}))gl.uniform1f(uniforms[k],v);
  gl.drawArrays(gl.TRIANGLES,0,3);renderOverlay(t,age,now,w,h);
 }
 requestAnimationFrame(frame);
})();
