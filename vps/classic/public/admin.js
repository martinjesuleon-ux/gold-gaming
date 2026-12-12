// GG_INVASION_NATIVE_RC8486
'use strict';
const $=id=>document.getElementById(id);let password='',timer=null,active=false,busy=false;
const status=s=>$('adminStatus').textContent=s;
async function api(path,body){const res=await fetch('/api/admin/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+password,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});let data;try{data=await res.json();}catch{throw Error('Respuesta del servidor inválida');}if(!res.ok){if(res.status===401&&active)logout();throw Object.assign(Error(data.error||'Error HTTP '+res.status),{status:res.status});}return data;}
async function confirmGoldPilot(number,action){
 const pilot=await api('pilot-by-id?goldNumber='+encodeURIComponent(number));
 return confirm(action+' a '+pilot.goldId+' · '+pilot.name+'?');
}
function option(value,text){const o=document.createElement('option');o.value=value;o.textContent=text;return o;}
const onlineToggle=$('onlineToggle'),onlineList=$('onlineList');
onlineToggle.onclick=()=>{onlineList.hidden=!onlineList.hidden;onlineToggle.setAttribute('aria-expanded',String(!onlineList.hidden));if(!onlineList.hidden)refresh();};
let onlineJumpPending=false;
function onlineJumpCell(player){
 const cell=document.createElement('td'),button=document.createElement('button');
 button.type='button';button.className='small';button.textContent='Saltar';
 button.setAttribute('aria-label','Saltar a '+player.name);
 button.onclick=async()=>{
  if(!active||onlineJumpPending)return;
  onlineJumpPending=true;button.disabled=true;
  try{
   const result=await api('jump-to-player',{playerId:player.id});
   if(active)status('Salto a '+player.name+' confirmado en '+result.map+'.');
  }catch(error){if(active)status(error.message);}
  finally{onlineJumpPending=false;button.disabled=false;}
 };
 cell.append(button);return cell;
}
let titanRows=[],titanPlayers=[],titanBusy=false,titanKnown=false,titanRevision=0;
function renderTitans(rows=titanRows){titanRows=rows;const selected=titanPlayers.find(p=>p.id===$('bossPlayer').value),map=selected?.map||'1-1',here=rows.filter(t=>t.map===map);$('bossState').textContent=!titanKnown?'Estado no disponible':rows.length?'ACTIVO · '+rows.length+' TITAN · Mapa seleccionado '+map+': '+(here.length?'presente':'no presente'):'INACTIVO · Sin TITAN en el mapa seleccionado '+map;const root=$('bossEntries');root.replaceChildren();for(const t of rows){const row=document.createElement('div'),info=document.createElement('p'),btn=document.createElement('button');info.textContent='Mapa '+t.map+' · HP '+Math.ceil(t.hp).toLocaleString('es-CL')+'/'+t.maxHp.toLocaleString('es-CL')+' · Escudo '+Math.ceil(t.shield).toLocaleString('es-CL')+'/'+t.maxShield.toLocaleString('es-CL');btn.type='button';btn.textContent='Desactivar TITAN';btn.disabled=titanBusy||!titanKnown;btn.onclick=async()=>{if(!active||titanBusy||!titanKnown)return;titanBusy=true;titanRevision++;renderTitans();try{const d=await api('boss',{action:'deactivate',id:t.id});if(active){titanKnown=true;renderTitans(d.titans);status('TITAN retirado del mapa '+t.map);}}catch(e){if(active){titanKnown=false;status(e.message);}}finally{titanBusy=false;titanRevision++;if(active){renderTitans();refresh();}}};row.append(info,btn);root.append(row);}const spawn=$('bossForm').querySelector('button');spawn.disabled=titanBusy||!titanKnown;}
$('bossPlayer').onchange=()=>renderTitans();
function render(data,revision=titanRevision){onlineToggle.textContent='Jugadores en línea ('+data.players.length+')';$('summary').textContent=`${data.players.length} pilotos · ${data.npcs} enemigos · ${data.boxes} cajas`;$('players').replaceChildren();for(const p of data.players){const tr=document.createElement('tr');for(const v of [(p.goldId?p.goldId+' · ':'')+p.name,p.map||'—',p.ship==='tank'?'AEGIS':'VIPER',Number(p.uridium||0).toLocaleString('es-CL'),`${Math.floor(p.hp)}/${p.maxHp}`,`${Math.round(p.x)}, ${Math.round(p.y)}`]){const td=document.createElement('td');td.textContent=v;tr.append(td);}tr.append(onlineJumpCell(p));$('players').append(tr);}if(!data.players.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=7;td.textContent='No hay pilotos conectados.';tr.append(td);$('players').append(tr);}for(const [id,placeholder] of [['bossPlayer','Centro del sector']]){const el=$(id),prev=el.value;el.replaceChildren(option('',placeholder),...data.players.map(p=>option(p.id,p.name)));if([...el.options].some(o=>o.value===prev))el.value=prev;}titanPlayers=data.players;if(!titanBusy&&revision===titanRevision){titanKnown=Array.isArray(data.titans);renderTitans(titanKnown?data.titans:[]);}}
async function refresh(){if(busy||!active)return;busy=true;const revision=titanRevision;try{const data=await api('players');if(active){render(data,revision);await refreshEvents();}}catch(e){if(active&&!titanBusy&&revision===titanRevision){titanKnown=false;renderTitans();}status(e.message);}finally{busy=false;}}
let proxyProbeGeneration=0;
function logout(){proxyProbeGeneration++;$('referralProxyState').textContent='';$('referralProxyProbe').disabled=false;premiumReset();bankGeneration++;$('bankEntries').replaceChildren();$('bankForm').reset();$('bankState').textContent='';active=false;password='';eventState=null;clearInterval(timer);$('tools').hidden=true;$('loginCard').hidden=false;$('password').value='';status('Sesión cerrada');}
$('login').onsubmit=async e=>{e.preventDefault();password=$('password').value;try{const data=await api('players');active=true;$('password').value='';$('loginCard').hidden=true;$('tools').hidden=false;render(data);await refreshEvents();await refreshBank();await premiumRefresh();status('Acceso autorizado');clearInterval(timer);timer=setInterval(refresh,4000);}catch(e){password='';status(e.message);}};
$('logout').onclick=logout;$('refresh').onclick=()=>{
  onlineList.hidden=false;
  onlineToggle.setAttribute('aria-expanded','true');
  refresh();
};
$('creditForm').onsubmit=async e=>{e.preventDefault();const btn=e.currentTarget.querySelector('button');btn.disabled=true;try{const goldNumber=$('creditPlayer').value.trim(),amount=Number($('amount').value);if(!await confirmGoldPilot(goldNumber,'Enviar '+amount.toLocaleString('es-CL')+' Uridium'))return;const data=await api('uridium',{goldNumber,amount});status('Uridium enviado a '+data.goldId+'. Saldo: '+Number(data.uridium).toLocaleString('es-CL'));await refresh();}catch(e){status(e.message);}finally{btn.disabled=false;}};
$('bossForm').onsubmit=async e=>{e.preventDefault();if(!active||titanBusy||!titanKnown)return;titanBusy=true;titanRevision++;renderTitans();try{const data=await api('boss',{action:'activate',playerId:$('bossPlayer').value});if(active){titanKnown=true;renderTitans(data.titans);status('TITAN activado en mapa '+data.map);}}catch(e){if(active){titanKnown=false;status(e.message);}}finally{titanBusy=false;titanRevision++;if(active){renderTitans();refresh();}}};

let eventState=null,eventBusy=false;
const eventNames={hitac:'Convoy Hitac',ice:'Meteorito de Hielo',spaceball:'Spaceball',invasion:'Invasión','hitac-lottery':'Lotería Hitac',uba:'UBA'};
function renderEvents(d){
 eventState=d;const cards=$('eventCards');cards.replaceChildren();
 for(const kind of Object.keys(eventNames)){const data=d[kind==='hitac-lottery'?'lottery':kind],box=document.createElement('div');box.className='admin-card';const h=document.createElement('h3');h.textContent=eventNames[kind];const p=document.createElement('p');p.textContent=!data.enabled?'Deshabilitado':data.active?'Activo · '+data.active.map+' · '+(data.active.phase||'en juego'):kind==='invasion'?'Inscripciones: '+data.lobbies.length+' · Combates: '+data.runs.length:kind==='uba'?'Combates: '+data.matches:kind==='hitac-lottery'?data.unavailable?'Estado no disponible':!data.state?'Estado no consultado':data.state.bag?'Bolsa abierta':'Bolsa cerrada':'Disponible';box.append(h,p);
 if(data.active){const a=data.active,detail=document.createElement('p');detail.className='muted';detail.textContent=kind==='hitac'?'Unidades: '+a.units:kind==='ice'?'Icy: '+a.icy+' · Cajas: '+a.boxes:'MMO '+a.scores[1]+' · EIC '+a.scores[2]+' · VRU '+a.scores[3]+' · Cajas: '+a.boxes;box.append(detail);}
 if(kind==='hitac-lottery'&&data.state?.bag){const list=document.createElement('ul');for(const p of data.state.limited){const li=document.createElement('li');li.textContent=p.code+(p.level?' +'+p.level:'')+' × '+p.quantity+' · quedan '+(data.state.bag.stock[p.id]??0);list.append(li);}box.append(list);}if(Object.hasOwn(data,'rewards')){const r=document.createElement('p');r.className='muted';r.textContent='Premios: '+(data.enabled&&data.rewards?'habilitados':'deshabilitados');box.append(r);}
 cards.append(box);}
 const m=$('eventMap'),prev=m.value;m.replaceChildren(...d.maps.map(v=>option(v,v)));if(d.maps.includes(prev))m.value=prev;else if(d.maps.includes('4-5'))m.value='4-5';
 updateEventForm();
 const cm=$('calendarMap'),cp=cm.value;cm.replaceChildren(...d.maps.map(v=>option(v,v)));if(d.maps.includes(cp))cm.value=cp;else if(d.maps.includes('4-5'))cm.value='4-5';
}
async function refreshEvents(){try{const d=await api('events');if(active){renderEvents(d);await refreshUridium();await refreshGateSpecial();await refreshCalendar();}}catch(e){eventState=null;updateEventForm();status(e.message);}}
function updateEventForm(){const kind=$('eventKind').value,d=eventState?.[kind==='hitac-lottery'?'lottery':kind],a=$('eventAction'),prev=a.value;
 $('eventMap').hidden=$('eventMapLabel').hidden=kind!=='ice';$('eventDifficulty').hidden=$('eventDifficultyLabel').hidden=kind!=='invasion';
 const difficulty=$('eventDifficulty').value,invActive=kind==='invasion'&&[...(d?.lobbies||[]),...(d?.runs||[])].some(x=>difficulty==='all'||x.difficulty===difficulty);const choices=kind==='hitac-lottery'?(d?.state?.bag?[['close','Cerrar bolsa']]:[['open','Abrir bolsa']]):kind==='invasion'?(invActive?[['stop','Cancelar invasión']]:[['start','Abrir inscripción']]):d?.active?[['stop','Finalizar evento']]:[['start','Iniciar evento']];
 a.replaceChildren(...choices.map(([v,t])=>option(v,t)));if(choices.some(([v])=>v===prev))a.value=prev;
 $('eventSubmit').disabled=!active||eventBusy||!d?.enabled||(kind==='hitac-lottery'&&(!d.state||d.unavailable));$('eventHint').textContent=!d?.enabled?'No disponible en la configuración actual.':kind==='hitac-lottery'?'Abrir una bolsa repone premios limitados. Verifica el estado antes de operar.':kind==='invasion'?'La inscripción dura 60 segundos.':'Las acciones afectan el evento global.';
}
$('eventKind').onchange=updateEventForm;$('eventDifficulty').onchange=updateEventForm;
$('eventForm').onsubmit=async e=>{e.preventDefault();if(eventBusy||$('eventSubmit').disabled)return;const kind=$('eventKind').value,action=$('eventAction').value;
 if(!window.confirm(eventNames[kind]+': '+$('eventAction').selectedOptions[0].textContent+'?'))return;eventBusy=true;updateEventForm();
 try{await api(kind,{action,...(kind==='ice'?{map:$('eventMap').value}:{}),...(kind==='invasion'?{difficulty:$('eventDifficulty').value}:{})});status('Acción confirmada: '+eventNames[kind]);await refreshEvents();}catch(err){status(err.message);}finally{eventBusy=false;updateEventForm();}};

let uridiumBusy=false,uridiumAvailable=false;
function updateUridiumForm(){const schedule=$('uridiumAction').value==='schedule';$('uridiumSchedule').hidden=!schedule;$('uridiumStart').required=schedule;$('uridiumEnd').required=schedule;$('uridiumSubmit').disabled=!active||!uridiumAvailable||uridiumBusy;}
function renderUridium(d){uridiumAvailable=true;$('uridiumState').textContent=(d.active?'Activo · x2':'Inactivo · x1')+(d.mode==='scheduled'?' · '+new Date(d.startAt).toLocaleString('es-CL')+' — '+new Date(d.endAt).toLocaleString('es-CL'):'');updateUridiumForm();}
async function refreshUridium(){try{const d=await api('uridium-x2');if(active)renderUridium(d);}catch{uridiumAvailable=false;$('uridiumState').textContent='Estado no disponible';updateUridiumForm();}}
$('uridiumAction').onchange=updateUridiumForm;
$('uridiumForm').onsubmit=async e=>{e.preventDefault();if(!active||uridiumBusy||!uridiumAvailable)return;const action=$('uridiumAction').value,body={action};if(action==='schedule'){const start=new Date($('uridiumStart').value),end=new Date($('uridiumEnd').value);if(!Number.isFinite(+start)||!Number.isFinite(+end)||+start<Date.now()||+end<=+start){status('Inicio futuro y fin posterior requeridos');return;}body.startAt=start.toISOString();body.endAt=end.toISOString();}if(!window.confirm('¿Confirmar cambio global de Uridium x2?'))return;uridiumBusy=true;updateUridiumForm();try{const d=await api('uridium-x2',body);if(active){renderUridium(d);status('Configuración de Uridium x2 guardada');}}catch(err){status(err.message);}finally{uridiumBusy=false;updateUridiumForm();}};

let gateSpecialBusy=false,gateSpecialAvailable=false;
function updateGateSpecialForm(){const schedule=$('gateSpecialAction').value==='schedule';$('gateSpecialSchedule').hidden=!schedule;$('gateSpecialStart').required=schedule;$('gateSpecialEnd').required=schedule;$('gateSpecialSubmit').disabled=!active||!gateSpecialAvailable||gateSpecialBusy;}
function renderGateSpecial(d){gateSpecialAvailable=true;$('gateSpecialState').textContent=(d.active?'Activo · x2':'Inactivo · x1')+(d.mode==='scheduled'?' · '+new Date(d.startAt).toLocaleString('es-CL')+' — '+new Date(d.endAt).toLocaleString('es-CL'):'');updateGateSpecialForm();}
async function refreshGateSpecial(){try{const d=await api('gate-special-x2');if(active)renderGateSpecial(d);}catch{gateSpecialAvailable=false;$('gateSpecialState').textContent='Estado no disponible';updateGateSpecialForm();}}
$('gateSpecialAction').onchange=updateGateSpecialForm;
$('gateSpecialForm').onsubmit=async e=>{e.preventDefault();if(!active||gateSpecialBusy||!gateSpecialAvailable)return;const action=$('gateSpecialAction').value,body={action};if(action==='schedule'){const start=new Date($('gateSpecialStart').value),end=new Date($('gateSpecialEnd').value);if(!Number.isFinite(+start)||!Number.isFinite(+end)||+start<Date.now()||+end<=+start){status('Inicio futuro y fin posterior requeridos');return;}body.startAt=start.toISOString();body.endAt=end.toISOString();}if(!window.confirm('¿Confirmar cambio global de Galaxy Gates x2?'))return;gateSpecialBusy=true;updateGateSpecialForm();try{const d=await api('gate-special-x2',body);if(active){renderGateSpecial(d);status('Configuración de Galaxy Gates x2 guardada');}}catch(err){status(err.message);}finally{gateSpecialBusy=false;updateGateSpecialForm();}};

let calendarBusy=false,calendarReady=false;
const calendarStatuses={pending:'Programado',claimed:'Iniciando',started:'Iniciado',failed:'Error',cancelled:'Cancelado',expired:'Vencido'};
function updateCalendarForm(){const kind=$('calendarKind').value;$('calendarMapWrap').hidden=kind!=='ice';$('calendarDifficultyWrap').hidden=kind!=='invasion';$('calendarSubmit').disabled=!active||calendarBusy||!calendarReady;}
$('calendarKind').onchange=updateCalendarForm;
function showCalendar(entries){const root=$('calendarEntries');root.replaceChildren();if(!entries.length){root.textContent='No hay eventos programados.';return;}for(const x of entries){const row=document.createElement('p'),text=document.createElement('span');text.textContent=(eventNames[x.kind]||x.kind)+' · '+new Date(x.start_at).toLocaleString('es-CL')+' · '+(calendarStatuses[x.status]||x.status)+(x.payload?.map?' · '+x.payload.map:'')+(x.payload?.difficulty?' · '+x.payload.difficulty:'')+(x.detail?' · '+x.detail:'');row.append(text);if(x.status==='pending'){const b=document.createElement('button');b.className='small';b.textContent='Cancelar';b.type='button';b.onclick=async()=>{if(!active||!window.confirm('¿Cancelar este inicio programado?'))return;b.disabled=true;try{await api('calendar',{action:'cancel',id:x.id});await refreshCalendar();}catch(e){status(e.message);b.disabled=false;}};row.append(' ',b);}root.append(row);}}
async function refreshCalendar(){try{const d=await api('calendar');if(active){calendarReady=true;showCalendar(d.entries);}}catch{calendarReady=false;$('calendarEntries').textContent='Calendario no disponible';}updateCalendarForm();}
$('calendarForm').onsubmit=async e=>{e.preventDefault();if(!active||calendarBusy||!calendarReady)return;const kind=$('calendarKind').value,start=new Date($('calendarStart').value);if(!Number.isFinite(+start)||+start<=Date.now())return status('Selecciona una fecha futura');if(!window.confirm('¿Programar '+eventNames[kind]+'?'))return;calendarBusy=true;updateCalendarForm();try{await api('calendar',{action:'schedule',kind,startAt:start.toISOString(),...(kind==='ice'?{map:$('calendarMap').value}:{}),...(kind==='invasion'?{difficulty:$('calendarDifficulty').value}:{})});status('Evento programado');await refreshCalendar();}catch(e){status(e.message);}finally{calendarBusy=false;updateCalendarForm();}};

let bankBusy=false,bankGeneration=0;
const bankStatus=s=>$('bankState').textContent=s;
async function refreshBank(){if(!active||bankBusy)return;const generation=++bankGeneration;try{const data=await api('bank');if(!active||generation!==bankGeneration)return;const root=$('bankEntries');root.replaceChildren();for(const entry of data.entries){const row=document.createElement('div'),p=document.createElement('p'),detail=document.createElement('p'),b=document.createElement('button');p.textContent=entry.code+' · '+(entry.enabled?'Activo':'Desactivado')+' · '+entry.used+'/'+(entry.max_uses??'∞')+' · '+(entry.expires_at?new Date(entry.expires_at).toLocaleString('es-CL'):'Sin caducidad')+' · '+(entry.once_per_account?'Un canje por cuenta':'Canjes múltiples');detail.className='muted';detail.textContent=JSON.stringify(entry.reward);b.className='small';b.type='button';b.textContent=entry.enabled?'Desactivar':'Activar';b.onclick=async()=>{if(!active||bankBusy||!confirm('¿'+b.textContent+' '+entry.code+'?'))return;bankBusy=true;try{await api('bank',{action:'enable',code:entry.code,enabled:!entry.enabled});bankStatus('Estado guardado');}catch(e){bankStatus(e.message);}finally{bankBusy=false;await refreshBank();}};row.append(p,detail,b);root.append(row);}if(!data.entries.length)root.textContent='No hay códigos registrados.';}catch(e){if(active&&generation===bankGeneration)bankStatus(e.message);}}
$('bankRefresh').onclick=refreshBank;
$('bankForm').onsubmit=async e=>{e.preventDefault();if(!active||bankBusy)return;let body;try{const date=$('bankExpiry').value;body={action:'create',code:$('bankCode').value,reward:JSON.parse($('bankReward').value),oncePerAccount:$('bankOnce').checked,maxUses:$('bankUses').value?Number($('bankUses').value):null,expiresAt:date?new Date(date).toISOString():null};}catch{bankStatus('Revisa las recompensas y la fecha.');return;}if(!confirm('¿Crear código '+body.code+'?'))return;bankBusy=true;$('bankSubmit').disabled=true;try{await api('bank',body);if(active){bankStatus('Código creado');$('bankForm').reset();}}catch(e){bankStatus(e.message);}finally{bankBusy=false;$('bankSubmit').disabled=false;await refreshBank();}};

const premiumBenefit=$('premiumBenefit');
const premiumLabels={PREMIUM:'Premium','QR-01':'Doble misión','NBX-B01':'Doble cajas de bonificación'};
let premiumGeneration=0,premiumBusy=false,premiumPilot=null,premiumEnabled=false,premiumRequest=null;
function premiumReset(){premiumGeneration++;premiumPilot=null;premiumEnabled=false;premiumRequest=null;$('premiumForm').reset();$('premiumDate').disabled=true;$('premiumGrant').disabled=true;$('premiumHistory').replaceChildren();$('premiumState').textContent='';$('premiumPilotState').textContent='';}
function premiumRender(d){premiumEnabled=d.enabled===true;$('premiumState').textContent=premiumEnabled?'Asignación habilitada':'Asignación deshabilitada';const history=$('premiumHistory');history.replaceChildren();for(const e of d.entries){const p=document.createElement('p');p.textContent=e.response.username+' · '+premiumLabels[e.response.code||'PREMIUM']+' · vence '+new Date(e.response.until).toLocaleString('es-CL');history.append(p);}if(!d.entries.length)history.textContent='Sin asignaciones registradas.';$('premiumGrant').disabled=!premiumEnabled||!premiumPilot?.enabled||premiumBusy;}
async function premiumRefresh(lookup=false){if(!active||premiumBusy)return;const gen=++premiumGeneration,name=$('premiumPilot').value.trim();try{const d=await api('premium?code='+encodeURIComponent(premiumBenefit.value)+(lookup?'&goldNumber='+encodeURIComponent(name):''));if(!active||gen!==premiumGeneration)return;if(lookup){premiumPilot=d.pilot||null;$('premiumPilotState').textContent=premiumPilot?premiumPilot.goldId+' · '+premiumPilot.username+' · '+(Number(premiumPilot.until_ms)>Date.now()?'Vence '+new Date(Number(premiumPilot.until_ms)).toLocaleString('es-CL'):'Beneficio inactivo')+(premiumPilot.enabled?' · autorizado':' · fuera de prueba'):'Piloto no encontrado';}premiumRender(d);}catch(e){if(active&&gen===premiumGeneration)$('premiumState').textContent=e.message;}}
$('premiumPilot').oninput=()=>{premiumGeneration++;premiumPilot=null;$('premiumGrant').disabled=true;$('premiumPilotState').textContent='Consulta la cuenta antes de asignar';};
premiumBenefit.onchange=()=>{premiumPilot=null;$('premiumGrant').disabled=true;premiumRefresh(!!$('premiumPilot').value.trim());};
$('premiumLookup').onclick=()=>premiumRefresh(true);
$('premiumDuration').onchange=()=>{$('premiumDate').disabled=$('premiumDuration').value!=='date';};
$('premiumForm').onsubmit=async e=>{e.preventDefault();if(!active||!premiumEnabled||!premiumPilot||premiumBusy)return;let data;try{const v=$('premiumDuration').value;data={goldNumber:$('premiumPilot').value.trim(),code:premiumBenefit.value,...(v==='date'?{until:new Date($('premiumDate').value).toISOString()}:{days:Number(v)})};}catch{$('premiumState').textContent='Fecha inválida';return;}const key=JSON.stringify(data);if(premiumRequest&&premiumRequest.key!==key){$('premiumState').textContent='Confirma primero la solicitud anterior con los mismos datos';return;}if(!confirm('¿Asignar '+premiumLabels[data.code]+' a '+premiumPilot.goldId+'?'))return;premiumRequest??={key,requestId:crypto.randomUUID()};premiumBusy=true;premiumBenefit.disabled=true;$('premiumGrant').disabled=true;try{await api('premium',{...data,requestId:premiumRequest.requestId});premiumRequest=null;$('premiumState').textContent=premiumLabels[data.code]+' asignado';}catch(e){if(e.status>=400&&e.status<500&&e.status!==408&&e.status!==429)premiumRequest=null;$('premiumState').textContent=e.message;}finally{premiumBusy=false;premiumBenefit.disabled=false;if(active)await premiumRefresh(true);}};

$('referralProxyProbe').onclick=async()=>{if(!active)return;const gen=++proxyProbeGeneration,nonce=crypto.randomUUID(),btn=$('referralProxyProbe'),out=$('referralProxyState');btn.disabled=true;out.textContent='Comprobando…';try{const probe=async extra=>{const r=await fetch('/api/admin/referral-proxy-probe',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+password,'Content-Type':'application/json',...extra},body:JSON.stringify({nonce})});if(!r.ok)throw Error('Diagnóstico no disponible ('+r.status+')');return r.json();};const base=await probe({}),fake=await probe({'X-Forwarded-For':'203.0.113.77, 198.51.100.42','CF-Connecting-IP':'203.0.113.77','True-Client-IP':'198.51.100.42'});if(!active||gen!==proxyProbeGeneration)return;const stable=base.validChain&&fake.validChain&&base.candidate&&base.candidate===fake.candidate&&!base.candidateIsPeer&&!fake.candidateIsPeer&&!base.candidateIsSentinel&&!fake.candidateIsSentinel;const agree=base.headersAgree&&fake.headersAgree;out.textContent=(stable&&agree?'Comprobación preliminar favorable: la IP candidata coincide en ambas solicitudes.':'Comprobación inconclusa o discrepancia del proxy.')+' Saltos: '+base.chainLength+' / '+fake.chainLength+'. Requiere corroboración independiente del proveedor y otra red. Referidos sin cambios.';}catch(e){if(active&&gen===proxyProbeGeneration)out.textContent=e.message;}finally{if(gen===proxyProbeGeneration)btn.disabled=false;}};

// RC78: grant only through the authenticated admin API.
$('championRefresh').onclick=async()=>{if(!active)return;try{const d=await api('champion');if(!active)return;const pick=$('championDesign');pick.replaceChildren();for(const item of d.designs){const o=document.createElement('option');o.value=item.id;o.dataset.category=item.category;o.textContent=(item.category==='ships'?'Nave: ':'Diseño: ')+item.name;pick.append(o);}$('championState').textContent=d.designs.length+' opciones disponibles';}catch(e){$('championState').textContent=e.message;}};
$('championForm').onsubmit=async e=>{e.preventDefault();if(!active||!$('championDesign').value)return;const goldNumber=$('championPilot').value.trim(),code=$('championDesign').value;const b=$('championGrant');b.disabled=true;try{if(!await confirmGoldPilot(goldNumber,'Asignar '+code))return;const r=await api('champion',{goldNumber,code,category:$('championDesign').selectedOptions[0]?.dataset.category});$('championState').textContent=r.alreadyOwned?'Ya estaba en el hangar':'Entrega realizada a '+r.username;}catch(e){$('championState').textContent=e.message;}finally{b.disabled=false;}};


// GG_LEGENDS_PANEL_V15
(()=>{
 const tools=document.getElementById('tools');
 if(!tools)return;

 const section=document.createElement('section');
 section.className='admin-card';
 section.style.border='1px solid #d4af37';

 section.innerHTML=`
 <h2 style="color:#d4af37">GOLD LEGENDS</h2>
 <p>Titulos exclusivos de conquista</p>

 <div style="padding:12px;margin:8px 0;background:#161019;border:1px solid #ff4141;border-radius:8px">
 <strong style="color:#ff4141;text-shadow:0 0 10px #ff4141">GOLD DOMINATOR</strong>
 <div>+10% DANO</div></div>

 <div style="padding:12px;margin:8px 0;background:#101827;border:1px solid #419dff;border-radius:8px">
 <strong style="color:#419dff;text-shadow:0 0 10px #419dff">GOLD IMMORTAL</strong>
 <div>+10% ESCUDO</div></div>

 <div style="padding:12px;margin:8px 0;background:#102019;border:1px solid #38ef7d;border-radius:8px">
 <strong style="color:#38ef7d;text-shadow:0 0 10px #38ef7d">GOLD ETERNAL</strong>
 <div>+10% VIDA</div></div>

 <form id="ggLegendsForm">
 <label>ID del piloto GOLD</label>
 <input id="ggLegendsPilot" required inputmode="numeric"
 pattern="[0-9]{1,18}" maxlength="18" placeholder="00">
 <label>Titulo de conquista</label>
 <select id="ggLegendsCode">
 <option value="DOMINATOR">GOLD DOMINATOR</option>
 <option value="IMMORTAL">GOLD IMMORTAL</option>
 <option value="ETERNAL">GOLD ETERNAL</option>
 </select>
 <button id="ggLegendsGrant">Asignar titulo</button>
 </form>
 <button type="button" id="ggLegendsRefresh">Consultar propietarios</button>
 <p id="ggLegendsState">GOLD LEGENDS | Titulos exclusivos de conquista</p>
 <div id="ggLegendsOwners"></div>
 `;

 tools.appendChild(section);

 async function refreshLegends(){
   try{
     const data=await api('legends');
     const list=document.getElementById('ggLegendsOwners');
     list.replaceChildren();
     for(const t of data.titles){
       const row=document.createElement('p');
       row.style.color=t.color;
       
       row.textContent=t.name+' | '+(
         t.owner_id
         ? 'GOLD'+String(t.owner_gold??'').padStart(2,'0')+
           ' - '+(t.owner_name||'Piloto')
         : 'Sin propietario'
       );

       list.appendChild(row);
     }
   }catch(e){
     document.getElementById('ggLegendsState').textContent=e.message;
   }
 }

 document.getElementById('ggLegendsRefresh').onclick=refreshLegends;

 document.getElementById('ggLegendsForm').onsubmit=async e=>{
   e.preventDefault();
   const button=document.getElementById('ggLegendsGrant');
   if(button.disabled)return;
   button.disabled=true;
   try{
     const goldNumber=document.getElementById('ggLegendsPilot').value.trim();
     const code=document.getElementById('ggLegendsCode').value;
     if(!await confirmGoldPilot(goldNumber,'Asignar GOLD '+code))return;
     const r=await api('legends',{goldNumber,code});
     document.getElementById('ggLegendsState').textContent='Entregado a '+r.username;
     await refreshLegends();
   }catch(e){
     document.getElementById('ggLegendsState').textContent=e.message;
   }finally{
     button.disabled=false;
   }
 };
})();
