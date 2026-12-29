import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SIZES } from '../utils/sharedStyles';
import { APP_THEME as t } from '../utils/theme';
import { ymReachGoal } from '../utils/metrikaGame';

/** Переключаем весь документ, чтобы пауза и диалоги оставались внутри окна. */
export default function FullscreenButton() {
  const [full, setFull] = useState(false);
  const [denied, setDenied] = useState(false);
  const enabled = Platform.OS === 'web' && typeof document !== 'undefined' && document.fullscreenEnabled;
  useEffect(() => {
    if (!enabled) return;
    const sync = () => { setFull(!!document.fullscreenElement); setDenied(false); };
    sync();
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, [enabled]);
  if (!enabled) return null;
  const label = full ? 'Свернуть' : 'На весь экран';
  return (
    <Pressable onPress={async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
        ymReachGoal('screen_size', { full: !!document.fullscreenElement });
      } catch { setDenied(true); }
    }} accessibilityLabel={full ? 'Выйти из полноэкранного режима' : label} accessibilityRole="button"
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.75 }]}>
      <Svg width={19} height={19} viewBox="0 0 24 24">
        <Path d={full ? 'M9 2V9H2M15 2V9H22M2 15H9V22M22 15H15V22' : 'M3 9V3H9M15 3H21V9M3 15V21H9M15 21H21V15'}
          fill="none" stroke={t.lagoon} strokeWidth={3} strokeLinecap="round" />
      </Svg>
      <Text style={styles.label}>{denied ? 'Недоступно' : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10,
    backgroundColor: t.shell, borderRadius: SIZES.radiusLg, alignSelf: 'center' },
  label: { fontWeight: '800', color: t.lagoonEdge, fontSize: 14 },
});
