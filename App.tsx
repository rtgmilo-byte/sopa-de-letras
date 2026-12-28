import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type {
  AppSettings,
  Category,
  Difficulty,
  GameMode,
  PlayerStats,
} from './src/game/types';
import { CATEGORIES, getCategoryById } from './src/game/wordBank';
import { GameScreen } from './src/screens/GameScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { feedback } from './src/services/feedback';
import {
  applyGameResultToStats,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  loadSettings,
  loadStats,
  saveSettings,
  saveStats,
} from './src/services/storage';
import { THEME } from './src/theme';

export default function App() {
  const [screen, setScreen] = useState<'home' | 'game'>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    CATEGORIES[0].id
  );
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [mode, setMode] = useState<GameMode>('relaxed');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState<PlayerStats>(DEFAULT_STATS);
  const statsRef = useRef<PlayerStats>(DEFAULT_STATS);
  statsRef.current = stats;

  useEffect(() => {
    let mounted = true;
    feedback.init();

    Promise.all([loadSettings(), loadStats()]).then(
      ([loadedSettings, loadedStats]) => {
        if (!mounted) return;
        setSettings(loadedSettings);
        setStats(loadedStats);
        statsRef.current = loadedStats;
        feedback.configure(loadedSettings);
      }
    );

    return () => {
      mounted = false;
      feedback.dispose();
    };
  }, []);

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    feedback.configure(next);
    saveSettings(next);
  }, []);

  const handleToggleSound = useCallback(() => {
    updateSettings({ ...settings, soundEnabled: !settings.soundEnabled });
  }, [settings, updateSettings]);

  const handleToggleHaptics = useCallback(() => {
    updateSettings({ ...settings, hapticsEnabled: !settings.hapticsEnabled });
  }, [settings, updateSettings]);

  const handlePlay = useCallback((category?: Category) => {
    if (category) {
      setSelectedCategoryId(category.id);
    }
    setScreen('game');
  }, []);

  const handleNextCategory = useCallback(() => {
    const idx = CATEGORIES.findIndex((c) => c.id === selectedCategoryId);
    const next = CATEGORIES[(idx + 1) % CATEGORIES.length];
    setSelectedCategoryId(next.id);
  }, [selectedCategoryId]);

  const handleFinishGame = useCallback(
    (result: {
      won: boolean;
      categoryId: string;
      difficulty: Difficulty;
      mode: GameMode;
      elapsedSeconds: number;
      score: number;
      wordsFound: number;
    }) => {
      const { nextStats, isNewRecord } = applyGameResultToStats(
        statsRef.current,
        result
      );
      statsRef.current = nextStats;
      setStats(nextStats);
      saveStats(nextStats);
      return isNewRecord;
    },
    []
  );

  const activeCategory = getCategoryById(selectedCategoryId);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.container}>
          {screen === 'home' ? (
            <HomeScreen
              selectedCategoryId={selectedCategoryId}
              difficulty={difficulty}
              mode={mode}
              settings={settings}
              stats={stats}
              onSelectCategory={setSelectedCategoryId}
              onSelectDifficulty={setDifficulty}
              onSelectMode={setMode}
              onToggleSound={handleToggleSound}
              onToggleHaptics={handleToggleHaptics}
              onPlay={handlePlay}
            />
          ) : (
            <GameScreen
              category={activeCategory}
              difficulty={difficulty}
              mode={mode}
              settings={settings}
              currentStreak={stats.currentStreak}
              onToggleSound={handleToggleSound}
              onBackHome={() => setScreen('home')}
              onNextCategory={handleNextCategory}
              onFinishGame={handleFinishGame}
            />
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
});
