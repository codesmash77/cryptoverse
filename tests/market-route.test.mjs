import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isCoinDetailPath,quickParentPath} from '../lib/market-route.ts';
test('generic prerendered error routes keep the same neutral navigation on hydration',()=>{
 for(const p of ['/crypto','/crypto/','/crypto/bitcoin/extra','/account/subpath','/api/unknown','/cryptocurrencies','/_not-found']){
   assert.equal(isCoinDetailPath(p),false,p);
   assert.equal(quickParentPath(p),'/',p);
 }
 for(const p of ['/crypto/bitcoin','/crypto/unknown-synthetic-asset']){
   assert.equal(isCoinDetailPath(p),true,p);
   assert.equal(quickParentPath(p),'/cryptocurrencies',p);
 }
 assert.equal(quickParentPath('/'),null);
});
