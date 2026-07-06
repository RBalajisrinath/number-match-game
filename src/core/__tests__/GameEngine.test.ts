import { GameEngine, GameState } from '../GameEngine';
import { MatchEngine } from '../MatchEngine';
import { RescueSystem, RescueResult } from '../RescueSystem';
import { StragglerCleanup, StragglerInfo } from '../StragglerCleanup';
import { getLevelConfig, generateDailySeed } from '../../config/LevelsConfig';
import { Cell, CellValue, Match, SUM_TARGET, BASE_COLS } from '../Types';
import { SeededRandom } from '../SeededRandom';

describe('Number Match Game Tests', () => {
  
  describe('SeededRandom', () => {
    test('should generate same sequence with same seed', () => {
      const seed = 12345;
      const rng1 = new SeededRandom(seed);
      const rng2 = new SeededRandom(seed);
      
      const seq1 = Array.from({ length: 10 }, () => rng1.nextInt(1, 9));
      const seq2 = Array.from({ length: 10 }, () => rng2.nextInt(1, 9));
      
      expect(seq1).toEqual(seq2);
    });
    
    test('should generate different sequences with different seeds', () => {
      const rng1 = new SeededRandom(12345);
      const rng2 = new SeededRandom(67890);
      
      const seq1 = Array.from({ length: 10 }, () => rng1.nextInt(1, 9));
      const seq2 = Array.from({ length: 10 }, () => rng2.nextInt(1, 9));
      
      expect(seq1).not.toEqual(seq2);
    });
    
    test('should generate values within range', () => {
      const rng = new SeededRandom(12345);
      
      for (let i = 0; i < 100; i++) {
        const value = rng.nextInt(1, 9);
        expect(value).toBeGreaterThanOrEqual(1);
        expect(value).toBeLessThanOrEqual(9);
      }
    });
    
    test('should shuffle array correctly', () => {
      const rng = new SeededRandom(12345);
      const array = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      
      const shuffled = rng.shuffle(array);
      
      expect(shuffled.length).toBe(array.length);
      expect(shuffled.sort()).toEqual(array.sort());
    });
  });
  
  describe('MatchEngine', () => {
    test('should find horizontal matches', () => {
      const matchEngine = new MatchEngine(2, 9);
      const empty = (r: number, c: number) => ({ value: 0, state: 'empty' as const, row: r, col: c, id: `${r},${c}` });
      const active = (r: number, c: number, v: number) => ({ value: v, state: 'active' as const, row: r, col: c, id: `${r},${c}` });
      const grid: Cell[][] = [
        [active(0,0,5), active(0,1,5), empty(0,2), empty(0,3), empty(0,4), empty(0,5), empty(0,6), empty(0,7), empty(0,8)],
        [empty(1,0), empty(1,1), empty(1,2), empty(1,3), empty(1,4), empty(1,5), empty(1,6), empty(1,7), empty(1,8)],
      ];
      
      const matches = matchEngine.findAllMatches(grid);
      
      expect(matches.length).toBeGreaterThanOrEqual(1);
      expect(matches[0].type).toBe('same');
      expect(matches[0].direction).toBe('horizontal');
    });
    
    test('should find vertical matches', () => {
      const matchEngine = new MatchEngine(2, 9);
      const empty = (r: number, c: number) => ({ value: 0, state: 'empty' as const, row: r, col: c, id: `${r},${c}` });
      const active = (r: number, c: number, v: number) => ({ value: v, state: 'active' as const, row: r, col: c, id: `${r},${c}` });
      const grid: Cell[][] = [
        [active(0,0,3), empty(0,1), empty(0,2), empty(0,3), empty(0,4), empty(0,5), empty(0,6), empty(0,7), empty(0,8)],
        [active(1,0,3), empty(1,1), empty(1,2), empty(1,3), empty(1,4), empty(1,5), empty(1,6), empty(1,7), empty(1,8)],
      ];
      
      const matches = matchEngine.findAllMatches(grid);
      
      expect(matches.length).toBeGreaterThanOrEqual(1);
      expect(matches[0].type).toBe('same');
      expect(matches[0].direction).toBe('vertical');
    });
    
    test('should find sum to 10 matches', () => {
      const matchEngine = new MatchEngine(2, 9);
      const empty = (r: number, c: number) => ({ value: 0, state: 'empty' as const, row: r, col: c, id: `${r},${c}` });
      const active = (r: number, c: number, v: number) => ({ value: v, state: 'active' as const, row: r, col: c, id: `${r},${c}` });
      const grid: Cell[][] = [
        [active(0,0,3), active(0,1,7), empty(0,2), empty(0,3), empty(0,4), empty(0,5), empty(0,6), empty(0,7), empty(0,8)],
        [empty(1,0), empty(1,1), empty(1,2), empty(1,3), empty(1,4), empty(1,5), empty(1,6), empty(1,7), empty(1,8)],
      ];
      
      const matches = matchEngine.findAllMatches(grid);
      
      expect(matches.length).toBeGreaterThanOrEqual(1);
      expect(matches[0].type).toBe('sum10');
    });
    
    test('should remove matched cells', () => {
      const matchEngine = new MatchEngine(2, 9);
      const empty = (r: number, c: number) => ({ value: 0, state: 'empty' as const, row: r, col: c, id: `${r},${c}` });
      const active = (r: number, c: number, v: number) => ({ value: v, state: 'active' as const, row: r, col: c, id: `${r},${c}` });
      const grid: Cell[][] = [
        [active(0,0,5), active(0,1,5), empty(0,2), empty(0,3), empty(0,4), empty(0,5), empty(0,6), empty(0,7), empty(0,8)],
        [empty(1,0), empty(1,1), empty(1,2), empty(1,3), empty(1,4), empty(1,5), empty(1,6), empty(1,7), empty(1,8)],
      ];
      
      const matches = matchEngine.findAllMatches(grid);
      const newGrid = matchEngine.removeMatches(grid, matches);
      
      expect(newGrid[0][0].state).toBe('empty');
      expect(newGrid[0][1].state).toBe('empty');
    });
  });
  
  describe('RescueSystem', () => {
    test('should trigger hard rescue after 2 add rows with no matches', () => {
      const rescueSystem = new RescueSystem(12345, getLevelConfig(1));
      
      const result = rescueSystem.checkRescueTrigger(2, 2, 0);
      
      expect(result.isRescue).toBe(true);
      expect(result.rescueLevel).toBe('hard');
      expect(result.matchGuaranteed).toBe(true);
      expect(result.matchChance).toBe(1.0);
    });
    
    test('should trigger soft rescue after 1 add row with no matches', () => {
      const rescueSystem = new RescueSystem(12345, getLevelConfig(1));
      
      const result = rescueSystem.checkRescueTrigger(1, 1, 0);
      
      expect(result.isRescue).toBe(true);
      expect(result.rescueLevel).toBe('soft');
      expect(result.matchGuaranteed).toBe(false);
      expect(result.matchChance).toBe(0.9);
    });
    
    test('should trigger hard rescue even with matches found if consecutiveNoMatches >= 2', () => {
      const rescueSystem = new RescueSystem(12345, getLevelConfig(1));
      
      const result = rescueSystem.checkRescueTrigger(2, 2, 5);
      
      expect(result.isRescue).toBe(true);
      expect(result.rescueLevel).toBe('hard');
    });
    
    test('should not trigger rescue when consecutiveNoMatches < 2', () => {
      const rescueSystem = new RescueSystem(12345, getLevelConfig(1));
      
      const result = rescueSystem.checkRescueTrigger(2, 0, 5);
      
      expect(result.isRescue).toBe(false);
      expect(result.rescueLevel).toBe('none');
    });
    
    test('should apply rescue to generation', () => {
      const rescueSystem = new RescueSystem(12345, getLevelConfig(1));
      const active = (r: number, c: number, v: number) => ({ value: v, state: 'active' as const, row: r, col: c, id: `${r},${c}` });
      const empty = (r: number, c: number) => ({ value: 0, state: 'empty' as const, row: r, col: c, id: `${r},${c}` });
      const grid: Cell[][] = [
        [active(0,0,5), active(0,1,3), empty(0,2), empty(0,3), empty(0,4), empty(0,5), empty(0,6), empty(0,7), empty(0,8)],
      ];
      
      const rescueResult: RescueResult = {
        isRescue: true,
        rescueLevel: 'hard',
        matchGuaranteed: true,
        matchChance: 1.0,
        decoyReduction: 0.8,
      };
      
      const newRow = rescueSystem.applyRescueToGeneration(grid, rescueResult, 0);
      
      expect(newRow.length).toBe(9);
      expect(newRow[0].state).toBe('active');
    });
  });
  
  describe('StragglerCleanup', () => {
    test('should detect stragglers', () => {
      const cleanup = new StragglerCleanup(12345, getLevelConfig(1));
      const active = (r: number, c: number, v: number) => ({ value: v, state: 'active' as const, row: r, col: c, id: `${r},${c}` });
      const empty = (r: number, c: number) => ({ value: 0, state: 'empty' as const, row: r, col: c, id: `${r},${c}` });
      const grid: Cell[][] = [
        [active(0,0,5), empty(0,1), empty(0,2), empty(0,3), empty(0,4), empty(0,5), empty(0,6), empty(0,7), empty(0,8)],
        [empty(1,0), active(1,1,3), empty(1,2), empty(1,3), empty(1,4), empty(1,5), empty(1,6), empty(1,7), empty(1,8)],
        [empty(2,0), empty(2,1), active(2,2,7), empty(2,3), empty(2,4), empty(2,5), empty(2,6), empty(2,7), empty(2,8)],
      ];
      
      const stragglers = cleanup.analyzeStragglers(grid);
      
      expect(stragglers.length).toBe(3);
      expect(stragglers[0].cellCount).toBe(1);
    });
    
    test('should trigger cleanup when 3+ stragglers', () => {
      const cleanup = new StragglerCleanup(12345, getLevelConfig(1));
      const active = (r: number, c: number, v: number) => ({ value: v, state: 'active' as const, row: r, col: c, id: `${r},${c}` });
      const empty = (r: number, c: number) => ({ value: 0, state: 'empty' as const, row: r, col: c, id: `${r},${c}` });
      const grid: Cell[][] = [
        [active(0,0,5), empty(0,1), empty(0,2), empty(0,3), empty(0,4), empty(0,5), empty(0,6), empty(0,7), empty(0,8)],
        [empty(1,0), active(1,1,3), empty(1,2), empty(1,3), empty(1,4), empty(1,5), empty(1,6), empty(1,7), empty(1,8)],
        [empty(2,0), empty(2,1), active(2,2,7), empty(2,3), empty(2,4), empty(2,5), empty(2,6), empty(2,7), empty(2,8)],
      ];
      
      const shouldCleanup = cleanup.shouldTriggerCleanup(grid);
      
      expect(shouldCleanup).toBe(true);
    });
    
    test('should not trigger cleanup with fewer stragglers', () => {
      const cleanup = new StragglerCleanup(12345, getLevelConfig(1));
      const active = (r: number, c: number, v: number) => ({ value: v, state: 'active' as const, row: r, col: c, id: `${r},${c}` });
      const empty = (r: number, c: number) => ({ value: 0, state: 'empty' as const, row: r, col: c, id: `${r},${c}` });
      const grid: Cell[][] = [
        [active(0,0,5), active(0,1,3), empty(0,2), empty(0,3), empty(0,4), empty(0,5), empty(0,6), empty(0,7), empty(0,8)],
        [empty(1,0), empty(1,1), empty(1,2), empty(1,3), empty(1,4), empty(1,5), empty(1,6), empty(1,7), empty(1,8)],
      ];
      
      const shouldCleanup = cleanup.shouldTriggerCleanup(grid);
      
      expect(shouldCleanup).toBe(false);
    });
  });
  
  describe('LevelConfig', () => {
    test('should return correct config for level 1', () => {
      const config = getLevelConfig(1);
      
      expect(config.level).toBe(1);
      expect(config.targetTime).toBe(45);
      expect(config.matchDensity).toBe(0.70);
      expect(config.decoyRatio).toBe(0.05);
      expect(config.isReliefLevel).toBe(false);
    });
    
    test('should return correct config for relief level 6', () => {
      const config = getLevelConfig(6);
      
      expect(config.level).toBe(6);
      expect(config.isReliefLevel).toBe(true);
    });
    
    test('should return correct config for level 20', () => {
      const config = getLevelConfig(20);
      
      expect(config.level).toBe(20);
      expect(config.targetTime).toBe(250);
      expect(config.isReliefLevel).toBe(false);
    });
    
    test('should scale config for levels > 20', () => {
      const config = getLevelConfig(25);
      
      expect(config.level).toBe(25);
      expect(config.targetTime).toBe(375);
      expect(config.matchDensity).toBeLessThan(0.42);
      expect(config.decoyRatio).toBeGreaterThan(0.30);
    });
  });
  
  describe('DailySeed', () => {
    test('should generate same seed on same day', () => {
      const date = new Date(2024, 0, 15);
      const seed1 = generateDailySeed(1, date);
      const seed2 = generateDailySeed(1, date);
      
      expect(seed1).toBe(seed2);
    });
    
    test('should generate different seeds on different days', () => {
      const date1 = new Date(2024, 0, 15);
      const date2 = new Date(2024, 0, 16);
      const seed1 = generateDailySeed(1, date1);
      const seed2 = generateDailySeed(1, date2);
      
      expect(seed1).not.toBe(seed2);
    });
    
    test('should generate different seeds for different levels', () => {
      const date = new Date(2024, 0, 15);
      const seed1 = generateDailySeed(1, date);
      const seed2 = generateDailySeed(2, date);
      
      expect(seed1).not.toBe(seed2);
    });
  });
  
  describe('GameEngine', () => {
    test('should initialize game correctly', () => {
      const callbacks = {
        onBoardUpdate: jest.fn(),
        onMatchFound: jest.fn(),
        onLevelComplete: jest.fn(),
        onAddRowUsed: jest.fn(),
        onRescueTriggered: jest.fn(),
      };
      
      const engine = new GameEngine(1, callbacks);
      const state = engine.getState();
      
      expect(state.level).toBe(1);
      expect(state.board.rows).toBe(3);
      expect(state.board.cols).toBe(9);
      expect(state.addRowsUsed).toBe(0);
      expect(state.isComplete).toBe(false);
    });
    
    test('should handle cell selection', () => {
      const callbacks = {
        onBoardUpdate: jest.fn(),
        onMatchFound: jest.fn(),
        onLevelComplete: jest.fn(),
        onAddRowUsed: jest.fn(),
        onRescueTriggered: jest.fn(),
      };
      
      const engine = new GameEngine(1, callbacks);
      const board = engine.getBoard();
      
      let firstCell = null;
      for (let r = 0; r < board.length; r++) {
        for (let c = 0; c < board[r].length; c++) {
          if (board[r][c].state === 'active') {
            firstCell = { row: r, col: c };
            break;
          }
        }
        if (firstCell) break;
      }
      
      if (firstCell) {
        const result = engine.selectCell(firstCell.row, firstCell.col);
        expect(typeof result).toBe('boolean');
      }
    });
    
    test('should add row when possible', () => {
      const callbacks = {
        onBoardUpdate: jest.fn(),
        onMatchFound: jest.fn(),
        onLevelComplete: jest.fn(),
        onAddRowUsed: jest.fn(),
        onRescueTriggered: jest.fn(),
      };
      
      const engine = new GameEngine(1, callbacks);
      const initialRows = engine.getState().board.rows;
      
      const success = engine.addRow();
      
      expect(success).toBe(true);
      expect(engine.getState().board.rows).toBe(initialRows + 1);
      expect(engine.getState().addRowsUsed).toBe(1);
    });
    
    test('should not add row when limit reached', () => {
      const callbacks = {
        onBoardUpdate: jest.fn(),
        onMatchFound: jest.fn(),
        onLevelComplete: jest.fn(),
        onAddRowUsed: jest.fn(),
        onRescueTriggered: jest.fn(),
      };
      
      const engine = new GameEngine(1, callbacks);
      
      for (let i = 0; i < 6; i++) {
        engine.addRow();
      }
      
      const success = engine.addRow();
      
      expect(success).toBe(false);
    });
    
    test('should track statistics correctly', () => {
      const callbacks = {
        onBoardUpdate: jest.fn(),
        onMatchFound: jest.fn(),
        onLevelComplete: jest.fn(),
        onAddRowUsed: jest.fn(),
        onRescueTriggered: jest.fn(),
      };
      
      const engine = new GameEngine(1, callbacks);
      const stats = engine.getStats();
      
      expect(stats.matchesFound).toBe(0);
      expect(stats.rescueCount).toBe(0);
      expect(stats.stragglerCleanups).toBe(0);
      expect(stats.addRowsUsed).toBe(0);
      expect(stats.score).toBe(0);
    });
  });
  
  describe('Integration Tests', () => {
    test('should generate solvable board', () => {
      const callbacks = {
        onBoardUpdate: jest.fn(),
        onMatchFound: jest.fn(),
        onLevelComplete: jest.fn(),
        onAddRowUsed: jest.fn(),
        onRescueTriggered: jest.fn(),
      };
      
      const engine = new GameEngine(1, callbacks);
      const board = engine.getBoard();
      
      let activeCells = 0;
      for (let r = 0; r < board.length; r++) {
        for (let c = 0; c < board[r].length; c++) {
          if (board[r][c].state === 'active') {
            activeCells++;
          }
        }
      }
      
      expect(activeCells).toBeGreaterThan(0);
    });
    
    test('should maintain board integrity after add row', () => {
      const callbacks = {
        onBoardUpdate: jest.fn(),
        onMatchFound: jest.fn(),
        onLevelComplete: jest.fn(),
        onAddRowUsed: jest.fn(),
        onRescueTriggered: jest.fn(),
      };
      
      const engine = new GameEngine(1, callbacks);
      const initialBoard = engine.getBoard();
      const initialRows = initialBoard.length;
      
      engine.addRow();
      
      const newBoard = engine.getBoard();
      
      for (let r = 0; r < initialRows; r++) {
        for (let c = 0; c < newBoard[r].length; c++) {
          expect(newBoard[r][c].value).toBe(initialBoard[r][c].value);
          expect(newBoard[r][c].state).toBe(initialBoard[r][c].state);
        }
      }
      
      expect(newBoard.length).toBe(initialRows + 1);
    });
    
    test('should handle complete game flow', () => {
      const callbacks = {
        onBoardUpdate: jest.fn(),
        onMatchFound: jest.fn(),
        onLevelComplete: jest.fn(),
        onAddRowUsed: jest.fn(),
        onRescueTriggered: jest.fn(),
      };
      
      const engine = new GameEngine(1, callbacks);
      
      const board = engine.getBoard();
      for (let r = 0; r < board.length; r++) {
        for (let c = 0; c < board[r].length; c++) {
          if (board[r][c].state === 'active') {
            engine.selectCell(r, c);
            break;
          }
        }
      }
      
      expect(callbacks.onBoardUpdate).toHaveBeenCalled();
    });
  });
});