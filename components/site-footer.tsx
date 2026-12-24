"use client";

import Link from "next/link";
import {MotionControl} from "./motion-control";
import { type ReactNode, useId, useRef, useEffect } from "react";

const coinlore = "https://www.coinlore.com/cryptocurrency-data-api";
const creator = "https://github.com/codesmash77";

function Outbound({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href}>{children} <span aria-hidden="true">↗</span></a>;
}

function Mark() {
  return <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
    <path d="M2 2h32l8 8v32H10l-8-8Z" fill="currentColor" />
    <path d="m22 8 12 7v14l-12 7-12-7V15Zm0 7 6 4v7l-6 3-6-3v-7Z" stroke="var(--panel)" strokeWidth="2.5" />
    <circle cx="22" cy="22" r="2" fill="var(--panel)" />
  </svg>;
}

function Policy({ title, children }: { title: string; children: ReactNode }) {
  const label = useId();
  const modal = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  function open() {
    const dialog = modal.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      close.current?.focus({ preventScroll: true });
    }
  }

  return <>
    <button type="button" ref={trigger} onClick={open}>{title}</button>
    <dialog ref={modal} className="cv-policy" aria-labelledby={label} onClose={() => trigger.current?.focus({ preventScroll: true })}>
      <header className="cv-policy-head">
        <div><span className="cv-footer-kicker">CryptoVerse / Site information</span><h2 id={label}>{title}</h2></div>
        <button type="button" ref={close} onClick={() => modal.current?.close()} aria-label={`Close ${title}`}>Close <span aria-hidden="true">×</span></button>
      </header>
      <div className="cv-policy-copy">{children}</div>
    </dialog>
  </>;
}

function Privacy() {
  return <Policy title="Privacy">
    <section><h3>Using the public site</h3><p>No account is required to browse this public site. It does not connect to wallets, place trades, or accept payments. The light or dark theme and optional decorative-motion preference are stored in your browser. Audio starts only when you choose to play it.</p></section>
    <section><h3>Site requests and market data</h3><p>Netlify hosts this site and may process routine request information, such as your IP address. See the <Outbound href="https://www.netlify.com/privacy/">Netlify privacy notice</Outbound> and its <Outbound href="https://docs.netlify.com/manage/monitoring/log-drains/">log documentation</Outbound>. The CryptoVerse server retrieves public market data from <Outbound href={coinlore}>CoinLore</Outbound>.</p></section>
    <section><h3>Calculators and other sites</h3><p>Calculator totals are computed in your browser. A historical price lookup sends the selected asset and dates to this site’s market API; it does not send the quantity entered. External sites linked here have their own privacy practices. For questions, see <Outbound href={creator}>the creator’s GitHub profile</Outbound>.</p></section>
  </Policy>;
}

function Terms() {
  return <Policy title="Terms and Conditions">
    <section><h3>Educational use</h3><p>CryptoVerse is a tool for exploring digital-asset prices and examples. It is not an exchange or wallet and does not provide investment, tax, or legal advice.</p></section>
    <section><h3>Market data and results</h3><p>Third-party data may be delayed, incomplete, or unavailable. Simulated values are examples, not market prices. Calculator results are estimates based on the inputs and data available. Verify information independently before relying on it.</p></section>
    <section><h3>Third-party links</h3><p>External sites and providers have their own terms. Nothing in these terms limits rights that cannot be waived under applicable law. For questions, see <Outbound href={creator}>the creator’s GitHub profile</Outbound>.</p></section>
  </Policy>;
}

export function SiteFooter() {
  const footer=useRef<HTMLElement>(null);
  useEffect(()=>{const target=footer.current;if(!target)return;let visible=true;const sync=()=>target.dataset.footerMotionActive=String(visible&&!document.hidden);const observer=typeof IntersectionObserver==="function"?new IntersectionObserver(([item])=>{visible=item.isIntersecting;sync();}):null;observer?.observe(target);document.addEventListener("visibilitychange",sync);sync();return()=>{observer?.disconnect();document.removeEventListener("visibilitychange",sync);};},[]);
  return <footer ref={footer} className="site-footer cv-footer">
    <div className="cv-footer-frame">
      <svg viewBox="0 0 560 240" preserveAspectRatio="xMaxYMid slice" className="cv-footer-circuit" fill="none" aria-hidden="true">
        <path d="M560 14H418l-62 62H240m320 28H450l-58 58H280m280 31H456l-31 31H337M560 48h-90l-73 73h-75l-26 26h-86M560 78h-70l-30 30h-28l-73 73H196" />
        <path className="cv-footer-beam" d="M560 48h-90l-73 73h-75l-26 26h-86" />
        <circle cx="240" cy="76" r="3"/><circle cx="280" cy="162" r="3"/><circle cx="337" cy="224" r="3"/><circle cx="210" cy="147" r="3"/><circle cx="196" cy="181" r="3"/>
      </svg>
      <div className="cv-footer-top cv-footer-kicker">
        <span><i aria-hidden="true" /> End transmission</span>
        <span className="cv-footer-stripe" aria-hidden="true" />
        <span>CryptoVerse / 00</span>
      </div>
      <div className="cv-footer-main">
        <div className="cv-footer-brand">
          <Link href="/" aria-label="CryptoVerse home"><Mark /><span>CryptoVerse<span className="cv-footer-punctuation">_</span></span></Link>
          <p>A clearer view of digital-asset markets.</p>
        </div>
        <div className="cv-footer-links">
          <nav aria-label="Explore from the footer">
            <h2>Explore</h2>
            <Link href="/news">Field notes <span aria-hidden="true">↗</span></Link>
            <Outbound href={coinlore}>CoinLore market data</Outbound>
          </nav>
          <nav aria-label="Site policies">
            <h2>Site policies</h2>
            <Privacy />
            <Terms />
            <MotionControl/>
          </nav>
        </div>
      </div>
      <div className="cv-footer-bottom">
        <span>© 2026 CryptoVerse</span>
        <span>Educational use only. Not financial advice.</span>
        <Outbound href={creator}>Created by <strong>codesmash77</strong></Outbound>
      </div>
    </div>
  </footer>;
}

