import React from 'react';
import SkiaGate from './SkiaGate';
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
