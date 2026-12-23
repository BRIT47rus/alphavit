import AsyncStorage from '@react-native-async-storage/async-storage';
import { getStars, spendStars } from './storage';
import { scheduleCloudSync } from './cloudSave';

const UNLOCKS_KEY = '@alphabet_game_unlocks';
const DAILY_AD_UNLOCK_KEY = '@alphabet_daily_ad_unlock';

// ─── Список премиум-игр ─────────────────────────────────
// Эти игры недоступны без открытия за звёзды или за рекламу.
// 2026-11-18: добавлены «Кубики Зайцева» и «Найди и покажи» (решение
// владельца - сделать их премиум-играми; меню/модалка подхватывают
// автоматически: карточка закрыта по списку PREMIUM_GAMES в isGameUnlocked).
export const PREMIUM_GAMES: string[] = [
  // «Сказки по слогам» (2026-12-22): доступ за видео, звёзды или подписку
  'skazki-po-slogam',
  // «Пароль из первых букв», «Пароль из слогов», «Гласный или согласный?» (2026-12-22):
  // доступ за видео, звёзды или подписку, как остальные премиум-игры
  'logopediya-parol-bukv',
  'logopediya-parol-slogi',
  'logopediya-glasnye-soglasnye',
  'match3',
  'memory',
  'build-word',
  'missing-letter',
  'trace-letter',
  'zaitsev-cubes',
  'spot-it',
  // «Раскраски» (решение владельца 2026-11-27): доступ за видео или за звёзды
  'coloring',
  // «Тренажер» (2026-11-28): вход за видео или за звёзды; после каждого раунда
  // - отдельный гейт продолжения (TRAINER_ROUND_STARS, см. utils/trainer.ts)
  'trainer',
  // «Поезд слов» (2026-12-08, решение владельца): доступ за видео, звёзды
  // или подписку - как «Собери слово»
  'word-train',
  // «Ребусы» (2026-12-15, решение владельца): доступ за видео, звёзды или
  // подписку - как остальные премиум-игры
  'rebus',
  // «Тянем дорожку» (2026-12-15): тренажёр слияния слогов - премиум,
  // как остальные карточки «Учимся»
  'dorozhka',
  // «Паровозик звуков» (2026-12-15): как «Тянем дорожку» - карточка «Учимся»
  'parovozik-zvukov',
];

// ─── Настройки цен ──────────────────────────────────────
export const STAR_UNLOCK_COST = 30; // Звёзд за одну игру
// 2026-11-18: срок за звёзды уравнен с видео - 1 день (было 3, решение
// владельца). Единственный источник срока: тексты PremiumLockModal и формула
// expiresAt ниже читают эту константу. Старые разблокировки на 3 дня не
// сбрасываются - доживают до истечения (unlockGameWithStars продлевает от
// текущей даты окончания, поэтому смешанных TTL-конфликтов нет).
export const STAR_UNLOCK_DAYS = 1; // На сколько дней за звёзды
export const AD_UNLOCK_DAYS = 1; // На сколько дней за рекламу

// ─── Типы ───────────────────────────────────────────────
type UnlocksMap = {
  [gameId: string]: number; // timestamp (ms), до которого открыта игра
};

type DailyAdUnlock = {
  lastDate: string; // YYYY-MM-DD - когда последний раз использовали
  gameId: string; // какую игру открыли
};

// ─── Хелпер: сегодняшняя дата ───────────────────────────
function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ─── Временные открытия (за звёзды или за рекламу) ──────
export async function getUnlocks(): Promise<UnlocksMap> {
  try {
    const raw = await AsyncStorage.getItem(UNLOCKS_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

/** Возвращает timestamp, до которого открыта игра, или null */
export async function getGameUnlockExpiry(gameId: string): Promise<number | null> {
  const unlocks = await getUnlocks();
  const ts = unlocks[gameId];
  if (!ts) return null;
  if (ts < Date.now()) return null; // уже истёк
  return ts;
}

/** Проверяет, доступна ли игра (премиум или нет) */
// Замок premium-игр: открыть за звёзды или после просмотра видео.
// Был выключен 2026-11-26 на время подключения Rewarded РСЯ; включён обратно.
export const PREMIUM_GATE_ENABLED = true;

export async function isGameUnlocked(gameId: string): Promise<boolean> {
  // Dev-сборки (2026-12-10, QA RuStore): замок снят - владелец проверяет
  // ВСЕ игры без видео/звёзд/подписки. В релиз __DEV__ = false, ветка мертва.
  if (__DEV__) return true;
  if (!PREMIUM_GATE_ENABLED) return true;
  if (!PREMIUM_GAMES.includes(gameId)) return true;
  const expiry = await getGameUnlockExpiry(gameId);
  return expiry !== null;
}

// ─── Открытие за звёзды ─────────────────────────────────
/**
 * Открывает игру за звёзды.
 * Если игра уже открыта - продлевает срок от текущей даты окончания.
 */
export async function unlockGameWithStars(
  gameId: string,
): Promise<{ success: boolean; error?: string; expiresAt?: number }> {
  if (!PREMIUM_GAMES.includes(gameId)) {
    return { success: false, error: 'not_premium' };
  }

  const current = await getStars();
  if (current < STAR_UNLOCK_COST) {
    return { success: false, error: 'not_enough_stars' };
  }

  // Списываем звёзды
  await spendStars(STAR_UNLOCK_COST);

  const unlocks = await getUnlocks();
  const existingExpiry =
    unlocks[gameId] && unlocks[gameId] > Date.now() ? unlocks[gameId] : Date.now();
  const newExpiry = existingExpiry + STAR_UNLOCK_DAYS * 24 * 60 * 60 * 1000;
  unlocks[gameId] = newExpiry;

  await AsyncStorage.setItem(UNLOCKS_KEY, JSON.stringify(unlocks));
  scheduleCloudSync();

  return { success: true, expiresAt: newExpiry };
}

// ─── Открытие за рекламу ────────────────────────────────
/**
 * Открывает игру на 1 день после просмотра рекламы.
 * Вызывается ПОСЛЕ успешного показа рекламы.
 */
export async function unlockGameWithAd(
  gameId: string,
): Promise<{ success: boolean; error?: string; expiresAt?: number }> {
  if (!PREMIUM_GAMES.includes(gameId)) {
    return { success: false, error: 'not_premium' };
  }

  const unlocks = await getUnlocks();
  const existingExpiry =
    unlocks[gameId] && unlocks[gameId] > Date.now() ? unlocks[gameId] : Date.now();
  const newExpiry = existingExpiry + AD_UNLOCK_DAYS * 24 * 60 * 60 * 1000;
  unlocks[gameId] = newExpiry;

  await AsyncStorage.setItem(UNLOCKS_KEY, JSON.stringify(unlocks));
  scheduleCloudSync();

  return { success: true, expiresAt: newExpiry };
}

// ─── Ежедневная «бесплатная игра за видео» ──────────────
/**
 * Проверяет, использовал ли пользователь сегодня
 * ежедневный бесплатный просмотр рекламы для открытия игры.
 */
export async function getDailyAdUnlockStatus(): Promise<{
  usedToday: boolean;
  gameId: string | null;
}> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_AD_UNLOCK_KEY);
    if (!raw) return { usedToday: false, gameId: null };
    const data: DailyAdUnlock = JSON.parse(raw);
    if (data.lastDate === todayStr()) {
      return { usedToday: true, gameId: data.gameId };
    }
    return { usedToday: false, gameId: null };
  } catch {
    return { usedToday: false, gameId: null };
  }
}

/**
 * Отмечает, что сегодня ежедневный просмотр уже использован.
 * Вызывается после успешного unlockGameWithAd через ежедневный бонус.
 */
export async function markDailyAdUnlock(gameId: string): Promise<void> {
  const data: DailyAdUnlock = {
    lastDate: todayStr(),
    gameId,
  };
  await AsyncStorage.setItem(DAILY_AD_UNLOCK_KEY, JSON.stringify(data));
  scheduleCloudSync();
}

// ─── Форматирование времени ─────────────────────────────
/** Форматирует дату окончания: "3 дн.", "2 ч.", "меньше часа" */
export function formatUnlockTime(expiresAt: number): string {
  const diff = expiresAt - Date.now();
  if (diff <= 0) return 'истёк';

  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const minutes = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));

  if (days >= 1) return `${days} дн.`;
  if (hours >= 1) return `${hours} ч.`;
  if (minutes >= 1) return `${minutes} мин.`;
  return 'меньше минуты';
}
