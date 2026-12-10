import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type DeviceType = 'small-phone' | 'phone' | 'large-phone' | 'tablet' | 'web';

/**
 * Тап-зона ячейки по `hitSlop`: добираем до `minTarget`, но не налезаем на
 * соседнюю ячейку - зазор делится пополам, поэтому расширенные зоны
 * стыкуются вплотную и не перекрываются.
 *
 * Почему есть предел: раньше hitSlop считался как `(44 − cellSize) / 2` без
 * ограничения. На тесном экране (568×320: ячейка ~30 px, зазор 2 px) зона
 * выступала на 7 px с каждой стороны - на 6 px внутрь соседа, и касание у края
 * буквы открывало соседнюю (RN отдаёт касание тому, кто нарисован позже).
 * Выигранные 4 px не стоят «не той буквы»: ребёнок целится в глиф внутри
 * ячейки, а расширение до края зазора делает всю сетку тапабельной без дыр.
 *
 * `gap` - расстояние между ячейками (может быть дробным после `r.s()`).
 */
export function hitSlopFor(cellSize: number, gap: number, minTarget = 44): number {
  const needed = Math.ceil((minTarget - cellSize) / 2);
  const halfGap = Math.floor(gap / 2);
  return Math.max(0, Math.min(needed, halfGap));
}

/**
 * Роль «телефон» по геометрии окна: короткая сторона ≤ 600 и ширина < 1024 -
 * ландшафтные телефоны (568×320…932×430) на вебе имеют ширину 600–932, простого
 * порога по ширине недостаточно. Планшет по isTablet исключён (натив), десктоп
 * - по ширине < 1024 не входит. Общий предикат главного меню (раскладка
 * категорий) и модалок (PremiumLockModal/KidAlertHost full-screen) - не дублировать.
 */
export function isPhoneRole(width: number, height: number, isTablet: boolean): boolean {
  return !isTablet && Math.min(width, height) <= 600 && width < 1024;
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
  /**
   * Мобильный телефон (натив или веб) по геометрии окна: `min ≤ 600` и
   * `max ≤ 1000` (типичные 320–932). Планшеты (768–1366) и десктоп (1920+)
   * сюда не попадают. Служит политике Volны D: banner/landscape-overlay
   * действуют только на телефонах - `docs/responsive-wave-D-2026-11-10.md`.
   */
  isMobilePhone: boolean;
  // Планшет в портрете - особый случай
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
  const { width: rawWidth, height: rawHeight } = useWindowDimensions();
  // Android edge-to-edge (2026-12-10, QA S22/Android 16): контент живёт ВНУТРИ
  // паддинга инсетов (LanguageScreenLayout в _layout), а RN SafeAreaView на
  // Android инсетов не даёт. Отдаём экранам КОНТЕНТНЫЕ размеры: все бюджеты
  // раскладок (меню, «собери...», кубики, родительский гейт) считаются по
  // контейнеру и не переполняют его обрезкой. iOS: RN SafeAreaView работает,
  // не вычитаем (иначе двойной паддинг). Веб: инсеты 0 - без изменений.
  const insets = useSafeAreaInsets();
  const isAndroid = Platform.OS === 'android';
  const width = isAndroid
    ? Math.max(0, rawWidth - insets.left - insets.right)
    : rawWidth;
  const height = isAndroid
    ? Math.max(0, rawHeight - insets.top - insets.bottom)
    : rawHeight;

  const isWeb = Platform.OS === 'web';
  const isLandscape = width > height;
  const isPortrait = !isLandscape;

  const shortest = Math.min(width, height);

  let deviceType: DeviceType;
  let scale: number;

  if (isWeb) {
    // На вебе - используем фиксированный масштаб (по ширине экрана)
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

  // Мобильный телефон по геометрии (волна D): short ≤ 600 и long ≤ 1000.
  // На нативе это совпадает с deviceType (small-phone/phone/large-phone);
  // на вебе deviceType всегда 'web', поэтому считаем по размерам окна.
  const longest = Math.max(width, height);
  const isMobilePhone = shortest <= 600 && longest <= 1000;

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
    isMobilePhone,
    scale,
    s,
    padding,
    gridColumns,
    contentMaxWidth,
  };
}
