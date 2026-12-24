import { observedFeedMode, validMarketTimestamp } from "./quote-state.ts";
import { assets, type Asset, type Point } from "./market.ts";

type RecordValue = Record<string, unknown>;
const asRecord=(x:unknown):RecordValue=>x!==null&&typeof x==="object"&&!Array.isArray(x)?x as RecordValue:{};
const field=(x:unknown,k:string)=>asRecord(x)[k];
const finite=(v:unknown):number|null=>typeof v==="number"&&Number.isFinite(v)?v:null;
const positive=(v:unknown)=>{const n=finite(v);return n!==null&&n>0?n:null;};
const count=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0?v:null;
const rankValue=(v:unknown)=>{const n=count(v);return n!==null&&n>0?n:null;};
const amount=(v:unknown)=>{const n=finite(v);return n!==null&&n>=0?n:null;};
const text=(v:unknown,max=120)=>typeof v==="string"?v.trim().slice(0,max):"";
const list=(v:unknown)=>Array.isArray(v)?v:[];
export function utcDateMs(v:unknown){
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(v))return null;
 if(v.length>10&&Number(v.slice(11,13))>23)return null;
 const date=v.slice(0,10),midnight=Date.parse(date+"T00:00:00Z");
 if(!validMarketTimestamp(midnight)||new Date(midnight).toISOString().slice(0,10)!==date)return null;
 const value=Date.parse(v.length===10?date+"T00:00:00Z":v);return validMarketTimestamp(value)?value:null;
}
const dateMs=(v:unknown)=>{const t=typeof v==="number"?v*1000:utcDateMs(v);return validMarketTimestamp(t)?t:NaN;};
export function validProviderId(id:string){return /^[a-z0-9][a-z0-9-]{1,75}$/.test(id);}
export function safeHttps(v:unknown){if(typeof v!=="string"||v.length>480)return null;try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}}
export const providerIds: Record<string,string>={"bitcoin":"btc-bitcoin","ethereum":"eth-ethereum","tether":"usdt-tether","xrp":"xrp-xrp","bnb":"bnb-binance-coin","solana":"sol-solana","usd-coin":"usdc-usd-coin","dogecoin":"doge-dogecoin","cardano":"ada-cardano","avalanche":"avax-avalanche","chainlink":"link-chainlink","litecoin":"ltc-litecoin"};
const reverse=new Map(Object.entries(providerIds).map(([slug,id])=>[id,slug]));
const legacyIds:Record<string,string>={"Qwsogvtv82FCd":"btc-bitcoin","razxDUgYGNAdQ":"eth-ethereum","HIVsRcGKkPFtW":"usdt-tether","-l8Mn2pVlRs-p":"xrp-xrp","WcwrkfNI4FUAe":"bnb-binance-coin","zNZHO_Sjf":"sol-solana","aKzUVe4Hh_CON":"usdc-usd-coin"};
export function toProviderId(id:string){return legacyIds[id]??providerIds[id.toLowerCase()]??(validProviderId(id)?id:null);}
export function parseTickers(json:unknown):Asset[] {
  const byId=new Map<string,Asset>();
  for(const row of list(json).slice(0,500)){
    const pid=text(field(row,"id"));const name=text(field(row,"name")),symbol=text(field(row,"symbol"),15);
    const q=field(field(row,"quotes"),"USD");const price=finite(field(q,"price"));const rank=rankValue(field(row,"rank"));
    if(!validProviderId(pid)||!name||!symbol||price===null||price<=0||rank===null)continue;
    const sample=assets.find(a=>a.id===reverse.get(pid));
    const palette=["#ad93ff","#c4fb43","#66d8fb","#ffae59","#ff9cab","#8be5bc"];
    byId.set(pid,{
      id:sample?.id??pid,providerId:pid, name,symbol,
      glyph:sample?.glyph??symbol[0],color:sample?.color??palette[rank%palette.length],
      category:sample?.category??"Digital asset", description:sample?.description??"",
      legacy:sample?.legacy, price, rank,
      seven:finite(field(q,"percent_change_7d")),change:finite(field(q,"percent_change_24h")),cap:amount(field(q,"market_cap")),volume:amount(field(q,"volume_24h")),
      circulatingSupply:amount(field(row,"circulating_supply")), totalSupply:amount(field(row,"total_supply")), maxSupply:amount(field(row,"max_supply")), ath:positive(field(q,"ath_price")),
      timestamp:Number.isFinite(dateMs(field(row,"last_updated")))?dateMs(field(row,"last_updated")):null
    });
  }
  return [...byId.values()].sort((a,b)=>(a.rank??0)-(b.rank??0)).slice(0,250);
}

export type GlobalMetrics={cap:number;volume:number;dominance:number;cryptocurrencies:number;timestamp:number|null;exchanges:number|null;marketPairs:number|null};
export function parseGlobal(raw:unknown):GlobalMetrics|null{
  const cap=finite(field(raw,"market_cap_usd")),volume=finite(field(raw,"volume_24h_usd")),dominance=finite(field(raw,"bitcoin_dominance_percentage")),crypto=count(field(raw,"cryptocurrencies_number"));
  const timestamp=dateMs(field(raw,"last_updated"));
  if(cap===null||volume===null||dominance===null||crypto===null||cap<=0||volume<0||dominance<0||dominance>100||crypto<=0)return null;
  return {cap,volume,dominance,cryptocurrencies:crypto,timestamp:Number.isFinite(timestamp)?timestamp:null,exchanges:null,marketPairs:null};
}
export function parseHistory(raw:unknown):Point[]{
  const history=new Map<number,number>();
  for(const v of list(raw).slice(0,2000)){
    const t=dateMs(field(v,"timestamp")),value=finite(field(v,"price"));
    if(Number.isFinite(t)&&value!==null&&value>0)history.set(t,value);
  }
  return [...history].sort((a,b)=>a[0]-b[0]).map(([timestamp,price])=>({timestamp,price}));
}
export function dayKey(timestamp:number){return validMarketTimestamp(timestamp)?new Date(timestamp).toISOString().slice(0,10):"";}
export function validISODate(value:string){return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+"T00:00:00Z"))&&dayKey(Date.parse(value+"T00:00:00Z"))===value;}
export function dayPrice(points:Point[],date:string){return points.find(p=>validMarketTimestamp(p.timestamp)&&dayKey(p.timestamp)===date&&positive(p.price)!==null)?.price??null;}
export const freshness=(stamp:number|null,now=Date.now())=>observedFeedMode(stamp,now);
export type ExternalReference={label:string;url:string};
export function parseDetail(raw:unknown):{description:string;references:ExternalReference[];tags:string[];active:boolean|null;type:string}|null{
  if(!validProviderId(text(field(raw,"id"))))return null;
  const links=asRecord(field(raw,"links"));
  const titles:Record<string,string>={website:"Official site",explorer:"Block explorer",source_code:"Source code",reddit:"Community",whitepaper:"Whitepaper"};
  const references:ExternalReference[]=[];
  for(const [key,title] of Object.entries(titles)){
    for(const candidate of list(links[key]).slice(0,2)){
      const url=safeHttps(candidate);if(url)references.push({label:title,url});
    }
  }
  const whitepaper=safeHttps(field(field(raw,"whitepaper"),"link"));if(whitepaper)references.push({label:"Whitepaper",url:whitepaper});
  return {description:text(field(raw,"description"),650),references,tags:list(field(raw,"tags")).map(t=>text(field(t,"name"),70)).filter(Boolean).slice(0,8),active:typeof field(raw,"is_active")==="boolean"?Boolean(field(raw,"is_active")):null,type:text(field(raw,"type"),30)};
}
export type MarketPair={pair:string;exchange:string;price:number|null;volume:number|null;category:string;url:string|null};
export function parsePairs(raw:unknown):MarketPair[]{return list(raw).slice(0,300).map(row=>({pair:text(field(row,"pair"),40),exchange:text(field(row,"exchange_name"),70),price:positive(field(field(field(row,"quotes"),"USD"),"price")),volume:amount(field(field(field(row,"quotes"),"USD"),"volume_24h")),category:text(field(row,"category"),20),url:safeHttps(field(row,"market_url"))})).filter(p=>p.pair&&p.exchange).sort((a,b)=>(b.volume??0)-(a.volume??0)).slice(0,50);}

export type DirectoryRow={name:string;metric:string;rank:number|null;value:number|null;detail:string};
export function parseDirectory(raw:unknown,type:"exchanges"|"tags"|"platforms"|"indexes"):DirectoryRow[]{
  const out:DirectoryRow[]=[];
  for(const row of list(raw).slice(0,1000)){
    const name=text(field(row,"name"),100);
    if(!name)continue;
    if(type==="exchanges"){
      if(field(row,"active")!==true)continue;
      out.push({name,metric:"24h volume (USD)",rank:rankValue(field(row,"adjusted_rank")),value:amount(field(field(field(row,"quotes"),"USD"),"adjusted_volume_24h")),detail:list(field(row,"type")).map(x=>text(x,12)).filter(Boolean).join(" · ")});
    } else if(type==="tags"){
      out.push({name,metric:"Assets tagged",rank:null,value:count(field(row,"coin_counter")),detail:text(field(row,"type"),45)});
    } else if(type==="platforms"){
      out.push({name,metric:"Chain identifier",rank:null,value:count(field(row,"chain_identifier")),detail:text(field(row,"shortname"),40)||text(field(row,"id"),55)});
    } else if(type==="indexes"){
      out.push({name,metric:"Index value",rank:null,value:amount(field(row,"last")),detail:text(field(row,"market"),55)||text(field(row,"id"),55)});
    }
  }
  return out;
}
