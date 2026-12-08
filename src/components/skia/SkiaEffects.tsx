import React from 'react';
import SkiaGate from './SkiaGate';
import { useSkiaLoaded } from '../vocab/skiaLoad';
import RNConfetti from './RNConfetti';
import type { SkiaConfettiProps } from './SkiaConfetti';
import type { SkiaStarBurstProps } from './SkiaStarBurst';
import type { SkiaMagicTrailProps } from './SkiaMagicTrail';

/**
 * Skia-эффекты экранов по требованию. Модуль сцены грузится через require()
 * внутри SkiaGate - только когда эффект активен и CanvasKit готов. Статический
 * импорт в экране тянул '@shopify/react-native-skia' в стартовый граф бандла:
 * на телефонах (Skia выключена, CanvasKit не грузится) это давало ошибки
 * инициализации и падение рендера. Без готовой Skia эффект молча не рисуется.
 * Типы импортируются через import type - модуль при этом не вычисляется.
 */
const NOTHING = <React.Fragment />;

export function SkiaConfettiOnDemand(props: SkiaConfettiProps) {
  // Волна 5 (2026-12-08): телефоны (веб) и старые браузеры/сборки - Skia
  // нет (useSkiaLoaded === false). Вместо пустоты - лёгкий RN-салют
  // (RNConfetti: ≤16 частиц, автодеградация по FPS). null - CanvasKit ещё
  // грузится (десктоп): как раньше, ждём Skia-версию.
  const skia = useSkiaLoaded();
  if (skia === false) return <RNConfetti {...props} />;
  return (
    <SkiaGate
      load={() => require('./SkiaConfetti')}
      active={props.trigger > 0}
      fallback={NOTHING}
      stageProps={props}
    />
  );
}

export function SkiaStarBurstOnDemand(props: SkiaStarBurstProps) {
  return (
    <SkiaGate
      load={() => require('./SkiaStarBurst')}
      active={props.trigger > 0}
      fallback={NOTHING}
      stageProps={props}
    />
  );
}

export function SkiaMagicTrailOnDemand(props: SkiaMagicTrailProps) {
  return (
    <SkiaGate
      load={() => require('./SkiaMagicTrail')}
      active={props.enabled}
      fallback={NOTHING}
      stageProps={props}
    />
  );
}
