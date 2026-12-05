import AsyncStorage from '@react-native-async-storage/async-storage';

// ─────────────────────────────────────────────────────────
// Прогресс «Лабиринтов»: отмечает пройденные уровни (по slug буквы).
// Ключи - в неймспейсе @laberint_, не пересекаются с азбукой ни на
// одном домене. Облачный бэкап при веб-издании - бонусный слаг (маленький
// проект/VK - без лишних платформенных правок).
// ─────────────────────────────────────────────────────────

const COMPLETED_KEY = '@laberint_completed';
const DIFFICULTY_KEY = '@laberint_difficulty';
const DOG_ENABLED_KEY = '@laberint_dog_enabled';

export type Difficulty = 'easy' | 'medium';

/** Возврат массива пройденных уровней (slug букв). Пустой от пустых. */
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
    // Прогресс не критичен: игра не должна падать из-за «квоты».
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

export async function loadDogEnabled(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(DOG_ENABLED_KEY);
    if (raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

export async function saveDogEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(DOG_ENABLED_KEY, enabled ? '1' : '0');
  } catch {
    // не критично
  }
}
