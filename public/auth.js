'use strict';
(()=>{const el=id=>document.getElementById(id),form=el('join');let register=false,busy=false,passThrough=false;
 const preference=document.createElement('section');
preference.id='rc07Preference';
preference.innerHTML=`
<h2>ELIGE TU EXPERIENCIA</h2>
<label class="rc07-card rc07-gold">
<img src="/assets/goliath-rc202/base.webp" alt="GOLD">
<span><input type="radio" name="preferredMode" value="gold" checked> GOLD GAMING
<small>Experiencia moderna y exclusiva</small></span>
</label>
<label class="rc07-card rc07-retro">
<span><input type="radio" name="preferredMode" value="classic"> RETRO GAMING
<small>Experiencia visual clasica</small></span>
</label>
<div class="rc07-pvp">
<strong>SERVER PRUEBA PVP</strong>
<b>BETA POR TIEMPO LIMITADO</b>
<p>Equipamiento completo, municion ilimitada y recursos desde el primer ingreso.</p>
<small>Crea tu cuenta GOLD GAMING para acceder desde el menu principal.</small>
</div>`;
const fields=document.createElement('div');
fields.id='rc07Fields';
while(form.firstChild)fields.appendChild(form.firstChild);
form.append(fields,preference);


 // RC084_MODE_SAVE
 let modeAuthenticated=false;
 let modeSaveQueue=Promise.resolve();

 function saveVisualMode(){
  if(!modeAuthenticated)return modeSaveQueue;
  const preferredMode=window.ggVisualTheme?.current();
  if(!['gold','classic'].includes(preferredMode))
   return modeSaveQueue;

  modeSaveQueue=modeSaveQueue.catch(()=>{}).then(async()=>{
   const response=await fetch('/api/v13/visual-mode',{
    method:'POST',
    credentials:'same-origin',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({preferredMode})
   });
   if(!response.ok)throw Error('No se guardo el modo visual');
  });

  modeSaveQueue.catch(e=>console.warn(e.message));
  return modeSaveQueue;
 }

 window.addEventListener('gg:visualTheme',()=>{
  saveVisualMode();
 });

function mode(){
preference.hidden=!register;
form.classList.toggle('rc07-register',register);
el('registerFields').hidden=!register;el('confirmFields').hidden=!register;const companies=el('companyOptions');companies.hidden=companies.disabled=!register;for(const radio of companies.querySelectorAll('input'))radio.required=register;el('email').required=register;el('confirmPassword').required=register;el('password').autocomplete=register?'new-password':'current-password';el('launch').textContent=register?'CREAR CUENTA':'INICIAR SESIÓN';el('authMode').textContent=register?'Ya tengo una cuenta':'Crear una cuenta';}
 el('authMode').onclick=()=>{if(!busy){register=!register;mode();}};mode();
 async function post(action,data){const res=await fetch('/api/auth/'+action,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await res.json();if(!res.ok||!result.ok)throw Error(result.error||'No se pudo completar');return result;}
 function reconnect(){return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{socket.off('connect',ok);reject(Error('No se pudo reconectar; vuelve a iniciar sesión.'));},10000);function ok(){clearTimeout(timeout);resolve();}socket.disconnect();socket.once('connect',ok);socket.connect();});}
 form.addEventListener('submit',async e=>{if(passThrough)return;e.preventDefault();e.stopImmediatePropagation();if(busy)return;const password=el('password').value;if(register&&password!==el('confirmPassword').value){el('joinStatus').textContent='Las contraseñas no coinciden.';return;}busy=true;el('launch').disabled=true;el('authMode').disabled=true;el('joinStatus').textContent=register?'Creando cuenta…':'Verificando cuenta…';try{const data={username:el('nick').value.trim(),password};if(register){data.email=el('email').value.trim();data.company=Number(new FormData(form).get('company'));data.preferredMode=new FormData(form).get('preferredMode');}const r=await post(register?'register':'login',data);el('nick').value=r.username;modeAuthenticated=false;window.ggVisualTheme?.set(r.preferredMode==='classic'?'classic':'gold');modeAuthenticated=true;el('password').value='';el('confirmPassword').value='';await window.ggCommandCenterRC10(r);await reconnect();passThrough=true;form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));passThrough=false;}catch(err){el('joinStatus').textContent=err.message;}finally{busy=false;el('authMode').disabled=false;el('launch').disabled=!socket.connected;}},true);
 el('exit').onclick=async()=>{
 if(typeof window.ggLogoutActionRC057==='function'&&socket.connected){
  return window.ggLogoutActionRC057();
 }
 el('exit').disabled=true;try{await saveVisualMode();await post('logout',{});modeAuthenticated=false;profile=null;socket.disconnect();location.reload();}catch(err){notice(err.message);el('exit').disabled=false;}};
 // The game HUD is the sole writer of pilot progress; avoid alternating text and panel height.
})();

/* RC05.3 - RECORDAR USUARIO */
(()=>{
 const nick=document.getElementById('nick');
 const password=document.getElementById('password');
 if(!nick||!password)return;

 const form=nick.closest('form');
 if(!form)return;

 const key='gg.remember.username.rc053';

 form.setAttribute('autocomplete','on');
 nick.setAttribute('autocomplete','username');

 try{
  const saved=localStorage.getItem(key);
  if(saved&&!nick.value)nick.value=saved;
 }catch(e){}

 form.addEventListener('submit',()=>{
  try{
   localStorage.setItem(key,nick.value.trim());
  }catch(e){}
 },true);
})();
