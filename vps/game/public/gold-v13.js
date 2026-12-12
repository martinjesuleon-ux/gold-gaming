// GG_RC8500_TEXTURES
// GG_UBA_TEAMS_RC8493
// GG_OWNER_ABILITIES_RC8488
// GG_INVASION_ACCESS_RC8487
// GG_VANT_CONFIG_BONUS_RC8481
// GG_UBA_LIVE_SERIES_20261205
(()=>{'use strict';
const labels={ships:'Naves',designs:'Diseños',lasers:'Armas',ammo:'Munición',rockets:'Cohetes',specialRockets:'Cohetes especiales',launchers:'Lanzamisiles',launcherAmmo:'Munición de lanzamisiles',mines:'Minas',consumables:'Consumibles',cpus:'CPU',robots:'Robots de reparación',shields:'Escudos',engines:'Motores',drones:'VANT',pet:'P.E.T.',fuel:'Combustible P.E.T.',petGear:'Módulos P.E.T.',resources:'Recursos'};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const fmt=n=>Number(n).toLocaleString('es-CL');
async function api(path,body){const res=await fetch('/api/v13/'+path,{credentials:'same-origin',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});const data=await res.json();if(!res.ok)throw Object.assign(Error(data.error||'Operación no disponible'),{status:res.status});return data;}
let modal,body,status,cat,state,busy=false,mode,hangarFleet,groupPush=null;
// GG_GROUP_INDEPENDENT_V1
 let groupModal,groupBody,groupBusy=false;
 let groupEpoch=0;

 window.addEventListener('gg15:group',e=>{
  if(groupModal?.open&&groupPush)groupPush(e.detail);
 });

 function groupButton(text,fn){
  const b=el('button',text);
  b.type='button';
  b.onclick=fn;
  return b;
 }

 function openIndependentGroup(){
  if(!groupModal){
   groupModal=el('dialog',null,'gg13 gg-group-window');
   groupModal.dataset.ggWindowKey='menu:Grupo';
   groupModal.setAttribute('closedby','closerequest');

   const head=el('header');
   head.append(
    el('strong','GRUPO'),
    groupButton('Cerrar',()=>groupModal.close())
   );

   groupBody=el('main');
   groupModal.append(head,groupBody);
   document.body.append(groupModal);

   groupModal.addEventListener('close',()=>{
    if(groupModal.open)return;
    groupEpoch++;
    groupPush=null;
    groupBusy=false;
   });
  }

  if(groupModal.open)return;

  groupEpoch++;
  groupBusy=false;
  groupPush=null;
  groupModal.show();
  groupBody.replaceChildren(el('p','Cargando grupo...'));
  socialGroup();
 }
 
let pendingShopPurchase=null,shopAccountId=null;
function createPurchaseJournal(storage){
 const key=id=>'gg.shop.pending.v210:'+id;
 function load(id){if(!id)return null;try{const r=JSON.parse(storage.getItem(key(id))||'null');return r&&r.expectedAccountId===id&&typeof r.requestId==='string'&&/^[0-9a-f-]{36}$/i.test(r.requestId)&&typeof r.category==='string'&&typeof r.code==='string'&&Number.isSafeInteger(r.quantity)&&r.quantity>0?r:null;}catch{return null;}}
 function save(id,request){if(!id)return;try{if(request&&request.expectedAccountId===id)storage.setItem(key(id),JSON.stringify(request));else if(request===null)storage.removeItem(key(id));}catch{}}
 return {load,save};
}
const purchaseJournal=createPurchaseJournal({getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value),removeItem:key=>sessionStorage.removeItem(key)});
function syncShopAccount(id){if(id===shopAccountId)return;shopAccountId=id||null;pendingShopPurchase=purchaseJournal.load(shopAccountId);}
function setShopPurchase(request,accountId=shopAccountId){purchaseJournal.save(accountId,request);if(accountId===shopAccountId)pendingShopPurchase=request;}
function sameShopPurchase(a,b){return a.category===b.category&&a.code===b.code&&a.quantity===b.quantity&&(a.targetLevel??null)===(b.targetLevel??null);}
function rememberMenuScroll(){
 if(!modal?.open||!body)return ()=>{};
 const section=mode;
 const positions=[modal,body,...body.querySelectorAll('*')].filter(node=>node.scrollTop||node.scrollLeft).map(node=>{
  const path=[];
  for(let current=node;current!==modal;current=current.parentElement){
   path.unshift(Array.prototype.indexOf.call(current.parentElement.children,current));
  }
  return {node,path,top:node.scrollTop,left:node.scrollLeft};
 });
 return asyncAction=>{
  if(!modal.open||mode!==section)return;
  for(const saved of positions){
   const target=saved.node.isConnected?saved.node:saved.path.reduce((parent,index)=>parent?.children[index],modal);
   if(!target||target.tagName!==saved.node.tagName)continue;
   if(!asyncAction||target!==saved.node||!target.scrollTop)target.scrollTop=saved.top;
   if(!asyncAction||target!==saved.node||!target.scrollLeft)target.scrollLeft=saved.left;
  }
 };
}
function button(text,fn){
 const b=el('button',text);b.type='button';
 b.onclick=event=>{
  const restore=rememberMenuScroll();
  const result=fn?.call(b,event);
  if(result?.then)return Promise.resolve(result).finally(()=>restore(true));
  restore(false);
  return result;
 };
 return b;
}
function shopPrice(total){return state?.premium?Math.ceil(total*.95):total;}
function balance(){return 'Créditos: '+fmt(state.balance.credits)+'   |   Uridium: '+fmt(state.balance.uridium);}
function createRefreshQueue(read,publish){let active=null,queued=null;
 function start(){const job=Promise.resolve().then(read).then(value=>{publish(value);return value;});active=job;job.then(()=>finish(job),()=>finish(job));return job;}
 function finish(job){if(active!==job)return;active=null;if(queued){const next=queued;queued=null;start().then(next.resolve,next.reject);}}
 return function request(){if(!active)return start();if(!queued){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});queued={promise,resolve,reject};}return queued.promise;};
}
const refresh=createRefreshQueue(()=>api('inventory'),value=>{state=value;syncShopAccount(value.accountId);window.dispatchEvent(new CustomEvent('gg13:inventory',{detail:state}));});window.gg13RefreshInventory=refresh;
window.addEventListener('gg13:lootRefresh',()=>{if(!busy&&modal?.open&&mode==='Inventario')refresh().then(()=>{if(!busy&&modal?.open&&mode==='Inventario')render();}).catch(()=>{});});
async function open(which,gate){
 if(which==='Grupo'){
  openIndependentGroup();
  return;
 }
 if(busy)return;if(modal?.open){if(mode===which&&!gate)return;modal.close();}mode=which;if(which==='Perfil del piloto')pilotTab='skills';if(gate)pendingGate=gate; if(!modal){modal=el('dialog',null,'gg13');const head=el('header');head.append(el('strong','GOLD GAMING • V2.0 RC20'),button('Cerrar',()=>{if(!busy)modal.close();}));body=el('main');status=el('footer');status.setAttribute('role','status');modal.append(head,body,status);modal.addEventListener('cancel',e=>{if(busy)e.preventDefault();});document.body.append(modal);}modal.classList.toggle('gg-group-window',which==='Grupo');modal.dataset.ggWindowKey='menu:'+which;modal.classList.toggle('gg-hangar-wide',which==='Hangar');modal.classList.toggle('gg-boosters-window',which==='Boosters');modal.classList.toggle('gg-ability-panel',which==='Habilidades');modal.setAttribute('closedby','closerequest');modal.show();body.replaceChildren(el('p','Cargando…'));status.textContent='';busy=true;try{cat=await api('catalog');await refresh();if(which==='Hangar')hangarFleet=await api('drones');render();}catch(e){body.replaceChildren(el('p',e.message));}finally{busy=false;}}
function render(){body.replaceChildren();status.textContent=balance();if(mode==='Hielo'){iceMenu();return;}if(mode==='Hitac'){hitacMenu();return;}if(mode==='Spaceball'){spaceballMenu();return;}if(mode==='Invasión'){invasionMenu();return;}if(mode==='UBA'){ubaMenu();return;}if(mode==='Clasificación'){rankingMenu();return;}if(mode==='Subastas'){auctionMenu();return;}if(mode==='Estaciones CBS'){stationMenu();return;}if(mode==='Boosters'){boosterMenu();return;}if(mode==='Perfil del piloto'||mode==='Logros'){pilotMenu();return;}if(mode==='VANT'){formationMenu();return;}if(mode==='Ensamblaje'){assemblyMenu();return;}if(mode==='Chip'){cpuMenu();return;}if(mode==='Minas'){mineMenu();return;}if(mode==='Controlador'){adminController();return;}if(mode==='Habilidades'){abilityMenu();return;}if(mode==='Portales'){gates();return;}if(mode==='Facción'){faction();return;}if(mode==='Grupo'){socialGroup();return;}if(mode==='Clan'){clanMenu();return;}if(mode==='Misiones'){missionMenu();return;}if(mode==='Registro'){activityMenu();return;}if(mode==='Registro diario'){dailyMenu();return;}if(mode==='Banco'){bankMenu();return;}if(mode==='Referidos'){referralMenu();return;}if(mode==='Potenciación'){upgradeMenu();return;}if(['Skylab','Refinación','Comercio'].includes(mode)){mineralMenu(mode);return;}if(mode==='Tienda'||mode==='Discos de registro'||mode==='Llaves de botín')shop(mode==='Discos de registro'?'pilotDisks':mode==='Llaves de botín'?'lootKeys':'ships');else if(mode==='Hangar')hangarGallery207();else inventory();}
function shop(initialCategory='ships'){const visual=window.ggShopVisual;const layout=el('div',null,'gg13-shop'),nav=el('aside'),grid=el('section',null,'gg13-grid'),detail=el('section',null,'gg13-detail');layout.append(nav,grid,detail);body.append(el('h2','Tienda de equipamiento'),layout);let activeCategory=initialCategory,formationCatalog195=null,listEpoch195=0;const search=el('input');search.type='search';search.placeholder='Buscar artículo…';search.setAttribute('aria-label','Buscar artículo');nav.append(search);search.oninput=()=>list(activeCategory);const categoryButtons=new Map();
function gearCard(id,tiers,targetLevel){
 const owned=state.items.find(i=>i.category==='petGear'&&i.code===id)?.level||0,info=tiers[targetLevel-1],unlocked=state.petLevel>=[0,4,8][targetLevel-1],canBuy=state.items.some(i=>i.category==='pet')&&targetLevel>owned&&(targetLevel===1||state.petGearLevelsEnabled)&&!!info&&unlocked&&(id!=='G-REP1'||state.petRepairGearEnabled)&&(id!=='G-AR1'||state.petResourceGearEnabled)&&(!['G-RL1','G-EL1'].includes(id)||state.petLocatorGearEnabled)&&(!['CSR-02','CGM-02'].includes(id)||state.petComboGearEnabled)&&(id!=='G-TRA1'||state.petTraderEnabled);
 return {id,name:({'G-AL1':'Auto-botín','G-KK1':'Kamikaze','G-REP1':'Reparación del P.E.T.','G-AR1':'Auto-recurso','G-RL1':'Localizador de recursos','G-EL1':'Localizador de enemigos','CSR-02':'Combo reparación de nave','CGM-02':'Combo guardia','G-TRA1':'Comerciante de carga'}[id]||id)+' · '+id,price:canBuy?info.price:null,currency:'uridium',targetLevel,ownedLevel:owned,gearInfo:info,levelLocked:!!info&&!unlocked,tiers};
}
const sections={pilotDisks:'log-disk',lootKeys:'green-key'};
function list(section,selectedId){const epoch=++listEpoch195;activeCategory=section;const code=sections[section],category=code?'consumables':section;for(const [key,b] of categoryButtons)b.setAttribute('aria-pressed',String(key===section));grid.replaceChildren();detail.replaceChildren(el('p','Selecciona un artículo para ver sus características y precio antes de comprar.'));for(const p of (code?(cat.consumables||[]).filter(p=>p.id===code):category==='petGear'?Object.entries(cat.petGearLevels||{}).map(([id,tiers])=>gearCard(id,tiers,Math.min(3,(state.items.find(i=>i.category==='petGear'&&i.code===id)?.level||0)+1))):category==='fuel'?[{id:'pet-fuel',name:'Combustible P.E.T.',price:state.items.some(i=>i.category==='pet')?.25:null,currency:'uridium'}]:category==='pet'?[{id:'pet-10',name:'P.E.T. 10',hp:50000,price:state.items.some(i=>i.category==='pet')?null:50000,currency:'uridium'}]:category==='drones'?['flax','iris'].map(id=>({id,name:id.toUpperCase(),...cat.drones[id],price:cat.drones[id].prices[state.items.filter(i=>i.category==='drones'&&['flax','iris'].includes(i.code)).length]??null})):cat[category])){
// GG_PROGRESS_SHOP_UI_V1
const ggOwnerShop=shopAccountId==="d5930450-f8f9-4fbf-a8ab-d3c1dc71a460";
if(!ggOwnerShop){
 const visible={
  ships:["phoenix", "nostromo", "leonov", "vengeance", "goliath", "spearhead", "aegis", "citadel", "cyborg"],
  designs:["Diminisher", "Sentinel", "Solace", "Spectrum", "Venom", "Lightning", "Bastion", "Enforcer", "Exalted", "Veteran", "Revenge", "Avenger", "aegis-elite", "citadel-elite", "Enforcer 2.0", "Bastion 2.0", "Exalted 2.0"]
 };
 if(visible[category]&&!visible[category].includes(p.id))
  continue;
}
if(p.retired===true&&!ggOwnerShop)continue;
if(!((p.name||p.id)+' '+p.id+' '+visual.describe(category,p)).toLowerCase().includes(search.value.trim().toLowerCase()))continue;const card=button('',()=>select(category,p));card.className='gg-shop-card';card.style.setProperty('--item-color',visual.itemColor(category,p));card.append(visual.art(category,p),el('strong',p.name||p.id),el('span',visual.describe(category,p),'gg-item-summary'),el('small',(!ggOwnerShop&&(
(category==='ships'&&["cyborg"].includes(p.id))||
(category==='designs'&&["Enforcer 2.0", "Bastion 2.0", "Exalted 2.0"].includes(p.id))
))?'EXCLUSIVO - NO A LA VENTA':p.price==null?(p.acquisition==='admin'?'Asignación por administrador':'No disponible para compra'):fmt(shopPrice(p.price))+' '+(p.currency==='credits'?'Créditos':'Uridium')+(category==='resources'?' / '+fmt(p.packSize)+' unidades':'')));if(category==='drones'){const direct=button(p.price==null?'LÍMITE ALCANZADO':'COMPRAR '+p.name,()=>{if(busy)return;const action=select(category,p);if(action)return action();});direct.disabled=p.price==null;grid.append(vantShopTile196(card,direct));}else grid.append(card);if(code||p.id===selectedId)select(category,p);}if(category==='drones')appendVant195(epoch);}
// RC196: purchase buttons are visible in the VANT grid, not in a separate menu.
function vantShopTile196(card,action){const tile=el('section',null,'gg-vant-direct196');tile.style.display='grid';tile.style.gap='6px';tile.style.alignContent='start';card.style.width='100%';action.style.width='100%';tile.append(card,action);return tile;}
function retroFormation81(canvas,id){
 if(window.ggFormationRetro8477?.paint(canvas,id))return;
 
 if(window.ggGraphics161?.paintFormation8476?.(canvas.getContext('2d'),id,canvas.width,canvas.height))return;
 
 const pack=window.ggLocalPack,key='ui:formation:'+id,icon='shop:formations:'+id;
 if(!pack?.has(key)||!pack.drawRC81){if(pack?.has(icon))pack.paintArt(canvas.getContext('2d'),icon,canvas.width,canvas.height);return;}
 const buffer=el('canvas');buffer.width=canvas.width;buffer.height=canvas.height;
 const b=buffer.getContext('2d'),c=canvas.getContext('2d');if(!b||!c)return;
 let last=-1000,first=true;const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function frame(t){
  if(!canvas.isConnected||!pack.has(key))return;
  if(t-last>=83){last=t;const scale=Math.min(buffer.width/128,buffer.height/104);b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,buffer.width,buffer.height);b.translate(buffer.width/2,buffer.height/2);
   if(pack.drawRC81(b,key,{width:128*scale,height:104*scale,time:reduced?0:t})){c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(buffer,0,0);c.restore();first=false;}
  }
  if(!reduced||first)requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
function formationArt195(f){
 // RC84.7.7 formation retro
 const retro8477=window.ggFormationRetro8477?.art(f.id,144,96,'Formación '+f.name);if(retro8477)return retro8477;
 
 // RC84.7.6 formation shop: own icon, same offsets as flight.
 if(window.ggGraphics161?.paintFormation8476){const canvas=el('canvas',null,'gg-item-art');canvas.width=144;canvas.height=96;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Formación '+f.name);if(window.ggGraphics161.paintFormation8476(canvas.getContext('2d'),f.id,canvas.width,canvas.height))return canvas;}
 
 const canvas=el('canvas',null,'gg-item-art');canvas.width=144;canvas.height=96;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Formación '+f.name);const c=canvas.getContext('2d'),g=window.ggGraphics161;if(!c||!g)return canvas;
 const pts=g.formationOffsets(10,f.id),extent=Math.max(48,...pts.map(p=>Math.hypot(p.x,p.y))),scale=33/(extent+12);c.fillStyle='#0a1420';c.fillRect(0,0,144,96);c.translate(72,48);c.scale(scale,scale);c.rotate(-Math.PI/2);
 const ship=g.playerStyle('goliath',null,true);g.draw(c,ship.kind,ship.color,0);
 for(const p of pts){c.save();c.translate(p.x,p.y);g.draw(c,g.droneKind('iris',6),g.droneColor());c.restore();}const key='shop:formations:'+f.id,local=window.ggLocalPack;if(local?.has(key))local.paintArt(c,key,canvas.width,canvas.height);return canvas;
}
function specialCard195(p,formation){
 // GG_RC1281_FORMATIONS
 if(formation){
  window.gg128RegisterItem?.('formations',p);
  window.gg128RegisterItem?.('formations',{
   ...p,id:'formation:'+p.id
  });
 }

 const type=formation?'formations':'drones',owned=state.items.some(i=>i.category===type&&i.code===p.id),currency=p.currency==='credits'?'Créditos':'Uridium',desc=formation?p.description:'VANT especial · 2 ranuras · fabricable con '+p.pieces+' piezas',art=()=>formation?formationArt195(p):visual.art('drones',p);
 const full=!formation&&state.items.filter(i=>i.category==='drones').length>=10,disabled=owned||full;
 const purchase=async()=>{if(busy||disabled)return;busy=true;direct.disabled=true;try{if(formation)await api('formations/buy',{code:p.id});else await api('assembly/drone',{code:p.id,method:'uridium',requestId:crypto.randomUUID()});status.textContent='Compra confirmada';try{await refresh();if(!formation)window.dispatchEvent(new Event('gg13:loadout'));status.textContent='Compra confirmada • '+balance();list('drones');}catch{status.textContent='Compra confirmada. Vuelve a abrir la tienda para actualizar el inventario.';}}catch(e){status.textContent=e.message;}finally{busy=false;direct.disabled=disabled;}};
 const label=owned?'ADQUIRIDO':full?'LÍMITE ALCANZADO':'COMPRAR '+p.name,direct=button(label,purchase);direct.disabled=disabled;
 const card=button('',()=>{detail.replaceChildren(el('h3',p.name),art(),el('p',desc),el('p',fmt(p.price)+' '+currency));const buy=button(label,purchase);buy.disabled=disabled;detail.append(buy);if(!formation)detail.append(el('small','También puedes fabricarlo con piezas en Ensamblaje.'));});
 card.className='gg-shop-card';card.style.setProperty('--item-color',formation?'#83c9ce':visual.itemColor('drones',p));card.append(art(),el('strong',p.name),el('span',desc,'gg-item-summary'),el('small',owned?'Adquirido':fmt(p.price)+' '+currency));return vantShopTile196(card,direct);
}
async function appendVant195(epoch){
 const query=search.value.trim().toLowerCase(),matches=p=>((p.name||p.id)+' '+p.id+' '+(p.description||'')).toLowerCase().includes(query);
 for(const id of ['apis','zeus']){const p={id,name:id.toUpperCase(),...cat.drones[id],price:cat.drones[id].assemblyPrice,currency:'uridium'};if(matches(p))grid.append(specialCard195(p,false));}
 try{if(!formationCatalog195)formationCatalog195=api('formations').then(d=>d.catalog).catch(e=>{formationCatalog195=null;throw e;});const formations=await formationCatalog195;if(epoch!==listEpoch195||!modal.open||!layout.isConnected)return;for(const p of formations)if(matches(p))grid.append(specialCard195(p,true));}catch(e){if(epoch===listEpoch195&&layout.isConnected)grid.append(el('p','Formaciones: '+e.message));}
}
function select(category,p){
const ggExclusiveShop=shopAccountId!=="d5930450-f8f9-4fbf-a8ab-d3c1dc71a460"
 && ((category==='ships'&&["cyborg"].includes(p.id))
 ||(category==='designs'&&["Enforcer 2.0", "Bastion 2.0", "Exalted 2.0"].includes(p.id)));
if(ggExclusiveShop){
 detail.replaceChildren(
  el('h3',p.name||p.id),
  visual.art(category,p),
  el('p','EXCLUSIVO - NO DISPONIBLE PARA COMPRA'),
  el('p',visual.describe(category,p))
 );
 const stats=el('dl',null,'gg-shop-stats');
 for(const [label,value] of visual.stats(p))
  stats.append(el('dt',label),el('dd',value));
 detail.append(stats);
 return;
}
detail.style.setProperty('--item-color',visual.itemColor(category,p));detail.replaceChildren(el('h3',p.name||p.id),visual.art(category,p),el('p',visual.describe(category,p)));const statList=el('dl',null,'gg-shop-stats');for(const [label,value] of visual.stats(p)){statList.append(el('dt',label),el('dd',value));}detail.append(statList);if(category==='petGear'){const levels=el('div',null,'gg-hangar-tabs');levels.setAttribute('aria-label','Nivel del módulo');for(let n=1;n<=3;n++){const tier=p.tiers?.[n-1],b=button('Nivel '+n,()=>{if(!busy)select(category,gearCard(p.id,p.tiers,n));});b.setAttribute('aria-pressed',String(n===p.targetLevel));b.title=tier?fmt(shopPrice(tier.price))+' Uridium':'No disponible';levels.append(b);}detail.append(levels);const g=p.gearInfo;if(g?.price!=null)detail.append(el('p','Precio nivel '+p.targetLevel+': '+fmt(shopPrice(g.price))+' Uridium'));if(p.targetLevel<=p.ownedLevel)detail.append(el('p','Nivel ya adquirido'));if(g){detail.append(el('p',g.saleFactor?'Bonificación: +'+Math.round((g.saleFactor-1)*100)+' % · Ausencia: '+g.awayMs/1000+' s':g.repairPerSecond?'Reparación: '+fmt(g.repairPerSecond)+' PV/s · Duración máxima: '+g.durationMs/1000+' s'+(g.fuel?' · '+fmt(g.fuel)+' combustible · Recarga '+g.cooldownMs/1000+' s':''):g.fuelFactor?'Protección P.E.T.: '+Math.round(g.redirect*100)+' % · Combustible +35 %':g.range?'Alcance: '+fmt(g.range):'Daño: '+fmt(g.damage)+' · Radio: '+fmt(g.radius)+' · Recarga: '+g.cooldown/1000+' s'));}if(p.ownedLevel)detail.append(el('p','Nivel actual: '+p.ownedLevel));if(p.levelLocked)detail.append(el('p','Requiere P.E.T. nivel '+[0,4,8][p.targetLevel-1]));if(!state.petGearLevelsEnabled)detail.append(el('small','Las nuevas estadísticas están en pruebas.'));}const owned=state.items.filter(i=>i.code===p.id).length+Number(state.ammo.find(i=>i.code===p.id)?.quantity||0);if(owned||['log-disk','green-key'].includes(p.id))detail.append(el('p','En inventario: '+fmt(owned),'gg-shop-owned'));if(p.id==='log-disk')detail.append(el('p','Precio por disco: '+fmt(shopPrice(p.price))+' Uridium'),el('p','Canjéalos por puntos de investigación en Hoja del piloto → Árbol de habilidades.'));if(p.id==='green-key')detail.append(el('p','Precio por llave: '+fmt(shopPrice(p.price))+' Uridium'),el('p','Abre cofres verdes de botín en los mapas.'));if(p.price==null||p.id==='phoenix'){detail.append(el('p','No disponible para compra'));return;}const qty=el('input');qty.type='number';qty.min='1';qty.max=category==='petGear'?'1':category==='pet'?'1':category==='drones'?'1':(['ships','designs','robots'].includes(category)||(category==='cpus'&&!['CLO4K-CPU','CLO4K-XL-CPU'].includes(p.id)))?'1':['ammo','rockets','specialRockets','launcherAmmo','mines','consumables'].includes(category)?'100000':'100';qty.value=category==='fuel'?'1000':'1';if(category==='resources'){qty.setAttribute('aria-label','Cantidad de paquetes');detail.append(el('p',fmt(p.packSize)+' unidades por paquete. Compra directa al inventario de minerales.'));}if(category==='fuel'){qty.min='4';qty.max=String(50000-Number(state.ammo.find(a=>a.code==='pet-fuel')?.quantity||0));qty.step='4';}const total=el('p');const buy=button('COMPRAR',async()=>{if(busy||(!pendingShopPurchase&&!qty.checkValidity()))return;const desired={category,code:p.id,quantity:Number(qty.value),...(category==='petGear'?{targetLevel:p.targetLevel}:{})};if(pendingShopPurchase&&!sameShopPurchase(pendingShopPurchase,desired)&&!confirm('Hay una compra pendiente de confirmación. ¿Reintentar la compra anterior de '+pendingShopPurchase.quantity+' × '+pendingShopPurchase.code+'?'))return;busy=true;buy.disabled=true;const accountId=shopAccountId;if(!accountId){busy=false;buy.disabled=false;status.textContent='Actualiza el inventario antes de comprar.';return;}const request=pendingShopPurchase||{...desired,requestId:crypto.randomUUID(),expectedAccountId:accountId};setShopPurchase(request,accountId);try{await api('purchase',request);setShopPurchase(null,accountId);if(request.category==='drones')window.dispatchEvent(new Event('gg13:loadout'));try{await refresh();status.textContent='Compra confirmada • '+balance();if(['log-disk','green-key'].includes(p.id)||['drones','pet','petGear','fuel','resources'].includes(category))list(activeCategory,p.id);}catch{status.textContent='Compra confirmada. No se pudo actualizar el inventario; vuelve a abrirlo.';}}catch(e){if(Number.isInteger(e.status)&&e.status>=400&&e.status<500&&e.status!==408&&e.status!==429){setShopPurchase(null,accountId);status.textContent=e.message;}else status.textContent='Compra sin confirmar. Pulsa COMPRAR para reintentar la misma operación.';}finally{busy=false;buy.disabled=false;}});const update=()=>{total.textContent='Total: '+fmt(shopPrice(category==='drones'?cat.drones[p.id].prices.slice(state.items.filter(i=>i.category==='drones'&&['flax','iris'].includes(i.code)).length,state.items.filter(i=>i.category==='drones'&&['flax','iris'].includes(i.code)).length+Number(qty.value)).reduce((a,b)=>a+b,0):Number(qty.value)*p.price))+' '+p.currency+(category==='resources'?' · '+fmt(Number(qty.value)*p.packSize)+' unidades':'');};qty.oninput=update;update();detail.append(qty,total,buy);return buy.onclick;}
for(const k of ['pilotDisks','lootKeys',...Object.keys(labels)]){const b=button(k==='pilotDisks'?'Discos de registro':k==='lootKeys'?'Llaves de botín verdes':labels[k],()=>{search.value='';list(k);});b.style.setProperty('--item-color',k==='lootKeys'?'#49f79a':visual.palette[sections[k]?'consumables':k]||'#94afd2');categoryButtons.set(k,b);nav.append(b);}list(initialCategory);}
window.addEventListener('gg13:cloakInventory',()=>{if(modal?.open&&!busy&&['Hangar','Inventario','Chip'].includes(mode))render();});
function inventory(){
 const visual=window.ggShopVisual,search=el('input'),grid=el('div',null,'gg13-grid gg-inventory-grid'),filters=el('select');search.type='search';search.placeholder='Buscar en inventario…';search.setAttribute('aria-label','Buscar en inventario');filters.setAttribute('aria-label','Categoría de inventario');
 const groups=new Map(),add=(category,p,quantity,level)=>{const key=category+':'+p.id+':'+(level??'');const previous=groups.get(key);if(previous)previous.quantity+=quantity;else groups.set(key,{category,p,quantity,level});};
 const lookup=(category,code)=>{const list=cat[category];return (Array.isArray(list)?list.find(p=>p.id===code):list?.[code])||{id:code};};
 for(const i of state.items){const category=i.category==='ship-designs'?'designs':i.category==='drone-designs'?'droneDesigns':i.category==='pet-gear'?'petGear':i.category;add(category,{...lookup(category,i.code),id:i.code},1,i.level);}
 for(const i of state.ammo){const category=Object.keys(labels).find(k=>Array.isArray(cat[k])&&cat[k].some(p=>p.id===i.code))||(i.code==='pet-fuel'?'fuel':'consumables');add(category,{...lookup(category,i.code),id:i.code},Number(i.quantity),null);}
 const categoryName=k=>labels[k]||(k==='droneDesigns'?'Diseños VANT':k);
 const all=el('option','Todas las categorías');all.value='';filters.append(all);
 for(const k of [...new Set([...groups.values()].map(g=>g.category))]){const o=el('option',categoryName(k));o.value=k;filters.append(o);}
 function draw(){grid.replaceChildren();const q=search.value.trim().toLowerCase();for(const {category,p,quantity,level} of groups.values()){if(filters.value&&filters.value!==category||!((p.name||p.id)+' '+p.id).toLowerCase().includes(q))continue;const tile=el('section',null,'gg13-tile gg-inventory-card');tile.style.setProperty('--item-color',visual.itemColor(category,p));tile.append(visual.art(category,p),el('h3',p.name||p.id),el('small',categoryName(category)),el('strong','Cantidad: '+fmt(quantity)+(level!=null?' · Nivel '+level:'')),el('p',visual.describe(category,p)));grid.append(tile);}if(!grid.children.length)grid.append(el('p','No hay artículos que coincidan.'));}
 search.oninput=draw;filters.onchange=draw;const controls=el('div',null,'gg-inventory-filters');controls.append(search,filters);body.append(el('h2','Inventario'),controls,grid);draw();
}
function fitShip179(configs,ship,items){
 const owned=new Map(items.map(i=>[i.instanceId,i])),slotCPU={'SL-01':2,'SL-02':4,'SL-03':6,'SL-04':10};let removed=0;
 const fitted=configs.map(raw=>{
  const config=Array.isArray(raw)?{ship:raw,drones:[]}:raw,ids=config.ship||[];
  const opener=ids.map(id=>owned.get(id)).find(i=>i?.category==='cpus'&&Object.hasOwn(slotCPU,i.code)),limit=ship.extras+(opener?slotCPU[opener.code]:0);let lasers=0,generators=0,extras=opener?1:0,launcher=false,robot=false;const seenCPU=new Set(opener?[opener.code]:[]);
  const keep=ids.filter(id=>{const i=owned.get(id);if(!i)return false;if(i===opener)return true;
   if(i.category==='lasers')return lasers++<ship.lasers;
   if(i.category==='engines'||i.category==='shields')return generators++<ship.generators;
   if(i.category==='launchers'){if(launcher)return false;launcher=true;return true;}
   if(i.category==='robots'){if(robot||extras>=limit)return false;robot=true;extras++;return true;}
   if(i.category==='cpus'){if(seenCPU.has(i.code)||Object.hasOwn(slotCPU,i.code)||extras>=limit)return false;seenCPU.add(i.code);extras++;return true;}
   return false;
  });
  removed+=ids.length-keep.length;return {...config,ship:keep,drones:(config.drones||[]).map(d=>({...d,items:[...d.items]}))};
 });
 return {configs:fitted,removed};
}
const hangarShipSkills207={aegis:[['repair-hp','Reparar PV','20.000/s propio o 40.000/s aliado · 7 s'],['repair-shield','Reparar escudo','15.000/s propio o 25.000/s aliado · 5 s'],['repair-pod','Cápsula de reparación','18.000 PV/s · 10 s']],citadel:[['draw-fire','Atraer fuego','Atrae NPC a 500 unidades · 5 s'],['fortify','Atrincherarse','Daño recibido -50 % · inmóvil · 10 s'],['protect','Protección','Absorbe 25 % del daño del grupo · 10 s'],['travel','Viaje','Velocidad +50 % · 5 s']],spearhead:[['recon','Reconocimiento','Alcance del radar ×2 · 30 s'],['jam','JAM-X','Bloquea habilidades enemigas · 8 s'],['mark','Marca de objetivo','Daño del grupo +5 % · 15 s'],['ultimate-cloak','Camuflaje Definitivo','Invisible hasta disparar · 15 s']],cyborg:[['singularity-ii','Singularidad II','Daño directo al casco creciente (6.900 a 13.600 por impacto) · 315.000 en 30 s · recarga 270 s · se cancela con EMP-01, JAM-X, salto de portal o cambio de objetivo']]};
const hangarDesignSkills207={Diminisher:['weaken','Debilitar escudos','Daño al escudo por láser +50 % · 15 s'],Sentinel:['fortress','Fortaleza','Daño al escudo -30 % · 35 s'],Solace:['nano-repair','Nano-Clúster','Repara 35 % de PV propios y 15 % del grupo'],Spectrum:['prism','Escudo prismático','Láser recibido -90 % · propio -25 % · 10 s'],Venom:['singularity','Singularidad II','Daño creciente directo al casco · 35 s'],Lightning:['afterburner','Postcombustión','Empuje durante 5 s']};
function abilityInfoRC104(info,btn,available,id,skill,now){
 const row=available.find(x=>x[0]===id);if(!info||!row)return;
 info.textContent='';
 if(id==='singularity-ii'){const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('width','22');s.setAttribute('height','22');s.style.cssText='vertical-align:middle;margin-right:6px';path.setAttribute('d','M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11a1 1 0 1 0 1 1');path.setAttribute('fill','none');path.setAttribute('stroke','#7fd8ff');path.setAttribute('stroke-width','2');path.setAttribute('stroke-linecap','round');s.append(path);info.append(s);}
 info.append(document.createTextNode(row[2]||''));
 const left=Math.ceil(((skill?.readyAt||0)-now)/1000);
 if(skill?.until>now)btn.textContent='Activa · '+Math.ceil((skill.until-now)/1000)+' s';
 else if(left>0)btn.textContent='Recarga · '+left+' s';
 else btn.textContent='Activar';
}
function hangarAbilities207(ship,design){return [...(Object.hasOwn(hangarShipSkills207,ship)?hangarShipSkills207[ship]:[]),...(Object.hasOwn(hangarDesignSkills207,design)?[hangarDesignSkills207[design]]:[])];}
function hangarGallery207(){
 const visual=window.ggShopVisual,ownedShips=new Set(['phoenix',state.hangar.ship,...state.items.filter(i=>i.category==='ships').map(i=>i.code)]),ownedDesigns=new Set(state.items.filter(i=>i.category==='ship-designs').map(i=>i.code));
 const ships=cat.ships.filter(s=>ownedShips.has(s.id)),designs=(cat.designs||[]).filter(d=>ownedDesigns.has(d.id)&&ownedShips.has(d.ship));
 let shipId=state.hangar.ship,designId=state.hangar.design||null,filter='all';
 const wrap=el('section',null,'gg-hangar-gallery207'),left=el('section',null,'gg-hg-left207'),right=el('section',null,'gg-hg-right207'),tools=el('div',null,'gg-hg-tools207'),grid=el('div',null,'gg-hg-grid207'),detail=el('div',null,'gg-hg-detail207'),search=el('input');
 search.type='search';search.placeholder='Buscar nave o diseño…';search.setAttribute('aria-label','Buscar nave o diseño');
 const filterButtons=new Map();for(const [id,label] of [['all','TODAS'],['ships','NAVES'],['designs','DISEÑOS']]){const b=button(label,()=>{filter=id;drawGrid();});filterButtons.set(id,b);tools.append(b);}
 left.append(el('h3','MI FLOTA'),tools,search,grid);right.append(detail);wrap.append(left,right);body.replaceChildren(el('h2','Hangar'),wrap);
 function active(s,d){return state.hangar.ship===s&&(state.hangar.design||null)===(d||null);}
 function choose(s,d){if(busy)return;shipId=s;designId=d||null;draw();}
 function drawGrid(){for(const [k,b] of filterButtons)b.setAttribute('aria-pressed',String(k===filter));grid.replaceChildren();const q=search.value.trim().toLowerCase();for(const ship of ships){const variants=[{id:null,name:ship.name},...designs.filter(d=>d.ship===ship.id)];for(const d of variants){if(filter==='ships'&&d.id||filter==='designs'&&!d.id)continue;const name=d.name||d.id;if(!((name+' '+ship.name+' '+(d.id||'')).toLowerCase().includes(q)))continue;const b=button('',()=>choose(ship.id,d.id));b.className='gg-hg-card207';b.setAttribute('aria-pressed',String(shipId===ship.id&&designId===d.id));b.title=name;b.append(visual.art(d.id?'designs':'ships',d.id?d:ship),el('strong',name),el('small',active(ship.id,d.id)?'ACTIVA':d.id?'DISEÑO':'NAVE'));grid.append(b);}}if(!grid.children.length)grid.append(el('p','No hay resultados.'));}
 async function activate(manage=false){
  if(busy)return;
  if(active(shipId,designId)){if(manage){body.replaceChildren();hangar();}return;}
  const ship=ships.find(x=>x.id===shipId);if(!ship)return;
  const fitted=fitShip179(state.hangar.configs,ship,state.items);
  if(fitted.removed&&!confirm('Se liberarán '+fitted.removed+' asignaciones de equipo incompatibles de las dos configuraciones. Los objetos quedarán en el inventario. ¿Activar nave?'))return;
  busy=true;wrap.inert=true;status.textContent='Activando nave…';let saved=false;
  try{await api('equip',{ship:shipId,configs:fitted.configs,active:state.hangar.active,design:designId});saved=true;window.dispatchEvent(new Event('gg13:loadout'));await refresh();hangarFleet=await api('drones');status.textContent=balance();}
  catch(e){status.textContent=(saved?'Guardado, falta actualizar. Reabre Hangar: ':'No se confirmó la activación: ')+e.message;}
  finally{busy=false;wrap.inert=false;if(saved&&active(shipId,designId)&&manage){body.replaceChildren();hangar();}else draw();}
 }
 function drawDetail(){detail.replaceChildren();const ship=ships.find(s=>s.id===shipId);if(!ship)return;const variants=designs.filter(d=>d.ship===shipId),design=variants.find(d=>d.id===designId);if(!design)designId=null;
  const quick=el('select');quick.setAttribute('aria-label','Cambiar diseño de '+ship.name);for(const d of [{id:'',name:ship.name+' · Original'},...variants]){const opt=el('option',d.name||d.id);opt.value=d.id;quick.append(opt);}quick.value=designId||'';quick.onchange=()=>choose(shipId,quick.value||null);
  const portrait=el('div',null,'gg-hg-portrait207');portrait.append(visual.art(design?'designs':'ships',design||ship));
  const statList=el('dl',null,'gg-hg-stats207');for(const [label,value] of [['Puntos de vida',fmt(ship.hp)],['Velocidad',fmt(ship.speed)],['Láseres',fmt(ship.lasers)],['Generadores',fmt(ship.generators)],['Extras',fmt(ship.extras)],['Carga',fmt(ship.cargo)]])statList.append(el('dt',label),el('dd',value));
  const abilities=el('section',null,'gg-hg-abilities207');abilities.append(el('h3','HABILIDADES Y BONIFICACIONES'));const skills=hangarAbilities207(shipId,designId),bonuses=visual.stats({bonus:{...(ship.bonus||{}),...(design?.bonus||{})}});for(const [,name,desc] of skills){const line=el('div');line.append(el('strong',name),el('small',desc));abilities.append(line);}for(const [label,value] of bonuses){const line=el('div');line.append(el('strong',label),el('small',value));abilities.append(line);}if(!skills.length&&!bonuses.length)abilities.append(el('small','Sin habilidad especial ni bonificación de diseño.'));
  const actions=el('div',null,'gg-hg-actions207'),isActive=active(shipId,designId),activateButton=button(isActive?'ACTIVA':'ACTIVAR',()=>activate(false));activateButton.disabled=isActive;actions.append(activateButton,button('GESTIONAR',()=>activate(true)));
  detail.append(quick,portrait,statList,abilities,actions);
 }
 function draw(){drawGrid();drawDetail();}search.oninput=drawGrid;draw();
}
async function sellCloak(i){
 if(busy)return;
 const cpu=cat.cpus.find(p=>p.id===i.code);
 const refund=Math.floor(cpu.price*i.cloakUses/(2*cpu.uses));
 if(!confirm('¿Vender '+i.code+' con '+i.cloakUses+' cargas por '+fmt(refund)+' Uridium?'))return;
 busy=true;
 try{
  const result=await api('flight/cloak-sale',{instanceId:i.instanceId,expectedUses:i.cloakUses});
  window.dispatchEvent(new Event('gg13:loadout'));
  await refresh();
  render();
  status.textContent='CPU vendida por '+fmt(result.refund)+' Uridium.';
 }catch(e){status.textContent=e.message;}
 finally{busy=false;}
}
function hangar(){const visual=window.ggShopVisual;let draft=JSON.parse(JSON.stringify(state.hangar));let tab=draft.active, destination='ship',petTab=false,droneTab=false;let fleet=hangarFleet;const drones=state.items.filter(i=>i.category==='drones');function normalize(){draft.configs=draft.configs.map(c=>Array.isArray(c)?{ship:c,drones:[]}:c);for(const c of draft.configs)for(const d of drones)if(!c.drones.some(v=>v.id===d.instanceId))c.drones.push({id:d.instanceId,items:[]});}normalize();const layout=el('div',null,'gg13-hangar'),left=el('section'),middle=el('section'),right=el('section');layout.append(left,middle,right);body.append(button('← VOLVER A MI FLOTA',()=>{if(!busy)hangarGallery207();}),layout);left.append(el('h3','Naves disponibles'));const select=el('select');for(const s of cat.ships.filter(s=>s.id==='phoenix'||state.items.some(i=>i.category==='ships'&&i.code===s.id))){const op=el('option',s.name);op.value=s.id;select.append(op);}select.value=draft.ship;const designSelect=el('select');function designs(){designSelect.replaceChildren();const base=el('option','Sin diseño');base.value='';designSelect.append(base);for(const d of (cat.designs||[]).filter(d=>d.ship===draft.ship&&state.items.some(i=>i.category==='ship-designs'&&i.code===d.id))){const o=el('option',d.name||d.id);o.value=d.id;designSelect.append(o);}designSelect.value=draft.design||'';if(!designSelect.value)draft.design=null;}designSelect.onchange=()=>{if(busy)return;draft.design=designSelect.value||null;saveLoadout();};select.onchange=()=>{if(busy)return;const next=cat.ships.find(s=>s.id===select.value);if(!next||next.id===draft.ship){select.value=draft.ship;return;}const fit=fitShip179(draft.configs,next,state.items);if(fit.removed&&!confirm('La nave '+next.name+' tiene otros límites. '+fit.removed+' asignaciones de equipo de las dos configuraciones quedarán libres en el inventario. No se perderán objetos. ¿Cambiar de nave?')){select.value=draft.ship;return;}draft.ship=next.id;draft.configs=fit.configs;draft.design=null;designs();saveLoadout();};designs();const preview=el('div',null,'gg-hangar-preview');left.append(select,el('h3','Diseño'),designSelect,preview);const ranks=el('details',null,'gg-hangar-ranks');ranks.append(el('summary','RANGOS'),window.ggRankVisual.list(window.gg15Pilot?.()?.rank));left.append(ranks);const saving=el('p','Guardado automático activo','gg-hangar-save');saving.setAttribute('role','status');left.append(saving);const petLeft=el('section',null,'gg-pet-hangar-left');petLeft.hidden=true;left.append(petLeft);
async function saveLoadout(){if(busy)return;busy=true;layout.inert=true;saving.textContent='Guardando…';let saved=false;try{await api('equip',{ship:draft.ship,configs:draft.configs,active:draft.active,design:draft.design||null});saved=true;window.dispatchEvent(new Event('gg13:loadout'));await refresh();saving.textContent='Cambios guardados';status.textContent=balance();}catch(e){if(!saved){try{await refresh();draft=JSON.parse(JSON.stringify(state.hangar));normalize();}catch{draft=JSON.parse(JSON.stringify(state.hangar));normalize();}}saving.textContent=(saved?'Guardado; no se pudo refrescar':'No se pudo confirmar el guardado')+': '+(e.message||'Error de conexión');status.textContent=e.message;}finally{busy=false;layout.inert=false;select.value=draft.ship;designs();draw();}}
async function saveDroneDesign(droneId,designId){if(busy)return;busy=true;layout.inert=true;saving.textContent='Guardando diseño…';try{fleet=await api('drones/design',{droneId,designId,config:tab});hangarFleet=fleet;window.dispatchEvent(new Event('gg13:loadout'));saving.textContent='Diseño guardado';}catch(e){try{fleet=await api('drones');hangarFleet=fleet;}catch{}saving.textContent='No se pudo confirmar el diseño';status.textContent=e.message;}finally{busy=false;layout.inert=false;draw();}}

const items=state.items.filter(i=>['lasers','engines','shields','launchers','cpus','robots'].includes(i.category));
const all=c=>[c.ship,...c.drones.map(d=>d.items)];
const reservedForPet=id=>['laser','generator'].some(k=>state.petEquipment?.[k]?.includes(id));
const availableItem=i=>!reservedForPet(i.instanceId)&&!all(draft.configs[tab]).some(a=>a.includes(i.instanceId));
const itemData=i=>({...cat[i.category]?.find?.(p=>p.id===i.code),id:i.code});
const petSlotRequests=new Map();function petSlotRequest(type,slot){const key=type+':'+slot;if(!petSlotRequests.has(key))petSlotRequests.set(key,crypto.randomUUID());return petSlotRequests.get(key);}function clearPetSlotRequest(type,slot){petSlotRequests.delete(type+':'+slot);}let filter='',query='',droneFilter='',droneQuery='',shipMass=false,petMass=false;
function modeButtons(mass,onChange){const controls=el('div',null,'gg-equip-mode');for(const [value,label] of [[false,'MANUAL'],[true,'MASIVA']]){const b=button(label,()=>onChange(value));b.setAttribute('aria-pressed',String(mass===value));controls.append(b);}return controls;}
const categoryText=k=>labels[k]||k;
function equipmentTile(i,fn,action){const p=itemData(i),b=button('',fn);b.className='gg-hangar-item';b.style.setProperty('--item-color',visual.itemColor(i.category,p));b.title=i.code+' · Nivel '+i.level+' · '+visual.describe(i.category,p)+' · '+action;if(i.cloakUses!=null)b.title=i.code+' · Cargas disponibles: '+i.cloakUses+' / '+p.uses+' · '+action;b.setAttribute('aria-label',b.title);b.append(visual.art(i.category,p),el('strong',i.code),el('small',i.cloakUses==null?'Nv. '+i.level:i.cloakUses+' / '+p.uses,'gg-slot-level'));return b;}
function current(){return destination==='ship'?draft.configs[tab].ship:draft.configs[tab].drones.find(d=>d.id===destination).items;}
function move(id,mass=false){const i=items.find(i=>i.instanceId===id);if(busy||!i)return;if(reservedForPet(id)){status.textContent='Retira primero el equipo del P.E.T.';return;}const dest=current(),ship=cat.ships.find(s=>s.id===draft.ship);if(dest.includes(id))return;
if(mass&&destination==='ship'&&['lasers','shields','engines'].includes(i.category)){
 const laser=i.category==='lasers',used=dest.map(x=>items.find(y=>y.instanceId===x)).filter(x=>x&&(laser?x.category==='lasers':['shields','engines'].includes(x.category))).length;
 const free=Math.max(0,(laser?ship.lasers:ship.generators)-used);
 const copies=items.filter(x=>x.category===i.category&&x.code===i.code&&availableItem(x)).sort((a,b)=>b.level-a.level||a.instanceId.localeCompare(b.instanceId)).slice(0,free);
 if(!copies.length){status.textContent='No hay ranuras libres ni unidades disponibles';return;}
 dest.push(...copies.map(x=>x.instanceId));saveLoadout();return;
}
if(destination!=='ship'){const d=drones.find(x=>x.instanceId===destination);if(['engines','launchers','cpus','robots'].includes(i.category)||dest.length>=cat.drones[d.code].slots){status.textContent='Equipo incompatible o VANT lleno';return;}}
else if(i.category==='launchers'){if(dest.some(x=>items.find(y=>y.instanceId===x)?.category==='launchers')){status.textContent='Solo un lanzamisiles por configuración; retira el actual primero';return;}}
else if(['cpus','robots'].includes(i.category)){const mounted=dest.map(x=>items.find(y=>y.instanceId===x)).filter(Boolean);const extras=mounted.filter(x=>['cpus','robots'].includes(x.category));const slotBonus=mounted.reduce((n,x)=>n+(cat.cpus.find(y=>y.id===x.code)?.slots||0),0);const added=cat.cpus.find(y=>y.id===i.code)?.slots||0;if((i.category!=='cpus'&&extras.some(x=>x.category===i.category))||extras.some(x=>x.code===i.code)||(slotBonus&&added)||extras.length+1>ship.extras+slotBonus+added){status.textContent='Extra incompatible o espacios llenos';return;}}
else{const n=dest.filter(x=>{const k=items.find(y=>y.instanceId===x)?.category;return !['launchers','cpus','robots'].includes(k)&&(k==='lasers')===(i.category==='lasers');}).length;if(n>=(i.category==='lasers'?ship.lasers:ship.generators)){status.textContent='Espacios de nave llenos';return;}}
for(const a of all(draft.configs[tab])){const pos=a.indexOf(id);if(pos>=0)a.splice(pos,1);}dest.push(id);saveLoadout();}
function draw(){layout.classList.toggle('gg-pet-hangar',petTab);layout.classList.toggle('gg-vant-hangar',droneTab);petLeft.hidden=!petTab;for(const child of left.children)if(child!==petLeft)child.hidden=petTab;const ship=cat.ships.find(s=>s.id===draft.ship);preview.replaceChildren(el('strong',ship.name),visual.art(draft.design?'designs':'ships',draft.design?{id:draft.design,ship:ship.id}:ship));const info=el('dl',null,'gg-shop-stats');for(const [label,value] of visual.stats(ship))info.append(el('dt',label),el('dd',value));preview.append(info);middle.replaceChildren(el('h3','Equipamiento'));const tabs=el('div',null,'gg-hangar-tabs');middle.append(tabs);for(let t=0;t<2;t++){const b=button('Configuración '+(t+1),()=>{if(busy)return;tab=t;draw();});b.setAttribute('aria-pressed',String(tab===t));tabs.append(b);}const nav=el('div',null,'gg-hangar-tabs');for(const [key,label] of [['ship','NAVE'],['drone','VANTS'],['pet','P.E.T.']]){const b=button(label,()=>{if(busy)return;petTab=key==='pet';droneTab=key==='drone';if(key==='ship')destination='ship';if(key==='drone')destination='ship';draw();});b.setAttribute('aria-pressed',String(key===(petTab?'pet':droneTab?'drone':'ship')));nav.append(b);}middle.append(nav);if(petTab){
 for(const b of tabs.querySelectorAll('button')){b.disabled=true;b.title='Equipamiento P.E.T. independiente de la configuración de nave';}
 const pet=state.items.find(i=>i.category==='pet'),ownedGear=state.items.filter(i=>i.category==='petGear'||i.category==='pet-gear');petLeft.replaceChildren(el('h3','P.E.T. · UNIDAD DE APOYO'));right.replaceChildren(el('h3','INVENTARIO P.E.T.'));
 const identity=el('div',null,'gg-pet-hangar-identity');petLeft.append(identity);
 if(pet){
  const portrait=el('div',null,'gg-hangar-preview');const art=visual.art('pet',{id:pet.code}),title=el('strong','P.E.T. 10');
  portrait.append(art,title);portrait.classList.add('gg-pet-portrait-large');identity.append(portrait);
  const fuel=state.ammo.find(a=>a.code==='pet-fuel')?.quantity||0,usage=el('div',null,'gg-hangar-usage');
  usage.append(el('span','Combustible disponible: '+fmt(fuel)),el('span','Módulos adquiridos: '+fmt(ownedGear.length)));identity.append(usage);
  const progression=el('details',null,'gg-pet-hangar-progression'),content=el('div',null,'gg13-grid');progression.append(el('summary','PROGRESIÓN Y MEJORAS'),content);petLeft.append(progression);
  let loading=false;
  function showProgression(p){
   if(!progression.isConnected)return;
   const stage=Math.max(1,Math.min(15,Math.trunc(p.level)||1));
   const sprite=el('img',null,'gg-item-art');
   sprite.alt='P.E.T. nivel '+p.level;
   sprite.onload=()=>{if(portrait.firstElementChild!==title)portrait.firstElementChild.replaceWith(sprite);};
   sprite.src='/assets/pet-evolution/'+stage+'.png';
   title.textContent='P.E.T. 10 · Nivel '+p.level;
   content.replaceChildren();
   const info=el('section',null,'gg13-tile'),meter=el('progress');
   meter.max=p.nextExperience===null?1:Math.max(1,p.nextExperience-p.levelStartExperience);meter.value=p.nextExperience===null?1:Math.max(0,p.experience-p.levelStartExperience);
   meter.setAttribute('aria-label','Experiencia del P.E.T.');
   info.append(el('h3','Nivel '+p.level+' / 20'),el('p',fmt(p.experience)+' EXP'+(p.nextExperience?' / '+fmt(p.nextExperience):' · Nivel máximo')),meter,
    el('p','Vida máxima por nivel: '+fmt(p.maxHp)+' PV'),el('p','Daño +'+p.damageBonus+' % · Escudo +'+p.shieldBonus+' %'),
    el('p',p.nextExperience===null?'Nivel máximo alcanzado':'Faltan '+fmt(Math.max(0,p.nextExperience-p.experience))+' EXP para el siguiente nivel'),el('p',p.xpSharePercent?'EXP compartida de NPC: '+p.xpSharePercent+' %':'EXP compartida: pendiente de configurar'),el('p','Nivel de equipo permitido: '+p.equipmentTier),el('p','Coste de reparación de referencia: '+fmt(p.repair)+' U'));
   const hull=el('section',null,'gg13-tile'),hullQuote=p.nextHull;
   hull.append(el('h3','MEJORA DE VIDA'));
   if(p.hullPurchasesEnabled){
    hull.append(el('p','Nivel de vida adquirido: '+p.paidHullTier+' / '+p.level));
    if(hullQuote){
     const requestId=crypto.randomUUID();
     hull.append(el('strong',fmt(hullQuote.maxHp)+' PV máximos'),el('p','+'+fmt(hullQuote.addedHp)+' PV · '+fmt(hullQuote.price)+' U'));
     const upgrade=button('MEJORAR VIDA',async()=>{
      if(busy||loading||!confirm('¿Mejorar vida máxima a '+fmt(hullQuote.maxHp)+' PV por '+fmt(hullQuote.price)+' uridium?'))return;
      busy=true;loading=true;upgrade.disabled=true;
      try{await api('pet/hull',{tier:hullQuote.tier,requestId});await refresh();status.textContent=balance();await readProgression();await readPetEquipment();}
      catch(e){status.textContent=e.message;}
      finally{busy=false;loading=false;if(upgrade.isConnected)upgrade.disabled=Number(p.uridium)<hullQuote.price;}
     });
     upgrade.disabled=Number(p.uridium)<hullQuote.price;hull.append(upgrade);
    }else hull.append(el('small',p.level===20?'Vida máxima alcanzada':'Sube de nivel para desbloquear otra mejora'));
   }else hull.append(el('p','Precio de referencia del nivel: '+fmt(p.hpUpgrade)+' U'),el('small','Compra pendiente de activación'));
   content.append(info,hull);
   for(const [type,label] of [['laser','Láseres'],['generator','Generadores'],['gear','Módulos'],['protocol','Protocolos']]){
    const tile=el('section',null,'gg13-tile'),q=p.nextSlots?.[type];
    tile.append(el('h3',label),el('strong',p.slots[type]+' / '+p.limits[type]+' ranuras'),el('small',q?'Siguiente ranura: '+fmt(q.price)+' U':p.level===20?'Límite alcanzado':'Más ranuras al subir de nivel'));
    if(q&&!p.purchasesEnabled)tile.append(el('small','Compra pendiente de activación'));
    if(q&&p.purchasesEnabled){
     const requestId=petSlotRequest(type,q.slot);
     const b=button('COMPRAR RANURA '+q.slot,async()=>{
      if(busy||loading||!confirm('¿Comprar por '+fmt(q.price)+' uridium?'))return;
      busy=true;loading=true;b.disabled=true;
      try{await api('pet/slots',{type,requestId,expectedSlot:q.slot});clearPetSlotRequest(type,q.slot);await refresh();status.textContent=balance();await readProgression();await readPetEquipment();}
      catch(e){status.textContent=e.message;}
      finally{busy=false;loading=false;if(b.isConnected)b.disabled=false;}
     });b.disabled=Number(p.uridium)<q.price;tile.append(b);
    }
    content.append(tile);
   }
   if(!p.purchasesEnabled)content.append(el('p','Compra de ranuras pendiente de habilitación; la progresión se consulta desde el servidor.'));
  }
  async function readProgression(){try{showProgression(await api('pet/progression'));}catch(e){if(progression.isConnected)content.replaceChildren(el('p','Progresión no disponible: '+e.message),button('REINTENTAR',()=>readProgression()));}}
  content.append(el('p','Cargando progresión…'));readProgression();
  const loadout=el('div',null,'gg-pet-slot-sections');middle.append(loadout);
  let equipmentLoading=false,petFilter='',petSearch='',selectedId=null;
  async function readPetEquipment(){
   if(equipmentLoading||!loadout.isConnected)return;
   equipmentLoading=true;loadout.replaceChildren(el('p','Cargando equipamiento…'));right.replaceChildren(el('h3','INVENTARIO P.E.T.'),el('p','Actualizando inventario…'));
   try{
    const [p,d]=await Promise.all([api('pet/progression'),api('pet/equipment')]);
    if(!loadout.isConnected)return;
    const equipped={laser:[...d.equipment.laser],generator:[...d.equipment.generator],protocol:[...(d.equipment.protocol||[])],gear:[...(d.equipment.gear||[])]};
    const types=[['laser','lasers','LÁSERES',12],['generator','shields','GENERADORES',22],['gear','petGear','MÓDULOS',6],['protocol','petProtocol','PROTOCOLOS',12]];
    const findItem=id=>d.available.find(i=>i.instanceId===id);
    const isMounted=id=>Object.values(equipped).some(ids=>ids.includes(id));
    const canEdit=type=>d.enabled&&(['laser','generator','protocol'].includes(type)||type==='gear'&&d.gearEnabled);
    async function changeEquipment(type,id,remove=false,mass=false){
     if(busy||!canEdit(type))return;
     const item=findItem(id),category=type==='laser'?'lasers':type==='generator'?'shields':type==='protocol'?'petProtocol':'petGear';
     if(!item||item.category!==category){status.textContent='Equipo incompatible';return;}
     const next={laser:[...equipped.laser],generator:[...equipped.generator],protocol:[...equipped.protocol],gear:[...equipped.gear]};
     if(remove)next[type]=next[type].filter(x=>mass?findItem(x)?.code!==item.code:x!==id);
     else{if(isMounted(id)||next[type].length>=p.slots[type]){status.textContent='No hay ranuras disponibles';return;}
      const copies=mass&&type!=='gear'?d.available.filter(x=>x.category===category&&x.code===item.code&&!isMounted(x.instanceId)).sort((a,b)=>b.level-a.level||a.instanceId.localeCompare(b.instanceId)).slice(0,p.slots[type]-next[type].length):[item];
      next[type].push(...copies.map(x=>x.instanceId));}
     busy=true;layout.inert=true;
     try{await api('pet/equipment',{equipment:next});selectedId=null;await refresh();status.textContent='Equipo P.E.T. guardado';}
     catch(e){status.textContent=e.message;}
     finally{busy=false;layout.inert=false;await readPetEquipment();}
    }
    async function buy(type,q,requestId){
     if(busy||!p.purchasesEnabled||!q||Number(p.uridium)<q.price||!confirm('¿Desbloquear ranura '+q.slot+' por '+fmt(q.price)+' U?'))return;
     busy=true;layout.inert=true;
     try{await api('pet/slots',{type,requestId,expectedSlot:q.slot});clearPetSlotRequest(type,q.slot);await refresh();status.textContent=balance();await readProgression();}
     catch(e){status.textContent=e.message;}
     finally{busy=false;layout.inert=false;await readPetEquipment();}
    }
    function drawEquipment(){
     if(!loadout.isConnected)return;
     loadout.replaceChildren();
     for(const [type,category,label,max] of types){
      const frame=el('section',null,'gg-slot-section'),heading=el('h3',label),grid=el('div',null,'gg-pet-slot-grid');
      const editable=canEdit(type),ids=equipped[type],purchased=p.slots[type],limit=p.limits[type],quote=p.nextSlots?.[type];
      heading.append(el('span',editable?ids.length+' / '+purchased+' · máx. '+max:purchased+' / '+max+' ranuras'));
      frame.append(heading,grid);
      for(let j=0;j<max;j++){
       const item=j<ids.length?findItem(ids[j]):null;
       let slot;
       if(item){slot=equipmentTile(item,()=>changeEquipment(type,item.instanceId,true,petMass),petMass?'Retirar todas las copias del mismo código':'Retirar');slot.disabled=!canEdit(type);}
       else if(j<purchased){slot=button('+',()=>{if(selectedId)changeEquipment(type,selectedId,false,petMass);else{petFilter=category;drawEquipment();}});slot.className='gg-pet-slot gg-pet-slot-free';slot.title=editable?'Ranura libre · selecciona o arrastra equipo':'Equipamiento aún no integrado';slot.setAttribute('aria-label',label+' · ranura '+(j+1)+' libre');slot.disabled=!canEdit(type);slot.ondragover=e=>{if(canEdit(type))e.preventDefault();};slot.ondrop=e=>{e.preventDefault();changeEquipment(type,e.dataTransfer.getData('text/plain'),false,petMass);};}
       else{const purchasable=j===purchased&&j<limit&&quote,requestId=purchasable?petSlotRequest(type,quote.slot):null;slot=button('',()=>buy(type,quote,requestId));slot.className='gg-pet-slot gg-pet-slot-locked';slot.append(el('span',null,'gg-pet-lock'));slot.title=purchasable?'Desbloquear por '+fmt(quote.price)+' U':j<limit?'Compra las ranuras anteriores':'Bloqueada por nivel';slot.setAttribute('aria-label',slot.title);slot.disabled=!purchasable||!p.purchasesEnabled||Number(p.uridium)<quote.price;if(purchasable){slot.classList.add('gg-pet-slot-purchasable');slot.append(el('small',fmt(quote.price)+' U'));}}
       grid.append(slot);
      }
      if(type==='gear'&&!d.gearEnabled)frame.append(el('small','Asignación de módulos en pruebas.'));
      loadout.append(frame);
     }
     loadout.append(el('p','Daño base: '+fmt(d.stats.damage)+' · Escudo: '+fmt(d.stats.shield),'gg-pet-hangar-statline'));
     if(!d.enabled)loadout.append(el('small','Equipamiento en vista previa. Guardado desactivado.'));
     right.replaceChildren(el('h3','INVENTARIO P.E.T.'));
     const search=el('input'),filter=el('select'),bag=el('div',null,'gg-pet-inventory-grid');
     search.type='search';search.placeholder='Buscar equipo…';search.value=petSearch;
     for(const [k,label] of [['','Todo'],['lasers','Láseres'],['shields','Generadores'],['petGear','Módulos'],['petProtocol','Protocolos']]){const o=el('option',label);o.value=k;filter.append(o);}filter.value=petFilter;
     const inventory=d.available.filter(i=>!isMounted(i.instanceId));
     function drawBag(){bag.replaceChildren();for(const item of inventory.filter(i=>(!petFilter||i.category===petFilter)&&i.code.toLowerCase().includes(petSearch.toLowerCase()))){
      const tile=equipmentTile(item,()=>{const type={lasers:'laser',shields:'generator',petGear:'gear',petProtocol:'protocol'}[item.category];if(type)changeEquipment(type,item.instanceId,false,petMass);},petMass?'Equipar todas las copias compatibles':'Equipar');
      tile.disabled=!canEdit({lasers:'laser',shields:'generator',petGear:'gear',petProtocol:'protocol'}[item.category]);tile.draggable=!tile.disabled;tile.ondragstart=e=>e.dataTransfer.setData('text/plain',item.instanceId);bag.append(tile);
     }if(!bag.children.length)bag.append(el('p','Sin equipos disponibles'));}
     search.oninput=()=>{petSearch=search.value;drawBag();};filter.onchange=()=>{petFilter=filter.value;drawBag();};
     right.append(modeButtons(petMass,v=>{petMass=v;drawEquipment();}),el('small',petMass?'Clic: equipa copias del mismo código hasta llenar ranuras o retira todas las copias equipadas.':'Clic en inventario: equipa una unidad en ranura libre. Clic en equipo montado: retira.'),search,filter,bag,button('COMPRA RÁPIDA',()=>open('Tienda')),button('ACTUALIZAR',()=>readPetEquipment()));drawBag();
    }
    drawEquipment();
   }catch(e){if(loadout.isConnected)loadout.replaceChildren(el('p',e.message),button('REINTENTAR',readPetEquipment));}
   finally{equipmentLoading=false;}
  }
  readPetEquipment();

 }else identity.append(el('p','Adquiere un P.E.T. en la tienda para consultar su combustible y módulos.'));
 if(!pet)right.append(el('p','Adquiere el P.E.T. para equiparlo.'),button('Abrir tienda',()=>open('Tienda')));return;
}if(droneTab){drawDroneRows();return;}const mounted=current().map(id=>items.find(i=>i.instanceId===id)).filter(Boolean);const usage=el('div',null,'gg-hangar-usage');if(destination==='ship'){const extras=mounted.filter(i=>['cpus','robots'].includes(i.category));const extraLimit=ship.extras+extras.reduce((n,i)=>n+(cat.cpus.find(p=>p.id===i.code)?.slots||0),0);for(const [label,n,max] of [['Láseres',mounted.filter(i=>i.category==='lasers').length,ship.lasers],['Generadores',mounted.filter(i=>['shields','engines'].includes(i.category)).length,ship.generators],['Lanzamisiles',mounted.filter(i=>i.category==='launchers').length,1],['Extras',extras.length,extraLimit]])usage.append(el('span',label+' '+n+' / '+max));}else{const d=drones.find(i=>i.instanceId===destination);usage.append(el('span','Ranuras VANT '+mounted.length+' / '+cat.drones[d.code].slots));}middle.append(usage);const targets=el('div',null,'gg-hangar-targets');targets.append(el('small',ship.name));middle.append(targets);function group(label,categoryList,capacity){const panel=el('section',null,'gg-slot-section'),heading=el('h3',label),list=mounted.filter(i=>categoryList.includes(i.category)),count=el('span',list.length+' / '+capacity);heading.append(count);const close=button('×',()=>modal.close());close.setAttribute('aria-label','Cerrar Grupo');heading.append(close);
   panel.append(heading);const slots=el('div',null,'gg-slot-grid gg-hangar-equipped');slots.ondragover=e=>e.preventDefault();slots.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain'),i=items.find(x=>x.instanceId===id);if(i&&categoryList.includes(i.category))move(id,shipMass);else status.textContent='Equipo incompatible con esta sección';};for(const i of list)slots.append(equipmentTile(i,()=>{if(busy)return;const a=current();a.splice(a.indexOf(i.instanceId),1);saveLoadout();},'Retirar'));for(let n=list.length;n<capacity;n++){const empty=el('span','+','gg-empty-slot');empty.title='Ranura libre';slots.append(empty);}panel.append(slots);middle.append(panel);}
if(destination==='ship'){const bonus=mounted.reduce((n,i)=>n+(cat.cpus.find(x=>x.id===i.code)?.slots||0),0);group('LÁSERES',['lasers'],ship.lasers);group('LANZAMISILES',['launchers'],1);group('GENERADORES',['shields','engines'],ship.generators);group('EXTRAS',['cpus','robots'],ship.extras+bonus);}else{const d=drones.find(i=>i.instanceId===destination);group('EQUIPO VANT',['lasers','shields'],cat.drones[d.code].slots);}middle.append(el('p','Clic para retirar o equipa desde el inventario. Cada configuración usa el inventario completo de forma independiente. El equipo del P.E.T. sigue reservado.'));right.replaceChildren(el('h3','INVENTARIO'));const search=el('input');search.type='search';search.placeholder='Buscar equipo…';search.value=query;search.setAttribute('aria-label','Buscar equipo disponible');const selectFilter=el('select');for(const k of ['', 'lasers','shields','engines','launchers','cpus','robots']){const op=el('option',k?categoryText(k):'Todas las categorías');op.value=k;selectFilter.append(op);}selectFilter.value=filter;const bag=el('div',null,'gg-slot-grid gg-hangar-bag');function drawBag(){bag.replaceChildren();for(const i of items.filter(i=>availableItem(i)&&(destination==='ship'||!['engines','launchers','cpus','robots'].includes(i.category))&&(!filter||i.category===filter)&&i.code.toLowerCase().includes(query.toLowerCase()))){const b=equipmentTile(i,()=>move(i.instanceId,shipMass),shipMass?'Equipar todas las copias compatibles':'Equipar');b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',i.instanceId);if(i.cloakUses!=null){const card=el('div');card.append(b,button('Vender',()=>sellCloak(i)));bag.append(card);}else bag.append(b);}if(!bag.children.length)bag.append(el('p','Sin equipos disponibles'));}search.oninput=()=>{query=search.value;drawBag();};selectFilter.onchange=()=>{filter=selectFilter.value;drawBag();};right.append(modeButtons(shipMass,v=>{shipMass=v;draw();}),el('small',shipMass?'Clic: carga copias del mismo código hasta llenar ranuras.':'Clic: equipa una unidad.'),search,selectFilter,bag,button('COMPRA RÁPIDA · TIENDA',()=>open('Tienda')));drawBag();}
function drawDroneRows(){
 middle.append(el('h3','VANT · '+drones.length+' / 10 adquiridos'));
 const list=el('div',null,'gg-vant-cards'),available=id=>!reservedForPet(id)&&!all(draft.configs[tab]).some(a=>a.includes(id));
 const designAvailable=id=>!(fleet.configurations?.[tab]||fleet.drones).some(d=>d.designId===id);
 const standard=drones.filter(d=>['iris','flax'].includes(d.code));
 const positions=[...Array.from({length:8},(_,i)=>({code:'iris',drone:standard[i]})),...['apis','zeus'].map(code=>({code,drone:drones.find(d=>d.code===code)}))];
 const targetLabel=el('strong','EQUIPAMIENTO AUTOMÁTICO · DE ARRIBA HACIA ABAJO','gg-vant-target208');
 function emptySlot(title){const cell=button('+',()=>{});cell.className='gg-vant-square gg-pet-slot-free';cell.title=title;cell.setAttribute('aria-label',title);return cell;}
 function lockedSlot(title){const cell=el('span',null,'gg-vant-square gg-vant-lock');cell.append(el('span',null,'gg-pet-lock'));cell.title=title;cell.setAttribute('aria-label',title);return cell;}
 function designTile(i,fn,action){const b=button('',fn);b.className='gg-hangar-item gg-vant-design-tile';b.style.setProperty('--item-color','#dbb85d');b.append(visual.art('droneDesigns',{id:i.code}),el('strong',i.code));b.title=i.code+' · '+action;b.setAttribute('aria-label',b.title);return b;}
 function dropOn(cell,fn){cell.ondragover=e=>{if(!busy)e.preventDefault();};cell.ondrop=e=>{e.preventDefault();if(!busy)fn(e.dataTransfer.getData('text/plain'));};}
 for(const [index,{code,drone:d}] of positions.entries()){
  const card=el('section',null,'gg-slot-section gg-vant-card'),head=el('h3',(index+1)+' · '+(d?.code||code).toUpperCase()),row=el('div',null,'gg-vant-card-row');
  card.append(head,row);list.append(card);
  const info=el('div',null,'gg-vant-portrait');
  if(!d){head.append(el('span','NO ADQUIRIDO'));info.append(visual.art('drones',{id:code}),el('strong',code.toUpperCase()));row.append(info,lockedSlot('No adquirido'),el('small','Adquiere este VANT para equiparlo.'),lockedSlot('Diseño bloqueado'));card.classList.add('gg-vant-locked');continue;}
  const meta=(fleet.configurations?.[tab]||fleet.drones).find(x=>x.instanceId===d.instanceId),load=draft.configs[tab].drones.find(x=>x.id===d.instanceId),cap=cat.drones[d.code].slots;
  head.append(el('span',load.items.length+' / '+cap));
  const design=fleet.designs.find(x=>x.instanceId===meta?.designId),droneArt=visual.art('drones',{id:d.code,rank:meta?.rank,design:design?.code});
  info.append(droneArt,el('strong',d.code.toUpperCase()),el('small','Nv. '+d.level));row.append(info);
  const slots=el('div',null,'gg-vant-equipment');
  for(let slot=0;slot<2;slot++){
   if(slot>=cap){slots.append(lockedSlot('No disponible'));continue;}
   const mountedId=load.items[slot]||'',mounted=items.find(i=>i.instanceId===mountedId);
   function setSlot(id){if(busy||id===mountedId)return;const item=items.find(i=>i.instanceId===id);if(id&&(!item||!['lasers','shields'].includes(item.category)||!available(id))){status.textContent='Equipo no disponible o incompatible';return;}if(mountedId)load.items.splice(slot,1,...(id?[id]:[]));else if(id)load.items.push(id);else return;saveLoadout();}
   const click=()=>{if(mountedId)setSlot('');else status.textContent='Haz clic en un equipo del inventario para llenar la primera ranura libre.';};
   const tile=mounted?equipmentTile(mounted,click,'Retirar o sustituir'):emptySlot('Ranura '+(slot+1)+' libre');if(!mounted)tile.onclick=click;dropOn(tile,setSlot);slots.append(tile);
  }
  row.append(slots);
  const stats=el('div',null,'gg-vant-statistics'),rank=meta?.rank||1;
  stats.append(el('strong','Rango '+rank+' / 6'),el('span','Bonus rango daño: +'+((rank-1)*2)+' %'),el('span','Bonus rango escudo: +'+((rank-1)*4)+' %'),el('span','Mejora: nivel '+d.level+' / 16'));row.append(stats);
  const designCell=el('div',null,'gg-vant-design-cell');
  function setDesign(id){if(busy||id===meta?.designId)return;if(id&&(!fleet.designs.some(i=>i.instanceId===id)||!designAvailable(id))){status.textContent='Diseño no disponible';return;}saveDroneDesign(d.instanceId,id||null);}
  const clickDesign=()=>{if(design)setDesign('');else status.textContent='Haz clic en un diseño del inventario para equiparlo automáticamente.';};
  const designButton=design?designTile(design,clickDesign,'Retirar o sustituir'):emptySlot('Ranura de diseño');if(!design)designButton.onclick=clickDesign;dropOn(designButton,setDesign);
  designCell.append(el('small','DISEÑO'),designButton,el('span',design?.code||'Sin diseño'),el('small','Daño +'+(['Havoc','Spartan'].includes(design?.code)?1:0)+' % · Escudo +'+(['Hercules','Spartan'].includes(design?.code)?1:0)+' % · Vida +'+(['Hercules','Spartan'].includes(design?.code)?1:0)+' %'));row.append(designCell);
 }
 middle.append(list);
 right.replaceChildren(el('h3','INVENTARIO VANT'),targetLabel);if(!drones.length)targetLabel.textContent='Sin VANT adquiridos';
 const search=el('input'),selectFilter=el('select'),bag=el('div',null,'gg-pet-inventory-grid gg-vant-inventory');
 search.type='search';search.placeholder='Buscar equipo…';search.value=droneQuery;
 for(const [key,label] of [['','Todo'],['lasers','Láseres'],['shields','Escudos'],['drone-designs','Diseños']]){const o=el('option',label);o.value=key;selectFilter.append(o);}selectFilter.value=droneFilter;
 function drawBag(){bag.replaceChildren();const inventory=[...items.filter(i=>['lasers','shields'].includes(i.category)&&available(i.instanceId)),...fleet.designs.filter(i=>designAvailable(i.instanceId)).map(i=>({...i,category:'drone-designs'}))];
  for(const i of inventory.filter(i=>(!droneFilter||i.category===droneFilter)&&i.code.toLowerCase().includes(droneQuery.toLowerCase()))){
   const choose=()=>{if(busy)return;if(!drones.length){status.textContent='No tienes VANT adquiridos';return;}
    if(i.category==='drone-designs'){if(!designAvailable(i.instanceId)){status.textContent='Diseño no disponible';return;}const target=positions.map(p=>p.drone).filter(Boolean).find(d=>!(fleet.configurations?.[tab]||fleet.drones).find(m=>m.instanceId===d.instanceId)?.designId);if(!target){status.textContent='Todos los VANT tienen diseño equipado';return;}saveDroneDesign(target.instanceId,i.instanceId);return;}
    if(!available(i.instanceId)){status.textContent='Equipo no disponible';return;}const target=positions.map(p=>p.drone).filter(Boolean).find(d=>{const load=draft.configs[tab].drones.find(v=>v.id===d.instanceId);return load&&load.items.length<cat.drones[d.code].slots;});if(!target){status.textContent='No quedan ranuras VANT libres';return;}draft.configs[tab].drones.find(v=>v.id===target.instanceId).items.push(i.instanceId);saveLoadout();};
   const tile=i.category==='drone-designs'?designTile(i,choose,'Equipar en el primer VANT sin diseño'):equipmentTile(i,choose,'Equipar en la primera ranura libre');tile.draggable=true;tile.ondragstart=e=>e.dataTransfer.setData('text/plain',i.instanceId);bag.append(tile);
  }if(!bag.children.length)bag.append(el('p','Sin equipos disponibles'));}
 search.oninput=()=>{droneQuery=search.value;drawBag();};selectFilter.onchange=()=>{droneFilter=selectFilter.value;drawBag();};
 right.append(search,selectFilter,bag,el('small','Clic en inventario: equipar automáticamente de arriba hacia abajo. Clic en equipo o diseño montado: retirar. Arrastra para elegir una ranura específica.'),button('COMPRA RÁPIDA',()=>open('Tienda')),button('FORMACIONES',()=>open('VANT')));drawBag();
}
draw();}
const rewardText=r=>Object.entries(r||{}).map(([code,n])=>fmt(code.endsWith('-seconds')?n/3600:n)+' '+({'booster-damage-seconds':'h booster daño','booster-experience-seconds':'h booster EXP','booster-honor-seconds':'h booster honor','premium-seconds':'h premium'}[code]||code)).join(' + ');
let ubaState=null;
window.addEventListener('gg129:arena',e=>{
 if(e.detail&&!e.detail.closed&&modal?.open&&mode==='UBA')modal.close();
});
window.addEventListener('gg127:ubaState',e=>{ubaState=e.detail;if(modal?.open&&mode==='UBA')drawUBALobby();});
function drawUBALobby(){const panel=document.getElementById('gg-uba-lobby');if(!panel)return;panel.replaceChildren();const m=ubaState?.match;
 const run=async(action,matchId,mode)=>{if(busy)return;busy=true;try{ubaState=await window.gg127UBA({action,matchId,mode});drawUBALobby();}catch(e){status.textContent=e.message;}finally{busy=false;}};
 const size=m?.teamSize||1,label=size+' vs '+size,team=m?.ownTeam??0;
 const roster=()=>{if(size>1&&m?.teams)for(const i of [team,1-team])panel.append(el('p',(i===team?'Tu equipo: ':'Rivales: ')+m.teams[i].map(p=>p.name).join(', ')));};
 const score=()=>[m?.score?.[team]||0,m?.score?.[1-team]||0].join(' : ');
 if(m&&['fight','between'].includes(m.phase)){panel.append(el('h3','UBA '+label),el('p','Ronda '+m.round+' | Marcador '+score()));roster();panel.append(button('ABANDONAR',()=>{if(confirm('Abandonar despues de comenzar cuenta como derrota para tu equipo. Continuar?'))run('leave');}));}
 else if(m&&['offer','countdown'].includes(m.phase)){panel.append(el('h3','UBA '+label+(size===1?' | Rival: '+m.opponent:'')),el('p','Ronda '+m.round+' | '+(m.phase==='offer'?'Aceptacion':'Cuenta atras')+' hasta '+new Date(m.until).toLocaleTimeString()),el('p','Aceptados: '+m.acceptedCount+' / '+m.totalPlayers));roster();if(m.phase==='offer'){const b=button('ACEPTAR COMBATE',()=>run('accept',m.id));b.disabled=m.accepted;panel.append(b);}panel.append(button('CANCELAR',()=>run('leave')));}
 else{if(m?.phase==='finished')panel.append(el('p',(m.winner==='you'?'Victoria':m.winner==='opponent'?'Derrota':'Empate')+(m.reason==='forfeit'?' por abandono':'')+' | Actualiza la clasificacion.'));else if(m?.phase==='preview-complete')panel.append(el('p','Prueba completada. Sin cambios de puntos.'));else if(m?.phase==='cancelled')panel.append(el('p','Oferta cancelada o vencida.'));
 if(ubaState?.queued){const n=ubaState.queuedMode||1;panel.append(el('h3','Buscando '+n+' vs '+n),el('p','Pilotos en cola: '+(ubaState.counts?.[n]||1)+' / '+(2*n)),button('SALIR DE LA COLA',()=>run('leave')));}
 else{panel.append(el('h3','Selecciona tu modo UBA'));const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';for(const n of [1,2,5,10]){const b=button(n+' vs '+n+'  |  '+(ubaState?.counts?.[n]||0)+'/'+(2*n),()=>run('join',null,n));grid.append(b);}panel.append(grid,el('p','Equipos automaticos. Todos deben aceptar. Sin fuego aliado. Mejor de tres rondas.'));}}
}
let invasionState=null,invDialog=null,invCanvas=null,invInfo=null,invAmmo=null,invLive=null;
window.addEventListener('gg136:invasionState',e=>{
 invLive=e.detail;if(!invLive){if(invDialog?.open)invDialog.close();return;}
 if(!invDialog){invDialog=el('dialog',null,'gg13');const main=el('main');invInfo=el('p');invCanvas=el('canvas');invCanvas.width=800;invCanvas.height=800;invCanvas.style.maxWidth='100%';invCanvas.style.maxHeight='60vh';
 const run=d=>window.gg136InvasionCommand(d).catch(err=>invInfo.textContent=err.message);
 invCanvas.addEventListener('pointerdown',ev=>{if(!invLive)return;const b=invCanvas.getBoundingClientRect(),x=(ev.clientX-b.left)/b.width*invLive.size,y=(ev.clientY-b.top)/b.height*invLive.size;const n=invLive.aliens.find(a=>Math.hypot(a.x-x,a.y-y)<180);if(n)run({action:'target',id:n.id});else run({action:'move',x,y});});
 invAmmo=el('select');for(const code of ['LCB-10','MCB-25','MCB-50','UCB-100','RSB-75']){const o=el('option',code);o.value=code;invAmmo.append(o);}invAmmo.addEventListener('change',()=>run({action:'ammo',code:invAmmo.value}));
 const attack=button('ATACAR / DETENER',()=>{const own=invLive?.players.find(p=>p.id===window.gg15Pilot?.()?.id);run({action:'attack',on:!own?.attack});});
 main.append(el('h2','Invasión · Combate cooperativo'),invInfo,invCanvas,invAmmo,attack,button('SALIR DEL EVENTO',()=>window.gg135Invasion({action:'leave'}).catch(err=>invInfo.textContent=err.message)),el('p','Clic en el mapa para moverte; clic sobre un alien para seleccionarlo.'));invDialog.append(main);invDialog.addEventListener('cancel',ev=>ev.preventDefault());document.body.append(invDialog);}
 if(!invDialog.open){invDialog.setAttribute('closedby','closerequest');invDialog.show();}
 const ctx=invCanvas.getContext('2d'),scale=invCanvas.width/invLive.size,me=window.gg15Pilot?.()?.id,own=invLive.players.find(p=>p.id===me);
 ctx.fillStyle='#050810';ctx.fillRect(0,0,800,800);
 for(const p of [...invLive.aliens,...invLive.players]){const x=p.x*scale,y=p.y*scale,isAlien=invLive.aliens.includes(p);ctx.fillStyle=isAlien?'#e87d64':p.id===me?'#66e9aa':'#78a9ef';ctx.beginPath();ctx.arc(x,y,isAlien?6:5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#4eda8b';ctx.fillRect(x-12,y-12,24*p.hp/p.maxHp,3);ctx.fillStyle='#4aa4ff';ctx.fillRect(x-12,y-8,p.maxShield?24*p.shield/p.maxShield:0,3);if(p.id===own?.target){ctx.strokeStyle='#e9c980';ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.stroke();}}
 if(own)invAmmo.value=own.ammo||'LCB-10';invInfo.textContent=invLive.map+' · '+invLive.phase+' · Oleada '+invLive.wave+' · '+invLive.aliens.length+' enemigos'+(own?' · '+fmt(Math.ceil(own.hp))+' PV · '+fmt(invLive.scores.find(r=>r.id===me)?.points||0)+' puntos':'');
});
window.addEventListener('gg135:invasion',e=>{invasionState=e.detail;if(modal?.open&&mode==='Invasión')drawInvasionLobby();});
function drawInvasionLobby(){const panel=document.getElementById('gg-invasion-lobby');if(!panel)return;panel.replaceChildren();const e=invasionState?.event;if(!e){panel.append(el('p','Portal cerrado. Espera la apertura del evento.'));return;}
 const run=async action=>{if(busy)return;busy=true;try{invasionState=await window.gg135Invasion({action});drawInvasionLobby();}catch(err){status.textContent=err.message;}finally{busy=false;}};
 panel.append(el('h3',e.map+' · '+e.participants+' pilotos'),el('p',e.phase==='entry'?'Inicio: '+new Date(e.entryUntil).toLocaleTimeString():'Portal abierto durante todo el evento'),button(invasionState.joined?'CANCELAR INSCRIPCIÓN':'INSCRIBIRME',()=>run(invasionState.joined?'leave':'join')));
}
async function iceMenu(){
 body.replaceChildren(el('h2','Meteorito de Hielo'),el('p','Cargando…'));
 try{const d=await api('ice');if(!modal?.open||mode!=='Hielo')return;
 body.replaceChildren(el('h2','Super Ice Meteoroid'),el('p',fmt(d.boss.hp)+' PV · '+fmt(d.boss.shield)+' escudo'),el('p','Cuenta atrás: 60 s · duración: 1 hora'),el('p','Un Icy cada 6 s, máximo 25. Cada Icy eliminado cura '+fmt(d.rules.heal)+' PV al jefe.'),el('h3','Bolsa compartida de recompensas'));
 body.append(rewardCards(Object.fromEntries(['credits','uridium','xp','honor'].map(k=>[k,d.reward[k]]))));
 body.append(el('p','15 cajas de 2.000 uridium, disponibles 5 minutos.'),el('p',d.enabled?(d.rewardsEnabled?'Combate y recompensas disponibles cuando se abre el evento.':'Combate de prueba. Recompensas deshabilitadas.'):'Evento en desarrollo. Combate y premios todavía deshabilitados.'));
 }catch(e){body.replaceChildren(el('p',e.message));}
}
async function hitacMenu(){
 body.replaceChildren(el('h2','Convoy Hitac'),el('p','Cargando…'));
 try{const d=await api('hitac');if(!modal?.open||mode!=='Hitac')return;
 body.replaceChildren(el('h2','Convoy Hitac'),el('p',d.route.join(' → ')),el('p','1 nave nodriza y '+d.rules.guards+' guardias'));
 const ships=el('div',null,'gg13-grid gg-event-cards');for(const [name,n] of [['Nave nodriza',d.boss],['Guardia',d.guard]]){const tile=el('section',null,'gg13-tile gg-event-card');tile.append(el('h3',name),el('p',fmt(n.hp)+' PV · '+fmt(n.shield)+' escudo · '+fmt(n.damage)+' daño'),rewardCards({credits:n.credits,uridium:n.uridium,xp:n.xp,honor:n.honor}));ships.append(tile);}body.append(ships);body.append(el('p',d.rewardsEnabled?'Recompensas al piloto que elimina la unidad.':'Recompensas todavía deshabilitadas.'));
 body.append(el('p','Protección alterna cada 10 s en la nodriza y 20 s en los guardias.'),el('p','Guardias: ralentización 30 % durante 4 s, explosión de 100.000 de daño al morir.'),el('p',d.enabled?'Combate de prueba: selecciona un Hitac y dispara cuando baje su protección.':'Evento en desarrollo. Combate todavía deshabilitado.'));const lottery=await api('hitac-lottery');if(!modal?.open||mode!=='Hitac')return;body.append(el('h3','Lotería Hitac'),el('p','Cápsulas: '+fmt(lottery.capsules)+' · '+(lottery.bag?'Bolsa abierta':'Bolsa cerrada')),el('p','Premios ilimitados'));for(const p of lottery.unlimited)body.append(el('p',p.code+' × '+fmt(p.quantity)));body.append(el('h3','Premios limitados'));for(const p of lottery.limited)body.append(el('p',(p.entitlement?'Premium (7 días)':p.code+' × '+fmt(p.quantity)+(p.level===16?' (+16)':''))+' · '+(lottery.bag?lottery.bag.stock[p.id]+' disponibles':p.stock+' por bolsa')));if(lottery.enabled&&lottery.bag){let requestId=null,running=false;const result=el('p'),draw=button('ABRIR CÁPSULA',async()=>{if(running)return;running=true;draw.disabled=true;requestId??=crypto.randomUUID();try{const r=await api('hitac-lottery/draw',{requestId});requestId=null;result.textContent='Premio: '+(r.prize.premiumPending?'Premium pendiente de activación':r.prize.code+' × '+fmt(r.prize.quantity)+(r.prize.level===16?' (+16)':''));draw.textContent='PREMIO RECIBIDO';body.append(button('ACTUALIZAR LOTERÍA',()=>hitacMenu()));}catch(e){result.textContent=e.message;draw.disabled=false;}finally{running=false;}});draw.disabled=lottery.capsules<1;body.append(draw,result,el('p','Cápsulas obtenidas en combate. Sin compras ni pagos.'));}else body.append(el('p','Lotería cerrada o deshabilitada.'));
 }catch(e){body.replaceChildren(el('p',e.message));}
}
async function spaceballMenu(){
 body.replaceChildren(el('h2','Spaceball'),el('p','Cargando…'));
 try{const d=await api('spaceball');if(!modal?.open||mode!=='Spaceball')return;
 body.replaceChildren(el('h2','Spaceball · Mapa 4-4'),el('p','Las tres compañías compiten por empujar la pelota hacia una portería rival.'),el('p','15 cajas por gol · reinicio de pelota 10 s · cajas disponibles durante 5 minutos'),el('h3','Potencia de empuje'));
 for(const [code,push] of Object.entries(d.push))body.append(el('p',code+' · ×'+push));
 body.append(el('h3','Recompensas por caja'));const names={gateEnergy:'Energía de puerta',jumpVouchers:'Vales de salto',repairVouchers:'Vales de reparación',credits:'Créditos',uridium:'Uridium'};
 for(const [key,[min,max]] of Object.entries(d.rewards))body.append(el('p',(names[key]||key)+' · '+fmt(min)+' – '+fmt(max)));
 body.append(el('p',d.enabled?'Cuando el evento esté abierto, selecciona la pelota en 4-4 y dispara.':'Evento en desarrollo. Disparos y recogida de cajas todavía deshabilitados.'));if(d.enabled)body.append(el('p',d.claimsEnabled?'Acércate a las cajas para recoger los seis premios.':'Recogida de cajas deshabilitada.'));
 }catch(e){body.replaceChildren(el('p',e.message));}
}
async function invasionMenu(){
 body.replaceChildren(el('h2','Invasión'),el('p','Cargando…'));
 try{const d=await api('invasion');if(!modal?.open||mode!=='Invasión')return;
 const names={easy:'Fácil · nivel 5–9',medium:'Media · nivel 10–14',hard:'Difícil · nivel 15+'};
 body.replaceChildren(el('h2','Evento Invasión'),el('p','Sin limite de participantes por evento � portal abierto permanentemente durante la invasion � 10 s entre oleadas'),el('p',d.difficulty?'Tu dificultad: '+names[d.difficulty]:'Requiere nivel 5'));
 const difficulties=el('div',null,'gg13-grid gg-event-cards');for(const [key,waves] of Object.entries(d.waves)){const section=el('section',null,'gg13-tile gg-event-card');section.dataset.current=String(key===d.difficulty);section.append(el('h3',names[key]),el('small',key===d.difficulty?'Tu dificultad': 'Oleadas'));for(const [i,[name,count]] of waves.entries())section.append(el('p','Oleada '+(i+1)+' · '+name+' ×'+count));difficulties.append(section);}body.append(difficulties);
 body.append(el('p','Jefe final: Boss Kucurbium con estadisticas segun dificultad y 4 escoltas'),el('p',d.enabled?'Combate cooperativo de prueba.':'Combate del evento todavía deshabilitado.'));if(d.lobbyEnabled){const panel=el('section');panel.id='gg-invasion-lobby';body.append(panel,el('p','Salta desde el portal central de cualquier mapa X-1; puedes entrar durante toda la invasion.'));try{invasionState=await window.gg135Invasion({action:'status'});}catch(err){invasionState=null;status.textContent=err.message;}drawInvasionLobby();}
 body.append(el('h3','Clasificación de Invasión'),el('p','Puntos de daño acumulados en eventos completados, sin premios monetarios.'));
 const scores=el('table');for(const [i,r] of (d.rows||[]).entries()){const tr=el('tr');for(const v of [i+1,r.name,fmt(r.points),r.completed+' eventos'])tr.append(el('td',String(v)));if(r.own)tr.className='gg13-own';scores.append(tr);}body.append(scores);
 body.append(el('h3','Mis últimos eventos'));for(const r of d.history||[]){const result={finished:'Completado',failed:'Fallido',cancelled:'Cancelado'}[r.phase];body.append(el('p',new Date(r.finished_at).toLocaleString()+' · '+names[r.difficulty]+' · '+result+' · '+fmt(r.points)+' puntos'+(r.abandoned?' · Abandono':'')));}
 }catch(e){body.replaceChildren(el('p',e.message));}
}
async function ubaMenu(){
 body.replaceChildren(el('h2','Ultimate Battle Arena'),el('p','Cargando clasificación…'));
 try{const d=await api('uba');if(!modal?.open||mode!=='UBA')return;
 body.replaceChildren(el('h2','UBA · Arena competitiva'),el('p','Nivel m\u00ednimo '+d.rules.minLevel+' · 1v1 / 2v2 / 5v5 / 10v10 · 2 victorias de 3 rondas'),el('p','Aceptación 40 s · rondas siguientes automáticas · cuenta atr\u00e1s '+(d.rules.countdownMs/1000)+' s · combate 315 s'),el('p','Victoria +10 / +5 frente a rival mucho más débil · derrota -5 · mínimo 50 puntos'),el('h3','Tu puntuación: '+fmt(d.own.score)),el('p',fmt(d.own.wins)+' victorias · '+fmt(d.own.losses)+' derrotas'),el('p',d.champion?'Campeón actual: '+d.champion.name+' · '+fmt(d.champion.score)+' puntos':'Todavía no hay campeón UBA.'));
 if(d.lobbyEnabled){const panel=el('section');panel.id='gg-uba-lobby';body.append(panel,el('p',d.enabled?'UBA: entra desde cualquier zona segura, sin atacar.':'Vista previa de sala: no se inicia combate ni se modifican puntos.'));try{ubaState=await window.gg127UBA({action:'status'});}catch(e){ubaState=null;status.textContent=e.message;}drawUBALobby();}else{const join=button('BUSCAR RIVAL',()=>{});join.disabled=true;body.append(join,el('p','Sala UBA en pruebas: acceso deshabilitado.'));}
 const table=el('table'),head=el('tr');for(const v of ['#','Piloto','Puntos','Victorias','Derrotas'])head.append(el('th',v));table.append(head);
 d.rows.forEach((r,i)=>{const tr=el('tr');for(const v of [i+1,r.name,fmt(r.score),fmt(r.wins),fmt(r.losses)])tr.append(el('td',String(v)));if(r.own)tr.style.color='#d4af37';table.append(tr);});body.append(table);
 }catch(e){body.replaceChildren(el('p',e.message));}
}
let pilotTab='skills',pilotSequence=0,selectedSkillId=null;

async function pilotMenu(updated){
 const sequence=++pilotSequence,section=mode;if(!updated)body.replaceChildren(el('h2',section),el('p','Cargando…'));
 try{const d=updated||await api('pilot');if(!modal?.open||mode!==section||sequence!==pilotSequence)return;
 const a=section==='Logros'?await api('achievements'):null;if(!modal?.open||mode!==section||sequence!==pilotSequence)return;
 body.replaceChildren(el('h2',section));
 if(section==='Perfil del piloto'){
 const nav=el('nav',null,'gg-pilot-tabs');for(const [key,label] of [['skills','ÁRBOL DE HABILIDADES'],['profile','PERFIL'],['identity','DATOS DEL PILOTO']]){const b=button(label,()=>{if(busy)return;pilotTab=key;pilotMenu();});b.setAttribute('aria-pressed',String(pilotTab===key));nav.append(b);}body.append(nav);
 }
 const run=async(action,code)=>{if(busy)return;busy=true;try{await api('pilot',{action,code,requestId:crypto.randomUUID()});
 if(modal?.open&&mode===section&&sequence===pilotSequence){
  const updated=await api('pilot');
  if(modal.open&&mode===section&&sequence===pilotSequence){
   const scroll=body.scrollTop,dialogScroll=modal.scrollTop;
   await pilotMenu(updated);
   if(modal.open&&mode===section&&pilotSequence===sequence+1){body.scrollTop=scroll;modal.scrollTop=dialogScroll;}
  }
 }
 window.dispatchEvent(new Event('gg13:loadout'));await refresh();}catch(e){status.textContent=e.message;}finally{busy=false;}};
 if(section==='Perfil del piloto'&&pilotTab==='identity'){
  const loading=el('p','Cargando datos del piloto…');body.append(loading);
  try{
   const profile=await window.ggPilotIdentity(null);
   if(!modal?.open||sequence!==pilotSequence||mode!==section)return;
   const grid=el('div',null,'gg-pilot-profile');
   for(const [label,value] of [['ID del piloto',profile.id],['Rango',window.ggRankVisual?.names?.[profile.rank]],['Correo',profile.email],['Usuario de inicio de sesión',profile.username]]){
    const tile=el('section',null,'gg13-tile');tile.append(el('small',label),el('strong',value||'—'));grid.append(tile);
   }
   const form=el('form',null,'gg-pilot-profile'),fields={};
   for(const [key,title,placeholder] of [['displayName','Nombre de juego',profile.username],['petName','Nombre del P.E.T.','P.E.T.']]){
    const label=el('label',title),input=el('input');
    input.maxLength=18;input.placeholder=placeholder;input.value=profile[key];label.append(input);form.append(label);fields[key]=input;
   }
   const save=el('button','Guardar nombres');save.type='submit';form.append(save);
   form.onsubmit=async event=>{
    event.preventDefault();if(busy)return;
    busy=true;save.disabled=true;
    try{
     await window.ggPilotIdentity({displayName:fields.displayName.value,petName:fields.petName.value});
     status.textContent='Nombres guardados.';
    }catch(error){status.textContent=error.message;}
    finally{busy=false;save.disabled=false;}
   };
   loading.replaceWith(grid,form);
  }catch(error){if(sequence===pilotSequence)loading.textContent=error.message;}
  return;
 }
 if(section==='Perfil del piloto'&&pilotTab==='profile'){const p=window.gg15Pilot?.()||{},grid=el('div',null,'gg-pilot-profile');for(const [label,value] of [['Piloto',p.name||'—'],['Nivel',p.level??'—'],['Experiencia',p.experience==null?'—':fmt(p.experience)],['Honor',p.honor==null?'—':fmt(p.honor)],['Créditos',fmt(d.balance.credits)],['Uridium',fmt(d.balance.uridium)],['Puntos de investigación',d.points+'/50'],['Puntos asignados',d.used]]){const tile=el('section',null,'gg13-tile');tile.append(el('small',label),el('strong',String(value)));grid.append(tile);}body.append(grid);const local=window.ggLocalPack;if(local?.has('ui:pilot-ship')){const strip=el('div',null,'gg-pilot-profile');for(const [key,label] of [['ship','Nave'],['pet','P.E.T.'],['drone','VANT']]){const asset='ui:pilot-'+key;if(!local.has(asset))continue;const tile=el('section',null,'gg13-tile'),canvas=el('canvas');canvas.width=320;canvas.height=160;canvas.style.width='100%';canvas.style.height='auto';canvas.setAttribute('aria-hidden','true');const c=canvas.getContext('2d');if(c)local.paintArt(c,asset,320,160);tile.append(el('strong',label),canvas);strip.append(tile);}body.append(strip);}return;}
 if(a){const grid=el('div',null,'gg-pilot-profile');for(const [code,name] of [['alien','Alienígenas eliminados'],['box','Cajas recogidas'],['distance','Distancia volada (px)'],['pvp','Bajas PvP'],['gates','Puertas completadas']]){const tile=el('section',null,'gg13-tile');tile.append(el('small',name),el('strong',fmt(a.counters[code])));grid.append(tile);}body.append(grid,el('h3','Anillos permanentes'),el('p',a.rings.length?a.rings.map(x=>x.toUpperCase()).join(' · '):'Todavía sin puertas completadas'));
 /* GG_TITLE_LIVE_V1 */

 const titleColors={"SUPREMACIA CYBORG":"#ffcc33","EVOLUCION OSCURA":"#ff4545","DOMINIO ABSOLUTO":"#b388ff","PODER INFINITO":"#00d9ff","CONQUISTADOR GALACTICO":"#40ff90","EVOLUCION SUPREMA":"#ff8800","EXTERMINADOR":"#ff3366","PESADILLA GALACTICA":"#b966ff","DEPREDADOR SUPREMO":"#ff5555","GUARDIAN ETERNO":"#00ffff","DIOS DE LA GUERRA":"#ff3333","EMPERADOR GOLD":"#ffd700","PRIMERA SANGRE":"#ff7755","CAZADOR DE ALMAS":"#cf66ff","SENOR DE LA GUERRA":"#ff9944","LEYENDA INVENCIBLE":"#00ddff","REY DEL UNIVERSO":"#ffdd55","DOMINACION ABSOLUTA":"#ffffff"};
 const list=el('div',null,'gg-title-live-list');
 const preview=el('div',null,'gg-title-live-preview');
 const choices=[
  {id:'',name:'Sin título'},
  ...a.unlocked
 ];

 let current=a.selected||'';
 let saving=false;

 function decorate(node,name){

  const clean=String(name||'')
   .replace(/^<|>$/g,'');

  const founder=clean==='FUNDADOR GOLD GAMING';

  node.style.setProperty(
   '--ggTitleColor',
   founder?'#ffd700':
   titleColors[clean]||'#ff7167'
  );

  node.classList.toggle(
   'gg-title-founder',founder
  );

  node.classList.toggle(
   'gg-title-legendary',
   founder||Object.hasOwn(titleColors,clean)
  );
 }

 function paint(){

  const selected=choices.find(
   t=>t.id===current
  );

  preview.textContent=current
   ?'<'+selected.name+'>'
   :'Sin título equipado';

  decorate(preview,selected?.name);

  for(const item of list.children){
   item.setAttribute(
    'aria-pressed',
    String(item.dataset.titleId===current)
   );
  }
 }

 for(const t of choices){

  const item=el(
   'button',
   t.id?'<'+t.name+'>':t.name,
   'gg-title-live-option'
  );

  item.type='button';
  item.dataset.titleId=t.id;

  decorate(item,t.name);

  item.onclick=async()=>{

   if(saving||busy||current===t.id)return;

   saving=true;
   busy=true;

   for(const b of list.children){
    b.disabled=true;
   }

   try{

    const result=await api(
     'achievements',
     {title:t.id||null}
    );

    current=result.selected||'';

    paint();

    status.textContent='Título actualizado';

   }catch(error){

    status.textContent=error.message;

   }finally{

    saving=false;
    busy=false;

    for(const b of list.children){
     b.disabled=false;
    }
   }
  };

  list.append(item);
 }

 body.append(
  el('h3','Título de piloto'),
  preview,
  list
 );

 paint();

 return;}
 const bar=el('div',null,'gg-pilot-research'),exchange=button(d.nextDisk?'CANJEAR':'MÁXIMO 50',()=>run('point'));exchange.disabled=!d.nextDisk||(d.stock['log-disk']||0)<d.nextDisk;bar.append(el('span','Discos: '+fmt(d.stock['log-disk']||0)+' / '+(d.nextDisk?fmt(d.nextDisk):'MAX')),exchange,el('span','Puntos libres: '+d.free),el('span','Seprom: '+fmt(d.stock.seprom||0)));bar.append(button('COMPRAR DISCOS',()=>open('Discos de registro')));body.append(bar);
 const layout=el('div',null,'gg-pilot-tree'),detail=el('aside',null,'gg-pilot-detail'),branches=el('div',null,'gg-pilot-branches');layout.append(detail,branches);body.append(layout);
 const symbols={hull1:'⬡',hull2:'⬡',shield:'◈',absorption:'◉',repair:'✚',evade1:'➤',evade2:'➤',bounty1:'⌖',bounty2:'⌖',alien:'✥',optics:'◎',rocket:'➶',heat:'♨',mine1:'✹',mine2:'✹',explosives:'✸',tactics:'★',greed:'₵',cruel1:'⚑',cruel2:'⚑',luck1:'✦',luck2:'✦',tractor1:'↯',tractor2:'↯',logistics:'▦'};
 function skillArt(k,large=false){
 const canvas=el('canvas',null,large?'gg-pilot-large-icon':'gg-pilot-skill-icon');canvas.width=96;canvas.height=96;canvas.style.width=large?'96px':'100%';canvas.style.height='auto';canvas.setAttribute('aria-hidden','true');const c=canvas.getContext('2d');if(!c)return canvas;/* RC84.7.2: selected catalogue slots */
 if(window.ggVisualTheme?.current()==='classic'&&window.ggLocalPack?.paintArt){
  const actualKey=({"absorption":"shop:skills:optics","evade1":"shop:skills:bounty1","evade2":"shop:skills:bounty2","optics":"shop:skills:evade1"})[k.id];
  if(actualKey){window.ggLocalPack.paintArt(c,actualKey,96,96);return canvas;}
 }
 if(window.ggSkillTech847?.paintSkill(c,k))return canvas;if(window.ggRetro845?.skill(c,k))return canvas;if(!['alien','optics','absorption'].includes(k.id)&&window.ggClassicPack?.shop(c,'skills',k.id,96,96))return canvas;
 const colors={Defensa:'#39b5e4',Ataque:'#ef6640',Ganancias:'#ba64e8'},color=colors[k.branch]||'#9bb9d0',id=k.id.replace(/[12]$/,'');
 const g=c.createRadialGradient(42,33,2,48,48,65);g.addColorStop(0,color);g.addColorStop(.55,'#243446');g.addColorStop(1,'#080e17');c.fillStyle=g;c.fillRect(0,0,96,96);
 c.strokeStyle='#c2d0dd';c.lineWidth=2;c.strokeRect(5,5,86,86);c.strokeStyle=color;c.strokeRect(9,9,78,78);c.translate(48,48);
 const metal=c.createLinearGradient(-23,-25,22,28);metal.addColorStop(0,'#f3f9ff');metal.addColorStop(.4,'#71869b');metal.addColorStop(.62,'#263746');metal.addColorStop(1,'#afc9df');
 function shape(p,fill=metal){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle='#d5e5ef';c.lineWidth=1.4;c.stroke();}
 function ring(r){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle='#dbf2ff';c.lineWidth=3;c.stroke();}
 if(['hull','shield','absorption'].includes(id)){shape([[0,-29],[24,-19],[21,8],[0,30],[-21,8],[-24,-19]]);shape([[0,-20],[15,-13],[12,7],[0,19],[-12,7],[-15,-13]],color);if(id==='absorption')ring(9);}
 else if(id==='repair'){shape([[-7,-25],[7,-25],[7,-7],[25,-7],[25,7],[7,7],[7,25],[-7,25],[-7,7],[-25,7],[-25,-7],[-7,-7]]);}
 else if(id==='alien'){shape([[0,-28],[11,-13],[26,-5],[17,8],[12,23],[0,16],[-12,23],[-17,8],[-26,-5],[-11,-13]],color);ring(26);for(const x of [-9,9])shape([[x-5,-4],[x+5,-4],[x,5]],'#fff0cc');} 
 else if(['rocket','evade'].includes(id)){shape([[25,-25],[18,-4],[-6,20],[-19,18],[-20,6],[4,-18]]);shape([[-10,9],[-28,18],[-19,20],[-20,29],[-3,14]],color);ring(5);}
 else if(['bounty','optics','tractor'].includes(id)){ring(25);ring(12);if(id==='optics'){c.fillStyle='#fff0cc';c.beginPath();c.arc(0,0,4,0,Math.PI*2);c.fill();}c.strokeStyle='#e6f6ff';c.lineWidth=2;for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2);c.beginPath();c.moveTo(0,17);c.lineTo(0,31);c.stroke();c.restore();}}
 else if(['mine','explosives','heat'].includes(id)){shape(Array.from({length:16},(_,i)=>{const a=i*Math.PI/8,r=i%2?13:29;return [Math.cos(a)*r,Math.sin(a)*r];}),color);ring(10);}
 else if(['greed','luck','tactics','cruel','logistics'].includes(id)){shape(Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,r=i%2?13:28;return [Math.cos(a)*r,Math.sin(a)*r];}));c.fillStyle='#11202c';c.font='bold 19px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(symbols[k.id]||'✦',0,0);}
 else {ring(24);c.fillStyle='#e6f6ff';c.font='bold 31px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(symbols[k.id]||'✦',0,0);}
 return canvas;
 }
 const skillButtons=new Map();
 function show(k){
  skillButtons.get(selectedSkillId)?.setAttribute('aria-pressed','false');
  selectedSkillId=k.id;
  skillButtons.get(k.id)?.setAttribute('aria-pressed','true');
  const level=d.skills[k.id]||0,req=k.requires&&d.catalog.find(x=>x.id===k.requires),locked=req&&(d.skills[req.id]||0)<req.max,learn=button(level===k.max?'NIVEL MÁXIMO':'MEJORAR',()=>run('skill',k.id));learn.disabled=level===k.max||d.free<1||!!locked||(d.stock.seprom||0)<k.cost.seprom||Number(d.balance.credits)<k.cost.credits;detail.replaceChildren(skillArt(k,true),el('strong',k.name),el('small',level+'/'+k.max),el('p',k.description));if(locked)detail.append(el('small','Requiere '+req.name+' al máximo'));if(level<k.max)detail.append(el('small',fmt(k.cost.credits)+' C · '+fmt(k.cost.seprom)+' Seprom · 1 punto'));detail.append(learn);}
 for(const [branch,color] of [['Defensa','#69c9f7'],['Ataque','#ee745b'],['Ganancias','#be91f1']]){const section=el('section',null,'gg-pilot-branch'),grid=el('div',null,'gg-pilot-skill-grid');section.style.setProperty('--branch',color);section.append(el('h3',branch),grid);for(const k of d.catalog.filter(x=>x.branch===branch)){const level=d.skills[k.id]||0,tile=button('',()=>show(k));tile.className='gg-pilot-skill';tile.title=k.name+' · '+level+'/'+k.max+' · '+k.description;tile.setAttribute('aria-label',tile.title);tile.dataset.complete=String(level===k.max);tile.append(skillArt(k),el('span',k.name,'gg-pilot-skill-name'),el('small',level+'/'+k.max));tile.setAttribute('aria-pressed','false');skillButtons.set(k.id,tile);grid.append(tile);}branches.append(section);}if(d.catalog.length)show(d.catalog.find(k=>k.id===selectedSkillId)||d.catalog[0]);
 const bottom=el('div',null,'gg-pilot-research'),reset=button('REINICIAR · '+fmt(d.resetCost)+' U',()=>{if(confirm('¿Reiniciar todas las habilidades? Se recuperan los puntos asignados, no los recursos gastados.'))run('reset');});reset.disabled=!d.used||Number(d.balance.uridium)<d.resetCost;bottom.append(el('span','Puntos de investigación usados: '+d.used+'/50'),reset);body.append(bottom);
 }catch(e){if(modal?.open&&mode===section&&sequence===pilotSequence)body.replaceChildren(el('p',e.message));}
}
async function formationMenu(){
 body.replaceChildren(el('h2','VANT · Formaciones'),el('p','Cargando escuadrón…'));
 try{const [d,fleet]=await Promise.all([api('formations'),api('drones')]);if(!modal.open||mode!=='VANT')return;body.replaceChildren(el('h2','VANT · Formaciones'),el('p',d.count+' VANT montados · mínimo 6 para activar una formación · recarga 2 s'));
 const run=async(fn)=>{if(busy)return;busy=true;try{await fn();await refresh();await formationMenu();}catch(e){status.textContent=e.message;}finally{busy=false;}};
 const visual=window.ggShopVisual,graphics=window.ggGraphics161;const fleetGrid=el('div',null,'gg13-grid gg-drone-fleet');body.append(el('h3','Escuadrón · rangos y diseños · Configuración '+((fleet.config??0)+1)),el('p','Por diseño: Havoc +1 % daño; Hercules +1 % vida y escudo; Spartan +1 % daño, vida y escudo. Hasta +10 % por atributo, solo en la configuración equipada.'));for(const drone of fleet.drones){const tile=el('section',null,'gg13-tile'),pick=el('select');const none=el('option','Sin diseño');none.value='';pick.append(none);for(const design of fleet.designs.filter(x=>!fleet.drones.some(y=>y.instanceId!==drone.instanceId&&y.designId===x.instanceId))){const o=el('option',design.code+' · '+({Havoc:'+1 % daño',Hercules:'+1 % vida y escudo',Spartan:'+1 % daño, vida y escudo'}[design.code]||'')+' · '+design.instanceId.slice(0,6));o.value=design.instanceId;pick.append(o);}pick.value=drone.designId||'';const next=[100,300,700,1500,3100][drone.rank-1];const art=el('div');const drawDrone=()=>{const selectedDesign=fleet.designs.find(x=>x.instanceId===pick.value);art.replaceChildren(visual.art('drones',{id:drone.code,rank:drone.rank,design:selectedDesign?.code}));};pick.onchange=drawDrone;drawDrone();tile.append(art,el('h3',drone.code.toUpperCase()+' · Rango '+drone.rank),el('p','Nivel de mejora '+drone.level+' · '+(next?fmt(drone.points)+' / '+fmt(next)+' puntos':'Rango máximo')),pick,button('GUARDAR DISEÑO',()=>run(async()=>{await api('drones/design',{droneId:drone.instanceId,designId:pick.value||null,config:fleet.config});window.dispatchEvent(new Event('gg13:loadout'));})));fleetGrid.append(tile);}body.append(fleetGrid,el('h3','Formaciones'),el('p','Vista previa de la formación con 10 VANT. Los efectos y requisitos se indican en cada ficha.'));const grid=el('div',null,'gg13-grid gg-formation-grid');for(const f of [{id:'normal',name:'Normal',description:'Sin bonificaciones ni penalizaciones'},...d.catalog]){
 window.gg128RegisterItem?.('formations',f);
 window.gg128RegisterItem?.('formations',{
  ...f,id:'formation:'+f.id
 });
 const owned=f.id==='normal'||d.owned.includes(f.id),tile=el('section',null,'gg13-tile'),selected=d.active===f.id;tile.classList.add('gg-formation-card');tile.dataset.gg128Item=f.id;if(selected)tile.dataset.active='true';const preview=el('canvas',null,'gg-item-art');preview.width=220;preview.height=150;preview.setAttribute('role','img');preview.setAttribute('aria-label','Formación '+f.name);const c=preview.getContext('2d');if(c){c.fillStyle='#0a1420';c.fillRect(0,0,220,150);c.translate(110,75);const bg=c.createLinearGradient(0,-75,0,75);bg.addColorStop(0,'#10212e');bg.addColorStop(.5,'#36566d');bg.addColorStop(1,'#111d2a');c.fillStyle=bg;c.fillRect(-110,-75,220,150);if(f.id==='drill'){c.translate(0,18);c.scale(.44,.44);}else{const pts=graphics.formationOffsets(10,f.id),left=Math.min(-45,...pts.map(q=>q.y)),right=Math.max(45,...pts.map(q=>q.y)),top=Math.min(-45,...pts.map(q=>-q.x)),bottom=Math.max(45,...pts.map(q=>-q.x)),scale=Math.min(.6,188/(right-left+28),124/(bottom-top+28));c.translate(-(left+right)*scale/2,-(top+bottom)*scale/2);c.scale(scale,scale);}c.rotate(-Math.PI/2);const pilot=window.gg15Pilot?.();const ship=graphics.playerStyle(pilot?.ship,pilot?.design,true);graphics.draw(c,ship.kind,ship.color);for(const {x,y} of graphics.formationOffsets(10,f.id)){c.save();c.translate(x,y);c.scale(.65,.65);graphics.draw(c,'drone-iris',graphics.droneColor());c.restore();}}retroFormation81(preview,f.id);tile.append(preview,el('h3',f.name+(selected?' · ACTIVA':'')),el('p',f.description));if(!owned){tile.append(el('p',fmt(f.price)+' '+(f.currency==='credits'?'créditos':'uridium')),button('COMPRAR',()=>run(()=>api('formations/buy',{code:f.id}))));}else{const b=button(selected?'ACTIVA':'ACTIVAR',()=>run(()=>window.gg19Formation(f.id)));b.disabled=selected||(f.id!=='normal'&&d.count<6)||Date.now()<d.readyAt;tile.append(b);}grid.append(tile);}
 body.append(grid,button('VOLVER AL HANGAR',()=>open('Hangar')),button('ACTUALIZAR',()=>formationMenu()));
 }catch(e){body.replaceChildren(el('p',e.message));}
}
// Original vector technology badges, drawn once per panel opening.
function techArt153(code,name){
 const canvas=el('canvas',null,'gg-tech-art153');canvas.width=200;canvas.height=108;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',name);
 const c=canvas.getContext('2d');if(!c)return canvas;
 if(window.ggSkillTech847?.paintTech(c,code))return canvas;
 const palette={'backup-shields':'#64d8ff','battle-repair':'#64f0ae','energy-leech':'#d084ff','precision-targeter':'#ffd36f'},col=palette[code]||'#c1d8ec';
 const bg=c.createRadialGradient(100,54,2,100,54,100);bg.addColorStop(0,'#20374a');bg.addColorStop(1,'#09101a');c.fillStyle=bg;c.fillRect(0,0,200,108);
 c.save();c.translate(100,54);c.lineWidth=1;c.strokeStyle='#315168';for(let i=-90;i<=90;i+=15){c.beginPath();c.moveTo(i,-54);c.lineTo(i,54);c.stroke();}for(let i=-45;i<=45;i+=15){c.beginPath();c.moveTo(-100,i);c.lineTo(100,i);c.stroke();}
 c.strokeStyle=col;c.globalAlpha=.45;for(const radius of [40,47]){c.beginPath();c.arc(0,0,radius,.2,Math.PI*1.8);c.stroke();}c.globalAlpha=1;c.shadowColor=col;c.shadowBlur=13;c.lineWidth=3;c.fillStyle='#142a3b';
 if(code==='backup-shields'){c.beginPath();c.moveTo(0,-34);c.lineTo(28,-22);c.lineTo(25,7);c.quadraticCurveTo(20,25,0,36);c.quadraticCurveTo(-20,25,-25,7);c.lineTo(-28,-22);c.closePath();c.fill();c.stroke();c.lineWidth=1.5;for(const r of [9,18]){c.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3;const x=r*Math.cos(a),y=r*Math.sin(a);k?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.stroke();}}
 else if(code==='battle-repair'){c.fillRect(-24,-18,48,36);c.strokeRect(-24,-18,48,36);c.fillStyle=col;c.fillRect(-5,-12,10,24);c.fillRect(-12,-5,24,10);for(const sign of [-1,1]){c.beginPath();c.moveTo(sign*24,0);c.lineTo(sign*37,15);c.lineTo(sign*31,26);c.stroke();}}
 else if(code==='energy-leech'){for(let i=0;i<3;i++){const a=i*Math.PI*2/3;c.beginPath();c.arc(0,0,29,a,a+1.5);c.stroke();c.beginPath();c.moveTo(28*Math.cos(a+1.5),28*Math.sin(a+1.5));c.lineTo(10*Math.cos(a+2),10*Math.sin(a+2));c.stroke();}c.fillStyle=col;c.beginPath();c.arc(0,0,9,0,Math.PI*2);c.fill();}
 else {c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.stroke();for(let i=0;i<4;i++){const a=i*Math.PI/2;c.beginPath();c.moveTo(Math.cos(a)*13,Math.sin(a)*13);c.lineTo(Math.cos(a)*37,Math.sin(a)*37);c.stroke();}c.fillStyle=col;c.beginPath();c.arc(0,0,3,0,Math.PI*2);c.fill();}
 c.restore();return canvas;
}
window.gg153TechArt=techArt153;
let assemblyTab='craft';
const assemblySelection={craft:'',upgrade:''};
function compactAssemblyCatalog(grid,equipment=false){
 const shell=el('section',null,'gg-assembly-catalog');
 const strip=el('div',null,'gg-assembly-strip'),filter=el('input'),empty=el('p','Sin artículos disponibles.');
 const key=equipment?'upgrade':'craft',entries=[],instances=el('div',null,'gg-assembly-instances');
 filter.type='search';filter.placeholder='Filtrar artículos';filter.setAttribute('aria-label','Filtrar artículos');
 shell.append(filter,strip,instances,grid,empty);
 for(const [index,tile] of [...grid.children].entries()){
  const name=tile.querySelector('h3').textContent;
  const id=tile.dataset.tech||tile.dataset.itemCode||name+'-'+index;
  const existing=entries.find(entry=>entry.id===id);
  if(existing){existing.tiles.push(tile);continue;}
  const control=button('',()=>{assemblySelection[key]=id;paint();});
  control.title=name;control.setAttribute('aria-label',name);
  const art=tile.querySelector('canvas,img');
  if(art){
   const icon=art.cloneNode();
   if(art.tagName==='CANVAS')icon.getContext('2d')?.drawImage(art,0,0);
   control.append(icon);
  }else control.textContent=name;
  strip.append(control);entries.push({name,id,control,tiles:[tile]});
 }
 let selectedInstance=null;
 function paint(){
  const search=filter.value.trim().toLowerCase();
  const visible=entries.filter(entry=>entry.name.toLowerCase().includes(search));
  const current=visible.find(entry=>entry.id===assemblySelection[key])||visible[0];
  for(const entry of entries){
   entry.control.hidden=!visible.includes(entry);
   for(const tile of entry.tiles)tile.hidden=true;
   entry.control.setAttribute('aria-pressed',String(entry===current));
  }
  instances.replaceChildren();
  if(current&&!equipment)current.tiles[0].hidden=false;
  if(current&&equipment){
   if(!current.tiles.includes(selectedInstance))selectedInstance=null;
   for(const tile of current.tiles){
    const name=tile.querySelector('h3').textContent;
    const pick=button('',()=>{selectedInstance=tile;paint();});
    pick.title=name;pick.setAttribute('aria-label',name);
    pick.setAttribute('aria-pressed',String(tile===selectedInstance));
    const art=tile.querySelector('canvas,img');
    if(art){
     const icon=art.cloneNode();
     if(art.tagName==='CANVAS')icon.getContext('2d')?.drawImage(art,0,0);
     pick.append(icon);
    }
    pick.append(el('span','+'+tile.dataset.itemLevel));
    instances.append(pick);
   }
   if(selectedInstance)selectedInstance.hidden=false;
  }
  empty.hidden=!!current;
 }
 filter.oninput=paint;paint();return shell;
}
async function assemblyMenu(){
 body.replaceChildren(el('h2','Ensamblaje · tecnologías'),el('p','Cargando recetas…'));
 try{const d=await api('assembly');if(!modal.open||mode!=='Ensamblaje')return;body.replaceChildren(el('h2','Ensamblaje'));
 const shell=el('section',null,'gg-assembly-compact'),nav=el('div',null,'gg-mission-tabs');
 const catalog=el('div'),upgrades=el('div'),tabs=[];
 for(const [key,label] of [['craft','Ensamblaje'],['upgrade','Mejoras']]){
  const tab=button(label,()=>{assemblyTab=key;paintTabs();});tabs.push([key,tab]);nav.append(tab);
 }
 function paintTabs(){
  catalog.hidden=assemblyTab!=='craft';upgrades.hidden=assemblyTab!=='upgrade';
  for(const [key,tab] of tabs)tab.setAttribute('aria-pressed',String(key===assemblyTab));
 }
 shell.append(nav,catalog,upgrades);body.append(shell);paintTabs();
 const grid=el('div',null,'gg13-grid gg-tech-grid153'),desc={'backup-shields':'75.000 puntos de escudo al instante','battle-repair':'10.000 PV/s durante 10 s','energy-leech':'Recupera 10 % del daño efectivo de armas durante 30 min','precision-targeter':'100% de precision de misiles normales durante 15 min'};
 const duration=ms=>ms>=60000?Math.round(ms/60000)+' min':ms>0?ms/1000+' s':'Instantáneo';
 const updates=[];
 for(const [code,r] of Object.entries(d.recipes)){const tile=el('section',null,'gg13-tile gg-tech-card153'),q=el('input'),stock=d.stock[code]||0;tile.dataset.tech=code;q.type='number';q.min=1;q.max=999;q.value=1;q.setAttribute('aria-label','Cantidad de '+r.name);const total=el('p',null,'gg-tech-price153');const update=()=>{total.textContent=q.checkValidity()?fmt(Number(q.value)*r.price)+' '+r.currency+' · '+Number(q.value)*3+' s':'Cantidad inválida';};q.oninput=update;update();
 const craft=button('ENSAMBLAR',async()=>{if(busy||!q.checkValidity())return;busy=true;craft.disabled=true;try{await api('assembly',{code,quantity:Number(q.value),requestId:crypto.randomUUID()});await refresh();status.textContent=balance();await assemblyMenu();}catch(e){status.textContent=e.message;}finally{busy=false;craft.disabled=false;}});
 const until=d.active[code]?.until||0,ready=d.active[code]?.readyAt||0;const use=button('ACTIVAR',async()=>{if(busy)return;busy=true;use.disabled=true;try{await window.gg19Tech(code);await assemblyMenu();}catch(e){status.textContent=e.message;}finally{busy=false;paint();}});
 const phase=el('p',null,'gg-tech-state153'),meter=el('progress');meter.max=100;meter.setAttribute('aria-label','Estado de '+r.name);const paint=()=>{const now=Date.now(),active=until>now,cooling=ready>now;tile.dataset.phase=active?'active':cooling?'cooldown':stock?'ready':'empty';phase.textContent=active?'ACTIVA · '+Math.ceil((until-now)/1000)+' s':cooling?'RECARGA · '+Math.ceil((ready-now)/1000)+' s':stock?'LISTA PARA ACTIVAR':'SIN UNIDADES';meter.value=active?Math.max(0,Math.min(100,(until-now)/Math.max(1,r.duration)*100)):cooling?Math.max(0,Math.min(100,100-(ready-now)/Math.max(1,r.cooldown)*100)):stock?100:0;use.disabled=busy||!stock||active||cooling;};paint();updates.push(paint);
 const info=el('div',null,'gg-tech-info153');for(const [label,value] of [['DISPONIBLES',fmt(stock)],['DURACIÓN',duration(r.duration)],['RECARGA',duration(r.cooldown)]]){const cell=el('div');cell.append(el('small',label),el('strong',value));info.append(cell);}
 const actions=el('div',null,'gg-tech-actions153');actions.append(q,craft,use);tile.append(techArt153(code,r.name),el('h3',r.name),el('p',desc[code]||''),info,phase,meter,total,actions);grid.append(tile);}
 const timer=setInterval(()=>{if(!grid.isConnected||!modal?.open||mode!=='Ensamblaje'){clearInterval(timer);return;}updates.forEach(fn=>fn());},500);

 const run=async(path,data,reload=false)=>{if(busy)return;busy=true;try{await api(path,data);await refresh();if(reload)window.dispatchEvent(new Event('gg13:loadout'));await assemblyMenu();}catch(e){status.textContent=e.message;}finally{busy=false;}};

 const dg=el('div',null,'gg13-grid');for(const code of ['apis','zeus']){const own=d.ownedDrones.includes(code),pieces=d.pieces[code+'-piece']||0,tile=el('section',null,'gg13-tile');const a=button('ENSAMBLAR CON PIEZAS',()=>run('assembly/drone',{code,method:'pieces',requestId:crypto.randomUUID()})),b=button('ENSAMBLAR CON URIDIUM',()=>run('assembly/drone',{code,method:'uridium',requestId:crypto.randomUUID()}));a.disabled=own||pieces<45;b.disabled=own;tile.append(window.ggShopVisual.art('drones',{id:code}),el('h3',code.toUpperCase()),el('p',own?'Ya adquirido':'2 espacios de equipo · '+pieces+'/45 piezas'),a,el('p','2.500.000 U'),b);dg.append(tile);}while(dg.firstChild)grid.append(dg.firstChild);catalog.replaceChildren(compactAssemblyCatalog(grid));
 const orders=el('details');orders.append(el('summary','Pedidos ('+(d.jobs?.length||0)+')'));catalog.append(orders);
 for(const j of d.jobs||[]){const tile=el('section',null,'gg13-tile'),ready=Number(j.readyAt)<=Date.now(),b=button('RECOGER',()=>run('assembly/collect',{jobId:j.jobId}));b.disabled=!ready;tile.append(el('strong',d.recipes[j.code]?.name+' × '+fmt(j.quantity)),el('p',ready?'Listo para recoger':'Disponible en '+Math.ceil((Number(j.readyAt)-Date.now())/1000)+' s'),b);orders.append(tile);}
 if(!d.jobs?.length)orders.append(el('p','Sin pedidos pendientes.'));
 upgrades.append(el('small','Nivel máximo 16'));
 const credit=new Set(['LF-1','LF-2','SG3N-A01','SG3N-A02','SG3N-A03','flax']),eg=el('div',null,'gg13-grid');
 for(const item of d.equipment||[]){const tile=el('section',null,'gg13-tile'),job=d.equipmentJobs.find(j=>j.instanceId===item.instanceId);tile.dataset.itemCode=item.code;tile.dataset.itemLevel=item.level;tile.append(window.ggShopVisual.art(item.category,{id:item.code}));tile.append(el('h3',item.code.toUpperCase()+' +'+item.level),el('small',item.instanceId.slice(0,8)));if(item.category==='cbs-modules'&&d.premium)tile.append(el('p','Descuento Premium: 5 %'));
 if(job){tile.append(el('p','En mejora: nivel '+job.steps.at(-1).level),el('p','Próximo nivel en '+Math.max(0,Math.ceil((job.steps[0].at-Date.now())/1000))+' s'));}
 else if(item.level<16){const q=el('input'),total=el('p');q.type='number';q.min=1;q.max=16-item.level;q.value=1;const update=()=>{let cost=0,min=0;for(let n=item.level+1;n<=item.level+Number(q.value)&&n<=16;n++){const cbs=item.category==='cbs-modules',price=cbs?(['HULM-1','DEFM-1'].includes(item.code)?18750+900*n:12500+600*n):(3905+435*(n-2))*(credit.has(item.code)?100:1);cost+=cbs&&d.premium?Math.ceil(price*95/100):price;min+=(n-1)*2;}total.textContent=fmt(cost)+' '+(credit.has(item.code)?'créditos':'uridium')+' · '+min+' min';};q.oninput=update;update();tile.append(q,total,button('MEJORAR',()=>{if(q.checkValidity())run('assembly/upgrade',{instanceId:item.instanceId,levels:Number(q.value),requestId:crypto.randomUUID()},true);}));}
 else tile.append(el('p','Nivel máximo alcanzado'));eg.append(tile);}
 upgrades.append(compactAssemblyCatalog(eg,true),button('Actualizar',()=>assemblyMenu()));
 }catch(e){body.replaceChildren(el('p',e.message));}
}
function cpuMenu(){
 const p=window.gg15Pilot?.();body.replaceChildren(el('h2','CPU y reparación'));
 if(!p){body.append(el('p','Entra en una partida'));return;}
 const grid=el('div',null,'gg13-grid');
 const extraArt=code=>window.ggShopVisual.art(code==='repair'?'robots':'cpus',{id:code==='repair'?(p.robot||'REP-S'):code});
 function add(code,title,desc,enabled){const tile=el('section',null,'gg13-tile'),b=button(title,async()=>{if(busy)return;busy=true;b.disabled=true;try{await window.gg18Cpu(code);await refresh();cpuMenu();}catch(e){status.textContent=e.message;}finally{busy=false;b.disabled=!enabled;}});b.disabled=!enabled;tile.append(extraArt(code),el('h3',code),el('p',desc),b);grid.append(tile);}
 add('repair',p.repairOn?'DESACTIVAR':'ACTIVAR',p.robot||'Equipa un robot de reparación',!!p.robot);
 for(const code of p.cpus||[]){const uses=Number(state.ammo.find(a=>a.code===code+'-uses')?.quantity||0);if(Object.hasOwn(p.cpuStates||{},code)){const enabled=p.cpuStates[code],tile=el('section',null,'gg13-tile'),b=button(enabled?'DESACTIVAR':'ACTIVAR',async()=>{if(busy)return;busy=true;b.disabled=true;try{await window.gg235CpuToggle(code,!enabled);cpuMenu();}catch(e){status.textContent=e.message;}finally{busy=false;b.disabled=false;}});tile.append(extraArt(code),el('h3',code),el('p',({'AROL-X':'Cohetes automáticos','RL-LB1':'Lanzamisiles automático','NC-AWB':'Refinación automática','AIM-02':'Asistente de puntería','NC-RRB':'Reparación automática','R0K-T01':'Reducción de recarga de cohetes','MIN-T02':'Reducción de recarga de minas'}[code]||code)+' · '+(enabled?'ACTIVO':'INACTIVO')),b);grid.append(tile);}else if(code==='ISH-01'||code==='SMB-01')add(code,'ACTIVAR',code==='ISH-01'?'3 s de inmunidad · recarga propia · 10 ACM-01 + 100 Xenomit':'Explosión de área · recarga propia · 10 ACM-01 + 100 Xenomit',true);else if(code.startsWith('CLO4K-'))add(code,p.cloaked?'CAMUFLAJE ACTIVO':'CAMUFLAR','Usos restantes: '+fmt(uses),!p.cloaked&&uses>0);else if(code==='AJP-01'){const tile=el('section',null,'gg13-tile'),pick=el('select'),count=Number(state.ammo.find(a=>a.code==='jump-voucher')?.quantity||0);for(let c=1;c<=4;c++)for(let n=1;n<=(c===4?5:8);n++){const id=c+'-'+n,o=el('option',id);o.value=id;pick.append(o);}const b=button('SALTAR',async()=>{if(busy)return;busy=true;b.disabled=true;try{await window.gg18Jump(pick.value);modal.close();}catch(e){status.textContent=e.message;}finally{busy=false;b.disabled=false;}});b.disabled=count<1;tile.append(extraArt(code),el('h3',code),el('p',fmt(count)+' vales de salto'),pick,b);grid.append(tile);}else{const tile=el('section',null,'gg13-tile');tile.append(extraArt(code),el('h3',code),el('p',({'AROL-X':'Dispara el cohete elegido junto al láser','RL-LB1':'Dispara el Hellstorm elegido junto al láser','NC-AWB':'Carga el mejor mineral disponible cuando se agota la mejora','AIM-02':'Reduce el fallo del láser a la mitad · 10 Xenomit por salva','GEMINEX-XI':'Bodega ×2 permanente'}[code]||'Efecto pasivo equipado')));grid.append(tile);}}
 if(state.items.some(i=>i.code==='GEMINEX-XI'&&i.category==='cpus')&&!p.cpus?.includes('GEMINEX-XI'))grid.append(el('p','GEMINEX-XI activo permanentemente: bodega ×2'));
 body.append(grid);
}
let rankBoard='rank',rankViewGeneration=0;
async function rankingMenu(){
 const generation=++rankViewGeneration,board=rankBoard,active=()=>generation===rankViewGeneration&&modal?.open&&mode==='Clasificación'&&rankBoard===board;
 body.replaceChildren(el('h2','Clasificación galáctica'));
 const nav=el('div',null,'gg-mission-tabs');for(const [key,label] of [['rank','RANGO'],['xp','EXPERIENCIA'],['honor','HONOR'],['clan','CLAN'],['war','GUERRA'],['gates','PORTALES']]){const b=button(label,()=>{rankBoard=key;rankingMenu();});b.setAttribute('aria-pressed',String(board===key));nav.append(b);}body.append(nav);
 if(board==='gates'){await gateRankingMenu(active);return;}
 const summary=el('div'),ladder=el('details'),search=el('input'),wrap=el('div',null,'gg-ranking-wrap'),table=el('table',null,'gg-ranking-table'),updated=el('small','Cargando…');
 search.type='search';search.placeholder='Buscar piloto o clan…';search.setAttribute('aria-label','Buscar clasificación');
 const head=el('tr');for(const h of (board==='clan'?['#','Nombre','Rango / clan','Puntos']:['#','Nombre','Rango / clan','Puntos','Empresa']))head.append(el('th',h));const thead=el('thead'),tbody=el('tbody');thead.append(head);table.append(thead,tbody);wrap.append(table);
 body.append(summary,ladder,search,wrap,updated,el('p','Máximo 100 posiciones. Actualización automática cada 3 segundos mientras esta ventana esté abierta. Distribución inferior provisional.'));
 let d=null,lastOwn='',lastRows='';
 function list(){if(!d)return;const scroll=wrap.scrollTop;tbody.replaceChildren();d.rows.forEach((r,i)=>{if(!((r.name||'')+' '+(r.tag||'')).toLowerCase().includes(search.value.toLowerCase()))return;const tr=el('tr');for(const [j,v] of [i+1,r.name,r.tag?'['+r.tag+']':d.names[r.rank],fmt(r.value)].entries()){const td=el('td',String(v??''));if(j===1&&r.rank)td.prepend((window.ggRetro845?.rankIcon(r.rank)||window.ggRankVisual.icon(r.rank)));tr.append(td);}
  // GG_RC1301_COMPANY
  if(board!=='clan'){
   const company=Number(r.company||0);
   const td=el('td',['','MMO','EIC','VRU'][company]||'?');
   td.style.color=['#aaa','#ff6262','#64baff','#64df91'][company]||'#aaa';
   td.style.fontWeight='bold';
   td.style.textAlign='right';
   td.style.whiteSpace='nowrap';
   tr.append(td);
  }
  if(r.own)tr.dataset.own='true';if(i<3)tr.dataset.podium=String(i+1);tbody.append(tr);});if(!tbody.children.length){const tr=el('tr'),td=el('td','No hay resultados');td.colSpan=board==='clan'?4:5;tr.append(td);tbody.append(tr);}wrap.scrollTop=scroll;}
 search.oninput=list;
 async function poll(){
  if(!active()||!body.contains(table))return;
  try{const next=await api('rankings?board='+encodeURIComponent(board));if(!active()||!body.contains(table))return;d=next;
   const ownKey=JSON.stringify(d.own?[d.own.rank,d.own.highest,d.own.points]:null);
   if(ownKey!==lastOwn){lastOwn=ownKey;summary.replaceChildren();ladder.replaceChildren();if(d.own){const own=el('section',null,'gg-social-summary');own.append((window.ggRetro845?.rankIcon(d.own.rank)||window.ggRankVisual.icon(d.own.rank)),el('h3','Tu rango'),el('strong',d.names[d.own.rank]),el('small','Máximo histórico: '+d.names[d.own.highest]),el('p',fmt(d.own.points)+' puntos'));summary.append(own);ladder.append(el('summary','Lista completa de rangos'),(window.ggRetro845?.rankList(d.own.rank)||window.ggRankVisual.list(d.own.rank)));}ladder.hidden=!d.own;}
   const rowsKey=JSON.stringify(d.rows);if(rowsKey!==lastRows){lastRows=rowsKey;list();}
   updated.textContent='Actualizado '+new Date().toLocaleTimeString('es-CL');
  }catch(e){if(active())updated.textContent='No se pudo actualizar · '+e.message;}
  finally{if(active()&&body.contains(table))setTimeout(poll,3000);}
 }
 await poll();
}
let portalRankingGate='all';
async function gateRankingMenu(active){
 const select=el('select'),label=el('label','Puerta '),table=el('table',null,'gg-ranking-table');
 const status=el('small'),head=el('thead'),heading=el('tr'),rows=el('tbody'),wrap=el('div',null,'gg-ranking-wrap');
 for(const gate of ['all','alpha','beta','gamma','delta','epsilon','zeta','kappa','lambda','hades','kronos']){
  const option=el('option',gate==='all'?'Todas las puertas':gate[0].toUpperCase()+gate.slice(1));
  option.value=gate;select.append(option);
 }
 select.value=portalRankingGate;
 label.append(select);body.append(label,wrap,status);
 for(const title of ['#','Jugador','Puertas completadas'])heading.append(el('th',title));
 head.append(heading);table.append(head,rows);wrap.append(table);
 select.onchange=()=>{portalRankingGate=select.value;rankingMenu();};
 async function load(){
  if(!active()||!body.contains(table))return;
  try{
   const data=await api('gate-rankings?gate='+encodeURIComponent(select.value));
   if(!active()||!body.contains(table))return;
   rows.replaceChildren();
   data.rows.forEach((row,index)=>{
    const tr=el('tr');for(const value of [index+1,row.name,fmt(row.total)])tr.append(el('td',String(value)));
    rows.append(tr);
   });
   status.textContent=data.rows.length?'Actualizado '+new Date().toLocaleTimeString('es-CL'):'Todavía no hay puertas completadas.';
  }catch(error){if(active())status.textContent='No se pudo cargar la clasificación. '+error.message;}
  finally{if(active()&&body.contains(table))setTimeout(load,5000);}
 }
 status.textContent='Cargando…';
 await load();
}
let auctionBoard='hourly';

// GG_AUCTION_FULL_RC173
let auctionHistoryOpenRC173=false;

function auctionHistoryTableRC173(entries,personal=false){

 const section=el('section',null,'gg-auction-list');

 section.style.cssText=
  'max-height:430px;overflow:auto;'+
  'border:1px solid #36586b;';

 const table=el('table');
 table.style.cssText=
  'width:100%;border-collapse:collapse;font-size:12px;';

 const head=el('thead'),heading=el('tr');
 const rows=el('tbody');

 head.style.cssText=
  'position:sticky;top:0;background:#152b39;z-index:1;';

 const columns=personal?
  ['Objeto','Cantidad','Subasta','Pagado','Fecha']:
  ['Objeto','Cantidad','Ganador','Vendido por','Fecha'];

 for(const label of columns){

  const th=el('th',label);
  th.style.cssText='padding:10px;color:#9bc5dc;';
  heading.append(th);

 }

 head.append(heading);
 table.append(head,rows);
 section.append(table);

 const labels={
  hourly:'POR HORA',
  daily:'DIARIA',
  'weekly-cbs':'SEMANAL'
 };

 function draw(query=''){

  rows.replaceChildren();

  const filtered=entries.filter(r=>
   (r.code+' '+(r.winner_name||'')).toLowerCase()
    .includes(query.toLowerCase())
  );

  if(!filtered.length){

   const tr=el('tr');
   const td=el('td','No hay premios registrados.');
   td.colSpan=5;
   td.style.padding='20px';
   tr.append(td);
   rows.append(tr);
   return;

  }

  filtered.forEach((r,i)=>{

   const tr=el('tr');

   tr.style.background=i%2?'#142633':'#0b151d';

   const values=[
    r.code,
    fmt(Number(r.quantity)),
    personal?(labels[r.board]||r.board):r.winner_name,
    fmt(Number(r.amount))+' C',
    new Date(Number(r.delivered_at)).toLocaleString('es-CL')
   ];

   values.forEach((value,j)=>{

    const td=el('td',String(value));

    td.style.cssText=
     'padding:12px 8px;border-bottom:1px solid #263e4c;';

    if(j===2)td.style.color='#e9c365';

    tr.append(td);

   });

   rows.append(tr);

  });

 }

 draw();

 return {section,draw};

}

async function personalAuctionLogRC173(){

 const title=el('h3','ARTICULOS GANADOS EN SUBASTAS');
 const box=el('div');

 box.append(el('p','Cargando premios...'));

 body.append(title,box);

 try{

  const data=await api('auction-cbs?board=hourly');

  if(!box.isConnected||mode!=='Registro')return;

  const result=auctionHistoryTableRC173(
   data.personalAuctionHistory||[],true
  );

  box.replaceChildren(result.section);

 }catch(error){

  if(box.isConnected){
   box.replaceChildren(
    el('p','No se pudo cargar el historial de premios.')
   );
  }

 }

}

async function auctionMenu(){
 body.replaceChildren(el('h2','Casa de subastas'),el('p','Cargando…'));
 try{const d=await api('auction-cbs?board='+encodeURIComponent(auctionBoard));if(!modal?.open||mode!=='Subastas')return;
 body.replaceChildren(el('h2','Casa de subastas'));
 const top=el('div',null,'gg-auction-top'),nav=el('div',null,'gg-mission-tabs'),balanceLine=el('strong','C '+fmt(d.credits)+'  ·  U '+fmt(d.uridium));top.append(nav,balanceLine);
 for(const [code,label] of [['hourly','POR HORA'],['daily','DIARIA'],['weekly-cbs','SEMANAL']]){const b=button(label,()=>{if(!busy){auctionBoard=code;auctionMenu();}});b.setAttribute('aria-pressed',String(auctionBoard===code));nav.append(b);}body.append(top);
 const tools=el('div',null,'gg-auction-top'),tabs=el('div',null,'gg-mission-tabs'),search=el('input');search.type='search';search.placeholder='Filtrar artículos…';search.setAttribute('aria-label','Filtrar artículos');tools.append(tabs,search);body.append(tools);

 const historyButton=button('HISTORIAL',()=>{

  if(busy)return;

  auctionHistoryOpenRC173=true;
  auctionMenu();

 });

 historyButton.setAttribute(
  'aria-pressed',String(auctionHistoryOpenRC173)
 );

 if(auctionHistoryOpenRC173){

  const back=button('SUBASTA',()=>{

   auctionHistoryOpenRC173=false;
   auctionMenu();

  });

  tabs.append(back,historyButton);

  const history=auctionHistoryTableRC173(
   d.auctionHistory||[]
  );

  body.append(history.section);

  search.placeholder='Buscar objeto o ganador...';

  search.addEventListener('input',()=>{
   history.draw(search.value.trim());
  });

  body.append(
   el('small','Historial de premios entregados'),
   button('ACTUALIZAR',()=>auctionMenu())
  );

  return;

 }

 tabs.append(historyButton);

 
 const layout=el('div',null,'gg-auction-table-layout'),list=el('div',null,'gg-auction-list'),detail=el('aside',null,'gg-auction-detail'),table=el('table'),thead=el('thead'),tr=el('tr'),rows=el('tbody');for(const label of ['Objeto','Tipo','Puja actual','Piloto líder','Compra directa'])tr.append(el('th',label));thead.append(tr);table.append(thead,rows);list.append(table);layout.append(list,detail);body.append(layout);
 const info=el('small','Cierre: '+new Date(d.roundEnd).toLocaleString('es-CL')),refreshButton=button('ACTUALIZAR',()=>{if(!busy)auctionMenu();});tools.append(info);
detail.append(refreshButton);
  // GG_AUCTION_CLOCK_V1
  const clockOffset=d.now-Date.now();
  function auctionTick(){
   if(!modal?.open||mode!=='Subastas'||!body.contains(info))return;
   const left=Math.max(0,Math.ceil((d.roundEnd-Date.now()-clockOffset)/1000));
   const h=String(Math.floor(left/3600)).padStart(2,'0');
   const m=String(Math.floor(left/60)%60).padStart(2,'0');
   const sec=String(left%60).padStart(2,'0');
   info.textContent='La subasta termina en '+h+':'+m+':'+sec;
   info.style.color='#e7bd43';
   info.style.fontWeight='bold';
   info.style.fontVariantNumeric='tabular-nums';
   if(left===0&&!busy){auctionMenu();return;}
   setTimeout(auctionTick,1000);
  }
  auctionTick();

 let selected=null,ownOnly=false;
 
// GG_AUCTION_UI_V2
if(!document.getElementById('gg-auction-ui-v2')){
 const css=document.createElement('style');
 css.id='gg-auction-ui-v2';
 css.textContent=`
 .gg-auction-top{
  display:flex!important;
  align-items:center;
  justify-content:space-between;
  gap:6px;
  margin:4px 0!important;
  flex-wrap:wrap;
 }
 .gg-auction-top button{
  padding:5px 12px!important;
  font-size:11px!important;
 }
 .gg-auction-top button[aria-pressed="true"]{
  color:#ffd052!important;
  background:#080d12!important;
  border-color:#9a8750!important;
 }
 .gg-auction-top strong{
  font-size:12px;
  color:#d7eaf5;
 }
 .gg-auction-top input{
  max-width:150px;
  min-height:25px!important;
 }
 .gg-auction-table-layout{
  display:grid!important;
  grid-template-columns:minmax(0,1fr) 145px!important;
  gap:6px!important;
  margin:4px 0!important;
  align-items:stretch;
 }
 .gg-auction-list{
  height:clamp(180px,43vh,420px)!important;
  max-height:43vh!important;
  overflow:auto!important;
  border:1px solid #426173;
 }
 .gg-auction-list table{
  width:100%;
  border-collapse:collapse;
  font-size:11px!important;
 }
 .gg-auction-list th{
  position:sticky;
  top:0;
  z-index:2;
  background:#142430!important;
  color:#b7d7e9!important;
  padding:6px!important;
 }
 .gg-auction-card td{
  padding:3px 6px!important;
  height:32px!important;
 }
 .gg-auction-card:nth-child(odd){
  background:#080d12!important;
 }
 .gg-auction-card:nth-child(even){
  background:#142735!important;
 }
 .gg-auction-card[aria-selected="true"]{
  background:#294c60!important;
 }
 .gg-auction-card button{
  display:flex!important;
  align-items:center;
  gap:5px;
  border:0!important;
  background:transparent!important;
  padding:0!important;
  font-size:11px!important;
 }
 .gg-auction-card img,
 .gg-auction-card button>span:first-child{
  width:28px!important;
  height:28px!important;
  object-fit:contain;
 }
 .gg-auction-detail{
  background:#080e14!important;
  border:1px solid #426173!important;
  padding:6px!important;
  display:flex!important;
  flex-direction:column;
  gap:5px!important;
  min-width:0;
  font-size:11px!important;
 }
 .gg-auction-detail button,
 .gg-auction-detail input{
  width:100%!important;
  box-sizing:border-box;
  min-height:25px!important;
  font-size:11px!important;
 }
 .gg-auction-detail img{
  max-width:100%;
  max-height:95px;
  object-fit:contain;
 }
 @media(max-width:650px){
  .gg-auction-table-layout{
   grid-template-columns:minmax(0,1fr) 105px!important;
  }
  .gg-auction-list table{
   min-width:430px;
  }
 }
 `;
 document.head.append(css);
}
const heading=body.querySelector('h2');
if(heading){
 heading.textContent='CASA DE SUBASTAS';
 heading.style.cssText='color:#ffca42;font-size:15px;margin:4px 0 8px';
}
const visual=window.ggShopVisual;
 function itemFor(lot){const category=Object.keys(labels).find(k=>Array.isArray(cat[k])&&cat[k].some(p=>p.id===lot.code));return {category:category||'cpus',item:category?cat[category].find(p=>p.id===lot.code):{id:lot.code}};}
 const run=async data=>{if(busy)return;busy=true;try{await window.gg114Bid({...data,board:d.board,roundStart:d.roundStart,requestId:crypto.randomUUID()});await refresh();await auctionMenu();}catch(e){status.textContent=e.message;}finally{busy=false;}};
 function selectLot(lot){selected=lot;detail.replaceChildren();if(!lot){detail.append(el('p','Selecciona un artículo'));return;}const {category,item}=itemFor(lot);detail.append(visual.art(category,item),el('strong',lot.code+' × '+lot.quantity));const input=el('input');input.type='number';input.min=String(lot.minBid);input.step='1';input.value=String(lot.minBid);input.setAttribute('aria-label','Importe de puja en créditos');detail.append(el('small','Puja mínima: '+fmt(lot.minBid)+' C'),input,button('PUJAR',()=>{const amount=Number(input.value);if(!Number.isSafeInteger(amount)||amount<lot.minBid){status.textContent='Puja insuficiente';return;}if(confirm('¿Confirmar puja de '+fmt(amount)+' créditos?'))run({action:'bid',code:lot.code,amount});}));if(lot.directPrice!==null)detail.append(button('COMPRAR · '+fmt(lot.directPrice)+(lot.currency==='credits'?' C':' U'),()=>{if(confirm('¿Confirmar compra directa de '+lot.code+'?'))run({action:'buy',code:lot.code});}));else detail.append(el('small','Solo puja'));detail.append(refreshButton);for(const r of rows.children)r.setAttribute('aria-selected',String(r.dataset.code===lot.code));}

 function leaderCellV20(lot){
    const cell=el('td',lot.leaderName||'Sin pujas');
    cell.style.color=lot.own?'#51e88a':lot.leaderName?'#e8c45b':'#83929d';
    cell.style.fontWeight=lot.leaderName?'bold':'normal';
    cell.style.overflowWrap='anywhere';
    return cell;
 }

 function drawRows(){rows.replaceChildren();const q=search.value.trim().toLowerCase(),visible=d.lots.filter(l=>(!ownOnly||l.own)&&l.code.toLowerCase().includes(q));for(const lot of visible){const r=el('tr',null,'gg-auction-card');r.dataset.code=lot.code;const {category,item}=itemFor(lot),name=el('td'),pick=button('',()=>selectLot(lot));pick.append(visual.art(category,item),el('span',lot.code+' × '+lot.quantity));name.append(pick);r.append(name,el('td',labels[category]||category),el('td',fmt(lot.amount)+' C'),leaderCellV20(lot),el('td',lot.directPrice===null?'—':fmt(lot.directPrice)+(lot.currency==='credits'?' C':' U')));r.onclick=()=>selectLot(lot);rows.append(r);}selectLot(visible.find(l=>l.code===selected?.code)||visible[0]||null);}
 for(const [own,label] of [[false,'SUBASTA'],[true,'MIS PUJAS LÍDERES']]){const b=button(label,()=>{ownOnly=own;for(const x of tabs.children)x.setAttribute('aria-pressed',String(x===b));drawRows();});b.setAttribute('aria-pressed',String(own===ownOnly));tabs.append(b);}search.oninput=drawRows;drawRows();
 // GG_AUCTION_LIVE_V20
 async function liveAuctionV20(){
    if(!modal?.open||mode!=='Subastas'||!body.contains(rows))return;

    try{
      if(!busy){
        const fresh=await api('auction-cbs?board='+encodeURIComponent(d.board));

        if(!modal?.open||mode!=='Subastas'||!body.contains(rows))return;

        if(!busy&&fresh.board===d.board){
          if(fresh.roundStart!==d.roundStart){
            await auctionMenu();
            return;
          }

          for(const lot of d.lots){
            const updated=fresh.lots.find(x=>x.code===lot.code);
            if(!updated)continue;

            Object.assign(lot,updated);

            const row=Array.from(rows.children).find(x=>x.dataset.code===lot.code);

            if(row){
              row.children[2].textContent=fmt(lot.amount)+' C';
              row.children[3].replaceWith(leaderCellV20(lot));

              if(ownOnly&&!lot.own)row.remove();
            }
          }

          if(ownOnly){
            const query=search.value.trim().toLowerCase();
            const missing=d.lots.some(l=>l.own&&l.code.toLowerCase().includes(query)&&!Array.from(rows.children).some(r=>r.dataset.code===l.code));

            if(missing&&!detail.contains(document.activeElement)){
              drawRows();
            }
          }

          d.credits=fresh.credits;
          d.uridium=fresh.uridium;

          balanceLine.textContent='C '+fmt(d.credits)+'  ·  U '+fmt(d.uridium);
          status.textContent='Créditos: '+fmt(d.credits);

          if(selected){
            const input=detail.querySelector('input[type=number]');

            if(input){
              input.min=String(selected.minBid);

              if(document.activeElement!==input&&Number(input.value)<selected.minBid){
                input.value=String(selected.minBid);
              }
            }

            const minimumLabel=Array.from(detail.querySelectorAll('small')).find(x=>x.textContent.startsWith('Puja mínima:'));

            if(minimumLabel){
              minimumLabel.textContent='Puja mínima: '+fmt(selected.minBid)+' C';
            }
          }
        }
      }
    }catch(e){
      console.warn('Actualizacion de subastas:',e.message);
    }

    if(body.contains(rows))setTimeout(liveAuctionV20,5000);
 }

 setTimeout(liveAuctionV20,5000);
status.textContent='Créditos: '+fmt(d.credits);
 }catch(e){if(modal?.open&&mode==='Subastas')body.replaceChildren(el('p',e.message));}
}
async function stationMenu(mount=body){
 mount.replaceChildren(el('h2','Estaciones CBS'),el('p','Cargando…'));
 try{const d=await api('stations');if(!modal?.open||(mount===body?mode!=='Estaciones CBS':mode!=='Clan'||!mount.isConnected))return;
  mount.replaceChildren(el('h2','Estaciones de batalla de clan'),el('p','20 asteroides · 10 módulos · construcción de 5 a 60 minutos.'));
  if(!d.constructionEnabled)mount.append(el('p','Vista previa: construcción bloqueada hasta completar el combate y la recuperación de módulos.'));
  const summary=el('section',null,'gg-social-summary');summary.append(rewardCards({Asteroides:d.asteroids.length,Libres:d.asteroids.filter(a=>!a.station).length,Propios:d.asteroids.filter(a=>a.station?.owned).length,Módulos:d.inventory.length}));mount.append(summary);const search=el('input');search.type='search';search.placeholder='Buscar mapa o clan…';search.setAttribute('aria-label','Buscar estación');mount.append(search);const grid=el('div',null,'gg13-grid gg-station-grid');
  const run=async data=>{if(busy)return;busy=true;try{await window.gg115CBS({...data,requestId:crypto.randomUUID()});await refresh();if(mount.isConnected)await stationMenu(mount);}catch(e){status.textContent=e.message;}finally{busy=false;}};
  for(const a of d.asteroids){const tile=el('section',null,'gg13-tile gg-station-card'),local=window.gg115Map()===a.map;tile.dataset.search=(a.map+' '+(a.station?.clan_tag||'libre')).toLowerCase();tile.dataset.phase=a.station?.state||'free';const art=el('span','⬡','gg-station-icon');art.setAttribute('aria-hidden','true');tile.append(art);if(local)tile.append(el('small','MAPA ACTUAL'));
   tile.append(el('h3',a.map+' · Asteroide '+a.id.split(':')[1]),el('p','X: '+a.x+' · Y: '+a.y),el('p',a.station?'Clan '+a.station.clan_tag+' · '+({building:'En construcción',vulnerable:'Vulnerable',protected:'Deflector activo'}[a.station.state]||a.station.state):'Libre'));
   if(local)tile.append(button('VOLAR AL ASTEROIDE',()=>{try{window.gg115Travel(a);modal.close();}catch(e){status.textContent=e.message;}}));
   if(a.station?.deflector){tile.append(el('p','Carga: '+fmt(Math.floor(a.station.deflector.charge/60000))+' min'));if(Number(a.station.emergency_until)>Date.now())tile.append(el('p','Reparación de emergencia activa'));}
   if(a.station?.modules?.length){const detail=el('details');detail.append(el('summary','Módulos y estado de combate'));detail.append(window.ggCBSVisual.installed(a.station.modules));for(const m of a.station.modules){const row=el('div');row.append(el('p',m.code+' · PV '+fmt(m.hp)+' · Escudo '+fmt(m.shield)));if(local&&!a.station.owned&&a.station.state==='vulnerable'&&m.hp>0){const fire=button('DISPARAR',async()=>{if(busy)return;busy=true;try{const r=await window.gg116Shot({asteroidId:a.id,slot:m.slot});await stationMenu();status.textContent='Daño confirmado: '+fmt(r.applied);}catch(e){status.textContent=e.message;}finally{busy=false;}});fire.disabled=!d.combatEnabled;row.append(fire);}if(a.station.owned&&d.canManage&&a.station.state!=='building'&&m.hp>0){const repair=button('REPARACIÓN DE EMERGENCIA · 500 U',()=>run({action:'emergency',asteroidId:a.id,slot:m.slot}));repair.disabled=!d.repairEnabled;row.append(repair);}detail.append(row);}tile.append(detail);}
   if(a.station?.owned&&d.canManage&&a.station.state==='protected'){
    const input=el('input');input.type='number';input.min='30';input.max='2880';input.value='30';const lower=button('BAJAR DEFLECTOR',()=>run({action:'lower',asteroidId:a.id,minutes:Number(input.value)}));lower.disabled=!d.constructionEnabled;tile.append(input,lower);
   }
   if(!a.station&&local&&d.canManage){
    const details=el('details');details.append(el('summary','Configurar módulos'));details.append(window.ggCBSVisual.builder({inventory:d.inventory,catalog:d.catalog,enabled:d.constructionEnabled,onBuild:({moduleIds,minutes})=>run({action:'build',asteroidId:a.id,minutes,moduleIds})}));tile.append(details);
   }grid.append(tile);}
  search.oninput=()=>{const q=search.value.trim().toLowerCase();for(const tile of grid.children)tile.hidden=!tile.dataset.search.includes(q);};mount.append(grid,el('p','Módulos disponibles: '+d.inventory.length));if(d.broken?.length){mount.append(el('h3','Módulos recuperados · rotos'));for(const item of d.broken)mount.append(el('p',item.code+' · Nv. '+item.level+' · reparación pendiente'));}
 }catch(e){if(modal?.open&&mode==='Estaciones CBS')mount.replaceChildren(el('p',e.message));}
}
function createBoosterJournal(storage){
 const key=id=>'gg.booster.pending.v232:'+id;
 const valid=(id,r)=>!!id&&r?.expectedAccountId===id&&['buy','activate'].includes(r.action)&&typeof r.code==='string'&&/^[A-Z0-9-]{3,24}$/.test(r.code)&&typeof r.requestId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.requestId);
 return {load(id){try{const r=JSON.parse(storage.getItem(key(id))||'null');return valid(id,r)?r:null;}catch{return null;}},save(id,r){if(!id)throw Error('Cuenta no disponible');if(r===null)storage.removeItem(key(id));else if(valid(id,r))storage.setItem(key(id),JSON.stringify(r));else throw Error('Solicitud inválida');}};
}
const boosterJournal=createBoosterJournal({getItem:k=>sessionStorage.getItem(k),setItem:(k,v)=>sessionStorage.setItem(k,v),removeItem:k=>sessionStorage.removeItem(k)});
let boosterView=0,showAllBoosters=true,applyBoosterTimes=null;
window.addEventListener('gg:boosterTimes',e=>applyBoosterTimes?.(e.detail));
async function boosterMenu(){
 const generation=++boosterView,accountId=state?.accountId,current=()=>modal?.open&&mode==='Boosters'&&generation===boosterView&&state?.accountId===accountId;
 body.replaceChildren(el('h2','Boosters'),el('p','Cargando…'));
 try{const d=await api('boosters');if(!current())return;const pending=boosterJournal.load(accountId);
  const filter=el('input');filter.type='checkbox';filter.checked=showAllBoosters;
  const caption=el('label',null,'gg-boost-filter');caption.append(filter,document.createTextNode('Mostrar todos los potenciadores'));
  const grid=el('div',null,'gg-boost-list'),empty=el('p','Sin potenciadores activos.');
  body.replaceChildren(el('h2','Potenciadores'),caption,grid,empty);
  if(pending)body.insertBefore(el('p','Operación pendiente: '+pending.code),grid);
  const names={damage:'Daño',xp:'Experiencia',honor:'Honor',hp:'Vida',repair:'Reparación',box:'Recursos',shield:'Escudo'};
  const rows=[],active={...d.active};let origin=performance.now(),serverNow=d.now;
  function tick(){
   const now=serverNow+performance.now()-origin;let visible=0;
   for(const {item,tile,time} of rows){
    const seconds=Math.max(0,Math.ceil(((active[item.code]||0)-now)/1000));
    const text=seconds?[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':'):'Inactivo';
    if(time.textContent!==text)time.textContent=text;
    tile.dataset.active=String(seconds>0);
    tile.hidden=!showAllBoosters&&!seconds&&pending?.code!==item.code;
    if(!tile.hidden)visible++;
   }
   empty.hidden=visible>0;
  }
  filter.onchange=()=>{showAllBoosters=filter.checked;tick();};
  for(const item of d.catalog){
   const tile=el('section',null,'gg-boost-row'),info=el('div'),time=el('span',null,'gg-boost-clock');
   const stock=item.premium?(d.stock[item.code]||0)+(d.stock[item.legacy]||0):0;
   const effects=Object.entries(item.effects).map(([key,v])=>'+'+Math.round(v*100)+'% '+names[key]);
   if(item.rewardKind)effects.push('+'+Math.round((item.multiplier-1)*100)+'% recompensas');
   if(item.premium)effects.push('Beneficios Premium');
   for(const v of Object.values(item.shared))effects.push('Aliados +'+Math.round(v*100)+'%');
   info.append(el('strong',item.name),el('span',effects.join(' · ')),time);
   if(stock)info.append(el('small','Reserva Premium: '+Math.floor(stock/3600)+' h'));
   tile.title=item.code;tile.append(window.ggShopVisual.boosterArt(item),info);rows.push({item,tile,time});
   const run=async action=>{if(busy||!current()||!accountId)return;const saved=boosterJournal.load(accountId);if(saved&&(saved.code!==item.code||saved.action!==action)){status.textContent='Confirma primero la operación pendiente';return;}const req=saved||{action,code:item.code,requestId:crypto.randomUUID(),expectedAccountId:accountId};busy=true;let message='';try{boosterJournal.save(accountId,req);await window.gg112Booster(req);boosterJournal.save(accountId,null);message=action==='buy'?'Compra confirmada: booster activo':'Activación confirmada';if(current())await refresh();}catch(e){if(e.retryable===false){try{boosterJournal.save(accountId,null);}catch{}}message=e.message;}finally{busy=false;if(current()){await boosterMenu();if(modal?.open&&mode==='Boosters'&&state?.accountId===accountId&&message)status.textContent=message;}}};
   if(item.price){const buy=button(pending?.code===item.code&&pending.action==='buy'?'CONFIRMAR COMPRA PENDIENTE':'+'+Math.floor(item.seconds/3600)+' h · '+fmt(item.price)+' U',()=>run('buy'));buy.title='Comprar '+item.name;buy.disabled=!!pending&&!(pending.code===item.code&&pending.action==='buy');tile.append(buy);}
   const activate=button('ACTIVAR TIEMPO',()=>run('activate'));activate.disabled=pending?!(pending.code===item.code&&pending.action==='activate'):stock<=0||(!!item.premium&&!d.premiumActivationEnabled);if(pending?.code===item.code&&pending.action==='activate')activate.textContent='CONFIRMAR ACTIVACIÓN PENDIENTE';if(item.premium&&!d.premiumActivationEnabled&&!(pending?.code===item.code&&pending.action==='activate'))activate.textContent='TIEMPO RESERVADO';if(stock>0||(pending?.code===item.code&&pending.action==='activate'))tile.append(activate);grid.append(tile);
  }
  tick();status.textContent='Uridium: '+fmt(d.balance.uridium);
  const update=payload=>{if(!current())return;Object.assign(active,payload.active);serverNow=payload.now;origin=performance.now();tick();};
  applyBoosterTimes=update;
  const timer=setInterval(()=>{if(current())tick();else{clearInterval(timer);if(applyBoosterTimes===update)applyBoosterTimes=null;}},1000);
 }catch(e){if(modal?.open&&mode==='Boosters')body.replaceChildren(el('p',e.message));}
}
function mineMenu(){
 body.replaceChildren(el('h2','Minas'),el('p','Armado: 1 segundo · Recarga compartida: 60 segundos'));
 const details={'ACM-01':'Daño de área 20 %','DDM-01':'Casco -20 %','SABM-01':'Escudo -15 %','SLM-01':'Velocidad -50 % durante 5 s','EMPM-01':'Revela camuflaje normal'};
 const grid=el('div',null,'gg13-grid');
 for(const m of cat.mines||[]){const tile=el('section',null,'gg13-tile'),n=Number(state.ammo.find(a=>a.code===m.id)?.quantity||0);tile.append(el('h3',m.id),el('p',details[m.id]),el('p',fmt(n)+' disponibles'));
 const b=button('COLOCAR',async()=>{if(busy)return;busy=true;try{await window.gg18Mine(m.id);modal.close();}catch(e){status.textContent=e.message;}finally{busy=false;}});b.disabled=n===0;tile.append(b);grid.append(tile);}
 const emp=el('section',null,'gg13-tile'),stock=Number(state.ammo.find(a=>a.code==='EMP')?.quantity||0);emp.append(el('h3','EMP-01'),el('p','Limpia efectos negativos y rompe la selección enemiga durante 5 s · recarga propia 35 s'),el('p',fmt(stock)+' disponibles · tecla E'));const fire=button('ACTIVAR EMP',async()=>{if(busy)return;busy=true;try{await window.gg110Emp();modal.close();}catch(e){status.textContent=e.message;}finally{busy=false;}});fire.disabled=stock===0;emp.append(fire);grid.append(emp);
 body.append(grid);
}
let abilityRefresh=null,adminRefresh=null;
window.addEventListener('gg18:abilityState',e=>{if(modal?.open&&mode==='Habilidades')abilityRefresh?.(e.detail);if(modal?.open&&mode==='Controlador')adminRefresh?.(e.detail);});
function abilityMenu(){
 const p=window.gg15Pilot?.();body.replaceChildren(el('h2','Habilidades'));
 if(!p){body.append(el('p','Entra en una partida.'));return;}

 const select=el('select');select.setAttribute('aria-label','Habilidad');
 const available=hangarAbilities207(p.ship,p.design);
 if(p.godAllowed)available.unshift(['admin-kami','Kamikaze administrador (10 millones)']);
 for(const [id,name] of available){const option=el('option',name);option.value=id;select.append(option);}
 if(!available.length){body.append(el('p','Este casco no dispone de habilidades propias.'));return;}
 const activate=button('Activar',async()=>{
  if(select.value==='admin-kami'){window.ggAdminKamikaze?.();return;}
  activate.disabled=true;
  try{await window.gg18Ability(select.value);}catch(e){status.textContent=e.message;}
  finally{abilityRefresh(window.gg15Pilot?.());}
 });
 abilityRefresh=q=>{
  const skill=q?.abilities?.[select.value],now=Date.now();
  activate.disabled=select.value!=='admin-kami'&&(!q||q.jamUntil>now||skill?.readyAt>now||skill?.until>now);abilityInfoRC104(info,activate,available,select.value,skill,now);
 };
 select.onchange=()=>abilityRefresh(window.gg15Pilot?.());
 const info=el('p','');info.style.cssText='margin:8px 0;font-size:12px;opacity:.9';body.append(select,info,activate);abilityRefresh(p);
}
function adminController(){
 const p=window.gg15Pilot?.();body.replaceChildren();adminRefresh=null;
 if(!p?.godAllowed){body.append(el('p','Acceso reservado.'));return;}
 const style=el('style',`
 .gg13 .gg-control143{max-width:700px;margin:auto;padding:18px;border:1px solid #655634;border-radius:12px;background:#17191d;color:#f4f2ec}
 .gg13 .gg-control143 h2{margin:0 0 5px;color:#efd38f;font-size:19px}
 .gg13 .gg-control143 h3{margin:0;font-size:15px;color:#f4f2ec}
 .gg13 .gg-control143 p{margin:4px 0;color:#aeb3bc;font-size:12px;line-height:1.45}
 .gg13 .gg-control143 .gc-row{display:grid;grid-template-columns:26px minmax(0,1fr) auto;align-items:center;gap:11px;padding:13px 0;border-top:1px solid #34363b}
 .gg13 .gg-control143 .gc-icon{color:#d7b35f;font-size:22px;text-align:center}
 .gg13 .gg-control143 .gc-switch{display:flex;gap:7px;align-items:center;justify-content:flex-end;min-width:98px;border:0;background:transparent;box-shadow:none;padding:4px;color:#bfc4cb;font-size:11px}
 .gg13 .gg-control143 .gc-track{display:block;width:44px;height:23px;border:1px solid #777b84;border-radius:15px;background:#35383e;padding:2px;box-sizing:border-box}
 .gg13 .gg-control143 .gc-knob{display:block;width:17px;height:17px;border-radius:50%;background:#d1d5db;transition:transform .16s}
 .gg13 .gg-control143 [aria-checked=true]{color:#83e1ab}
 .gg13 .gg-control143 [aria-checked=true] .gc-track{background:#237346;border-color:#62c68b}
 .gg13 .gg-control143 [aria-checked=true] .gc-knob{transform:translateX(20px);background:#fff}
 .gg13 .gg-control143 button:disabled{opacity:.48;cursor:not-allowed}
 .gg13 .gg-control143 .gc-action{font-size:11px;white-space:normal;max-width:130px;padding:8px;color:#f2d68f;border:1px solid #8b7440;border-radius:6px;background:#25231d;text-decoration:none;text-align:center}
 .gg13 .gg-control143 .gc-map{display:flex;flex-wrap:wrap;gap:8px;padding:0 0 12px 37px}
 .gg13 .gg-control143 .gc-map select{min-width:140px;flex:1}
 .gg13 .gg-control143 .gc-status{min-height:19px;color:#f2d68f}
 @media(max-width:470px){.gg13 .gg-control143{padding:10px}.gg13 .gg-control143 .gc-row{gap:7px;grid-template-columns:20px minmax(0,1fr) auto}.gg13 .gg-control143 .gc-switch{min-width:70px}.gg13 .gg-control143 .gc-action{max-width:95px}.gg13 .gg-control143 .gc-map{padding-left:27px}}
 `);
 const panel=el('section',null,'gg-control143'),feedback=el('p','','gc-status');feedback.setAttribute('role','status');
 panel.append(el('h2','GOLD GAMING · CONTROLADOR'),el('p','Cuenta autorizada: '+p.name+' · Herramientas de prueba'),feedback);body.append(style,panel);
 let allowed=true;const switches=[];let mapReady=false;
 function announce(message){if(panel.isConnected){feedback.textContent=message;status.textContent=message;}}
 function row(icon,title,description,action){const root=el('div',null,'gc-row'),symbol=el('span',icon,'gc-icon'),copy=el('div');symbol.setAttribute('aria-hidden','true');copy.append(el('h3',title),el('p',description));root.append(symbol,copy,action);panel.append(root);}
 function toggle(icon,title,description,key,request){
  let value=!!p[key];const b=button('',async()=>{if(busy||!allowed)return;busy=true;sync();try{const result=await request(!value);value=result===true;draw();announce(title+(value?' activado':' desactivado'));}catch(e){announce(e.message);}finally{busy=false;sync();}});
  b.className='gc-switch';b.setAttribute('role','switch');b.setAttribute('aria-label',title);const label=el('span'),track=el('span',null,'gc-track');track.append(el('span',null,'gc-knob'));b.append(label,track);
  function draw(){const state=String(value);if(b.getAttribute('aria-checked')!==state)b.setAttribute('aria-checked',state);const word=value?'ACTIVO':'OFF';if(label.textContent!==word)label.textContent=word;}
  switches.push({b,update(q){value=!!q[key];draw();}});row(icon,title,description,b);draw();
 }
 toggle('◇','Modo DIOS','Inmunidad al daño de NPC y pilotos. Se reinicia al cerrar sesión.','godMode',v=>window.gg17God(v));
 toggle('⊕','Daño de un golpe','Elimina NPC de un disparo. No afecta a pilotos ni jefes protegidos.','oneShot',v=>window.ggAdminOneShot(v));
 const mapBox=el('div',null,'gc-map'),pick=el('select');pick.setAttribute('aria-label','Mapa de destino');mapBox.hidden=true;mapBox.style.display='none';
 const mapToggle=button('Elegir mapa',()=>{if(busy||!allowed)return;mapBox.hidden=!mapBox.hidden;mapBox.style.display=mapBox.hidden?'none':'flex';mapToggle.setAttribute('aria-expanded',String(!mapBox.hidden));if(!mapBox.hidden)pick.focus();});mapToggle.className='gc-action';mapToggle.setAttribute('aria-expanded','false');
 row('◎','Salto de mapa','Selecciona un sector y confirma el salto administrativo.',mapToggle);
 const jump=button('Saltar',async()=>{if(busy||!allowed||!mapReady||!pick.value)return;busy=true;sync();try{const result=await window.ggAdminMapJump(pick.value);announce('Salto confirmado: '+result.map);modal.close();}catch(e){announce(e.message);}finally{busy=false;sync();}});jump.className='gc-action';mapBox.append(pick,jump);panel.append(mapBox);pick.onchange=sync;
 const gateBox=el('div',null,'gc-map'),gatePick=el('select');
 gatePick.setAttribute('aria-label','Puerta galactica activa');gatePick.hidden=true;
 const gateAction=button('Entrar',async()=>{
  if(busy||!allowed)return;
  busy=true;gateAction.disabled=true;
  try{
   const visiting=gateAction.dataset.visiting==='1';
   await window.ggAdminGateVisit(visiting?{action:'leave'}:{action:'visit',id:gatePick.value});
   modal.close();
  }catch(error){announce(error.message);}finally{busy=false;gateAction.disabled=false;}
 });
 gateAction.className='gc-action';gateAction.hidden=true;
 const gates=button('Ver puertas',async()=>{
  if(busy||!allowed)return;
  try{
   const list=await window.ggAdminGateVisit({action:'list'});
   gatePick.replaceChildren();
   for(const gate of list.gates){
    const option=el('option',gate.name+' | '+gate.gate.toUpperCase()+' | Oleada '+gate.wave);
    option.value=gate.id;gatePick.append(option);
   }
   gatePick.hidden=list.visiting||!list.gates.length;
   gateAction.hidden=!list.visiting&&!list.gates.length;
   gateAction.dataset.visiting=list.visiting?'1':'0';
   gateAction.textContent=list.visiting?'Volver al mapa':'Entrar';
   if(gateAction.hidden)announce('No hay puertas activas.');
  }catch(error){announce(error.message);}
 });
 gates.className='gc-action';
 row('+','Puertas galacticas','Ayuda contra NPC en la puerta de otro piloto. El progreso se guarda para su dueño.',gates);
 gateBox.append(gatePick,gateAction);panel.append(gateBox);
 const kami=button('Detonar',()=>{if(!allowed||busy)return;const original=document.querySelector('.gg-pet-kami');if(!original||original.disabled){announce('Activa el P.E.T. y equipa el módulo Kamikaze primero.');return;}original.click();announce('Solicitud enviada al P.E.T.; revisa el aviso del juego.');});kami.className='gc-action';
 row('ϟ','Kamikaze especial','Detonación de prueba. Requiere P.E.T. y módulo disponible.',kami);
 const link=el('a','Abrir panel','gc-action');link.href='/admin';link.target='_blank';link.rel='noopener noreferrer';row('⚙','Control de eventos','Uridium ×2, Galaxy Gates y programación. Acceso administrativo protegido.',link);
 function sync(){for(const item of switches)item.b.disabled=busy||!allowed;mapToggle.disabled=busy||!allowed;pick.disabled=busy||!allowed||!mapReady;jump.disabled=busy||!allowed||!mapReady||!pick.value;kami.disabled=busy||!allowed;link.hidden=!allowed;}
 const placeholder=el('option','Cargando mapas…');placeholder.value='';pick.append(placeholder);sync();
 window.ggAdminMapList().then(r=>{if(!panel.isConnected||!allowed)return;placeholder.textContent='Selecciona un mapa';for(const map of r.maps){const option=el('option',map+(map===r.current?' · actual':''));option.value=map;option.disabled=map===r.current;pick.append(option);}mapReady=true;sync();}).catch(e=>{if(panel.isConnected){placeholder.textContent='Mapas no disponibles';announce(e.message);}});
 adminRefresh=q=>{if(!panel.isConnected)return;allowed=!!q?.godAllowed;if(!allowed){panel.hidden=true;modal.close();return;}if(!busy){for(const item of switches)item.update(q);sync();}};
}

const oreColors={prometium:'#f36a42',endurium:'#8dc7e7',terbium:'#d7d75a',prometid:'#f2addc',duranium:'#73e0ab',promerium:'#ffbc52',seprom:'#b38bff',xenomit:'#c1e2ef',paladio:'#b3d2f1'};
function oreCard(code,count){const tile=el('section',null,'gg-ore-card');const art=String(code).toLowerCase()==='xenomit'?el('img',null,'gg-mineral-art'):el('span',null,'gg-mineral-art');if(art.tagName==='IMG'){art.src='./retro/rc8500/f7072.png?v=8500';art.alt='Xenomita';art.style.cssText='width:63px;height:63px;object-fit:contain;background:none;';}art.style.setProperty('--mineral-color',oreColors[code]||'#92a9c1');if(art.tagName!=='IMG')art.append(el('span'),el('span'),el('span'));art.setAttribute('aria-hidden','true');tile.append(el('strong',code.charAt(0).toUpperCase()+code.slice(1)),art,el('b',fmt(count||0)));tile.title=code+' · '+fmt(count||0)+' disponibles';return tile;}
function refineryTabs(current){const nav=el('div',null,'gg-pilot-tabs');for(const [key,label] of [['Refinación','REFINERÍA'],['Potenciación','MEJORAR']]){const b=button(label,()=>{if(busy||mode===key)return;mode=key;if(key==='Potenciación')upgradeMenu();else mineralMenu(key);});b.setAttribute('aria-pressed',String(current===key));nav.append(b);}return nav;}
async function upgradeMenu(){
 body.replaceChildren(el('h2','Refinado'),el('p','Cargando minerales…'));
 try{let data=await api('upgrades'),cargo=(await api('minerals')).cargo,selectedCode=null;
 function draw(){if(!modal.open||mode!=='Potenciación')return;body.replaceChildren(el('h2','Refinado'),refineryTabs('Potenciación'));
 const raw=el('div',null,'gg-ore-row');for(const code of ['prometium','endurium','terbium','xenomit','paladio'])raw.append(oreCard(code,cargo[code]));body.append(el('h3','Materias primas / Recursos'),raw);
 const refined=el('div',null,'gg-ore-row'),targets=el('div',null,'gg-ore-row gg-upgrade-targets'),selection=el('div',null,'gg-ore-selection');body.append(el('small','Arrastra un mineral sobre el equipo o selecciónalo y pulsa el equipo.'),refined,targets,selection);
 function choose(code){selectedCode=code;for(const x of refined.children)x.dataset.selected=String(x.dataset.code===code);}
 for(const code of ['prometid','duranium','promerium','seprom']){const tile=oreCard(code,cargo[code]),pick=button('Seleccionar',()=>choose(code));pick.disabled=!(cargo[code]>0);tile.dataset.code=code;tile.dataset.selected=String(code===selectedCode);tile.draggable=cargo[code]>0;tile.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',code);choose(code);});tile.append(pick);refined.append(tile);}
 const names={laser:'Láseres',rocket:'Cohetes',speed:'Generadores',shield:'Escudos'},artCodes={laser:['lasers','LF-4'],rocket:['rockets','PLT-2021'],speed:['generators','G3N-7900'],shield:['shields','SG3N-B02']};
 function configure(slot,code){selection.replaceChildren();if(!data.bonus[code]?.[slot]){selection.append(el('small','Mineral incompatible con este equipo.'));return;}const n=cargo[code]||0,active=data.upgrades[slot];if(active?.rounds>0&&active.code!==code){selection.append(el('small','Agota primero el mineral activo.'));return;}if(n<1){selection.append(el('small','No tienes mineral disponible.'));return;}const q=el('input');q.type='number';q.min='1';q.max=String(Math.min(n,1000000));q.step='1';q.value='1';q.setAttribute('aria-label','Cantidad de mineral');const b=button('CARGAR',async()=>{if(busy||!q.checkValidity())return;busy=true;b.disabled=true;try{data=await window.gg18Charge({slot,code,quantity:Number(q.value),requestId:crypto.randomUUID()});cargo=(await api('minerals')).cargo;status.textContent='Mineral cargado';draw();}catch(e){status.textContent=e.message;}finally{busy=false;b.disabled=false;}});selection.append(el('strong',code+' → '+names[slot]),el('small','+'+Math.round((data.bonus[code][slot]-1)*100)+' % · 10 rondas por mineral'),q,b);}
 for(const slot of data.slots){const active=data.upgrades[slot],tile=el('section',null,'gg-ore-card gg-upgrade-target'),[category,id]=artCodes[slot]||['cpus',slot],item=cat[category]?.find?.(x=>x.id===id)||{id};const b=button('',()=>{if(selectedCode)configure(slot,selectedCode);else selection.replaceChildren(el('small','Selecciona primero un mineral.'));});b.append(window.ggShopVisual.art(category,item),el('strong',names[slot]));tile.append(b,el('b',active?.rounds>0?fmt(active.rounds)+' rondas':'Sin mejora'),el('small',active?.rounds>0?active.code+' · +'+Math.round(((data.bonus[active.code]?.[slot]||1)-1)*100)+' %':'—'));tile.title=active?.rounds>0?active.code+' · '+fmt(active.rounds)+' rondas restantes':'Sin mineral activo';tile.addEventListener('dragover',e=>e.preventDefault());tile.addEventListener('drop',e=>{e.preventDefault();const code=e.dataTransfer.getData('text/plain');if(Object.hasOwn(data.bonus,code)){choose(code);configure(slot,code);}});targets.append(tile);}body.append(button('ACTUALIZAR',()=>{if(!busy)upgradeMenu();}));
 }draw();
 }catch(e){if(modal?.open&&mode==='Potenciación')body.append(el('p',e.message));}
}
let skylabSelected='solar',skylabAutoRefine=false;
async function mineralMenu(tab){
 body.replaceChildren(el('h2',tab),el('p','Cargando recursos…'));
 try{let data=await api('minerals'),stationData=await api('stations').catch(()=>null);
 const pilot=window.gg15Pilot?.(),ownStation=stationData?.combatEnabled&&pilot?stationData.asteroids.find(a=>a.map===window.gg115Map?.()&&a.station?.owned&&a.station.state!=='building'&&Math.hypot(pilot.x-a.x,pilot.y-a.y)<=250):null;
 function draw(){
  if(!modal.open||!['Skylab','Refinación','Comercio'].includes(mode))return;
  body.replaceChildren(el('h2',tab));
  const nav=el('div',null,'gg-mission-tabs');for(const name of ['Skylab','Refinación','Comercio']){const b=button(name,()=>{if(busy)return;tab=name;mode=name;draw();});b.setAttribute('aria-pressed',String(tab===name));nav.append(b);}body.append(nav);if(tab==='Refinación')body.append(refineryTabs('Refinación'));
  const cargo=el('section',null,'gg-social-summary');const cargoMeter=el('progress');cargoMeter.max=Math.max(1,data.capacity);cargoMeter.value=data.cargoUsed;cargoMeter.setAttribute('aria-label','Ocupación de bodega');cargo.append(el('strong','Bodega '+fmt(data.cargoUsed)+' / '+fmt(data.capacity)),cargoMeter,el('small','Xenomit sin peso'));body.append(cargo);
  async function run(action,fields){if(busy)return;busy=true;try{data=action==='cbs-sell'?await window.gg120Sell({...fields,asteroidId:ownStation.id,requestId:crypto.randomUUID()}):await api('minerals',{action,...fields,requestId:crypto.randomUUID()});state.balance=data.balance;status.textContent=balance();draw();}catch(e){status.textContent=e.message;}finally{busy=false;}}
  function quantity(max,step=1){const n=el('input');n.type='number';n.min=step;n.max=Math.max(0,max);n.step=step;n.value=step;n.style.width='95px';return n;}
  function qtyButton(tile,label,action,code,max,step=1,extra=()=>({})){const q=quantity(max,step),b=button(label,()=>{if(q.checkValidity())run(action,{code,quantity:Number(q.value),...extra()});});b.disabled=max<step;tile.append(q,b);}
  const grid=el('div',null,'gg13-grid gg-mineral-grid');const colors={prometium:'#e76c53',endurium:'#72b7e8',terbium:'#e6c96c',prometid:'#bd90df',duranium:'#73d4b5',promerium:'#d6b471',seprom:'#7fd1ed',xenomit:'#c1e2ef',paladio:'#9dc2f1'};function mineralTile(code){const tile=el('section',null,'gg13-tile gg-mineral-card');const art=String(code).toLowerCase()==='xenomit'?el('img',null,'gg-mineral-art'):el('span',null,'gg-mineral-art');if(art.tagName==='IMG'){art.src='./retro/rc8500/f7072.png?v=8500';art.alt='Xenomita';art.style.cssText='width:63px;height:63px;object-fit:contain;background:none;';}art.style.setProperty('--mineral-color',colors[code]||'#92a9c1');if(art.tagName!=='IMG')art.append(el('span'),el('span'),el('span'));art.setAttribute('aria-hidden','true');tile.append(art);return tile;}
  if(tab==='Skylab'){
   const dashboard=el('section',null,'gg-skylab'),stocks=el('div',null,'gg-skylab-stock');
   const diagram=el('div',null,'gg-skylab-diagram'),left=el('div'),right=el('div');
   const core=el('div',null,'gg-skylab-core'),detail=el('section',null,'gg-skylab-detail');
   const names={solar:'Energía solar',basic:'Módulo Base',storage:'Almacén',transport:'Transporte',
    prometium:'Recolector Prometium',endurium:'Recolector Endurium',terbium:'Recolector Terbium',
    prometid:'Refinería Prometid',duranium:'Refinería Duranium',promerium:'Refinería Promerium',
    seprom:'Refinería Seprom',xenomit:'Módulo Xenomit'};
   const resources=['prometium','endurium','terbium','prometid','duranium','xenomit','promerium','seprom'];
   const controls=new Map(),auto=el('input');
   auto.type='checkbox';auto.disabled=!data.premium;auto.checked=skylabAutoRefine&&data.premium;
   auto.onchange=()=>{skylabAutoRefine=auto.checked;};
   for(const code of resources){
    const stock=data.lab.stock[code]||0,limit=data.limits[code]||0;
    const chip=button('',()=>selectModule(code)),meter=el('progress');
    chip.style.setProperty('--ore',colors[code]);meter.max=Math.max(1,limit);meter.value=stock;
    meter.setAttribute('aria-label','Almacén de '+code);
    chip.append(el('strong',code),el('span',fmt(stock)+' / '+fmt(limit)),meter);
    stocks.append(chip);
   }
   for(const code of ['solar','basic','storage','transport','prometium','endurium','terbium','prometid','duranium','xenomit','promerium','seprom']){
    const control=button('',()=>selectModule(code));
    const production=Object.hasOwn(data.lab.enabled,code);
    control.append(el('strong',names[code]),el('small','Nv. '+data.lab.levels[code]+
     (production?' · '+(data.lab.enabled[code]?fmt(data.rates[code]||0)+'/h':'Apagado'):'')));
    // GG_SKYLAB_PARALLEL_RC172
    const construction=data.lab.upgrades?.[code]||
     (data.lab.upgrade?.code===code?data.lab.upgrade:null);

    if(construction){

     const status=el('small',
      'MEJORANDO A NV. '+construction.nextLevel
     );

     status.style.color='#e8bd62';
     control.append(status);

     const timer=el('small');

     const updateTimer=()=>{
      const seconds=Math.max(0,Math.ceil(
       (construction.readyAt-Date.now())/1000
      ));
      timer.textContent=
       Math.floor(seconds/3600)+':'+
       String(Math.floor(seconds/60)%60).padStart(2,'0')+':'+
       String(seconds%60).padStart(2,'0');
     };

     updateTimer();
     control.append(timer);

     const interval=setInterval(()=>{
      if(!control.isConnected){
       clearInterval(interval);
       return;
      }
      updateTimer();
     },1000);

     control.style.borderColor='#c4a35c';

    }

    controls.set(code,control);
    (['solar','storage','transport','prometium','endurium','terbium'].includes(code)?left:right).append(control);
   }
   core.setAttribute('aria-hidden','true');
   core.append(el('i'),el('i'),el('i'),el('i'),el('i'));
   diagram.append(left,core,right);
   const power=el('div',null,'gg-skylab-power'),meter=el('progress');
   meter.max=Math.max(1,data.metrics.power);meter.value=data.metrics.used;
   meter.setAttribute('aria-label','Consumo energético');
   power.append(el('strong','Energía '+fmt(data.metrics.used)+' / '+fmt(data.metrics.power)),
    meter,el('span','Rendimiento '+fmt(Math.round(data.metrics.efficiency*100))+' %'));
   function selectModule(code){
    skylabSelected=code;
    for(const [key,control] of controls)control.setAttribute('aria-pressed',String(key===code));
    detail.replaceChildren(el('h3',names[code]),el('small','Nivel '+data.lab.levels[code]));
    const upgrade=data.lab.upgrades?.[code]||
     (data.lab.upgrade?.code===code?data.lab.upgrade:null),
     quote=data.upgradeQuotes?.[code];
    if(upgrade){
     detail.append(el('span',names[upgrade.code]+' · Nv. '+upgrade.nextLevel+
      ' · Lista a las '+new Date(upgrade.readyAt).toLocaleTimeString('es-CL')));
    }else if(quote){
     const summary='Nivel '+quote.nextLevel+' · '+fmt(quote.credits)+' créditos · '+fmt(quote.durationMs/60000)+' min';
     const start=button('Subir de nivel',()=>{
      if(!busy&&confirm(names[code]+': '+summary+(minerals?' · '+minerals:'')))run('upgrade-module',{code,nextLevel:quote.nextLevel});
     });
     const upgradeResources=Object.entries(quote.resources||{});
     const missing=upgradeResources.some(([ore,quantity])=>(data.lab.stock[ore]||0)<quantity);
     const minerals=upgradeResources.map(([ore,quantity])=>ore+': '+fmt(data.lab.stock[ore]||0)+' / '+fmt(quantity)).join(' · ');
     // GG_SKYLAB_RC171
     const baseLevel=Number(data.lab.levels.basic);
     const baseBlocked=code!=='basic'&&Number(quote.nextLevel)>baseLevel;
     start.disabled=baseBlocked||missing||Number(data.balance.credits)<quote.credits;
     start.title=baseBlocked?'Sube primero el modulo Base':missing?'Materiales insuficientes':Number(data.balance.credits)<quote.credits?'Creditos insuficientes':'Mejorar modulo';
     detail.append(el('span',summary));
     if(minerals)detail.append(el('small','Almacén / requerido: '+minerals));
     if(baseBlocked)detail.append(el('strong','Primero sube el Modulo Base al nivel '+quote.nextLevel));
     if(missing)detail.append(el('small','Materiales insuficientes'));
     if(Number(data.balance.credits)<quote.credits)detail.append(el('small','Creditos insuficientes'));
     if(code!=='basic')detail.append(el('small','Nivel maximo actual permitido: '+baseLevel));
     detail.append(start);
    }else if(data.lab.levels[code]>=20){
     detail.append(el('span','Nivel máximo'));
    }
    if(resources.includes(code)){
     const enabled=data.lab.enabled[code],stock=data.lab.stock[code]||0;
     detail.append(el('span',fmt(stock)+' / '+fmt(data.limits[code])+' en almacén'),
      button(enabled?'Apagar':'Activar',()=>run('toggle',{code,enabled:!enabled})));
     qtyButton(detail,'Transportar','transfer',code,data.lab.shipment?0:
      Math.min(stock,code==='xenomit'?1000000:Math.max(0,data.capacity-data.cargoUsed)),1,()=>({autoRefine:auto.checked}));
    }else if(code==='transport'){
     const label=el('label',' Autorrefinar la bodega al entregar');label.prepend(auto);
     detail.append(el('span',data.premium?'6 min por cada 100 unidades':'12 min por cada 100 unidades'),label);
    }else if(code==='storage'){
     detail.append(el('span','Capacidades por recurso en la barra superior.'));
    }else if(code==='solar'){
     detail.append(el('span',fmt(data.metrics.power)+' de capacidad energética'));
    }
   }
   const shipment=data.lab.shipment,last=data.lab.lastDelivery;
   const transport=el('p',shipment?shipment.code+' · '+fmt(shipment.quantity)+' · '+
    (shipment.blocked?'Libera espacio en bodega':new Date(shipment.readyAt).toLocaleString('es-CL')):
    last?'Última entrega: '+fmt(last.quantity)+' '+last.code+' · Refinado: '+fmt(last.fee)+' créditos':'Sin transporte activo.');
   const countRC172=Object.keys(data.lab.upgrades||{}).length;

   const constructionSummary=el('p',
    'Construcciones activas: '+countRC172+' / 12'
   );

   constructionSummary.style.color='#e8bd62';

   dashboard.append(
    stocks,power,constructionSummary,
    diagram,detail,transport
   );
   body.append(dashboard);
   selectModule(skylabSelected);
   const activeUpgradesRC172=Object.values(
    data.lab.upgrades||(
     data.lab.upgrade?{legacy:data.lab.upgrade}:{}
    )
   );

   if(activeUpgradesRC172.length){
    const refreshUpgrade=()=>{
     if(!dashboard.isConnected||!modal?.open||mode!=='Skylab')return;
     if(busy){setTimeout(refreshUpgrade,500);return;}
     mineralMenu('Skylab');
    };
    setTimeout(refreshUpgrade,Math.max(
     0,
     Math.min(...activeUpgradesRC172.map(x=>x.readyAt))-Date.now()
    )+100);
   }
  }else if(tab==='Refinación'){
   const tree=el('div',null,'gg-refine-tree');const graph=el('div',null,'gg-refine-lines');graph.setAttribute('aria-hidden','true');graph.innerHTML='<svg viewBox="0 0 600 420" preserveAspectRatio="none"><path d="M100 60 L220 190 M300 60 L220 190 M300 60 L380 190 M500 60 L380 190 M220 190 L300 350 M380 190 L300 350 M540 190 L300 350" fill="none" stroke="#8297a6" stroke-width="2"/></svg>';tree.append(graph);
   for(const [code,col,row] of [['prometium',1,1],['endurium',3,1],['terbium',5,1],['prometid',2,2],['duranium',4,2],['xenomit',6,2],['promerium',3,3]]){const tile=oreCard(code,data.cargo[code]);tile.style.gridColumn=String(col);tile.style.gridRow=String(row);const r=data.recipes[code];if(r&&!r.premium&&code!=='xenomit'){tile.title=Object.entries(r.inputs).map(([k,n])=>k+' × '+n).join(' + ')+' · '+fmt(r.fee)+' créditos/u';const max=Math.min(r.fee?Math.floor(Number(data.balance.credits)/r.fee):1000000,...Object.entries(r.inputs).map(([k,n])=>Math.floor((data.cargo[k]||0)/n)),1000000);qtyButton(tile,'REFINAR','refine',code,max);}tree.append(tile);}body.append(tree);
  }else{
   body.append(el('p','Venta en mapas con base. Honor '+fmt(data.honor)+'. Paladio se cambia en 5-2.'));if(ownStation)body.append(el('p','Comercio de tu estación CBS: +10 % de créditos.'));
   for(const [code,price] of Object.entries(data.prices)){const tile=mineralTile(code),n=data.cargo[code]||0;tile.append(el('h3',code.toUpperCase()),el('p',fmt(n)+' disponibles'),el('p','Precio base '+fmt(price)+' créditos/u'));qtyButton(tile,'VENDER','sell',code,n);if(ownStation)qtyButton(tile,'VENDER CBS +10%','cbs-sell',code,n);grid.append(tile);}
   const tile=mineralTile('paladio');tile.append(el('h3','PALADIO'),el('p',fmt(data.cargo.paladio||0)+' · 10 = 1 energía'));qtyButton(tile,'CANJEAR','exchange','paladio',Math.floor((data.cargo.paladio||0)/10)*10,10);grid.append(tile);
  }
  if(tab!=='Skylab')body.append(grid);
  body.append(button('Actualizar',()=>{if(!busy)mineralMenu(tab);}));
 }
 draw();
 }catch(e){body.append(el('p',e.message));}
}
function gateRewardText(p){const labels={uridium:'Uridium',xp:'Experiencia',honor:'Honor',ammo:'UCB-100',disks:'Discos de registro',xenomit:'Xenomit',vouchers:'Vales de reparación',keys:'Llaves verdes'};return Object.entries(labels).filter(([k])=>Number(p?.[k])>0).map(([k,label])=>fmt(p[k])+' '+label).concat(p?.item?[fmt(p.itemQuantity||1)+' '+p.item]:[],Object.entries(p?.extras||{}).map(([k,n])=>fmt(n)+' '+k));}
window.addEventListener('gg17:gateReward',e=>{
 const r=e.detail;document.getElementById('gg-gate-reward')?.remove();const box=el('section',null,'gg-gate-reward');box.id='gg-gate-reward';box.setAttribute('role','status');
 box.append(el('h2',r.gate.toUpperCase()+' COMPLETADA'),el('p','Recompensas acreditadas'));if(r.payout?.specialFactor===2)box.append(el('strong','Evento recompensas especiales ×2'));
 for(const line of gateRewardText(r.payout))box.append(el('p',line));
 box.append(button('VER REGISTRO',()=>{box.remove();open('Registro');}),button('CERRAR',()=>box.remove()));document.body.append(box);
});
async function activityMenu(){
 body.replaceChildren(el('h2','Registro de actividad'),button('RECOMPENSAS DIARIAS',()=>{mode='Registro diario';dailyMenu();}));
 try{void personalAuctionLogRC173();
 const data=await api('gate-log');if(!modal.open||mode!=='Registro')return;
 body.append(el('h3','Puertas completadas'));
 if(!data.completed.length)body.append(el('p','Todavía no has completado puertas.'));
 for(const g of data.completed){const tile=el('section',null,'gg13-tile');tile.append(el('h3',g.gate.toUpperCase()+' · '+g.completions+' completadas'),el('p','Premio base por finalización'),el('p',gateRewardText(g.baseReward).join(' · ')));body.append(tile);}
 body.append(el('h3','Historial de pagos confirmados'));
 if(!data.entries.length)body.append(el('p','El detalle individual comienza con esta actualización. Las finalizaciones anteriores siguen contabilizadas arriba.'));
 const filter=el('select'),results=el('div');filter.setAttribute('aria-label','Filtrar historial por puerta');for(const gate of ['',...new Set(data.entries.map(r=>r.gate))]){const o=el('option',gate?gate.toUpperCase():'Todas las puertas');o.value=gate;filter.append(o);}function drawHistory(){results.replaceChildren();const entries=data.entries.filter(r=>!filter.value||r.gate===filter.value);results.append(el('small',entries.length+' pagos mostrados · últimos 100 registros disponibles'));for(const r of entries){const tile=el('section',null,'gg13-tile');tile.append(el('strong',r.gate.toUpperCase()+' · N.º '+r.completion),el('small',new Date(r.created_at).toLocaleString('es-CL')));for(const label of gateRewardText(r.payout)){const line=el('p',label);if((r.payout?.item&&label.endsWith(r.payout.item))||Object.keys(r.payout?.extras||{}).some(code=>window.ggRareReward239?.(code)&&label.endsWith(code)))window.ggPaintRare239?.(line);tile.append(line);}if(r.payout?.specialFactor===2)tile.append(el('small','Evento especiales ×2'));else if(r.payout?.specialFactor===1)tile.append(el('small','Recompensas normales'));results.append(tile);}}filter.onchange=drawHistory;body.append(filter,results);drawHistory();
 body.append(el('h3','Actividad de esta sesión'));
 for(const r of (window.gg17Activity?.()||[])){const line=el('p',new Date(r.at).toLocaleTimeString('es-CL')+' · '+r.message);if(r.special)window.ggPaintRare239?.(line);body.append(line);}
 }catch(e){body.append(el('p',e.message));}
}
function rewardCards(reward){const row=el('div',null,'gg-reward-cards');for(const [code,n] of Object.entries(reward||{})){const name=({'credits':'Créditos','uridium':'Uridium','experience':'Experiencia','xp':'Experiencia','honor':'Honor','energy':'Energía extra','log-disk':'Discos de registro','green-key':'Llaves de botín','booster-damage-seconds':'Booster de daño','booster-experience-seconds':'Booster EXP','booster-honor-seconds':'Booster de honor','premium-seconds':'Premium'})[code]||code;const tile=el('div',null,'gg-reward-chip');tile.dataset.kind=code==='credits'?'credits':code==='uridium'?'uridium':code.endsWith('-seconds')?'time':'other';tile.append(el('strong',fmt(code.endsWith('-seconds')?n/3600:n)+(code.endsWith('-seconds')?' h':'')),el('small',name));row.append(tile);}return row;}

function bankRewardText(reward){const names={credits:'Créditos',uridium:'Uridium',xp:'Experiencia',honor:'Honor',premiumDays:'días de Premium (tiempo disponible)'};return Object.entries(names).filter(([k])=>Number(reward?.[k])>0).map(([k,label])=>fmt(reward[k])+' '+label).concat(Object.entries(reward?.stacks||{}).map(([k,n])=>fmt(n)+' '+k),(reward?.items||[]).map(i=>fmt(i.quantity)+' × '+i.code),Object.entries(reward?.packs||{}).map(([k,n])=>fmt(n)+' × '+k+' (7 días c/u)'));}
function createBankJournal(storage){
 const key=id=>'gg.bank.pending.v222:'+id;
 const valid=(id,r)=>!!id&&r?.expectedAccountId===id&&typeof r.code==='string'&&/^[A-Z0-9][A-Z0-9_-]{3,63}$/.test(r.code)&&typeof r.requestId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.requestId);
 return {load(id){try{const r=JSON.parse(storage.getItem(key(id))||'null');return valid(id,r)?r:null;}catch{return null;}},save(id,r){try{if(!id)return;if(r===null)storage.removeItem(key(id));else if(valid(id,r))storage.setItem(key(id),JSON.stringify(r));}catch{}}};
}
const bankJournal=createBankJournal({getItem:k=>sessionStorage.getItem(k),setItem:(k,v)=>sessionStorage.setItem(k,v),removeItem:k=>sessionStorage.removeItem(k)});
let bankView=0;

let referralView=0;
async function referralMenu(){
 const generation=++referralView,accountId=state?.accountId,current=()=>modal?.open&&mode==='Referidos'&&generation===referralView&&state?.accountId===accountId;
 body.replaceChildren(el('h2','Red de referidos'),button('VOLVER AL BANCO',()=>{mode='Banco';bankMenu();}),el('p','Cargando…'));
 try{const d=await api('referrals');if(!current())return;
 body.replaceChildren(el('h2','Red de referidos'),button('VOLVER AL BANCO',()=>{mode='Banco';bankMenu();}));
 if(!d.enabled){body.append(el('p','Sistema en validación. Próximamente disponible.'));return;}
 if(d.blocked){body.append(el('p','Red bloqueada. Contacta con soporte para revisar tu caso.'));return;}
 const url=new URL('/invite/'+encodeURIComponent(d.referrer),location.origin).href,link=el('input');link.readOnly=true;link.value=url;link.setAttribute('aria-label','Enlace personal de invitación');body.append(el('p','Tus invitados cuentan al alcanzar el nivel '+d.requiredLevel+'.'),link,button('COPIAR ENLACE',async()=>{try{await navigator.clipboard.writeText(url);if(current())status.textContent='Enlace copiado';}catch{link.select();if(current())status.textContent='Copia el enlace seleccionado';}}),el('h3',fmt(d.qualified)+' cualificados / '+fmt(d.total)+' registrados'));
 const grid=el('div',null,'gg13-grid'),claimed=new Set(d.history.map(x=>Number(x.milestone)));
 for(const [n,r] of Object.entries(d.milestones)){const tile=el('section',null,'gg13-tile'),progress=el('progress');progress.max=Number(n);progress.value=Math.min(d.qualified,Number(n));tile.append(el('h3',n+' referidos'),progress,el('strong',claimed.has(Number(n))?'RECLAMADO':d.available.includes(Number(n))?'DISPONIBLE':'PENDIENTE'));
 const lines=[...(r.days?[r.days+' días Premium']:[]),...Object.entries(r.packs||{}).map(([k,v])=>k+' · '+v+' días'),...Object.entries(r.stacks||{}).map(([k,v])=>fmt(v)+' '+k),...r.items.map(([category,k,v,l])=>fmt(v)+' × '+k+(l>1?' · Nv. '+l:'')),...(r.pending?Object.entries(r.pending).map(([k,v])=>(k==='sharedCombatHours'?v+' h de boosters de combate compartidos':k==='specialPetDesign'?v+' diseño especial P.E.T.':v+' diseño especial de nave')+' · '+(claimed.has(Number(n))?'reservado, pendiente de entrega':'pendiente de definición')):[])];for(const line of lines)tile.append(el('p',line));grid.append(tile);}
 body.append(grid);if(d.pendingRewards?.length){const reserved=el('section',null,'gg13-tile');reserved.append(el('h3','Premios especiales reservados'),el('p','Estos premios ya te corresponden. Se mantienen registrados hasta que se defina su contenido y entrega.'));for(const r of d.pendingRewards){const name=r.kind==='sharedCombatHours'?r.quantity+' h de boosters compartidos':r.kind==='specialPetDesign'?'Diseño especial P.E.T.':'Diseño especial de nave';reserved.append(el('p',r.milestone+' referidos · '+name+' · Pendiente de entrega'));}body.append(reserved);}const claim=button('RECLAMAR METAS DISPONIBLES',async()=>{if(busy||!current())return;busy=true;claim.disabled=true;try{const r=await api('referrals/claim',{expectedAccountId:accountId});if(current()){await refresh();status.textContent=r.awarded.length?'Metas acreditadas: '+r.awarded.map(x=>x.milestone).join(', '):'No hay nuevas metas';await referralMenu();}}catch(e){if(current()){status.textContent=e.message;claim.disabled=false;}}finally{busy=false;}});claim.disabled=!d.available.length;body.append(claim,button('ACTUALIZAR',()=>{if(!busy)referralMenu();}));
 }catch(e){if(current())body.append(el('p',e.message));}
}
async function bankMenu(){
 const view=++bankView,accountId=state?.accountId;
 const current=()=>modal?.open&&mode==='Banco'&&view===bankView&&state?.accountId===accountId;
 let pending=bankJournal.load(accountId);
 body.replaceChildren(el('h2','Banco · GOLD GAMING'),el('p','Canjea un código promocional para recibir recompensas en tu cuenta.'));
 const form=el('form',null,'gg13-tile'),label=el('label','Código promocional'),input=el('input'),submit=el('button','CANJEAR CÓDIGO'),message=el('p'),history=el('div');
 input.type='text';input.maxLength=64;input.minLength=4;input.required=true;input.autocomplete='off';input.placeholder='Introduce tu código';input.id='gg-bank-code';label.htmlFor=input.id;submit.type='submit';message.setAttribute('role','status');
 const drawPending=()=>{input.readOnly=!!pending;input.value=pending?.code||input.value;submit.textContent=pending?'CONFIRMAR CANJE PENDIENTE':'CANJEAR CÓDIGO';};
 drawPending();form.append(label,input,submit,message);body.append(button('RED DE REFERIDOS',()=>{mode='Referidos';referralMenu();}),form,el('h3','Historial de canjes'),history);
 async function loadHistory(){history.replaceChildren(el('p','Cargando historial…'));try{const data=await api('bank');if(!current())return;history.replaceChildren();if(!data.entries.length)history.append(el('p','Todavía no tienes códigos canjeados.'));for(const entry of data.entries){const tile=el('section',null,'gg13-tile');tile.append(el('strong',entry.code),el('small',new Date(entry.redeemed_at).toLocaleString('es-CL')),el('p',bankRewardText(entry.reward).join(' · ')));history.append(tile);}}catch(e){if(current())history.replaceChildren(el('p',e.message));}}
 form.onsubmit=async e=>{e.preventDefault();if(busy||!current()||!accountId)return;const code=input.value.trim().toUpperCase();if(!pending&&!/^[A-Z0-9][A-Z0-9_-]{3,63}$/.test(code)){message.textContent='Código inválido';return;}const request=pending||{code,requestId:crypto.randomUUID(),expectedAccountId:accountId};pending=request;bankJournal.save(accountId,request);busy=true;submit.disabled=true;drawPending();
 try{const result=await api('bank/redeem',request);bankJournal.save(accountId,null);pending=null;if(!current())return;input.value='';message.textContent='Canje confirmado: '+bankRewardText(result.reward).join(' · ');try{await refresh();if(current())status.textContent=balance();}catch{if(current())message.textContent+=' · Actualiza el inventario para ver el saldo.';}if(current())await loadHistory();}
 catch(e){if(Number.isInteger(e.status)&&e.status>=400&&e.status<500&&e.status!==408&&e.status!==429){bankJournal.save(accountId,null);pending=null;}if(current())message.textContent=e.message+(pending?' · Reintenta el mismo canje para confirmar.':'');}
 finally{busy=false;if(current()){drawPending();submit.disabled=false;}}};
 await loadHistory();
}
async function dailyMenu(){
 body.replaceChildren(el('h2','Recompensas diarias · 28 días'));
 try{const data=await api('daily');if(!modal.open||mode!=='Registro diario')return;
 const head=el('section',null,'gg-daily-summary');head.append(el('strong','Día '+data.day+' / 28'),el('p',data.claimedToday?'Regalo de hoy acreditado':'Regalo disponible'),el('small','Reinicio diario UTC'));body.append(head);
 const grid=el('div',null,'gg-daily-grid');
 for(let i=0;i<data.calendar.length;i++){const d=i+1,tile=el('div',null,'gg13-tile gg-daily-card');const claimed=d<=data.day;tile.dataset.phase=claimed?'claimed':'pending';if(d%7===0)tile.dataset.milestone='true';tile.append(el('strong','Día '+d),el('small',claimed?'Obtenido':'Pendiente'),rewardCards(data.calendar[i]));grid.append(tile);}
 body.append(grid,el('p','Los potenciadores empiezan al recibirlos. El tiempo Premium se gestiona por separado.'));
 if(!data.claimedToday)body.append(button('RECLAMAR REGALO DE HOY',async()=>{if(busy)return;busy=true;try{await api('daily',{});await refresh();status.textContent=balance();dailyMenu();}catch(e){status.textContent=e.message;}finally{busy=false;}}));
 }catch(e){body.append(el('p',e.message));}
}
function missionPhase(m){return m.claimed?'claimed':m.accepted?(m.conditions.every((c,i)=>Number(m.progress[i]||0)>=c.count)?'ready':'active'):m.available?'available':'locked';}

let missionTracker,missionTrackerTimer,missionTrackerSelected,refreshMissionTracker;
window.addEventListener('gg:missionProgress',()=>refreshMissionTracker?.());
function openMissionTracker(){
 if(!missionTracker){
  missionTracker=el('section',null,'gg-mission-tracker');
  missionTracker.dataset.key='mission-tracker';
  missionTracker.setAttribute('aria-label','Seguimiento de misiones');
  const header=el('header'),content=el('div',null,'gg-mission-tracker-content');
  const close=button('Cerrar',()=>{
   missionTracker.hidden=true;
   clearInterval(missionTrackerTimer);
  });
  header.append(el('strong','Misiones'),close);
  missionTracker.append(header,content);
  document.getElementById('hud').append(missionTracker);
 }
 modal?.close();
 missionTracker.hidden=false;
 window.gg213Windows?.restoreAll();
 const content=missionTracker.querySelector('.gg-mission-tracker-content');
 const picker=el('select'),details=el('div'),notice=el('small');
 picker.setAttribute('aria-label','Misión para seguir');
 notice.setAttribute('role','status');
 content.replaceChildren(picker,details,notice);
 let signature='',loading=false,queued=false,missions=[];
 function show(){
  const mission=missions.find(item=>item.id===picker.value);
  details.replaceChildren();
  if(!mission)return;
  const objectives=el('ul');
  for(const [index,goal] of mission.conditions.entries()){
   const done=Math.min(goal.count,Number(mission.progress[index]||0));
   const labels={alien:'Derrotar '+goal.target,box:'Recoger cajas',map:'Visitar '+goal.target,gate:'Completar '+goal.target,pilot:'Derrotar pilotos'};
   const row=el('li');row.dataset.complete=String(done===goal.count);
   row.append(el('span',(goal.type==='legendary-pilot'?'Derrotar pilotos enemigos':labels[goal.type]||goal.type)),el('strong',fmt(done)+' / '+fmt(goal.count)));
   objectives.append(row);
  }
  const rewards=el('dl'),labels={experience:'Experiencia',credits:'Créditos',uridium:'Uridium',honor:'Honor'};
  for(const [code,amount] of Object.entries(mission.reward||{})){
   rewards.append(el('dt',labels[code]||code),el('dd',fmt(Number(amount))));
  }
  const payout=el('details');payout.append(el('summary','Recompensas'),rewards);
  details.append(objectives,payout);
 }
 picker.onchange=()=>{missionTrackerSelected=picker.value;show();};
 async function update(immediate=false){
  if(loading){queued ||= immediate;return;}
  if(missionTracker.hidden||!content.contains(picker)||document.getElementById('hud').hidden)return;
  loading=true;
  try{
   const data=await api('missions');
   if(missionTracker.hidden||!content.contains(picker))return;
   notice.textContent='';
   const next=data.missions.filter(m=>['active','ready'].includes(missionPhase(m)));
   const key=JSON.stringify(next);
   if(key===signature)return;
   const rewardOpen=details.querySelector('details')?.open;
   signature=key;missions=next;
   picker.replaceChildren();
   for(const mission of missions){
    const phase=missionPhase(mission);
    const suffix={active:'En curso',ready:'Por reclamar'}[phase];
    const option=el('option',mission.name+' · '+suffix);option.value=mission.id;picker.append(option);
   }
   picker.hidden=!missions.length;
   if(missions.some(m=>m.id===missionTrackerSelected))picker.value=missionTrackerSelected;
   show();
   if(rewardOpen&&details.querySelector('details'))details.querySelector('details').open=true;
   if(!missions.length)notice.textContent='No hay misiones aceptadas.';
  }catch(error){if(content.contains(picker))notice.textContent=error.message;}
  finally{loading=false;if(queued){queued=false;update(true);}}
 }
 refreshMissionTracker=()=>update(true);
 notice.textContent='Cargando misiones…';
 clearInterval(missionTrackerTimer);
 missionTrackerTimer=setInterval(update,5000);
 update();
}

 // GG_MISSION_CYBORG_UI

 const ggMissionShips={"cyborg":["Cyborg","cyborg-rc115-atlas.png"],"cyborg-lava":["Cyborg Lava","cyborg-rc119-lava-atlas.png"],"cyborg-carbonite":["Cyborg Carbonite","cyborg-rc119-carbonite-atlas.png"],"cyborg-blaze":["Cyborg Blaze","cyborg-rc119-blaze-atlas.png"],"cyborg-black-gold":["Cyborg Black Gold","cyborg-rc119-black-gold-atlas.png"]};

 function ggSpecialMissionReward(m,rewards){

  if(!m.legendary)return;

  rewards.style.borderColor='#c79b38';

  const item=ggMissionShips[m.unlock];

  if(item){

   const label=el('dt','RECOMPENSA ESPECIAL');
   label.style.color='#ffdc72';

   const value=el('dd');

   const card=el('div');

   Object.assign(card.style,{
    display:'flex',
    alignItems:'center',
    gap:'12px',
    padding:'10px',
    border:'1px solid #c79b38',
    borderRadius:'6px',
    background:'linear-gradient(135deg,#302511,#10151f)',
    color:'#ffdf80'
   });

   const image=el('div');

   Object.assign(image.style,{
    width:'64px',
    height:'64px',
    flexShrink:'0',
    backgroundImage:'url(/retro/'+item[1]+')',
    backgroundSize:'1200% 600%',
    backgroundPosition:'left top',
    backgroundRepeat:'no-repeat'
   });

   image.setAttribute('role','img');
   image.setAttribute('aria-label',item[0]);

   const info=el('div');
   info.append(
    el('strong',item[0]),
    el('div','Cantidad: 1')
   );

   card.append(image,info);
   value.append(card);
   rewards.append(label,value);
  }

  if(m.title){

   const label=el('dt','TITULO EXCLUSIVO');
   const value=el('dd',m.title);

   Object.assign(value.style,{
    color:'#ffdc72',
    fontWeight:'bold',
    textShadow:'0 0 7px #a87820'
   });

   rewards.append(label,value);
  }
 }

 function ggHighlightMission(row,m){

  if(!m.legendary)return;

  row.classList.add('gg-mission-lf3');

  Object.assign(row.style,{
   borderColor:'#d9ae45',
   background:'linear-gradient(110deg,#342810,#151b25)',
   boxShadow:'inset 0 0 10px #8a661833'
  });

  const badge=el(
   'span',
   m.conditions.some(c=>c.type==='legendary-pilot')?'LEGENDARIA PVP':'LEGENDARIA',
   'gg-mission-prize'
  );

  Object.assign(badge.style,{
   color:'#ffe49a',
   borderColor:'#d9ae45',
   background:'#493610',
   fontWeight:'bold'
  });

  row.append(badge);

  if(ggMissionShips[m.unlock]){
   row.append(
    el(
     'small',
     'Premio: '+ggMissionShips[m.unlock][0]
    )
   );
  }
 }

 
async function missionMenu(){
 body.replaceChildren(el('h2','Control de misiones'),button('Seguimiento de misiones',openMissionTracker));
 try{
  let data=await api('missions'), filter='all', query='', selected;
  if(!modal.open||mode!=='Misiones')return;
  const missionCounterV331=el('div');
      missionCounterV331.style.cssText=
       'padding:9px 12px;margin:8px 0;border:1px solid #66532b;border-radius:6px;color:#ffd76a;background:#171b23;font-weight:bold';
      body.append(missionCounterV331);

      const phases={all:'Todas',available:'Disponibles',active:'En curso',ready:'Por reclamar',claimed:'Completadas',locked:'Bloqueadas'};
  const nav=el('div',null,'gg-mission-tabs');
    // GG_MISSION_CATEGORIES_V30
    let categoryV30='daily';

    const categoriesV30=[
      ['all','Todas'],
      ['academy','Academia'],
      ['normal','Normales'],
      ['daily','Diarias'],
      ['weekly','Semanales'],
      ['event','Eventos'],
      ['legendary','Legendarias']
    ];

    function categoryOfV30(m){
      if(m.legendary)return 'legendary';
      if(m.category)return m.category;
      if(m.id.startsWith('daily-'))return 'daily';
      if(m.id.startsWith('weekly-'))return 'weekly';
      if(m.id.startsWith('event-'))return 'event';
      if(m.id.startsWith('academy-'))return 'academy';
      return 'normal';
    }

    const categoryBarV30=el('div');
    categoryBarV30.style.cssText=
      'display:flex;flex-wrap:wrap;gap:6px;margin:10px 0';

    for(const [key,label] of categoriesV30){
      const b=button(label,()=>{
        categoryV30=key;filter='all';query='';search.value='';selected=undefined;
        for(const child of categoryBarV30.children){
          child.style.borderColor='#526071';
          child.style.color='#ddd';
        }
        b.style.borderColor='#e8b94f';
        b.style.color='#ffd76a';
        draw();
      });
      b.style.cssText=
        'padding:7px 12px;border:1px solid #526071;border-radius:5px;background:#121923;color:#ddd';
      categoryBarV30.append(b);
    }

    categoryBarV30.children[3].style.color='#ffd76a';categoryBarV30.children[3].style.borderColor='#e8b94f';
    
  const layout=el('div',null,'gg-mission-layout'), sidebar=el('aside'), detail=el('section',null,'gg-mission-detail');
  const search=el('input'), list=el('div',null,'gg-mission-list');
  const feedback=el('p',null,'gg-mission-feedback');
  feedback.setAttribute('role','status');
  search.type='search';search.placeholder='Buscar por nombre o nivel';search.setAttribute('aria-label','Buscar misión');
  sidebar.append(search,list);layout.append(sidebar,detail);
  body.append(categoryBarV30,nav,layout,feedback,button('Regalos diarios',()=>{mode='Registro diario';dailyMenu();}));
  function drawDetail(m){
   detail.replaceChildren();
   if(!m){detail.append(el('p','No hay misiones para estos filtros.'));return;}
   const phase=missionPhase(m);
   detail.append(el('h3',m.name),el('small','Nivel '+m.level+' · '+phases[phase]));
   const previous=data.missions.find(item=>item.id===m.requires);
   if(previous&&!previous.claimed)detail.append(el('p','Completa y cobra primero '+previous.name+'.'));
   detail.append(el('h4','Objetivos'));
   const objectives=el('ul',null,'gg-mission-objectives');
   for(const [index,c] of m.conditions.entries()){
    const current=Math.min(c.count,Number(m.progress[index]||0));
    const label=({
       'event-kill':'Destruir '+c.target,
       'event-damage':'Infligir dano a '+c.target,
       alien:'Derrotar '+c.target,box:c.target==='bonus'?'Recoger cajas de bonificación':'Recoger cajas',map:c.target==='*-3'?'Visitar un mapa del sector 3':'Visitar '+c.target,gate:'Completar puerta '+c.target,pilot:'Derrotar pilotos','legendary-pilot':c.target==='enemy-1'?'Derrotar pilotos de la primera empresa enemiga':c.target==='enemy-2'?'Derrotar pilotos de la segunda empresa enemiga':'Derrotar pilotos enemigos'})[c.type]||c.type;
    const item=el('li');item.dataset.complete=String(current===c.count);
    item.append(el('span',label),el('strong',fmt(current)+' / '+fmt(c.count)));
    objectives.append(item);
   }
   detail.append(objectives,el('h4','Recompensas'));
   const rewards=el('dl',null,'gg-mission-rewards');
ggSpecialMissionReward(m,rewards);
   const labels={experience:'Experiencia',credits:'Créditos',uridium:'Uridium',honor:'Honor'};
   for(const [code,quantity] of Object.entries(m.reward)){
    rewards.append(el('dt',labels[code]||code),el('dd',fmt(quantity)));
   }
   detail.append(rewards);
   const actions=el('div',null,'gg-mission-actions');
   const action=button(phase==='ready'?'Cobrar recompensa':phase==='available'?'Aceptar misión':phases[phase],async()=>{
    if(busy)return;
    busy=true;action.disabled=true;feedback.textContent='';
    try{
     data=await api('missions',{action:phase==='ready'?'claim':'accept',mission:m.id});
     filter='all';draw();
     await refresh();status.textContent=balance();
    }catch(e){feedback.textContent=e.message;draw();}
    finally{busy=false;}
   });
   action.disabled=(phase!=='available'&&phase!=='ready')||
       (phase==='available'&&data.missions.filter(
        x=>x.accepted&&!x.claimed
       ).length>=5);
   actions.append(button('Actualizar progreso',async()=>{
    try{data=await api('missions');feedback.textContent='';draw();}
    catch(e){feedback.textContent=e.message;}
   }),action);
   detail.append(actions);
  }
  function draw(){
    // GG_MISSION_LIMIT_V331
    const activeV331=data.missions.filter(
     m=>m.accepted&&!m.claimed
    ).length;

    missionCounterV331.textContent=
     'MISIONES ACTIVAS: '+activeV331+' / 5';

    missionCounterV331.style.color=
     activeV331>=5?'#ff7777':'#ffd76a';

    if(activeV331>=5){
     missionCounterV331.textContent+=
      ' | Completa y cobra una mision';
    }
    
   nav.replaceChildren();
   for(const [key,label] of Object.entries(phases)){
    const tab=button(label,()=>{filter=key;draw();});
    tab.setAttribute('aria-pressed',String(filter===key));nav.append(tab);
   }
   const matches=data.missions.filter(m=>categoryV30==='all'||categoryOfV30(m)===categoryV30).filter(m=>(filter==='all'||
    (filter==='legendary-pvp'&&m.conditions.some(c=>c.type==='legendary-pilot'))||
    (filter==='legendary-pve'&&m.legendary&&!m.conditions.some(c=>c.type==='legendary-pilot'))||
    (filter==='normal'&&!m.legendary)||
    missionPhase(m)===filter)&&
    (m.name+' nivel '+m.level).toLowerCase().includes(query.toLowerCase()))
    .sort((a,b)=>a.level-b.level);
   selected=matches.find(m=>m.id===selected)?.id||matches[0]?.id;
   list.replaceChildren();
   for(const m of matches){
    const row=button(m.name,()=>{selected=m.id;draw();});
    ggHighlightMission(row,m);
if(Number(m.reward?.['LF-3'])>0){
     row.classList.add('gg-mission-lf3');
     row.append(el('span','LF-3','gg-mission-prize'));
    }
    row.append(el('small','Nivel '+m.level+' · '+phases[missionPhase(m)]));
    row.setAttribute('aria-pressed',String(m.id===selected));list.append(row);
   }
   drawDetail(matches.find(m=>m.id===selected));
  }
  
 // GG_PVP_MISSION_FILTER

 const categoryBar=el('div',null,'gg-mission-tabs');

 for(const [key,label,color] of [
  ['all','TODAS','#a8c9e8'],
  ['normal','NORMALES','#a8c9e8'],
  ['legendary-pve','LEGENDARIAS PVE','#ffda70'],
  ['legendary-pvp','LEGENDARIAS PVP','#ff7777']
 ]){

  const b=button(label,()=>{

   filter=key;
   query='';
   search.value='';
   selected=undefined;
   draw();

  });

  b.style.color=color;

  categoryBar.append(b);
 }

 /* Filtros antiguos reemplazados por categorias V30. */

 search.oninput=()=>{query=search.value.trim();draw();};
 
  draw();
 }catch(e){body.append(el('p',e.message));}
}
async function socialGroup(){
  const epoch=groupEpoch;
  const alive=()=>groupModal?.open&&epoch===groupEpoch;
 groupBody.replaceChildren(el('h2','Grupo'));
 try{
  let data=await window.gg15Group('status'),query='';
  if(!alive())return;
  let groupError='',selectedMember=null,waypointMember=null;

  // GG_GROUP_AUTO_INVITE_V1
  let autoInviteId=null,lastInviteSelection;
  let inviteField=null;

  function syncInviteSelection(){
   const id=window.gg15SelectedPilot?.()||null;

   if(id!==lastInviteSelection){
    lastInviteSelection=id;

    if(id){
     const pilot=window.gg15GroupVitals?.(id);
     const candidate=data.pilots.find(p=>p.id===id);
     const name=candidate?.name||pilot?.name;

     if(name){
      autoInviteId=id;
      query=name;
     }else{
      autoInviteId=null;
      query='';
     }
    }else if(autoInviteId){
     autoInviteId=null;
     query='';
    }

    if(inviteField?.isConnected){
     inviteField.value=query;
    }
   }
  }
 
  groupPush=next=>{if(!next||!Array.isArray(next.pilots))return;data=next;if(!groupBusy)draw();};
  function draw(){
   if(!alive())return;
   const panel=el('section',null,'gg-group-compact');
   const focused=groupBody.contains(document.activeElement)&&document.activeElement?.tagName==='INPUT';
   const heading=el('header','Grupo');
   heading.append(el('small',(data.group?.members.length||0)+' / 8'));
   panel.append(heading);
   const status=el('p',groupError,'gg-group-error');status.setAttribute('role','status');
   const run=async(action,fields={})=>{
    if(groupBusy||!alive())return;
    groupBusy=true;groupError='';
    try{data=await window.gg15Group(action,fields);}
    catch(error){groupError=error.message;}
    finally{if(alive()){groupBusy=false;draw();}}
   };
   const me=window.gg15Pilot?.();
   const leader=!!data.group&&data.group.leader===me?.id;
   const chosen=data.group?.members.find(m=>m.id===selectedMember&&m.id!==me?.id);
   if(data.invite){
    const row=el('div',null,'gg-group-line');
    row.append(el('span','Invitación de '+(data.invite.name||'Piloto')),
     groupButton('Aceptar',()=>run('accept',{from:data.invite.from})),
     groupButton('Rechazar',()=>run('decline',{from:data.invite.from})));
    panel.append(row);
   }
   for(const m of data.group?.members||[]){
    const row=el('div',null,'gg-group-line'),info=el('div',null,'gg-group-pilot');
    const selectMember=groupButton(m.name+(m.id===me?.id?' · Tú':''),()=>{selectedMember=m.id;window.gg101SelectMate?.(m.id);draw();});
    selectMember.className='gg-group-member-select';selectMember.setAttribute('aria-pressed',String(selectedMember===m.id));
    info.append(selectMember,el('small',[m.map,m.id===data.group.leader?'Líder':''].filter(Boolean).join(' · ')));
    const stats=el('div',null,'gg-group-vitals');
    stats.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;min-width:220px';
    const icon=el('span','◆');icon.style.marginRight='5px';selectMember.prepend(icon);
    const columns=[el('div'),el('div')];stats.append(...columns);
    const bars=(host,unit,title)=>{
     let label=host.querySelector('small');if(!label){label=el('small');host.append(label);}label.textContent=title;
     for(const [key,max,name,color] of [['hp','maxHp','Vida','#45db43'],['shield','maxShield','Escudo','#367aff']]){
      let bar=host.querySelector('[data-stat="'+key+'"]');if(!bar){bar=el('progress');bar.dataset.stat=key;bar.style.cssText='display:block;width:100%;height:6px;accent-color:'+color;host.append(bar);}
      const valid=Number.isFinite(unit?.[key])&&unit[max]>0;bar.hidden=!valid;bar.style.display=valid?'block':'none';if(valid){bar.max=unit[max];bar.value=unit[key];bar.title=name+' '+Math.round(unit[key])+' / '+Math.round(unit[max])+' ('+Math.round(100*unit[key]/unit[max])+'%)';}
     }
    };
    const update=()=>{
     const remote=data.group?.members.find(member=>member.id===m.id)||m;
     const live=window.gg15GroupVitals?.(m.id);const pilot=live?{...remote,...live}:remote;
     icon.style.color=remote.combat101?'#ff3838':'#fff';icon.title=remote.combat101?'En combate':'Pasivo';
     bars(columns[0],pilot,'');bars(columns[1],pilot.selectedTarget,pilot.selectedTarget?.name||'');
    };
    stats.refreshGroupVitals=update;update();info.append(stats);row.append(info);
    if(leader&&m.id!==me.id)row.append(groupButton('Ceder líder',()=>{if(confirm('¿Transferir liderazgo a '+m.name+'?'))run('transfer',{target:m.id});}),groupButton('Expulsar',()=>run('kick',{target:m.id})));
    panel.append(row);
   }
   if(!data.group||leader||!data.group.leaderOnlyInvites){
    const form=el('form',null,'gg-group-line'),input=el('input'),send=el('button','Invitar');
    syncInviteSelection();
    inviteField=input;
    input.placeholder='Selecciona un piloto o escribe su nombre';
    input.value=query;
    input.setAttribute('aria-label','Nombre del piloto');
    send.type='submit';
    input.oninput=()=>{
     query=input.value;
     autoInviteId=null;
    };
    form.onsubmit=async e=>{
     e.preventDefault();
     syncInviteSelection();

     const name=input.value.trim().toLowerCase();
     const selectedId=window.gg15SelectedPilot?.();

     if(autoInviteId&&autoInviteId===selectedId){
      await run('invite',{target:autoInviteId});
      return;
     }

     // GG_GROUP_FRESH_INVITE_V2
     try{
      const fresh=await window.gg15Group('status');
      if(!input.isConnected)return;
      data=fresh;
     }catch(error){
      status.textContent=error.message;
      return;
     }

     const candidate=data.pilots.find(p=>
      name?p.name.toLowerCase()===name:p.id===selectedId
     );

     if(candidate){
      run('invite',{target:candidate.id});
     }else{
      status.textContent='Selecciona un piloto disponible o escribe su nombre exacto.';
     }
    };
    form.append(input,send);panel.append(form);
   }
   const actions=el('footer',null,'gg-group-actions');
   {
    function waypoint(follow){
     const point=data.group.members.find(m=>m.id===selectedMember);
     if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)){status.textContent='El piloto debe estar en tu sector.';return;}
     waypointMember=point.id;
     window.ggGroupWaypoint?.(point,follow);
     if(follow)window.ggGroupFollowStep?.(point);
    }
    function shortcut(symbol,label,handler,disabled=false){
     const control=groupButton(symbol,handler);control.title=label;control.setAttribute('aria-label',label);control.disabled=!data.group||disabled;actions.append(control);
    }
    shortcut('↪','Abandonar grupo',()=>{window.ggGroupWaypoint?.(null);waypointMember=null;run('leave');});
    shortcut(data.group?.leaderOnlyInvites?'▣':'▢',data.group?.leaderOnlyInvites?'Permitir invitaciones a todos':'Reservar invitaciones al líder',()=>run('inviteLock',{locked:!data.group?.leaderOnlyInvites}),!leader);
    shortcut('◎','Ubicar compañero en el minimapa',()=>waypoint(false),!chosen);
    shortcut('➤','Seguir compañero',()=>waypoint(true),!chosen);
    shortcut('×','Expulsar compañero',()=>run('kick',{target:chosen.id}),!leader||!chosen);
   }
   panel.append(actions,status);groupBody.replaceChildren(panel);
   if(focused){const search=panel.querySelector('input');search?.focus();}
  }
  draw();
  const subscription=groupPush;

  const inviteSelectionTimer=setInterval(()=>{
   if(!alive()||groupPush!==subscription){
    clearInterval(inviteSelectionTimer);
    return;
   }
   if(!groupBusy)syncInviteSelection();
  },100);

  async function refreshGroup(){
   if(!alive()||groupPush!==subscription)return;
   try{
    if(!groupBusy&&data.group){
     const fresh=await window.gg15Group('status');
     if(alive()&&groupPush===subscription&&!groupBusy){
      data=fresh;
      if(waypointMember){const point=data.group?.members.find(m=>m.id===waypointMember&&Number.isFinite(m.x)&&Number.isFinite(m.y));window.ggGroupFollowStep?.(point);}
      window.dispatchEvent(new Event('gg:group-vitals'));
     }
    }
   }finally{
    if(alive()&&groupPush===subscription)setTimeout(()=>refreshGroup().catch(()=>{}),1000);
   }
  }
  setTimeout(()=>refreshGroup().catch(()=>{}),1000);
 }catch(e){if(alive())groupBody.append(el('p',e.message));}
}
async function clanMenu(){
 body.replaceChildren(el('h2','Clan'));
 try{
 let data=await api('clan'),selected='Resumen';
 function draw(){
  if(!modal.open||mode!=='Clan')return;
  const layout=el('div',null,'gg-clan-layout'),nav=el('nav',null,'gg-clan-nav'),content=el('div',null,'gg-clan-content');
  nav.setAttribute('aria-label','Secciones de clan');
  const sections=new Map();
  for(const label of ['Resumen','Miembros','Diplomacia','Compañía','Banco','Estación de batalla']){
   const panel=el('section',null,'gg-clan-page');
   sections.set(label,panel);content.append(panel);
   const tab=button(label,()=>{selected=label;draw();});
   tab.setAttribute('aria-pressed',String(label===selected));nav.append(tab);
   panel.hidden=label!==selected;
  }
  const overview=sections.get('Resumen'),members=sections.get('Miembros'),diplomacy=sections.get('Diplomacia'),bank=sections.get('Banco');
  layout.append(nav,content);body.replaceChildren(el('h2','Clan'),layout);
  if(selected==='Compañía'){faction(sections.get(selected));return;}
  if(selected==='Estación de batalla'){stationMenu(sections.get(selected));return;}
  overview.append(button('Actualizar clan',()=>run('status')));
  async function run(action,fields={}){if(busy)return;busy=true;try{if(action==='status'){data=await api('clan');status.textContent='Clan actualizado';}else{data=await api('clan',{action,...fields});status.textContent='Operación confirmada';try{await refresh();status.textContent='Operación confirmada · '+balance();}catch{status.textContent='Operación confirmada; inventario pendiente de actualizar';}}draw();}catch(e){status.textContent=e.message;}finally{busy=false;}}
  if(!data.clan){
   for(const panel of [members,diplomacy,bank])panel.append(el('p','Únete a un clan para usar esta sección.'));
   const name=el('input'),tag=el('input');name.placeholder='Nombre del clan';name.maxLength=32;tag.placeholder='Etiqueta';tag.maxLength=6;
   const create=el('section',null,'gg-social-summary');create.append(el('h3','Fundar clan'),el('p','Coste: 500.000 créditos'),name,tag,button('FUNDAR CLAN',()=>run('create',{name:name.value,tag:tag.value})));overview.append(create,el('h3','Buscar clan'));const search=el('input'),list=el('div',null,'gg-social-list');search.type='search';search.placeholder='Nombre o etiqueta…';function clans(){list.replaceChildren();for(const c of data.list.filter(c=>('['+c.tag+'] '+c.name).toLowerCase().includes(search.value.toLowerCase()))){const row=el('div',null,'gg-social-row');row.append(el('strong','['+c.tag+'] '+c.name),button(data.applications?.includes(c.id)?'Cancelar solicitud':'Solicitar ingreso',()=>run(data.applications?.includes(c.id)?'cancel':'apply',{target:c.id})));list.append(row);}if(!list.children.length)list.append(el('p','No hay clanes que coincidan.'));}search.oninput=clans;overview.append(search,list);clans();
  }else{
   const c=data.clan,leader=c.leader===data.self,can=k=>leader||c.permissions.includes(k);
   const summary=el('section',null,'gg-social-summary');summary.append(el('h3','['+c.tag+'] '+c.name),el('small',leader?'Líder':'Miembro'),el('p',data.members.length+' miembros'));overview.append(summary);members.append(el('h3','Miembros'));const memberList=el('div',null,'gg-social-list');members.append(memberList);
   for(const m of data.members){const row=el('section',null,'gg-social-member');row.append(el('strong',m.username+(m.account_id===c.leader?' · Líder':'')));memberList.append(row);
    if(can('expulsar')&&m.account_id!==c.leader&&m.account_id!==data.self)row.append(button('Expulsar '+m.username,()=>run('kick',{target:m.account_id})));
    if(leader&&m.account_id!==data.self){row.append(button('Ceder liderazgo',()=>{if(confirm('¿Transferir el liderazgo a '+m.username+'? Perderás tus permisos de líder.'))run('transfer',{target:m.account_id});}));const detail=el('details');detail.append(el('summary','Permisos'));row.append(detail);const picks=['expulsar','reclutar','diplomacia','cbs'].map(k=>{const input=el('input');input.type='checkbox';input.checked=m.permissions.includes(k);const label=el('label',' '+k+' ');label.prepend(input);detail.append(label);return [k,input];});detail.append(button('Guardar permisos',()=>run('permissions',{target:m.account_id,permissions:picks.filter(x=>x[1].checked).map(x=>x[0])})));}
   }
   if(can('reclutar')){members.append(el('h3','Solicitudes de ingreso'));for(const q of data.requests){const row=el('div',null,'gg-social-row');row.append(el('strong',q.username),button('Aceptar',()=>run('accept',{target:q.account_id})),button('Rechazar',()=>run('reject',{target:q.account_id})));members.append(row);}if(!data.requests.length)members.append(el('p','Sin solicitudes pendientes.'));}
   if(can('diplomacia')){const detail=el('details',null,'gg-social-summary');detail.append(el('summary','Diplomacia'));for(const other of data.list.filter(x=>x.id!==c.id)){const row=el('section',null,'gg-social-member'),phase=data.diplomacy.find(x=>x.target===other.id)?.state||'neutral';row.append(el('strong','['+other.tag+'] '+other.name),el('small',({war:'Guerra',alliance:'Alianza',neutral:'Neutral'})[phase]||phase));for(const [state,label] of [['war','Guerra'],['alliance','Alianza'],['neutral','Neutral']]){const b=button(label,()=>run('diplomacy',{target:other.id,state}));b.disabled=state===phase;row.append(b);}detail.append(row);}detail.open=true;diplomacy.append(detail);}else diplomacy.append(el('p','Solo los miembros con permisos pueden gestionar la diplomacia.'));
   bank.append(el('h3','Banco del clan'),rewardCards({credits:c.credits,uridium:c.uridium}));
   if(leader){const credit=el('select'),uridium=el('select');for(let i=0;i<=5;i++){const o=el('option',i+' % diario');o.value=i;credit.append(o);}for(let i=0;i<=3;i++){const o=el('option',i/10+' % semanal');o.value=i;uridium.append(o);}credit.value=c.credit_tax;uridium.value=c.uridium_tax;bank.append(el('p','Impuestos: créditos cada 24 horas, uridium cada 7 días'),credit,uridium,button('Guardar impuestos',()=>run('tax',{credit:Number(credit.value),uridium:Number(uridium.value)})));}
   else overview.append(button('ABANDONAR CLAN',()=>run('leave')));
  }
 }
 draw();
 }catch(e){body.append(el('p',e.message));}
}
function faction(mount=body){
 const pilot=window.gg15Pilot?.();
 mount.append(el('h2','Compañías'),el('p','MMO · EIC · VRU'));
 if(!pilot){mount.append(el('p','Entra al juego primero.'));return;}
 mount.append(el('p','Compañía actual: '+(['','MMO','EIC','VRU'][pilot.company]||'Sin elegir')),el('p','Honor: '+fmt(pilot.honor||0)),el('p',pilot.companyChosen?'Cambiar cuesta 5.000 uridium y reduce a la mitad el honor positivo.':'La primera elección es gratuita.'));
 const confirm=el('input');confirm.type='checkbox';const label=el('label',' Confirmo la elección y sus condiciones');label.prepend(confirm);mount.append(label);
 const grid=el('div',null,'gg13-grid');
 for(const [id,name] of [[1,'MMO'],[2,'EIC'],[3,'VRU']]){
  const b=button(name,async()=>{if(busy)return;if(!confirm.checked){status.textContent='Confirma la elección';return;}busy=true;b.disabled=true;
   try{const r=await window.gg15Company(id);state.balance=r.balance;modal.close();}
   catch(e){status.textContent=e.message;}finally{busy=false;b.disabled=false;}
  });b.disabled=pilot.companyChosen&&pilot.company===id;grid.append(b);
 }
 mount.append(grid,el('p','Disponible en una base segura, fuera de combate.'));
}
let pendingGate=null,gateRequest=null,gateAccountId=null;
function createGateJournal(storage){
 const key=id=>'gg.gate.pending.v213:'+id;
 function load(id){if(!id)return null;try{const r=JSON.parse(storage.getItem(key(id))||'null');return r&&r.expectedAccountId===id&&typeof r.requestId==='string'&&/^[0-9a-f-]{36}$/i.test(r.requestId)&&['spin','build','life'].includes(r.kind)&&typeof r.gate==='string'&&[1,10,100,1000].includes(r.count)&&typeof r.useMultiplier==='boolean'&&typeof r.allowUridium==='boolean'?r:null;}catch{return null;}}
 function save(id,request){if(!id)return;try{if(request&&request.expectedAccountId===id)storage.setItem(key(id),JSON.stringify(request));else if(request===null)storage.removeItem(key(id));}catch{}}
 return {load,save};
}
const gateJournal=createGateJournal({getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value),removeItem:key=>sessionStorage.removeItem(key)});
function syncGateAccount(id){if(id===gateAccountId)return;gateAccountId=id||null;gateRequest=gateJournal.load(gateAccountId);}
function setGateRequest(request,accountId){gateJournal.save(accountId,request);if(accountId===gateAccountId)gateRequest=request;}
async function gates(){
 body.replaceChildren(el('h2','Puertas galácticas'),el('p','Cargando generador…'));
 try{
  syncGateAccount(state?.accountId);const accountId=gateAccountId;
  let data=await api('gates'),selected=gateRequest?.gate||pendingGate||'alpha',multiplier=false,paid=false;
  pendingGate=null;if(!modal.open||mode!=='Portales')return;if(!data.gates.includes(selected))selected=data.gates[0];
  const results=[];let spins=1;
  async function action(kind,count=1){
   if(busy)return;if(!accountId||state?.accountId!==accountId){status.textContent='Actualiza el inventario antes de operar el portal.';return;}const request=gateRequest||{kind,gate:selected,count,useMultiplier:multiplier,allowUridium:paid,requestId:crypto.randomUUID(),expectedAccountId:accountId};if(gateRequest&&(kind!==request.kind||count!==request.count||selected!==request.gate)){status.textContent='Confirma primero la operación pendiente';return;}setGateRequest(request,accountId);busy=true;draw();
   try{
    data=await api('gates/'+kind,request);setGateRequest(null,accountId);
    if(kind==='build'||kind==='life')window.gg16RefreshGalaxy?.();state.balance=data.balance;if(data.batch&&kind==='spin'){const b=data.batch;status.textContent=fmt(b.spins)+' / '+fmt(b.requested)+' tiradas · '+fmt(b.uridiumUsed)+' uridium · '+fmt(b.energyUsed)+' energía · '+b.rewards.map(r=>(r.gate?r.gate.toUpperCase()+' ': '')+r.code+' ×'+fmt(r.quantity)).join(' | ')+' · '+balance();}else status.textContent=(data.reward?'Resultado: '+data.reward.code+' ×'+data.reward.quantity+(data.reward.gate?' · '+data.reward.gate.toUpperCase():''):'Operación realizada')+' · '+balance();
    results.unshift(status.textContent.split(' · '+balance())[0]);if(results.length>12)results.pop();
   }catch(e){if(e.status>=400&&e.status<500&&e.status!==408&&e.status!==429)setGateRequest(null,accountId);status.textContent=e.message+(gateRequest?' · Reintenta para confirmar la operación pendiente.':'');}finally{busy=false;if(modal.open&&mode==='Portales')draw();}
  }
  function draw(){
   const layout=el('div',null,'gg-gate-console'),nav=el('nav',null,'gg-gate-list');
   nav.setAttribute('aria-label','Seleccionar portal');
   const center=el('section',null,'gg-gate-center'),controls=el('section',null,'gg-gate-controls');
   body.replaceChildren(layout);layout.append(nav,center,controls);
   const emblem=window.ggGateEmblem,pilot=emblem?.player();
   const marks=window.ggRankVisual?.gateMarks(pilot?.gateRings,null,!!pilot?.godAllowed);
   const panel=el('section',null,'gg-gate-controls'),picker=el('select');
   picker.setAttribute('aria-label','Insignia sobre la placa');
   for(const [value,label,available] of [
    ['','Autom\u00e1tica',true],['triangle','Tri\u00e1ngulo',marks?.triangle],['crown','Corona de Kronos',marks?.crown]
   ]){
    const option=el('option',available?label:label+' (bloqueada)');
    option.value=value;option.disabled=!available;picker.append(option);
   }
   const preference=pilot?.gateEmblem||'';
   picker.value=[...picker.options].some(option=>option.value===preference&&!option.disabled)?preference:'';
   picker.disabled=!accountId||!pilot;
   picker.onchange=async()=>{
    picker.disabled=true;
    const choice=picker.value;
    try{await emblem.set(choice);}
    catch(error){picker.value=emblem.player()?.gateEmblem||'';status.textContent=error.message;}
    finally{picker.disabled=false;}
   };
   panel.append(el('h3','Insignia sobre la placa'),picker);body.append(panel);

   for(const id of data.gates){
    const g=data.states[id],b=button('',()=>{selected=id;draw();body.querySelector('.gg-gate-list [aria-pressed=true]')?.focus();});
    b.disabled=busy||!!gateRequest;b.setAttribute('aria-pressed',String(id===selected));
    b.append(el('strong',id.toUpperCase()),el('small',g.built?'Construida':g.canBuild?'Lista':g.pieces.length+'/'+g.required));nav.append(b);
   }
   const a=data.states[selected];
   center.append(el('h3',selected.toUpperCase()));
   const preview=el('div',null,'gg-gate-preview'),canvas=el('canvas');
   canvas.width=340;canvas.height=160;canvas.setAttribute('aria-hidden','true');preview.append(canvas);
   const ctx=canvas.getContext('2d');if(ctx){ctx.translate(170,80);ctx.scale(1.25,1.25);window.ggGraphics161?.portal(ctx,'#74d6ed',0,'galaxy');}
   preview.append(el('strong',a.pieces.length+' / '+a.required+' piezas'));
   center.append(preview);
   if(gateRequest){const retry=button('CONFIRMAR OPERACIÓN PENDIENTE',()=>{selected=gateRequest.gate;action(gateRequest.kind,gateRequest.count);});retry.disabled=busy;controls.append(el('p','Hay una operación pendiente de confirmar; no se enviarán nuevas solicitudes hasta resolverla.'),retry);}
   controls.append(el('h3','Generador'),el('p','Energía extra: '+fmt(data.energy)+' · Uridium: '+fmt(data.balance.uridium)));
   if(a.provisional)center.append(el('p',a.provisional));
   const pieces=new Set(a.pieces),grid=el('div',null,'gg-gate-pieces');for(let i=1;i<=a.required;i++){const collected=pieces.has(i),piece=el('span',String(i));piece.dataset.collected=String(collected);piece.title='Pieza '+i+' · '+(collected?'Obtenida':'Pendiente');grid.append(piece);}const details=el('details',null,'gg-gate-detail');details.append(el('summary','Ver piezas individuales'),grid);
   const mult=el('input');mult.type='checkbox';mult.checked=multiplier;mult.onchange=()=>{multiplier=mult.checked;};const label=el('label',' Aplicar multiplicador ×'+a.multiplier,'gg-gate-option');label.prepend(mult);
   const pay=el('input');pay.type='checkbox';pay.checked=paid;pay.onchange=()=>{paid=pay.checked;draw();};const pl=el('label',' Autorizar uridium ('+fmt(data.spinPrice??100)+' por tirada / '+fmt(data.lifePrice??25000)+' por vida)','gg-gate-option');pl.prepend(pay);controls.append(label,pl);
   if(selected==='kronos'){
    controls.append(el('h3','Piezas de Kronos'),el('p','Completa las puertas indicadas. Durante el evento doble, cada finalizaci\u00f3n aporta dos piezas. Las sobrantes se guardan para la siguiente Kronos.'));
    const parts=data.kronosProgress||[];
    const ready=parts.length?Math.min(...parts.map(({owned,required})=>Math.floor(owned/required))):0;
    controls.append(el('strong','Kronos listas para armar: '+ready));
    const progress=el('dl',null,'gg-kronos-progress');
    for(const {gate,owned,required} of data.kronosProgress||[]){
     const name=el('dt',gate.charAt(0).toUpperCase()+gate.slice(1));
     const value=el('dd',owned+' / '+required);
     if(owned>=required){name.classList.add('complete');value.classList.add('complete');}
     progress.append(name,value);
    }
    controls.append(progress);
   }
   else{
    const quantity=el('select');quantity.setAttribute('aria-label','Cantidad de tiradas');
    for(const n of [1,10,100,1000]){const option=el('option',fmt(n)+(n===1?' tirada':' tiradas'));option.value=n;quantity.append(option);}
    quantity.value=String(spins);quantity.disabled=busy||!!gateRequest;
    const spin=button('Usar energía',()=>action('spin',spins));spin.className='gg-gate-primary';
    const cost=el('small');
    function updateCost(){const energy=Math.min(spins,Number(data.energy)),price=data.spinPrice??100;
     const payable=paid?Math.min(spins-energy,Math.floor(Number(data.balance.uridium)/price)):0;
     cost.textContent=fmt(energy+payable)+' tiradas disponibles · '+fmt(energy)+' energía + '+fmt(payable*price)+' U máx.';
     spin.disabled=busy||!!gateRequest||energy+payable===0;
    }
    quantity.onchange=()=>{spins=Number(quantity.value);updateCost();};updateCost();controls.append(quantity,cost,spin);
   }
   const log=el('section',null,'gg-gate-log');log.append(el('h4','Registro'));for(const msg of results)log.append(el('p',msg));if(!results.length)log.append(el('small','Sin operaciones en esta sesión.'));controls.append(log);
   if(a.canBuild){const b=button('CONSTRUIR PUERTA',()=>action('build'));b.disabled=busy||!!gateRequest;b.className='gg-gate-primary';center.append(b);}
   if(a.built){
    center.append(el('p','Secciones completadas: '+a.wave+'/'+a.waves+' · Vidas: '+a.lives+'/10 · Completadas: '+a.completions));
    const life=button('COMPRAR VIDA',()=>action('life'));life.disabled=busy||!!gateRequest||a.lives>=10||!paid||Number(data.balance.uridium)<(data.lifePrice??25000);center.append(life);
    if(window.gg14GateState?.().inside){const current=window.gg14GateState();if(current.phase==='between'){center.append(el('p',current.completed?'Puerta completada. Regreso automático a la base.':'Siguiente ronda automática en 10 segundos. Usa el portal de salida para regresar.'),button('VOLVER A LA PARTIDA',()=>modal.close()));if(current.gate==='hades'&&!current.leader)center.append(el('p','En Hades, el líder puede sacar al grupo.'));}else center.append(el('p',current.phase==='countdown'?'La oleada comenzará tras la cuenta atrás.':'Los portales se abren al eliminar la oleada.'));}
    else if(a.combatAvailable){const enter=button('IR AL PORTAL',async()=>{if(busy)return;busy=true;enter.disabled=true;try{window.gg16TravelGate(selected);modal.close();}catch(e){status.textContent=e.message;}finally{busy=false;enter.disabled=false;}});enter.className='gg-gate-primary';center.append(enter);}
    else if(selected==='hades'&&window.gg14HadesAction){
     center.append(button('IR A HADES',()=>{try{window.gg16TravelGate('hades');modal.close();}catch(e){status.textContent=e.message;}}));const room=window.gg14HadesState?.();const box=el('section');box.append(el('h3','Grupo Hades'),el('p','Se requieren de 4 a 8 pilotos con la puerta construida y la misma sección. El líder puede iniciar cuando todos estén listos.'));
     async function lobbyAction(action,data={}){if(busy)return;busy=true;try{await window.gg14HadesAction(action,data);if(action==='start'){modal.close();return;}status.textContent='Grupo actualizado';}catch(e){status.textContent=e.message;}finally{busy=false;if(modal.open&&mode==='Portales')draw();}}
     if(room){
      box.append(el('p','Código del grupo: '+room.code),el('p','Pilotos: '+room.players.length+'/8 · Sección '+(room.wave+1)));
      for(const member of room.players)box.append(el('p',member.name+(member.id===room.leader?' · líder':'')+(member.ready?' · listo':' · esperando')));
      box.append(button('LISTO',()=>lobbyAction('ready',{ready:true})),button('NO LISTO',()=>lobbyAction('ready',{ready:false})),button('SALIR DEL GRUPO',()=>lobbyAction('leave')));
      if(room.canStart)box.append(button('INICIAR HADES (LÍDER)',()=>lobbyAction('start')));
     }else{
      const code=el('input');code.placeholder='Código del grupo';code.maxLength=10;
      box.append(button('CREAR GRUPO',()=>lobbyAction('create')),code,button('UNIRSE',()=>lobbyAction('join',{code:code.value})));
     }
     box.append(button('ACTUALIZAR GRUPO',()=>lobbyAction('status')));center.append(box);
    }
    else center.append(el('p','Combate de esta puerta aún en desarrollo.'));
   }
   center.append(details);
  }
  draw();
 }catch(e){if(modal.open&&mode==='Portales')body.replaceChildren(el('p',e.message));}
}
window.addEventListener('gg13:refresh',()=>refresh().catch(()=>{}));window.gg13Open=open;window.gg16OpenGate=gate=>open('Portales',gate);
document.getElementById('godMenu')?.addEventListener('click',()=>open('Controlador'));
document.getElementById('gateMenu')?.addEventListener('click',()=>open('Portales'));
})();
window.addEventListener('gg:group-vitals',()=>document.querySelectorAll('.gg-group-vitals').forEach(node=>node.refreshGroupVitals?.()));




// GG_GROUP_FREE_CONTROL_V2

(function(){

 const key='gg-group-position-v2';
 let active=null;
 let drag=null;

 function getGroup(){
  return document.querySelector('dialog.gg-group-window[open]');
 }

 function move(p,x,y){

  x=Math.max(4,Math.min(innerWidth-p.offsetWidth-4,x));
  y=Math.max(4,Math.min(innerHeight-p.offsetHeight-4,y));

  p.style.setProperty('--ggGroupX',x+'px');
  p.style.setProperty('--ggGroupY',y+'px');

  return {x,y};
 }

 function save(p){
  const r=p.getBoundingClientRect();
  try{
   localStorage.setItem(key,JSON.stringify({
    x:r.left,y:r.top
   }));
  }catch(e){}
 }

 function releaseFocus(){

  const p=getGroup();
  const focused=document.activeElement;

  if(p&&focused&&p.contains(focused)&&
     !focused.matches('input,textarea,select,[contenteditable]')){

   focused.blur();
  }
 }

 function setup(){

  const p=getGroup();

  if(!p){
   active=null;
   drag=null;
   return;
  }

  if(active===p)return;

  active=p;

  let pos={x:innerWidth-p.offsetWidth-15,y:110};

  try{
   const stored=JSON.parse(localStorage.getItem(key));

   if(stored&&Number.isFinite(stored.x)&&Number.isFinite(stored.y)){
    pos=stored;
   }
  }catch(e){}

  move(p,pos.x,pos.y);

  if(p.contains(document.activeElement)){
   document.activeElement.blur();
  }
 }

 window.addEventListener('pointerdown',e=>{

  const p=getGroup();
  if(!p)return;

  const header=e.target.closest?.('.gg-group-compact > header');

  if(header&&p.contains(header)&&
     !e.target.closest('button,input,a,select,textarea')){

   e.preventDefault();
   e.stopImmediatePropagation();

   const r=p.getBoundingClientRect();

   drag={
    p,
    id:e.pointerId,
    x:e.clientX-r.left,
    y:e.clientY-r.top
   };

   releaseFocus();

  }else if(!p.contains(e.target)){

   if(p.contains(document.activeElement)){
    document.activeElement.blur();
   }
  }

 },true);

 window.addEventListener('pointermove',e=>{

  if(!drag||drag.id!==e.pointerId)return;

  e.preventDefault();
  e.stopImmediatePropagation();

  move(drag.p,e.clientX-drag.x,e.clientY-drag.y);

 },true);

 function end(e){

  if(!drag||drag.id!==e.pointerId)return;

  save(drag.p);
  drag=null;

  e.stopImmediatePropagation();
 }

 window.addEventListener('pointerup',end,true);
 window.addEventListener('pointercancel',end,true);

 document.addEventListener('click',()=>{

  setTimeout(releaseFocus,0);

 });

 window.addEventListener('resize',()=>{

  const p=getGroup();
  if(!p)return;

  const r=p.getBoundingClientRect();
  move(p,r.left,r.top);

 });

 setInterval(setup,250);

})();

