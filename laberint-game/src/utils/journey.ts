import AsyncStorage from '@react-native-async-storage/async-storage';
import { ymReachGoal } from './metrikaGame';
import { JOURNEY_KEY, addJourneyWin, readJourney } from './journeyPlan';

// Записи проходят в порядке побед, даже если на экран карты вернулись сразу.
let pending = Promise.resolve();
export function recordJourneyWin(level: number) {
  const date = new Date();
  pending = pending.then(async () => {
    const before = readJourney(await AsyncStorage.getItem(JOURNEY_KEY), date);
    const after = addJourneyWin(before, level);
    if (before === after) return;
    await AsyncStorage.setItem(JOURNEY_KEY, JSON.stringify(after));
    after.stamps.forEach((value, i) => {
      if (value !== before.stamps[i]) ymReachGoal('journey_stamp', { world: i + 1, period: i < 5 ? 'day' : 'week' });
    });
  }).catch(() => { /* Недоступное хранилище не прерывает победу. */ });
  return pending;
}

export async function loadJourney() {
  await pending;
  return readJourney(await AsyncStorage.getItem(JOURNEY_KEY));
}
