'use strict';

function createHistory(pool){

 async function history(pilot){

  const result=await pool.query(
   `SELECT
    o.id,
    o.product_id,
    o.selected_code,
    o.amount,
    o.currency,
    o.status,
    o.environment,
    o.created_at,
    o.verified_at,
    o.delivered_at,
    CASE
     WHEN o.environment='test'
      AND o.status='created'
      AND o.delivered_at IS NULL
     THEN o.checkout_url
     ELSE NULL
    END AS checkout_url,
    CASE
     WHEN o.environment='test'
      AND t.order_id IS NOT NULL
      THEN 'simulated'
     WHEN o.environment='production'
      AND d.order_id IS NOT NULL
      AND o.delivered_at IS NOT NULL
      THEN 'delivered'
     ELSE 'pending'
    END AS delivery_status
   FROM gg_gold_shop_orders o
   LEFT JOIN gg_gold_shop_test_deliveries t
    ON t.order_id=o.id
   LEFT JOIN gg_gold_shop_deliveries d
    ON d.order_id=o.id
   WHERE o.account_id=$1
   ORDER BY o.created_at DESC
   LIMIT 100`,
   [pilot.id]
  );

  return {
   orders:result.rows,
   paymentsEnabled:false
  };

 }

 return {history};

}

module.exports={createHistory};
