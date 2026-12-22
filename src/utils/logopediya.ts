/**
 * «Тренажёр. Задания по буквам» (2026-12-22): общие помощники мини-игры.
 * Слоговое деление перенесено 1:1 с showcase/scripts/syllables.mjs, чтобы
 * задания «Сосчитай слоги» и «Прочитай слова» совпадали с рабочими листами.
 */
import type { LogopediyaLetter } from '../data/logopediyaBukvy';

export type LogopediyaTaskId =
  | 'char'
  | 'presence'
  | 'tracepic'
  | 'find'
  | 'position'
  | 'hardsoft'
  | 'trace'
  | 'analysis'
  | 'syllables'
  | 'train'
  | 'maze'
  | 'readwords'
  | 'compose'
  | 'self';

export function logopediyaTasks(b: LogopediyaLetter): LogopediyaTaskId[] {
  return [
    'char',
    'presence',
    'tracepic',
    'find',
    'position',
    ...(b.hardSoft ? (['hardsoft'] as LogopediyaTaskId[]) : []),
    'trace',
    'analysis',
    'syllables',
    'train',
    'maze',
    'readwords',
    'compose',
    'self',
  ];
}

/** Задания-визитки без проверки: «Далее» доступна сразу. */
export function isLogopediyaInfoTask(id: LogopediyaTaskId): boolean {
  return id === 'char' || id === 'tracepic';
}

const VOWELS = new Set(['а', 'е', 'ё', 'и', 'о', 'у', 'ы', 'э', 'ю', 'я']);
const SIGNS = new Set(['й', 'ь', 'ъ']);

const graphemes = (s: string): string[] => {
  const out: string[] = [];
  for (const ch of s) {
    if (/[\u0300-\u036f\u0483-\u0489]/.test(ch) && out.length > 0) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
};

export function syllabifyChunk(chunk: string): string {
  return chunk
    .split('-')
    .map((part) => {
      const w = graphemes(part);
      const vi: number[] = [];
      w.forEach((ch, i) => {
        if (VOWELS.has(ch[0])) vi.push(i);
      });
      if (vi.length <= 1) return part;
      const bounds: number[] = [];
      for (let k = 0; k < vi.length - 1; k += 1) {
        const a = vi[k];
        const b = vi[k + 1];
        const cluster: number[] = [];
        for (let i = a + 1; i < b; i += 1) cluster.push(i);
        const signs = cluster.filter((i) => SIGNS.has(w[i][0]));
        const plain = cluster.filter((i) => !SIGNS.has(w[i][0]));
        let cut: number;
        if (signs.length > 0) cut = signs[signs.length - 1] + 1;
        else if (plain.length >= 2) cut = plain[0] + 1;
        else if (plain.length === 1) cut = plain[0];
        else cut = b;
        bounds.push(cut);
      }
      const parts: string[] = [];
      let prev = 0;
      for (const cut of bounds) {
        if (cut > prev && cut < w.length) {
          parts.push(w.slice(prev, cut).join(''));
          prev = cut;
        }
      }
      parts.push(w.slice(prev).join(''));
      return parts.filter((p) => p.length > 0).join('-');
    })
    .join('-');
}

export function logopediyaSyllables(word: string): string[] {
  return syllabifyChunk(word.toLowerCase()).split('-');
}

export function logopediyaSyllableCount(word: string): number {
  return logopediyaSyllables(word).length;
}

/** Число слогов прописью для озвучки/подписи вагончика. */
export function logopediyaSyllableLabel(n: number): string {
  if (n === 1) return '1 слог';
  if (n === 2) return '2 слога';
  return `${n} слога`;
}
