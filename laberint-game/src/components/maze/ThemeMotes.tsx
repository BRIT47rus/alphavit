import React, { memo, useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { APP_THEME as t, type MazeThemeId } from '../../utils/theme';

const motif = {
  candy: 'M1 4L6 7Q10 1 14 7L19 4V16L14 13Q10 19 6 13L1 16Z',
  forest: 'M2 17Q-1 2 17 2Q19 19 4 18L13 7Z',
  space: 'M10 0L12 8 20 10 12 12 10 20 8 12 0 10 8 8Z',
  castle: 'M10 0L18 10 10 20 2 10Z',
};

type Props = { rainy?: boolean; theme: MazeThemeId; boardSide: number; boardWidth: number; reduceMotion: boolean };

// Каждая частица на вебе движется в своём слое, без шести параллельных
// обновлений React Native Animated на каждом кадре игры.
function ThemeMotes({ rainy, theme, boardSide, boardWidth, reduceMotion }: Props) {
  const box = useRef<View>(null);
  useEffect(() => {
    if (reduceMotion || theme === 'winter' || Platform.OS !== 'web') return;
    const container = box.current as unknown as HTMLElement;
    if (!container) return;
    const motion = Array.from(container.children, (node, i) => node.animate?.(rainy ? [
      { opacity: 0, transform: 'translate(0,-12px)' },
      { opacity: 0.62, offset: .2 }, { opacity: .44, offset: .81 },
      { opacity: 0, transform: `translate(-24px,${boardSide}px)` },
    ] : [
      { opacity: 0, transform: 'translate(0,-12px)' },
      { opacity: 0.28, offset: 0.22, transform: `translate(11px,${boardSide * 0.22}px) rotate(45deg)` },
      { opacity: 0.32, offset: 0.67, transform: `translate(-8px,${boardSide * 0.67}px) rotate(125deg)` },
      { opacity: 0, transform: `translate(4px,${boardSide}px) rotate(225deg)` },
    ], { duration: rainy ? 1250 + i * 91 : 8400 + i * 713, delay: -i * 1700, iterations: Infinity }));
    return () => motion.forEach(animation => animation?.cancel());
  }, [boardSide, theme, reduceMotion, rainy]);
  if (reduceMotion || theme === 'winter' || Platform.OS !== 'web') return null;
  const color = theme === 'space' ? t.accentCyan : theme === 'forest' ? t.accentGreen : theme === 'castle' ? t.honey : t.accentRose;
  return <View pointerEvents="none" style={StyleSheet.absoluteFill} ref={box}>
    {[0.08, 0.26, 0.47, 0.69, 0.88].map((x, i) => (
      <View key={i} style={{ position: 'absolute', top: 0, left: x * boardWidth, opacity: 0 }}>
        <Svg width={i % 2 ? 11 : 15} height={i % 2 ? 11 : 15} viewBox="0 0 20 20"> {rainy
          ? <Path d="M12 1L8 16" stroke={t.surface} strokeWidth={3} strokeLinecap="round"/>
          : <Path d={motif[theme]} fill={color}/>}</Svg>
      </View>
    ))}
  </View>;
}
export default memo(ThemeMotes);
