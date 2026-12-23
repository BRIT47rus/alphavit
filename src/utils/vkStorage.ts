import { Platform } from 'react-native';
import { IS_VK_BUILD } from '../config/platform';
import { initVkBridge } from './vk';
import { isVkLaunchSession } from './vkLaunch';

/**
 * VK Storage (VKWebAppStorageGet / VKWebAppStorageSet) - облачное хранилище
 * прогресса для VK-сборки. Ключ привязан к user_id, поэтому прогресс
 * синхронизируется между vk.ru и мобильными приложениями ВК (п. 2.3.8 правил
 * VK Mini Apps).
 *
 * Ограничения VK: ключ до 100 символов [a-zA-Z_\-0-9], до 1000 ключей на
 * пользователя, значение - до 4096 БАЙТ, причём превышение не отклоняется,
 * а МОЛЧА обрезается (исторически встречалась обрезка уже на 2236 байта,
 * vk-bridge#226). Поэтому снимок режется на части по UTF-8 байтам с запасом
 * (см. VK_PART_SAFE_BYTES и cloudSave.ts, vkTransport).
 */

type VkBridge = {
  send: (method: string, props?: Record<string, unknown>) => Promise<Record<string, unknown>>;
};

let bridgeInstance: VkBridge | null | undefined;

function getBridge(): VkBridge | null {
  if (bridgeInstance !== undefined) return bridgeInstance;
  bridgeInstance = null;
  if (!IS_VK_BUILD || Platform.OS !== 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    bridgeInstance = (require('@vkontakte/vk-bridge') as { default: VkBridge }).default;
  } catch {
    bridgeInstance = null;
  }
  return bridgeInstance;
}

/**
 * Открыта ли игра как мини-приложение ВК. Флаг залипает на сеанс: после
 * SPA-перехода на `/study` query/hash с `vk_app_id` пропадает, но прогресс
 * должен продолжать синхронизироваться (п. 2.3.8).
 */
export function isVkLaunch(): boolean {
  if (!IS_VK_BUILD || Platform.OS !== 'web') return false;
  return isVkLaunchSession();
}

/** Безопасный размер части снимка в байтах: лимит VK - 4096 байт на значение
 *  с молчаливой обрезкой, исторически обрезало уже на 2236. Берём 2000 -
 *  запас под оба случая; 150 КБ снимка = ~75 частей, лимит 1000 ключей
 *  не задет. */
export const VK_PART_SAFE_BYTES = 2000;

/**
 * Режет строку на части не длиннее maxBytes UTF-8 байт: кириллица - 2 байта
 * на символ, эмодзи - 4. Границы - только по кодовым точкам, суррогатные
 * пары не рвутся. Части соединяются без потерь: parts.join('') === value.
 */
export function splitByUtf8Bytes(value: string, maxBytes: number): string[] {
  // Меньше 4 байт некуда резать (эмодзи-4 не влезет) - отдаём как есть.
  if (maxBytes < 4) return [value];
  const parts: string[] = [];
  let start = 0;
  let used = 0;
  let i = 0;
  while (i < value.length) {
    const code = value.charCodeAt(i);
    const high = code >= 0xd800 && code <= 0xdbff;
    const low = high && i + 1 < value.length ? value.charCodeAt(i + 1) : 0;
    const isPair = high && low >= 0xdc00 && low <= 0xdfff;
    const size = isPair ? 4 : code < 0x80 ? 1 : code < 0x800 ? 2 : 3;
    if (used > 0 && used + size > maxBytes) {
      parts.push(value.slice(start, i));
      start = i;
      used = 0;
    }
    used += size;
    i += isPair ? 2 : 1;
  }
  if (start < value.length) parts.push(value.slice(start));
  return parts;
}

/**
 * VKWebAppInit должен уйти ДО Storage-событий (п. 2.2.1 правил): на мобильных
 * клиентах событие, отправленное до init, молча теряется - тогда бутстрап
 * облака решит, что снимка нет, и новое устройство не восстановит прогресс.
 * Идемпотентно (промис кэшируется в vk.ts); таймаут страхует от клиента,
 * который не отвечает на init, - бутстрап дальше не ждёт.
 */
async function ensureVkInit(): Promise<void> {
  await Promise.race([
    initVkBridge(),
    new Promise<void>((resolve) => {
      setTimeout(resolve, 2500);
    }),
  ]);
}

/** Читает значения ключей; отсутствующий ключ в результате не появляется. */
export async function vkStorageGet(keys: string[]): Promise<Record<string, string>> {
  const bridge = getBridge();
  if (!bridge) throw new Error('vk-bridge-unavailable');
  await ensureVkInit();
  const data = await bridge.send('VKWebAppStorageGet', { keys });
  const list = (data.keys ?? []) as { key: string; value: string }[];
  const result: Record<string, string> = {};
  for (const item of list) result[item.key] = item.value ?? '';
  return result;
}

/** Пустое значение удаляет ключ. */
export async function vkStorageSet(key: string, value: string): Promise<void> {
  const bridge = getBridge();
  if (!bridge) throw new Error('vk-bridge-unavailable');
  await ensureVkInit();
  const data = await bridge.send('VKWebAppStorageSet', { key, value });
  if (data.result !== true) throw new Error('vk-storage-set');
}
