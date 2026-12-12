(()=>{'use strict';
const palette={ships:'#76f5bd',designs:'#b58cff',lasers:'#ff7d65',ammo:'#f5ba69',rockets:'#ff985d',specialRockets:'#df9fff',launchers:'#e2b17b',launcherAmmo:'#f5b367',mines:'#f0a28e',consumables:'#e1cf72',cpus:'#94afd2',robots:'#70d5b2',shields:'#68b4ff',engines:'#71e3a2',drones:'#d4be8c',pet:'#5ae5ff',fuel:'#6bd5d6',petGear:'#8cccf6',resources:'#c9a2f8'};
const specific={'Diminisher':'Debilita escudos: aumenta el daño láser al escudo un 50 % durante 15 s.','Sentinel':'Fortaleza: reduce el daño recibido al escudo un 30 % durante 35 s.','Solace':'Nano-Clúster: repara el 35 % de PV propios y el 15 % del grupo.','Spectrum':'Escudo prismático: reduce el daño láser recibido un 90 % y el propio un 25 % durante 10 s.','Venom':'Singularidad II: daño creciente directo al casco durante 35 s.','Lightning':'Postcombustión: impulso de velocidad durante 5 s.','ACM-01':'Mina de daño de área del 20 %.','DDM-01':'Mina que reduce el casco un 20 %.','SABM-01':'Mina que reduce el escudo un 15 %.','SLM-01':'Mina que reduce la velocidad un 50 % durante 5 s.','EMPM-01':'Mina que revela el camuflaje normal.','PLD-8':'Reduce la precisión del objetivo.','DCR-250':'Ralentiza temporalmente el movimiento del objetivo.','R-IC3':'Inmoviliza temporalmente al objetivo.','ISH-01':'Activa inmunidad temporal; requiere consumibles.','SMB-01':'Activa una explosión de área; requiere consumibles.','CLO4K-CPU':'Activa el camuflaje con usos limitados.','CLO4K-XL-CPU':'Activa el camuflaje con usos limitados.','AROL-X':'Dispara automáticamente el cohete seleccionado junto al láser.','RL-LB1':'Dispara automáticamente el Hellstorm seleccionado junto al láser.','AIM-02':'Reduce el fallo del láser a la mitad; consume Xenomit.','NC-AWB':'Carga el mejor mineral disponible cuando se agota la mejora.','AJP-01':'Permite saltos avanzados mediante vales de salto.','GEMINEX-XI':'Duplica la capacidad de bodega.','log-disk':'Recurso para desarrollar la hoja de piloto.','green-key':'Abre cofres verdes de botín.','EMP':'Elimina efectos negativos y desorienta alienígenas temporalmente.','G-AL1':'Módulo de recogida automática de botín para el P.E.T.','G-KK1':'Módulo de kamikaze del P.E.T.; causa daño de área.','pet-fuel':'Combustible necesario para mantener activo el P.E.T.'};
Object.assign(specific,{'cyborg':'Nave pesada con bonificación de daño (+10 %) y habilidad Singularidad II.','promerium':'Mineral para mejorar láseres, cohetes, velocidad y escudos.','seprom':'Mineral para mejorar láseres, cohetes y escudos.','R0K-T01':'Reduce la recarga base de cohetes de 2 a 1 segundo.','MIN-T02':'Reduce a la mitad la recarga de minas.','NC-RRB':'Activa automáticamente el robot de reparación equipado cuando se cumplen las condiciones.','Havoc':'Diseño de VANT rojo, equipable en un dron compatible.','Hercules':'Diseño de VANT azul, equipable en un dron compatible.','Spartan':'Diseño de VANT naranja, equipable en un dron compatible.'});
const itemColors=Object.freeze({'LF-1':'#b5c8db','MP-1':'#f3c27a','LF-2':'#81bfff','LF-3':'#e66060','LF-4':'#ffdc38','Odysseus':'#50dfda','LF-P01':'#edb850','LCB-10':'#e85c57','MCB-25':'#82d975','MCB-50':'#6baaff','UCB-100':'#e4edf9','SAB-50':'#77d7e5','RSB-75':'#eeb864','SG3N-A01':'#d7b14a','SG3N-A02':'#eac04a','SG3N-A03':'#f4ca4a','SG3N-B02':'#ffd528','SG3N-B03':'#ffe65a','G3N-1010':'#90afa6','G3N-2010':'#7bcbbc','G3N-3210':'#a7cf69','G3N-3310':'#5fe0a0','G3N-6900':'#61bbff','G3N-7900':'#e6cc70','Havoc':'#ff3838','Hercules':'#398dff','Spartan':'#ff8a24','green-key':'#49f79a'});
function itemColor(category,p){if(category==='ships'||category==='designs'){const model=window.ggGraphics161?.playerStyle(category==='ships'?p.id:p.ship,category==='designs'?p.id:null,true);if(model)return model.color;}return equipmentRecipe(category,p.id)?.[2]||itemColors[p.id]||palette[category]||'#94afd2';}
const generic={ships:'Casco pilotable. Elige según vida, velocidad y espacios de equipamiento.',designs:'Diseño compatible con la nave indicada. Consulta sus bonificaciones.',lasers:'Arma láser equipable en la nave o en un VANT compatible. Consume munición al disparar.',ammo:'Munición consumible para ataques láser.',rockets:'Munición de cohete para ataques al objetivo.',specialRockets:'Cohete consumible con efecto especial.',launchers:'Lanzador equipable en la ranura exclusiva de lanzamisiles de la nave. Requiere munición Hellstorm.',launcherAmmo:'Munición consumible para lanzadores Hellstorm.',mines:'Dispositivo consumible que se coloca en el mapa.',consumables:'Recurso consumible del piloto.',cpus:'Extra equipable en la nave. Consulta sus requisitos de activación.',robots:'Robot equipable para recuperar puntos de vida de la nave.',shields:'Generador defensivo equipable en nave o VANT compatible.',engines:'Generador de velocidad equipable en la nave.',drones:'VANT equipable con armas o escudos compatibles.',pet:'Compañero auxiliar que utiliza combustible y admite módulos.',fuel:'Consumible para el P.E.T.',petGear:'Módulo equipable en el P.E.T.'};
const names={hp:'Vida',speed:'Velocidad',damage:'Daño',shield:'Escudo',absorption:'Absorción',lasers:'Ranuras láser',generators:'Generadores',extras:'Extras',cargo:'Bodega',multiplier:'Multiplicador',capacity:'Capacidad',drain:'Drenaje',duration:'Duración',cooldown:'Recarga',intervalMs:'Intervalo de disparo',miss:'Probabilidad de fallo',slots:'Ranuras',uses:'Usos',seconds:'Tiempo de reparación',perMinute:'Reparación por minuto',fuelCapacity:'Capacidad de combustible',levelMax:'Nivel máximo',pieces:'Piezas'};
const bonusNames={hp:'Vida',shield:'Escudo',damage:'Daño',honor:'Honor',experience:'Experiencia'};
const fmt=n=>Number(n).toLocaleString('es-CL');
function describe(category,p){const parts=[p.id==='nave-chile'?'Nave nacional de clase Champion. +5 % daño y +10 % honor.':specific[p.id]||generic[category]||'Artículo del catálogo.'];if(category==='cpus'&&p.slots)parts.push('Añade '+p.slots+' espacios extra.');if(category==='ammo'&&p.shieldOnly)parts.push('Solo afecta al escudo.');if(category==='lasers'&&Number.isFinite(p.damage))parts.push('Daño base por láser: '+fmt(p.damage)+'.');if(category==='shields'&&Number.isFinite(p.shield))parts.push('Aporta '+fmt(p.shield)+' de escudo y '+fmt(p.absorption*100)+' % de absorción.');if(category==='engines'&&Number.isFinite(p.speed))parts.push('Aumenta la velocidad base en '+fmt(p.speed)+'.');if(category==='ammo'&&Number.isFinite(p.multiplier))parts.push('Multiplicador ×'+fmt(p.multiplier)+'.');if(category==='designs'&&p.ship)parts.push('Compatible con '+p.ship.toUpperCase()+'.');return parts.join(' ');}
function stats(p){const result=[];for(const [k,label] of Object.entries(names)){if(typeof p[k]!=='number'||!Number.isFinite(p[k]))continue;const v=p[k];result.push([label,['absorption','miss'].includes(k)?fmt(v*100)+' %':['duration','cooldown','intervalMs'].includes(k)?fmt(v/1000)+' s':k==='seconds'?fmt(v)+' s':k==='multiplier'?'×'+fmt(v):fmt(v)]);}for(const [k,v] of Object.entries(p.bonus||{}))if(typeof v==='number')result.push([bonusNames[k]||k,(v>=1?'+':'')+fmt(Math.round((v-1)*10000)/100)+' %']);return result;}

 // Each equipment code has a deliberately assigned silhouette and accent.
 // G-KK1 follows the approved six-point star and orange core reference.
 const recipes={
 petGear:{'G-KK1':['kamikaze',0,'#ffc773'],'G-AL1':['magnet',0,'#69e7bd'],'G-REP1':['repair',0,'#65e6ac'],'G-AR1':['crystal',0,'#d3a1ff'],'G-RL1':['radar',0,'#54d9ef'],'G-EL1':['target',0,'#ff7268'],'CSR-02':['repair',2,'#e6d67b'],'CGM-02':['shield',4,'#63acff'],'G-TRA1':['cargo',0,'#efb96a']},
 lasers:{'LF-1':['gun',0],'MP-1':['gun',1],'LF-2':['gun',2],'LF-3':['gun',3],'LF-4':['gun',4],'Odysseus':['gun',5],'LF-P01':['gun',6]},
 shields:{'SG3N-A01':['shield',0],'SG3N-A02':['shield',1],'SG3N-A03':['shield',2],'SG3N-B02':['shield',3],'SG3N-B03':['shield',5]},
 engines:{'G3N-1010':['engine',0],'G3N-2010':['engine',1],'G3N-3210':['engine',2],'G3N-3310':['engine',3],'G3N-6900':['engine',4],'G3N-7900':['engine',5]},
 robots:{'REP-S':['repairPod',0,'#e8bf61'],'REP-1':['repairPod',1,'#ffe181'],'REP-2':['repairPod',2,'#e5da42'],'REP-3':['repairPod',3,'#f36d65'],'REP-4':['repairPod',4,'#e4a9f0']},
 cpus:{'SL-01':['slotBoard',0,'#368ef5'],'SL-02':['slotBoard',1,'#368ef5'],'SL-03':['slotBoard',2,'#368ef5'],'SL-04':['slotBoard',3,'#368ef5'],'R0K-T01':['turboBlock',0,'#d4bd98'],'MIN-T02':['cpuBoard',0,'#b8c4cd'],'ISH-01':['cpuBoard',1,'#e4d9bd'],'SMB-01':['cpuBoard',2,'#86d2d8'],'NC-RRB':['cpuBoard',3,'#8faed0'],'CLO4K-CPU':['cpuBoard',4,'#8ac3c5'],'CLO4K-XL-CPU':['cpuBoard',5,'#da9d9f'],'AROL-X':['triangleCPU',0,'#b4c5d7'],'RL-LB1':['cpuBoard',6,'#ff544a'],'AIM-02':['cpuBoard',7,'#80c2c4'],'NC-AWB':['cpuBoard',8,'#e7e3d6'],'AJP-01':['jumpCPU',0,'#ff9b32'],'GEMINEX-XI':['compressor',0,'#f5dfad']},
 ammo:{'LCB-10':['cell',0],'MCB-25':['cell',1],'MCB-50':['cell',2],'UCB-100':['cell',3],'RSB-75':['cell',4],'SAB-50':['cell',5]},
 rockets:{'R-310':['missile',0,'#aab4c5'],'PLT-2026':['missile',1,'#f6b84f'],'PLT-2021':['missile',2,'#e96555'],'PLT-3030':['missile',3,'#63c6ed']},
 specialRockets:{'PLD-8':['missile',5,'#b79bea'],'DCR-250':['missile',6,'#68e3a6'],'R-IC3':['missile',7,'#9ddfff']},
 launchers:{'HST-1':['launcher',3,'#e4ae63'],'HST-2':['launcher',5,'#74c8f4']},
 launcherAmmo:{'ECO-10':['cell',6,'#98c8a6'],'SAR-01':['cell',7,'#4eb8dd'],'SAR-02':['cell',8,'#7d9af5'],'HSTRM-01':['cell',9,'#f0b469'],'UBR-100':['cell',10,'#e96964'],'CBR':['cell',11,'#c694e8']},
 mines:{'ACM-01':['mine',0],'DDM-01':['mine',1],'SABM-01':['mine',2],'SLM-01':['mine',3],'EMPM-01':['mine',4]},
 consumables:{'EMP':['radar',2],'log-disk':['disk',0],'green-key':['key',0]},
 resources:{promerium:['crystal',2,'#f4bc58'],seprom:['crystal',3,'#e2a4ff']},
 fuel:{'pet-fuel':['cargo',2,'#69ddd8']}
 };
 function equipmentRecipe(category,id){return recipes[category]?.[id]||null;}
 function individualEquipment(c,category,id,color){
  const spec=equipmentRecipe(category,id);if(!spec)return false;
  const [kind,n,accent=color]=spec; color=accent;
  const steel=c.createLinearGradient(-46,-32,46,32);steel.addColorStop(0,'#d4e3eb');steel.addColorStop(.28,'#70899b');steel.addColorStop(.53,'#263a4b');steel.addColorStop(.77,'#526a7a');steel.addColorStop(1,'#111e2b');
  const dark='#14212e',light='#a8c1d0';c.lineWidth=1.5;c.lineJoin='round';
  function p(points,fill=steel,stroke=light){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.stroke();}
  function r(x,y,w,h,fill=steel,stroke=light){p([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,stroke);}
  function ring(x,y,radius,fill=dark,stroke=color){c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.stroke();}
  function line(points,stroke=color,w=2){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=stroke;c.lineWidth=w;c.stroke();c.lineWidth=1.5;}
  function radial(sides,radius,rot=0){return Array.from({length:sides},(_,i)=>{const a=rot+i*2*Math.PI/sides;return [Math.cos(a)*radius,Math.sin(a)*radius];});}
  function glow(x,y,w,h){c.save();c.shadowColor=color;c.shadowBlur=9;r(x,y,w,h,color,color);c.restore();}
  switch(kind){
   case 'kamikaze':{c.fillStyle='#122533';c.fillRect(-39,-39,78,78);c.strokeStyle='#80a9c3';c.strokeRect(-39,-39,78,78);const star=Array.from({length:12},(_,i)=>{const a=-Math.PI/2+i*Math.PI/6,r=i%2?20:35;return [Math.cos(a)*r,Math.sin(a)*r];});c.lineWidth=2.4;p(star,'#627d8c','#c4dbe8');c.lineWidth=3;ring(0,0,15,'#ce7934','#ffc773');c.lineWidth=1.5;ring(0,0,6,'#ffe3ad','#ffe3ad');break;}
   case 'repairPod':{const pods=n>=3?n-1:1;const xs=pods===1?[0]:pods===2?[-18,18]:[-27,0,27];for(const x of xs){const y=pods>1?3:0,w=pods===3?13:19;const levels=n===2?2:1;for(let j=0;j<levels;j++){const dy=y+(j-(levels-1)/2)*14;p([[x-w,dy-7],[x-w+5,dy-14],[x+w-5,dy-14],[x+w,dy-7],[x+w,dy+9],[x+5,dy+15],[x-5,dy+15],[x-w,dy+9]],steel);p([[x-w+5,dy+5],[x+w-5,dy+5],[x+9,dy+17],[x,dy+23],[x-9,dy+17]],color+'bb',color);r(x-w-4,dy-3,2*w+8,7,dark,light);for(const k of [-1,1])r(x+k*(w-3)-3,dy-2,6,4,color,color);}p([[x-w+5,y-12-(levels-1)*7],[x-8,y-24-(levels-1)*7],[x+8,y-24-(levels-1)*7],[x+w-5,y-12-(levels-1)*7]],n===0?'#c8d5db':'#f2edf0',color);line([[x-7,y-20-(levels-1)*7],[x+7,y-20-(levels-1)*7]],color,3);}break;}
   case 'slotBoard':{c.save();c.rotate(-Math.PI/4);r(-28,-26,56,52,'#1855a5','#7dc5ff');r(-24,-22,48,44,'#2875d2','#468fe7');const count=[2,4,6,10][n],cols=n===3?5:n===2?3:2,rows=Math.ceil(count/cols),cw=cols===5?6:9;for(let i=0;i<count;i++){const x=(i%cols-(cols-1)/2)*(cw+5),y=(Math.floor(i/cols)-(rows-1)/2)*19;r(x-cw/2,y-7,cw,14,'#101824','#101824');line([[x-cw/2+1,y-5],[x-cw/2+1,y+5]],'#e5e9ef',2);}for(const x of [-23,23])for(const y of [-21,21])ring(x,y,1.7,'#a9cdeb','#a9cdeb');c.restore();break;}
   case 'turboBlock':{p([[-23,-26],[18,-32],[30,-20],[30,23],[-9,33],[-23,22]],dark,light);p([[-23,-26],[-9,-15],[-9,33],[-23,22]],steel);p([[-9,-15],[30,-20],[30,23],[-9,33]],'#182331',light);for(let i=0;i<5;i++)line([[i*6-5,-12-i],[i*6-5,24-i]],'#c9bda3',2);break;}
   case 'triangleCPU':p([[-37,-23],[37,-23],[0,34]],steel);p([[-25,-14],[25,-14],[0,23]],dark,'#8297a9');ring(0,-2,8,steel);ring(0,-2,3,'#d5e8fa');break;
   case 'jumpCPU':p([[-32,-23],[-9,-32],[25,-27],[39,-6],[25,30],[-12,33],[-36,12]],steel);p([[-27,-18],[0,-25],[24,-16],[26,14],[0,26],[-26,15]],dark);ring(0,0,17,'#713b20',color);ring(0,0,10,'#ffb33e',color);ring(0,0,4,'#fff4bd');for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);line([[15,0],[24,0]],color,3);c.restore();}break;
   case 'compressor':p(radial(8,31,Math.PI/8),dark,light);for(let i=0;i<8;i++){c.save();c.rotate(i*Math.PI/4);r(18,-6,9,12,steel);c.restore();}ring(0,0,18,steel,'#fff0d0');ring(0,0,11,'#101923','#e8bd79');break;
   case 'cpuBoard':{c.save();c.rotate(-Math.PI/4);const bases=['#34424d','#c9c5b3','#283943','#0b1726','#365e65','#3c2934','#dedcce','#33464d','#1c2630'];r(-28,-27,56,54,bases[n],light);for(const y of [-23,23])for(let i=0;i<7;i++)r(-21+i*7,y-1,3,3,'#d5d0b6','#d5d0b6');if(n===0||n===7){const count=n===0?2:4;for(let i=0;i<count;i++)ring((i%2?1:-1)*10,n===0?0:(i<2?-10:10),6,steel,color);}else if(n===1){for(let x=-18;x<19;x+=9)for(let y=-18;y<19;y+=9)r(x-3,y-3,6,6,'#e4dfce','#7c878a');}else if(n===2){ring(0,0,15,dark);for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2);r(9,-4,11,8,steel);c.restore();}ring(0,0,6,color);}else if(n===4||n===5){r(-18,-18,36,36,dark,color);r(-11,-11,22,22,steel,n===5?'#fff0ea':color);if(n===5)r(-5,-5,10,10,dark,'#fff0ea');}else if(n===6){for(let i=0;i<3;i++){c.save();c.rotate(i*Math.PI*2/3);p([[-4,0],[-7,-18],[0,-23],[7,-18],[4,0]],color,color);c.restore();}ring(0,0,6,'#fdaea3');}else{r(-17,-15,34,30,dark,color);line([[-11,-7],[11,-7]],color,2);line([[-11,0],[n===3?4:11,0]],color,2);if(n===8){line([[0,3],[0,12]],color,2);line([[-5,8],[5,8]],color,2);}}c.restore();break;}
   case 'magnet':p([[-42,-25],[-20,-32],[-13,-17],[-24,-10],[-24,10],[-13,17],[-20,32],[-42,25],[-49,0]]);p([[42,-25],[20,-32],[13,-17],[24,-10],[24,10],[13,17],[20,32],[42,25],[49,0]]);ring(0,0,12);glow(-5,-5,10,10);line([[-22,0],[-10,0],[10,0],[22,0]]);break;
   case 'repair':{const w=22+(n%3)*4,h=15+Math.floor(n/3)*4;p([[-w,-h],[-w+8,-h-9],[w-8,-h-9],[w,-h],[w,h],[w-8,h+9],[-w+8,h+9],[-w,h]]);for(const s of [-1,1]){p([[s*w,-9],[s*(w+9),-21+n],[s*(w+18),-13+n],[s*(w+11),9],[s*(w+18),18-n],[s*(w+5),23-n],[s*w,9]]);ring(s*(w+9),0,4+n%3);}r(-12,-12,24,24,dark);glow(-4,-9,8,18);glow(-9,-4,18,8);break;}
   case 'crystal':{const w=16+4*n;p([[0,-35],[w,-11],[w+8,16],[0,34],[-w-5,14],[-w,-13]],color+'77',color);p([[0,-35],[5,-7],[0,34],[-w-5,14]],color+'44',color);p([[0,-35],[w,-11],[5,-7]],color,color);if(n<2){p([[-43,-13],[-30,-22],[-20,-9],[-27,20],[-42,15]]);p([[43,-13],[30,-22],[20,-9],[27,20],[42,15]]);}break;}
   case 'radar':{const a=22+n*4;p([[-35,12],[-15,-6],[15,-6],[35,12],[18,29],[-18,29]]);line([[0,14],[0,-13]],light,4);p([[-a,-26],[0,-12],[a,-26],[a-6,-9],[0,4],[-a+6,-9]],steel);ring(0,-13,5);for(let i=0;i<=n;i++)line([[-12-i*6,-22-i*4],[0,-30-i*2],[12+i*6,-22-i*4]]);break;}
   case 'target':ring(0,0,28+n*3,steel);ring(0,0,19,dark);ring(0,0,8,color+'55');for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2+n*.3);p([[18,-4],[42,-8],[42,8],[18,4]]);line([[10,0],[22,0]]);c.restore();}break;
   case 'shield':{const sides=4+n%5,rad=30+(n%3)*2;p(radial(sides,rad,-Math.PI/2+n*.08));p(radial(sides,rad-8,-Math.PI/2+n*.08),dark,color);for(let i=0;i<2+Math.floor(n/2);i++){c.save();c.rotate(i*2*Math.PI/(2+Math.floor(n/2)));p([[-5,-24],[5,-24],[10,-12],[-10,-12]],steel,color);c.restore();}ring(0,0,8+n%4,color+'88');break;}
   case 'cargo':{const w=25+n*5;p([[-w,-24],[w,-24],[w+6,-13],[w+6,23],[-w-6,23],[-w-6,-13]]);r(-w+6,-13,2*w-12,27,dark);for(let i=0;i<n+2;i++)glow(-w+10+i*(2*w-20)/(n+2),-8,5,16);line([[-w,-24],[-w+6,-33],[w-6,-33],[w,-24]],light);break;}
   case 'launcher':{const rows=n===3?[-20,0,20]:[-24,-12,0,12,24];p([[-43,-31],[-15,-38],[29,-32],[43,-23],[43,23],[29,32],[-15,38],[-43,31]],steel,color);for(const y of rows){r(-35,y-4,57,8,dark,light);glow(-29,y-2,29,4);p([[22,y-5],[39,y-5],[45,y],[39,y+5],[22,y+5]],steel,color);}r(-46,-17,9,34,dark,color);break;}
   case 'gun':{const count=[1,2,1,2,3,1,2][n]||1,span=13+Math.floor(n/3)*5;for(let i=0;i<count;i++){const y=(i-(count-1)/2)*19;const end=29+(n%4)*4;p([[-42,y-8],[-30,y-11],[end-12,y-8],[end,y-3],[end,y+3],[end-12,y+8],[-30,y+11],[-42,y+8]]);r(-24,y-4,span,8,dark);glow(-22,y-2,span-4,4);}p([[-44,-13-n%4*4],[-28,-9],[-28,9],[-44,13+n%4*4]]);if(n>=3)r(-13,-29+n%3*3,12+n,5,steel,color);if(n===0)r(-36,-15,16,30,steel,light);if(n===1)line([[-30,-15],[-8,0],[-30,15]],color,3);if(n===2){p([[-27,-20],[14,-13],[29,0],[14,13],[-27,20]],dark,color);glow(-19,-3,34,6);}if(n===3){p([[-27,-25],[-6,-20],[-6,20],[-27,25]],steel,color);ring(-15,0,7,dark,color);}if(n===4){r(-38,-29,10,58,dark,color);for(const y of [-18,0,18])ring(20,y,4,color,light);}if(n===5){p([[-36,-17],[-11,-30],[25,-17],[43,0],[25,17],[-11,30],[-36,17]],dark,color);ring(3,0,14,steel,color);ring(3,0,8,color,light);}if(n===6){p([[-34,-24],[4,-16],[24,0],[4,16],[-34,24]],steel,color);ring(-13,0,10,dark,color);glow(-18,-2,10,4);}break;}
   case 'engine':{const w=30+n*2,h=13+n%3*5;p([[-w,-h],[-w+12,-h-8],[20,-h-6],[38,-h/2],[38,h/2],[20,h+6],[-w+12,h+8],[-w,h]]);for(let i=0;i<n+2;i++)r(-w+7+i*(w+16)/(n+2),-h+2,5,h*2-4,dark,color);p([[-w-10,-h+3],[-w,-h],[-w,h],[-w-10,h-3]],color+'77',color);break;}
   case 'chip':{const w=18+n*4,h=19+n%2*5;p([[-w,-h],[-w+7,-h-6],[w-7,-h-6],[w,-h],[w,h],[-w,h]]);for(let i=0;i<n+3;i++){const x=-w+4+i*(2*w-8)/(n+2);r(x,-h-12,4,8,steel,color);r(x,h,4,7,steel,color);}r(-10,-10,20,20,dark);glow(-6,-6,12,12);break;}
   case 'veil':p([[-38,-18],[0,-33],[38,-18],[29,17],[0,31],[-29,17]],steel);for(let i=0;i<n+2;i++){const d=i*10;p([[-25+d,-16],[0,-25+d],[25-d,-16],[0,21-d]],dark,color);}break;
   case 'missile':case 'cell':{const count=kind==='cell'?1+n%3:1,w=kind==='cell'?31+n%4*3:32+n%4*3;for(let i=0;i<count;i++){const y=(i-(count-1)/2)*17,h=5+n%3*2;p([[-w,y-h],[-w+7,y-h-3],[w-14,y-h],[w+7,y],[w-14,y+h],[-w+7,y+h+3],[-w,y+h]]);glow(-w+12,y-3,10+n%4*3,6);if(kind==='missile'){if(n===3||n===7)ring(w-9,y,4,color,light);if(n===1||n===6)r(-5,y-h,8,h*2,color,light);if(n===2||n===5)line([[w-20,y-h],[w-13,y],[w-20,y+h]],color,3);p([[-w+8,y],[-w-6,y-h-9-n%3*3],[-w+22,y-h]]);p([[-w+8,y],[-w-6,y+h+9+n%3*3],[-w+22,y+h]]);}else if(n>=3)r(w-20,y-4,9+n%3,8,steel,color);}break;}
   case 'mine':{const sides=5+n;p(radial(sides,27,-Math.PI/2));for(let i=0;i<sides;i++){c.save();c.rotate(i*Math.PI*2/sides);p([[19,-4],[35+n%3,-6],[35+n%3,6],[19,4]]);c.restore();}ring(0,0,13,dark);ring(0,0,5+n%3,color+'88');break;}
   case 'disk':ring(0,0,32,steel);ring(0,0,22,dark);ring(0,0,8,steel);for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);r(12,-2,8,4,color,color);c.restore();}break;
   case 'key':ring(-20,0,15,steel);ring(-20,0,8,dark);p([[-7,-5],[39,-5],[39,6],[31,6],[31,15],[24,15],[24,6],[15,6],[15,11],[8,11],[8,5],[-7,5]],steel,color);break;
  }
  c.fillStyle='#dbe8ef';c.font='9px system-ui';c.textAlign='center';c.fillText(id,0,42);return true;
 }

// GG_RC8500_TEXTURES
const shopShip8500={"champion-usa":"f0034","solace":"f0036","diminisher":"f0038","spectrum":"f0040","sentinel":"f0042","goal":"f0051"};
function selectedArt8500(category,p){
 const id=String(p?.id||'').toLowerCase();
 if(category==='designs'&&(!p.ship||String(p.ship).toLowerCase()==='goliath')&&window.ggVisualTheme?.current()==='classic'&&shopShip8500[id])return {id:shopShip8500[id],atlas:true};
 if(id==='xenomit'||id==='xenomita')return {id:'f7072'};
 if(id==='r-ic3'&&window.ggVisualTheme?.current()!=='classic')return {id:'f0949'};
 if(id==='battle-repair')return {id:'f6597'};
 if(category==='pet'&&id==='pet-10')return {id:'f7017'};
 return null;
}
function suppliedShop8500(category,p,artInfo,forceGold){
 const img=new Image(),url='./retro/rc8500/'+artInfo.id+'.png?v=8500';
 if(!artInfo.atlas){img.className='gg-item-art';img.alt=p.name||p.id;img.width=144;img.height=96;img.style.objectFit='contain';img.decoding='async';img.onerror=()=>{img.onerror=null;img.replaceWith(art(category,p,true,forceGold));};img.src=url;return img;}
 const canvas=document.createElement('canvas');canvas.width=288;canvas.height=192;canvas.className='gg-item-art';canvas.setAttribute('role','img');canvas.setAttribute('aria-label',p.name||p.id);const c=canvas.getContext('2d');img.onload=()=>{if(c)c.drawImage(img,0,384,192,192,48,0,192,192);};img.onerror=()=>canvas.replaceWith(art(category,p,true,forceGold));img.src=url;return canvas;
}
function art(category,p,textureFallback=false,forceGold=false){
 if(!textureFallback&&!forceGold){const a=selectedArt8500(category,p);if(a)return suppliedShop8500(category,p,a,forceGold);}
 // RC84.7.7 formation generic
 if(category==='formations'&&!forceGold){const retro8477=window.ggFormationRetro8477?.art(p.id,144,96,'Formación '+(p.name||p.id));if(retro8477)return retro8477;}
 
 // RC84.7.5 Champion 2.0: prioritize approved art, also in classic mode.
 if(!forceGold&&category==='designs'&&window.ggGraphics161?.isChampion20RC8474(p.ship||p.shipId||'goliath',p.id))return art(category,p,textureFallback,true);

 const specialArt=!textureFallback&&window.ggSpecial8458?.art(category,p,()=>art(category,p,true,forceGold));if(specialArt)return specialArt;
 // RC84.5.3 restored Spartan preview; exact historical artwork for all VANT ranks.
 if(!forceGold&&window.ggVisualTheme?.current()==='classic'&&((category==='droneDesigns'&&String(p.id).toLowerCase()==='spartan')||(category==='drones'&&String(p.design).toLowerCase()==='spartan'))){
  const canvas=document.createElement('canvas');canvas.width=144;canvas.height=96;canvas.className='gg-item-art';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Spartan');const c=canvas.getContext('2d');
  if(c&&window.ggRetro845?.spartanArt(c,category,p))return canvas;
 }
 // RC84.5.1 normal Champion preview: same renderer and national livery as flight.
 if(!forceGold&&category==='designs'&&String(p.ship||p.shipId||'goliath').toLowerCase()==='goliath'&&window.ggVisualTheme?.current()==='classic'&&window.ggGraphics161?.normalChampion8451(p.id)){
  const canvas=document.createElement('canvas');canvas.width=288;canvas.height=192;canvas.className='gg-item-art';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Ilustración de '+(p.name||p.id));
  const c=canvas.getContext('2d');if(c){const repaint=()=>{if(window.ggVisualTheme?.current()!=='classic')return;c.save();try{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,288,192);c.fillStyle='#101a24';c.fillRect(0,0,288,192);c.translate(144,96);window.ggGraphics161.drawNormalChampion8451(c,p.id,216,repaint);}finally{c.restore();}};repaint();canvas.dataset.ggTextureKey='champion:'+p.id;canvas.dataset.ggTextureStatus='retro-normal';return canvas;}
 }

 if(!forceGold&&window.ggVisualTheme?.current()==='classic'&&['ships','designs'].includes(category)){
  const ship=String(category==='ships'?p.id:p.ship||'').toLowerCase(),skin=category==='designs'?String(p.id):'',key='sprite:classic-ship-'+ship+(skin&&skin!=='base'?':'+skin:'');
  const local=window.ggLocalPack,atlas=window.ggLocalGoliath;
  if(local?.has(key)&&local.paintArt){
   const canvas=document.createElement('canvas');canvas.width=288;canvas.height=192;canvas.className='gg-item-art';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Ilustración de '+(p.name||p.id));
   const c=canvas.getContext('2d');if(!c)return art(category,p,textureFallback,true);
   c.fillStyle='#101a24';c.fillRect(0,0,288,192);
   local.paintArt(c,key,288,192);return canvas;
  }
  if(!skin&&ship==='goliath'&&atlas?.loaded()){
   const canvas=document.createElement('canvas');canvas.width=288;canvas.height=192;canvas.className='gg-item-art';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Ilustración de '+(p.name||p.id));const c=canvas.getContext('2d');if(c){c.fillStyle='#101a24';c.fillRect(0,0,288,192);c.translate(144,96);if(atlas.draw(c,0,false,216))return canvas;}
  }
  return art(category,p,textureFallback,true);
 }
 if(!textureFallback&&window.ggVisualTheme?.current()!=='classic'&&['drones','droneDesigns'].includes(category)){
  const g=window.ggGraphics161,kind=g?.droneKind(category==='drones'?String(p.id):'iris',p.rank),color=g?.droneColor(category==='droneDesigns'?p.id:p.design),url=g?.vantTextureUrl204?.(kind,color);
  if(url){const img=document.createElement('img');img.className='gg-item-art';img.alt='Ilustración de '+(p.name||p.id);img.width=288;img.height=192;img.style.objectFit='contain';img.style.background='radial-gradient(ellipse at center,#253644,#080e18)';img.decoding='async';img.onerror=()=>{img.onerror=null;img.replaceWith(art(category,p,true));};img.src=url;return img;}
 }
 if(!textureFallback&&(forceGold||window.ggVisualTheme?.current()!=='classic'||(category==='designs'&&(p.ship==='vengeance'||p.ship==='goliath'&&(p.id.endsWith(' 2.0')||p.id==='Champion'||p.id.startsWith('Champion-'))))||['nave-chile','nave-chile-esmeralda','sn_treak','fory','cyborg'].includes(p.id)||(category==='ships'&&['vengeance','nostromo','nostromo-20','cyborg'].includes(p.id)))&&['ships','designs'].includes(category)){
  const g=window.ggGraphics161,model=g?.playerStyle(category==='ships'?p.id:p.ship,category==='designs'?p.id:null,true,forceGold),url=model&&(g.cyborgTextureUrl105?.(model.kind,'shop')||g.vengeanceTextureUrl233?.(model.kind)||g.chileTextureUrl231?.(model.kind)||g.phoenixTextureUrl219?.(model.kind)||g.leonovTextureUrl217?.(model.kind)||g.goliathTextureUrl201?.(model.kind));
  if(url){const img=document.createElement('img');img.className='gg-item-art';img.alt='Ilustración de '+(p.name||p.id);img.width=288;img.height=192;img.style.objectFit='contain';img.style.background='radial-gradient(ellipse at center,#253644,#080e18)';img.decoding='async';img.onerror=()=>{img.onerror=null;img.replaceWith(art(category,p,true,forceGold));};const vengeanceFilter=g.vengeanceFinish?.(model.kind)?.[1];if(vengeanceFilter&&p.id!=='Lightning')img.style.filter=vengeanceFilter;if(model.kind.startsWith('ship-champion-surgeon:'))img.onload=()=>{
 const art=g.championHullArt(model.kind,img);
 if(art===img)return;
 img.onload=null;img.src=art.toDataURL();
};img.src=url;return img;}
 }
 const canvas=document.createElement('canvas');canvas.width=144;canvas.height=96;canvas.className='gg-item-art';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Ilustración de '+(p.name||p.id));const c=canvas.getContext('2d');if(!c)return canvas;
// RC84.3: exact shield key, per item, with async repaint and Gold fallback.
if(!forceGold&&category==='shields'&&window.ggVisualTheme?.current()==='classic'){
 const pack=window.ggLocalPack;
 if(pack?.paintArt(c,'shop:shields:'+String(p.id),144,96))return canvas;
}else if(!forceGold&&!(category==='drones'&&(p.design||p.rank!=null))&&window.ggClassicPack?.shop(c,category,String(p.id),144,96))return canvas;
if(category==='ships'&&String(p.id).toLowerCase()==='goliath'&&!forceGold&&window.ggVisualTheme?.current()==='classic'&&window.ggClassicArt?.goliathPortrait){canvas.width=288;canvas.height=192;window.ggClassicArt.goliathPortrait(c,288,192);return canvas;}
if(['ships','designs'].includes(category)&&(forceGold||window.ggVisualTheme?.current()!=='classic')){canvas.width=288;canvas.height=192;c.scale(2,2);}
const color=itemColor(category,p),id=String(p.id),seed=[...id].reduce((a,b)=>((a*31+b.charCodeAt(0))>>>0),0),variant=seed%5;if(category==='shields'||category==='lasers'&&id==='LF-4'){
 const gold=c.createLinearGradient(0,0,144,96);
 gold.addColorStop(0,'#f4d643');gold.addColorStop(.55,'#bd9318');gold.addColorStop(1,'#80600c');
 c.fillStyle=gold;c.fillRect(0,0,144,96);
 c.strokeStyle='#f8df72';c.strokeRect(1,1,142,94);
}else{
 const glow=c.createRadialGradient(72,48,2,72,48,68);
 glow.addColorStop(0,color+'36');glow.addColorStop(1,'#080e18');c.fillStyle=glow;c.fillRect(0,0,144,96);
}c.translate(72,48);c.lineWidth=1.5;c.strokeStyle=color;
if(window.ggGraphics161&&['ships','designs','drones','pet'].includes(category)){const g=window.ggGraphics161;const model=category==='ships'||category==='designs'?g.playerStyle(category==='ships'?id:p.ship,category==='designs'?id:null,true,forceGold):{kind:category==='pet'?'pet':g.droneKind(id,p.rank),color:category==='drones'?g.droneColor(p.design):color};if(model.kind==='ship-goliath-basic188'&&(forceGold||window.ggVisualTheme?.current()!=='classic')&&g.goliathPortrait188){g.goliathPortrait188(c,model.color);return canvas;}if(model.kind==='ship-nostromo'&&(forceGold||window.ggVisualTheme?.current()!=='classic')&&g.nostromoPortrait183){c.scale(.98,.98);g.nostromoPortrait183(c,model.color);return canvas;}if(model.kind==='ship-cyborg'&&(forceGold||window.ggVisualTheme?.current()!=='classic')&&g.cyborgPortrait105){g.cyborgPortrait105(c,model.color);return canvas;}const scale=category==='drones'?1.9:category==='pet'?1.35:/^(?:classic-)?ship-(phoenix|leonov)(?::|$)/.test(model.kind)?1.15:.85;c.scale(scale,scale);g.draw(c,model.kind,model.color,0,category==='drones'&&p.design==='Spartan'?'sprite:'+model.kind+':Spartan':undefined,forceGold);return canvas;}
if(individualEquipment(c,category,id,color))return canvas;
if(window.ggVisualTheme?.current()==='classic'&&window.ggClassicArt?.equipment&&window.ggClassicArt.equipment(c,category,id,color))return canvas;
const poly=(pts,fill='#253747')=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.stroke();};
const metal=c.createLinearGradient(-35,-25,35,25);metal.addColorStop(0,'#a2bbc9');metal.addColorStop(.45,'#2e4659');metal.addColorStop(1,'#142331');
const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h);};
switch(category){
case 'lasers':case 'launchers':{const barrels=category==='launchers'?2:1+variant%2;for(let i=0;i<barrels;i++){const y=(i-(barrels-1)/2)*17;poly([[-43,y-7],[22,y-7],[42,y-3],[42,y+3],[22,y+7],[-43,y+7]],metal);rect(-20,y-3,30,6,color);}poly([[-40,-19],[-17,-13],[-17,13],[-40,19]],metal);break;}
case 'ammo':case 'rockets':case 'specialRockets':case 'launcherAmmo':{const count=category==='ammo'?3:category==='launcherAmmo'?2:1;for(let i=0;i<count;i++){const y=(i-(count-1)/2)*19;poly([[-35,y-6],[14,y-6],[36,y],[14,y+6],[-35,y+6]],metal);rect(-20,y-4,12+variant*3,8,color);if(category!=='ammo')poly([[-35,y],[-46,y-12],[-20,y-6]],metal);}break;}
case 'shields':{const sides=5+variant;for(const size of [32,23]){const pts=Array.from({length:sides},(_,i)=>{const a=i*2*Math.PI/sides-Math.PI/2;return [Math.cos(a)*size,Math.sin(a)*size];});poly(pts,size===32?metal:color+'88');}break;}
case 'engines':poly([[-39,-17],[18,-17],[34,-8],[34,8],[18,17],[-39,17],[-26,0]],metal);for(let i=0;i<2+variant;i++)rect(-20+i*(45/(2+variant)),-10,5,20,color);break;
case 'mines':case 'robots':{c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.fillStyle=metal;c.fill();c.stroke();for(let i=0;i<6;i++){const a=i*Math.PI/3;c.save();c.rotate(a);rect(22,-4,8,8,metal);c.restore();}c.beginPath();c.arc(0,0,7+variant,0,Math.PI*2);c.fillStyle=color;c.fill();if(category==='robots'){rect(-3,-13,6,26,color);rect(-13,-3,26,6,color);}break;}
case 'droneDesigns':{const g=window.ggGraphics161;if(g){c.scale(1.8,1.8);g.draw(c,'drone-iris',color);return canvas;}poly([[32,0],[-20,-18],[-10,0],[-20,18]],metal);break;}
case 'resources':{const tint=id==='seprom'?'#e2a4ff':'#f4bc58';poly([[0,-32],[27,-12],[22,17],[0,31],[-24,15],[-29,-12]],tint+'88');poly([[0,-32],[8,-7],[0,31],[-29,-12]],tint+'55');poly([[0,-32],[27,-12],[8,-7]],tint);break;}
case 'fuel':poly([[-20,-28],[20,-28],[28,-17],[28,27],[-28,27],[-28,-17]],metal);rect(-17,-7,34,24,color+'88');break;
case 'consumables':if(id==='green-key'){c.beginPath();c.arc(-15,0,13,0,Math.PI*2);c.stroke();rect(-2,-4,38,8,color);rect(24,4,7,11,color);}else if(id==='log-disk'){c.beginPath();c.arc(0,0,27,0,Math.PI*2);c.fillStyle=metal;c.fill();c.stroke();c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.stroke();}else{poly([[0,-27],[29,-12],[29,12],[0,27],[-29,12],[-29,-12]],metal);rect(-10,-10,20,20,color);}break;
default:rect(-31,-23,62,46,metal);for(let i=0;i<6;i++){rect(-26+i*9,-29,4,6,color);rect(-26+i*9,23,4,6,color);}rect(-15,-12,30,24,color+'66');rect(-7,-5,14,10,color);
}
c.fillStyle=color;c.font='9px system-ui';c.textAlign='center';c.fillText(id,0,42);return canvas;}
const boosterStyles={DMG:['burst','#ff5044'],EP:['sun','#ffab36'],HON:['medal','#f4e7d6'],HP:['life','#83e344'],REP:['repair','#c994ff'],RES:['cargo','#f5d54e'],SHD:['shield','#8de9ff'],MUL:['multi','#75c7ff'],NBX:['box','#ffe18b'],QR:['mission','#b8a7ff'],PREMIUM:['crown','#eac060']};
function boosterStyle(code){const prefix=String(code).split('-')[0];const [shape,color]=boosterStyles[prefix]||['multi','#94afd2'];return {shape,color,shared:/-B02$/.test(code)};}
function boosterArt(item){
 const canvas=document.createElement('canvas');canvas.width=144;canvas.height=64;canvas.className='gg-booster-icon';canvas.style.width='100%';canvas.style.objectFit='contain';canvas.setAttribute('role','img');canvas.setAttribute('aria-label',item.name||item.code);
 const c=canvas.getContext('2d');if(!c)return canvas;if(window.ggClassicPack?.shop(c,'boosters',String(item.code),144,64))return canvas;const {shape,color,shared}=boosterStyle(item.code);
 const bg=c.createRadialGradient(72,32,2,72,32,65);bg.addColorStop(0,color+'35');bg.addColorStop(1,'#0b1520');c.fillStyle=bg;c.fillRect(0,0,144,64);c.translate(72,32);
 const poly=(pts,fill=color,stroke='#1a2430')=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1.2;c.stroke();};
 const circle=(x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();};
 const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
 const ray=(pts,stroke=color,w=3)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=stroke;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke();};
 const radial=(n,outer,inner)=>Array.from({length:n*2},(_,i)=>{const a=i*Math.PI/n-Math.PI/2,r=i%2?inner:outer;return [Math.cos(a)*r,Math.sin(a)*r];});
 c.shadowColor=color;c.shadowBlur=7;
 switch(shape){
 case 'burst':poly([[-25,14],[-10,9],[-19,-9],[-3,0],[3,-25],[9,-6],[25,-17],[18,6],[29,11],[8,21],[-10,20]],color);poly([[-8,12],[3,0],[8,14],[18,11],[7,19]],'#ffb06b');break;
 case 'sun':poly(radial(8,27,17),color);circle(0,0,15,'#f07824');circle(0,0,10,'#ffca6a');ray([[-7,0],[7,0]],'#fff0bb',2);break;
 case 'medal':poly([[-19,-26],[-4,-26],[5,-3],[-8,1]],'#fa593e');poly([[19,-26],[4,-26],[-5,-3],[8,1]],'#fa593e');poly(radial(5,19,9),'#e6e8eb');circle(0,0,5,'#fff8ce');break;
 case 'life':poly(radial(4,26,10),color);poly([[-9,-5],[-5,-10],[0,-6],[5,-10],[9,-5],[8,1],[0,9],[-8,1]],'#c7ff8a');ray([[-5,0],[5,0]],'#256f27',2);break;
 case 'repair':c.save();c.rotate(-.70);poly([[-6,-24],[6,-24],[6,-13],[14,-13],[14,-4],[6,-4],[6,23],[-6,23],[-6,-4],[-14,-4],[-14,-13],[-6,-13]],color);c.restore();for(const [x,y] of [[-20,-15],[20,15],[-21,13],[17,-20]])circle(x,y,2.5,'#fff');break;
 case 'cargo':poly([[-20,-23],[20,-23],[12,-6],[4,3],[17,19],[9,24],[0,13],[-9,24],[-17,19],[-4,3],[-12,-6]],color);poly([[-12,-17],[12,-17],[0,-4]],'#fff2ac');break;
 case 'shield':poly([[0,-26],[22,-18],[19,5],[12,18],[0,26],[-12,18],[-19,5],[-22,-18]],color);poly([[0,-18],[15,-13],[12,4],[0,18],[-12,4],[-15,-13]],'#2b92b6');ray([[-12,-8],[0,-13],[12,-8]],'#d8fcff',3);break;
 case 'multi':for(let i=0;i<3;i++){const a=i*2*Math.PI/3-Math.PI/2;circle(Math.cos(a)*15,Math.sin(a)*15,11,['#ff5c4c','#ffbe45','#79dbff'][i]);}poly(radial(4,10,4),'#fff4be');break;
 case 'box':rect(-16,-16,32,32,'#f5dd83');rect(-9,-9,18,18,'#fff5cb');for(const x of [-23,16])for(const y of [-23,16])rect(x,y,7,7,'#ffa840');break;
 case 'mission':poly([[0,-26],[22,-13],[22,12],[0,26],[-22,12],[-22,-13]],color);ray([[-10,0],[-2,9],[13,-9]],'#fff',5);break;
 case 'crown':poly([[-25,-16],[-11,-4],[0,-25],[11,-4],[25,-16],[19,20],[-19,20]],color);rect(-16,12,32,4,'#fff0ad');break;
 }
 c.shadowBlur=0;if(shared){for(const x of [-41,41]){circle(x,-16,4,color);ray([[x-6,-7],[x,-11],[x+6,-7]],color,2);}}
 return canvas;
}
window.ggShopVisual={palette,itemColor,describe,stats,art,equipmentRecipe,boosterStyle,boosterArt};
})();


// GG_RC120_CYBORG_CATALOG

(function(){

 const visual=window.ggShopVisual;

 if(!visual||typeof visual.art!=='function'){
  console.error('RC120: motor visual no disponible');
  return;
 }

 const original=visual.art;

 const atlases={
  base:'cyborg-rc115-atlas.png',
  lava:'cyborg-rc119-lava-atlas.png',
  carbonite:'cyborg-rc119-carbonite-atlas.png',
  blaze:'cyborg-rc119-blaze-atlas.png',
  'black-gold':'cyborg-rc119-black-gold-atlas.png'
 };

 const images=new Map();

 function getImage(skin){

  if(!images.has(skin)){
   const img=new Image();
   img.src='./retro/'+atlases[skin]+'?v=120';
   images.set(skin,img);
  }

  return images.get(skin);
 }

 visual.art=function(category,item,...args){

  const id=String(item?.id||'').toLowerCase();
  const ship=String(item?.ship||'').toLowerCase();

  if(
   !['ships','designs'].includes(category)||
   !(id==='cyborg'||id.startsWith('cyborg-')||ship==='cyborg')
  ){
   return original.call(this,category,item,...args);
  }

  let skin='base';

  for(const name of ['lava','carbonite','blaze','black-gold']){
   if(id.includes(name))skin=name;
  }

  const canvas=document.createElement('canvas');

  canvas.width=192;
  canvas.height=100;
  canvas.className='gg-cyborg-preview-rc120';

  canvas.style.width='100%';
  canvas.style.maxHeight='100px';
  canvas.style.height='100px';
  canvas.style.display='block';
  canvas.style.margin='0 auto';
  canvas.style.objectFit='contain';

  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Cyborg '+skin);

  const c=canvas.getContext('2d');
  const img=getImage(skin);

  function paint(){

   if(img.naturalWidth!==1536||
      img.naturalHeight!==768)return;

   c.clearRect(0,0,192,100);

   // Perspectiva frontal del atlas
   const frame=0;
   const sx=(frame%8)*192;
   const sy=Math.floor(frame/8)*192;

   c.imageSmoothingEnabled=true;
   c.imageSmoothingQuality='high';

   c.drawImage(
    img,sx,sy,192,192,
    28,-18,136,136
   );
  }

  if(img.complete&&img.naturalWidth){
   paint();
  }else{
   img.addEventListener('load',paint,{once:true});
  }

  return canvas;
 };

 console.info('RC120: catalogo Cyborg activo');

})();
