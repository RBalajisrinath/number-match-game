import { createBoardGenerator, generateDailySeed } from '../BoardGenerator';
import { getLevelConfig, BASE_ROWS } from '../../config/LevelsConfig';
import { Cell } from '../Types';

test('generate boards for all levels', () => {
  for (let level = 1; level <= 20; level++) {
    const seed = generateDailySeed(level);
    const config = getLevelConfig(level);
    const gen = createBoardGenerator(seed, config);
    const { grid: board } = gen.generateInitialBoard(BASE_ROWS);
    let count = 0;
    for (const row of board) for (const c of row) if (c.state === 'active') count++;
    console.log(`Level ${level}: ${count} active cells`);
    expect(count).toBe(26);
  }
});
