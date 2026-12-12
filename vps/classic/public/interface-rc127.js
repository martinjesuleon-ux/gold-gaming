
// GG_RC127_ARSENAL
(()=>{
 function init(){
  const hud=document.getElementById('hud');
  if(!hud)return;

  const html=document.documentElement;
  const button=document.createElement('button');

  button.id='gg127Restore';
  button.type='button';
  button.textContent='MOSTRAR INTERFAZ';
  button.hidden=true;

  document.body.append(button);

  // GG_RC1273_QUICK

  const quick=document.createElement('button');
  quick.id='gg127Quick';
  quick.type='button';
  quick.textContent='BARRA RAPIDA';
  quick.hidden=true;
  quick.setAttribute('aria-expanded','false');

  const controls=document.createElement('div');
  controls.id='gg127Controls';
  document.body.append(controls);
  controls.append(button,quick);

  quick.onclick=()=>{
   const opened=html.classList.toggle('gg127QuickOpen');

   quick.textContent=opened?
    'OCULTAR BARRA':'BARRA RAPIDA';

   quick.setAttribute('aria-expanded',String(opened));
  };

  for(const b of [button,quick]){
   b.addEventListener('pointerdown',e=>e.stopPropagation());
  }



  function markMini(){
   const mini=document.getElementById('mini');
   if(!mini)return;

   let node=mini;

   while(node&&node!==hud){
    node.classList.add('gg127MiniPath');
    node=node.parentElement;
   }

   const radar=mini.closest('.radar');
   if(radar)radar.classList.add('gg127MiniPanel');
  }

  function sync(){
   const active=!hud.hidden&&
    hud.dataset.flightView==='true';

   
   if(active){
    markMini();

    // GG_RC1272_SHIP
    let ship=document.getElementById('shipWindow');

    while(ship&&ship!==hud){
     ship.classList.add('gg127ShipPath');
     ship=ship.parentElement;
    }
   }


   html.classList.toggle('gg127Flight',active);
   button.hidden=!active;

   quick.hidden=!active;
   controls.hidden=!active;

   if(!active){
    html.classList.remove('gg127QuickOpen');
    quick.textContent='BARRA RAPIDA';
    quick.setAttribute('aria-expanded','false');
   }

   if(active){
    const arsenal=hud.querySelector('.arsenal');
    let node=arsenal;
    while(node&&node!==hud){
     node.classList.add('gg127QuickPath');
     node=node.parentElement;
    }
   }



   if(active&&document.activeElement?.closest('input,textarea,select')){
    document.activeElement.blur();
   }
  }

  button.onclick=()=>{
   hud.dataset.flightView='false';
   sync();
  };

  document.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b||!hud.contains(b))return;

   const name=[
    b.title,b.getAttribute('aria-label'),b.textContent
   ].filter(Boolean).join(' ').trim();

   if(!/^Arsenal(?:\s+Arsenal)*$/i.test(name))return;

   e.preventDefault();
   e.stopImmediatePropagation();

   hud.dataset.flightView=
    hud.dataset.flightView==='true'?'false':'true';

   sync();
  },true);

  new MutationObserver(sync).observe(hud,{
   attributes:true,
   attributeFilter:['hidden','data-flight-view']
  });

  sync();
 }

 if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',init);
 }else init();
})();
