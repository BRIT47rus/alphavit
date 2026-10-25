import { Platform, useWindowDimensions } from 'react-native';

export type DeviceType = 'small-phone' | 'phone' | 'large-phone' | 'tablet' | 'web';

/**
 * Тап-зона ячейки по `hitSlop`: добираем до `minTarget`, но не налезаем на
 * соседнюю ячейку — зазор делится пополам, поэтому расширенные зоны
 * стыкуются вплотную и не перекрываются.
 *
 * Почему есть предел: раньше hitSlop считался как `(44 − cellSize) / 2` без
 * ограничения. На тесном экране (568×320: ячейка ~30 px, зазор 2 px) зона
 * выступала на 7 px с каждой стороны — на 6 px внутрь соседа, и касание у края
 * буквы открывало соседнюю (RN отдаёт касание тому, кто нарисован позже).
 * Выигранные 4 px не стоят «не той буквы»: ребёнок целится в глиф внутри
 * ячейки, а расширение до края зазора делает всю сетку тапабельной без дыр.
 *
 * `gap` — расстояние между ячейками (может быть дробным после `r.s()`).
 */
export function hitSlopFor(cellSize: number, gap: number, minTarget = 44): number {
  const needed = Math.ceil((minTarget - cellSize) / 2);
  const halfGap = Math.floor(gap / 2);
  return Math.max(0, Math.min(needed, halfGap));
}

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
  // Планшет в портрете — особый случай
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

export function useResponsive(): Responsive {
  const { width, height } = useWindowDimensions();

  const isWeb = Platform.OS === 'web';
  const isLandscape = width > height;
  const isPortrait = !isLandscape;

  const shortest = Math.min(width, height);

  let deviceType: DeviceType;
  let scale: number;

  if (isWeb) {
    // На вебе — используем фиксированный масштаб (по ширине экрана)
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

  // Отступы
  const padding = isWeb ? 24 : isTablet ? 24 : 12;

  // Функция масштабирования
  const s = (value: number) => Math.round(value * scale);

  // Адаптивные колонки
  const gridColumns = (baseColumns: number) => {
    if (isWeb) return baseColumns + 2;
    if (isTablet) return baseColumns + 2;
    if (deviceType === 'large-phone') return baseColumns + 1;
    return baseColumns;
  };

  // Максимальная ширина контента
  let contentMaxWidth = width;
  if (isWeb) {
    // На вебе ограничиваем контент для удобства чтения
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
    scale,
    s,
    padding,
    gridColumns,
    contentMaxWidth,
  };
}
