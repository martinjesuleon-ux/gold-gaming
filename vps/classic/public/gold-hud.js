(()=>{'use strict';
function init(){const hud=document.getElementById('hud');if(!hud||hud.dataset.gg121)return;hud.dataset.gg121='1';
const restoreHud=document.createElement('button');
restoreHud.type='button';
restoreHud.className='gg-restore-hud';
restoreHud.textContent='Mostrar interfaz';
restoreHud.hidden=true;
restoreHud.onclick=()=>{delete hud.dataset.flightView;restoreHud.hidden=true;layout();queueRestore213();};
hud.append(restoreHud);

const css=document.createElement('link');css.rel='stylesheet';css.href='./gold-hud.css?v=241-settings&pethud=2&communitychat=1&rc089b=1';document.head.append(css);
const menus=['Piloto','Nave','Chat','Grupo','Clan','Misiones','Registro','Tienda','Hangar','Inventario','Sistema estelar','Refinación','Perfil del piloto','Arsenal','Amigos','Logros','Facción','Subastas','VANT','Habilidades','Portales','Clasificación','P.E.T.','Chip','Skylab','Comercio','Minas','Ensamblaje','Boosters','Estaciones CBS','UBA','Invasión','Spaceball','Hitac','Hielo','Banco'];const icons=["M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 22v-3a8 8 0 0 1 16 0v3Z","M12 2 22 21 12 17 2 21Z M12 7v8","M3 4h18v13H9l-6 5Z M7 9h10M7 13h7","M8 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M2 20v-4a6 6 0 0 1 12 0v4M15 4a3 3 0 1 1 0 6m1 3a6 6 0 0 1 6 6","M12 2 21 6v7c0 4-4 7-9 9-5-2-9-5-9-9V6Z M8 11l3 3 5-6","M5 3h14v18H5Z M8 8l2 2 4-4M8 14h8M8 17h8","M5 3h14v18H5Z M8 7h8M8 11h8M8 15h8","M3 8h18l-2 13H5Z M8 8V6a4 4 0 0 1 8 0v2","M2 21V9l10-7 10 7v12M6 21v-9h12v9M12 9v9","M3 4h18v16H3Z M3 9h18M9 9v11M15 9v11","M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M2 12h20M12 2c-6 5-6 15 0 20M12 2c6 5 6 15 0 20","M3 3h6v6H3ZM15 15h6v6h-6ZM15 3v8h-6M9 21v-8h6","M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 10v7M12 6v1","M3 20 19 4M9 21 21 9M3 15l6 6M15 3l6 6","M8 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M2 21v-4a6 6 0 0 1 12 0v4M18 9v8M14 13h8","M7 3h10v10a5 5 0 0 1-10 0ZM7 5H3v4a4 4 0 0 0 4 4M17 5h4v4a4 4 0 0 1-4 4M12 18v4M7 22h10","M4 22V3h15l-4 5 4 5H4","M4 6 11 13M8 2l7 7-4 4-7-7ZM13 14l7 7M3 22h11","M12 2 17 8 22 12 17 16 12 22 7 16 2 12 7 8Z M12 8v8M8 12h8","M13 2 4 14h7l-1 8 10-12h-7Z","M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12","M4 21V11h4v10M10 21V6h4v15M16 21V2h4v19","M12 3 22 17l-10-4-10 4ZM8 19h8","M5 5h14v14H5Z M9 9h6v6H9ZM8 2v3M16 2v3M8 19v3M16 19v3M2 8h3M2 16h3M19 8h3M19 16h3","M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 7v10M7 12h10","M3 7h17l-4-4M21 17H4l4 4","M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 0v3M12 21v3M0 12h3M21 12h3","M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7","M12 22V2M5 9l7-7 7 7","M12 2 21 7v10l-9 5-9-5V7Z M12 8v8M8 12h8","M3 3l18 18M21 3 3 21M3 3h6M3 3v6M21 3h-6M21 3v6","M12 2 2 21h20Z M12 9v5M12 17v1","M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 2v20M2 12h20","M12 2 22 8l-3 12H5L2 8Z M7 8h10M7 13h10","M12 2v20M2 12h20M5 5l14 14M19 5 5 19","M3 10h18M5 10v8M10 10v8M14 10v8M19 10v8M2 21h20M12 3 2 8h20Z"],rightIcons=["M2 5h20v14H2Z M2 5l10 8 10-8","M5 17h14l-2-4V8a5 5 0 0 0-10 0v5ZM10 21h4","M12 2v3M12 19v3M2 12h3M19 12h3M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14","M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M9 8a3 3 0 1 1 4 3l-1 3M12 18v1","M4 3h9v18H4Z M9 12h13M17 7l5 5-5 5","M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"];
function menuIcon(path){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',path);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.6');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.append(p);return svg;}
let layoutQueued=false;
const setPosition=(name,value)=>{const next=Math.round(value)+'px';if(hud.style.getPropertyValue(name)!==next)hud.style.setProperty(name,next);};
const layout=()=>{if(layoutQueued)return;layoutQueued=true;requestAnimationFrame(()=>{layoutQueued=false;if(hud.hidden)return;
 const top=hud.querySelector('.topbar'),vitals=hud.querySelector('.vitals'),toolbar=hud.querySelector('.gg-tool:not(.gg-right)');
 const right=hud.querySelector('.gg-tool.gg-right'),toolbarBottom=toolbar?toolbar.getBoundingClientRect().bottom:74,topY=Math.max(82,toolbarBottom+8),eventY=Math.max(48,(right?.getBoundingClientRect().bottom||40)+8);setPosition('--gg-event-top',eventY);const eventButton=hud.querySelector('#eventFeedToggle');const rightY=eventY+Math.max(30,eventButton?.offsetHeight||0)+8;setPosition('--gg-right-top',rightY);
 const topHeight=top&&!top.hidden?top.getBoundingClientRect().height:0,vitalsY=topY+topHeight+8;
 const vitalsHeight=vitals&&!vitals.hidden?vitals.getBoundingClientRect().height:0;
 setPosition('--gg-topbar-top',topY);setPosition('--gg-vitals-top',vitalsY);setPosition('--gg-module-top',vitalsY+vitalsHeight+8);let y=rightY;for(const key of ['pet','group','chip']){const p=hud.querySelector('[data-key="'+key+'"]');if(!p||p.hidden||hud.dataset.focusMode==='true'||p.classList.contains('gg-custom-position'))continue;setPosition('--gg-'+key+'-top',y);y+=p.getBoundingClientRect().height+8;}setPosition('--gg-target-top',y);
 });};
if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(layout);for(const q of hud.querySelectorAll('.topbar,.vitals'))ro.observe(q);ro.observe(hud);}
if(typeof MutationObserver!=='undefined'){const observer=new MutationObserver(layout);observer.observe(hud,{attributes:true,attributeFilter:['hidden']});}
window.addEventListener('resize',layout);window.addEventListener('gg:visualTheme',()=>{preferences=loadPreferences();editing=false;applyPreferences();syncSettings();});
const panels=new Map([['Piloto',hud.querySelector('.topbar')],['Nave',hud.querySelector('.vitals')],['Arsenal',hud.querySelector('.arsenal')],['Minimapa',hud.querySelector('.radar')]]);
function panel(name,key,visible=false){const p=document.createElement('section');p.className='gg-window';p.dataset.key=key;p.hidden=!visible;const h=document.createElement('h2');h.textContent=name;const b=document.createElement('button');b.type='button';b.textContent='−';b.title='Cerrar';b.onclick=()=>p.hidden=true;h.append(b);const msg=document.createElement('p');msg.textContent='Módulo pendiente de conexión';p.append(h,msg);hud.append(p);return p;}
for(const name of menus)if(name!=='Sistema estelar'&&!panels.get(name))panels.set(name,panel(name,({'P.E.T.':'pet','Grupo':'group','Chip':'chip','Registro':'activity'})[name]||'module',name==='P.E.T.'));
const preferenceKey=()=>window.ggVisualTheme.layoutKey();
function loadPreferences(){try{const classic=window.ggVisualTheme.current()==='classic',raw=JSON.parse(localStorage.getItem(preferenceKey())||(!classic?localStorage.getItem('gg.hud.layout.v1'):null)||'{}');return {size:['compact','normal','large'].includes(raw?.size)?raw.size:classic?'compact':'normal',labels:typeof raw?.labels==='boolean'?raw.labels:true,opacity:Number.isFinite(raw?.opacity)?Math.max(45,Math.min(100,raw.opacity)):95,focus:raw?.focus===true,performance:raw?.performance===true,gpuProjectiles:raw?.gpuProjectiles===true,quality:['auto','low','medium','high','ultra'].includes(raw?.quality)?raw.quality:'high',fpsLimit:[0,60,120,144,165,240].includes(raw?.fpsLimit)?raw.fpsLimit:0,positions:raw?.positions&&typeof raw.positions==='object'&&!Array.isArray(raw.positions)?raw.positions:{}};}catch{return {size:'normal',labels:true,opacity:95,focus:false,performance:false,quality:'high',fpsLimit:0,positions:{}};}}
let preferences=loadPreferences(),editing=false;
const movable=new Map([['pilot',hud.querySelector('.topbar')],['vitals',hud.querySelector('.vitals')],['radar',hud.querySelector('.radar')],['arsenal',hud.querySelector('.arsenal')],['pet',hud.querySelector('[data-key="pet"]')],['group',hud.querySelector('[data-key="group"]')],['chip',hud.querySelector('[data-key="chip"]')]]);
function savePreferences(){try{localStorage.setItem(preferenceKey(),JSON.stringify(preferences));}catch{}}
function clampPosition(x,y,width,height,w=window.innerWidth,h=window.innerHeight){return {x:Math.round(Math.max(0,Math.min(Math.max(0,w-width),x))),y:Math.round(Math.max(0,Math.min(Math.max(0,h-height),y)))};}
function applyPositions(){window.gg213Windows?.restoreAll();}
function applyPreferences(){hud.dataset.controlSize=preferences.size;hud.dataset.controlLabels=String(preferences.labels);hud.dataset.layoutEditing=String(editing);hud.dataset.focusMode=String(preferences.focus&&!editing);hud.style.setProperty('--gg-panel-opacity',String(preferences.opacity/100));const monitor=document.getElementById('gg-performance');if(monitor)monitor.hidden=!preferences.performance;window.ggSetQuality?.(preferences.quality);window.ggSetGpuProjectiles?.(preferences.gpuProjectiles===true);window.ggSetFpsLimit?.(preferences.fpsLimit);layout();requestAnimationFrame(applyPositions);}
window.addEventListener('resize',()=>requestAnimationFrame(applyPositions));if(typeof MutationObserver!=='undefined'){const observer=new MutationObserver(()=>requestAnimationFrame(applyPositions));observer.observe(hud,{attributes:true,attributeFilter:['hidden'],subtree:true});}
let settings;
function syncSettings(){if(!settings)return;const values={'Tema visual':settings.querySelector('select[data-server-mode]')?.dataset.serverMode||'gold','Tamaño de iconos':preferences.size,'Opacidad de ventanas':String(preferences.opacity),'Calidad gráfica':preferences.quality,'Límite de FPS':String(preferences.fpsLimit)};for(const [label,value] of Object.entries(values)){const el=settings.querySelector('[aria-label="'+label+'"]');if(el)el.value=value;}for(const [label,value] of [['Mostrar nombres',preferences.labels],['Vista de combate',preferences.focus],['Monitor de rendimiento',preferences.performance],['Proyectiles WebGL',preferences.gpuProjectiles===true]]){const el=settings.querySelector('[aria-label="'+label+'"]');if(el)el.checked=value;}const cap=settings.querySelector('[data-opacity-caption]');if(cap)cap.textContent='Opacidad de ventanas: '+preferences.opacity+' %';}
let settingsSections;
function showSettings(section='General'){if(!settings){settings=document.createElement('dialog');settings.className='gg-layout-settings';settings.setAttribute('aria-label','Configuración de interfaz');const title=document.createElement('h2');title.textContent='Configuración';const size=document.createElement('select');size.setAttribute('aria-label','Tamaño de iconos');for(const [value,label] of [['compact','Compacto'],['normal','Normal'],['large','Grande']]){const option=document.createElement('option');option.value=value;option.textContent=label;size.append(option);}size.value=preferences.size;size.onchange=()=>{preferences.size=size.value;savePreferences();applyPreferences();};
 const sizeLabel=document.createElement('label');sizeLabel.textContent='Tamaño de iconos';sizeLabel.append(size);const show=document.createElement('input');show.type='checkbox';show.setAttribute('aria-label','Mostrar nombres');show.checked=preferences.labels;show.onchange=()=>{preferences.labels=show.checked;savePreferences();applyPreferences();};const showLabel=document.createElement('label');showLabel.append(show,document.createTextNode(' Mostrar nombres en el menú'));
 const opacity=document.createElement('input');opacity.type='range';opacity.setAttribute('aria-label','Opacidad de ventanas');opacity.min='45';opacity.max='100';opacity.step='5';opacity.value=String(preferences.opacity);const opacityLabel=document.createElement('label'),opacityText=document.createElement('span');opacityText.dataset.opacityCaption='true';opacityText.textContent='Opacidad de ventanas: '+preferences.opacity+' %';opacityLabel.append(opacityText,opacity);opacity.oninput=()=>{preferences.opacity=Number(opacity.value);opacityText.textContent='Opacidad de ventanas: '+preferences.opacity+' %';savePreferences();applyPreferences();};const focus=document.createElement('input');focus.type='checkbox';focus.setAttribute('aria-label','Vista de combate');focus.checked=preferences.focus;focus.onchange=()=>{preferences.focus=focus.checked;savePreferences();applyPreferences();};const focusLabel=document.createElement('label');focusLabel.append(focus,document.createTextNode(' Vista de combate: ocultar ventanas auxiliares'));const perf=document.createElement('input');perf.type='checkbox';perf.setAttribute('aria-label','Monitor de rendimiento');perf.checked=preferences.performance;perf.onchange=()=>{preferences.performance=perf.checked;savePreferences();applyPreferences();};const perfLabel=document.createElement('label');perfLabel.append(perf,document.createTextNode(' Mostrar FPS, latencia y estabilidad'));const quality=document.createElement('select');quality.setAttribute('aria-label','Calidad gráfica');for(const [value,label] of [['auto','Automática · ambos estilos'],['low','Baja · mayor fluidez'],['medium','Media · equilibrada'],['high','Alta · calidad equilibrada'],['ultra','Ultra · partículas GOLD adaptativas']]){const op=document.createElement('option');op.value=value;op.textContent=label;quality.append(op);}quality.value=preferences.quality;quality.onchange=()=>{preferences.quality=quality.value;savePreferences();applyPreferences();};const qualityLabel=document.createElement('label');qualityLabel.textContent='Calidad gráfica';qualityLabel.append(quality);const fps=document.createElement('select');fps.setAttribute('aria-label','Límite de FPS');for(const value of [0,60,120,144,165,240]){const op=document.createElement('option');op.value=String(value);op.textContent=value?value+' FPS':'Sin límite artificial';fps.append(op);}fps.value=String(preferences.fpsLimit);fps.onchange=()=>{preferences.fpsLimit=Number(fps.value);savePreferences();applyPreferences();};const fpsLabel=document.createElement('label');fpsLabel.textContent='Límite de FPS';fpsLabel.append(fps);const gpuToggle=document.createElement('input');gpuToggle.type='checkbox';gpuToggle.setAttribute('aria-label','Proyectiles WebGL');gpuToggle.checked=preferences.gpuProjectiles===true;gpuToggle.onchange=()=>{preferences.gpuProjectiles=gpuToggle.checked;savePreferences();applyPreferences();};const gpuToggleLabel=document.createElement('label');gpuToggleLabel.append(gpuToggle,document.createTextNode(' Proyectiles WebGL experimental · solo GOLD'));const gpu=document.createElement('button');gpu.type='button';gpu.textContent='Comprobar compatibilidad WebGL';const gpuResult=document.createElement('small');gpuResult.setAttribute('role','status');gpuResult.textContent='Motor principal: Canvas 2D';gpu.onclick=()=>{const r=window.ggWebGL243?.probe(document);gpuResult.textContent=r?.available?'WebGL '+r.version+' disponible · Textura máxima '+r.maxTextureSize+' px. Motor principal: Canvas 2D.':(r?.reason||'Diagnóstico no disponible')+' · Motor principal: Canvas 2D.';};const bench=document.createElement('button');bench.type='button';bench.textContent='Prueba gráfica experimental';const benchResult=document.createElement('small');benchResult.setAttribute('role','status');bench.onclick=()=>{const r=window.ggWebGL244?.benchmark(document);benchResult.textContent=r?.ok?'Prueba sintética de '+r.points+' puntos: Canvas 2D '+r.canvasMs.toFixed(2)+' ms · WebGL '+r.webglMs.toFixed(2)+' ms por dibujo, incluida lectura de píxeles. No equivale a FPS reales.':r?.reason||'Prueba no disponible';};const report=document.createElement('button');report.type='button';report.textContent='Obtener diagnóstico de partida';const reportText=document.createElement('textarea');reportText.readOnly=true;reportText.hidden=true;reportText.rows=8;reportText.setAttribute('aria-label','Diagnóstico local de rendimiento');report.onclick=()=>{const r=window.ggPerformanceSnapshot?.();reportText.hidden=false;reportText.value=r?JSON.stringify(r,null,2):'Activa el monitor de FPS y juega unos segundos antes de obtener el diagnóstico.';reportText.select();};const arrange=document.createElement('button');arrange.type='button';arrange.textContent='Organizar ventanas';arrange.onclick=()=>{editing=true;settings.close();applyPreferences();};const reset=document.createElement('button');reset.type='button';reset.textContent='Restaurar diseño original';reset.onclick=()=>{const classic=window.ggVisualTheme.current()==='classic';preferences={size:classic?'compact':'normal',labels:!classic,opacity:95,focus:false,performance:false,quality:'high',fpsLimit:0,positions:{}};editing=false;savePreferences();applyPreferences();syncSettings();};const close=document.createElement('button');close.type='button';close.textContent='Cerrar';close.onclick=()=>settings.close();const themeLabel=document.createElement('label');themeLabel.textContent='Servidor de juego';const theme=document.createElement('select');theme.setAttribute('aria-label','Servidor de juego');for(const [value,label] of [['gold','GOLD GAMING'],['classic','Server Prueba PVP']]){const o=document.createElement('option');o.value=value;o.textContent=label;theme.append(o);}theme.value=window.ggVisualTheme.current();theme.onchange=async()=>{
 const destination=theme.value;
 theme.disabled=true;
 try{
  const response=await fetch('/server-menu',{cache:'no-store'});
  if(!response.ok)throw Error('No se pudo consultar el servidor');
  const menu=await response.json();
  if((destination==='classic')===menu.classic)return;
  if(!menu.destination)throw Error('El enlace del servidor todavía no está configurado');
  const url=new URL(menu.destination);
  if(url.protocol!=='https:'||url.origin===location.origin)throw Error('El enlace del servidor PvP no es válido');
  location.assign(url.href);
 }catch(error){theme.setCustomValidity(error.message);theme.reportValidity();setTimeout(()=>theme.setCustomValidity(''),3000);}
 finally{theme.disabled=false;theme.value=theme.dataset.serverMode||'gold';}
};fetch('/server-menu',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(menu=>{
 if(menu){theme.dataset.serverMode=menu.classic?'classic':'gold';theme.value=theme.dataset.serverMode;}
}).catch(()=>{});themeLabel.append(theme);
 const nav=document.createElement('nav');nav.className='gg-settings-nav';nav.setAttribute('aria-label','Secciones de configuración');
 settings.append(title,nav);settingsSections=new Map();
 for(const name of ['General','Texturas','Audio','Atajos']){
  const panel=document.createElement('section'),tab=document.createElement('button');
  panel.id='gg-settings-'+name;panel.setAttribute('aria-label',name);
  tab.type='button';tab.textContent=name;tab.setAttribute('aria-controls',panel.id);
  tab.onclick=()=>showSettings(name);nav.append(tab);settings.append(panel);settingsSections.set(name,{panel,tab});
 }
 const general=settingsSections.get('General').panel;general.className='gg-settings-general';
 general.append(themeLabel,sizeLabel,qualityLabel,fpsLabel,opacityLabel,showLabel,focusLabel,perfLabel,arrange,reset);
 const advanced=document.createElement('details'),summary=document.createElement('summary');
 summary.textContent='Gráficos y diagnóstico';advanced.append(summary,gpuToggleLabel,gpu,gpuResult,bench,benchResult,report,reportText);
 if(window.ggLocalGoliath)advanced.append(window.ggLocalGoliath.controls(document));
 general.append(advanced);
 const textures=settingsSections.get('Texturas').panel;
 const visualLabel=document.createElement('label');visualLabel.textContent='Estilo visual (sin cambiar de servidor)';
 const visualSelect=document.createElement('select');visualSelect.setAttribute('aria-label','Tema visual');
 for(const [value,label] of [['gold','GOLD GAMING · Actual'],['classic','RETRO CLASSIC · MOD opcional']]){const op=document.createElement('option');op.value=value;op.textContent=label;visualSelect.append(op);}
 visualSelect.value=window.ggVisualTheme.current();visualSelect.onchange=()=>window.ggVisualTheme.set(visualSelect.value);visualLabel.append(visualSelect);
 const textureHint=document.createElement('p');textureHint.textContent='Cada jugador puede elegir sus propios gráficos. El servidor, la cuenta y las estadísticas no cambian. Importa solamente archivos que tengas autorización para usar. El MOD queda guardado en este navegador.';
 textures.append(visualLabel,textureHint);
 if(window.ggLocalPack)textures.append(window.ggLocalPack.controls(document));
 else {const warning=document.createElement('p');warning.textContent='Importador no disponible en esta versión.';textures.append(warning);}
 const sound=settingsSections.get('Audio').panel;sound.id='gg-audio-settings';settingsSections.get('Audio').tab.setAttribute('aria-controls',sound.id);
 if(window.ggCombatAudio)sound.append(window.ggCombatAudio.controls(document));else sound.textContent='Audio no disponible.';
 window.ggArsenalKeys.render(settingsSections.get('Atajos').panel);
 settings.append(close);document.body.append(settings);
 }
 for(const [name,{tab,panel}] of settingsSections){
  panel.hidden=name!==section;tab.setAttribute('aria-pressed',String(!panel.hidden));
 }
 syncSettings();if(!settings.open){settings.setAttribute('closedby','closerequest');settings.show();}
}
window.ggOpenSettings=showSettings;

// RC089B - Acceso al rendimiento
window.addEventListener('keydown',e=>{
 if(e.code!=='F8'||e.repeat)return;
 if(document.getElementById('hud')?.hidden)return;
 e.preventDefault();
 showSettings('General');
});

function mobilePerfAccessRC089(){
 const mobile=document.getElementById('ggMobileRC02');
 if(!mobile||document.getElementById('mobPerfRC089'))return;
 const b=document.createElement('button');
 b.id='mobPerfRC089';
 b.type='button';
 b.textContent='FPS';
 b.title='Monitor de rendimiento';
 b.onclick=()=>showSettings('General');
 mobile.appendChild(b);
}
setInterval(mobilePerfAccessRC089,1500);

const finishLayout=document.createElement('button');finishLayout.type='button';finishLayout.className='gg-finish-layout';finishLayout.textContent='Guardar organización';finishLayout.onclick=()=>{editing=false;savePreferences();applyPreferences();};hud.append(finishLayout);const monitor=document.createElement('div');monitor.id='gg-performance';monitor.hidden=true;monitor.setAttribute('aria-label','Rendimiento de juego');for(const [key,value] of [['fps','— FPS'],['rtt','— ms'],['frame','P95 — ms'],['slow','— lentos'],['quality','—'],['network','— KiB/s']]){const span=document.createElement('span');span.dataset[key]='';span.textContent=value;monitor.append(span);}hud.append(monitor);applyPreferences();
function toggleActivity212(){const p=panels.get('Registro');if(!p)return;if(!p.hidden){p.hidden=true;return;}p.hidden=false;const list=p.querySelector('.gg212-log');if(list){list.replaceChildren();for(const entry of (window.gg17Activity?.()||[]).slice().reverse())appendActivity212(entry,list);list.scrollTop=list.scrollHeight;}requestAnimationFrame(applyPositions);}
function appendActivity212(entry,list){const follow=list.scrollHeight-list.scrollTop-list.clientHeight<35;const line=document.createElement('div');line.textContent='['+new Date(entry.at).toLocaleTimeString('es-CL',{hour12:false})+'] '+entry.message;line.style.cssText='padding:2px 6px;overflow-wrap:anywhere;font-size:12px;line-height:1.4';if(entry.special){window.ggPaintRare239?.(line);}else if(/ICE METEOROID|Hitac|Spaceball|Invasión/i.test(entry.message))line.style.color='#7ed8ec';else if(/completado|recompensa|\+\d/i.test(entry.message))line.style.color='#d9bd72';list.append(line);while(list.children.length>500)list.firstElementChild.remove();if(follow)list.scrollTop=list.scrollHeight;}
const activity212=panels.get('Registro');if(activity212){activity212.style.cssText='position:fixed;left:12px;right:auto;bottom:auto;top:110px;width:min(535px,calc(100vw - 24px));max-width:none;pointer-events:auto;z-index:25';activity212.querySelector('p')?.remove();const log=document.createElement('div');log.className='gg212-log';log.setAttribute('role','log');log.setAttribute('aria-label','Registro en tiempo real');log.style.cssText='flex:1 1 auto;min-height:0;height:clamp(120px,35vh,380px);overflow:auto;background:rgba(7,16,24,.7);border-top:1px solid #375767;font-variant-numeric:tabular-nums;user-select:text';const footer=document.createElement('div');footer.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:4px 6px';const live=document.createElement('small');live.textContent='EN DIRECTO · últimos 500 mensajes';const history=document.createElement('button');history.type='button';history.textContent='Historial';history.onclick=()=>window.gg13Open?.('Registro');footer.append(live,history);activity212.append(log,footer);window.addEventListener('gg212:activity',e=>{if(!activity212.hidden)appendActivity212(e.detail,log);});}

/* RC213: independent viewport-bounded geometry, pointer drag and eight resize handles. */
const managed213=new Map();
let gesture213=null,restoreQueued213=false;
const style213=document.createElement('style');
style213.textContent= 
'#hud .gg-window[data-key=activity]:not([hidden]){display:flex;flex-direction:column}'+
'.gg213-grip{cursor:move!important;touch-action:none;user-select:none}'+
'.gg213-grip[data-gg213-added]{display:block;font:10px Arial,sans-serif;color:#b2c9d8;background:#192c38;padding:3px 7px;min-height:12px;letter-spacing:.07em;grid-column:1/-1}'+
'.gg213-resize{position:absolute!important;z-index:999!important;touch-action:none!important;user-select:none;background:transparent;display:block!important;pointer-events:auto!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important}'+
'.gg213-resize[data-edge=n]{top:0;left:12px;right:12px;height:6px;cursor:n-resize}'+
'.gg213-resize[data-edge=s]{bottom:0;left:12px;right:12px;height:6px;cursor:s-resize}'+
'.gg213-resize[data-edge=w]{left:0;top:12px;bottom:12px;width:6px;cursor:w-resize}'+
'.gg213-resize[data-edge=e]{right:0;top:12px;bottom:12px;width:6px;cursor:e-resize}'+
'.gg213-resize[data-edge=nw]{top:0;left:0;width:12px;height:12px;cursor:nw-resize}'+
'.gg213-resize[data-edge=ne]{top:0;right:0;width:12px;height:12px;cursor:ne-resize}'+
'.gg213-resize[data-edge=sw]{bottom:0;left:0;width:12px;height:12px;cursor:sw-resize}'+
'.gg213-resize[data-edge=se]{bottom:0;right:0;width:22px!important;height:22px!important;cursor:se-resize;background:linear-gradient(135deg,transparent 45%,#c5b17b 46%,#c5b17b 53%,transparent 54%,transparent 66%,#c5b17b 67%,#c5b17b 74%,transparent 75%)}'+
'.gg213-scroll{overflow:auto!important;overscroll-behavior:contain}'+
'dialog.gg213-placed.gg13[open]{display:flex!important;flex-direction:column;overflow:hidden!important}'+
'dialog.gg213-placed.gg13>main{height:auto!important;flex:1 1 auto;min-height:0;overflow:auto!important}'+
'dialog.gg213-placed.gg13>header,dialog.gg213-placed.gg13>footer{flex:none}'+
'#hud .gg-window[data-key=activity] .gg212-log{flex:1 1 auto;min-height:0}'+
'.gg213-placed:not(dialog){max-height:none!important;max-width:none!important}'+
'.gg213-placed{box-sizing:border-box!important}'+'.gg213-resize-tool{cursor:se-resize!important;touch-action:none!important;user-select:none;min-width:24px!important;min-height:22px!important;padding:2px 5px!important;float:right;font-size:13px!important;line-height:1!important;position:relative;z-index:60;pointer-events:auto!important}';
// RC84.7.8: geometry styles served by windows-rc8478.css instead of inline CSS.
function visible213(p){return !p.hidden&&(!p.matches('dialog')||p.open)&&p.getClientRects().length>0;}
function limits213(p){return {w:Math.max(1,innerWidth),h:Math.max(1,innerHeight),minW:Math.min(innerWidth,p.matches('dialog')?320:p.matches('.arsenal')?280:150),minH:Math.min(innerHeight,p.matches('dialog')?200:85)};}
function bound213(p,r){
 if(p.matches('.arsenal')&&
    document.documentElement.dataset.ggDevice!=='mobile'){

  const panel=p.getBoundingClientRect();

  const visible=[...p.querySelectorAll(
   '.gg-quick-bar,.gg-premium-slots,.gg-quick-expanded,.gg-quick-toggle,.ggMoveRC058C,.gg213-resize[data-edge="se"]'
  )].filter(el=>!el.hidden&&el.getClientRects().length);

  if(panel.width&&visible.length){
   const boxes=visible.map(el=>el.getBoundingClientRect());

   const left=Math.min(...boxes.map(b=>b.left))-panel.left;
   const right=Math.max(...boxes.map(b=>b.right))-panel.left;
   const top=Math.min(...boxes.map(b=>b.top))-panel.top;
   const bottom=Math.max(...boxes.map(b=>b.bottom))-panel.top;

   const minX=5-left;
   const maxX=Math.max(minX,innerWidth-right-5);
   const minY=5-top;
   const maxY=Math.max(minY,innerHeight-bottom-5);

   return {
    ...r,
    x:Math.max(minX,Math.min(maxX,r.x)),
    y:Math.max(minY,Math.min(maxY,r.y)),
    w:Math.max(280,Math.min(innerWidth,r.w)),
    h:Math.max(85,Math.min(innerHeight,r.h))
   };
  }
 }
const l=limits213(p),w=Math.max(l.minW,Math.min(l.w,r.w)),h=Math.max(l.minH,Math.min(l.h,r.h));return {x:Math.round(Math.max(0,Math.min(l.w-w,r.x))),y:Math.round(Math.max(0,Math.min(l.h-h,r.y))),w:Math.round(w),h:Math.round(h)};}
function rect213(p){const r=p.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};}
const geoProps213=['position','left','top','right','bottom','transform','margin','width','height','min-width','min-height','max-width','max-height'];
function place213(p,r){r=bound213(p,r);const values={position:'fixed',left:r.x+'px',top:r.y+'px',right:'auto',bottom:'auto',transform:'none',margin:'0',width:r.w+'px',height:r.h+'px','min-width':'0','min-height':'0','max-width':'none','max-height':'none'};for(const [k,v] of Object.entries(values))p.style.setProperty(k,v,'important');p.classList.add('gg213-placed','gg-custom-position');if(!p.matches('dialog')&&!p.matches('[data-key=activity]'))p.classList.add('gg213-scroll');return r;}
function clear213(p,m){for(const k of geoProps213){const saved=m.original[k];if(saved[0])p.style.setProperty(k,saved[0],saved[1]);else p.style.removeProperty(k);}p.classList.remove('gg213-placed','gg-custom-position','gg213-scroll');}
function restore213(p,m){if(!visible213(p)||gesture213?.p===p)return;const key=m.key(),saved=preferences.positions[key];if(m.activeKey!==key||m.theme!==preferenceKey()){clear213(p,m);m.activeKey=key;m.theme=preferenceKey();}const r=rect213(p);if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){place213(p,{x:saved.x,y:saved.y,w:Number.isFinite(saved.w)?saved.w:r.w,h:Number.isFinite(saved.h)?saved.h:r.h});return;}const bounded=bound213(p,r);if(p.matches('[data-key=activity]')||r.x<0||r.y<0||r.x+r.w>innerWidth+1||r.y+r.h>innerHeight+1)place213(p,bounded);}
function queueRestore213(){if(restoreQueued213)return;restoreQueued213=true;requestAnimationFrame(()=>{restoreQueued213=false;for(const [p,m] of managed213)restore213(p,m);});}
function begin213(e,p,m,edge){if(mobile1255())raise1255(p);if(e.button!==0||!visible213(p)||gesture213)return;if(!edge&&e.target.closest('button,input,select,textarea,a,[contenteditable]'))return;e.preventDefault();e.stopPropagation();const r=rect213(p);gesture213={p,m,edge,r,x:e.clientX,y:e.clientY,id:e.pointerId,tool:!!e.target.closest('.gg213-resize-tool')};try{p.setPointerCapture?.(e.pointerId);}catch{} }
function move213(e){const q=gesture213;if(!q||q.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();const {p,r,edge}=q,dx=e.clientX-q.x,dy=e.clientY-q.y,l=limits213(p);if(q.tool&&!q.latest&&Math.hypot(dx,dy)<5)return;let next={...r};if(!edge){next.x+=dx;next.y+=dy;}else{if(edge.includes('e'))next.w=Math.max(l.minW,Math.min(l.w-r.x,r.w+dx));if(edge.includes('s'))next.h=Math.max(l.minH,Math.min(l.h-r.y,r.h+dy));if(edge.includes('w')){next.x=Math.max(0,Math.min(r.x+r.w-l.minW,r.x+dx));next.w=r.x+r.w-next.x;}if(edge.includes('n')){next.y=Math.max(0,Math.min(r.y+r.h-l.minH,r.y+dy));next.h=r.y+r.h-next.y;}}q.latest=place213(p,next);}
function finish213(e){const q=gesture213;if(!q||q.id!==e.pointerId)return;gesture213=null;if(q.latest){q.m.expanded8478=null;preferences.positions[q.m.key()]=q.latest;savePreferences();}else if(q.tool&&e.type==='pointerup')toggleExpand8478(q.p,q.m);queueRestore213();}
function wire213(handle,p,m,edge){handle.addEventListener('pointerdown',e=>begin213(e,p,m,edge));}
function edge214(p,e){const r=p.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(x<0||y<0||x>r.width||y>r.height)return '';const n=y<=9?'n':y>=r.height-14?'s':'',w=x<=9?'w':x>=r.width-14?'e':'';return n+w;}
function managedTarget214(target){for(let p=target;p&&p.nodeType===1;p=p.parentElement){const m=managed213.get(p);if(m&&visible213(p))return {p,m};}return null;}
document.addEventListener('pointerdown',e=>{if(gesture213||e.button!==0)return;const found=managedTarget214(e.target);if(!found)return;const {p,m}=found;const handle=e.target.closest('.gg213-resize,.gg213-resize-tool');const edge=handle?.dataset.edge||(!e.target.closest('button,input,select,textarea,a,[contenteditable]')&&!((p.dataset.key==='pet'||p.id==='shipWindow')&&e.target.closest('.gg213-grip'))?edge214(p,e):'');if(edge)begin213(e,p,m,edge);},true);
document.addEventListener('pointermove',move213,true);for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,finish213,true);window.addEventListener('blur',()=>{if(gesture213)finish213({pointerId:gesture213.id});});
// RC84.7.8: shared and self-healing window controls.
function toggleExpand8478(p,m){
 if(!visible213(p))return;
 const key=m.key(),theme=preferenceKey(),current=rect213(p),saved=m.expanded8478;
 let next;
 if(saved&&saved.key===key&&saved.theme===theme){next=saved.rect;m.expanded8478=null;}
 else {m.expanded8478={key,theme,rect:current};const l=limits213(p);next={x:current.x,y:current.y,w:Math.min(l.w,Math.max(current.w*1.35,current.w+90)),h:Math.min(l.h,Math.max(current.h*1.32,current.h+70))};}
 preferences.positions[key]=place213(p,next);savePreferences();
}
function ensureTools8478(p,m,label){
 let head=p.querySelector(':scope > header,:scope > h2,:scope > .brand,:scope > [data-gg213-added]');
 if(!head){head=document.createElement('div');head.dataset.gg213Added='1';head.textContent=label;p.prepend(head);}
 if(m.head!==head){m.head=head;head.classList.add('gg213-grip');head.title='Arrastra para mover la ventana';wire213(head,p,m,null);}
 let box=head.querySelector(':scope > .gg8478-tools');
 if(!box){
  box=document.createElement('span');box.className='gg8478-tools';
  const resize=document.createElement('button');resize.type='button';resize.className='gg213-resize-tool gg8478-button';resize.dataset.edge='se';resize.textContent='⤡';resize.title='Arrastra para cambiar tamaño; con un clic alterna ampliación';resize.setAttribute('aria-label','Ampliar o ajustar tamaño de '+label);
  wire213(resize,p,m,'se');
  resize.addEventListener('click',e=>{if(e.detail===0)toggleExpand8478(p,m);});
  box.append(resize);head.append(box);
 }
 // Reuse the native close button when it exists, preserving the application handler.
 const candidate=[...head.querySelectorAll('button')].find(b=>!b.classList.contains('gg213-resize-tool')&&!b.dataset.gg8478Fallback&&(/^(?:cerrar(?:\s.*)?|[×✕−–-])$/i.test(b.textContent.trim())||/^cerrar\b/i.test(b.getAttribute('aria-label')||b.title||'')));
 let close=box.querySelector('.gg8478-close');
 if(candidate&&candidate!==close){if(close?.dataset.gg8478Fallback)close.remove();close=candidate;box.append(close);}
 if(!close){close=document.createElement('button');close.type='button';close.dataset.gg8478Fallback='1';close.onclick=()=>{
   if(p.matches('dialog')){if(p.open)p.close();}
   else if(p.id==='targetPanel'){window.ggDismissTarget8478?.();p.hidden=true;}
   else if(p.id==='eventFeedDetails'){document.getElementById('eventFeedToggle')?.click();}
   else{p.hidden=true;layout();}
  };box.append(close);}
 close.classList.add('gg8478-button','gg8478-close');if(close.textContent!=='−')close.textContent='−';close.title='Cerrar ventana';close.setAttribute('aria-label','Cerrar '+label);
}
function register213(p,key,label){
 if(!p)return;
 let m=managed213.get(p);
 if(!m){const original=Object.fromEntries(geoProps213.map(k=>[k,[p.style.getPropertyValue(k),p.style.getPropertyPriority(k)]]));m={key,original,theme:null,activeKey:null};managed213.set(p,m);const observer=new MutationObserver(queueRestore213);m.observer=observer;observer.observe(p,{attributes:true,attributeFilter:['hidden','open','data-gg-window-key']});queueRestore213();}
 ensureTools8478(p,m,label);
 if(p.matches('.arsenal')&&!p.querySelector(':scope > .ggMoveRC058C')){
  const grip=document.createElement('span');
  grip.className='ggMoveRC058C gg213-grip';
  grip.textContent='✥ MOVER';
  grip.title='Arrastra para mover toda la barra';
  grip.setAttribute('aria-label','Mover barra rapida');
  wire213(grip,p,m,null);
  p.append(grip);
 }

 for(const edge of ['n','s','e','w','nw','ne','sw','se']){
  if(p.querySelector(':scope > .gg213-resize[data-edge="'+edge+'"]'))continue;
  const handle=document.createElement('span');handle.className='gg213-resize';handle.dataset.edge=edge;handle.setAttribute('aria-hidden','true');wire213(handle,p,m,edge);p.append(handle);
 }
}

function scan213(){register213(document.getElementById('eventFeedDetails'),()=> 'event-details','EVENTOS');register213(hud.querySelector('.gg-mission-tracker'),()=> 'mission-tracker','Misiones');register213(hud.querySelector('.gg-spaceball-score'),()=> 'spaceball','Spaceball');for(const [key,p] of movable)register213(p,()=>key,key==='radar'?'MINIMAPA':key==='arsenal'?'ARSENAL':key==='vitals'?'NAVE':key.toUpperCase());for(const [name,p] of panels)register213(p,()=>name==='Registro'?'activity':'panel:'+name,name);register213(hud.querySelector('.target'),()=> 'target','OBJETIVO');for(const p of document.querySelectorAll('dialog')){if(p.classList.contains('gg-group-window'))continue;if(p.closest('#hud')||p.matches('.gg13,#gg171-star-dialog,.gg-layout-settings')||p.querySelector(':scope > header,:scope > h2,:scope > main > h2'))register213(p,()=>p.dataset.ggWindowKey||'dialog:'+(p.id||p.className.split(/\s+/)[0]||'menu'),p.id==='gg171-star-dialog'?'SISTEMA ESTELAR':'MENÚ');}for(const p of managed213.keys())if(!p.isConnected){managed213.get(p)?.observer?.disconnect();managed213.delete(p);}}
window.gg213Windows={restoreAll(){scan213();for(const [p,m] of managed213)restore213(p,m);}};
const windowObserver213=new MutationObserver(()=>{scan213();queueRestore213();});windowObserver213.observe(document.body,{childList:true});windowObserver213.observe(hud,{childList:true});window.addEventListener('resize',queueRestore213);window.addEventListener('gg:visualTheme',queueRestore213);scan213();


const shipPanel=panels.get('Nave');
if(shipPanel){
 const closeShip=document.createElement('button');
 closeShip.type='button';closeShip.textContent='Cerrar';closeShip.className='small';
 closeShip.onclick=()=>{shipPanel.hidden=true;layout();};
 const header=shipPanel.querySelector('h2');
 header.title='Arrastra la cabecera para mover SHIP';
 header.append(closeShip);
}
let scanQueued8478=false;
const controlsObserver8478=new MutationObserver(records=>{
 if(scanQueued8478||!records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&n.matches('header,h2,dialog,.gg-window,.gg213-grip,.gg8478-tools,.gg8478-close,.gg-mission-tracker,.gg-spaceball-score,button'))))return;
 scanQueued8478=true;requestAnimationFrame(()=>{scanQueued8478=false;scan213();});
});
controlsObserver8478.observe(document.body,{childList:true,subtree:true});
window.ggInstallCommunityChat?.(panels.get('Chat'));

// GG_RC1255_MOBILE_WINDOWS
const mobile1255=()=>document.documentElement.dataset.ggDevice==='mobile';

let front1255=100;
const opened1255=new Map();

function raise1255(p){
 if(!mobile1255()||!p)return;
 p.style.setProperty('z-index',String(++front1255),'important');
}

function close1255(p){
 if(!p)return;
 if(p.matches('dialog')){
  if(p.open)p.close();
 }else{
  p.hidden=true;
 }
 layout();
}


// GG_RC1256_MOBILE_TOGGLE
const mobile1256=()=>document.documentElement.dataset.ggDevice==='mobile';

const menuWindows1256=new Map();

function active1256(p){
 return !!p&&p.isConnected&&!p.hidden&&
 (!p.matches('dialog')||p.open)&&
 getComputedStyle(p).display!=='none'&&
 getComputedStyle(p).visibility!=='hidden';
}

function windows1256(){
 return [...new Set([
  ...managed213.keys(),
  ...document.querySelectorAll('dialog[open],#hud .gg-window')
 ])].filter(active1256);
}


// GG_RC1257_EXCLUSIVE_WINDOWS
let sequence1257=0;

function menu1255(name,action){
 const sequence=++sequence1257;

 if(['Ayuda','Salir','Pantalla completa'].includes(name)){
  return action();
 }

 const direct=panels.get(name);
 const saved=menuWindows1256.get(name);
 const current=[saved,direct].find(active1256);

 if(current){
  close1255(current);
  menuWindows1256.delete(name);
  return;
 }

 const previous=[...new Set(menuWindows1256.values())];

 for(const p of previous){
  if(active1256(p))close1255(p);
 }

 menuWindows1256.clear();

 for(const p of document.querySelectorAll(
  'dialog[open],#hud .gg-window[data-key="module"]'
 )){
  if(active1256(p))close1255(p);
 }

 const before=new Set(windows1256());

 if(name==='Arsenal'&&direct){
  direct.hidden=false;
 }else{
  action();
 }

 function detect(){
  if(sequence!==sequence1257)return true;

  scan213();

  const p=[
   panels.get(name),
   ...windows1256().filter(p=>!before.has(p))
  ].find(active1256);

  if(!p)return false;

  menuWindows1256.set(name,p);
  raise1255(p);
  queueRestore213();
  return true;
 }

 if(!detect()){
  requestAnimationFrame(()=>{
   if(!detect()){
    setTimeout(detect,100);
    setTimeout(detect,350);
   }
  });
 }
}

document.addEventListener('pointerdown',e=>{
 if(!mobile1255())return;
 const found=managedTarget214(e.target);
 if(found)raise1255(found.p);
},true);


function toolbar(names,symbols,right){const bar=document.createElement('nav');bar.className='gg-tool'+(right?' gg-right':'');for(let i=0;i<names.length;i++){const name=names[i],b=document.createElement('button');b.type='button';b.append(menuIcon(symbols[i]));const label=document.createElement('span');label.textContent=name==='Piloto'?'USER':name==='Nave'?'SHIP':name==='Boosters'?'Potenciadores':name;b.append(label);b.title=label.textContent;b.setAttribute('aria-label',label.textContent);
if(name==='Piloto'||name==='Nave'){
 const target=panels.get(name);
 b.setAttribute('aria-controls',target.id);
 const sync=()=>b.setAttribute('aria-expanded',String(!target.hidden));
 new MutationObserver(sync).observe(target,{attributes:true,attributeFilter:['hidden']});sync();
}if(name==='Spaceball'){b.dataset.spaceballMenu='1';b.hidden=true;}b.onclick=()=>menu1255(name,()=>{if(name==='Spaceball'){window.ggToggleSpaceballScore?.();return;}if(name==='Arsenal'){const ar=panels.get('Arsenal');if(ar?.hidden){ar.hidden=false;queueRestore213();return;}hud.dataset.flightView='true';restoreHud.hidden=false;restoreHud.focus();return;}if(name==='Registro'){toggleActivity212();return;}if(name==='Sistema estelar'){document.getElementById('gg171-open')?.click();return;}if(name==='Configuración'){showSettings();return;}if(name==='Sonido'){showSettings('Audio');return;}if(name==='Ayuda'){window.open('/wiki.html','_blank','noopener,noreferrer');return;}if(preferences.focus&&['P.E.T.','Grupo','Chip','Piloto'].includes(name)){preferences.focus=false;savePreferences();applyPreferences();}if(['Tienda','Hangar','Inventario','Portales','Facción','Grupo','Clan','Misiones','Registro','Skylab','Refinación','Comercio','Habilidades','Minas','Chip','Ensamblaje','VANT','Perfil del piloto','Logros','Boosters','Estaciones CBS','Subastas','Clasificación','UBA','Invasión','Spaceball','Hitac','Hielo','Banco'].includes(name)&&window.gg13Open){window.gg13Open(name);return;}if(name==='Salir'){document.getElementById('exit')?.click();return;}if(name==='Pantalla completa'){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.();return;}if(!panels.has(name))panels.set(name,panel(name,'module'));const p=panels.get(name);if(!p)return;if(!mobile1255()&&p.hidden&&p.dataset.key==='module')for(const q of hud.querySelectorAll('.gg-window[data-key="module"]'))q.hidden=true;p.hidden=!p.hidden;});bar.append(b);}hud.append(bar);}
const missionIcon=icons[menus.indexOf('Misiones')];
const mainMenu=menus.map((name,i)=>({name,icon:icons[i]})).filter(x=>!['Misiones','Banco','Minas','Facción','Estaciones CBS','Chip','Habilidades'].includes(x.name)).map(x=>x.name==='Inventario'?{name:'Misiones',icon:missionIcon}:x).filter(x=>!['VANT','Invasión','Spaceball','Hitac','Hielo'].includes(x.name));const shipMenuIndex=mainMenu.findIndex(x=>x.name==='Nave');if(shipMenuIndex>=0&&shipMenuIndex!==1)mainMenu.splice(1,0,mainMenu.splice(shipMenuIndex,1)[0]);mainMenu.splice(mainMenu.findIndex(x=>x.name==='Sistema estelar')+1,0,{name:'Minimapa',icon:'M3 3h18v18H3Z M3 9h18M3 15h18M9 3v18M15 3v18'});mainMenu.push({name:'Spaceball',icon:icons[menus.indexOf('Spaceball')]});toolbar(mainMenu.map(x=>x.name),mainMenu.map(x=>x.icon),false);queueMicrotask(layout);toolbar(['Banco','Mensajes','Notificaciones','Configuración','Ayuda','Salir','Pantalla completa','Sonido'],[icons[menus.indexOf('Banco')],...rightIcons,'M3 9h4l5-4v14l-5-4H3Z M15 9a4 4 0 0 1 0 6 M18 6a8 8 0 0 1 0 12'],true);if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(layout);for(const p of [...hud.querySelectorAll('.gg-tool,.gg-window[data-key=pet],.gg-window[data-key=group],.gg-window[data-key=chip]')])ro.observe(p);}if(typeof MutationObserver!=='undefined'){const mo=new MutationObserver(layout);mo.observe(hud,{subtree:true,attributes:true,attributeFilter:['hidden']});}
const arsenal=hud.querySelector('.arsenal'),fire=document.getElementById('fire');if(arsenal&&fire){const slots=document.createElement('div');slots.className='gg-slots';fire.textContent='LÁSER';fire.dataset.slot='1';slots.setAttribute('aria-label','Arsenal de 20 ranuras');slots.append(fire);for(let i=1;i<20;i++){const b=document.createElement('button');b.type='button';b.textContent=i<10?String(i+1):['✦','◈','◎','⌖','✥','⚙','↔','▣','+','…'][i-10];b.title='Ranura '+(i+1)+' pendiente';b.dataset.slot=String(i+1);b.disabled=true;slots.append(b);}arsenal.append(slots);const premiumBar=document.createElement('div');premiumBar.id='gg-premium-slots';premiumBar.className='gg-premium-slots';premiumBar.hidden=true;premiumBar.setAttribute('aria-label','Accesos Premium F1 a F10');for(let i=1;i<=10;i++){const b=document.createElement('button');b.type='button';b.dataset.premiumSlot=String(i);b.textContent='F'+i;b.title='F'+i;b.onclick=()=>{if(!premiumBar.hidden&&window.ggArsenalCanUse?.())(window.ggQuickArsenal?window.ggQuickArsenal.useSlot(i-1):slots.querySelector('[data-slot="'+i+'"]')?.click());};premiumBar.append(b);}arsenal.append(premiumBar);}}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();})();
