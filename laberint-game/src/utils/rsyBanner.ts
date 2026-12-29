import { isGameSite, RSY_BLOCK_ID } from './rsyConfig';

type Manager = { render(options: {
  blockId: string;
  renderTo: string;
} | {
  blockId: string;
  type: 'rewarded';
  platform: 'touch' | 'desktop';
  onRender: (data: { isEmpty?: boolean }) => void;
  onRewarded: (earned: boolean) => void;
  onError: () => void;
}): void };

type AdWindow = Window & {
  __mazeLoadAds?: () => void;
  yaContextCb?: (() => void)[];
  Ya?: { Context?: { AdvManager?: Manager } };
};

export const isRsyEnabled = isGameSite;

// Макет для локальной проверки вёрстки. Никогда не загружает SDK.
export const previewBanners = typeof window !== 'undefined' && window.self === window.top &&
  ['localhost', '127.0.0.1'].includes(window.location?.hostname) &&
  new URLSearchParams(window.location.search).get('ads') === 'preview';

export function whenAdsReady(callback: (manager: Manager) => void, fail: () => void) {
  if (!isGameSite()) { fail(); return; }
  const w = window as AdWindow;
  let active = true;
  const deliver = () => {
    if (!active) return;
    active = false;
    try {
      const manager = w.Ya?.Context?.AdvManager;
      if (manager) callback(manager);
      else fail();
    } catch { fail(); }
  };
  try {
    if (w.Ya?.Context?.AdvManager) deliver();
    else {
      (w.yaContextCb ??= []).push(deliver);
      w.__mazeLoadAds?.();
    }
  } catch { active = false; fail(); }
  return () => {
    if (!active) return;
    active = false;
    // Если загрузчик заблокирован, убираем из собственной очереди ссылку на DOM.
    const queue = w.yaContextCb;
    if (Array.isArray(queue)) {
      const index = queue.indexOf(deliver);
      if (index >= 0) queue.splice(index, 1);
    }
  };
}

export function renderRsyBlock(renderTo: string, blockId: string = RSY_BLOCK_ID) {
  const node = document.getElementById(renderTo);
  return whenAdsReady(manager => {
    if (!node?.isConnected || !node.getClientRects().length || document.getElementById(renderTo) !== node) return;
    manager.render({ blockId, renderTo });
  }, () => {});
}
