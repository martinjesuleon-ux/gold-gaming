'use strict';

const catalog=require('./gold-shop-v5');

function fail(message,status=400){
 throw Object.assign(Error(message),{status});
}

function validUUID(value){
 return typeof value==='string' &&
 /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
}

function safeCheckout(row){

 if(row.environment!=='production' ||
    row.status!=='created' ||
    row.delivered_at ||
    typeof row.checkout_url!=='string' ||
    row.checkout_url.length>2048 ||
    typeof row.provider_order_id!=='string' ||
    !/^ORD[A-Z0-9]{10,80}$/.test(row.provider_order_id) ||
    row.provider_order_id.startsWith('ORDTST')){
  return null;
 }

 try{

  const url=new URL(row.checkout_url);

  if(url.protocol!=='https:' ||
     url.host!=='www.mercadopago.cl' ||
     url.username ||
     url.password ||
     url.hash ||
     url.pathname!=='/checkout/v1/redirect'){
   return null;
  }

  const ids=url.searchParams.getAll('order_id');

  if(ids.length!==1 ||
     ids[0]!==row.provider_order_id){
   return null;
  }

  return url.href;

 }catch{
  return null;
 }
}

function publicOrder(row){

 const {
  checkout_url,
  provider_order_id,
  ...result
 }=row;

 return {
  ...result,
  checkoutUrl:safeCheckout(row)
 };
}

function createProduction(pool){

 async function configuration(pilot){

  const row=(await pool.query(
   `SELECT production_enabled,delivery_enabled
    FROM gg_gold_shop_settings WHERE id=1`
  )).rows[0];

  return {
   environment:'production',
   // GG_COMMERCIAL_PUBLIC_V100
   paymentsEnabled:String(pilot.gold_number)==='0'
     && row?.production_enabled===true
    && row?.delivery_enabled===true,
   deliveryEnabled:row?.production_enabled===true
    && row?.delivery_enabled===true,
   databasePaymentsEnabled:row?.production_enabled===true,
   databaseDeliveryEnabled:row?.delivery_enabled===true,
   administrator:String(pilot.gold_number)==='0',
   currency:'CLP',
   catalog:catalog.status()
  };
 }

 async function create(pilot,body){



  if(!validUUID(body?.requestId)){
   fail('Solicitud invalida');
  }

  const quote=catalog.validate(
   body?.productId,body?.selectedCode
  );

  return {
   prepared:true,
   orderCreated:false,
   paymentsEnabled:false,
   environment:'production',
   productId:quote.productId,
   selectedCode:quote.selectedCode,
   amount:quote.amount,
   currency:'CLP'
  };
 }

 async function persist(pilot,body){
  // GG_COMMERCIAL_CANARY_V140
  if(String(pilot.gold_number)!=='0'){
   fail('Tienda comercial en validacion final',503);
  }



   const quote=await create(pilot,body);

  const requestId=body.requestId.toLowerCase();

  const c=await pool.connect();

  try{

   await c.query('BEGIN');

   const settings=(await c.query(
    `SELECT production_enabled,delivery_enabled
     FROM gg_gold_shop_settings
     WHERE id=1 FOR SHARE`
   )).rows[0];

   // GG_COMMERCIAL_V82
   if(
    settings?.production_enabled!==true ||
    settings?.delivery_enabled!==true
   ){
    fail('Comercio deshabilitado',503);
   }

   await c.query(
    'SELECT pg_advisory_xact_lock(hashtext($1))',
    [String(pilot.id)]
   );

   const existing=(await c.query(
    `SELECT id,account_id,product_id,selected_code,
     amount,currency,status,environment
     FROM gg_gold_shop_orders WHERE id=$1`,
    [requestId]
   )).rows[0];

   if(existing){

    if(
     String(existing.account_id)!==String(pilot.id) ||
     existing.environment!=='production' ||
     existing.product_id!==quote.productId ||
     existing.selected_code!==(quote.selectedCode??null) ||
     Number(existing.amount)!==quote.amount
    ){
     fail('Solicitud ya utilizada',409);
    }

    await c.query('COMMIT');

    return {
     orderId:existing.id,
     status:existing.status,
     amount:existing.amount,
     currency:'CLP',
     environment:'production',
     reused:true
    };
   }

   const reusable=(await c.query(
    `SELECT id,status,amount
     FROM gg_gold_shop_orders
     WHERE account_id=$1
     AND product_id=$2
     AND selected_code IS NOT DISTINCT FROM $3
     AND environment='production'
     AND status IN ('pending','created','review','approved')
     AND delivered_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
    [
     pilot.id,
     quote.productId,
     quote.selectedCode??null
    ]
   )).rows[0];

   if(reusable){

    await c.query('COMMIT');

    return {
     orderId:reusable.id,
     status:reusable.status,
     amount:reusable.amount,
     currency:'CLP',
     environment:'production',
     reused:true
    };
   }

   const count=(await c.query(
    `SELECT count(*)::int AS total
     FROM gg_gold_shop_orders
     WHERE account_id=$1
     AND environment='production'
     AND created_at>now()-interval '10 minutes'`,
    [pilot.id]
   )).rows[0].total;

   if(count>=5){
    fail('Limite temporal de solicitudes',429);
   }

   const row=(await c.query(
    `INSERT INTO gg_gold_shop_orders(
      id,account_id,product_id,selected_code,
      amount,currency,environment,
      external_reference,status
     )
     VALUES($1,$2,$3,$4,$5,'CLP','production',$6,'pending')
     RETURNING id,status,amount`,
    [
     requestId,
     pilot.id,
     quote.productId,
     quote.selectedCode??null,
     quote.amount,
     'GG-PROD-'+requestId
    ]
   )).rows[0];

   await c.query('COMMIT');

   return {
    orderId:row.id,
    status:row.status,
    amount:row.amount,
    currency:'CLP',
    environment:'production'
   };

  }catch(error){

   await c.query('ROLLBACK').catch(()=>{});
   throw error;

  }finally{

   c.release();
  }
 }

 async function status(pilot,id){

  if(!validUUID(id)){
   fail('Orden invalida');
  }

  const row=(await pool.query(
   `SELECT id,product_id,selected_code,
    amount,currency,status,environment,
    created_at,verified_at,delivered_at,checkout_url,provider_order_id
    FROM gg_gold_shop_orders
    WHERE id=$1 AND account_id=$2
    AND environment='production'`,
   [id,pilot.id]
  )).rows[0];

  if(!row)fail('Orden no encontrada',404);

  return publicOrder(row);
 }

 async function history(pilot){

  const rows=(await pool.query(
   `SELECT id,product_id,selected_code,
    amount,currency,status,environment,
    created_at,verified_at,delivered_at,checkout_url,provider_order_id
    FROM gg_gold_shop_orders
    WHERE account_id=$1
    AND environment='production'
    ORDER BY created_at DESC LIMIT 100`,
   [pilot.id]
  )).rows;

  return {
   environment:'production',
   paymentsEnabled:(await configuration(pilot)).paymentsEnabled,
   orders:rows.map(publicOrder)
  };
 }

 return {
  configuration,
  create,
  persist,
  status,
  history
 };
}

module.exports={createProduction,safeCheckout};
