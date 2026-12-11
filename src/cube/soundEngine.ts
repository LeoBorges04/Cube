import { MoveStep } from './types';

/**
 * Procedural Web Audio synthesizer modeled after a magnetic speedcube:
 * - Short ABS plastic friction burst (bandpass noise)
 * - Hollow cubie body "thock" (fast pitch-drop triangle oscillator)
 * - Crisp magnetic alignment snap (high-Q short click)
 * Double turns (180°) emit two rapid tactile clicks; cube rotations (x/y/z) emit a soft regrip thud.
 */
class SpeedcubeSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const len = Math.floor(this.ctx.sampleRate * 0.08);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  private triggerSingleClack(ctx: AudioContext, startTime: number, intensity = 1.0, pitchOffset = 1.0) {
    const jitter = (0.94 + Math.random() * 0.12) * pitchOffset;

    // Master envelope per click
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.28 * intensity, startTime);
    master.connect(ctx.destination);

    // 1. ABS plastic slide / friction noise
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2400 * jitter, startTime);
      filter.Q.setValueAtTime(2.2, startTime);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, startTime);
      nGain.gain.exponentialRampToValueAtTime(0.55, startTime + 0.004);
      nGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.028);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(master);

      noise.start(startTime);
      noise.stop(startTime + 0.035);
    }

    // 2. Cubie plastic body "thock"
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(340 * jitter, startTime);
    bodyOsc.frequency.exponentialRampToValueAtTime(125 * jitter, startTime + 0.024);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.001, startTime);
    bodyGain.gain.exponentialRampToValueAtTime(0.6, startTime + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.028);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(master);
    bodyOsc.start(startTime);
    bodyOsc.stop(startTime + 0.032);

    // 3. Magnetic snap click (tiny crisp high transient)
    const snapTime = startTime + 0.011;
    const snapOsc = ctx.createOscillator();
    snapOsc.type = 'sine';
    snapOsc.frequency.setValueAtTime(3100 * jitter, snapTime);
    snapOsc.frequency.exponentialRampToValueAtTime(1150 * jitter, snapTime + 0.009);

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.001, snapTime);
    snapGain.gain.exponentialRampToValueAtTime(0.32, snapTime + 0.0015);
    snapGain.gain.exponentialRampToValueAtTime(0.001, snapTime + 0.012);

    snapOsc.connect(snapGain);
    snapGain.connect(master);
    snapOsc.start(snapTime);
    snapOsc.stop(snapTime + 0.015);
  }

  private triggerRegripThud(ctx: AudioContext, startTime: number) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, startTime);
    osc.frequency.exponentialRampToValueAtTime(75, startTime + 0.035);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.11, startTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.045);
  }

  public playMoveStep(step: MoveStep, durationMs = 150) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const isPureRotation = step.moves.every(
      (m) => m.base === 'x' || m.base === 'y' || m.base === 'z'
    );

    if (isPureRotation) {
      this.triggerRegripThud(ctx, now);
      return;
    }

    const isWideOrSlice = step.moves.some(
      (m) => m.base.endsWith('w') || m.base === 'M' || m.base === 'E' || m.base === 'S'
    );
    const isSimultaneous = step.moves.length > 1;
    const hasDouble = step.moves.some((m) => Math.abs(m.quarterTurns) === 2);

    const pitchOffset = isWideOrSlice ? 0.88 : 1.0;
    const intensity = isSimultaneous ? 1.18 : 1.0;

    // Slight alignment feel: first clack immediate, second clack halfway through 180° turns
    this.triggerSingleClack(ctx, now, intensity, pitchOffset);

    if (hasDouble) {
      const gapSec = Math.min(0.14, Math.max(0.055, (durationMs * 0.48) / 1000));
      this.triggerSingleClack(ctx, now + gapSec, intensity * 0.92, pitchOffset * 1.04);
    } else if (isSimultaneous) {
      this.triggerSingleClack(ctx, now + 0.014, 0.72, 1.12);
    }
  }

  public playSolvedChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 soft triad
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.075, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }
}

export const soundEngine = new SpeedcubeSoundEngine();

