# AGENTS.md — AlphabetKids

Проект: **AlphabetKids** — обучающая игра «Азбука» для детей 2–7 лет (RU-язык).
Основная цель публикации: **Яндекс Игры** (HTML5 веб), в будущем — Android (RuStore).

Карта документации — читать по мере надобности, не всё сразу при старте:

- **`PROJECT_STATE.md`** — текущее состояние: что работает, известные проблемы, ссылки.
- **`PROJECT_HISTORY.md`** — историческая справка: полный паспорт-дневник (журнал работ по датам, экраны, утилиты, ключи AsyncStorage). Читать только под конкретную задачу/дату.
- **`AGENTS_HISTORY.md`** — исторические архитектуры экранных зон (study/bubbles/mosaic/snake) и полный звук-раздел с датированными решениями. Читать при правке соответствующей зоны.
- **`docs/INDEX.md`** — карта отчётов: актуальные + архив `docs/archive/` (отчёты ≤ 2026-10-31).
- **`Audio2.md` / `Pictures.md`** — источники правды по ассетам.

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

**Инцидент cp1251 (нативная сборка на этой машине):** `HKLM\SOFTWARE\Microsoft\Command Processor\AutoRun = "chcp 1251"` печатает ошибку в stdout каждого `cmd /c`, а Expo-плагин автолинковки парсит этот stdout как JSON → падение `android/settings.gradle:32`. Лечится (нужен админ): `Set-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Command Processor' -Name AutoRun -Value 'chcp 1251 >nul'`.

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
│   ├── study.tsx            # Алфавит (сборка экрана + логика; детали — AGENTS_HISTORY.md)
│   ├── bubbles.tsx          # Шарики (физика, погоды, спецшарики — самая «живая» механика)
│   ├── game.tsx, match3.tsx, build-word.tsx, build-sentence.tsx,
│   ├── missing-letter.tsx, memory.tsx, trace-letter.tsx, snake.tsx,
│   ├── mosaic.tsx           # Мозаика (drag&drop кусочков; детали — AGENTS_HISTORY.md)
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

- **Хранение:** AsyncStorage, все ключи с префиксом `@alphabet_*` (см. таблицу ключей в PROJECT_HISTORY.md). Настройки — `getSettings()`/`saveSettings()` в `utils/storage.ts`; для синхронного чтения в первом кадре есть `getCachedSettings()` (кэш греется в `getSettings()`, при старте — через `loadSoundSettings`). Настройка `syllableCounts` (2/3/4 слога) читается «Собери слово»: пул строит `indicesForSyllableCounts()` из `data/buildWords.ts`, пустой фильтр → весь пул.
- **Ориентация:** жёсткого гейта больше нет. Нативно — `useOrientationLock` (`utils/orientation.ts`): телефоны landscape, планшеты обе. Веб — мягкая рекомендация `OrientationHint` (`components/orientation/OrientationHint.tsx`): мобильный телефон в портрете → модалка «Лучше горизонтально» → «Продолжить» (флаг `@alphabet_orientation_hint_dismissed` = `'1'`, навсегда); подсказка ждёт закрытия ежедневной награды на главном меню (`utils/streakGate.ts`).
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

- Всё должно работать на **react-native-web**: избегать библиотек с «чисто нативным» поведением без веб-поддержки; анимации — встроенный `Animated` (успешно работает и на web, и на Android), кроме погоды в `bubbles` — она на **Reanimated 4** (web-поддержка подтверждена: rAF + прямые записи transform; см. правило 15 раздела bubbles в AGENTS_HISTORY.md).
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
15. **Веб-сборка — один бандл, `asyncRoutes` выключен (2026-11-17).** `app.json` → плагин `expo-router` с `asyncRoutes: { default: false, web: false }`. Прежняя схема (`web: 'production'`, чанк на маршрут, стартовый бандл 2.94 МБ) давала P0: SPA-переход из меню на `/parents`, `/trophies` (и, по-видимому, другие маршруты без prefetch) оставлял пустой экран — экран смонтирован, но без детей, чанк приходил со статусом 200, ошибок не было. Прямой заход работал. Замер 2026-11-17: стартовый JS 2.94 → 3.59 МБ (+0.65 МБ, десятичные); в фазе 2 в старом документе стояла цифра «2.2 МБ» — она не подтверждена, не использовать. **Цена принята владельцем**; причина в expo-router/React при async routes **не выяснена** — отдельная задача (сравнить версии на коммитах до 2026-11-16). Не возвращать `web: 'production'` без проверки SPA-переходов на `/parents`, `/trophies`, `/snake`. Prefetch-лесенка меню (`index.tsx`, 600 мс + 220 мс на маршрут) пока не тронута: при одном бандле её нужность не проверена, решение — отдельная задача (см. правило 16 про mount-эффекты). Меряется `node node_modules\typescript\bin\tsc` + разбор `dist/index.html` (список скриптов на страницу).
16. **`router.prefetch` на web МОНТИРУЕТ экраны, и их mount-эффекты исполняются.** Замер 2026-10-30: prefetch-лесенка меню (правило 15) без жеста говорила заданиями всех прогреваемых экранов («Собери слово…», «Найди букву», «Собери предложение», «Собери картинку» — замер в `docs/archive/startup-audio-fix.md`). Отсюда правило: **любой mount-эффект экрана, который играет mp3/TTS/SFX, обязан быть под гейтом «первый тап уже был»** — `hasUserGesture()` из `utils/firstGesture.ts` (общий флажок: на web — слушатели pointerdown/touchstart/keydown в module-scope; на native — всегда открыт, prefetch-монтирований там нет). Для склеек гейт уже встроен в `playVoiceSequence` (`utils/voiceSequence.ts`); прямые mount-озвучки в snake, zaitsev-cubes, build-word, build-sentence, mosaic гейтятся по строке на месте. Не убирать prefetch-лесенку вместо гейтов (правило 15 важнее) и не переносить гейт в audioEngine/speech — чинится на источниках.
17. **Портрет телефона — раскладка по `r.isMobilePhone && r.height > r.width`, без правок ландшафта/десктопа.** Декоративные пазловые выступы mosaic заходят в шапку на 6–12 px — принято, поле не сдвигаем. Холст mosaic 4×4 по геометрии ≥ 280 px (расчёт 294 px, 2026-11-17), live не проверен: уровень 4 из localStorage не применился. Слоги build-word на портрете: шрифт ≤ 44, высота (тап-зона) та же, ряд переносится.
18. **После изменения раскладки (шрифт/размер/позиция/flexWrap) — обязателен прогон раунда (тап → полёт → победа → «Далее»), не только начальный замер.** Начальный замер может врать: зоны касания сдвигаются, кубики zaitsev видны только в раунде. Проверено раундом 2026-11-17: build-word портрет 3/3, ландшафт 1/2 (второй раунд не дошёл до победы за 1.5 с — не разобрано). Не проверено раундом: missing-letter, build-sentence, zaitsev-cubes (драйвер выбрал подпись под картинкой, а не кубик).
19. Декор build-word / build-sentence за левым краем на ландшафте 568×320 (картинка l −37/−43) — было до 3A (сверено с `14b0984`), не регресс.

---

## Известные проблемы — не чинить молча (если не входит в задачу)

Список и детали — в **`PROJECT_STATE.md`** (раздел «Известные проблемы»); исторический контекст — `AGENTS_HISTORY.md`. Не усугублять: осиротевший `src/global.css`, остаток `study.tsx` ≈ 1070 строк, палитра букв как цвет текста (3 оставшихся места — LetterCell/memory/build-word; решение владельца).

---

## Правила работы в этом репозитории

- **Бортовой журнал разработчика** (`showcase/src/pages/index.html`, блок `#devlog`): если просят добавить запись в дневник, новая запись **всегда вверху** списка. Весь список держать отсортированным от самой новой записи к самой старой (по дате в `<time datetime>`).

- После заметных изменений — **обновить `PROJECT_STATE.md`** (актуальное состояние + 1–2 строки о волне в «В работе»); подробный дневник `PROJECT_HISTORY.md` ведёт владелец.
- **Коммиты — атомарные:** одна логическая единица работы = один коммит; не смешивать несвязанные правки. Реструктуризацию документации тоже коммитить кусочками (паспорт / правила / отчёты).
- **Версии зависимостей не поднимать и `package.json`/`app.json` не менять без задачи:** совместимые версии — только `npx.cmd expo install <package>` (в т.ч. `--fix`).
- `Audio2.md` (техзадание и карта записей озвучки) и `Pictures.md` (инвентаризация картинок) — **источники правды по ассетам**, сверены с диском 2026-10-30. При добавлении записей (`audio/`) или картинок (`images/videos`) обновлять их **вместе с README (теперь PROJECT_HISTORY.md) и PROJECT_STATE.md**; не переоткрывать сверку без причины.
- TODO-разделы PROJECT_HISTORY.md и незакоммиченные файлы владельца (`.env`, `opencode.json`, `skills/`, картинки в `assets/`) — **не трогать и не удалять**.
- **Новые экраны проверять в портрете mobile phone (320×568, iPhone UA), а не полагаться на жёсткий гейт.** Жёсткого гейта больше нет — только `OrientationHint`. Если экран в портрете ломается — фиксировать в отчёте волны; отдельная волна `portrait-layout-fixes` — по необходимости.
- Перед «фиксы мёртвого кода» крупного характера (например, система жизней/GameOver) — спросить владельца.
- Style-кодемод для массовой замены цветов/радиусов/теней уже применялся; его логика — карта «hex → токен, литерал → SIZES» (при новых файлах — сразу писать на токенах).
- При изменении study (`study.tsx`, `components/study/`, `data/alphabet.ts`, `utils/studyColors.ts`, `utils/sparkSound.ts`) — обновить раздел «study.tsx — архитектура» в `AGENTS_HISTORY.md` и строки экрана в `PROJECT_STATE.md`.

---

## Правила звуковой системы (кратко)

Полная архитектура и все 22 правила — **`AGENTS_HISTORY.md`** (раздел «Звук — архитектура»); ниже — только то, что обязано действовать в каждой задаче:

1. **Один `AudioContext` на приложение** — создаётся только в `initAudio()` (`utils/audioEngine.ts`); в экранах `new AudioContext()` не вызывать.
2. **Эффекты — только `playSfx(name)`** (`utils/sounds.ts`); новый звук = mp3 в `assets/sounds/` + ключ в `SOUND_SOURCES` + запись в `SOUND_PARAMS`, затем имя в `SoundName`/`AUDIO_KEYS`. Для UI-нажатий везде играет `'click'` — не плодить дубли.
3. **TTS — только через `utils/speech.ts`** (`import { Speech } from '../utils/speech';`): обёртка режет `speak` при выключенной озвучке, `stop` работает всегда. Напрямую `expo-speech` в экранах не импортировать.
4. **Не возвращать `expo-audio`/`expo-av`** — удалены 2026-10-22; для новых звуков только `react-native-audio-api` через `audioEngine`.
5. **Громкость и питч — только в `SOUND_PARAMS`** (`volume` — абсолютный итоговый gain, а не множитель; питч — через `playbackRate`); у записей 2026-10-30 `rate = 1` — не опускать питч кодом поверх записанного файла. Замер до и после (`SOUNDS_AUDIT.md`).
6. **Семь голосовых каналов** (letter/word/action/rhyme/syllable/verse/sentence) играются через `play*Sound`; канал обрывает только свою запись. `stopAllSounds`/реклама/уход с экрана гасят все семь — в cleanup рядом со `stopLetterSound()`/`stopWordSound()` звать остальные `stop*Sound()`.
7. **Первый тап не теряется:** очередь `pendingSound` в `playSound` — не убирать «как лишнее».
8. **Записи букв/слов/фраз/стихов играют громкостью 1 / rate 1** — в `SOUND_PARAMS` их НЕ вносить: это не SFX.
9. **Манифест держим чистым:** после `expo prebuild` в `AndroidManifest.xml` не должно быть `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, `FOREGROUND_SERVICE*`.
10. **Тумблер «Включить озвучку»** глушит звук, вибрацию и TTS; **музыка — отдельная настройка** (`@alphabet_music_enabled`), не смешивать.

---

## Быстрый старт для агента (этот репозиторий)

1. Прочитать этот файл, `PROJECT_STATE.md` (состояние) и — при задаче по конкретному экрану — его раздел в `AGENTS_HISTORY.md`; карта отчётов — `docs/INDEX.md`.
2. Проверка типов: запускать напрямую `node node_modules\typescript\bin\tsc --noEmit --pretty false` (обёртка `npx.cmd` в этой среде даёт нечитаемый вывод). Пустой вывод = ошибок нет. Быстрая сводка «типы + окружение» — `npm.cmd run check`, диагностика нативной сборки — `npm.cmd run check:android` (`scripts/check-env.js`). `match3.tsx` переработан агентом 2026-10-15 (drag&drop, взрывы, полёт звезды) и компилируется чисто — это не незакоммиченная работа владельца. Если tsc показывает ошибки в файлах bubbles/study — это, скорее всего, параллельная сессия, не править без запроса.
3. Не трогать TODO-разделы `PROJECT_HISTORY.md` и незакоммиченные файлы владельца (см. «Правила работы»).
