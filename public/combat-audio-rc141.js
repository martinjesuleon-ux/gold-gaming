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
 let ctx=null,master=null,buffers=new Map(),voices=new Set(),lastRemote=new Map(),unlocking=null,lastError='',played=0;

 const samples=['laserLarge_000','laserLarge_001','laserLarge_002','laserLarge_003','laserLarge_004','laserSmall_003','forceField_002','thrusterFire_000','explosionCrunch_000','lowFrequency_explosion_001'];
 const ammoSample={'LCB-10':'laserLarge_000','MCB-25':'laserLarge_001','MCB-50':'laserLarge_002','UCB-100':'laserLarge_003','RSB-75':'laserLarge_004','SAB-50':'forceField_002'};
 let real=new Map(),sampleJob=null,sampleError='',retryAt=0;
 function polish(input,name){
  const sr=input.sampleRate,duration=name==='thrusterFire_000'?.34:name==='forceField_002'?.65:name==='lowFrequency_explosion_001'?.55:name==='laserSmall_003'?.33:.78;
  const n=Math.min(input.length,Math.round(sr*duration)),b=ctx.createBuffer(1,n,sr),dst=b.getChannelData(0),channels=Array.from({length:input.numberOfChannels},(_,i)=>input.getChannelData(i));let peak=0;
  for(let i=0;i<n;i++){let v=0;for(const c of channels)v+=c[i]/channels.length;const env=Math.min(1,i/(sr*.003),(n-i)/(sr*.04));dst[i]=v*env;peak=Math.max(peak,Math.abs(dst[i]));}
  if(peak>.005){const gain=Math.min(2.2,.83/peak);for(let i=0;i<n;i++)dst[i]*=gain;}return b;
 }
 function loadSamples(){
  if(real.size===samples.length)return Promise.resolve(true);
  if(sampleJob)return sampleJob;
  if(!ctx||ctx.state!=='running'||Date.now()<retryAt)return Promise.resolve(false);
  sampleJob=(async()=>{
   const next=new Map();
   for(const name of samples){
    const r=await fetch('/api/audio/kenney/'+name,{cache:'default'});if(!r.ok)throw Error('ZIP Kenney no encontrado. Déjalo en Descargas o en la carpeta del juego.');
    next.set(name,polish(await ctx.decodeAudioData(await r.arrayBuffer()),name));
   }
   real=next;sampleError='';return true;
  })().catch(e=>{sampleError=e.message;retryAt=Date.now()+5000;return false;}).finally(()=>{sampleJob=null;});
  return sampleJob;
 }
 function selectedBuffer(kind,ammo){
  const name=kind==='laser'?(ammoSample[ammo]||'laserLarge_002'):kind==='npc'?'laserLarge_003':kind==='pet'?'laserSmall_003':kind==='rocket'?'explosionCrunch_000':kind==='launcher'?'thrusterFire_000':kind;
  return real.get(name);
 }

 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}if(master&&ctx)master.gain.setTargetAtTime(prefs.enabled?prefs.volume/100:0,ctx.currentTime,.015);}
 function stop(){for(const v of voices){try{v.stop();}catch{}}voices.clear();}
 function diagnostic(){return {state:ctx?.state||'sin iniciar',sampleRate:ctx?.sampleRate||0,buffers:buffers.size,kenney:real.size,sampleError,played,enabled:prefs.enabled,volume:prefs.volume,error:lastError};}
 function setup(){
  if(ctx&&ctx.state!=='closed'&&master)return;
  const C=root.AudioContext||root.webkitAudioContext;if(!C)throw Error('Este navegador no admite Web Audio');
  ctx=new C();master=ctx.createGain();master.gain.value=prefs.enabled?prefs.volume/100:0;
  try{const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=12;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.16;master.connect(limiter);limiter.connect(ctx.destination);}
  catch{master.disconnect();master.connect(ctx.destination);}
  buffers.clear();real.clear();
 }
 function unlock(){
  if(!prefs.enabled)return Promise.resolve(false);
  if(unlocking)return unlocking;
  try{setup();}catch(e){lastError=e.message;return Promise.resolve(false);}
  // resume is invoked synchronously from the trusted click/keypress, before awaiting it.
  let resumed;try{resumed=ctx.state==='running'?Promise.resolve():ctx.resume();}catch(e){lastError=e.message;return Promise.resolve(false);}
  const timeout=new Promise((_,reject)=>{const timer=root.setTimeout(()=>reject(Error('El navegador no activó el audio; vuelve a pulsar Probar')),2200);Promise.resolve(resumed).then(()=>root.clearTimeout(timer),()=>root.clearTimeout(timer));});
  unlocking=Promise.race([resumed,timeout]).then(()=>{
   if(ctx.state!=='running')throw Error('Motor de audio '+ctx.state);
   if(!buffers.size){const next=new Map();for(const k of ['laser','pet','npc','rocket','launcher']){const pcm=synth(k),b=ctx.createBuffer(1,pcm.length,RATE);b.getChannelData(0).set(pcm);next.set(k,b);}buffers=next;}
   lastError='';void loadSamples();return true;
  }).catch(e=>{lastError=e.message;return false;}).finally(()=>{unlocking=null;});
  return unlocking;
 }
 for(const name of ['pointerdown','keydown','click'])root.addEventListener(name,()=>{if(ctx?.state!=='running'||!buffers.size)void unlock();},{passive:true});
 root.document.addEventListener('visibilitychange',()=>{if(root.document.hidden)stop();});
 function voice(kind,vol,pan,rate,delay=0,priority=false,ammo){
  if(!ctx||ctx.state!=='running'||!selectedBuffer(kind,ammo)||vol<.015||root.document.hidden||!prefs.enabled||prefs.volume===0)return false;
  if(voices.size>=MAX){if(!priority)return false;const first=[...voices].find(v=>!v.ggPriority);if(!first)return false;voices.delete(first);try{first.stop();}catch{}}
  const n=ctx.createBufferSource(),g=ctx.createGain();let p=null;try{if(typeof ctx.createStereoPanner==='function')p=ctx.createStereoPanner();}catch{}
  n.buffer=selectedBuffer(kind,ammo);n.playbackRate.value=rate;n.ggPriority=priority;g.gain.value=vol*(kind==='npc'?.8:1);
  n.connect(g);if(p){p.pan.value=pan;g.connect(p);p.connect(master);}else g.connect(master);
  voices.add(n);n.onended=()=>{voices.delete(n);try{n.disconnect();g.disconnect();if(p)p.disconnect();}catch{}};try{n.start(ctx.currentTime+delay);played++;return true;}catch(e){lastError=e.message;voices.delete(n);try{n.disconnect();g.disconnect();if(p)p.disconnect();}catch{}return false;}
 }
 function shot(l,camera,meId){try{
  if(!prefs.enabled||!ctx||ctx.state!=='running'||root.document.hidden)return;if(real.size!==samples.length){void loadSamples();return;}
  const kind=classify(l);if(kind==='npc'&&!prefs.npc)return;const own=!!meId&&l.sourceId===meId,sp=spatial(l,camera,own);if(sp.gain<.025)return;
  if(!own){const now=ctx.currentTime,prev=lastRemote.get(kind)??-Infinity;if(now-prev<(kind==='npc'?.085:.045))return;lastRemote.set(kind,now);}
  if(kind==='launcher'){const n=[3,5].includes(l.count)?l.count:1;for(let i=0;i<n;i++)voice(kind,sp.gain*.54,clamp(sp.pan+(i-(n-1)/2)*.06,-.9,.9),.9+i*.035,i*.065,own);if(n>1)voice('lowFrequency_explosion_001',sp.gain*.4,sp.pan,1,.25,own);}
  else if(kind==='rocket'){voice('launcher',sp.gain*.65,sp.pan,.87,0,own);voice('rocket',sp.gain*.8,sp.pan,1,.19,own);voice('lowFrequency_explosion_001',sp.gain*.4,sp.pan,1,.21,own);}else voice(kind,sp.gain,sp.pan,kind==='npc'?.82:1,0,own,l.ammo);
 }catch{}}
 function controls(doc){
  const section=doc.createElement('section'),title=doc.createElement('h3');title.textContent='Sonido de combate';section.append(title);
  const toggle=doc.createElement('input');toggle.type='checkbox';toggle.checked=prefs.enabled;const label=doc.createElement('label');label.append(toggle,doc.createTextNode(' Activar efectos de sonido'));toggle.onchange=()=>{prefs.enabled=toggle.checked;save();if(prefs.enabled)void unlock();else stop();};
  const volume=doc.createElement('input');volume.type='range';volume.min='0';volume.max='100';volume.step='5';volume.value=String(prefs.volume);volume.setAttribute('aria-label','Volumen de combate');const cap=doc.createElement('span');cap.textContent='Volumen: '+prefs.volume+' %';const vl=doc.createElement('label');vl.append(cap,volume);volume.oninput=()=>{prefs.volume=Number(volume.value);cap.textContent='Volumen: '+prefs.volume+' %';save();};
  const npc=doc.createElement('input');npc.type='checkbox';npc.checked=prefs.npc;const nl=doc.createElement('label');nl.append(npc,doc.createTextNode(' Sonido de disparos NPC'));npc.onchange=()=>{prefs.npc=npc.checked;save();};section.append(label,vl,nl);const output=doc.createElement('p');output.setAttribute('role','status');output.textContent='Kenney Sci-Fi Sounds · CC0. Pulsa Probar para cargar la biblioteca.';section.append(output);
  for(const [kind,name] of [['laser','Láser'],['rocket','Cohete'],['launcher','Lanzamisiles'],['npc','NPC']]){const b=doc.createElement('button');b.type='button';b.textContent='Probar '+name;b.onclick=async()=>{output.textContent='Activando audio…';if(!prefs.enabled||prefs.volume===0){output.textContent='Activa el sonido y sube el volumen.';return;}if(!await unlock()){output.textContent=lastError||'No se pudo activar el audio.';return;}output.textContent='Cargando sonidos Kenney…';if(!await loadSamples()){output.textContent=sampleError||'Biblioteca no disponible; reintenta en unos segundos.';return;}let ok=false;try{if(kind==='launcher'){for(let i=0;i<5;i++)ok=voice(kind,.55,0,1+i*.028,i*.038,true)||ok;}else if(kind==='rocket'){ok=voice('launcher',.65,0,.87,0,true);ok=voice('rocket',.8,0,1,.19,true)||ok;voice('lowFrequency_explosion_001',.4,0,1,.21,true);}else ok=voice(kind,1,0,kind==='npc'?.82:1,0,true);}catch(e){lastError=e.message;}output.textContent=ok?'Reproduciendo '+name+' · Kenney original · motor activo · '+ctx.sampleRate+' Hz · volumen '+prefs.volume+' % · sonidos emitidos '+played:'No se inició la reproducción: '+(lastError||'revisa la pestaña y el volumen');};section.append(b);}
  return section;
 }
 root.ggCombatAudio={shot,controls,unlock,diagnostic};
})(typeof window!=='undefined'?window:globalThis);
