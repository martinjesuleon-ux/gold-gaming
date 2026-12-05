'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),Module=require('node:module'),assert=require('node:assert/strict'),vm=require('node:vm');
const MARK='GG_VANT_CONFIG_BONUS_RC8481';
function patch(file,s){
 if(s.includes(MARK))return s;
 function r(a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)>=0)throw Error('Ancla incompatible o ambigua en '+file+': '+a.slice(0,100));s=s.slice(0,i)+b+s.slice(i+a.length);}
 if(file==='equipment-v13.js'){
  r('{rankBonus,designBonus}', '{rankBonus}');
  r('*designBonus(item.droneDesign).damage','');
  r('*designBonus(item.droneDesign).shield','');
  r('const droneItems=[],mounted=new Set(),ranked=[];','const droneItems=[],mounted=new Set(),ranked=[];let damageDesigns=0,shieldDesigns=0,hpDesigns=0;');
  r('mounted.add(d.id);ranked.push(drone);','mounted.add(d.id);ranked.push(drone);const design=configIndex===1?drone.design2:drone.design;if(design===\'Havoc\'||design===\'Spartan\')damageDesigns++;if(design===\'Hercules\'||design===\'Spartan\'){shieldDesigns++;hpDesigns++;}');
  r('return {...base,damage:Math.round(base.damage*rank.damage),shield:Math.round(base.shield*rank.shield),droneRank:rank.mean,droneCount:drones.length};','const bonus={damage:1+damageDesigns/100,shield:1+shieldDesigns/100,hp:1+hpDesigns/100};return {...base,hp:Math.round(base.hp*bonus.hp),damage:Math.round(base.damage*rank.damage*bonus.damage),shield:Math.round(base.shield*rank.shield*bonus.shield),droneRank:rank.mean,droneCount:drones.length,droneDesignBonus:bonus};');
 }else if(file==='server.js'){
  // Hull bonus includes flat pilot-tree hull bonus; the base hull is already
  // multiplied in equipment-v13. Other formation/design/booster bonuses remain.
  r('hp:(l.hp+(p.pilotBonus.hp||0))*(p.designBonus.hp||1)','hp:(l.hp+(p.pilotBonus.hp||0)*(l.droneDesignBonus?.hp||1))*(p.designBonus.hp||1)');
 }else if(file==='public/gold-v13.js'){
  r("el('small','Da\u00f1o +'+(['Havoc','Spartan'].includes(design?.code)?10:0)+' % \u00b7 Escudo +'+(['Hercules','Spartan'].includes(design?.code)?10:0)+' %')","el('small','Da\u00f1o +'+(['Havoc','Spartan'].includes(design?.code)?1:0)+' % \u00b7 Escudo +'+(['Hercules','Spartan'].includes(design?.code)?1:0)+' % \u00b7 Vida +'+(['Hercules','Spartan'].includes(design?.code)?1:0)+' %')");
  r("Havoc: +10 % da\u00f1o \u00b7 Hercules: +10 % escudo \u00b7 Spartan: ambos. Se aplica al equipo montado en cada VANT.","Por dise\u00f1o: Havoc +1 % da\u00f1o; Hercules +1 % vida y escudo; Spartan +1 % da\u00f1o, vida y escudo. Hasta +10 % por atributo, solo en la configuraci\u00f3n equipada.");
  r("{Havoc:'+10 % da\u00f1o',Hercules:'+10 % escudo',Spartan:'+10 % da\u00f1o y escudo'}","{Havoc:'+1 % da\u00f1o',Hercules:'+1 % vida y escudo',Spartan:'+1 % da\u00f1o, vida y escudo'}");
 }else throw Error('Archivo desconocido: '+file);
 return '// '+MARK+'\n'+s;
}
function verify(source,file,server){
 const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(source,file);
 const {configurations}=m.exports;
 const catalog=require(path.join(path.dirname(file),'data/catalog-v13.json'));
 const ship=catalog.ships.find(x=>x.id==='goliath')||catalog.ships.find(x=>x.lasers>=1&&x.generators>=1);
 const laser=catalog.lasers.find(x=>x.id==='LF-4'),shield=catalog.shields.find(x=>x.id==='SG3N-B03');
 assert(ship&&laser&&shield,'Faltan elementos de prueba');
 const owned=new Map([['laser',{code:laser.id,category:'lasers',level:1}],['shield',{code:shield.id,category:'shields',level:1}]]);
 const drones=[];for(let i=0;i<10;i++){const id='d'+i;owned.set(id,{code:i===8?'apis':i===9?'zeus':'iris',category:'drones',level:1,points:0,design:null,design2:null});drones.push({id,items:[]});}
 const configs=[{ship:['laser','shield'],drones},{ship:['laser','shield'],drones}];
 const set=(c1,c2)=>{for(let i=0;i<10;i++){owned.get('d'+i).design=c1[i]||null;owned.get('d'+i).design2=c2[i]||null;}return configurations(ship.id,configs,owned);};
 const [base]=set([],[]);
 function expect(x,d,h,s){assert.equal(x.damage,Math.round(base.damage*(1+d/100)));assert.equal(x.hp,Math.round(base.hp*(1+h/100)));assert.equal(x.shield,Math.round(base.shield*(1+s/100)));}
 for(let n=0;n<=10;n++){
  const [a,b]=set(Array(n).fill('Havoc'),Array(n).fill('Hercules'));expect(a,n,0,0);expect(b,0,n,n);
  const [sp,empty]=set(Array(n).fill('Spartan'),[]);expect(sp,n,n,n);expect(empty,0,0,0);
 }
 const [mix,other]=set(['Havoc','Havoc','Hercules','Spartan','Spartan'],['Hercules']);expect(mix,4,3,3);expect(other,0,1,1);
 const [a,b]=set(Array(10).fill('Havoc'),Array(10).fill('Hercules'));
 // Verify the exact live loadout function recalculates hull from the active
 // configuration; keep damage ratio instead of retaining previous max hull.
 const begin=server.indexOf('function applyLoadout(p,l){'),end=server.indexOf('function rememberDeath(p)',begin);
 assert(begin>=0&&end>begin,'No se localiza applyLoadout para la prueba');
 const body=server.slice(begin,end).trim();
 const apply=vm.runInNewContext(body+'\napplyLoadout',{cpuEnabled:()=>false,applyFormation:p=>{p.maxHp=Math.round(p.unformedStats.hp);p.maxShield=Math.round(p.unformedStats.shield);p.hp=Math.min(p.hp,p.maxHp);}});
 const input=(s,active)=>({...s,ship:ship.id,active,pilotBonus:{hp:10000},formation:'normal'});
 const p={hp:base.hp+10000,maxHp:base.hp+10000,shield:base.shield,activeConfig:0};
 apply(p,input(a,0));assert.equal(p.maxHp,base.hp+10000);
 apply(p,input(b,1));assert.equal(p.maxHp,Math.round((base.hp+10000)*1.1));
 assert.equal(p.hp,p.maxHp);
 apply(p,input(a,0));assert.equal(p.maxHp,base.hp+10000);assert.equal(p.hp,p.maxHp);
 p.hp=Math.round(p.maxHp/2);apply(p,input(b,1));assert(Math.abs(p.hp-p.maxHp/2)<=1);apply(p,input(a,0));assert(Math.abs(p.hp-p.maxHp/2)<=1);
 // Adding designs must not depend on lasers actually placed in the VANT.
 // Verify a mounted laser and shield receive the bonus once, not twice.
 const idL='drone-laser',idS='drone-shield';owned.set(idL,{code:laser.id,category:'lasers',level:1});owned.set(idS,{code:shield.id,category:'shields',level:1});drones[0].items=[idL,idS];
 const [mounted]=set([],[]),[boosted]=set(Array(10).fill('Spartan'),[]);
 assert.equal(boosted.damage,Math.round(mounted.damage*1.1));assert.equal(boosted.shield,Math.round(mounted.shield*1.1));assert.equal(boosted.hp,Math.round(mounted.hp*1.1));
}
function main(){
 const root=process.env.GG_VANT_ROOT||'/opt/goldgaming',apply=process.argv.includes('--apply'),files=['equipment-v13.js','server.js','public/gold-v13.js'],plan=[];
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'gold-vant-'));
 try{
  for(const mode of ['game','classic']){
   const sources={};
   for(const file of files){
    const full=path.join(root,mode,file),before=fs.readFileSync(full,'utf8'),nl=before.includes('\r\n')?'\r\n':'\n',normal=before.replace(/\r\n/g,'\n'),after=patch(file,normal);
    sources[file]=after;
    if(normal!==after){const check=path.join(temp,mode+'-'+path.basename(file));fs.writeFileSync(check,after);cp.execFileSync(process.execPath,['--check',check],{stdio:'pipe'});plan.push({mode,file,full,data:after.replace(/\n/g,nl)});}
   }
   verify(sources['equipment-v13.js'],path.join(root,mode,'equipment-v13.js'),sources['server.js']);
   console.log(mode+': Havoc/Hercules/Spartan 0-10, mixtos, C1/C2 y cambio de vida sin arrastre: OK');
   const file='public/index.html',full=path.join(root,mode,file);
   if(fs.existsSync(full)){const before=fs.readFileSync(full,'utf8'),after=before.replace(/(\bgold-v13\.js)(\?[^"'<> ]*)?(?=["'])/g,'$1?v=vant-rc8481');if(after!==before)plan.push({mode,file,full,data:after});}
  }
  console.log('Validado GAME y CLASSIC: '+plan.length+' archivos a modificar.');
  if(!apply||!plan.length)return;
  const backup=fs.mkdtempSync(path.join(root,'backup-vant-rc8481-'));
  for(const item of plan){const dest=path.join(backup,item.mode,item.file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(item.full,dest);}
  try{for(const item of plan)fs.writeFileSync(item.full,item.data);}
  catch(e){for(const item of plan)fs.copyFileSync(path.join(backup,item.mode,item.file),item.full);throw e;}
  console.log('BONOS VANT RC84.8.1 INSTALADOS EN GAME Y CLASSIC. RESPALDO: '+backup);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
if(require.main===module)main();
module.exports={patch,verify};
