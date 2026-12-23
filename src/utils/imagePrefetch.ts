import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
import { Platform } from 'react-native';
import { CATEGORY_ICONS } from './categoryIcons';
import { VIDEO_POSTERS } from './videoPosters';
import { MENU_LOGO } from './menuLogo';

/**
 * Предзагрузка критичных картинок главного меню (Task «Долгая загрузка медиа»).
 *
 * Проблема: до попадания в HTTP/DOM-кэш логотипы игр рисуются плейсхолдером
 * (было - «дырой»), особенно на медленной сети в iframe Яндекса. Решение:
 * сразу после boot, параллельно с Game Ready, скачиваем URL картинок в кэш
 * expo-image (`Image.prefetch`) - браузер кладёт их в HTTP-кэш, и первый
 * рендер меню рисует картинки уже из кэша.
 *
 * Не отменяет `router.prefetch` (тот греет код-чанки экранов, правило 15);
 * это дополнение про сами растровые ассеты.
 *
 * Ошибки глотаем: предзагрузка - оптимизация, старт игры от неё не зависит.
 */

// 16 логотипов игровых кнопок (тот же список, что GAMES в src/data/menuGames.ts)
const GAME_LOGOS: number[] = [
  require('../../assets/images/logos/study.webp'),
  require('../../assets/images/logos/bubbles-logo.webp'),
  require('../../assets/images/logos/match3-logo.webp'),
  require('../../assets/images/logos/game.webp'),
  require('../../assets/images/logos/build-word.webp'),
  require('../../assets/images/logos/build-sentence.webp'),
  require('../../assets/images/logos/missing-letter-logo.webp'),
  require('../../assets/images/logos/memory-logo.webp'),
  require('../../assets/images/logos/trace-letter.webp'),
  require('../../assets/images/logos/snake.webp'),
  require('../../assets/images/logos/mosaic.webp'),
  require('../../assets/images/logos/zaitsev.webp'),
  require('../../assets/images/logos/spot.webp'),
  require('../../assets/images/logos/draw-letter.webp'),
  require('../../assets/images/logos/piano.webp'),
  require('../../assets/images/logos/paints-logo.webp'), // «Раскраски» (2026-11-27)
  require('../../assets/images/logos/trainer.webp'), // «Тренажер» (2026-11-28)
  require('../../assets/images/logos/word-train.webp'), // «Поезд слов» (2026-12-08)
  require('../../assets/images/logos/rebus.webp'), // «Ребусы» (2026-12-15)
  require('../../assets/images/logos/dorozhka.webp'), // «Тянем дорожку» (2026-12-15)
  require('../../assets/images/logos/parovozik-zvukov.webp'), // «Паровозик звуков» (2026-12-15)
  // «Логопедия и игры с буквами» (2026-12-22, web-only RU): обложки 9 мини-игр
  require('../../assets/images/logos/logopediya-bukvy.webp'),
  require('../../assets/images/logos/logopediya-parol-bukv.webp'),
  require('../../assets/images/logos/logopediya-parol-slogi.webp'),
  require('../../assets/images/logos/logopediya-volshebnaya-bukva.webp'),
  require('../../assets/images/logos/logopediya-kruzhochki.webp'),
  require('../../assets/images/logos/logopediya-glasnye-soglasnye.webp'),
  require('../../assets/images/logos/logopediya-pervyj-zvuk.webp'),
  require('../../assets/images/logos/logopediya-tverdye-myagkie.webp'),
  require('../../assets/images/logos/logopediya-volshebnaya-mozaika.webp'),
  // laberint-logo.webp и wake-letter.webp НЕ греем: карточки в меню нет
  // («Лабиринты» скрыты, «Разбуди букву» живёт в тренажёре - решение
  // владельца 2026-12-07); вернём карточку - вернуть и сюда.
];

// 4 логотипа карточек категорий (тот же список, что CATEGORY_LOGOS в index.tsx)
const CATEGORY_LOGOS: number[] = [
  CATEGORY_ICONS.study,
  CATEGORY_ICONS.play,
  CATEGORY_ICONS.read,
  CATEGORY_ICONS.trophies,
].filter((m): m is number => typeof m === 'number');

// Лого шапки меню (владелец 2026-11-09: единственный не-webp). Web -
// публичный URL /main-logo.png: он уже предзагружен сплэшем (<link
// rel=preload> из +html), prefetch здесь попадает в HTTP-кэш мгновенно;
// assets-дубль из бандла больше не греем (до 2026-12-04 качался дважды).
const MAIN_LOGO: number | { uri: string } = MENU_LOGO;

function resolveUri(asset: Asset): string | null {
  // native: локальный файл бандла; web: URL под dist/assets
  return asset.localUri ?? asset.uri ?? null;
}

/** Скачивает критичные картинки меню в кэш expo-image. Вызывать один раз после boot.
 * `onOne(ok)` - прогресс по каждой картинке (блокирующий splash считает файлы). */
export async function preloadMenuImages(onOne?: (ok: boolean) => void): Promise<void> {
  const modules = [...GAME_LOGOS, ...CATEGORY_LOGOS, MAIN_LOGO];
  await preloadImageAssets(modules, onOne);
}

/**
 * Постеры видео (38 webp, 591 КБ суммарно): 33 буквенных для /study и 5
 * событийных (welcome/реакции/wink). Раньше постер скачивался ТОЛЬКО в момент
 * тапа по букве - на холодном кэше он появлялся через сетевой раундтрип, и
 * из-под него был виден тёмный VideoView. Качаем пачкой после boot, параллельно
 * с остальными фон-загрузками; ошибки глотаются.
 */
export async function preloadVideoPosters(): Promise<void> {
  try {
    await preloadImageAssets(Object.values(VIDEO_POSTERS));
  } catch {
    // постеры лениво качнутся по тапу - как раньше
  }
}

/** Обобщённая пачка картинок в кэш expo-image (Tier 1/3 медиа-пайплайна):
 * resolve URI через expo-asset и `Image.prefetch(urls, 'disk')`.
 * Модуль ассета в бандле: number (native), string-URI или дескриптор {uri} (web).
 * `onOne(ok)` - по каждому модулю: URI резолвнулся (скачали/уже был) - ok=true. */
export async function preloadImageAssets(
  modules: readonly (number | string | { uri: string })[],
  onOne?: (ok: boolean) => void,
): Promise<void> {
  const uris = await Promise.all(
    modules.map(async (m) => {
      try {
        // дескриптор-«картинки» в бандле шире референсного типа fromModule:
        // расширяем до {uri} без width/height - Asset.fromModule на web
        // резолвит строкой-URI (реально передаётся строка/число).
        const mod = m as number | string | { uri: string; width: number; height: number };
        const asset = Asset.fromModule(mod);
        if (!asset.downloaded) {
          await asset.downloadAsync().catch(() => null);
        }
        const uri = resolveUri(asset);
        onOne?.(uri !== null);
        return uri;
      } catch {
        onOne?.(false);
        return null;
      }
    }),
  );
  const urls = uris.filter((u): u is string => u !== null);
  if (urls.length === 0) return;
  await Image.prefetch(urls, 'disk').catch(() => false);
}

/**
 * Пачка видео (mp4-петли) в кэш. На native - Asset.fromModule + downloadAsync
 * (файл ложится в кэш устройства). На web - САМОСТОЯТЕЛЬНЫЙ fetch: в
 * expo-asset на web `downloadAsync` - no-op (возвращает URL, ничего не качая),
 * поэтому без явного fetch mp4 при входе не запрашиваются вовсе, и <video>
 * (этап B) стартовал бы с сетевого ожидания. fetch + blob докачивает тело
 * целиком - браузер кладёт его в HTTP-кэш, откуда его берёт <video>.
 * `onOne(ok)` - по каждому модулю (прогресс-колбэк гейта маршрута).
 */
export async function preloadVideoAssets(
  modules: readonly (number | string | { uri: string })[],
  onOne?: (ok: boolean) => void,
): Promise<void> {
  await Promise.all(
    modules.map(async (m) => {
      try {
        // дескриптор-«видео» в бандле шире референсного типа fromModule -
        // расширяем до {uri} без width/height (как в preloadImageAssets).
        const asset = Asset.fromModule(m as number | string | { uri: string; width: number; height: number });
        if (!asset.downloaded) {
          if (Platform.OS === 'web') {
            // web: downloadAsync no-op - качаем сами (см. docstring выше).
            const uri = resolveUri(asset);
            if (uri) {
              const resp = await fetch(uri).catch(() => null);
              if (resp?.ok) await resp.blob().catch(() => null);
              onOne?.(resp?.ok === true);
            } else {
              onOne?.(false);
            }
            return;
          }
          await asset.downloadAsync().catch(() => null);
        }
        onOne?.(resolveUri(asset) !== null);
      } catch {
        onOne?.(false);
      }
    }),
  );
}
