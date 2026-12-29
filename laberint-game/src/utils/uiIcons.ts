/**
 * UI-иконки кнопок шапки - копия набора корневой Буквоши
 * (`src/assets/images/ui/`): шестерёнка настроек, альбом, музыка.
 * Иконка шестерёнки в шапке главного экрана - та же картинка, что у
 * кнопки «Для родителей» Буквоши; эмодзи ⚙️ - штатный фолбэк.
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
