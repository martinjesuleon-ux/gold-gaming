const fs=require('node:fs');
const file='data/catalog-v13.json',data=JSON.parse(fs.readFileSync(file,'utf8'));
for(const row of [{"id":"Adept","ship":"vengeance","price":100000,"currency":"uridium"},{"id":"Corsair","ship":"vengeance","price":100000,"currency":"uridium"}])if(!data.designs.some(d=>d.id===row.id))data.designs.push(row);
fs.writeFileSync(file+'.vengeance.tmp',JSON.stringify(data,null,2)+'\n',{mode:fs.statSync(file).mode});
fs.renameSync(file+'.vengeance.tmp',file);
