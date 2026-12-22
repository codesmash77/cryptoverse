"use client";

import { useEffect, useRef, useState } from "react";
import { createTerminalScore, TERMINAL_SCORE_NAME } from "../lib/terminal-score";

type Theme = "dark" | "light";
type AudioState = "off" | "starting" | "playing" | "unavailable";
const THEME_KEY = "cryptoverse-theme";

function Icon({ kind }: { kind: "sun" | "moon" | "play" | "pause" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === "sun" ? <><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></>
      : kind === "moon" ? <path d="M21 13.4A9 9 0 0 1 10.6 3a9 9 0 1 0 10.4 10.4Z"/>
      : kind === "pause" ? <path d="M9 5v14m6-14v14"/>
      : <path d="M10 18V5l10-2v13M10 18c0 1.1-1.25 2-2.8 2s-2.8-.9-2.8-2 1.25-2 2.8-2 2.8.9 2.8 2Zm10-2c0 1.1-1.25 2-2.8 2s-2.8-.9-2.8-2 1.25-2 2.8-2 2.8.9 2.8 2Z"/>}
  </svg>;
}

type Synth = ReturnType<typeof createTerminalScore>;

function applyTheme(next: Theme) {
  const root = document.documentElement;
  root.dataset.cvTheme = next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "light" ? "#e9ede6" : "#0c101a");
}

export function Preferences() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [audio, setAudio] = useState<AudioState>("off");
  const active = useRef<Synth | null>(null);

  useEffect(() => {
    setTheme(document.documentElement.dataset.cvTheme === "light" ? "light" : "dark");
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_KEY && event.key !== null) return;
      const next = event.newValue === "light" ? "light" : "dark";
      applyTheme(next);
      setTheme(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    const stopPlayback = () => {
      if (!active.current) return;
      active.current.stop(true);
      active.current = null;
      setAudio("off");
    };
    const stopWhenHidden = () => {
      if (document.visibilityState === "hidden") stopPlayback();
    };
    document.addEventListener("visibilitychange", stopWhenHidden);
    window.addEventListener("pagehide", stopPlayback);
    return () => {
      document.removeEventListener("visibilitychange", stopWhenHidden);
      window.removeEventListener("pagehide", stopPlayback);
      active.current?.stop(true);
      active.current = null;
    };
  }, []);

  function flipTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
    try { window.localStorage.setItem(THEME_KEY, next); } catch { document.dispatchEvent(new Event("cv-update-protect-change")); }
  }

  async function toggleAudio() {
    if (active.current) {
      active.current.stop();
      active.current = null;
      setAudio("off");
      return;
    }
    let context: AudioContext | null = null;
    let synth: Synth | null = null;
    try {
      if (!window.AudioContext) throw new Error("Web Audio unavailable");
      context = new AudioContext();
      synth = createTerminalScore(context);
      active.current = synth;
      setAudio("starting");
      await context.resume();
      if (synth !== active.current) return;
      synth.start();
      setAudio("playing");
    } catch {
      if (synth && synth !== active.current) return;
      if (synth) synth.stop();
      else if (context) void context.close().catch(() => {});
      active.current = null;
      setAudio("unavailable");
    }
  }

  const targetTheme = theme === "dark" ? "light" : "dark";
  const audioOn = audio === "starting" || audio === "playing";
  return <div className="cv-preferences" role="group" aria-label="Display and sound">
    <button type="button" className="cv-preference" aria-label={"Switch to " + targetTheme + " mode"}
      title={(theme === "dark" ? "Dark" : "Light") + " mode. Switch to " + targetTheme + "."} onClick={flipTheme}>
      <span><Icon kind={theme === "dark" ? "sun" : "moon"}/></span>
    </button>
    <button type="button" className="cv-preference" aria-label={audioOn ? "Pause terminal soundtrack" : "Play terminal soundtrack"}
      title={(audioOn ? "Pause " : "Play ") + TERMINAL_SCORE_NAME + " — original terminal score"} aria-pressed={audioOn}
      onClick={() => void toggleAudio()}>
      <span><Icon kind={audioOn ? "pause" : "play"}/></span>
    </button>
    {audio === "unavailable" && <span className="sr-only" role="status">The soundtrack could not play in this browser.</span>}
  </div>;
}
