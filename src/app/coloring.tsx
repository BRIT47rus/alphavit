/**
 * «Раскраски» - альбом выбора: сетка карточек «буква + контурная картинка».
 *
 * Данные - src/data/coloringData.ts: буквы с готовым .webp в assets/paints/
 * доступны (isAvailable: true), остальные показаны заглушками «Скоро 🔒».
 * Тап по доступной карточке - переход на холст /coloring-canvas?id=<id>.
 *
 * Веб-альбом с локальными миниатюрами рисует PaintGallery.
 * При входе звучит запись названия через playVoiceSequence:
 * гейт «первый тап уже был» встроен, prefetch-монтирование из меню молчит
 * (правило 16 Web/Яндекс).
 */
import React, { useCallback, useMemo, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import ScreenBackground from '../components/ScreenBackground';
import MascotPeek from '../components/mascot/MascotPeek';
import BackButton from '../components/BackButton';
import MusicButton from '../components/MusicButton';
import ColoredWord from '../components/ColoredWord';
import SideAdBanners from '../components/ads/SideAdBanners';
import { COLORING_PAGES, type ColoringPage } from '../data/coloringData';
import { useResponsive } from '../utils/responsive';
import { APP_THEME } from '../utils/theme';
import { SIZES, SCREEN_STYLES } from '../utils/sharedStyles';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { playVoiceSequence, cancelVoiceSequence } from '../utils/voiceSequence';
import { useTimers } from '../hooks/useTimers';
import { RSY_SIDE_ID } from '../utils/rsyConfig';
import { PaintGallery } from '../components/coloring/PaintGallery.web';

/** Карточка доступна: файл есть, предмет назван (у заглушек title пустой). */
function isPageReady(page: ColoringPage): boolean {
  return page.isAvailable && page.image != null && page.title.length > 0;
}

export default function ColoringListScreen() {
  const router = useRouter();
  const r = useResponsive();
  const { schedule, clearAll } = useTimers();

  // Вход в раздел: озвучка названия записью («Раскраски», raskraski.mp3).
  // TTS-фразы нет — владелец 2026-11-27: вместо «Выбери картинку…» звучит
  // название. Гейт «первый тап уже был» встроен в playVoiceSequence —
  // prefetch-монтирование из меню молчит (правило 16 Web/Яндекс).
  /** Экран в фокусе? (RuStore-волна 2): альбом остаётся смонтированным под
   *  push (холст раскраски - поверх списка) - фон под стеком на паузе. */
  const [screenFocused, setScreenFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setScreenFocused(true);
      return () => setScreenFocused(false);
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      schedule(() => {
        playVoiceSequence([{ kind: 'action', key: 'raskraski' }]);
      }, 500);
      return () => {
        clearAll();
        cancelVoiceSequence();
      };
    }, [clearAll, schedule]),
  );

  const handlePress = useCallback(
    (page: ColoringPage) => {
      playSfx('click');
      router.push({ pathname: '/coloring-canvas', params: { id: page.id } });
    },
    [router],
  );

  // ─── Сетка: 2 колонки на телефоне, 3-4 на планшете/вебе ──
  const columns = r.gridColumns(2);
  const gap = r.s(12);
  const paddingH = r.padding;
  const availW = Math.min(r.width, r.contentMaxWidth) - paddingH * 2;
  const cardW = Math.floor((availW - gap * (columns - 1)) / columns);
  // Фактическая ширина ряда карточек - от неё считается место под боковые баннеры
  const rowW = columns * cardW + (columns - 1) * gap;
  // Внутренности карточки: крупная буква + превью + подпись
  const letterSize = r.s(cardW >= 150 ? 34 : 30);
  const previewH = Math.round(cardW * 0.62);
  const titleSize = r.s(cardW >= 150 ? 16 : 14);

  const rows = useMemo(() => {
    const out: ColoringPage[][] = [];
    for (let i = 0; i < COLORING_PAGES.length; i += columns) {
      out.push(COLORING_PAGES.slice(i, i + columns));
    }
    return out;
  }, [columns]);

  if (Platform.OS === 'web') {
    return (
      <div style={{ display:'flex', flex:1, flexDirection:'column', minHeight:0, overflow:'clip' }}>
        <ScreenBackground preset="coloring" style={{ overflow:'visible' }} paused={!screenFocused} decorActive={screenFocused}>
          <SafeAreaView style={styles.safeArea}>
            <PaintGallery width={r.width} height={r.height} focused={screenFocused} onSelect={handlePress}/>
          </SafeAreaView>
        </ScreenBackground>
      </div>
    );
  }
  return (
    <ScreenBackground preset="coloring" paused={!screenFocused} decorActive={screenFocused}>
      <SafeAreaView style={styles.safeArea}>
        {/* Шапка: назад + название + музыка (стандарт topBar) */}
        <View
          style={[styles.topBar, { paddingHorizontal: paddingH, paddingVertical: r.s(6) }]}
        >
          <BackButton />
          <View style={styles.titleWrap}>
            <ColoredWord text="Раскраски" style={[styles.title, { fontSize: r.s(22), marginLeft: r.s(10) }]} withShadow />
          </View>
          <View style={styles.topSpacer} />
          <MusicButton hideOnPhone />
        </View>

        <ScrollView
          // 2026-12-11 (QA-3, аудит): без flex:1 контейнер выше экрана на
          // native - низ сетки раскрасок недоступен (на вебе доскролливал body).
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.grid,
            { paddingHorizontal: paddingH, paddingBottom: r.s(24), rowGap: gap },
          ]}
        >
          {rows.map((row, rowIdx) => (
            <View key={`row-${rowIdx}`} style={[styles.row, { gap }]}>
              {row.map((page) => {
                const ready = isPageReady(page);
                return (
                  <TouchableOpacity
                    key={page.id}
                    activeOpacity={0.8}
                    disabled={!ready}
                    onPress={() => handlePress(page)}
                    style={[
                      styles.card,
                      {
                        width: cardW,
                        borderRadius: r.s(20),
                        opacity: ready ? 1 : 0.6,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={
                      ready
                        ? `Раскраска: буква ${page.letter}, ${page.title}`
                        : `Буква ${page.letter} - скоро`
                    }
                    accessibilityState={ready ? undefined : { disabled: true }}
                  >
                    <Text
                      style={[
                        styles.letter,
                        { fontSize: letterSize, lineHeight: letterSize * 1.15 },
                      ]}
                    >
                      {page.letter}
                    </Text>
                    <View
                      style={[styles.preview, { height: previewH, borderRadius: r.s(12) }]}
                    >
                      {ready && page.image != null ? (
                        <Image
                          source={page.image}
                          style={StyleSheet.absoluteFill}
                          contentFit="contain"
                          transition={150}
                        />
                      ) : null}
                      {!ready && (
                        <View style={styles.soonPill}>
                          <Text style={[styles.soonText, { fontSize: r.s(13) }]}>
                            🔒 Скоро
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text
                      numberOfLines={1}
                      style={[styles.cardTitle, { fontSize: titleSize, minHeight: Math.round(titleSize * 1.25) }]}
                    >
                      {ready ? page.title : ' '}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </ScrollView>

        {/* Баннеры РСЯ по бокам: только когда окно шире ряда карточек
            на ширину баннера + зазор; контент при этом не сдвигается */}
        <SideAdBanners side="left" contentWidth={rowW} blockId={RSY_SIDE_ID} />
        <SideAdBanners side="right" contentWidth={rowW} blockId={RSY_SIDE_ID} />
      </SafeAreaView>
      <MascotPeek
        source={require('../../assets/images/mascot-game/cat-peek-top-paint-e2.webp')}
        side="bottom"
        ratio={127 / 180}
        place={{ bottom: 0, left: '20%' }}
        auto={{ delayMs: 9000, everyMs: 35000, showMs: 3000 }}
      />
      <MascotPeek
        source={require('../../assets/images/mascot-game/cat-peek-right-book-9.webp')}
        side="right"
        ratio={152 / 180}
        place={{ right: 0, top: '45%' }}
        auto={{ delayMs: 20000, everyMs: 45000, showMs: 3000 }}
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: {
    ...SCREEN_STYLES.topBar,
    zIndex: 10,
  },
  titleWrap: { justifyContent: 'center', pointerEvents: 'none' },
  title: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  topSpacer: { flex: 1 },
  grid: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
  },
  card: {
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    paddingTop: SIZES.paddingSm,
    paddingBottom: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingSm,
    ...SIZES.shadowMd,
  },
  letter: {
    fontWeight: 'bold',
    color: APP_THEME.accentViolet,
  },
  preview: {
    alignSelf: 'stretch',
    backgroundColor: APP_THEME.surface,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  soonPill: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
  },
  soonText: {
    fontWeight: 'bold',
    color: APP_THEME.textSecondary,
  },
  cardTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginTop: SIZES.paddingXs,
  },
});
