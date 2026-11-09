# AGENTS.md — AlphabetKids

Проект: **AlphabetKids** — обучающая игра «Азбука» для детей 2–7 лет (RU-язык).
Основная цель публикации: **Яндекс Игры** (HTML5 веб), в будущем — Android (RuStore).
Детали продукта (экраны, TODO, ключи AsyncStorage, история работ): см. **`Readme.md`** — он ведётся владельцем и является источником правды по продукту.

---

## This is an Expo/React Native application

Prioritize mobile-first patterns, performance, and cross-platform compatibility.

### Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

### Commands (вАЖНО для этой машины)

`bun`/`bunx` в проекте не установлены, а PowerShell с политикой выполнения не запускает `npx`/`npm` напрямую — **использовать `npx.cmd`/`npm.cmd`**:

```bash
npm.cmd run check              # tsc --noEmit + проверка окружения (быстро, без сборки)
npm.cmd run check:env          # только окружение: зависимости, ассеты, cmd AutoRun
npm.cmd run check:android      # то же + java/adb/ANDROID_HOME (диагностика нативной сборки)
npm.cmd run lint               # ESLint (flat config, eslint-config-expo) — ~50 с
npx.cmd expo install <package>  # ALWAYS instead of npm/yarn/pnpm add — SDK-compatible версии
npx.cmd expo start              # dev server
npx.cmd expo start --web        # веб-версия (проверять поведение для Яндекс Игр!)
npx.cmd tsc --noEmit            # typecheck — ОБЯЗАТЕЛЕН после каждой задачи
npx.cmd expo install --fix      # fix incompatible package versions
```

**ESLint работает:** `eslint.config.js` (flat config) + `eslint-config-expo`. Сейчас 0 ошибок и ~50 предупреждений (неиспользуемые переменные, `exhaustive-deps`) — они не валят прогон. Правила React Compiler (`react-hooks/refs`, `immutability`, `purity`, `preserve-manual-memoization`, `use-memo`) **выключены осознанно**: компилятор в проекте выключен (`app.json` → `experiments.reactCompiler: false`), а `sharedValue.value = …` в Reanimated — единственный способ записи. Включать их — только вместе с компилятором и отдельной задачей: замер 2026-10-26 дал **373 предупреждения** в 40 файлах (`refs` 267, `immutability` 90, `purity` 12), худшие `match3` 58 / `memory` 52 / `snake` 38. Важно: `babel-plugin-react-compiler` в зависимостях **установлен** (его тянет Expo), поэтому `reactCompiler: true` включается молча и так же молча меняет стиль кода — не поднимать этот флаг «на всякий случай». Линт идёт ~50 с, поэтому в `npm.cmd run check` не входит: запускать отдельно после крупных правок.

### Navigation & Routing

- **Expo Router** для всей навигации. Маршруты — файлы в `src/app/` (каждый файл = экран), `_layout.tsx` — навигаторы. Переиспользуемый код (компоненты, хуки, утилиты) — **вне** `src/app/` (`src/components`, `src/utils`).
- Импорт `Link`, `router`, `useLocalSearchParams` — из `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

### Rules (Expo)

- `ios/` в проекте нет, `android/` генерируется (Continuous Native Generation) и в git не входит. **Локальная `android/` — стейл от prebuild 2026-10-22:** `applicationId 'com.anonymous.AlphabetKids'` (в `app.json` — `ru.alphabetkids.app`), `app_name` латиницей, `release` подписан debug-ключом. `expo run:android` собирает именно её, поэтому перед нативной сборкой — удалить папку и `npx.cmd expo prebuild --clean --platform android`. Руками не редактировать — только `app.json` и config plugins.
- Expo Go включает только свои модули: после добавления нативной библиотеки нужен dev build (`npx.cmd expo run:ios|android` или `eas build --profile development`).
- Предпочитать официальные Expo-модули сторонним библиотекам. Docs: https://docs.expo.dev/versions/latest/index.md

---

## Структура проекта

```
src/
├── app/            # 17 экранов = маршруты Expo Router
│   ├── index.tsx            # главное меню (13 кнопок, премиум-модалки, ежедневная награда)
│   ├── study.tsx            # Алфавит (сборка экрана + логика; детали — раздел «study.tsx — архитектура»)
│   ├── bubbles.tsx          # Шарики (физика, погоды, спецшарики — самая «живая» механика)
│   ├── game.tsx, match3.tsx, build-word.tsx, build-sentence.tsx,
│   ├── missing-letter.tsx, memory.tsx, trace-letter.tsx, snake.tsx,
│   ├── mosaic.tsx           # Мозаика (drag&drop кусочков; детали — раздел «mosaic.tsx — архитектура»)
│   ├── word-album.tsx       # «Альбом слов» змейки (сетка карточек + категории)
│   ├── parent-zone.tsx      # Зона родителей змейки (PIN-звезда, скорость, механики, сброс)
│   ├── trophies.tsx         # рекорды/достижения
│   ├── parents.tsx          # родительский контроль (защита — пример из примерения)
│   └── +html.tsx            # корневой HTML веб-сборки: Yandex Games SDK, мета-теги, ScrollViewStyleReset
├── components/     # BackButton, GradientBackground, PremiumLockModal, AdBanner, MusicButton
│   └── study/      # компоненты экрана study (LetterCell, DisplayCard, FilterBar, ...)
├── data/           # alphabet.ts — буквы, варианты слов, стихи, VIDEO_MAP (study)
│                   # mosaicData.ts — картинки, кусочки, раскладка (mosaic)
│                   # snakeWords.ts / snakeCategories.ts / snakeBadges.ts (змейка)
├── hooks/          # useTimers (таймеры с очисткой)
└── utils/          # storage, premium, ads, yandex, cloudSave, errors, adRewards, dailyGift,
                    # sounds + audioEngine (звук), musicPlayer (фоновая музыка), responsive, orientation, theme, sharedStyles,
                    # studyColors (цвета букв), sparkSound (звук искр), motion (useReduceMotion),
                    # mosaicProgress (уровень/победы «Мозаики»),
                    # snakeStorage (альбом/категория/бейджи/настройки родзоны)
assets/             # картинки (слова), звуки (WAV в sounds/), видео (33 mp4 букв)
```

- **Хранение:** AsyncStorage, все ключи с префиксом `@alphabet_*` (см. таблицу в Readme.md). Настройки — `getSettings()`/`saveSettings()` в `utils/storage.ts`; для синхронного чтения в первом кадре есть `getCachedSettings()` (кэш греется в `getSettings()`, при старте — через `loadSoundSettings`). Настройка `syllableCounts` (2/3/4 слога) читается «Собери слово»: пул строит `indicesForSyllableCounts()` из `data/buildWords.ts`, пустой фильтр → весь пул.
- **Ориентация:** телефоны всегда landscape, планшеты обе (`orientation.ts`).
- **Озвучка:** `expo-speech` (TTS, `language: 'ru-RU'`) — только через `utils/speech.ts` (подчиняется тумблеру «Включить озвучку»); звук — `react-native-audio-api` (`utils/audioEngine.ts`), вибрация — `expo-haptics`, настройки/имена — `sounds.ts`.

---

## Дизайн-система (правила, НАРУШАТЬ НЕЛЬЗЯ)

1. **Hex-цвета — только в `src/utils/theme.ts` (`APP_THEME`).** Ни одного хардкод-hex в экранах/компонентах. Если нужен новый цвет — добавить токен в `theme.ts` и использовать его.
2. **Тени и радиусы — только через `SIZES`** из `src/utils/sharedStyles.ts` (`...SIZES.shadowSm/Md/Lg/Xl`, `SIZES.radiusSm/Md/Lg/Xl/Round`).
3. **Базовые стили экранов** — `SCREEN_STYLES.safeArea` и `SCREEN_STYLES.topBar` (стандарт: topBar высотой 44/52, кнопка «Назад» — общий `BackButton`).
4. **Фон** — компонент `GradientBackground` (градиент + декоративные пузырьки); принимает `colors`/`locations` (используется, например, для «погод» в bubbles).
5. Текст: на светлых/цветных подложках — тёмный `textPrimary` (контраст!). Белый — только там, где контраст проходит.

## Детская доступность (2–7 лет, принципиально)

- Крупные тапы (минимум ~44px, у шариков — `hitSlop`), ничего мелкого и быстрого.
- Ребёнок не читает → **озвучка TTS ru-RU** обязательна для заданий; визуальные подсказки — эмодзи и крупные буквы. **Запуск приложения — молча:** ни приветствия голосом, ни стартовых SFX (2026-10-27, по запросу владельца убрано «Привет! Выбери игру» из `index.tsx`; 2026-10-30 закрыт второй источник — «звук по prefetch-монтированию», см. правило 16 Web/Яндекс и `utils/firstGesture.ts`). Первый звук — только осознанное действие ребёнка (тап по карточке). Задания на экранах по-прежнему озвучиваются — это не приветствие.
- **Из любого действия есть выход, который не надо «заслужить».** Если экран ждёт правильного действия (обвести букву), рядом всегда есть крупная иконная кнопка «другое» (🔄, 44×44+), а не текстовый линк в 11 px: `trace-letter` («Далее» появляется только при `canSubmit` → раньше единственным выходом был «Назад» в меню).
- Учитывать системную настройку **«Уменьшить движение»** (в bubbles: `AccessibilityInfo` → замедление физики).
- `accessibilityRole`/`accessibilityLabel` на всех интерактивных элементах.

## Платформенные особенности (веб-first для Яндекс Игр)

- Всё должно работать на **react-native-web**: избегать библиотек с «чисто нативным» поведением без веб-поддержки; анимации — встроенный `Animated` (успешно работает и на web, и на Android), кроме погоды в `bubbles` — она на **Reanimated 4** (web-поддержка подтверждена: rAF + прямые записи transform; см. правило 15 раздела bubbles).
- `AdBanner` и рекламные баннеры — **только веб** (`r.isWeb && ...`).
- `expo-haptics` на вебе — тихий no-op (`.catch(() => {})` обязателен).
- Yandex SDK — `src/utils/yandex.ts` (rewarded/interstitial/banner); fallback-заглушка работает без SDK. Сам `<script>` подключается в `src/app/+html.tsx` — только внутри iframe Яндекса или на его домене (см. «Веб/Яндекс» ниже).
- **Звук и реклама:** сервис Яндекса требует тишины во время ролика — `showRewardedVideo`/`showInterstitialVideo` в `yandex.ts` вызывают `pauseAudio('ad')` на `onOpen` и `resumeAudio('ad')` на `onClose`/`onError`. Не убирать. TTS живёт в `expo-speech` отдельно, поэтому `beginAd()` дополнительно зовёт `Speech.stop()` — `game_api_pause` приходит не всегда, и без явного стопа голос дочитывает фразу поверх ролика.
- **Диалоги — только `showKidAlert` (`utils/kidAlert`), никогда `Alert.alert`:** в `react-native-web` он пустой (`class Alert { static alert() {} }`), диалог молча не показывается. На этом уже была потеряна вся родительская зона `parents.tsx` (сброс прогресса/мозаики на вебе не работал) и подтверждения сброса.

## Веб/Яндекс — обязательные правила

1. **Корневой HTML — только `src/app/+html.tsx`** (Expo Router). Отдельного `index.html` в проекте нет и не должно быть. Это единственное место, где живут `<script>` Яндекса, мета-теги и `ScrollViewStyleReset`. Там же — мобильные запреты веба: `user-scalable=no` + `touch-action: manipulation` (двойной тап ребёнка не зумит страницу), `overscroll-behavior: none` (свайп вниз не вызывает pull-to-refresh — это перезагрузка посреди раунда), `user-select: none` вне `input`/`textarea` (долгий тап не открывает меню выделения).
2. **Заголовок вкладки — через `<Head>` из `expo-router/head`** в `src/app/_layout.tsx`. Без него шаблон отдаёт пустой `<title data-rh="true">`, и вкладка безымянная (первый `<title>` в документе выигрывает).
3. **Yandex SDK грузится по условию и синхронно** (`document.write`, чтобы не было гонки с бандлом): вне iframe/домена Яндекса скрипт не подключается — иначе SDK сыпет `No parent to post message` в консоль на каждом локальном запуске. Проверка: `window.parent !== window` или `yandex.ru|net|com` в hostname. Путь — **относительный `/sdk.js`** (рекомендация Яндекса для игр, загруженных в Консоль: п. 1.19.1 требует актуальный лоадер). Абсолютный `https://yandex.ru/games/sdk/v2` — только запасной вариант внутри `ensureSdkScript()` (`utils/yandex.ts`), для своего домена/локального iframe.
4. **SDK инициализируется один раз при старте** — `initYandexSDK()` в `useEffect` корневого `_layout.tsx`, а не «когда понадобится реклама». Без этого платформа не видит инициализацию (`W` на debug-панели) и не получает Game Ready.
5. **`LoadingAPI.ready()` — только через `markGameReady()`** из `_layout` (когда первый экран готов к взаимодействию — после облачного бутстрапа). Не звать по таймеру и не оборачивать в `requestAnimationFrame`: в фоновой вкладке rAF не срабатывает и Game Ready не уходит никогда (п. 1.19.2).
6. **Геймплей размечен `GameplayAPI`** (п. 1.19.3). `setGameplayScreen(active)` вызывается из `_layout` по списку `GAMEPLAY_ROUTES` — 12 маршрутов (study, bubbles, match3, game, build-word, build-sentence, missing-letter, memory, trace-letter, snake, mosaic, zaitsev-cubes; меню/альбомы/трофеи/родзоны — `false`). Внутри `yandex.ts` состояние сводится так: `start()` только когда игрок на игровом экране, не в рекламе и вкладка в фокусе; иначе `stop()`. События платформы `game_api_pause`/`game_api_resume` подписаны там же.
7. **`isYandexPlatform()` не должен проверять `window.ysdk`** — SDK его не выставляет (`const ysdk = await YaGames.init()`). Признаки: наш инстанс после `init()`, наличие `YaGames` или жизнь в iframe. На этой ошибке реклама на платформе молча не показывалась вовсе.
8. **Реклама:** `wasShown` в `onClose` уважается (платформа может отказать в показе — это не «успех»); на `onOpen` — `pauseAudio('ad')` + `stop()` геймплея, на `onClose`/`onError` — обратно.
9. **Пауза звука** — `pauseAudio('ad' | 'hidden')` / `resumeAudio(reason?)` в `audioEngine`: набор причин, снимается только когда уходят все. `AppState` (react-native-web поверх Page Visibility) глушит звук при уходе со вкладки автоматически.
10. **Облачные сохранения — `src/utils/cloudSave.ts`** (Яндекс `player.setData`/`getData`). В облаке один ключ `alphabet_progress` = `{ v, savedAt, data }`, где `data` — все локальные `@alphabet_*` (кроме служебного `@alphabet_cloud_synced_at`). При старте: локально пусто → забираем облако (новое устройство); `cloud.savedAt > syncedAt` → в облаке играли позже (другое устройство) → забираем облако; иначе отправляем локальное. Дальше — раз в 60 с и при уходе со вкладки, только если снимок изменился (`flush: true`).
11. **`bootstrapCloudProgress()` идёт до первого экрана** (в `_layout`, параллельно с `initAudio`/`loadSoundSettings`): иначе меню покажет нули, а прогресс приедет позже и сам не перерисуется. Внутри таймауты по 2.5 с — без сети/вне Яндекса игра стартует мгновенно на локальных данных.
12. **Сбросы прогресса обязаны звать `scheduleCloudSync()`** (`resetAllProgress`, `resetStars`, `resetBestScores`, `resetSnakeProgress`, `resetMosaicProgress`): иначе следующий старт восстановит удалённое из облака.
13. **Лимиты платформы:** `getPlayer()` — 20 запросов / 5 мин (поэтому инстанс кэшируется в `getYandexPlayer()`), `setData`/`getData` — 100 / 5 мин, 200 КБ на игрока (снимок > 150 КБ не отправляется).
14. **Первый кадр — не белый экран.** Пока грузится бандл и идёт облачный бутстрап (`booted`), виден **статичный сплэш `#boot-splash`** из `+html.tsx` (CSS-only, цвета из `APP_THEME`, фон = `BG_GRADIENT`). Снимает его `_layout` (класс `hide` + `remove` через 400 мс) в том же эффекте, где `SplashScreen.hideAsync()` снимает нативную заставку (`preventAutoHideAsync` — на уровне модуля). Сплэш обязан быть в разметке, а не в React: до бандла React ещё не существует. Не переносить его в `_layout` и не показывать `null` вместо него.
15. **Веб-сборка режется по маршрутам.** `app.json` → плагин `expo-router` с `asyncRoutes: { default: false, web: 'production' }`: каждый маршрут — свой чанк, меню готово к тапу на **2.2 МБ** вместо 3.1 МБ (экранные чанки 8–275 КБ). Плата: свой `SuspenseFallback` с async routes **не работает**, поэтому первый тап в ещё не загруженный экран — пустой экран на время скачивания. Отсюда обязательный второй кусок: меню после старта «греет» маршруты через `router.prefetch` лесенкой (`index.tsx`, 600 мс + 220 мс на маршрут). Не убирать ни `asyncRoutes`, ни prefetch по отдельности: первое без второго — пустые экраны на медленной сети, второе без первого — лишняя работа. Меряется `node node_modules\typescript\bin\tsc` + разбор `dist/index.html` (список чанков на страницу).
16. **`router.prefetch` на web МОНТИРУЕТ экраны, и их mount-эффекты исполняются.** Замер 2026-10-30: prefetch-лесенка меню (правило 15) без жеста говорила заданиями всех прогреваемых экранов («Собери слово…», «Найди букву», «Собери предложение», «Собери картинку» — замер в `docs/startup-audio-fix.md`). Отсюда правило: **любой mount-эффект экрана, который играет mp3/TTS/SFX, обязан быть под гейтом «первый тап уже был»** — `hasUserGesture()` из `utils/firstGesture.ts` (общий флажок: на web — слушатели pointerdown/touchstart/keydown в module-scope; на native — всегда открыт, prefetch-монтирований там нет). Для склеек гейт уже встроен в `playVoiceSequence` (`utils/voiceSequence.ts`); прямые mount-озвучки в snake, zaitsev-cubes, build-word, build-sentence, mosaic гейтятся по строке на месте. Не убирать prefetch-лесенку вместо гейтов (правило 15 важнее) и не переносить гейт в audioEngine/speech — чинится на источниках.

---

## Известные проблемы (не чинить молча, если не входит в задачу — но и не усугублять)

- `src/global.css` осиротел (подключался только удалённым `constants/theme.ts`); CSS-переменные шрифтов `--font-*` сейчас не активны.
- ~~`study.tsx` — 2000+ строк, кандидат на разбиение~~ — разбит 2026-10-15 (компоненты в `components/study/`, данные в `data/alphabet.ts`). Остаток: `study.tsx` ≈ 1070 строк (сборка + логика), логика ещё может уйти в хуки (`useStudyProgress`, `useVideoFlip`) — по желанию владельца.
- ~~Система жизней/GameOver в bubbles, мёртвый код `gameStarted`/`weatherTimerRef`, цель в «Гласных» из полного алфавита~~ — исправлено 2026-10-15 (жизни убраны полностью, игра без проигрыша; рекорд пишется в таблицы трофеев).
- **Палитра букв как цвет текста** (третье ревью, 2026-10-26 — частично исправлено 2026-10-26). `LETTER_COLORS` — пастель, рассчитана на **тёмную букву на цветной плитке**; белый текст на ней даёт 1.73–4.23:1 (ни одна из 33 букв не проходит 4.5:1, 22 — ниже 3.0:1). Заведено три роли цвета в `utils/studyColors.ts` (таблица замеров — в его шапке): `LETTER_COLORS` — подложка + `textOnAccent`; `DARK_LETTER_COLORS` (28 %) — подложка «изученной» буквы + белый текст; `DEEP_LETTER_COLORS` (50 %) — сама буква как текст на белом/светлом (6.1–10.9:1). Исправлено: `snake/WordLetter.tsx`, `snake/SnakeTopBar.tsx`, `game.tsx` (`optionText`), `match3.tsx` (режим букв), `mosaic.tsx` (слово на карточке победы), `trace-letter.tsx` (буква на доске), `+N ⭐` в `SnakeWinCard`/`SnakeBonusModal` (теперь `textPrimary`). **Осталось (нужно решение владельца — меняется вид экранов):** белая буква на пастельной плитке в `components/study/LetterCell.tsx` (`letterText`), `memory.tsx` (`cardLetter`, `collectCard`) и `build-word.tsx` (`syllableText`/`flyText`). Важно: в study `DARK_LETTER_COLORS` — это **фон** изученной ячейки с белой буквой, а не цвет текста (раньше в этом файле было написано иначе).

## Правила работы в этом репозитории

- После заметных изменений — **обновить `Readme.md`** (владелец ведёт его как дневник работ; дата + раздел «Что сделано»).
- `Audio2.md` (техзадание и карта записей озвучки) и `Pictures.md` (инвентаризация картинок) — **источники правды по ассетам**, сверены с диском 2026-10-30. При добавлении записей (`audio/`) или картинок (`images/videos`) обновлять их **вместе с README**; не переоткрывать сверку без причины.
- TODO-разделы Readme.md и незакоммиченные файлы владельца (`.env`, `opencode.json`, `skills/`, картинки в `assets/`) — **не трогать и не удалять**.
- Перед «фиксы мёртвого кода» крупного характера (например, система жизней/GameOver) — спросить владельца.
- Style-кодемод для массовой замены цветов/радиусов/теней уже применялся; его логика — карта «hex → токен, литерал → SIZES» (при новых файлах — сразу писать на токенах).
- При изменении study (`study.tsx`, `components/study/`, `data/alphabet.ts`, `utils/studyColors.ts`, `utils/sparkSound.ts`) — обновить раздел «study.tsx — архитектура» в этом файле и раздел `study.tsx` в Readme.md.

---

## study.tsx — архитектура (актуально на 2026-10-29)

Карта файлов:

| Файл | Что внутри |
|------|-----------|
| `src/app/study.tsx` | Сборка экрана: раскладка, состояние, видео-плееры, обработчики, подсказки |
| `src/data/alphabet.ts` | `ALPHABET`, `VOWELS`, `LETTER_VARIANTS` (слова + картинки), `RHYMES` (стихи), `VIDEO_MAP` (33 видео) |
| `src/utils/studyColors.ts` | `LETTER_COLORS` (подложка), `DARK_LETTER_COLORS` (подложка изученной), `DEEP_LETTER_COLORS` (буква-текст на светлом), `hexToRgba` (цвета букв из палитры `APP_THEME`) |
| `src/utils/sparkSound.ts` | `playSparkNote` (один общий `AudioContext`, web-only), `SPARK_NOTES` |
| `src/utils/letterAudio.ts` | `LETTER_AUDIO` (33 буквы → mp3 из `assets/audio/bukvi/`), `WORD_AUDIO` (**84 слова** — все 85 вариантов `LETTER_VARIANTS` → mp3 из `bukvi/words/`, ключ = слово в нижнем регистре), `hasLetterAudio`/`getLetterAudio`/`getWordAudio`, `LETTER_DURATIONS_MS` (ffprobe 2026-10-29), `WORD_DURATIONS_MS` (84) — имена букв и слова в study играют файлом, не TTS |
| `src/utils/actionAudio.ts` | `ACTION_AUDIO` (87 фраз → mp3 из `assets/audio/actions/`, ключ = имя файла без `.mp3`, у `'propuskaem slovo'` — ключ с пробелом), `getActionAudio`, `ACTION_DURATIONS_MS` (87, ffprobe) — задаёт задержки «похвала → следующий звук» в game/mosaic/snake, заменяет TTS-фразы |
| `src/utils/rhymeAudio.ts` | `RHYME_AUDIO` (33 стиха → mp3 из `assets/audio/styhi/`, ключ = буква; конвенция папки ОТЛИЧАЕТСЯ от bukvi: Х=h, Ц=c, Ы=ui, Ь=myagznak, Э=eee), `getRhymeAudio`, `RHYME_DURATIONS_MS` (33, ffprobe; пока не используется) |
| `src/utils/motion.ts` | `useReduceMotion()` — подписка на «Уменьшить движение» |
| `src/hooks/useTimers.ts` | `schedule(fn, ms)` + `clearAll`, очистка при размонтировании |
| `components/study/LetterCell.tsx` | Ячейка буквы (`React.memo`): каскад, пружинное нажатие, ореол активной, ⭐-бейдж, флип-видео, искры |
| `components/study/DisplayCard.tsx` | Левая карточка. `forwardRef` с методами `flash()` и `cycle(onSwitch, onDone)` |
| `components/study/AnimatedWord.tsx` | Посимвольное пружинное появление слова |
| `components/study/FilterBar.tsx` | Фильтр Все/Гласные/Согласные со скользящей подложкой |
| `components/study/RhymeModal.tsx` | Модалка стиха: пружинное появление, подсветка строки |
| `components/study/ExpandedVideo.tsx` | Видео на весь экран; закрывается ✕, тапом по фону и Android «назад» (`BackHandler`) |
| `components/study/FirstUseHint.tsx` | Подсказка-эмодзи 👇 (без текста), покачивание, fade |
| `components/study/Confetti.tsx` | Конфетти при изучении всех 33 букв (`trigger` = счётчик) |
| `components/study/types.ts` | `BoxLayout`, `SparkState` |

Правила, которые нужно соблюдать:

1. **Состояние для обработчиков — через ref.** `activeLetterRef`, `studiedRef`, `variantIndicesRef`, `pendingVideoRef`, `hintsRef`. Колбэки, которые передаются в `LetterCell` (memo), должны быть стабильными (`useCallback`). Не звать побочные эффекты (AsyncStorage, `Speech`, `setTimeout`) внутри updater-функции `setState`.
2. **Сохранение** — `saveJson(key, value)`; прогресс: `@alphabet_studied_letters` (массив), подсказки: `@alphabet_hints_shown` (`{letter, image}`).
3. **Таймеры экрана** — через `schedule()` из `useTimers` (чистится при уходе). Отдельно: `showAllTimerRef` (показ всех букв) и `rhymeTimersRef` (подсветка строк стиха).
4. **Видео-флип.** `playingLetter` — источник для `cellPlayer`. При смене буквы предыдущая карточка переворачивается назад (`flipBack`), и только в конце анимации источник переключается на новую букву (через `pendingVideoRef`). Не менять `playingLetter` напрямую при переходе между видео-буквами. Тап по уже открытой видео-букве открывает `ExpandedVideo`.
5. **Подсказки без текста** (ребёнок не читает). `FirstUseHint` рендерятся на уровне `root` (вне `contentWrapper`), иначе `overflow: hidden` срезает 👇 у верхнего ряда. Координаты — от `root` через `measureInWindow` (`gridRef` + layout ячейки; для карточки — `cardWrapRef`). Показываются один раз.
6. **Звезда и прогресс.** Звезда летит от ячейки к прогресс-бару; координаты через `measureInWindow` относительно корневого `View` (`rootRef`, внутри `SafeAreaView`). Бар анимируется через `progressAnim` (width, `useNativeDriver: false`). 33/33 → `celebrate()`: `playSfx('win')`, конфетти, голос.
7. **Ячейки:** `key = ${filterType}-${letter}` — смена фильтра пересоздаёт ячейки и переигрывает каскад. Не возвращать `letterScales` по индексу — он ломался при фильтрах.
8. **Тач-зоны:** `MIN_TAP = 44` через `hitSlop`, `MIN_CELL = 40` — ориентир. На очень низких экранах (iPhone SE 568×320 в landscape) ячейка может быть меньше 40: не поднимать её обратно до `MIN_CELL`, иначе сетка обрежется по высоте. **hitSlop считает `hitSlopFor(cellSize, gap, MIN_TAP)` из `utils/responsive.ts`, а не формула на месте:** расширение не больше половины зазора (`2·hitSlop ≤ gap`), иначе зоны соседей перекрываются и касание у края буквы открывает соседнюю (RN отдаёт его тому, кто нарисован позже). Замер до правки: 640×360 — ячейка 19, зазор 10, hitSlop 13 → перекрытие 16 px, то есть половина ячейки; после — 5 и ровно в стык.
9. **«Уменьшить движение»:** `reduceMotion` из `useReduceMotion()` пробрасывается во все компоненты. При `true` — без искр, ореола, полётов, конфетти, дыхания; значения сразу в конечном состоянии.
10. **Стих:** подсветка строк приблизительная (`RHYME_MS_PER_CHAR = 75`, по длине строк), не синхронизирована с речью. Не обещать точную синхронизацию.
11. **Поведение:** тап по букве во время «Показать все» останавливает показ.
12. **Цвета и стили:** новые цвета — в `APP_THEME` (`theme.ts`), в том числе `rgba`-оверлеи (`overlayLight`, `overlayDeep`, `glassLight`, `glassSolid`, `hairline`, `sparkGlow`, `letterGlow`). Тени и радиусы — через `SIZES`.
13. **Озвучка слов/стихов/похвал — стандартный `Speech.speak` (expo-speech).** Silero-эксперимент (66 WAV + `generate_audio.py` + плееры expo-audio в study) откачен 2026-10-21 по решению владельца: скрипт, аудио и pip-библиотеки удалены. Не возвращать аудио-словари/плееры в study без явного запроса владельца. (`expo-audio` удалён из зависимостей 2026-10-22: эффекты играет `playSfx` из `utils/sounds.ts` → `utils/audioEngine.ts` на react-native-audio-api.) **Исключения (явные запросы владельца):** имя буквы в study играет mp3 из `assets/audio/bukvi/` через `LETTER_AUDIO`/`playLetterSound` (2026-10-27, правило 15), слово — mp3 из `assets/audio/bukvi/words/` через `WORD_AUDIO`/`playWordSound`, если запись есть (2026-10-29) — оба на общем движке react-native-audio-api, БЕЗ expo-audio; стихи/похвалы/фразы и слова без записи — по-прежнему только TTS.
14. **Раскладка: единый header + замеры.** `FilterBar` и кнопки — в одном `styles.headerBlock` сразу под topBar (`zIndex: 10`); внешние отступы только у него (в `FilterBar` передаётся `paddingH: 0`, у `controlButtons` своих отступов нет). Высоты детей — в `filterBarHRef`/`controlsHRef` из `onLayout`, один `bumpHeaderLayout()` пересчитывает `gridH`; `gridH` вычитает `headerBlockH`. `contentWrapper`/`content`/`lettersColumn` — `overflow: 'hidden'`, у колонки `flexShrink: 1`. Если при базовом числе колонок ячейка не влезает по высоте, колонок становится больше (до 13) — не возвращать жёстко 7/9/11. Welcome-видео — `zIndex: 5`, ниже header'а. **Низкий экран (`tightH = r.height < 370`):** вертикальные отступы шапки (`headerPadTop/Bottom` → 0, `headerGap` → 2), нижний отступ контента (`paddingV`) и веб-запас 24 px снимаются — иначе на 320–360 px высоты шапка, отступы и баннер оставляют сетке ~90 px и ячейки становятся точками (было 6 px на 568×320; стало 22, на 640×360 — 26 вместо 19). Размеры кнопок и `MIN_TAP` не трогаются.
15. **Имя буквы — файл, слово — файл (2026-10-27, правки 2026-10-28 и 2026-10-29; слова — все).** `speakWord` играет mp3 из `LETTER_AUDIO` (`letterAudio.ts` → `playLetterSound`), а слово — mp3 из `WORD_AUDIO` (`playWordSound`), если запись есть; иначе TTS после конца записи буквы + `WORD_AFTER_LETTER_GAP_MS = 200` (длительность файла — в `LETTER_DURATIONS_MS`: ffprobe 2026-10-29, 0.40–1.28 с; fallback 700 мс). Покрытие: 33/33 буквы, **84/85 вариантов слов** («Медведь» у М и Ь — один файл); TTS-слова остались только вне `LETTER_VARIANTS` (bubbles, пазлы missing-letter: аист, панда, машина…). Стих («Стих») — `playRhymeSound` файлом из `styhi/`, иначе TTS. Токен `speakSeqRef` + `cancelPendingWordSpeak()` (гасит таймер, `Speech.stop()` и `stopWordSound()`) инвалидируют отложенное слово при быстром тапе; `stopShowAll` и cleanup фокуса зовут их вместе с `stopLetterSound()`/`stopWordSound()` (+ `stopActionSound()`/`stopRhymeSound()`). Смена варианта на карточке (`speakVariantWord`) озвучивает **только слово** — имя буквы не повторяется. Побуквенное проговаривание (звуки, а не имена) — по-прежнему TTS.

---

## bubbles.tsx — архитектура (актуально на 2026-10-15)

| Файл | Что внутри |
|------|-----------|
| `src/app/bubbles.tsx` | Сборка экрана, состояние раунда, обработчики, жизненный цикл, PanResponder поля; переходы погоды — Reanimated (`bgFade`/`weatherFade`/`weatherIntro` + `schedule()`-шаги с `weatherSeqRef`) |
| `src/data/bubbles.ts` | `LETTER_WORDS`, `LETTER_SOUNDS`, `LETTER_EMOJI` (подарки), `WEATHERS`, `BUBBLE_COLORS`, `TARGET_HITS_PER_LETTER` |
| `src/utils/bubblePhysics.ts` | Тип `Bubble`, `createBubble`, `resolveCollisions`, `stepBubbles(dt)`, `randomTargetLetter` |
| `src/utils/contrast.ts` | WCAG-контраст, `readableTextOn(bg, light, dark)` — цвет буквы на шарике |
| `components/bubbles/BubbleView.tsx` | Шарик (глазки, эмодзи, a11y-активация). Без своих touchable — касания у поля |
| `components/bubbles/weatherField.ts` | Чистые спецификации частиц (seed-PRNG mulberry32, `phase`-распределение, типы FallFx/TwinkleFx/FogFx, сила ветра) |
| `components/bubbles/WeatherLayer.tsx` | Слой погоды на Reanimated 4: частицы/звёзды/туман/солнце с лучами/луна/вспышки грозы/интро. memo, без единого таймера |
| `components/bubbles/RainbowArc.tsx` | SVG-дуга радуги (7 полос из акцентных токенов) с «дыханием» opacity |
| `components/bubbles/EffectsLayer.tsx` | Поп-эффекты, летающие эмодзи, кольца, молнии, осколки, буква-призрак (ещё на RN Animated) |
| `components/bubbles/ProgressDots.tsx` | Точки прогресса раунда с пружинкой |
| `components/bubbles/OverlayPanel.tsx` | Панель паузы и «отдохни» |
| `components/bubbles/CollectionModal.tsx` | Коллекция эмодзи |

Правила:

1. **Физика — только через `stepBubbles(…, dt)`.** Скорости в пикселях на кадр 60 Гц, `dt` — отношение фактического кадра к 1000/60 мс. Не возвращать `x += vx` без `dt`.
2. **Позиция шарика — `transform` (`pos.getTranslateTransform()`).** Не использовать `left/top` для движения шариков (пересчёт раскладки на каждом кадре).
3. **Коллизии по размеру шарика** (`(a.size + b.size)/2`), не по общему радиусу.
4. **Касания — один PanResponder на поле** (`fieldRef`, захват). Тап — по любому шарику, включая врага. Свайп — не трогает врагов. Координаты: `pageX − offset`, offset из `measureInWindow` на начало жеста. Не добавлять TouchableOpacity на шарики (перехватит жесты).
5. **Цвет буквы на шарике — `readableTextOn`**, не фиксированный `textPrimary`.
6. **Цикл физики — в `useFocusEffect`** (останавливается вне фокуса). Пауза — флаг `pausedRef` (шаг физики пропускается).
7. **Состояние для обработчиков — через ref** (`handlePressRef`, `spawnConfigRef`, `sizesRef`, `weatherFxRef`). Таймеры — `schedule`/`clearAll` из `useTimers`.
8. **Лопание:** `popAndRemoveBubble` → осколки + убирание с поля через таймер. Не удалять шарик из массива напрямую.
9. **Коллекция:** `collectEmoji(letter, emoji)` вызывается из `addFlyEmoji`; ключ `буква+эмодзи`. Сохранение — `saveJson`.
10. **Уровень:** каждые 10 верных шариков (`hitsRef`), за уровень — `addStars(1)`.
11. **Режим малышей** — `spawnConfigRef.current.toddler`: 4 шарика, без врагов и молний. Смена — `beginRound` (очки сохраняются).
12. **Отдых:** таймер `SESSION_LIMIT_MS` (15 мин) в `useEffect([restCycle])`; «Продолжить» после отдыха увеличивает `restCycle`.
13. **Палитры погод** — `WEATHER_PALETTES` в `theme.ts`, не hex в данных.
14. **Известное поведение:** пауза не останавливает таймеры раунда (спавн и погода продолжают идти в фоне). Звезда-бонус и молния лопают целевой шарик с прогрессом, но без очков (сохранено намеренно).
15. **Погода — только Reanimated 4** (`react-native-reanimated` + worklets; на вебе поддерживается, работает через rAF). Никаких `setTimeout`/перезапускаемых последовательностей для частиц: каждая частица — один `withRepeat(withTiming(0→1), -1, false)` («пила»), позиция — `useAnimatedStyle`-worklet с фазовым сдвигом `(p + phase) % 1`. Спецификации — только из `weatherField.ts` (seed-PRNG), JSX-фигуры — из `WeatherLayer.tsx`. Слой и частицы — `React.memo`; `s` из `useResponsive` стабилизировать `useCallback` (иначе мемо пробивается рендерами экрана). Новые цвета частиц — токенами в `APP_THEME`. При `reduceMotion` — без циклов (статичная фаза), меньше частиц, без вспышек/лучей. Интро погоды рендерит `WeatherLayer` (не `EffectsLayer`), значение `weatherIntro` (SharedValue) ведёт `bubbles.tsx`.

---

## mosaic.tsx — архитектура (актуально на 2026-10-24)

| Файл | Что внутри |
|------|-----------|
| `src/app/mosaic.tsx` | Экран: раскладка, drag&drop, победа, подсказка, обучение. Рендер кусочка и лотка — `TrayPieceView` (Gesture.Pan + worklets, сознательно оставлен в экране) |
| `src/components/mosaic/PieceFace.tsx` | `PieceFace` — SVG рендер кусочка с clip-path (разнесено 2026-11-09, 1:1) |
| `src/components/mosaic/CellShape.tsx` | `CellShape` — контур пустой ячейки/подсказки (разнесено 2026-11-09, 1:1) |
| `src/components/mosaic/BoardCell.tsx` | `BoardCell` — мемо-компонент ячейки холста (`fill`/`flash`/`pulse` — его собственные shared values) (2026-11-09) |
| `src/components/mosaic/ScoreChip.tsx` | Чип счётчика; стили `chip`/`chipValue` синхронизируются с экраном (общие с чипом уровня) |
| `src/data/mosaicData.ts` | `MOSAIC_IMAGES` (18 картинок), `Piece`, `makePieces`, `computeMosaicLayout` |
| `src/utils/mosaicPath.ts` | `generatePiecePath` — детерминированная пазловая форма (лапки/впадины), `tabDepthFor`, `edgeH`/`edgeV` |
| `src/utils/mosaicProgress.ts` | Ключи `@alphabet_mosaic_*`, победы по уровням, автопрогрессия 2×2→3×3→4×4 |

Правила:

1. **id кусочка = индекс его правильной ячейки** (`row * level + col`). Проверка попадания — `bestIdx === id`, ничего больше сверять не нужно.
2. **Один drag на экран.** Блокировка — `dragLock` (SharedValue) в worklet-guard **и** JS-зеркало `dragLockJsRef` (кросс-тредовые чтения shared value не надёжны).
3. **Летящий кусочек — в оверлее корня.** Позиция — `measureInWindow` кусочка минус позиция корня; translate — на слое во весь экран, scale — на самом кусочке (иначе масштаб вокруг центра экрана). Кусочек в лотке на время drag — `opacity: 0`, но не размонтируется (иначе теряется измерение).
4. **Координаты ячеек — геометрически** от `measureInWindow` холста (не по layout каждой ячейки). Порог притяжения `cellSize * 0.8`, коммит/возврат — через `schedule()` + `dropTokenRef` (без колбэков анимаций).
5. **Промах — не ошибка:** `playSfx('click')`, пружинный возврат, никаких «неверно».
6. **Прогресс:** уровень читается в `useFocusEffect`, победа сразу пишется (`recordMosaicWin`). `Settings.mosaicAlways2x2` важнее прогрессии; `Settings.mosaicShowGhost` (default ON) — подложка холста. Первая игра (`completed.length === 0`) — обучение 2×2 без 💡/🔄. **💡 — единственный источник подсветки (2026-11-02):** авто-подсветка правильной ячейки на захвате убрана; цель подсказки — промах ≤6 с (`lastWrongPieceRef`, заполняется в `returnHome(softSound=true)`, сбрасывается в `commitPlacement`/`applyRound`), иначе минимальный свободный id; горит 4 с, кулдаун кнопки 3 с; idle через 12 с пульсирует только кнопка 💡 (`Gesture.Manual()`-обёртка rootView гасит таймер на любом таче; `roundTokenRef` бампится в applyRound/cleanup); 2 промаха подряд — одно «дыхание» кнопки БЕЗ голоса (озвучка убрана по решению владельца), ячейка не подсвечивается.
7. **reduceMotion:** snap `withTiming(150)`, возврат `withTiming`, без пульсов/вспышек/конфетти; подсказка — статичный золотой контур.
8. **`GestureHandlerRootView` — в mosaic он нужен** (там RNGH `Gesture.Pan`). В остальном приложении его нет, кроме `zaitsev-cubes.tsx` — а там **лишняя обёртка** (жесты на PanResponder, RNGH не используется; убрать — отдельной правкой, Wave 2). Другие экраны не оборачивать без запроса.
9. **Раскладка (`computeMosaicLayout`, 2026-10-24).** Холст — до `min(H·0.68, W·0.98, minCell·level·5)`, поиск вниз шагом 4 px. Куски в лотке — доля ячейки `0.72 → 0.62 → 0.55` (что не влезло — ужимаем куски, и только потом холст), `idealPiece` сверху. **`gap` лотка = ДВА выступа** (`ceil(2·tabDepth) + 2`, min 6): бокс кусочка торчит на выступ в каждую сторону, поэтому соседи сближаются на `2·tabDepth` — при меньшем зазоре выступы сливаются в пятно (правка 2026-10-24; ценой стало то, что куски в лотке кое-где на 15–20 % мельче). Ёмкость ряда считается по `piece + gap` с поправкой `−2·tabDepth`, иначе крайние выступы вылезают за отступ. Высота лотка в расчёте включает `2·tabDepth`, а сам лоток получает `paddingVertical: tabDepthFor(pieceSize)`. Для 2×2/3×3 есть попытка уместить всё в один ряд (если кусок теряет ≤15 %). **Fallback-ветка** (когда не влезает ни один вариант) обязана вычитать лоток из высоты: `board = max(minCell, min(boardFloor, W, H − trayH))` — иначе 4×4 на 568×320 уезжает под экран. `availH` на экране уже без `SIZES.paddingSm * 2`.
10. **Форма кусочка — SVG clip-path (`react-native-svg`), не квадрат.** `generatePiecePath(row, col, level, size)` рисует тело `size×size` и выступы за его границы на `±tabDepth`; путь в локальных координатах ячейки, поэтому рендер идёт в боксе `size + 2·tab` со сдвигом `(tab, tab)` (`transform="translate(tab,tab)"`). Рёбра внутренние описываются один раз на границу: `right = edgeV(row,col)`, `left = invert(edgeV(row,col-1))`, `bottom = edgeH(row,col)`, `top = invert(edgeH(row-1,col))`, внешние — `flat`. Хеш только целочисленный (без `Math.random`), поэтому форма не «прыгает» между рендерами.
11. **Картинка под выступом — пиксели соседней ячейки.** В `PieceFace` `<SvgImage>` ставится в координатах всего пазла: `x = tab − col·size`, `y = tab − row·size`, `width = height = size·n`, `preserveAspectRatio="none"` (как прежний `resizeMode="stretch"`), сверху `clipPath="url(#…)"` со ссылкой на `<Defs><ClipPath><Path d/></ClipPath></Defs>`. Поэтому при сборке швов не видно. На web `href={require(...)}` работает — `react-native-svg` сам резолвит ассет через `resolveAssetUri`; `clip-path` режет и живопись, и hit-testing (проверено в браузере).
12. **Контейнер кусочка всегда ровно `pieceSize` (или `cellSize` на холсте)** — по нему меряется `measureInWindow` и считается центр в `onDragDrop`. Выступы не расширяют хост, а рисуются в дочернем боксе `size + 2·tab` со сдвигом `−tab` (лоток/летящий) либо в контейнере `size + 2·tab` на холсте (`left = x − tab`). Не «увеличивать хост под выступы» — разъедется математика snap.
13. **Пустая ячейка** — `CellShape`: заливка `mosaicCellFill` + пунктир `mosaicCellBorder`; подсказка — `mosaicHintGlow` + сплошной `accentGold`. На **положенном** кусочке обводку не рисуем (иначе видны швы), только вспышка `flashWhite` формой пазла. Лоток/летящий — тонкий контур `mosaicCellBorder`, подсказка — `accentGold`.
14. **Фон/тень у кусочков убраны:** квадратная подложка под пазловой формой выдавала «плитку». Не возвращать `backgroundColor`/`boxShadow` на хост лотка и летящий кусочек.
15. **Проверка формы без устройства:** `node <temp>/mosaic-path-check.mjs` (импортирует `mosaicPath.ts` напрямую, Node 24) — площади всех кусочков в сумме ровно `size²·level²` и точки стыков совпадают; в браузере — `document.elementFromPoint` против `Path2D` (вне формы `image` не хитается).
16. **Вход на экран ждёт прогресс (`progressLoaded`).** `level` стартует `2`, а сохранённый приходит из AsyncStorage — холст/лоток и 💡/🔄 рендерятся только после чтения (`progressLoaded`), иначе первый кадр рисует 2×2 и тут же перестраивается в 3×3/4×4 (прыжок раскладки), а кнопки мигают на онбординге. `cleanup` у `useFocusEffect` снимает `dragLock`/`dropToken`/`pieceStart` и очищает `drag`/`hintId`: уход с экрана посреди жеста не должен оставлять залипшую блокировку. `BoardCell` — `accessible` + `accessibilityRole="image"` (один `accessibilityLabel` без `accessible` VoiceOver не читает).

---

## snake.tsx — архитектура (актуально на 2026-11-09 — экран разнесён)

| Файл | Что внутри |
|------|-----------|
| `src/app/snake.tsx` | Оркестрация: тик-движок (`useFrameCallback` + `tickFn`, анти-джиттер — НЕ выносить), раунды (`applyRound`/`startRound`), жесты (PanResponder → угол 360°), аудио-цепочки/cleanup, AsyncStorage-загрузка уровня/скина |
| `src/utils/snakeEngine.ts` | Чистая математика: `Point`/`PixelPoint`, `normalizeAngle`/`vectorToAngle`/`cellCenter`/`near`/`wrapDelta`, `createInitialSnake`, `pickRandomWord`, `randomFreeCell`/`randomFreeCellNear`, `createWall`, `Trail`/`Obstacle`/`EventCube`/`Wall`/`GameState`/`WordLevel`/`Skin`, `PRAISE_PHRASES`/`nextPraise` |
| `src/data/snakeMechanics.ts` | Настройки механик: `MECHANICS_BY_LEVEL`/`EMPTY_MECHANICS`, `WALL_*`/`CUBE_*`/`MAGNET_*`/`CAT_*`/`STREAK_*`/`PORTAL_*`/`OBSTACLE_EMOJI`, аудио-карты `MUSIC_FILE`/`WEATHER_SOUND_FILES`/`WEATHER_LOOP_VOLUME`/`WEATHER_VOICE_KEY` (перенесены дословно, слои НЕ объединять) |
| `src/components/snake/SnakeSegment.tsx` | `SnakeSegment` (memo с компаратором) + `AnimatedEye` + `TrailDot` |
| `src/components/snake/BoardSprites.tsx` | `CatSprite`, `ObstacleSprite`, `EventCubeSprite` + `CubeRing` |
| `src/components/snake/BonusSprites.tsx` | `StarBonus`, `MagicOrb` |
| `src/components/snake/DirectionRay.tsx` | Луч направления — **отдельный файл** (правило 12: рисует, геометрию ведёт tickFn экрана) |
| `src/components/snake/PortalSprite.tsx` | Порталы — **отдельный файл** (правило 12) |
| `src/components/snake/SparkFx.tsx` | `EatSpark`/`SplashEffect` (+ приватный `SparkParticle`) |
| `src/components/snake/Hints.tsx` | `HintArrow`, `GuidelineDots`, `EdgeLetterArrow` |
| `src/components/snake/Joystick.tsx` | Джойстик управления |
| `src/components/snake/Toasts.tsx` | `StreakToast`, `BoardToast` |
| `src/components/snake/TargetLetter.tsx` | `TargetLetter` + `HeartFly` |
| `src/components/snake/BackgroundFx.tsx` | Небо/декор фона |
| `src/data/snakeWords.ts` | `GameWord`, `SNAKE_WORDS` (34 слова, картинки из `assets/images/words`) |
| `src/data/snakeCategories.ts` | `SnakeCategory` (`all/animals/food/things`), `SNAKE_CATEGORIES`, `wordsForCategory` |
| `src/data/snakeBadges.ts` | `SnakeStats`, `SnakeBadge`, `SNAKE_BADGES` (5 бейджей с `check`) |
| `src/data/snakeWeather.ts` | Погоды, палитры, `pickSnakeWeather`, `WEATHERS_BY_LEVEL` |
| `src/utils/snakeStorage.ts` | Ключи `@alphabet_snake_*`: альбом, категория, бейджи, ежедневная награда, настройки родзоны, сброс |
| `src/components/snake/WeatherLayer.tsx` | Слой погоды (Reanimated, частицы/интро) |
| `src/app/word-album.tsx` | «Альбом слов»: сетка собранных слов + категории |
| `src/app/parent-zone.tsx` | Родительская зона: PIN «звезда ×3», скорость, тумблеры, скин, бейджи, сброс |

Правила:

1. **Движение — только пиксельное и через `segmentTargets`/`tweenDuration`.** `tickFn` пишет цели в shared values, сегменты тянутся `useAnimatedReaction`. Никаких `left/top` у змейки.
2. **Состояние для обработчиков — в ref** (`snakeRef`, `letterPosRef`, `roundTokenRef`, `parentCfgRef`, `categoryRef`, `catWarnedRef`). Колбэки мемо-сегментов стабильные.
3. **Онбординг (3.1):** первый раунд сессии — `EMPTY_MECHANICS` и темп 600 мс; `isOnboardingRef` снимается в `handleWordComplete` после первого слова.
4. **Механики (3.2 + 4.3):** `MECHANICS_BY_LEVEL` (лужи/паутина/кот/стены/порталы/кубики/погода) поверх неё гасят тумблеры `parentCfg` (кот/кубики/погода). Скорость — `speedMs = базовая × SNAKE_SPEED_FACTOR[speed]`.
5. **Отскок от стены — по нормали:** `2·φнормали − угол`, при скользящем ударе ±90°; звук `'bonk'` (не `'wrong'`).
6. **Idle-пауза (3.5):** без ввода >3 с шаг ×2, >6 с `tickEnabled.value = false`; любой ввод в `handleAngleChange` возвращает движение. При `reduceMotion` не замедляем.
7. **Кот (3.3):** расстояние до головы — `catDist`; при ≤2 клетках красная пульсирующая обводка (при `reduceMotion` статичная), «Кот близко!» — один раз за раунд (`catWarnedRef`).
8. **Награды (3.7/4.4/4.5):** звезда летит из карточки в чип ⭐ (`measureInWindow`, Reanimated, 600 мс, дуга; при `reduceMotion` — пропуск). Ежедневная +5 ⭐ и новые бейджи — тостом `BoardToast` на уровне корня (выше карточки победы). Поглаживание: каждое 5-е — +1 ⭐.
9. **Альбом:** `markWordCollected` в `handleWordComplete`; бейджи проверяются там же (`awardSnakeBadges` со статистикой `bestWords/albumSize/stars`). Категория и настройки родзоны перечитываются в `useFocusEffect` — возврат с других экранов применяется к следующему слову.
10. **Руление — молча (2026-10-27, запрос владельца).** В `handleAngleChange` **нет `playSfx`**: «click» на каждый значимый поворот при активном свайпе сливался в треск (десятки вызовов в секунду). Звук остался только на событиях: съел букву (`correct`), стена (`bonk`), победа (`win`), звезда (`star`), кнопки UI (`click`). Вибрация руления сохранена, но напрямую через `Haptics.impactAsync(Light)` и с паузой `TURN_HAPTIC_MS` (200 мс) — иначе `impactAsync` шёл на каждый `pointermove` и давал непрерывный гул. Не возвращать `playSfx` в руление и не убирать паузу у вибрации.
11. **Голос — только mp3 + `reportMissingVoice` (2026-11-03, задача D).** Все `Speech.speak` из змейки убраны (было 22): фразы — `actions/`, буквы — `bukvi/`, слова — `words/`, звать `play*Sound` и при `played === false` — `reportMissingVoice(kind, key)` (Dev-only `console.warn`, паттерн `memory.tsx`; врёт при выключенной озвучке — знать). Исключение-осознанность: повышение уровня — **тишина** (записи «Уровень N» нет, ключ не выдуман; место помечено комментарием в `handleWordComplete`). Задание раунда — `playVoiceSequence` (`soberislovo` + слово + на 1-м раунде буква) — единственная склейка экрана; `cancel` её handle-ref`а (`taskVoiceRef`) в cleanup. Голос погоды — mp3-карта `WEATHER_VOICE_KEY` рядом с `WEATHER_LOOP_VOLUME` (это **не** лупы `WEATHER_SOUND_FILES`, слои не объединять). Аудит и UX-бэклог — `docs/snake-audit-2026-11-03.md`.
12. **Спрайты — вектор (`react-native-svg`), не эмодзи (2026-11-03, задачи A/C).** «Луч направления» — `DirectionRay` (шеврон из трёх `Path`, бокс `raySize`, арт `0.7·raySize`), порталы — `PortalSprite` (пунктирное кольцо с вращением, `reverse` у выхода). Геометрия (`rayPos`/`rayAngleDeg`/`raySize`, позиции порталов/телепорт в `tickFn`) не менялась — компоненты только рисуют. У обоих есть `reduceMotion`-ветки (статичный кадр) и `pointerEvents="none"`. Ёжик-помощник (`HelperPet`) удалён — дублировал `HintArrow`; подсказка «где буква» — только стрелка через 10 с и mp3 «Ищи букву!» через 5 с.
13. **Не ломать:** wrap-around, rope-follow, анти-джиттер (`segmentTargets`/`tweenDuration`/`tickAccum`), `reduceMotion`, `r.isSmall`/`r.isTablet`, погоду; `Speech.stop()` перед mp3-фразой остаётся (гасит хвост чужой TTS-фразы), но сам `Speech.speak` в змейке запрещён (правило 11). Плюс: **не читать `.value` shared value во время рендера** (Reanimated strict-варнинги = джанк на web; позиции сегмента инициализируются пропом `initX/initY`, дальше ведёт `useAnimatedReaction`).

---

## Звук — архитектура (актуально на 2026-10-30)

| Файл | Что внутри |
|------|-----------|
| `src/utils/audioEngine.ts` | Один `AudioContext` (react-native-audio-api), реестр `SOUND_SOURCES`, **таблица `SOUND_PARAMS`** (громкость + питч на каждый звук), тип `PlayOpts`, ленивый декод по требованию с кэшем (`getBuffersFor` — с 2026-11-09 initAudio резолвится сразу после создания контекста, 39 SFX декодируются в фоне, boot и первый тап их НЕ ждут), канальные буферы с **LRU-бюджетом PCM 48 МБ** (`cacheVoiceBuffer`, слоистая предзагрузка), `warmVoiceAssets(канал, sources: WarmAssetSource[])` (буферный прогрев без игры; **тип WarmAssetSource = number | string | {uri} — в бандле require() на web отдаёт строку/дескриптор, а не число; typeof-фильтры ассет-модулей запрещены**) + `warmLetterAssets`, `playSound(key, opts?)` (очередь первого тапа — `pendingSound`), `playLoop`/`LoopHandle`, `stopAllSounds`, `isAudioReady`, экспорт общего контекста (`getAudioContext`/`resolveAssetSource`) для музыки |
| `src/data/mediaWarm.ts` | ЧИСТЫЕ данные прогрева (без сети): наборы Tier 2 «экран → каналы → модули», дефолтные слова/картинки Tier 1, дублированные списки слов экранов с локальными пулами (memory/missing-letter/trace-letter — TODO вынести в data/). Хелперы `wordSources`/`syllableSources` — БЕЗ typeof-фильтра (см. audioEngine) |
| `src/utils/mediaPreloader.ts` | Слоистая предзагрузка Tier 0–3 (2026-11-09): `preloadTier0` (логотипы — boot ждёт с потолком 2.5 с, splash держится), `preloadTier1Background` (33 буквы mp3 + слова ПЕРВОГО варианта (33) + 38 постеров видео + 30 дефолт-картинок — «первый тап любой буквы обслужен из памяти»), `preloadForRoute(route)` для 12 игровых экранов, `scheduleIdlePreload` (картинки слов в HTTP-кэш по idle). Экраны вызывают только `preloadForRoute`; стишки/actions/музыка НЕ греются (память) |
| `src/utils/musicPlayer.ts` | Фоновая музыка: плейлист `MUSIC_TRACKS` (10 треков `assets/audio/music/`), `MUSIC_VOLUME 0.15` / `MUSIC_DUCKED 0.08`, кроссфейд стыков (запланированное затухание + fade-in 0.8 c + страховка `onEnded`), master-gain канала, ducking (`duckMusic`/`unduckMusic`), `startMusic`/`stopMusic`/`setMusicEnabled`/`pauseMusic`/`resumeMusic`, ключ `@alphabet_music_enabled`, кэш «только текущий + следующий буфер» |
| `src/utils/sounds.ts` | `SoundName` → `AudioKey`, настройка «звук вкл/выкл», вибрация (`expo-haptics`), `playSfx(name, opts?)` |
| `src/utils/voiceSequence.ts` | `playVoiceSequence(steps, { gapMs }) → { cancel, totalMs }` — склейка «фраза + буква», «фраза + слово», «буква + слово»: шаги играют поочерёдно с задержками из карт длительностей; новый вызов отменяет предыдущий (один голосовой поток); TTS-фолбэк для буквы/слова, у action — поле `fallback` |
| `src/utils/speech.ts` | Единая точка TTS: `Speech.speak` молчит при выключенной озвучке, `Speech.stop` работает всегда; **вокруг каждой фразы — ducking музыки** (счётчик налагаемых фраз + страховка: нет колбэка TTS за 30 с — unduck принудительно) |
| `src/contexts/MusicContext.tsx` | React-контекст музыки: кнопка 🎵 в шапках и тумблер родзоны (`parents.tsx`) читают одно состояние; синхронизируется с модулем через `onMusicEnabledChange` (провайдер монтируется раньше чтения AsyncStorage — без подписки кнопка «врала» после перезагрузки) |
| `src/components/MusicButton.tsx` | Кнопка «Музыка вкл/выкл» — правый край шапки каждого экрана (44–48 px, 🎵/🔇, off — opacity 0.5) |
| `src/utils/letterAudio.ts` | `LETTER_AUDIO` (33 буквы → mp3 из `assets/audio/bukvi/`), `WORD_AUDIO` (84 слова → mp3 из `bukvi/words/`), `hasLetterAudio`/`getLetterAudio`/`getWordAudio`, `LETTER_DURATIONS_MS`, `WORD_DURATIONS_MS` (ffprobe 2026-10-29). Записи имён букв и слов — НЕ TTS и НЕ SFX |
| `src/utils/actionAudio.ts` | `ACTION_AUDIO` (87 фраз — «Молодец!», задания, похвалы, кот, погоды; ключ = имя файла без `.mp3`; Транслит владельца), `ACTION_DURATIONS_MS` (87) |
| `src/utils/rhymeAudio.ts` | `RHYME_AUDIO` (33 стиха по буквам; имена папки styhi/ отличаются от bukvi: h/c/ui/myagznak/eee), `RHYME_DURATIONS_MS` (ffprobe) |
| `src/utils/verseAudio.ts` | `VERSE_AUDIO` (89 стихов слов build-word → mp3 из `assets/audio/styhi_words/`, ключ = слово lower, файл = slug слова из `bukvi/words/`; набор 2026-11-03), `VERSE_DURATIONS_MS` (89, ffprobe; 3.15–5.80 с), `hasVerseAudio`/`getVerseAudio`/`getVerseDuration`. Не путать с rhymeAudio (там буквы) |
| `src/app/_layout.tsx` | `initAudio()` + `loadSoundSettings()` + `loadMusicSettings()` → `startMusic()` в `useEffect` при старте (рендер не блокируется); всё дерево обёрнуто в `MusicProvider` |
| `assets/sounds/` | **39 mp3** (34 one-shot 1.000 с ~137 kbps + 5 погодных лупов 15 с), 9 групп вариантов; в коде активны 37 (сироты `slide2/slide3.mp3`, файл `fog` не записан). Старые `click_v4/star_v2/wrong_v3/win/correct/pop/bonk.wav` удалены в Wave 0 по Ревью 8 (история в git) |
| `scripts/generate-sfx.js` | Исторический генератор WAV (синусы + шум + огибающие), `node scripts/generate-sfx.js`. Текущий набор 39 mp3 — **внешняя генерация владельца 2026-10-30**, генератор его не воспроизводит; актуальные замеры громкости/тембра — `SOUNDS_AUDIT.md` (итерация 5) |
| `scripts/analyze-sfx.js` | Спектральный аудит WAV: доминанта, онсет-центроид, A-сдвиг, доля энергии >2 кГц, вердикт. `node scripts/analyze-sfx.js` |
| `scripts/sfx-ab.js` | Автономная страница «было/стало» (WAV в base64 + кнопки + замеры) для прослушивания владельцем |
| `SOUNDS_AUDIT.md` | Инвентаризация: замеры по каждому файлу, где используется, план правки |

Правила:

1. **Один контекст на приложение.** Создаётся только в `initAudio()`; в экранах `new AudioContext()` не вызывать. Повторный `initAudio()` возвращает тот же промис.
2. **Буферы переиспользуются, source — нет.** `AudioBufferSourceNode` одноразовый: на каждое воспроизведение новый узел, `AudioBuffer` — из `Map`. Поэтому звуки накладываются (correct + star + win).
3. **Эффекты — только через `playSfx(name)`.** Новый звук: файл в `assets/sounds/`, ключ в `SOUND_SOURCES` + запись в `SOUND_PARAMS`, затем имя в `SoundName`/`AUDIO_KEYS`. Для UI-нажатий отдельного набора нет: везде играет `'click'` (79 вхождений `playSfx('click')` по grep на 2026-10-31: 77 в экранах + 2 в utils; пересчитывать после каждой итерации: `grep -c "playSfx('click')" src/**/*.tsx` или эквивалент) — не плодить дубли.
4. **Настройка «звук выкл» — в `sounds.ts`.** Глушит звук, вибрацию **и TTS**: тумблер в родзоне подписан «Включить озвучку — Голос читает буквы и слова». Поэтому голос — только через `utils/speech.ts`, напрямую `expo-speech` в экранах не импортировать (см. правило 13). Кэш настроек прогревается в `_layout`, `refreshSoundSettings()` вызывают экраны в `useFocusEffect`.
5. **Ошибки не роняют игру.** Нет файла/нативного модуля — `playSound` тихо пропускает; `initAudio` ловит исключение и помечает движок недоступным. **Модуль грузится лениво** (`loadAudioContextCtor()` → `require` внутри `try/catch`), а не статическим `import`: статический импорт выполняется при загрузке бандла и при отсутствии модуля (Expo Go, сборка без prebuild) роняет всё приложение в белый экран. Не возвращать статический импорт.
6. **Первый тап не теряется.** Пока `initAudio()` декодирует буферы, `playSound` складывает последний запрос в `pendingSound` (один слот, вместе с `opts`), а после `initialized = true` проигрывает его. Не убирать «как лишнее»: на слабом устройстве/медленной сети ребёнок реально успевает нажать в это окно, и без очереди звук пропадает молча.
7. **Веб.** `decodeAudioData` на web получает URI через `expo-asset`, на native — сам модуль `require(...)`. Браузерный автоплей: контекст создаётся suspended, `playSound`/`pointerdown` вызывают `resume()`.
8. **Expo Go не подходит** — библиотека содержит нативный код, нужен development build (`npx expo run:android|ios`). На web работает через Web Audio API.
9. **Фоновые лупы** (музыка/погода змейки) — `playLoop(source, volume)` + `handle.stop()`; пока файлы `null`, функции молчат.
10. **Не возвращать `expo-audio`/`expo-av` для эффектов.** Оба пакета удалены из зависимостей 2026-10-22 (вместе с плагином — он добавлял `RECORD_AUDIO`/`MODIFY_AUDIO_SETTINGS`). Для новых звуков — только `react-native-audio-api` через `audioEngine`.
11. **Манифест держим чистым.** После `expo prebuild` в `AndroidManifest.xml` не должно быть `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, `FOREGROUND_SERVICE*`: детское приложение не просит микрофон. Плагин `react-native-audio-api` уже настроен на `androidPermissions: []`/`androidForegroundService: false`.
12. **Нативная сборка на этой машине требует правки реестра.** `HKLM\SOFTWARE\Microsoft\Command Processor\AutoRun = "chcp 1251"` печатает ошибку в stdout каждого `cmd /c`, а Expo-плагин автолинковки парсит этот stdout как JSON → падение `android/settings.gradle:32`. Лечится (нужен админ): `Set-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Command Processor' -Name AutoRun -Value 'chcp 1251 >nul'`.
13. **TTS — только через `utils/speech.ts`.** В экранах пишем `import { Speech } from '../utils/speech';` (не `import * as Speech from 'expo-speech'`): обёртка режет `speak` при выключенной озвучке и оставляет `stop` рабочим всегда. Новые экраны/фразы — тем же импортом, иначе тумблер снова начнёт «врать». **Фон:** `initSpeechLifecycle()` (там же) подписывается на `AppState` и глушит голос, когда вкладка/приложение уходит в фон — эффекты в этот момент глушит `pauseAudio('hidden')`, а раньше TTS продолжал читать без ребёнка. Ставится один раз в `_layout` рядом с `initAudio()` (синхронно, до `await` старта). Возврат во вкладку ничего не возобновляет — фраза короткая.
14. **Громкость и питч — ТОЛЬКО в `SOUND_PARAMS` (`audioEngine.ts`), а не в экранах.** `playSfx('click', { volume: 0.2 })` — исключение на один вызов (переопределяет таблицу), но «сделать клик тише везде» правится в таблице. `volume` в ней **абсолютный** (итоговый gain), а не множитель: старый `DEFAULT_VOLUME` влит в неё именно поэтому. Если добавить множитель поверх — «−30 %» применится дважды, а если заменить базу «как в ТЗ» (0.7 вместо 0.55) — клик станет **громче**. Комментарии в таблице хранят исходные значения (`было 0.55 → −30 %`). **Вторая ловушка (2026-10-27):** «новый файл мягкий → ставь gain 1.0» неверно. Файлы нормализованы по **пику** (0.85), а мягкая атака снижает RMS, поэтому тихий на слух файл на gain 1.0 звучит **громче** прежнего. Громкость выравнивается по замеру, а не по «мягкости» файла: **с 2026-10-30 набор — mp3-перегенерация владельца, замеры — ffprobe ebur128 (Mmax)** (`SOUNDS_AUDIT.md`, итерация 5); `scripts/analyze-sfx.js` (RMS+A-взвешивание, RIFF-only) к mp3 неприменим. Исторический пример итерации 4 (`click_v4` файл −12.7 dB, gain 0.05 → −38.7 dB) устарел: по Mmax у нового `click.mp3` gain 0.437. **Третья ловушка (2026-10-27, итерация 4):** «5 % громкости» — это 5 % от **gain 1.0**, то есть `0.05` = −26 dB, а не 5 % от текущего 0.43. Если бы 5 % считались от 0.43, получилось бы 0.0215 (−33 dB) — разница в 7 dB. Уточнять, от какой базы процент, до правки, а не после.
15. **Питч — через `playbackRate`, не через `detune`.** `rate` ниже 1 опускает и питч, и темп (для 100-мс клика 8 % замедления не слышно). Зажимается в 0.5…2 (`clampRate`). Работает на native (`AudioBufferBaseSourceNode.playbackRate: AudioParam`) и на web (шим `react-native-audio-api` → `new globalThis.AudioBufferSourceNode(...)`, `AudioParam.value` с сеттером). **Проверено живым веб-прогоном.** ⚠️ `rate` — инструмент, а не привычка: **rate = 1 у всех 39 mp3 (2026-10-30, внешняя генерация — файл уже записан нужной высоты)**. Опускать питч кодом поверх записанного файла = двойная правка.
16. **«Писк» — это замер, а не вкус.** Детское ухо резонирует в 2–5 кГц, поэтому критерий — доля энергии выше 2 кГц и онсет-центроид (`scripts/analyze-sfx.js`, разбор — `SOUNDS_AUDIT.md`). Перед правкой звука — замерить, после — замерить снова; «на глаз» такие вещи не угадываются (`playbackRate 0.92` опустил доминанту `star` всего с 2638 до 2422 Hz — кодом писк не убрать, понадобился файл). **Атака тоже измерима:** у старых файлов 4–8 мс (это и есть «щёлк по ушам»), у новых 12–16 мс. Метрика атаки считается по первым 60 мс — у двухнотных звуков глобальный пик приходится на наложение нот, и «атака по всему файлу» врёт (показывала 110 мс вместо 13).
17. **Тембр правится в генераторе, громкость — в коде. Не наоборот.** `scripts/generate-sfx.js` держит `normalize(samples, 0.85)` у «своих» WAV: одинаковая «громкость файла» + вся арифметика приглушения в `SOUND_PARAMS` = двойного приглушения не бывает по построению. **⚠ С 2026-10-30 текущий набор — 39 mp3 внешней генерации владельца, `generate-sfx.js` их НЕ производит** (исторический генератор остаётся для будущих WAV-экспериментов); громкость выравнивается в `SOUND_PARAMS` по Mmax/LUFS (`SOUNDS_AUDIT.md`, итерация 5). Не приглушать амплитуду «для порядка» — иначе при следующей правке баланс разъедется. `ffmpeg` установлен с 2026-10-27 (9.0.2, Gyan.WinGet, `ffprobe` доступен в PATH); для mp3 уместен внешний DSP (цепочка из `SOUNDS_AUDIT.md`: volume + `asetrate` + `highshelf` + `lowpass`).
18. **`win` / `bonk` / `correct` / `pop` не трогать без нового замера.** По метрикам они нормальные (доминанты 1044 / 129 / 657 / 441 Hz, 8.9 / 0 / 1.0 / 12.5 % выше 2 кГц) и звучат как задумано: фанфара, глухой удар, тёплое арпеджио, шумовой «поп». «Искры» в `win` (1568–2637 Hz) идут с gain 0.12 и вклада в резкость не дают — не «оптимизировать» их. ⚠️ `wrong` из этого списка **выведен 2026-10-27** по прямому запросу владельца. История характера: 260→150 Hz («тупой стук», сливался с `bonk`) → двухнотье A4→F4 (**читалось как «отключение USB»**) → `wrong_v3.wav`: непрерывное нисходящее глиссандо 400→250 Hz (323 Hz, центроид 352, 0 % >2 кГц, 180 мс). **Урок: две чистые ноты подряд с паузой — это системный звук отключения устройства, а не «ой, не так».** Если понадобится ещё раз менять «ошибку» — брать слайд/шум/«плюх», а не мелодию из отдельных нот.

19. **Имена файлов SFX = `SOUND_SOURCES`, без дублей.** Текущий набор — 39 mp3 (`click.mp3`, `win.mp3`/`win2.mp3`, `hiss{,2,3}.mp3`, …); прежние `_vN`-WAV (`click_v4`, `star_v2`, `wrong_v3` и 4 одноимённых `win/correct/pop/bonk`) удалены в Wave 0 по Ревью 8 (2026-10-31, история — в git). Не заводить рядом «старую» и «новую» версии: `assets/sounds/` — ровно те 39 mp3, на которые указывает `SOUND_SOURCES` в `audioEngine.ts` (37 активных + сироты `slide2/slide3`). Забытый файл = мёртвый ассет, который однажды кто-то возьмёт «как настоящий».

20. **Закрытая среда — ограничение по сервисам, а не схема работы со звуком.** AI-сервисы (SoundsFree/SoundSFX) из этой среды недоступны (нет аккаунта/ключа); `scripts/generate-sfx.js` даёт точный контроль над доминантой, обертонами и атакой и остаётся воспроизводимым кодом в git — **но с 2026-10-30 рабочий набор 39 mp3 записан владельцем внешним инструментом, генератор его не воспроизводит** («сделать новый звук» сейчас = записать/перегенерировать mp3 и внести в `SOUND_SOURCES`/`SOUND_PARAMS` по замеру Mmax, см. `SOUNDS_AUDIT.md` итерация 5). Генератор поддерживает `smoothAttack` (косинусная атака) и `lp` у `addNoise` (0.6 ≈ 3.6 кГц «шипение», 0.9 ≈ 740 Гц «фетр») — на случай будущих WAV-экспериментов; при его правке проверять, что набор 39 mp3 не меняется (`git status` по `assets/sounds/*.mp3` чист).
21. **Семь каналов на общем контексте (2026-10-27→11-05; седьмой — 2026-11-05: добавлен `sentenceChannel` — предложения build-sentence).** Каналы: `letterChannel`, `wordChannel`, `actionChannel`, `rhymeChannel`, `syllableChannel`, `verseChannel`, **`sentenceChannel`**. `playLetterSound(letter)` (`sounds.ts`) → `playLetterAsset` (`audioEngine.ts`), `playWordSound(word)` → `playWordAsset`, `playActionSound(key)` → `playActionAsset` (`ACTION_AUDIO` в `actionAudio.ts`), `playRhymeSound(letter)` → `playRhymeAsset` (`RHYME_AUDIO` в `rhymeAudio.ts`), `playSyllableSound(syllable)` → `playSyllableAsset` (`SYLLABLE_AUDIO` в `syllableAudio.ts`, 179 записей; fallback-цепочка: `slogi/` → одинарная гласная через `playLetterSound` → TTS), `playVerseSound(word)` → `playVerseAsset` (`VERSE_AUDIO` в `verseAudio.ts`, 89 стихов слов build-word из `styhi_words/` — кнопка «🎵 Стих» на празднике), `playSentenceSound(id)` → `playSentenceAsset` (`SENTENCE_AUDIO` в `sentenceAudio.ts`, 25 фраз build-sentence из `assets/audio/sentences/` — ключ = `sentence.id` с дефисами, файл = id с `-`→`_`, у `'dozhd-idet'` файл `dojd_idet.mp3`; папка НЕ `bukvi/sentences/`, канал `sentenceChannel`). Все идут по общему типу `AssetChannel`: у канала свои `current`-источник, gain и кэш буферов, поэтому новый вызов обрывает только запись **своего** канала — слово не глушит букву, которую дослушивает, фраза не глушит слово. Играют на громкости 1 / rate 1 — в `SOUND_PARAMS` НЕ вносить, это записи имён букв, слов, фраз и стихов, не SFX. `stopAllSounds`/реклама/фон/уход с экрана гасят все **семь** каналов (источники живут в `activeSources`) — рядом с `stopLetterSound()`/`stopWordSound()` в экранах теперь и `stopActionSound()`/`stopRhymeSound()`/`stopSyllableSound()`/`stopVerseSound()`/`stopSentenceSound()`. Тумблер «Включить озвучку» действует на все семь («голос читает»), вибрации нет. `play*Sound` возвращают `false`, если записи нет / движок недоступен / пауза — caller делает TTS fallback (в build-sentence — отчёт об отсутствии записи, без TTS). Файлы букв — `assets/audio/bukvi/` (33 mp3 44.1 кГц, 0.40–1.28 с), слова — `bukvi/words/` (207 mp3, полное покрытие экранов), фразы — `actions/` (94 mp3; +7 ключей build-sentence 2026-11-05: `soberipredlozhenie`, `molodecpredlozheniesobrano`, `molodecteppotrislova`, `poprobuietoslovo`, `zdesbudet{pervoe,vtoroe,tretie}slovo`; ключ = имя файла без `.mp3`; у `'propuskaem slovo'` ключ с пробелом), предложения — `sentences/` (25 mp3, ключ = `sentence.id`), стихи — `styhi/` (33 mp3, конвенция имён ОТЛИЧАЕТСЯ от bukvi: Х=h, Ц=c, Ы=ui, Ь=myagznak, Э=eee), стихи слов build-word — `styhi_words/` (89 mp3, slug = файл слова в `bukvi/words/`, перечень — `AUDIO_stihi_build-words.md`); m4a туда не класть: Chrome не декодирует AAC в `decodeAudioData` (проверено — «Unable to decode audio data»). **Где подключено (2026-11-05):** имя буквы/слово — `study`, `game`, `missing-letter`, `memory`, `snake`, `mosaic`, `build-sentence`, `word-album`; фразы-действия — `game`, `missing-letter`, `memory`, `mosaic`, `snake`, `zaitsev-cubes`, `build-word`, `trace-letter`, `study`, `match3`, `word-album`, `parent-zone`, `build-sentence`; предложения целиком (`sentences/`, `sentenceChannel`) — `build-sentence` (тап по карточке + победная цепочка; TTS в файле = 0, 2026-11-05); стих (буквы) — `study` (`RhymeModal`); стихи слов build-word — `build-word` (кнопка «🎵 Стих» на празднике). **Склейки через `playVoiceSequence` (`utils/voiceSequence.ts`, 2026-10-30):** «Найди букву» + буква — game и bubbles (задание раунда); «Какая буква потерялась?» / «Потерялась буква» + mp3-буква — missing-letter (старт пузла и подсказка 💡, после 2 ошибок — `poprobuiesherazpoteryalasbikva`); «Нарисуй» + слово и отгадка «буква + слово» — trace-letter (слово всегда в именительном из `Task.word`, не `say`); погоды bubbles — карта `WEATHER_VOICE`, молния `molnii`/магнит `magnit`; хлопание целевого шарика bubbles — `буква + слово`. Cleanup экранов (`useFocusEffect`/`useEffect`) отменяет handle-рефы `playVoiceSequence` — фраза не дочитывается в меню. Задержки «похвала → следующий звук» берутся из `ACTION_DURATIONS_MS + 200` (TTS-фолбэк — прежние 800 мс). Динамические фразы («Найди букву X», «Собери слово X», «Потерялась буква X», «Уровень N», интро погод, трофеи, PremiumLockModal) — по-прежнему TTS. **Слоги — записаны** (`slogi/`, 179 mp3): слог по тапу, победная цепочка, 💡-подсказка и long press в `build-word` — файлом (обычный темп; «медленных» записей нет — не выдумывать, волна аудио build-word 2026-11-03). Запись не встаёт в очередь TTS: перед mp3 нужен `Speech.stop()` (иначе фраза и файл звучат одновременно). Стихи слов build-word — записаны (`styhi_words/`, 89 mp3, перечень и подключение — `AUDIO_stihi_build-words.md`; канал `verseChannel`, «стих — один голосовой поток»: перед стихом гасятся остальные mp3-каналы). Подробности и карта экранов — `docs/letters-audio-integration.md`, `docs/audio-new-assets.md`.
22. **Фоновая музыка — свой канал того же контекста, вторая настройка (2026-10-27).** `musicPlayer.ts` играет плейлист `assets/audio/music/` через `getAudioContext()` из audioEngine — **второй `AudioContext` не создавать**. Пауза рекламы/`game_api_pause` — явные `pauseMusic()`/`resumeMusic()` в `yandex.ts` (трек после паузы начинается заново); сворачивание вкладки — НЕ явной паузой: suspend контекста из `pauseAudio('hidden')` сам замораживает/возобновляет музыку в той же позиции (источник музыки НЕ в `activeSources`, чтобы `stopAllSounds` его не убивал). Ducking речи живёт в `speech.ts` (счётчик налагаемых фраз), а не на экранах; громкости — только `MUSIC_VOLUME`/`MUSIC_DUCKED` в `musicPlayer.ts`. Записи букв/слов (`playLetterSound`/`playWordSound`) играют поверх музыки на `MUSIC_VOLUME = 0.15` — **осознанно** (решение владельца, Q2 Ревью 6): TTS duck'ается через `speech.ts` (0.15 → 0.08), mp3 не duck'ается — записи короткие и чётко слышны на фоне 0.15; менять — только по решению владельца. Настройка музыки — отдельный ключ `@alphabet_music_enabled`, в `RESET_KEEP_KEYS` (это предпочтение, не прогресс); с «Включить озвучку» (SFX+голос) НЕ смешивать. Память: в кэше только текущий и следующий буферы — не «предзагрузить все 10» (декодированный PCM в десятки раз больше mp3). Музыка сжата до MP3 VBR ~62–93 kbps @ 44.1 kHz (`-q:a 7`, подбор и таблица — `docs/music-sources.md`); нетронутые оригиналы 192 kbps — в `assets/audio/music/originals/` (в `.gitignore`, на диске всегда есть). Видео — H.264 `yuv420p` + faststart уже в исходниках; событийные mp4 (`assets/images/events/`) сжаты CRF 25 (~4.2 MB, оригиналы в `events/originals/`, таблица — `docs/video-sources.md`), буквенные 33 шт. не превышают бюджет и не перекодировались; аудиодорожек в видеофайлах нет и код всегда глушит плееры (`p.muted = true`) — звук только через аудио-движок.

---

## Быстрый старт для агента (этот репозиторий)

1. Прочитать этот файл и `Readme.md` (раздел «Что сделано» за последнюю дату и раздел `study.tsx`).
2. Проверка типов: запускать напрямую `node node_modules\typescript\bin\tsc --noEmit --pretty false` (обёртка `npx.cmd` в этой среде даёт нечитаемый вывод). Пустой вывод = ошибок нет. Быстрая сводка «типы + окружение» — `npm.cmd run check`, диагностика нативной сборки — `npm.cmd run check:android` (`scripts/check-env.js`). `match3.tsx` переработан агентом 2026-10-15 (drag&drop, взрывы, полёт звезды) и компилируется чисто — это не незакоммиченная работа владельца. Если tsc показывает ошибки в файлах bubbles/study — это, скорее всего, параллельная сессия, не править без запроса.
3. Не трогать TODO-разделы `Readme.md` и незакоммиченные файлы владельца (см. «Правила работы»).
