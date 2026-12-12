'use strict';
// Original vector artwork, cached once per palette and device pixel ratio.
(function(root){
 const cache=new Map(),formationCache=new Map();
 function path(c,points,fill,stroke,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
 function gradient(c,y,stops){const g=c.createLinearGradient(0,-y,0,y);for(const [offset,color] of stops)g.addColorStop(offset,color);return g;}
 function engine(c,x,y,color){const g=c.createRadialGradient(x,y,0,x,y,15);g.addColorStop(0,'#ffffff');g.addColorStop(.18,color);g.addColorStop(.5,color+'66');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(x-15,y-15,30,30);}
 function vessel(c,kind,color){
  const armor=gradient(c,30,[[0,'#a8b5c8'],[.19,'#364453'],[.46,'#111926'],[.51,'#526474'],[.76,'#1e2936'],[1,'#080d17']]);
  const inset=gradient(c,20,[[0,color],[.4,'#172737'],[.68,'#0b111a'],[1,color]]);
  if(kind==='scout'){
   for(const side of [-1,1]){path(c,[[20,5*side],[-4,10*side],[-21,30*side],[-27,24*side],[-13,8*side],[-24,5*side]],armor,'#6e8193');path(c,[[11,7*side],[-8,12*side],[-22,26*side],[-18,16*side],[-9,5*side]],inset,color,.65);path(c,[[-19,12*side],[-27,18*side],[-31,14*side],[-26,9*side]],'#26333c','#91a1ae');engine(c,-28,13*side,color);}
   path(c,[[36,0],[13,-7],[-8,-10],[-22,-5],[-26,0],[-22,5],[-8,10],[13,7]],armor,'#a1b1bc');path(c,[[30,0],[9,-4],[-8,-5],[-3,0],[-8,5],[9,4]],inset,color,.8);path(c,[[14,0],[1,-3],[-4,0],[1,3]],'#d8fff6',color,.6);
  }else if(kind==='tank'){
   for(const side of [-1,1]){path(c,[[26,7*side],[16,19*side],[-5,28*side],[-24,20*side],[-25,10*side],[-8,8*side]],armor,'#8293a4');path(c,[[20,10*side],[9,19*side],[-9,23*side],[-15,15*side],[0,10*side]],inset,color,.7);engine(c,-24,16*side,color);}
   path(c,[[33,0],[19,-10],[-12,-13],[-26,-7],[-27,0],[-26,7],[-12,13],[19,10]],armor,'#a3b0b9');path(c,[[23,0],[7,-6],[-12,-5],[-7,0],[-12,5],[7,6]],inset,color);path(c,[[13,0],[2,-3],[-3,0],[2,3]],'#e6faff');
  }else{
   for(const side of [-1,1]){path(c,[[22,5*side],[10,17*side],[-3,29*side],[-19,25*side],[-25,16*side],[-12,5*side]],armor,color);path(c,[[11,12*side],[-3,23*side],[-17,20*side],[-12,12*side]],inset,color,.8);path(c,[[1,19*side],[-10,30*side],[-21,24*side]],'#101b2d',color,.8);engine(c,-22,19*side,color);}
   path(c,[[29,0],[17,-10],[-6,-13],[-20,-8],[-15,0],[-20,8],[-6,13],[17,10]],armor,color);path(c,[[22,0],[4,-8],[-9,0],[4,8]],inset,color);path(c,[[12,0],[2,-4],[-3,0],[2,4]],'#e7f5ff',color,.6);
  }
 }
 const droneHulls=Object.freeze({
 flax:[[9,0],[3,-5],[-6,-5],[-10,0],[-6,5],[3,5]],
 iris:[[11,0],[3,-7],[-7,-8],[-10,-3],[-5,0],[-10,3],[-7,8],[3,7]],
 apis:[[12,0],[4,-5],[0,-10],[-9,-8],[-12,-3],[-6,0],[-12,3],[-9,8],[0,10],[4,5]],
 zeus:[[13,0],[7,-6],[-2,-11],[-10,-10],[-13,-5],[-8,0],[-13,5],[-10,10],[-2,11],[7,6]]
 });
 function droneKind(code,rank=6){const kind=Object.hasOwn(droneHulls,code)?'drone-'+code:'drone';return root.ggVisualTheme?.current()==='classic'||kind==='drone-iris'?kind+':'+Math.max(1,Math.min(6,Math.floor(Number(rank)||1))):kind;}
 // RC189: spherical Iris, recessed optical assembly and separate crescent armor.
 function iris189(c,color,rank=6){
  const tier=rank<=2?0:rank<=4?1:2,normal=color==='#aab4bd',energy=normal?['#f6b6a5','#ffe5aa','#e9e18a'][tier]:color,shell=normal?['#929da7','#344c61','#a27b45'][tier]:color;
  const grad=(x,y,r,stops)=>{const g=c.createRadialGradient(x,y,.3,0,0,r);for(const [p,v] of stops)g.addColorStop(p,v);return g;};
  const disk=(x,y,rx,ry,fill,stroke,w=.5)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}};
  const band=(start,end,outer,inner,fill,stroke)=>{c.beginPath();c.ellipse(-.8,0,outer,outer*.88,0,start,end);c.ellipse(-.8,0,inner,inner*.88,0,end,start,true);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=.6;c.stroke();};
  c.save();try{
   const wing=c.createLinearGradient(-12,-11,11,11);wing.addColorStop(0,'#c1c9cf');wing.addColorStop(.18,shell);wing.addColorStop(.52,'#26313c');wing.addColorStop(.78,shell);wing.addColorStop(1,'#0c131c');
   band(-2.95,-1.02,13.4,10.5,wing,'#161c25');
   disk(-1,0,9.3,9.1,grad(-4,-4,11,[[0,'#d2d9dc'],[.22,'#83949e'],[.5,'#36434d'],[.76,'#18202a'],[1,'#0d141d']]),'#121921');
   c.save();c.beginPath();c.ellipse(-1,0,9,8.8,0,0,Math.PI*2);c.clip();
   for(let i=0;i<3;i++){const x=-5+i*3;c.beginPath();c.ellipse(x,-.4,3.5,9,0,-Math.PI/2,Math.PI/2);c.strokeStyle='#19252e';c.lineWidth=.7;c.stroke();}
   c.beginPath();c.moveTo(-8,-4);c.quadraticCurveTo(-3,-7,4,-5);c.strokeStyle=shell;c.lineWidth=1.1;c.stroke();
   if(tier>0){c.beginPath();c.moveTo(-6,-6);c.quadraticCurveTo(-2,-8,2,-7);c.strokeStyle='#a3f1ef';c.lineWidth=.8;c.stroke();}
   if(tier===2){c.beginPath();c.moveTo(-7,-3.5);c.quadraticCurveTo(-2,-6,3,-4.8);c.strokeStyle='#71d9dc';c.lineWidth=.7;c.stroke();}
   c.restore();
   band(1.02,2.95,13.4,10.5,wing,'#161c25');
   for(const side of [-1,1])for(let i=0;i<4;i++){const a=side*(1.2+i*.45);c.beginPath();c.moveTo(-.8+Math.cos(a)*10.8,Math.sin(a)*9.5);c.lineTo(-.8+Math.cos(a)*13.1,Math.sin(a)*11.5);c.strokeStyle='#18212a';c.lineWidth=.6;c.stroke();}
   if(tier>0){path(c,[[-5,-9],[-7,-13],[-5,-13],[-2,-9]],shell,'#162430',.6);path(c,[[-5,9],[-7,12],[-4,12],[-2,9]],shell,'#162430',.6);}
   disk(5.1,0,5.7,6.4,grad(3,-2,8,[[0,'#a3adb2'],[.42,'#53535a'],[.75,'#252831'],[1,'#121923']]),'#151c24',.7);
   disk(6.2,0,3.9,4.5,'#0c141d','#a3a3a0',.6);
   disk(6.5,0,2.9,3.5,'#24323a',energy,tier===2?1.1:.55);
   disk(6.8,0,1.9,2.4,grad(6.2,-.6,10,[[0,'#ffffff'],[.1,energy],[.4,'#49565d'],[1,'#141d26']]),energy,.3);
   if(tier===2){c.beginPath();c.ellipse(6.5,0,4.5,5.1,0,0,Math.PI*2);c.strokeStyle=energy;c.globalAlpha*=.4;c.lineWidth=.65;c.stroke();}
  }finally{c.restore();}
 }
 function drone(c,color,kind){
  const code=kind.slice(6),hull=droneHulls[code]||droneHulls.iris;
  const metal=gradient(c,11,[[0,'#c1ccd5'],[.25,'#506477'],[.55,'#18232f'],[1,'#627282']]);
  const core=gradient(c,5,[[0,color],[.5,'#243745'],[1,color]]);
  engine(c,-8,0,color);path(c,hull,metal,color,.8);
  for(const side of [-1,1]){
   const y=(code==='zeus'||code==='apis'?8:5)*side;
   path(c,[[3,2*side],[-2,y],[-7,y*.8],[-5,2*side]],'#263846',color,.6);
   if(code==='zeus'||code==='apis')path(c,[[-1,y],[-6,y],[-5,y*.65]],color);
  }
  path(c,[[7,0],[0,-3],[-5,0],[0,3]],core,color,.6);
  path(c,[[5,0],[0,-1.5],[-2,0],[0,1.5]],color);
 }
 function pet(c,color){
  const metal=gradient(c,13,[[0,'#a8c0d1'],[.28,'#486579'],[.56,'#122232'],[1,'#627b8e']]);
  for(const side of [-1,1]){
   engine(c,-10,7*side,color);
   path(c,[[13,4*side],[2,13*side],[-9,13*side],[-17,7*side],[-7,3*side]],metal,'#82a2b4',.8);
   path(c,[[8,6*side],[1,10*side],[-9,10*side],[-12,7*side]],'#1a384a',color,.65);
   path(c,[[-10,5*side],[-6,5*side],[-6,9*side],[-10,9*side]],color);
  }
  path(c,[[21,0],[8,-7],[-8,-6],[-15,-3],[-15,3],[-8,6],[8,7]],metal,'#b3cad9',.9);
  path(c,[[15,0],[4,-4],[-5,-3],[-9,0],[-5,3],[4,4]],'#16374d',color,.7);
  path(c,[[9,0],[2,-2.5],[-3,0],[2,2.5]],'#f7ce70','#fff2ba',.5);
 }
 function npcStyle(name,type){
  const raw=String(name||'').toLowerCase().trim(),tier=/^uber[- ]/.test(raw)?'uber':/^emperor[- ]/.test(raw)?'emperor':/^boss\b/.test(raw)||type==='boss'?'boss':'normal';
  const n=raw.replace(/^(boss|uber|emperor)[- ]+/,'');
  // StreuneR (capital final R) is a separate NPC in the catalog; leave it and all elites unchanged.
  if(String(name||'').trim()==='Streuner'&&tier==='normal')return {kind:'streuner-original',color:'#b94c3e',tier};
  if(root.ggVisualTheme?.current()==='classic'&&root.ggClassicArt?.alien&&(n==='lordakia'||n==='saimon')){
   const suffix=tier==='normal'?'':'-'+tier;
   const color=tier==='uber'?'#b77bff':tier==='emperor'?'#ffd077':tier==='boss'?'#70a7ff':n==='lordakia'?'#447e8d':'#77899d';
   return {kind:'classic-'+n+suffix,color,tier};
  }
  const classicSpecies=Object.hasOwn({kristallin:1,kristallon:1,mordon:1,devolarium:1,cubikon:1},n);
  if(root.ggVisualTheme?.current()==='classic'&&root.ggClassicArt?.largeAlien&&classicSpecies){
   const palette={kristallin:'#62b9e7',kristallon:'#5c98df',mordon:'#a55742',devolarium:'#536d3c',cubikon:'#d7b96a'};
   return {kind:'classic-'+n+(tier==='normal'?'':'-'+tier),color:tier==='uber'?'#b77bff':tier==='emperor'?'#ffd077':tier==='boss'?'#70a7ff':palette[n],tier};
  }
  const classicRaiders={sibelon:'#75969a',sibelonit:'#32984a',lordakium:'#c6a35c',interceptor:'#8fb5ba',vagrant:'#8e776c',marauder:'#b87b56',barracuda:'#71949d',saboteur:'#a198c7',annihilator:'#b85c52','deadly battleray':'#d9a86b'};
  if(root.ggVisualTheme?.current()==='classic'&&root.ggClassicArt?.raider&&Object.hasOwn(classicRaiders,n)){
   return {kind:'classic-'+n.replaceAll(' ','-')+(tier==='normal'?'':'-'+tier),color:tier==='uber'?'#b77bff':tier==='emperor'?'#ffd077':tier==='boss'?'#70a7ff':classicRaiders[n],tier};
  }
  let family='alien',color='#ff795f';
  if(n.startsWith('kristall')){family='crystal';color='#46a7ff';}
  else if(n.startsWith('streuner')||n.startsWith('interceptor')){family='scout-npc';color='#dbaa72';}
  else if(n.startsWith('lordakia')||n.startsWith('lordakium')){family='claw';color='#b898e8';}
  else if(n.startsWith('saimon')||n.startsWith('sibelonit')){family='wing';color='#e19b58';}
  else if(n.startsWith('mordon')||n.startsWith('devolarium')||n.startsWith('sibelon')){family='armor';color='#79b694';}
  else if(n.startsWith('cubikon')){family='cube';color='#e8c36e';}
  else if(/^(vagrant|marauder|barracuda|saboteur|annihilator|deadly battleray)/.test(n)){family='pirate';color='#d88956';}
  if(tier==='uber')color='#b77bff';else if(tier==='emperor')color='#ffd077';else if(tier==='boss'&&family!=='crystal')color='#70a7ff';
  return {kind:family==='crystal'&&tier!=='normal'?'crystal-elite':family,color,tier};
 }
 // Original layered mechanical raider, drawn at the existing Streuner sprite scale.
 function streunerHull(c,color){
  const steel=gradient(c,25,[[0,'#c1c5ba'],[.18,'#777d78'],[.36,'#30383b'],[.53,'#141b20'],[.72,'#777a71'],[1,'#24282a']]);
  const red=gradient(c,24,[[0,'#e99b80'],[.20,'#a94837'],[.43,'#67251e'],[.55,'#291718'],[.78,'#a63d32'],[1,'#481a1c']]);
  const dark=gradient(c,21,[[0,'#68716d'],[.22,'#222b2f'],[.65,'#0a1116'],[1,'#3b4241']]);
  // Rear engine assembly and asymmetric-looking tiered silhouette (nose points right).
  for(const side of [-1,1]){
   const y=side*14;
   path(c,[[-28,y-5],[-20,y-7],[-7,y-6],[7,y-3],[11,y+2],[2,y+7],[-21,y+8],[-28,y+4]],dark,'#6b625e',.7);
   for(let i=0;i<4;i++){const x=-26+i*5;path(c,[[x,y-4],[x+2.5,y-4],[x+3,y+4],[x,y+4]],steel,'#11191c',.4);}
   path(c,[[-27,side*12],[-16,side*12],[-16,side*9],[-27,side*9]],'#151a1d','#87655b',.5);
   path(c,[[-18,side*17],[-7,side*24],[3,side*23],[13,side*14],[2,side*10]],red,'#c16c56',.6);
   path(c,[[-7,side*24],[-1,side*20],[6,side*16],[3,side*23]],'#bd7a60','#5c322c',.4);
  }
  path(c,[[-31,2],[-23,-7],[-11,-11],[5,-11],[14,-9],[23,-5],[33,-2],[28,3],[15,7],[7,12],[-17,12],[-27,7]],dark,'#756b61',.85);
  // Upper armor decks and offset sensor bridge.
  path(c,[[-24,-3],[-16,-12],[0,-15],[10,-13],[16,-8],[31,-5],[33,-1],[19,2],[8,-3],[-9,-3]],red,'#d17860',.8);
  path(c,[[-17,-13],[-9,-18],[7,-18],[14,-15],[17,-10],[3,-10],[-8,-12]],steel,'#827f72',.7);
  path(c,[[-5,-19],[5,-22],[15,-21],[17,-17],[13,-14],[-6,-14]],dark,'#89867b',.7);
  path(c,[[1,-20],[10,-21],[13,-19],[13,-16],[2,-16]],steel,'#9e9c8f',.45);
  path(c,[[15,-17],[22,-14],[31,-8],[24,-7],[16,-10]],red,'#c56550',.55);
  path(c,[[10,-10],[20,-9],[32,-5],[28,-4],[19,-6]],'#642622','#d06d55',.5);
  // Main layered armor, silver ribs and inset black intake.
  path(c,[[-26,2],[-16,-5],[1,-6],[16,0],[10,6],[-2,8],[-20,8]],red,'#c1856b',.8);
  path(c,[[-21,1],[-12,-2],[2,-2],[11,1],[4,4],[-13,4]],steel,'#1b2325',.6);
  path(c,[[-21,6],[-11,4],[1,5],[8,9],[-7,13],[-20,12]],dark,'#a08b79',.55);
  path(c,[[7,7],[17,7],[22,3],[29,3],[19,10],[9,12]],red,'#945347',.6);
  for(const y of [-16,-12,6,10])for(let i=0;i<4;i++){const x=-8+i*4;path(c,[[x,y],[x+2.4,y-.3],[x+2.4,y+1.6],[x,y+2]],'#aeb3a6','#383f3d',.35);}
  for(let i=0;i<5;i++){const x=-22+i*4;path(c,[[x,8],[x+1.8,8],[x+2,10],[x,10]],'#5a625f','#13191b',.35);}
  path(c,[[10,-4],[20,-3],[25,-1],[17,0],[10,-1]],'#11181b','#93766a',.45);
  path(c,[[12,-3],[20,-2.5],[23,-1.5],[16,-1]],'#e4b8a2');
  path(c,[[-30,1],[-27,0],[-27,3],[-30,4]],'#b86b50');
  for(const [x,y] of [[-15,-7],[-5,-10],[7,-13],[12,12],[-19,5]]){c.fillStyle='#e2c5a4';c.fillRect(x,y,1.5,1.1);}
 }
 function npcHull(c,kind,color){
  const armor=gradient(c,28,[[0,'#acb8c7'],[.26,'#344758'],[.5,'#0c1521'],[.7,'#536678'],[1,'#172233']]);
  const energy=gradient(c,25,[[0,color],[.3,'#193347'],[.55,'#08131f'],[1,color]]);
  const shapes={
   crystal:[[32,0],[15,-11],[8,-29],[-2,-20],[-17,-31],[-23,-17],[-13,0],[-23,17],[-17,31],[-2,20],[8,29],[15,11]],
   'scout-npc':[[32,0],[10,-6],[-12,-22],[-22,-18],[-11,-5],[-28,0],[-11,5],[-22,18],[-12,22],[10,6]],
   claw:[[28,0],[18,-12],[24,-28],[7,-23],[-7,-11],[-25,-19],[-18,0],[-25,19],[-7,11],[7,23],[24,28],[18,12]],
   wing:[[28,0],[5,-8],[-10,-29],[-29,-23],[-20,-6],[-15,0],[-20,6],[-29,23],[-10,29],[5,8]],
   armor:[[27,0],[18,-19],[-3,-28],[-23,-20],[-29,-9],[-29,9],[-23,20],[-3,28],[18,19]],
   cube:[[25,-25],[31,-16],[31,16],[25,25],[-25,25],[-31,16],[-31,-16],[-25,-25]],
   pirate:[[31,0],[13,-14],[-3,-18],[-14,-28],[-25,-19],[-17,-6],[-30,0],[-17,6],[-25,19],[-14,28],[-3,18],[13,14]]
  };
  if(kind==='cube'){
   // Isometric armored cube: distinct from the aircraft silhouettes.
   const top=[[0,-32],[30,-16],[0,0],[-30,-16]],left=[[-30,-16],[0,0],[0,32],[-30,16]],right=[[0,0],[30,-16],[30,16],[0,32]];
   path(c,top,'#617587','#9baebf',1);path(c,left,'#293849','#899daf',1);path(c,right,'#14212f','#899daf',1);
   for(const side of [-1,1]){path(c,[[side*4,5],[side*25,-7],[side*25,13],[side*4,25]],'#384c60',color,.8);path(c,[[side*8,8],[side*21,1],[side*21,10],[side*8,17]],'#101c29',color,.6);}
   path(c,[[0,-26],[19,-16],[0,-6],[-19,-16]],energy,color,1);path(c,[[0,-23],[12,-16],[0,-9],[-12,-16]],color,'#e6eef7',.7);
   return;
  }
  const elite=kind==='crystal-elite';if(elite)kind='crystal';
  engine(c,-23,0,color);path(c,shapes[kind],armor,color,1.2);
  if(elite)for(const side of [-1,1]){
   path(c,[[19,9*side],[14,34*side],[3,41*side],[-2,24*side],[-16,37*side],[-28,28*side],[-22,13*side]],armor,color,1);
   path(c,[[14,31*side],[3,39*side],[3,23*side]],energy,color,.8);
   path(c,[[-16,34*side],[-26,27*side],[-19,18*side]],color,'#c1e5ff',.5);
  }
  for(const side of [-1,1]){
   if(kind==='crystal'){path(c,[[12,8*side],[8,27*side],[-3,16*side],[-16,29*side],[-19,15*side],[-6,4*side]],energy,color,.9);path(c,[[8,24*side],[-2,15*side],[-6,9*side]],'#a8dfff',color,.5);}
   else if(kind==='armor'){path(c,[[16,9*side],[5,22*side],[-14,23*side],[-23,13*side],[-11,7*side]],armor,color,.8);for(const x of [-14,-6,2])path(c,[[x,14*side],[x+3,14*side],[x+3,18*side],[x,18*side]],color);}
   else{path(c,[[13,6*side],[-2,15*side],[-15,20*side],[-18,10*side],[-8,4*side]],energy,color,.75);path(c,[[2,10*side],[-7,14*side],[-11,9*side]],color);}
  }
  path(c,[[23,0],[7,-8],[-10,-7],[-15,0],[-10,7],[7,8]],'#111c2a',color,1);path(c,[[15,0],[2,-4],[-6,0],[2,4]],color,'#e0f5ff',.65);
 }
 // Original player hull profiles, independent of equipment and combat parameters.
 const shipProfiles=Object.freeze({
 phoenix:[27,11,18,7,0],yamato:[33,22,19,10,5],defcom:[28,25,23,10,2],
 liberator:[33,25,18,13,1],piranha:[36,17,27,7,6],nostromo:[29,24,21,15,3],
 bigboy:[25,32,26,20,7],leonov:[34,21,17,10,4],vengeance:[38,24,29,8,8],
 goliath:[34,31,25,15,4],spearhead:[44,14,25,6,9],aegis:[27,29,25,17,10],citadel:[30,35,30,23,11],cyborg:[37,33,27,16,4]
 });
 const shipColors=Object.freeze({phoenix:'#aa4c40',yamato:'#5999e6',defcom:'#e56b52',liberator:'#66bfae',piranha:'#d6d94d',nostromo:'#55c9e0',bigboy:'#cc8f62',leonov:'#9baeb5',vengeance:'#4aaec6',goliath:'#79c985',spearhead:'#5dbfa5',aegis:'#5f9ee9',citadel:'#77a95d',cyborg:'#56dcff'});
 const designColors=Object.freeze({"Champion":"#d5b26b","Champion-albania":"#da233a","Champion-austria":"#e52a40","Champion-belgium":"#202128","Champion-croatia":"#e43c44","Champion-czechia":"#edf4f9","Champion-england":"#edf4f9","Champion-france":"#2456b0","Champion-germany":"#1c1e25","Champion-hungary":"#d93949","Champion-iceland":"#2355a4","Champion-ireland":"#238a5b","Champion-italy":"#23885f","Champion-northern-ireland":"#edf4f9","Champion-poland":"#edf4f9","Champion-portugal":"#23834e","Champion-romania":"#254dad","Champion-russia":"#edf4f9","Champion-slovakia":"#edf4f9","Champion-spain":"#d83a43","Champion-sweden":"#245aa2","Champion-switzerland":"#d53343","Champion-turkey":"#d52e40","Champion-ukraine":"#2865b5","Champion-usa":"#24478b","Champion-wales":"#edf4f9","Champion-chile":"#224b9b","Champion-argentina":"#62addc","Champion-brazil":"#249653","Champion-mexico":"#238458",Diminisher:'#e36c45',Sentinel:'#5a93e7',Solace:'#69d8c1',Spectrum:'#aa83ee',Venom:'#87e363',Lightning:'#f5c349',Bastion:'#4798ec',Enforcer:'#f05b51',Centaur:'#eab671',Exalted:'#e2d5b2',Veteran:'#7ab9c4',Goal:'#73d58c',Referee:'#e5e7ec',Kick:'#e4954f',Revenge:'#ef7056',Avenger:'#71c0ff',Saturn:'#d6b2ee','aegis-veteran':'#72b4c9','aegis-elite':'#e9bd67','citadel-veteran':'#72b4c9','citadel-elite':'#e9bd67','spearhead-veteran':'#72b4c9','spearhead-elite':'#e9bd67'});
 // RC201: original high-resolution transparent textures, oriented toward +X.
 const goliathSkins203=Object.freeze({"Centaur":"centaur","Goal":"goal","Referee":"referee","Kick":"kick","Saturn":"saturn","Champion":"champion","Champion-albania":"champion-albania","Champion-austria":"champion-austria","Champion-belgium":"champion-belgium","Champion-croatia":"champion-croatia","Champion-czechia":"champion-czechia","Champion-england":"champion-england","Champion-france":"champion-france","Champion-germany":"champion-germany","Champion-hungary":"champion-hungary","Champion-iceland":"champion-iceland","Champion-ireland":"champion-ireland","Champion-italy":"champion-italy","Champion-northern-ireland":"champion-northern-ireland","Champion-poland":"champion-poland","Champion-portugal":"champion-portugal","Champion-romania":"champion-romania","Champion-russia":"champion-russia","Champion-slovakia":"champion-slovakia","Champion-spain":"champion-spain","Champion-sweden":"champion-sweden","Champion-switzerland":"champion-switzerland","Champion-turkey":"champion-turkey","Champion-ukraine":"champion-ukraine","Champion-usa":"champion-usa","Champion-wales":"champion-wales","Champion-chile":"champion-chile","Champion-argentina":"champion-argentina","Champion-brazil":"champion-brazil","Champion-mexico":"champion-mexico"});
 const goliathSkins201=Object.freeze({...goliathSkins203,Diminisher:'lava',Venom:'venom',Sentinel:'sentinel',Spectrum:'spectrum',Solace:'solace',Exalted:'exalted',Veteran:'veteran',Bastion:'bastion',Enforcer:'enforcer'});
 const goliathArt201=new Map();
 function goliathKey201(kind){return kind==='ship-goliath-basic188'?'base':kind.startsWith('ship-goliath-premium201:')?goliathSkins201[kind.split(':')[1]]:null;}
 function goliathTextureUrl201(kind){const key=goliathKey201(kind);return key?'/assets/'+(Object.hasOwn(goliathSkins203,kind.split(':')[1])?'goliath-rc203':'goliath-rc202')+'/'+key+'.webp':null;}
 function goliathImage201(kind){const key=goliathKey201(kind);if(!key||typeof root.Image!=='function')return null;if(!goliathArt201.has(key)){const image=new root.Image();image.decoding='async';image.src=goliathTextureUrl201(kind);goliathArt201.set(key,image);}return goliathArt201.get(key);}
 function drawGoliathTexture201(c,kind){const image=goliathImage201(kind);if(!image?.complete||!image.naturalWidth||!image.naturalHeight)return false;const w=158,h=w*image.naturalHeight/image.naturalWidth;c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,-w/2,-h/2,w,h);}finally{c.restore();}return true;}
 for(const kind of ['ship-goliath-basic188',...Object.keys(goliathSkins201).filter(id=>!Object.hasOwn(goliathSkins203,id)).map(id=>'ship-goliath-premium201:'+id)])goliathImage201(kind);
 const goliathFinishes={Bastion:'#54d8ff',Enforcer:'#ff892b',Exalted:'#ff383d',Veteran:'#d9e2ec'};
 function goliathFinish(kind){return Object.hasOwn(goliathFinishes,kind.slice(15))&&kind.startsWith('ship-goliath20:')?goliathFinishes[kind.slice(15)]:null;}
 const championHullPrefix='ship-champion-surgeon:';
 const championPalettes={"Champion":["#d3a24b","#fff2bd","#d3a24b"],"Champion-albania":["#ff253c","#636a76","#ff253c"],"Champion-austria":["#f03a46","#ffffff","#f03a46"],"Champion-belgium":["#5a626d","#ffdc26","#ed3040"],"Champion-croatia":["#ed3040","#ffffff","#2867ee"],"Champion-czechia":["#ffffff","#ed3040","#2867ee"],"Champion-england":["#ffffff","#ed3040","#ffffff"],"Champion-france":["#2867ee","#ffffff","#ed3040"],"Champion-germany":["#626974","#ed3040","#ffcf29"],"Champion-hungary":["#ed3040","#ffffff","#37b96b"],"Champion-iceland":["#2867ee","#ffffff","#ed3040"],"Champion-ireland":["#2ed56b","#ffffff","#ff922e"],"Champion-italy":["#2ed56b","#ffffff","#ed3040"],"Champion-northern-ireland":["#ffffff","#ed3040","#ffffff"],"Champion-poland":["#ffffff","#ed3040","#ed3040"],"Champion-portugal":["#2ed56b","#ffcf29","#ed3040"],"Champion-romania":["#2867ee","#ffcf29","#ed3040"],"Champion-russia":["#ffffff","#2867ee","#ed3040"],"Champion-slovakia":["#ffffff","#2867ee","#ed3040"],"Champion-spain":["#ed3040","#ffcf29","#ed3040"],"Champion-sweden":["#2867ee","#ffcf29","#2867ee"],"Champion-switzerland":["#ed3040","#ffffff","#ed3040"],"Champion-turkey":["#ed3040","#ffffff","#ed3040"],"Champion-ukraine":["#2867ee","#ffcf29","#2867ee"],"Champion-usa":["#2867ee","#ffffff","#ed3040"],"Champion-wales":["#ffffff","#ed3040","#2ed56b"],"Champion-chile":["#2867ee","#ffffff","#ed3040"],"Champion-argentina":["#6ac7ff","#ffffff","#6ac7ff"],"Champion-brazil":["#2ed56b","#ffcf29","#2867ee"],"Champion-mexico":["#2ed56b","#ffffff","#ed3040"]};
 const championArtCache=new Map();
 const championMarkings={
  albania:['field','✦'],austria:['wide'],belgium:['vertical'],
  croatia:['horizontal','▦'],czechia:['wedge'],france:['vertical'],
  hungary:['horizontal'],iceland:['nordic'],ireland:['vertical'],
  italy:['vertical'],'northern-ireland':['cross','✦'],poland:['two'],
  portugal:['split','◉'],romania:['vertical'],russia:['horizontal'],
  slovakia:['horizontal','✚'],spain:['wide'],sweden:['nordic'],
  switzerland:['swiss'],ukraine:['two'],usa:['stripes','✦'],
  wales:['two','◆'],chile:['canton','★'],argentina:['horizontal','☀'],
  brazil:['diamond','●'],mexico:['vertical','◆']
 };
 function championHullArt(kind,image,cacheKey=kind){
  const approved20=champion20AssetRC8475(kind);if(approved20&&String(image.src||'').endsWith(approved20))return image;
  if(!kind.startsWith(championHullPrefix)||!image.naturalWidth)return image;
  if(championArtCache.has(cacheKey))return championArtCache.get(cacheKey);
  const country=kind.slice(championHullPrefix.length);
  const colors=championPalettes[country]||championPalettes.Champion;
  const canvas=root.document.createElement('canvas');
  canvas.width=384;canvas.height=Math.round(384*image.naturalHeight/image.naturalWidth);
  const c=canvas.getContext('2d');if(!c)return image;
  c.drawImage(image,0,0,canvas.width,canvas.height);
  const pixels=c.getImageData(0,0,canvas.width,canvas.height);
  const data=pixels.data,palette=colors.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
  const chrome=[189,204,217],pearl=[245,248,253],red=[242,32,54],gold=[255,206,35],graphite=[76,88,102];
  const [pattern,emblem]=championMarkings[country.replace('Champion-','')]||[];
  const primaryIndex={
   belgium:0,croatia:0,czechia:0,germany:1,ireland:0,italy:0,poland:1,
   portugal:2,romania:0,switzerland:0,usa:0,wales:2,chile:0,mexico:0
  }[country.replace('Champion-','')]??0;
  const primary=palette[primaryIndex];
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
   const i=(y*canvas.width+x)*4;
   if(!data[i+3])continue;
   const light=(data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722)/255;
   const u=x/canvas.width,v=y/canvas.height,side=Math.abs(v-.5);
   const band=3*(v+.15*(u-.5));
   const first=Math.max(0,Math.min(2,Math.floor(band-.5)));
   const second=Math.min(2,first+1);
   const transition=Math.max(0,Math.min(1,(band-first-.86)/.28));
   const mix=transition*transition*(3-2*transition);
   const shade=.14+.97*Math.pow(light,.62),shine=125*Math.pow(light,3);
   let marking;
   if(country==='Champion-germany'){
    const outer=u>.72&&side>.26;
    marking=outer?(side>.39?gold:side>.32?red:graphite):side>.31&&u<.42?gold:side>.18&&side<.24?graphite:red;
   }else if(country==='Champion-england'){
    const cross=u>.12&&u<.43&&side<.14&&(side<.025||Math.abs(u-.27)<.019);
    marking=cross||(u>.77&&side>.34&&side<.39)?red:side>.17&&side<.23?chrome:pearl;
   }else if(country==='Champion-turkey'){
    const moon=Math.hypot(u-.262,(v-.5)*.74)<.061&&Math.hypot(u-.281,(v-.5)*.74)>.05;
    marking=moon?pearl:u>.73&&side>.37&&side<.405?chrome:red;
   }else if(pattern){
    const panel=u>.1&&u<.44&&side<.16;
    const tip=u>.75&&side>.34;
    if(panel||tip){
     const px=panel?(u-.08)/.36:(u-.72)/.28;
     const py=panel?(v-.34)/.32:Math.max(0,Math.min(1,(side-.28)/.22));
     const stripe=t=>Math.max(0,Math.min(2,Math.floor(t*3)));
     let index=stripe(py);
     if(pattern==='vertical')index=stripe(px);
     if(pattern==='split')index=px<.4?0:2;
     if(pattern==='two')index=py<.5?0:country==='Champion-ukraine'?1:2;
     if(pattern==='wide')index=py<.24?0:py>.76?2:1;
     if(pattern==='field')index=0;
     if(pattern==='nordic'||pattern==='cross'){
      const cross=Math.min(Math.abs(px-.36),Math.abs(py-.5));
      index=cross<.055?(country==='Champion-iceland'?2:1):cross<.095?1:0;
     }
     if(pattern==='swiss'){
      const ax=Math.abs(px-.5),ay=Math.abs(py-.5);
      index=(ax<.08&&ay<.29)||(ay<.09&&ax<.24)?1:0;
     }
     if(country==='Champion-austria'&&tip)index=py<.37?0:py>.63?2:1;
     if(pattern==='wedge'){
      marking=px<.55-Math.abs(py-.5)?palette[2]:py<.5?palette[0]:palette[1];
     }else if(pattern==='diamond'){
      index=Math.abs(px-.5)+Math.abs(py-.5)<.44?1:0;
     }else if(pattern==='stripes'){
      index=px<.45&&py<.53?0:Math.floor(py*9)%2?1:2;
     }else if(pattern==='canton'){
      index=py>.5?2:px<.46?0:1;
     }
     if(pattern!=='wedge')marking=palette[index];
    }else{
     marking=u>.83&&side>.25&&side<.29?chrome:primary;
    }
   }
   for(let channel=0;channel<3;channel++){
    const pigment=marking?.[channel]??(palette[first][channel]*(1-mix)+palette[second][channel]*mix);
    data[i+channel]=pigment*shade+shine;
   }
  }
  c.putImageData(pixels,0,0);
  if(emblem){
   const x=canvas.width*(country==='Champion-chile'?.205:.27);
   const y=canvas.height*(country==='Champion-chile'?.455:.5);
   c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.round(canvas.width*.062)+'px system-ui';
   c.strokeStyle='#17202c';c.lineWidth=2;c.strokeText(emblem,x,y);
   c.fillStyle=country==='Champion-albania'?'#18202a':country==='Champion-wales'?'#ef394a':country==='Champion-brazil'?'#1949ab':country==='Champion-argentina'?'#ffcf4f':'#fff4eb';
   c.fillText(emblem,x,y);
  }
  if(country==='Champion-turkey'){
   const x=canvas.width*.316,y=canvas.height*.5,r=canvas.width*.018;
   c.beginPath();
   for(let i=0;i<10;i++){
    const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.43:r;
    const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;
    if(i===0)c.moveTo(px,py);else c.lineTo(px,py);
   }
   c.closePath();c.fillStyle='#fff4eb';c.fill();
  }
  championArtCache.set(cacheKey,canvas);return canvas;
 }
 const vengeanceFinishes={"Adept":["#dce5ed","grayscale(1) contrast(1.18) brightness(1.24)"],"Avenger":["#54d9ed","hue-rotate(153deg) saturate(1.3) contrast(1.14)"],"Corsair":["#ff5648","hue-rotate(-43deg) saturate(1.7) contrast(1.13)"],"Revenge":["#d54432","hue-rotate(-48deg) saturate(1.85) contrast(1.22) brightness(.85)"],"Lightning":["#ffc752","saturate(1.48) contrast(1.12) brightness(1.14)"]};
 function vengeanceFinish(kind){return typeof kind==='string'&&kind.startsWith('ship-vengeance-hd233:')?vengeanceFinishes[kind.split(':')[1]]:null;}
 function playerStyle(ship,design,isMe,forceGold=false){const id=String(ship||'').toLowerCase();if(id==='cyborg')return {kind:'ship-cyborg',color:shipColors.cyborg};if(id==='sn_treak'||id==='fory')return {kind:'ship-'+id,color:id==='sn_treak'?'#16ff78':'#26aaff'};if(id==='nostromo-20')return {kind:'ship-nostromo-scarlet',color:'#ef4249'};if(id==='nostromo')return {kind:'ship-nostromo-graphite',color:'#aab0b8'};if(id==='goliath'&&typeof design==='string'&&design.endsWith(' 2.0')){const original=design.slice(0,-4);if(Object.hasOwn(championPalettes,original))return {kind:championHullPrefix+original,color:designColors[original]};}if(id==='goliath'&&typeof design==='string'&&design.endsWith(' 2.0')){const base=design.slice(0,-4);if(Object.hasOwn(goliathFinishes,base))return {kind:'ship-goliath20:'+base,color:goliathFinishes[base]};}if(id==='nave-chile-esmeralda')return {kind:'ship-nave-chile-surgeon',color:'#63ed32'};if(id==='nave-chile')return {kind:'ship-nave-chile',color:'#245cba'};if(id==='vengeance'&&(!design||Object.hasOwn(vengeanceFinishes,design)))return {kind:'ship-vengeance-hd233'+(design?':'+design:''),color:vengeanceFinishes[design]?.[0]||'#ffc752'};const known=Object.hasOwn(shipProfiles,id),equipped=Object.hasOwn(designColors,design),classic=!forceGold&&root.ggVisualTheme?.current()==='classic'&&root.ggClassicArt?.pilot;return {kind:known?(classic?'classic-ship-'+id+(equipped?':'+design:''):id==='goliath'&&!equipped?'ship-goliath-basic188':id==='goliath'&&Object.hasOwn(goliathSkins201,design)?'ship-goliath-premium201:'+design:'ship-'+id):id==='tank'?'tank':'scout',color:equipped?designColors[design]:classic&&id==='goliath'?'#aab4bd':known?shipColors[id]:isMe?'#76f5bd':'#77c6ff'};}
 function playerHull(c,id,color){
  const [nose,wing,back,body,style]=shipProfiles[id],armor=gradient(c,wing,[[0,'#bdc9d4'],[.16,'#657587'],[.38,'#243442'],[.5,'#101a24'],[.68,'#53687b'],[1,'#15222e']]),accent=gradient(c,wing,[[0,color],[.4,'#15343b'],[.6,'#101d28'],[1,color]]);
  for(const side of [-1,1]){
   const tip=style===0?-back:style===1?-back*.45:style===2?-back*.85:style===3?body*.45:style===5?0:style===6?-back*.95:style===7?-back*.35:style===8?-back:style===9?-back*.65:style===10?nose*.1:style===11?body*.4:nose*.25;
   const shoulder=style===3||style===7||style===11?nose*.65:style===6||style===8||style===9?nose*.13:nose*.32;
   path(c,[[shoulder,body*.55*side],[tip,wing*side],[-back,wing*.82*side],[-back+5,body*.6*side],[-body,body*.35*side]],armor,'#9baab8',.85);
   path(c,[[shoulder-3,body*.65*side],[tip,wing*.86*side],[-back+5,wing*.72*side],[-body,body*.55*side]],accent,color,.8);
   path(c,[[-back+2,wing*.64*side],[-back+2,wing*.82*side],[-back+7,wing*.77*side],[-back+7,wing*.58*side]],'#c1d0dd',color,.5);
   engine(c,-back+2,wing*.48*side,color);
   if(style===5||style===6||style===8||style===9){const start=style===5?nose*.54:style===9?nose*.12:nose*.32;path(c,[[start,wing*.29*side],[tip,wing*side],[-back,wing*.93*side],[-back*.55,wing*.48*side]],color,'#a6c3d0',.85);}
   if(style===7||style===10||style===11){const y=wing*.66*side;path(c,[[nose*.44,y-body*.2*side],[-back*.62,y-body*.27*side],[-back*.86,y],[-back*.62,y+body*.22*side],[nose*.32,y+body*.2*side]],armor,color,1);path(c,[[nose*.22,y],[-back*.5,y-body*.09*side],[-back*.5,y+body*.09*side]],color);}
   if(style===3||style===4){path(c,[[nose*.48,body*.62*side],[nose*.25,wing*.58*side],[-back*.5,wing*.55*side],[-back*.65,body*.58*side]],armor,color,.75);}
  }
  path(c,[[nose,0],[nose*.5,-body*.65],[-body,-body],[-back,-body*.5],[-back,body*.5],[-body,body],[nose*.5,body*.65]],armor,'#abbcc8',1);
  path(c,[[nose-5,0],[nose*.34,-body*.52],[-body,-body*.45],[-back+5,0],[-body,body*.45],[nose*.34,body*.52]],accent,color,.8);
  // Fine panel seams and metallic bevels are painted into the cached sprite, not each frame.
  for(const side of [-1,1]){
   const y=body*.63*side;
   path(c,[[nose*.37,y],[-body*.58,body*.85*side],[-back+4,body*.42*side],[-body*.35,body*.52*side]],'#253443','#8595a4',.55);
   path(c,[[nose*.26,body*.59*side],[-body*.52,body*.74*side],[-body*.65,body*.61*side]],'#a6bac9');
   for(let i=0;i<3;i++){const x=-back+5+i*3;path(c,[[x,body*.28*side],[x+1.5,body*.28*side],[x+2.5,body*.46*side],[x+1,body*.46*side]],'#070d15','#60788b',.35);}
   // Thrust nozzles sit on top of the bloom.
   path(c,[[-back+1,wing*.40*side],[-back+5,wing*.35*side],[-back+6,wing*.55*side],[-back+1,wing*.60*side]],'#101a24','#8a9baa',.6);
   path(c,[[-back+1,wing*.44*side],[-back+3,wing*.43*side],[-back+3,wing*.53*side],[-back+1,wing*.55*side]],color);
   if(style===3||style===4){path(c,[[nose*.16,wing*.46*side],[-back*.25,wing*.57*side],[-back*.44,wing*.48*side],[-back*.12,wing*.39*side]],'#627484','#9babb7',.45);}
  }
  const glass=gradient(c,body*.32,[[0,'#ddf7ff'],[.25,color],[.6,'#193644'],[1,'#051522']]);
  path(c,[[nose*.5,0],[nose*.12,-body*.31],[-body*.15,0],[nose*.12,body*.31]],glass,'#bce1e7',.65);
  path(c,[[nose*.4,0],[nose*.15,-body*.17],[nose*.02,0]],'#e7faff');
  if(style===3)for(const side of [-1,1])path(c,[[nose*.65,body*.4*side],[nose*.4,body*.78*side],[nose*.12,body*.64*side],[nose*.35,body*.3*side]],color);
 }
 // GOLD identity: original graphite armor, champagne-gold hardware and functional energy colors.
 // Rendered into the existing sprite cache, never in the per-frame drawing loop.
 function goldShipFinish(c,id,color){
  const [nose,wing,back,body,style]=shipProfiles[id];
  const metal=c.createLinearGradient(-back,-wing,nose,wing);
  for(const [p,v] of [[0,'#f5dfab'],[.22,'#a4854a'],[.48,'#493a28'],[.7,'#d2b877'],[1,'#725935']])metal.addColorStop(p,v);
  c.save();c.globalCompositeOperation='source-atop';
  for(const side of [-1,1]){
   // Thin, fitted armor rails, rather than replacing the equipped design color.
   path(c,[[nose*.47,body*.6*side],[nose*.12,body*.82*side],[-body*.52,body*.92*side],[-body*.41,body*.72*side],[nose*.12,body*.7*side]],metal,'#ead09b',.42);
   const x=-back+8,y=wing*.58*side;
   for(let i=0;i<3;i++){path(c,[[x+i*2.7,y-1.1],[x+i*2.7+1.4,y-1.1],[x+i*2.7+1.4,y+1.1],[x+i*2.7,y+1.1]],'#171e26','#a48955',.38);}
   path(c,[[nose*.2,body*.4*side],[nose*.07,body*.55*side],[-body*.2,body*.55*side]],'#e1c995');
   // Color-coded running lights keep allied and equipped-design cues visible.
   c.fillStyle=color;c.fillRect(-back+5,y-side*2,2.1,1.3);
   if(style===3||style===4){path(c,[[nose*.1,wing*.49*side],[-back*.2,wing*.54*side],[-back*.32,wing*.49*side]],metal,'#bda46d',.35);}
  }
  c.fillStyle='#f0d69a';c.fillRect(nose*.64-1,-.55,2,1.1);
  c.restore();
 }
 // Individual industrial fleet: separate chassis, nacelles, armor and role-specific hardware.
 // All detail is baked into the existing sprite cache; flight and hitboxes are untouched.
 const fleetArt=Object.freeze({
  phoenix:{metal:['#c9b6aa','#70534f','#39272a'],body:[[25,0],[23,6],[18,10],[9,12],[-4,12],[-15,9],[-21,4],[-22,0]],wing:[[4,8],[-4,16],[-18,18],[-16,13],[-22,10],[-8,7]],plate:[[-4,10],[-7,14],[-15,15],[-13,11]],jets:[[-19,5]],cockpit:[7,15,6],role:'capsule'},
  yamato:{metal:['#b9c6d7','#4b6077','#202c42'],body:[[32,0],[21,8],[3,11],[-23,9],[-28,0]],wing:[[18,7],[6,13],[-4,23],[-25,21],[-29,13],[-12,10]],plate:[[4,13],[-4,21],[-21,19],[-24,14],[-9,13]],jets:[[-25,15],[-24,5]],cockpit:[13,8,4],role:'pods'},
  defcom:{metal:['#b6aaa3','#6a514b','#302827'],body:[[32,0],[15,7],[-6,10],[-27,6],[-29,0]],wing:[[18,5],[13,17],[5,24],[-15,27],[-27,18],[-20,12],[-8,8]],plate:[[9,17],[3,23],[-13,24],[-20,18],[-8,13]],jets:[[-25,16]],cockpit:[13,7,3],role:'guns'},
  liberator:{metal:['#bdc7bc','#536861','#263d39'],body:[[33,0],[25,9],[10,13],[-21,11],[-28,0]],wing:[[21,8],[10,18],[-3,26],[-23,27],[-30,16],[-25,9]],plate:[[8,17],[-4,24],[-21,24],[-24,17],[-6,14]],jets:[[-25,19],[-25,7]],cockpit:[16,8,4],role:'rails'},
  piranha:{metal:['#a9b19a','#626c48','#242c23'],body:[[39,0],[20,4],[5,8],[-20,7],[-31,0]],wing:[[20,5],[9,14],[-4,18],[-15,26],[-30,19],[-23,9],[-6,7]],plate:[[5,13],[-9,20],[-18,23],[-25,17],[-15,12]],jets:[[-28,16]],cockpit:[20,9,2.8],role:'blade'},
  nostromo:{metal:['#a9bfc8','#536572','#23333d'],body:[[36,0],[26,5],[14,8],[-7,13],[-24,11],[-31,0]],wing:[[6,9],[-4,16],[-9,27],[-25,28],[-34,19],[-30,10],[-15,8]],plate:[[-5,16],[-11,24],[-25,25],[-30,19],[-22,13]],jets:[[-29,20],[-28,7]],cockpit:[19,13,3.6],role:'twin'},
  bigboy:{metal:['#c0b29b','#74614c','#3b3025'],body:[[28,0],[26,15],[12,19],[-26,17],[-35,0]],wing:[[24,13],[13,31],[-15,34],[-33,25],[-36,14],[-20,10]],plate:[[12,21],[8,29],[-14,31],[-29,24],[-30,17],[-8,18]],jets:[[-32,22],[-33,9]],cockpit:[12,10,5],role:'cargo'},
  leonov:{metal:['#c5cbd0','#67717b','#263138'],body:[[40,0],[28,4],[14,8],[-6,13],[-26,12],[-33,0]],wing:[[35,4],[20,13],[5,22],[-19,25],[-32,15],[-30,8],[-9,8],[16,6]],plate:[[22,11],[5,19],[-18,22],[-28,14],[-10,12]],jets:[[-27,15],[-28,6]],cockpit:[16,14,4],role:'twinblade'},
  vengeance:{metal:['#9aa8ae','#495761','#222d35'],body:[[34,0],[25,7],[9,12],[-13,12],[-25,9],[-32,0]],wing:[[17,9],[12,19],[2,25],[-16,29],[-30,23],[-36,14],[-24,9]],plate:[[8,15],[2,23],[-18,26],[-29,21],[-26,13]],jets:[[-31,20],[-29,8]],cockpit:[17,10,4],role:'turbine'},
  goliath:{metal:['#b9c4bd','#52665b','#273a31'],body:[[25,0],[17,5],[7,7],[-9,13],[-23,11],[-31,0]],wing:[[-20,6],[-15,16],[-7,25],[7,32],[23,34],[38,27],[42,18],[36,21],[27,23],[17,22],[5,17],[-2,9]],plate:[[-12,13],[-4,23],[8,29],[23,31],[35,26],[23,25],[9,23],[-2,16]],jets:[[-25,7]],cockpit:[11,9,3.5],role:'crescent'},
  spearhead:{metal:['#a7bcb7','#4c6660','#233a35'],body:[[46,0],[32,3],[11,6],[-12,7],[-27,5],[-32,0]],wing:[[12,5],[-2,9],[-11,20],[-23,32],[-27,33],[-24,21],[-20,10],[-30,6]],plate:[[-5,9],[-13,18],[-22,27],[-21,18],[-17,10]],jets:[[-29,4]],cockpit:[24,10,2.4],role:'needle'},
  aegis:{metal:['#a5b8d2','#536985','#263747'],body:[[37,0],[26,6],[9,9],[-13,12],[-26,10],[-33,0]],wing:[[1,8],[-3,17],[-13,28],[-28,29],[-35,17],[-29,9]],plate:[[-5,14],[-14,25],[-27,26],[-31,18],[-20,13]],jets:[[-30,21],[-29,6]],cockpit:[17,13,4],role:'support'},
  citadel:{metal:['#a8b7bc','#4d616a','#25363c'],body:[[37,0],[35,9],[23,19],[8,21],[-22,18],[-37,10],[-40,0]],wing:[[29,15],[23,31],[7,35],[-16,35],[-34,28],[-41,16],[-26,10]],plate:[[20,19],[15,29],[1,32],[-20,32],[-32,25],[-33,18],[-8,17]],jets:[[-36,25],[-35,12]],cockpit:[19,10,5],role:'fortress'},
  cyborg:{metal:['#96a7b6','#3b4a59','#17202b'],body:[[33,0],[22,8],[8,12],[-14,14],[-30,11],[-36,0]],wing:[[-22,7],[-14,20],[-2,30],[16,35],[36,29],[42,17],[32,19],[21,21],[8,15],[0,8]],plate:[[-12,15],[-2,26],[14,31],[31,26],[21,22],[7,19],[-3,13]],jets:[[-33,14],[-35,4]],cockpit:[13,11,4],role:'crescent'},
 });
 function industrialHull(c,id,color){
  const a=fleetArt[id];if(!a)return;
  const [light,mid,dark]=a.metal;
  const metal=(x,y,u,v)=>{const g=c.createLinearGradient(x,y,u,v);[[0,light],[.19,mid],[.46,dark],[.64,mid],[.82,dark],[1,'#101820']].forEach(([p,k])=>g.addColorStop(p,k));return g;};
  const half=(p,s)=>p.map(([x,y])=>[x,y*s]);
  const mirror=p=>p.concat(p.slice(1,-1).reverse().map(([x,y])=>[x,-y]));
  const inset=(p,f)=>{const x=p.reduce((n,v)=>n+v[0],0)/p.length,y=p.reduce((n,v)=>n+v[1],0)/p.length;return p.map(([u,v])=>[x+(u-x)*f,y+(v-y)*f]);};
  const plate=(p,s)=>{const q=half(p,s);path(c,q,metal(-20,-30*s,24,30*s),'#121b23',1.25);path(c,inset(q,.87),metal(-12,-18*s,12,18*s),light,.42);};
  const line=(p,col,w=.7)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=w;c.stroke();};
  const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
  const pod=(x,y,l,w)=>{path(c,[[x-l/2,y-w],[x+l/2-3,y-w],[x+l/2,y],[x+l/2-3,y+w],[x-l/2,y+w]],metal(x-l/2,y-w,x+l/2,y+w),'#0a1018',1);rect(x-l/2+1,y-w+1,3,w*2-2,dark);rect(x+l/2-5,y-.6,3,1.2,color);};
  const disc=(x,y,rx,ry,fill,stroke,w=.8)=>{c.save();c.translate(x,y);c.scale(rx,ry);c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.restore();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}};
  c.save();
  for(const s of [-1,1])for(const [x,y] of a.jets){engine(c,x-1,y*s,color);}
  for(const s of [-1,1]){
   path(c,half(a.wing,s),metal(-30,-32*s,30,32*s),'#080e14',1.5);
   plate(a.plate,s);
   const p=a.plate,edge=p[1],end=p[2];line(half([edge,end],s),light,1.1);
   const inner=inset(p,.55);line(half([inner[0],inner[1],inner[2]],s),color,1.4);
   for(const [x,y] of a.jets){pod(x+4,y*s,11,3.4);rect(x-1,y*s-1.1,3,2.2,color);rect(x-1,y*s-.4,2,.8,'#e6f5ff');}
   const y=(id==='phoenix'?8:id==='spearhead'?11:id==='citadel'?24:id==='bigboy'?23:id==='aegis'?23:16)*s;
   if(a.role==='crescent'){
    // Open forward arc: preserve the negative space between the two claws.
    line(half([[-10,17],[0,25],[13,29],[27,29],[36,24]],s),color,1.7);
    line(half([[6,27],[15,31],[26,30]],s),light,1.2);
    for(const [x,v] of [[-6,19],[3,24],[14,28],[25,28]]){line([[x-2,(v-3)*s],[x+1,(v+2)*s]],'#131c22',1.2);}
   }else if(a.role==='turbine'){
    for(const [x,v,rx,ry] of [[-16,19,11,8],[-1,18,7,7]]){
     disc(x,v*s,rx,ry,metal(x-rx,v*s-ry,x+rx,v*s+ry),'#0c151c',1.1);
     disc(x,v*s,rx*.64,ry*.65,'#141f29',light,.7);disc(x-1,v*s,rx*.26,ry*.28,color,'#17222c',.6);
    }
   }else if(a.role==='twin'||a.role==='support'){
    pod(-14,18*s,25,a.role==='support'?5:6);
    disc(-25,19*s,6,6,metal(-31,19*s-6,-19,19*s+6),'#14202a',1);
    disc(-25,19*s,3.2,3.2,color,'#0a161e',.8);
    if(a.role==='support'){rect(-9,18*s-.9,8,1.8,color);rect(-6,18*s-3.6,2,7.2,color);}
   }else if(a.role==='twinblade'){
    line(half([[30,7],[13,15],[-8,18],[-24,16]],s),light,1.5);
    line(half([[24,10],[9,16],[-8,20]],s),color,1.15);
   }else if(a.role==='needle'){
    line(half([[-6,11],[-15,21],[-24,30]],s),color,1.3);
    pod(-18,7*s,15,2.2);
   }else if(a.role==='capsule'){
    line(half([[-4,12],[-14,15],[-17,14]],s),color,1.6);
   }else if(a.role==='guns'||a.role==='fortress'){pod(13,y,21,a.role==='fortress'?4.8:3.6);rect(17,y-1,10,2,light);rect(25,y-1.4,3,2.8,'#101820');}
   else if(a.role==='cargo'){for(let j=0;j<3;j++){pod(-19+j*8,y,7,4);rect(-21+j*8,y-.5,4,1,color);}}
   else if(a.role==='medic'){pod(-5,y,17,5);rect(-10,y-.8,10,1.6,color);rect(-6,y-3.5,2,7,color);}
   else if(a.role==='pods'||a.role==='rails'){pod(-4,y,23,2.8);rect(-10,y-1,12,1,color);}
   else if(a.role==='fork'||a.role==='blade'||a.role==='stealth'){line([[1,y*.78],[12,y*.52],[24,y*.29]],light,.7);line([[-17,y*.9],[-6,y*.83]],color,1.5);}
   else {pod(-8,y,10,2.2);}
   for(let j=0;j<3;j++){const x=-12+j*3.1;rect(x,y*.67-1.1,2,2.2,'#0b141c');rect(x,y*.67-1.1,2,.5,light);}
  }
  if(a.role==='capsule'){
   disc(0,0,24,12,metal(-23,-12,23,12),'#15151d',1.3);
   disc(2,0,20,9,metal(-20,-10,20,10),light,.7);
   line([[-12,-10],[-18,-5],[-18,5],[-12,10]],color,2);
  }else{
   path(c,mirror(a.body),metal(-35,-17,35,17),'#080e14',1.35);
   path(c,inset(mirror(a.body),.86),metal(-24,-12,24,12),light,.48);
  }
  const [x,l,w]=a.cockpit;
  path(c,[[x+l/2+2,0],[x+l/2-2,-w-1.5],[x-l/2,-w-1.5],[x-l/2-3,0],[x-l/2,w+1.5],[x+l/2-2,w+1.5]],'#131f2b',light,.65);
  const glass=c.createLinearGradient(x,-w,x,w);[[0,'#142333'],[.28,'#83b5ca'],[.48,'#d5e3df'],[.58,'#315766'],[1,'#0b1520']].forEach(([p,k])=>glass.addColorStop(p,k));
  path(c,[[x+l/2,0],[x+l/2-2,-w],[x-l/2,-w],[x-l/2-1,0],[x-l/2,w],[x+l/2-2,w]],glass,'#101c25',.6);
  const rear=a.body[a.body.length-1][0];
  for(const s of [-1,1]){
   line([[rear+7,3*s],[-12,5*s],[x-l/2-5,4*s]],'#121b22',1.1);
   line([[rear+8,2*s],[-12,3.7*s]],light,.5);
   for(let j=0;j<4;j++){rect(rear+9+j*3,1.7*s-.65,1.6,1.3,'#101820');rect(rear+9+j*3,1.7*s-.65,1.6,.45,mid);}
   rect(x-l/2-4,3.8*s-.55,2.4,1.1,color);
  }
  if(a.role==='fortress'){pod(-6,-9,20,4);pod(-6,9,20,4);}
  if(a.role==='medic'){rect(-15,-1,10,2,color);rect(-11,-4,2,8,color);}
  if(a.role==='stealth'){line([[rear+6,0],[-10,0],[x-l/2-4,0]],color,.9);}
  c.restore();
 }
 // Original beveled hard-surface fleet. Model each wing and armor plate as
 // raised metal, with a consistent key light, occluded seams and recessed machinery.
 // Rendered once per cached sprite, not per animation frame.
 function industrialRemaster(c,id,color){
  const a=fleetArt[id];if(!a)return industrialHull(c,id,color);
  const [light,mid,dark]=a.metal;
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  const mix=(x,y,t)=>'#'+rgb(x).map((v,i)=>Math.round(v+(rgb(y)[i]-v)*t).toString(16).padStart(2,'0')).join('');
  const tone=(h,n)=>mix(h,n>=0?'#dce4e6':'#070a0e',Math.abs(n));
  const accent=mix(color,'#26343a',.42),paint=mix(color,'#303a3c',.27);
  const half=(p,s)=>p.map(([x,y])=>[x,y*s]),mirror=p=>p.concat(p.slice(1,-1).reverse().map(([x,y])=>[x,-y]));
  const bevel=(pts,base,depth=.8,inset=.84)=>{
   const center=pts.reduce((v,p)=>[v[0]+p[0]/pts.length,v[1]+p[1]/pts.length],[0,0]);
   const inner=pts.map(([x,y])=>[center[0]+(x-center[0])*inset,center[1]+(y-center[1])*inset]);
   path(c,pts.map(([x,y])=>[x-.6,y+depth]),'#080d12','#10161c',1.1);
   for(let i=0;i<pts.length;i++){const j=(i+1)%pts.length,p=pts[i],q=pts[j],dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy)||1;
    const key=(dy*.48-dx*.86)/length;
    path(c,[p,q,inner[j],inner[i]],tone(base,key*.42-.12),'#101820',.35);
   }
   const g=c.createLinearGradient(center[0]-12,center[1]-12,center[0]+12,center[1]+12);[[0,tone(base,.4)],[.28,base],[.62,tone(base,-.22)],[1,tone(base,-.45)]].forEach(([p,k])=>g.addColorStop(p,k));path(c,inner,g,tone(base,-.2),.35);
   return inner;
  };
  const seam=(pts,col='#11191e',w=.65)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=w;c.stroke();};
  const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
  const pod=(x,y,l,w,base=mid)=>{bevel([[x-l/2,y-w],[x+l/2-2,y-w],[x+l/2,y],[x+l/2-2,y+w],[x-l/2,y+w]],base,1,.78);rect(x-l/2+1,y-w+1,2,w*2-2,'#080c11');rect(x+l/2-4,y-.65,2,1.3,accent);};
  c.save();
  for(const side of [-1,1]){
   for(const [x,y] of a.jets){const r=7,g=c.createRadialGradient(x-3,y*side,0,x-3,y*side,r);g.addColorStop(0,'#edfaff');g.addColorStop(.22,color);g.addColorStop(.55,color+'44');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(x-3-r,y*side-r,2*r,2*r);}
   bevel(half(a.wing,side),dark,1.6,.87);
   const panel=bevel(half(a.plate,side),paint,1.15,.80);
   // Structural joints and wear follow the individual armor surface.
   const [px,py]=panel[0];for(let j=0;j<3;j++){const p=panel[(j+1)%panel.length];seam([[px,py],[p[0],p[1]]],tone(paint,-.55),.50);}
   for(const [x,y] of a.jets){pod(x+3,y*side,13,3.5);rect(x-3,y*side-1.7,3,3.4,'#111b24');rect(x-2,y*side-.7,2,1.4,color);}
   const wingCenter=a.plate.reduce((v,p)=>[v[0]+p[0]/a.plate.length,v[1]+p[1]/a.plate.length],[0,0]);
   const [wx,wy]=wingCenter;const y=wy*side;
   if(a.role==='fortress'||a.role==='guns'){pod(wx+5,y,19,3.2,mid);pod(wx-5,y*.7,14,2.4,dark);}
   else if(a.role==='twin'||a.role==='support'){pod(wx-3,y,19,4.2,mid);pod(wx+6,y*.76,12,2.1,dark);}
   else if(a.role==='turbine'){for(const dx of [-5,5]){const x=wx+dx;bevel([[x-5,y-4],[x+3,y-5],[x+6,y],[x+3,y+5],[x-5,y+4]],mid,.7,.72);rect(x-2,y-2,5,4,'#0c161c');rect(x-1,y-.5,3,1,accent);}}
   else if(a.role==='cargo'){for(let j=0;j<3;j++)pod(wx-8+j*7,y,6,3,dark);}
   else if(a.role==='crescent'){seam(half([[-9,20],[8,30],[23,32],[35,26]],side),paint,1.2);for(let j=0;j<4;j++){const x=wx-6+j*4;rect(x,y-.7,2,1.4,'#162027');rect(x,y-.7,1.5,.35,light);}}
   else{pod(wx,y,11,2.2,mid);seam([[wx-6,y*1.04],[wx+7,y*.90]],paint,.9);}
  }
  bevel(mirror(a.body),mid,1.8,.86);
  const [x,l,w]=a.cockpit;
  bevel([[x+l/2+2,0],[x+l/2-2,-w-1.5],[x-l/2,-w-1.5],[x-l/2-3,0],[x-l/2,w+1.5],[x+l/2-2,w+1.5]],dark,1,.78);
  const glass=c.createLinearGradient(x,-w,x,w);[[0,'#0a1b26'],[.27,'#426675'],[.44,'#a6c9cd'],[.49,'#314e58'],[1,'#09121a']].forEach(([p,k])=>glass.addColorStop(p,k));
  path(c,[[x+l/2,0],[x+l/2-2,-w],[x-l/2,-w],[x-l/2-1,0],[x-l/2,w],[x+l/2-2,w]],glass,'#101820',.55);
  const rear=a.body.at(-1)[0];
  for(const side of [-1,1]){
   seam([[rear+7,3*side],[-12,5*side],[x-l/2-5,4*side]],'#11191e',.9);
   seam([[rear+8,2*side],[-12,3.7*side]],tone(mid,.32),.45);
   for(let j=0;j<4;j++){rect(rear+9+j*3,1.7*side-.7,1.8,1.4,'#0c1218');rect(rear+9+j*3,1.7*side-.7,1.5,.45,light);}
   rect(x-l/2-4,3.8*side-.55,2.4,1.1,color);
  }
  c.restore();
 }
 // RC177: original superior-civilization fleet, rendered once into the sprite cache.
 // All hulls retain the existing +X nose orientation and physical bounds.
 const superiorFleet177=Object.freeze({
 phoenix:{h:[[25,0],[15,9],[-8,12],[-22,4],[-22,0]],w:[[7,7],[-3,15],[-21,19],[-15,8]],core:[3,0,7,5],jets:[[-19,6]],role:'seed',energy:'#6ddfff'},
 yamato:{h:[[32,0],[20,8],[-11,11],[-27,6],[-29,0]],w:[[18,7],[6,23],[-17,27],[-27,17],[-10,11]],core:[8,0,8,5],jets:[[-25,17],[-25,6]],role:'blade',energy:'#7ec8ff'},
 defcom:{h:[[30,0],[16,8],[-8,11],[-26,7],[-29,0]],w:[[21,8],[25,17],[8,25],[-16,24],[-27,12],[-5,9]],core:[6,0,8,5],jets:[[-23,16]],role:'guns',energy:'#ff9a64'},
 liberator:{h:[[33,0],[18,11],[-10,14],[-27,8],[-30,0]],w:[[13,10],[0,28],[-17,30],[-28,22],[-22,12]],core:[9,0,8,6],jets:[[-25,21],[-26,8]],role:'rail',energy:'#6bffe4'},
 piranha:{h:[[40,0],[15,5],[-11,7],[-29,4],[-31,0]],w:[[20,5],[10,12],[-4,24],[-21,29],[-28,21],[-10,10]],core:[12,0,10,3.6],jets:[[-27,16]],role:'fang',energy:'#d7f87b'},
 nostromo:{h:[[32,0],[21,7],[4,13],[-24,12],[-31,0]],w:[[4,8],[-3,18],[-10,28],[-28,28],[-34,18],[-28,9]],core:[10,0,9,5],jets:[[-29,20],[-28,7]],role:'twin',energy:'#66ddff'},
 bigboy:{h:[[29,0],[26,13],[12,20],[-23,19],[-34,8],[-35,0]],w:[[19,13],[15,31],[-11,35],[-32,26],[-35,14],[-19,12]],core:[8,0,8,7],jets:[[-31,24],[-32,10]],role:'cargo',energy:'#ffc56f'},
 leonov:{h:[[39,0],[19,6],[-5,12],[-25,10],[-32,0]],w:[[28,5],[20,17],[1,27],[-20,25],[-30,15],[-18,9]],core:[10,0,8,5],jets:[[-25,16],[-26,6]],role:'orbit',energy:'#8cddff'},
 vengeance:{h:[[39,0],[20,8],[-7,12],[-28,8],[-33,0]],w:[[14,8],[5,15],[-8,30],[-30,33],[-36,23],[-22,10]],core:[12,0,10,5],jets:[[-32,22],[-28,7]],role:'turbine',energy:'#ff9851'},
 goliath:{h:[[29,0],[15,8],[-7,14],[-24,12],[-33,0]],w:[[-18,8],[-14,21],[1,33],[19,37],[35,30],[42,17],[27,22],[13,19],[2,10]],core:[2,0,12,7],jets:[[-27,8]],role:'crescent',energy:'#8af8c3'},
 spearhead:{h:[[46,0],[27,3],[7,6],[-18,8],[-30,4],[-33,0]],w:[[11,5],[-7,13],[-19,32],[-28,35],[-24,16],[-30,7]],core:[15,0,13,3],jets:[[-29,4]],role:'needle',energy:'#80d9ff'},
 aegis:{h:[[33,0],[20,7],[0,13],[-25,11],[-33,0]],w:[[6,9],[3,23],[-12,34],[-27,30],[-35,19],[-22,10]],core:[4,0,10,7],jets:[[-29,22],[-28,7]],role:'medical',energy:'#61ffae'},
 citadel:{h:[[36,0],[32,13],[19,22],[-19,23],[-36,15],[-41,0]],w:[[27,15],[26,30],[7,37],[-22,36],[-40,28],[-43,17],[-25,12]],core:[12,0,10,9],jets:[[-38,26],[-36,13]],role:'fortress',energy:'#86caff'}
 });
 function superiorHull177(c,id,color){
  const a=superiorFleet177[id];if(!a)return industrialHull(c,id,color);
  const e=a.energy,paint=/^#[0-9a-f]{6}$/i.test(color)?color:e;
  const tau=Math.PI*2,half=(p,s)=>p.map(([x,y])=>[x,y*s]),mirror=p=>p.concat(p.slice(1,-1).reverse().map(([x,y])=>[x,-y]));
  function shape(p,fill,stroke,w=.7){path(c,p,fill,stroke,w);}
  function line(p,col,w=1){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=w;c.stroke();}
  function grad(x,y,u,v,stops){const g=c.createLinearGradient(x,y,u,v);for(const [p,k] of stops)g.addColorStop(p,k);return g;}
  function shell(p,base=false){const cx=p.reduce((n,v)=>n+v[0],0)/p.length,cy=p.reduce((n,v)=>n+v[1],0)/p.length;const q=p.map(([x,y])=>[cx+(x-cx)*.86,cy+(y-cy)*.82]);shape(p,'#050b16','#0b1423',1.5);shape(p,grad(cx-14,cy-15,cx+15,cy+15,[[0,'#fff0bf'],[.24,'#b69b61'],[.53,'#51452f'],[.76,'#c8a96a'],[1,'#241f20']]),'#d6c18a',.48);shape(q,grad(cx-12,cy-13,cx+12,cy+13,[[0,'#8eacb4'],[.15,'#364955'],[.48,'#101b2a'],[.75,'#24394a'],[1,'#070d19']]),'#101927',.8);if(base){const v=q.map(([x,y])=>[cx+(x-cx)*.72,cy+(y-cy)*.64]);shape(v,grad(cx-8,cy-7,cx+9,cy+8,[[0,paint],[.4,'#253849'],[.8,'#121c29'],[1,paint]]),'#acb9c6',.38);}}
  function orb(x,y,rx,ry,accent=e){const g=c.createRadialGradient(x,y,0,x,y,Math.max(rx,ry)*1.7);g.addColorStop(0,accent+'99');g.addColorStop(1,accent+'00');c.fillStyle=g;c.fillRect(x-rx*2,y-ry*2,rx*4,ry*4);c.beginPath();c.ellipse(x,y,rx+1.3,ry+1.3,0,0,tau);c.fillStyle='#101c2d';c.fill();c.strokeStyle='#c9ad72';c.lineWidth=1;c.stroke();c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=grad(x-rx,y-ry,x+rx,y+ry,[[0,'#f5ffff'],[.24,accent],[.6,'#15436b'],[1,'#081426']]);c.fill();c.strokeStyle=accent;c.lineWidth=.8;c.stroke();}
  function rail(p){line(p,e+'40',4.4);line(p,e,1.5);line(p,'#e8fbff',.45);}
  function module(x,y,l,w){shell([[x+l/2,y],[x+l/2-3,y+w],[x-l/2,y+w],[x-l/2-2,y],[x-l/2,y-w],[x+l/2-3,y-w]]);rail([[x-l/2+1,y],[x+l/2-4,y]]);}
  c.save();try{
   for(const side of [-1,1])for(const [x,y] of a.jets){engine(c,x-2,y*side,e);}
   for(const side of [-1,1]){const wing=half(a.w,side);shell(wing,true);const p=wing[0],q=wing[1],r=wing[2];rail([[p[0]-2,p[1]],[q[0],q[1]*.88],[r[0]+2,r[1]*.9]]);
    for(const [x,y] of a.jets){module(x+4,y*side,10,3);line([[x-1,y*side-1.1],[x-1,y*side+1.1]],'#e9ffff',1.5);}
    const sy=side;switch(a.role){
     case 'crescent':rail(half([[-9,19],[2,29],[18,33],[34,26]],sy));module(20,27*sy,16,3);break;
     case 'fortress':module(14,25*sy,22,5);module(-15,30*sy,20,4);orb(-19,20*sy,5,4);break;
     case 'medical':orb(-15,22*sy,7,7);line([[-19,22*sy],[-11,22*sy]],'#ddfff0',2);line([[-15,22*sy-4],[-15,22*sy+4]],'#ddfff0',2);break;
     case 'turbine':orb(-17,22*sy,10,6);rail(half([[1,13],[-11,23],[-28,28]],sy));break;
     case 'needle':rail(half([[2,9],[-11,20],[-23,31]],sy));break;
     case 'orbit':orb(-5,19*sy,7,7);break;
     case 'cargo':for(let j=0;j<3;j++)module(-15+j*9,24*sy,7,4);break;
     case 'twin':module(-14,20*sy,19,5);break;
     case 'guns':module(9,16*sy,23,3);break;
     case 'rail':module(-10,21*sy,22,3);break;
     case 'fang':rail(half([[8,11],[-8,20],[-21,26]],sy));break;
     case 'blade':module(-8,20*sy,18,3);break;
     default:orb(-8,12*sy,3,3);break;
    }
   }
   shell(mirror(a.h),true);const [x,y,rx,ry]=a.core;orb(x,y,rx,ry);for(const side of [-1,1]){const nose=a.h[0][0];rail([[x-rx-4,side*3],[a.h.at(-1)[0]+7,side*2]]);line([[nose-7,side*1.1],[nose-2,0]],'#f3db9c',.65);}
  }finally{c.restore();}
 }
  const luxuryFleet179={
 phoenix:['M26 0 Q4 -22 -22 -12 Q-36 0 -22 12 Q4 22 26 0Z','M-5 -10 Q-26 -28 -34 -13 L-22 -6Z',[[0,0,13,9]]],
 yamato:['M43 0 L10 -8 -30 -12 -34 0 -30 12 10 8Z','M20 -9 L6 -17 -4 -38 -24 -31 -29 -14Z',[[12,0,12,4],[-18,0,7,6]]],
 defcom:['M33 -9 L40 0 33 9 -28 14 -33 0 -28 -14Z','M36 -18 L29 -30 -27 -30 -34 -20 -24 -15Z',[[6,0,11,7]]],
 liberator:['M38 0 Q4 -16 -34 -5 L-34 5 Q4 16 38 0Z','M14 -10 Q4 -37 -32 -33 L-39 -25 Q-9 -25 -10 -12Z',[[9,0,13,5]]],
 piranha:['M45 0 L8 -6 -18 -10 -35 0 -18 10 8 6Z','M19 -9 L37 -31 2 -20 -10 -35 -34 -18 -16 -11Z',[[12,0,11,4]]],
 nostromo:['M31 0 L18 -10 -23 -14 -33 0 -23 14 18 10Z','M14 -14 Q0 -44 -25 -35 Q-44 -29 -33 -15 L-12 -12Z',[[8,0,10,6],[-16,-24,10,6],[-16,24,10,6]]],
 bigboy:['M30 -19 L40 -9 40 9 30 19 -31 19 -42 10 -42 -10 -31 -19Z','M18 -21 L8 -38 -29 -38 -43 -26 -32 -21Z',[[17,0,11,8],[-19,0,9,7]]],
 leonov:['M43 0 L12 -8 -20 -11 -34 0 -20 11 12 8Z','M14 -11 Q34 -30 6 -39 Q-25 -45 -36 -17 L-24 -14 Q-14 -30 6 -27 Q17 -24 8 -12Z',[[10,0,11,5],[-5,-19,5,5],[-5,19,5,5]]],
 vengeance:['M44 0 Q14 -14 -9 -11 L-35 -5 -35 5 -9 11 Q14 14 44 0Z','M19 -10 L-10 -39 -38 -31 -22 -18 -37 -9 -16 -9Z',[[15,0,11,5],[-17,-22,8,6],[-17,22,8,6]]],
 goliath:['M34 0 Q18 -15 -8 -17 L-35 -8 -35 8 -8 17 Q18 15 34 0Z','M-8 -14 Q-33 -25 -35 -38 Q-5 -46 23 -35 L40 -19 Q12 -29 -6 -22 L-22 -18Z',[[0,0,15,9]]],
 spearhead:['M48 0 L10 -4 -16 -8 -36 -3 -36 3 -16 8 10 4Z','M2 -6 L-12 -36 -34 -43 -26 -19 -36 -8 -18 -7Z',[[16,0,15,3]]],
 aegis:['M33 0 Q17 -18 -13 -16 Q-35 -12 -35 0 Q-35 12 -13 16 Q17 18 33 0Z','M9 -15 Q16 -32 -5 -39 Q-28 -42 -37 -25 L-24 -16Z',[[0,0,12,8],[-9,-27,8,8],[-9,27,8,8]]],
 citadel:['M39 -14 L43 -7 43 7 39 14 13 25 -26 24 -43 12 -43 -12 -26 -24 13 -25Z','M29 -20 L20 -40 -28 -42 -46 -32 -41 -20 -15 -25Z',[[11,0,13,11],[-22,0,8,8]]]
 };
 function luxuryHull179(c,id,color){
 const a=luxuryFleet179[id];if(!a||typeof Path2D!=='function')return superiorHull177(c,id,color);
 const [body,wing,cores]=a,e=superiorFleet177[id].energy,paint=/^#[0-9a-f]{6}$/i.test(color)?color:e;
 function grad(x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);for(const [v,k] of stops)g.addColorStop(v,k);return g;}
 function shell(d){const p=new Path2D(d);c.save();try{
 c.shadowColor='#02050b';c.shadowBlur=3;c.shadowOffsetY=2;c.fillStyle='#101722';c.fill(p);c.shadowBlur=0;c.shadowOffsetY=0;c.clip(p);
 c.fillStyle=grad(-30,-42,35,40,[[0,'#c2d8df'],[.15,'#526778'],[.31,'#18263a'],[.46,'#080f1c'],[.64,'#3d5269'],[.82,'#152238'],[1,'#050911']]);c.fill(p);
 let seed=119;for(let i=0;i<240;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed/4294967296*96-48;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=seed/4294967296*96-48;c.fillStyle=i%3?'rgba(206,228,239,.08)':'rgba(0,0,0,.19)';c.fillRect(x,y,1.6,.55);}
 c.strokeStyle=grad(-32,-38,35,36,[[0,'#fff6d5'],[.22,'#b89a58'],[.48,'#ffe5a3'],[.72,'#76613c'],[1,'#d7bc7b']]);c.lineWidth=3.4;c.stroke(p);
 c.strokeStyle=paint;c.lineWidth=.8;c.stroke(p);
 }finally{c.restore();}}
 c.save();try{for(const side of [-1,1]){c.save();c.scale(1,side);shell(wing);c.restore();}shell(body);
 for(const [x,y,rx,ry] of cores){c.save();c.translate(x,y);c.shadowColor=e;c.shadowBlur=7;c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.fillStyle=grad(-rx,-ry,rx,ry,[[0,'#efffff'],[.18,e],[.49,paint],[.72,'#173c62'],[1,'#081123']]);c.fill();c.shadowBlur=0;c.strokeStyle='#f1db9d';c.lineWidth=1.5;c.stroke();c.beginPath();c.ellipse(-rx*.18,-ry*.18,rx*.46,ry*.38,0,0,Math.PI*2);c.fillStyle='#dffcff';c.globalAlpha=.75;c.fill();c.restore();}
 if(id==='aegis'){c.strokeStyle='#e1fff1';c.lineWidth=2;for(const y of [-27,27]){c.beginPath();c.moveTo(-13,y);c.lineTo(-5,y);c.moveTo(-9,y-4);c.lineTo(-9,y+4);c.stroke();}}
 }finally{c.restore();}
 }
  // RC183 — original Nostromo prototype, actual polygonal 3D geometry baked into a 2D sprite.
 // Local +X is forward; projection preserves the nose direction in flight.
 function nostromoDetail184(c,color,portrait=false,heading=0){
  const faces=[],accent=/^#[0-9a-f]{6}$/i.test(color)?color:'#55c9e0';
  const metals={hull:'#252932',dark:'#10141b',rim:'#d4ae60',gold:'#c69b46',paint:'#bd913e',glass:'#264451',engine:'#a7e5ed',panel:'#a17c37',bronze:'#80602c',ceramic:'#4a4b4b',rubber:'#0b0e13',copper:'#b58b49',white:'#d4c8a3'};
  const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const avg=vs=>vs.reduce((a,v)=>a.map((x,i)=>x+v[i]/vs.length),[0,0,0]);
  const view=portrait?[.40,.58,1]:[.14,.31,1],light=[.38,-.52,.76],ca=Math.cos(heading),sa=Math.sin(heading);
  // RC186: rear span reduced 22%; transition to the unchanged pointed nose.
  const taper186=x=>.78+.22*Math.max(0,Math.min(1,(x+6)/28));
  const shape186=v=>[v[0],v[1]*taper186(v[0]),v[2]];
  const rotate=v=>{const [x,y,z]=shape186(v);return [x*ca-y*sa,x*sa+y*ca,z];};
  const project=v=>[v[0]-view[0]*v[2],.92*(v[1]-view[1]*v[2])];
  function shade(hex,l){return '#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*l))).toString(16).padStart(2,'0')).join('');}
  function add(vs,material,center){vs=vs.map(rotate);center=rotate(center);let n=cross(sub(vs[1],vs[0]),sub(vs[2],vs[0])),m=Math.hypot(...n);if(m<.001)return;n=n.map(x=>x/m);const mid=avg(vs);if(dot(n,sub(mid,center))<0){vs=vs.slice().reverse();n=n.map(x=>-x);}if(dot(n,view)<=.001)return;faces.push({vs,n,mid,depth:dot(mid,view),material});}
  function solid(rings,material,select){
   const center=avg(rings.flat());for(let i=0;i<rings.length-1;i++)for(let j=0;j<rings[i].length;j++){const k=(j+1)%rings[i].length;add([rings[i][j],rings[i+1][j],rings[i+1][k],rings[i][k]],select?.(i,j)||material,center);}add(rings[0],material,center);add(rings.at(-1),material,center);
  }
  function ring(x,y,z,ry,rz,n=8){return Array.from({length:n},(_,i)=>{const a=(i+.5)*Math.PI*2/n;return [x,y+Math.cos(a)*ry,z+Math.sin(a)*rz];});}
  function hull(r,material,select){solid(r.map(v=>ring(...v)),material,select);}
  function prism(points,z0,z1,material){solid([points.map(([x,y])=>[x,y,z0]),points.map(([x,y])=>[x,y,z1])],material);}
  function fin(x,y,side){const pts=[[-22,y,5],[-12,y,6],[0,y,20],[-8,y,25],[-25,y,9]];solid([pts.map(v=>[v[0],v[1]-side*1.4,v[2]]),pts.map(v=>[v[0],v[1]+side*1.4,v[2]])],'paint');}
  // RC185: a single dominant arrowhead fuselage, short swept rear wings,
  // and transverse engine housings rather than three parallel hulls.
  const section=(x,w,z0,z1)=>[[x,-w*.72,z0],[x,-w,z0+1.1],[x,-w*.72,z1-1.2],[x,0,z1],[x,w*.72,z1-1.2],[x,w,z0+1.1],[x,w*.72,z0],[x,0,z0-1]];
  solid([section(-34,8,1,9),section(-24,15,0,13),section(-6,13,0,12),section(12,10,0,10),section(28,6,0,6),section(46,2.5,.4,2.8),section(53,.45,.5,1.3)],'dark',(i,j)=>i>=3?(j===2||j===3?'paint':j===1||j===4?'panel':'dark'):j===2||j===3?'hull':j===1||j===4?'panel':'dark');
  // Narrow raised cockpit, not a broad luminous cylinder.
  solid([section(-14,4.8,10,13),section(-6,5.5,11,16),section(5,4.2,10,14),section(15,1.8,8,10)],'glass',(i,j)=>j===2||j===3?'glass':'dark');
  // Single tall dorsal fin, aft of cockpit.
  const dorsal=[[-28,0,9],[-10,0,12],[-17,0,28],[-23,0,29],[-27,0,15]];
  solid([dorsal.map(v=>[v[0],v[1]-1.5,v[2]]),dorsal.map(v=>[v[0],v[1]+1.5,v[2]])],'dark',(i,j)=>j===2?'paint':'panel');
  for(const side of [-1,1]){
   const y=side*22;
   // Backward-pointing shoulders, with an integrated root and compact wing-tip.
   const wing=[[9,side*7],[-7,side*16],[-24,side*32],[-38,side*35],[-33,side*23],[-23,side*12]];
   prism(wing,0,4,'dark');
   prism([[3,side*9],[-9,side*17],[-26,side*30],[-34,side*31],[-29,side*23],[-20,side*13]],4,7,'hull');
   prism([[-10,side*17],[-24,side*29],[-31,side*29],[-22,side*20]],7,8,'panel');
   // Stubby engine pods on the rear wing; bright forward intake, dark rear exhaust.
   hull([[-36,y,5,4.5,4],[-30,y,6,6.8,5.5],[-18,y,6,7,6],[-12,y,6,6,5],[-10,y,6,4.2,4]],'dark',(i,j)=>i===2?'rim':j===1||j===2?'hull':'dark');
   hull([[-12,y,6,4.4,4],[-9,y,6,3.7,3.6]],'engine');
   hull([[-38,y,5,3.4,3.1],[-35,y,5,4.2,3.7]],'rubber');
   hull([[-40,y,5,2,2],[-38,y,5,2.8,2.8]],'engine');
   // Forward-leaning thin auxiliary fin and exposed weapon rails.
   const blade=[[-27,side*26,6],[-13,side*22,9],[-2,side*18,20],[-18,side*21,13]];
   solid([blade,blade.map(v=>[v[0],v[1]+side*.95,v[2]])],'dark');
   hull([[-22,side*11,10,1.5,1.5],[-3,side*10,9,1.35,1.35],[16,side*7,6,1,1]],'dark',(i,j)=>j===1?'rim':'dark');
   prism([[-22,side*13],[-14,side*15],[-9,side*12],[-16,side*10]],9,10,'paint');
   prism([[10,side*7],[23,side*5],[34,side*2],[23,side*3]],5,6,'panel');
   for(let j=0;j<3;j++){const x=-28+j*4;prism([[x,side*19],[x+1.2,side*19],[x+1.2,side*23],[x,side*23]],11.6,12.4,'rubber');}
  }
  c.save();try{
   if(portrait)c.rotate(.45);
   // Subtle rear bloom stays underneath the geometry.
   for(const side of [-1,1]){const [x,y]=project(rotate([-10,side*22,6])),g=c.createRadialGradient(x,y,0,x,y,9);g.addColorStop(0,'#d9ffff88');g.addColorStop(.28,'#5ceeff48');g.addColorStop(1,'#32bfff00');c.fillStyle=g;c.fillRect(x-9,y-9,18,18);}
   faces.sort((a,b)=>a.depth-b.depth);
   for(const f of faces){const p=f.vs.map(project),base=metals[f.material]||metals.hull,lum=Math.max(.37,Math.min(1.55,.70+Math.max(0,dot(f.n,light))*.83)),glowing=f.material==='engine'||f.material==='glass';
    const g=c.createLinearGradient(p[0][0],p[0][1],p[2][0],p[2][1]);const gilded=['paint','panel','rim','gold','copper'].includes(f.material);g.addColorStop(0,shade(base,glowing?1.22:gilded?lum*1.46:lum*1.26));g.addColorStop(.30,shade(base,gilded?lum*1.18:lum));g.addColorStop(.64,shade(base,glowing?.95:lum*.86));g.addColorStop(1,shade(base,glowing?.65:lum*.52));path(c,p,g,glowing?'#8ed3dd':gilded?'#44341b':'#090c12',.45);
    const center=project(f.mid);
    if(!glowing&&f.vs.length===4){const e0=p[0],e1=p[1];c.beginPath();c.moveTo(e0[0]*.87+center[0]*.13,e0[1]*.87+center[1]*.13);c.lineTo(e1[0]*.87+center[0]*.13,e1[1]*.87+center[1]*.13);c.strokeStyle=shade(base,Math.min(1.6,lum*1.45));c.lineWidth=.45;c.stroke();}
    if(f.material==='paint'||f.material==='panel'){c.save();c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();c.fillStyle='rgba(215,231,242,.13)';for(let j=0;j<7;j++)c.fillRect(center[0]-5+j*1.7,center[1]-3+(j%3)*2,.9,.5);c.restore();}
   }
  }finally{c.restore();}
 }
  function goliathMesh188(c,color,portrait=false,heading=0){
  const faces=[],accent=/^#[0-9a-f]{6}$/i.test(color)?color:'#55c9e0';
  const metals={hull:'#262a30',dark:'#101318',rim:'#c6a057',gold:'#b58c40',paint:'#353a40',glass:'#233f4a',engine:'#a7e5ed',panel:'#99773a',bronze:'#71552c',ceramic:'#4a4b4b',rubber:'#090c10',copper:'#ad8141',white:'#c5b99a',graphite:'#20252b',titanium:'#454d57',bevel:'#646a70',goldEdge:'#bc934e',optic:'#60b9c9',recess:'#0b1016'};
  const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const avg=vs=>vs.reduce((a,v)=>a.map((x,i)=>x+v[i]/vs.length),[0,0,0]);
  const view=portrait?[.40,.58,1]:[.14,.31,1],light=[.38,-.52,.86],ca=Math.cos(heading),sa=Math.sin(heading);
  // RC194: taper only the aft body, engines and fins; leave the claws untouched.
  const rearWidth194=x=>1-.20*Math.max(0,Math.min(1,(-x-30)/40));
  const rotate=v=>{const x=v[0],y=v[1]*rearWidth194(x);return [x*ca-y*sa,x*sa+y*ca,v[2]];};
  const project=v=>[v[0]-view[0]*v[2],.92*(v[1]-view[1]*v[2])];
  function shade(hex,l){return '#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*l))).toString(16).padStart(2,'0')).join('');}
  function add(vs,material,center){vs=vs.map(rotate);center=rotate(center);let n=cross(sub(vs[1],vs[0]),sub(vs[2],vs[0])),m=Math.hypot(...n);if(m<.001)return;n=n.map(x=>x/m);const mid=avg(vs);if(dot(n,sub(mid,center))<0){vs=vs.slice().reverse();n=n.map(x=>-x);}if(dot(n,view)<=.001)return;faces.push({vs,n,mid,depth:dot(mid,view),material});}
  function solid(rings,material,select){
   const center=avg(rings.flat());for(let i=0;i<rings.length-1;i++)for(let j=0;j<rings[i].length;j++){const k=(j+1)%rings[i].length;add([rings[i][j],rings[i+1][j],rings[i+1][k],rings[i][k]],select?.(i,j)||material,center);}add(rings[0],material,center);add(rings.at(-1),material,center);
  }
  function ring(x,y,z,ry,rz,n=8){return Array.from({length:n},(_,i)=>{const a=(i+.5)*Math.PI*2/n;return [x,y+Math.cos(a)*ry,z+Math.sin(a)*rz];});}
  function hull(r,material,select){solid(r.map(v=>ring(...v)),material,select);}
  function prism(points,z0,z1,material){solid([points.map(([x,y])=>[x,y,z0]),points.map(([x,y])=>[x,y,z1])],material);}
  // RC200: layered articulated chassis and separate blade modules.
  const section=(x,w,z0,z1)=>[[x,-w*.70,z0],[x,-w,z0+2],[x,-w*.78,z1-2],[x,0,z1],[x,w*.78,z1-2],[x,w,z0+2],[x,w*.70,z0],[x,0,z0-.7]];
  const shell=(p,z0,z1,mat='hull',inset=.18)=>{
   const cx=p.reduce((a,v)=>a+v[0]/p.length,0),cy=p.reduce((a,v)=>a+v[1]/p.length,0);
   solid([p.map(([x,y])=>[x,y,z0]),p.map(([x,y])=>[x,y,z0+(z1-z0)*.24]),p.map(([x,y])=>[x+(cx-x)*inset,y+(cy-y)*inset,z1])],mat,(i,j)=>i===1?(j%3===0?'bevel':'titanium'):'recess');
  };
  const tube=(x,y,z,r,h,mat)=>{const rings=[z,z+h].map(k=>Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return [x+Math.cos(a)*r,y+Math.sin(a)*r,k];}));solid(rings,mat,(i,j)=>j%3===0?'bevel':mat);};
  solid([section(-81,2.2,1,5.5),section(-70,4.1,0,8),section(-57,6.2,0,11),section(-40,8,0,13),section(-26,10.6,0,16),section(-14,11.6,0,18),section(-2,8,1,13),section(12,4.5,2,8),section(18,.8,4,5)],'recess',(i,j)=>j===2||j===3?'graphite':'dark');
  shell([[-69,-3],[-49,-6],[-31,-7],[-37,0],[-31,7],[-49,6],[-69,3]],7,13,'graphite');
  shell([[-43,-6],[-28,-9],[-9,-7],[-2,0],[-9,7],[-28,9],[-43,6]],12,18,'hull');
  shell([[-30,-3.8],[-19,-5],[-7,-2.5],[0,0],[-7,2.5],[-19,5],[-30,3.8]],17,21,'glass',.12);
  shell([[-57,-2.5],[-43,-2],[-32,0],[-43,2],[-57,2.5]],12,15,'titanium');
  const dorsal=[[-73,0,6],[-53,0,14],[-37,0,14],[-44,0,30],[-24,0,19],[-11,0,13]];
  // Triangular dorsal blades are convex sections rather than one concave polygon.
  for(let i=1;i<dorsal.length-1;i++){const t=[dorsal[0],dorsal[i],dorsal[i+1]];solid([t.map(v=>[v[0],v[1]-1.1,v[2]]),t.map(v=>[v[0],v[1]+1.1,v[2]])],'graphite',(i,j)=>j===0?'bevel':'dark');}
  const arm=[[-26,9,5.4,7,4.8],[-19,18,6.1,6.7,4.5],[-10,26,5.8,5.6,4], [3,32,5.3,4.7,3.5],[17,34,4.8,4.4,3.2],[30,31,4.3,4.1,2.8],[43,25,3.5,3.5,2.4],[55,18,2.0,2.6,1.5],[66,7,.15,1.2,.18]];
  for(const side of [-1,1]){
   const rings=arm.map(([x,y,w,z,h],i)=>{const p=arm[Math.max(0,i-1)],q=arm[Math.min(arm.length-1,i+1)],dx=q[0]-p[0],dy=side*(q[1]-p[1]),l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;return Array.from({length:8},(_,j)=>{const t=(j+.5)*Math.PI/4;return [x+nx*Math.cos(t)*w,side*y+ny*Math.cos(t)*w,z+Math.sin(t)*h];});});
   const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
   for(let i=0;i<rings.length-1;i++){
    const A=rings[i],B=rings[i+1],mid=avg([...A,...B]);
    // narrow dark inner spar supports armor plates separated by recesses.
    const rib=(t,scale,lift=0)=>A.map((v,j)=>{const p=mix(v,B[j],t),q=avg(A.map((u,k)=>mix(u,B[k],t)));return [q[0]+(p[0]-q[0])*scale,q[1]+(p[1]-q[1])*scale,q[2]+(p[2]-q[2])*scale+lift];});
    solid([rib(0,.74),rib(1,.74)],'recess');
    solid([rib(.07,.86),rib(.21,1.07,.4),rib(.76,1.03,.6),rib(.93,.87)],i%3===0?'titanium':'graphite',(k,j)=>k===0||k===2?'bevel':j===1||j===2?'hull':'graphite');
    if(i<6){const p=arm[i],q=arm[i+1],x=p[0]+(q[0]-p[0])*.47,y=side*(p[1]+(q[1]-p[1])*.47),z=(p[3]+q[3]+p[4]+q[4])*.5+.8;
     shell([[x-2.5,y-side*1.8],[x+2,y-side*1.6],[x+2.8,y+side*.2],[x-1.7,y+side*.5]],z,z+.6,i%2?'optic':'goldEdge',.08);}
   }
   // Articulated shoulder bearings, undercut struts, secondary spikes.
   tube(-23,side*13,8,6.2,3,'titanium');tube(-23,side*13,11,4.6,2,'recess');tube(-23,side*13,13,2.3,1.2,'optic');
   shell([[-34,side*5],[-32,side*17],[-24,side*24],[-14,side*14],[-18,side*7]],6,11,'hull');
   shell([[-35,side*12],[-49,side*26],[-35,side*23],[-20,side*16]],4,8,'graphite');
   shell([[-48,side*9],[-71,side*21],[-61,side*12],[-31,side*8]],4,8,'graphite');
   shell([[-13,side*24],[-20,side*39],[-3,side*32],[-1,side*26]],3,7,'hull');
   shell([[22,side*31],[43,side*39],[37,side*29]],2.5,5.8,'titanium',.12);
   shell([[44,side*24],[65,side*26],[55,side*17]],2,4.2,'graphite',.10);
   // Angular integrated engine banks with bright thrust nozzles.
   const y=side*12;
   hull([[-76,y,5,2.6,3],[-65,y,6,3.5,4],[-47,y,7,4.5,4.5],[-29,y,8,3.6,4]],'dark',(i,j)=>j===1?'titanium':j===2?'graphite':'recess');
   hull([[-79,y,5,2.4,2.5],[-76,y,5,3,3]],'engine');
   hull([[-73,side*7,6,1.5,1.9],[-52,side*7,7,2,2.6],[-37,side*7,8,1.5,2]],'hull');
   for(let i=0;i<5;i++){const x=-65+i*5,z=9+i*.48;shell([[x-1.5,y-1.8],[x+.2,y-1.8],[x+1,y+1.8],[x-.7,y+1.8]],z,z+.8,i%2?'recess':'bevel',.08);}
   shell([[-62,side*3],[-48,side*5],[-38,side*4],[-50,side*3]],13,13.6,'goldEdge',.06);
   shell([[-42,side*8],[-30,side*10],[-25,side*8],[-36,side*6]],14,15,'optic',.08);
   hull([[1,side*30,7,1.5,1.6],[14,side*34,8,1.7,1.7],[31,side*31,6,1,1]],'titanium');
   hull([[31,side*31,6,1.1,1.1],[42,side*26,5,.4,.4]],'recess');
  }
  c.save();try{
   if(portrait){c.rotate(.38);c.scale(.73,.73);}
   // Subtle rear bloom stays underneath the geometry.
   for(const side of [-1,1]){const [x,y]=project(rotate([-79,side*12,5])),g=c.createRadialGradient(x,y,0,x,y,9);g.addColorStop(0,'#d9ffff88');g.addColorStop(.28,'#5ceeff48');g.addColorStop(1,'#32bfff00');c.fillStyle=g;c.fillRect(x-9,y-9,18,18);}
   faces.sort((a,b)=>a.depth-b.depth);
   for(const f of faces){const p=f.vs.map(project),base=metals[f.material]||metals.hull,lum=Math.max(.43,Math.min(1.68,.78+Math.max(0,dot(f.n,light))*.94)),glowing=f.material==='engine'||f.material==='glass'||f.material==='optic';
    const g=c.createLinearGradient(p[0][0],p[0][1],p[2][0],p[2][1]);const gilded=['panel','rim','gold','copper','goldEdge'].includes(f.material);g.addColorStop(0,shade(base,glowing?1.22:gilded?lum*1.46:lum*1.26));g.addColorStop(.30,shade(base,gilded?lum*1.18:lum));g.addColorStop(.64,shade(base,glowing?.95:lum*.86));g.addColorStop(1,shade(base,glowing?.65:lum*.52));path(c,p,g,glowing?'#8ed3dd':gilded?'#634a26':f.material==='bevel'?'#707881':'#090c12',gilded?.35:.42);
    const center=project(f.mid);
    // RC199: restrained cool specular reflection on titanium, without recoloring the gold trim.
    if(!glowing&&!gilded&&f.material!=='recess'&&f.material!=='rubber'&&f.vs.length===4){const spec=Math.pow(Math.max(0,dot(f.n,light)),4);if(spec>.08){const e=p[0],q=p[3];c.beginPath();c.moveTo(e[0]*.94+center[0]*.06,e[1]*.94+center[1]*.06);c.lineTo(q[0]*.94+center[0]*.06,q[1]*.94+center[1]*.06);c.strokeStyle='rgba(154,200,220,'+Math.min(.55,spec*.42)+')';c.lineWidth=.45;c.stroke();}}
    if(!glowing&&f.vs.length===4){const e0=p[0],e1=p[1];c.beginPath();c.moveTo(e0[0]*.87+center[0]*.13,e0[1]*.87+center[1]*.13);c.lineTo(e1[0]*.87+center[0]*.13,e1[1]*.87+center[1]*.13);c.strokeStyle=shade(base,Math.min(1.6,lum*1.45));c.lineWidth=.45;c.stroke();}
    if(f.material==='paint'||f.material==='panel'){c.save();c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();c.fillStyle='rgba(215,231,242,.13)';for(let j=0;j<7;j++)c.fillRect(center[0]-5+j*1.7,center[1]-3+(j%3)*2,.9,.5);c.restore();}
   }
  }finally{c.restore();}
 }

 // RC216: compact original capsule and crescent-wing fighter. +X is forward.
 function starterHull216(c,id,color,classic=false){
  const egg=id==='phoenix',accent=/^#[0-9a-f]{6}$/i.test(color)?color:(egg?'#ab3038':'#abb8c6'),tau=2*Math.PI;
  const grad=(x,y,X,Y,stops)=>{const g=c.createLinearGradient(x,y,X,Y);for(const [k,v] of stops)g.addColorStop(k,v);return g;};
  const metal=grad(-28,-26,30,26,[[0,'#e5edf3'],[.18,'#8293a2'],[.34,'#354451'],[.52,'#15202b'],[.68,'#adbcc9'],[.84,'#536374'],[1,'#202a34']]);
  const dark=grad(-24,-22,22,23,[[0,'#6d7b88'],[.29,'#303b48'],[.55,'#0c141e'],[.79,'#354453'],[1,'#090f16']]);
  const paint=grad(-22,-20,24,24,[[0,egg?'#ffb6ac':'#edf8ff'],[.23,accent],[.5,egg?'#54121b':'#40515f'],[.72,accent],[1,'#17222c']]);
  const glass=grad(-7,-12,19,13,[[0,'#f4fdff'],[.15,'#9bbccc'],[.30,'#334c61'],[.54,'#101b29'],[.73,'#30516c'],[1,'#080d16']]);
  function shape(d,fill,stroke='#101720',w=1){const p=new Path2D(d);c.fillStyle=fill;c.fill(p);if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p);}return p;}
  function line(d,col,w=1){c.lineWidth=w;c.strokeStyle=col;c.stroke(new Path2D(d));}
  function ellipse(x,y,rx,ry,fill,stroke,w=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}}
  function lamp(x,y,l=4,w=1.4){c.save();c.shadowColor='#55cfff';c.shadowBlur=classic?1:3;c.fillStyle='#60d9ff';c.fillRect(x,y-w/2,l,w);c.shadowBlur=0;c.fillStyle='#e6ffff';c.fillRect(x+.5,y-.3,Math.max(1,l-1),.6);c.restore();}
  function rivet(x,y){ellipse(x,y,.7,.7,'#17212a','#b1bec9',.35);}
  function vents(x,y,n){for(let j=0;j<n;j++){c.fillStyle='#080e16';c.fillRect(x+j*2.6,y,1.7,4);c.fillStyle='#71808c';c.fillRect(x+j*2.6,y,1.7,.5);}}
  function enginePod(x,y,len,width){shape('M'+(x-len)+' '+(y-width)+' L'+(x+len-3)+' '+(y-width)+' L'+(x+len)+' '+y+' L'+(x+len-3)+' '+(y+width)+' L'+(x-len)+' '+(y+width)+'Z',metal);c.fillStyle='#101720';c.fillRect(x-len,y-width+1,4,2*width-2);lamp(x-len+.6,y,2,width*.85);line('M'+(x-len+5)+' '+(y-width+1)+' V'+(y+width-1),'#141b24',1.2);}
  c.save();try{
  if(egg){
   for(const side of [-1,1]){c.save();c.scale(1,side);
    shape('M6 8 Q5 14 -2 20 L-16 20 Q-21 19 -20 14 L-12 8Z',metal);
    shape('M-2 15 L-3 19 -14 19 -16 15Z',paint);
    line('M-12 9 L-12 16 -5 16','#cbd6df',.9);rivet(-17,17);
    enginePod(13,10,9,3.3);lamp(18,10,3,1.4);c.restore();}
   shape('M-20 -9 L-28 -8 -30 -4 -30 4 -28 8 -20 9Z',metal);
   for(let j=0;j<3;j++)line('M'+(-27+j*2)+' -7 V7','#25313d',.85);
   lamp(-29,-3,3,2);lamp(-29,3,3,2);
   shape('M29 0 C29 -9 17 -17 1 -17 C-14 -17 -24 -10 -25 0 C-24 10 -14 17 1 17 C17 17 29 9 29 0Z',paint,'#0b1119',1.6);
   shape('M-23 -8 Q-17 -15 -6 -15 L-2 -12 -9 -8 -9 8 -2 12 -6 15 Q-17 15 -23 8Z',dark);
   for(const side of [-1,1]){c.save();c.scale(1,side);
    shape('M-1 12 Q10 14 20 8 L24 5 26 7 Q16 16 2 16Z',metal);
    line('M-19 9 Q-11 15 -4 13','#d3b4aa',.75);vents(-17,4,3);rivet(-5,14);rivet(13,12);lamp(20,6,4);c.restore();}
   shape('M23 0 C21 -9 11 -12 3 -11 C-6 -10 -10 -6 -10 0 C-10 6 -6 10 3 11 C11 12 21 9 23 0Z',metal,'#0a111c',1);
   shape('M20 0 C18 -7 10 -9 3 -9 C-4 -8 -7 -5 -7 0 C-7 5 -4 8 3 9 C10 9 18 7 20 0Z',glass,'#101c27',.85);
   line('M-3 -6 Q7 -11 16 -4','#e0f6ff',.8);line('M20 -6 L24 -3 26 0','#dfe7ed',.7);
  }else{
   for(const side of [-1,1]){c.save();c.scale(1,side);
    shape('M19 6 C20 12 28 21 35 29 L30 32 Q5 35 -15 25 L-27 18 -32 11 -18 7Z',dark,'#0a1018',1.6);
    shape('M16 9 L29 25 33 29 Q11 31 -10 23 L-24 15 -17 11Z',metal);
    shape('M20 12 L29 25 31 28 12 27 -5 22 -12 16Z',paint);
    shape('M-10 17 L-4 25 -16 24 -26 18 -28 13 -20 12Z',dark);
    line('M-23 15 L-11 22 11 28 29 29','#d0dfeb',.9);
    line('M4 18 L11 23 24 26','#6ce6ff',1.3);line('M23 17 L29 26','#e2f9ff',.65);
    enginePod(-18,10,13,5.3);enginePod(-18,19,10,4.4);
    vents(-15,17,4);rivet(15,25);rivet(-8,24);lamp(7,23,6);lamp(25,28,4);c.restore();}
   shape('M41 0 L27 -6 17 -11 -7 -13 -25 -9 -33 -5 -34 5 -25 9 -7 13 17 11 27 6Z',metal,'#080e17',1.5);
   shape('M36 0 L23 -4 13 -8 -8 -9 -23 -6 -28 -3 -28 3 -23 6 -8 9 13 8 23 4Z',dark);
   for(const side of [-1,1]){c.save();c.scale(1,side);
    shape('M36 1 L24 5 13 9 -9 11 -21 8 -15 6 5 7 22 4Z',paint);
    line('M30 2 L16 6 0 8','#dce9f3',.85);lamp(24,4,5);lamp(-12,7,6);vents(-22,2,4);rivet(-4,10);rivet(14,8);c.restore();}
   shape('M24 0 L17 -6 -1 -6 -7 0 -1 6 17 6Z',metal);
   shape('M20 0 L15 -4.6 0 -4.6 -4 0 0 4.6 15 4.6Z',glass,'#111b27',.75);
   line('M1 -3 L14 -3 17 -1','#def8ff',.85);lamp(31,0,5,1.6);
  }
  }finally{c.restore();}
 }
 let leonovHalo216=null;
 function drawLeonovAura216(c,t,detail=1){
  if(!leonovHalo216){const a=root.document.createElement('canvas');a.width=a.height=256;const x=a.getContext('2d');if(!x)return;const gr=x.createRadialGradient(128,128,22,128,128,127);[[0,'rgba(20,100,255,0)'],[.32,'rgba(20,120,255,.16)'],[.53,'rgba(35,170,255,.46)'],[.67,'rgba(45,198,255,.36)'],[.84,'rgba(15,105,255,.12)'],[1,'rgba(0,80,255,0)']].forEach(([p,v])=>gr.addColorStop(p,v));x.fillStyle=gr;x.fillRect(0,0,256,256);leonovHalo216=a;}
  const pulse=1+.045*Math.sin(t*.004);c.save();c.scale(pulse,pulse);c.globalCompositeOperation='lighter';c.globalAlpha=.95;c.drawImage(leonovHalo216,-81,-72,162,144);
  for(let j=0;j<3;j++){c.save();c.rotate(t*.00085*(j===1?-.8:1)+j*Math.PI*2/3);const rx=53+j*4,ry=43+j*3,start=.24,end=start+Math.PI*(j===2?.75:1.36);c.beginPath();c.ellipse(0,0,rx,ry,0,start,end);c.globalAlpha=.22;c.strokeStyle='#157dff';c.lineWidth=7;c.stroke();c.globalAlpha=.72;c.strokeStyle='#42cfff';c.lineWidth=2.8;c.stroke();c.globalAlpha=.92;c.strokeStyle='#b5f7ff';c.lineWidth=.8;c.stroke();c.restore();}
  const count=detail>.25?12:6;for(let j=0;j<count;j++){const a=t*.0015*(j%2?1:-1)+j*Math.PI*2/count,r=1.5+.5*Math.sin(t*.005+j);c.globalAlpha=.50+.45*Math.sin(t*.004+j)**2;c.fillStyle='#89eaff';c.beginPath();c.arc(Math.cos(a)*60,Math.sin(a)*49,r,0,2*Math.PI);c.fill();}c.restore();
 }

 // RC105: provisional Cyborg Carbonite vector hull (+X forward, Goliath-proportional scale).
 function cyborgHull105(c,color,portrait=false){
  const accent=/^#[0-9a-f]{6}$/i.test(color)?color:'#56dcff',tau=Math.PI*2;
  const grad=(x,y,X,Y,stops)=>{const g=c.createLinearGradient(x,y,X,Y);for(const [k,v] of stops)g.addColorStop(k,v);return g;};
  const carbon=grad(-38,-34,42,34,[[0,'#7b8c9d'],[.18,'#3a4654'],[.38,'#1b232e'],[.52,'#0c121a'],[.72,'#2d3948'],[1,'#090e15']]);
  const plate=grad(-32,-28,36,28,[[0,'#aebcc9'],[.22,'#506173'],[.5,'#19232f'],[.76,'#445566'],[1,'#101822']]);
  const trim=grad(-30,-24,34,24,[[0,'#d4e4ef'],[.26,accent],[.55,'#162b3b'],[.82,accent],[1,'#0c1620']]);
  const glass=grad(8,-6,25,6,[[0,'#e8fcff'],[.25,accent],[.62,'#193647'],[1,'#071019']]);
  const line=(pts,col,w=1)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=w;c.stroke();};
  c.save();try{
   if(portrait){c.rotate(-.26);c.scale(.92,.92);}
   engine(c,-37,0,accent);
   for(const side of [-1,1]){
    engine(c,-35,14*side,accent);
    path(c,[[-26,7*side],[-18,22*side],[-4,33*side],[17,37*side],[38,29*side],[43,18*side],[31,19*side],[19,22*side],[6,16*side],[-2,9*side]],carbon,'#0a1018',1.4);
    path(c,[[-17,15*side],[-5,27*side],[14,32*side],[33,26*side],[23,22*side],[9,18*side],[-2,12*side]],plate,'#8fa3b5',.75);
    line([[4,18*side],[16,24*side],[31,24*side],[39,20*side]],accent,1.7);
    line([[11,28*side],[26,28*side],[36,24*side]],'#d8f8ff',.7);
    path(c,[[-36,11*side],[-22,10*side],[-19,14*side],[-22,18*side],[-36,17*side]],plate,'#0b121b',1);
    c.fillStyle=accent;c.fillRect(-35,12.6*side-1.2,3.2,2.4);
    c.fillStyle='#e8fcff';c.fillRect(-34.5,12.6*side-.5,2,1);
    for(let j=0;j<4;j++){const vx=-12+j*5,vy=21*side;c.fillStyle='#0a1118';c.fillRect(vx,vy-1.2,2.4,2.4);c.fillStyle='#73879b';c.fillRect(vx,vy-1.2,2.4,.55);}
   }
   path(c,[[31,0],[20,-9],[6,-13],[-17,-14],[-33,-9],[-37,0],[-33,9],[-17,14],[6,13],[20,9]],carbon,'#90a4b6',1.2);
   path(c,[[23,0],[12,-6],[-12,-8],[-27,-4],[-30,0],[-27,4],[-12,8],[12,6]],plate,'#101924',.85);
   path(c,[[16,0],[5,-4],[-14,-4],[-22,0],[-14,4],[5,4]],trim,accent,.65);
   path(c,[[25,0],[17,-4.5],[9,-3.5],[7,0],[9,3.5],[17,4.5]],glass,'#a4d9ec',.65);
   line([[11,-2.2],[19,-2.2],[22,-.5]],'#e8fcff',.85);
   const cg=c.createRadialGradient(-7,0,0,-7,0,10);cg.addColorStop(0,accent+'aa');cg.addColorStop(1,accent+'00');
   c.fillStyle=cg;c.fillRect(-17,-10,20,20);
   c.beginPath();c.ellipse(-7,0,7.5,5.5,0,0,tau);c.fillStyle='#0e1926';c.fill();c.strokeStyle='#8ea4b8';c.lineWidth=.9;c.stroke();
   c.beginPath();c.ellipse(-7,0,5.5,3.8,0,0,tau);c.fillStyle=grad(-11,-3,-3,3,[[0,'#ffffff'],[.28,accent],[.7,'#12415c'],[1,'#07121c']]);c.fill();c.strokeStyle=accent;c.lineWidth=.7;c.stroke();
   for(const side of [-1,1]){c.fillStyle='#9fefff';c.fillRect(29,1.5*side-.5,2.4,1);}
  }finally{c.restore();}
 }
  function sprite(kind,color,angle=0,forceGold=false){const dpr=Math.min(2,Math.max(1,root.devicePixelRatio||1)),theme=forceGold?'gold':(root.ggVisualTheme?.current()||'gold'),directional=theme==='classic'&&kind==='classic-ship-goliath'&&!!root.ggClassicArt?.directionalGoliath,nostromoDirectional=theme!=='classic'&&(kind==='ship-nostromo'||!!goliathKey201(kind)),view=directional||nostromoDirectional?(Math.round((Number.isFinite(angle)?angle:0)*32/(2*Math.PI))%32+32)%32:0,key=theme+':'+kind+':'+color+':'+dpr+(directional||nostromoDirectional?':view'+view:'');if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);return hit;}const size=kind.startsWith('drone')?52:kind==='pet'?62:goliathKey201(kind)?192:nostromoDirectional?132:112,canvas=root.document.createElement('canvas');canvas.width=canvas.height=size*dpr;const c=canvas.getContext('2d');c.scale(dpr,dpr);c.translate(size/2,size/2);if(directional)root.ggClassicArt.directionalGoliath(c,color,view*2*Math.PI/32);else if(kind==='ship-cyborg'||kind==='classic-ship-cyborg')cyborgHull105(c,color,false);else if(/^(?:classic-)?ship-(phoenix|leonov)(?::[^:]+)?$/.test(kind)&&typeof Path2D==='function')starterHull216(c,kind.replace(/^classic-/,'').slice(5).split(':')[0],color,theme==='classic');else if(theme==='classic'&&kind.startsWith('classic-ship-')&&root.ggClassicArt?.pilot)root.ggClassicArt.pilot(c,kind,color,industrialRemaster);else if(theme==='classic'&&kind==='streuner-original'&&root.ggClassicArt?.streuner)root.ggClassicArt.streuner(c,color);else if(theme==='classic'&&kind==='ship-goliath'&&root.ggClassicArt?.goliath)root.ggClassicArt.goliath(c,color);else if(theme==='classic'&&/^classic-(lordakia|saimon)(-|$)/.test(kind)&&root.ggClassicArt?.alien)root.ggClassicArt.alien(c,kind,color);else if(theme==='classic'&&/^classic-(kristallin|kristallon|mordon|devolarium|cubikon)(-|$)/.test(kind)&&root.ggClassicArt?.largeAlien)root.ggClassicArt.largeAlien(c,kind,color);else if(theme==='classic'&&/^classic-(sibelonit|sibelon|lordakium|interceptor|vagrant|marauder|barracuda|saboteur|annihilator|deadly-battleray)(-|$)/.test(kind)&&root.ggClassicArt?.raider)root.ggClassicArt.raider(c,kind,color);else if(theme==='classic'&&kind.startsWith('drone')&&root.ggClassicArt?.vant)root.ggClassicArt.vant(c,kind,color);else if(theme!=='classic'&&/^drone-iris(?::[1-6])?$/.test(kind))iris189(c,color,Number(kind.split(':')[1])||6);else if(kind.startsWith('drone'))drone(c,color,kind);else if(theme==='classic'&&kind==='pet'&&root.ggClassicArt?.pet)root.ggClassicArt.pet(c,color);else if(kind==='pet')pet(c,color);else if(kind==='streuner-original')streunerHull(c,color);else if(['crystal','crystal-elite','scout-npc','claw','wing','armor','cube','pirate'].includes(kind))npcHull(c,kind,color);else if(goliathKey201(kind))goliathMesh188(c,color,false,view*2*Math.PI/32);else if(kind.startsWith('ship-')&&Object.hasOwn(shipProfiles,kind.slice(5))){const id=kind.slice(5);if(theme==='classic')industrialHull(c,id,color);else if(id==='nostromo')nostromoDetail184(c,color,false,view*2*Math.PI/32);else luxuryHull179(c,id,color);}else vessel(c,kind,color);if(theme==='classic'&&!directional)root.ggClassicArt?.finish(c,kind,color,size);const value={canvas,size};if(cache.size>=128)cache.delete(cache.keys().next().value);cache.set(key,value);return value;}
 // RC204: premium VANT artwork, shared by map, shop and hangar.
 const vantArt204=new Map(),vantSkins204=Object.freeze({'#ff3838':'havoc','#398dff':'hercules','#ff8a24':'spartan'});
 function vantKey204(kind,color){const m=/^drone-(iris|apis|zeus)(?::[1-6])?$/.exec(kind);return m?m[1]+'-'+(vantSkins204[color]||'base'):null;}
 function vantTextureUrl204(kind,color){const key=vantKey204(kind,color);return key?'/assets/vant-rc204/'+key+'.webp':null;}
 function vantImage204(kind,color){const key=vantKey204(kind,color);if(!key||typeof root.Image!=='function')return null;if(!vantArt204.has(key)){const image=new root.Image();image.decoding='async';image.src=vantTextureUrl204(kind,color);vantArt204.set(key,image);}return vantArt204.get(key);}
 function drawVant204(c,kind,color){if(root.ggVisualTheme?.current()==='classic')return false;const image=vantImage204(kind,color);if(!image?.complete||!image.naturalWidth||!image.naturalHeight)return false;const w=kind.startsWith('drone-zeus')?34:kind.startsWith('drone-apis')?32:30,h=w*image.naturalHeight/image.naturalWidth;c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,-w/2,-h/2,w,h);}finally{c.restore();}return true;}
 for(const code of ['iris','apis','zeus'])for(const color of ['#aab4bd',...Object.keys(vantSkins204)])vantImage204('drone-'+code,color);
 // RC217: high-resolution pre-rendered Leonov, shared by flight and hangar.
 let leonovImage217=null;
 function leonovTextureUrl217(kind){return kind==='ship-leonov'?'/assets/leonov-rc217/base.webp':null;}
 function loadLeonov217(kind){const url=leonovTextureUrl217(kind);if(!url||typeof root.Image!=='function')return null;if(!leonovImage217){leonovImage217=new root.Image();leonovImage217.decoding='async';leonovImage217.src=url;}return leonovImage217;}
 function drawLeonov217(c,kind,angle=0){const image=loadLeonov217(kind);if(!image?.complete||!image.naturalWidth||!image.naturalHeight)return false;const w=132,h=w*image.naturalHeight/image.naturalWidth;c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';if(Math.cos(angle)>0)c.scale(1,-1);c.shadowColor='#24dfff';c.shadowBlur=9;c.drawImage(image,-w/2,-h/2,w,h);}finally{c.restore();}return true;}
 loadLeonov217('ship-leonov');

 // RC219: rendered starter capsule, cached like the premium Goliath textures.
 let phoenixImage219=null;
 function phoenixTextureUrl219(kind){return kind==='ship-phoenix'?'/assets/phoenix-rc219/base.webp':null;}
 function loadPhoenix219(kind){const url=phoenixTextureUrl219(kind);if(!url||typeof root.Image!=='function')return null;if(!phoenixImage219){phoenixImage219=new root.Image();phoenixImage219.decoding='async';phoenixImage219.src=url;}return phoenixImage219;}
 function drawPhoenix219(c,kind){const image=loadPhoenix219(kind);if(!image?.complete||!image.naturalWidth||!image.naturalHeight)return false;const w=96,h=w*image.naturalHeight/image.naturalWidth;c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,-w/2,-h/2,w,h);}finally{c.restore();}return true;}
 loadPhoenix219('ship-phoenix');

 // RC220: pre-rendered alien hulls, one cached image per species/tier.
 const npcWidths220=Object.freeze({streuner:68,lordakia:74,saimon:80,mordon:86,devolarium:98,sibelon:112,sibelonit:82,lordakium:106,kristallin:92,kristallon:126,cubikon:142,'kristallin-infectado':100,interceptor:76,vagrant:80,marauder:86,barracuda:98,saboteur:94,annihilator:118,'deadly-battleray':144,kucurbium:112,'kucurbium-boss':145,'kucurbium-kappa':138,'kucurbium-large':174,'streuner-heavy':90,'streuner-heavy-boss':108,'streuner-heavy-uber':118,'evil-iris':74,ufonit:86,infernal:92,outcast:108,scorher:100,corsair:102,ravager:124,convict:136,hooligan:96,demaner:130,melter:108,'impulse-ii':126,'demon-drone':124,'attend-xi':174,devourer:152,'century-falcon':174,'century-falcon-kappa':156,'frightful-curcubitor':148,'strokelight-barrage':142,'emperor-sibelon':156,'emperor-lordakium':166,'emperor-kristallon':184,'hitac-mothership':148,'hitac-minion':64,icy:52,'super-ice-meteoroid':124}),npcImages220=new Map();
 const pirateSpecies223=new Set(['interceptor','vagrant','marauder','barracuda','saboteur','annihilator','deadly-battleray']);
 const kucurbiumSpecies226=new Set(['kucurbium','kucurbium-boss','kucurbium-kappa','kucurbium-large']);
 const specialSpecies227=new Set(['streuner-heavy','streuner-heavy-boss','streuner-heavy-uber','evil-iris','ufonit','infernal']);
 const frontierSpecies228=new Set(['outcast','scorher','corsair','ravager','convict','hooligan']);
 const eliteSpecies229=new Set(['demaner','melter','impulse-ii','demon-drone','attend-xi','devourer']);
 const legendarySpecies230=new Set(['century-falcon','century-falcon-kappa','frightful-curcubitor','strokelight-barrage','emperor-sibelon','emperor-lordakium','emperor-kristallon']);
 const eventAliases230=Object.freeze({'hitac-mothership':'hitac','hitac-minion':'hitac-escort',icy:'icy','super-ice-meteoroid':'ice-meteoroid'});
 function npcKey220(name,type){const raw=String(name||'').trim(),n=raw.toLowerCase();const special=n.replace(/\s*\(kappa\)$/,'-kappa').replace(/\s+/g,'-');if(legendarySpecies230.has(special)||Object.hasOwn(eventAliases230,special))return {key:special+'-normal',species:special,tier:special.startsWith('emperor-')?'emperor':'normal'};if(/^(?:boss[- ]+)?kucurbium(?:\s*\((?:kappa|large)\))?$/.test(n)){const species=n.includes('(kappa)')?'kucurbium-kappa':n.includes('(large)')?'kucurbium-large':n.startsWith('boss')?'kucurbium-boss':'kucurbium';return {key:species+'-normal',species,tier:n.startsWith('boss')?'boss':'normal'};}const tier=/^uber[- ]/.test(n)?'uber':/^boss[- ]/.test(n)||type==='boss'?'boss':'normal',species=n.replace(/^(boss|uber)[- ]+/,'').replace(/\s+/g,'-');if(/^(?:(?:boss|uber)[- ])?StreuneR$/i.test(raw)&&raw.endsWith('StreuneR')){const heavy=tier==='uber'?'streuner-heavy-uber':tier==='boss'?'streuner-heavy-boss':'streuner-heavy';return {key:heavy+'-normal',species:heavy,tier};}if(!Object.hasOwn(npcWidths220,species))return null;const variant=['cubikon','kristallin-infectado'].includes(species)||pirateSpecies223.has(species)||specialSpecies227.has(species)||frontierSpecies228.has(species)||eliteSpecies229.has(species)?'normal':tier;return {key:species+'-'+variant,species,tier:variant};}
 function npcImage220(key){if(typeof root.Image!=='function')return null;if(!npcImages220.has(key)){const image=new root.Image();image.decoding='async';const species=key.replace(/-(normal|boss|uber)$/,''),wave=legendarySpecies230.has(species)?230:eliteSpecies229.has(species)?229:frontierSpecies228.has(species)?228:specialSpecies227.has(species)?227:kucurbiumSpecies226.has(species)?226:pirateSpecies223.has(species)?223:['kristallin','kristallon','cubikon','kristallin-infectado'].includes(species)?222:['devolarium','sibelon','sibelonit','lordakium'].includes(species)?221:220;image.src=Object.hasOwn(eventAliases230,species)?'/assets/npc-rc224/'+eventAliases230[species]+'.webp':'/assets/npc-rc'+wave+'/'+key+'.webp';npcImages220.set(key,image);}return npcImages220.get(key);}
 function drawNpc220(c,name,type){if(root.ggVisualTheme?.current()==='classic')return false;const spec=npcKey220(name,type);if(!spec)return false;const image=npcImage220(spec.key);if(!image?.complete||!image.naturalWidth||!image.naturalHeight)return false;const w=npcWidths220[spec.species],h=w*image.naturalHeight/image.naturalWidth;c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,-w/2,-h/2,w,h);}finally{c.restore();}return true;}
 for(const species of Object.keys(npcWidths220))for(const tier of (['cubikon','kristallin-infectado'].includes(species)||pirateSpecies223.has(species)||kucurbiumSpecies226.has(species)||specialSpecies227.has(species)||frontierSpecies228.has(species)||eliteSpecies229.has(species)||legendarySpecies230.has(species)||Object.hasOwn(eventAliases230,species)?['normal']:['normal','boss','uber']))npcImage220(species+'-'+tier);


 // RC231 original national hull, facing +X; shared across visual modes.
 const chileImages231=new Map();
 // RC84.7.5 Champion 2.0: dedicated precolored approved textures, not shared with Surgeon or normal Champion.
 function champion20AssetRC8475(kind){if(typeof kind!=='string'||!kind.startsWith(championHullPrefix))return null;const id=kind.slice(championHullPrefix.length);return Object.hasOwn(championPalettes,id)?'/assets/champion-20-rc8475/'+id.toLowerCase()+'.png':null;}
 function chileTextureUrl231(kind){if(kind==='ship-sn_treak'||kind==='ship-fory')return '/assets/plasma-ships/'+kind.slice(5)+'.png';if(kind==='ship-nostromo-scarlet')return '/assets/nostromo/scarlet.webp';if(kind==='ship-nostromo-graphite')return '/assets/nostromo/graphite.webp';if(typeof kind!=='string')return null;if(kind.startsWith(championHullPrefix))return champion20AssetRC8475(kind)||"/assets/nave-chile-rc231/surgeon.png";if(goliathFinish(kind))return '/assets/nave-chile-rc231/'+kind.slice(15).toLowerCase()+'-20.webp';return kind==='ship-nave-chile-surgeon'?'/assets/nave-chile-rc231/surgeon.png':kind==='ship-nave-chile'?'/assets/nave-chile-rc231/base.webp':null;}
 const plasmaHullCache = new WeakMap();
 function plasmaHull(image) {
  if (plasmaHullCache.has(image)) return plasmaHullCache.get(image);
  const canvas = root.document.createElement('canvas');
  const w = canvas.width = 464;
  const h = canvas.height = Math.round(w * image.naturalHeight / image.naturalWidth);
  const ctx = canvas.getContext('2d');
  if (!ctx) return image;
  ctx.drawImage(image, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h);
  const rgba = pixels.data;
  const queue = new Uint32Array(w * h);
  let head = 0, tail = 0;
  function visit(index) {
   const i = index * 4;
   if (rgba[i + 3] === 0) return;
   const [r, g, b] = [rgba[i], rgba[i + 1], rgba[i + 2]];
   if (r > 33 || g > 50 || b > 65 || g > b + 3 || b > g + 22) return;
   rgba[i + 3] = 0;
   queue[tail++] = index;
  }
  for (let x = 0; x < w; x++) {
   visit(x);
   visit((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
   visit(y * w);
   visit(y * w + w - 1);
  }
  while (head < tail) {
   const index = queue[head++];
   const x = index % w;
   if (x > 0) visit(index - 1);
   if (x < w - 1) visit(index + 1);
   if (index >= w) visit(index - w);
   if (index < (h - 1) * w) visit(index + w);
  }
  ctx.putImageData(pixels, 0, 0);
  plasmaHullCache.set(image, canvas);
  return canvas;
 }
 function drawChile231(c,kind,angle=0){const url=chileTextureUrl231(kind);if(!url)return false;let chileImage231=chileImages231.get(url);if(!chileImage231&&typeof root.Image==='function'){chileImage231=new root.Image();chileImage231.decoding='async';chileImage231.src=url;chileImages231.set(url,chileImage231);}if(!chileImage231?.complete||!chileImage231.naturalWidth){return false;}const nostromo=kind==='ship-nostromo-graphite'||kind==='ship-nostromo-scarlet',w=nostromo?120:116,h=(nostromo?100:w)*chileImage231.naturalHeight/chileImage231.naturalWidth*(nostromo?1:.84);c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';if(nostromo&&Math.cos(angle)<0)c.scale(1,-1);c.drawImage(kind==='ship-sn_treak'||kind==='ship-fory'?plasmaHull(chileImage231):championHullArt(kind,chileImage231),-w/2,-h/2,w,h);}finally{c.restore();}return true;}

 // RC233: base Vengeance only. Existing designs retain their respective renderer.
 const vengeanceImages233=new Map();
 function vengeanceTextureUrl233(kind){if(kind==='ship-vengeance-hd233:Lightning')return '/assets/vengeance-rc236/lightning.webp';return kind==='ship-vengeance-hd233'||vengeanceFinish(kind)?'/assets/vengeance-rc236/graphite-gold.webp':null;}
 function drawVengeance233(c,kind){
  const url=vengeanceTextureUrl233(kind);if(!url)return false;
  let img=vengeanceImages233.get(url);
  if(!img&&typeof root.Image==='function'){img=new root.Image();img.decoding='async';img.src=url;vengeanceImages233.set(url,img);}
  if(!img?.complete||!img.naturalWidth)return false;
  const w=98,h=w*img.naturalHeight/img.naturalWidth;
  c.save();try{c.imageSmoothingEnabled=true;const finish=vengeanceFinish(kind);if(finish&&kind!=='ship-vengeance-hd233:Lightning')c.filter=finish[1];c.drawImage(img,-w/2,-h/2,w,h);}finally{c.restore();}return true;
 }
 // RC105: Cyborg Carbonite texture integration with automatic vector fallback when asset is absent.
 let cyborgTopImage105=null;
 function cyborgTextureUrl105(kind,variant='top'){
  if(kind!=='ship-cyborg'&&kind!=='classic-ship-cyborg')return null;
  return variant==='shop'?'/assets/cyborg-rc105/cyborg-carbonite_100x100.png':'/assets/cyborg-rc105/cyborg-carbonite_top.png';
 }
 function loadCyborg105(kind){
  const url=cyborgTextureUrl105(kind,'top');
  if(!url||typeof root.Image!=='function')return null;
  if(!cyborgTopImage105){cyborgTopImage105=new root.Image();cyborgTopImage105.decoding='async';cyborgTopImage105.src=url;}
  return cyborgTopImage105;
 }
 function drawCyborg105(c,kind){
  const image=loadCyborg105(kind);
  if(!image?.complete||!image.naturalWidth||!image.naturalHeight)return false;
  const vertical=image.naturalHeight>=image.naturalWidth;
  const scale=158/Math.max(image.naturalWidth,image.naturalHeight);
  const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
  c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.rotate(vertical ? Math.PI : Math.PI/2);c.drawImage(image,-w/2,-h/2,w,h);}finally{c.restore();}
  return true;
 }
 function draw(c,kind,color,angle=0,assetKey,forceGold=false){if(drawVant204(c,kind,color))return;if(drawCyborg105(c,kind))return;if(vengeanceTextureUrl233(kind)){if(drawVengeance233(c,kind))return;kind='ship-vengeance';}if(chileTextureUrl231(kind)){if(drawChile231(c,kind,angle))return;kind='ship-goliath-basic188';}if((forceGold||root.ggVisualTheme?.current()!=='classic')&&drawPhoenix219(c,kind))return;if((forceGold||root.ggVisualTheme?.current()!=='classic')&&drawLeonov217(c,kind,angle))return;if((forceGold||root.ggVisualTheme?.current()!=='classic')&&goliathKey201(kind)&&drawGoliathTexture201(c,kind))return;if(!forceGold&&(root.ggClassicPack?.draw(c,assetKey||'sprite:'+kind,{angle,rotated:true,time:performance.now()})||(assetKey&&root.ggClassicPack?.draw(c,'sprite:'+kind,{angle,rotated:true,time:performance.now()}))))return;const s=sprite(kind,color,angle,forceGold),undo=((!forceGold&&kind==='classic-ship-goliath'&&root.ggVisualTheme?.current()==='classic'&&!!root.ggClassicArt?.directionalGoliath)||((kind==='ship-nostromo'||!!goliathKey201(kind))&&(forceGold||root.ggVisualTheme?.current()!=='classic')))&&Number.isFinite(angle)&&angle!==0;// RC187: retain the residual rotation between directional sprite frames.
 if(undo){c.save();c.rotate(-Math.round(angle*32/(2*Math.PI))*2*Math.PI/32);}c.drawImage(s.canvas,-s.size/2,-s.size/2,s.size,s.size);if(undo)c.restore();}
 function portal(c,color,t,kind){
  if(root.ggVisualTheme?.current()==='classic'){const key=kind==='galaxy'?'portal:galaxy':'portal:default';if(root.ggLocalPack?.drawExact(c,key,{time:t}))return;}
  const center=c.createRadialGradient(0,0,3,0,0,46);center.addColorStop(0,'#03060d');center.addColorStop(.45,'#0b1625');center.addColorStop(.78,color+'24');center.addColorStop(1,color+'00');c.fillStyle=center;c.beginPath();c.arc(0,0,46,0,Math.PI*2);c.fill();
  c.save();c.rotate(t/6000);for(let i=0;i<8;i++){c.save();c.rotate(i*Math.PI/4);path(c,[[37,-10],[46,-7],[49,0],[46,7],[37,10],[34,5],[34,-5]],gradient(c,10,[[0,'#8494a6'],[.5,'#17232f'],[1,'#384857']]),'#657b90',.7);path(c,[[39,-3],[44,-3],[46,0],[44,3],[39,3]],color);c.restore();}c.restore();
  c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();c.arc(0,0,33,0,Math.PI*2);c.stroke();c.save();c.rotate(-t/1700);for(let i=0;i<3;i++){c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.arc(0,0,27,i*2.094,i*2.094+1.15);c.stroke();}c.restore();
 }
 const droneColors=Object.freeze({Havoc:'#ff3838',Hercules:'#398dff',Spartan:'#ff8a24'});
 function droneColor(design){return Object.hasOwn(droneColors,design)?droneColors[design]:'#aab4bd';}
 // Shared bounded appearance descriptors; no cached animation frames or asset contents.
 const droneAppearanceCache=new Map();
 function droneAppearance(code,rank,design){
  const theme=root.ggVisualTheme?.current()||'gold',key=JSON.stringify([theme,code,rank,design]);
  if(droneAppearanceCache.has(key)){const hit=droneAppearanceCache.get(key);droneAppearanceCache.delete(key);droneAppearanceCache.set(key,hit);return hit;}
  const kind=droneKind(code,rank),color=droneColor(design),assetKey=design==='Spartan'?'sprite:'+kind+':Spartan':design?'drone:'+code+':'+rank+':'+design:undefined;
  const value=Object.freeze({kind,color,assetKey,rankLabel:rank>1?String(rank):null});
  if(droneAppearanceCache.size>=128)droneAppearanceCache.delete(droneAppearanceCache.keys().next().value);
  droneAppearanceCache.set(key,value);return value;
 }
 let skyCache=null;
 function sky(c,w,h,mapId){
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return;
  if((mapId&&root.ggClassicPack?.cover(c,'map:'+mapId,w,h))||root.ggClassicPack?.cover(c,'map:default',w,h))return;
  const theme=root.ggVisualTheme?.current()||'gold';if(!skyCache||skyCache.w!==w||skyCache.h!==h||skyCache.theme!==theme){
   const canvas=root.document.createElement('canvas');canvas.width=Math.min(1920,Math.ceil(w));canvas.height=Math.min(1080,Math.ceil(h));
   const a=canvas.getContext('2d'),cw=canvas.width,ch=canvas.height;
   a.fillStyle=theme==='classic'?'#010204':'#020408';a.fillRect(0,0,cw,ch);
   for(const [x,y,r,color] of (theme==='classic'?[[.72,.28,.65,'#080e15'],[.12,.78,.42,'#080c11'],[.38,.56,.26,'#0d1319']]:[[.72,.28,.65,'#102037'],[.12,.78,.42,'#0b1927'],[.9,.9,.34,'#151325']])){
    const g=a.createRadialGradient(cw*x,ch*y,0,cw*x,ch*y,Math.max(cw,ch)*r);g.addColorStop(0,color);g.addColorStop(1,'#02040800');a.fillStyle=g;a.fillRect(0,0,cw,ch);
   }
   if(theme==='classic'){
    // Static, faint dust clouds: no per-frame texture synthesis.
    let seed=71461;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<36;i++){
     const x=cw*(.10+rnd()*.82),y=ch*(.20+.48*(x/cw)+(rnd()-.5)*.27),r=Math.max(cw,ch)*(.035+rnd()*.095);
     const g=a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%3===0?'#68798809':'#3753670b');g.addColorStop(1,'#00000000');a.fillStyle=g;a.fillRect(x-r,y-r,r*2,r*2);
    }
   }
   skyCache={w,h,canvas,theme};
  }
  c.drawImage(skyCache.canvas,0,0,w,h);
 }
 // Reference diagrams use an upward-facing ship. Convert to local coordinates
 // where the ship's nose points along +X. These templates are visual only.
 const formationShapes={
  turtle:[[-2,-4],[2,-4],[-4,-2],[4,-2],[-5.5,0],[5.5,0],[-4,3],[4,3],[-2,4.5],[2,4.5]],
  arrow:[[0,-7],[-2,-5],[2,-5],[-4,-3],[4,-3],[-6,-1],[6,-1],[-2,2],[2,2],[0,4]],
  lance:[[-1.7,-7],[1.7,-7],[-1.7,-4],[1.7,-4],[-2.6,-1],[2.6,-1],[-2.6,2],[2.6,2],[-1.7,5],[1.7,5]],
  star:[[0,-7],[-2,-2],[2,-2],[-6,-2],[6,-2],[-3.5,1],[3.5,1],[-4,5],[4,5],[0,2.8]],
  pincer:[[-5,-6],[5,-6],[-6,-3],[6,-3],[-5.5,0],[5.5,0],[-4,2.5],[4,2.5],[-2,4],[2,4]],
  'double-arrow':[[-3,-7],[3,-7],[-5,-4.5],[5,-4.5],[-1,-4.5],[1,-4.5],[-6,-1.5],[6,-1.5],[-2,2],[2,2]],
  diamond:[[0,-7],[-2.3,-4.2],[2.3,-4.2],[-4.6,-1.4],[4.6,-1.4],[-4.6,1.4],[4.6,1.4],[-2.3,4.2],[2.3,4.2],[0,7]],
  chevron:[[-1.2,-6],[1.2,-6],[-2.4,-3.5],[2.4,-3.5],[-3.6,-1],[3.6,-1],[-4.8,1.5],[4.8,1.5],[-6,4],[6,4]],
  moth:[[-4,-5],[4,-5],[-6,-3],[6,-3],[-3,-1],[3,-1],[-5,2.5],[5,2.5],[-2,4],[2,4]],
  crab:[[-3,-6],[3,-6],[-5,-5],[5,-5],[-6,-2],[6,-2],[-4,1],[4,1],[-2,3],[2,3]],
  heart:[[-2.5,-4],[2.5,-4],[-4.8,-4.5],[4.8,-4.5],[-6,-1.5],[6,-1.5],[-4,2],[4,2],[-1.5,5],[1.5,5]],
  barrage:[[-1.2,-5],[1.2,-5],[-3.6,-5],[3.6,-5],[-6,-5],[6,-5],[-2.4,-1],[2.4,-1],[-4.8,-1],[4.8,-1]],
  bat:[[-3,-6],[3,-6],[-6,-4],[6,-4],[-7,0],[7,0],[-4,3],[4,3],[-1.8,2],[1.8,2]],
  ring:[[0,-6],...Array.from({length:4},(_,i)=>{const a=(i+1)*Math.PI/5;return [[-6*Math.sin(a),-6*Math.cos(a)],[6*Math.sin(a),-6*Math.cos(a)]];}).flat(),[0,6]],
  drill:[[0,-9],[-3,-6],[3,-6],[0,-6],[-6,-3],[6,-3],[-4,0],[4,0],[-7.5,3.5],[7.5,3.5]],
  veteran:[[-2,-6],[2,-6],[-4,-3.5],[4,-3.5],[-2.8,0],[2.8,0],[-4,2.5],[4,2.5],[-6,5],[6,5]],
  dome:[[-1.1,-6],[1.1,-6],[-3.5,-4.8],[3.5,-4.8],[-5.2,-2.6],[5.2,-2.6],[-6,0],[6,0],[-5.6,2.7],[5.6,2.7]],
  wheel:[[-3,0],[3,0],[-5,0],[5,0],[-7,0],[7,0],[-5,-2.2],[5,-2.2],[-5,2.2],[5,2.2]],
  x:[[-5,-5],[5,-5],[-3,-3],[3,-3],[-1.8,-1.8],[1.8,1.8],[-3,3],[3,3],[-5,5],[5,5]],
  wave:[[-6,-3],[6,3],[-4.5,-4.5],[4.5,4.5],[-3,-3],[3,3],[-2.4,0],[2.4,0],[-3,3],[3,-3]]
 };
 // RC84.7.6: approved original geometry, nose +X in flight (screen points: nose up).
 const formationGeometry8476=Object.freeze({"turtle":[[-40.2703,-80.5406],[40.2703,-80.5406],[-73.8289,-40.2703],[73.8289,-40.2703],[-107.3875,0],[107.3875,0],[-73.8289,40.2703],[73.8289,40.2703],[-40.2703,80.5406],[40.2703,80.5406]],"arrow":[[-31.1002,-87.8122],[31.1002,-87.8122],[-57.8097,-43.9061],[57.8097,-43.9061],[-84.5192,0],[84.5192,0],[-111.2288,43.9061],[111.2288,43.9061],[-137.9383,87.8122],[137.9383,87.8122]],"lance":[[-66,-71.7391],[66,-71.7391],[-66,-35.8696],[66,-35.8696],[-66,0],[66,0],[-66,35.8696],[66,35.8696],[-66,71.7391],[66,71.7391]],"star":[[-104.2364,-117.2659],[104.2364,-117.2659],[-65.1477,-78.1773],[65.1477,-78.1773],[-138.9818,30.4023],[138.9818,30.4023],[-86.8636,30.4023],[86.8636,30.4023],[0,95.55],[0,147.6682]],"pincer":[[-112.5105,-88.6446],[112.5105,-88.6446],[-112.5105,-34.0941],[112.5105,-34.0941],[-112.5105,17.047],[112.5105,17.047],[-68.1882,17.047],[68.1882,17.047],[-68.1882,68.1882],[68.1882,68.1882]],"double-arrow":[[-139.6628,-47.3433],[139.6628,-47.3433],[-177.5375,14.203],[177.5375,14.203],[-101.7881,14.203],[101.7881,14.203],[-215.4121,75.7493],[215.4121,75.7493],[-61.5463,75.7493],[61.5463,75.7493]],"diamond":[[0,-97.825],[-83.5589,-44.8365],[83.5589,-44.8365],[-142.6615,10.1901],[142.6615,10.1901],[-83.5589,10.1901],[83.5589,10.1901],[-83.5589,69.2927],[83.5589,69.2927],[0,118.2052]],"chevron":[[0,-127.4],[-52.325,-86.45],[52.325,-86.45],[-104.65,-36.4],[104.65,-36.4],[-159.25,4.55],[159.25,4.55],[0,95.55],[-50.05,136.5],[50.05,136.5]],"moth":[[-115.6518,-95.7118],[115.6518,-95.7118],[-155.5317,-43.8679],[155.5317,-43.8679],[-79.7598,-43.8679],[79.7598,-43.8679],[-43.8679,79.7598],[43.8679,79.7598],[-87.7358,119.6397],[87.7358,119.6397]],"crab":[[-72.8281,-79.7641],[72.8281,-79.7641],[-100.5721,-34.68],[100.5721,-34.68],[-65.8921,5.202],[65.8921,5.202],[-100.5721,48.5521],[100.5721,48.5521],[-52.0201,90.1681],[52.0201,90.1681]],"heart":[[-74.5333,-121.1167],[74.5333,-121.1167],[0,-97.825],[-149.0667,-60.5583],[149.0667,-60.5583],[-107.1417,4.6583],[107.1417,4.6583],[-69.875,65.2167],[69.875,65.2167],[0,125.775]],"barrage":[[-137.8968,-89.9327],[137.8968,-89.9327],[-80.9394,-89.9327],[80.9394,-89.9327],[-25.4809,-89.9327],[25.4809,-89.9327],[-110.917,-59.9551],[110.917,-59.9551],[-53.9596,-59.9551],[53.9596,-59.9551]],"bat":[[-107.8426,-147.5741],[107.8426,-147.5741],[-32.1636,-90.8148],[32.1636,-90.8148],[-170.2778,-45.4074],[170.2778,-45.4074],[-32.1636,79.463],[32.1636,79.463],[-117.3025,113.5185],[117.3025,113.5185]],"drill":[[0,-158.9656],[0,-97.825],[-65.2167,-89.6729],[65.2167,-89.6729],[-105.9771,-28.5323],[105.9771,-28.5323],[-85.5969,32.6083],[85.5969,32.6083],[-146.7375,93.749],[146.7375,93.749]],"veteran":[[-74.9215,-112.3823],[74.9215,-112.3823],[-37.4608,-74.9215],[37.4608,-74.9215],[-71.1754,48.699],[71.1754,48.699],[-108.6362,86.1597],[108.6362,86.1597],[-146.0969,119.8744],[146.0969,119.8744]],"dome":[[-31.8738,-79.6846],[31.8738,-79.6846],[-63.7477,-31.8738],[63.7477,-31.8738],[-95.6215,15.9369],[95.6215,15.9369],[-95.6215,79.6846],[95.6215,79.6846],[-31.8738,79.6846],[31.8738,79.6846]],"wheel":[[-113.6667,-55.0],[113.6667,-55.0],[-161.3333,0],[161.3333,0],[-113.6667,0],[113.6667,0],[-66,0],[66,0],[-113.6667,55.0],[113.6667,55.0]],"wave":[[-108.1689,-112.1752],[108.1689,-112.1752],[-68.1063,-52.0813],[68.1063,-52.0813],[-108.1689,8.0125],[108.1689,8.0125],[-68.1063,68.1063],[68.1063,68.1063],[-108.1689,128.2002],[108.1689,128.2002]],"x":[[-129.1754,-121.5768],[129.1754,-121.5768],[-68.387,-68.387],[68.387,-68.387],[-91.1826,0],[91.1826,0],[-68.387,68.387],[68.387,68.387],[-129.1754,121.5768],[129.1754,121.5768]]});
 function formationPoints8476(f,n){
  const pts=formationGeometry8476[f];if(!pts||!n)return [];
  if(n===10)return pts.map(([x,y])=>({x:-y,y:x}));
  const pairs=[],axis=[],used=new Set();
  for(let i=0;i<pts.length;i++){if(used.has(i))continue;const [x,y]=pts[i];used.add(i);if(Math.abs(x)<.001){axis.push(pts[i]);continue;}const k=pts.findIndex(([a,b],j)=>j!==i&&!used.has(j)&&Math.abs(a+x)<.002&&Math.abs(b-y)<.002);if(k<0)throw Error('Formation symmetry');used.add(k);pairs.push([pts[i],pts[k]]);}
  const take=[];if(n%2){if(axis.length){take.push(axis[0]);}else{take.push([0,Math.min(...pts.map(p=>p[1]),-80)-36]);}}
  const available=pairs.slice();if(n%2===0&&axis.length===2)available.unshift(axis);
  for(const pair of available){if(take.length+2>n)break;take.push(...pair);}
  return take.map(([x,y])=>({x:-y,y:x}));
 }
 // Original GOLD GAMING formation emblem, rendered at any resolution without external textures.
// Positions use the same corrected formationOffsets as flight.
 function paintFormation8476(c,id,w,h){
  if(!c||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!(id==='normal'||Object.hasOwn(formationShapes,id)))return false;
  const pts=formationOffsets(10,id),bounds=pts.map(p=>[p.y,-p.x]);
  const left=Math.min(-25,...bounds.map(p=>p[0])),right=Math.max(25,...bounds.map(p=>p[0])),top=Math.min(-35,...bounds.map(p=>p[1])),bottom=Math.max(35,...bounds.map(p=>p[1]));
  const s=Math.min(w/(right-left+44),h/(bottom-top+44));
  c.save();try{
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
   const bg=c.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.65);bg.addColorStop(0,'#203b4c');bg.addColorStop(1,'#080f1b');c.fillStyle=bg;c.fillRect(0,0,w,h);
   c.translate(w/2-(left+right)*s/2,h/2-(top+bottom)*s/2);c.scale(s,s);
   // Own angular metallic command ship emblem, oriented forward (up).
   const hull=c.createLinearGradient(-21,0,21,0);hull.addColorStop(0,'#306a82');hull.addColorStop(.5,'#a9f5ff');hull.addColorStop(1,'#306a82');
   c.beginPath();c.moveTo(0,-34);c.lineTo(14,-10);c.lineTo(23,14);c.lineTo(7,7);c.lineTo(0,22);c.lineTo(-7,7);c.lineTo(-23,14);c.lineTo(-14,-10);c.closePath();c.lineWidth=3;c.strokeStyle='#142b42';c.fillStyle=hull;c.fill();c.stroke();
   for(const [x,y] of bounds){
    c.save();c.translate(x,y);c.beginPath();c.roundRect(-11,-11,22,22,6);c.fillStyle='#211b16';c.fill();c.lineWidth=2.6;c.strokeStyle='#caa058';c.stroke();
    c.beginPath();c.moveTo(0,-6);c.lineTo(6,0);c.lineTo(0,6);c.lineTo(-6,0);c.closePath();c.fillStyle='#ffe0a2';c.fill();c.restore();
   }
  }finally{c.restore();}
  return true;
 }
function formationOffsets(count,formation,kind){
  // GG RC84.9.1 normal formation
  if(formation==='normal'||!Object.hasOwn(formationShapes,formation)){
   const n=Math.min(10,Math.max(0,Math.floor(Number(count)||0)));
   const wide=typeof kind==='string'&&!!goliathKey201(kind),chile=!!chileTextureUrl231(kind)||kind==='ship-cyborg'||kind==='classic-ship-cyborg';
   const scale=wide?1:chile?.94:kind==='ship-leonov'?.82:.87;
   const key='normal-gg8491:'+n+':'+scale;
   if(formationCache.has(key))return formationCache.get(key);
   // Coordinates relative to ship nose (+X); symmetric starboard/port groups.
   const pairs=[[[0,185],[0,119]],[[-35,152],[35,152]],[[-136,-33],[136,-33]],[[-169,0],[169,0]],[[-136,33],[136,33]]];
   const order=n%2?[1,2,3,4]:n===2?[1]:[0,1,2,3,4];
   const pts=n%2?[[0,185]]:[];
   for(const i of order){if(pts.length+2>n)break;pts.push(...pairs[i]);}
   const offsets=Object.freeze(pts.map(([x,y])=>Object.freeze({x:-y*scale,y:x*scale})));
   formationCache.set(key,offsets);return offsets;
  }


  const n=Math.min(10,Math.max(0,Math.floor(Number(count)||0))),f=Object.hasOwn(formationShapes,formation)?formation:'normal';
  const chile=!!chileTextureUrl231(kind)||kind==='ship-cyborg'||kind==='classic-ship-cyborg',wide=typeof kind==='string'&&!!goliathKey201(kind),leonov=kind==='ship-leonov',key=f+':'+n+((f==='normal'||f==='ring')?(chile?':chile232':wide?':wide195':leonov?':leonov218':''):'');if(formationCache.has(key))return formationCache.get(key);
  const shape=formationShapes[f],circular=f==='ring'||f==='normal',radius=f==='ring'?(chile?104:wide?122:leonov?104:114):(chile?86:wide?108:leonov?77:82);
  const offsets=!n?[]:circular?Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n;return {x:Math.cos(a)*radius,y:Math.sin(a)*radius};}):Object.hasOwn(formationGeometry8476,f)?formationPoints8476(f,n):shape.slice(0,n).map(([x,y])=>({x:-y*19,y:x*19}));
  const frozen=Object.freeze(offsets.map(Object.freeze));formationCache.set(key,frozen);return frozen;
 }
 // RC205: screen-aligned fleet initials and geometric formation emblem.
 const vantInitials205=Object.freeze({flax:'F',iris:'I',apis:'A',zeus:'Z'});
 const vantHudCache205=new Map();
 function vantHudData205(o){
  const n=Math.max(0,Math.min(10,Math.floor(Number(o.droneCount)||0))),d=Array.isArray(o.droneVisuals)?o.droneVisuals:[],formation=Object.hasOwn(formationShapes,o.formation)?o.formation:'normal';
  const tokens=Array.from({length:n},(_,i)=>{const v=d[i]||{};return {letter: vantInitials205[v.code]||'?',color:Object.hasOwn(droneColors,v.design)?droneColors[v.design]:'#ffffff'};});
  return {formation,tokens};
 }
 function vantHud205(c,o,x,y){
  if(!o||!Number.isFinite(x)||!Number.isFinite(y))return;
  const d=vantHudData205(o);if(!d.tokens.length)return;
  const key=d.formation+':'+d.tokens.map(v=>v.letter+v.color).join(','),w=28+d.tokens.length*9,h=22;
  let art=vantHudCache205.get(key);
  if(!art){
   art=root.document.createElement('canvas');art.width=w*2;art.height=h*2;const a=art.getContext('2d');if(!a)return;
   a.scale(2,2);a.translate(11,11);
   const pts=formationOffsets(10,d.formation),r=Math.max(1,...pts.map(p=>Math.hypot(p.x,p.y))),z=8/r;
   if(d.formation==='ring'){a.beginPath();a.arc(0,0,8.7,0,Math.PI*2);a.strokeStyle='#bda36b';a.lineWidth=.6;a.stroke();}
   a.fillStyle='#f0d18c';a.strokeStyle='#10131b';a.lineWidth=.7;
   for(const p of pts){a.beginPath();a.arc(p.x*z,p.y*z,1.45,0,Math.PI*2);a.fill();a.stroke();}
   a.beginPath();a.moveTo(0,-2.7);a.lineTo(2.4,2);a.lineTo(-2.4,2);a.closePath();a.fillStyle='#78e5ed';a.fill();
   a.translate(15,0);a.font='bold 10px system-ui, sans-serif';a.textAlign='center';a.textBaseline='middle';a.lineJoin='round';a.lineWidth=2.3;a.strokeStyle='#080b12';
   d.tokens.forEach((v,i)=>{const x=4.5+i*9;a.fillStyle=v.color;a.strokeText(v.letter,x,.5);a.fillText(v.letter,x,.5);});
   if(vantHudCache205.size>=128)vantHudCache205.delete(vantHudCache205.keys().next().value);vantHudCache205.set(key,art);
  }
  // Caller passes the same unrotated screen anchor as the vitals/name.
  c.drawImage(art,Math.round(x-d.tokens.length*9/2-26),Math.round(y-h/2),w,h);
 }
 // RC206: fixed distances from the hull, independent of orbit, heading and formation.
 function pilotHudLayout206(visual,scale=1){
  const kind=String(visual?.kind||''),chile=!!chileTextureUrl231(kind)||kind==='ship-vengeance-hd233'||kind==='ship-cyborg'||kind==='classic-ship-cyborg',large=!!goliathKey201(kind),leonov=!!leonovTextureUrl217(kind),k=Number.isFinite(scale)&&scale>0?scale:1;
  return {top:Math.round((chile?78:large?96:leonov?77:65)*k),title:Math.round((chile?82:large?98:leonov?83:66)*k),name:Math.round((chile?96:large?114:leonov?99:82)*k),width:chile?60:large?64:leonov?60:52};
 }
 function labelLayout(o,visual,npc,scale=1,angle=0,offsets=[]){
  const kind=visual.kind,base=(!!chileTextureUrl231(kind)||kind==='ship-vengeance-hd233'||kind==='ship-cyborg'||kind==='classic-ship-cyborg')?62:kind==='crystal-elite'?44:/^classic-(sibelon|lordakium|deadly-battleray|annihilator)/.test(kind)?46:kind.startsWith('classic-kristallon')?47:kind.startsWith('classic-kristallin')?40:kind.startsWith('classic-devolarium')?45:kind.startsWith('classic-mordon')?40:kind.startsWith('classic-cubikon')?47:kind==='cube'?35:(kind.startsWith('ship-')||kind.startsWith('classic-ship-'))?46:36;
  const spec=npc&&root.ggVisualTheme?.current()!=='classic'?npcKey220(o.name,o.type):null,hdRadius=spec&&(['devolarium','sibelon','sibelonit','lordakium','kristallin','kristallon','cubikon','kristallin-infectado'].includes(spec.species)||pirateSpecies223.has(spec.species)||kucurbiumSpecies226.has(spec.species)||specialSpecies227.has(spec.species)||frontierSpecies228.has(spec.species)||eliteSpecies229.has(spec.species)||legendarySpecies230.has(spec.species)||Object.hasOwn(eventAliases230,spec.species))?npcWidths220[spec.species]*.72:base;
  let above=Math.max(base,hdRadius,goliathKey201(kind)?84:base)*scale,below=above;
  // Use the full rotational envelope, not the current angle, for stable labels.
  if(!npc)for(const {x,y} of offsets){const r=Math.hypot(x,y)*scale;above=Math.max(above,r+15*scale);below=Math.max(below,r+19*scale);}
  return {top:Math.ceil(above+14),name:Math.ceil(below+15),width:o.type==='boss'?90:58,ring:Math.ceil(Math.max(base,hdRadius)*scale+4)};
 }
 // Per-entity cache: target formation offsets are immutable and shared by formationOffsets.
 // Exclude heading, health and animated companion positions; none affect the stable envelope.
 function cachedLabelLayout(cache,o,visual,npc,scale=1,offsets=[]){
  const points=npc?null:offsets,type=o.type,kind=visual.kind,npcName=npc?o.name:null,theme=root.ggVisualTheme?.current();
  if(cache.value&&cache.points===points&&cache.type===type&&cache.kind===kind&&cache.npc===npc&&cache.scale===scale&&cache.npcName===npcName&&cache.theme===theme)return cache.value;
  const value=Object.freeze(labelLayout(o,visual,npc,scale,0,offsets));
  Object.assign(cache,{points,type,kind,npc,scale,value,npcName,theme});return value;
 }
 function nameWidth(ctx,cache,name){const font=ctx.font;if(cache.name!==name||cache.font!==font||!Number.isFinite(cache.width)){cache.name=name;cache.font=font;cache.width=ctx.measureText(name).width;}return cache.width;}
 function safeRatio(value,max){return Number.isFinite(value)&&Number.isFinite(max)&&max>0?Math.max(0,Math.min(1,value/max)):0;}
  // RC84.5.1 normal national Champion, using GOLD's own normal hull, never the 2.0 Surgeon.
 function championKey8452(design){
  const code=String(design||'').trim().replace(/(?:[\s_-]+)?2[.]0(?=$|[\s_-])/ig,'').replace(/[_\s]+/g,'-').toLowerCase();
  return Object.keys(championPalettes).find(k=>k.toLowerCase()===code)||null;
 }
 function normalChampion8451(design){return !!championKey8452(design);}
 function drawNormalChampion8451(c,design,width=158,onReady){
  if(root.ggVisualTheme?.current()!=='classic'||!normalChampion8451(design))return false;
  design=championKey8452(design);
  const image=goliathImage201('ship-goliath-basic188');
  if(image?.complete&&image.naturalWidth&&image.naturalHeight){
   const art=championHullArt(championHullPrefix+design,image,'retro-normal:'+design),h=width*(art.height||art.naturalHeight)/(art.width||art.naturalWidth);
   c.save();try{c.imageSmoothingEnabled=true;c.drawImage(art,-width/2,-h/2,width,h);}finally{c.restore();}return true;
  }
  if(typeof onReady==='function'&&image&&!image.complete)image.addEventListener('load',onReady,{once:true});
  // Show the normal own hull during loading, never a 2.0 model.
  c.save();try{c.scale(width/158,width/158);goliathMesh188(c,championPalettes[design][0]);}finally{c.restore();}return true;
 }
 function isChampion20RC8474(ship,design){return String(ship||'').toLowerCase()==='goliath'&&typeof design==='string'&&design.endsWith(' 2.0')&&Object.hasOwn(championPalettes,design.slice(0,-4));}
 function drawRetroPlayer(c,ship,design,isMe,angle=0){
  if(isChampion20RC8474(ship,design)){const model=playerStyle(ship,design,isMe,true);draw(c,model.kind,model.color,angle,undefined,true);return 'gold-champion-20-original';}
  if(String(ship||'').toLowerCase()==='goliath'&&drawNormalChampion8451(c,design))return 'retro-champion-normal';
  const id=String(ship||'').toLowerCase(),skin=String(design||''),base=!skin||skin==='base',key='sprite:classic-ship-'+id+(base?'':':'+skin),opts={angle,rotated:true,time:performance.now()};
  const local=root.ggLocalPack;
  if(local?.has(key)&&local.drawExact(c,key,opts))return 'retro';
  if(base&&id==='goliath'&&!local?.has(key)&&root.ggLocalGoliath?.loaded()&&root.ggLocalGoliath.draw(c,angle,true))return 'retro-atlas';
  const gold=playerStyle(ship,design,isMe,true);
  draw(c,gold.kind,gold.color,angle,undefined,true);
  return 'gold';
 }
 root.ggGraphics161={draw,drawRetroPlayer,isChampion20RC8474,normalChampion8451,drawNormalChampion8451,vengeanceTextureUrl233,vengeanceFinish,chileTextureUrl231,cyborgTextureUrl105,cyborgPortrait105:(c,color)=>cyborgHull105(c,color,true),championHullArt,drawNpc220,drawLeonovAura216,leonovTextureUrl217,phoenixTextureUrl219,pilotHudLayout206,vantHud205,vantHudData205,drawVant204,vantTextureUrl204,goliathTextureUrl201,goliathImage201,goliathPortrait188:(c,color)=>goliathMesh188(c,color,true),nostromoPortrait183:(c,color)=>nostromoDetail184(c,color,true),portal,droneColor,droneKind,droneAppearance,npcStyle,playerStyle,formationOffsets,paintFormation8476,labelLayout,cachedLabelLayout,nameWidth,safeRatio,sky};
})(window);
