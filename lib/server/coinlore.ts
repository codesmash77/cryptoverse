import "server-only";
import { assets, type Asset } from "../market";
import { dayKey, dayPrice, freshness, validISODate, utcDateMs } from "../provider-model";
import { bounded } from "./provider";
import { demoResponse } from "../sample-provider";
const source="CoinLore";
const base="https://api.coinlore.net/api/v2/";
const rec=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const rows=(v:unknown)=>Array.isArray(v)?v.map(rec):Object.values(rec(v)).map(rec);
const txt=(v:unknown,n=80)=>typeof v==="string"?v.trim().slice(0,n):"";
const num=(v:unknown)=>typeof v==="string"&&/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(v)||typeof v==="number"?Number.isFinite(Number(v))?Number(v):null:null;
const amount=(v:unknown)=>{const n=num(v);return n!==null&&n>=0?n:null;};
const time=utcDateMs;
const positive=(v:unknown)=>{const n=num(v);return n!==null&&n>0?n:null;};
const count=(v:unknown)=>{const n=amount(v);return n!==null&&Number.isSafeInteger(n)?n:null;};
const cached=new Map<string,{until:number;value:Record<string,unknown>}>();
const calls=new Map<string,Promise<Record<string,unknown>>>();
let nextCall=0;
async function send(path:string, ttl:number){
  const stamp=Date.now(), delay=Math.max(0,nextCall-stamp);
  if(delay>5000)throw new Error("CoinLore request queue saturated");
  nextCall=stamp+delay+1050;
  if(delay)await new Promise(r=>setTimeout(r,delay));
  // Quotes are already coalesced in this process and cached at the public
  // edge. Do not stack Next Data Cache stale revalidation on recent snapshots.
  const latest=path==="tickers/?limit=100"||path==="global/";
  return rec(JSON.parse(await bounded(base+path,ttl,600000,"json",latest)));
}
function query(path:string,ttl=300){
  const saved=cached.get(path);if(saved&&saved.until>Date.now())return Promise.resolve(saved.value);
  const pending=calls.get(path);if(pending)return pending;
  const work=send(path,ttl).then(value=>{if(cached.size>=160)cached.delete(cached.keys().next().value!);cached.set(path,{until:Date.now()+ttl*1000,value});return value;}).finally(()=>calls.delete(path));calls.set(path,work);return work;
}
const assetSlug=(v:string)=>/^[a-z0-9][a-z0-9-]{0,74}$/.test(v)?v:null;
// CoinLore's published slugs differ from our stable legacy routes for these.
const canonicalAlias=(id:string,slug:string)=>id==="58"&&slug==="ripple"?"xrp":id==="2710"&&slug==="binance-coin"?"bnb":slug;
const externalSlug=(slug:string)=>slug==="xrp"?"ripple":slug==="bnb"?"binance-coin":slug;
const palette=["#ad93ff","#c4fb43","#66d8fb","#ffae59","#ff9cab","#8be5bc"];
function quote(row:Record<string,unknown>, stamp:number|null):Asset|null{
  const id=assetSlug(txt(row.nameid)), name=txt(row.name),symbol=txt(row.symbol,15),rank=num(row.rank),price=num(row.price_usd);
  const providerId=txt(row.id,12);
  if(!id||!name||!symbol||!/^\d{1,12}$/.test(providerId)||rank===null||!Number.isSafeInteger(rank)||rank<=0||price===null||price<=0)return null;
  const canonical=canonicalAlias(providerId,id), known=assets.find(a=>a.id===canonical);
  return {id:canonical, name, symbol, price, rank, providerId, timestamp:stamp,glyph:known?.glyph??symbol[0],color:known?.color??palette[rank%palette.length],category:known?.category??"Digital asset",description:known?.description??"",legacy:known?.legacy,cap:amount(row.market_cap_usd),volume:amount(row.volume_24h_usd),change:num(row.percent_change_24h),seven:num(row.percent_change_7d),circulatingSupply:amount(row.circulating_supply),totalSupply:amount(row.total_supply),maxSupply:amount(row.max_supply)};
}
async function assetList(){
  const body=await query("tickers/?limit=100",180);
  const stamp=time(rec(body.meta).synced_at);
  const usedIds=new Set<string>(), usedSlugs=new Set<string>();
  return rows(body.data).slice(0,100).map(x=>quote(x,stamp)).filter((x):x is Asset=>{
    if(!x||!x.providerId||usedIds.has(x.providerId)||usedSlugs.has(x.id))return false;
    usedIds.add(x.providerId);usedSlugs.add(x.id);return true;
  });
}
async function lookup(id:string){
  const legacy=assets.find(a=>a.legacy===id)?.id??id;
  const slug=assetSlug(legacy); if(!slug)return null;
  const catalog=await assetList();
  return catalog.find(a=>a.id===slug||a.providerId===slug||externalSlug(a.id)===slug)??null;
}
async function snapshot(){
  const [a,g,e]=await Promise.allSettled([assetList(),query("global/",300),query("exchanges/",1800)]);
  const equities=a.status==="fulfilled"?a.value:[];
  const raw=g.status==="fulfilled"?rec(g.value.data):{};
  const cap=num(raw.total_mcap), volume=num(raw.total_volume), dominance=num(raw.btc_d), cryptocurrencies=num(raw.coins_count);
  const global=cap!==null&&cap>0&&volume!==null&&volume>=0&&dominance!==null&&dominance>=0&&dominance<=100&&cryptocurrencies!==null&&Number.isSafeInteger(cryptocurrencies)&&cryptocurrencies>0?{cap,volume,dominance,cryptocurrencies,marketPairs:count(raw.active_markets),exchanges:e.status==="fulfilled"?count(rec(e.value.meta).total):null,timestamp:g.status==="fulfilled"?time(rec(g.value.meta).synced_at):null}:null;
  const stamp=equities[0]?.timestamp??null;
  return {assets:equities,global,stamp,mode:equities.length?freshness(stamp):"Unavailable",source};
}
const days:Record<string,number>={"7D":7,"30D":30,"90D":90,"1Y":365};
function points(value:unknown, daily:boolean){
  const data=new Map<number,number>();
  for(const p of rows(value).slice(0,365)){const t=time(p.time), price=num(daily?p.close:p.price);if(t!==null&&price!==null&&price>0)data.set(t,price);}
  return [...data].sort(([a],[b])=>a-b).map(([timestamp,price])=>({timestamp,price}));
}
const DAY=86400000;
async function history(id:string,range:string,start:string,end:string){
  const now=Date.now(),today=dayKey(now), oldest=dayKey(now-365*DAY);
  const empty=(issue:string)=>({points:[],issue,source});
  const intraday=range==="3H"||range==="24H";
  if(!range&&(!validISODate(start)||!validISODate(end)||start>end||end>today))return empty("Use valid UTC dates in order, without future dates.");
  if(!range&&(start<oldest||end===today))return empty("CoinLore provides up to 365 completed UTC days. Today's close is not available yet.");
  if(range&&!intraday&&!days[range])return empty("CoinLore provides up to one year of daily closes; this range is unavailable.");
  const asset=await lookup(id);if(!asset?.providerId||!/^\d{1,12}$/.test(asset.providerId))return empty("Asset unavailable in the CoinLore top-100 listings.");
  const idParam=asset.providerId;
  const result=await query(intraday?"coin/history/?id="+idParam+"&interval=30m&limit=48":"coin/ohlcv/?coin="+idParam+"&limit=365",intraday?300:3600);
  const all=points(result.data,!intraday);
  const filtered=intraday?all.filter(p=>range==="24H"||p.timestamp>=(all.at(-1)?.timestamp??0)-3*3600000):all.filter(p=>dayKey(p.timestamp)<today&&dayKey(p.timestamp)>=(range?dayKey(now-days[range]*DAY):start)&&(range||dayKey(p.timestamp)<=end));
  return {points:filtered,issue:filtered.length?null:"CoinLore has no observations for the selected UTC dates.",source};
}
export async function coinloreMarket(kind:string,id:string,range:string,start:string,end:string){
  if(kind==="snapshot")return snapshot();
  if(kind==="news")return demoResponse("news","","","","");
  if(kind==="history")return history(id,range,start,end);
  if(kind==="returns"){
    const h=await history(id,"",start,end);
    const entry=dayPrice(h.points,start),exit=dayPrice(h.points,end);
    return {entry,exit,issue:h.issue??(entry===null||exit===null?"A requested exact UTC close is unavailable.":null),source};
  }
  if(kind==="detail"){
    const asset=await lookup(id);
    if(!asset?.providerId||!/^\d{1,12}$/.test(asset.providerId))return {asset:null,detail:null,pairs:[],issue:"Asset unavailable in the CoinLore top-100 listings.",source};
    const reply=await query("coin/markets/?id="+asset.providerId,600).catch(()=>({data:[]} as Record<string,unknown>));
    const pairs=rows(reply.data).slice(0,50).map(x=>({pair:[txt(x.base,12),txt(x.quote,12)].filter(Boolean).join("/"),exchange:txt(x.name),price:positive(x.price_usd),volume:amount(x.volume_usd),category:"",url:null})).filter(x=>x.pair&&x.exchange);
    return {asset,detail:{description:asset.description,tags:[],references:[{label:"CoinLore market reference",url:"https://www.coinlore.com/coin/"+encodeURIComponent(externalSlug(asset.id))}],type:"",active:null},pairs,issue:null,source};
  }
  if(kind==="directory"){
    if(id!=="tags"&&id!=="exchanges")return {rows:[],count:0,issue:"CoinLore does not provide this directory. Switch to Sample mode locally for a labeled illustration.",source};
    const raw=await query(id==="tags"?"sectors/":"exchanges/",1800);
    const entries=rows(raw.data).slice(0,160).map((r,i)=>({name:txt(r.name),metric:id==="tags"?"Asset count":"24h volume (USD)",rank:i+1,value:id==="tags"?count(r.coins_count??r.coin_count??r.coins??r.count):amount(r.volume_usd??r.volume),detail:txt(r.type??r.slug)})).filter(r=>r.name);
    return {rows:entries,count:entries.length,issue:entries.length?null:"Provider records unavailable.",source};
  }
  return null;
}
