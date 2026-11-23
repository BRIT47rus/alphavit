# VOICING.md — что озвучить для «Буквоши EN» и куда положить

EN-версия «Буквоши» на старте говорит через **TTS**: задания — русский голос
(`ru-RU`, как в русской версии), английские буквы/слова/слоги — `en-US`
(см. `src/utils/sounds.ts`, `src/utils/voiceSequence.ts`). Когда появятся
записи владельца, они подключаются по этой инструкции — код менять почти
не придётся: заполняются карты в `src/utils/letterAudio.ts`, `rhymeAudio.ts`,
`syllableAudio.ts`.

## Формат записей (как в русской версии)

- **mp3, 44.1 кГц, моно, 190–230 кбит/с**
- имя файла — **латиницей, строчными**, без пробелов: `apple.mp3`
- буквы — имя буквы целиком («эй», «би»…) или звук? — как решит владелец;
  файл называется `a.mp3`, `b.mp3`, … `z.mp3`
- при добавлении записи — заполнить карту **и** таблицу длительностей
  (ffprobe, округление вверх до 50 мс), иначе склейки «буква → слово»
  наложатся друг на друга.

Куда что класть (все пути — от папки `en-game/`):

| Что | Папка | Карта в коде |
|---|---|---|
| §1 Буквы A–Z | `assets/audio/en/letters/` | `LETTER_AUDIO` + `LETTER_DURATIONS_MS` (`src/utils/letterAudio.ts`) |
| §2 Слова | `assets/audio/en/words/` | `WORD_AUDIO` + `WORD_DURATIONS_MS` (`src/utils/letterAudio.ts`) |
| §3 Стихи букв | `assets/audio/en/rhymes/` | `RHYME_AUDIO` + `RHYME_DURATIONS_MS` (`src/utils/rhymeAudio.ts`) |
| §4 Слоги | `assets/audio/en/syllables/` | `SYLLABLE_AUDIO` + `SYLLABLE_DURATIONS_MS` (`src/utils/syllableAudio.ts`) |
| §5 Русские фразы (есть/нужны) | `assets/audio/actions/` | `ACTION_AUDIO` (`src/utils/actionAudio.ts`) |

---

## §1. Буквы — 26 записей (приоритет 1)

Файлы: `assets/audio/en/letters/a.mp3` … `z.mp3`. Содержимое: имя английской
буквы («эй», «би», «си»…) — так, как её учат дети. Подключение:

```ts
// src/utils/letterAudio.ts
export const LETTER_AUDIO: Record<string, number> = {
  A: require('../../assets/audio/en/letters/a.mp3'),
  // …все 26
};
```

После заполнения — tsc/jest (тест `voiceSequence.test.ts` снова потребует
покрытия), и study/game/snake/bubbles/play сразу переходят с TTS на записи.

## §2. Слова — карточки всех игр

Файлы: `assets/audio/en/words/<слово>.mp3` (слово строчными, пробелы → `-`:
`ice-cream.mp3`). Ключ карты — слово в нижнем регистре из `LETTER_VARIANTS`
и пулов. Полный список (по источникам):

**Азбука (`data/alphabet.ts`, LETTER_VARIANTS) — 52:**
apple, airplane, banana, butterfly, cat, cow, dog, dolphin, elephant, egg,
fox, fish, giraffe, grapes, house, hen, ice-cream, igloo, juice, jacket,
koala, kite, lion, lemon, mouse, monkey, nest, nose, octopus, orange,
penguin, panda, queen, quilt, rabbit, rocket, sun, snake, tiger, train,
unicorn, umbrella, violin, volcano, wolf, watermelon, xylophone, x-ray,
yo-yo, yogurt, zebra, zucchini.

**Шарики (`data/bubbles.ts`) — сверх азбуки:**
ant, apron, ball, bear, cake, car, duck, door, earth, frog, gift, hat,
heart, island, jellyfish, key, leaf, milk, nut, owl, pig, pizza, question,
rain, robot, snowman, up, van, water, window, box, yak, zoo.

**Змейка + Альбом слов (`data/snakeWords.ts`):**
bus, bed, pig, hat, goat, bird, snow, star, clock, bread, robot, phone,
snail, water, river, chair, train, chick, cloud, daisy, brush, forest,
turkey, mushroom, hedgehog, turtle, bear*(есть)*.

**Мозаика (`data/mosaicData.ts`):** всё пересекается с азбукой; новые:
mushroom*, hedgehog*, turtle*, snail* (пересечения со змейкой).

**Найди и покажи (`data/spotItData.ts`) — сверх пулов:**
tractor, cheese, squirrel, berry, camera, flag, lantern, whale, sea, milk,
mushroom*, bird*(есть).

**Мемори (`data/memoryPools.ts`) — сверх азбуки:**
strawberry, cherry, peach, kiwi, tulip, rainbow, cloud*(есть), car, taxi,
airplane, rocket, train, boat, helicopter, motorbike, teddy?

**«3 в ряд» (`data/match3.ts`) — сверх азбуки:**
strawberry, cherry, kiwi, peach, police, basketball, balloon, gift, paints,
taxi, teddy, key*(есть)*.

Подключение:

```ts
// src/utils/letterAudio.ts
export const WORD_AUDIO: Record<string, number> = {
  'apple': require('../../assets/audio/en/words/apple.mp3'),
  'ice-cream': require('../../assets/audio/en/words/ice-cream.mp3'),
  // …
};
export const WORD_DURATIONS_MS: Record<string, number> = {
  apple: 600, // ffprobe: apple.mp3 0.582 с
  // …
};
```

Примечание: forLive-видео-награды (`utils/forLiveVideos.ts`) уже перемаплены
на английские слова — они озвучиваются тем же `WORD_AUDIO` (у bear/cow/cat/…).

## §3. Стихи букв — 26 записей (приоритет 3)

Сейчас в `data/alphabet.ts` (`RHYMES`) лежат **двустишия-заготовки** на
русском («„Эй" — это A, с неё начнём: Apple — «яблоко»…»), их читает TTS
ru-RU. Владелец записывает настоящие стихи:

- файлы `assets/audio/en/rhymes/a.mp3` … `z.mp3`
- текст стиха при желании заменить в `RHYMES` (он же — подпись в модалке);
  озвучка записи идёт через `RHYME_AUDIO`
- 7–10 с на букву, как в русской версии (styhi/).

## §4. Слоги (опционально, приоритет 4)

Слоги озвучивает TTS en-US. Если захочется записями — собрать пул слогов из
`data/match3.ts` (TILE_POOL/LETTER_TILES) и `data/memoryPools.ts`
(syllables), файлы `assets/audio/en/syllables/<слог>.mp3`
(`water.mp3`, `melon.mp3`…), карта `SYLLABLE_AUDIO` (ключ — слог строчными).

## §5. Русские фразы-задания

Задания остаются на русском — записи уже есть в `assets/audio/actions/`
(naidybukvu, bukva, poteryalasbukva, narisui, molodec, otlichno, …).
**Не хватает (проверено аудитом ACTION_AUDIO):**

| Ключ | Где звучит | Текст |
|---|---|---|
| `naydiipokazhi` | меню — карточка «Найди и покажи» | «Найди и покажи» |
| `memori` | меню — карточка «Мемори» | «Мемори» |
| `trivryad` | меню — карточка «3 в ряд» | «3 в ряд» |
| `premiumzakrytanaydiipokazhi` | PremiumLockModal (EN-премиум: match3, memory, missing-letter, trace-letter, spot-it) | «„Найди и покажи" закрыта. Открой за звёзды или посмотри видео.» |

(В русской версии эти же слоты молчат — решение владельца; для EN можно
записать вместе с русскими.)

---

## Чек-лист подключения волн

1. Записать §1 → положить файлы → заполнить `LETTER_AUDIO`/`LETTER_DURATIONS_MS` →
   `node node_modules/typescript/bin/tsc --noEmit --pretty false -p tsconfig.json` →
   `node node_modules/jest/bin/jest.js` (тест `voiceSequence.test.ts` вернёт
   требование «буквы и слова для склеек записаны» — вернуть его из EN-заглушки).
2. Записать §2 → заполнить `WORD_AUDIO`/`WORD_DURATIONS_MS` →
   прогрев (`data/mediaWarm.ts`) заработает автоматически (пул слово→карта).
3. Записать §3 → заполнить `RHYME_AUDIO` → при желании заменить тексты
   заготовок в `RHYMES` на финальные стихи.
4. §4 — по необходимости.
