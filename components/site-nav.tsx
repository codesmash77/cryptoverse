"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const destinations = [
  { label: "Dashboard", href: "/" },
  { label: "Cryptocurrencies", href: "/cryptocurrencies" },
  { label: "Price Tracker", href: "/pricetracker" },
  { label: "Crypto Analyzer", href: "/cryptoanalyzer" },
  { label: "Returns Calculator", href: "/returnscalc" },
  { label: "News", href: "/news" },
] as const;

export function SiteNav() {
  const pathname = usePathname();
  return (
    <>
      <div className="nav-brand-row">
        <Link className="brand" href="/" aria-label="CryptoVerse home" prefetch={false}>
          <span className="brand-mark" aria-hidden="true">⌭</span>CRYPTO<span>VERSE</span><sup>_</sup>
        </Link>
        <Link className="nav-account" href="/account" prefetch={false}
          aria-current={pathname === "/account" ? "page" : undefined}>
          Account
        </Link>
      </div>
      <nav className="terminal-nav" aria-label="Main navigation">
        <ul>
          {destinations.map(({ label, href }) => {
            const current = pathname === href
              || (href === "/cryptocurrencies" && pathname.startsWith("/crypto/"));
            return (
              <li key={href}>
                <Link className="terminal-nav-link" href={href} prefetch={false}
                  aria-current={current ? (pathname === href ? "page" : "location") : undefined}>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <span className="nav-status"><i aria-hidden="true"/> MARKET TERMINAL</span>
    </>
  );
}
