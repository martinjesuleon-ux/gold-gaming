'use strict';

const catalog=require('./data/catalog-v13.json');

const PRODUCTS=Object.freeze({
 premium30:{amount:10990,days:30,code:'PREMIUM'},
 double7:{amount:6990,days:7,code:'NBX-B01'},
 discount7:{amount:6990,days:7},
 enforcer20:{amount:19990,code:'Enforcer 2.0'},
 bastion20:{amount:19990,code:'Bastion 2.0'},
 exalted20:{amount:19990,code:'Exalted 2.0'},
 'champion-choice':{amount:19990,choice:true},
 'champion20-choice':{amount:19990,choice:true},
 'starter-pack':{amount:10000,code:null}
});

const designs=catalog.designs.filter(
 x=>x.ship==='goliath'&&x.price===null
);

const champions=designs.filter(
 x=>/^Champion(?:-[a-z-]+)?(?: 2\.0)?$/.test(x.id)
);

const normal=champions.filter(x=>!x.id.endsWith(' 2.0'));
const advanced=champions.filter(x=>x.id.endsWith(' 2.0'));

function fail(message,status=400){
 return Object.assign(Error(message),{status});
}

function validate(productId,selectedCode){

 if(typeof productId!=='string'||
    !Object.hasOwn(PRODUCTS,productId)){
  throw fail('Producto invalido');
 }

 const product=PRODUCTS[productId];

 let code=product.code||null;

 if(product.choice){
  const models=productId==='champion-choice'
   ?normal:advanced;

  const model=models.find(x=>x.id===selectedCode);

  if(!model)throw fail('Selecciona un modelo valido');

  code=model.id;

 }else if(selectedCode!=null&&selectedCode!==''){
  throw fail('Seleccion no permitida');
 }

 return {
  productId,
  selectedCode:code,
  amount:product.amount,
  currency:'CLP',
  days:product.days||null,
  available:false,
  environment:'test'
 };
}

function status(){
 return {
  environment:'test',
  paymentsEnabled:false,
  deliveryEnabled:false,
  products:Object.entries(PRODUCTS).map(
   ([id,p])=>({id,amount:p.amount,currency:'CLP'})
  ),
  models:{
   'champion-choice':normal.map(
    x=>({id:x.id,name:x.name||x.id})
   ),
   'champion20-choice':advanced.map(
    x=>({id:x.id,name:x.name||x.id})
   )
  }
 };
}

module.exports={validate,status};
