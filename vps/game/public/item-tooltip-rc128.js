
// GG_RC128_ITEM_TOOLTIPS
(()=>{
'use strict';

const catalog=window.gg128ItemCatalog||{};
const items=new Map();

const categories={
 ships:['Nave','Nave espacial equipada para exploracion y combate.'],
 lasers:['Laser','Aumenta la potencia de ataque laser de la nave o del PET.'],
 ammo:['Municion laser','Municion consumida durante los ataques laser.'],
 shields:['Escudo','Protege la nave absorbiendo parte del dano recibido.'],
 engines:['Motor','Aumenta la velocidad de desplazamiento.'],
 rockets:['Misil','Proyectil ofensivo de combate.'],
 specialRockets:['Misil especial','Aplica un efecto especial al objetivo.'],
 launchers:['Lanzamisiles','Permite cargar y disparar varios misiles.'],
 launcherAmmo:['Municion de lanzamisiles','Municion utilizada por el lanzamisiles.'],
 mines:['Mina','Dispositivo desplegable de combate.'],
 designs:['Diseno de nave','Diseno compatible con una nave determinada.'],
 cpus:['CPU','Componente auxiliar para las funciones de la nave.'],
 robots:['Robot de reparacion','Recupera puntos de vida de la nave.'],
 consumables:['Consumible','Articulo que se utiliza o consume al activar su funcion.'],
 resources:['Recurso','Material utilizado en los sistemas de recursos del juego.'],
 drones:['VANT','Unidad auxiliar con ranuras para equipamiento.'],
 pet:['P.E.T.','Unidad auxiliar que acompana a la nave.'],
 formations:['Formacion','Modifica la disposicion y los atributos de los VANT.'],
 technologies:['Tecnologia','Habilidad tecnologica de apoyo o combate.'],
 droneDesigns:['Diseno VANT','Proporciona bonificaciones a los VANT equipados.']
};


// GG_RC1281_EXTENDED

Object.assign(categories,{
 generators:['Generador','Equipamiento de velocidad o defensa.'],
 petGears:['Modulo PET','Modulo funcional del PET.'],
 petModules:['Modulo PET','Amplia las funciones del PET.'],
 petProtocols:['Protocolo PET','Mejora los atributos y funciones del PET.'],
 gears:['Modulo PET','Modulo funcional del PET.'],
 protocols:['Protocolo PET','Mejora las capacidades del PET.'],
 ability:['Habilidad','Habilidad especial de combate.'],
 technology:['Tecnologia','Tecnologia de combate o apoyo.'],
 formation:['Formacion VANT','Modifica los atributos del escuadron.'],
 petAction:['Control PET','Ejecuta una funcion del PET.'],
 cpu:['CPU','Componente auxiliar de la nave.']
});

const normalize=v=>String(v||'')
 .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 .trim().toUpperCase();

function register(category,item){
 if(!item||!item.id)return;

 const old=items.get(normalize(item.id));
 if(old?.description&&
    (!item.description||item.description===item.name)){
  item={...item,description:old.description};
 }
 const record={...old,...item,category:
  category||old?.category};

 for(const key of [item.id,item.name]){
  if(key)items.set(normalize(key),record);
 }
}

for(const [category,rows] of Object.entries(catalog)){
 if(Array.isArray(rows)){
  for(const item of rows)register(category,item);
 }
}

for(const id of ['flax','iris','apis','zeus']){
 if(catalog.drones?.[id])
  register('drones',{id,...catalog.drones[id]});
}

if(catalog.pet)
 register('pet',{id:'PET',name:'P.E.T.',...catalog.pet});

for(const item of [
 {id:'Havoc',description:'+1% de dano por pieza equipada. Hasta +10%.'},
 {id:'Hercules',description:'+1% de vida y escudo por pieza equipada. Hasta +10%.'},
 {id:'Spartan',description:'+1% de dano, vida y escudo por pieza equipada. Hasta +10% por atributo.'}
]){
 register('droneDesigns',item);
}

window.gg128RegisterItem=register;


// GG_RC1283_COMPLETE

const extra1283=window.gg128Effects||{};

Object.assign(categories,{
 formations:['Formacion VANT',''],
 petGear:['Modulo PET',''],
 petAction:['Control PET',''],
 ability:['Habilidad de nave','']
});

function alias1283(category,item,aliases=[]){

 register(category,item);

 for(const id of aliases){
  register(category,{...item,id});
 }
}

// FORMACIONES: datos originales del servidor.

for(const f of extra1283.formations||[]){

 alias1283('formations',{
  ...f,
  description:f.description+
   '. Requiere seis VANT equipados.',
  cooldown:2000
 },['formation:'+f.id]);

}

alias1283('formations',{
 id:'normal',
 name:'Normal',
 description:'Formacion estandar sin bonificaciones ni penalizaciones.',
 cooldown:2000
},['formation:normal']);

// HABILIDADES DE NAVES.

const abilityText1283={
 'repair-hp':'Recupera puntos de vida de la nave.',
 'repair-shield':'Recupera puntos de escudo.',
 'repair-pod':'Despliega una capsula de reparacion.',
 'draw-fire':'Atrae el fuego enemigo.',
 'fortify':'Reduce el dano recibido un 50%. Impide el desplazamiento mientras permanece activa.',
 'protect':'Protege a los aliados mediante la habilidad de Citadel.',
 'travel':'Aumenta la velocidad un 50%.',
 'recon':'Activa el reconocimiento de Spearhead.',
 'jam':'Bloquea temporalmente las habilidades del objetivo.',
 'mark':'Marca al objetivo para el combate.',
 'ultimate-cloak':'Activa el camuflaje definitivo.',
 'weaken':'Debilita los escudos del objetivo.',
 'fortress':'Refuerza la proteccion defensiva.',
 'nano-repair':'Activa la recuperacion de puntos de vida.',
 'prism':'Activa el escudo prismatico.',
 'singularity':'Aplica el efecto ofensivo de Singularidad.',
 'singularity-ii':'Inflige dano progresivo al casco del objetivo.',
 'afterburner':'Aumenta la velocidad un 50%.'
};

function ability1283(a,ship){

 const item={
  ...a,
  ship,
  description:abilityText1283[a.id]||a.name
 };

 if(a.id==='singularity-ii'){
  item.damage=extra1283.singularity?.total;
 }

 alias1283('ability',item,['ability:'+a.id]);

}

for(const [ship,list] of Object.entries(
 extra1283.abilities||{}
)){
 for(const a of list)ability1283(a,ship);
}

for(const [design,a] of Object.entries(
 extra1283.designs||{}
)){
 ability1283(a,design);
}

// MODULOS PET Y SUS TRES NIVELES.

const pet1283={
 'G-REP1':['Reparacion','Repara el casco del PET.','repair'],
 'G-AR1':['Auto-recurso','Recoge recursos compatibles.','resource'],
 'G-RL1':['Radar de recursos','Localiza recursos cercanos.','locate-resource'],
 'G-EL1':['Radar de enemigos','Localiza NPC enemigos.','locate-enemy'],
 'CSR-02':['Combo reparacion','Repara la nave y desv?a parte del dano al PET.','combo-repair'],
 'CGM-02':['Combo guardia','Desvia parte del dano recibido al PET.','combo-guard'],
 'G-TRA1':['Comerciante','Vende minerales con una bonificacion de creditos.','trade'],
 'G-AL1':['Auto-botin','Recoge automaticamente cajas compatibles.','loot'],
 'G-KK1':['Kamikaze','Provoca una explosion de dano en area.','kami']
};

const number1283=n=>Number(n).toLocaleString('es-CL');

function gearLine1283(v){

 const lines=[];

 const labels={
  damage:'Dano',
  radius:'Radio',
  range:'Alcance',
  repairPerSecond:'Reparacion por segundo',
  fuel:'Combustible'
 };

 for(const [key,label] of Object.entries(labels)){
  if(v[key]!=null)
   lines.push(label+': '+number1283(v[key]));
 }

 for(const [key,label] of Object.entries({
  cooldown:'Recarga',
  cooldownMs:'Recarga',
  durationMs:'Duracion',
  awayMs:'Tiempo de ausencia'
 })){
  if(v[key]!=null)
   lines.push(label+': '+number1283(v[key]/1000)+' s');
 }

 if(v.redirect!=null)
  lines.push('Dano desviado: '+number1283(v.redirect*100)+'%');

 if(v.saleFactor!=null)
  lines.push('Bonificacion de venta: +'+
   number1283((v.saleFactor-1)*100)+'%');

 if(v.fuelFactor!=null)
  lines.push('Consumo de combustible: x'+
   number1283(v.fuelFactor));

 return lines.join(' | ');
}

for(const [code,levels] of Object.entries(
 extra1283.gears||{}
)){

 const meta=pet1283[code];
 if(!meta)continue;

 const [name,description,action]=meta;

 const details=levels.map((v,i)=>
  'Nivel '+(i+1)+': '+gearLine1283(v)
 );

 alias1283('petGear',{
  id:code,
  name,
  description:description+'\n\n'+details.join('\n\n')
 },['pet:'+action,action]);

}

for(const [id,name,description] of [
 ['deploy','Activar PET','Despliega el PET.'],
 ['recall','Ocultar PET','Retira el PET del mapa.'],
 ['passive','Modo pasivo','Acompana a la nave sin atacar automaticamente.'],
 ['guard','Guardia','Ayuda a combatir enemigos validos.']
]){
 alias1283('petAction',{
  id:'pet:'+id,name,description
 });
}



// GG_RC1284_TECHNOLOGIES

const tech1284=[
 [
  'backup-shields',
  'Escudos de reserva',
  'Recupera inmediatamente parte del escudo de la nave.',
  ['backup-shield']
 ],
 [
  'battle-repair',
  'Robot de reparacion de combate',
  'Recupera puntos de vida mediante una tecnologia de reparacion.',
  ['combat-repair']
 ],
 [
  'energy-leech',
  'Sanguijuela de energia',
  'Convierte parte del dano infligido a enemigos en recuperacion de vida.',
  ['energy-drain']
 ],
 [
  'precision-targeting',
  'Apuntador de precisi?n de misiles',
  'Mejora la precision de los ataques compatibles.',
  ['precision-target','precision']
 ],
 [
  'chain-impulse',
  'Impulso en cadena',
  'Tecnologia ofensiva de combate.',
  []
 ]
];

categories.technology=['Tecnologia de combate',''];
categories.technologies=categories.technology;

for(const [id,name,description,aliases] of tech1284){

 for(const code of [id,...aliases]){

  for(const key of [
   code,
   'tech:'+code,
   'technology:'+code
  ]){

   register('technology',{
    id:key,
    name,
    description
   });

  }
 }

}


// GG_RC1285_TECH_STATS

categories.technology=['Tecnologia de combate',''];

const tech1285=[
 ['backup-shields',
  'Escudos de reserva',
  'Restaura instantaneamente hasta 75.000 puntos de escudo. No supera el escudo maximo.',
  0,120000,1000,'uridium'],

 ['battle-repair',
  'Robot de reparacion de combate',
  'Recupera 10.000 puntos de vida por segundo durante 10 segundos. Recuperacion total: hasta 100.000 PV.',
  10000,120000,1500,'uridium'],

 ['energy-leech',
  'Sanguijuela de energia',
  'Convierte el 10% del dano efectivo causado a vida y escudo del enemigo en recuperacion de vida propia. Ejemplo: 100.000 de dano recuperan 10.000 PV.',
  1800000,300000,2500,'uridium'],

 ['precision-targeter',
  'Apuntador de precisi?n de misiles',
  '100% de precision de misiles normales durante 15 minutos. Elimina los fallos de punteria. No aumenta el dano ni anula las protecciones enemigas.',
  900000,120000,20000,'credits']
];

for(const [id,name,description,duration,cooldown,price,currency] of tech1285){

 const aliases=[
  id,
  'tech:'+id,
  'technology:'+id
 ];

 if(id==='precision-targeter')
  aliases.push('precision-targeting','precision-target');

 for(const code of aliases){

  const entry={
   id:code,
   name,
   description,
   duration,
   cooldown,
   price,
   currency,
   category:'technology'
  };

  register('technology',entry);

  items.set(normalize(code),entry);
  items.set(normalize(name),entry);
 }
}

const fields={
 damage:'Dano base',
 hp:'Puntos de vida',
 shield:'Escudo',
 speed:'Velocidad',
 absorption:'Absorcion',
 multiplier:'Multiplicador de dano',
 miss:'Probabilidad de fallo',
 intervalMs:'Intervalo de disparo',
 cooldown:'Recarga',
 duration:'Duracion',
 capacity:'Capacidad',
 cargo:'Capacidad de carga',
 lasers:'Ranuras laser',
 generators:'Ranuras de generadores',
 extras:'Ranuras de extras',
 slots:'Ranuras',
 uses:'Usos',
 pieces:'Piezas necesarias',
 perMinute:'Reparacion por minuto',
 seconds:'Tiempo',
 levelMax:'Nivel maximo',
 fuelCapacity:'Capacidad de combustible',
 packSize:'Unidades por paquete',
 ship:'Nave compatible',
 assemblyPrice:'Precio de ensamblaje (U)',
 shipLaserDamageMultiplier:'Multiplicador laser de nave'
};

const fmt=n=>Number(n).toLocaleString('es-CL');

function value(key,v){
 if(['absorption','miss'].includes(key))
  return fmt(v*100)+'%';

 if(['intervalMs','cooldown','duration'].includes(key))
  return fmt(v/1000)+' s';

 if(['multiplier','shipLaserDamageMultiplier'].includes(key))
  return 'x'+fmt(v);

 return typeof v==='number'?fmt(v):String(v);
}

const tip=document.createElement('div');
tip.id='gg128Tooltip';
tip.setAttribute('role','tooltip');
tip.hidden=true;
document.body.append(tip);

let timer=null,current=null,lastX=0,lastY=0;

const selector=[
 '[data-gg128-item]',
 '.gg-quick-slot',
 '.gg-quick-item',
 '[data-item-code]',
 '[data-code]',
 '[data-tech]',
 '[data-item]',
 '.gg-shop-card',
 '.gg-auction-card',
 '.gg13-tile',
 '.gg-formation-card',
 '.gg-item-art',
 '.gg-ore-card',
 '.gg-quick-wrap',
 '[title]',
 '[aria-label]'
].join(',');

function lookup(raw){
 const key=normalize(raw);

 if(!key)return null;
 if(items.has(key))return items.get(key);

 const cleaned=key
  .replace(/\s+\+\d+$/,'')
  .replace(/\s+[?X]\s+[\d.,]+$/,'')
  .replace(/\s+?.*$/,'')
  .trim();

 return items.get(cleaned)||
 items.get(cleaned.replace(/^FORMATION:/,''))||
 items.get(cleaned.replace(/^FORMACION\s+/,''))||
 null;
}

function resolve(target){
 if(!(target instanceof Element))return null;

 let node=target;

 for(let i=0;node&&i<7;i++,node=node.parentElement){

  if(!node.matches(selector))continue;

  const candidates=[
   
 node.dataset.gg128Item,
 node.dataset.item,

   node.dataset.itemCode,
   node.dataset.code,
   node.dataset.tech,
   node.dataset.item,
   node.getAttribute('aria-label'),
   node.getAttribute('title'),
   node.dataset.gg128NativeTitle,
   node.querySelector('strong,h3')?.textContent,
   node.textContent?.trim()
  ];

  for(const raw of candidates){
   if(!raw||raw.length>250)continue;

   const item=lookup(raw);

   if(item)return {node,item};
  }

  const description=node.querySelector('.gg-item-summary');

  if(description){
   const name=node.querySelector('strong,h3')?.textContent;

   if(name)return {
    node,
    item:{
     id:name,
     description:description.textContent,
     category:'formations'
    }
   };
  }
 }

 return null;
}

function add(tag,text,className){
 const el=document.createElement(tag);
 el.textContent=text;
 if(className)el.className=className;
 tip.append(el);
}

function position(){
 if(tip.hidden)return;

 const rect=tip.getBoundingClientRect();

 let x=lastX+16;
 let y=lastY+18;

 if(x+rect.width>innerWidth-8)
  x=lastX-rect.width-16;

 if(y+rect.height>innerHeight-8)
  y=lastY-rect.height-16;

 tip.style.left=Math.max(8,x)+'px';
 tip.style.top=Math.max(8,y)+'px';
}


// GG_RC1282_EFFECTS

const effects1282=[
 [/KAMIKAZE/i,'Explota cerca del objetivo e inflige dano en area a enemigos validos.'],
 [/ENERGY.LEECH|SANGUIJUELA/i,'Recupera vida mediante el dano infligido a enemigos.'],
 [/INSTANT.SHIELD|ESCUDO INSTANT/i,'Activa una proteccion temporal contra el dano.'],
 [/SMART.BOMB|BOMBA INTELIGENTE|SMB-01/i,'Produce una explosion de combate alrededor de la nave.'],
 [/EMP/i,'Interrumpe la fijacion enemiga y aplica el efecto electromagnetico.'],
 [/PRECISION|PRECISION.TARGET/i,'Mejora la precision de los ataques compatibles.'],
 [/BACKUP.SHIELD|ESCUDOS DE RESERVA/i,'Recupera parte del escudo de la nave.'],
 [/BATTLE.REPAIR|ROBOT DE COMBATE/i,'Recupera vida mediante una tecnologia de reparacion.'],
 [/CLOAK|CAMUFLAJE|CLK-/i,'Oculta visualmente la nave frente a otros pilotos segun las reglas de camuflaje.'],
 [/PET.*GUARD|GUARDIA/i,'El PET ayuda a combatir objetivos validos.'],
 [/PET.*PASSIVE|PASIVO/i,'El PET acompana a la nave sin atacar automaticamente.'],
 [/AUTO.LOOT|RECOLECTOR|PET.*LOOT/i,'Recoge automaticamente cajas compatibles cercanas.'],
 [/RESOURCE.COLLECT|RECOLECTOR DE RECURSOS/i,'Recoge recursos compatibles del mapa.'],
 [/RADAR/i,'Mejora las funciones de deteccion del PET.'],
 [/TRADE|COMERCIO/i,'Permite utilizar las funciones comerciales del PET.'],
 [/REPAIR|REPARACION|REP-/i,'Recupera puntos de vida segun el equipo y las condiciones de reparacion.'],
 [/RSB-75/i,'Municion laser de rafaga con recarga propia.'],
 [/SAB-50/i,'Absorbe escudo del objetivo en lugar de infligir dano normal al casco.'],
 [/R-ICE/i,'Aplica un efecto de inmovilizacion temporal al objetivo valido.'],
 [/DCR-250/i,'Reduce temporalmente la movilidad del objetivo.'],
 [/PLD-8/i,'Interfiere temporalmente con la precision del objetivo.'],
 [/JAM-X/i,'Bloquea temporalmente habilidades compatibles.'],
 [/HAVOC/i,'Cada pieza equipada aumenta el dano un 1%, hasta un 10%.'],
 [/HERCULES/i,'Cada pieza equipada aumenta la vida y el escudo un 1%, hasta un 10%.'],
 [/SPARTAN/i,'Cada pieza equipada aumenta el dano, vida y escudo un 1%, hasta un 10% por atributo.'],
 [/SOLACE/i,'Habilidad de recuperacion de vida.'],
 [/SPECTRUM/i,'Habilidad defensiva que modifica el dano laser recibido y causado.'],
 [/DIMINISHER/i,'Habilidad ofensiva especializada en el escudo enemigo.'],
 [/SENTINEL/i,'Habilidad defensiva especializada en la proteccion del escudo.'],
 [/VENOM|CYBORG/i,'Habilidad ofensiva especial de la nave.'],
 [/JUMP|SALTO/i,'Permite realizar un salto cuando se cumplen las condiciones correspondientes.'],
 [/LAUNCHER|LANZAMISILES/i,'Gestiona la carga y el disparo del lanzamisiles.'],
 [/PET.*OFF|DESACTIVAR PET/i,'Desactiva el PET.'],
 [/PET.*ON|ACTIVAR PET/i,'Activa el PET si esta disponible.'],
 [/CONFIGURACION|MOBILE:CONFIG/i,'Alterna entre las configuraciones de combate de la nave.']
];

function effect1282(item){
 const key=[item.id,item.name].filter(Boolean).join(' ');
 return effects1282.find(([pattern])=>pattern.test(key))?.[1]||'';
}


function show(result){

 
 if(!result.node.isConnected)return;

 const dialog=result.node.closest('dialog[open]');
 const host=dialog||document.body;

 if(tip.parentElement!==host)
  host.append(tip);


 const item=lookup(
 result.node.dataset.gg128Item
 )||result.item;
 const category=categories[item.category]||['Articulo',''];

 tip.replaceChildren();

 add('strong',item.name||item.id,'gg128Title');
 add('small',category[0],'gg128Category');

 
 const effect=effect1282(item);

 if(effect&&!item.description)
  add('p',effect,'gg128Effect');

 if(item.description||(!effect&&category[1]))
  add('p',item.description||category[1]);

 for(const [key,label] of Object.entries(fields)){
  const v=item[key];

  if(v!==undefined&&v!==null&&typeof v!=='object')
   add('div',label+': '+value(key,v),'gg128Stat');
 }

 
 const extraFields={
  radius:'Radio de efecto',
  range:'Alcance',
  cooldownMs:'Recarga',
  durationMs:'Duracion',
  damageBonus:'Bonificacion de dano',
  shieldBonus:'Bonificacion de escudo',
  hpBonus:'Bonificacion de vida',
  speedBonus:'Bonificacion de velocidad',
  level:'Nivel',
  tier:'Categoria de nivel',
  repair:'Reparacion',
  fuel:'Combustible'
 };

 for(const [key,label] of Object.entries(extraFields)){
  const v=item[key];

  if(typeof v==='number'){
   const formatted=key.endsWith('Ms')?
    fmt(v/1000)+' s':fmt(v);

   add('div',label+': '+formatted,'gg128Stat');
  }
 }

 if(item.shieldOnly)
  add('div','Afecta solamente al escudo.','gg128Stat');

 if(item.price!==undefined&&item.price!==null){
  const currency={
   credits:'Creditos',
   uridium:'Uridium'
  }[item.currency]||item.currency||'';

  add('div','Precio de catalogo: '+fmt(item.price)+' '+currency,
   'gg128Price');
 }

 if(result.node.dataset.itemLevel)
  add('div','Nivel: '+result.node.dataset.itemLevel);

 if(result.node.matches(
 '.gg-quick-slot,.gg-quick-item')){
 const status=result.node.title;
 if(status)add('div',status,'gg128Stat');
 if(result.node.dataset.slot)
  add('div','Ranura normal: '+
   result.node.dataset.slot,'gg128Price');
 if(result.node.dataset.premiumSlot)
  add('div','Ranura Premium: '+
   result.node.dataset.premiumSlot,'gg128Price');
 }
 
 if(result.node.hasAttribute('title')){
  result.node.dataset.gg128NativeTitle=
   result.node.getAttribute('title');
  result.node.removeAttribute('title');
 }
 tip.hidden=false;
 position();
}

function hide(){
 if(current?.node?.dataset.gg128NativeTitle){
  const n=current.node;
  if(!n.hasAttribute('title'))
   n.title=n.dataset.gg128NativeTitle;
  delete n.dataset.gg128NativeTitle;
 }
 clearTimeout(timer);
 current=null;
 tip.hidden=true;
}

document.addEventListener('pointerover',e=>{
 if(e.pointerType==='touch')return;

 const result=resolve(e.target);

 if(!result){hide();return;}

 
 if(current?.node===result.node&&
    current.item.id===result.item.id)return;


 hide();

 current=result;
 lastX=e.clientX;
 lastY=e.clientY;

 timer=setTimeout(()=>show(result),300);

},true);

document.addEventListener('pointermove',e=>{
 lastX=e.clientX;
 lastY=e.clientY;

 if(current&&!current.node.isConnected)hide();
 
 else if(current&&!tip.hidden){

  const next=resolve(current.node);

  if(!next){hide();return;}

  if(next.item.id!==current.item.id){
   current=next;
   show(next);
  }else position();

 }else position();

},true);

document.addEventListener('pointerout',e=>{
 if(current&&!current.node.contains(e.relatedTarget))
  hide();
},true);

document.addEventListener('pointerdown',hide,true);
document.addEventListener('scroll',hide,true);
document.addEventListener('dragstart',hide,true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')hide();
},true);

window.addEventListener('blur',hide);
window.addEventListener('resize',hide);

})();

(()=>{
 function install(){
  const visual=window.ggShopVisual;

  if(!visual||typeof visual.art!=='function')
   return false;

  if(visual.art.gg128)return true;

  const original=visual.art;

  function art(category,item,...args){

   const node=original.call(this,category,item,...args);

   if(node instanceof Element&&item?.id){

    node.dataset.gg128Item=item.id;

    if(item.description||item.name)
     window.gg128RegisterItem?.(category,item);
   }

   return node;
  }

  art.gg128=true;

  try{
   visual.art=art;
   return visual.art===art;
  }catch{return false;}
 }

 if(!install()){
  let attempts=0;
  const timer=setInterval(()=>{
   if(install()||++attempts>=40)
    clearInterval(timer);
  },250);
 }
})();
