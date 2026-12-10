import React from 'react';
import { useSkiaLoaded } from '../vocab/skiaLoad';
import SkiaErrorBoundary from './SkiaErrorBoundary';

/** Модуль, который грузится только ПОСЛЕ инициализации CanvasKit. */
export type SkiaModule = { default: React.ComponentType<any> };

export type SkiaGateProps = {
  /**
   * Фабрика модуля со Skia-сценой: () => require('./SkiaStage').
   * Контракт важен: в RN Skia 2.6.2 модуль Skia.web инициализирует API из
   * global.CanvasKit при вычислении модуля, поэтому ни один файл со статическим
   * импортом '@shopify/react-native-skia' не должен попадать в стартовый граф
   * вычислений — только require() изнутри гейта (после LoadSkiaWeb).
   */
  load: () => SkiaModule;
  /**
   * Монтировать ли Skia-слой. См. правило 16 (+html/AGENTS): prefetch-лесенка
   * меню монтирует экраны без жеста — экраны обязаны включать гейт только по
   * необходимости (первый правильный ответ, вход в режим рисования), а не на
   * mount, иначе prefetch будет качать wasm у всех игроков.
   */
  active?: boolean;
  /**
   * Заглушка на время загрузки wasm (веб) и на случай сбоя. По умолчанию:
   * SkiaLoader во время загрузки, SkiaFallbackCard при неудаче (веб).
   * На нативе используется только при падении рендера сцены.
   */
  fallback?: React.ReactNode;
  /** Пропсы сцены (пробрасываются в её компонент). */
  stageProps?: Record<string, unknown>;
};

/**
 * Базовая (нативная) версия гейта: Skia доступен сразу через JSI, лениво
 * грузить нечего — модуль сцены требуется сразу. Веб-версия —
 * SkiaGate.web.tsx (Metro резолвит её на вебе раньше базовой; TS видит этот
 * файл для типов).
 */
export default function SkiaGate({ load, active = true, fallback, stageProps }: SkiaGateProps) {
  // Хук - ДО любых early return (правила хуков). На native Skia выключена
  // (vocab/skiaLoad.ts, NATIVE_SKIA_ENABLED=false): web-only сцены
  // монтировать нельзя - Worklets FATAL на UI-ране. Web-близнец
  // SkiaGate.web.tsx не затронут.
  const skiaReady = useSkiaLoaded();
  if (!active) return null;
  if (skiaReady === false) return fallback ?? null;
  const Stage = load().default;
  return (
    <SkiaErrorBoundary fallback={fallback}>
      <Stage {...stageProps} />
    </SkiaErrorBoundary>
  );
}
