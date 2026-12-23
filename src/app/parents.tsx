import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ColoredWord from '../components/ColoredWord';
import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { useMusic } from '../contexts/MusicContext';
// expo-image: иконка в заголовке без «дыры»
import { Image } from 'expo-image';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Switch,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { UI_ICONS, UI_ICONS_AVAILABLE } from '../utils/uiIcons';
import {
  getSettings,
  saveSettings,
  resetAllProgress,
  getStars,
  getStreak,
  Settings,
  LetterRange,
  SyllableCount,
} from '../utils/storage';
import {
  confusedLetters,
  loadLetterStats,
  playedLetters,
  type LetterStats,
} from '../utils/letterStats';
import { loadActivity, weeklyMinutes } from '../utils/gameplayTime';
import { resetJourneyCache } from '../utils/journey';
import { fullAlphabetFor } from '../data/gameLetters';
import { getLang } from '../i18n/language';
import { playSfx } from '../utils/sounds';
import {
  DEFAULT_MOSAIC_PROGRESS,
  loadMosaicProgress,
  resetMosaicProgress,
  type MosaicProgress,
} from '../utils/mosaicProgress';
import { Speech } from '../utils/speech';
import { showKidAlert } from '../utils/kidAlert';
import { restoreSubscriptionByCode, useSubscriptionActive } from '../utils/subscription';
import { IS_VK_BUILD } from '../config/platform';
import {
  clearWebsiteCloudConflict,
  hasWebsiteCloudConflict,
  resolveWebsiteCloudConflict,
} from '../utils/cloudSave';
import {
  getWebsiteAccountStatus,
  isDirectBukwoshaGameWeb,
  logoutWebsiteAccount,
  deleteWebsiteAccount,
  startYandexLogin,
  type WebsiteAccountStatus,
} from '../utils/websiteAccount';

type Gate = 'question' | 'unlocked';

const RANGE_OPTIONS: { value: LetterRange; label: string; hint: string }[] = [
  { value: 'all', label: 'Все буквы', hint: '33 буквы - полный алфавит' },
  { value: 'simple', label: 'Простые буквы', hint: 'Печатные без «хвостиков»: А–Ф' },
  { value: 'first_half', label: 'Первая половина', hint: 'А–Р' },
  { value: 'vowels', label: 'Только гласные', hint: 'А, Е, Ё, И, О, У, Ы, Э, Ю, Я' },
];

const SYLLABLE_OPTIONS: { value: SyllableCount; label: string }[] = [
  { value: 2, label: '2 слога (МА-МА)' },
  { value: 3, label: '3 слога (МА-ШИ-НА)' },
  { value: 4, label: '4 слога (ЧЕ-РЕ-ПА-ХА)' },
];

// Метки для VoiceOver/TalkBack на чекбоксах сложности (коротко, словами)
const SYLLABLE_A11Y: Record<SyllableCount, string> = {
  2: 'Два слога',
  3: 'Три слога',
  4: 'Четыре слога',
};

export default function ParentsScreen() {
  const r = useResponsive();
  const router = useRouter();
  const [gate, setGate] = useState<Gate>('question');
  const [answer, setAnswer] = useState('');
  const [question, setQuestion] = useState({ a: 0, b: 0 });
  const [settings, setSettings] = useState<Settings | null>(null);
  // Фоновая музыка - отдельная настройка (не «Включить озвучку»):
  // общее состояние с кнопкой 🎵 в шапках (MusicContext).
  const music = useMusic();
  const [stars, setStars] = useState(0);
  const [mosaic, setMosaic] = useState<MosaicProgress>(DEFAULT_MOSAIC_PROGRESS);
  // Подписка «Буквоша+»: оформляется на сайте, здесь - только ввод кода из письма
  const subscriptionActive = useSubscriptionActive();
  const [subCode, setSubCode] = useState('');
  const [subBusy, setSubBusy] = useState(false);
  const [websiteAccount, setWebsiteAccount] = useState<WebsiteAccountStatus | null>(null);
  const [websiteConflict, setWebsiteConflict] = useState(false);
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountMessage, setAccountMessage] = useState('');

  // ─── Отчёт родителю (2026-12-09) ───────────────────────
  // Статистика ответов по буквам (@alphabet_letter_stats) + время геймплея
  // (@alphabet_daily_time) + серия дней. Перезагружается при каждом фокусе
  // экрана - вернулись с «Потренировать» - отчёт уже свежий.
  const [report, setReport] = useState<{
    stats: LetterStats;
    weekMin: number;
    streakDays: number;
  } | null>(null);

  const loadReport = useCallback(async () => {
    if (gate !== 'unlocked') return;
    const [stats, activity, streak] = await Promise.all([
      loadLetterStats(),
      loadActivity(),
      getStreak(),
    ]);
    setReport({ stats, weekMin: weeklyMinutes(activity), streakDays: streak.streak });
  }, [gate]);

  useFocusEffect(
    useCallback(() => {
      void loadReport();
    }, [loadReport]),
  );

  const refreshWebsiteAccount = useCallback(async () => {
    if (!isDirectBukwoshaGameWeb()) {
      setWebsiteAccount(null);
      setWebsiteConflict(false);
      return;
    }
    const [status, conflict] = await Promise.all([
      getWebsiteAccountStatus(true),
      hasWebsiteCloudConflict(),
    ]);
    setWebsiteAccount(status);
    setWebsiteConflict(status.authenticated && conflict);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (gate === 'unlocked') void refreshWebsiteAccount();
    }, [gate, refreshWebsiteAccount]),
  );

  const chooseWebsiteSave = async (choice: 'device' | 'cloud') => {
    if (accountBusy) return;
    setAccountBusy(true);
    setAccountMessage('');
    try {
      const resolved = await resolveWebsiteCloudConflict(choice);
      if (!resolved) {
        setAccountMessage('Не получилось применить выбор. Сохранения не удалены — попробуй ещё раз.');
        return;
      }
      setWebsiteConflict(false);
      setAccountMessage(
        choice === 'device'
          ? 'Сохранение этого устройства отправлено в облако.'
          : 'Сохранение из облака загружено на это устройство.',
      );
    } finally {
      setAccountBusy(false);
    }
  };

  const handleWebsiteLogout = async () => {
    if (accountBusy) return;
    setAccountBusy(true);
    setAccountMessage('');
    try {
      await logoutWebsiteAccount();
      await refreshWebsiteAccount();
      setAccountMessage('Вы вышли. Локальный прогресс остался на устройстве.');
    } catch {
      setAccountMessage('Не получилось выйти. Попробуй ещё раз.');
    } finally {
      setAccountBusy(false);
    }
  };

  const handleWebsiteAccountDelete = () => {
    if (accountBusy) return;
    showKidAlert(
      'Удалить сохранение из облака?',
      'Удалятся аккаунт Буквоши и прогресс на нашем сервере. Локальный прогресс этого устройства останется. Яндекс-аккаунт не удаляется.',
      [
        { text: 'Отмена', cancel: true },
        {
          text: 'Удалить облачное сохранение',
          onPress: async () => {
            setAccountBusy(true);
            setAccountMessage('');
            try {
              await deleteWebsiteAccount();
              await clearWebsiteCloudConflict();
              await refreshWebsiteAccount();
              setAccountMessage('Облачное сохранение удалено. Локальный прогресс остался на устройстве.');
            } catch {
              setAccountMessage('Не получилось удалить облачное сохранение. Попробуй ещё раз.');
            } finally {
              setAccountBusy(false);
            }
          },
        },
      ],
    );
  };

  // Сводка считаем только по буквам ТЕКУЩЕЙ версии (RU 33 / EN 26):
  // латиница и кириллица в одной записи не мешают, но показывать вместе нельзя.
  const reportAlphabet = fullAlphabetFor(getLang());
  const reportPlayed = report
    ? playedLetters(report.stats).filter((l) => reportAlphabet.includes(l))
    : [];
  const reportConfused = report
    ? confusedLetters(report.stats).filter((c) => reportAlphabet.includes(c.letter))
    : [];

  // ─── Адаптивные размеры ────────────────────────────────
  const paddingH = r.padding;
  // Телефон по геометрии окна (эталон memory v2): на web isSmall всегда false,
  // поэтому к нему добавляем isMobilePhone.
  const isPhone = r.isSmall || r.isMobilePhone;
  // Шапка - контейнерный прижим по паттерну 9 экранов:
  // topBarH = padTop + высота кнопки + padBottom (кнопки не «прилепают» к краю).
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarBtnH = r.s(r.isSmall ? 44 : 52);
  const topBarH = topBarPadTop + topBarBtnH + r.s(6);

  const topTitleSize = r.s(r.isSmall ? 16 : 20);

  // Gate
  const gateEmojiSize = r.s(r.isSmall ? 50 : r.isTablet ? 120 : 80);
  const gateTitleSize = r.s(r.isSmall ? 20 : r.isTablet ? 38 : 28);
  const gateSubtitleSize = r.s(r.isSmall ? 11 : 14);
// Низкий ландшафт телефона (высота < 600 dp): эмодзи и подзаголовок уходят,
// иначе кнопка «Войти» не помещается в экран (скрин QA-3, 2026-12-11).
// Увеличен порог с 500 до 600 — на S22 landscape r.height ≈ 411 dp, но
// с учётом системных панелей может быть больше.
const gateCompact = !r.isWeb && r.height < 600;
  const questionBoxPaddingH = r.s(r.isSmall ? 24 : r.isTablet ? 60 : 40);
  const questionBoxPaddingV = r.s(r.isSmall ? 14 : r.isTablet ? 36 : 24);
  const questionTextSize = r.s(r.isSmall ? 28 : r.isTablet ? 64 : 42);
  const answerInputW = r.s(r.isSmall ? 100 : r.isTablet ? 180 : 140);
  const answerInputH = r.s(r.isSmall ? 50 : r.isTablet ? 90 : 70);
  const answerInputFont = r.s(r.isSmall ? 24 : r.isTablet ? 44 : 34);
  const submitBtnPaddingH = r.s(r.isSmall ? 32 : 50);
  const submitBtnPaddingV = r.s(r.isSmall ? 10 : 14);
  const submitTextSize = r.s(r.isSmall ? 15 : r.isTablet ? 26 : 20);

  // Секции
  const sectionTitleSize = r.s(r.isSmall ? 14 : r.isTablet ? 22 : 18);
  // Минимум 10 px на телефонах (base small 9-10 px был ниже проектной линии
  // useSharedStyles.subtitle = 10 @small; ревью P2-6)
  const sectionHintSize = Math.max(10, r.s(r.isSmall ? 10 : r.isTablet ? 15 : 12));
  const sectionMarginTop = r.s(r.isSmall ? 10 : 16);
  const sectionMarginBottom = r.s(r.isSmall ? 4 : 8);

  // Карточки
  const cardPadding = r.s(r.isSmall ? 4 : 8);

  // Строки
  const rowPaddingV = r.s(r.isSmall ? 8 : 12);
  const rowPaddingH = r.s(r.isSmall ? 8 : 12);
  const radioSize = r.s(r.isSmall ? 18 : r.isTablet ? 30 : 24);
  const radioBorder = r.isSmall ? 1.5 : 2;
  const radioInnerSize = r.s(r.isSmall ? 8 : r.isTablet ? 16 : 12);
  const rowGap = r.s(r.isSmall ? 8 : 12);

  const radioLabelSize = r.s(r.isSmall ? 13 : r.isTablet ? 20 : 16);
  const radioHintSize = Math.max(10, r.s(r.isSmall ? 9 : r.isTablet ? 13 : 11));
  const checkboxMarkSize = r.s(r.isSmall ? 12 : r.isTablet ? 20 : 16);

  const switchLabelSize = r.s(r.isSmall ? 13 : r.isTablet ? 20 : 16);
  const switchHintSize = Math.max(10, r.s(r.isSmall ? 9 : r.isTablet ? 13 : 11));

  const progressLabelSize = r.s(r.isSmall ? 12 : r.isTablet ? 20 : 15);
  const progressValueSize = r.s(r.isSmall ? 14 : r.isTablet ? 26 : 18);

  const dangerTextSize = r.s(r.isSmall ? 12 : r.isTablet ? 20 : 15);
  const dangerPaddingV = r.s(r.isSmall ? 10 : 14);

  const aboutTextSize = Math.max(10, r.s(r.isSmall ? 9 : r.isTablet ? 14 : 11));

  useEffect(() => {
    generateQuestion();
  }, []);

  useEffect(() => {
    if (gate === 'unlocked') {
      (async () => {
        const s = await getSettings();
        setSettings(s);
        const st = await getStars();
        setStars(st);
        const mp = await loadMosaicProgress();
        setMosaic(mp);
      })();
    }
  }, [gate]);

  const generateQuestion = () => {
    const a = Math.floor(Math.random() * 8) + 2;
    const b = Math.floor(Math.random() * 8) + 2;
    setQuestion({ a, b });
    setAnswer('');
  };

  const checkAnswer = () => {
    const num = parseInt(answer.trim(), 10);
    if (num === question.a * question.b) {
      setGate('unlocked');
    } else {
      showKidAlert('Неверно', 'Попробуй ещё раз');
      generateQuestion();
    }
  };

  const updateSetting = useCallback(
    async (patch: Partial<Settings>) => {
      if (!settings) return;
      // Тихий «тугл» на переключениях (тумблеры Включить озвучку/музыку,
      // мозаичность, слоги); если выключили звук - playSfx молчит сам.
      playSfx('toggle');
      // Озвучку выключили - обрываем фразу, которая уже звучит
      if (patch.soundEnabled === false) void Speech.stop();
      const next = { ...settings, ...patch };
      setSettings(next);
      await saveSettings(next);
    },
    [settings],
  );

  const toggleSyllable = (value: SyllableCount) => {
    if (!settings) return;
    const has = settings.syllableCounts.includes(value);
    let next: SyllableCount[];
    if (has) {
      if (settings.syllableCounts.length === 1) return;
      next = settings.syllableCounts.filter((v) => v !== value);
    } else {
      next = [...settings.syllableCounts, value].sort();
    }
    updateSetting({ syllableCounts: next });
  };

  const handleResetProgress = () => {
    showKidAlert(
      'Сбросить прогресс?',
      'Весь прогресс: звёзды, серии, достижения, рекорды, изученные буквы, отчёт родителю, путь Буквоши, альбом и уровень «Змейки», прогресс «Мозаики». Настройки сохранятся.',
      [
        { text: 'Отмена', cancel: true },
        {
          text: 'Сбросить',
          onPress: async () => {
            await resetAllProgress();
            resetJourneyCache();
            setStars(0);
            setMosaic(DEFAULT_MOSAIC_PROGRESS);
            setReport(null);
            showKidAlert('Готово', 'Прогресс сброшен');
          },
        },
      ],
    );
  };

  const handleRestoreSubscription = async () => {
    if (subBusy || !subCode.trim()) return;
    setSubBusy(true);
    try {
      const result = await restoreSubscriptionByCode(subCode);
      if (result === 'active') {
        setSubCode('');
        showKidAlert('Подписка активна', 'Реклама выключена, все игры открыты.');
      } else if (result === 'inactive') {
        showKidAlert('Код не подошёл', 'Проверь код из письма и попробуй ещё раз.');
      } else if (result === 'device_limit') {
        showKidAlert(
          'Лимит устройств',
          'Этот код уже активирован на 3 устройствах. Оформите новую подписку или используйте другой код.',
        );
      } else {
        showKidAlert('Нет связи', 'Не получилось проверить код. Попробуй позже.');
      }
    } finally {
      setSubBusy(false);
    }
  };

  const handleResetMosaic = () => {
    showKidAlert(
      'Сбросить прогресс «Мозаики»?',
      'Уровень вернётся к 2×2, а собранные картинки забудутся. Звёзды и другие игры не изменятся.',
      [
        { text: 'Отмена', cancel: true },
        {
          text: 'Сбросить',
          onPress: async () => {
            await resetMosaicProgress();
            setMosaic(await loadMosaicProgress());
            showKidAlert('Готово', 'Прогресс мозаики сброшен');
          },
        },
      ],
    );
  };

  // ─── Экран с вопросом ──────────────────────────────────
  if (gate === 'question') {
    return (
      <ScreenBackground preset="parents">
        <SafeAreaView style={styles.safeArea}>
          <View style={[styles.topBar, { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH }]}>
            <BackButton />
            <ColoredWord text="Для родителей" style={[styles.topTitle, { fontSize: topTitleSize }]} withShadow />
            <MusicButton hideOnPhone />
          </View>

          {/* 2026-12-11 (QA-3): гейт без скролла - на низком ландшафтном
              экране и при открытой клавиатуре кнопка «Войти» уезжала за
              край. Центрирование сохранено в contentContainerStyle. */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.gateContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <KeyboardAvoidingView
              style={{ alignItems: 'center', width: '100%' }}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
            {!gateCompact && (
              <Text style={{ fontSize: gateEmojiSize, marginBottom: r.s(6) }}>🔒</Text>
            )}
            <Text style={[styles.gateTitle, { fontSize: gateTitleSize, marginBottom: r.s(4) }]}>
              Реши пример
            </Text>
            {!gateCompact && (
              <Text
                style={[styles.gateSubtitle, { fontSize: gateSubtitleSize, marginBottom: r.s(20) }]}
              >
                Только для взрослых
              </Text>
            )}

            <View
              style={[
                styles.questionBox,
                {
                  paddingHorizontal: questionBoxPaddingH,
                  paddingVertical: questionBoxPaddingV,
                  borderRadius: SIZES.radiusLg,
                  marginBottom: r.s(16),
                },
              ]}
            >
              <Text style={[styles.questionText, { fontSize: questionTextSize }]}>
                {question.a} × {question.b} = ?
              </Text>
            </View>

            <TextInput
              style={[
                styles.answerInput,
                {
                  width: answerInputW,
                  height: answerInputH,
                  fontSize: answerInputFont,
                  borderRadius: SIZES.radiusMd,
                  marginBottom: r.s(16),
                },
              ]}
              value={answer}
              onChangeText={setAnswer}
              keyboardType="number-pad"
              placeholder="?"
              placeholderTextColor={APP_THEME.textMuted}
              maxLength={3}
              autoFocus
              accessibilityLabel="Ответ на пример"
            />

            <TouchableOpacity
              style={[
                styles.submitButton,
                {
                  paddingHorizontal: submitBtnPaddingH,
                  paddingVertical: submitBtnPaddingV,
                  borderRadius: SIZES.radiusXl,
                },
              ]}
              onPress={checkAnswer}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Проверить ответ и войти"
            >
              <Text style={[styles.submitText, { fontSize: submitTextSize }]}>Войти</Text>
            </TouchableOpacity>
            </KeyboardAvoidingView>
          </ScrollView>
        </SafeAreaView>
      </ScreenBackground>
    );
  }

  // ─── Настройки ─────────────────────────────────────────
  if (!settings) return null;

  return (
    <ScreenBackground preset="parents">
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.topBar, { height: topBarH, paddingTop: topBarPadTop, paddingBottom: r.s(6), paddingHorizontal: paddingH }]}>
          <BackButton />
          <ColoredWord text="Настройки" style={[styles.topTitle, { fontSize: topTitleSize }]} withShadow />
          <MusicButton hideOnPhone />
        </View>

        <ScrollView
          // 2026-12-10 (QA-2): без flex:1 контейнер на native выше экрана -
          // низ списка (кнопки сброса) уезжал за вьюпорт; на вебе страницу
          // доскролливал сам body. Теперь ScrollView занимает остаток высоты.
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: paddingH, paddingBottom: r.s(30) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Диапазон букв */}
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: sectionTitleSize,
                marginTop: sectionMarginTop,
                marginBottom: r.s(2),
              },
            ]}
          >
            📚 Диапазон букв
          </Text>
          <Text
            style={[
              styles.sectionHint,
              { fontSize: sectionHintSize, marginBottom: sectionMarginBottom },
            ]}
          >
            Какие буквы показывать в игре «Найди букву»
          </Text>
          <View
            style={[styles.card, { padding: cardPadding, borderRadius: SIZES.radiusMd }]}
            accessibilityRole="radiogroup"
            accessibilityLabel="Диапазон букв"
          >
            {RANGE_OPTIONS.map((opt) => {
              const isSelected = settings.letterRange === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.radioRow,
                    {
                      paddingVertical: rowPaddingV,
                      paddingHorizontal: rowPaddingH,
                      borderRadius: SIZES.radiusSm,
                      marginBottom: r.s(2),
                    },
                    isSelected && styles.radioRowSelected,
                  ]}
                  onPress={() => updateSetting({ letterRange: opt.value })}
                  activeOpacity={0.8}
                  accessibilityRole="radio"
                  accessibilityLabel={`${opt.label}. ${opt.hint}`}
                  accessibilityState={{ checked: isSelected }}
                  aria-checked={isSelected}
                >
                  <View
                    style={[
                      styles.radio,
                      {
                        width: radioSize,
                        height: radioSize,
                        borderRadius: radioSize / 2,
                        borderWidth: radioBorder,
                        marginRight: rowGap,
                      },
                      isSelected && styles.radioSelected,
                    ]}
                  >
                    {isSelected && (
                      <View
                        style={{
                          width: radioInnerSize,
                          height: radioInnerSize,
                          borderRadius: radioInnerSize / 2,
                          backgroundColor: APP_THEME.accentGreen,
                        }}
                      />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.radioLabel,
                        {
                          fontSize: radioLabelSize,
                          color: isSelected ? APP_THEME.greenTextDark : APP_THEME.textPrimary,
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text
                      style={[styles.radioHint, { fontSize: radioHintSize, marginTop: r.s(1) }]}
                    >
                      {opt.hint}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Звук */}
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: sectionTitleSize,
                marginTop: sectionMarginTop,
                marginBottom: r.s(2),
              },
            ]}
          >
            🔊 Звук
          </Text>
          <View style={[styles.card, { padding: cardPadding, borderRadius: SIZES.radiusMd }]}>
            <View
              style={[
                styles.switchRow,
                {
                  paddingVertical: rowPaddingV,
                  paddingHorizontal: rowPaddingH,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchLabel, { fontSize: switchLabelSize }]}>
                  Включить озвучку
                </Text>
                <Text style={[styles.switchHint, { fontSize: switchHintSize, marginTop: r.s(1) }]}>
                  Голос читает буквы и слова
                </Text>
              </View>
              <Switch
                value={settings.soundEnabled}
                onValueChange={(v) => updateSetting({ soundEnabled: v })}
                trackColor={{ false: APP_THEME.borderWarm, true: APP_THEME.accentGreen }}
                thumbColor={APP_THEME.white}
                accessibilityRole="switch"
                accessibilityLabel="Звук"
              />
            </View>

            {/* Фоновая музыка - НЕ часть «озвучки»: глушится только сама,
                синхронно с кнопкой 🎵 в шапках экранов (MusicContext) */}
            <View
              style={[
                styles.switchRow,
                {
                  paddingVertical: rowPaddingV,
                  paddingHorizontal: rowPaddingH,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchLabel, { fontSize: switchLabelSize }]}>
                  Фоновая музыка
                </Text>
                <Text style={[styles.switchHint, { fontSize: switchHintSize, marginTop: r.s(1) }]}>
                  Мелодия играет во всех играх
                </Text>
              </View>
              <Switch
                value={music.enabled}
                onValueChange={music.setEnabled}
                trackColor={{ false: APP_THEME.borderWarm, true: APP_THEME.accentGreen }}
                thumbColor={APP_THEME.white}
                accessibilityRole="switch"
                accessibilityLabel="Музыка"
              />
            </View>
          </View>

          {/* Сложность слов: иконка альбома картинкой рядом с заголовком (P2) */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: sectionMarginTop, marginBottom: r.s(2) }}>
            {UI_ICONS_AVAILABLE.album ? (
              <Image
                source={UI_ICONS.album}
                style={{
                  width: r.s(18),
                  height: r.s(18),
                  borderRadius: 4,
                }}
                contentFit="contain"
                transition={200}
                priority="high"
              />
            ) : null}
            <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
              {UI_ICONS_AVAILABLE.album ? 'Сложность слов' : '📖 Сложность слов'}
            </Text>
          </View>
          <Text
            style={[
              styles.sectionHint,
              { fontSize: sectionHintSize, marginBottom: sectionMarginBottom },
            ]}
          >
            Какие слова раздавать в игре «Собери слово»
          </Text>
          <View style={[styles.card, { padding: cardPadding, borderRadius: SIZES.radiusMd }]}>
            {SYLLABLE_OPTIONS.map((opt) => {
              const isSelected = settings.syllableCounts.includes(opt.value);
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.radioRow,
                    {
                      paddingVertical: rowPaddingV,
                      paddingHorizontal: rowPaddingH,
                      borderRadius: SIZES.radiusSm,
                      marginBottom: r.s(2),
                    },
                    isSelected && styles.radioRowSelected,
                  ]}
                  onPress={() => toggleSyllable(opt.value)}
                  activeOpacity={0.8}
                  accessibilityRole="checkbox"
                  accessibilityLabel={SYLLABLE_A11Y[opt.value]}
                  accessibilityState={{ checked: isSelected }}
                  aria-checked={isSelected}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        width: radioSize,
                        height: radioSize,
                        borderRadius: r.s(6),
                        borderWidth: radioBorder,
                        marginRight: rowGap,
                      },
                      isSelected && styles.checkboxSelected,
                    ]}
                  >
                    {isSelected && (
                      <Text
                        style={{
                          fontSize: checkboxMarkSize,
                          // Контраст (2026-12-04): тёмная галочка на зелёном
                          color: APP_THEME.textDark,
                          fontWeight: 'bold',
                        }}
                      >
                        ✓
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.radioLabel,
                      {
                        fontSize: radioLabelSize,
                        color: isSelected ? APP_THEME.greenTextDark : APP_THEME.textPrimary,
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Мозаика */}
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: sectionTitleSize,
                marginTop: sectionMarginTop,
                marginBottom: r.s(2),
              },
            ]}
          >
            🧩 Мозаика
          </Text>
          <Text
            style={[
              styles.sectionHint,
              { fontSize: sectionHintSize, marginBottom: sectionMarginBottom },
            ]}
          >
            Собери картинку из кусочков · сетка {mosaic.level}×{mosaic.level}
          </Text>
          <View style={[styles.card, { padding: cardPadding, borderRadius: SIZES.radiusMd }]}>
            <View
              style={[
                styles.switchRow,
                {
                  paddingVertical: rowPaddingV,
                  paddingHorizontal: rowPaddingH,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchLabel, { fontSize: switchLabelSize }]}>
                  Всегда 2×2
                </Text>
                <Text style={[styles.switchHint, { fontSize: switchHintSize, marginTop: r.s(1) }]}>
                  Не увеличивать сетку с прогрессом
                </Text>
              </View>
              <Switch
                value={settings.mosaicAlways2x2}
                onValueChange={(v) => updateSetting({ mosaicAlways2x2: v })}
                trackColor={{ false: APP_THEME.borderWarm, true: APP_THEME.accentGreen }}
                thumbColor={APP_THEME.white}
                accessibilityLabel="Всегда 2×2"
                accessibilityState={{ checked: settings.mosaicAlways2x2 }}
                aria-checked={settings.mosaicAlways2x2}
              />
            </View>
            <View
              style={[
                styles.switchRow,
                {
                  paddingVertical: rowPaddingV,
                  paddingHorizontal: rowPaddingH,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchLabel, { fontSize: switchLabelSize }]}>
                  Показывать подложку
                </Text>
                <Text style={[styles.switchHint, { fontSize: switchHintSize, marginTop: r.s(1) }]}>
                  Бледная картинка-подсказка на холсте
                </Text>
              </View>
              <Switch
                value={settings.mosaicShowGhost}
                onValueChange={(v) => updateSetting({ mosaicShowGhost: v })}
                trackColor={{ false: APP_THEME.borderWarm, true: APP_THEME.accentGreen }}
                thumbColor={APP_THEME.white}
                accessibilityLabel="Показывать подложку"
                accessibilityState={{ checked: settings.mosaicShowGhost }}
                aria-checked={settings.mosaicShowGhost}
              />
            </View>
            <TouchableOpacity
              style={[styles.dangerButton, { paddingVertical: dangerPaddingV }]}
              onPress={handleResetMosaic}
              activeOpacity={0.8}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              accessibilityRole="button"
              accessibilityLabel="Сбросить прогресс мозаики"
            >
              <Text style={[styles.dangerButtonText, { fontSize: dangerTextSize }]}>
                🗑️ Сбросить прогресс мозаики
              </Text>
            </TouchableOpacity>
          </View>

          {/* Подписка «Буквоша+» - статус и ввод кода из письма (без ссылки на оплату).
              В VK-сборке подписки нет: блок и все упоминания скрыты (модерация VK). */}
          {!IS_VK_BUILD && (
            <>
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    fontSize: sectionTitleSize,
                    marginTop: sectionMarginTop,
                    marginBottom: r.s(2),
                  },
                ]}
              >
                💳 Подписка «Буквоша+»
              </Text>
              <View style={[styles.card, { padding: cardPadding, borderRadius: SIZES.radiusMd }]}>
                <View
                  style={[
                    styles.progressInfo,
                    {
                      paddingVertical: rowPaddingV,
                      paddingHorizontal: rowPaddingH,
                    },
                  ]}
                >
                  <Text style={[styles.progressLabel, { fontSize: progressLabelSize }]}>Статус:</Text>
                  <Text style={[styles.progressValue, { fontSize: progressValueSize }]}>
                    {subscriptionActive ? '✅ Активна' : 'Не активна'}
                  </Text>
                </View>
                <View style={{ paddingVertical: rowPaddingV, paddingHorizontal: rowPaddingH }}>
                  <TextInput
                    style={[
                      styles.subCodeInput,
                      {
                        fontSize: radioLabelSize,
                        borderRadius: SIZES.radiusMd,
                        marginBottom: rowGap,
                      },
                    ]}
                    value={subCode}
                    onChangeText={setSubCode}
                    placeholder="Код из письма"
                    placeholderTextColor={APP_THEME.textMuted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    accessibilityLabel="Код подписки из письма"
                  />
                  <TouchableOpacity
                    style={[
                      styles.submitButton,
                      {
                        borderRadius: SIZES.radiusMd,
                        paddingVertical: submitBtnPaddingV,
                        opacity: subBusy || !subCode.trim() ? 0.5 : 1,
                      },
                    ]}
                    onPress={handleRestoreSubscription}
                    disabled={subBusy || !subCode.trim()}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Активировать подписку по коду"
                    accessibilityState={{ disabled: subBusy || !subCode.trim() }}
                  >
                    <Text style={[styles.submitText, { fontSize: submitTextSize, textAlign: 'center' }]}>
                      {subBusy ? 'Проверяю…' : 'Активировать'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}

          {isDirectBukwoshaGameWeb() && (
            <>
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    fontSize: sectionTitleSize,
                    marginTop: sectionMarginTop,
                    marginBottom: r.s(2),
                  },
                ]}
              >
                ☁️ Сохранение между устройствами
              </Text>
              <Text
                style={[
                  styles.sectionHint,
                  { fontSize: sectionHintSize, marginBottom: sectionMarginBottom },
                ]}
              >
                Вход необязателен. Без него игра сохраняет прогресс на этом устройстве.
              </Text>
              <View style={[styles.card, { padding: cardPadding, borderRadius: SIZES.radiusMd }]}>
                {websiteAccount === null ? (
                  <Text style={[styles.sectionHint, { fontSize: sectionHintSize, padding: rowPaddingV }]}>
                    Проверяю состояние входа…
                  </Text>
                ) : !websiteAccount.reachable ? (
                  <Text style={[styles.sectionHint, { fontSize: sectionHintSize, padding: rowPaddingV }]}>
                    Сервер входа пока недоступен. Можно продолжать играть — локальный прогресс сохранён.
                  </Text>
                ) : websiteAccount.authenticated ? (
                  <>
                    <Text style={[styles.progressLabel, { fontSize: radioLabelSize, padding: rowPaddingV }]}>
                      Аккаунт Яндекса подключён. Игровое сохранение хранится на сервере «Буквоши».
                    </Text>
                    <TouchableOpacity
                      style={[styles.submitButton, { borderRadius: SIZES.radiusMd, paddingVertical: submitBtnPaddingV }]}
                      onPress={handleWebsiteLogout}
                      disabled={accountBusy}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Выйти из аккаунта Буквоши на этом устройстве"
                    >
                      <Text style={[styles.submitText, { fontSize: submitTextSize }]}>
                        {accountBusy ? 'Подожди…' : 'Выйти на этом устройстве'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.dangerButton, { marginTop: rowGap, paddingVertical: dangerPaddingV }]}
                      onPress={handleWebsiteAccountDelete}
                      disabled={accountBusy}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Удалить аккаунт и сохранение с сервера Буквоши"
                    >
                      <Text style={[styles.dangerButtonText, { fontSize: dangerTextSize }]}>
                        Удалить облачное сохранение
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <Text style={[styles.progressLabel, { fontSize: radioLabelSize, padding: rowPaddingV }]}>
                      Войди через Яндекс, чтобы продолжить с сохранённым прогрессом на другом устройстве.
                    </Text>
                    <TouchableOpacity
                      style={[styles.submitButton, { borderRadius: SIZES.radiusMd, paddingVertical: submitBtnPaddingV }]}
                      onPress={() => startYandexLogin('game')}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Войти через Яндекс и сохранить прогресс в облаке Буквоши"
                    >
                      <Text style={[styles.submitText, { fontSize: submitTextSize }]}>Войти через Яндекс</Text>
                    </TouchableOpacity>
                  </>
                )}

                {websiteConflict && (
                  <View style={{ marginTop: rowGap }}>
                    <Text style={[styles.progressLabel, { fontSize: radioLabelSize, padding: rowPaddingV }]}>
                      Нашлись два разных сохранения. Выбери, какое оставить: второе будет заменено.
                    </Text>
                    <TouchableOpacity
                      style={[styles.submitButton, { borderRadius: SIZES.radiusMd, paddingVertical: submitBtnPaddingV }]}
                      onPress={() => void chooseWebsiteSave('device')}
                      disabled={accountBusy}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Оставить сохранение этого устройства"
                    >
                      <Text style={[styles.submitText, { fontSize: submitTextSize }]}>Оставить сохранение устройства</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.submitButton, { borderRadius: SIZES.radiusMd, paddingVertical: submitBtnPaddingV, marginTop: rowGap }]}
                      onPress={() => void chooseWebsiteSave('cloud')}
                      disabled={accountBusy}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Загрузить сохранение из облака"
                    >
                      <Text style={[styles.submitText, { fontSize: submitTextSize }]}>Загрузить сохранение из облака</Text>
                    </TouchableOpacity>
                  </View>
                )}
                {accountMessage !== '' && (
                  <Text style={[styles.sectionHint, { fontSize: sectionHintSize, padding: rowPaddingV }]}>
                    {accountMessage}
                  </Text>
                )}
              </View>
            </>
          )}

          {/* Отчёт за неделю (2026-12-09): буквы, время, серия, «что повторить» */}
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: sectionTitleSize,
                marginTop: sectionMarginTop,
                marginBottom: r.s(2),
              },
            ]}
          >
            📊 Отчёт за неделю
          </Text>
          <Text
            style={[
              styles.sectionHint,
              { fontSize: sectionHintSize, marginBottom: sectionMarginBottom },
            ]}
          >
            Как ребёнок занимался за последние 7 дней
          </Text>
          <View style={[styles.card, { padding: cardPadding, borderRadius: SIZES.radiusMd }]}>
            <View
              style={[
                styles.progressInfo,
                { paddingVertical: rowPaddingV, paddingHorizontal: rowPaddingH },
              ]}
            >
              <Text style={[styles.progressLabel, { fontSize: progressLabelSize }]}>
                Минут занятий:
              </Text>
              <Text style={[styles.progressValue, { fontSize: progressValueSize }]}>
                ⏱ {report?.weekMin ?? 0}
              </Text>
            </View>
            <View
              style={[
                styles.progressInfo,
                { paddingVertical: rowPaddingV, paddingHorizontal: rowPaddingH },
              ]}
            >
              <Text style={[styles.progressLabel, { fontSize: progressLabelSize }]}>
                Серия дней:
              </Text>
              <Text style={[styles.progressValue, { fontSize: progressValueSize }]}>
                {report && report.streakDays > 0 ? `🔥 ${report.streakDays}` : '—'}
              </Text>
            </View>
            <View
              style={[
                styles.progressInfo,
                { paddingVertical: rowPaddingV, paddingHorizontal: rowPaddingH },
              ]}
            >
              <Text style={[styles.progressLabel, { fontSize: progressLabelSize }]}>
                Букв в играх:
              </Text>
              <Text style={[styles.progressValue, { fontSize: progressValueSize }]}>
                {reportPlayed.length} из {reportAlphabet.length}
              </Text>
            </View>
            <View
              style={[
                styles.progressInfo,
                { paddingVertical: rowPaddingV, paddingHorizontal: rowPaddingH },
              ]}
            >
              <Text style={[styles.progressLabel, { fontSize: progressLabelSize }]}>
                Путаются:
              </Text>
              <Text style={[styles.progressValue, { fontSize: progressValueSize }]}>
                {reportConfused.length > 0
                  ? reportConfused.map((c) => c.letter).join(', ')
                  : 'Не замечено 👍'}
              </Text>
            </View>
            {reportConfused.length > 0 && (
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  {
                    borderRadius: SIZES.radiusMd,
                    paddingVertical: submitBtnPaddingV,
                    marginTop: rowGap,
                  },
                ]}
                onPress={() => {
                  playSfx('click');
                  // Однобуквенный «Найди букву»: после верного раунда -
                  // возврат сюда (паттерн тренажёра ?trainer=1&letter=)
                  router.push({
                    pathname: '/game',
                    params: { trainer: '1', letter: reportConfused[0].letter },
                  });
                }}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`Потренировать букву ${reportConfused[0].letter}`}
              >
                <Text style={[styles.submitText, { fontSize: submitTextSize }]}>
                  🎯 Потренировать букву {reportConfused[0].letter}
                </Text>
              </TouchableOpacity>
            )}
            {(!report || reportPlayed.length === 0) && (
              <Text
                style={[styles.sectionHint, { fontSize: sectionHintSize, marginTop: r.s(8) }]}
              >
                Отчёт появится после первых игр: буквы, время и серия дней считаются сами.
              </Text>
            )}
          </View>

          {/* Прогресс */}
          <Text
            style={[
              styles.sectionTitle,
              {
                fontSize: sectionTitleSize,
                marginTop: sectionMarginTop,
                marginBottom: r.s(2),
              },
            ]}
          >
            🎯 Прогресс
          </Text>
          <View style={[styles.card, { padding: cardPadding, borderRadius: SIZES.radiusMd }]}>
            <View
              style={[
                styles.progressInfo,
                {
                  paddingVertical: rowPaddingV,
                  paddingHorizontal: rowPaddingH,
                },
              ]}
            >
              <Text style={[styles.progressLabel, { fontSize: progressLabelSize }]}>
                Собрано звёзд:
              </Text>
              <Text style={[styles.progressValue, { fontSize: progressValueSize }]}>
                ⭐ {stars}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.dangerButton, { paddingVertical: dangerPaddingV }]}
              onPress={handleResetProgress}
              activeOpacity={0.8}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              accessibilityRole="button"
              accessibilityLabel="Сбросить весь прогресс"
            >
              <Text style={[styles.dangerButtonText, { fontSize: dangerTextSize }]}>
                🗑️ Сбросить весь прогресс
              </Text>
            </TouchableOpacity>
          </View>

          {/* Подвал */}
          <Text style={[styles.aboutText, { fontSize: aboutTextSize, marginTop: r.s(24) }]}>
            Буквоша · v1.0{'\n'}
            От буквы к слову - играя!
          </Text>
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },
  topTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },

  // Gate
  gateContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  gateTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  gateSubtitle: {
    color: APP_THEME.textSecondary,
  },
  questionBox: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 3,
    borderColor: APP_THEME.accentBlue,
    ...SIZES.shadowMd,
  },
  questionText: {
    fontWeight: 'bold',
    color: APP_THEME.accentBlueDark,
  },
  answerInput: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 3,
    borderColor: APP_THEME.borderWarm,
  },
  submitButton: {
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },
  submitText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },

  // Настройки
  scrollContent: {},
  sectionTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  sectionHint: {
    color: APP_THEME.textSecondary,
  },
  card: {
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },

  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioRowSelected: {
    backgroundColor: APP_THEME.successBg,
  },
  radio: {
    borderColor: APP_THEME.textMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioSelected: {
    borderColor: APP_THEME.accentGreen,
  },
  radioLabel: {
    fontWeight: '600',
  },
  radioHint: {
    color: APP_THEME.textSecondary,
  },

  checkbox: {
    borderColor: APP_THEME.textMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: APP_THEME.accentGreen,
    borderColor: APP_THEME.accentGreen,
  },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  switchLabel: {
    fontWeight: '600',
    color: APP_THEME.textPrimary,
  },
  switchHint: {
    color: APP_THEME.textSecondary,
  },

  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: APP_THEME.surfaceMuted,
  },
  progressLabel: {
    color: APP_THEME.textPrimary,
  },
  progressValue: {
    fontWeight: 'bold',
    color: APP_THEME.goldTextDark,
  },

  subCodeInput: {
    fontWeight: '600',
    color: APP_THEME.textPrimary,
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    paddingHorizontal: 12,
    minHeight: 48,
  },

  dangerButton: {
    alignItems: 'center',
  },
  dangerButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.redTextDark,
  },

  aboutText: {
    color: APP_THEME.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
});
