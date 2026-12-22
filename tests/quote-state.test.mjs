import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_QUOTE_AGE_MS,observedFeedMode,preferSnapshot,nullableDesc,reportSum} from '../lib/quote-state.ts';
import {parseTickers} from '../lib/provider-model.ts';
const mark=1797905102000;
const quote=(intro={})=>({assets:[{id:'bitcoin'}],source:'CoinLore',mode:'Live',stamp:mark,...intro});
test('provider timestamps age out while a tab remains open and future skew never looks live',()=>{
 assert.equal(observedFeedMode(mark,mark),'Live');
 assert.equal(observedFeedMode(mark,mark+MAX_QUOTE_AGE_MS-1),'Live');
 assert.equal(observedFeedMode(mark,mark+MAX_QUOTE_AGE_MS),'Delayed');
 assert.equal(observedFeedMode(mark,mark-31_000),'Delayed');
 assert.equal(observedFeedMode(mark,mark,false),'Delayed');
 assert.equal(observedFeedMode(null,mark),'Delayed');
});
test('provider data is not overwritten by simulation, empty responses or older same-source quotes',()=>{
 const sample={...quote(),stamp:null,source:'CryptoVerse simulation',sample:true,mode:'Sample'};
 assert.equal(preferSnapshot(sample,quote()),false);
 assert.equal(preferSnapshot(quote({assets:[]}),quote()),false);
 assert.equal(preferSnapshot(quote({stamp:mark-1}),quote()),false);
 assert.equal(preferSnapshot(quote({stamp:mark+1}),quote()),true);
 assert.equal(preferSnapshot(quote({mode:'Delayed'}),null),true);
 assert.equal(preferSnapshot(quote(),sample),true);
});
test('zero is distinct from unreported provider values and partial totals are not synthesized',()=>{
 assert.equal(reportSum([{n:0},{n:7}],r=>r.n),7);
 assert.equal(reportSum([{n:null},{n:7}],r=>r.n),null);
 assert.equal(reportSum([],r=>r.n),null);
 assert.deepEqual([null,5,0,-2,null].sort(nullableDesc),[5,0,-2,null,null]);
 const [a]=parseTickers([{id:'btc-bitcoin',name:'Bitcoin',symbol:'BTC',rank:1,quotes:{USD:{price:12,market_cap:-1,percent_change_24h:0}}}]);
 assert.equal(a.cap,null);assert.equal(a.volume,null);assert.equal(a.change,0);assert.equal(a.seven,null);
});
