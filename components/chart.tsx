"use client";
import { useEffect, useId, useRef, useState } from "react";
import { type Asset, type Point, type Range, ranges, series, usd, priceDomain } from "../lib/market";
import { Change, Coin } from "./ui";
import {useMarketRequest} from "./use-market";

const palette = ["#c4fb43","#ad93ff"];
const x0=46, x1=719, y0=17, y1=197;
const months = new Intl.DateTimeFormat("en-US",{timeZone:"UTC",month:"short",day:"numeric"});
const hours = new Intl.DateTimeFormat("en-GB",{timeZone:"UTC",hour:"2-digit",minute:"2-digit"});
export function Sparkline({asset}: {asset:Asset}) {
  const pts = series(asset,"7D").filter((_,i)=>i%3===0);
  const domain=priceDomain(pts.map(p=>p.price));if(!domain)return null;const {min:lo,max:hi}=domain;
  return <svg className={(asset.seven??0)>=0?"spark up":"spark down"} viewBox="0 0 82 25" aria-hidden="true"><polyline points={pts.map((p,i)=>(i*82/(pts.length-1)).toFixed(1)+","+(23-20*(p.price-lo)/Math.max(hi-lo,Number.MIN_VALUE)).toFixed(1)).join(" ")} fill="none" stroke="currentColor" strokeWidth="1.55" vectorEffect="non-scaling-stroke"/></svg>;
}

type Line = { label:string; values:Point[] };
export function Plot({lines, range, indexed=false, historical=false}: {lines:Line[];range:Range;indexed?:boolean;historical?:boolean}) {
  const gradient=useId(),axisId=useId();
  const [selected,setSelected]=useState<number|null>(null);
  const touch=useRef<{id:number;x:number;y:number;mode:"pending"|"horizontal"|"vertical"}|null>(null);
  const values=lines.flatMap(l=>l.values.map(v=>v.price));
  const domain=priceDomain(values)??{min:0,max:1};const {min,max}=domain;
  const leader=lines[0].values;
  const earliest=leader[0].timestamp,latest=leader.at(-1)!.timestamp;
  const x=(stamp:number)=>x0+(stamp-earliest)/Math.max(1,latest-earliest)*(x1-x0);
  const y=(p:number)=>y1-(p-min)/(max-min)*(y1-y0);
  const fmt=(n:number)=>indexed?n.toFixed(1):n>=1000?"$"+(n/1000).toFixed(1)+"k":usd(n);
  const ix=selected===null?leader.length-1:Math.min(selected,leader.length-1);
  const selectedTime=leader[ix].timestamp;
  const closest=(entries:Point[],stamp:number)=>entries.reduce((best,p,i)=>Math.abs(p.timestamp-stamp)<Math.abs(entries[best].timestamp-stamp)?i:best,0);
  const onKey=(e:React.KeyboardEvent<SVGSVGElement>)=>{if(!["ArrowLeft","ArrowRight","Home","End","Escape"].includes(e.key))return;e.preventDefault();setSelected(e.key==="Escape"?null:e.key==="Home"?0:e.key==="End"?leader.length-1:Math.max(0,Math.min(leader.length-1,ix+(e.key==="ArrowLeft"?-1:1))));};
  function selectPoint(e:React.PointerEvent<SVGSVGElement>){const rect=e.currentTarget.getBoundingClientRect();if(rect.width>0)setSelected(closest(leader,earliest+((e.clientX-rect.left)/rect.width*733-x0)/(x1-x0)*(latest-earliest)));}
  function startTouch(e:React.PointerEvent<SVGSVGElement>){
    if(e.pointerType!=="touch")return;
    if(!e.isPrimary){touch.current=null;return;}
    touch.current={id:e.pointerId,x:e.clientX,y:e.clientY,mode:"pending"};
  }
  function movePointer(e:React.PointerEvent<SVGSVGElement>){
    if(e.pointerType!=="touch"){selectPoint(e);return;}
    const g=touch.current;if(!g||g.id!==e.pointerId||g.mode==="vertical")return;
    if(g.mode==="pending"){
      const dx=Math.abs(e.clientX-g.x),dy=Math.abs(e.clientY-g.y);
      if(Math.max(dx,dy)<8)return;
      if(dx<=dy*1.2){g.mode="vertical";return;}
      g.mode="horizontal";
      try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* Touch may have been cancelled. */}
    }
    selectPoint(e);
  }
  function finishTouch(e:React.PointerEvent<SVGSVGElement>){
    if(e.pointerType!=="touch")return;const g=touch.current;touch.current=null;
    if(!g||g.id!==e.pointerId||g.mode==="vertical")return;
    if(g.mode==="horizontal"||Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)selectPoint(e);
  }
  return <div className="plot" data-chart-inspecting={selected!==null}>
    <svg className="cv-chart-touch" viewBox="0 0 733 235" preserveAspectRatio="none" role="img" tabIndex={0} aria-describedby={axisId} aria-label={(historical?"Historical ":"Simulated ")+range+" "+(indexed?"rebased comparison":"price chart")+". Tap or swipe horizontally to read values, or use arrow keys."} onKeyDown={onKey}
      onPointerDown={startTouch} onPointerMove={movePointer} onPointerUp={finishTouch} onPointerCancel={()=>{touch.current=null;}}
      onPointerLeave={e=>{if(e.pointerType!=="touch")setSelected(null);}} >
      <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor={palette[0]} stopOpacity=".26"/><stop offset="1" stopColor={palette[0]} stopOpacity="0"/></linearGradient></defs>
      {[0,1,2,3,4].map(i=>{const p=max-i*(max-min)/4;return <g key={i}><line x1={x0} x2={x1} y1={y(p)} y2={y(p)} className="chart-grid"/><text className="cv-chart-svg-label" x={2} y={y(p)+4}>{fmt(p)}</text></g>;})}
      {[0,1,2,3,4,5].map(i=>{const j=Math.round(i/5*(leader.length-1));return <g key={i}><line x1={x(leader[j].timestamp)} x2={x(leader[j].timestamp)} y1={y0} y2={y1} className="chart-grid chart-vertical"/><text className="cv-chart-svg-label" x={x(leader[j].timestamp)} y={224} textAnchor={i===0?"start":i===5?"end":"middle"}>{(range==="24H"||range==="3H"?hours:months).format(leader[j].timestamp)}</text></g>;})}
      {lines.map((l,i)=>{const points=l.values.map(p=>x(p.timestamp).toFixed(2)+","+y(p.price).toFixed(2)).join(" ");return <g key={l.label}>{i===0&&!indexed&&<polygon points={x0+","+y1+" "+points+" "+x1+","+y1} fill={"url(#"+gradient+")"}/>}<polyline points={points} fill="none" stroke={palette[i]} strokeWidth="2.35" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/></g>;})}
      {selected!==null&&<line x1={x(selectedTime)} x2={x(selectedTime)} y1={y0} y2={y1} className="chart-cross"/>}
      {lines.map((l,i)=>{const j=closest(l.values,selectedTime);return <circle key={l.label} cx={x(l.values[j].timestamp)} cy={y(l.values[j].price)} r="4.25" fill={palette[i]} stroke="#12121a" strokeWidth="1.4"/>;})}
    </svg>
    <div className="chart-axis-summary" id={axisId}><span><b>{indexed?"Index scale":"USD scale"}</b> {fmt(min)} – {fmt(max)}</span><span><b>UTC span</b> {months.format(earliest)} {hours.format(earliest)} – {months.format(latest)} {hours.format(latest)}</span></div>
    <p className="chart-touch-hint">Tap or swipe across the chart to inspect a point. Swipe vertically to scroll.</p>
    <div className="chart-readout" role="status"><span>{selected===null?(historical?"Latest provider observation":"Latest illustrative observation"):"Selected observation"} · {months.format(selectedTime)} {hours.format(selectedTime)} UTC</span>{lines.map(l=><strong key={l.label}>{l.label} {indexed?l.values[closest(l.values,selectedTime)].price.toFixed(2):usd(l.values[closest(l.values,selectedTime)].price)}</strong>)}</div>
  </div>;
}
export function Chart({asset,live=false}: {asset:Asset;live?:boolean}) {
  const key="cv-chart-range-v1:"+asset.id+":"+(live?"live":"sample");
  const [selection,setSelection]=useState<{key:string;range:Range;ready:boolean}>({key,range:"7D",ready:false});
  const range=selection.key===key?selection.range:"7D",ready=selection.key===key&&selection.ready;
  useEffect(()=>{let range:Range="7D";try{const saved=sessionStorage.getItem(key);if(ranges.includes(saved as Range))range=saved as Range;}catch{}setSelection({key,range,ready:true});},[key]);
  function chooseRange(range:Range){try{sessionStorage.setItem(key,range);}catch{document.dispatchEvent(new Event("cv-update-protect-change"));}setSelection({key,range,ready:true});}
  const feed=useMarketRequest<{points:Point[];issue:string|null;source?:string;sample?:boolean}>("history",{asset:asset.id,range},live&&ready);
  return <section className="panel chart-panel" aria-label={asset.name+" price history"}>
    <div className="panel-top"><div className="chart-title"><Coin asset={asset}/><div><h2>{asset.name} / USD</h2><span>MARKET SIGNAL · {asset.symbol}</span></div></div><div className="segments" aria-label="Chart time range" role="group">{ranges.map(r=><button type="button" key={r} aria-pressed={range===r} data-cv-auto-safe="true" onClick={()=>chooseRange(r)}>{r}</button>)}</div></div>
    <div className="chart-price"><strong>{usd(asset.price)}</strong><Change value={asset.change}/><small>24H</small></div>
    {live?!feed.data?.sample&&(feed.data?.points?.length??0)>1?<><div className="chart-source">{feed.data?.source} · Last observation {new Date(feed.data!.points.at(-1)!.timestamp).toISOString().replace("T"," ").slice(0,16)} UTC</div><Plot key={range} lines={[{label:asset.symbol,values:feed.data!.points}]} range={range} historical/></>:<p role="status" className="empty">{(!ready||feed.loading)?"Loading provider history…":feed.data?.issue??"No provider observations are available in this range."}</p>:<Plot key={range} lines={[{label:asset.symbol,values:series(asset,range)}]} range={range}/>}
  </section>;
}
