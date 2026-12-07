'use strict';
(function(root){
 const RATE=24000,MAX=12,KEY='gg.combat.audio.v1',clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const sampleNames=Object.freeze({laser:'laserLarge_000',pet:'laserSmall_003',npc:'laserLarge_003',rocket:'thrusterFire_000',launcher:'laserLarge_004',death:'lowFrequency_explosion_001',shield:'forceField_002'});
 const launcher=new Set(['ECO-10','SAR-01','SAR-02','HSTRM-01','UBR-100','CBR']);
 const techSounds167=Object.freeze({'energy-leech':[['shield',.44,.63,0],['laser',.22,.56,.12]],'battle-repair':[['shield',.38,1.35,0],['shield',.25,1.7,.12]],'backup-shields':[['shield',.65,.83,0],['shield',.37,1.32,.16]],'precision-targeter':[['shield',.36,1.85,0],['pet',.19,1.4,.11]],'EMP-01':[['shield',.70,.63,0],['laser',.27,.58,.08]],'SMB-01':[['death',.78,.83,0],['shield',.26,.67,.10]],'ISH-01':[['shield',.65,.76,0],['shield',.32,1.20,.14]]});
 // Original Gold Gaming weapon palette: duration, power, frequency, body, texture.
 const weaponProfiles=Object.freeze({
 'LCB-10':['beam',.20,.43,1020,.16,.12],
 'MCB-25':['beam',.25,.51,880,.24,.17],
 'MCB-50':['beam',.31,.60,740,.34,.23],
 'UCB-100':['beam',.39,.71,590,.48,.29],
 'RSB-75':['burst',.48,.80,820,.52,.34],
 'SAB-50':['drain',.35,.56,710,.30,.18],
 'R-310':['rocket',.31,.43,210,.22,.29],
 'PLT-2026':['rocket',.40,.53,185,.32,.36],
 'PLT-2021':['rocket',.49,.64,155,.44,.44],
 'PLT-3030':['rocket',.61,.76,125,.60,.51],
 'PLD-8':['electric',.38,.55,670,.23,.29],
 'DCR-250':['electric',.44,.61,390,.38,.32],
 'R-IC3':['electric',.52,.65,1060,.34,.25],
 'ECO-10':['rocket',.34,.48,205,.27,.30],
 'HSTRM-01':['rocket',.46,.62,165,.43,.40],
 'UBR-100':['rocket',.56,.72,140,.54,.47],
 'SAR-01':['drain',.31,.47,540,.24,.22],
 'SAR-02':['drain',.43,.63,430,.43,.27],
 'CBR':['rocket',.52,.69,150,.49,.45]
 });
 function weaponKey(l,kind){
  if(!['laser','rocket','launcher'].includes(kind))return kind;
  const fallback=kind==='laser'?'LCB-10':kind==='launcher'?'ECO-10':'R-310';
  return 'weapon:'+(Object.hasOwn(weaponProfiles,l.ammo)?l.ammo:fallback);
 }
 function synthWeapon(code){
  const profile=weaponProfiles[code];if(!profile)throw Error('Unknown weapon');
  const [style,duration,power,base,body,texture]=profile,n=Math.ceil(duration*RATE),out=new Float32Array(n);
  let seed=2166136261;for(const ch of code)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
  let lo=0,slow=0,prev=0,phase=0,sub=0,metal=0,peak=0;
  for(let i=0;i<n;i++){
   const t=i/RATE;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const noise=seed/2147483648-1;lo+=.14*(noise-lo);slow+=.032*(noise-slow);
   const air=noise-lo,attack=1-Math.exp(-t*600),tail=clamp((duration-t)/.035,0,1);let v=0;
   if(style==='rocket'){
    const f=base*(.45+1.45*Math.exp(-t*15));phase+=2*Math.PI*f/RATE;sub+=2*Math.PI*(44+base*.26*Math.exp(-t*11))/RATE;
    const ignition=Math.exp(-t*34),thrust=Math.exp(-t/(duration*.38)),rumble=Math.exp(-t/(duration*.44));
    v=attack*(ignition*(.52*Math.sin(phase)+.48*lo+.12*air)+thrust*(texture*(1.6*lo+.6*slow)+.06*air)+body*rumble*(.8*Math.sin(sub)+.6*slow));
    v+=attack*.09*Math.sin(phase*2.03)*Math.exp(-t*20);
   }else{
    const f=style==='drain'?base*(.65+.6*t/duration+1.0*Math.exp(-t*35)):base*(.38+1.65*Math.exp(-t*25));
    phase+=2*Math.PI*f/RATE;sub+=2*Math.PI*(48+base*.13*Math.exp(-t*18))/RATE;metal+=2*Math.PI*(f*1.47+90)/RATE;
    const pulse=style==='burst'?Math.max(0,...[0,.065,.13].map(d=>t<d?0:(1-Math.exp(-(t-d)*420))*Math.exp(-(t-d)*25))):Math.exp(-t/(duration*.22));
    const core=style==='drain'?Math.sin(phase+.7*Math.sin(metal))* (.68+.32*Math.sin(2*Math.PI*31*t)):Math.sin(phase+.48*Math.sin(metal));
    const spark=style==='electric'?.26*(noise-prev):.12*air;
    v=attack*(pulse*(.62*core+.15*Math.sin(phase*2.01)+spark+texture*.48*lo)+body*Math.exp(-t/(duration*.4))*(.72*Math.sin(sub)+.34*slow)+texture*.13*Math.sin(metal)*Math.exp(-t*13));
   }
   prev=noise;v*=tail;out[i]=v;peak=Math.max(peak,Math.abs(v));
  }
  for(let i=0;i<n;i++)out[i]=out[i]*power/Math.max(peak,.001);
  return out;
 }
 function classify(l){return l.kind==='rocket'?(l.launcher===true||launcher.has(l.ammo)?'launcher':'rocket'):l.kind==='player'?(l.pilotShot===false?'pet':'laser'):'npc';}
 function spatial(l,c,own){if(own)return {gain:1,pan:0};if(!c||![c.x,c.y,l.x,l.y,l.tx,l.ty].every(Number.isFinite))return {gain:0,pan:0};const d=Math.min(Math.hypot(l.x-c.x,l.y-c.y),Math.hypot(l.tx-c.x,l.ty-c.y));return {gain:.76*Math.pow(clamp(1-d/1150,0,1),1.55),pan:clamp((l.x-c.x)/650,-.85,.85)};}
 function synth(kind){
  const duration={laser:.24,pet:.21,npc:.29,rocket:.52,launcher:.46,death:.83,shield:.27,engine:1}[kind],n=Math.ceil(duration*RATE),out=new Float32Array(n);let seed=314159,low=0,slow=0,phase=0,phase2=0;
  for(let i=0;i<n;i++){
   const t=i/RATE;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;low+=.13*(noise-low);slow+=.025*(noise-slow);let v;
   if(kind==='engine'){
    const edge=Math.min(1,t*35,(duration-t)*35);v=edge*(.16*Math.sin(2*Math.PI*72*t)+.07*Math.sin(2*Math.PI*144*t)+.21*slow+.10*low);
   }else if(kind==='death'){
    phase+=2*Math.PI*(45+105*Math.exp(-t*18))/RATE;const env=(1-Math.exp(-t*400))*Math.exp(-t*5.4);v=env*(.48*Math.sin(phase)+.55*low+.30*slow+.13*noise*Math.exp(-t*16));
   }else if(kind==='shield'){
    phase+=2*Math.PI*(320+190*Math.exp(-t*20))/RATE;phase2+=2*Math.PI*(730+300*Math.exp(-t*17))/RATE;v=(1-Math.exp(-t*220))*Math.exp(-t*14)*(.26*Math.sin(phase)+.20*Math.sin(phase2)+.19*low);
   }else if(['laser','pet','npc'].includes(kind)){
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
   out[i]=clamp(v*(kind==='engine'?1:clamp((1-t/duration)*7,0,1)),-.85,.85);
  }return out;
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={classify,spatial,synth,synthWeapon,weaponProfiles,weaponKey,MAX,sampleNames,techSounds167};return;}
 const defaults={weapons:100,impacts:75,engine:25},channel=k=>k==='engine'?'engine':k==='death'||k==='shield'?'impacts':'weapons';
 let prefs={enabled:true,volume:35,npc:true,...defaults};try{const p=JSON.parse(root.localStorage.getItem(KEY)||'null');if(p)prefs={enabled:p.enabled!==false,volume:Number.isFinite(p.volume)?clamp(p.volume,0,100):35,npc:p.npc!==false,...Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,Number.isFinite(p[k])?clamp(p[k],0,100):v]))};}catch{}
 let ctx=null,master=null,buffers=new Map(),voices=new Set(),lastRemote=new Map(),unlocking=null,lastError='',played=0,engineNode=null,engineGain=null,sampled=0,sampling=null,sampleContext=null;
 function save(){try{root.localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}if(master&&ctx)master.gain.setTargetAtTime(prefs.enabled?prefs.volume/100:0,ctx.currentTime,.015);}
 function stopEngine(){if(engineNode){try{engineNode.stop();engineNode.disconnect();engineGain.disconnect();}catch{}engineNode=engineGain=null;}}
 function stop(){stopEngine();for(const v of voices){try{v.stop();}catch{}}voices.clear();}
 function diagnostic(){return {state:ctx?.state||'sin iniciar',sampleRate:ctx?.sampleRate||0,buffers:buffers.size,sampled,npcCount,approved,played,enabled:prefs.enabled,volume:prefs.volume,error:lastError};}
 function setup(){
  if(ctx&&ctx.state!=='closed'&&master)return;
  const C=root.AudioContext||root.webkitAudioContext;if(!C)throw Error('Este navegador no admite Web Audio');
  ctx=new C();master=ctx.createGain();master.gain.value=prefs.enabled?prefs.volume/100:0;
  try{const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=12;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.16;master.connect(limiter);limiter.connect(ctx.destination);}
  catch{master.disconnect();master.connect(ctx.destination);}
  buffers.clear();sampled=0;sampleContext=null;approved=0;approvedContext=null;
 }
 // Approved CC0 sounds: local public preview files, never third-party requests by players.
 const approvedSources={
 x1:[['LCB-10',.43,.30,1]],
 x2:[['MCB-25',.54,.55,1],['MCB-50',.64,.65,.86]], // GG RC84.9.2 X4 uses X3 source
 x4:[['UCB-100',.73,.78,1]],
 rsb:[['RSB-75',.80,.85,1]],
 launch:[['R-310',.43,.32,1.2],['PLT-2026',.53,.4,1.05],['PLT-2021',.64,.49,.91],['PLT-3030',.76,.61,.79],['ECO-10',.48,.34,1.12],['HSTRM-01',.62,.46,.98],['UBR-100',.72,.56,.83],['CBR',.69,.52,.9]],
 engine:[]
 };
 let approved=0,approvedContext=null,approvedPending=null;
 function clipApproved(current,src,seconds,peak,speed){
  const sr=src.sampleRate,step=Math.max(1,Math.floor(sr*.008)),len=src.length;
  let max=0;for(let c=0;c<src.numberOfChannels;c++)for(const v of src.getChannelData(c))max=Math.max(max,Math.abs(v));
  if(max<.001)throw Error('Grabación silenciosa');
  let start=0;outer:for(let i=0;i<len;i+=step){for(let c=0;c<src.numberOfChannels;c++){const d=src.getChannelData(c);for(let j=i;j<Math.min(len,i+step);j++)if(Math.abs(d[j])>max*.045){start=Math.max(0,i-step);break outer;}}}
  const n=Math.min(Math.floor(seconds*sr),Math.floor((len-start-1)/speed));if(n<sr*.04)throw Error('Grabación demasiado corta');
  const out=current.createBuffer(Math.min(2,src.numberOfChannels),n,sr);let p=0;
  for(let c=0;c<out.numberOfChannels;c++){const a=src.getChannelData(c),b=out.getChannelData(c);for(let i=0;i<n;i++){const x=start+i*speed,j=Math.floor(x),f=x-j;const fade=Math.min(1,i/(sr*.004),(n-1-i)/(sr*.065));b[i]=(a[j]*(1-f)+a[j+1]*f)*fade;p=Math.max(p,Math.abs(b[i]));}}
  if(p<.001)throw Error('Recorte silencioso');for(let c=0;c<out.numberOfChannels;c++){const b=out.getChannelData(c);for(let i=0;i<n;i++)b[i]*=peak/p;}return out;
 }
 function loopApproved(current,src){
  const sr=src.sampleRate,n=src.length,overlap=Math.min(Math.floor(sr*.06),Math.floor(n/8)),len=n-overlap;if(len<sr*.2)throw Error('Motor demasiado corto');
  const b=current.createBuffer(1,len,sr),a=src.getChannelData(0),d=b.getChannelData(0);let peak=0;
  for(let i=0;i<len;i++){const f=i<overlap?i/overlap:1;d[i]=i<overlap?a[len+i]*(1-f)+a[i]*f:a[i];peak=Math.max(peak,Math.abs(d[i]));}
  if(peak<.001)throw Error('Motor silencioso');for(let i=0;i<len;i++)d[i]*=.48/peak;return b;
 }
 function loadApproved(){
  if(approvedContext===ctx)return approvedPending||Promise.resolve();
  const current=ctx;approvedContext=current;
  approvedPending=Promise.allSettled(Object.entries(approvedSources).map(async([name,profiles])=>{
    const response=await root.fetch('/audio-approved-20261204/'+name+'.mp3');if(!response.ok)throw Error('Muestra no disponible: '+name);
    const bytes=await response.arrayBuffer();if(bytes.byteLength>4000000)throw Error('Muestra demasiado grande');
    const decoded=await current.decodeAudioData(bytes);if(!decoded.length||decoded.duration>30)throw Error('Grabación inválida');
    if(ctx!==current)return;
    if(name==='engine'){const b=loopApproved(current,decoded);stopEngine();buffers.set('engine',b);}
    else {const ready=profiles.map(([code,peak,duration,speed])=>['weapon:'+code,clipApproved(current,decoded,duration,peak,speed)]);for(const [k,b] of ready)buffers.set(k,b);}
    approved++;
  })).then(results=>{if(ctx===current&&results.some(r=>r.status==='rejected'))lastError='Alguna muestra aprobada no cargó; se conserva el sonido alternativo.';}).finally(()=>{approvedPending=null;});
  return approvedPending;
 }
 const npcPalette20261204={streuner:['light',.36,.28,1.13],lordakia:['light',.40,.35,.87],mordon:['medium',.45,.40,.96],saimon:['medium',.47,.35,1.12],devolarium:['space',.51,.52,.86],sibelonit:['space',.49,.42,1.06],sibelon:['mortar',.59,.61,.91],kristallin:['mortar',.55,.47,1.13],kristallon:['cannon',.65,.76,.92],titan:['titan',.78,1.12,.85]};
 let npcContext=null,npcPending=null,npcCount=0;
 function npcKey(l){
  const name=String(l.npcName||l.kind||'').toLowerCase().replace(/[^a-z]/g,'');
  const species=Object.keys(npcPalette20261204).sort((a,b)=>b.length-a.length).find(k=>name.includes(k));if(!species)return 'npc';
  const level=species==='titan'?0:name.includes('uber')||name.includes('ubber')?2:name.includes('boss')?1:0;
  const k='npc:'+species+':'+level;return buffers.has(k)?k:'npc';
 }
 function loadNpcAudio(){
  if(npcContext===ctx)return npcPending||Promise.resolve();
  const current=ctx;npcContext=current;npcCount=0;
  npcPending=Promise.allSettled(['light','medium','space','mortar','cannon','titan'].map(async family=>{
   const res=await root.fetch('/audio-npc-20261204/'+family+'.mp3');if(!res.ok)throw Error('NPC sample missing');
   const raw=await res.arrayBuffer();if(raw.byteLength>4000000)throw Error('NPC sample too large');
   const src=await current.decodeAudioData(raw);if(ctx!==current||!src.length||src.duration>30)return;
   const sr=src.sampleRate,a=src.getChannelData(0);let max=0;for(const v of a)max=Math.max(max,Math.abs(v));if(max<.001)throw Error('NPC sample silent');
   let onset=0;while(onset<a.length-1&&Math.abs(a[onset])<max*.045)onset++;onset=Math.max(0,onset-Math.floor(sr*.006));
   for(const [species,[f,peak,duration,rate]] of Object.entries(npcPalette20261204)){if(f!==family)continue;
    for(let level=0;level<(species==='titan'?1:3);level++){
     const speed=rate*(1-level*.11),n=Math.min(Math.floor(sr*duration*(1+level*.12)),Math.floor((a.length-onset-1)/speed));if(n<sr*.04)throw Error('NPC clip too short');
     const b=current.createBuffer(1,n,sr),d=b.getChannelData(0);let p=0;
     for(let i=0;i<n;i++){const x=onset+i*speed,j=Math.floor(x),q=x-j;d[i]=(a[j]*(1-q)+a[j+1]*q)*Math.min(1,i/(sr*.004),(n-1-i)/(sr*.045));p=Math.max(p,Math.abs(d[i]));}
     if(p<.001)throw Error('NPC clip silent');for(let i=0;i<n;i++)d[i]*=Math.min(.82,peak*(1+level*.12))/p;
     buffers.set('npc:'+species+':'+level,b);
    }
   }npcCount++;
  })).finally(()=>{npcPending=null;});return npcPending;
 }
 function loadSamples(){
  if(sampleContext===ctx||sampling)return;const current=ctx;sampleContext=current;
  sampling=Promise.allSettled(Object.entries(sampleNames).map(async ([kind,name])=>{const response=await root.fetch('/audio-rc143/'+name+'.ogg');if(!response.ok)throw Error('Muestra no disponible');const bytes=await response.arrayBuffer();if(bytes.byteLength>1048576)throw Error('Muestra demasiado grande');const decoded=await current.decodeAudioData(bytes);if(!decoded.length||decoded.duration>8)throw Error('Muestra inválida');if(ctx!==current)return;let peak=0;for(let c=0;c<decoded.numberOfChannels;c++)for(const v of decoded.getChannelData(c))peak=Math.max(peak,Math.abs(v));if(!Number.isFinite(peak)||peak<.001)throw Error('Muestra silenciosa');const gain=Math.min(3,.62/peak);for(let c=0;c<decoded.numberOfChannels;c++){const data=decoded.getChannelData(c);for(let i=0;i<data.length;i++)data[i]*=gain;}buffers.set(kind,decoded);sampled++;})).finally(()=>{sampling=null;});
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
   if(!buffers.size){const next=new Map();for(const k of ['laser','pet','npc','rocket','launcher','death','shield','engine']){const pcm=synth(k),b=ctx.createBuffer(1,pcm.length,RATE);b.getChannelData(0).set(pcm);next.set(k,b);}for(const code of Object.keys(weaponProfiles)){const pcm=synthWeapon(code),b=ctx.createBuffer(1,pcm.length,RATE);b.getChannelData(0).set(pcm);next.set('weapon:'+code,b);}buffers=next;}
   lastError='';void restorePrivateAudio();return true;
  }).catch(e=>{lastError=e.message;return false;}).finally(()=>{unlocking=null;});
  return unlocking;
 }
 for(const name of ['pointerdown','keydown','click'])root.addEventListener(name,()=>{if(ctx?.state!=='running'||!buffers.size)void unlock();},{passive:true});
 const iosAudioRC066=(/iPhone|iPad|iPod/i.test(navigator.userAgent)||
(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));

 function recoverAudioRC066(){
  if(!iosAudioRC066||root.document.hidden||!prefs.enabled)return;
  if(ctx?.state!=='running'||!buffers.size)void unlock();
 }

 root.document.addEventListener('visibilitychange',()=>{
  if(root.document.hidden)stop();
  else recoverAudioRC066();
 });

 if(iosAudioRC066){
  root.addEventListener('pageshow',recoverAudioRC066);
  root.addEventListener('focus',recoverAudioRC066);
  root.addEventListener('touchend',recoverAudioRC066,{
   capture:true,passive:true
  });
 }

 function voice(kind,vol,pan,rate,delay=0,priority=false){
  vol*=prefs[channel(kind)]/100;
  if(!ctx||ctx.state!=='running'||!buffers.has(kind)||vol<.015||root.document.hidden||!prefs.enabled||prefs.volume===0)return false;
  if(voices.size>=MAX){if(!priority)return false;const first=[...voices].find(v=>!v.ggPriority);if(!first)return false;voices.delete(first);try{first.stop();}catch{}}
  const n=ctx.createBufferSource(),g=ctx.createGain();let p=null;try{if(typeof ctx.createStereoPanner==='function')p=ctx.createStereoPanner();}catch{}
  n.buffer=buffers.get(kind);n.playbackRate.value=rate;n.ggPriority=priority;g.gain.value=Math.min(.95,vol)*
  (kind==='npc'||kind.startsWith('npc:')?.8:1)*
  (priority?1:Math.max(.45,1-voices.size*.045));
  n.connect(g);if(p){p.pan.value=pan;g.connect(p);p.connect(master);}else g.connect(master);
  voices.add(n);n.onended=()=>{voices.delete(n);try{n.disconnect();g.disconnect();if(p)p.disconnect();}catch{}};try{n.start(ctx.currentTime+delay);played++;return true;}catch(e){lastError=e.message;voices.delete(n);try{n.disconnect();g.disconnect();if(p)p.disconnect();}catch{}return false;}
 }
 function shot(l,camera,meId){try{
  if(!prefs.enabled||!ctx||ctx.state!=='running'||root.document.hidden)return;
  const kind=classify(l);if(kind==='npc'&&!prefs.npc)return;const own=!!meId&&l.sourceId===meId,sp=spatial(l,camera,own);if(sp.gain<.025)return;
  if(!own){const now=ctx.currentTime,prev=lastRemote.get(kind)??-Infinity;if(now-prev<(kind==='npc'?.085:.045))return;lastRemote.set(kind,now);}
  
  let key=kind==='npc'?npcKey(l):weaponKey(l,kind);
  if(kind==='npc'){
   const name=String(l.npcName||'').toLowerCase();
   const level=/uber/.test(name)?2:/boss/.test(name)?1:0;
   const families={
    streuner:'nettel',
    lordakia:'nettel',
    mordon:'absorber',
    saimon:'saimon',
    devolarium:'devolarium',
    sibelonit:'protegit',
    sibelon:'protegit',
    kristallin:'kristallon',
    kristallon:'kristallon',
    hitac:'hitac'
   };
   const species=Object.keys(families)
    .sort((a,b)=>b.length-a.length)
    .find(n=>name.includes(n));
   if(species){
    const base='npc:'+families[species]+':';
    if(buffers.has(base+level))key=base+level;
    else if(buffers.has(base+'0'))key=base+'0';
   }
  }
  if(kind==='rocket'||kind==='launcher'){
   if(/PLT-3030|PLT-2021|HSTRM-01|UBR-100/.test(String(l.ammo))
      &&buffers.has('private:rocket_alt')){
    key='private:rocket_alt';
   }else if(buffers.has('weapon:R-310')){
    key='weapon:R-310';
   }
  }

  if(kind==='launcher'){const n=[3,5].includes(l.count)?l.count:1;for(let i=0;i<n;i++)voice(key,sp.gain*(n===1?1:.68/Math.sqrt(n)),clamp(sp.pan+(i-(n-1)/2)*.09,-.9,.9),1+i*.023,i*.055,own);}
  else voice(key,sp.gain,sp.pan,1,0,own);
 }catch{}}
 function impact(kind,x,y,camera,own=false){try{if(!['death','shield'].includes(kind)||!ctx||ctx.state!=='running')return;const sp=spatial({x,y,tx:x,ty:y},camera,own),key='impact:'+kind,now=ctx.currentTime;if(now-(lastRemote.get(key)??-Infinity)<.09)return;if(voice(kind,sp.gain*.8,sp.pan,1,0,own))lastRemote.set(key,now);}catch{}}
 function technology(code,x,y,camera,own=false,drain=false){try{
  const aliases={'repair-hp':'battle-repair','repair-shield':'backup-shields','repair-pod':'battle-repair','draw-fire':'SMB-01','fortify':'ISH-01','protect':'backup-shields','travel':'precision-targeter','recon':'precision-targeter','jam':'EMP-01','mark':'precision-targeter','ultimate-cloak':'energy-leech','weaken':'energy-leech','fortress':'ISH-01','nano-repair':'battle-repair','prism':'backup-shields','singularity':'energy-leech','afterburner':'SMB-01'};const layers=techSounds167[code]||techSounds167[aliases[code]];if(!layers||!ctx||ctx.state!=='running'||!Number.isFinite(x)||!Number.isFinite(y))return;
  const sp=spatial({x,y,tx:x,ty:y},camera,own),key='tech:'+code,now=ctx.currentTime;if(sp.gain<.025||now-(lastRemote.get(key)??-Infinity)<(drain?.75:.24))return;
  const pk='private:'+(aliases[code]||code);
  if(buffers.has(pk)){
   if(voice(pk,sp.gain*.8,sp.pan,1,0,own))lastRemote.set(key,now);
   return;
  }
  let ok=false;for(const [kind,volume,rate,delay] of layers)ok=voice(kind,sp.gain*volume*(drain?.65:1),sp.pan,rate,delay,own)||ok;if(ok)lastRemote.set(key,now);
 }catch{}}
 function engine(power,active){try{if(!prefs.enabled||!prefs.engine||!prefs.volume||root.document.hidden||!ctx||ctx.state!=='running'||!buffers.has('engine')){stopEngine();return;}if(!active){if(engineGain)engineGain.gain.setTargetAtTime(0,ctx.currentTime,.10);return;}const p=clamp(Number(power)||0,0,1);if(!engineNode){engineNode=ctx.createBufferSource();engineGain=ctx.createGain();engineNode.buffer=buffers.get('engine');engineNode.loop=true;engineGain.gain.value=0;engineNode.connect(engineGain);engineGain.connect(master);engineNode.start();}engineGain.gain.setTargetAtTime((.025+.16*p)*prefs.engine/100,ctx.currentTime,.09);engineNode.playbackRate.setTargetAtTime(.85+.38*p,ctx.currentTime,.12);}catch{stopEngine();}}

 function privateAudioDB(){
  return new Promise((resolve,reject)=>{
   const r=root.indexedDB.open('gg-pvp-private-audio',1);
   r.onupgradeneeded=()=>r.result.createObjectStore('sounds');
   r.onsuccess=()=>resolve(r.result);
   r.onerror=()=>reject(r.error);
  });
 }
 const privateMap={
  saimon1:'npc:saimon:1',
  saimon2:'npc:saimon:2',
  crystal1:'npc:kristallon:1',
  crystal2:'npc:kristallon:2',
  absorber0:'npc:absorber:0',
  absorber1:'npc:absorber:1',
  absorber2:'npc:absorber:2',
  protegit0:'npc:protegit:0',
  protegit1:'npc:protegit:1',
  protegit2:'npc:protegit:2',
  nettel0:'npc:nettel:0',
  nettel1:'npc:nettel:1',
  nettel2:'npc:nettel:2',
  rocket_alt:'private:rocket_alt',
  rocket_impact1:'private:rocket_impact1',
  rocket_impact2:'private:rocket_impact2',
  pet_activation:'private:pet_activation',
  pet_deactivation:'private:pet_deactivation',
  pet_healing:'private:pet_healing',
  pet_destruction:'private:pet_destruction',
  pet_levelup:'private:pet_levelup',
  pet_command:'private:pet_command',
  pet_error:'private:pet_error',
  hitac:'npc:hitac:0',
  explosion_large:'private:explosion_large',

  x1:'weapon:LCB-10',x2:'weapon:MCB-25',
  x3:'weapon:MCB-50',x4:'weapon:UCB-100',
  rsb:'weapon:RSB-75',sab:'weapon:SAB-50',
  launch:'weapon:R-310',engine:'engine',
  explosion:'death',rocket_impact:'private:rocket_impact',
  emp:'private:EMP-01',smartbomb:'private:SMB-01',
  instashield:'private:ISH-01',repair:'private:battle-repair',
  kamikaze:'private:kamikaze',
  portal_jump:'private:portal_jump',
  portal_done:'private:portal_done',
  saimon:'npc:saimon:0',
  devolarium:'npc:devolarium:0',
  crystal:'npc:kristallon:0'
 };
 let privateContext=null;
 async function restorePrivateAudio(){
  if(privateContext===ctx)return;
  const current=ctx;
  privateContext=current;
  try{
   await Promise.allSettled([loadApproved(),loadNpcAudio()]);

   const response=await root.fetch('/audio-retro-v5/manifest.json?v=1');
   if(!response.ok)throw Error('Audio manifest unavailable');
   const names=await response.json();
   const files=(await Promise.allSettled(names.map(async name=>{
    const r=await root.fetch('/audio-retro-v5/'+encodeURIComponent(name));
    if(!r.ok)throw Error(name);
    return new File([await r.blob()],name,{type:'audio/mpeg'});
   }))).filter(r=>r.status==='fulfilled').map(r=>r.value);
   console.info('[AUDIO RETRO] Archivos cargados:',files.length);
   for(const file of files){
    const name=file.name.replace(/\.mp3$/i,'').toLowerCase();
    if(!privateMap[name])continue;
    try{
     const b=await current.decodeAudioData(await file.arrayBuffer());
     if(ctx!==current||!b.length||b.duration>30)continue;
     if(name==='engine')stopEngine();
     buffers.set(privateMap[name],b);
    }catch{}
   }
  }catch(e){privateContext=null;lastError=e.message;}
 }
 function controls(doc){
  const section=doc.createElement('section'),title=doc.createElement('h3');title.textContent='Sonido de combate';section.append(title);
  const toggle=doc.createElement('input');toggle.type='checkbox';toggle.checked=prefs.enabled;const label=doc.createElement('label');label.append(toggle,doc.createTextNode(' Activar efectos de sonido'));toggle.onchange=()=>{prefs.enabled=toggle.checked;save();if(prefs.enabled)void unlock();else stop();};
  const volume=doc.createElement('input');volume.type='range';volume.min='0';volume.max='100';volume.step='5';volume.value=String(prefs.volume);volume.setAttribute('aria-label','Volumen de combate');const cap=doc.createElement('span');cap.textContent='Volumen: '+prefs.volume+' %';const vl=doc.createElement('label');vl.append(cap,volume);volume.oninput=()=>{prefs.volume=Number(volume.value);cap.textContent='Volumen: '+prefs.volume+' %';save();};
  const npc=doc.createElement('input');npc.type='checkbox';npc.checked=prefs.npc;const nl=doc.createElement('label');nl.append(npc,doc.createTextNode(' Sonido de disparos NPC'));npc.onchange=()=>{prefs.npc=npc.checked;save();};section.append(label,vl,nl);for(const [key,name] of [['weapons','Armas'],['impacts','Escudos y explosiones'],['engine','Propulsión']]){const range=doc.createElement('input'),cap=doc.createElement('span'),wrap=doc.createElement('label');range.type='range';range.min='0';range.max='100';range.step='5';range.value=String(prefs[key]);range.setAttribute('aria-label','Volumen '+name);cap.textContent=name+': '+prefs[key]+' %';wrap.append(cap,range);range.oninput=()=>{prefs[key]=Number(range.value);cap.textContent=name+': '+prefs[key]+' %';save();};section.append(wrap);}const output=doc.createElement('p');output.setAttribute('role','status');output.textContent='Pulsa Probar para activar y verificar el audio.';section.append(output);
  for(const [kind,name] of [['laser','Láser'],['rocket','Cohete'],['launcher','Lanzamisiles'],['npc','NPC'],['death','Explosión'],['shield','Escudo'],['engine','Propulsión']]){const b=doc.createElement('button');b.type='button';b.textContent='Probar '+name;b.onclick=async()=>{output.textContent='Activando audio…';if(!prefs.enabled||prefs.volume===0){output.textContent='Activa el sonido y sube el volumen.';return;}if(!await unlock()){output.textContent=lastError||'No se pudo activar el audio.';return;}await loadApproved();let ok=false;try{if(kind==='launcher'){for(let i=0;i<5;i++)ok=voice('weapon:ECO-10',.68/Math.sqrt(5),0,1+i*.023,i*.055,true)||ok;}else ok=voice(weaponKey({},kind),1,0,1,0,true);}catch(e){lastError=e.message;}output.textContent=ok?'Reproduciendo '+name+' · motor activo · '+ctx.sampleRate+' Hz · volumen '+prefs.volume+' % · grabaciones aprobadas '+approved+'/'+Object.keys(approvedSources).length+' · sonidos emitidos '+played:'No se inició la reproducción: '+(lastError||'revisa la pestaña y el volumen');};section.append(b);}
  const palette=doc.createElement('div'),heading=doc.createElement('h3');heading.textContent='Arsenal espacial GOLD · prueba por munición';palette.append(heading);
  for(const code of Object.keys(weaponProfiles)){const b=doc.createElement('button');b.type='button';b.textContent='Probar '+code;b.onclick=async()=>{if(!await unlock()){output.textContent=lastError||'Activa el audio';return;}await loadApproved();const ok=voice('weapon:'+code,1,0,1,0,true);output.textContent=ok?'Arsenal GOLD · '+code:'No se inició la reproducción';};palette.append(b);}section.append(palette);
  const npcTest=doc.createElement('div'),npcHeading=doc.createElement('h3');npcHeading.textContent='Pruebas de NPC';npcTest.append(npcHeading);
  for(const name of Object.keys(npcPalette20261204)){const b=doc.createElement('button');b.type='button';b.textContent='Probar '+name;b.onclick=async()=>{if(!await unlock())return;await loadNpcAudio();const key=npcKey({npcName:name});voice(key,.85,0,1,0,true);output.textContent='NPC: '+name+' · muestras '+npcCount+'/6'+(key==='npc'?' · sonido alternativo':'');};npcTest.append(b);}
  const credit=doc.createElement('a');credit.href='/audio-npc-20261204/SOURCES.txt';credit.target='_blank';credit.rel='noopener';credit.textContent='Créditos de audio NPC · TITAN: TommasoMotteran (CC BY 4.0)';npcTest.append(credit);section.append(npcTest);

  const importer=doc.createElement('input');
  importer.type='file';
  importer.accept='.mp3,audio/mpeg';
  importer.multiple=true;
  const status=doc.createElement('p');
  const labelImport=doc.createElement('h3');
  labelImport.textContent='PVP - Importar sonidos privados';

  importer.onchange=async()=>{
   if(!await unlock())return;
   await Promise.allSettled([loadApproved(),loadNpcAudio()]);
   try{
    const db=await privateAudioDB();
    let count=0;
    for(const file of importer.files){
     const name=file.name.replace(/\.mp3$/i,'').toLowerCase();
     if(!privateMap[name]||file.size>4000000)continue;
     try{
      const b=await ctx.decodeAudioData(await file.arrayBuffer());
      if(!b.length||b.duration>30)continue;
      await new Promise((resolve,reject)=>{
       const t=db.transaction('sounds','readwrite');
       t.objectStore('sounds').put(file,name);
       t.oncomplete=resolve;
       t.onerror=()=>reject(t.error);
       t.onabort=()=>reject(t.error);
      });
      if(name==='engine')stopEngine();
      buffers.set(privateMap[name],b);
      count++;
     }catch{}
    }
    db.close();
    status.textContent=count+' sonidos privados guardados';
   }catch(e){status.textContent=e.message;}
  };
  const reset=doc.createElement('button');
  reset.type='button';
  reset.textContent='Restaurar sonidos';
  reset.onclick=async()=>{
   const db=await privateAudioDB();
   const t=db.transaction('sounds','readwrite');
   t.objectStore('sounds').clear();
   t.oncomplete=()=>{db.close();root.location.reload();};
  };
  section.append(labelImport,importer,status,reset);
  return section;
 }
 
 function privateEffect(name,x,y,camera,own=false){
  try{
   if(!ctx||ctx.state!=='running')return false;
   const key='private:'+name;
   if(!buffers.has(key))return false;
   const sp=spatial({x,y,tx:x,ty:y},camera,own);
   if(sp.gain<.025)return false;
   return voice(key,sp.gain*.85,sp.pan,1,0,own);
  }catch{return false;}
 }
 root.ggCombatAudio={shot,impact,technology,engine,controls,unlock,diagnostic,privateEffect};

})(typeof window!=='undefined'?window:globalThis);
