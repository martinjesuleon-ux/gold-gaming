'use strict';
// Read-only post-deployment probe. Does not join, authenticate, or mutate game state.
const {performance}=require('node:perf_hooks');
function target(value,allowLocal=false){
 const u=new URL(value);
 if(u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('Use a clean HTTPS origin without credentials or path');
 if(u.protocol!=='https:'&&!(allowLocal&&u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)))throw Error('HTTPS required (HTTP only for local test)');
 return u;
}
async function probe(value,{allowLocal=false,timeout=10000}={}){
 const origin=target(value,allowLocal),start=performance.now();
 const response=await fetch(new URL('/health',origin),{redirect:'error',signal:AbortSignal.timeout(timeout)});
 if(!response.ok)throw Error('Health HTTP '+response.status);
 const health=await response.json();
 if(health.ok!==true||health.database!==true||!Number.isSafeInteger(health.players)||health.players<0||typeof health.version!=='string')throw Error('Invalid health or database unavailable');
 const healthMs=Math.round(performance.now()-start),wsUrl=new URL('/socket.io/?EIO=4&transport=websocket',origin);
 wsUrl.protocol=origin.protocol==='https:'?'wss:':'ws:';
 const wsStarted=performance.now();
 const websocketMs=await new Promise((resolve,reject)=>{
  const ws=new WebSocket(wsUrl);let done=false,opened=false;
  const timer=setTimeout(()=>finish(Error('WebSocket handshake timed out')),timeout);
  function finish(error){if(done)return;done=true;clearTimeout(timer);try{ws.close();}catch{}if(error)reject(error);else resolve(Math.round(performance.now()-wsStarted));}
  ws.addEventListener('error',()=>finish(Error('WebSocket upgrade failed')));
  ws.addEventListener('close',()=>finish(Error('WebSocket closed before Socket.IO handshake')));
  ws.addEventListener('message',({data})=>{
   if(typeof data!=='string')return finish(Error('Unexpected binary handshake'));
   if(data==='2'){ws.send('3');return;}
   if(!opened&&data.startsWith('0')){try{const info=JSON.parse(data.slice(1));if(typeof info.sid!=='string'||!Number.isFinite(info.pingInterval))throw Error();opened=true;ws.send('40');}catch{finish(Error('Invalid Engine.IO handshake'));}return;}
   if(opened&&data.startsWith('40')){try{if(typeof JSON.parse(data.slice(2)).sid!=='string')throw Error();finish();}catch{finish(Error('Invalid Socket.IO handshake'));}return;}
   finish(Error('Unexpected Socket.IO response'));
  });
 });
 return {ok:true,origin:origin.origin,healthMs,websocketMs,version:health.version,players:health.players,database:true};
}
module.exports={probe,target};
if(require.main===module){probe(process.argv[2]||'').then(result=>console.log(JSON.stringify(result,null,2))).catch(error=>{console.error('VPS probe failed: '+error.message);process.exitCode=1;});}
