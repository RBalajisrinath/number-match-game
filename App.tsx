import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import { GameEngine, GameState } from './src/core/GameEngine';
import { Cell, Match, SUM_TARGET, BASE_COLS } from './src/core/Types';
import { getLevelConfig, LevelConfig } from './src/config/LevelsConfig';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CELL_SIZE = Math.floor((SCREEN_WIDTH - 40) / BASE_COLS);
const BOARD_PADDING = 20;

interface AppProps {}

export default function App() {
  const [currentLevel, setCurrentLevel] = useState(1);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [board, setBoard] = useState<Cell[][]>([]);
  const [score, setScore] = useState(0);
  const [addRowsRemaining, setAddRowsRemaining] = useState(0);
  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [gameEngine, setGameEngine] = useState<GameEngine | null>(null);
  const [selectedCell, setSelectedCell] = useState<{row: number, col: number} | null>(null);
  const [lastMatch, setLastMatch] = useState<Match | null>(null);
  const [comboCount, setComboCount] = useState(0);
  const [matchEffects, setMatchEffects] = useState<{row: number, col: number, type: string}[]>([]);

  const startGame = useCallback((level: number) => {
    setCurrentLevel(level);
    const callbacks = {
      onBoardUpdate: (newBoard: Cell[][]) => {
        setBoard([...newBoard]);
        if (gameEngine) {
          setGameState(gameEngine.getState());
        }
      },
      onMatchFound: (match: Match) => {
        setLastMatch(match);
        setComboCount(prev => prev + 1);
        setScore(prev => prev + 100 * (comboCount + 1));
        setMatchEffects(prev => [...prev, {
          row: match.cells[0].row,
          col: match.cells[0].col,
          type: match.type,
        }]);
        setTimeout(() => setMatchEffects(prev => prev.slice(1)), 500);
      },
      onLevelComplete: (finalScore: number) => {
        Alert.alert('Level Complete!', `Score: ${finalScore}`, [
          { text: 'Next Level', onPress: () => startGame(level + 1) },
          { text: 'Menu', onPress: () => setShowLevelSelect(true) },
        ]);
      },
      onAddRowUsed: (remaining: number) => {
        setAddRowsRemaining(remaining);
      },
      onRescueTriggered: (rescueLevel: string) => {
        Alert.alert('Rescue!', `Match assistance activated (${rescueLevel})`);
      },
    };

    const engine = new GameEngine(level, callbacks);
    setGameEngine(engine);
    setBoard(engine.getBoard());
    setGameState(engine.getState());
    setScore(0);
    setAddRowsRemaining(engine.getState().maxAddRows);
    setShowLevelSelect(false);
    setSelectedCell(null);
    setComboCount(0);
  }, [comboCount]);

  const handleCellPress = (row: number, col: number) => {
    if (!gameEngine) return;

    const cell = board[row][col];
    if (cell.state !== 'active') return;

    if (selectedCell) {
      if (selectedCell.row === row && selectedCell.col === col) {
        setSelectedCell(null);
        return;
      }
    }

    const success = gameEngine.selectCell(row, col);
    if (success) {
      setSelectedCell(null);
      setGameState(gameEngine.getState());
      setScore(gameEngine.getStats().score);
    } else {
      setSelectedCell({ row, col });
    }
  };

  const handleAddRow = () => {
    if (!gameEngine) return;

    const success = gameEngine.addRow();
    if (success) {
      setGameState(gameEngine.getState());
      setAddRowsRemaining(gameEngine.getState().maxAddRows - gameEngine.getState().addRowsUsed);
      setSelectedCell(null);
    } else {
      Alert.alert('Cannot Add Row', 'No more add rows available or game is complete.');
    }
  };

  const renderCell = (cell: Cell, row: number, col: number) => {
    const isSelected = selectedCell?.row === row && selectedCell?.col === col;
    const isMatched = matchEffects.some(e => e.row === row && e.col === col);

    return (
      <TouchableOpacity
        key={`${row}-${col}`}
        style={[
          styles.cell,
          cell.state === 'empty' && styles.emptyCell,
          isSelected && styles.selectedCell,
          isMatched && styles.matchEffect,
        ]}
        onPress={() => handleCellPress(row, col)}
        disabled={cell.state !== 'active'}
      >
        <Text style={[
          styles.cellText,
          cell.state === 'empty' && styles.emptyCellText,
          isSelected && styles.selectedCellText,
        ]}>
          {cell.state === 'active' ? cell.value : ''}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderBoard = () => {
    if (board.length === 0) return null;

    return (
      <View style={styles.boardContainer}>
        {board.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((cell, colIndex) => renderCell(cell, rowIndex, colIndex))}
          </View>
        ))}
      </View>
    );
  };

  const renderLevelSelect = () => {
    const levels = Array.from({ length: 20 }, (_, i) => i + 1);

    return (
      <View style={styles.levelSelectContainer}>
        <Text style={styles.title}>Number Match</Text>
        <Text style={styles.subtitle}>Select Level</Text>
        <ScrollView style={styles.levelGrid}>
          {levels.map(level => {
            const config = getLevelConfig(level);
            return (
              <TouchableOpacity
                key={level}
                style={[
                  styles.levelButton,
                  config.isReliefLevel && styles.reliefLevelButton,
                ]}
                onPress={() => startGame(level)}
              >
                <Text style={styles.levelButtonText}>{level}</Text>
                <Text style={styles.levelButtonSubtext}>
                  {config.isReliefLevel ? '★' : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  const renderGame = () => {
    if (!gameState) return null;

    const config = getLevelConfig(currentLevel);

    return (
      <View style={styles.gameContainer}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.menuButton}
            onPress={() => setShowLevelSelect(true)}
          >
            <Text style={styles.menuButtonText}>← Menu</Text>
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.levelText}>Level {currentLevel}</Text>
            <Text style={styles.scoreText}>Score: {score}</Text>
          </View>
          <View style={styles.headerStats}>
            <Text style={styles.statsText}>Add Rows: {addRowsRemaining}</Text>
          </View>
        </View>

        <ScrollView 
          style={styles.boardScrollView}
          contentContainerStyle={styles.boardScrollContent}
        >
          {renderBoard()}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[
              styles.addButton,
              addRowsRemaining <= 0 && styles.addButtonDisabled,
            ]}
            onPress={handleAddRow}
            disabled={addRowsRemaining <= 0}
          >
            <Text style={styles.addButtonText}>+ Add Row</Text>
          </TouchableOpacity>

          <View style={styles.gameInfo}>
            <Text style={styles.infoText}>Matches: {gameState.matchesFound}/{gameState.board.totalMatches}</Text>
            <Text style={styles.infoText}>Rescues: {gameState.rescueCount}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {showLevelSelect ? renderLevelSelect() : renderGame()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  levelSelectContainer: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#e94560',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: '#eee',
    textAlign: 'center',
    marginBottom: 30,
  },
  levelGrid: {
    flex: 1,
  },
  levelButton: {
    width: 60,
    height: 60,
    backgroundColor: '#16213e',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 5,
    borderWidth: 2,
    borderColor: '#0f3460',
  },
  reliefLevelButton: {
    backgroundColor: '#533483',
    borderColor: '#e94560',
  },
  levelButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  levelButtonSubtext: {
    fontSize: 12,
    color: '#e94560',
  },
  gameContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#16213e',
    borderBottomWidth: 2,
    borderBottomColor: '#0f3460',
  },
  menuButton: {
    padding: 10,
  },
  menuButtonText: {
    color: '#e94560',
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerInfo: {
    alignItems: 'center',
  },
  levelText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  scoreText: {
    fontSize: 14,
    color: '#aaa',
  },
  headerStats: {
    alignItems: 'flex-end',
  },
  statsText: {
    fontSize: 14,
    color: '#e94560',
  },
  boardScrollView: {
    flex: 1,
  },
  boardScrollContent: {
    padding: BOARD_PADDING,
    alignItems: 'center',
  },
  boardContainer: {
    backgroundColor: '#16213e',
    borderRadius: 10,
    padding: 10,
    borderWidth: 2,
    borderColor: '#0f3460',
  },
  row: {
    flexDirection: 'row',
    marginBottom: 5,
  },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    backgroundColor: '#0f3460',
    justifyContent: 'center',
    alignItems: 'center',
    margin: 2,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#533483',
  },
  emptyCell: {
    backgroundColor: '#1a1a2e',
    borderColor: '#1a1a2e',
  },
  selectedCell: {
    backgroundColor: '#e94560',
    borderColor: '#fff',
    transform: [{ scale: 1.1 }],
  },
  matchEffect: {
    backgroundColor: '#4CAF50',
  },
  cellText: {
    fontSize: CELL_SIZE * 0.4,
    fontWeight: 'bold',
    color: '#fff',
  },
  emptyCellText: {
    color: 'transparent',
  },
  selectedCellText: {
    color: '#fff',
  },
  footer: {
    padding: 15,
    backgroundColor: '#16213e',
    borderTopWidth: 2,
    borderTopColor: '#0f3460',
  },
  addButton: {
    backgroundColor: '#e94560',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  addButtonDisabled: {
    backgroundColor: '#533483',
    opacity: 0.5,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  gameInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  infoText: {
    color: '#aaa',
    fontSize: 14,
  },
});