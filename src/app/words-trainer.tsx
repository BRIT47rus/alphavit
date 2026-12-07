import React from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import ScreenBackground from '../components/ScreenBackground';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../utils/sharedStyles';
import { playSfx } from '../utils/sounds';
import { TRAINER_ROUNDS } from '../utils/wordsTrainer';

/** Режим на выбор при входе в игру: ведёт на игру или на «Мой список». */
const MODES: {
  key: string;
  emoji: string;
  title: string;
  hint: string;
  color: string;
  route: string;
}[] = [
  {
    key: 'en',
    emoji: '🔤',
    title: 'Английский',
    hint: 'Слушаем по-русски, ищем английское слово',
    color: APP_THEME.accentBlue,
    route: '/words-play?mode=en',
  },
  {
    key: 'ru',
    emoji: '🗣️',
    title: 'Русский',
    hint: 'Слушаем по-английски, ищем русское слово',
    color: APP_THEME.accentPurple,
    route: '/words-play?mode=ru',
  },
  {
    key: 'custom',
    emoji: '⭐',
    title: 'Мой список',
    hint: 'Сам выбираю слова, которые хочу выучить',
    color: APP_THEME.accentOrange,
    route: '/words-custom',
  },
];

export default function WordsTrainerScreen() {
  const r = useResponsive();
  const router = useRouter();

  const isPhone = r.isSmall || r.isMobilePhone;
  const topBarPadTop = r.s(isPhone ? 6 : 10);
  const topBarH = topBarPadTop + r.s(r.isSmall ? 44 : 52) + r.s(6);
  const titleSize = r.s(isPhone ? 20 : 26);
  const emojiSize = r.s(isPhone ? 30 : 40);
  const cardTitleSize = r.s(isPhone ? 20 : 26);
  const cardHintSize = r.s(isPhone ? 13 : 16);

  const openMode = (route: string) => {
    playSfx('click');
    router.push(route as Href);
  };

  return (
    <ScreenBackground preset="menu">
      <SafeAreaView style={styles.safeArea}>
        <View
          style={[
            styles.topBar,
            { height: topBarH, paddingTop: topBarPadTop, paddingHorizontal: r.padding },
          ]}
        >
          <View style={styles.topZone}>
            <BackButton />
          </View>
          <View style={styles.topZoneCenter}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              accessibilityRole="header"
              style={[styles.title, { fontSize: titleSize }, textShadowStyle(0, 1, 3, APP_THEME.overlayDeep)]}
            >
              Слова с картинками
            </Text>
          </View>
          <View style={styles.topZoneRight}>
            <MusicButton hideOnPhone />
          </View>
        </View>

        <View style={[styles.body, { paddingHorizontal: r.padding, paddingBottom: r.s(12) }]}>
          <Text
            style={[styles.prompt, { fontSize: r.s(isPhone ? 15 : 18) }]}
            accessibilityRole="text"
          >
            Выбери режим · {TRAINER_ROUNDS} раундов
          </Text>
          {MODES.map((m) => (
            <TouchableOpacity
              key={m.key}
              onPress={() => openMode(m.route)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`${m.title}. ${m.hint}`}
              style={[
                styles.modeCard,
                {
                  backgroundColor: m.color,
                  borderRadius: r.s(isPhone ? 18 : 22),
                  paddingHorizontal: r.s(16),
                  paddingVertical: r.s(isPhone ? 10 : 14),
                  marginBottom: r.s(10),
                },
              ]}
            >
              <Text style={{ fontSize: emojiSize, marginRight: r.s(12) }}>{m.emoji}</Text>
              <View style={styles.modeText}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.modeTitle, { fontSize: cardTitleSize }]}
                >
                  {m.title}
                </Text>
                <Text style={[styles.modeHint, { fontSize: cardHintSize }]}>{m.hint}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { ...SCREEN_STYLES.topBar, flexDirection: 'row', alignItems: 'center' },
  topZone: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  topZoneCenter: { flex: 2, alignItems: 'center', justifyContent: 'center' },
  topZoneRight: { flex: 1, alignItems: 'flex-end' },
  title: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
    textAlign: 'center',
  },
  body: {
    flex: 1,
    justifyContent: 'center',
  },
  prompt: {
    fontWeight: '600',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
    marginBottom: SIZES.paddingSm,
  },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  modeText: { flex: 1 },
  modeTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  modeHint: {
    color: APP_THEME.textOnAccent,
    marginTop: 2,
  },
});
