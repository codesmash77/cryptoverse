// Neon Meridian — an original procedural score. No samples, network or runtime dependency.
export const TERMINAL_SCORE_NAME = "Neon Meridian";
export const SCORE_BPM = 98;
export const SCORE_STEP = 60 / SCORE_BPM / 4;
export const SCORE_STEPS = 256;
const EPSILON = 0.0001;
const HARMONY = [
  { root: 37, voicing: [49, 56, 59, 63, 64] }, // C# minor, added ninth
  { root: 33, voicing: [45, 52, 56, 59, 61] }, // A major, added ninth
  { root: 42, voicing: [54, 57, 61, 64, 68] }, // F# minor ninth
  { root: 35, voicing: [47, 54, 61, 64, 66] }, // B suspended second/fourth
  { root: 40, voicing: [52, 56, 59, 63, 66] }, // E major ninth
  { root: 30, voicing: [42, 49, 52, 57, 61] }, // F# minor seventh, lower register
  { root: 38, voicing: [50, 57, 61, 64, 68] }, // D major ninth, raised fourth
  { root: 35, voicing: [47, 54, 59, 62, 66] }, // B minor seventh
] as const;
// Bar voicings and motif are written for this 16-bar cue, not derived from a reference.
const SEQUENCE = [0, 0, 1, 7, 0, 2, 1, 3, 0, 4, 2, 6, 1, 7, 0, 0] as const;
const MOTIF: Readonly<Record<number, readonly [number, number, number][]>> = {
  1: [[4, 68, 3], [9, 71, 2], [12, 64, 3]],
  2: [[0, 66, 5], [7, 73, 2], [11, 68, 4]],
  4: [[1, 73, 3], [6, 71, 2], [10, 76, 4], [15, 70, 1]],
  5: [[0, 69, 4], [6, 66, 2], [10, 68, 4]],
  6: [[2, 76, 3], [7, 73, 3], [13, 71, 2]],
  7: [[1, 78, 4], [8, 76, 2], [12, 73, 3]],
  8: [[0, 73, 3], [5, 76, 2], [9, 80, 4], [15, 83, 1]],
  9: [[0, 81, 4], [6, 76, 2], [10, 78, 4]],
  10: [[1, 76, 3], [6, 81, 2], [10, 85, 4]],
  11: [[2, 83, 3], [7, 80, 3], [13, 76, 2]],
  12: [[0, 73, 5], [6, 76, 2], [10, 80, 4]],
  13: [[0, 78, 4], [6, 73, 2], [11, 71, 3]],
  14: [[2, 68, 4], [8, 64, 4], [13, 63, 2]],
  15: [[0, 64, 5], [9, 61, 4]],
};
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export function createMeridianMix(context: BaseAudioContext) {
  const mix = context.createGain();
  const master = context.createGain();
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -18;
  limiter.knee.value = 18;
  limiter.ratio.value = 3;
  limiter.attack.value = .006;
  limiter.release.value = .22;
  mix.connect(master).connect(limiter).connect(context.destination);
  master.gain.value = .67;

  const echo = context.createDelay(1);
  const feedback = context.createGain();
  const echoTone = context.createBiquadFilter();
  const echoStereo = context.createStereoPanner();
  const echoLevel = context.createGain();
  echo.delayTime.value = SCORE_STEP * 3;
  feedback.gain.value = .23;
  echoTone.type = "lowpass";
  echoTone.frequency.value = 1800;
  echoStereo.pan.value = .33;
  echoLevel.gain.value = .28;
  echo.connect(echoTone).connect(feedback).connect(echo);
  echoTone.connect(echoStereo).connect(echoLevel).connect(mix);

  // Seeded white noise is a percussion sound source, not a sampled recording.
  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const noiseData = noise.getChannelData(0);
  let noiseState = 72413;
  for (let i = 0; i < noiseData.length; i++) {
    noiseState = (Math.imul(noiseState, 1664525) + 1013904223) >>> 0;
    noiseData[i] = noiseState / 2147483648 - 1;
  }

  function envelope(when: number, amp: number, attack: number, hold: number, release: number) {
    const node = context.createGain();
    node.gain.setValueAtTime(EPSILON, when);
    node.gain.linearRampToValueAtTime(amp, when + attack);
    node.gain.setValueAtTime(amp, when + attack + hold);
    node.gain.exponentialRampToValueAtTime(EPSILON, when + attack + hold + release);
    return node;
  }

  function voice(note: number, when: number, amp: number, attack: number, hold: number, release: number,
    type: OscillatorType, cutoff: number, pan = 0, send = false, detune = 0) {
    const osc = context.createOscillator();
    const tone = context.createBiquadFilter();
    const stereo = context.createStereoPanner();
    osc.type = type;
    osc.frequency.value = hz(note);
    osc.detune.value = detune;
    tone.type = "lowpass";
    tone.frequency.value = cutoff;
    stereo.pan.value = pan;
    const gain = envelope(when, amp, attack, hold, release);
    osc.connect(tone).connect(gain).connect(stereo).connect(mix);
    if (send) gain.connect(echo);
    osc.start(when);
    osc.stop(when + attack + hold + release + .02);
    osc.onended = () => { osc.disconnect(); tone.disconnect(); gain.disconnect(); stereo.disconnect(); };
  }

  function kick(when: number, amp: number) {
    const osc = context.createOscillator();
    osc.frequency.setValueAtTime(124, when);
    osc.frequency.exponentialRampToValueAtTime(45, when + .12);
    const gain = envelope(when, amp, .007, .016, .23);
    osc.connect(gain).connect(mix);
    osc.start(when);
    osc.stop(when + .28);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }

  function hit(when: number, amp: number, frequency: number, duration: number, pan: number, metallic = false) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const stereo = context.createStereoPanner();
    source.buffer = noise;
    filter.type = metallic ? "highpass" : "bandpass";
    filter.Q.value = metallic ? .46 : .8;
    filter.frequency.value = frequency;
    stereo.pan.value = pan;
    const gain = envelope(when, amp, .004, .009, duration);
    source.connect(filter).connect(gain).connect(stereo).connect(mix);
    source.start(when, .13, duration + .025);
    source.onended = () => { source.disconnect(); filter.disconnect(); stereo.disconnect(); gain.disconnect(); };
  }

  function playStep(step: number, when: number) {
    const index = step % SCORE_STEPS;
    const bar = Math.floor(index / 16);
    const beat = index % 16;
    const chord = HARMONY[SEQUENCE[bar]];
    const apex = bar >= 8 && bar < 13;
    const building = bar >= 4 && bar < 14;
    const release = bar >= 14;

    if (beat === 0) {
      chord.voicing.forEach((note, i) => {
        // Wide filtered strings around a stable center; no wide bass phase tricks.
        const held = release ? SCORE_STEP * 10.5 : SCORE_STEP * 12.5;
        voice(note, when, (apex ? .059 : release ? .031 : .044) / (i > 2 ? 1.3 : 1),
          .3 + i * .043, held, .55, i % 2 ? "triangle" : "sawtooth",
          apex ? 1100 + i * 160 : 620 + i * 120, (i - 2) * .24, i > 2, i % 2 ? 4 : -4);
      });
      if (apex) voice(chord.root + 12, when, .054, .19, SCORE_STEP * 7, .55, "sawtooth", 530);
    }
    const pulse = apex ? [0, 2, 3, 6, 8, 10, 13, 15] : [0, 3, 6, 8, 11, 14];
    if ((!release && pulse.includes(beat)) || (release && [0, 6, 11].includes(beat))) {
      const root = chord.root + (beat === 11 || beat === 15 ? 12 : 0);
      const bend = beat === 0 || beat === 8;
      voice(root, when, bend ? .26 : .153, .012, SCORE_STEP * .47, .17, "triangle", 370, 0);
      if (building && bend) voice(root + 12, when + .017, .053, .01, .052, .11, "sawtooth", 550);
    }
    if ((bar !== 15 && beat === 0) || (!release && (beat === 8 || (apex && beat === 13)))) {
      kick(when, apex ? .40 : .30);
    }
    if (building && (beat === 4 || beat === 12)) {
      hit(when, apex ? .36 : .27, 1180, .14, -.07);
      voice(44, when + .007, .086, .004, .02, .13, "triangle", 800, -.02);
    }
    if ((!release && (beat % 4 === 2 || (apex && beat % 4 === 3))) || (bar === 14 && beat === 6)) {
      hit(when + .012, beat % 4 === 2 ? .20 : .105, 4900, apex ? .052 : .034, beat % 8 < 4 ? -.36 : .36, true);
    }
    if ([3, 7, 11].includes(bar) && [13, 14, 15].includes(beat)) {
      hit(when, .11 + (beat - 13) * .04, 2350, .10, (beat - 14) * .38);
    }
    if (building && [2, 5, 9, 14].includes(beat)) {
      const tone = chord.voicing[(beat + bar) % chord.voicing.length] + 12;
      voice(tone, when + .016, apex ? .052 : .033, .018, .035, .34, "sine", 3200,
        (beat % 2 ? -.42 : .35), true);
    }
    for (const [at, note, length] of MOTIF[bar] ?? []) {
      if (at !== beat) continue;
      const held = length * SCORE_STEP * .67;
      voice(note, when, apex ? .138 : release ? .063 : .095, .07, held, .29, "triangle", 2900, -.11, true);
      if (apex) voice(note - 12, when + .014, .051, .105, held, .31, "sawtooth", 1600, .18, true, 6);
    }
  }

  return {
    playStep,
    fade(when: number, seconds = .12) {
      master.gain.cancelScheduledValues(when);
      master.gain.setValueAtTime(master.gain.value, when);
      master.gain.linearRampToValueAtTime(0, when + seconds);
    },
  };
}

export function createTerminalScore(context: AudioContext) {
  const score = createMeridianMix(context);
  let timer: number | undefined;
  let next = 0;
  let step = 0;
  let stopped = false;

  function schedule() {
    if (stopped) return;
    if (next < context.currentTime) next = context.currentTime + .025;
    while (next < context.currentTime + .19) {
      score.playStep(step, next);
      next += SCORE_STEP;
      step = (step + 1) % SCORE_STEPS;
    }
  }

  return {
    start() {
      if (stopped || timer !== undefined) return;
      next = context.currentTime + .045;
      schedule();
      timer = window.setInterval(schedule, 44);
    },
    stop(immediate = false) {
      if (stopped) return;
      stopped = true;
      if (timer !== undefined) window.clearInterval(timer);
      if (!immediate && context.state === "running") {
        score.fade(context.currentTime);
        window.setTimeout(() => { void context.close().catch(() => {}); }, 150);
      } else {
        void context.close().catch(() => {});
      }
    },
  };
}
