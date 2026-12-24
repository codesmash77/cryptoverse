import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFeed,filterNews } from "../lib/news-model.ts";
import { parseTickers,parseHistory,parseGlobal,parseDetail,parsePairs,validISODate,dayPrice,toProviderId,freshness,safeHttps } from "../lib/provider-model.ts";

test("validates current provider data and preserves explicit alias/freshness",()=>{
 const result=parseTickers([{id:"btc-bitcoin",rank:1,name:"Bitcoin",symbol:"BTC",last_updated:"2026-12-01T09:00:00Z",circulating_supply:20,quotes:{USD:{price:10,market_cap:100,volume_24h:15}}},{id:"../../private",rank:1,name:"Bad",symbol:"X",quotes:{USD:{price:19}}},{id:"bbb-negative",rank:2,name:"No",symbol:"NO",quotes:{USD:{price:-1}}}]);
 assert.equal(result.length,1);assert.equal(result[0].providerId,"btc-bitcoin");assert.equal(result[0].circulatingSupply,20);
 assert.equal(toProviderId("Qwsogvtv82FCd"),"btc-bitcoin");assert.equal(toProviderId("../../global"),null);
 assert.equal(freshness(result[0].timestamp,Date.parse("2026-12-01T09:03:00Z")),"Live");
 assert.equal(freshness(null),"Delayed");
 assert.equal(parseGlobal({market_cap_usd:2,volume_24h_usd:1,bitcoin_dominance_percentage:50,cryptocurrencies_number:3,last_updated:6}).timestamp,6000);
 assert.equal(parseGlobal({market_cap_usd:-1}),null);
});
test("validates UTC dates and never finds or replaces missing observations",()=>{
 assert.equal(validISODate("2026-02-29"),false);
 assert.equal(validISODate("2024-02-29"),true);
 assert.equal(validISODate("2026-2-01"),false);
 const points=parseHistory([{timestamp:"2026-12-12T00:00:00Z",price:20},{timestamp:"2026-12-14T00:00:00Z",price:"24"},{timestamp:"2026-12-13T00:00:00Z",price:-1}]);
 assert.equal(dayPrice(points,"2026-12-12"),20);
 assert.equal(dayPrice(points,"2026-12-13"),null);
 assert.equal(dayPrice(points,"2026-12-14"),null);
});
test("publisher RSS extracts metadata, filters categories, drops unsafe or unrelated links",()=>{
 const url="https://publisher.example/story"; const date="<pubDate>Tue, 15 Dec 2026 12:00:00 GMT</pubDate>";
 const feed="<rss><channel><item><title><![CDATA[Bitcoin &amp; ETF headline]]></title><link>"+url+"</link>"+date+"<category>Bitcoin</category><description>Untrusted story text must not leave the server.</description></item><item><title>Wrong host</title><link>https://bad.example/story</link>"+date+"</item></channel></rss>";
 const rec=parseFeed(feed,"Public test publisher",["publisher.example"]);
 assert.equal(rec.length,1);assert.equal(rec[0].title,"Bitcoin & ETF headline");assert.equal(rec[0].link,url);
 assert.equal(filterNews(rec,"Ethereum","").length,0);assert.equal(filterNews(rec,"Bitcoin","ETF").length,1);
 assert.equal(parseFeed('<!DOCTYPE rss>'+feed,"Bad",["publisher.example"]).length,0);
 assert.equal(safeHttps("javascript:alert(1)"),null);
 assert.equal(parseDetail({id:"btc-bitcoin",description:"plain",links:{website:[url,"javascript:alert(1)"]}}).references.length,1);
 assert.equal(parsePairs([{pair:"BTC/USD",exchange_name:"Example",market_url:"javascript:alert(1)"}])[0].url,null);
});

import {utcDateMs,dayKey as safeDayKey,parseHistory as checkedHistory,parsePairs as checkedPairs,parseTickers as checkedTickers} from '../lib/provider-model.ts';
test('rejects out-of-range time, rollover dates and ambiguous timezone strings; exact UTC day stays valid',()=>{
 assert.equal(utcDateMs('2026-02-30'),null);assert.equal(utcDateMs('2026-12-12T12:00:00'),null);assert.equal(utcDateMs('2026-12-12T12:00:00Z'),Date.UTC(2026,11,12,12));assert.equal(safeDayKey(9e17),'');
 assert.deepEqual(checkedHistory([{timestamp:9e16,price:1},{timestamp:'2026-02-30',price:2},{timestamp:'2026-12-12',price:3}]),[{timestamp:Date.UTC(2026,11,12),price:3}]);
});
test('negative provider amount and nonpositive pair price remain unavailable, never zero or genuine negative quote',()=>{
 const pair=checkedPairs([{pair:'X/USD',exchange_name:'Fixture',quotes:{USD:{price:-.01,volume_24h:-1}}}])[0];assert.equal(pair.price,null);assert.equal(pair.volume,null);
 const row={id:'btc-bitcoin',name:'Bitcoin',symbol:'BTC',rank:1.5,quotes:{USD:{price:1}}};assert.equal(checkedTickers([row]).length,0);const a=checkedTickers([{...row,rank:1,circulating_supply:-7,total_supply:-1}])[0];assert.equal(a.circulatingSupply,null);assert.equal(a.totalSupply,null);
});
