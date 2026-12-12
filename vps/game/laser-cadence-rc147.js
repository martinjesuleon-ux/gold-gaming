'use strict';
function laserInterval(p,catalog){return p.v13?(catalog.find(a=>a.id===p.ammo)?.intervalMs||1000):450;}
function canRunBackground(p,now,interval,margin=250){return !p.attack||now+margin<(p.lastShot||0)+interval;}
function preservePassiveAttack(p,explicit,loadout){return !explicit&&!!p.attack&&!!p.target&&Number(loadout?.lasers)>0;}
module.exports={laserInterval,canRunBackground,preservePassiveAttack};
