import Link from "next/link";
import type { ReactNode } from "react";
import { TapeScroll } from "./tape-scroll";
import { moneyCompact, percent, type Asset } from "../lib/market";

export function Chip({children}: {children: ReactNode}) { return <span className="chip">{children}</span>; }
export function Status() { return null; }
const coinColors = new Set(['ffae59','a899ff','4fe7b4','77d9f6','ffe678','9bfcae','82b6ff','efbe74','6594ff','ff818d','7196ff','a9bcdf','ad93ff','c4fb43','66d8fb','ff9cab','8be5bc']);
export function Coin({asset}: {asset: Asset}) {const key=asset.color.slice(1).toLowerCase();return <span className={'coin coin-'+(coinColors.has(key)?key:'ad93ff')} aria-hidden="true">{asset.glyph}</span>;}
export function Change({value}: {value: number|null}) {if(value===null)return <span className="change" aria-label="Change not reported">—</span>;return <span className={"change "+(value >= 0 ? "up":"down")}>{value > 0 ? "↗ " : value < 0 ? "↘ " : ""}{percent(value)}</span>;}
export function Heading({label,title,detail}: {label:string;title:string;detail:string}) {return <><Status/><div className="subheading"><span className="eyebrow">// {label}</span><h1>{title}<strong>.</strong></h1><p>{detail}</p></div></>;}
export function Stats({items,pending=false}: {items: {label:string; value:string; foot:ReactNode}[];pending?:boolean}) {return <section className="metrics" aria-label="Snapshot metrics" aria-busy={pending} data-metrics-pending={pending}>{items.map((s,i)=><div className="metric" data-value-unavailable={s.value==="—"||s.value==="Unavailable"} key={s.label}><div className="metric-top"><span>{s.label}</span><span>0{i+1}</span></div><strong>{s.value}</strong><div>{s.foot}</div></div>)}</section>;}
export function CoinLink({asset}: {asset: Asset}) {return <Link href={"/crypto/"+asset.id} className="coin-link" prefetch={false}><Coin asset={asset}/><span><strong>{asset.name}</strong><small>{asset.symbol}</small></span></Link>;}
export function Tape({assets}: {assets: readonly Asset[]}) {return <div className="tape"><span className="tape-name"><i/> MARKET TAPE</span><TapeScroll>{assets.slice(0,5).map(a=><Link key={a.id} href={"/crypto/"+a.id} prefetch={false}><strong>{a.symbol}</strong> <span>{moneyCompact(a.price)}</span> <Change value={a.change}/></Link>)}</TapeScroll></div>;}
