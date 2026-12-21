import Link from "next/link";
import {LiveFeed} from "../components/market-client";
export default function Dashboard(){return <LiveFeed view="dashboard" hero={
    <section className="hero">
      <div className="hero-copy"><span className="eyebrow"><i/> CRYPTOVERSE // MARKET TERMINAL</span><h1>The market<br/><em>after dark<span>.</span></em></h1><p>Digital assets, without the noise. Explore prices, compare signals, and model your next scenario.</p><div className="hero-actions"><Link className="button primary" href="/cryptocurrencies">Explore assets <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M6 4h6v6" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></Link><Link className="button secondary" href="/cryptoanalyzer">Open analyzer <span>→</span></Link></div></div>
      <div className="hero-art" aria-hidden="true">
        <svg viewBox="0 0 500 290" fill="none">
          <defs><radialGradient id="bloom"><stop stopColor="#8470e7" stopOpacity=".4"/><stop offset="1" stopColor="#8470e7" stopOpacity="0"/></radialGradient><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" stroke="#7462ab" strokeOpacity=".23"/></pattern></defs>
          <rect width="500" height="290" fill="url(#grid)"/><ellipse cx="265" cy="137" rx="234" ry="135" fill="url(#bloom)"/>
          <path d="M22 141h460M264 20v248" stroke="#716397" strokeDasharray="3 5" strokeOpacity=".7"/>
          <g stroke="#a38cf5" strokeOpacity=".72"><circle cx="264" cy="143" r="102"/><ellipse cx="264" cy="143" rx="84" ry="102"/><ellipse cx="264" cy="143" rx="48" ry="102"/><ellipse cx="264" cy="143" rx="12" ry="102"/><ellipse cx="264" cy="143" rx="100" ry="35"/><ellipse cx="264" cy="143" rx="100" ry="69"/><path d="M170 106h188M161 143h205M169 181h190"/></g>
          <ellipse cx="264" cy="143" rx="165" ry="40" transform="rotate(-21 264 143)" stroke="#c4fb43" strokeWidth="1.3" strokeOpacity=".8"/>
          <ellipse cx="264" cy="143" rx="189" ry="63" transform="rotate(21 264 143)" stroke="#9b88ec" strokeDasharray="5 8" strokeOpacity=".55"/>
          <circle cx="388" cy="79" r="5" fill="#c4fb43"/><circle cx="169" cy="190" r="3.5" fill="#c4fb43"/><path d="M388 79h57v-24M169 190H85v25" stroke="#c4fb43" strokeOpacity=".75"/>
          <path d="M44 47v-13h13m387 0h13v13m-13 203h13v-13M57 250H44v-13" stroke="#a38cf5" strokeOpacity=".7"/>
          <text x="31" y="235" fill="#a89bbc">INDEX / 01</text><text x="384" y="43" fill="#c4fb43">DEMO NODE</text>
        </svg>
        <div className="art-meta"><span>FIG. 01 &nbsp;/&nbsp; THE NETWORK</span><span>SECTOR 01 · DIGITAL ASSETS</span></div>
      </div>
    </section>
}/>;}
