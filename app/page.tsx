import Link from "next/link";
import { HeroOrbit } from "../components/hero-orbit";
import {LiveFeed} from "../components/market-client";
export default function Dashboard(){return <LiveFeed view="dashboard" hero={
    <section className="hero">
      <div className="hero-copy"><span className="eyebrow"><i/> CRYPTOVERSE // MARKET TERMINAL</span><h1>See the market <em>in perspective<span>.</span></em></h1><p>Explore digital assets, compare market signals and model your next scenario. Information, not execution.</p><div className="hero-actions"><Link className="button primary" href="/cryptocurrencies">Explore assets <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M6 4h6v6" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></Link><Link className="button secondary" href="/cryptoanalyzer">Open analyzer <span>→</span></Link></div></div>
      <HeroOrbit/>
    </section>
}/>;}
