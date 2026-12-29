import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated as RNAnimated, Platform } from 'react-native';
import { Easing } from 'react-native-reanimated';
import { useVideoPlayer } from 'expo-video';
import { VIDEO_MAP } from '../data/alphabet';

/**
 * Видео-клетки: флип карточки буквы в видео, плеер клетки и fullscreen-оверлей.
 * Плееры создаёт useVideoPlayer (пересоздаётся при смене источника), поэтому
 * pauseVideos читает их через ref - его можно звать из cleanup фокуса, не
 * добавляя плееры в deps (см. комментарий о focus-эффекте в study.tsx).
 */
export function useVideoFlip(reduceMotion: boolean) {
  const pendingVideoRef = useRef<string | null>(null);
  const [playingLetter, setPlayingLetter] = useState<string | null>(null);
  const [expandedLetter, setExpandedLetter] = useState<string | null>(null);

  const flipValues = useMemo(() => {
    const map: Record<string, RNAnimated.Value> = {};
    Object.keys(VIDEO_MAP).forEach((letter) => {
      map[letter] = new RNAnimated.Value(0);
    });
    return map;
  }, []);

  const cellSource = playingLetter ? VIDEO_MAP[playingLetter] ?? null : null;
  const expandedSource = expandedLetter ? VIDEO_MAP[expandedLetter] ?? null : null;

  const cellPlayer = useVideoPlayer(cellSource, (p) => {
    p.loop = true;
  });
  const expandedPlayer = useVideoPlayer(expandedSource, (p) => {
    p.loop = true;
  });

  const playersRef = useRef({ cellPlayer, expandedPlayer });
  playersRef.current = { cellPlayer, expandedPlayer };

  useEffect(() => {
    if (!cellPlayer) return;
    const playCurrent = () => {
      if (Platform.OS === 'web' && playingLetter !== pendingVideoRef.current) return;
      try {
        cellPlayer.loop = true;
        if (cellSource) cellPlayer.play();
        else cellPlayer.pause();
      } catch {}
    };
    // В браузере не запускаем play() на ещё не загруженном видео. Смена
    // буквы в этот момент прерывает Promise браузера при размонтировании.
    if (Platform.OS === 'web' && cellSource && cellPlayer.status !== 'readyToPlay') {
      const start = () => {
        clearTimeout(fallback);
        sub.remove();
        playCurrent();
      };
      const sub = cellPlayer.addListener('statusChange', ({ status }) => {
        if (status === 'readyToPlay') start();
      });
      // На телефоне при экономии трафика загрузка может ждать вызова play().
      const fallback = setTimeout(start, 1600);
      return () => {
        clearTimeout(fallback);
        sub.remove();
      };
    }
    const t = setTimeout(playCurrent, 100);
    return () => clearTimeout(t);
  }, [cellPlayer, cellSource, playingLetter]);

  useEffect(() => {
    if (!cellPlayer) return;
    try {
      cellPlayer.muted = !!expandedLetter;
    } catch {}
  }, [cellPlayer, expandedLetter]);

  useEffect(() => {
    if (!expandedPlayer) return;
    const t = setTimeout(() => {
      try {
        expandedPlayer.loop = true;
        if (expandedSource) expandedPlayer.play();
        else expandedPlayer.pause();
      } catch {}
    }, 200);
    return () => clearTimeout(t);
  }, [expandedPlayer, expandedSource]);

  const flipBack = useCallback(
    (letter: string) => {
      const target = pendingVideoRef.current;
      RNAnimated.timing(flipValues[letter], {
        toValue: 0,
        duration: reduceMotion ? 0 : 400,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start(({ finished }) => {
        // Пока переворачивалась предыдущая плитка, ребёнок мог выбрать ещё одну.
        if (Platform.OS === 'web' && (!finished || pendingVideoRef.current !== target)) return;
        setPlayingLetter(pendingVideoRef.current);
      });
    },
    [flipValues, reduceMotion],
  );

  // Выбор буквы: если у неё есть видео - карточка переворачивается в видео.
  // Прошлая видео-буква переворачивается назад (её клетка снова «буква»).
  const flipToLetter = useCallback(
    (letter: string, hasVideo: boolean) => {
      const prev = pendingVideoRef.current;
      pendingVideoRef.current = hasVideo ? letter : null;

      if (hasVideo) {
        const flip = flipValues[letter];
        flip.setValue(0);
        RNAnimated.timing(flip, {
          toValue: 1,
          duration: reduceMotion ? 0 : 500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }).start();
      }

      if (prev && prev !== letter) {
        flipBack(prev);
      } else {
        setPlayingLetter(pendingVideoRef.current);
      }
    },
    [flipValues, flipBack, reduceMotion],
  );

  const isPendingVideo = useCallback((letter: string) => pendingVideoRef.current === letter, []);

  const handleExpandVideo = useCallback((letter: string) => {
    setExpandedLetter(letter);
  }, []);

  const closeExpanded = useCallback(() => {
    setExpandedLetter(null);
  }, []);

  // Возврат на экран: если видео-буква была открыта, плеер клетки снова играет.
  const resumePendingVideo = useCallback(() => {
    if (!pendingVideoRef.current) return;
    try {
      playersRef.current.cellPlayer?.play();
    } catch {}
  }, []);

  const pauseVideos = useCallback(() => {
    try {
      playersRef.current.cellPlayer?.pause();
    } catch {}
    try {
      playersRef.current.expandedPlayer?.pause();
    } catch {}
  }, []);

  return {
    isPendingVideo,
    playingLetter,
    expandedLetter,
    flipValues,
    cellPlayer,
    expandedPlayer,
    expandedSource,
    flipToLetter,
    handleExpandVideo,
    closeExpanded,
    resumePendingVideo,
    pauseVideos,
  };
}
