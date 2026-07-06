import { Cell, CellValue, Match, Direction, SUM_TARGET, BASE_COLS, BoardState } from './Types';
import { SeededRandom } from './SeededRandom';
import { LevelConfig, getLevelConfig, BASE_ROWS, MAX_ADD_ROWS_PER_LEVEL } from '../config/LevelsConfig';
import { createBoardGenerator, generateDailySeed } from './BoardGenerator';
import { MatchEngine } from './MatchEngine';
import { RescueSystem, RescueResult } from './RescueSystem';
import { StragglerCleanup, StragglerInfo } from './StragglerCleanup';

export interface GameState {
  level: number;
  board: BoardState;
  matchesFound: number;
  rescueCount: number;
  stragglerCleanups: number;
  consecutiveNoMatches: number;
  isComplete: boolean;
  score: number;
  addRowsUsed: number;
  maxAddRows: number;
}

export interface GameEngineCallbacks {
  onBoardUpdate: (grid: Cell[][]) => void;
  onMatchFound: (match: Match) => void;
  onLevelComplete: (score: number) => void;
  onAddRowUsed: (remaining: number) => void;
  onRescueTriggered: (level: string) => void;
}

export class GameEngine {
  private state: GameState;
  private config: LevelConfig;
  private rng: SeededRandom;
  private matchEngine: MatchEngine;
  private rescueSystem: RescueSystem;
  private stragglerCleanup: StragglerCleanup;
  private callbacks: GameEngineCallbacks;

  constructor(level: number, callbacks: GameEngineCallbacks) {
    this.config = getLevelConfig(level);
    this.rng = new SeededRandom(generateDailySeed(level));
    this.matchEngine = new MatchEngine(BASE_ROWS, BASE_COLS);
    this.rescueSystem = new RescueSystem(generateDailySeed(level, new Date()), this.config);
    this.stragglerCleanup = new StragglerCleanup(generateDailySeed(level, new Date()), this.config);
    this.callbacks = callbacks;

    const generator = createBoardGenerator(generateDailySeed(level), this.config);
    const { grid: initialBoard } = generator.generateInitialBoard(BASE_ROWS);

    this.state = {
      level,
      board: {
        grid: initialBoard,
        rows: BASE_ROWS,
        cols: BASE_COLS,
        addRowsUsed: 0,
        maxAddRows: MAX_ADD_ROWS_PER_LEVEL,
        matchesFound: 0,
        totalMatches: this.countTotalMatches(initialBoard),
        addRowHistory: [],
      },
      matchesFound: 0,
      rescueCount: 0,
      stragglerCleanups: 0,
      consecutiveNoMatches: 0,
      isComplete: false,
      score: 0,
      addRowsUsed: 0,
      maxAddRows: MAX_ADD_ROWS_PER_LEVEL,
    };
  }

  getState(): GameState {
    return { ...this.state };
  }

  getBoard(): Cell[][] {
    return this.state.board.grid;
  }

  selectCell(row: number, col: number): boolean {
    if (this.state.isComplete) return false;

    if (this.state.addRowsUsed >= this.state.maxAddRows) {
      this.sweepRemainingCells();
      return false;
    }

    const cell = this.state.board.grid[row][col];
    if (cell.state !== 'active') return false;

    const selectedCells = this.getSelectedCells();
    if (selectedCells.length === 0) {
      this.highlightCell(row, col);
      return true;
    }

    if (selectedCells.length === 1) {
      const firstCell = selectedCells[0];
      if (firstCell.row === row && firstCell.col === col) {
        this.unhighlightAll();
        return false;
      }

      const isMatch = this.checkMatch(firstCell, cell);
      if (isMatch) {
        this.processMatch(firstCell, cell);
        return true;
      } else {
        this.unhighlightAll();
        this.highlightCell(row, col);
        return false;
      }
    }

    return false;
  }

  private getSelectedCells(): Cell[] {
    const selected: Cell[] = [];
    for (let r = 0; r < this.state.board.rows; r++) {
      for (let c = 0; c < this.state.board.cols; c++) {
        const cell = this.state.board.grid[r][c];
        if (cell.state === 'active' && (cell as any).selected) {
          selected.push(cell);
        }
      }
    }
    return selected;
  }

  private highlightCell(row: number, col: number): void {
    (this.state.board.grid[row][col] as any).selected = true;
    this.callbacks.onBoardUpdate(this.state.board.grid);
  }

  private unhighlightAll(): void {
    for (let r = 0; r < this.state.board.rows; r++) {
      for (let c = 0; c < this.state.board.cols; c++) {
        (this.state.board.grid[r][c] as any).selected = false;
      }
    }
    this.callbacks.onBoardUpdate(this.state.board.grid);
  }

  private checkMatch(cell1: Cell, cell2: Cell): boolean {
    if (cell1.state !== 'active' || cell2.state !== 'active') return false;

    const dr = Math.abs(cell1.row - cell2.row);
    const dc = Math.abs(cell1.col - cell2.col);
    const cols = this.state.board.cols;

    const isAdjacent =
      (dr === 0 && dc === 1) ||
      (dr === 1 && dc === 0) ||
      (dr === 1 && dc === 1) ||
      (dr === 1 && (dc === cols - 1));

    if (!isAdjacent) return false;

    const isSame = cell1.value === cell2.value;
    const isSum10 = cell1.value + cell2.value === SUM_TARGET;

    return isSame || isSum10;
  }

  private processMatch(cell1: Cell, cell2: Cell): void {
    const match: Match = {
      cells: [cell1, cell2],
      type: cell1.value === cell2.value ? 'same' : 'sum10',
      direction: this.getMatchDirection(cell1, cell2),
    };

    this.state.board.grid[cell1.row][cell1.col] = {
      ...this.state.board.grid[cell1.row][cell1.col],
      state: 'empty',
      value: 0,
    };

    this.state.board.grid[cell2.row][cell2.col] = {
      ...this.state.board.grid[cell2.row][cell2.col],
      state: 'empty',
      value: 0,
    };

    this.state.matchesFound++;
    this.state.board.matchesFound++;
    this.state.score += 100;
    this.state.consecutiveNoMatches = 0;

    this.callbacks.onMatchFound(match);
    this.callbacks.onBoardUpdate(this.state.board.grid);

    this.checkLevelComplete();
  }

  private getMatchDirection(cell1: Cell, cell2: Cell): Direction {
    const dr = Math.abs(cell1.row - cell2.row);
    const dc = Math.abs(cell1.col - cell2.col);

    if (dr === 0 && dc === 1) return 'horizontal';
    if (dr === 1 && dc === 0) return 'vertical';
    if (dr === 1 && dc === 1) return 'diagonal';
    if (dr === 1 && (dc === this.state.board.cols - 1 || dc === 1)) return 'wrap';
    return 'horizontal';
  }

  private sweepRemainingCells(): void {
    for (let r = 0; r < this.state.board.rows; r++) {
      for (let c = 0; c < this.state.board.cols; c++) {
        if (this.state.board.grid[r][c].state === 'active') {
          this.state.score += 50;
          this.state.board.grid[r][c] = {
            ...this.state.board.grid[r][c],
            state: 'empty',
            value: 0,
          };
        }
      }
    }
    this.state.isComplete = true;
    this.callbacks.onBoardUpdate(this.state.board.grid);
    this.callbacks.onLevelComplete(this.state.score);
  }

  private checkLevelComplete(): void {
    let activeCells = 0;
    for (let r = 0; r < this.state.board.rows; r++) {
      for (let c = 0; c < this.state.board.cols; c++) {
        if (this.state.board.grid[r][c].state === 'active') {
          activeCells++;
        }
      }
    }

    if (activeCells === 0) {
      this.state.isComplete = true;
      this.callbacks.onLevelComplete(this.state.score);
      return;
    }

    if (this.state.addRowsUsed >= this.state.maxAddRows) {
      this.sweepRemainingCells();
    }
  }

  addRow(): boolean {
    if (this.state.isComplete) return false;
    if (this.state.addRowsUsed >= this.state.maxAddRows) return false;

    const rescueResult = this.rescueSystem.checkRescueTrigger(
      this.state.addRowsUsed,
      this.state.consecutiveNoMatches,
      this.state.matchesFound
    );

    const matchGuaranteed = rescueResult.matchGuaranteed;
    const decoyProb = 1.0 - Math.max(0.05, Math.min(0.6, this.config.decoyRatio));
    const rng = new SeededRandom(this.rng.getState());
    const cols = this.state.board.cols;
    const grid = this.state.board.grid;
    const rows = this.state.board.rows;

    const stragglers = this.stragglerCleanup.analyzeStragglers(grid);
    let newRow: Cell[];

    if (this.stragglerCleanup.shouldTriggerCleanup(grid)) {
      newRow = this.stragglerCleanup.generateCleanupRow(grid, stragglers);
      this.state.stragglerCleanups++;
    } else {
      const values: (CellValue | null)[] = new Array(cols).fill(null);
      const paired = new Array(cols).fill(false);

      for (let c = 0; c < cols; c++) {
        if (paired[c]) continue;

        const matchAbove = this.findExistingMatchAbove(grid, rows, c);
        if (matchAbove !== null && (matchGuaranteed || rng.nextBool(decoyProb))) {
          values[c] = matchAbove;
          paired[c] = true;

          const partnerCol = this.findAdjacentUnpaired(c, paired, cols);
          if (partnerCol !== null) {
            const useSum10 = rng.nextBool(this.config.decoyRatio * 0.5);
            if (useSum10) {
              values[partnerCol] = (SUM_TARGET - matchAbove) as CellValue;
              if ((values[partnerCol] as number) < 1 || (values[partnerCol] as number) > 9) {
                values[partnerCol] = matchAbove;
              }
            } else {
              values[partnerCol] = matchAbove;
            }
            paired[partnerCol] = true;
          }
        }
      }

      for (let c = 0; c < cols - 1; c++) {
        if (!paired[c] && !paired[c + 1]) {
          const type = rng.choice(['same', 'sum10']);
          const val1 = rng.nextInt(1, 9) as CellValue;
          values[c] = val1;
          paired[c] = true;
          if (type === 'same') {
            values[c + 1] = val1;
          } else {
            values[c + 1] = (SUM_TARGET - val1) as CellValue;
            if ((values[c + 1] as number) < 1 || (values[c + 1] as number) > 9) {
              values[c + 1] = val1;
            }
          }
          paired[c + 1] = true;
          c++;
        }
      }

      for (let c = 0; c < cols; c++) {
        if (values[c] === null) {
          values[c] = rng.nextInt(1, 9) as CellValue;
        }
      }

      newRow = (values as CellValue[]).map((value, c) => ({
        id: `add-${rows}-${c}`,
        value,
        row: rows,
        col: c,
        state: 'active' as const,
        isNew: true,
      }));
    }

    grid.push(newRow);
    this.state.board.rows++;
    this.state.addRowsUsed++;
    this.state.board.addRowsUsed++;
    this.state.consecutiveNoMatches++;

    if (rescueResult.isRescue) {
      this.state.rescueCount++;
      this.callbacks.onRescueTriggered(rescueResult.rescueLevel);
    }

    this.matchEngine.updateRows(this.state.board.rows);
    this.callbacks.onBoardUpdate(this.state.board.grid);
    this.callbacks.onAddRowUsed(this.state.maxAddRows - this.state.addRowsUsed);

    this.checkLevelComplete();

    return true;
  }

  private findExistingMatchAbove(grid: Cell[][], currentRow: number, col: number): CellValue | null {
    for (let r = currentRow - 1; r >= 0; r--) {
      const cell = grid[r][col];
      if (cell.state === 'active') {
        return cell.value;
      }
    }
    return null;
  }

  private findAdjacentUnpaired(col: number, paired: boolean[], cols: number): number | null {
    const adjacentCols = [col + 1, col - 1, (col + cols - 1) % cols];
    for (const c of adjacentCols) {
      if (c >= 0 && c < cols && !paired[c]) return c;
    }
    return null;
  }

  private countTotalMatches(grid: Cell[][]): number {
    let count = 0;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < BASE_COLS; c++) {
        if (grid[r][c] && grid[r][c].state === 'active') {
          count++;
        }
      }
    }
    return Math.floor(count * 0.5);
  }

  hasAvailableMoves(): boolean {
    for (let r = 0; r < this.state.board.rows; r++) {
      for (let c = 0; c < this.state.board.cols; c++) {
        if (this.state.board.grid[r][c].state === 'active') {
          const matches = this.findMatchesForCell(r, c);
          if (matches.length > 0) return true;
        }
      }
    }
    return false;
  }

  private findMatchesForCell(row: number, col: number): Cell[] {
    const cell = this.state.board.grid[row][col];
    if (cell.state !== 'active') return [];

    const matches: Cell[] = [];
    const rows = this.state.board.rows;
    const cols = this.state.board.cols;

    const directions = [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1],
      [1, cols - 1],
    ];

    for (const [dr, dc] of directions) {
      const nr = row + dr;
      const nc = (col + dc + cols) % cols;

      if (nr >= 0 && nr < rows) {
        const neighbor = this.state.board.grid[nr][nc];
        if (neighbor.state === 'active') {
          const isSame = cell.value === neighbor.value;
          const isSum10 = cell.value + neighbor.value === SUM_TARGET;
          if (isSame || isSum10) {
            matches.push(neighbor);
          }
        }
      }
    }

    return matches;
  }

  getStats(): {
    matchesFound: number;
    rescueCount: number;
    stragglerCleanups: number;
    addRowsUsed: number;
    score: number;
  } {
    return {
      matchesFound: this.state.matchesFound,
      rescueCount: this.state.rescueCount,
      stragglerCleanups: this.state.stragglerCleanups,
      addRowsUsed: this.state.addRowsUsed,
      score: this.state.score,
    };
  }
}