import { Pressable, StyleSheet, Text } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

export function Moon({ size }: { size: number }) {
  return <Svg width={size} height={size} viewBox="0 0 56 56">
    <Circle cx="26" cy="27" r="24" fill={t.moonGlow} opacity={0.12} />
    <Path d="M25 5C5 7 -2 31 13 45C27 56 47 49 51 30C32 39 15 23 25 5Z" fill={t.honey} />
    <Path d="M25 5C7 8 3 28 14 39C24 50 42 46 51 30C31 38 16 22 25 5Z" fill={t.brightGold}/>
    <Path d="M11 25Q10 19 16 13" fill="none" stroke={t.surface} strokeWidth="3" strokeLinecap="round" />
    <Path d="M34 10L37 16L44 18L37 20L34 27L32 20L26 18L32 16Z M47 3L49 7L53 9L49 10L47 15L46 10L41 9L46 7Z" fill={t.parchment} />
    <Path d="M20 33q4 5 8 0" stroke={t.cocoa} strokeWidth="2" fill="none" strokeLinecap="round" />
    <Circle cx="16" cy="33" r="2.8" fill={t.accentRed} opacity={0.55} />
  </Svg>;
}

export default function LightButton({ day, size = 56, launch, onPress }: {
  day?: boolean; size?: number; launch?: boolean; onPress: () => void;
}) {
  const icon = size * 0.6;
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      accessibilityLabel={launch ? 'Играть ночью' : day ? 'Включить день' : 'Включить ночь'}
      style={({ pressed }) => [s.badge, { width: size, height: size + 5 }, day && s.sun, pressed && { opacity: 0.82 }]}>
      {day ? <Svg width={icon} height={icon} viewBox="0 0 40 40">
        <Circle cx={20} cy={20} r={11} fill={t.honey} stroke={t.toffee} strokeWidth={2} />
        {Array.from({ length: 8 }, (_, i) => <Path key={i} d="M20 2V5" stroke={t.toffee} strokeWidth="3"
          strokeLinecap="round" transform={'rotate(' + i * 45 + ' 20 20)'} />)}
      </Svg> : <Moon size={icon} />}
      <Text style={[s.text, day && { color: t.cocoa }]}>{day ? 'День' : 'Ночь'}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  badge: { borderRadius: SIZES.radiusLg, alignItems: 'center', justifyContent: 'center', borderWidth: 2,
    backgroundColor: t.moonSky, borderColor: t.moonMist, borderBottomWidth: 4, borderBottomColor: t.moonEdge, ...SIZES.shadowMd },
  sun: { backgroundColor: t.parchment, borderColor: t.honey, borderBottomColor: t.toffee },
  text: { fontWeight: '900', fontSize: 12, lineHeight: 14, color: t.surface },
});
