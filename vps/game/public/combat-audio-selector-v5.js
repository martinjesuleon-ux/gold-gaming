
(function(root){
 const gold=root.ggCombatAudio;
 const retro=root.ggRetroCombatAudio;
 if(!gold||!retro)return;

 root.ggCombatAudio=new Proxy({},{
  get(target,key){
   const controller=root.ggVisualTheme?.current()==='classic'
    ?retro:gold;
   const owner=key in controller?controller:gold;
   const value=owner[key];
   return typeof value==='function'?value.bind(owner):value;
  }
 });
 console.info('[GOLD RETRO] Selector de audio instalado');
})(window);
