import { Platform } from 'react-native';
import { RSY_BLOCK_ID, RSY_HOST } from './rsyConfig';

type YaAdvManager = { render: (options: { blockId: string; renderTo: string }) => void };
type YaWindow = {
  yaContextCb?: (() => void)[];
  Ya?: { Context?: { AdvManager?: YaAdvManager } };
};

/** Блок РСЯ показывается только в веб-версии на собственном домене игры. */
export function isRsyEnabled(): boolean {
  return Platform.OS === 'web' && window.location.hostname === RSY_HOST;
}

/** Ставит вызов блока в очередь загрузчика РСЯ (загрузчик - в `+html.tsx`). */
export function renderRsyBlock(renderTo: string, blockId: string = RSY_BLOCK_ID): void {
  const w = window as unknown as YaWindow;
  w.yaContextCb = w.yaContextCb || [];
  w.yaContextCb.push(() => {
    w.Ya?.Context?.AdvManager?.render({ blockId, renderTo });
  });
}
