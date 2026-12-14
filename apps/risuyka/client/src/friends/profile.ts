/**
 * Профиль участника на этом устройстве: имя, аватар, цвет кисти.
 * Живёт в localStorage — дети не вводят одно и то же каждый раз.
 */

export interface LocalProfile {
  name: string;
  /** Эмодзи или data-URL картинки (до отправки на сервер). */
  avatar: string;
  /** Цвет кисти по умолчанию. */
  color: string;
}

const PROFILE_KEY = '@risuyka_friends_profile';
const NAME_KEY = '@risuyka_friends_name';

const FALLBACK_NAME = 'Котёнок';

export function loadProfile(): LocalProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalProfile>;
      return {
        name: (parsed.name ?? '').slice(0, 14) || loadLegacyName(),
        avatar: typeof parsed.avatar === 'string' ? parsed.avatar : '',
        color: typeof parsed.color === 'string' ? parsed.color : '',
      };
    }
  } catch {
    // Приватный режим — просто дефолты.
  }

  return { name: loadLegacyName(), avatar: '', color: '' };
}

export function saveProfile(patch: Partial<LocalProfile>): LocalProfile {
  const current = loadProfile();
  const next: LocalProfile = { ...current, ...patch };
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    localStorage.setItem(NAME_KEY, next.name);
  } catch {
    // Не критично: поиграем и без запоминания.
  }
  return next;
}

function loadLegacyName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? FALLBACK_NAME;
  } catch {
    return FALLBACK_NAME;
  }
}
