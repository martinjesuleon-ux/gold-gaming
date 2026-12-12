'use strict';

const PACK=Object.freeze({
 id:'starter-pack',
 name:'GOLD STARTER PACK',
 amount:10000,
 currency:'CLP',
 server:'GOLD',
 minimumLevel:1,
 maximumPurchases:1,
 paymentsEnabled:false,
 equipment:[
  {name:'Leonov',quantity:1},
  {name:'LF-3',quantity:6},
  {name:'SG3N-B02',quantity:6},
  {name:'G3N-7900',quantity:6},
  {name:'HST-2',quantity:1},
  {name:'Robot de reparacion 4',quantity:1}
 ],
 resources:[
  {name:'Ficheros',quantity:100},
  {name:'Seprom',quantity:10000},
  {name:'Promerium',quantity:5000},
  {name:'Xenomita',quantity:500},
  {name:'Energias extra',quantity:500}
 ],
 ammunition:[
  {name:'MCB-25',quantity:50000},
  {name:'MCB-50',quantity:25000},
  {name:'UCB-100',quantity:10000},
  {name:'RSB-75',quantity:5000},
  {name:'PLT-3030',quantity:2000},
  {name:'PLT-2021',quantity:1000},
  {name:'UBR-100',quantity:500}
 ]
});

module.exports=PACK;
