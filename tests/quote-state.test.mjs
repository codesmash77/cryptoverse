import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_QUOTE_AGE_MS,observedFeedMode,preferSnapshot,snapshotCanDisplay,acceptSnapshot,nullableDesc,reportSum} from '../lib/quote-state.ts';
import {parseTickers} from '../lib/provider-model.ts';
import {assets} from '../lib/market.ts';
const mark=1797905102000;
const asset={...assets[0],rank:1,providerId:'1',timestamp:mark};
const quote=(intro={})=>({assets:[asset],global:null,source:'CoinLore',mode:'Live',stamp:mark,...intro});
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
 assert.equal(preferSnapshot(sample,quote(),mark),false);
 assert.equal(preferSnapshot(quote({assets:[]}),quote(),mark),false);
 assert.equal(preferSnapshot(quote({stamp:mark-1}),quote(),mark),false);
 assert.equal(preferSnapshot(quote({stamp:mark+1}),quote(),mark),true);
 assert.equal(preferSnapshot(quote({mode:'Delayed'}),null,mark),true);
 assert.equal(preferSnapshot(quote(),sample,mark),true);
});
test('zero is distinct from unreported provider values and partial totals are not synthesized',()=>{
 assert.equal(reportSum([{n:0},{n:7}],r=>r.n),7);
 assert.equal(reportSum([{n:null},{n:7}],r=>r.n),null);
 assert.equal(reportSum([],r=>r.n),null);
 assert.deepEqual([null,5,0,-2,null].sort(nullableDesc),[5,0,-2,null,null]);
 const [a]=parseTickers([{id:'btc-bitcoin',name:'Bitcoin',symbol:'BTC',rank:1,quotes:{USD:{price:12,market_cap:-1,percent_change_24h:0}}}]);
 assert.equal(a.cap,null);assert.equal(a.volume,null);assert.equal(a.change,0);assert.equal(a.seven,null);
});


test('malformed rows, duplicate identities, bad global shape and impossible future snapshots are not accepted',()=>{
 assert(snapshotCanDisplay(quote()));
 for(const patch of [{assets:[null]},{assets:[{...asset,price:0}]},{assets:[{...asset,price:NaN}]},{assets:[{...asset,volume:-1}]},{assets:[{...asset,rank:1.5}]},{assets:[{...asset,timestamp:9e16}]},{assets:[asset,asset]},{assets:[asset,{...asset,id:'other'}]},{global:{}},{stamp:9e16},{mode:'Live',stamp:null}]){
  const invalid=quote(patch);assert.equal(snapshotCanDisplay(invalid),false);assert.deepEqual(acceptSnapshot(invalid,quote(),mark),{value:quote(),stale:true});
 }
 assert.equal(preferSnapshot(quote({stamp:mark+31000}),quote(),mark),false);
});
test('one-shot shared bridge returns only prior accepted snapshot or explicit no-data on stale/malformed failure',()=>{
 const prior=quote();assert.deepEqual(acceptSnapshot(quote({stamp:mark-1}),prior,mark),{value:prior,stale:true});
 assert.deepEqual(acceptSnapshot(null,prior,mark),{value:prior,stale:true});
 assert.deepEqual(acceptSnapshot(quote({assets:[null]}),null,mark),{value:null,stale:true});
 const newer=quote({stamp:mark+1});assert.deepEqual(acceptSnapshot(newer,prior,mark),{value:newer,stale:false});
});
