import { useEffect, useSyncExternalStore } from 'react';
import { Speech } from '../utils/speech';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  dismissKidAlert,
  getKidAlertSnapshot,
  subscribeKidAlert,
} from '../utils/kidAlert';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';

/**
 * Показ детских диалогов (`showKidAlert`) поверх любого экрана.
 * Монтируется один раз в корневом `_layout.tsx`.
 */
export default function KidAlertHost() {
  const request = useSyncExternalStore(
    subscribeKidAlert,
    getKidAlertSnapshot,
    getKidAlertSnapshot,
  );
  const reduceMotion = useReduceMotion();

  // Ребёнок не читает — заголовок и текст озвучиваются при открытии
  useEffect(() => {
    if (!request) return;
    Speech.stop();
    const phrase = request.message ? `${request.title}. ${request.message}` : request.title;
    Speech.speak(phrase, { language: 'ru-RU', pitch: 1.0, rate: 0.85 });
    return () => {
      Speech.stop();
    };
  }, [request]);

  if (!request) return null;

  return (
    <Modal
      transparent
      visible
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={dismissKidAlert}
    >
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal accessibilityRole="alert">
          <Text style={styles.title}>{request.title}</Text>
          {request.message ? <Text style={styles.message}>{request.message}</Text> : null}
          <View style={styles.actions}>
            {request.actions.map((action, index) => (
              <Pressable
                key={`${action.text}-${index}`}
                onPress={() => {
                  dismissKidAlert();
                  action.onPress?.();
                }}
                accessibilityRole="button"
                accessibilityLabel={action.text}
                style={({ pressed }) => [
                  styles.button,
                  action.cancel ? styles.buttonCancel : styles.buttonPrimary,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Text style={[styles.buttonText, action.cancel && styles.buttonTextCancel]}>
                  {action.text}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: APP_THEME.overlayDeep,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderRadius: SIZES.radiusXl,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowXl,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    color: APP_THEME.textPrimary,
  },
  message: {
    marginTop: 10,
    fontSize: 17,
    lineHeight: 24,
    textAlign: 'center',
    color: APP_THEME.textSecondary,
  },
  actions: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  button: {
    minWidth: 132,
    minHeight: 56,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusLg,
  },
  buttonPrimary: {
    backgroundColor: APP_THEME.accentBlue,
    ...SIZES.shadowMd,
  },
  buttonCancel: {
    backgroundColor: APP_THEME.surfaceMuted,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    fontSize: 19,
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },
  buttonTextCancel: {
    color: APP_THEME.textPrimary,
  },
});
