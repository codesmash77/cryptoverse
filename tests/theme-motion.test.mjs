import test from 'node:test';import assert from 'node:assert/strict';import {runInNewContext}from 'node:vm';import {themeBoot}from '../lib/theme-bootstrap.ts';
function boot(reduced,preference,theme='light'){
 const dataset={},attributes={};const document={head:{childNodes:[]},documentElement:{dataset},querySelector:()=>({setAttribute:(k,v)=>attributes[k]=v})};
 runInNewContext(themeBoot,{document,localStorage:{getItem:k=>k==='cryptoverse-motion'?preference:theme},matchMedia:()=>({matches:reduced})});return {dataset,attributes};
}
test('prepaint device motion stays animated and light palette matches chrome',()=>{
 assert.equal(boot(false,null).dataset.cvMotion,'full');assert.equal(boot(true,null).dataset.cvMotion,'gentle');assert.equal(boot(true,'still').dataset.cvMotion,'gentle');assert.equal(boot(true,'full').dataset.cvMotion,'full');assert.equal(boot(false,null).attributes.content,'#d8f3e5');
});
