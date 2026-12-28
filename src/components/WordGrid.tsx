import React, {
  type ComponentRef,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { getSnappedLineCells } from '../game/generator';
import type { CellCoord, FoundWord, PlacedWord } from '../game/types';
import { SHADOW, THEME } from '../theme';

interface WordGridProps {
  grid: string[][];
  boardSize: number;
  foundWords: FoundWord[];
  revealedWords?: PlacedWord[];
  hintCell: CellCoord | null;
  disabled?: boolean;
  errorPulse: number;
  onSelectionChange: (cells: CellCoord[]) => void;
  onSelectionEnd: (cells: CellCoord[]) => void;
  onCellStep: () => void;
}

export function WordGrid({
  grid,
  boardSize,
  foundWords,
  revealedWords = [],
  hintCell,
  disabled = false,
  errorPulse,
  onSelectionChange,
  onSelectionEnd,
  onCellStep,
}: WordGridProps) {
  const n = grid.length;
  const padding = 10;
  const innerSize = boardSize - padding * 2;
  const cellSize = innerSize / n;

  const boardRef = useRef<ComponentRef<typeof View>>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const startCellRef = useRef<CellCoord | null>(null);
  const activeCellsRef = useRef<CellCoord[]>([]);
  const lastEndKeyRef = useRef<string | null>(null);

  const [activeCells, setActiveCells] = useState<CellCoord[]>([]);

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const nRef = useRef(n);
  nRef.current = n;
  const cellSizeRef = useRef(cellSize);
  cellSizeRef.current = cellSize;

  const callbacksRef = useRef({
    onSelectionChange,
    onSelectionEnd,
    onCellStep,
  });
  callbacksRef.current = { onSelectionChange, onSelectionEnd, onCellStep };

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const hintAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (errorPulse === 0) return;
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 7, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -7, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 5, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -4, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  }, [errorPulse, shakeAnim]);

  useEffect(() => {
    if (!hintCell) {
      hintAnim.stopAnimation();
      hintAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintAnim, { toValue: 1, duration: 550, useNativeDriver: true }),
        Animated.timing(hintAnim, { toValue: 0, duration: 550, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [hintCell, hintAnim]);

  const measureOrigin = () => {
    boardRef.current?.measureInWindow((x, y) => {
      originRef.current = { x, y };
    });
  };

  const pointToCell = (pageX: number, pageY: number): CellCoord | null => {
    const localX = pageX - originRef.current.x - padding;
    const localY = pageY - originRef.current.y - padding;
    const size = cellSizeRef.current;
    const gridN = nRef.current;
    const col = Math.floor(localX / size);
    const row = Math.floor(localY / size);
    if (row < 0 || row >= gridN || col < 0 || col >= gridN) {
      return null;
    }
    return { row, col };
  };

  const clampPointToCell = (pageX: number, pageY: number): CellCoord => {
    const localX = pageX - originRef.current.x - padding;
    const localY = pageY - originRef.current.y - padding;
    const size = cellSizeRef.current;
    const gridN = nRef.current;
    const col = Math.max(0, Math.min(gridN - 1, Math.floor(localX / size)));
    const row = Math.max(0, Math.min(gridN - 1, Math.floor(localY / size)));
    return { row, col };
  };

  const updateSelection = (cells: CellCoord[]) => {
    activeCellsRef.current = cells;
    setActiveCells(cells);
    callbacksRef.current.onSelectionChange(cells);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabledRef.current,
        onMoveShouldSetPanResponder: () => !disabledRef.current,
        onStartShouldSetPanResponderCapture: () => !disabledRef.current,
        onMoveShouldSetPanResponderCapture: () => !disabledRef.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          if (disabledRef.current) return;
          const { pageX, pageY } = evt.nativeEvent;
          boardRef.current?.measureInWindow((wx, wy) => {
            originRef.current = { x: wx, y: wy };
            const cell = pointToCell(pageX, pageY);
            if (!cell) return;
            startCellRef.current = cell;
            lastEndKeyRef.current = `${cell.row},${cell.col}`;
            callbacksRef.current.onCellStep();
            updateSelection([cell]);
          });
        },
        onPanResponderMove: (evt) => {
          if (disabledRef.current || !startCellRef.current) return;
          const { pageX, pageY } = evt.nativeEvent;
          const current = clampPointToCell(pageX, pageY);
          const snapped = getSnappedLineCells(
            startCellRef.current,
            current,
            nRef.current
          );
          const end = snapped[snapped.length - 1];
          const endKey = end ? `${end.row},${end.col}` : null;
          if (endKey && endKey !== lastEndKeyRef.current) {
            lastEndKeyRef.current = endKey;
            callbacksRef.current.onCellStep();
          }
          updateSelection(snapped);
        },
        onPanResponderRelease: () => {
          const finalCells = activeCellsRef.current;
          startCellRef.current = null;
          lastEndKeyRef.current = null;
          activeCellsRef.current = [];
          setActiveCells([]);
          callbacksRef.current.onSelectionChange([]);
          if (finalCells.length >= 2) {
            callbacksRef.current.onSelectionEnd(finalCells);
          }
        },
        onPanResponderTerminate: () => {
          startCellRef.current = null;
          lastEndKeyRef.current = null;
          activeCellsRef.current = [];
          setActiveCells([]);
          callbacksRef.current.onSelectionChange([]);
        },
      }),
    []
  );

  const cellCenter = (cell: CellCoord) => ({
    x: padding + (cell.col + 0.5) * cellSize,
    y: padding + (cell.row + 0.5) * cellSize,
  });

  const activeSet = useMemo(() => {
    const s = new Set<string>();
    for (const c of activeCells) {
      s.add(`${c.row},${c.col}`);
    }
    return s;
  }, [activeCells]);

  const foundCellSet = useMemo(() => {
    const s = new Set<string>();
    for (const fw of foundWords) {
      for (const c of fw.cells) {
        s.add(`${c.row},${c.col}`);
      }
    }
    return s;
  }, [foundWords]);

  const fontSize = n <= 8 ? 20 : n <= 10 ? 17 : 14;
  const strokeWidth = cellSize * 0.78;
  const activeStart = activeCells[0];
  const activeEnd = activeCells[activeCells.length - 1];

  const hintScale = hintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 1.15],
  });
  const hintOpacity = hintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0.95],
  });

  return (
    <Animated.View
      style={[
        styles.outerCard,
        {
          width: boardSize,
          height: boardSize,
          transform: [{ translateX: shakeAnim }],
        },
      ]}
    >
      <View
        ref={boardRef}
        onLayout={measureOrigin}
        style={[styles.board, { width: boardSize, height: boardSize }]}
        {...panResponder.panHandlers}
      >
        {/* Vector highlight layer */}
        <Svg
          width={boardSize}
          height={boardSize}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          {/* Missed words outline when time runs out */}
          {revealedWords.map((rw) => {
            const p1 = cellCenter(rw.start);
            const p2 = cellCenter(rw.end);
            return (
              <Line
                key={`rev-${rw.id}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={THEME.danger}
                strokeOpacity={0.28}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray="6,6"
              />
            );
          })}

          {/* Locked-in found word pills */}
          {foundWords.map((fw) => {
            const p1 = cellCenter(fw.start);
            const p2 = cellCenter(fw.end);
            return (
              <Line
                key={`found-${fw.wordId}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={fw.color}
                strokeOpacity={0.34}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
              />
            );
          })}

          {/* Active drag capsule */}
          {activeStart && activeEnd && (
            activeCells.length === 1 ? (
              <Circle
                cx={cellCenter(activeStart).x}
                cy={cellCenter(activeStart).y}
                r={strokeWidth / 2}
                fill={THEME.selection}
                fillOpacity={0.42}
              />
            ) : (
              <Line
                x1={cellCenter(activeStart).x}
                y1={cellCenter(activeStart).y}
                x2={cellCenter(activeEnd).x}
                y2={cellCenter(activeEnd).y}
                stroke={THEME.selection}
                strokeOpacity={0.45}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
              />
            )
          )}
        </Svg>

        {/* Animated hint ring */}
        {hintCell && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.hintRing,
              {
                width: cellSize * 0.88,
                height: cellSize * 0.88,
                borderRadius: (cellSize * 0.88) / 2,
                left: padding + hintCell.col * cellSize + cellSize * 0.06,
                top: padding + hintCell.row * cellSize + cellSize * 0.06,
                opacity: hintOpacity,
                transform: [{ scale: hintScale }],
              },
            ]}
          />
        )}

        {/* Letter cells */}
        <View style={[styles.gridContent, { padding }]} pointerEvents="none">
          {grid.map((row, rIdx) => (
            <View key={`r-${rIdx}`} style={[styles.row, { height: cellSize }]}>
              {row.map((letter, cIdx) => {
                const key = `${rIdx},${cIdx}`;
                const isActive = activeSet.has(key);
                const isFound = foundCellSet.has(key);
                const isHint =
                  hintCell?.row === rIdx && hintCell?.col === cIdx;
                return (
                  <View
                    key={key}
                    style={[
                      styles.cell,
                      { width: cellSize, height: cellSize },
                    ]}
                  >
                    <Text
                      selectable={false}
                      style={[
                        styles.letter,
                        { fontSize },
                        isFound && styles.letterFound,
                        isActive && styles.letterActive,
                        isHint && styles.letterHint,
                      ]}
                    >
                      {letter}
                    </Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outerCard: {
    backgroundColor: THEME.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: THEME.border,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  board: {
    position: 'relative',
    userSelect: 'none',
  },
  gridContent: {
    flex: 1,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontWeight: '700',
    color: THEME.ink,
    letterSpacing: 0.3,
  },
  letterFound: {
    color: '#121721',
    fontWeight: '800',
  },
  letterActive: {
    color: '#101620',
    fontWeight: '900',
  },
  letterHint: {
    color: THEME.primaryDark,
    fontWeight: '900',
  },
  hintRing: {
    position: 'absolute',
    backgroundColor: '#FDE68A',
    borderWidth: 2.5,
    borderColor: '#D97706',
  },
});
