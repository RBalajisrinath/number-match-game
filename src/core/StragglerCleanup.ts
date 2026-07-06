import { Cell, CellValue, Match, Direction, SUM_TARGET, BASE_COLS } from './Types';
import { SeededRandom } from './SeededRandom';
import { LevelConfig } from '../config/LevelsConfig';

export interface StragglerInfo {
  rowIndex: number;
  cellCount: number;
  cells: Cell[];
  priority: number;
}

export interface StragglerCleanupResult {
  wasCleanupNeeded: boolean;
  stragglersFound: StragglerInfo[];
  cleanupCells: Cell[];
  priorityScore: number;
}

export class StragglerCleanup {
  private rng: SeededRandom;
  private config: LevelConfig;
  private cols: number;

  constructor(seed: number, config: LevelConfig, cols: number = BASE_COLS) {
    this.rng = new SeededRandom(seed);
    this.config = config;
    this.cols = cols;
  }

  analyzeStragglers(grid: Cell[][]): StragglerInfo[] {
    const stragglers: StragglerInfo[] = [];

    for (let r = 0; r < grid.length; r++) {
      const activeCells = grid[r].filter(c => c.state === 'active');
      if (activeCells.length === 1) {
        const priority = this.calculatePriority(r, activeCells[0], grid);
        stragglers.push({
          rowIndex: r,
          cellCount: 1,
          cells: activeCells,
          priority,
        });
      }
    }

    return stragglers.sort((a, b) => b.priority - a.priority);
  }

  private calculatePriority(rowIndex: number, cell: Cell, grid: Cell[][]): number {
    let priority = (grid.length - rowIndex) * 10;

    if (rowIndex > 0) {
      const prevRow = grid[rowIndex - 1];
      const hasMatchAbove = prevRow.some(c => 
        c.state === 'active' && (c.value === cell.value || c.value + cell.value === SUM_TARGET)
      );
      if (hasMatchAbove) priority += 50;
    }

    const lastRow = grid.length - 1;
    if (rowIndex === lastRow) {
      priority += 30;
    } else if (rowIndex === lastRow - 1) {
      priority += 20;
    }

    return priority;
  }

  shouldTriggerCleanup(grid: Cell[][]): boolean {
    const stragglers = this.analyzeStragglers(grid);
    return stragglers.length >= 3;
  }

  generateCleanupRow(grid: Cell[][], stragglers: StragglerInfo[]): Cell[] {
    const newRow: Cell[] = [];

    for (let c = 0; c < this.cols; c++) {
      let value: CellValue = 0;
      const matchingStraggler = stragglers.find(s => s.cells[0].col === c);

      if (matchingStraggler && this.rng.nextBool(0.7)) {
        value = matchingStraggler.cells[0].value;
      } else {
        const potentialPartners = this.findPotentialPartners(grid, c);
        if (potentialPartners.length > 0 && this.rng.nextBool(0.6)) {
          value = potentialPartners[0].value;
        } else {
          value = (this.rng.nextInt(1, 9)) as CellValue;
        }
      }

      newRow.push({
        id: `cleanup-${grid.length}-${c}`,
        value,
        row: grid.length,
        col: c,
        state: 'active',
        isNew: true,
      });
    }

    return newRow;
  }

  private findPotentialPartners(grid: Cell[][], col: number): Cell[] {
    const partners: Cell[] = [];
    const lastRow = grid.length - 1;

    if (lastRow < 0) return partners;

    for (let r = 0; r <= lastRow; r++) {
      const cell = grid[r][col];
      if (cell.state === 'active') {
        partners.push(cell);
      }
    }

    return partners;
  }

  getStragglerStats(grid: Cell[][]): {
    totalStragglers: number;
    rowsWithStragglers: number;
    averageStragglerPriority: number;
  } {
    const stragglers = this.analyzeStragglers(grid);
    const rowsWithStragglers = new Set(stragglers.map(s => s.rowIndex)).size;
    const averagePriority = stragglers.length > 0 
      ? stragglers.reduce((sum, s) => sum + s.priority, 0) / stragglers.length 
      : 0;

    return {
      totalStragglers: stragglers.length,
      rowsWithStragglers,
      averageStragglerPriority: averagePriority,
    };
  }
}