"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Preferences } from "./preferences";
import { isCoinDetailPath } from "../lib/market-route";
import "../app/navigation.css";

const destinations = [
  { label: "Dashboard", href: "/" },
  { label: "Cryptocurrencies", href: "/cryptocurrencies" },
  { label: "Price Tracker", href: "/pricetracker" },
  { label: "Crypto Analyzer", href: "/cryptoanalyzer" },
  { label: "Returns Calculator", href: "/returnscalc" },
  { label: "News", href: "/news" },
] as const;

function AccountLink({ className, current, onClick }: {
  className: string;
  current: boolean;
  onClick?: () => void;
}) {
  return (
    <Link className={className} href="/account" prefetch={false}
      aria-current={current ? "page" : undefined} onClick={onClick}>
      Account
    </Link>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const brandMark=useRef<HTMLSpanElement>(null);
  useEffect(()=>{const mark=brandMark.current;if(!mark)return;let visible=true;const sync=()=>{mark.dataset.brandActive=String(visible&&!document.hidden);};const observer=typeof IntersectionObserver==="function"?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}):null;observer?.observe(mark);document.addEventListener("visibilitychange",sync);sync();return()=>{observer?.disconnect();document.removeEventListener("visibilitychange",sync);};},[]);
  const expanded = openPath !== null && openPath === pathname;
  const active = destinations.find(({ href }) => pathname === href
    || (href === "/cryptocurrencies" && isCoinDetailPath(pathname)));
  const currentLabel = active?.label ?? (pathname === "/account" ? "Account" : undefined);

  useEffect(() => {
    if (!expanded) return;
    const compact = window.matchMedia("(max-width: 1040px)");
    const close = () => setOpenPath(null);
    function dismissOutside(event: Event) {
      if (event.target instanceof Node &&
          !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      close();
      trigger.current?.focus();
    }
    function breakpoint(event: MediaQueryListEvent) {
      if (!event.matches) close();
    }
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    document.addEventListener("keydown", escape);
    compact.addEventListener("change", breakpoint);
    window.addEventListener("popstate", close);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      document.removeEventListener("keydown", escape);
      compact.removeEventListener("change", breakpoint);
      window.removeEventListener("popstate", close);
    };
  }, [expanded]);

  function selectRoute(sameRoute: boolean) {
    setOpenPath(null);
    if (expanded && sameRoute) trigger.current?.focus();
  }

  return (
    <div className="cv-navigation" data-menu-open={expanded}>
      <Link className="brand" href="/" aria-label="CryptoVerse home" prefetch={false}
        onClick={() => selectRoute(pathname === "/")}>
        <span className="brand-mark" ref={brandMark} aria-hidden="true"><svg className="cv-brand-sigil" viewBox="0 0 40 40" fill="none" focusable="false" aria-hidden="true"><g className="cv-brand-orbit" data-logo-layer="orbit" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M9 11 20 5l11 6M35 16v9l-5 4M23 35l-11-6-5-9"/><path d="M6 14v3M14 33l-3-2" strokeWidth="1.5"/><circle cx="31" cy="11" r="2.65" fill="currentColor" stroke="none"/></g><g className="cv-brand-core" data-logo-layer="core" stroke="currentColor" strokeLinejoin="round"><path d="M20 11 28 16v8l-8 5-8-5v-8z" strokeWidth="2.2"/><path d="m20 16 4 4-4 4-4-4z" fill="currentColor" stroke="none"/></g><circle className="cv-brand-contact" data-logo-layer="contact" cx="7" cy="26" r="1.8" fill="currentColor"/></svg></span>CRYPTO<span>VERSE</span><sup>_</sup>
      </Link>
      <button ref={trigger} type="button" className="cv-menu-toggle"
        aria-expanded={expanded} aria-controls="cv-main-nav"
        aria-label={currentLabel ? "Menu, current section: " + currentLabel : "Menu"}
        onClick={() => setOpenPath(expanded ? null : pathname)}>
        <span className="cv-menu-label">{currentLabel ?? "Menu"}</span>
        <svg className="cv-menu-icon" aria-hidden="true" viewBox="0 0 20 20" width="19" height="19"
          fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path className="cv-menu-bar-top" d="M4 5h12"/>
          <path className="cv-menu-bar-mid" d="M4 10h12"/>
          <path className="cv-menu-bar-bottom" d="M4 15h12"/>
        </svg>
      </button>
      <nav ref={panel} id="cv-main-nav" className="terminal-nav cv-compact-panel" aria-label="Main navigation">
        <div className="cv-menu-caption" aria-hidden="true">
          <span>// TERMINAL NAVIGATION</span>
          {currentLabel && <strong>{currentLabel}</strong>}
        </div>
        <ul>
          {destinations.map(({ label, href }) => (
            <li key={href}>
              <Link className="terminal-nav-link" href={href} prefetch={false}
                onClick={() => selectRoute(pathname === href)}
                aria-current={active?.href === href ? (pathname === href ? "page" : "location") : undefined}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <AccountLink className="nav-account cv-menu-account" current={pathname === "/account"}
          onClick={() => selectRoute(pathname === "/account")}/>
      </nav>
      <div className="cv-nav-utilities">
        <AccountLink className="nav-account cv-wide-account" current={pathname === "/account"}/>
        <div className="cv-nav-preferences"><Preferences/></div>
      </div>
    </div>
  );
}
