import Phaser from 'phaser';
import type { Enemy } from './Enemy';

export class Projectile extends Phaser.GameObjects.Arc {
  target: Enemy;
  speed: number;
  damage: number;
  splash?: number;
  onHit: (enemy: Enemy, damage: number, splash?: number) => void;
  dead = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    target: Enemy,
    damage: number,
    speed: number,
    color: number,
    onHit: (enemy: Enemy, damage: number, splash?: number) => void,
    splash?: number,
  ) {
    super(scene, x, y, 5, 0, 360, false, color);
    this.target = target;
    this.damage = damage;
    this.speed = speed;
    this.splash = splash;
    this.onHit = onHit;
    scene.add.existing(this);
  }

  update(deltaMs: number) {
    if (this.dead) return;
    if (this.target.isDead || !this.target.active) {
      this.dead = true;
      this.destroy();
      return;
    }
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const moveDist = (this.speed * deltaMs) / 1000;

    if (dist <= moveDist) {
      this.onHit(this.target, this.damage, this.splash);
      this.dead = true;
      this.destroy();
    } else {
      this.x += (dx / dist) * moveDist;
      this.y += (dy / dist) * moveDist;
    }
  }
}
