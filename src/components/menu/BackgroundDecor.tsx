// ─── Фоновый декор across-экранов (по пресетам) ─────────
// Webp-иллюстрации assets/images/background/ (карта MENU_DECOR в
// utils/menuDecor.ts): облачко ×2, солнце, звёзды ×2, радуга. Состав,
// позиции и прозрачность экрана задаёт пресет в data/screenBackgrounds.ts
// (BACKGROUND_PRESETS) - решению владельца 2026-11-09: BG-иконки на всех
// экранах, динамичные и разные.
//
// Анимации: облако дрейфует ±15 px/8 с, солнце пульсирует 6 %/4 с,
// звёзды мерцают (базовая прозрачность ×1…×1.75 ≈ прежние 0.2–0.35),
// радуга дышит. У вариантов (облако/звёзды) - медленная смена каждые
// variantSwitchMs (30–60 с) crossfade'ом 1 с. Весь слой появляется
// за 200 мс при монтаже экрана - переходы между экранами не «прыгают».
// «Уменьшить движение»: всё статично, значения сразу в конечном состоянии.
//
// До этой волны компонент был декором ТОЛЬКО главного экрана; вид главного
// экрана сохранён пресетом 'menu' (совпадает 1:1).
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { MENU_DECOR, MENU_DECOR_AVAILABLE } from '../../utils/menuDecor';
import { useThemeMode } from '../../utils/themeMode';
import {
  BACKGROUND_PRESETS,
  type DecorKind,
  type DecorSpec,
  type ScreenPresetKey,
} from '../../data/screenBackgrounds';

/** Crossfade между вариантами - 1 с (решение владельца). */
const CROSSFADE_MS = 1000;
/** Появление слоя при монтаже экрана - сглаживает «прыжок» между экранами. */
const MOUNT_FADE_MS = 200;

/** Варианты картинки одного вида или null (файла нет). */
function variantsFor(kind: DecorKind): number[] | null {
  if (!MENU_DECOR_AVAILABLE[kind]) return null;
  const source = MENU_DECOR[kind];
  return Array.isArray(source) ? [...source] : [source];
}

/** Одна картинка пресета: своя позиция, прозрачность, анимация и смена варианта. */
const DecorItem = React.memo(function DecorItem({
  spec,
  switchMs,
  reduceMotion,
  active = true,
}: {
  spec: DecorSpec;
  switchMs: number;
  reduceMotion: boolean;
  /** Пауза (RuStore-волна 2): экран под стеком - анимация и смена вариантов стоят. */
  active?: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const themeMode = useThemeMode();
  const variants = variantsFor(spec.kind);
  // Как на сайте (.theme-night .decor--sun / .decor--rainbow): ночью солнце
  // и радуга почти не видны на тёмном фоне.
  const opacity =
    themeMode === 'night' && (spec.kind === 'sun' || spec.kind === 'rainbow')
      ? 0.12
      : spec.opacity;

  // Вариант фиксируется на монтирование (как в прежнем декоре меню); без
  // reduceMotion и при включённой смене - чередуется с crossfade'ом
  const [variantIdx, setVariantIdx] = useState(() =>
    variants ? Math.floor(Math.random() * variants.length) : 0,
  );
  const [prevVariantIdx, setPrevVariantIdx] = useState<number | null>(null);
  const variantIdxRef = React.useRef(variantIdx);
  useEffect(() => {
    variantIdxRef.current = variantIdx;
  }, [variantIdx]);

  useEffect(() => {
    if (!variants || variants.length < 2 || switchMs <= 0 || reduceMotion || !active) return;
    const id = setInterval(() => {
      const current = variantIdxRef.current;
      setPrevVariantIdx(current);
      setVariantIdx((current + 1) % variants.length);
    }, switchMs);
    return () => clearInterval(id);
  }, [variants, switchMs, reduceMotion, active]);

  const crossfade = useSharedValue(0);
  useEffect(() => {
    if (prevVariantIdx === null) return;
    crossfade.value = 1;
    crossfade.value = withTiming(0, { duration: CROSSFADE_MS });
    const t = setTimeout(() => setPrevVariantIdx(null), CROSSFADE_MS + 80);
    return () => clearTimeout(t);
  }, [prevVariantIdx, crossfade]);

  // ─── Базовая анимация вида ───────────────────────────
  const drift = useSharedValue(0);
  const pulse = useSharedValue(1);
  const glow = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || !active || spec.animate === false) {
      drift.value = 0;
      pulse.value = 1;
      glow.value = 1;
      return;
    }
    if (spec.kind === 'cloud') {
      drift.value = withRepeat(
        withTiming(1, { duration: 8000, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
      );
    } else if (spec.kind === 'sun') {
      pulse.value = withRepeat(
        withTiming(1.06, { duration: 4000, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
      );
    } else {
      // звёзды/радуга - «дыхание» прозрачности поверх базовой spec.opacity
      glow.value = withRepeat(
        withTiming(
          spec.kind === 'rainbow' ? 1.4 : 1.75,
          { duration: spec.kind === 'rainbow' ? 5000 : 3000, easing: Easing.inOut(Easing.quad) },
        ),
        -1,
        true,
      );
    }
  }, [reduceMotion, active, spec.animate, spec.kind, drift, pulse, glow]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(drift.value, [0, 1], [-15, 15]) },
      { scale: pulse.value },
    ],
    opacity: glow.value,
  }));

  if (!variants) return null;

  const imgSize = Math.round(spec.size * width);
  const currentIdx = Math.min(variantIdx, variants.length - 1);

  return (
    <View
      style={[
        {
          position: 'absolute',
          opacity,
        },
        spec.left !== undefined
          ? { left: Math.round(spec.left * width) }
          : { right: Math.round((spec.right ?? 0) * width) },
        spec.top !== undefined
          ? { top: Math.round(spec.top * height) }
          : { bottom: Math.round((spec.bottom ?? 0) * height) },
      ]}
    >
      <Reanimated.View style={[animStyle, { width: imgSize, height: imgSize }]}>
        <Image
          source={variants[currentIdx]}
          style={{ width: imgSize, height: imgSize }}
          contentFit="contain"
          // Внутри Reanimated-контейнера (opacity дрейфует) - без fade, иначе мигание
          transition={0}
          priority="low"
        />
        {prevVariantIdx !== null && (
          <Reanimated.View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: imgSize,
              height: imgSize,
              opacity: crossfade,
            }}
          >
            <Image
              source={variants[Math.min(prevVariantIdx, variants.length - 1)]}
              style={{ width: imgSize, height: imgSize }}
              contentFit="contain"
              transition={0}
              priority="low"
            />
          </Reanimated.View>
        )}
      </Reanimated.View>
    </View>
  );
});

export const BackgroundDecor = React.memo(function BackgroundDecor({
  preset,
  reduceMotion,
  active = true,
}: {
  preset: ScreenPresetKey;
  reduceMotion: boolean;
  /** Пауза всех DecorItem (RuStore-волна 2): экран ушёл под стек. */
  active?: boolean;
}) {
  // Слой появляется за 200 мс (reduceMotion - сразу) - экраны не «прыгают»
  const layerOpacity = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) {
      layerOpacity.value = 1;
      return;
    }
    layerOpacity.value = withTiming(1, { duration: MOUNT_FADE_MS });
  }, [reduceMotion, layerOpacity]);

  const config = BACKGROUND_PRESETS[preset];

  return (
    <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: layerOpacity }]}>
      {config.items.map((spec, index) => (
        <DecorItem
          key={`${spec.kind}-${index}`}
          spec={spec}
          switchMs={config.variantSwitchMs ?? 0}
          reduceMotion={reduceMotion}
          active={active}
        />
      ))}
    </Reanimated.View>
  );
});
