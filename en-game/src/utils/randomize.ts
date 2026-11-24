// Общие генераторы случайных выборок (Фишер–Йейтс). Разнесено из экранов
// match3/memory/missing-letter/build-word/build-sentence/game (2026-11-09):
// тела функций были идентичны в 6 местах, поведение не изменено.

// Равномерное случайное перемешивание: вариант sort(() => Math.random() - 0.5)
// перемешивает со смещением. Возвращает новый массив, исходный не меняет.
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Равномерная случайная выборка count элементов из пула без повторов.
// keyOf — дедупликация по ключу (например, 🏠 и 🏡 оба «Дом» — им вместе не место).
export function pickRandomSet<T>(pool: readonly T[], count: number, keyOf?: (item: T) => string): T[] {
  const shuffled = shuffle(pool);
  if (!keyOf) return shuffled.slice(0, count);
  const seen = new Set<string>();
  const picked: T[] = [];
  for (const item of shuffled) {
    const key = keyOf(item);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(item);
    if (picked.length === count) break;
  }
  return picked;
}
