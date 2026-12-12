'use strict';

const alien = (target,count) => ({type:'alien',target,count});
const gate = (target,count) => ({type:'gate',target,count});
const pilot = (target,count) => ({type:'pilot',target,count});

const mission = (id,name,title,conditions,u,x,r,xp,h,c,unlock=null) => ({
 id:'legendary-'+id,
 name,
 title,
 level:18,
 legendary:true,
 conditions,
 reward:{
  uridium:u,
  'UCB-100':x,
  'RSB-75':r,
  experience:xp,
  honor:h,
  credits:c
 },
 unlock
});

const MISSIONS = [
 mission(1,'El despertar de Cyborg','SUPREMACIA CYBORG',
 ['Streuner','Lordakia','Mordon','Saimon','Devolarium',
 'Sibelon','Sibelonit','Kristallin','Kristallon','Lordakium',
 'Boss Streuner','Boss Lordakia','Boss Mordon','Boss Saimon',
 'Boss Devolarium','Boss Sibelon','Boss Sibelonit',
 'Boss Kristallin','Boss Kristallon','Boss Lordakium']
 .map(n=>alien(n,100)),
 100000,100000,100000,1000000000,500000000,10000000000,'cyborg'),

 mission(2,'Evolucion oscura','EVOLUCION OSCURA',
 [alien('Devolarium',500),alien('Sibelon',500),
 alien('Kristallin',750),alien('Kristallon',250)],
 150000,100000,50000,500000000,100000000,2000000000,'cyborg-lava'),

 mission(3,'Dominio absoluto','DOMINIO ABSOLUTO',
 [alien('Boss Devolarium',300),alien('Boss Sibelon',300),
 alien('Boss Kristallin',200),alien('Boss Kristallon',150)],
 200000,150000,75000,750000000,150000000,3000000000,'cyborg-carbonite'),

 mission(4,'Poder infinito','PODER INFINITO',
 [alien('Uber Sibelonit',200),alien('Uber Kristallin',150),
 alien('Uber Kristallon',100)],
 250000,200000,100000,1000000000,200000000,4000000000,'cyborg-blaze'),

 mission(5,'Conquistador galactico','CONQUISTADOR GALACTICO',
 [gate('alpha',5),gate('beta',5),gate('gamma',5)],
 300000,250000,150000,1500000000,300000000,5000000000,'cyborg-black-gold'),

 mission(6,'La ultima evolucion','EVOLUCION SUPREMA',
 [alien('Kristallon',1000),alien('Boss Kristallon',500),
 alien('Uber Kristallon',250)],
 500000,300000,200000,2000000000,500000000,10000000000),

 mission(7,'Exterminador galactico','EXTERMINADOR',
 [alien('Devolarium',3000),alien('Sibelon',3000),
 alien('Kristallin',2500),alien('Kristallon',1500)],
 750000,500000,250000,2500000000,500000000,10000000000),

 mission(8,'Pesadilla de los Boss','PESADILLA GALACTICA',
 [alien('Boss Devolarium',600),alien('Boss Sibelon',600),
 alien('Boss Kristallin',500),alien('Boss Kristallon',300)],
 500000,300000,150000,1500000000,300000000,5000000000),

 mission(9,'Cazador de elite','DEPREDADOR SUPREMO',
 [alien('Uber Sibelonit',400),alien('Uber Kristallin',350),
 alien('Uber Kristallon',250)],
 600000,400000,200000,2000000000,400000000,7500000000),

 mission(10,'Guardian de la galaxia','GUARDIAN ETERNO',
 [gate('alpha',20),gate('beta',15),gate('gamma',15)],
 1000000,500000,300000,3000000000,750000000,15000000000),

 mission(11,'Leyenda de la guerra','DIOS DE LA GUERRA',
 [pilot('enemy-1',100),pilot('enemy-2',150)],
 500000,300000,200000,1000000000,250000000,5000000000),

 mission(12,'Imperio dorado','EMPERADOR GOLD',
 [alien('Kristallin',10000),alien('Kristallon',8000),
 alien('Boss Kristallin',4000),alien('Boss Kristallon',2000),
 alien('Uber Kristallon',1000)],
 2000000,1000000,500000,5000000000,1000000000,25000000000),

 mission(13,'Primera sangre','PRIMERA SANGRE',
 [pilot('*',50)],
 100000,100000,50000,100000000,25000000,500000000),

 mission(14,'Cazador de almas','CAZADOR DE ALMAS',
 [pilot('*',250)],
 300000,200000,100000,500000000,100000000,2000000000),

 mission(15,'Guerra de empresas','SENOR DE LA GUERRA',
 [pilot('enemy-1',250),pilot('enemy-2',250)],
 500000,300000,200000,1000000000,250000000,5000000000),

 mission(16,'Leyenda invencible','LEYENDA INVENCIBLE',
 [pilot('*',1000)],
 1000000,500000,300000,2000000000,500000000,10000000000),

 mission(17,'Rey del universo','REY DEL UNIVERSO',
 [pilot('*',2500)],
 2500000,1000000,750000,5000000000,1000000000,25000000000),

 mission(18,'Dominacion absoluta','DOMINACION ABSOLUTA',
 [pilot('*',5000)],
 5000000,2000000,1000000,10000000000,2500000000,50000000000)
];

const FOUNDER_TITLE = 'FUNDADOR GOLD GAMING';

module.exports = {MISSIONS,FOUNDER_TITLE};