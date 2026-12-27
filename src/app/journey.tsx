import { petJourney } from '../utils/petRewards';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import React, { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Animated, Easing } from 'react-native';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { DEEP_LETTER_COLORS, LETTER_COLORS } from '../utils/studyColors';
import { playSfx } from '../utils/sounds';
import { fullAlphabetFor } from '../data/gameLetters';
import { getLang } from '../i18n/language';
import Confetti from '../components/study/Confetti';
import { useReduceMotion } from '../utils/motion';
import {
  journeySummary,
  journeyTasksFor,
  loadJourneyState,
  type JourneySummary,
  type JourneyTask,
} from '../utils/journey';

/**
 * «Путь Буквоши» (2026-12-09) - карта кампании «33 буквы - 33 остановки».
 * Каждая остановка = буква + 3 задания в СУЩЕСТВУЮЩИХ играх
 * (узнаём «Найди букву» → находим в потоке «Шарики» → изображаем
 * «Нарисуй/Разбуди букву»). Тап по заданию открывает игру с меткой
 * journey=1: после победы игра закрывает задание (+3⭐ за закрытую
 * букву) и возвращается сюда (useFocusEffect перечитывает карту).
 *
 * Карта молчит (задания озвучивают сами игры); тапы - click.
 * Не геймплей (как меню/альбомы) - в GAMEPLAY_ROUTES не входит.
 * «Уменьшить движение»: пульс следующего задания статичен, конфетти нет.
 */

const PULSE_CYCLE_MS = 1200;

export default function JourneyScreen() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const router = useRouter();
  const [summary, setSummary] = useState<JourneySummary | null>(null);
  const [tasksState, setTasksState] = useState<Record<string, string[]>>({});
  const [diplomaShown, setDiplomaShown] = useState(false);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const pulse = useRef(new Animated.Value(0)).current;

  const alphabet = fullAlphabetFor(getLang());
  const isPhone = r.isSmall || r.isMobilePhone;

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const state = await loadJourneyState();
        setTasksState(state.tasks);
        const current = journeySummary(state);
        setSummary(current);
        petJourney(current.lettersDone);
      })();
      // Пульс «следующего задания» - один цикл на экран (Animated, web+android)
      if (!reduceMotion) {
        const loop = Animated.loop(
          Animated.timing(pulse, {
            toValue: 1,
            duration: PULSE_CYCLE_MS,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        );
        loop.start();
        return () => {
          loop.stop();
          pulse.setValue(0);
        };
      }
      return undefined;
    }, [reduceMotion, pulse]),
  );

  // Диплом: конфетти один раз за фокус, когда путь завершён
  useFocusEffect(
    useCallback(() => {
      if (summary && summary.lettersDone >= summary.totalLetters && !diplomaShown) {
        setDiplomaShown(true);
        if (!reduceMotion) setConfettiTrigger((c) => c + 1);
      }
    }, [summary, diplomaShown, reduceMotion]),
  );

  const pulseScale = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.06, 1] });

  // ─── Размеры ────────────────────────────────────────────
  const topBarH = r.s(isPhone ? 6 : 10) + r.s(r.isSmall ? 44 : 52) + r.s(6);
  const titleSize = r.s(isPhone ? 18 : r.isTablet ? 26 : 22);
  const sectionSize = r.s(isPhone ? 13 : 16);
  const hintSize = Math.max(10, r.s(isPhone ? 11 : 13));
  const letterBox = r.s(isPhone ? 48 : r.isTablet ? 64 : 56);
  const letterFont = r.s(isPhone ? 26 : r.isTablet ? 34 : 30);
  const chipH = r.s(isPhone ? 40 : 46);
  const chipFont = r.s(isPhone ? 12 : 14);
  const chipEmoji = r.s(isPhone ? 16 : 18);

  return (
    <ScreenBackground preset="parents">
      <SafeAreaView style={styles.safeArea}>
        <View
          style={[
            styles.topBar,
            { height: topBarH, paddingTop: r.s(6), paddingBottom: r.s(6), paddingHorizontal: r.padding },
          ]}
        >
          <BackButton />
          <Text style={[styles.topTitle, { fontSize: titleSize }]}>🗺️ Путь Буквоши</Text>
          <MusicButton hideOnPhone />
        </View>

        <ScrollView
          // 2026-12-11 (QA-3, аудит): без flex:1 все 33 остановки пути
          // уезжают за вьюпорт на native без скролла.
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: r.padding, paddingBottom: r.s(30) }}
          showsVerticalScrollIndicator={false}
        >
          {/* Прогресс пути */}
          <View
            style={[
              styles.progressCard,
              { borderRadius: SIZES.radiusLg, padding: r.s(12), marginTop: r.s(4) },
            ]}
          >
            <Text style={[styles.progressText, { fontSize: sectionSize }]}>
              Пройдено {summary?.lettersDone ?? 0} из {summary?.totalLetters ?? alphabet.length}
            </Text>
            <Text style={[styles.progressHint, { fontSize: hintSize, marginTop: r.s(2) }]}>
              Три задания на каждую букву · награда за остановку +3⭐
            </Text>
            <View
              style={[
                styles.progressTrack,
                { height: r.s(10), borderRadius: SIZES.radiusRound, marginTop: r.s(8) },
              ]}
            >
              <View
                style={{
                  width: `${Math.round(
                    ((summary?.lettersDone ?? 0) / Math.max(1, summary?.totalLetters ?? 33)) * 100,
                  )}%`,
                  height: '100%',
                  borderRadius: SIZES.radiusRound,
                  backgroundColor: APP_THEME.accentGreen,
                }}
              />
            </View>
          </View>

          {/* Диплом: путь пройден целиком */}
          {summary && summary.lettersDone >= summary.totalLetters && (
            <View
              style={[
                styles.diplomaCard,
                { borderRadius: SIZES.radiusXl, padding: r.s(16), marginTop: r.s(10) },
              ]}
            >
              <Text style={{ fontSize: r.s(40) }}>🎓</Text>
              <Text style={[styles.diplomaTitle, { fontSize: titleSize, marginTop: r.s(4) }]}>
                Путь пройден!
              </Text>
              <Text style={[styles.diplomaText, { fontSize: hintSize, marginTop: r.s(2) }]}>
                Все {summary.totalLetters} букв - три задания на каждую. У маскота новый скин
                «{summary.skin.title}» {summary.skin.emoji}
              </Text>
            </View>
          )}

          {/* Остановки */}
          {alphabet.map((letter, index) => {
            const tasks = journeyTasksFor(letter);
            const done = tasksState[letter] ?? [];
            const letterDone = tasks.every((t) => done.includes(t.id));
            // Пульсирует ПЕРВОЕ несделанное задание СЛЕДУЮЩЕЙ незакрытой буквы
            const isNextLetter = summary?.nextLetter === letter;
            const nextTaskIndex = tasks.findIndex((t) => !done.includes(t.id));
            return (
              <View
                key={letter}
                style={[
                  styles.station,
                  {
                    borderRadius: SIZES.radiusLg,
                    padding: r.s(isPhone ? 8 : 12),
                    marginTop: index === 0 ? r.s(10) : r.s(8),
                    borderLeftWidth: 6,
                    borderLeftColor: letterDone
                      ? APP_THEME.accentGreen
                      : LETTER_COLORS[letter] ?? APP_THEME.accentBlue,
                    backgroundColor: APP_THEME.surface,
                    ...SIZES.shadowSm,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View
                    style={{
                      width: letterBox,
                      height: letterBox,
                      borderRadius: SIZES.radiusMd,
                      backgroundColor: letterDone
                        ? APP_THEME.accentGreen
                        : LETTER_COLORS[letter] ?? APP_THEME.accentBlue,
                      alignItems: 'center',
                      justifyContent: 'center',
                      ...SIZES.shadowSm,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: letterFont,
                        fontWeight: 'bold',
                        color: letterDone ? APP_THEME.textOnAccent : DEEP_LETTER_COLORS[letter],
                      }}
                    >
                      {letter}
                    </Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: r.s(10) }}>
                    <Text style={[styles.stationTitle, { fontSize: sectionSize }]}>
                      {letterDone ? `✅ Остановка ${index + 1}` : `Остановка ${index + 1}`}
                    </Text>
                    <Text style={[styles.stationHint, { fontSize: hintSize, marginTop: r.s(1) }]}>
                      {letterDone ? 'Буква закрыта (+3⭐)' : 'Три задания про букву'}
                    </Text>
                  </View>
                </View>
                {/* Три задания - тап открывает игру с меткой journey */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: r.s(6), marginTop: r.s(8) }}>
                  {tasks.map((task: JourneyTask, taskIndex) => {
                    const isDone = done.includes(task.id);
                    const isNext = isNextLetter && taskIndex === nextTaskIndex && !letterDone;
                    return (
                      <TouchableOpacity
                        key={task.id}
                        style={[
                          styles.chip,
                          {
                            minHeight: chipH,
                            borderRadius: SIZES.radiusMd,
                            paddingHorizontal: r.s(10),
                            backgroundColor: isDone
                              ? APP_THEME.accentGreen
                              : APP_THEME.surfaceMuted,
                            borderWidth: isNext ? 2 : 0,
                            borderColor: isNext ? APP_THEME.accentGold : 'transparent',
                          },
                          isNext &&
                            !reduceMotion && {
                              transform: [{ scale: pulseScale }],
                            },
                        ]}
                        onPress={() => {
                          playSfx('click');
                          // Параметры собирает journeyTasksFor(): игры
                          // валидируют букву и закрывают задание после победы
                          router.push(task.route(letter) as never);
                        }}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel={
                          isDone ? `${task.title(letter)} - выполнено` : task.title(letter)
                        }
                      >
                        <Text style={{ fontSize: chipEmoji }}>{isDone ? '✓' : task.emoji}</Text>
                        <Text
                          style={{
                            fontSize: chipFont,
                            fontWeight: '600',
                            color: isDone ? APP_THEME.textOnAccent : APP_THEME.textPrimary,
                            marginLeft: r.s(6),
                          }}
                        >
                          {task.title(letter)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          })}

          {/* Хвост карты */}
          <Text style={[styles.tailText, { fontSize: hintSize, marginTop: r.s(14) }]}>
            {summary && summary.lettersDone >= summary.totalLetters
              ? 'Буквоша гордится тобой! 🎉'
              : 'Пройди остановку целиком - и маскот получит новый скин'}
          </Text>
        </ScrollView>

        {/* Конфетти диплома (reduceMotion - нет) */}
        <Confetti trigger={confettiTrigger} reduceMotion={reduceMotion} />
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

  progressCard: {
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowMd,
  },
  progressText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  progressHint: {
    color: APP_THEME.textSecondary,
  },
  progressTrack: {
    backgroundColor: APP_THEME.surfaceMuted,
    overflow: 'hidden',
  },

  diplomaCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.successBg,
    ...SIZES.shadowLg,
  },
  diplomaTitle: {
    fontWeight: 'bold',
    color: APP_THEME.greenTextDark,
  },
  diplomaText: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
  },

  station: {},
  stationTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  stationHint: {
    color: APP_THEME.textSecondary,
  },

  chip: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  tailText: {
    color: APP_THEME.textMuted,
    textAlign: 'center',
  },
});
