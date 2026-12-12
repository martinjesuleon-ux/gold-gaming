'use strict';
(function(){
 const selector=document.getElementById('ggAdminSelector'),gold=document.getElementById('ggAdminGold'),pvp=document.getElementById('ggAdminPvp'),notice=document.getElementById('ggAdminNotice');
 let frame=document.getElementById('ggAdminFrame'),target='gold',password=null,writing=0,loading=true;
 function state(){
  selector.hidden=!password;gold.setAttribute('aria-pressed',String(target==='gold'));pvp.setAttribute('aria-pressed',String(target==='pvp'));
  gold.disabled=pvp.disabled=loading||writing>0;
  notice.textContent=password?'SERVIDOR ACTIVO: '+(target==='pvp'?'PVP — las acciones no afectan GOLD':'GOLD — las acciones no afectan PVP'):'';
 }
 function open(server){
  target=server;loading=true;writing=0;
  const next=document.createElement('iframe');next.id='ggAdminFrame';next.className='gg-admin-frame';next.title='Panel administrativo '+server.toUpperCase();next.src='/admin-panel-rc8484.html?embedded=1&server='+server;
  frame.replaceWith(next);frame=next;state();
 }
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==frame.contentWindow||!event.data)return;
  const d=event.data;
  if(d.kind==='gg-admin-ready'){if(password)frame.contentWindow.postMessage({kind:'gg-admin-login',password},location.origin);else{loading=false;state();}}
  else if(d.kind==='gg-admin-auth'&&typeof d.password==='string'&&d.password){password=d.password;loading=false;state();}
  else if(d.kind==='gg-admin-logout'){password=null;loading=false;writing=0;state();}
  else if(d.kind==='gg-admin-failed'){loading=false;state();notice.textContent='No se pudo conectar con '+target.toUpperCase()+'. Puedes volver al otro servidor.';}
  else if(d.kind==='gg-admin-busy'){writing=Math.max(0,Number(d.count)||0);state();}
  else if(d.kind==='gg-admin-resize'){const h=Number(d.height);if(Number.isFinite(h)&&h>=300)frame.style.height=Math.min(100000,h)+'px';}
 });
 const select=server=>{if(!password||loading||writing||server===target)return;open(server);};
 gold.onclick=()=>select('gold');pvp.onclick=()=>select('pvp');
 window.addEventListener('pagehide',()=>{password=null;});
 open('gold');
})();