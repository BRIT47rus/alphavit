/**
 * Номера счётчиков Яндекс Метрики. Общие для `+html.tsx` (код счётчиков в
 * <head>) и `analytics.ts` / `metrikaGame.ts` (просмотры и цели). Без импортов
 * React Native - файл читается и на сервере (expo-router html), и в браузере.
 * Счётчик витрины - отдельный (showcase/src/config.mjs), статистика не смешивается.
 */

/** Основной счётчик Метрики игры (game.bukwosha.ru). */
export const YM_COUNTER_ID = 114364379;

/**
 * Счётчик РСЯ игры (решение владельца 2026-11-27): таргетинг рекламных аудиторий
 * по событиям игры. 114697245 убран 2026-11-29: это счётчик сайта bukwosha.ru
 * («Page 20510314»), визиты игры в него засчитывались в статистику сайта.
 */
export const YM_RSYA_COUNTER_IDS = [114701208] as const;

/** Все счётчики, в которые дублируются просмотры страниц и цели. */
export const YM_ALL_COUNTER_IDS: readonly number[] = [YM_COUNTER_ID, ...YM_RSYA_COUNTER_IDS];
