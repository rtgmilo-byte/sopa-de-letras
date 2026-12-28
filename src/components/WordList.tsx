import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { FoundWord, PlacedWord } from '../game/types';
import { THEME } from '../theme';

interface WordListProps {
  words: PlacedWord[];
  foundMap: Map<string, FoundWord>;
  hintedWordId: string | null;
  revealMissed?: boolean;
}

export function WordList({
  words,
  foundMap,
  hintedWordId,
  revealMissed = false,
}: WordListProps) {
  return (
    <View style={styles.container}>
      {words.map((word) => {
        const found = foundMap.get(word.id);
        const isHinted = !found && hintedWordId === word.id;
        const isMissed = !found && revealMissed;

        return (
          <View
            key={word.id}
            style={[
              styles.chip,
              found && {
                backgroundColor: `${found.color}24`,
                borderColor: `${found.color}88`,
              },
              isHinted && styles.chipHinted,
              isMissed && styles.chipMissed,
            ]}
          >
            {found && (
              <View style={[styles.dot, { backgroundColor: found.color }]} />
            )}
            <Text
              style={[
                styles.label,
                found && styles.labelFound,
                isHinted && styles.labelHinted,
                isMissed && styles.labelMissed,
              ]}
            >
              {word.display}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  chipHinted: {
    backgroundColor: THEME.goldSoft,
    borderColor: THEME.gold,
  },
  chipMissed: {
    backgroundColor: THEME.dangerSoft,
    borderColor: `${THEME.danger}66`,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: THEME.ink,
  },
  labelFound: {
    color: THEME.inkSoft,
    textDecorationLine: 'line-through',
  },
  labelHinted: {
    color: '#92610A',
  },
  labelMissed: {
    color: THEME.danger,
  },
});
