import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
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
export const viewport: Viewport = { themeColor: "#0c101a", colorScheme: "dark light" };

// Apply the stored palette before the first body paint. No audio is created here.
// The host may add its HTML attribution comment after the charset. React
// accepts the comment, but not the extra newline text node beside it in a
// hydrated head. Normalize only that indentation and keep attribution intact.
const hostedHeadWhitespace = "for(var n of document.head.childNodes){if(n.nodeType===8&&n.nodeValue?.startsWith(' This site is hosted on Netlify.')&&n.nodeValue.includes('Netlify hosting facts for this site:')){var a=n.previousSibling,b=n.nextSibling;for(var w of [a,b]){if(w?.nodeType===3&&!w.nodeValue.trim())w.remove()}}}";
const themeBoot = "try{" + hostedHeadWhitespace + "}catch{};try{var t=localStorage.getItem('cryptoverse-theme')==='light'?'light':'dark';document.documentElement.dataset.cvTheme=t;document.querySelector('meta[name=theme-color]')?.setAttribute('content',t==='light'?'#e9ede6':'#0c101a')}catch{}";

export default async function Layout({ children }: { children: ReactNode }) {
  const nonce=(await headers()).get("x-cv-nonce")??undefined;
  return <html lang="en" suppressHydrationWarning><head><script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeBoot }}/></head><body>
    <a className="skip" href="#main-content">Skip to content</a>
    <div className="shell">
      <header className="nav"><SiteNav/></header>
      <main id="main-content" tabIndex={-1}><FirstUseGuide/>{children}</main>
      <Pwa/>
      <SiteFooter/>
    </div>
  </body></html>;
}
