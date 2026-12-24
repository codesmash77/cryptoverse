"use client";

import { useEffect, useState } from "react";
import { UpdateControls } from "./update-controls";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function Pwa() {
  const [install, setInstall] = useState<InstallPrompt | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [supported, setSupported] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [retryNote,setRetryNote]=useState("");
  const [ios, setIos] = useState(false);
  const [registration,setRegistration] = useState<ServiceWorkerRegistration|null>(null);

  useEffect(() => {
    const display = window.matchMedia("(display-mode: standalone)");
    const apple = navigator as Navigator & { standalone?: boolean };
    const isInstalled = () => display.matches || apple.standalone === true;
    const syncDisplay = () => setStandalone(isInstalled());
    const syncOnline = () => setOffline(!navigator.onLine);
    const offer = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallPrompt);
    };
    const installed = () => {
      setStandalone(true);
      setInstall(null);
    };
    const canRegister = window.isSecureContext && "serviceWorker" in navigator;
    setSupported(canRegister);
    setIos(/iPad|iPhone|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    syncDisplay();
    syncOnline();
    display.addEventListener("change", syncDisplay);
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", installed);
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    if (process.env.NODE_ENV === "production" && canRegister) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(setRegistration).catch(() => {
        // Installation is optional; the online site still works if a browser blocks it.
      });
    }
    return () => {
      display.removeEventListener("change", syncDisplay);
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", installed);
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  async function requestInstall() {
    if (!install) {
      setShowHelp((shown) => !shown);
      return;
    }
    setInstall(null);
    setBusy(true);
    try {
      await install.prompt();
      if ((await install.userChoice).outcome === "accepted") setStandalone(true);
    } catch {
      setShowHelp(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {offline && <section className="cv-offline-notice" role="status">
        <strong>CryptoVerse is offline.</strong>
        <span>Connect to the internet to view market data.</span>
        <button className="cv-pwa-button" type="button" onClick={()=>{if(navigator.onLine){window.dispatchEvent(new Event("online"));setOffline(false);}else setRetryNote("Still offline. Reconnect and your current work stays open.");}}>Retry connection</button>{retryNote&&<small>{retryNote}</small>}
      </section>}
      {supported && process.env.NODE_ENV === "production" && <UpdateControls registration={registration} offline={offline}/>}
      {supported && !standalone && !offline && process.env.NODE_ENV === "production" && <div className="cv-pwa">
        <button className="cv-pwa-button" type="button" disabled={busy} aria-expanded={install ? undefined : showHelp} onClick={requestInstall}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/></svg>
          Install CryptoVerse
        </button>
        {showHelp && <p>{ios ? "In Safari, tap Share, then Add to Home Screen." : "If available, choose Install app or Add to Home Screen in your browser menu."}</p>}
      </div>}
    </>
  );
}
