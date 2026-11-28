'use strict';
(function(root){
 function build(stats,meta){
  if(!stats||!Number.isFinite(stats.fps)||stats.fps<=0||!Number.isFinite(stats.p95)||stats.count<30)return null;
  const round=(n,d=1)=>Number(n.toFixed(d));
  const gpu=meta.gpu||{},requested=meta.theme!=='classic'&&meta.gpuRequested===true;
  return {version:'2.0.0-rc.89',motor:'Canvas 2D',proyectilesWebGL:{solicitado:requested,lotesIntentados:requested?gpu.attempts||0:0,lotesCorrectos:requested?gpu.successes||0:0,retornosCanvas:requested?gpu.fallbacks||0:0,msCPUEntregaPromedio:requested&&gpu.attempts?round(gpu.elapsedMs/gpu.attempts,2):null,deshabilitadoPorError:requested&&gpu.failed===true,periodo:'Desde el último reinicio del diagnóstico; no es tiempo GPU ni FPS'},presupuestoParticulas:Number.isFinite(meta.particleBudget)?meta.particleBudget:null,tema:meta.theme==='classic'?'Clásico':'GOLD',calidad:meta.quality,limiteFPS:meta.fpsLimit||0,ventanaSegundos:round(stats.count/stats.fps,2),intervalos:stats.count,fpsPromedio:round(stats.fps),p95Ms:round(stats.p95),fotogramasLentos:stats.slow,latenciaMs:Number.isFinite(meta.rtt)?meta.rtt:null,resolucion:{ancho:meta.w,alto:meta.h,dpr:meta.dpr},entidades:meta.entities};
 }
 const api={build};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ggPerformance251=api;
})(typeof globalThis!=='undefined'?globalThis:this);
