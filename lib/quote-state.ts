export const MARKET_REFRESH_MS=120_000;
export const MARKET_CLOCK_MS=30_000;
export const MARKET_RETURN_THROTTLE_MS=30_000;
export const MAX_QUOTE_AGE_MS=10*60_000;
export const FUTURE_TOLERANCE_MS=30_000;
export function observedFeedMode(stamp:number|null|undefined,now=Date.now(),wasLive=true){
  return wasLive&&typeof stamp==="number"&&Number.isFinite(stamp)&&now-stamp>=-FUTURE_TOLERANCE_MS&&now-stamp<MAX_QUOTE_AGE_MS?"Live" as const:"Delayed" as const;
}
export function snapshotCanDisplay(raw:unknown){
  if(!raw||typeof raw!=="object")return false;
  const value=raw as Record<string,unknown>;
  return Array.isArray(value.assets)&&value.assets.length>0&&typeof value.source==="string"&&(
    value.sample===true&&value.mode==="Sample"||value.sample!==true&&["Live","Delayed"].includes(String(value.mode)));
}
// Never let an empty or older response erase newer genuine quotes already seen
// in the same open tab. Memory-only; the worker doesn't cache quotes.
export function preferSnapshot(next:unknown,last:unknown){
  if(!snapshotCanDisplay(next))return false;
  if(!last||!snapshotCanDisplay(last))return true;
  const read=(item:unknown)=>item as {sample?:boolean;stamp?:number|null;source?:string};
  const a=read(next),b=read(last);
  if(a.sample===true&&b.sample!==true)return false;
  if(a.sample!==true&&b.sample===true)return true;
  if(a.source===b.source&&typeof b.stamp==="number")return typeof a.stamp==="number"&&a.stamp>=b.stamp;
  return true;
}
export function reportSum<T>(items:readonly T[],metric:(item:T)=>number|null){
  if(!items.length)return null;
  let total=0;
  for(const item of items){const v=metric(item);if(v===null||!Number.isFinite(v)||v<0)return null;total+=v;}
  return Number.isFinite(total)?total:null;
}
export function nullableDesc(a:number|null,b:number|null){
  return a===null?b===null?0:1:b===null?-1:b-a;
}
