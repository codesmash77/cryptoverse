"use client";
import {useState} from "react";
import Link from "next/link";
import "../app/recovery.css";
const routes=[
 {href:"/",label:"Home dashboard",detail:"Market overview"},
 {href:"/cryptocurrencies",label:"Search cryptocurrencies",detail:"Asset registry"},
 {href:"/pricetracker",label:"Price tracker",detail:"Charts and quotes"},
 {href:"/cryptoanalyzer",label:"Crypto analyzer",detail:"Market analysis"},
 {href:"/returnscalc",label:"Returns calculator",detail:"Explore hypothetical returns"},
 {href:"/news",label:"News",detail:"Publisher feeds"}
] as const;
export function RecoveryPanel({kind,retry}:{kind:"not-found"|"error";retry?:()=>void}){
 const [query,setQuery]=useState("");
 const visible=routes.filter(r=>(r.label+" "+r.detail).toLowerCase().includes(query.trim().toLowerCase()));
 return <section className="cv-recovery panel" aria-labelledby="cv-recovery-title">
   <div className="recovery-eyebrow"><span aria-hidden="true">◈</span> CRYPTOVERSE / {kind==="not-found"?"404 · ROUTE NOT FOUND":"WORKSPACE RECOVERY"}</div>
   <h1 id="cv-recovery-title">{kind==="not-found"?"Signal not found.":"This view could not open."}</h1>
   <p>{kind==="not-found"?"This address is not in the public terminal. Search for a workspace below or return to the dashboard.":"Something interrupted this view. Retry the view or open a public workspace. No unavailable market quote is treated as a real price."}</p>
   <div className="recovery-actions">{retry&&<button type="button" className="button primary" onClick={retry}>Retry this view</button>}<Link href="/" prefetch={false} className={"button "+(retry?"secondary":"primary")}>Home dashboard</Link><Link href="/cryptocurrencies" prefetch={false} className="button secondary">Asset registry</Link></div>
   <div className="recovery-directory"><label htmlFor="cv-recovery-search">Find a public tool</label><input id="cv-recovery-search" type="search" value={query} onChange={e=>setQuery(e.target.value.slice(0,80))} placeholder="Search tools" autoComplete="off"/>
   <ul aria-label="Public workspaces">{visible.map(r=><li key={r.href}><Link href={r.href} prefetch={false}><strong>{r.label}</strong><span>{r.detail} ↗</span></Link></li>)}</ul>{!visible.length&&<p role="status">No tool matches. Try “price”, “news” or clear the search.</p>}</div>
   <p className="recovery-note">Market feeds require a connection. Synthetic samples are labeled and never shown as live quotes. No browser data is cleared by this screen.</p>
 </section>
}
