'use strict';

const {premiumPrice}=require('./boosters-v112');

function calculate(total,premium,discount,currency){

 if(!Number.isSafeInteger(total)||total<0){
  throw Error('Precio invalido');
 }

 if(!['uridium','uri'].includes(
  String(currency).toLowerCase()
 )){
  return premiumPrice(total,premium);
 }

 const percentage=(premium?5:0)+(discount?25:0);

 return Number(
  (BigInt(total)*BigInt(100-percentage)+99n)/100n
 );

}

async function discountRead(c,id,now=Date.now()){

 const result=await c.query(
  `SELECT 1
   FROM gg_gold_shop_benefits
   WHERE account_id=$1
   AND code='GOLD-DISCOUNT25'
   AND percentage=25
   AND until_ms>$2`,
  [id,now]
 );

 return result.rowCount>0;

}

async function shopPrice(c,id,total,premium,currency){

 const eligible=['uridium','uri'].includes(
  String(currency).toLowerCase()
 );

 const discount=eligible
  ?await discountRead(c,id)
  :false;

 return calculate(total,premium,discount,currency);

}

module.exports={
 calculate,
 discountRead,
 shopPrice
};
