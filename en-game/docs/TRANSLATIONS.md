# Русские переводы английских слов — «Буквоша EN»

*Задача владельца 2026-11-24 (экран missing-letter EN): после английского
слова звучит его перевод на русском; если записи перевода нет — слово
заносится в этот файл в раздел «Нужно записать».*

## Как это устроено

- **Карта:** `src/utils/ruWordAudio.ts` — `RU_TRANSLATION_AUDIO`
  (ключ — EN-слово в нижнем регистре, значение — русский текст + asset mp3)
  и `RU_TRANSLATION_DURATIONS_MS` (длительности для склейки без наложений).
- **Файлы:** `assets/audio/ru/words/*.mp3` — скопированы 1:1 из русской
  азбуки (`../assets/audio/bukvi/words/`, замеры ffprobe 2026-10-29…11-03).
  Файлы не переименовывать: 48 имён совпадают с русской азбукой.
- **Проигрывание:** `playRuWordSound(enWord)` (`utils/sounds.ts`) — канал
  словесный; шаг `{ kind: 'ru' }` в `playVoiceSequence` (`utils/voiceSequence.ts`).
- **Фолбэк:** если слово есть в карте, но asset `null` — играет TTS ru-RU
  по русскому тексту (оценка длительности ~130 мс/символ). Если слова нет
  в карте вовсе — тишина: **перевод не выдумываем**, слово обязано попасть
  в раздел «Нужно записать» ниже.
- **Тест-гард:** `src/utils/ruWordAudio.test.ts` — каждое слово пазлов
  missing-letter обязано иметь перевод; ключи двух карт совпадают.

## Покрытие (2026-11-24): 48/48 слов пазлов

Все слова экрана «Буква потерялась» (`src/data/missingLetterPuzzles.ts`)
покрыты записями русской азбуки:

| EN | RU (файл) | | EN | RU (файл) |
|---|---|---|---|---|
| airplane | самолёт (samolet) | | house | дом (dom) |
| apple | яблоко (yabloko) | | milk | молоко (moloko) |
| banana | банан (banan) | | monkey | обезьяна (obezyana) |
| bear | медведь (medved) | | moon | луна (luna) |
| bed | кровать (krovat) | | mouse | мышь (mysh) |
| bird | птица (ptica) | | owl | сова (sova) |
| bread | хлеб (hleb) | | panda | панда (panda) |
| cake | торт (tort) | | phone | телефон (telefon) |
| car | машина (mashina) | | pizza | пицца (picca) |
| carrot | морковь (morkov) | | rainbow | радуга (raduga) |
| cat | кот (kot) | | rabbit | кролик (krolik) |
| chair | стул (stul) | | river | река (reka) |
| cheese | сыр (syr) | | robot | робот (robot) |
| cloud | облако (oblako) | | rocket | ракета (raketa) |
| dog | собака (sobaka) | | snake | змея (zmeya) |
| door | дверь (dver) | | snow | снег (sneg) |
| duck | утка (utka) | | star | звезда (zvezda) |
| elephant | слон (slon) | | sun | солнце (solnce) |
| forest | лес (les) | | tiger | тигр (tiger) |
| fox | лиса (lisa) | | train | поезд (poezd) |
| frog | лягушка (lyagushka) | | watermelon | арбуз (arbuz) |
| giraffe | жираф (jiraf) | | window | окно (okno) |
| goat | коза (koza) | | wolf | волк (volk) |
| hen | курица (kurica) | | zebra | зебра (zebra) |

## Нужно записать

*(пусто — на 2026-11-24 покрытие полное)*

Правило: при добавлении нового EN-слова в игру (пазлы, другие экраны),
если русской записи перевода нет:

1. добавить в `RU_TRANSLATION_AUDIO` строку
   `слово: { ru: 'русское слово', asset: null }`;
2. вписать слово и желаемую русскую фразу в этот раздел;
3. записать mp3 → положить в `assets/audio/ru/words/` (имя — транслит
   русского слова, как в русской азбуке) → заменить `null` на `require(...)`
   и внести длительность в `RU_TRANSLATION_DURATIONS_MS`.

Не забыть: EN-записи слов (английское произношение) — отдельная история,
их список и статус в `en-game/docs/VOICING.md` (ждутся: moon, tree,
flower, carrot — 4 слова, § «Нужно записать»).
