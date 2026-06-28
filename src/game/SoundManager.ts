type ToneShape = 'sine' | 'square' | 'triangle' | 'sawtooth';

interface ToneStep {
  freq: number;
  duration: number;
  shape?: ToneShape;
  delay?: number;
  gain?: number;
}

export class SoundManager {
  private ctx: AudioContext | null = null;
  private unlocked = false;

  private getContext(): AudioContext | null {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    return this.ctx;
  }

  unlock() {
    if (this.unlocked) return;
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume();
    }
    this.unlocked = true;
  }

  private playTone(step: ToneStep) {
    const ctx = this.getContext();
    if (!ctx) return;
    const startTime = ctx.currentTime + (step.delay ?? 0);
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = step.shape ?? 'sine';
    osc.frequency.setValueAtTime(step.freq, startTime);
    const peakGain = step.gain ?? 0.15;
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + step.duration);
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + step.duration + 0.02);
  }

  private playSequence(steps: ToneStep[]) {
    let cursor = 0;
    for (const step of steps) {
      this.playTone({ ...step, delay: cursor });
      cursor += step.duration;
    }
  }

  shoot(shape: ToneShape = 'square') {
    this.playTone({ freq: 620, duration: 0.06, shape, gain: 0.08 });
  }

  hit() {
    this.playTone({ freq: 180, duration: 0.05, shape: 'triangle', gain: 0.1 });
  }

  enemyDeath() {
    this.playSequence([
      { freq: 520, duration: 0.05, shape: 'square', gain: 0.1 },
      { freq: 780, duration: 0.08, shape: 'square', gain: 0.08 },
    ]);
  }

  placeTower() {
    this.playSequence([
      { freq: 300, duration: 0.05, shape: 'triangle', gain: 0.12 },
      { freq: 460, duration: 0.07, shape: 'triangle', gain: 0.12 },
    ]);
  }

  upgradeTower() {
    this.playSequence([
      { freq: 440, duration: 0.06, shape: 'triangle', gain: 0.12 },
      { freq: 660, duration: 0.06, shape: 'triangle', gain: 0.12 },
      { freq: 880, duration: 0.08, shape: 'triangle', gain: 0.1 },
    ]);
  }

  lifeLost() {
    this.playTone({ freq: 110, duration: 0.25, shape: 'sawtooth', gain: 0.15 });
  }

  waveStart() {
    this.playSequence([
      { freq: 392, duration: 0.08, shape: 'square', gain: 0.1 },
      { freq: 523, duration: 0.12, shape: 'square', gain: 0.1 },
    ]);
  }

  waveClear() {
    this.playSequence([
      { freq: 523, duration: 0.09, shape: 'triangle', gain: 0.12 },
      { freq: 659, duration: 0.09, shape: 'triangle', gain: 0.12 },
      { freq: 784, duration: 0.14, shape: 'triangle', gain: 0.12 },
    ]);
  }

  victory() {
    this.playSequence([
      { freq: 523, duration: 0.12, shape: 'triangle', gain: 0.14 },
      { freq: 659, duration: 0.12, shape: 'triangle', gain: 0.14 },
      { freq: 784, duration: 0.12, shape: 'triangle', gain: 0.14 },
      { freq: 1047, duration: 0.25, shape: 'triangle', gain: 0.14 },
    ]);
  }

  gameOver() {
    this.playSequence([
      { freq: 220, duration: 0.18, shape: 'sawtooth', gain: 0.14 },
      { freq: 165, duration: 0.18, shape: 'sawtooth', gain: 0.14 },
      { freq: 110, duration: 0.3, shape: 'sawtooth', gain: 0.14 },
    ]);
  }
}

export const sound = new SoundManager();
