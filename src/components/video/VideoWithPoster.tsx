import { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { VideoView, type VideoPlayerStatus, type VideoPlayer } from 'expo-video';
import { Image, type ImageProps } from 'expo-image';
import { APP_THEME } from '../../utils/theme';
import { reportError } from '../../utils/errors';

/**
 * VideoView с постером (Task «Долгая загрузка медиа», 2026-11-06).
 *
 * expo-video ~57.0.5 постер не поддерживает (проверено по типам пакета:
 * usePoster/posterSource отсутствуют) — по ТЗ используется запасной вариант:
 * статичный expo-image ПОВЕРХ VideoView до status === 'readyToPlay'.
 * Постер сразу виден (первый кадр mp4, 9–30 КБ webp) — чёрного прямоугольника
 * и «дыры» нет ни на web, ни на native.
 *
 * При status === 'error' постер остаётся (видео не появляется),
 * ошибка уходит в reportError. Подписка — player.addListener('statusChange'),
 * снимается при размонтировании/смене плеера.
 *
 * Геометрия: style (размер/радиус/позиция) идёт на внешний контейнер И на
 * VideoView (радиус/размер — как у прежнего голого VideoView на месте);
 * постер — absoluteFill той же геометрии.
 */

type Props = {
  player: VideoPlayer | null | undefined;
  poster?: number;
  /** прокидывается на VideoView (fit самого видео) */
  contentFit?: 'contain' | 'cover';
  /** fit постера (по умолчанию совпадает с contentFit) */
  posterContentFit?: 'contain' | 'cover';
  style?: StyleProp<ViewStyle>;
  /** a11y-текст постера — на web это alt/aria-label «пустого» места */
  accessibilityLabel?: string;
};

export default function VideoWithPoster({
  player,
  poster,
  contentFit = 'cover',
  posterContentFit,
  style,
  accessibilityLabel,
}: Props) {
  const [status, setStatus] = useState<VideoPlayerStatus>(player?.status ?? 'idle');
  // Синк на смену плеера (useVideoPlayer пересоздаёт плеер при смене источника):
  // документированный паттерн «adjust state during render» — без setState
  // в теле эффекта. Статус текущего плеера мог измениться до подписки.
  const [prevPlayer, setPrevPlayer] = useState(player);
  if (prevPlayer !== player) {
    setPrevPlayer(player);
    setStatus(player?.status ?? 'idle');
  }

  useEffect(() => {
    if (!player) return undefined;
    const sub = player.addListener('statusChange', ({ status: next, error }) => {
      setStatus(next);
      if (next === 'error') {
        reportError({
          message: 'Видео не загрузилось (player error)',
          severity: 'warning',
          context: { context: 'video', error: error?.message ?? 'unknown' },
        });
      }
    });
    return () => sub.remove();
  }, [player]);

  const showPoster = poster !== undefined && status !== 'readyToPlay';

  return (
    <View style={style}>
      <VideoView
        player={player}
        style={style}
        contentFit={contentFit}
        nativeControls={false}
      />
      {showPoster && (
        <Image
          source={poster}
          style={[style, StyleSheet.absoluteFill] as ImageProps['style']}
          contentFit={posterContentFit ?? contentFit}
          placeholder={APP_THEME.surfaceMuted}
          transition={0}
          pointerEvents="none"
          accessibilityLabel={accessibilityLabel}
        />
      )}
    </View>
  );
}
