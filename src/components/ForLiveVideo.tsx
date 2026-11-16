// ─────────────────────────────────────────────────────────
// «Живая награда»: видео-петля вместо картинки на карточке победы
// (решение владельца 2026-11-12: видео заменяет ТОЛЬКО Image,
// текст слова остаётся Text-ом; autoplay + loop + muted).
// VideoWithPoster сознательно не используется — тот обслуживает
// постеры букв/событий (другой контекст: чёрный кадр до загрузки),
// здесь видео сразу живая петля.
// Очистка: useVideoPlayer сам релизит плеер при unmount и смене
// источника (useReleasingSharedObject внутри expo-video), поэтому
// ручной player.remove() не нужен и не вызывается.
// ─────────────────────────────────────────────────────────
import { type ReactNode, useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useVideoPlayer, VideoView, type VideoContentFit } from 'expo-video';
import { getForLiveVideo } from '../utils/forLiveVideos';

/**
 * Если для слова есть forLive-видео — рендерит бесконечную петлю
 * (autoplay, loop, muted) ровно в размерах старой Image.
 * Иначе — fallback (старая Image).
 *
 * `style`/`contentFit` — копия стиля старого Image (borderRadius,
 * resizeMode-эквивалент), чтобы карточка не сдвинулась ни на пиксель.
 */
export default function ForLiveVideo({
  word,
  width,
  height,
  style,
  contentFit = 'contain',
  fallback,
  accessibilityLabel,
  reduceMotion = false,
}: {
  word: string;
  width: number;
  height: number;
  style?: StyleProp<ViewStyle>;
  contentFit?: VideoContentFit;
  fallback: ReactNode;
  accessibilityLabel?: string;
  /** «Уменьшить движение» — видео не запускаем, показываем только постер-фолбэк
   * (волна build-word v2, 2026-11-16; дефолт false — существующие экраны без изменений). */
  reduceMotion?: boolean;
}) {
  const source = getForLiveVideo(word);
  if (!source || reduceMotion) return <>{fallback}</>;
  return (
    <ForLiveVideoPlayer
      source={source}
      style={[style, { width, height }]}
      contentFit={contentFit}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

function ForLiveVideoPlayer({
  source,
  style,
  contentFit,
  accessibilityLabel,
}: {
  source: number;
  style: StyleProp<ViewStyle>;
  contentFit: VideoContentFit;
  accessibilityLabel?: string;
}) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
  });

  // play() в 100 мс-эффекте — паттерн welcome/реакций (match3/game): на web
  // play() из setup, до готовности <video>, теряется. Стартуем после монтажа.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        player.play();
      } catch {}
    }, 100);
    return () => clearTimeout(t);
  }, [player]);

  return (
    <View style={style} pointerEvents="none" accessibilityLabel={accessibilityLabel}>
      <VideoView
        player={player}
        style={style}
        contentFit={contentFit}
        nativeControls={false}
      />
    </View>
  );
}
