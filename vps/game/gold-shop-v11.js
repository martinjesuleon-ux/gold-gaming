'use strict';

const {randomUUID}=require('node:crypto');
const catalog=require('./gold-shop-v5');

function fail(message,status=400){
 throw Object.assign(Error(message),{status});
}

function createShop(pool){

 async function create(pilot,body){

  if(String(pilot.gold_number)!=='0'){
   fail('Compras de prueba reservadas al administrador',403);
  }

  const productId=body?.productId;
  const selectedCode=body?.selectedCode;
  const requestId=body?.requestId;

  if(typeof requestId!=='string'||
   !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(requestId)){
   fail('Solicitud invalida');
  }

  // GG_DISCOUNT_TEST_V23

  const quote=catalog.validate(productId,selectedCode);

  if(quote.environment!=='test'){
   fail('Entorno no autorizado',403);
  }

  const c=await pool.connect();

  try{

   await c.query('BEGIN');

   await c.query(
    'SELECT pg_advisory_xact_lock(hashtext($1))',
    [String(pilot.id)]
   );

   const existing=(await c.query(
    `SELECT id,account_id,product_id,
     selected_code,amount,status,environment
     FROM gg_gold_shop_orders
     WHERE id=$1`,
    [requestId]
   )).rows[0];

   if(existing){

    if(existing.environment!=='test'||
       existing.account_id!==pilot.id||
       existing.product_id!==quote.productId||
       existing.selected_code!==(quote.selectedCode??null)){
     fail('Solicitud ya utilizada',409);
    }

    await c.query('COMMIT');

    return {
     orderId:existing.id,
     status:existing.status,
     amount:existing.amount,
     currency:'CLP',
     environment:'test'
    };
   }

    // GG_GOLD_SHOP_REUSE_V23

    const reusable=(await c.query(
     `SELECT id,status,amount,currency,environment
      FROM gg_gold_shop_orders
      WHERE account_id=$1
      AND product_id=$2
      AND selected_code IS NOT DISTINCT FROM $3
      AND environment='test'
      AND status IN ('pending','created')
      AND delivered_at IS NULL
      ORDER BY created_at DESC
      LIMIT 1`,
     [pilot.id,quote.productId,quote.selectedCode??null]
    )).rows[0];

    if(reusable){

     await c.query('COMMIT');

     return {
      orderId:reusable.id,
      status:reusable.status,
      amount:reusable.amount,
      currency:reusable.currency,
      environment:reusable.environment,
      reused:true
     };

    }

   const count=(await c.query(
    `SELECT count(*)::int AS total
     FROM gg_gold_shop_orders
     WHERE account_id=$1
     AND environment='test'
     AND created_at>now()-interval '10 minutes'`,
    [pilot.id]
   )).rows[0].total;

   if(count>=5){
    fail('Limite temporal de solicitudes',429);
   }

   const row=(await c.query(
    `INSERT INTO gg_gold_shop_orders
     (id,account_id,product_id,selected_code,
      amount,currency,environment,
      external_reference,status)
     VALUES($1,$2,$3,$4,$5,'CLP',
      'test',$6,'pending')
     RETURNING id,status,amount`,
    [
     requestId,
     pilot.id,
     quote.productId,
     quote.selectedCode??null,
     quote.amount,
     'GG-TEST-'+requestId
    ]
   )).rows[0];

   await c.query('COMMIT');

   return {
    orderId:row.id,
    status:row.status,
    amount:row.amount,
    currency:'CLP',
    environment:'test'
   };

  }catch(error){
   await c.query('ROLLBACK').catch(()=>{});
   throw error;
  }finally{
   c.release();
  }
 }

 async function status(pilot,id){

  if(typeof id!=='string'||
     !/^[a-f0-9-]{36}$/i.test(id)){
   fail('Orden invalida');
  }

  const row=(await pool.query(
   `SELECT id,product_id,selected_code,
    amount,currency,status,environment,
    checkout_url,
    created_at,verified_at,delivered_at
    FROM gg_gold_shop_orders
    WHERE id=$1 AND account_id=$2
    AND environment='test'`,
   [id,pilot.id]
  )).rows[0];

  if(!row)fail('Orden no encontrada',404);

  return row;
 }

 return {create,status};
}

module.exports={createShop};
