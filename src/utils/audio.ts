let audioCtx: AudioContext | null = null;

/**
 * Plays a gentle, muted wooden-bead click sound using Web Audio API.
 * Silently ignored if audio context is unavailable or blocked.
 */
export function playBeadClick(isMilestone = false): void {
  try {
    if (typeof window === 'undefined') return;
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = isMilestone ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(isMilestone ? 520 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(
      isMilestone ? 280 : 120,
      now + (isMilestone ? 0.16 : 0.045)
    );

    gain.gain.setValueAtTime(isMilestone ? 0.09 : 0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isMilestone ? 0.18 : 0.05));

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + (isMilestone ? 0.19 : 0.055));
  } catch {
    // Ignore audio errors gracefully
  }
}
