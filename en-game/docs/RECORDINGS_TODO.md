# RECORDINGS_TODO.md — что ещё записать («Буквоша EN»)

Аудит 2026-11-24: все английские слова из данных приложения и все русские
переводы сверены с файлами и картами (`letterAudio.ts`, `ruWordAudio.ts`,
`actionAudio.ts`). Здесь — только то, чего **нет**. Уже записанное и уже
описанное в других документах сюда **не дублируется**:

- английские слова `moon`, `tree`, `flower`, `carrot` — `docs/VOICING.md` §2;
- 76 английских слогов — `docs/VOICING.md` §4 (гласные a/e/i/o/u — записи букв);
- 28 русских переводов (`ant` … `zucchini`) — `docs/TRANSLATIONS.md`, «Нужно записать»;
- 4 русские фразы меню/шлюза — `docs/VOICING.md` §5.

## Куда сохранять и как называть

| Что | Папка | Имя файла | Подключение |
|---|---|---|---|
| Английское слово | `en-game/assets/audio/en/words/` | слово строчными, пробел → дефис: `ice-cream.mp3` | `WORD_AUDIO` + `WORD_DURATIONS_MS` (`src/utils/letterAudio.ts`) |
| Русский перевод слова | `en-game/assets/audio/ru/words/` | транслит русского слова, как в русской азбуке: `chasy.mp3` | `RU_TRANSLATION_AUDIO` + `RU_TRANSLATION_DURATIONS_MS` (`src/utils/ruWordAudio.ts`) |
| Русская фраза-диалог | `en-game/assets/audio/actions/` | ключ = текст без пробелов и знаков, строчными: `progreszmeikisbroshen.mp3` | `ACTION_AUDIO` + `ACTION_DURATIONS_MS` (`src/utils/actionAudio.ts`) |

Формат: mp3, 44.1 кГц, моно, 190–230 кбит/с. Длительности — ffprobe,
округление вверх до 50 мс. После записи строка из этого файла удаляется.

---

## 1. Русские переводы слов — записей нет совсем

Сейчас этих слов **нет в карте переводов**, поэтому при показе перевода они
молчат. Все 12 — не из списка TRANSLATIONS.md (там 28 слов с TTS-фолбэком).

| Английское слово | Русский текст | Куда сохранить | Где встречается |
|---|---|---|---|
| basketball | баскетбол | `en-game/assets/audio/ru/words/basketbol.mp3` | match3 |
| cherry | вишня | `en-game/assets/audio/ru/words/vishnya.mp3` | match3, memory |
| helicopter | вертолёт | `en-game/assets/audio/ru/words/vertolet.mp3` | memory |
| kiwi | киви | `en-game/assets/audio/ru/words/kivi.mp3` | match3, memory |
| motorbike | мотоцикл | `en-game/assets/audio/ru/words/motocikl.mp3` | memory |
| paints | краски | `en-game/assets/audio/ru/words/kraski.mp3` | match3 |
| peach | персик | `en-game/assets/audio/ru/words/persik.mp3` | match3, memory |
| police | полиция | `en-game/assets/audio/ru/words/policiya.mp3` | match3 |
| strawberry | клубника | `en-game/assets/audio/ru/words/klubnika.mp3` | match3, memory |
| taxi | такси | `en-game/assets/audio/ru/words/taksi.mp3` | match3, memory |
| teddy | мишка | `en-game/assets/audio/ru/words/mishka.mp3` | match3 |
| tulip | тюльпан | `en-game/assets/audio/ru/words/tyulpan.mp3` | memory |

Примечание: эти слова сейчас звучат на экранах «3 в ряд» и «Мемори» только
английской записью слова/слога (там перевода нет). Перевод понадобится, если
слово появится на экране с переводом (игра, «Буква потерялась», «Найди
картинку», «Змейка», «Нарисуй букву»).

---

## 2. Русские фразы-диалоги — сейчас звучат TTS

Эти диалоги открываются без `voiceKeys`, поэтому `KidAlertHost` читает их
системным голосом (`Speech.speak`, ru-RU). По правилу «TTS не должно быть»
их нужно записать. Ключ — имя файла в `assets/audio/actions/`.

| Текст диалога | Где в коде | Ключ → файл |
|---|---|---|
| «Отлично! Теперь у тебя N звёзд.» (N — число, остаётся визуальным) | `app/index.tsx` (награда за видео) | `otlichnoteperyutebyazvezd.mp3` |
| «Неверно» / «Попробуй ещё раз» | `app/parents.tsx` (проверка PIN) | `neverno.mp3`, `poprobuyeshcheraz.mp3` |
| «Сбросить прогресс?» (+ длинное описание) | `app/parents.tsx` | `sbrositprogress.mp3` (описание — визуально) |
| «Готово» | `app/parents.tsx` (сброс прогресса и подписки) | `gotovo.mp3` |
| «Прогресс сброшен» | `app/parents.tsx` | `progressbrosen.mp3` |
| «Подписка активна» / «Реклама выключена, все игры открыты.» | `app/parents.tsx`, `app/_layout.tsx` | `podpiskaaktivna.mp3`, `reklamavykluchena.mp3` |
| «Код не подошёл» / «Проверь код из письма…» | `app/parents.tsx` | `kodnepodoshel.mp3` |
| «Нет связи» / «Не получилось проверить код…» | `app/parents.tsx` | `netsvyazi.mp3` |
| «Сбросить прогресс «Мозаики»?» | `app/parents.tsx` | `sbrositmozaiki.mp3` |
| «Сбросить звёзды?» | `app/trophies.tsx` | `sbrositzvezdy.mp3` |

Уже подключено в этом аудите (не нужно записывать): «Прогресс мозаики сброшен»
→ существующий ключ `progreszmeikisbroshen`.

---

## 3. Проверено — без пропусков

- Английские буквы A–Z — записаны (`assets/audio/en/letters/`).
- Английские слова — записаны все, кроме moon/tree/flower/carrot (см. VOICING §2).
- Слоги `match3` — покрыты: 76 файлов VOICING §4 + гласные (записи букв) + moon/tree (записи слов).
- Русские переводы: 94 записи в `assets/audio/ru/words/`; без записи — 28 (TRANSLATIONS.md) + 12 (раздел 1 здесь).
- Ключи `actions/`, которые читает код через `playActionSound` / `voiceKeys` / `_VOICE_KEY`, — все записаны, кроме диалогов из раздела 2. Четыре фразы из VOICING §5 в этом скане не встретились — их статус смотреть там.
