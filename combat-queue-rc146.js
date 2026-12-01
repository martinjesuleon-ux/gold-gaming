'use strict';
// One bounded FIFO per pilot. Never retry a dispatched resource transaction.
function createCombatQueue({valid,busy,clock=Date.now,schedule=setTimeout,waitMs=2500,max=6}){
 const states=new WeakMap();
 function has(p){return !!p&&states.has(p);}
 function enqueue(p,key,ack,run,targeted=false){
  if(!p)return ack({ok:false,error:'Piloto no disponible'});
  let s=states.get(p);
  if(!s){s={items:[],active:null,timer:false};states.set(p,s);}
  if(s.active?.key===key||s.items.some(x=>x.key===key))return ack({ok:false,error:'Acción ya solicitada'});
  if(s.items.length+(s.active?1:0)>=max)return ack({ok:false,error:'Demasiadas acciones pendientes'});
  s.items.push({key,ack,run,zone:p.zone,target:p.target,targeted,expires:clock()+waitMs});
  pump();
  function later(delay){if(s.timer)return;s.timer=true;schedule(()=>{s.timer=false;pump();},delay);}
  function pump(){
   if(s.active)return;
   while(s.items.length){
    const x=s.items[0];
    if(!valid(p)||p.zone!==x.zone||(x.targeted&&p.target!==x.target)){
     s.items.shift();x.ack({ok:false,error:'Acción cancelada: cambió el estado o el objetivo'});continue;
    }
    if(clock()>=x.expires){s.items.shift();x.ack({ok:false,error:'Acción ocupada; vuelve a intentarlo'});continue;}
    if(busy(p)){later(20);return;}
    s.items.shift();s.active=x;
    let done=false;
    const finish=r=>{if(done)return;done=true;try{x.ack(r);}finally{s.active=null;later(0);}};
    try{x.run(finish);}catch{finish({ok:false,error:'No se pudo iniciar la acción'});}
    return;
   }
   if(states.get(p)===s)states.delete(p);
  }
 }
 return {enqueue,has};
}
module.exports={createCombatQueue};
