'use strict';
// Assign alternating phases to live player objects without retaining disconnected pilots.
function createSnapshotCadence(enabled=false){let next=0;const phases=new WeakMap();return {broadcast(tick){return enabled||tick%2===0;},due(viewer,tick){if(!enabled)return tick%2===0;let phase=phases.get(viewer);if(phase===undefined){phase=next++%2;phases.set(viewer,phase);}return tick%2===phase;}};}
module.exports={createSnapshotCadence};
