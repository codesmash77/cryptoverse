import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteNav } from "../components/site-nav";
import { Pwa } from "../components/pwa";
import { SiteFooter } from "../components/site-footer";
import { FirstUseGuide } from "../components/first-use-guide";
import "./style.css";
import "./preferences.css";
import "./footer.css";
import "./pwa.css";
import "./first-use-guide.css";

export const metadata: Metadata = {
  title: "CryptoVerse",
  description: "A market terminal for exploring digital-asset market data. No account or API key needed.",
  icons: { icon: "/mark.svg", apple: "/icons/cryptoverse-180.png" },
  appleWebApp: { capable: true, title: "CryptoVerse", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#101017", colorScheme: "dark light" };

// Apply the stored palette before the first body paint. No audio is created here.
const themeBoot = "try{var t=localStorage.getItem('cryptoverse-theme')==='light'?'light':'dark';document.documentElement.dataset.cvTheme=t;document.querySelector('meta[name=theme-color]')?.setAttribute('content',t==='light'?'#f1eff8':'#101017')}catch{}";

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeBoot }}/></head><body>
    <a className="skip" href="#main-content">Skip to content</a>
    <div className="shell">
      <header className="nav"><SiteNav/></header>
      <main id="main-content" tabIndex={-1}><FirstUseGuide/>{children}</main>
      <Pwa/>
      <SiteFooter/>
    </div>
  </body></html>;
}
