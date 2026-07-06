import { GameEngine } from '../GameEngine';
import { getLevelConfig, BASE_ROWS, BASE_COLS, MAX_ADD_ROWS_PER_LEVEL } from '../../config/LevelsConfig';
import { Cell, SUM_TARGET } from '../Types';

function countActive(board: Cell[][]): number {
  let count = 0;
  for (const row of board) for (const c of row) if (c.state === 'active') count++;
  return count;
}

function findFirstValidPair(board: Cell[][]): [number, number, number, number] | null {
  const rows = board.length;
  const cols = BASE_COLS;
  const directions: [number, number][] = [
    [1, 0], [0, 1], [1, 1], [1, -1], [1, cols - 1],
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].state !== 'active') continue;
      const v1 = board[r][c].value;

      for (const [dr, dc] of directions) {
        const nr = r + dr;
        const nc = (c + dc + cols) % cols;
        if (nr >= 0 && nr < rows && board[nr][nc].state === 'active') {
          const v2 = board[nr][nc].value;
          if (v1 === v2 || v1 + v2 === SUM_TARGET) {
            const dr2 = Math.abs(r - nr);
            const dc2 = Math.abs(c - nc);
            const isAdjacent =
              (dr2 === 0 && dc2 === 1) ||
              (dr2 === 1 && dc2 === 0) ||
              (dr2 === 1 && dc2 === 1) ||
              (dr2 === 1 && (dc2 === cols - 1));
            if (isAdjacent) {
              return [r, c, nr, nc];
            }
          }
        }
      }
    }
  }
  return null;
}

function simulateLevelOptimal(level: number, iterations: number = 100): { wins: number; avgMoves: number; avgAddRows: number; avgRemaining: number } {
  const { createBoardGenerator, generateDailySeed } = require('../BoardGenerator');
  let wins = 0;
  let totalMoves = 0;
  let totalAddRows = 0;
  let totalRemaining = 0;

  for (let i = 0; i < iterations; i++) {
    const callbacks = {
      onBoardUpdate: () => {},
      onMatchFound: () => {},
      onLevelComplete: () => {},
      onAddRowUsed: () => {},
      onRescueTriggered: () => {},
    };

    const seed = generateDailySeed(level);
    const config = getLevelConfig(level);
    const gen = createBoardGenerator(seed, config);
    const { guaranteedPairs } = gen.generateInitialBoard(BASE_ROWS);

    const engine = new GameEngine(level, callbacks);
    let moves = 0;
    let addRowsUsed = 0;
    const maxMoves = 1000;

    for (const [pos1, pos2] of guaranteedPairs) {
      if (engine.getState().isComplete) break;
      const currentBoard = engine.getBoard();
      if (currentBoard[pos1[0]][pos1[1]].state !== 'active' || currentBoard[pos2[0]][pos2[1]].state !== 'active') continue;
      const ok1 = engine.selectCell(pos1[0], pos1[1]);
      const ok2 = engine.selectCell(pos2[0], pos2[1]);
      if (ok1 && ok2) {
        moves++;
      }
    }

    while (!engine.getState().isComplete && moves < maxMoves) {
      let matchedAny = true;
      while (matchedAny && !engine.getState().isComplete) {
        matchedAny = false;
        const board = engine.getBoard();
        const pair = findFirstValidPair(board);

        if (pair) {
          const [r1, c1, r2, c2] = pair;
          const currentBoard = engine.getBoard();
          if (currentBoard[r1][c1].state === 'active' && currentBoard[r2][c2].state === 'active') {
            const r1_ok = engine.selectCell(r1, c1);
            const r2_ok = engine.selectCell(r2, c2);
            if (r1_ok && r2_ok) {
              moves++;
              matchedAny = true;
            }
          }
        }
      }

      if (engine.getState().isComplete) break;

      if (engine.getState().addRowsUsed < engine.getState().maxAddRows) {
        engine.addRow();
        addRowsUsed++;
        moves++;
      } else {
        break;
      }
    }

    if (engine.getState().isComplete) {
      wins++;
    }
    totalMoves += moves;
    totalAddRows += addRowsUsed;
    totalRemaining += countActive(engine.getBoard());
  }

  return {
    wins,
    avgMoves: totalMoves / iterations,
    avgAddRows: totalAddRows / iterations,
    avgRemaining: totalRemaining / iterations,
  };
}

describe('Game Balance Simulation', () => {
  test('All 20 levels simulation', () => {
    const results: { level: number; wins: number; rate: number; avgMoves: number; avgAddRows: number; avgRemaining: number }[] = [];
    for (let level = 1; level <= 20; level++) {
      const result = simulateLevelOptimal(level, 100);
      results.push({
        level,
        wins: result.wins,
        rate: result.wins,
        avgMoves: result.avgMoves,
        avgAddRows: result.avgAddRows,
        avgRemaining: result.avgRemaining,
      });
    }

    console.log('\n=== ALL LEVELS RESULTS ===');
    for (const r of results) {
      console.log(`Level ${String(r.level).padStart(2)}: ${String(r.wins).padStart(3)}/100 (${String(r.rate).padStart(5)}%), moves: ${r.avgMoves.toFixed(1).padStart(5)}, addRows: ${r.avgAddRows.toFixed(1).padStart(4)}, remaining: ${r.avgRemaining.toFixed(1).padStart(5)}`);
    }

    const belowThreshold = results.filter(r => r.rate < 95);
    console.log(`\nLevels below 95%: ${belowThreshold.length === 0 ? 'NONE' : belowThreshold.map(r => `L${r.level}(${r.rate}%)`).join(', ')}`);

    for (const r of results) {
      expect(r.rate).toBeGreaterThanOrEqual(95);
    }
  });
});
