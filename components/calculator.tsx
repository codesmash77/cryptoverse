"use client";
import { useState } from "react";
import { assets, findAsset, percent, returns, series, usd } from "../lib/market";
import { Change,Coin } from "./ui";

export function Calculator() {
  const [id,setId]=useState("bitcoin"), [units,setUnits]=useState("0.25");
  const [buy,setBuy]=useState("90312"), [sell,setSell]=useState("97428.36");
  const asset=findAsset(id)??assets[0];
  const result=[units,buy,sell].some(v=>v.trim()==="")?null:returns(Number(units),Number(buy),Number(sell));
  function load(id:string) {const next=findAsset(id)??assets[0], hist=series(next,"7D");setId(id);setBuy(hist[0].price.toFixed(next.price<3?4:2));setSell(next.price.toString());}
  const direction = !result || result.delta>=0?"up":"down";
  return <div className="utility-grid">
    <section className="panel form-panel" aria-labelledby="calculator-inputs"><span className="eyebrow">// SIMULATION INPUTS</span><h2 id="calculator-inputs">Build a scenario</h2>
      <form onSubmit={e=>e.preventDefault()}>
        <label htmlFor="calc-asset">Reference asset</label><select id="calc-asset" value={id} onChange={e=>load(e.target.value)}>{assets.map(a=><option key={a.id} value={a.id}>{a.name} ({a.symbol})</option>)}</select>
        <label htmlFor="calc-units">Quantity ({asset.symbol})</label><input id="calc-units" min="0.00000001" max="1000000000000" type="number" inputMode="decimal" step="any" value={units} onChange={e=>setUnits(e.target.value)}/>
        <div className="form-pair"><div><label htmlFor="calc-buy">Entry price (USD)</label><input id="calc-buy" min="0.00000001" type="number" inputMode="decimal" step="any" value={buy} onChange={e=>setBuy(e.target.value)}/></div><div><label htmlFor="calc-sell">Exit price (USD)</label><input id="calc-sell" min="0" type="number" inputMode="decimal" step="any" value={sell} onChange={e=>setSell(e.target.value)}/></div></div>
        <button className="button secondary" onClick={()=>load(id)} type="button">Load 7-day sample prices ↺</button>
      </form>
    </section>
    <section className="panel result-panel" aria-labelledby="calculator-results"><div className="chart-title"><Coin asset={asset}/><div><span className="eyebrow">// SCENARIO OUTPUT</span><h2 id="calculator-results">Estimated returns</h2></div></div>
      <div aria-live="polite">{result?<><p className={"result-value "+direction}>{result.delta>0?"+":""}{usd(result.delta)}</p><p className={direction}>{percent(result.roi)} return on entry cost</p><dl className="facts"><div><dt>Entry value</dt><dd>{usd(result.cost)}</dd></div><div><dt>Exit value</dt><dd>{usd(result.value)}</dd></div></dl></>:<p className="calculation-error">Enter a positive quantity and entry price, and a non-negative exit price.</p>}</div>
      <p className="footnote">Illustrative arithmetic in USD. Excludes fees, taxes, and execution slippage. No transaction is placed.</p>
    </section>
  </div>;
}
