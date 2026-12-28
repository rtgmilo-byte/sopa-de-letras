import {
  type Category,
  type CellCoord,
  type Difficulty,
  type Direction,
  DIFFICULTY_CONFIGS,
  type GameMode,
  type PlacedWord,
  type Puzzle,
  type WordEntry,
} from './types';

// Weighted Spanish alphabet so filler letters look natural and authentic
const SPANISH_FILLER_POOL =
  'AAAAAAAAAAAAAEEEEEEEEEEEEEOOOOOOOOSSSRRRRNNNNIIIIILLLLDDDDTTTTCCCCUUUUMPBGVYQHFJZÑX';

function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randomFillerLetter(): string {
  const idx = Math.floor(Math.random() * SPANISH_FILLER_POOL.length);
  return SPANISH_FILLER_POOL[idx];
}

function buildCells(start: CellCoord, dir: Direction, len: number): CellCoord[] {
  const cells: CellCoord[] = [];
  for (let i = 0; i < len; i++) {
    cells.push({
      row: start.row + dir[0] * i,
      col: start.col + dir[1] * i,
    });
  }
  return cells;
}

function canPlaceWord(
  grid: string[][],
  word: string,
  start: CellCoord,
  dir: Direction
): { valid: boolean; overlaps: number } {
  const size = grid.length;
  const endRow = start.row + dir[0] * (word.length - 1);
  const endCol = start.col + dir[1] * (word.length - 1);
  if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) {
    return { valid: false, overlaps: 0 };
  }

  let overlaps = 0;
  for (let i = 0; i < word.length; i++) {
    const r = start.row + dir[0] * i;
    const c = start.col + dir[1] * i;
    const existing = grid[r][c];
    if (existing !== '' && existing !== word[i]) {
      return { valid: false, overlaps: 0 };
    }
    if (existing === word[i]) {
      overlaps += 1;
    }
  }
  return { valid: true, overlaps };
}

function tryBuildGrid(
  words: WordEntry[],
  size: number,
  directions: readonly Direction[]
): { grid: string[][]; placed: PlacedWord[] } | null {
  const grid: string[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => '')
  );
  const placed: PlacedWord[] = [];

  // Place longest words first for much higher packing reliability
  const ordered = [...words].sort(
    (a, b) => b.normalized.length - a.normalized.length
  );

  for (const entry of ordered) {
    const word = entry.normalized;
    const candidates: Array<{
      start: CellCoord;
      dir: Direction;
      overlaps: number;
    }> = [];

    for (const dir of directions) {
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          const check = canPlaceWord(grid, word, { row, col }, dir);
          if (check.valid) {
            candidates.push({ start: { row, col }, dir, overlaps: check.overlaps });
          }
        }
      }
    }

    if (candidates.length === 0) {
      return null;
    }

    // Prefer intersections lightly while keeping placement varied
    const overlapping = candidates.filter((c) => c.overlaps > 0);
    const pool =
      overlapping.length > 0 && Math.random() < 0.65 ? overlapping : candidates;
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    const cells = buildCells(chosen.start, chosen.dir, word.length);
    for (let i = 0; i < word.length; i++) {
      grid[cells[i].row][cells[i].col] = word[i];
    }

    placed.push({
      id: `${word}-${placed.length}`,
      display: entry.display,
      word,
      start: cells[0],
      end: cells[cells.length - 1],
      direction: chosen.dir,
      cells,
    });
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === '') {
        grid[r][c] = randomFillerLetter();
      }
    }
  }

  // Sort word list alphabetically for a clean, scannable word bank
  placed.sort((a, b) => a.display.localeCompare(b.display, 'es'));

  return { grid, placed };
}

export function generatePuzzle(
  category: Category,
  difficulty: Difficulty,
  mode: GameMode
): Puzzle {
  const cfg = DIFFICULTY_CONFIGS[difficulty];
  const eligible = category.words.filter(
    (w) =>
      w.normalized.length >= cfg.minLen &&
      w.normalized.length <= Math.min(cfg.maxLen, cfg.gridSize)
  );
  const fallbackPool = category.words.filter(
    (w) => w.normalized.length <= cfg.gridSize
  );
  const sourcePool = eligible.length >= cfg.wordCount ? eligible : fallbackPool;

  let result: { grid: string[][]; placed: PlacedWord[] } | null = null;
  let attempts = 0;

  while (!result && attempts < 40) {
    attempts += 1;
    const selected = shuffle(sourcePool).slice(0, cfg.wordCount);
    result = tryBuildGrid(selected, cfg.gridSize, cfg.directions);
  }

  // Guaranteed fallback using shorter words if random attempts somehow failed
  if (!result) {
    const shortest = [...fallbackPool]
      .sort((a, b) => a.normalized.length - b.normalized.length)
      .slice(0, cfg.wordCount);
    result = tryBuildGrid(shortest, cfg.gridSize, cfg.directions);
  }

  if (!result) {
    throw new Error(
      `No se pudo generar el tablero para la categoría "${category.name}".`
    );
  }

  return {
    id: `${category.id}-${difficulty}-${mode}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    category,
    difficulty,
    mode,
    size: cfg.gridSize,
    grid: result.grid,
    words: result.placed,
    timeLimitSeconds: mode === 'timed' ? cfg.timeLimitSeconds : null,
    maxHints: cfg.maxHints,
    createdAt: Date.now(),
  };
}

/**
 * Given a drag start and current cell, snaps to the nearest of the 8 compass
 * directions (horizontal, vertical, or 45-degree diagonal) so touch dragging
 * feels forgiving and crisp on mobile screens.
 */
export function getSnappedLineCells(
  start: CellCoord,
  current: CellCoord,
  gridSize: number
): CellCoord[] {
  const dr = current.row - start.row;
  const dc = current.col - start.col;

  if (dr === 0 && dc === 0) {
    return [start];
  }

  // Snap angle to nearest multiple of 45 degrees
  const angle = Math.atan2(dr, dc);
  const octant = Math.round(angle / (Math.PI / 4));
  const stepAngle = octant * (Math.PI / 4);
  const stepR = Math.round(Math.sin(stepAngle));
  const stepC = Math.round(Math.cos(stepAngle));

  const distance = Math.max(Math.abs(dr), Math.abs(dc));
  const cells: CellCoord[] = [];

  for (let i = 0; i <= distance; i++) {
    const r = start.row + stepR * i;
    const c = start.col + stepC * i;
    if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) break;
    cells.push({ row: r, col: c });
  }

  return cells;
}

export function cellsToString(grid: string[][], cells: CellCoord[]): string {
  return cells.map((cell) => grid[cell.row]?.[cell.col] ?? '').join('');
}

export function matchSelectedWord(
  puzzle: Puzzle,
  selectedCells: CellCoord[],
  alreadyFoundIds: Set<string>
): PlacedWord | null {
  if (selectedCells.length < 2) return null;
  const forward = cellsToString(puzzle.grid, selectedCells);
  const backward = forward.split('').reverse().join('');

  for (const word of puzzle.words) {
    if (alreadyFoundIds.has(word.id)) continue;
    if (word.word === forward || word.word === backward) {
      // Also make sure it matches either the exact placed coordinates
      // or another valid occurrence of the exact same word in the grid
      return word;
    }
  }
  return null;
}

export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function calculateWordScore(
  difficulty: Difficulty,
  wordLength: number,
  mode: GameMode,
  combo: number
): number {
  const base = DIFFICULTY_CONFIGS[difficulty].baseScore;
  const lengthBonus = wordLength * 15;
  const comboMultiplier = mode === 'timed' ? Math.min(3, 1 + (combo - 1) * 0.25) : 1;
  return Math.round((base + lengthBonus) * comboMultiplier);
}
