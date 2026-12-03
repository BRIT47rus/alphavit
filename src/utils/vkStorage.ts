import { Platform } from 'react-native';
import { IS_VK_BUILD } from '../config/platform';

/**
 * VK Storage (VKWebAppStorageGet / VKWebAppStorageSet) - облачное хранилище
 * прогресса для VK-сборки. Ключ привязан к user_id, поэтому прогресс
 * синхронизируется между vk.ru и мобильными приложениями ВК.
 *
 * Ограничения VK: ключ до 100 символов [a-zA-Z_\-0-9], значение - до 4096
 * символов, до 1000 ключей на пользователя. Поэтому снимок режется на части
 * (см. cloudSave.ts, vkTransport).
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

/** Открыта ли игра как мини-приложение ВК: в адресе есть `vk_app_id`. */
export function isVkLaunch(): boolean {
  if (!IS_VK_BUILD || Platform.OS !== 'web') return false;
  if (typeof window === 'undefined' || !window.location) return false;
  const re = /(?:^|[?#&])vk_app_id=/;
  return re.test(window.location.search) || re.test(window.location.hash);
}

/** Читает значения ключей; отсутствующий ключ в результате не появляется. */
export async function vkStorageGet(keys: string[]): Promise<Record<string, string>> {
  const bridge = getBridge();
  if (!bridge) throw new Error('vk-bridge-unavailable');
  const data = await bridge.send('VKWebAppStorageGet', { keys });
  const list = (data.keys ?? []) as Array<{ key: string; value: string }>;
  const result: Record<string, string> = {};
  for (const item of list) result[item.key] = item.value ?? '';
  return result;
}

/** Пустое значение удаляет ключ. */
export async function vkStorageSet(key: string, value: string): Promise<void> {
  const bridge = getBridge();
  if (!bridge) throw new Error('vk-bridge-unavailable');
  const data = await bridge.send('VKWebAppStorageSet', { key, value });
  if (data.result !== true) throw new Error('vk-storage-set');
}
