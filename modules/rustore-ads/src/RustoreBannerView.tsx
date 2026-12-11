/**
 * Нативная вью sticky-баннера Yandex Mobile Ads (RuStore-сборка).
 *
 * Файл исполняется только на native: импортируйте лениво через require()
 * внутри ветки `Platform.OS !== 'web'` (паттерн on-demand require).
 * Событие onBannerFailedToLoad - контейнер можно схлопнуть (баннера нет).
 */
import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';

export type RustoreBannerProps = {
  /** adUnitId блока РСЯ (или демоблок 'demo-banner-yandex' в dev). */
  adUnitId?: string;
  onBannerFailedToLoad?: (event: {
    nativeEvent: { reason: string; error?: string };
  }) => void;
  onBannerLoaded?: () => void;
} & ViewProps;

export const RustoreBannerView = requireNativeView<RustoreBannerProps>('RustoreAds');
