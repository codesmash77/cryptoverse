"use client";
import { useState } from "react";
import { assets, type Asset, type Point, type Range, ranges } from "../lib/market";
import { Plot } from "./chart";
import { useMarketRequest } from "./use-market";
type History={points:Point[];issue:string|null;source?:string;sample?:boolean};
export function LiveComparison(){
  const universe=useMarketRequest<{assets:Asset[]}>("snapshot");
  const coins=universe.data?.assets.length?universe.data.assets:assets;
  const [left,l]=useState("bitcoin"),[right,r]=useState("ethereum"),[range,set]=useState<Range>("30D");
  const x=useMarketRequest<History>("history",{asset:left,range},left!==right);
  const y=useMarketRequest<History>("history",{asset:right,range},left!==right);
  const names=[coins.find(a=>a.id===left)?.symbol??"First asset",coins.find(a=>a.id===right)?.symbol??"Second asset"];
  // Align observations by exact provider UTC timestamps before rebasing.
  const first=x.data?.points??[], second=new Map((y.data?.points??[]).map(p=>[p.timestamp,p.price]));
  const points=first.filter(p=>second.has(p.timestamp));
  const compatible=Boolean(x.data?.sample)===Boolean(y.data?.sample);
  const lines=compatible&&points.length>1?[{label:names[0],values:points.map(p=>({...p,price:p.price/points[0].price*100}))},{label:names[1],values:points.map(p=>({timestamp:p.timestamp,price:second.get(p.timestamp)!/second.get(points[0].timestamp)!*100}))}]:[];
  return <section className="panel analyzer"><div className="compare-controls"><div><div><label htmlFor="compare-1">First asset</label><select id="compare-1" value={left} onChange={e=>l(e.target.value)}>{coins.map(c=><option key={c.id} value={c.id}>{c.name} ({c.symbol})</option>)}</select></div><div><label htmlFor="compare-2">Second asset</label><select id="compare-2" value={right} onChange={e=>r(e.target.value)}>{coins.map(c=><option key={c.id} value={c.id}>{c.name} ({c.symbol})</option>)}</select></div></div><div className="segments" role="group" aria-label="Comparison range">{ranges.map(v=><button type="button" key={v} aria-pressed={range===v} data-cv-auto-safe={range===v?"true":undefined} onClick={()=>set(v)}>{v}</button>)}</div></div>
    <h2>Relative performance</h2>{universe.error&&<p className="footnote" role="status">{universe.data?"Using the previously accepted asset directory; latest refresh unavailable.":"Asset directory unavailable; showing reference choices only."}</p>}<p className="footnote">{x.data?.sample?"Synthetic sample observations, aligned by date and rebased to 100.": "Provider observations are aligned by timestamp and rebased to 100. Missing observations are not interpolated."}</p>
    {left===right?<p className="empty">Select two different assets for a comparison.</p>:x.loading||y.loading?<p role="status">Loading both asset histories…</p>:lines.length?<><div className="chart-source">{x.data?.sample?"Sample history":"Historical"} · {[...new Set([x.data?.source,y.data?.source].filter(Boolean))].join(" · ")}</div><Plot key={left+right+range} lines={lines} range={range} indexed historical={!x.data?.sample}/><div className="comparison-key">{lines.map(line=><div key={line.label}><strong>{line.label}</strong><span>Index {line.values.at(-1)?.price.toFixed(2)}</span></div>)}</div></>:<p className="empty">{x.data?.issue??y.data?.issue??(!compatible?"Sample and provider observations cannot be compared.":"No overlapping provider observations are available for this range.")}</p>}</section>;
}
