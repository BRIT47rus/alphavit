import { Platform, useWindowDimensions } from 'react-native';

export type DeviceType = 'small-phone' | 'phone' | 'large-phone' | 'tablet' | 'web';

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
  isWeb: boolean;
  /**
   * Мобильный телефон (натив или веб) по геометрии окна: `min ≤ 600` и
   * `max ≤ 1000` (типичные 320–932). Планшеты и десктоп не попадают.
   */
  isMobilePhone: boolean;
  isTabletPortrait: boolean;
  // Масштаб для шрифтов и отступов
  scale: number;
  // Функция масштабирования
  s: (value: number) => number;
  // Отступы для конкретного экрана
  padding: number;
  // Количество колонок в сетке
  gridColumns: (baseColumns: number) => number;
  // Ограничение ширины контента
  contentMaxWidth: number;
};

/**
 * Копия useResponsive из корневого Буквоша (ru-азбука) - та же геометрия
 * ролей и те же пороги, чтобы раскладки лабиринта вели себя предсказуемо
 * на всех тех же устройствах.
 */
export function useResponsive(): Responsive {
  const { width, height } = useWindowDimensions();

  const isWeb = Platform.OS === 'web';
  const isLandscape = width > height;
  const isPortrait = !isLandscape;

  const shortest = Math.min(width, height);

  let deviceType: DeviceType;
  let scale: number;

  if (isWeb) {
    deviceType = 'web';
    if (width < 768) {
      scale = 0.85;
    } else if (width < 1200) {
      scale = 1;
    } else if (width < 1600) {
      scale = 1.2;
    } else {
      scale = 1.4;
    }
  } else if (shortest < 360) {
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
  const isTabletPortrait = isTablet && isPortrait;

  const longest = Math.max(width, height);
  const isMobilePhone = shortest <= 600 && longest <= 1000;

  const padding = isWeb ? 24 : isTablet ? 24 : 12;

  const s = (value: number) => Math.round(value * scale);

  const gridColumns = (baseColumns: number) => {
    if (isWeb) return baseColumns + 2;
    if (isTablet) return baseColumns + 2;
    if (deviceType === 'large-phone') return baseColumns + 1;
    return baseColumns;
  };

  let contentMaxWidth = width;
  if (isWeb) {
    contentMaxWidth = Math.min(width, 1400);
  } else if (isTabletPortrait) {
    contentMaxWidth = 700;
  }

  return {
    width,
    height,
    isLandscape,
    isPortrait,
    deviceType,
    isTablet,
    isSmall,
    isWeb,
    isTabletPortrait,
    isMobilePhone,
    scale,
    s,
    padding,
    gridColumns,
    contentMaxWidth,
  };
}
