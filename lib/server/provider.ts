import "server-only";
import { unstable_cache } from "next/cache";
import { dayKey, dayPrice, freshness, parseDetail, parseDirectory, parseGlobal, parseHistory, parsePairs, parseTickers, toProviderId, validISODate, type DirectoryRow } from "../provider-model";
import { parseFeed } from "../news-model";

class FeedError extends Error { constructor(public code:number){super("Provider unavailable");} }
const key=()=>process.env.COINPAPRIKA_API_KEY?.trim();
const paprika=()=>key()?"https://api-pro.coinpaprika.com/v1":"https://api.coinpaprika.com/v1";
const gecko=()=>process.env.COINGECKO_API_KEY?.trim()?"https://pro-api.coingecko.com/api/v3":"https://api.coingecko.com/api/v3";
function credentials(url:string):Record<string,string> {
  const h=new URL(url).hostname;
  if(h==="api-pro.coinpaprika.com"&&key())return {Authorization:key()!};
  if(h==="pro-api.coingecko.com"&&process.env.COINGECKO_API_KEY?.trim())return {"x-cg-pro-api-key":process.env.COINGECKO_API_KEY.trim()};
  return {};
}
export async function bounded(url:string,ttl:number,maxBytes:number,target:"json"|"xml"="json",bypassDataCache=false):Promise<string> {
  const report=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(6500),headers:{Accept:target==="json"?"application/json":"application/rss+xml, application/xml, text/xml",...credentials(url)},...(bypassDataCache||maxBytes>2_000_000?{cache:"no-store" as const}:{next:{revalidate:ttl}})});
  const discard=async(code:number)=>{await report.body?.cancel().catch(()=>{});throw new FeedError(code);};
  if(!report.ok)return discard(report.status);
  const format=report.headers.get("content-type")?.toLowerCase()??"";
  if(target==="json"&&!format.includes("json")||target==="xml"&&!format.includes("xml"))return discard(502);
  const estimate=Number(report.headers.get("content-length")??0);
  if(estimate>maxBytes||!report.body)return discard(502);
  const reader=report.body.getReader(), decoder=new TextDecoder();
  let count=0,text="";
  try{
    for(;;){
      const chunk=await reader.read();
      if(chunk.done)break;
      count+=chunk.value.byteLength;
      if(count>maxBytes){await reader.cancel();throw new FeedError(502);}
      text+=decoder.decode(chunk.value,{stream:true});
    }
  } finally {reader.releaseLock();}
  return text+decoder.decode();
}
async function json(url:string,ttl=240,bytes=1300000):Promise<unknown>{return JSON.parse(await bounded(url,ttl,bytes));}
const cp=(path:string,ttl?:number,limit?:number)=>json(paprika()+path,ttl,limit);
const cg=(path:string,ttl?:number,limit?:number)=>json(gecko()+path,ttl,limit);
const read=<T,K extends PropertyKey>(v:T,k:K):unknown=>v!=null&&typeof v==="object"?(v as Record<PropertyKey,unknown>)[k]:null;
const number=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&v>=0?v:null;

// The free tickers payload can exceed Next's individual Data Cache limit.
const tickerSnapshot=unstable_cache(async()=>parseTickers(await cp("/tickers",240,2800000)),["cryptoverse-filtered-tickers-v2"],{revalidate:240});
export async function marketSnapshot(){
  const [rawTicks,rawGlobal,rawEx,rawCg]=await Promise.allSettled([tickerSnapshot(),cp("/global",240,25000),cp("/exchanges",1800,1300000),cg("/global",600,25000)]);
  const assets=rawTicks.status==="fulfilled"?rawTicks.value:[];
  const global=rawGlobal.status==="fulfilled"?parseGlobal(rawGlobal.value):null;
  if(global){
    if(rawEx.status==="fulfilled")global.exchanges=parseDirectory(rawEx.value,"exchanges").length;
    if(rawCg.status==="fulfilled")global.marketPairs=number(read(read(rawCg.value,"data"),"markets"));
  }
  const times=assets.slice(0,10).map(a=>a.timestamp??0);
  const stamp=Math.max(global?.timestamp??0,...times)||null;
  return {assets,global,stamp,mode:assets.length||global?freshness(stamp):"Unavailable",source:"CoinPaprika"} as const;
}
export async function historicalAsset(id:string,start:string,end:string,interval="1d"){
  if(!toProviderId(id)||!validISODate(start)||!validISODate(end)||start>end||end>dayKey(Date.now())||!["1d","1h","15m"].includes(interval))return {points:[],issue:"Invalid asset, date range, or interval."};
  const days=(Date.parse(end)-Date.parse(start))/86400000;
  if(days>1830)return {points:[],issue:"Historical requests are limited to five years."};
  const pid=toProviderId(id)!;
  // Provider end is exclusive. Move it one UTC day so the user's end date is inclusive.
  const exclusive=dayKey(Date.parse(end)+86400000);
  const params=new URLSearchParams({start,end:exclusive,interval,quote:"usd"});
  try {
    const result=await cp("/tickers/"+pid+"/historical?"+params,900,430000);
    const points=parseHistory(result).filter(p=>dayKey(p.timestamp)>=start&&dayKey(p.timestamp)<=end);
    return {points,issue:points.length?null:"The provider has no observations for these dates.",source:"CoinPaprika"};
  } catch(e) {
    return {points:[],issue:e instanceof FeedError&&(e.code===402||e.code===403)?"This historical range or interval requires a provider plan with access. Try a shorter daily range.":"Historical data is temporarily unavailable."};
  }
}
const geckoIds:Record<string,string>={bitcoin:"bitcoin",ethereum:"ethereum",tether:"tether",xrp:"ripple",bnb:"binancecoin",solana:"solana","usd-coin":"usd-coin",dogecoin:"dogecoin",cardano:"cardano",avalanche:"avalanche-2",chainlink:"chainlink",litecoin:"litecoin"};
const windows:Record<string,number>={"3H":.125,"24H":1,"7D":7,"30D":30,"90D":90,"1Y":365,"3Y":1095,"5Y":1825};
export async function rangeHistory(id:string,range:string){
  const days=windows[range];
  if(!days||!toProviderId(id))return {points:[],issue:"Invalid chart range."};
  if(days<=1&&geckoIds[id]){
    try{
      const raw=await cg("/coins/"+geckoIds[id]+"/market_chart?vs_currency=usd&days=1",180,170000);
      const rawPrices=read(raw,"prices");
      const pts=(Array.isArray(rawPrices)?rawPrices:[]).filter(Array.isArray).map(p=>({timestamp:number(p[0])??0,price:number(p[1])??0})).filter(p=>p.price>0&&p.timestamp>0);
      const end=pts.at(-1)?.timestamp??0;
      const points=pts.filter(p=>p.timestamp>=end-days*86400000);
      if(points.length>1)return {points,issue:null,source:"CoinGecko"};
    }catch{/* fall through to CoinPaprika */}
  }
  const stamp=Date.now();
  const effective=days===365&&!key()?364:Math.min(days,1825);
  const start=dayKey(stamp-effective*86400000);
  return historicalAsset(id,start,dayKey(stamp),days<=1?"1h":"1d");
}
export async function returnsByDate(id:string,buy:string,sell:string){
  if(!validISODate(buy)||!validISODate(sell)||buy>sell||sell>dayKey(Date.now()))return {issue:"Use valid UTC dates, with entry on or before exit and no future dates.",entry:null,exit:null};
  const [entryDay,exitDay]=await Promise.all([historicalAsset(id,buy,buy),buy===sell?Promise.resolve(null):historicalAsset(id,sell,sell)]);
  const entry=dayPrice(entryDay.points,buy),exit=dayPrice((exitDay??entryDay).points,sell);
  return {entry,exit,issue:entry===null?entryDay.issue??"There is no observation for the entry date.":exit===null?exitDay?.issue??"There is no observation for the exit date.":null,source:"CoinPaprika"};
}
export async function verifyAsset(id:string){
  const pid=toProviderId(id);if(!pid)return "missing";
  try {const value=await cp("/tickers/"+pid,240,28000);return parseTickers([value]).length?"found":"unavailable";}
  catch(e){return e instanceof FeedError&&e.code===404?"missing":"unavailable";}
}
export async function assetDetail(id:string){
  const pid=toProviderId(id);if(!pid)return {asset:null,detail:null,pairs:[],issue:"Invalid asset identifier."};
  const [ticker,detail,markets]=await Promise.allSettled([cp("/tickers/"+pid,240,28000),cp("/coins/"+pid,7200,75000),cp("/coins/"+pid+"/markets?quotes=USD",600,1700000)]);
  const asset=ticker.status==="fulfilled"?parseTickers([ticker.value])[0]??null:null;
  return {asset,detail:detail.status==="fulfilled"?parseDetail(detail.value):null,pairs:markets.status==="fulfilled"?parsePairs(markets.value):[],issue:asset?null:"Market data for this asset is not available."};
}
export const directoryTypes=["tags","exchanges","platforms","indexes"] as const;
export type DirectoryType=typeof directoryTypes[number];
export async function directory(type:DirectoryType){
  const values:Record<DirectoryType,string>={tags:"/tags",exchanges:"/exchanges",platforms:"/asset_platforms",indexes:"/indexes?per_page=100&page=1"};
  try{
    const primary=type==="tags"||type==="exchanges";
    const row=await (primary?cp:cg)(values[type],900,1300000);
    const parsed=parseDirectory(row,type);
    const sorted=type==="exchanges"?parsed.sort((a,b)=>(a.rank||999999)-(b.rank||999999)):type==="tags"?parsed.sort((a,b)=>(b.value??0)-(a.value??0)):parsed;
    return {rows:sorted.slice(0,160),issue:null,source:primary?"CoinPaprika":"CoinGecko",count:parsed.length};
  }catch{return {rows:[] as DirectoryRow[],issue:"This directory is temporarily unavailable.",count:0};}
}
const feeds=[
  {source:"CoinDesk",url:"https://www.coindesk.com/arc/outboundfeeds/rss",hosts:["www.coindesk.com","coindesk.com"]},
  {source:"Cointelegraph",url:"https://cointelegraph.com/rss",hosts:["cointelegraph.com","www.cointelegraph.com"]},
];
export async function marketNews(){
  const results=await Promise.allSettled(feeds.map(async s=>{const payload=await bounded(s.url,900,160000,"xml");return {source:s.source,items:parseFeed(payload,s.source,s.hosts)};}));
  const items=results.flatMap(r=>r.status==="fulfilled"?r.value.items:[]);
  const seen=new Set<string>();
  return {items:items.sort((a,b)=>b.published.localeCompare(a.published)).filter(i=>{if(seen.has(i.link))return false;seen.add(i.link);return true;}).slice(0,36),sources:results.flatMap(r=>r.status==="fulfilled"&&r.value.items.length?[r.value.source]:[])};
}
