'use strict';
(function(root){const factory=function codecFactory(){
 const lists=new Set(['players','npcs','boxes','mines']),equal=(a,b)=>a===b||(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'&&JSON.stringify(a)===JSON.stringify(b));
 function patch(a,b){const set={},del=[];for(const k of Object.keys(b))if(!equal(a[k],b[k]))set[k]=b[k];for(const k of Object.keys(a))if(!Object.hasOwn(b,k))del.push(k);return [set,del];}
 function apply(a,[set,del]){const out={...a,...set};for(const k of del)delete out[k];return out;}
 function listPatch(a,b){const sameOrder=a.length===b.length&&a.every((row,i)=>row.id===b[i].id),updates=[];const old=sameOrder?null:new Map(a.map(row=>[row.id,row]));for(let i=0;i<b.length;i++){const row=b[i],prev=sameOrder?a[i]:old.get(row.id);if(!prev){updates.push([row.id,0,row]);continue;}const p=patch(prev,row);if(Object.keys(p[0]).length||p[1].length)updates.push([row.id,1,p]);}return [sameOrder?null:b.map(row=>row.id),updates];}
 function listApply(a,[order,updates]){const rows=new Map(a.map(row=>[row.id,row]));for(const [id,mode,value] of updates)rows.set(id,mode===0?value:apply(rows.get(id),value));return (order||a.map(row=>row.id)).map(id=>rows.get(id));}
 function makeDelta(a,b){const set={},del=[],rows={};for(const k of Object.keys(b)){if(lists.has(k)&&Array.isArray(a[k])&&Array.isArray(b[k])){const p=listPatch(a[k],b[k]);if(p[0]!==null||p[1].length)rows[k]=p;}else if(!equal(a[k],b[k]))set[k]=b[k];}for(const k of Object.keys(a))if(!Object.hasOwn(b,k))del.push(k);return [set,del,rows];}
 function applyDelta(a,[set,del,rows]){const out=apply(a,[set,del]);for(const k of Object.keys(rows))out[k]=listApply(a[k],rows[k]);return out;}
 function encoder(){let base=null,baseSeq=0,seq=0,zone=null;return {encode(snapshot,nextZone){const serialized=JSON.stringify(snapshot),state=JSON.parse(serialized);seq++;const full={v:80,s:seq,b:seq,f:state};if(!base||zone!==nextZone||seq-baseSeq>=10){base=state;baseSeq=seq;zone=nextZone;return full;}const delta={v:80,s:seq,b:baseSeq,d:makeDelta(base,state)};// The full frame embeds precisely the already serialized state. Avoid serializing it twice.
 const fullLength=JSON.stringify({v:80,s:seq,b:seq,f:null}).length-4+serialized.length;
 if(JSON.stringify(delta).length>=fullLength){base=state;baseSeq=seq;zone=nextZone;return full;}return delta;}};}
 function decoder(){let base=null,baseSeq=0,last=0;return {reset(){base=null;baseSeq=last=0;},decode(packet){if(packet?.v!==80)return packet;if(!Number.isSafeInteger(packet.s)||packet.s<=last)return null;if(packet.f&&packet.b===packet.s){base=packet.f;baseSeq=last=packet.s;return base;}if(!base||packet.b!==baseSeq||!Array.isArray(packet.d))return null;const out=applyDelta(base,packet.d);last=packet.s;return out;}};}
 return {encoder,decoder};
};const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ggNetwork280=api;})(typeof globalThis!=='undefined'?globalThis:this);
