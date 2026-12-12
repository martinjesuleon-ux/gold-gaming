'use strict';
const MAPS={};
for(let c=1;c<=3;c++)for(let n=1;n<=8;n++)MAPS[c+'-'+n]={id:c+'-'+n,company:c,pvp:n>2,base:n===1||n===8};
for(let n=1;n<=5;n++)MAPS['4-'+n]={id:'4-'+n,company:n<=3?n:0,pvp:true,base:false};
for(let n=1;n<=3;n++)MAPS['5-'+n]={id:'5-'+n,company:0,pvp:true,base:n===2,pirate:true};
const routes=[];
function link(from,to,ally,enemy){
 // GG_PORTALS_14_FIX
 if(from==='1-4'&&(to==='2-4'||to==='1-5'))return;
 routes.push({from,to,ally,enemy});
}
for(let c=1;c<=3;c++){
 const x=n=>c+'-'+n;
 for(const [a,b,l,e] of [[1,2,1,13],[2,1,1,16],[2,3,2,5],[2,4,3,5],[3,4,3,5],[5,6,11,15],[5,7,11,15],[6,8,12,17],[7,8,12,17]])link(x(a),x(b),l,e);
 link(x(4),'4-'+c,8,8);link('4-'+c,'4-4',9,9);link('4-4',x(5),10,14);link(x(5),'4-5',11,15);
 for(let d=1;d<=3;d++)if(d!==c){if(c+d!==4)link(x(3),d+'-3',5,5);link(x(4),d+'-4',5,5);link('4-'+c,'4-'+d,8,8);}
}
// Each company battle map connects back to its home sector 4.
for(let company=1;company<=3;company++)link('4-'+company,company+'-4',8,8);
for(const [a,b,l] of [['4-5','5-1',14],['5-1','5-2',14],['5-2','5-3',16],['5-3','4-4',16]])link(a,b,l,l);
for(let company=1;company<=3;company++){
 for(const sector of [6,7])link(company+'-8',company+'-'+sector,12,17);
}
for(const [from,to,ally,enemy] of [
 ['1-4','1-2',2,5],['1-4','1-3',2,5],
 ['1-5','4-4',9,9],['1-6','1-5',10,14],['1-7','1-5',10,14],
 ['2-5','4-4',9,9],['2-6','2-5',10,14],['2-7','2-5',10,14],
 ['3-5','4-4',9,9],['3-6','3-5',10,14],['3-7','3-5',10,14],
 ['3-4','3-2',2,5],['3-4','3-3',2,5],['3-3','3-2',2,5]
])link(from,to,ally,enemy);
link('4-4','5-3',16,16);
link('4-5','1-5',10,14);
link('4-5','2-5',10,14);
link('4-5','3-5',10,14);
link('4-5','5-3',16,16);
link('4-4','4-1',9,9);
link('4-4','4-2',9,9);
link('4-4','4-3',9,9);

 // GG_PORTALS_14_V2
 for(let i=routes.length-1;i>=0;i--){
  const r=routes[i];

  if(
   (r.from==='1-4'&&
    ['2-4','1-5'].includes(r.to))
   ||
   (r.from==='2-4'&&r.to==='1-4')
  ){
   routes.splice(i,1);
  }
 }

 
// GG_PORTALS_24_BEGIN
const allowed24=new Set(['2-2','2-3','4-2','3-3']);

for(let i=routes.length-1;i>=0;i--){
 const r=routes[i];

 if(
  (r.from==='2-4'&&!allowed24.has(r.to))||
  (r.to==='2-4'&&!allowed24.has(r.from))
 ){
  routes.splice(i,1);
 }
}

for(const [from,to,ally,enemy] of [
 ['2-4','2-2',2,5],
 ['2-2','2-4',3,5],
 ['2-4','2-3',2,5],
 ['2-3','2-4',3,5],
 ['2-4','4-2',8,8],
 ['4-2','2-4',8,8],
 ['2-4','3-3',5,5],
 ['3-3','2-4',5,5]
]){
 if(!routes.some(r=>r.from===from&&r.to===to)){
  link(from,to,ally,enemy);
 }
}
// GG_PORTALS_24_END


// GG_PORTALS_23_BEGIN
const allowed23=new Set(['1-3','2-4','2-2']);

for(let i=routes.length-1;i>=0;i--){
 const r=routes[i];

 if(
  (r.from==='2-3'&&!allowed23.has(r.to))||
  (r.to==='2-3'&&!allowed23.has(r.from))
 ){
  routes.splice(i,1);
 }
}

for(const [from,to,ally,enemy] of [
 ['2-3','1-3',5,5],
 ['1-3','2-3',5,5],
 ['2-3','2-4',3,5],
 ['2-4','2-3',2,5],
 ['2-3','2-2',2,5],
 ['2-2','2-3',2,5]
]){
 if(!routes.some(r=>r.from===from&&r.to===to)){
  link(from,to,ally,enemy);
 }
}
// GG_PORTALS_23_END

const sector44={
 '3-5':[5.5,5.5],'2-5':[5.5,.5],'1-5':[.5,3],
 '4-1':[3.5,3.325],'4-3':[4.5,3.325],'4-2':[4,2.35],
 '5-3':[4,3]
};
const portalSectors={
 '2-3':{'1-3':[0.5,5.5],'2-4':[7.5,5.5],'2-2':[7.5,0.5]},
 '2-4':{'2-2':[0.5,0.5],'2-3':[7.5,0.5],'4-2':[4,5.5],'3-3':[0.5,5.5]},
 '2-2':{'2-1':[7.5,0.5],'2-3':[0.5,5.5],'2-4':[7.5,5.5]},
 '1-1':{'1-2':[7,5]},
 '2-1':{'2-2':[1,5]},
 '3-1':{'3-2':[1,1]},
 '1-2':{'1-1':[1,1],'1-3':[7,1],'1-4':[7,5]},
 '1-3':{'1-2':[1,5],'2-3':[7,1],'1-4':[7,5]},
 '4-1':{'1-4':[1,3],'4-4':[4,3],'4-2':[7,1],'4-3':[7,5]},
 '4-2':{'4-1':[1,5],'4-4':[4,3],'2-4':[4,1],'4-3':[7,5]},
 '4-3':{'4-2':[1,1],'4-4':[4,3],'4-1':[7,5],'3-4':[1,3]},
 '1-4':{'1-2':[1,1],'1-3':[7,1],'4-1':[7,3],'3-4':[7,5]},
 '1-5':{'1-6':[1,1],'1-7':[1,5],'4-5':[4,5],'4-4':[7,3]},
 '1-6':{'1-8':[1,5],'1-5':[7,5]},
 '1-7':{'1-8':[1,1],'1-5':[1.6,1]},
 '1-8':{'1-6':[7,1],'1-7':[7,5]},
 '2-5':{'4-4':[1,5],'2-6':[1,1],'2-7':[7,1],'4-5':[7,5]},
 '2-6':{'2-8':[7,1],'2-5':[1,5]},
 '2-7':{'2-5':[1,5],'2-8':[7,1]},
 '2-8':{'2-6':[1,5],'2-7':[7,5]},
 '3-3':{'3-2':[7,5],'2-3':[1,1],'3-4':[1,5]},
 '3-4':{'1-4':[1,1],'4-3':[4,1],'3-2':[7,5],'3-3':[7,1]},
 '3-5':{'3-6':[1,5],'4-4':[1,1],'4-5':[7,1],'3-7':[7,5]},
 '3-6':{'3-8':[7,5],'3-5':[1,1]},
 '3-7':{'3-8':[7,5],'3-5':[1,5]},
 '3-8':{'3-6':[1,5],'3-7':[1,1]},
 '4-5':{'3-5':[5.5,5.5],'1-5':[.5,2.5],'2-5':[5.5,.5],'5-3':[4,3]},
 '4-4':sector44
};
function fixedPortalPosition(map,to,w,h){
 const sector=portalSectors[map]?.[to];
 if(sector)return {x:Math.round(w*sector[0]/8),y:Math.round(h*sector[1]/6)};
}
function portals(map,w=12000,h=8000){
 const list=routes.filter(r=>r.from===map);
 return list.map((r,i)=>{
  const id=r.from+'>'+r.to;
  const fixed=fixedPortalPosition(map,r.to,w,h);
  if(fixed)return {...r,id,...fixed};
  const a=2*Math.PI*i/list.length;
  return {...r,id,x:Math.round(w/2+Math.cos(a)*(w/2-650)),y:Math.round(h/2+Math.sin(a)*(h/2-650))};
 });
}
function requiredLevel(route,company){
 // GG_PROGRESION_MAPAS_ACTIVA
 const owner=MAPS[route.to]?.company||MAPS[route.from]?.company||0;return owner&&company!==owner?route.enemy:route.ally;}
function boxFactor(map,level){if(/^[123]-1$/.test(map))return level>=10?0:level===9?.13:level===8?.25:level===7?.5:1;if(/^4-[123]$/.test(map))return 1.5;return 1;}
function population(map){
 const n=Number(map.split('-')[1]);
 if(/^[123]-/.test(map)){
 if(n===1)return [['Streuner',60]];
 if(n===2)return [['Streuner',50],['Lordakia',50],['Boss Streuner',5],['Boss Lordakia',5]];
 const low=[['Lordakia',15],['Saimon',15],['Mordon',15],['Devolarium',8],['Boss Lordakia',3],['Boss Saimon',3],['Boss Mordon',3],['Boss Devolarium',2]];
 if(n===3)return low;if(n===4)return [...low.filter(([name])=>name!=='Devolarium'&&name!=='Boss Devolarium'),['Sibelon',16],['Boss Sibelon',6]];
 if(n===5)return [['Sibelonit',30],['Lordakium',15],['Boss Sibelonit',5],['Boss Lordakium',3]];
 if(n===6)return [['Kristallin',30],['Kristallon',15],['Cubikon',6],['Kristallin Infectado',5]];
 if(n===7)return [['Kristallin',30],['Kristallon',15],['Boss Kristallin',5],['Boss Kristallon',3]];
 return [['StreuneR',20],['Boss StreuneR',7]];
 }
 if(map==='4-5')return [['Uber-Streuner',10],['Uber-Lordakia',10],['Uber-Mordon',10],['Uber Saimon',10],['Uber-Sibelonit',10],['Uber-Devolarium',8],['Uber Kristallin',8],['Uber Sibelon',6],['Uber-Lordakium',6],['Uber-Kristallon',6],['Boss Kucurbium',10]];
 if(map==='5-1')return [['Interceptor',15],['Barracuda',15]];
 if(map==='5-2')return [['Interceptor',100],['Barracuda',15],['Saboteur',10],['Annihilator',5]];
 if(map==='5-3')return [['Deadly Battleray',4]];
 return [];
}
const GALAXY_ORDER=['alpha','beta','gamma','delta','epsilon','zeta','kappa','lambda','hades','kronos'];
const COMPANIES={1:{name:'MMO',color:'#f06452'},2:{name:'EIC',color:'#57aaff'},3:{name:'VRU',color:'#72df91'}};
function homeBase(map,w=12000,h=8000){
 if(!/^[123]-1$/.test(map))return null;
 const company=Number(map[0]),c=COMPANIES[company];
 const x=Math.round(w*(company===2||company===3?.8:.2)),y=Math.round(h*(company===3?.75:.25));
 if(map==='3-1'){
  const radius=Math.min(1700,w*.2,h*.25);
  return {x,y,radius,artScale:3.2,company,...c};
 }
 return {x,y,radius:650,company,...c};
}
function galaxyPortals(map,company,built,w=12000,h=8000){
 const base=homeBase(map,w,h);if(!base||base.company!==company)return [];
 return GALAXY_ORDER.flatMap((gate,i)=>built.includes(gate)?[{id:'gg:'+gate,kind:'galaxy',gate,to:gate.toUpperCase(),x:base.x+(i%5-2)*220,y:base.y+(i<5?-270:270)}]:[]);
}

// Every directed route has a physical arrival, even when reverse travel is forbidden.
function portalArrival(route,w=12000,h=8000){
 if(!route||!Object.hasOwn(MAPS,route.from)||!Object.hasOwn(MAPS,route.to))return null;
 const exits=portals(route.to,w,h),reverse=exits.find(p=>p.to===route.from);
 if(reverse)return {x:reverse.x,y:reverse.y,portalId:reverse.id};
 const entry=portals(route.from,w,h).find(p=>p.to===route.to);
 if(!entry)return null;
 const x=w-entry.x,y=h-entry.y;
 const nearest=exits.reduce((best,p)=>!best||Math.hypot(p.x-x,p.y-y)<Math.hypot(best.x-x,best.y-y)?p:best,null);
 return nearest?{x:nearest.x,y:nearest.y,portalId:nearest.id}:{x,y,portalId:null};
}

// Teleports use a destination portal too, without creating new travel routes.
function mapJumpArrival(from,to,position,w=12000,h=8000){
 if(!Object.hasOwn(MAPS,to))return null;
 const linked=portalArrival({from,to},w,h);if(linked)return linked;
 const exits=portals(to,w,h),x=Number.isFinite(position?.x)?position.x:w/2,y=Number.isFinite(position?.y)?position.y:h/2;
 const nearest=exits.reduce((best,p)=>!best||Math.hypot(p.x-x,p.y-y)<Math.hypot(best.x-x,best.y-y)?p:best,null);
 return nearest?{x:nearest.x,y:nearest.y,portalId:nearest.id}:{x:w-650,y:h/2,portalId:null};
}

const physicalCache239=new Map();
function physicalPortals239(map,w=12000,h=8000){
 const key=map+':'+w+':'+h;if(physicalCache239.has(key))return physicalCache239.get(key);
 const list=portals(map,w,h);
 for(const r of routes.filter(r=>r.to===map&&!list.some(p=>p.to===r.from))){
  const fixed=fixedPortalPosition(map,r.from,w,h);
  if(fixed){list.push({...fixed,id:'arrival:'+r.from+'>'+map,kind:'arrival',from:map,to:r.from});continue;}
  const source=portals(r.from,w,h).find(p=>p.to===map),a=Math.atan2(h/2-source.y,w/2-source.x);
  let best=null,score=Infinity;
  for(let i=0;i<72;i++){const angle=i*2*Math.PI/72,x=Math.round(w/2+Math.cos(angle)*(w/2-650)),y=Math.round(h/2+Math.sin(angle)*(h/2-650));if(list.some(p=>Math.hypot(p.x-x,p.y-y)<560))continue;const d=Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a)));if(d<score){score=d;best={x,y};}}
  if(!best)throw Error('Portal de llegada sin espacio');
  list.push({...best,id:'arrival:'+r.from+'>'+map,kind:'arrival',from:map,to:r.from});
 }
 physicalCache239.set(key,list);return list;
}
function linkedPortalArrival239(route,w=12000,h=8000){
 if(!route||!routes.some(r=>r.from===route.from&&r.to===route.to))return null;
 const p=physicalPortals239(route.to,w,h).find(p=>p.id===route.to+'>'+route.from||p.id==='arrival:'+route.from+'>'+route.to);
 return p?{x:p.x,y:p.y,portalId:p.id}:null;
}
module.exports={MAPS,routes,portals,physicalPortals239,linkedPortalArrival239,portalArrival,mapJumpArrival,requiredLevel,population,boxFactor,GALAXY_ORDER,homeBase,galaxyPortals};
