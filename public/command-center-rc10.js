(()=>{
 window.ggCommandCenterRC10=account=>new Promise(resolve=>{
  const panel=document.createElement('section');
  panel.id='ggCommandCenter';
  panel.innerHTML=`
   <header>
    <strong>GOLD GAMING</strong>
    <button type="button" id="ccLogout">CERRAR SESION</button>
   </header>
   <main>
    <h1>CENTRO DE OPERACIONES</h1>
    <p id="ccPilot"></p>
    <div class="ccOverview">
 <article>
  <h2>PERFIL DEL PILOTO</h2>
  <div id="ccProfile">Consultando cuenta...</div>
 </article>
 <article>
  <h2>ESTADISTICAS</h2>
  <div id="ccStats">Consultando progreso...</div>
 </article>
 <article>
  <h2>ESTADO DEL SERVIDOR</h2>
  <div id="ccServer">Consultando conexion...</div>
 </article>
</div>
<h2>SELECCIONA TU MODO DE JUEGO</h2>
    <div class="ccModes">
     <button type="button" data-mode="gold">
      <img src="/landing-gold.webp" alt="">
      <strong>GOLD</strong>
      <small>Universo original</small>
     </button>
     <button type="button" data-mode="classic">
      <img src="/landing-retro.webp" alt="">
      <strong>RETRO</strong>
      <small>Universo clasico</small>
     </button>
     <button type="button" data-mode="pvp">
      <strong>PVP</strong>
      <small>Servidor de pruebas y combate</small>
     </button>
    </div>
    <h2>DISPOSITIVO</h2>
    <div class="ccDevices">
     <button type="button" data-device="pc">PC</button>
     <button type="button" data-device="mobile">MOVIL</button>
    </div>
    <button type="button" id="ccPlay">DESPEGAR</button>
    <p id="ccStatus">Selecciona tu modo de juego</p>
    <progress id="ccProgress" hidden></progress>
<h2>EVENTOS SEMANALES</h2>
<div class="ccWeek">
 <article>LUNES</article>
 <article>MARTES</article>
 <article>MIERCOLES</article>
 <article>JUEVES</article>
 <article>VIERNES</article>
 <article>SABADO</article>
 <article>DOMINGO</article>
</div>
<div class="ccBottom">
 <article><h2>REGISTROS DE COMBATE</h2>
 <p>Historial del piloto</p></article>
 <article><h2>RECOMPENSAS DIARIAS</h2>
 <div id="ccDaily">Consultando...</div></article>
 <article><h2>ANUNCIOS</h2>
 <p>RC10 - Nuevo centro de operaciones.</p></article>
 <article><h2>CUPONES</h2>
 <p>Canje disponibles desde el banco del juego.</p></article>
 <article><h2>REFERIDOS</h2>
 <div id="ccReferrals">Consultando...</div></article>
</div>
   </main>`;
  document.body.append(panel);
  const q=s=>panel.querySelector(s);
  q('#ccPilot').textContent='BIENVENIDO, '+account.username;
 const api=async path=>{
  const r=await fetch(path,{credentials:'same-origin',cache:'no-store'});
  if(!r.ok)throw Error('Datos no disponibles');
  return r.json();
 };
 const fmt=v=>Number(v).toLocaleString('es-CL');
 function show(selector,rows){
  const target=q(selector);
  target.replaceChildren();
  for(const [label,value] of rows){
   const line=document.createElement('div');
   line.className='ccStatLine';
   const name=document.createElement('span');
   const val=document.createElement('b');
   name.textContent=label;
   val.textContent=value;
   line.append(name,val);
   target.append(line);
  }
 }
 show('#ccProfile',[
  ['Piloto',account.username],
  ['Modo preferido',account.preferredMode==='classic'?'RETRO':'GOLD']
 ]);
 api('/api/v13/inventory').then(d=>{
  const candidates=[d,d.balance,d.progress,d.pilot,d.account].filter(Boolean);
  const rows=[];
  for(const [key,label] of [
   ['credits','Creditos'],['uridium','Uridium'],
   ['honor','Honor'],['experience','Experiencia'],
   ['level','Nivel']
  ]){
   const source=candidates.find(o=>o[key]!=null&&Number.isFinite(Number(o[key])));
   if(source)rows.push([label,fmt(source[key])]);
  }
  if(rows.length)show('#ccStats',rows);
  else q('#ccStats').textContent='Estadisticas pendientes de integracion';
 }).catch(()=>q('#ccStats').textContent='Datos no disponibles');
 api('/server-menu').then(()=>{
  show('#ccServer',[['GOLD','Disponible'],['Conexion','Activa']]);
 }).catch(()=>q('#ccServer').textContent='No disponible');
 api('/api/v13/daily').then(d=>{
  const day=d.day??d.currentDay??d.streak;
  q('#ccDaily').textContent=day!=null?'Dia '+day:'Calendario disponible en el juego';
 }).catch(()=>q('#ccDaily').textContent='Datos no disponibles');
 api('/api/v13/referrals').then(d=>{
  q('#ccReferrals').textContent=d.enabled?'Programa de referidos activo':'Programa no habilitado';
 }).catch(()=>q('#ccReferrals').textContent='Datos no disponibles');

  let mode=account.preferredMode==='classic'?'classic':'gold';
  let device=matchMedia('(pointer:coarse)').matches?'mobile':'pc';
  try{
   device=localStorage.getItem('gg.device.interface')||device;
  }catch{}
  function refresh(){
   panel.querySelectorAll('[data-mode]').forEach(b=>{
    b.classList.toggle('selected',b.dataset.mode===mode);
   });
   panel.querySelectorAll('[data-device]').forEach(b=>{
    b.classList.toggle('selected',b.dataset.device===device);
   });
  }
  panel.querySelectorAll('[data-mode]').forEach(b=>{
   b.onclick=()=>{mode=b.dataset.mode;refresh();};
  });
  panel.querySelectorAll('[data-device]').forEach(b=>{
   b.onclick=()=>{device=b.dataset.device;refresh();};
  });
  q('#ccLogout').onclick=async()=>{
   try{
    const r=await fetch('/api/auth/logout',{
     method:'POST',credentials:'same-origin',
     headers:{'Content-Type':'application/json'},
     body:'{}'
    });
    if(!r.ok)throw Error('No se pudo cerrar sesion');
    location.reload();
   }catch(e){q('#ccStatus').textContent=e.message;}
  };
  q('#ccPlay').onclick=async()=>{
   const buttons=[...panel.querySelectorAll('button:not(:disabled)')];
   buttons.forEach(b=>b.disabled=true);
   q('#ccProgress').hidden=false;
   try{
    document.documentElement.dataset.ggDevice=device;
    try{localStorage.setItem('gg.device.interface',device);}catch{}
    if(mode==='pvp'){
 q('#ccStatus').textContent='Conectando al servidor PVP...';
 const response=await fetch('/server-menu',{cache:'no-store'});
 if(!response.ok)throw Error('Servidor PVP no disponible');
 const menu=await response.json();
 if(!menu.destination)throw Error('Enlace PVP no configurado');
 const url=new URL(menu.destination);
 if(url.protocol!=='https:'||url.origin===location.origin)
  throw Error('Enlace PVP no valido');
 location.assign(url.href);
 return;
}
window.ggVisualTheme?.set(mode);
    if(mode==='classic'){
     q('#ccStatus').textContent='Cargando texturas RETRO...';
     const loader=window.ggLocalPack;
     if(!loader?.loadServer84)throw Error('Cargador no disponible');
     const ok=await loader.loadServer84();
     if(!ok)throw Error('No se completo la carga RETRO. Reintenta.');
    }
    q('#ccStatus').textContent='Conectando al universo...';
    panel.remove();
    resolve();
   }catch(e){
    q('#ccStatus').textContent=e.message;
    q('#ccProgress').hidden=true;
    buttons.forEach(b=>b.disabled=false);
   }
  };
  refresh();
 });
})();
