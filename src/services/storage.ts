import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  type AppSettings,
  type Difficulty,
  type GameMode,
  getRecordKey,
  type PlayerStats,
} from '../game/types';

const SETTINGS_KEY = '@sopa_de_letras/settings_v1';
const STATS_KEY = '@sopa_de_letras/stats_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  hapticsEnabled: true,
};

export const DEFAULT_STATS: PlayerStats = {
  gamesWon: 0,
  gamesPlayed: 0,
  totalWordsFound: 0,
  bestScore: 0,
  currentStreak: 0,
  bestStreak: 0,
  records: {},
};

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean'
          ? parsed.hapticsEnabled
          : DEFAULT_SETTINGS.hapticsEnabled,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Non-fatal: keep in-memory settings
  }
}

export async function loadStats(): Promise<PlayerStats> {
  try {
    const raw = await AsyncStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      gamesWon: parsed.gamesWon ?? 0,
      gamesPlayed: parsed.gamesPlayed ?? 0,
      totalWordsFound: parsed.totalWordsFound ?? 0,
      bestScore: parsed.bestScore ?? 0,
      currentStreak: parsed.currentStreak ?? 0,
      bestStreak: parsed.bestStreak ?? 0,
      records: parsed.records ?? {},
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export async function saveStats(stats: PlayerStats): Promise<void> {
  try {
    await AsyncStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Non-fatal: keep in-memory stats
  }
}

export function applyGameResultToStats(
  stats: PlayerStats,
  params: {
    won: boolean;
    categoryId: string;
    difficulty: Difficulty;
    mode: GameMode;
    elapsedSeconds: number;
    score: number;
    wordsFound: number;
  }
): { nextStats: PlayerStats; isNewRecord: boolean } {
  const key = getRecordKey(params.categoryId, params.difficulty, params.mode);
  const existing = stats.records[key];
  let isNewRecord = false;

  const nextRecords = { ...stats.records };
  if (params.won) {
    const prevBestTime = existing?.bestTimeSeconds ?? null;
    const prevBestScore = existing?.bestScore ?? 0;
    const isFaster =
      prevBestTime === null || params.elapsedSeconds < prevBestTime;
    const isHigherScore = params.score > prevBestScore;
    isNewRecord =
      params.mode === 'timed'
        ? isHigherScore || existing === undefined
        : isFaster;

    nextRecords[key] = {
      bestTimeSeconds: isFaster ? params.elapsedSeconds : prevBestTime,
      bestScore: Math.max(prevBestScore, params.score),
      completions: (existing?.completions ?? 0) + 1,
    };
  }

  const nextStreak = params.won ? stats.currentStreak + 1 : 0;

  const nextStats: PlayerStats = {
    gamesWon: stats.gamesWon + (params.won ? 1 : 0),
    gamesPlayed: stats.gamesPlayed + 1,
    totalWordsFound: stats.totalWordsFound + params.wordsFound,
    bestScore: Math.max(stats.bestScore, params.score),
    currentStreak: nextStreak,
    bestStreak: Math.max(stats.bestStreak, nextStreak),
    records: nextRecords,
  };

  return { nextStats, isNewRecord };
}
