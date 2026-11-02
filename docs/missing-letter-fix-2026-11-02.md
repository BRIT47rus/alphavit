# missing-letter — фикс P1-1, P2-1…P2-4, P3-1…P3-9 (2026-11-02)

Ревью `src/app/missing-letter.tsx` (2026-11-02) фиксится целиком: 10 атомарных
коммитов + один коммит C3-дополнения из живого прогона (см. «Неожиданности»).

## Резюме
- **P1-1:** свайп работает с любого индекса (`goNextRef` вместо замыкания
  первого рендера).
- **P2-1:** похвала серии после конца «Молодца» (100 + molodec + 150 ≈ 1250 мс
  при molodec = 1000 из карты, фактически «Молодец» доигрывает весь).
- **P2-2:** подсказка после конца «Не так» (netak + 150 ≈ 1200 мс), обрыв
  «Не так» на 0.58 с убран.
- **P2-3:** «Ура!» доигрывает: модалка на 2200 (было 2500), `showSummaryRef`
  ставится синхронно в `handleOptionTap` **до** `schedule(goNextPuzzle, 2400)`,
  фраза нового пузла не играется при `showSummaryRef.current = true` (guard в
  init-эффекте и в `goNextPuzzle`).
- **P2-4:** тишина 300–400 мс вместо 1500 — формула `max(300, dur − 1100)`.
- **P3-1:** `pendingTimeoutsRef` фильтрует выполненные id.
- **P3-2:** `buttonScales` удалён; `wordFilePlayedRef` оставлен с комментарием
  (Заготовка Wave 2: опция «побуквенно» через Settings).
- **P3-3..6:** a11y — слот `_` (label «Пропущенная буква»), `progressbar`
  (role + `aria-valuemin/max/now` + label), 4 `scoreBox` (labels), 2 кнопки
  модалки (role + label).
- **P3-7:** `play()` с catch — тайпинг `play(): void`, гасим промис через
  `Promise | undefined` каст; на web консоль остаётся чистой от ошибок самого
  экрана (известное abort — см. «Неожиданности»).
- **P3-9:** `goNextPuzzle` guard `showSummaryRef.current` (без добавления
  `showSummary` в deps).
- **INFO-1:** комментарий на избыточном `.toLowerCase()`.
- **Изменение UX:** модалка финала появляется на 300 мс раньше (2200 вместо
  2500).
- **Не закрыто:** P3-8 (дистракторы 22/47 — Wave 2, данные), Q4 (видео 4.04 с
  vs 1.5 с — вопрос владельцу), P3-10 (литералы в styles — Wave 2).

## Инвентаризация (блок 0)

| Пункт | Строка (реальные) | Заметка |
|---|---|---|
| `useRef(PanResponder.create` | :221–247 | замыкание первого рендера; `goNextPuzzle()` в :237, `if (!reduceMotion)` в :228 |
| `goNextPuzzle = useCallback` | :603–610 | deps `[puzzleIndex, clearReactionTimers, shuffledPuzzles]` — соблюдено |
| P2-1: `tripodryad/pyatpodryad/desyattigenii` | :692/:700/:710 | `schedule(..., 300)`; `molodec` стартует на 100 (:746–757) |
| P2-2: hintVoice | :852–861 | `schedule(..., 600)` |
| P2-3: модалка | :795–807 | `setShowSummary(true)` на 2500; `goNextPuzzle` на 2400 в :811–813 |
| P2-4: rewardMs | :579–595 | формула `Math.max(300, rewardMs + 200)` в :595 |
| P3-1: schedule | :426–430 | не фильтровался |
| P3-2: buttonScales / wordFilePlayedRef | :211 / :195 | `useSharedValue` импорт остаётся актуален в других местах |
| P3-3: слот `_` | :927–942 | текст с `_` |
| P3-4: progressBar | :1049 | |
| P3-5: scoreBox ×4 | :969/:984/:1003/:1023 | 4-й условный (`streak > 0`) |
| P3-6: кнопки модалки | :1361–1379 | Продолжить / В меню |
| P3-7: `reactionPlayer.play()` | :282 | в `useEffect` :277–289 |
| P3-9: guard | :603 | showSummary блокирующий вход |
| INFO-1: `.toLowerCase()` | :761 | |

### Стоп-условия (пройдены)
- `ACTION_DURATIONS_MS` **экспортируется** из `assets/../utils/actionAudio.ts`
  (`:122`) — стоп не сработан; импорт добавлен в блоке B.
- `goNextPuzzle` — `useCallback` — стоп не сработан.
- `pendingTimeoutsRef` не фильтровался (P3-1 нужен — не дублировался).

### Фактические значения из `ACTION_DURATIONS_MS`
Немного отличается от ревью (таблица — источник истины, ffprobe):
`molodec` 1000 · `netak` 1050 · `tripodryad` 1200 · `pyatpodryad` 1400 ·
`desyattigenii` 2200 · `uratiugadaldesyatslov` 2800 · `poteryalasbukva` 1600 ·
`poprobuiesherazpoteryalasbikva` 2750.
Fallback-значения в коде оставлены как из ревью (960 / 1040), в рантайме берётся
карта.

## Правки по блокам

| ID | Файл:строка (до↔после) | Было | Стало | Проверка |
|---|---|---|---|---|
| A | PanResponderRelease | `goNextPuzzle()` из замыкания | `goNextRef.current()` | свайп листает |
| A | PanResponderMove | `if (!reduceMotion)` | `if (!reduceMotionRef.current)` | тоже |
| A | useRef над PanResponder | — | `goNextRef`, `reduceMotionRef`, `showSummaryRef` + 3 useEffect после `goNextPuzzle` | state синхронизируется |
| B | :692/:700/:710 | `}, 300)` | `}, 100 + ACTION_DURATIONS_MS['molodec'] + 150)` | «Молодец» доигрывает |
| B | :861 | `}, 600)` | `}, ACTION_DURATIONS_MS['netak'] + 150)` | «Не так» доигрывает |
| C1 | :796 | 2500 | 2200 + `showSummaryRef.current = true` до schedule 2400 | модалка раньше |
| C2 | init-эффект | — | `if (showSummaryRef.current) return;` перед `playVoiceSequence` | фразу новом пузла не играет |
| C3 | Продолжить / onRequestClose / В меню | — | `showSummaryRef.current = false` (+сброс navigatingRef — см. ниже) | ref синхронен |
| D | :595 | `max(300, rewardMs + 200)` | `max(300, rewardMs - 1100)` | тишина 300 |
| E | schedule | `setTimeout(fn, ms)` | `setTimeout(() => { filter; fn(); }, ms)` | не растёт |
| F | :195/:211 | buttonScales / wordFilePlayedRef | удалил / комментарий | tsc 0 |
| G1 | слот `_` | — | `accessibilityLabel="Пропущенная буква"` | aria-label в DOM |
| G2 | progressBar | — | role/label/`aria-*` (`aria-valuemin/max/now` + `accessibilityValue`) | role в DOM |
| G3 | 4 scoreBox | — | 4 labels (`Собрано за сессию`, `Всего собрано`, `Звёзды`, `Серия`) | labels в DOM |
| G4 | 2 кнопки модалки | — | role=button + labels «Продолжить игру» / «Вернуться в главное меню» | role в DOM |
| H | :282 | `play()` bare | `play() as unknown as Promise\|undefined; played?.catch(() => {})` | без ошибок JS |
| I | :603 | — | `if (showSummaryRef.current) return;` | guard |
| J | :761 | — | комментарий | есть |

## Коммиты (атомарно)

```
b2011a7 fix(missing-letter): свайп через goNextRef, не замыкание первого рендера (P1-1)
37d71c7 fix(missing-letter): тайминги похвалы серии и подсказки — из ACTION_DURATIONS_MS (P2-1, P2-2)
ef89c2a fix(missing-letter): «Ура!» не обрывается фразой нового пузла (P2-3)
99b51f2 fix(missing-letter): формула rewardMs от нового тайминга (P2-4)
49636f2 chore(missing-letter): pendingTimeoutsRef фильтрует выполненные id (P3-1)
af8ae47 chore(missing-letter): удалить мёртвый buttonScales (P3-2)
cb7e28a fix(missing-letter): a11y — progressbar, слот _, scoreBox, кнопки модалки (P3-3..6)
b5e5848 fix(missing-letter): play().catch на web — без AbortError (P3-7)
e1013ac fix(missing-letter): goNextPuzzle guard на showSummary (P3-9)
6f015c1 chore(missing-letter): комментарий на избыточный toLowerCase (INFO-1)
ac071b1 fix(missing-letter): «Продолжить» сбрасывает navigatingRef — свайп/⏭ после модалки работают (P2-3/C3 живой прогон)
```

## Неожиданности из живого прогона (добавка C3)

Открылся реальный переходный кейс в связке P2-3/P3-9, который ревью не нашло:

- 10-й верный ответ ставит `navigatingRef.current = true` и планирует
  `goNextPuzzle` на 2400.
- С P2-3 переход теперь блокируется guard'ом (P3-9 → return) — init-эффект
  нового пузла не запускается, а именно он сбрасывает `navigatingRef`.
- Поэтому после «Продолжить» экран оставался «залоченным»: свайп и кнопка ⏭
  проверяют `navigatingRef.current` и игнорируют вход.
- Лив-прогон подтвердил: после фикса «Продолжить» сбрасывает и
  `showSummaryRef`, и `navigatingRef` — свайп сразу после «Продолжить» листает
  новый пузл («К_ЗА» после СЫР).

Дополнительно в `onRequestClose` и «В меню» — тот же сброс (логика «модалка
закрыта любым способом → экран жив»).

## Верификация (K1–K7)

- **K1 tsc:** пустой вывод (`node node_modules\typescript\bin\tsc --noEmit --pretty false`).
- **K2 lint:** 0 errors / 43 warnings (baseline ~44; в `missing-letter.tsx`
  предуп­реждения предсуществующие: `safeHaptic`/`backBtnSize` unused,
  `set-state-in-effect` в init-эффекте, exhaustive-deps init-эффекта;
  в deps на ref не добавляли — ref корректен).
- **K3 jest:** 68/68 (10 suites).
- **K4 check-env:** exit 0 (2 предупреждения — известные, владельца Admin-патч
  Windows AutoRun и сирота `koshka.mp3`).
- **K5 export:** `expo export --platform web` exit 0; 21 чанк, 19 маршрутов.
- **K6 браузер (`dist`, localhost):**
  - Открывается `/missing-letter`, slot «_» живёт.
  - **A — свайп** (synthetic TouchEvent): `М_ШИНА → КУРИЦ_ → ГО_А` — из
    не-первого индекса листает вперёд через `goNextRef`. Обратного
    перескока нет.
  - **B — 3 подряд** ( series через клики correct ): серия 3 достигнута,
    «Три подряд» пройден по коду; расстройств аудио-очереди console нет
    (аудио в headless не посадить, замеров на слух нет).
  - **G a11y в DOM:** `[role=progressbar]` → label «До звезды 0 из 5»,
    `aria-valuemin/max/now` = 0/5/{streak}; scoreBox labels обновляются
    живым `Собрано за сессию: N` / `Всего собрано: N` / `Звёзды: N` /
    `Серия: N`; слот «_» → label «Пропущенная буква»; кнопки модалки —
    role=button + label.
  - **I — guard при модалке:** свайп при открытой модалке не перескакивал:
    после «Продолжить» пазл под модалкой был ровно 10-й «СЫР».
  - **C — «Продолжить» → `showSummaryRef=false`, `navigatingRef=false`:**
    свайп после «Продолжить» срабатывает (новый пузл `К_ЗА`).
  - Тумблер «Включить озвучку» не трогали в прогоне (вне сетапа headless).
  - Консоль: только известный `useNativeDriver` RNW и один `AbortError` от
    видео-реакции — **не из экрана** (см. ниже).
- **K7 git:** только `src/app/missing-letter.tsx` (+Readme.md, отчёт).

## Что не закрыто и почему

- **P3-8 (дистракторы 22/47 из полного алфавита, а не из данных)** —
  Wave 2, данные.
- **Q4 (видео 4.04 с против REACTION_SHOW_MS 1.5 с)** — вопрос владельцу.
- **P3-10 (литералы в styles)** — Wave 2.

## Известное поведение, признанное правильным

- **`AbortError: play() request was interrupted` в консоли на web** —
  идёт из `node_modules/expo-video` (`VideoPlayer.web.tsx: play(): void { video.play(); }`).
  HTMLVideoElement.play() возвращает Promise, который не ловится внутри
  библиотеки; наш экран после правки P3-7 всегда гасит свой промис через
  `?.catch`, но сам video-element лог Chromium печатает ‘независимо’.
  Убирать со своей стороны — только патчить expo-video или убрать видео, что
  вне задачи. Не из нашего кода.
- **а11y Value на progressbar**: на RNW этой версии `accessibilityValue`
  (объект) не мапится в `aria-value*` — поэтому добавлены прямые ARIA-пропсы
  `aria-valuemin/max/now` (стандартные RN-пропсы ARIA), `accessibilityValue`
  остаётся для native.
