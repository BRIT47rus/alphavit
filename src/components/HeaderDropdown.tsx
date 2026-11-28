import React from 'react';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

export type DropdownAnchor = { x: number; y: number; w: number; h: number };

type Props = {
  visible: boolean;
  /** Координаты кнопки-якоря в окне (measureInWindow): список открывается под ней, справа. */
  anchor: DropdownAnchor | null;
  onClose: () => void;
  children: React.ReactNode;
};

const PANEL_WIDTH = 260;

/**
 * Выпадающий список у кнопки шапки (широкий экран): тот же набор строк SheetRow,
 * что и HeaderSheet на телефоне в портрете. Закрывается тапом мимо списка.
 */
export default function HeaderDropdown({ visible, anchor, onClose, children }: Props) {
  const { width } = useWindowDimensions();
  const left = anchor
    ? Math.max(SIZES.paddingSm, Math.min(anchor.x + anchor.w - PANEL_WIDTH, width - PANEL_WIDTH - SIZES.paddingSm))
    : 0;
  const top = anchor ? anchor.y + anchor.h + SIZES.paddingXs : 0;

  return (
    <Modal visible={visible && anchor !== null} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Закрыть меню" />
      <View
        accessibilityRole="menu"
        style={[styles.panel, { left, top, width: PANEL_WIDTH }]}
      >
        {children}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    padding: SIZES.paddingSm,
    gap: SIZES.paddingSm,
    ...SIZES.shadowXl,
  },
});
