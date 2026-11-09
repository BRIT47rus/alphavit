import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
import { CATEGORY_ICONS } from './categoryIcons';
import { VIDEO_POSTERS } from './videoPosters';

/**
 * Предзагрузка критичных картинок главного меню (Task «Долгая загрузка медиа»).
 *
 * Проблема: до попадания в HTTP/DOM-кэш логотипы игр рисуются плейсхолдером
 * (было — «дырой»), особенно на медленной сети в iframe Яндекса. Решение:
 * сразу после boot, параллельно с Game Ready, скачиваем URL картинок в кэш
 * expo-image (`Image.prefetch`) — браузер кладёт их в HTTP-кэш, и первый
 * рендер меню рисует картинки уже из кэша.
 *
 * Не отменяет `router.prefetch` (тот греет код-чанки экранов, правило 15);
 * это дополнение про сами растровые ассеты.
 *
 * Ошибки глотаем: предзагрузка — оптимизация, старт игры от неё не зависит.
 */

// 12 логотипов игровых кнопок (тот же список, что GAMES в src/app/index.tsx)
const GAME_LOGOS: number[] = [
  require('../../assets/images/logos/webp/study.webp'),
  require('../../assets/images/logos/webp/bubbles-logo.webp'),
  require('../../assets/images/logos/webp/match3-logo.webp'),
  require('../../assets/images/logos/webp/game.webp'),
  require('../../assets/images/logos/webp/build-word.webp'),
  require('../../assets/images/logos/webp/build-sentence.webp'),
  require('../../assets/images/logos/webp/missing-letter-logo.webp'),
  require('../../assets/images/logos/webp/memory-logo.webp'),
  require('../../assets/images/logos/webp/trace-letter.webp'),
  require('../../assets/images/logos/webp/snake.webp'),
  require('../../assets/images/logos/webp/mosaic.webp'),
  require('../../assets/images/logos/webp/zaitsev.webp'),
];

// 4 логотипа карточек категорий (тот же список, что CATEGORY_LOGOS в index.tsx)
const CATEGORY_LOGOS: number[] = [
  CATEGORY_ICONS.study,
  CATEGORY_ICONS.play,
  CATEGORY_ICONS.read,
  CATEGORY_ICONS.trophies,
].filter((m): m is number => typeof m === 'number');

// Лого шапки меню
const MAIN_LOGO = require('../../assets/images/logos/webp/main-logo-splash.webp');

function resolveUri(asset: Asset): string | null {
  // native: локальный файл бандла; web: URL под dist/assets
  return asset.localUri ?? asset.uri ?? null;
}

/** Скачивает критичные картинки меню в кэш expo-image. Вызывать один раз после boot. */
export async function preloadMenuImages(): Promise<void> {
  try {
    const modules = [...GAME_LOGOS, ...CATEGORY_LOGOS, MAIN_LOGO];
    const uris = await Promise.all(
      modules.map(async (m) => {
        const asset = Asset.fromModule(m);
        if (!asset.downloaded) {
          await asset.downloadAsync().catch(() => null);
        }
        return resolveUri(asset);
      }),
    );
    const urls = uris.filter((u): u is string => u !== null);
    if (urls.length === 0) return;
    await Image.prefetch(urls, 'disk').catch(() => false);
  } catch {
    // ошибки предзагрузки не влияют на игру (плейсхолдеры закрывают пустоты)
  }
}

/**
 * Постеры видео (38 webp, 591 КБ суммарно): 33 буквенных для /study и 5
 * событийных (welcome/реакции/wink). Раньше постер скачивался ТОЛЬКО в момент
 * тапа по букве — на холодном кэше он появлялся через сетевой раундтрип, и
 * из-под него был виден тёмный VideoView. Качаем пачкой после boot, параллельно
 * с остальными фон-загрузками; ошибки глотаются.
 */
export async function preloadVideoPosters(): Promise<void> {
  try {
    await preloadImageAssets(Object.values(VIDEO_POSTERS));
  } catch {
    // постеры лениво качнутся по тапу — как раньше
  }
}

/** Обобщённая пачка картинок в кэш expo-image (Tier 1/3 медиа-пайплайна):
 * resolve URI через expo-asset и `Image.prefetch(urls, 'disk')`.
 * Модуль ассета в бандле: number (native), string-URI или дескриптор {uri} (web). */
export async function preloadImageAssets(
  modules: readonly (number | string | { uri: string })[],
): Promise<void> {
  const uris = await Promise.all(
    modules.map(async (m) => {
      // дескриптор-«картинки» в бандле шире референсного типа fromModule:
      // расширяем до {uri} без width/height — Asset.fromModule на web
      // резолвит строкой-URI (реально передаётся строка/число).
      const mod = m as number | string | { uri: string; width: number; height: number };
      const asset = Asset.fromModule(mod);
      if (!asset.downloaded) {
        await asset.downloadAsync().catch(() => null);
      }
      return resolveUri(asset);
    }),
  );
  const urls = uris.filter((u): u is string => u !== null);
  if (urls.length === 0) return;
  await Image.prefetch(urls, 'disk').catch(() => false);
}
