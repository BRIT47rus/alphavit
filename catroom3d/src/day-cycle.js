// Время берём с устройства. Границы сна котёнка остаются в 7:00 и 20:00,
// но свет меняется постепенно в течение двух часов вокруг каждой границы.
export function dayCycle(time, now = new Date()) {
  const weights = { morning: 0, day: 0, evening: 0, night: 0 };
  if (Object.hasOwn(weights, time)) {
    weights[time] = 1;
    return { phase: time, weights };
  }
  const hour = now.getHours() + now.getMinutes() / 60;
  for (const [end, from, to] of [
    [8, 'night', 'morning'],
    [11, 'morning', 'day'],
    [18.5, 'day', 'evening'],
    [21, 'evening', 'night'],
  ]) {
    if (hour >= end) continue;
    const u = Math.max(0, (hour - end + 2) / 2);
    weights[to] = u * u * (3 - 2 * u);
    weights[from] = 1 - weights[to];
    return { phase: u < .5 ? from : to, weights };
  }
  weights.night = 1;
  return { phase: 'night', weights };
}
