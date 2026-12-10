/**
 * JS-обёртка нативного модуля RustoreAds (Yandex Mobile Ads SDK, RuStore).
 *
 * ВНИМАНИЕ: файл исполняется ТОЛЬКО на native (android). На web модуля
 * нет - импортируйте лениво через require() внутри ветки
 * `Platform.OS !== 'web'` (паттерн on-demand require, как у Skia-модулей).
 */
import { requireNativeModule } from 'expo';

export type RustoreRewardedOutcome = 'rewarded' | 'closed' | 'unavailable';

type RustoreAdsNativeModule = {
  loadRewardedAd(adUnitId: string): Promise<boolean>;
  showRewardedAd(): Promise<RustoreRewardedOutcome>;
};

const RustoreAds = requireNativeModule<RustoreAdsNativeModule>('RustoreAds');

/**
 * Предзагрузить rewarded-блок. true - блок готов к показу; false - не
 * загрузился (JS показывает «Реклама недоступна», повтор по действию
 * ребёнка; повторный вызов при готовом блоке - мгновенный true).
 */
export function loadRewardedAd(adUnitId: string): Promise<boolean> {
  return RustoreAds.loadRewardedAd(adUnitId);
}

/**
 * Показать rewarded-видео. Результат: 'rewarded' | 'closed' |
 * 'unavailable' (нет блока/нет Activity/уже показывается). После успешного
 * показа модуль сам предзагружает следующий блок.
 */
export function showRewardedAd(): Promise<RustoreRewardedOutcome> {
  return RustoreAds.showRewardedAd();
}
