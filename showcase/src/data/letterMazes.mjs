/**
 * Лабиринты-буквы для печати (2026-12-24): по 3 варианта на каждую из 30 букв
 * раздела /pechat/labirinty/ (те же буквы, что в RASKRASKI).
 *
 * Картинки рисует python-скрипт scripts/build-letter-mazes.py в
 * showcase/src/assets/labirinty/ (имя файла: bukva-<slug>-<вариант>.webp):
 * буква шрифтом Arial Bold, внутри контура — клеточный лабиринт-остовное
 * дерево (путь от входа слева до выхода справа есть всегда), у проёмов —
 * стрелки и картинки-слова из showcase/src/assets. Здесь — данные для
 * листов, подписей и картинок: стартовое слово (эмодзи + слово) и цель.
 * goal по умолчанию — главное слово буквы (как в раскраске и прописях);
 * у букв с одним-двумя словами цель может меняться, чтобы варианты отличались.
 */
export const LETTER_MAZES = [
  { slug: 'a', variants: [
    { start: 'луг', startEmoji: '🌼', goal: 'арбуз', goalEmoji: '🍉' },
    { start: 'апельсин', startEmoji: '🍊', goal: 'арбуз', goalEmoji: '🍉' },
    { start: 'аист', startEmoji: '🦢', goal: 'арбуз', goalEmoji: '🍉' },
  ] },
  { slug: 'b', variants: [
    { start: 'белка', startEmoji: '🐿️', goal: 'бабочка', goalEmoji: '🦋' },
    { start: 'банан', startEmoji: '🍌', goal: 'бабочка', goalEmoji: '🦋' },
    { start: 'бизон', startEmoji: '🦬', goal: 'бабочка', goalEmoji: '🦋' },
  ] },
  { slug: 'v', variants: [
    { start: 'волк', startEmoji: '🐺', goal: 'воробей', goalEmoji: '🐦' },
    { start: 'санки', startEmoji: '🛷', goal: 'воробей', goalEmoji: '🐦' },
    { start: 'ведро', startEmoji: '🪣', goal: 'воробей', goalEmoji: '🐦' },
  ] },
  { slug: 'g', variants: [
    { start: 'игра', startEmoji: '🎲', goal: 'гриб', goalEmoji: '🍄' },
    { start: 'гитара', startEmoji: '🎸', goal: 'гриб', goalEmoji: '🍄' },
    { start: 'груша', startEmoji: '🍐', goal: 'гриб', goalEmoji: '🍄' },
  ] },
  { slug: 'd', variants: [
    { start: 'дельфин', startEmoji: '🐬', goal: 'дом', goalEmoji: '🏠' },
    { start: 'дыня', startEmoji: '🍈', goal: 'дом', goalEmoji: '🏠' },
    { start: 'дерево', startEmoji: '🌳', goal: 'дом', goalEmoji: '🏠' },
  ] },
  { slug: 'e', variants: [
    { start: 'енот', startEmoji: '🦝', goal: 'ель', goalEmoji: '🌲' },
    { start: 'ель', startEmoji: '🌲', goal: 'енот', goalEmoji: '🦝' },
    { start: 'йод', startEmoji: '🧪', goal: 'енот', goalEmoji: '🦝' },
  ] },
  { slug: 'yo', variants: [
    { start: 'ёлка', startEmoji: '🎄', goal: 'ёжик', goalEmoji: '🦔' },
    { start: 'ёжик', startEmoji: '🦔', goal: 'ёлка', goalEmoji: '🎄' },
    { start: 'нос', startEmoji: '👃', goal: 'ёжик', goalEmoji: '🦔' },
  ] },
  { slug: 'zh', variants: [
    { start: 'жираф', startEmoji: '🦒', goal: 'жук', goalEmoji: '🪲' },
    { start: 'жаба', startEmoji: '🐸', goal: 'жук', goalEmoji: '🪲' },
    { start: 'пирог', startEmoji: '🥧', goal: 'жук', goalEmoji: '🪲' },
  ] },
  { slug: 'z', variants: [
    { start: 'зебра', startEmoji: '🦓', goal: 'заяц', goalEmoji: '🐇' },
    { start: 'звезда', startEmoji: '⭐', goal: 'заяц', goalEmoji: '🐇' },
    { start: 'змея', startEmoji: '🐍', goal: 'заяц', goalEmoji: '🐇' },
  ] },
  { slug: 'i', variants: [
    { start: 'игрушка', startEmoji: '🧸', goal: 'индюк', goalEmoji: '🦃' },
    { start: 'ива', startEmoji: '🌳', goal: 'индюк', goalEmoji: '🦃' },
    { start: 'изюм', startEmoji: '🍇', goal: 'индюк', goalEmoji: '🦃' },
  ] },
  { slug: 'j', variants: [
    { start: 'кофта', startEmoji: '👚', goal: 'йогурт', goalEmoji: '🥛' },
    { start: 'йод', startEmoji: '🧪', goal: 'йогурт', goalEmoji: '🥛' },
    { start: 'часы', startEmoji: '⏰', goal: 'йогурт', goalEmoji: '🥛' },
  ] },
  { slug: 'k', variants: [
    { start: 'корова', startEmoji: '🐄', goal: 'кот', goalEmoji: '🐱' },
    { start: 'кит', startEmoji: '🐋', goal: 'кот', goalEmoji: '🐱' },
    { start: 'курица', startEmoji: '🐔', goal: 'кот', goalEmoji: '🐱' },
  ] },
  { slug: 'l', variants: [
    { start: 'лиса', startEmoji: '🦊', goal: 'лев', goalEmoji: '🦁' },
    { start: 'луна', startEmoji: '🌙', goal: 'лев', goalEmoji: '🦁' },
    { start: 'лимон', startEmoji: '🍋', goal: 'лев', goalEmoji: '🦁' },
  ] },
  { slug: 'm', variants: [
    { start: 'цыплёнок', startEmoji: '🐤', goal: 'мышка', goalEmoji: '🐭' },
    { start: 'мяч', startEmoji: '⚽', goal: 'мышка', goalEmoji: '🐭' },
    { start: 'муравей', startEmoji: '🐜', goal: 'мышка', goalEmoji: '🐭' },
  ] },
  { slug: 'n', variants: [
    { start: 'нос', startEmoji: '👃', goal: 'носорог', goalEmoji: '🦏' },
    { start: 'нить', startEmoji: '🧵', goal: 'носорог', goalEmoji: '🦏' },
    { start: 'барабан', startEmoji: '🥁', goal: 'носорог', goalEmoji: '🦏' },
  ] },
  { slug: 'o', variants: [
    { start: 'мишка', startEmoji: '🐻', goal: 'облако', goalEmoji: '☁️' },
    { start: 'оса', startEmoji: '🐝', goal: 'облако', goalEmoji: '☁️' },
    { start: 'очки', startEmoji: '👓', goal: 'облако', goalEmoji: '☁️' },
  ] },
  { slug: 'p', variants: [
    { start: 'пони', startEmoji: '🐴', goal: 'пингвин', goalEmoji: '🐧' },
    { start: 'пирог', startEmoji: '🥧', goal: 'пингвин', goalEmoji: '🐧' },
    { start: 'петух', startEmoji: '🐓', goal: 'пингвин', goalEmoji: '🐧' },
  ] },
  { slug: 'r', variants: [
    { start: 'рак', startEmoji: '🦀', goal: 'рыба', goalEmoji: '🐟' },
    { start: 'роза', startEmoji: '🌹', goal: 'рыба', goalEmoji: '🐟' },
    { start: 'шарики', startEmoji: '🎈', goal: 'рыба', goalEmoji: '🐟' },
  ] },
  { slug: 's', variants: [
    { start: 'собака', startEmoji: '🐶', goal: 'солнце', goalEmoji: '☀️' },
    { start: 'сова', startEmoji: '🦉', goal: 'солнце', goalEmoji: '☀️' },
    { start: 'слон', startEmoji: '🐘', goal: 'солнце', goalEmoji: '☀️' },
  ] },
  { slug: 't', variants: [
    { start: 'торт', startEmoji: '🎂', goal: 'тигр', goalEmoji: '🐯' },
    { start: 'тыква', startEmoji: '🎃', goal: 'тигр', goalEmoji: '🐯' },
    { start: 'ключ', startEmoji: '🔑', goal: 'тигр', goalEmoji: '🐯' },
  ] },
  { slug: 'u', variants: [
    { start: 'утка', startEmoji: '🦆', goal: 'улитка', goalEmoji: '🐌' },
    { start: 'ухо', startEmoji: '👂', goal: 'улитка', goalEmoji: '🐌' },
    { start: 'ноги', startEmoji: '🦵', goal: 'улитка', goalEmoji: '🐌' },
  ] },
  { slug: 'f', variants: [
    { start: 'филин', startEmoji: '🦉', goal: 'флаг', goalEmoji: '🚩' },
    { start: 'фонарь', startEmoji: '🏮', goal: 'флаг', goalEmoji: '🚩' },
    { start: 'фиалка', startEmoji: '🪻', goal: 'флаг', goalEmoji: '🚩' },
  ] },
  { slug: 'kh', variants: [
    { start: 'хлеб', startEmoji: '🍞', goal: 'хомяк', goalEmoji: '🐹' },
    { start: 'халат', startEmoji: '🥋', goal: 'хомяк', goalEmoji: '🐹' },
    { start: 'вода', startEmoji: '💧', goal: 'хомяк', goalEmoji: '🐹' },
  ] },
  { slug: 'ts', variants: [
    { start: 'цветок', startEmoji: '🌸', goal: 'цыплёнок', goalEmoji: '🐤' },
    { start: 'дельфин', startEmoji: '🐬', goal: 'цыплёнок', goalEmoji: '🐤' },
    { start: 'лампа', startEmoji: '💡', goal: 'цыплёнок', goalEmoji: '🐤' },
  ] },
  { slug: 'ch', variants: [
    { start: 'чай', startEmoji: '🍵', goal: 'черепаха', goalEmoji: '🐢' },
    { start: 'часы', startEmoji: '⏰', goal: 'черепаха', goalEmoji: '🐢' },
    { start: 'суп', startEmoji: '🍲', goal: 'черепаха', goalEmoji: '🐢' },
  ] },
  { slug: 'sh', variants: [
    { start: 'шапка', startEmoji: '🧢', goal: 'шарики', goalEmoji: '🎈' },
    { start: 'шарф', startEmoji: '🧣', goal: 'шарики', goalEmoji: '🎈' },
    { start: 'шкаф', startEmoji: '🗄️', goal: 'шарики', goalEmoji: '🎈' },
  ] },
  { slug: 'shch', variants: [
    { start: 'щука', startEmoji: '🐠', goal: 'щенок', goalEmoji: '🐶' },
    { start: 'щётка', startEmoji: '🪥', goal: 'щенок', goalEmoji: '🐶' },
    { start: 'огород', startEmoji: '🥕', goal: 'щенок', goalEmoji: '🐶' },
  ] },
  { slug: 'eh', variants: [
    { start: 'мышка', startEmoji: '🐭', goal: 'эскимо', goalEmoji: '🍦' },
    { start: 'этаж', startEmoji: '🏢', goal: 'эскимо', goalEmoji: '🍦' },
    { start: 'пингвин', startEmoji: '🐧', goal: 'эскимо', goalEmoji: '🍦' },
  ] },
  { slug: 'yu', variants: [
    { start: 'юбка', startEmoji: '👗', goal: 'юла', goalEmoji: '🪀' },
    { start: 'юла', startEmoji: '🪀', goal: 'юбка', goalEmoji: '👗' },
    { start: 'какаду', startEmoji: '🦜', goal: 'юла', goalEmoji: '🪀' },
  ] },
  { slug: 'ya', variants: [
    { start: 'ягода', startEmoji: '🍓', goal: 'яблоко', goalEmoji: '🍎' },
    { start: 'волк', startEmoji: '🐺', goal: 'яблоко', goalEmoji: '🍎' },
    { start: 'часы', startEmoji: '⏰', goal: 'яблоко', goalEmoji: '🍎' },
  ] },
];
