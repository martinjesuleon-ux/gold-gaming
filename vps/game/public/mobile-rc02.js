(()=>{
 const hud=document.getElementById('hud');
 if(!hud)return;

 const panel=document.createElement('section');
 panel.id='ggMobileRC02';
 panel.innerHTML=`
 <div id="mobVitals">
  <span id="mobHP"></span>
  <span id="mobSHD"></span>
  <span id="mobCargo"></span>
 </div>
 <div id="mobTop">
  <button data-panel="chat">CHAT</button>
  <button data-panel="pet">PET</button>
  <button id="mobExit">SALIR</button>
 </div>
 <div id="mobJoystick"><i></i></div>
 <div id="mobArc"></div>
 <button id="mobAttack">◎<small>ATACAR</small></button>
 <button id="mobMenu">☰</button>
 <button id="mobSettings">⚙</button>
 `;
 
 document.body.append(panel);

 function syncMobileViewportRC026(){
  const active=!hud.hidden &&
   document.documentElement.dataset.ggDevice==='mobile';

  panel.classList.toggle('mobInFlight',active);

  if(!active)return;

  const v=window.visualViewport;
  panel.style.width=(v?.width||window.innerWidth)+'px';
  panel.style.height=(v?.height||window.innerHeight)+'px';
  panel.style.left=(v?.offsetLeft||0)+'px';
  panel.style.top=(v?.offsetTop||0)+'px';
 }

 new MutationObserver(syncMobileViewportRC026)
 .observe(hud,{attributes:true,attributeFilter:['hidden']});

 new MutationObserver(syncMobileViewportRC026)
 .observe(document.documentElement,{
  attributes:true,attributeFilter:['data-gg-device']
 });

 window.addEventListener('resize',syncMobileViewportRC026);
 window.visualViewport?.addEventListener('resize',syncMobileViewportRC026);
 window.visualViewport?.addEventListener('scroll',syncMobileViewportRC026);

 syncMobileViewportRC026();


 const q=s=>panel.querySelector(s);
 const arc=q('#mobArc');

 const actions=[
  ['ISH','ISH-01',52,8,'#65d9ff'],
  ['RSB','RSB-75',34,20,'#ff626b'],
  ['REP','cpu:repair',19,35,'#70dfa4'],
  ['EMP','EMP',52,36,'#d5b8ff'],
  ['X1','LCB-10',73,28,'#e6c16a'],
  ['CFG',null,8,56,'#d3dce8'],
  ['SMB','SMB-01',36,56,'#68d5ff'],
  ['X4','UCB-100',4,78,'#e6c16a'],
  ['MINA','ACM-01',31,78,'#e6c16a'],
  ['MISIL','PLT-3030',12,100,'#e6c16a'],
  ['PET','pet:deploy',37,103,'#bfa0ed']
 ];

 for(const [label,id,x,y,color] of actions){
  const b=document.createElement('button');
  b.className='mobAction';
  b.style.left=x+'%';
  b.style.top=y+'%';
  b.style.borderColor=color;
  b.style.color=color;
  b.textContent=label;
  b.title=label;
  b.onpointerdown=e=>{
   e.preventDefault();
   e.stopPropagation();
   if(label==='CFG'){
    document.getElementById('shipConfigSwitch')?.click();
    return;
   }
   window.ggQuickArsenal?.mobileUseRC02?.(id);
  };
  arc.append(b);
 }

 function desktopMenu(){
  document.documentElement.classList.toggle('mobDesktopMenu');
 }
 q('#mobMenu').onclick=desktopMenu;
 q('#mobSettings').onclick=desktopMenu;

 panel.querySelectorAll('[data-panel]').forEach(b=>{
  b.onclick=desktopMenu;
 });

 const attack=q('#mobAttack');
 const aim=document.createElement('canvas');
 aim.id='mobAimCanvas';
 panel.prepend(aim);

 let aimPointer=null,aimTimer=null;
 let aiming=false,chosen=null;
 let startX=0,startY=0,angle=-Math.PI/2;
 let aimFrame=0;

 function drawAim(){
  if(!aiming)return;
  const data=window.ggMobileAimRC024?.();
  const r=aim.getBoundingClientRect();
  aim.width=Math.round(r.width);
  aim.height=Math.round(r.height);
  const c=aim.getContext('2d');
  chosen=null;

  if(data){
   const ox=data.origin.x-r.left;
   const oy=data.origin.y-r.top;
   const reach=Math.hypot(r.width,r.height);
   const spread=Math.PI/8;

   c.beginPath();
   c.moveTo(ox,oy);
   c.arc(ox,oy,reach,angle-spread,angle+spread);
   c.closePath();
   c.fillStyle='rgba(230,190,80,.12)';
   c.fill();
   c.strokeStyle='rgba(245,210,120,.8)';
   c.lineWidth=1.5;
   c.stroke();

   let best=Infinity;
   for(const t of data.targets){
    const dx=t.x-data.origin.x;
    const dy=t.y-data.origin.y;
    const a=Math.atan2(dy,dx)-angle;
    const diff=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));
    if(diff>spread)continue;
    const score=diff*300+Math.hypot(dx,dy)*.2;
    if(score<best){best=score;chosen=t;}
   }

   if(chosen){
    c.beginPath();
    c.arc(chosen.x-r.left,chosen.y-r.top,18,0,Math.PI*2);
    c.strokeStyle='#ff5555';
    c.lineWidth=2.5;
    c.stroke();
   }
  }
  aimFrame=requestAnimationFrame(drawAim);
 }

 function beginAim(){
  if(aiming||aimPointer===null)return;
  aiming=true;
  aim.hidden=false;
  drawAim();
 }

 function finishAim(e,cancel=false){
  if(e.pointerId!==aimPointer)return;
  clearTimeout(aimTimer);
  cancelAnimationFrame(aimFrame);
  const target=chosen;
  const wasAiming=aiming;
  aimPointer=null;
  aiming=false;
  chosen=null;
  aim.hidden=true;

  if(cancel)return;
  if(wasAiming){
   if(target)window.ggMobileAttackRC024?.(target.id);
  }else{
   document.getElementById('fire')?.click();
  }
 }

 aim.hidden=true;
 attack.onpointerdown=e=>{
  e.preventDefault();
  e.stopPropagation();
  if(aimPointer!==null)return;
  aimPointer=e.pointerId;
  startX=e.clientX;
  startY=e.clientY;
  angle=-Math.PI/2;
  attack.setPointerCapture(e.pointerId);
  aimTimer=setTimeout(beginAim,220);
 };

 attack.onpointermove=e=>{
  if(e.pointerId!==aimPointer)return;
  const dx=e.clientX-startX;
  const dy=e.clientY-startY;
  if(Math.hypot(dx,dy)>8){
   angle=Math.atan2(dy,dx);
   beginAim();
  }
 };

 attack.onpointerup=e=>finishAim(e);
 attack.onpointercancel=e=>finishAim(e,true);
 attack.onlostpointercapture=e=>finishAim(e,true);
 attack.oncontextmenu=e=>e.preventDefault();
 q('#mobExit').onclick=()=>{
  document.getElementById('exit')?.click();
 };

 const joy=q('#mobJoystick');
 const knob=joy.querySelector('i');
 let pointer=null,dx=0,dy=0;

 function move(e){
  const r=joy.getBoundingClientRect();
  let x=(e.clientX-r.left-r.width/2)/(r.width*.35);
  let y=(e.clientY-r.top-r.height/2)/(r.height*.35);
  const length=Math.hypot(x,y);
  if(length>1){x/=length;y/=length;}
  dx=x;dy=y;
  knob.style.transform=
   `translate(${x*r.width*.28}px,${y*r.height*.28}px)`;
 }
 joy.onpointerdown=e=>{
  e.preventDefault();
  if(pointer!==null)return;
  pointer=e.pointerId;
  joy.setPointerCapture(pointer);
  move(e);
 };
 joy.onpointermove=e=>{
  if(e.pointerId===pointer)move(e);
 };
 function stop(e){
  if(e&&e.pointerId!==pointer)return;
  pointer=null;dx=dy=0;
  knob.style.transform='';
 }
 joy.onpointerup=stop;
 joy.onpointercancel=stop;
 joy.onlostpointercapture=stop;

 setInterval(()=>{
  if(hud.hidden||
   document.documentElement.dataset.ggDevice!=='mobile')return;
  if(pointer!==null&&Math.hypot(dx,dy)>.12){
   window.ggMobileMoveRC02?.(dx,dy);
  }
 },100);

 setInterval(()=>{
  if(hud.hidden)return;
  if(document.documentElement.dataset.ggDevice!=='mobile')return;
  const read=id=>document.getElementById(id)?.textContent||'';
  q('#mobHP').textContent=read('hpText')+' HP';
  q('#mobSHD').textContent=read('shieldText')+' SHD';
  q('#mobCargo').textContent='CARGA '+read('shipCargo');
 },300);
})();

(()=>{
 function adaptMini(){
  if(document.documentElement.dataset.ggDevice!=='mobile')return;
  const mini=document.getElementById('mini');
  if(!mini)return;
  const win=mini.closest('.gg-window,.gg241-panel');
  if(!win)return;
  win.classList.add('mobMiniWindow');
  let node=mini;
  while(node&&node!==win){
   const parent=node.parentElement;
   if(!parent)break;
   for(const sibling of parent.children){
    if(sibling!==node)sibling.classList.add('mobMiniHidden');
   }
   node=parent;
  }
 }
 setInterval(adaptMini,1000);
})();

(()=>{
 const panel=document.getElementById('ggMobileRC02');
 const original=document.getElementById('mini');
 if(!panel||!original)return;

 const mini=document.createElement('canvas');
 mini.id='mobMiniRC027';
 mini.width=280;
 mini.height=190;
 panel.append(mini);

 const ctx=mini.getContext('2d');

 function refresh(){
  if(document.documentElement.dataset.ggDevice!=='mobile')return;
  if(document.getElementById('hud')?.hidden)return;
  ctx.clearRect(0,0,280,190);
  
 const radarRC055=window.ggMobileRadarRC055?.();
 const sourceRC055=radarRC055?.canvas||original;
 ctx.clearRect(0,0,280,190);
 ctx.drawImage(sourceRC055,0,0,280,190);
 if(radarRC055)ctx.canvas.dataset.currentMap=radarRC055.map;
 
 }

 setInterval(refresh,100);

 mini.addEventListener('pointerdown',e=>{
  e.preventDefault();
  e.stopPropagation();

  const a=mini.getBoundingClientRect();
  const b=original.getBoundingClientRect();
  if(!b.width||!b.height)return;

  original.dispatchEvent(new PointerEvent('pointerdown',{
   bubbles:true,
   button:0,
   clientX:b.left+(e.clientX-a.left)/a.width*b.width,
   clientY:b.top+(e.clientY-a.top)/a.height*b.height
  }));
 });
})();

(()=>{
 const panel=document.getElementById('ggMobileRC02');
 const mini=document.getElementById('mini');
 if(!panel||!mini)return;

 function adjustRC028(){
  const mobile=document.documentElement.dataset.ggDevice==='mobile';
  const hud=document.getElementById('hud');
  if(!mobile||!hud||hud.hidden)return;

  const v=window.visualViewport;

  panel.style.setProperty('width',(v?.width||innerWidth)+'px','important');
  panel.style.setProperty('height',(v?.height||innerHeight)+'px','important');
  panel.style.setProperty('left',(v?.offsetLeft||0)+'px','important');
  panel.style.setProperty('top',(v?.offsetTop||0)+'px','important');

  let win=mini.closest('.gg-window,.gg241-panel');
  if(win&&win!==hud){
   win.classList.add('mobOriginalMiniRC028');
  }
 }

 setInterval(adjustRC028,300);
 adjustRC028();
})();

(()=>{
 const panel=document.getElementById('ggMobileRC02');
 if(!panel)return;

 const top=panel.querySelector('[data-panel="pet"]');
 
const arc=panel.querySelector('#mobArc');
for(let i=0;i<2;i++){
 const b=document.createElement('button');
 b.className='mobAction mobExtraRC032';
 b.textContent='+';
 arc.append(b);
}

const extraRC048=document.createElement('button');
extraRC048.className='mobAction mobExtraRC032';
extraRC048.textContent='+';
panel.querySelector('#mobArc').append(extraRC048);
const buttons=[...panel.querySelectorAll('.mobAction')];
 if(!top||!buttons.length)return;

 const defaults=[
 'ISH-01','RSB-75','cpu:repair','EMP','LCB-10',
 'mobile:config','SMB-01','UCB-100','ACM-01',
 'PLT-3030','pet:deploy',null,null
 ,null];

 let slots=[...defaults];
 let account=null;
 let category=0;
 let drag=null;
 let chosen=null;

 const api=()=>window.ggQuickArsenal;

 top.textContent='BARRA RAPIDA';
 panel.querySelector('#mobPetRC029')?.remove();

 const menu=document.createElement('section');
 menu.id='mobArsenalRC031';
 menu.hidden=true;
 menu.innerHTML=`
 <header>
 <b>BARRA RAPIDA</b>
 <button data-reset>Restaurar</button>
 <button data-close>×</button>
 </header>
 <nav></nav>
 <div class="mobArsenalItems"></div>
 <footer>Mantén presionado y arrastra a una ranura.</footer>`;
 panel.append(menu);

 const nav=menu.querySelector('nav');
 const tray=menu.querySelector('.mobArsenalItems');
 const footer=menu.querySelector('footer');

 function key(){
  return 'gg.mobile.slots.rc03.'+account;
 }

 function syncAccount(){
  const id=api()?.mobileAccountRC03?.()||null;
  if(id===account)return;
  account=id;
  slots=[...defaults];
  if(account){
   try{
    const saved=JSON.parse(localStorage.getItem(key()));
    if(Array.isArray(saved)){
     slots=defaults.map((v,i)=>i<saved.length?saved[i]:v);
    }
   }catch{}
  }
 }

 function save(){
  if(!account)return;
  try{
   localStorage.setItem(key(),JSON.stringify(slots));
  }catch{
   footer.textContent='No se pudo guardar la configuración';
  }
 }

 function paint(b,id){
 if(!id){
  b.replaceChildren();
  b.textContent='+';
  b.title='Ranura libre';
  return;
 }

  if(id==='mobile:config'){
   b.textContent='CFG';
   b.title='Cambiar configuración';
   return;
  }
  api()?.mobilePaintRC02?.(b,id);
 }

 function refresh(){
  syncAccount();
  buttons.forEach((b,i)=>paint(b,slots[i]));
  if(!menu.hidden&&!drag){
   tray.querySelectorAll('[data-item]').forEach(b=>{
    paint(b,b.dataset.item);
   });
  }
 }

 function assign(i,id){
  if(!id||i<0||i>=buttons.length)return;
  slots[i]=id;
  save();
  refresh();
  chosen=null;
  footer.textContent='Ranura '+(i+1)+' guardada';
 }

 buttons.forEach((b,i)=>{
  b.dataset.mobileSlot=i;
  b.onpointerdown=e=>{
   e.preventDefault();
   e.stopPropagation();

   if(drag)return;

   if(chosen&&!menu.hidden){
    assign(i,chosen);
    return;
   }

   if(slots[i]==='mobile:config'){
    document.getElementById('shipConfigSwitch')?.click();
   }else{
    api()?.mobileUseRC02?.(slots[i]);
   }
  };
  b.onclick=null;
 });

 function build(){
  nav.replaceChildren();
  tray.replaceChildren();

  for(const g of api()?.mobileGroupsRC03?.()||[]){
   const b=document.createElement('button');
   b.textContent=g.short||g.name;
   b.classList.toggle('selected',g.index===category);
   b.onclick=()=>{
    category=g.index;
    chosen=null;
    build();
   };
   nav.append(b);
  }

  const items=api()?.mobileItemsRC03?.(category)||[];

  for(const item of items){
   const b=document.createElement('button');
   b.className='gg-quick-item mobArsenalItem';
   b.dataset.item=item.id;
   b.title=item.name;
   paint(b,item.id);

   b.onpointerdown=e=>{
    e.preventDefault();
    e.stopPropagation();
    if(drag)return;

    const ghost=b.cloneNode(true);
    ghost.classList.add('mobDragGhost');
    panel.append(ghost);

    drag={
     pointer:e.pointerId,
     id:item.id,
     ghost,
     x:e.clientX,
     y:e.clientY,
     moved:false
    };

    b.setPointerCapture(e.pointerId);
    move(e);
   };

   b.onpointermove=move;
   b.onpointerup=e=>finish(e,false);
   b.onpointercancel=e=>finish(e,true);
   b.onlostpointercapture=e=>finish(e,true);

   tray.append(b);
  }
 }

 function targetAt(x,y){
  return buttons.findIndex(b=>{
   const r=b.getBoundingClientRect();
   return x>=r.left&&x<=r.right&&
          y>=r.top&&y<=r.bottom;
  });
 }

 function move(e){
  if(!drag||e.pointerId!==drag.pointer)return;

  const r=panel.getBoundingClientRect();

  drag.ghost.style.left=(e.clientX-r.left)+'px';
  drag.ghost.style.top=(e.clientY-r.top)+'px';

  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){
   drag.moved=true;
  }

  const i=targetAt(e.clientX,e.clientY);
  buttons.forEach((b,j)=>{
   b.classList.toggle('mobDropTarget',i===j);
  });
 }

 function finish(e,cancel){
  if(!drag||e.pointerId!==drag.pointer)return;

  const current=drag;
  const i=targetAt(e.clientX,e.clientY);

  drag=null;
  current.ghost.remove();
  buttons.forEach(b=>b.classList.remove('mobDropTarget'));

  if(cancel)return;

  if(i>=0){
   assign(i,current.id);
  }else if(!current.moved){
   chosen=current.id;
   footer.textContent='Selecciona una ranura táctil';
  }
 }

 top.onclick=e=>{
  e.stopPropagation();
  document.documentElement.classList.remove('mobDesktopMenu');
  menu.hidden=!menu.hidden;
  chosen=null;
  if(!menu.hidden){
   syncAccount();
   build();
  }
 };

 menu.querySelector('[data-close]').onclick=()=>{
  menu.hidden=true;
  chosen=null;
 };

 menu.querySelector('[data-reset]').onclick=()=>{
  slots=[...defaults];
  save();
  refresh();
 };

 setInterval(()=>{
  if(document.documentElement.dataset.ggDevice!=='mobile')return;
  if(document.getElementById('hud')?.hidden)return;
  refresh();
 },500);

})();

(()=>{
 const panel=document.getElementById('ggMobileRC02');
 if(!panel)return;

 const b=document.createElement('button');
 b.id='mobFullscreenRC035';
 b.textContent='⛶';
 b.title='Pantalla completa';
 b.setAttribute('aria-label','Pantalla completa');
 panel.append(b);

 const root=document.documentElement;

 function active(){
  return document.fullscreenElement||
         document.webkitFullscreenElement;
 }

 function refresh(){
  b.textContent=active()?'↙':'⛶';
 }

 b.onclick=async e=>{
  e.preventDefault();
  e.stopPropagation();

  try{
   if(active()){
    const exit=document.exitFullscreen||
               document.webkitExitFullscreen;
    if(exit)await exit.call(document);
   }else{
    const enter=root.requestFullscreen||
                root.webkitRequestFullscreen;

    if(enter){
     await enter.call(root);
    }else{
     alert('En iPhone, abre el juego en Safari y selecciona Compartir > Añadir a pantalla de inicio.');
    }
   }
  }catch{
   alert('El navegador no permite activar pantalla completa. Prueba desde un acceso directo en la pantalla de inicio.');
  }

  refresh();
 };

 document.addEventListener('fullscreenchange',refresh);
 document.addEventListener('webkitfullscreenchange',refresh);
})();

(()=>{
 const panel=document.getElementById('ggMobileRC02');
 if(!panel)return;

 const hp=panel.querySelector('#mobHP');
 if(!hp)return;

 const cfg=document.createElement('button');
 cfg.id='mobConfigRC041';
 cfg.textContent='CFG --';
 hp.after(cfg);

 cfg.onpointerdown=e=>{
  e.preventDefault();
  e.stopPropagation();
  document.getElementById('shipConfigSwitch')?.click();
 };

 setInterval(()=>{
  if(!panel.classList.contains('mobInFlight'))return;

  const value=document.getElementById('shipConfig')?.textContent?.trim();
  const original=document.getElementById('shipConfigSwitch');

  cfg.textContent='⚙ '+(value||'--');
  cfg.disabled=!!original?.disabled;
  cfg.dataset.config=value||'';
 },250);

 const menus=panel.querySelector('[data-panel="chat"]');
 if(menus)menus.textContent='MENÚS';

})();

(()=>{
 const panel=document.getElementById('ggMobileRC02');
 const hud=document.getElementById('hud');
 if(!panel||!hud)return;

 const root=document.documentElement;
 const menu=panel.querySelector('[data-panel="chat"]');
 const full=panel.querySelector('#mobFullscreenRC035');

 if(!menu)return;

 let inFlight=false;
 let menusOpen=false;

 function closeWindows(){
  hud.querySelectorAll('.gg-window').forEach(w=>{
   if(w.classList.contains('mobMiniWindow'))return;
   if(w.classList.contains('mobOriginalMiniRC028'))return;
   w.hidden=true;
  });
 }

 function showMenus(value){
  menusOpen=value;
  root.classList.toggle('mobMenusRC042',value);
  root.classList.remove('mobDesktopMenu');
  menu.setAttribute('aria-expanded',String(value));

  if(!value)closeWindows();
 }

 menu.textContent='MENÚS';

 menu.onclick=e=>{
  e.preventDefault();
  e.stopPropagation();
  showMenus(!menusOpen);
 };

 const oldMenu=panel.querySelector('#mobMenu');
 const oldSettings=panel.querySelector('#mobSettings');

 if(oldMenu)oldMenu.hidden=true;
 if(oldSettings)oldSettings.hidden=true;

 if(full){
  panel.querySelector('#mobTop')?.append(full);
 }

 function sync(){
  const active=
   root.dataset.ggDevice==='mobile'&&
   !hud.hidden;

  if(active&&!inFlight){
   closeWindows();
   showMenus(false);
  }

  if(!active&&inFlight){
   root.classList.remove('mobMenusRC042');
   root.classList.remove('mobDesktopMenu');
  }

  inFlight=active;
 }

 new MutationObserver(sync).observe(hud,{
  attributes:true,
  attributeFilter:['hidden']
 });

 new MutationObserver(sync).observe(root,{
  attributes:true,
  attributeFilter:['data-gg-device']
 });

 sync();
 setInterval(sync,500);

})();

(()=>{
 const root=document.documentElement;
 const hud=document.getElementById('hud');
 if(!hud)return;

 function active(){
  return root.dataset.ggDevice==='mobile'&&!hud.hidden;
 }

 function editable(e){
  return e.target?.closest?.(
   'input,textarea,[contenteditable="true"]'
  );
 }

 function sync(){
  root.classList.toggle('mobTouchRC043',active());
 }

 for(const type of ['contextmenu','selectstart','dragstart']){
  document.addEventListener(type,e=>{
   if(active()&&!editable(e)){
    e.preventDefault();
   }
  },true);
 }

 new MutationObserver(sync).observe(hud,{
  attributes:true,
  attributeFilter:['hidden']
 });

 new MutationObserver(sync).observe(root,{
  attributes:true,
  attributeFilter:['data-gg-device']
 });

 sync();
})();

(()=>{
 const vitals=document.getElementById('mobVitals');
 if(!vitals)return;

 function positionRewards(){
  if(document.documentElement.dataset.ggDevice!=='mobile')return;
  const r=vitals.getBoundingClientRect();
  if(r.height>0){
   document.documentElement.style.setProperty(
    '--mobRewardTop',(r.bottom+8)+'px'
   );
  }
 }

 if(typeof ResizeObserver==='function'){
  new ResizeObserver(positionRewards).observe(vitals);
 }

 window.addEventListener('resize',positionRewards);
 setInterval(positionRewards,500);
 positionRewards();
})();

/* RC04.7 - AUDIO MOVIL */
(()=>{
 const root=document.documentElement;
 let pending=false;

 function unlockMobileAudio(e){
  if(root.dataset.ggDevice!=='mobile')return;
  if(!e.isTrusted||pending)return;

  const audio=window.ggCombatAudio;
  if(typeof audio?.unlock!=='function')return;

  pending=true;

  try{
   Promise.resolve(audio.unlock())
    .then(ok=>{
     if(ok)console.info('[RC047] Audio activado');
    })
    .catch(err=>console.warn('[RC047]',err))
    .finally(()=>{pending=false;});
  }catch(err){
   pending=false;
   console.warn('[RC047]',err);
  }
 }

 for(const event of ['touchend','pointerup','click']){
  window.addEventListener(event,unlockMobileAudio,{
   capture:true,
   passive:true
  });
 }
})();

/* RC04.9 - BLOQUEO DE ZOOM ACCIDENTAL */
(()=>{
 const root=document.documentElement;
 const hud=document.getElementById('hud');

 function active(){
  return root.dataset.ggDevice==='mobile'&&hud&&!hud.hidden;
 }

 function editable(e){
  return e.target?.closest?.(
   'input,textarea,[contenteditable="true"]'
  );
 }

 for(const name of ['gesturestart','gesturechange','gestureend','dblclick']){
  document.addEventListener(name,e=>{
   if(active()&&!editable(e))e.preventDefault();
  },{capture:true,passive:false});
 }

 document.addEventListener('touchmove',e=>{
  if(active()&&e.touches.length>1&&!editable(e)){
   e.preventDefault();
  }
 },{capture:true,passive:false});
})();

/* RC04.9B - MINIMAPA AMPLIABLE */
(()=>{
 const panel=document.getElementById('ggMobileRC02');
 const mini=document.getElementById('mobMiniRC027');
 const original=document.getElementById('mini');

 if(!panel||!mini||!original)return;

 const box=document.createElement('section');
 box.id='mobExpandedMapRC049';
 box.hidden=true;

 box.innerHTML=`
 <header>
 <b>MINIMAPA</b>
 <button type="button">×</button>
 </header>
 <canvas></canvas>
 <footer>Toca el destino al que deseas avanzar</footer>`;

 panel.append(box);

 const map=box.querySelector('canvas');
 const ctx=map.getContext('2d');

 function close(){
  box.hidden=true;
 }

 function refresh(){
  if(box.hidden)return;
  if(map.width!==original.width)map.width=original.width;
  if(map.height!==original.height)map.height=original.height;
  ctx.clearRect(0,0,map.width,map.height);
  
 const radarRC055=window.ggMobileRadarRC055?.();
 const sourceRC055=radarRC055?.canvas||original;
 ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
 ctx.drawImage(sourceRC055,0,0,ctx.canvas.width,ctx.canvas.height);
 if(radarRC055)ctx.canvas.dataset.currentMap=radarRC055.map;
 
 }

 mini.addEventListener('pointerdown',e=>{
  e.preventDefault();
  e.stopImmediatePropagation();
  box.hidden=!box.hidden;
  refresh();
 },true);

 box.querySelector('button').onclick=close;

 map.addEventListener('pointerdown',e=>{
  e.preventDefault();
  e.stopPropagation();


  const a=map.getBoundingClientRect();

  if(!a.width||!a.height)return;

  const x=(e.clientX-a.left)/a.width;
  const y=(e.clientY-a.top)/a.height;

  const accepted=window.ggMobileMapMoveRC049C?.(x,y);

  if(accepted)close();

 });

 setInterval(()=>{
  if(!panel.classList.contains('mobInFlight')){
   close();
   return;
  }
  refresh();
 },100);

})();

/* RC05.0A - SALTO TACTIL */
(()=>{
 const panel=document.getElementById('ggMobileRC02');
 if(!panel)return;

 const button=document.createElement('button');
 button.id='mobPortalRC050';
 button.type='button';
 button.hidden=true;

 button.innerHTML=`
 <span class="mobPortalRing">↻</span>
 <strong>SALTAR</strong>
 <small></small>`;

 panel.append(button);

 button.onpointerdown=e=>{
  e.preventDefault();
  e.stopPropagation();
  window.ggMobileJumpRC050?.();
 };

 function update(){
  const active=panel.classList.contains('mobInFlight');
  const portal=active?window.ggMobilePortalRC050?.():null;

  if(!portal){
   button.hidden=true;
   requestAnimationFrame(update);
   return;
  }

  const r=panel.getBoundingClientRect();
  const x=portal.x-r.left;
  const y=portal.y-r.top;

  button.hidden=x<0||x>r.width||y<0||y>r.height;

  if(!button.hidden){
   button.style.left=x+'px';
   button.style.top=(y-55)+'px';
   button.querySelector('small').textContent=portal.to||'';
  }

  requestAnimationFrame(update);
 }

 update();
})();


// GG_RC1255_NATIVE_MOBILE_DRAG
(()=>{
 const root=document.documentElement;
 const mobile=document.getElementById('ggMobileRC02');
 if(!mobile)return;

 for(const id of ['mobArsenalRC031','mobExpandedMapRC049']){
  const p=document.getElementById(id);
  const h=p?.querySelector('header');
  if(!p||!h)continue;

  h.style.touchAction='none';
  let drag=null;

  h.addEventListener('pointerdown',e=>{
   if(root.dataset.ggDevice!=='mobile')return;
   if(e.target.closest('button,input,select'))return;

   const r=p.getBoundingClientRect();
   const base=mobile.getBoundingClientRect();

   drag={
    id:e.pointerId,
    x:e.clientX,
    y:e.clientY,
    left:r.left-base.left,
    top:r.top-base.top
   };

   e.preventDefault();
   e.stopPropagation();
   h.setPointerCapture(e.pointerId);
  });

  h.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;

   const x=Math.max(0,Math.min(
    mobile.clientWidth-p.offsetWidth,
    drag.left+e.clientX-drag.x));

   const y=Math.max(0,Math.min(
    mobile.clientHeight-p.offsetHeight,
    drag.top+e.clientY-drag.y));

   for(const [k,v] of Object.entries({
    position:'absolute',
    left:x+'px',
    top:y+'px',
    right:'auto',
    bottom:'auto',
    transform:'none',
    margin:'0'
   }))p.style.setProperty(k,v,'important');

   e.preventDefault();
   e.stopPropagation();
  });

  for(const type of ['pointerup','pointercancel','lostpointercapture']){
   h.addEventListener(type,()=>drag=null);
  }
 }
})();





/* GG_MOBILE_FREE_WINDOWS_V5 */
(()=>{
 'use strict';

 const seen=new WeakSet();
 const mobile=()=>document.documentElement.dataset.ggDevice==='mobile';
 const selector='dialog.gg13[open]:not(.gg-group-window)';

 function menuKey(d){
  const h=d.querySelector('main h2');
  return 'ggMobileV5:'+(
   h?.textContent?.trim()||'menu-general'
  );
 }

 function viewport(){
  const v=window.visualViewport;
  return {
   w:v?.width||innerWidth,
   h:v?.height||innerHeight,
   x:v?.offsetLeft||0,
   y:v?.offsetTop||0
  };
 }

 function bounded(r){
  const v=viewport();
  const w=Math.min(v.w-12,Math.max(Math.min(220,v.w-12),r.w));
  const h=Math.min(v.h-12,Math.max(Math.min(130,v.h-12),r.h));

  return {
   w:Math.round(w),
   h:Math.round(h),
   x:Math.round(Math.max(v.x+6,Math.min(r.x,v.x+v.w-w-6))),
   y:Math.round(Math.max(v.y+6,Math.min(r.y,v.y+v.h-h-6)))
  };
 }

 function apply(d,r){
  r=bounded(r);

  const values={
   position:'fixed',
   left:r.x+'px',
   top:r.y+'px',
   right:'auto',
   bottom:'auto',
   width:r.w+'px',
   height:r.h+'px',
   'min-width':'0',
   'min-height':'0',
   'max-width':'none',
   'max-height':'none',
   transform:'none',
   translate:'none',
   margin:'0',
   zoom:'1'
  };

  for(const [k,v] of Object.entries(values)){
   d.style.setProperty(k,v,'important');
  }

  d.classList.add('gg213-placed','gg-custom-position');
 }

 function defaults(){
  const v=viewport();
  const landscape=v.w>v.h;

  const w=Math.min(560,v.w*(landscape?.52:.88));
  const h=Math.min(430,v.h*.67);

  return {
   x:v.x+8,
   y:v.y+Math.max(v.h*.18,(v.h-h)/2),
   w,h
  };
 }

 function save(d){
  if(!mobile()||!d.open)return;

  const r=d.getBoundingClientRect();

  try{
   localStorage.setItem(menuKey(d),JSON.stringify({
    x:r.left,y:r.top,w:r.width,h:r.height
   }));
  }catch{}
 }

 function load(d){
  let r=null;

  try{
   r=JSON.parse(localStorage.getItem(menuKey(d)));
  }catch{}

  if(!r||!['x','y','w','h'].every(k=>Number.isFinite(r[k]))){
   r=defaults();
  }

  apply(d,r);
 }

 function scan(){
  if(!mobile())return;

  document.querySelectorAll('dialog.gg13:not([open])').forEach(d=>{
   seen.delete(d);
  });

  document.querySelectorAll(selector).forEach(d=>{
   if(seen.has(d))return;
   if(!d.querySelector('main h2'))return;

   seen.add(d);

   requestAnimationFrame(()=>{
    if(d.open&&mobile())load(d);
   });
  });
 }

 let moving=null;

 document.addEventListener('pointerdown',e=>{
  if(!mobile())return;

  const d=e.target.closest(selector);
  if(!d)return;

  if(e.target.closest('.gg213-resize,.gg213-resize-tool')||
     (e.target.closest('.gg213-grip')&&
      !e.target.closest('button,input,select,textarea,a'))){
   moving=d;
  }
 },true);

 function end(){
  const d=moving;
  moving=null;

  if(d){
   requestAnimationFrame(()=>{
    if(d.open&&mobile()){
     const r=d.getBoundingClientRect();

     apply(d,{
      x:r.left,y:r.top,w:r.width,h:r.height
     });

     save(d);
    }
   });
  }
 }

 document.addEventListener('pointerup',end,true);
 document.addEventListener('pointercancel',end,true);

 function refit(){
  if(!mobile()||moving)return;

  document.querySelectorAll(selector).forEach(d=>{
   const r=d.getBoundingClientRect();

   apply(d,{
    x:r.left,y:r.top,w:r.width,h:r.height
   });
  });
 }

 function start(){
  new MutationObserver(records=>{
   if(records.some(r=>
    r.type==='childList'||
    r.attributeName==='open'||
    r.attributeName==='data-gg-device'
   )){
    scan();
   }
  }).observe(document.documentElement,{
   subtree:true,
   childList:true,
   attributes:true,
   attributeFilter:['open','data-gg-device']
  });

  addEventListener('resize',refit);
  window.visualViewport?.addEventListener('resize',refit);

  scan();
 }

 if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',start,{once:true});
 }else start();

})();
/* GG_MOBILE_FREE_WINDOWS_V5_END */
