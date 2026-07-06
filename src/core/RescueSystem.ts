import { Cell, CellValue, Match, Direction, SUM_TARGET, BASE_COLS } from './Types';
import { SeededRandom } from './SeededRandom';
import { LevelConfig } from '../config/LevelsConfig';

export interface RescueResult {
  isRescue: boolean;
  rescueLevel: 'none' | 'soft' | 'hard';
  matchGuaranteed: boolean;
  matchChance: number;
  decoyReduction: number;
}

export class RescueSystem {
  private config: LevelConfig;
  private rng: SeededRandom;
  private cols: number;

  constructor(seed: number, config: LevelConfig, cols: number = BASE_COLS) {
    this.config = config;
    this.rng = new SeededRandom(seed);
    this.cols = cols;
  }

  checkRescueTrigger(
    addRowsUsed: number,
    consecutiveNoMatches: number,
    matchesFound: number
  ): RescueResult {
    let rescueLevel: 'none' | 'soft' | 'hard' = 'none';
    let matchGuaranteed = false;
    let matchChance = 0.5;
    let decoyReduction = 0;

    if (addRowsUsed >= 2 && consecutiveNoMatches >= 2) {
      rescueLevel = 'hard';
      matchGuaranteed = true;
      matchChance = 1.0;
      decoyReduction = 0.8;
    } else if (addRowsUsed >= 1 && consecutiveNoMatches >= 1) {
      rescueLevel = 'soft';
      matchChance = 0.9;
      decoyReduction = 0.5;
    }

    return {
      isRescue: rescueLevel !== 'none',
      rescueLevel,
      matchGuaranteed,
      matchChance,
      decoyReduction,
    };
  }

  applyRescueToGeneration(
    grid: Cell[][],
    rescueResult: RescueResult,
    addRowIndex: number
  ): Cell[] {
    const newRow: Cell[] = [];
    const lastRow = grid.length - 1;

    for (let c = 0; c < this.cols; c++) {
      let value: CellValue = 0;

      if (rescueResult.matchGuaranteed) {
        value = this.findBestMatchValue(grid, c);
      } else if (this.rng.nextBool(rescueResult.matchChance)) {
        value = this.findBestMatchValue(grid, c);
      } else {
        value = this.findDecoyValue(grid, c, rescueResult.decoyReduction);
      }

      if (value === 0) {
        value = (this.rng.nextInt(1, 9)) as CellValue;
      }

      newRow.push({
        id: `rescue-${addRowIndex}-${c}`,
        value,
        row: grid.length,
        col: c,
        state: 'active',
        isNew: true,
      });
    }

    return newRow;
  }

  private findBestMatchValue(grid: Cell[][], col: number): CellValue {
    const lastRow = grid.length - 1;
    if (lastRow < 0) return (this.rng.nextInt(1, 9)) as CellValue;

    const cell = grid[lastRow][col];
    if (cell.state === 'active') {
      return cell.value;
    }

    const leftCol = (col - 1 + this.cols) % this.cols;
    const rightCol = (col + 1) % this.cols;

    if (grid[lastRow][leftCol].state === 'active') {
      return grid[lastRow][leftCol].value;
    }

    if (lastRow > 0 && grid[lastRow - 1][col].state === 'active') {
      return grid[lastRow - 1][col].value;
    }

    if (lastRow > 0 && col > 0 && grid[lastRow - 1][col - 1].state === 'active') {
      return grid[lastRow - 1][col - 1].value;
    }

    return (this.rng.nextInt(1, 9)) as CellValue;
  }

  private findDecoyValue(grid: Cell[][], col: number, decoyReduction: number): CellValue {
    const lastRow = grid.length - 1;
    if (lastRow < 0) return (this.rng.nextInt(1, 9)) as CellValue;

    const avoidValues = new Set<number>();
    const cell = grid[lastRow][col];
    if (cell.state === 'active') {
      avoidValues.add(cell.value);
      avoidValues.add(SUM_TARGET - cell.value);
    }

    const leftCol = (col - 1 + this.cols) % this.cols;
    if (grid[lastRow][leftCol].state === 'active') {
      avoidValues.add(grid[lastRow][leftCol].value);
      avoidValues.add(SUM_TARGET - grid[lastRow][leftCol].value);
    }

    if (lastRow > 0 && grid[lastRow - 1][col].state === 'active') {
      avoidValues.add(grid[lastRow - 1][col].value);
      avoidValues.add(SUM_TARGET - grid[lastRow - 1][col].value);
    }

    const candidates = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(v => !avoidValues.has(v));
    if (candidates.length > 0) {
      return this.rng.choice(candidates) as CellValue;
    }

    return (this.rng.nextInt(1, 9)) as CellValue;
  }

  analyzeRescueNeed(grid: Cell[][], addRowsUsed: number): {
    shouldRescue: boolean;
    urgency: number;
    suggestedDecoyReduction: number;
  } {
    const lastRow = grid.length - 1;
    if (lastRow < 0) {
      return { shouldRescue: false, urgency: 0, suggestedDecoyReduction: 0 };
    }

    const activeInLastRow = grid[lastRow].filter(c => c.state === 'active').length;
    const matchPotential = this.calculateMatchPotential(grid);
    const urgency = Math.max(0, 1 - matchPotential);

    const shouldRescue = addRowsUsed >= this.config.rescueThreshold && urgency > 0.7;

    return {
      shouldRescue,
      urgency,
      suggestedDecoyReduction: shouldRescue ? 0.5 : 0,
    };
  }

  private calculateMatchPotential(grid: Cell[][]): number {
    let potential = 0;
    let total = 0;

    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (grid[r][c].state === 'active') {
          total++;
          const hasMatch = this.hasMatchPotential(grid, r, c);
          if (hasMatch) potential++;
        }
      }
    }

    return total > 0 ? potential / total : 0;
  }

  private hasMatchPotential(grid: Cell[][], row: number, col: number): boolean {
    const val = grid[row][col].value;
    const dirs = [
      [0, 1], [1, 0], [1, 1], [1, -1],
    ];

    for (const [dr, dc] of dirs) {
      const nr = row + dr;
      const nc = (col + dc + this.cols) % this.cols;
      if (nr >= 0 && nr < grid.length && grid[nr][nc].state === 'active') {
        const nval = grid[nr][nc].value;
        if (nval === val || nval + val === SUM_TARGET) return true;
      }
    }
    return false;
  }
}