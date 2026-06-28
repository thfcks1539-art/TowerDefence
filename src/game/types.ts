export interface Point {
  x: number;
  y: number;
}

export interface TowerDef {
  key: string;
  name: string;
  cost: number;
  range: number;
  damage: number;
  fireRate: number; // ms between shots
  projectileSpeed: number;
  color: number;
  splash?: number; // splash radius, optional
}

export interface EnemyDef {
  key: string;
  name: string;
  hp: number;
  speed: number; // px per second
  reward: number;
  color: number;
  radius: number;
}

export interface WaveEntry {
  enemyKey: string;
  count: number;
  spawnInterval: number; // ms
}

export interface WaveDef {
  entries: WaveEntry[];
}
