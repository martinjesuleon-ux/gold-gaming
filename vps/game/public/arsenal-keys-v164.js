'use strict';
(function(root){
 const defaults=Object.freeze(['1','2','3','4','5','6','7','8','9','0','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10']);
 const slotLabel=i=>i<10?'Ranura '+(i+1):'Ranura Premium '+(i-9);
 const storageKey='gg.arsenal.keys.v2',legacyKey='gg.arsenal.keys.v1',allowed=['Control',' ',...Array.from({length:10},(_,i)=>'F'+(i+1)),...'1234567890abcdefghijklmnopqrstuvwxyz'.split('').filter(k=>k!=='j')];
 function normalize(k){return k==='Control'?'Control':typeof k==='string'?(/^f(?:10|[1-9])$/i.test(k)?k.toUpperCase():k.toLowerCase()):'';}
 function validate(value){
  if(!Array.isArray(value)||value.length!==20)return [...defaults];
  return value.reduce((keys,key,index)=>reassign(keys,index,key),Array(20).fill(''));
 }
 function reassign(keys,index,key){
  key=normalize(key);
  if((key&&!allowed.includes(key))||!Number.isInteger(index)||index<0||index>=20)return keys;
  const next=keys.map(value=>key&&value===key?'':value);
  next[index]=key;
  return next;
 }
 function label(k){return k==='Control'?'Ctrl':k===' '?'Espacio':k.toUpperCase();}
 function migrate(value){
  const original=['Control','1','2','3','4','5','6','7','8','9',...defaults.slice(10)];
  if(Array.isArray(value)&&value.length===20&&original.every((key,i)=>normalize(value[i])===key))return [...defaults];
  return validate(value);
 }
 let keys;
 try{
  const saved=root.localStorage.getItem(storageKey);
  keys=migrate(JSON.parse(saved??root.localStorage.getItem(legacyKey)??'null'));
 }catch{keys=[...defaults];}
 function decorate(){
  const buttons=root.document.querySelectorAll('.gg-quick-bar button[data-slot],#gg-premium-slots button[data-premium-slot]');
  for(const b of buttons){
   const i=b.dataset.premiumSlot?Number(b.dataset.premiumSlot)+9:Number(b.dataset.slot)-1;
   const key=keys[i];
   if(key){b.dataset.shortcut=label(key);b.setAttribute('aria-keyshortcuts',key===' '?'Space':key);}
   else{delete b.dataset.shortcut;b.removeAttribute('aria-keyshortcuts');}
  }
 }
 function save(){try{root.localStorage.setItem(storageKey,JSON.stringify(keys));}catch{}decorate();}
 function ignored(e){return e.defaultPrevented||e.repeat||e.isComposing||e.altKey||e.metaKey||e.shiftKey||e.ctrlKey&&e.key!=='Control';}
 function actionFor(e){if(ignored(e))return -1;const key=normalize(e.key);return key?keys.indexOf(key):-1;}
 function editable(node){return !!node?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');}
 function onKey(e){if(!root.ggArsenalCanUse?.()||editable(e.target)||editable(root.document.activeElement)||root.document.querySelector('dialog[open]:not(.gg-group-window)')||root.document.getElementById('hud')?.dataset.layoutEditing==='true')return;const i=actionFor(e);
 if(i<0&&!ignored(e)){const key=normalize(e.key),action=key&&actions.find(([id])=>flight[id]===key);if(action){e.preventDefault();root.ggFlightAction?.(action[0]);return;}}
 if(i<0)return;const bar=root.document.getElementById('gg-premium-slots');if(i>=10&&(!bar||bar.hidden))return;const b=i<10?root.document.querySelector('.gg-quick-bar button[data-slot="'+(i+1)+'"]'):bar.querySelector('[data-premium-slot="'+(i-9)+'"]');if(!b||b.disabled)return;e.preventDefault();if(root.ggQuickArsenal)root.ggQuickArsenal.useSlot(i);else b.click();}
 const actions=[
  ['attack','Iniciar o detener ataque'],
  ['portal','Saltar por el portal','j'],['config','Cambiar configuración de nave','c'],
  ['deploy','Sacar P.E.T.','p'],['recall','Ocultar P.E.T.','o'],
  ['passive','Modo pasivo'],['guard','Guardia'],['loot','Auto-botín'],['repair','Reparación'],
  ['resource','Auto-recurso'],['locate-resource','Radar de recursos'],['locate-enemy','Radar de enemigos'],
  ['combo-guard','Combo guardia'],['combo-repair','Combo reparación'],['kami','Kamikaze','k'],['trade','Comerciante'],['emp','EMP']
 ];
 const actionKey='gg.flight.keys.v1',flightKeys=[...allowed,'j'];
 function bindings(saved){
  const used=new Set(keys);
  return Object.fromEntries(actions.map(([id])=>{
   const k=normalize(saved?.[id]??(id==='attack'?' ':id==='emp'?'e':''));
   if(!flightKeys.includes(k)||used.has(k))return [id,''];
   used.add(k);return [id,k];
  }));
 }
 let flight;
 try{flight=bindings(JSON.parse(root.localStorage.getItem(actionKey)));}catch{flight=bindings();}
 function storeFlight(){try{root.localStorage.setItem(actionKey,JSON.stringify(flight));}catch{}}
 function render(container,group='Vuelo y P.E.T.'){
  const make=(tag,text)=>{const n=root.document.createElement(tag);if(text!=null)n.textContent=text;return n;};
  const filter=make('select');
  filter.setAttribute('aria-label','Grupo de atajos');
  for(const name of ['Vuelo y P.E.T.','Arsenal','Arsenal Premium'])filter.append(make('option',name));
  filter.value=group;filter.onchange=()=>render(container,filter.value);
  const grid=make('div');grid.className='gg-key-grid';
  const rows=group==='Vuelo y P.E.T.'?actions.map(([id,name])=>({id,name})):
   Array.from({length:10},(_,n)=>{const slot=n+(group==='Arsenal Premium'?10:0);return {slot,name:slotLabel(slot)};});
  for(const {id,slot,name} of rows){
   const row=make('label',name),capture=make('button');
   capture.type='button';
   capture.setAttribute('aria-label','Tecla para '+name);
   capture.title='Pulsa una tecla. Supr borra y Esc cancela.';
   const current=id?flight[id]:keys[slot];
   const caption=current?label(current):'Sin asignar';
   let listening=false;
   function stop(){listening=false;capture.textContent=caption;}
   stop();
   capture.onclick=()=>{listening=true;capture.textContent='Pulsa una tecla';capture.focus();};
   capture.onblur=stop;
   capture.onkeydown=event=>{
    if(!listening)return;
    const skip=ignored(event);
    if(event.key==='Tab'){stop();return;}
    event.preventDefault();event.stopPropagation();
    if(event.key==='Escape'){stop();return;}
    if(skip)return;
    const clear=event.key==='Delete'||event.key==='Backspace';
    const key=clear?'':normalize(event.key);
    if(!clear&&!(id?flightKeys:allowed).includes(key)){
     capture.textContent='Pulsa una tecla válida';return;
    }
    if(key){
     for(const [action] of actions){if(flight[action]===key)flight[action]='';}
     keys=keys.map(value=>value===key?'':value);
    }
    if(id)flight[id]=key;
    else keys=reassign(keys,slot,key);
    save();storeFlight();
    render(container,group);
    container.querySelector('[aria-label="Tecla para '+name+'"]').focus();
   };
   row.append(capture);grid.append(row);
  }
  const reset=make('button','Borrar todos los atajos');reset.type='button';
  reset.onclick=()=>{keys=Array(20).fill('');flight=bindings();save();storeFlight();render(container,group);};
  container.replaceChildren(filter,grid,reset);
 }
 function open(){root.ggOpenSettings?.('Atajos');}
 root.ggArsenalKeys={open,render,flightLabel:id=>label(flight[id]||''),decorate,validate,migrate,reassign,actionFor,label,editable,defaults,slotLabel};if(root.document){root.addEventListener('keydown',onKey);if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',()=>queueMicrotask(decorate));else queueMicrotask(decorate);}
})(window);
