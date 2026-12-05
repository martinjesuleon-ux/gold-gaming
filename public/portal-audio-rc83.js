'use strict';
(function(root){
 let context=null,last=-Infinity,muted=false;
 try{muted=root.localStorage?.getItem('gg.rc83.portalMute')==='1';}catch{}
 function unlock(){if(muted)return;try{const C=root.AudioContext||root.webkitAudioContext;if(!C)return;if(!context||context.state==='closed')context=new C();if(context.state==='suspended')context.resume()?.catch(()=>{});}catch{}}
 function play(){
  if(muted||!context||context.state!=='running')return false;
  const t=context.currentTime;if(t-last<0.3)return false;
  try{
   const gain=context.createGain(),low=context.createOscillator(),high=context.createOscillator();
   gain.gain.setValueAtTime(0.0001,t);gain.gain.exponentialRampToValueAtTime(0.065,t+0.09);gain.gain.exponentialRampToValueAtTime(0.0001,t+0.82);gain.connect(context.destination);
   low.type='sine';low.frequency.setValueAtTime(110,t);low.frequency.exponentialRampToValueAtTime(420,t+0.28);low.frequency.exponentialRampToValueAtTime(80,t+0.82);
   high.type='triangle';high.frequency.setValueAtTime(440,t);high.frequency.exponentialRampToValueAtTime(760,t+0.24);high.frequency.exponentialRampToValueAtTime(180,t+0.82);
   low.connect(gain);high.connect(gain);low.onended=()=>low.disconnect();high.onended=()=>{high.disconnect();gain.disconnect();};
   low.start(t);high.start(t);low.stop(t+0.83);high.stop(t+0.83);last=t;return true;
  }catch{return false;}
 }
 function setMuted(value){muted=!!value;try{root.localStorage?.setItem('gg.rc83.portalMute',muted?'1':'0');}catch{}if(!muted)unlock();}
 root.addEventListener?.('pointerdown',unlock,{passive:true});root.addEventListener?.('keydown',unlock);
 root.ggPortalAudio83={play,setMuted,muted:()=>muted};
})(window);
