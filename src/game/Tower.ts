import Phaser from 'phaser';
import type { TowerDef } from './types';
import type { Enemy } from './Enemy';
import { Projectile } from './Projectile';
import { sound } from './SoundManager';

export class Tower extends Phaser.GameObjects.Container {
  def: TowerDef;
  level = 1;
  damage: number;
  range: number;
  fireRate: number;
  cooldown = 0;
  gridX: number;
  gridY: number;
  totalInvested: number;

  private rangeCircle: Phaser.GameObjects.Arc;
  private shape: Phaser.GameObjects.Arc;
  private levelText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, gridX: number, gridY: number, def: TowerDef) {
    super(scene, x, y);
    this.def = def;
    this.gridX = gridX;
    this.gridY = gridY;
    this.damage = def.damage;
    this.range = def.range;
    this.fireRate = def.fireRate;
    this.totalInvested = def.cost;

    this.rangeCircle = scene.add.circle(0, 0, def.range, 0xffffff, 0.08);
    this.rangeCircle.setStrokeStyle(1, 0xffffff, 0.25);
    this.rangeCircle.setVisible(false);

    this.shape = scene.add.circle(0, 0, 22, def.color);
    this.shape.setStrokeStyle(2, 0xffffff, 0.6);
    this.levelText = scene.add.text(0, 0, '1', { fontSize: '14px', color: '#ffffff' }).setOrigin(0.5);

    this.add([this.rangeCircle, this.shape, this.levelText]);
    scene.add.existing(this);
    this.setSize(44, 44);
  }

  setRangeVisible(visible: boolean) {
    this.rangeCircle.setVisible(visible);
  }

  upgrade(): number {
    const cost = this.upgradeCost();
    this.level++;
    this.damage = Math.round(this.damage * 1.45);
    this.range = Math.round(this.range * 1.08);
    this.rangeCircle.setRadius(this.range);
    this.fireRate = Math.max(150, Math.round(this.fireRate * 0.92));
    this.levelText.setText(String(this.level));
    this.totalInvested += cost;
    return cost;
  }

  upgradeCost(): number {
    return Math.round(this.def.cost * 0.75 * this.level);
  }

  sellValue(): number {
    return Math.round(this.totalInvested * 0.6);
  }

  update(deltaMs: number, enemies: Enemy[], spawnProjectile: (p: Projectile) => void) {
    this.cooldown -= deltaMs;
    if (this.cooldown > 0) return;

    let nearest: Enemy | null = null;
    let nearestDist = Infinity;
    for (const e of enemies) {
      if (e.isDead || e.reachedEnd) continue;
      const dx = e.x - this.x;
      const dy = e.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= this.range && dist < nearestDist) {
        nearest = e;
        nearestDist = dist;
      }
    }

    if (nearest) {
      this.cooldown = this.fireRate;
      const proj = new Projectile(
        this.scene,
        this.x,
        this.y,
        nearest,
        this.damage,
        this.def.projectileSpeed,
        this.def.color,
        (enemy, damage, splash) => {
          this.applyDamage(enemy, damage, splash, enemies);
        },
        this.def.splash,
      );
      spawnProjectile(proj);
      sound.shoot(this.def.splash ? 'sawtooth' : 'square');
    }
  }

  private applyDamage(enemy: Enemy, damage: number, splash: number | undefined, enemies: Enemy[]) {
    enemy.takeDamage(damage);
    sound.hit();
    if (splash) {
      for (const other of enemies) {
        if (other === enemy || other.isDead || other.reachedEnd) continue;
        const dx = other.x - enemy.x;
        const dy = other.y - enemy.y;
        if (Math.sqrt(dx * dx + dy * dy) <= splash) {
          other.takeDamage(Math.round(damage * 0.5));
        }
      }
    }
  }
}
