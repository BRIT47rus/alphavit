# RECORDINGS_TODO.md — что ещё записать («Буквоша EN»)

Статус на 2026-11-24. Закрытое ниже подключено в коде; осталось только то,
чего на диске нет. Не записываем и не подключаем по решению владельца:
фразы родительского режима и подтверждения сброса, а также число звёзд
(«Отлично! Теперь у тебя N звёзд»).

## Куда сохранять и как называть

| Что | Папка | Имя файла | Подключение |
|---|---|---|---|
| Английское слово | `en-game/assets/audio/en/words/` | слово строчными, пробел → дефис: `ice-cream.mp3` | `WORD_AUDIO` + `WORD_DURATIONS_MS` (`src/utils/letterAudio.ts`) |
| Русский перевод слова | `en-game/assets/audio/ru/words/` | транслит русского слова: `chasy.mp3` | `RU_TRANSLATION_AUDIO` + `RU_TRANSLATION_DURATIONS_MS` (`src/utils/ruWordAudio.ts`) |
| Английский слог | `en-game/assets/audio/en/syllables/` | слог строчными: `ter.mp3` | `SYLLABLE_AUDIO` + `SYLLABLE_DURATIONS_MS` (`src/utils/syllableAudio.ts`) |
| Английское название события / погоды | `en-game/assets/audio/en/events/` | ключ строчными: `rainbow.mp3` | `ACTION_AUDIO` под ключом `event-rainbow` (`src/utils/actionAudio.ts`) |

Формат: mp3, 44.1 кГц, моно, 190–230 кбит/с. Длительности — ffprobe,
округление вверх до 50 мс.

---

## 1. Подключено 2026-11-24

- **События и погода** (9 файлов `en/events/`): sunny, rain, snow, lightning,
  winter, autumn, night, fog, rainbow. Ключи `event-…` в `ACTION_AUDIO`;
  bubbles (`WEATHER_VOICE`) и змейка (`WEATHER_VOICE_KEY`) переведены на них.
- **Русские переводы** (12 файлов `ru/words/`): basketball, cherry, helicopter,
  kiwi, motorbike, paints, peach, police, strawberry, taxi, teddy, tulip.

---

## 2. Не найдено на диске — нужно записать или уточнить

Владелец сообщил «все аудио записаны», но в папках этих файлов нет. Возможно,
они лежат под другими именами или ещё не скопированы:

| Что | Ожидаемый путь | Статус |
|---|---|---|
| Английские слова: moon, tree, flower, carrot | `en/words/moon.mp3` и т.д. (VOICING.md §2) | нет файлов |
| 76 английских слогов | `en/syllables/` — папки нет (VOICING.md §4) | нет файлов |
| 28 русских переводов: ant, apron, box, earth, egg, heart, igloo, island, jacket, jellyfish, juice, key, kite, leaf, nest, question, queen, quilt, snowman, up, van, violin, volcano, x-ray, xylophone, yak, zoo, zucchini | `ru/words/<транслит>.mp3` (TRANSLATIONS.md) | в `ru/words/` нет (106 файлов = 94 старых + 12 новых) |

Примечание: в `en/words/` лежат русские транслит-файлы `vishnya`, `vertolet`,
`kivi`, `motocikl`, `kraski` — похоже, копии по ошибке. Русские версии уже
подключены из `ru/words/`. Лишние копии в `en/words/` не используются кодом
и на звук не влияют; их можно удалить.

## 3. Проверено — без пропусков

- Английские буквы A–Z — записаны (`en/letters/`).
- Английские слова — записаны, кроме moon/tree/flower/carrot (см. раздел 2).
- Ключи `actions/`, которые читает код, — все записаны.
- Диалоги родительского режима и число звёзд — записями не озвучиваются по
  решению владельца. Пока они читаются системным голосом (диалог без
  `voiceKeys`, фолбэк в `KidAlertHost`). Если нужна полная тишина — решить
  отдельно.
