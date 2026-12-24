let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(freq: number, duration: number, type: OscillatorType, volume: number, delay = 0): void {
  const ac = getCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ac.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(volume, ac.currentTime + delay + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + delay + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime + delay);
  osc.stop(ac.currentTime + delay + duration + 0.02);
}

export function playFeedback(kind: 'correct' | 'wrong' | 'complete', enabled: boolean): void {
  if (!enabled) return;
  if (kind === 'correct') {
    tone(523.25, 0.11, 'sine', 0.08, 0);
    tone(659.25, 0.14, 'sine', 0.08, 0.06);
  } else if (kind === 'wrong') {
    tone(240, 0.12, 'triangle', 0.07, 0);
    tone(196, 0.16, 'triangle', 0.06, 0.07);
  } else {
    tone(523.25, 0.12, 'sine', 0.08, 0);
    tone(659.25, 0.12, 'sine', 0.08, 0.08);
    tone(783.99, 0.22, 'sine', 0.09, 0.16);
  }
}
