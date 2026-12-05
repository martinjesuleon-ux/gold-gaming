'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const configs=[['game','goldgaming.service'],['classic','goldgaming-classic.service']];
const fallback='14733365-e185-4d81-90a8-b3c95baf0af7';
async function run(){
for(const [mode,unit] of configs){
 const base='/opt/goldgaming/'+mode, pub=path.join(base,'public');
 console.log('\n=== '+mode.toUpperCase()+' ===');
 try{
  const pid=cp.execFileSync('systemctl',['show',unit,'-p','MainPID','--value'],{encoding:'utf8'}).trim();
  if(!/^\d+$/.test(pid)||pid==='0')throw Error('Servicio no activo');
  const env=Object.fromEntries(fs.readFileSync('/proc/'+pid+'/environ','utf8').split('\0').filter(x=>x.includes('=')).map(x=>{const i=x.indexOf('=');return [x.slice(0,i),x.slice(i+1)]}));
  const util=require('node:util');
  const cwd=fs.realpathSync('/proc/'+pid+'/cwd');
  const args=fs.readFileSync('/proc/'+pid+'/cmdline','utf8').split('\0').filter(Boolean);
  const chosen=args.filter(a=>/^--env-file(?:-if-exists)?=/.test(a)).map(a=>a.slice(a.indexOf('=')+1));
  const entries=[...new Set([...chosen.map(p=>path.resolve(cwd,p)),path.join(cwd,'.env'),path.join(base,'.env'),path.join(base,'.env.vps')])];
  for(const candidate of entries)if(fs.existsSync(candidate)&&fs.statSync(candidate).isFile()){
   const loaded=util.parseEnv(fs.readFileSync(candidate,'utf8'));
   for(const [k,v] of Object.entries(loaded))if(env[k]==null)env[k]=v;
  }
  if(!env.DATABASE_URL){console.log('No se encontró DATABASE_URL en proceso ni ficheros de configuración.');}
  else {
  const {Pool}=require(path.join(base,'node_modules','pg'));
  const pool=new Pool({connectionString:env.DATABASE_URL,max:1,connectionTimeoutMillis:7000,statement_timeout:7000});
  try{
   const owner=env.GG_OWNER_ACCOUNT_ID||fallback;
   const q=await pool.query(`SELECT a.username, r.rank, r.admin, p.honor, (a.id=$1::uuid) AS propietario
    FROM accounts a JOIN player_progress p ON p.account_id=a.id LEFT JOIN gg_rank_profiles r ON r.account_id=a.id
    WHERE lower(a.username)=ANY($2::text[]) OR a.id=$1::uuid ORDER BY a.username`,[owner,['sn_treak','foryglock69','prueba']]);
   console.log('RANGOS REALES: '+JSON.stringify(q.rows));
   const count=await pool.query('SELECT rank, count(*)::int AS cantidad FROM gg_rank_profiles GROUP BY rank ORDER BY rank');
   console.log('DISTRIBUCION: '+JSON.stringify(count.rows));
  }finally{await pool.end();}
  }
 }catch(e){console.log('Diagnóstico BD no disponible: '+(e.code||'consulta/servicio'));}
 try{
  const ix=fs.readFileSync(path.join(pub,'index.html'),'utf8');
  const scripts=[...ix.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m=>m[1].split('?')[0].replace(/^\.\//,'')).filter(x=>/^[\w.-]+\.js$/.test(x));
  const files=[...new Set(['rank-visual-v164.js',...scripts.filter(s=>/retro|rank|local-pack|classic-pack/i.test(s))])];
  for(const name of files){
   const file=path.join(pub,name);if(!fs.existsSync(file))continue;
   const source=fs.readFileSync(file,'utf8');
   if(name==='rank-visual-v164.js'){console.log(name+' COMPLETO\n'+source.slice(0,12000));continue;}
   if(name==='retro-visual-rc845.js'){const at=source.indexOf('function rank(');if(at>=0){const end=source.indexOf('function ',at+14);console.log(name+' RANK\n'+source.slice(at,end>at?Math.min(end,at+6000):at+6000));}}
   const patterns=[/function badge\s*\(/gi,/ggRankVisual\s*\.\s*(?:badge|icon|list)\s*=/gi,/ggRankVisual\s*=/gi,/rank:\s*['"]?(?:23|99|0)\b/gi,/rank[_:-]?(?:admin|99|23)\b/gi,/rank\s*[:=]\s*(?:Number|parseInt)/gi,/function rank\s*\(/gi,/rank\s*\+\s*['"]:/gi,/['"]rank:/gi];
   const hits=[];for(const pattern of patterns){for(const m of source.matchAll(pattern)){const at=m.index;if(hits.some(x=>Math.abs(x-at)<140))continue;hits.push(at);if(hits.length>=6)break;}if(hits.length>=6)break;}
   if(hits.length)console.log(name+'\n'+hits.map(at=>source.slice(Math.max(0,at-55),at+240).replace(/\s+/g,' ')).join('\n'));
  }
 }catch(e){console.log('Diagnóstico visual no disponible: '+(e.code||'lectura'));}
}
}
run().catch(()=>{console.error('No se pudo finalizar el diagnóstico');process.exitCode=1;});
