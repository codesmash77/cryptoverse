import { test } from "node:test";
import assert from "node:assert/strict";
import { assets, findAsset, ranges, returns, searchAssets, series, usd, moneyCompact, percent, priceDomain } from "../lib/market.ts";
test("asset lookup accepts canonical IDs, symbols and legacy identifiers", () => {
  assert.equal(findAsset("BTC")?.id,"bitcoin");
  assert.equal(findAsset("Qwsogvtv82FCd")?.id,"bitcoin");
  assert.equal(findAsset("unknown"),undefined);
  assert.deepEqual(searchAssets(" eThErEuM ").map(a=>a.symbol),["ETH"]);
  assert.equal(searchAssets("nothing_here").length,0);
});
test("series are deterministic, finite, positive and end at the quoted sample price", () => {
  for (const asset of assets) for (const range of ranges) {
    const p=series(asset,range);
    assert.deepEqual(p,series(asset,range));
    assert.equal(p.at(-1).price,asset.price);
    assert.ok(p.every((item,i)=>Number.isFinite(item.price)&&item.price>0&&(i===0||item.timestamp>p[i-1].timestamp)));
  }
});
test("returns calculator supports gains, losses, and invalid input", () => {
  assert.deepEqual(returns(2,100,150),{cost:200,value:300,delta:100,roi:50});
  assert.deepEqual(returns(2,100,0),{cost:200,value:0,delta:-200,roi:-100});
  assert.equal(returns(0,9,10),null);
  assert.equal(returns(1,0,10),null);
  assert.equal(returns(1,9,Infinity),null);
  assert.equal(returns(Number.MAX_VALUE,Number.MAX_VALUE,1),null);
});


test('positive micro prices, loss/profit and percent never display as zero; zero remains explicit',()=>{
 for(const v of [1.35e-8,1e-20,Number.MIN_VALUE,1e-6,0.00001]){assert.notEqual(usd(v),'$0.00');assert.notEqual(moneyCompact(v),'$0');assert.match(usd(v),/\$/);assert.match(usd(-v),/-/);}
 assert.equal(usd(1.35e-8),'$1.35e-8');assert.equal(usd(0),'$0.00');assert.equal(usd(NaN),'Unavailable');assert.notEqual(percent(.000001),'+0.00%');
 assert.equal(returns(1,Number.MIN_VALUE,0)?.roi,-100);assert.equal(returns(.1,Number.MIN_VALUE,Number.MIN_VALUE*2),null);
 const r=returns(1,1.35e-8,2.7e-8);assert.equal(r.roi,100);assert.notEqual(usd(r.delta),'$0.00');
});
test('tiny token chart domain remains positive and scaled to actual variation',()=>{
 const domain=priceDomain([1.35e-8,1.45e-8,1.40e-8]);assert(domain.min>=0&&domain.min<1.35e-8&&domain.max>1.45e-8&&domain.max-domain.min<1e-8);
 assert(priceDomain([Number.MIN_VALUE,Number.MIN_VALUE]).max>0);assert.equal(priceDomain([NaN]),null);
});
