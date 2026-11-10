# Проект: AlphabetKids — детская игра "Буквоша"

> **ⓘ Историческая справка (2026-11-10).** Это исторический паспорт-дневник проекта (полный журнал работ «Что сделано», экраны, утилиты, ключи AsyncStorage, идеи). **Читать целиком не нужно** — только для конкретных волн/дат. Текущее состояние проекта — в **`PROJECT_STATE.md`**, правила для агентов — **`AGENTS.md`** (+ история правил в `AGENTS_HISTORY.md`), карта всех отчётов — **`docs/INDEX.md`**. Отчёты, датированные ≤ 2026-10-31, перенесены в **`docs/archive/`** — часть ссылок ниже ведёт на старый путь `docs/<имя>.md` (не переоткрывать: актуальный путь ищите по имени в `docs/INDEX.md`).

**Последнее обновление:** 2026-11-09
**Статус:** MVP + визуал + адаптивность + реклама + Яндекс SDK + единый стиль (цвета/тени/радиусы — в токенах) + фильтры + стихи. Готов к публикации на Яндекс Игры.

## ⏳ Блокирующие экраны загрузки: стартовый минимум + гейт входа в игру (2026-11-09)

Владелец: «при старте не убирать экран загрузки, пока картинки для категорий и игр, а также музыка с озвучкой не будут готовы. При заходе в игру — тоже экран загрузки». Реализовано поверх слоистых Tier 0–3; отчёты: `docs/blocking-loading-screens-2026-11-09.md` и `docs/webp-logos-words-2026-11-09.md`.

- **Стартовый минимум (`preloadStartup`, потолок 8 с):** 17 webp-логотипов + шапка, 33 mp3 букв, 4 первые actions («Собери слово», «Найди букву», «Молодец!», «Отлично!»), **первый трек музыки** (`prewarmFirstTrack`). Splash держится до готовности, **прогресс-бар в `#boot-splash`** пишется из `_layout` (web, DOM до React); по потолку — `reportError('media-preload-timeout')` и принудительное снятие (недогруженное дообслуживается по требованию). **Game Ready — после готовности минимума** (обоснование и запасной вариант в отчёте).
- **Гейт маршрута:** `<GameLoadingOverlay>` в `_layout` (один на все экраны) по `[pathname]` — держит «Загружаем игру…» (точки + полоса реального прогресса, БЕЗ TTS, `role="progressbar"`) поверх Stack'а, пока `preloadRouteCapped(route, 6000)` не прогреет пакет экрана (карта `ROUTE_WARM_SETS`); экран монтируется под ним; потолок 6 с — принудительное снятие + `reportError`. Повторный вход — из кэша промисов, без оверлея. Экранные `preloadForRoute` теперь делегируют тому же job'у (двойного декода нет). Новые наборы: слоги плиток match3, word-album.
- **Баг-фикс:** `data/mediaWarm.ts` был двойным UTF-8→cp1251 — пулы слов memory/missing-letter/trace-letter («РљРћРў» вместо «КОТ») молча не совпадали с `WORD_AUDIO` → их прогрев с утра не качал ничего. Файл развёрнут в чистый UTF-8, 48+47+18 слов выверены.
- **Кэш декодированных буферов** — уже был (канальные буферы + LRU 48 МБ PCM, утренняя волна); в этой волне — прогресс-колбэк `onOne` в `warmVoiceAssets`/`preloadImageAssets` и `prewarmFirstTrack` в musicPlayer.
- **Живо (dist + serve + Chrome):** splash с прогресс-баром и main-logo.png; гейт /game и SPA-переход /study (с TEMP-задержкой 3 с: visible → hidden за 3603 мс); повторный вход — без оверлея, экран сразу интерактивен; 0 ответов 4xx. **Не живьём:** реальный 3G/CDN, натив, сам факт ready() в iframe (см. отчёт).
- **Проверки:** tsc 0, jest 13/13 (85 тестов, +6 по прелоадеру), check exit 0, `expo export web` exit 0; lint 0 ошибок / 23 warnings (baseline 22 + 1 — `setGateRoute` по смене pathname, идиоматичный гейт, как 4 существующих в экранах).

## 🖼 Webp-волна владельца подключена: логотипы, слова, main-logo.png (2026-11-09)

Владелец заменил картинки на webp (имена те же): `logos/` — плоско, 17 webp + **main-logo.png** (единственный PNG); `words/` — 79 webp. Код ссылался на старые пути — **экспорт и 3 jest-сьюта падали** (tsc не ловит require картинок — ловит только export).

- `menuGames` (12 игр), `categoryIcons` (4 категории), `imagePrefetch`: `logos/webp/*` → `logos/*`; `alphabet` 79, `snakeWords` 34, `traceLetter` 18, `mosaicData` 18, `missingLetterPuzzles` 21, `zaitsevData` 31 — `words/*.jpg|.jpeg` → `.webp` (сверено с диском: 79/79 имён существуют, сирот нет).
- **main-logo.png** применён: boot-splash (`+html.tsx` → `/main-logo.png`, копия в `public/`) + шапка меню (`index.tsx`) + prefetch старта. Стили/размеры не тронуты. Нативные icon/splash в `app.json` — не тронуты (main-logo там не используется).
- Живо: меню, категория «Учимся», study, mosaic — webp чёткие, 0 ответов 4xx (единственный «failed» — известный RNW-артефакт placeholder'а expo-image, не файл). 15 новых `actions/*.mp3` владельца не тронуты. Отчёт — `docs/webp-logos-words-2026-11-09.md`.

## 🧩 Рефакторинг больших экранов: разнос без изменения поведения (2026-11-09)

Все файлы > 1000 строк в `src/app/` разнесены на модули (data / utils / components/<screen>) — **поведение не изменено**: Reanimated-worklets (анти-джиттер змейки, drag&drop мозаики), аудио-каналы/токены cleanup, AsyncStorage-ключи, Yandex SDK и code-splitting не тронуты. Полный отчёт с таблицей «было → стало» — `docs/refactor-large-files-2026-11-09.md`.

- snake 5230 → 3210 (`data/snakeMechanics`, `utils/snakeEngine`, 11 групп спрайтов в `components/snake/`; DirectionRay/PortalSprite — отдельными файлами по правилу 12), trace-letter 3280 → 2009, build-word 2062 → 1468, build-sentence 1899 → 1291, index 1857 → 1120, match3 2527 → 2358 (`utils/match3Grid`), game 1194 → 887; memory/missing-letter/zaitsev/mosaic/bubbles — вынесены данные и чистые куски, остальное — запретные зоны паспорта.
- Новая общая утилита `utils/randomize.ts` (shuffle + pickRandomSet) — тела функций раньше копировались посимвольно в 6 экранах.
- Мёртвый код удалён (стейт `totalStars`/`editingStampId` — писались, но никем не читались; `router`/`backBtnSize`/`BOMB_FLASH_EMOJI`/прочее); eslint `src`: 0 ошибок / 22 warnings.
- Проверки: tsc 0 ошибок, jest 12/12 (79 тестов), `npm run check` exit 0, `expo export --platform web` exit 0. Живой прогон дистрибутива (Chrome): меню + все 13 экранов — рендер и 0 ошибок консоли; тап по слогу в build-word работает. Не проверено живьём: drag-жесты (match3/mosaic/snake/trace — эти зоны не трогались), звук на слух, reduceMotion.

## 🗣️ Аудит TTS: 4 живых места, 35 мёртвых фолбэков, 33 файла в P1 (2026-11-09)

Вопрос владельца — где ещё звучит робот и что осталось записать. Статический аудит: код и ассеты **не менялись** (только чтение), живой прогон не делался. Полный отчёт — `docs/tts-audit-2026-11-09.md`.

- **Живой TTS — ровно 4 места:** `KidAlertHost.tsx:30` (озвучка всех 24 `showKidAlert`, `rate 0.85`, эмодзи из заголовков уходят в речь как есть), `PremiumLockModal.tsx:54` (««X» закрыта…» — **единственный вызов без `language: 'ru-RU'` и без `rate`**), `match3.tsx:1865` («Буква X» при тапе по собранной плитке) и `match3.tsx:1873` (слоги той же плитки, `rate 0.8`, фиксированный шаг 700 мс)
- **35 TTS-вызовов — мёртвый фолбэк** (`if (!played)`): game 7, match3 6, missing-letter 7, mosaic 5, parent-zone 3, study 7. Ключи/слова в картах есть → записывать по ним нечего. Проблема не в записи, а в **несогласованной политике**: snake/memory/build-word/build-sentence/word-album/zaitsev уже «тишина + `reportMissingVoice`», а эти шесть экранов всё ещё падают в TTS
- **Все голосовые карты заполнены:** 33 буквы, 207 слов, 179 слогов, 96 фраз, 25 предложений, 33 стиха букв, 89 стихов слов, 13 стихов кубиков. Пулы: LETTER_VARIANTS 85/85, LETTER_WORDS (bubbles) 102/102, PUZZLES 47/47, SNAKE_WORDS 34/34, ZAITSEV 31/31, MOSAIC 18/18, TASKS 18/18, BUILD_WORDS 89/89 (слова и стихи), SENTENCES 25/25, RHYMES 33/33
- **Реальные дыры — три:** 20 слогов match3 (ЗЕМ, РЕШ, ЦИЯ, РАБЛЬ, ВАТЬ, СТУЛ, ДВЕРЬ, ОК, БАСКЕТ, БОЛ, РИК, КРАС, ГРУШ, УТ, ФЛАГ, ХЛЕБ, ЦАП, ПОД, ЪЕЗД, КОНЬ — match3 вообще не импортирует `playSyllableSound`); `slot1..3` (`build-word.tsx:1298`) и `uroven2..3` (`snake.tsx:2989`) — код просит ключи с цифрой, в карте только `slot`/`uroven`, отсюда тишина и файлы-сироты; `ПАРАВОЗ` в `memory.tsx` — опечатка в данных, запись `паровоз` есть (чинится правкой слова, не записью)
- **Что записать, P1 = 33 файла:** 20 слогов (буквы не нужны — 33/33 в `bukvi/`, «Буква» уже есть в `actions/bukva.mp3`) + 5 ««X» закрыта. Открой за звёзды или посмотри видео.» + 8 диалогов (реклама/видео/подарок/«неверно»; 2 из них уже записаны — `otlichnotypoluchaeshzvezdu`). **P2 = 11** (слоты, уровни, премиум-диалоги — часть файлов уже лежит в `actions/` и просто не подключена), **P3 = 5** (длинные 8–12-секундные фразы сброса — экран родителя, ребёнку не адресованы). Итого при полном объёме 49, P1+P2 — 44
- **[D] подстановки и [S] медленный темп — варианты без решения за владельца (§7–8 отчёта):** числа в звёздах (убрать из речи / TTS / 100+ файлов), названия игр в PremiumLock (5 полных фраз / склейка «название + хвост» через `playVoiceSequence`), медленный темп (записывать сразу неспешно; отдельный «медленный» набор файлов не заводить)
- **Побочные находки:** 11 записанных, но не подключённых фраз в `actions/` (`coberislovo`, `igraotkruta`, `malozvezd`, `oshibakaneudalosotkritigru`, `vidionedosmotreno`, `igraivdrugieigriiliposmotrivideo`, `kakayabukvapoteralas`, `molodeceto`, `risuipalcem`, `slot`, `uroven` — похоже, писались именно под эти диалоги); 2 сироты в `slogi/` (`koshka.mp3`, `te.mp3`); 3 устаревших комментария, которые врут про отсутствие записей (`bubbles.tsx:838-840`, `trace-letter.tsx:1627`, `sounds.ts:282-283`)
- **Ограничение:** приложение не запускалось — какой голос `expo-speech` подставляет в iframe Яндекса и на Android, как движки читают эмодзи и реальные длительности новых записей не проверены; после записи мерить `ffprobe` и вносить в `ACTION_DURATIONS_MS`/`SYLLABLE_DURATIONS_MS`
- **Путь подключения:** match3 → `playSyllableSound` + `playVoiceSequence([{kind:'action',key:'bukva'},{kind:'letter'}])`; диалоги → необязательный `voiceKey?: string` в `showKidAlert` (`utils/kidAlert.ts` + `KidAlertHost`), чтобы записывать по одной реплике и не трогать остальные 24 (§7-C). Проверки: код не менялся → tsc/lint не запускались, дерево чистое кроме отчёта

## 🔣 Звук — волна B: match3 уходит от робота, 19 слогов в карту (2026-11-09)

Владелец записал недостающие слоги match3 (P1-1 аудита TTS) — они подключены, два **живых** `Speech.speak` экрана («Буква X» и слоги по тапу собранной плитки) убраны; полный отчёт с замерами — `docs/match3-syllables-wave-b-2026-11-09.md`.

- **Карта слогов: 179 → 198 ключей** (`SYLLABLE_AUDIO` + длительности, ffprobe 2026-11-09, округление вверх до 50): `зем/реш/ция/рабль/вать/стул/дверь/ок/баскет/бол/рик/крас/груш/ут/флаг/хлеб/цап/под/конь`. Слог `езд` **уже был в карте** (slog слова «Поезд», build-word/zaitsev) — владелец перезаписал `ezd.mp3` (замер 0.64 → **0.80**, под match3), ключ не дублировался. Оценки длительностей аудита занижены — реальный замер длиннее (ОК 0.45 → 0.80 и т.п.)
- **match3: тап собранной плитки = только mp3.** «Буква X» — склейка `playVoiceSequence([{action 'bukva'}, {letter}])` (`actions/bukva.mp3` + `bukvi/`); слоги — по одному `playSyllableSound` с паузой из `SYLLABLE_DURATIONS_MS` (одинарные гласные — `LETTER_DURATIONS_MS`) **+ 200 мс** — фиксированные 700 мс убраны; нет записи — `reportMissingVoice` (DEV-варн, без TTS, образец zaitsev/memory)
- **Быстрые тапы и cleanup:** новый тап — `handle.cancel()` + `stopSyllableSound()` + bump токена `replayChainRef` (отложенные слоги прежнего тапа не играют); `useFocusEffect`-cleanup гасит цепочку и каналы вместе с прежними `Speech.stop()`/`stopActionSound()`
- **Не тронуто:** 6 мёртвых TTS-фолбэков match3 и фолбэк других экранов (унификация — волна D); встроенный TTS-фолбэк шагов `playVoiceSequence` остался (мёртв на живом движке — замечание в отчёте)
- **Живой прогон (dist + serve + браузер, инструменты на speechSynthesis + fetch/network):** честно собраны плитки Радуга/Киви/Поезд свапами; тап по «Р» — fetch `slogi/ra,du,ga` + `actions/bukva` (буквы прогреты Tier-1 `mediaPreloader`, 0 сети); тап по «П» — fetch `slogi/po` **и перезаписанного `ezd`**; ловушка TTS — **0 срабатываний за всю сессию**; быстрый тап ×3 — 0 новых fetch (буферный кэш), робот молчит
- **Проверки:** tsc 0 ✚ lint 0 ошибок / 37 warnings baseline ✚ check exit 0 ✚ jest 12/12 (**79** тестов: +1 проверка волны B, счётчик карт 198) ✚ `expo export web` exit 0, все slogi в dist. **За владельцем:** тембр 20 новых mp3 на слух (держат ли фразы «ОК»/«УТ»), паузы между слогами на устройстве, натив + iframe Яндекса

## ⚡ Медиа-латентность: аудио по требованию, ранний prefetch, прогрев букв и постеров (2026-11-09)

Жалоба владельца: логотипы грузятся очень долго, тап по букве в «Азбуке» — чёрный экран вместо видео и долгая тишина перед mp3-озвучкой. Диагностика + фиксы без переписывания экранов; полный отчёт — `docs/media-loading-investigation-2026-11-09.md`.

- **Причина «долгого звука» (замеры, 2 коммита, 2026-11-09 фикс):** `initAudio()` резолвился только после fetch+decode всех 39 SFX, а его ждут и boot (меню позже), и любой голос (`playAssetOn` await initAudio — тап по букве ждал все 39 файлов). Буквы mp3 вообще не прогревались: каждый новый тап = network-раундтрип + `decodeAudioData` (локально +130…250 мс, на мобайле — секунды тишины). **Фикс в `utils/audioEngine.ts`:** `initAudio` резолвится сразу после создания контекста, 39 SFX декодируются в фоне; новый `getBuffersFor(key)` — декод по требованию с кэшем для любого не прогретого ключа («клик» до полной предзагрузки не теряется); `warmLetterAssets(sources)` — фоновое декодирование списка asset-модулей в канал букв. Тап→звук после фикса: **22–29 мс, ноль сети** (было +250 мс с fetch)
- **Причина «долгих логотипов» (гипотеза 1.9 подтвердилась):** `preloadMenuImages()` звался в `[booted]`-эффекте, т.е. ровно в момент монтирования меню — prefetch стартовал вместе с самими `<Image>`, а меню монтируется только после boot, который ждал initAudio. **Фикс в `app/_layout.tsx`:** `void preloadMenuImages()` — первая строка boot-эффекта, картинки (~0.66 МБ) качаются параллельно с initAudio/облаком; старт запросов 2721→**1181 мс** (локальный замер)
- **«Чёрный экран» видео — нет гонки статусов:** тап по букве сыграл постер до readyToPlay на тёплом И холодном кэше; VideoWithPoster работает (постер снимается по readyToPlay, mp4 стримится range-запросами 300/4499/300 Б — целиком mp4 не качается). Чернота возможна только в окне скачивания самого постера — он качался впервые в момент тапа. **Фикс:** `imagePrefetch.preloadVideoPosters()` — 38 webp (591 КБ: 33 буквы + 5 событий) в кэш expo-image после boot; тап по букве больше не качает webp
- **Фоновый прогрев после boot в `_layout`:** `warmLetterAssets(Object.values(LETTER_AUDIO))` — 33 mp3 букв (~0.5 МБ) декодированы к моменту входа в study; слова/фразы/слоги — по-прежнему лениво с канальным кэшем (полный warm всех ~480 mp3 не делаем — память)
- **Инструментарий замера (не зашит в сборку):** patch `decodeAudioData`/`AudioBufferSourceNode.start`/`pointerdown` сервера страницы + `performance.getEntriesByType('resource')`; синтетический `dispatchEvent(PointerEvent)` НЕ триггерит RNW `onPress` — для замеров только CDP-клик по a11y-ref
- **Проверки:** tsc 0 ✚ lint 0 ошибок / 37 warnings ✚ check exit 0 ✚ jest 12/12 (78) ✚ `expo export --platform web` exit 0; консоль — 0 новых ошибок (AbortError «video paused в фоновой вкладке» — артефакт скрытой вкладки инструмента, не реального ребёнка). **За владельцем:** приёмка на реальной CDN/сети Яндекса, натив, throttle 3G

## 🧅 Слоистая предзагрузка медиа Tier 0–3 (2026-11-09, вторая волна)

Владелец: «иногда нет картинок или чёрный экран — может предзагрузить всё на старте?» «Всё» = ~45 МБ файлов и ~480 МБ декодированного PCM — не влезает ни в Game Ready, ни в память. Сделаны 4 слоя; полный отчёт — `docs/media-preload-2026-11-09.md`.

- **Новый `utils/mediaPreloader.ts` — единая карта «что и когда»:** **Tier 0** = 17 webp-логотипов меню (~0.85 МБ) — стартует первой строкой boot-эффекта и **ждётся `markGameReady()` с потолком 2.5 с** (`preloadTier0Capped`); **Tier 1** = 33 mp3 букв (~0.56 МБ → ~4.6 МБ PCM) + 38 постеров видео (591 КБ) — фон сразу после Game Ready; **Tier 2** = слова/слоги текущего экрана из data-файлов (study 85 слов, zaitsev ~40 слогов, build-word ~120 слогов, build-sentence слова+25 предложений, snake 34, mosaic 18, missing-letter 47, memory 48, bubbles/game ~97, match3 12, trace-letter 18) — по одной строке `preloadForRoute('<route>')` в `useFocusEffect` 12 игровых экранов; **Tier 3** = 85 картинок слов (~15 МБ, только HTTP-кэш, без декода) по `requestIdleCallback` (web) / 5 с (native)
- **`audioEngine.ts` — LRU-бюджет PCM 48 МБ** (`cacheVoiceBuffer`): канальные буферы теперь пополняются и прогревом, поэтому самые «старые» записи вымещаются и при следующем тапе декодируются заново; играющий звук не обрывается (у source-узла своя ссылка на буфер). Новый generic `warmVoiceAssets(channel, sources)` — прогресс warm слов/слогов/предложений по каналам; `warmLetterAssets` оставлен как обёртка
- **Стихи (styhi/ + styhi_words/, ~15 МБ mp3 → 60+ МБ PCM), actions (96 фраз) и музыка НЕ греются осознанно:** декод on-demand быстрее вымещения; музыка и так стримится «текущий + следующий». `startMusic()` перенесён за markGameReady — первый трек (~1 МБ) не забирает полосу у Tier 0 в окне boot
- **Видео — правок не требуется (доказано):** на /study монтируется ровно ОДИН `<VideoView>` (замер DOM), постер виден при любом статусе кроме `readyToPlay`, `preload`-API в expo-video ~57.0.5 отсутствует (grep по типам пакета — 0 вхождений), mp4 грузится range-запросами. Апгрейд пакета — за владельцем
- **Дублированные списки слов** (missing-letter/memory/trace-letter — их пулы внутри app-файлов, а named exports у маршрутов Expo Router запрещены): в mediaPreloader продублированы только строки-слова, стареют безопасно (нет в карте → on-demand decode). TODO для владельца: вынести пулы в `src/data/` и заменить списки на импорты. Слоги memory не дублировали — разбор не алгоритмический (МЫШ|КА)
- **Замеры после:** Tier 0 завершается раньше Tier 1 (logos 515→1257 мс, letters старт 1263 мс, постеры 1269→2156 мс); тап по букве → звук **+5…+57 мс, ноль decode и ноль mp3-запросов**; вход на новый маршрут греет свой набор пачкой (zaitsev: 67 mp3-запросов при входе). Game Ready локально не вырос
- **Проверки:** tsc 0 ✚ lint 0 ошибок / 37 warnings ✚ check exit 0 ✚ jest 12/12 (78) ✚ expo export exit 0. **Не проверено живьём:** натив, Яндекс-iframe/CDN, throttle 3G, сама отправка ready() (только под платформой) — приёмка за владельцем

## 🧅 Медиа-волна 2: симптомы владельца — чёрный фон, слова с задержкой, «нет прогрева» (2026-11-09, вечер)

Повторная жалоба: «категорий/игр нет картинок на старте, тап по букве — чёрный фон ~1 с, левая карточка без картинки до 2 с, буква говорит и через ~2 с слово». Разбор в браузере (дистрибьютив + замер) нашёл причину первого порядка + 2 несработавших звена; полный разбор — `docs/media-preload-2026-11-09.md` (волна 2 сверху).

- **ГЛАВНОЕ (замер): прогрев слов/картинок вообще не работал — typeof-фильтр asset-модулей.** На web Metro бандлит `require('*.mp3')` как **строку-URI**, картинку варианта — **дескриптор-объект {uri}**, на native — число (проба в бандле: `AwordLookup=string`, `Aemoji=object` при `Aword=Арбуз`). Хелперы `wordSources/syllableSources/defaultStudyImageModules` пропускали только `typeof === 'number'` → на web отфильтровывали ВСЁ (wordsCount по сети = 0). Исправлено введением `WarmAssetSource = number | string | {uri}` в `data/mediaWarm.ts`, `audioEngine.warmVoiceAssets`, `imagePrefetch.preloadImageAssets`; **правило в AGENTS: typeof-фильтры ассет-модулей запрещены**
- **Чёрный фон ячейки (~1 с):** `readyToPlay` приходит РАНЬШЕ отрисовки первого кадра `<video>` (веб: canplay по метаданным) — постер снимался мгновенно, показывая чёрную подложку VideoView. `VideoWithPoster.tsx`: постер держится до ФАКТИЧЕСКОГО кадра — поллинг `player.currentTime > 0.02` каждые 80 мс, потолок 800 мс; сброс hold при смене плеера
- **Слово через ~2 с:** тап по букве играл БУКВУ мгновенно, а слово декодировалось «в ответственности тапа» (прогрев слова не работал, см. выше). В Tier 1 добавлены **слова ПЕРВОГО варианта каждой буквы** (`defaultWordSources`) — те же, что звучат на первом тапе: live-замер «арбуз»/«банан»/«кот» играют по расписанию с нулём mp3-запросов
- **Картинки категорий/игр на старте:** boot теперь включает `preloadTier0Capped(2500)` в свой `Promise.all` — splash держится, пока 17 логотипов не в кэше (на холодной сети потолок 2.5 с не даёт застрять)
- **Декомпозиция:** наборы прогрева — в чистый `src/data/mediaWarm.ts` (данные без сети), `mediaPreloader.ts` — только механика Tier-ов, `imagePrefetch.preloadImageAssets()` — generic пачка картинок
- **Замеры live (волна 2):** Tier-1 слов 33 доехали 2916→4655 мс, дефолт-картинки 30, постеры 38; тапы «А»(+22 мс)/«Б»(+11)/«К» — буква и слово из буферов, ноль mp3/decode в тапе. **За владельцем:** те же проверки на реальной сети/Яндексе + натив



## 🖼️ Долгая загрузка медиа: expo-image с плейсхолдерами + постеры видео (2026-11-06)

Симптом владельца — «пустоты» на месте картинок и чёрные прямоугольники видео, пока грузятся (критично в iframe Яндекса). Решение без переписывания экранов; полный отчёт — `docs/media-loading-fix-2026-11-06.md`.

- **Картинки → expo-image (~57.0.5):** все `<Image>` из react-native заменены на expo-image с `contentFit` (= resizeMode), плейсхолдером `APP_THEME.surfaceMuted` (подложка цвета токена вместо «дыры»), `transition 200` (плавное появление) и `priority` (high — логотипы игр/категорий/шапка/иконки; low — сетки альбома/трофеев). Экраны: index (GAMES×12, категории×4, шапка, 🎬/⚙️), study/DisplayCard, missing-letter, word-album, trophies, snake (облака/силуэт/подсказка/звезда), mosaic (призрак + карточка победы; SvgImage с clipPath НЕ тронут), zaitsev, trace-letter, build-word, build-sentence, parents, parent-zone, CelebrateIcon, WeatherParticle, WeatherLayer (молния bubbles), MusicButton, SnakeWinCard. `Animated.Image` в Confetti остался RN-овским (им ведёт RN Animated, native driver)
- **transition=0 — где соседние анимации уже ведут opacity:** BackgroundDecor, WeatherParticle/LightningBolt, летящие звёзды build-word/build-sentence/snake, CelebrateIcon (pop/bounce), DisplayCard (imageOpacity), пустые стейты внутри FadeIn, силуэт/подсказка змейки — иначе двойной fade = мигание
- **Предзагрузка меню:** `utils/imagePrefetch.ts` — 12 логотипов игр + 4 категории + main-logo-splash в кэш expo-image (`Image.prefetch`, expo-asset `downloadAsync`), зовётся в `_layout` после booted параллельно с markGameReady; ошибки глотаются. Дополняет `router.prefetch` (чанки), не заменяет его
- **Постеры видео:** expo-video ~57.0.5 постера НЕ имеет (проверено по типам пакета) → запасной вариант по ТЗ: `components/video/VideoWithPoster.tsx` — expo-image-постер (токенный плейсхолдер, transition=0) поверх VideoView до `statusChange → readyToPlay`; при статусе error постер остаётся + `reportError`. Подключён в 7 местах: study (cellPlayer в LetterCell, expandedPlayer в ExpandedVideo, welcome), missing-letter (success/sad), game (success/sad), match3 (magik), trace-letter (wink). Постер до ready и при ошибке — вместо чёрного прямоугольника
- **Генерация постеров:** `scripts/gen-video-posters.js` (ffmpeg 9.0.2 через child_process, первый кадр → webp 512px, q78): 33 буквенных в `assets/videos/posters/*.webp` + 5 событийных в `assets/images/events/posters/`; суммарно 591 КБ (9–30 КБ файл). Карта — `utils/videoPosters.ts` (`VIDEO_POSTERS`/`posterForLetter`/`EVENT_POSTERS`, slug'и = зеркала VIDEO_MAP) + тест `videoPosters.test.ts` (33 буквы VIDEO_MAP покрыты, событийные ключи на месте)
- **reduceMotion:** декоративные welcome-видео study/match3 больше не монтируются (`showWelcomeVideo = visible && !reduceMotion`, приём trace-letter/wink); видео-реакции success/sad оставлены (обратная связь, а не анимация); у постеров transition=0 — мгновенно
- **Проверки:** tsc 0 ✚ lint 0 ошибок / 36 warnings = baseline ✚ check exit 0 ✚ jest **12/12 (78)** — +1 сьют на постеры ✚ `expo export --platform web` exit 0; **бандл:** entry 1063→1063 КБ (281→281 gzip), `__common` 1543→1593 КБ (321→336 gzip, +15 gzip = runtime expo-image + карта постеров), чанк меню 50→47 КБ; в dist 38 постеров. **Живой веб-прогон** (expo serve + Chrome): меню (логотипы, категории, шапка, 🎬/⚙️/🎵), study (сетка, карточка слова, флип видео — без дыр; видео readyState 4), match3 (welcome с постером, гаснет по таймеру), missing-letter (карточка-рамка с img), trophies/word-album (иконки + empty-стейты), mosaic (SvgImage clipPath цел — 4 clipPath), консоль — 0 ошибок expo-image/expo-video, известный useNativeDriver-warning допустим
- **За владельцем:** постеры на 33 буквах (визуальная приёмка), рамка missing-letter, прозрачность/плавность переходов постера, нативная сборка Android (на этой машине — cmd/AutoRun, не блокер веба), reduce-motion приёмка

## 🌧️ Webp-волна 3: MusicButton-картинки, конфетти-звёзды, крупная погода, молния, чаще погодные события (2026-11-06)

Шесть правок по фидбеку владельца (отчёт — `docs/webp-wave2-2026-11-06.md` соседняя волна 2; полный отчёт волны 3 — `docs/webp-wave3-2026-11-06.md`).

- **A — MusicButton:** 🎵/🔇 → `UI_ICONS.musicOn/musicOff` (jpeg подключены как есть, не конвертировались): enabled → `ui-music-bg`, иначе `ui-music-off` (fallback — прежние эмодзи). Размер 0.6 кнопки + круглая маска `borderRadius: size*0.5` (jpeg с непрозрачным фоном иначе «квадрат»); логика toggle/context не тронута
- **B — Confetti:** эмодзи-частицы → `Animated.Image` из `weather-star` (5 вариантов, прозрачные стикеры; celebrate-star сознательно не взят — там непрозрачный бежевый фон, вращались бы «штампы»); источник фиксируется на piece при каждом trigger (не в рендере); API (`trigger`/`reduceMotion`), анимации (28 частиц, полёт+дрифт+вращение), reduceMotion-ветка — не тронуты; fallback-эмодзи остаётся в дереве рендера
- **C — частицы крупнее:** картинные глифы в `IMAGE_SCALE = 1.5` от прежнего эмодзи-кегля в обоих WeatherLayer (bubbles: снежинки s(12–22)→s(18–33), листья s(15–26)→s(22.5–39), искры s(11–20)→s(16.5–30); snake: капли 12–20→18–30, снежинки 12–22→18–33, листья 14–24→21–36, звёзды 8–16→12–24); только для картинок — добавлен хелпер `hasWeatherImage()` в weatherIcons.ts, эмодзи-fallback в исходном кегле; физика/количество/интро (☀️/🌙/интро) не тронуты
- **D — капли bubbles: не подключены:** в bubbles weatherField дождь/гроза — полоски-струи (kind 'drop', rainDrop/stormDrop), эмодзи 💧/💦 там нет; замена струй на картинки сломала бы дизайн (документировано комментарием у рендера полосок в FallParticle). Капли-картинки — только в snake. Добавление drop-спецификаций — отдельная задача
- **E — молния storm bubbles:** новая `LightningBolt` (source в useState+pickVariant) рендерится ребёнком `StormFlash` (первый, сильный слой period 3300ms): появляется и гаснет вместе со вспышкой без собственного таймера; SVG / частота вспышек не тронуты; размер `min(screenW*0.3, fieldH*0.45)`, позиция top-right; reduceMotion само исключает (вспышки не рендерятся при reduceMotion). В snake грозы нет (sunny/rain/snow/fog/autumn/night) — молнию не добавляли
- **F — чаще погоды змейки:** `WEATHER_CHANCE_BY_LEVEL` 0.2/0.35/0.5 → **0.4/0.55/0.7** (~×2; не 100 % — погода остаётся «событием»). Константа в snake.tsx (не snakeWeather.ts, как в ТЗ — по факту живёт там); первый раунд без погоды, WEATHERS_BY_LEVEL, speedMultiplier, MAGIC_SPAWN_DELAY не тронуты
- **Проверки:** tsc 0 · lint 0 ошибок / 36 warnings baseline · check/check-env exit 0 · jest 11/11 (75) · export exit 0; dist: ui-music-bg/ui-music-off-bg, weather-drop-*, weather-lightning-* присутствуют. Живой прогон за владельцем: MusicButton в двух состояниях (jpeg «медальоны» в круге — если выбиваются, обрезать в webp с прозрачностью; вариант — 0.6→0.55), конфетти-звёзды в study/memory/mosaic/snake/missing-letter, крупная погода в двух играх (не перекрывают ли поле), молния на грозе bubbles, погода змейки ≈40–70 % раундов
- **Открытые вопросы:** капли-картинки в bubbles (нужны drop-спецы в weatherField.ts); молния заметная/мелкая — размер одной цифрой; jpeg-кнопки музыки — перегенерировать прозрачным webp?

- **Пост-фидбек доработка (в тот же день, по открытым вопросам):** ① ui-music-* перегенерированы прозрачным webp (`ui-music-on/off.webp`, ffmpeg colorkey только по кремовому фону — белая кайма стикера сохранена; 21/36 КБ; jpeg-исходники остаются рядом, в бандл не попадают), маска с MusicButton снята → contain 0.7; ② в bubbles `weatherField.ts` добавлены капли-стикеры К СТРУЯМ (`addDropGlyph`): дождь +7, шторм +5 (reduceMotion 4/3), рендер идёт через WeatherParticle → weather-drop; ③ молния крупнее и прижата к углу: размер `min(screenW*0.35, fieldH*0.5)` (было 0.3/0.45), `top fieldH*0.03 / right screenW*0.07` (было 0.06/0.14) — центр поля свободен
- **Проверки:** tsc 0 · lint 0 ошибок / 36 warnings baseline · check/check-env exit 0 · jest 11/11 (75) · export exit 0; dist: `ui-music-on/off.webp` в бандле, jpeg-исходники — нет (нет require); weather-drop/weather-lightning на месте

## 🌐 Webp-волна 2: полный охват + логотип сплэша на весь контейнер (2026-11-06)

Аудит всех эмодзи-точек + сплэш-правка. Правило то же: файла нет — эмодзи остаётся; приёмка живьём за владельцем.

- **Логотипы — webp (logos/webp/, тот же арт, ~3× легче):** все 12 кнопок игр (GameEntry.logo) и 4 категории меню (CATEGORY_LOGOS) в index.tsx переключены на webp; шапка меню — main-logo-splash.webp 59 КБ вместо PNG 996 КБ. Новая карта utils/categoryIcons.ts (study/play/read/trophies, pickPrimary). jpg/png-оригиналы в logos/ не удалены (источники); logos/webp/trophies.webp пока не подключён — нет игровой кнопки «Трофеи»
- **Заменены на картинки:** 🎉 в SnakeBonusModal → CelebrateIcon popper pop (добавлен опциональный reduceMotion, прокинут из snake.tsx; 🚀 «Уровень N» остался — файла нет); 🎉 «Подарок получен!» trophies → popper pop; летящие звёзды build-word/build-sentence/snake → weather-star pickPrimary (30/24/r.s(34) px); PIN-звезда входа parent-zone → weather-star pickPrimary r.s(76); облака-декор холста змейки (BackgroundFx) → weather-cloud pickVariant на каждое (🦋 осталась — файла нет); 📖/🎬 в кнопках trophies («Альбом слов», «Открыть», «Получить»), parent-zone («Открыть альбом слов»), parents («Сложность слов») — пересобрано рядами View+Image+Text (View внутрь Text на native запрещён)
- **Оставлены эмодзи (осознанно):** баннер награды game.tsx «⭐ +1 звезда» — фон accentGold, жёлтая картинка звезды контраст не улучшит (решение владельца); счётные чипы ⭐/🏅/🔥/✅ всех шапок; заголовки секций trophies (🏆/🥇/🎖️) и parents/parent-zone (📚/🔊/🧩/🎨/🛡️/📊); заголовок «📖 Альбом слов»; игровые объекты (пузыри, кубики, штампы, 💥 match3, кубики-события). syllables.tsx — такого экрана нет, пропущен
- **Не тронуты:** MusicButton (ui-music-* зарезервированы), Mascot.tsx (позы 🐱/😸/😿/🙀/😻/🤔 — отдельная волна), PremiumLockModal, Confetti.tsx, BackButton (SVG-стрелка, не эмодзи)
- **Неподключённые группы (P1-кандидаты):** EMPTY.search, UI_ICONS.musicOn/musicOff, MENU_DECOR.rainbow, CELEBRATION.fireworks, WEATHER.lightning, logos/webp/trophies.webp
- **Сплэш, причина «лого висит маленьким» — A+B:** карточка фиксированная 108×108 и img 70% от неё (≈76 px). Правка +html.tsx: карточка clamp(180px, 24vh, 260px), border-radius clamp(28px, 5vh, 48px), padding: 0; img width/height 100% + object-fit: contain + display: block; источник /main-logo.jpg → /main-logo-splash.webp (прозрачный, 59 КБ < 100 КБ), файл скопирован в public/ (там остаётся main-logo.jpg — резерв, судьба за владельцем). Не тронуты: id boot-splash, градиент, точки, prefers-reduced-motion, скрытие в _layout (по id)
- **Проверки:** tsc 0 · lint 0 ошибок / 36 warnings baseline · check/check-env exit 0 · jest 11/11 (75) · expo export --platform web exit 0; в dist: корень содержит main-logo-splash.webp, dist/index.html — <img src="/main-logo-splash.webp"> и CSS .boot-splash__badge img { width: 100%; height: 100%; object-fit: contain; display: block }; в dist/assets/assets/images присутствуют 74 из 75 групп (не подключается только trophies.webp). За владельцем: сплэш на разных высотах экрана (180–260 px), ряд «картинка+текст» в trophies/parent-zone/parents, PIN-звезда, бонусные модалки змейки, перемешивание облаков змейки
- **Открытые вопросы:** мелкие 🏅-бейджи — прозрачный вырез или оставить; позы маскота картинками (отдельная волна); судьба main-logo.jpg в public/ (резерв после смены источника сплэша)

## 🖼️ Webp-иллюстрации всех каналов: декор меню, иконки шапки, пустые стейты, праздники, погодные частицы (2026-11-06)

Подключены все 56 картинок из `assets/images/{empty,ui,background,celebration,weather}` (расширения честные: 51 webp + 5 jpg/jpeg в `ui/` с суффиксом `-bg`), эмодзи заменены там, где картинка есть, при отсутствии файла остаётся эмодзи-fallback. Пулы вариантов (одинаковые имена с номером) перемешиваются `pickVariant`/фиксируются `pickPrimary`.

- **Утилиты (новые):** `utils/pickVariant.ts` (`pickVariant` — случайный, `pickPrimary` — первый, стабильные UI-кнопки); карты пулов: `utils/menuDecor.ts` (background: cloud ×2, sun, stars ×2, rainbow-1), `utils/uiIcons.ts` (ui: ad=ui-video, settings, album, musicOn/musicOff — music зарезервирован, MusicButton отдельно), `utils/emptyIllustrations.ts` (empty: trophies/album/records/search — без номерных вариантов), `utils/celebration.ts` (star ×2, medal, popper ×4, fireworks ×5), `utils/weatherIcons.ts` (drop ×6, cloud ×4, leaf ×4, star ×5, snowflake ×3, sun ×3, lightning ×2, moon ×2 + `EMOJI_TO_WEATHER_KEY`: маппинг дополнен по факту — листья '🍃'/'🍁', '🌧️'/'🌫️'→cloud, '🌟'→star)
- **Компоненты (новые):** `components/CelebrateIcon.tsx` (kind star/medal/popper/fireworks, animate pop/bounce/pulse, эмодзи-fallback при отсутствии файла; вариант фиксируется на монтирование — каждая открытая модалка может показать другой вариант); `components/weather/WeatherParticle.tsx` (погодный картинный глиф по эмодзи, `size === fontSize` родителя, без своих анимаций — живёт внутри существующих анимированных контейнеров); `components/FadeIn.tsx` (opacity 0→1 + scale 0.92→1 за 280 мс, easing out cubic; reduceMotion → мгновенно; только для пустых стейтов, без зацикленного пульса)
- **Декор меню (index.tsx):** `BackgroundDecor` — прозрачные png-подобные webp (облако/солнце/звёзды) на 0.15–0.18 поверх градиента и пузырьков `GradientBackground`, `pointerEvents="none"`, облако дрейфует ±15 px/8 c, солнце пульсирует 6 %, звёзды мерцают 0.2–0.35; варианты облака и звёзд фиксируются на монтирование; reduceMotion → всё статично
- **Иконки шапки (index.tsx):** 🎬 («+5 ⭐ за видео») и ⚙️ («родители») заменены картинками на всю кнопку (`borderRadius` = радиус круга); 🎬-иконка также в модалке «×2» серии дневного стрика; состояние ⏳/busy/логика `handleAdReward` не тронуты; `pickPrimary` — кнопка не прыгает
- **Пустые стейты:** trophies — «нет рекордов» (картинка `empty-trophies` + прежний текст, fade-in) и баннер «0 достижений» над сеткой (`empty-records`, только при `unlockedCount === 0`); word-album — при `collected.length === 0` весь стейт (картинка `empty-album`, «Альбом пока пуст», кнопка «Играть в Змейку» → `/snake`). Старый баннер C4 (📖-эмодзи) заменён: пустой стейт теперь един для всех категорий, при `all` стена «?» карточек больше не рендерится (решение по ТЗ волны; вернуть компактный баннер над сеткой — откат одной правки)
- **Праздники (часть G):** memory — 🎉 в победной модалке → `CelebrateIcon popper pop`; build-word/build-sentence/zaitsev-cubes — золотой бейдж 🏆 → `CelebrateIcon medal bounce` (статические стили `goldTrophy` переписаны в слот `position: absolute`; inline-бейджи «🏆 +2 ⭐» в тексте счётчиков не тронуты). **Не заменено:** mosaic — в модалке победы нет 🎉/🏆 (только `word.emoji` и «🧩 Собрано!» — слово/пазл, не праздник); snake/SnakeWinCard — карты победы без эмодзи-праздника, 🧊 у «Прочитано!» кубиков — контент игры. `Confetti.tsx` не тронут
- **Погода (часть H):** bubbles — глифы FallParticle ('❄️', листья 🍂/🍃/🍁), искры '✨'→star, ядро солнца/луны и интро-эмодзи → `WeatherParticle` (SVG-радуга/лучи/вспышки, струи дождя-полоски, туман-круги и деревья 🌲🌳 не тронуты); snake — FallGlyph ('💧'/'❄️'/'🍂'), TwinkleStar '⭐' и интро → `WeatherParticle`; след погоды в `SnakeWinCard` — тоже картинный. Физика `weatherField.ts` (обоих игр) не менялась — эмодзи остаются строками, размешивание вариантов происходит на рендере частицы. Анимации Reanimated не тронуты; эмодзи-fallback остаётся только для глифов без маппинга (интро '🌈': файла weather-rainbow нет — остаётся эмодзи)
- **grep-итоги:** `require(` в картах = количествам файлов папок (6/5/4/12/29), `.png'` в картах = 0, `pickVariant|pickPrimary` в хелперах ≥ 1, `CelebrateIcon` в memory/build-word/build-sentence/zaitsev-cubes ≥ 2, `WeatherParticle` в обоих WeatherLayer и SnakeWinCard ≥ 2, `BackgroundDecor`/`UI_ICONS` в index ≥ 2/7, `EMPTY` в trophies/word-album ≥ 14
- **Проверки:** tsc 0 · lint 0 ошибок / 36 warnings-базлайн (в новых файлах — 0) · check/check-env exit 0 · jest 11/11 suites · `expo export --platform web` exit 0, все 56 файлов пяти папок присутствуют в `dist/assets/assets/`. **За владельцем живого прогона:** размеры иконок шапки (картинки «на всю кнопку» вместо эмодзи-глифа чуть крупнее), декор на 568×320, перемешивание капель/снежинок (бьётся «победу» 3–4 раза — star-варианты в модалках), «каша» эмодзи/картинок в weather bubbles (половина частиц картинки, деревья/дождь-полоски остаются эмодзи/фигурами)
- **Открытые вопросы:** ui — картинки с непрозрачным фоном (jpg с бежевым/белым фоном, а не прозрачные иконки): на всю кнопку выглядят как «медальон» — цельно, но если владельцу хочется глиф поверх цвета шапки, понадобится прозрачный вырез (отдельная задача); weather-rainbow для интро '🌈' нет — остаётся эмодзи; ui-music-* зарезервированы в `UI_ICONS` для отдельной волны MusicButton

## 🏷️ «Буквоша»: переименование + логотип шапки + логотип сплэша (2026-11-06)

Имя приложения и слоган выбрал владелец: «Буквоша», «От буквы к слову — играя!»; подготовлены `main-logo.jpg` (506 КБ, с фоном) и `main-logo-splash.png` (1.02 МБ, прозрачный). Гарнитура к этой волне отношения не имеет — Nunito откачен той же датой в секции «📏» выше, текст системный, крупные размеры подписей сохранены.

- **UI:** шапка главного экрана — «Буквоша» / «От буквы к слову — играя!»; эмодзи 🎈 заменён на `<Image>` — **прозрачный `main-logo-splash.png`** (по решению владельца логотипы поменяны местами: прозрачный — в шапку на градиент, картинка с фоном — на сплэш); width/height `headerEmojiSize × 1.6`, `contain`, `accessibilityIgnoresInvertColors`; мёртвый `styles.emoji` из StyleSheet удалён. Подвал родительского экрана — «Буквоша · v1.0 / От буквы к слову — играя!» (строка «Обучение детей чтению в игровой форме» заменена на слоган — слоган стал системным текстом продукта)
- **Метаданные:** `_layout.tsx` `<Head><title>` → «Буквоша — от буквы к слову, играя»; `+html.tsx` meta description → «Буквоша — детская игра для обучения чтению: 12 мини-игр, буквы, слоги, слова и предложения»; `app.json` → `"name": "Буквоша"`. НЕ тронуто: `slug: AlphabetKids`, `version: 1.0.0`, `ios.bundleIdentifier`/`android.package` (технические/магазинные поля; slug — отдельная задача по явному запросу)
- **Сплэш веба:** папка `public/` создана впервые — в неё скопирован лого сплэша (**после замены местами — `main-logo.jpg` с фоном**, файл в `public/` с тем же именем, оригиналы всегда в `assets/images/logos/`); в `+html.tsx` буква «А» в белой карточке `.boot-splash__badge` заменена на `<img src="/main-logo.jpg">` (новое CSS-правило той же карточки: `img { width/height 70%; object-fit: contain }`; из правил карточки убран шрифтовой `font:` — картинка им не пользовалась). Вариант «карточка остаётся». Градиент/точки/reduced-motion/логика скрытия `_layout` не тронуты
- **grep «Азбука»/«азбук» в `src/` = 0** (обновлены 4 места: шапка index, `<title>` _layout, meta description +html, подвал parents; плюс комментарий в `responsive.test.ts` — не UI, заменён для чистоты grep-а); «Учим буквы вместе» = 0; 🎈 в `index.tsx` = 0. `@alphabet_*`-ключи, slug, `docs/`, `AGENTS.md` — не UI/техничка (документация — отдельная волна)
- Проверки: tsc 0 · lint 0 ошибок (37 warnings, в моих файлах старые `headerGap`/`exhaustive-deps`) · check/check-env exit 0 · jest 75/75 · web-export exit 0. **dist:** `main-logo-splash.png` в корне (public копируется как есть), `<title>` = «Буквоша —…», `<img>` в `#boot-splash`, meta обновлена, «Азбука» в html-чанках = 0. Живая приёмка — за владельцем: логотип в шапке (≈ 90 px на вебе при 56×1.6·webScale, ~54 px на телефоне) не толкает бейджи ⭐🎬⚙️🎵; если крупно — множитель 1.6 → 1.4, одна строка

## 📏 Подписи игр/категорий крупнее и слева внизу; шрифт Nunito откат (2026-11-06)

- **Подписи крупнее, положение — слева внизу (отступы сохранены), а сам шрифт оставлен системный** — Nunito, подключённый в этот же день, владельцу не понравился и был полностью откачен (см. ниже), размеры и позиции остались:
  - игры (`GameButton`): `buttonTextSize` веб 16→**20·webScale**, isSmall 9→**12**, обычные 10.5→**14**; подпись left-bottom: в ветке с логотипом — `textAlign: 'left'` (тот же `height*0.06` снизу), в фолбэк-ветке (без логотипа, игра «Найди букву») — `marginTop: 'auto' + alignSelf: 'flex-start' + paddingHorizontal SIZES.paddingSm`
  - категории (`CategoryButton`): labelSize веб 20→**26·webScale**, isSmall 14→**18**, обычные 18→**22**; счётчик 11/13→13/15 (веб 14→16); подпись поверх логотипа — `left/bottom SIZES.paddingMd, textAlign 'left'`; фолбэк-карточка — блок подписи+счётчика внизу слева (`styles.categoryFallbackLabel`, `marginTop: 'auto', alignSelf: 'stretch'`), эмодзи остаётся по центру
- **Откат Nunito (полный):** убраны `useFonts` в `_layout.tsx` (и связанные `fontsReady`-условия — блок «оболочка ждёт шрифты» больше не нужен), токены шрифтов из `theme.ts`, все `fontFamily` из меню-кнопок, плагин `expo-font` из `app.json`, зависимость `expo-font` из `package.json` (lock откат к HEAD — попутно лишний `expo install --fix` успел поднять версии соседних пакетов, это было не запрошено: `package.json`/`package-lock.json` восстановлены `git checkout` + `npm install`), папка `assets/fonts/` удалена. Текст вернулся к системному шрифту по всему приложению
- **Не тронуто:** стили/цвета контента кнопок, бейджи 🔒/🏅/🎁, `GAMES`/`GAME_CATEGORIES`, логотипы картинок, шрифты TTS/музыки и прочие экраны
- **Проверки:** tsc 0 · lint 0 ошибок / 37 warnings · check/check-env exit 0 · jest 75/75 · web-export exit 0. Приёмка живьём — за владельцем

## 🧭 Главное меню — двухуровневая навигация, кнопки растягиваются, «Назад» ведёт в категорию (2026-11-05)

Вместо плоского списка 12 игр + широкой кнопки «Трофеи» — стартовый экран из 4 крупных категорий-карточек, второй уровень — сетка игр выбранной категории:

- **Уровень 1:** 4 карточки 2×2 в `styles.body` — flex-ряды (`categoriesFill`+`categoryRow`), **карточки растягиваются на всё доступное пространство** (не квадраты): 📚 Учимся (рамка `accentBlue`), 🎮 Играем (`accentPurple`), 📖 Читаем (`accentGreen`), 🏆 Трофеи (`accentGold` + 🎁-бейдж при `dailyGiftAvailable`). **Логотипы карточек (2026-11-06, тот же принцип, что у игр):** `category-study/play/read/trophies.jpg` из `assets/images/logos/` — картинка на всю карточку (`Image resizeMode="cover"`, скрим-градиент снизу 45 %, белая подпись с `textShadowStyle`) — тот же приём, что у GameButton; нет файла — эмодзи-фолбэк на белой карточке с рамкой и счётчиком («4 игры/5 игр/3 игры», склонение по формуле `===1 ? 'игра' : <5 ? 'игры' : 'игр'`). Карта `CATEGORY_LOGOS` (ключ = label, строки `GAME_CATEGORIES` не трогаемы). Компонент `CategoryButton` (рядом с `GameButton`): пружинка нажатия `withSpring(0.96, {damping:14, stiffness:320})` + `playSfx('click')` в `handlePressIn` (в onPress НЕ дублируется — как у GameButton). `r.width<320` — одна колонка на всю ширину (`singleColumn`)
- **Переход:** одна shared value `transition` (0 = категории, 1 = игры), `withTiming(±1, 400 мс, Easing.inOut(Easing.cubic))`; контейнеры — `useAnimatedStyle` с `interpolate` (категории: opacity 1→0, translateX 0→−80, scale 1→0.9; игры — зеркально). Прямой переход: `setActiveCategory + setView('games')` синхронно, анимация догоняет. Обратный: `withTiming(0)` + `schedule(() => setView('categories'), 420)` из `useTimers` — view переключается после анимации. Тапы развязаны `pointerEvents` **в style** (props-вариант с RN 0.81 deprecated — не использовать)
- **Кнопки игр растягиваются (`gamesSizing`):** вложенные ScrollView убраны — оба уровня flex-раскладка. Площадь сетки игр меряется (`gamesGrid` + ref): натив — `onLayout`; веб — синхронный `getBoundingClientRect` (RO/onLayout у скрытого opacity-слоя могут не прийти) **с компенсацией scale анимации** (слой игр идёт 0.9→1 — rect делим на текущий масштаб), плюс дожимающие rAF-кадры и страховочный замер на 450 мс (`schedule`). Число колонок подбирается перебором `cols=1..count` (score = заполнение при целевой пропорции ~1.25, детские минимумы 64×56): «Учимся» 4 → 3+1, «Играем» 5 → 3+2 — ряды ровно заполняют высоту до баннера
- **Баннер не обрезает:** `AdBanner` — flex-сиблинг вне ScrollView, сетка меряется выше него; кнопки вписаны точно в измеренную площадь — снизу всегда зазор (замеры: row bottom 747 при bannerTop 786)
- **Кнопка «Назад» — как в играх:** общий `BackButton`; в него добавлены опциональные `noBack` (нажатие обрабатывает вызывающий, `router.back()` не зовётся) и `label` (a11y-подпись, по умолчанию «Назад») — поведение существующих 13 вызовов не изменилось
- **Возврат из игры — в категорию:** `lastGameCategoryRef` заполняется в `handleGamePress`/`handleUnlockSuccess` (уровень «игры» — категория, иначе null); `useFocusEffect` по возврату (Blur→Focus) показывает сетку той же категории (`transition.value = 1` без анимации), иначе — категории. Трофеи/родители возвращают на категории.GamesScreen кнопка «Назад» не менялась ( vẫn `router.back()`)
- **Трофеи без второго уровня:** `handleTrophiesPress` → `router.push('/trophies')` как раньше (ровно 1 вызов в меню; старая широкая кнопка с `TROPHIES_LOGO` удалена — логотип `trophies.jpg` остался в assets, не подключён)
- **reduceMotion:** мгновенные `transition.value = 0/1` без withTiming, `setView` сразу (без schedule), пружинки нажатия не запускаются
- Не тронуто: `GAMES/GAME_CATEGORIES/BEST_SCORE_KEY/GAME_HINTS`, шапка (🎈⭐🎬⚙️🎵), `handleGamePress`/`PremiumLockModal`/streakModal/`handleAdReward`/`handleDoubleStreakReward`, prefetch-лесенка, AdBanner, все маршруты и названия игр
- Проверки: tsc 0 · lint 0 ошибок (в `index.tsx` — 2 старых предупреждения: `headerGap`, exhaustive-deps prefetch) · check/check-env exit 0 · jest 75/75 · web-export exit 0. Живой веб-прогон: 2×2 категорий ✓, сетка игр 382×257 заполняет площадь ✓ «Играем» 3+2 ✓, PremiumLockModal со второго уровня ✓, «← Категории» (BackButton) ✓, «Трофеи» → `/trophies` ✓, возврат из `/study` через «Назад» → сетка той же категории ✓. **Приёмка «мягкости» и размеры на устройствах — за владельцем** (iPhone SE / планшет)

## 🖼️ Главный экран — логотипы игр вместо эмодзи, картинки на всю кнопку (2026-11-05)

Кнопки меню: эмодзи → логотип из `assets/images/logos/` (12 файлов владельца, все 1024×1024). Второй проход:

- **Логотипы: 12 из 12 игр + «Трофеи»** — study/bubbles/match3/game/build-word/build-sentence/missing-letter/memory/trace-letter/snake/mosaic/zaitsev (+ `trophies.jpg`). **Обновление 2026-11-06:** владелец доложил `game.jpg` (1024×1024) — подключён в `GAMES`, «Найди букву» больше не на эмодзи; эмодзи-фолбэк в `GameButton` остаётся кодом без изменений на случай будущих игр без картинок. Владелец переименовал часть файлов (`study-logo.jpg`→`study.jpg`, `build-word-logo.jpeg`→`build-word.jpg`, `trace-letter-logo.jpeg`→`trace-letter.jpg`) и **заменял сам файл `build-word.jpg`** — require-пути обновлены по факту, ничего не переименовывали
- **Картинка на всю кнопку:** `Image position:absolute` (width/height кнопки), `resizeMode="cover"` — цветной `backgroundColor` у кнопки с логотипом не применяется (`game.logo ? undefined : game.color`; для трофеев — то же с `TROPHIES_LOGO`). Проп `logoSize` из первой волны убран (не нужен)
- **Читаемость подписи:** подпись поверх картинки — absolute снизу по центру, белый (APP_THEME.surface, `styles.buttonText`) + тень текста (`textShadowStyle(0,1,3,overlayDeep)` — готовый хелпер из sharedStyles) + скрим-градиент снизу `LinearGradient` (expo-linear-gradient, давно в зависимостях) от нового токена `APP_THEME.scrimTransparent` до `APP_THEME.overlayLight`, высота 45 % кнопки, нижние радиусы скруглены. Один цвет на все кнопки — под любой фон; «разный цвет на игру» при желании владельца — поле `textColor` в GameEntry (не делали: нельзя оценивать картинку в рантайме)
- **Фолбэк-ветка не тронута** (эмодзи + цветная подложка + текст в потоке) — работает для game и на случай будущих игр без картинок; `emoji` в GameEntry остался. Заблокированная игра: оверлей `rgba`-затемнение над картинкой (теперь он выше по z, чем Image — раньше был под эмодзи в потоке), opacity 0.65/0.5 — как раньше; бейджи 🔒/🏅 и a11y не тронуты
- Не тронуто: action-кнопки шапки (🎬⚙️🎵), `GAME_CATEGORIES`, `BEST_SCORE_KEY`/`GAME_HINTS`, PremiumLockModal, streakModal, нажатия/withSpring
- **Вес подключённых логотипов 1,55 МБ (13 файлов, > 1 МБ) — сжатие отдельной задачей владельца**; в `dist` все копируются с хешами (проверено). Найти ТС баг первой волны нельзя было по tsc (require картинок не проверяется) — экспорт web поймал бы, после замены убрал мёртвый `game-logo.jpg`. **В папке ждут подключения (владелец не просил — не подключено):** `category-{study,play,read,trophies}.jpg` (созвучны `GAME_CATEGORIES` «Учимся/Играем/Читаем») и `main-logo.jpg` (созвучен шапке 🎈) — животворная идея на следующую волну по запросу владельца
- Проверки: tsc 0 · lint 0 ошибок (в `index.tsx` — 2 старых предупреждения, `useMemo` владелец убрал сам при правке `game.jpg`) · check/check-env exit 0 · jest 75/75 · web-export exit 0 (**2026-11-06, `game.jpg`: tsc 0 · lint(index) 0 ошибок · web-export exit 0, `game.jpg` в `dist` с хешем 154 740 байт**). Живая приёмка (посмотреть cover-кроп на isSmall/планшете/веб: у квадратных картинок широкие кнопки режут верх/низ) — за владельцем


По аудиту `docs/word-album-audit-2026-11-05.md` (238 слов пула не потребовалось — см. файл):

- **Озвучка word-album:** все 3 события на mp3, `Speech.speak` — 0 (защитный `Speech.stop()` в cleanup остался). Тап по собранной карточке — `playWordSound` (покрытие пула **34/34** — P1 не найден, TTS-фолбэки были мёртвым кодом); несобранная — `etoslovoeshenesobrano` (2.2 с, запись была); смена категории — **готовые записи владельца** `vse`/`jivotnye`/`eda`/`predmetu` (в `ACTION_AUDIO` лежали, нигде не использовались; целевых `kategoriya*` нет). Нет записи/звук недоступен — тишина + `reportMissingVoice` (DEV). **Открытый пункт: слуховая приёмка 4 записей категорий** — если содержание не соответствует, дозаписать `kategoriya{All,Animals,Food,Objects}.mp3` и заменить ключи в `pickCategory`
- **Главный экран:** кнопка 📖 «Альбом слов» из шапки убрана (точка входа — трофеи, змейка и родзона); эмодзи 📖 в категории «Читаем» → `GAME_CATEGORIES` — это другое, не тронуто. Маршрут `/word-album` в `_layout` сохранён
- **Трофеи:** крупный блок «📖 Альбом слов» над «Ежедневным подарком» — те же стили `giftCard/giftLeft/giftButton` (цвет `accentBlue`), счётчик «N из 34» перечитывается на фокусе (`getCollectedWords`), 0 → подзаголовок «заходи в „Змейку“ — собирай слова» (блок не скрывается)
- **UX альбома (C4–C10):** несобранные карточки показывают первую букву («К···») + a11y «начинается на К»; подпись карточки `numberOfLines` 1→2 (карточка ×1.02→×1.17 — «КОРОВА»/«ЧАЙНИК» не обрезаются); на isSmall заголовок «📖 Альбом» (полный — в a11y) и уплотнённые чипы в один ряд; пустой стейт (0 собранных) — баннер «📖 Собери первое слово в „Змейке“» (категория ≠ all — вместо сетки, all — компактно над сеткой); a11y сетки «Сетка слов, N карточек»
- Не тронуто: `snakeWords/snakeCategories/snakeStorage`, `GAMES` в index (альбом не был игрой), reduceMotion, зависимости. Fade-сетке при смене категории (C9) — P3, не делано
- Проверки: tsc 0 · lint 0 ошибок (в изменённых файлах — 0 предупреждений) · check exit 0 · jest 75/75 · web-export exit 0 · check-env exit 0. Что записывать/слушать — §6/§9 аудита

## 🏆 Трофеи — без TTS, mp3 достижений, все 12 рекордов (2026-11-05, точечная)

По аудиту `docs/trophies-audit-2026-11-05.md`:

- **Озвучка:** TTS из экрана убран (`speakAchievement` удалён, `Speech.speak` — 0, защитный `Speech.stop()` в cleanup остался). Владелец записал **2 mp3** — `dostizhenieotkryto` (1.92 с) / `dostizheniezakryto` (2.16 с) — подключены по тапу через `playActionSound` (достижения открыто/закрыто), +`Haptics.selectionAsync()`; нет файла/звук недоступен — тишина + `reportMissingVoice` (DEV). `stopActionSound()` в cleanup. Итого в `actions/` — 96 mp3
- **Рекорды:** баг аудита — `hasAnyRecord` не учитывал `snakeWords`/`mosaicWords`/`zaitsevWords`/`missingStreak` (рекорды существовали и в играх писались, блок «Личные рекорды» был пуст). Теперь карточки и `hasAnyRecord` строятся из одного списка `RECORD_CARDS` (12 полей); добавлены карточки 🐍 Змейка, 🎨 Мозаика (не 🧩 — занят «3 в ряд»), 🧊 Кубики Зайцева, 🔥 серия «Буквы потерялась»; карточкам — `accessibilityRole="text"` + a11y-метка
- **UX:** мини-сетка звёзд (20 шт + «+N») убрана (дубль ⭐ из статистики; отдельный «большой цифры»-блок тоже не оставлен — решение владельца); достижения на планшете — 3 колонки; заголовок достижения `numberOfLines` 1→2, размер isSmall 10→11; текст подтверждения «Сбросить звёзды» уточнён («Игры и прогресс не тронем»); `accessibilityHint` не добавлялся (после появления mp3 он не нужен)
- Не тронуто: `handleDailyGift`, `resetStars`, `ACHIEVEMENTS`/`BestScores` в storage.ts (7 достижений — все живые, аудит дожал это в отчёте), анимации/`reduceMotion`, зависимости
- Проверки: tsc 0 · lint 0 ошибок (в `trophies.tsx` — 0 предупреждений) · check exit 0 · jest 75/75 · web-export exit 0 (`/trophy`-чанк 22 КБ) · check-env exit 0; слуховая приёмка 2 новых mp3 — за владельцем

## 📝 Собери предложение — победная цепочка без диктовки по словам (2026-11-05, точечная)

Ребёнок собрал предложение → слышит похвалу → сразу предложение целиком. Слова по одному из победной цепочки убраны (они по-прежнему играют при постановке в слот — mp3 не тронуто).

- **Стало:** похвала (`molodecpredlozheniesobrano`, на 5-й победе — `molodecteppotrislova`, старт как раньше — после конца последнего слова по `WORD_DURATIONS_MS`) → пауза 350 мс «вдоха» → предложение целиком (`sentences/`, ровно 1 вызов `playSentenceSound` в цепочке). Удалены константы `PRAISE_GAP_MS`/`WORD_STEP_GAP_MS`/`SENTENCE_GAP_MS` и блок «слова по одному» (накопление пауз по `wordDelays`). Тап по карточке, 💡, long press, авто-подсказка, пустой слот — не тронуты
- Проверки: tsc 0 · lint 0 ошибок (в `build-sentence.tsx` — 0 предупреждений) · check exit 0 · jest 75/75 · web-export exit 0 · check-env exit 0; живой прогон — за владельцем (если 350 мс мало/много — одна цифра в `sentenceAt`)

## 📝 Собери предложение — весь голос на mp3, 7-й аудиоканал, тайминги победы (2026-11-05)

По аудиту `docs/build-sentence-audit-2026-11-03.md` (+ продолжение `docs/build-sentence-audit-2026-11-05.md`): TTS из экрана убран полностью (`Speech.speak` — 0, остался защитный `Speech.stop()`), подключены записи владельца.

- **Записи (25 + 7):** 25 предложений целиком — `assets/audio/sentences/<slug>.mp3` (новая папка владельца, НЕ `bukvi/sentences/`; slug = `sentence.id` с `-`→`_`, у `dozhd-idet` файл `dojd_idet.mp3`) — новая карта `src/utils/sentenceAudio.ts` (`SENTENCE_AUDIO`/`SENTENCE_DURATIONS_MS`, ffprobe, ключ = `sentence.id` с дефисами; ход - **Ключ `require()` держит путь, имя файла может отличаться**); 7 фраз-событий — `actions/` (+7 ключей в `ACTION_AUDIO`/`ACTION_DURATIONS_MS`: `soberipredlozhenie`, `molodecpredlozheniesobrano`, `molodecteppotrislova`, `poprobuietoslovo`, `zdesbudet{pervoe,vtoroe,tretie}slovo`)
- **Аудио-движок: седьмой канал** `sentenceChannel` (`playSentenceAsset`/`stopSentenceSources`, вошёл в `stopAllSounds`); в `sounds.ts` — `playSentenceSound(sentenceId)`/`stopSentenceSound()` с гейтом «Включить озвучку». Канал отдельный от `wordChannel`: победная цепочка слов не обрывает фразу целиком и наоборот
- **Победная цепочка по реальным длительностям (F1/F2):** «Молодец!» стартует после конца последнего слова (`WORD_DURATIONS_MS` + 100, пол 300 мс) — раньше наезжало на слово 0.6+ с; слова по одному идут с шагом «длительность + 200 мс» — «бабушка» (1.20 с) и «стул» (1.15 с) больше не обрываются; фраза целиком — после последнего слова (+100 мс). Константы 600/1700/650/550 удалены
- **Все 10 событий — на mp3:** старт раунда (`soberipredlozhenie`, под `hasUserGesture()`), слово в слот и победные слова (`words/`, 49/49), похвала — `molodecpredlozheniesobrano`, на 5-й победе — `molodecteppotrislova`, предложение целиком и тап по карточке — `sentences/`, 💡/long press — `words/` обычным темпом (медленных записей нет — отчёт), авто-подсказка — `poprobuietoslovo`, пустой слот — 3 записи (`zdesbudet*`, «четвёртое» из ordinals убрано). Нет записи → `reportMissingVoice(kind, key)` (DEV-warn, 12 вхождений), БЕЗ TTS-подмены
- **F1 — маскот-sad держится до верного слова/новой раздачи** (было 800 мс); F3 — a11y слотов «Слово МАМА, второе в предложении…» / «второе место в предложении, пустое» (было «Слот 2»); F4 — `IDLE_HINT_MS` 8000→6000 (2–3 года: помощь раньше). F5 (бейдж перехода на 3 слова), F6 (замер аниматоров), F7 («Далее» на 320 px) — отложены, причина в отчёте
- **Остановка каналов:** новая раздача (`dealSentence`), «Другое»/«Далее», cleanup и перед каждой новой записью — `stopActionSound`/`stopSyllableSound`/`stopWordSound`/`stopSentenceSound` (+ `Speech.stop()`-защита)
- **Ещё требует записи (не блокирует):** 49 медленных версий слов (`bukvi/words_slow/<slug>.mp3`, rate≈0.6) для 💡/long press — P2; 4 транс-случая на прослушивание (`pet.mp3`/`poet.mp3`/`est.mp3`/`moet.mp3`); приёмка живого прогона — список в отчёте
- Проверки: tsc 0 · lint 0 ошибок (в изменённых файлах — 0 предупреждений) · check exit 0 · jest 75/75 · web-export exit 0 · check-env exit 0. Инвентаризация и «что осталось» — `docs/build-sentence-audit-2026-11-05.md`

## 🃏 Мемори — баннер без «Буквы К», ноль TTS, фиксы ревью (2026-11-03, волна 2)

Вторая волна после mp3-интеграции Полный TTS убран из `memory.tsx` (`Speech.speak` — 0 вхождений, остался только защитный `Speech.stop()`); вместо подмены роботом — `reportMissingVoice()` (`console.warn` в DEV) по 8 точкам.

**Подключение записей владельца (2026-11-03, follow-up):** записаны 24 слога (`slogi/`, +24 ключа) и 15 слов — **пул «Мемори» закрыт полностью: 110/110 слогов, 48/48 слов**. Файлы слов владелец положил в корень `bukvi/` — перемещены в `bukvi/words/`; «мишка» → `mishka2.mp3` (slug `mishka.mp3` занят «мышкой», решение владельца). `SYLLABLE_DURATIONS_MS`/`WORD_DURATIONS_MS` дозаполнены ffprobe-замерами; тесты карт обновлены под счётчики 179 / 201 (jest 70/70). `Audio2.md` обновлён, сироты `bukvi/` убраны; `reportMissingVoice` в «Мемори» больше не срабатывает (остаётся страховкой на будущее). **Подсветка диктовки:** слог, который играет прямо сейчас, — тёмное золото `APP_THEME.starDark` (контраст на белом баннера ≈ 3.3:1 — проходит крупнотекстовый WCAG; светлые `accentGold/Yellow` дают ~1.8:1 и не подходят), гаснет на шаге слово целиком; сброс — старт баннера/скрытие/ошибка цепочки.

- **Баннер эмодзи без имени буквы (решение владельца):** при сборе пары звучит только слоги → слово целиком; старт через 300 мс (даёт `correct` прозвучать); «КОТ» и другие односложные (слог = слово) идут слово-шагом всего один раз (шаг слогов пропускается)
- **Режим «Буквы»: тоже mp3 без fallback** — `playVoiceSequence([bukva, буква])` без `fallback:` (проверено: `runStep` пропускает шаг без записи и продолжает цепочку, поэтому ручной вариант не потребовался)
- **Фикс бага #1:** `showMatchBanner` в самом начале отменяет голосовую цепочку предыдущего баннера (`cancel()` + `cancelVoiceSequence()`) — chain-guard файла не достаёт до внутренних таймеров voiceSequence
- **Фикс бага #2:** `bonusJustFiredRef` сбрасывается и в cleanup `useFocusEffect` — уход с экрана между 3-й парой и закрытием баннера больше не триггерит «Три подряд!» на первой паре после возврата
- **C3:** пять inline-остановок в баннере заменены на `stopAllVoice()` (один источник правды), бамп токена цепочки остаётся строкой
- **D2 — регистр карт проверен:** ключи `SYLLABLE_DURATIONS_MS`/`WORD_DURATIONS_MS` уже lowercase → `.toLowerCase()` в коде корректен, не тронуто
- **D3 — отложено:** узкое окно ~320 px (сетка на панелях) — полная B6, следующая волна
- Проверки: tsc 0 · lint 0 ошибок (memory.tsx — 2 старых предупреждения) · check exit 0 · jest зелёный · web-export exit 0; `Speech.speak` = 0, `reportMissingVoice` = 11 вхождений. Diff — `docs/memory-no-tts-wave2-2026-11-03.diff` (кумулятивный с волной 1, файлы не закоммичены)

## 🃏 Мемори — озвучка баннера на mp3, бонусный голос, дизайн-полировка (2026-11-03)

По аудиту `docs/memory-audit-2026-11-03.md`: убран TTS из баннера совпадения (3 места), добавлен голос бонуса серии, поправлены тайминги/наложения, реализованы дизайн-пункты P1/P2/P3.

- **Баннер совпадения — весь голос на mp3 (TTS — только фолбэк):** «Буква К»/«Буква М» — склейка `playVoiceSequence(`actions/bukva` + `bukvi/<буква>`)`; слоги — `playSyllableSound` (шаг из `SYLLABLE_DURATIONS_MS` + 250 мс); слово целиком — `playWordSound` (из `WORD_DURATIONS_MS` + 300 мс; **33/48 слов пула записаны, 15 — фолбэк TTS** до записи файлов)
- **Наложения:** в начале `showMatchBanner` гасятся все 5 голосовых каналов (добавлен `stopActionSound`/`stopSyllableSound` — фраза «Найди пары…» больше не доигрывает поверх «Буква К»); отложенные schedule-шаги гасит токен-цепочка `bannerChainRef`; cleanup и `startNewGame` зовут `bannerVoiceRef.current?.cancel()`, `cancelVoiceSequence()` + остановки всех каналов; в cleanup добавлен сброс `checkingRef`
- **Бонус «+1 ⭐» (серия 3 подряд):** голос `playActionSound('tripodryad')` («Три подряд!») играется **только в `onComplete` баннера** (флаг `bonusJustFiredRef`), не рвёт «Буква К»
- **Дизайн:** B1 — `accessibilityLabel` карточек по режиму (`Буква М` / `Карточка: Кот`) + `accessibilityState` selected/disabled; B2 — затемнение победной модалки через новый токен `APP_THEME.overlaySoft` (rgba-литерал убран); B3 — счётчики без подписей 8–10 px (`🎯 12`, смысл в `accessibilityLabel`); B4 — кнопки режима на `isSmall` — ряд иконок 40 px; B5 — тост «+1 ⭐» на оверлее уровня корня, не перекрывает счётчик; B6 (минимальная) — `panelW` планшета 150→110 (карточка-портрет ~62→~100 px), узкий веб без `Math.max(40,…)` и без обрезки сетки; B7 — баннер на `isSmall` — полоса под шапкой (эмодзи 34, паддинг ×0.5, слоги 4+ — меньше и с переносом); B8 — рубашка по `card.id % 3` (3 цвета, НЕ по паре), каскад без `appearOpacity` (−12 аниматоров), задержка `min(entryIndex,8)*45`, строка «Найди пары!» скрыта на isSmall/reduceMotion
- **НЕ делалось:** имя буквы не менено на звук (bukvi/ — имена); голоса на тап эмодзи-карточки и на «Играть ещё» нет (осознанно); `netak` на ошибку не включён; `voiceSequence kind:'syllable'` — отдельная волна
- Проверки: tsc 0 · lint 0 ошибок (memory.tsx — 2 старых предупреждения, новых нет) · check exit 0 · jest зелёный · web-export exit 0. Полный diff — `docs/memory-audio-fix-2026-11-03.diff`

## 🧩 mosaic — подсказка только по 💡, приглашение и прогресс (2026-11-02)

Убрана авто-подсветка правильной ячейки на захвате кусочка: золотой пульс «кусочек + ячейка» теперь только по явному нажатию 💡 (ребёнку 2–7 не выдаётся ответ раньше времени).

- **Умное правило выбора цели 💡:** промах последних 6 с (кусок ещё в лотке) → подсказываем его; иначе минимальный id среди непоставленных (`lastWrongPieceRef` — заполняется в `returnHome(softSound=true)`, сбрасывается в `commitPlacement`/`applyRound`/cleanup)
- **Кулдаун кнопки 💡 — 3 с** (opacity 0.5, `disabled`, a11y-state). Подсветка горит **4 с** (было 2.6)
- **Idle-приглашение «нажми 💡» через 12 с простоя:** пульсирует ТОЛЬКО кнопка (3 цикла scale 1↔1.06; при reduceMotion — статичный золотой контур), ячейки не трогаются. Сброс таймера — на любом тач (новый `Gesture.Manual()`-обёртка rootView, не мешает Pan), onDragBegin/handleHint/commitPlacement/applyRound; токен раунда (`roundTokenRef`) отсекает срабатывание после смены раунда
- **2 промаха подряд:** одно «дыхание» кнопки 💡 без голоса (озвучку «Ой, застрял» убрал 2026-11-02 по решению владельца), без подсветки ячейки; `wrongStreakRef` сбрасывается на успех/ноль раунда
- **P2:** чипы шапки 🧩 N/M (из `placed.filter(Boolean)`, без нового state) и 2×2/3×3/4×4; тень летящему кусочку (`SIZES.shadowLg`); a11y — `announceForAccessibility('Кусочек на месте, N из M')` в `commitPlacement`, кусочки лотка на карточке победы объявляются заблокированными (`winVisible` в TrayPieceView)
- Drag/snap-математика (SNAP_MS/SNAP_THRESHOLD/жесты/PieceFace/CellShape), mosaicPath/mosaicData/computeMosaicLayout — не тронуты
- **Проверки:** tsc 0 · lint 0 (0/0 в mosaic.tsx) · check exit 0 · jest 68/68 · web-export exit 0. Слуховая приёмка и живой прогон — за владельцем

## 🐛 bubbles — Wave 0 + P1/P2/P3 по ревью (2026-11-02)

11 атомарных коммитов по ревью `docs/bubbles-review.md`: P1 · P2-2 · P2-3/P3-7 · P3-5…P3-13. Отчёт: `docs/bubbles-fix-2026-11-02.md`.

- **P1:** `pauseAudio` ('ad'/'hidden') больше НЕ глушит лупы — `stopAllSounds(keepLoops=true)` аддитивно, loop-узлы живут в suspended-контексте и возобновляются сами (как музыка musicPlayer). После сворачивания вкладки/рекламы погодный фон больше не молчит до смены погоды; **snake.tsx получил фикс бесплатно** (тот же `playLoop`, включая его музыку)
- **P2-2:** `playLoop` гейтится тумблером «Включить озвучку» (`setLoopsMuted` из sounds.ts; гейт Siri только новых стартов). Побочный эффект: музыка змейки тоже гейтится этим тумблером
- **P3-13:** `loopBuffers` — вытеснение (текущий + 1 предыдущий ≈ 10.6 МБ вместо ~26 МБ за сессию)
- **P2-3/P3-7:** убраны 7 дублей вибрации (`Haptics.notificationAsync`/`safeHaptic`) — вибро одна от `playSfx`, тумблер звука глушит и её
- **P3-5:** дедуп `startWeatherLoop` строго по ключу (при null-handle ключ освобождается для ретрая); **P3-6:** осень один раз за раунд; **P3-8:** 🎒-коллекция глушит луп
- **P3-9:** a11y scoreBox/levelBox/CollectionModal (`aria-modal`)/ProgressDots; важный вывод для проекта: **RNW 0.21 мапит `aria-value*` только через флат-пропсы `accessibilityValueNow/Max/Min`**, объектная `accessibilityValue` — только-native
- **P3-10:** `reduceMotion` — no-op для addShards/addRing/addPopEffect; **P3-11:** BubbleView → `React.memo` (компаратор с `isPopping`/`isTarget` — без них ломались бы лопание и золотая рамка); **P3-12:** мёртвый код (Animated/Easing, withSpring, Bubble.opacity/scale/blink/entered, LETTER_SOUNDS)
- **Проверки:** tsc 0; lint 0/39 (все предупреждения прежние, −4); jest 68/68; check-env 0; export 0 (21 чанк); живой прогон: тап целевой буквы работает, `aria-value*` и `aria-modal` в DOM, `weather_snow.mp3` на смену погоды — 1 запрос, консоль чистая
- **Вне scope:** P2-4 (ducking), P3-14 (Ъ/Ы/Ь), INFO — Wave 2

## 🌤 bubbles — фоновые лупы погоды (2026-11-02)

При появлении погоды на «Шариках» играет тихий атмосферный луп из `assets/sounds/weather_*.mp3` (`playLoop` из audioEngine, **не** musicPlayer/SOUND_PARAMS). Отчёт: `docs/bubbles-weather-sound.md`.

- **A:** карта `WEATHER_LOOP_FILES` в `bubbles.tsx` — 5 из 9 погод с файлом (sun/rain/snow/autumn/night), `storm`/`winter`/`fog`/`rainbow` — `null` (тишина; фраза-ярлык `WEATHER_VOICE` и SFX `rainbow` как были)
- **B/C/D:** `startWeatherLoop`/`stopWeatherLoop` (дедуп по ключу, токен гонит «сменилась погода, пока буфер декодировался» — как в snake); старт при `animateWeather(w)`, стоп при `animateWeather(null)`/`resetWeather`, стоп/старт при паузе-отдыхе-платформенной паузе (`useEffect` на `[overlay, platformPaused, weather?.key]`), стоп в cleanup `useFocusEffect`
- **Громкость — по замерам Mmax (решение владельца):** та же таблица, что у лупов змейки (`sunny 0.274 / rain 0.852 / snow 0.199 / autumn 0.672 / night 0.153`, цель −28 LUFS) — записи сделаны на разных уровнях, плоская громкость давала рваный фон
- **snake.tsx не тронут** — там погодные лупы подключены ещё 2026-10-30 (`WEATHER_SOUND_FILES` заполнен)
- **Проверки:** tsc 0; lint 0 ошибок / 43 warnings (baseline; в bubbles новых нет); jest 68/68; check-env exit 0; export web exit 0 (21 чанк); живой прогон на dist: `weather_night`/`weather_autumn` грузятся и стартуют лупом, пауза→стоп, Продолжить→старт, Назад→стоп

## 🔡 «Буква потерялась» — фикс по ревью (2026-11-02)

Все пункты P1-1 / P2-1…P2-4 / P3-1…P3-9 / INFO-1 закрыты точечными правками в `src/app/missing-letter.tsx` (10 атомарных коммитов). Отчёт: `docs/missing-letter-fix-2026-11-02.md`.

- **P1-1 — свайп:** PanResponder замыкал `goNextPuzzle` первого рендера (свайп листал только с индекса 0). Теперь через `goNextRef`/`reduceMotionRef`/`showSummaryRef` — живые ссылки, синхронизируются `useEffect`-ами
- **P2-1 — тайминги похвалы серии:** «Три/Пять/Десять подряд!» стартуют после конца «Молодца» (`100 + molodec + 150` ≈ 1250 мс), а не на 300-й мс (обрыв «Молодца» через 200 мс)
- **P2-2 — подсказка после ошибок:** стартует после конца «Не так» (`netak + 150` ≈ 1200 мс), обрыв на 0.58 с убран
- **P2-3 — «Ура!» не обрывается:** модалка финала раньше (2200 вместо 2500); `showSummaryRef` ставится синхронно до `schedule(goNextPuzzle, 2400)`; init-эффект нового пузла не играет фразу при открытой модалке (guard в `goNextPuzzle` — P3-9). Плюс живой кейс: 10-й ответ больше не делает переход, поэтому «Продолжить» дополнительно сбрасывает `navigatingRef` (свайп/⏭ снова работают)
- **Дополнительно (запрос владельца вечер того же дня):** фраза «Потерялась буква» (`poteryalasbukva`) играет **только при первом входе в игру и по 💡** — `firstEntryDoneRef` в init-эффекте (при смене пузла после ответа/свайпа/⏭ тишина); `handleHint` не тронут (фраза + буква каждый раз). Из 47 слов `PUZZLES` вне `WORD_AUDIO` только САМОЛЁТ — TTS-слово глушится `Speech.stop()` при смене пузла (не налезает на новую карточку). Отчёт: `docs/missing-letter-poteryalasbukva-once.md`
- **P2-4 — формула rewardMs:** `max(300, dur − 1100)` от нового тайминга (слово на 1100, переход на 2400) — тишина 300–400 мс вместо 1500
- **P3-1 — `pendingTimeoutsRef`:** фильтрует выполненные id (не растёт за сессию)
- **P3-2:** мёртвый `buttonScales` удалён; `wordFilePlayedRef` оставлен с комментарием (заготовка Wave 2)
- **P3-3..6 — a11y:** слот `_`, `progressbar` (плюс `aria-valuemin/max/now` — на RNW этой версии `accessibilityValue` не мапится), 4 scoreBox, кнопки модалки (role + label)
- **P3-7:** `play()` с `catch` — тайпинг expo-video `play(): void`, каст через `Promise | undefined`; известное AbortError на web — из `expo-video` (`VideoPlayer.web.tsx`), не из экрана
- **INFO-1:** комментарий на избыточный `.toLowerCase()`
- **Проверки:** `tsc` 0; `lint` 0 ошибок / 43 предупреждения (в missing-letter новых нет); `jest` 68/68; `check-env` exit 0; `expo export --platform web` exit 0 (21 чанк, 19 маршрутов); живой прогон на `dist` — свайп листает с любого индекса, серия 3/5/10 проходит, модалка открывается на 2200, guard/swipe после «Продолжить» работают, a11y-атрибуты в DOM
- **Не закрыто:** P3-8 (дистракторы 22/47 — данные, Wave 2), Q4 (видео 4.04 с vs 1.5 с — вопрос владельцу), P3-10 (литералы в styles — Wave 2)

## 🔉 SFX — новые эффекты с вариантами (2026-10-30)

Владелец перегенерировал **все** эффекты — 39 mp3 в `assets/sounds/` (7 прежних перезаписаны, 13 новых событий, часть — вариантами; прежние WAV — `click_v4.wav`/`star_v2.wav`/`wrong_v3.wav` и 4 одноимённых `win/correct/pop/bonk.wav` — удалены в Wave 0 по Ревью 8, история в git). Отчёт: `docs/sfx-new-integration.md`, замеры — `SOUNDS_AUDIT.md` (итерация 5).

- **Варианты в движке:** `playSfx('pop')` играет случайный `pop`/`pop2` — группы в `SOUND_SOURCES` (`number[]`), сигнатура в экранах не менялась; `pendingSound` хранит key, вариант выбирается заново
- **13 новых звуков подключены** построчно: chomp/hiss/step(каждый 3-й)/pet/погодные лупы (змея), explosion/big_bomb (3 в ряд), slide (мозаика), magic/lightning/rainbow (шарики), whoosh (сбор слова/предложения), bonus (золотое слово), toggle (родзона)
- **Громкость — по замерам ffprobe ebur128 (Mmax)** — группам с разбросом >2 dB индивидуальные gain; погодным лупам — выровненная громкость (rain был на ~10 dB громче night); «файлы оказались mp3 в .wav» — переименованы в .mp3 (решение владельца)
- **Сироты:** slide2/slide3 (почти беззвучны), fog-погода не записана; magnet-звук не записан (остался star)
- **check-env:** «✓ звуки: 37 mp3» — список актуален

## 🔊 Слоги — пятый аудио-канал (2026-10-30)

Записи слогов `assets/audio/slogi/` (155 mp3) подключены в «Собери слово» и «Кубики Зайцева» — отчёты: `docs/syllables-audio.md`, `docs/audio-new-assets.md`.

- **Приоритет:** `slogi/<слог>.mp3` → одинарная гласная через `playLetterSound` (bukvi/) → TTS (TTS не осталось: покрытие полное, фолбэк — только для непредвиденных случаев)
- **Новый канал:** `syllableChannel` в audioEngine (не обрывает букву/слово, которое доигрывает); `playSyllableSound`/`stopSyllableSound` — в sounds.ts, карта и длительности — `src/utils/syllableAudio.ts` (ffprobe, ceil 50 мс)
- **build-word:** тап по слогу и победа (слоги по 650 мс + слово через `playWordSound`) — файлом; долгий тап и 💡 — осознанно TTS (mp3 rate 1)
- **zaitsev-cubes:** постановка склада, «МА / МАМА» (серия с зазором 80 мс после конца записи) и победная цепочка — файлом; долгий тап — TTS
- **Неоднозначные имена файлов** (по исключению, проверить на слух): `mii.mp3`='ми', `vii.mp3`='ви', `ryu.mp3`='ры', `te.mp3`='тё', `shet.mp3`='щёт'; сирота `koshka.mp3` (0.40 с — вероятно, ошибочно названный слог «ка») не подключена — ждём владельца
- **Смежные:** match3/memory тоже озвучивают слоги — оставлены на TTS, отдельная задача
- **check-env:** «✓ слоги (slogi): 155 mp3» + предупреждение о сиротах (`koshka.mp3`); отрицательный тест проверен

---

## ✅ Wave 0 по Ревью 5 (2026-10-28)

Десять безопасных правок без изменения вида экранов — отчёт: `docs/wave-0-r5-report.md`.

- **Токены:** 7 hex радужной кисти trace-letter вынесены в `APP_THEME.rainbowStops` (R5-01)
- **A11y:** trophies — общий `BackButton` вместо TouchableOpacity «←» (R5-07)
- **Данные:** 3 неиспользуемых слова (`ДЕДУШКА`, `СЕСТРА`, `ПЛАВАЕТ`) удалены из `BASE_SENTENCE_WORDS` (R5-09)
- **Speech:** lifecycle-пауза сбрасывает ducking (R5-10)
- **Озвучка study:** слово после конца записи буквы + 200 мс (`LETTER_DURATIONS_MS`, ffprobe; раньше 700 мс наложалось на `s.mp3` 1.61 с) (R4-13)
- **Ассеты:** 4 неиспользуемых jpg в `events/` удалены, −1.01 MB (R5-06)
- **Доки:** паспорт mp3 букв (62–104 kbps, 0.81–1.61 с, ~329 КБ), ffmpeg 9.0.2 есть, 82 клика, замер меню 2515/581 КБ, пометка «events/originals в git» (R5-02..05, R4-25)

---

## 📚 О про젝트е

Обучающее приложение для детей 2–7 лет: буквы, слоги, слова, чтение.
**12 игровых режимов** + система наград + родительский контроль + премиум-игры + реклама (вознаграждаемая).

---

## 🎯 Стратегия публикации

**Основная цель:** Яндекс Игры (HTML5 веб-версия) для РФ.
**Альтернатива:** RuStore (нативный Android APK) — на будущее.

**Монетизация:** только **вознаграждаемая реклама** через Yandex SDK.

---

## 🛠 Стек

- **Expo + React Native + Expo Router**
- **Структура:**
  - `src/app/` — экраны (Expo Router)
  - `src/utils/` — утилиты (storage, ads, yandex, errors, sounds, audioEngine, responsive, orientation, theme, sharedStyles, studyColors, sparkSound, motion)
  - `src/components/` — переиспользуемые компоненты (BackButton, GradientBackground, PremiumLockModal, AdBanner, папка `study/`)
  - `src/data/` — данные алфавита (`alphabet.ts`: буквы, слова, стихи, видео)
  - `src/hooks/` — хуки (`useTimers`)
  - `assets/sounds/` — звуковые эффекты: **39 mp3** (34 one-shot по 1.000 с + 5 погодных лупов по 15 с), 9 групп вариантов с случайным выбором в движке, 13 новых событий. SFX-волна завершена 2026-10-30 и подключена в 9 экранов (`snake`, `match3`, `mosaic`, `bubbles`, `build-word`, `build-sentence`, `parents`, `parent-zone` + `study`/`game`/`missing-letter`/`memory`/`word-album`/`zaitsev-cubes` — по факту интеграции). Подробности: `docs/sfx-new-integration.md`, `SOUNDS_AUDIT.md` (итерация 5). Старые 7 WAV удалены в Wave 0 по Ревью 8 (история в git). Примечание: в `SOUND_SOURCES` 37 активных mp3 — сироты `slide2/slide3.mp3` (почти беззвучные) и `fog` (файл не записан) кодом не используются
  - `assets/audio/` — записанный голос: `bukvi/` — 33 mp3-имени буквы, `bukvi/words/` — 186 mp3-слов, `actions/` — 87 mp3-фраз, `styhi/` — 33 mp3-стиха, `slogi/` — 155 mp3-слогов, `music/` — 10 mp3-треков (карты — `src/utils/letterAudio.ts`, `actionAudio.ts`, `rhymeAudio.ts`, `syllableAudio.ts`)
  - `assets/videos/` — 33 видео с буквами (mp4, подключены в `src/data/alphabet.ts`)
- **Ориентация:** умная — телефоны всегда landscape, планшеты обе
- **Хранение:** AsyncStorage (`@alphabet_*`)
- **Озвучка:** буквы «Алфавита» — записи из `assets/audio/bukvi/` (не TTS); слова, у которых есть запись в `bukvi/words/` (186 вариантов, полное покрытие `LETTER_VARIANTS` + внеалфавитные слова), — тоже файлом; слоги — записи из `assets/audio/slogi/` (155); остальные слова без записи + стихи/похвалы — `expo-speech` (TTS)
- **Звук/вибрация:** `react-native-audio-api` (Web Audio API) + `expo-haptics`
- **Дуги:** `react-native-svg`
- **Градиент:** `expo-linear-gradient`
- **Анимации (погода в «Шариках»):** `react-native-reanimated` 4 + `react-native-worklets` — UI-поток на native, оптимизированный rAF на web
- **Видео:** `expo-video`
- **Реклама:** Yandex Games SDK

---

## 📱 Экраны (src/app/)

### 1. `index.tsx` — Главное меню
- Двухуровневое меню (2026-11-05): 4 крупные карточки-категории (📚 Учимся / 🎮 Играем / 📖 Читаем / 🏆 Трофеи) 2×2, кнопки растягиваются на всё пространство → второй уровень: сетка игр выбранной категории + кнопка «← Категории»; переход 400 мс (Reanimated `withTiming`), трофеи — сразу `router.push`
- Логотипы карточек-категорий на всю карточку (2026-11-06): `category-study/play/read/trophies.jpg` (как у игр — cover + скрим + белая подпись)
- 12 игр: сетка GameButton второй категории (все игры из `GAMES`; замки 🔒/рекорды 🏅 как раньше, логотипы на всю кнопку); BackButton на игровом экране возвращает в категорию, откуда открыли
- Кнопка 🎬 для +5 ⭐ (раз в 30 мин)
- Кнопка ⚙️ для родителей
- Счётчик ⭐
- Модалка ежедневной награды с удвоением за видео
- Модалка премиума — 30 ⭐ (3 дня) или 🎬 видео (1 день)
- Адаптивная ширина меню + крупные элементы на вебе

### 2. `study.tsx` — Алфавит ⭐ ОБНОВЛЕНО
- Слева: карточка с эмодзи/картинкой + слово
- Справа: сетка букв — для веба 7 в ряд, для мобильных 7/9/11; на низких экранах число колонок увеличивается, чтобы сетка влезала по высоте
- **Единый header (фильтр + кнопки)** прижат к topBar; высоты замеряются `onLayout` и вычитаются из высоты сетки — буквы не перекрывают «Повторить / Стих / Показать все»
- **Фильтр гласные/согласные** — показать только один тип букв
- **Кнопка «Стих»** — воспроизводит рифму на букву через TTS
- **Подсказки при первом заходе** (AsyncStorage `@alphabet_hints_shown`, без текста — эмодзи 👇):
  - Подсказка на картинку — при первом открытии study (с голосовой подсказкой)
  - Подсказка на букву — при первом клике на видео-букву (над буквой)
- **Прогресс изучения:** бар анимируется; звезда ⭐ летит от буквы в бар; изученная буква получает ⭐-бейдж; при изучении всех 33 букв — конфетти и поздравление
- **Активная буква:** пульсирующий ореол и увеличение (в том числе при «Показать все»)
- **Карточка:** «дыхание» буквы, покачивание картинки, смена варианта слова каруселью
- **Фильтр** «Все / Гласные / Согласные» — скользящая подложка
- **Модалка стиха:** пружинное появление, подсветка строки во время озвучки
- Анимации: каскад (переигрывается при смене фильтра), пружина, искры ✨
- Видео с буквами (expo-video) — 33 видео, переворот карточки; тап по открытому видео — на весь экран (закрытие ✕ или Android «назад»)
- Тап → буква — записанным файлом из `assets/audio/bukvi/` (33 шт, карта `utils/letterAudio.ts`), слово — файлом из `bukvi/words/`, если запись есть (иначе TTS) через `LETTER_DURATIONS_MS[буква] + 200` мс; если файл буквы не заиграл — прежняя фраза «а, арбуз» целиком TTS
- «Уменьшить движение» (системная настройка) — отключает искры, полёты, ореол, конфетти, дыхание
- Минимальная зона нажатия 44 px (`hitSlop`)

### 3. `game.tsx` — Найди букву ⭐ ОБНОВЛЕНО
- 4 варианта букв, 1 правильная; каждый вариант окрашен палитрой буквы (`LETTER_COLORS`)
- Серия 🔥, звёзды за 5 и 10, прогресс-бар «до ⭐/🌟»
- Озвучка слова на угаданную букву («ка — Кот!») + эмодзи-бейдж; тряска при ошибке, взрыв искр при успехе
- Подсветка правильной кнопки после 3 ошибок подряд; крупные эмодзи-счётчики в шапке

### 5. `bubbles.tsx` — Шарики (бывший п. 4 — «Читаем по слогам» — удалён 2026-10-27)
- Летающие шарики с буквами
- Упругие столкновения (бильярдная физика)

### 6. `match3.tsx` — 3 в ряд ⭐ ОБНОВЛЕНО 2026-10-19
- Сетка 4×4 с эмодзи
- Обмен **перетаскиванием** (drag&drop): кубик едет за пальцем, сосед-цель подсвечивается; тап по кубику — без озвучки (мешала ребёнку)
- Взрыв (частицы + ударная волна) при матче 3+, падение старых и появление новых кубиков с анимацией
- **Кубик-бомба 💣:** появляется случайно (после 5 матчей, шанс 30%, одна за раз); тап — взрыв всей строки ИЛИ колонки (направление случайно), очки/звёзды как за матч
- **Мега-бомба при deadlock** 💥 (2026-10-19): если возможных ходов нет — в центре поля пульсирует большая бомба, тап взрывает все плитки (+очки, +1 ⭐, свежее поле). Раньше deadlock тихо пересобирал поле сам — выглядело как «игра сама перезапустилась»
- **Приветственное видео** 🎬 (magik.mp4, круглая иконка слева вверху, 6 с, без звука, гаснет при первом взаимодействии — паттерн study)
- Гарантированно есть ход
- Озвучка — только похвалы и задания: «Молодец!» при матче, «Бум!…» у мега-бомбы, задание при входе, «Нажми на большую бомбу!» при deadlock; буквы и слова при тапах/лопании кубиков **не озвучиваются** (2026-10-19); сбор 6 карточек (тап по карточке — повторная озвучка буквы/слогов)
- **Визуальные улучшения (2026-10-19):** подсказка под полем меняется по режиму («картинку»/«букву»); карточки «Собрано» в режиме картинок показывают слово («🐼 Панда»), а не букву — у разных картинок бывают одинаковые буквы; при побитии рекорда плашка очков подсвечивается 🔥 золотом (нет двух «Рекорд» рядом)
- Кнопка «Перемешать»

### 7. `build-word.tsx` — Собери слово ⭐ ОБНОВЛЕНО 2026-10-24 (кнопки победы справа от карточки)
- **89 слов** — 81 основного пула с 2+ слогами (`BUILD_WORDS_MAIN`) + 8 односложных «лёгкий старт» (`BUILD_WORDS_EASY`) в `src/data/buildWords.ts`; порядок — случайная очередь без повтора подряд; у каждого слова стих-двустишие (`verse`)
- Ребёнок тапает слоги в правильном порядке: слог **летит** в слот (Reanimated + measureInWindow, 420 мс), встаёт с пружинкой и вспышкой; следующий пустой слот подсвечен и пульсирует
- **Undo:** тап по заполненному слоту (↩️) возвращает слог в ряд; тап по пустому — озвучивает «Слот N»; **long press на слоге** — медленное произношение
- **Подсказки:** 💡 в шапке (медленная озвучка нужного слога + тройной пульс слота), авто-подсказка после 2 промахов и после 8 сек бездействия; после 4 промахов — слог ставится сам
- **Озвучка:** «Собери слово МАШИНА» в начале раунда; тап по карточке — услышать слово ещё раз; победа: «Молодец!» → слоги → слово целиком → следующее слово
- **Праздник:** зелёная вспышка, конфетти, звезда ⭐ летит к счётчику, слово крупно на карточке; **каждое 5-е слово золотое** (+2 ⭐ и бейдж); **серия 🔥 ×3/×5** — бонусные ⭐ за слова без ошибок; кнопки **«🎵 Стих» и «Далее ➡» — справа от карточки колонкой** (2026-10-24), на экранах уже 360 px — компактной строкой под карточкой
- Кнопки слогов — цвета палитры букв (цвет слога = цвет слота), по содержимому; пустые слоты пронумерованы; чипы ✅/🏅/⭐; кнопки 💡 и 🔄; AdBanner на вебе; маскот-котёнок (happy/hint); `useReduceMotion` и a11y-метки везде

### 8. `missing-letter.tsx` — Буква потерялась ⭐ ОБНОВЛЕНО 2026-10-19
- **47 слов** с пропущенной буквой (животные, еда, природа, техника, дом, разное)
- Позиция пропуска случайна при каждом показе; кнопки-варианты окрашены палитрой букв
- **Картинки вместо эмодзи:** 21 слово использует те же PNG/JPG, что «Алфавит» (`assets/images/words/*.jpg|jpeg` из `LETTER_VARIANTS`); для слов без подходящей картинки — fallback-эмодзи с `// TODO` (рендер по `typeof`, как в `DisplayCard`)
- **Картинка в карточке-рамке** (2026-10-19): крупная (база 110/200/160 по `isSmall`/`isTablet`/телефон, ограничена свободной высотой `emojiArea` и 28% высоты экрана); рамка — белая карточка с обводкой цветом потерянной буквы (`LETTER_COLORS`), мягким свечением в тон и L-уголками; пульс при верном ответе — на всей карточке
- **Видео-реакция кота** (success.mp4 / sad.mp4) — кружок слева от собираемого слова, в одной строке с ним; слот зарезервирован всегда, слово не прыгает и не наползает на видео
- **Серия правильных ответов 🔥** в шапке (сбрасывается при ошибке); при 3/5/10 подряд — голосовая вспышка + бонус ⭐ + конфетти; рекорд серии — `missingStreak`
- **Прогресс-бар** под шапкой: заполнение до следующей награды (каждые 5 правильных → ⭐)
- **Рандомизация озвучки:** словарь `WORD_BY_LETTER` (3–4 слова на букву), защита от повтора подряд — озвучивается «к, кит!» вместо всегда «к, кот!»
- Озвучка ответа по буквам, затем слово целиком; подсветка правильного варианта после 2 ошибок
- **Свайп по эмодзи** влево/вправо — пропуск слова (PanResponder + пружинный возврат)
- **Пульсация 💡 после 15 с бездействия** (3 цикла), пружинка при нажатии на кнопки-варианты (scale 0.94)
- **Финальная модалка** после 10 правильных в сессии: «Сессия завершена! 🎉», ⭐⭐⭐, кнопки «Продолжить» / «В меню», пружинное появление, конфетти
- Взрыв искр при успехе; на маленьком телефоне варианты — сеткой 2×2

### 9. `memory.tsx` — Мемори ⭐ ОБНОВЛЕНО 2026-11-03
- 4×3 (12 карточек), 6 пар за раунд
- **Озвучка полностью на записях (2026-11-03):** после записи владельцем 24 слогов и 15 слов — покрытие пула **110/110 слогов, 48/48 слов**; TTS-фолбэков не осталось, бонус серии — `actions/tripodryad` после закрытия баннера; все 5 голосовых каналов гасятся в баннере/cleanup/「Заново»; баннер эмодзи: слоги → слово целиком (имя буквы не звучит), односложные «КОТ» — слово один раз; «нет записи» = reportMissingVoice (без подмены роботом); подробности и отменённые решения — в топ-записи 2026-11-03 и аудите `docs/memory-audit-2026-11-03.md`
- **Два режима (переключатель в правой панели):** 🍉 Эмодзи / 🔤 Буквы; выбор сохраняется (`@alphabet_memory_mode`), загружается при монтировании (флаг `boardInitRef` — ровно один раз, паттерн match3)
- **Пулы значений:** `EMOJI_POOL` — 48 эмодзи (животные/фрукты/природа/транспорт), у каждого слово + слоги (баннер со слогами работает для любой пары); `LETTER_POOL` — 33 кириллические буквы. Каждая раздача — `pickRandomSet` (6 случайных), эмодзи не повторяются от игры к игре
- **Награды:** +2 ⭐ за полную победу (конфетти — общий `Confetti` из study, пружинная модалка «Молодец!» с числом ходов), +1 ⭐ бонус за каждые 3 пары подряд без ошибки (серия сбрасывается промахом, всплывающий «+1 ⭐» у счётчика); рекорд `memoryMoves` (минимум ходов) пишется в `@alphabet_best` и виден в трофеях
- **Эффекты:** 3D-переворот (rotateY/perspective, при `reduceMotion` мгновенный), каскадное появление карточек (spring, задержка `min(i,8)*45` мс — отдельного fade убран 2026-11-03), пульс совпадения 1→1.15→0.95, тряска ±5px при промахе, звук `star` через 200 мс после `correct`, озвучка буквы при перевороте в режиме букв
- **Стили:** рубашка — 3 цвета по позиции (`card.id % 3`: accentBlue/accentCyan/accentPurple — НЕ по паре, иначе выдаёт пару) с большим «?», лицо — цвет пары (эмодзи — `PAIR_PALETTE` из токенов, буквы — `LETTER_COLORS`), у совпавших зелёная рамка + приглушение (0.85, scale 0.95), радиус = 20% размера карточки, gap 6/10, счётчики без подписей — `🎯 N` / `🏅 N` / `⭐ N` (смысл в `accessibilityLabel`, 2026-11-03), кнопки режима на `isSmall` — ряд иконок без подписей, подсказка «Найди пары!» под шапкой скрыта на isSmall/reduceMotion. Кнопка режима букв — текстовая «АБВ» вместо эмодзи 🔤 (не у всех шрифтов web он есть)
- **Haptics — через `playSfx`** (см. `sounds.ts`): click→Light, correct/star/win→Success, wrong→Warning; отдельные вызовы не дублируются

### 10. `trace-letter.tsx` — Нарисуй и угадай (свободная рисовалка) ⭐ ОБНОВЛЕНО 2026-10-21 (правка 3)
- Свободная рисовалка «Нарисуй и угадай»: холст + эмодзи-шаблон 🐘 (виден ВСЕГДА, пока включён 💡; тап — скрыть/показать) + карточка «Нарисуй: Слон» слева; ребёнок рисует что хочет; при заполнении холста 10%+ (сетка 10×10) появляется крупная зелёная кнопка «Далее» НАД холстом (в полосе над его верхним краем) + видео wink
- Тап «Далее» → Reanimated-флип карточки → **картинка-отгадка** + строка «С — Слон» (первая буква огромная, цвет `LETTER_COLORS`, пружинное появление; тире; слово) + озвучка «С, Слон!» (TTS, через 400 мс) + +1 ⭐ + запись в `traceLetters`; кнопка остаётся той же зелёной «Далее» (в полосе над холстом)
- 18 заданий: 14 животных + 4 простых предмета; сложные слова убраны; озвучка задания — «Нарисуй слона» (вин. падеж, поле `say`), озвучивается при старте и каждом новом задании
- Layout-перестройка 2026-10-20 (плотная посадка): зазоры `TIGHT_GAP` 2–4px между холстом и соседями, внешние поля ряда тоже `TIGHT_GAP`; холст — ПРЯМОУГОЛЬНИК на всё место между колонками (высота — от шапки до низа, ширина — остаток; соотношение ≤2:1, на вебе высота ≤700 / ≤0.75 высоты окна); нормализация штрихов по ширине и высоте отдельно (`strokePath(points, w, h)`); слева — карточка задания + «Сдать» (пружина появления + дыхание) + wink (круглое r.s(44)) + ↩️/🗑️ (круглые r.s(44)); справа — панель инструментов; при перевороте правая колонка opacity 0.4 и disabled
- Фикс blur (2026-10-19): 3D-трансформ (perspective + rotateY) держится только во время анимации флипа; в покое стороны — плоские View, иначе веб-браузер растеризует SVG-холст «в мыло» и линии размываются; PanResponder — capture-фазы + `onPanResponderTerminationRequest: false` (первый тап сразу начинает штрих, ничего не проглатывается)
- «Дыхание» кнопки «Сдать» (pulse 1↔1.04, Reanimated withRepeat; reduceMotion — статично); `reduceMotion`: флип мгновенный, без пульса, буква на обороте сразу в конечном состоянии, видео скрыто; web — PanResponder + SVG
- Панель инструментов 2026-10-20: вкладки 🖌️ Цвета / ⭐ Формочки / 😀 Эмодзи; **19 цветов** (белый — первый, с рамкой `hairline`; цвет по умолчанию — первый не белый; +Салатовый/Тёмно-зелёный/Тёмно-синий/Серый/Телесный/Кофейный), колонки адаптивные (3/4/5 — где кружок крупнее); **12 формочек** (круг, квадрат, треугольник, звезда, сердце, овал, ромб, шестиугольник, пятиугольник, крестик, трапеция, полукруг — только обводка: треугольник/ромб/шестиугольник/пятиугольник — генератор `regularPolygonPath`, крестик/трапеция/полукруг — свои path, овал — `Ellipse`), обводка формочки — тонкая (2–8px, `shapeStrokeWidth`, не зависит от кисти); **эмодзи-предметы** (22: гриб, ёлка, дерево, дом, радуга, цветок, солнце, звезда, облако, яблоко, машинка, бабочка, шарик, подарок, мяч, ракета, божья коровка, заяц, кот, мишка, лиса, пингвин); пагинация адаптивная («Ещё ▶️» только если не влезает); цвет формочки меняется в панели под штампом; штампы: тап — в центр холста, перетаскивание — «призрак» летит за пальцем и бросок кладёт штамп в точку (мимо холста — отмена); на вебе выделение текста при drag отключено (`userSelect: 'none'`); ↩️/🗑️ работают по общей истории `historyRef` (штрих или штамп по seq), штампы участвуют в подсчёте 10% заполнения (по своему прямоугольнику)

### 11. `trophies.tsx` — Трофеи
- Блок ежедневного подарка 🎁
- 3 карточки: ⭐ / 🔥 / 🎖️
- Личные рекорды — 8 карточек
- Достижения — 7 штук

### 12. `parents.tsx` — Настройки для родителей
- Защита: математический пример
- Диапазон букв, звук, слоги, сброс

### 13. `snake.tsx` — Змейка «Собери слово» 🐍 (новый 2026-10-20)
- Змейка собирает буквы загаданного слова **по очереди**: первая буква уже «в животе» (`К _ _`), на холсте появляется следующая, съел все — карточка победы
- **Без смерти и стен:** wrap-around (выход за край → появляется с другой стороны), наезд на свой хвост — проходит сквозь
- **Буквы живут в самой змейке (2026-10-20):** круги тела держат собранные буквы **по порядку** (индекс *i* → буква `слова[i-1]`); после головы — один пустой зелёный круг («куда упадёт следующая буква»). При съедании буква сразу появляется в следующем круге, змейка растёт на круг в том же кадре; последняя буква закрывает хвост. Длина = `1 + собрано + (собрано < длина слова ? 1 : 0)`. Цвет круга = `LETTER_COLORS[буквы]`, глиф — контраст через `readableTextOn`; диаметры: голова ×1.0, буква ×0.92, пустой ×0.8
- Медленный ход (450 мс на маленьком телефоне, 380 мс); длина змейки — динамическая (см. «Буквы живут в самой змейке»)
- **34 слова 3–6 букв** (`src/data/snakeWords.ts`, вынесены из экрана 2026-10-22) с картинками из `LETTER_VARIANTS` (пути сверены: СЛОН = `c1.jpg`; РАК/СЫР/МЯЧ/ЛИСА/УТКА убраны — нет картинок с нужными словами)
- **Управление — непрерывный угол 360° (2026-10-22; 8 секторов и `Direction` больше нет):**
  - Удержание касания на холсте (палец на телефоне, ЛКМ на десктопе): угол = вектор «голова → точка», обновляется на лету (`onPanResponderMove`), поэтому змейка плавно рулится под любым углом (`angleRef` + `headAngleShared` для глаз, 0 = вправо); при отпускании угол сохраняется
  - Разворот >135° игнорируется (`handleAngleChange`); одинаковый угол — без `playSfx('click')` (иначе руление заваливало бы звук); `resetHint` вызывается на любое касание
  - **Зажатая ПКМ (web):** DOM-слушатели на холсте (`mousedown` button=2 → `mousemove` → `mouseup`/`blur`), `contextmenu` — `preventDefault`; PanResponder ПКМ не перехватывает (`button !== 2` + `rmbHoldingRef`)
  - **Экранный джойстик (2026-10-21, Этап 2):** `Joystick` — полупрозрачный круг (`glassSoft` + обводка `accentBlue`) в правом нижнем углу; ведение пальца → тот же непрерывный угол (мёртвая зона 30 % радиуса, порог команды 40 %). Ручка пружинит в центр. При `disabled` (не играем/карточка) тапы проходят сквозь к холсту. При `reduceMotion` — только внешний круг, без движущейся ручки
  - **Погоды (2026-10-21)** — см. дневник ниже; ночной режим и сезонные темы заменены 6 погодами
- Пульсирующая целевая буква (Reanimated `withRepeat`), вспышка ✨ при съедании, плавное появление змейки за 300 мс, «самоезжающие» сегменты (твин позиции, на wrap — мгновенный телепорт)
- **Движок движения — без setTimeout (2026-10-21, анти-джиттер):** тик — `useFrameCallback` (аккумулятор кадровых дельт, ±1 кадр), позиции сегментов — shared value `segmentTargets` (тик пишет их прямо в UI-поток), tween стартует в `useAnimatedReaction` каждого сегмента сразу, минуя React-рендер; `tweenDuration` = задержка шага точно (наложение 1.1x больше не нужно); `SnakeSegment` обёрнут в `React.memo` (тик не перерисовывает сегменты)
- **Подсказка-стрелка ➡️ через 10 с бездействия** — стоит рядом с буквой со стороны змейки и указывает на неё; сбрасывается при любом нажатии управления. Дополнительно (2026-10-22): голос «Ищи букву X» каждые 5 с без ввода, постоянные точки-«дорожка» от головы к букве (`GuidelineDots`) и ореол цели
- **Озвучка (TTS ru-RU):** задание «Собери слово КОТ. Найди букву О» → каждая съеденная буква отдельно → слово целиком на карточке
- **Шапка (2026-10-22):** BackButton, только чипы ✅ сессия / 🏅 рекорд (`snakeWords`) / ⭐ звёзды; шапка слова — `[эмодзи слова] [буквы] N/M`; под ней полоса «до награды» (ширина `withTiming` 600 мс) с 🎁 и входами 📖 «Альбом слов» / 🛡️ «Родителям». Серия 🔥 — всплывающий тост на порогах 3/5/10 (`StreakToast`); чипы погоды/скорости/буста/стен убраны
- **Карточка победы:** картинка + слово по буквам (`WordLetter`, пружина + стаггер 60 мс) + эмодзи + «+2 ⭐», тап — сразу к следующему слову, авто-переход через 3 с; после карточки звезда летит в чип ⭐ (кроме `reduceMotion`)
- `reduceMotion`: без пульса, искр, стрелки-покачивания, полёта звезды, дыхания/пульса кота и анимации карточки; без сетки на холсте; idle-пауза не замедляет шаг
- Рекорд — `BestScores.snakeWords` (всего слов), виден бейджем на кнопке меню; прогресс «Змейки» — альбом слов (`@alphabet_snake_collected_words`), 5 бейджей (`@alphabet_snake_badges`), ежедневная награда +5 ⭐ (`@alphabet_snake_daily_reward`), уровень/скин/категория/настройки родзоны (`@alphabet_snake_*`)

### 14. `mosaic.tsx` — Мозаика 🧩 (новый 2026-10-22, обновлена 2026-10-24)
- Собери картинку из кусочков: крупный холст N×N (до 98 % ширины экрана) с бледной подложкой и пунктирными ячейками, снизу — лоток перемешанных кусочков
- Кусочки — **настоящая пазловая форма** (выступы/впадины, SVG `clip-path`, `src/utils/mosaicPath.ts`): при сборке картинка стыкуется без швов, пустые ячейки обведены пунктиром по той же форме
- Перетаскивание пальцем (`react-native-gesture-handler` `Gesture.Pan` + Reanimated shared values): правильная ячейка пульсирует золотым, попадание «примагничивается» (порог `cellSize * 0.8`), промах — мягкий возврат в лоток без «ошибки»
- Победа: конфетти, `playSfx('win')`, голос «Молодец! Это кот!», +2 ⭐, карточка с целой картинкой + слово + «Далее»
- 💡 бесплатная подсказка (пульс кусочка и его ячейки + голос), 🔄 другая картинка без наград, счётчик собранных мозаик
- Прогрессия 2×2 → 3×3 (3 победы) → 4×4 (5 побед), первая игра — обучение 2×2 с текстом «Перетащи кусочек на место»
- 18 картинок из `assets/images/words/` (сверены с `LETTER_VARIANTS`), рекорд — `BestScores.mosaicWords`

### 15. `build-sentence.tsx` — Собери предложение 📝 (новый 2026-10-28)
- Ребёнок тапает **слова** по порядку и собирает короткую фразу — прямое продолжение «Собери слово», но строительный блок не слог, а слово (паттерны взяты из `build-word.tsx`, файл отдельный)
- **25 предложений** в `src/data/buildSentences.ts`: 10 двусловных (`МАЛЬЧИК ИГРАЕТ`, `ДОЖДЬ ИДЁТ`) и 15 трёхсловных (`ПАПА ЧИНИТ СТУЛ`), у каждого — эмодзи-сцена и текст. Каждое слово есть в `BUILD_WORDS_MAIN ∪ BUILD_WORDS_EASY ∪ BASE_SENTENCE_WORDS` — это проверяет тест
- **Прогрессия:** первые 5 побед — по 2 слова, дальше по 3 (`LEVEL_UP_WINS`); счётчик сессии сбрасывается при входе на экран
- Слово **летит** в слот (`measureInWindow` + Reanimated, только `transform`, 420 мс); **undo** — тап по заполненному слоту (↩️); **long press 500 мс** — медленное произношение (тап после него слово не ставит)
- **Подсказки:** 💡 в шапке (медленная озвучка нужного слова + тройной пульс слота), после 2 промахов — золотое кольцо вокруг нужного слова, после 4 — слово ставится само, 8 с бездействия — авто-подсказка и маскот 🤔
- **Награды:** +1 ⭐ за предложение, каждое 5-е — золотое (+2 ⭐, бейдж 🏆), серия без ошибок 🔥 ×3/×5 даёт бонусные ⭐; рекорд — `BestScores.buildSentences` (карточка в трофеях)
- **Праздник:** зелёная вспышка, конфетти, звезда ⭐ летит в чип, на карточке крупно появляется фраза; **«Далее ➡» — справа от карточки** (`canFitSide = width ≥ 360`), на узком экране — строкой ниже; страховка 30 с — тихий переход к следующему
- Озвучка (TTS): «Собери предложение» в начале, слово при постановке, победа — «Молодец!» → слова по одному → фраза целиком; тап по карточке — услышать фразу ещё раз
- Кнопки слов — палитра букв (`LETTER_COLORS` + `textOnAccent`), пустые слоты пронумерованы, чипы ✅/🏅/⭐, 🔄 — другое предложение, AdBanner на вебе, маскот-котёнок, `useReduceMotion`, a11y-метки у слотов/слов/карточки

---

## 🧩 Компоненты (src/components/)

- **BackButton.tsx** — круглая синяя кнопка с белой стрелкой, единый стиль на всех экранах
- **GradientBackground.tsx** — градиент + плавающие пузырьки
- **PremiumLockModal.tsx** — открытие игр за звёзды/рекламу
- **AdBanner.tsx` — заглушка баннера для веба
- **Mascot.tsx** ⭐ НОВОЕ — рыжий котёнок-маскот (эмодзи 🐱/😸/😿/🙀/😻), 5 поз (idle/happy/sad/hint/win), пружинка при смене позы, покачивание в idle, учёт `reduceMotion`
- **study/** — компоненты экрана «Алфавит»: `LetterCell`, `DisplayCard`, `AnimatedWord`, `FilterBar`, `RhymeModal`, `ExpandedVideo`, `FirstUseHint`, `Confetti`, `types.ts`

---

## 🧩 Утилиты (src/utils/)

- **storage.ts** — звёзды, стрик, достижения, настройки, рекорды
- **premium.ts` — премиум-игры, открытие за звёзды/рекламу
- **ads.ts` — показ рекламы (Яндекс SDK + fallback)
- **yandex.ts** — интеграция с Yandex Games SDK (init, rewarded, interstitial, banner)
- **errors.ts` — централизованная обработка ошибок (reportError, tryCatch, onError)
- **adRewards.ts` — награда за видео (кулдаун 30 мин)
- **dailyGift.ts` — ежедневный подарок
- **sounds.ts** — `playSfx` (звук + вибрация), `playLetterSound`/`stopLetterSound` (буквы) поверх `audioEngine.ts`
- **letterAudio.ts** ⭐ НОВОЕ — `LETTER_AUDIO` (33 буквы → mp3 из `assets/audio/bukvi/`), `WORD_AUDIO` (186 слов → mp3 из `bukvi/words/`), `hasLetterAudio`/`getLetterAudio`/`getWordAudio`, `LETTER_DURATIONS_MS`, `WORD_DURATIONS_MS`; слова без записи — TTS fallback
- **audioEngine.ts** ⭐ НОВОЕ — один `AudioContext` (react-native-audio-api), предзагрузка WAV-буферов, `playSound`/`playLoop`/`playLetterAsset`/`playWordAsset`/`stopAllSounds`
- **responsive.ts** — адаптивность (isWeb, scale, s())
- **orientation.ts` — управление ориентацией
- **theme.ts** — центральная тема
- **sharedStyles.ts** ⭐ НОВОЕ — общие стили, размеры, отступы, тени, кнопки, карточки

---

## ✅ Что сделано за 2026-10-13

### 1. Переиспользуемая кнопка «Назад»
- Создан `BackButton.tsx` — круглая синяя кнопка с белой стрелкой
- Единый стиль на всех 9 игровых экранах
- Унифицирована высота topBar (44/52) на всех экранах

### 2. Единый стиль приложения
- Создан `src/utils/sharedStyles.ts` с общими переменными:
  - `SIZES` — скругления, отступы, тени
  - `BUTTON_STYLES`, `CARD_STYLES`, `TEXT_STYLES`
  - `useSharedStyles()` — хук для адаптивных значений
  - `SCREEN_STYLES` — базовые стили экранов
- Все 12 экранов подключены к `SIZES` / `SCREEN_STYLES`
- Токены теней и скруглений созданы (полное приведение экранов к токенам — 2026-10-14, см. ниже)

### 3. Подсказки при первом использовании (study)
- **Подсказка на картинку** — показывается при первом заходе в study (через 0.8 сек)
- **Подсказка на букву** — показывается при первом клике на букву (через 0.6 сек после переворота)
- Подсказки позиционируются над конкретной буквой и над левой колонкой
- Флаги показа хранятся в AsyncStorage (`@alphabet_hints_shown`)
- Автоматически скрываются через 3.5 секунд

### 4. Фильтр гласные/согласные (study)
- Три режима: **Все** / **Гласные** / **Согласные**
- Активная кнопка подсвечивается жёлтым
- Сетка букв автоматически фильтруется

### 5. Кнопка «Стих» (study)
- Доступна только когда выбрана буква
- Воспроизводит короткую рифму через TTS (3-4 слова на букву)
- Во время воспроизведения показывает «Истрает...»

### 6. Интеграция с Яндекс SDK
- Создан `src/utils/yandex.ts` — полная интеграция (init, rewarded, interstitial, banner, player data, review)
- Создан `index.html` с подключением Yandex Games SDK (с 2026-10-22 эта роль у `src/app/+html.tsx`, отдельного `index.html` в проекте нет)
- Обновлён `ads.ts` — автоматический fallback на Яндекс SDK или заглушку
- Создан `errors.ts` — централизованная обработка ошибок

### 7. Очистка и оптимизация
- Удалены неиспользуемые зависимости (expo-av, react-native-google-mobile-ads, react-native-purchases и др.)
- Создан `.eslintrc.js` с правилами для React Native + TypeScript
- Исправлена ошибка TypeScript (`pointerEvents` на `Image`)
- Выявлен дубликат темы (`src/constants/theme.ts`) — удалён 2026-10-14 (см. ниже)
- Accessibility на всех кнопках (accessibilityRole, accessibilityLabel)

---

## ✅ Что сделано за 2026-10-14

### 1. Полная унификация стилей (аудит + кодемод по всем файлам)
- **Цвета:** ни одного хардкод-hex в экранах и компонентах — всё через `APP_THEME`. Добавлено 15 токенов: `borderWarm`, `success`, `successBg`, `danger`, `textSoft`, `textDark`, `playerBg`, `glowYellow`, `glowGreen` + 11 доп. акцентов (`accentCyan`, `accentEmerald`, `accentDeepOrange`, `accentViolet`, `accentTangerine`, `accentRose`, `accentPink`, `accentPeriwinkle`, `accentSeaGreen`, `accentIndigo`, `accentAmber`)
- **Тени:** ~50 хардкод-блоков заменены на `...SIZES.shadowSm / shadowMd / shadowLg / shadowXl` (добавлен уровень `shadowXl` для модалок)
- **Скругления:** литералы `12/16/20/24` → `SIZES.radiusSm/Md/Lg/Xl`
- **study.tsx:** высота topBar `52/60` → `44/52` (стандарт всех экранов), стили подключены к `SCREEN_STYLES.safeArea`/`topBar`, удалён неиспользуемый стиль `backButton`
- **safeArea** во всех 12 экранах — через `SCREEN_STYLES.safeArea`
- **GradientBackground:** палитра плавающих пузырей вынесена в `theme.ts` (`DECOR_BUBBLE_COLORS`)
- Восстановлен `src/app/index.tsx` (главное меню)

### 2. Удаление мёртвого кода
- `src/constants/theme.ts` — дубликат темы (фактически удалён сегодня; в записи за 2026-10-13 это было заявлено преждевременно)
- `src/hooks/use-theme.ts`, `src/hooks/use-color-scheme.ts`, `src/hooks/use-color-scheme.web.ts` — не использовались нигде
- `src/utils/sound.ts` — дубликат `sounds.ts` (все экраны используют `sounds.ts`)
- Проверка: `npx tsc --noEmit` — без ошибок

⚠️ **Осталось (не стили):** `src/global.css` осиротел после удаления `constants/theme.ts` (CSS-переменные шрифтов `--font-*` больше нигде не подключаются — при необходимости импортировать в `_layout.tsx`); `expo lint` падает — `eslint` не установлен в `devDependencies`.

---

## ✅ Что сделано за 2026-10-15

### 1. Шарики (`bubbles.tsx`) — редизайн геймплея

- **Раунд:** старт сразу при входе; новая буква только после лопания **3 целевых шариков** (поле замирает на 700 мс); цель-шарик всегда принудительно обычный (раньше мог стать ⭐/👾 и лопнуть было нельзя — из-за этого «терялся» нужный шарик)
- **Плашка задания** — компактная пилюля (задание + буква + комбо), жизнь/сердечки убраны; озвучка задания TTS («Найди букву X»)
- **Спец-шарики:** враг 👾 с 3 уровня (−1 очко, лопается тапом); звезда ⭐ — ударная волна (вплотную лопаются, в радиусе 2 шариков разлетаются); молния ⚡ (~30% раундов) — бьёт вертикальной полосой; магический квадрат 🌈 (~60%) — показывает погоду и применяет её
- **Летающие эмодзи** на букву: у каждой буквы список 1–5 эмодзи, в раунде без повторов (3 шарика → 3 разных); редкие буквы (Е, Й, Ъ, Ы, Ь, Э) — по 1
- **9 погод** (☀️ 🌧 🌨 ⚡ ❄️ 🍂 🌙 🌫 🌈): держатся **до конца раунда**, плавный кроссфейд фона + голосовое название («Зима!»); зима — шарики на 50% медленнее; осень — на 20% меньше, тёплая палитра, притяжение вниз; радуга — 7-цветный градиент; у шариков — моргание глазками
- **Прочее:** учёт «Уменьшить движение» (замедление физики), высота поля через `onLayout` (шарики не уезжают под низ), поп-эффекты эмодзи, смена режима сохраняет очки/уровень

### 2. Чистка и фиксы (bubbles.tsx, 2026-10-15)

- **Удалена система жизней/GameOver** — её никто не убавлял, экран «Игра окончена» был недостижим: состояния `lives`/`gameOver`/`bestScore`/`maxCombo`/`gameStarted`, оверлей и его стили. Рекорд по-прежнему сохраняется через `updateBestScore` (живёт в таблицах рекордов/трофей)
- **Режим «Гласные»:** буква задания теперь выбирается только из гласных (раньше — из всего алфавита, хоть шарики-цели и спавнились)
- **Буква Ь:** слово «Медведь» (дублировало М) → «Коньки», эмодзи 🎉 → ⛸️
- **Прогресс раунда:** в плашке задания 3 точки — заполняются зелёным по мере лопания, сброс через 500 мс после 3-го
- **Озвучка погоды** голосом при применении (дети не читают интро-эмодзи)
- Удалён мёртвый код: `weatherTimerRef` (таймер отката погоды больше не нужен), `maxComboRef`, `setGameStarted`
- Проверка: `npx.cmd tsc --noEmit` — без ошибок

### 3. `AGENTS.md` заполнен проектным контекстом

Структура проекта, правила дизайн-системы (hex — только в `theme.ts`, тени/радиусы — через `SIZES`), детская доступность, веб-first для Яндекс Игр, команды с поправкой на машину (`npx.cmd`, `expo lint` сломан), известные проблемы и правила репозитория — чтобы другие агенты понимали, что и почему делается.

### 4. `match3.tsx` — сверка стилей с другими играми + фиксы детской доступности

- **Убран мёртвый код:** переменная `backBtnSize` (не использовалась), пустые стили `collectEmoji` / `bannerEmoji`
- **Выделение клетки стало видимым:** рамка `surface` (белая, сливалась) → `accentYellow` + scale 1.12 (по образцу `miniLetterCurrent` в trace-letter)
- **Кнопка «Мешать» → «Перемешать»:** белая на светлом фоне → цветная `accentBlue` с белым текстом (по образцу «Заново» в memory)
- **Крупные тапы:** минимум клетки 36 → 42 + `hitSlop` на клетках (правило «~44px» из AGENTS.md)
- **Озвучка задания при входе** — TTS «Найди три в ряд!» (паттерн из memory/game; дети не читают подсказку)
- **Мини-праздник при сборе всех 5 букв:** `playSfx('win')` + TTS «Умница! Все буквы собраны!» (раньше добор не отмечался ничем)
- **Карточки «Собрано» — повторная озвучка по тапу:** буква + слоги (закрепление, по образцу кнопки 🔊 «Повторить» в game)
- **Баннер унифицирован с memory:** порядок эмодзи → буква → слоги (было наоборот) + `shadowXl` вместо `shadowLg` (стандарт модалок)
- Проверка: `npx.cmd tsc --noEmit` — без ошибок

---

### 5. `study.tsx` — ревью и рефакторинг (визуал, анимации, баги)

**Баги:**
- Подсказки «Нажми на картинку» и «Нажми ещё раз» не показывались из-за устаревших замыканий. Теперь позиции и флаги читаются из `ref`, подсказка на букву позиционируется относительно сетки
- Побочные эффекты (сохранение, `setTimeout`) вынесены из updater-функций `setState`
- Видео больше не пропадает во время переворота карточки назад (смена источника ждёт конца анимации)
- Каскад появления переигрывается при смене фильтра (ключи ячеек включают фильтр)
- Гонка в смене варианта слова: озвучка пропускается, если буква уже сменилась
- Общий `AudioContext` для искр вместо нового на каждый звук; таймеры очищаются при уходе с экрана
- Удалён мёртвый код: `handleBack`, `hintsShown`, `showAllIndex`, дублирующий `lettersPerRowForDelay`

**Структура:**
- Данные вынесены в `src/data/alphabet.ts` (алфавит, варианты слов, стихи, видео)
- Цвета букв — `src/utils/studyColors.ts`, искры — `src/utils/sparkSound.ts`
- Хуки: `src/utils/motion.ts` (`useReduceMotion`), `src/hooks/useTimers.ts`
- Компоненты в `src/components/study/`: `LetterCell`, `DisplayCard`, `AnimatedWord`, `FilterBar`, `RhymeModal`, `ExpandedVideo`, `FirstUseHint`, `Confetti`
- `study.tsx` сокращён до сборки экрана и логики
- Новые токены в `theme.ts`: `overlayLight`, `overlayDeep`, `glassLight`, `glassSolid`, `hairline`, `sparkGlow`, `letterGlow`. Хардкод-`rgba` и `#FFFFFF` из экрана убраны

**Визуал и анимации:**
- Звезда при изучении летит в прогресс-бар, сам бар анимируется и пульсирует
- Изученная буква получает ⭐-бейдж с пружинным появлением
- Конфетти и озвучка при изучении всех 33 букв
- Активная буква: пульсирующий ореол и увеличение (в том числе при «Показать все»)
- Нажатие на букву — пружинное сжатие
- Карточка: плавное «дыхание» буквы и покачивание картинки
- Фильтр «Все / Гласные / Согласные» — скользящая жёлтая подложка вместо смены цвета
- Подсказки: без текста (эмодзи 👇 с покачиванием и плавным появлением/исчезновением)
- Модалка стиха: пружинное появление, подсветка строки во время озвучки (приблизительно, по длине строк)
- Android «назад» закрывает увеличенное видео

**Детская доступность:**
- Минимальная зона нажатия 44 px (через `hitSlop` у ячеек, `minHeight` у фильтров и кнопок); минимальный размер ячейки поднят до 40
- Учёт «Уменьшить движение» (`AccessibilityInfo`) во всех анимациях study
- `accessibilityRole` / `accessibilityLabel` / `accessibilityState` на всех интерактивных элементах, включая кнопку закрытия видео

**Проверка:** `npx.cmd tsc --noEmit` — ошибок в study и его компонентах нет. Ошибки в `match3.tsx` существовали до этих изменений (не трогались).

---

### 6. `match3.tsx` — обмен перетаскиванием + анимации кубиков

**Итерация 1 — drag&drop и анимации:**
- **Обмен теперь drag&drop, а не «тап-тап»:** PanResponder на каждой клетке (паттерн из trace-letter/syllables — работает и на web, и на Android; на web перехват подтверждён по исходникам RNW ResponderSystem/PressResponder). Кубик «берётся» после смещения пальца на >10px, едет за пальцем (translate с зажимом ~1.15 клетки); отпускание над соседом — анимированный обмен, мимо — плавный возврат пружиной. Простой тап без движения остаётся на TouchableOpacity и озвучивает букву («Буква А»)
- **Фикс обрезки обводки выбранного кубика:** кубик «в руке» рисуется поверх соседей — zIndex поднимается и у строки (`gridRowRaised`), и у самой клетки (`cellWrapRaised`), у сетки/строк/клеток `overflow: 'visible'` — жёлтая рамка выделения больше не прячется под соседями
- **«Взрыв» при матче 3+ (без новых библиотек):** на месте каждого сгоревшего кубика — 8 частиц (цвет кубика + белый + жёлтый) разлетаются по кругу + расширяющееся кольцо-ударная волна; всеми частицами управляет один `Animated.Value` через `interpolate` (`useNativeDriver` — web/Android). Сам кубик сначала раздувается (×1.25), затем сжимается в 0
- **Анимация новых и старых кубиков:** `applyGravity` возвращает карту падений/спавнов — старые кубики падают вниз (300 мс), новые влетают сверху (330 мс) и пружинятся (scale 0.4→1); «Перемешать» и форс-рестарт при отсутствии ходов — вся сетка появляется волной по диагонали
- **Учёт «Уменьшить движение»** — общий хук `useReduceMotion` из `src/utils/motion.ts`: без частиц и полётов кубики просто исчезают/появляются
- **Фикс «залипания» поля:** при уходе с экрана посреди каскада сбрасывается `busyRef` (раньше поле могло навсегда перестать принимать ввод) + полный сброс translate/scale/bursts

**Итерация 2 — стилизация и новые фичи:**
- **Полёт звезды ⭐ от сгоревшего кубика к прогресс-кругу** при получении звезды (паттерн из study: `measureInWindow` относительно `rootRef`, звезда со свечением `sparkGlow`)
- **Карточки «Собрано» всплывают пружиной** при сборе новой буквы; прогресс-круг пульсирует при заполнении; счёт «подпрыгивает» при изменении
- **Волна появления поля при входе** на экран (кубики всплывают по диагонали; общий `popInWave` — также у «Перемешать» и автоперестартов)
- **Голос «Перемешиваем!»** — при автоперемешивании без ходов и по кнопке (дети не читают)
- **Стили:** подсказка — токен `glassLight` вместо хардкод-rgba; поле — тёплый `surfaceLight` + `radiusLg`; кубики — глянцевый рант `letterGlow`; цель перетаскивания — зелёная рамка + увеличение («зелёный = сюда»)
- **a11y:** прогресс-круг — `accessibilityRole="progressbar"` + label «До звезды N из 8»
- **Таймеры — общий хук `useTimers`** (`schedule`/`clearAll`) вместо локального `pendingTimeoutsRef`
- Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — ошибок в match3 нет

---

### 7. `bubbles.tsx` — ревью, рефакторинг и новые фичи

**Баги и качество:**
- Физика не зависит от частоты кадров: шаг по `dt` (на 120 Гц шарики больше не летают вдвое быстрее)
- Коллизии учитывают реальный размер каждого шарика (бонус, враг, магия, молния, осенние — свой радиус)
- Позиционирование через `transform` вместо `left/top` (без пересчёта раскладки на каждом кадре)
- Цикл физики останавливается вне фокуса экрана
- Буква на шарике выбирает цвет по контрасту WCAG (`utils/contrast.ts`) — белый или тёмный, что читается лучше
- Исправлены эмодзи: «Сыр» 🧀 (было 🎉), «Подъезд» 🏢 (было 🎉)
- Рекорд сохраняется при уходе с экрана и при паузе, а не на каждое очко
- Удалён мёртвый код (`scoreRef`, `hits`, `bgGlow`, лишние таймеры — всё таймеры через `useTimers`)
- «Уменьшить движение» — общий хук `useReduceMotion`; при нём отключаются вспышки грозы, пульс солнца, частицы погоды

**Новые фичи:**
- **Свайп-лопание:** провести пальцем по шарикам — они лопаются (враг — только тапом)
- **Коллекция эмодзи:** подарки за лопнутые цели сохраняются (`@alphabet_bubbles_collection`), кнопка 🎒 показывает прогресс и список
- **Уровень на экране:** бейдж «Ур.» в верхней панели; за каждый новый уровень — ⭐ в копилку (`addStars`)
- **Рекорд на экране:** «рекорд N» под очками
- **Пауза** ⏸️ с кнопками «Продолжить» и «Выйти»
- **Отдых:** через 15 минут игры — панель «Отдохни немножко!» (`🌳`), можно продолжить
- **Режим малышей** 👶: 4 шарика, без врагов и молний, крупнее и медленнее, очки скрыты (`@alphabet_bubbles_toddler`)
- **Буква-призрак** в пустом поле между раундами
- **Осколки** при каждом лопании; у ночных шариков «сонные» глазки

**Структура:** `data/bubbles.ts` (слова, звуки, эмодзи, погоды), `utils/bubblePhysics.ts` (создание и физика), `components/bubbles/` (`BubbleView`, `WeatherLayer`, `EffectsLayer`, `ProgressDots`, `OverlayPanel`, `CollectionModal`, `useWeatherFx`). Палитры погод — в `theme.ts` (`WEATHER_PALETTES`).

**Ключи AsyncStorage (новые):** `@alphabet_bubbles_collection`, `@alphabet_bubbles_toddler`.

**Проверка:** `node node_modules\typescript\bin\tsc --noEmit` — ошибок в bubbles и новых файлах нет. Ошибки синтаксиса в `src/app/match3.tsx` — файл изменён, но не закоммичен; его не трогали.

---

### 8. `trace-letter.tsx` — рисовалка (второй режим) + починка проекта

- **Рисовалка:** второй режим поверх прежней обводилки, переключатель ✏️/🎨 под шапкой. PanResponder рисует свободные штрихи (точки нормализуются к размеру доски — переживают смену layout), контур буквы остаётся подложкой-шаблоном
- **Инструменты (панель под доской):** 8 цветов из токенов `APP_THEME`, 3 толщины кисти, 🧽 ластик (под курсором удаляет штрих целиком), ↩️ Отменить, 🗑️ Очистить, ⭐ Готово (баннер «Молодец!», +1 ⭐, счётчик в `traceLetters` — trophies.tsx не менялся)
- **Галерея:** 💾 сохранить текущий рисунок (штрихи + буква, до 12 штук, ключ `@alphabet_drawings`), 🖼️ модалка «Мои рисунки» с мини-превью (SVG), тап по превью — загрузить и дорисовать, ✕ — удалить; «Готово» больше не стирает холст (работа сохраняется)
- **Озвучка:** при переключении режима и смене буквы TTS говорит задание («Обведи букву X» / «Рисуем букву X!»), комментарии на сохранение/загрузку/пустую галерею; штрихи в draw-режиме не сбрасываются при смене буквы (ребёнок дорисует картину)
- **Тема:** новый токен `eraserTint` (кружок ластика)
- **Доступность:** `accessibilityRole`/`accessibilityLabel`/`accessibilityState` на переключателе режимов, буквах, цветах, кистях и кнопках инструментов; hitSlop на мелких свотчах
- **Починено:** `OverlayPanel.tsx` — `StyleSheet.absoluteFillObject` удалён из типов RN 0.86, заменён на явные `position: 'absolute'` + края (тsc больше не падал); убран мёртвый `useRouter`/`backBtnSize` в trace-letter; установлены недостававшие зависимости из `app.json`: `expo-navigation-bar`, `react-native-google-mobile-ads` (без appId в плагинах — в нативной сборке Google Mobile Ads упадёт, для Expo Go/Metro не мешает)
- **Проверка:** `node node_modules\typescript\bin\tsc --noEmit` — без ошибок; в браузере (Metro --web) прогнаны сценарии: рисование штрихов, ластик, сохранение, загрузка из галереи, удаление, переключение режимов — консоль чистая

---

## ✅ Что сделано за 2026-10-16

### 1. Погода в «Шариках» — полный переезд на Reanimated 4

- **Установлена библиотека:** `react-native-reanimated@4.5.1` + `react-native-worklets` (SDK 57; `babel-preset-expo` подключает плагин worklets сам — `babel.config.js` не нужен). Web-поддержка подтверждена документацией и прогоном в браузере
- **`components/bubbles/useWeatherFx.ts` удалён** (Animated-хук с JS-таймерами и перезапускаемыми последовательностями). Вместо него:
  - `components/bubbles/weatherField.ts` — генератор поля частиц (seed-PRNG mulberry32: поле детерминировано, пересобирается только при смене погоды/размера). Каждой частице задаётся `phase` (0..1) — старт не «сверху с задержкой», а сразу в своей точке пути
  - `components/bubbles/WeatherLayer.tsx` — переписана на Reanimated: частицы — `withRepeat(withTiming(1))` («пила» 0→1) + `useAnimatedStyle` (worklet считает translate/rotate/opacity); слой и каждая частица `React.memo`
  - `components/bubbles/RainbowArc.tsx` — новая дуга радуги (SVG из существующих акцентных токенов) с медленным «дыханием»
- **Новые визуальные решения:** общий «ветер» (один SV на слой — дождь наклоняется порывами, снег/листья сносят), параллакс по размерам/скорости/прозрачности, 8 вращающихся лучей + пульсирующий ореол у солнца, луна с «дышащим» ореолом у ночи, 2 слоя вспышек грозы с несоизмеримыми периодами (эффект случайности без единого таймера), падающие звёзды-штрихи (видны только в окне цикла), покачивание и кувыркание листьев/снежинок
- **Хореография смены погоды в `bubbles.tsx`** — тоже Reanimated (`bgFade`/`weatherFade`/`weatherIntro` — SharedValue; шаги через `schedule()` + счётчик `weatherSeqRef` отменяет устаревшие цепочки). Интро-эмодзи переехало из `EffectsLayer` в `WeatherLayer`
- **Производительность:** слой больше не перерисовывается при каждом очке/лопании (было — пересоздание Animated-узлов); `r.s` стабилизирован `useCallback` (иначе мемо слои «пробивались» каждым рендером экрана); на native-платформах работа уйдёт на UI-поток
- **Доступность:** «Уменьшить движение» — частицы статичны (берётся их фаза), лучи/вспышки/вращение выключены
- **Токены темы (новые):** `rainDropFar`, `stormDrop`, `snowGlow`, `sunHalo`, `sunRay`, `moonHalo`, `starWarm`, `hazeSoft`, `flashSoft`
- **Dev-хук:** `http://localhost:8081/bubbles?w=<ключ>` — принудительно показать любую погоду по URL (только в дев-сборке, на прод не влияет); удобно для отладки
- **Проверка (web, Chrome):** `tsc --noEmit` — 0 ошибок; в живом браузере отстреляны все 9 погод (скрины: солнце/ночь/гроза/осень/зима; DOM-проверки: радуга-дуга 7 полос + дыхание opacity, туман-блобы движутся, снег/листья летят, ~58 FPS при 33 анимируемых узлах, консоль без ошибок)

### 2. «Буква потерялась» (`missing-letter.tsx`) — 7 улучшений игровой механики

- **Случайная позиция пропуска:** стейт `currentMissing` выбирается в `goNextPuzzle()` (вместе со сменой пузла) — раньше `missingIndex` был фиксирован в данных (всегда 0 или 3), ребёнок запоминал место «_». `PUZZLES` (данные) не тронуты
- **Цвета кнопок-вариантов** — из палитры `LETTER_COLORS` (как в «Алфавите»), а не 4 одинаково синих; правильный при решении — по-прежнему зелёный
- **Озвучка по буквам → целиком:** «Молодец!» (100 мс) → буквы с шагом 350 мс (старт 1100 мс) → слово целиком (2200 мс) — тренирует фонематический слух
- **Подсказка после 2 ошибок подряд:** `wrongStreak` ≥ 2 → пульсация правильного варианта (Animated.loop, 1→1.15→1, 3 цикла) + реплика «Попробуй ещё раз, вот эта буква»; сброс при верном ответе и смене пузла
- **Шапка для нечитающих:** score-боксы — только эмодзи + крупное число (✅/🏅/⭐), серые подписи «Сейчас/Всего/Звёзды» убраны
- **Взрыв искр** при верном ответе: 6 эмодзи ✨⭐🎉 летят от эмодзи под своими углами (700 мс, `Easing.out(quad)`), приём как в `study/LetterCell`; при «Уменьшить движение» — не запускается
- **Сетка 2×2 на маленьком телефоне:** `optionsRow` с `flexWrap`, обёртки кнопок с `flexBasis: '48%'`; на планшете/вебе — прежний ряд из 4
- **Фикс повторов вариантов:** случайный `currentMissing` мог совпасть с дизтрактором (в «ДОМ» пропала «О», а «О» — среди вариантов → две одинаковые кнопки). В эффекте инициализации дизтракторы дедуплицируются против правильного ответа и между собой, до 3 уникальных добираются из `ALPHABET` (данные `PUZZLES` не менялись)
- **Крупные кнопки 💡/⏭ у правого края по центру:** колонка `sideActions` (`position: absolute`, вертикальный центр зоны эмодзи — не перекрывает варианты на низких телефонах; `pointerEvents="box-none"`), размер ≥56px (тап-зона), эмодзи вместо нечитаемого «Другое →»; 💡 = `handleHint` (пульс правильного варианта + «Потерялась буква X»), ⏭ = прежний `handleSkip`
- **Озвучка звуками, не названиями:** побуквенное чтение и подсказки — строчные (`ch.toLowerCase()` → «к» вместо «ка»); фразы подсказок содержат букву: «Потерялась буква о» / «Попробуй ещё раз, потерялась буква о»
- **Баннер Яндекс-рекламы снизу:** `{r.isWeb && <AdBanner height={bannerHeight} />}` — как в study/bubbles/index
- Сохранены: `useFocusEffect`, `schedule`/`pendingTimeoutsRef`, `navigatingRef`, shake-анимация, `letterScale`/`emojiPulse`. Добавлена a11y-разметка кнопок (`role`/`label`). `tsc --noEmit` — 0 ошибок

### 3. «Найди букву» (`game.tsx`) — 10 улучшений (звук/вибрация, тряска, слова, цвета, искры, прогресс)

- **Отклик на тап:** `onPressIn` в `AnimatedOptionButton` → `playSfx('click')` + `useSafeHaptic(Light)`; верный ответ — `impactAsync(Medium)` через тот же хук, ошибка — `Haptics.notificationAsync(Warning)` (web — тихий no-op)
- **Тряска при ошибке:** SV `shake` + `withSequence(-8→8→-6→0, по 50мс)`, `translateX` в `useAnimatedStyle`; при reduceMotion — только смена цвета
- **Слова на букву:** переиспользован `LETTER_WORDS` из `data/bubbles` (не дублировать словарь!); `pickRandomWord` с защитой от повтора подряд через `lastWordIdxRef: Record<string, number>`; после ответа озвучка «ка — Кот!» на 800мс (через `useTimers().schedule`), эмодзи-бейдж пружинкой у правильной кнопки
- **Цвета кнопок:** проп `baseColor` из `LETTER_COLORS[letter]` (фолбэк `OPTION_COLOR_NORMAL` = accentYellow), wrong/right остались красным/зелёным через `interpolateColor`
- **Взрыв искр:** `SparkBurst`/`SparkFlake` — 6 эмодзи ✨⭐🎉 от центра кнопки, 700мс, `Easing.out(quad)`, только Reanimated; монтируется при `isRight`, reduceMotion — без него
- **Прогресс до звезды:** бар под заданием — `streak/5 до ⭐`, после 5 — `streak/10 до 🌟`; ширина через `withTiming` (reduceMotion — мгновенно)
- **Шапка:** подписи «Очки/Серия/Рекорд» убраны, остались «✅ n / 🔥 n (+🏅 при рекорде) / 🏅 n», фоны синий/оранжевый/золотой, число ×1.3; тёмный текст на оранжевом/золотом (контраст)
- **Пружинка нажатия:** `pressScale` + spring 0.94/1; при `onPressOut` возвращается к масштабу текущего состояния (0.94 wrong / 1.08 right), чтобы пружинка «не съедала» подсветку
- **Подсказка после 3 ошибок подряд:** `wrongStreak`/`hintOn`; пульс правильной кнопки `withRepeat(withSequence(1→1.15→1), 2)` (3 цикла) + «Попробуй ещё, вот эта буква»; сброс при верном ответе и смене раунда
- **Celebration:** `celebration` теперь `{ emoji, text }` — эмодзи слева (40% размера текста), bounce `0→1.1→1` через `withSequence`, свечение `shadowOpacity` по `interpolate`; при reduceMotion — без bounce
- Сохранены: `useFocusEffect`, `generateRound`, `repeatTask`, каскад/цвета `AnimatedOptionButton`, таймауты 1200/700/1500/300мс, `updateBestScore`/`addStars`. `tsc --noEmit` — 0 ошибок

### 4. «Буква потерялась» (`missing-letter.tsx`) — 9 улучшений (маскот, серия, прогресс, свайп, модалка)

- **Расширение банка слов:** 18 → 45 пузлов (5 категорий: Животные, Еда, Природа, Техника, Дом, Разное)
- **Рандомизация озвучки:** словарь `WORD_BY_LETTER` (3–4 слова на каждую букву алфавита), функция `pickWord()` с защитой от повтора подряд через `lastWordIndexRef`; озвучка "к, кит!" вместо всегда "к, кот!"
- **Маскот-котёнок 🐱:** компонент `components/Mascot.tsx`, 5 поз (idle/happy/sad/hint/win), пружинка при смене позы (Reanimated `withSequence`), покачивание в idle (`withRepeat`), учёт `reduceMotion`
- **Серия правильных ответов 🔥:** стейт `streak`, отображение в шапке (оранжевый цвет `accentOrange`), голосовые вспышки при 3/5/10 ("Три подряд!", "Пять подряд!", "Десять! Ты гений!"), бонусы ⭐ (+1 за 5, +2 за 10), конфетти при достижениях; рекорд серии сохраняется в `missingStreak` через `updateBestScore`
- **Прогресс-бар до ⭐:** под шапкой, заполнение `(streak % 5)/5` через `useAnimatedStyle` + `withTiming` (400мс), текст "N/5 до ⭐"
- **Свайп по эмодзи:** `PanResponder` на области эмодзи, свайп влево/вправо >60px → `goNextPuzzle()` + звук, пружинный возврат через `withSpring`
- **Активация кнопок:** 💡 пульсирует через 15 секунд бездействия (3 цикла, `hintPulseAnim`), кнопка-вариант — пружинка при нажатии (`pressScale` 0.94, `Animated.spring`)
- **Финальная модалка:** после 10 правильных в сессии (`sessionCount === 10`), `Modal` с `Reanimated.View` (scale 0→1 через `withSpring`), заголовок "Сессия завершена! 🎉", текст "Ты угадал 10 слов!", ⭐⭐⭐, кнопки "Продолжить" (сброс счётчиков) / "В меню" (`router.back()`), озвучка "Ура! Ты угадал десять слов!"
- **Конфетти:** переиспользован `components/study/Confetti.tsx`, триггерится при серии 5+/10 и финальной модалке
- Сохранены: `currentMissing` (случайный), `goNextPuzzle`, `handleOptionTap`, `handleHint`, `handleSkip`, `startSparks`, `pulseCorrectHint`, `wrongStreak`, `navigatingRef`, `pendingTimeoutsRef`, `scoreValue` в шапке (✅/🏅/⭐), озвучка по буквам + словом, `AdBanner` на вебе. `tsc --noEmit` — 0 ошибок

### 5. «Обведи букву» (`trace-letter.tsx`) — редизайн: убрана галерея, «Раскрась букву», Reanimated, +10 букв

- **Галерея и сохранение удалены полностью:** `SavedDrawing`, `DRAWINGS_KEY`, `saveJson`/`loadDrawings`, стейты `savedDrawings`/`galleryOpen`, кнопки 💾/🖼️, модалка галереи, `AsyncStorage`-импорт. Причина: отвлекает детей 2–7 лет от обучения
- **Рисовалка → «Раскрась букву»:** вместо свободного рисования (17 кнопок) буква собрана из тех же сегментов, что и в обводилке; изначально все сегменты серые (`surfaceMuted`) с тёплой обводкой, тап по сегменту (поиск ближайшего — расстояние от точки до каждой линии полилинии, `hitRadius`) закрашивает его выбранным цветом. Палитра 6 цветов (`APP_THEME`-токены) + единственная кнопка 🔄 сброс. Когда все сегменты закрашены: `playSfx('win')` + конфетти (6 эмодзи ✨⭐🎉 от центра, Reanimated) + «Ты раскрасил букву X!» + `addStars(1)` + баннер 2,5 с → следующая буква
- **Trace улучшен:** активный сегмент подсвечивается `accentBlue` (карта waypoint→segment, зеркалит `buildWaypoints`, сам `buildWaypoints` не тронут); стрелка ➡️ у текущей точки показывает направление к следующей (atan2, rotate); при отклонении пальца >1,5×hitRadius прогресс не двигается + `playSfx('wrong')` + warning-вибрация (троттлинг 800 мс)
- **Миграция на Reanimated:** пульс текущей точки — `withRepeat(withSequence(withTiming 1→1.8→1, 600+600 мс))` + свечение (shadow), баннер — `withSpring(damping 4, stiffness 100)` (сохранены «ощущения» RN Animated friction 4 / tension 100); `cancelAnimation` при смене зависимостей и unmount. RN `Animated` из файла убран
- **UX:** шапка — без текстовых подписей, только ✅/🏅/⭐ + число (×1,2); haptics через существующий `useSafeHaptic` (light — тап/скип/сброс, medium — завершение буквы); при переключении trace↔draw сбрасываются прогресс обводки и сегменты раскраски
- **Буквы 10 → 20:** добавлены О, С, Р, Б, В, З, К, У, Ь, Ъ — только прямые сегменты/полилинии (петли Р, Б, В, З, Ь, Ъ — многоточечные сегменты, работают со старым `subdivideSegment`/`buildWaypoints` без правок)
- Сохранены: `useFocusEffect` (кроме удалённой загрузки галереи), `schedule`/`pendingTimeoutsRef`, `checkTouch`/`traceResponder` (ядро), `handleSkip`/`handleModeSwitch`, озвучки, баннер успеха. `reduceMotion` учтён во всех анимациях (пульс — статичный scale 1.2, баннер — мгновенно, конфетти — не запускается). `tsc --noEmit` — 0 ошибок

### 6. «Обведи букву» (`trace-letter.tsx`) — переписана с нуля: «Раскрась букву и холст»

- **Удалена вся trace-машинерия:** режимы `Mode`, `buildWaypoints`/`subdivideSegment`, `checkTouch`/`traceResponder`, waypoints-пульс, стрелка-подсказка, прогресс-бар обводки. Игра про «обвести пальцем» больше не существует
- **Новая механика:** толстая серая буква (2–6 сегментов, `strokeWidth = boardSize × 0.18`, round caps) на белом холсте; тап по сегменту → закраска цветом, тап по фону → холст становится пастельным (`hexWithAlpha(color, 0.25)`, перекрашивается неограниченно). Приоритет сегмента: `distToSegment` в нормализованных координатах, порог 0.15
- **Награда зависит от холста:** все сегменты → +1 ⭐ / 6 конфетти / «Ты раскрасил букву X!»; сегменты + фон → +2 ⭐ / 12 конфетти / «Супер! Ты раскрасил всё вокруг!»; `incrementBestScore('traceLetters', 1)` остался, `useFocusEffect`/`schedule`/`pendingTimeoutsRef` сохранены
- **Данные:** 20 кириллических букв (А, Б, В, Г, Д, Е, Ж, З, И, К, Л, М, Н, О, П, Р, С, Т, У, Х) — только прямые 2-точечные отрезки, без полилиний и дуг; И и Н проверены как русские (диагональ И — из левого верха в правый низ)
- **UI:** шапка ✅/🏅/⭐ без подписей; слева сетка букв; под холстом индикатор «🎨 n/N» (+«🖼️ ✓») и палитра 6 цветов; справа — буква, красная ⏭️ Пропустить и серая 🔄 Сброс (сегменты + фон + done; неактивна когда нечего сбрасывать)
- **Анимации только Reanimated** (баннер `withSpring`, конфетти `withDelay`/`withTiming` + `useAnimatedStyle`); `reduceMotion` — конфетти не запускается, баннер мгновенно; haptics: light — тапы, medium + `notificationAsync(Success)` — финал. `AsyncStorage` из файла убран, зависимостей не добавлено
- **Проверка:** `tsc --noEmit` — 0 ошибок; смоук-тест в браузере (`expo start --web`) — экран рендерится, тапы красят сегменты/фон, финал с конфетти/речью срабатывает

### 7. «Обведи букву» (`trace-letter.tsx`) — третья переделка за день: настоящая рисовалка-трафарет (Paint-механика)

- **Причина:** tap-раскраска по сегментам/холсту (пункт 6 выше) оказалась не «рисованием»; по решению владельца игра переписана снова — палец водит по холсту и оставляет линии
- **Удалено:** tap-раскраска (`segmentColors`, `boardColor`, `hexWithAlpha`, `SEGMENT_HIT_THRESHOLD`, `findSegmentAt`), пороговая логика сегментов; конфетти; всё остальное (галереи/AsyncStorage/trace-waypoints) уже было удалено ранее
- **LETTERS:** 19 букв (В пропущена — только прямые сегменты). «Проверка глазами» выявила 3 ошибки в ТЗ-координатах и исправлены: **Б** — правая стенка чаши должна идти 0.5→0.9 (в ТЗ 0.1→0.5 — чаша не замыкалась), **Ж** — «3 вертикали + 2 перекладины» рисуют решётку, заменили на вертикаль + 4 диагонали-крыла, **О** — квадрат 0.3..0.7 слишком узкий, взят 0.2..0.8. И — русская (диагональ `[0.2,0.1]→[0.8,0.9]`), Н — русская, координаты остальных букв — из ТЗ
- **Трафарет:** сегменты буквы рисуются всегда под штрихами: `strokeWidth = boardSize × 0.22`, `APP_THEME.surfaceMuted`, round caps/joins; стиранию штрихами не подлежит
- **Рисование:** `PanResponder` grant/move/release/terminate (паттерн, проверенный в старой рисовалке и match3 — работает на web); тип `Stroke { points: number[][]; color; width }`, точки нормализованы 0..1; фильтрация только одна: шаг < 0.005 не добавляет точку; одиночный тап → «капля» через дописанный отрезок 0.5px
- **Палитра/кисти:** 12 цветов вынесены токеном `DRAW_PALETTE` в `theme.ts` (правило «hex только в theme.ts» соблюдено — в самом экране hex нет); ScrollView horizontal; 3 кисти `boardSize × 0.02/0.04/0.08`
- **Кнопки:** ⭐ Готово (нужен ≥1 штрих, иначе озвучка «Сначала обведи букву!») → `playSfx('win')` + `notificationAsync(Success)` + `addStars(1)` + `incrementBestScore('traceLetters', 1)` + баннер (Reanimated `withSpring` damping 6 → перелёт ~1.1 и возврат к 1; reduceMotion — мгновенно) + 2.5 с → следующая буква; ↩️/🗑️ с guard'ами и opacity 0.4 на пустом холсте; ⏭️ Пропустить
- Сохранены: `useFocusEffect`, `schedule`/`pendingTimeoutsRef`, рекорд-ключ `traceLetters`, шапка ✅/🏅/⭐, a11y. AsyncStorage нет, зависимостей не добавлено. `tsc --noEmit` — 0 ошибок; браузерный прогон: штрихи рисуются (SVG Path count растёт), undo/очистка/смена буквы работают

### 8. «Обведи букву» (`trace-letter.tsx`) — 4 фикса: отступы, буквы, удержание на трафарете, палитра

- **Внутренний отступ холста:** `boardPadding = boardSize × 0.08`, контент рендерится в `<G transform="translate(pad,pad)">` в системе `innerSize`; PanResponder компенсирует отступ при нормализации; точки за внутренним квадратом игнорируются. Буквы перестали прилипать к краям (проверено boundingClientRect: зазор ≥ pad при stroke 22%)
- **Буквы по ТЗ:** И — русская (0.15/0.85, диагональ верх-лево→низ-право), З — зигзаг «Z» (нижняя стойка слева), О — квадрат 0.25..0.75 × 0.15..0.85, У — стык диагоналей 0.55 + хвост, Д — домик (совпадал с ТЗ, визуальная проблема была от отсутствия полей — закрыт первым пунктом). Остальные 14 не тронуты. Проверено ASCII-растеризацией всех 19
- **Удержание штриха на букве (подход B, без clipPath):** `distToSegment` + `isPointOnLetter`, порог `clampRadius = templateHalf + 0.02 − brushHalf` (край цветной линии выходит за серую дорожку максимум на 2% inner, не зависит от толщины кисти); grant вне буквы не начинает штрих; в mid-gesture точки вне «дорожки» отбрасываются, штрих не рвётся. Клип-маску (подход A) сознательно НЕ делали: по SVG-спецификации `<clipPath>` игнорирует stroke-width — Path с fill=none дал бы пустую область отсечения, штрихи исчезли бы на вебе. Проверено в браузере: тап мимо буквы — 0 штрихов; штрих «с ноги А в пустоту» — сохранились только точки на букве
- **Палитра:** у ScrollView явная высота `swatchSize × 1.5` + `paddingVertical: swatchSize × 0.25`, scale активного 1.15→1.10 — в DOM активный кружок целиком внутри контейнера (зазоры 10px сверху/снизу), обрезки нет
- Сохранены без изменений: PanResponder-каркас (grant/move/release/terminate), strokes/liveStroke, кнопки/награды/озвучка, useFocusEffect/schedule. `tsc --noEmit` — по `trace-letter.tsx` 0 ошибок (временные ошибки в missing-letter.tsx — параллельная сессия)

### 9. «3 в ряд» (`match3.tsx`) — озвучка, приветственное видео, кубик-бомба 💣

- **Озвучка при тапе/перетаскивании убрана:** тап по кубику больше не читает «Буква X» (ребёнок часто трогает кубики — голос мешал). Речь осталась только как награда: при успешном матче баннер говорит короткое «Молодец!» + звук буквы (`letter.toLowerCase()`, без слова и цепочки слогов — было «Буква К» + «АР» «БУЗ» по 700 мс)
- **Приветственное видео (паттерн study.tsx):** круглая иконка `assets/images/events/magik.mp4` слева вверху (56/72/88 px, `zIndex: 50`, `pointerEvents: none`); Reanimated — появление через 300 мс (`withDelay + withTiming/withSpring`), висит 6 с, фейд 400 мс; любое взаимодействие с кубиками/тасовкой гасит её сразу (200 мс). `loop`, `muted`, `play()` в setup; при скрытии источник → `null` (плеер освобождает память), при blur — `pause()`, при возврат — `play()` (через ref, чтобы не пересоздавать `useFocusEffect`)
- **Кубик-бомба 💣:** заводится `bombChargeRef` — счётчик успешных ходов; после ≥5 матчей с шансом 30% на стабильном поле (конец каскада) в случайной клетке появляется бомба (звук `star` + реплика «Бомба!» через 1,2 с, чтобы не перебить «Молодец!»). Одновременно одна. **Активация — тап** (не нужен матч): направление (строка/колонка) случайно каждый раз; взрыв = частицы + 💥 в каждой клетке линии (`playSfx('win')` — вибрация Success уже внутри), +1 очко за кубик, звёздный прогресс, гравитация и добор каскадом
- **Интеграция бомбы без риска для ядра:** позиции — отдельный `Set<string>` (`bombs` + `bombsRef`), `Grid`, `findMatches`, `applyGravity`, `hasPossibleMoves` и «50 попыток» не тронуты. Синхронизация в 3 точках: переезд при свапе (`trySwap`), движение/сгорание при гравитации (новый `collapseGrid`), очистка при тасовке. Общий `collapseGrid` и `awardMatch` вынесены из `processCascades` — детонация использует те же шаги (без дублей логики очков/падений)
- **Визуал/доступность:** фон бомбы `APP_THEME.danger`, оранжевый рант + тень, пульсация `withRepeat(withSequence(1→1.1→1))` (`BombFace`, Reanimated), a11y-метка «Бомба, нажми чтобы взорвать». `reduceMotion`: без пульса/фейдов (видео сразу видимо/сразу скрыто), cells схлопываются таймингом как в матчах, 💥 остаётся (fade)
- **Задача 4 (авто-перемешивание за 10 с бездействия) — сознательно НЕ сделана:** в игре нет конца раунда, поле бесконечное; при отсутствии ходов автоперемешивание уже существует (`restartBoard`), кнопка 🔀 тоже. Таймер на 10 с тревожил бы ребёнка, который просто думает
- Сохранены: tap-to-tap свапы, каскады, очки/рекорд/звёзды, collected-карточки с повторной озвучкой, гарантия хода, «Перемешать», оверлей баннера. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

## ✅ Что сделано за 2026-10-19

### 1. «Буква потерялась» (`missing-letter.tsx`) — видео-кот слева от слова + картинки из «Алфавита»

- **Видео-реакция переехала** из правого верха `emojiArea` в строку со словом: ряд `wordLine` = [слот с видео] [слово по центру] [симметричный пустой слот]. Слот (`reactionSlotW`) зарезервирован постоянно и вычтен из `availW` при расчёте `wordCharSize` — при показе видео ничего не сдвигается, длинное слово (ОБЕЗЬЯНА, ТЕЛЕФОН) не наползает на кота. `reactionWrap` больше не `position: absolute`; размер видео уменьшен до 48/56 (`r.isSmall ? 48 : 56`)
- **Эмодзи заменены на картинки** из `assets/images/words/` — те же файлы, что в `LETTER_VARIANTS` (`data/alphabet.ts`), пути скопированы оттуда: КОТ→k2, ВОЛК→v2, ЗАЯЦ→z2, МЕДВЕДЬ→m2, ТИГР→t1, СЛОН→c1, ЖИРАФ→je1, ЗЕБРА→z1, ХЛЕБ→h1, ТОРТ→t2, ЯБЛОКО→ya1, БАНАН→b1, АРБУЗ→a1, ОБЛАКО→o1, САМОЛЁТ→c4, РАКЕТА→r3, ДОМ→d1, ЕЛЬ→ye2 (ёлка), РЫБА→r1, КОРОВА→k1, СОБАКА→c3 — 21 из 47 слов
- **Fallback для 26 слов без картинок** (ЛИСА, ПАНДА, СЫР, МАШИНА, СТУЛ, ЛУНА и др.): тип `Puzzle.emoji` расширен до `string | number`, строка-эмодзи остаётся, каждая помечена `// TODO: нет картинки…`; не брались близкие по смыслу картинки (Петух p2 для «КУРИЦА», Дерево d3 для «ЛЕС») — сбили бы ребёнка с толку
- **Рендер по `typeof`** (паттерн `DisplayCard`): строка → `Animated.Text`, `require(...)` → `Animated.Image` (`resizeMode="contain"`, размер `emojiSize`, пульсация `emojiPulse` через `transform scale`, `accessibilityLabel` = слово). Работает на нативе и react-native-web
- Сохранены без изменений: логика `currentMissing`/`goNextPuzzle`/`handleOptionTap`, искры, подсказка после 2 ошибок, 💡/⏭, озвучки, награды/серии, финальная модалка, AdBanner. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### 2. «Буква потерялась» (`missing-letter.tsx`) — крупная картинка в карточке-рамке

- **Картинка выросла в 1.5–2 раза** (`emojiBase`): isSmall 60→110, телефон 100→160, планшет 130→200. База ограничена сверху: не больше свободной высоты `emojiArea`, 28% высоты экрана и «следа старого эмодзи» (`oldFootprint` 60/130/100). Свободная высота (`emojiAreaH`) считается прямо в компоненте из тех же чисел, которыми строится раскладка: шапка + прогресс-бар (22) + подсказка + слово + варианты (на `isSmall` сетка 2×2 → ряд в два раза выше) + баннер (56, только веб) − страховка `r.s(8)`
- **Карточка-рамка** (`puzzleFrame`): фон `APP_THEME.surface`, скругление `r.s(24/32)`, обводка `r.s(4)` цветом потерянной буквы (`LETTER_COLORS[correctLetter] ?? accentBlue`, как кнопки вариантов), тень `SIZES.shadowLg`, мягкое свечение за картинкой в тон буквы (`hexToRgba(frameColor, 0.12)`, приём `DisplayCard`), 4 L-уголка (inset 10, размер 18, толщина 3 — `frameCorners`). `overflow: 'hidden'` скругляет jpg по радиусу карточки
- **Пульс `emojiPulse` перенесён с картинки на карточку** («дышит» вся карточка, картинка не вылезает за рамку); внутри — обычные `Text`/`Image` (`Image` добавлен в импорт react-native)
- **Наезды на ряды не усугублены:** на landscape-телефонах (жёсткий лок `orientation.ts`) места мало и старый эмодзи уже наезжал на ряды — карточка ограничена следом старого эмодзи: iPhone 13 landscape наезд 25px был / 25px стал, Pro Max 34/34, веб-мобайл landscape 50/50. Исключение — SE1 landscape (320px высоты, там ряды сами не помещаются): 26→37, картинка удержана минимумом `r.s(40)`
- **Проверено симуляцией по 9 классам экранов** (телефоны landscape ×3, iPad ×2, веб ×4): на планшетах и вебе карточка целиком в `emojiArea` — iPad portrait картинка 280, веб-десктоп 192, веб-мобайл портрет 136 (было 85)
- Искры при верном ответе: дальность полёта — не меньше 0.7 карточки (`frameSize * 0.7`), чтобы вылетать за её края, а не «тлеть» под ней
- Сохранены без изменений: логика ответов/озвучки, свайп (PanResponder на `emojiArea`), видео-реакция (в строке слова, ниже карточки — не пересекается: карточка центрирована, видео в левом слоте), 💡/⏭, AdBanner. `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### 3. «3 в ряд» (`match3.tsx`) — мега-бомба при deadlock 💥 + фикс самоперезапуска

- **Причина «самоперезапуска» найдена и устранена:** в `processCascades` при deadlock (нет возможных ходов) поле тихо пересобиралось само — `schedule(() => restartBoard(), 420)`; ребёнок ничего не трогал, а поле «сама перезапустилось». Вторая причина — гонка инициализации: эффект загрузки режима из AsyncStorage не был защищён флагом (StrictMode на web / повторный промис могли дважды позвать `startNewGame`); добавлен `boardInitRef` — эффект отрабатывает ровно один раз. Проверено и исключено: `useFocusEffect` поле не пересоздаёт; `schedule`/`clearAll` (`useTimers`) стабильны; рекурсивного `useEffect` на `[board]` в коде нет
- **Deadlock теперь = мега-бомба:** когда после каскада `hasPossibleMoves === false`, через 420 мс (докатываются падения) в центре поля появляется большая бомба 💣 (100/130 px, `zIndex: 100`, озвучка «Нажми на большую бомбу!» + `playSfx('star')`). Пульсирует (Reanimated `withRepeat` 1→1.15→1, 700 мс; при `reduceMotion` — статичная). Тап: `playSfx('win')` + вибрация (`useSafeHaptic`, web — no-op), «Бум! Все плитки взорвались!», взрыв всех 16 плиток (💥 + схлопывание — паттерн `detonateBomb`), +16 очков через общий `awardMatch` (попадает в рекорд), **+1 ⭐** через `addStars(1)`, через 400 мс — свежее поле (`restartBoard`: гарантия хода, снятие busyRef, волна появления)
- **Кнопки живыми оставлены при deadlock:** 🔀 «Перемешать» и переключатель режима работают и при показанной мега-бомбе (раньше `busyRef` блокировал их наглухо до взрыва) — альтернативный выход из тупика; `startNewGame`/`restartBoard` скрывают мега-бомбу (страховка от «висящей» бомбы поверх свежего поля)
- **Стиль по дизайн-системе:** фон мега-бомбы `hexToRgba(APP_THEME.accentRed, 0.3)` (без хардкод-hex), обводка `accentRed`, тень `SIZES.shadowXl`, круг через `borderRadius: size/2` (прецедент — прогресс-круг). a11y-метка «Большая бомба, нажми чтобы взорвать все плитки»
- **Не тронуто:** tap-to-tap/drag-свапы, каскады, обычная бомба 💣 (строка/колонка), 🔀, режимы эмодзи/буквы, очки/рекорд/звёзды, приветственное видео, озвучка матчей, гарантия хода (50 попыток). Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### 4. «Нарисуй и угадай» (`trace-letter.tsx`) — layout 65%, фиксы палитры, картинки-отгадки

- **Layout:** холст = `min(width×0.7, height×0.65)` с clamp 240–500 px (~65% высоты viewport). Основная строка — flex-row: [левая колонка 80/110 px — слот кнопки «Сдать»/«Пропустить» (всегда занят: до 10% заполнения «Сдать» приглушена и disabled, стабильная раскладка), видео wink 52 px, ↩️/🗑️] [холст по центру]. Задание «Нарисуй: Слон 🐘» переехало в шапку (одна строка, эмодзи крупнее текста). Палитра + 3 кисти — отдельная нижняя панель (кисти справа от полосы цветов)
- **Баг палитры (обрезка кружков):** у ScrollView палитры явная высота `swatchSize × 1.6` + `paddingVertical: swatchSize × 0.3` + `alignItems: 'center'`, scale активного цвета 1.10 — кружок целиком внутри контейнера, родителям `overflow: 'hidden'` не задан
- **Баг палитры (только первый цвет):** PanResponder уже читал цвет/толщину через `colorRef`/`brushWidthRef`, но ref обновлялся только на рендере — выбор цвета и начало штриха в одном кадре (быстрые касания на web) давали старый цвет. Теперь `colorRef.current` обновляется синхронно в `handleColorSelect`; обработчики выбора вынесены из onPress в стабильные колбэки
- **Палитра при сдаче — недоступна, но видна:** вся нижняя панель в обёртке `opacity: flipped ? 0.4 : 1`, `scrollEnabled={!flipped}`, каждый цвет и кисть `disabled` + a11y `disabled`; ↩️/🗑️ в левой колонке тоже `disabled={flipped}` + opacity 0.4 (плюс прежняя приглушённость на пустом холсте). Палитра больше не размонтируется при флипе — высота раскладки стабильна
- **Оборот карточки — картинка, не буква:** тип `Task.letter` → `Task.image` (require, пути скопированы из `LETTER_VARIANTS` в `data/alphabet.ts`); на обороте `Image` (`resizeMode: "contain"`, `boardSize × 0.8`); озвучка сдачи «Молодец! Это Слон!» вместо «Молодец! Это буква С»
- **TASKS: 30 → 18 заданий** — 14 животных + Дом/Цветок/Гриб/Яблоко; удалены Книга, Часы, Самолёт, Шарик, Машина, а также не вошедшие в финальный список Рыба, Черепаха, Бабочка, Обезьяна, Мяч
- **Видео wink воспроизводится:** в инициализаторе `loop/muted/play()` уже было; добавлены два эффекта — play при появлении `canSubmit`, а при `flipped` — pause / при возврате — play. VideoView по-прежнему монтируется только при `canSubmit && !reduceMotion`
- **Нет картинок в LETTER_VARIANTS:** для «Лиса»/«Панда» взяты ближайшие require той же буквы: Лиса→Леопард (l3), Панда→Пингвин (p1, чёрно-белый — дублирует картинку задания «Пингвин»); при добавлении картинок в `data/alphabet.ts` — заменить
- Сохранены: логика рисования (PanResponder grant/move/release + `strokePath`, нормализация точек 0..1), подсчёт 10% (сетка 10×10), Reanimated-флип (front/back, `backfaceVisibility`), reduceMotion, награды `addStars(1)`/`incrementBestScore('traceLetters')`, `useFocusEffect` (pause wink при blur), `schedule`/`pendingTimeoutsRef`. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### 5. «3 в ряд» (`match3.tsx`) — тише речь + 3 улучшения дизайна

- **Убрана озвучка букв и слов при лопании кубиков:** успешный матч больше не говорит звук буквы («а») и слово («Арбуз») — оставлены только короткая похвала «Молодец!» и визуальный попап «А — Арбуз». Причина: речь на каждый матч мешала игре (просьба родителя). Остались речь-задания: «Перетащи картинки…» при входе, «Нажми на большую бомбу!» при deadlock, «Бум!…» у мега-бомбы, «Умница! Все буквы собраны!» при сборе набора и повторная озвучка по тапу карточки «Собрано»
- **Подсказка под полем — по режиму:** «Перетащи картинку на соседнюю» ↔ «Перетащи букву на соседнюю» (была статичная «картинку» даже в режиме букв)
- **Карточки «Собрано» в режиме картинок — слово вместо буквы:** у разных картинок бывают одинаковые первые буквы (Персик/Полиция/Поезд/Подарок — четыре «П» выглядели как баг); теперь карточка показывает «🐼 Панда» — дублей нет, слово полезнее для ребёнка. В режиме букв — по-прежнему буква. Длинные слова — `numberOfLines={1}`
- **Шапка без двух «Рекордов»:** плашка очков при побитии рекорда больше не меняет подпись на «🏅 Рекорд!» (рядом же есть плашка «Рекорд») — вместо этого очки подсвечиваются золотом с 🔥 (токен `accentGold`)
- **Тест (браузер, dev-сервер expo web):** тап по кубику — без речи; mouse-драг → матч → в логе `speechSynthesis` только «Молодец!» (буквы/слова нет); deadlock → подсказка мега-бомбы → выход через смену режима; переключение режимов туда/обратно; сохранённый режим восстановлен после теста; консоль без ошибок; `tsc --noEmit` — 0 ошибок
- **Наблюдение (не баг):** на самой первой загрузке свежего бандла волна появления кубиков может «застрять» на scale 0.2, если окно браузера скрыто в момент монтирования; после перезагрузки и при обычной игре (видимое окно) не воспроизводится

### 6. «Нарисуй и угадай» (`trace-letter.tsx`) — озвучка, максимум холста, колонки, «Далее», фикс blur


- **Озвучка заданий возвращена (TTS ru-RU):** при старте экрана и при каждом новом задании — голос «Нарисуй …»; форма — вин. падеж, новое поле `Task.say` («Нарисуй слона» вместо роботского «Нарисуй Слон»; неодушевлённые Дом/Цветок/Гриб/Яблоко — без изменения формы). При сдаче — «Молодец! Это Слон!» (появление после флипа, через 400 мс). Речи больше нет и при blur — `Speech.stop()` в cleanup `useFocusEffect`
- **Холст — максимум доступного места:** вместо формулы ~65% — реальный расчёт: `availW` (остаток ширины после левой/правой колонок и отступов) и `availH` (всё под шапкой), clamp 200–560. Телефон landscape: ≈300 px вместо прежних ≤240; iPhone 13 landscape — 318
- **Три колонки:** слева — карточка задания (эмодзи + «Нарисуй:» + слово) и кнопка; справа — палитра 12 цветов вертикальной сеткой 2×6 + 3 кисти в ряд (ширина колонки задаётся кистями); карточка палитры и приватность панели сохранены: при перевороте opacity 0.4 + disabled (a11y disabled), но видна
- **«Далее» вместо «Пропустить»:** синяя кнопка «Далее ➡️» (`nextBtn`, `accentBlue`) — позитивный шаг вперёд вместо красного «отказа»; a11y-метка «Следующее задание». Логика `handleSkip` не изменилась
- **Фикс blur при первом тапе:** причина — постоянный 3D-трансформ (perspective + rotateY) на сторонах карточки: веб-браузер создаёт compositing-слой и растеризует SVG-холст, линии выглядят размытыми. Теперь 3D-слой включается только на время анимации (`flipActive`): в покое стороны — плоские `View` без transform, SVG резкий. Плюс жёсткое рисование: PanResponder на capture-фазах (`onStartShouldSetPanResponderCapture` / `onMoveShouldSetPanResponderCapture`) + `onPanResponderTerminationRequest: () => false` — первый тап гарантированно начинает штрих и ничего его не перехватывает
- **«Дыхание» кнопки «Сдать» (дизайн):** когда рисунок готов (`canSubmit`), кнопка мягко пульсирует scale 1↔1.04 (Reanimated `withRepeat(withSequence(...))`, 1.4 c цикл); reduceMotion: пульс отключён, scale = 1
- **Таймеры на `useTimers`:** подключён штатный хук `schedule`/`clearAll` вместо ручных рефов; флип: 3D-слой снимается через 650 мс (анимация 600 мс)
- Сохранены: водяной знак-эмодзи на пустом холсте, карточка-«успех» (картинка 0.62×board + слово на золотой плашке + ✨/⭐ по углам), пружинка появления «Сдать», подсчёт 10% (сетка 10×10), награды `addStars`/`incrementBestScore('traceLetters')`, wink-видео (loop/play/pause), reduceMotion. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### 7. «Мемори» (`memory.tsx`) — режимы эмодзи/буквы, награды, эффекты, редизайн

- **Режим 🍉/🔤:** переключатель в правой панели (паттерн match3: активная кнопка цветная + disabled), выбор в `@alphabet_memory_mode`, загрузка при монтировании через `boardInitRef` (ровно один раз — защита от повторов в StrictMode). В режиме букв перевёрнутая буква озвучивается (`Speech`, ru-RU)
- **Разнообразие:** фиксированные 6 пар → `EMOJI_POOL` (48 эмодзи со словами и слогами — баннер со слогами теперь работает для любой пары) + `LETTER_POOL` (33 кириллические буквы, цвета из `LETTER_COLORS`); каждая раздача — 6 случайных через `pickRandomSet`; колода: удвоение + `shuffle`, логика сравнения по `pairId` не тронута
- **Награды:** победа +2 ⭐ (было +1) + конфетти (общий `components/study/Confetti`, `trigger`-счётчик) + пружинная модалка «🎉 Молодец! 🎉 — Все пары найдены за N ходов! — +2 ⭐ — Играть ещё»; бонус +1 ⭐ за каждые 3 верные пары подряд (счётчик `streakRef`, промах сбрасывает; всплывающий «+1 ⭐» у счётчика звёзд); добавлен рекорд `memoryMoves` (min ходов, `updateBestScore`) — в интерфейсе плашка «🏅 Рекорд», в трофеях уже была предусмотрена
- **Эффекты:** каскадное появление карточек (spring scale + fade, задержка `i*45 мс`, перезапуск по `roundId`), пульс совпадения (1→1.15→0.95) с «поселением» пары (scale 0.95, opacity 0.85, зелёная рамка), тряска ±5px при промахе (сброс `wrongIds` через 900 мс как раньше), `star`-звук через 200 мс после `correct`; всё гасится при `reduceMotion` (мгновенные значения, конфетти не запускается)
- **Стили:** рубашка карточки `accentBlue` с крупным «?» (была жёлтая), лицо — цвет пары (`PAIR_PALETTE` из 6 токенов для эмодзи), радиус = 20% размера карточки, gap 6→10 (было 3→5), счётчики «🎯 Ходы / 🏅 Рекорд / ⭐ Звёзды» крупнее, подсказка «Найди пары!» под шапкой (голос дублирует при старте), левая панель показывает набор текущего раунда
- **Haptics не дублируются:** `playSfx` в `sounds.ts` уже поднимает вибрацию по типу события (click→Light, correct/star/win→Success, wrong→Warning) — явные `useSafeHaptic` не добавлялись, чтобы не вибрировать дважды
- Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

---

## ✅ Что сделано за 2026-10-20

### Миграция теней на `boxShadow`/`textShadow` (кросс-экранно) + «АБВ» вместо 🔤

- **SIZES.shadow* → boxShadow:** `SIZES.shadowSm/Md/Lg/Xl` в `sharedStyles.ts` переведены с устаревших `shadowColor/Offset/Opacity/Radius + elevation` на новый формат `boxShadow: [{ offsetX, offsetY, blurRadius, color }]` (RN New Architecture + RN-web 0.21). Все потребители (`...SIZES.shadowX*` по всем экранам) работают без изменений. Цвета теней — новые токены `APP_THEME.shadowSmColor/MdColor/LgColor/XlColor` (правило «hex/rgba только в theme.ts»)
- **textShadow:** в RN-типах 0.86 шортката `textShadow` нет (только 4 раздельных пропса), а react-native-web 0.21 и рантайм принимают CSS-строку. Добавлена утилита **`textShadowStyle(x, y, blur, color)`** в `sharedStyles.ts`: на web — `{ textShadow: 'Xpx Ypx Blurpx color' }` (каст — шортката нет в типах), на нативе — раздельные пропсы. Заменены все 9 текстовых теней: `memory` (cardLetter, bonusToast), `BubbleView`, `DisplayCard`, `EffectsLayer`, `study`, `match3`, `syllables`, `missing-letter` (×2)
- **Особые случаи:** `LetterCell.letterButtonActive` (усиленная тень поверх shadowMd) → полный `boxShadow` с токеном `shadowGlowColor`; `build-word.syllableUsed` (гашение тени) → `boxShadow: 'none'`; `game.celebrationBanner` — анимировать `shadowOpacity` в Reanimated-worklet с boxShadow нельзя, тень перенесена в статический `boxShadow` со звёздным свечением (токен `sparkGlow`), «проявление» даёт общий opacity баннера
- **«Мемори» и «3 в ряд»: кнопка режима букв — текстовая «АБВ»** вместо эмодзи 🔤 (он рендерится картинкой «abc» в части веб-шрифтов, а на системах без эмодзи-шрифта сломался бы); цвет текста — по состоянию (белый на активной кнопке, textSecondary на неактивной)
- **Проверено в браузере:** тени карточек рендерятся (`rgba(0,0,0,0.15) 0px 3px 6px 0px`), кнопка «АБВ Буквы», консоль Мемори — **0 предупреждений shadow*/textShadow*** (остались только `props.pointerEvents deprecated` — отдельная кросс-экранная миграция на `style.pointerEvents`, и штатный web-fallback `useNativeDriver`); `tsc --noEmit` — 0 ошибок

### Новая игра «Змейка» 🐍 (`snake.tsx`)

- **Экран `src/app/snake.tsx`:** упрощённая змейка для 2–7 лет, которая собирает буквы загаданного слова по очереди (первая буква уже в «животе»); без game over, без стен (wrap-around), наезд на хвост — не смертелен. Подробное описание — раздел «Экраны», п. 13
- **Данные:** 22 слова 3–4 букв с картинками; require-пути сверены с `LETTER_VARIANTS` (СЛОН → `c1.jpg`, не `c2`; РАК/СЫР/МЯЧ/ЛИСА/УТКА убраны — для них в ассетах нет подходящих картинок)
- **Аддитивные правки без ломки существующего:**
  - `storage.ts` — новый ключ `snakeWords?: number` в типе `BestScores` (для `incrementBestScore('snakeWords', 1)`)
  - `index.tsx` — `snake` добавлен во все 4 карты: `GAMES`, `GAME_CATEGORIES` (категория «Играем» — **кнопка рендерится из gameIds, а не из GAMES**), `BEST_SCORE_KEY`, `GAME_HINTS`
  - `_layout.tsx` — `<Stack.Screen name="snake" />`
- **Архитектура (правила AGENTS соблюдены):** состояние для таймера/обработчиков — через ref (`snakeRef`, `letterPosRef`, `collectedRef`, `pendingDirRef`); побочные эффекты (Speech/playSfx/setTimeout) — **вне** updater-функции `setState`; таймеры — через `schedule` из `useTimers`; «отложенные» действия раунда защищены `roundToken` (смена слова во время карточки отменяет авто-переход)
- **Haptics — только через `playSfx`** (click → Light, correct/win → Success), без дублирующих вызовов
- **Буквы в змейке (2026-10-20, правка по запросу владельца):** первая буква слова отрисована на первом круге тела (цветной круг + глиф), съеденные буквы «падают» в следующий круг, змейка растёт на круг за каждую букву; длина змейки теперь динамическая (`snakeLength(collected, wordLen)` вместо фиксированных 3 сегментов), рост — в том же кадре, что и съедание (`collected + (ate ? 1 : 0)` в тике). Проверено на web-автоботе: `|Ю| → |Ю|Б| → |Ю|Б|К| → |Ю|Б|К|А`, `tsc` — 0 ошибок
- **Новые каналы управления (2026-10-20):**
  - **Тап по холсту** (телефон/пальцем и ЛКМ на десктопе): поворот к точке касания — через `PanResponder.onPanResponderRelease`, короткое нажатие (свайп >15px — прежнее поведение). Координаты: `nativeEvent.locationX/Y` (натив) c фолбэком на `offsetX/Y` (web, у DOM-событий нет `locationX`); тап прямо по голове — игнор; защита от `NaN`
  - **Зажатая ПКМ (web):** DOM-слушатели на холсте (`Platform.OS === 'web'`): `mousedown` button=2 — «зажали» + первый поворот к курсору, `mousemove` — направление от головы к курсору (гейт по смене направления, без спама), `mouseup`/`blur` на `window` — отпустили; `contextmenu` на холсте — `preventDefault` (ПКМ = управление, не меню браузера). PanResponder ПКМ не перехватывает (`button !== 2` + флаг `rmbHoldingRef`)
  - Рефы для направления — общий `dirHandlerRef`; проверено синтетическими DOM-событиями в браузере: контекстное меню блокируется, ПКМ-зажатие развернуло змейку вниз (с wrap через край), тап — влево
- **Проверка:** `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок
- **8 направлений (2026-10-20, вечерняя правка):** змейка движется не только по 4 сторонам, но и по диагоналям — направление определяется по вектору «от головы к точке тапа/курсора»:
  - `type Direction` расширен до 8 значений (`up-left`, `up-right`, `down-left`, `down-right`)
  - Новые модульные хелперы (рядом с `pickRandomWord`): `vectorToDirection(dx, dy, minDist)` — 8 секторов по 45° через `atan2`; `OPPOSITE_PAIRS: Record<Direction, Direction>` — запрет разворота на 180°, включая встречные диагонали; `dirToUnit(d)` — единичный вектор для глаз головы (диагонали — 0.707), exhaustive `switch` без `default`
  - Таймер движения: диагностика по осям X/Y отдельно — диагональ меняет обе координаты, wrap-around через `% GRID` работает по обеим осям сразу
  - Все каналы управления переведены на `vectorToDirection`: свайп (`hypot(dx,dy) > 15`), тап (порог `0.5·cellSize` — тап у головы игнорируется), ПКМ-курсор на web (порог `0.4·cellSize`); также `onMoveShouldSetPanResponder` переведён на `hypot` — захват жеста согласован с определением свайпа
  - D-pad — удалён (управление только касанием холста, холст стал крупнее); логика сбора букв, карточка победы, награды, `reduceMotion` не тронуты; `tsc --noEmit` — 0 ошибок
- **«Удержание» вместо «клика» + руление 360° (2026-10-20, вечерняя правка 2):**
  - PanResponder переработан: направление применяется в `onPanResponderGrant` (момент нажатия) и обновляется в `onPanResponderMove`, пока палец/кнопка удерживаются; `onPanResponderRelease` больше ничего не решает (работа «по клику» убрана). Тап «нажал-отпустил» сохранён (grant срабатывает сразу)
  - Общий `steer(evt)`: вектор «голова → точка касания» → `vectorToDirection`; `onMoveShouldSetPanResponder` — просто не-ПКМ (захват без порога свайпа)
  - Так как вектор цели пересчитывается от текущей головы на каждое событие удержания, змейка суммарно рулится в любую сторону (360°, дискретно по 8 секторам); разворот на 180° мгновенно по-прежнему запрещён (`OPPOSITE_PAIRS`)
  - `handleDirectionChange`: `resetHint` на любое касание; `playSfx('click')` — только при фактической смене направления (дедупликация), иначе непрерывное руление давало бы звук на каждый mousemove
  - **D-pad удалён** (крестовина ⬆️⬇️⬅️➡️, `dpadBtn`/`dpadBlockH`/styles `dpadWrap`/`dpadRow`/`dpadButton`) — освободившаяся высота отдана холсту (`availH = height − topBar − 6`), сетка крупнее
- **Этап 1 улучшений (2026-10-20, поздняя правка) — snake.tsx:**
  - **След за змейкой (2.1):** `TrailDot` — на месте ушедшего хвоста остаётся растворяющийся кружок (opacity 0.4→0, scale 1→0.5, 400 мс; максимум 9 — `TRAIL_MAX`); при съедании хвост стоит — кружок не ставится; при reduceMotion след не создаётся
  - **Плавный поворот глаз (2.2):** новый компонент `AnimatedEye` — вектор направления в sharedValues, глаза и зрачки «доезжают» через `useAnimatedStyle` (100 мс, `EYE_TURN_MS`); reduceMotion — мгновенно
  - **Glow целевой буквы (2.3):** внешний жёлтый слой `glowSpotStyle` (d×1.5 за кругом) — синхронно с пульсом через ту же sharedValue (`interpolate`), без второго таймера; reduceMotion — статичный (0.4)
  - **Конфетти + фанфары (2.5):** переиспользован общий `components/study/Confetti.tsx` по счётчику `confettiTrigger`; после `playSfx('win')` через 200 мс (`STAR_FANFARE_MS`) — `playSfx('star')` (звук уже был в `sounds.ts`)
  - **Плавная смена раунда (2.7):** `startRound` = fade-out старой змейки (250 мс) → `applyRound` (сброс + fade-in 300 мс) через `schedule` с защитой `roundToken`; reduceMotion — мгновенно
  - **Похвалы (3.4):** `PRAISE_PHRASES` — «Молодец! / Супер! / Ух ты! / Здорово! / Отлично!» со своими питчами, рандом без повтора подряд (`praiseIdxRef`); озвучка «Похвала + слово!»
  - Проверка: `tsc --noEmit` — 0 ошибок
- **Этап 2 — игровая механика (2026-10-20, поздняя правка) — snake.tsx:**
  - **Лужицы (1.1):** на каждый раунд 2 (3-букв. слова) / 3 (4-букв.) случайных препятствия 💧/🪨/🟤 (`obstacles` + зеркало `obRef`, бесплатная клетка — вне змейки и друг-друга); эмодзи на клетке с opacity 0.6, до смены раунда не исчезают. Голова ступила в клетку → следующий шаг делится через 1.5 (`slowNextRef` + `SLOW_FACTOR`). Спавн буквы (`spawnLetter`) теперь тоже работает через общий `randomFreeCell(taken, grid)` и не встаёт на лужицу. Таймер движения переведён с `setInterval` на **рекурсивный setTimeout** — пауза перед следующим шагом динамическая (скорость × лужа)
  - **Ускорение (1.4):** `currentSpeed = max(300, speedMs − (собрано−1)×20)` — с каждой буквой быстрее; в новом раунде сброс (collected=1)
  - **Кот-погоня (1.5):** только на 4-буквенных словах, выходит через 5 с (`CAT_SPAWN_DELAY_MS`), шагает к голове по доминирующей оси раз в 3 с (`CAT_STEP_MS`); догнал (общая клетка, проверка в шаге кота и в шаге змейки) → `'cat-caught'`: «Мяу! Догоню!», playSfx('wrong'), замер на 1 с (`CAT_FREEZE_MS`) → обратно `'playing'`. При reduceMotion кот статичен (не шагает)
  - **Соревнование (7.4):** механика написана, но выключена константой `CAT_COMPETITION_ENABLED = false` — включать после добавления «сложности» в родительский контроль (награды/побуквенная логика не тронуты котом: он не отбирает буквы, пока флаг false)
  - `GameState` расширен `'cat-caught'`; таймеры чистятся через cleanup эффекта; `tsc` — 0 ошибок
- **Этап 3 — контент и звуки (2026-10-20, финальная правка) — snake.tsx + theme.ts:**
  - **Слова (6.5):** `WORDS` расширен 22 → 34 (ЁЛКА, ЩУКА, МЫШКА, ЗЕБРА, ЖИРАФ, НОСКИ, ОЛЕНЬ, ПЕТУХ, КОРОВА, ЧАЙНИК, ОБЛАКО, ЭСКИМО). Все require-пути сверены с `LETTER_VARIANTS`; слова из задания без картинок в ассетах (СОК, ЛУК, РАК, СЫР, МЁД, КИТ, ДУБ, ЧАЙ, ЛЁД, КОЗА, ЛАМА…) — не добавлены сознательно
  - **Фон-силуэт (2.6):** полупрозрачная картинка слова по центру холста (0.6·board, opacity 0.08 / 0.05 при reduceMotion; `View pointerEvents="none"` поверх Image — `Image` не принимает pointerEvents)
  - **Картинка-подсказка в углу (4.2):** 0.15·board в правом нижнем углу, opacity 0.85, hairline-рамка
  - **«Пропустить слово» (6.1):** кнопка ⏭️ в шапке рядом с 🔄 — `handleSkip`: смена слова без наград, озвучка «Пропускаем слово»
  - **Индикатор скорости (6.4):** эмодзи в шапке — 🐢 (>420 мс) / 🐇 (380–420) / ⚡ (<380), живой от `currentSpeed`
  - **Пение букв (3.3):** озвучка съеденной буквы — pitch 1.4/rate 1.0 (было 1.2/0.9); первая целевая буква раунда теперь тоже пропевается после задания
  - **Буква-сюрприз 🎁 (7.2):** 15% при спавне (`SURPRISE_CHANCE`, зеркало `isSurpriseRef`); на поле выглядит как 🎁; при съедании «Подарок!» + пропев буквы + бонусный ⭐ (`SURPRISE_STARS` = 1) без AsyncStorage-ключей
  - **Ночной режим (7.3):** 20% раундов (`NIGHT_CHANCE`); холст `APP_THEME.nightBoardBg` (#1A1A2E), сетка `APP_THEME.nightGrid` (#2A2A4E), целевая буква светится `glowYellow` (хекс-токены добавлены в `theme.ts`, а не в экран)
  - **Музыка (3.1):** `MUSIC_FILE = null` + TODO (файла нет); `startMusic/stopMusic` через `expo-audio` (создание `createAudioPlayer`, `loop=true`) уже подключены в `useFocusEffect` — включатся сами, когда будет файл
  - **Шаги «шорк» (3.2):** счётчик `stepCounterRef` добавлен; звук не играть — в `sounds.ts` нет файла (TODO в коде: SOUND_FILES.step + играем каждый 3-й шаг)
  - Проверка: `tsc --noEmit` — 0 ошибок
- **Этап 3 — прогрессия, скины, сезоны (2026-10-20, поздняя правка) — snake.tsx + theme.ts:**
  - **Уровни слов (3.1):** `wordLevel: 1|2|3` — фильтр по длине (`LEVEL_MAX_LEN` = 3/4/без лимита), `pickRandomWord(exclude, maxLen, category)`; с 2026-10-22 слова живут в `data/snakeWords.ts`, категория — в `data/snakeCategories.ts`. Повышение: каждые 10 слов → уровень +1, +3 ⭐, модалка «Уровень N! Сложнее слова!»; на максимуме — прежняя модалка «10 слов!» +5 ⭐. Хранение — `@alphabet_snake_level`
  - **Скины (3.2):** `classic | rainbow | fire | ice`; с 2026-10-22 кнопка 🎨 из шапки убрана — скин выбирается в родительской зоне (`app/parent-zone.tsx`), сохранение — `@alphabet_snake_skin`. Цвета скинов — токены `theme.ts` (`rainbowColors`, `fireHead/Body/BodyAlt`, `iceHead/iceBody/iceBodyAlt`); цветные круги с буквами сохраняют `LETTER_COLORS` (радуга красит все круги)
  - **Сезонные темы (3.3):** магический кружок 🌈 (шанс 40 %, `MagicOrb` пульсирует); съел — случайная тема (`APP_THEME.seasons`: зима/осень/весна/лето/ночь) до конца раунда: фон холста, сетка, цвет головы/пустых кругов; озвучка «Зима!» и т.п. + искры. Сброс в `applyRound`. Приоритет цвета: сезон > ночь > обычный
  - `tsc` — 0 ошибок
- **Этап 4 — визуал и звук (2026-10-20, поздняя правка) — snake.tsx:**
  - **Фон (4.1):** `BackgroundFx` — 2 облака ☁️ (плывут вправо←влево, «пила», только на 3–4-буквенных словах) + бабочка 🦋 (летает по дуге у правого края); Reanimated `withRepeat`, при reduceMotion — статичные декорации
  - **Победа (4.2):** «танец» — слой змейки делает полный обороты (360° за 1 с, `snakeDanceStyle`, trigger = `confettiTrigger`); карточка вылетает снизу (`cardY`: translateY от 0.35·height к 0 + существующая пружина scale); reduceMotion — без оборота, карточка сразу
  - **Радужный след (4.3):** кружки следа — цвета по кругу из `APP_THEME.rainbowColors` (было все зелёные)
  - **Звуки (4.4):** graceful fallback без новых ключей — «чомп» → `playSfx('correct')` (TODO), «шипение» → не играем (TODO), фанфары — `win`+`star` (уже), фон-музыка — `MUSIC_FILE = null` (TODO уже стоит)
  - `tsc` — 0 ошибок
- **Этап 5 — взаимодействие и питомец (2026-10-20, финал) — snake.tsx:**
  - **Погладь змейку (5.1):** PaResponder.Release детектит короткий жест (<120 мс) в радиусе 0.55·cell от центра головы → `handlePet`: playSfx('click') (хаптика Light), «Шшш!» (1.3) — «шипит от радости», глаза закрываются на 300 мс (проп `blink` → узкая полоска в `AnimatedEye`), ×2 сердечка ❤️ вылетают вверх из головы (`HeartFly`, 700 мс). Палец на голове направление не меняет — конфликтов с рулением нет (порог cellSize·0.5)
  - **Помощник-ёжик (5.2):** 🦔 в нижнем-левом углу (+немного вне сетки, `pointerEvents: none`, `cellSize*1.05`); `helperPose`:
    - idle — мягкое покачивание;
    - **pointing** — после 5 с бездействия появляется стрелка ➡️, повёрнутая к букве;
    - **happy** — прыжки 1.3 с после каждого съедания;
    - **sad** — покачал головой, когда кот догнал; восстанавливается через `resetHint` после разморозки
  - Сбросы в `applyRound` (сердечки/ёжик), все таймеры чистятся эффекта; `tsc` — 0 ошибок
- **Инцидент (урок на будущее):** правка файла через шелл-скрипт (PowerShell `Get-Content`/`Set-Content`) перекодировала snake.tsx (UTF-8 перечитан как cp1251 → часть байтов безвозвратно потеряна). Файл восстановлен из снапшота OpenCode (`~/.local/share/opencode/snapshot/…`, git-объекты, последний чистый блоб). Правки в этом репо — только через edit/write-инструменты, не через шелл-операции с текстом.
- **Плавное движение (2026-10-20, финал): исправление «рывков» — snake.tsx:**
  - Причина 1 — `tweenMs` не совпадал с реальной задержкой шага (лужа: tween 450 при delay 675 → пауза 225 мс). Теперь `stepDelayRef` вычисляется в tick **ДО** `setSnake` (флаг лужи расходуется при чтении, об-вход ставит его на следующий шаг), в рендер идёт `tweenMs = stepDelayRef.current * 1.1` — overlap ~10 %: следующий tween отменяет текущий на ~91 % прогресса → непрерывное движение
  - Причина 2 — tween стартовал после paint: `useLayoutEffect` в `SnakeSegment` + явный `cancelAnimation(x/y)` перед `withTiming` (Easing.linear сохранён)
  - Причина 3 — `snakeEnter` (появление) масштабировал контейнер в такт тикам: scale убран, осталось только opacity; fade-out → applyRound без scale
  - Причина 4 (наибольшая) — `key = seg-${i}` заставляет **голову пересоздаваться каждый тик** (вставка в начало списка) и телепортировать в клетку. Лечится опциональным пропом `spawnFrom`: голова монтируется на позиции `snake[1]` (бывшая голова) и доезжает до нового места tween'ом; хвост — от `snake[i-1]`. Wrap/портал (>1.5·cell) — мгновенный телепорт, как раньше
  - requestAnimationFrame-цикл НЕ потребовался (простые фиксы сработали) — отложено как fallback
- **Итог этапов 1–5 (сводка чеклиста):** скорость 450/380; очередь направлений из 3; tween 70 % + точка шага; брызги луж; кот активнее (1.2 с, 50 % на коротких); прогресс слов N/10 + награда; портал 🌪️; подвижные лужицы; «буква прячется» (8 с); бонус-звезда ⭐; уровни слов (AsyncStorage); скины (AsyncStorage); сезонные темы через 🌈; фоновые элементы; анимация победы; радужный след; погладь змейку; ёжик-помощник. 2.4 (две буквы одновременно) — пропущена (конфликт с механикой «по очереди»).

### «Нарисуй и угадай» (`trace-letter.tsx`) — холст-прямоугольник, белый цвет, формочки и эмодзи

- **Холст расширен до границ со всеми элементами:** теперь не квадрат, а прямоугольник — `boardW` (весь остаток ширины между колонками, соотношение ≤2:1) × `boardH` (всё от шапки до низа, зазоры `TIGHT_GAP` 2–4px). Нормализация точек штриха разделена по осям: `nx = locationX / boardW`, `ny = locationY / boardH`, `strokePath(points, w, h)`; водяной знак — в центре прямоугольника; кисть считается от меньшей стороны (`boardBase`). Замеры: веб 1411×899 — было 560², стало **1122×674** (площадь ×2.4); телефон 800×360 — 292² → **467×292**
- **Оборот карточки — первая буква слова:** строка «С — Слон» вместо золотой плашки — буква `boardBase×0.22` в цвете `LETTER_COLORS[firstLetter]` (пружинное появление), тире, слово; озвучка сдачи «С, Слон!» (было «Молодец! Это Слон!»)
- **Белый цвет в палитре:** `{ color: APP_THEME.surface, label: 'Белый' }` — первый элемент `DRAW_PALETTE` (hex только в theme.ts); кружок белого с рамкой `hairline`, иначе сливается с карточкой. Цвет по умолчанию — первый НЕ белый (иначе невидимый штрих на белом холсте). Палитра 13 цветов — сетка 3 колонки (5 рядов), ширина правой колонки = `swatchSize×3 + gap×2`
- **Вкладки панели инструментов:** 🖌️ «Цвета и кисти» / ⭐ «Формочки» / 😀 «Эмодзи» — три кнопки-переключателя сверху карточки (a11y `selected`), контент под ними меняется. **Формочки — 8:** круг, квадрат, треугольник, звезда, сердце, овал, ромб, шестиугольник — **только обводка** (`ShapeGlyph`: Rect/Circle/Ellipse/Path; треугольник/ромб/шестиугольник — генератор `regularPolygonPath`, звезда и сердце — свои path). **Эмодзи-предметы — 12** (не смайлики): гриб 🍄, ёлка 🌲, дерево 🌳, дом 🏠, радуга 🌈, цветок 🌸, солнце ☀️, звезда ⭐, облако ☁️, яблоко 🍎, машинка 🚗, бабочка 🦋
- **Фикс «кривой» панели (карточка вылезала за экран и наезжала на холст):** причина — карточка без явной ширины разбухала от содержимого (горизонтальная лента цветов мерила ширину по контенту ~380px). Теперь `toolsCard` — `width: '100%'` колонки (внутренности больше не растягивают её); громоздкая лента заменена на компактную мини-палитру 3×2 из быстрых цветов (Красный/Оранжевый/Жёлтый/Зелёный/Голубой/Чёрный, `CORE_COLOR_LABELS`; полная палитра — во вкладке 🖌️, цвет общий)
- **Карточка инструментов — на всю высоту колонки:** `height: '100%'` (была по центру с пустотами сверху/снизу — «обрезана» по стрелкам на скриншоте); внутри: вкладки → разделитель → контент вкладки во `flex: 1` с `justifyContent: 'space-evenly'` — на любых экранах без обрезания. Ширина колонки учитывает поля карточки: `rightColW = swatchSize×3 + gap×2 + cardPadX×2 + 8`
- **Панель крупнее (Этап 1):** кружки палитры — адаптивные, целевые 30/36 (`swatchSize = max(18, min(r.s(30|36), расчёт по доступной высоте))`); превью формочек 28/34, эмодзи 24/30. Холст не сузился — он ограничен высотой и пропорцией, а не шириной колонки
- **Визуал Этап 1 (9 шт):** штампы появляются пружинкой (scale 0.3→1.15→1, reduceMotion — сразу) + тень-эллипс «под ногами» (не вращается и не масштабируется, токен `shadowSmColor`); панель редактирования — радиус 16, синяя полоска сверху (4px, углы 16), paddingTop 16, тень `shadowXlColor`, появление slide-down+fade (200мс); водяной знак — компонент `WatermarkHint` (обычный Text поверх SVG, пульс opacity 0.18↔0.22; SVG-текст удалён — импорт `SvgText` снесён); подсказка «Рисуй пальцем! ➡️» после 5 сек пустого холста (пульс + разовая озвучка; при рисовании исчезает); оборот: картинка с золотым свечением (`boxShadow` + `hexToRgba(accentGold, 0.5)`) и пружинкой (0.8→1.05→1, delay 300), звёздочки в углах медленно вращаются (4с/оборот, reduceMotion — стоят); вкладки — компонент `TabButton`: активная синееет плавно (`interpolateColor`, 200мс) с белой иконкой, неактивная белая с серой; активный кружок цвета — `SwatchButton`: scale 1.15 пружинкой + белая обводка + `shadowMd`; при достижении 10% — `playSfx('star')` + вибро Medium + белая вспышка на кнопке «Сдать» (по рефу `wasCanSubmit` — один раз)

### «Нарисуй и угадай» — больше цветов/форм/эмодзи, тонкая обводка, без выделения при drag

- **Палитра 13 → 19 цветов:** +Салатовый `#7ED321`, Тёмно-зелёный `#2E7D32`, Тёмно-синий `#1F4E9C`, Серый `#8E8E93`, Телесный `#FFDBAC` (для рисования людей и зверей), Кофейный `#5D4037`. Число колонок сетки — адаптивное: перебор 3/4/5 (`paletteLayout`) и берётся вариант с самым крупным кружком (на телефоне при 19 цветах 5 колонок крупнее, чем 3; на вебе остаются 3)
- **Формочки 8 → 12:** +Пятиугольник (`regularPolygonPath(size, 5)`), Крестик (`crossPath`), Трапеция (`trapezoidPath`), Полукруг (`semicirclePath` — дуга `A` + замыкание)
- **Обводка формочки — тонкая:** раньше равнялась толщине кисти (до 67px на вебе — под копирку с «толстой» кисти); теперь `shapeStrokeWidth(size) = clamp(size×0.035, 2, 8)` — обводка тонкая и растёт вместе с фигурой, от кисти не зависит (кисть влияет только на штрихи)
- **Без выделения при перетаскивании (веб):** drag эмодзи «синил» их как текст (браузерное выделение) — на корень экрана добавлен `NO_SELECT` (`userSelect: 'none'`, только web через `Platform.select`; на нативе стиль не применяется)
- **Эмодзи 12 → 22:** +Шарик 🎈, Подарок 🎁, Мяч ⚽, Ракета 🚀, Божья коровка 🐞, Заяц 🐰, Кот 🐱, Мишка 🐻, Лиса 🦊, Пингвин 🐧 (все — с русскими a11y-подписями; адаптивная пагинация раскладывает по страницам сама)
- Проверка: `tsc --noEmit` — 0 ошибок; обе копии (рабочая папка и worktree) синхронизированы
- **Адаптивная пагинация (задача A):** высота контента вкладки меряется `onLayout` (стейт `availableH`, до измерения — fallback «всё влезает»); кнопки формочек/эмодзи снова фиксированной высоты (`stampBtnH` 52/60) — она нужна для расчёта: `maxRows = floor(availableH / (stampBtnH + gap))`. Если все формы/эмодзи влезают (проверка без резерва) — «Ещё ▶️» НЕТ, всё видно сразу; иначе — резерв места под pager и страницы `max(4|6, maxRows×2)`. Итог: веб/планшет — всё сразу без «Ещё» (эмодзи 6 рядов × ~72px влезают в ~700px), телефон — пагинация, SE1 — формы влезают целиком. При resize/повороте страницы сбрасываются (`useEffect` по размеру страницы)
- **Цвет формочки — в панели на холсте (задача B):** блок «быстрые цвета» из вкладки «Формы» удалён (вместе с `shapeColors`/`CORE_COLOR_LABELS`) — там остались только формочки + пагинация. В панели под активной формочкой (kind !== 'emoji') — все 13 кружков DRAW_PALETTE (20×20, flexWrap): тап меняет цвет МГНОВЕННО, как ползунки; «✓ Готово» фиксирует цвет вместе с размером и наклоном; у эмодзи блока цвета нет. Цвет нового штампа = текущий `selectedColor` (первый не белый); после «✓» цвет не меняется (панель скрыта)
- **Толщина кисти — ползунок (Этап 1):** вместо 3 кнопок — `SizeSlider` с подписью «Толщина кисти» и превью-точкой текущего цвета, которая растёт вместе с толщиной. `brushIdx` → `brushScale` (0..1, по умолчанию 0.4); `BRUSH_FACTORS` → `BRUSH_MIN = 0.015` / `BRUSH_MAX = 0.1` — плавно, диапазон шире прежнего (3…67px на вебе); `brushWidthRef` синхронен — следующий штрих сразу новой толщины
- **Панель редактирования штампа на холсте (Этап 2):** новый штамп добавляется активным (`editing: true`, `rotation: 0`, размер 20% стороны холста) — под ним панель: ползунок «Размер» (8–50% стороны холста, кламп позиции в границы холста при изменении) + ползунок «Наклон: X°» (0–360°, штамп вращается в реальном времени) + кнопка «✓ Готово» (`applyStamp` — фиксирует). Панель НЕ вращается вместе со штампом (вращается только внутренний вид), не вылезает за холст (снизу не влезает — показывается над штампом), скрыта при флипе. Активный штамп — `zIndex: 100` поверх остальных; перетаскивание — только у активного. При добавлении нового — предыдущий автофиксируется; при «Сдать»/«Далее» — фиксируются все; при «Отменить» удалённого активного — панель закрывается. Ползунок размера штампов из палитры удалён (заодно: SizeSlider меряет дорожку на каждом движении — панель едет при изменении размера)
- **Пагинация палитр — адаптивная:** высота контента вкладки меряется `onLayout`; если все формы (12)/эмодзи (22) влезают — «Ещё ▶️» нет; иначе — страницы по `max(4|6, maxRows×2)` с резервом места под pager; при resize страницы сбрасываются
- **Интерактив Этап 2 (4 шт):** **ластик 🧽** — кнопка в левой колонке в ряду с wink-видео (оранжевая, когда активен): касание стирает штамп (приоритет верхним) или штрих (радиус захвата ≥2% холста — тонкие штрихи ловятся), синхронно чистит `historyRef` (по `seq` — теперь и у штрихов), удаляет из истории активный штамп → панель закрывается; выключается при смене вкладки/цвета/сдаче. **Недавние цвета** — до 5 последних (ряд над палитрой, 70% размера кружка); **удаление штампа drag-to-edge** — отпустил палец за пределами холста → штамп удалён (вибро Warning, из истории тоже); **палитра цветов** — в `ScrollView` (вертикальный, если ряды не помещаются — с адаптивными кружками обычно помещается)
- **Режимы Этап 3 (4 из 5):** **4 кисти** (ряд под толщиной): обычная ●, радуга 🌈 (каждый штрих — следующий цвет палитры без белого, `rainbowIndexRef`), неон ✨ (×1.2 толщины + `playSfx('star')` при штрихе), пастель ○ (цвет с alpha 0.6 через `hexToRgba`); **точки-подсказки 💡** — включаются кнопкой в левой колонке (активная — золотая): 8 бледных точек-эллипс (`DOT_GUIDES`) в SVG под штрихами, только на пустом холсте; **волшебная палочка 🪄** — тряска холста (translateY ±5px ×3, Reanimated; reduceMotion — только звук) + «Ух ты!» (pitch 1.5); **«Обведи букву» ✏️** — кнопка на обороте карточки → модалка `TraceModal`: бледная буква-шаблон + рисование поверх (штрихи нормализованы, SVG), «🧽 Сначала»/«✓ Готово», Android «назад» закрывает. **Зум холста пропущен** (по ТЗ можно): холст уже 100% доступного места — зум >1 вылезает за границы, <1 противоречит «холст максимальный». Кнопки инструментов стали рядом из 4: ↩️ 🗑️ 💡 🪄 (r.s(30|36)), leftColW 132/162, ластик — в ряду с wink
- **Штампы «дышат» в палитре (Этап 4):** превью формочек/эмодзи пульсируют scale 1↔1.06 (800мс) по очереди — каждый следующий с задержкой +150мс (волна по сетке, `index` в `StampSource`); reduceMotion — статичные кнопки
- **Правки по скринам:** тень-эллипс под штампами удалена (выглядела как серые полоски-артефакты); обрезы кружков палитры устранены — ScrollView с `maxHeight` заменён на точный расчёт от измеренной `onLayout` высоты (учтены второй разделитель и ряд «Недавние»); неон ✨ теперь реально светится — штрих рисуется двумя путями (полупрозрачное свечение ×2 + яркая сердцевина), режим сохраняется в `Stroke.mode`
- **Механика штампов:** тап по формочке/эмодзи — ставит в центр холста (со случайным сдвигом ±12%, чтобы дубли не липли друг на друга); **перетаскивание из палитры** — «призрак» (`ghost`, абсолютный слой над экраном, `pointerEvents: none`) летит за пальцем, бросок над холстом кладёт штамп в точку (`measureInWindow` холста), мимо — отмена. Штамп на холсте (`StampView`) тащится своим PanResponder'ом с клампом в границы — **только пока он активен (editing)**; зафиксированный — статичен
- **Конфликт жестов решён:** PanResponder холста в capture-фазе проверяет `hitStamp(locationX, locationY)` — тач на штампе не перехватывается (и в onStart, и в onMove capture), штамп сам становится responder'ом; `onPanResponderTerminationRequest: false` защищает его от кражи жеста
- **↩️/🗑️ — общая история:** `historyRef` (тип + seq) — «Отменить» убирает последний штрих ИЛИ штамп по порядку добавления; штампы участвуют в подсчёте 10% заполнения (по прямоугольнику bbox → клетки сетки 10×10); «Далее» и «Очистить» стирают всё вместе. Водяной знак скрывается, если есть штампы
- Сохранены: flip (в т.ч. фикс blur через `flipActive`), озвучки («Нарисуй слона», «С, Слон!»), награды, wink-видео, reduceMotion (штампы просто не перетаскиваются при flipped), буква с пружинкой на обороте. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

---

## ✅ Что сделано за 2026-10-21

### Змейка (`snake.tsx`) — Этап 1 «анти-джиттер»: плавное движение без setTimeout

- **Задача:** убрать дёрганье змейки. Диагноз по ТЗ: три причины — jitter `setTimeout` (±10–30 мс), старт tween через `useLayoutEffect` после React-рендера (±20–80 мс) и наложение `tweenMs = stepDelay × 1.1`
- **Тик — `useFrameCallback` вместо `setTimeout`:** аккумулятор `tickAccum` (shared value) копит `timeSincePreviousFrame` каждого кадра (первый кадр — 16 мс, фон — не глубже 50 мс); набрал `tickDurationSV` — тик. Логика шага вынесена в `tickFn` (`useCallback`, deps = старый dep-лист тик-эффекта) и вызывается из worklet через `runOnJS(tickFn)()` — свежая версия попадает в worklet автоматически (замыкание `frameTick` пересоздаётся вместе с `tickFn`)
- **Позиции — через shared values, минуя рендер:** `segmentTargets: SharedValue<Point[]>` — тик записывает новый массив прямо в UI-поток; каждый `SnakeSegment` слушает `targetsShared.value[index]` через `useAnimatedReaction` и запускает tween сразу в UI-потоке (±1 кадр). Это и есть фикс «рывков»: раньше старт tween зависел от цепочки tick → setState → render → useLayoutEffect
- **`tweenDuration = nextDelay` точно (без 1.1x):** наложение больше не нужно — tween стартует синхронно с тиком. Порядок записи в тике: `tweenDuration` → `tickDurationSV` → `segmentTargets` (реакция прочитает уже новую длительность)
- **`SnakeSegment` переделан:** пропсы `pos`/`tweenMs`/`spawnFrom` удалены — позиция живёт только в shared values; новые пропсы `index`/`targetsShared`/`durationShared` (+`cellSV`/`padSV` в shared — реакция пересчитывает позиции и при смене раскладки, не дожидаясь шага); инициализация сразу на целевой позиции (новый сегмент при росте появляется на месте, без «въезда» — `spawnFrom` упразднён). wrap/портал (>1.5·cell) и `reduceMotion` — мгновенный телепорт, как было
- **`React.memo` с кастомным компаратором** (index/cell/diameter/color/isHead/direction/letter/blink/reduceMotion): тик больше не перерисовывает сегменты — позиции обновляются только в аниматоре
- **Врата тика** — `tickEnabled` (`focused && playing && !showCard && !bonusModal`): при паузе/карточке/модалке тик не шагает; возобновление сбрасывает аккумулятор (`tickAccum = 0`). Сброс движка и в `applyRound` (`segmentTargets = INITIAL_SNAKE`, длительности = `speedMs`) — сегменты едут/телепортируются в стартовые клетки, как раньше
- **Не тронуто:** скорости (450/380, `SPEED_MIN_MS` 380), лужи/портал/кот/бонус/сезоны/скины/питомец, гладьба змейки, глаза, след, озвучки и награды. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Этап 2: экранный джойстик

- **Компонент `Joystick`** (в `snake.tsx`, рядом с дочерними компонентами холста): полупрозрачный круг (фон `APP_THEME.glassSoft` — токен, вместо rgba-литерала из ТЗ; обводка `accentBlue`), движущаяся «ручка» = круг 40 % радиуса, смещается за пальцем с клампом до края
- **Логика руления:** центр = точка первого касания («плавающее» руление в круге); вектор «центр → палец» → 8-направление через общий `vectorToDirection` (мёртвая зона 30 % радиуса — тап в центре без команды; порог сектора 40 % — крупнее, чем у холста/мыши, палец грубее). `release`/`terminate` → `onChange(null)` — **змейка не останавливается**, продолжает ехать с текущим направлением (это детская игра без game over)
- **Свежие колбэки через реф (правило AGENTS):** `onChangeRef` refreshed каждый рендер; `PanResponder` мемоизирован по `[disabled, handleMove]` — замыкания не зависят от identity пропа
- **Размещение — правый нижний угол ЭКРАНА** (в левом живёт ёжик-помощник; по ТЗ был левый — согласовано с владельцем). `pointerEvents="box-none"` на контейнере, `zIndex 50` — тапы мимо круга проходят к холсту; в дереве джойстик раньше карточки победы/модалок — они всегда выше
- **Ворота касания:** при `disabled` (`!focused || gameState !== 'playing' || showCard`) захват возвращается `false` — жест уходит к холсту; при `reduceMotion` ручка не рендерится («только внешний круг» по чек-листу)
- Проверка: `tsc --noEmit` — 0 ошибок

### Змейка (`snake.tsx`) — Этап «погодные эффекты»: сезоны/ночь → 6 погод по образцу bubbles

- **Новые файлы (архитектура — копия bubbles):**
  - `src/data/snakeWeather.ts` — тип `SnakeWeather` (key/emoji/introLabel/speedMultiplier/boardBg/gridColor) + `SNAKE_WEATHERS` (6 погод: ☀️ sunny / 🌧️ rain / ❄️ snow / 🌫️ fog / 🍂 autumn / 🌙 night) + `pickSnakeWeather(exclude)` — случайная, никогда не повторяет текущую подряд
  - `src/components/snake/weatherField.ts` — чистые спецификации частиц, seed-PRNG mulberry32 (как bubbles/weatherField): 20 капель 💧 (1.2–2 с), 20 снежинок ❄️ (3–5 с, качание ±0.3·размер), 12 листьев 🍂 (2.5–4 с, спин ±180–360°), 25 звёзд ⭐ (мигание 0.2↔1), 3 полосы тумана (8–12 с); «Уменьшить движение» — плотность ×0.55
  - `src/components/snake/WeatherLayer.tsx` — memo-слой на Reanimated без единого таймера: каждая частица — пила `withRepeat(0→1)` с фазовым сдвигом; `FallGlyph` (капля/снежинка/лист: путь + качание sin + вращение), `TwinkleStar` (мигание по cos — непрерывно на стыке), `FogBand` (плывёт по горизонтали, fade по краям цикла), `SunRays` (3 диагональные полосы rgba-токен, рассогласованные пульсы 1.8/2.4/2 с), интро-эмодзи (центр, 0.3·board, пружинка 0.3→1.2→0 из `weatherIntro`). Root opacity = `weatherFade`
- **Токены в `theme.ts`** (hex только здесь): `snakeGridSand`, `weatherRainBoard/Grid`, `weatherSnowBoard/Grid`, `weatherFogBoard/Grid`, `weatherAutumnBoard`, `weatherFogBand` (rgba 0.4), `weatherSunRay`. Сезонные токены `seasons`/`SeasonTheme` в `theme.ts` остались (сознательно не удалены, чтобы не задеть параллельные сессии — теперь их использует только snake)
- **Движок смены (как в bubbles):** `animateWeather(w|null)` — голос называет погоду (`introLabel`) → частицы гаснут 500/600 мс → crossfade-заливка 400 мс (state `crossfadeColor`, default `surface`) → `setWeather` + фон 550 мс обратно → частицы проявляются 700 мс + интро-эмодзи (spring + 700 задержка + fade 400); `weatherSeqRef` против гонок. `resetWeather()` — мгновенный сброс: зову в `useFocusEffect` cleanup (вышли с экрана — слой не крутится в фоне)
- **Триггер:** 🌈 как раньше (шанс 40 %, спавн через 3 с) — теперь `pickSnakeWeather` + `animateWeather(w)`; озвучка «какая погода» переехала внутрь animateWeather — старый Speech-блок тика убран
- **Скорость:** погода множит ЗАДЕРЖКУ тика на `1/speedMultiplier` (снег 0.8 → шаг ×1.25, туман 0.9 → ×1.11) — только МЕДЛЕННЕЕ, никогда не быстрее; далее умножаются лужа ×1.5 и буст кубика 0.7. Тик читает погоду через `weatherRef` (в deps не вносится — ref)
- **Рендер:** `boardBg`/`gridColor` — от `weather`; ночная подсветка буквы (`glowYellow`) сохранена через `weather?.key === 'night'`; в холсте — WeatherLayer (после мини-картинки, под кубиками zIndex 60) + crossfade-заливка последним ребёнком холста
- Удалено: `season`/`setSeason`/`nightMode`/`setNightMode`/`NIGHT_CHANCE`/`seasonData` и все ветки в `letterColor`/`boardBg`/`gridColor`/`colorForSegment`; в `applyRound` — `animateWeather(null)` (погода живёт один раунд, как сезон раньше)
- Не тронуто: анти-джиттер (тикалки/сегменты — только множитель delay в tickFn), кубики/джойстик/порталы/лужи/кот/ёжик/скины/след/гладьба, карточка и награды. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — событийные кубики 🎁 (сначала 3 вида, расширены до 6)

- **Механика:** шанс 25 % на раунд; кубик появляется через 3 с (когда уже встали лужицы/портал/бонус/кот — спавн не на них), живёт 8 с или до порога тапов своего вида (за каждый `playSfx('click')`, зажигается точка). На финальном тапе — взрыв ✨ (`playSfx('win')`, хаптика Success внутри, `reduceMotion` — без искр), озвучка и награда
- **6 видов (`CUBE_TAPS_BY_KIND` + `CUBE_VIEW`, всё токенами `theme.ts`):**
  - `stars` ⭐/accentGold, 5 тапов — +3 ⭐, «Три звезды!»
  - `speed` ⚡/accentAmber, 5 тапов — тик ×0.7 на 5 с, «Быстрее!» (см. ниже про множитель)
  - `multiplier` ✨/accentPink, 5 тапов — следующие 3 буквы дают +2 ⭐ каждая, «Двойные звёзды!»
  - `grow` 🎈/accentBlue, 5 тапов — змейка временно +2 круга на 5 с, «Расту!»
  - `target` 🎯/accentGreen, 3 тапа — +2 ⭐ за следующую съеденную букву, «Двойные очки!»
  - `skin` 🎨/accentPurple, 2 тапа — случайный скин (не текущий) на раунд, «Новый цвет!»
- **Перехват тапа (главное):** в `onStartShouldSetPanResponder` — сначала `hitCube(locationX/Y)` (радиус 0.7·cell, веб-координаты через locationX/offsetX как в steer): тап по кубику **захватывает жест, но не ведёт змейку** — `cubeTapFlagRef` блокирует рулёжку в `grant`/`move` и гладьбу в `release` (флаг сбрасывается там же). Кубик сам `pointerEvents="none"` — тап мимо кубика работает как раньше; ПКМ кубики не тапает
- **Зеркала по правилу AGENTS:** `eventCubesRef` (синхрон-эффект + ручная запись в `handleCubeTap` — мгновенная консистентность тапов), `speedBoostRef`+токен, `multiplierLeftRef`, `growLeftRef`+токен, `scoreMultiplierLeftRef`, `savedSkinRef`; спавн/авто-удаление — через `schedule` с проверкой `roundToken` (смена раунда отменяет и спавн, и авто-удаление)
- **Как устроены временные эффекты (`speed`/`grow`):** тик каждый шаг перезаписывает длительность шага → напрямую в `tickDurationSV` писать нельзя (сбилось бы следующим тиком). Поэтому итоговая задержка считается в tickFn: `база × лужа(×1.5) × погода(×1/speedMultiplier) × speedBoost(×0.7)`, а рост — через `targetLen = baseLen + 2`. Повторы чистятся токенами: повторный активируемый кубик не отменяет эффект предыдущего
- **Рост (`grow`) — безопасен для букв:** `targetLen` cap `min(targetLen, prev+1)` (по кругу за шаг, без фантомов); трим всегда режет только пустые хвостовые круги — индексы букв 1..collected трим не задевает
- **`skin`-кубик не трогает выбор владельца:** `savedSkinRef` — эталон (синхрон при загрузке фокуса и при цикле кнопки 🎨 вместе с `saveSnakeSkin`); `applyRound` откатывает скин к эталону; в AsyncStorage кубик не пишет
- **`applyRound` сбрасывает все кубик-эффекты**: буст, множитель, рост, мишень, скин — к эталону; сам кубик не переживает смену раунда
- **Рендер:** квадратик 0.9·cell (радиус `cellSize*0.2`, тень `SIZES.shadowMd`) с эмодзи по виду (0.55·cell); точки прогресса (5 шт, «выключенная» — `textSoft`: ночью холст тёмный, hairline невидим); zIndex 60 — над остальными; кубик не спавнится в нижнем ряду — точки не обрезаются рамкой холста
- Прогрессия скорости 1.4 (−20 мс за букву, пол 380) не изменена — бусты только наградные и короткоживущие. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Этап «геймплей»: магнит 🧲, стрелки края, паутина 🕸️, серия 🔥

- **Магнит 🧲 (упрощённый по ТЗ):** шанс 20 % на 4+ буквенных словах, спавн через 2 с; эмодзи 🧲 на фиолетовом квадратике (`accentPurple`, `shadowSm`). Голова наехала → 3 заряда `magnetStickyRef`, «Магнит!» (pitch 1.4) + вспышка ✨; **текущая буква сразу телепортируется** рядом, и следующие 2 спавна тоже — `spawnLetter` при наличии зарядов зовёт `randomFreeCellNear(голова, radius 2)` (чебышев, смещения с wrap — как ход змейки; 100 попыток, иначе обычная случайная клетка). Заряд тратится на каждый спавн буквы (включая respawn от «пряток»)
- **Стрелка края:** буква в крайнем столбце (`x===0` / `x===GRID-1`) → пульсирующая ➡️ у соответствующего края (справа — поворот 180°) на высоте строки буквы — ребёнок видит: «можно заехать за край, выйдешь с другой стороны». `reduceMotion` — статичная. Компонент `EdgeLetterArrow` (пульс 0.45↔1, цикл 1.4 с)
- **Паутина 🕸️:** `ObstacleType` расширен на `sticky`; каждое пятое препятствие (20 %, `OBSTACLE_STICKY_CHANCE`) — паутина вместо лужицы; паутина НЕ двигается (`moving: false`; из общего списка типов исключена, чтобы не двигалась с лужами). Наезд → НЕ замедление, а **заморозка 1 с** (`freezeSticky`, «Ой! Застрял!» (1.2), `gameState=cat-caught` — общий стейт-гейт движения, затем резюм + `resetHint()`); брызги паутины 💨
- **Серия 🔥:** буквы подряд без луж/паутины/кота (`streakRef` + стейт `streak`). В шапке бейдж «🔥 ×N», начиная с 2. Награды: **×5 → +3 ⭐ («Отлично! Серия!»)**, **×10 → +5 ⭐ + конфетти + «танец» змейки («Невероятно!»)** — после ×10 серия обнуляется (новый виток). Серию рвут: любое препятствие (`breakStreak()` в tickFn общий пункт до ветки паутины/лужи) и кот (`freezeFromCat`)
- **Занятость клеток:** магнит добавлен во все `taken`-списки спавнов (бонус, 🌈, кубик, порталы, кот, буква) и в набор подвижных лужиц; сам спавн магнита идёт после кода кота (там уже объявлен `token`)

- Не тронуто: погоды/кубики/джойстик/анти-джиттер (в тике только новые ветки), тайминги и озвучки старых механик. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Этап «звуки»: погодный фон, бренды кубиков, шипение

- **`WEATHER_SOUND_FILES: Record<SnakeWeatherKey, number | null>`** — все 6 погод пока `null` (файлов нет) с TODO-подсказками (`weather_rain/snow/autumn/night.mp3`); код полностью готов: когда файлы появятся — фон заиграет сам, без правки экрана
- **`startWeatherSound(key)` / `stopWeatherSound()`:** плеер на каждую погоду (`weatherPlayersRef`, `Partial<Record<SnakeWeatherKey, AudioPlayer>>` — `createAudioPlayer` из expo-audio, как у фоновой мелодии); запуск = пауза предыдущей + `loop = true` + play; graceful try/catch (фон не критичен). Проводка: `animateWeather(w)` — старт внутри seq-guard блока, когда частицы проявляются; `animateWeather(null)`/`resetWeather()` — стоп (уход с экрана тоже)
- **Звук срабатывания кубика — по виду (`CUBE_SFX`):** stars/speed/multiplier/target → `win`, grow → `star` (рост звучит звездой), skin → `click` (косметика без фанфар). Каждый промежуточный тап по-прежнему `click`; хаптика остаётся внутри playSfx — Haptics не дублируется
- **«Шипение» при старте раунда:** в `applyRound` и в эффекте монтирования перед заданием — `playSfx('click')` (ТЗ: `playSfx('hiss')`, но в `sounds.ts` `SoundName` — строгий union без 'hiss'; честная очередь: добавить 'hiss' в `SoundName` + `SOUND_FILES`, когда будет mp3 — TODO в коде и здесь)
- Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Этап «визуал»: погода на карточке, бейдж в шапке, цвет «Живот:»

- **Карточка победы:** в правом верхнем углу мини-эмодзи текущей погоды (`r.s(28)`, opacity 0.6) — абсолют внутри `styles.card`; если погоды нет — не рендерится
- **Бейдж в шапке:** `WeatherBadge` (ре-аниматед fade 0→1 за 400 мс при появлении) после бейджа серии 🔥; исчезает вместе со стейтом (бейдж размонтируется — честно: это проявление, а не полноценный cross-fade на выходе; a11y label «Погода: …»)
- **«Живот:» подстраивается под погоду — `BELLY_WEATHER_COLORS`:** дождь → `accentBlue`, снег → `accentCyan`, ночь → `accentGold`, осень → `accentOrange`, остальное (солнце/туман/нет погоды) → `textSecondary` как раньше. Карта — `Partial<Record<SnakeWeatherKey, string>>`, только токены theme.ts
- Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Этап «уровни погоды»: прогрессия по wordLevel

- **`WEATHERS_BY_LEVEL: Record<WordLevel, SnakeWeatherKey[]>`** — уровень 1: ☀️ sunny + 🌧️ rain; уровень 2: + ❄️ snow + 🌫️ fog; уровень 3: все 6 (+ 🍂 autumn + 🌙 night). Сложные погоды (метель-замедлитель, тёмная ночь) открываются позже — под возраст 2–4 лет проще
- **`WEATHER_CHANCE_BY_LEVEL`** — шанс появления 🌈 (и значит погоды) на раунд: 20 % / 35 % / 50 % (было фиксировано 40 %) — заменило `MAGIC_CHANCE`; читается из `wordLevelRef` при applyRound (в т.ч. уровень, поднятый бонус-модалкой в этом же раунде)
- **Первый раунд — без погоды:** гейт `sessionCountRef.current > 0` в спавне 🌈 (зеркало `sessionCountRef` синхронится в единственном месте инкремента — `handleWordComplete`); shuffle/skip без собранных слов погоду тоже не дают — ребёнок сперва осваивает игру
- **Выбор погоды — по уровню:** `pickSnakeWeather(exclude, WEATHERS_BY_LEVEL[wordLevelRef.current])` — функция в `data/snakeWeather.ts` получила опциональный фильтр `allowedKeys`; текущая погода никогда не повторяется подряд
- Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Этап «зелёный блок»: панель управления справа от холста

- **Разбор скриншота:** «синие стрелки» — это пользовательские стрелки-аннотации на кнопках 🔄 «Перемешать» и ⏭️ «Пропустить» в шапке (зелёная стрелка — 🎨 скин); «зелёный блок» — маркер пользователя на ПУСТОЙ области справа от холста (широкие веб-окна: холст ограничен высотой, по бокам остаются поля). Готового зелёного блока в коде не было — панель создана
- **Панель `styles.controlPanel`:** absolute right внутри `boardArea` (вертикально по центру), фон `accentGreen`, радиус `r.s(20)`, `shadowMd`; внутри колонкой: джойстик (`r.s(110|128)` — размер сохранён) + игровые кнопки 🔄/⏭️/🎨 (те же круги 30/34 + hitSlop 8)
- **Условная раскладка `hasSideRoom`:** панель показывается, только если зазор справа от холста ≥ панель + 8 ( `(r.width − boardSize)/2` ). На узких телефонах панель не помещается — всё по-старому: кнопки в шапке, джойстик плавает в правом нижнем углу (условный рендер обоих мест); кнопки вынесены в `renderGameButtons()` — один источник для обоих размещений
- **Индикатор скорости 🐢/🐇/⚡ и счётчики остались в шапке** (это информация, а не управление)
- Не тронуто: PanResponder холста (руление удержанием/ПКМ работает как раньше — панель не перекрывает холст), анти-джиттер, погоды, кубики на холсте. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Этап «зона событий»: кубик 🎁 в зелёной панели, 6 событий

- **SNAKE_EVENTS (6 видов):** ❄️ winter (8 с — скин «Лёд» + голубая заливка холста 0.15), ⚡ lightning (5 с — `playSfx('wrong')`, белая вспышка 300 мс, ВСЕ лужи/паутины телепортируются на свободные клетки, тик ×0.8), 🎉 disco (6 с — скин «Радуга» + перелив фона радугой по 300 мс + «win» в ритме ×5 через schedule), 🐛 colorChange (до конца раунда — случайный скин ≠ текущий), ✨ magnet (следующие 3 буквы у головы — существующий механизм `magnetStickyRef`), 🌟 starRain (10 с — 5 ⭐ на поле, каждая собранная = +1 ⭐, несобранные исчезают)
- **Жизненный цикл:** спавн-эффект — раз в 15–20 с, только когда играем, панельесть (`hasSideRoom`) и НЕТ кубика/активного события; кубик живёт 8 с (schedule; пойманный roundToken-гейт — без спавна при смене раунда); тап → случайное событие ≠ текущее, императивно Speech + `applyEventEffect` + авто-окончание по `durationMs` с guard-ом по ключу (`resetEventEffect` откатывает буст/скин/звёзды); `applyRound` обнуляет всё событийное
- **Зона в панели (слева сверху):** кубик 🎁 (accentOrange, radius 14, pulse 0.97↔1.06 — `EventCubePulse`, reduceMotion — статичен) / пустой слот `glassFaint` (токен theme.ts) с эмодзи активного события; под джойстиком — бейдж активного события (эмодзи + label белым по зелёному)
- **Оверлеи холста:** winter-заливка `iceHead` 0.15, disco-перелив `rainbowColors` по `discoColorIdx` (interval 300 мс, reduceMotion — без перелива), молнии-вспышка `surface` 0.9 на 300 мс (reduceMotion — без вспышки, но с звуком/телепортом)
- starRain-звёзды рендерятся как `StarBonus` (пульс), лежат в зеркале `starRainRef`+стейте; их клетки добавлены в `taken` спавна буквы и подвижных лужиц; сбор — в tickFn (+1 ⭐, `playSfx('star')`, искры). Конфликт бустов (молния ×0.8 против кубика ×0.7) — редкий edge, в пользу последнего сработавшего
- Эти события живут ТОЛЬКО в панели (на узких экранах зоны нет) и НЕ заменяют кубики stars/speed/multiplier на холсте — те работают как раньше. Хаптику не дублируем — Success уже в playSfx('win'). Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Этап «без танца»: победа = спокойная остановка

- **Удалено:** shared value `danceRot`, `snakeDanceStyle` (rotate-оборот полотна), useEffect танца (`withTiming(360)` при `confettiTrigger`) и его применение в JSX слоя змейки — теперь слой несёт только `snakeEnterStyle` (fade-in раунда)
- **Остановка при победе:** уже существующий механизм — `handleWordComplete` ставит `gameState='transitioning'` → врата тика `tickEnabled=false` → `useFrameCallback` замолкает → `segmentTargets` больше не обновляется → змейка замирает на последней позиции, не закручиваясь; tween последнего шага доигрывает до конца
- **Осталось как было:** карточка победы (вылет снизу + пружина), конфетти (`Confetti`, включая вызов на серии ×10), фанфары/озвучка, награды
- Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Правка быстрые: без «Шшш», короткая озвучка, кнопки колонкой, события чаще

- **Без шипения:** из `handlePet` удалены `Speech.stop()` и `Speech.speak('Шшш!')` — гладьба звучит только `playSfx('click')` + сердечки/моргание
- **«Найди букву» только на первом входе:** `isFirstRoundRef` — в `applyRound` озвучка `Собери слово X` (без «Найди букву Y») с первого же смененного раунда, флаг сбрасывается после первой озвучки; эффект монтирования (самый первый вход) говорит полную фразу как раньше; при смене буквы (`handleEat`) и так звучит просто буква
- **Кнопки 🔄/⏭️/🎨:** в шапке их больше НЕТ (там остались ✅/🏅/⭐/🔥/погода и 🐢-индикатор). Широкие экраны — они уже в зелёной панели; узкие — **floating-колонка справа под шапкой** (top `topBarH+30`, right 6, кнопки **44px** круглые, surface + `shadowMd` — как на скриншоте). `renderGameButtons(btnSize)` — параметризованный размер (панель 30/34, колонка 44). Джойстик на узких сдвинут левее на 56px — колонка и джойстик соседствуют без наложения даже на SE1 (320px высоты)
- **События чаще:** панельный кубик — раз в **8–12 с** (было 15–20); холстовые кубики — шанс **40 %** (было 25 %). Частота: `EVENT_SPAWN_MIN_MS/JITTER`, `CUBE_CHANCE`
- Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Правка «молния ⚡»: кубик ускорения ×2 в правом блоке

- **Спавн:** отдельный useEffect — раз в **12–18 с**, кубик живёт **6 с** (если не тапнули — исчезает); раунд-гейт через `roundToken`, spawn через `schedule` (авто-очистка при уходе). Независим от панельных событий и `hasSideRoom`
- **Тап `handleLightningTap`:** `playSfx('win')` (Success-хаптика внутри — Haptics не дублируем), «Молния! Быстрее!» (1.5), белая вспышка 200 мс (reduceMotion — без вспышки), **`speedBoostRef = 0.5`** (nextDelay = base × 0.5 = скорость ×2; не ниже 0.4 по ТЗ) на **5 с** — через общий `speedBoostTokenRef`: не затирает/не затирается параллельным бустом speed-кубика, сброс по совпадению токена
- **Рендер — под кнопками в правом блоке (как красный бокс на скриншоте):** широкие экраны — в зелёной панели (eventZoneSize, ⚡ 28/34); узкие — в floating-колонке под кнопками (52px, ⚡ 28); `accentAmber`, radius 16, `shadowLg`, пульс `EventCubePulse`, a11y «Кубик молнии…»
- **Индикация буста:** стейт `speedBoostActive` проставляют все три бустовых источника (молния-кубик, speed-кубик, панельное событие «Молния») и сбрасывают при завершении/applyRound; в шапке рядом с 🐢/🐇/⚡ появляется **«⚡ ×2»** (accentAmber, bold)
- Ничего не тронуто: базовые скорости 450/380, тик (boost уже множителем в nextDelay), анти-джиттер. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Этап «стены»: 4 формы, отскок 180°, живёт 15 с

- **Типы:** `WallShape = 'line' | 'l-shape' | 'square' | 'zigzag'`, `Wall = { id, cells: Point[] }` (2–3 клетки); `createWall(gridMax, taken)` — модульный генератор: свободный старт (`randomFreeCell`), прирост с wrap по обеим осям, без дублей и без занятых клеток; валидна только если набралось ≥ 2 клеток (иначе стена не появляется)
- **Спавн в `applyRound`:** шанс **40 % на раунд**, через **4 с** (после всех других спавнов — стены не занимают лужи/кот/бонус/🌈/кубики/магнит/звёзды/букву); в `taken` добавляются клетки вокруг головы радиус 2 (улучшение 4 — не рожать вплотную); живёт **15 с** и растворяется сам (roundToken-гейт); появление — лёгкий `playSfx('click')` (Light-хаптика внутри)
- **Коллизия в tickFn — сразу после вычисления `newHead`, ДО портала/бонуса/буквы:** голова в клетку стены НЕ проходит — направление разворачивается на 180° (`OPPOSITE_PAIRS[directionRef]` + `setDirection` для глаз), `playSfx('wrong')` (Warning-хаптика внутри, не дублируем), `return` — шаг отменён (`segmentTargets`/tween не тронуты, анти-джиттер цел), следующий тик идёт в обратную сторону. Смерти нет — принцип поля «без game over» сохранён
- **Занятость:** стены добавлены в `taken` спавна буквы, молния-событие телепорт луж и movements занятость подвижных лужиц (не ходят по стенам); спавны бонуса/🌈/кубика/магнита/кота/порталов происходят ДО стен по времени и учтены через refs обратным образом (стены не встанут на них)
- **Рендер:** каждая клетка — рамка `textDark` 3px, радиус 0.15·cell, заливка `hairline` (токен с тем же значением 0.08, что в ТЗ) — под слоем змейки, над фоном; змейка не заходит в стену, рамка читается и в ночной теме
- **Индикатор 🧱 в шапке** (улучшение 7) — рядом с 🐢/⚡×2: стена на поле
- Отклонения/пропуски: паутинные/огненные стены (улучшение 8) и пульсация последних 3 с (улучшение 6) не делались — по минимальному скоупу; скажу при желании — добавлю. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Правка «кнопки вниз»: панель body/низ

- **Скриншот:** красный бокс = кнопки по центру зелёной панели; синий бокс = низ панели. Правка: кнопки (🔄/⏭️/🎨, крупно **44px**) и кубик-молния прижаты к НИЖНЕМУ краю панели
- **Структура:** панель разделена на `controlPanelBody` (flex:1, по центру: зона событий, джойстик, бейдж события) и `controlPanelBottom` (кнопки + молния); `controlPanel` → justifyContent 'flex-start'. Кнопки в панели теперь 44px (больше не 30/34) — как на скриншоте
- **Узкие экраны:** floating-колонка справа переверстана — `top + bottom` с `justifyContent: 'flex-end'`: кнопки и молния у НИЖНЕГО края (джойстик сдвинут левее ещё с прошлой правки, наложения нет даже на SE1)
- В шапке по-прежнему только счётчики + 🐢/⚡×2 + 🧱 (кнопок там нет с прошлой правки)
- Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Змейка (`snake.tsx`) — Правка «360°»: пиксельное движение под непрерывным углом

- **Новая физика:** змейка живёт в **пикселях** (`PixelPoint`, 0..boardSize), угол — непрерывный (радианы, `angleRef` + общий shared `headAngleShared` для глаз); один тик = шаг `cellSize` под `angle` (визуальная скорость прежняя: клетка за 450/380 мс — скорости не менялись). Сетка осталась только для ОБЪЕКТОВ (буква, лужи, стены, кот, портал, кубики, звёзды)
- **Управление 360°:** управление (джойстик, удержание на холсте, ПКМ на web) передаёт `atan2(dy, dx)` напрямую — `vectorToAngle` без 8 секторов; `handleAngleChange` гейтится на «Уменьшить движение»-этап? нет: gate прежний (playing/!showCard), **запрет разворота >135°** (normalizeAngle diff), «click» только на поворотах >~7° (иначе непрерывное руление спамило бы вибро). Дирек-стейт устранён: направление живёт в ref + shared (глаза на worklet-е без ре-рендеров)
- **Rope-follow:** каждый сегмент тянется к предыдущему по дельте через `wrapDelta` (shortest-way через край); при съедании hвост дублируется (rope сам растянет). Длина — snakeLength + grow, cap prev+1 (как было); при съедании длина = collectedNow — preserved
- **Коллизии — дистанции:** буква/бонус/🌈/звёзды/магнит/кота/стены/лужи/паутина/портал — «голова к центру клетки < 0.7·cell» (`cellCenter`/`near`); портал — телепорт в центр выходной клетки; стены — «отскок»: угол ×(−PI) (голова не заезжает внутрь), tween/segmentTargets не тронуты (анти-джиттер цел)
- **Анти-джиттер сохранён по принципу:** tick по нажатию пишет `segmentTargets` (пиксели) → `useAnimatedReaction` в сегменте запускает `withTiming` в UI-потоке; cell/pad-умножения убраны (цели уже пиксельные)
- **Объекты на клетках:** spawnLetter принимает снапшот в КЛЕТКАХ (`snakeCells()` — переводит пиксели в клетки-объекты) — все вызовов обновлены (примтив это и в tickFn/handleEat/events/cat/applyRound/mountain); occupied-набор подвижных лужиц и стены — по те же механизские клетки (в окрестность голова-радиус 2 в пикселях)
- **Учитывания (мелочи):** головка-глаза (AnimatedEye) — cos/sin по headAngle; «луч направления» — кружок перед головой по углу (вместо прежней nextCell); след/искры/пуф/брызги/сердечки — пиксельные; HintArrow принимает от головы (pixel) и до центра буквы; resize — клетка соответствует re-scale змейкой (remap по cellSize); cat-ловля — floor клетки от голов; ПКМ-ось (web) — угол, а не клетка. стартовая змейка — центр поля, угол 0 (вправо)
- **Не переживают:** хвост? Всё тут работает at last: ломки, порталы, лужи, паутина (прилипка 1 с), стены (отскок), магнит (3 буквы), кот, ёжик, погоды, скины, следов (пиксель), события панели, конфетти/карточка (нетронуты) — рассмотрено. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### «Нарисуй и угадай» (`trace-letter.tsx`) — 5 UX-задач: шаблон 💡, «Сдать» над холстом, волшебство 🪄, настоящая радуга 🌈, крупные кисти

- **Эмодзи-шаблон вместо точек (💡):** `showDots` → `showTemplate` (по умолчанию **true**); константа `DOT_GUIDES` и блок рендера `<Circle>` из SVG удалены полностью. Водяной знак `WatermarkHint` теперь виден ВСЕГДА, пока включён шаблон (условие `isEmpty` снято) — ребёнок обводит образец, даже когда уже начал рисовать. Размер 0.45 → **0.68** `boardBase`, пульс opacity 0.18↔0.22 → **0.32↔0.40** (reduceMotion — статичная 0.32); кнопка 💡 — тумблер шаблона (a11y `selected`)
- **Кнопка «Сдать» — над холстом:** убрана из левой колонки (там осталась только «Далее» после сдачи, `{flipped && ...}`); новая крупная кнопка (padding 16/40, шрифт 18/22, радиус 32, `shadowLg`) — абсолютно позиционирована `top: r.s(8)`, по центру, `zIndex: 100`, внутри относительного контейнера холста (а не `boardArea` — иначе на широких веб-окнах, где холст центрируется с вертикальным зазором, кнопка «отклеится»); контейнер `pointerEvents="box-none"` + вспышка `pointerEvents="none"` — рисование под свободными местами ряда не глотается; появление — прежний пружинный `submitBtnStyle` + дыхание + вспышка при достижении 10%
- **Волшебная палочка 🪄 — настоящая:** перекрашивает ВСЕ формочки (kind ≠ emoji) в случайные цвета палитры через `setStamps` mapper (белый исключён — обводка невидима), озвучка «Волшебство!» (pitch 1.5) вместо «Ух ты!»; тряска холста сохранена; при reduceMotion — цвета меняются, без тряски
- **Радужная кисть — перелив вдоль штриха:** `RAINBOW_COLORS`/`rainbowIndexRef` (цвет на целый штрих) удалены; штрих рисуется сегментами из `RAINBOW_STOPS` (7 цветов: красный→оранжевый→жёлтый→зелёный→голубой→синий→фиолетовый) — `resamplePoints` (≤25 точек) + `renderRainbowStroke` (цвет сегмента по позиции `i/(segs−1)`); одиночный тап в радуге — «капля» первого цвета (не потерялась); неон/пастель/обычная — как раньше
- **Кнопки режимов кисти крупнее:** height r.s(32) → **r.s(42|48)**, радиус 10 → 14, иконка 12|14 → **18|22**, gap 4 → 6; `brushBlockH` пересчитан (`32` ползунок + gap `r.s(6)` + `r.s(42|48)` ряд кнопок) — кружки палитры остаются без наезда
- **Правка 2 (2026-10-21, 4 задачи):** кнопка «Сдать» переименована в **«Дальше ➡️»** (a11y «Дальше», зелёная, та же пружина+дыхание+вспышка); синяя **«Далее ➡️»** тоже переехала НАД холстом — теперь оба шага рисовалки «живут» на самом рисунке (один `box-none`-оверлей, кнопки строго поочерёдны: `canSubmit && !flipped` / `flipped`); левая колонка стала короче (taskCard + ластик+wink + ↩️🗑️💡, gap 8|10 → 10|14), стили `submitBtn`/`nextBtn` удалены как мёртвые; **волшебная палочка 🪄 удалена полностью** (кнопка, `shakeBoard`, `wandShake`/`shakeStyle`, тряска `boardArea` → обычный `View`); в панели штампа (между наклоном и цветом, только для формочек) — **ползунок «Толщина»**: `updateStampWidth` + проп `onWidthChange` в `StampView`, границы 1 → `max(8, size×0.15)` px с шагом 1 (`Math.round`), превью-точка растёт с толщиной, `stampPanelH` 250 → 300 (оценка высоты для clamp/зоны захвата)
- Сохранены: логика рисования/штампов/флипа, подсчёт 10%, ластик/undo/очистка, озвучки и награды, wink-видео, reduceMotion (шаблон статичен, кнопка «Сдать» без пружины+дыхания, магия без тряски), `TraceModal`, gesture-схема (штампы перехватывают свои касания). Проверка: `tsc --noEmit` — 0 ошибок

### «Алфавит» (`study.tsx`) — озвучка букв/слов на записанные Silero TTS WAV (вместо Speech)

- **Генерация:** новый корневой скрипт **`generate_audio.py`** (Silero TTS `v4_ru`, голос `baya` (мягкий), 48 кГц mono, `python -X utf8 generate_audio.py` — флаг обязателен, иначе cp1251-консоль падает на декоре вывода). Создал **66 WAV** в `assets/audio/alphabet/` (6,88 МБ): 33 звука букв (`a.wav … ya.wav`, транслит: `kh/ts/ch/sh/shch/hard/soft/e2/y2/yu/yo/zh`) + 33 слова (`word_*.wav`). Дети-эргономика: паузы 200/400 мс до/после буквы (нативный SSML модели через `ssml_text` — обёртка пакета SSML не поддерживает), мягкость/долгота — tape-растяжкой (буквы ×1.25/−20% тона: «а» 0,28→1,20 с, пик 251→193 Гц; слова ×1.11/−10%). Скрипт в конце сам проверяет длительность всех файлов (>0,15 с) и печатает сводку; все 66 прошли. Модель локально кэшируется — повторные запуски без интернета (~25 с)
- **Слов выровнены с 1-м вариантом `LETTER_VARIANTS`** (аудио = картинка карточки): 7 замен по согласованию — К `кот→корова`, Н `нос→носорог`, С `солнце→слон`, У `утка→утенок`, Ф `футбол→фламинго`, Щ `щенок→щука`, Ю `юла→юбка`. Остальные 26 — как в ТЗ
- **Интеграция (`study.tsx`):** модульные словари `LETTER_AUDIO`/`WORD_AUDIO` (Record<string, number>, require WAV) + `playAudioSlot('letter'|'word', source)`. Тап по букве → WAV звука буквы → через 400 мс WAV слова (таймер через `schedule()` из `useTimers`, ID в `wordTimerId`)
- **API сверено с node_modules (SDK 57):** `createAudioPlayer(source)` — единственная фабрика (`new AudioPlayer()` не существует); освобождение через **`remove()`** — `release()` есть только у web-класса, в общем TS-типе его нет
- **Два плеера-слота** (`currentLetterPlayer`/`currentWordPlayer`) вместо одного из ТЗ: слово в одном общем плеере release'ило бы букву на 400-й мс (аудио «твёрдый знак» реально ~0,6 с — обрезалось бы). Тап по новой букве: TTS стоп + `stopLetterAudio()` (обе «колонки» + отложенное слово)
- **WAV — только для основного слова (вариант 0):** тапы и «Повторить» при `variantIdx === 0` играют Silero; смена варианта (Ананас, Бабочка…) и отсутствие файла — fallback на прежний `Speech.speak(sound, word)` — аудо всегда совпадает с картинкой
- **Cleanup:** в cleanup `useFocusEffect` добавлен `stopLetterAudio()` (после `Speech.stop()`); отложенное слово автоматически чистится и unmount-ом `useTimers`
- **Не тронуто:** стили, прогресс/звезда, конфетти, фильтры, видео-флип, приветственное видео, подсказки, стихи (Speech), «Ура!…» (Speech), «Нажми на картинку!» (Speech), `LETTER_VARIANTS`/`RHYMES`/`VIDEO_MAP`, reduceMotion. Зависимости не добавлялись (expo-audio уже был ~57.0.5). Проверка: `tsc --noEmit` — 0 ошибок

### «Алфавит» (`study.tsx`) — ОТКАТ озвучки Silero TTS → снова expo-speech

- **Решение владельца** после прослушивания итоговых WAV (голос baya + паузы SSML + tape-растяжка): «всё не очень» → полный откат эксперимента
- **Удалено:** `generate_audio.py`, `assets/audio/alphabet/` (66 WAV, 6,88 МБ), pip-пакеты в user-site: `silero-tts`, `torch`, `torchaudio`, `soundfile`, `numpy` + зависимости (omegaconf, loguru, number2text, sympy и пр.; оставлены только общие `setuptools`/`typing-extensions`)
- **`study.tsx`:** `speakWord` вернулся к `Speech.speak(sound, word)`; словари `LETTER_AUDIO`/`WORD_AUDIO`, `playAudioSlot`, `stopLetterAudio`, cleanup-строка — удалены. `expo-audio` в `package.json` остался (нужен `sounds.ts` для `playSfx`)
- Вывод на будущее: если вернёмся к записанной озвучке —начать с другого голоса/обработки (архитектура интеграции в study отработана и задокументирована в истории этого раздела). Проверка: `tsc --noEmit` — 0 ошибок
- **Тон стандартного TTS смягчён (study.tsx, без библиотек):** `WORD_SPEECH` pitch 1.1 → **1.0** (темп 0.85 сохранён — медленнее «твёрдый знак, подъезд» не влезает в цикл «Показать все»); подсказка «Нажми на картинку!» pitch 1.0/rate 0.85; «Ура!…» и стихи pitch 1.2 → **1.05**, rate 0.9 → **0.85**; `RHYME_MS_PER_CHAR` 75 → **80** (подсветка строк под медленнее речь). Проверка: `tsc --noEmit` — 0 ошибок

### «Нарисуй и угадай» (`trace-letter.tsx`) — кнопки «Далее»: позиция по стрелке, единый текст/цвет, фикс пустой кнопки

- **Позиция (синяя стрелка-подсказка на макете):** контейнер кнопок вынесен ИЗ холста (`boardRef`) в `boardArea` — `position: 'absolute'`, `top: r.s(8)`, `left/right: 0`, `alignItems: 'center'`, `zIndex: 100`, `pointerEvents: 'box-none'` (тапы мимо кнопки проходят дальше). Холст опущен на высоту полосы кнопки: `nextBtnH = r.s((isSmall?14:16)×2) + r.s(isSmall?26:32)` (паддинги + строка текста), `btnStripH = r.s(8) + nextBtnH + r.s(6)`, `boardH = max(180, boardH − btnStripH)` + пересчёт пропорций ≤2:1 / ≤2.2:1 — кнопка всегда целиком над верхним краем холста, область рисования не перекрывает. Высота полосы считается из размеров кнопки (не хардкод) — переживёт смену шрифта/паддингов
- **Единый текст:** обе кнопки («при canSubmit» и «после flip») — «Далее» без эмодзи; `accessibilityLabel` обеих — «Далее»; шапка-документация и комментарии файла приведены к новой терминологии
- **Единый цвет:** обе — `accentGreen` + белый `surface` (та же пара, что у «✓ Готово» в панели штампа и TraceModal). Стили вынесены в StyleSheet: `overlayBtn` (база + `SIZES.shadowLg`) и `overlayBtnText`; адаптивные padding/radius/fontSize — через `style={[styles.overlayBtn, {...}]}` (r недоступен на уровне модуля); синий `accentBlue` у кнопок больше нигде не используется
- **Фикс «пустой кнопки» (белый прямоугольник без текста/цвета):** виновник — флэш-оверлей `backgroundColor: surface, opacity: flashOpacity` (`withSequence` 0→0.5→0 при достижении 10%) поверх кнопки: на вебе rAF может замереть в середине последовательности (неактивная вкладка/сброс при повторном монтаже на границе 10%) — `flashOpacity` застревал на 0.3–0.5 и «промывал» зелёный и текст до полной нечитаемости. Вспышка удалена целиком (shared value + useEffect + JSX); звук `star` + вибро Medium при 10% сохранены. Теперь кнопка не может появиться пустой в принципе: фон — статический токен из StyleSheet, текст — статический, поверх — ничего; `submitBtnStyle` по-прежнему только scale+opacity (без backgroundColor)
- Сохранены: условие `canSubmit = fillPercent >= 10 && !flipped`, `handleSubmit`/`handleSkip`, логика рисования/штампов/флипа, подсчёт 10%, ластик/undo/очистка, озвучки и награды, wink-видео, reduceMotion, `TraceModal`; `measureInWindow`-логика рисования не требует правок (координаты берутся от фактического положения `boardRef`, отступ-padding учитывается сам). Проверка: `tsc --noEmit` — 0 ошибок

### «Собери слово» (`build-word.tsx`) — переработка: баги победы, мягкая дидактика, праздник

- **Баг №1 — двойная победа на каждой смене слова:** init-`useEffect` в том же коммите сбрасывал `navigatingRef` ДО запуска эффекта победы, а тот видел ещё старый заполненный `placed` + новые `word.syllables` → звёзды и рекорд `buildWords` капали ×2, а `wordIndex` перескакивал через слово (ребёнок собирал каждое второе). Празднование переехало в обработчик тапа (момент установки последнего слога), эффект победы удалён целиком.
- **Баг №2 — «заморозка» после возврата на экран:** уход во время празднования оставлял `navigatingRef=true` навсегда — тапы и «Другое →» молчали, экран был мёртв. Вместо ref-блокировки — стейт `celebrating`; в `useFocusEffect` при возврате в состоянии празднования слово раздаётся заново; кнопка 🔄 работает всегда (сама чистит все таймеры реплики).
- **Состояние раунда одним объектом** `round = { shuffled, placed }` (было два раздельных `setState`); `makeRound(word)` вызывается из `dealWord` — init-`useEffect` удалён. Все тайминги через `schedule()`, `dealWord` очищает ВСЕ отложенные таймеры — хвост победной реплики не догоняет новое слово.
- **Озвучка:** задание — «Собери слово МАШИНА» (было «Собери слово» без названия — ребёнок не знал, что собирает); тап по эмодзи-карточке — повторить слово; победная цепочка: «Молодец!» → слоги (650 мс) → **слово целиком** → переход (было: «Молодец!» обрывался слогами, слово целиком не звучало никогда, переход шёл посреди речи).
- **Мягкая ошибка:** голосовое «Не так» убрано (только `wrong`-sfx + тряска); **undo** — тап по заполненному слоту возвращает слог в ряд (значок ↩️); **после 2 промахов** (`HINT_AFTER`) — пульс + золотое кольцо правильной кнопки + «Попробуй этот слог»; **после 4** (`AUTO_PLACE_AFTER`) — правильный слог ставится сам той же анимацией, без наказания.
- **Слова:** `WORDS` (11 штук, в файле экрана) → **`BUILD_WORDS` (40)** в новом `src/data/buildWords.ts` (8/20/12 по числу слогов, поле `text` для озвучки целиком); порядок — случайная очередь без повтора текущего (была жёсткая цепочка 0→1→2…).
- **Визуал:** эмодзи → карточка (`surface` + обводка `accentGold` + `shadowMd`, spring-появление, победный пульс, слово крупно через `AnimatedWord`); слоты — пружинка заполнения (scale 0.6→1) + вспышка + подсветка следующего пустого (`accentBlue`); кнопки слогов — 3 цвета по индексу слога (accentBlue/Green/Orange), каскад входа (70 мс/кнопка), scale-bump на тапе, «использованная» плавно тает в призрак (opacity 0.2, scale 0.75); счётчики — чипы «эмодзи + число» без подписей; «Другое →» → круглая кнопка 🔄 (44px).
- **Праздник:** конфетти (общий `Confetti` из study), «хоровод» слотов и пульс карточки, **маскот-котёнок** — первое использование компонента `Mascot.tsx` в проекте (happy при победе, hint при подсказке, reduceMotion — статичный).
- **Гигиена:** `useReduceMotion` проброшен во все анимации (shake/пульсы/вспышки/конфетти — значения сразу финальные); `accessibilityRole`/`accessibilityLabel` на слогах, слотах, чипах, skip, карточке; радиусы — только через `SIZES.radiusSm/Lg`; утечка `shakeAnims` устранена (тряска — Reanimated внутри кнопок, умирает с remount по `key = syl.id`); `AdBanner` на вебе (56px); `boxShadow: 'none'` бывшего `syllableUsed` ушёл вместе со стилем (призрак вместо серого блока).
- **Не тронуто:** ключи AsyncStorage (⭐ и `buildWords` пишутся как раньше, теперь без дублей), механика «слоги строго по порядку» (дидактическое ядро), раскладка экрана. Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок в файлах игры (параллельно ломался не мой `snake.tsx` — не трогал).

### «Собери слово» (`build-word.tsx`) — 5 этапов по ТЗ: полёт слога, 💡/авто-подсказка, золото/комбо, свайп, стихи

- **Этап 1 (багфиксы):** `pickNextWord` — fallback при единственном слове (очередь никогда не пуста); skip заблокирован во время празднования (переход идёт по таймеру реплики; слот/карточка уже защищены); `setWrong({id:0, token:0})` в `dealWord` — без «залипшей» тряски; слоты: min 44 / cap 96, при переполнении ряда зазор сжимается до 6px (ширина не трогается); `AnimatedWord` — при `reduceMotion` финальное слово сразу (ранний return, убран и однорамерный «вспых» нулевой прозрачности); маскот поднят ВЫШЕ ряда кнопок (`bottom = buttonH + 16/24 + баннер`).
- **Этап 2 (визуал):** номера в пустых слотах (токен `slotNumberText`, absolute top 4/left 6); **пульс следующего пустого слота** (withRepeat 1↔1.06, гаснет при заполнении/собранном слове/reduceMotion); **цвет кнопки слога = цвет его слота** — палитра букв `LETTER_COLORS` по первой букве звука (`syllableColor`, фолбэк `accentBlue` — вместо hex из ТЗ, по правилу токенов); кнопки слогов по содержимому (minWidth 60 + padding 18 — «МА» уже «МАШ»); чипы крупнее (18/16); skip заметнее (48/52, `SIZES.shadowMd` вместо legacy shadow-пропсов из ТЗ — boxShadow-система проекта).
- **Этап 3 (интерактив):** **полёт слога в слот** — `measureInWindow` кнопки и слота → shared values → transform (не left/top — правило проекта), 420 мс, scale 1→1.25→1, fade в конце; коммит через `schedule` (вместо `runOnJS` из ТЗ — таймер чистится при уходе/раздаче, защита от смены слова посреди полёта по `wordIndexRef`); кнопка во время полёта dim (opacity 0.3) и заблокирована — двойной тап не ломает состояние; **long press (500 мс)** — медленное произношение слога (rate 0.5), `longPressedRef` отменяет обычный тап; **авто-подсказка по бездействию 8 сек** (`resetIdleTimer` — в dealWord/тапах/undo/skip/💡, чистится в cleanup); **кнопка 💡** (44px): озвучка нужного слога (rate 0.6) + тройной пульс слота (токен `slotPulseToken`) + `Haptics.selectionAsync`.
- **Этап 4 (праздник):** зелёная вспышка экрана (токен `winFlash`, opacity 0.3→0, под маскотом и конфетти, reduceMotion — без вспышки); крупное слово при победе — уже существующий `AnimatedWord` на карточке (дубль не делался по ТЗ); **звезда ⭐ летит от карточки к чипу ⭐** (400 мс, scale 1→0.4); **каждое 5-е слово золотое** (токены `goldBright` + `shadowGoldColor`, +2 ⭐, бейдж «🏆 +2 ⭐» с пружинкой); **серия 🔥**: слова без единой ошибки подряд (`comboRef` + `hadErrorRef` — по ТЗ сброс «при wrongStreak ≥ 1»), ×3 → +1 ⭐, ×5 → +2 ⭐, чип всплывает на 1.5 с рядом со счётчиком ⭐.
- **Этап 5 (полировка):** подсказка «Слушай слово…» тает через 5 с (fade 400 мс, затем из дерева); **тап по пустому слоту озвучивает «Слот N»** (сделан в этапе 3 вместе с undo — один обработчик); **свайп влево по области карточки — следующее слово** (PanResponder, порог 60px, угол < 30°; PanResponder — паттерн проекта, вместо RNGH из ТЗ); **стихи**: поле `verse` у всех 40 слов, кнопка «🎵 Стих» на празднике (TTS, не блокирует переход).
- **Гигиена:** все новые таймеры — через `schedule`/`idleTimerRef` с очисткой в `useFocusEffect` и `dealWord` (быстрое листание 10 слов не копит таймеры); все `Speech.speak` — `language: 'ru-RU'` с `Speech.stop()` перед новым; hex из ТЗ переведены в токены `theme.ts` (`slotNumberText`, `winFlash`, `goldBright`, `shadowGoldColor`). Не тронуто: tap-to-slot «только следующий слог», undo, reduceMotion, адаптив `r.isSmall`, refs (`celebratingRef`, `wrongStreakRef`, `queueRef`). Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок в файлах игры (`snake.tsx` параллельной сессии не тронут).

---

## ✅ Что сделано за 2026-10-22

### Змейка (`snake.tsx`) — Этап «направление и разгон»: луч-стрелка, мягкий старт, DEV-угол

- **Луч направления (улучшение 5, этап 360°):** кружок перед головой заменён маленькой **стрелкой ➡️** (размер `cellSize*0.4`, opacity 0.35), повёрнутый по текущему углу (`rayAngleDeg` из `angleRef`); обновляется с ходом змейкой — ребёнок видит, куда поедет
- **Мягкий старт (улучшение 4):** первый раунд ползёт медленнее — темп линейно разгоняется от **600 мс до штатного (450/380)** за **2 с** (`SOFT_START_MS/DELAY_MS`); в tickFn интерполяция по `slowStartAtRef`, по завершении ref обнуляется; при reduceMotion разгон не включается (сразу штатно). Базовые скорости не тронуты
- **DEV-метка угла (улучшение 8):** только при `__DEV__` — мелкая подпись «∠ N°» в левом верхнем углу холста (0..360), нормализация через `normalizeAngle`; в релизе не рисуется
- **Без выделения на web:** `NO_SELECT` (`Platform.select({ web: { userSelect: 'none' } })`, как в trace-letter) — на корневом `SafeAreaView`; при зажатой ЛКМ/двойных кликах эмодзи и буквы больше не выделяются. На нативе не применяется (undefined)
- Проверка: `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок

### Собери слово (`build-word.tsx`) — Этап 1: UX-правки (авто-переход, пул, размеры)

- **Убран авто-переход после победы (1.1):** из `placeSyllable` удалён `dealWord` по таймеру (`NEXT_WORD_AFTER_WORD` удалён) — стих по кнопке «🎵 Стих» теперь можно дослушать, ничего не обрывается. Озвучка «Молодец!» → слоги → слово целиком — как была
- **Добавлена зелёная кнопка «Далее ➡»** (1.1): видна только при `celebrating`, над эмодзи-карточкой (`nextButtonRow/nextButton/nextButtonText`, `accentGreen` + `shadowMd`, радиус `SIZES.radiusRound`); тап: `playSfx('click')` → `Speech.stop()` → `dealWord(next)`. Золотой бейдж «🏆 +2 ⭐» сдвинут под кнопку (`goldBadgeRow.top: 59`), чтобы не пересекались
- **Страховка «залип на празднике» (1.1):** через 30 с (константа `NEXT_WORD_FALLBACK_MS`) тихий переход к следующему слову; таймер идёт через общий `schedule()` — `dealWord` чистит его (дубля с ручной кнопкой нет). Проверено на вебе: fallback срабатывает ровно через 30 с бездействия
- **Пулы слов (1.2):** в `data/buildWords.ts` — `BUILD_WORDS_EASY` (8 × 1-сложные, «лёгкий старт», в основной игре НЕ используются) и `BUILD_WORDS_MAIN` (только 2+ слога). `BUILD_WORDS = BUILD_WORDS_MAIN` — дефолт
- **Пул расширен (1.3):** +49 слов с картинками из `LETTER_VARIANTS` (data/alphabet.ts study): ЮЛА, ЕНОТ, СОВА, ЗАЯЦ, ЧАСЫ, ЖАБА, ЮБКА, ЗМЕЯ, ЁЛКА, ЩУКА, МЫШКА, ЖИРАФ, НОСКИ, ОЛЕНЬ, ПЕТУХ, ЧАЙНИК, ЛИМОН, ГОЛУБЬ, ИНДЮК, ЙОГУРТ, ЙОГА, ДЕЛЬФИН, ТРАКТОР, ФОНАРЬ (2 слога); ОБЛАКО, ЭСКИМО, УЛИТКА, АНАНАС, ВИНОГРАД, ВЕРТОЛЁТ, ДЕРЕВО, ГОРИЛЛА, ИГРУШКА, КОАЛА, ЛЕОПАРД, НОСОРОГ, НОЖНИЦЫ, ОСЬМИНОГ, ПИНГВИН, ПОМИДОР, РОМАШКА, УТЁНОК, ФЛАМИНГО, ЦЫПЛЁНОК, ШАПКА, ЩЁТКА (3 слога); ЕДИНОРОГ, ЧЕРЕПАХА, ЯЩЕРИЦА (4 слога). Каждому — эмодзи + стих-двустишие. Итого основной пул = 81 слово. Не взяты (нет картинки/эмодзи в LETTER_VARIANTS): УТКА (взят УТЁНОК), КОРАБЛЬ, ХАЛАТ, ХОЛОДИЛЬНИК, ЭКСКАВАТОР, МОРОЖЕНОЕ и ФОТОАППАРАТ (5 слогов — не влезают в ряд на маленьких экранах)
- **Анти-повтор слов (1.4):** `recentWordsRef` хранит 3 последних слова; при новой очереди они исключаются из пула. Проверено на вебе: после АРБУЗ → ШАПКА → … ни одного повтора последних
- **Крупнее слоги и слоты (1.5):** слоты: мин. ширина 56 (было 44), потолок 120 (было 96), высота `min(h*0.24, 130)` (было h*0.22/110), шрифт `slotH*0.52`; кнопки слогов: высота `min(h*0.22, 120)` (было h*0.2/100), шрифт `buttonH*0.52`, `minWidth: 72` (было 60), `paddingHorizontal: 22` (было 18); номер слота — 14 (было 12)
- **Страховка `flyingRef` (1.6):** в `startFlight` после `setFlying` ставится таймер `FLIGHT_MS + 500` — если `measureInWindow` не вызвал колбэки (размонтирование, веб-глюк), `commitPlacement` добивается принудительно. Плюс guard в колбэках измерений: полёт, уже добитый страховкой/отменённый раздачей, не ставит слог второй раз (защита от двойной победы и двойных звёзд)
- **П. 1.7 (`handleCubeTap`) — не требуется:** цепочка в `snake.tsx` уже полностью `else if` по всем 6 видам кубиков (stars/speed/multiplier/grow/target/skin), независимых `if` нет
- **Проверки (web, Chrome):** typecheck чист (в файлах задачи; ошибки только в `snake.tsx` параллельной сессии); сборка слова с полётами слогов работает; после победы авто-перехода нет (15 с — слово на месте), «Далее» и «🎵 Стих» видны; ручная «Далее» (ЕНОТ → ПЧЕЛА) делает полный сброс; 30-сек fallback сработал дважды при бездействии. Константы: на обычном телефоне шрифт кнопок ≈42 px, слоты 90×120 — крупнее прежнего (~34/96×82); заметить: чек-лист «50-60 px на обычном» формулы не дотягивают — при желании поднять множитель 0.52 → ~0.6

### Собери слово (`build-word.tsx`) — Этап 2: дизайн-полировка (2.1–2.7)

- **2.1 Слоги-«призраки»:** использованная кнопка больше не сжимается и не исчезает — остаётся на месте с бледной подложкой (`hexToRgba(color, 0.35)`), текст плавно гаснет до 0.35 (`textFadeStyle` на `Reanimated.Text`), а в правом верхнем углу загорается яркая **✅** (`syllableUsedCheck`). Ряд кнопок не прыгает, ребёнок не пугается «пропавшей» кнопки
- **2.2 Кнопка «🎵 Стих»:** крупнее (высота 48, `paddingHorizontal 24`, шрифт 18, рамка 3 px, `accentGold`) и после победы делает **3 пульса** 1.0→1.06 (`versePulse`, `withRepeat(withSequence…, 3)`, обёрнута в `Reanimated.View`); при `reduceMotion` — без пульса
- **2.3 Эмодзи растёт на победе:** `emojiScale` в `WordCard` — `withSpring` 1 → 1.5 (на `r.isSmall` — 1.3, чтобы не переполнить высоту SE), при `reduceMotion` — статично 1.15, при смене слова возвращается к 1. Точка роста — низ (`emojiScaleAnchor`: `transformOrigin: 'center bottom'`), поэтому эмодзи тянется вверх и не заезжает на слово и кнопку «🎵 Стих»
- **2.4 Золотое слово:** **🏆 виден заранее** в правом верхнем углу карточки (`goldTrophy`, свечение `goldBright` через `textShadow`) + **пульсирующая золотая рамка до победы** — `goldBorderOverlay` (абсолютный слой, `interpolateColor(accentGold ↔ goldBright)`, `withRepeat(…, -1, true)`); при `reduceMotion` — только статичная золотая обводка, без слоя
- **2.5 Комбо-бейдж:** крупнее (шрифт 18, `paddingHorizontal 16/8`, рамка 2 px `surface`), под чипом — маленькая **⬇** (`comboBadgeArrow`) как визуальная связка со счётом ⭐
- **2.6 Маскот:** в `Mascot.tsx` добавлена поза **`thinking` (🤔)**; `build-word` теперь: грусть 800 мс после 2-й ошибки подряд (`mascotSad`, таймер через `schedule`), задумчивость при бездействии 8 с (`mascotThinking` в `resetIdleTimer`, снимается любым тапом), приоритет поз: happy → sad → thinking → hint → idle
- **2.7 Следующий слот — цветом правильного слога:** новое поле `WordSlot.correctColor`; обводка «следующего» слота красится в цвет нужного слога (вместо фиксированного `accentBlue`), `styles.slotNext` удалён
- **Проверки:** `tsc --noEmit` — в файлах задачи 0 ошибок (ошибки только в `mosaic.tsx`/`parents.tsx` параллельной сессии); на вебе подтверждено: маскот 🤔 при простое, обводка следующего слота = цвет кнопки нужного слога (DOM: `rgb(255,107,107)` у слота = фон «АР»). Полный визуальный прогон (SE 320, планшет, reduceMotion ON/OFF, пульсы, рост эмодзи) не выполнен: окно браузера было невидимым, rAF заморожен — нужен ручной прогон владельцем

### Мозаика (`mosaic.tsx`) — новая игра, 5 этапов (2026-10-22)

- **Этап 1 — каркас:** `src/data/mosaicData.ts` (`MosaicLevel = 2|3|4`, `MosaicImage`, 18 картинок из `assets/images/words/`, сверены с `LETTER_VARIANTS`), `makePieces` (Фишер–Йетс, id = индекс правильной ячейки), `computeMosaicLayout` (холст + лоток, кусочки ≥ 44 px); экран с шапкой (BackButton, «Мозаика», чипы ⭐/🧩, 🔄), квадратный холст с подложкой 8 % и пунктирными ячейками, лоток снизу. Кнопка «🧩 Мозаика» в меню (категория «Играем»), маршрут в `_layout.tsx`. Токены `mosaicCellBorder`/`mosaicCellFill`/`mosaicHintGlow` в `theme.ts`
- **Этап 2 — drag&drop:** `Gesture.Pan` на кусочке в лотке; при захвате `measureInWindow` кусочка/корня/холста, кусочек в лотке гаснет, в корне появляется «летящий» кусочек (translate на слое во весь экран, scale — на самом кусочке), правильная ячейка пульсирует; `onEnd` ищет ближайшую ячейку геометрически от прямоугольника холста, попадание при `bestIdx === id` и `dist < cellSize*0.8` → `playSfx('correct')` + вспышка, иначе `playSfx('click')` и пружинный возврат. Блокировка одного drag — `dragLock` (SharedValue) + JS-зеркало `dragLockJsRef`; коммит/возврат — через `schedule()` (`dropTokenRef`), не через колбэки анимаций
- **Этап 3 — победа:** `playSfx('win')` + `star`, конфетти, голос «Молодец! Это <слово>!», `addStars(2)`, `incrementBestScore('mosaicWords')`, счётчик сессии; модалка с целой картинкой, словом (цвет `LETTER_COLORS`), эмодзи, «+2 ⭐» и зелёной «Далее ➡»; тап по карточке повторяет слово; 🔄 — новая картинка без наград; жест выключен на время модалки
- **Этап 4 — UX:** 💡 подсказка (пульс случайного непоставленного кусочка + его ячейки, голос «Этот кусочек сюда», бесплатно); первая игра — обучение: 2×2, 💡/🔄 спрятаны, текст «Перетащи кусочек на место» тает через 5 с, полные элементы управления — после первой победы; `reduceMotion` — без пульсов/вспышек, snap `withTiming(150)`, статичный золотой контур подсказки
- **Этап 5 — прогресс и настройки:** `src/utils/mosaicProgress.ts` (`@alphabet_mosaic_level`, `@alphabet_mosaic_completed`, `@alphabet_mosaic_wins`), автопрогрессия 2×2 → 3×3 после 3 побед, 3×3 → 4×4 после 5; уровень загружается в `useFocusEffect`, победа пишется сразу; `Settings` расширены (`mosaicAlways2x2`, `mosaicShowGhost` по умолчанию ON), в `parents.tsx` — раздел «🧩 Мозаика» (два переключателя + сброс прогресса мозаики). Кнопка «Далее» показывает следующий размер, если уровень повысился
- **Не сделано (по ТЗ — опционально):** альбом собранных картинок (ключ `@alphabet_mosaic_completed` уже пишется), маскот в углу (место в landscape-раскладке пересекалось бы с лотком)
- **Проверки:** `tsc --noEmit` — 0 ошибок в файлах задачи (ошибки только в `snake.tsx` параллельной сессии); `expo export --platform web` — сборка успешна, статический маршрут `/mosaic` есть. Визуальный прогон на устройстве/в браузере владельцем не выполнен. Раскладка на SE-landscape (320 по высоте): 2×2 — кусочки 64 px, 3×3 — 52, 4×4 — 44 (предел: лоток из 9–16 кусочков на 320 px высоты не вмещает 56 px при читаемом холсте; при желании можно ужать холст)
- **Внимание владельцу:** эмодзи кнопки match3 в меню изменён 🧩 → 💎 (чтобы не дублировать «Мозаику»); ключи прогресса названы по конвенции проекта (`@alphabet_mosaic_*`, не `@mosaic_*` из ТЗ)

### Змейка (`snake.tsx`) — переработка в 4 этапа (2026-10-22)

- **Этап 1 — багфиксы:** `handleCubeTap` — цепочка `else if`, удаление кубика ровно один раз; `initialSnake` больше не стейт (пересоздаётся в `applyRound` как `freshSnake`, обновляя `snakeRef`/`segmentTargets`/`tweenDuration`/`tickAccum` — поворот экрана больше не оставляет устаревшие координаты); убран «сюрприз-подарок» 🎁 (цель — всегда настоящая буква, `isSurprise*`/`SURPRISE_CHANCE` удалены); холсту добавлен `id="snake-board"` на вебе (ПКМ-управление ищет его по id, а не по aria-label); `handleWordComplete` читает `sessionCountRef` (быстрые победы подряд не теряются); «Перемешать»/«Пропустить»/тап по карточке заблокированы при открытой модалке наград
- **Этап 2 — упрощение:** в шапке только ✅ слова / 🏅 рекорд / ⭐ звёзды; серия 🔥 — всплывающий тост на порогах 3/5/10 (`StreakToast`), погода/скорость/буст/стены из шапки убраны; шапка слова без «Живот:»; полоса «до награды» с 🎁 справа без текста; ореол цели крупнее (spread 1.7×) + постоянные точки-«дорожка» от головы к букве (`GuidelineDots`) + голос «Ищи букву X» каждые 5 с бездействия; круговой SVG-прогресс кубика (`strokeDasharray` + `useAnimatedProps`), молния ⚡ — синий ромб; панельная зона событий, `SNAKE_EVENTS`/`applyEventEffect`/star-rain/дискотека и кнопка 🎨 удалены; кубики только трёх видов (`stars`/`speed`/`grow`); карточка победы — пружинные буквы (`WordLetter`) + эмодзи
- **Этап 3 — игровой опыт:** онбординг (3.1) — первый раунд без механик и с темпом 600 мс; `MECHANICS_BY_LEVEL` (3.2) — лужи/паутина/кот/стены/порталы/кубики/погода вводятся по уровням слов; кот (3.3) — красная пульсирующая обводка в 2 клетках и «Кот близко!» один раз за раунд; отскок от стены по нормали `2·φнормали − угол` (скользящий удар ±90°) со звуком `'bonk'` (3.4, новый `SoundName` + тяжёлая хаптика); idle-пауза (3.5): без ввода >3 с шаг ×2, >6 с движение встаёт, любой ввод возвращает; 12 фраз похвалы (3.6); звезда летит из карточки в чип ⭐ (3.7, `measureInWindow` + Reanimated, 600 мс, дуга, при `reduceMotion` — пропуск); каждое 5-е поглаживание — +1 ⭐ (3.8)
- **Этап 4 — новые фичи:** `src/data/snakeWords.ts` (34 слова вынесены из экрана), `src/data/snakeCategories.ts` (🌟 Все / 🐾 Животные / 🍎 Еда / 🏠 Предметы, ключ `@alphabet_snake_category`, фильтр в `pickRandomWord`); `src/app/word-album.tsx` — «Альбом слов» (сетка 3–6 колонок, собранные — с картинкой и озвучкой по тапу, несобранные — «?», ключ `@alphabet_snake_collected_words`); `src/data/snakeBadges.ts` + `src/utils/snakeStorage.ts` — 5 бейджей (`@alphabet_snake_badges`, проверка `bestWords/albumSize/stars` в `handleWordComplete`, тост «🥇 НОВЫЙ БЕЙДЖ!»); ежедневная награда +5 ⭐ (`@alphabet_snake_daily_reward`, один раз в день, тост «🎁 +5 ⭐»); `src/app/parent-zone.tsx` — родительская зона змейки (PIN «нажми звезду 3 раза», статистика, скорость ×1.25/1/0.8, скин, категория, тумблеры кот/кубики/погода, сброс прогресса змейки в два нажатия); входы: 📖 в шапке меню (`index.tsx`), 📖/🛡️ в полосе над холстом, 🛡️ в альбоме
- **Проверки:** `node node_modules\typescript\bin\tsc --noEmit --pretty false` — 0 ошибок во всех файлах задачи (на момент завершения — чистый прогон по всему проекту). Тестирование на устройствах/вебе и `reduceMotion` — за владельцем.

### Звук — `react-native-audio-api` вместо `expo-audio` (2026-10-22)

- **Пакеты:** `react-native-audio-api@0.13.6` (+ явный `expo-asset`). Config plugin подключён **без** микрофона/фонового режима/foreground-service: `iosBackgroundMode: false`, `androidForegroundService: false`, `androidPermissions: []` — приложению нужны только короткие эффекты, лишние разрешения (в т.ч. `RECORD_AUDIO`) убраны
- **Удалены мёртвые аудио/реклама-пакеты:** `expo-audio` (и плагин, и зависимость — после миграции не использовался нигде) и `react-native-google-mobile-ads` (в коде не было ни одного импорта, а без `androidAppId` нативный AdMob SDK крашит приложение при старте — prebuild это предупреждал). Итоговый `AndroidManifest` после `expo prebuild --clean`: только `INTERNET`, `VIBRATE`, `SYSTEM_ALERT_WINDOW`, `READ/WRITE_EXTERNAL_STORAGE (maxSdk 32)` — без `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` и `FOREGROUND_SERVICE*`
- **`src/utils/audioEngine.ts` (новый):** один `AudioContext` на приложение, предзагрузка всех WAV в `AudioBuffer` (`Map`), на каждое воспроизведение — новый `AudioBufferSourceNode` + `GainNode` с балансом громкости; `playLoop()`/`LoopHandle` для фоновых лупов; `stopAllSounds()`; ошибки (нет файла, нет нативного модуля) тихо проглатываются. На native `decodeAudioData` получает asset-модуль, на web — URI через `expo-asset`; на web первый `pointerdown`/`keydown` возобновляет контекст
- **`src/utils/sounds.ts`:** `playSfx` теперь делегирует в `playSound` (маппинг `SoundName` → `AudioKey`), вибрация `expo-haptics` сохранена для click/correct/star/wrong/win/pop/bonk; настройка «звук выкл» по-прежнему глушит и звук, и вибрацию; `stopAllSfx` → `stopAllSounds`
- **`src/app/_layout.tsx`:** `initAudio()` + `loadSoundSettings()` в `useEffect` при старте — рендер не блокируется, к первому тапу буферы и настройки уже прогреты
- **`snake.tsx`:** убраны прямые импорты `expo-audio`; музыка/погода переведены на `playLoop` (файлы пока `null` — тишина, как и было). Других импортов `expo-audio`/`expo-av` в проекте нет
- **Ассеты:** `assets/sounds/` — `click/correct/wrong/star/win/pop/bonk.wav` (7 файлов, ~250 КБ). Синтезированы скриптом `scripts/generate-sfx.js` (синусы + шум + огибающие), заменяются настоящими файлами с теми же именами. Отдельная UI-палитра (`sounds/ui/`, 5 файлов) удалена: в приложении уже 70 вызовов `playSfx('click')` на нажатия, дублировать их нечем — минус 110 КБ из бандла
- **Первый тап не пропадает:** если звук запросили, пока движок ещё декодирует буферы (ребёнок успел нажать в первую секунду), последний запрос запоминается в `pendingSound` и проигрывается сразу после `initAudio()` — раньше такой звук просто терялся
- **Проверки:** `tsc --noEmit` — 0 ошибок; `expo export --platform web` — успешно (18 маршрутов, 7 WAV в бандле) как до, так и после удаления `expo-audio`/`react-native-google-mobile-ads`; в Chrome все WAV загрузились (HTTP 200) без ошибок в консоли, тап по букве создал **ровно один** source-узел, при `soundEnabled: false` — **ноль** (прогресс при этом сохраняется); наложение звуков обеспечено архитектурой (новый source на вызов). Очередь первого тапа проверена отдельно: в тестовой сборке загрузка WAV заторможена на 6 с, тап в это окно дал 0 source-узлов сразу, ровно 1 — после предзагрузки (прогресс 1/33)
- **Нативная проверка заблокирована окружением машины:** `npx expo run:android` падает на `android/settings.gradle:32` (`expoAutolinking.useExpoModules()`), т.к. Gradle парсит stdout автолинковки как JSON, а в реестре Windows прописан `HKLM\SOFTWARE\Microsoft\Command Processor\AutoRun = "chcp 1251"` — он печатает строку ошибки в stdout каждого `cmd /c` (Expo-плагин запускает автолинковку именно через `cmd /c`). Правка требует админа: `Set-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Command Processor' -Name AutoRun -Value 'chcp 1251 >nul'`. Статически нативная привязка проверена: `react-native-audio-api` попадает в RN-автолинковку (`AudioAPIPackage`, `libraryName: rnaudioapi`, codegen CMakeLists), `expo prebuild --clean` проходит без предупреждений
- **Важно:** в Expo Go библиотека не работает (нативный код) — нужен development build (`npx expo run:android` / `run:ios`); скрипты `package.json` переключены на `expo run:*`

### Веб/Яндекс — SDK, заголовок вкладки, пауза звука (2026-10-22)

- **`src/app/+html.tsx` (новый):** корневой HTML веб-сборки. Главное — там теперь реально подключается **Yandex Games SDK**; до этого файла `index.html` в проекте не существовало, поэтому `window.YaGames` был `undefined` и вся реклама/лидерборды шли через fallback-заглушки (в `yandex.ts` даже стоял warning про «подключите скрипт в index.html»). Плюс `lang="ru"`, viewport под iframe, `mobile-web-app-capable`, `ScrollViewStyleReset`
- **SDK грузится по условию и синхронно:** inline-guard проверяет `window.parent !== window` или домен Яндекса, и только тогда подтягивает скрипт через `document.write` (синхронно — чтобы `window.YaGames` существовал раньше бандла, без гонки). Сделано после проверки: безусловный `<script src>` внутри iframe работает (`YaGames` — функция), а вне iframe SDK сыпет 4 ошибки `No parent to post message` в консоль на каждом локальном запуске
- **Заголовок вкладки:** пустой `<title data-rh="true">` от шаблона перебивал статический `<title>` (первый в документе выигрывает), поэтому `<Head><title>Азбука — учим буквы</title></Head>` из `expo-router/head` добавлен в `_layout.tsx`, а из `+html.tsx` статический title убран — в экспорте ровно один заполненный `<title>`
- **Звук на рекламе:** `showRewardedVideo`/`showInterstitialVideo` вызывают `pauseAudio('ad')` на `onOpen` и `resumeAudio('ad')` на `onClose`/`onError` (требование Яндекса — во время ролика тишина)
- **Звук в фоне:** `audioEngine` подписан на `AppState` (react-native-web строит его на Page Visibility), так что свёрнутая вкладка/уход в фон глушит звук и вешает паузу на контекст. Пауза — набор причин (`'ad' | 'hidden'`), снимается только когда уходят все; `playSound`/`playLoop` при активной паузе молчат
- **Проверки:** `tsc --noEmit` — 0 ошибок; `expo export --platform web` — 18 маршрутов. В Chrome: вне iframe `YaGames` нет, SDK не запрашивается, **консоль чистая**; внутри iframe `YaGames` — функция, SDK загружен (1 запрос), приложение рендерится. Пауза по видимости (подмена `document.hidden` + `visibilitychange`): `AudioContext.suspend` → `resume`; при «скрытой» вкладке тап по букве изучает её (прогресс 3/33), но source-узлов **не прибавляется**, после возврата — звук снова играет

### Проверки одной командой — `npm.cmd run check` (2026-10-22)

- **`scripts/check-env.js` (новый):** отвечает на вопрос «почему не собирается / почему молчит звук» за секунду и без сборки. Только Node, без зависимостей; коды возврата: `0` — работоспособно (могут быть предупреждения), `1` — есть ошибки
- **Что проверяется:** Node 20+ и версии expo/RN из `package.json`; наличие `node_modules` и ключевых модулей (`expo`, `expo-router`, `expo-asset`, `react-native-audio-api` + его `android/build.gradle` — иначе молча ломается автолинковка); **возврат удалённых пакетов** (`expo-audio`, `expo-av`, AdMob) — и в `node_modules`, и в `package.json`; ассеты (7 WAV, 33 MP4 видео, 79 картинок слов — недостающие звуки это ошибка с подсказкой про генератор, недоделанные видео — просто заметка)
- **`cmd` AutoRun — теперь диагностируется, а не выясняется в момент падения:** скрипт запускает `cmd /c echo <маркер>` и сверяет stdout с маркером (кодировка консоли определяется автоматически — cp866/cp1251, иначе текст превращался в «╥хъє∙р»). На этой машине выдаёт: `✗ cmd /c дописывает в stdout посторонний текст` + готовую команду для админского PowerShell. Без `--android` это предупреждение (веб-разработке не мешает), с `--android` — ошибка
- **`--android` (`npm.cmd run check:android`):** java + `JAVA_HOME`, `ANDROID_HOME` (если не задан, но SDK лежит в `%LOCALAPPDATA%\Android\Sdk` — сообщает, что Gradle возьмёт путь из `android/local.properties`, а не ругается), наличие `android/`, `adb` (при отсутствии в PATH берёт его из `platform-tools` напрямую) и список устройств. Реальный вывод сейчас: java 21, SDK найден, эмулятор не запущен — ровно то, что нужно знать перед `expo run:android`
- **`package.json`:** `check` = `tsc --noEmit && node scripts/check-env.js`, плюс `check:env` и `check:android`. На этой машине запускать через `npm.cmd` (PowerShell с execution policy не пускает `npm.ps1` — та же причина, что и с `npx.cmd`)
- **Отрицательный тест:** при переименованном `bonk.wav` скрипт выдаёт `✗ нет звуков: bonk` и код `1`; после возврата файла — снова `✓` (проверено вживую)
- **Проверки:** `npm.cmd run check` — 0 ошибок tsc + 1 предупреждение (AutoRun), код `0`; `npm.cmd run check:android` — код `1` (AutoRun + эмулятор не запущен), как и ожидается

### Яндекс-готовность, часть 2 — SDK реально инициализируется, Game Ready, GameplayAPI (2026-10-22)

- **Найден блокер модерации:** `isYandexPlatform()` проверяла `window.ysdk`, но SDK его не выставляет (по документации — `const ysdk = await YaGames.init()`, в `window` ничего не пишется). Плюс `initYandexSDK()` вообще не вызывался ни из одного места. Итог на платформе: SDK не инициализирован (`W` на debug-панели), **Game Ready не отправлен** (п. 1.19.2 — отказ), реклама не показывалась ни разу (всегда уходила в заглушку `success: true`, то есть бесплатные награды без дохода)
- **Лоадер:** в `+html.tsx` теперь **относительный `/sdk.js`** — это рекомендуемый путь для игр, загружаемых в Консоль (п. 1.19.1 проверяет «актуальный лоадер»: `IT` вместо `IF`). Абсолютный `https://yandex.ru/games/sdk/v2` остался запасным вариантом внутри `ensureSdkScript()`: он подключается динамически, только если `/sdk.js` не отдал SDK (свой домен, локальный сервер)
- **Инициализация:** `initYandexSDK()` вызывается в `useEffect` корневого `_layout.tsx` (один раз, вне платформы сразу `return null` — никаких сетевых запросов и ошибок в консоли)
- **Game Ready:** `markGameReady()` зовётся сразу после первого отрисованного экрана; если SDK ещё инициализируется — `ready()` уйдёт сразу после `init()`, ровно один раз. **Тест поймал ловушку:** первая версия слала `ready()` из `requestAnimationFrame`, а в фоновой вкладке rAF не вызывается вообще → Game Ready не ушёл бы никогда. От rAF отказались
- **GameplayAPI (п. 1.19.3):** `setGameplayScreen(true/false)` из `_layout` по списку из 11 игровых маршрутов (меню, альбом, трофеи, родзоны — `false`). Внутри `yandex.ts` состояние сводится в одну точку: `start()` только если игрок на игровом экране, не в рекламе и вкладка в фокусе; иначе `stop()`; лишние вызовы не отправляются. Подписаны события платформы `game_api_pause`/`game_api_resume`
- **Реклама:** `wasShown` из `onClose` теперь учитывается (отказ платформы из-за частоты — это не «показ»); `onOpen` → `pauseAudio('ad')` + `stop()` геймплея, `onClose`/`onError` → звук и геймплей назад
- **Проверки:** `tsc --noEmit` — 0 ошибок; `expo export --platform web` — успешно. Детерминированный прогон с фейковым `YaGames`, вставленным в экспорт перед бандлом, в iframe (эмуляция платформы): лог `init → ready`; вход в «Алфавит» → `start`; `game_api_pause` → `stop`, `game_api_resume` → `start`; возврат в меню → `stop`; клик 🎬 «Посмотреть видео, получить 5 звёзд» → `ad:rewarded` (значит, пошёл реальный путь SDK, а не заглушка) и звёзды 1 → 6. Вне iframe: `YaGames` отсутствует, запросов SDK ноль, консоль чистая (только штатное предупреждение RN Animated)

### Облачные сохранения прогресса — Яндекс `player.setData` (2026-10-22)

- **Проблема:** весь прогресс (звёзды, изученные буквы, альбом змейки, мозаика, достижения, рекорды) жил только в AsyncStorage, то есть в браузере. Смена устройства или очистка кэша = полная потеря, для детской игры это больно
- **`src/utils/cloudSave.ts`:** в облаке один ключ `alphabet_progress` = `{ v, savedAt, data }`, где `data` — все локальные `@alphabet_*` (кроме служебного `@alphabet_cloud_synced_at`). Лимиты платформы учтены: 200 КБ на игрока (снимок больше 150 КБ не отправляется), `setData` ≤100 запросов / 5 мин
- **Правила при старте:** локальная память пуста → забираем облако (новое устройство); `cloud.savedAt > syncedAt` → в облаке играли позже, чем мы сохраняли (другое устройство) → забираем облако; иначе отправляем локальное состояние наверх
- **Дальше:** раз в 60 с и при уходе со вкладки — сравнение снимка с последним отправленным, отправка только изменений (`flush: true`). Без изменений — ни одного сетевого запроса
- **Бутстрап до первого экрана** (в `_layout`, параллельно со звуком): иначе меню показало бы нули, а прогресс приехал бы позже и сам не перерисовался. Внутри таймауты по 2,5 с — без сети/вне Яндекса игра стартует как раньше. `markGameReady()` уходит после бутстрапа
- **Сбросы** (`resetAllProgress`, `resetStars`, `resetBestScores`, `resetSnakeProgress`, `resetMosaicProgress`) теперь зовут `scheduleCloudSync()` — иначе облако вернуло бы удалённый прогресс
- **`getPlayer()` кэшируется** (`getYandexPlayer()`): платформа разрешает 20 запросов за 5 минут, без кэша каждая синхронизация тратила бы лимит
- **Проверки:** `tsc --noEmit` — 0 ошибок; детерминированный прогон с фейковым SDK (реальные `setData`/`getData` в памяти) в iframe, 5 сценариев: **(A)** новое устройство, в облаке 42 ⭐ → локально 42 (+1 за ежедневную серию = 43), лог `init → getPlayer → getData → ready`, отправки нет; **(B)** локально 43, в облаке устаревшие 7 → `setData:flush`, облако 43; **(C)** звезда изменена на 99 + уход со вкладки → `setData:flush`, облако 99; **(D)** ключ удалён (сброс) → снимок уходит без звезды; **(E)** чистое устройство без облака → ни одной отправки. Во всех сценариях ровно один `getPlayer` за сессию
- Вне Яндекс Игр (нативный билд, локальный запуск) весь модуль молча выключается — поведение не изменилось

### ESLint снова работает — `npm.cmd run lint` (2026-10-22)

- Поставил `eslint` 9 и `eslint-config-expo` (SDK-совместимые версии, в `devDependencies`) и создал `eslint.config.js` (flat config — формат Expo с SDK 53)
- Первый прогон дал 415 замечаний, из них 362 — правила React Compiler (`react-hooks/refs`, `immutability`, `purity`). Они ругаются на штатный код: `sharedValue.value = …` в Reanimated 4 и `Animated.Value` в `useRef`. Компилятор в проекте не включён, поэтому эти правила **выключены осознанно** (комментарий с причинами — прямо в конфиге), а `set-state-in-effect` оставлено предупреждением
- Убрал три настоящие мелочи: мёртвый импорт `reportError` в `ads.ts`, устаревший `eslint-disable` в `sharedStyles.ts`, неиспользуемый `catch (e)` в `orientation.ts`. `scripts/` и `.agents/` — в игноре (Node/CommonJS, не приложение)
- Итог: **0 ошибок, 51 предупреждение**, код выхода 0. Предупреждения оставлены как карта для уборки: 30 неиспользуемых переменных/импортов, 13 `exhaustive-deps`, 6 `set-state-in-effect`, 3 `Array<T>`
- `npm.cmd run lint` идёт ~50 с, поэтому в `npm.cmd run check` не входит — тот остаётся быстрым (tsc + окружение)
- `AGENTS.md`: команда добавлена в список, пункт «`expo lint` падает» убран из известных проблем

## ✅ Что сделано за 2026-10-24

### `study.tsx` — сетка больше не наезжает на фильтры и кнопки (2026-10-24)

- **Причина бага:** `gridH` считался как `height − topBar − отступы`, без высот `FilterBar` и блока «Повторить / Стих / Показать все». Ячейки выходили крупнее доступного места, а `contentWrapper` без `overflow` выпускал сетку вверх — поверх кнопок (скриншот пользователя)
- **Header block:** `FilterBar` и кнопки собраны в один `View` (`styles.headerBlock`, `zIndex: 10`) сразу под topBar: `paddingTop: r.s(4)`, `gap: r.s(6)`, `paddingBottom: r.s(4)`, ширина `contentMaxW`. Двойные отступы убраны: в `FilterBar` передаётся `paddingH: 0`, у `controlButtons` удалены `paddingHorizontal`/`paddingBottom`
- **Замеры вместо констант:** высоты пишутся в `filterBarHRef`/`controlsHRef` из `onLayout`; один `setState`-толчок (`bumpHeaderLayout`) пересчитывает `gridH` после замера. Дефолты (`r.s(40/48)` и `r.s(48/56)`) живут ровно один кадр
- **`gridH` вычитает `headerBlockH`** (плюс `paddingV×2`, баннер, `r.s(8)` запас), ячейка ограничена по высоте
- **Адаптивные колонки:** если при базовом числе колонок ячейка не влезает даже в `MIN_CELL` (телефон в landscape, высота 320), число колонок увеличивается (до 13) — рядов меньше, ячейки крупнее. На вебе 1024×768 / 1792×880 остаётся 7 колонок
- **Гарантия:** `contentWrapper`, `content`, `lettersColumn` — `overflow: 'hidden'`, у колонки `flexShrink: 1`. Даже при округлениях/смене высоты шапки сетка физически не рисуется поверх header
- **Подсказки не обрезаются:** `FirstUseHint` перенесены на уровень `root`, координаты считаются через `measureInWindow` от `root`/`grid`/обёртки карточки — иначе новый overflow срезал бы 👇 у верхнего ряда
- **Welcome-видео** ушло под header по z-index (`5` против `10`): фильтры и кнопки всегда сверху; позиция, размер и автоскрытие 6,3 с не менялись
- **Проверки:** `tsc` — в `study.tsx` ошибок нет (в проекте остаётся чужая: `src/components/snake/Joystick.tsx` не найден); ESLint по файлу — те же 4 старых предупреждения, новых нет. Геометрия проверена в веб-сборке через iframe-вьюпорты 1792×880, 1024×768, 900×520, 768×1024, 568×320, 320×568: сетка нигде не пересекает кнопки, фильтры не «прыгают», ячейки не выходят за `lettersColumn`. Функционально проверены фильтры, нажатие буквы (озвучка/слово/звезда), «Показать все»/«Стоп», обе подсказки
- **Нативные ветки посчитаны симуляцией** (эмулятора/устройства на машине нет): 844×390 — ячейка 46, 932×430 — 53, планшет 1024×768 — 60, планшет 768×1024 — 38 (по ширине, как и раньше). iPhone SE 568×320 (landscape) — 34 (9 в ряд, 4 ряда): 40 px при высоте 320 физически не влезают, поэтому ячейка уменьшается, а тап-зона добирается `hitSlop` до 44

### `build-word.tsx` — кнопки победы справа от карточки (2026-10-24)

- **Было:** на празднике «Далее ➡» стояла **над** карточкой (`nextButtonRow`), «🎵 Стих» — **под** ней (`verseButton`, `marginTop: r.s(10)`); колонка занимала ~275 px по высоте, на низких экранах карточка выдавливалась за пределы `emojiArea` (сильнее всего в landscape 320 px)
- **Стало:** карточка и кнопки — в одном `styles.winRow` (`flexDirection: 'row'`, `alignItems: 'center'`, `gap: r.s(10)`, `paddingHorizontal: r.s(12)`, `maxWidth: contentMaxWidth`). Слева `winCardColumn` (карточка + 🏆-бейдж), справа `winButtonsColumn` («🎵 Стих» сверху, «Далее ➡» снизу). Высота строки = высоте карточки, кнопки больше не съедают вертикаль
- **Breakpoint `canFitSide = r.width >= 360`:** на iPhone SE (320) — компактный fallback `styles.winButtonsRowCompact`: обе кнопки **в одну строку под карточкой** (gap `r.s(8)`, высота 44). На 360 px строка влезает с запасом 7 px — проверено замером
- **Стили:** `sideButton` (белая, обводка `accentGold`, `radiusLg`, `shadowSm`) + `sideButtonPrimary` (`accentGreen`, `shadowMd`) — как «Далее» в «Мозаике». Размеры: `minHeight` 44/48 (тап-зона не меньше 44), `minWidth` 112/150, шрифт 14/16/20 по `r.s`. Старые `verseButton*`/`nextButton*`/`nextButtonRow` удалены — дублей нет
- **Появление:** `sideButtonsEnter` (Reanimated) — `withSpring` с выездом `translateX 20` справа (на узком экране — `translateY 12` снизу); при `reduceMotion` значение сразу 1, без анимации. Пульс «🎵 Стих» (`versePulse`, 3 раза) сохранён
- **Золотой бейдж** больше не висит на `top: 59` от `emojiArea` (был привязан к старой кнопке «Далее» и на landscape ложился поверх эмодзи) — теперь `goldBadgeRow` абсолютный внутри `winCardColumn` (`top: -30`), всегда над карточкой
- **Логика не тронута:** `celebratingRef`/`celebrating`, комбо 🔥, золотое слово (+2 ⭐), конфетти, вспышка, полёт звезды и слога, 30-секундная страховка; «Далее» → `dealWord(pickNextWord(...))` (вынесено в `handleNextWord`), «🎵 Стих» → `Speech.speak(word.verse)`. `a11y`: `accessibilityRole="button"` + метки «Послушать стих про слово» / «Следующее слово»
- **Проверки:** `tsc` — ошибок в `build-word.tsx` нет (в проекте остаётся чужая: `src/components/snake/Joystick.tsx` не найден); ESLint по файлу — 0 ошибок, 1 старое предупреждение (`set-state-in-effect` в подсказке). Геометрия замерена в веб-сборке через iframe-вьюпорты: 320×568 — fallback, кнопки в ряд (72…248) под карточкой, переполнения нет; 360×640 / 390×844 — колонка справа (x = 225…353 при 360; карточка 27…197), без скролла и обрезки; 768×1024 и 1024×768 — колонка справа (150×48), блок по центру, маскот не задет; 568×320 — кнопки справа, маскот не перекрывают (карточка в 320 px высоты не влезала — исправлено отдельной правкой 2026-10-24, см. ниже). Функционально: «Далее» раздаёт новое слово (АРБУЗ → РАКЕТА, слоты пустеют, кнопки исчезают), «🎵 Стих» читает стих и не сбрасывает карточку
- **Ограничение среды:** в автоматизированном браузере `requestAnimationFrame` приторможен, поэтому Reanimated-анимации (появление кнопок, масштаб карточки) остаются в стартовом кадре — замерялась геометрия layout-боксов; на устройстве анимации идут штатно

### `mosaic.tsx` — этап 1: холст крупнее, лоток компактнее (2026-10-24)

- **Было:** холст жёстко `min(W·0.62, H·0.5)`, куски в лотке — 44…80 px, лоток занимал половину экрана. На телефоне картинка выглядела мелкой
- **Стало (`computeMosaicLayout`):** потолок холста `min(H·0.68, W·0.98, minCell·level·5)`, поиск вниз шагом 4 px до первого влезающего варианта. Куски — доля ячейки `0.72 → 0.62 → 0.55`: сначала ужимаем лоток, и только если не помогло — холст. Итог по замерам: iPhone SE 2×2/3×3/4×4 — холст 290 (91 % ширины), iPhone 13 — 358, iPad 3×3 — 619, Web 1280 — 436. Snap-скейл на 2×2 iPhone 13: 179/79 ≈ 2,26× (по спеке допустимо)
- **`availH` на экране** теперь вычитает вертикальные отступы `content` (`SIZES.paddingSm * 2`) — иначе на SE холст + лоток вылезали за экран
- **Ряды лотка выравниваются** (`ceil(count / rows)` вместо «3+1»); для 2×2/3×3 есть попытка уместить всё в один ряд, если кусок теряет не больше 15 %
- **Проверки:** числовая таблица по 10 конфигурациям (SE/SE-landscape/iPhone 13/Max/iPad портрет+ландшафт/Web 1280/1920/390) — все уровни влезают, `tsc` и ESLint чисто. В веб-сборке (iframe-вьюпорты 320×568, 390×844, 568×320, 768×1024) замерены реальные боксы: переполнения нет, холст не наезжает на лоток

### `mosaic.tsx` — этап 2: настоящие пазловые кусочки (2026-10-24)

- **Новый файл `src/utils/mosaicPath.ts`:** `generatePiecePath(row, col, level, size)` — детерминированная форма (только целочисленный хеш `a·73856093 ^ b·19349663 ^ c·83492791`, без `Math.random`). Внутреннее ребро описывается один раз на границу: `right = edgeV(row,col)`, `left = invert(edgeV(row,col-1))`, `bottom = edgeH(row,col)`, `top = invert(edgeH(row-1,col))`, внешние рёбра картинки — `flat`. Выступы — кубическая Безье `C`, контрольные точки `4/3` от глубины (у Безье «горб» = 3/4 смещения), поэтому глубина ровно `0.2·size`, ширина `0.35·size`
- **`PieceFace` на `react-native-svg`:** `<Defs><ClipPath><Path/></ClipPath></Defs>` + `<SvgImage clipPath="url(#…)" href={source}>` в координатах всего пазла (`x = tab − col·size`, `y = tab − row·size`, `size·n`, `preserveAspectRatio="none"`). Под выступом лежат пиксели соседней ячейки — при сборке швов не видно. Проверено, что на вебе `href={require()}` резолвится (`resolveAssetUri`), картинки грузятся (1024×1024), а `clip-path` режет и живопись, и hit-testing
- **Геометрия контейнеров:** хост кусочка остаётся ровно `pieceSize` (по нему `measureInWindow` и центр в `onDragDrop`), выступы рисуются в дочернем боксе `size + 2·tab` со сдвигом `−tab` — математика drag/snap не менялась. На холсте контейнер ячейки — `size + 2·tab` с `left = x − tab`
- **Пустые ячейки** — пунктирный контур формой пазла (`CellShape`: заливка `mosaicCellFill`, штрих `mosaicCellBorder`), подсказка — `mosaicHintGlow` + сплошной `accentGold`, вспышка при попадании — та же форма цветом `flashWhite`. На положенных кусочках обводки нет — картинка собирается без швов
- **Лоток:** `gap` = глубина выступа (`ceil(piece·0.2)`, не меньше 4) — иначе выступ соседа наезжал на кусок рядом; у лотка `paddingVertical: tabDepthFor(pieceSize)`, а высота в раскладке включает `2·tab` — выступы верхнего/нижнего ряда больше не задевают холст и не обрезаются
- **Квадратные подложки убраны** (`backgroundColor`, `boxShadow`, `borderRadius` у лотка и летящего кусочка): под пазловой формой они читались как «плитка». Вместо них — тонкий контур `mosaicCellBorder`, у подсказки — `accentGold`. Новые цвета не вводились, всё на токенах `APP_THEME`
- **Проверки:** `tsc` — в файлах мозаики ошибок нет (в проекте остаётся чужая: `src/components/snake/Joystick.tsx` не найден); ESLint по трём файлам — чисто. Численно (Node 24 импортирует `mosaicPath.ts` напрямую): сумма площадей кусочков точно равна `size²·level²` для 2×2/3×3/4×4 и точки стыков совпадают — выступы и впадины компенсируются без зазоров. В браузере: `clipPath` в DOM, `image` с `clip-path`, сравнение `elementFromPoint` с `Path2D` — вне формы `image` не хитается; клик по 💡 красит нужный кусочек и ячейку в золото, остальные остаются пунктиром; вьюпорты 320×568 (4×4 — холст 266, куски 36, 3 ряда), 390×844, 568×320 (холст 176, лоток 2 ряда) — переполнения нет, лоток не наезжает на холст
- **Ограничение среды:** реальный drag в автоматизированном браузере не воспроизвести (RNGH слушает pointer-события с захватом указателя, синтетические не принимает) — сборка кусочка проверена логикой и замерами, финальный прогон пальцем нужен на устройстве. Нативных симуляторов на машине нет

### `mosaic.tsx` — ревизия после правок: лоток, вход на экран, раскладка (2026-10-24)

Разбор подтвердил **8 замечаний (6 приняты, 2 оказались ложными)** и добавил 3 своих.

- **`gap` лотка был вдвое меньше нужного (главный визуальный баг).** Запись «этапа 2» выше («`gap` = глубина выступа») неверна: бокс кусочка шире тела на выступ **с каждой** стороны, поэтому соседи сближаются на `2·tabDepth`. Замер: 844×390, 2×2 — `piece 66`, `tab 13.2`, `gap 14`, бокс `92.4` → наложение 12.4 px (по горизонтали тоже). Теперь `gapFor = max(6, ceil(2·tabDepth) + 2)`, а ёмкость ряда считается с поправкой `−2·tabDepth` (иначе крайние выступы вылезали за `paddingH`). Цена: куски в лотке кое-где на 15–20 % мельче (844×390 2×2: 66 → 52; планшет 2×2: 80 без изменений)
- **Залипший drag после ухода с экрана.** `cleanup` у `useFocusEffect` теперь снимает `dragLock`/`dragLockJsRef`/`dropTokenRef`/`pieceStartRef`, обнуляет `dragTX/TY/Scale` и очищает `drag`/`hintId` (setState в cleanup безопасен: при blur компонент ещё жив, при unmount React 18 не ругается). Смена вкладки без blur (веб) этой правкой не покрыта — отдельный риск, если появится жалоба
- **Прыжок холста на входе.** `level` инициализировался `2`, сохранённый приходил из AsyncStorage → каждый вход на 3×3/4×4 рисовал 2×2 и тут же перестраивался. Добавлен `progressLoaded`: холст/лоток и 💡/🔄 рендерятся только после чтения прогресса. Заодно ушло мигание кнопок на онбординге (было: `onboarding=false` в первом кадре → кнопки видны → прячутся)
- **«Далее ➡» на карточке победы:** белый на `accentGreen` = 2.01:1 (ниже AA) → `textDark` = 6.30:1
- **Fallback раскладки:** `board = max(minCell·level, …)` игнорировал высоту лотка — 4×4 на 568×320 давал переполнение 14 px. Теперь `board = max(minCell, min(boardFloor, W, H − trayH))`
- **a11y:** `BoardCell` — `accessible` + `accessibilityRole="image"` (один `accessibilityLabel` без `accessible` VoiceOver не читает; проверено в вебе: `role="img"`)
- **`useMemo(plan)`:** `useResponsive()` отдаёт новый объект `r` на каждый рендер — раскладка пересчитывалась при любом `setState`. Зависимости заменены на примитивы (`isSmall/isTablet/isWeb`)
- **Ложные тревоги:** (1) вложенные `TouchableOpacity` на карточке победы — двойного `onPress` нет: в `react-native-web` `PressResponder.onClick` безусловно делает `stopPropagation` и вызывает `onPress` только у первого предка цели (остаётся лишь формальная a11y-вложенность `role=button` в `role=button`, решено не трогать); (2) «утечка» `pieceViewsRef` — ключ = `piece.id` из `0…level²−1`, записей максимум 16
- **Проверки:** `tsc` — в файлах мозаики ошибок нет (в проекте остаётся чужая: `src/components/snake/Joystick.tsx` не найден); ESLint по трём файлам — 0. Численная таблица 18 конфигураций (6 экранов × 2×2/3×3/4×4) по реальной `computeMosaicLayout`: переполнений по высоте/ширине нет, `2·tabDepth ≤ gap` везде. В веб-сборке (1000×700): 2×2 — боксы лотка `123.2` px с шагом 126 (**зазор 2.8 px**, наложения выступов нет), ячейки холста — `role="img"`; после подстановки `@alphabet_mosaic_level=4` и перезагрузки — 16 ячеек по 127 px и 16 кусков по 69 px (13 + 3), 💡/🔄 на месте (онбординг снят), консоль без ошибок мозаики. Drag синтетикой не воспроизводится: в автоматизированном браузере приторможен `requestAnimationFrame` — финальный прогон пальцем на устройстве


### Звук — движок больше не может дать белый экран (2026-10-24)

- **Причина:** `import { AudioContext } from 'react-native-audio-api'` был статическим, то есть выполнялся при загрузке бандла. Если нативного модуля нет (Expo Go, сборка без prebuild, браузер без Web Audio), падал весь бандл — белый экран вместо игры без звука: `try/catch` внутри `initAudio()` до этого места не добирался
- **Стало:** типы — `import type` (Babel стирает), сам модуль подгружается лениво в `loadAudioContextCtor()` (`require` внутри `try/catch`). Модуля нет → `failed = true`, `playSound`/`playLoop` молча выходят; остальной код (буферы, очередь первого тапа, паузы) не менялся
- **Проверки:** `tsc` — в файле ошибок нет; ESLint по файлам правки — 0 ошибок и 0 предупреждений (`require` помечен `eslint-disable-next-line` с причиной). Веб-сборка пакета на месте (`lib/**/*.web.js`), поэтому ленивый `require` резолвится и на web, и на native

### «Сбросить весь прогресс» — теперь действительно весь (2026-10-24)

- **Было:** `resetAllProgress()` удалял только `@alphabet_stars`, `@alphabet_streak`, `@alphabet_achievements`, `@alphabet_best`. Изученные буквы, подсказки, коллекция эмодзи, режим малышей, альбом/уровень/бейджи змейки, прогресс мозаики и покупки за звёзды оставались — хотя диалог обещал «весь прогресс»
- **Стало:** функция берёт `AsyncStorage.getAllKeys()` и стирает все `@alphabet_*`, кроме `RESET_KEEP_KEYS` — родительских предпочтений (`@alphabet_settings` со звуком/сложностью/подсказками, `@alphabet_snake_parent`, `@alphabet_snake_skin`, `@alphabet_match3_tile_mode`, `@alphabet_memory_mode`) и служебного `@alphabet_cloud_synced_at`. Забыть новый ключ больше нельзя: прогресс попадает в сброс автоматически, а ключ-настройку надо явно внести в список
- **Облако:** порядок прежний — очистка → `markResetAt()` → `scheduleCloudSync()`; метка сброса новее облачного `savedAt`, поэтому другое устройство не вернёт удалённое
- **UI:** текст подтверждения перечисляет, что именно удаляется; после сброса обнуляется и блок «Мозаика» на экране (`setMosaic(DEFAULT_MOSAIC_PROGRESS)`) — раньше там оставался старый уровень
- **Тесты:** в `storage.test.ts` два кейса — стирает прогресс всех игр и сохраняет настройки; пишет `@alphabet_reset_at` после очистки. `jest src/utils/storage.test.ts src/utils/cloudSave.test.ts` — 10/10


### Мобильный веб: двойной тап не зумит, свайп не перезагружает (2026-10-24)

- **Было:** viewport без `maximum-scale`/`user-scalable`, в `<style>` не было мобильных запретов. Ребёнок жмёт постоянно → двойной тап масштабировал страницу (вернуть масштаб пинчем он не умеет), свайп вниз у кромки вызывал pull-to-refresh Chrome (перезагрузка посреди раунда), долгий тап открывал системное меню выделения текста поверх игры
- **Стало (`+html.tsx`):** `maximum-scale=1, user-scalable=no` + инлайновый `<style>` с `overscroll-behavior: none`, `touch-action: manipulation`, `-webkit-user-select`/`user-select: none`, `-webkit-touch-callout: none`, `-webkit-tap-highlight-color: transparent`. Для `input, textarea` возвращён `user-select: text` — иначе на iOS в поле ответа родительской зоны не поставить курсор
- **Проверки:** в собранном `index.html` новые мета и стили на месте; в браузере на `/` вычисленные стили `touchAction=manipulation`, `overscrollBehavior=none`, `userSelect=none`, `tapHighlight=rgba(0,0,0,0)`; на `/parents` у `input` — `user-select: text`. Консоль чистая (только известное предупреждение RNW про `useNativeDriver`). Зум и pull-to-refresh — жесты пальцем, в десктопном браузере не воспроизводятся: финальная проверка на телефоне

### «УТЁНОК» — слоги складывались в «УТЕНОК» (2026-10-24)

- **Причина:** слово пишется через Ё (`text: 'УТЁНОК'`, стих «Утёнок за мамой…»), а слоги были `У + ТЕ + НОК` — собранное слово читалось без Ё. Ребёнок складывает одно, а рядом видит другое написание
- **Стало:** `{ text: 'ТЁ', sound: 'тё' }`. Проверено скриптом по всем 89 словам (`BUILD_WORDS_EASY + BUILD_WORDS`): `syllables.join('') === text` — 0 расхождений, слов с Ё без Ё в слогах — 0 (было одно)
- **Не тронуто:** в `data/alphabet.ts:107` для буквы У слово записано как «Утенок» — это отдельная строка и другая озвучка (study); оставлено на решение владельца

### `game.tsx` — один ответ на раунд (2026-10-24)

- **Было:** `handleChoice` не блокировался. Второй тап по кнопке, пока 1,2 с висела реакция на верный ответ, добавлял очки и стрик **второй раз**, писал завышенный рекорд «серии» в трофеи и ставил второй таймер нового раунда — раунд мог перескочить через слово. Таймеры были «сырыми» `setTimeout` без очистки: уход с экрана посреди паузы оставлял `setRound` в полёте, а `pressedRight` — подсвеченным на новом раунде
- **Стало:** `answerLockRef` — `if (answerLockRef.current) return` в начале обработчика. Снимается в таймере нового раунда; на ошибке сразу (раунд не меняется, счётчик «3 ошибки → подсказка» тикает как раньше)
- **Таймеры:** `roundTimerRef`/`wrongTimerRef` (по одному, без массивов) вместо безымянных `setTimeout`; чистятся в `cleanup` `useFocusEffect` вместе с `pressedRight`/`pressedWrong`/`correctWord`
- **Устойчивость:** таймер раунда ставится **до** `await updateBestScore/addStars` — даже если запись звёзд упадёт, раунд сменится и блокировка снимется (раньше при ошибке сохранения раунд зависал навсегда)
- **Проверки:** `tsc` — в файле ошибок нет (в проекте остаётся чужая: `src/components/snake/Joystick.tsx` не найден); ESLint по файлу — те же старые предупреждения (`router`/`totalStars`/`backBtnSize`), новых нет

### Контраст: белый текст на акцентах заменён на тёмный (2026-10-24)

- **Новый токен `textOnAccent: '#1F1F1F'`** в `APP_THEME` (hex — только в `theme.ts`): 4.5–8.2:1 на средних акцентах, где белый давал 1.9–3.7:1
- **Исправлено:** бейдж «золотое слово» (`build-word`, белый на `goldBright` — 1.63:1 → `textDark` 7.75:1); бейдж комбо (белый на `accentOrange` — 1.94 → `textDark` 6.5); кнопки study «Повторить» (синяя 2.95), «Показать все» (фиолетовая 3.65), «Стих» (зелёная 2.01), «Стоп» (красная 2.78) → `textOnAccent` (5.59 / 4.52 / 8.19 / 5.94); `RhymeModal` «Закрыть» (3.65 → 4.52); `PremiumLockModal` заголовок и подпись кнопки «Посмотреть видео» (3.65, у подписи ещё и `opacity: 0.9` → 4.52 без прозрачности); `CollectionModal` «Закрыть» (синяя, 2.95 → 5.59)
- **Не тронуто:** строка прогресса в `SnakeTopBar` (`textSecondary` #6E6E6E) — она живёт на общем градиенте, а не на золотой/зелёной подложке; замер «2.94/2.53» из ревизии не подтвердился, менять вслепую не стали
- **Тесты:** `theme.test.ts` расширен — `textOnAccent` обязан читаться на 6 акцентах (`accentBlue/Purple/Red/Green/Orange/goldBright`), `textDark` — на золоте и оранжевом. `jest` — 24 теста в 4 наборах, все зелёные

### Озвучка теперь подчиняется тумблеру «Включить озвучку» (2026-10-24)

- **Было:** тумблер в родзоне подписан «Включить озвучку / Голос читает буквы и слова», но `soundEnabled` глушил только эффекты и вибрацию: 93 вызова `Speech.speak` в 15 файлах продолжали говорить. Настройка врала
- **Стало:** новый `src/utils/speech.ts` — обёртка с тем же API (`Speech.speak` / `Speech.stop`). `speak` выходит, если озвучка выключена; `stop()` работает всегда (прервать уже начатую фразу нужно и в тишине — уход с экрана, реклама, пауза платформы). Проверка синхронная: кэш настроек (`isSoundEnabled`) прогревается в `_layout` до первого экрана и обновляется на фокусе экранов
- **Диф минимальный:** в 15 файлах заменена только строка импорта (`import { Speech } from '../utils/speech'`), ни один вызов не менялся. `utils/yandex.ts` оставлен на `expo-speech` — там только `stop()` при паузе платформы, гейт не нужен
- **UI:** `parents.tsx` при выключении тумблера обрывает текущую фразу (`Speech.stop()`), чтобы голос не дочитывал после «выкл»
- **Проверки:** `tsc` — ошибок нет (кроме чужой `SnakeControls`); ESLint по 22 затронутым файлам — 0 ошибок, 40 старых предупреждений (те же, что были)

### `build-word.tsx` — карточка победы теперь влезает в 320 px (2026-10-24)

- **Замер «до» (веб-сборка, iframe 568×320):** `emojiArea` — 51 px, карточка победы — 172 px. Переполнение 121 px: карточка уходила на 61 px **вверх** (y = −17 при шапке 44 — наезжала на неё) и на 61 px **вниз**, поверх слотов. Это и было «~113 px» из ревизии
- **Причина:** на празднике под карточкой оставались слоты (76 px) и лоток слогов (84 px), хотя все слоги уже использованы, лоток пуст и целиком `disabled`; на вебе ещё 56 px баннера
- **Стало:** на празднике слоты и лоток не рендерятся (`{!celebrating && …}`) — карточка уже показывает эмодзи и всё собранное слово, а слоги в лотке после победы бесполезны. `emojiArea` на 568×320 стал 220 px, карточка 167 px → по 26 px сверху и снизу, `overflowAbove/Below = 0`, шапка не задета
- **Замеры «после»:** 568×320 — area 44…264 (220), winRow 71…237 (167), слотов/лотка нет, `docH = 320` — скролла нет; 320×568 (компактный режим) — area 468, winRow 218 (кнопки в ряд под карточкой) ✓; 912×670 — area 562, winRow 190 по центру ✓
- **Геймплей не тронут:** в игре слоты и лоток на прежних местах (568×320: слоты 95…171, лоток 180…264 — те же боксы, что до правки; 320×568: 238…370 и 378…512). После «Далее» блоки монтируются обратно (`celebrating = false`), `slotRefs`/`buttonRefs` заполняются заново — проверено полным проходом слова после «Далее» (БАБОЧКА: БА → БОЧ → КА, победа снова наступила)
- **Проверки:** `tsc` — в файле ошибок нет (в проекте остаётся чужая `SnakeControls`); ESLint по файлу — 0 ошибок, 1 старое предупреждение

### «Утёнок» — написано через Ё и в «Азбуке» (2026-10-24)

- **Было:** в `data/alphabet.ts:107` слово буквы У записано как «Утенок», хотя в «Собери слово» то же слово — «УТЁНОК» (и стих «Утёнок за мамой…»). Ребёнок видел на карточке буквы написание без Ё
- **Стало:** «Утёнок». Заодно комментарий-карта ассетов в `src/data/snakeWords.ts` и таблица слов в `AUDIO.md`
- **Не менялось:** звук (`у`), картинка `u1.jpg`, порядок вариантов; TTS читает «у, Утёнок» так же мягко

### «Сложность слов» наконец работает (2026-10-24)

- **Было:** настройка родзоны «📖 Сложность слов» (2 / 3 / 4 слога) только сохранялась — её не читала ни одна игра. Родитель ставил галочки, а «Собери слово» раздавало всё подряд из 81 слова (47 двухсложных, 31 трёхсложное, 3 четырёхсложных: ЕДИНОРОГ, ЧЕРЕПАХА, ЯЩЕРИЦА)
- **Стало:** пул «Собери слово» строится из настройки — `indicesForSyllableCounts(counts)` в `src/data/buildWords.ts`. Пустой фильтр или отсутствие подходящих слов → весь пул (игра не остаётся без слов); на экране пул лежит в `poolRef` и `pickNextWord` берёт слова только из него
- **Первое слово — без подмены:** `getCachedSettings()` в `src/utils/storage.ts` — синхронный кэш настроек (греется в `getSettings()` при старте через `loadSoundSettings`). Первое слово выбирается уже из разрешённого пула, поэтому карточка не мигает сменой слова в первом кадре. Кэш обновляют и `saveSettings`, и `getSettings` на фокусе
- **Фокус экрана:** вернулись в игру после смены настройки — пул перечитывается, очередь и список «недавних» слов сбрасываются, а слово вне нового фильтра сразу заменяется подходящим
- **Подпись в родзоне:** «Какие слова использовать в играх со слогами» → «Какие слова раздавать в игре „Собери слово“» (вторая игра со слогами — «Слоги» — собрана только из двухсложных слов, фильтровать там нечего)
- **Проверки (веб-сборка, `localStorage`):** фильтр `[3]` — 6 раздач подряд все трёхсложные; `[4]` — 7 раздач все четырёхсложные (3 слова идут по кругу через fallback `others`); `[2,3]` — только 2 и 3 слога, четвёрок нет; смена настройки на лету с уходом в меню и возвратом применяется (3 слота вместо 4); консоль чистая
- **Тесты:** новый `src/data/buildWords.test.ts` — фильтры 2/3/4, объединение значений, fallback на весь пул при пустом/неподходящем фильтре, целостность данных (склейка слогов = слово, есть эмодзи, нет дублей). Всего 32 теста, все проходят

### Голос замолкает, когда вкладка ушла в фон (2026-10-24)

- **Было:** эффекты глушились по `AppState` (`pauseAudio('hidden')` в `audioEngine`), а TTS жил отдельно и продолжал читать: ребёнок уходил на другую вкладку (или сворачивал приложение) и возвращался к середине давно закончившегося задания
- **Стало:** `initSpeechLifecycle()` в `src/utils/speech.ts` — подписка на `AppState`, при любом состоянии кроме `active` зовёт `ExpoSpeech.stop()`. Ставится один раз из `_layout` **синхронно, до `await`** старта (иначе при упавшем чтении сохранений подписки бы не было). Возврат во вкладку голос не возобновляет: фраза короткая, а новую букву/слово ребёнок выберет сам
- **Важно:** это не заменяет тумблер «Включить озвучку» — `speak` по-прежнему режется в обёртке, а `stop` работает всегда
- **Проверка (веб-сборка, `/study`, счётчики `speechSynthesis`):** тап по «Буква А» → `speak=1`; подменил `document.visibilityState` на `hidden` + `visibilitychange` (так это видит react-native-web) → `cancel` 1 → 2, голос оборван; вернул `visible` и тапнул «Буква Б» → `speak` 1 → 3, озвучка снова работает. Консоль чистая
- **Проверки:** `tsc` — в файлах ошибок нет (в проекте остаётся чужая `SnakeControls`); ESLint по `speech.ts` и `_layout.tsx` — чисто; `jest` — 32/32

### «Азбука»: тап-зоны не налезают на соседнюю букву (2026-10-24)

- **Было:** `hitSlop = ceil((44 − cellSize) / 2)` без ограничения. На тесном экране расширение перекрывало соседей: замер в веб-сборке 640×360 — ячейка 19 px, зазор 10 px, hitSlop 13 → зона выходила на 16 px за границу, то есть на половину ячейки. RN отдаёт касание тому, кто нарисован позже, поэтому тап у правого края «А» мог открыть «Б»
- **Стало:** `hitSlopFor(cellSize, gap, minTarget = 44)` в `src/utils/responsive.ts` — нужное расширение ограничено половиной зазора (`2·hitSlop ≤ gap`). Зоны соседей стыкуются вплотную: дыр нет, наложений нет. В `study.tsx` просто `hitSlopFor(cellSize, gap, MIN_TAP)`
- **Замеры (веб-сборка, iframe-вьюпорты):**

| вьюпорт | ячейка | зазор | было | перекрытие | стало | перекрытие |
|---|---|---|---|---|---|---|
| 640×360 | 19 | 10 | 13 | **16 px** | 5 | 0 |
| 1280×720 | 74 | 10 | 0 | 0 | 0 | 0 |

- **Цена:** на тесном экране эффективная цель = ячейка + зазор (вся площадь сетки тапабельна), но не 44 px. Это осознанно: попасть в глиф ребёнку проще, чем отменить «не ту букву»
- **К сведению (не трогал):** на 568×320 в вебе сетка «Азбуки» сама по себе ~6–7 px (карточка и шапка съедают высоту) — там вопрос не в hitSlop, а в раскладке; на 640×360 ячейка уже 19 px. Отдельная задача, если понадобится
- **Тесты:** новый `src/utils/responsive.test.ts` — расширение до 44 при широком зазоре, упор в половину зазора на тесном, ноль для крупных ячеек, дробные зазоры, инвариант `2·hitSlop ≤ gap` по сетке размеров. Всего 38 тестов, все проходят
- **Проверки:** `tsc` — в файлах ошибок нет (в проекте остаётся чужая `SnakeControls`); ESLint по `responsive.ts`, тесту и `study.tsx` — 0 ошибок

### «Азбука» на низких экранах: ячеек 6 px больше нет (2026-10-26)

- **Найдено при замерах hitSlop:** на 568×320 в вебе сетка «Азбуки» была почти невидима — ячейка **6 px**. Разбор: высота 320, из неё шапка (topBar 44 + фильтры/кнопки ~100), отступы контента 24, баннер 56, веб-запас 24 и служебные 7 — на сетку оставалось ~90 px на 4 ряда. На 640×360 было 19 px
- **Стало:** режим `tightH = r.height < 370` — убирается только «воздух»: вертикальные отступы шапки (`headerPadTop/Bottom` → 0, `headerGap` → 2), нижний отступ контента (`paddingV` 12 → 3) и веб-запас 24 px. Размеры кнопок, `MIN_TAP`, `MIN_CELL` и логика колонок не тронуты
- **Замеры (веб-сборка, iframe):**

| вьюпорт | было | стало | рядов × в ряд | сетка (h) | скролл |
|---|---|---|---|---|---|
| 568×320 | 6 | **22** | 3 × 11 | 108 | нет |
| 640×360 | 19 | **26** | 3 × 11 | 148 | нет |
| 667×375 | 24 | 24 (не tight) | 3 × 11 | 145 | нет |
| 1280×720 | 74 | 74 (не tight) | 4 × 8 | 467 | нет |

- **Функционально на 568×320:** фильтры работают и пересобирают сетку — «Все» 33 ячейки по 22 px, «Гласные» 10 по 39 px, «Согласные» 23 по 23 px, возврат на «Все» 33 по 22 px; тап по букве открывает карточку; шапка и сетка не пересекаются (кнопки кончаются на 153, сетка начинается с 153)
- **Не делалось:** пагинация или скролл сетки. На 320–360 px высоты 33 буквы физически не встают крупно — это следующий шаг, если понадобится (нужна навигация по страницам, а не «воздух»)
- **Проверки:** `tsc` — в файлах ошибок нет (в проекте остаётся чужая `SnakeControls`); ESLint по `study.tsx` — 0 ошибок; `jest` — 38/38; сборка и замеры на собранном бандле, консоль чистая


## ✅ Что сделано за 2026-10-26 — третье ревью, «волна 0»

Третье сквозное ревью (8 этапов: верификация фиксов, целостность данных, аудит монолитов, путь пользователя, производительность, доступность, релиз, сводка) — только отчёт, без правок кода. Из отчёта взята «волна 0»: то, что блокирует публикацию и не требует решений владельца.

### 1. `SnakeControls.tsx` удалён — `tsc` снова зелёный (2026-10-26)

- **Было:** `src/components/snake/SnakeControls.tsx` импортировал несуществующий `./Joystick` — единственная ошибка `tsc --noEmit` в проекте. Из-за неё `npm.cmd run check` был красным всегда, и к этому привыкли. Файл нигде не использовался (проверено поиском по `src`: только само-ссылки)
- **Стало:** файл удалён; `tsc --noEmit` — пустой вывод; `npm.cmd run lint` — 0 ошибок, 47 предупреждений (было 50 — ушли 3 из удалённого файла)

### 2. `parents.tsx` — системный `Alert` заменён на детский диалог (2026-10-26)

- **Проблема:** в `react-native-web` `Alert.alert` — пустая заглушка (`class Alert { static alert() {} }`, проверено в `node_modules/react-native-web/dist/exports/Alert/index.js`). То есть на вебе (главная площадка) родительская зона была мертва: «Неверно» на замке не показывалось (гейт выглядел сломанным), «Сбросить прогресс» и «Сбросить мозаику» не срабатывали, подтверждения не было
- **Стало:** все 5 вызовов → `showKidAlert` из `utils/kidAlert` (крупный текст, большие кнопки, озвучка). «Отмена» — `cancel: true`, «Сбросить» — обычная кнопка. Импорт `Alert` из `react-native` убран

### 3. `trophies.tsx` — сброс звёзд теперь с подтверждением (2026-10-26)

- **Проблема:** кнопка «Сбросить звёзды» в детском экране срабатывала одним тапом: `resetStars()` → `markResetAt` + `scheduleCloudSync`, то есть сброс уходил в облако и затирал прогресс на других устройствах
- **Стало:** `showKidAlert('Сбросить звёзды?', 'Все звёзды обнулятся, а достижения и рекорды останутся.')` с «Отмена»/«Сбросить»

### 4. `yandex.ts` — голос глушится на время рекламы (2026-10-26)

- **Проблема:** `beginAd()` вызывал `pauseAudio('ad')` (эффекты), но не останавливал TTS: он глушился только по событию платформы `game_api_pause`, которое приходит не всегда. Ребёнок мог слышать фразу поверх ролика — это нарушение требования площадки о тишине
- **Стало:** `void Speech.stop()` в `beginAd()` — симметрично обработчику `game_api_pause`

### 5. Документация (2026-10-26)

- `AGENTS.md`: исправлено утверждение «`ios/` и `android/` в проекте нет» (локальная `android/` от prebuild 2026-10-22 существует и стейл: `applicationId 'com.anonymous.AlphabetKids'`, `app_name` латиницей, release на debug-ключе); добавлено правило «диалоги — только `showKidAlert`, никогда `Alert.alert`»; в «Известные проблемы» — контраст палитры букв с замерами
- **Не делалось (нужно решение владельца):** удаление стейл-`android/` + `expo prebuild --clean` + keystore, политика конфиденциальности, волна 1 (палитра букв, сплэш, `PremiumLockModal`, выходы в `trace-letter`/`syllables`, озвучка меню)

- **Проверки:** `tsc --noEmit` — ошибок нет; `npm.cmd run lint` — 0 ошибок, 47 предупреждений


## ✅ Волна 1, пункт 1 — читаемость палитры букв (2026-10-26)

Замер до правки (WCAG, `utils/contrast.ts`): белый текст на `LETTER_COLORS` — 1.73–4.23:1, ни одна из 33 букв не проходит 4.5:1, 22 из 33 ниже 3.0:1. Та же палитра как цвет текста на белом — те же числа (`я` 1.73, `б/з/х/ь` 1.99).

- **`utils/studyColors.ts` — три роли цвета вместо одной.** `LETTER_COLORS` (пастель) — только подложка, текст на ней `APP_THEME.textOnAccent` (3.89–9.50:1); `DARK_LETTER_COLORS` (28 %) — подложка изученной буквы + белый текст (3.33–7.10:1); новая `DEEP_LETTER_COLORS` (50 %) — буква как текст на белом/светлом: 6.12–10.88:1 на белом, ≥4.06:1 на самом тёмном участке градиента шапки (#A8D8FF). Правило и цифры — в шапке файла
- **`snake/WordLetter.tsx`** (слово на белой карточке победы), **`snake/SnakeTopBar.tsx`** («живот» на светлой шапке), **`mosaic.tsx`** (слово победы), **`trace-letter.tsx`** (буква на белой доске) — буква рисуется `DEEP_LETTER_COLORS`
- **`game.tsx`** (механика «Буквы!»), **`match3.tsx`** (режим букв) — буква на пастельной плитке `textOnAccent`: 3.89–9.50:1 вместо 1.73–4.23:1; на вспышках «верно/неверно» тёмная тоже читается (8.19:1 на зелёном, 5.94:1 на красном)
- **`+N ⭐`** в `SnakeWinCard` и `SnakeBonusModal` — число `textPrimary` (8.86:1 вместо 1.73:1), цвет звезды несёт эмодзи
- **Не менялось (нужно решение владельца — меняется вид экранов):** белая буква на пастельной плитке в `components/study/LetterCell.tsx` (главная сетка «Азбуки»: 0 из 33 проходят 4.5:1, 22 — ниже 3.0:1), `memory.tsx` (`cardLetter`/`collectCard`), `build-word.tsx` (`syllableText`/`flyText`)
- **Проверки:** `tsc --noEmit` — ошибок нет; `npm.cmd run lint` — 0 ошибок, 47 предупреждений


## ✅ Волна 1, пункты 2–5 — сплэш, премиум-модалка, тупики, голос меню (2026-10-26)

### 2. Сплэш веб-версии — вместо белого экрана (2026-10-26)

- **Проблема:** до первого кадра — белая страница: бандл один и весит 3.13 МБ, плюс облачный бутстрап до 2.5 с, а `_layout` до `booted` рендерил `null`. На слабом телефоне и в iframe Яндекса это несколько секунд пустоты
- **Стало:** статичный сплэш `#boot-splash` прямо в `+html.tsx` (CSS-only — он виден ещё до загрузки бандла): градиент `BG_GRADIENT`, белая карточка с «А», три прыгающие точки (при `prefers-reduced-motion` — статично). `_layout` снимает его, когда первый экран готов (fade 350 мс + `remove`). Нативная заставка держится до того же момента: `preventAutoHideAsync` на уровне модуля + `hideAsync()` по `booted` (раньше `expo-splash-screen` скрывался на первом рендере, а рендерился `null`)
- **Проверено на собранном `dist`** (статический сервер): сплэш есть в HTML до бандла, после бутстрапа `#boot-splash` в DOM отсутствует; вёрстку смотрели скриншотом. Побочно: `dist/` пересобран (чанк 3.13 МБ — «один чанк» остаётся отдельной задачей)

### 3. `PremiumLockModal` — подтверждение траты и крупный выход (2026-10-26)

- **Проблема:** «Открыть за 30 ⭐» списывало звёзды одним тапом (30 ⭐ — это ~30 заданий), «Позже» была 14 px с тап-зоной ~30 px, а саму модалку ребёнок 2–7 лет не читает — TTS молчал
- **Стало:** перед списанием — `showKidAlert('Отдать 30 ⭐?', …)` с «Отмена»/«Открыть» (на вебе проверено: после «Отмены» звёзды не изменились — 40 → 40); «Позже» — 18 px, `minHeight: 44`; при открытии голос объясняет, что делать, и замолкает при уходе; у всех трёх кнопок `accessibilityRole`/`accessibilityLabel`/`accessibilityState`
- **Осталось:** премиум-гейт стоит только в меню — прямой заход по URL (`/memory`) игру открывает. Ребёнок адрес не наберёт, но для релиза нужен гейт в самом экране (нужно решение владельца: где именно показывать предложение)

### 4. Тупики `trace-letter` и `syllables` (2026-10-26)

- **Проблема:** `trace-letter` показывает «Далее» только при `canSubmit` (обведено ≥10 % буквы) — если у ребёнка не выходит, единственный выход — «Назад» в меню, раунд бросается. В `syllables` единственный путь дальше (если слоги не пройдены) — «Другое →» в 11 px серым
- **Стало:** в шапке обоих экранов кнопка 🔄 44×44 (`hitSlop` 4) с `accessibilityLabel` «Другое задание/слово — пропустить это». За пропуск звёзд не дают. Проверено на вебе: `syllables` СОВА → РЫБА, `trace-letter` Жираф → Гриб, счёт звёзд не изменился

### 5. Главное меню — голос (2026-10-26)

- **Проблема:** меню — единственный экран без озвучки: 11 плиток с названиями, которые ребёнок 2–7 лет не читает
- **Стало:** при первом показе меню за запуск звучит «Привет! Выбери игру» (через `utils/speech`, подчиняется тумблеру; таймер 900 мс, снимается при уходе с экрана)
- **Не делалось осознанно:** озвучивать название игры по тапу — экран-приёмник сам зовёт `Speech.stop()` перед своей фразой, имя обрывалось бы на полуслове


### 6. Код-сплиттинг веб-сборки — маршруты по чанкам (2026-10-26)

- **Проблема:** один JS-чанк на всё приложение — **3 134 088 Б (3.13 МБ)** до интерактивности, при том что на первом экране нужны меню и общий рантайм. Яндекс меряет время до Game Ready, а ребёнок на 3G всё это время видел сплэш
- **Стало:** `app.json` → `plugins` `expo-router` теперь с `asyncRoutes: { "default": false, "web": "production" }` (SDK 57 требует явного включения; на native выключено). Сборка бьётся по маршрутам: `__common` 1.07 МБ + `entry` 1.04 МБ + `_layout` 19 КБ + `index` 33 КБ, экранные чанки приезжают по требованию — `mosaic` 268 КБ, `snake` 115 КБ, `build-word` 77 КБ, `bubbles` 74 КБ, `trace-letter` 61 КБ, `match3` 48 КБ, `study` 43 КБ, остальные 8–31 КБ. Сумма всех чанков — 2.99 МБ (было 3.13 МБ одним файлом)
- **Меню до интерактивности: 2.45 МиБ вместо 3.13 МБ** (замер 2026-10-28: 2515 КБ raw / 581 КБ gzip; рост +1.5 % от замера 2026-10-27 — `build-sentence` и RNSVG в `__common`, см. R4-05, ревью 4); рост с 2.23 МБ — `react-native-svg` переехал в `__common` — известное отклонение, бэклог; `study` со своим чанком — без отдельного замера после переезда
- **Плата и как компенсирована:** свой `SuspenseFallback` с async routes не работает (docs.expo.dev/router/error-handling: «Async routes do not support custom Suspense fallbacks»), то есть первый тап в ещё не скачанный экран показывал бы пустой экран. Поэтому меню после старта греет маршруты `router.prefetch` лесенкой (600 мс + 220 мс на маршрут): к первому тапу все чанки уже в кеше. Проверено в браузере — на экране меню в `performance.getEntriesByType('resource')` появляются чанки всех маршрутов
- **Проверено по собранному `dist`:** меню, `/study`, `/snake`, `/mosaic` (самый тяжёлый чанк), `/bubbles`, `/parents` — открываются и работают; клиентские переходы меню → игра без ошибок; консоль чистая (только известное предупреждение RN-web про `useNativeDriver` и «play() interrupted» от браузера на видео, не связано с нарезкой)

### 7. Конфиг: React Compiler выключен осознанно (2026-10-26)

- **Проблема:** в `app.json` стояло `experiments.reactCompiler: true`, а `AGENTS.md` и комментарий в `eslint.config.js` утверждали обратное («компилятор не включён, поэтому правила `react-hooks/refs`/`immutability`/`purity`/`preserve-manual-memoization`/`use-memo` выключены»). Комментарий вдобавок ссылался на «нет babel-плагина» — а `babel-plugin-react-compiler@1.0.0` установлен (его тянет Expo), и в логе экспорта было `React Compiler enabled`: флаг работал молча
- **Замер перед решением:** с включёнными правилами компилятора линт даёт **373 предупреждения в 40 файлах** — `refs` 267, `immutability` 90, `purity` 12, `preserve-manual-memoization` 3, `use-memo` 1; худшие `match3` 58, `memory` 52, `snake` 38, `missing-letter`/`syllables` по 22. Это ровно те паттерны, на которых написан проект: запись `sharedValue.value = …` (Reanimated), хранение `Animated.Value` в `useRef`, `Math.random()`/`Date.now()` в инициализаторах
- **Стало:** `experiments.reactCompiler: false` (явно, чтобы не включили «на всякий случай»); комментарий в `eslint.config.js` и правило в `AGENTS.md` переписаны на факты — с числами замера и предупреждением, что плагин установлен и флаг включается молча
- **Проверено:** `expo export --platform web --clear` — exit 0, строки `React Compiler enabled` в логе больше нет; меню и переходы (`/study`, `/mosaic`) работают, консоль чистая. **Размер бандла не сравнивался:** параллельно в проект добавлен экран `zaitsev-cubes` (+`data/zaitsevData.ts`, +токены в `theme.ts`), база выросла по этой причине
- **Если компилятор когда-нибудь понадобится:** это отдельная задача — включить флаг, включить 5 правил, разобрать 373 диагностики (или явно их подавить по файлам). В одиночку ни то, ни другое не делается

- **Проверки волны 1 (включая сплиттинг):** `tsc --noEmit` — ошибок нет; `npm.cmd run lint` — 0 ошибок, 47 предупреждений; `expo export --platform web` (в т.ч. с `--clear` после правки `app.json`) — exit 0; прогон в браузере по собранному `dist` — меню, модалка и подтверждение траты звёзд, пропуски в `trace-letter`/`syllables`, `/study`, `/snake`, `/mosaic`, `/bubbles`, `/parents`; консоль чистая (только известное предупреждение RN-web про `useNativeDriver`)

## ✅ Кубики Зайцева — три улучшения (2026-10-26)

### 1. Больше кубиков и раскладка «в разных местах» (`zaitsevData.ts`, `zaitsev-cubes.tsx`)

- **Дистракторы по уровню: 4/6/8** (было 1/2/3) — в лотке 6–11 кубиков (слоги слова + дистракторы). Пул `DISTRACTOR_SYLLABLES` расширен до **48 складов** (10 гласных + 22 твёрдых + 16 мягких), чтобы не выгорал при 8 штуках на раунд
- **Цветовой контраст обязателен:** `pickDistractors()` сначала набирает минимум 2 склада типов, которых нет в слове (ребёнок видит контраст цвета, а не «выбирай из шести синих»). Для слов, покрывающих все 3 типа (УТЁНОК: У + ТЁ + НОК), гарантируются 2 разных типа среди дистракторов. Все picked уникальны и не совпадают со слогами слова
- **Лоток в 1–3 ряда со «накиданностью»:** ряды по ширине экрана (перестройка после width-клампа), кубики получают постоянный сдвиг по X (±6px) / Y (±4px) и поворот (±3°) по хешу id — при перерисовках не дёргаются. При reduceMotion — rotate: 0, сдвиг остаётся. Шаффл сохранён — цвета вперемешку
- **Раскладка `computeLayout` переписана в 3 шага:** перебор размера сверху вниз (fallback = последняя попытка, а не «1 ряд»), кламп слота ≥ 44 (тап-минимум), финальная подгонка «ряды ↓ × кубик ↓». `imgFloor` (50 % базовой картинки) не даёт планшету зажать картинку карточки. Проверено симуляцией на 9 экранах × худший раунд (11 кубиков) — всё влезает (SE1: 2 ряда по 44px, планшет: 3 ряда по 4, картинка 127–224px)
- **Не тронуто:** drag/tap/snap, порядок «карточка → слоты → лоток», логика раунда

### 2. Слоты-карточки с цветной подсветкой (`components/zaitsev/Slot.tsx` — новый)

- **Пустой слот явно показывает цвет склада** (методика Зайцева: золотой/синий/зелёный): фон = тинт цвета 15 %, пунктирная рамка цвета, круг-индикатор 8–10px в углу, крупный номер по центру (цвет `border` — самый контрастный тёмный оттенок), полоса цвета 5px по нижнему краю
- **Заполненный:** сплошная рамка, без тинта, внутри кубик (приподнят на depth — «крыша» вверх). kind берётся из `word.syllables[i].kind` — совпадает с `syllableKind`
- **Пульс «сюда кладём»:** следующий пустой слот масштабируется 1↔1.06; reduceMotion — без пульса, подсветка остаётся. 💡 — золотая рамка поверх цветной
- **ref слота — на статичном внешнем View**, пульс — на внутреннем Reanimated.View: `measureInWindow` полёта по тапу всегда меряет реальную геометрию слота, масштаб пульса на цель не влияет
- **Проверено в браузере:** слоты ОБЛАКО = золотой + синий + синий, УТЁНОК = золотой + зелёный + синий (все 3 цвета), tint/точка/номер/полоса на месте

### 3. Углы кубика — острые (`components/zaitsev/Cube.tsx`)

- **Проблема:** передняя грань с `borderRadius: size*0.14` не стыковалась со скошенными верхней/правой гранями — в углах «щели» и нахлёсты
- **Фикс (вариант A):** `borderRadius: 0` на передней грани (верхняя/правая и так без скруглений). Кубик как настоящий деревянный — 3D дают три оттенка граней и тень «приземления» (4px, осталась скруглённой — она под кубиком). Проверено на вебе: единственное скругление внутри кубика — тень

- **Проверки этапов:** после каждого — `tsc --noEmit` 0 ошибок, ESLint по изменённым файлам 0/0; веб-прогон (Metro 8097) с замером DOM-геометрии лотка и слотов, скриншоты; симуляция раскладки `node <temp>/zaitsev-check.mjs` — 9 экранов × 2/6/8/9/11 кубиков × 1–3 слога, все влезают; 21 900 прогонов `pickDistractors` (уникальность, ≥2 контрастных, 6–11 кубиков). Drag/tap синтетикой не проверялись (RNGH отбрасывает синтетические pointer-события) — код жестов не менялся
- **Коммиты:** этап 1 `4930e67`, этап 2 `1d51390`, этап 3 `936d279` (плюс `dee2d74` — фиксация базовой версии игры и zaitsev-токенов `theme.ts`)

## ✅ Кубики Зайцева — 7 точечных улучшений, методика озвучки (2026-10-26)

- **Snap по измеренным центрам слотов (`zaitsev-cubes.tsx`):** `onDragBegin` меряет реальные центры всех слотов через `measureInWindow` (`slotCentersRef`) — раньше центры считались формулой «`row.x + i * slotStride` от левого края», а `slotsRow` центрирует содержимое (математика держалась на неявном совпадении ширины ряда с контентом — любые будущие отступы ряда ломали snap молча). Дистанция **и** цель snap-анимации берутся из измеренного центра, при отсутствии измерений — fallback на прежнюю формулу. Очистка в `endDrag` и cleanup `useFocusEffect`
- **Серия промахов:** `commitPlacement` обнуляет `wrongStreakRef` и снимает `mascotSad` — после «2 промаха + успех» следующий одиночный промах больше не даёт sad сразу
- **Озвучка сборки (методика Зайцева):** после постановки слога звучит собранная часть — «МА», «МАМА» (склейка без пауз); на полном слове — слово целиком. `handleWin`: цепочка «слоги по одному (650 мс) → слово целиком → Молодец! → карточка победы» (карточка после похвалы, ~3.2 с на 2-слоговом слове; замер на вебе — 3.7 с). `WIN_CARD_DELAY` убран (`WIN_SPEECH_DELAY` стал стартом цепочки)
- **Онбординг:** 1 контрастный дистрактор вместо 0 (3 кубика вместо двух одинаковых «МА»); `pickDistractors(n=1)` уже гарантирует другой kind склада
- **Уровень на карточке победы:** state `levelUpTo` — после 5-го слова кнопка «Далее (уровень 2) ➡» (проверено на вебе); сброс в `applyRound`
- **Волна на победе (`Slot.tsx`):** заполненные слоты делают «хоровод» (scale 1↔1.15, слева направо `index*100`, два качка); reduceMotion — статично. `pulseStyle` теперь применяется к `fill` всегда (celebrate накапливается, pulse у заполненных пересчитан в 1)
- **Пустой лоток** при победе растворяется (`trayFade`, 250 мс; reduceMotion — мгновенно) — нет «провала» перед карточкой
- **Маскот на онбординге — pose 'hint'** (раньше только при 💡): проверено на вебе — '🙀' + текст-подсказка
- **Проверки:** после каждого этапа `tsc --noEmit` 0 (и ESLint по изменённым файлам 0/0); веб-прогон (Metro 8092): онбординг 3 кубика с контрастом, победа полной цепочкой, следующий раунд (4 дистрактора), уровень 2 на карточке, маскот-hint, tap-путь (полёт+placement) — рабочий. **Ограничения среды:** iOS/Android симулятора на Windows нет; drag (Gesture.Pan) синтетическими событиями браузера не активируется (RNGH-web требуетсяtrusted-событие) — проверку шагов drag 1/2/3-го слота на словах из 2/3/4 слогов выполнить на нативном симуляторе; rAF-анимации (волна слотов, fade лотка) в скрытом окне браузера не исполняются — проверить визуально
- **Коммиты:** этап 1 `66093d0`, этап 2 `ca83e51`, этап 3 `b6fa324`

## ✅ Кубики Зайцева — фикс «прыжков» лотка + 3 UX-улучшения (2026-10-26)

### 1. Лоток больше не перестраивается при постановке (`zaitsev-cubes.tsx`)

- **Баг:** `perRow` в `trayRowsArr` считался от остатка `cubes.length` — после каждой постановки ряды пересчитывались, кубики перегруппировывались (симуляция на 5/11 кубиков: 10–27 сдвигов за раунд, до 12 между рядами)
- **Фикс (двухступенчатый):** во-первых, `perRow` зафиксирован по исходному числу кубиков раунда (`cubeCountRef`). Проверка показала, что этого мало: удаление кубика из массива всё равно сдвигает хвост влево, а граничный кубик переезжает в соседний ряд (замер на вебе: ±55 px у соседей; симуляция «только perRow» — до 25 сдвигов, на SE 11/2 даже хуже старого кода). Поэтому — как и предписывало дерево решения ТЗ — применён вариант с «призраком»: ряды строятся по **исходному** набору (`initialCubesRef`, заполняется в `applyRound`), а поставленный кубик не удаляется из ряда, а заменяется placeholder-View тех же габаритов (передняя грань цвета своего склада, opacity 0.15, тот же сдвиг/поворот; при reduceMotion — без поворота). Ключи и позиции кубиков в массиве рядов неизменны → React не перемонтирует и не двигает кубики вообще
- **Живой замер (веб, DOM-геометрия):** ЁЛКА (6 кубиков, 1 ряд) и НОСОРОГ (7 кубиков, 2 ряда) — после каждой постановки оставшиеся кубики стоят пиксель-в-пиксель (±0 px; раньше — сдвиг и перецентрирование ряда). Симуляция: у варианта с призраком **0 сдвигов** во всех конфигурациях (5/2 ряда, 11/3, 11/2-SE)
- Пустой лоток при победе по-прежнему растворяется (`trayFade` — призраки гаснут вместе с лотком)

### 2. «Всасывание» кубика в слот (`components/zaitsev/Slot.tsx`)

- Слот «принимает» кубик: scale 0.85 → 1 пружиной (`damping: 12, stiffness: 200`) + белая вспышка поверх слота (пик 0.55, ~350 мс; цвет — токен `APP_THEME.surface`, без хардкод-hex). Запуск по смене слога в слоте (null → текст; у `ZaitsevSyllable` нет id, ключ — текст слога)
- `entrance={false}` у кубика в слоте — вход теперь ведёт только «всасывание», двойной анимации нет
- Замер на вебе: scale 0.854→0.929→0.982→1; вспышка 0.02→0.53→0.38→0. reduceMotion — без пружины и вспышки (появляется сразу)

### 3. Прогресс «N из M» между слотами и лотком (`zaitsev-cubes.tsx`)

- Маленькая строка «2 из 3» (`textSecondary`, fontWeight 600, fontSize `r.s(12/14)`), обновляется при каждой постановке («0 из 2» → «1 из 2» → «2 из 2» — проверено на вебе)
- **marginVertical: 0 и фиксированный lineHeight (`r.s(16/19)`) — не «по прихоти»:** на SE 568×320 раскладка занимает контейнер целиком (card 100 + slots 44 + tray 123 = 267 из 267 доступных), на обычном телефоне запас тоже нулевой (331 из 331 при lineHeight 19) — «плавающая» высота Text или вертикальные отступы дали бы клип нижнего паддинга лотка. `computeLayout` не тронут
- A11y: ряд слотов получил `accessibilityLabel` «Собрано N из M слогов» (пер-слотовые метки уже были)

### 4. Волна слотов при победе — уже была

- «Хоровод» (scale 1↔1.15, слева направо `index*100`, два качка) реализован раньше (коммит `b6fa324`); изменений кода не потребовалось. Живой замер на вебе: слот 1 доходит до 1.15, через ~100–200 мс слот 2 повторяет (1.03→1.15) — волна и стаггер работают

- **Проверки:** после каждого этапа `tsc --noEmit` — 0; ESLint по изменённым файлам — 0/0; веб-прогон (Metro 8081, окно 1296×886): 5+ полных раундов тапами (СЛОН, ЁЛКА, НОСОРОГ, УЛИТКА, ЩУКА), карточка победы и «Далее» работают. **Ограничения среды:** iOS/Android-симулятора на Windows нет — SE/телефон/планшет проверены пересчётом раскладки вручную (строка прогресса влезает: SE 283/283, телефон 331/331, планшет и веб — с запасом) и не меняющимся `computeLayout`; drag (Gesture.Pan) синтетическими pointer-событиями не активируется (RNGH требует trusted-событие) — код жестов не менялся, tap-путь проверен живыми постановками
- **Коммиты:** этап 1 `88d7ff9`, этап 2 `0cd19b9`, этап 3 `e32d1ac` (этап 4 — без изменений кода)

## ✅ Звук: «писклявые» клики для детского слуха (2026-10-27, итерация 1 — частично перекрыта итерацией 2 ниже)

Задача: клики и часть событийных звуков «пищат» и колют уши ребёнку 2–7 лет. Нужно было
−30 % громкости, лёгкий питч вниз и не трогать то, что звучит нормально.

### 1. Сначала — замеры, а не «на слух» (`scripts/analyze-sfx.js`)

«Писклявость» — измеримая величина: у ребёнка слуховой канал резонирует в 2–5 кГц.
Скрипт (без зависимостей, свой FFT) считает по каждому WAV: доминанту, **онсет**-центроид
первых 25 мс (для 100-мс клика решает именно первое касание уха), общий центроид,
A-взвешенный сдвиг (IEC 61672) и долю энергии выше 2 кГц.

| Файл | доминанта | онсет | >2 кГц | вердикт |
|---|---|---|---|---|
| `star.wav` | **2638 Hz** | 1804 Hz | **28.8 %** | ❗ писклявый (худший) |
| `pop.wav` | 441 Hz | **1529 Hz** | 12.5 % | ⚠️ шипение шума >4 кГц |
| `click.wav` | 1120 Hz | **1452 Hz** | 10.8 % | ⚠️ «тик», а не мягкий «ток» |
| `correct.wav` | 657 Hz | 657 Hz | 1.0 % | ✅ норм (чуть яркий) |
| `win.wav` | 1044 Hz | 642 Hz | 8.9 % | ✅ норм |
| `wrong.wav` | 205 Hz | 346 Hz | 0.0 % | ✅ норм |
| `bonk.wav` | 129 Hz | 249 Hz | 0.0 % | ✅ норм |

Разбор — `SOUNDS_AUDIT.md`. Важное расхождение с ТЗ: файлов `ui-tap`/`ui-transition`/`ui-hover`
в проекте **нет** (за все 78 UI-нажатий отвечает один `click.wav`), файлы не mp3, а WAV,
и они **синтезированы** `scripts/generate-sfx.js` (⚠ арифметика историческая: к 2026-10-27
`ffmpeg`/`ffprobe` 9.0.2 установлены — см. AGENTS, звук, правило 17; синтез у нас всё равно
выбран по архитектурным причинам, а не «за неимением ffmpeg»).

### 2. Код: `PlayOpts` + таблица `SOUND_PARAMS` (`utils/audioEngine.ts`, `utils/sounds.ts`)

- `playSfx(name, opts?)` и `playSound(key, opts?)` принимают `{ volume?, rate? }`;
  явный `opts` переопределяет таблицу. Сигнатура обратно совместима — **ни один из 130+
  вызовов `playSfx('click')` в играх не менялся**
- `rate` → `source.playbackRate.value` (AudioParam есть и в native, и в web-шиме
  `react-native-audio-api`; зажимается в 0.5…2)
- `SOUND_PARAMS` — **единственный** источник правды, `volume` в нём абсолютный:
  `click 0.385` (= 0.55 × 0.7), `star`/`pop 0.42`, `correct 0.595` (= 0.7 × 0.85),
  `win 0.8` / `wrong 0.6` / `bonk 0.65` — не тронуты. Старый `DEFAULT_VOLUME` влит в таблицу:
  иначе «−30 %» применилось бы дважды или, наоборот, клик стал бы громче (0.55 → 0.7)
- Наложение не сломано: на каждый вызов по-прежнему свой `AudioBufferSourceNode` + свой `GainNode`
- Вибрация (`expo-haptics`) не тронута — она привязана к имени звука, а не к громкости

### 3. Файлы: правка тембра в генераторе (`scripts/generate-sfx.js`)

Код-фикса не хватило: замер после `playbackRate 0.92` показал у `click` онсет 1452 → 1340 Hz,
у `star` доминанту 2638 → 2422 Hz — всё ещё выше 2 кГц. Поэтому тембр поправлен в источнике
(а не ffmpeg — файлы синтезированы, и правка в коде воспроизводима):

- **`click`** — 1400→900 Hz стало 1175→755 Hz (−3 полутона), 2-я гармоника 2800 → 2350 Hz
  и тише (0.35 → 0.22), шумовой всплеск 0.1 → 0.07
- **`star`** — 1568→2093 стало 1175→1568 Hz (−5 полутонов), верхний тон 2637 → 1976 Hz
  и тише (0.12 → 0.09), обертон 0.4 → 0.28
- **Громкость в файлах НЕ менялась** — `normalize()` держит пик 0.85 у всех, приглушение живёт
  только в коде: двойного приглушения нет по построению
- `pop`/`correct`/`win`/`wrong`/`bonk` в файлах не тронуты

### 4. Результат (замер, файл + код вместе)

| Звук | было (доминанта / >2 кГц) | стало | в игре |
|---|---|---|---|
| `click` | 1120 Hz / 10.8 % | **872 Hz / 0.0 %** | gain 0.385, rate 0.92 |
| `star` | 2638 Hz / 28.8 % | **1163 Hz / 5.8 %** | gain 0.42, rate 0.92 |
| `pop` | 1529 Hz онсет / 12.5 % | **1154 Hz / 10.5 %** | gain 0.42, rate 0.92 |
| `correct` | 657 Hz / 1.0 % | 635 Hz / 1.0 % | gain 0.595, rate 0.96 |
| `win` / `wrong` / `bonk` | — | без изменений | 1 / 1 |

### 5. Проверки

- `tsc --noEmit` — 0 ошибок; ESLint — 0 ошибок (47 предупреждений, база не выросла),
  по изменённым файлам предупреждений нет
- **Живой веб-прогон** (Metro 8081): инструментировал `AudioBufferSourceNode`/`GainNode`
  и прошёл меню → study → «Найди букву». Поймано ровно то, что задумано:
  `click` = 0.1 s / gain **0.385** / rate **0.92**; `wrong` = 0.42 s / **0.6** / **1.0**;
  `correct` = 0.5 s / **0.595** / **0.96**. 5 быстрых тапов → **5 независимых source** с
  собственным gain (наложение цело), консоль — **0 сообщений `[audio]`**
- `scripts/sfx-ab.js` собирает автономную страницу «было/стало» (WAV в base64, кнопки,
  рядом замеры) — субъективное прослушивание остаётся за владельцем, слуха у агента нет
- **Ограничения среды:** ffmpeg нет, поэтому «файл-фикс» сделан через генератор;
  Android/iOS-симулятора на Windows нет — native-путь `playbackRate` проверен по типам
  (`AudioBufferBaseSourceNode.playbackRate: AudioParam`) и через web-шим той же библиотеки

---

## ✅ Звук, итерация 2: click / star / wrong пересобраны заново (2026-10-27)

Задача: заменить три звука на «мягкие и нейтральные» — клик (накапливается раздражение),
звезду («звенит», 6 % энергии > 2 кГц) и **wrong** (не по частоте, а по характеру:
205 Hz читались «тупым стуком» и сливались с `bonk`). `win` / `correct` / `bonk` / `pop`
не трогать.

**AI-генераторы (SoundsFree/SoundSFX) из среды агента недоступны** — нет аккаунта и ключа.
Поэтому «генерация» сделана тем инструментом, что уже есть в проекте: `scripts/generate-sfx.js`.
Это не замена «за неимением»: у AI-семпла нельзя попросить «доминанта 441 Гц, центроид 455,
0 % выше 2 кГц, атака 12 мс» и получить ровно это, а у синтеза — можно, и проверяется замером.

### 1. Новые звуки — параметры синтеза

| Файл | Характер | Как сделано |
|---|---|---|
| `click_v2.wav` | «деревянная бусина по фетру» | тело 490 → 405 Hz, октавная опора 235 Hz (0.14), обертоны `[1, 0.16, 0.05]`, фетровый шум 16 мс с ФНЧ 0.92 (≈600 Hz), **косинусная атака 12 мс** |
| `star_v2.wav` | «тёплый ксилофон», **C5 → E5** | 523.25 Hz (`[1, 0.2, 0.05]`) + 659.25 Hz со сдвигом 100 мс (`[1, 0.16]`); третьей гармоники у второй ноты нет намеренно (659·3 = 1977 Hz — упёрлись бы в 2 кГц) |
| `wrong_v2.wav` | «ой, попробуй ещё» — **нисходящее** двухнотье **A4 → F4** | 440 → 349.23 Hz со сдвигом 85 мс, `[1, 0.2]` / `[1, 0.22]`, атака 18 мс |

В генераторе появились два параметра (по умолчанию выключены — старые звуки остались
байт-в-байт): `smoothAttack` (косинусная атака вместо линейной, без излома в конце подъёма)
и `lp` у `addNoise` (0.6 ≈ 3.6 кГц «шипение», 0.9 ≈ 740 Гц «фетр»).

Старые `click.wav` / `star.wav` / `wrong.wav` **удалены** (в git-истории остались): генератор
их больше не пишет, а мёртвый ассет в `assets/sounds/` однажды возьмут «как настоящий».
`SOUND_SOURCES` указывает на `*_v2.wav`, `rate` у всех трёх теперь **ровно 1**.

**Почему `wrong` — A4→F4, а не C5→A4 из брифа:** требования брифа конфликтуют — он
рекомендует C5→A4 и в той же таблице требует доминанту 280–450 Hz, а у C5 (523 Hz) она вне
диапазона. Нисходящая большая терция A4→F4 сохраняет характер («ой, не так») и укладывается
в целевые частоты; `bonk` (129 Hz), `correct` (восходящее C5-E5-G5) и `wrong` (вниз) теперь
не сливаются.

### 2. Результат — все целевые диапазоны брифа

| Звук | длит. | атака | доминанта | центроид | >2 кГц |
|---|---|---|---|---|---|
| `click` | 100 → **80 ms** ✅ | 4 → **12 ms** ✅ | 947 → **441 Hz** ✅ | 993 → **455 Hz** ✅ | 0.8 → **0.0 %** ✅ |
| `star` | 400 → **340 ms** ✅ | 8 → **13 ms** ✅ | 1270 → **657 Hz** ✅ | 1456 → **615 Hz** ✅ | 6.0 → **0.0 %** ✅ |
| `wrong` | 420 → **220 ms** ✅ | 8 → **16 ms** ✅ | 205 → **345 Hz** ✅ | 263 → **393 Hz** ✅ | 0.0 → **0.0 %** ✅ |

### 3. Громкость: `gain 1.0` из брифа сделал бы звуки громче

Бриф предлагал «новые файлы мягкие → `volume 1.0`». Это ошибка того же рода, что и в
итерации 1: генератор нормализует **пик** (0.85) у всех файлов, а мягкая атака снижает RMS
при том же пике — то есть тихий на слух файл на gain 1.0 звучит громче прежнего «резкого»
на 0.385. Громкость выровнена по замеру `loudnessDb` (RMS + A-взвешивание):

| Ключ | было (итог) | стало | Δ |
|---|---|---|---|
| `click` | −17.39 dB (gain 0.385) | **−17.99 dB (gain 0.61)** | −0.6 dB — самый частый звук чуть тише |
| `star` | −17.84 dB (gain 0.42) | **−17.88 dB (gain 0.59)** | ±0 — награда осталась слышной |
| `wrong` | −20.74 dB (gain 0.6) | **−19.59 dB (gain 0.55)** | +1.1 dB — прежняя была почти незаметной |

Пункт брифа про `correct` (`0.95/0.98`) и `pop` (`0.85/0.96`) **не применён**: в разделе
«не трогать» те же звуки перечислены как «норм», а `volume` здесь абсолютный — `0.95` вместо
`0.595` сделал бы `correct` на 4 dB громче. Приоритет у явного «не трогать».

### 4. Проверки

- `tsc --noEmit` — 0 ошибок; ESLint по изменённым файлам — 0 проблем
- Живой веб-прогон (Metro 8081): новые ассеты резолвятся, `gain`/`rate` в рантайме
  соответствуют таблице, наложение 5 быстрых кликов не режется
- `scripts/analyze-sfx.js` получил метрику **атаки** (время до 90 % пика в первых 60 мс —
  по всему файлу она врала: у двухнотных звуков глобальный пик приходится на наложение нот,
  `star` показывал 110 мс вместо 13) и `loudnessDb`
- `scripts/sfx-ab.js` пересобран под новые имена файлов; страница «было/стало» —
  `C:\Users\vovir\AppData\Local\Temp\opencode\sfx-ab.html` (644 КБ, self-contained)
- **Слуховая проверка остаётся за владельцем** — слуха у агента нет, всё выше измерено

---

## ✅ Звук, итерация 3: клик тише, `wrong` другим характером, тишина на старте и в рулении (2026-10-27)

Четыре точечные правки по запросу владельца. Три из них — код, одна — новый файл.

### A. Клик тише на 30 %

Бриф исходил из `volume 1.0` (или 0.7), но в таблице после итерации 2 стояло **0.61**.
Поэтому «−30 %» = `0.61 × 0.7 = 0.427` → **0.43**: −21.0 dB против −18.0 dB
(и −17.4 dB у самой первой версии). Файл не менялся — правка только в `SOUND_PARAMS`.

Питч **не опускали**: предложенный в брифе `rate 0.95` сдвинул бы доминанту 441 → 419 Hz,
ближе к 235-герцовой «опоре», и вместо «бусины» вернулся бы «тук». Файл уже нужной
высоты — опускать питч кодом поверх пересобранного файла было бы двойной правкой.

### B. `wrong` — не «отключение USB»

Важно: звука, описанного в брифе как «текущий» (205 Hz, «тупой низкий стук»), **уже нет** —
итерация 2 заменила его двухнотьем A4 → F4. И именно оно читалось как «отключение USB»:
**две чистые ноты подряд с паузой** — это буквально системный звук отключения устройства
в Windows. Поэтому вариант A из брифа (нисходящее C5 → A4) сделал бы **хуже** — та же
мелодия из двух шагов, только выше.

Выбран вариант C, но не как две ноты, а как **непрерывное нисходящее глиссандо
400 → 250 Hz** + короткий деревянный шум на входе (ФНЧ 0.88 ≈ 900 Hz). Слайд — другая
языковая единица: «плюх/бульк» из мультфильмов, а не мелодия из отдельных нот.

| | было (`wrong_v2`) | стало (`wrong_v3`) |
|---|---|---|
| Длительность | 220 ms | **180 ms** |
| Доминанта | 345 Hz | **323 Hz** |
| Центроид | 393 Hz | **352 Hz** |
| >2 кГц | 0.0 % | **0.0 %** |
| Характер | две ноты A4 → F4 | слайд 400 → 250 Hz |

Громкость оставлена прежней по восприятию (`gain 0.5` → −19.6 dB), чтобы изменился
**только характер**, а не баланс. От `bonk` (129 Hz) отличается на октаву с лишним,
от `pop` (441 Hz с шипением) — характером, от `correct` (восходящее арпеджио) — направлением.

### C. Змейка — руление молча

В `handleAngleChange` был `playSfx('click')` на каждый поворот >7°: при активном свайпе
это десятки вызовов в секунду, то есть треск. Звук убран. Вибрация осталась (бриф просил
её сохранить), но **напрямую** через `Haptics.impactAsync(Light)` и с паузой
`TURN_HAPTIC_MS = 200` — иначе `impactAsync` шёл на каждый `pointermove` и давал
непрерывный гул вместо «щелчка». Звуки событий не тронуты: `correct`, `bonk`, `win`,
`star`, кнопки UI.

### D. Старт — тишина

В `index.tsx` убрано единственное приветствие `Speech.speak('Привет! Выбери игру')`
(через 900 мс после фокуса меню) вместе с `greetedRef` и ставшим лишним импортом `Speech`.
В `_layout.tsx` звуков не было изначально: там только `initAudio()`,
`initSpeechLifecycle()` и `markGameReady()` — платформенные вызовы, не звук.
**Озвучка заданий осталась** («Собери слово X», «Найди букву X») — это не приветствие.
Первый звук в приложении теперь — только осознанный тап ребёнка по карточке.

### Проверки

- `tsc --noEmit` — 0 ошибок; ESLint по изменённым файлам — 0 ошибок (только прежние
  предупреждения про неиспользуемые переменные и `exhaustive-deps`)
- Живой веб-прогон (Metro 8081), инструментированы `AudioBufferSourceNode`/`GainNode`:
  - клик в меню — `0.08 s`, gain **0.43**, rate 1.0
  - `wrong` в «Найди букву» — `0.18 s`, gain **0.5**, rate 1.0 (новый файл подключён
    и декодируется; `wrong_v2.wav` больше не запрашивается)
  - руление змейкой — 24 `pointermove` → **0 звуков**; в консоли при этом появился
    `navigator.vibrate`, то есть свайп дошёл до обработчика и новая вибрация сработала
    (иначе «тихо» означало бы просто «не дошло»)
  - старт — 8 с без действий: 0 источников звука, `speechSynthesis` молчит
- `node scripts/generate-sfx.js` → 7 файлов, `wrong_v2.wav` удалён (остался в git-истории);
  `SOUND_SOURCES` указывает на `wrong_v3.wav`
- Страница «было/стало»: `C:\Users\vovir\AppData\Local\Temp\opencode\sfx-ab-3.html`
  (340 КБ) — у каждого звука теперь свои «было · как в игре» / «стало · как в игре»
  с собственными `gain`/`rate`, иначе правка «только громкость» выглядела бы одинаково
- **Слуховая проверка — за владельцем:** слуха у агента нет, всё выше измерено

---

## ✅ Звук, итерация 4: клик — «клац» на 5 %, остальные SFX −20 % (2026-10-27)

Две правки: у клика сменился **и файл, и громкость**, у всех остальных — только
громкость (×0.8). Файлы `star_v2` / `wrong_v3` / `correct` / `win` / `bonk` / `pop`
не тронуты байт-в-байт: `git status` их не показывает.

### A. Клик — «механический клац», 5 % громкости

Было: `click_v2.wav` — чистый тон 441 Hz с мягкой атакой 12 мс («деревянная бусина
по фетру»). Стало: `click_v4.wav` — **транзиент** (сухой шум удара 22 мс с ФНЧ
0.82 ≈ 1.4 кГц) + короткое тело 560 → 500 Hz. Именно транзиент делает звук
«клацем»; короткий чистый тон любой частоты читается как «тик» или «дзынь».

| | `click_v2` | `click_v4` |
|---|---|---|
| Длительность | 80 ms | **55 ms** |
| Доминанта | 441 Hz | **528 Hz** |
| Центроид | 455 Hz | **563 Hz** |
| Атака | 12 ms | **8 ms** |
| >2 кГц | 0.0 % | **0.0 %** |
| Полосы <500 / 500–2k | 97.3 / 2.7 | **4.1 / 95.9** |

Громкость: **5 % = `gain 0.05`** (5 % от gain 1.0, то есть −26 dB; это же написано
в брифе). Итог: файл −12.7 dB → **−38.7 dB**. Прежний клик был −21.0 dB, то есть
стал тише на **17.7 dB** — слышен в тишине и в наушниках, при фоне почти исчезает.
Если окажется слишком тихо — бриф сам разрешает 0.07–0.08 (на 3–4 dB громче),
это одна цифра в таблице.

**5 % НЕ зашиты в файл.** Генератор держит `normalize(0.85)` у всех файлов — это
гарантия, что при перегенерации баланс не разъедется (правило 17). Если бы 5 %
жили и в WAV, и в `gain`, они применились бы дважды.

### B. Остальные — ровно ×0.8

| Ключ | было | стало | итог |
|---|---|---|---|
| `star` | 0.59 | **0.472** | −19.8 dB |
| `wrong` | 0.50 | **0.400** | −21.6 dB |
| `correct` | 0.595 | **0.476** | −19.2 dB |
| `win` | 0.80 | **0.640** | −16.9 dB |
| `bonk` | 0.65 | **0.520** | −28.3 dB |
| `pop` | 0.42 | **0.336** | −22.4 dB |

⚠️ Цифры в брифе (`star 1.0 → 0.8`, `wrong 0.7 → 0.56` и т. п.) взяты из другой
таблицы: у нас после итераций 2–3 стояли 0.59 / 0.50 / 0.595 / 0.80 / 0.65 / 0.42.
Умножение применено к **нашим** значениям — иначе `star` и `correct` стали бы на
4–5 dB **громче**, а не тише. `rate` не менялся ни у одного звука: «характер не
изменён» достигнуто тем, что файл и питч те же.

Озвучка (`Speech.speak`), руление змейкой и старт — не тронуты: первые два
остаются молчащими с итерации 3, ничего не возвращено.

### Проверки

- `tsc --noEmit` — 0 ошибок; ESLint по изменённым файлам — 0 ошибок
- Живой веб-прогон (Metro 8081): клик в меню — `0.055 s`, gain **0.05**, rate 1.0
  (новый файл подключён, `click_v2.wav` больше не запрашивается)
- Старт: 5 загрузок подряд, 10–12 с без действий — **0 источников звука**,
  `speechSynthesis` молчит. Один «фантомный» клик в первом прогоне оказался
  артефактом синтетических событий (навигации не было; в 4 из 5 загрузок — ноль)
- Статическая проверка ×0.8: `playSfx(` с вторым аргументом в `src/` не встречается
  ни разу — ни один экран не переопределяет `volume`/`rate` поверх таблицы
- Страница «было/стало»: `C:\Users\vovir\AppData\Local\Temp\opencode\sfx-ab-4.html`
- **Слуховая проверка — за владельцем:** слуха у агента нет, всё выше измерено

## ✅ «Алфавит»: буквы — записанными файлами, слова остались TTS (2026-10-27)

Задача: в study.tsx буква при тапе говорилась TTS (`Speech.speak('а, Арбуз')`). Голос робота — теперь
имя буквы играет записанным файлом из `assets/audio/bukvi/`, слово — как и раньше TTS, чуть позже.

### 1. Инвентаризация и карта (`utils/letterAudio.ts` — новый)

- ⚠️ Паспорт **исторический (состояние 2026-10-28)**; файлы заменены 2026-10-29 — актуальная
  цифра ниже и в записи «2026-10-29»: **33 mp3 имени буквы, 44.1 кГц моно, 200–227 kbps,
  0.40–1.28 с, ~571 КБ** (ffprobe 2026-10-29; длительности — в `LETTER_DURATIONS_MS`)
- (было 2026-10-28) В папке 32 файла: 31 mp3 (62–104 kbps VBR, 48 кГц моно, 0.81–1.61 с,
  всего ~329 КБ) + `1.m4a` (AAC, 2.05 с)
- Имена — латинская транслитерация названий букв (`A`=А, `b`=Б, `ka`=К, `pe`=П, `ze`=З, `je`=Ж,
  `sha`=Ш, `sh`=Щ, `tvznak`=Ъ, `iii`=Й, `iu`=Ы, `eu`=Э, `yu`=Ю, `ya`=Я, `yo`=Ё). Спорные пары
  (`sha/sh`, `iu/eu`) разобраны акустически (форманты F1/F2 по опорным О/И/Е/Я) и подтверждены владельцем
- **Покрытие 31/33.** Нет: `У`, `Ь` — TTS fallback. Файл `1.m4a` исключён: валидный M4A, но Chrome
  не декодирует его через `decodeAudioData` («Unable to decode audio data») — на вебе не заиграл бы
- Экспорт: `LETTER_AUDIO` (буква → asset-модуль), `hasLetterAudio`, `getLetterAudio`. Схема и история —
  в шапке файла; чтобы добавить букву — mp3 в `bukvi/` + строка в карту

### 2. Движок (`utils/audioEngine.ts`, `utils/sounds.ts`)

- `playLetterAsset(source)` — декодирование с кэшем по asset-модулю, общий `AudioContext` (второго нет).
  Играет с громкостью 1 и rate 1 — записи уже в естественном темпе, в `SOUND_PARAMS` не вносятся
- **«Слышна только последняя буква»:** новый вызов останавливает предыдущий источник (аналог
  `Speech.stop()` перед новой фразой). Буква при этом останавливается и рекламой/фоном:
  источник живёт в `activeSources`, `stopAllSounds()` дополнительно зовёт `stopLetterSources()`
- `playLetterSound(letter)` (в `sounds.ts`) — проверяет тумблер «Включить озвучку» (файлы букв — это
  «голос читает буквы», как TTS, а не SFX) и возвращает `true/false` — caller решает fallback

### 3. Экран (`study.tsx`)

- `speakWord`: если записи нет — прежняя фраза «`data.sound`, `data.word`» целиком TTS, синхронно.
  Если есть — файл буквы + TTS-слово через задержку по `LETTER_DURATIONS_MS` + 200 мс (записи
  **0.40–1.28 с, медиана 0.64**, ffprobe 2026-10-29; TTS сам «заводится» ~100–200 мс — наложения
  на хвост нет; прежняя оценка «0.5–1.1 с, медиана 0.65» относилась к старым 31 файлам)
- Гонки: токен `speakSeqRef` + `cancelPendingWordSpeak()` — быстрый тап по другой букве отменяет
  не только TTS, но и ещё не прозвучавшее отложенное слово прошлой (паттерн `dropTokenRef` из mosaic)
- `stopShowAll` и cleanup `useFocusEffect` дополнительно зовут `cancelPendingWordSpeak()` +
  `stopLetterSound()` — уход с экрана и прерывание «Показать все» глушат и файл, и отложенное слово
- **Не тронуто:** UI, анимации, `reduceMotion`, видео (`VIDEO_MAP`, LetterCell, DisplayCard, FilterBar,
  RhymeModal), стихи/похвалы/фразы («Нажми на картинку!», «Ура!…») — всё как было

### 4. Проверки

- `tsc --noEmit` — 0 ошибок; ESLint по 4 изменённым файлам — 0 ошибок/предупреждений
- `expo export --platform web` — 19 маршрутов, **все 31 mp3 в бандле** (require резолвится;
  цифра по паспорту 2026-10-28 — с 2026-10-29 в бандле 33 буквы + 17 слов, см. ниже)
- Декодируемость mp3 на вебе подтверждена ранее в этой же сессии (формантный анализ в Chrome —
  `decodeAudioData` читает файлы); m4a — не читается (поэтому исключён)
- **Слуховая проверка — за владельцем:** тап по букве → запись → слово; быстрые тапы по 3 буквам →
  слышна последняя; «Показать все»; буквы У/Ь → прежний голос

## ✅ Фоновая музыка: плейлист из 10 треков + кнопка mute (2026-10-27)

Музыка теперь играет во всём приложении (меню, игры, трофеи, альбомы) — «сквозная»,
не прерывается `router.push`, и отдельная от «Включить озвучку» настройка.

### 1. Ассеты (`assets/audio/music/`, `docs/music-sources.md`)

- 10 mp3 переименованы в `music_01.mp3 … music_10.mp3` (были пробелы/скобки —
  `require()` на iOS такие пути не любит). Маппинг исходных имён — `docs/music-sources.md`
- Вес: `originals/` — **22.6 MB** (gitignored, нетронуты); в репозитории/бандле — сжатые копии
  VBR `-q:a 7`, суммарно **9.4 MB** (команды сжатия и таблица — `docs/music-sources.md`;
  сжали 2026-10-29, ffprobe: 61–93 kbps). Порог «один файл ≤ 3 MB» выдержан оригиналами,
  не перекодированием
- Плейлист: Learning Walk, Meditative Pulse, Quiet Focus, Soft Bounce, Sunny Day Walk,
  Toy Box Bounce ×2, Untitled, Warm Celebration ×2 (порядок — алфавитный, как при переименовании)

### 2. Плеер (`utils/musicPlayer.ts` — новый)

- **Один `AudioContext` на приложение** — общий из `audioEngine` (новый экспорт
  `getAudioContext()`; `resolveAssetSource` открыт наружу). Второй контекст не создаётся
- **Пауза рекламы/фона — бесплатно через suspend:** `pauseAudio('ad' | 'hidden')`
  замораживает общий контекст, музыка возобновляется в той же позиции. Реклама
  (`beginAd`/`endAd`) и `game_api_pause`/`resume` дополнительно зовут явные
  `pauseMusic()`/`resumeMusic()` — после них трек начинается заново (детерминированно,
  по брифу). Сворачивание вкладки/приложения — НЕ явной паузой: suspend
  (AppState-обработчик audioEngine) продолжит трек с той же секунды
- **Бесшовные стыки:** у каждого голоса заранее запланировано затухание на последнем
  «кроссфейд-окне» (1 c), таймер запускает следующий трек на стыке с fade-in 0.8 c —
  кроссфейд параллельный. «Дзынь» обрывом невозможен даже при опоздавшем таймере:
  страховка `onEnded` запускает следующий трек
- **Громкость канала — на отдельном master-gain** (`MUSIC_VOLUME = 0.15` ≈ −16 dB):
  ducking речи (`MUSIC_DUCKED = 0.08`) крутит только его и не конфликтует с огибающими
  треков. Иерархия: голос ~1.0 > SFX 0.05–0.64 > музыка 0.15 > музыка с речью 0.08
- **Память:** в кэше живут только текущий и следующий буферы (`evictAround`), предзагрузка —
  «роликом»: следующий трек декодируется в фоне на 500 мс после старта текущего
  (вся пачка заняла бы 100+ МБ RAM — декодированный PCM много больше mp3)
- `startToken` инвалидирует отложенные переходы после stop/mute — «запаздывающий»
  setTimeout стыка не может включить трек после mute
- Ключ `@alphabet_music_enabled`; **внесён в `RESET_KEEP_KEYS`** — музыка-настройка
  переживает «сброс всего прогресса» (иначе облако/сброс вернули бы тишину)

### 3. Ducking речи (`utils/speech.ts`)

- Каждая фраза TTS приглушает музыку: `duckMusic()` перед `speak`, `unduckMusic()` на
  `onDone`/`onStopped`/`onError`. Обёртка — в единой точке TTS, экраны не знают про музыку
- Подсчёт активных фраз счётчиком: быстрые тапы по буквам дают `stop()`+`speak()` внахлёст —
  unduck прерванной фразы не снимает duck следующей

### 4. Кнопка mute (`components/MusicButton.tsx`, `contexts/MusicContext.tsx` — новые)

- Круглая кнопка 44–48 px (тап-зона ≥ 44), эмодзи 🎵 / 🔇, выключенное состояние —
  полупрозрачность 0.5; без анимаций (swap — «Уменьшить движение» учтено автоматически)
- `MusicContext` синхронизирует кнопку с тумблером родительской зоны — состояние одно.
  **Подписка обязательна:** провайдер монтируется раньше, чем `loadMusicSettings()`
  читает AsyncStorage, поэтому `useState(isMusicEnabled())` стартует «включённым» —
  поймано живым веб-прогоном (после перезагрузки кнопка показывала 🎵 при
  выключенной музыке). `musicPlayer.onMusicEnabledChange` — источник правды для UI
- Кнопка в шапке **всех 17 экранов**: 12 игр + word-album, trophies, parents (и PIN-гейт,
  и настройки), parent-zone, главное меню (там — `size={actionButtonSize}`, в ряду с 🎬/⚙️/📖).
  На экранах со спейсером-противовесом справа (memory, trophies, parents ×2, parent-zone)
  кнопка встала вместо спейсера — центровка заголовков не поехала; на parent-zone,
  word-album, syllables добавлен флекс-спейсер (там topBar без space-between)
- В родительской зоне (`parents.tsx`, карточка «🔊 Звук») — тумблер «Фоновая музыка /
  Мелодия играет во всех играх». Это **другая** настройка, не «Включить озвучку»:
  выключенные SFX музыку не глушат и наоборот
- Страховка ducking: если TTS-движок не отдаст ни `onDone`/`onStopped`/`onError`
  (бывает на части Android-устройств), музыка не останется приглушённой навсегда —
  принудительный unduck через 30 с (speech.ts)

### 5. Проверки

- `node node_modules\typescript\bin\tsc --noEmit` — 0 ошибок
- ESLint — 0 ошибок, 47 предупреждений (все — прежние; в новых файлах — ноль)
- `expo export --platform web` — все 10 mp3 в бандле (`dist/assets/…/music_01…10…mp3`),
  require резолвится (тот же паттерн, что `letterAudio.ts`)
- **Живой веб-прогон** (Metro, браузер-инструмент, логи `[Music]`):
  - старт — `enabled = true` → `track 0 started`; кроссфейды треков 0→1→2 прошли сами
    (таймер стыка + запланированное затухание);
  - тап 🎵 → `enabled = false` + `stopped`, в localStorage `'0'` мгновенно;
  - перезагрузка в выключенном состоянии — **только `enabled = false`, ни одного
    `track started`** (требование «не запускать треки, пока выключено»);
  - тап 🔇 → `enabled = true` → трек продолжился с текущего индекса плейлиста;
  - навигация меню ↔ study — ни одного музыкального лога (сквозность);
  - речь (модалка ежедневного подарка) → `ducked`. `unducked` в этой среде не дождаться:
    headless-браузер не отдаёт колбэки speechSynthesis вовсе — отсюда страховка 30 с;
  - найден и исправлен баг синхронизации: кнопка после перезагрузки показывала 🎵
    при выключенной музыке (провайдер монтируется раньше чтения настройки) —
    лечится подпиской `onMusicEnabledChange`
- **Слуховая проверка — за владельцем:** громкость 0.15 против голоса, стыки треков,
  ducking фраз, пауза при рекламе

## ✅ Фоновая музыка сжата: 22.6 → 9.4 MB (2026-10-27)

Музыка — фон на громкости 0.15 (−16 dB), поэтому битрейт снижен без потери
восприятия. Детали подбора профиля и таблица «было/стало» — `docs/music-sources.md`.

- **Профиль:** MP3 VBR `-q:a 7`, 44.1 kHz, joint stereo, без метаданных/обложек.
  `-q:a 4` на исходных 48 kHz дал 18 MB (143–161 kbps — выше бюджета), итерации
  q5 → 14.1, q6 → 11.5, **q7 → 9.4 MB** (−58 %). q7 — режим lame именно «для низкой
  громкости», наш кейс
- **Оригиналы сохранены** в `assets/audio/music/originals/` (192 kbps CBR 48 kHz,
  папка в `.gitignore`, на диске для отката). Откат = скопировать поверх и пересобрать
- Длительности совпадают с оригиналами (Δ = 0.000 с); `decodeAudioData` на вебе
  читает сжатые файлы — живой прогон, ноль ошибок `[audio]`
- VBR сам распределил биты: тёплые треки 85–93 kbps, медитативные (02/03/08)
  62–68 kbps. Если на слух деградация заметна — перекодировать только их в `-q:a 5`
  (~104–108 kbps, суммарно ~11.1 MB — в бюджете)
- Установка ffmpeg: `winget install Gyan.FFmpeg` (абсолютный путь в PATH сессии:
  `…\WinGet\Packages\Gyan.FFmpeg_…\ffmpeg-9.0.2-full_build\bin` — PATH обновляется
  только в новых шеллах)
- Веб-бандл: музыка 22.6 → 9.39 MB (`expo export --platform web`, dist/assets)
- Слуховая проверка «было/стало» — за владельцем (у агента слуха нет)

## ✅ «Собери предложение» — новая игра (2026-10-28)

Двенадцатый игровой режим: ребёнок тапает слова по порядку и собирает короткую фразу — мостик между «Собери слово» (слоги) и чтением.

- **Новые файлы:** `src/app/build-sentence.tsx` (экран целиком: полёт слова, слоты, undo, long press, 💡 и авто-подсказка, золото/комбо, праздник), `src/data/buildSentences.ts` (25 предложений — 10×2 + 15×3 слова, `BASE_SENTENCE_WORDS`, `sentencesForLevel`), `src/data/buildSentences.test.ts` (8 тестов: состав слов, уровни, отсутствие дублей). `build-word.tsx` и `data/buildWords.ts` не менялись
- **Интеграция:** пункт меню 📝 в секции «Читаем» (`index.tsx`), `Stack.Screen` + `GAMEPLAY_ROUTES` (`_layout.tsx` — теперь 12 маршрутов), рекорд `BestScores.buildSentences` (`storage.ts`), карточка «📝 Предложений собрано» в трофеях. `router.prefetch` править не понадобилось — меню греет все игры из `GAMES`
- **Проверки:** `tsc` — 0 ошибок; jest — 46 тестов / 7 сьютов (снимок на момент итерации 1; актуально — 50 тестов, ~46 КБ отчёта); ESLint — 0 ошибок, 44 предупреждения; `npm run check` — 0 (одно предупреждение окружения); `expo export --platform web` — exit 0, 21 чанк (`build-sentence` 42.4 КБ). Веб-прогон по `dist`: меню (13 кнопок), промахи и подсказка, undo, long press, авто-постановка после 4 промахов, победа, «Далее», золотое 5-е предложение, 🔥 ×3, переход на 3 слова после 5 побед; консоль чистая (кроме известного предупреждения RN-web про `useNativeDriver`)
- **Отчёт:** `docs/build-sentence-report.md`

## ✅ «Собери предложение» — итерация 2: прогрессия уровня, надёжность наград, a11y и озвучка (2026-10-28)

Точечные правки по ревью итерации 1; подробности — `docs/build-sentence-iter2.md`.

- **Прогрессия уровня между сессиями (P1):** в `storage.ts` введён синхронный кэш
  рекордов (`getCachedBestScores`/`preloadBestScores`, обновляется в каждом
  чтении/записи, сбрасывается в `resetBestScores`/`resetAllProgress`); греется в
  `_layout.tsx` **после** облачного бутстрапа. Стартовый уровень первой раздачи и
  `solvedRef` берутся из кэша: ребёнок с `best.buildSentences ≥ 5` начинает сразу
  с 3-словных. Чип «✅ за игру» теперь считает только победы сессии (при старте
  с рекордом не врал «best+1»). Страховка в `useFocusEffect` догоняет уровень,
  если данные приехали позже первого кадра
- **Async-награды под try/catch с `reportError`** (P1) — сбой AsyncStorage в
  `placeWord` больше не роняет экран (сигнатура — реальный API `utils/errors.ts`)
- **Пустой слот** озвучивается «Здесь будет N-е слово» вместо «Слот N» (P2)
- **Карточка** получила `accessibilityHint` («…услышать предложение ещё раз»),
  скрытый на празднике (P2). На вебе RNW 0.21 `accessibilityHint` в DOM не
  пробрасывает (проверено кодом RNW) — hint работает на iOS/Android
- **TTS на 5-й победе проверен** (P2): фразы expo-speech **не обрывают друг
  друга** — живой замер в Chrome (слово, запланированное на t=1100 мс, стартовало
  после `onend` winPhrase) + `QUEUE_ADD` в исходниках expo-speech Android /
  enqueue на iOS. `WORD_SPEECH_START = 1700` оставлен, комментарий обновлён;
  реальная длительность «Молодец! Теперь по три слова!» ~3.9 с (не ~2 с)
- **Бейдж «N/5»** больше не показывает «0/5» на старте (P3) — появляется после
  первой победы сессии и скрыт, когда уровень уже 3
- **Тесты:** +4 на кэш рекордов (`storage.test.ts`) — всего 50/50; tsc 0; ESLint
  0 ошибок / 44 предупреждения (в изменённых файлах новых нет); `expo export
  --platform web` — exit 0. Живой веб-прогон: старты best=0/3/5, тап пустого
  слота, полная TTS-последовательность 5-й победы, консоль чистая

## ✅ Видео-ассеты: инвентаризация, событийные сжаты (2026-10-27)

Инвентаризация всех mp4 (42 файла) и сжатие там, где бюджет превышен.
Таблицы и профиль — `docs/video-sources.md`.

- **Буквенные (33, `assets/videos/`, ~12.7 MB) — НЕ тронуты:** каждый ≤ 2 MB,
  сумма ≤ 50 MB, faststart и `yuv420p` уже в исходниках — ре-энкод ради <15 %
  проиграл бы качеству (фокус на весь экран)
- **Событийные (9, `assets/images/events/`) — сжаты 6.15 → 4.21 MB** (бюджет ≤ 5 MB):
  H.264 CRF 25 / preset slow / 608×608 без масштабирования / +faststart / без метаданных.
  CRF 23 из брифа дал всего 5.35 MB (исходник сам плотный x264) — CRF 25 по праву
  «индивидуального понижения». Оригиналы — в `assets/images/events/originals/`
  ⚠ на 2026-10-28 папка в git (`git ls-files`: 9 файлов, 5.85 MB), а не в
  `.gitignore` — решение (сохранить/удалить/добавить в `.gitignore`) — Wave 1 Q5
- **Аудиодорожек в видеофайлах нет вообще** (и в оригиналах), плюс код всегда
  глушит плееры (`p.muted = true` во всех экранах) — звук игры только через
  аудио-движок; «вырезать» было нечего
- **Обнаружено:** 4 из 9 событийных файлов (`loading`, `play-with-ball`,
  `question`, `think`) не подключены ни одним `require()` — в бандл не попадают
  (маскот теперь эмодзи). Кандидаты на удаление — решение владельца
- Проверки: длительности Δ = 0.000 с; faststart подтверждён разбором атомов;
  живой веб-прогон — буквенное видео играет в карточке (`readyState 4`),
  все 9 сжатых декодируются HTML5-`<video>`; `expo export` — 33 буквенных +
  5 подключённых событийных в `dist`, exit 0; tsc/lint — без изменений




### 1. Видео с буквами (следующий приоритет)
- [x] Сгенерировать 33 видео в Шедеврум (промпты готовы) ✅ 2026-10-27: 33 mp4 в `assets/videos/`, все в бандле
- [ ] Скачать MP4, положить в `assets/videos/`
- [ ] Встроить в `study.tsx` через `expo-video` (код уже готов!)

### 2. Публикация на Яндекс Играх
- [ ] Зарегистрировать игру в Консоли Яндекс Игр
- [x] Заменить `showRewardedAd()` на реальный Yandex SDK ✅ готово: `utils/yandex.ts` зовёт `ysdk.adv.showRewardedVideo`, а `utils/ads.ts:showRewardedAd` — тонкая обёртка над ним
- [ ] Заменить `AdBanner` на `ysdk.adv.showBannerAdv()` (готово!)
- [ ] Загрузить сборку, пройти модерацию

### 3. Монетизация
- [ ] Зарегистрироваться как самозанятый (через «Мой налог»)
- [ ] Договор с Яндексом (6% налога)
- [ ] Подключить рекламу РСЯ

### 4. RuStore (на будущее)
- [ ] Собрать APK через `eas build --platform android --profile preview`
- [ ] Опубликовать как альтернативный канал

### 5. Дополнительные улучшения study
- [ ] Режим «Найди букву» — голосовое задание «Найди букву М!»
- [ ] Режим «Следующая буква» — последовательное изучение А→Б→В
- [ ] Конфетти при изучении всех 33 букв
- [ ] Автопрокрутка к следующей букве

### 6. Дополнительные улучшения приложения
- [ ] PWA манифест для веб-версии
- [ ] Яндекс.Метрика для аналитики
- [x] Облачные сохранения через Yandex SDK ✅ 2026-10-22: `utils/cloudSave.ts` (`player.setData`/`getData`)
- [ ] Запрос отзыва через Yandex SDK
- [ ] Разбить `study.tsx` на компоненты (2000+ строк)
- [ ] Тёмная тема

---

## ✅ Озвучка «Алфавита»: 33 имени букв + 17 слов записанными файлами (2026-10-29)

Владелец сгенерировал новые mp3: **все 33 имени букв** (включая У и Ь) и **17 слов**
(все варианты букв А, Б, В, Г, Д, Е, Ё). Отчёт: `docs/letters-audio-update.md`.

### 1. Инвентаризация

- Пути оказались «наоборот» относительно описания: имена букв — в корне
  `assets/audio/bukvi/` (33 файла, 44.1 кГц моно, 200–227 кбит/с, 0.40–1.28 с, 571 КБ),
  слова — в `assets/audio/bukvi/words/` (17 файлов, 0.64–1.36 с, 354 КБ)
- Покрытие букв **33/33**: добавлены `u.mp3` (У) и `soft.mp3` (Ь); Х и Ц переехали со
  старых `h.mp3`/`c.mp3` на новые `kh.mp3`/`ts.mp3`. Старые два файла (48 кГц, 74–81 кбит/с)
  остались в папке неиспользуемыми (в бандл не попадают) — удаление за владельцем
- Покрытие слов: **17 вариантов / 84 уникальных слова**; остальные 68 вариантов — TTS fallback

### 2. Код

- `utils/letterAudio.ts`: `LETTER_AUDIO` — 33 записи, новая `WORD_AUDIO` (ключ = слово в
  нижнем регистре, 17 записей), `getWordAudio`, `LETTER_DURATIONS_MS` пересчитан по ffprobe
  2026-10-29 (округление вверх до 50 мс)
- `utils/audioEngine.ts`: **два канала** (`letterChannel`/`wordChannel`, общий тип
  `AssetChannel` + `playAssetOn`) — `playWordAsset`/`stopWordSources`; слово больше не обрывает
  букву, которую дослушивает. `stopAllSounds` глушит оба канала
- `utils/sounds.ts`: `playWordSound(word)` (тот же гейт «Включить озвучку», `true/false` для
  TTS fallback), `stopWordSound()`
- `study.tsx`: буква файлом → через `LETTER_DURATIONS_MS` + 200 мс слово **файлом**, если
  запись есть, иначе TTS; `cancelPendingWordSpeak` рвёт таймер + TTS + играющее слово;
  cleanup и `stopShowAll` дополнительно зовут `stopWordSound()`; **смена варианта на карточке
  теперь озвучивает только слово** (новый `speakVariantWord`), имя буквы не повторяется

### 3. Проверки

- `tsc` — 0; `lint` — 0 errors / 44 warnings (baseline, в изменённых файлах предупреждений нет);
  `jest` — 50/50; `expo export --platform web` — 19 маршрутов, в `dist` **33 mp3 букв + 17 слов**
- Живой прогон (web, лог Web Audio / `speechSynthesis` / `fetch`): А → `A.mp3` → через 880 мс
  `arbuz.mp3`; У → `u.mp3` (было TTS); Ь → `soft.mp3`; Ц → `ts.mp3`; Х → `kh.mp3`;
  Ш/Щ → `sha`/`sh`; вариант А → `ananas.mp3`; три быстрых тапа — слово только последнее;
  «Показать все» → «Стоп» — тишина; звук выключен — ни mp3, ни TTS
- **Слух (Ш/Щ, У/Ь, интонация) — за владельцем:** агент слышать не может. Уход с экрана
  посреди слова проверен по коду (окно браузера ушло в фон — кадры в нём останавливаются)

## ✅ Записи букв и слов в остальных экранах (2026-10-29)

Продолжение: те же mp3 подключены там, где экран называет **имя буквы** или **слово целиком**.
Отчёт: `docs/letters-audio-integration.md`.

- **Экраны (7):** `game` (буква + слово на неё), `missing-letter` (слово на угаданную букву),
  `memory` (буква при перевороте карточки), `snake` (слово на карточке победы), `mosaic`
  (слово на победе и по тапу), `build-sentence` (слово при постановке и на победе),
  `word-album` (слово собранной карточки). Везде `playLetterSound`/`playWordSound` → при
  `false` прежний TTS с теми же `pitch`/`rate`.
- **Фразы, слоги, стихи, похвалы и задания — по-прежнему TTS.** Побуквенное проговаривание в
  `missing-letter` тоже TTS: файлы — имена букв («дэ»), а экран учит звукам («д»).
- **`stopLetterSound()`/`stopWordSound()`** добавлены рядом с `Speech.stop()` перед новой
  озвучкой и в `useFocusEffect`-cleanup — иначе mp3 играл бы поверх фразы и после ухода
  с экрана (в TTS такого не было, там очередь).
- **`game`: слово не обрезается сменой раунда.** Задание следующего раунда ждёт конца записи
  (`voiceBusyUntilRef` + `taskSeqRef`), на замере — 2754 мс вместо 1500; отложенное слово
  гасит `voiceSeqRef` (быстрый тап/уход с экрана).
- **Блок I — не менялся (вне списка задачи):** `bubbles` (706, тот же шаблон «ка — Кот!»),
  `build-word` (слово целиком, 932/1043/1240), `zaitsev-cubes` (426/485/913/937),
  `trace-letter` (2132), `match3` («Буква X», 1835). Решение — за владельцем.
- **Проверки:** `tsc` — 0; `lint` — 0 ошибок / 44 предупреждения (baseline); `jest` — 50/50;
  `npm run check` — exit 0; `expo export --platform web` — exit 0 (19 маршрутов, 33+17 mp3
  в сборке). Живой прогон: `game` (Д → `d.mp3` → слово через 904 мс → задание через 2754 мс;
  Ж → `je.mp3` + TTS «Жук»), `memory` (Е → `e.mp3`; звук выкл — ни mp3, ни TTS),
  `word-album` (ДОМ → `dom.mp3`, КОТ → TTS, уход с экрана → `stop` канала слова),
  `missing-letter` (ЛУНА/А → буквы TTS + `arbuz.mp3`, без наложения), `build-sentence`
  (fallback-цепочка победы). **Не проверено живьём:** победа в `mosaic` (drag требует
  доверенных pointer-событий) и карточка победы `snake` (нужно съесть все буквы в реальном
  времени); ветка «слово файлом» в `build-sentence` живьём не проверена — **она достижима**
  через `ДОМ` (в «ДЕВОЧКА РИСУЕТ ДОМ» он последнее слово; ранее здесь ошибочно было
  «недостижима» — Ревью 6, R6-02).

## ✅ Слова 17→84, новые наборы actions/ и styhi/ (2026-10-29)

Владелец добавил коммитом `ab9395b "add audio"` новые наборы mp3. От инвентаризации (блок 0):
**перестановки путей бкви↔words не было** — буквы остались в `bukvi/`, слова в `bukvi/words/`
(постановка задачи содержала инверсию; решение владельца — работать по факту). Отчёт:
`docs/audio-new-assets.md`. Коммиты: `58be4eb` (A), `dbf5aa4` (B), `8681b93` (C), `db2ffae` (F).

- **Слова: 17 → 84.** `WORD_AUDIO` теперь покрывает **все 85 вариантов** `LETTER_VARIANTS`
  (85-й — «Медведь» у М и Ь — файл `medved.mp3` общий); `WORD_DURATIONS_MS` — 84 значения
  (ffprobe 2026-10-29, округление до 50 мс). Файлы букв (`bukvi/`) не менялись — `LETTER_AUDIO`
  и `LETTER_DURATIONS_MS` не тронуты.
- **Фразы: `actions/` (87 mp3) → `ACTION_AUDIO` (new `utils/actionAudio.ts`), третий канал
  `actionChannel` в `audioEngine`, `playActionSound(key)`/`stopActionSound()` в `sounds.ts`.**
  41 TTS-фраза заменена файлом в 11 экранах (game, missing-letter, memory, mosaic, snake,
  zaitsev-cubes, build-word, trace-letter, study, match3, word-album, parent-zone) — «Молодец!»,
  задания, похвалы змейки (у `PRAISE_PHRASES` появился `key`), кот, бонусы, погоды.
  Динамические фразы с подстановкой («Найди букву X», «Собери слово X», «Потерялась буква X»,
  «Уровень N», интро погод, трофеи) — **по-прежнему TTS** (ответствующих файлов нет).
- **Стихи: `styhi/` (33 mp3) → `RHYME_AUDIO` (new `utils/rhymeAudio.ts`), четвёртый канал
  `rhymeChannel`, `playRhymeSound(letter)` в `RhymeModal`** (study) — файл, если запись есть,
  иначе TTS. Конвенция имён папки **отличается** от bukvi (Х=h, Ц=c, Ы=ui, Ь=myagznak, Э=eee)
  — таблица своя. `RHYME_DURATIONS_MS` замерена (7.04–10.72 с), под подсветку строк
  не используется (приблизительная по `RHYME_MS_PER_CHAR`, как и было).
- **Цепочки «похвала → звук» по длине файла:** game/mosaic/snake вычисляют задержку из
  `ACTION_DURATIONS_MS + 200` (±TTS-фолбэк 800 мс) — раньше фиксированные 800 мс нарезали
  «Отлично! Ты получаешь звезду!» (2.64 с) следующим звуком. Образец — R6-03 (`WORD_DURATIONS_MS`).
- **Cleanup:** `stopActionSound()`/`stopRhymeSound()` рядом с `stopLetterSound`/`stopWordSound`
  во всех затронутых экранах; `stopAllSounds()` гасит все четыре канала.
- **Слоги (build-word, zaitsev-cubes) не тронуты** — владелец ещё не записал (TTS).
- **`check-env.js`:** сверка пяти наборов mp3 по require-картам (33 + 84 + 87 + 33 + 10 музыки),
  негативный тест exit 1. Сироты `h.mp3`/`c.mp3` владелец сам удалил в `ab9395b`.
- **Проверки:** tsc — 0; lint — 0 ошибок / 44 warnings (baseline); jest — 54/54 (обновлён
  `letterAudio.test.ts` под 84); check — exit 0; export — 19 маршрутов, **247 mp3 в бандле**
  (33+84+87+33+10), `propuskaem slovo.mp3` (с пробелом) бандлится нормально. Живой прогон
  (Chrome, Metro): study А → `A.mp3` → `arbuz.mp3` файлом (TTS — 0 вызовов), «Стих» → `styhi/a.mp3`
  + модалка с подсветкой, подсказка → `najminakartinu.mp3`; game верный «Б» → `molodec.mp3` +
  `b.mp3` + `banan.mp3`; звук off → ни одного fetch mp3 и вызова TTS, музыка продолжается;
  уход с экрана — код закрыт stopAllSounds/stop*Sound (live-переход через SPA в этих
  условиях перезагружает страницу — тест непоказателен, как и в прошлой волне). Слуховая
  приёмка сопоставлений (в т.ч. «близких» `molodeceto`, `poprobuiesherazpoteryalasbikva`) — за владельцем.

## ✅ Склейки голосовых фраз: `playVoiceSequence` (2026-10-30)

Записанные фразы (`actions/`) склеены с mp3-буквами и mp3-словами вместо одиночных
TTS-вызовов. Новый хелпер **`utils/voiceSequence.ts`: `playVoiceSequence(steps, { gapMs }) →
{ cancel, totalMs }`** — шаги (action/letter/word/tts) играют поочерёдно с паузами по
картам длительностей (`ACTION`/`LETTER`/`WORD_DURATIONS_MS`, +150 мс); новый вызов
отменяет предыдущий (один голосовой поток; SFX не трогаются); TTS-фолбэк остаётся у
буквы/слова, а у action-фразы — только если вызывающий передал текст в `fallback`
(фразу не выдумываем). Отчёт: `docs/voice-sequences.md`. Коммиты: `cd9b024` (A),
`2417af8` (B), `0d78c99` (C), `d1d496e` (D), `7f03f62` (E).

- **game:** задание раунда — «Найди букву» записью + mp3-буква (`taskVoiceRef`).
- **missing-letter:** старт пузла «Какая буква потерялась?» (запись была, теперь в
  хелпере с фолбэком), подсказка 💡 «Потерялась буква» + mp3-буква, после 2 ошибок —
  «Попробуй ещё раз…»; верный ответ гасит недозвучавшую подсказку.
- **trace-letter:** задание «Нарисуй» + слово в именительном (из `Task.word`, не
  `say` — «слон», не «слона»); отгадка «буква + слово» файлами; **подсказка
  «Рисуй пальцем!» удалена целиком** (компонент, триггер 5 с и `risuipalcem.mp3` —
  запрос владельца: ребёнок и так трогает холст, надпись перекрывала шаблон).
- **bubbles:** задание, ярлык погоды (карта `WEATHER_VOICE` — все 9 записаны), лопание
  целевого шарика «буква + слово» файлами (без записи — TTS), молния `molnii`
  (ключа `molniya` в картах нет) и магнит `magnit`.
- **Cleanup:** handle-рефы (`taskVoiceRef`, `startVoiceRef`, `hintVoiceRef`,
  `revealVoiceRef`, `popVoiceRef`, `specialVoiceRef`, `weatherVoiceRef`) гасятся в
  `useFocusEffect`/`useEffect` каждого экрана — фраза не дочитывается в меню.
- **Тест:** `voiceSequence.test.ts` — длительности шагов из карт + существование
  ключей, которые передают экраны (включая `molnii`, `magnit`, все 9 погод).
- **Проверки:** tsc — 0; lint — 0 ошибок / 43 warnings (baseline ≤44); jest — 61/61
  (9 сьютов); check — exit 0; export — 19 маршрутов, 21 чанк, 247 mp3 (наборы не
  добавлялись). Живой прогон (Chrome, dist): тайминги склеек совпали с
  длительностями файлов — задание game +1350 мс (1200+150), 💡 +1755 (1600+150),
  «Нарисуй Пингвин» +1051 (900+150), задание bubbles +1355; шаг «слово» при лопании
  подтверждён фетчами `words/korova`/`words/koala` при цели «К» (буква — из кэша);
  «Рисуй пальцем» не воспроизводится ни строкой, ни mp3.
- Слуховая приёмка склеек, молния ⚡ и смена погоды в живом прогоне — за владельцем
  (детали — «Не проверено» в отчёте).

## ✅ Озвучка при старте, сработавшая «сами» — найдена и закрыта (2026-10-30)

Замер (не на глаз): `__DEV__`-инструментирование движка + чистый `localStorage`
показали — **при старте без единого жеста говорят заданиями 7 областей**, все
одной природы: **`router.prefetch` меню на web монтирует экраны** (лесенка
600 мс + 220 мс, правило Web/Яндекс 15), и их mount-эффекты («Собери слово…»
zaitsev/build-word/snake, «Собери предложение», «Собери картинку» mosaic,
задания раундов game/bubbles/missing-letter/trace-letter + snake-клик «шипения»)
срабатывают без ребёнка. Контрольный эксперимент: prefetch выключен — тишина.
Отчёт: `docs/startup-audio-fix.md`.

- **`utils/firstGesture.ts` (new):** `hasUserGesture()` — общий флажок
  «первый тап уже был» (web — window-слушатели в module-scope; native и
  jest без DOM — всегда открыт). «Первый тап» — любой тап/клавиша.
- **Гейт на источниках:** `playVoiceSequence` молчит до первого жеста
  (game/bubbles/missing-letter/trace-letter + все склейки), прямые
  mount-озвучки snake/zaitsev-cubes/build-word/build-sentence/mosaic —
  по строке на месте. Легитимное поведение не менялось: настоящий вход на экран
  = тап в меню → экран монтируется заново → звуки звучат.
- **Музыка сохранена как есть** (решение владельца): на web начинается
  по autoplay policy после первого жеста, настройка отдельная.
- `pendingSound`, prefetch-лесенка, `audioEngine.ts`/`speech.ts` — не тронуты.
- **Проверки:** tsc — 0; lint — 0 ошибок / 43 warnings; jest — 61/61;
  check — exit 0; export — 19 маршрутов; браузер (Metro): после фикса в
  в чистом замере «открыл → 10 с» — 0 аудио-вызовов; тап → задание mp3;
  «новый день»/возврат во вкладку — тишина; тумблер озвучки off — 0 вызовов.
  Инструментирование снято полностью.

## ✅ Интеграция записей: +102 слова, слоги по `Audio2.md`, Wave 0 Ревью 6 (2026-10-30)

- **Слова:** интегрировано **102 новых слова** из `bukvi/words/` — `WORD_AUDIO`
  вырос 84 → **186** (`WORD_DURATIONS_MS` 186), полное покрытие внеалфавитных
  слов экранов (коммиты A/E серии, карта — `src/utils/letterAudio.ts`).
- **Слоги:** **27 новых слогов** → `SYLLABLE_AUDIO` **155** (`SYLLABLE_DURATIONS_MS`),
  пятый канал `syllableChannel` затем подключён в `build-word`/`zaitsev-cubes`.
- Сверка с диском — `node scripts/check-env.js`: буквы 33, слова 186,
  действия 87, стихи 33, слоги 155, музыка 10; отчёты —
  `docs/audio-integration-2.md`, `docs/audio-new-assets.md`,
  `docs/syllables-audio.md`.
- **Картинки:** инвентаризация всего `assets/` — `Pictures.md`
  (сводка, статусы «используется/служебный/сирота», MD5-дубликаты)
  + детали в `docs/pictures-audit.md`.
- **Wave 0 по Ревью 6 закрыт 9/9** (R6-01…R6-12 + Q2) — токены, a11y,
  сплэш, сироты аудио.

## ✅ Змейка: векторные спрайты вместо эмодзи, ёжик удалён, ноль TTS (2026-11-03)

- **A. «Луч направления»:** эмодзи ➡️ заменён `DirectionRay` — SVG-шеврон из трёх
  уголков (`react-native-svg/Path`, токен `textDark`), бокс `raySize = cellSize·0.4`
  (арт `0.28·cellSize`), поворот по `rayAngleDeg` ровный (эмодзи «плясал» по базовой
  линии шрифта). Пульс 1↔1.06 — три цикла на старте раунда; при `reduceMotion` —
  статичный кадр. Геометрия (`rayPos`/`rayAngleDeg`/`raySize`) не менялась.
- **C. Порталы:** 🌪️ заменён `PortalSprite` — пунктирное внешнее кольцо
  (`accentPurple`) с вращением 360°/4 с, среднее кольцо `accentCyan`, тёмный «зев»
  `overlayDeep` + спираль; выход вращается против часовой (`reverse`) — визуальная
  подсказка «заходишь тут — выходишь там». `reduceMotion` — статичный кадр.
- **B. Ёжик-помощник (`HelperPet`) удалён целиком** (~110 строк, состояние, таймер,
  вызовы в 4 обработчиках): он дублировал `HintArrow`. Подсказка «где буква» —
  стрелка (10 с) + mp3 «Ищи букву!» (5 с бездействия).
- **D. TTS в змейке = 0:** все **22** вызова `Speech.speak` убраны — голос только
  mp3 (`actions/` 87 фраз, `bukvi/` 33 буквы, `words/` 201 слово; погода — 6 фраз по
  новой карте `WEATHER_VOICE_KEY`: `solnechno/dojd/sneg/tuman/osen/noch`, все есть).
  Нет записи → тишина + `reportMissingVoice()` (Dev-варн, паттерн `memory.tsx`).
  Единственная тишина — повышение уровня: записи «Уровень N» нет (`uroven2/uroven3`
  не записаны, ключ не выдуман) — место помечено комментарием.
- **Аудит и UX-бэклог:** `docs/snake-audit-2026-11-03.md` — 23 голосовых события
  (22 mp3, 0 TTS, 1 тишина), таблица «было → стало», 10 UX-пунктов (P1–P3) и
  «что НЕ делать».
- **Хотфикс рендер-чтений Reanimated (2026-11-03, после волны 2):** `SnakeSegment`
  инициализировал `x`/`y` чтением `targetsShared.value[index]` прямо в рендере —
  Reanimated strict на web выдавал «Reading from `value` during component render»
  на КАЖДЫЙ шаг змейки (сетState тика) и пачками на росте; консольный лог через
  installHook блокировал JS-поток → на слух «звуки зависают, игра тормозит».
  Стало: начальная позиция приходит **пропом** `initX/initY` (снимок того же
  тика — родительский `snake` state и `segmentTargets` всегда пишутся парой),
  чтений SV в рендере в экране нет; анти-джиттер (`useAnimatedReaction`,
  `segmentTargets`, tween) не тронут. Проверено живым веб-прогоном: было 2
  предупреждения на шаг (50/5 с), стало 0 за ~25 с движения; tsc/lint/jest/export —
  зелёные.
- **Проверки:** `tsc --noEmit` — 0; eslint `snake.tsx` — 0 ошибок / 11 базовых
  предупреждений (проект — 39, без изменений); jest 10/10 (70 тестов);
  `expo export --platform web` — exit 0 (чанк `snake` 101 КБ); `check-env` — exit 0.

## 📂 Структура проекта

```
AlphabetKids/
├── src/
│   ├── app/           # Экраны (Expo Router) — 17 штук + `+html.tsx` (корневой HTML веб-сборки с Yandex SDK)
│   ├── components/    # BackButton, GradientBackground, PremiumLockModal, AdBanner, MusicButton, study/, snake/
│   ├── contexts/      # MusicContext — синхронизация кнопки 🎵 и тумблера родзоны
│   ├── data/          # alphabet.ts (study), mosaicData.ts (мозаика), snakeWords/snakeCategories/snakeBadges/snakeWeather (змейка)
│   ├── hooks/         # useTimers
│   └── utils/         # storage, premium, ads, yandex, errors, adRewards, dailyGift, sounds, musicPlayer, responsive, orientation, theme, sharedStyles, studyColors, sparkSound, motion, mosaicProgress, snakeStorage
├── assets/            # Картинки, звуки, видео
│                       # ⚠ assets/videos/words/ — 34 JPEG, НЕ видео: имя папки от старой версии, 0 require,
│                       #   в бандл не попадает (Ревью 6, R6-08). Переименовать/удалить — решение владельца, Wave 2
├── app.json           # Конфигурация Expo
├── package.json       # Зависимости
├── tsconfig.json      # TypeScript конфигурация
└── eslint.config.js    # ESLint конфигурация (flat config)
```

---

## 🚀 Команды

```bash
npx expo start              # Запуск dev сервера
npx expo start --web        # Запуск веб-версии
npx tsc --noEmit            # Проверка типов
npx expo lint               # Линтинг
npx expo export:web         # Экспорт статической веб-версии
```

---

## 🔑 Ключи AsyncStorage

| Ключ | Назначение |
|------|-----------|
| `@alphabet_stars` | Количество звёзд |
| `@alphabet_streak` | Серия дней подряд |
| `@alphabet_achievements` | Достижения |
| `@alphabet_settings` | Настройки (звук, диапазон букв, слоги) |
| `@alphabet_best` | Лучшие результаты |
| `@alphabet_studied_letters` | Изученные буквы |
| `@alphabet_game_unlocks` | Временные открытия игр |
| `@alphabet_star_reward_cooldown` | Кулдаун кнопки 🎬 |
| `@alphabet_daily_gift` | Ежедневный подарок |
| `@alphabet_daily_ad_unlock` | Ежедневный просмотр для игры |
| `@alphabet_hints_shown` ⭐ НОВОЕ | Флаги показа подсказок в study |
| `@alphabet_bubbles_collection` ⭐ НОВОЕ | Собранные эмодзи-подарки в bubbles (ключи `буква+эмодзи`) |
| `@alphabet_bubbles_toddler` ⭐ НОВОЕ | Режим малышей в bubbles |
| `@alphabet_memory_mode` ⭐ НОВОЕ | Режим Мемори: `emoji` / `letter` |
| `@alphabet_mosaic_level` ⭐ НОВОЕ | Мозаика — текущий размер сетки (2/3/4) |
| `@alphabet_mosaic_completed` ⭐ НОВОЕ | Мозаика — собранные слова (для будущего альбома) |
| `@alphabet_mosaic_wins` ⭐ НОВОЕ | Мозаика — победы по уровням `{2,3,4}` (порог перехода) |
| `@alphabet_music_enabled` ⭐ НОВОЕ | Фоновая музыка вкл/выкл (кнопка 🎵 в шапках, тумблер в родзоне); переживает сброс прогресса |
| `@alphabet_drawings` ⭐ УДАЛЁН 2026-10-16 | Сохранённые рисунки из рисовалки trace-letter — галерея убрана, ключ больше не пишется (старые данные остаются в AsyncStorage без вреда) |

---

## 💡 Идеи для будущих улучшений

1. **Режим «Найди букву»** — голосовое задание «Найди букву М!»
2. **Режим «Следующая буква»** — последовательное изучение А→Б→В
3. **Конфетти при изучении всех 33 букв** — большой celebration screen
4. **Мини-игра «Собери слово»** — нажать буквы в правильном порядке
5. **Серия изучения** — сколько букв изучено подряд за одну сессию
6. **Ежедневная цель** — «Изучи 5 новых букв сегодня»
7. **TTS с разными голосами** — выбор голоса (мужской/женский/детский)
8. **Фразы вместо слов** — «А — Арбуз», «А — Аист», «А — Астра»

---

**Wave 0 закрыт:** 2026-10-27
**Что делаем:** Генерация видео в Шедевруме, публикация на Яндекс Играх
