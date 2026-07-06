import { Cell, CellValue, Match, Direction, SUM_TARGET, BASE_COLS } from './Types';
import { SeededRandom } from './SeededRandom';
import { LevelConfig, BASE_ROWS } from '../config/LevelsConfig';

export interface AnchorPair {
  pos1: { row: number; col: number };
  pos2: { row: number; col: number };
  type: 'same' | 'sum10';
  value1: CellValue;
  value2: CellValue;
}

export function generateDailySeed(level: number, date?: Date): number {
  const d = date || new Date();
  const dateKey = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  return ((level * 1000003) ^ (dateKey * 10007) ^ 0x9e3779b9) >>> 0;
}

export function createBoardGenerator(seed: number, config: LevelConfig, numCols: number = BASE_COLS) {
  const rng = new SeededRandom(seed);

  function generateMatchValues(type: 'same' | 'sum10'): { value1: CellValue; value2: CellValue } {
    if (type === 'same') {
      const val = rng.choice([1, 2, 3, 4, 5, 6, 7, 8, 9]) as CellValue;
      return { value1: val, value2: val };
    } else {
      const pairs: [number, number][] = [[1,9],[2,8],[3,7],[4,6],[5,5],[6,4],[7,3],[8,2],[9,1]];
      const [v1, v2] = rng.choice(pairs);
      return { value1: v1 as CellValue, value2: v2 as CellValue };
    }
  }

  function createEmptyGrid(numRows: number): Cell[][] {
    const grid: Cell[][] = [];
    for (let r = 0; r < numRows; r++) {
      grid[r] = [];
      for (let c = 0; c < numCols; c++) {
        grid[r][c] = {
          value: 0,
          state: 'empty',
          row: r,
          col: c,
          id: `${r},${c}`,
        };
      }
    }
    return grid;
  }

  function findPerfectMatching(positions: [number, number][]): [number, number][][] {
    const posSet = new Set(positions.map(([r, c]) => `${r},${c}`));
    const n = positions.length;
    if (n === 0) return [];
    if (n % 2 !== 0) throw new Error(`Odd number of positions: ${n}`);

    const match = new Map<string, string>();
    const matched = new Set<string>();

    function getUnmatchedNeighbors(key: string): string[] {
      const [r, c] = key.split(',').map(Number);
      const neighbors: string[] = [];
      for (const [dr, dc] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1],[1,-1],[-1,1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nc < 0 || nc >= numCols) continue;
        const nKey = `${nr},${nc}`;
        if (posSet.has(nKey) && !matched.has(nKey)) {
          neighbors.push(nKey);
        }
      }
      return neighbors;
    }

    while (matched.size < n) {
      let bestCell: string | null = null;
      let bestNeighbors: string[] = [];
      let minCount = Infinity;

      for (const pos of positions) {
        const key = `${pos[0]},${pos[1]}`;
        if (matched.has(key)) continue;
        const neighbors = getUnmatchedNeighbors(key);
        if (neighbors.length === 0) {
          throw new Error(`No unmatched neighbors for ${key}, matched ${matched.size}/${n}`);
        }
        if (neighbors.length < minCount) {
          minCount = neighbors.length;
          bestCell = key;
          bestNeighbors = neighbors;
        }
      }

      if (!bestCell) break;

      let bestPartner = bestNeighbors[0];
      let minPartnerCount = Infinity;
      for (const nb of bestNeighbors) {
        const nbNeighbors = getUnmatchedNeighbors(nb);
        const count = nbNeighbors.filter(n => n !== bestCell).length;
        if (count < minPartnerCount) {
          minPartnerCount = count;
          bestPartner = nb;
        }
      }

      match.set(bestCell, bestPartner);
      match.set(bestPartner, bestCell);
      matched.add(bestCell);
      matched.add(bestPartner);
    }

    const pairs: [number, number][][] = [];
    const used = new Set<string>();
    for (const [r, c] of positions) {
      const key = `${r},${c}`;
      if (used.has(key)) continue;
      const partner = match.get(key)!;
      const [pr, pc] = partner.split(',').map(Number);
      pairs.push([[r, c], [pr, pc]]);
      used.add(key);
      used.add(partner);
    }

    return pairs;
  }

  function generateInitialBoard(numRows: number = BASE_ROWS): { grid: Cell[][]; guaranteedPairs: [number, number][][] } {
    const grid = createEmptyGrid(numRows);

    const allPositions: [number, number][] = [];
    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < numCols; c++) {
        allPositions.push([r, c]);
      }
    }

    const emptyIdx = rng.nextInt(0, allPositions.length - 1);
    const activePositions = allPositions.filter((_, i) => i !== emptyIdx);

    const guaranteedPairs = findPerfectMatching(activePositions);
    const shuffledPairs = rng.shuffle(guaranteedPairs);

    for (const [pos1, pos2] of shuffledPairs) {
      const type = rng.choice(['same', 'sum10'] as const);
      const { value1, value2 } = generateMatchValues(type);

      grid[pos1[0]][pos1[1]] = {
        ...grid[pos1[0]][pos1[1]],
        value: value1,
        state: 'active',
      };
      grid[pos2[0]][pos2[1]] = {
        ...grid[pos2[0]][pos2[1]],
        value: value2,
        state: 'active',
      };
    }

    return { grid, guaranteedPairs: shuffledPairs };
  }

  return {
    generateInitialBoard,
    createEmptyGrid,
  };
}
