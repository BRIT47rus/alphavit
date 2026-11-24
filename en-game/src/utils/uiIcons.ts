/**
 * UI-иконки кнопок шапок (assets/images/ui/).
 * Пути - по фактическому содержимому папки (ls 2026-11-06): имена файлов
 * оканчиваются на -bg и лежат в jpg/jpeg - так записал владелец,
 * расширения сохраняем как есть.
 *
 * Применение: pickPrimary (первый вариант) - стабильная иконка, кнопка
 * не прыгает между рендерами. musicOn/musicOff - прозрачные webp (перегенерация
 * владельца 2026-11-06 из jpeg с кремовым фоном, colorkey; классические
 * "ui-music-bg.jpeg"/"ui-music-off-bg.jpeg" остаются исходниками рядом).
 */

export const UI_ICONS = {
  ad: require('../../assets/images/ui/ui-video.jpg') as number,
  settings: require('../../assets/images/ui/ui-settings-bg.jpg') as number,
  album: require('../../assets/images/ui/ui-album-bg.jpg') as number,
  musicOn: require('../../assets/images/ui/ui-music-on.webp') as number,
  musicOff: require('../../assets/images/ui/ui-music-off.webp') as number,
} as const;

export const UI_ICONS_AVAILABLE = {
  ad: true,
  settings: true,
  album: true,
  musicOn: true,
  musicOff: true,
} as const;
