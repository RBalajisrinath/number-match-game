import { GameEngine } from '../GameEngine';
import { getLevelConfig, BASE_ROWS, BASE_COLS } from '../../config/LevelsConfig';
import { Cell } from '../Types';

describe('Debug SelectCell', () => {
  test('selectCell should process match when clicking two matching cells', () => {
    const callbacks = {
      onBoardUpdate: jest.fn(),
      onMatchFound: jest.fn(),
      onLevelComplete: jest.fn(),
      onAddRowUsed: jest.fn(),
      onRescueTriggered: jest.fn(),
    };

    const engine = new GameEngine(1, callbacks);
    const board = engine.getBoard();
    const cols = BASE_COLS;
    const dirs = [[0,1],[1,0],[1,1],[1,-1],[1,cols-1]];

    let found = false;
    for (let r = 0; r < board.length && !found; r++) {
      for (let c = 0; c < cols && !found; c++) {
        if (board[r][c].state !== 'active') continue;
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = (c + dc + cols) % cols;
          if (nr >= 0 && nr < board.length && board[nr][nc].state === 'active') {
            const v1 = board[r][c].value;
            const v2 = board[nr][nc].value;
            if (v1 === v2 || v1 + v2 === 10) {
              console.log(`Found match: [${r},${c}]=${v1} <-> [${nr},${nc}]=${v2}`);

              const r1 = engine.selectCell(r, c);
              console.log(`First selectCell(${r},${c}) returned: ${r1}`);

              const r2 = engine.selectCell(nr, nc);
              console.log(`Second selectCell(${nr},${nc}) returned: ${r2}`);

              console.log(`Match found callback called: ${callbacks.onMatchFound.mock.calls.length} times`);
              found = true;
            }
          }
        }
      }
    }

    expect(found).toBe(true);
    expect(callbacks.onMatchFound).toHaveBeenCalled();
  });
});
