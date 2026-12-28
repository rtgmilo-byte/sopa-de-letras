import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { formatTime } from '../game/generator';
import type { GameMode } from '../game/types';
import { SHADOW, THEME } from '../theme';

interface ResultModalProps {
  visible: boolean;
  won: boolean;
  mode: GameMode;
  categoryName: string;
  categoryEmoji: string;
  elapsedSeconds: number;
  score: number;
  foundCount: number;
  totalCount: number;
  hintsUsed: number;
  isNewRecord: boolean;
  currentStreak: number;
  onNextCategory: () => void;
  onReplay: () => void;
  onHome: () => void;
  onInspectBoard: () => void;
}

export function ResultModal({
  visible,
  won,
  mode,
  categoryName,
  categoryEmoji,
  elapsedSeconds,
  score,
  foundCount,
  totalCount,
  hintsUsed,
  isNewRecord,
  currentStreak,
  onNextCategory,
  onReplay,
  onHome,
  onInspectBoard,
}: ResultModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View
            style={[
              styles.badgeIcon,
              {
                backgroundColor: won ? THEME.successSoft : THEME.dangerSoft,
              },
            ]}
          >
            <Text style={styles.emoji}>{won ? '🎉' : '⏰'}</Text>
          </View>

          {won && isNewRecord && (
            <View style={styles.recordPill}>
              <Ionicons name="trophy" size={13} color={THEME.gold} />
              <Text style={styles.recordText}>¡Nuevo récord!</Text>
            </View>
          )}

          <Text style={styles.title}>
            {won ? '¡Sopa completada!' : 'Se acabó el tiempo'}
          </Text>
          <Text style={styles.subtitle}>
            {categoryEmoji} {categoryName} ·{' '}
            {mode === 'timed' ? 'Contrarreloj' : 'Relajado'}
          </Text>

          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{formatTime(elapsedSeconds)}</Text>
              <Text style={styles.statLabel}>Tiempo</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {foundCount}/{totalCount}
              </Text>
              <Text style={styles.statLabel}>Palabras</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{score}</Text>
              <Text style={styles.statLabel}>Puntos</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {won ? `🔥 ${currentStreak}` : hintsUsed}
              </Text>
              <Text style={styles.statLabel}>{won ? 'Racha' : 'Pistas'}</Text>
            </View>
          </View>

          <View style={styles.actions}>
            {won ? (
              <Pressable
                style={({ pressed }) => [
                  styles.primaryBtn,
                  pressed && styles.pressed,
                ]}
                onPress={onNextCategory}
              >
                <Text style={styles.primaryBtnText}>Siguiente categoría</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </Pressable>
            ) : (
              <Pressable
                style={({ pressed }) => [
                  styles.primaryBtn,
                  pressed && styles.pressed,
                ]}
                onPress={onReplay}
              >
                <Ionicons name="refresh" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Intentar de nuevo</Text>
              </Pressable>
            )}

            <View style={styles.secondaryRow}>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && styles.pressed,
                ]}
                onPress={won ? onReplay : onInspectBoard}
              >
                <Text style={styles.secondaryBtnText}>
                  {won ? 'Otra partida' : 'Ver faltantes'}
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && styles.pressed,
                ]}
                onPress={onHome}
              >
                <Text style={styles.secondaryBtnText}>Inicio</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 27, 36, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: THEME.surface,
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
    ...SHADOW.card,
  },
  badgeIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emoji: {
    fontSize: 34,
  },
  recordPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.goldSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 10,
  },
  recordText: {
    color: '#92610A',
    fontSize: 12,
    fontWeight: '800',
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: THEME.ink,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '600',
    color: THEME.inkSoft,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    width: '100%',
    marginTop: 20,
    marginBottom: 20,
  },
  statBox: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: THEME.surfaceMuted,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  statValue: {
    fontSize: 19,
    fontWeight: '800',
    color: THEME.ink,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.inkMuted,
    marginTop: 2,
  },
  actions: {
    width: '100%',
    gap: 10,
  },
  primaryBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOW.button,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: THEME.surfaceMuted,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  secondaryBtnText: {
    color: THEME.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
