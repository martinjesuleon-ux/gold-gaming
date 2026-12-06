'use strict';
// GOLD GAMING: visual-only normal formation with three symmetric groups.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),vm=require('node:vm'),assert=require('node:assert/strict');
const args=process.argv.slice(2),at=args.indexOf('--root'),root=path.resolve(at<0?'/opt/goldgaming':args[at+1]),apply=args.includes('--apply');
const marker='// GG RC84.9.0 normal formation';
const anchor='function formationOffsets(count,formation,kind){';
const code=`
  ${marker}
  if(formation==='normal'||!Object.hasOwn(formationShapes,formation)){
   const n=Math.min(10,Math.max(0,Math.floor(Number(count)||0)));
   const wide=typeof kind==='string'&&!!goliathKey201(kind),chile=!!chileTextureUrl231(kind);
   const scale=wide?1:chile?.94:kind==='ship-leonov'?.82:.87;
   const key='normal-gg8490:'+n+':'+scale;
   if(formationCache.has(key))return formationCache.get(key);
   // Coordinates relative to ship nose (+X); symmetric starboard/port groups.
   const pairs=[[[0,-185],[0,-119]],[[-35,-152],[35,-152]],[[-136,-24],[136,-24]],[[-169,8],[169,8]],[[-136,41],[136,41]]];
   const order=n%2?[1,2,3,4]:n===2?[1]:[0,1,2,3,4];
   const pts=n%2?[[0,-185]]:[];
   for(const i of order){if(pts.length+2>n)break;pts.push(...pairs[i]);}
   const offsets=Object.freeze(pts.map(([x,y])=>Object.freeze({x:-y*scale,y:x*scale})));
   formationCache.set(key,offsets);return offsets;
  }
`;
function patch(s){if(s.includes(marker))return s;if(s.split(anchor).length!==2)throw Error('Ancla de formacion no compatible');return s.replace(anchor,anchor+code);}
function index(s){const tag='gg-normal-8490=1';if(s.includes(tag))return s;const refs=s.match(/graphics-v161\.js(?:\?[^"'\s<>]*)?/g)||[];if(refs.length!==1)throw Error('Referencia graphics-v161 inesperada');return s.replace(refs[0],refs[0]+(refs[0].includes('?')?'&amp;':'?')+tag);}
function graphics(s){const window={};vm.runInNewContext(s,{window,performance:{now:()=>0}});return window.ggGraphics161;}
function test(before,after){const a=graphics(before),b=graphics(after);for(const kind of ['ship-goliath-basic188','ship-leonov','ship-nave-chile','scout',undefined])for(let n=0;n<=10;n++){
 const v=b.formationOffsets(n,'normal',kind);assert.equal(v.length,n);assert.equal(new Set(v.map(p=>`${p.x},${p.y}`)).size,n);assert(v.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&v.some(q=>q.x===p.x&&q.y===-p.y)));
 for(const f of ['ring','turtle','arrow','lance','star','pincer','double-arrow','diamond','chevron','moth','crab','heart','barrage','bat','drill','veteran','dome','wheel','wave','x'])assert.equal(JSON.stringify(b.formationOffsets(n,f,kind)),JSON.stringify(a.formationOffsets(n,f,kind)));
 }const pts=b.formationOffsets(10,'normal','ship-goliath-basic188');assert.equal(pts.filter(p=>Math.abs(p.y)<40).length,4);assert.equal(pts.filter(p=>p.y>100).length,3);assert.equal(pts.filter(p=>p.y< -100).length,3);}
if(require.main===module){const files=[];for(const mode of ['game','classic']){const pub=path.join(root,mode,'public');for(const [name,fn] of [['graphics-v161.js',patch],['index.html',index]]){const file=path.join(pub,name);if(!fs.statSync(file).isFile()||!fs.realpathSync(file).startsWith(fs.realpathSync(pub)+path.sep))throw Error('Ruta inesperada: '+file);const original=fs.readFileSync(file,'utf8'),updated=fn(original);if(name.endsWith('.js')){new vm.Script(updated);test(original,updated);}files.push({file,original,updated,mode,name});}console.log(mode+': 0-10 Iris, simetria, 4-3-3 y otras formaciones intactas: OK');}
const pending=files.filter(f=>f.original!==f.updated);if(!apply||!pending.length){console.log(apply?'Ya instalado.':'Validado sin cambios.');process.exit(0);}const backup=fs.mkdtempSync(path.join(root,'backup-normal-8490-'));for(const f of pending){const dest=path.join(backup,f.mode,'public',f.name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(f.file,dest);}for(const f of pending)if(fs.readFileSync(f.file,'utf8')!==f.original)throw Error('Archivo modificado mientras se validaba '+f.file);const touched=[];try{for(const f of pending){touched.push(f);fs.writeFileSync(f.file,f.updated);if(fs.readFileSync(f.file,'utf8')!==f.updated)throw Error('Verificacion fallida '+f.file);}}catch(e){for(const f of touched)fs.copyFileSync(path.join(backup,f.mode,'public',f.name),f.file);throw e;}console.log('FORMACION NORMAL ACTUALIZADA EN GOLD Y PVP. Respaldo: '+backup+'\nCtrl+F5; no requiere reiniciar Node.');}
module.exports={patch,index,test};