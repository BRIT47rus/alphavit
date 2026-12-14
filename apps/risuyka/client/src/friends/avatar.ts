/**
 * Аватарки участников: эмодзи или загруженная картинка.
 *
 * Картинки хранятся на сервере отдельными файлами, а в состоянии комнаты
 * идёт только «img:<версия>» — polling не тащит килобайты. Браузер тянет
 * картинку один раз и кеширует по неизменяемому URL.
 */

/** Готовые аватарки — просто и без загрузки файлов. */
export const AVATAR_EMOJI = [
  '🐱', '🐶', '🦊', '🐼', '🐸', '🦄',
  '🐯', '🐨', '🐰', '🦁', '🐷', '🐙',
] as const;

export function isImageAvatar(avatar: string | null | undefined): boolean {
  return !!avatar && (avatar.startsWith('img:') || avatar.startsWith('data:image/'));
}

/** URL картинки-аватара (или null, если аватар — эмодзи/пусто). */
export function avatarImageUrl(
  code: string,
  playerId: string,
  avatar: string | null | undefined
): string | null {
  if (!avatar || !isImageAvatar(avatar)) return null;
  const version = avatar.slice(4);
  if (!version) return null;
  return `/risuika/api/avatar.php?code=${encodeURIComponent(code)}&p=${encodeURIComponent(
    playerId
  )}&v=${encodeURIComponent(version)}`;
}

/**
 * Файл → квадратная картинка 96×96 (JPEG).
 * Маленькая байт-цена: ~3–5 КБ, сервер принимает до 40 КБ.
 */
export async function fileToAvatar(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('not_image');
  }

  const bitmap = await loadBitmap(file);
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no_canvas');

  // Кроп «по центру»: лицо/середина картинки остаётся в кадре.
  const scale = Math.max(size / bitmap.width, size / bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height);

  if ('close' in bitmap && typeof bitmap.close === 'function') bitmap.close();

  return canvas.toDataURL('image/jpeg', 0.72);
}

type BitmapLike = { width: number; height: number; close?: () => void };

async function loadBitmap(file: File): Promise<BitmapLike & CanvasImageSource> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file);
  }

  // Старые браузеры: через <img> и object URL.
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('bad_image'));
      element.src = url;
    });
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
