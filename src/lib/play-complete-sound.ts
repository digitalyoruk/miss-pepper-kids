/** Loud completion chime for long-running panel tasks (browser only). */
export function playOptimizationCompleteSound(): void {
  if (typeof window === "undefined") return;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);

    const tones: { freq: number; at: number; dur: number }[] = [
      { freq: 880, at: 0, dur: 0.18 },
      { freq: 1108.73, at: 0.2, dur: 0.18 },
      { freq: 1318.51, at: 0.4, dur: 0.18 },
      { freq: 1760, at: 0.62, dur: 0.45 },
    ];

    const start = () => {
      for (const { freq, at, dur } of tones) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.value = freq;
        const t0 = ctx.currentTime + at;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.55, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      }

      window.setTimeout(() => {
        void ctx.close();
      }, 1500);
    };

    if (ctx.state === "suspended") {
      void ctx.resume().then(start);
    } else {
      start();
    }
  } catch {
    // ignore if autoplay blocked
  }
}
