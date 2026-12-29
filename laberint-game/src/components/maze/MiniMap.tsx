import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { interiorWallsPath, type MazeLevel } from '../../utils/mazeEngine';
import { APP_THEME } from '../../utils/theme';

// ─────────────────────────────────────────────────────────
// Мини-карта для больших полей (10×10 и 12×12): в углу доски видно
// весь лабиринт, кота, пса и звезду. Нужна, когда поле не помещается
// в поле зрения целиком и ребёнок теряется.
//
// Рисуется поверх доски, pointerEvents="none" - не перехватывает
// ведение котёнка. Координаты кота/пса берутся из тех же Animated
// значений, что и основные фишки, поэтому мини-карта «живая».
// ─────────────────────────────────────────────────────────

type Props = {
  maze: MazeLevel;
  /** Размер мини-карты в пикселях. */
  side: number;
  /** Размер основного поля в пикселях (для пересчёта координат). */
  boardSide: number;
  catAnim: Animated.ValueXY;
  dogAnim: Animated.ValueXY;
  dogActive: boolean;
  paper: string;
  border: string;
  wall: string;
};

export default function MiniMap({
  maze,
  side,
  boardSide,
  catAnim,
  dogAnim,
  dogActive,
  paper,
  border,
  wall,
}: Props) {
  const miniCell = side / maze.size;
  const catDot = Math.max(4, miniCell * 0.62);
  const dogDot = Math.max(4, miniCell * 0.56);
  const walls = interiorWallsPath(maze.size, maze.vw, maze.hw);
  const offset = (dot: number) => (miniCell - dot) / 2;
  const mapX = (value: Animated.Value, dot: number) =>
    value.interpolate({
      inputRange: [0, boardSide * (1 - 1 / maze.size)],
      outputRange: [offset(dot), side - miniCell + offset(dot)],
      extrapolate: 'clamp',
    });
  const mapY = mapX;
  const catX = mapX(catAnim.x, catDot);
  const catY = mapY(catAnim.y, catDot);
  const dogX = mapX(dogAnim.x, dogDot);
  const dogY = mapY(dogAnim.y, dogDot);

  return (
    <View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          width: side,
          height: side,
          backgroundColor: paper,
          borderColor: border,
          borderRadius: Math.max(8, miniCell * 0.5),
        },
      ]}
    >
      <Svg width={side} height={side} viewBox={`0 0 ${maze.size} ${maze.size}`}>
        <Rect x={0} y={0} width={maze.size} height={maze.size} fill={paper} />
        <Path
          d={walls}
          stroke={wall}
          strokeWidth={0.1}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Rect
          x={0.05}
          y={0.05}
          width={maze.size - 0.1}
          height={maze.size - 0.1}
          rx={0.35}
          fill="none"
          stroke={wall}
          strokeWidth={0.12}
        />
        <Path
          transform={`translate(${maze.finish.x} ${maze.finish.y})`}
          d="M.5 .04L.64 .34 .96 .38 .72 .61 .78 .94 .5 .79 .22 .94 .28 .61 .04 .38 .36 .34Z"
          fill={APP_THEME.honey}
          stroke={APP_THEME.cocoa}
          strokeWidth={0.07}
          strokeLinejoin="round"
        />
      </Svg>

      {dogActive && (
        <Animated.View
          style={[
            styles.dot,
            {
              width: dogDot,
              height: dogDot,
              borderRadius: dogDot / 2,
              backgroundColor: APP_THEME.accentDeepOrange,
              transform: [{ translateX: dogX }, { translateY: dogY }],
            },
          ]}
        />
      )}

      <Animated.View
        style={[
          styles.dot,
          {
            width: catDot,
            height: catDot,
            borderRadius: catDot / 2,
            backgroundColor: APP_THEME.accentGold,
            borderWidth: 1,
            borderColor: APP_THEME.mazeCurrentBorder,
            transform: [{ translateX: catX }, { translateY: catY }],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    right: '100%',
    marginRight: 12,
    top: 8,
    borderWidth: 2,
    overflow: 'hidden',
    opacity: 0.94,
  },
  dot: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
