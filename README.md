# Number Match Puzzle Game

A deterministic Number Match puzzle game built with **React Native (0.73.6)**. No random number generation — every board, every row, every match is controlled by seeded deterministic logic with a 100% completion guarantee.

---

## Quick Start

**Pre-built APK**: `release/app-debug.apk` — install directly on Android.

**Build from source (PowerShell, no Android Studio required):**

```powershell
$env:JAVA_HOME = "C:\tools\jdk-17.0.2"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"

npm install
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res
cd android
.\gradlew.bat assembleDebug
```

Or run the build script:
```powershell
.\build.ps1
```

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`

---

## How to Play

- **Grid**: 9 columns × 3 rows. Numbers 1–9.
- **Match Types**:
  - **Same Number**: Tap two identical numbers (e.g., 5 & 5)
  - **Sum to 10**: Tap two numbers that add to 10 (e.g., 3 & 7)
- **Directions**: Horizontal, Vertical, Diagonal, and Wrap-Around (end of one row connects to start of next)
- **Select cells**: Tap one cell (highlights), tap another. Match = cleared. No match = second cell stays selected.
- **Add Row**: When no moves are available, tap **+ Add Row** (6 uses per level).
- **Goal**: Clear all cells to complete the level.

---

## Key Mechanics

### Deterministic Seeding
Every level uses a date-based seed so the same level plays identically on the same day. No randomness in board generation, match detection, or row addition.

### Sawtooth Difficulty Curve
Difficulty follows a controlled wave pattern across 20 levels:

| Wave | Levels | Pattern |
|------|--------|---------|
| 1    | 1–5    | Increasing difficulty |
| —    | 6      | Relief (easier) |
| 2    | 7–10   | Increasing, peaks higher |
| —    | 11     | Relief |
| 3    | 12–15  | Increasing |
| —    | 16     | Relief |
| 4    | 17–20  | Increasing to max |

### Rescue System
If the player taps **Add Row twice without making a match** in between, the next row is force-generated with guaranteed matches. Prevents frustration from deadlock.

### Straggler Cleanup
When 3+ rows each contain only 1 active cell, the next Add Row targets those isolated cells and pairs them with matching values.

### Auto-Sweep (Stalemate)
After all 6 Add Rows are exhausted, tapping any cell auto-clears remaining cells at 50 points each and completes the level. 100% completability guaranteed.

---

## Project Structure

```
number-match-game/
├── App.tsx                        # Main UI (level select + game board)
├── index.js                       # Entry point
├── src/
│   ├── core/
│   │   ├── Types.ts               # Core type definitions
│   │   ├── SeededRandom.ts        # Deterministic PRNG (xorshift128+)
│   │   ├── BoardGenerator.ts      # Initial board generation (MRV greedy)
│   │   ├── GameEngine.ts          # Main game loop & state management
│   │   ├── MatchEngine.ts         # Match detection (4 directions + wrap)
│   │   ├── RescueSystem.ts        # Player frustration detection
│   │   ├── StragglerCleanup.ts    # Isolated row cleanup
│   │   └── __tests__/             # Test suite
│   └── config/
│       └── LevelsConfig.ts        # 20 level configurations
├── android/                       # Android native project
└── package.json
```

---

## Tests

```bash
npm test
```

34 tests covering:
- Match detection (same number + sum to 10, all 4 directions)
- Game engine state machine
- Rescue system triggers (soft + hard)
- Straggler cleanup detection
- Simulation: all 20 levels at 100% win rate

---

## Building APK

### Prerequisites
- Node.js >= 18
- JDK 17
- Android SDK (platform 33, build-tools 33.0.1)

### Debug APK
```bash
cd android
gradlew assembleDebug
```

### Release APK
```bash
cd android
gradlew assembleRelease
```

---

## Tech Stack

- **React Native** 0.73.6
- **TypeScript**
- **Android SDK** 33 (minSdk 21)
- **Gradle** 8.3
- **Jest** (testing)

---

## Performance

- Board generation: < 100ms
- Match detection: < 50ms
- Add Row generation: < 20ms
- Memory: < 50MB

---

## License

MIT
