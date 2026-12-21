import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteNav } from "../components/site-nav";
import "./style.css";

export const metadata: Metadata = {
  title: { default: "CryptoVerse / Market Terminal", template: "%s / CryptoVerse" },
  description: "A market terminal for exploring digital-asset market data. No account or API key needed.",
  icons: "/mark.svg",
};
export const viewport: Viewport = { themeColor: "#101017", colorScheme: "dark" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>
    <a className="skip" href="#main-content">Skip to content</a>
    <div className="shell">
      <header className="nav"><SiteNav/></header>
      <main id="main-content" tabIndex={-1}>{children}</main>
      <footer className="site-footer"><span>CRYPTOVERSE <b>_</b> MARKET TERMINAL</span><span>Market data from <a href="https://www.coinlore.com/">CoinLore</a> · Educational use only</span><Link href="/news">Field notes ↗</Link></footer>
    </div>
  </body></html>;
}
