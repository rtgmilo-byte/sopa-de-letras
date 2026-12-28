export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameMode = 'relaxed' | 'timed';

export type Direction = readonly [dr: number, dc: number];

export interface CellCoord {
  row: number;
  col: number;
}

export interface WordEntry {
  display: string;
  normalized: string;
}

export interface Category {
  id: string;
  name: string;
  emoji: string;
  color: string;
  softColor: string;
  description: string;
  words: WordEntry[];
}

export interface PlacedWord {
  id: string;
  display: string;
  word: string; // normalized uppercase (keeps Ñ)
  start: CellCoord;
  end: CellCoord;
  direction: Direction;
  cells: CellCoord[];
}

export interface FoundWord {
  wordId: string;
  color: string;
  cells: CellCoord[];
  start: CellCoord;
  end: CellCoord;
}

export interface Puzzle {
  id: string;
  category: Category;
  difficulty: Difficulty;
  mode: GameMode;
  size: number;
  grid: string[][];
  words: PlacedWord[];
  timeLimitSeconds: number | null;
  maxHints: number;
  createdAt: number;
}

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  subtitle: string;
  gridSize: number;
  wordCount: number;
  minLen: number;
  maxLen: number;
  timeLimitSeconds: number;
  maxHints: number;
  baseScore: number;
  directions: readonly Direction[];
}

export interface AppSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

export interface RecordEntry {
  bestTimeSeconds: number | null;
  bestScore: number;
  completions: number;
}

export interface PlayerStats {
  gamesWon: number;
  gamesPlayed: number;
  totalWordsFound: number;
  bestScore: number;
  currentStreak: number;
  bestStreak: number;
  records: Record<string, RecordEntry>;
}

export const ALL_DIRECTIONS: readonly Direction[] = [
  [0, 1],   // derecha
  [1, 0],   // abajo
  [1, 1],   // diagonal abajo-derecha
  [-1, 1],  // diagonal arriba-derecha
  [0, -1],  // izquierda
  [-1, 0],  // arriba
  [-1, -1], // diagonal arriba-izquierda
  [1, -1],  // diagonal abajo-izquierda
];

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Fácil',
    subtitle: '8×8 · 6 palabras',
    gridSize: 8,
    wordCount: 6,
    minLen: 3,
    maxLen: 7,
    timeLimitSeconds: 150,
    maxHints: 3,
    baseScore: 100,
    directions: [
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  },
  medium: {
    id: 'medium',
    label: 'Medio',
    subtitle: '10×10 · 8 palabras',
    gridSize: 10,
    wordCount: 8,
    minLen: 4,
    maxLen: 9,
    timeLimitSeconds: 180,
    maxHints: 3,
    baseScore: 150,
    directions: [
      [0, 1],
      [1, 0],
      [1, 1],
      [-1, 1],
      [0, -1],
      [-1, 0],
    ],
  },
  hard: {
    id: 'hard',
    label: 'Difícil',
    subtitle: '12×12 · 11 palabras',
    gridSize: 12,
    wordCount: 11,
    minLen: 4,
    maxLen: 11,
    timeLimitSeconds: 210,
    maxHints: 2,
    baseScore: 220,
    directions: ALL_DIRECTIONS,
  },
};

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard'];

export function getRecordKey(
  categoryId: string,
  difficulty: Difficulty,
  mode: GameMode
): string {
  return `${categoryId}:${difficulty}:${mode}`;
}
