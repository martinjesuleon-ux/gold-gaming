'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),util=require('node:util');
const root='/opt/goldgaming',game=path.join(root,'game'),pvp=path.join(root,'classic'),service='goldgaming-classic.service';
function environment(unit,base){
 const pid=Number(cp.execFileSync('systemctl',['show','-p','MainPID','--value',unit],{encoding:'utf8'}).trim());if(!Number.isInteger(pid)||pid<2)throw Error('Servicio no activo: '+unit);
 const e=Object.fromEntries(fs.readFileSync('/proc/'+pid+'/environ','utf8').split('\0').filter(x=>x.includes('=')).map(x=>{const i=x.indexOf('=');return [x.slice(0,i),x.slice(i+1)];}));
 const cwd=fs.realpathSync('/proc/'+pid+'/cwd'),args=fs.readFileSync('/proc/'+pid+'/cmdline','utf8').split('\0');
 for(const f of new Set([...args.filter(a=>/^--env-file(?:-if-exists)?=/.test(a)).map(a=>path.resolve(cwd,a.slice(a.indexOf('=')+1))),path.join(cwd,'.env'),path.join(base,'.env'),path.join(base,'.env.vps')]))if(fs.existsSync(f)&&fs.statSync(f).isFile())for(const [k,v] of Object.entries(util.parseEnv(fs.readFileSync(f,'utf8'))))if(e[k]===undefined)e[k]=v;
 return e;
}
const flags=['GG_ICE_ENABLED','GG_ICE_REWARDS_ENABLED','GG_HITAC_ENABLED','GG_HITAC_REWARDS_ENABLED','GG_HITAC_LOTTERY_ENABLED','GG_SPACEBALL_ENABLED','GG_SPACEBALL_CLAIMS_ENABLED','GG_INVASION_LOBBY_ENABLED','GG_INVASION_COMBAT_ENABLED','GG_UBA_LOBBY_ENABLED','GG_UBA_COMBAT_ENABLED'];
const gold=environment('goldgaming.service',game),classic=environment(service,pvp);
const server=fs.readFileSync(path.join(pvp,'server.js'),'utf8');
for(const route of ['/admin','/api/admin/events','/api/admin/ice','/api/admin/hitac','/api/admin/spaceball','/api/admin/invasion'])if(!server.includes("'"+route+"'"))throw Error('Ruta PVP no disponible: '+route);
const secret=gold.ADMIN_PASSWORD||classic.ADMIN_PASSWORD;if(!secret||/[\r\n\0]/.test(secret))throw Error('No se encontro contrasena administrativa valida; no se modifico nada');
const toEnv=v=>'"'+v.replace(/["\\$\x60]/g,'\\$&')+'"';
const core=new Set(['GG_ICE_ENABLED','GG_HITAC_ENABLED','GG_SPACEBALL_ENABLED','GG_INVASION_LOBBY_ENABLED','GG_INVASION_COMBAT_ENABLED','GG_UBA_LOBBY_ENABLED','GG_UBA_COMBAT_ENABLED']);
const enabled=flags.filter(f=>core.has(f)||gold[f]==='1'||classic[f]==='1');
const envText='ADMIN_PASSWORD='+toEnv(secret)+'\n'+enabled.map(k=>k+'=1').join('\n')+'\n';
const dir='/etc/systemd/system/'+service+'.d',envFile=path.join(dir,'90-pvp-admin.env'),drop=path.join(dir,'90-pvp-admin.conf');
const a=path.join(game,'public'),b=path.join(pvp,'public');
const files=fs.readdirSync(a).filter(n=>/^admin[\w.-]*\.(?:html|js|css)$/.test(n)&&fs.statSync(path.join(a,n)).isFile());
if(!files.includes('admin.html')||!files.some(n=>n.endsWith('.js')))throw Error('Panel GOLD incompleto');
for(const name of files)if(name.endsWith('.js'))cp.execFileSync(process.execPath,['--check',path.join(a,name)],{stdio:'pipe'});
console.log('Panel PVP compatible. Eventos habilitados: '+enabled.map(f=>f.replace(/^GG_/,'')).join(', '));
if(!process.argv.includes('--apply')){console.log('Validacion correcta, sin cambios.');process.exit(0);}
const backup=fs.mkdtempSync(path.join(root,'backup-pvp-admin-'));fs.chmodSync(backup,0o700);
const plan=files.map(n=>({file:path.join(b,n),source:path.join(a,n),mode:0o644}));plan.push({file:envFile,data:envText,mode:0o600},{file:drop,data:'[Service]\nEnvironmentFile='+envFile+'\n',mode:0o644});
fs.mkdirSync(dir,{recursive:true,mode:0o755});
for(let i=0;i<plan.length;i++){const p=plan[i];if(fs.existsSync(p.file)){p.backup=path.join(backup,String(i));fs.copyFileSync(p.file,p.backup);fs.chmodSync(p.backup,0o600);p.oldMode=fs.statSync(p.file).mode&0o777;}}
fs.writeFileSync(path.join(backup,'manifest.json'),JSON.stringify(plan.map(x=>({file:x.file,backup:x.backup,oldMode:x.oldMode})),null,2),{mode:0o600});
try{
 for(const p of plan){const tmp=p.file+'.gg-admin-tmp';if(p.source)fs.copyFileSync(p.source,tmp);else fs.writeFileSync(tmp,p.data,{mode:p.mode});fs.chmodSync(tmp,p.mode);fs.renameSync(tmp,p.file);}
 cp.execFileSync('systemctl',['daemon-reload'],{stdio:'pipe'});
}catch(e){for(const p of plan){if(p.backup){fs.copyFileSync(p.backup,p.file);fs.chmodSync(p.file,p.oldMode);}else if(fs.existsSync(p.file))fs.unlinkSync(p.file);}cp.execFileSync('systemctl',['daemon-reload'],{stdio:'ignore'});throw e;}
console.log('PANEL ADMIN PVP INSTALADO. Acceso con la contrasena de GOLD. Reiniciar solo PVP. Respaldo: '+backup);