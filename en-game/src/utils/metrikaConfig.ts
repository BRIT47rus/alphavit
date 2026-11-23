/**
 * Номер счётчика Яндекс Метрики игры (game.bukwosha.ru). Общий для `+html.tsx`
 * (код счётчика в <head>) и `analytics.ts` (цели). Без импортов React Native —
 * файл читается и на сервере (expo-router html), и в браузере.
 * Счётчик витрины — отдельный (showcase/src/config.mjs), статистика не смешивается.
 */
export const YM_COUNTER_ID = 114364379;
