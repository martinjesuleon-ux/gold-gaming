
(()=>{
'use strict';

const definitions=[
 {code:'DOMINATOR',name:'GOLD DOMINATOR',color:'#FF4141',bonus:'+10% DAÑO'},
 {code:'IMMORTAL',name:'GOLD IMMORTAL',color:'#419DFF',bonus:'+10% ESCUDO'},
 {code:'ETERNAL',name:'GOLD ETERNAL',color:'#38EF7D',bonus:'+10% VIDA'}
];

const styles=document.createElement('style');

styles.textContent=`
#ggLegendsButton{
 position:fixed;
 right:18px;
 bottom:155px;
 z-index:900;
 background:linear-gradient(135deg,#241b08,#080b12);
 color:#ffda70;
 border:1px solid #c7a14a;
 border-radius:7px;
 padding:9px 14px;
 font:bold 12px Arial;
 letter-spacing:1px;
 cursor:pointer;
 box-shadow:0 0 12px #c7a14455;
}

#ggLegendsPanel{
 position:fixed;
 top:50%;
 left:50%;
 transform:translate(-50%,-50%);
 width:min(390px,90vw);
 background:linear-gradient(145deg,#121722,#080b11);
 color:white;
 border:1px solid #d4af37;
 border-radius:12px;
 padding:18px;
 box-shadow:0 0 35px #000b;
 z-index:9500;
 font-family:Arial,sans-serif;
}

#ggLegendsPanel[hidden]{display:none!important}

.ggLegendCard{
 border:1px solid var(--legend);
 border-radius:8px;
 background:#080b12;
 margin:12px 0;
 padding:14px;
 box-shadow:inset 0 0 16px #ffffff06;
}

.ggLegendName{
 font-weight:900;
 letter-spacing:1px;
 color:var(--legend);
 text-shadow:0 0 12px var(--legend);
 animation:ggLegendGlow 2s infinite alternate;
}

@keyframes ggLegendGlow{
 from{filter:brightness(.85)}
 to{filter:brightness(1.35)}
}

.ggLegendBonus{
 margin-top:8px;
 font-size:12px;
 color:#e5e5e5;
}

.ggLegendStatus{
 margin-top:6px;
 font-size:11px;
 color:#b5b5b5;
}

#ggLegendAnnouncement{
 position:fixed;
 top:16%;
 left:50%;
 transform:translateX(-50%);
 width:min(580px,90vw);
 z-index:9999;
 background:#080b12ed;
 border:1px solid #d4af37;
 border-radius:10px;
 padding:18px;
 text-align:center;
 color:#fff;
 font:bold 15px Arial;
 box-shadow:0 0 30px #d4af3755;
 pointer-events:none;
}
`;

document.head.appendChild(styles);

const button=document.createElement('button');
button.id='ggLegendsButton';
button.textContent='♛ GOLD LEGENDS';

const panel=document.createElement('section');
panel.id='ggLegendsPanel';
panel.hidden=true;

const heading=document.createElement('h2');
heading.textContent='♛ GOLD LEGENDS';
heading.style.color='#ffda70';
heading.style.margin='0 0 10px';

const close=document.createElement('button');
close.textContent='×';
close.style.cssText='float:right;background:none;color:white;border:0;font-size:24px;cursor:pointer';
close.onclick=()=>panel.hidden=true;

const description=document.createElement('p');
description.textContent='Títulos exclusivos de conquista. Derrota a su portador para obtenerlos.';
description.style.cssText='font-size:12px;color:#bbb;line-height:1.5';

const cards=document.createElement('div');

panel.append(close,heading,description,cards);
document.body.append(button,panel);

let personal=[];
let mapOwners=[];

function render(){
 cards.replaceChildren();

 for(const def of definitions){
   const card=document.createElement('div');
   card.className='ggLegendCard';
   card.style.setProperty('--legend',def.color);

   const name=document.createElement('div');
   name.className='ggLegendName';
   name.textContent='♛ '+def.name;

   const bonus=document.createElement('div');
   bonus.className='ggLegendBonus';
   bonus.textContent=def.bonus;

   const status=document.createElement('div');
   status.className='ggLegendStatus';

   const owned=personal.some(t=>t.code===def.code)
       || mapOwners.some(p=>
         p.id===window.ggLegendsSocketV21?.id &&
         p.titles.some(t=>t.code===def.code)
       );
   const carrier=mapOwners.find(
     p=>p.titles.some(t=>t.code===def.code)
   );

   status.textContent=owned
      ? 'TÍTULO ACTIVO — ERES EL PORTADOR'
      : carrier
        ? 'Portador en este mapa: '+carrier.name
        : 'Portador no visible en este mapa';

   if(owned)status.style.color=def.color;

   card.append(name,bonus,status);
   cards.append(card);
 }
}

button.onclick=()=>{
 panel.hidden=!panel.hidden;
 render();
};

let announcementTimer;

function announce(data){
 const def=definitions.find(t=>t.code===data.code);
 if(!def)return;

 let box=document.getElementById('ggLegendAnnouncement');

 if(!box){
   box=document.createElement('div');
   box.id='ggLegendAnnouncement';
   document.body.appendChild(box);
 }

 box.replaceChildren();

 const title=document.createElement('div');
 title.textContent='♛ '+def.name+' CONQUISTADO';
 title.style.cssText='font-size:19px;margin-bottom:10px';
 title.style.color=def.color;
 title.style.textShadow='0 0 12px '+def.color;

 const detail=document.createElement('div');
 detail.textContent=data.winner+' ha derrotado a '+data.loser;

 const bonus=document.createElement('div');
 bonus.textContent='Nuevo portador | '+def.bonus;
 bonus.style.cssText='margin-top:10px;color:#ffda70;font-size:12px';

 box.append(title,detail,bonus);

 clearTimeout(announcementTimer);
 announcementTimer=setTimeout(()=>box.remove(),8000);
}

window.GoldLegendsV20={
 bind(socket){
   if(!socket || socket.__goldLegendsV20)return;

   socket.__goldLegendsV20=true;

   socket.on('goldLegends:personal',titles=>{
     personal=Array.isArray(titles)?titles:[];
     render();
   });

   socket.on('goldLegends:map',owners=>{
     mapOwners=Array.isArray(owners)?owners:[];
     if(!panel.hidden)render();
   });

   socket.on('goldLegends:conquest',announce);

   socket.on('v14:map',()=>{
     mapOwners=[];
     render();
   });

   socket.on('disconnect',()=>{
     personal=[];
     mapOwners=[];
     render();
   });
 },

 titlesFor(id){
   
        if(String(id)===String(window.ggLegendsSocketV21?.id))
          return personal;

        return mapOwners.find(
          p=>String(p.id)===String(id)
        )?.titles||[];
        
 },

 draw(ctx,id,x,y){
   const titles=this.titlesFor(id);

   if(!titles.length)return;

   ctx.save();
   ctx.textAlign='center';
   ctx.font='800 11px Arial';
   ctx.globalAlpha=1;

   titles.forEach((t,i)=>{
     ctx.shadowColor=t.color;
     ctx.shadowBlur=3+Math.sin(performance.now()/350);
     ctx.strokeStyle='#080808';
     ctx.lineWidth=2;
     ctx.fillStyle=t.color;

     const text=t.name;
     const yy=y-i*15;

     ctx.strokeText(text,x,yy);
     ctx.fillText(text,x,yy);
   });

   ctx.restore();
 }
};


window.GoldLegendsV20.bind(window.ggLegendsSocketV21);

render();

})();

