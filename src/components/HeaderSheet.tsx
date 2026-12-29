import React from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

type SheetProps = {
  visible: boolean;
  reduceMotion?: boolean;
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
export default function HeaderSheet({ visible, title, onClose, children, footer, reduceMotion }: SheetProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const web = Platform.OS === 'web';
  const columns = web && width > height && width - insets.left - insets.right >= 550;
  const pad = web ? (columns ? SIZES.paddingSm : SIZES.paddingMd) : SIZES.paddingLg;
  return (
    <Modal visible={visible} animationType={web && reduceMotion ? 'none' : 'fade'} onRequestClose={onClose} statusBarTranslucent>
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top + pad,
            paddingBottom: insets.bottom + pad,
            paddingLeft: insets.left + pad,
            paddingRight: insets.right + pad,
          },
        ]}
      >
        <View style={[styles.head, web && { marginBottom: SIZES.paddingSm }]}>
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
        <ScrollView contentContainerStyle={[styles.list, columns && styles.columns]} showsVerticalScrollIndicator={web}>
          <SheetLayout.Provider value={columns ? 'columns' : web ? 'list' : 'default'}>{children}</SheetLayout.Provider>
          {footer ? <View style={[styles.footer, web && styles.phoneFooter]}>{footer}</View> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

// SheetRow также используется в выпадающем меню на десктопе.
const SheetLayout = React.createContext<'default' | 'list' | 'columns'>('default');

type RowProps = {
  icon: React.ReactNode;
  label: string;
  right?: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
};

/** Строка окна - вся белая полоса это кнопка: иконка, подпись, справа - подсказка/состояние. */
export function SheetRow({ icon, label, right, onPress, disabled }: RowProps) {
  const layout = React.useContext(SheetLayout);
  const phone = layout !== 'default';
  const content = (
    <>
      <View style={styles.rowIcon}>{icon}</View>
      <Text style={[styles.rowLabel, phone && styles.phoneLabel, disabled && styles.rowLabelDisabled]} numberOfLines={phone ? undefined : 2}>
        {label}
      </Text>
    </>
  );
  const rowStyle = [styles.row, phone && styles.phoneRow, layout === 'columns' && styles.columnRow, disabled && styles.rowDisabled];
  // Переключатель РУ/EN содержит собственные кнопки. На вебе нажатие
  // на язык не должно заодно нажимать на строку «Версия алфавита».
  if (phone && right) {
    return (
      <View style={rowStyle}>
        <TouchableOpacity style={styles.rowAction} onPress={onPress} disabled={disabled}
          accessibilityRole="button" accessibilityLabel={label}>
          {content}
        </TouchableOpacity>
        {right}
      </View>
    );
  }
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={rowStyle}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
    >
      {content}
      {right}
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
  columns: { flexDirection: 'row', flexWrap: 'wrap' },
  columnRow: { flexGrow: 1, flexBasis: '48%' },
  rowAction: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: SIZES.paddingSm },
  phoneRow: {
    minHeight: 52,
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
    gap: SIZES.paddingSm,
  },
  phoneLabel: { fontSize: 16, fontWeight: '800' },
  phoneFooter: { width: '100%', paddingTop: SIZES.paddingSm },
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
