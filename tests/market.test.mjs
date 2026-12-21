import { test } from "node:test";
import assert from "node:assert/strict";
import { assets, findAsset, ranges, returns, searchAssets, series } from "../lib/market.ts";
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
