import ControlPicker, { directions, type PickerProps } from './ControlPicker';
import FullscreenButton from '../FullscreenButton';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import { CARD_STYLES, SIZES } from '../../utils/sharedStyles';
import { BigButton, SecondaryButton } from './MazeButtons';
import HowToPlay from './HowToPlay';
import AdventureSprite from './AdventureSprite';

// ─────────────────────────────────────────────────────────
// Пауза для родителя - одна на оба режима: кадры стоят, прогресс
// не теряется. Памятка «Как играть», «Заново» и выход в меню.
// ─────────────────────────────────────────────────────────

export default function PauseOverlay({
  mode,
  dog,
  magnet = true,
  hints = true,
  sniff = true,
  controls,
  worldTip,
  onResume,
  onRestart,
  onMenu,
}: {
  mode: 'maze' | 'run';
  /** На поле есть пёсик - памятка получает строки про него. */
  dog: boolean;
  /** Памятка обещает только включённые настройки (магнит/путь/нюх). */
  magnet?: boolean;
  hints?: boolean;
  sniff?: boolean;
  controls?: PickerProps;
  worldTip?: string;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const wide = width >= 500 && height <= 440;
  const [help, setHelp] = useState(false);
  const catSize = wide || help ? 62 : 92;
  return (
    <Modal transparent onRequestClose={onResume}>
      <View style={styles.overlayBox}>
        <View style={[CARD_STYLES.base, styles.overlayCard, wide && styles.wide]}>
          <View style={[styles.actions, wide && styles.column]}>
            {height >= 450 && !wide && (
              <View style={{ alignItems: 'center', width: catSize * 2 }}>
                <Svg width={catSize * 2} height={catSize} viewBox="0 0 200 100" style={StyleSheet.absoluteFill}>
                  <Path d="M37 18 Q17 45 50 49 C20 70 3 22 37 18Z" fill={APP_THEME.honey} />
                  <Path d="M9 49 L12 55 L18 57 L12 60 L9 66 L6 60 L0 57 L6 55Z M42 4 L44 9 L49 11 L44 13 L42 18 L40 13 L35 11 L40 9Z" fill={APP_THEME.accentGold} />
                  <Path d="M149 35 H159 L149 46 H159 M168 13 H183 L168 29 H183"
                    fill="none" stroke={APP_THEME.lagoon} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
                <AdventureSprite kind="cat" state="rest" size={catSize} reduceMotion />
              </View>
            )}
            {height >= 355 && <Text style={styles.title}>Пауза</Text>}
            <View style={styles.secondaryRow}>
              {controls && <ControlPicker {...controls} label />}
              <FullscreenButton />
            </View>
            <BigButton label="▶ Продолжить" a11y="Продолжить игру" onPress={onResume} />
            <View style={styles.secondaryRow}>
              <SecondaryButton label="🔁 Заново" a11y="Начать заново" onPress={onRestart} />
              <SecondaryButton label="🏠 В меню" a11y="Вернуться в меню" onPress={onMenu} />
            </View>
          </View>
          <View style={[styles.guide, wide && styles.column]}>
            {wide ? <Text style={styles.toggleText}>Как играть</Text> : (
              <Pressable
                onPress={() => setHelp((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={help ? 'Скрыть памятку' : 'Как играть'}
                accessibilityState={{ expanded: help }}
                style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
              >
                <Text style={styles.toggleText}>{help ? 'Как играть ▴' : 'Как играть ▾'}</Text>
              </Pressable>
            )}
            {(help || wide) && <HowToPlay mode={mode} worldTip={worldTip} gesture={controls && directions[controls.value.mode]} dog={dog} magnet={magnet} hints={hints} sniff={sniff} />}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.overlaySoft,
    padding: SIZES.paddingSm,
  },
  overlayCard: {
    maxWidth: 380,
    maxHeight: '100%',
    width: '100%',
    backgroundColor: APP_THEME.mazePaper,
    borderRadius: SIZES.radiusXl,
    padding: SIZES.paddingMd,
    gap: SIZES.paddingSm,
    ...SIZES.shadowXl,
  },
  wide: {
    maxWidth: 660,
    flexDirection: 'row',
    height: '100%',
    gap: SIZES.paddingMd,
  },
  actions: { alignItems: 'center', justifyContent: 'center', gap: SIZES.paddingSm },
  guide: { flexShrink: 1, minHeight: 0, gap: SIZES.paddingXs },
  column: { flex: 1 },
  toggle: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: SIZES.paddingLg,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.shell,
  },
  pressed: { opacity: 0.76 },
  toggleText: { fontSize: 15, fontWeight: '800', textAlign: 'center', color: APP_THEME.lagoon },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: APP_THEME.lagoonEdge,
  },
  secondaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    alignSelf: 'stretch',
  },
});
