'use strict';
(function(root){
 const abilityDefs169={
 'repair-hp':['Reparar PV','aegis',null,'#69f6a1','cross'], 'repair-shield':['Reparar escudo','aegis',null,'#77dfff','shield'], 'repair-pod':['Cápsula de reparación','aegis',null,'#69f6a1','pod'],
 'draw-fire':['Atraer fuego','citadel',null,'#ff985e','target'], 'fortify':['Atrincherarse','citadel',null,'#ffd178','armor'], 'protect':['Protección','citadel',null,'#8ecfff','shield'], 'travel':['Viaje','citadel',null,'#7deaff','speed'],
 'recon':['Reconocimiento','spearhead',null,'#8fffe6','scan'], 'jam':['JAM-X','spearhead',null,'#b79aff','bolt'], 'mark':['Marca de objetivo','spearhead',null,'#ffcf70','target'], 'ultimate-cloak':['Camuflaje definitivo','spearhead',null,'#acb7ea','cloak'],
 'weaken':['Debilitar escudos','goliath','Diminisher','#ff88ba','break'], 'fortress':['Fortaleza','goliath','Sentinel','#8fcbff','armor'], 'nano-repair':['Nano-Clúster de reparación','goliath','Solace','#aaff91','cross'], 'prism':['Escudo prismático','goliath','Spectrum','#db9aff','prism'], 'singularity':['Singularidad','goliath','Venom','#bd7aff','vortex'], 'singularity-ii':['Singularidad II','cyborg',null,'#56dcff','vortex'], 'afterburner':['Postcombustión','vengeance','Lightning','#ffa55e','speed']
 };
 function abilityAvailable169(id,p){const d=abilityDefs169[id?.slice(8)];return !!d&&p?.ship===d[1]&&(!d[2]||p.design===d[2]);}
 function abilityStatus169(id,p,now){const a=p?.abilities?.[id.slice(8)];return {active:Math.max(0,(Number(a?.until)||0)-now),cooldown:Math.max(0,(Number(a?.readyAt)||0)-now),jam:Math.max(0,(Number(p?.jamUntil)||0)-now)};}
 function equipmentStamp169(p){return [...equippedExtras(p)].sort().join('|')+'|'+(p?.ship||'')+'|'+(p?.design||'');}
 const petShortcuts=[
  ['deploy','Sacar P.E.T.','▶'],['recall','Ocultar P.E.T.','◀'],
  ['passive','Modo pasivo','◌'],['guard','Guardia','⛨'],
  ['loot','Auto-botín','G-AL1'],['repair','Reparación','G-REP1'],['resource','Auto-recurso','G-AR1'],
  ['locate-resource','Radar de recursos','G-RL1'],['locate-enemy','Radar de enemigos','G-EL1'],
  ['combo-guard','Combo guardia','CGM-02'],['combo-repair','Combo reparación','CSR-02'],
  ['kami','Kamikaze','G-KK1'],['trade','Comerciante','G-TRA1']
 ].map(([action,name,art])=>['pet:'+action,name,'petAction',art]);
 const groups=[
 ['laser','Láseres','✴',[...['LCB-10','MCB-25','MCB-50','UCB-100','SAB-50','RSB-75'].map(x=>[x,x,'ammo'])]],
 ['rocket','Misiles','➤',['R-310','PLT-2026','PLT-2021','PLT-3030','PLD-8','DCR-250','R-IC3'].map(x=>[x,x,['PLD-8','DCR-250','R-IC3'].includes(x)?'specialRockets':'rockets'])],
 ['launcher','Lanzamisiles','⇶',['ECO-10','SAR-01','SAR-02','HSTRM-01','UBR-100','CBR'].map(x=>[x,x,'launcherAmmo'])],
 ['special','Objetos especiales','◎',[['EMP','EMP-01','consumables','gg110Emp'],['ISH-01','Escudo instantáneo','cpus','gg18Cpu'],['SMB-01','Bomba inteligente','cpus','gg18Cpu']]],
 ['mines','Minas','✺',['ACM-01','DDM-01','SABM-01','SLM-01','EMPM-01'].map(x=>[x,x,'mines','gg18Mine'])],
 ['cpu','CPU y reparación','▣',[
 ['repair','Robot de reparación','robots','gg18Cpu'],
 ['AROL-X','Cohetes automáticos','cpus','toggle'],['RL-LB1','Lanzamisiles automático','cpus','toggle'],['NC-AWB','Refinación automática','cpus','toggle'],['AIM-02','Asistente de puntería','cpus','toggle'],['NC-RRB','Reparación automática','cpus','toggle'],['R0K-T01','Recarga de cohetes','cpus','toggle'],['MIN-T02','Recarga de minas','cpus','toggle'],
 ['CLO4K-CPU','Camuflaje','cpus','gg18Cpu'],['CLO4K-XL-CPU','Camuflaje XL','cpus','gg18Cpu'],
 ...['SL-01','SL-02','SL-03','SL-04'].map(x=>[x,x+' · espacios extra','cpus','passive']),
 ['GEMINEX-XI','Bodega ampliada','cpus','passive'],['AJP-01','Salto avanzado','cpus','chip'],
 ['HST-1','Lanzamisiles HST-1','launchers','launcher'],['HST-2','Lanzamisiles HST-2','launchers','launcher']]],
 ['buy','Comprar ahora','⊞',[['menu:Tienda','Abrir tienda',null,'menu']]],
 ['tech','Tecnología','⚗',[['backup-shields','Escudos de reserva','technology','gg19Tech'],['battle-repair','Robot de reparación de combate','technology','gg19Tech'],['energy-leech','Sanguijuela de energía','technology','gg19Tech'],['precision-targeter','Apuntador de precisión','technology','gg19Tech'],['menu:Ensamblaje','Fabricar tecnologías',null,'menu']]],
 ['ability','Habilidades de nave','⬡',Object.entries(abilityDefs169).map(([id,d])=>['ability:'+id,d[0],'ability','gg18Ability']).concat([['menu:Habilidades','Detalles de habilidades',null,'menu'],['admin-kami','Kamikaze de prueba',null,'ggAdminKamikaze']])],
 ['formation','Formaciones de VANT','⠿',[...['normal','turtle','arrow','lance','star','pincer','double-arrow','diamond','chevron','moth','crab','heart','barrage','bat','ring','drill','veteran','dome','wheel','wave'].map((x,i)=>['formation:'+x,['Normal','Tortuga','Flecha','Lanza','Estrella','Pinza','Flecha doble','Diamante','Galón','Polilla','Cangrejo','Corazón','Andanada','Murciélago','Anillo','Taladro','Veterano','Cúpula','Rueda','Ola'][i],null,'gg19Formation'])]],
 ['other','Otros accesos','◉',[...petShortcuts,['menu:Boosters','Potenciadores',null,'menu'],['menu:Refinación','Refinación',null,'menu'],['menu:Portales','Portales',null,'menu']]]
 ];
 const items=new Map(groups.flatMap(g=>g[3]).map(x=>[x[0],x]));
 function equippedExtras(p){return new Set([...(p?.cpus||[]),...(p?.robot?['repair']:[]),...(p?.launcher?[p.launcher]:[])]);}
 function visibleItems(group,p){if(group[0]==='ability')return group[3].filter(x=>x[0]==='menu:Habilidades'||(x[0]==='admin-kami'?p?.godAllowed:abilityAvailable169(x[0],p)));return group[0]==='cpu'?group[3].filter(x=>equippedExtras(p).has(x[0])).concat(group[3].length?[...['ISH-01','SMB-01'].filter(x=>equippedExtras(p).has(x)).map(x=>items.get(x))]:[]):group[3];}
 function technologyStatus(id,p,now){const t=p?.technologies?.[id];return {active:Math.max(0,(Number(t?.until)||0)-now),cooldown:Math.max(0,(Number(t?.readyAt)||0)-now)};}
 function cooldown(id,p,now){if(id==='RSB-75')return Math.max(0,root.gg164RsbRemaining?.()||0);let until=0;if(items.get(id)?.[2]==='technology')return technologyStatus(id,p,now).cooldown;if(items.get(id)?.[2]==='ability')return abilityStatus169(id,p,now).cooldown;if(['R-310','PLT-2026','PLT-2021','PLT-3030'].includes(id))return root.ggRocketRemainingRC05?.(id)||0;else if(['PLD-8','DCR-250','R-IC3'].includes(id))until=p?.ordnanceUntil?.[id];else if(['ECO-10','SAR-01','SAR-02','HSTRM-01','UBR-100','CBR','RL-LB1','HST-1','HST-2'].includes(id))until=p?.ordnanceUntil?.hellstorm;else if(id==='EMP')until=p?.empReadyAt??p?.empUntil;else if(['ISH-01','SMB-01'].includes(id))until=p?.specialReady?.[id];else if(['ACM-01','DDM-01','SABM-01','SLM-01','EMPM-01'].includes(id))until=p?.mineUntil;else if(id==='AROL-X')until=p?.rocketUntil;else if(id?.startsWith('formation:'))until=p?.formationReadyAt;return Math.max(0,(Number(until)||0)-now);}
 const defaults=['fire','LCB-10','MCB-25','MCB-50','UCB-100','SAB-50','RSB-75','R-310','PLT-2026','PLT-2021','PLT-3030','PLD-8','DCR-250','R-IC3','ECO-10','SAR-01','SAR-02','HSTRM-01','UBR-100','CBR'];
 function validate(value){return Array.isArray(value)&&value.length===20&&value.every(x=>x===null||items.has(x))?[...value]:[...defaults];}
 function assign(value,index,id,from=null){const next=validate(value);if(!Number.isInteger(index)||index<0||index>=20||!(id===null||items.has(id)))return next;if(from!==null){if(!Number.isInteger(from)||from<0||from>=20||next[from]!==id)return next;next[from]=next[index];}next[index]=id;return next;}
 function key(account){return 'gg.quick.arsenal.v234:'+account;}
 function load(storage,account){try{return account?validate(JSON.parse(storage.getItem(key(account)))):[...defaults];}catch{return [...defaults];}}
 function save(storage,account,slots){if(!account)return false;try{storage.setItem(key(account),JSON.stringify(validate(slots)));return true;}catch{return false;}}
 root.ggQuickArsenalRules={groups,defaults,validate,assign,load,save,equippedExtras,visibleItems,cooldown,technologyStatus,abilityAvailable169,abilityStatus169};
 if(!root.document)return;
 const d=root.document;

 function init(){
  const panel=d.querySelector('#hud .arsenal'),source=panel?.querySelector('.gg-slots');if(!source||panel.dataset.quickArsenal)return;
  const premium=d.getElementById('gg-premium-slots');if(!premium)return;premium.replaceChildren();premium.setAttribute('aria-label','Diez ranuras Premium independientes');panel.dataset.quickArsenal='true';source.className='gg-arsenal-source';source.hidden=true;
  const original=[...source.querySelectorAll('button')],sourceById=new Map(defaults.map((id,i)=>[id,original[i]]));
  const mk=(tag,cls,text)=>{const n=d.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const btn=(cls,label)=>{const b=mk('button',cls);b.type='button';b.title=label;b.setAttribute('aria-label',label);return b;};
  const wrap=mk('section','gg-quick-wrap'),expanded=mk('section','gg-quick-expanded'),tray=mk('div','gg-quick-tray'),categories=mk('div','gg-quick-categories'),bar=mk('div','gg-quick-bar gg-slots'),toggle=btn('gg-quick-toggle','Desplegar arsenal'),hint=mk('small','gg-quick-hint','Arrastra un objeto a una ranura. Clic: usar · Shift+clic: asignar.'),notice=mk('div','gg-quick-status');
  notice.setAttribute('role','status');toggle.textContent='\u25be';toggle.setAttribute('aria-expanded','true');expanded.hidden=false;expanded.append(tray,categories,hint);wrap.append(expanded,bar,premium,toggle,notice);panel.insertBefore(wrap,source);
  let account=null,slots=[...defaults],group=0,drag=null,chosen=null,inventory={},open=true,extraStamp='';const toggling=new Set();
  const buttons=[],categoryButtons=[],trayButtons=new Map();
    let rocketChoiceRC=null,launcherChoiceRC=null;
    function exclusiveWeaponRC(id,active){
        const category=items.get(id)?.[2];
        if(['rockets','specialRockets'].includes(category)){
            if(!rocketChoiceRC&&active)rocketChoiceRC=id;
            return rocketChoiceRC===id;
        }
        if(category==='launcherAmmo'){
            if(!launcherChoiceRC&&active)launcherChoiceRC=id;
            return launcherChoiceRC===id;
        }
        return active;
    }
    
  let noticeTimer;const say=t=>{notice.textContent=t;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.textContent='',3500);};
  function persist(){if(account&&!save(root.localStorage,account,slots))say('No se pudo guardar la configuración en este navegador');}
  function combatArt(category,code){
   if(!['ammo','rockets','specialRockets','launcherAmmo','cpus','robots','launchers','mines','consumables'].includes(category))return null;
   const art=mk('canvas');art.width=96;art.height=64;const c=art.getContext('2d');if(!c)return null;c.translate(48,32);
   const colors={'LCB-10':'#e6e9ef','MCB-25':'#7be4ab','MCB-50':'#7ec9ff','UCB-100':'#dceaff','SAB-50':'#47e6ed','RSB-75':'#ffb855','AROL-X':'#fa9b5c','RL-LB1':'#f8cb63','NC-RRB':'#7edb9d','AIM-02':'#9fd5ff','NC-AWB':'#b98df7'};
   const color=colors[code]||root.ggShopVisual?.itemColor(category,{id:code})||'#9bd8ff';
   function metal(x,y,w,h){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#edf6ff');g.addColorStop(.35,'#a1b3c4');g.addColorStop(.65,'#344557');g.addColorStop(1,'#72869b');c.fillStyle=g;c.fillRect(x,y,w,h);c.strokeStyle='#111e2c';c.strokeRect(x+.5,y+.5,w-1,h-1);}
   function poly(points,fill){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle='#132131';c.stroke();}
   if(category==='ammo'){for(let i=0;i<3;i++){const x=-25+i*19,y=-17+Math.abs(i-1)*5;metal(x,y,16,32);metal(x-2,y+24,20,6);c.fillStyle=color;c.fillRect(x+3,y+7,10,13);c.fillStyle='#fff9';c.fillRect(x+3,y+8,3,11);}const mult={'LCB-10':'1','MCB-25':'2','MCB-50':'3','UCB-100':'4','RSB-75':'6','SAB-50':'S'}[code];c.font='bold 15px Arial';c.textAlign='right';c.fillStyle='#fff';c.fillText(mult?'×'+mult:'',43,-18);}
   else if(['rockets','specialRockets','launcherAmmo'].includes(category)){c.rotate(-.65);for(let i=0;i<(category==='launcherAmmo'?2:1);i++){const y=category==='launcherAmmo'?(i-0.5)*16:0;poly([[-32,y-7],[15,y-7],[35,y],[15,y+7],[-32,y+7]],'#d7e4ec');poly([[-26,y-7],[-39,y-15],[-35,y],[-39,y+15],[-26,y+7]],'#6d8193');c.fillStyle=color;c.fillRect(-7,y-5,19,10);c.fillStyle='#f8fbff';c.fillRect(-8,y-5,18,2);}}
   else if(category==='cpus'){metal(-21,-21,42,42);c.fillStyle='#172d3f';c.fillRect(-15,-15,30,30);for(let i=-15;i<=15;i+=10){metal(i-2,-25,5,6);metal(i-2,19,5,6);metal(-25,i-2,6,5);metal(19,i-2,6,5);}c.strokeStyle=color;c.lineWidth=3;c.strokeRect(-10,-10,20,20);c.beginPath();if(code==='AROL-X'||code==='RL-LB1'){c.moveTo(-9,9);c.lineTo(9,-9);c.moveTo(1,-9);c.lineTo(9,-9);c.lineTo(9,-1);}else if(code==='NC-RRB'){c.moveTo(-8,0);c.lineTo(8,0);c.moveTo(0,-8);c.lineTo(0,8);}else{c.moveTo(-6,-6);c.lineTo(6,6);c.moveTo(-6,6);c.lineTo(6,-6);}c.stroke();}
   else if(category==='launchers'){metal(-26,-16,52,32);for(let i=0;i<4;i++){c.fillStyle='#101d2a';c.beginPath();c.arc(-18+i*12,0,5,0,Math.PI*2);c.fill();c.strokeStyle=color;c.stroke();}}
   else if(category==='robots'){metal(-18,-12,36,24);metal(-28,-8,10,16);metal(18,-8,10,16);c.fillStyle=color;c.fillRect(-9,-3,18,6);c.fillRect(-3,-9,6,18);}
   else {c.fillStyle=color;c.beginPath();c.arc(0,0,17,0,Math.PI*2);c.fill();c.strokeStyle='#dbeaf2';c.lineWidth=3;c.stroke();c.strokeStyle='#203549';for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.beginPath();c.moveTo(12,0);c.lineTo(24,0);c.stroke();}c.fillStyle='#142534';c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();}
   return art;
  }
  function abilityArt169(code){
   const def=abilityDefs169[code];if(!def)return null;
   const art=mk('canvas');art.width=96;art.height=64;const c=art.getContext('2d');if(!c)return null;
   const color=def[3],kind=def[4];c.translate(48,32);
   const g=c.createRadialGradient(0,0,2,0,0,31);g.addColorStop(0,color+'65');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(-40,-31,80,62);
   c.strokeStyle=color;c.lineWidth=2;c.beginPath();for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3,x=Math.cos(a)*27,y=Math.sin(a)*27;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.stroke();
   c.strokeStyle=color;c.fillStyle=color;c.lineCap='round';c.lineJoin='round';c.lineWidth=3;c.shadowColor=color;c.shadowBlur=5;
   const line=(pts)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
   const arc=(r,a=0,b=Math.PI*2)=>{c.beginPath();c.arc(0,0,r,a,b);c.stroke();};
   if(kind==='cross'||kind==='pod'){line([[-12,0],[12,0]]);line([[0,-12],[0,12]]);if(kind==='pod'){c.strokeRect(-18,-18,36,36);}}
   else if(['shield','armor','break','prism'].includes(kind)){line([[0,-17],[17,-10],[14,8],[0,19],[-14,8],[-17,-10],[0,-17]]);if(kind==='break')line([[4,-13],[-5,-2],[5,3],[-5,14]]);else if(kind==='armor'){line([[-9,-7],[9,-7]]);line([[-9,1],[9,1]]);}else if(kind==='prism'){line([[0,-10],[10,7],[-10,7],[0,-10]]);}else line([[-7,1],[-2,7],[8,-6]]);}
   else if(kind==='speed'){for(let i=-1;i<=1;i++)line([[-13+i*10,-10],[-3+i*10,0],[-13+i*10,10]]);}
   else if(kind==='target'||kind==='scan'){arc(13);if(kind==='target'){line([[-20,0],[-7,0]]);line([[7,0],[20,0]]);line([[0,-20],[0,-7]]);line([[0,7],[0,20]]);}else line([[0,0],[13,-13]]);}
   else if(kind==='bolt'){line([[4,-19],[-11,2],[1,2],[-4,19],[13,-3],[1,-3],[4,-19]]);}
   else if(kind==='cloak'){c.setLineDash([4,4]);arc(17);c.setLineDash([]);line([[-10,9],[0,-12],[10,9],[0,5],[-10,9]]);}
   else {for(let i=0;i<3;i++){c.save();c.rotate(i*Math.PI*2/3);c.beginPath();c.arc(0,0,16,0,1.7);c.stroke();c.restore();}arc(5);}
   return art;
  }
  function icon(b,id){
   const item=items.get(id),theme=root.ggVisualTheme?.current()||'gold',stamp=id+':'+theme+':'+(theme==='classic'?root.ggLocalPack?.revision?.()||0:0)+':'+(id==='repair'?root.gg15Pilot?.()?.robot||'':'');
   if(b.dataset.iconStamp===stamp)return;b.dataset.iconStamp=stamp;b.replaceChildren();
   if(!item){b.append(mk('span','gg-quick-icon','+'));return;}
   const category=item[2],code=id==='repair'?(root.gg15Pilot?.()?.robot||'REP-1'):id.split(':').at(-1);let art;
   /* RC84.7.7 formation quick */
 if(id.startsWith('formation:')&&(art=root.ggFormationRetro8477?.art(code,128,88,''))){}
 else /* RC84.7.6 formation quick icon */
   if(id.startsWith('formation:')&&root.ggGraphics161?.paintFormation8476){art=mk('canvas');art.width=128;art.height=88;root.ggGraphics161.paintFormation8476(art.getContext('2d'),code,art.width,art.height);}
   else if(id.startsWith('formation:')&&root.ggGraphics161){art=mk('canvas');art.width=64;art.height=44;const c=art.getContext('2d');if(c){if(code==='drill'){c.translate(32,29);c.scale(.145,.145);c.fillStyle='#67c8f3';c.beginPath();c.moveTo(0,-30);c.lineTo(22,18);c.lineTo(0,9);c.lineTo(-22,18);c.closePath();c.fill();c.fillStyle='#f8d57a';for(const q of root.ggGraphics161.formationOffsets(10,code))c.fillRect(q.y-10,-q.x-10,20,20);}else{const pts=root.ggGraphics161.formationOffsets(10,code),left=Math.min(-28,...pts.map(q=>q.y)),right=Math.max(28,...pts.map(q=>q.y)),top=Math.min(-30,...pts.map(q=>-q.x)),bottom=Math.max(22,...pts.map(q=>-q.x)),scale=Math.min(52/(right-left),35/(bottom-top));c.translate(32-(left+right)*scale/2,22-(top+bottom)*scale/2);c.scale(scale,scale);c.fillStyle='#67c8f3';c.beginPath();c.moveTo(0,-30);c.lineTo(22,18);c.lineTo(0,9);c.lineTo(-22,18);c.closePath();c.fill();c.fillStyle='#f8d57a';for(const q of pts)c.fillRect(q.y-8,-q.x-8,16,16);}}}
   else if(category==='petAction'){
    art=mk('span','gg-pet-shortcut');
    const moduleIcon=item[3].length>1?root.ggShopVisual?.art('petGear',{id:item[3]}):null;
    art.append(moduleIcon||mk('span',null,item[3]));
   }
   else if(category==='technology'){art=root.gg153TechArt?.(code,item[1]);}
   else if(category==='ability'){art=abilityArt169(code);}
   else if(category){art=root.ggShopVisual?.art(category,{id:code})||combatArt(category,code);}
   if(id.startsWith('formation:')&&art?.tagName==='CANVAS'){const local=root.ggLocalPack,key='shop:formations:'+code;if(local?.has(key))local.paintArt(art.getContext('2d'),key,art.width,art.height);}
   if(art){art.setAttribute('aria-hidden','true');art.removeAttribute('role');art.removeAttribute('aria-label');b.append(art);}else b.append(mk('span','gg-quick-icon',id==='fire'?'✴':id.startsWith('menu:')?'◈':'⬡'));
   b.append(mk('span','gg-quick-code',item[1]),mk('span','gg-quick-count'),mk('span','gg-quick-cool'),mk('span','gg-quick-state'));
  }
  function paint(b,id){
   icon(b,id);const item=items.get(id),src=sourceById.get(id),pilot=root.gg15Pilot?.(),stock=root.gg235AmmoStock?.(id)??inventory[id],qty=src?.querySelector('.gg-ammo-count')?.textContent??(stock===undefined?'':String(stock));
   const count=b.querySelector('.gg-quick-count');if(count&&count.textContent!==qty)count.textContent=qty;
   const toggle=item?.[3]==='toggle',passive=item?.[3]==='passive',equipped=equippedExtras(pilot).has(id),cpuItem=groups.find(g=>g[0]==='cpu')[3].some(x=>x[0]===id)||['ISH-01','SMB-01'].includes(id),active=!!(toggle&&pilot?.cpuStates?.[id])||(passive&&equipped)||(id?.startsWith('CLO4K-')&&equipped&&pilot?.cloaked)||(id==='ISH-01'&&equipped&&pilot?.ishUntil>Date.now())||!!src?.classList.contains('active')||(id?.startsWith('formation:')&&pilot?.formation===id.slice(10))||(id==='repair'&&!!(pilot?.repairOn||pilot?.cpuStates?.['NC-RRB']));
   const isTech=item?.[2]==='technology',isAbility=item?.[2]==='ability',timed=isTech||isAbility,tech=isAbility?abilityStatus169(id,pilot,Date.now()):technologyStatus(id,pilot,Date.now()),abilityMissing=isAbility&&!abilityAvailable169(id,pilot),techEmpty=isTech&&Number(stock??0)<=0;
    const visualActiveRC=exclusiveWeaponRC(id,active);
    b.classList.toggle('active',!!visualActiveRC||(timed&&tech.active>0&&!abilityMissing));
    b.classList.toggle('gg-quick-unavailable',!!cpuItem&&!equipped||techEmpty||abilityMissing||isAbility&&tech.jam>0);const status=b.querySelector('.gg-quick-state'),stateText=isAbility?(abilityMissing?'NO EQUIP.':tech.jam>0?'JAM-X':tech.active>0?'ACTIVA':tech.cooldown>0?'RECARGA':'LISTA'):cpuItem?(!equipped?'NO EQUIP.':passive?'PASIVO':toggle?(active?'ON':'OFF'):id==='repair'?(pilot?.cpuStates?.['NC-RRB']?'AUTO':active?'ON':'MANUAL'):''):'';if(status&&status.textContent!==stateText)status.textContent=stateText;const cd=abilityMissing?0:isAbility&&tech.jam>0?tech.jam:timed&&tech.active>0?tech.active:cooldown(id,pilot,Date.now()),cdNode=b.querySelector('.gg-quick-cool');if(cdNode){const seconds=cd>0?String(Math.ceil(cd/1000)):'';if(cdNode.textContent!==seconds)cdNode.textContent=seconds;b.classList.toggle('gg-quick-recharging',cd>0&&!(timed&&tech.active>0));}b.classList.toggle('gg-quick-chosen',chosen===id&&!!id);const missile=['rockets','specialRockets','launcherAmmo'].includes(item?.[2]);if(missile)b.setAttribute('aria-pressed',String(visualActiveRC));else b.removeAttribute('aria-pressed');const armed=missile&&visualActiveRC;b.style.outline=armed?'2px solid #f2ba58':'';b.style.outlineOffset=armed?'-2px':'';
   if(b.classList.contains('mobAction')||b.classList.contains('mobArsenalItem')){
 
b.classList.toggle('mobSelectedRC046',!!id&&!!visualActiveRC);
const remaining=Math.max(0,Number(cd)||0);

 const running=!!(timed&&tech.active>0);
 b.classList.toggle('mobCoolingRC045',remaining>0&&!running);
 b.classList.toggle('mobActiveRC045',remaining>0&&running);
 b.classList.toggle('mobEmptyRC045',!!techEmpty);
 if(remaining>0){
  b.dataset.mobCooldown=Math.ceil(remaining/1000)+'s';
 }else{
  delete b.dataset.mobCooldown;
 }
}

const label=item?(id==='repair'&&pilot?.robot?pilot.robot+' · '+item[1]:src?.title||item[1])+(stateText?' · '+stateText:'')+(cd>0?' · '+(timed&&tech.active>0?'Activa ':'Recarga ')+Math.ceil(cd/1000)+' s':'')+(techEmpty?' · Sin unidades':''):'Ranura vacía';

// GG_RC1282_QUICK
if(id&&item){
 b.dataset.gg128Item=id;
 b.dataset.gg128Category=item[2];
}else{
 delete b.dataset.gg128Item;
 delete b.dataset.gg128Category;
}

// GG_RC1281_QUICK

if(id&&item){
 b.dataset.gg128Item=id;

 const category=item[2];
 const name=item[1];

 if(!b.dataset.gg128Registered||
    b.dataset.gg128Registered!==id){

  window.gg128RegisterItem?.(category,{
   id,
   name
  });

  b.dataset.gg128Registered=id;
 }
}else{
 delete b.dataset.gg128Item;
 delete b.dataset.gg128Registered;
}


 // GG_RC1284_TECH_LINK

 if(id&&item){
  b.dataset.gg128Item=id;
  b.dataset.gg128Category=item[2];
 }else{
  delete b.dataset.gg128Item;
  delete b.dataset.gg128Category;
 }

 if(b.title!==label)b.title=label;
b.setAttribute('aria-label',label);
  }
  function refresh(){const stamp=equipmentStamp169(root.gg15Pilot?.());if(open&&['cpu','ability'].includes(groups[group][0])&&stamp!==extraStamp){extraStamp=stamp;buildTray();return;}for(let i=0;i<20;i++)paint(buttons[i],slots[i]);for(const [id,b] of trayButtons)paint(b,id);}
  function slotLabel(i){return i<10?'Ranura '+(i+1):'Ranura Premium '+(i-9);}function useSlot(i){if(!Number.isInteger(i)||i<0||i>=20||i>=10&&premium.hidden)return;return use(slots[i],true);}function change(index,id,from=null){if(index>=10&&premium.hidden||from!==null&&from>=10&&premium.hidden)return;slots=assign(slots,index,id,from);chosen=null;persist();refresh();say(slotLabel(index)+' configurada');}
  async function use(id,quick=false){if(!id||!root.ggArsenalCanUse?.())return;if(quick&&items.get(id)?.[2]==='ammo'&&typeof root.ggQuickFireAmmo==='function'){root.ggQuickFireAmmo(id);refresh();return;}
    const weaponCategoryRC=items.get(id)?.[2];
    if(['rockets','specialRockets'].includes(weaponCategoryRC))
        rocketChoiceRC=id;
    if(weaponCategoryRC==='launcherAmmo')
        launcherChoiceRC=id;
    const src=sourceById.get(id);
    if(src){src.click();refresh();return;}
    const item=items.get(id);if(!item)return;try{const p=root.gg15Pilot?.();
   if(id==='admin-kami'){if(p?.godAllowed)root.ggAdminKamikaze?.();return;}
   if(item[2]==='petAction'){
    if(!root.ggFlightAction?.(id.slice(4)))say(item[1]+' · no disponible ahora');
    return;
   }
   if(item[2]==='ability'){if(toggling.has(id))return;if(!abilityAvailable169(id,p))throw Error('Habilidad no disponible para esta nave');const status=abilityStatus169(id,p,Date.now());if(status.jam>0||status.active>0||status.cooldown>0)throw Error(status.jam>0?'Habilidades bloqueadas por JAM-X':status.active>0?'Habilidad activa':'Habilidad en recarga');toggling.add(id);try{await root.gg18Ability(id.slice(8));say(item[1]+' activada');}finally{toggling.delete(id);refresh();}return;}if(item[2]==='technology'){if(toggling.has(id))return;const t=technologyStatus(id,p,Date.now());if(t.active>0||t.cooldown>0)throw Error(t.active>0?'Tecnología activa':'Tecnología en recarga');if(Number(root.gg235AmmoStock?.(id)??inventory[id]??0)<=0)throw Error('Sin unidades. Fabrica y recoge en Ensamblaje.');toggling.add(id);try{await root.gg19Tech(id);if(root.gg13RefreshInventory)await root.gg13RefreshInventory();say(item[1]+' activada');}finally{toggling.delete(id);refresh();}return;}if(item[3]==='toggle'){if(toggling.has(id))return;toggling.add(id);try{if(!equippedExtras(p).has(id))throw Error('CPU no equipado');const r=await root.gg235CpuToggle(id,!p.cpuStates?.[id]);say(item[1]+' '+(r.cpuStates[id]?'activado':'desactivado'));}finally{toggling.delete(id);refresh();}return;}if(item[3]==='passive'){say(item[1]+' · efecto pasivo mientras está equipado');return;}if(item[3]==='chip'){root.gg13Open?.('Chip');return;}if(item[3]==='launcher'){group=2;if(!open){open=true;expanded.hidden=false;toggle.textContent='▾';toggle.setAttribute('aria-expanded','true');}buildTray();return;}if(item[3]==='menu'){root.gg13Open?.(id.slice(5));return;}const fn=root[item[3]];if(typeof fn!=='function')throw Error('Acción no disponible');await fn(id.startsWith('formation:')?id.slice(10):id);if(root.gg13RefreshInventory)await root.gg13RefreshInventory();say(item[1]+' confirmado');}catch(e){say(e.message||'Acción no disponible');}}
  function start(e,id,from=null){if(!id)return;drag={id,from};chosen=null;e.dataTransfer?.setData('text/plain',id);if(e.dataTransfer)e.dataTransfer.effectAllowed=from===null?'copy':'move';}
  function end(){drag=null;for(const b of buttons)b.classList.remove('gg-quick-drop');}
  function buildTray(){tray.dataset.group=groups[group][0];tray.replaceChildren();trayButtons.clear();for(const [id] of visibleItems(groups[group],root.gg15Pilot?.())){const b=btn('gg-quick-item',items.get(id)[1]);b.draggable=true;b.ondragstart=e=>start(e,id);b.ondragend=end;b.onclick=e=>{if(e.shiftKey){chosen=chosen===id?null:id;refresh();say(chosen?'Seleccionado: '+items.get(id)[1]+' · pulsa una ranura':'Selección cancelada');}else{chosen=null;use(id);}};trayButtons.set(id,b);tray.append(b);}categoryButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===group)));extraStamp=equipmentStamp169(root.gg15Pilot?.());refresh();}
  for(let i=0;i<20;i++){const b=btn('gg-quick-slot',slotLabel(i));if(i<10)b.dataset.slot=String(i+1);else b.dataset.premiumSlot=String(i-9);b.draggable=true;b.onclick=()=>{if(chosen)change(i,chosen);else useSlot(i);};b.ondragstart=e=>{if(!slots[i]){e.preventDefault();return;}start(e,slots[i],i);};b.ondragend=end;b.ondragover=e=>{if(drag){e.preventDefault();b.classList.add('gg-quick-drop');}};b.ondragleave=()=>b.classList.remove('gg-quick-drop');b.ondrop=e=>{e.preventDefault();if(drag)change(i,drag.id,drag.from);end();};b.oncontextmenu=e=>{e.preventDefault();if(open)change(i,null);};buttons.push(b);(i<10?bar:premium).append(b);}
  groups.forEach((g,i)=>{const b=btn('gg-quick-category',g[1]);b.textContent=g[2];b.onclick=()=>{group=i;chosen=null;buildTray();};categoryButtons.push(b);categories.append(b);});
  const reset=btn('gg-quick-reset','Restaurar ranuras originales');reset.textContent='Restaurar';reset.onclick=()=>{slots=[...defaults];chosen=null;persist();refresh();say('Ranuras restauradas');};hint.replaceChildren(reset);reset.title='Restaurar ranuras originales · Arrastrar para asignar · Clic derecho para vaciar';
  toggle.onclick=()=>{open=!open;expanded.hidden=!open;toggle.textContent=open?'▾':'▴';toggle.setAttribute('aria-expanded',String(open));if(!open){chosen=null;end();refresh();}else buildTray();};
  root.ggQuickArsenal={

mobilePaintRC02:(b,id)=>{
 if(id!=='mobile:jump'){
  b.classList.remove('mobJumpRC050');
  return paint(b,id);
 }

 b.classList.add('mobJumpRC050');
 b.classList.remove('mobCoolingRC045','mobActiveRC045','mobSelectedRC046');
 b.innerHTML='<span class="mobJumpIconRC050 mobPortalTextureRC051"></span>';
 b.title='Salto de portal';

 const ready=!!root.ggMobilePortalRC050?.();
 b.classList.toggle('mobJumpReadyRC050',ready);
 b.style.outline='';
},

mobileGroupsRC03:()=>[
 ...groups.map((g,i)=>({
  index:i,name:g[1],short:g[2]
 })),
 {index:groups.length,name:'Navegacion',short:'SALTO'}
],

mobileItemsRC03:i=>{
 if(i===groups.length){
  return [{id:'mobile:jump',name:'Salto de portal'}];
 }

 return visibleItems(groups[i],root.gg15Pilot?.()).map(([id])=>({
  id,name:items.get(id)?.[1]||id
 }));
},

mobileAccountRC03:()=>account,

mobileNameRC03:id=>id==='mobile:jump'
 ?'Salto de portal'
 :items.get(id)?.[1]||id,

mobileUseRC02:id=>{
 if(id==='mobile:jump'){
  return root.ggMobileJumpRC050?.();
 }
 return use(id,true);
},

refresh,nameAt:i=>items.get(slots[i])?.[1]||'Ranura vacía',useSlot};
  root.addEventListener('gg13:inventory',e=>{const id=e.detail?.accountId;if(id!==account){account=id||null;slots=load(root.localStorage,account);chosen=null;end();}inventory=Object.fromEntries((e.detail?.ammo||[]).map(a=>[a.code,a.quantity]));refresh();});

  root.addEventListener('gg:visualTheme',refresh);root.addEventListener('gg:localPack',refresh);root.addEventListener('gg18:abilityState',refresh);
  // Keep technology countdowns current even while the pilot is idle.
  setInterval(()=>{if(d.hidden||!root.ggArsenalCanUse?.())return;for(let i=0;i<20;i++)if(['technology','ability'].includes(items.get(slots[i])?.[2])||slots[i]==='RSB-75')paint(buttons[i],slots[i]);if(open&&['tech','ability','laser'].includes(groups[group][0]))for(const [id,b] of trayButtons)if(['technology','ability'].includes(items.get(id)?.[2])||id==='RSB-75')paint(b,id);},500);
  buildTray();root.ggArsenalKeys?.decorate();
 }
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init);else init();
})(typeof window==='undefined'?globalThis:window);

// GG_RC8496_ARSENAL_UP: expansion is out of flow; keep the actual combat bars inside the viewport.
(function(){
 function start(){
  const panel=document.querySelector('#hud .arsenal[data-quick-arsenal=true]'),wrap=panel?.querySelector('.gg-quick-wrap');
  if(!panel||!wrap)return;
  const bar=wrap.querySelector('.gg-quick-bar'),premium=wrap.querySelector('.gg-premium-slots'),tray=wrap.querySelector('.gg-quick-tray');let frame=0;


  function fit(){
   frame=0;

   if(document.documentElement.dataset.ggDevice==='mobile')return;
   if(panel.hidden||!bar)return;

   const toggle=wrap.querySelector('.gg-quick-toggle');
   const handle=panel.querySelector(
    ':scope > .gg213-resize[data-edge="se"]'
   );
   const grip=panel.querySelector(
    ':scope > .ggMoveRC058C'
   );

   if(!toggle)return;

   const pr=panel.getBoundingClientRect();
   const tr=toggle.getBoundingClientRect();

   if(!tr.width||!pr.width)return;

   const x=Math.round(tr.left-pr.left)+'px';

   function place(el,top){
    if(!el)return;
    const y=Math.round(top-pr.top)+'px';

    if(el.style.left!==x){
     el.style.setProperty('left',x,'important');
    }

    if(el.style.top!==y){
     el.style.setProperty('top',y,'important');
    }
   }

   place(handle,tr.bottom+3);
   place(grip,tr.top-29);
  }

  function queue(){if(!frame)frame=requestAnimationFrame(fit);}
  if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(queue);ro.observe(panel);ro.observe(wrap);if(bar)ro.observe(bar);if(premium)ro.observe(premium);}
  if(typeof MutationObserver==='function'){const mo=new MutationObserver(queue);mo.observe(panel,{attributes:true,attributeFilter:['style','hidden','class']});if(premium)mo.observe(premium,{attributes:true,attributeFilter:['hidden']});}
  if(tray)tray.addEventListener('wheel',e=>{
   if(tray.scrollWidth<=tray.clientWidth)return;
   const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
   if(!delta)return;e.preventDefault();e.stopPropagation();tray.scrollLeft+=delta*(e.deltaMode===1?16:1);
  },{passive:false});
  window.addEventListener('resize',queue);queue();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

