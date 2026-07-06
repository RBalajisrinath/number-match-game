export type CellValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 0;
export type MatchType = 'same' | 'sum10';
export type Direction = 'horizontal' | 'vertical' | 'diagonal' | 'wrap';
export type CellState = 'active' | 'matched' | 'empty';

export const BASE_COLS = 9;
export const BASE_ROWS = 3;
export const SUM_TARGET = 10;

export interface Cell {
  value: CellValue;
  state: CellState;
  row: number;
  col: number;
  id: string;
  isNew?: boolean;
  selected?: boolean;
}

export interface Match {
  cells: [Cell, Cell];
  type: MatchType;
  direction: Direction;
}

export interface BoardState {
  grid: Cell[][];
  rows: number;
  cols: number;
  addRowsUsed: number;
  maxAddRows: number;
  matchesFound: number;
  totalMatches: number;
  addRowHistory: AddRowEvent[];
}

export interface AddRowEvent {
  addRowIndex: number;
  numbersAdded: CellValue[];
  matchesCreated: number;
  wasRescue: boolean;
  wasStragglerCleanup: boolean;
}

export interface LevelStats {
  level: number;
  startTime: number;
  endTime?: number;
  addRowsUsed: number;
  matchesFound: number;
  rescueTriggers: number;
  stragglerCleanups: number;
}

export interface GameConfig {
  level: number;
  seed: number;
  dailySeed: number;
  config: LevelConfig;
}

export interface LevelConfig {
  level: number;
  targetTime: number;
  idealAddRows: { min: number; max: number };
  matchDensity: number;
  decoyRatio: number;
  isReliefLevel: boolean;
  rescueThreshold: number;
}

export interface MatchResult {
  matches: Match[];
  clearedCells: Cell[];
  score: number;
}

export interface AddRowResult {
  newCells: Cell[];
  matchesCreated: Match[];
  isRescue: boolean;
  isStragglerCleanup: boolean;
  stragglersCleared: number;
}

export interface SolvabilityReport {
  isSolvable: boolean;
  estimatedMatches: number;
  estimatedTime: number;
  difficultyScore: number;
}