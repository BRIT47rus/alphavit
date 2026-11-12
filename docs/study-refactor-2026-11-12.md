# Разнос study.tsx на хуки (2026-11-12)

Цель: `src/app/study.tsx` ≤ 600 строк, поведение не меняется. Исходная точка — `0b1db81` (волна фиксов 2026-11-12 уже в коде).

## Итог

| | Строк |
|---|---:|
| `study.tsx` до (git, `0b1db81`) | 1420 |
| `study.tsx` после (`d402193`) | **599** |

Счётчик строк — `git show <commit>:src/app/study.tsx` / `Get-Content | Measure-Object -Line`.

## Что вынесено → куда

| Хук / модуль | Строк | Что внутри | Заменяет в экране |
|---|---:|---|---|
| `hooks/useStudyProgress.ts` | 47 | `studied` + загрузка, `markStudied` (guard по `studiedRef`, `addStars(1)` P2-8, fire-and-forget + reportError) | состояние `studied`, `studiedRef`, `markStudied`, load-эффект |
| `hooks/useLetterSpeech.ts` | 116 | `speakSeqRef`, таймер слова, `cancelPending`, `speakWord`/`speakVariantWord`, `wordText`/`wordKey`, `showLetterWord`/`showVariantWord` | озвучка букв/слов, `startWord`, `presentLetter` (остался в экране, вызывает хук) |
| `hooks/useVideoFlip.ts` | 132 | `pendingVideoRef`, `playingLetter`/`expandedLetter`, `flipValues`, `cellPlayer`/`expandedPlayer`, эффекты плееров, `flipToLetter`, `flipBack`, `handleExpandVideo`, `closeExpanded`, `pauseVideos`, `resumePendingVideo`, `isPendingVideo` | флип, видео-плееры, fullscreen |
| `hooks/useRhymeModal.ts` | 99 | состояние модалки, `clearRhymeTimers`, `playRhyme` (P2-3: деление по `RHYME_DURATIONS_MS`, +100 мс), `closeRhyme` | блок «СТИХ» |
| `hooks/useStudyGrid.ts` | 255 | фильтр + `changeFilter` (сброс страницы), пагинация (волна D), замеры шапки (`onLayout` → refs), `gridH`, `fitGrid`, `cellSize` (P2-6 `maxCellSize` 200), hitSlop, `cardSizes` | фильтр, пагинация, вся геометрия |
| `hooks/useCardTapQueue.ts` | 97 | `cardRef`-логика, `cardBusyRef`, очередь макс 1 (P2-2), token страховки, `variantIndices`, `getVariantIdx`, `cancelQueuedTap` | смена варианта, `setVariantIdx` |
| `hooks/useSparkNotes.ts` | 46 | `sparks`, `fireSparks`, гейт нот 350 мс (P2-7) | `sparks` memo, `fireSparks` |
| `hooks/useLetterHint.ts` | 85 | `hintsLoaded`, подсказка 👇 (один раз, `@alphabet_hints_shown`), `registerCell`, `handleCellLayout`, `rootRef`/`gridRef` | подсказка, регистрация ячеек |
| `hooks/useWelcomeVideo.ts` | 109 | кружок-видео, автоскрытие 6.3 с, `hideWelcome`, `resetWelcome`/`stopWelcome` для фокуса | welcome-состояние и эффекты |
| `components/study/studyStyles.ts` | 152 | `StyleSheet` экрана без изменений | `const styles` |
| `utils/studyHelpers.ts` | 12 | `saveJson`, `reportMissingVoice`, `MIN_TAP`, тип `Schedule` | локальные копии |

Всё остальное в экране: `useResponsive`, `useTimers`, `bgGlow` (фон), `confetti`/`celebrate`, фокус-эффект (аудио-cleanup), обработчики `handleLetterPress`/`handleRepeatWord`, JSX.

## Отступления от плана

- **`useStudyGrid` вынесен целиком**, не «только фильтр». `gridH`/`cellSize` зависят от `onLayout` шапки, но это обычные refs и state внутри хука — экран их больше не считает, сохранены дословно.
- **Добавлены хуки, которых не было в плане:** `useLetterHint`, `useWelcomeVideo`, `studyStyles`. Без них экран оставался бы ~750 строк.
- **Фокус-эффект остался в экране** (как требовал план). Внутри он вызывает `pauseVideos`, `resumePendingVideo`, `stopWelcome`, `resetWelcome`, `cancelPending` — все стабильные (`useCallback` с пустыми или стабильными deps). Поэтому cleanup не перезапускается при пересоздании плеера — та же защита, что была в исходном коде (комментарий про `Speech.stop()`).
- **`useCardTapQueue` держит и индексы вариантов**, потому что они меняются только в цикле смены варианта.
- **Refs из хуков не передаются в deps экрана.** ESLint `react-hooks/exhaustive-deps` считает `ref`, пришедший из хука, нестабильным. Поэтому: `pendingVideoRef` → `isPendingVideo()`, `variantIndicesRef` → `getVariantIdx()`, `cardRef` создаётся в экране и передаётся хуку параметром.
- **Коммиты не все атомарные.** Последний коммит `d402193` объединяет `useLetterHint`, `useWelcomeVideo` и `studyStyles`: эти три куска переплетены в одном `study.tsx`, и разрезать их без промежуточных сломанных состояний было бы дорого. Предыдущие коммиты (A–G) — по одному хуку.

## Что НЕ вынесено и почему

- **JSX (~290 строк)** остался в экране: структура не менялась. Дальнейший вынос = компоненты (`GridPager`, блок кнопок `Повторить/Стих`), не хуки.
- **Фокус-эффект с аудио-cleanup** — в экране (см. выше).
- **`bgGlow` и `celebrate`/`confetti`** — 20–25 строк на место, в хук не выделял.

## Правки волны 2026-11-12 — сохранены

- a11y: `aria-selected`, `accessibilityLabel` «Буква А, изучена» — в `LetterCell` без изменений; проверено в DOM (метка `Буква А, изучена` появилась после изучения).
- P2-1: сброс `activeLetter` при фильтре, `cancelPending`, `stopLetterSound` — в `study.tsx` (обработчик `onChange` фильтра).
- P2-2: очередь тапов по карточке макс 1, token страховки — в `useCardTapQueue`.
- P2-3: подсветка стиха по `RHYME_DURATIONS_MS` — в `useRhymeModal`.
- P2-6: `maxCellSize` web 200 — в `useStudyGrid`.
- P2-7: `lastSparkAtRef`, нота не чаще 350 мс — в `useSparkNotes`.
- P2-8: `addStars(1)` при первом изучении, guard по `studiedRef` — в `useStudyProgress`.

## Проверки

| Проверка | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit` после каждого шага | exit 0 |
| `npx.cmd eslint` по затронутым файлам после каждого шага | 0 ошибок, 0 предупреждений в `study.tsx`, `studyStyles.ts`, `studyHelpers.ts`, всех `use*` хуках |
| `npm.cmd test` (после последнего коммита) | 14/14 сьютов, **155/155 тестов** (в задании стояло 153 — тесты не менялись) |
| `npm.cmd run lint` (весь `src`) | 0 ошибок, **24 предупреждения** — ни одно в затронутых файлах (см. ниже) |
| `npx.cmd expo export --platform web` | exit 0 |
| `npm.cmd run check` | **exit 1** — ошибка TS в `src/app/game.tsx:735` (`locked` missing), **не относится к study** |

### Про `npm run check` и lint

- `game.tsx` и `components/game/AnimatedOptionButton.tsx` — незакоммиченные правки другой сессии (в `git status` они `M`). Моих изменений в них нет. Пока они не закоммичены и не доведены, `npm run check` падает. Кроме того, `npx tsc` на моих коммитах проходил с exit 0 — поломка появилась после того, как эти файлы изменились в рабочем дереве.
- Предупреждения lint: 24 (baseline был ≤ 23). Лишнее предупреждение — не в моих файлах; в предупреждениях есть `Confetti.tsx`, `AnimatedWord.tsx`, `videoPosters.test.ts` и др., к разносу не относящиеся.

## Живой прогон (сборка `expo export`, `python -m http.server`, встроенный браузер)

Проверено на `/study` (переход из меню «Учимся → Алфавит»):

- **Фильтры**: «Гласные» — 10 букв изучения, «Согласные» — 23 (сверено по `aria-label`, с учётом скрытых экранов).
- **Изучение и звёзды (P2-8)**: тап по «А» → `@alphabet_studied_letters = ["А"]`, звёзды +1. Тап по «Б» → `["А","Б"]`, звёзды 2 → 3. Повторный тап по изученной «А» (метка «Буква А, изучена») — звёзды не меняются (guard работает).
- **Видео-флип и fullscreen**: первый тап по видео-букве — видео в клетке; повторный тап — fullscreen (`<video>` 1 → 2); кнопка «Закрыть видео» скрывает overlay.
- **Стих**: тап по «Стих» — появилось «Играет...».
- **Ошибки консоли**: на `/study.html` (первая загрузка) — 0 ошибок. На `/` (меню) при гидрации — `React #418` (text mismatch). Меню не менял; проверю на базовой сборке (см. ниже).

### Не проверено живьём

- **Подсказка 👇** (`useLetterHint`): не появилась ни после первого видео-тапа по «Б», ни по свежей «В». В `@alphabet_hints_shown` ничего не записано. Логика хука переписана дословно (сверено построчно с `0b1db81`), но регрессию это не доказывает и не опровергает. Попытка сверки с базовой сборкой (`0b1db81`, `expo export` в отдельный worktree) не дала сетки в этой среде: экран «Алфавит» не отрисовался, тестировать там нечего. **Статус: открыто, нужна проверка на исходной сборке или на устройстве.**
- **33/33 → конфетти** (P2-8 на последней букве): не проходил все 33 буквы в прогоне; проверено только начисление за первую и вторую.
- **Очередь тапов по карточке (P2-2)**: по DOM не наблюдаемо (карточка без стабильных меток); проверено только, что код вынесен дословно и tsc/lint чисты.
- **Озвучка** (mp3, TTS, тишина при уходе) — аудио в среде не слышно.
- **reduceMotion** — системную настройку не переключал.
- **Натив (Android)** — не собирал.
- **Скриншоты** в браузере недоступны (окно не на переднем плане), визуальная проверка не делалась.
