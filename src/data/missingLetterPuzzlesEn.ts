// ─── Слова: пропущена одна буква (EN-версия, 2026-11-23) ─
// Разнесено из src/app/missing-letter.tsx (2026-11-09), поведение не изменено.
// Английские слова; картинки - переиспользованные webp русской азбуки
// (маппинг по содержимому: k2.webp = кот → 'CAT'). Дистракторы - буквы,
// которых нет в слове.
export type Puzzle = {
  emoji: string | number;
  word: string;
  distractors: string[];
};

export const PUZZLES: Puzzle[] = [
  // ─── Животные ────────────────────────────────────────
  { emoji: require('../../assets/images/words/k2.webp'), word: 'CAT', distractors: ['D', 'N', 'S'] }, // Cat
  { emoji: require('../../assets/images/words/c3.webp'), word: 'DOG', distractors: ['C', 'T', 'R'] }, // Dog
  { emoji: require('../../assets/images/words/lisa.webp'), word: 'FOX', distractors: ['D', 'N', 'S'] }, // Fox
  { emoji: require('../../assets/images/words/v2.webp'), word: 'WOLF', distractors: ['D', 'N', 'S'] }, // Wolf
  { emoji: require('../../assets/images/words/m2.webp'), word: 'BEAR', distractors: ['D', 'N', 'S'] }, // Bear
  { emoji: require('../../assets/images/words/t1.webp'), word: 'TIGER', distractors: ['D', 'N', 'S'] }, // Tiger
  { emoji: require('../../assets/images/words/c1.webp'), word: 'ELEPHANT', distractors: ['D', 'N', 'S'] }, // Elephant
  { emoji: require('../../assets/images/words/je1.webp'), word: 'GIRAFFE', distractors: ['D', 'N', 'S'] }, // Giraffe
  { emoji: require('../../assets/images/words/z1.webp'), word: 'ZEBRA', distractors: ['D', 'N', 'S'] }, // Zebra
  { emoji: require('../../assets/images/words/panda.webp'), word: 'PANDA', distractors: ['D', 'N', 'S'] }, // Panda
  { emoji: require('../../assets/images/words/obezyana.webp'), word: 'MONKEY', distractors: ['D', 'N', 'S'] }, // Monkey
  { emoji: require('../../assets/images/words/krolik.webp'), word: 'RABBIT', distractors: ['D', 'N', 'S'] }, // Rabbit
  { emoji: require('../../assets/images/words/ptica.webp'), word: 'BIRD', distractors: ['D', 'N', 'S'] }, // Bird
  { emoji: require('../../assets/images/words/c2.webp'), word: 'OWL', distractors: ['D', 'N', 'S'] }, // Owl
  { emoji: require('../../assets/images/words/koza.webp'), word: 'GOAT', distractors: ['D', 'N', 'S'] }, // Goat
  { emoji: require('../../assets/images/words/kurica.webp'), word: 'HEN', distractors: ['D', 'N', 'S'] }, // Hen
  { emoji: require('../../assets/images/words/utka.webp'), word: 'DUCK', distractors: ['D', 'N', 'S'] }, // Duck
  { emoji: require('../../assets/images/words/j2.webp'), word: 'FROG', distractors: ['D', 'N', 'S'] }, // Frog
  { emoji: require('../../assets/images/words/m1.webp'), word: 'MOUSE', distractors: ['D', 'N', 'S'] }, // Mouse
  { emoji: require('../../assets/images/words/z3.webp'), word: 'SNAKE', distractors: ['D', 'N', 'S'] }, // Snake

  // ─── Еда ─────────────────────────────────────────────
  { emoji: require('../../assets/images/words/syr.webp'), word: 'CHEESE', distractors: ['D', 'N', 'M'] }, // Cheese
  { emoji: require('../../assets/images/words/h1.webp'), word: 'BREAD', distractors: ['C', 'N', 'S'] }, // Bread
  { emoji: require('../../assets/images/words/t2.webp'), word: 'CAKE', distractors: ['D', 'N', 'S'] }, // Cake
  { emoji: require('../../assets/images/words/picca.webp'), word: 'PIZZA', distractors: ['D', 'N', 'M'] }, // Pizza
  { emoji: require('../../assets/images/words/ya1.webp'), word: 'APPLE', distractors: ['B', 'N', 'S'] }, // Apple
  { emoji: require('../../assets/images/words/b1.webp'), word: 'BANANA', distractors: ['C', 'N', 'S'] }, // Banana
  { emoji: require('../../assets/images/words/morkov.webp'), word: 'CARROT', distractors: ['D', 'N', 'S'] }, // Carrot
  { emoji: require('../../assets/images/words/a1.webp'), word: 'WATERMELON', distractors: ['D', 'N', 'S'] }, // Watermelon
  { emoji: '🥛', word: 'MILK', distractors: ['D', 'N', 'S'] }, // Молоко - картинки на диске нет (как в RU)

  // ─── Природа ─────────────────────────────────────────
  { emoji: require('../../assets/images/words/les.webp'), word: 'FOREST', distractors: ['D', 'N', 'S'] }, // Forest
  { emoji: require('../../assets/images/words/reka.webp'), word: 'RIVER', distractors: ['D', 'N', 'S'] }, // River
  { emoji: require('../../assets/images/words/solnce.webp'), word: 'SUN', distractors: ['D', 'N', 'M'] }, // Sun
  { emoji: require('../../assets/images/words/luna.webp'), word: 'MOON', distractors: ['D', 'N', 'S'] }, // Moon
  { emoji: require('../../assets/images/words/zvezda.webp'), word: 'STAR', distractors: ['D', 'N', 'S'] }, // Star
  { emoji: require('../../assets/images/words/o1.webp'), word: 'CLOUD', distractors: ['D', 'N', 'S'] }, // Cloud
  { emoji: require('../../assets/images/words/sneg.webp'), word: 'SNOW', distractors: ['D', 'N', 'S'] }, // Snow
  { emoji: require('../../assets/images/words/raduga.webp'), word: 'RAINBOW', distractors: ['D', 'N', 'S'] }, // Rainbow

  // ─── Техника ─────────────────────────────────────────
  { emoji: require('../../assets/images/words/mashina.webp'), word: 'CAR', distractors: ['D', 'N', 'S'] }, // Car
  { emoji: require('../../assets/images/words/poezd.webp'), word: 'TRAIN', distractors: ['D', 'N', 'S'] }, // Train
  { emoji: require('../../assets/images/words/c4.webp'), word: 'AIRPLANE', distractors: ['D', 'N', 'S'] }, // Airplane
  { emoji: require('../../assets/images/words/r3.webp'), word: 'ROCKET', distractors: ['D', 'N', 'S'] }, // Rocket
  { emoji: require('../../assets/images/words/robot.webp'), word: 'ROBOT', distractors: ['D', 'N', 'S'] }, // Robot
  { emoji: require('../../assets/images/words/telefon.webp'), word: 'PHONE', distractors: ['D', 'N', 'S'] }, // Phone

  // ─── Дом ─────────────────────────────────────────────
  { emoji: require('../../assets/images/words/d1.webp'), word: 'HOUSE', distractors: ['D', 'N', 'S'] }, // House
  { emoji: require('../../assets/images/words/stul.webp'), word: 'CHAIR', distractors: ['D', 'N', 'S'] }, // Chair
  { emoji: require('../../assets/images/words/krovat.webp'), word: 'BED', distractors: ['D', 'N', 'S'] }, // Bed
  { emoji: require('../../assets/images/words/okno.webp'), word: 'WINDOW', distractors: ['D', 'N', 'S'] }, // Window
  { emoji: require('../../assets/images/words/dver.webp'), word: 'DOOR', distractors: ['D', 'N', 'S'] }, // Door
];
