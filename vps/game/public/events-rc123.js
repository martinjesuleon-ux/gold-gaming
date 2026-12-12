
// GG_RC123_EVENTS
(()=>{
 const hud=document.getElementById('hud');
 const feed=document.getElementById('eventFeed');
 const details=document.getElementById('eventFeedDetails');
 const toggle=document.getElementById('eventFeedToggle');

 if(!hud||!feed||!details)return;

 const media=matchMedia(
  '(max-width:1000px), (pointer:coarse)'
 );

 const button=document.createElement('button');
 button.id='gg123EventsButton';
 button.type='button';
 button.textContent='EVENTOS';
 button.title='Eventos';
 button.setAttribute('aria-label','Eventos');
 button.setAttribute('aria-expanded','false');

 document.body.appendChild(button);

 let opened=false;

 function sync(){

  const mobile=media.matches||
  document.documentElement.dataset.ggDevice==='mobile';

  button.hidden=!mobile||hud.hidden;

  feed.classList.toggle(
   'gg123Mobile',mobile
  );

  feed.classList.toggle(
   'gg123Closed',mobile&&!opened
  );

  button.setAttribute(
   'aria-expanded',String(opened)
  );

  button.style.background=
   opened?'#59451d':'#17212e';
 }

 button.addEventListener('pointerdown',e=>{
  e.stopPropagation();
 });

 button.addEventListener('click',e=>{
  e.stopPropagation();

  opened=!opened;

  if(opened&&details.hidden){
   if(toggle)toggle.click();
   else details.hidden=false;
  }

  sync();
 });

 media.addEventListener('change',sync);
  new MutationObserver(sync).observe(
   document.documentElement,{
    attributes:true,
    attributeFilter:['data-gg-device']
   }
  );

 new MutationObserver(sync).observe(
  hud,{
   attributes:true,
   attributeFilter:['hidden']
  }
 );

 sync();
})();
