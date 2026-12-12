
// GG_RC1231_CINEMATIC_EVENTS
(()=>{
 const banner=document.getElementById('eventAnnouncement');
 if(!banner)return;

 function update(){

  if(banner.hidden)return;

  const raw=banner.textContent.trim();

  const title=raw
   .replace(/^[\uFFFD\u003F\u00A1\s]+/,'')
   .replace(/\s+HA COMENZADO!?/gi,' INICIADO!')
   .replace(/\s+HA FINALIZADO!?/gi,' FINALIZADO!');

  if(raw!==title)banner.textContent=title;

  const key=title.toLowerCase();

  const ended=/finalizado|terminado/.test(key);

  let description=ended
   ?'Gracias por participar'
   :'Evento disponible';

  if(!ended){

   if(key.includes('spaceball'))
    description='Spaceball abierto en 4-4';

   else if(key.includes('invasion')||key.includes('invasi?n'))
    description='Portal de invasion disponible';

   else if(key.includes('uba'))
    description='Arena de batalla disponible';

   else if(key.includes('uridium'))
    description='Bonificacion de Uridium activa';
  }

  banner.dataset.gg123Description=description;
 }

 new MutationObserver(update).observe(banner,{
  childList:true,
  characterData:true,
  subtree:true,
  attributes:true,
  attributeFilter:['hidden']
 });

 update();
})();
