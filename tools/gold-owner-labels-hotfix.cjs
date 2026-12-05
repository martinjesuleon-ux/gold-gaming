'use strict';
// Instala exclusivamente la corrección de placa de propietario y etiquetas del menú.
// Uso: node gold-owner-labels-hotfix.cjs [--apply] [--root /opt/goldgaming]
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), cp=require('node:child_process');
const args=process.argv.slice(2);
const apply=args.includes('--apply'), rootArg=args.indexOf('--root');
if(args.some((a,i)=>a!=='--apply'&&a!=='--root'&&(rootArg<0||i!==rootArg+1))||rootArg>=0&&!args[rootArg+1])throw Error('Uso: node gold-owner-labels-hotfix.cjs [--apply] [--root /opt/goldgaming]');
const root=path.resolve(rootArg<0?'/opt/goldgaming':args[rootArg+1]);
const rankChanges=[
  [
    "const DAY=86400000,RANK_REFRESH_MS=3000;",
    "const DAY=86400000,RANK_REFRESH_MS=3000;\nconst OWNER_ACCOUNT_ID='14733365-e185-4d81-90a8-b3c95baf0af7';"
  ],
  [
    "function ranks(rows){\n const out=rows.map(p=>({...p,points:rankPoints(p),rank:p.admin?23:Number(p.honor)<0?22:1}));",
    "function ranks(rows,ownerId=OWNER_ACCOUNT_ID){\n const out=rows.map(p=>{const admin=String(p.id)===ownerId;return {...p,admin,points:rankPoints({...p,admin}),rank:admin?23:Number(p.honor)<0?22:1};});"
  ],
  [
    "function createRankings(pool){",
    "function createRankings(pool,{ownerId=process.env.GG_OWNER_ACCOUNT_ID||OWNER_ACCOUNT_ID}={}){\n if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ownerId))throw Error('GG_OWNER_ACCOUNT_ID inválido');\n ownerId=ownerId.toLowerCase();"
  ],
  [
    " const result=ranks(rows);\n if(result.length)await c.query(`UPDATE gg_rank_profiles r SET rank=v.rank,points=v.points,highest=CASE WHEN v.rank<=21 THEN GREATEST(r.highest,v.rank) ELSE r.highest END,calculated_at=$4 FROM unnest($1::uuid[],$2::int[],$3::bigint[]) AS v(id,rank,points) WHERE r.account_id=v.id AND (r.rank IS DISTINCT FROM v.rank OR r.points IS DISTINCT FROM v.points OR r.calculated_at=0 OR (v.rank<=21 AND r.highest<v.rank))`,[result.map(p=>p.id),result.map(p=>p.rank),result.map(p=>p.points),now]);",
    " const result=ranks(rows,ownerId);\n if(result.length)await c.query(`UPDATE gg_rank_profiles r SET rank=v.rank,points=v.points,admin=(r.account_id=$5::uuid),highest=CASE WHEN v.rank<=21 THEN GREATEST(r.highest,v.rank) ELSE r.highest END,calculated_at=$4 FROM unnest($1::uuid[],$2::int[],$3::bigint[]) AS v(id,rank,points) WHERE r.account_id=v.id AND (r.admin IS DISTINCT FROM (r.account_id=$5::uuid) OR r.rank IS DISTINCT FROM v.rank OR r.points IS DISTINCT FROM v.points OR r.calculated_at=0 OR (v.rank<=21 AND r.highest<v.rank))`,[result.map(p=>p.id),result.map(p=>p.rank),result.map(p=>p.points),now,ownerId]);"
  ],
  [
    "  const base=`FROM player_progress p JOIN accounts a ON a.id=p.account_id JOIN gg_rank_profiles r ON r.account_id=p.account_id LEFT JOIN gg_v14_location l ON l.account_id=p.account_id WHERE NOT r.admin AND p.honor>=0`;",
    "  const base=`FROM player_progress p JOIN accounts a ON a.id=p.account_id JOIN gg_rank_profiles r ON r.account_id=p.account_id LEFT JOIN gg_v14_location l ON l.account_id=p.account_id WHERE p.account_id<>$2::uuid AND p.honor>=0`;"
  ],
  [
    "  if(board==='clan')rows=(await pool.query(`SELECT c.name,c.tag,SUM(r.points)::bigint AS value,count(*) AS members FROM gg_v15_clans c JOIN gg_v15_clan_members m ON m.clan_id=c.id JOIN gg_rank_profiles r ON r.account_id=m.account_id JOIN player_progress p ON p.account_id=m.account_id WHERE NOT r.admin AND p.honor>=0 GROUP BY c.id,c.name,c.tag ORDER BY value DESC,c.tag LIMIT 100`)).rows;\n  else{const value={rank:'r.points',xp:'p.experience',honor:'p.honor',war:`(SELECT COALESCE(SUM(CASE WHEN k.at>now()-interval '7 days' THEN 75 WHEN k.at>now()-interval '30 days' THEN 50 WHEN k.at>now()-interval '60 days' THEN 25 ELSE 12 END),0) FROM gg_rank_kills k WHERE k.attacker=p.account_id AND NOT k.ally)`}[board];rows=(await pool.query(`SELECT a.username AS name,COALESCE(l.company,1) AS company,r.rank,${value} AS value,p.account_id=$1 AS own ${base} ORDER BY value DESC,a.username,p.account_id LIMIT 100`,[id])).rows;}\n  const own=(await pool.query('SELECT CASE WHEN p.honor<0 AND NOT r.admin THEN 22 WHEN r.admin THEN 23 ELSE r.rank END AS rank,r.highest,CASE WHEN p.honor<0 OR r.admin THEN 0 ELSE r.points END AS points,r.calculated_at FROM gg_rank_profiles r JOIN player_progress p USING(account_id) WHERE r.account_id=$1',[id])).rows[0];",
    "  if(board==='clan')rows=(await pool.query(`SELECT c.name,c.tag,SUM(r.points)::bigint AS value,count(*) AS members FROM gg_v15_clans c JOIN gg_v15_clan_members m ON m.clan_id=c.id JOIN gg_rank_profiles r ON r.account_id=m.account_id JOIN player_progress p ON p.account_id=m.account_id WHERE p.account_id<>$1::uuid AND p.honor>=0 GROUP BY c.id,c.name,c.tag ORDER BY value DESC,c.tag LIMIT 100`,[ownerId])).rows;\n  else{const value={rank:'r.points',xp:'p.experience',honor:'p.honor',war:`(SELECT COALESCE(SUM(CASE WHEN k.at>now()-interval '7 days' THEN 75 WHEN k.at>now()-interval '30 days' THEN 50 WHEN k.at>now()-interval '60 days' THEN 25 ELSE 12 END),0) FROM gg_rank_kills k WHERE k.attacker=p.account_id AND NOT k.ally)`}[board];rows=(await pool.query(`SELECT a.username AS name,COALESCE(l.company,1) AS company,CASE WHEN r.rank BETWEEN 1 AND 21 THEN r.rank ELSE 1 END AS rank,${value} AS value,p.account_id=$1 AS own ${base} ORDER BY value DESC,a.username,p.account_id LIMIT 100`,[id,ownerId])).rows;}\n  const own=(await pool.query('SELECT CASE WHEN r.account_id=$2::uuid THEN 23 WHEN p.honor<0 THEN 22 WHEN r.rank BETWEEN 1 AND 21 THEN r.rank ELSE 1 END AS rank,r.highest,CASE WHEN p.honor<0 OR r.account_id=$2::uuid THEN 0 ELSE r.points END AS points,r.calculated_at FROM gg_rank_profiles r JOIN player_progress p USING(account_id) WHERE r.account_id=$1',[id,ownerId])).rows[0];"
  ],
  [
    " async function pilotSummary(ids){if(!ids.length)return [];return (await pool.query(`SELECT p.account_id,CASE WHEN r.admin THEN 23 WHEN p.honor<0 THEN 22 ELSE COALESCE(r.rank,1) END AS rank,COALESCE(r.points,0) AS points,p.uridium,",
    " async function pilotSummary(ids){if(!ids.length)return [];return (await pool.query(`SELECT p.account_id,CASE WHEN p.account_id=$2::uuid THEN 23 WHEN p.honor<0 THEN 22 WHEN r.rank BETWEEN 1 AND 21 THEN r.rank ELSE 1 END AS rank,COALESCE(r.points,0) AS points,p.uridium,"
  ],
  [
    " FROM player_progress p LEFT JOIN gg_rank_profiles r USING(account_id) WHERE p.account_id=ANY($1::uuid[])`,[ids])).rows;}",
    " FROM player_progress p LEFT JOIN gg_rank_profiles r USING(account_id) WHERE p.account_id=ANY($1::uuid[])`,[ids,ownerId])).rows;}"
  ],
  [
    "module.exports={rankPoints,warPoints,ranks,NAMES,createRankings,RANK_REFRESH_MS};",
    "module.exports={rankPoints,warPoints,ranks,NAMES,createRankings,RANK_REFRESH_MS,OWNER_ACCOUNT_ID};"
  ]
];
function substitute(source,before,after,label){
 if(source.includes(after))return source;
 if(source.split(before).length!==2)throw Error('Versión no compatible en '+label+'; instalación cancelada sin escribir.');
 return source.replace(before,after);
}
const files=[];
for(const mode of ['game','classic']){
 const base=path.resolve(root,mode);
 for(const relative of ['rankings-v123.js','public/gold-hud.js','public/index.html']){
  const file=path.join(base,relative);
  if(!fs.statSync(file).isFile()||!fs.realpathSync(file).startsWith(fs.realpathSync(base)+path.sep))throw Error('Ruta inesperada: '+file);
  const original=fs.readFileSync(file,'utf8'),windows=original.includes('\r\n');let updated=original.replaceAll('\r\n','\n');
  if(relative==='rankings-v123.js'){
   for(const [before,after] of rankChanges)updated=substitute(updated,before,after,file);
  }else if(relative.endsWith('.js')){
   updated=substitute(updated,"labels:typeof raw?.labels==='boolean'?raw.labels:!classic","labels:typeof raw?.labels==='boolean'?raw.labels:true",file);
  }else{
   const marker='gg-owner-labels=1';
   if(!updated.includes(marker)){
    const refs=updated.match(/gold-hud\.js(?:\?[^"'\s<>]*)?/g)||[];
    if(refs.length!==1)throw Error('Referencia HUD inesperada: '+file);
    updated=updated.replace(refs[0],refs[0]+(refs[0].includes('?')?'&amp;':'?')+marker);
   }
  }
  if(windows)updated=updated.replaceAll('\n','\r\n');
  files.push({mode,relative,file,original,updated,permissions:fs.statSync(file).mode});
 }
}
const stage=fs.mkdtempSync(path.join(os.tmpdir(),'gold-owner-labels-check-'));
try{
 for(const [i,f] of files.entries())if(f.relative.endsWith('.js')){
  const target=path.join(stage,i+'.js');fs.writeFileSync(target,f.updated);
  cp.execFileSync(process.execPath,['--check',target],{stdio:'inherit'});
 }
}finally{fs.rmSync(stage,{recursive:true,force:true});}
const pending=files.filter(f=>f.original!==f.updated);
console.log('Validación correcta: GAME y CLASSIC/PVP, '+pending.length+' archivos a modificar.');
if(!apply){console.log('Simulación: no se modificó ningún archivo. Para instalar, repetir con --apply.');process.exit(0);}
if(!pending.length){console.log('Actualización ya instalada.');process.exit(0);}
const backup=fs.mkdtempSync(path.join(root,'backup-owner-labels-'));
for(const f of pending){const dest=path.join(backup,f.mode,f.relative);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(f.file,dest);}
for(const f of pending)if(fs.readFileSync(f.file,'utf8')!==f.original)throw Error('El archivo cambió durante la validación: '+f.file);
const touched=[];
try{
 for(const f of pending){touched.push(f);fs.writeFileSync(f.file,f.updated,{mode:f.permissions});}
}catch(err){
 for(const f of touched)fs.copyFileSync(path.join(backup,f.mode,f.relative),f.file);
 throw err;
}
console.log('Instalación de archivos completada en ambos servidores. Respaldo: '+backup);
console.log('Pendiente: reiniciar los procesos de ambos juegos y verificar su salud.');
