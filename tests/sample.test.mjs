import { test } from "node:test";
import assert from "node:assert/strict";
import { demoResponse, sampleAsset } from "../lib/sample-provider.ts";
test("all sample content families are labeled and safely self-contained",()=>{
  for(const kind of ["snapshot","news","detail","directory","history","returns"]){
    const d=demoResponse(kind,kind==="directory"?"exchanges":"bitcoin",kind==="history"?"7D":"","2025-01-01","2025-01-12");
    assert.equal(d.sample,true);assert.match(d.source,/simulation/);
  }
  assert.equal(demoResponse("snapshot","","","","").mode,"Sample");
  assert.equal(demoResponse("returns","bitcoin","","2055-01-01","2055-01-12").entry,null);
  assert.equal(demoResponse("returns","bitcoin","","2025-01-01","2025-01-01").entry,demoResponse("returns","bitcoin","","2025-01-01","2025-01-01").exit);
  assert.equal(sampleAsset("btc-bitcoin").id,"bitcoin");
  assert.equal(sampleAsset("Qwsogvtv82FCd").id,"bitcoin");
});
