import Phaser from 'phaser';
import type { EnemyDef, Point } from './types';

export class Enemy extends Phaser.GameObjects.Container {
  def: EnemyDef;
  hp: number;
  maxHp: number;
  path: Point[];
  pathIndex = 1;
  speed: number;
  reachedEnd = false;
  isDead = false;

  private shape: Phaser.GameObjects.Arc;
  private hpBarBg: Phaser.GameObjects.Rectangle;
  private hpBarFg: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, def: EnemyDef, path: Point[]) {
    super(scene, path[0].x, path[0].y);
    this.def = def;
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.speed = def.speed;
    this.path = path;

    this.shape = scene.add.circle(0, 0, def.radius, def.color);
    this.hpBarBg = scene.add.rectangle(0, -def.radius - 10, 28, 5, 0x000000, 0.5);
    this.hpBarFg = scene.add.rectangle(0, -def.radius - 10, 28, 5, 0x4caf50);
    this.add([this.shape, this.hpBarBg, this.hpBarFg]);

    scene.add.existing(this);
  }

  update(deltaMs: number) {
    if (this.isDead || this.reachedEnd) return;
    const target = this.path[this.pathIndex];
    if (!target) {
      this.reachedEnd = true;
      return;
    }
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const moveDist = (this.speed * deltaMs) / 1000;

    if (dist <= moveDist) {
      this.x = target.x;
      this.y = target.y;
      this.pathIndex++;
      if (this.pathIndex >= this.path.length) {
        this.reachedEnd = true;
      }
    } else {
      this.x += (dx / dist) * moveDist;
      this.y += (dy / dist) * moveDist;
    }
  }

  takeDamage(amount: number) {
    this.hp -= amount;
    const ratio = Math.max(this.hp / this.maxHp, 0);
    this.hpBarFg.width = 28 * ratio;
    if (this.hp <= 0 && !this.isDead) {
      this.isDead = true;
    }
  }
}
