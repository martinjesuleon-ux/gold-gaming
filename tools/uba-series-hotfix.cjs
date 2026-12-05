'use strict';
// Actualiza UBA sin sustituir archivos completos: aplica únicamente las modificaciones verificadas.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const args=process.argv.slice(2),apply=args.includes('--apply'),at=args.indexOf('--root');
const root=path.resolve(at<0?'/opt/goldgaming':args[at+1]);
const specs={
  "uba-v126.js": [
    [
      "countdownMs:15000,roundMs:315000",
      "countdownMs:15000,resultMs:3500,roundMs:315000",
      1
    ],
    [
      " if(winner!==null)m.score[m.players.indexOf(winner)]++;\n if(m.score.includes(RULES.wins)||m.round>=RULES.maxRounds){\n  m.phase='finished';m.winner=m.score[0]===m.score[1]?null:m.players[m.score[0]>m.score[1]?0:1];m.until=0;\n }else{m.round++;m.phase='offer';m.accepted=[];m.until=now+RULES.nextAcceptMs;}return m;",
      " m.lastRoundWinner=winner;\n if(winner!==null)m.score[m.players.indexOf(winner)]++;\n if(m.score.includes(RULES.wins)){\n  m.phase='finished';m.winner=m.players[m.score[0]>m.score[1]?0:1];m.until=now+RULES.resultMs;\n }else{if(winner!==null)m.round++;m.phase='countdown';m.until=now+RULES.countdownMs;}return m;",
      1
    ]
  ],
  "inventory-v13.js": [
    [
      "async function combatLoadout(id){",
      "async function combatLoadout(id,activeOverride=null){\n  if(activeOverride!==null&&![0,1].includes(activeOverride))throw fail('Configuración inválida');",
      1
    ],
    [
      "   if(!h)return null;\n   const items=(await c.query(\"SELECT i.instance_id",
      "   if(!h)return null;\n   if(activeOverride!==null)h.active=activeOverride;\n   const items=(await c.query(\"SELECT i.instance_id",
      1
    ]
  ],
  "uba-arena-v128.js": [
    [
      "ammo:'LCB-10',stock:null",
      "ammo:AMMO.some(a=>a.id===p.ammo)?p.ammo:'LCB-10',stock:null,config:p.config??p.activeConfig??0",
      1
    ],
    [
      "||match.phase!=='fight')throw fail('Ronda no activa');",
      "||!['countdown','fight'].includes(match.phase))throw fail('Ronda no activa');",
      1
    ],
    [
      "if(data?.action==='attack'&&typeof data.on==='boolean'){p.attack=data.on;return;}",
      "if(data?.action==='attack'&&typeof data.on==='boolean'){if(match.phase!=='fight'&&data.on)throw fail('Espera el comienzo');p.attack=data.on;return;}",
      1
    ],
    [
      "function tickArena(arena,match,now=Date.now(),random=Math.random){",
      "function assignConfig(arena,match,id,stats){\n if(arena.closed||arena.matchId!==match.id||arena.round!==match.round||!['countdown','fight'].includes(match.phase)||arena.busy)throw fail('Espera un instante para cambiar configuración');\n const p=arena.fighters.find(x=>x.id===id);\n if(!p||p.hp<=0||![0,1].includes(stats.config)||!finite(stats.maxHp,1,100000000)||!finite(stats.maxShield,0,100000000)||!finite(stats.damage,1,10000000)||!finite(stats.speed,1,2000))throw fail('Configuración inválida');\n const prep=match.phase==='countdown';\n p.hp=prep?stats.maxHp:Math.min(p.hp,stats.maxHp);p.shield=prep?stats.maxShield:Math.min(p.shield,stats.maxShield);\n Object.assign(p,{maxHp:stats.maxHp,maxShield:stats.maxShield,damage:stats.damage,speed:stats.speed,absorption:clamp(Number(stats.absorption)||.8,0,1),lasers:stats.lasers,config:stats.config});\n p.attack=false;\n return p;\n}\nfunction roundWinner(fighters){\n const living=fighters.filter(p=>p.hp>0);\n if(living.length<2)return living.length===1?living[0].id:null;\n const ratio=p=>(p.hp+p.shield)/Math.max(1,p.maxHp+p.maxShield);\n const delta=ratio(fighters[0])-ratio(fighters[1]);\n return Math.abs(delta)<1e-9?null:fighters[delta>0?0:1].id;\n}\nfunction tickArena(arena,match,now=Date.now(),random=Math.random){",
      1
    ],
    [
      "||match.phase!=='fight')return [];",
      "||!['countdown','fight'].includes(match.phase))return [];",
      2
    ],
    [
      " // Resolve simultaneous shots",
      " if(match.phase==='countdown')return [];\n // Resolve simultaneous shots",
      1
    ],
    [
      "  const plans=[];",
      "  if(match.phase==='countdown')return [];\n  const plans=[];",
      1
    ],
    [
      "if(living.length<2||now>=match.until){arena.closed=true;finishRound(match,living.length===1?living[0].id:null,now);}",
      "if(living.length<2||now>=match.until){arena.closed=true;finishRound(match,roundWinner(arena.fighters),now);}",
      2
    ],
    [
      "function viewArena(arena,viewer=null){return {width:WIDTH,height:HEIGHT,round:arena.round,closed:arena.closed,fighters:arena.fighters.map(({id,name,x,y,hp,maxHp,shield,maxShield,attack,ammo,stock})=>({id,name,x,y,hp,maxHp,shield,maxShield,attack,ammo:viewer===id?ammo:undefined,stock:viewer===id?stock:undefined}))};}",
      "function viewArena(arena,viewer=null,match=null){return {width:WIDTH,height:HEIGHT,round:arena.round,closed:arena.closed,phase:match?.phase||'fight',until:match?.until||0,serverTime:Date.now(),score:match?.score||[0,0],winner:match?.winner??null,previousWinner:match?.lastRoundWinner??null,you:viewer,fighters:arena.fighters.map(({id,name,x,y,hp,maxHp,shield,maxShield,attack,ammo,stock,config})=>({id,name,x,y,hp,maxHp,shield,maxShield,attack,ammo:viewer===id?ammo:undefined,stock:viewer===id?stock:undefined,config:viewer===id?config:undefined}))};}",
      1
    ],
    [
      "module.exports={createArena,command,tickArena,tickArenaPaid,viewArena,",
      "module.exports={createArena,command,assignConfig,tickArena,tickArenaPaid,viewArena,",
      1
    ],
    [
      "finite(p.damage,1,10000000)",
      "finite(p.damage,0,10000000)",
      1
    ],
    [
      "finite(stats.damage,1,10000000)",
      "finite(stats.damage,0,10000000)",
      1
    ]
  ],
  "server.js": [
    [
      "command:arenaCommand,tickArenaPaid,viewArena",
      "command:arenaCommand,assignConfig:assignUBAConfig,tickArenaPaid,viewArena",
      1
    ],
    [
      " function enterUBA(m){const ps=m.players.map(id=>players.get(id));if(ps.some(p=>!ubaEligible(p)||!p.ubaReturn&&(!MAPS[p.zone]||!safeZone(p)||p.attack)))throw Error('Entra desde una base segura');const arena=createArena(m,ps,Date.now());arenas.set(m.id,arena);m.started=true;for(const p of ps){if(!p.ubaReturn){p.ubaReturn={zone:p.zone,x:p.x,y:p.y};p.attack=false;p.target=null;p.dest=null;setPetMode(p,'off');io.sockets.sockets.get(p.id)?.leave(p.zone);p.zone='uba:'+m.id;io.sockets.sockets.get(p.id)?.join(p.zone);}io.to(p.id).emit('v129:arena',viewArena(arena,p.id));}}",
      " function broadcastUBA(m,arena){for(const id of m.players)io.to(id).emit('v129:arena',viewArena(arena,id,m));}\n function enterUBA(m){const ps=m.players.map(id=>players.get(id));if(ps.some(p=>!p||!p.ubaReturn&&(!ubaEligible(p)||!MAPS[p.zone]||!safeZone(p)||p.attack)))throw Error('Entra desde una base segura');const previous=arenas.get(m.id);const arena=createArena(m,ps.map(p=>previous?.fighters.find(f=>f.id===p.id)||p),Date.now());arenas.set(m.id,arena);for(const p of ps){if(!p.ubaReturn){p.ubaReturn={zone:p.zone,x:p.x,y:p.y};p.attack=false;p.target=null;p.dest=null;setPetMode(p,'off');io.sockets.sockets.get(p.id)?.leave(p.zone);p.zone='uba:'+m.id;io.sockets.sockets.get(p.id)?.join(p.zone);}}broadcastUBA(m,arena);return arena;}\n async function changeUBAConfig(m,arena,p,active){if(![0,1].includes(active)||!p?.ubaReturn||!accounts.combatLoadout)throw Error('Configuración inválida');const fighter=arena.fighters.find(f=>f.id===p.id);if(!fighter||arena.closed||!['countdown','fight'].includes(m.phase))throw Error('Ronda no disponible');if(fighter.config===active)return;if(fighter.configPending)throw Error('Configuración en proceso');fighter.configPending=true;try{const loadout=await accounts.combatLoadout(p.accountId,active);if(arenas.get(m.id)!==arena||players.get(p.id)!==p||!loadout||loadout.active!==active)throw Error('Configuración no disponible');const temp={...p,abilities:{}};applyLoadout(temp,loadout);assignUBAConfig(arena,m,p.id,{config:active,maxHp:temp.maxHp,maxShield:temp.maxShield,damage:temp.damage,speed:temp.speed,absorption:temp.absorption,lasers:temp.lasers});broadcastUBA(m,arena);}finally{fighter.configPending=false;}}",
      1
    ],
    [
      "function endUBA(m){const winner=",
      "function endUBA(m){if(m.ended)return;m.ended=true;const winner=",
      1
    ],
    [
      "function leaveUBA(id,voluntary=false){const current=ubaLobby.get(id);if(!closing",
      "function leaveUBA(id,voluntary=false){const current=ubaLobby.get(id);if(current?.phase==='finished'&&liveUBA()){endUBA(current);return;}if(!closing",
      1
    ],
    [
      " function tickUBA(now){if(process.env.GG_UBA_LOBBY_ENABLED!=='1')return;if(liveUBA()){for(const m of ubaLobby.all()){if(m.players.some(id=>!ubaEligible(players.get(id)))){leaveUBA(m.players[0]);continue;}try{const old=m.phase;if(expireOffer(m,now)){endUBA(m);continue;}if(m.phase==='fight'){const arena=arenas.get(m.id);if(!arena)throw Error('Arena no disponible');if(arena.busy)continue;const job=tickArenaPaid(arena,m,async plans=>{const key=crypto.randomUUID(),batch=plans.map(q=>({accountId:players.get(q.id).accountId,code:q.code,count:q.count}));const pay=()=>accounts.ubaAuthorizeAmmo(key,batch);const result=await Promise.resolve().then(pay).catch(pay);return Object.fromEntries(plans.map((q,i)=>[q.id,result[batch[i].accountId]]));},now).then(()=>{if(arenas.get(m.id)!==arena)return;if(!arena.lastBroadcast||now-arena.lastBroadcast>=100||arena.closed){arena.lastBroadcast=now;for(const id of m.players)io.to(id).emit('v129:arena',viewArena(arena,id));}if(m.phase!=='fight')notifyUBA(m);if(m.phase==='finished')endUBA(m);}).catch(()=>{if(arenas.get(m.id)===arena)leaveUBA(m.players[0]);}).finally(()=>pending.delete(job));pending.add(job);continue;}else{advanceUBA(m,now);if(m.phase==='fight')enterUBA(m);}if(m.phase!==old)notifyUBA(m);if(m.phase==='finished')endUBA(m);else if(m.phase==='cancelled')leaveUBA(m.players[0]);}catch{leaveUBA(m.players[0]);}}return;}for(const m of ubaLobby.previewTick(now)){",
      " function tickUBA(now){if(process.env.GG_UBA_LOBBY_ENABLED!=='1')return;if(liveUBA()){for(const m of ubaLobby.all()){\n  if(m.ended)continue;\n  if(m.phase==='finished'){if(now>=m.until)endUBA(m);continue;}\n  const absent=m.players.find(id=>!players.has(id));if(absent){leaveUBA(absent,true);continue;}\n  if(m.players.some(id=>{const p=players.get(id);return !p.ubaReturn&&!ubaEligible(p);})){leaveUBA(m.players[0]);continue;}\n  try{\n   if(m.phase==='offer'){const old=m.phase;advanceUBA(m,now);if(m.phase!==old)notifyUBA(m);if(m.phase==='cancelled')leaveUBA(m.players[0]);continue;}\n   let arena=arenas.get(m.id);if(m.phase==='countdown'&&(!arena||arena.closed||arena.round!==m.round))arena=enterUBA(m);\n   if(!arena)throw Error('Arena no disponible');if(arena.busy)continue;\n   if(m.phase==='countdown'&&now>=m.until){advanceUBA(m,now);m.started=true;arena.last=now;notifyUBA(m);broadcastUBA(m,arena);}\n   if(!['countdown','fight'].includes(m.phase))continue;\n   const job=tickArenaPaid(arena,m,async plans=>{const key=crypto.randomUUID(),batch=plans.map(q=>({accountId:players.get(q.id).accountId,code:q.code,count:q.count}));const pay=()=>accounts.ubaAuthorizeAmmo(key,batch);const result=await Promise.resolve().then(pay).catch(pay);return Object.fromEntries(plans.map((q,i)=>[q.id,result[batch[i].accountId]]));},now).then(()=>{\n    if(arenas.get(m.id)!==arena||m.ended)return;\n    if(arena.closed&&m.phase==='countdown'){enterUBA(m);notifyUBA(m);return;}\n    if(!arena.lastBroadcast||now-arena.lastBroadcast>=100||arena.closed){arena.lastBroadcast=now;broadcastUBA(m,arena);}\n    if(m.phase==='finished')notifyUBA(m);\n   }).catch(()=>{if(arenas.get(m.id)===arena)leaveUBA(m.players[0]);}).finally(()=>pending.delete(job));pending.add(job);\n  }catch{leaveUBA(m.players[0]);}\n }return;}for(const m of ubaLobby.previewTick(now)){",
      1
    ],
    [
      " socket.on('v129:arenaCommand',(data,ack)=>{if(typeof ack!=='function'||!allowed())return;try{const m=ubaLobby.get(socket.id),arena=m&&arenas.get(m.id);if(!liveUBA()||!arena)throw Error('Arena no disponible');arenaCommand(arena,m,socket.id,data);ack({ok:true});}catch(e){ack({ok:false,error:e.message});}});",
      " socket.on('v129:arenaCommand',(data,ack)=>{if(typeof ack!=='function'||!allowed())return;const job=(async()=>{try{const m=ubaLobby.get(socket.id),arena=m&&arenas.get(m.id);if(!liveUBA()||!arena)throw Error('Arena no disponible');if(data?.action==='config')await changeUBAConfig(m,arena,players.get(socket.id),data.active);else arenaCommand(arena,m,socket.id,data);ack({ok:true});}catch(e){ack({ok:false,error:e.message});}})();pending.add(job);job.finally(()=>pending.delete(job));});",
      1
    ]
  ],
  "public/gold-v13.js": [
    [
      "let ubaState=null,arenaDialog=null,arenaCanvas=null,arenaInfo=null,arenaAmmo=null,arenaAttack=false;",
      "let ubaState=null,arenaDialog=null,arenaCanvas=null,arenaInfo=null,arenaAmmo=null,arenaAttack=false,arenaConfig=null,arenaAttackButton=null,arenaLive=null,arenaBegin=0,arenaConfigBusy=false;",
      1
    ],
    [
      "const a=e.detail;if(!a||a.closed){if(arenaDialog?.open)arenaDialog.close();arenaAttack=false;return;}",
      "const a=e.detail;if(!a){if(arenaDialog?.open)arenaDialog.close();arenaAttack=false;arenaLive=null;arenaBegin=0;return;}const phase=a.phase||'fight';if(phase==='fight'&&(arenaLive?.phase!=='fight'||arenaLive?.round!==a.round))arenaBegin=Date.now()+1800;arenaLive=a;",
      1
    ],
    [
      "const attack=button('ATACAR / DETENER',()=>{const on=!arenaAttack;window.gg129ArenaCommand({action:'attack',on}).then(()=>{arenaAttack=on;}).catch(err=>arenaInfo.textContent=err.message);});",
      "arenaAttackButton=button('ATACAR / DETENER',()=>{const on=!arenaAttack;window.gg129ArenaCommand({action:'attack',on}).then(()=>{arenaAttack=on;}).catch(err=>arenaInfo.textContent=err.message);});\n  arenaConfig=button('CONFIGURACIÓN 1 / 2',async()=>{const own=arenaLive?.fighters.find(p=>p.id===arenaLive.you);if(!own||arenaConfigBusy)return;arenaConfigBusy=true;arenaConfig.disabled=true;try{await window.gg129ArenaCommand({action:'config',active:own.config===1?0:1});}catch(err){arenaInfo.textContent=err.message;}finally{arenaConfigBusy=false;arenaConfig.disabled=arenaLive?.phase==='finished';}});",
      1
    ],
    [
      "arenaInfo,arenaCanvas,arenaAmmo,attack,leave,el('p','Clic para moverte · Atacar para activar o detener los láseres.')",
      "arenaInfo,arenaCanvas,arenaConfig,arenaAmmo,arenaAttackButton,leave,el('p','Clic para moverte · Cambia configuración y munición durante la preparación. Ataca al comenzar.')",
      1
    ],
    [
      "const me=window.gg15Pilot?.()?.id;for(const p of a.fighters)",
      "const me=a.you||window.gg15Pilot?.()?.id;for(const p of a.fighters)",
      1
    ],
    [
      "const own=a.fighters.find(p=>p.id===me);if(own){arenaAttack=own.attack;arenaAmmo.value=own.ammo||'LCB-10';}arenaInfo.textContent='Ronda '+a.round+' · '+a.fighters.map(p=>p.name+': '+fmt(Math.ceil(p.hp))+' PV').join(' | ')+(own?.stock!=null?' · '+own.ammo+': '+fmt(own.stock):'');",
      "const own=a.fighters.find(p=>p.id===me);if(own){arenaAttack=own.attack;arenaAmmo.value=own.ammo||'LCB-10';arenaConfig.textContent='CONFIGURACIÓN '+((own.config??0)+1)+' ↔';}\n arenaAttackButton.disabled=phase!=='fight';arenaAmmo.disabled=phase==='finished';arenaConfig.disabled=arenaConfigBusy||phase==='finished';\n const score=(a.score||[0,0]).join(' : '),left=Math.max(0,Math.ceil((a.until-(a.serverTime||Date.now()))/1000));\n arenaInfo.textContent='Ronda '+a.round+' · '+score+' · '+(phase==='countdown'?'Preparación '+left+' s':phase==='finished'?'Resultado final':'Combate '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'))+' · '+a.fighters.map(p=>p.name+': '+fmt(Math.ceil(p.hp))+' PV').join(' | ')+(own?.stock!=null?' · '+own.ammo+': '+fmt(own.stock):'');\n const banner=phase==='countdown'?'PREPÁRENSE · '+left:phase==='finished'?(a.winner===me?'¡VICTORIA!':'DERROTA'):Date.now()<arenaBegin?'¡COMIENCEN!':'';\n if(banner){ctx.save();ctx.fillStyle='rgba(0,0,0,.72)';ctx.fillRect(0,h/2-43,w,86);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 38px system-ui';ctx.fillStyle=phase==='finished'&&a.winner!==me?'#fb8585':'#f8d67b';ctx.fillText(banner,w/2,h/2);ctx.restore();}",
      1
    ],
    [
      "(m.phase==='offer'?'Aceptación':'Cuenta atrás')",
      "(m.phase==='offer'?'Aceptación':'Preparación automática')",
      1
    ]
  ]
};
function patch(s,p){
 if(p==='public/index.html'){
  const mark='gg-uba-series=1';if(s.includes(mark))return s;
  const refs=s.match(/gold-v13\.js(?:\?[^"'\s<>]*)?/g)||[];
  if(refs.length!==1)throw Error('Referencia de interfaz inesperada: '+p);
  return s.replace(refs[0],refs[0]+(refs[0].includes('?')?'&amp;':'?')+mark);
 }
 const marker='// GG_UBA_SERIES_20261205';if(s.startsWith(marker+'\n'))return s;
 for(const [before,after,count] of specs[p]){
  const actual=s.split(before).length-1;
  if(actual===count){s=s.replaceAll(before,after);continue;}
  if(actual===0&&s.split(after).length-1>=count)continue;
  throw Error('Versión no compatible: '+p+' · '+before.slice(0,110));
 }
 return marker+'\n'+s;
}
const files=[];
for(const mode of ['game','classic']){
 const base=path.join(root,mode);
 for(const relative of [...Object.keys(specs),'public/index.html']){
  const file=path.join(base,relative);
  if(!fs.statSync(file).isFile()||!fs.realpathSync(file).startsWith(fs.realpathSync(base)+path.sep))throw Error('Ruta inesperada: '+file);
  const original=fs.readFileSync(file,'utf8'),crlf=original.includes('\r\n');
  let updated=patch(original.replaceAll('\r\n','\n'),relative);
  if(crlf)updated=updated.replaceAll('\n','\r\n');
  files.push({mode,relative,file,original,updated});
 }
}
const stage=fs.mkdtempSync(path.join(os.tmpdir(),'gold-uba-check-'));
try{for(const [i,f] of files.entries())if(f.relative.endsWith('.js')){const p=path.join(stage,i+'.js');fs.writeFileSync(p,f.updated);cp.execFileSync(process.execPath,['--check',p],{stdio:'inherit'});}}finally{fs.rmSync(stage,{recursive:true,force:true});}
const pending=files.filter(f=>f.original!==f.updated);
console.log('UBA validado en GAME y CLASSIC: '+pending.length+' archivos a actualizar.');
if(!apply||!pending.length){console.log(apply?'Actualización ya instalada.':'Simulación; ningún archivo modificado.');process.exit(0);}
const backup=fs.mkdtempSync(path.join(root,'backup-uba-series-'));
for(const f of pending){const dest=path.join(backup,f.mode,f.relative);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(f.file,dest);}
for(const f of pending)if(fs.readFileSync(f.file,'utf8')!==f.original)throw Error('Archivo modificado durante la operación: '+f.file);
const touched=[];
try{for(const f of pending){touched.push(f);fs.writeFileSync(f.file,f.updated);}}catch(e){for(const f of touched)fs.copyFileSync(path.join(backup,f.mode,f.relative),f.file);throw e;}
console.log('UBA MEJOR DE TRES INSTALADO EN GAME Y CLASSIC. Respaldo: '+backup);
console.log('Reinicia ambos servicios y actualiza el navegador.');
