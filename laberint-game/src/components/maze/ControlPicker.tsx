import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useReduceMotion } from '../../utils/motion';
import { playSfx } from '../../utils/sounds';
import type { Controls, InputMode, Sensitivity } from '../../utils/catControl';

const modes: InputMode[] = ['point', 'draw', 'swipe'];
const speeds: Sensitivity[] = ['gentle', 'normal', 'fast'];
const names = { point: 'Веди', draw: 'Рисуй', swipe: 'Свайп', gentle: 'Мягко', normal: 'Обычно', fast: 'Быстро' };
export const directions = {
  draw: 'Нарисуй путь от котика и отпусти палец',
  swipe: 'Проведи пальцем и удерживай. Можно рядом с полем',
  point: 'Коснись дорожки или веди котика пальцем',
};

function ControlGlyph({ mode, size = 32 }: { mode: InputMode; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 42 42">
    {mode === 'point' ? <>
      <Circle cx="16" cy="12" r="10" stroke={t.lagoon} strokeWidth="2.6" fill={t.brightGold}/>
      <Path d="M12 30L8 25Q5 20 10 20L14 23V12Q17 7 20 12V19Q25 16 28 20Q35 19 36 25L33 38H17Z"
        fill={t.surface} stroke={t.lagoonEdge} strokeWidth="2.6" strokeLinejoin="round"/>
    </> : mode === 'draw' ? <>
      <Path d="M5 10H17Q21 10 21 15V28Q21 33 26 33H36" fill="none" stroke={t.lagoon} strokeWidth="4" strokeDasharray="4 3"/>
      <Circle cx="6" cy="10" r="5" fill={t.accentRose} stroke={t.cocoa} strokeWidth="1.7"/>
      <Path d="M15 27L17 19L32 3L39 10L23 26Z" fill={t.honey} stroke={t.cocoa} strokeWidth="2.4" strokeLinejoin="round"/>
      <Circle cx="35" cy="33" r="5" fill={t.accentEmerald} stroke={t.lagoonEdge} strokeWidth="2"/>
    </> : <>
      <Path d="M21 3V39M3 21H39M15 9L21 3 27 9M15 33L21 39 27 33M9 15L3 21 9 27M33 15L39 21 33 27"
        stroke={t.lagoonEdge} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <Rect x="14" y="14" width="14" height="14" rx="7" stroke={t.cocoa} strokeWidth="2" fill={t.honey}/>
    </>}
  </Svg>;
}

export type PickerProps = { value: Controls; onChange: (choice: Controls) => void };

export default function ControlPicker({ value, onChange, label }: PickerProps & { label?: boolean }) {
  const [open, setOpen] = useState(false);
  const reduce = useReduceMotion();
  const compact = useWindowDimensions().height < 400;
  const close = () => { playSfx('click'); setOpen(false); };
  const select = (patch: Partial<Controls>) => { playSfx('click'); onChange({ ...value, ...patch }); };
  return <>
    <Pressable onPress={() => { playSfx('click'); setOpen(true); }} accessibilityRole="button"
      accessibilityLabel={'Управление котёнком, ' + names[value.mode]}
      style={({ pressed }) => [s.open, label && s.label, pressed && s.pressed]}>
      <ControlGlyph mode={value.mode} size={label ? 24 : 30}/>{label && <Text style={s.text}>Управление</Text>}
    </Pressable>
    {open && <Modal transparent animationType={reduce ? 'none' : 'fade'} onRequestClose={close}>
      <View style={s.backdrop}>
        <View style={[s.card, compact && { paddingVertical: 6 }]}>
          <ScrollView contentContainerStyle={[s.body, compact && { gap: 5 }]}>
            <Text style={s.title}>Управление</Text>
            <View style={s.row}>
              {modes.map(mode => <Pressable key={mode} accessibilityRole="button" accessibilityLabel={names[mode]}
                accessibilityState={{ selected: mode === value.mode }} onPress={() => select({ mode })}
                style={({ pressed }) => [s.key, mode === value.mode && s.selected, pressed && s.pressed]}>
                <ControlGlyph mode={mode} size={compact ? 27 : 36}/><Text style={s.text}>{names[mode]}</Text>
              </Pressable>)}
            </View>
            <Text style={s.info}>{directions[value.mode]}</Text>
            <Text style={s.text}>Чувствительность</Text>
            <View style={s.row}>
              {speeds.map(sensitivity => <Pressable key={sensitivity} accessibilityRole="button"
                accessibilityLabel={'Чувствительность, ' + names[sensitivity]}
                accessibilityState={{ selected: sensitivity === value.sensitivity }} onPress={() => select({ sensitivity })}
                style={({ pressed }) => [s.key, sensitivity === value.sensitivity && s.selected, pressed && s.pressed]}>
                <Text style={s.text}>{names[sensitivity]}</Text>
              </Pressable>)}
            </View>
          </ScrollView>
          <Pressable accessibilityLabel="Готово" accessibilityRole="button" onPress={close}
            style={({ pressed }) => [s.done, pressed && s.pressed]}><Text style={s.title}>Готово</Text></Pressable>
        </View>
      </View>
    </Modal>}
  </>;
}

const s = StyleSheet.create({
  open: { width: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center', backgroundColor: t.shell, borderRadius: SIZES.radiusRound, ...SIZES.shadowSm },
  label: { width: 'auto', minHeight: 44, flexDirection: 'row', gap: 6, paddingHorizontal: 12 },
  text: { fontWeight: '800', color: t.lagoonEdge, fontSize: 15, textAlign: 'center' },
  title: { fontWeight: '900', color: t.lagoonEdge, fontSize: 20, textAlign: 'center' },
  info: { fontWeight: '700', color: t.textPrimary, textAlign: 'center', fontSize: 15 },
  pressed: { opacity: .76 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 8, backgroundColor: t.overlaySoft },
  card: { width: '100%', maxWidth: 414, maxHeight: '100%', padding: 12, gap: 8, backgroundColor: t.mazePaper, borderRadius: SIZES.radiusXl, ...SIZES.shadowLg },
  body: { gap: 12, alignItems: 'stretch' },
  row: { flexDirection: 'row', gap: 6 },
  key: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 2, minHeight: 46, paddingVertical: 4, backgroundColor: t.shell,
    borderRadius: SIZES.radiusLg, borderWidth: 2, borderColor: t.softMint },
  selected: { backgroundColor: t.brightGold, borderColor: t.toffee },
  done: { alignItems: 'center', justifyContent: 'center', minHeight: 46, borderRadius: SIZES.radiusRound, backgroundColor: t.accentGreen, ...SIZES.shadowSm },
});
