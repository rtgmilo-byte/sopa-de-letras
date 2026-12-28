import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { formatTime } from '../game/generator';
import {
  type AppSettings,
  type Category,
  type Difficulty,
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  type GameMode,
  getRecordKey,
  type PlayerStats,
} from '../game/types';
import { CATEGORIES } from '../game/wordBank';
import { feedback } from '../services/feedback';
import { SHADOW, THEME } from '../theme';

interface HomeScreenProps {
  selectedCategoryId: string;
  difficulty: Difficulty;
  mode: GameMode;
  settings: AppSettings;
  stats: PlayerStats;
  onSelectCategory: (id: string) => void;
  onSelectDifficulty: (d: Difficulty) => void;
  onSelectMode: (m: GameMode) => void;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onPlay: (category?: Category) => void;
}

export function HomeScreen({
  selectedCategoryId,
  difficulty,
  mode,
  settings,
  stats,
  onSelectCategory,
  onSelectDifficulty,
  onSelectMode,
  onToggleSound,
  onToggleHaptics,
  onPlay,
}: HomeScreenProps) {
  const selectedCategory =
    CATEGORIES.find((c) => c.id === selectedCategoryId) ?? CATEGORIES[0];

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top bar: Brand + audio/haptics toggles */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>JUEGO DE PALABRAS</Text>
            <Text style={styles.title}>Sopa de Letras</Text>
          </View>
          <View style={styles.togglesRow}>
            <Pressable
              accessibilityLabel="Activar o silenciar sonido"
              onPress={() => {
                feedback.onButtonTap();
                onToggleSound();
              }}
              style={[
                styles.iconToggle,
                !settings.soundEnabled && styles.iconToggleMuted,
              ]}
            >
              <Ionicons
                name={settings.soundEnabled ? 'volume-high' : 'volume-mute'}
                size={19}
                color={settings.soundEnabled ? THEME.primary : THEME.inkMuted}
              />
            </Pressable>
            <Pressable
              accessibilityLabel="Activar o desactivar vibración"
              onPress={() => {
                feedback.onButtonTap();
                onToggleHaptics();
              }}
              style={[
                styles.iconToggle,
                !settings.hapticsEnabled && styles.iconToggleMuted,
              ]}
            >
              <Ionicons
                name={
                  settings.hapticsEnabled ? 'phone-portrait' : 'phone-portrait-outline'
                }
                size={18}
                color={settings.hapticsEnabled ? THEME.primary : THEME.inkMuted}
              />
            </Pressable>
          </View>
        </View>

        {/* Compact player stats ribbon */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.gamesWon}</Text>
            <Text style={styles.statLabel}>Victorias</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.bestScore}</Text>
            <Text style={styles.statLabel}>Mejor pts.</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>🔥 {stats.currentStreak}</Text>
            <Text style={styles.statLabel}>Racha</Text>
          </View>
        </View>

        {/* Game mode selector */}
        <Text style={styles.sectionTitle}>Modo de juego</Text>
        <View style={styles.modeSwitch}>
          <Pressable
            onPress={() => {
              feedback.onButtonTap();
              onSelectMode('relaxed');
            }}
            style={[
              styles.modeOption,
              mode === 'relaxed' && styles.modeOptionActive,
            ]}
          >
            <Ionicons
              name="leaf-outline"
              size={18}
              color={mode === 'relaxed' ? '#FFFFFF' : THEME.inkSoft}
            />
            <View>
              <Text
                style={[
                  styles.modeTitle,
                  mode === 'relaxed' && styles.modeTitleActive,
                ]}
              >
                Relajado
              </Text>
              <Text
                style={[
                  styles.modeSub,
                  mode === 'relaxed' && styles.modeSubActive,
                ]}
              >
                Sin límite
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              feedback.onButtonTap();
              onSelectMode('timed');
            }}
            style={[
              styles.modeOption,
              mode === 'timed' && styles.modeOptionActiveTimed,
            ]}
          >
            <Ionicons
              name="timer-outline"
              size={18}
              color={mode === 'timed' ? '#FFFFFF' : THEME.inkSoft}
            />
            <View>
              <Text
                style={[
                  styles.modeTitle,
                  mode === 'timed' && styles.modeTitleActive,
                ]}
              >
                Contrarreloj
              </Text>
              <Text
                style={[
                  styles.modeSub,
                  mode === 'timed' && styles.modeSubActive,
                ]}
              >
                Racha y puntaje
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Difficulty pills */}
        <Text style={styles.sectionTitle}>Dificultad</Text>
        <View style={styles.difficultyRow}>
          {DIFFICULTY_ORDER.map((id) => {
            const cfg = DIFFICULTY_CONFIGS[id];
            const active = difficulty === id;
            return (
              <Pressable
                key={id}
                onPress={() => {
                  feedback.onButtonTap();
                  onSelectDifficulty(id);
                }}
                style={[
                  styles.diffPill,
                  active && styles.diffPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.diffLabel,
                    active && styles.diffLabelActive,
                  ]}
                >
                  {cfg.label}
                </Text>
                <Text
                  style={[
                    styles.diffSub,
                    active && styles.diffSubActive,
                  ]}
                >
                  {cfg.gridSize}×{cfg.gridSize} · {cfg.wordCount} pal.
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Category cards */}
        <Text style={styles.sectionTitle}>Elige una categoría</Text>
        <View style={styles.categoryGrid}>
          {CATEGORIES.map((cat) => {
            const active = cat.id === selectedCategoryId;
            const rec = stats.records[getRecordKey(cat.id, difficulty, mode)];
            return (
              <Pressable
                key={cat.id}
                onPress={() => {
                  feedback.onButtonTap();
                  onSelectCategory(cat.id);
                }}
                style={({ pressed }) => [
                  styles.catCard,
                  active && {
                    borderColor: cat.color,
                    borderWidth: 2,
                    backgroundColor: '#FFFFFF',
                  },
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.catTopRow}>
                  <View
                    style={[
                      styles.catEmojiWrap,
                      { backgroundColor: cat.softColor },
                    ]}
                  >
                    <Text style={styles.catEmoji}>{cat.emoji}</Text>
                  </View>
                  {active && (
                    <View
                      style={[
                        styles.checkBadge,
                        { backgroundColor: cat.color },
                      ]}
                    >
                      <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    </View>
                  )}
                </View>

                <Text style={styles.catName}>{cat.name}</Text>
                <Text style={styles.catDesc} numberOfLines={1}>
                  {cat.description}
                </Text>

                <View style={styles.catFooter}>
                  {rec ? (
                    <Text style={[styles.catRecord, { color: cat.color }]}>
                      {mode === 'timed'
                        ? `🏆 ${rec.bestScore} pts`
                        : rec.bestTimeSeconds !== null
                        ? `⏱ ${formatTime(rec.bestTimeSeconds)}`
                        : `✓ ${rec.completions}`}
                    </Text>
                  ) : (
                    <Text style={styles.catCount}>
                      {cat.words.length} palabras
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Bottom sticky CTA */}
      <View style={styles.bottomBar}>
        <Pressable
          onPress={() => {
            feedback.onButtonTap();
            onPlay(selectedCategory);
          }}
          style={({ pressed }) => [
            styles.playButton,
            { backgroundColor: selectedCategory.color },
            pressed && styles.playButtonPressed,
          ]}
        >
          <View>
            <Text style={styles.playButtonLabel}>
              Jugar {selectedCategory.emoji} {selectedCategory.name}
            </Text>
            <Text style={styles.playButtonSub}>
              {DIFFICULTY_CONFIGS[difficulty].label} ·{' '}
              {mode === 'timed'
                ? `${formatTime(DIFFICULTY_CONFIGS[difficulty].timeLimitSeconds)} límite`
                : 'Modo relajado'}
            </Text>
          </View>
          <View style={styles.playArrowCircle}>
            <Ionicons name="play" size={18} color={selectedCategory.color} />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 112,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: THEME.primary,
    marginBottom: 2,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: THEME.ink,
    letterSpacing: -0.6,
  },
  togglesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  iconToggle: {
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
  iconToggleMuted: {
    backgroundColor: THEME.surfaceMuted,
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.surface,
    borderRadius: 18,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 20,
    ...SHADOW.soft,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.ink,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.inkMuted,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: THEME.border,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.inkSoft,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 9,
  },
  modeSwitch: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  modeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: THEME.surface,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    ...SHADOW.soft,
  },
  modeOptionActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  modeOptionActiveTimed: {
    backgroundColor: THEME.accent,
    borderColor: THEME.accent,
  },
  modeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.ink,
  },
  modeTitleActive: {
    color: '#FFFFFF',
  },
  modeSub: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.inkMuted,
  },
  modeSubActive: {
    color: 'rgba(255,255,255,0.82)',
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  diffPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 14,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  diffPillActive: {
    backgroundColor: THEME.ink,
    borderColor: THEME.ink,
  },
  diffLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.ink,
  },
  diffLabelActive: {
    color: '#FFFFFF',
  },
  diffSub: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.inkMuted,
    marginTop: 2,
  },
  diffSubActive: {
    color: 'rgba(255,255,255,0.75)',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  catCard: {
    width: '48.3%',
    flexGrow: 1,
    backgroundColor: THEME.surface,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    ...SHADOW.soft,
  },
  catTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  catEmojiWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catEmoji: {
    fontSize: 23,
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.ink,
  },
  catDesc: {
    fontSize: 12,
    fontWeight: '500',
    color: THEME.inkMuted,
    marginTop: 2,
  },
  catFooter: {
    marginTop: 10,
  },
  catCount: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.inkSoft,
  },
  catRecord: {
    fontSize: 12,
    fontWeight: '800',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 18,
    backgroundColor: 'rgba(250, 247, 242, 0.94)',
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  playButton: {
    maxWidth: 524,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOW.button,
  },
  playButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  playButtonLabel: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  playButtonSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  playArrowCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
});
