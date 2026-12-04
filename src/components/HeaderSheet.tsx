import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

type SheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Информация под списком (например, звёзды) - без подложки и без нажатия */
  footer?: React.ReactNode;
};

/**
 * Полноэкранное окно шапки меню (телефон в портрете): шестерня открывает список
 * кнопок шапки вместо их показа в строке. Отступы - от safe-area и от краёв вьюпорта.
 */
export default function HeaderSheet({ visible, title, onClose, children, footer }: SheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top + SIZES.paddingLg,
            paddingBottom: insets.bottom + SIZES.paddingLg,
            paddingLeft: insets.left + SIZES.paddingLg,
            paddingRight: insets.right + SIZES.paddingLg,
          },
        ]}
      >
        <View style={styles.head}>
          {/* Крестик слева: правый верхний угол на мобильном клиенте ВК занят
              системными кнопками платформы (свернуть/закрыть), и кнопка
              закрытия не должна с ними перекрываться. */}
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.close}
            accessibilityRole="button"
            accessibilityLabel="Закрыть"
          >
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
        </View>
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {children}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

type RowProps = {
  icon: React.ReactNode;
  label: string;
  right?: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
};

/** Строка окна - вся белая полоса это кнопка: иконка, подпись, справа - подсказка/состояние. */
export function SheetRow({ icon, label, right, onPress, disabled }: RowProps) {
  const content = (
    <>
      <View style={styles.rowIcon}>{icon}</View>
      <Text style={[styles.rowLabel, disabled && styles.rowLabelDisabled]} numberOfLines={2}>
        {label}
      </Text>
      {right}
    </>
  );
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={[styles.row, disabled && styles.rowDisabled]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
    >
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: APP_THEME.surfaceLight,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: SIZES.paddingLg,
  },
  title: {
    flexShrink: 1,
    marginLeft: SIZES.paddingSm,
    fontSize: 24,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  close: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: APP_THEME.surfaceMuted,
  },
  closeText: {
    fontSize: 20,
    color: APP_THEME.textPrimary,
  },
  list: {
    gap: SIZES.paddingSm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    borderRadius: SIZES.radiusLg,
    backgroundColor: APP_THEME.surface,
    gap: SIZES.paddingMd,
  },
  rowDisabled: {
    opacity: 0.6,
  },
  rowIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: APP_THEME.textPrimary,
  },
  rowLabelDisabled: {
    color: APP_THEME.textMuted,
  },
  footer: {
    alignItems: 'center',
    paddingTop: SIZES.paddingLg,
  },
});
