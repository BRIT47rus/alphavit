import { useCallback, useEffect, useRef, useState } from 'react';
import { useVideoPlayer } from 'expo-video';
import {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const WELCOME_VIDEO = require('../../assets/images/events/hello-video.mp4');

/**
 * Приветственный кружок-видео в левом верхнем углу: появляется при входе,
 * через 6 с прячется (или по любому тапу - hideWelcome). reduceMotion -
 * декоративное видео не монтируется.
 */
export function useWelcomeVideo(reduceMotion: boolean) {
  const [welcomeVisible, setWelcomeVisible] = useState(true);
  const welcomeOpacity = useSharedValue(0);
  const welcomeScale = useSharedValue(0.8);
  const welcomeHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // reduceMotion: декоративное welcome-видео не монтируется (как wink в trace-letter) -
  // постер и«дыры» здесь не нужны: кружок просто не рисуется
  const showWelcomeVideo = welcomeVisible && !reduceMotion;
  const welcomePlayer = useVideoPlayer(showWelcomeVideo ? WELCOME_VIDEO : null, (p) => {
    p.loop = true;
    p.muted = true;
  });

  // useVideoPlayer пересоздаёт плеер при смене источника (новый объект на каждую
  // видео-букву и на скрытие welcome). Если держать плееры в deps useFocusEffect,
  // его cleanup срабатывает на каждом таком пересоздании - а cleanup глушит речь
  // (Speech.stop()), и озвучка буквы обрывалась через кадр после тапа.
  // Поэтому доступ к плееру из focus-эффекта - только через ref.
  const welcomePlayerRef = useRef(welcomePlayer);
  welcomePlayerRef.current = welcomePlayer;

  // Автоскрытие приветственного видео
  const hideWelcome = useCallback(() => {
    setWelcomeVisible((prev) => {
      if (!prev) return prev;
      if (welcomeHideTimerRef.current) {
        clearTimeout(welcomeHideTimerRef.current);
        welcomeHideTimerRef.current = null;
      }
      try {
        welcomePlayer?.pause();
      } catch {}
      return false;
    });
  }, [welcomePlayer]);

  // Анимация приветственного видео: появление через 300мс, автоскрытие через 6с
  useEffect(() => {
    if (!welcomeVisible) return;

    if (reduceMotion) {
      // Без анимации - сразу показываем
      welcomeOpacity.value = 1;
      welcomeScale.value = 1;
    } else {
      welcomeOpacity.value = withDelay(300, withTiming(1, { duration: 400 }));
      welcomeScale.value = withDelay(
        300,
        withSpring(1, { damping: 12, stiffness: 140 }),
      );
    }

    const timer = setTimeout(() => {
      hideWelcome();
    }, 6300); // 300ms задержка + 6000ms показ

    welcomeHideTimerRef.current = timer;
    return () => clearTimeout(timer);
  }, [welcomeVisible, hideWelcome, welcomeOpacity, welcomeScale, reduceMotion]);

  const welcomeAnimStyle = useAnimatedStyle(() => ({
    opacity: welcomeOpacity.value,
    transform: [{ scale: welcomeScale.value }],
  }));

  // useVideoPlayer только создаёт плеер - автоплея нет, и без play() в кружке
  // висел статичный первый кадр ролика.
  useEffect(() => {
    if (!welcomeVisible || !welcomePlayer) return;
    const t = setTimeout(() => {
      try {
        welcomePlayer.play();
      } catch {}
    }, 100);
    return () => clearTimeout(t);
  }, [welcomeVisible, welcomePlayer]);

  // Возврат на экран: приветствие показывается заново вместе с анимацией появления.
  const resetWelcome = useCallback(() => {
    setWelcomeVisible(true);
    welcomeOpacity.value = 0;
    welcomeScale.value = 0.8;
  }, [welcomeOpacity, welcomeScale]);

  // Уход с экрана: прячем приветствие, чтобы при возврате оно показалось заново.
  const stopWelcome = useCallback(() => {
    try {
      welcomePlayerRef.current?.pause();
    } catch {}
    setWelcomeVisible(false);
    if (welcomeHideTimerRef.current) {
      clearTimeout(welcomeHideTimerRef.current);
      welcomeHideTimerRef.current = null;
    }
  }, []);

  return {
    hideWelcome,
    showWelcomeVideo,
    welcomePlayer,
    welcomeAnimStyle,
    resetWelcome,
    stopWelcome,
  };
}
