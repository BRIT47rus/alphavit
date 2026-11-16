import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Reanimated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { tabDepthFor } from '../../utils/mosaicPath';
import { APP_THEME } from '../../utils/theme';
import { type Piece } from '../../data/mosaicData';
import CellShape from './CellShape';
import PieceFace from './PieceFace';
import SnapBurst from './SnapBurst';

// ─── Ячейка холста ─────────────────────────────────────────
type BoardCellProps = {
  piece: Piece;
  source: number;
  n: number;
  x: number;
  y: number;
  size: number;
  placed: boolean;
  /** Тащат кусочек, которому сюда — золотой пульс */
  hinted: boolean;
  reduceMotion: boolean;
};

const BoardCell = React.memo(function BoardCell({
  piece,
  source,
  n,
  x,
  y,
  size,
  placed,
  hinted,
  reduceMotion,
}: BoardCellProps) {
  const fill = useSharedValue(1); // появление вставленного кусочка 0.6 → 1
  const flash = useSharedValue(0); // белая вспышка при snap
  const pulse = useSharedValue(1); // золотой пульс подсказки
  const ring = useSharedValue(0); // золотая рамка-«защёлка» (эффект 2026-11-16)
  const ringScale = useSharedValue(1);

  // Кусочек встал: пружинка + вспышка (паттерн WordSlot из build-word)
  useEffect(() => {
    if (!placed) {
      fill.value = 1;
      return;
    }
    if (reduceMotion) {
      fill.value = 1;
      flash.value = 0;
      return;
    }
    fill.value = 0;
    fill.value = withSpring(1, { damping: 9, stiffness: 220 });
    flash.value = withSequence(withTiming(0.7, { duration: 90 }), withTiming(0, { duration: 260 }));
  }, [placed, reduceMotion, fill, flash]);

  // Эффект постановки — золотая рамка вокруг кусочка (доп. слой поверх):
  // появляется и гаснет; с движением — ещё и слегка «дышит» наружу.
  // reduceMotion — рамка без spring/scale, статичное затухание 200 мс
  useEffect(() => {
    if (!placed) {
      ring.value = 0;
      ringScale.value = 1;
      return;
    }
    if (reduceMotion) {
      ringScale.value = 1;
      ring.value = 0.85;
      ring.value = withTiming(0, { duration: 200 });
      return;
    }
    ring.value = 0.85;
    ringScale.value = 1;
    ringScale.value = withSequence(
      withTiming(1.16, { duration: 150, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 140, easing: Easing.in(Easing.quad) }),
    );
    ring.value = withTiming(0, { duration: 320 });
  }, [placed, reduceMotion, ring, ringScale]);

  // Пульс правильной ячейки, пока её кусочек тащат (reduceMotion — без пульса,
  // золотой контур остаётся статичным: CellShape со stroke = accentGold)
  useEffect(() => {
    if (!hinted || reduceMotion) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 200, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 200, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
    return () => {
      cancelAnimation(pulse);
    };
  }, [hinted, reduceMotion, pulse]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.6 + 0.4 * fill.value }],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.value,
    transform: [{ scale: ringScale.value }],
  }));

  // Контейнер ячейки больше самой ячейки на пазловые выступы с двух сторон
  const tab = tabDepthFor(size);
  const box = size + tab * 2;

  return (
    <Reanimated.View
      style={[styles.cellBox, { left: x - tab, top: y - tab, width: box, height: box }, pulseStyle]}
      // accessible обязателен: лейбл сам по себе не делает View элементом
      // VoiceOver/TalkBack (isAccessibilityElement остаётся false)
      accessible
      accessibilityRole="image"
      accessibilityLabel={placed ? 'Кусочек на месте' : 'Пустая ячейка'}
    >
      {!placed && (
        <CellShape
          n={n}
          row={piece.row}
          col={piece.col}
          size={size}
          fill={hinted ? APP_THEME.mosaicHintGlow : APP_THEME.mosaicCellFill}
          stroke={hinted ? APP_THEME.accentGold : APP_THEME.mosaicCellBorder}
          dashed={!hinted}
        />
      )}
      {placed && (
        <Reanimated.View style={[StyleSheet.absoluteFill, fillStyle]}>
          <PieceFace
            source={source}
            n={n}
            row={piece.row}
            col={piece.col}
            size={size}
            uid={`cell-${piece.id}`}
          />
        </Reanimated.View>
      )}
      {placed && !reduceMotion && (
        <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, flashStyle]}>
          <CellShape
            n={n}
            row={piece.row}
            col={piece.col}
            size={size}
            fill={APP_THEME.flashWhite}
          />
        </Reanimated.View>
      )}
      {/* Эффект постановки: золотая рамка-«защёлка» + мини-взрыв искр.
          Доп. слои поверх; reduceMotion — рамка статично, искр нет */}
      {placed && (
        <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, ringStyle]}>
          <CellShape
            n={n}
            row={piece.row}
            col={piece.col}
            size={size}
            stroke={APP_THEME.accentGold}
            strokeWidth={3}
          />
        </Reanimated.View>
      )}
      {placed && !reduceMotion && <SnapBurst size={size} />}
    </Reanimated.View>
  );
});

export default BoardCell;

const styles = StyleSheet.create({
  // Контейнер ячейки: на cellSize + пазловые выступы с двух сторон.
  // Без рамки/фона/overflow — форму рисует SVG (CellShape / PieceFace)
  cellBox: {
    position: 'absolute',
  },
});
