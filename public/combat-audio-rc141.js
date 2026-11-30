'use strict';
(function(root){
 const RATE=24000,MAX=12,KEY='gg.combat.audio.v1',clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const launcher=new Set(['ECO-10','SAR-01','SAR-02','HSTRM-01','UBR-100','CBR']);
 const pitch={'LCB-10':1,'MCB-25':1.04,'MCB-50':1.13,'UCB-100':.88,'RSB-75':1.23,'SAB-50':.78};
 function classify(l){return l.kind==='rocket'?(l.launcher===true||launcher.has(l.ammo)?'launcher':'rocket'):l.kind==='player'?(l.pilotShot===false?'pet':'laser'):'npc';}
 function spatial(l,c,own){if(own)return {gain:1,pan:0};if(!c||![c.x,c.y,l.x,l.y,l.tx,l.ty].every(Number.isFinite))return {gain:0,pan:0};const d=Math.min(Math.hypot(l.x-c.x,l.y-c.y),Math.hypot(l.tx-c.x,l.ty-c.y));return {gain:.76*Math.pow(clamp(1-d/1150,0,1),1.55),pan:clamp((l.x-c.x)/650,-.85,.85)};}
 function synth(kind){
  const duration={laser:.24,pet:.21,npc:.29,rocket:.52,launcher:.46}[kind],n=Math.ceil(duration*RATE),out=new Float32Array(n);let seed=314159,low=0,slow=0,phase=0,phase2=0;
  for(let i=0;i<n;i++){
   const t=i/RATE;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;low+=.13*(noise-low);slow+=.025*(noise-slow);let v;
   if(['laser','pet','npc'].includes(kind)){
    const f=kind==='laser'?470+820*Math.exp(-t*23):kind==='pet'?660+380*Math.exp(-t*21):245+480*Math.exp(-t*14);
    phase+=2*Math.PI*f/RATE;phase2+=2*Math.PI*f*.51/RATE;
    const env=(1-Math.exp(-t*260))*Math.exp(-t*(kind==='npc'?13:19));
    v=env*(.68*Math.sin(phase+.24*Math.sin(phase2))+(kind==='npc'?.22:.12)*Math.sin(phase2)+.08*low+.10*Math.sin(phase*2));
   }else{
    const f=kind==='rocket'?92+190*Math.exp(-t*10):105+120*Math.exp(-t*8);
    phase+=2*Math.PI*f/RATE;phase2+=2*Math.PI*f*1.51/RATE;
    const env=(1-Math.exp(-t*130))*Math.exp(-t*7);
    v=env*(.42*Math.sin(phase)+.35*low+.25*slow+.09*Math.sin(phase2))+.025*(noise-low)*(1-Math.exp(-t*40))*Math.exp(-t*5);
   }
   out[i]=clamp(v*clamp((1-t/duration)*7,0,1),-.85,.85);
  }return out;
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={classify,spatial,synth,MAX};return;}
 let prefs={enabled:true,volume:35,npc:true};try{const p=JSON.parse(root.localStorage.getItem(KEY)||'null');if(p)prefs={enabled:p.enabled!==false,volume:Number.isFinite(p.volume)?clamp(p.volume,0,100):35,npc:p.npc!==false};}catch{}
 let ctx=null,master=null,buffers=new Map(),voices=new Set(),lastRemote=new Map(),unlocking=false;
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}if(master&&ctx)master.gain.setTargetAtTime(prefs.enabled?prefs.volume/100*.65:0,ctx.currentTime,.025);}
 function stop(){for(const v of voices){try{v.stop();}catch{}}voices.clear();}
 async function unlock(){if(!prefs.enabled||unlocking)return;unlocking=true;try{
  if(!ctx){const C=root.AudioContext||root.webkitAudioContext;if(!C)return;ctx=new C();master=ctx.createGain();master.gain.value=prefs.volume/100*.65;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-18;limiter.knee.value=16;limiter.ratio.value=6;limiter.attack.value=.003;limiter.release.value=.16;master.connect(limiter);limiter.connect(ctx.destination);}
  if(ctx.state==='suspended')await ctx.resume();
  if(ctx.state==='running'&&!buffers.size)for(const k of ['laser','pet','npc','rocket','launcher']){const pcm=synth(k),b=ctx.createBuffer(1,pcm.length,RATE);b.copyToChannel(pcm,0);buffers.set(k,b);}
 }catch{}finally{unlocking=false;}}
 for(const name of ['pointerdown','keydown'])root.addEventListener(name,unlock,{passive:true});
 root.document.addEventListener('visibilitychange',()=>{if(root.document.hidden)stop();});
 function voice(kind,vol,pan,rate,delay=0,priority=false){
  if(!ctx||ctx.state!=='running'||!buffers.has(kind)||vol<.015||root.document.hidden||!prefs.enabled||prefs.volume===0)return false;
  if(voices.size>=MAX){if(!priority)return false;const first=[...voices].find(v=>!v.ggPriority);if(!first)return false;voices.delete(first);try{first.stop();}catch{}}
  const n=ctx.createBufferSource(),g=ctx.createGain(),p=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():null;n.buffer=buffers.get(kind);n.playbackRate.value=rate;n.ggPriority=priority;g.gain.value=vol*(kind==='npc'?.7:.83);
  n.connect(g);if(p){p.pan.value=pan;g.connect(p);p.connect(master);}else g.connect(master);
  voices.add(n);n.onended=()=>{voices.delete(n);n.disconnect();g.disconnect();if(p)p.disconnect();};n.start(ctx.currentTime+delay);return true;
 }
 function shot(l,camera,meId){try{
  if(!prefs.enabled||!ctx||ctx.state!=='running'||root.document.hidden)return;
  const kind=classify(l);if(kind==='npc'&&!prefs.npc)return;const own=!!meId&&l.sourceId===meId,sp=spatial(l,camera,own);if(sp.gain<.025)return;
  if(!own){const now=ctx.currentTime,prev=lastRemote.get(kind)??-Infinity;if(now-prev<(kind==='npc'?.085:.045))return;lastRemote.set(kind,now);}
  if(kind==='launcher'){const n=[3,5].includes(l.count)?l.count:1;for(let i=0;i<n;i++)voice(kind,sp.gain*.56,clamp(sp.pan+(i-(n-1)/2)*.06,-.9,.9),1+i*.028,i*.038,own);}
  else voice(kind,sp.gain,sp.pan,kind==='laser'?(pitch[l.ammo]||1):1,0,own);
 }catch{}}
 function controls(doc){
  const section=doc.createElement('section'),title=doc.createElement('h3');title.textContent='Sonido de combate';section.append(title);
  const toggle=doc.createElement('input');toggle.type='checkbox';toggle.checked=prefs.enabled;const label=doc.createElement('label');label.append(toggle,doc.createTextNode(' Activar efectos de sonido'));toggle.onchange=()=>{prefs.enabled=toggle.checked;save();if(prefs.enabled)void unlock();else stop();};
  const volume=doc.createElement('input');volume.type='range';volume.min='0';volume.max='100';volume.step='5';volume.value=String(prefs.volume);volume.setAttribute('aria-label','Volumen de combate');const cap=doc.createElement('span');cap.textContent='Volumen: '+prefs.volume+' %';const vl=doc.createElement('label');vl.append(cap,volume);volume.oninput=()=>{prefs.volume=Number(volume.value);cap.textContent='Volumen: '+prefs.volume+' %';save();};
  const npc=doc.createElement('input');npc.type='checkbox';npc.checked=prefs.npc;const nl=doc.createElement('label');nl.append(npc,doc.createTextNode(' Sonido de disparos NPC'));npc.onchange=()=>{prefs.npc=npc.checked;save();};section.append(label,vl,nl);
  for(const [kind,name] of [['laser','Láser'],['rocket','Cohete'],['launcher','Lanzamisiles'],['npc','NPC']]){const b=doc.createElement('button');b.type='button';b.textContent='Probar '+name;b.onclick=async()=>{await unlock();if(kind==='launcher'){for(let i=0;i<5;i++)voice(kind,.55,0,1+i*.028,i*.038,true);}else voice(kind,.85,0,1,0,true);};section.append(b);}
  return section;
 }
 root.ggCombatAudio={shot,controls,unlock};
})(typeof window!=='undefined'?window:globalThis);
