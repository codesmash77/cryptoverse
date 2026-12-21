"use client";

import { useEffect, useRef, useState } from "react";

type Theme = "dark" | "light";
type AudioState = "off" | "starting" | "playing" | "unavailable";
const THEME_KEY = "cryptoverse-theme";

// Original, procedural eight-bar synth score. No existing melody, samples or downloads.
const SCORE: ReadonlyArray<{ bass: number; pad: readonly number[]; glass: readonly (number | null)[] }> = [
  { bass: 36, pad: [48, 55, 62], glass: [72, null, 74, null, null, 67, 70, null] },
  { bass: 43, pad: [50, 55, 63], glass: [75, null, 72, null, 67, null, null, null] },
  { bass: 39, pad: [51, 58, 62], glass: [70, null, null, 74, 75, null, 77, null] },
  { bass: 34, pad: [46, 53, 60], glass: [77, null, 72, null, 70, null, null, null] },
  { bass: 36, pad: [48, 55, 63], glass: [72, null, 79, null, 75, null, 74, null] },
  { bass: 41, pad: [48, 53, 60], glass: [72, null, null, 68, 72, null, null, null] },
  { bass: 39, pad: [51, 55, 62], glass: [74, null, 75, null, null, 79, 77, null] },
  { bass: 43, pad: [50, 55, 65], glass: [77, null, 74, null, 70, null, null, null] },
];
const STEP = 60 / 78 / 2;
const FLOOR = 0.0001;
const hz = (note: number) => 440 * Math.pow(2, (note - 69) / 12);

function createSynth(context: AudioContext) {
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2300;
  filter.Q.value = 0.25;

  const master = context.createGain();
  master.gain.value = 0.11;
  filter.connect(master);
  const delay = context.createDelay(1);
  delay.delayTime.value = STEP * 0.76;
  const wet = context.createGain();
  wet.gain.value = 0.17;
  filter.connect(delay);
  delay.connect(wet).connect(master);
  master.connect(context.destination);

  let next = 0;
  let step = 0;
  let timer: number | undefined;

  function voice(
    midi: number, start: number, volume: number,
    attack: number, length: number,
    wave: OscillatorType, glass = false,
  ) {
    const frequency = hz(midi);
    const oscillator = context.createOscillator();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;

    const envelope = context.createGain();
    envelope.gain.setValueAtTime(FLOOR, start);
    envelope.gain.linearRampToValueAtTime(volume, start + attack);
    if (!glass && length > 2) {
      envelope.gain.linearRampToValueAtTime(volume * 0.65, start + length - 0.7);
    }
    envelope.gain.exponentialRampToValueAtTime(FLOOR, start + length);
    oscillator.connect(envelope).connect(filter);

    // A tiny decaying FM overtone gives the keyboard notes a glass-and-metal timbre.
    const modulator = glass ? context.createOscillator() : null;
    const depth = glass ? context.createGain() : null;
    if (modulator && depth) {
      modulator.frequency.value = frequency * 2.007;
      depth.gain.setValueAtTime(frequency * 0.8, start);
      depth.gain.exponentialRampToValueAtTime(FLOOR, start + 0.22);
      modulator.connect(depth).connect(oscillator.frequency);
      modulator.start(start);
      modulator.stop(start + length + 0.02);
    }

    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
      modulator?.disconnect();
      depth?.disconnect();
    };
  }

  function schedule() {
    // Resume from the current clock rather than playing a burst after a suspended tab.
    if (next < context.currentTime) next = context.currentTime + 0.035;
    while (next < context.currentTime + 0.15) {
      const index = step % 8;
      const bar = SCORE[Math.floor(step / 8) % SCORE.length];
      if (index === 0) {
        for (const note of bar.pad) voice(note, next, 0.027, 0.29, STEP * 8.9, "sine");
      }
      if (index === 0 || index === 3 || index === 5) {
        voice(bar.bass + (index === 3 ? 12 : 0), next, 0.14, 0.018, 0.54, "triangle");
      }
      const note = bar.glass[index];
      if (note !== null) voice(note, next, 0.105, 0.021, 1.05, "sine", true);
      next += STEP;
      step += 1;
    }
  }

  return {
    start() {
      next = context.currentTime + 0.038;
      schedule();
      timer = window.setInterval(schedule, 60);
    },
    stop() {
      if (timer !== undefined) window.clearInterval(timer);
      master.gain.value = 0;
      master.disconnect();
      void context.close().catch(() => {});
    },
  };
}

function Icon({ kind }: { kind: "sun" | "moon" | "play" | "pause" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === "sun" ? <><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></>
      : kind === "moon" ? <path d="M21 13.4A9 9 0 0 1 10.6 3a9 9 0 1 0 10.4 10.4Z"/>
      : kind === "pause" ? <path d="M9 5v14m6-14v14"/>
      : <path d="M10 18V5l10-2v13M10 18c0 1.1-1.25 2-2.8 2s-2.8-.9-2.8-2 1.25-2 2.8-2 2.8.9 2.8 2Zm10-2c0 1.1-1.25 2-2.8 2s-2.8-.9-2.8-2 1.25-2 2.8-2 2.8.9 2.8 2Z"/>}
  </svg>;
}

type Synth = ReturnType<typeof createSynth>;

function applyTheme(next: Theme) {
  const root = document.documentElement;
  root.dataset.cvTheme = next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "light" ? "#f1eff8" : "#101017");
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
    const stopWhenHidden = () => {
      if (document.visibilityState !== "hidden" || !active.current) return;
      active.current.stop();
      active.current = null;
      setAudio("off");
    };
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", stopWhenHidden);
      active.current?.stop();
      active.current = null;
    };
  }, []);

  function flipTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
    try { window.localStorage.setItem(THEME_KEY, next); } catch { /* the in-page choice still works */ }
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
      synth = createSynth(context);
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
      title={audioOn ? "Pause original synth instrumental" : "Play original synth instrumental"} aria-pressed={audioOn}
      onClick={() => void toggleAudio()}>
      <span><Icon kind={audioOn ? "pause" : "play"}/></span>
    </button>
    {audio === "unavailable" && <span className="sr-only" role="status">The soundtrack could not play in this browser.</span>}
  </div>;
}
