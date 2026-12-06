'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const MARK='GG_RC8500_TEXTURES';
const ships={'champion-usa':'f0034',solace:'f0036',diminisher:'f0038',spectrum:'f0040',sentinel:'f0042',goal:'f0051'};
const codes=[...Object.values(ships),'f0949','f6472','f6597','f7072','f7016','f7017'];
const hashes={"f0034":"695ad73764921ca764dab731db1cf4086fa495afdce67da2399dffcc052c7ea5","f0036":"4230fc9ca5a4ffed87d846d08e6066705ac454d0ce2163b5ee1ab6b746f90771","f0038":"3c53db6e355034de33558fd5d6770769e06ea773d3ce00c347543614c344dc33","f0040":"95b875768f397547cac3f551d7cba35aba448b894b00580dbfb64e1ef3176588","f0042":"18914d441cfe11efa6b46ca5202fbd8e75730b5d779c4d34f94515047c9f096d","f0051":"88304b9afb1f33fb29ca3ad996e0a6024384b22ef6506a3d75391fbff34d92f4","f0949":"7c31a9e87581c30fd88944f8999db02b4190613e5ebb6c2df5d4cbf33dde00ad","f6472":"c3dd161547b11a0c8b32ed73e01c70db0e80cd6870325a115fe04c9c2c720cf5","f6597":"96cc36e8620d3a53467a4f0d5675f37f198e26b31df33968229ba589ce58f8a1","f7016":"133bca2842de949fd8a03a5599f01ad162e2d1da630f5338dfabae41f319649b","f7017":"ed2fb00aff8f354bbb863755c1e29f60d50aef81f7ec554505ef18d0b58d42a4","f7072":"69ff66bba55b4d3189b9d5228e87d0a34930b9c143af1d28505eb82bb83d5b17"};
function rep(s,a,b){assert(s.split(a).length===2,'Ancla incompatible: '+a.slice(0,100));return s.replace(a,()=>b);}
const gameHelpers=`// GG_RC8500_TEXTURES: use supplied, original images and directional frames.
const textures8500=Object.fromEntries(${JSON.stringify(codes)}.map(id=>{const img=new Image();img.decoding='async';img.src='./retro/rc8500/'+id+'.png?v=8500';return [id,img];}));
const shipTextures8500=${JSON.stringify(ships)};
function ready8500(img){return img?.complete&&img.naturalWidth>0&&img.naturalHeight>0;}
function bitmap8500(g,id,x,y,size,angle=0){const a=textures8500[id];if(!ready8500(a))return false;const f=size/Math.max(a.naturalWidth,a.naturalHeight),w=a.naturalWidth*f,h=a.naturalHeight*f;g.save();try{g.translate(x,y);g.rotate(angle);g.imageSmoothingEnabled=true;g.drawImage(a,-w/2,-h/2,w,h);}finally{g.restore();}return true;}
function ship8500(g,ship,design,angle){
 if(window.ggVisualTheme?.current()!=='classic'||String(ship).toLowerCase()!=='goliath')return false;
 const img=textures8500[shipTextures8500[String(design||'').toLowerCase()]];
 if(!ready8500(img)||img.naturalWidth!==1536||img.naturalHeight!==768)return false;
 const a=Number.isFinite(angle)?angle:0,step=Math.PI/16,nearest=Math.round(a/step),idx=((nearest+16)%32+32)%32;
 g.save();try{g.rotate(-nearest*step);g.imageSmoothingEnabled=true;g.drawImage(img,idx%8*192,Math.floor(idx/8)*192,192,192,-56,-56,112,112);}finally{g.restore();}return true;
}
function petCode8500(level,design){return ['frost','inferno'].includes(String(design).toLowerCase())?null:Number(level)>=19?'f7016':'f7017';}
function petPortrait8500(level,design){const id=petCode8500(level,design);return id?'./retro/rc8500/'+id+'.png?v=8500':null;}
function petArt8500(g,level,design,size){const id=petCode8500(level,design);return !!id&&bitmap8500(g,id,0,0,size,Math.PI);}
function rocket8500(g,l,t,projectiles){
 if(l.kind!=='rocket'||l.ammo!=='R-IC3'||!ready8500(textures8500.f0949)||!projectiles?.sample)return false;
 const s=projectiles.sample(l,t);if(!s||s.impact!=null)return true;
 if(!s.head||!Number.isFinite(s.head.x)||!Number.isFinite(s.head.y))return false;
 const q=screen(s.head.x,s.head.y);if(intersectsViewport(q,45))bitmap8500(g,'f0949',q.x,q.y,34,Number.isFinite(s.angle)?s.angle:Math.atan2(l.ty-l.y,l.tx-l.x));
 return true;
}
const iceHits8500=new Map();
socket.on('gg8500:freeze',e=>{if(!joined||!e||e.map!==null&&e.map!==state.map||!e.id)return;const key=(e.player?'p':'n')+e.id;if(!e.until){iceHits8500.delete(key);return;}iceHits8500.set(key,{until:e.until,born:performance.now()});while(iceHits8500.size>128)iceHits8500.delete(iceHits8500.keys().next().value);});
function drawIcy8500(t){const now=Date.now();for(const [key,e] of iceHits8500){const v=entities.get(key);if(e.until<=now||!v||v.data.deadUntil){iceHits8500.delete(key);continue;}if(v.data.cloaked&&v.data.id!==meId||t-e.born<180)continue;const q=screen(v.x,v.y);if(intersectsViewport(q,115)){ctx.save();try{ctx.globalAlpha=.82;bitmap8500(ctx,'f6472',q.x,q.y,v.data.type==='boss'?185:132);}finally{ctx.restore();}}}}
function repairRobot8500(v,t){const q=screen(v.x,v.y),a=t*.0019;bitmap8500(ctx,'f6597',q.x+Math.cos(a)*58,q.y+Math.sin(a)*43,40,a+Math.PI/2);}
`;
function game(s){
 if(s.includes(MARK))return s;
 s=rep(s,'index=((Math.round(a/step)%32)+32)%32','index=((Math.round(a/step)+16)%32+32)%32');
 s=rep(s,'function ship(v,isMe,npc,dt=0){',gameHelpers+'function ship(v,isMe,npc,dt=0){');
 s=rep(s,'else if(!npc&&window.ggSpecial8458?.draw(ctx,o.ship,o.design)){}','else if(!npc&&ship8500(ctx,o.ship,o.design,v.a)){}else if(!npc&&window.ggSpecial8458?.draw(ctx,o.ship,o.design)){}');
 s=rep(s,'const sprite=petSpriteUrl(level,design);','const sprite=petPortrait8500(level,design)||petSpriteUrl(level,design);');
 s=rep(s,'const retroPet=(()=>{','const retroPet=petArt8500(ctx,level,p.petDesign,size)||(()=>{');
 s=rep(s,"const shotGlow=l.sourceId===meId||l.targetId===meId?baseGlow:glow;","const shotGlow=l.sourceId===meId||l.targetId===meId?baseGlow:glow;if(rocket8500(ctx,l,t,projectiles))continue;");
 s=rep(s,'drawLasers(t);drawPilotShieldImpacts(t);','drawLasers(t);drawIcy8500(t);drawPilotShieldImpacts(t);');
 s=rep(s,'active.add(o.id);repairTrails160.set','repairRobot8500(v,t);active.add(o.id);repairTrails160.set');
 s=rep(s,'if(state.map!==s.map){impact143?.clear();','if(state.map!==s.map){iceHits8500.clear();impact143?.clear();');
 return s;
}
function server(s){
 if(s.includes(MARK))return s;
 const a="n[field]=Math.max(n[field]||0,Date.now()+special.duration);if(!pvp)npcProvoked(n,p);";
 s=rep(s,a,"n[field]=Math.max(n[field]||0,Date.now()+special.duration);if(code==='R-IC3'&&field==='freezeUntil')io.to(n.cloaked?n.id:zone).emit('gg8500:freeze',{id:n.id,player:pvp,until:n[field],map:p.ubaReturn?'UBA':MAPS[zone]?zone:null});if(!pvp)npcProvoked(n,p);");
 s=rep(s,'p.slowUntil=p.freezeUntil=p.accuracyUntil=p.mineSlowUntil=0;',"if(p.freezeUntil>Date.now())io.to(zoneOf(p)).emit('gg8500:freeze',{id:p.id,player:true,until:0,map:p.ubaReturn?'UBA':MAPS[zoneOf(p)]?zoneOf(p):null});p.slowUntil=p.freezeUntil=p.accuracyUntil=p.mineSlowUntil=0;");
 return '// '+MARK+'\n'+s;
}
const shopHelpers=`// GG_RC8500_TEXTURES
const shopShip8500=${JSON.stringify(ships)};
function selectedArt8500(category,p){
 const id=String(p?.id||'').toLowerCase();
 if(category==='designs'&&(!p.ship||String(p.ship).toLowerCase()==='goliath')&&window.ggVisualTheme?.current()==='classic'&&shopShip8500[id])return {id:shopShip8500[id],atlas:true};
 if(id==='xenomit'||id==='xenomita')return {id:'f7072'};
 if(id==='r-ic3')return {id:'f0949'};
 if(id==='battle-repair')return {id:'f6597'};
 if(category==='pet'&&id==='pet-10')return {id:'f7017'};
 return null;
}
function suppliedShop8500(category,p,artInfo,forceGold){
 const img=new Image(),url='./retro/rc8500/'+artInfo.id+'.png?v=8500';
 if(!artInfo.atlas){img.className='gg-item-art';img.alt=p.name||p.id;img.width=144;img.height=96;img.style.objectFit='contain';img.decoding='async';img.onerror=()=>{img.onerror=null;img.replaceWith(art(category,p,true,forceGold));};img.src=url;return img;}
 const canvas=document.createElement('canvas');canvas.width=288;canvas.height=192;canvas.className='gg-item-art';canvas.setAttribute('role','img');canvas.setAttribute('aria-label',p.name||p.id);const c=canvas.getContext('2d');img.onload=()=>{if(c)c.drawImage(img,0,384,192,192,48,0,192,192);};img.onerror=()=>canvas.replaceWith(art(category,p,true,forceGold));img.src=url;return canvas;
}
`;
function shop(s){if(s.includes(MARK))return s;const a='function art(category,p,textureFallback=false,forceGold=false){';return rep(s,a,shopHelpers+a+"\n if(!textureFallback&&!forceGold){const a=selectedArt8500(category,p);if(a)return suppliedShop8500(category,p,a,forceGold);}");}
function gold(s){
 if(s.includes(MARK))return s;
 const a="const art=el('span',null,'gg-mineral-art');";assert(s.split(a).length===3,'Iconos minerales incompatibles');
 s=s.split(a).join("const art=String(code).toLowerCase()==='xenomit'?el('img',null,'gg-mineral-art'):el('span',null,'gg-mineral-art');if(art.tagName==='IMG'){art.src='./retro/rc8500/f7072.png?v=8500';art.alt='Xenomita';art.style.cssText='width:63px;height:63px;object-fit:contain;background:none;';}");
 const b="art.append(el('span'),el('span'),el('span'));";assert(s.split(b).length===3,'Minerales incompatibles');s=s.split(b).join("if(art.tagName!=='IMG')art.append(el('span'),el('span'),el('span'));");
 return '// '+MARK+'\n'+s;
}
function html(s){for(const f of ['game.js','gold-v13.js','shop-visual-v163.js']){const escaped=f.replaceAll('.','\\.'),re=new RegExp('((?:src)=["\x27](?:\\./)?'+escaped+')(?:\\?[^"\x27]*)?(["\x27])');assert(re.test(s),'No referenciado '+f);s=s.replace(re,'$1?v=8500$2');}return s;}
function install(root,assets,apply){
 const tex=Object.fromEntries(codes.map(id=>{const b=fs.readFileSync(path.join(assets,id+'.png'));assert.equal(crypto.createHash('sha256').update(b).digest('hex'),hashes[id],'Textura incorrecta '+id);return [id,b];})),changes=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gold8500-'));
 try{for(const mode of ['game','classic']){
  for(const [name,fn] of Object.entries({'server.js':server,'public/game.js':game,'public/gold-v13.js':gold,'public/shop-visual-v163.js':shop,'public/index.html':html})){
   const file=path.join(root,mode,name),old=fs.readFileSync(file),next=Buffer.from(fn(old.toString('utf8').replace(/\r\n/g,'\n')));
   if(old.equals(next))continue;
   if(name.endsWith('.js')){const check=path.join(tmp,mode+'-'+path.basename(name));fs.writeFileSync(check,next);cp.execFileSync(process.execPath,['--check',check],{stdio:'pipe'});}changes.push({mode,name,file,old,next});
  }
  for(const [id,next] of Object.entries(tex)){const name='public/retro/rc8500/'+id+'.png',file=path.join(root,mode,name),old=fs.existsSync(file)?fs.readFileSync(file):null;if(!old?.equals(next))changes.push({mode,name,file,old,next});}
 }
 console.log('Validado: '+changes.length+' archivos en GOLD y PVP.');if(!apply||!changes.length)return;
 const backup=fs.mkdtempSync(path.join(root,'backup-texturas-8500-'));for(const c of changes)if(c.old){const dest=path.join(backup,c.mode,c.name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,c.old);}
 const done=[];try{for(const c of changes){done.push(c);fs.mkdirSync(path.dirname(c.file),{recursive:true});fs.writeFileSync(c.file,c.next);}}catch(e){for(const c of done){if(c.old)fs.writeFileSync(c.file,c.old);else fs.rmSync(c.file,{force:true});}throw e;}
 console.log('RC85.0: Venom 180, seis naves retro y nuevas texturas instaladas. Respaldo: '+backup);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
if(require.main===module){const i=process.argv.indexOf('--root'),a=process.argv.indexOf('--assets');assert(a>=0,'Indica --assets');install(i>=0?process.argv[i+1]:'/opt/goldgaming',process.argv[a+1],process.argv.includes('--apply'));}
module.exports={game,server,shop,gold,html,install,ships,codes};