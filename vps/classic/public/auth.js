
'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const form=el('join');
 let busy=false,passThrough=false,legacy=false;
 const passwordLabel=document.querySelector('label[for="password"]');

 el('authMode').hidden=true;
 el('nick').hidden=true;
 document.querySelector('label[for="nick"]').hidden=true;
 el('password').hidden=true;
 el('password').required=false;
 passwordLabel.hidden=true;
 el('launch').textContent='ENTRAR CON CUENTA GOLD';

 function reconnect(){
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{
    socket.off('connect',ok);
    reject(Error('No se pudo conectar al servidor PVP'));
   },10000);
   function ok(){clearTimeout(timer);resolve();}
   socket.disconnect();
   socket.once('connect',ok);
   socket.connect();
  });
 }

 async function enter(){
  if(busy)return;
  busy=true;
  el('launch').disabled=true;
  el('joinStatus').textContent='Validando cuenta GOLD...';
  try{
   const response=await fetch('/api/auth/gold-session',{
    method:'POST',
    credentials:'same-origin',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(
     legacy?{legacyPassword:el('password').value}:{})
   });
   const r=await response.json();
   if(!response.ok||!r.ok){
    if(r.legacyRequired){
     legacy=true;
     el('password').hidden=false;
     passwordLabel.hidden=false;
     passwordLabel.textContent='ANTIGUA CONTRASEÑA PVP';
    }
    throw Error(r.error||'Acceso no disponible');
   }
   el('nick').value=r.username;
   el('password').value='';
   
const mobileRC061 =
 /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
 (navigator.maxTouchPoints>1 &&
 /Macintosh/i.test(navigator.userAgent));

document.documentElement.dataset.ggDevice =
 mobileRC061?'mobile':'pc';

try{
 localStorage.setItem(
 'gg.device.interface',
 mobileRC061?'mobile':'pc'
 );
}catch(e){}

await reconnect();
   passThrough=true;
   form.dispatchEvent(new Event('submit',{
    bubbles:true,cancelable:true
   }));
   passThrough=false;
  }catch(e){
   el('joinStatus').textContent=e.message;
  }finally{
   busy=false;
   el('launch').disabled=false;
  }
 }

 form.addEventListener('submit',e=>{
  if(passThrough)return;
  e.preventDefault();
  e.stopImmediatePropagation();
  enter();
 },true);

 const back=document.createElement('a');
 back.href='https://192.141.168.176/';
 back.textContent='Volver a GOLD GAMING';
 form.append(back);

 el('exit').onclick=async()=>{
 if(typeof window.ggLogoutActionRC057==='function'&&socket.connected){
  return window.ggLogoutActionRC057();
 }
 
  try{
   await fetch('/api/auth/logout',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:'{}'
   });
  }finally{
   profile=null;
   socket.disconnect();
   location.assign(back.href);
  }
 };
 enter();
})();
