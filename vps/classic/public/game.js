// GG_UBA_TEAMS_RC8493
// GG_INVASION_ACCESS_RC8487
// GG_RESPAWN_BASE_RC8485
// GG_UBA_LIVE_SERIES_20261205
'use strict';
const $=id=>document.getElementById(id), canvas=$('space'), ctx=canvas.getContext('2d'), mini=$('mini'), m=mini.getContext('2d');
const networkDecoder=window.ggNetwork280?.decoder();const socket=io({path:'/socket.io',auth:{stateProtocol:networkDecoder?80:0}});
// GG_LEGENDS_SOCKET_V21
window.ggLegendsSocketV21=socket;
window.GoldLegendsV20?.bind(socket);
let networkBytes=0,networkFrames=0,networkSkipped=0,networkSince=null;const networkTextEncoder=new TextEncoder(); let world={w:12000,h:8000}, meId=null, profile=null, state={players:[],npcs:[],boxes:[]}, joined=false, selected=null, attacking=false, pendingSelectUntil=0, pendingAttackUntil=0, combatCommandSerial=0, dest=null, noticeTimer, W=innerWidth,H=innerHeight,DPR=1;
let camera={x:6000,y:4000}, entities=new Map(), lasers=[], last=performance.now(), lastHud=0, visualSpeed=0;
const laserDiag={server:'?',received:0,paired:0,drawn:0,lastId:0,kind:'—'};
function npcLiveDiagnostic(){
 const me=entities.get('p'+meId);if(!me)return null;
 const list=state.npcs.filter(n=>n.ai&&Math.hypot(n.x-me.data.x,n.y-me.data.y)<750);
 const chosen=state.npcs.find(n=>n.id===selected&&n.ai)||list.sort((a,b)=>distance(a,me.data)-distance(b,me.data))[0];
 if(!chosen)return null;const v=entities.get('n'+chosen.id);
 return {name:chosen.name,mode:chosen.ai.mode,profile:chosen.ai.profile,interaction:chosen.ai.interaction,armed:chosen.ai.armed,range:chosen.ai.range,delay:chosen.ai.delay,step:chosen.ai.step,speed:chosen.ai.speed,baseSpeed:chosen.ai.baseSpeed,x:Math.round(chosen.x),y:Math.round(chosen.y),drawX:Math.round(v?.x??chosen.x),drawY:Math.round(v?.y??chosen.y),pilotX:Math.round(me.data.x),pilotY:Math.round(me.data.y)};
}
window.ggNpcDiagnostic=npcLiveDiagnostic;
function updateLaserDiag(){const node=document.getElementById('gg-build-status');if(!node)return;const npc=npcLiveDiagnostic();const modes={observe:'observa',orbit:'orbita',cross:'cruza',pursue:'persigue'};const label='RC241 · servidor '+laserDiag.server+(npc?' · '+npc.name+' '+(modes[npc.mode]||npc.mode)+' · '+npc.speed+'/'+npc.baseSpeed+' u/s · '+(npc.delay/1000).toFixed(1)+'s · R'+npc.range+' · '+(npc.armed?'armado':'neutral')+' · maniobra '+npc.step:' · sin NPC en combate'); if(node.textContent!==label)node.textContent=label;node.title=npc?'NPC servidor '+npc.x+','+npc.y+' · visible '+npc.drawX+','+npc.drawY+' · piloto '+npc.pilotX+','+npc.pilotY:'Láseres dibujados '+laserDiag.drawn+'/2';}
fetch('/api/build',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{laserDiag.server=v?.build||'antiguo';updateLaserDiag();}).catch(()=>{laserDiag.server='sin respuesta';updateLaserDiag();});
window.ggLaserDiagnostic=()=>({...laserDiag,client:'RC148',renderer:typeof window.ggProjectiles238?.drawPairedPilot==='function'});
let trace148=null;
function cancelTrace148(){if(trace148?.timer)clearTimeout(trace148.timer);trace148=null;const b=document.getElementById('gg148-trace');if(b){b.disabled=false;b.textContent='DIAGNÓSTICO';}}
function setupTrace148(){
 const host=document.querySelector('.pilot-actions');if(!host||document.getElementById('gg148-trace'))return;
 const b=document.createElement('button');b.id='gg148-trace';b.type='button';b.className='small';b.hidden=true;b.textContent='DIAGNÓSTICO';host.prepend(b);
 b.onclick=()=>{if(!joined||!socket.connected||trace148)return;b.disabled=true;
 socket.timeout(5000).emit('gg148:trace','start',(err,res)=>{if(err||!res?.ok){b.disabled=false;notice(res?.error||'Diagnóstico no disponible');return;}
 if(!joined||!socket.connected){cancelTrace148();return;}
 const trace={start:performance.now(),received:[],rendered:new Set(),timer:null};trace148=trace;b.textContent='MIDIENDO 22 s';notice('Mantén el ataque con x3 durante 22 segundos');
 trace.timer=setTimeout(()=>{if(trace148!==trace)return;socket.timeout(5000).emit('gg148:trace','report',(err,res)=>{if(trace148!==trace)return;cancelTrace148();if(err||!res?.report){notice('No se pudo recuperar el diagnóstico');return;}
 const a=res.report,intervals=trace.received.slice(1).map((x,i)=>Math.round(x-trace.received[i]));
 const panel=document.createElement('dialog');const title=document.createElement('h2');title.textContent='Diagnóstico de combate RC148';
 const result=document.createElement('pre');result.textContent=['Servidor: '+a.shots+' disparos / '+a.attempts+' intentos','Cliente: '+trace.received.length+' recibidos / '+trace.rendered.size+' dibujados','Daños positivos: '+a.damage,'Numeros de laser: '+(trace.damageReceived||0)+' recibidos / '+(trace.damageDrawn||0)+' dibujados','Resultados sin dano: '+(a.miss||0)+' fallos / '+(a.blocked||0)+' bloqueados / '+(a.protected||0)+' protegidos','Cancelados tras transacción: '+a.canceled,'Intervalos servidor (ms): '+a.intervals.join(', '),'Intervalos cliente (ms): '+intervals.join(', '),'Tiempo BD (ms): '+a.dbMs.join(', '),'Muestras cada 200 ms:',...Object.entries(a.reasons).map(([k,v])=>k+': '+v)].join('\n');
 const close=document.createElement('button');close.type='button';close.textContent='Cerrar';close.onclick=()=>panel.close();panel.addEventListener('close',()=>panel.remove(),{once:true});panel.append(title,result,close);document.body.append(panel);panel.showModal();
 });},22500);
 });};
}
let follow149=false,followPending149=false,followGeneration149=0;
function paintFollow149(){const b=document.getElementById('gg149-follow');if(!b)return;b.disabled=followPending149;b.textContent=follow149?'SEGUIR NPC: SÍ':'SEGUIR NPC: NO';b.setAttribute('aria-pressed',String(follow149));}
function setupFollow149(){const host=document.querySelector('.pilot-actions');if(!host||document.getElementById('gg149-follow'))return;const b=document.createElement('button');b.id='gg149-follow';b.type='button';b.className='small';b.hidden=true;b.title='Seguimiento de NPC en combate. El movimiento manual tiene prioridad.';host.prepend(b);paintFollow149();
 b.onclick=()=>{if(!joined||!socket.connected||followPending149)return;followPending149=true;paintFollow149();const g=++followGeneration149;socket.timeout(5000).emit('gg149:follow',!follow149,(err,r)=>{if(g!==followGeneration149)return;followPending149=false;if(!err&&r?.ok){follow149=r.enabled===true;notice(follow149?'Seguimiento NPC activo':'Seguimiento NPC desactivado');}else notice(r?.error||'Seguimiento no confirmado');paintFollow149();});};}
socket.on('disconnect',()=>{followGeneration149++;follow149=false;followPending149=false;paintFollow149();});
document.addEventListener('DOMContentLoaded',setupFollow149);
document.addEventListener('DOMContentLoaded',setupTrace148);
socket.on('disconnect',cancelTrace148);

const fmt=n=>Math.floor(n).toLocaleString('es-CL'), clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const qualityProfiles=Object.freeze({low:{dpr:1,stars:1,glow:0},medium:{dpr:1.5,stars:2,glow:.5},high:{dpr:2,stars:3,glow:1},ultra:{dpr:2,stars:3,glow:1}});
let quality='high',qualityPreference='high';try{const p=JSON.parse(localStorage.getItem('gg.hud.layout.v1')||'{}');if(p?.quality==='auto'||Object.hasOwn(qualityProfiles,p?.quality))qualityPreference=p.quality;if(qualityPreference!=='auto')quality=qualityPreference;}catch{}
const fpsLimiter=window.ggFps242?.createLimiter();let fpsLimit=0;window.ggSetFpsLimit=value=>{const next=window.ggFps242?.normalize(value)||0;if(next===fpsLimit)return;fpsLimit=next;fpsLimiter?.set(next);resetAdaptiveQuality(performance.now());resetPerformanceWindow();};
const adaptiveQuality={start:0,frames:0,slow:0,fast:0,changedAt:0,theme:null};const effectBudget=window.ggEffectBudget288?.create();
function setEffectiveQuality(value){if(quality===value)return;quality=value;resize();resetPerformanceWindow();}
function resetAdaptiveQuality(t=0){Object.assign(adaptiveQuality,{start:0,frames:0,slow:0,fast:0,changedAt:t});}
window.ggSetQuality=value=>{if(value!=='auto'&&!Object.hasOwn(qualityProfiles,value))return;if(qualityPreference===value)return;qualityPreference=value;effectBudget?.reset();resetAdaptiveQuality(performance.now());setEffectiveQuality(value==='auto'?'high':value);};
function nextAdaptiveQuality(current,fps,elapsed,metrics){
 if(!Number.isFinite(fps)||elapsed<1000)return current;
 metrics.slow=fps<48?metrics.slow+1:0;
 metrics.fast=fps>=58?metrics.fast+1:0;
 if(metrics.slow>=3)return current==='high'?'medium':current==='medium'?'low':'low';
 if(metrics.fast>=12)return current==='low'?'medium':current==='medium'?'high':'high';
 return current;
}
function adaptQuality(t){
 if(qualityPreference!=='auto')return;
 const theme=window.ggVisualTheme?.current()||'gold';if(adaptiveQuality.theme!==theme){adaptiveQuality.theme=theme;resetAdaptiveQuality(t);}
 if(!joined||document.hidden){resetAdaptiveQuality(t);return;}
 const m=adaptiveQuality;
 if(!m.start){m.start=t;m.frames=0;return;}
 m.frames++;const elapsed=t-m.start;if(elapsed<1000)return;
 const fps=m.frames*1000/elapsed;m.start=t;m.frames=0;
 // Ignore suspended tabs and pause changes briefly after each resolution change.
 if(elapsed>2500||t-m.changedAt<4000){m.slow=m.fast=0;return;}
 const next=nextAdaptiveQuality(quality,fps,elapsed,m);
 if(next!==quality){setEffectiveQuality(next);m.changedAt=t;m.slow=m.fast=0;}
}

function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(
 devicePixelRatio||1,
 qualityProfiles[quality].dpr,
 document.documentElement.dataset.ggDevice==='mobile'
 ?1.25:Infinity
);const width=Math.max(1,Math.round(W*DPR)),height=Math.max(1,Math.round(H*DPR));if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;ctx.setTransform(DPR,0,0,DPR,0,0);}
addEventListener('resize',resize);resize();
function rareReward239(code){return /^(?:LF-?4(?:[-_].*)?|LF-P01|Prometheus|Odysseus|SG3N-B0[23]|Havoc|Hercules|Hércules|Spartan|Apis|Zeus|(?:Apis|Zeus)[ -](?:part|pieza|parte)s?|MUL-B03|Saturn|Champion(?:-.*)?|[a-z]+-elite|[a-z]+-veteran|Diminisher|Sentinel|Solace|Spectrum|Venom|Lightning|Revenge|Avenger)$/i.test(String(code||'').trim());}
function paintRare239(node){node.style.color='#ffe7a0';node.style.fontWeight='700';node.style.borderLeft='3px solid #f5c45a';node.style.background='linear-gradient(90deg,rgba(125,78,14,.58),rgba(19,25,35,.95))';node.style.padding='5px 9px';}
window.ggRareReward239=rareReward239;window.ggPaintRare239=paintRare239;
const recentActivity=[];
window.gg17Activity=()=>recentActivity.slice();
function recordActivity(msg,special=false){const message=String(msg??'').trim();if(!message||!joined)return;const at=Date.now();if(recentActivity[0]?.message===message&&at-recentActivity[0].at<750)return;const entry={at,message,special:!!special};recentActivity.unshift(entry);if(recentActivity.length>500)recentActivity.pop();window.dispatchEvent(new CustomEvent('gg212:activity',{detail:entry}));}
socket.on('v17:gateReward',r=>{if(joined&&r?.payout)rewardNotice('Portal '+String(r.gate||'').toUpperCase()+' completado',r.payout);window.dispatchEvent(new CustomEvent('gg17:gateReward',{detail:r}));});
function notice(msg){const loot=String(msg).match(/^(?:Cofre pirata|Caja|P\.E\.T\.):\s*\+(\d+)\s+([^·]+?)(?:\s*·|$)/i);if(loot&&rareReward239(loot[2])){rewardNotice('Objeto especial obtenido',{item:loot[2].trim(),itemQuantity:Number(loot[1]),detail:String(msg).split(' · ').slice(1).join(' · ')});return;}recordActivity(msg);const n=$('notice');n.textContent=msg;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.textContent='',3600);}
const rewardLabels={xp:'Experiencia',honor:'Honor',credits:'Créditos',uridium:'Uridium',ammo:'Munición UCB-100',disks:'Ficheros',xenomit:'Xenomit',vouchers:'Vales de reparación',keys:'Llaves de botín'};
const rewardNumber=new Intl.NumberFormat('es-CL',{maximumFractionDigits:0});
let rewardRemovalTimer=null;
socket.on('spaceball:reward',r=>{
 if(!joined||!r)return;
 rewardNotice('Caja de Spaceball',{
  credits:r.credits,uridium:r.uridium,
  extras:{'RSB-75':r['RSB-75'],'Energía de portal':r.gateEnergy,'Vales de salto':r.jumpVouchers,'Vales de reparación':r.repairVouchers}
 },true);
});
function rewardNotice(title,amounts,forceSpecial=false){
 const host=$('gg171-rewards');if(!host)return;
 const card=document.createElement('section');card.className='gg171-reward';
 const heading=document.createElement('strong');heading.textContent=String(title||'Recompensa');card.append(heading);
 const entries=[];let special=forceSpecial;
 for(const [key,label] of Object.entries(rewardLabels)){
  const value=Number(amounts?.[key]);if(!Number.isFinite(value)||value===0)continue;
  const line=document.createElement('span');line.className='gg171-reward-line';
  if(value<0)line.classList.add('negative');const name=document.createElement('span'),count=document.createElement('b');
  name.textContent=label;count.textContent=(value>0?'+':'')+rewardNumber.format(value);line.append(name,count);card.append(line);entries.push(label+' '+count.textContent);
 }

 const items=new Map();
 if(typeof amounts?.item==='string'&&amounts.item)items.set(amounts.item,Number(amounts.itemQuantity)||1);
 for(const [code,n] of Object.entries(amounts?.extras||{}))if(Number(n)>0)items.set(code,(items.get(code)||0)+Number(n));
 for(const [code,n] of items){const line=document.createElement('span');const rare=rareReward239(code)||code===amounts.item;line.className='gg171-reward-line';line.textContent=(rare?'★ OBJETO ESPECIAL · ':'')+code+' ×'+rewardNumber.format(n);if(rare){special=true;paintRare239(line);}card.append(line);entries.push(line.textContent);}
 if(!entries.length)return;
 if(amounts?.detail){const detail=document.createElement('small');detail.textContent=String(amounts.detail);card.append(detail);entries.push(detail.textContent);}
 recordActivity(heading.textContent+' · '+entries.join(' · '),special);
 if(special){card.dataset.special='1';paintRare239(card);heading.textContent='★ RECOMPENSA ESPECIAL · '+heading.textContent;host.prepend(card);const rares=host.querySelectorAll('[data-special="1"]');for(let i=3;i<rares.length;i++)rares[i].remove();setTimeout(()=>card.remove(),8500);}
 else{clearTimeout(rewardRemovalTimer);host.querySelectorAll('.gg171-reward:not([data-special])').forEach(n=>n.remove());host.append(card);rewardRemovalTimer=setTimeout(()=>{card.remove();rewardRemovalTimer=null;},4200);}
}
socket.on('v171:reward',r=>{if(joined&&r&&typeof r.title==='string')rewardNotice(r.title,r.amounts);});

let joinGeneration=0,joinPending=false,joinRetryTimer=null,joinAttempts=0,recovering=false;
function retryJoinDelay(attempt,err,res){if(attempt>=6||(!err&&!['ACCOUNT_BUSY','DB_UNAVAILABLE','SERVER_UNAVAILABLE'].includes(res?.code)))return null;return Math.min(8000,500*2**attempt);}
function clearJoinRetry(){if(joinRetryTimer!==null){clearTimeout(joinRetryTimer);joinRetryTimer=null;}}
function connectionText(message){$('joinStatus').textContent=message;$('connection').textContent=message;}
function join(){if(!profile||!socket.connected||joinPending)return;clearJoinRetry();joinPending=true;$('launch').disabled=true;const generation=joinGeneration;
 socket.timeout(6000).emit('join',profile,(err,res)=>{if(generation!==joinGeneration||!profile||!socket.connected)return;joinPending=false;
 if(err||!res?.ok){const retry=retryJoinDelay(joinAttempts,err,res);if(retry!==null){joinAttempts++;connectionText('Recuperando sesión · intento '+joinAttempts+'/6');joinRetryTimer=setTimeout(()=>{joinRetryTimer=null;join();},retry);return;}
 connectionText(err?'El servidor no respondió. Inicia sesión nuevamente.':res?.error||'No se pudo recuperar la sesión');$('launch').disabled=false;$('hangar').hidden=false;$('hud').hidden=true;joined=false;$('connection').hidden=true;profile=null;recovering=false;return;}
 joinAttempts=0;recovering=false;meId=res.id;world=res.world;joined=true;socket.timeout(3000).emit('gg164:rsbStatus',(err,r)=>{if(!err)rsbCooldown164(r);});const saved=res.selection||{};
 selectedAmmo=ammoCodes.includes(saved.ammo)?saved.ammo:'LCB-10';
 armedMissiles.rocket=rocketCodes.includes(saved.rocket)?saved.rocket:null;
 armedMissiles.special=ordnanceCodes.slice(0,3).includes(saved.special)?saved.special:null;
 armedMissiles.launcher=ordnanceCodes.slice(3).includes(saved.launcher)?saved.launcher:null;
 syncAmmoButtons();selected=null;attacking=false;dest=null;pendingSelectUntil=pendingAttackUntil=0;combatCommandSerial++;entities.clear();state={players:[],npcs:[],boxes:[]};$('hangar').hidden=true;$('hud').hidden=false;$('connection').hidden=true;$('launch').disabled=false;$('pilotName').textContent=profile.name;recordActivity('Sesión conectada · '+profile.name);window.dispatchEvent(new Event('gg13:refresh'));});
}
socket.on('connect',()=>{joinGeneration++;joinPending=false;joinAttempts=0;clearJoinRetry();connectionText(profile?'Recuperando sesión…':'Servidor conectado · listo para despegar');$('launch').disabled=!!profile;if(profile)join();});
socket.on('disconnect',()=>{window.ggCombatAudio?.engine?.(0,false);impact143?.clear();joinGeneration++;joinPending=false;clearJoinRetry();recovering=recovering||joined;if(joined)recordActivity('Conexión perdida · reconectando');joined=false;networkDecoder?.reset();networkBytes=networkFrames=networkSkipped=0;networkSince=null;selected=null;attacking=false;dest=null;pendingSelectUntil=pendingAttackUntil=0;combatCommandSerial++;dragging=false;entities.clear();state={players:[],npcs:[],boxes:[]};lasers=[];damageNumbers=[];ownVitals161=[];kamiEffects=[];mineEffects=[];techEffects153=[];retroDecloak82.length=0;leechTrails154.clear();repairTrails160.clear();techTrails163.clear();shipTrails168.clear();shipBursts168.length=0;podFields170.clear();propulsionTrails173.clear();connectionText('Sin conexión · reconectando');$('launch').disabled=true;if(recovering)$('connection').hidden=false;});
socket.on('connect_error',()=>{connectionText('Conectando… el hosting podría estar iniciando.');});
$('launch').disabled=true;$('join').addEventListener('submit',e=>{e.preventDefault();profile={name:$('nick').value.trim()};join();});
let logoutUntil=0,logoutBusy=false,logoutGeneration=0;

/* RC05.7B - CIERRE DE SESION */
let logoutTotalRC057=10;

function hideLogoutRC057(){
 document.getElementById('ggLogoutRC057')?.remove();
}




function showLogoutRC057(){
 hideLogoutRC057();

 function style(el,props){
  for(const [k,v] of Object.entries(props)){
   el.style.setProperty(k,v,'important');
  }
  return el;
 }

 function create(tag,text,props,parent){
  const el=document.createElement(tag);
  el.textContent=text;
  style(el,props);
  parent.appendChild(el);
  return el;
 }

 const box=document.createElement('div');
 box.id='ggLogoutRC057';

 style(box,{
  all:'initial',
  position:'fixed',
  top:'50%',
  left:'50%',
  transform:'translate(-50%,-50%)',
  width:'180px',
  display:'block',
  'z-index':'2147483647',
  'pointer-events':'auto'
 });

 const shadow=box.attachShadow({mode:'open'});

 const panel=create('div','',{
  display:'block',
  width:'180px',
  padding:'12px',
  'box-sizing':'border-box',
  background:'#10151e',
  border:'1px solid #c5a04e',
  'border-radius':'10px',
  'box-shadow':'0 5px 24px #000c',
  color:'#eac66d',
  'font-family':'Arial,sans-serif',
  'text-align':'center'
 },shadow);

 create('div','CERRANDO SESION',{
  'font-size':'12px',
  'font-weight':'bold',
  'margin-bottom':'9px',
  color:'#eac66d'
 },panel);

 const ring=create('div','',{
  width:'76px',
  height:'76px',
  margin:'0 auto',
  padding:'3px',
  'box-sizing':'border-box',
  'border-radius':'50%',
  background:'#dcb34f'
 },panel);

 ring.id='ggLogoutRingRC057';

 const inner=create('div','',{
  display:'flex',
  width:'100%',
  height:'100%',
  'align-items':'center',
  'justify-content':'center',
  'border-radius':'50%',
  background:'#090e16'
 },ring);

 const count=create('span','5',{
  'font-size':'32px',
  'font-weight':'bold',
  color:'#eac66d'
 },inner);

 count.id='ggLogoutCountRC057';

 const status=create('div','Desconectando...',{
  'font-size':'10px',
  color:'#bfc4cc',
  margin:'8px 0'
 },panel);

 status.id='ggLogoutStatusRC057';

 const cancel=create('button','CANCELAR',{
  display:'block',
  width:'100%',
  height:'32px',
  border:'1px solid #b99546',
  'border-radius':'5px',
  background:'#201d17',
  color:'#eac66d',
  font:'bold 11px Arial,sans-serif',
  cursor:'pointer',
  'touch-action':'manipulation'
 },panel);

 cancel.id='ggLogoutCancelRC057';
 cancel.type='button';
 cancel.onclick=()=>window.ggLogoutActionRC057?.();

 document.body.appendChild(box);

 logoutTotalRC057=Math.max(
  1,Math.ceil((logoutUntil-Date.now())/1000)
 );

 updateLogoutRC057();
}

function updateLogoutRC057(){
 if(!logoutUntil)return;

 const shadow=document.getElementById(
  'ggLogoutRC057'
 )?.shadowRoot;

 if(!shadow)return;

 const remaining=Math.max(0,logoutUntil-Date.now());
 const seconds=Math.ceil(remaining/1000);
 const angle=Math.min(
  360,360*remaining/(logoutTotalRC057*1000)
 );

 shadow.getElementById(
  'ggLogoutCountRC057'
 ).textContent=seconds;

 shadow.getElementById(
  'ggLogoutRingRC057'
 ).style.setProperty(
  'background',
  'conic-gradient(#e7bd58 '+angle+'deg,#30291b 0deg)',
  'important'
 );

 if(seconds===0){
  shadow.getElementById(
   'ggLogoutStatusRC057'
  ).textContent='Guardando...';

  shadow.getElementById(
   'ggLogoutCancelRC057'
  ).disabled=true;
 }
}

setInterval(updateLogoutRC057,100);

function clearLogout(){hideLogoutRC057();logoutGeneration++;logoutUntil=0;logoutBusy=false;$('exit').textContent='Salir';}
$('exit').onclick=window.ggLogoutActionRC057=()=>{if(!joined||!socket.connected){profile=null;location.reload();return;}if(logoutBusy)return;logoutBusy=true;const generation=++logoutGeneration;socket.timeout(5000).emit('v222:logout',logoutUntil?'cancel':'start',(err,r)=>{if(generation!==logoutGeneration)return;logoutBusy=false;if(err||!r?.ok){notice(r?.error||'No se pudo confirmar la desconexión');return;}if(r.cancelled){clearLogout();notice('Desconexión cancelada');}else{logoutUntil=r.until;showLogoutRC057();notice('Pulsa Salir nuevamente para cancelar');}});};
socket.on('v222:logoutCancelled',()=>{clearLogout();notice('Desconexión cancelada por movimiento o combate');});
socket.on('v222:logoutDone',()=>{clearLogout();profile=null;location.reload();});
socket.on('disconnect',()=>{clearLogout();const bar=document.getElementById('gg-premium-slots');if(bar)bar.hidden=true;});
function updatePremiumHud(p){const bar=document.getElementById('gg-premium-slots');if(bar){const hidden=!(joined&&Number(p.premiumUntil)>Date.now());if(bar.hidden!==hidden){bar.hidden=hidden;if(!hidden)window.ggQuickArsenal?.refresh();}}
 if(logoutUntil)$('exit').textContent='Cancelar ('+Math.max(0,Math.ceil((logoutUntil-Date.now())/1000))+' s)';}

socket.on('notice',notice);
socket.on('v14:loot',r=>{if(r?.keys!==undefined){window.dispatchEvent(new Event('gg13:lootRefresh'));}});
let gateState={inside:false},gateProgress=null;
window.gg14GateEnter=(gate='alpha')=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected){reject(Error('Conéctate primero'));return;}
 socket.timeout(10000).emit('v14:gateEnter',gate,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'No se pudo entrar a la puerta'));else resolve(r);});
});
window.gg14GateNext=()=>{if(joined)socket.emit('v14:gateNext');};
window.gg14GateLeave=()=>{if(joined)socket.emit('v14:gateLeave');};
window.gg14GateState=()=>gateState;
window.gg101SelectMate=id=>{const p=state.players.find(q=>q.id===id);if(p&&id!==meId&&!p.deadUntil&&!p.cloaked){select(id);return true;}return false;};
window.gg15GroupVitals=id=>{
 const pilot=state.players.find(p=>p.id===id);
 if(!pilot)return null;
 const target=state.npcs.find(n=>n.id===pilot.target)||state.players.find(p=>p.id===pilot.target);
 return {...pilot,selectedTarget:target};
};
let lastGroupVitals=0;
socket.on('state',()=>{
 const now=performance.now();
 if(now-lastGroupVitals<250||!document.querySelector('.gg-group-vitals'))return;
 lastGroupVitals=now;window.dispatchEvent(new Event('gg:group-vitals'));
});
window.gg15SelectedPilot=()=>state.players.find(p=>p.id===selected&&p.id!==meId&&!p.deadUntil&&!p.cloaked)?.id;
window.ggPilotIdentity=data=>new Promise((resolve,reject)=>{
 socket.timeout(6000).emit('gg:pilotIdentity',data,(error,profile)=>{
  if(error||!profile||profile.error)reject(Error(profile?.error||'Perfil no disponible'));
  else resolve(profile);
 });
});
window.gg15Pilot=()=>{const p=state.players.find(p=>p.id===meId);return p?{...p,...state.extras}:null;};
window.gg235CpuToggle=(code,enabled)=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v235:cpuToggle',{code,enabled},(err,r)=>{if(err||!r?.ok)return reject(Error(r?.error||'No se pudo confirmar el CPU'));if(state.extras)state.extras.cpuStates=r.cpuStates;window.ggQuickArsenal?.refresh();resolve(r);});});
window.gg19Formation=code=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v19:formation',code,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Formación no disponible'));else resolve(r);});});
window.gg19Tech=code=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v19:technology',code,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Tecnología no disponible'));else resolve(r);});});
window.gg18Jump=destination=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(30000).emit('v18:advancedJump',destination,(err,r)=>{if(err||!r?.ok){const message=r?.error||'Salto no disponible';recordActivity('AJP-01: '+message);reject(Error(message));}else{recordActivity('AJP-01: salto a '+r.map+' completado · -1 vale de salto · enfriamiento 60 s');resolve(r);}});});
window.gg18Cpu=code=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v18:cpu',code,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'CPU no disponible'));else resolve(r);});});
window.gg18Ability=code=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v18:ability',code,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Habilidad no disponible'));else resolve(r.ability);});});
window.gg18Charge=data=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected)return reject(Error('Conéctate primero'));
 socket.timeout(10000).emit('v18:upgrade',data,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'No se pudo cargar mineral'));else resolve(r);});
});
window.gg17God=enabled=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected)return reject(Error('Conéctate primero'));
 socket.timeout(8000).emit('v17:god',enabled,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'No se pudo cambiar DIOS'));else resolve(r.enabled);});
});
window.ggAdminOneShot=enabled=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected)return reject(Error('Conéctate primero'));
 socket.timeout(8000).emit('admin:oneShot',enabled,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'No se pudo cambiar daño de prueba'));else resolve(r.enabled);});
});
window.ggAdminMapList=()=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected)return reject(Error('Conéctate primero'));
 socket.timeout(8000).emit('admin:mapList',(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'No se pudo cargar los mapas'));else resolve(r);});
});
window.ggAdminGateVisit=request=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected)return reject(Error('Conectate primero'));
 socket.timeout(6000).emit('admin:gateVisit',request,(error,result)=>{
  if(error||!result?.ok)reject(Error(result?.error||'Puerta no disponible'));
  else resolve(result);
 });
});
window.ggAdminMapJump=destination=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected)return reject(Error('Conéctate primero'));
 socket.timeout(10000).emit('admin:mapJump',destination,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Salto no disponible'));else resolve(r);});
});
let groupState=null;
window.gg15Group=(action,data={})=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected){reject(Error('Conéctate primero'));return;}
 socket.timeout(10000).emit('v15:group',{...data,action},(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Grupo no disponible'));else{groupState=r;resolve(r);}});
});
socket.on('v15:group',r=>{groupState=r;window.dispatchEvent(new CustomEvent('gg15:group',{detail:r}));});
socket.on('disconnect',()=>{groupState=null;});
window.gg15Company=company=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected){reject(Error('Conéctate primero'));return;}
 socket.timeout(10000).emit('v15:company',company,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Cambio no disponible'));else resolve(r);});
});
let hadesLobby=null;
window.gg14HadesState=()=>hadesLobby;
window.gg14HadesAction=(action,data={})=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected){reject(Error('Conéctate primero'));return;}
 socket.timeout(10000).emit('v14:hadesLobby',{...data,action},(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'No se pudo actualizar el grupo'));else{hadesLobby=r.room;resolve(r.room);}});
});
socket.on('v14:hadesLobby',room=>{hadesLobby=room;window.dispatchEvent(new CustomEvent('gg14:hadesLobby',{detail:room}));});
socket.on('disconnect',()=>{hadesLobby=null;});
socket.on('v14:gateState',s=>{
 const changedGate=!!s.inside!==!!gateState.inside||s.gate!==gateState.gate;
 if(changedGate||s.wave!==gateState.wave||s.phase!==gateState.phase)gateProgress=null;
 gateState={...s,localUntil:['between','countdown'].includes(s.phase)?performance.now()+1000*(s.seconds|| (s.phase==='between'?10:3)):0};
 if(changedGate){entities.clear();selected=null;attacking=false;dest=null;}
 else if(s.phase==='between'){selected=null;attacking=false;}
 notice(s.inside?(s.gate||'Puerta').toUpperCase()+' · Oleada '+s.wave+'/'+s.total+' · Vidas '+s.lives+(s.phase==='countdown'?' · Inicio en '+s.seconds+' s':s.phase==='between'?' · Portal de salida abierto durante 10 s':''):'De vuelta al sector');window.dispatchEvent(new CustomEvent('gg14:gateState',{detail:s}));});
socket.on('v214:gateLives',s=>{if(gateState.inside&&s.gate===gateState.gate&&s.wave===gateState.wave&&Number.isInteger(s.lives)&&s.lives>gateState.lives&&s.lives<=10)gateState.lives=s.lives;});
socket.on('v195:gateProgress',s=>{if(gateState.inside&&s.gate===gateState.gate&&s.wave===gateState.wave&&gateState.phase!=='between'){gateProgress=s;gateState.lives=s.lives;}});socket.on('disconnect',()=>{gateState={inside:false};gateProgress=null;});
let petProgressView=null,petKnownLevel=null,petProgressLoading=false,petProgressEpoch=0,petProgressAgain=false,petFuelBuyPending=false,petFuelBuyRequest=null,petTradeUntil=0,petTradePending=false,petTradeRequest=null,petMode='off',petFuel=null,petPending=false,petOwned=null,petGear=null,petVitals=null,petVitalsLoading=false,petRepairPending=false,petVitalsEpoch=0,petRepairRequest=null;
async function refreshPetProgress(){
 if(!joined||petOwned!==true)return;
 if(petProgressLoading){petProgressAgain=true;return;}
 petProgressLoading=true;const epoch=petProgressEpoch;
 try{const r=await fetch('/api/v13/pet/progression',{credentials:'same-origin',cache:'no-store'});if(!r.ok)return;const p=await r.json();if(epoch===petProgressEpoch&&petOwned===true){if(joined&&Number.isInteger(petKnownLevel)
 &&Number.isInteger(p.level)&&p.level>petKnownLevel){
 window.ggCombatAudio?.privateEffect?.(
 'pet_levelup',camera.x,camera.y,camera,true);
 }
 petProgressView=p;petKnownLevel=p.level;renderPetPanel();}}
 catch{}finally{petProgressLoading=false;if(petProgressAgain){petProgressAgain=false;refreshPetProgress();}}
}
async function refreshPetVitals(){
 if(petOwned!==true||petVitalsLoading)return;
 petVitalsLoading=true;const epoch=petVitalsEpoch;
 try{const response=await fetch('/api/v13/pet/vitals',{credentials:'same-origin',cache:'no-store'});if(!response.ok)return;const v=await response.json();if(epoch===petVitalsEpoch&&petOwned===true){petVitals=v.enabled?v:null;renderPetPanel();}}
 catch{}finally{petVitalsLoading=false;}
}
async function buyPetFuel(fill=false){
 if(!joined||petOwned!==true||petFuelBuyPending||petFuel===null)return;
 const available=Math.max(0,Math.floor((50000-petFuel)/4)*4);
 const quantity=petFuelBuyRequest?.quantity??(fill?available:Math.min(4000,available));
 if(quantity<4){notice('Depósito de combustible lleno');return;}
 if(!confirm((petFuelBuyRequest?'Reintentar compra pendiente: ':'Comprar ')+fmt(quantity)+' combustible por '+fmt(quantity/4)+' uridium?'))return;
 const request=petFuelBuyRequest||{quantity,requestId:crypto.randomUUID()};
 petFuelBuyRequest=request;petFuelBuyPending=true;renderPetPanel();
 try{
  const r=await fetch('/api/v13/purchase',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({category:'fuel',code:'pet-fuel',...request})});
  const d=await r.json();
  if(!r.ok){if(r.status<500)petFuelBuyRequest=null;throw Error(d.error||'Compra no disponible');}
  petFuelBuyRequest=null;notice('Combustible comprado: '+fmt(d.quantity)+' unidades · '+fmt(d.total)+' U');
  if(window.gg13RefreshInventory)await window.gg13RefreshInventory();else window.dispatchEvent(new Event('gg13:refresh'));
 }catch(e){notice(e.message||'Compra no confirmada. Reintenta con el mismo botón.');}
 finally{petFuelBuyPending=false;renderPetPanel();}
}
async function repairPet(){
 if(petRepairPending||!joined||!petVitals?.enabled||!petVitals.destroyed)return;
 petRepairPending=true;petRepairRequest=petRepairRequest||crypto.randomUUID();renderPetPanel();
 try{const r=await fetch('/api/v13/pet/repair',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:petRepairRequest})});const d=await r.json();if(!r.ok){if(r.status<500)petRepairRequest=null;throw Error(d.error||'No se pudo reparar');}petRepairRequest=null;petVitals={...petVitals,...d.vitals};notice('P.E.T. reparado');
 window.ggCombatAudio?.privateEffect?.(
 'pet_healing',camera.x,camera.y,camera,true);await refreshPetVitals();}
 catch(e){notice(e.message||'Reparación no disponible');}finally{petRepairPending=false;renderPetPanel();}
}
const petModuleNames=Object.freeze({'G-AL1':'Auto-botín','G-KK1':'Kamikaze','G-REP1':'Reparación','G-AR1':'Auto-recurso','G-RL1':'Radar recursos','G-EL1':'Radar NPC','CSR-02':'Combo reparación','CGM-02':'Combo guardia','G-TRA1':'Comerciante'});let petGearLevels=new Map(),petComboReadyAt=0,petKamiReadyAt=0,petKamiPending=false,petGuardView=null,petLocatorView=null,petComboView=null;
// RC84.7.8: confirmed PET status and equipped design.
function petCurrent8478(controls,design,level){
 const portrait=controls.querySelector('.gg-pet-portrait');
 let caption=portrait.querySelector('.gg8478-pet-design-name');
 if(!caption){caption=document.createElement('small');caption.className='gg8478-pet-design-name';portrait.append(caption);}
 const designLabel=({basic:'Básico',classic:'Clásico',frost:'Frost',inferno:'Inferno'})[design]||design||'—';
 setHudText(caption,designLabel);caption.title='Diseño equipado: '+designLabel;
 portrait.querySelector('img').alt='P.E.T. '+designLabel;
 let card=controls.querySelector('.gg8478-pet-current');
 if(!card){
  card=document.createElement('div');card.className='gg8478-pet-current';
  const art=document.createElement('div');art.className='gg8478-pet-module-art';
  const text=document.createElement('div');text.className='gg8478-pet-module-text';
  const label=document.createElement('small');label.textContent='Módulo activo';
  const name=document.createElement('strong');name.className='gg8478-pet-module-name';
  const detail=document.createElement('small');detail.className='gg8478-pet-module-detail';
  text.append(label,name,detail);card.append(art,text);
  controls.querySelector('.gg-pet-actions').after(card);
 }
 const now=Date.now(),map={loot:'G-AL1',repair:'G-REP1',resource:'G-AR1','locate-resource':'G-RL1','locate-enemy':'G-EL1','combo-guard':'CGM-02'};
 let code=null,name='Modo pasivo',detail='Sin módulo especial',phase='active';
 if(petOwned===false){name='No adquirido';detail='Sin P.E.T.';phase='off';}
 else if(petOwned!==true){name='Sin información';detail='Consultando equipamiento';phase='off';}
 else if(petTradePending||petTradeUntil>now){code='G-TRA1';name='Comerciante';detail=petTradePending?'Procesando venta…':'Regresa en '+Math.ceil((petTradeUntil-now)/1000)+' s';}
 else if(petVitals?.destroyed){name='Destruido';detail='Requiere reparación';phase='off';}
 else if(petKamiPending){code='G-KK1';name='Kamikaze';detail='Detonación en curso';}
 else if(petMode==='off'){name='Apagado';detail='Ningún módulo activo';phase='off';}
 else if(petComboView?.until>now){code='CSR-02';name='Combo reparación';detail='Reparación en curso';}
 else if(map[petMode]){code=map[petMode];name=petModuleNames[code]||code;detail='En funcionamiento';}
 else if(petMode==='guard'){name='Modo guardia';detail='Protección automática';}
 if(petPending){detail='Esperando confirmación del servidor…';phase='pending';}
 const rank=code?petGearLevels.get(code)||1:null;
 const text=code?name+' · N'+rank:name;
 card.dataset.phase=phase;setHudText(card.querySelector('.gg8478-pet-module-name'),text);setHudText(card.querySelector('.gg8478-pet-module-detail'),detail);
 const art=card.querySelector('.gg8478-pet-module-art'),stamp=(code||phase+':'+petMode)+':'+rank+':'+(window.ggVisualTheme?.current()||'gold');
 if(art.dataset.stamp!==stamp){
  art.dataset.stamp=stamp;let icon=null;
  if(code)try{icon=window.ggShopVisual?.art('petGear',{id:code,name:petModuleNames[code],targetLevel:rank,level:rank});}catch{}
  if(icon)art.replaceChildren(icon);else{const symbol=document.createElement('span');symbol.textContent=phase==='off'?'○':petMode==='guard'?'◇':'◈';art.replaceChildren(symbol);}
 }
}

// RC84.7.9: readable selected option in the native PET selectors, regardless of theme.
function petSelect8479(select,value,caption){
 if(!select)return;
 let wrap=select.parentElement;
 if(!wrap.classList.contains('gg8479-pet-select')){
  wrap=document.createElement('span');wrap.className='gg8479-pet-select';
  select.before(wrap);wrap.append(select);
  const label=document.createElement('span');label.className='gg8479-selected';label.setAttribute('aria-hidden','true');wrap.append(label);
 }
 if(value==='off'&&!Array.from(select.options).some(o=>o.value==='off')){
  const option=document.createElement('option');option.value='off';option.textContent='P.E.T. apagado';option.disabled=true;select.prepend(option);
 }
 if(Array.from(select.options).some(o=>o.value===value)&&select.value!==value)select.value=value;
 const label=wrap.querySelector('.gg8479-selected');
 const text=caption||select.selectedOptions[0]?.textContent||'Sin selección';
 if(label.textContent!==text)label.textContent=text;
 select.title=text;
 wrap.dataset.disabled=String(select.disabled);
}
function petMode8479(){
 const now=Date.now();
 if(petOwned===false||petVitals?.destroyed)return 'off';
 if(petTradePending||petTradeUntil>now)return 'trade';
 if(petKamiPending)return 'kami';
 if(petMode==='off')return 'off';
 if(petComboView?.until>now)return 'combo-repair';
 return ['passive','guard','loot','repair','resource','locate-resource','locate-enemy','combo-guard'].includes(petMode)?petMode:'passive';
}

function renderPetPanel(){
 const panel=document.querySelector('.gg-window[data-key="pet"]');if(!panel)return;
 let controls=panel.querySelector('.pet-controls');
 if(!controls){
  panel.querySelector('p')?.remove();controls=document.createElement('div');controls.className='pet-controls gg-pet-compact';panel.append(controls);
  const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  const top=make('div','gg-pet-top'),portrait=make('div','gg-pet-portrait'),art=make('img','gg-item-art'),badge=make('strong','gg-pet-level-badge'),stats=make('div','gg-pet-stats');art.alt='P.E.T.';portrait.append(art,badge);top.append(portrait,stats);controls.append(top);
  const info=make('p','gg-pet-status'),fuelLabel=make('p','gg-pet-fuel'),meter=make('progress','gg-pet-fuel-meter');meter.max=50000;meter.setAttribute('aria-label','Combustible P.E.T.');stats.append(info,fuelLabel,meter);const levelLabel=make('small','gg-pet-level'),xpBar=make('progress','gg-pet-xp'),xpLabel=make('small','gg-pet-xp-label');xpBar.setAttribute('aria-label','Progreso al siguiente nivel del P.E.T.');stats.prepend(levelLabel,xpBar,xpLabel);const fuelQuick=make('div','gg-pet-fuel-quick'),fuelPack=make('button','gg-pet-fuel-pack','+4.000'),fuelFill=make('button','gg-pet-fuel-fill','Llenar');fuelPack.type=fuelFill.type='button';fuelPack.onclick=()=>buyPetFuel(false);fuelFill.onclick=()=>buyPetFuel(true);fuelQuick.append(fuelPack,fuelFill);stats.append(fuelQuick);
  const unavailable=make('small','gg-pet-unavailable','Vida y escudo: —');stats.append(unavailable);
  const hpLabel=make('small','gg-pet-hp-label'),hpBar=make('progress','gg-pet-hp-bar'),shieldLabel=make('small','gg-pet-shield-label'),shieldBar=make('progress','gg-pet-shield-bar');
  hpBar.setAttribute('aria-label','Vida del P.E.T.');shieldBar.setAttribute('aria-label','Escudo del P.E.T.');stats.append(hpLabel,hpBar,shieldLabel,shieldBar);
  const repair=make('button','gg-pet-repair','Reparar');repair.type='button';repair.onclick=repairPet;stats.append(repair);
  const actions=make('div','gg-pet-actions'),power=make('button','gg-pet-power','▶'),store=make('button','gg-pet-shop','+'),modes=make('select','gg-pet-mode-select');
  power.type='button';power.onclick=()=>{if(!joined||petPending)return;const mode=petMode==='off'?'passive':'off';socket.emit('v14:pet',mode);};
  store.type='button';store.title='Tienda de P.E.T. y combustible';store.setAttribute('aria-label',store.title);store.onclick=()=>window.gg13Open?.('Tienda');
  modes.setAttribute('aria-label','Modo y módulos del P.E.T.');for(const [value,label] of [['passive','Modo pasivo'],['guard','Modo guardia'],['loot','Auto-botín'],['repair','Reparación del P.E.T.'],['resource','Auto-recurso'],['locate-resource','Localizador de recursos'],['locate-enemy','Localizador de enemigos'],['combo-guard','Combo guardia'],['combo-repair','Combo reparación de nave'],['kami','Detonador kamikaze'],['trade','Comerciante de carga']]){const o=make('option',null,label);o.value=value;modes.append(o);}
  modes.onchange=()=>{if(!joined||petPending)return;const mode=modes.value;if(mode==='trade'){renderPetPanel();if(petTradePending||petTradeUntil>Date.now()||!confirm(petTradeRequest?'¿Comprobar la venta anterior no confirmada?':'¿Vender todos los minerales comerciables de la bodega? El P.E.T. se ausentará temporalmente.'))return;petTradePending=true;renderPetPanel();petTradeRequest=petTradeRequest||crypto.randomUUID();socket.timeout(15000).emit('v181:petTrade',petTradeRequest,(err,r)=>{petTradePending=false;if(!err&&r?.ok)petTradeRequest=null;if(!err&&!r?.ok&&r?.error!=='No se pudo confirmar la venta')petTradeRequest=null;if(err||!r?.ok){notice(r?.error||'No se pudo confirmar la venta; revisa la bodega');}else{petTradeUntil=r.until;notice((r.duplicate?'Venta anterior confirmada: ':'Comercio P.E.T.: ')+fmt(r.credits)+' créditos (+ '+fmt(r.bonus)+' de bonus)');window.dispatchEvent(new CustomEvent('gg13:refresh'));}renderPetPanel();});return;}if(mode==='combo-repair'){socket.emit('v180:comboRepair');renderPetPanel();return;}if(mode==='kami'){if(!petKamiPending&&petKamiReadyAt<=Date.now())socket.emit('v16:kamikaze');modes.value=petMode==='loot'?'loot':petMode==='combo-guard'?'combo-guard':petMode==='guard'?'guard':petMode==='repair'?'repair':petMode==='resource'?'resource':petMode==='locate-resource'?'locate-resource':petMode==='locate-enemy'?'locate-enemy':'passive';}else socket.emit('v14:pet',mode);};
  const kami=make('button','gg-pet-kami','✹');kami.type='button';kami.title='Detonador kamikaze · módulo de prueba';kami.setAttribute('aria-label',kami.title);kami.onclick=()=>{if(joined&&!petKamiPending&&petKamiReadyAt<=Date.now())socket.emit('v16:kamikaze');};actions.append(power,store,modes,kami);controls.append(actions);
  const gear=make('small','gg-pet-gear'),combat=make('small','gg-pet-combat'),target=make('small','gg-pet-target');const cooldown=make('small','gg-pet-cooldown');controls.append(gear,combat,target,cooldown);
  const design=make('select','gg-pet-design gg-pet-mode-select');
  design.setAttribute('aria-label','Diseño del P.E.T.');
  for(const [value,label] of [['basic','Diseño básico'],['classic','Diseño clásico'],['frost','Frost'],['inferno','Inferno']]){
   const option=make('option',null,label);option.value=value;design.append(option);
  }
  design.onchange=()=>{
   if(!joined){renderPetPanel();return;}
   design.disabled=true;
   socket.timeout(5000).emit('gold:petDesign',design.value,(error,result)=>{
    design.disabled=false;
    if(error||!result?.ok)notice('No se pudo guardar el diseño del P.E.T.');
    renderPetPanel();
   });
  };
  controls.append(design);
 }
 const portrait=controls.querySelector('.gg-pet-portrait'),art=portrait.querySelector('img'),level=petProgressView?.level??petKnownLevel??state.players?.find(p=>p.id===meId)?.pet?.level??0;
 const design=state.players?.find(p=>p.id===meId)?.petDesign||'basic';
 const picker=controls.querySelector('.gg-pet-design');
 if(!picker.disabled)picker.value=design;
 petSelect8479(picker,picker.disabled?picker.value:design);
 petCurrent8478(controls,design,level);
 const sprite=petPortrait8500(level,design)||petSpriteUrl(level,design);
 if(art.getAttribute('src')!==sprite)art.src=sprite;
 portrait.hidden=petOwned===false;setHudText(portrait.querySelector('strong'),String(level));
 const info=controls.querySelector('.gg-pet-status'),fuelLabel=controls.querySelector('.gg-pet-fuel'),meter=controls.querySelector('.gg-pet-fuel-meter'),gear=controls.querySelector('.gg-pet-gear'),power=controls.querySelector('.gg-pet-power'),modes=controls.querySelector('.gg-pet-mode-select');
 setHudText(info,petOwned===false?'P.E.T. no adquirido':petPending?(petMode==='guard'?'Activando guardia…':'Activando…'):petMode==='off'?'P.E.T. apagado':petMode==='loot'?'Auto-botín':petMode==='combo-guard'?'Combo guardia':petMode==='guard'?'Modo guardia':petMode==='repair'?'Reparando casco':petMode==='resource'?'Auto-recurso':petMode==='locate-resource'?'Localizador de recursos':petMode==='locate-enemy'?'Localizador de enemigos':'Modo pasivo');
 info.dataset.phase=petPending?'pending':petMode==='off'?'off':'active';
 setHudText(fuelLabel,'Combustible '+(petFuel===null?'—':fmt(petFuel))+' / 50.000');
 if(petFuel===null)meter.removeAttribute('value');else setHudValue(meter,Math.max(0,Math.min(50000,petFuel)));
 const fuelPack=controls.querySelector('.gg-pet-fuel-pack'),fuelFill=controls.querySelector('.gg-pet-fuel-fill'),available=petFuel===null?0:Math.max(0,Math.floor((50000-petFuel)/4)*4);fuelPack.disabled=fuelFill.disabled=!joined||petOwned!==true||petFuelBuyPending||(!petFuelBuyRequest&&available<4);setHudText(fuelPack,petFuelBuyPending?'Comprando…':petFuelBuyRequest?'Reintentar': '+'+fmt(Math.min(4000,available)));setHudText(fuelFill,'Llenar · '+fmt(available/4)+' U');fuelPack.title='Comprar hasta 4.000 unidades por 1.000 U';fuelFill.title='Llenar el depósito hasta su capacidad en múltiplos de cuatro';
 const active=petMode!=='off',trading=petTradeUntil>Date.now();power.disabled=trading||petTradePending||petPending||petOwned!==true||!!petVitals?.destroyed||petRepairPending;
 const xp=petProgressView,levelLabel=controls.querySelector('.gg-pet-level'),xpBar=controls.querySelector('.gg-pet-xp'),xpLabel=controls.querySelector('.gg-pet-xp-label');levelLabel.hidden=xpBar.hidden=xpLabel.hidden=!xp;if(xp){setHudText(levelLabel,'P.E.T. · Nivel '+xp.level+' / 20');const max=xp.nextExperience===null?1:Math.max(1,xp.nextExperience-xp.levelStartExperience);xpBar.max=max;setHudValue(xpBar,xp.nextExperience===null?1:Math.max(0,Math.min(max,xp.experience-xp.levelStartExperience)));setHudText(xpLabel,fmt(xp.experience)+' EXP · '+(xp.nextExperience===null?'Nivel máximo':'Faltan '+fmt(Math.max(0,xp.nextExperience-xp.experience))));}const vitalsAvailable=!!petVitals?.enabled;
 controls.querySelector('.gg-pet-unavailable').hidden=vitalsAvailable;
 for(const [key,label,max] of [['hp','Vida','maxHp'],['shield','Escudo','maxShield']]){
  const l=controls.querySelector('.gg-pet-'+key+'-label'),b=controls.querySelector('.gg-pet-'+key+'-bar');
  l.hidden=b.hidden=!vitalsAvailable;
  if(vitalsAvailable){setHudText(l,label+' '+fmt(petVitals[key])+' / '+fmt(petVitals[max]));b.max=Math.max(1,petVitals[max]);setHudValue(b,Math.max(0,Math.min(b.max,petVitals[key])));}
 }
 const repair=controls.querySelector('.gg-pet-repair');repair.hidden=!vitalsAvailable||!petVitals.destroyed;repair.disabled=petRepairPending||!joined;setHudText(repair,petRepairPending?'Reparando…':'Reparar · '+fmt(petVitals?.repairPrice||0)+' U');
 if(trading)setHudText(info,'Comerciando · vuelve en '+Math.ceil((petTradeUntil-Date.now())/1000)+' s');else if(petTradePending)setHudText(info,'Procesando venta…');else if(petVitals?.destroyed)setHudText(info,'P.E.T. destruido');setHudText(power,active?'■':'▶');power.title=active?'Apagar P.E.T.':'Activar P.E.T.';power.setAttribute('aria-label',power.title);power.setAttribute('aria-pressed',String(active));
 modes.disabled=trading||petTradePending||petPending||petOwned!==true||!!petVitals?.destroyed;modes.value=petMode==='loot'?'loot':petMode==='combo-guard'?'combo-guard':petMode==='guard'?'guard':petMode==='repair'?'repair':petMode==='resource'?'resource':petMode==='locate-resource'?'locate-resource':petMode==='locate-enemy'?'locate-enemy':'passive';modes.querySelector('[value="trade"]').disabled=!active||!petGear?.has('G-TRA1');modes.querySelector('[value="combo-guard"]').disabled=!petGear?.has('CGM-02');modes.querySelector('[value="combo-repair"]').disabled=!active||!petGear?.has('CSR-02')||petComboReadyAt>Date.now();modes.querySelector('[value="locate-resource"]').disabled=!petGear?.has('G-RL1');modes.querySelector('[value="locate-enemy"]').disabled=!petGear?.has('G-EL1');modes.querySelector('[value="resource"]').disabled=!petGear?.has('G-AR1');modes.querySelector('[value="repair"]').disabled=!petGear?.has('G-REP1');modes.querySelector('[value="loot"]').disabled=petGear===null||!petGear.has('G-AL1');modes.querySelector('[value="kami"]').disabled=!active||petKamiPending||petKamiReadyAt>Date.now()||petGear===null||!petGear.has('G-KK1');
 petSelect8479(modes,petMode8479());
 const kamiButton=controls.querySelector('.gg-pet-kami');kamiButton.disabled=trading||petTradePending||petPending||petKamiPending||petKamiReadyAt>Date.now()||!active||petOwned!==true||petGear===null||!petGear.has('G-KK1');
 setHudText(controls.querySelector('.gg-pet-combat'),petVitals?.enabled?'Láseres: '+fmt(petVitals.lasers||0)+' · Daño base: '+fmt(petVitals.damage||0):'Equipamiento: —');
 setHudText(controls.querySelector('.gg-pet-target'),['locate-resource','locate-enemy'].includes(petMode)?(petLocatorView&&petLocatorView.until>Date.now()?petLocatorView.name+' · '+fmt(petLocatorView.distance)+' u · alcance '+fmt(petLocatorView.range):'Buscando dentro del alcance…'):petComboView?.until>Date.now()?'Combo reparación activo · '+fmt(petComboView.repairPerSecond)+' PV/s':!['guard','combo-guard'].includes(petMode)?'':petGuardView?.blocked?petGuardView.blocked:petGuardView?.target?'Defendiendo: '+petGuardView.target+' · '+fmt(petGuardView.damage||0)+' daño':'Guardia: buscando agresores');
 setHudText(gear,petGear===null?'Módulos: —':petGear.size?'Equipados ('+petGear.size+'): '+[...petGear].map(code=>(petModuleNames[code]||code)+' N'+(petGearLevels.get(code)||1)).join(' · '):'Sin módulos equipados');const seconds=t=>Math.max(0,Math.ceil((t-Date.now())/1000)),cooldowns=[];if(petGear?.has('G-KK1'))cooldowns.push('Kamikaze: '+(petKamiPending?'detonando…':seconds(petKamiReadyAt)?seconds(petKamiReadyAt)+' s':'listo'));if(petGear?.has('CSR-02'))cooldowns.push('Combo reparación: '+(seconds(petComboReadyAt)?seconds(petComboReadyAt)+' s':'listo'));setHudText(controls.querySelector('.gg-pet-cooldown'),cooldowns.join(' · '));
}
let visiblePetDesign;
socket.on('state',()=>{
 if(!joined)return;
 const design=state.players?.find(player=>player.id===meId)?.petDesign;
 if(design===visiblePetDesign)return;
 visiblePetDesign=design;
 renderPetPanel();
});
socket.on('v181:petTradeState',s=>{petTradeUntil=Number(s?.until||0);renderPetPanel();});
setInterval(()=>{if(petTradeUntil||petKamiReadyAt||petComboReadyAt||petComboView||petLocatorView||petGuardView){const now=Date.now();if(petTradeUntil<=now)petTradeUntil=0;if(petKamiReadyAt<=now)petKamiReadyAt=0;if(petComboReadyAt<=now)petComboReadyAt=0;if(petComboView?.until<=now)petComboView=null;if(petLocatorView?.until<=now)petLocatorView=null;if(petGuardView?.until<=now)petGuardView=null;renderPetPanel();}},1000);
socket.on('v189:petCooldowns',s=>{petComboReadyAt=Number(s?.comboReadyAt||0);renderPetPanel();});socket.on('v185:petXp',()=>refreshPetProgress());socket.on('v184:petKami',s=>{petKamiPending=!!s?.pending;petKamiReadyAt=Number(s?.readyAt||0);renderPetPanel();});socket.on('v14:petCombo',s=>{petComboView=s;if(s?.readyAt)petComboReadyAt=Number(s.readyAt);renderPetPanel();});
socket.on('v14:petLocator',s=>{petLocatorView=s?{...s,until:Date.now()+2500}:null;renderPetPanel();});
socket.on('v14:petGuard',s=>{petGuardView=s?.target?{...s,until:Date.now()+(s.blocked?5500:2500)}:null;renderPetPanel();});
window.ggFlightAction=action=>{
 if(!joined||!socket.connected)return;
 if(action==='attack'){toggleAttack();return;}
 if(action==='emp'){window.gg110Emp().catch(e=>notice(e.message));return;}
 if(action==='portal'){
  const portal=nearestPortal();
  if(portal)jumpPortal(portal);else notice('Acércate a un portal para saltar');
  return;
 }
 if(action==='config'){document.getElementById('shipConfigSwitch')?.click();return;}
 const controls=document.querySelector('#hud .pet-controls');
 if(action==='deploy'||action==='recall'){
  const power=controls?.querySelector('.gg-pet-power');
  if(!power||power.disabled||(action==='deploy')!==(petMode==='off'))return false;
  power.click();return true;
 }
 const modes=controls?.querySelector('.gg-pet-mode-select');
 if(!modes||modes.disabled)return;
 const option=Array.from(modes.options).find(o=>o.value===action);
 if(!option||option.disabled)return false;
 modes.value=action;modes.dispatchEvent(new Event('change'));return true;
};

socket.on('v14:petState',s=>{
 const previousMode=petMode;
 if(joined&&s&&typeof s.mode==='string'&&previousMode!==s.mode){
  let sound='pet_command';
  if(s.mode==='off')sound='pet_deactivation';
  else if(previousMode==='off')sound='pet_activation';
  else if(s.mode==='repair')sound='pet_healing';
  window.ggCombatAudio?.privateEffect?.(
   sound,camera.x,camera.y,camera,true
  );
 }
 petMode=s.mode;
if(!['guard','combo-guard'].includes(petMode))petGuardView=null;if(!['locate-resource','locate-enemy'].includes(petMode))petLocatorView=null;petFuel=s.fuel;petPending=!!s.pending;if(s.vitals?.enabled){if(joined&&petVitals&&
 Number.isFinite(petVitals.hp)&&
 Number.isFinite(s.vitals.hp)&&
 petVitals.hp>0&&s.vitals.hp<=0){
 window.ggCombatAudio?.privateEffect?.(
 'pet_destruction',camera.x,camera.y,camera,true);
 }
 petVitalsEpoch++;petVitals=s.vitals;}renderPetPanel();if(petOwned===true&&!petVitals)refreshPetVitals();});
window.addEventListener('gg13:inventory',e=>{petFuel=Number(e.detail.ammo?.find(a=>a.code==='pet-fuel')?.quantity||0);petOwned=e.detail.items.some(i=>i.category==='pet');petGear=new Set(e.detail.items.filter(i=>!e.detail.petGearEquipEnabled||e.detail.petEquipment?.gear?.includes(i.instanceId)).map(i=>i.code).filter(code=>['G-AL1','G-KK1','G-REP1','G-AR1','G-RL1','G-EL1','CSR-02','CGM-02','G-TRA1'].includes(code)));petGearLevels=new Map(e.detail.items.filter(i=>i.category==='petGear'&&petGear.has(i.code)&&(!e.detail.petGearEquipEnabled||e.detail.petEquipment?.gear?.includes(i.instanceId))).map(i=>[i.code,i.level]));petKnownLevel=petOwned&&Number.isInteger(e.detail.petLevel)?e.detail.petLevel:null;if(!petOwned){petVitals=null;petVitalsEpoch++;petProgressView=null;petProgressEpoch++;}renderPetPanel();if(petOwned){refreshPetVitals();refreshPetProgress();}});
socket.on('disconnect',()=>{petKnownLevel=null;petProgressView=null;petProgressEpoch++;petProgressAgain=false;petKamiReadyAt=0;petKamiPending=false;petComboReadyAt=0;petGearLevels.clear();petTradeUntil=0;petTradePending=false;petMode='off';petGuardView=null;petLocatorView=null;petComboView=null;petFuel=null;petPending=false;petOwned=null;petGear=null;petVitals=null;petVitalsEpoch++;petRepairRequest=null;renderPetPanel();});
document.addEventListener('DOMContentLoaded',()=>queueMicrotask(renderPetPanel));
const ammoCodes=['LCB-10','MCB-25','MCB-50','UCB-100','SAB-50','RSB-75'];let selectedAmmo='LCB-10',rsbReady164=0;const ammoStock={};window.gg235AmmoStock=code=>ammoStock[code];
window.gg164RsbRemaining=()=>Math.max(0,rsbReady164-Date.now());
function rsbCooldown164(r){rsbReady164=Date.now()+Math.max(0,Math.min(3000,Number(r?.remaining)||0));window.ggQuickArsenal?.refresh();}
socket.on('gg164:rsbCooldown',rsbCooldown164);
const rocketCodes=['R-310','PLT-2026','PLT-2021','PLT-3030'];let rocketBusyRC06=false,rocketUntilRC06=0;
window.ggRocketRemainingRC05=()=>Math.max(0,rocketUntilRC06-performance.now());
function fireRocket(code){
 if(!joined||rocketBusyRC06||window.ggRocketRemainingRC05(code)>0)return;
 if(!selected){notice('Selecciona un objetivo');return;}
 rocketBusyRC06=true;socket.timeout(10000).emit('v18:rocket',code,(err,r)=>{
  rocketBusyRC06=false;if(err||!r?.ok){notice(r?.error||'Cohete no disponible');return;}
  rocketUntilRC06=performance.now()+r.cooldown;ammoStock[code]=r.stock;syncAmmoButtons();notice(code+' · '+(r.damage?fmt(r.damage)+' daño':'Sin daño'));
 });
}
const ordnanceCodes=['PLD-8','DCR-250','R-IC3','ECO-10','SAR-01','SAR-02','HSTRM-01','UBR-100','CBR'];
const ordnanceUntil={},ordnanceBusyRC05=new Set();
function fireOrdnance(code){
 if(!joined)return;
 const key=ordnanceCodes.indexOf(code)<3?code:'hellstorm';
 if(ordnanceBusyRC05.has(key))return;
 if(performance.now()<(ordnanceUntil[key]||0)){notice('Arma en recarga');return;}
 if(!selected){notice('Selecciona un objetivo');return;}
 ordnanceBusyRC05.add(key);socket.timeout(10000).emit('v18:ordnance',code,(err,r)=>{
  ordnanceBusyRC05.delete(key);if(err||!r?.ok){notice(r?.error||'Arma no disponible');return;}
  ordnanceUntil[r.key]=performance.now()+r.cooldown;ammoStock[code]=r.stock;syncAmmoButtons();notice(code+' ×'+r.count+' · '+(r.effect?'Efecto aplicado':r.damage?fmt(r.damage)+' daño':'Disparo confirmado'));
 });
}
const armedMissiles={rocket:null,special:null,launcher:null};
function selectMissile(code,group){
 if(!joined||!socket.connected)return;
 if(armedMissiles[group]!==code){
  armedMissiles[group]=code;
  socket.emit('gg:selectMissile',code);
  syncAmmoButtons();
 }
 if(!selected)return;
 if(group==='rocket')fireRocket(code);
 else fireOrdnance(code);
}
function decorateAmmoSlot(b,category,code,action,active=false){
 const visual=window.ggShopVisual;
 const theme=window.ggVisualTheme?.current()||'gold';
 const revision=String(theme==='classic'?window.ggLocalPack?.revision?.()||0:0);
 if(b.dataset.ammoCode!==code||b.dataset.ammoTheme!==theme||b.dataset.ammoRevision!==revision){b.dataset.ammoTheme=theme;b.dataset.ammoRevision=revision;
  b.dataset.ammoCode=code;b.classList.add('gg-ammo-slot');b.style.setProperty('--ammo-color',visual.itemColor(category,{id:code}));
  const icon=visual.art(category,{id:code});icon.setAttribute('aria-hidden','true');icon.removeAttribute('role');icon.removeAttribute('aria-label');
  const name=document.createElement('span');name.className='gg-ammo-code';name.textContent=code;
  const count=document.createElement('span');count.className='gg-ammo-count';b.replaceChildren(icon,name,count);
 }
 const qty=ammoStock[code],count=b.querySelector('.gg-ammo-count'),label=qty===undefined?'—':fmt(qty);
 if(count.textContent!==label)count.textContent=label;
 b.title=action+' '+code+' · '+(qty===undefined?'Cantidad sin actualizar':label+' disponibles');
 if(b.getAttribute('aria-label')!==b.title)b.setAttribute('aria-label',b.title);
 b.classList.toggle('active',active);b.classList.toggle('gg-ammo-empty',qty===0);
 b.setAttribute('aria-pressed',String(active));
 b.disabled=false;
}
function selectLaserAmmo(code,start=false){if(!joined||!socket.connected||!ammoCodes.includes(code))return;selectedAmmo=code;socket.emit('v13:ammo',code);if(selected&&(start||code==='RSB-75')){if(code==='RSB-75'&&ammoStock[code]===0)notice('Sin munición RSB-75');else if(code==='RSB-75'&&window.gg164RsbRemaining()>0)notice('RSB-75 en recarga');else if(!attacking){attacking=true;sendCombatCommand('attack',true);}}syncAmmoButtons();}
window.ggQuickFireAmmo=code=>{
 if(!joined||!socket.connected)return;
 if(attacking&&code===selectedAmmo){
  attacking=false;
  sendCombatCommand('attack',false);
  return;
 }
 selectLaserAmmo(code,true);
};
function syncAmmoButtons(){const buttons=document.querySelectorAll(document.querySelector('.gg-arsenal-source')?'.gg-arsenal-source button':'.gg-slots button');ammoCodes.forEach((code,i)=>{const b=buttons[i+1];if(!b)return;decorateAmmoSlot(b,'ammo',code,'Seleccionar',code===selectedAmmo);b.onclick=()=>selectLaserAmmo(code);});rocketCodes.forEach((code,i)=>{const b=buttons[i+7];if(!b)return;decorateAmmoSlot(b,'rockets',code,'Seleccionar / disparar',armedMissiles.rocket===code);b.onclick=()=>selectMissile(code,'rocket');});ordnanceCodes.forEach((code,i)=>{const b=buttons[i+11];if(!b)return;const group=i<3?'special':'launcher';decorateAmmoSlot(b,i<3?'specialRockets':'launcherAmmo',code,'Seleccionar / disparar',armedMissiles[group]===code);b.onclick=()=>selectMissile(code,group);});window.ggQuickArsenal?.refresh();}
window.addEventListener('gg:visualTheme',()=>{if(joined)syncAmmoButtons();});window.addEventListener('gg:localPack',()=>{if(joined)syncAmmoButtons();});
// Stock is authoritative immediately; paint the DOM at most once per 100 ms during bursts.
let ammoPaintTimer=null;
function scheduleAmmoPaint(){
 if(ammoPaintTimer!==null)return;
 ammoPaintTimer=setTimeout(()=>{ammoPaintTimer=null;if(joined)syncAmmoButtons();},100);
}
socket.on('v13:cloakInventory',()=>window.gg13RefreshInventory?.().then(()=>window.dispatchEvent(new Event('gg13:cloakInventory'))).catch(()=>{}));
socket.on('v13:ammoStock',({code,quantity})=>{if(ammoStock[code]===quantity)return;ammoStock[code]=quantity;scheduleAmmoPaint();});
window.addEventListener('gg13:loadout',()=>socket.emit('v13:reload'));
window.addEventListener('gg13:inventory',e=>{for(const a of e.detail.ammo||[])ammoStock[a.code]=a.quantity;syncAmmoButtons();});
document.addEventListener('DOMContentLoaded',()=>queueMicrotask(syncAmmoButtons));
// GG_RC8497_REAL_HITS: recovery totals and confirmed attacks only, never infer hits from changing ship stats.
let damageNumbers=[],ownVitals161=[];
function pushVital8497(key,sign,amount,t=performance.now()){
 if(!Number.isFinite(amount)||amount<=0)return;
 if(ownVitals161.length>=12)ownVitals161.shift();
 ownVitals161.push({key,sign,amount,born:t,lane:0});
}
function recordVitals161(){} // Snapshot deltas are not damage or repair events.
socket.on('gg8497:recovery',e=>{
 if(!joined||e?.id!==meId||e.map!=null&&state.map!=null&&e.map!==state.map)return;
 const t=performance.now();pushVital8497('hp',1,e.hp,t);pushVital8497('shield',1,e.shield,t);pushVital8497('shieldDrain',-1,e.shieldDrain,t);
});
socket.on('gg8497:hit',e=>{
 if(!joined||!e||!Number.isFinite(e.amount)||e.amount<=0||e.map!=null&&state.map!=null&&e.map!==state.map)return;
 const t=performance.now();if(e.id===meId)pushVital8497('damage',-1,e.amount,t);
 const v=entities.get('p'+e.id);if(!v||v.data.deadUntil||v.data.cloaked&&e.id!==meId)return;
 if(e.shieldLoss>0&&impact143?.add('shield',v.x,v.y,t,false,'p'+e.id))window.ggCombatAudio?.impact?.('shield',v.x,v.y,camera,e.id===meId);
 if(e.shieldLoss>0&&e.tier){if(pilotShieldImpacts.length>=64)pilotShieldImpacts.shift();pilotShieldImpacts.push({id:e.id,tier:e.tier,born:t});}
});
function drawVitals161(t){
 ownVitals161=ownVitals161.filter(v=>t-v.born<1350);
 const me=entities.get('p'+meId);if(!me||!ownVitals161.length)return;
 const q=screen(me.x,me.y),lanes={damage:0,hp:0,shield:0,shieldDrain:0};
 ctx.save();try{
  ctx.font='800 17px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=3.5;ctx.strokeStyle='#081019';
  for(const v of ownVitals161){const a=Math.max(0,(t-v.born)/1350),n=lanes[v.key==='shieldDrain'?'shield':v.key]++;if(Math.round(v.amount)===0)continue;
   const isDamage=v.key==='damage',x=q.x+(isDamage?0:v.key==='hp'?-64:64),y=q.y-(isDamage?100:72)-n*22-a*28,label=(v.sign>0?'+':'−')+fmt(Math.round(v.amount))+(isDamage?'':v.key==='hp'?' PV':' ESC');ctx.font=isDamage?'900 23px system-ui':'800 17px system-ui';
   ctx.globalAlpha=Math.min(1,(1-a)*4);ctx.fillStyle=isDamage?'#ff645d':v.key==='shieldDrain'?'#e8c978':v.key==='shield'?'#69eaff':'#55f99a';
   ctx.strokeText(label,x,y);ctx.fillText(label,x,y);
  }
 }finally{ctx.restore();}
}

function receiveLaserDamage(d){if(!joined||!Number.isFinite(d?.amount)||(d.amount<=0&&!["miss","blocked","protected"].includes(d.outcome))||!Number.isFinite(d.x)||!Number.isFinite(d.y))return;if(state.map!=null&&d.map!=null&&d.map!==state.map)return;if(d.targetId===meId)return;if(damageNumbers.length>=100)damageNumbers.shift();damageNumbers.push({...d,born:performance.now()});if(trace148&&d.amount>0&&(!d.weapon||d.weapon==='laser'))trace148.damageReceived=(trace148.damageReceived||0)+1;}
const impact143=window.ggImpact143?.create();
socket.on('gg143:npcDestroyed',e=>{if(joined&&e&&impact143?.add('death',e.x,e.y,performance.now(),e.large,'n'+e.id)){
 if(!e.large||!window.ggCombatAudio?.privateEffect?.(
 'explosion_large',e.x,e.y,camera,false)){
 window.ggCombatAudio?.impact?.('death',e.x,e.y,camera);
 }
}});
socket.on('gg:laserDamage',receiveLaserDamage);
socket.on('laser',l=>{if(!joined||!validLaserEffect(l))return;window.ggCombatAudio?.shot(l,camera,meId);const projectiles=window.ggProjectiles238;let source=l.petSourceId?entities.get('p'+l.petSourceId)?.petVisual:entities.get('p'+l.sourceId);const npcSource=l.npcSourceId&&entities.get('n'+l.npcSourceId);if(npcSource){const aim=Math.atan2(l.ty-npcSource.y,l.tx-npcSource.x);npcSource.a=aim;npcSource.ta=aim;npcSource.shotAim225={a:aim,until:performance.now()+180};}const target=entities.get('n'+l.targetId)||entities.get('p'+l.targetId);if(!source&&!l.petSourceId&&l.kind==='player'&&l.pilotShot!==false){const p=state.players.find(p=>Math.hypot(p.x-l.x,p.y-l.y)<90);if(p)source=entities.get('p'+p.id);}if(!l.petSourceId&&l.kind==='player'&&l.pilotShot===true&&source?.data&&!source.data.deadUntil){const aim=Math.atan2((target?.y??l.ty)-source.y,(target?.x??l.tx)-source.x);if(Number.isFinite(aim)){source.a=aim;source.ta=aim;source.turnRate187=0;source.shotAim215={a:aim,until:performance.now()+180};}}
const pair=l.kind==='player'&&l.pilotShot!==false&&projectiles?.pairedPilotGeometry?projectiles.pairedPilotGeometry(l,source,target):null;const rocketVisual=l.kind==='rocket'&&projectiles?.rocketGeometry?projectiles.rocketGeometry(l,source,target):null;if(rocketVisual&&l.sourceId===meId)window.dispatchEvent(new CustomEvent('gg126:rocketFired',{detail:{ammo:l.ammo,launcher:rocketVisual.launcher}}));const own=l.kind==='player'&&l.pilotShot!==false&&(l.sourceId===meId||source?.data?.id===meId);let id=0;if(own){id=++laserDiag.lastId;if(trace148&&trace148.received.length<100)trace148.received.push(performance.now());laserDiag.received++;laserDiag.kind=l.ammo||l.kind;laserDiag.drawn=0;if(pair)laserDiag.paired++;}appendEffect(lasers,{...l,...(pair?{pair}:{}),...(rocketVisual?{rocketVisual}:{}),diagnosticId:id},projectiles?.ROCKET_LIFE||projectiles?.LIFE||500,250,performance.now());});
socket.on('state',packet=>{if(!joined)return;const measuring=networkDiagnosticsVisible();if(measuring){if(networkSince===null)networkSince=performance.now();networkBytes+=networkTextEncoder.encode(JSON.stringify(packet)).length;networkFrames++;}const s=networkDecoder?networkDecoder.decode(packet):packet;if(!s){if(measuring)networkSkipped++;return;}if(state.map!==s.map){combatStatusesRC06.clear();iceHits8500.clear();impact143?.clear();resetCombatSync();dragging=false;entities.clear();selected=null;attacking=false;dest=null;lasers=[];damageNumbers=[];ownVitals161=[];kamiEffects=[];mineEffects=[];techEffects153=[];retroDecloak82.length=0;leechTrails154.clear();repairTrails160.clear();techTrails163.clear();shipTrails168.clear();shipBursts168.length=0;podFields170.clear();propulsionTrails173.clear();}const received=performance.now();if(state.map===s.map){recordVitals161(state.players.find(p=>p.id===meId),s.players.find(p=>p.id===meId),received);recordShipFx168(state,s,received,Date.now());}state=s;recordIceMotion1265(s,received);const present=new Set();for(const [list,prefix] of [[s.players,'p'],[s.npcs,'n']])for(const o of list){const k=prefix+o.id;present.add(k);const old=entities.get(k);if(old&&distance(old.data,o)<1100){const kind=window.ggImpact143?.transition(old.data,o);if(((kind==='shield'&&prefix==='n')||(kind==='death'&&prefix==='p'))&&impact143?.add(kind,o.x,o.y,received,o.type==='boss'||/uber|kristallon|sibelon/i.test(o.name||''),k))window.ggCombatAudio?.impact?.(kind,o.x,o.y,camera,o.id===meId);}if(old&&distance(old.data,o)<1100&&!o.deadUntil&&!old.data.deadUntil){old.tx=o.x;old.ty=o.y;old.ta=o.angle;old.data=o;old.motion=window.ggMotion236?.record(old.motion,o,s.time,received);if(prefix==='p'){old.petMotion=window.ggCompanions237?.recordPet(window.ggMotion236,old.petMotion,o.pet,s.time,received);if(!o.pet||!Number.isFinite(o.pet.x)||!Number.isFinite(o.pet.y))old.petVisual=null;}}else{entities.set(k,{x:o.x,y:o.y,tx:o.x,ty:o.y,a:o.angle,ta:o.angle,data:o,motion:window.ggMotion236?.record(null,o,s.time,received),petMotion:prefix==='p'?window.ggCompanions237?.recordPet(window.ggMotion236,null,o.pet,s.time,received):null});if(o.id===meId){camera.x=o.x;camera.y=o.y;}}}for(const k of entities.keys())if(!present.has(k))entities.delete(k);const p=s.players.find(p=>p.id===meId);if(p){const now=performance.now();if(now>pendingSelectUntil)selected=p.target;if(now>pendingAttackUntil)attacking=p.attack;if(p.deadUntil){resetCombatSync();selected=null;attacking=false;dest=null;}}});
let moveSequence=0;
let groupMarker=null,groupFollowing=false;
window.ggGroupWaypoint=(point,follow=false)=>{groupMarker=point;groupFollowing=follow;};
window.ggGroupFollowStep=point=>{if(!groupFollowing)return;if(!point){groupFollowing=false;return;}const pilot=entities.get('p'+meId);if(pilot&&Math.hypot(pilot.x-point.x,pilot.y-point.y)>65)sendMove(point.x,point.y,true,true);};
window.ggMobileMoveRC02=(dx,dy)=>{
 const me=entities.get('p'+meId);
 if(!joined||!socket.connected||!me||me.data.deadUntil)return;
 const x=Number(me.data.x),y=Number(me.data.y);
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 sendMove(x+dx*450,y+dy*450,true);
};

function sendMove(x,y,transient=false,groupMove=false){if(ubaPreviousWorld&&(!ubaFlight||!['fight','countdown'].includes(ubaMatch?.phase)))return;if(!groupMove)groupFollowing=false;if(!joined||!socket.connected||!Number.isFinite(x)||!Number.isFinite(y))return;dest={x:clamp(x,25,world.w-25),y:clamp(y,25,world.h-25)};const me=entities.get('p'+meId);if(me&&!me.data.deadUntil)me.visualIntent={...dest,at:performance.now(),sequence:++moveSequence};const command={...dest,moveSequence};if(transient)socket.volatile.emit('move',command);else socket.emit('move',command);}
function intersectsViewport(q,r,w=W,h=H){return q.x+r>=0&&q.x-r<=w&&q.y+r>=0&&q.y-r<=h;}
let mapZoom=1,mapZoomTarget=1;
let mobileZoomAppliedRC023=false;

function mobileZoomRC023(){
 const mobile=document.documentElement.dataset.ggDevice==='mobile';
 if(mobile&&!mobileZoomAppliedRC023){
  mapZoom=ggMobileZoomRead();mapZoomTarget=mapZoom;
  mobileZoomAppliedRC023=true;
 }else if(!mobile&&mobileZoomAppliedRC023){
  mapZoom=1;
  mapZoomTarget=1;
  mobileZoomAppliedRC023=false;
 }
}


const worldX=x=>camera.x+(x-W/2)/mapZoom,worldY=y=>camera.y+(y-H/2)/mapZoom;
function screen(x,y){return {x:x-camera.x+W/2,y:y-camera.y+H/2};}
function resetCombatSync(){combatCommandSerial++;pendingSelectUntil=pendingAttackUntil=0;}
function sendCombatCommand(event,value){if(ubaPreviousWorld&&state.players.find(p=>p.id===meId)?.hp<=0)return;if(ubaPreviousWorld&&(!ubaFlight||!(ubaMatch?.phase==='fight'||(ubaMatch?.phase==='countdown'&&event==='select'))))return;const serial=++combatCommandSerial;pendingSelectUntil=pendingAttackUntil=performance.now()+3000;socket.timeout(3000).emit(event,value,(err,r)=>{if(serial!==combatCommandSerial||!joined||!socket.connected)return;pendingSelectUntil=pendingAttackUntil=0;if(!err&&r&&typeof r.attack==='boolean'){selected=r.target??null;attacking=r.attack;}});}
function select(id){if(!joined||!socket.connected)return;selected=id;attacking=false;sendCombatCommand('select',id);}
function mobileEnemyRC064(p){
 const me=state.players.find(v=>v.id===meId);
 return !!me && p.id!==meId &&
 !p.deadUntil && p.hp!==0 && !p.cloaked &&
 (state.map==='UBA'
  ?ubaEnemy(p.id)
  :!!p.company && p.company!==me.company);
}

window.ggMobileAimRC024=()=>{
 if(!joined||!socket.connected)return null;

 const me=entities.get('p'+meId);
 if(!me||me.data.deadUntil)return null;

 const rect=canvas.getBoundingClientRect();

 const project=v=>{
  const q=screen(v.x,v.y);
  return {
   x:rect.left+rect.width/2+(q.x-W/2)*mapZoom,
   y:rect.top+rect.height/2+(q.y-H/2)*mapZoom
  };
 };

 const origin=project(me);
 const targets=[];

 function add(o,key){
  const v=entities.get(key+o.id);
  if(!v||o.deadUntil||o.hp===0)return;

  const q=project(v);

  if(q.x<rect.left||q.x>rect.right||
     q.y<rect.top||q.y>rect.bottom)return;

  targets.push({id:o.id,...q});
 }

 for(const n of state.npcs||[]){
  add(n,'n');
 }

 for(const p of state.players||[]){
  if(mobileEnemyRC064(p))add(p,'p');
 }

 return {origin,targets};
};

window.ggMobileAttackRC024=id=>{
 if(!joined||!socket.connected||id==null)return;

 const npc=(state.npcs||[]).some(
  n=>n.id===id&&!n.deadUntil&&n.hp!==0
 );

 const enemy=(state.players||[]).some(
  p=>p.id===id&&mobileEnemyRC064(p)
 );

 if(!npc&&!enemy)return;

 select(id);
 toggleAttack();
};

function toggleAttack(){if(!joined||!socket.connected)return;if(!selected){notice('Selecciona un enemigo primero');return;}attacking=!attacking;sendCombatCommand('attack',attacking);}
let portalTransit239=false;const portalFx239=new Map();
socket.on('disconnect',()=>{portalTransit239=false;jumpPending=false;portalFx239.clear();});
socket.on('gg239:portalFx',e=>{if(!joined||!e||typeof e.map!=='string'||typeof e.id!=='string')return;const key=e.map+'|'+e.id+'|'+e.pilotId;if(e.phase==='cancel'){portalFx239.delete(key);return;}if(!['charge','arrival'].includes(e.phase)||![3000,1000].includes(e.duration))return;if(portalFx239.size>=64)portalFx239.delete(portalFx239.keys().next().value);portalFx239.set(key,{...e,start:performance.now()});
 if(e.pilotId===meId){
  window.ggCombatAudio?.privateEffect?.(
   e.phase==='charge'?'portal_jump':'portal_done',
   e.x,e.y,camera,true
  );
 }
if(e.phase==='charge'&&e.pilotId===meId){portalTransit239=true;}});
let jumpPending=false,personalGalaxy={map:null,portals:[]};
function visiblePortals(){return [...(state.portals||[]),...(state.map&&state.map===personalGalaxy.map?personalGalaxy.portals:[]),...(gateState.inside&&gateState.phase==='between'&&gateState.exitPortal&&performance.now()<gateState.localUntil?[gateState.exitPortal]:[])];}
function portalRange(p){return p.kind==='galaxy'||p.kind==='exit'?125:180;}
socket.on('v16:basePortals',data=>{personalGalaxy=data;});
window.gg16RefreshGalaxy=()=>{if(joined)socket.emit('v16:refreshGalaxy');};
function portalHint(){
 const key=window.ggArsenalKeys?.flightLabel('portal')??'J';
 return key?'Pulsa '+key+' para saltar':'Asigna una tecla de salto en Configuración';
}
window.gg16TravelGate=gate=>{const q=visiblePortals().find(p=>p.gate===gate);if(!q){window.gg16RefreshGalaxy();throw Error('Vuelve a la base X-1 de tu empresa y localiza el portal.');}sendMove(q.x,q.y);notice('Portal '+q.to+' · '+portalHint());};

function jumpPortal(portal){
 if(!joined||jumpPending||!portal||portal.kind==='arrival')return;
 const me=entities.get('p'+meId);if(!me||distance(me,portal)>portalRange(portal)){notice('Acércate al portal · '+portalHint());return;}
 if(portal.kind==='exit'){window.gg14GateLeave();return;}
 if(portal.kind==='galaxy'){if(portal.gate==='hades'){window.gg16OpenGate?.('hades');return;}jumpPending=true;window.gg14GateEnter(portal.gate).catch(e=>notice(e.message)).finally(()=>jumpPending=false);return;}
 jumpPending=true;portalTransit239=true;socket.timeout(15000).emit('v14:jump',portal.id,(err,r)=>{jumpPending=false;portalTransit239=false;if(err||!r?.ok)notice(r?.error||'Salto no disponible');else notice('Sector '+r.map);});
}
// Stellar map navigation uses existing movement and portal authorization.
window.gg171StarMap=()=>new Promise((resolve,reject)=>{
 if(!joined||!socket.connected)return reject(Error('Inicia sesión para consultar el sistema estelar'));
 socket.timeout(6000).emit('v171:starMap',(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Sistema estelar no disponible'));else resolve(r);});
});
window.gg171TravelSector=destination=>{
 if(!joined||!socket.connected||gateState.inside)throw Error('Salto no disponible en este momento');
 const portal=(state.portals||[]).find(q=>q.kind!=='arrival'&&q.to===destination);
 if(!portal)throw Error('No hay portal directo hacia ese sector');
 const me=entities.get('p'+meId);
 if(!me||me.data.deadUntil)throw Error('Espera a reaparecer');
 if(distance(me,portal)<=portalRange(portal))return portalHint();
 sendMove(portal.x,portal.y);notice('Portal a '+destination+' · '+portalHint());return 'Navegando al portal de '+destination+' · '+portalHint();
};
function nearestPortal(list=visiblePortals()){const me=entities.get('p'+meId);if(!me)return null;let best=null,min=Infinity;for(const p of list){if(p.kind==='arrival')continue;const d=distance(me,p);if(d<=portalRange(p)&&d<min){min=d;best=p;}}return best;}
let respawnOffer=null,respawnBusy=false,respawnGeneration=0;
function clearRespawn(){respawnGeneration++;respawnOffer=null;respawnBusy=false;document.getElementById('gg-respawn-choice')?.remove();}
function renderRespawn(){
 const offer=respawnOffer;if(!offer||!joined)return;
 let root=document.getElementById('gg-respawn-choice');if(!root){root=document.createElement('section');root.id='gg-respawn-choice';root.className='gg-respawn-choice';root.setAttribute('role','dialog');root.setAttribute('aria-label','Nave destruida');document.body.append(root);}
 root.replaceChildren();const title=document.createElement('h2');title.textContent='NAVE DESTRUIDA';root.append(title);
 const info=document.createElement('p');info.textContent='Selecciona dónde reaparecer. La base es gratuita. Protección durante 5 segundos o hasta activar el ataque.';root.append(info);
 const names={base:'Base de tu compañía (10 % vida y escudo)',portal:'Portal más cercano (20 % vida y escudo)',position:'Lugar de destrucción (30 % vida y escudo)'};
 for(const option of offer.options){if(!names[option.mode])continue;const b=document.createElement('button');b.type='button';b.textContent=names[option.mode]+' · '+(option.vouchers?'1 vale de reparación':option.uridium?fmt(option.uridium)+' U':'Gratis');b.disabled=respawnBusy||(offer.retryMode&&offer.retryMode!==option.mode);b.onclick=()=>requestRespawn(option.mode);root.append(b);}
 const status=document.createElement('p');status.setAttribute('role','status');status.textContent=offer.message||'';root.append(status);
}
function requestRespawn(mode){if(respawnBusy||!respawnOffer||!joined)return;const offer=respawnOffer,generation=respawnGeneration;respawnBusy=true;offer.message='Confirmando reaparición…';renderRespawn();
 socket.timeout(8000).emit('v222:respawn',{deathId:offer.deathId,mode},(err,r)=>{if(generation!==respawnGeneration||respawnOffer!==offer)return;respawnBusy=false;if(r?.ok){clearRespawn();return;}offer.message=err?'Sin confirmación. Reintenta la misma opción.':r?.error||'No se pudo reaparecer';offer.retryMode=err||r?.retrySame?mode:null;renderRespawn();});
}
socket.on('v222:respawnOffer',offer=>{if(!joined||!offer?.deathId||!Array.isArray(offer.options))return;clearRespawn();respawnOffer=offer;renderRespawn();});
let respawnAckId=null,respawnAckTimer=null;
function stopRespawnAck(){clearInterval(respawnAckTimer);respawnAckTimer=null;respawnAckId=null;}
socket.on('v222:respawnDone',data=>{if(petOwned){refreshPetProgress();refreshPetVitals();}clearRespawn();stopRespawnAck();if(data?.deathId&&joined){respawnAckId=data.deathId;const send=()=>{if(joined&&socket.connected&&respawnAckId)socket.emit('v223:respawnAck',respawnAckId);};send();respawnAckTimer=setInterval(send,2000);if(data.recovered)notice('Reaparición recuperada sin cobro adicional');}});
socket.on('v223:respawnAcknowledged',data=>{if(data?.deathId===respawnAckId)stopRespawnAck();});
socket.on('disconnect',stopRespawnAck);
socket.on('disconnect',clearRespawn);
socket.on('v14:map',s=>{impact143?.clear();dragging=false;resetCombatSync();entities.clear();selected=null;attacking=false;dest=null;lasers=[];damageNumbers=[];ownVitals161=[];notice('Sector '+s.map);window.dispatchEvent(new CustomEvent('gg171:sectorChanged',{detail:{map:s.map}}));});
$('fire').onclick=toggleAttack;window.ggArsenalCanUse=()=>joined&&socket.connected;addEventListener('keydown',e=>{if(joined&&e.key==='Escape')select(null);});
function clickedLoot(boxes,x,y,project){let best=null,dist=22;for(const b of boxes||[]){const p=project(b.x,b.y),d=Math.hypot(p.x-x,p.y-y);if(d<dist){dist=d;best=b;}}return best;}
let dragging=false,lastMove=0,heldPointer=null,dragStart=null;function mapPointer(e,initial){
      // Shift gives navigation priority over entities under the pointer.
      if(initial&&e.shiftKey){sendMove(worldX(e.clientX),worldY(e.clientY));lastMove=performance.now();return true;}
      const x=W/2+(e.clientX-W/2)/mapZoom,y=H/2+(e.clientY-H/2)/mapZoom;if(initial){const prize=clickedLoot(state.spaceball?.boxes||[],x,y,screen);if(prize){groupFollowing=false;socket.timeout(4000).emit('spaceball:selectBox',prize.id,(err,result)=>{if(err||!result?.ok)notice(result?.error||'No se pudo seleccionar la caja de Spaceball');});lastMove=performance.now();return false;}const loot=clickedLoot(state.boxes,x,y,screen);if(loot){sendMove(loot.x,loot.y);lastMove=performance.now();return false;}const iceUnits=state.ice?.phase==='active'?[state.ice.boss,...state.ice.icy].filter(Boolean):[];const icy=iceUnits.find(u=>{const v=icePosition1264(u),q=screen(v.x,v.y);return Math.hypot(q.x-x,q.y-y)<(u.name==='Icy'?24:45);});if(icy){select('ice:'+icy.id);return false;}const target=(state.hitac?.units||[]).find(u=>{const q=screen(u.x,u.y);return Math.hypot(q.x-x,q.y-y)<(u.name==='Hitac Mothership'?42:28);});if(target){select('hitac:'+target.id);return false;}const ball=visibleSpaceball();if(ball){const q=screen(ball.x,ball.y);if(Math.hypot(q.x-x,q.y-y)<=spaceballRadius){select('event:spaceball');return false;}}let closest=null,best=Infinity;for(const [n,prefix] of [...state.npcs.map(n=>[n,'n']),...state.players.filter(p=>p.id!==meId&&!p.deadUntil).map(p=>[p,'p'])]){const v=entities.get(prefix+n.id);if(!v)continue;const p=screen(v.x,v.y),d=Math.hypot(p.x-x,p.y-y);if(d<(prefix==='n'?48:42)&&d<best){best=d;closest=n;}}for(const owner of state.players){
 const pet=visibleEnemyPet(owner);
 if(!pet)continue;
 const q=screen(pet.x,pet.y),d=Math.hypot(q.x-x,q.y-y);
 if(d<24&&d<best){best=d;closest=pet;}
 }if(closest){select(closest.id);return false;}if(!portalTransit239){
 const pilot=entities.get('p'+meId);
 for(const portal of visiblePortals()){
  const q=screen(portal.x,portal.y);
  const radius=portal.kind==='galaxy'||portal.kind==='exit'?55:120;
  if(Math.hypot(q.x-x,q.y-y)>=radius)continue;
  // Inside jump range the pointer must stay free to steer around or away.
  if(pilot&&distance(pilot,portal)<=portalRange(portal))continue;
  sendMove(portal.x,portal.y);
  lastMove=performance.now();
  if(portal.kind!=='arrival')notice('Portal a '+portal.to+' · '+portalHint());
  return true;
 }
}}sendMove(x+camera.x-W/2,y+camera.y-H/2,!initial);lastMove=performance.now();return true;}
canvas.addEventListener('wheel',e=>{
 if(!joined||!e.deltaY)return;
 e.preventDefault();
 mapZoomTarget=Math.max(.65,Math.min(1.45,mapZoomTarget*Math.exp(-Math.sign(e.deltaY)*.12)));
},{passive:false});
canvas.addEventListener('pointerdown',e=>{if(!joined||e.button!==0)return;dragging=mapPointer(e,true);dragStart=dragging?{x:e.clientX,y:e.clientY,moved:false}:null;heldPointer=dragging?{clientX:e.clientX,clientY:e.clientY}:null;if(dragging)canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!dragging||!joined||!socket.connected)return;if(dragStart&&Math.hypot(e.clientX-dragStart.x,e.clientY-dragStart.y)>3)dragStart.moved=true;if(!dragStart?.moved)return;heldPointer={clientX:e.clientX,clientY:e.clientY};const now=performance.now();if(now-lastMove>90){mapPointer(e,false);return;}const me=entities.get('p'+meId);if(me&&!me.data.deadUntil&&dest&&me.visualIntent){me.visualIntent=window.ggMotion236?.preview(me.visualIntent,clamp(worldX(e.clientX),25,world.w-25),clamp(worldY(e.clientY),25,world.h-25),now)||me.visualIntent;}});canvas.addEventListener('pointerup',e=>{if(dragging&&dragStart?.moved&&e.button===0&&joined&&socket.connected)sendMove(worldX(e.clientX),worldY(e.clientY));dragging=false;heldPointer=null;dragStart=null;});for(const ev of ['pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{dragging=false;heldPointer=null;dragStart=null;});
window.ggMobileMapMoveRC049C=(nx,ny)=>{
 if(document.documentElement.dataset.ggDevice!=='mobile')return false;
 if(!joined||!socket.connected)return false;
 if(!Number.isFinite(nx)||!Number.isFinite(ny))return false;

 const x=nx*mini.width;
 const y=ny*mini.height;
 const r=radarProjection(mini.width,mini.height,world.w,world.h);

 if(x<r.left||x>r.left+r.width||
    y<r.top||y>r.top+r.height)return false;

 let portal=null,best=9;

 for(const p of visiblePortals()){
  const d=Math.hypot(
   x-r.left-p.x*r.sx,
   y-r.top-p.y*r.sy
  );
  if(d<best){best=d;portal=p;}
 }

 if(portal){
  sendMove(portal.x,portal.y);
  notice('Portal a '+portal.to+' · '+portalHint());
  return true;
 }

 sendMove(
  (x-r.left)/r.sx,
  (y-r.top)/r.sy
 );

 return true;
};


mini.addEventListener('pointerdown',e=>{
 if(!joined||e.button!==0)return;const bounds=mini.getBoundingClientRect(),x=(e.clientX-bounds.left)/bounds.width*mini.width,y=(e.clientY-bounds.top)/bounds.height*mini.height,r=radarProjection(mini.width,mini.height,world.w,world.h);
 let portal=null,best=9;for(const p of visiblePortals()){const d=Math.hypot(x-r.left-p.x*r.sx,y-r.top-p.y*r.sy);if(d<best){best=d;portal=p;}}
 if(portal){sendMove(portal.x,portal.y);notice('Portal a '+portal.to+' · '+portalHint());return;}
 if(x<r.left||x>r.left+r.width||y<r.top||y>r.top+r.height)return;
 sendMove((x-r.left)/r.sx,(y-r.top)/r.sy);
});
// Deterministic procedural stars: no external graphics or CDN.
function hash(x,y,k){const n=Math.sin(x*127.1+y*311.7+k*74.7)*43758.5453;return n-Math.floor(n);}
// GOLD: repeat cached star fields at three parallax speeds, avoiding per-star work every frame.
const goldStarLayers=[[1,.12,.7,110],[2,.38,1.0,155],[3,.75,1.5,240]];
const goldStarTiles=new Map();
function goldStarTile(layer,size,cell){
 if(goldStarTiles.has(layer))return goldStarTiles.get(layer);
 const count=6,span=cell*count,tile=document.createElement('canvas');
 tile.width=tile.height=span;const a=tile.getContext('2d');
 a.fillStyle=layer===3?'#a4d6ff':'#d1dcf3';
 // Include the wrapped edge cells so the tile has no visible seams.
 for(let ix=-1;ix<=count;ix++)for(let iy=-1;iy<=count;iy++){
  const hx=(ix+count)%count,hy=(iy+count)%count;
  const x=ix*cell+hash(hx,hy,layer)*cell,y=iy*cell+hash(hx,hy,layer+4)*cell;
  const r=size*(.35+hash(hx,hy,layer+15)*.65);
  if(x+r<0||x-r>span||y+r<0||y-r>span)continue;
  a.globalAlpha=.18+hash(hx,hy,layer+9)*.55;
  a.beginPath();a.arc(x,y,r,0,Math.PI*2);a.fill();
 }
 a.globalAlpha=1;goldStarTiles.set(layer,tile);return tile;
}
function drawGoldStars(){
 for(let i=0;i<qualityProfiles[quality].stars;i++){
  const [layer,par,size,cell]=goldStarLayers[i],tile=goldStarTile(layer,size,cell),span=tile.width;
  const ox=camera.x*par-W/2,oy=camera.y*par-H/2;
  const startX=-((ox%span+span)%span),startY=-((oy%span+span)%span);
  for(let x=startX;x<W;x+=span)for(let y=startY;y<H;y+=span)ctx.drawImage(tile,x,y);
 }
}
// Classic retains the original world-coordinate hashes. Cache nearby tiles only.
const classicStarTiles=new Map(),CLASSIC_STAR_BUDGET=48*1024*1024;
let classicStarBytes=0;
function classicStarTile(layer,size,cell,cx,cy){
 const key=layer+':'+cx+':'+cy;
 if(classicStarTiles.has(key)){const tile=classicStarTiles.get(key);classicStarTiles.delete(key);classicStarTiles.set(key,tile);return tile;}
 const count=4,span=cell*count,tile=document.createElement('canvas');
 tile.width=tile.height=span;const a=tile.getContext('2d');
 a.fillStyle=layer===3?'#a4d6ff':'#d1dcf3';
 for(let ix=-1;ix<=count;ix++)for(let iy=-1;iy<=count;iy++){
  const wx=cx*count+ix,wy=cy*count+iy,x=ix*cell+hash(wx,wy,layer)*cell,y=iy*cell+hash(wx,wy,layer+4)*cell,r=size*(.35+hash(wx,wy,layer+15)*.65);
  if(x+r<0||x-r>span||y+r<0||y-r>span)continue;
  a.globalAlpha=.18+hash(wx,wy,layer+9)*.55;a.beginPath();a.arc(x,y,r,0,Math.PI*2);a.fill();
 }
 a.globalAlpha=1;const bytes=span*span*4;
 while(classicStarBytes+bytes>CLASSIC_STAR_BUDGET&&classicStarTiles.size){const first=classicStarTiles.keys().next().value,old=classicStarTiles.get(first);classicStarBytes-=old.width*old.height*4;classicStarTiles.delete(first);}
 classicStarTiles.set(key,tile);classicStarBytes+=bytes;return tile;
}
function classicStarViewportBytes(layers,camera,w,h){
 let bytes=0;
 for(const [,par,,cell] of layers){const span=cell*4,ox=camera.x*par-w/2,oy=camera.y*par-h/2;bytes+=(Math.ceil((ox+w)/span)-Math.floor(ox/span))*(Math.ceil((oy+h)/span)-Math.floor(oy/span))*span*span*4;}
 return bytes;
}
function drawClassicStarsDirect(layers){
 for(const [layer,par,size,cell] of layers){const ox=camera.x*par-W/2,oy=camera.y*par-H/2;for(let ix=Math.floor(ox/cell);ix<=Math.ceil((ox+W)/cell);ix++)for(let iy=Math.floor(oy/cell);iy<=Math.ceil((oy+H)/cell);iy++){const x=ix*cell+hash(ix,iy,layer)*cell-ox,y=iy*cell+hash(ix,iy,layer+4)*cell-oy;ctx.globalAlpha=.18+hash(ix,iy,layer+9)*.55;ctx.fillStyle=layer===3?'#a4d6ff':'#d1dcf3';ctx.beginPath();ctx.arc(x,y,size*(.35+hash(ix,iy,layer+15)*.65),0,Math.PI*2);ctx.fill();}}
 ctx.globalAlpha=1;
}
function drawClassicStars(){
 const layers=goldStarLayers.slice(0,qualityProfiles[quality].stars);
 if(classicStarViewportBytes(layers,camera,W,H)>CLASSIC_STAR_BUDGET){drawClassicStarsDirect(layers);return;}
 for(let i=0;i<layers.length;i++){
  const [layer,par,size,cell]=goldStarLayers[i],span=cell*4,ox=camera.x*par-W/2,oy=camera.y*par-H/2;
  for(let x=Math.floor(ox/span);x<Math.ceil((ox+W)/span);x++)for(let y=Math.floor(oy/span);y<Math.ceil((oy+H)/span);y++)ctx.drawImage(classicStarTile(layer,size,cell,x,y),x*span-ox,y*span-oy);
 }
}
// RC178: cached procedural deep space. Entirely decorative, behind world objects.
const spaceCache178=new Map(),SPACE_CACHE_MAX178=3;
const spacePalettes178=[
 {cloud:['#143d68','#1d6572','#20385c'],planet:['#537f9c','#273f63','#071321'],ring:'#659bb5'},
 {cloud:['#36204f','#493568','#192d60'],planet:['#9570a2','#493b66','#0a1027'],ring:'#9a80c3'},
 {cloud:['#4a301d','#664a29','#273049'],planet:['#ac875b','#574631','#10141f'],ring:'#bca077'},
 {cloud:['#173b3b','#28544e','#172c48'],planet:['#649c88','#2b5658','#091820'],ring:'#69a69c'}
];
function spaceSeed178(value){let h=2166136261;for(const ch of String(value??'1-1'))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;}
function spaceRandom178(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
function spaceProfile178(theme,q,mode){return theme==='classic'?0:q==='low'?1:q==='medium'?1:mode===2||q==='ultra'?3:2;}
function spaceCanvas178(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function spaceMist178(c,x,y,rx,ry,color,alpha,angle=0){c.save();try{c.translate(x,y);c.rotate(angle);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color+'b0');g.addColorStop(.38,color+'65');g.addColorStop(.75,color+'18');g.addColorStop(1,color+'00');c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);}finally{c.restore();}}
// RC199: seeded terrain and cloud textures, baked once per map/quality.
function spaceNoise199(seed){
 const random=spaceRandom178(seed),n=128,grid=Float32Array.from({length:n*n},random);
 return (x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,fx=u*u*(3-2*u),fy=v*v*(3-2*v),at=(a,b)=>grid[((b&127)*n)+(a&127)];return (at(ix,iy)*(1-fx)+at(ix+1,iy)*fx)*(1-fy)+(at(ix,iy+1)*(1-fx)+at(ix+1,iy+1)*fx)*fy;};
}
function spaceFractal199(noise,x,y){let v=0,w=.53;for(let i=0;i<5;i++){v+=noise(x,y)*w;x=x*2.03+13.7;y=y*2.03+7.1;w*=.49;}return v;}
function spacePlanet178(p,seed,level){
 const size=level===3?768:512,canvas=spaceCanvas178(size,size),c=canvas.getContext('2d');if(!c)return null;
 const n=spaceNoise199(seed),cloud=spaceNoise199(seed^0xa39b3471),center=size*.5,r=size*.465,img=c.createImageData(size,size),d=img.data,land=[[91,105,92],[106,99,119],[120,100,76],[83,108,96]][seed%4],ocean=[[27,54,65],[36,43,65],[49,44,40],[24,53,58]][seed%4];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=(x-center)/r,v=(y-center)/r,rr=u*u+v*v;if(rr>1.045)continue;const i=(y*size+x)*4;
  if(rr>1){const a=Math.max(0,1-(rr-1)/.045);d[i]=80;d[i+1]=170;d[i+2]=229;d[i+3]=Math.round(100*a*a);continue;}
  const z=Math.sqrt(1-rr),lon=Math.atan2(u,z)*3.7,lat=Math.asin(v)*4.1,warp=spaceFractal199(n,lon+40,lat+20),terrain=spaceFractal199(n,lon+warp*2.9+8,lat+warp*2+19),detail=spaceFractal199(n,lon*6+45,lat*6+11);
  const mix=Math.max(0,Math.min(1,(terrain-.43)*12)),ice=Math.max(0,(Math.abs(v)-.72)*2.6),cloudNoise=spaceFractal199(cloud,lon*2.1+warp*3+51,lat*3.3+warp*2+33),white=Math.max(0,Math.min(.86,(cloudNoise-.49)*5.2+ice*.4));
  const illumination=Math.max(.025,Math.min(1.2,(z*.63-u*.54-v*.54)*1.85)),rim=Math.pow(1-z,3)*Math.max(.05,illumination)*.8;
  for(let k=0;k<3;k++){const base=(ocean[k]*(1-mix)+land[k]*mix)*( .65+detail*.9),lit=(base*(1-white)+(175+k*9)*white)*illumination;d[i+k]=Math.min(255,lit+rim*[45,120,190][k]);}d[i+3]=Math.min(255,Math.round((1-rr)*r*255));
 }c.putImageData(img,0,0);return canvas;
}
function spaceAsteroids199(seed,level){
 const c=spaceCanvas178(768,512),g=c.getContext('2d');if(!g)return null;const rnd=spaceRandom178(seed^0x75a83f),count=level===3?100:55;
 for(let i=0;i<count;i++){const t=rnd(),x=20+t*728,y=55+t*390+(rnd()-.5)*155,r=2+rnd()*rnd()*13,angle=rnd()*Math.PI*2;g.save();g.translate(x,y);g.rotate(angle);const shade=g.createLinearGradient(-r,-r,r,r);shade.addColorStop(0,'#546170');shade.addColorStop(.34,'#28313b');shade.addColorStop(1,'#080c12');g.fillStyle=shade;g.strokeStyle='#161d27';g.lineWidth=.6;g.beginPath();for(let j=0;j<7;j++){const a=j*Math.PI*2/7,d=r*(.72+rnd()*.45);j?g.lineTo(Math.cos(a)*d,Math.sin(a)*d*.8):g.moveTo(Math.cos(a)*d,Math.sin(a)*d*.8);}g.closePath();g.fill();g.stroke();g.restore();}
 return c;
}
function spaceLayers178(map,level){
 const seed=spaceSeed178(map),key=seed+':'+level;if(spaceCache178.has(key)){const v=spaceCache178.get(key);spaceCache178.delete(key);spaceCache178.set(key,v);return v;}
 const p=spacePalettes178[seed%spacePalettes178.length],rnd=spaceRandom178(seed),w=level===3?1536:level===2?1200:768,h=Math.round(w*.66),neb=spaceCanvas178(w,h),c=neb.getContext('2d');if(!c)return null;
 const count=level===3?150:level===2?90:32;
 for(let i=0;i<count;i++){const u=rnd(),x=w*(.12+.76*u),y=h*(.20+.55*u+(rnd()-.5)*.37);spaceMist178(c,x,y,w*(.045+rnd()*.105),h*(.03+rnd()*.105),p.cloud[i%3],.14+rnd()*.22,-.3+rnd()*.6);}
 const dust=spaceCanvas178(512,512),d=dust.getContext('2d');if(d){for(let i=0;i<(level===3?180:75);i++){const x=rnd()*512,y=rnd()*512,r=.4+rnd()*1.3;d.globalAlpha=.05+rnd()*.24;d.fillStyle=i%4===0?p.ring:'#c4d6eb';d.beginPath();d.arc(x,y,r,0,Math.PI*2);d.fill();}d.globalAlpha=1;}
 const v={seed,neb,dust,planet:level>1?spacePlanet178(p,seed,level):null,asteroids:level>1?spaceAsteroids199(seed,level):null};while(spaceCache178.size>=SPACE_CACHE_MAX178)spaceCache178.delete(spaceCache178.keys().next().value);spaceCache178.set(key,v);return v;
}
function spaceParallax178(cam,w,h,worldSize,factor){const dx=(Number.isFinite(cam.x)?cam.x:0)-(Number.isFinite(worldSize?.w)?worldSize.w/2:0),dy=(Number.isFinite(cam.y)?cam.y:0)-(Number.isFinite(worldSize?.h)?worldSize.h/2:0);return {x:Math.max(-w*.23,Math.min(w*.23,-dx*factor)),y:Math.max(-h*.23,Math.min(h*.23,-dy*factor))};}
function drawSpace178(c,w,h,cam,worldSize,map,level){
 if(!level||w<=0||h<=0)return false;const a=spaceLayers178(map,level);if(!a)return false;
 c.save();try{
 const far=spaceParallax178(cam,w,h,worldSize,.025),mid=spaceParallax178(cam,w,h,worldSize,.055),near=spaceParallax178(cam,w,h,worldSize,.12);
 const nw=Math.max(w*1.52,h*2.3),nh=nw*a.neb.height/a.neb.width;c.globalAlpha=level===1?.72:level===2?.88:1;c.drawImage(a.neb,(w-nw)/2+far.x,(h-nh)/2+far.y,nw,nh);
 if(a.planet){const size=Math.max(w*.83,h*1.52),right=a.seed%2===0,x=w*(right?1.02:-.02)-size/2+mid.x,y=h*.48-size*.5+mid.y;c.globalAlpha=level===3?.91:.82;c.drawImage(a.planet,x,y,size,size);}
 if(a.asteroids){const aw=Math.max(w*1.08,h*1.55),ah=aw*2/3;c.globalAlpha=level===3?.83:.65;c.drawImage(a.asteroids,(w-aw)/2+near.x,(h-ah)/2+near.y,aw,ah);}
 if(level===3){const span=512,ox=((near.x%span)+span)%span-span,oy=((near.y%span)+span)%span-span;c.globalAlpha=.44;for(let x=ox;x<w;x+=span)for(let y=oy;y<h;y+=span)c.drawImage(a.dust,x,y);}
 }finally{c.restore();}return true;
}
window.gg178SpaceStatus=()=>({cachedSectors:spaceCache178.size,profile:spaceProfile178(window.ggVisualTheme?.current()||'gold',quality,techVolumeMode156(combatDetail143()))});
// GG_RC8498_UBA_BACKGROUND: isolated arena backdrop, original F1282 texture.
const ubaBackground8498=new Image();
ubaBackground8498.decoding='async';
ubaBackground8498.src='./retro/uba-f1282.jpg?v=8498';
function drawUbaBackground8498(g,w,h){
 if(!(w>0&&h>0&&ubaBackground8498.complete&&ubaBackground8498.naturalWidth>0&&ubaBackground8498.naturalHeight>0))return false;
 const iw=ubaBackground8498.naturalWidth,ih=ubaBackground8498.naturalHeight,scale=Math.max(w/iw,h/ih),dw=iw*scale,dh=ih*scale;
 g.save();try{g.globalAlpha=1;g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(ubaBackground8498,(w-dw)/2,(h-dh)/2,dw,dh);}finally{g.restore();}
 return true;
}
function stars(){const map=ubaPreviousWorld?'4-4':state.map??world.mapId??world.id,theme=window.ggVisualTheme?.current()||'gold';if(!((state.map==='UBA'||ubaPreviousWorld)&&drawUbaBackground8498(ctx,W,H))){window.ggGraphics161.sky(ctx,W,H,map);if(theme==='gold'){drawSpace178(ctx,W,H,camera,world,map,spaceProfile178(theme,quality,techVolumeMode156(combatDetail143())));drawGoldStars();}else drawClassicStars();}ctx.globalAlpha=1;const corner=screen(0,0);ctx.strokeStyle='#647d994d';ctx.lineWidth=2;ctx.strokeRect(corner.x,corner.y,world.w,world.h);}
function poly(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.3;ctx.stroke();}}
// RC194: independently damped, visual-only drone orbit.
function floatingOrbit194(previous,x,y,heading,dt,stamp){
 if(!previous||![previous.x,previous.y,previous.a,previous.stamp].every(Number.isFinite)||stamp-previous.stamp>300||stamp<previous.stamp||Math.hypot(x-previous.x,y-previous.y)>180)return {x,y,a:heading,stamp};
 const step=Math.max(0,Math.min(.1,Number(dt)||0)),posAlpha=1-Math.exp(-step*30),angleAlpha=1-Math.exp(-step*22);
 let px=previous.x+(x-previous.x)*posAlpha,py=previous.y+(y-previous.y)*posAlpha;
 const lag=Math.hypot(px-x,py-y);if(lag>3){px=x+(px-x)*3/lag;py=y+(py-y)*3/lag;}
 const delta=Math.atan2(Math.sin(heading-previous.a),Math.cos(heading-previous.a));
 const remaining=Math.max(-.16,Math.min(.16,delta*(1-angleAlpha)));
 return {x:px,y:py,a:Math.atan2(Math.sin(heading-remaining),Math.cos(heading-remaining)),stamp};
}
let titanTexture;
function drawTitanTexture(){
 if(!titanTexture){titanTexture=new Image();titanTexture.src='/assets/titan-gold.png';}
 if(!titanTexture.complete||!titanTexture.naturalWidth)return false;
 const width=106,height=width*titanTexture.naturalHeight/titanTexture.naturalWidth;
 ctx.drawImage(titanTexture,-width/2,-height/2,width,height);
 return true;
}
let ownShipMessage;
const shipMessageLabels=new Map();
function updateShipMessages(t){
 const visible=new Set();
 if(joined&&!document.getElementById('hud').hidden){
  for(const pilot of state.players){
   if(pilot.deadUntil||(pilot.cloaked&&pilot.id!==meId))continue;
   const local=pilot.id===meId&&ownShipMessage?.until>t;
   const message=local?ownShipMessage:pilot.chatBubble;
   const entity=entities.get('p'+pilot.id);
   if(!entity||(!message?.text&&!shipStickers[message?.sticker])||(!local&&message.until<=(state.time||Date.now())))continue;
   const position=screen(entity.x,entity.y);
   const x=W/2+(position.x-W/2)*mapZoom,y=H/2+(position.y-H/2)*mapZoom;
   if(x<0||x>W||y<0||y>H)continue;
   visible.add(pilot.id);
   let label=shipMessageLabels.get(pilot.id);
   if(!label){
    label=document.createElement('div');
    Object.assign(label.style,{position:'fixed',zIndex:'23',pointerEvents:'none',
     transform:'translate(-50%,-100%)',maxWidth:'min(225px,85vw)',
     overflowWrap:'anywhere',padding:'4px 8px',border:'1px solid #d3ae68',
     borderRadius:'4px',color:'#ffe8b8',background:'#101a25ee',font:'600 13px/1.25 system-ui'});
    document.body.append(label);shipMessageLabels.set(pilot.id,label);
   }
   const sticker=shipStickers[message.sticker];
   if(sticker){
    if(label.dataset.sticker!==String(message.sticker)){
     label.replaceChildren(shipStickerArt(message.sticker,132));
     label.dataset.sticker=message.sticker;
    }
   }else if(label.dataset.sticker!==undefined||label.textContent!==message.text){
    delete label.dataset.sticker;
    label.textContent=message.text;
   }
   label.style.padding=sticker?'0':'4px 8px';
   label.style.borderWidth=sticker?'0':'1px';
   label.style.left=Math.max(52,Math.min(W-52,x))+'px';
   label.style.top=Math.max(40,y-54*mapZoom)+'px';
  }
 }
 for(const [id,label] of shipMessageLabels){
  if(!visible.has(id)){label.remove();shipMessageLabels.delete(id);}
 }
}
// GG_RC8495_KUCURBIUM_CLEAN: preserve the complete catalog silhouette and its upright orientation.
let kucurbium8494=null,kucurbiumLoading8494=false;
function drawKucurbium8494(c,name,angle=0){
 if(String(name||'').trim().toLowerCase()!=='boss kucurbium')return false;
 if(!kucurbium8494&&!kucurbiumLoading8494){
  kucurbiumLoading8494=true;const img=new Image();img.decoding='async';
  img.onload=()=>{try{
   const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const g=canvas.getContext('2d',{willReadFrequently:true});
   g.drawImage(img,0,0);const w=canvas.width,h=canvas.height,d=g.getImageData(0,0,w,h),p=d.data,bg=[p[0],p[1],p[2]];
   // The supplied preview is a convex, round hull. Keep all pixels between the exterior boundary of each row, including dark armor matching the background.
   const rows=[];let l=w,r=-1,t=h,b=-1;
   for(let y=0;y<h;y++){let left=w,right=-1,count=0;
    for(let x=0;x<w;x++){const j=(y*w+x)*4;if(Math.hypot(p[j]-bg[0],p[j+1]-bg[1],p[j+2]-bg[2])>18){left=Math.min(left,x);right=Math.max(right,x);count++;}}
    rows.push(count>=3?{left,right}:null);
   }
   for(let y=0;y<h;y++){const a=rows[y];if(a){l=Math.min(l,a.left);r=Math.max(r,a.right);t=Math.min(t,y);b=Math.max(b,y);}
    for(let x=0;x<w;x++){const j=(y*w+x)*4;if(!a||x<a.left||x>a.right)p[j+3]=0;else p[j+3]=255;}
   }
   if(r<l||b<t)throw Error('Empty texture');g.putImageData(d,0,0);kucurbium8494={canvas,x:l,y:t,w:r-l+1,h:b-t+1};
  }catch(error){console.warn('F0048:',error.message);}};
  img.onerror=()=>console.warn('F0048 texture unavailable');img.src='./retro/npc-f0048.jpg?v=8494';
 }
 if(!kucurbium8494)return false;const a=kucurbium8494,W=82,H=W*a.h/a.w;c.save();try{
  // The surrounding world renderer rotates the hull with travel heading; this radial bitmap is always displayed upright.
  if(Number.isFinite(angle))c.rotate(-angle);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(a.canvas,a.x,a.y,a.w,a.h,-W/2,-H/2,W,H);
 }finally{c.restore();}return true;
}
// GG_RC8499_VENOM_F0044: use the supplied 32 directional frames with original alpha.
const venomF0044Atlas=new Image();
venomF0044Atlas.decoding='async';
venomF0044Atlas.src='./retro/venom-f0044-atlas.png?v=8499';

// GG_RC115_CYBORG_ATLAS
const cyborgRC115Atlas = new Image();
cyborgRC115Atlas.decoding = 'async';
cyborgRC115Atlas.src = './retro/cyborg-rc115-atlas.png?v=115';


// GG_RC116_CYBORG_DESIGNS
const cyborgRC116Atlases = {};

for (const skin of ['lava','carbonite','blaze','black-gold']) {
    const image = new Image();
    image.decoding = 'async';
    image.src = './retro/cyborg-rc119-' + skin + '-atlas.png?v=119';
    cyborgRC116Atlases[skin] = image;
}

function drawCyborgRC116(c, ship, design, angle) {
    const id = String(ship || '').toLowerCase();
    const skin = String(design || '').toLowerCase();
    const key = (id + ' ' + skin).replace(/_/g,'-');

    if (!key.includes('cyborg')) return false;

    let selected = '';

    if (key.includes('lava')) selected = 'lava';
    else if (key.includes('carbonite')) selected = 'carbonite';
    else if (key.includes('blaze')) selected = 'blaze';
    else if (/black[- ]*(?:and[- ]*)?gold/.test(key)) {
        selected = 'black-gold';
    }

    const image = cyborgRC116Atlases[selected];

    if (!image || !image.complete ||
        image.naturalWidth !== 1536 ||
        image.naturalHeight !== 768) return false;

    const a = Number.isFinite(angle) ? angle : 0;
    const step = Math.PI / 16;
    const nearest = Math.round(a / step) * step;
    const index = ((-Math.round(a / step) + 8) % 32 + 32) % 32;
    const cell = 192;
    const display = 158;

    c.save();

    try {
        c.rotate(-nearest);
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = 'high';

        c.drawImage(
            image,
            index % 8 * cell,
            Math.floor(index / 8) * cell,
            cell, cell,
            -display / 2, -display / 2,
            display, display
        );
    } finally {
        c.restore();
    }

    return true;
}

function drawCyborgRC115(c, ship, design, angle) {
    const id = String(ship || '').toLowerCase();
    const skin = String(design || '').toLowerCase();

    if (!(id === 'cyborg' ||
          (id === 'goliath' && skin === 'cyborg'))) return false;

    if (!cyborgRC115Atlas.complete ||
        cyborgRC115Atlas.naturalWidth !== 1536 ||
        cyborgRC115Atlas.naturalHeight !== 768) return false;

    const a = Number.isFinite(angle) ? angle : 0;
    const step = Math.PI / 16;
    const nearest = Math.round(a / step) * step;
    const index = ((-Math.round(a / step) + 8) % 32 + 32) % 32;
    const cell = 192;
    const display = 158;

    c.save();
    try {
        c.rotate(-nearest);
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = 'high';

        c.drawImage(
            cyborgRC115Atlas,
            index % 8 * cell,
            Math.floor(index / 8) * cell,
            cell, cell,
            -display / 2, -display / 2,
            display, display
        );
    } finally {
        c.restore();
    }
    return true;
}

function drawVenom8499(c,ship,design,angle){
 if(window.ggVisualTheme?.current()!=='classic')return false;
 const id=String(ship||'').toLowerCase(),skin=String(design||'').toLowerCase();
 if(!(id==='goliath'&&skin==='venom'||id==='venom'))return false;
 if(!venomF0044Atlas.complete||venomF0044Atlas.naturalWidth!==1536||venomF0044Atlas.naturalHeight!==768)return false;
 const a=Number.isFinite(angle)?angle:0,step=Math.PI/16,index=((Math.round(a/step)+16)%32+32)%32,cell=192,display=112;
 // The world renderer has already rotated by a. Choose the original frame and apply only the residual angle.
 const nearest=Math.round(a/step)*step;
 c.save();try{c.rotate(-nearest);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(venomF0044Atlas,index%8*cell,Math.floor(index/8)*cell,cell,cell,-display/2,-display/2,display,display);}finally{c.restore();}
 return true;
}
// GG_RC8500_TEXTURES: use supplied, original images and directional frames.
const textures8500=Object.fromEntries(["f0034","f0036","f0038","f0040","f0042","f0051","f0949","f6472","f6597","f7072","f7016","f7017"].map(id=>{const img=new Image();img.decoding='async';img.src='./retro/rc8500/'+id+'.png?v=1245';return [id,img];}));
const shipTextures8500={"champion-usa":"f0034","solace":"f0036","diminisher":"f0038","spectrum":"f0040","sentinel":"f0042","goal":"f0051"};
function ready8500(img){return img?.complete&&img.naturalWidth>0&&img.naturalHeight>0;}
function bitmap8500(g,id,x,y,size,angle=0){const a=textures8500[id];if(!ready8500(a))return false;const f=size/Math.max(a.naturalWidth,a.naturalHeight),w=a.naturalWidth*f,h=a.naturalHeight*f;g.save();try{g.translate(x,y);g.rotate(angle);g.imageSmoothingEnabled=true;g.drawImage(a,-w/2,-h/2,w,h);}finally{g.restore();}return true;}

// GG_RC122_CHAMPION_SURGEON

const gg122Cache=new Map();

const gg122Surgeon={
 'surgeon':'surgeon.png',
 'surgeon-cicada':'surgeon-cicada.png',
 'surgeon-locust':'surgeon-locust.png'
};

const gg122Colors={"": ["#d3a24b", "#fff2bd", "#d3a24b"], "albania": ["#ff253c", "#636a76", "#ff253c"], "austria": ["#f03a46", "#ffffff", "#f03a46"], "belgium": ["#5a626d", "#ffdc26", "#ed3040"], "croatia": ["#ed3040", "#ffffff", "#2867ee"], "czechia": ["#ffffff", "#ed3040", "#2867ee"], "england": ["#ffffff", "#ed3040", "#ffffff"], "france": ["#2867ee", "#ffffff", "#ed3040"], "germany": ["#626974", "#ed3040", "#ffcf29"], "hungary": ["#ed3040", "#ffffff", "#37b96b"], "iceland": ["#2867ee", "#ffffff", "#ed3040"], "ireland": ["#2ed56b", "#ffffff", "#ff922e"], "italy": ["#2ed56b", "#ffffff", "#ed3040"], "northern-ireland": ["#ffffff", "#ed3040", "#ffffff"], "poland": ["#ffffff", "#ed3040", "#ed3040"], "portugal": ["#2ed56b", "#ffcf29", "#ed3040"], "romania": ["#2867ee", "#ffcf29", "#ed3040"], "russia": ["#ffffff", "#2867ee", "#ed3040"], "slovakia": ["#ffffff", "#2867ee", "#ed3040"], "spain": ["#ed3040", "#ffcf29", "#ed3040"], "sweden": ["#2867ee", "#ffcf29", "#2867ee"], "switzerland": ["#ed3040", "#ffffff", "#ed3040"], "turkey": ["#ed3040", "#ffffff", "#ed3040"], "ukraine": ["#2867ee", "#ffcf29", "#2867ee"], "usa": ["#2867ee", "#ffffff", "#ed3040"], "wales": ["#ffffff", "#ed3040", "#2ed56b"], "chile": ["#2867ee", "#ffffff", "#ed3040"], "argentina": ["#6ac7ff", "#ffffff", "#6ac7ff"], "brazil": ["#2ed56b", "#ffcf29", "#2867ee"], "mexico": ["#2ed56b", "#ffffff", "#ed3040"]};
// GG_RC1221_ORIGINAL_PALETTES

function gg122Load(url){

 let im=gg122Cache.get(url);

 if(!im){
  im=new Image();
  im.src=url+'?v=122';
  gg122Cache.set(url,im);
 }

 return im;
}


// GG_RC1222_CHAMPION_PAINT

function gg1222PaintReference(design){

 const key='paint-reference:'+design;

 if(gg122Cache.has(key))
  return gg122Cache.get(key);

 const im=gg122Load(
  './assets/champion-20-rc8475/'+design+'.png'
 );

 if(!ready8500(im))return null;

 const cv=document.createElement('canvas');
 cv.width=im.naturalWidth;
 cv.height=im.naturalHeight;

 const c=cv.getContext('2d');
 c.drawImage(im,0,0);

 const p=c.getImageData(0,0,cv.width,cv.height);
 const d=p.data;

 let left=cv.width,right=-1;
 let top=cv.height,bottom=-1;

 for(let y=0;y<cv.height;y++){
  for(let x=0;x<cv.width;x++){
   if(d[(y*cv.width+x)*4+3]>32){
    left=Math.min(left,x);
    right=Math.max(right,x);
    top=Math.min(top,y);
    bottom=Math.max(bottom,y);
   }
  }
 }

 if(right<left||bottom<top)return null;

 const result={
  data:d,width:cv.width,height:cv.height,
  left,top,right,bottom
 };

 gg122Cache.set(key,result);

 return result;
}

function gg122Atlas(design){

 const key='atlas1222:'+design;

 if(gg122Cache.has(key))
  return gg122Cache.get(key);

 const base=textures8500.f0034;

 if(!ready8500(base)||
    base.naturalWidth!==1536||
    base.naturalHeight!==768)return null;

 const ref=gg1222PaintReference(design);

 if(!ref)return null;

 const cv=document.createElement('canvas');
 cv.width=1536;
 cv.height=768;

 const c=cv.getContext('2d');
 c.drawImage(base,0,0);

 const pixels=c.getImageData(0,0,1536,768);
 const d=pixels.data;

 const cell=192;

 for(let frame=0;frame<32;frame++){

  const ox=(frame%8)*cell;
  const oy=Math.floor(frame/8)*cell;

  const angle=(frame-16)*Math.PI/16;
  const cs=Math.cos(angle);
  const sn=Math.sin(angle);

  let minX=Infinity,maxX=-Infinity;
  let minY=Infinity,maxY=-Infinity;

  for(let y=0;y<cell;y++){
   for(let x=0;x<cell;x++){

    const i=((oy+y)*1536+ox+x)*4;

    if(d[i+3]<32)continue;

    const dx=x-96,dy=y-96;
    const u=dx*cs+dy*sn;
    const v=-dx*sn+dy*cs;

    minX=Math.min(minX,u);
    maxX=Math.max(maxX,u);
    minY=Math.min(minY,v);
    maxY=Math.max(maxY,v);
   }
  }

  if(maxX<=minX||maxY<=minY)continue;

  for(let y=0;y<cell;y++){
   for(let x=0;x<cell;x++){

    const i=((oy+y)*1536+ox+x)*4;

    if(d[i+3]===0)continue;

    const dx=x-96,dy=y-96;

    const u=(dx*cs+dy*sn-minX)/(maxX-minX);
    const v=(-dx*sn+dy*cs-minY)/(maxY-minY);

    const sx=Math.max(ref.left,Math.min(
     ref.right,
     Math.round(ref.left+u*(ref.right-ref.left))
    ));

    const sy=Math.max(ref.top,Math.min(
     ref.bottom,
     Math.round(ref.top+v*(ref.bottom-ref.top))
    ));

    let j=(sy*ref.width+sx)*4;

    // Find nearby painted surface if reference is transparent.
    if(ref.data[j+3]<32){

     let found=false;

     for(let radius=1;radius<=12&&!found;radius++){

      for(let a=0;a<8;a++){

       const xx=Math.max(ref.left,Math.min(
        ref.right,
        Math.round(sx+Math.cos(a*Math.PI/4)*radius)
       ));

       const yy=Math.max(ref.top,Math.min(
        ref.bottom,
        Math.round(sy+Math.sin(a*Math.PI/4)*radius)
       ));

       const k=(yy*ref.width+xx)*4;

       if(ref.data[k+3]>100){
        j=k;
        found=true;
        break;
       }
      }
     }

     if(!found){

      // Neutral metal instead of leftover USA paint.
      const gray=.299*d[i]+.587*d[i+1]+.114*d[i+2];

      d[i]=gray;
      d[i+1]=gray;
      d[i+2]=gray;

      continue;
     }
    }

    const originalLight=
     (.299*d[i]+.587*d[i+1]+.114*d[i+2])/255;

    const light=.65+.45*originalLight;

    for(let k=0;k<3;k++){

     d[i+k]=Math.min(
      255,
      ref.data[j+k]*light
     );
    }
   }
  }
 }

 c.putImageData(pixels,0,0);

 gg122Cache.set(key,cv);

 return cv;
}


function gg122DrawSurgeon(g,design){

 const im=gg122Load(
  './assets/special-rc8458/'+gg122Surgeon[design]
 );

 if(!ready8500(im))return false;

 const key='surgeon:'+design;
 let cv=gg122Cache.get(key);

 if(!cv){

  const src=document.createElement('canvas');
  src.width=im.naturalWidth;
  src.height=im.naturalHeight;

  const sc=src.getContext('2d');
  sc.drawImage(im,0,0);

  const p=sc.getImageData(
   0,0,src.width,src.height
  ).data;

  let l=src.width,r=-1,t=src.height,b=-1;

  for(let y=0;y<src.height;y++)
   for(let x=0;x<src.width;x++)
    if(p[(y*src.width+x)*4+3]>24){
     l=Math.min(l,x);
     r=Math.max(r,x);
     t=Math.min(t,y);
     b=Math.max(b,y);
    }

  if(r<l||b<t)return false;

  cv=document.createElement('canvas');
  cv.width=r-l+1;
  cv.height=b-t+1;

  cv.getContext('2d').drawImage(
   src,l,t,cv.width,cv.height,
   0,0,cv.width,cv.height
  );

  gg122Cache.set(key,cv);
 }

 const scale=112/Math.max(cv.width,cv.height);
 const w=cv.width*scale,h=cv.height*scale;

 g.save();

 try{
  g.rotate(Math.PI/2);
  g.imageSmoothingEnabled=true;
  g.drawImage(cv,-w/2,-h/2,w,h);
 }finally{g.restore();}

 return true;
}

function gg122Ship(g,ship,design,angle){

 if(!true)return false;

 if(String(ship).toLowerCase()!=='goliath')
  return false;

 const id=String(design||'').toLowerCase().trim();

 if(id.includes('2.0')||id==='champion-usa')
  return false;

 if(Object.hasOwn(gg122Surgeon,id))
  return gg122DrawSurgeon(g,id);

 if(!/^champion(?:-|$)/.test(id))
  return false;

 const atlas=gg122Atlas(id);

 if(!atlas)return false;

 const a=Number.isFinite(angle)?angle:0;
 const step=Math.PI/16;
 const nearest=Math.round(a/step);
 const idx=((nearest+16)%32+32)%32;

 g.save();

 try{
  g.rotate(-nearest*step);
  g.imageSmoothingEnabled=true;
  g.drawImage(
   atlas,
   idx%8*192,
   Math.floor(idx/8)*192,
   192,192,
   -56,-56,112,112
  );
 }finally{g.restore();}

 return true;
}

function ship8500(g,ship,design,angle){
 if(gg122Ship(g,ship,design,angle))return true;

 if(window.ggVisualTheme?.current()!=='classic'||String(ship).toLowerCase()!=='goliath')return false;
 const img=textures8500[shipTextures8500[String(design||'').toLowerCase()]];
 if(!ready8500(img)||img.naturalWidth!==1536||img.naturalHeight!==768)return false;
 const a=Number.isFinite(angle)?angle:0,step=Math.PI/16,nearest=Math.round(a/step),idx=((nearest+16)%32+32)%32;
 g.save();try{g.rotate(-nearest*step);g.imageSmoothingEnabled=true;g.drawImage(img,idx%8*192,Math.floor(idx/8)*192,192,192,-56,-56,112,112);}finally{g.restore();}return true;
}
function petCode8500(level,design){return ['frost','inferno'].includes(String(design).toLowerCase())?null:Number(level)>=19?'f7016':'f7017';}
function petPortrait8500(level,design){const id=petCode8500(level,design);return id?'./retro/rc8500/'+id+'.png?v=1245':null;}
// GG_RC8501_PET_ORIENTATION: mirror the supplied left-facing side view instead of rotating it upside-down.

// GG_RC1243_PET_ORIGINAL_RESTORED


// GG_RC1247_PET_ORIENTATION
function petArt8500(g,level,design,size,angle=0){
 const id=petCode8500(level,design);
 if(!id||!ready8500(textures8500[id]))return false;

 const a=Math.atan2(Math.sin(angle),Math.cos(angle));
 const right=Math.cos(a)>=0;

 const tilt=right?a:
  (a>=0?a-Math.PI:a+Math.PI);

 g.save();

 try{
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='high';

  g.rotate(-a);
  g.rotate(tilt);

  if(right)g.scale(-1,1);

  return bitmap8500(g,id,0,0,size,0);

 }finally{
  g.restore();
 }
}

function rocket8500(g,l,t,projectiles){
 if(l.kind!=='rocket'||l.ammo!=='R-IC3'||!ready8500(textures8500.f0949)||!projectiles?.sample)return false;
 const s=projectiles.sample(l,t);if(!s||s.impact!=null)return true;
 if(!s.head||!Number.isFinite(s.head.x)||!Number.isFinite(s.head.y))return false;
 const q=screen(s.head.x,s.head.y);if(intersectsViewport(q,45))bitmap8500(g,'f0949',q.x,q.y,34,Number.isFinite(s.angle)?s.angle:Math.atan2(l.ty-l.y,l.tx-l.x));
 return true;
}
const iceHits8500=new Map();

const combatStatusesRC06=new Map();
const effectCodesRC06=new Set([
    'R-IC3','PLD-8','DCR-250',
    'ACM-01','DDM-01','SABM-01','SLM-01','EMPM-01'
]);
const timedEffectsRC06=new Set([
    'R-IC3','PLD-8','DCR-250','SLM-01'
]);


const mineVisualsRC068=new Map();
const mineFramesRC068=new Map();
const mineCountsRC068={
 'ACM-01':10,'DDM-01':1,'SABM-01':9,
 'EMPM-01':10,'SLM-01':8
};

function loadMineEffectsRC068(){
 for(const [code,count] of Object.entries(mineCountsRC068)){
  if(mineFramesRC068.has(code))continue;
  const frames=[];
  for(let i=1;i<=count;i++){
   const img=new Image();
   img.decoding='async';
   img.src='./assets/mine-effects-rc068/'+code+'/'+String(i).padStart(3,'0')+'.webp';
   frames.push(img);
  }
  mineFramesRC068.set(code,frames);
 }
}

function drawMineEffectsRC068(c,o,npc,x,y){
 if(window.ggVisualTheme?.current()!=='classic')return;
 const key=(npc?'n':'p')+o.id;
 const effects=mineVisualsRC068.get(key);
 if(!effects)return;
 const now=performance.now();

 for(const [code,e] of effects){
  const age=now-e.start;
  if(age>=e.duration){
   effects.delete(code);
   continue;
  }

  const frames=mineFramesRC068.get(code);
  if(!frames?.length)continue;

  const progress=age/e.duration;
  const index=code==='SLM-01'
   ?Math.floor(age*12/1000)%frames.length
   :Math.min(frames.length-1,Math.floor(progress*frames.length));

  const img=frames[index];
  if(!img?.complete||!img.naturalWidth)continue;

  const size=code==='DDM-01'?65+progress*125:
             code==='ACM-01'?145:105;

  const scale=size/Math.max(img.naturalWidth,img.naturalHeight);
  const w=img.naturalWidth*scale;
  const h=img.naturalHeight*scale;

  c.save();
  c.globalAlpha=code==='SLM-01'?.85:Math.min(1,(1-progress)*3);
  c.drawImage(img,x-w/2,y-h/2,w,h);
  c.restore();
 }
 if(!effects.size)mineVisualsRC068.delete(key);
}

window.addEventListener('gg:visualTheme',()=>{
 if(window.ggVisualTheme?.current()==='classic')
  loadMineEffectsRC068();
 else mineVisualsRC068.clear();
});

setInterval(()=>{
 const now=performance.now();
 for(const [key,effects] of mineVisualsRC068){
  for(const [code,e] of effects){
   if(now-e.start>=e.duration)effects.delete(code);
  }
  if(!effects.size)mineVisualsRC068.delete(key);
 }
},2000);

socket.on('gg:combatEffectRC04',e=>{
    if(!joined||!e||!e.id)return;
    const key=(e.player?'p':'n')+e.id;

    if(e.code==='CLEAR'){
        mineVisualsRC068.get(key)?.delete('SLM-01');
    }

    if(e.ok&&Object.prototype.hasOwnProperty.call(mineCountsRC068,e.code)&&
       window.ggVisualTheme?.current()==='classic'){
        loadMineEffectsRC068();

        if(!mineVisualsRC068.has(key))
            mineVisualsRC068.set(key,new Map());

        mineVisualsRC068.get(key).set(e.code,{
            start:performance.now(),
            duration:e.code==='SLM-01'
                ?Math.max(0,Number(e.remaining)||0)
                :1000
        });
    }



    if(e.code==='CLEAR'){
        const old=combatStatusesRC06.get(key);
        if(old){
            for(const code of timedEffectsRC06)old.delete(code);
            if(!old.size)combatStatusesRC06.delete(key);
        }
        return;
    }

    if(!effectCodesRC06.has(e.code))return;

    let effects=combatStatusesRC06.get(key);
    if(!effects){
        effects=new Map();
        combatStatusesRC06.set(key,effects);
    }

    const now=performance.now();
    for(const [code,status] of effects){
        if(status.until<=now)effects.delete(code);
    }

    effects.set(e.code,{
        ok:e.ok===true,
        until:now+Math.max(0,Number(e.remaining)||0)
    });

    while(combatStatusesRC06.size>512){
        combatStatusesRC06.delete(
            combatStatusesRC06.keys().next().value
        );
    }
});

function drawStatusRC04(c,o,npc,x,y){
    if(o.cloaked&&o.id!==meId)return;
    const key=(npc?'n':'p')+o.id;
    const effects=combatStatusesRC06.get(key);
    if(!effects)return;

    const now=performance.now();
    const labels=[];

    for(const [code,e] of effects){
        const seconds=Math.ceil((e.until-now)/1000);
        if(seconds<=0){
            effects.delete(code);
            continue;
        }
        labels.push({
            text:code+' '+(!e.ok?'FALLO':
                timedEffectsRC06.has(code)?seconds+'s':'IMPACTO'),
            color:e.ok?'#55ff88':'#ff5058'
        });
    }

    if(!effects.size)combatStatusesRC06.delete(key);
    if(!labels.length)return;

    c.save();
    c.font='800 11px system-ui';
    c.textAlign='left';
    c.textBaseline='middle';
    c.lineWidth=3;
    c.strokeStyle='#071019';

    const widths=labels.map(e=>c.measureText(e.text).width);
    const total=widths.reduce((a,b)=>a+b,0)+(labels.length-1)*8;
    let left=x-total/2;

    labels.forEach((e,i)=>{
        c.fillStyle=e.color;
        c.strokeText(e.text,left,y);
        c.fillText(e.text,left,y);
        left+=widths[i]+8;
    });

    c.restore();
}

socket.on('gg8500:freeze',e=>{if(!joined||!e||e.map!==null&&e.map!==state.map||!e.id)return;const key=(e.player?'p':'n')+e.id;if(!e.until){iceHits8500.delete(key);return;}iceHits8500.set(key,{until:e.until,born:performance.now()});while(iceHits8500.size>128)iceHits8500.delete(iceHits8500.keys().next().value);});
function drawIcy8500(t){const now=Date.now();for(const [key,e] of iceHits8500){const v=entities.get(key);if(e.until<=now||!v||v.data.deadUntil){iceHits8500.delete(key);continue;}if(v.data.cloaked&&v.data.id!==meId||t-e.born<180)continue;const q=screen(v.x,v.y);if(intersectsViewport(q,115)){ctx.save();try{ctx.globalAlpha=.82;bitmap8500(ctx,'f6472',q.x,q.y,v.data.type==='boss'?185:132);}finally{ctx.restore();}}}}
function repairRobot8500(v,t){const q=screen(v.x,v.y),a=t*.0019;bitmap8500(ctx,'f6597',q.x+Math.cos(a)*58,q.y+Math.sin(a)*43,40,a+Math.PI/2);}
function ship(v,isMe,npc,dt=0){
 const o=v.data,p=screen(v.x,v.y),titan=npc&&o.type==='boss'&&String(o.name).endsWith('TITAN'),padding=titan?210:!npc&&o.formation==='drill'?240:160;if(p.x<-padding||p.y<-padding||p.x>W+padding||p.y>H+padding||o.deadUntil)return;
 const boss=o.type==='boss',tank=o.ship==='tank',size=titan?2.2:boss?1.7:tank?1.2:1,graphics=window.ggGraphics161;
 const visual=npc?graphics.npcStyle(o.name,o.type):(window.ggPlayerStyleRC104||((g,sh,d,m)=>g.playerStyle(sh,d,m)))(graphics,o.ship,o.design,isMe);
 const targetOffsets=npc?[]:graphics.formationOffsets(o.droneCount,o.formation,visual.kind),offsets=npc?[]:(v.droneOffsets=(!o.formation||o.formation==='normal')?targetOffsets:(window.ggCompanions237?.formation(v.droneOffsets,targetOffsets,dt)||targetOffsets)),layout=graphics.cachedLabelLayout(v.labelLayoutCache||(v.labelLayoutCache={}),o,visual,npc,size,targetOffsets);
 ctx.save();if(isMe&&o.cloaked)ctx.globalAlpha*=.42;ctx.translate(p.x,p.y);ctx.scale(size,size);ctx.rotate(v.a);
 if(!npc){
  const bank=Math.max(-.16,Math.min(.16,(v.turnRate187||0)*.009));
  ctx.transform(1,bank,0,1-Math.abs(bank)*.7,0,0);
 }
 if(!npc){const thruster=window.ggThruster143,now=performance.now(),glow=qualityProfiles[quality].glow*(isMe?1:Math.min(1,combatDetail143())),premium=window.ggVisualTheme?.current()!=='classic'&&graphics.goliathTextureUrl201?.(visual.kind);if(!premium||!thruster?.drawPremium?.(ctx,o.design||'base',v.thrustPower||0,now,glow))thruster?.draw(ctx,o.ship==='vengeance'&&o.design==='Lightning'?(o.abilities?.afterburner?.until>Date.now()?'lightning-boost':'lightning'):graphics.vengeanceTextureUrl233?.(visual.kind)?'vengeance-hd233':o.ship==='nostromo-20'?'nostromo':o.ship,v.thrustPower||0,now,glow);}if(npc&&drawKucurbium8494(ctx,o.name,v.a)){}else if(!npc&&drawCyborgRC116(ctx,o.ship,o.design,v.a)){}else if(!npc&&drawCyborgRC115(ctx,o.ship,o.design,v.a)){}else if(!npc&&drawVenom8499(ctx,o.ship,o.design,v.a)){}else if(!npc&&ship8500(ctx,o.ship,o.design,v.a)){}else if(!npc&&window.ggSpecial8458?.draw(ctx,o.ship,o.design)){}else if(!npc&&window.ggVisualTheme?.current()==='classic'){graphics.drawRetroPlayer(ctx,o.ship,o.design,isMe,v.a);}else if(window.ggVisualTheme?.current()==='classic'&&window.ggClassicPack&&(()=>{const key=npc?'npc:'+String(o.name||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').replace(/^ubber-/,'uber-'):'sprite:classic-ship-'+String(o.ship||'');const design=!npc&&o.design&&o.design!=='base'?key+':'+o.design:null;const opts={angle:v.a,rotated:true,time:performance.now()};return (design&&window.ggClassicPack.draw(ctx,design,opts))||window.ggClassicPack.draw(ctx,key,opts);})()){}else if(titan&&drawTitanTexture()){}else if(npc&&graphics.drawNpc220?.(ctx,o.name,o.type)){}else if(window.ggVisualTheme?.current()==='classic'&&window.ggClassicPack){const key=npc?'npc:'+String(o.name||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'-'):undefined;graphics.draw(ctx,visual.kind,visual.color,v.a,key);}else if(visual.kind==='ship-leonov'||visual.kind==='classic-ship-goliath'||visual.kind==='ship-nostromo'||visual.kind==='ship-nostromo-graphite'||visual.kind==='ship-nostromo-scarlet'||visual.kind==='ship-goliath-basic188'||visual.kind.startsWith('ship-goliath-premium201:'))graphics.draw(ctx,visual.kind,visual.color,v.a);else graphics.draw(ctx,visual.kind,visual.color);
 ctx.restore();if(!npc){const stamp=performance.now();if(offsets.length){const orbit=v.floatingOrbit194=/* GG RC84.9.1 centered normal */((!o.formation||o.formation==='normal')?{x:v.x,y:v.y,a:v.a,stamp}:floatingOrbit194(v.floatingOrbit194,v.x,v.y,v.a,dt,stamp));ctx.save();if(isMe&&o.cloaked)ctx.globalAlpha*=.42;ctx.translate(p.x+orbit.x-v.x,p.y+orbit.y-v.y);ctx.scale(size,size);ctx.rotate(orbit.a);drawFormation(o,offsets,orbit.a,stamp);ctx.restore();}else v.floatingOrbit194=null;}if(!npc){const now=Date.now(),stamp=performance.now();instantShield143(o,p,layout.ring,stamp);const mobileRemoteRC065=
 document.documentElement.dataset.ggDevice==='mobile'&&!isMe;
 const detail=mobileRemoteRC065?0:
 quality==='low'?0:Math.min(combatDetail143(),state.players.length>24?.4:1);const activeTech=['battle-repair','energy-leech','precision-targeter'].filter(code=>Number(o.technologies?.[code]?.until)>now),mode=mobileRemoteRC065?0:techVolumeMode156(detail);for(const code of activeTech){

 // GG_RC1175_PRIORITY
 if(true){

  const size1175=Math.max(80,layout.ring*3.5);

  if(code==='energy-leech'&&
   gg1175Leech(ctx,p.x,p.y,size1175,stamp))
   continue;

  if(code==='precision-targeter'&&
   gg1175Precision(ctx,p.x,p.y,size1175,stamp))
   continue;
 }


 // GG_RC1174_MAIN_RENDER
 if(true){
  const tex1174={
   'energy-leech':'leech_cloud',
   'battle-repair':'aegis-repair-cross_glow_256',
   'precision-targeter':'mark_target'
  }[code];

  if(tex1174){
   const leech1174=code==='energy-leech';
   const pulse1174=1+Math.sin(stamp*.003)*.08;
   const size1174=Math.max(75,layout.ring*3.2);

   if(gg1174Draw(
    ctx,tex1174,p.x,p.y,
    size1174*pulse1174,
    leech1174?.38:.72,
    stamp*.0003
   ))continue;
  }
 }


 // GG_RC1173_MAIN_RENDER
 const textureRC1173={
  'energy-leech':'leech_cloud',
  'battle-repair':'aegis-repair-cross_glow_256',
  'precision-targeter':'mark_target'
 }[code];

 if(textureRC1173){
  const size=Math.max(100,layout.ring*4);
  const pulse=1+Math.sin(stamp*.004)*.12;

  if(gg117Draw(
   ctx,textureRC1173,p.x,p.y,
   size*pulse,1,stamp*.0005
  ))continue;
 }
if(code==='energy-leech'&&drawRetroEffect82(ctx,'impact:energy-leech:rc82',p.x,p.y,Math.max(72,layout.ring*3.2),stamp,0,.82))continue;if(mode===2&&volume156.draw(ctx,code,p.x,p.y,Math.max(25,layout.ring*1.85),stamp,mode,techOpacity160(activeTech.length))){detail163(ctx,p,layout.ring+10,stamp,code,fxLevel163(mode,detail),.85/Math.sqrt(activeTech.length));continue;}if(mode!==2)volume156.draw(ctx,code,p.x,p.y,Math.max(25,layout.ring*1.85),stamp,mode,.92);techAura153(ctx,p,layout.ring,stamp,code,detail);if(detail>.35&&mode!==0)detail163(ctx,p,layout.ring+7,stamp,code,fxLevel163(mode,detail),.46/Math.sqrt(activeTech.length));}}
 if(!isMe&&selected===o.id){ctx.strokeStyle='#ff725e';ctx.lineWidth=1.5;ctx.setLineDash([6,4]);ctx.beginPath();ctx.arc(p.x,p.y,layout.ring,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}
 // RC195: no persistent self-selection ring; target and protection indicators remain.
 const simplified=mapZoom<.83&&!isMe&&selected!==o.id;
 const showVitals=!(simplified&&npc&&!boss);
 const hud=npc?layout:graphics.pilotHudLayout206(visual,size),top=p.y-hud.top,bw=hud.width,classic=window.ggVisualTheme?.current()==='classic';ctx.save();if(showVitals){if(classic&&window.ggClassicHud){window.ggClassicHud.vitals(ctx,p.x,top,bw,graphics.safeRatio(o.hp,o.maxHp),graphics.safeRatio(o.shield,o.maxShield));}else{ctx.fillStyle='#101a28';ctx.fillRect(p.x-bw/2,top,bw,4);ctx.fillRect(p.x-bw/2,top+6,bw,4);
 ctx.fillStyle='#63e6a2';ctx.fillRect(p.x-bw/2,top,bw*graphics.safeRatio(o.hp,o.maxHp),4);
 ctx.fillStyle='#57aaff';ctx.fillRect(p.x-bw/2,top+6,bw*graphics.safeRatio(o.shield,o.maxShield),4);}}
 if(!npc&&!simplified)graphics.vantHud205?.(ctx,o,p.x,top-24);
 ctx.textAlign='center';ctx.font=(boss?'800 13px':'700 11px')+' system-ui';ctx.fillStyle=window.ggVisualTheme?.current()==='classic'?(npc?'#ff6d6a':'#f3f4f5'):(npc?'#ff9b89':isMe?'#ddfff0':'#badbff');ctx.strokeStyle='#060a12';ctx.lineWidth=3;ctx.lineJoin='round';
 const own=state.players.find(p=>p.id===meId);
 if(!npc&&!isMe&&state.map==='UBA')ctx.fillStyle=ubaEnemy(o.id)?'#ff5058':'#6bbcff';else if(!npc&&!isMe&&own?.company&&o.company&&own.company!==o.company)ctx.fillStyle='#ff5058';
 drawMineEffectsRC068(ctx,o,npc,p.x,p.y);
 drawStatusRC04(ctx,o,npc,p.x,p.y+(npc?layout.name:hud.name)-13);
 const name=(o.clanTag?'['+o.clanTag+'] ':'')+o.name;
 if(npc){const nameY=p.y+layout.name;if(!globalThis.ggText281?.draw(ctx,name,p.x,nameY,DPR)){ctx.strokeText(name,p.x,nameY);ctx.fillText(name,p.x,nameY);}}
 else{
  const nameY=p.y+hud.name,rank=window.ggRankVisual,badge=rank?.badge?.(o.rank),marks=rank?.gateMarks?.(o.gateRings,o.gateEmblem,!!o.godAllowed&&!!o.gateEmblem),textWidth=graphics.nameWidth(ctx,v.nameMetrics||(v.nameMetrics={}),name),company=rank?.companyBadge?.(o.company),rankWidth=badge||(classic&&Number(o.rank)>=1&&Number(o.rank)<=23)?22:0,companyWidth=company?19:0,left=p.x-(textWidth+rankWidth+companyWidth)/2,nameX=left+rankWidth+textWidth/2;
  if(rankWidth){if(!window.ggRetro845?.drawRank(ctx,rank,badge,o.rank,left,nameY-13,performance.now())&&badge){if(typeof rank?.drawBadge==='function')rank.drawBadge(ctx,badge,o.rank,left,nameY-13,performance.now());else ctx.drawImage(badge,left,nameY-13,18,18);}if(marks)rank?.drawGateMarks?.(ctx,marks,left+9,nameY);}
  const teammate=!isMe&&groupState?.group?.members?.some(member=>(member.id??member)===o.id);
  if(teammate){
   ctx.save();
   ctx.textAlign='left';
   const start=nameX-textWidth/2;
   const prefix=o.clanTag?'['+o.clanTag+'] ':'';
   if(prefix){ctx.strokeText(prefix,start,nameY);ctx.fillText(prefix,start,nameY);}
   const pilotX=start+(prefix?ctx.measureText(prefix).width:0);
   ctx.fillStyle='#ffdf45';
   ctx.strokeText(o.name,pilotX,nameY);
   ctx.fillText(o.name,pilotX,nameY);
   ctx.restore();
  }else if(!globalThis.ggText281?.draw(ctx,name,nameX,nameY,DPR)){ctx.strokeText(name,nameX,nameY);ctx.fillText(name,nameX,nameY);}
  if(company)ctx.drawImage(company,nameX+textWidth/2+4,nameY-11,14,14);
  
 // GG_LEGENDARY_TITLE_FX
 if(o.title&&!simplified){

  const titleName=String(o.title)
   .replace(/^<|>$/g,'');

  const legendaryColors={"SUPREMACIA CYBORG":"#ffcc33","EVOLUCION OSCURA":"#ff4545","DOMINIO ABSOLUTO":"#b388ff","PODER INFINITO":"#00d9ff","CONQUISTADOR GALACTICO":"#40ff90","EVOLUCION SUPREMA":"#ff8800","EXTERMINADOR":"#ff3366","PESADILLA GALACTICA":"#b966ff","DEPREDADOR SUPREMO":"#ff5555","GUARDIAN ETERNO":"#00ffff","DIOS DE LA GUERRA":"#ff3333","EMPERADOR GOLD":"#ffd700","PRIMERA SANGRE":"#ff7755","CAZADOR DE ALMAS":"#cf66ff","SENOR DE LA GUERRA":"#ff9944","LEYENDA INVENCIBLE":"#00ddff","REY DEL UNIVERSO":"#ffdd55","DOMINACION ABSOLUTA":"#ffffff"};

  const founder=titleName==='FUNDADOR GOLD GAMING';
  const legendary=Object.hasOwn(
   legendaryColors,titleName
  );

  const t=performance.now()/1000;
  const pulse=(Math.sin(t*3)+1)/2;

  ctx.save();

  ctx.font=founder
   ?'bold 13px system-ui'
   :legendary
    ?'bold 11px system-ui'
    :'bold 10px system-ui';

  const title='<'+titleName+'>';

  ctx.lineWidth=3;
  ctx.strokeStyle='rgba(0,0,0,0.95)';

  if(founder){

   const width=ctx.measureText(title).width;

   const gradient=ctx.createLinearGradient(
    p.x-width/2,0,p.x+width/2,0
   );

   gradient.addColorStop(0,'#c68b18');
   gradient.addColorStop(0.35,'#ffdb55');
   gradient.addColorStop(0.5,'#fff8c7');
   gradient.addColorStop(0.65,'#ffdb55');
   gradient.addColorStop(1,'#c68b18');

   ctx.fillStyle=gradient;
   ctx.shadowColor='#ffd700';
   ctx.shadowBlur=6+pulse*7;

  }else if(legendary){

   ctx.fillStyle=legendaryColors[titleName];
   ctx.shadowColor=ctx.fillStyle;
   ctx.shadowBlur=3+pulse*5;

  }else{

   ctx.fillStyle='#ff7167';

  }

  // GG_LEGENDS_LAYOUT_V23
  const titlePositionV23=p.y+hud.name-24;
  ctx.strokeText(title,p.x,titlePositionV23);
  ctx.fillText(title,p.x,titlePositionV23);

  ctx.restore();
 }
 
 }
 ctx.restore();
}
function drawFormation(o,offsets,heading=0,stamp=0){
 const graphics=window.ggGraphics161;offsets.forEach(({x,y},i)=>{const phase=stamp*.0026+i*2.399963;ctx.save();ctx.translate(x+Math.cos(phase)*.65,y+Math.sin(phase)*.85);const drone=o.droneVisuals?.[i],appearance=graphics.droneAppearance(drone?.code,drone?.rank,drone?.design),color=appearance.color;if(window.ggRetro845?.spartan(ctx,drone?.design,32,drone?.code,drone?.rank)){}else /* RC84.5.3 restored Spartan */ if(drone?.design==='Spartan'&&window.ggLocalPack?.has(appearance.assetKey)&&window.ggLocalPack.drawRC82?.(ctx,appearance.assetKey,{width:32,height:32})){}else if(!graphics.drawVant204?.(ctx,appearance.kind,color)&&!(window.ggLocalGoliath?.drone(ctx,drone?.code,drone?.rank,drone?.design,heading,true)))graphics.draw(ctx,appearance.kind,color,0,appearance.assetKey);if(appearance.rankLabel!==null){ctx.fillStyle=color;ctx.font='8px system-ui';ctx.fillText(appearance.rankLabel,-2,10);}ctx.restore();});
}
// Visual-only interpolation: server positions remain authoritative for combat and rewards.
function smoothPetPosition(previous,pet,alpha){
 if(!pet||!Number.isFinite(pet.x)||!Number.isFinite(pet.y))return null;
 const angle=Number.isFinite(pet.angle)?pet.angle:0;
 if(!previous||Math.hypot(pet.x-previous.x,pet.y-previous.y)>1100)return {x:pet.x,y:pet.y,angle};
 const dx=pet.x-previous.x,dy=pet.y-previous.y,prior=Number.isFinite(previous.angle)?previous.angle:angle;
 if(dx===0&&dy===0&&previous.angle===angle)return previous;
 const da=angle===prior?0:Math.atan2(Math.sin(angle-prior),Math.cos(angle-prior));
 const x=Math.abs(dx)<.01?pet.x:previous.x+dx*alpha,y=Math.abs(dy)<.01?pet.y:previous.y+dy*alpha,a=prior+da*alpha;
 if(x===previous.x&&y===previous.y&&a===previous.angle)return previous;
 return {x,y,angle:a};
}
const petSprites=new Map();
function petSpriteStage(level){return Math.max(1,Math.min(15,Math.trunc(level)||1));}
function petSpriteUrl(level,design){
 const stage=petSpriteStage(level);
 if(design==='classic')return '/assets/pet-evolution/'+stage+'.png';
 const frame=[15,12,8,4,1].find(minimum=>stage>=minimum);
 const folder=design==='frost'||design==='inferno'?design:'basic';
 return '/assets/pet-'+folder+'/'+frame+'.png';
}
function drawPetDesignTrail(p,v,position,size,angle,t){
 const frost=p.petDesign==='frost';
 if(!v)return;
 if(!frost&&p.petDesign!=='inferno'){v.petTrail=null;return;}
 if(v.petTrail?.design!==p.petDesign)v.petTrail={design:p.petDesign,points:[],last:null};
 const trail=v.petTrail,points=trail.points;
 const last=trail.last;
 const distance=last?Math.hypot(position.x-last.x,position.y-last.y):0;
 if(distance>240)points.length=0;
 if(distance>=4&&distance<=240&&t-last.t>=20){
  points.push({x:position.x-Math.cos(angle)*size*.31,y:position.y-Math.sin(angle)*size*.31,t});
 }
 if(!last||distance>=4&&t-last.t>=20)trail.last={x:position.x,y:position.y,t};
 while(points.length&&(t-points[0].t>620||points.length>28))points.shift();
 ctx.save();
 ctx.lineCap='round';
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],fade=Math.max(0,1-(t-a.t)/620);
  const from=screen(a.x,a.y),to=screen(b.x,b.y);
  ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);
  ctx.globalAlpha=.45*fade;ctx.strokeStyle=frost?'#54bcff':'#ff4922';
  ctx.lineWidth=2+5*fade;ctx.stroke();
  ctx.globalAlpha=.8*fade;ctx.strokeStyle=frost?'#d9f7ff':'#ffbc64';
  ctx.lineWidth=1+2*fade;ctx.stroke();
 }
 ctx.restore();
}
function drawPetEngine(design,size,t){
 const frost=design==='frost';
 if(!frost&&design!=='inferno')return;
 const start=-size*.30,end=-size*1.22,spread=size*.13;
 const color=frost?'#51caff':'#ff501d';
 const glow=ctx.createLinearGradient(start,0,end,0);
 glow.addColorStop(0,frost?'#e0faff':'#fff0a8');
 glow.addColorStop(.28,color);
 glow.addColorStop(1,frost?'#51caff00':'#ff501d00');
 ctx.save();
 ctx.shadowBlur=13;ctx.shadowColor=color;ctx.fillStyle=glow;
 ctx.beginPath();ctx.moveTo(start,-spread*.48);
 ctx.quadraticCurveTo(start-size*.35,-spread*1.3,end,0);
 ctx.quadraticCurveTo(start-size*.35,spread*1.3,start,spread*.48);
 ctx.fill();
 ctx.shadowBlur=5;
 for(let i=0;i<15;i++){
  const age=(t/(frost?700:420)+i/15)%1;
  const x=start-age*size*.99;
  const y=Math.sin(i*2.4+age*5)*spread*(.4+age*1.5);
  const r=(1-age)*2.5+.45;
  ctx.globalAlpha=(1-age)*.94;
  ctx.fillStyle=i%3?color:(frost?'#e0faff':'#ffe18a');
  ctx.beginPath();
  if(frost){
   ctx.moveTo(x-r*1.5,y);ctx.lineTo(x,y-r);
   ctx.lineTo(x+r*1.5,y);ctx.lineTo(x,y+r);
  }else ctx.ellipse(x,y,r*1.75,r*.55,0,0,Math.PI*2);
  ctx.fill();
 }
 ctx.restore();
}
window.ggPlayerStyleRC104=function(graphics,ship,design,isMe){let v=null;try{v=graphics.playerStyle(ship,design,isMe);}catch(e){v=null;}if(!v&&ship==='cyborg'){try{v=graphics.playerStyle('goliath',design,isMe);}catch(e){v=null;}}return v;};
const petPilotHullLengths={phoenix:66,yamato:72,defcom:72,liberator:76,piranha:74,nostromo:78,bigboy:86,leonov:82,vengeance:92,goliath:112,sn_treak:112,fory:112,'nave-chile':100,'nave-chile-esmeralda':100,spearhead:82,aegis:94,citadel:116,cyborg:112};
function drawPet(p,v,alpha,t=performance.now()){
 if(!p.pet||!Number.isFinite(p.pet.x)||!Number.isFinite(p.pet.y)){if(v){v.petVisual=null;v.petTrail=null;}return;}
 const elemental=p.petDesign==='frost'||p.petDesign==='inferno';
 if(v){
  const q=window.ggMotion236?.position(v.petMotion,t,false);
  const pose=q?{x:q.x,y:q.y,angle:q.a}:p.pet;
  const elapsed=Math.max(0,Math.min(100,t-(v.petVisualAt??t)));
  const follow=elemental?1-Math.exp(-elapsed/95):alpha;
  v.petVisual=smoothPetPosition(v.petVisual,pose,follow);
  v.petVisualAt=t;
 }
 const position=v?.petVisual||p.pet;
 if(p.pet.repairUntil>Date.now()&&v&&!p.deadUntil){
  const from=screen(position.x,position.y),to=screen(v.x,v.y);
  ctx.save();
  ctx.strokeStyle='#2aec80';ctx.lineWidth=5;ctx.globalAlpha=.38;ctx.shadowColor='#42ff8d';ctx.shadowBlur=14;
  ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();
  ctx.globalAlpha=.9;ctx.strokeStyle='#b7ffce';ctx.lineWidth=1.4;ctx.stroke();
  ctx.fillStyle='#bdffcb';
  for(let i=0;i<6;i++){
   const phase=(t/540+i/6)%1,x=from.x+(to.x-from.x)*phase,y=from.y+(to.y-from.y)*phase;
   ctx.fillRect(x-4,y-1,8,2);ctx.fillRect(x-1,y-4,2,8);
  }
  ctx.restore();
 }
 const q=screen(position.x,position.y);if(q.x<-50||q.y<-50||q.x>W+50||q.y>H+50)return;
 const level=Math.max(0,Math.min(20,Math.trunc(p.pet.level)||0));
 const hullLength=petPilotHullLengths[p.ship]||90;
 const baseSize=Math.max(30,Math.min(68,hullLength*(.42+level*.008)));
 const size=elemental?baseSize*1.5:baseSize;
 const angle=Number.isFinite(position.angle)?position.angle:0;
 drawPetDesignTrail(p,v,position,size,angle,t);
 ctx.save();ctx.translate(q.x,q.y);ctx.save();ctx.rotate(angle);
 drawPetEngine(p.petDesign,size,t);
 if(selected==='pet:'+p.id){
  ctx.save();ctx.strokeStyle='#ff5b57';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,size*.56,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 const art=petSpriteUrl(p.pet.level,p.petDesign);
 let sprite=petSprites.get(art);
 if(!sprite){sprite=new Image();sprite.src=art;petSprites.set(art,sprite);}
 const retroPet=petArt8500(ctx,level,p.petDesign,size,angle)||(()=>{if(window.ggVisualTheme?.current()!=='classic'||!window.ggClassicPack)return false;ctx.save();try{ctx.scale(size/48,size/48);const opts={angle,rotated:true,time:t};return window.ggClassicPack.draw(ctx,'sprite:pet:'+level,opts)||window.ggClassicPack.draw(ctx,'sprite:pet',opts);}finally{ctx.restore();}})();
 if(retroPet){}else if(sprite.complete&&sprite.naturalWidth){
  const scale=size/Math.max(sprite.naturalWidth,sprite.naturalHeight);
  const width=sprite.naturalWidth*scale,height=sprite.naturalHeight*scale;
  ctx.save();
  if(p.petDesign==='frost'||p.petDesign==='inferno'){
   if(Math.cos(angle)<0)ctx.scale(1,-1);
   if(petSpriteStage(p.pet.level)===15)ctx.rotate(-.55);
  }
  if(p.petDesign!=='classic')ctx.scale(-1,1);
  ctx.drawImage(sprite,-width/2,-height/2,width,height);
  ctx.restore();
 }else window.ggGraphics161.draw(ctx,'pet','#5ae5ff',angle);
 ctx.restore();
 const pv=p.pet.vitals;if(pv?.enabled){const bar=(y,value,max,color)=>{ctx.fillStyle='#17212d';ctx.fillRect(-21,y,42,4);ctx.fillStyle=color;ctx.fillRect(-21,y,42*Math.max(0,Math.min(1,value/Math.max(1,max))),4);};bar(-size/2-12,pv.hp,pv.maxHp,'#4ee07a');bar(-size/2-6,pv.shield,pv.maxShield,'#52a9ff');}
 const petName=p.pet.name||'P.E.T.';ctx.font='700 10px system-ui';ctx.textAlign='center';ctx.fillStyle='#c2e7f5';ctx.strokeStyle='#060a12';ctx.lineWidth=3;if(!globalThis.ggText281?.draw(ctx,petName,0,size/2+12,DPR)){ctx.strokeText(petName,0,size/2+12);ctx.fillText(petName,0,size/2+12);}ctx.restore();
}
const KAMI_VISUAL_MS=2400;
let kamiEffects=[];
window.ggAdminKamikaze=()=>{if(joined&&socket.connected)socket.emit('v16:kamikaze',{test:true});};
socket.on('v16:kamikazeEffect',e=>{
 if(joined&&Number.isFinite(e?.x)&&Number.isFinite(e.y)&&Number.isFinite(e.radius)&&e.radius>0){
  appendEffect(kamiEffects,{...e,code:'PET-KAMI',radius:Math.min(185,e.radius)},KAMI_VISUAL_MS,64);
  window.ggCombatAudio?.privateEffect?.('kamikaze',e.x,e.y,camera,e.id===meId);

 }
});
function drawKamikaze(t){
 pruneEffects(kamiEffects,t,KAMI_VISUAL_MS);
 const detail=combatDetail143(),classic=window.ggVisualTheme?.current()==='classic';
 const level=quality==='low'||detail<.35||kamiEffects.length>6?0:quality==='medium'||detail<.75||kamiEffects.length>2?1:2;
 for(const e of kamiEffects){
  const q=screen(e.x,e.y),f=clamp((t-e.born)/KAMI_VISUAL_MS,0,1);
  if(f<1&&intersectsViewport(q,e.radius+75))premiumBlast144(ctx,e,q,f,t,level,classic,[]);
 }
}
function drawBase(t){
 const b=state.base;if(!b)return;const q=screen(b.x,b.y);if(!intersectsViewport(q,Math.max(b.radius||0,220*3.2)+20))return;ctx.save();ctx.translate(q.x,q.y);
 ctx.strokeStyle=b.color+'55';ctx.fillStyle=b.color+'09';ctx.setLineDash([12,10]);ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,b.radius,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);
 // GG_BASE_SCALE_RC170
 const baseScaleRC170=3.2;
 ctx.scale(baseScaleRC170,baseScaleRC170);
 // RC84.5.7 base texture: keep the safe-zone radius; replace station art only.
 if(window.ggRetro845?.base(ctx,b)){ctx.restore();return;}
 const style={
  MMO:{arms:4,angle:Math.PI/4,hull:'#571e25',edge:'#a63c46',panel:'#e76c62'},
  EIC:{arms:4,angle:0,hull:'#163b61',edge:'#2b6ea6',panel:'#6cbcff'},
  VRU:{arms:6,angle:0,hull:'#194935',edge:'#36895c',panel:'#7deaa2'}
 }[b.name];
 const classic=window.ggVisualTheme?.current()==='classic';
 const large=baseScaleRC170>1;
 if(large){
  const halo=ctx.createRadialGradient(0,0,45,0,0,198);
  halo.addColorStop(0,b.color+'30');halo.addColorStop(1,b.color+'00');
  ctx.fillStyle=halo;ctx.beginPath();ctx.arc(0,0,198,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle=b.color+'65';ctx.lineWidth=2;
  for(const radius of [110,135]){
   for(let sector=0;sector<6;sector++){
    const angle=sector*Math.PI/3;
    ctx.beginPath();ctx.arc(0,0,radius,angle+.13,angle+.91);ctx.stroke();
   }
  }
 }
 const {arms,angle,hull,edge,panel}=style;
 ctx.shadowColor=b.color;
 for(let arm=0;arm<arms;arm++){
  ctx.save();ctx.rotate(angle+arm*Math.PI*2/arms);
  const outline=b.name==='VRU'?[[62,-18],[126,-38],[170,-20],[154,0],[170,20],[126,38],[62,18]]
   :b.name==='MMO'?[[65,-25],[120,-30],[160,-23],[170,0],[160,23],[120,30],[65,25]]
   :[[65,-16],[108,-16],[126,-28],[166,-28],[166,28],[126,28],[108,16],[65,16]];
  poly(outline,hull,edge);
  poly([[84,-7],[119,-14],[150,-10],[155,0],[150,10],[119,14],[84,7]],edge,panel);
  ctx.fillStyle=panel;ctx.fillRect(126,-2,22,4);
  if(large){
   for(const y of [-10,10]){
    for(const x of [104,114,124,134,144]){
     ctx.fillStyle='#e9fff4';ctx.fillRect(x,y,3,1.5);
    }
   }
   ctx.translate(161,0);
   ctx.globalAlpha=.65+.3*Math.sin(t/360+arm);
   ctx.shadowColor=panel;ctx.shadowBlur=14;ctx.fillStyle='#f3fff8';
   poly([[0,-10],[1.4,-1.4],[8,0],[1.4,1.4],[0,10],[-1.4,1.4],[-8,0],[-1.4,-1.4]],'#f3fff8');
  }
  ctx.restore();
 }
 const core=ctx.createRadialGradient(-26,-32,8,0,0,98);
 core.addColorStop(0,panel);core.addColorStop(.43,edge);core.addColorStop(1,hull);
 ctx.shadowBlur=(classic?5:13)*qualityProfiles[quality].glow;
 ctx.fillStyle=core;ctx.strokeStyle=b.color;ctx.lineWidth=4;
 ctx.beginPath();ctx.arc(0,0,94,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.shadowBlur=0;ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(0,0,70,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle='#101c27';ctx.beginPath();ctx.arc(0,0,45,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle=panel;ctx.globalAlpha=.65+.25*Math.sin(t/500);
 ctx.beginPath();ctx.arc(0,0,43,0,Math.PI*2);ctx.stroke();
 ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.font='bold 20px system-ui';ctx.textAlign='center';
 ctx.fillText(b.name,0,7);ctx.font='bold 13px system-ui';
 ctx.fillText('BASE '+b.name+' \u00b7 ZONA SEGURA',0,125);ctx.restore();
}

function drawPortalTransit239(q,scale,e,t){
 const f=Math.max(0,Math.min(1,(t-e.start)/e.duration)),arr=e.phase==='arrival',r=49*scale,k=arr?1-f:Math.min(1,.22+f*.9);
 ctx.save();try{ctx.translate(q.x,q.y);ctx.globalCompositeOperation='lighter';
 const halo=ctx.createRadialGradient(0,0,0,0,0,r*1.5);halo.addColorStop(0,'rgba(170,240,255,.65)');halo.addColorStop(.5,'rgba(32,165,255,.28)');halo.addColorStop(1,'rgba(32,165,255,0)');
 ctx.globalAlpha=k;ctx.fillStyle=halo;ctx.beginPath();ctx.arc(0,0,r*1.5,0,Math.PI*2);ctx.fill();
 for(let i=0;i<3;i++){const v=(f*2+i/3)%1,rad=r*(arr?.45+v*.9:1.3-v*.9);ctx.globalAlpha=k*(1-v);ctx.strokeStyle='#86ecff';ctx.lineWidth=2+3*k;ctx.beginPath();ctx.arc(0,0,rad,0,Math.PI*2);ctx.stroke();}
 ctx.globalAlpha=k;ctx.strokeStyle='#a6f6ff';ctx.lineWidth=3;for(let i=0;i<5;i++){const a=t*.006+i*2*Math.PI/5;ctx.beginPath();ctx.arc(0,0,r*.78,a,a+.45);ctx.stroke();}
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;if(e.pilotId===meId){ctx.textAlign='center';ctx.font='bold 18px system-ui';ctx.fillStyle='#efffff';ctx.shadowColor='#03121d';ctx.shadowBlur=6;ctx.fillText(arr?'SALTO COMPLETADO':'SALTO EN '+Math.max(0,Math.ceil((1-f)*3))+' s',0,-r-16);}
 }finally{ctx.restore();}
}

// RC84.4: choose exact gate IDs and separate standard/galaxy fallbacks.
const portalRecords844=new Map(),bonusRecords844=new Map();
const portalPatternsRC075=['alpha','beta','gamma','delta','epsilon','zeta','kappa','lambda','kronos','hades','kuiper'].map(name=>({
 name,pattern:new RegExp('(?:^|[^a-z])'+name+'(?:$|[^a-z])','i')
}));
function drawPortal843(c,portal,color,t){
 // RC84.5: retro world art; avoid generic textures and external halos.
 if(window.ggVisualTheme?.current()==='classic'&&window.ggRetro845){
  const key=window.ggRetro845.portal(c,portal,t,gateState.inside?gateState.gate:'');
  if(key){const record=String(portal.kind||'normal')+':'+String(portal.gate||portal.to||portal.id||key);if(portalRecords844.size<100||portalRecords844.has(record))portalRecords844.set(record,'retro-original:'+key);return true;}
 }
 if(window.ggVisualTheme?.current()!=='classic')return false;
 const pack=window.ggLocalPack;
 const kind=String(portal.kind||'normal').toLowerCase();
 const route=String(portal.to||portal.id||'');
 const names=['alpha','beta','gamma','delta','epsilon','zeta','kappa','lambda','kronos','hades','kuiper'];
 const alias=String(portal.gate||'').toLowerCase().replace(/[^a-z0-9-]/g,'');
 const inferred=portalPatternsRC075.find(p=>p.pattern.test(route))?.name;
 const gate=alias||inferred||'';
 const galaxy=kind==='galaxy'||names.includes(gate);
 const specific=gate?['portal:'+gate+':rc82','portal:'+gate,'portal:galaxy:'+gate,'portal:galaxy-'+gate]:[];
 const keys=[...specific,...(galaxy?['portal:galaxy']:kind==='exit'?['portal:exit','portal:default']:kind==='arrival'?['portal:arrival','portal:normal','portal:default']:['portal:'+kind,'portal:normal','portal:default'])];
 let chosen='';
 for(const key of new Set(keys)){if(pack?.has(key)&&pack.drawExact(c,key,{time:t})){chosen=key;break;}}
 if(!chosen)window.ggGraphics161.portal(c,color,t,galaxy?'galaxy':kind==='arrival'?undefined:portal.kind);
 // Distinct original navigation geometry if no dedicated portal asset is available.
 if(!specific.includes(chosen)){
  const sig=kind+':'+gate+':'+route;
  let seed=0;for(const ch of sig)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
  const idx=names.indexOf(gate),hue=galaxy?(idx>=0?idx*137.5:seed%360):kind==='exit'?145:kind==='arrival'?195:185+seed%75;
  const n=galaxy?(idx>=0?3+idx:4+seed%7):kind==='exit'?2:kind==='arrival'?3:4;
  c.save();try{
   c.strokeStyle='hsla('+hue+',88%,70%,.95)';c.lineWidth=galaxy?3:2;c.lineCap='round';
   const radius=galaxy?56:53,offset=galaxy?t/6500:seed%16*Math.PI/8;
   for(let i=0;i<n;i++){const a=i*Math.PI*2/n+offset;c.beginPath();c.arc(0,0,radius,a,a+Math.PI/n*.65);c.stroke();}
   if(galaxy){c.globalAlpha=.65;c.lineWidth=1.5;c.beginPath();for(let i=0;i<=n;i++){const a=i*Math.PI*2/n-offset,r=i%2?radius+5:radius+9;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
  }finally{c.restore();}
 }
 const record=kind+':'+(gate||route);
 if(portalRecords844.size<100||portalRecords844.has(record))portalRecords844.set(record,chosen||'gold-respaldo');
 return true;
}

window.ggMobilePortalRC050=()=>{
 if(document.documentElement.dataset.ggDevice!=='mobile')return null;
 if(!joined||!socket.connected)return null;

 const portal=nearestPortal();
 if(!portal)return null;

 const q=screen(portal.x,portal.y);
 const rect=canvas.getBoundingClientRect();

 return {
  x:rect.left+rect.width/2+(q.x-W/2)*mapZoom,
  y:rect.top+rect.height/2+(q.y-H/2)*mapZoom,
  to:portal.to
 };
};

window.ggMobileJumpRC050=()=>{
 if(document.documentElement.dataset.ggDevice!=='mobile')return false;
 if(!joined||!socket.connected)return false;

 const portal=nearestPortal();
 if(!portal)return false;

 jumpPortal(portal);
 return true;
};


function drawPortals(t){
 for(const [key,e] of portalFx239)if(t-e.start>e.duration+250)portalFx239.delete(key);
 const list=visiblePortals(),near=nearestPortal(list),pilot=state.players?.find(p=>p.id===meId),shelter=pilot?.portalSafety;
 for(const portal of list){
  const q=screen(portal.x,portal.y),exit=portal.kind==='exit',scale=exit?1:portal.kind==='galaxy'?1.6:2.4,localShelter=!exit&&shelter?.id===portal.id?shelter:null;
  const margin=localShelter?300:285;if(q.x<-margin||q.x>W+margin||q.y<-margin||q.y>H+margin)continue;
  ctx.save();ctx.translate(q.x,q.y);
  if(localShelter){const color=localShelter.active?'#57e3a3':'#efc46c';ctx.beginPath();ctx.arc(0,0,250,0,Math.PI*2);ctx.fillStyle=localShelter.active?'rgba(66,217,157,.035)':'rgba(239,196,108,.025)';ctx.fill();ctx.strokeStyle=color;ctx.globalAlpha=.65;ctx.lineWidth=1.6;ctx.setLineDash([9,8]);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;}
  ctx.scale(scale,scale);const color=exit?'#6df3b4':portal.kind==='galaxy'?'#eac66d':'#5fd9ff';if(!drawPortal843(ctx,portal,color,t)&&!(portal.gate==='kronos'&&drawRetroEffect82(ctx,'portal:kronos:rc82',0,0,132,t)))window.ggGraphics161.portal(ctx,color,t,portal.kind==='arrival'?undefined:portal.kind);ctx.restore();
  let fx=null;for(const e of portalFx239.values())if(e.map===state.map&&e.id===portal.id&&t-e.start<=e.duration&&(!fx||e.pilotId===meId))fx=e;if(fx){if(portal.gate==='kronos')drawRetroEffect82(ctx,'impact:kronos-jump:rc82',q.x,q.y,138*scale,retroFrame82(Math.max(0,Math.min(1,(t-fx.start)/fx.duration)),30,15));drawPortalTransit239(q,scale,fx,t);}
  ctx.save();ctx.font='bold 12px system-ui';ctx.fillStyle='#b7eaff';ctx.textAlign='center';ctx.shadowColor='#020610';ctx.shadowBlur=5;const labelY=q.y+Math.round(66*scale);
  ctx.fillText(exit?'SALIDA · '+Math.max(0,Math.ceil((gateState.localUntil-performance.now())/1000))+' s':(portal.kind==='galaxy'?'GG ':portal.kind==='arrival'?'LLEGADA DESDE ':'PORTAL ')+portal.to,q.x,labelY);
  if(near?.id===portal.id&&!portalTransit239)ctx.fillText(portalHint(),q.x,labelY+16);
  if(localShelter){ctx.fillStyle=localShelter.active?'#69f0b1':'#f5d18a';ctx.fillText(localShelter.active?'ZONA DE NO ATAQUE':'PROTECCIÓN EN '+localShelter.remaining+' s',q.x,labelY+34);}
  ctx.restore();
 }
}
let mineEffects=[],techEffects153=[];
const leechTrails154=new Map(),repairTrails160=new Map();
socket.on('gg153:techFx',e=>{if(!joined||!['backup-shields','battle-repair','energy-leech','precision-targeter'].includes(e?.code))return;appendEffect(techEffects153,e,1800,48);window.ggCombatAudio?.technology?.(e.code,e.x,e.y,camera,e.id===meId,Number.isFinite(e.tx)&&Number.isFinite(e.ty));});
// World-space afterglow: bounded history, sampled independently of the frame rate.
// RC156: shared, throttled WebGL atlas for volumetric technology coronas.
function volumeProfile156(preference,theme,quality,detail){
 if(preference==='2d'||quality==='low'||detail<.35)return null;
 return preference==='3d'?2:theme==='classic'?0:1;
}
function createVolume156(doc){
 const codes=['energy-leech','backup-shields','battle-repair','precision-targeter'],size=112,width=size*4;
 let gl=null,cache=null,ctx=null,uniforms=null,failed=false,stamp=-Infinity,profile=-1;
 function setup(){
  try{
   const c=doc.createElement('canvas');c.width=width;c.height=size;
   gl=c.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
   if(!gl)throw Error('WebGL unavailable');
   c.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;});
   cache=doc.createElement('canvas');cache.width=width;cache.height=size;ctx=cache.getContext('2d');
   if(!ctx)throw Error('Canvas unavailable');
   const vs='attribute vec2 a;varying vec2 uv;void main(){uv=a;gl_Position=vec4(a,0.,1.);}';
   const fs=`precision mediump float;
 varying vec2 uv;uniform float time,mode,kind;
 float sq(float x){return x*x;}
 float ridge159(float x,float w){return exp(-sq(x*w));}
 float wave159(float x){return .5+.5*sin(x);}
 vec3 plasma159(vec3 p,float theta,float rad){
  float t=time, r=length(p.xy), z=p.z;
  float twist=theta*5.+z*12.-t*3.2;
  float arcs=pow(wave159(twist+1.8*sin(theta*3.+z*5.)),14.);
  float fine=pow(wave159(theta*13.-z*18.+t*4.2),18.);
  float corona=ridge159(rad-(.69+.045*sin(theta*6.+z*9.-t*2.)),14.);
  float core=ridge159(rad-.47,12.);
  float sparks=pow(wave159(theta*19.+z*26.-t*7.),22.);
  vec3 purple=vec3(.59,.075,1.),cyan=vec3(.12,.85,1.);
  return corona*(purple*(.20+arcs*2.2)+cyan*fine*1.25)+core*arcs*.38*cyan+sparks*corona*.62;
 }
 vec3 shield159(vec3 p,float theta,float rad){
  float t=time,z=p.z;
  float ripple=rad-.80+.025*sin(theta*6.+z*12.-t*4.);
  float shell=ridge159(ripple,22.);
  float lat=abs(fract(z*6.+.5)-.5);
  float lon=abs(fract(theta*1.91+floor(z*6.+.5)*.5)-.5);
  float cells=max(ridge159(lat,17.),ridge159(lon,20.));
  float sweep=ridge159(z-.58*sin(t*2.5),10.);
  float pulse=.55+.45*sin(t*5.-rad*22.);
  return vec3(.055,.43,1.)*shell*(.35+cells*.95)+vec3(.32,.95,1.)*shell*sweep*(1.4+pulse)+vec3(.1,.46,1.)*ridge159(rad-.68,15.)*.25;
 }
 vec3 repair159(vec3 p,float theta,float rad){
  float t=time,z=p.z,r=length(p.xy);
  float helix=pow(wave159(theta*3.+z*14.-t*5.),17.);
  float beam=ridge159(r-(.58+.08*sin(z*5.-t*2.)),17.);
  float packets=pow(wave159(z*19.-t*7.),12.);
  float shell=ridge159(rad-.73,14.);
  float spokes=pow(wave159(theta*6.+t*.7),14.);
  return vec3(.03,.85,.38)*beam*(.25+helix*2.)+vec3(.55,1.,.72)*beam*packets*helix*2.2+vec3(.12,.62,.35)*shell*(.15+spokes*.8);
 }
 vec3 target159(vec3 p,float theta,float rad){
  float t=time,z=p.z;
  float ring=ridge159(rad-.72,28.);
  float az=theta+t*.32;
  float segments=smoothstep(.2,.5,cos(az*4.));
  float ticks=pow(wave159(az*24.),22.);
  float plane=ridge159(z-.20*sin(t*1.8),14.);
  float inner=ridge159(rad-.48,21.);
  float scan=pow(wave159(theta-t*2.4),24.);
  return vec3(1.,.48,.045)*ring*(segments*.85+ticks*.75)+vec3(1.,.88,.45)*ring*plane*1.5+vec3(1.,.65,.12)*inner*(ticks*.35+scan*.9);
 }
 vec3 premium159(vec3 p,float theta,float rad){
  if(kind<.5)return plasma159(p,theta,rad);
  if(kind<1.5)return shield159(p,theta,rad);
  if(kind<2.5)return repair159(p,theta,rad);
  return target159(p,theta,rad);
 }
 vec3 base(){if(kind<.5)return vec3(.64,.13,1.);if(kind<1.5)return vec3(.08,.62,1.);if(kind<2.5)return vec3(.08,1.,.42);return vec3(1.,.59,.08);}
 void main(){
  vec2 q=uv*1.18;float rr=dot(q,q);
  if(rr>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  float depth=sqrt(max(0.,1.-rr)),n=mode<.5?8.:mode<1.5?12.:20.;
  vec3 acc=vec3(0.);float theta=atan(q.y,q.x+.0001);
  for(int i=0;i<20;i++){
   if(float(i)>=n)break;
   float z=-depth+(float(i)+.5)*2.*depth/n;
   float rad=length(vec3(q,z*1.18));
   if(mode>1.5){
    acc+=premium159(vec3(q,z*1.18),theta,rad)*2.*depth/n;
    continue;
   }
   float fil=pow(max(0.,sin(theta*8.+z*11.+time*2.2+sin(theta*3.-time)*1.5)),6.);
   float fine=pow(max(0.,sin(theta*16.-z*18.-time*2.8)),9.);
   float shell=exp(-sq((rad-.73)*11.));
   float density=shell*(.16+fil*1.3+fine*.4);
   if(kind>.5&&kind<1.5)density=shell*(.30+fil*.85);
   if(kind>1.5&&kind<2.5)density=shell*(.18+pow(.5+.5*sin(z*17.-time*4.),6.)*1.3);
   if(kind>2.5)density=shell*(.1+pow(max(0.,sin(theta*8.+time)),10.)*.8);
   vec3 tint=mix(base(),kind<.5?vec3(.24,1.,1.):vec3(.88,1.,1.),.15+.22*(.5+.5*sin(z*10.+time)));
   acc+=tint*density*2.*depth/n;
  }
  float center=smoothstep(.16,.50,length(q));float edge=1.-smoothstep(.82,1.,length(q));
  if(mode>1.5)center=smoothstep(.14,.40,length(q));
  vec3 col=(1.-exp(-acc*(mode<.5?1.4:mode<1.5?2.1:3.8)))*center*edge;
  if(mode>1.5)col=pow(max(col,vec3(0.)),vec3(.88));
  gl_FragColor=vec4(col,1.);
 }`;
   function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error('Shader compilation failed');return sh;}
   const program=gl.createProgram(),v=shader(gl.VERTEX_SHADER,vs),f=shader(gl.FRAGMENT_SHADER,fs);gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shader link failed');
   gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
   uniforms=Object.fromEntries(['time','mode','kind'].map(k=>[k,gl.getUniformLocation(program,k)]));
   return true;
  }catch{failed=true;return false;}
 }
 function draw(c,code,x,y,r,t,mode,alpha=1){
  const id=codes.indexOf(code);if(failed||id<0||mode===null||![x,y,r,t,alpha].every(Number.isFinite)||r<=0||alpha<=0)return false;
  if(!gl&&!setup())return false;
  try{
   if(t-stamp>=(mode===2?50:75)||t<stamp||mode!==profile){
    gl.uniform1f(uniforms.time,(t%60000)/1000);gl.uniform1f(uniforms.mode,mode);
    for(let i=0;i<codes.length;i++){gl.viewport(i*size,0,size,size);gl.uniform1f(uniforms.kind,i);gl.drawArrays(gl.TRIANGLES,0,3);}
    ctx.clearRect(0,0,width,size);ctx.drawImage(gl.canvas,0,0);stamp=t;profile=mode;
   }
   c.save();try{c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,alpha);c.drawImage(cache,id*size,0,size,size,x-r,y-r,2*r,2*r);}finally{c.restore();}
   return true;
  }catch{failed=true;return false;}
 }
 return {draw,status:()=>failed?'2D':gl?'WebGL':'Pendiente'};
}
let volumePreference156='auto';try{const v=localStorage.getItem('gg.tech.volume156');if(['auto','3d','2d'].includes(v))volumePreference156=v;}catch{}
const volume156=createVolume156(document);
function techVolumeMode156(detail){return volumeProfile156(volumePreference156,window.ggVisualTheme?.current(),quality,detail);}
function setupVolume156(){const host=document.querySelector('.pilot-actions');if(!host||document.getElementById('gg156-volume'))return;const b=document.createElement('button');b.id='gg156-volume';b.type='button';b.className='small';b.title='Efectos de tecnología: automático según tema, GOLD 3D experimental o 2D de respaldo';function paint(){b.textContent=volumePreference156==='3d'?'FX: GOLD 3D':volumePreference156==='2d'?'FX: 2D':'FX: AUTO';}b.onclick=()=>{volumePreference156=({auto:'3d','3d':'2d','2d':'auto'})[volumePreference156];try{localStorage.setItem('gg.tech.volume156',volumePreference156);}catch{}paint();};paint();host.prepend(b);}
document.addEventListener('DOMContentLoaded',setupVolume156);
window.gg156VolumeStatus=()=>({preference:volumePreference156,renderer:volume156.status()});
function sampleLeech154(history,x,y,t){
 if(![x,y,t].every(Number.isFinite))return [];
 let a=history.filter(p=>t-p.t>=0&&t-p.t<1350),last=a[a.length-1];
 if(last&&(t-last.t>350||Math.hypot(x-last.x,y-last.y)>180)){a=[];last=null;}
 if(!last||(t-last.t>=45&&Math.hypot(x-last.x,y-last.y)>=4))a.push({x,y,t});
 return a.slice(-28);
}
function drawLeechTrails154(t){
 const now=Date.now(),detail=quality==='low'?0:combatDetail143(),limit=detail>.6?12:5,active=new Set();
 const pilots=state.players.filter(o=>!o.deadUntil&&(!o.cloaked||o.id===meId)&&Number(o.technologies?.['energy-leech']?.until)>now);
 const own=pilots.find(o=>o.id===meId),others=pilots.filter(o=>o.id!==meId).slice(0,limit-1);
 for(const o of own?[own,...others]:others){
  const v=entities.get('p'+o.id);if(!v||!intersectsViewport(screen(v.x,v.y),190))continue;active.add(o.id);
  const a=sampleLeech154(leechTrails154.get(o.id)||[],v.x,v.y,t);leechTrails154.set(o.id,a);if(a.length<2)continue;
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';
  for(let i=1;i<a.length;i++){
   const from=screen(a[i-1].x,a[i-1].y),to=screen(a[i].x,a[i].y),f=Math.max(0,1-(t-a[i-1].t)/1350);

   if(f>0){
    const ready=gg117Draw(
     ctx,'leech_cloud',to.x,to.y,
     18+f*28,f*.14,t*.001+i
    );
    if(ready)continue;
   }

   if(f<=0)continue;ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);
   if(detail>.6){ctx.globalAlpha=f*.16;ctx.strokeStyle='#7c32ff';ctx.lineWidth=26*f+2;ctx.stroke();}
   ctx.globalAlpha=f*.35;ctx.strokeStyle='#d43dff';ctx.lineWidth=10*f+2;ctx.stroke();
   ctx.globalAlpha=f*.8;ctx.strokeStyle=i%2?'#ff8bfa':'#83eaff';ctx.lineWidth=2.5*f+1;ctx.stroke();
   if(detail>.3&&i%2===0){const phase=i*2.4+t*.002,spread=(1-f)*18+4;ctx.globalAlpha=f*.7;ctx.fillStyle=i%4?'#d9a4ff':'#a6ffff';ctx.beginPath();ctx.arc(to.x+Math.cos(phase)*spread,to.y+Math.sin(phase)*spread,1.2+f*1.3,0,Math.PI*2);ctx.fill();}
  }ctx.restore();
 }
 for(const id of leechTrails154.keys())if(!active.has(id))leechTrails154.delete(id);
}
function techOpacity160(n){return .54/Math.sqrt(Math.max(1,n));}
const fxColors163={'energy-leech':['#7834fa','#d394ff'],'battle-repair':['#16ae60','#6dffae'],'precision-targeter':['#c78023','#ffcf75'],'backup-shields':['#146fdf','#85e7ff'],'EMP-01':['#4248fa','#9ae9ff'],'SMB-01':['#dd3a12','#ffc06e'],'ISH-01':['#2364de','#96eaff']};
function fxLevel163(mode,detail){return mode===2&&detail>.6?2:detail>.35?1:0;}
function orbit163(a,r,tilt,rot){const x=Math.cos(a)*r,y=Math.sin(a)*r*tilt;return {x:x*Math.cos(rot)-y*Math.sin(rot),y:x*Math.sin(rot)+y*Math.cos(rot),depth:(Math.sin(a)+1)/2};}
function fxPoint163(code,i,n,R,u,t){
 const a=i*Math.PI*2/n+Math.sin(i*13.17)*.15,spin=t*.00038,tilt=.54+.13*Math.sin(i*5.7),r=R*(.7+.30*(i%5)/4);
 if(code==='backup-shields')return orbit163(a+spin,r*(1.45-.55*u),tilt,.6);
 if(code==='SMB-01'||code==='EMP-01')return orbit163(a,r*(.48+.52*u),tilt,.3);
 const p=orbit163(a+spin+u*1.3,r,tilt,i*.31);if(code==='battle-repair')p.y-=R*u*.65;return p;
}
function detail163(c,p,R,t,code,level,alpha=1,phase=null){
 const colors=fxColors163[code];if(!colors||![p.x,p.y,R,t,alpha].every(Number.isFinite)||R<=0||alpha<=0)return;
 const n=level===2?18:level===1?10:4,tau=Math.PI*2,transient=phase!==null;
 c.save();try{c.translate(p.x,p.y);c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
 function line(a,b,col,w,opacity){c.globalAlpha=Math.min(1,alpha*opacity);c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();}
 for(let i=0;i<n;i++){
  const u=transient?Math.max(0,Math.min(1,phase)):(t/1200+i/n)%1;
  const fade=transient?Math.pow(1-u,1.2):Math.sin(Math.PI*u);
  if(fade<=0)continue;
  const q=fxPoint163(code,i,n,R,u,t),old=fxPoint163(code,i,n,R,Math.max(0,u-.18),t-120);
  const opacity=fade*(.45+.55*q.depth),size=1.4+q.depth*2.3;
  const tail=fxPoint163(code,i,n,R,Math.max(0,u-.34),t-245);
  if(level){line(tail,old,colors[0],3,opacity*.12);line(old,q,colors[0],7,opacity*.23);}
  line(old,q,colors[1],1.8,opacity*.82);
  c.globalAlpha=alpha*opacity*.18;c.fillStyle=colors[0];c.beginPath();c.arc(q.x,q.y,size*3,0,tau);c.fill();
  c.globalAlpha=alpha*opacity*.88;c.fillStyle=colors[1];c.beginPath();c.arc(q.x,q.y,size,0,tau);c.fill();
  if(level){c.globalAlpha=alpha*opacity*.78;c.fillStyle='#fff7e9';c.beginPath();c.arc(q.x,q.y,Math.max(.7,size*.32),0,tau);c.fill();}
  if(code==='battle-repair'){line({x:q.x-4,y:q.y},{x:q.x+4,y:q.y},colors[1],2,opacity);line({x:q.x,y:q.y-4},{x:q.x,y:q.y+4},colors[1],2,opacity);}
  if((code==='energy-leech'||code==='EMP-01')&&i%2===0){
   c.beginPath();c.moveTo(q.x,q.y);for(let j=1;j<=5;j++){const a=i*tau/n+j*.11,rr=R*(.9+.08*Math.sin(i*9+j*13+Math.floor(t/70))),v=orbit163(a,rr,.54,i*.31);c.lineTo(v.x,v.y);}c.globalAlpha=alpha*opacity*.55;c.strokeStyle=colors[1];c.lineWidth=1.3;c.stroke();
  }
 }
 if(code==='precision-targeter'){c.rotate(t*.00032);for(let i=0;i<4;i++){c.save();c.rotate(i*tau/4);c.beginPath();c.moveTo(R*.87,-R*.20);c.lineTo(R*1.03,-R*.20);c.lineTo(R*1.03,R*.20);c.lineTo(R*.87,R*.20);c.globalAlpha=alpha*.72;c.strokeStyle=colors[1];c.lineWidth=1.8;c.stroke();c.restore();}}
 }finally{c.restore();}
}
const techTrails163=new Map();
function trailSample163(h,x,y,t,active){
 let a=h.filter(p=>t>=p.t&&t-p.t<1750);
 if(!active)return a;
 let last=a[a.length-1];if(last&&Math.hypot(x-last.x,y-last.y)>200){a=[];last=null;}
 if(!last||(t-last.t>=115&&Math.hypot(x-last.x,y-last.y)>=10))a.push({x,y,t});
 return a.slice(-16);
}
function drawTechTrails163(t){
 const now=Date.now(),detail=combatDetail143(),mode=techVolumeMode156(detail),seen=new Set();
 if(!detail||mode===0||quality==='low'){techTrails163.clear();return;}
 const visible=state.players.filter(p=>!p.deadUntil&&(!p.cloaked||p.id===meId)).sort((a,b)=>Number(b.id===meId)-Number(a.id===meId)).slice(0,detail>.6?12:5);
 for(const o of visible){const v=entities.get('p'+o.id);if(!v||!intersectsViewport(screen(v.x,v.y),130))continue;
  for(const code of ['energy-leech','battle-repair','precision-targeter','ISH-01']){
   const on=code==='ISH-01'?Number(o.ishUntil)>now:Number(o.technologies?.[code]?.until)>now;if(!on)continue;
   const key=JSON.stringify([o.id,code]);seen.add(key);techTrails163.set(key,trailSample163(techTrails163.get(key)||[],v.x,v.y,t,true));
  }
 }
 for(const [key,h] of techTrails163){const [id,code]=JSON.parse(key),v=entities.get('p'+id);if(!v||v.data?.deadUntil||(v.data?.cloaked&&id!==meId)){techTrails163.delete(key);continue;}
  const a=seen.has(key)?h:trailSample163(h,0,0,t,false);if(!a.length){techTrails163.delete(key);continue;}techTrails163.set(key,a);
  
   if(code==='energy-leech'&&
      gg117Textures.get('leech_cloud')?.naturalWidth)
      continue;
   const colors=fxColors163[code];ctx.save();try{ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
   for(let i=0;i<a.length;i++){const f=1-(t-a[i].t)/1750,q=screen(a[i].x,a[i].y);if(!intersectsViewport(q,30))continue;
    const x=q.x+Math.sin(a[i].t*.04)*8,y=q.y-(1-f)*18,r=1.1+f*2;ctx.globalAlpha=f*.16;ctx.fillStyle=colors[0];ctx.beginPath();ctx.arc(x,y,r*3,0,Math.PI*2);ctx.fill();ctx.globalAlpha=f*.72;ctx.fillStyle=colors[1];ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    if(i&&code!=='battle-repair'){const z=screen(a[i-1].x,a[i-1].y);ctx.globalAlpha=f*.25;ctx.strokeStyle=colors[0];ctx.lineWidth=2+f*2;ctx.beginPath();ctx.moveTo(z.x,z.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
   }
  }finally{ctx.restore();}
 }
}
function repairSample160(history,x,y,t,active){
 if(!Number.isFinite(t))return [];
 let a=history.filter(p=>t-p.t>=0&&t-p.t<1850);
 if(!active||![x,y].every(Number.isFinite))return a;
 const last=a[a.length-1];
 if(last&&Math.hypot(x-last.x,y-last.y)>200)a=[];
 const p=a[a.length-1];
 if(!p||(t-p.t>=105&&Math.hypot(x-p.x,y-p.y)>=13))a.push({x,y,t});
 return a.slice(-18);
}
function drawRepairTrails160(t){
 const now=Date.now(),active=new Set(),visible=state.players.filter(o=>!o.deadUntil&&(!o.cloaked||o.id===meId)&&Number(o.technologies?.['battle-repair']?.until)>now);
 const own=visible.find(o=>o.id===meId),others=visible.filter(o=>o.id!==meId).slice(0,quality==='low'?3:9);
 for(const o of own?[own,...others]:others){
  const v=entities.get('p'+o.id);if(!v||!intersectsViewport(screen(v.x,v.y),100))continue;
  repairRobot8500(v,t);active.add(o.id);repairTrails160.set(o.id,repairSample160(repairTrails160.get(o.id)||[],v.x,v.y,t,true));
 }
 for(const [id,h] of repairTrails160){
  const v=entities.get('p'+id);if(v?.data?.cloaked&&id!==meId){repairTrails160.delete(id);continue;}
  const a=active.has(id)?h:repairSample160(h,0,0,t,false);
  if(!a.length){repairTrails160.delete(id);continue;}repairTrails160.set(id,a);
  ctx.save();try{ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
   for(const p of a){const age=(t-p.t)/1850,f=1-age,q=screen(p.x,p.y),x=q.x+Math.sin(p.t*.03)*9,y=q.y-age*22,r=3+f*4;
    if(!intersectsViewport({x,y},25))continue;
    ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);
    if(quality!=='low'){ctx.globalAlpha=f*.22;ctx.strokeStyle='#16f080';ctx.lineWidth=7;ctx.stroke();}
    ctx.globalAlpha=f*.92;ctx.strokeStyle='#59ff93';ctx.lineWidth=3;ctx.stroke();ctx.globalAlpha=f*.75;ctx.strokeStyle='#e4ffea';ctx.lineWidth=1;ctx.stroke();
   }
  }finally{ctx.restore();}
 }
}
function drainPoint160(q,p,u,t,k=0){
 const dx=p.x-q.x,dy=p.y-q.y,len=Math.hypot(dx,dy)||1;
 const wave=Math.sin(Math.PI*u)*Math.sin(u*11-t*.009+k*2.1)*Math.min(24,len*.10);
 return {x:q.x+dx*u-dy/len*wave,y:q.y+dy*u+dx/len*wave};
}
function drawDrain160(c,q,p,t,f,detail){
 const a=1-f,tau=Math.PI*2,streams=detail>.6?4:1;
 c.save();try{c.globalCompositeOperation='lighter';c.lineCap='round';
 // Source is the server-confirmed victim; motes travel from victim to pilot.
 c.beginPath();c.arc(q.x,q.y,8+f*13,0,tau);c.globalAlpha=a*.65;c.strokeStyle='#b84bff';c.lineWidth=2;c.stroke();
 for(let k=0;k<streams;k++){
  c.beginPath();for(let j=0;j<=16;j++){const v=drainPoint160(q,p,j/16,t,k);j?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y);}
  c.globalAlpha=a*.16;c.strokeStyle='#7d2aff';c.lineWidth=12;c.stroke();
  c.globalAlpha=a*.68;c.strokeStyle=k%2?'#45d8e8':'#c275ff';c.lineWidth=2.4;c.stroke();
 }
 const n=detail>.6?26:9;
 for(let i=0;i<n;i++){const u=f*1.55-i*.024;if(u<0||u>1)continue;const v=drainPoint160(q,p,u,t,i%streams),r=1.8+(i%3)*.65;
  const tail=drainPoint160(q,p,Math.max(0,u-.045),t,i%streams);c.globalAlpha=a*.55;c.strokeStyle=i%3?'#b25aff':'#5cefff';c.lineWidth=2;c.beginPath();c.moveTo(tail.x,tail.y);c.lineTo(v.x,v.y);c.stroke();c.globalAlpha=a*.16;c.fillStyle='#893bff';c.beginPath();c.arc(v.x,v.y,r*2.5,0,tau);c.fill();c.globalAlpha=a*.9;c.fillStyle=i%3?'#e6b1ff':'#c9ffff';c.beginPath();c.arc(v.x,v.y,r,0,tau);c.fill();
 }
 c.globalAlpha=a*.64;c.strokeStyle='#d083ff';c.lineWidth=1.5;c.beginPath();c.arc(p.x,p.y,10+f*12,0,tau);c.stroke();
 }finally{c.restore();}
}

// GG_RC1174_TEXTURE_ENGINE
const gg1174Textures=new Map();

function gg1174Draw(c,name,x,y,size,alpha,angle){
 let img=gg1174Textures.get(name);

 if(!img){
  img=new Image();
  img.src='./assets/effects-rc117/'+name+'.png?v=1174';
  gg1174Textures.set(name,img);
 }

 if(!img.complete||!img.naturalWidth)return false;

 c.save();
 try{
  c.globalCompositeOperation='lighter';
  c.globalAlpha=Math.max(0,Math.min(1,alpha));
  c.translate(x,y);
  c.rotate(angle);
  c.drawImage(img,-size/2,-size/2,size,size);
 }finally{c.restore();}

 return true;
}


// GG_RC1175_PREMIUM_FX

let gg1175Cloud=null;

function gg1175Leech(c,x,y,size,t){

 const img=gg1174Textures.get('leech_cloud');

 if(!img){
  gg1174Draw(c,'leech_cloud',x,y,size,.01,0);
  return false;
 }

 if(!img.complete||!img.naturalWidth)return false;

 if(!gg1175Cloud){

  const cv=document.createElement('canvas');
  cv.width=256;
  cv.height=256;

  const g=cv.getContext('2d');

  g.drawImage(img,0,0,256,256);

  const pixels=g.getImageData(0,0,256,256);

  for(let i=0;i<pixels.data.length;i+=4){

   const light=Math.max(
    pixels.data[i],
    pixels.data[i+1],
    pixels.data[i+2]
   )/255;

   pixels.data[i]=Math.min(255,light*175);
   pixels.data[i+1]=Math.min(255,light*65);
   pixels.data[i+2]=Math.min(255,light*255);

   pixels.data[i+3]*=light;
  }

  g.putImageData(pixels,0,0);

  g.globalCompositeOperation='destination-in';

  const mask=g.createRadialGradient(
   128,128,22,128,128,128
  );

  mask.addColorStop(0,'rgba(0,0,0,.25)');
  mask.addColorStop(.38,'rgba(0,0,0,.8)');
  mask.addColorStop(.65,'rgba(0,0,0,1)');
  mask.addColorStop(1,'rgba(0,0,0,0)');

  g.fillStyle=mask;
  g.fillRect(0,0,256,256);

  gg1175Cloud=cv;
 }

 c.save();

 try{

  c.translate(x,y);
  c.globalCompositeOperation='lighter';

  const pulse=1+Math.sin(t*.004)*.09;
  const r=size*pulse;

  c.rotate(t*.00045);
  c.globalAlpha=.48;

  c.drawImage(
   gg1175Cloud,-r/2,-r/2,r,r
  );

  c.rotate(-t*.0011);
  c.globalAlpha=.27;

  const r2=r*.82;

  c.drawImage(
   gg1175Cloud,-r2/2,-r2/2,r2,r2
  );

 }finally{c.restore();}

 return true;
}

function gg1175Precision(c,x,y,size,t){

 const r=Math.max(28,size*.42);
 const pulse=.75+Math.sin(t*.005)*.2;

 c.save();

 try{

  c.translate(x,y);
  c.globalCompositeOperation='lighter';

  c.strokeStyle='#ffc85c';
  c.lineWidth=1.2;
  c.globalAlpha=.32;

  c.beginPath();
  c.arc(0,0,r,0,Math.PI*2);
  c.stroke();

  c.rotate(t*.00055);
  c.globalAlpha=pulse;
  c.strokeStyle='#ffd879';
  c.lineWidth=2;

  for(let i=0;i<4;i++){

   c.save();
   c.rotate(i*Math.PI/2);

   c.beginPath();
   c.arc(0,0,r,-.24,.24);
   c.stroke();

   c.beginPath();
   c.moveTo(r+7,-8);
   c.lineTo(r+7,8);
   c.moveTo(r+7,0);
   c.lineTo(r-5,0);
   c.stroke();

   c.restore();
  }

 }finally{c.restore();}

 return true;
}

function techAura153(c,p,r,t,code,detail){

 // GG_RC1172_LEECH
 if(code==='energy-leech'){
  const pulse=1+Math.sin(t*.003)*.16;
  const size=Math.max(130,r*4.2)*pulse;
  const ready=gg117Draw(
   c,'leech_cloud',p.x,p.y,
   size,.95,t*.0005
  );
  if(ready){
   gg117Draw(
    c,'leech_cloud',p.x,p.y,
    size*.78,.65,-t*.0007
   );
   return;
  }
 }


 // GG_RC117_PERSISTENT_AURAS
 const texture117={
  'energy-leech':'leech_cloud',
  'battle-repair':'aegis-repair-cross_glow_256',
  'precision-targeter':'mark_target',
  'backup-shields':'shield_build_up_gradient'
 }[code];

 if(texture117){
  const pulse=1+Math.sin(t*.004)*.12;
  const size=Math.max(80,r*3.2)*pulse;

  if(gg117Draw(
   c,texture117,p.x,p.y,size,
   .95,t*.0004
  ))return;
 }

 const leech=code==='energy-leech',repair=code==='battle-repair',color=repair?'#58f6a1':leech?'#d56bff':'#ffc95a',tau=Math.PI*2,R=Math.max(18,r+8),high=detail>.6;
 c.save();c.translate(p.x,p.y);c.globalCompositeOperation='lighter';c.lineCap='round';
 function arc(rr,a,b,w,col,alpha){c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,rr,a,b);c.stroke();}
 // Transparent corona leaves the ship silhouette readable.
 if(detail>.3){const g=c.createRadialGradient(0,0,R*.55,0,0,R*1.55);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.45,leech?'rgba(133,46,255,.16)':repair?'rgba(24,230,145,.13)':'rgba(255,164,44,.11)');g.addColorStop(.72,leech?'rgba(246,75,255,.19)':repair?'rgba(55,255,182,.16)':'rgba(255,206,87,.15)');g.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha=.85;c.fillStyle=g;c.fillRect(-R*1.55,-R*1.55,R*3.1,R*3.1);}
 const n=high?32:12;
 for(let i=0;i<n;i++){const a=t/(leech?670:1050)*(i%2?1:-1)+i*tau/n,rr=R*(.78+.48*(.5+.5*Math.sin(t/400+i*2.7))),x=Math.cos(a)*rr,y=Math.sin(a)*rr;
  c.globalAlpha=.48+.36*(.5+.5*Math.sin(t/180+i));c.fillStyle=leech?['#e8b1ff','#fb65df','#86faff'][i%3]:i%3===0?'#f4ffff':color;c.beginPath();c.arc(x,y,i%4===0?2.5:1.5,0,tau);c.fill();
  if(high&&i%3===0){c.strokeStyle=c.fillStyle;c.lineWidth=1.3;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.sin(a)*7,y-Math.cos(a)*7);c.stroke();}
 }
 if(repair){for(let i=0;i<3;i++){const f=(t/1050+i/3)%1;arc(R*(.55+f*.8),0,tau,5,color,(1-f)*.24);arc(R*(.55+f*.8),0,tau,1.7,'#c0ffde',(1-f)*.9);}for(let i=0;i<4;i++){const a=i*tau/4-t/1100,x=Math.cos(a)*R,y=Math.sin(a)*R;c.globalAlpha=.85;c.lineWidth=2;c.strokeStyle='#d5ffdf';c.beginPath();c.moveTo(x-4,y);c.lineTo(x+4,y);c.moveTo(x,y-4);c.lineTo(x,y+4);c.stroke();}}
 else if(leech){const strands=high?5:3;for(let i=0;i<strands;i++){const a=t/(i%2?-780:850)+i*tau/strands;arc(R*(.94+i*.07),a,a+.85,9,'#8137ff',.2);arc(R*(.94+i*.07),a,a+.85,3,i%2?'#ff69e4':'#b68aff',.8);arc(R*(.94+i*.07),a+.1,a+.44,1.4,'#b9ffff',.95);}arc(R*.82,0,tau,1,'#9c65ff',.38);}
 else {for(let i=0;i<4;i++){const a=i*tau/4+t/1900;arc(R+5,a,a+.35,5,'#d88d29',.3);arc(R+5,a,a+.35,1.8,'#ffe1a0',.9);arc(R-4,-a,-a+.25,1.2,'#fff4d4',.7);}}
 c.restore();
}
const shipFx168=Object.freeze({
 'repair-hp':['#16b960','#aaffc2','heal'],'repair-shield':['#168ce7','#b0efff','shield'],'repair-pod':['#159b63','#80ffb0','pod'],
 'draw-fire':['#d83920','#ffb96a','taunt'],'fortify':['#a9762a','#ffe19c','armor'],'protect':['#2878dd','#b7eaff','link'],'travel':['#1a9cc7','#c8ffff','speed'],
 'recon':['#32a9a2','#abfff0','scan'],'jam':['#5c40e8','#d3b4ff','jam'],'mark':['#dc8626','#ffdd7d','mark'],'ultimate-cloak':['#718bbb','#daeaff','cloak'],
 'weaken':['#ad3869','#ff9bcf','weaken'],'fortress':['#2471bd','#b1ecff','armor'],'nano-repair':['#26b96d','#ccffb4','heal'],
 'prism':['#8a55e2','#e9c9ff','prism'],'singularity':['#7625c9','#e6a4ff','vortex'],'singularity-ii':['#1f7ed6','#a6e8ff','vortex'],'afterburner':['#e56a1d','#fff0a6','speed']
});
const shipBursts168=[],shipTrails168=new Map();
function visibleShip168(p,own,now){return !!p&&!p.deadUntil&&(own||!p.cloaked&&!(Number(p.abilities?.['ultimate-cloak']?.until)>now));}
function shipAbilityChanges168(prev,next,now){if(!next||next.deadUntil||!prev)return [];return Object.entries(next.abilities||{}).filter(([code,a])=>shipFx168[code]&&Number(a?.readyAt)>now&&Number(a.readyAt)!==Number(prev.abilities?.[code]?.readyAt)&&(Number(a.until)>now||code==='nano-repair'&&Number(a.until)>=now-1800));}
const pilotShieldImpacts=[];
const retroDecloak82=[];
function recordPilotShieldImpacts(prev,next,t){if(prev.map!==next.map)pilotShieldImpacts.length=0;}
function drawPilotShieldImpacts(t){
 pruneEffects(retroDecloak82,t,1000);for(const e of retroDecloak82){const v=entities.get('p'+e.id),f=(t-e.born)/1000;if(!v||v.data.deadUntil||v.data.cloaked||f<0||f>=1)continue;const q=screen(v.x,v.y);if(intersectsViewport(q,100))drawRetroEffect82(ctx,'impact:decloak:rc82',q.x,q.y,140,retroFrame82(f,20,20));}
 pruneEffects(pilotShieldImpacts,t,1150);
 const latest1264=new Map();
 for(const hit of pilotShieldImpacts)
  latest1264.set(hit.id,hit);

 for(const hit of latest1264.values()){
  const target=entities.get('p'+hit.id);
  if(!target||target.data.deadUntil||target.data.cloaked&&hit.id!==meId)continue;
  const at=screen(target.x,target.y);
  if(!intersectsViewport(at,240))continue;
  const mirror=hit.tier===2,f=(t-hit.born)/(mirror?1150:520);
  if(f<0||f>=1)continue;
  const radius=mirror?76+f*38:41+f*13;
  
   if(gg117Draw(ctx,'impact_shield',
      at.x,at.y,radius*2.4,
      (1-f)*.9,hit.born*.023
   )&&!mirror)continue;

   const retroHit=drawRetroEffect82(ctx,'impact:shield-skill:rc82',at.x,at.y,radius*2.4,retroFrame82(f,14,20),Math.sin(hit.born*.023)*Math.PI,mirror?.22:.40);if(retroHit&&!mirror)continue;
  ctx.save();
  ctx.translate(at.x,at.y);
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=.40*(1-f)*(mirror?.8:.62);
  const bearing=Math.sin(hit.born*.023)*Math.PI;
  ctx.rotate(bearing);
  if(mirror){
   const sweep=1.02+f*.48;
   const glass=ctx.createLinearGradient(0,-radius,0,radius);
   glass.addColorStop(0,'#2960de00');
   glass.addColorStop(Math.max(.02,f*.72-.16),'#648fff35');
   glass.addColorStop(.12+f*.72,'#eafffff2');
   glass.addColorStop(.28+f*.70,'#88bcff28');
   glass.addColorStop(1,'#7650ff00');
   ctx.fillStyle=glass;
   ctx.beginPath();
   ctx.moveTo(radius*Math.cos(-sweep),radius*.84*Math.sin(-sweep));
   ctx.ellipse(0,0,radius,radius*.84,0,-sweep,sweep);
   ctx.bezierCurveTo(radius*.20,radius*.44,radius*.18,-radius*.40,radius*Math.cos(-sweep),radius*.84*Math.sin(-sweep));
   ctx.fill();
   const flash=Math.max(0,1-f*4);
   if(flash>0){
    const strike=radius*.83;
    const glow=ctx.createRadialGradient(strike,0,1,strike,0,58);
    glow.addColorStop(0,'#ffffff');
    glow.addColorStop(.25,'#a1faffc0');
    glow.addColorStop(1,'#4c93ff00');
    ctx.globalAlpha=.40*flash*.9;
    ctx.fillStyle=glow;
    ctx.fillRect(strike-58,-58,116,116);
   }
   const tau=Math.PI*2;
   for(let wave=0;wave<3;wave++){
    const age=(f-wave*.13)/.58;
    if(age<0||age>=1)continue;
    const r=radius*(.82+age*.92);
    ctx.globalAlpha=.40*(1-age)*(1-f)*.8;
    ctx.strokeStyle=wave===0?'#e3ffff':'#8cd2ff';
    ctx.lineWidth=2.6-age*1.8;
    ctx.beginPath();
    ctx.ellipse(0,0,r,r*.84,0,-.22-age*1.15,.22+age*1.15);
    ctx.stroke();
   }
   const count=quality==='low'?10:quality==='ultra'?34:22;
   for(let i=0;i<count;i++){
    const a=(i/count-.5)*tau*.44+Math.sin(i*14.7)*.16;
    const dx=Math.cos(a),dy=Math.sin(a)*.82;
    const distance=radius*(.75+f*(.7+(i%5)*.22));
    const streak=(10+i%4*5)*(1-f);
    ctx.globalAlpha=.40*(1-f)*(.45+(i%3)*.16);
    ctx.strokeStyle=i%3===0?'#be99ff':'#d9ffff';
    ctx.lineWidth=i%4===0?2.4:1.3;
    ctx.beginPath();
    ctx.moveTo(dx*(distance-streak),dy*(distance-streak));
    ctx.lineTo(dx*distance,dy*distance);
    ctx.stroke();
   }
   ctx.restore();
   continue;
  }
  ctx.strokeStyle='#83edff';
  ctx.lineWidth=2.5;
  ctx.beginPath();
  ctx.ellipse(0,0,radius,radius*.82,0,-.25-f*.85,.25+f*.85);
  ctx.stroke();
  ctx.restore();
 }
}
function recordShipFx168(prev,next,t,now){
 recordPilotShieldImpacts(prev,next,t);
 const old=new Map((prev?.players||[]).map(p=>[p.id,p]));
 for(const p of next.players||[]){if(!visibleShip168(p,p.id===meId,now))continue;
  if(old.get(p.id)?.cloaked&&!p.cloaked){if(retroDecloak82.length>=32)retroDecloak82.shift();retroDecloak82.push({id:p.id,born:t});}
  for(const [code,ability] of shipAbilityChanges168(old.get(p.id),p,now)){if(shipBursts168.length>=32)shipBursts168.shift();shipBursts168.push({id:p.id,code,x:p.x,y:p.y,born:t,healed:ability.healed});window.ggCombatAudio?.technology?.(code,p.x,p.y,camera,p.id===meId);}
 }
}
const podRadius170=350,podAfterglow170=1400,podFields170=new Map();
function podEnvelope170(until,now){const left=until-now;return left>0?Math.min(1,left/300):0;}
// RC175: bounded procedural light/mist sprites; no external assets.
const fxTextureCache175=new Map(),FX_TEXTURE_MAX175=40;
function texturePixels175(color,kind,size=64){
 const match=/^#([0-9a-f]{6})$/i.exec(color);if(!match||!['mist','halo','plasma'].includes(kind))return null;
 const rgb=[0,2,4].map(i=>parseInt(match[1].slice(i,i+2),16)),data=new Uint8ClampedArray(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5-size/2)/(size/2),v=(y+.5-size/2)/(size/2),r=Math.hypot(u,v),edge=Math.max(0,1-r),a=Math.atan2(v,u);
  const noise=.56+.18*Math.sin(u*13+v*8)+.13*Math.sin(v*22-u*5)+.09*Math.cos(u*29+v*27);
  const core=kind==='mist'?Math.pow(edge,1.5)*Math.max(.12,noise):kind==='plasma'?Math.pow(edge,2.1)*(.72+.28*Math.cos(a*5+r*12)):Math.pow(edge,2.6);
  const heat=kind==='mist'?.06:Math.pow(edge,4)*.65,i=(y*size+x)*4;
  for(let k=0;k<3;k++)data[i+k]=rgb[k]+(255-rgb[k])*heat;
  data[i+3]=Math.round(255*Math.max(0,Math.min(1,core)));
 }
 return data;
}
function texture175(color,kind){
 const key=color+':'+kind;if(fxTextureCache175.has(key))return fxTextureCache175.get(key);
 try{const pixels=texturePixels175(color,kind);if(!pixels)return null;const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const c=canvas.getContext('2d');if(!c)return null;const img=c.createImageData(64,64);img.data.set(pixels);c.putImageData(img,0,0);
 if(fxTextureCache175.size>=FX_TEXTURE_MAX175)fxTextureCache175.delete(fxTextureCache175.keys().next().value);fxTextureCache175.set(key,canvas);return canvas;}catch{return null;}
}
// RC180: hard frame budget for supplemental textures, including all RC175 users.
function textureLimits180(q,detail){return q==='low'?{calls:0,pixels:0}:q==='medium'||detail<.6?{calls:48,pixels:1000000}:{calls:112,pixels:2800000};}
let textureBudget180={calls:0,pixels:0,maxCalls:112,maxPixels:2800000,skipped:0};
function resetTextureBudget180(q,detail,dpr=1){const l=textureLimits180(q,detail);textureBudget180={calls:0,pixels:0,maxCalls:l.calls,maxPixels:Math.floor(l.pixels/Math.max(1,dpr*dpr)),skipped:0};}
function reserveTexture180(r,stretch){const area=Math.ceil(4*r*r*stretch);if(textureBudget180.calls>=textureBudget180.maxCalls||textureBudget180.pixels+area>textureBudget180.maxPixels){textureBudget180.skipped++;return false;}textureBudget180.calls++;textureBudget180.pixels+=area;return true;}
window.gg180TextureStats=()=>({...textureBudget180,cached:fxTextureCache175.size});
function light175(c,x,y,r,color,kind,alpha,angle=0,stretch=1){
 if(![x,y,r,alpha,angle,stretch].every(Number.isFinite)||r<=0||alpha<=0||stretch<=0)return false;
 if(!reserveTexture180(r,stretch))return false;const img=texture175(color,kind);if(!img)return false;c.save();try{c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,alpha);c.translate(x,y);if(angle)c.rotate(angle);c.drawImage(img,-r*stretch,-r,2*r*stretch,2*r);}finally{c.restore();}return true;
}
function podDraw170(c,p,t,level,alpha,after=false){
 if(![p.x,p.y,t,alpha].every(Number.isFinite)||alpha<=0)return;
 const R=podRadius170,tau=Math.PI*2,n=level===2?24:level===1?14:7;
 c.save();try{c.translate(p.x,p.y);c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
 function glow(x,y,r,col,a){if(a<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'aa');g.addColorStop(.38,col+'42');g.addColorStop(1,col+'00');c.globalAlpha=alpha*a;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
 function stroke(col,w,a){c.globalAlpha=alpha*a;c.strokeStyle=col;c.lineWidth=w;c.stroke();}
 function cross(x,y,r,a){c.beginPath();c.moveTo(x-r,y);c.lineTo(x+r,y);c.moveTo(x,y-r);c.lineTo(x,y+r);if(level)stroke('#18e580',10,a*.16);stroke('#56ff9b',3.6,a*.88);stroke('#dbffe8',1.2,a*.76);}
 // The circle matches the actual server healing radius, not a decorative ellipse.
 if(!after){const g=c.createRadialGradient(0,0,R*.12,0,0,R);g.addColorStop(0,'rgba(8,120,62,.025)');g.addColorStop(.75,'rgba(25,178,103,.065)');g.addColorStop(.97,'rgba(57,247,142,.15)');g.addColorStop(1,'rgba(57,247,142,.045)');c.globalAlpha=alpha;c.fillStyle=g;c.beginPath();c.arc(0,0,R,0,tau);c.fill();c.beginPath();c.arc(0,0,R,0,tau);if(level)stroke('#18ba73',12,.15);stroke('#6affad',2.5,.65);
  const sectors=level?12:6;for(let i=0;i<sectors;i++){const a=i*tau/sectors+t*.00012;c.beginPath();c.arc(0,0,R-8,a,a+.15);stroke('#b9ffdc',2.3,.7);}}
 for(let i=0;i<n;i++){const a=i*tau/n+t*.000065,u=(t/2200+i*.618)%1,fade=Math.sin(Math.PI*u),rr=R*(.87+.075*Math.sin(i*3.7)),x=Math.cos(a)*rr,y=Math.sin(a)*rr-u*28;
  if(level&&i%2===0){if(!light175(c,x,y,33+u*48,'#149b66','mist',alpha*fade*.58,a+t*.00012,1.45))glow(x,y,23+u*36,'#149b66',fade*.26);if(level===2)light175(c,x+Math.cos(a)*12,y-12,23+u*24,'#56e9a0','mist',alpha*fade*.23,-a,1.25);}
  const len=8+u*19;c.beginPath();c.moveTo(x-Math.cos(a+.8)*len,y-Math.sin(a+.8)*len+12);c.lineTo(x,y);if(level)stroke('#1bcf79',7,fade*.12);stroke('#6dfeb0',1.6,fade*.72);
  c.globalAlpha=alpha*fade*.83;c.fillStyle='#c8ffdb';c.beginPath();c.arc(x,y,1.5+fade*1.8,0,tau);c.fill();if(i%2===0)cross(x,y,5+fade*5,fade);
 }
 if(!after){glow(0,0,42,'#2bdc8a',.55);if(level)light175(c,0,0,56,'#2bdc8a','plasma',alpha*.38,t*.0003);c.globalAlpha=alpha*.82;c.fillStyle='#1b4b39';c.strokeStyle='#75ffc2';c.lineWidth=2;c.beginPath();for(let i=0;i<6;i++){const a=i*tau/6,x=Math.cos(a)*19,y=Math.sin(a)*19;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fill();c.stroke();cross(0,0,9,1);
  for(let i=0;i<3;i++){const u=(t/1800+i/3)%1;c.beginPath();c.arc(0,0,23+u*(R-24),0,tau);stroke('#47f9a0',1.2,(1-u)*.20);}
 }
 }finally{c.restore();}
}
function drawPodFields170(t,now,level,visible){
 const seen=new Set();
 for(const o of visible){const a=o.abilities?.['repair-pod'];if(!a||a.zone!==state.map||![a.x,a.y,a.until].every(Number.isFinite)||a.until<=now)continue;const key=o.id,entry={id:o.id,x:a.x,y:a.y,until:a.until,zone:a.zone};seen.add(key);podFields170.set(key,entry);const q=screen(a.x,a.y);if(intersectsViewport(q,podRadius170+90))podDraw170(ctx,q,t,level,podEnvelope170(a.until,now));}
 for(const [key,e] of podFields170){if(seen.has(key))continue;const owner=state.players.find(o=>o.id===e.id);if(!owner||!visibleShip168(owner,e.id===meId,now)||e.zone!==state.map||now<e.until||now-e.until>=podAfterglow170){podFields170.delete(key);continue;}const q=screen(e.x,e.y);if(intersectsViewport(q,podRadius170+90))podDraw170(ctx,q,t,level,(1-(now-e.until)/podAfterglow170)*.34,true);}
}
function shipPolish170(c,R,t,kind,base,bright,level,alpha,heading){
 if(!level)return;
 const tau=Math.PI*2,n=level===2?12:6;
 c.save();try{if(kind==='speed')c.rotate(heading);for(let i=0;i<n;i++){const u=(t/1700+i/n)%1,f=Math.sin(Math.PI*u),a=i*2.39996+t*.00035,rr=R*(.88+.22*u);let x=Math.cos(a)*rr,y=Math.sin(a)*rr*.83;if(kind==='speed'){x=-R*(.6+u*1.85);y=Math.sin(i*2.4)*R*.48;}else if(kind==='heal')y-=u*R*.55;
  const dx=kind==='speed'?R*.32:Math.cos(a+.9)*(8+u*11),dy=kind==='speed'?Math.sin(i)*5:Math.sin(a+.9)*(8+u*11);if(i%3===0)light175(c,x,y,12+u*7,base,'plasma',alpha*f*.32,a,1.3);
  c.beginPath();c.moveTo(x-dx,y-dy);c.lineTo(x,y);c.globalAlpha=alpha*f*.14;c.strokeStyle=base;c.lineWidth=7;c.stroke();c.globalAlpha=alpha*f*.67;c.strokeStyle=bright;c.lineWidth=1.8;c.stroke();c.globalAlpha=alpha*f*.17;c.fillStyle=base;c.beginPath();c.arc(x,y,5+u*3,0,tau);c.fill();c.globalAlpha=alpha*f*.83;c.fillStyle=bright;c.beginPath();c.arc(x,y,1.5+f,0,tau);c.fill();
 }
 }finally{c.restore();}
}
function defenseSurface171(c,R,t,code,level,alpha){
 const d=shipFx168[code];if(!d||!['armor','shield','prism','link'].includes(d[2]))return;
 const [base,bright,kind]=d,tau=Math.PI*2,prism=kind==='prism',armor=kind==='armor',color=i=>prism?['#8deaff','#c5a7ff','#ffafdc','#ffe4a8'][i%4]:bright;
 c.save();try{
 const g=c.createRadialGradient(-R*.2,-R*.25,0,0,0,R);g.addColorStop(0,base+'00');g.addColorStop(.66,base+'0a');g.addColorStop(.9,base+'38');g.addColorStop(1,bright+'08');c.globalAlpha=alpha*.65;c.fillStyle=g;c.beginPath();c.arc(0,0,R,0,tau);c.fill();
 if(level){c.save();c.beginPath();c.arc(0,0,R-2,0,tau);c.clip();const sz=R/(level===2?4.8:3.6),step=sz*Math.sqrt(3);
 for(let row=-4;row<=4;row++)for(let col=-4;col<=4;col++){const x=col*step+row%2*step*.5,y=row*sz*1.5;if(Math.hypot(x,y)>R+sz)continue;const d=Math.min(1,Math.hypot(x,y)/R),pulse=Math.pow(.5+.5*Math.sin(t/240-x/R*3+y/R*4),5);c.beginPath();for(let k=0;k<6;k++){const a=k*tau/6+Math.PI/6,xx=x+Math.cos(a)*sz,yy=y+Math.sin(a)*sz;k?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.closePath();c.globalAlpha=alpha*(.08+d*.16+pulse*.28);c.strokeStyle=color(row+col+8);c.lineWidth=pulse>.65?1.6:.8;c.stroke();if(armor&&pulse>.6){c.globalAlpha=alpha*.10;c.fillStyle=base;c.fill();}}
 c.restore();}
 if(level){const count=level===2?5:3;for(let i=0;i<count;i++){const a=i*tau/count+t*.00028;light175(c,Math.cos(a)*R*.88,Math.sin(a)*R*.88,R*.38,prism?color(i):base,'halo',alpha*.36,a,1.3);}}
 const panels=armor?8:prism?6:5;
 for(let i=0;i<panels;i++){const a=i*tau/panels+t*(armor?.00014:.00032),rr=R+5; c.beginPath();c.arc(0,0,rr,a,a+.36);c.globalAlpha=alpha*.20;c.strokeStyle=base;c.lineWidth=8;c.stroke();c.globalAlpha=alpha*.78;c.strokeStyle=color(i);c.lineWidth=2;c.stroke();}
 }finally{c.restore();}
}
function shipGroupMembers171(group,owner){const members=group?.group?.members;if(!Array.isArray(members)||!members.some(m=>m.id===owner))return new Set();return new Set(members.map(m=>m.id));}
function shipAlly171(o,target,ids,now){return !!target&&target.id!==o.id&&ids.has(target.id)&&!target.deadUntil&&target.hp>0&&Math.hypot(o.x-target.x,o.y-target.y)<=700&&visibleShip168(target,target.id===meId,now);}
function shipLink171(c,a,b,t,code,level,alpha){
 const d=shipFx168[code];if(!d||![a.x,a.y,b.x,b.y,alpha].every(Number.isFinite))return;
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<4||len>850)return;const ux=dx/len,uy=dy/len,n=level===2?12:level===1?8:4;
 c.save();try{c.globalCompositeOperation='lighter';c.lineCap='round';
 const point=u=>{const off=Math.sin(u*Math.PI)*Math.sin(u*8+t*.003)*Math.min(18,len*.08);return {x:a.x+dx*u-uy*off,y:a.y+dy*u+ux*off};};
 c.beginPath();for(let i=0;i<=16;i++){const p=point(i/16);i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);}c.globalAlpha=alpha*.15;c.strokeStyle=d[0];c.lineWidth=12;c.stroke();c.globalAlpha=alpha*.75;c.strokeStyle=d[1];c.lineWidth=2.2;c.stroke();
 for(let i=0;i<n;i++){const u=(t/1000+i/n)%1,p=point(u),q=point(Math.max(0,u-.065)),f=Math.sin(Math.PI*u);c.beginPath();c.moveTo(q.x,q.y);c.lineTo(p.x,p.y);c.globalAlpha=alpha*f*.60;c.lineWidth=4;c.stroke();c.beginPath();c.arc(p.x,p.y,1.5+f*1.8,0,Math.PI*2);c.globalAlpha=alpha*f*.9;c.fillStyle='#f4fff5';c.fill();}
 }finally{c.restore();}
}
function offense172(c,R,t,code,level,alpha,phase){
 const tau=Math.PI*2,n=level===2?18:level===1?10:5,[base,bright]=shipFx168[code];
 const cycle=phase===null?(t/1100)%1:Math.max(0,Math.min(1,phase));
 c.save();try{
 function stroke(color,w,f){c.globalAlpha=Math.max(0,Math.min(1,alpha*f));c.strokeStyle=color;c.lineWidth=w;c.stroke();}
 function point(x,y,r,f){c.globalAlpha=alpha*f;c.fillStyle=bright;c.beginPath();c.arc(x,y,r,0,tau);c.fill();}
 function path(points,width,f){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));if(level)stroke(base,width*4,.14*f);stroke(bright,width,.85*f);}
 if(code==='singularity'||code==='singularity-ii'){
  const arms=level===2?5:3;
  for(let i=0;i<arms;i++){const a=i*tau/arms-t*.0018,pts=[];for(let j=0;j<=24;j++){const u=j/24,rr=R*(.32+u*1.15),q=a+u*2.8;pts.push({x:Math.cos(q)*rr,y:Math.sin(q)*rr*.88});}path(pts,2.4,.8);for(let j=0;j<4;j++){const u=(t/900+j/4+i*.16)%1,k=Math.floor((1-u)*24),p=pts[k];point(p.x,p.y,1.5+u*2,Math.sin(Math.PI*u));}}
  const pulse=Math.pow(1-cycle,3);if(level){light175(c,0,0,R*.78,base,'plasma',alpha*.38,t*.001);light175(c,0,0,R*1.25,base,'mist',alpha*.20,-t*.0005,1.1);}c.beginPath();c.arc(0,0,R*(.48+cycle*.65),0,tau);stroke(base,8,pulse*.25);stroke('#f3baff',1.8,pulse*.85);
 }else if(code==='weaken'){
  for(let i=0;i<8;i++){const a=i*tau/8+t*.00025,u=(t/1300+i*.14)%1,rr=R*(.8+.4*u),x=Math.cos(a)*rr,y=Math.sin(a)*rr;
   c.save();c.translate(x,y);c.rotate(a+Math.PI/2);path([{x:-9,y:3},{x:-3,y:-6},{x:3,y:5},{x:10,y:-3}],2.6,.8*(1-u));c.restore();
   const p={x:Math.cos(a)*rr*1.3,y:Math.sin(a)*rr*1.3};path([{x,y},p],1.7,(1-u)*.75);point(p.x,p.y,2,(1-u)*.8);}
 }else if(code==='jam'){
  for(let i=0;i<3;i++){const u=(cycle+i/3)%1,rr=R*(.55+u*1.4);c.beginPath();for(let j=0;j<=32;j++){const a=j*tau/32,r=rr+Math.sin(j*8.3+Math.floor(t/65))*3;j?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r);}if(level)stroke(base,8,(1-u)*.22);stroke(bright,2,(1-u)*.78);}
  for(let i=0;i<n;i++){const a=i*tau/n,u=(t/1050+i/n)%1,rr=R*(.65+u),x=Math.cos(a)*rr,y=Math.sin(a)*rr;path([{x:x*.65,y:y*.65},{x:x*.8-Math.sin(a)*7,y:y*.8+Math.cos(a)*7},{x,y}],1.8,(1-u)*.7);point(x,y,2,1-u);}
 }else if(code==='mark'||code==='recon'||code==='draw-fire'){
  const scan=code==='recon',taunt=code==='draw-fire',a=t*(scan?.0012:.0003);
  if(scan){const g=c.createConicGradient?.(a,0,0);if(g){g.addColorStop(0,bright+'00');g.addColorStop(.82,bright+'00');g.addColorStop(1,bright+'55');c.globalAlpha=alpha*.65;c.fillStyle=g;c.beginPath();c.arc(0,0,R*1.45,0,tau);c.fill();}path([{x:0,y:0},{x:Math.cos(a)*R*1.45,y:Math.sin(a)*R*1.45}],2,.85);}
  for(let i=0;i<(taunt?8:4);i++){const u=i*tau/(taunt?8:4)+(taunt?0:a),rr=R*(taunt?1.15:1);c.save();c.rotate(u);if(taunt){const x=rr*(.9+cycle*.3);path([{x:x+13,y:-7},{x,y:0},{x:x+13,y:7}],2.3,(1-cycle)*.85);}else{path([{x:rr-9,y:-11},{x:rr+6,y:-11},{x:rr+6,y:11},{x:rr-9,y:11}],2.1,.8);}c.restore();}
  c.beginPath();c.arc(0,0,R*(.8+cycle*.65),0,tau);stroke(base,5,(1-cycle)*.18);stroke(bright,1.4,(1-cycle)*.7);
 }
 }finally{c.restore();}
}
const offensiveCodes172=new Set(['singularity','singularity-ii','weaken','jam','mark','recon','draw-fire']);
const propulsionTrails173=new Map(),PROP_LIFE173=2200;
function propulsionSample173(history,x,y,heading,t,active){
 let a=history.filter(p=>t>=p.t&&t-p.t<PROP_LIFE173);if(!active)return a;
 if(![x,y,heading,t].every(Number.isFinite))return a;
 let last=a[a.length-1];if(last&&Math.hypot(x-last.x,y-last.y)>220){a=[];last=null;}
 if(!last||t-last.t>=65&&Math.hypot(x-last.x,y-last.y)>=9)a.push({x,y,heading,t});
 return a.slice(-26);
}
function propulsion173(c,R,t,code,level,alpha,heading){
 const fast=code==='afterburner',base=fast?'#ff5316':'#168fdd',bright=fast?'#ffe5a8':'#bbf7ff',n=level===2?18:level===1?10:5,L=R*(fast?2.8:2.2);
 c.save();try{c.rotate(heading);c.globalCompositeOperation='lighter';c.lineCap='round';
 for(const side of [-1,1]){const y=side*R*.22,x=-R*.42;
  const g=c.createLinearGradient(x,0,x-L,0);g.addColorStop(0,bright+'dd');g.addColorStop(.2,base+'99');g.addColorStop(1,base+'00');c.globalAlpha=alpha*.65;c.fillStyle=g;c.beginPath();c.moveTo(x,y-R*.14);c.quadraticCurveTo(x-L*.55,y-R*.30,x-L,y+Math.sin(t*.009+side)*R*.12);c.quadraticCurveTo(x-L*.4,y+R*.24,x,y+R*.14);c.closePath();c.fill();
  c.beginPath();c.moveTo(x,y);c.lineTo(x-L*.6,y+Math.sin(t*.008+side)*R*.07);c.globalAlpha=alpha*.24;c.strokeStyle=base;c.lineWidth=12;c.stroke();c.globalAlpha=alpha*.82;c.strokeStyle=bright;c.lineWidth=3;c.stroke();
 }
 for(let i=0;i<n;i++){const u=(t/1050+i/n)%1,x=-R*.5-u*L,y=Math.sin(i*2.4+t*.002)*R*(.13+u*.46),fade=Math.pow(1-u,.9),len=7+u*22;c.beginPath();c.moveTo(x-len,y);c.lineTo(x,y);c.globalAlpha=alpha*fade*.18;c.strokeStyle=base;c.lineWidth=6;c.stroke();c.globalAlpha=alpha*fade*.8;c.strokeStyle=bright;c.lineWidth=1.8;c.stroke();c.globalAlpha=alpha*fade*.9;c.fillStyle=bright;c.beginPath();c.arc(x,y,1+fade*1.6,0,Math.PI*2);c.fill();}
 }finally{c.restore();}
}
function cloak173(c,R,t,level,alpha){
 const n=level===2?10:level===1?6:3,tau=Math.PI*2;
 c.save();try{c.globalCompositeOperation='lighter';c.lineCap='round';
 for(let i=0;i<n;i++){const u=(t/1600+i/n)%1,a=i*2.39996-t*.0005,rr=R*(.8+.15*Math.sin(u*tau)),x=Math.cos(a)*rr,y=Math.sin(a)*rr*.72,f=Math.sin(Math.PI*u);c.beginPath();c.moveTo(x-5*Math.sin(a),y+5*Math.cos(a));c.lineTo(x,y);c.globalAlpha=alpha*f*.30;c.strokeStyle='#c8e5ff';c.lineWidth=1.2;c.stroke();}
 c.beginPath();c.ellipse(0,0,R,R*.66,0,0,tau);c.globalAlpha=alpha*.10;c.strokeStyle='#9fb5dc';c.lineWidth=1;c.stroke();
 }finally{c.restore();}
}
function drawPropulsionTrails173(t,now,level,visible){
 const seen=new Set();
 for(const o of visible){const v=entities.get('p'+o.id);if(!v)continue;for(const code of ['travel','afterburner']){if(!(o.abilities?.[code]?.until>now)||!intersectsViewport(screen(v.x,v.y),200))continue;const key=JSON.stringify([o.id,code]);seen.add(key);propulsionTrails173.set(key,propulsionSample173(propulsionTrails173.get(key)||[],v.x,v.y,v.a,t,true));}}
 for(const [key,h] of propulsionTrails173){const [id,code]=JSON.parse(key),v=entities.get('p'+id);if(!visibleShip168(v?.data,id===meId,now)){propulsionTrails173.delete(key);continue;}const a=seen.has(key)?h:propulsionSample173(h,0,0,0,t,false);if(!a.length){propulsionTrails173.delete(key);continue;}propulsionTrails173.set(key,a);
 const base=code==='afterburner'?'#ff6322':'#209fe8',bright=code==='afterburner'?'#ffdca2':'#b8f8ff';
 ctx.save();try{ctx.globalCompositeOperation='lighter';ctx.lineCap='round';for(let i=1;i<a.length;i++){const e=a[i],prev=a[i-1],f=Math.max(0,1-(t-e.t)/PROP_LIFE173),p=screen(e.x,e.y),q=screen(prev.x,prev.y);if(!segmentIntersectsViewport(p,q,W,H,60))continue;for(const side of [-1,1]){const boosted=code==='afterburner',shift=side*(boosted?24:8),rear=boosted?37:0;
const x=p.x-Math.sin(e.heading)*shift-Math.cos(e.heading)*rear,y=p.y+Math.cos(e.heading)*shift-Math.sin(e.heading)*rear;
const xx=q.x-Math.sin(prev.heading)*shift-Math.cos(prev.heading)*rear,yy=q.y+Math.cos(prev.heading)*shift-Math.sin(prev.heading)*rear;ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(x,y);if(level){ctx.globalAlpha=f*.15;ctx.strokeStyle=base;ctx.lineWidth=14;ctx.stroke();}ctx.globalAlpha=f*(boosted?.86:.50);ctx.strokeStyle=bright;ctx.lineWidth=boosted?4:2.5;ctx.stroke();}}}finally{ctx.restore();}
 }
}

const shipEffectDefsRC069=Object.freeze({
 'weaken':['diminisher',27],
 'fortress':['sentinel',38],
 'nano-repair':['solace',27],
 'prism':['spectrum',35],
 'singularity':['venom',35],
 'singularity-ii':['venom',35]
});

const shipEffectFramesRC069=new Map();

function loadShipEffectsRC069(){
 if(window.ggVisualTheme?.current()!=='classic')return;

 for(const [code,[ship,count]] of Object.entries(shipEffectDefsRC069)){
  if(shipEffectFramesRC069.has(code))continue;

  const frames=[];

  for(let i=1;i<=count;i++){
   const img=new Image();
   img.decoding='async';
   img.src='./assets/ship-effects-rc069/'+ship+'/'+String(i).padStart(3,'0')+'.webp';
   frames.push(img);
  }

  shipEffectFramesRC069.set(code,frames);
 }
}

function drawShipEffectRC069(c,p,r,t,code,alpha,phase){
 if(window.ggVisualTheme?.current()!=='classic')return false;
 if(!Object.prototype.hasOwnProperty.call(shipEffectDefsRC069,code))return false;

 if(!shipEffectFramesRC069.has(code))
  loadShipEffectsRC069();

 const frames=shipEffectFramesRC069.get(code);
 if(!frames?.length)return false;

 const mobile=document.documentElement.dataset.ggDevice==='mobile';
 const fps=mobile?12:24;

 const index=Number.isFinite(phase)
  ?Math.min(frames.length-1,Math.max(0,Math.floor(phase*frames.length)))
  :Math.floor(t*fps/1000)%frames.length;

 const img=frames[index];

 if(!img?.complete||!img.naturalWidth)return false;

 const size=Math.max(90,r*2.6);
 const scale=size/Math.max(img.naturalWidth,img.naturalHeight);
 const w=img.naturalWidth*scale;
 const h=img.naturalHeight*scale;

 c.save();
 try{
  c.globalAlpha*=Math.min(1,alpha);
  c.globalCompositeOperation='source-over';
  c.drawImage(img,p.x-w/2,p.y-h/2,w,h);
 }finally{
  c.restore();
 }

 return true;
}

window.addEventListener('gg:visualTheme',loadShipEffectsRC069);
setTimeout(loadShipEffectsRC069,500);

function shipFxDraw168(c,p,r,t,code,level,alpha=1,heading=0,phase=null){
 const d=shipFx168[code];if(!d||![p.x,p.y,r,t,alpha].every(Number.isFinite)||r<=0||alpha<=0)return;
 const [base,bright,kind]=d,R=Math.max(20,r),tau=Math.PI*2,n=level===2?18:level===1?10:4;
 if(drawShipEffectRC069(c,p,R,t,code,alpha,phase))return;
 const retro80=window.ggVisualTheme?.current()==='classic'&&window.ggLocalPack;
 if(retro80?.has('impact:ability:'+code)&&retro80.drawExact){
  c.save();try{c.translate(p.x,p.y);c.globalAlpha*=Math.min(1,alpha);const opts={width:R*2,height:R*2,time:t};const key='impact:ability:'+code;const rendered=Number.isFinite(phase)?retro80.drawProgress(c,key,phase,opts):retro80.drawExact(c,key,opts);if(rendered)return;}finally{c.restore();}
 }
 c.save();try{c.translate(p.x,p.y);c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
 function stroke(color,w,f){c.globalAlpha=Math.min(1,alpha*f);c.strokeStyle=color;c.lineWidth=w;c.stroke();}
 function dot(x,y,rr,f){c.globalAlpha=Math.min(1,alpha*f);c.fillStyle=bright;c.beginPath();c.arc(x,y,rr,0,tau);c.fill();}
 function arc(rr,a,b,w,f){c.beginPath();c.arc(0,0,rr,a,b);if(level)stroke(base,w*3,f*.16);stroke(bright,w,f);}
 if(offensiveCodes172.has(code)){offense172(c,R,t,code,level,alpha,phase);
 }else if(kind==='heal'||kind==='pod'){
  for(let i=0;i<n;i++){const u=phase===null?(t/1400+i/n)%1:phase,a=i*2.39996+t*.0007,q=orbit163(a,R*(.65+.35*u),.58,.4),y=q.y-u*R*.7,fade=Math.sin(Math.PI*u),r=3+q.depth*2;
   c.beginPath();c.moveTo(q.x-r,y);c.lineTo(q.x+r,y);c.moveTo(q.x,y-r);c.lineTo(q.x,y+r);if(level)stroke(base,7,fade*.22);stroke(bright,2.1,fade*.88);dot(q.x,y+9,1.3,fade*.65);}
  if(kind==='pod'){c.beginPath();c.ellipse(0,0,R,R*.58,.15,0,tau);stroke(base,8,.12);stroke(bright,1.5,.7);arc(R*.35,0,tau,2,.72);}
 }else if(kind==='speed'){
  propulsion173(c,R,t,code,level,alpha,heading);
 }else if(['armor','shield','prism','link'].includes(kind)){
  defenseSurface171(c,R,t,code,level,alpha);
  const sides=kind==='armor'?6:kind==='prism'?8:12;
  for(let i=0;i<sides;i++){const a=i*tau/sides+t*.00025,b=a+tau/sides*.84;c.beginPath();c.moveTo(Math.cos(a)*R,Math.sin(a)*R);c.lineTo(Math.cos(b)*R,Math.sin(b)*R);if(level)stroke(base,8,.24);stroke(kind==='prism'?['#bda2ff','#76e7ff','#ffd1a0'][i%3]:bright,2.2,.8);}
  for(let i=0;i<3;i++){c.beginPath();c.ellipse(0,0,R,R*(.35+i*.12),t*.00024+i*tau/3,0,tau);stroke(bright,1.2,.48);}
 }else if(['mark','scan','taunt'].includes(kind)){
  const u=phase===null?(t/1250)%1:phase;arc(R*(.55+.7*u),0,tau,1.7,(1-u)*.8);for(let i=0;i<4;i++){c.save();c.rotate(i*tau/4+t*.00025);c.beginPath();c.moveTo(R*.85,-R*.18);c.lineTo(R,-R*.18);c.lineTo(R,R*.18);c.lineTo(R*.85,R*.18);stroke(bright,2.2,.85);c.restore();}
 }else if(kind==='cloak'){
  cloak173(c,R,t,level,alpha);
 }else{
  for(let i=0;i<n;i++){const u=(t/1050+i/n)%1,a=i*tau/n+t*.001*(kind==='vortex'?-1:1),q=orbit163(a,R*(.4+.65*u),.63,i*.13),old=orbit163(a-.5,R*(.4+.55*u),.63,i*.13);c.beginPath();c.moveTo(old.x,old.y);c.lineTo(q.x,q.y);if(level)stroke(base,7,.20);stroke(bright,1.8,.72);dot(q.x,q.y,1.5+q.depth,.7);}
 }
 if(kind!=='speed'&&kind!=='cloak')shipPolish170(c,R,t,kind,base,bright,level,alpha,heading);
 }finally{c.restore();}
}
function fxLevel174(detail,mode,quality,load,own){const cap=quality==='low'||detail<.35?0:mode===2&&detail>.6?2:1;return own?cap:load>20?0:load>10?Math.min(cap,1):cap;}
function activeShipCodes174(o,now){return Object.entries(o?.abilities||{}).filter(([code,a])=>shipFx168[code]&&Number(a?.until)>now);}
function planShipFx174(players,own,now,level,locate,inView){
 const rows=[];
 for(const o of players){if(!visibleShip168(o,o.id===own,now))continue;const active=activeShipCodes174(o,now);if(!active.length)continue;
  const v=locate('p'+o.id);if(!v)continue;
  const local=o.id===own,near=inView(v.x,v.y,220),relevant=local||near||active.some(([code,a])=>{if(code==='repair-pod')return Number.isFinite(a.x)&&Number.isFinite(a.y)&&inView(a.x,a.y,440);if(['mark','weaken','singularity','singularity-ii','repair-hp','repair-shield'].includes(code)){const target=locate('n'+a.target)||locate('p'+a.target);return !!target&&inView(target.x,target.y,170);}return false;});
  if(relevant)rows.push({o,v,active,local,near});
 }
 rows.sort((a,b)=>Number(b.local)-Number(a.local)||Number(b.near)-Number(a.near));
 const load=rows.reduce((n,r)=>n+r.active.length,0),limit=level===2?12:level===1?8:4;
 return {rows:rows.slice(0,limit),load,eligible:rows.length};
}
let fxStats174={eligible:0,rendered:0,active:0,localLevel:0,remoteLevel:0};
window.gg174FxStats=()=>({...fxStats174});
function drawShipAbilities168(t){
 const now=Date.now(),detail=combatDetail143(),mode=techVolumeMode156(detail),level=mode===2&&detail>.6?2:detail>.35&&quality!=='low'?1:0;
 const plan=planShipFx174(state.players,meId,now,level,k=>entities.get(k),(x,y,pad)=>intersectsViewport(screen(x,y),pad));
 const remoteLevel=fxLevel174(detail,mode,quality,plan.load,false),localLevel=fxLevel174(detail,mode,quality,plan.load,true);
 fxStats174={eligible:plan.eligible,rendered:plan.rows.length,active:plan.load,localLevel,remoteLevel};
 const visible=plan.rows.map(r=>r.o);
 drawPodFields170(t,now,level,visible);
 drawPropulsionTrails173(t,now,remoteLevel,visible);
 const seen=new Set();
 for(const row of plan.rows){const {o,v}=row,p=screen(v.x,v.y),level=row.local?localLevel:remoteLevel;
  const active=row.active.slice(0,4);
  for(const [code,a] of active){const kind=shipFx168[code][2],alpha=Math.min(1,Math.max(0,(a.until-now)/450))*.78/Math.sqrt(active.length);
   let q=p;if(code==='repair-pod')continue;else if(code==='singularity'||code==='singularity-ii'||code==='weaken'||code==='mark'){const target=entities.get('n'+a.target)||entities.get('p'+a.target);if(target&&(target.data?.ship?visibleShip168(target.data,target.data.id===meId,now):!target.data?.deadUntil))q=screen(target.x,target.y);else continue;}
   if((code==='singularity'||code==='singularity-ii')&&segmentIntersectsViewport(p,q,W,H,60))shipLink171(ctx,p,q,t,code,level,alpha*.52);
 // GG_RC132_DUAL_AURA
 if(['singularity','singularity-ii','weaken'].includes(code)){
  const target132=entities.get('n'+a.target)||entities.get('p'+a.target);
  if(target132&&!target132.data?.deadUntil){
   const name132=code==='weaken'?'diminisher':'venom';
   const count132=code==='weaken'?27:35;

   const cache132=window.gg132AuraFrames??=new Map();

   if(!cache132.has(name132)){
    const frames=[];
    for(let i=1;i<=count132;i++){
     const img=new Image();
     img.src='/assets/ship-effects-rc069/'+name132+'/'+String(i).padStart(3,'0')+'.webp';
     frames.push(img);
    }
    cache132.set(name132,frames);
   }

   const frames132=cache132.get(name132);
   const frame132=frames132[Math.floor(t/45)%count132];

   const draw132=(point,size,angle)=>{
    if(!intersectsViewport(point,size))return;
    ctx.save();
    ctx.translate(point.x,point.y);
    ctx.rotate(Number.isFinite(angle)?angle:0);
    // GG_RC1322_CYBORG
    ctx.globalAlpha=code==='singularity-ii'?1:Math.min(1,Math.max(.35,alpha));
    ctx.globalCompositeOperation='screen';

    if(frame132?.complete&&frame132.naturalWidth){
     if(code==='singularity-ii'){
      ctx.filter='hue-rotate(65deg) brightness(1.8) saturate(1.35)';
     }
     ctx.drawImage(frame132,-size/2,-size/2,size,size);
    }else{
     shipFxDraw168(ctx,{x:0,y:0},size*.48,t,code,level,.75,0,0);
    }

    ctx.restore();
   };

   draw132(p,code==='singularity-ii'?220:150,0);
   draw132(q,code==='singularity-ii'?
    (target132.data?.type==='boss'?300:220):
    (target132.data?.type==='boss'?220:150),target132.a);
  }
 }
 
   const ids=(code==='protect'||code==='repair-hp'||code==='repair-shield')?shipGroupMembers171(groupState,o.id):null;
   if(code==='repair-hp'||code==='repair-shield'){const ally=entities.get('p'+a.target);if(shipAlly171(o,ally?.data,ids,now)){q=screen(ally.x,ally.y);if(segmentIntersectsViewport(p,q,W,H,60))shipLink171(ctx,p,q,t,code,level,alpha);}}
   if(code==='protect'&&ids?.size){for(const ally of state.players.filter(other=>shipAlly171(o,other,ids,now)).slice(0,level===2?5:3)){const av=entities.get('p'+ally.id);if(!av)continue;const z=screen(av.x,av.y);if(segmentIntersectsViewport(p,z,W,H,60))shipLink171(ctx,p,z,t,code,level,alpha*.6);}}
   if(intersectsViewport(q,170))shipFxDraw168(ctx,q,kind==='speed'?38:['armor','shield','prism','link'].includes(kind)?53:offensiveCodes172.has(code)?60:46,t,code,level,alpha,v.a);
   if(level&&['heal','shield'].includes(kind)&&intersectsViewport(p,100)){const key=JSON.stringify([o.id,code]);seen.add(key);shipTrails168.set(key,trailSample163(shipTrails168.get(key)||[],v.x,v.y,t,true));}
  }
 }
 for(const [key,h] of shipTrails168){const [id,code]=JSON.parse(key),v=entities.get('p'+id);if(!visibleShip168(v?.data,id===meId,now)){shipTrails168.delete(key);continue;}const a=seen.has(key)?h:trailSample163(h,0,0,t,false);if(!a.length){shipTrails168.delete(key);continue;}shipTrails168.set(key,a);ctx.save();try{ctx.globalCompositeOperation='lighter';for(const e of a){const f=1-(t-e.t)/1750,q=screen(e.x,e.y);if(!intersectsViewport(q,30))continue;ctx.globalAlpha=f*.48;ctx.fillStyle=shipFx168[code][1];ctx.beginPath();ctx.arc(q.x,q.y-(1-f)*16,1+f*2,0,Math.PI*2);ctx.fill();}}finally{ctx.restore();}}
 pruneEffects(shipBursts168,t,1450);for(const e of shipBursts168){if(e.code==='repair-pod')continue;const v=entities.get('p'+e.id);if(!visibleShip168(v?.data,e.id===meId,now))continue;const f=(t-e.born)/1450;let q=screen(v.x,v.y);if(['singularity','singularity-ii','weaken','mark'].includes(e.code)){const id=v.data.abilities?.[e.code]?.target,target=entities.get('n'+id)||entities.get('p'+id);if(!target||target.data?.deadUntil||target.data?.ship&&!visibleShip168(target.data,target.data.id===meId,now))continue;q=screen(target.x,target.y);}if(e.code==='nano-repair')for(const id of e.healed||[]){const ally=entities.get('p'+id);if(!visibleShip168(ally?.data,id===meId,now))continue;const at=screen(ally.x,ally.y);if(intersectsViewport(at,150))shipFxDraw168(ctx,at,28+f*45,t,e.code,level,(1-f)*.55,ally.a,f);}if(intersectsViewport(q,150))shipFxDraw168(ctx,q,28+f*45,t,e.code,level,(1-f)*.55,v.a,f);}
}

// GG_RC117_TEXTURE_ENGINE
const gg117Textures=new Map();

function gg117Draw(c,name,x,y,size,alpha=1,angle=0){
 if(!Number.isFinite(size)||size<=0)return false;
 if(!Number.isFinite(alpha)||alpha<=0)return false;

 let img=gg117Textures.get(name);

 if(!img){
  img=new Image();
  img.src='./assets/effects-rc117/'+name+'.png?v=117';
  gg117Textures.set(name,img);
 }

 if(!img.complete||!img.naturalWidth)return false;

 c.save();
 try{
  c.globalCompositeOperation='lighter';
  c.globalAlpha=Math.min(1,alpha);
  c.translate(x,y);
  c.rotate(angle);
  c.drawImage(img,-size/2,-size/2,size,size);
 }finally{c.restore();}

 return true;
}

function drawTech153(t){
 pruneEffects(techEffects153,t,1800);const detail=quality==='low'?0:Math.min(combatDetail143(),techEffects153.length>9?.4:1),count=detail>.6?36:12;
 for(const e of techEffects153){
  const v=entities.get('p'+e.id);if(v?.data?.cloaked&&e.id!==meId)continue;
  const p=screen(v?.x??e.x,v?.y??e.y),drain=e.code==='energy-leech'&&Number.isFinite(e.tx)&&Number.isFinite(e.ty),life=drain?1300:1800,f=(t-e.born)/life;if(f<0||f>=1)continue;
  const q=drain?screen(e.tx,e.ty):p,a=1-f;if(!intersectsViewport(p,190)&&!intersectsViewport(q,190))continue;
  
   const gg117Name={
    'backup-shields':'shield_build_up_gradient',
    'battle-repair':'aegis-repair-cross_glow_256',
    'energy-leech':'leech_cloud',
    'precision-targeter':'mark_target'
   }[e.code];

   if(gg117Name&&gg117Draw(
      ctx,gg117Name,p.x,p.y,
      90+f*110,a*.85,t*.0005
   )&&!drain)continue;

   if(e.code==='backup-shields'&&drawRetroEffect82(ctx,'impact:backup-shields:rc82',p.x,p.y,218,retroFrame82(f,40,20)))continue;
  const color=e.code==='backup-shields'?'#65dcff':e.code==='battle-repair'?'#62f4a9':e.code==='energy-leech'?'#d98bff':'#ffd378',tau=Math.PI*2;
  const mode=techVolumeMode156(detail),volumetric=!drain&&volume156.draw(ctx,e.code,p.x,p.y,e.code==='backup-shields'?24+90*(1-f):42+45*f,t,mode,mode===2?a*.66:a);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  if(detail>.35){light175(ctx,p.x,p.y,32+f*32,color,'plasma',a*.27,t*.0004);if(drain)light175(ctx,q.x,q.y,22+f*18,color,'halo',a*.35);}
  if(drain){drawDrain160(ctx,q,p,t,f,detail);if(detail>.35&&mode!==0)detail163(ctx,q,12+f*9,t,'energy-leech',fxLevel163(mode,detail),a*.55,f);
  }else{
   const reserve=e.code==='backup-shields',waves=mode===2&&volumetric?1:detail>.6?4:2,opacity=mode===2&&volumetric?.30:1;if(reserve&&detail>.35&&mode!==0)detail163(ctx,p,18+(1-f)*95,t,e.code,fxLevel163(mode,detail),.85,f);
   for(let i=0;i<waves;i++){const u=(f-i*.10)/(1-i*.10);if(u<0||u>1)continue;const rr=reserve?18+(1-u)*100:18+u*110,fade=a*(1-u*.6)*opacity;ctx.beginPath();ctx.arc(p.x,p.y,rr,0,tau);ctx.globalAlpha=fade*.22;ctx.strokeStyle=color;ctx.lineWidth=11;ctx.stroke();ctx.globalAlpha=fade*.85;ctx.lineWidth=2.4;ctx.stroke();ctx.globalAlpha=fade*.8;ctx.strokeStyle='#eaffff';ctx.lineWidth=1;ctx.stroke();}
   for(let i=0;i<count;i++){const angle=i*tau/count+t*.0004,rr=reserve?12+(1-f)*(45+i%5*12):18+f*(45+i%5*12),x=p.x+Math.cos(angle)*rr,y=p.y+Math.sin(angle)*rr;
    ctx.globalAlpha=a*.9*opacity;ctx.strokeStyle=i%4||mode===2?color:'#eaffff';ctx.lineWidth=i%4?1.4:2.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(angle)*9,y+Math.sin(angle)*9);ctx.stroke();}
  }
  ctx.restore();
 }
}
socket.on('gg143:shieldStart',e=>{if(joined&&Number.isFinite(e?.x)&&Number.isFinite(e?.y))(window.ggCombatAudio?.technology?window.ggCombatAudio.technology('ISH-01',e.x,e.y,camera,e.id===meId):window.ggCombatAudio?.impact?.('shield',e.x,e.y,camera,e.id===meId));});
socket.on('gg143:empUnlock',e=>{if(selected===e?.id){resetCombatSync();selected=null;attacking=false;notice('EMP: objetivo perdido durante 5 s');}});
socket.on('v18:mineBlast',e=>{if(joined&&Number.isFinite(e?.radius)&&e.radius>0){appendEffect(mineEffects,e,SPECIAL_FX_LIFE152,128);if(e.code==='SMB-01'||e.code==='EMP-01')(window.ggCombatAudio?.technology?window.ggCombatAudio.technology(e.code,e.x,e.y,camera,false):window.ggCombatAudio?.impact?.(e.code==='SMB-01'?'death':'shield',e.x,e.y,camera));}});
let empPending=false;
window.gg120Sell=data=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v120:cbsSell',data,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Comercio no disponible'));else resolve(r);});});
let ubaFlight=null,ubaPreviousWorld=null,ubaBanner=null,ubaMatch=null,ubaPilots=[];
function ubaEnemy(id){const own=ubaPilots.find(p=>p.id===meId),other=ubaPilots.find(p=>p.id===id);return !!own&&!!other&&own.team!==other.team;}
let ubaAnnouncement=null,ubaAnnouncementTimer=null,ubaLastAnnouncement='';
function announceUba(text){clearTimeout(ubaAnnouncementTimer);ubaAnnouncement?.remove();const n=document.createElement('div');n.setAttribute('role','status');n.style.cssText='position:fixed;top:44%;left:50%;transform:translate(-50%,-50%);z-index:10000;pointer-events:none;text-align:center;color:#ffe5a0;font:900 clamp(32px,7vw,84px) Arial,sans-serif;color:#ffdc73;text-shadow:0 3px 3px #170e00,0 0 22px #fac44e,0 0 35px #a3690d;background:rgba(12,16,24,.9);border:2px solid #f0c76b;padding:18px 34px;border-radius:8px;max-width:94vw;white-space:normal;letter-spacing:1px';n.textContent=text;document.body.append(n);ubaAnnouncement=n;ubaAnnouncementTimer=setTimeout(()=>{n.remove();if(ubaAnnouncement===n)ubaAnnouncement=null;},3000);}
socket.on('v129:arena',arena=>{
 if(arena&&!arena.closed){
  if(!ubaPreviousWorld)ubaPreviousWorld=world;
  world={...world,w:arena.width,h:arena.height};
  if(!ubaFlight||ubaFlight.round!==arena.round){dest=null;selected=null;attacking=false;}
  ubaFlight=arena;
  ubaPilots=arena.fighters.map(({id,name,team,maxHp,maxShield})=>({id,name,team,maxHp,maxShield}));
  const fighter=arena.fighters.find(p=>p.id===meId);
  if(fighter?.ammo&&fighter.stock!=null&&ammoStock[fighter.ammo]!==fighter.stock){
   ammoStock[fighter.ammo]=fighter.stock;syncAmmoButtons();
  }
 }else if(ubaPreviousWorld){
  ubaFlight=null;
  if(!arena){world=ubaPreviousWorld;ubaPreviousWorld=null;}
 }
 window.dispatchEvent(new CustomEvent('gg129:arena',{detail:arena}));
});
socket.on('disconnect',()=>{if(ubaPreviousWorld)world=ubaPreviousWorld;ubaPreviousWorld=ubaFlight=null;});
function updateUbaFlightBanner(){
 if(!ubaPreviousWorld){ubaBanner?.root.remove();ubaBanner=null;return;}
 if(!ubaBanner){
  const root=document.createElement('section');
  root.className='gg-uba-scoreboard';root.setAttribute('aria-label','Marcador UBA');
  const pilot=()=>{
   const cell=document.createElement('div');cell.className='gg-uba-pilot';
   const name=document.createElement('strong'),wins=document.createElement('small');
   const hp=document.createElement('progress'),shield=document.createElement('progress');
   hp.className='gg-uba-hp';hp.setAttribute('aria-label','Vida');
   shield.className='gg-uba-shield';shield.setAttribute('aria-label','Escudo');
   cell.append(name,hp,shield,wins);
   return {cell,name,hp,shield,wins};
  };
  const left=pilot(),right=pilot(),center=document.createElement('div');
  center.className='gg-uba-round';
  const round=document.createElement('strong'),timer=document.createElement('small');
  center.append(round,timer);root.append(left.cell,center,right.cell);document.body.append(root);
  ubaBanner={root,pilots:[left,right],round,timer};
 }
 const {pilots,round,timer}=ubaBanner;
 const ownTeam=ubaPilots.find(p=>p.id===meId)?.team??0;
 const order=[ownTeam,1-ownTeam],size=ubaMatch?.teamSize||Math.max(1,ubaPilots.length/2);
 for(const [i,panel] of pilots.entries()){
  const team=order[i],members=ubaPilots.filter(p=>p.team===team),live=members.map(e=>state.players.find(p=>p.id===e.id)).filter(Boolean);
  const living=live.filter(p=>p.hp>0);
  setHudText(panel.name,size===1?(members[0]?.name||'-'):(i===0?'TU EQUIPO':'RIVALES')+' '+living.length+'/'+size);
  setHudText(panel.wins,'Rondas ganadas: '+(ubaMatch?.score?.[team]??0));
  for(const [bar,value,max] of [[panel.hp,living.reduce((n,p)=>n+(p.hp||0),0),members.reduce((n,e)=>n+(live.find(p=>p.id===e.id)?.maxHp||e.maxHp||0),0)],[panel.shield,living.reduce((n,p)=>n+(p.shield||0),0),members.reduce((n,e)=>n+(live.find(p=>p.id===e.id)?.maxShield||e.maxShield||0),0)]]){
   const limit=Math.max(1,max||0);if(bar.max!==limit)bar.max=limit;setHudValue(bar,Math.max(0,Math.min(limit,value||0)));
  }
 }
 const countdown=ubaMatch?.phase==='countdown'?ubaMatch.until:null;
 const deadline=countdown||(['fight','between'].includes(ubaMatch?.phase)?ubaMatch.until:null);
 setHudText(round,'UBA '+size+'v'+size+' | Ronda '+(ubaMatch?.round??ubaFlight?.round??1)+(state.players.find(p=>p.id===meId)?.hp<=0?' | ESPECTADOR':''));
 if(deadline){
  const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  setHudText(timer,(countdown?'Salida en ':ubaMatch?.phase==='between'?'Siguiente ronda en ':'')+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
 }else setHudText(timer,ubaMatch?.phase==='finished'?(ubaMatch.winner==='you'?'Victoria':'Derrota'):'Entre rondas');
}
window.gg136InvasionCommand=data=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(3000).emit('v136:invasionCommand',data,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Acción no disponible'));else resolve(r);});});
socket.on('v136:invasionState',state=>window.dispatchEvent(new CustomEvent('gg136:invasionState',{detail:state})));
window.gg135Invasion=data=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v135:invasion',data,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Invasión no disponible'));else resolve(r);});});
socket.on('v135:invasion',state=>window.dispatchEvent(new CustomEvent('gg135:invasion',{detail:state})));
window.gg127UBA=data=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v127:uba',data,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Sala UBA no disponible'));else resolve(r);});});
socket.on('v127:ubaState',state=>{const next=state.match;const previous=ubaMatch;ubaMatch=next;if(next&&['fight','between','finished'].includes(next.phase)){const key=next.id+':'+next.round+':'+next.phase+':'+next.until;if(key!==ubaLastAnnouncement){ubaLastAnnouncement=key;if(next.phase==='fight'&&previous?.phase!=='fight')announceUba('\u00a1COMIENCEN!');else if(next.phase==='between'){dest=null;selected=null;attacking=false;announceUba(next.roundWinner==='draw'?'EMPATE - REPETIR RONDA':next.roundWinner==='you'?'RONDA GANADA':'RONDA PERDIDA');}else if(next.phase==='finished'){dest=null;selected=null;attacking=false;announceUba(next.winner==='you'?'\u00a1VICTORIA!':next.winner==='opponent'?'DERROTA':'EMPATE');}}}window.dispatchEvent(new CustomEvent('gg127:ubaState',{detail:state}));});
window.gg116Shot=data=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v116:cbsShot',data,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Disparo no disponible'));else{cbsPoll=0;resolve(r);}});});
window.gg115CBS=data=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v115:cbs',data,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Estación no disponible'));else resolve(r);});});
window.gg115Map=()=>state.map;
window.gg115Travel=a=>{if(!joined||state.map!==a.map)throw Error('Viaja primero al sector '+a.map);sendMove(a.x,a.y);};
let cbsMarkers=[],cbsMarkerMap=null,cbsPoll=0,cbsLoading=false;
function refreshCBS(t){
 if(!joined||cbsLoading||!state.map||gateState.inside)return;
 if(cbsMarkerMap===state.map&&t<cbsPoll)return;
 const map=state.map;if(cbsMarkerMap!==map)cbsMarkers=[];cbsMarkerMap=map;cbsPoll=t+15000;cbsLoading=true;
 fetch('/api/v13/stations',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('CBS');return r.json();}).then(d=>{if(state.map===map)cbsMarkers=d.asteroids.filter(a=>a.map===map);}).catch(()=>{}).finally(()=>{cbsLoading=false;});
}
function drawCBS(t){
 refreshCBS(t);if(cbsMarkerMap!==state.map||gateState.inside)return;
 for(const a of cbsMarkers){const p=screen(a.x,a.y);if(p.x<-120||p.x>W+120||p.y<-120||p.y>H+120)continue;
 ctx.save();ctx.translate(p.x,p.y);const color=a.station?.state==='protected'?'#8dc5ff':a.station?'#e7bb67':'#aaa5a0';
 if(a.station&&window.ggCBSVisual?.drawStation){window.ggCBSVisual.drawStation(ctx,a.station.modules||[],color);}else if(a.station&&window.ggVisualTheme?.current()==='classic'&&window.ggClassicArt?.station){window.ggClassicArt.station(ctx,color);}else{ctx.fillStyle='#2c2930';ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<10;i++){const ang=i*Math.PI/5,r=38+(i%2)*10;const x=Math.cos(ang)*r,y=Math.sin(ang)*r;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();}
 if(a.station?.state==='protected'){ctx.strokeStyle='#70baff90';ctx.beginPath();ctx.arc(0,0,82,0,Math.PI*2);ctx.stroke();}
 ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(a.station?'CBS ['+a.station.clan_tag+']':'Asteroide libre',0,99);ctx.restore();}
}
window.gg114Bid=data=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v114:bid',data,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Puja no disponible'));else resolve(r);});});
socket.on('gg:boosterTimes',detail=>window.dispatchEvent(new CustomEvent('gg:boosterTimes',{detail})));
window.gg112Booster=data=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Object.assign(Error('Conéctate primero'),{retryable:true}));socket.timeout(8000).emit('v112:booster',data,(err,r)=>{if(err||!r?.ok)reject(Object.assign(Error(r?.error||'No se pudo confirmar el booster'),{retryable:!!err||r?.retryable===true||!r?.status,status:r?.status}));else resolve(r);});});
window.gg110Emp=()=>new Promise((resolve,reject)=>{if(!joined||!socket.connected)return reject(Error('Conéctate primero'));if(empPending)return reject(Error('EMP pendiente'));empPending=true;socket.timeout(8000).emit('v110:emp',(err,r)=>{empPending=false;if(err||!r?.ok)reject(Error(r?.error||'EMP no disponible'));else resolve(r);});});
window.gg18Mine=code=>new Promise((resolve,reject)=>{if(!joined)return reject(Error('Conéctate primero'));socket.timeout(8000).emit('v18:mine',code,(err,r)=>{if(err||!r?.ok)reject(Error(r?.error||'Mina no disponible'));else resolve(r);});});
const SPECIAL_FX_LIFE152=2200;
function specialLife152(code){return code==='EMP-01'?2100:code==='SMB-01'?2200:650;}
function premiumBlast144(c,e,q,f,t,level,classic,targets){
 const kamikaze=e.code==='PET-KAMI';
 const emp=e.code==='EMP-01',tau=Math.PI*2,rad=Math.max(1,e.radius),r=Math.max(1,rad*(1-Math.pow(1-f,1.8))),fade=Math.pow(1-f,1.15),seed=(e.x+e.y)*.013;
 const rnd=i=>{const n=Math.sin(i*127.1+seed*311.7)*43758.5453;return n-Math.floor(n);};
 function ring(rr,w,color,a,start=0,end=tau){c.globalAlpha=Math.max(0,Math.min(1,a));c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,Math.max(.1,rr),start,end);c.stroke();}
 function glow(x,y,rr,stops,a){if(rr<.5||a<=0)return;const g=c.createRadialGradient(x,y,0,x,y,rr);for(const [pos,col] of stops)g.addColorStop(pos,col);c.globalAlpha=Math.min(1,a);c.fillStyle=g;c.fillRect(x-rr,y-rr,2*rr,2*rr);}
 function bolt(x0,y0,x1,y1,i,alpha){const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);if(len<1)return;const step=level===2?9:6,phase=Math.floor(t/42);c.beginPath();c.moveTo(x0,y0);for(let j=1;j<step;j++){const u=j/step,jitter=(rnd(i*31+j+phase*7)-.5)*Math.min(65,len*.42)*Math.sin(Math.PI*u);c.lineTo(x0+dx*u-dy/len*jitter,y0+dy*u+dx/len*jitter);}c.lineTo(x1,y1);c.globalAlpha=alpha*.24;c.strokeStyle='#326aff';c.lineWidth=classic?6:13;c.stroke();c.globalAlpha=alpha*.7;c.strokeStyle='#43bfff';c.lineWidth=classic?3:6;c.stroke();c.globalAlpha=alpha;c.strokeStyle='#f3ffff';c.lineWidth=1.4;c.stroke();}
 c.save();c.translate(q.x,q.y);c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
 if(emp){
  const blue=[[0,'#f4ffff'],[.14,'rgba(180,240,255,.92)'],[.34,'rgba(44,175,255,.72)'],[.68,'rgba(48,60,255,.22)'],[1,'rgba(20,40,255,0)']];
  const core=Math.min(100,rad*.25),burst=Math.max(0,1-f*3.2);
  glow(0,0,Math.max(8,core*(.5+f*1.7)),blue,burst*.9);if(level){light175(c,0,0,Math.min(120,core*(.8+f)),'#39baff','plasma',burst*.62,t*.001);light175(c,0,0,Math.min(155,core*1.8),'#7977ff','halo',burst*.40);}
  const waves=level===2?5:level===1?3:2;
  for(let i=0;i<waves;i++){const u=Math.max(0,Math.min(1,(f-i*.095)/(1-i*.095)));if(u<=0)continue;const rr=rad*(1-Math.pow(1-u,2.1)),a=fade*(1-i*.12);ring(rr,classic?7:16,'#2b45ff',a*.25);ring(rr,classic?3:7,'#1ca6ff',a*.5);ring(rr,1.8,'#b9f5ff',a*.95);if(level)ring(rr*.965,1,'#ae8bff',a*.66);}
  const count=level===2?34:level===1?17:7;
  for(let i=0;i<count;i++){const a=i*tau/count+rnd(i)*.5+t*.00038,inner=Math.min(r*.38,18+r*.075),outer=r*(.76+.24*rnd(i+90)),x=Math.cos(a)*outer,y=Math.sin(a)*outer;
   bolt(Math.cos(a)*inner,Math.sin(a)*inner,x,y,i,fade*(.65+.35*rnd(i+70)));
   if(level&&i%2===0){const m=(inner+outer)*.5;bolt(Math.cos(a)*m,Math.sin(a)*m,Math.cos(a+.24)*outer*.92,Math.sin(a+.24)*outer*.92,i+80,fade*.74);}
   if(level===2&&i%3===0){bolt(x,y,Math.cos(a+.14)*outer*.85,Math.sin(a+.14)*outer*.85,i+180,fade*.6);if(!light175(c,x,y,Math.min(30,5+r*.048),'#56cfff','plasma',fade*.62,a,1.35))glow(x,y,Math.min(25,4+r*.045),blue,fade*.55);}
  }
  if(level)for(let i=0;i<(level===2?10:6);i++){const a=t/850+i*tau/(level===2?10:6);ring(r*.82,3,'#789dff',fade*.6,a,a+.23);ring(r*.82,1,'#e0ffff',fade*.95,a+.03,a+.18);}
  if(burst>0){c.globalAlpha=burst*.9;c.strokeStyle='#e9ffff';c.lineWidth=2.5;const reach=Math.min(rad,core*2)*burst;c.beginPath();c.moveTo(-reach,0);c.lineTo(reach,0);c.moveTo(0,-reach*.62);c.lineTo(0,reach*.62);c.stroke();}
  for(let i=0;i<targets.length;i++){const z=targets[i],dx=z.x-q.x,dy=z.y-q.y;if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)>2500)continue;bolt(0,0,dx,dy,100+i,fade);if(level){bolt(dx-25,dy-20,dx+24,dy+18,200+i,fade*.9);bolt(dx-20,dy+19,dx+21,dy-23,300+i,fade*.8);glow(dx,dy,40,blue,fade*.7);c.save();c.translate(dx,dy);ring(18+f*20,1.5,'#b9f5ff',fade*.85);c.restore();}}
  for(let i=0;i<(level===2?72:level===1?28:10);i++){const a=rnd(i+400)*tau,rr=r*(.28+.72*rnd(i+500)),x=Math.cos(a)*rr,y=Math.sin(a)*rr,len=(5+20*rnd(i+800))*fade;c.globalAlpha=fade*(.35+.65*rnd(i+600));c.strokeStyle=i%5===0?'#ffffff':i%3===0?'#b69aff':'#70dfff';c.lineWidth=i%5===0?2.4:1.3;c.beginPath();c.moveTo(x,y);c.lineTo(x-Math.cos(a)*len,y-Math.sin(a)*len);c.stroke();}
 }else{
  const fire=[[0,(kamikaze?'#fff2ef':'#fff6cc')],[.17,(kamikaze?'#ffa4a2':'#ffce60')],[.38,(kamikaze?'rgba(255,22,48,.85)':'rgba(255,103,8,.85)')],[.68,(kamikaze?'rgba(196,0,33,.48)':'rgba(215,22,0,.48)')],[1,'rgba(150,0,0,0)']];
  glow(0,0,Math.max(18,r*.6),fire,Math.max(0,1-f*2.4)*.94);if(level)light175(c,0,0,Math.min(145,20+r*.45),(kamikaze?'#ff2447':'#ff5f21'),'plasma',Math.max(0,1-f*2.4)*.65,t*.0008);
  ring(r,classic?9:19,(kamikaze?'#c60023':'#e62b00'),fade*.48);ring(r,classic?3:7,(kamikaze?'#ff2645':'#ff6b13'),fade*.9);ring(r*.96,2,(kamikaze?'#ffc4bf':'#ffe08b'),fade*.95);
  for(let i=1;i<=(level===2?3:level===1?2:1);i++){const u=Math.max(0,(f-i*.10)/(1-i*.10)),rr=rad*(1-Math.pow(1-u,2.2));if(u>0){ring(rr,classic?6:12,(kamikaze?'#cb1235':'#ef3415'),fade*.27);ring(rr,2.5,(kamikaze?'#ff5267':'#ff9a41'),fade*.75);ring(rr*.98,1.2,(kamikaze?'#ffd1ca':'#fff2ba'),fade*.7);}}
  const n=level===2?40:level===1?22:9;
  for(let i=0;i<n;i++){const a=i*tau/n+rnd(i)*.14,rr=r*(.83+.14*rnd(i+90)),x=Math.cos(a)*rr,y=Math.sin(a)*rr,sz=Math.max(3,Math.min(65,rad*(.05+.055*rnd(i+30))*(.65+f*.75)));if(!level||!light175(c,x,y,sz,(kamikaze?'#ff2447':'#ff6a23'),'plasma',fade*(.55+.4*rnd(i+80)),a,1.25))glow(x,y,sz,fire,fade*(.48+.45*rnd(i+80)));if(level){const reach=rr+sz*(.75+rnd(i+22)),aa=a+.16*Math.sin(i+t/95);c.globalAlpha=fade*.73;c.fillStyle=i%3?(kamikaze?'#ff183b':'#ff5910'):(kamikaze?'#ff8192':'#ffc55a');c.beginPath();c.moveTo(x-Math.sin(a)*sz*.3,y+Math.cos(a)*sz*.3);c.quadraticCurveTo(Math.cos(a-.12)*reach,Math.sin(a-.12)*reach,Math.cos(aa)*reach,Math.sin(aa)*reach);c.quadraticCurveTo(Math.cos(a+.12)*rr,Math.sin(a+.12)*rr,x+Math.sin(a)*sz*.3,y-Math.cos(a)*sz*.3);c.closePath();c.fill();}}
  for(let i=0;i<(level===2?70:level===1?24:10);i++){const a=rnd(i+200)*tau,rr=r*(.48+.55*rnd(i+300)),len=(5+23*rnd(i+400))*fade;c.globalAlpha=fade*(.35+.65*rnd(i+500));c.strokeStyle=i%4===0?(kamikaze?'#ffddda':'#fff1c1'):i%2?(kamikaze?'#ff6277':'#ffbf36'):(kamikaze?'#ff2144':'#ff4b12');c.lineWidth=i%4===0?2.2:1.2;c.beginPath();c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);c.lineTo(Math.cos(a)*(rr-len),Math.sin(a)*(rr-len));c.stroke();}
 }
 // World-space residual marks and radial streaks dissipate after the front.
 const residue=Math.sin(Math.PI*f)*Math.pow(1-f,.45),marks=level===2?20:level===1?10:5;
 if(level){const n=level===2?8:4;for(let i=0;i<n;i++){const a=i*tau/n+rnd(i+1770)*.4,rr=r*(.65+.28*rnd(i+1780));light175(c,Math.cos(a)*rr,Math.sin(a)*rr,Math.min(65,15+rad*.09),emp?'#366cff':(kamikaze?'#a41632':'#a93818'),'mist',residue*.48,a+t*.0001,1.4);}}
 for(let i=0;i<marks;i++){const a=i*tau/marks+rnd(i+920)*.45,rr=rad*(.48+.42*rnd(i+940))*(.65+.35*Math.min(1,f*2.6)),span=.06+.20*rnd(i+960),opacity=residue*(.38+.32*rnd(i+980));ring(rr,classic?3:6,emp?'#245fff':(kamikaze?'#bd1934':'#b62c08'),opacity*.45,a,a+span);ring(rr,1.5,emp?'#9cf6ff':(kamikaze?'#ff7785':'#ffc069'),opacity,a,a+span);}
 if(level){const count=level===2?24:10;for(let i=0;i<count;i++){const a=rnd(i+1000)*tau,rr=rad*(.20+.78*rnd(i+1100))*Math.min(1,f*2.1),len=(8+30*rnd(i+1200))*residue,x=Math.cos(a)*rr,y=Math.sin(a)*rr;c.globalAlpha=residue*.67;c.strokeStyle=emp?(i%3?'#52bfff':'#d7c6ff'):(i%3?(kamikaze?'#ff425b':'#ff651e'):(kamikaze?'#ffd6d3':'#fff0bd'));c.lineWidth=i%4?1.4:2.3;c.beginPath();c.moveTo(x,y);c.lineTo(x-Math.cos(a)*len,y-Math.sin(a)*len);c.stroke();}}

 c.restore();
}
function premiumShield144(c,p,base,t,remaining,level,classic,hits=[]){
 if(!Number.isFinite(remaining)||remaining<=0||!Number.isFinite(base))return;
 const tau=Math.PI*2,age=Math.max(0,3000-remaining),open=Math.min(1,age/260),close=Math.min(1,remaining/260),fade=Math.min(1,.25+open*.75,close*1.6),r=Math.max(38,base+15)*(.63+.37*Math.sin(open*Math.PI/2))*(.72+.28*close);
 c.save();c.translate(p.x,p.y);c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';c.globalAlpha=fade;
 const g=c.createRadialGradient(-r*.18,-r*.23,r*.12,0,0,r);g.addColorStop(0,'rgba(105,224,255,.045)');g.addColorStop(.56,'rgba(23,75,180,.06)');g.addColorStop(.82,'rgba(35,132,255,.16)');g.addColorStop(.95,'rgba(90,211,255,.48)');g.addColorStop(1,'rgba(121,228,255,.15)');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,tau);c.fill();
 function arc(rr,a,b,w,col,alpha){c.globalAlpha=fade*alpha;c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(0,0,Math.max(.1,rr),a,b);c.stroke();}
 arc(r,0,tau,classic?8:14,'#285dff',.22);arc(r,0,tau,classic?3:5,'#28b9ff',.6);arc(r,0,tau,1.6,'#c8faff',.95);arc(r-5,0,tau,1,'#5b8dff',.62);
 if(level){
  c.save();c.beginPath();c.arc(0,0,r-2,0,tau);c.clip();const size=Math.max(9,r/(level===2?5:3.6)),step=size*Math.sqrt(3),rows=Math.ceil(r/(size*1.5)),cols=Math.ceil(r/step);
  for(let row=-rows;row<=rows;row++)for(let col=-cols;col<=cols;col++){const x=col*step+(row%2)*step/2,y=row*size*1.5,d=Math.hypot(x,y)/r;if(d>1.12)continue;const scan=Math.pow(.5+.5*Math.sin(t/135-y/r*4+x/r*2),5);c.globalAlpha=fade*(.10+.20*Math.min(1,d)+.26*scan);c.strokeStyle=scan>.6?'#d6ffff':'#64caff';c.lineWidth=scan>.6?1.15:.75;c.beginPath();for(let k=0;k<6;k++){const a=Math.PI/6+k*tau/6,xx=x+Math.cos(a)*size,yy=y+Math.sin(a)*size;const bend=1-.10*Math.min(1,(xx*xx+yy*yy)/(r*r));k===0?c.moveTo(xx*bend,yy*bend):c.lineTo(xx*bend,yy*bend);}c.closePath();c.stroke();if(scan>.78){c.globalAlpha=fade*.06;c.fillStyle='#69c9ff';c.fill();}}
  c.restore();
  const panels=level===2?8:5;
  for(let i=0;i<panels;i++){const a=t/850+i*tau/panels;arc(r+5,a,a+.35,classic?2:4,'#3696ff',.7);arc(r+5,a+.04,a+.27,1.6,'#dcffff',.95);arc(r-8,-a,-a+.3,1.4,'#8c9bff',.7);if(level===2){const x=Math.cos(a)*(r+5),y=Math.sin(a)*(r+5);c.globalAlpha=fade*.9;c.fillStyle='#e1ffff';c.beginPath();c.arc(x,y,1.8,0,tau);c.fill();}}
  c.save();c.rotate(t/1700);c.globalAlpha=fade*.42;c.strokeStyle='#82dfff';c.lineWidth=1.4;c.beginPath();c.ellipse(0,0,r*.43,r,0,0,tau);c.stroke();c.beginPath();c.ellipse(0,0,r,r*.38,0,0,tau);c.stroke();c.restore();
  const sweep=t/510;arc(r+9,sweep,sweep+.48,5,'#4299ff',.22);arc(r+9,sweep+.08,sweep+.38,1.7,'#e7ffff',.95);
 }
 // Incoming visual salvos create a localised absorption ripple only during active protection.
 for(const hit of hits.slice(0,level===2?3:1)){const f=hit.f,a=hit.a;if(!Number.isFinite(a)||!Number.isFinite(f)||f<0||f>=1)continue;const v=1-f,span=.14+f*1.75,x=Math.cos(a)*r,y=Math.sin(a)*r;
  if(level){light175(c,x,y,15+f*22,'#58caff','plasma',fade*v*.62,a,1.25);light175(c,x,y,22+f*24,'#638dff','halo',fade*v*.36,a,1.5);}
  arc(r,a-span,a+span,7,'#368bff',v*.55);arc(r,a-span,a+span,2.2,'#e0ffff',v*.95);arc(r-6,a-span*.78,a+span*.78,1.6,'#7acfff',v*.75);
  c.globalAlpha=fade*v;c.strokeStyle='#eaffff';c.lineWidth=2;c.beginPath();c.moveTo(x-6,y);c.lineTo(x+6,y);c.moveTo(x,y-6);c.lineTo(x,y+6);c.stroke();
  if(level){for(let k=0;k<(level===2?12:6);k++){const aa=a+(k%2?1:-1)*f*(.3+k*.17),rr=r*(1+.08*Math.sin(k*3+f*5));c.globalAlpha=fade*v*.8;c.fillStyle=k%3?'#5fdfff':'#f0ffff';c.beginPath();c.arc(Math.cos(aa)*rr,Math.sin(aa)*rr,1+(k%3)*.5,0,tau);c.fill();}}
 }
 if(open<1||close<1){const phase=open<1?open:close;arc(r*(1.04+.32*(1-phase)),0,tau,4,'#2c92ff',(1-phase)*.5);arc(r*(1.04+.32*(1-phase)),0,tau,1.6,'#e0ffff',(1-phase)*.9);}
 c.restore();
}

function drawRetroEffect82(c,key,x,y,size,time,angle=0,opacity=1){
 const pack=window.ggLocalPack;if(!pack?.has(key)||!pack.drawRC82)return false;
 c.save();try{c.translate(x,y);c.rotate(angle);c.globalCompositeOperation='lighter';c.globalAlpha*=opacity;return pack.drawRC82(c,key,{width:size,height:size,time});}finally{c.restore();}
}
function retroFrame82(f,count,fps){return (Math.max(0,Math.min(count-1,Math.floor(f*count)))+.01)*1000/fps;}
function specialBlast143(e,q,f,t){
 const classic=window.ggVisualTheme?.current()==='classic',detail=combatDetail143(),level=quality==='low'||mineEffects.length>16||detail<.35?0:quality==='medium'||mineEffects.length>5||detail<.75?1:2;
 const targets=[];if(e.code==='EMP-01')for(const a of (Array.isArray(e.arcs)?e.arcs:[]).slice(0,level===2?12:5)){if(!a||!Number.isFinite(a.x)||!Number.isFinite(a.y))continue;const v=entities.get('p'+a.id)||entities.get('n'+a.id);targets.push(screen(v?.x??a.x,v?.y??a.y));}
 if(classic&&e.code==='SMB-01'&&window.ggLocalPack?.has('impact:SMB-01')){ctx.save();try{ctx.translate(q.x,q.y);const diameter=Math.max(12,2*e.radius);if(window.ggLocalPack.drawProgress(ctx,'impact:SMB-01',f,{width:diameter,height:diameter}))return;}finally{ctx.restore();}}
 if(e.code==='EMP-01'&&drawRetroEffect82(ctx,'impact:EMP-01:rc82',q.x,q.y,Math.max(12,2*e.radius),retroFrame82(f,28,25)))return;
 premiumBlast144(ctx,e,q,f,t,level,classic,targets);
 if(classic&&window.ggClassicPack){ctx.save();try{ctx.translate(q.x,q.y);ctx.globalAlpha=Math.max(0,1-f)*.65;const diameter=Math.max(12,2*e.radius*(1-Math.pow(1-f,1.8)));window.ggClassicPack.draw(ctx,'impact:'+e.code,{width:diameter,height:diameter,time:t});}finally{ctx.restore();}}if(level&&techVolumeMode156(detail)!==0)detail163(ctx,q,Math.max(1,e.radius*(1-Math.pow(1-f,1.8))),t,e.code,level,.75,f);
}
function instantShield143(o,p,r,t){
 const left=Number(o.ishUntil)-Date.now();if(!Number.isFinite(left)||left<=0)return;
 const classic=window.ggVisualTheme?.current()==='classic',detail=combatDetail143(),level=quality==='low'||entities.size>100||detail<.35?0:quality==='medium'||entities.size>35||detail<.75?1:2;
 const hits=[];for(let i=lasers.length-1;i>=0&&hits.length<(level===2?3:1);i--){const l=lasers[i];if(l.targetId?l.targetId!==o.id:Math.hypot(l.tx-o.x,l.ty-o.y)>40)continue;const age=t-l.born,travel=l.rocketVisual?.travel??l.pair?.travel??Math.min(200,Math.max(45,Math.hypot(l.tx-l.x,l.ty-l.y)/7));const f=(age-travel*.75)/380;if(f>=0&&f<1)hits.push({f,a:Math.atan2(l.y-o.y,l.x-o.x)});}
 if(classic&&window.ggLocalPack?.has('impact:ISH-01')){ctx.save();try{ctx.translate(p.x,p.y);const diameter=Math.max(76,2*(r+15));if(window.ggLocalPack.drawProgress(ctx,'impact:ISH-01',Math.max(0,Math.min(1,(3000-left)/3000)),{width:diameter,height:diameter}))return;}finally{ctx.restore();}}
 premiumShield144(ctx,p,r,t,left,level,classic,hits);
 if(classic&&window.ggClassicPack){ctx.save();try{ctx.translate(p.x,p.y);ctx.globalAlpha=Math.max(0,Math.min(1,left/260,(3000-left)/260))*.7;const diameter=Math.max(76,2*(r+15));window.ggClassicPack.draw(ctx,'impact:ISH-01',{width:diameter,height:diameter,time:t});}finally{ctx.restore();}}if(level&&techVolumeMode156(detail)!==0)detail163(ctx,p,Math.max(38,r+15),t,'ISH-01',level,Math.max(0,Math.min(1,left/260,(3000-left)/260))*.6);
}

function drawMineRC04(c,m,t){
    const colors={
        'ACM-01':'#ff4040',
        'DDM-01':'#ff9933',
        'SABM-01':'#45baff',
        'SLM-01':'#b46aff',
        'EMPM-01':'#55ffdd'
    };
    const color=colors[m.code]||'#ff4040';
    c.save();
    for(let i=0;i<8;i++){
        c.save();c.rotate(i*Math.PI/4);
        c.fillStyle='#657784';
        c.fillRect(8,-2.5,7,5);
        c.restore();
    }
    const g=c.createRadialGradient(-3,-4,1,0,0,12);
    g.addColorStop(0,'#c6d1db');
    g.addColorStop(.45,'#52616f');
    g.addColorStop(1,'#19232c');
    c.fillStyle=g;
    c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.fill();
    c.strokeStyle=color;c.lineWidth=1.5;c.stroke();
    c.shadowColor=color;
    c.shadowBlur=Date.now()>=m.armedAt?9:0;
    c.globalAlpha=.65+.35*Math.sin(t/130);
    c.fillStyle=color;
    c.beginPath();c.arc(0,0,4,0,Math.PI*2);c.fill();
    c.restore();
}

const mineTexturesRC067=new Map();

function loadMinesRC067(){
 if(mineTexturesRC067.size)return;
 const counts={"ACM-01": 1, "SLM-01": 3, "DDM-01": 58, "EMPM-01": 17, "SABM-01": 17};
 for(const [code,count] of Object.entries(counts)){
  const frames=[];
  for(let i=1;i<=count;i++){
   const img=new Image();
   img.decoding='async';
   img.src='./assets/mines-rc067/'+code+'/'+
    String(i).padStart(3,'0')+'.webp';
   frames.push(img);
  }
  mineTexturesRC067.set(code,frames);
 }
}

function drawMineTextureRC067(ctx,m,t){
 if(window.ggVisualTheme?.current()!=='classic')return false;
 loadMinesRC067();
 const code=String(m.code||m.type||m.kind||'').toUpperCase();
 const frames=mineTexturesRC067.get(code);
 if(!frames?.length)return false;
 const index=Math.floor(t*12/1000)%frames.length;
 let img=frames[index];
 if(!img.complete||!img.naturalWidth)img=frames[0];
 if(!img.complete||!img.naturalWidth)return false;
 const scale=28/Math.max(img.naturalWidth,img.naturalHeight);
 const w=img.naturalWidth*scale;
 const h=img.naturalHeight*scale;
 ctx.drawImage(img,-w/2,-h/2,w,h);
 return true;
}

window.addEventListener('gg:visualTheme',()=>{
 if(window.ggVisualTheme?.current()==='classic')loadMinesRC067();
});

if(window.ggVisualTheme?.current()==='classic')loadMinesRC067();

function drawMines(t){for(const m of state.mines||[]){const p=screen(m.x,m.y);if(p.x<-20||p.x>W+20||p.y<-20||p.y>H+20)continue;ctx.save();ctx.translate(p.x,p.y);
 if(drawMineTextureRC067(ctx,m,t)){
  ctx.restore();
  continue;
 }

if(window.ggVisualTheme?.current()==='classic'){
    drawMineRC04(ctx,m,t);
    ctx.restore();continue;
}

const mineCode=String(m.code||m.type||m.kind||'').toUpperCase();
if(window.ggVisualTheme?.current()==='classic'&&
['ACM-01','DDM-01','SABM-01','SLM-01','EMPM-01'].includes(mineCode)&&
window.ggClassicPack?.draw(ctx,'shop:mines:'+mineCode,{time:t,width:28,height:28})){
ctx.restore();continue;
}
if(window.ggClassicPack?.draw(ctx,Date.now()>=m.armedAt?'mine:armed':'mine:idle',{time:t})||window.ggClassicPack?.draw(ctx,'mine:default',{time:t})){ctx.restore();continue;}if(window.ggVisualTheme?.current()==='classic'&&window.ggClassicArt?.mine){window.ggClassicArt.mine(ctx,Date.now()>=m.armedAt,t);ctx.restore();continue;}ctx.strokeStyle='#ff8668';ctx.fillStyle='#472a27';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle=Date.now()>=m.armedAt?'#ff6246':'#e9b76a';ctx.beginPath();ctx.arc(0,0,3+Math.sin(t/120)*1.5,0,Math.PI*2);ctx.fill();ctx.restore();}pruneEffects(mineEffects,t,SPECIAL_FX_LIFE152);for(const e of mineEffects){const special=e.code==='EMP-01'||e.code==='SMB-01',life=specialLife152(e.code);if(t-e.born>=life)continue;const q=screen(e.x,e.y),f=Math.max(0,Math.min(1,(t-e.born)/life)),radius=Math.max(1,e.radius*f);if(special){if(intersectsViewport(q,e.radius+75)||e.code==='EMP-01'&&(Array.isArray(e.arcs)?e.arcs:[]).some(a=>a&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&intersectsViewport(screen(a.x,a.y),40)))specialBlast143(e,q,f,t);continue;}const region=window.ggBlasts247?.classify(q.x,q.y,radius,W,H,4);if(region==='outside'||region==='covered'||!intersectsViewport(q,radius+4))continue;ctx.save();ctx.globalAlpha=1-f;ctx.strokeStyle='#ffad72';ctx.lineWidth=4;ctx.beginPath();ctx.arc(q.x,q.y,radius,0,Math.PI*2);ctx.stroke();ctx.restore();}}
let hitacPing=null;socket.on('v142:hitacPing',p=>{hitacPing={...p,until:Date.now()+5000};notice('Hitac en '+p.map);});
let icePing=null;socket.on('v147:icePing',p=>{icePing={...p,until:Date.now()+5000};});

const eventTextures224=new Map();
function eventTexture224(key){if(!eventTextures224.has(key)){const img=new Image();img.decoding='async';img.src='/assets/npc-rc224/'+key+'.webp';eventTextures224.set(key,img);}return eventTextures224.get(key);}
for(const key of ['hitac','hitac-escort','ice-meteoroid','icy'])eventTexture224(key);
function drawEventTexture224(key,q,r,t,angle=0){if(window.ggVisualTheme?.current()==='classic')return false;const img=eventTexture224(key);if(!img.complete||!img.naturalWidth||!img.naturalHeight)return false;const w=2*r,h=w*img.naturalHeight/img.naturalWidth,k=Math.min(1,2*r/h);ctx.save();try{ctx.translate(q.x,q.y);ctx.rotate(Number.isFinite(angle)?angle:0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';const ice=key==='ice-meteoroid'||key==='icy',pulse=.85+.15*Math.sin(t*.003);ctx.globalAlpha=pulse*.32;ctx.fillStyle=ice?'#40caff':'#b45cff';const aura=ctx.createRadialGradient(0,0,r*.15,0,0,r*1.4);aura.addColorStop(0,ice?'#40caff':'#a85dff');aura.addColorStop(1,ice?'#40caff00':'#a85dff00');ctx.fillStyle=aura;ctx.beginPath();ctx.arc(0,0,r*1.4,0,2*Math.PI);ctx.fill();ctx.globalAlpha=1;ctx.drawImage(img,-w*k/2,-h*k/2,w*k,h*k);}finally{ctx.restore();}return true;}


// GG_RC1264_ICE_VISUAL
const iceVisual1264=new Map();
let iceEvent1264=null;

// GG_RC1265_NATIVE_MOTION

function recordIceMotion1265(s,received){

 const e=s.ice;

 if(!e||iceEvent1264!==e.id){
  iceVisual1264.clear();
  iceEvent1264=e?.id||null;
 }

 if(!e)return;

 const alive=new Set();

 for(const u of [e.boss,...(e.icy||[])]){

  if(!u)continue;

  alive.add(u.id);

  const angle=Number.isFinite(u.angle)?u.angle:0;
  const pose={x:u.x,y:u.y,angle};

  let v=iceVisual1264.get(u.id);

  if(!v||Math.hypot(v.x-u.x,v.y-u.y)>1100){

   v={
    x:u.x,y:u.y,
    tx:u.x,ty:u.y,
    a:angle,ta:angle,
    angle,
    motion:null
   };

   iceVisual1264.set(u.id,v);
  }

  v.motion=window.ggMotion236?.record(
   v.motion,pose,s.time,received
  );

  v.tx=u.x;
  v.ty=u.y;
  v.ta=angle;
 }

 for(const id of iceVisual1264.keys()){
  if(!alive.has(id))iceVisual1264.delete(id);
 }
}

function updateIceVisual1264(t,dt){

 const alpha=1-Math.exp(-dt*22);

 for(const v of iceVisual1264.values()){

  const q=window.ggMotion236?.position(
   v.motion,t,false
  );

  if(q){

   v.tx=clamp(q.x,25,world.w-25);
   v.ty=clamp(q.y,25,world.h-25);
   v.ta=q.a;
  }

  advanceVisual(v,alpha,camera,W,H,false,false);

  v.angle=v.a;
 }
}

function icePosition1264(u){
 return iceVisual1264.get(u.id)||u;
}

function drawIce(t){const e=state.ice;if(!e)return;ctx.save();if(e.phase==='countdown'){ctx.fillStyle='#a9eaff';ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillText('METEORITO DE HIELO · '+Math.max(0,Math.ceil((e.startAt-Date.now())/1000))+' s',W/2,115);}for(const u of [e.boss,...e.icy].filter(Boolean)){const v=icePosition1264(u),q=screen(v.x,v.y),r=window.ggVisualTheme?.current()==='classic'?(u.name==='Icy'?20:45):(u.name==='Icy'?26:62);if(!intersectsViewport(q,r+35))continue;if(drawEventTexture224(u.name==='Icy'?'icy':'ice-meteoroid',q,r,t,u.name==='Icy'?(Number.isFinite(v.angle)?v.angle:0):t/9500)){if(selected==='ice:'+u.id){ctx.strokeStyle='#ffcf76';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(q.x,q.y,r+5,0,Math.PI*2);ctx.stroke();}}else if(window.ggVisualTheme?.current()==='classic'&&window.ggClassicArt?.ice){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(t/9500);window.ggClassicArt.ice(ctx,r);ctx.restore();if(selected==='ice:'+u.id){ctx.strokeStyle='#ffcf76';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(q.x,q.y,r+5,0,Math.PI*2);ctx.stroke();}}else{ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,k=i%2?.75:1,x=q.x+Math.cos(a)*r*k,y=q.y+Math.sin(a)*r*k;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fillStyle='#346f9d';ctx.strokeStyle=selected==='ice:'+u.id?'#fff2b7':'#a9eaff';ctx.lineWidth=2;ctx.fill();ctx.stroke();}ctx.fillStyle='#30d080';ctx.fillRect(q.x-r,q.y-r-12,2*r*u.hp/u.maxHp,4);ctx.fillStyle='#539cff';ctx.fillRect(q.x-r,q.y-r-6,2*r*u.shield/u.maxShield,4);ctx.font='11px system-ui';ctx.textAlign='center';ctx.fillStyle='#d7f7ff';ctx.fillText(u.name,q.x,q.y+r+15);}for(const b of e.boxes){const q=screen(b.x,b.y);if(!intersectsViewport(q,10))continue;ctx.save();ctx.translate(q.x,q.y);const packed=window.ggClassicPack?.draw(ctx,'loot:event',{time:t});ctx.restore();if(!packed){ctx.strokeStyle='#a9eaff';ctx.strokeRect(q.x-8,q.y-8,16,16);}}ctx.restore();}
function drawHitac(t){const e=state.hitac;if(!e)return;ctx.save();for(const u of e.units){const q=screen(u.x,u.y),r=window.ggVisualTheme?.current()==='classic'?(u.name==='Hitac Mothership'?40:22):(u.name==='Hitac Mothership'?74:32);if(!intersectsViewport(q,r+35))continue;if(!drawEventTexture224(u.name==='Hitac Mothership'?'hitac':'hitac-escort',q,r,t,Number.isFinite(u.angle)?u.angle:0)){ctx.fillStyle='#9c73db';ctx.strokeStyle=u.immune?'#8cdcff':'#d4b6ff';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;const x=q.x+Math.cos(a)*r,y=q.y+Math.sin(a)*r;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();}if(u.immune||selected==='hitac:'+u.id){ctx.beginPath();ctx.arc(q.x,q.y,r+9,0,Math.PI*2);ctx.strokeStyle=u.immune?'#55d5ff':'#eacc78';ctx.stroke();}ctx.fillStyle='#2fd080';ctx.fillRect(q.x-r,q.y-r-12,2*r*u.hp/u.maxHp,4);ctx.fillStyle='#4c9cff';ctx.fillRect(q.x-r,q.y-r-6,2*r*u.shield/u.maxShield,4);ctx.fillStyle='#e9e0f6';ctx.font='11px system-ui';ctx.textAlign='center';ctx.fillText(u.name,q.x,q.y+r+15);}ctx.restore();}
const spaceballRadius=42;
let spaceballMotion=null;
function updateSpaceballMotion(now){
 const event=state.spaceball, ball=event?.ball;
 if(!ball){spaceballMotion=null;return null;}
 const round=Object.values(event.scores).reduce((total,score)=>total+score,0);
 if(!spaceballMotion||spaceballMotion.id!==event.id||spaceballMotion.round!==round||now-spaceballMotion.time>500){
  spaceballMotion={id:event.id,round,x:ball.x,y:ball.y,vx:0,vy:0,time:now};
 }else{
  const motion=spaceballMotion;
  const dt=Math.min(.1,Math.max(0,(now-motion.time)/1000));
  const response=6;
  const decay=Math.exp(-response*dt);
  for(const [axis,velocity] of [['x','vx'],['y','vy']]){
   const offset=motion[axis]-ball[axis];
   const slope=motion[velocity]+response*offset;
   motion[axis]=ball[axis]+(offset+slope*dt)*decay;
   motion[velocity]=(motion[velocity]-response*slope*dt)*decay;
  }
  motion.time=now;
 }
 return spaceballMotion;
}
function visibleSpaceball(){
 const event=state.spaceball;
 return event?.ball&&(spaceballMotion?.id===event.id?spaceballMotion:event.ball);
}

let spaceballScoreboard=null;
function showSpaceballScore(visible){
 if(!spaceballScoreboard)return;
 spaceballScoreboard.panel.hidden=!visible;
 document.querySelector('[data-spaceball-menu]')?.setAttribute('aria-expanded',String(visible));
}
window.ggToggleSpaceballScore=()=>{if(state.spaceball?.active&&spaceballScoreboard)showSpaceballScore(spaceballScoreboard.panel.hidden);};
function updateSpaceballScoreboard(event){
 const menu=document.querySelector('[data-spaceball-menu]');
 if(menu&&menu.hidden===Boolean(event?.active))menu.hidden=!event?.active;
 if(!event?.active){if(spaceballScoreboard){showSpaceballScore(false);spaceballScoreboard.eventId=null;}return;}
 if(!spaceballScoreboard){
  const panel=document.createElement('section');
  panel.className='gg-spaceball-score';
  panel.setAttribute('aria-label','Marcador de Spaceball');
  const title=document.createElement('header');title.textContent='Spaceball';
  const hide=document.createElement('button');hide.type='button';hide.textContent='−';hide.setAttribute('aria-label','Ocultar marcador de Spaceball');hide.onclick=()=>showSpaceballScore(false);title.append(hide);
  const teams=document.createElement('div');teams.className='gg-spaceball-teams';
  const scores=['MMO','EIC','VRU'].map((name,index)=>{
   const cell=document.createElement('div');cell.dataset.company=String(index+1);
   const label=document.createElement('span');label.textContent=name;
   const score=document.createElement('b');cell.append(label,score);teams.append(cell);
   return score;
  });
  panel.append(title,teams);$('hud').append(panel);spaceballScoreboard={panel,scores};
 }
 if(spaceballScoreboard.eventId!==event.id){spaceballScoreboard.eventId=event.id;showSpaceballScore(true);}
 spaceballScoreboard.scores.forEach((score,index)=>{
  const value=String(event.scores[index+1]??0);
  if(score.textContent!==value)score.textContent=value;
  score.parentElement.classList.toggle('is-controlling',event.controlCompany===index+1);
 });
}
function drawRC100Portal(e,t){
 if(!e?.active||!e.cooperativePortal)return;
 const p=e.cooperativePortal,q=screen(p.x,p.y);
 ctx.save();
 ctx.translate(q.x,q.y);
 ctx.shadowColor='#ffd700';
 ctx.shadowBlur=25;
 ctx.strokeStyle='#ffd700';
 ctx.lineWidth=4;
 ctx.beginPath();
 ctx.arc(0,0,150,0,Math.PI*2);
 ctx.stroke();
 ctx.strokeStyle='#ffffff';
 ctx.lineWidth=2;
 ctx.beginPath();
 ctx.arc(0,0,130,0,Math.PI*2);
 ctx.stroke();
 ctx.shadowBlur=0;
 ctx.fillStyle='#ffffff';
 ctx.font='bold 14px Arial';
 ctx.textAlign='center';
 ctx.fillText('PORTAL COOPERATIVO',0,-170);
 ctx.restore();
}
function drawSpaceball(t){
 drawRC100Portal(state.spaceball,t);
 const coop=state.spaceball;
 if(coop?.active&&coop.cooperative){
  const participants=new Set(coop.cooperativePilots||[]);
  for(const pilot of state.players||[]){
   if(!participants.has(pilot.id)||pilot.deadUntil||
      (pilot.cloaked&&pilot.id!==meId))continue;
   const v=entities.get('p'+pilot.id)||pilot;
   const q=screen(v.x,v.y);
   if(!intersectsViewport(q,100))continue;
   const r=65+Math.sin(t*.004)*7;
   ctx.save();
   ctx.translate(q.x,q.y);
   const glow=ctx.createRadialGradient(0,0,20,0,0,r);
   glow.addColorStop(0,'rgba(255,255,255,0)');
   glow.addColorStop(.65,'rgba(255,215,0,.18)');
   glow.addColorStop(.85,'rgba(255,230,120,.65)');
   glow.addColorStop(1,'rgba(255,215,0,0)');
   ctx.fillStyle=glow;
   ctx.beginPath();
   ctx.arc(0,0,r,0,Math.PI*2);
   ctx.fill();
   ctx.strokeStyle='#fff5cc';
   ctx.shadowColor='#ffd700';
   ctx.shadowBlur=18;
   ctx.lineWidth=2;
   ctx.beginPath();
   ctx.arc(0,0,r*.78,0,Math.PI*2);
   ctx.stroke();
   ctx.restore();
  }
 }

const e=state.spaceball,ball=updateSpaceballMotion(t);updateSpaceballScoreboard(e);if(!e)return;const colors={1:'#f06452',2:'#57aaff',3:'#72df91'};ctx.save();for(const g of e.goals){const q=screen(g.x,g.y);if(!intersectsViewport(q,154))continue;ctx.strokeStyle=colors[g.company];ctx.lineWidth=3;ctx.beginPath();ctx.arc(q.x,q.y,150,0,Math.PI*2);ctx.stroke();}if(ball&&intersectsViewport(screen(ball.x,ball.y),140)){
 const q=screen(ball.x,ball.y),r=spaceballRadius,locked=selected==='event:spaceball';
 ctx.save();ctx.translate(q.x,q.y);
 const shell=ctx.createRadialGradient(-12,-14,1,0,0,r);
 const core=e.cooperative?'#ffd700':(colors[e.controlCompany]||'#fff0c5');
 const speed=Math.hypot(ball.vx||0,ball.vy||0);
 if(speed>8){
  ctx.save();ctx.rotate(Math.atan2(ball.vy,ball.vx));
  const length=Math.min(135,38+speed*.5);
  const trail=ctx.createLinearGradient(-length,0,0,0);
  trail.addColorStop(0,'transparent');trail.addColorStop(1,core);
  ctx.strokeStyle=trail;ctx.lineWidth=2;
  for(const offset of [-12,0,12]){
   ctx.beginPath();ctx.moveTo(-length,offset*.25);ctx.quadraticCurveTo(-r,offset*1.8,-15,offset);ctx.stroke();
  }
  ctx.restore();
 }
 shell.addColorStop(0,'#fff');shell.addColorStop(.24,core);shell.addColorStop(.43,'#4b4031');shell.addColorStop(.67,'#181716');shell.addColorStop(1,'#07090b');
 ctx.shadowBlur=22*qualityProfiles[quality].glow;ctx.shadowColor=core;
 ctx.fillStyle=shell;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
 ctx.shadowBlur=0;ctx.strokeStyle='#536e82';ctx.lineWidth=3;ctx.stroke();
 ctx.save();ctx.rotate(t*.001);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  ctx.strokeStyle=i%2?'#9e7232':'#eac775';ctx.lineWidth=7;
  ctx.beginPath();ctx.arc(0,0,r-5,a+.12,a+.72);ctx.stroke();
 }
 ctx.restore();
 ctx.strokeStyle=core;ctx.lineWidth=1.5;
 ctx.beginPath();ctx.ellipse(0,0,r-9,r*.3,-.5,0,Math.PI*2);ctx.stroke();
 if(locked){
  ctx.strokeStyle='#ff6864';ctx.lineWidth=2.5;ctx.setLineDash([14,7]);
  ctx.beginPath();ctx.arc(0,0,r+9,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
 }
 ctx.save();ctx.rotate(t*.0011);ctx.strokeStyle=core;ctx.lineWidth=1.3;
 for(let i=0;i<3;i++){
  ctx.rotate(Math.PI/3);ctx.globalAlpha=.4+i*.13;
  ctx.beginPath();ctx.ellipse(0,0,r+10,r*.48,0,.15,Math.PI*1.65);ctx.stroke();
 }
 ctx.fillStyle=core;
 for(let i=0;i<12;i++){
  const phase=t*.002+i*2.4,orbit=r+7+(i%4)*5;
  ctx.globalAlpha=.3+(i%3)*.23;ctx.beginPath();ctx.arc(Math.cos(phase)*orbit,Math.sin(phase)*orbit*.78,1+i%3*.45,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 ctx.textAlign='center';ctx.font='bold 13px system-ui';ctx.fillStyle=locked?'#ffd0c9':'#d4f6ff';
 ctx.fillText('Spaceball',0,r+23);ctx.restore();
}for(const b of e.boxes){
 const q=screen(b.x,b.y);
 if(!intersectsViewport(q,18))continue;
 ctx.save();ctx.translate(q.x,q.y);
 const plating=ctx.createLinearGradient(0,-11,0,11);
 plating.addColorStop(0,'#846338');plating.addColorStop(.45,'#33261a');plating.addColorStop(1,'#10151d');
 ctx.fillStyle=plating;ctx.strokeStyle='#f2ce7d';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(-8,-10);ctx.lineTo(8,-10);ctx.lineTo(14,0);
 ctx.lineTo(8,10);ctx.lineTo(-8,10);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#8de8ff';ctx.fillRect(-5,-3,10,6);
 ctx.fillStyle='#e6bd63';ctx.fillRect(-9,-1,2,2);ctx.fillRect(7,-1,2,2);
 ctx.restore();
}ctx.restore();}
function pirateVisualKey(b,apisZeus){if(b.kind!=='pirate'||!apisZeus)return 'loot:'+b.kind;const id=String(b.id||'');return 'loot:pirate-'+(id.charCodeAt(id.length-1)%2?'apis':'zeus');}

// RC84.4: exact bonus dispatch; log actual live pickup type.
function drawBonus843(c,b,t){
 if(window.ggRetro845?.bonus(c,b,t)){bonusRecords844.set(String(b.kind||b.type||'bonus-sin-kind'),'retro-original:bonus');return true;}
 if(window.ggVisualTheme?.current()!=='classic')return false;
 const kind=String(b.kind??'').toLowerCase(),type=String(b.type??'').toLowerCase();
 const isBonus=x=>['bonus','bonusbox','bonusboxes'].includes(x.replace(/[^a-z]/g,''));
 if(!isBonus(kind)&&!isBonus(type))return false;
 const pack=window.ggLocalPack;
 for(const key of ['loot:bonus','loot:bonus-box','loot:bonusbox','loot:bonus_box']){
  if(pack?.has(key)&&pack.drawExact(c,key,{time:t})){bonusRecords844.set(kind||type,key);return true;}
 }
 bonusRecords844.set(kind||type,'gold-respaldo');return false;
}
window.ggTextureReport844=()=>({
 theme:window.ggVisualTheme?.current(),resources:window.ggLocalPack?.serverCount84(),
 portals:Object.fromEntries(portalRecords844),bonus:Object.fromEntries(bonusRecords844),
 worldBoxKinds:[...new Set((state.boxes||[]).map(b=>window.ggRetro845?.isBonusBox(b)?'bonus':String(b.kind??b.type??'desconocido')))],retro52:window.ggRetro845?.report(),droneDesigns:[...new Set((state.players||[]).flatMap(p=>(p.droneVisuals||[]).map(d=>d.design)))],
 slots:[...document.querySelectorAll('canvas[data-gg-texture-key]')].reduce((out,c)=>{const k=c.dataset.ggTextureKey+' / '+c.dataset.ggTextureStatus;out[k]=(out[k]||0)+1;return out;},{}),
 assets:['shop:shields:','loot:bonus','portal:'].flatMap(k=>window.ggLocalPack?.assetMeta844(k)||[])
});

function drawBoxes(t){for(const b of state.boxes){const p=screen(b.x,b.y);const margin=b.kind==='cargo'?40:20;if(p.x<-margin||p.x>W+margin||p.y<-margin||p.y>H+margin)continue;ctx.save();ctx.translate(p.x,p.y);if(b.kind==='cargo')ctx.scale(2,2);const key=pirateVisualKey(b,state.pirateApisZeus);if(drawBonus843(ctx,b,t)){ctx.restore();continue;}if(window.ggClassicPack?.draw(ctx,key,{time:t})||(key!=='loot:'+b.kind&&window.ggClassicPack?.draw(ctx,'loot:'+b.kind,{time:t}))){ctx.restore();continue;}if(window.ggVisualTheme?.current()==='classic'&&window.ggClassicArt?.loot){ctx.rotate(b.kind==='pirate'?0:t/2500);window.ggClassicArt.loot(ctx,b.kind);ctx.restore();continue;}ctx.rotate(b.kind==='pirate'?0:t/1800);if(b.kind==='pirate'){ctx.shadowColor='#49f79a';ctx.shadowBlur=14*qualityProfiles[quality].glow;poly([[-13,-8],[13,-8],[13,9],[-13,9]],'#124937','#81ffb4');ctx.shadowBlur=0;ctx.fillStyle='#2bd979';ctx.fillRect(-13,-2,26,3);ctx.fillStyle='#d0ffe4';ctx.fillRect(-3,-4,6,8);ctx.restore();continue;}const palette=b.kind==='paladio'?['#50dfdb','#276a78','#b6ffff']:b.kind==='cargo'?['#9ecbff','#365f95','#e1f2ff']:['#fbc45b','#896331','#ffe2a0'];ctx.shadowColor=palette[0];ctx.shadowBlur=12*qualityProfiles[quality].glow;poly([[0,-10],[10,0],[0,10],[-10,0]],palette[1],palette[2]);ctx.shadowBlur=0;poly([[0,-4],[4,0],[0,4],[-4,0]],palette[2]);ctx.restore();}}
const impactCache=window.ggImpact246?.create(document);
let gpuProjectilesEnabled=false;const gpuProjectiles=window.ggProjectileGPU282?.create(document);window.ggSetGpuProjectiles=value=>{const next=value===true;if(next===gpuProjectilesEnabled)return;gpuProjectilesEnabled=next;resetPerformanceWindow();};
function segmentIntersectsViewport(a,b,w,h,padding=20){return Math.max(a.x,b.x)>=-padding&&Math.min(a.x,b.x)<=w+padding&&Math.max(a.y,b.y)>=-padding&&Math.min(a.y,b.y)<=h+padding;}
function pruneEffects(items,t,duration){let write=0;for(let read=0;read<items.length;read++){const e=items[read];if(t-e.born<(items===lasers&&e.ammo==='RSB-75'&&e.kind==='player'?RSB_LIFE165:duration))items[write++]=e;}items.length=write;}
function validLaserEffect(e){return !!e&&[e.x,e.y,e.tx,e.ty].every(Number.isFinite);}
function appendEffect(items,e,duration,limit,now=performance.now()){if(!e||!Number.isFinite(e.x)||!Number.isFinite(e.y))return;pruneEffects(items,now,duration);if(items.length>=limit)items.splice(0,items.length-limit+1);items.push({...e,born:now});}
let mobileDetailCacheRC087=null;
function combatDetail143(){
 if(document.documentElement.dataset.ggDevice!=='mobile')
  return combatDetailOriginalRC087();
 if(mobileDetailCacheRC087===null)
  mobileDetailCacheRC087=combatDetailOriginalRC087();
 return mobileDetailCacheRC087;
}
function combatDetailOriginalRC087(){
 if(document.documentElement.dataset.ggDevice==='mobile'){
  return Math.min(0.55,
   window.ggImpact143?.detailBudget?.(
    effectBudget?.budget()??160,
    lasers.length,
    impact143?.count()??0
   )??1
  );
 }
 return window.ggImpact143?.detailBudget?.(effectBudget?.budget()??160,lasers.length,impact143?.count()??0)??1;}
const RSB_LIFE165=1750;
function rsbProfile165(detail,classic=false){return classic?{rounds:6,sparks:14,glow:.55,width:7.5}:detail>.65?{rounds:10,sparks:38,glow:1,width:13}:detail>.3?{rounds:8,sparks:25,glow:.75,width:11}:{rounds:6,sparks:12,glow:.35,width:9};}
function rsbRound165(i,lane,age,d,rounds){
 const delay=i*63+lane*12,travel=Math.max(230,Math.min(540,d/1.12)),u=(age-delay)/travel;
 const fan=lane===0?-1:1;
 return {u,delay,travel,offset:fan*(9*(1-u)+Math.sin(Math.PI*Math.max(0,Math.min(1,u)))*(7+i%3*3)),length:Math.min(62,Math.max(27,d*.12)),active:u>=0&&u<1};
}
function drawRsb164(c,l,t,detail){
 const age=t-l.born;if(age<0||age>=RSB_LIFE165)return 0;
 const a=screen(l.x,l.y),b=screen(l.tx,l.ty),dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
 if(!segmentIntersectsViewport(a,b,W,H,115))return 0;
 const ux=dx/d,uy=dy/d,classic=window.ggVisualTheme?.current()==='classic',profile=l.rsbProfile174||(l.rsbProfile174=rsbProfile165(detail,classic)),tau=Math.PI*2;
 const start=Math.min(24,d*.18),end=Math.min(12,d*.1),span=Math.max(0,d-start-end);let drawn=0;
 c.save();try{c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
 function stroke(color,width,alpha){c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=Math.max(0,Math.min(1,alpha));c.stroke();}
 function dot(x,y,r,color,alpha){if(r<=0||alpha<=0)return;c.globalAlpha=Math.min(1,alpha);c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();}
 function capsule(x,y,len,w,color,alpha){c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x-len,y);c.lineTo(x,y);c.stroke();}
 for(let i=0;i<profile.rounds;i++)for(let lane=0;lane<2;lane++){
  const p=rsbRound165(i,lane,age,span,profile.rounds),u=p.u,side=lane===0?-1:1;
  const muzzle={x:a.x+ux*start-uy*side*9,y:a.y+uy*start+ux*side*9};
  const flash=age-p.delay;if(flash>=0&&flash<90){const f=1-flash/90;dot(muzzle.x,muzzle.y,9*f+2,'#ff5313',f*.20*profile.glow);dot(muzzle.x,muzzle.y,4*f+1,'#ffe4a1',f*.86);}
  if(!p.active)continue;
  const x=a.x+ux*(start+span*u)-uy*p.offset,y=a.y+uy*(start+span*u)+ux*p.offset,len=Math.min(p.length,7+span*u),width=profile.width*(l.enhanced===true?1.67:1);
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
  if(classic&&window.ggClassicPack){c.save();c.translate(-len/2,0);c.globalAlpha=1;const packed=window.ggClassicPack.draw(c,'projectile:laser:RSB-75'+(l.enhanced?':wide':''),{width:len+12,height:Math.max(8,width*3),angle:Math.atan2(dy,dx),rotated:true,time:age});c.restore();if(packed){c.restore();drawn++;continue;}}
  capsule(0,0,len+22,width*3.2,'#ff3108',.11*profile.glow);
  capsule(0,0,len+9,width*1.9,'#ff5412',.30*profile.glow);
  capsule(0,0,len,width,'#ff942f',.97);
  capsule(0,0,len*.83,width*.33,'#fff5d6',.98);
  // A luminous energy front, not a solid projectile.
  if(profile.glow>.55)light175(c,0,0,width*2.4,'#ff6322','plasma',.55*profile.glow,0,1.25);dot(0,0,width*1.55,'#ff3810',.12*profile.glow);dot(0,0,width*.73,'#ffca77',.72);dot(0,0,width*.28,'#fffdf0',.97);
  const tipCount=profile.glow>.7?7:3;
  for(let k=0;k<tipCount;k++){const z=k+1,angle=k*2.399+i*.3+age*.018,rr=width*(.55+z*.24),x=Math.cos(angle)*rr,y=Math.sin(angle)*rr;c.beginPath();c.moveTo(x,y);c.lineTo(x-5-z*2,y+Math.sin(angle)*3);stroke(k%3?'#ffbc66':'#fff6d2',1.5,.67/z);dot(x,y,1.4,'#ffe9b7',.70/z);}
  for(let k=0;k<5;k++){const z=k+1,rr=width*(.7+z*.25);dot(-len-z*7,Math.sin(i*3+lane+z*2)*rr,Math.max(.5,2-z*.25),'#ffb048',.72/z);}
  c.restore();drawn++;
 }
 const travel=rsbRound165(0,0,0,span,profile.rounds).travel,impactAge=age-travel;
 if(impactAge>=0){
  const f=Math.max(0,1-impactAge/(RSB_LIFE165-travel)),u=1-f,x=b.x-ux*end,y=b.y-uy*end;
  for(let k=0;k<3;k++){const phase=(impactAge-k*42)/430;if(phase<0||phase>=1)continue;const rr=5+Math.sqrt(phase)*(22+k*8),alpha=(1-phase)*f;c.beginPath();c.ellipse(x,y,rr,rr*.65,Math.atan2(dy,dx),0,tau);stroke('#ff4014',8,alpha*.14*profile.glow);stroke('#ffad58',1.5,alpha*.72);}
  for(let i=0;i<profile.sparks;i++){const ang=i*2.39996+(l.x+l.y)*.003,rr=5+u*(28+i%7*8),px=x+Math.cos(ang)*rr,py=y+Math.sin(ang)*rr,tail=(6+i%5*2)*f;c.beginPath();c.moveTo(px,py);c.lineTo(px-Math.cos(ang)*tail,py-Math.sin(ang)*tail);stroke('#ff450c',5,f*.17*profile.glow);stroke(i%4?'#ff9b46':'#fff0c3',1.5,f*.85);dot(px,py,1+f,'#ffbc65',f*.70);}
  const lastImpact=(profile.rounds-1)*63+12,burst=impactAge<=lastImpact?Math.max(0,1-(impactAge%63)/100):Math.max(0,1-(impactAge-lastImpact)/180);if(burst>0&&profile.glow>.55){light175(c,x,y,25+burst*31,'#ff5416','plasma',burst*.55*profile.glow,impactAge*.003);light175(c,x,y,40+u*25,'#ff6322','mist',f*.20*profile.glow,-impactAge*.001);}dot(x,y,12+burst*16,'#ff5416',burst*.25*profile.glow);dot(x,y,4+burst*8,'#fff0c5',burst*.85);
 }
 // Residual particles stay in world space along the travelled route.
 for(let i=0;i<profile.sparks;i++){const u=(i+.5)/profile.sparks,at=travel*u+(i%profile.rounds)*63,elapsed=age-at;if(elapsed<0||elapsed>=720)continue;const f=1-elapsed/720,off=Math.sin(i*7.1)*(4+elapsed*.035),x=a.x+ux*(start+span*u)-uy*off,y=a.y+uy*(start+span*u)+ux*off;dot(x,y,3*f+1,'#ff4e16',f*.15*profile.glow);dot(x,y,1.3*f+.5,'#ffc17b',f*.70);}
 }finally{c.restore();}return drawn||1;
}
function drawLasers(t){const batch=[],sparkEvents=[];const projectiles=window.ggProjectiles238,baseGlow=qualityProfiles[quality].glow,classic=window.ggVisualTheme?.current()==='classic';pruneEffects(lasers,t,projectiles?.ROCKET_LIFE||projectiles?.LIFE||180);const detail=combatDetail143(),glow=baseGlow*detail;for(const l of lasers){const shotGlow=l.sourceId===meId||l.targetId===meId?baseGlow:glow;if(rocket8500(ctx,l,t,projectiles))continue;if(l.ammo==='RSB-75'&&l.kind==='player'){const count=drawRsb164(ctx,l,t,shotGlow);if(l.diagnosticId&&count>0&&trace148&&trace148.rendered.size<100)trace148.rendered.add(l.diagnosticId);if(l.diagnosticId&&l.diagnosticId===laserDiag.lastId)laserDiag.drawn=Math.max(laserDiag.drawn,count);continue;}if(projectiles){if(l.rocketVisual){const target=entities.get('n'+l.targetId)||entities.get('p'+l.targetId);projectiles.drawRocketSalvo(ctx,l,t,screen,target,camera,W,H,classic?window.ggClassicPack:null,shotGlow);continue;}if(l.pair){const target=entities.get('n'+l.targetId)||entities.get('p'+l.targetId);const count=projectiles.drawPairedPilot(ctx,l,t,screen,target,camera,W,H,shotGlow);if(l.diagnosticId&&count>0&&trace148&&trace148.rendered.size<100)trace148.rendered.add(l.diagnosticId);if(l.diagnosticId&&l.diagnosticId===laserDiag.lastId)laserDiag.drawn=Math.max(laserDiag.drawn,count);continue;}const sample=projectiles.sample(l,t);if(sample?.dual&&sample.impact!==null){const target=entities.get('n'+l.targetId)||entities.get('p'+l.targetId);if(projectiles.visible(sample,camera,W,H,200))projectiles.drawPilotImpact(ctx,sample,screen,target,l);continue;}if(projectiles.visible(sample,camera,W,H)){if((gpuProjectilesEnabled||quality==='ultra')&&!classic&&quality!=='low'&&detail>0&&sample.impact!==null&&sample.ammo!=='SAB-50')sparkEvents.push({x:sample.head.x,y:sample.head.y,progress:sample.impact,kind:sample.rocket?'rocket':'laser',color:sample.color});if(classic&&!sample.npcProfile&&projectiles.drawPack?.(ctx,sample,screen,window.ggClassicPack,t))continue;if(gpuProjectilesEnabled&&!classic&&!sample.npcProfile&&gpuProjectiles?.eligible(sample)){batch.push(sample);continue;}const h=sample.impact!==null?screen(sample.head.x,sample.head.y):null;if(!h||sample.alien||!impactCache?.draw(ctx,sample,h.x,h.y,shotGlow,DPR))projectiles.draw(ctx,sample,screen,shotGlow,classic);}continue;}const a=screen(l.x,l.y),b=screen(l.tx,l.ty);if(!segmentIntersectsViewport(a,b,W,H,45))continue;if(window.ggVisualTheme?.current()==='classic'&&window.ggClassicArt?.beam){window.ggClassicArt.beam(ctx,a,b,l,(t-l.born)/180,shotGlow);continue;}const color=l.kind==='rocket'?'#ffcf68':l.kind==='player'?'#83ffb5':l.kind==='boss'?'#79aaff':'#ff7766';ctx.save();ctx.globalAlpha=1-(t-l.born)/180;ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=13*shotGlow;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.lineWidth=1;ctx.strokeStyle='#fff';ctx.stroke();ctx.restore();}const particleEngine=window.ggImpactParticles287,particles=particleEngine?.build(sparkEvents,quality,Math.floor((effectBudget?.budget()??160)*detail),true)||[];if(batch.length||particles.length){const extra=gpuProjectilesEnabled&&gpuProjectiles&&particles.length
 ?particleEngine.vertices(particles,screen,true):null;if(!gpuProjectilesEnabled||!gpuProjectiles?.draw(ctx,batch,screen,W,H,DPR,glow,extra)){for(const sample of batch)projectiles.draw(ctx,sample,screen,glow,classic);particleEngine?.drawCanvas(ctx,particles,screen);}}}
function drawDamageNumbers(t){const duration=1500;pruneEffects(damageNumbers,t,duration);for(const d of damageNumbers){const target=combatTargetVisual(d.targetId);if(target){d.x=target.x;d.y=target.y;}const q=screen(d.x,d.y);if(!intersectsViewport(q,180))continue;const age=Math.max(0,(t-d.born)/duration);ctx.save();ctx.globalAlpha=Math.min(1,(1-age)*3);ctx.font='900 23px system-ui';ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#160307';ctx.fillStyle='#ff5c59';const y=q.y-Math.max(72,d.offset||64)-age*32,label=d.renderLabel??(d.renderLabel=({miss:"FALLO",blocked:"BLOQUEADO",protected:"PROTEGIDO"})[d.outcome]||fmt(d.amount));if(!d.weapon||d.weapon==='laser'){ctx.strokeText(label,q.x,y);ctx.fillText(label,q.x,y);if(trace148&&d.amount>0&&!d.traceDrawn){d.traceDrawn=true;trace148.damageDrawn=(trace148.damageDrawn||0)+1;}}else if(!globalThis.ggText281?.draw(ctx,label,q.x,y,DPR)){ctx.strokeText(label,q.x,y);ctx.fillText(label,q.x,y);}ctx.restore();}}
let radarGrid=null,radarLast=0,radarMap=null,radarTheme=null,radarBackgroundKey181=null;const radarIntervals={low:200,medium:150,high:100};
function radarBackground181(g,r,map,theme,level){
 const {left,top,width,height}=r;g.save();try{g.translate(left,top);g.beginPath();g.rect(0,0,width,height);g.clip();
 g.fillStyle='#030813';g.fillRect(0,0,width,height);
 if(theme==='classic'){window.ggGraphics161.sky(g,width,height,map);}else{drawSpace178(g,width,height,{x:world.w/2,y:world.h/2},world,map,level);}
 const rnd=spaceRandom178(spaceSeed178(map));for(let i=0;i<72;i++){const x=rnd()*width,y=rnd()*height;g.globalAlpha=.12+rnd()*.35;g.fillStyle=i%5===0?'#a7dfff':'#dce8fa';g.fillRect(x,y,i%9===0?1.4:.8,i%9===0?1.4:.8);}
 g.globalAlpha=1;g.fillStyle='rgba(2,7,15,.30)';g.fillRect(0,0,width,height);
 }finally{g.restore();}
}
function radarMarkers181(state,me,portals,stations,now){const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),range=me?.abilities?.recon?.until>now?6000:3000,near=p=>!!me&&Math.hypot(me.x-p.x,me.y-p.y)<=range;const out=[];
 for(const n of state.npcs||[])if(valid(n)&&!n.deadUntil&&n.hp!==0&&near(n))out.push({kind:n.type==='boss'?'boss':'npc',x:n.x,y:n.y,color:n.type==='boss'?'#ffae55':'#ff645f'});
 for(const p of state.players||[])if(valid(p)&&!p.deadUntil){if(p.id===me?.id){out.push({kind:'own',x:p.x,y:p.y,color:'#73ffda'});continue;}if(!near(p))continue;const enemy=state.map==='UBA'?ubaEnemy(p.id):!!me?.company&&!!p.company&&p.company!==me.company;out.push({kind:enemy?'enemy':'ally',x:p.x,y:p.y,color:enemy?'#ff344c':'#6bbcff'});}
 if(valid(state.base))out.push({kind:'base',x:state.base.x,y:state.base.y,color:state.base.color||'#6acfff',label:state.base.name||'BASE'});
 for(const a of stations||[])if(valid(a)&&a.station)out.push({kind:'cbs',x:a.x,y:a.y,color:a.station.state==='protected'?'#8dc5ff':'#ffd166',label:'CBS'});
 for(const p of portals||[])if(valid(p))out.push({kind:'portal',x:p.x,y:p.y,color:p.kind==='galaxy'?'#f0cc73':p.kind==='exit'?'#73ffae':'#7fe8ff',label:p.kind==='exit'?'SALIDA':String(p.to||'PORTAL')});
 const ball=state.spaceball?.ball;
 if(valid(ball))out.push({kind:'spaceball',x:ball.x,y:ball.y,color:'#ffe298'});
 const order={npc:0,boss:1,ally:2,enemy:3,base:4,cbs:5,portal:6,own:7,spaceball:8};return out.sort((a,b)=>order[a.kind]-order[b.kind]);
}
function radarLandmark182(c,p,r,labels){
 const k=p.kind;if(!['portal','base','cbs'].includes(k))return;
 const x=Math.max(r.left+1,Math.min(r.left+r.width-1,r.left+p.x*r.sx)),y=Math.max(r.top+1,Math.min(r.top+r.height-1,r.top+p.y*r.sy));
 c.save();try{c.translate(x,y);c.lineJoin='round';c.lineWidth=3.2;c.strokeStyle='#02070f';c.beginPath();
 if(k==='portal'){c.arc(0,0,8,0,Math.PI*2);}else{const n=k==='base'?4:6;for(let i=0;i<n;i++){const a=i*Math.PI*2/n+Math.PI/4,xx=Math.cos(a)*9,yy=Math.sin(a)*9;i?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.closePath();}
 c.stroke();c.strokeStyle=p.color;c.lineWidth=1.7;c.stroke();}finally{c.restore();}
 const label=String(p.label||'').slice(0,12);if(!label)return;
 c.save();try{c.font='bold 9px system-ui';c.textAlign='center';c.textBaseline='middle';const half=c.measureText(label).width/2+3,xx=Math.max(r.left+half,Math.min(r.left+r.width-half,x));
 for(const dy of [-15,15,-25,25]){const yy=y+dy,rect={x:xx-half,y:yy-6,w:2*half,h:12};if(rect.y<r.top||rect.y+rect.h>r.top+r.height||labels.some(v=>rect.x<v.x+v.w&&rect.x+rect.w>v.x&&rect.y<v.y+v.h&&rect.y+rect.h>v.y))continue;labels.push(rect);c.fillStyle='rgba(3,9,17,.82)';c.fillRect(rect.x,rect.y,rect.w,rect.h);c.fillStyle=p.color;c.fillText(label,xx,yy);break;}
 }finally{c.restore();}
}
function radarIcon181(c,p,r){const x=Math.max(r.left+1,Math.min(r.left+r.width-1,r.left+p.x*r.sx)),y=Math.max(r.top+1,Math.min(r.top+r.height-1,r.top+p.y*r.sy)),k=p.kind; c.save();try{c.translate(x,y);c.strokeStyle=p.color;c.fillStyle=p.color;c.lineWidth=1.5;
 if(k==='portal'){c.fillStyle='#06121d';c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();c.stroke();c.fillStyle=p.color;c.beginPath();c.arc(0,0,2,0,Math.PI*2);c.fill();}
 else if(k==='base'||k==='cbs'){c.fillStyle='#091421';c.beginPath();const n=k==='base'?4:6;for(let i=0;i<n;i++){const a=i*Math.PI*2/n+Math.PI/4,px=Math.cos(a)*7,py=Math.sin(a)*7;i?c.lineTo(px,py):c.moveTo(px,py);}c.closePath();c.fill();c.stroke();c.fillStyle=p.color;c.fillRect(-2,-2,4,4);if(k==='cbs'){c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.lineWidth=.8;c.stroke();}}
 else if(k==='enemy'||k==='boss'){const size=k==='enemy'?4:3.8;c.beginPath();c.moveTo(0,-size);c.lineTo(size,0);c.lineTo(0,size);c.lineTo(-size,0);c.closePath();c.fill();c.strokeStyle='#330810';c.lineWidth=.8;c.stroke();}
 else if(k==='spaceball'){c.fillStyle='#24180c';c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();c.stroke();c.fillStyle=p.color;c.beginPath();c.arc(0,0,3,0,Math.PI*2);c.fill();}
 else if(k==='own'){c.fillStyle='#09232b';c.beginPath();c.arc(0,0,5,0,Math.PI*2);c.fill();c.stroke();c.fillStyle=p.color;c.beginPath();c.arc(0,0,2.2,0,Math.PI*2);c.fill();}
 else{c.beginPath();c.arc(0,0,k==='npc'?2.4:2.7,0,Math.PI*2);c.fill();}
 }finally{c.restore();}
}
const radarColumns=8,radarRows=6,radarMargin=13;
function radarProjection(w,h,worldW,worldH){return {left:radarMargin,top:radarMargin,width:w-radarMargin-2,height:h-radarMargin-2,sx:(w-radarMargin-2)/worldW,sy:(h-radarMargin-2)/worldH};}
function radarSector(x,y,w,h){const col=Math.max(0,Math.min(radarColumns-1,Math.floor(x/w*radarColumns))),row=Math.max(0,Math.min(radarRows-1,Math.floor(y/h*radarRows)));return String.fromCharCode(65+row)+(col+1);}
window.ggMobileRadarRC055=()=>{
 if(document.documentElement.dataset.ggDevice!=='mobile')return null;
 if(!joined)return null;
 radar();
 return {
  canvas:mini,
  map:String(state.map??(gateState.inside?'GG-'+gateState.gate:'space'))
 };
};


function radar(){
 const now=performance.now(),w=mini.width,h=mini.height,theme=window.ggVisualTheme?.current()||'gold',r=radarProjection(w,h,world.w,world.h),{left,top,width,height,sx,sy}=r,level=spaceProfile178(theme,quality,techVolumeMode156(combatDetail143())),map=state.map??(gateState.inside?'GG-'+gateState.gate:'space'),bgKey=theme+':'+map+':'+level+':'+w+':'+h;
 if(radarBackgroundKey181===bgKey&&now-radarLast<(radarIntervals[quality]??radarIntervals.high))return;
 radarLast=now;radarMap=state.map;
 if(!radarGrid||radarBackgroundKey181!==bgKey){
  radarTheme=theme;radarBackgroundKey181=bgKey;radarGrid=document.createElement('canvas');radarGrid.width=w;radarGrid.height=h;const g=radarGrid.getContext('2d');
  g.fillStyle=theme==='classic'?'#020609':'#060d17';g.fillRect(0,0,w,h);radarBackground181(g,r,map,theme,level);
  g.strokeStyle=theme==='classic'?'#314d5b':'#344354';g.lineWidth=1;g.beginPath();
  for(let i=0;i<=radarColumns;i++){const x=left+i*width/radarColumns;g.moveTo(x,top);g.lineTo(x,top+height);}
  for(let i=0;i<=radarRows;i++){const y=top+i*height/radarRows;g.moveTo(left,y);g.lineTo(left+width,y);}
  g.stroke();g.fillStyle='#c5d4e0';g.font='9px system-ui';g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<radarColumns;i++)g.fillText(String(i+1),left+(i+.5)*width/radarColumns,6);
  for(let i=0;i<radarRows;i++)g.fillText(String.fromCharCode(65+i),6,top+(i+.5)*height/radarRows);
 }
 const wallNow=Date.now();m.drawImage(radarGrid,0,0);
 function dot(x,y,c,radius){const px=left+x*sx,py=top+y*sy;if(theme==='classic'&&window.ggClassicHud){window.ggClassicHud.marker(m,px,py,c,radius);return;}m.fillStyle=c;m.beginPath();m.arc(px,py,radius,0,Math.PI*2);m.fill();}
 for(const mine of state.mines||[])dot(mine.x,mine.y,'#ff654b',1.5);
 // RC182: no collectible or resource-box markers on the tactical minimap.
 if(petLocatorView?.map===state.map&&petLocatorView.until>wallNow&&petLocatorView.mode===petMode){const x=left+petLocatorView.x*sx,y=top+petLocatorView.y*sy;m.save();m.strokeStyle=petMode==='locate-resource'?'#62ffdc':'#ffb657';m.lineWidth=2;m.beginPath();m.arc(x,y,6,0,Math.PI*2);m.stroke();m.beginPath();m.moveTo(x-9,y);m.lineTo(x+9,y);m.moveTo(x,y-9);m.lineTo(x,y+9);m.stroke();m.restore();}
 if(icePing?.map===state.map&&icePing.until>wallNow)dot(icePing.x,icePing.y,'#4fff89',4);
 if(hitacPing?.map===state.map&&hitacPing.until>wallNow)dot(hitacPing.x,hitacPing.y,'#bc86ff',4);
 const me=state.players.find(p=>p.id===meId);
 m.save();m.beginPath();m.rect(left,top,width,height);m.clip();m.strokeStyle=theme==='classic'?'#dce8ec':'#b8d5f5';m.globalAlpha=.7;m.strokeRect(left+(camera.x-W/(2*mapZoom))*sx,top+(camera.y-H/(2*mapZoom))*sy,W*sx/mapZoom,H*sy/mapZoom);m.restore();
 const markers=radarMarkers181(state,me,visiblePortals(),cbsMarkerMap===state.map&&!gateState.inside?cbsMarkers:[],wallNow);
 if(groupMarker&&groupMarker.map===state.map)markers.push({...groupMarker,kind:'ally',color:'#4dff75'});
 for(const p of markers)radarIcon181(m,p,r);
 // Keep outlines visible even when the pilot overlaps a landmark.
 const landmarkLabels=[];for(const p of markers)radarLandmark182(m,p,r,landmarkLabels);

 setHudText($('gg171-radar-map'),state.map||(gateState.inside?'GG '+gateState.gate.toUpperCase():'—'));
 setHudText($('gg171-radar-sector'),me?'Cuadrante '+radarSector(me.x,me.y,world.w,world.h):'Cuadrante —');
}
const shipStickers=[["GG EZ",244,72,223,142],["PA LA BASE",482,72,214,142],["A MIMIR",710,72,216,142],["SENTADO",939,72,222,142],["SIGUIENTE",244,228,223,141],["DE VUELTA AL LOBBY",482,228,214,141],["FACILITO",710,228,216,141],["DOMADO",939,228,222,141],["PA LA CASA MI REY",244,383,223,140],["TE FALTÓ CALLE",482,383,214,140],["PURO HUMO",710,383,216,140],["CHAO NOS VIMOS",939,383,222,140],["GRACIAS POR EL LOOT",244,537,223,145],["TE FALTAN MANOS",482,541,214,141],["BOOM PAL LOBBY",710,541,216,141],["DELETEADO",939,539,222,143]];
const shipStickerKeys='1234567890qwerty';
function shipStickerArt(index,width){
 const [name,x,y,w,h]=shipStickers[index];
 const art=document.createElement('span'),scale=width/w;
 art.setAttribute('role','img');
 art.setAttribute('aria-label',name);
 Object.assign(art.style,{display:'block',width:width+'px',height:h*scale+'px',
  backgroundImage:'url(/assets/ship-stickers/frases.jpg)',
  backgroundSize:1408*scale+'px '+768*scale+'px',
  backgroundPosition:-x*scale+'px '+-y*scale+'px',backgroundRepeat:'no-repeat',
  borderRadius:'4px'});
 return art;
}
function sendCommunityChat(channel,text,sticker){
 return new Promise((resolve,reject)=>socket.timeout(5000).emit('gg:chat',{channel,text,sticker},(error,result)=>{
  if(error||!result?.ok)reject(Error(result?.error||'Chat no disponible'));
  else resolve();
 }));
}
const communityHistory={global:[],es:[],clan:[],company:[]};
let repaintCommunityChat;
socket.on('gg:chat',message=>{
 const history=Object.hasOwn(communityHistory,message?.channel)?communityHistory[message.channel]:null;
 if(!history)return;
 history.push(message);
 if(history.length>60)history.shift();
 repaintCommunityChat?.();
});
socket.on('disconnect',()=>{
 for(const history of Object.values(communityHistory))history.length=0;
 repaintCommunityChat?.();
});
window.ggInstallCommunityChat=panel=>{
 if(!panel)return;
 panel.dataset.key='chat';panel.querySelector(':scope > p')?.remove();
 const tabs=document.createElement('div'),log=document.createElement('div'),form=document.createElement('form');
 const input=document.createElement('input'),note=document.createElement('small'),buttons=new Map();
 tabs.className='gg-chat-tabs';log.className='gg-chat-log';log.setAttribute('role','log');
 input.maxLength=160;input.setAttribute('aria-label','Mensaje de chat');note.setAttribute('role','status');
 let channel='global';
 function paint(){
  log.replaceChildren();
  for(const message of communityHistory[channel]){
   const row=document.createElement('p'),name=document.createElement('strong');
   name.textContent=message.name+': ';row.append(name,document.createTextNode(message.text));log.append(row);
  }
  log.scrollTop=log.scrollHeight;
 }
 for(const [key,label] of [['global','Global'],['es','Español'],['clan','Clan'],['company','Empresa']]){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.setAttribute('aria-pressed',String(key===channel));
  button.onclick=()=>{
   channel=key;note.textContent='';input.placeholder='Mensaje en '+label;
   for(const [id,control] of buttons)control.setAttribute('aria-pressed',String(id===key));
   paint();input.focus();
  };
  buttons.set(key,button);tabs.append(button);
 }
 input.placeholder='Mensaje en Global';form.append(input,note);
 form.onsubmit=async event=>{
  event.preventDefault();const text=input.value.trim();if(!text||input.readOnly)return;
  input.readOnly=true;note.textContent='';
  try{await sendCommunityChat(channel,text);input.value='';}
  catch(error){note.textContent=error.message;}
  finally{input.readOnly=false;}
 };
 repaintCommunityChat=paint;panel.append(tabs,log,form);paint();
};
window.addEventListener('keydown',event=>{
 if(event.key!=='Enter'||event.repeat||event.defaultPrevented||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||
    !joined||!socket.connected||!state.players.find(p=>p.id===meId)?.godAllowed||
    document.querySelector('dialog:modal')||(event.target?.closest?.('input,textarea,select,[contenteditable]')||(event.target?.closest?.('button,a')&&!event.target?.closest?.('dialog.gg-group-window'))))return;
 event.preventDefault();
 if(document.querySelector('.gg-ship-message'))return;
 const form=document.createElement('form'),input=document.createElement('input');
 const picker=document.createElement('div'),toggle=document.createElement('button');
 form.className='gg-ship-message';
 input.maxLength=160;input.placeholder='Mensaje sobre tu nave';input.setAttribute('aria-label',input.placeholder);
 toggle.type='button';toggle.textContent='Imágenes';toggle.setAttribute('aria-expanded','false');
 picker.className='gg-ship-sticker-picker';picker.hidden=true;
 let sending=false;
 function showPicker(open){
  picker.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
  if(open)picker.firstElementChild.focus();else input.focus();
 }
 async function send(message){
  if(sending)return;
  sending=true;
  try{
   await sendCommunityChat('ship',message.text,message.sticker);
   ownShipMessage={...message,until:performance.now()+5000};
   form.remove();
  }catch(error){notice(error.message);}
  finally{sending=false;}
 }
 shipStickers.forEach(([name],index)=>{
  const choice=document.createElement('button'),key=document.createElement('kbd');
  choice.type='button';key.textContent=shipStickerKeys[index].toUpperCase();
  choice.setAttribute('aria-label',name+' ('+key.textContent+')');
  choice.append(shipStickerArt(index,70),key);picker.append(choice);
  choice.onclick=()=>send({sticker:index});
 });
 toggle.onclick=()=>showPicker(picker.hidden);
 form.append(input,toggle,picker);document.getElementById('hud').append(form);input.focus();
 form.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();form.remove();return;}
  if(e.key==='ArrowDown'&&e.target===input){e.preventDefault();e.stopPropagation();showPicker(true);return;}
  if(e.key==='Enter'){
   e.stopPropagation();
   if(e.repeat)e.preventDefault();
  }
  if(picker.hidden||e.target===input||e.altKey||e.ctrlKey||e.metaKey)return;
  const index=shipStickerKeys.indexOf(e.key.toLowerCase());
  if(!e.repeat&&e.key.length===1&&index>=0){
   e.preventDefault();e.stopPropagation();send({sticker:index});
  }
 });
 form.addEventListener('focusout',()=>queueMicrotask(()=>{
  if(!form.contains(document.activeElement)&&!sending)form.remove();
 }));
 form.onsubmit=e=>{
  e.preventDefault();
  const text=input.value.trim();
  if(text){send({text});return;}
  if(picker.hidden)showPicker(true);
 };
});
socket.on('gg:missionProgress',()=>window.dispatchEvent(new Event('gg:missionProgress')));
socket.on('gg:pilotSummary',r=>{const fields={userUridium:r.uridium,userPoints:r.points,userAliens:r.aliens,userKills:r.kills,userDeaths:r.deaths,userKeys:r.keys,shipCargo:r.cargo};for(const [id,value] of Object.entries(fields))setHudText($(id),value==null?'—':fmt(Number(value)));setHudText($('userPremium'),r.premiumSeconds==null?'—':r.premiumSeconds>0&&r.premiumSeconds<3600?Math.ceil(r.premiumSeconds/60)+' min':fmt(Math.floor(r.premiumSeconds/3600))+' h');});
const configButton=$('shipConfigSwitch');let activeConfigNumber=null,configPending=null,configTimer=null,configReadyAt=0,configWake=null;
function configCooldown(ms){configReadyAt=performance.now()+ms;clearTimeout(configWake);configWake=setTimeout(()=>updateConfigButton(activeConfigNumber),ms+1);}
function updateConfigButton(n){if(n!==1&&n!==2)return;activeConfigNumber=n;setHudText($('shipConfig'),n);if(configPending===n){configPending=null;clearTimeout(configTimer);}if(configButton)configButton.disabled=configPending!==null||performance.now()<configReadyAt;}
socket.on('gg:shipStats',r=>{visualSpeed=Number.isFinite(r.speed)?Math.max(0,r.speed):0;setHudText($('shipDamage'),fmt(r.damage));setHudText($('shipSpeed'),fmt(r.speed));updateConfigButton(r.config);});
socket.on('v13:loadoutApplied',r=>updateConfigButton(r.active+1));
if(configButton)configButton.onclick=async()=>{if(!joined||!socket.connected||configPending!==null||performance.now()<configReadyAt||!activeConfigNumber)return;const target=activeConfigNumber===1?2:1;configPending=target;configButton.disabled=true;try{const response=await fetch('/api/v13/config/activate',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({active:target-1})});const result=await response.json();if(!response.ok||result.active!==target-1){if(result.retryAfterMs)configCooldown(result.retryAfterMs);throw Error(result.error||'No se pudo cambiar la configuración');}configCooldown(result.cooldownMs??5000);socket.emit('v13:reload');configTimer=setTimeout(()=>{if(configPending!==target)return;configPending=null;updateConfigButton(activeConfigNumber);notice('Configuración guardada; activación sin confirmar');},8000);}catch(e){configPending=null;updateConfigButton(activeConfigNumber);notice(e.message);}};

function setHudText(node,value){if(node&&node.textContent!==String(value))node.textContent=String(value);}
function setHudValue(node,value){if(node&&Number(node.value)!==value)node.value=value;}
window.ggGateEmblem={
 player:()=>state.players.find(p=>p.id===meId),
 set(value){
  return new Promise((resolve,reject)=>{
   socket.timeout(5000).emit('gold:gateEmblem',value,(error,result)=>{
    if(error||!result?.ok)return reject(new Error(result?.error||'No se pudo confirmar la insignia'));
    resolve();
   });
  });
 }
};
let adminGateExit=null;
function updateAdminGateExit(p){
 if(!p?.godAllowed||!p.adminGateVisit){
  adminGateExit?.remove();adminGateExit=null;
  return;
 }
 if(adminGateExit)return;
 const button=document.createElement('button');
 button.type='button';button.textContent='Salir del portal';
 button.style.cssText='position:fixed;top:72px;right:16px;z-index:25;padding:8px 14px;border:1px solid #b99b58;border-radius:6px;background:#171b24;color:#f5d992;cursor:pointer';
 button.onclick=async()=>{
  button.disabled=true;
  try{await window.ggAdminGateVisit({action:'leave'});}
  catch(error){notice(error.message);button.disabled=false;}
 };
 document.body.append(button);adminGateExit=button;
}
socket.on('disconnect',()=>updateAdminGateExit(null));
window.ggDismissTarget8478=()=>{const q=$('targetPanel');if(q)q.dataset.gg8478Dismissed=String(selected);};
// GG_OWNER_ABILITIES_RC8488
function ownerAbilities8488(p){const mount=document.getElementById('gg-user-stats');if(!mount)return;let b=document.getElementById('gg8488-owner-abilities');if(!p?.godAllowed){if(b)b.remove();return;}if(!b){b=document.createElement('button');b.type='button';b.id='gg8488-owner-abilities';b.textContent='HABILIDADES';b.title='Habilidades exclusivas del administrador';b.style.cssText='grid-column:1/-1;color:#eac66d;border:1px solid #8e713c;background:#182130;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer';b.onclick=()=>{if(window.gg15Pilot?.()?.godAllowed)window.gg13Open?.('Habilidades');};mount.append(b);}}
function updateHud(p){ownerAbilities8488(p);updateAdminGateExit(p);if(!p)return;const traceButton=document.getElementById('gg148-trace');if(traceButton)traceButton.hidden=!p.godAllowed;const followButton=document.getElementById('gg149-follow');if(followButton)followButton.hidden=!p.godAllowed;updatePremiumHud(p);setHudText($('pilotName'),(p.clanTag?'['+p.clanTag+'] ':'')+p.name);setHudText($('pilotTitle'),p.title||'');setHudText($('userLevel'),p.level);setHudText($('userXp'),fmt(p.experience));setHudText($('userHonor'),fmt(p.honor||0));window.dispatchEvent(new CustomEvent('gg18:abilityState',{detail:p}));const sector=document.querySelector('.topbar .brand small');setHudText(sector,state.map?'SECTOR '+state.map:gateState.inside?'GG '+gateState.gate.toUpperCase():'ESPACIO');const god=document.getElementById('godMenu');if(god){const visible=!!p.godAllowed,enabled=!!(p.godMode||p.oneShot);if(god.hidden===visible)god.hidden=!visible;const pressed=String(enabled);if(god.getAttribute('aria-pressed')!==pressed){god.setAttribute('aria-pressed',pressed);god.textContent=enabled?'CONTROL ACTIVO':'CONTROLADOR';god.title='Controlador de administrador';}}const progress=document.getElementById('progressInfo');setHudText(progress,'Nivel '+p.level+' · '+fmt(p.experience)+' EXP · Honor '+fmt(p.honor||0)+' · '+(['','MMO','EIC','VRU'][p.company]||''));setHudText($('online'),state.players.length+' pilotos');setHudText($('credits'),fmt(p.credits));setHudValue($('hp'),window.ggGraphics161.safeRatio(p.hp,p.maxHp)*100);setHudValue($('shield'),window.ggGraphics161.safeRatio(p.shield,p.maxShield)*100);setHudText($('hpText'),fmt(p.hp)+' / '+fmt(p.maxHp));setHudText($('shieldText'),fmt(p.shield)+' / '+fmt(p.maxShield));setHudText($('coords'),p.deadUntil?'Reapareciendo…':`X ${Math.round(p.x)} / Y ${Math.round(p.y)}`);const n=petTargetVisual(selected)||state.npcs.find(n=>n.id===selected)||state.players.find(n=>n.id===selected&&n.id!==meId)||(state.hitac?.units||[]).find(u=>'hitac:'+u.id===selected)||[state.ice?.boss,...(state.ice?.icy||[])].filter(Boolean).find(u=>'ice:'+u.id===selected);const panel8478=$('targetPanel');if(!n||panel8478.dataset.gg8478Dismissed!==String(selected))delete panel8478.dataset.gg8478Dismissed;const hide8478=!n||panel8478.dataset.gg8478Dismissed===String(selected);if(panel8478.hidden!==hide8478)panel8478.hidden=hide8478;if(n){setHudText($('targetName'),n.name);setHudValue($('targetHp'),window.ggGraphics161.safeRatio(n.hp,n.maxHp)*100);setHudValue($('targetShield'),window.ggGraphics161.safeRatio(n.shield,n.maxShield)*100);setHudText($('targetRange'),distance(p,n)<=650?'En alcance de láser':`Distancia ${Math.round(distance(p,n))} / 650`);} $('fire').classList.toggle('active',attacking);if($('fire').getAttribute('aria-pressed')!==String(attacking))$('fire').setAttribute('aria-pressed',String(attacking));setHudText($('attackStatus'),attacking?'ATAQUE ACTIVO':'EN ESPERA');if(!mini.closest('[hidden]'))radar();}
// Keep a generous warm-up area around the viewport so entering entities interpolate normally.
const frameMonitor=window.ggFramePacing240?.createMonitor();let perfStart=0,perfFrames=0,perfFps=null,perfRtt=null,perfProbeAt=0,perfPending=false,perfGeneration=0;
window.ggPerformanceSnapshot=()=>{if(!joined||document.hidden||document.getElementById('gg-performance')?.hidden!==false)return null;return window.ggPerformance251?.build(frameMonitor?.stats(),{theme:window.ggVisualTheme?.current(),quality,fpsLimit,rtt:perfRtt,w:W,h:H,dpr:DPR,entities:entities.size,gpuRequested:gpuProjectilesEnabled,gpu:gpuProjectiles?.metrics(),particleBudget:effectBudget?.budget()})||null;};
function resetPerformanceWindow(){frameMonitor?.reset();gpuProjectiles?.resetMetrics();perfStart=0;perfFrames=0;}
function networkDiagnosticsVisible(){return joined&&!document.hidden&&document.getElementById('gg-performance')?.hidden===false;}
function networkPerformanceFrame(t){const panel=document.getElementById('gg-performance');if(!networkDiagnosticsVisible()){networkBytes=networkFrames=networkSkipped=0;networkSince=null;return;}if(networkSince===null){networkSince=t;setHudText(panel.querySelector('[data-network]'),'— KiB/s · midiendo');return;}if(t-networkSince>=1000){const seconds=(t-networkSince)/1000;const label=panel.querySelector('[data-network]');if(label)setHudText(label,(networkBytes/seconds/1024).toFixed(1)+' KiB/s estado · '+(networkFrames/seconds).toFixed(0)+' Hz · '+networkSkipped+' omit.');networkBytes=networkFrames=networkSkipped=0;networkSince=t;}}
let perfMinRC088=Infinity;
let perfSumRC088=0;
let perfCountRC088=0;

function performanceFrame(t){const panel=document.getElementById('gg-performance');if(!joined||document.hidden||!panel||panel.hidden){if(perfStart)resetPerformanceWindow();
 perfMinRC088=Infinity;
 perfSumRC088=0;
 perfCountRC088=0;
 return;}frameMonitor?.frame(t);if(!perfStart||t-perfStart>2500){perfStart=t;perfFrames=0;}else perfFrames++;const elapsed=t-perfStart;if(elapsed>=1000){perfFps=Math.round(perfFrames*1000/elapsed);
 perfMinRC088=Math.min(perfMinRC088,perfFps);
 perfSumRC088+=perfFps;
 perfCountRC088++;

 let extra=panel.querySelector('[data-rc088]');
 if(!extra){
  extra=document.createElement('div');
  extra.dataset.rc088='1';
  panel.appendChild(extra);
 }

 let npcs=0,players=0;
 for(const [key,v] of entities){
  if(v.data.deadUntil)continue;
  if(!intersectsViewport(screen(v.x,v.y),0))continue;
  if(key.startsWith('n'))npcs++;
  else if(key.startsWith('p'))players++;
 }

 const average=Math.round(perfSumRC088/perfCountRC088);
 extra.textContent=
  'Min: '+perfMinRC088+' | Prom: '+average+' FPS'
  +' | NPC: '+npcs+' | Pilotos: '+players
  +' | Disparos: '+lasers.length
  +' | GPU: '+(gpuProjectilesEnabled?'ON':'OFF');
perfStart=t;perfFrames=0;setHudText(panel.querySelector('[data-fps]'),perfFps+' FPS');const stat=frameMonitor?.stats();setHudText(panel.querySelector('[data-frame]'),stat?'P95 '+stat.p95.toFixed(1)+' ms':'P95 — ms');setHudText(panel.querySelector('[data-slow]'),stat?stat.slow+'/'+stat.count+' lentos':'— lentos');setHudText(panel.querySelector('[data-quality]'),({ultra:'Ultra',high:'Alta',medium:'Media',low:'Baja'})[quality]||'—');}
 if(!socket.connected){perfRtt=null;setHudText(panel.querySelector('[data-rtt]'),'— ms');return;}
 if(!perfPending&&t-perfProbeAt>=5000){perfProbeAt=t;perfPending=true;const start=performance.now(),generation=perfGeneration;socket.timeout(3000).emit('gg:latency',(err,r)=>{if(generation!==perfGeneration)return;perfPending=false;perfRtt=err||!r?.ok?null:Math.round(performance.now()-start);setHudText(panel.querySelector('[data-rtt]'),perfRtt===null?'— ms':perfRtt+' ms');});}
}
socket.on('disconnect',()=>{perfGeneration++;perfPending=false;perfRtt=null;perfProbeAt=0;const p=document.getElementById('gg-performance');if(p)setHudText(p.querySelector('[data-rtt]'),'— ms');});
document.addEventListener('visibilitychange',()=>{fpsLimiter?.reset();resetPerformanceWindow();const now=performance.now();last=now;pruneEffects(lasers,now,window.ggProjectiles238?.LIFE||180);pruneEffects(damageNumbers,now,1500);pruneEffects(kamiEffects,now,KAMI_VISUAL_MS);pruneEffects(mineEffects,now,SPECIAL_FX_LIFE152);});
// RC187: every player hull uses the same frame-rate independent visual turn response.
function smoothTurn187(v,target,dt,combat=false,manualFlight=false){
 if(!Number.isFinite(target)||!Number.isFinite(v.a)||!(dt>0))return;
 const delta=Math.atan2(Math.sin(target-v.a),Math.cos(target-v.a));
 if(Math.abs(delta)<.002){v.a=target;v.turnRate187=0;return;}
 if(manualFlight){
  const step=delta*(1-Math.exp(-dt*60));
  v.a=Math.atan2(Math.sin(v.a+step),Math.cos(v.a+step));
  v.turnRate187=Math.max(-10,Math.min(10,step/dt));
  return;
 }
 const cap=combat?21:16,desired=Math.max(-cap,Math.min(cap,delta*(combat?40:29))),prior=Number.isFinite(v.turnRate187)&&Math.sign(v.turnRate187)===Math.sign(delta)?v.turnRate187:Math.sign(delta)*Math.min(cap,Math.abs(desired)*.55);
 const rate=prior+(desired-prior)*(1-Math.exp(-dt*44)),step=rate*dt;
 if(Math.sign(step)===Math.sign(delta)&&Math.abs(step)>=Math.abs(delta)){v.a=target;v.turnRate187=0;return;}
 v.a=Math.atan2(Math.sin(v.a+step),Math.cos(v.a+step));v.turnRate187=rate;
}
// Manual flight starts each step at the currently displayed position, including on a new click.
function manualPilotStep(v,intent,now,dt,speed){
 const age=(now-v.motion?.lastReceived)/1000;
 if(!intent||!(speed>0)||!Number.isFinite(age)||!(dt>0))return null;
 const confirmed=v.data.moveSequence===intent.sequence;
 const pending=confirmed?0:Math.max(0,(now-intent.at)/1000);
 // Coast through a missed snapshot, then slow progressively during a longer gap.
 const gap=Math.max(age,pending);
 const confidence=1-clamp((gap-.65)/.55,0,1);
 const metrics=window.ggFlightTiming??={frameMs:0,snapshotGapMs:0,unconfirmedMs:0,reset(){
  this.frameMs=this.snapshotGapMs=this.unconfirmedMs=0;
 }};
 metrics.frameMs=Math.max(metrics.frameMs,dt*1000);
 metrics.snapshotGapMs=Math.max(metrics.snapshotGapMs,age*1000);
 metrics.unconfirmedMs=Math.max(metrics.unconfirmedMs,pending*1000);
 const dx=intent.x-v.x,dy=intent.y-v.y,len=Math.hypot(dx,dy);
 const step=Math.min(len,speed*dt*confidence);
 let x=v.x+dx*step/(len||1),y=v.y+dy*step/(len||1);
 const sx=v.data.x,sy=v.data.y;
 let correctionX=0,correctionY=0;
 if(confirmed){
  const ax=intent.x-sx,ay=intent.y-sy,remaining=Math.hypot(ax,ay);
  const lead=Math.min(remaining,speed*clamp(age,0,.65));
  correctionX=sx+ax*lead/(remaining||1)-x;
  correctionY=sy+ay*lead/(remaining||1)-y;
 }else{
  const separation=Math.hypot(x-sx,y-sy);
  const allowance=Math.max(24,speed*.65);
  const excess=Math.max(0,separation-allowance);
  correctionX=(sx-x)*excess/(separation||1);
  correctionY=(sy-y)*excess/(separation||1);
 }
 // Only fresh samples correct drift. Limit the correction in world units per frame.
 const fresh=clamp((.52-age)/.24,0,1);
 const error=Math.hypot(correctionX,correctionY);
 const fraction=Math.min(1-Math.exp(-dt*7),speed*dt*.30/(error||1))*fresh;
 return {x:x+correctionX*fraction,y:y+correctionY*fraction};
}
function advanceVisual(v,alpha,camera,w,h,local=false,player=false){
 if(v.x===v.tx&&v.y===v.ty&&v.a===v.ta)return;
 const margin=700,hx=w/2+margin,hy=h/2+margin;
 const off=(x,y)=>Math.abs(x-camera.x)>hx||Math.abs(y-camera.y)>hy;
 // Snap only when both positions are on the same side of the expanded viewport.
 const outsideSameSide=(v.x<camera.x-hx&&v.tx<camera.x-hx)||(v.x>camera.x+hx&&v.tx>camera.x+hx)||(v.y<camera.y-hy&&v.ty<camera.y-hy)||(v.y>camera.y+hy&&v.ty>camera.y+hy);
 if(!local&&off(v.x,v.y)&&off(v.tx,v.ty)&&outsideSameSide){v.x=v.tx;v.y=v.ty;v.a=v.ta;v.turnRate187=0;return;}
 if(v.x!==v.tx){const dx=v.tx-v.x;v.x=Math.abs(dx)<.01?v.tx:v.x+dx*alpha;}
 if(v.y!==v.ty){const dy=v.ty-v.y;v.y=Math.abs(dy)<.01?v.ty:v.y+dy*alpha;}
 if(!player&&v.a!==v.ta){const da=Math.atan2(Math.sin(v.ta-v.a),Math.cos(v.ta-v.a));v.a=Math.abs(da)<.0001?v.ta:v.a+da*alpha;}
}
function drawGateProgress(){if(!gateState.inside)return;if(gateState.phase!=='countdown'&&gateState.phase!=='between')return;const g=gateState,p=gateProgress,w=Math.min(360,W-24),x=(W-w)/2,y=Math.max(95,H*.13);if(w<100)return;const time=Math.max(0,Math.ceil((g.localUntil-performance.now())/1000));ctx.save();ctx.fillStyle='rgba(8,12,19,.88)';ctx.strokeStyle='#b99a51';ctx.lineWidth=1;ctx.fillRect(x,y,w,76);ctx.strokeRect(x+.5,y+.5,w-1,75);ctx.textAlign='center';ctx.font='bold 13px system-ui';ctx.fillStyle='#eac66d';ctx.fillText(g.gate.toUpperCase()+' · OLEADA '+g.wave+'/'+g.total+' · VIDAS '+g.lives,W/2,y+18);ctx.font='12px system-ui';ctx.fillStyle='#f0f3f8';const label=g.phase==='between'?(g.completed?'COMPLETADA · SALIDA ':'SIGUIENTE RONDA EN ')+time+' s':g.phase==='countdown'?'COMIENZA EN '+time+' s':p?'ELIMINADOS '+p.eliminated+'/'+p.total+' · RESTANTES '+p.remaining:'Sincronizando oleada…';ctx.fillText(label,W/2,y+38);ctx.fillStyle='#26313c';ctx.fillRect(x+14,y+51,w-28,9);ctx.fillStyle='#d4af37';const ratio=g.phase==='between'?(g.completed?1:Math.max(0,Math.min(1,time/10))):p&&p.total?Math.max(0,Math.min(1,p.eliminated/p.total)):0;ctx.fillRect(x+14,y+51,(w-28)*ratio,9);ctx.restore();}
function visibleEnemyPet(owner){
 const pilot=state.players.find(p=>p.id===meId),pet=owner?.pet;
 if(!pilot||!owner||owner.id===meId|| (state.map==='UBA'?!ubaEnemy(owner.id):owner.company===pilot.company)||owner.cloaked||owner.deadUntil||
  !pet?.vitals?.enabled||pet.vitals.destroyed||!Number.isFinite(pet.x)||!Number.isFinite(pet.y))return null;
 const position=entities.get('p'+owner.id)?.petVisual||pet;
 return {...pet.vitals,id:'pet:'+owner.id,name:'P.E.T. de '+owner.name,x:position.x,y:position.y};
}
function petTargetVisual(id){
 return typeof id==='string'&&id.startsWith('pet:')?visibleEnemyPet(state.players.find(p=>p.id===id.slice(4))):null;
}
function combatTargetVisual(id){if(!id)return null;const pet=petTargetVisual(id);if(pet)return pet;return entities.get('n'+id)||entities.get('p'+id)||(state.hitac?.units||[]).find(u=>'hitac:'+u.id===id)||[state.ice?.boss,...(state.ice?.icy||[])].filter(Boolean).find(u=>'ice:'+u.id===id)||(id==="event:spaceball"?visibleSpaceball():null);}
const iosRC066=(/iPhone|iPad|iPod/i.test(navigator.userAgent)||
(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));
let iosFrameRC066=0;

function frame(t){
 if(iosRC066&&document.documentElement.dataset.ggDevice==='mobile'){
  if(iosFrameRC066&&t-iosFrameRC066<15.5){
   requestAnimationFrame(frame);
   return;
  }
  iosFrameRC066=t;
 }
if(fpsLimiter&&!fpsLimiter.allow(t)){requestAnimationFrame(frame);return;}adaptQuality(t);if(joined&&!document.hidden)effectBudget?.sample(t);else effectBudget?.reset();networkPerformanceFrame(t);performanceFrame(t);mobileDetailCacheRC087=null;resetTextureBudget180(quality,combatDetail143(),DPR);const dt=Math.max(0,Math.min((t-last)/1000,.1));last=t;const alpha=1-Math.exp(-dt*48),motionAlpha=1-Math.exp(-dt*22);const me=entities.get('p'+meId);for(const [key,v] of entities){const local=v===me,player=key.startsWith('p');v.frameTarget=!v.data.deadUntil&&(local?attacking:v.data.attack)?combatTargetVisual(local?selected:v.data.target):null;let q=local?(window.ggMotion236?.pilotPosition(v.motion,t)||window.ggMotion236?.position(v.motion,t,false)):window.ggMotion236?.position(v.motion,t,false);if(local&&!v.data.deadUntil&&dest){const intent=v.visualIntent;
 /* RC070A: heading from visible pilot position */
 if(q&&intent&&Number.isFinite(v.x)&&Number.isFinite(v.y)){
  const headingRC070=window.ggMotion236?.steer(
   {x:v.x,y:v.y,a:q.a},intent,v.ta
  );
  if(headingRC070)q={...q,a:headingRC070.a};
 }if(dragging&&dragStart?.moved&&heldPointer){const dx=heldPointer.clientX-W/2,dy=heldPointer.clientY-H/2;if(q&&Math.hypot(dx,dy)>18)q={...q,a:Math.atan2(dy,dx)};}}if(q&&!v.data.deadUntil){v.tx=clamp(q.x,25,world.w-25);v.ty=clamp(q.y,25,world.h-25);v.ta=q.a;}const ox=v.x,oy=v.y;const manual=local&&dest&&!v.data.deadUntil&&socket.connected&&manualPilotStep(v,v.visualIntent,t,dt,visualSpeed);if(manual){v.x=clamp(manual.x,25,world.w-25);v.y=clamp(manual.y,25,world.h-25);}else advanceVisual(v,local?alpha:motionAlpha,camera,W,H,local,true);
if(!player&&!v.data.deadUntil){
 const dx=v.x-ox,dy=v.y-oy;
 if(Math.hypot(dx,dy)>Math.max(.05,dt*3)){
  v.travelHeadingRC076=Math.atan2(dy,dx);
  v.travelUntilRC076=t+120;
 }
}
if(v.data.ship&&!v.data.deadUntil)v.thrustPower=window.ggThruster143?.level(v.thrustPower,Math.hypot(v.x-ox,v.y-oy),dt)||0;else v.thrustPower=0;}for(const [key,v] of entities){const target=v.frameTarget;if(key.startsWith('p')&&!v.data.deadUntil){const firing=v.shotAim215?.until>t;
 let desired=v.ta;
 const tracksBall=(v===me?selected:v.data.target)==='event:spaceball';
 if(target&&(!firing||tracksBall)&&Math.hypot(target.x-v.x,target.y-v.y)>.01)desired=Math.atan2(target.y-v.y,target.x-v.x);
 else if(firing&&!tracksBall)desired=v.shotAim215.a;
 smoothTurn187(v,desired,dt,!!target||firing,v===me&&!!dest&&!target&&!firing);}else if(!key.startsWith('p')&&!v.data.deadUntil){const shooting=v.shotAim225?.until>t;let desired=shooting?v.shotAim225.a:
 (v.travelUntilRC076>t&&Number.isFinite(v.travelHeadingRC076)
 ?v.travelHeadingRC076:v.ta);if(target){const dx=target.x-v.x,dy=target.y-v.y;if(Math.hypot(dx,dy)>.01)desired=Math.atan2(dy,dx);}smoothTurn187(v,desired,dt,!!target||shooting);}}if(me){camera.x=me.x;camera.y=me.y;}window.ggCombatAudio?.engine?.(me?.thrustPower||0,joined&&!!me&&!me.data.deadUntil);if(dragging&&dragStart?.moved&&heldPointer&&joined&&socket.connected&&!me?.data.deadUntil&&t-lastMove>=90)mapPointer(heldPointer,false);stars();if(joined){
 mobileZoomRC023();
if(document.documentElement.dataset.ggDevice==='mobile'){
 /* Zoom movil controlado por el usuario */
}

 
mapZoom+=(mapZoomTarget-mapZoom)*(1-Math.exp(-dt*19));
 if(Math.abs(mapZoom-mapZoomTarget)<.001)mapZoom=mapZoomTarget;
 const width=W,height=H,pixelRatio=DPR;
 ctx.save();
 try{
  W=width/mapZoom;H=height/mapZoom;DPR=pixelRatio*mapZoom;
  ctx.scale(mapZoom,mapZoom);
  updateUbaFlightBanner();drawBase(t);drawPortals(t);drawCBS(t);drawMines(t);drawBoxes(t);drawSpaceball(t);drawHitac(t);updateIceVisual1264(t,dt);drawIce(t);if(dest&&me&&!me.data.deadUntil&&!dragging&&(!me.visualIntent||me.data.moveSequence===me.visualIntent.sequence||t-me.visualIntent.at>=1550)&&distance(me.data,dest)<8&&distance(me,dest)<8&&Math.hypot(me.tx-dest.x,me.ty-dest.y)<2&&distance(me,dest)<2){dest=null;me.visualIntent=null;}for(const n of state.npcs){const v=entities.get('n'+n.id);if(v)ship(v,false,true,dt);}drawLeechTrails154(t);drawRepairTrails160(t);drawTechTrails163(t);for(const p of state.players){const v=entities.get('p'+p.id);if(p.cloaked&&p.id!==meId){if(v&&selected===p.id){const q=screen(v.x,v.y);ctx.save();ctx.strokeStyle='#ff725e';ctx.lineWidth=1.5;ctx.setLineDash([6,4]);ctx.beginPath();ctx.arc(q.x,q.y,45,0,Math.PI*2);ctx.stroke();ctx.restore();}continue;}
            if(v){
              ship(v,p.id===meId,false,dt);

              // GG_LEGENDS_VISUAL_V22
              if(!p.deadUntil && p.hp>0 &&
                 visibleShip168(p,p.id===meId,Date.now())){
                const q=screen(v.x,v.y);

                if(intersectsViewport(q,160)){
                  window.GoldLegendsV20?.draw(
                    ctx,p.id,q.x,q.y-84
                  );
                }
              }
            }

            drawPet(p,v,alpha,t);
            }drawLasers(t);drawIcy8500(t);drawPilotShieldImpacts(t);drawShipAbilities168(t);drawTech153(t);drawKamikaze(t);impact143?.draw(ctx,t,screen,intersectsViewport,quality,id=>entities.get(id),combatDetail143());if(window.ggVisualTheme?.current()==='classic'&&window.ggClassicArt?.impact){for(const d of damageNumbers){const age=t-d.born;if(age<0||age>=260)continue;const v=d.targetId&&(entities.get('n'+d.targetId)||entities.get('p'+d.targetId)),q=screen(v?.x??d.x,v?.y??d.y);if(!intersectsViewport(q,40))continue;ctx.save();ctx.translate(q.x,q.y);if(!window.ggClassicPack?.draw(ctx,'impact:damage',{time:age}))window.ggClassicArt.impact(ctx,age/260);ctx.restore();}}drawDamageNumbers(t);drawVitals161(t);
 }finally{W=width;H=height;DPR=pixelRatio;ctx.restore();}
 updateShipMessages(t);drawGateProgress();if(t-lastHud>200){updateHud(me?.data);updateLaserDiag();lastHud=t;}}requestAnimationFrame(frame);}requestAnimationFrame(frame);


// GG_INVASION_NATIVE_RC8486: native combat HUD; no blocking secondary arena.
(()=>{let data=null,received=0,flashUntil=0;const root=document.createElement('div');root.style.cssText='position:fixed;right:14px;top:110px;z-index:10001;width:230px;max-width:42vw;background:#111b29eb;border:1px solid #796139;color:#eee;padding:10px;font:12px Arial;display:none;pointer-events:none';document.body.append(root);const flash=document.createElement('div');flash.style.cssText='position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);text-align:center;color:#ffdf89;text-shadow:0 3px 4px #140c00,0 0 20px #ffc94c,0 0 38px #b37919;font:900 clamp(34px,7vw,84px) Arial,sans-serif;color:#ffdc73;max-width:94vw;letter-spacing:1px;z-index:10002;pointer-events:none;display:none';document.body.append(flash);
const format=n=>Number(n||0).toLocaleString('es-CL');const line=(parent,t)=>{const p=document.createElement('div');p.textContent=t;parent.append(p);return p;};function render(){if(!data){root.style.display='none';flash.style.display='none';return;}const d=data,seconds=Math.max(0,Math.ceil((d.until-d.serverNow-(performance.now()-received))/1000));root.style.display='block';root.replaceChildren();line(root,d.map+' | Oleada '+Math.min(d.wave,d.total)+'/'+d.total).style.fontWeight='bold';line(root,!d.inside?'Regresa al portal de tu base':d.phase==='entry'?'Inscripcion: '+seconds+' s':d.phase==='intermission'?'Siguiente oleada: '+seconds+' s':'NPC restantes: '+d.remaining);line(root,'CLASIFICACION EN VIVO').style.color='#e6c77c';d.board.slice(0,8).forEach((p,i)=>line(root,(i+1)+'. '+p.name+' | '+format(p.points)));const leave=document.createElement('button');leave.textContent='Abandonar';leave.style.cssText='pointer-events:auto;margin-top:5px';leave.onclick=()=>{if(confirm('Abandonar la invasion? Perderas el premio final.'))window.gg135Invasion({action:'leave'}).catch(e=>notice(e.message));};root.append(leave);if(d.inside&&(d.phase==='entry'||d.phase==='intermission')){flash.textContent=(d.phase==='entry'?'INVASION':'OLEADA '+d.wave)+' - '+seconds;flash.style.display='block';}else if(d.inside&&performance.now()<flashUntil){flash.textContent='�COMIENCEN!';flash.style.display='block';}else flash.style.display='none';}
socket.on('gg8486:invasion',d=>{data=d;received=performance.now();render();});socket.on('gg8486:invasionStart',()=>{flashUntil=performance.now()+3000;});setInterval(render,250);
socket.on('gg8486:invasionResult',d=>{data=null;render();const dialog=document.createElement('dialog');dialog.style.cssText='background:#101a27;color:#e9ecf4;border:1px solid #c9aa5b;padding:22px;max-width:min(520px,90vw);max-height:80vh;overflow:auto';const h=document.createElement('h2');h.textContent=d.phase==='finished'?'INVASION COMPLETADA':'INVASION CANCELADA';dialog.append(h);line(dialog,d.map);d.board.forEach((p,i)=>line(dialog,(i+1)+'. '+p.name+' - '+format(p.points)+' puntos'));line(dialog,d.reward?'Premio acreditado: 1 LF-4 + 30.000 UCB-100 + 5.000 RSB-75':d.pending?'Premio pendiente de confirmacion en el servidor':d.phase==='finished'?'No estabas en el mapa al finalizar.':'Sin premio de finalizacion.');const b=document.createElement('button');b.textContent='Cerrar';b.onclick=()=>dialog.close();dialog.append(b);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();});
})();


// RC8487: announce only event starts, without interfering with movement or ordinary notices.
(()=>{let node,timer;const starts=[[/^Portal de invasi[o�]n abierto/i,'�INVASI�N ABIERTA!'],[/^Convoy Hitac abierto/i,'�HITAC INICIADO!'],[/^Spaceball abierto/i,'�SPACEBALL INICIADO!'],[/^�?Un ICE METEOROID caer[a�]/i,'�METEORITO DE HIELO!'],[/^�?El ICE METEOROID ha ca[i�]do/i,'�METEORITO DE HIELO ACTIVO!'],[/^Evento Uridium x2 activo/i,'�URIDIUM X2 ACTIVO!'],[/^Evento recompensas especiales de Galaxy Gates x2 activo/i,'�RECOMPENSAS GALAXY GATES X2!']];
socket.on('notice',message=>{
if(window.gg1232EventNotice?.(message))return;
if(typeof message!=='string')return;const match=starts.find(([re])=>re.test(message));if(!match)return;clearTimeout(timer);node?.remove();const n=document.createElement('section');n.setAttribute('role','status');n.style.cssText='position:fixed;top:38%;left:50%;transform:translate(-50%,-50%);width:max-content;max-width:94vw;box-sizing:border-box;z-index:10003;pointer-events:none;text-align:center;padding:18px 26px;background:linear-gradient(90deg,transparent,rgba(12,16,24,.88) 15%,rgba(12,16,24,.88) 85%,transparent);border-top:2px solid #eac05d;border-bottom:2px solid #eac05d;color:#ffdc73;text-shadow:0 3px 3px #1b1000,0 0 16px #e2a420,0 0 32px #98630e';const heading=document.createElement('div');heading.style.cssText='font:900 clamp(30px,6vw,80px)/1.08 Arial,sans-serif;letter-spacing:1px;-webkit-text-stroke:0.5px #ffedb1';heading.textContent=match[1];const detail=document.createElement('div');detail.style.cssText='font:700 clamp(13px,2vw,24px) Arial,sans-serif;margin-top:10px;color:#ffe5a0;text-shadow:0 2px 5px #000';detail.textContent=message;n.append(heading,detail);document.body.append(n);node=n;timer=setTimeout(()=>{n.remove();if(node===n)node=null;},5500);});})();


// GG_RC1232_GLOBAL_EVENT_NOTICES
(()=>{
 const queue=[];
 const recent=new Map();
 let busy=false;

 function showNext(){

  if(busy||!queue.length)return;

  busy=true;

  const event=queue.shift();

  const node=document.createElement('section');

  node.id='gg1232GlobalAnnouncement';
  node.setAttribute('role','status');

  node.style.cssText=`
   position:fixed;
   top:20%;
   left:50%;
   transform:translateX(-50%);
   width:91vw;
   max-width:1600px;
   box-sizing:border-box;
   padding:18px 8px;
   border-top:2px solid #d6b05a;
   border-bottom:2px solid #d6b05a;
   background:rgba(12,12,15,.82);
   text-align:center;
   pointer-events:none;
   z-index:2147483001;
  `;

  const title=document.createElement('div');

  title.style.cssText=`
   color:#ffdc73;
   font:900 clamp(22px,6vw,82px)/1.12 Arial,sans-serif;
   text-shadow:0 3px 3px #170e00,
   0 0 22px #fac44e,0 0 35px #a3690d;
  `;

  title.textContent=event.title;

  const description=document.createElement('div');

  description.style.cssText=`
   margin-top:8px;
   color:#ffe5a0;
   font:700 clamp(12px,2vw,24px) Arial,sans-serif;
  `;

  description.textContent=event.description;

  node.append(title,description);
  document.body.appendChild(node);

  setTimeout(()=>{
   node.remove();
   busy=false;
   showNext();
  },10000);
 }

 function enqueue(title,description){

  const now=Date.now();

  for(const [key,t] of recent)
   if(now-t>30000)recent.delete(key);

  if(recent.has(title))return;

  recent.set(title,now);

  queue.push({title,description});

  showNext();
 }

 function normalize(s){

  return s.normalize('NFD')
   .replace(/[\u0300-\u036f]/g,'')
   .toLowerCase();
 }

 function handle(message){

  if(typeof message!=='string')return false;

  const m=normalize(message);

  const definitions=[
   [/spaceball/,'SPACEBALL'],
   [/hitac/,'HITAC'],
   [/ice\s*meteoroid|meteorito.*hielo|ice\s*meteor/,'ICE METEOROID'],
   [/\btitan\b/,'TITAN'],
   [/uridium/,'URIDIUM X2'],
   [/\bgg\b|galaxy\s*gate|portal.*galactico/,'GG X2'],
   [/invasion/,'INVASION'],
   [/\buba\b/,'UBA']
  ];

  const event=definitions.find(([re])=>re.test(m));

  if(!event)return false;

  const name=event[1];

  const bonus=/X2$/.test(name);

  if(bonus&&!/x\s*2|2\s*x|doble|bonificacion|multiplicador/.test(m))
   return false;

  const defeated=
   /destruid|derrotad|eliminad|abatid|ha muerto|killed|defeated|destroyed/.test(m);

  const ended=
   /desactivad|finalizad|terminad|cancelad|cerrad|ended|disabled|stopped/.test(m);

  const started=
   /activad|iniciad|comenzad|abiert|aparecid|started|enabled|spawned/.test(m);

  const incoming=
   /caera|llegara|aparecera|impactara/.test(m);

  let title;

  if(defeated&&/HITAC|ICE METEOROID|TITAN/.test(name))
   title=name+' DESTRUIDO!';
  else if(ended)
   title=name+(bonus?' DESACTIVADO!':' FINALIZADO!');
  else if(incoming)
   title=name+' EN CAMINO!';
  else if(started)
   title=name+(bonus?' ACTIVADO!':' INICIADO!');
  else return false;

  enqueue(title,message.replace(/^[\uFFFD?\s]+/,''));

  return true;
 }

 window.gg1232EventNotice=handle;

 socket.on('notice',handle);

 const banner=document.getElementById('eventAnnouncement');

 if(banner){

  const observer=new MutationObserver(()=>{

   if(banner.hidden)return;

   const message=banner.textContent.trim();

   if(!message)return;

   let accepted=false;

   for(const part of message.split(' ? '))
    if(handle(part))accepted=true;

   if(accepted)banner.hidden=true;
  });

  observer.observe(banner,{
   childList:true,
   subtree:true,
   characterData:true,
   attributes:true,
   attributeFilter:['hidden']
  });
 }
})();



// GG_MOBILE_ZOOM_EVENTS_V1

function ggMobileZoomRead(){
 try{
  const value=Number(localStorage.getItem('gg-mobile-zoom')||0.45);
  return Math.max(.45,Math.min(1.45,Number.isFinite(value)?value:.45));
 }catch(e){return .45;}
}

function ggMobileZoomSet(value){
 mapZoomTarget=Math.max(.45,Math.min(1.45,Number(value)));
 try{
  localStorage.setItem('gg-mobile-zoom',String(mapZoomTarget));
 }catch(e){}
}

(function(){

 const mobile=()=>document.documentElement.dataset.ggDevice==='mobile';

 function button(text,fn){
  const b=document.createElement('button');
  b.type='button';
  b.textContent=text;
  b.addEventListener('click',fn);
  return b;
 }

 function openZoom(){

  const previous=document.getElementById('ggMobileZoomPanel');
  if(previous){previous.remove();return;}

  const panel=document.createElement('section');
  panel.id='ggMobileZoomPanel';

  const title=document.createElement('strong');
  title.textContent='ZOOM DE CAMARA';

  const value=document.createElement('div');
  value.className='ggZoomValue';

  const range=document.createElement('input');
  range.type='range';
  range.min='45';
  range.max='145';
  range.step='5';
  range.value=Math.round(mapZoomTarget*100);

  function update(n){
   n=Math.max(45,Math.min(145,n));
   ggMobileZoomSet(n/100);
   range.value=n;
   value.textContent=n+'%';
  }

  range.addEventListener('input',()=>update(Number(range.value)));

  const controls=document.createElement('div');
  controls.className='ggZoomControls';

  controls.append(
   button('-',()=>update(Number(range.value)-10)),
   button('+',()=>update(Number(range.value)+10))
  );

  panel.append(
   title,value,range,controls,
   button('Restablecer',()=>update(45)),
   button('Cerrar',()=>panel.remove())
  );

  document.body.append(panel);

  update(Number(range.value));
 }

 document.addEventListener('click',e=>{
  if(!mobile())return;
  const b=e.target.closest?.('#mobFullscreenRC035');
  if(!b)return;
  e.preventDefault();
  e.stopImmediatePropagation();
  openZoom();
 },true);

 function setup(){

  if(!mobile())return;

  const b=document.getElementById('mobFullscreenRC035');

  if(b&&!b.dataset.ggZoomReady){
   b.dataset.ggZoomReady='1';
   b.textContent='Zoom';
   b.title='Ajustar zoom de camara';
   b.setAttribute('aria-label','Ajustar zoom');
  }

  const feed=document.getElementById('eventFeed');

  if(!feed||feed.dataset.ggDragReady)return;

  feed.dataset.ggDragReady='1';

  const handle=document.createElement('div');
  handle.className='ggEventDragHandle';
  handle.textContent='Mover eventos';
  feed.prepend(handle);

  function place(x,y){

   const w=feed.offsetWidth||160;
   const h=feed.offsetHeight||45;

   x=Math.max(4,Math.min(innerWidth-w-4,x));
   y=Math.max(4,Math.min(innerHeight-h-4,y));

   feed.style.setProperty('left',x+'px','important');
   feed.style.setProperty('top',y+'px','important');
   feed.style.setProperty('right','auto','important');

   return {x,y};
  }

  let position={x:innerWidth*.06,y:innerHeight*.20};

  try{
   const saved=JSON.parse(localStorage.getItem('gg-mobile-events-position'));
   if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){
    position=saved;
   }
  }catch(e){}

  place(position.x,position.y);

  let drag=null;

  handle.addEventListener('pointerdown',e=>{

   if(!mobile())return;

   e.preventDefault();
   e.stopPropagation();

   const r=feed.getBoundingClientRect();

   drag={
    id:e.pointerId,
    x:e.clientX-r.left,
    y:e.clientY-r.top
   };

   handle.setPointerCapture(e.pointerId);
  });

  handle.addEventListener('pointermove',e=>{

   if(!drag||drag.id!==e.pointerId)return;

   e.preventDefault();

   position=place(e.clientX-drag.x,e.clientY-drag.y);
  });

  function finish(e){

   if(!drag||drag.id!==e.pointerId)return;

   drag=null;

   try{
    localStorage.setItem('gg-mobile-events-position',JSON.stringify(position));
   }catch(err){}
  }

  handle.addEventListener('pointerup',finish);
  handle.addEventListener('pointercancel',finish);

  window.addEventListener('resize',()=>{
   if(mobile())position=place(position.x,position.y);
  });

 }

 setInterval(setup,1000);

})();

