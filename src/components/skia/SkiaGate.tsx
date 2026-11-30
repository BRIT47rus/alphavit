import React from 'react';

/** Модуль, который грузится только ПОСЛЕ инициализации CanvasKit. */
export type SkiaModule = { default: React.ComponentType };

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
  /** На вебе показывается, пока грузится canvaskit.wasm; на нативе не нужен. */
  fallback?: React.ReactNode;
  /** Веб: путь к wasm с корня сайта. На нативе не используется (JSI). */
  wasmSource?: string;
};

/**
 * Базовая (нативная) версия гейта: Skia доступен сразу через JSI, лениво
 * грузить нечего — модуль сцены требуется сразу. Веб-версия —
 * SkiaGate.web.tsx (Metro резолвит её на вебе раньше базовой; TS видит этот
 * файл для типов).
 */
export default function SkiaGate({ load, active = true }: SkiaGateProps) {
  if (!active) return null;
  const Stage = load().default;
  return <Stage />;
}
