import test from 'node:test';
import assert from 'node:assert/strict';
import {readMarketQuery,snapshotEdgeCache} from '../lib/market-request.ts';
import {assets} from '../lib/market.ts';

test('accepts all legitimate request families and known legacy asset aliases',()=>{
  for(const query of ['', '?kind=snapshot','?kind=news','?kind=detail&asset=-l8Mn2pVlRs-p','?kind=directory&asset=exchanges',
    '?kind=history&asset=bitcoin&range=7D','?kind=history&asset=bitcoin&start=2026-12-10&end=2026-12-11',
    '?kind=returns&asset=bitcoin&start=2026-12-10&end=2026-12-11']) assert.ok(readMarketQuery(query),query);
});
test('rejects ambiguous or misspelled input and does not truncate dates',()=>{
  for(const query of ['?kind=historic','?kind=snapshot&asset=bitcoin','?kind=history&asset=bitcoin&range=7D&range=24H',
    '?kind=history&asset=bitcoin&range=7D&start=2026-12-01','?kind=returns&asset=bitcoin&start=2026-12-10',
    '?kind=returns&asset=bitcoin&start=2026-12-10&end=2026-12-11T00%3A00', '?kind=detail&asset=','?kind=detail&asset='+'x'.repeat(260)])
    assert.equal(readMarketQuery(query),null,query);
});
test('only complete and fresh public CoinLore snapshots enter shared CDN cache',()=>{
  const now=Date.now();
  const ok={source:'CoinLore',mode:'Live',stamp:now-1000,assets:Array.from({length:100},(_,i)=>({...assets[0],id:'asset'+i,providerId:String(i+1),rank:i+1})),global:{cap:1e12,volume:8e9,dominance:50,cryptocurrencies:1000,exchanges:20,marketPairs:2000,timestamp:now-1000}};
  assert.match(snapshotEdgeCache(true,'snapshot',ok,now),/max-age=45/);
  for(const [mode,kind,r] of [[false,'snapshot',ok],[true,'returns',ok],[true,'snapshot',{...ok,mode:'Delayed'}],
    [true,'snapshot',{...ok,global:null}],[true,'snapshot',{...ok,global:{}}],[true,'snapshot',{...ok,assets:Array(100).fill(null)}],[true,'snapshot',{...ok,sample:true}],[true,'snapshot',{...ok,assets:[]}],[true,'snapshot',{...ok,assets:ok.assets.slice(0,99)}],[true,'snapshot',{...ok,stamp:now+60000}],[true,'snapshot',{...ok,stamp:now-480000}]])
    assert.equal(snapshotEdgeCache(mode,kind,r,now),null);
});
