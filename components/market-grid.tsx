"use client";
import { useMemo, useState } from "react";
import { assets as sampleAssets, moneyCompact, usd, type Asset } from "../lib/market";
import { nullableDesc } from "../lib/quote-state";
import { Change, CoinLink } from "./ui";
import { Sparkline } from "./chart";
import "./market-grid.css";

type Order = "rank"|"change"|"volume"|"price";
export function AssetTable({limit,initialSearch="",assets=sampleAssets}: {limit?:number;initialSearch?:string;assets?:readonly Asset[]}) {
  const [query,setQuery]=useState(initialSearch), [order,setOrder]=useState<Order>("rank");
  const rows=useMemo(()=>assets.filter(a=>[a.name,a.symbol,a.category].some(s=>s.toLowerCase().includes(query.trim().toLowerCase()))).sort((a,b)=>order==="rank"?nullableDesc(a.cap,b.cap):order==="change"?nullableDesc(a.change,b.change):order==="price"?b.price-a.price:nullableDesc(a.volume,b.volume)),[assets,query,order]);
  return <section className="panel records market-registry" aria-labelledby="records-title">
    <div className="panel-top table-top"><div><span className="eyebrow">// ASSET REGISTRY</span><h2 id="records-title">Asset radar</h2></div><form onSubmit={e=>e.preventDefault()} role="search"><label className="sr-only" htmlFor="asset-search">Search assets</label><span aria-hidden="true">⌕</span><input id="asset-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search assets" type="search"/><label className="sr-only" htmlFor="asset-sort">Sort assets</label><select id="asset-sort" value={order} onChange={e=>setOrder(e.target.value as Order)}><option value="rank">Market cap</option><option value="change">24h change</option><option value="volume">24h volume</option><option value="price">USD price</option></select></form></div>
    <p className="sr-only" aria-live="polite">{rows.length} matching assets</p>
    <div className="table-wrap"><table role="table" aria-labelledby="records-title"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Asset</th><th role="columnheader" scope="col">Price</th><th role="columnheader" scope="col">24h</th><th role="columnheader" scope="col">Market cap</th><th role="columnheader" scope="col">7d trend</th></tr></thead>
      <tbody role="rowgroup">{rows.slice(0,limit??rows.length).map(a=><tr key={a.id} role="row"><td role="cell"><CoinLink asset={a}/></td><td role="cell" className="market-registry-price"><span className="market-registry-label" aria-hidden="true">USD price</span><span>{usd(a.price)}</span></td><td role="cell"><span className="market-registry-label" aria-hidden="true">24h change</span><Change value={a.change}/></td><td role="cell"><span className="market-registry-label" aria-hidden="true">Market cap</span>{a.cap===null?"Not reported":moneyCompact(a.cap)}</td><td role="cell"><span className="market-registry-label" aria-hidden="true">7d trend</span>{a.providerId?<Change value={a.seven}/>:<Sparkline asset={a}/>}{a.seven!==null&&<span className="sr-only">{a.seven.toFixed(2)} percent over seven days</span>}</td></tr>)}</tbody></table>
      {!rows.length&&<p className="empty">No assets match that search. Try a name, ticker, or category.</p>}</div>
  </section>;
}
