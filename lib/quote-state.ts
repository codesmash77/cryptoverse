export const MARKET_REFRESH_MS=120_000;
export const MARKET_CLOCK_MS=30_000;
export const MARKET_RETURN_THROTTLE_MS=30_000;
export const MAX_QUOTE_AGE_MS=10*60_000;
export const FUTURE_TOLERANCE_MS=30_000;
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const finite=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x);
const positive=(x:unknown):x is number=>finite(x)&&x>0;
const nonnegative=(x:unknown):x is number=>finite(x)&&x>=0;
const count=(x:unknown):x is number=>nonnegative(x)&&Number.isSafeInteger(x);
const text=(x:unknown,max:number)=>typeof x==="string"&&x.length<=max&&x.trim().length>0;
const nullable=(x:unknown,p:(x:unknown)=>boolean)=>x===null||p(x);
const optional=(x:unknown,p:(x:unknown)=>boolean)=>x===undefined||nullable(x,p);
export const validMarketTimestamp=(x:unknown):x is number=>nonnegative(x)&&x<=253_402_300_799_999;
export function observedFeedMode(stamp:number|null|undefined,now=Date.now(),wasLive=true){
 return wasLive&&validMarketTimestamp(stamp)&&now-stamp>=-FUTURE_TOLERANCE_MS&&now-stamp<MAX_QUOTE_AGE_MS?"Live" as const:"Delayed" as const;
}
function assetCanDisplay(row:unknown){
 if(!record(row)||!text(row.id,80)||!(/^[a-z0-9][a-z0-9-]{0,79}$/).test(String(row.id))||!text(row.symbol,15)||!text(row.name,120)||!text(row.glyph,12)||typeof row.color!=="string"||!/^#[0-9a-fA-F]{6}$/.test(row.color)||!text(row.category,100)||typeof row.description!=="string"||row.description.length>1000||!positive(row.price))return false;
 if(!nullable(row.change,finite)||!nullable(row.seven,finite)||!nullable(row.cap,nonnegative)||!nullable(row.volume,nonnegative))return false;
 if(row.rank!==undefined&&(!count(row.rank)||row.rank===0))return false;
 if(row.providerId!==undefined&&!text(row.providerId,80)||row.legacy!==undefined&&!text(row.legacy,80))return false;
 return optional(row.timestamp,validMarketTimestamp)&&["circulatingSupply","totalSupply","maxSupply","ath"].every(k=>optional(row[k],nonnegative));
}
export function globalCanDisplay(raw:unknown){
 if(raw===null)return true;
 if(!record(raw)||!positive(raw.cap)||!nonnegative(raw.volume)||!nonnegative(raw.dominance)||raw.dominance>100||!count(raw.cryptocurrencies)||raw.cryptocurrencies===0)return false;
 return nullable(raw.timestamp,validMarketTimestamp)&&nullable(raw.exchanges,count)&&nullable(raw.marketPairs,count);
}
export function snapshotCanDisplay(raw:unknown){
 if(!record(raw)||!Array.isArray(raw.assets)||raw.assets.length<1||raw.assets.length>250||!text(raw.source,100)||!nullable(raw.stamp,validMarketTimestamp)||!globalCanDisplay(raw.global))return false;
 if(raw.sample===true?(raw.mode!=="Sample"||raw.stamp!==null):((raw.sample!==undefined&&raw.sample!==false)||!["Live","Delayed"].includes(String(raw.mode))))return false;
 if(raw.mode==="Live"&&!validMarketTimestamp(raw.stamp))return false;
 const ids=new Set<string>(),providerIds=new Set<string>();
 for(const asset of raw.assets){
  if(!assetCanDisplay(asset)||!record(asset))return false;
  if(ids.has(asset.id as string))return false;ids.add(asset.id as string);
  if(typeof asset.providerId==="string"){if(providerIds.has(asset.providerId))return false;providerIds.add(asset.providerId);}
 }
 return true;
}
// Reject invalid, impossible-future and older snapshots. A genuine result is
// never replaced by synthetic data. A failed refresh reports retained quotes
// as delayed, without altering observed timestamps or fabricating a new feed.
export function preferSnapshot(next:unknown,last:unknown,now=Date.now()){
 if(!snapshotCanDisplay(next)||!record(next))return false;
 if(validMarketTimestamp(next.stamp)&&next.stamp>now+FUTURE_TOLERANCE_MS)return false;
 if(!snapshotCanDisplay(last)||!record(last))return true;
 if(next.sample===true&&last.sample!==true)return false;
 if(next.sample!==true&&last.sample===true)return true;
 if(next.source===last.source&&validMarketTimestamp(last.stamp))return validMarketTimestamp(next.stamp)&&next.stamp>=last.stamp;
 return true;
}
export function acceptSnapshot(next:unknown,last:unknown,now=Date.now()){
 if(preferSnapshot(next,last,now))return {value:next,stale:false};
 return {value:snapshotCanDisplay(last)?last:null,stale:true};
}
export function reportSum<T>(items:readonly T[],metric:(item:T)=>number|null){
 if(!items.length)return null;let total=0;
 for(const item of items){const v=metric(item);if(v===null||!Number.isFinite(v)||v<0)return null;total+=v;}
 return Number.isFinite(total)?total:null;
}
export function nullableDesc(a:number|null,b:number|null){return a===null?b===null?0:1:b===null?-1:b-a;}
