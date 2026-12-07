'use strict';
(function(root){
 const theme=root.ggVisualTheme;
 if(!theme||typeof theme.set!=='function'||typeof theme.current!=='function')return;
 const key='gg.visual.theme.pvp.rc8471';
 let saved=null;try{saved=root.localStorage.getItem(key);}catch{}
 const selected=saved==='gold'?'gold':'classic';
 // Executed immediately after visual-theme-v166.js, before all renderers.
 theme.set(selected);
 try{root.localStorage.setItem(key,theme.current());}catch{}
 root.addEventListener('gg:visualTheme',()=>{try{root.localStorage.setItem(key,theme.current());}catch{}});
 root.ggPvpRetro8471={current:()=>theme.current(),default:'classic'};
})(window);
