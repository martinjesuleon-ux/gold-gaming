'use strict';
const crypto=require('node:crypto');
const {promisify}=require('node:util');
const scrypt=promisify(crypto.scrypt);
const {Pool}=require('pg');const {onceAsync}=require('./stability-v160');const {createCalendar}=require('./event-calendar-v158');const {createUridiumEvent,multiply}=require('./uridium-event-v157');
const {createInventory}=require('./inventory-v13');const {createClans}=require('./clans-v15');const {createDaily}=require('./daily-v16');const {createMissions}=require('./missions-v16');const {createMinerals}=require('./minerals-v17');const {createUpgrades}=require('./upgrades-v18');const {createAssembly}=require('./assembly-v19');const {createFormations}=require('./formations-v19');const drones=require('./drones-v19');const {createPilot}=require('./pilot-v19');
const catalogV13=require('./data/catalog-v13.json');const {createBoosters}=require('./boosters-v112');const {createUBA}=require('./uba-v126');const invasion=require('./invasion-v134');const spaceball=require('./spaceball-v138');const hitac=require('./hitac-v141');const ice=require('./ice-v146');const {createIceRewards}=require('./ice-rewards-v148');const {createEventQueue}=require('./event-queue-v149');const {createLottery}=require('./hitac-lottery-v143');const {createHitacRewards}=require('./hitac-rewards-v145');const {createSpaceballRewards}=require('./spaceball-rewards-v140');const {createResults}=require('./invasion-results-v137');const {createAchievements}=require('./achievements-v125');const {createRankings}=require('./rankings-v123');const {createStations}=require('./stations-v113');const {createAuctions}=require('./auction-v114');
const {createPetProgression}=require('./pet-progression-v173');
const {petXpFromReward}=require('./pet-combat-rules-v173');
const referralLib=require('./referrals-v222');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const nameOK=s=>typeof s==='string'&&/^[\p{L}\p{N} _-]{2,18}$/u.test(s);
const emailOK=s=>typeof s==='string'&&s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const passOK=s=>typeof s==='string'&&s.length>=10&&s.length<=128;
const tokenFrom=headers=>{const m=(headers.cookie||'').match(/(?:^|;\s*)gg_session=([a-f0-9]{64})(?:;|$)/);return m?.[1]||null;};
async function hashPassword(password){const salt=crypto.randomBytes(16).toString('hex');const key=await scrypt(password,salt,64);return `scrypt:${salt}:${key.toString('hex')}`;}
async function verifyPassword(password,hash){const [kind,salt,key]=String(hash||'').split(':');const valid=kind==='scrypt'&&/^[a-f0-9]{32}$/.test(salt||'')&&/^[a-f0-9]{128}$/.test(key||'');const derived=await scrypt(password,valid?salt:'00000000000000000000000000000000',64);return valid&&crypto.timingSafeEqual(derived,Buffer.from(key,'hex'));}
function createAccounts(url){if(!url)throw new Error('Falta DATABASE_URL');const pool=new Pool({connectionString:url,max:5,connectionTimeoutMillis:10000,idleTimeoutMillis:30000,statement_timeout:10000});pool.on('error',err=>console.error('PostgreSQL:',err.code||'error'));
 
 // GG_LEGENDS_DATABASE_V13
 const legendsV13 = {
   async list(){
     const result = await pool.query(
       // GG_LEGENDS_OWNERS_V17
       `SELECT t.code,t.name,t.color,t.bonus_type,
               t.bonus_percent,t.owner_id,t.acquired_at,
               a.username AS owner_name,
               a.gold_number AS owner_gold
        FROM public.gg_gold_legends_v1 t
        LEFT JOIN public.accounts a ON a.id=t.owner_id
        ORDER BY t.code`
     );
     return result.rows;
   },
   async bonus(accountId){
     const result = await pool.query(
       'SELECT public.gg_legends_bonus_v1($1::uuid) AS bonus',
       [accountId]
     );
     return result.rows[0].bonus;
   },
   async grant(code,accountId){
     if(!['DOMINATOR','IMMORTAL','ETERNAL'].includes(code)){
       throw new Error('Titulo no valido');
     }
     const result = await pool.query(
       'SELECT public.gg_legends_grant_v1($1,$2::uuid) AS granted',
       [code,accountId]
     );
     return result.rows[0].granted;
   },
   async transfer(victim,killer,map){
     if(!victim || !killer || victim===killer || !map) return [];
     const result = await pool.query(
       'SELECT public.gg_legends_transfer_v1($1::uuid,$2::uuid,$3) AS code',
       [victim,killer,map]
     );
     return result.rows.map(row=>row.code);
   }
 };
 const petProgression=createPetProgression(pool),bank=require('./bank-v222').createBank(pool),respawn=require('./respawn-v222').createRespawn(pool),premiumAdmin=require('./premium-admin-v222').createPremiumAdmin(pool),referrals=referralLib.createReferrals(pool);
 const eventCalendar=createCalendar(pool);const uridiumEvent=createUridiumEvent(pool),gateSpecialEvent=createUridiumEvent(pool,'gate-special');const inventory=createInventory(pool,{uridiumFactor:uridiumEvent.factor,gateSpecialFactor:gateSpecialEvent.factor}),clans=createClans(pool),daily=createDaily(pool),missions=createMissions(pool),minerals=createMinerals(pool),upgrades=createUpgrades(pool),assembly=createAssembly(pool),formations=createFormations(pool),pilot=createPilot(pool),boosters=createBoosters(pool),stations=createStations(pool),auctions=createAuctions(pool),rankings=createRankings(pool),achievements=createAchievements(pool),uba=createUBA(pool),invasionResults=createResults(pool),spaceballRewards=createSpaceballRewards(pool),hitacLottery=createLottery(pool),hitacRewards=createHitacRewards(pool),iceRewards=createIceRewards(pool);const eventQueue=createEventQueue(pool,{ice:p=>iceRewards.settle(p.eventId,p.contributors),hitac:p=>hitacRewards.claim(p.accountId,p.unitId),invasion:p=>invasionResults.settle(p)});
 const attempts=new Map();let globalWindow=0,globalCount=0,activeAuth=0;
 function limit(handler){return async(req,res)=>{const now=Date.now();if(now-globalWindow>60000){globalWindow=now;globalCount=0;for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);}const name=typeof req.body?.username==='string'?req.body.username.trim().toLowerCase().slice(0,40):'',a=attempts.get(name)||{n:0,until:now+60000};if(a.until<now){a.n=0;a.until=now+60000;}if(globalCount>=60||a.n>=8||activeAuth>=4)return res.status(429).json({error:'Demasiados intentos; reintenta en un minuto.'});globalCount++;a.n++;attempts.set(name,a);activeAuth++;try{await handler(req,res);}finally{activeAuth--;}};}
 const cookie=(res,token)=>res.cookie('gg_session',token,{httpOnly:true,secure:process.env.NODE_ENV==='production'||!!process.env.RENDER,sameSite:'strict',path:'/',maxAge:7*86400000});
 async function session(client,id){const token=crypto.randomBytes(32).toString('hex');await client.query('INSERT INTO player_sessions(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval \'7 days\')',[digest(token),id]);return token;}
 const referralEnabled=()=>referralLib.referralConfig();
 function endpoints(app){
 const referralIP=req=>referralLib.ipFingerprint(process.env.GG_REFERRAL_TRUST_PROXY==='1'?req.ip:req.socket.remoteAddress,process.env.GG_REFERRAL_SECRET);
 const referralCookie={httpOnly:true,secure:process.env.NODE_ENV==='production'||!!process.env.RENDER,sameSite:'lax',path:'/'};
 const inviteAllowed=referralLib.createInviteLimiter();
 app.get('/invite/:id',async(req,res)=>{if(!referralEnabled()||!inviteAllowed(referralIP(req)))return res.redirect('/');try{const token=referralLib.signInvite(req.params.id,process.env.GG_REFERRAL_SECRET);if(token&&!referralLib.cookieInvite(req.headers,process.env.GG_REFERRAL_SECRET)){const pilot=(await pool.query('SELECT 1 FROM accounts WHERE id=$1',[req.params.id])).rows[0];if(pilot)res.cookie('gg_referral',token,{...referralCookie,maxAge:referralLib.TTL});}}catch(e){console.error('Referral invitation:',e.code||e.message);}res.redirect('/');});
 app.use('/api/v13',async(req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(req.method!=='GET'){
   if(!req.is('application/json'))return res.status(415).json({error:'JSON requerido'});
   try{if(new URL(req.get('Origin')||'invalid').host!==req.get('Host'))return res.status(403).json({error:'Origen inválido'});}catch{return res.status(403).json({error:'Origen inválido'});}
  }
  try{const a=await authenticate(req.headers);if(!a)return res.status(401).json({error:'Inicia sesión'});req.pilotV13=a;next();}catch{return res.status(503).json({error:'Servicio no disponible'});}
 });
 const routeV13=fn=>async(req,res)=>{try{res.json(await fn(req));}catch(e){res.status(e.status||(/^[0-9A-Z]{5}$/.test(e.code||'')?503:400)).json({error:e.status?e.message:'No se pudo completar la operación',...(e.retryAfterMs?{retryAfterMs:e.retryAfterMs}:{})});}};

 // GG_GOLD_SHOP_API_V5
 const goldShopV5=require('./gold-shop-v5');

 app.get('/api/v13/gold-shop',
  routeV13(req=>goldShopV5.status()));

 app.post('/api/v13/gold-shop/quote',
  routeV13(req=>goldShopV5.validate(
   req.body?.productId,
   req.body?.selectedCode
  )));

 // GG_GOLD_SHOP_HISTORY_V20
 const goldShopHistoryV20=require('./gold-shop-history-v20').createHistory(pool);
 app.get('/api/v13/gold-shop/history',routeV13(req=>goldShopHistoryV20.history(req.pilotV13)));


 // GG_GOLD_SHOP_PRODUCTION_V44
 const productionV44=require('./gold-shop-production-v55').createProduction(pool);

 app.get('/api/v13/gold-shop/production/config',
  routeV13(req=>productionV44.configuration(req.pilotV13)));

 app.post('/api/v13/gold-shop/production/prepare',
  routeV13(req=>productionV44.create(req.pilotV13,req.body)));

 app.get('/api/v13/gold-shop/production/orders/:id',
  routeV13(req=>productionV44.status(req.pilotV13,req.params.id)));


 // GG_GOLD_SHOP_ROUTES_V55

 app.post('/api/v13/gold-shop/production/orders',
  routeV13(req=>productionV44.persist(
   req.pilotV13,req.body
  )));

 app.get('/api/v13/gold-shop/production/history',
  routeV13(req=>productionV44.history(
   req.pilotV13
  )));

 // GG_GOLD_SHOP_ORDERS_V11
 const goldShopV11=require('./gold-shop-v11').createShop(pool);

 app.post('/api/v13/gold-shop/orders',
  routeV13(req=>goldShopV11.create(
   req.pilotV13,req.body
  )));

 app.get('/api/v13/gold-shop/orders/:id',
  routeV13(req=>goldShopV11.status(
   req.pilotV13,req.params.id
  )));

 app.get('/api/v13/gate-rankings',routeV13(async req=>{
  const gate=req.query.gate??'all';
  const gates=['alpha','beta','gamma','delta','epsilon','zeta','kappa','lambda','hades','kronos'];
  if(gate!=='all'&&!gates.includes(gate))throw Object.assign(Error('Puerta inválida'),{status:400});
  const {rows}=await pool.query(
   'SELECT a.username AS name,SUM(g.completions) AS total FROM gg_v14_gates g JOIN accounts a ON a.id=g.account_id WHERE g.completions>0 AND g.gate=ANY($1::text[]) GROUP BY a.id,a.username ORDER BY total DESC,lower(a.username),a.id LIMIT 100',
   [gate==='all'?gates:[gate]]);
  return {rows};
 }));
 app.get('/api/v13/rankings',routeV13(req=>rankings.status(req.pilotV13.id,req.query.board||'rank')));
 app.get('/api/v13/auction-cbs',routeV13(req=>auctions.status(req.pilotV13.id,req.query.board||'weekly-cbs')));
 app.get('/api/v13/stations',routeV13(req=>stations.status(req.pilotV13.id)));
 app.get('/api/v13/boosters',routeV13(req=>boosters.status(req.pilotV13.id)));
 app.post('/api/v13/hitac-lottery/draw',routeV13(req=>{if(process.env.GG_HITAC_ENABLED!=='1'||process.env.GG_HITAC_LOTTERY_ENABLED!=='1')throw Object.assign(Error('Lotería deshabilitada'),{status:403});return hitacLottery.draw(req.pilotV13.id,req.body?.requestId);}));
 app.get('/api/v13/hitac-lottery',routeV13(req=>hitacLottery.status(req.pilotV13.id)));
 app.get('/api/v13/ice',routeV13(()=>ice.preview()));
 app.get('/api/v13/hitac',routeV13(()=>hitac.preview()));
 app.get('/api/v13/spaceball',routeV13(()=>spaceball.preview()));
 app.get('/api/v13/invasion',routeV13(async req=>{const p=(await pool.query('SELECT level FROM player_progress WHERE account_id=$1',[req.pilotV13.id])).rows[0];return {...invasion.preview(p?.level),...await invasionResults.status(req.pilotV13.id)};}));
 app.get('/api/v13/uba',routeV13(req=>uba.status(req.pilotV13.id)));
 app.get('/api/v13/achievements',routeV13(req=>achievements.status(req.pilotV13.id)));
 
 app.post('/api/v13/achievements',routeV13(async req=>{
  const result=await achievements.select(
   req.pilotV13.id,
   req.body?.title
  );

  process.emit(
   'gg:title-selected-v1',
   req.pilotV13.id,
   result
  );

  return result;
 }));
 
 app.get('/api/v13/pilot',routeV13(req=>pilot.status(req.pilotV13.id)));
 app.post('/api/v13/pilot',routeV13(req=>pilot.action(req.pilotV13.id,req.body||{})));
 app.get('/api/v13/drones',routeV13(req=>drones.read(pool,req.pilotV13.id)));
 app.post('/api/v13/drones/design',routeV13(async req=>{const c=await pool.connect();try{await c.query('BEGIN');await c.query('SELECT account_id FROM player_progress WHERE account_id=$1 FOR UPDATE',[req.pilotV13.id]);const r=await drones.equipDesign(c,req.pilotV13.id,req.body?.droneId,req.body?.designId,req.body?.config);await c.query('COMMIT');return r;}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}}));
 app.get('/api/v13/formations',routeV13(req=>formations.status(req.pilotV13.id)));
 app.post('/api/v13/formations/buy',routeV13(req=>formations.buy(req.pilotV13.id,req.body?.code)));
 app.get('/api/v13/assembly',routeV13(req=>assembly.status(req.pilotV13.id)));
 app.post('/api/v13/assembly',routeV13(req=>assembly.craft(req.pilotV13.id,req.body||{})));
 app.post('/api/v13/assembly/collect',routeV13(req=>assembly.collect(req.pilotV13.id,req.body?.jobId)));
 app.post('/api/v13/assembly/upgrade',routeV13(req=>assembly.upgrade(req.pilotV13.id,req.body||{})));
 app.post('/api/v13/assembly/drone',routeV13(req=>assembly.drone(req.pilotV13.id,req.body||{})));
 app.get('/api/v13/upgrades',routeV13(req=>upgrades.status(req.pilotV13.id)));
 app.get('/api/v13/minerals',routeV13(req=>minerals.status(req.pilotV13.id)));
 app.post('/api/v13/minerals',routeV13(req=>minerals.action(req.pilotV13.id,req.body||{})));
 app.get('/api/v13/referrals',routeV13(async req=>{if(!referralEnabled())return {enabled:false};return {enabled:true,...await referrals.status(req.pilotV13.id)};}));
 app.post('/api/v13/referrals/claim',routeV13(async req=>{if(!referralEnabled())throw Object.assign(Error('Referidos no disponibles'),{status:409});if(req.body?.expectedAccountId!==req.pilotV13.id)throw Object.assign(Error('La cuenta cambió'),{status:409});await referrals.status(req.pilotV13.id);return referrals.claim(req.pilotV13.id);}));
 app.get('/api/v13/bank',routeV13(req=>bank.history(req.pilotV13.id)));
 app.post('/api/v13/bank/redeem',routeV13(req=>{if(req.body?.expectedAccountId!==req.pilotV13.id)throw Object.assign(Error('La cuenta cambió; vuelve a abrir el Banco'),{status:409});return bank.redeem(req.pilotV13.id,req.body);}));
 app.get('/api/v13/daily',routeV13(req=>daily.status(req.pilotV13.id)));
 app.post('/api/v13/daily',routeV13(req=>daily.claim(req.pilotV13.id)));
 app.get('/api/v13/missions',routeV13(req=>missions.view(req.pilotV13.id)));
 app.post('/api/v13/missions',routeV13(req=>missions.action(req.pilotV13.id,req.body||{})));
 app.get('/api/v13/clan',routeV13(req=>clans.view(req.pilotV13.id)));
 app.post('/api/v13/clan',routeV13(req=>clans.action(req.pilotV13.id,req.body||{})));
 app.get('/api/v13/gate-log',routeV13(req=>inventory.gateRewardLog(req.pilotV13.id)));
 app.get('/api/v13/gates',routeV13(req=>inventory.gateStatus(req.pilotV13.id)));
 app.post('/api/v13/gates/spin',routeV13(req=>inventory.gateSpin(req.pilotV13.id,req.body||{})));
 app.post('/api/v13/gates/build',routeV13(req=>inventory.gateBuild(req.pilotV13.id,req.body||{})));
 app.post('/api/v13/gates/life',routeV13(req=>inventory.gateLife(req.pilotV13.id,req.body||{})));
 app.get('/api/v13/catalog',routeV13(async()=>({...catalogV13,petGearLevels:require('./pet-gear-levels-v177').GEARS})));
 app.get('/api/v13/inventory',routeV13(async req=>({...await inventory.snapshot(req.pilotV13.id),accountId:req.pilotV13.id})));
 app.get('/api/v13/pet/progression',routeV13(req=>petProgression.status(req.pilotV13.id)));
 app.get('/api/v13/pet/equipment',routeV13(req=>petProgression.equipmentRead(req.pilotV13.id)));
 app.get('/api/v13/pet/vitals',routeV13(req=>petProgression.vitalsRead(req.pilotV13.id)));
 app.post('/api/v13/pet/repair',routeV13(req=>petProgression.repairPet(req.pilotV13.id,req.body)));
 app.post('/api/v13/pet/hull',routeV13(req=>petProgression.upgradeHull(req.pilotV13.id,req.body)));
 app.post('/api/v13/pet/equipment',routeV13(req=>petProgression.equipmentSave(req.pilotV13.id,req.body)));
 app.post('/api/v13/pet/slots',routeV13(req=>{if(process.env.GG_PET_PROGRESSION_ENABLED!=='1')throw Object.assign(Error('Progresión P.E.T. en pruebas'),{status:403});return petProgression.buySlot(req.pilotV13.id,req.body||{});}));
 app.post('/api/v13/flight/cloak-sale',routeV13(req=>inventory.sellCloak(req.pilotV13.id,req.body||{})));
 app.post('/api/v13/purchase',routeV13(req=>inventory.purchase(req.pilotV13.id,req.body||{})));
 app.post('/api/v13/equip',routeV13(req=>inventory.equip(req.pilotV13.id,req.body||{})));

 app.post('/api/v13/visual-mode',routeV13(async req=>{
  const mode=req.body?.preferredMode;
  if(!['gold','classic'].includes(mode))
   throw Object.assign(Error('Modo invalido'),{status:400});
  await pool.query(
   'UPDATE accounts SET preferred_mode=$1 WHERE id=$2',
   [mode,req.pilotV13.id]);
  return {ok:true,preferredMode:mode};
 }));
 app.post('/api/v13/config/activate',routeV13(req=>inventory.activateConfig(req.pilotV13.id,req.body?.active)));

 // GG_PVP_SSO_V1
 app.get('/api/auth/pvp-identity',async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{
   const a=await authenticate(req.headers);
   if(!a)return res.status(401).json({ok:false});
   const l=(await pool.query(
    'SELECT company FROM gg_v14_location WHERE account_id=$1',
    [a.id])).rows[0];
   res.json({ok:true,id:String(a.id),
    username:a.username,company:Number(l?.company)||1});
  }catch{
   res.status(503).json({ok:false});
  }
 });
 app.use('/api/auth',(req,res,next)=>{res.set('Cache-Control','no-store');if(req.method==='POST'){const origin=req.get('Origin');const host=req.get('Host');if(origin){try{if(new URL(origin).host!==host)return res.status(403).json({error:'Origen inválido'});}catch{return res.status(403).json({error:'Origen inválido'});}}if(!req.is('application/json'))return res.status(415).json({error:'JSON requerido'});}next();});
 app.post('/api/auth/register',limit(async(req,res)=>{const {username,email,password,company,preferredMode}=req.body||{};const mode=preferredMode==='classic'?'classic':'gold';if(![1,2,3].includes(company))return res.status(400).json({error:'Elige tu empresa: MMO, EIC o VRU.'});const name=typeof username==='string'?username.trim():'';if(!nameOK(name)||!emailOK(email)||!passOK(password))return res.status(400).json({error:'Usuario de 2–18 caracteres, correo válido y contraseña de 10–128 caracteres requeridos.'});let c;try{const hash=await hashPassword(password);c=await pool.connect();await c.query('BEGIN');const a=(await c.query('INSERT INTO accounts(username,email,password_hash,preferred_mode) VALUES($1,$2,$3,$4) RETURNING id,username',[name,email.trim().toLowerCase(),hash,mode])).rows[0];const ship=await inventory.initializePilot(c,a.id,company);if(referralEnabled())await referrals.register(c,a.id,referralLib.cookieInvite(req.headers,process.env.GG_REFERRAL_SECRET),referralIP(req));const token=await session(c,a.id);await c.query('COMMIT');cookie(res,token);res.clearCookie('gg_referral',referralCookie);res.json({ok:true,username:a.username,ship,preferredMode:mode});}catch(e){if(c)await c.query('ROLLBACK').catch(()=>{});res.status(e.code==='23505'?409:503).json({error:e.code==='23505'?'Usuario o correo ya registrado.':'Registro no disponible; reintenta.'});}finally{c?.release();}}));
 app.post('/api/auth/login',limit(async(req,res)=>{const {username,password}=req.body||{};if(typeof username!=='string'||!nameOK(username.trim())||!passOK(password))return res.status(400).json({error:'Datos de acceso inválidos.'});try{const a=(await pool.query('SELECT a.id,a.username,a.password_hash,a.preferred_mode,p.ship FROM accounts a JOIN player_progress p ON p.account_id=a.id WHERE lower(a.username)=lower($1)',[username.trim()])).rows[0];if(!await verifyPassword(password,a?.password_hash))return res.status(401).json({error:'Usuario o contraseña incorrectos.'});if(referralEnabled())await referrals.loginIP(a.id,referralIP(req));const c=await pool.connect();let token;
try{
 await c.query('BEGIN');
 await c.query('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[a.id]);
 await c.query('DELETE FROM player_sessions WHERE account_id=$1',[a.id]);
 token=await session(c,a.id);
 await c.query('COMMIT');
}catch(e){
 await c.query('ROLLBACK').catch(()=>{});
 throw e;
}finally{c.release();}cookie(res,token);res.json({ok:true,username:a.username,ship:a.ship,preferredMode:a.preferred_mode});}catch{res.status(503).json({error:'Acceso no disponible; reintenta.'});}}));
 app.post('/api/auth/logout',async(req,res)=>{try{const token=tokenFrom(req.headers);if(token)await pool.query('DELETE FROM player_sessions WHERE token_hash=$1',[digest(token)]);res.clearCookie('gg_session',{path:'/'}).json({ok:true});}catch{res.status(503).json({error:'No se pudo cerrar sesión; reintenta.'});}});
 }
 async function authenticate(headers){const token=tokenFrom(headers);if(!token)return null;return (await pool.query('SELECT a.id,a.username,a.gold_number,p.flight_selection,p.ship,p.credits,p.experience,p.level,p.honor,p.uridium FROM player_sessions s JOIN accounts a ON a.id=s.account_id JOIN player_progress p ON p.account_id=a.id WHERE s.token_hash=$1 AND s.expires_at>now()',[digest(token)])).rows[0]||null;}
 // Cada recompensa se confirma en PostgreSQL antes de mostrarse al jugador.
 async function reward(id,credits,xp,uridium=0,honor=0,dronePoints=0,petEligible=false){const c=await pool.connect();try{await c.query('BEGIN');const paidUridium=multiply(uridium,uridium>0&&(await uridiumEvent.factor(c))===2);const r=(await c.query('UPDATE player_progress SET credits=credits+$2,experience=experience+$3,uridium=uridium+$4,honor=honor+$5,level=CASE WHEN experience+$3<10000 THEN 1 ELSE 2+FLOOR(LOG(2,((experience+$3)::numeric/10000)))::int END,updated_at=now() WHERE account_id=$1 RETURNING credits,experience,level,uridium,honor',[id,credits,xp,paidUridium,honor])).rows[0];if(!r)throw Error('Cuenta sin progreso');r.rankChanged=await drones.award(c,id,dronePoints);const petXp=petXpFromReward(xp,petEligible===true,process.env.GG_PET_XP_PERCENT);if(petXp>0&&await petProgression.grantInTransaction(c,id,petXp))r.petXp=petXp;await c.query('COMMIT');r.payout={credits,xp,uridium:paidUridium,honor};return r;}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}}
 const ready=onceAsync(async()=>{const lock=await pool.connect();try{await lock.query('BEGIN');await lock.query("SET LOCAL lock_timeout='15s'");await lock.query("SET LOCAL idle_in_transaction_session_timeout='120s'");await lock.query('SELECT pg_advisory_xact_lock(71413,2)');
 await pool.query(`CREATE TABLE IF NOT EXISTS gg_rc131_cooldowns_game(
 account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 code text NOT NULL,
 ready_at bigint NOT NULL,
 PRIMARY KEY(account_id,code)
 )`);
 await pool.query('SELECT a.id,p.account_id,s.token_hash,i.item_code FROM accounts a LEFT JOIN player_progress p ON p.account_id=a.id LEFT JOIN player_sessions s ON s.account_id=a.id LEFT JOIN player_inventory i ON i.account_id=a.id LIMIT 0');await pool.query("ALTER TABLE player_progress ADD COLUMN IF NOT EXISTS flight_selection jsonb NOT NULL DEFAULT '{}'::jsonb");await eventCalendar.ready();await uridiumEvent.ready();await gateSpecialEvent.ready();await inventory.ready();await petProgression.ready();await drones.ready(pool);await clans.ready();await daily.ready();await bank.ready();await respawn.ready();await missions.ready();await minerals.ready();await upgrades.ready();await assembly.ready();await formations.ready();await pilot.ready();await boosters.ready();await premiumAdmin.ready();await referrals.ready();await stations.ready();await auctions.ready();await rankings.ready();await achievements.ready();await uba.ready();await invasionResults.ready();await spaceballRewards.ready();await pool.query('CREATE TABLE IF NOT EXISTS gg_live_events (id integer PRIMARY KEY CHECK (id=1), state jsonb NOT NULL)');await hitacLottery.ready();await hitacRewards.ready();await iceRewards.ready();await eventQueue.ready();const testKit=require('./pet-test-kit-v175');await testKit.ready(pool);if(await testKit.grant(pool))console.info('P.E.T. test kit provisioned');await lock.query("CREATE SEQUENCE IF NOT EXISTS gg_pilot_gold_seq MINVALUE 0 START WITH 0");
 await lock.query("ALTER TABLE accounts ADD COLUMN IF NOT EXISTS gold_number bigint DEFAULT nextval('gg_pilot_gold_seq')");
 await lock.query("CREATE UNIQUE INDEX IF NOT EXISTS accounts_gold_number_unique ON accounts(gold_number)");
await lock.query("ALTER TABLE accounts ADD COLUMN IF NOT EXISTS preferred_mode text NOT NULL DEFAULT 'gold'");
 await lock.query('COMMIT');}catch(e){await lock.query('ROLLBACK').catch(()=>{});throw e;}finally{lock.release();}});
 async function health(){await pool.query('SELECT 1');}
 async function progressRead(id){return (await pool.query('SELECT credits,experience,level,honor,uridium FROM player_progress WHERE account_id=$1',[id])).rows[0]||null;}
 return {endpoints,authenticate,reward,ready,health,legends:legendsV13,
 // GG_RC131_COOLDOWNS
 loadCooldowns131:async(id)=>{
  const r=await pool.query(
   'SELECT code,ready_at FROM gg_rc131_cooldowns_game WHERE account_id=$1 AND ready_at>$2',
   [id,Date.now()]
  );
  return Object.fromEntries(r.rows.map(x=>[x.code,Number(x.ready_at)]));
 },
 saveCooldown131:async(id,code,until)=>{
  await pool.query(
   `INSERT INTO gg_rc131_cooldowns_game(account_id,code,ready_at)
    VALUES($1,$2,$3)
    ON CONFLICT(account_id,code) DO UPDATE
    SET ready_at=GREATEST(gg_rc131_cooldowns_game.ready_at,EXCLUDED.ready_at)`,
   [id,code,Math.floor(until)]
  );
 },
 adminGrantUridium:async(id,amount)=>{const r=await pool.query('UPDATE player_progress SET uridium=uridium+$2,updated_at=now() WHERE account_id=$1 AND uridium<=9007199254740991-$2 RETURNING uridium',[id,amount]);if(!r.rows[0])throw Error('Saldo fuera de rango');return r.rows[0].uridium;},loadLiveEvents:async()=> (await pool.query('SELECT state FROM gg_live_events WHERE id=1')).rows[0]?.state,saveLiveEvents:state=>pool.query('INSERT INTO gg_live_events(id,state) VALUES(1,$1) ON CONFLICT(id) DO UPDATE SET state=EXCLUDED.state',[state]),findGoldPilot:async(number)=>(await pool.query(
 'SELECT a.id,a.username,a.gold_number,p.flight_selection->>\'displayName\' AS display_name FROM accounts a JOIN player_progress p ON p.account_id=a.id WHERE a.gold_number=$1',[number])).rows[0],
 readPilotIdentity:async(id)=>(await pool.query('SELECT email FROM accounts WHERE id=$1',[id])).rows[0],
 savePilotIdentity:(id,displayName,petName)=>pool.query("UPDATE player_progress SET flight_selection=flight_selection || jsonb_build_object('displayName',$2::text,'petName',$3::text) WHERE account_id=$1",[id,displayName,petName]),
 saveFlightSelection:(id,key,code)=>pool.query('UPDATE player_progress SET flight_selection=flight_selection || jsonb_build_object($2::text,$3::text) WHERE account_id=$1',[id,key,code]),grantChampion:inventory.grantChampion,progressRead,eventCalendar,bankAdmin:{list:bank.listCodes,create:bank.createCode,setEnabled:bank.setEnabled},premiumAdmin,referralSettleDue:()=>referralEnabled()?referrals.settleDue():Promise.resolve([]),respawnCharge:respawn.charge,respawnOptions:respawn.options,respawnRecovery:respawn.pending,respawnMarkDeath:respawn.markDeath,respawnDeathState:respawn.deathState,respawnAcknowledge:respawn.acknowledge,uridiumEventStatus:uridiumEvent.status,uridiumEventChange:uridiumEvent.change,gateSpecialEventStatus:gateSpecialEvent.status,gateSpecialEventChange:gateSpecialEvent.change,ubaSettle:uba.settle,ubaAuthorizeAmmo:uba.authorizeAmmo,invasionSettle:p=>eventQueue.deliver('invasion',p.id,p),eventDrain:eventQueue.drain,spaceballClaim:spaceballRewards.claim,hitacLotteryStatus:hitacLottery.adminStatus,hitacLotteryOpen:hitacLottery.open,hitacLotteryClose:hitacLottery.close,hitacCapsuleGrant:hitacLottery.grant,hitacReward:(accountId,unitId)=>eventQueue.deliver('hitac',unitId,{accountId,unitId}),iceSettle:(eventId,contributors)=>eventQueue.deliver('ice',eventId,{eventId,contributors}),iceBoxClaim:iceRewards.claim,achievementAdd:achievements.add,achievementRead:achievements.read,achievementReadMany:achievements.readMany,rankingRefresh:rankings.refresh,pilotSummary:rankings.pilotSummary,recordDeath:rankings.death,stationStatus:stations.status,stationBuild:stations.build,stationHit:stations.hit,stationEmergency:stations.emergency,stationDefense:stations.defenseSnapshot,stationLower:stations.lower,auctionBid:auctions.bid,auctionSettle:auctions.settle,boosterRead:boosters.read,boosterReadMany:boosters.readMany,boosterStatus:boosters.status,boosterAction:boosters.action,collectMinerals:minerals.collect,skylabDeliverDue:minerals.deliverDue,stationMineralSale:minerals.action,petTrade:minerals.petTrade,petTradeStatus:minerals.petTradeStatus,upgradeStatus:upgrades.status,assemblyStatus:assembly.status,formationStatus:formations.status,selectFormation:formations.select,activateTechnology:assembly.activate,chargeMineral:upgrades.charge,upgradedShot:upgrades.shot,consumeOrdnance:upgrades.ordnance,generatorRound:upgrades.generatorRound,clanMembership:clans.membership,clanTags:clans.tags,collectClanTaxes:clans.collectTaxes,dailyClaim:daily.claim,missionEvent:async(id,type,target,count=1)=>{await missions.event(id,type,target,count);if(['alien','box'].includes(type))await achievements.add(id,type,count);},combatLoadout:inventory.combatLoadout,useCpu:inventory.useCpu,consumeAmmo:inventory.consumeAmmo,petInterval:inventory.petInterval,petKamikaze:inventory.petKamikaze,petCooldowns:inventory.petCooldowns,petGuardShot:petProgression.authorizeGuardShot,petVitals:petProgression.vitalsRead,petDamage:petProgression.applyPetDamage,petRepairHullTick:petProgression.repairPetHullTick,petComboRepair:petProgression.authorizeComboRepair,petRegenerate:petProgression.regeneratePetShield,location:inventory.location,chooseCompany:inventory.chooseCompany,pvpReward:inventory.pvpReward,saveLocation:inventory.saveLocation,savePosition:inventory.savePosition,awardBox:inventory.awardBox,hadesEligibility:inventory.hadesEligibility,hadesStart:inventory.hadesStart,hadesKill:inventory.hadesKill,hadesAdvance:inventory.hadesAdvance,gateStatus:inventory.gateStatus,gateCheckpoint:inventory.gateCheckpoint,gateKill:inventory.gateKill,gateAdvance:inventory.gateAdvance,close:()=>pool.end()};
}
module.exports={createAccounts,hashPassword,verifyPassword};
