import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PWA_BUILD } from "../lib/pwa-release";
import { themeBoot } from "../lib/theme-bootstrap";
import { QuickNav } from "../components/quick-nav";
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
  icons: { icon: "/mark.svg", apple: [{ url: "/icons/identity/cryptoverse-touch-180-a917091c91fd4ab4.png", sizes: "180x180", type: "image/png" }] },
  appleWebApp: { capable: true, title: "CryptoVerse", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#0c101a", colorScheme: "dark light" };

// Apply the stored palette before the first body paint. No audio is created here.
// The host may add its HTML attribution comment after the charset. React
// accepts the comment, but not the extra newline text node beside it in a
// hydrated head. Normalize only that indentation and keep attribution intact.


export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><meta name="cv-build" content={PWA_BUILD}/><script dangerouslySetInnerHTML={{ __html: themeBoot }}/></head><body>
    <a className="skip" href="#main-content">Skip to content</a>
    <div className="shell">
      <header className="nav"><SiteNav/></header>
      <main id="main-content" tabIndex={-1}><FirstUseGuide/>{children}</main>
      <Pwa/>
      <SiteFooter/>
      <QuickNav/>
    </div>
  </body></html>;
}
