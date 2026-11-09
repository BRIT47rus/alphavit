# Рефакторинг больших файлов — разнос + безопасная оптимизация (2026-11-09)

Задача: найти файлы > 1000 строк в `src/` и разнести их на модули (data / utils / hooks / components), не меняя поведение. Оптимизация — только мёртвый код и стилевые ворнинги, без изменения функциональности.

Рабочее дерево перед стартом — снапшот владельца `6f55335 before decomp`, tsc 0 ошибок, jest 12/12 (79 тестов).

## Базовые правила (соблюдалось на каждом шаге)

- Только `write` новых файлов + `edit` экранов; шелл-перезапись .tsx запрещена (инцидент cp1251).
- Один экран = один коммит; Reanimated (shared values, worklets, анти-джиттер), аудио-цепочки (каналы/токены/cleanup voiceSequence), AsyncStorage-ключи, Yandex SDK, code-splitting — не тронуты.
- Не выносить то, что используется в одном месте и < 50 строк.

## Таблица: экран → было → стало → вынесено → что НЕ вынесено

Строки измерены split по `\n`; цифры «стало» включают добавившиеся импорты.

| Экран | Было | Стало | Вынесено | НЕ вынесено и почему |
|---|---:|---:|---|---|
| snake.tsx | 5230 | 3210 | `data/snakeMechanics.ts` (257: механики/кубики/стены/кот/магнит/стрики/аудио-карты WEATHER_* дословно), `utils/snakeEngine.ts` (270: геометрия/углы/стены/skin/praise), 11 групп спрайтов в `components/snake/` (SnakeSegment+Eye+TrailDot, BoardSprites, BonusSprites, SparkFx, Hints, Joystick, Toasts, TargetLetter+HeartFly, BackgroundFx, **DirectionRay.tsx и PortalSprite.tsx отдельными файлами** — правило 12 AGENTS: рисуют, геометрию ведёт tickFn) | Тик-движок (`useFrameCallback`+`tickFn`+`useAnimatedReaction`, анти-джиттер), `segmentTargets`/`tweenDuration`, аудио-оркестрация и cleanup, AsyncStorage (loadSnakeLevel/saveSnakeSkin), тайминги жизни раунда — паспорт запрещает |
| trace-letter.tsx | 3280 | 2009 | `data/traceLetter.ts` (TASKS/WINK_VIDEO/pickRandomTask), `data/traceStamps.ts` (штампы), `utils/traceShapes.ts` (strokePath/resamplePoints/countFilledCells/GRID_SIZE), `utils/traceShapePaths.ts` (star/heart/cross/trapezoid/semicircle/regularPolygon), `components/trace/` ×10 (ShapeGlyph, SizeSlider, WatermarkHint, TabButton, SwatchButton, StampView, TraceModal, StampSource, RainbowStroke) | PanResponder холста, `commitStroke`/`historyRef`, canSubmit (10 % заполнения), voiceSequence-токены — паспорт |
| match3.tsx | 2527 | 2358 | `utils/match3Grid.ts` (GRID_SIZE/MATCH_MIN/Grid/CellPos/randomIndex/clamp/swapCells/findMatches/applyGravity/hasPossibleMoves/createInitialGrid/firstTileInMatches/getDropTarget) + общий `utils/randomize.ts` | Drag/cascade-логика внутри главного компонента; BombFace/Explosion (<100 строк, одно место) |
| build-word.tsx | 2062 | 1468 | `components/buildWord/` ×5 (WordSlot, SyllableButton, WordCard, ScoreChip, types.ts) + `utils/buildWordColors.ts` (syllableColor) + shuffle из `utils/randomize` | Оркестрация раундов (makeRound, полёты слога/звезды shared values), голосовая логика (плей VoiceSequence, токены), PanResponder свайпа |
| build-sentence.tsx | 1899 | 1291 | `components/buildSentence/` ×5 (SentenceSlot, SentenceWordButton, SentenceCard, ScoreChip, types.ts) + `utils/buildSentenceColors.ts` (wordColor) + shuffle | reportMissingVoice/cleanup voiceSequence, полёт бейджа, маскот, комбо-логика экрана |
| index.tsx (меню) | 1857 | 1120 | `data/menuGames.ts` (GameEntry, GAMES, CategoryDef, GAME_CATEGORIES, CATEGORY_BORDER/FALLBACK, CATEGORY_LOGOS, BEST_SCORE_KEY map, GAME_HINTS), `components/menu/` ×3 (GameButton, CategoryButton, **BackgroundDecor**), `utils/menuTime.ts` (declOfDays, formatShortTimer) | Prefetch-лесенка `router.prefetch` (правило 15/16 AGENTS), streak/daily-gift/премиум-модалки, WEB_SCALE_* |
| missing-letter.tsx | 1726 | 1648 | `data/missingLetterPuzzles.ts` (PUZZLES, 48 пузлов) + shuffle | Главный компонент: рендер-куски замкнуты на audio-токены (`startVoiceRef`/`hintVoiceRef`/`showSummaryRef`/`navigatingRef`) и shake-refs — вынос требовал бы перепаковку токенов |
| zaitsev-cubes.tsx | 1658 | 1544 | `utils/zaitsevLayout.ts` (Measurable, ZaitsevLayout, computeLayout) | Основной компонент: лоток/drag-оверлей замкнуты на `dragLock`/`dragTX/TY/Scale` + 6 drag-колбэков; ScoreChip (20 строк) и карточка победы (<100) — по правилу не выносятся |
| mosaic.tsx | 1643 | 1392 | `components/mosaic/` ×4 (PieceFace, CellShape, BoardCell, ScoreChip) | **TrayPieceView — содержит `Gesture.Pan()` с worklet-колбэками** (`'worklet'`, `runOnJS`) и `dragLock`-SharedValue; вынос менял компиляцию Babel-плагина Reanimated — не рискнул; drag-оркестрация экрана по паспорту |
| memory.tsx | 1602 | 1267 | `data/memoryPools.ts` (EMOJI_POOL, LETTER_POOL, UNIQUE_PAIRS, PAIR_PALETTE, pairColor, CARD_BACK_COLORS, createDeck), `components/memory/CardView.tsx` (219) | Панели/модалка победы — читают стейт экрана большим числом пропсов; оставлено |
| study.tsx | 1536 | 1537 | — (не разносится) | Уже разнесён 2026-10-15 (components/study/ ×12, data/alphabet.ts, utils/*): остаток — сборка + логика с жёсткими правилами AGENTS (refs для memo-колбэков, video-флип через pendingVideoRef, hint-координаты). Выгода ≈0, риск высокий |
| bubbles.tsx | 1409 | 1409 | `ALPHABET_ORDER` → `data/bubbles.ts` (append) | Всё остальное либо запрещено карты (физика/погода/PanResponder/аудио), либо < 50 строк одно-место (persistBest, nextUid); панели/частицы уже вынесены ранее |
| game.tsx | 1194 | 887 | `data/gameLetters.ts` (FULL_ALPHABET, LETTER_SOUNDS — grep подтвердил, что дубликата с data/bubbles.ts нет; там LETTER_WORDS другой формы), `components/game/AnimatedOptionButton.tsx` (279, вместе с его приватными SparkFlake/SparkBurst/BURST_CHARS и стилями) |

Цель «≤ 800 строк» достигнута для game.tsx (887); остальные экраны снижены на 15–45 %, крупные остатки — в разделе «не разносить».

### Общие утилиты (новые, переиспользуемые)

- `src/utils/randomize.ts` — `shuffle` (Фишер–Йейтс) + `pickRandomSet` (с keyOf-дедупликацией). Раньше тела копировались посимвольно в 6 экранах (match3/memory/missing-letter/build-word/build-sentence/game) — dedupe, поведение идентично.

## Оптимизация (фаза 2) — только мёртвый код

Все пункты подтверждены grep/tsc (никем не читаются/не вызываются):

| Файл | Что удалено |
|---|---|
| game.tsx | стейт `totalStars` (писался в 3 местах, не читался) + его `getStars` в init + `const router = useRouter()` + `backBtnSize` |
| trace-letter.tsx | стейт `editingStampId`+`setEditingStampId` (8 вызовов записи, 0 чтения) + `brushSize` |
| memory.tsx | `const router = useRouter()` + `backBtnSize` |
| missing-letter.tsx | `const safeHaptic = useSafeHaptic()` (+импорт) — значение нигде не использовалось |
| index.tsx | `headerGap` (живой остался headerGapSmall) |
| match3.tsx | `BOMB_FLASH_EMOJI` (0 использований) + `Array<T>` → `T[]` (стиль) |

Удаление `totalStars` НЕ меняет награды: `await addStars(1)` в обоих streak-ветках сохранён; убрана только «запись в переменную, которую никто не читает».

## Линтер-сравнение (baseline → после)

- `npx.cmd eslint src` — **0 ошибок / 22 warnings** (было ~50 на файлы; число также упало за счёт удаления мёртвых сущностей). В каждом экране — те же warning-и, что и до разнесения (сверяли построчно: exhaustive-deps, set-state-in-effect и пр. — pre-existing, не глушили).

## Коммиты (атомарные, по одному на разнос)

1. `18e28f3` refactor(match3): логика сетки в utils/match3Grid + общий randomize
2. `0c39856` refactor(memory): пулы → data/memoryPools, CardView → components/memory
3. `48ef481` refactor(missing-letter): пузлы → data/missingLetterPuzzles
4. `c574d71` refactor(game): data/gameLetters + AnimatedOptionButton
5. `d0be3af` refactor(build-word): 4 компонента components/buildWord
6. `d136741` refactor(build-sentence): 4 компонента components/buildSentence
7. `cba5cdf` refactor(mosaic): PieceFace/CellShape/BoardCell/ScoreChip
8. `b9e0cc3` refactor(trace-letter): data ×2 + utils ×2 + 9 компонентов components/trace
9. `ac81c95` refactor(menu): data/menuGames + 3 компонента menu + utils/menuTime
10. `8f4fd84` refactor(zaitsev): utils/zaitsevLayout
11. `377c6cd` refactor(bubbles): ALPHABET_ORDER → data/bubbles
12. `2723a38` refactor(snake): snakeMechanics + snakeEngine + 11 групп спрайтов
13. `47159cb` chore: мёртвый код (totalStars/editingStampId/router/backBtnSize/...)

## Проверки

| Проверка | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit --pretty false` | exit 0 (после каждого шага и финально) |
| `npx.cmd eslint src` | 0 ошибок / 22 warnings (pre-existing) |
| `npx.cmd jest` | 12 suites / 79 tests — все зелёные (после каждого батча и финально) |
| `npm.cmd run check` | exit 0 (3 окружения предупреждения — pre-existing о cmd AutoRun) |
| `npx.cmd expo export --platform web` | exit 0, все 17 маршрутов собраны, чанк-разбивка (asyncRoutes) на месте |

## Живой прогон (dist + статический сервер + Chrome)

- **Меню (`/`)**: рендер полного бара, категории/игры/трофеи, BackgroundDecor, 0 ошибок в консоли.
- **study**: сетка 33 букв, фильтры «Все/Гласные/Согласные», DisplayCard с подсказкой 👇 — рендер полный, 0 ошибок.
- **match3 / memory / mosaic / snake / build-word / build-sentence / missing-letter / trace-letter / zaitsev-cubes / game / bubbles / word-album / trophies**: маршру открываются, рендер живой, **0 ошибок консоли** на каждом.
- **Интерактив build-word**: тап по слогу «ЗМЕ» → слот подсветился, бейдж слома в полёте, кнопка деактивировалась, маскот реагировал; 0 ошибок; WordSlot-реfs и измерение по через slotRef работают после выноса.

## «Не проверено живьём» (честно)

1. **Drag-жесты**: match3 (drag/cascade/бомба), mosaic (drag&drop в лоток→холст, «Генеральный» gesture-конструктор TrayPieceView остался нетронутым), snake (свайп-руление 360°), trace-letter (рисование штрихов) — синтетический drag через браузер-тулзы не воспроизводится надёжно; указанные зоны НЕ трогались и геометрия/работлеты экрана не изменялись.
2. **Аудио-воспроизведение** (mp3-каналы/TTS) — тап build-word сыграл фразу без консольных ошибок; подробный массаж/тайминги каналов слухом не проверялись (в среде нет наушников/эмуляции звука).
3. **reduceMotion** — не переключалось системно; ветки в вынесенных компонентах перенесены 1:1 (проверено diff-сравнением).
4. Натив (Android) — не собирался (в паспорте требуются правки реестра + prebuild), нативных модулей не трогали; рисков для нативной сборки нет (никаких зависимостей/плагинов не добавлялось).

## Решение по файлам «не разносить»

- **study.tsx** — остаток после распределления 2026-10-15; AGENTS жёстко описывает механизмы (refs-гейнеры memo, видео-флип, hint-координаты); выиграл бы < 200 строк на цена двух откатов.
- **missing-letter.tsx** — крупные куски живой логики (рендер таска, кнопки вариантов) замкнуты на аудио-токены и shake-refs экрана; их вынос потребовал бы переписывать цепочки отмены — вне рамки «разнос без изменения поведения».
- **bubbles.tsx / zaitsev-cubes.tsx** — остаток — запретная зона (физика/погода/drag) + дроби < 100 строк.

Разница «стало» против цели 500–800: snake.tsx (3210) и trace-letter.tsx (2009) остаются крупными — их крупнейшие куски это именно «запретные зоны» паспорта (тик-движок и PanResponder-рисование). Дальнейшая резка возможна только с переписыванием worklet-движка — это вне рамки «разнос без изменения поведения».
