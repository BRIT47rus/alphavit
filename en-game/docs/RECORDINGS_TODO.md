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
| Английское название события / погоды (раздел 3) | `en-game/assets/audio/en/events/` | ключ события строчными: `rainbow.mp3` | новая карта `EVENT_AUDIO` + `EVENT_DURATIONS_MS` (предлагаю в `src/utils/letterAudio.ts` рядом с WORD_AUDIO) |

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

## 3. События и погода — английские озвучки вместо русских

Сейчас названия погоды и событий (ночь, радуга, зима и т.д.) звучат
**русскими** записями из `assets/audio/actions/` (bubbles — `WEATHER_VOICE`
в `app/bubbles.tsx`, змейка — `WEATHER_VOICE_KEY` в `data/snakeMechanics.ts`).
Нужно записать английские версии — короткие фразы с восклицанием
(«Rain!», «Night!»), голос как у записей английских слов. Русские файлы остаются на диске, после
подключения английских перестают использоваться (не удалять до проверки).

| Ключ события | Где звучит | Сейчас (русская запись) | Что записать (EN) | Файл |
|---|---|---|---|---|
| `sunny` | змейка — погода «Солнечно!»; bubbles — «Солнце!» (ключ `sun`) | `solnechno` / `solnce` | «Sunny!» | `en/events/sunny.mp3` — один файл на обе погоды |
| `rain` | bubbles, змейка — «Дождь!» | `dojd` | «Rain!» | `en/events/rain.mp3` |
| `snow` | bubbles, змейка — «Снег!» | `sneg` | «Snow!» | `en/events/snow.mp3` |
| `lightning` | bubbles — «Молнии!» (ключ `storm`) | `molnii` | «Lightning!» | `en/events/lightning.mp3` |
| `winter` | bubbles — «Зима!» | `zima` | «Winter!» | `en/events/winter.mp3` |
| `autumn` | bubbles, змейка — «Осень!» | `osen` | «Autumn!» | `en/events/autumn.mp3` |
| `night` | bubbles, змейка — «Ночь!» | `noch` | «Night!» | `en/events/night.mp3` — один файл на обе погоды |
| `fog` | bubbles, змейка — «Туман!» | `tuman` | «Fog!» | `en/events/fog.mp3` |
| `rainbow` | bubbles — «Радуга!» | `raduga` | «Rainbow!» | `en/events/rainbow.mp3` |

Условно (если появятся в игре как озвученные): весна `spring` («Spring!»,
ключ в `theme.ts`: «Весна!») и лето `summer` («Summer!», «Лето!»). Сейчас в
озвучке не используются — не записывать, пока не подключены.

Ключ `storm` в bubbles — погода с ярлыком «Молнии!», в файле — `lightning`
(название по смыслу). При подключении: `WEATHER_VOICE` (bubbles) и
`WEATHER_VOICE_KEY` (змейка) указывают на `EVENT_AUDIO`. Пока ключа нет,
bubbles читает TTS-ярлык («fallback: label») — его тоже нужно убрать.

Погодные **фоновые лупы** (`assets/sounds/weather_*.mp3`) — не озвучка
событий, в этом разделе не трогаются.

---

## 4. Проверено — без пропусков

- Английские буквы A–Z — записаны (`assets/audio/en/letters/`).
- Английские слова — записаны все, кроме moon/tree/flower/carrot (см. VOICING §2).
- Слоги `match3` — покрыты: 76 файлов VOICING §4 + гласные (записи букв) + moon/tree (записи слов).
- Русские переводы: 94 записи в `assets/audio/ru/words/`; без записи — 28 (TRANSLATIONS.md) + 12 (раздел 1 здесь).
- Ключи `actions/`, которые читает код через `playActionSound` / `voiceKeys` / `_VOICE_KEY`, — все записаны, кроме диалогов из раздела 2. Четыре фразы из VOICING §5 в этом скане не встретились — их статус смотреть там.
