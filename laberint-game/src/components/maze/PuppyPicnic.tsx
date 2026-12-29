import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Landscape } from '../../data/gameArt';
import { dogNature } from '../../utils/dogBrain';
import { ymReachGoal } from '../../utils/metrikaGame';
import { dealPuppies } from '../../utils/puppyPicnic';
import { SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { APP_THEME as t } from '../../utils/theme';
import AdventureSprite from './AdventureSprite';
import ToyIcon from './ToyIcon';

type Props = {
  level: number;
  host: Landscape;
  reduceMotion: boolean;
  onClose: () => void;
};

function Heart({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M20 36 C15 32 2 24 2 14 C2 3 14 1 20 9 C26 1 38 3 38 14 C38 24 25 32 20 36Z" fill={t.accentRed} />
      <Path d="M7 15 Q7 9 13 9" fill="none" stroke={t.surface} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

/** Необязательная игра после победы. Промах лишь подсказывает ответ.
 * У неё нет таймера, наград в хранилище или доступа к переходу уровня. */
export default function PuppyPicnic({ level, host, reduceMotion, onClose }: Props) {
  const { width, height } = useWindowDimensions();
  const low = height < 410;
  const [seed, setSeed] = useState(level);
  const [count, setCount] = useState(0);
  const [hint, setHint] = useState(false);
  const { puppies, order } = useMemo(() => dealPuppies(host, seed), [host, seed]);
  const current = order[count];
  const toy = current === undefined ? undefined : puppies[current];
  const done = count === puppies.length;
  const size = Math.min(low ? 58 : 88, Math.floor((width - 72) / 3));
  const give = (index: number) => {
    if (done || order.indexOf(index) < count) return;
    if (current !== index) {
      setHint(true);
      playSfx('click');
      return;
    }
    const last = count === puppies.length - 1;
    setHint(false);
    setCount(count + 1);
    playSfx(last ? 'bonus' : 'correct');
    if (last) ymReachGoal('puppy_picnic_win', { level });
  };
  return (
    <View style={[s.card, low && s.compact]}>
      <View style={s.host}>
        <AdventureSprite kind="dog" world={host} state={done ? 'happy' : 'idle'}
          size={low ? 68 : Math.min(size + 20, 100)} lookX={1} reduceMotion={reduceMotion} />
        <View style={s.bubble} accessibilityRole="text" accessibilityLiveRegion="polite"
          accessibilityLabel={toy ? `Найди щенка с такой же игрушкой. Это ${toy.name}.` : 'Все щенки получили игрушки!'}>
          <Svg width={13} height={18} viewBox="0 0 13 18" style={s.tail}>
            <Path d="M13 0 L0 11 L13 18Z" fill={t.surface} />
          </Svg>
          {toy ? <ToyIcon size={low ? 44 : 52} kind={toy.icon} /> : <Heart size={low ? 44 : 52} />}
          <Text style={[s.title, (width < 380 || low) && s.smallTitle]}>
            {done ? 'Все щенки рады!' : hint ? 'Вот такая игрушка!' : 'Кому игрушку?'}
          </Text>
        </View>
      </View>
      <View style={s.row}>
        {puppies.map(({ world, name, icon }, i) => {
          const got = order.indexOf(i) < count;
          const show = hint && current === i;
          return (
            <Pressable key={world} disabled={got} accessibilityRole="button"
              accessibilityState={{ disabled: got }}
              accessibilityLabel={`Щенок ${dogNature(world).name}, ${name}${got ? ', игрушка уже у щенка' : ''}`}
              onPress={() => give(i)}
              style={({ pressed }) => [s.pup, got && s.got, show && s.hint, pressed && s.pressed]}>
              {got ? <Heart size={low ? 34 : 42} /> : <ToyIcon kind={icon} size={low ? 34 : 42} />}
              <AdventureSprite kind="dog" world={world} size={size} reduceMotion={reduceMotion}
                lookY={got ? 0 : -1} state={got ? 'happy' : show ? 'sniff' : 'idle'} />
            </Pressable>
          );
        })}
      </View>
      <View style={s.row}>
        <Pressable accessibilityLabel="К победе" accessibilityRole="button"
          onPress={() => { playSfx('click'); onClose(); }}
          style={({ pressed }) => [s.button, pressed && s.pressed]}>
          <Text style={s.buttonText}>‹  К победе</Text>
        </Pressable>
        {done && (
          <Pressable accessibilityLabel="Снова поиграть со щенками" accessibilityRole="button"
            onPress={() => {
              playSfx('click');
              setSeed(seed + 1);
              setCount(0);
              ymReachGoal('puppy_picnic_start', { level, replay: true });
            }} style={({ pressed }) => [s.button, s.again, pressed && s.pressed]}>
            <Text style={s.buttonText}>↻  Ещё раз</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    width: '100%', maxWidth: 430, padding: 12, gap: 16,
    backgroundColor: t.mazePaper, borderRadius: SIZES.radiusXl, ...SIZES.shadowLg,
  },
  compact: { padding: 8, gap: 8 },
  host: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  bubble: {
    flexDirection: 'row', flex: 1, alignItems: 'center', gap: 6, padding: 8,
    backgroundColor: t.surface, borderRadius: SIZES.radiusLg, ...SIZES.shadowSm,
  },
  tail: { position: 'absolute', left: -12 },
  title: { flexShrink: 1, fontSize: 21, fontWeight: '900', color: t.lagoonEdge },
  smallTitle: { fontSize: 16 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  pup: {
    flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.shell, paddingVertical: 5,
    borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: t.surface, ...SIZES.shadowSm,
  },
  got: { backgroundColor: t.softMint },
  hint: { backgroundColor: t.brightGold, borderColor: t.toffee },
  button: {
    flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: t.softMint,
    borderRadius: SIZES.radiusRound, ...SIZES.shadowSm,
  },
  again: { backgroundColor: t.honey },
  buttonText: { color: t.lagoonEdge, fontWeight: '900', fontSize: 17 },
  pressed: { opacity: 0.72 },
});
