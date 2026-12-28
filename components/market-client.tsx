"use client";
import {useTabChoice} from "./tab-choice";
import styles from "./market-polish.module.css";
import "../app/recovery.css";
import { useMemo,useState,type ReactNode } from "react";
import Link from "next/link";
import { assets as sampleAssets, moneyCompact, usd, type Asset } from "../lib/market";
import { type DirectoryRow,type GlobalMetrics,type MarketPair } from "../lib/provider-model";
import { filterNews,type Headline } from "../lib/news-model";
import { Chart } from "./chart";
import { AssetTable } from "./market-grid";
import { Change,Coin,CoinLink,Stats,Tape } from "./ui";

import { observedFeedMode, reportSum } from "../lib/quote-state";
import {useMarketClock,useMarketRequest,useMarketSnapshot} from "./use-market";
export function DataStatus({children,label}:{children:ReactNode;label:string}){
  const state=label==="Live"?"live":label.startsWith("Delayed")?"delayed":label.includes("unavailable")||label==="Unavailable"?"unavailable":"neutral";
  return <div className={styles.status} data-feed-state={state} role="status" aria-atomic="true">
    <strong className={styles.statusLabel}><i aria-hidden="true"/> {label}</strong>
    <span className={styles.statusDetail}>{children}</span>
  </div>;
}
const updated=(s:number|null)=>s?new Date(s).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"medium",timeZone:"UTC"})+" UTC":"Update time unavailable";
type Snapshot={assets:Asset[];global:GlobalMetrics|null;stamp:number|null;mode:"Live"|"Delayed"|"Unavailable"|"Sample";source:string;sample?:boolean};
type Directory={rows:DirectoryRow[];count:number;issue:string|null;source?:string;sample?:boolean};
type Detail={asset:Asset|null;detail:{description:string;tags:string[];references:{label:string;url:string}[];type:string;active:boolean|null}|null;pairs:MarketPair[];issue:string|null;sample?:boolean;source?:string};
const fallbackUsd=(n:number|null|undefined)=>n==null?"Unavailable":moneyCompact(n);
const fmtInt=(n:number|null|undefined)=>n==null?"Unavailable":Intl.NumberFormat("en-US").format(n);
export function LiveFeed({view,hero}:{view:"dashboard"|"directory"|"tracker";hero?:ReactNode}){
  const {data,loading,error,retry}=useMarketSnapshot<Snapshot>();
  const now=useMarketClock();
  const [demo,setDemo]=useTabChoice("cv-sample-view-v1:"+view);
  const provider=Boolean(!demo&&data&&!data.sample&&data.assets.length);
  const active=demo?sampleAssets:provider?data!.assets:[];
  const global=provider?data!.global:null, statsReady=Boolean(global);
  const total=reportSum(active,a=>a.cap), volume=reportSum(active,a=>a.volume);
  const mode=observedFeedMode(data?.stamp,now??Date.now(),!error&&data?.mode==="Live");
  const label=demo?"Sample market":provider?mode:loading?"Connecting":"Quotes unavailable";
  const stated=active.filter(a=>a.change!==null);
  const rising=stated.filter(a=>a.change!>0).length;
  const moves=stated.toSorted((a,b)=>Math.abs(b.change!)-Math.abs(a.change!)).slice(0,4);
  const btc=active.find(a=>a.id==="bitcoin"), emphasis=btc??active[0];
  // Never report a non-Bitcoin asset's cap as Bitcoin dominance.
  const dominance=global?.dominance??(btc?.cap!=null&&total!==null&&total>0?btc.cap/total*100:null);
  const globalSource=statsReady?data!.source+(global?.timestamp?" · "+updated(global.timestamp):" · Global update time not reported"):null;
  return <>
    <div className={styles.feedRail}><DataStatus label={label}>{demo?"Synthetic prices and charts · Not market quotes":provider?data!.source+" · "+updated(data!.stamp)+(error?" · Last verified snapshot; refresh unavailable.":" · Provider snapshot; not an execution price."):loading?"Requesting provider quotes.":"Provider prices aren’t available. Sample prices are not shown unless you choose them."}</DataStatus>
    <div className={styles.feedActions}>
      <button type="button" data-cv-auto-safe="true" onClick={()=>setDemo(!demo)}>{demo?"Back to provider":"View sample market"}</button>
      {!demo&&!loading&&<button type="button" data-cv-auto-safe="true" onClick={retry}>Refresh quotes</button>}
    </div></div>
    {hero}
    {view==="dashboard"&&(emphasis?<Tape assets={active}/>:<div className="tape tape-pending" aria-label="Market tape"><span className="tape-name">MARKET TAPE</span><span>{loading?"Awaiting provider quotes":"Provider quotes unavailable"}</span></div>)}
    {view==="dashboard"&&<Stats pending={!emphasis&&loading} items={emphasis?[
      {label:statsReady&&!demo?"Total market cap":"Tracked market cap",value:fallbackUsd(global?.cap??total),foot:demo?"Sample snapshot":statsReady?globalSource:provider?"Tracked provider assets":"Sample snapshot"},
      {label:"24h market volume",value:fallbackUsd(global?.volume??volume),foot:demo?"Sample snapshot":statsReady?globalSource:provider?"Tracked provider assets":"Sample snapshot"},
      {label:"BTC dominance",value:dominance===null?"Unavailable":dominance.toFixed(1)+"%",foot:demo?"Share of the synthetic universe":statsReady?globalSource:provider?"Share of tracked provider assets":"Sample tracked market"},
      {label:"Market breadth",value:stated.length?rising+" / "+stated.length:"Unavailable",foot:"Assets up among reported 24h changes"},
      {label:"Total cryptocurrencies",value:fmtInt(global?.cryptocurrencies),foot:demo?"Synthetic assets":statsReady?globalSource:"Live global count unavailable"},
      {label:"Active exchanges",value:fmtInt(global?.exchanges),foot:demo?"Synthetic exchanges":(global?.exchanges==null?"Provider count unavailable":data?.source)},
      {label:"Total markets",value:fmtInt(global?.marketPairs),foot:demo?"Synthetic trading pairs":(global?.marketPairs==null?"Provider count unavailable":data?.source)},
    ]:["Market cap","24h market volume","BTC dominance","Market breadth","Total cryptocurrencies","Active exchanges","Total markets"].map(label=>({label,value:"—",foot:loading?"Awaiting provider":"Not reported"}))}/>}
    {!emphasis?<section className="panel quote-empty" aria-label="Market data availability"><span className="eyebrow">// MARKET DATA</span><h2>{loading?"Connecting to the market":"No verified quotes yet"}</h2><p>{loading?"The market registry and chart will appear after a valid provider snapshot arrives.":"Refresh the connection or choose the explicitly labeled sample market. No unavailable price is treated as zero."}</p></section>:<>
    {view==="dashboard"?<div className="dashboard-grid"><Chart key={emphasis.id+"-"+provider} asset={emphasis} live={provider}/><section className="panel movers" aria-labelledby="mover-title"><div className="panel-top"><div><span className="eyebrow">// 24H MOVEMENT</span><h2 id="mover-title">Market movers</h2></div><span aria-hidden="true" className="signal">◎</span></div><ul>{moves.map(a=><li key={a.id}><CoinLink asset={a}/><Change value={a.change}/></li>)}</ul><Link className="text-link" href="/cryptocurrencies">View asset registry <span>↗</span></Link></section></div>:view==="tracker"?<div className="stack"><Chart key={emphasis.id+"-"+provider} asset={emphasis} live={provider}/></div>:null}
    <AssetTable assets={active} limit={view==="dashboard"?8:undefined}/>
    </>}
  </>;
}

function FeedRecovery({retry,label}:{retry:()=>void;label:string}){return <div className="cv-feed-recovery"><span role="status">{label}</span><button type="button" className="button secondary" data-cv-auto-safe="true" onClick={retry}>Retry connection</button></div>}

export function AssetProfile({id,sample}:{id:string;sample?:Asset}){
  const result=useMarketRequest<Detail>("detail",{asset:id});
  const now=useMarketClock();
  const [demo,setDemo]=useTabChoice("cv-sample-asset-v1:"+id);
  const data=result.data, actual=data?.sample?null:data?.asset, asset=demo?sample:actual, quoted=Boolean(actual&&!demo);
  if(!asset)return <><DataStatus label={result.loading?"Connecting":"Unavailable"}>{result.loading?"Requesting coin data.":"No verified quote is available for this asset."}</DataStatus><div className="subheading"><Link className="text-link" href="/cryptocurrencies">← Asset registry</Link><h1>{sample?.name??(result.loading?"Loading asset":"Asset not available")}<strong>.</strong></h1><p>{data?.issue??sample?.description??"Check the asset identifier or return to the registry."}</p>{!result.loading&&<FeedRecovery retry={result.retry} label="No verified quote. Retry without changing your selected asset."/>}{sample&&<div className={styles.feedActions}><button type="button" data-cv-auto-safe="true" onClick={()=>setDemo(true)}>View sample asset</button></div>}</div></>;
  return <><DataStatus label={quoted?observedFeedMode(actual?.timestamp,now??Date.now()):"Sample market"}>{quoted?(data?.source??"Market provider")+" · "+updated(actual?.timestamp??null):"Synthetic asset values · Not market quotes"}</DataStatus>{sample&&<div className={styles.feedActions}><button type="button" data-cv-auto-safe="true" onClick={()=>setDemo(!demo)}>{demo?"Back to provider":"View sample asset"}</button></div>}<div className="subheading asset-heading"><Link className="text-link" href="/cryptocurrencies">← Asset registry</Link><div><Coin asset={asset}/><h1>{asset.name}<strong>.</strong></h1><span className="chip">{asset.symbol}</span></div><p>{(quoted&&data?.detail?.description)||asset.description}</p>{quoted&&data?.detail?.tags?.length?<div className="detail-tags">{data.detail.tags.map(t=><span className="chip" key={t}>{t}</span>)}</div>:null}</div>
    <Stats items={[{label:"Price (USD)",value:usd(asset.price),foot:<Change value={asset.change}/>},{label:"Market cap",value:fallbackUsd(asset.cap),foot:quoted?"Provider quote":"Sample"},{label:"24h volume",value:fallbackUsd(asset.volume),foot:quoted?"Provider quote":"Sample"},{label:"Rank",value:fmtInt(asset.rank),foot:quoted?"Provider market cap rank":"Synthetic asset rank"},{label:"All-time high",value:asset.ath?usd(asset.ath):"Unavailable",foot:quoted?"Reported provider high":"Synthetic high"},{label:"Circulating supply",value:fmtInt(asset.circulatingSupply),foot:quoted?"Reported units":"Synthetic units"},{label:"Total supply",value:fmtInt(asset.totalSupply),foot:quoted?"Reported units":"Synthetic units"},{label:"Maximum supply",value:fmtInt(asset.maxSupply),foot:"Provider-supplied limit"}]}/>
    <Chart key={asset.id+(quoted?"live":"sample")} asset={asset} live={quoted}/>
    {quoted&&data?.detail?.references.length?<section className="panel form-panel"><h2>Asset resources</h2><ul className="reference-list">{data.detail.references.map(r=><li key={r.url}><a href={r.url}>{r.label} ↗</a></li>)}</ul></section>:null}
    <PairsTable pairs={quoted?(data?.pairs??[]):[]}/></>;
}

export function PairsTable({pairs}:{pairs:MarketPair[]}){
  const [query,set]=useState(""),[page,paginate]=useState(0);
  const matched=pairs.filter(p=>(p.exchange+" "+p.pair).toLowerCase().includes(query.toLowerCase()));
  return <section className="panel records directory"><div className="panel-top table-top"><div><span className="eyebrow">// MARKETS</span><h2>Trading pairs</h2></div><input type="search" aria-label="Search trading pairs" placeholder="Search pairs or exchanges" value={query} onChange={e=>{set(e.target.value);paginate(0);}}/></div>{matched.length?<><div className="table-wrap" tabIndex={0} role="region" aria-label="Trading pairs, scroll horizontally for more columns"><table><thead><tr><th scope="col">Pair</th><th scope="col">Exchange</th><th scope="col">Price</th><th scope="col">24h volume</th><th scope="col">Category</th></tr></thead><tbody>{matched.slice(page*8,page*8+8).map((p,i)=><tr key={p.exchange+p.pair+i}><td>{p.pair}</td><td>{p.exchange}</td><td>{p.price===null?"—":usd(p.price)}</td><td>{fallbackUsd(p.volume)}</td><td>{p.category||"—"}</td></tr>)}</tbody></table></div><Pagination count={matched.length} page={page} size={8} change={paginate}/></>:<p className="empty">{pairs.length?"No matching pairs.":"Provider market pairs unavailable."}</p>}</section>;
}
function Pagination({count,page,size,change}:{count:number;page:number;size:number;change:(n:number)=>void}){
  return <div className="pagination"><button type="button" onClick={()=>change(page-1)} disabled={page===0}>← Previous</button><span aria-live="polite">{page*size+1}–{Math.min(count,(page+1)*size)} of {count}</span><button type="button" onClick={()=>change(page+1)} disabled={(page+1)*size>=count}>Next →</button></div>;
}

const directories={tags:"Categories",exchanges:"Exchanges",platforms:"Asset platforms",indexes:"Market indexes",markets:"Trading pairs"} as const;
export function MarketDirectories(){
  type Tab=keyof typeof directories;
  const [tab,setTab]=useState<Tab>("tags"),[filter,setFilter]=useState(""),[page,setPage]=useState(0);
  const query=useMarketRequest<Directory>("directory",{asset:tab},tab!=="markets");
  const pairs=useMarketRequest<Detail>("detail",{asset:"bitcoin"},tab==="markets");
  const rows=query.data?.rows.filter(r=>(r.name+" "+r.detail).toLowerCase().includes(filter.toLowerCase()))??[];
  return <section className="panel form-panel directories"><span className="eyebrow">// MARKET INTELLIGENCE</span><h2>Provider directories</h2><div className="segments" role="group" aria-label="Choose a data directory">{(Object.keys(directories) as Tab[]).map(t=><button key={t} type="button" aria-pressed={t===tab} onClick={()=>{setTab(t);setFilter("");setPage(0);}}>{directories[t]}</button>)}</div>
    {tab==="markets"?<><PairsTable pairs={pairs.data?.pairs??[]}/>{!pairs.loading&&(pairs.error||!!pairs.data?.issue)&&<FeedRecovery retry={pairs.retry} label="Provider trading pairs unavailable."/>}</>:<div className="records"><div className="panel-top table-top"><div><h3>{directories[tab]}</h3><span className="footnote">{query.data?.source?query.data.source+(query.data.sample?" · Synthetic records":" · Provider records"):""}</span></div><input type="search" aria-label="Filter directory" placeholder="Filter directory" value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}/></div>
    {rows.length?<><div className="table-wrap" tabIndex={0} role="region" aria-label="Directory records, scroll horizontally for more columns"><table><thead><tr><th scope="col">Name</th><th scope="col">{rows[0].metric}</th><th scope="col">Type / detail</th></tr></thead><tbody>{rows.slice(page*10,page*10+10).map((r,i)=><tr key={r.name+i}><td>{r.name}</td><td>{r.value===null?"Not reported":r.metric.includes("USD")?moneyCompact(r.value):fmtInt(r.value)}</td><td>{r.detail||"—"}</td></tr>)}</tbody></table></div><Pagination count={rows.length} page={page} size={10} change={setPage}/></>:<p className="empty">{query.loading?"Loading provider directory…":query.error?"Provider directory unavailable.":query.data?.issue??"No matching records."}</p>}{!query.loading&&(query.error||!!query.data?.issue)&&<FeedRecovery retry={query.retry} label="Retry the directory without clearing your filter."/>}</div>}
  </section>;
}

export function NewsFeed(){
  const news=useMarketRequest<{items:Headline[];sources:string[];sample?:boolean}>("news"), market=useMarketRequest<Snapshot>("snapshot");
  const [category,set]=useState("Cryptocurrency"),[query,filter]=useState(""),[page,paginate]=useState(0);
  const categories=["Cryptocurrency",...new Set([...(market.data?.assets??sampleAssets).slice(0,28).map(a=>a.name),...(news.data?.items??[]).flatMap(a=>a.categories).slice(0,25)])].sort((a,b)=>a==="Cryptocurrency"?-1:b==="Cryptocurrency"?1:a.localeCompare(b));
  const results=useMemo(()=>filterNews(news.data?.items??[],category,query),[news.data,category,query]);
  return <><DataStatus label={news.loading?"Connecting":news.data?.sample?"Evergreen reading":news.data?.items.length?"Current publisher feeds":"Current headlines unavailable"}>{news.data?.sample?"Curated primary resources · Not current headlines":news.data?.sources.join(" · ")||"No articles are simulated."}</DataStatus>{!news.loading&&!news.data?.items.length&&<FeedRecovery retry={news.retry} label="Publisher headlines unavailable. No current articles are simulated."/>}<section className="panel form-panel news-filter"><div><label htmlFor="category">Topic / asset</label><select id="category" value={category} onChange={e=>{set(e.target.value);paginate(0);}}>{categories.map(c=><option key={c}>{c}</option>)}</select></div><div><label htmlFor="news-search">Search published headlines</label><input type="search" id="news-search" placeholder="Keyword or publisher" value={query} onChange={e=>{filter(e.target.value);paginate(0);}}/></div></section>
    {results.length?<><div className="dispatch-grid">{results.slice(page*9,page*9+9).map(i=><article className="panel dispatch" key={i.link}><span className="eyebrow">{i.source} · {news.data?.sample?"Evergreen reading":i.published.slice(0,10)}</span><h2><a href={i.link}>{i.title}</a></h2><a className="text-link" href={i.link} aria-label={"Read "+i.title+" at "+i.source}>{news.data?.sample?"Open source resource ↗":"Read at publisher ↗"}</a></article>)}</div><Pagination count={results.length} page={page} size={9} change={paginate}/></>:<p className="empty">{news.loading?"Loading publisher feeds…":news.data?.items.length?"No headlines match that filter.":"Check the publisher sites directly or retry later."}</p>}</>;
}
