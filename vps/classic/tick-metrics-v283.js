'use strict';
// Bounded monotonic timing; percentile sorting is done only when diagnostics are requested.
function createTickMetrics(capacity=1200){
 const size=Math.max(20,Math.min(6000,Math.floor(capacity)||1200)),intervals=new Float64Array(size),work=new Float64Array(size),snapshots=new Float64Array(size);let count=0,index=0,last=null;
 function record(start,end,snapshotStart){
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)return;
  const interval=last===null?null:start-last;last=start;
  if(interval===null||interval<=0)return;
  intervals[index]=interval;work[index]=end-start;snapshots[index]=Number.isFinite(snapshotStart)&&snapshotStart>=start&&snapshotStart<=end?end-snapshotStart:0;index=(index+1)%size;count=Math.min(count+1,size);
 }
 function stats(){
  if(!count)return {samples:0,targetIntervalMs:50};
  function summarize(array){const a=Array.from(array.subarray(0,count)).sort((a,b)=>a-b),r=n=>Math.round(n*100)/100;return {mean:r(a.reduce((s,v)=>s+v,0)/count),p95:r(a[Math.ceil(count*.95)-1]),max:r(a[count-1])};}
  return {samples:count,targetIntervalMs:50,intervalMs:summarize(intervals),workMs:summarize(work),snapshotMs:summarize(snapshots),intervalsOver75Ms:Array.from(intervals.subarray(0,count)).filter(v=>v>75).length,workOver50Ms:Array.from(work.subarray(0,count)).filter(v=>v>50).length};
 }
 return {record,stats};
}
module.exports={createTickMetrics};
