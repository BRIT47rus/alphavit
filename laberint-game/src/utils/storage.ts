import AsyncStorage from '@react-native-async-storage/async-storage';

// ─────────────────────────────────────────────────────────
// Прогресс «Лабиринтов»: множество пройденных уровней (по slug буквы).
// Ключи - с префиксом @laberint_, не пересекаются с азбукой на том же
// домене. Облачных сохранений пока нет (Яндекс/VK - будущие платформы).
// ─────────────────────────────────────────────────────────

const COMPLETED_KEY = '@laberint_completed';
const DIFFICULTY_KEY = '@laberint_difficulty';

export type Difficulty = 'easy' | 'medium';

/** Прочитать список пройденных уровней (slug букв). Ошибки → пусто. */
export async function loadCompleted(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(COMPLETED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === 'string');
  } catch {
    return [];
  }
}

/** Отметить уровень пройденным (идемпотентно). */
export async function markCompleted(slug: string): Promise<void> {
  try {
    const current = await loadCompleted();
    if (current.includes(slug)) return;
    await AsyncStorage.setItem(COMPLETED_KEY, JSON.stringify([...current, slug]));
  } catch {
    // Прогресс не критичен: игра не должна падать из-за хранилища.
  }
}

export async function loadDifficulty(): Promise<Difficulty> {
  try {
    const raw = await AsyncStorage.getItem(DIFFICULTY_KEY);
    return raw === 'easy' ? 'easy' : 'medium';
  } catch {
    return 'medium';
  }
}

export async function saveDifficulty(difficulty: Difficulty): Promise<void> {
  try {
    await AsyncStorage.setItem(DIFFICULTY_KEY, difficulty);
  } catch {
    // не критично
  }
}
