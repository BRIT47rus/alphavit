# Седьмое сквозное ревью AlphabetKids (2026-10-30)

Фокус: три волны, не проходившие сквозного ревью — **(1)** озвучка слов/слогов по
`Audio2.md` (теперь `WORD_AUDIO` 186, `SYLLABLE_AUDIO` 155), **(2)** `Pictures.md`
(инвентаризация картинок), **(3)** SFX. Плюс верификация Wave 0 по Ревью 6
(R6-01…R6-12, Q2). Режим: **read-only** — ничего не правлено.

Важно: **во время ревью в рабочем дереве шла незакоммиченная работа владельца по
SFX** (удаление/замена WAV). Она делает рабочее дерево несобираемым — срез HEAD
при этом цел. Все гейты ниже сняты на момент замера (вечер 2026-10-30).

---

## 1. Резюме

- **Состояние:** есть блокер *рабочего дерева* (SFX-волна владельца на полпути);
  код/данные/доки аудио-интеграции — в полном порядке, Wave 0 по Ревью 6 закрыт реально.
- **P0: 1** (несобираемое рабочее дерево) · **P1: 2** · **P2: 2** · **P3: 4** · **INFO: 6**
- **Критично до публикации:**
  1. Завершить (или откатить) SFX-волну владельца: 18 WAV лежат в папке, а `SOUND_SOURCES` требует старые имена (`click_v4`, `wrong_v3`, `star_v2`!) — `expo export`, `jest`, `check` падают (R7-01/R7-02).
  2. Заменить сплеш-иконку `splash-icon.png` (байт-в-байт логотип Expo) — единственная видимая ребёнку «чужая графика» (R7-04).
  3. Решить «Панда/пингвин» и «Лиса/леопард» в `trace-letter` (R7-05/R7-06).
  4. Исправить `Pictures.md`: `assets/expo.icon` — **не сирота** (это `ios.icon`, R7-03) — иначе каталог уйдёт под чистку сирот.
  5. Догнать дневник: README не содержит записей об интеграции 102 слов / 27 слогов / `Pictures.md` (R7-07).
- **Что можно отложить:** сирота `slogi/koshka.mp3` (решение владельца), TTS-слова build-word MAIN (7 шт.), старый TODO-инвентарь snake-звуков (файлы `chomp`/`hiss` уже лежат — код подключит TODO), AGENTS без 5-го канала, README-цифры.
- **Не проверено и почему:** слух (слоги/слова/SFX); живой веб-прогон (сборка рабочего дерева сломана SFX-волной, `dist` не собран); нативные жесты RNGH; VoiceOver/TalkBack; Яндекс SDK вне iframe.
- **Закрыто с прошлого ревью:** R6-01, R6-02, R6-03, R6-08 (уточнение), R6-09, R6-10, R6-11, R6-12, Q2 — все подтверждены кодом/замером (§2). R5/R4 остаются как в Ревью 6.

---

## 2. Верификация Wave 0 по Ревью 6 (этап 1)

| Пункт | Утверждение | Как проверено | Вердикт | Комментарий |
|---|---|---|---|---|
| R6-01 | Озвучка слова-награды не обрывается в missing-letter | `missing-letter.tsx:625-643`: `rewardMs = getWordDuration(rewardWordRef) ?? 0`, планировка фразы `Math.max(300, rewardMs + 200)`, `stopWordSound()` — **только при `rewardMs === 0`**; коммит `80ab66a` | ✓ | Ровно формулировка задачи; TTS-слова — прежние 300 мс |
| R6-02 | «Ветка недостижима» заменена на «достижима через ДОМ» | grep `недостижима` — только `README:2082` (условие-история) и сам `docs/review-6.md`; в `docs/letters-audio-integration.md` — 0 вхождений | ✓ | Оба источника почищены |
| R6-03 | `WORD_TAIL_MS` заменён расчётом по `WORD_DURATIONS_MS` | `game.tsx:787`: `(getWordDuration(entry.word) ?? WORD_TAIL_MS) + WORD_TAIL_GAP_MS`; импорт `getWordDuration` `game.tsx:40`; коммит `e479422` | ✓ | Fallback 1000 остался для TTS-слов |
| R6-08 | `videos/words` помечено «JPEG, не видео», папка не удалена | скрипт: 34 файла, все FF D8 (JPEG), папка на месте; `Pictures.md` — раздел-табличка | ✓ | Wave 2 (не трогать) соблюдён |
| R6-09 | `check-env.js` считает mp3 по ключам карт | `check-env.js:163-250`: сбор require-строк из `letterAudio/musicPlayer/actionAudio/rhymeAudio/syllableAudio`, 6 секций + сироты; коммит `a705ac6`; живой прогон ниже печатает «слоги: 155 mp3» | ✓ | |
| R6-10 | Паспорт mp3/ffmpeg актуальны | `README:1748-1751` — «⚠️ паспорт исторический… актуальная цифра ниже»; `:1751` — «(было…)»; `SOUNDS_AUDIT.md:19` «ffmpeg установлен 9.0.2», блок :30 — генератор вместо ffmpeg-цепочки; `study.tsx:74-78` — комментарий «константа fallback, карта — LETTER_DURATIONS_MS» | ✓ | |
| R6-11 | AGENTS про лишнюю обёртку zaitsev-cubes | `AGENTS.md` правило 8 mosaic: «в zaitsev-cubes.tsx — лишняя обёртка (RNGH не используется; убрать — отдельной правкой, Wave 2)»; код: `zaitsev-cubes.tsx:1010` — обёртка ещё стоит (Wave 2 — ок) | ✓ текст | |
| R6-12 | `letters-audio-update.md:139` — «exit 0» | строка E4: `check-env.js exit **0**` | ✓ | |
| Q2 | «mp3 не duck'ается, 0.15 осознанно» | AGENTS, правило 22 — дословно | ✓ | |

**Итог: Wave 0 по Ревью 6 закрыт — 9/9.** Примечание: `docs/wave-0-r6-report.md` не существует (правки оформлены коммитами `80ab66a`, `e479422`, `a705ac6` + точечными доками) — не находка, отмечено для навигации.

---

## 3. Озвучка слов и слогов по `Audio2.md` (этап 2, главный фокус)

Проверено скриптом: разбор карт из исходников ↔ файлы на диске ↔ ffprobe по
всем mp3-картам (несколько сотен файлов, конкурентный прогон).

### 3.1. Формат и карты

| Набор | Заявлено (`Audio2.md`) | Факт | ffprobe | Статус файлов | Вердикт |
|---|---|---|---|---|---|
| `LETTER_AUDIO` | 33 | 33 | mp3 44.1 кГц моно, 0.400–1.280 с, 200–227 kbps, ~570 КБ | все есть | ✓ |
| `WORD_AUDIO` | «84 + 102 = 186» | **186** | mp3 44.1 моно, 0.48–1.68 с, 200–220 kbps, **3.70 МБ** | все есть | ✓ |
| `SYLLABLE_AUDIO` | «128 + 27 = 155» | **155** | mp3 44.1 моно, 0.40–1.20 с, 201–227 kbps, **2.51 МБ** (156 файлов — плюс сирота `koshka.mp3`) | все есть | ✓ |
| `ACTION_AUDIO` | 87 | 87 | 0.64–4.56 с (самая длинная — похвала), 195–212 kbps | все есть | ✓ |
| `RHYME_AUDIO` | 33 | 33 | 7.04–10.72 с, 193–194 kbps | все есть | ✓ |
| `MUSIC_TRACKS` | 10 | 10 (`music_01…10`) | 89.5–119.9 с, 62–93 kbps, 9.39 МБ | все есть | ✓ |

Инварианты длительности: `keys(WORD_DURATIONS_MS) ≡ keys(WORD_AUDIO)` (186/186),
`keys(SYLLABLE_DURATIONS_MS) ≡ keys(SYLLABLE_AUDIO)` (155/155),
`LETTER_DURATIONS_MS` 33/33. Декларация ≥ факт (округление вверх до 50 мс) —
**0 расхождений на ~380 записях**. Формат — **0 m4a** во всех аудио-папках.

### 3.2. Списки «нужно записать» из `Audio2.md`

- **102 слова** — инвентаризация сверена: все 102 файла в `bukvi/words/`, ключи
  в `WORD_AUDIO` (словоформы `книгу/рыбу/раму/пьёт`, `'йо-йо'` — с дефисом),
  длительности в `WORD_DURATIONS_MS` (ffprobe-комментарии сходятся).
- **27 слогов** — все в `slogi/` + `SYLLABLE_AUDIO` + `SYLLABLE_DURATIONS_MS`.
  Группа 1 EASY — записана **целиком** (дом/ель/мяч/кит/лев/слон/сыр/торт/кот),
  вопреки «по желанию владельца». `Audio2.md` в обоих местах обновлён
  («Всего: 0 — все … записаны», коммиты `8f3bdf8` → `aa3d33d`/`f05a54a`/`a6f8086`/`0c790f4`).
- **Покрытие пулов** (скриптовая сверка с `WORD_AUDIO`):
  bubbles 102/102 ✓, missing-letter 47/47 ✓, предложения 65 слово-вхождений ✓,
  `BASE_SENTENCE_WORDS` 46/46 ✓, SNAKE 34/34 ✓, ZAITSEV 21+10 ✓,
  build-word EASY 8/8 ✓. НЕ покрыты (TTS, вне `Audio2.md`):
  **7 слов `BUILD_WORDS_MAIN`** — вишня, ложка, чашка, пчела, кролик, лягушка, подарок (R7-09).
- **Особые случаи:** `aist.mp3` — переименован из GUID-имени и подключён под `'аист'` ✓;
  особый случай «сирота `koshka.mp3`»: на месте (156-й файл `slogi/` = 155 карты + сирота),
  вне карты, `check-env` честно предупреждает; слово «КОШКА» записано отдельно
  (`bukvi/words/koshka.mp3`, ключ `'кошка'` в карте) — разные папки, конфликта нет ✓;
  `sha.mp3`→`'ша'`, `te.mp3`→`'тё'` не перезаписаны (карта 650 мс ↔ факт 0.64 с ✓),
  `shcha.mp3`→`'ща'`, `tye.mp3`→`'те'` — заведены на свободных именах ✓ (нет коллизии P1).
- **Аномалии транслита сохранены:** `zayaz.mp3`, `eskomo.mp3`, `gorrila.mp3` на месте ✓.
  Конвенция `Audio2.md` проверена на выборке: `aist/jiraf/halat/cvetok/shuka/syr/elka/yula/yasherica/mysh/podezd` —
  имена совпадают с фактическими ✓ (примечание: внутри `slogi/` транслит владельца другой — `y/yi/yo`, но там «аист не живёт»).

### 3.3. Осознанно TTS (не переделали случайно)

Проверено по коду: медленные подсказки (`zaitsev-cubes:757` rate 0.5, `build-word:1224`);
динамические шаблоны («Собери слово X» `build-word:942`, «Уровень N» snake:2771,
«Ищи букву X» snake:4064); трофеи (`trophies:70`), `KidAlertHost:30`,
`PremiumLockModal:54`; звуки букв (`LETTER_SOUNDS`) — TTS ✓;
предложения целиком (`build-sentence:990/1226`) ✓; одинарные гласные в слогах
играют записями букв (`sounds.ts:223-232`: `length === 1 && VOWELS` → `playLetterSound`) ✓.

---

## 4. `Pictures.md` vs диск (этап 3)

Пересчёт скриптом (счёт, размеры, магия-байты, MD5, git, `app.json`):

| Категория | Заявлено | Факт | Вердикт |
|---|---|---|---|
| `assets/images/words` | 79 (все используются) | 79, изображения все корректные JPEG | ✓ |
| `assets/videos/words` | 34 JPEG-сироты | **34 файла, магия FF D8 — все JPEG**, 0 require; 2.29 МБ | ✓ (R6-08 подтверждён; базы 33 букв + дубль `g`) |
| `assets/images/events` | 9 mp4 (5 исп., 4 сироты) | 9 mp4; используемые — hello-video/magik/success/sad/wink; сироты — loading/play-with-ball/question/think | ✓ |
| `events/originals` | 9 mp4 / 5.85 МБ, git-трекед | 9 файлов, 5.85 МБ, `git ls-files` видит | ✓ |
| `assets/images/logos` | 8 сирот | 8 | ✓ |
| `assets/icons` | 6, **untracked** | 6 файлов, `git ls-files` = 0, `git status` `?? assets/icons/` | ✓ untracked |
| `assets/images` (корень) | 16 = 6 служебных + 10 сирот | 16; `app.json` ссылается ровно на 6 (icon, 3×adaptive, favicon, splash) — все существуют | ✓ |
| `tabIcons` | 6 сирот | 6 | ✓ |
| `templates` | 4 сироты | 4 (но имя файла — **`г-пример.jpg`**, в доке «гпример.jpg» — R7-11) | ⚠ мелочь |
| `expo.icon` | «2 файла, сироты, в `app.json` не упоминается» | **3 файла (grid.png, «expo-symbol 2.svg», icon.json)** и **`app.json:ios.icon = "./assets/expo.icon"`** | ✗ — R7-03 |
| `assets/` корень | 1 сирота (`logo.jpeg`) | 1 | ✓ |
| Всего картинок | 156 | 156 по сканированию | ✓ |
| Всего mp4 | 18 (10.06 МБ) | 18 | ✓ |
| Используемых | 84 (79 + 5 mp4) | согласуется с require-инвентарём | ✓ |
| MD5-дубль `splash-icon.png` ≡ `expo-logo.png` | да | MD5 совпадают (из 156 групп дублей ровно 1) | ✓ подтверждено |
| Дубли имён `g.jpg`/`g.jpeg` (videos/words, templates) | содержимое разное | MD5 разные | ✓ |
| `yooo.mp4` не существует | да | файла нет | ✓ |
| Прежний контекст «events — 5 используются», включая `yooo` | — | реально 5: `hello-video`, `magik`, `success`, `sad`, `wink` (про `sad` бриф молчал) | ✓ соответствует pictures-audit |

## 5. SFX (этап 4) — 🔴 волна владельца на полпути

Снимок папки `assets/sounds/` на момент замера (в ходе ревью состав менялся —
прогресс в реальном времени):

- 18 файлов: `big_bomb, bonk, bonus, chomp, chomp2, click, correct, explosion,
  hiss, hiss2, hiss3, pop, pop2, star, toggle, win, win2, wrong` — **все по 17 179 байт**,
  все MD5 разные, **все начинаются с `ID3` — это mp3-полотно в файлах-`wav`**
  (не RIFF/PCM). Происхождение — внешняя генерация (в репо нет скрипта, который их производит);
  `SOUNDS_AUDIT.md`, `generate-sfx.js`, `analyze-sfx.js` не тронуты —
  спектральный аудит для нового набора невозможен в текущем виде (анализатор читает RIFF).
- git: `D click_v4.wav`, `D wrong_v3.wav`, `D star_v2.wav`; `M correct/pop/win/bonk.wav`;
  untracked — click/star/wrong/toggle/big_bomb/bonus/chomp/chomp2/explosion/hiss/hiss2/hiss3/pop2/win2.
- **Код не переведён:** `audioEngine.SOUND_SOURCES` по-прежнему требует
  `click_v4.wav`, `wrong_v3.wav`, `star_v2.wav` (удалены!) и `win/pop/bonk/correct`;
  `SoundName` — прежние 7 имён; мест вызова `playSfx('wrong')` — 12 шт.
- **Последствия:** jest «1 suite failed» (`voiceSequence.test.ts` — resolve fail),
  `check-env` exit 1 («нет звуков: click_v4, wrong_v3, star_v2, bonk»),
  `expo export --platform web` — **exit 1, Unable to resolve module click_v4.wav**.
- TODO snake (`chomp`/`hiss`/`step`/`weather_*`) теперь частично имеет файлы (`chomp`, `hiss*`),
  но подключения ещё нет — TODO-комментарии живы.

Первопричина — **незакоммиченная волна владельца** (правки не закоммичены): в git HEAD звуковой
набор и код согласованы. Но пока состояние:

| ID | Sev | Область | Что | Действие | Волна |
|---|---|---|---|---|---|
| R7-01 | **P0** | SFX/сборка | рабочее дерево: `click_v4/wrong_v3/star_v2.wav` удалены, `SOUND_SOURCES` на них указывает → jest/export/check красные | закончить замены и переименовать файлы в `SOUND_SOURCES`/`SoundName` (+`SOUND_PARAMS` по замеру), либо восстановить git-состояние `assets/sounds` | 0 |
| R7-02 | P1 | SFX/интегр. | новые 18 файлов лежат, не подключены; 12 вместо старых 7; все — mp3-в-`wav`; `analyze-sfx` неприменим (читает RIFF); `SOUND_PARAMS` не пересчитан под новый тембр | после готовности: `SOUND_SOURCES`/`SoundName`, `SOUND_PARAMS` по замеру, обновить `SOUNDS_AUDIT.md` и `AGENTS` (правила 19/21) | 1 |
| R7-15 | INFO | SFX | все 18 файлов ровно 17179 байт — подозрение на общий конвейер/шаблон | владельцу — проверить, что звуки различимы на слух | 1 |

Прежние 7 файлов (клики 2026-10-27) не потерялись из git — живы в истории и (кроме
click_v4/wrong_v3/star_v2) на диске; «потеря без причины» — нет, причина = незавершённая замена.

---

## 6. Целостность данных и ассетов (этап 5)

Скрипты: подсчёт коллекций + инварианты.

- `ALPHABET` 33 ✓ / `RHYMES` 33 ✓ (Record, все буквы) / `VIDEO_MAP` 33 ✓ /
  `LETTER_VARIANTS` 33 буквы × ≥2 варианта, 85 вхождений / 84 уникальных слов ✓.
- `BUILD_WORDS_MAIN` 81 (47×2 слога, 31×3, 3×4) + `BUILD_WORDS_EASY` 8:
  `join(syllables.text) === text` — 0 нарушений; дублей нет; `sound` — все нижним регистром ✓.
- `SENTENCES` 25 (2- и 3-словные) ✓;
  `join(words) === text`, `sound === lower(text)`, `emoji` непустые,
  все слова ∈ `BUILD_WORDS ∪ BASE_SENTENCE_WORDS` — 0 нарушений ✓;
  неиспользуемых в `BASE_SENTENCE_WORDS` нет — none (R5-09 жив) ✓.
- `SNAKE_WORDS` 34 ✓ / `MOSAIC_IMAGES` 18 ✓ / PUZZLES missing-letter 47 ✓ /
  `ZAITSEV_WORDS` 21+10=31 ✓ / `DISTRACTOR_SYLLABLES` 48 (10+22+16) ✓ — все 12 дистракторов
  из `Audio2` в `SYLLABLE_AUDIO` ✓ / bubbles `LETTER_WORDS` 103 вхождений/102 уникальных ✓, погод 9 ✓.
- Карты require: `LETTER`/`WORD`/`SYL`/`ACTION`/`RHYME`/`MUSIC` — 0 missing ✓;
  сирота ровно 1: `slogi/koshka.mp3` ✓ (заявлено); non-mp3 в аудио-папках — 0 ✓;
  `1.m4a` не вернулась (m4a нигде нет) ✓; `h.mp3`/`c.mp3` удалены (bukvi = ровно 33) ✓.
- Размеры папок аудио: bukvi 0.56 МБ, words 3.70 МБ, slogi 2.51 МБ, actions 3.26 МБ,
  styhi 6.45 МБ, music 9.39 МБ (итого ~25.9 МБ mp3); картинки/видео
  (21.8 МБ + 10.1 МБ) совпадают с `Pictures.md`.

## 7. Здоровье кода (этап 6)

- `wc -l` топ-10: snake 4715, trace-letter 3078, **match3 2289**, build-word 1865,
  build-sentence 1726, missing-letter 1539, zaitsev-cubes 1475, study 1396,
  memory 1381, mosaic 1351. snake/trace-letter/match3 — R4-10 подтверждён (не выросли).
- `Alert.alert` — 0 в экранах (только docstring `kidAlert.ts`) ✓.
- Hex вне `theme.ts` — 0 вхождений: `studyColors.ts:46` и `PremiumLockModal.tsx:288` — комментарии; ✓.
- `setTimeout` — везде обернуты в ref/сеты/`useTimers`/`live-timers`; заметных новых утечек нет.
- `Speech.speak` — все экраны через `utils/speech` (18 импортов); прямые:
  `voiceSequence` (фолбэк), `KidAlertHost`, `PremiumLockModal` — осознанно; `yandex.ts` — только `Speech.stop()` ✓.
- `console.*` — ~44 вхождений: большинство — warns в utils (чужой поток); `log` —
  музыка за `__DEV__`, реклама-заглушка ×2, cloud info ×2, yandex ×3, errors ×1 — R6-13 INFO подтверждён.
- Инвентарь FIXME/TODO: 38 (28 инвентаризация missing-letter «нет картинки»/«не подходит»,
  ~9 snake-звуки, 1 misc) — без регрессий; snake-звуки теперь имеют кандидатов-файлов (R7-02).
- **Гейты (live run):**
  | Гейт | Результат |
  |---|---|
  | `tsc --noEmit` | **exit 0**, вывод пуст |
  | `jest` | 61 passed / **1 suite failed** (`voiceSequence.test.ts` — resolve `click_v4.wav`; R7-01) |
  | `npm run lint` | **0 errors / 44 warnings**, exit 0 (baseline 44 не вырос; новое правило `set-state-in-effect: warn`) |
  | `check-env.js` | exit 1 — «нет звуков: click_v4, wrong_v3, star_v2» (SFX-волна; R7-01); всю аудио-инвентаризацию печатает «✓» (33/186/87/33/155/10) |
  | `expo export --platform web` | **exit 1** — «Unable to resolve module ../../assets/sounds/click_v4.wav» (R7-01) |

- `expo-audio`/`expo-av`/`google-mobile-ads` — в package.json/в src нет ✓.
- `reactCompiler: false` в `app.json`; правило компилятора в eslint — off (совместно) ✓.
- `GestureHandlerRootView` — только в mosaic (законно, RNGH `Gesture.Pan`) и zaitsev-cubes (лаг Wave 2, известен R6-11).

## 8. Путь пользователя (этап 7) — см. «Не проверено»

- Живой веб-прогон **не выполнен**: сборка рабочего дерева падает на SFX (§5);
  второй экспорт не проводился (ограничение «один экспорт» потрачено на подтверждение поломки).
- Полное покрытие связки «ключ в карте → mp3 на экране» проверено по коду:
  - `playWordSound` вызывают 9 экранов: study (642/690), game (589), missing-letter (835),
    snake (2727), mosaic (803/964), build-word (1071), build-sentence (915/1003),
    zaitsev-cubes (433/499), word-album (98) ✓;
  - `playSyllableSound` — build-word (982/1055), zaitsev-cubes (423/510) ✓;
    cleanup с `stopSyllableSound` в обоих (build-word:930, zaitsev:837) ✓;
  - гейт тумблера — во всех `play*Sound` (`sounds.ts:122-232`): `soundEnabledCache` false → false → TTS-fallback ✓;
  - fallback-цепочка слогов: `slogi` → одинарная гласная → буква из `bukvi/` → TTS ✓
    (плюс три помеченных в шапке исключения `syllableAudio.ts`: `mii`/'ми', `vii`/'ви', `ryu`/'ры' — «проверить на слух»);
  - `stopAllSounds` гасит все 5 каналов (`audioEngine.ts:604-618`) ✓; каждый узел
    `activeSources` чистится `onEnded` + disconnect ✓.
- `trace-letter` «Нарисуй X» — `playVoiceSequence` с `Task.word` (именительный) ✓ (:1626/2105).

## 9. Производительность (этап 8) — частично не измерено

- Чанковая статистика `dist` не получена (сборка сломана SFX-волной, R7-01).
  Прошлый замер Ревью 6: initial JS 2.46 МБ, 60 mp3, 248 файлов/43.66 МБ.
  Новых mp3, добавленных с прошлой замеренной сборки, — +102 слова (+3.35 МБ) и +27 слогов (+2.5 МБ),
  они лежат в `dist/assets`, JS-чанки не растут — но числовой замер отложить до завершения SFX-волны.
- `evictAround` у музыки (только текущий + следующий буфер) ✓; `startToken` инвалидирует
  отложенные переходы ✓; узлы `activeSources` чистятся ✓.

## 10. Доступность (этап 9)

- Селективно: `accessibilityRole/Label/Hint` на ключевых узлах сохранены с прошлых ревью;
  новый код волны (слоги build-word/zaitsev) переиспользует существующие узлы без новых деклараций.

## 11. Готовность к публикации (этап 10)

- `+html.tsx`: относительный `/sdk.js`, условный `document.write` внутри iframe/домена Яндекса ✓.
- `_layout`: `initYandexSDK` + `markGameReady` + `setGameplayScreen(GAMEPLAY_ROUTES)` ✓;
  `GAMEPLAY_ROUTES` = 12 маршрутов (study + 11 игр) ✓.
- `pauseAudio('ad')` + `Speech.stop()` в beginAd-обёртках рекламы (`yandex.ts:167-171`),
  `resumeAudio('ad')` в endAd (:182) ✓;
  `wasShown` уважается ✓; игрок кэшируется; `MAX_SNAPSHOT_BYTES = 150_000` ✓.
- `fetch/XHR/axios` в src — 0 ✓; PII (имя/возраст/e-mail) — 0 ✓.
- **Политика конфиденциальности** — R4-01: в коде нет; считается внешним вопросом карточки
  Яндекса (Ревью 5 §5 п. 8) — статус для владельца не изменился.
- Родительский гейт: `parents.tsx` — умножение a·b (2–9), тумблер «звук выкл» рвёт TTS ✓;
  **числа примера голосом не читаются** в этом экране (R4-07 «озвучка вслух»)
  — читать числа некому; арифметика остаётся визуальной. Риск доступа ребёнка к
  настройкам — ограничен сложением умножения (двузначный ответ), что для 2–7 лет —
  барьер, но не «курсорный» гейт. Отмечено как P3 (R7-13).
  `parent-zone.tsx` вход озвучен записями (`razdeld…`, `dobropojalovat`) ✓.
- `app.json`: `version 1.0.0`, icon/adaptive/favicon/splash на существующих файлах ✓,
  `reactCompiler: false` ✓, `asyncRoutes: web production` ✓; **новое**: `ios.icon = ./assets/expo.icon` (см. R7-03).
- `android/` — стейл от prebuild 2026-10-22 (AGENTS), новых prebuild не делалось ✓.
- **Ассеты:** суммарный вес веб-ассетов ~31.9 МБ картинки/видео + ~25.9 МБ mp3 + музыка 9.4 МБ
  — финально зависит от политик лимитов Яндекса (у владельца, вне кода).

## 12. Безопасность и утечки (этап 11)

- try/catch: `audioEngine.playAssetOn` — warn + false (не роняет) ✓; `musicPlayer`
  decode — warn ✓; build-sentence награды — try/catch + `reportError` (Ревью 6 проверено, код на месте).
- `pendingSound` — один слот, чистится после проигрыша ✓.
- Утечек ссылок: `activeSources.onEnded → delete + disconnect`, `stopChannel → disconnect` ✓;
  «долгие» таймеры музыки/предзагрузки — через `startToken` ✓.

## 13. Документация (этап 12)

| Документ | Утверждение | Вердикт |
|---|---|---|
| `README:34-37` | «12 игровых режимов» | ✓ = `GAMEPLAY_ROUTES` 12 |
| `README:74-77` | «13 кнопок (12 игр + Трофеи)» | ✓ |
| `README:60` (стек) | «33 mp3 буквы + 17 mp3 слов», «7 WAV: click_v4…» | ✗ устарел — **186 слов 2026-10-30, SFX-набор меняется владельцем** (R7-07) |
| `README:6-16` (топ) | «слоги — 128 mp3… TTS остались: ка, га, зе, бра, бла, кот, слон, ски» | ✗ устарел: 155, TTS не осталось (R7-07) |
| `README:128` build-word | «40 слов (8/20/12)» | ✗ факт 81+8 (R7-07) |
| README-дневник | нет записи об интеграции 102 слов / 27 слогов / `Pictures.md` | ✗ (коммиты есть, дневника нет) (R7-07) |
| `Audio2.md` | «все записаны», доп. примечания koshka/shcha/tye | ✓ обновлён |
| `Pictures.md` | сводка, сироты, дубль splash | ✓ кроме R7-03/R7-11 (ниже) |
| `SOUNDS_AUDIT.md` | не менялся (SFX-волна не завершена) | актуален ДО завершения; после — переосмыслить (R7-02) |
| `AGENTS.md` | правило 21 (4 канала), правило 22 (ducking 0.15) | ⚠ не отражает 5-й канал syllableChannel/`SYLLABLE_AUDIO`/`playSyllableSound` (R7-08) |
| `docs/music/video-sources` | неизменны с Р6 | ✓ актуальны |

## 14. Таблица находок

| ID | Sev | Area | Файл:строка | Доказательство | Действие | Wave |
|---|---|---|---|---|---|---|
| R7-01 | **P0** | SFX/ сборка | `assets/sounds/` + `src/utils/audioEngine.ts:23-29` | 3 файла из `SOUND_SOURCES` удалены с диска; jest 1 suite fail; check-env exit 1; `expo export` exit 1 | завершить/откатить незакоммиченную SFX-волну владельца; на HEAD сборка целая | 0 |
| R7-02 | P1 | SFX интегр. | `assets/sounds/*.wav` (18), `audioEngine.ts`, `sounds.ts:30` | новые файлы не в `SoundName`/`SOUND_SOURCES`; все — mp3-в-`wav`; `generate/analyze-sfx` и `SOUND_PARAMS` не затронуты | после готовности: переопределить набор в коде, пересчитать громкости замером, обновить доки | 1 |
| R7-03 | P2 | Доки картинок | `Pictures.md:343-347` vs `app.json` | `assets/expo.icon` — есть ссылка `ios.icon`; в инвентаре «3 файла», а в доке «2» | исправить статус (не сирота!) и число файлов — иначе риск удаления при чистке | 0 |
| R7-04 | P1 | Сплеш | `assets/images/splash-icon.png` ≡ `expo-logo.png` (MD5 `5ee5db91…`, 228×213) | сплеш показывает логотип Expo, не AlphabetKids | заготовить настоящую сплеш-картинку + `app.json` (решение владельца) | 1 |
| R7-05 | P2 | Контент | `trace-letter.tsx:89,93` | одна картинка `p1.jpg` под «Панда» и «Пингвин» | вторая картинка для «Панды» или переименование (решение владельца) | 1 |
| R7-06 | P3 | Контент | `trace-letter.tsx:85` | `l3.jpg` стала «Лиса» (в Алфавите — «Леопард») | то же | 2 |
| R7-07 | P3 | Доки/README | `README.md:6-16, 60, 64, 128` + дневник | числа 17 слов/128 слогов/40 слов build-word; нет записей 2026-10-30 о интеграции 102+27 и `Pictures.md` | дополнить дневник и числа | 0 |
| R7-08 | P3 | Доки/AGENTS | `AGENTS.md` (раздел «Звук», правила 21–22) | нет 5-го канала syllableChannel/`SYLLABLE_AUDIO`/`playSyllableSound`; нет упоминания `Audio2.md`/`Pictures.md` | добавить краткие упоминания при следующей правке | 0 |
| R7-09 | INFO | Данные/озвучка | `src/data/buildWords.ts` | 7 слов MAIN целиком TTS: вишня/ложка/чашка/пчела/кролик/лягушка/подарок | вопрос владельцу: записывать или нет (следующий `Audio3`?) | 2 |
| R7-10 | INFO | Гигиена | `assets/videos/forLive/` | untracked: `pingvin.mp4` 417 КБ + `td-setup-win-x64-7.3.3.exe` **63 МБ** (инсталлер в папке ассетов!) | упомянуть в решении владельца; в бандл не попадает (нет require) | 2 |
| R7-11 | INFO | Доки картинок | `Pictures.md:339` | «гпример.jpg» vs файл на диске `г-пример.jpg`; «expo.icon — 2 файла» vs 3 | мелочь; поправить при следующей инвентаризации | 2 |
| R7-12 | INFO | Ассеты | `assets/audio/slogi/koshka.mp3` | сирота (0.40 с) вне карты, check-env предупреждает | решение владельца (удалить / оставить) | 2 |
| R7-13 | P3 | Доступность | `parents.tsx:147-162` | числа математического гейта не озвучиваются (только KidAlert-тексты) | включить в следующую волну a11y (решение владельца) | 1 |
| R7-14 | INFO | Данные | `syllableAudio.ts` шапка | неоднозначные сопоставления `mii`/'ми', `vii`/'ви', `ryu`/'ры' — «ПРОВЕРИТЬ НА СЛУХ» | приёмка владельцем | 1 |

Примечание: прежние статусы Ревью 4–5, подтверждённые Ревью 4/5/6, здесь не переоткрывались —
выборочная перепроверка (нет hex вне theme, нет Alert, 46 base-слов, `1.m4a` нет) снова зелёная.
Осторожные статусы Ревью 6 (R6-08/R6-13/R6-14 INFO) остаются в силе.

---

## 15. Что не проверено и почему

- **Слух.** Соответствие «слог ↔ запись» (особенно `mii/vii/ryu/te/shet` из шапки `syllableAudio.ts`),
  тона новых 102 слов и 27 слогов, SFX-набор владельца — только владелец.
- **Живой веб-прогон и производительность `dist`:** сборка рабочего дерева сломана
  SFX-волной (`expo export` exit 1); jest/check тоже. После завершения волны
  следует повторить `expo export` и замер по чанкам.
- **Живая победа в mosaic и snake** (drag RNGH / real-time съедание) — как в Ревью 6.
- **Нативные жесты, VoiceOver/TalkBack, expo-speech на iOS/Android** — код и исходники.
- **Яндекс SDK вне iframe**, Консоль (privacy/категория) — вне статического ревью.
- `speechSynthesis.cancel()` → `onStopped` в браузере (без голосов) — 30-секундная страховка есть.

## 16. Приложение: замеры

### 16.1. Гейты (2026-10-30)

| Гейт | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit --pretty false` | exit 0, вывод пуст |
| `node node_modules/jest/bin/jest.js` | 61 passed, **1 suite failed** (voiceSequence — resolve click_v4.wav), exit 1 |
| `npm.cmd run lint` | 0 errors / 44 warnings, exit 0 |
| `node scripts/check-env.js` | exit 1 — «нет звуков: click_v4, wrong_v3, star_v2»; весь аудио-блок печатает ✓: буквы 33 (~571 КБ), слова 186 (~3788 КБ), действия 87 (~3334 КБ), стихи 33 (~6604 КБ), слоги 155 (~2561 КБ), музыка 10 (~9615 КБ); сирота `slogi/koshka.mp3` |
| `npx.cmd expo export --platform web` | **exit 1** — Unable to resolve `click_v4.wav` |

### 16.2. Аудио (ffprobe, по всем картам)

| Набор | n | Длительности | kbps | Вес |
|---|---|---|---|---|
| буквы | 33 | 0.400–1.280 с | 200–227 | 0.56 МБ |
| слова | 186 | 0.480–1.680 с | 200–220 | 3.70 МБ |
| слоги | 155 | 0.400–1.200 с | 201–227 | 2.51 МБ (156 ф: + сирота) |
| фразы | 87 | 0.64–4.56 с | 195–212 | 3.26 МБ |
| стихи | 33 | 7.04–10.72 с | 193–194 | 6.45 МБ |
| музыка | 10 | 89.52–119.93 с | 62–93 | 9.39 МБ |

Формат: все mp3 44.1 кГц моно; m4a — 0; сирота аудио — 1 (`slogi/koshka.mp3`);
расхождение карта↔длительность — 0 (округление ≤50 мс).

### 16.3. Картинки (скрипт, MD5+магия)

- Всего 156 картинок + 18 mp4; MD5-дублей — ровно 1 группа
  (`splash-icon.png` ≡ `expo-logo.png`); расширение ↔ магия-байт — 0 несоответствий
  (JPG = FF D8, PNG = 89 50 4E 47, mp4 = ftyp-бокс «00 00 00 20» + ftyp) — всё корректно.
- `videos/words`: 34/34 — JPEG, 0 require; `g.jpg`/`g.jpeg` — MD5 разные (и в templates тоже).
- `app.json`: 6 ссылок на `assets/images/*` (все файлы есть) + 1 ссылка `ios.icon → ./assets/expo.icon`.
- git: `assets/icons` untracked (6 файлов); `assets/videos/forLive` untracked
  (`pingvin.mp4` 417 КБ + 63 МБ exe); images/videos — tracked, кроме перечисленного.

### 16.4. wc -l топ-10 (экраны)

snake 4715 · trace-letter 3078 · match3 2289 · build-word 1865 · build-sentence 1726 ·
missing-letter 1539 · zaitsev-cubes 1475 · study 1396 · memory 1381 · mosaic 1351.
(bubbles 1210, game 1096 — 11-12 места.)

### 16.5. TODO/FIXME

- missing-letter: 28× «TODO: нет картинки …» (инвентаризация контента).
- snake: weather_*.mp3 ×4, chomp/hiss/step/background — 9 плейсхолдеров (файлы chomp/hiss
  теперь лежат в assets/sounds без подключения).
- Прочее: 1 (`trace-letter` etc.). Итог 38 — без регрессий от Ревью 6.
