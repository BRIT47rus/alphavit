import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { availablePowers, powers, type Power } from '../../utils/roundPower';
import PlayIcon from './PlayIcon';
import ToyIcon from './ToyIcon';

export function PowerIcon({ id, size }: { id: Power; size: number }) {
  if (id === 'magnet') return <PlayIcon kind="magnet" size={size} />;
  if (id === 'clock') return <ToyIcon kind="slow" size={size} />;
  if (id === 'wings') return <ToyIcon kind="jump" size={size} />;
  return <Svg width={size} height={size} viewBox="0 0 40 40">
    {id === 'cloak' ? <>
      <Path d="M5 32V6L14 12Q20 9 26 12L35 6V34L27 29L20 35L13 29L5 34Z" fill={t.accentPeriwinkle} stroke={t.lagoonEdge} strokeWidth={2.2} strokeLinejoin="round"/>
      <Path d="M12 19L13 22M27 19L26 22M18 24Q20 27 22 24" stroke={t.surface} strokeWidth={3} strokeLinecap="round" fill="none"/>
    </> : [0,1].map(i => <React.Fragment key={i}>
      <Path d={i ? 'M22 30Q28 15 35 28Q40 38 29 36Q16 39 22 30Z':'M4 13Q10 1 17 13Q20 21 11 19Q0 22 4 13Z'} fill={i ? t.lagoon : t.accentPeriwinkle}/>
      {[1,2,3].map(j=><Circle key={j} cx={j*6-1+i*17} cy={j===2?3+16*i:6+16*i} r={2.5} fill={t.lagoonEdge}/>)}
    </React.Fragment>)}
  </Svg>;
}

export function ChoosePower({ dog, selected, pick, low }: {
  dog: boolean; selected: Power; pick: (id: Power) => void; low: boolean;
}) {
  return <View style={[s.choice, low && s.line]}>
    <View style={[s.line, { flexWrap: 'wrap', maxWidth: '100%' }]}>
      {availablePowers(dog).map(id => {
        const chosen = id === selected;
        const { label, hint } = powers[id];
        return <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: chosen }}
          accessibilityLabel={'Выбрать силу. ' + label + '. ' + hint} onPress={() => pick(id)}
          style={({ pressed }) => [s.option, chosen && s.selected, pressed && s.press]}>
          <PowerIcon id={id} size={low ? 23 : 26} />
          <Text style={s.label}>{label}</Text>
          {chosen && <View style={s.check}><PlayIcon kind="check" size={14} /></View>}
        </Pressable>;
      })}
    </View>
    <Text style={[s.tip, low && { maxWidth: 112 }]}>{powers[selected].hint}</Text>
  </View>;
}

export function PowerButton({ selected, seconds, spent, disabled, activate }: {
  selected: Power; seconds: number; spent: boolean; disabled: boolean; activate: () => void;
}) {
  const title = powers[selected].label;
  return <Pressable accessibilityRole="button" disabled={spent || disabled}
    accessibilityLabel={seconds ? title + ', осталось секунд ' + seconds : spent ? title + ', использовано' : 'Применить силу. ' + title}
    style={({ pressed }) => [s.use, !!seconds && s.active, spent && !seconds && s.spent, pressed && s.press]}
    onPress={activate}>
    {spent && !seconds ? <PlayIcon kind="check" size={25} /> : <PowerIcon id={selected} size={29} />}
    {seconds > 0 && <Text style={s.count}>{seconds}</Text>}
  </Pressable>;
}
const s = StyleSheet.create({
  choice: { maxWidth: '100%', alignItems: 'center', gap: 3, marginVertical: 5 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'center' },
  option: { width: 58, minHeight: 47, alignItems: 'center', justifyContent: 'center', backgroundColor: t.shell, borderWidth: 2, borderColor: t.borderWarm, borderRadius: SIZES.radiusMd },
  selected: { backgroundColor: t.brightGold, borderColor: t.toffee },
  label: { color: t.lagoonEdge, fontWeight: '900', fontSize: 11 },
  check: { position: 'absolute', top: -3, right: -3, borderRadius: SIZES.radiusRound, backgroundColor: t.surface },
  tip: { fontSize: 12, color: t.lagoonEdge, textAlign: 'center', fontWeight: '800' },
  use: { width: 44, height: 44, backgroundColor: t.honey, borderColor: t.toffee, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusRound },
  active: { backgroundColor: t.softMint, borderColor: t.lagoon },
  spent: { backgroundColor: t.shell, borderColor: t.borderWarm, opacity: 0.6 },
  count: { position: 'absolute', bottom: -2, right: -2, backgroundColor: t.lagoonEdge, color: t.surface, fontSize: 12, fontWeight: '900', width: 17, lineHeight: 17, borderRadius: SIZES.radiusRound, textAlign: 'center' },
  press: { transform: [{scale: 0.95}] },
});
