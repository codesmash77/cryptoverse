"use client";
import { useState } from "react";
import { assets, findAsset, type Range, ranges, series, usd } from "../lib/market";
import { Plot } from "./chart";
import { Change, CoinLink } from "./ui";

export function Analyzer(){
  const [left,setLeft]=useState("bitcoin"), [right,setRight]=useState("ethereum"), [range,setRange]=useState<Range>("30D");
  const coins=[findAsset(left)??assets[0],findAsset(right)??assets[1]];
  const rebased=coins.map(c=>{const pts=series(c,range), origin=pts[0].price;return {label:c.symbol,values:pts.map(p=>({...p,price:p.price/origin*100}))};});
  return <section className="panel analyzer">
    <div className="compare-controls"><div>{[[left,setLeft,"First asset"],[right,setRight,"Second asset"]].map(([value,action,label],i)=><div key={i}><label htmlFor={"compare-"+i}>{String(label)}</label><select id={"compare-"+i} value={String(value)} onChange={e=>(action as (v:string)=>void)(e.target.value)}>{assets.map(a=><option value={a.id} key={a.id}>{a.name} ({a.symbol})</option>)}</select></div>)}</div><div className="segments" role="group" aria-label="Comparison range">{ranges.map(r=><button type="button" key={r} aria-pressed={r===range} onClick={()=>setRange(r)}>{r}</button>)}</div></div>
    <h2>Relative performance</h2><p className="footnote">Both series start at index 100, so the curves show relative change rather than USD price.</p>
    {left===right?<p className="empty">Select two different assets for a comparison.</p>:<><Plot key={range+left+right} lines={rebased} range={range} indexed/><div className="comparison-key">{coins.map((c,i)=><div key={c.id}><CoinLink asset={c}/><span>{usd(c.price)}</span><Change value={rebased[i].values.at(-1)!.price-100}/></div>)}</div></>}
  </section>;
}
