# TTS-задолженность — проход 2: фолбэки → тишина (2026-11-12)

**Основа:** `docs/tts-debt-pass1-2026-11-12.md` (инвентарь, коммит `5af1f67`) и `docs/tts-audit-2026-11-09.md`.
**Цель:** убрать мёртвые `if (!played) Speech.speak(...)` в шести экранах; вместо них — `reportMissingVoice` (DEV-варн) и тишина; исправить опечатку `ПАРАВОЗ` → `ПАРОВОЗ`.

---

## 1. Итог

- **Удалено мёртвых TTS-фолбэков: 34** (аудит говорил 35: в `study.tsx` «Нажми на картинку!» уже был убран).
- **Остаток `Speech.speak` в шести экранах: 0** (проверено по каждому файлу).
- **Живые TTS, оставлены:** `KidAlertHost.tsx:48`, `utils/voiceSequence.ts` (шаги склеек, страховка), `utils/speech.ts` (обёртка). Подробно — §4.
- **Опечатка данных исправлена:** `ПАРАВОЗ` → `ПАРОВОЗ` (слоги `ПА-РА-ВОЗ` → `ПА-РО-ВОЗ`), в двух местах.

---

## 2. Таблица «файл:строка → было (TTS) → стало»

Строки — номера **до** правки (как в проходе 1). Во всех случаях `Speech.speak` заменён на `reportMissingVoice(kind, key)`; mp3-вызов рядом не менялся.

### 2.1 `app/game.tsx` — коммит `a6c09af` (7)

| Было (строка) | Что дублировало | Стало |
|---|---|---|
| 297 | слово раунда (`playWordStep`) | `reportMissingVoice('word', word)` |
| 411 | «Отлично! Ты получаешь звезду!» (серия 5) | `reportMissingVoice('action', 'otlichnotypoluchaeshzvezdu')` |
| 428 | «Вот это да! Ещё одна звезда!» (серия 10) | `reportMissingVoice('action', 'votetodaesheodnazvezda')` |
| 445 | «Молодец!» | `reportMissingVoice('action', 'molodec')` |
| 480 | имя буквы (`LETTER_SOUNDS[letter]`) | `reportMissingVoice('letter', letter)` |
| 509 | «Попробуй ещё» | `reportMissingVoice('action', 'poprobuiwshe')` |
| 527 | «Попробуй ещё, вот эта буква» | `reportMissingVoice('action', 'poprobuiwshevotetabukva')` |

Убраны мёртвые: `WORD_SPEECH` (константа), `LETTER_SOUNDS` (импорт). `Speech` остаётся (`Speech.stop()`).

### 2.2 `app/match3.tsx` — коммит `93be287` (6)

| Было | Что дублировало | Стало |
|---|---|---|
| 715 | «Перетащи картинки и собери три в ряд!» (вход) | `reportMissingVoice('action', 'peretashikartinkiisoberitrivryad')` |
| 1045 | «Нажми на большую бомбу!» | `reportMissingVoice('action', 'najminabolshuyubombu')` |
| 1080 | «Молодец!» (матч) | `reportMissingVoice('action', 'molodec')` |
| 1106 | «Умница! Все буквы собраны!» | `reportMissingVoice('action', 'umnizavsebukvisobranu')` |
| 1204 | «Молодец!» (бомба) | `reportMissingVoice('action', 'molodec')` |
| 1337 | «Бум! Все плитки взорвались!» | `reportMissingVoice('action', 'bumvseplitkivzorvalis')` |

Структурное: у экрана уже был локальный `reportMissingVoice` (внутри компонента, `useCallback` с `[]`). Перенесён в **модульную функцию** — иначе нужны были бы его зависимости в колбэках без `useCallback`. Сигнатура та же; существующий вызов на реплее плитки (`reportMissingVoice('syllable', …)`) не менялся.

### 2.3 `app/missing-letter.tsx` — коммит `cddeecc` (7)

| Было | Что дублировало | Стало |
|---|---|---|
| 665 | «Три подряд!» | `reportMissingVoice('action', 'tripodryad')` |
| 674 | «Пять подряд!» | `reportMissingVoice('action', 'pyatpodryad')` |
| 685 | «Десять! Ты гений!» | `reportMissingVoice('action', 'desyattigenii')` |
| 724 | «Молодец!» | `reportMissingVoice('action', 'molodec')` |
| 749 | слово-награда (`spokenWord`) | `reportMissingVoice('word', spokenWord)` **+ `return`** — ветка сохранена: `wordFilePlayedRef` по-прежнему ставится только при успешном mp3 |
| 779 | «Ура! Ты угадал десять слов!» | `reportMissingVoice('action', 'uratiugadaldesyatslov')` |
| 801 | «Не так» | `reportMissingVoice('action', 'netak')` |

Модульная функция `reportMissingVoice(kind: 'word' | 'action', key)`.

### 2.4 `app/mosaic.tsx` — коммит `3cf4b04` (5)

| Было | Что дублировало | Стало |
|---|---|---|
| 530 | «Этот кусочек сюда» (💡-подсказка) | `reportMissingVoice('action', 'etotkusocheksuda')` |
| 618 | «Собери картинку» (задание, под гейтом `hasUserGesture`) | `reportMissingVoice('action', 'soberikartinku')` |
| 692 | «Молодец!» (победа) | `reportMissingVoice('action', 'molodec')` |
| 702 | слово победы | `reportMissingVoice('word', winWord.text.toLowerCase())` |
| 882 | слово при тапе по карточке победы | `reportMissingVoice('word', wordRef.current.text.toLowerCase())` |

### 2.5 `app/parent-zone.tsx` — коммит `bb83d8e` (3)

| Было | Что дублировало | Стало |
|---|---|---|
| 139 | «Раздел для родителей. Нажми на звёздочку три раза» | `reportMissingVoice('action', 'razdeldlyaroditeleynajminazvezdu3raza')` |
| 166 | «Добро пожаловать!» | `reportMissingVoice('action', 'dobropojalovat')` |
| 211 | «Прогресс змейки сброшен» | `reportMissingVoice('action', 'progreszmeikisbroshen')` |

### 2.6 `app/study.tsx` — коммит `5209728` (+ мелкая правка `1ffb743`) (6)

| Было | Что дублировало | Стало |
|---|---|---|
| 620 | слово варианта в `speakWordAloud` (после неудачного `playWordSound`) | `reportMissingVoice('word', data.word)` |
| 627 | ветка `!hasLetterAudio(letter)` — **недостижима (33/33)**, страховка | `reportMissingVoice('letter', letter)` + `return` (слово тоже не звучит — как и раньше в ветке без записи буквы) |
| 644 | «звук, слово» — фраза одной TTS-строкой, когда `playLetterSound` не сыграл | `reportMissingVoice('letter', letter)` |
| 667 | слово при смене варианта (`speakVariantWord`) | `reportMissingVoice('word', data.word)` |
| 729 | «Ура! Ты выучил все буквы!» | `reportMissingVoice('action', 'uratyviuchilvsebukvu')` |
| 995 | стих (`Speech.speak(rhyme, { onDone/onStopped/onError: finishRhyme })`) | `reportMissingVoice('rhyme', letter)` — **без вызова `finishRhyme`**, см. §3 |

Модульная функция `reportMissingVoice(kind: 'letter'|'word'|'action'|'rhyme', key)` вместо `WORD_SPEECH` (константа убрана).

Мелкая правка `1ffb743`: в `playRhyme` стал неиспользуемым `finishRhyme` в массиве зависимостей (линт `exhaustive-deps`) — убран.

**Стих — почему без `finishRhyme`.** Таймер конца подсветки (`endTimer`, `study.tsx` около :980) планируется **всегда**, вне зависимости от того, сыграла ли запись. Раньше TTS-ветка гасила состояние через `onDone`, а mp3-путь — через таймер. Теперь гасит только таймер, то есть ветка «нет записи» ведёт себя так же, как успешный mp3-путь. Прямой `finishRhyme` сбросил бы подсветку досрочно.

### 2.7 Данные — коммит `5f7274a` (ПАРАВОЗ)

| Файл:строка | Было | Стало |
|---|---|---|
| `src/data/memoryPools.ts:70` (EMOJI_POOL) | `word: 'ПАРАВОЗ', syllables: ['ПА', 'РА', 'ВОЗ']` | `word: 'ПАРОВОЗ', syllables: ['ПА', 'РО', 'ВОЗ']` |
| `src/data/mediaWarm.ts:115` (прогрев memory) | `'ПАРАВОЗ'` | `'ПАРОВОЗ'` |

**Почему слоги тоже:** одного слова мало — `РА` вместо `РО` проиграло бы слог «ра» на месте «ро» (слышно неправильно). Слог `ро` есть в `SYLLABLE_AUDIO` (`ro.mp3`, длительность 600 мс), слово — в `WORD_AUDIO['паровоз']` (`paravoz.mp3`, 1000 мс). `memory.tsx` ключ не пишет — потребляет `item.word`/`item.syllables` из пула; ключи в нижнем регистре (`normalizeWordKey`), `.toLowerCase()` уже есть — код не менялся.

---

## 3. Живые TTS — оставлены, НЕ трогались

| Место | Что это | Почему оставлен |
|---|---|---|
| `components/KidAlertHost.tsx:48` | `Speech.speak(phrase, { rate 0.85 })` — озвучка **любого** диалога без `voiceKeys` | живой TTS диалогов: записей нет для большинства `showKidAlert`, аудит §7-C (`voiceKey`) — отдельное решение владельца |
| `utils/voiceSequence.ts:117` | шаг `kind: 'tts'` (в коде вызывается только в `bubbles.tsx:593`, ветка недостижима) | страховка движка склеек; аудит §11 |
| `utils/voiceSequence.ts:138/139/142` | TTS-фолбэк шагов `letter` / `word` / `action.fallback` | страховка; все данные в картах; оставлен по политике аудита §10 |
| `utils/speech.ts:65` | единственный `ExpoSpeech.speak` — обёртка (тумблер, ducking, lifecycle) | инфраструктура |
| `utils/yandex.ts` (`Speech.stop()`) | остановка голоса на рекламе/паузе платформы | lifecycle, не озвучка |

**Проверено, что TTS не вернулся (2.3 ТЗ):**
- `components/PremiumLockModal.tsx` — `Speech.speak` в файле **нет** (`grep`), текст — mp3 (`PREMIUM_LOCK_VOICE`, волна 2026-11-10).
- `app/match3.tsx`, реплей собранной плитки — `playVoiceSequence([bukva, letter])` + слоги `playSyllableSound` (волна B), TTS-вызова нет.

**Импорт `Speech`** во всех шести экранах **оставлен**: в каждом есть `Speech.stop()` (cleanup, перед цепочками, lifecycle). Импорт не мёртвый.

---

## 4. Что не тронуто

- `utils/speech.ts`, `utils/yandex.ts`, `utils/voiceSequence.ts`, `components/KidAlertHost.tsx` — см. §3.
- `Speech.stop()` во всех шести экранах (lifecycle) — на месте.
- Размеры, раскладка, тайминги, анимации, гейты `hasUserGesture()`, `playVoiceSequence`-цепочки — не менялись.
- Фолбэки `reportMissingVoice`, уже существовавшие (match3 реплей, memory, build-word, build-sentence, zaitsev-cubes, snake) — не менялись.
- Сироты в `assets/audio/actions/` и `slogi/` (`nevernopoprobuyshcheraz.mp3` и др.) — не подключались: задача — фолбэки и опечатка, а не подключение записей. Предупреждение `check:env` старое (см. §6).
- Незакоммиченные файлы других сессий (`docs/game-review-2026-11-12/`, `docs/study-review-2026-11-12.md`, правка `LetterCell.tsx` с `aria-selected`) — не трогались и не коммитились.

---

## 5. Коммиты

| # | Коммит | Что |
|---|---|---|
| A | `a6c09af` | game — 7 фолбэков, `WORD_SPEECH`/`LETTER_SOUNDS` убраны |
| B | `93be287` | match3 — 6 фолбэков, локальный варн → модульный |
| C | `cddeecc` | missing-letter — 7 фолбэков, ветка слова с `return` сохранена |
| D | `3cf4b04` | mosaic — 5 фолбэков |
| E | `bb83d8e` | parent-zone — 3 фолбэка |
| F | `5209728` | study — 6 фолбэков, `WORD_SPEECH` убран, стих без `finishRhyme` |
| F′ | `1ffb743` | study — лишний `finishRhyme` в зависимостях (линт) |
| G | `5f7274a` | ПАРАВОЗ → ПАРОВОЗ (memoryPools + mediaWarm) |
| H | (этот отчёт + `PROJECT_STATE.md`) | документация |

---

## 6. Отклонения от ТЗ

- **`reportMissingVoice` не в `utils/errors.ts`.** В проекте это локальный DEV-варн в каждом экране (однородный паттерн: `if (__DEV__) console.warn('[экран] нет mp3: kind/key')`). Вынести в общий хелпер — возможная отдельная задача; здесь сохранён существующий паттерн. Модульные функции в шести экранах — по образцу `build-sentence.tsx`.
- **Слоги ПАРОВОЗ** — правка выходит за рамки «только слово»: `ПА-РА-ВОЗ` → `ПА-РО-ВОЗ` (см. §2.7).
- **Стих без `finishRhyme`** — отличие от буквального ТЗ «`reportMissingVoice` + тишина»; обосновано в §2.6.

---

## 7. Не проверено

- **Живой прогон в браузере** (2.5 ТЗ: /game, /match3, /missing-letter, /mosaic, /parent-zone, /study, /memory) — **не проверено**: браузерный сеанс не запускался. Проверено статически: нет `Speech.speak` в шести экранах; mp3-пути на месте; ключи в картах есть.
- **Натив (Android/iOS)** — не проверялся. Тайминги и поведение `expo-speech` на устройстве не воспроизводились.
- **Яндекс iframe** — не проверялось.
- **«Паровоз» на слух** — записи `paravoz.mp3` и слога `ro.mp3` не слушались; проверено только наличие ключей.

---

## 8. Команды и коды возврата

`npm.cmd` в этой среде не запускается (cp1251 AutoRun, см. AGENTS.md) — запуск напрямую через `node`:

| Команда | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit --pretty false` | **exit 0**, ошибок нет |
| `node node_modules\eslint\bin\eslint.js` на 6 экранах + `memoryPools.ts`, `mediaWarm.ts` | **0 ошибок**, 3 предупреждения: 2 старых в `missing-letter.tsx` (`setOptions` в эффекте, `hintScale` в deps — не мои строки), 0 новых |
| `node node_modules\jest\bin\jest.js` | **153/153, 14 наборов**, exit 0 |
| `node node_modules\expo\bin\cli export --platform web --output-dir <TEMP>` | **exit 0** |
| `node scripts\check-env.js` | **exit 0** (`Всё работоспособно, с предупреждениями: 3`): сироты в `actions/` и `slogi/` и AutoRun — старые, новых нет |
| `grep Speech.speak` по шести экранам | **0** |
| `grep ПАРАВОЗ` по `src/` | **0** |
