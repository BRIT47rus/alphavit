import { RSY_REWARDED_DESKTOP_ID, RSY_REWARDED_TOUCH_ID } from './rsyConfig';
import { whenAdsReady } from './rsyBanner';

type RewardOutcome = 'rewarded' | 'closed' | 'unavailable';

/** Таймаут ожидания загрузки не должен прерывать длинный ролик. */
export function showRsyRewarded(): Promise<RewardOutcome> {
  return new Promise(resolve => {
    let done = false;
    let cancel: (() => void) | undefined;
    const finish = (outcome: RewardOutcome) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancel?.();
      resolve(outcome);
    };
    const fail = () => finish('unavailable');
    let timer = setTimeout(fail, 8500);
    cancel = whenAdsReady(manager => {
      if (done || document.hidden) { fail(); return; }
      const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      clearTimeout(timer);
      timer = setTimeout(fail, 20000);
      manager.render({
        blockId: touch ? RSY_REWARDED_TOUCH_ID : RSY_REWARDED_DESKTOP_ID,
        type: 'rewarded',
        platform: touch ? 'touch' : 'desktop',
        onRender: data => {
          if (done) return;
          if (data?.isEmpty) { fail(); return; }
          clearTimeout(timer);
          timer = setTimeout(fail, 180000);
        },
        onError: fail,
        onRewarded: earned => finish(earned === true ? 'rewarded' : 'closed'),
      });
    }, fail);
  });
}
