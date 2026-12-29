import { LETTER_VARIANTS, type LetterVariant } from './alphabet';
import { BUILD_WORD_IMAGES as pictures } from './buildWordImages';

// Дополнительные примеры только для русской веб-азбуки. Общий словарь мини-игр
// не меняем. Первые картинки и их индексы сохраняются для всех букв.
const extra: Record<string, [word: string, picture: LetterVariant['emoji']][]> = {
  А: [['Апельсин', pictures.АПЕЛЬСИН], ['Аист', pictures.АИСТ]],
  Б: [['Белка', pictures.БЕЛКА], ['Барабан', pictures.БАРАБАН]],
  Е: [['Ежевика', pictures.ЕЖЕВИКА], ['Ель', pictures.ЕЛЬ]],
  Ё: [
    ['Мёд', require('../../assets/images/words/myod.webp')],
    ['Лёд', require('../../assets/images/words/lyod.webp')],
  ],
  И: [['Ива', pictures.ИВА], ['Изюм', require('../../assets/images/words/izyum.webp')]],
  Й: [['Йо-йо', pictures['ЙО-ЙО']], ['Йод', require('../../assets/images/words/yod.webp')]],
  У: [['Ухо', pictures.УХО], ['Утка', pictures.УТКА]],
  Ш: [['Шоколад', pictures.ШОКОЛАД], ['Шарф', pictures.ШАРФ]],
  Щ: [['Щенок', pictures.ЩЕНОК], ['Плащ', require('../../assets/images/words/plashch.webp')]],
  Ъ: [['Объявление', require('../../assets/images/words/obyavlenie.webp')]],
  Ы: [
    ['Тыква', require('../../assets/images/words/tykva.webp')],
    ['Лыжи', require('../../assets/images/logopediya/kz/lyzhi.webp')],
  ],
  Ь: [['Дверь', pictures.ДВЕРЬ], ['Морковь', pictures.МОРКОВЬ]],
  Э: [['Эхо', require('../../assets/images/words/ekho.webp')]],
  Ю: [['Тюльпан', pictures.ТЮЛЬПАН], ['Ключ', require('../../assets/images/words/klyuch.webp')]],
  Я: [['Ягода', pictures.ЯГОДА], ['Ящик', require('../../assets/images/words/yashchik.webp')]],
};

export const WEB_STUDY_VARIANTS = { ...LETTER_VARIANTS };
for (const [letter, examples] of Object.entries(extra)) {
  const original = LETTER_VARIANTS[letter];
  const { sound } = original[0];
  WEB_STUDY_VARIANTS[letter] = [
    ...original,
    ...examples.map(([word, emoji]) => ({ sound, word, emoji })),
  ];
}
