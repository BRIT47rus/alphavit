import React, { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FINALE_TITLES, begin, finished, move, quota, score, type Round } from '../../utils/finaleGame';
import { SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { APP_THEME as t } from '../../utils/theme';
import { FinaleIcon } from './FinaleArt';
import FinaleScenes from './FinaleScenes';

export { FINALE_TITLES };

type Props = {
  stage: number;
  onComplete: () => void;
  onMenu: () => void;
  reduceMotion: boolean;
};

const successes = ['Котята в лодке!', 'Лес позади!', 'Торт готов!', 'К полёту готова!', 'Принцесса на воле!'] as const;
const tips = ['Нажми на котят в траве', 'Шагай по следам к домику', 'Выбери еду по картинке', 'Выбери деталь справа', 'Найди три пары картинок'] as const;
const accents = [t.accentGreen, t.accentSeaGreen, t.accentRose, t.accentPeriwinkle, t.accentPurple] as const;

function instruction(round: Round) {
  if (finished(round)) return successes[round.stage];
  if (round.stage === 3 && round.selected !== null) return 'Нажми на место для детали';
  if (round.stage === 4 && round.selected !== null) return 'Где такая же картинка?';
  if (round.stage === 4 && round.misses >= 2) return 'Соедини одинаковые картинки';
  if (round.miss !== null) {
    if (round.stage === 1) return 'Нажми на лапку';
    if (round.stage === 2) return 'Взгляни на жёлтую подсказку';
    if (round.stage === 4) return 'Запомни их и попробуй ещё';
  }
  return tips[round.stage];
}

function Challenge({ stage, onComplete, onMenu, reduceMotion }: Props) {
  const { width, height } = useWindowDimensions();
  const boardWidth = Math.max(256, Math.min(570, width - 32, Math.floor((height - 136) / 0.7)));
  const compact = boardWidth < 355;
  const [round, setRound] = useState(() => begin(stage));
  const latest = useRef(round);
  const leaving = useRef(false);
  const done = finished(round);
  const value = score(round);
  const goal = quota(stage);
  const tap = (id: number) => {
    if (leaving.current) return;
    const before = latest.current;
    const after = move(before, id);
    if (before === after) return;
    latest.current = after;
    setRound(after);
    if (after.miss !== null) playSfx('bonk');
    else if (finished(after)) playSfx('magic');
    else if (after.selected !== null) playSfx('click');
    else playSfx(stage === 0 ? 'jump' : stage === 1 ? 'step' : 'correct');
  };
  const reset = () => {
    if (leaving.current) return;
    playSfx('click');
    latest.current = begin(stage);
    setRound(latest.current);
  };
  const leave = (complete: boolean) => {
    if (leaving.current || (complete && !finished(latest.current))) return;
    leaving.current = true;
    if (complete) onComplete();
    else {
      playSfx('click');
      onMenu();
    }
  };

  return (
    <Modal visible transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={() => leave(false)}>
      <SafeAreaView style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.center}>
          <View style={[styles.card, { borderColor: accents[stage] }]}>
            <View style={[styles.bar, { width: boardWidth }]}>
              <Pressable accessibilityRole="button" accessibilityLabel="Выйти из испытания в меню"
                onPress={() => leave(false)} style={({ pressed }) => [styles.key, pressed && styles.pressed]}>
                <FinaleIcon kind="home" size={29} />
              </Pressable>
              <View style={styles.main}>
                <Text accessibilityRole="header" numberOfLines={2} style={[styles.title, compact && styles.compact]}>
                  {FINALE_TITLES[stage]}
                </Text>
                <View accessibilityRole="progressbar" accessibilityLabel="Прогресс испытания"
                  accessibilityValue={{ min: 0, max: goal, now: value }} style={styles.progress}>
                  {Array.from({ length: goal }, (_, i) =>
                    <View key={i} style={[styles.dot, i < value && styles.earned]} />)}
                </View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Начать испытание заново"
                onPress={reset} style={({ pressed }) => [styles.key, pressed && styles.pressed]}>
                <FinaleIcon kind="again" size={27} />
              </Pressable>
            </View>
            <FinaleScenes width={boardWidth} round={round} reduceMotion={reduceMotion} onTap={tap} />
            <View style={[styles.bottom, { width: boardWidth }]}>
              {done ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Завершить испытание"
                  onPress={() => leave(true)} style={({ pressed }) => [styles.next, pressed && styles.pressed]}>
                  <Text style={styles.nextLabel} accessibilityLiveRegion="polite">{instruction(round)}</Text>
                  <FinaleIcon kind="arrow" size={28} />
                </Pressable>
              ) : (
                <Text accessibilityLiveRegion="polite" style={[styles.hint, compact && styles.smallHint]}>{instruction(round)}</Text>
              )}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

export default function WorldFinale(props: Props) {
  return <Challenge key={props.stage} {...props} />;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: t.overlayDeep },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
  card: { padding: 6, backgroundColor: t.parchment, alignItems: 'center', ...SIZES.shadowLg,
    borderRadius: SIZES.radiusXl, borderWidth: 3 },
  bar: { minHeight: 49, flexDirection: 'row', alignItems: 'center', paddingBottom: 5 },
  key: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusRound,
    backgroundColor: t.surface, ...SIZES.shadowSm },
  main: { flex: 1, alignItems: 'center', gap: 5, paddingHorizontal: 2 },
  title: { color: t.lagoonEdge, fontWeight: '900', fontSize: 23, textAlign: 'center' },
  compact: { fontSize: 16 },
  progress: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  dot: { width: 18, height: 6, borderRadius: SIZES.radiusRound, backgroundColor: t.borderWarm },
  earned: { width: 25, backgroundColor: t.lagoon },
  bottom: { minHeight: 54, paddingTop: 6, justifyContent: 'center', alignItems: 'center' },
  next: { minHeight: 48, borderRadius: SIZES.radiusRound, alignItems: 'center', flexDirection: 'row',
    gap: 8, paddingHorizontal: 17, backgroundColor: t.honey, borderBottomWidth: 4, borderColor: t.toffee },
  nextLabel: { color: t.cocoa, fontSize: 17, fontWeight: '900' },
  hint: { fontSize: 18, color: t.lagoonEdge, textAlign: 'center', fontWeight: '800' },
  smallHint: { fontSize: 15 },
  pressed: { opacity: 0.7 },
});
