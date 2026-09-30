import { Platform, useWindowDimensions } from 'react-native';

export type DeviceType = 'small-phone' | 'phone' | 'large-phone' | 'tablet';

export type Responsive = {
  // Размеры экрана
  width: number;
  height: number;
  // Ориентация
  isLandscape: boolean;
  isPortrait: boolean;
  // Тип устройства
  deviceType: DeviceType;
  isTablet: boolean;
  isSmall: boolean;
  // Масштаб для шрифтов и отступов (базовое значение 1 для среднего телефона)
  scale: number;
  // Функция для масштабирования значения
  s: (value: number) => number;
  // Отступы для конкретного экрана
  padding: number;
  // Количество колонок в сетке (зависит от ширины)
  gridColumns: (baseColumns: number) => number;
};

export function useResponsive(): Responsive {
  const { width, height } = useWindowDimensions();

  const isLandscape = width > height;
  const isPortrait = !isLandscape;

  // Короткая сторона — используем её как «размер» устройства
  const shortest = Math.min(width, height);

  let deviceType: DeviceType;
  let scale: number;

  if (shortest < 360) {
    deviceType = 'small-phone';
    scale = 0.85;
  } else if (shortest < 420) {
    deviceType = 'phone';
    scale = 1;
  } else if (shortest < 600) {
    deviceType = 'large-phone';
    scale = 1.15;
  } else {
    deviceType = 'tablet';
    scale = 1.4;
  }

  const isTablet = deviceType === 'tablet';
  const isSmall = deviceType === 'small-phone';

  // Отступы от краёв экрана
  const padding = isTablet ? 24 : 12;

  // Универсальная функция масштабирования
  const s = (value: number) => Math.round(value * scale);

  // Адаптивные колонки: на планшетах добавляем 1-2 колонки
  const gridColumns = (baseColumns: number) => {
    if (isTablet) return baseColumns + 2;
    if (deviceType === 'large-phone') return baseColumns + 1;
    return baseColumns;
  };

  return {
    width,
    height,
    isLandscape,
    isPortrait,
    deviceType,
    isTablet,
    isSmall,
    scale,
    s,
    padding,
    gridColumns,
  };
}
