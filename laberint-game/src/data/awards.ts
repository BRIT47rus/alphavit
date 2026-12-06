// ─────────────────────────────────────────────────────────
// Награды «Лабиринтов»: единый список для тоста на поле и полки в альбоме.
//
// Выдаются один раз (grantAward в utils/storage) и остаются навсегда:
// слова в альбоме, рыбки, щиты. Здесь только метаданные - никакой логики.
// ─────────────────────────────────────────────────────────

import type { AwardId } from '../utils/storage';

export type AwardMeta = {
  id: AwardId;
  icon: string;
  title: string;
  sub: string;
};

export const AWARDS: readonly AwardMeta[] = [
  { id: 'words_1', icon: '🌟', title: 'Первая награда!', sub: 'Первое слово собрано' },
  { id: 'words_5', icon: '🥉', title: 'Бронзовая награда!', sub: '5 слов в альбоме' },
  { id: 'words_15', icon: '🥈', title: 'Серебряная награда!', sub: '15 слов в альбоме' },
  { id: 'words_30', icon: '🥇', title: 'Золотая награда!', sub: 'Все слова собраны!' },
  { id: 'fish_10', icon: '🐟', title: 'Рыбный мастер!', sub: 'Собрано 10 рыбок' },
  { id: 'shield_10', icon: '🫧', title: 'Щит-защитник!', sub: 'Собрано 10 щитов' },
  { id: 'stars_4', icon: '🌟', title: 'Золотая звезда!', sub: 'Уровень пройден на 4★' },
  { id: 'streak_7', icon: '🔥', title: 'Неделя подряд!', sub: '7 дней лабиринта дня' },
  { id: 'secrets_10', icon: '🤫', title: 'Кладоискатель!', sub: '10 секретиков в тупиках' },
] as const;

export const AWARD_META: Record<AwardId, AwardMeta> = Object.fromEntries(
  AWARDS.map((a) => [a.id, a]),
) as Record<AwardId, AwardMeta>;
