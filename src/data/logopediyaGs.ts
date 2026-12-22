/**
 * «Гласный или согласный?» (2026-12-22): 5 листов из витрины
 * (showcase/src/data/glasnye-soglasnye.mjs). Картинок нет — только буквы.
 */

export const GS_VOWELS = 'АЕЁИОУЫЭЮЯ';
export const GS_CONSONANTS = 'БВГДЖЗЙКЛМНПРСТФХЦЧШЩ';

export type GsSheet = { slug: string; short: string; title: string; note: string; letters: string[] };

export const GS_SHEETS: GsSheet[] = [
  { slug: 'razminka', short: 'Разминка', title: 'Разминка', note: 'А, М, О, С, У, Т, И, Р — простые и знакомые буквы.', letters: ['А', 'М', 'О', 'С', 'У', 'Т', 'И', 'Р'] },
  { slug: 'novye-bukvy', short: 'Новые буквы', title: 'Новые буквы', note: 'Э, К, Ы, Н, Л, Я, П, Ё — гласные и согласные вперемешку.', letters: ['Э', 'К', 'Ы', 'Н', 'Л', 'Я', 'П', 'Ё'] },
  { slug: 'zvonkie-soglasnye', short: 'Звонкие согласные', title: 'Звонкие согласные', note: 'Б, О, В, Ж, Ю, Г, Д, Е, У, Я — пять гласных и пять согласных.', letters: ['Б', 'О', 'В', 'Ж', 'Ю', 'Г', 'Д', 'Е', 'У', 'Я'] },
  { slug: 'shipyashchie-i-svistyashchie', short: 'Шипящие и свистящие', title: 'Шипящие и свистящие', note: 'Ё, З, И, Х, Ы, Ц, Э, Ч, Ю, Ш — шипящие и свистящие согласные.', letters: ['Ё', 'З', 'И', 'Х', 'Ы', 'Ц', 'Э', 'Ч', 'Ю', 'Ш'] },
  { slug: 'proverka', short: 'Проверка', title: 'Проверка', note: 'А, Й, Е, Н, О, Щ, У, Я, Р, С — итоговый лист для проверки.', letters: ['А', 'Й', 'Е', 'Н', 'О', 'Щ', 'У', 'Я', 'Р', 'С'] },
];

export const gsKind = (letter: string): 'vowel' | 'consonant' | '' =>
  GS_VOWELS.includes(letter) ? 'vowel' : GS_CONSONANTS.includes(letter) ? 'consonant' : '';
