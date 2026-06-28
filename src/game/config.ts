import type { EnemyDef, TowerDef, WaveDef, Point } from './types';

export const GRID_SIZE = 64;
export const GRID_COLS = 11;
export const GRID_ROWS = 16;
export const GAME_WIDTH = GRID_COLS * GRID_SIZE; // 704
export const GAME_HEIGHT = GRID_ROWS * GRID_SIZE; // 1024
export const TOP_BAR_HEIGHT = 100;
export const BOTTOM_BAR_HEIGHT = 160;

export const STARTING_GOLD = 150;
export const STARTING_LIFE = 20;

// Path waypoints in grid cell coordinates (col, row). Converted to px at runtime.
const rawPath: Point[] = [
  { x: 0, y: 2 },
  { x: 7, y: 2 },
  { x: 7, y: 5 },
  { x: 2, y: 5 },
  { x: 2, y: 9 },
  { x: 8, y: 9 },
  { x: 8, y: 13 },
  { x: 3, y: 13 },
  { x: 3, y: 15 },
];

export function getPathPixels(): Point[] {
  return rawPath.map((p) => ({
    x: p.x * GRID_SIZE + GRID_SIZE / 2,
    y: p.y * GRID_SIZE + GRID_SIZE / 2 + TOP_BAR_HEIGHT,
  }));
}

export function getPathCells(): Point[] {
  return rawPath;
}

export const TOWER_DEFS: Record<string, TowerDef> = {
  gunner: {
    key: 'gunner',
    name: '건너',
    cost: 50,
    range: 140,
    damage: 8,
    fireRate: 500,
    projectileSpeed: 500,
    color: 0x4fc3f7,
  },
  cannon: {
    key: 'cannon',
    name: '캐논',
    cost: 100,
    range: 110,
    damage: 18,
    fireRate: 1100,
    projectileSpeed: 380,
    color: 0xff8a65,
    splash: 60,
  },
  sniper: {
    key: 'sniper',
    name: '스나이퍼',
    cost: 140,
    range: 260,
    damage: 35,
    fireRate: 1400,
    projectileSpeed: 700,
    color: 0xba68c8,
  },
};

export const ENEMY_DEFS: Record<string, EnemyDef> = {
  grunt: {
    key: 'grunt',
    name: '그런트',
    hp: 40,
    speed: 80,
    reward: 5,
    color: 0xe57373,
    radius: 14,
  },
  tank: {
    key: 'tank',
    name: '탱커',
    hp: 140,
    speed: 45,
    reward: 12,
    color: 0x8d6e63,
    radius: 18,
  },
  runner: {
    key: 'runner',
    name: '러너',
    hp: 25,
    speed: 140,
    reward: 6,
    color: 0xfff176,
    radius: 11,
  },
};

export const WAVES: WaveDef[] = [
  { entries: [{ enemyKey: 'grunt', count: 6, spawnInterval: 800 }] },
  { entries: [{ enemyKey: 'grunt', count: 8, spawnInterval: 700 }] },
  {
    entries: [
      { enemyKey: 'grunt', count: 6, spawnInterval: 600 },
      { enemyKey: 'runner', count: 4, spawnInterval: 500 },
    ],
  },
  { entries: [{ enemyKey: 'tank', count: 4, spawnInterval: 1200 }] },
  {
    entries: [
      { enemyKey: 'grunt', count: 10, spawnInterval: 500 },
      { enemyKey: 'runner', count: 6, spawnInterval: 400 },
    ],
  },
  {
    entries: [
      { enemyKey: 'tank', count: 6, spawnInterval: 900 },
      { enemyKey: 'grunt', count: 8, spawnInterval: 500 },
    ],
  },
  {
    entries: [
      { enemyKey: 'runner', count: 14, spawnInterval: 300 },
      { enemyKey: 'tank', count: 3, spawnInterval: 1000 },
    ],
  },
  {
    entries: [
      { enemyKey: 'tank', count: 10, spawnInterval: 700 },
      { enemyKey: 'grunt', count: 12, spawnInterval: 400 },
      { enemyKey: 'runner', count: 10, spawnInterval: 350 },
    ],
  },
];
