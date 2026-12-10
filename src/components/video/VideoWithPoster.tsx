import { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { VideoView, type VideoPlayerStatus, type VideoPlayer } from 'expo-video';
import { Image, type ImageProps } from 'expo-image';
import { APP_THEME } from '../../utils/theme';
import { reportError } from '../../utils/errors';

/**
 * VideoView с постером (Task «Долгая загрузка медиа», 2026-11-06).
 *
 * expo-video ~57.0.5 постера не поддерживает (проверено по типам пакета:
 * usePoster/posterSource отсутствуют) - по ТЗ используется запасной вариант:
 * статичный expo-image ПОВЕРХ VideoView до status === 'readyToPlay'.
 * Постер сразу виден (первый кадр mp4, 9–30 КБ webp) - чёрного прямоугольника
 * и «дыры» нет ни на web, ни на native.
 *
 * Правка 2026-11-09 (владелец: «чёрный фон у буквы ~1 с»): statusChange
 * отдаёт readyToPlay РАНЬШЕ, чем <video> рисует первый кадр (на вебе -
 * «canplay» по метаданным), и мгновенное снятие постера на секунду
 * показывало чёрную подложку VideoView. Теперь постер держится до
 * ФАКТИЧЕСКОГО первого кадра: опрашивается player.currentTime
 * (> FIRST_FRAME_THRESHOLD_SEC - кадр отрисован, player воспроизводит),
 * с потолком POSTER_GRACE_MS - если кадр репортится позже, постер снимается,
 * чтобы не висеть поверх уже играющего ролика.
 *
 * При status === 'error' постер остаётся (видео не появляется),
 * ошибка уходит в reportError. Подписка - player.addListener('statusChange'),
 * снимается при размонтировании/смене плеера.
 *
 * Геометрия: style (размер/радиус/позиция) идёт на внешний контейнер И на
 * VideoView (радиус/размер - как у прежнего голого VideoView на месте);
 * постер - absoluteFill той же геометрии.
 */

/** Потолок ожидания первого кадра после readyToPlay. */
const POSTER_GRACE_MS = 800;
/** Порог «кадр отрисован»: currentTime чуть больше нуля (кадр уже идёт). */
const FIRST_FRAME_THRESHOLD_SEC = 0.02;

type Props = {
  player: VideoPlayer | null | undefined;
  poster?: number;
  /** прокидывается на VideoView (fit самого видео) */
  contentFit?: 'contain' | 'cover';
  /** fit постера (по умолчанию совпадает с contentFit) */
  posterContentFit?: 'contain' | 'cover';
  style?: StyleProp<ViewStyle>;
  /** a11y-текст постера - на web это alt/aria-label «пустого» места */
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
  /** true - постер ещё держится (дожидаемся первого кадра или грейса). */
  const [posterHold, setPosterHold] = useState(true);
  // Синк на смену плеера (useVideoPlayer пересоздаёт плеер при смене источника):
  // документированный паттерн «adjust state during render» - без setState
  // в теле эффекта. Статус текущего плеера мог измениться до подписки.
  const [prevPlayer, setPrevPlayer] = useState(player);
  if (prevPlayer !== player) {
    setPrevPlayer(player);
    setStatus(player?.status ?? 'idle');
    // Новый источник - держим постер заново (первый кадр ещё не отрисован).
    setPosterHold(true);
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

  // Грейс после readyToPlay: постер стоит, пока не отрисуется первый кадр
  // (currentTime > порога) - либо до POSTER_GRACE_MS, чтобы не «плавать»
  // десятки секунд над роликом, который уже назвал себя готовым.
  // Сброс hold-флага при смене плеера - выше, в рендер-подстройке (синхронно,
  // без setState из тела эффекта); здесь только асинхронное снятие.
  useEffect(() => {
    if (status !== 'readyToPlay') return undefined;
    const startedAt = Date.now();
    const poll = setInterval(() => {
      let t = -1;
      try {
        t = player?.currentTime ?? -1;
      } catch {
        t = -1;
      }
      if (
        (typeof t === 'number' && t > FIRST_FRAME_THRESHOLD_SEC) ||
        Date.now() - startedAt >= POSTER_GRACE_MS
      ) {
        setPosterHold(false);
      }
    }, 80);
    return () => clearInterval(poll);
  }, [status, player]);

  const showPoster = poster !== undefined && !(status === 'readyToPlay' && !posterHold);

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
          style={[
            style,
            StyleSheet.absoluteFill,
            // Подложка цветом в стиле: строка в placeholder ломается в Glide
            { backgroundColor: APP_THEME.surfaceMuted },
          ] as ImageProps['style']}
          contentFit={posterContentFit ?? contentFit}
          transition={0}
          pointerEvents="none"
          accessibilityLabel={accessibilityLabel}
        />
      )}
    </View>
  );
}
