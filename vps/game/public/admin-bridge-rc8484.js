'use strict';
(function(){
 const params=new URLSearchParams(location.search),embedded=params.get('embedded')==='1'&&parent!==window;
 const target=params.get('server')==='pvp'?'pvp':'gold',nativeFetch=window.fetch.bind(window);
 let writes=0;
 const send=(kind,data={})=>{if(embedded)parent.postMessage({kind,...data},location.origin);};
 window.fetch=async function(input,init){
  let url;try{url=new URL(input instanceof Request?input.url:String(input),location.href);}catch{return nativeFetch(input,init);}
  if(url.origin!==location.origin||!url.pathname.startsWith('/api/admin/'))return nativeFetch(input,init);
  const path=url.pathname,method=String(init?.method||(input instanceof Request?input.method:'GET')).toUpperCase();
  const headers=new Headers(init?.headers||(input instanceof Request?input.headers:undefined));
  const auth=headers.get('Authorization');
  if(target==='pvp')url.pathname='/api/admin-pvp/'+path.slice('/api/admin/'.length);
  const mutate=method!=='GET'&&method!=='HEAD';if(mutate){writes++;send('gg-admin-busy',{count:writes});}
  try{
   const response=await nativeFetch(input instanceof Request?new Request(url,input):url.href,init);
   if(response.ok&&method==='GET'&&path==='/api/admin/players'&&auth?.startsWith('Bearer '))send('gg-admin-auth',{password:auth.slice(7)});
   if(response.status===401)send('gg-admin-logout');else if(!response.ok&&method==='GET'&&path==='/api/admin/players')send('gg-admin-failed');
   return response;
  }catch(error){if(method==='GET'&&path==='/api/admin/players')send('gg-admin-failed');throw error;}finally{if(mutate){writes=Math.max(0,writes-1);send('gg-admin-busy',{count:writes});}}
 };
 if(!embedded)return;
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==parent||event.data?.kind!=='gg-admin-login'||typeof event.data.password!=='string')return;
  const input=document.getElementById('password'),form=document.getElementById('login');
  if(input&&form&&document.getElementById('loginCard')?.hidden!==true){input.value=event.data.password;form.requestSubmit();}
 });
 function start(){
  const main=document.querySelector('main.admin-wrap')||document.querySelector('main');
  if(main){
   for(const el of main.children){if(el.matches('.eyebrow,h1')||el===main.querySelector(':scope > p.muted'))el.hidden=true;}
   main.style.paddingTop='0';main.style.marginTop='0';
  }
  document.getElementById('logout')?.addEventListener('click',()=>send('gg-admin-logout'),true);
  let last=0;
  const resize=()=>{const height=Math.max(420,Math.ceil((main?.getBoundingClientRect().bottom||document.body.getBoundingClientRect().bottom)+24));if(height!==last){last=height;send('gg-admin-resize',{height});}};
  if(window.ResizeObserver){const observer=new ResizeObserver(resize);observer.observe(main||document.body);}
  window.addEventListener('resize',resize);resize();send('gg-admin-ready');
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();