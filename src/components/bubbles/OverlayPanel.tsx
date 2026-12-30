import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { BubblePause } from './BubblePanels.web';

export type OverlayAction = {
  label: string;
  emoji: string;
  onPress: () => void;
};

type Props = {
  visible: boolean;
  emoji: string;
  title: string;
  actions: OverlayAction[];
  onCollection?: () => void;
};

/** Большая панель поверх игры: пауза и «отдохни». Крупные кнопки для детей. */
export default function OverlayPanel({ visible, emoji, title, actions, onCollection }: Props) {
  if (!visible) return null;
  if (Platform.OS === 'web' && onCollection) {
    return <BubblePause title={title} actions={actions} onCollection={onCollection}/>;
  }
  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <View style={styles.card}>
        <Text style={styles.bigEmoji}>{emoji}</Text>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.actions}>
          {actions.map((a) => (
            <TouchableOpacity
              key={a.label}
              onPress={a.onPress}
              activeOpacity={0.8}
              style={styles.button}
              accessibilityRole="button"
              accessibilityLabel={a.label}
            >
              <Text style={styles.buttonEmoji}>{a.emoji}</Text>
              <Text style={styles.buttonText}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.overlayLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    zIndex: 500,
  },
  card: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: 28,
    alignItems: 'center',
    maxWidth: 420,
    width: '100%',
    ...SIZES.shadowXl,
  },
  bigEmoji: { fontSize: 72, marginBottom: 8 },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginBottom: 20,
    textAlign: 'center',
  },
  actions: { gap: 12, width: '100%' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    borderRadius: SIZES.radiusLg,
    backgroundColor: APP_THEME.accentGreen,
    paddingHorizontal: 24,
    ...SIZES.shadowSm,
  },
  buttonEmoji: { fontSize: 22, marginRight: 8 },
  buttonText: { fontSize: 16, fontWeight: 'bold', color: APP_THEME.textDark },
});
