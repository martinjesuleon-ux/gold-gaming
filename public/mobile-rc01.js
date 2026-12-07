(()=>{
 const media=matchMedia('(pointer:coarse) and (max-width:1400px)');
 const hud=document.getElementById('hud');
 if(!hud)return;

 const ui=document.createElement('div');
 ui.id='gg-mobile-rc01';
 ui.hidden=true;
 ui.innerHTML=`
 <div class="gg-m-joystick">
  <div class="gg-m-stick"></div>
 </div>
 <div class="gg-m-actions"></div>`;
 document.body.append(ui);

 const actions=ui.querySelector('.gg-m-actions');
 const joy=ui.querySelector('.gg-m-joystick');
 const stick=ui.querySelector('.gg-m-stick');

 const codes=[
 ['LCB-10','X1'],['UCB-100','X4'],['RSB-75','RSB'],
 ['PLT-3030','MISIL'],['R-IC3','ICE'],['EMP','EMP'],
 ['ISH-01','ISH'],['SMB-01','SMB'],['ACM-01','MINA'],
 ['pet:deploy','PET']
 ];

 const buttons=codes.map(([id,label])=>{
  const b=document.createElement('button');
  b.type='button';
  b.className='gg-m-button gg-quick-slot';
  b.textContent=label;
  b.title=label;
  b.onclick=()=>window.ggQuickArsenal?.mobileUseRC01(id);
  actions.append(b);
  return {b,id};
 });

 const config=document.createElement('button');
 config.type='button';
 config.className='gg-m-button';
 config.textContent='CFG';
 config.onclick=()=>document.getElementById('shipConfigSwitch')?.click();
 actions.append(config);

 const attack=document.createElement('button');
 attack.type='button';
 attack.className='gg-m-attack';
 attack.innerHTML='<strong>⊕</strong>ATACAR';
 attack.onclick=()=>document.getElementById('fire')?.click();
 actions.append(attack);

 let pointer=null,dx=0,dy=0;

 function move(e){
  const r=joy.getBoundingClientRect();
  let x=e.clientX-r.left-r.width/2;
  let y=e.clientY-r.top-r.height/2;
  const n=Math.hypot(x,y);
  if(n>42){x*=42/n;y*=42/n;}
  stick.style.transform=`translate(${x}px,${y}px)`;
  dx=x/42;dy=y/42;
 }

 function stop(){
  if(pointer!==null)window.ggMobileMoveRC01?.(0,0);
  pointer=null;dx=dy=0;
  stick.style.transform='';
 }

 joy.addEventListener('pointerdown',e=>{
  if(pointer!==null)return;
  e.preventDefault();
  pointer=e.pointerId;
  joy.setPointerCapture(pointer);
  move(e);
 });

 joy.addEventListener('pointermove',e=>{
  if(e.pointerId===pointer)move(e);
 });

 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  joy.addEventListener(name,e=>{
   if(e.pointerId===pointer)stop();
  });
 }

 window.addEventListener('blur',stop);

 setInterval(()=>{
  if(ui.hidden||pointer===null)return;
  window.ggMobileMoveRC01?.(dx,dy);
 },110);

 function refresh(){
  const active=media.matches&&!hud.hidden;
  document.documentElement.classList.toggle('gg-mobile',active);
  ui.hidden=!active;
  if(!active){if(pointer!==null)stop();return;}

  for(const {b,id} of buttons){
   window.ggQuickArsenal?.mobilePaintRC01(b,id);
  }

  attack.classList.toggle('active',
   !!document.getElementById('fire')?.classList.contains('active'));
 }

 setInterval(refresh,250);
 refresh();
})();
