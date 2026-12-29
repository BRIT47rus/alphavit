import { isRsyEnabled } from './rsyBanner';
import { showRsyRewarded } from './rsyRewarded';
import { pauseAudio, resumeAudio } from './audioEngine';

let showing = false;
let rewardedAt = -Infinity;
export const REWARD_INTERVAL_MS = 90_000;

// Повторно предлагать ролик сразу после получения бонуса не стоит.
// Отказ и сбой сети не включают таймер.
export function rewardAvailable() {
  return !showing && Date.now() - rewardedAt >= REWARD_INTERVAL_MS;
}

export type AdResult = {
  success: boolean;
  error?: 'closed' | 'unavailable';
};

export async function showRewardedAd(): Promise<AdResult> {
  if (!rewardAvailable() || !isRsyEnabled()) return { success: false, error: 'unavailable' };
  showing = true;
  try {
    pauseAudio('ad');
    const outcome = await showRsyRewarded();
    if (outcome !== 'rewarded') return { success: false, error: outcome };
    rewardedAt = Date.now();
    return { success: true };
  } catch {
    return { success: false, error: 'unavailable' };
  } finally {
    showing = false;
    void resumeAudio('ad');
  }
}
