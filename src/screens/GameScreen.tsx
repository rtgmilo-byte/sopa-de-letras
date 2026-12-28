import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ResultModal } from '../components/ResultModal';
import { WordGrid } from '../components/WordGrid';
import { WordList } from '../components/WordList';
import {
  calculateWordScore,
  cellsToString,
  formatTime,
  generatePuzzle,
  matchSelectedWord,
} from '../game/generator';
import {
  type AppSettings,
  type Category,
  type CellCoord,
  type Difficulty,
  DIFFICULTY_CONFIGS,
  type FoundWord,
  type GameMode,
  type Puzzle,
} from '../game/types';
import { feedback } from '../services/feedback';
import { SHADOW, THEME, WORD_HIGHLIGHT_COLORS } from '../theme';

interface GameScreenProps {
  category: Category;
  difficulty: Difficulty;
  mode: GameMode;
  settings: AppSettings;
  currentStreak: number;
  onToggleSound: () => void;
  onBackHome: () => void;
  onNextCategory: () => void;
  onFinishGame: (result: {
    won: boolean;
    categoryId: string;
    difficulty: Difficulty;
    mode: GameMode;
    elapsedSeconds: number;
    score: number;
    wordsFound: number;
  }) => boolean; // returns isNewRecord
}

export function GameScreen({
  category,
  difficulty,
  mode,
  settings,
  currentStreak,
  onToggleSound,
  onBackHome,
  onNextCategory,
  onFinishGame,
}: GameScreenProps) {
  const { width, height } = useWindowDimensions();

  const boardSize = useMemo(() => {
    const maxByWidth = width - 32;
    const maxByHeight = Math.max(280, height * 0.49);
    return Math.round(Math.min(430, maxByWidth, maxByHeight));
  }, [width, height]);

  const [puzzle, setPuzzle] = useState<Puzzle>(() =>
    generatePuzzle(category, difficulty, mode)
  );
  const [foundWords, setFoundWords] = useState<FoundWord[]>([]);
  const [selectionPreview, setSelectionPreview] = useState<string>('');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [hintsRemaining, setHintsRemaining] = useState<number>(
    DIFFICULTY_CONFIGS[difficulty].maxHints
  );
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const [hintTarget, setHintTarget] = useState<{
    wordId: string;
    cell: CellCoord;
  } | null>(null);
  const [errorPulse, setErrorPulse] = useState<number>(0);
  const [gameState, setGameState] = useState<'playing' | 'won' | 'timeout'>(
    'playing'
  );
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);
  const [revealMissed, setRevealMissed] = useState<boolean>(false);

  const lastFoundAtRef = useRef<number>(0);
  const finishedRef = useRef<boolean>(false);
  const foundCountRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);

  foundCountRef.current = foundWords.length;
  scoreRef.current = score;
  elapsedRef.current = elapsedSeconds;

  const startFreshPuzzle = useCallback(
    (nextCat: Category) => {
      const next = generatePuzzle(nextCat, difficulty, mode);
      setPuzzle(next);
      setFoundWords([]);
      setSelectionPreview('');
      setElapsedSeconds(0);
      setScore(0);
      setCombo(0);
      setHintsRemaining(next.maxHints);
      setHintsUsed(0);
      setHintTarget(null);
      setErrorPulse(0);
      setGameState('playing');
      setModalVisible(false);
      setIsNewRecord(false);
      setRevealMissed(false);
      lastFoundAtRef.current = 0;
      finishedRef.current = false;
    },
    [difficulty, mode]
  );

  // Re-generate when parent advances to next category
  useEffect(() => {
    if (puzzle.category.id !== category.id) {
      startFreshPuzzle(category);
    }
  }, [category, puzzle.category.id, startFreshPuzzle]);

  // Game clock (elapsed in relaxed, countdown display in timed)
  useEffect(() => {
    if (gameState !== 'playing') return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (
          mode === 'timed' &&
          puzzle.timeLimitSeconds !== null &&
          next >= puzzle.timeLimitSeconds &&
          !finishedRef.current
        ) {
          finishedRef.current = true;
          feedback.onTimeout();
          onFinishGame({
            won: false,
            categoryId: puzzle.category.id,
            difficulty,
            mode,
            elapsedSeconds: puzzle.timeLimitSeconds,
            score: scoreRef.current,
            wordsFound: foundCountRef.current,
          });
          setGameState('timeout');
          setModalVisible(true);
          return puzzle.timeLimitSeconds;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [gameState, mode, puzzle, difficulty, onFinishGame]);

  const foundMap = useMemo(() => {
    const map = new Map<string, FoundWord>();
    for (const fw of foundWords) {
      map.set(fw.wordId, fw);
    }
    return map;
  }, [foundWords]);

  const missedWords = useMemo(() => {
    if (!revealMissed) return [];
    return puzzle.words.filter((w) => !foundMap.has(w.id));
  }, [revealMissed, puzzle.words, foundMap]);

  const timeDisplaySeconds =
    mode === 'timed' && puzzle.timeLimitSeconds !== null
      ? Math.max(0, puzzle.timeLimitSeconds - elapsedSeconds)
      : elapsedSeconds;
  const isTimeCritical =
    mode === 'timed' && timeDisplaySeconds <= 20 && gameState === 'playing';

  const handleSelectionChange = useCallback(
    (cells: CellCoord[]) => {
      setSelectionPreview(cells.length > 0 ? cellsToString(puzzle.grid, cells) : '');
    },
    [puzzle.grid]
  );

  const handleSelectionEnd = useCallback(
    (cells: CellCoord[]) => {
      if (gameState !== 'playing' || finishedRef.current) return;
      const alreadyFoundIds = new Set(foundWords.map((fw) => fw.wordId));
      const matched = matchSelectedWord(puzzle, cells, alreadyFoundIds);

      if (!matched) {
        feedback.onWrongSelection();
        setErrorPulse((p) => p + 1);
        setCombo(0);
        return;
      }

      const now = Date.now();
      const withinComboWindow =
        lastFoundAtRef.current > 0 && now - lastFoundAtRef.current <= 12000;
      const nextCombo = withinComboWindow ? combo + 1 : 1;
      lastFoundAtRef.current = now;

      const color =
        WORD_HIGHLIGHT_COLORS[foundWords.length % WORD_HIGHLIGHT_COLORS.length];
      const earned = calculateWordScore(
        difficulty,
        matched.word.length,
        mode,
        nextCombo
      );

      const newFound: FoundWord = {
        wordId: matched.id,
        color,
        cells,
        start: cells[0],
        end: cells[cells.length - 1],
      };

      const nextFoundWords = [...foundWords, newFound];
      const nextScore = score + earned;

      setFoundWords(nextFoundWords);
      setScore(nextScore);
      setCombo(nextCombo);
      if (hintTarget?.wordId === matched.id) {
        setHintTarget(null);
      }

      if (nextFoundWords.length === puzzle.words.length) {
        finishedRef.current = true;
        const speedBonus =
          mode === 'timed' && puzzle.timeLimitSeconds !== null
            ? Math.max(0, (puzzle.timeLimitSeconds - elapsedRef.current) * 5)
            : 0;
        const noHintBonus = hintsUsed === 0 ? 150 : 0;
        const finalScore = nextScore + speedBonus + noHintBonus;
        setScore(finalScore);
        feedback.onWin();
        const record = onFinishGame({
          won: true,
          categoryId: puzzle.category.id,
          difficulty,
          mode,
          elapsedSeconds: Math.max(1, elapsedRef.current),
          score: finalScore,
          wordsFound: nextFoundWords.length,
        });
        setIsNewRecord(record);
        setGameState('won');
        setTimeout(() => setModalVisible(true), 420);
      } else {
        feedback.onWordFound();
      }
    },
    [
      gameState,
      foundWords,
      puzzle,
      combo,
      difficulty,
      mode,
      score,
      hintTarget,
      hintsUsed,
      onFinishGame,
    ]
  );

  const handleUseHint = () => {
    if (gameState !== 'playing' || hintsRemaining <= 0) return;
    const remaining = puzzle.words.filter((w) => !foundMap.has(w.id));
    if (remaining.length === 0) return;
    const target =
      remaining.find((w) => w.id !== hintTarget?.wordId) ?? remaining[0];
    setHintTarget({ wordId: target.id, cell: target.start });
    setHintsRemaining((prev) => prev - 1);
    setHintsUsed((prev) => prev + 1);
    feedback.onHint();
  };

  const handleCellStep = useCallback(() => {
    feedback.onCellStep();
  }, []);

  const progressPct =
    puzzle.words.length > 0
      ? Math.round((foundWords.length / puzzle.words.length) * 100)
      : 0;

  return (
    <View style={styles.root}>
      {/* Top navigation & timer bar */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityLabel="Volver al inicio"
          onPress={() => {
            feedback.onButtonTap();
            onBackHome();
          }}
          style={styles.iconBtn}
        >
          <Ionicons name="chevron-back" size={22} color={THEME.ink} />
        </Pressable>

        <View style={styles.titleCenter}>
          <Text style={styles.categoryTitle}>
            {puzzle.category.emoji} {puzzle.category.name}
          </Text>
          <Text style={styles.modeSubtitle}>
            {DIFFICULTY_CONFIGS[difficulty].label} ·{' '}
            {mode === 'timed' ? 'Contrarreloj' : 'Relajado'}
          </Text>
        </View>

        <View style={styles.topRight}>
          <Pressable
            accessibilityLabel="Sonido"
            onPress={() => {
              feedback.onButtonTap();
              onToggleSound();
            }}
            style={styles.iconBtnSmall}
          >
            <Ionicons
              name={settings.soundEnabled ? 'volume-high' : 'volume-mute'}
              size={17}
              color={settings.soundEnabled ? THEME.primary : THEME.inkMuted}
            />
          </Pressable>
          <Pressable
            accessibilityLabel="Nueva sopa de letras"
            onPress={() => {
              feedback.onButtonTap();
              startFreshPuzzle(puzzle.category);
            }}
            style={styles.iconBtnSmall}
          >
            <Ionicons name="refresh" size={18} color={THEME.ink} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        scrollEnabled={selectionPreview.length === 0}
        showsVerticalScrollIndicator={false}
      >
        {/* Status bar: timer, progress, score, hint */}
        <View style={styles.hudRow}>
          <View
            style={[
              styles.hudPill,
              isTimeCritical && styles.hudPillCritical,
            ]}
          >
            <Ionicons
              name={mode === 'timed' ? 'timer' : 'time-outline'}
              size={15}
              color={isTimeCritical ? THEME.danger : THEME.inkSoft}
            />
            <Text
              style={[
                styles.hudValue,
                isTimeCritical && { color: THEME.danger },
              ]}
            >
              {formatTime(timeDisplaySeconds)}
            </Text>
          </View>

          <View style={styles.hudPill}>
            <Ionicons name="sparkles" size={14} color={THEME.gold} />
            <Text style={styles.hudValue}>{score}</Text>
            {mode === 'timed' && combo >= 2 && (
              <Text style={styles.comboBadge}>×{combo}</Text>
            )}
          </View>

          <Pressable
            onPress={handleUseHint}
            disabled={hintsRemaining <= 0 || gameState !== 'playing'}
            style={({ pressed }) => [
              styles.hintBtn,
              (hintsRemaining <= 0 || gameState !== 'playing') &&
                styles.hintBtnDisabled,
              pressed && { opacity: 0.8 },
            ]}
          >
            <Ionicons
              name="bulb"
              size={15}
              color={hintsRemaining > 0 ? '#92610A' : THEME.inkMuted}
            />
            <Text
              style={[
                styles.hintBtnText,
                hintsRemaining <= 0 && { color: THEME.inkMuted },
              ]}
            >
              Pista ({hintsRemaining})
            </Text>
          </Pressable>
        </View>

        {/* Live drag word preview */}
        <View style={styles.previewWrap}>
          {selectionPreview.length > 0 ? (
            <View style={styles.previewPill}>
              <Text style={styles.previewText}>{selectionPreview}</Text>
            </View>
          ) : gameState === 'timeout' && revealMissed ? (
            <Pressable
              onPress={() => startFreshPuzzle(puzzle.category)}
              style={styles.replayBanner}
            >
              <Text style={styles.replayBannerText}>
                Mostrando palabras faltantes · Toca para reintentar
              </Text>
            </Pressable>
          ) : (
            <Text style={styles.helperText}>
              Desliza horizontal, vertical o diagonal
            </Text>
          )}
        </View>

        {/* Interactive grid */}
        <View style={styles.gridWrapper}>
          <WordGrid
            grid={puzzle.grid}
            boardSize={boardSize}
            foundWords={foundWords}
            revealedWords={missedWords}
            hintCell={hintTarget?.cell ?? null}
            disabled={gameState !== 'playing'}
            errorPulse={errorPulse}
            onSelectionChange={handleSelectionChange}
            onSelectionEnd={handleSelectionEnd}
            onCellStep={handleCellStep}
          />
        </View>

        {/* Progress meter */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Palabras encontradas</Text>
            <Text style={styles.progressCount}>
              {foundWords.length} / {puzzle.words.length}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${progressPct}%`,
                  backgroundColor: puzzle.category.color,
                },
              ]}
            />
          </View>
        </View>

        {/* Word bank */}
        <WordList
          words={puzzle.words}
          foundMap={foundMap}
          hintedWordId={hintTarget?.wordId ?? null}
          revealMissed={revealMissed}
        />
      </ScrollView>

      <ResultModal
        visible={modalVisible}
        won={gameState === 'won'}
        mode={mode}
        categoryName={puzzle.category.name}
        categoryEmoji={puzzle.category.emoji}
        elapsedSeconds={elapsedSeconds}
        score={score}
        foundCount={foundWords.length}
        totalCount={puzzle.words.length}
        hintsUsed={hintsUsed}
        isNewRecord={isNewRecord}
        currentStreak={currentStreak}
        onNextCategory={() => {
          setModalVisible(false);
          onNextCategory();
        }}
        onReplay={() => startFreshPuzzle(puzzle.category)}
        onHome={onBackHome}
        onInspectBoard={() => {
          setRevealMissed(true);
          setModalVisible(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 6,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.soft,
  },
  topRight: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtnSmall: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCenter: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 8,
  },
  categoryTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: THEME.ink,
  },
  modeSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.inkMuted,
    marginTop: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
  },
  hudPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  hudPillCritical: {
    backgroundColor: THEME.dangerSoft,
    borderColor: `${THEME.danger}80`,
  },
  hudValue: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.ink,
    fontVariant: ['tabular-nums'],
  },
  comboBadge: {
    fontSize: 12,
    fontWeight: '900',
    color: THEME.accent,
    marginLeft: 2,
  },
  hintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.goldSoft,
    borderWidth: 1,
    borderColor: '#EBC97D',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  hintBtnDisabled: {
    backgroundColor: THEME.surfaceMuted,
    borderColor: THEME.border,
  },
  hintBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92610A',
  },
  previewWrap: {
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
  previewPill: {
    backgroundColor: THEME.ink,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 5,
  },
  previewText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2.2,
  },
  helperText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.inkMuted,
  },
  replayBanner: {
    backgroundColor: THEME.dangerSoft,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  replayBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.danger,
  },
  gridWrapper: {
    alignItems: 'center',
    marginVertical: 4,
  },
  progressSection: {
    marginTop: 14,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.inkSoft,
  },
  progressCount: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.ink,
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: THEME.bgAccent,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
});
