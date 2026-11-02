# missing-letter — фикс случайного старта, слова-награды, аудит TTS

Дата: 2026-11-02. Коммиты: `ebcca61` (блок A), `8517eee` (блок B + dead code), отчёт (блоки C/D).

## Резюме

- **A: случайный старт** — `shuffle(PUZZLES)` при mount (`shuffledPuzzles`), все ссылки на
  `PUZZLES[...]` внутри компонента заменены. Браузерная проверка: 6 перезагрузок
  страницы дали 6 разных первых карточек — СТУЛ, РЕКА, ХЛЕБ, КОРОВА, ДВЕРЬ, ОКНО
  (ни разу не КОТ).
- **B: слово-награда = слово карточки** — `spokenWord = puzzle.word.toLowerCase()`
  вместо `pickWord(correctLetter)`. «к — корова» на карточке КОТ больше невозможен:
  звучит ровно то слово, что на картинке. Если `playWordSound` вернул `false`
  (нет записи), TTS-фолбэк тоже говорит слово карточки.
- **C: TTS-аудит** — таблица ниже. Registry-проверка скриптом:
  все 47 `puzzle.word` есть в `WORD_AUDIO` (47/47), все 9 action-ключей —
  в `ACTION_AUDIO` (9/9). Личных «дыр» не найдено: **фолбэки ни разу не активны**,
  остаётся только intentional TTS (побуквенное) — вопрос владельцу.
- **D: улучшения** — список зафиксирован, не делались (Wave 2).
- **Dead code удалён:** `WORD_BY_LETTER` (35 строк), `pickWord`, `lastWordIndexRef`,
  поле `Puzzle.missingIndex` (тип + 47 записей). Эти имена нигде вне экрана не
  использовались — проверено grep по всему `src/` (`pickWord` в `bubbles.tsx` —
  локальный колбэк с другим поведением, своей функцией остался).
- Не закрыто и почему: см. «Что не сделано и почему».

## Блок 0 — инвентаризация (добросовестно, до правок)

| Что | Строки (до правок) | Статус |
|---|---|---|
| `useState(0)` для `puzzleIndex` | :197 | фиксированный старт → блок A |
| `currentMissing` инициализация `PUZZLES[0]` | :226–228 | случайный пропуск только для КОТ → блок A |
| `const puzzle = PUZZLES[puzzleIndex]` | :230 | → `shuffledPuzzles[puzzleIndex]` |
| `goNextPuzzle`: `PUZZLES.length`, `PUZZLES[next]` | :652–653 | → `shuffledPuzzles` |
| `const spokenWord = pickWord(correctLetter)` | :808 | баг → блок B |
| `playWordSound(spokenWord)` (2200 мс) | :835 | работает и после B |
| Побуквенное `Speech.speak(ch.toLowerCase())` (1100+ci*350) | :817–827 | intentional TTS, не тронуто |
| `WORD_BY_LETTER` / `lastWordIndexRef` / `pickWord` | :125–178 | только в этом файле (grep по `src/`) → dead code после B, удалено |
| `Puzzle.missingIndex` в коде | — | не используется (только тип + 47 записей `missingIndex: 0` + комментарий) → удалено |
| `playWordSound` и регистр | `sounds.ts:204` → `letterAudio.ts:289–291` | нормализует `.trim().toLowerCase()` внутри; по контракту передаётся lowercase (TTS-фолбэк и `getWordDuration` живут от того же ключа) |
| `puzzle.word` ⊂ `WORD_AUDIO` | — | **47/47, все есть** (проверено скриптом: карта 186 ключей) |
| `ACTION_AUDIO` ключи (9 шт.) | — | **9/9, все есть** (`kakayabukvapoteralas`, `poteryalasbukva`, `poprobuiesherazpoteryalasbikva`, `molodec`, `netak`, `tripodryad`, `pyatpodryad`, `desyattigenii`, `uratiugadaldesyatslov`) |
| Стоп-условия | — | не сработали: `WORD_BY_LETTER` вне экрана не используется; все 47 слов записаны |

Другие вхождения `PUZZLES[...]` в файле: только :54 (объявление), :227, :230, :652, :653 — все учтены.

## A — random start (shuffle)

| Было | Стало |
|---|---|
| `const [puzzleIndex, setPuzzleIndex] = useState(0);` | + `const [shuffledPuzzles] = useState(() => shuffle(PUZZLES));` (перед ним, с комментарием) |
| `PUZZLES[0].word.length` (стартовый пропуск) | `shuffledPuzzles[0].word.length` |
| `const puzzle = PUZZLES[puzzleIndex];` | `const puzzle = shuffledPuzzles[puzzleIndex];` |
| `goNextPuzzle`: `PUZZLES.length`, `PUZZLES[next]` | `shuffledPuzzles.length`, `shuffledPuzzles[next]` |
| deps `goNextPuzzle` `[puzzleIndex, clearReactionTimers]` | `[puzzleIndex, clearReactionTimers, shuffledPuzzles]` (линт; `shuffledPuzzles` стабилен — useState-инициализатор, поведение не меняется) |

`currentMissing` остаётся согласованным: инициализируется и меняется вместе с
`puzzleIndex` (каждый раз `Math.floor(Math.random() * word.length)` нового пузла).
Шаффл живёт в файле, использовался для вариантов ответа.

## B — слово-награда

| Было | Стало |
|---|---|
| `const spokenWord = pickWord(correctLetter);` | `const spokenWord = puzzle.word.toLowerCase();` |

`playWordSound(spokenWord)` не менялась; TTS-фолбэк (`Speech.speak(spokenWord)`,
rate 0.8) теперь тоже произносит именно слово карточки. `rewardWordRef.current`
сохраняет то же самое значение — для паузы перед «Какая буква потерялась?» (R6-01).
`getWordDuration(spokenWord)` попадает в карту `WORD_DURATIONS_MS` для всех 47 слов
(все записаны), пауза при переходе считается от длительности mp3.

## C — TTS-аудит (останки нет, всё «mp3 или осознанный TTS»)

| Строка (после правок) | Что | mp3/TTS | Ключ | В карте? | Фолбэк активен? |
|---|---|---|---|---|---|
| 760–772 | побуквенное (звук буквы) | **TTS** | — | — | **intentional (AGENTS 2–7 / study: буквы — звуки, не имена)** |
| 782–795 | слово-награда | mp3 | `puzzle.word.toLowerCase()` | 47/47 ✓ | нет |
| 742–748 | «Молодец!» | mp3 | `molodec` | ✓ | нет |
| 686–692 | «Три подряд!» | mp3 | `tripodryad` | ✓ | нет |
| 694–700 | «Пять подряд!» | mp3 | `pyatpodryad` | ✓ | нет |
| 704–710 | «Десять! Ты гений!» | mp3 | `desyattigenii` | ✓ | нет |
| 808–814 | «Ура! Ты угадал десять слов!» | mp3 | `uratiugadaldesyatslov` | ✓ | нет |
| 828–834 | «Не так» | mp3 | `netak` | ✓ | нет |
| startVoiceSeq (текст-фраза, 585–590) | «Какая буква потерялась?» | mp3 | `kakayabukvapoteralas` | ✓ | нет |
| hintVoiceSeq, подсказка (889–894) | «Потерялась буква» + буква | mp3 | `poteryalasbukva` + letter | ✓ (`playLetterSound` mp3, буквы 33/33) | нет |
| hintVoiceSeq при 2 ошибках (869–876) | «Попробуй ещё раз, потерялась буква» + буква | mp3 | `poprobuiesherazpoteryalasbikva` + letter | ✓ | нет |
| SFX: 668 `correct` / 826 `wrong` / 234, 884, 899 `click` | SFX | mp3 | `correct` / `wrong` / `click` | ✓ | нет |

## D — Улучшения (Wave 2, не делать без согласования)

1. **`Puzzle.distractors` не учитывают все буквы слова** (`used = new Set([correctLetter])`).
   Для `currentMissing > 0` на словах с дублирующими буквами часть дистракторов
   отсеивается (например, КОТ при `currentMissing=2` отсеивает Т → добор из пула).
   Предложение: `used = new Set(puzzle.word.split(''))`.
2. **Побуквенное TTS для длинных слов** — слово на 2200 мс обрывает буквы после
   ОБЕЗЬЯНА (8 букв). Предложение: `Math.max(2200, 1100 + word.length * 350 + 300)`.
3. **`accessibilityLabel` на слоте-пропуске `_`** (renderWord, ~line 943).
4. **Тонкая настройка побуквенного rate** — 0.85 вместо 0.9 (не критично).
5. **`wordFilePlayedRef`** — подтверждено: сбрасывается в init-эффекте (:570), после
   `goNextPuzzle` новый init ставит `false` — не улучшение, а фиксированная проверка.
6. **`reactionVideo` / `useVideoPlayer(null)`** — на вебе/нативе проверено прогоном
   (видео-слот появляется и уходит при success/sad): крашей нет, улучшение не нужно.
7. **Guard при `showSummary`** — `goNextPuzzle` при открытой модалке срабатывает
   только по таймеру после 10-го ответа (модалка выезжает 2500 мс после 2400 мс
   раунда): пересечение маловероятно, но можно добавить `if (showSummary) return`
   в handleOptionTap / handleSkip — Wave 2.
8. **Описания a11y-кнопок** (`Пропуск`, 💡) уже есть; улучшение не требуется.

## Верификация (E1–E7)

- **E1 tsc:** `node node_modules\typescript\bin\tsc --noEmit --pretty false` — пусто, exit 0 ✓
- **E2 lint:** 0 errors, **44 warnings** (baseline ≤44 ✓)
- **E3 jest:** 10 suites, **68/68 passed**, exit 0 ✓
- **E4 check-env:** `node scripts/check-env.js` — exit 0 (2 известных варнинга: сирота `slogi/koshka.mp3`, cmd AutoRun) ✓
- **E5 export web:** exit 0, **21 JS-чанк**, **19 маршрутов** ✓
- **E6 браузер (localhost static dist):**
  - 6 перезагрузок `/missing-letter` → первые карточки СТУЛ, РЕКА, ХЛЕБ, КОРОВА, ДВЕРЬ, ОКНО — не КОТ, каждая новая ✓
  - Пропуск random-позиции: `_` каждый раз в разных местах ✓
  - Тап по верному варианту (О_НО → «К»): искры ✨⭐🎉, `solved` (Подсказка disabled) ✓
  - Через раунд auto-переход на следующее пузло (МОРКОВЬ, затем ОБЕЗЬЯНА по ⏭️) ✓
  - 💡 без краша ✓
  - Консоль: только известный RNW `useNativeDriver` warning ✓
  - Звук в браузере автоматизацией не слышен — код-путинки C-таблицы сверены
    статически (47/47 слов, 9/9 ключей); финальное прослушивание за владельцем.
- **E7 git status:** только `src/app/missing-letter.tsx` в двух коммитах + `docs/missing-letter-fix.md` (этот файл). Ассеты и другие модули не затронуты.

## Коммиты

1. `ebcca61` — `fix(missing-letter): случайный старт — shuffle PUZZLES, не всегда КОТ (блок A)`
2. `8517eee` — `fix(missing-letter): слово-награда = слово карточки, удалён dead code pickWord/WORD_BY_LETTER/missingIndex (блок B)`
3. `d71cfe2` — docs-коммит с этим отчётом (блоки C/D, верификация E1–E7).

## Что не сделано и почему

- **Побуквенное TTS — intentional, НЕ убрано.** По AGENTS для 2–7 лет звук буквы
  (а не имя) — часть дидактики. Замена на `playLetterSound` (имя «ка») сломает
  механику. Вопрос владельцу: (а) оставить как есть; (б) убрать «к, о, т»
  и оставить только mp3 слова; (в) записать 33 звука букв (отдельная задача,
  `Audio3.md`).
- **D1–D3, D7** — Wave 2, требуют отдельного согласования (меня поведение UI).
- **Звуковые прослушивания E6** — средствами браузерной автоматизации недоступны;
  статическая сверка 47/47 + 9/9 доказывает, что TTS-фолбэк не активен ни на
  какой карте.
- **`Readme.md`** — не трогал: это дневник владельца, а отчёт вынесен в `docs/`
  (правило «не трогать TODO-разделы»; добавить дату-строку — на усмотрение владельца).
