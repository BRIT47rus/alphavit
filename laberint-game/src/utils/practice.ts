/** Храним только счётчики по изученным буквам и слогам на этом устройстве. */
export const PRACTICE_KEY = '@laberint_practice';
export const PRACTICE_SWITCH = '@laberint_practice_enabled';
type Entry = { first: number; help: number; due: number; last: number };
export type Practice = { byUnit: Record<string, Entry>; streak: number; total: number };
export type Question = { target: string; tiles: string[]; review: boolean };

export function emptyPractice(): Practice {
  return { byUnit: {}, streak: 0, total: 0 };
}
const count = (n: unknown) => Number.isSafeInteger(n) && Number(n) > 0 ? Math.min(Number(n), 10000000) : 0;

export function readPractice(saved: string | null): Practice {
  const clean = emptyPractice();
  if (!saved) return clean;
  try {
    const raw = JSON.parse(saved);
    for (const [unit, data] of Object.entries(raw?.byUnit ?? {})) {
      if (!/^[А-ЯЁ]{1,5}$/.test(unit) || !data || typeof data !== 'object') continue;
      const item = data as Partial<Entry>;
      const first = count(item.first);
      const help = count(item.help);
      if (first + help === 0) continue;
      clean.byUnit[unit] = { first, help, due: Math.min(2, count(item.due)), last: count(item.last) };
      clean.total += first + help;
    }
    clean.streak = Math.min(count(raw?.streak), clean.total);
  } catch { return emptyPractice(); }
  return clean;
}

export function recordAnswer(stats: Practice, unit: string, right: boolean): Practice {
  const old = stats.byUnit[unit] ?? { first: 0, help: 0, due: 0, last: 0 };
  const last = stats.total + 1;
  return {
    total: last, streak: right ? stats.streak + 1 : 0,
    byUnit: { ...stats.byUnit, [unit]: {
      first: old.first + (right ? 1 : 0),
      help: old.help + (right ? 0 : 1),
      due: right ? Math.max(0, old.due - 1) : 2,
      last,
    } },
  };
}

export function reviewQueue(stats: Practice) {
  return Object.keys(stats.byUnit).filter(k => stats.byUnit[k]!.due > 0)
    .sort((a, b) => stats.byUnit[a]!.last - stats.byUnit[b]!.last);
}

export function makeQuestion(stats: Practice, word: string, syllables: string[], level: number,
  easy: boolean, preferSyllable: boolean, recorded: (s: string) => boolean): Question {
  const letters = Array.from(new Set(word.toUpperCase())).filter(recorded);
  const chunks = syllables.filter(s => s.length > 1 && s.length <= 4 && recorded(s));
  const pending = reviewQueue(stats).find(recorded);
  // Сложную карточку повторяем через раунд с новым набором вариантов.
  // После первой ошибки — сразу в следующем лабиринте.
  const review = !!pending && (stats.streak === 0 || stats.total - stats.byUnit[pending]!.last >= 1);
  const seed = level * 17 + stats.total;
  const pool = (preferSyllable || stats.total % 2 === 1) && chunks.length ? chunks : letters;
  const target = review ? pending : pool[stats.total % pool.length] ?? 'А';
  const syllable = target.length > 1;
  const other = syllable ? ['МА','КО','ЛА','СО','ТИ','БА','ЛЁ','КА','ША'] : [...'АОРТМНСУЖКЛШ'];
  const candidates = [...new Set([...(syllable ? chunks : letters), ...other.slice(seed % other.length), ...other])]
    .filter(x => x !== target && recorded(x));
  const size = easy || stats.streak < 2 ? 2 : 3;
  const tiles = candidates.slice(0, size - 1);
  const previous = stats.byUnit[target]?.last ?? 0;
  tiles.splice((level * 13 + Math.floor(stats.total / 2) + previous) % size, 0, target);
  return { target, tiles, review };
}
