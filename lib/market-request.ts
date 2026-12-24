import {snapshotCanDisplay} from "./quote-state.ts";
// The public endpoint has no account state. Keep the accepted request shapes
// explicit so unknown fields never silently alter a quote or a UTC date.
const REQUEST_KINDS=["snapshot","detail","news","history","returns","directory"] as const;
type MarketKind=typeof REQUEST_KINDS[number];
const ALLOWED: Record<MarketKind,readonly string[]> = {
  snapshot:["kind"],news:["kind"],detail:["kind","asset"],
  history:["kind","asset","range","start","end"],returns:["kind","asset","start","end"],directory:["kind","asset"],
};
const LIMITS:Record<string,number>={kind:12,asset:80,range:5,start:10,end:10};
export function readMarketQuery(raw:string){
  if(raw.length>220)return null;
  const q=new URLSearchParams(raw), rawKind=q.get("kind")??"snapshot";
  if(!(REQUEST_KINDS as readonly string[]).includes(rawKind))return null;
  const kind=rawKind as MarketKind, allowed=ALLOWED[kind], seen=new Set<string>();
  for(const [key,value] of q){
    if(!allowed.includes(key)||seen.has(key)||!value||value.length>LIMITS[key])return null;
    seen.add(key);
  }
  const id=q.get("asset")??"",range=q.get("range")??"",start=q.get("start")??"",end=q.get("end")??"";
  if((kind!=="snapshot"&&kind!=="news")&&!/^[A-Za-z0-9_-]{1,80}$/.test(id))return null;
  if(kind==="returns"&&(!start||!end)||kind==="history"&&(range?!!(start||end):!(start&&end)))return null;
  if(range&&!/^(3H|24H|7D|30D|90D|1Y|3Y|5Y)$/.test(range))return null;
  if((start&&!/^\d{4}-\d{2}-\d{2}$/.test(start))||(end&&!/^\d{4}-\d{2}-\d{2}$/.test(end)))return null;
  return {kind,id,range,start,end};
}

export function snapshotEdgeCache(publicCoinLore:boolean,kind:MarketKind,result:unknown,now=Date.now()){
  if(!publicCoinLore||kind!=="snapshot"||!result||typeof result!=="object")return null;
  const r=result as Record<string,unknown>;
  // Keep error, synthetic, delayed or partial snapshots out of shared caches.
  return snapshotCanDisplay(r)&&r.sample!==true&&r.source==="CoinLore"&&r.mode==="Live"&&typeof r.stamp==="number"&&
    now-r.stamp>=-30_000&&now-r.stamp<7*60_000&&Array.isArray(r.assets)&&r.assets.length===100&&
    !!r.global?"public, durable, max-age=45":null;
}
