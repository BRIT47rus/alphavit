import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { RATING_URL } from '../../config';
import { isSubscriptionActive, restoreSubscriptionByCode } from '../../utils/subscription';
import {
  isTrialOfferVisible,
  isValidEmail,
  readTrialState,
  requestTrialCode,
  saveTrialState,
  type TrialRequestResult,
} from '../../utils/trial';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

type Step = 'offer' | 'email' | 'code' | 'done';

const REQUEST_MESSAGES: Record<Exclude<TrialRequestResult, 'sent'>, string> = {
  used: 'Пробный период уже был на этой почте.',
  error: 'Не получилось отправить код. Попробуйте позже.',
};

/**
 * Плашка «оцените сайт - получите 7 дней без рекламы» (веб, Яндекс Браузер).
 * Клик по «Оценить сайт» открывает страницу с оценкой и переводит плашку на
 * ввод e-mail: код приходит на почту, дальше - обычная активация подписки.
 * Оценку проверить нельзя, поэтому выдача основана на честном слове.
 *
 * Показ решается один раз при загрузке экрана (utils/trial.ts). После активации
 * плашка остаётся открытой с сообщением «Готово» и закрывается крестиком.
 */
export default function TrialOfferBanner() {
  const [ready, setReady] = useState(false);
  const [offer, setOffer] = useState(false);
  const [closed, setClosed] = useState(false);
  const [step, setStep] = useState<Step>('offer');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void readTrialState().then((state) => {
      if (!alive) return;
      const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';
      setOffer(
        isTrialOfferVisible({
          isWeb: Platform.OS === 'web',
          userAgent,
          subscriptionActive: isSubscriptionActive(),
          state,
        }),
      );
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!ready || !offer || closed) return null;

  const dismiss = () => {
    setClosed(true);
    void saveTrialState('dismissed');
  };

  const onRate = () => {
    void Linking.openURL(RATING_URL);
    setMessage(null);
    setStep('email');
  };

  const onRequestCode = async () => {
    if (!isValidEmail(email) || busy) return;
    setBusy(true);
    setMessage(null);
    const result = await requestTrialCode(email);
    setBusy(false);
    if (result === 'sent') {
      setStep('code');
      return;
    }
    setMessage(REQUEST_MESSAGES[result]);
  };

  const onActivate = async () => {
    const value = code.trim();
    if (!value || busy) return;
    setBusy(true);
    setMessage(null);
    const result = await restoreSubscriptionByCode(value);
    setBusy(false);
    if (result === 'active') {
      void saveTrialState('claimed');
      setStep('done');
      return;
    }
    setMessage(result === 'inactive' ? 'Код не подошёл. Проверьте письмо.' : 'Нет связи. Попробуйте ещё раз.');
  };

  return (
    <View style={styles.root} pointerEvents="box-none">
      <View style={styles.card} accessibilityRole="summary">
        <Pressable
          onPress={dismiss}
          style={styles.close}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Закрыть предложение"
        >
          <Text style={styles.closeText}>✕</Text>
        </Pressable>

        {step === 'offer' && (
          <>
            <Text style={styles.title}>7 дней без рекламы и со всеми играми</Text>
            <Text style={styles.text}>
              Оцените сайт в Яндекс Браузере - значок с рейтингом в умной строке. Потом введите почту, пришлём код.
            </Text>
            <Pressable
              onPress={onRate}
              style={styles.primary}
              accessibilityRole="button"
              accessibilityLabel="Оценить сайт в Яндекс Браузере"
            >
              <Text style={styles.primaryText}>Оценить сайт</Text>
            </Pressable>
          </>
        )}

        {step === 'email' && (
          <>
            <Text style={styles.title}>Оценили? Введите почту</Text>
            <Text style={styles.text}>На неё придёт код для активации.</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="parent@example.ru"
              placeholderTextColor={APP_THEME.textSoft}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              accessibilityLabel="Почта для кода"
            />
            <Pressable
              onPress={onRequestCode}
              disabled={!isValidEmail(email) || busy}
              style={[styles.primary, (!isValidEmail(email) || busy) && styles.disabled]}
              accessibilityRole="button"
              accessibilityLabel="Получить код на почту"
            >
              <Text style={styles.primaryText}>{busy ? 'Отправляем…' : 'Получить код'}</Text>
            </Pressable>
          </>
        )}

        {step === 'code' && (
          <>
            <Text style={styles.title}>Введите код из письма</Text>
            <TextInput
              value={code}
              onChangeText={setCode}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              accessibilityLabel="Код из письма"
            />
            <Pressable
              onPress={onActivate}
              disabled={!code.trim() || busy}
              style={[styles.primary, (!code.trim() || busy) && styles.disabled]}
              accessibilityRole="button"
              accessibilityLabel="Активировать пробный период"
            >
              <Text style={styles.primaryText}>{busy ? 'Проверяем…' : 'Активировать'}</Text>
            </Pressable>
          </>
        )}

        {step === 'done' && (
          <>
            <Text style={styles.title}>Готово!</Text>
            <Text style={styles.text}>7 дней без рекламы и все игры открыты. Спасибо за оценку.</Text>
          </>
        )}

        {message && (
          <Text style={styles.message} accessibilityLiveRegion="polite">
            {message}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    padding: 12,
    zIndex: 900,
    elevation: 900,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusMd,
    padding: 16,
    gap: 10,
    ...SIZES.shadowLg,
  },
  close: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 18,
    color: APP_THEME.textSecondary,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    paddingRight: 40,
  },
  text: {
    fontSize: 14,
    color: APP_THEME.textSecondary,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: APP_THEME.borderWarm,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
    fontSize: 16,
    color: APP_THEME.textPrimary,
    backgroundColor: APP_THEME.surfaceLight,
  },
  primary: {
    minHeight: 48,
    borderRadius: SIZES.radiusMd,
    backgroundColor: APP_THEME.accentBlue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  disabled: {
    opacity: 0.5,
  },
  message: {
    fontSize: 14,
    color: APP_THEME.danger,
  },
});
