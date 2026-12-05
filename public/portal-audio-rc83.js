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
 const shotProfiles={'LCB-10':[460,190,.09],'MCB-25':[520,210,.10],'MCB-50':[630,260,.11],'UCB-100':[840,340,.12],'RSB-75':[920,230,.14],'SAB-50':[340,680,.13]};
 let lastShot=-Infinity,voices=0;
 function shot(event,distance=0){
  if(muted||!context||context.state!=='running'||!event||!Number.isFinite(distance)||distance<0||distance>1400||voices>=6||root.document?.hidden)return false;
  const t=context.currentTime;if(t-lastShot<.055)return false;
  const rocket=event.kind==='rocket',profile=rocket?[145,55,.22]:event.kind==='player'?(Object.hasOwn(shotProfiles,event.ammo)?shotProfiles[event.ammo]:[420,160,.1]):[250,110,.08];
  const [start,end,duration]=profile,volume=.032*Math.max(.08,1-distance/1500);
  let oscillator,gain,counted=false;
  try{
   oscillator=context.createOscillator();gain=context.createGain();oscillator.type=rocket?'triangle':'sine';
   oscillator.frequency.setValueAtTime(start,t);oscillator.frequency.exponentialRampToValueAtTime(end,t+duration);
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   oscillator.connect(gain);gain.connect(context.destination);
   oscillator.onended=()=>{if(counted){voices=Math.max(0,voices-1);counted=false;}oscillator.disconnect();gain.disconnect();};
   voices++;counted=true;oscillator.start(t);oscillator.stop(t+duration+.01);lastShot=t;return true;
  }catch{if(counted){voices=Math.max(0,voices-1);counted=false;}try{oscillator?.disconnect();gain?.disconnect();}catch{}return false;}
 }
 function setMuted(value){muted=!!value;try{root.localStorage?.setItem('gg.rc83.portalMute',muted?'1':'0');}catch{}if(!muted)unlock();}
 root.addEventListener?.('pointerdown',unlock,{passive:true});root.addEventListener?.('keydown',unlock);
 root.ggPortalAudio83={play,shot,setMuted,muted:()=>muted};
})(window);
