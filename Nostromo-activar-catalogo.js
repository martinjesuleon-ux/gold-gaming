const fs=require('node:fs');
const file='data/catalog-v13.json',data=JSON.parse(fs.readFileSync(file,'utf8')),row={"id":"nostromo-20","name":"Nostromo 2.0","hp":220000,"speed":340,"lasers":1,"generators":10,"extras":3,"cargo":700,"price":195000,"currency":"credits","shipLaserDamageMultiplier":15};
if(!data.ships.some(x=>x.id===row.id))data.ships.push(row);
fs.writeFileSync(file+'.nostromo.tmp',JSON.stringify(data,null,2)+'\n',{mode:fs.statSync(file).mode});
fs.renameSync(file+'.nostromo.tmp',file);
