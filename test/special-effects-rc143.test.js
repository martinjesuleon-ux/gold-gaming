'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env={};vm.runInNewContext(fs.readFileSync(require.resolve('../public/quick-arsenal-v234.js'),'utf8'),env);
const {cooldown}=env.ggQuickArsenalRules;
const src=fs.readFileSync(require.resolve('../server.js'),'utf8');
const context={};const start=src.indexOf('function empBlocked('),end=src.indexOf('function canPvp(',start);vm.runInNewContext(src.slice(start,end),context);
test('EMP blocks only affected pilots and expires exactly at five seconds',()=>{const b={empLockUntil:6000,empBlockedIds:new Set(['enemy'])};assert.equal(context.empBlocked({id:'enemy'},b,1000),true);assert.equal(context.empBlocked({id:'enemy'},b,5999),true);assert.equal(context.empBlocked({id:'enemy'},b,6000),false);assert.equal(context.empBlocked({id:'ally'},b,1000),false);});
test('all special timers and ordinary mines are independent',()=>{const p={empReadyAt:36000,specialReady:{'ISH-01':61000,'SMB-01':62000},mineUntil:63000};assert.equal(cooldown('EMP',p,1000),35000);assert.equal(cooldown('ISH-01',p,1000),60000);assert.equal(cooldown('SMB-01',p,1000),61000);assert.equal(cooldown('ACM-01',p,1000),62000);assert.equal(cooldown('SMB-01',{specialReady:{'ISH-01':61000}},1000),0);assert.equal(cooldown('ISH-01',{specialReady:{'SMB-01':61000}},1000),0);});
test('xenomit resource shop offers 1000-unit packs and rejects invalid quantities',()=>{const {quoteResource}=require('../resource-shop-v176');assert.equal(quoteResource('xenomit',1).quantity,1000);assert.equal(quoteResource('xenomit',1).total,1000);assert.throws(()=>quoteResource('xenomit',101));});
