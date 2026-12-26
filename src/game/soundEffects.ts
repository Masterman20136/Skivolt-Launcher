// Zero-dependency procedural Web Audio API sound effects styled like classic voxel games

let audioCtx: AudioContext | null = null;
let muted = false;

export function setSoundsMuted(value: boolean): void {
  muted = value;
}

export function isSoundsMuted(): boolean {
  return muted;
}

function getContext(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType = 'triangle'
): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + durationSec);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  } catch {
    // Audio playback blocked or unavailable
  }
}

export function playBlockBreakSound(kind: 'stone' | 'wood' | 'soft' = 'soft'): void {
  if (kind === 'stone') {
    playTone(210, 92, 0.09, 0.09, 'square');
    playTone(135, 65, 0.11, 0.07, 'triangle');
  } else if (kind === 'wood') {
    playTone(190, 88, 0.085, 0.1, 'triangle');
  } else {
    playTone(155, 68, 0.08, 0.085, 'sine');
  }
}

export function playBlockPlaceSound(kind: 'stone' | 'wood' | 'soft' = 'soft'): void {
  if (kind === 'stone') {
    playTone(160, 230, 0.07, 0.08, 'triangle');
  } else if (kind === 'wood') {
    playTone(185, 270, 0.065, 0.085, 'triangle');
  } else {
    playTone(125, 195, 0.065, 0.075, 'sine');
  }
}

export function playPickSound(): void {
  playTone(380, 520, 0.055, 0.05, 'sine');
}

export function playStepSound(): void {
  playTone(95 + Math.random() * 22, 58, 0.055, 0.032, 'triangle');
}
