import Phaser from 'phaser';
import {
  GRID_SIZE,
  GRID_COLS,
  GRID_ROWS,
  GAME_WIDTH,
  TOP_BAR_HEIGHT,
  BOTTOM_BAR_HEIGHT,
  STARTING_GOLD,
  STARTING_LIFE,
  TOWER_DEFS,
  ENEMY_DEFS,
  WAVES,
  getPathPixels,
  getPathCells,
} from './config';
import { Enemy } from './Enemy';
import { Tower } from './Tower';
import { Projectile } from './Projectile';
import { WaveManager } from './WaveManager';
import { sound } from './SoundManager';

export class GameScene extends Phaser.Scene {
  private gold = STARTING_GOLD;
  private life = STARTING_LIFE;
  private pathPixels = getPathPixels();
  private blockedCells = new Set<string>();
  private occupiedCells = new Set<string>();

  private enemies: Enemy[] = [];
  private towers: Tower[] = [];
  private projectiles: Projectile[] = [];
  private waveManager = new WaveManager(WAVES);

  private selectedBuildKey: string | null = null;
  private selectedTower: Tower | null = null;
  private ghostTower: Phaser.GameObjects.Arc | null = null;

  private goldText!: Phaser.GameObjects.Text;
  private lifeText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private buildButtons: { key: string; bg: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text }[] = [];
  private startWaveBtn!: Phaser.GameObjects.Rectangle;
  private startWaveLabel!: Phaser.GameObjects.Text;
  private upgradePanel!: Phaser.GameObjects.Container;
  private gameOver = false;
  private waveClearedPending = false;
  private paused = false;
  private speedMultiplier = 1;
  private readonly speedSteps = [1, 2, 3];
  private pauseBtn!: Phaser.GameObjects.Rectangle;
  private pauseLabel!: Phaser.GameObjects.Text;
  private speedBtn!: Phaser.GameObjects.Rectangle;
  private speedLabel!: Phaser.GameObjects.Text;

  constructor() {
    super('GameScene');
  }

  create() {
    for (const cell of getPathCells()) {
      this.blockedCells.add(`${cell.x},${cell.y}`);
    }

    this.drawGrid();
    this.drawPath();
    this.buildTopBar();
    this.buildBottomBar();
    this.buildUpgradePanel();

    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.once('pointerdown', () => sound.unlock());
  }

  update(_time: number, delta: number) {
    if (this.gameOver || this.paused) return;

    const scaledDelta = delta * this.speedMultiplier;

    for (const enemy of [...this.enemies]) {
      enemy.update(scaledDelta);
      if (enemy.reachedEnd) {
        this.life -= 1;
        sound.lifeLost();
        this.removeEnemy(enemy);
        this.updateHud();
        if (this.life <= 0) {
          this.triggerGameOver();
          return;
        }
      } else if (enemy.isDead) {
        this.gold += enemy.def.reward;
        sound.enemyDeath();
        this.removeEnemy(enemy);
        this.updateHud();
      }
    }

    for (const tower of this.towers) {
      tower.update(scaledDelta, this.enemies, (p) => this.projectiles.push(p));
    }

    for (const proj of [...this.projectiles]) {
      proj.update(scaledDelta);
      if (proj.dead) {
        this.projectiles = this.projectiles.filter((p) => p !== proj);
      }
    }

    const finishedDispatch = this.waveManager.update(scaledDelta, (enemyKey) => this.spawnEnemy(enemyKey));
    if (finishedDispatch) {
      this.waveClearedPending = true;
    }
    if (this.waveClearedPending && this.enemies.length === 0) {
      this.waveClearedPending = false;
      this.onWaveCleared();
    }
  }

  // ---------- Setup helpers ----------

  private drawGrid() {
    const g = this.add.graphics();
    g.lineStyle(1, 0xffffff, 0.06);
    for (let c = 0; c <= GRID_COLS; c++) {
      g.lineBetween(c * GRID_SIZE, TOP_BAR_HEIGHT, c * GRID_SIZE, TOP_BAR_HEIGHT + GRID_ROWS * GRID_SIZE);
    }
    for (let r = 0; r <= GRID_ROWS; r++) {
      g.lineBetween(0, TOP_BAR_HEIGHT + r * GRID_SIZE, GAME_WIDTH, TOP_BAR_HEIGHT + r * GRID_SIZE);
    }
  }

  private drawPath() {
    const g = this.add.graphics();
    g.fillStyle(0x33414f, 1);
    for (const cell of getPathCells()) {
      g.fillRect(cell.x * GRID_SIZE, cell.y * GRID_SIZE + TOP_BAR_HEIGHT, GRID_SIZE, GRID_SIZE);
    }
    g.lineStyle(4, 0x546e7a, 1);
    g.beginPath();
    g.moveTo(this.pathPixels[0].x, this.pathPixels[0].y);
    for (const p of this.pathPixels.slice(1)) g.lineTo(p.x, p.y);
    g.strokePath();

    this.add.circle(this.pathPixels[0].x, this.pathPixels[0].y, 14, 0x66bb6a);
    const last = this.pathPixels[this.pathPixels.length - 1];
    this.add.circle(last.x, last.y, 14, 0xef5350);
  }

  private buildTopBar() {
    this.add.rectangle(0, 0, GAME_WIDTH, TOP_BAR_HEIGHT, 0x1b1f24).setOrigin(0, 0);
    this.goldText = this.add.text(16, 16, '', { fontSize: '22px', color: '#ffd54f' });
    this.lifeText = this.add.text(16, 50, '', { fontSize: '20px', color: '#ef5350' });
    this.waveText = this.add.text(GAME_WIDTH - 16, 16, '', { fontSize: '20px', color: '#ffffff' }).setOrigin(1, 0);

    const btnSize = 36;
    const btnY = 50;
    const speedX = GAME_WIDTH - 16 - btnSize / 2;
    const pauseX = speedX - btnSize - 10;

    this.pauseBtn = this.add
      .rectangle(pauseX, btnY, btnSize, btnSize, 0x37474f)
      .setStrokeStyle(1, 0xffffff, 0.3)
      .setInteractive({ useHandCursor: true });
    this.pauseLabel = this.add.text(pauseX, btnY, '⏸', { fontSize: '16px', color: '#ffffff' }).setOrigin(0.5);
    this.pauseBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.togglePause();
    });

    this.speedBtn = this.add
      .rectangle(speedX, btnY, btnSize, btnSize, 0x37474f)
      .setStrokeStyle(1, 0xffffff, 0.3)
      .setInteractive({ useHandCursor: true });
    this.speedLabel = this.add.text(speedX, btnY, '1x', { fontSize: '14px', color: '#ffffff' }).setOrigin(0.5);
    this.speedBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.cycleSpeed();
    });

    this.updateHud();
  }

  private buildBottomBar() {
    const y = TOP_BAR_HEIGHT + GRID_ROWS * GRID_SIZE;
    this.add.rectangle(0, y, GAME_WIDTH, BOTTOM_BAR_HEIGHT, 0x1b1f24).setOrigin(0, 0);

    const keys = Object.keys(TOWER_DEFS);
    const btnW = 130;
    const btnH = 90;
    const gap = 14;
    const startX = 16;

    keys.forEach((key, i) => {
      const def = TOWER_DEFS[key];
      const bx = startX + i * (btnW + gap);
      const by = y + 14;
      const bg = this.add.rectangle(bx, by, btnW, btnH, 0x2c333a).setOrigin(0, 0).setStrokeStyle(2, def.color);
      bg.setInteractive({ useHandCursor: true });
      const label = this.add.text(bx + btnW / 2, by + btnH / 2, `${def.name}\n${def.cost}G`, {
        fontSize: '15px',
        color: '#ffffff',
        align: 'center',
      }).setOrigin(0.5);

      bg.on('pointerdown', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
        event.stopPropagation();
        this.selectBuild(key);
      });

      this.buildButtons.push({ key, bg, label });
    });

    const waveBtnW = 150;
    const waveBtnX = GAME_WIDTH - waveBtnW - 16;
    this.startWaveBtn = this.add
      .rectangle(waveBtnX, y + 14, waveBtnW, btnH, 0x2e7d32)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.startWaveLabel = this.add
      .text(waveBtnX + waveBtnW / 2, y + 14 + btnH / 2, '웨이브 시작', { fontSize: '16px', color: '#ffffff' })
      .setOrigin(0.5);
    this.startWaveBtn.on('pointerdown', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.startWave();
    });
  }

  private buildUpgradePanel() {
    this.upgradePanel = this.add.container(0, 0).setVisible(false).setDepth(50);
    const bg = this.add.rectangle(0, 0, GAME_WIDTH - 40, 150, 0x263238, 0.97).setStrokeStyle(2, 0xffffff, 0.3);
    const title = this.add.text(0, -55, '', { fontSize: '18px', color: '#ffffff' }).setOrigin(0.5).setName('title');
    const upgradeBtn = this.add.rectangle(-110, 35, 160, 50, 0x1565c0).setInteractive({ useHandCursor: true }).setName('upgradeBtn');
    const upgradeLabel = this.add.text(-110, 35, '', { fontSize: '15px', color: '#fff' }).setOrigin(0.5).setName('upgradeLabel');
    const sellBtn = this.add.rectangle(110, 35, 160, 50, 0xb71c1c).setInteractive({ useHandCursor: true }).setName('sellBtn');
    const sellLabel = this.add.text(110, 35, '', { fontSize: '15px', color: '#fff' }).setOrigin(0.5).setName('sellLabel');

    upgradeBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.upgradeSelectedTower();
    });
    sellBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.sellSelectedTower();
    });

    this.upgradePanel.add([bg, title, upgradeBtn, upgradeLabel, sellBtn, sellLabel]);
    this.upgradePanel.setPosition(GAME_WIDTH / 2, TOP_BAR_HEIGHT + GRID_ROWS * GRID_SIZE - 90);
  }

  // ---------- Interaction ----------

  private selectBuild(key: string) {
    this.deselectTower();
    this.selectedBuildKey = this.selectedBuildKey === key ? null : key;
    this.buildButtons.forEach((b) => {
      b.bg.setFillStyle(b.key === this.selectedBuildKey ? 0x455a64 : 0x2c333a);
    });
    if (this.ghostTower) {
      this.ghostTower.destroy();
      this.ghostTower = null;
    }
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer) {
    if (this.gameOver) return;
    const gridY = Math.floor((pointer.y - TOP_BAR_HEIGHT) / GRID_SIZE);
    const gridX = Math.floor(pointer.x / GRID_SIZE);
    const inGrid =
      pointer.y >= TOP_BAR_HEIGHT &&
      pointer.y < TOP_BAR_HEIGHT + GRID_ROWS * GRID_SIZE &&
      gridX >= 0 &&
      gridX < GRID_COLS;

    if (!inGrid) {
      this.deselectTower();
      return;
    }

    const cellKey = `${gridX},${gridY}`;

    if (this.selectedBuildKey) {
      this.tryPlaceTower(gridX, gridY, cellKey);
      return;
    }

    const existing = this.towers.find((t) => t.gridX === gridX && t.gridY === gridY);
    if (existing) {
      this.selectTower(existing);
    } else {
      this.deselectTower();
    }
  }

  private tryPlaceTower(gridX: number, gridY: number, cellKey: string) {
    if (!this.selectedBuildKey) return;
    if (this.blockedCells.has(cellKey) || this.occupiedCells.has(cellKey)) {
      return;
    }
    const def = TOWER_DEFS[this.selectedBuildKey];
    if (this.gold < def.cost) return;

    this.gold -= def.cost;
    const px = gridX * GRID_SIZE + GRID_SIZE / 2;
    const py = gridY * GRID_SIZE + GRID_SIZE / 2 + TOP_BAR_HEIGHT;
    const tower = new Tower(this, px, py, gridX, gridY, def);
    this.towers.push(tower);
    this.occupiedCells.add(cellKey);
    sound.placeTower();
    this.updateHud();
  }

  private selectTower(tower: Tower) {
    this.selectedTower = tower;
    tower.setRangeVisible(true);
    this.towers.forEach((t) => {
      if (t !== tower) t.setRangeVisible(false);
    });
    this.refreshUpgradePanel();
    this.upgradePanel.setVisible(true);
  }

  private deselectTower() {
    this.selectedTower = null;
    this.towers.forEach((t) => t.setRangeVisible(false));
    this.upgradePanel.setVisible(false);
  }

  private refreshUpgradePanel() {
    if (!this.selectedTower) return;
    const t = this.selectedTower;
    const title = this.upgradePanel.getByName('title') as Phaser.GameObjects.Text;
    const upgradeLabel = this.upgradePanel.getByName('upgradeLabel') as Phaser.GameObjects.Text;
    const sellLabel = this.upgradePanel.getByName('sellLabel') as Phaser.GameObjects.Text;
    title.setText(`${t.def.name} Lv.${t.level}  DMG ${t.damage} / RNG ${t.range}`);
    upgradeLabel.setText(`업그레이드\n${t.upgradeCost()}G`);
    sellLabel.setText(`판매\n+${t.sellValue()}G`);
  }

  private upgradeSelectedTower() {
    if (!this.selectedTower) return;
    const cost = this.selectedTower.upgradeCost();
    if (this.gold < cost) return;
    this.gold -= cost;
    this.selectedTower.upgrade();
    sound.upgradeTower();
    this.updateHud();
    this.refreshUpgradePanel();
  }

  private sellSelectedTower() {
    if (!this.selectedTower) return;
    const t = this.selectedTower;
    this.gold += t.sellValue();
    this.occupiedCells.delete(`${t.gridX},${t.gridY}`);
    this.towers = this.towers.filter((tower) => tower !== t);
    t.destroy();
    this.deselectTower();
    this.updateHud();
  }

  // ---------- Game flow ----------

  private spawnEnemy(enemyKey: string) {
    const def = ENEMY_DEFS[enemyKey];
    const enemy = new Enemy(this, def, this.pathPixels);
    this.enemies.push(enemy);
  }

  private removeEnemy(enemy: Enemy) {
    this.enemies = this.enemies.filter((e) => e !== enemy);
    enemy.destroy();
  }

  private togglePause() {
    if (this.gameOver) return;
    this.paused = !this.paused;
    this.pauseLabel.setText(this.paused ? '▶' : '⏸');
    this.pauseBtn.setFillStyle(this.paused ? 0x455a64 : 0x37474f);
  }

  private cycleSpeed() {
    if (this.gameOver) return;
    const idx = this.speedSteps.indexOf(this.speedMultiplier);
    this.speedMultiplier = this.speedSteps[(idx + 1) % this.speedSteps.length];
    this.speedLabel.setText(`${this.speedMultiplier}x`);
    this.speedBtn.setFillStyle(this.speedMultiplier > 1 ? 0x455a64 : 0x37474f);
  }

  private startWave() {
    if (this.waveManager.active || this.gameOver) return;
    if (!this.waveManager.hasNextWave()) return;
    this.waveManager.startNextWave();
    this.startWaveBtn.setFillStyle(0x555555);
    this.startWaveLabel.setText('진행 중...');
    sound.waveStart();
    this.updateHud();
  }

  private onWaveCleared() {
    this.updateHud();
    if (!this.waveManager.hasNextWave()) {
      this.triggerVictory();
      return;
    }
    sound.waveClear();
    this.startWaveBtn.setFillStyle(0x2e7d32);
    this.startWaveLabel.setText('다음 웨이브');
  }

  private updateHud() {
    this.goldText.setText(`골드: ${this.gold}`);
    this.lifeText.setText(`생명: ${this.life}`);
    const waveNum = this.waveManager.currentWaveIndex + 1;
    const total = WAVES.length;
    this.waveText.setText(`웨이브 ${Math.max(waveNum, 0)} / ${total}`);
  }

  private triggerGameOver() {
    this.gameOver = true;
    sound.gameOver();
    this.showOverlay('게임 오버', `${this.waveManager.currentWaveIndex + 1} 웨이브에서 패배했습니다.`, 0xb71c1c);
  }

  private triggerVictory() {
    this.gameOver = true;
    sound.victory();
    this.showOverlay('승리!', '모든 웨이브를 클리어했습니다.', 0x2e7d32);
  }

  private showOverlay(title: string, subtitle: string, color: number) {
    const cx = GAME_WIDTH / 2;
    const cy = TOP_BAR_HEIGHT + (GRID_ROWS * GRID_SIZE) / 2;
    const overlay = this.add.container(0, 0).setDepth(100);
    const bg = this.add.rectangle(0, 0, GAME_WIDTH, TOP_BAR_HEIGHT + GRID_ROWS * GRID_SIZE, 0x000000, 0.75).setOrigin(0, 0);
    const panel = this.add.rectangle(cx, cy, 360, 220, color, 0.95).setStrokeStyle(2, 0xffffff, 0.5);
    const titleText = this.add.text(cx, cy - 50, title, { fontSize: '32px', color: '#ffffff' }).setOrigin(0.5);
    const subText = this.add.text(cx, cy, subtitle, { fontSize: '16px', color: '#ffffff', align: 'center', wordWrap: { width: 320 } }).setOrigin(0.5);
    const retryBtn = this.add.rectangle(cx, cy + 70, 160, 50, 0x000000, 0.4).setStrokeStyle(2, 0xffffff).setInteractive({ useHandCursor: true });
    const retryLabel = this.add.text(cx, cy + 70, '다시 시작', { fontSize: '16px', color: '#ffffff' }).setOrigin(0.5);
    retryBtn.on('pointerdown', () => this.scene.restart());
    overlay.add([bg, panel, titleText, subText, retryBtn, retryLabel]);
  }
}
