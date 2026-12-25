"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const guideKey = "cryptoverse-guide-v1";
const lessons = [
  ["/", "Dashboard & charts", "Scan market totals and movers. Change the chart range and inspect individual prices."],
  ["/cryptocurrencies", "Search & asset details", "Find a coin by name or symbol. Open it for price history, market stats and trading pairs."],
  ["/pricetracker", "Price tracker", "Compare current quotes and changes. Check the source and update time before relying on a value."],
  ["/cryptoanalyzer", "Analyzer & directories", "Select two assets and a range to compare them. Browse the provider directories for categories, exchanges and trading pairs."],
  ["/returnscalc", "Returns calculator", "Enter an asset, an amount and dates to model an investment. It does not place any trades."],
  ["/news", "News", "Search or filter headlines, then open one to read it at the publisher."],
] as const;

export function FirstUseGuide() {
  const [hint, setHint] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  useEffect(() => {
    try { setHint(localStorage.getItem(guideKey) !== "seen"); }
    catch { setHint(true); }
  }, []);

  function markSeen() {
    setHint(false);
    try { localStorage.setItem(guideKey, "seen"); } catch { /* Keep the setting for this visit. */ }
  }

  function openGuide() {
    if (details.current) details.current.open = true;
    markSeen();
    summary.current?.focus();
  }

  return <section className="cv-guide" aria-label="CryptoVerse help">
    {hint && <div className="cv-guide-hint">
      <p><strong>New to CryptoVerse?</strong> Find your way around the terminal.</p>
      <div>
        <button type="button" data-cv-auto-safe="true" onClick={openGuide}>Quick guide</button>
        <button type="button" data-cv-auto-safe="true" onClick={() => { markSeen(); summary.current?.focus(); }}>Skip hints</button>
      </div>
    </div>}
    <details ref={details} onToggle={event => { if (event.currentTarget.open && hint) markSeen(); }}>
      <summary ref={summary}>Help &amp; feature guide</summary>
      <ul>
        {lessons.map(([href, label, copy]) => <li key={href}>
          <Link href={href} prefetch={false} onClick={() => { if (details.current) details.current.open = false; }}>{label}</Link>
          <span>{copy}</span>
        </li>)}
        <li><strong>Live, delayed or sample</strong><span>Read the feed label and timestamp. Sample values are examples, not current prices.</span></li>
        <li><strong>Theme, sound &amp; install</strong><span>Use the sun or moon to change themes and the music note to play the optional soundtrack. Use Install CryptoVerse on a supported browser.</span></li>
      </ul>
    </details>
  </section>;
}
