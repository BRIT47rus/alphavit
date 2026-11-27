/**
 * Раздел «Раскраски» (/raskraski/): 30 букв, как в мини-игре «Раскраски» (game/src/data/coloringData.ts).
 *
 * letter - буква; slug - часть URL (/raskraski/bukva-{slug}/); id - имя файла картинки
 * (src/assets/raskraski/{id}.webp) и значение ?id= в игре (game.bukwosha.ru/coloring-canvas?id=...);
 * word - предмет на картинке (title и озвучка в игре).
 *
 * Ъ, Ы, Ь не нужны (решение владельца 2026-11-27). Стихи и загадки берутся при сборке
 * из страницы poleznoe/stihi-dlya-bukv.html по букве - здесь их нет.
 */
export const RASKRASKI = [
  { letter: 'А', slug: 'a', id: 'a', word: 'Арбуз' },
  { letter: 'Б', slug: 'b', id: 'b', word: 'Бабочка' },
  { letter: 'В', slug: 'v', id: 'v', word: 'Воробей' },
  { letter: 'Г', slug: 'g', id: 'g', word: 'Гриб' },
  { letter: 'Д', slug: 'd', id: 'd', word: 'Дом' },
  { letter: 'Е', slug: 'e', id: 'e', word: 'Енот' },
  { letter: 'Ё', slug: 'yo', id: 'ey', word: 'Ёжик' },
  { letter: 'Ж', slug: 'zh', id: 'je', word: 'Жук' },
  { letter: 'З', slug: 'z', id: 'z', word: 'Заяц' },
  { letter: 'И', slug: 'i', id: 'i', word: 'Индюк' },
  { letter: 'Й', slug: 'j', id: 'ii', word: 'Йогурт' },
  { letter: 'К', slug: 'k', id: 'k', word: 'Кот' },
  { letter: 'Л', slug: 'l', id: 'l', word: 'Лев' },
  { letter: 'М', slug: 'm', id: 'm', word: 'Мышка' },
  { letter: 'Н', slug: 'n', id: 'n', word: 'Носорог' },
  { letter: 'О', slug: 'o', id: 'o', word: 'Облако' },
  { letter: 'П', slug: 'p', id: 'p', word: 'Пингвин' },
  { letter: 'Р', slug: 'r', id: 'r', word: 'Рыба' },
  { letter: 'С', slug: 's', id: 's', word: 'Солнце' },
  { letter: 'Т', slug: 't', id: 't', word: 'Тигр' },
  { letter: 'У', slug: 'u', id: 'u', word: 'Улитка' },
  { letter: 'Ф', slug: 'f', id: 'f', word: 'Флаг' },
  { letter: 'Х', slug: 'kh', id: 'h', word: 'Хомяк' },
  { letter: 'Ц', slug: 'ts', id: 'c', word: 'Цыплёнок' },
  { letter: 'Ч', slug: 'ch', id: 'ch', word: 'Черепаха' },
  { letter: 'Ш', slug: 'sh', id: 'sh', word: 'Шарики' },
  { letter: 'Щ', slug: 'shch', id: 'shhh', word: 'Щенок' },
  { letter: 'Э', slug: 'eh', id: 'euu', word: 'Эскимо' },
  { letter: 'Ю', slug: 'yu', id: 'yoo', word: 'Юла' },
  { letter: 'Я', slug: 'ya', id: 'ya', word: 'Яблоко' },
];

/** Палитра холста - те же 10 цветов, что в игре (src/utils/theme.ts, COLORING_PALETTE). */
export const RASKRASKI_PALETTE = [
  { color: '#FF3B30', label: 'красный' },
  { color: '#FF9500', label: 'оранжевый' },
  { color: '#FFCC00', label: 'жёлтый' },
  { color: '#34C759', label: 'зелёный' },
  { color: '#30B0C7', label: 'голубой' },
  { color: '#007AFF', label: 'синий' },
  { color: '#AF52DE', label: 'фиолетовый' },
  { color: '#FF2D55', label: 'розовый' },
  { color: '#A2845E', label: 'коричневый' },
  { color: '#1C1C1E', label: 'чёрный' },
];
