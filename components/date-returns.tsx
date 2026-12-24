"use client";
import { useEffect,useState,type FormEvent } from "react";
import { assets,type Asset,returns,usd,percent } from "../lib/market";
import { useMarketRequest } from "./use-market";

type PricePair={entry:number|null;exit:number|null;issue:string|null;source?:string;sample?:boolean};
export function DateReturns(){
  const {data,error:directoryError}=useMarketRequest<{assets:Asset[];sample?:boolean}>("snapshot"),coins=data?.assets.length?data.assets:assets;
  const [asset,setAsset]=useState("bitcoin"),[buy,setBuy]=useState(""),[sell,setSell]=useState(""),[qty,setQty]=useState("1");
  const [submitted,run]=useState<{asset:string;start:string;end:string;qty:string}|null>(null);
  const [error,setError]=useState("");
  const q=useMarketRequest<PricePair>("returns",submitted?{asset:submitted.asset,start:submitted.start,end:submitted.end}:{},!!submitted);
  function request(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!buy||!sell||buy>sell||!Number.isFinite(Number(qty))||!(Number(qty)>0)){setError("Select entry and exit dates in order and enter a positive quantity.");run(null);return;}setError("");run({asset,start:buy,end:sell,qty});}
  const computed=submitted&&q.data?.entry!=null&&q.data?.exit!=null?returns(Number(submitted.qty),q.data.entry,q.data.exit):null;
  const v=computed&&Number.isFinite(computed.delta)&&Number.isFinite(computed.roi)?computed:null;
  const invalidate=()=>{run(null);setError("");};
  return <div className="utility-grid date-utility"><section className="panel form-panel"><span className="eyebrow">{"// "+(data?.sample?"SAMPLE HISTORY":"PROVIDER HISTORY")}</span><h2>Calculate by date</h2>{directoryError&&<p className="footnote" role="status">{data?"Using the previously accepted asset directory; latest refresh unavailable.":"Asset directory unavailable; showing reference choices only."}</p>}<form onSubmit={request}>
    <label htmlFor="historical-asset">Historical asset</label><select id="historical-asset" value={asset} onChange={e=>{setAsset(e.target.value);invalidate();}}>{coins.map(c=><option key={c.id} value={c.id}>{c.name} ({c.symbol})</option>)}</select>
    <div className="form-pair"><div><label htmlFor="entry-date">Entry date (UTC)</label><input required type="date" id="entry-date" value={buy} onChange={e=>{setBuy(e.target.value);invalidate();}}/></div><div><label htmlFor="exit-date">Exit date (UTC)</label><input required type="date" id="exit-date" value={sell} onChange={e=>{setSell(e.target.value);invalidate();}}/></div></div>
    <label htmlFor="historical-units">Historical quantity</label><input required min="0.000000001" id="historical-units" type="number" step="any" value={qty} onChange={e=>{setQty(e.target.value);invalidate();}}/>
    <button type="submit" className="button primary" disabled={q.loading}>Look up historical returns →</button></form></section>
    <section className="panel result-panel"><span className="eyebrow">// EXACT UTC DATES</span><h2>Historical result</h2><div aria-live="polite">
    {error?<p className="calculation-error">{error}</p>:q.loading?<p>Checking both UTC dates…</p>:v?<><p className={"result-value "+(v.delta>=0?"up":"down")}>{v.delta>0?"+":""}{usd(v.delta)}</p><p>{percent(v.roi)} return on entry cost</p><dl className="facts"><div><dt>Historical entry price</dt><dd>{usd(q.data!.entry!)}</dd></div><div><dt>Historical exit price</dt><dd>{usd(q.data!.exit!)}</dd></div></dl><p className="footnote">{q.data!.sample?"Synthetic example · ":""}{q.data!.source} · {submitted!.start} to {submitted!.end} UTC.</p></>:<p>{q.data?.issue??(q.error?"Historical prices could not be retrieved.":"Choose two dates to obtain observations from the configured data mode.")}</p>}</div><p className="footnote">Sample mode generates clearly simulated values for the exact dates. CoinLore uses exact completed UTC closes for up to the last 365 days and never substitutes nearby dates.</p></section>
  </div>;
}
