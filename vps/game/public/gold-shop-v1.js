(()=>{
'use strict';

const PRODUCTS=[
  {
    "id": "premium30",
    "category": "benefits",
    "name": "Premium",
    "symbol": "♛",
    "clp": 10990,
    "eur": 9.82,
    "description": "30 días de beneficios Premium."
  },
  {
    "id": "double7",
    "category": "benefits",
    "name": "Doble recompensa",
    "symbol": "×2",
    "clp": 6990,
    "eur": 6.25,
    "description": "7 días de doble recompensa en cajas elegibles."
  },
  {
    "id": "discount7",
    "category": "benefits",
    "name": "Descuento",
    "symbol": "%",
    "clp": 6990,
    "eur": 6.25,
    "description": "7 días de descuento del 25% en compras elegibles con Uridium. Acumulable con Premium hasta un 30%."
  },
  {
    "id": "enforcer20",
    "category": "designs",
    "name": "Enforcer 2.0",
    "symbol": "◇",
    "clp": 19990,
    "eur": 17.86,
    "description": "Diseño exclusivo permanente."
  },
  {
    "id": "bastion20",
    "category": "designs",
    "name": "Bastion 2.0",
    "symbol": "◇",
    "clp": 19990,
    "eur": 17.86,
    "description": "Diseño exclusivo permanente."
  },
  {
    "id": "exalted20",
    "category": "designs",
    "name": "Exalted 2.0",
    "symbol": "◇",
    "clp": 19990,
    "eur": 17.86,
    "description": "Diseño exclusivo permanente."
  },
  {
    "id": "champion-choice",
    "category": "ships",
    "name": "Nave Champion a elección",
    "symbol": "◆",
    "clp": 19990,
    "eur": 17.86,
    "description": "Incluye Goliath base y un diseño Champion permanente a elección."
  },
  {
    "id": "champion20-choice",
    "category": "ships",
    "name": "Nave Champion 2.0 a elección",
    "symbol": "◆",
    "clp": 19990,
    "eur": 17.86,
    "description": "Incluye Goliath base y un diseño Champion 2.0 permanente a elección."
  },
{
  "id": "starter-pack",
  "category": "ships",
  "name": "GOLD STARTER PACK",
  "symbol": "★",
  "clp": 10000,
  "description": "Compra unica por cuenta. Leonov, 6 LF-3, 6 SG3N-B02, 6 G3N-7900, HST-2, REP-4, 100 ficheros, 10.000 Seprom, 5.000 Promerium, 500 Xenomita, 500 energias extra, 50.000 X2, 25.000 X3, 10.000 X4, 5.000 RSB-75, 2.000 PLT-3030, 1.000 PLT-2021 y 500 UBR-100. Proximamente disponible para compra.",
  "starterPack": true,
  "items": [
    {
      "category": "ships",
      "code": "leonov",
      "name": "Leonov",
      "quantity": 1,
      "storage": "inventory"
    },
    {
      "category": "lasers",
      "code": "LF-3",
      "name": "LF-3",
      "quantity": 6,
      "storage": "inventory"
    },
    {
      "category": "shields",
      "code": "SG3N-B02",
      "name": "SG3N-B02",
      "quantity": 6,
      "storage": "inventory"
    },
    {
      "category": "engines",
      "code": "G3N-7900",
      "name": "G3N-7900",
      "quantity": 6,
      "storage": "inventory"
    },
    {
      "category": "launchers",
      "code": "HST-2",
      "name": "HST-2",
      "quantity": 1,
      "storage": "inventory"
    },
    {
      "category": "robots",
      "code": "REP-4",
      "name": "REP-4",
      "quantity": 1,
      "storage": "inventory"
    },
    {
      "category": "resources",
      "code": "seprom",
      "name": "Seprom",
      "quantity": 10000,
      "storage": "stack"
    },
    {
      "category": "resources",
      "code": "promerium",
      "name": "Promerium",
      "quantity": 5000,
      "storage": "stack"
    },
    {
      "category": "resources",
      "code": "xenomit",
      "name": "Xenomita (pruebas)",
      "quantity": 500,
      "storage": "stack"
    },
    {
      "category": "ammo",
      "code": "MCB-25",
      "name": "MCB-25",
      "quantity": 50000,
      "storage": "stack"
    },
    {
      "category": "ammo",
      "code": "MCB-50",
      "name": "MCB-50",
      "quantity": 25000,
      "storage": "stack"
    },
    {
      "category": "ammo",
      "code": "UCB-100",
      "name": "UCB-100",
      "quantity": 10000,
      "storage": "stack"
    },
    {
      "category": "ammo",
      "code": "RSB-75",
      "name": "RSB-75",
      "quantity": 5000,
      "storage": "stack"
    },
    {
      "category": "rockets",
      "code": "PLT-3030",
      "name": "PLT-3030",
      "quantity": 2000,
      "storage": "stack"
    },
    {
      "category": "rockets",
      "code": "PLT-2021",
      "name": "PLT-2021",
      "quantity": 1000,
      "storage": "stack"
    },
    {
      "category": "launcherAmmo",
      "code": "UBR-100",
      "name": "UBR-100",
      "quantity": 500,
      "storage": "stack"
    },
    {
      "category": "consumables",
      "code": "log-disk",
      "name": "Ficheros",
      "quantity": 100,
      "storage": "stack"
    },
    {
      "category": "consumables",
      "code": "gate-energy",
      "name": "Energias extra",
      "quantity": 500,
      "storage": "stack"
    }
  ]
}
];

// GG_GOLD_SHOP_CHAMPION_V41
const CHAMPION_MODELS={"champion-choice": [{"id": "Champion", "name": "Goliath Champion"}, {"id": "Champion-albania", "name": "Goliath Champion · Albania"}, {"id": "Champion-austria", "name": "Goliath Champion · Austria"}, {"id": "Champion-belgium", "name": "Goliath Champion · Bélgica"}, {"id": "Champion-croatia", "name": "Goliath Champion · Croacia"}, {"id": "Champion-czechia", "name": "Goliath Champion · República Checa"}, {"id": "Champion-england", "name": "Goliath Champion · Inglaterra"}, {"id": "Champion-france", "name": "Goliath Champion · Francia"}, {"id": "Champion-germany", "name": "Goliath Champion · Alemania"}, {"id": "Champion-hungary", "name": "Goliath Champion · Hungría"}, {"id": "Champion-iceland", "name": "Goliath Champion · Islandia"}, {"id": "Champion-ireland", "name": "Goliath Champion · Irlanda"}, {"id": "Champion-italy", "name": "Goliath Champion · Italia"}, {"id": "Champion-northern-ireland", "name": "Goliath Champion · Irlanda del Norte"}, {"id": "Champion-poland", "name": "Goliath Champion · Polonia"}, {"id": "Champion-portugal", "name": "Goliath Champion · Portugal"}, {"id": "Champion-romania", "name": "Goliath Champion · Rumania"}, {"id": "Champion-russia", "name": "Goliath Champion · Rusia"}, {"id": "Champion-slovakia", "name": "Goliath Champion · Eslovaquia"}, {"id": "Champion-spain", "name": "Goliath Champion · España"}, {"id": "Champion-sweden", "name": "Goliath Champion · Suecia"}, {"id": "Champion-switzerland", "name": "Goliath Champion · Suiza"}, {"id": "Champion-turkey", "name": "Goliath Champion · Turquía"}, {"id": "Champion-ukraine", "name": "Goliath Champion · Ucrania"}, {"id": "Champion-usa", "name": "Goliath Champion · Estados Unidos"}, {"id": "Champion-wales", "name": "Goliath Champion · Gales"}, {"id": "Champion-chile", "name": "Goliath Champion · Chile"}, {"id": "Champion-argentina", "name": "Goliath Champion · Argentina"}, {"id": "Champion-brazil", "name": "Goliath Champion · Brasil"}, {"id": "Champion-mexico", "name": "Goliath Champion · México"}, {"id": "Champion-argon", "name": "Goliath Champion · Argon"}, {"id": "Champion-dusklight", "name": "Goliath Champion · Dusklight"}, {"id": "Champion-lava", "name": "Goliath Champion · Lava"}, {"id": "Champion-legend", "name": "Goliath Champion · Legend"}], "champion20-choice": [{"id": "Champion 2.0", "name": "Goliath Champion 2.0"}, {"id": "Champion-albania 2.0", "name": "Goliath Champion · Albania 2.0"}, {"id": "Champion-austria 2.0", "name": "Goliath Champion · Austria 2.0"}, {"id": "Champion-belgium 2.0", "name": "Goliath Champion · Bélgica 2.0"}, {"id": "Champion-croatia 2.0", "name": "Goliath Champion · Croacia 2.0"}, {"id": "Champion-czechia 2.0", "name": "Goliath Champion · República Checa 2.0"}, {"id": "Champion-england 2.0", "name": "Goliath Champion · Inglaterra 2.0"}, {"id": "Champion-france 2.0", "name": "Goliath Champion · Francia 2.0"}, {"id": "Champion-germany 2.0", "name": "Goliath Champion · Alemania 2.0"}, {"id": "Champion-hungary 2.0", "name": "Goliath Champion · Hungría 2.0"}, {"id": "Champion-iceland 2.0", "name": "Goliath Champion · Islandia 2.0"}, {"id": "Champion-ireland 2.0", "name": "Goliath Champion · Irlanda 2.0"}, {"id": "Champion-italy 2.0", "name": "Goliath Champion · Italia 2.0"}, {"id": "Champion-northern-ireland 2.0", "name": "Goliath Champion · Irlanda del Norte 2.0"}, {"id": "Champion-poland 2.0", "name": "Goliath Champion · Polonia 2.0"}, {"id": "Champion-portugal 2.0", "name": "Goliath Champion · Portugal 2.0"}, {"id": "Champion-romania 2.0", "name": "Goliath Champion · Rumania 2.0"}, {"id": "Champion-russia 2.0", "name": "Goliath Champion · Rusia 2.0"}, {"id": "Champion-slovakia 2.0", "name": "Goliath Champion · Eslovaquia 2.0"}, {"id": "Champion-spain 2.0", "name": "Goliath Champion · España 2.0"}, {"id": "Champion-sweden 2.0", "name": "Goliath Champion · Suecia 2.0"}, {"id": "Champion-switzerland 2.0", "name": "Goliath Champion · Suiza 2.0"}, {"id": "Champion-turkey 2.0", "name": "Goliath Champion · Turquía 2.0"}, {"id": "Champion-ukraine 2.0", "name": "Goliath Champion · Ucrania 2.0"}, {"id": "Champion-usa 2.0", "name": "Goliath Champion · Estados Unidos 2.0"}, {"id": "Champion-wales 2.0", "name": "Goliath Champion · Gales 2.0"}, {"id": "Champion-chile 2.0", "name": "Goliath Champion · Chile 2.0"}, {"id": "Champion-argentina 2.0", "name": "Goliath Champion · Argentina 2.0"}, {"id": "Champion-brazil 2.0", "name": "Goliath Champion · Brasil 2.0"}, {"id": "Champion-mexico 2.0", "name": "Goliath Champion · México 2.0"}]};
const championSelections={};
const KEY='ggGoldShopV1';
let currency='CLP';
let category='all';
let panel=null;
let grid=null;
let gesture=null;

function element(tag,text,cls){
 const e=document.createElement(tag);
 if(text!==undefined)e.textContent=text;
 if(cls)e.className=cls;
 return e;
}

function price(p){
 return currency==='CLP'
  ? '$'+p.clp.toLocaleString('es-CL')+' CLP'
  : p.eur.toFixed(2).replace('.',',')+' EUR';
}

function save(){
 if(!panel||panel.hidden)return;
 const r=panel.getBoundingClientRect();
 try{
  localStorage.setItem(KEY,JSON.stringify({
   x:r.left,y:r.top,w:r.width,h:r.height,currency
  }));
 }catch{}
}

function fit(x,y,w,h){
 const maxW=Math.max(1,innerWidth-16);
 const maxH=Math.max(1,innerHeight-16);
 w=Math.min(maxW,Math.max(240,w));
 h=Math.min(maxH,Math.max(180,h));
 x=Math.max(0,Math.min(x,innerWidth-w));
 y=Math.max(0,Math.min(y,innerHeight-h));
 Object.assign(panel.style,{
  left:x+'px',top:y+'px',
  width:w+'px',height:h+'px'
 });
}

function restore(){
 let s={};
 try{s=JSON.parse(localStorage.getItem(KEY)||'{}');}catch{}
 currency=s.currency==='EUR'?'EUR':'CLP';
 const w=Math.min(680,innerWidth*.92);
 const h=Math.min(500,innerHeight*.72);
 fit(s.x??8,s.y??(innerHeight-h)/2,s.w??w,s.h??h);
}

// GG_GOLD_SHOP_HISTORY_V20

async function showGoldShopHistory(){

 const dialog=document.createElement('dialog');

 Object.assign(dialog.style,{
  background:'#101722',
  color:'#f5d77b',
  border:'1px solid #a98636',
  borderRadius:'8px',
  width:'min(650px,90vw)',
  maxHeight:'75vh',
  overflow:'auto',
  padding:'16px'
 });

 const heading=document.createElement('h2');
 heading.textContent='HISTORIAL DE COMPRAS';

 const close=document.createElement('button');
 close.textContent='CERRAR';
 close.onclick=()=>dialog.close();

 const body=document.createElement('div');
 body.textContent='Consultando compras...';

 const refresh=document.createElement('button');
 refresh.type='button';
 refresh.textContent='ACTUALIZAR';
 refresh.onclick=()=>{
  dialog.close();
  showGoldShopHistory();
 };

 dialog.append(heading,close,refresh,body);
 document.body.append(dialog);

 dialog.addEventListener('close',()=>dialog.remove(),{once:true});

 dialog.showModal();

 try{

  const response=await fetch('/api/v13/gold-shop/history',{
   credentials:'same-origin',
   cache:'no-store'
  });

  if(!response.ok)throw Error('Historial no disponible');


  const data=await response.json();

  try{

   const commercial=await shopRequestV75(
    'production/history'
   );

   const merged=new Map();

   for(const order of data.orders||[]){
    merged.set(order.id,order);
   }

   for(const order of commercial.orders||[]){
    merged.set(order.id,{
     ...order,
     delivery_status:order.delivered_at
      ? 'delivered':'pending'
    });
   }

   data.orders=Array.from(merged.values()).sort(
    (a,b)=>new Date(b.created_at)-new Date(a.created_at)
   );

  }catch(error){

   console.warn('Historial comercial:',error.message);

  }

  body.replaceChildren();


  const states={
   pending:'Pendiente',
   created:'Esperando pago',
   approved:'Pago aprobado',
   rejected:'Rechazado',
   cancelled:'Cancelado',
   refunded:'Reembolsado',
   review:'En revision'
  };

  if(!data.orders.length){
   body.textContent='No tienes compras registradas.';
  }

  for(const order of data.orders){

   const product=PRODUCTS.find(p=>p.id===order.product_id);

   const item=document.createElement('div');

   Object.assign(item.style,{
    padding:'12px',
    marginTop:'8px',
    border:'1px solid #554825',
    borderRadius:'5px'
   });

   const lines=[
    product?.name||order.product_id,
    order.selected_code||'',
    '$'+Number(order.amount).toLocaleString('es-CL')+' CLP',
    states[order.status]||order.status,
    new Date(order.created_at).toLocaleString('es-CL'),
    order.environment==='test'?'COMPRA DE PRUEBA':'COMPRA COMERCIAL',
    order.delivery_status==='simulated'?'Entrega simulada':
     order.delivery_status==='delivered'?'Producto entregado':'Entrega pendiente'
   ];

   for(const line of lines.filter(Boolean)){
    const text=document.createElement('div');
    text.textContent=line;
    item.append(text);
   }

   // GG_GOLD_SHOP_RECOVERY_V21

   if(
    order.environment==='test' &&
    order.status==='created' &&
    order.checkout_url
   ){

    const resume=document.createElement('button');

    resume.textContent='CONTINUAR PAGO - TEST';
    resume.className='gs-buy';
    resume.type='button';

    resume.onclick=async()=>{

     resume.disabled=true;

     try{

      const response=await fetch(
       '/api/v13/gold-shop/orders/'+
       encodeURIComponent(order.id),
       {
        credentials:'same-origin',
        cache:'no-store'
       }
      );

      if(!response.ok){
       throw Error('Orden no disponible');
      }

      const current=await response.json();

      if(
       current.environment!=='test' ||
       current.status!=='created' ||
       current.amount!==Number(order.amount)
      ){
       throw Error('La orden cambio de estado. Actualiza el historial.');
      }

      const url=new URL(current.checkout_url);

      if(
       url.protocol!=='https:' ||
       url.host!=='www.mercadopago.cl' ||
       url.pathname!=='/checkout/v1/redirect' ||
       !/^ORDTST[A-Z0-9]{10,80}$/.test(
        url.searchParams.get('order_id')||''
       )
      ){
       throw Error('Enlace no autorizado');
      }

      const link=document.createElement('a');

      link.href=url.href;
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.className='gs-buy';
      link.textContent='ABRIR MERCADO PAGO - TEST';

      resume.replaceWith(link);

     }catch(error){

      alert(error.message);
      resume.disabled=false;

     }

    };

    item.append(resume);

   }

   if(
    order.environment==='test' &&
    order.status==='pending'
   ){

    const waiting=document.createElement('div');

    waiting.textContent=
     'Orden en preparacion. Actualiza el historial en unos segundos.';

    item.append(waiting);

   }


    if(order.environment==='production'){

     if(
      order.status==='created' &&
      !order.delivered_at
     ){

      const resume=element(
       'button',
       'CONSULTAR PAGO COMERCIAL',
       'gs-buy'
      );

      resume.type='button';

      resume.onclick=()=>resumeCommercialV75(
       order,resume
      );

      item.append(resume);

     }

     if(order.delivery_status==='delivered'){

      const delivered=element(
       'div',
       'COMPRA ENTREGADA'
      );

      delivered.style.color='#8cdd99';

      item.append(delivered);

     }

     if(order.status==='review'){

      item.append(element(
       'div',
       'Compra en revision. No vuelvas a pagar.'
      ));

     }

    }

   body.append(item);

  }

 }catch(error){
  body.textContent=error.message;
 }

}


// GG_GOLD_SHOP_PREVIEW_V45

async function installCommercialPreviewV45(){

 const currentGrid=grid;

 try{

  const response=await fetch(
   '/api/v13/gold-shop/production/config',
   {
    credentials:'same-origin',
    cache:'no-store'
   }
  );

  if(!response.ok)return;

  const config=await response.json();

  if(!config.administrator)return;

  if(currentGrid!==grid)return;

  if(grid.querySelector('[data-commercial-v45]'))return;

  const button=element(
   'button',
   'VALIDAR COMPRA COMERCIAL',
   'gs-buy'
  );

  button.type='button';
  button.dataset.commercialV45='1';
  button.style.gridColumn='1 / -1';

  button.onclick=async()=>{

   const dialog=document.createElement('dialog');

   Object.assign(dialog.style,{
    background:'#101722',
    color:'#f5d77b',
    border:'1px solid #a98636',
    borderRadius:'8px',
    padding:'18px',
    width:'min(480px,90vw)'
   });

   const heading=element(
    'h2',
    'VALIDACION COMERCIAL GOLD'
   );

   const info=element(
    'p',
    'Modo seguro. No se genera ningun cobro.'
   );

   const product=document.createElement('select');
   const model=document.createElement('select');

   for(const p of PRODUCTS){
    const option=element('option',p.name);
    option.value=p.id;
    product.append(option);
   }

   const result=element('div','Selecciona un producto.');

   function update(){

    model.replaceChildren();

    const models=CHAMPION_MODELS[product.value]||[];

    model.hidden=models.length===0;

    for(const m of models){
     const option=element('option',m.name);
     option.value=m.id;
     model.append(option);
    }

    const p=PRODUCTS.find(
     x=>x.id===product.value
    );

    result.textContent=
     '$'+p.clp.toLocaleString('es-CL')+' CLP';
   }

   product.onchange=update;
   update();

   const validate=element(
    'button',
    'VALIDAR PRODUCTO',
    'gs-buy'
   );

   validate.type='button';

   validate.onclick=async()=>{

    validate.disabled=true;

    const p=PRODUCTS.find(
     x=>x.id===product.value
    );

    try{

     const response=await fetch(
      '/api/v13/gold-shop/production/prepare',
      {
       method:'POST',
       credentials:'same-origin',
       headers:{
        'Content-Type':'application/json'
       },
       body:JSON.stringify({
        productId:p.id,
        selectedCode:model.hidden?null:model.value,
        requestId:crypto.randomUUID()
       })
      }
     );

     const data=await response.json();

     if(!response.ok){
      throw Error(data.error||'Validacion rechazada');
     }

     if(
      data.prepared!==true||
      data.orderCreated!==false||
      data.paymentsEnabled!==false||
      data.environment!=='production'||
      data.productId!==p.id||
      data.amount!==p.clp||
      data.currency!=='CLP'
     ){
      throw Error('Respuesta comercial incorrecta');
     }

     result.textContent=
      'VALIDADO: '+p.name+
      ' | '+(data.selectedCode||'')+
      ' | $'+data.amount.toLocaleString('es-CL')+
      ' CLP | SIN COBRO';

    }catch(error){

     result.textContent=error.message;

    }finally{

     validate.disabled=false;

    }
   };

   const close=element(
    'button',
    'CERRAR',
    'gs-buy'
   );

   close.type='button';
   close.onclick=()=>dialog.close();

   for(const item of [product,model,validate,result,close]){
    item.style.display=item===model&&model.hidden?'none':'block';
    item.style.marginTop='12px';
    item.style.width='100%';
   }

   product.addEventListener('change',()=>{
    model.style.display=model.hidden?'none':'block';
   });

   dialog.append(
    heading,info,product,model,
    validate,result,close
   );

   document.body.append(dialog);

   dialog.addEventListener(
    'close',
    ()=>dialog.remove(),
    {once:true}
   );

   dialog.showModal();

  };

  grid.prepend(button);

 }catch(error){

  console.warn('GOLD SHOP V45:',error.message);

 }
}


// GG_GOLD_SHOP_V75

const commercialV75={
 config:null,
 loading:false,
 generation:0,
 notified:new Set()
};

async function shopRequestV75(path,options={}){

 const response=await fetch(
  '/api/v13/gold-shop/'+path,
  {
   credentials:'same-origin',
   cache:'no-store',
   ...options
  }
 );

 const data=await response.json();

 if(!response.ok){
  throw Error(data.error||'Servicio comercial no disponible');
 }

 return data;
}

function commercialEnabledV75(){

 const c=commercialV75.config;

 return !!(
  c &&
  c.paymentsEnabled===true &&
  c.deliveryEnabled===true &&
  c.databasePaymentsEnabled===true &&
  c.databaseDeliveryEnabled===true
 );
}

function validCheckoutV75(value,provider){

 const url=new URL(value);

 if(
  url.protocol!=='https:' ||
  url.host!=='www.mercadopago.cl' ||
  url.username ||
  url.password ||
  url.hash ||
  url.pathname!=='/checkout/v1/redirect'
 ){
  throw Error('Enlace comercial no autorizado');
 }

 const ids=url.searchParams.getAll('order_id');

 if(
  ids.length!==1 ||
  !/^ORD[A-Z0-9]{10,80}$/.test(ids[0]) ||
  ids[0].startsWith('ORDTST') ||
  (provider && ids[0]!==provider)
 ){
  throw Error('Identificador comercial incorrecto');
 }

 return url.href;
}

function notifyV75(message){

 const box=element('div',message);

 Object.assign(box.style,{
  position:'fixed',
  top:'80px',
  right:'15px',
  maxWidth:'min(350px,90vw)',
  padding:'16px',
  background:'#101722',
  color:'#f5d77b',
  border:'1px solid #b89542',
  borderRadius:'8px',
  boxShadow:'0 0 18px #0009',
  zIndex:'2147483646'
 });

 const close=element('button','CERRAR');

 close.type='button';
 close.style.display='block';
 close.style.marginTop='10px';
 close.onclick=()=>box.remove();

 box.append(close);
 document.body.append(box);

 setTimeout(()=>box.remove(),15000);
}

async function commercialStatusV75(){

 try{

  commercialV75.config=await shopRequestV75(
   'production/config'
  );

 }catch{

  commercialV75.config=null;

 }

 if(!panel)return;

 const footer=panel.querySelector('.gs-footer');

 if(footer){

  footer.textContent=commercialEnabledV75()
   ? 'GOLD SHOP | MERCADO PAGO | CLP'
   : 'GOLD SHOP | VENTAS EN PREPARACION';

 }

}

async function monitorPurchasesV75(){

 if(commercialV75.loading)return;

 if(document.hidden)return;

 const hud=document.getElementById('hud');

 if(!hud||hud.hidden)return;

 commercialV75.loading=true;

 try{

  const data=await shopRequestV75('production/history');

  if(!Array.isArray(data.orders))return;

  for(const order of data.orders){

   if(
    order.environment!=='production' ||
    order.status!=='approved' ||
    !order.delivered_at
   )continue;

   const key=String(order.id);

   if(commercialV75.notified.has(key))continue;

   commercialV75.notified.add(key);

   let seen=false;

   try{

    seen=localStorage.getItem(
     'gg-shop-delivered-'+key
    )==='1';

    localStorage.setItem(
     'gg-shop-delivered-'+key,'1'
    );

   }catch{}

   if(seen)continue;

   const product=PRODUCTS.find(
    p=>p.id===order.product_id
   );

   notifyV75(
    'COMPRA ENTREGADA: '+
    (product?.name||order.product_id)+
    '. Si no aparece en tu hangar, vuelve a ingresar.'
   );

   window.dispatchEvent(
    new CustomEvent('gg:commercial-delivery',{
     detail:{
      orderId:key,
      productId:order.product_id
     }
    })
   );

  }

 }catch(error){

  console.warn(
   'GOLD SHOP seguimiento:',
   error.message
  );

 }finally{

  commercialV75.loading=false;

 }

}

async function showCommercialStatusV75(){

 const dialog=document.createElement('dialog');

 Object.assign(dialog.style,{
  background:'#101722',
  color:'#f5d77b',
  border:'1px solid #b89542',
  borderRadius:'8px',
  padding:'18px',
  width:'min(480px,88vw)',
  maxHeight:'75vh',
  overflow:'auto'
 });

 const title=element(
  'h2','ESTADO DE GOLD SHOP'
 );

 const body=element(
  'div','Consultando servicio comercial...'
 );

 const refresh=element(
  'button','ACTUALIZAR','gs-buy'
 );

 const history=element(
  'button','MIS COMPRAS','gs-buy'
 );

 const close=element(
  'button','CERRAR','gs-buy'
 );

 async function update(){

  refresh.disabled=true;

  await commercialStatusV75();

  body.replaceChildren();

  const enabled=commercialEnabledV75();

  const messages=[
   enabled
    ? 'Servicio comercial disponible'
    : 'Ventas reales temporalmente deshabilitadas',
   'Moneda de cobro: peso chileno (CLP)',
   'Los valores en EUR son referenciales.',
   'Las compras se verifican con Mercado Pago.',
   'La entrega requiere un pago acreditado.',
   'Las compras de prueba no entregan productos reales.'
  ];

  for(const message of messages){

   const line=element('p',message);
   body.append(line);

  }

  refresh.disabled=false;

 }

 refresh.onclick=update;

 history.onclick=()=>{

  dialog.close();
  showGoldShopHistory();

 };

 close.onclick=()=>dialog.close();

 dialog.append(
  title,body,refresh,history,close
 );

 document.body.append(dialog);

 dialog.addEventListener(
  'close',
  ()=>dialog.remove(),
  {once:true}
 );

 dialog.showModal();

 await update();

}

function installStatusV75(){

 const button=element(
  'button',
  'ESTADO DE LA TIENDA',
  'gs-buy'
 );

 button.type='button';
 button.style.gridColumn='1 / -1';
 button.onclick=showCommercialStatusV75;

 grid.append(button);

 commercialStatusV75();

}

async function resumeCommercialV75(order,button){

 button.disabled=true;

 try{

  const current=await shopRequestV75(
   'production/orders/'+
   encodeURIComponent(order.id)
  );

  if(
   current.environment!=='production' ||
   current.status!=='created' ||
   Number(current.amount)!==Number(order.amount) ||
   current.product_id!==order.product_id ||
   current.selected_code!==order.selected_code ||
   current.delivered_at
  ){
   throw Error('La orden ya no esta disponible para pago');
  }

  await commercialStatusV75();

  if(!commercialEnabledV75()){
   throw Error('Ventas comerciales deshabilitadas');
  }

  const url=validCheckoutV75(
   current.checkoutUrl,
   null
  );

  const link=element(
   'a',
   'ABRIR MERCADO PAGO',
   'gs-buy'
  );

  link.href=url;
  link.target='_blank';
  link.rel='noopener noreferrer';

  button.replaceWith(link);

 }catch(error){

  alert(error.message);
  button.disabled=false;

 }

}

setInterval(monitorPurchasesV75,30000);

window.addEventListener(
 'focus',
 monitorPurchasesV75
);



// GG_GOLD_SHOP_V80

const activePurchasesV80=new Map();

async function commercialPurchaseV80(product,button,selector){

 if(button.disabled)return;

 const selectedCode=CHAMPION_MODELS[product.id]
  ? button.closest('article').querySelector('select')?.value||null
  : null;

 if(CHAMPION_MODELS[product.id]&&!selectedCode){
  alert('Selecciona primero tu diseño.');
  return;
 }

 const key=product.id+':'+(selectedCode||'');

 if(activePurchasesV80.has(key))return;

 activePurchasesV80.set(key,true);

 button.disabled=true;

 try{

  await commercialStatusV75();

  if(!commercialEnabledV75()){
   throw Error('Las ventas reales aun no estan habilitadas.');
  }

  if(!confirm(
   'CONFIRMAR COMPRA REAL\n\n'+
   product.name+'\n'+
   (selectedCode?selectedCode+'\n':'')+
   '$'+product.clp.toLocaleString('es-CL')+
   ' CLP\n\n'+
   'El pago se realizara en Mercado Pago. ¿Continuar?'
  ))return;

  button.textContent='CONSULTANDO ORDEN...';

  const history=await shopRequestV75(
   'production/history'
  );

  const existing=(history.orders||[]).find(order=>
   order.product_id===product.id &&
   (!CHAMPION_MODELS[product.id] ||
    order.selected_code===selectedCode) &&
   !order.delivered_at &&
   ['pending','created','review','approved']
    .includes(order.status)
  );

  let orderId;

  if(existing){

   orderId=existing.id;

  }else{

   const order=await shopRequestV75(
    'production/orders',
    {
     method:'POST',
     headers:{
      'Content-Type':'application/json'
     },
     body:JSON.stringify({
      productId:product.id,
      selectedCode,
      requestId:crypto.randomUUID()
     })
    }
   );

   if(
    order.environment!=='production' ||
    Number(order.amount)!==product.clp ||
    order.currency!=='CLP'
   ){
    throw Error('Orden comercial incorrecta');
   }

   orderId=order.orderId;

  }

  if(!/^[a-f0-9-]{36}$/i.test(orderId||'')){
   throw Error('Identificador de orden incorrecto');
  }

  for(let attempt=0;attempt<30;attempt++){

   const current=await shopRequestV75(
    'production/orders/'+encodeURIComponent(orderId)
   );

   if(
    current.id!==orderId ||
    current.environment!=='production' ||
    current.product_id!==product.id ||
    current.currency!=='CLP' ||
    Number(current.amount)!==product.clp ||
    (
     CHAMPION_MODELS[product.id] &&
     current.selected_code!==selectedCode
    )
   ){
    throw Error('La orden no coincide con el producto');
   }

   if(current.delivered_at){

    notifyV75('Producto entregado: '+product.name);
    return;

   }

   if(current.status==='approved'){

    notifyV75('Pago aprobado. Entrega en procesamiento.');
    return;

   }

   if(current.status==='review'){
    button.textContent='VERIFICANDO ORDEN...';
    continue;
   }

   if(
    ['rejected','cancelled','refunded']
    .includes(current.status)
   ){
    throw Error('Orden no disponible para pago');
   }

   if(
    current.status==='created' &&
    current.checkoutUrl
   ){

    await commercialStatusV75();

    if(!commercialEnabledV75()){
     throw Error('Servicio comercial suspendido');
    }

    const url=validCheckoutV75(
     current.checkoutUrl,null
    );

    const link=element(
     'a','PAGAR EN MERCADO PAGO','gs-buy'
    );

    link.href=url;
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.style.display='block';
    link.style.textAlign='center';

    button.replaceWith(link);

    return;

   }

   button.textContent='PREPARANDO PAGO...';

   await new Promise(resolve=>
    setTimeout(resolve,2000)
   );

  }

  notifyV75(
   'Orden pendiente. Puedes continuar desde el historial.'
  );

 }catch(error){

  alert(error.message);

 }finally{

  activePurchasesV80.delete(key);
  button.disabled=false;
  button.textContent='COMPRAR';

 }

}

function installPurchaseV80(card,product,testButton){

 const button=element(
  'button','VENTAS EN PREPARACION','gs-buy'
 );

 button.type='button';
 button.disabled=true;
 button.dataset.realPurchaseV80='1';

 button.onclick=()=>commercialPurchaseV80(
  product,button,testButton
 );

 card.append(button);

 shopRequestV75('production/config').then(config=>{

  commercialV75.config=config;

  testButton.hidden=config.administrator!==true;

  if(commercialEnabledV75()){

   button.disabled=false;
   button.textContent='COMPRAR';

  }

 }).catch(()=>{

  button.disabled=true;
  testButton.hidden=true;

 });

}


function render(){
 grid.replaceChildren();
 const historyButton=element('button','HISTORIAL DE COMPRAS','gs-buy');
 historyButton.type='button';
 historyButton.style.gridColumn='1 / -1';
 historyButton.onclick=showGoldShopHistory;
 grid.append(historyButton);
 installStatusV75();
 installCommercialPreviewV45();

 for(const p of PRODUCTS){
  if(category!=='all'&&p.category!==category)continue;
  const card=element('article',undefined,'gs-product');
  // GG_GOLD_SHOP_CHECKOUT_V13
  const buy=element('button','COMPRAR - TEST','gs-buy');
  buy.type='button';
  buy.disabled=false;
  buy.title='Mercado Pago - modo de prueba';
   buy.hidden=true;

  // GG_DISCOUNT_CHECKOUT_V23

  let pendingRequest=null;

  buy.onclick=async()=>{

   if(buy.disabled)return;

   const selectedCode=buy.dataset.selectedCode||null;

   if(CHAMPION_MODELS[p.id]&&!selectedCode){
    alert('Selecciona primero tu diseño Champion.');
    return;
   }

   if(pendingRequest&&
      pendingRequest.selectedCode!==selectedCode){
    alert('Existe una solicitud pendiente para otro diseño.');
    return;
   }

   if(!confirm(
    'COMPRA DE PRUEBA\n\n'+
    p.name+'\n'+
    (selectedCode?selectedCode+'\n':'')+
    '$'+p.clp.toLocaleString('es-CL')+' CLP\n\n'+
    'No utilices dinero real. ¿Continuar?'
   ))return;

   buy.disabled=true;
   buy.textContent='CREANDO ORDEN...';

   try{

    if(!pendingRequest){
     pendingRequest={
      requestId:crypto.randomUUID(),
      selectedCode
     };
    }

    const response=await fetch(
     '/api/v13/gold-shop/orders',{
      method:'POST',
      credentials:'same-origin',
      headers:{
       'Content-Type':'application/json'
      },
      body:JSON.stringify({
       productId:p.id,
       selectedCode,
       requestId:pendingRequest.requestId
      })
     }
    );

    const order=await response.json();

    if(!response.ok){
     throw Error(order.error||'Orden no disponible');
    }

    if(order.environment!=='test'||
       order.amount!==p.clp){
     throw Error('Orden de prueba invalida');
    }

    buy.textContent='PREPARANDO PAGO...';

    let checkout=null;

    for(let i=0;i<30;i++){

     const result=await fetch(
      '/api/v13/gold-shop/orders/'+
      encodeURIComponent(order.orderId),
      {
       credentials:'same-origin',
       cache:'no-store'
      }
     );

     const current=await result.json();

     if(!result.ok){
      throw Error(current.error||'Consulta no disponible');
     }

     if(current.environment!=='test'||
        current.amount!==p.clp){
      throw Error('Orden no coincide');
     }

     if(current.status==='approved'){
      pendingRequest=null;
      alert('Esta orden ya fue aprobada.');
      return;
     }

     if(['rejected','cancelled','refunded','review']
       .includes(current.status)){
      throw Error('Orden no disponible para pago');
     }

     if(current.status==='created'&&current.checkout_url){
      checkout=new URL(current.checkout_url);
      break;
     }

     await new Promise(r=>setTimeout(r,2000));
    }

    if(!checkout){
     throw Error(
      'La orden sigue pendiente. Pulsa nuevamente para consultar.'
     );
    }

    if(checkout.protocol!=='https:'||
       checkout.host!=='www.mercadopago.cl'||
       checkout.pathname!=='/checkout/v1/redirect'||
       !/^ORDTST[A-Z0-9]{10,80}$/.test(
        checkout.searchParams.get('order_id')||''
       )){
     throw Error('Enlace de prueba no autorizado');
    }

    const link=document.createElement('a');

    link.href=checkout.href;
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.textContent='ABRIR MERCADO PAGO - TEST';
    link.className='gs-buy';
    link.style.display='block';
    link.style.textAlign='center';

    buy.replaceWith(link);

   }catch(error){

    alert(error.message);

   }finally{

    buy.disabled=false;
    buy.textContent='COMPRAR - TEST';

   }
  };
  card.append(
    element('div',p.symbol,'gs-symbol'),
    element('div',p.name,'gs-name'),
    element('div',p.description,'gs-description')
   );

   if(CHAMPION_MODELS[p.id]){
    const select=element('select',undefined,'gs-champion-select');
    select.setAttribute('aria-label','Seleccionar diseño Champion');

    const placeholder=element('option','Selecciona tu diseño');
    placeholder.value='';
    select.append(placeholder);

    for(const model of CHAMPION_MODELS[p.id]){
     const option=element('option',model.name);
     option.value=model.id;
     select.append(option);
    }

    select.value=championSelections[p.id]||'';

    select.onchange=()=>{
     championSelections[p.id]=select.value;
     buy.dataset.selectedCode=select.value;
    };

    buy.dataset.selectedCode=select.value;
    card.append(select);
   }

   card.append(
    element('div',price(p),'gs-price'),
    buy
   );
  installPurchaseV80(card,p,buy);
  grid.append(card);
 }
}

function begin(e,type){
 if(e.button!==0)return;
 if(e.target.closest('button,select,a,input'))return;
 e.preventDefault();
 e.stopPropagation();
 const r=panel.getBoundingClientRect();
 gesture={
  type,id:e.pointerId,
  x:e.clientX,y:e.clientY,
  left:r.left,top:r.top,
  w:r.width,h:r.height
 };
 try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
}

function create(){
 panel=element('section');
 panel.id='gg-gold-shop';
 panel.hidden=true;
 panel.setAttribute('role','dialog');
 panel.setAttribute('aria-label','Tienda Gold');

 const header=element('header',undefined,'gs-header');
 const close=element('button','×','gs-close');
 close.type='button';
 close.onclick=()=>{
  save();
  panel.hidden=true;
  close.blur();
 };
 header.append(element('span','TIENDA GOLD'),close);

 const tools=element('div',undefined,'gs-tools');

 for(const [id,label] of [
  ['all','TODOS'],
  ['benefits','BENEFICIOS'],
  ['ships','NAVES'],
  ['designs','DISEÑOS']
 ]){
  const b=element('button',label);
  b.type='button';
  b.classList.toggle('active',id===category);
  b.onclick=()=>{
   category=id;
   for(const other of tools.querySelectorAll('button')){
    other.classList.toggle('active',other===b);
   }
   render();
   b.blur();
  };
  tools.append(b);
 }

 const select=element('select');
 select.setAttribute('aria-label','Moneda');
 for(const [id,label] of [['CLP','CLP - Chile'],['EUR','EUR - Referencial']]){
  const option=element('option',label);
  option.value=id;
  select.append(option);
 }
 select.onchange=()=>{
  currency=select.value;
  render();
  save();
 };
 tools.append(select);

 grid=element('div',undefined,'gs-grid');

 const footer=element(
  'footer',
  'GOLD SHOP | MERCADO PAGO | CLP',
  'gs-footer'
 );

 const resize=element('div',undefined,'gs-resize');

 panel.append(header,tools,grid,footer,resize);
 document.body.append(panel);

 restore();
 select.value=currency;

 header.addEventListener('pointerdown',e=>begin(e,'move'));
 resize.addEventListener('pointerdown',e=>begin(e,'resize'));

 panel.addEventListener('pointerdown',e=>e.stopPropagation());
 panel.addEventListener('click',e=>e.stopPropagation());

 window.addEventListener('pointermove',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const g=gesture;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(g.type==='move'){
   fit(g.left+dx,g.top+dy,g.w,g.h);
  }else{
   fit(g.left,g.top,g.w+dx,g.h+dy);
  }
 });

 function end(e){
  if(gesture&&gesture.id===e.pointerId){
   gesture=null;
   save();
  }
 }

 window.addEventListener('pointerup',end);
 window.addEventListener('pointercancel',end);

 window.addEventListener('resize',()=>{
  if(panel.hidden)return;
  const r=panel.getBoundingClientRect();
  fit(r.left,r.top,r.width,r.height);
 });

 if(typeof ResizeObserver!=='undefined'){
  new ResizeObserver(()=>{
   if(!panel.hidden)save();
  }).observe(panel);
 }

 const hud=document.getElementById('hud');
 if(hud){
  new MutationObserver(()=>{
   if(hud.hidden){
    save();
    panel.hidden=true;
   }
  }).observe(hud,{attributes:true,attributeFilter:['hidden']});
 }

 render();
}

function toggle(){
 if(!panel)create();
 if(!panel.hidden){
  save();
  panel.hidden=true;
  return;
 }
 panel.hidden=false;
 restore();
 render();
}

function install(){
 const bar=document.querySelector('#hud .gg-tool.gg-right');
 if(!bar)return false;
 if(document.getElementById('gg-gold-shop-button'))return true;

 const b=element('button');
 b.id='gg-gold-shop-button';
 b.type='button';
 b.title='Tienda Gold';
 b.setAttribute('aria-label','Tienda Gold');

 const symbol=element('span','♛');
 symbol.style.fontSize='18px';

 b.append(symbol,element('span','GOLD SHOP'));
 b.onclick=e=>{
  e.stopPropagation();
  toggle();
  b.blur();
 };

 bar.prepend(b);
 return true;
}

if(!install()){
 const observer=new MutationObserver(()=>{
  if(install())observer.disconnect();
 });
 observer.observe(document.body,{childList:true,subtree:true});
}

})();



// GG_GOLD_SHOP_V90
(function(){

 if(window.ggCommercialRefreshV90)return;
 window.ggCommercialRefreshV90=true;

 function showRefresh(){

  if(document.getElementById('gg-refresh-v90'))return;

  const panel=document.createElement('div');
  panel.id='gg-refresh-v90';

  Object.assign(panel.style,{
   position:'fixed',
   right:'20px',
   top:'90px',
   width:'310px',
   maxWidth:'85vw',
   padding:'16px',
   background:'#121923',
   color:'#f4d27a',
   border:'1px solid #d4af37',
   borderRadius:'5px',
   boxShadow:'0 5px 25px #000',
   zIndex:'2147483647',
   fontFamily:'Arial,sans-serif'
  });

  const title=document.createElement('strong');
  title.textContent='GOLD SHOP - COMPRA ENTREGADA';

  const message=document.createElement('p');
  message.textContent=
   'Tu compra fue entregada. Actualiza el juego cuando estes en un lugar seguro para visualizar tus beneficios y equipamiento.';

  const refresh=document.createElement('button');
  refresh.textContent='ACTUALIZAR JUEGO';

  const later=document.createElement('button');
  later.textContent='MAS TARDE';

  for(const button of [refresh,later]){

   Object.assign(button.style,{
    padding:'10px',
    margin:'4px',
    background:'#80631d',
    color:'#fff',
    border:'1px solid #d4af37',
    cursor:'pointer'
   });

  }

  refresh.onclick=()=>{

   if(confirm('Actualizar el juego ahora?')){
    window.location.reload();
   }

  };

  later.onclick=()=>panel.remove();

  panel.append(title,message,refresh,later);

  document.body.append(panel);

 }

 window.addEventListener(
  'gg:commercial-delivery',
  showRefresh
 );

 document.addEventListener(
  'gg:commercial-delivery',
  showRefresh
 );

})();


// GG_COMMERCIAL_PUBLIC_V100
