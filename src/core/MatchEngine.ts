import { Cell, CellValue, Match, Direction, SUM_TARGET, BASE_COLS } from './Types';

export class MatchEngine {
  private cols: number;
  private rows: number;

  constructor(rows: number, cols: number = BASE_COLS) {
    this.rows = rows;
    this.cols = cols;
  }

  findAllMatches(grid: Cell[][]): Match[] {
    const matches: Match[] = [];
    const checked = new Set<string>();

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (grid[r][c].state !== 'active') continue;

        const cellMatches = this.findMatchesForCell(grid, r, c);
        for (const match of cellMatches) {
          const key = this.getMatchKey(match);
          if (!checked.has(key)) {
            matches.push(match);
            checked.add(key);
          }
        }
      }
    }

    return matches;
  }

  findMatchesForCell(grid: Cell[][], row: number, col: number): Match[] {
    const matches: Match[] = [];
    const cell = grid[row][col];
    if (cell.state !== 'active') return matches;

    const directions: { dir: Direction; dr: number; dc: number }[] = [
      { dir: 'horizontal', dr: 0, dc: 1 },
      { dir: 'vertical', dr: 1, dc: 0 },
      { dir: 'diagonal', dr: 1, dc: 1 },
      { dir: 'wrap', dr: 1, dc: -(this.cols - 1) },
    ];

    for (const { dir, dr, dc } of directions) {
      const nr = row + dr;
      const nc = (col + dc + this.cols) % this.cols;

      if (nr >= 0 && nr < this.rows && grid[nr][nc].state === 'active') {
        const neighbor = grid[nr][nc];
        const isSame = cell.value === neighbor.value;
        const isSum10 = cell.value + neighbor.value === SUM_TARGET;

        if (isSame || isSum10) {
          matches.push({
            cells: [cell, neighbor],
            type: isSame ? 'same' : 'sum10',
            direction: dir,
          });
        }
      }
    }

    return matches;
  }

  removeMatchedCells(grid: Cell[][], match: Match): Cell[][] {
    const newGrid = grid.map(row => row.map(cell => ({ ...cell })));
    const [c1, c2] = match.cells;

    newGrid[c1.row][c1.col] = {
      ...newGrid[c1.row][c1.col],
      state: 'empty',
      value: 0,
    };
    newGrid[c2.row][c2.col] = {
      ...newGrid[c2.row][c2.col],
      state: 'empty',
      value: 0,
    };

    return newGrid;
  }

  removeMatches(grid: Cell[][], matches: Match[]): Cell[][] {
    let newGrid = grid;
    for (const match of matches) {
      newGrid = this.removeMatchedCells(newGrid, match);
    }
    return newGrid;
  }

  hasAnyMatches(grid: Cell[][]): boolean {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (grid[r][c].state === 'active') {
          const matches = this.findMatchesForCell(grid, r, c);
          if (matches.length > 0) return true;
        }
      }
    }
    return false;
  }

  private getMatchKey(match: Match): string {
    const [c1, c2] = match.cells;
    const coords = [c1.row, c1.col, c2.row, c2.col].sort((a, b) => a - b);
    return coords.join(',');
  }

  updateRows(rows: number): void {
    this.rows = rows;
  }
}