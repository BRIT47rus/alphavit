import { useEffect, useSyncExternalStore } from 'react';
import { Speech } from '../utils/speech';
import { getActionAudio } from '../utils/actionAudio';
import { playVoiceSequence, type VoiceSequenceHandle } from '../utils/voiceSequence';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  dismissKidAlert,
  getKidAlertSnapshot,
  subscribeKidAlert,
} from '../utils/kidAlert';
import { useReduceMotion } from '../utils/motion';
import { APP_THEME } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';
import { useResponsive, isPhoneRole } from '../utils/responsive';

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
  const r = useResponsive();
  const isPhone = isPhoneRole(r.width, r.height, r.isTablet);

  // Ребёнок не читает - заголовок и текст озвучиваются при открытии.
  // С voiceKeys - записи из assets/audio/actions/ (склейка playVoiceSequence):
  // шаги играют по очереди, числа/названия в тексте остаются визуальными.
  // Нет записи у ключа - тишина + DEV-варн (политика snake/memory).
  useEffect(() => {
    if (!request) return;
    Speech.stop();
    const keys = request.voiceKeys;
    let handle: VoiceSequenceHandle | null = null;
    if (keys && keys.length > 0) {
      if (__DEV__) {
        keys.forEach((key) => {
          if (getActionAudio(key) === null) console.warn(`[kid-alert] нет mp3: action/${key}`);
        });
      }
      handle = playVoiceSequence(keys.map((key) => ({ kind: 'action', key })));
    } else {
      const phrase = request.message ? `${request.title}. ${request.message}` : request.title;
      Speech.speak(phrase, { language: 'ru-RU', pitch: 1.0, rate: 0.85 });
    }
    return () => {
      handle?.cancel();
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
      {/* Телефонная роль: диалог full-screen - карточка 440×~200+ на высоте
          окна 320 с центрированием не наезжала, но длинные тексты («Мало
          звёзд…»)+кнопки рисковали краем; та же логика, что PremiumLockModal */}
      <View style={[styles.backdrop, isPhone && styles.backdropPhone]}>
        <View
          style={[styles.card, isPhone && styles.cardPhone]}
          accessibilityViewIsModal
          accessibilityRole="alert"
        >
          <Text style={styles.title}>{request.title}</Text>
          {request.message ? <Text style={styles.message}>{request.message}</Text> : null}
          <View style={[styles.actions, isPhone && styles.actionsPhone]}>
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
  // Телефон: фон без паддингов (диалог на весь экран - R3/R10: непрозрачный
  // тёмный фон перекрывает музыку/шапку экрана под ним)
  backdropPhone: {
    padding: 0,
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
  cardPhone: {
    // Full-screen: без скруглений/тени, контент по центру, отступы краёв
    height: '100%',
    borderRadius: 0,
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingLg,
    boxShadow: [],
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
  // Телефон: узкие экраны - кнопки могут не делить ряд (132×2 + 12 на 240 px)
  actionsPhone: {
    flexWrap: 'wrap',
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
