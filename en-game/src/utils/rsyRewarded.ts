import { RSY_REWARDED_DESKTOP_ID, RSY_REWARDED_TOUCH_ID } from './rsyConfig';

type RewardOutcome = 'rewarded' | 'closed' | 'unavailable';

type YaRewardedWindow = {
  yaContextCb?: (() => void)[];
  Ya?: {
    Context?: {
      AdvManager?: {
        render: (options: {
          blockId: string;
          type: 'rewarded';
          platform: 'desktop' | 'touch';
          onRewarded: (isRewarded: boolean) => void;
        }) => void;
      };
    };
  };
};

/** Таймаут на случай, если блок не отрисовался (сеть, блокировщик, нет показа). */
const RSY_REWARDED_TIMEOUT_MS = 20000;

/**
 * Показывает Rewarded-блок РСЯ (полноэкранная реклама, награда - по
 * onRewarded(true)). Блок вызывается только из явного нажатия кнопки.
 */
export function showRsyRewarded(): Promise<RewardOutcome> {
  return new Promise((resolve) => {
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const w = window as unknown as YaRewardedWindow;
    let done = false;
    const finish = (outcome: RewardOutcome) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(outcome);
    };
    const timer = setTimeout(() => finish('unavailable'), RSY_REWARDED_TIMEOUT_MS);

    w.yaContextCb = w.yaContextCb || [];
    w.yaContextCb.push(() => {
      const adv = w.Ya?.Context?.AdvManager;
      if (!adv) {
        finish('unavailable');
        return;
      }
      adv.render({
        blockId: touch ? RSY_REWARDED_TOUCH_ID : RSY_REWARDED_DESKTOP_ID,
        type: 'rewarded',
        platform: touch ? 'touch' : 'desktop',
        onRewarded: (isRewarded: boolean) => finish(isRewarded ? 'rewarded' : 'closed'),
      });
    });
  });
}
