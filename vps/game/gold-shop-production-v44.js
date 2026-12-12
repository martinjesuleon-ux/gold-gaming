'use strict';

const catalog=require('./gold-shop-v5');

function fail(message,status=400){
 throw Object.assign(Error(message),{status});
}

function validUUID(value){
 return typeof value==='string' &&
 /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
}

function createProduction(pool){

 async function configuration(pilot){

  const row=(await pool.query(
   `SELECT production_enabled,delivery_enabled
    FROM gg_gold_shop_settings WHERE id=1`
  )).rows[0];

  return {
   environment:'production',
   paymentsEnabled:false,
   deliveryEnabled:false,
   databasePaymentsEnabled:row?.production_enabled===true,
   databaseDeliveryEnabled:row?.delivery_enabled===true,
   administrator:String(pilot.gold_number)==='0',
   currency:'CLP',
   catalog:catalog.status()
  };
 }

 async function create(pilot,body){

  if(String(pilot.gold_number)!=='0'){
   fail('Prueba comercial reservada al administrador',403);
  }

  if(!validUUID(body?.requestId)){
   fail('Solicitud invalida');
  }

  const quote=catalog.validate(
   body?.productId,
   body?.selectedCode
  );

  // Bloqueo deliberado de V44.
  // No se insertan ordenes comerciales.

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

 async function status(pilot,id){

  if(!validUUID(id)){
   fail('Orden invalida');
  }

  const row=(await pool.query(
   `SELECT id,product_id,selected_code,
    amount,currency,status,environment,
    created_at,verified_at,delivered_at
    FROM gg_gold_shop_orders
    WHERE id=$1 AND account_id=$2
    AND environment='production'`,
   [id,pilot.id]
  )).rows[0];

  if(!row){
   fail('Orden no encontrada',404);
  }

  return row;
 }

 return {configuration,create,status};
}

module.exports={createProduction};
