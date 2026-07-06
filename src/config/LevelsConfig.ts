export interface LevelConfig {
  level: number;
  targetTime: number;
  idealAddRows: { min: number; max: number };
  matchDensity: number;
  decoyRatio: number;
  isReliefLevel: boolean;
  rescueThreshold: number;
}

// Sawtooth Difficulty Curve Config
// Levels 1-5: difficulty increases
// Level 6: RELIEF (drops to ~Level 3 difficulty)
// Levels 7-10: difficulty ramps up again, peaking higher
// Level 11: RELIEF
// Levels 12-15: ramps up
// Level 16: RELIEF
// Levels 17-20: ramps up to peak

export const MAX_ADD_ROWS_PER_LEVEL = 6;

export const LEVEL_CONFIGS: Record<number, LevelConfig> = {
  // === WAVE 1: Levels 1-5 (increasing) ===
  1:  { level: 1,  targetTime: 45,   idealAddRows: { min: 1, max: 1 }, matchDensity: 0.70, decoyRatio: 0.05, isReliefLevel: false, rescueThreshold: 2 },
  2:  { level: 2,  targetTime: 65,   idealAddRows: { min: 1, max: 2 }, matchDensity: 0.66, decoyRatio: 0.08, isReliefLevel: false, rescueThreshold: 2 },
  3:  { level: 3,  targetTime: 90,   idealAddRows: { min: 2, max: 3 }, matchDensity: 0.62, decoyRatio: 0.10, isReliefLevel: false, rescueThreshold: 3 },
  4:  { level: 4,  targetTime: 120,  idealAddRows: { min: 2, max: 3 }, matchDensity: 0.58, decoyRatio: 0.13, isReliefLevel: false, rescueThreshold: 3 },
  5:  { level: 5,  targetTime: 150,  idealAddRows: { min: 2, max: 3 }, matchDensity: 0.54, decoyRatio: 0.16, isReliefLevel: false, rescueThreshold: 3 },

  // === WAVE 1 RELIEF: Level 6 (drops to ~Level 3 difficulty) ===
  6:  { level: 6,  targetTime: 90,   idealAddRows: { min: 2, max: 4 }, matchDensity: 0.64, decoyRatio: 0.09, isReliefLevel: true,  rescueThreshold: 3 },

  // === WAVE 2: Levels 7-10 (increasing, peaking higher than Level 5) ===
  7:  { level: 7,  targetTime: 110,  idealAddRows: { min: 2, max: 3 }, matchDensity: 0.56, decoyRatio: 0.15, isReliefLevel: false, rescueThreshold: 3 },
  8:  { level: 8,  targetTime: 140,  idealAddRows: { min: 2, max: 4 }, matchDensity: 0.52, decoyRatio: 0.18, isReliefLevel: false, rescueThreshold: 3 },
  9:  { level: 9,  targetTime: 170,  idealAddRows: { min: 3, max: 4 }, matchDensity: 0.48, decoyRatio: 0.21, isReliefLevel: false, rescueThreshold: 4 },
  10: { level: 10, targetTime: 200,  idealAddRows: { min: 3, max: 4 }, matchDensity: 0.45, decoyRatio: 0.24, isReliefLevel: false, rescueThreshold: 4 },

  // === WAVE 2 RELIEF: Level 11 (drops to ~Level 4 difficulty) ===
  11: { level: 11, targetTime: 110,  idealAddRows: { min: 2, max: 4 }, matchDensity: 0.60, decoyRatio: 0.11, isReliefLevel: true,  rescueThreshold: 4 },

  // === WAVE 3: Levels 12-15 (increasing, peaking higher than Level 10) ===
  12: { level: 12, targetTime: 140,  idealAddRows: { min: 3, max: 4 }, matchDensity: 0.52, decoyRatio: 0.18, isReliefLevel: false, rescueThreshold: 4 },
  13: { level: 13, targetTime: 170,  idealAddRows: { min: 3, max: 5 }, matchDensity: 0.48, decoyRatio: 0.22, isReliefLevel: false, rescueThreshold: 4 },
  14: { level: 14, targetTime: 200,  idealAddRows: { min: 3, max: 5 }, matchDensity: 0.44, decoyRatio: 0.25, isReliefLevel: false, rescueThreshold: 5 },
  15: { level: 15, targetTime: 230,  idealAddRows: { min: 4, max: 5 }, matchDensity: 0.42, decoyRatio: 0.27, isReliefLevel: false, rescueThreshold: 5 },

  // === WAVE 3 RELIEF: Level 16 (drops to ~Level 5 difficulty) ===
  16: { level: 16, targetTime: 130,  idealAddRows: { min: 3, max: 5 }, matchDensity: 0.56, decoyRatio: 0.14, isReliefLevel: true,  rescueThreshold: 5 },

  // === WAVE 4: Levels 17-20 (increasing to peak) ===
  17: { level: 17, targetTime: 160,  idealAddRows: { min: 3, max: 5 }, matchDensity: 0.48, decoyRatio: 0.22, isReliefLevel: false, rescueThreshold: 5 },
  18: { level: 18, targetTime: 190,  idealAddRows: { min: 4, max: 5 }, matchDensity: 0.44, decoyRatio: 0.25, isReliefLevel: false, rescueThreshold: 5 },
  19: { level: 19, targetTime: 220,  idealAddRows: { min: 4, max: 5 }, matchDensity: 0.42, decoyRatio: 0.27, isReliefLevel: false, rescueThreshold: 6 },
  20: { level: 20, targetTime: 250,  idealAddRows: { min: 4, max: 6 }, matchDensity: 0.40, decoyRatio: 0.30, isReliefLevel: false, rescueThreshold: 6 },
};

export const MAX_LEVEL = 20;
export const BASE_ROWS = 3;
export const BASE_COLS = 9;
export const MAX_ROWS = 20;
export const VALUES: CellValue[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
export const SUM_TARGET = 10;
export const MATCH_TYPES: MatchType[] = ['same', 'sum10'];
export const DIRECTIONS: Direction[] = ['horizontal', 'vertical', 'diagonal', 'wrap'];

export type CellValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 0;
export type MatchType = 'same' | 'sum10';
export type Direction = 'horizontal' | 'vertical' | 'diagonal' | 'wrap';

export function getLevelConfig(level: number): LevelConfig {
  if (level <= MAX_LEVEL && LEVEL_CONFIGS[level]) {
    return LEVEL_CONFIGS[level];
  }

  const config: LevelConfig = {
    level,
    targetTime: Math.min(300 + (level - 20) * 15, 600),
    idealAddRows: { min: Math.min(4 + Math.floor((level - 20) / 5), 8), max: Math.min(6 + Math.floor((level - 20) / 3), 10) },
    matchDensity: Math.max(0.35, 0.42 - (level - 20) * 0.01),
    decoyRatio: Math.min(0.35, 0.30 + (level - 20) * 0.01),
    isReliefLevel: level % 5 === 0,
    rescueThreshold: Math.floor(level / 5) + 2,
  };

  return config;
}

export function generateDailySeed(level: number, date?: Date): number {
  const d = date || new Date();
  const dateKey = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  return ((level * 1000003) ^ (dateKey * 10007) ^ 0x9e3779b9) >>> 0;
}