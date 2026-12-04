'use strict';
(function(){
const doc=document;
const techs=[['backup-shields','Escudos de reserva','Recuperación instantánea de escudo','⬡','#68d9ff'],['battle-repair','Robot de reparación de combate','Regeneración de vida','✚','#6ce5a4'],['energy-leech','Sanguijuela de energía','Absorbe energía del enemigo','◉','#d995ff'],['precision-targeter','Apuntador de precisión','Mejora la puntería','⌖','#ffd17b']];
const ships={aegis:[['repair-hp','Reparar PV'],['repair-shield','Reparar escudo'],['repair-pod','Cápsula de reparación']],citadel:[['draw-fire','Atraer fuego'],['fortify','Atrincherarse'],['protect','Protección'],['travel','Viaje']],spearhead:[['recon','Reconocimiento'],['jam','JAM-X'],['mark','Marca de objetivo'],['ultimate-cloak','Camuflaje definitivo']]};
const designs={Diminisher:['weaken','Debilitar escudos'],Sentinel:['fortress','Fortaleza'],Solace:['nano-repair','Nano-Clúster'],Spectrum:['prism','Escudo prismático'],Venom:['singularity','Singularidad II'],Lightning:['afterburner','Postcombustión']};
function available(p){const d=designs[p?.design];return [...(ships[p?.ship]||[]),...(d&&p.ship===(p.design==='Lightning'?'vengeance':'goliath')?[d]:[])];}
function state(p,code,isTech,stock,now=Date.now()){const a=(isTech?p?.technologies:p?.abilities)?.[code],left=Math.max(0,Math.ceil(((a?.until||0)-now)/1000)),cool=Math.max(0,Math.ceil(((a?.readyAt||0)-now)/1000));return left?['Activa · '+left+' s',true,'active']:cool?['Recarga · '+cool+' s',true,'cool']:!p?['Sin conexión',true,'off']:!isTech&&p.jamUntil>now?['Bloqueada por JAM-X',true,'off']:isTech&&!(stock>0)?['Sin unidades',true,'off']:['Disponible',false,'ready'];}
function init(){
const host=doc.querySelector('.pilot-actions');if(!host||doc.getElementById('gg157-open'))return;
const css=doc.createElement('style');css.textContent=
'#gg157-open{width:100%;white-space:normal;min-height:36px;letter-spacing:.04em;font-size:12px;padding:8px}'+
'.pilot-actions:has(>#gg157-open){display:flex!important;min-width:0;flex-wrap:wrap!important;width:100%}'+
'#gg157{position:fixed;inset:0;margin:auto;width:min(920px,calc(100vw - 24px));height:min(730px,calc(100dvh - 24px));max-width:none;max-height:none;box-sizing:border-box;z-index:10000;border:1px solid #907449;border-radius:12px;padding:0;background:#0a1420;color:#ecf2fa;box-shadow:0 20px 90px #000c;overflow:hidden}'+
'#gg157[open]{display:flex;flex-direction:column}#gg157 *{box-sizing:border-box}#gg157 header{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid #394856;background:#142333}#gg157 h2{margin:0;color:#e7c77f;font-size:19px}#gg157 h3{margin:14px 0 8px;font-size:14px;color:#e7c77f}'+
'#gg157 main{flex:1;min-height:0;overflow:auto;padding:8px 20px 20px;overscroll-behavior:contain}#gg157 nav,#gg157 .gg157-controls{display:flex;flex-wrap:wrap;gap:8px}#gg157 button{min-height:38px;white-space:normal;overflow-wrap:anywhere;padding:8px 12px;font-size:12px;border-radius:5px}#gg157 button[aria-pressed=true]{outline:2px solid #ffd27d;outline-offset:-2px;background:#514125;color:#ffedbf}'+
'#gg157 .gg157-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px}#gg157 article{display:flex;flex-direction:column;gap:7px;min-width:0;padding:13px;border:1px solid #34495e;background:linear-gradient(145deg,#152b3b,#101923);border-radius:8px}#gg157 article strong{font-size:14px;line-height:1.3}#gg157 article small{font-size:12px;line-height:1.4}#gg157 article button{margin-top:auto;width:100%}#gg157 .gg157-icon{display:grid;place-items:center;width:48px;height:48px;font-size:28px;border:1px solid currentColor;border-radius:8px;background:#08131f}#gg157 .gg157-status{font-size:12px;font-weight:bold;color:#a9bacd}#gg157 .gg157-status[data-phase=ready],#gg157 .gg157-status[data-phase=active]{color:#77e4ad}#gg157 .gg157-status[data-phase=cool]{color:#f1cf7c}#gg157 footer{padding:10px 20px;border-top:1px solid #34495e;min-height:36px;font-size:12px;color:#c5d6e8}'+
'.gg-layout-settings{box-sizing:border-box!important;width:min(740px,calc(100vw - 24px))!important;max-width:none!important;max-height:calc(100dvh - 24px)!important;overflow:auto!important}.gg-layout-settings button,.gg-layout-settings select{white-space:normal;min-height:36px}';
doc.head.append(css);
const el=(tag,t,cl)=>{const n=doc.createElement(tag);if(t)n.textContent=t;if(cl)n.className=cl;return n;};
const btn=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b;};
const dialog=el('dialog');dialog.id='gg157';dialog.setAttribute('aria-label','Centro de habilidades y control');
const header=el('header'),heading=el('h2','CENTRO DE CONTROL'),close=btn('Cerrar ×',()=>dialog.close());header.append(heading,close);
const main=el('main'),footer=el('footer','Selecciona una habilidad o un perfil gráfico.');footer.setAttribute('role','status');dialog.append(header,main,footer);doc.body.append(dialog);
const entry=btn('HABILIDADES Y CONTROL',()=>{if(!dialog.open)dialog.show();refresh();window.gg13RefreshInventory?.().catch(()=>{});});entry.id='gg157-open';entry.setAttribute('aria-haspopup','dialog');host.append(entry);
const profiles=el('nav');main.append(el('h3','Perfil gráfico'),profiles);
const controls=el('div',null,'gg157-controls');
const fx=doc.getElementById('gg156-volume');
function preference(){return window.gg156VolumeStatus?.().preference;}
function setPreference(target){if(!fx)return false;for(let n=0;n<3&&preference()!==target;n++)fx.click();return preference()===target;}
const modes=[['gold','GOLD','auto'],['classic','CLÁSICO','auto'],['gold','GOLD 3D','3d']];
const profileButtons=modes.map(([theme,label,mode])=>{const b=btn(label,()=>{window.ggVisualTheme?.set(theme);footer.textContent=setPreference(mode)?label+' seleccionado.':'No se pudo cambiar el perfil de efectos.';refresh();});profiles.append(b);return b;});
profiles.append(btn('Respaldo 2D',()=>{setPreference('2d');refresh();}));
const detail=el('small','GOLD 3D: efectos volumétricos experimentales; las naves conservan su motor actual.');main.append(detail);
main.append(el('h3','Tecnologías de combate'));const techGrid=el('div',null,'gg157-grid');main.append(techGrid);
main.append(el('h3','Habilidades de tu nave'));const shipGrid=el('div',null,'gg157-grid');main.append(shipGrid);
main.append(el('h3','Otros controles'),controls);
const moved=[...host.children].filter(n=>n!==entry&&n.tagName==='BUTTON');
for(const b of moved){controls.append(b);if(['godMenu','gateMenu','gg171-open','exit'].includes(b.id))b.addEventListener('click',()=>dialog.close(),true);}
if(fx)fx.hidden=true; // the explicit profile buttons above replace the cycling button
const config=btn('Configuración avanzada',()=>{dialog.close();doc.querySelector('.gg-tool button[aria-label="Configuración"]')?.click();});
controls.append(config,btn('Fabricar tecnologías',()=>{dialog.close();window.gg13Open?.('Ensamblaje');}),btn('CPU y reparaciones',()=>{dialog.close();window.gg13Open?.('Chip');}));
const pending=new Map(),cards=new Map();let stamp='';
function addCard(grid,code,name,desc,icon,color,isTech){const card=el('article'),art=el('span',icon,'gg157-icon');art.style.color=color;art.setAttribute('aria-hidden','true');const info=el('span','—','gg157-status'),qty=el('small'),action=btn('ACTIVAR',async()=>{if(pending.has(code)||!window.ggArsenalCanUse?.())return;const p=window.gg15Pilot?.();if(state(p,code,isTech,window.gg235AmmoStock?.(code))[1])return;pending.set(code,Infinity);refresh();try{await (isTech?window.gg19Tech(code):window.gg18Ability(code));footer.textContent=name+' activada';pending.set(code,Date.now()+1600);if(isTech)window.gg13RefreshInventory?.().catch(()=>{});}catch(e){footer.textContent=e.message||'No se pudo activar';pending.delete(code);}finally{refresh();}});
card.append(art,el('strong',name),el('small',desc),qty,info,action);grid.append(card);cards.set(code,{info,qty,action,isTech});}
for(const [code,name,desc,icon,color] of techs)addCard(techGrid,code,name,desc,icon,color,true);
function refresh(){if(!dialog.open)return;const p=window.ggArsenalCanUse?.()?window.gg15Pilot?.():null;const next=available(p),key=(p?'online:':'offline:')+next.map(x=>x[0]).join(',');if(key!==stamp||!shipGrid.children.length){stamp=key;for(const [k,c] of cards)if(!c.isTech)cards.delete(k);shipGrid.replaceChildren();for(const [code,name] of next)addCard(shipGrid,code,name,'Habilidad propia del casco o diseño','✦','#e9c77f',false);if(!next.length)shipGrid.append(el('small',p?'Esta nave no tiene habilidades propias.':'Conéctate para ver las habilidades de tu nave.'));}
const now=Date.now();for(const [code,c] of cards){if(pending.get(code)<=now)pending.delete(code);const stock=window.gg235AmmoStock?.(code),s=state(p,code,c.isTech,stock,now);c.info.textContent=pending.has(code)?'Confirmando…':s[0];c.info.dataset.phase=s[2];c.qty.textContent=c.isTech?'Unidades: '+(stock??'—'):'';c.action.disabled=s[1]||pending.has(code);}
const theme=window.ggVisualTheme?.current(),pref=preference();profileButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(modes[i][0]===theme&&modes[i][2]===pref)));detail.textContent='Efectos: '+(pref==='3d'?'GOLD 3D experimental':pref==='2d'?'Respaldo 2D':'Automáticos según tema')+'. Naves: motor actual.';}
window.addEventListener('gg13:inventory',refresh);window.addEventListener('gg:visualTheme',refresh);setInterval(refresh,350);
dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();dialog.close();}else if([' ','Enter'].includes(e.key)&&e.target.tagName==='BUTTON')e.stopPropagation();});
const side=doc.querySelector('.gg-tool button[aria-label="Habilidades"]');if(side){side.addEventListener('click',e=>{e.stopImmediatePropagation();entry.click();},true);}
window.gg157Control={open:()=>entry.click(),state,available};
}
if(doc.readyState!=='complete')doc.addEventListener('DOMContentLoaded',init);else init();
})();