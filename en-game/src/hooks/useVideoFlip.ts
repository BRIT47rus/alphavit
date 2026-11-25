import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated as RNAnimated } from 'react-native';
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
    const t = setTimeout(() => {
      try {
        cellPlayer.loop = true;
        if (cellSource) cellPlayer.play();
        else cellPlayer.pause();
      } catch {}
    }, 100);
    return () => clearTimeout(t);
  }, [cellPlayer, cellSource]);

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
      RNAnimated.timing(flipValues[letter], {
        toValue: 0,
        duration: reduceMotion ? 0 : 400,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start(() => setPlayingLetter(pendingVideoRef.current));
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
