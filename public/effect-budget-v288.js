'use strict';
(function(root){
 const LEVELS=[40,80,160],MAX=160;
 // The budget controls cosmetic particles only; no game objects or simulation are dropped.
 function create(){let tier=2,start=null,prev=null,frames=0,slow=0,fast=0;
  function reset(){tier=2;start=prev=null;frames=slow=fast=0;}
  function sample(t){if(!Number.isFinite(t))return;if(prev===null||t<=prev||t-prev>1000){reset();prev=start=t;return;}prev=t;frames++;const elapsed=t-start;if(elapsed<1000)return;if(elapsed>2500){reset();prev=start=t;return;}const fps=frames*1000/elapsed;start=t;frames=0;
   slow=fps<48?slow+1:0;fast=fps>=58?fast+1:0;
   if(slow>=2&&tier>0){tier--;slow=fast=0;}else if(fast>=6&&tier<2){tier++;slow=fast=0;}
  }
  function budget(){return LEVELS[tier];}return {reset,sample,budget};
 }
 const api={create,MAX};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ggEffectBudget288=api;
})(typeof globalThis!=='undefined'?globalThis:this);
