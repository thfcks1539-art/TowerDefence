import type { WaveDef } from './types';

export class WaveManager {
  waves: WaveDef[];
  currentWaveIndex = -1;
  private spawnQueue: { enemyKey: string; delay: number }[] = [];
  private timer = 0;
  active = false;

  constructor(waves: WaveDef[]) {
    this.waves = waves;
  }

  get isLastWave() {
    return this.currentWaveIndex >= this.waves.length - 1;
  }

  hasNextWave() {
    return this.currentWaveIndex + 1 < this.waves.length;
  }

  startNextWave() {
    if (!this.hasNextWave()) return;
    this.currentWaveIndex++;
    const wave = this.waves[this.currentWaveIndex];
    this.spawnQueue = [];
    for (const entry of wave.entries) {
      for (let i = 0; i < entry.count; i++) {
        this.spawnQueue.push({ enemyKey: entry.enemyKey, delay: i * entry.spawnInterval });
      }
    }
    this.spawnQueue.sort((a, b) => a.delay - b.delay);
    this.timer = 0;
    this.active = true;
  }

  update(deltaMs: number, onSpawn: (enemyKey: string) => void): boolean {
    if (!this.active) return false;
    this.timer += deltaMs;
    while (this.spawnQueue.length > 0 && this.spawnQueue[0].delay <= this.timer) {
      const next = this.spawnQueue.shift()!;
      onSpawn(next.enemyKey);
    }
    if (this.spawnQueue.length === 0) {
      this.active = false;
      return true; // finished dispatching all spawns for this wave
    }
    return false;
  }
}
