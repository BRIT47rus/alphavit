# AGENTS.md — AlphabetKids

Проект: **AlphabetKids** — обучающая игра «Азбука» для детей 2–7 лет (RU-язык).
Публикация: **Яндекс Игры** (HTML5 веб), в будущем — Android (RuStore).

Карта документации — читать по мере надобности, не всё сразу при старте:

- **`PROJECT_STATE.md`** — текущее состояние, известные проблемы.
- **`PROJECT_HISTORY.md`** — исторический дневник (работы по датам, экраны, ключи AsyncStorage) — только под конкретную задачу.
- **`AGENTS_HISTORY.md`** — архитектуры экранных зон (study/bubbles/mosaic/snake) + полный звук-раздел — читать при правке соответствующей зоны.
- **`docs/INDEX.md`** — карта отчётов (актуальные + архив `docs/archive/`).
- **`docs/ozvuchka.md`** — реестр всех озвучек: текст → файл → где лежит; ищем здесь перед любой просьбой записать голос/TTS (см. правило 10 звукового раздела).
- **`Audio2.md` / `Pictures.md`** — источники правды по ассетам.

---

## Expo/React Native — не доверять памяти

Expo ломает API каждый SDK-релиз. Перед кодом, затрагивающим Expo/RN: смотреть major-версию `expo` в `package.json`, доки `https://docs.expo.dev/versions/v<major>.0.0/`, индекс `https://docs.expo.dev/llms.txt`. Не отвечать по памяти.

## Команды (важно для этой машины)

`bun`/`bunx` не установлены; PowerShell не запускает `npx`/`npm` напрямую — **только `npx.cmd`/`npm.cmd`**:

```bash
npm.cmd run check              # tsc --noEmit + окружение (быстро)
npm.cmd run check:env          # только окружение (зависимости, ассеты, cmd AutoRun)
npm.cmd run check:android      # + java/adb/ANDROID_HOME
npm.cmd run lint               # ESLint, ~50 с — не входит в check
npx.cmd tsc --noEmit           # ОБЯЗАТЕЛЕН после каждой задачи
npx.cmd expo install <pkg>     # ВСЕГДА вместо npm add (SDK-совместимые версии)
npx.cmd expo start [--web]     # dev-сервер (веб — поведение для Яндекс Игр)
```

- Typecheck напрямую: `node node_modules\typescript\bin\tsc --noEmit --pretty false` (обёртка `npx.cmd` даёт нечитаемый вывод). Пустой вывод = ошибок нет. Ошибки в bubbles/study при чистом HEAD — вероятно, параллельная сессия, не править без запроса.
- ESLint: 0 ошибок, ~50 предупреждений — прогон не валят. Правила React Compiler **выключены осознанно** (компилятор отключён, `sharedValue.value = …` в Reanimated — единственный способ записи); **`reactCompiler: true` не поднимать** (babel-плагин установлен и включится молча).
- **cp1251-инцидент:** `HKLM\SOFTWARE\Microsoft\Command Processor\AutoRun = "chcp 1251"` ломает нативную сборку (Expo-плагин парсит stdout как JSON). Лечение (нужен админ): `Set-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Command Processor' -Name AutoRun -Value 'chcp 1251 >nul'`.

## Навигация и структура

- **Expo Router:** маршрут = файл в `src/app/` (сейчас 35 экранов: index, study, bubbles, game, match3, build-word, build-sentence, missing-letter, memory, trace-letter, snake, mosaic, word-album, parent-zone, parents, trophies, zaitsev-cubes, coloring/canvas, draw-letter, labyrinth, letter-piano, word-train, words-*, slovarnye-slova-beta, spot-it, typewriter, wake-letter, trainer*, rebus, dorozhka, skia-demo…); переиспользуемый код — **вне** `src/app/`: `src/components` (+`components/study/`), `src/data`, `src/hooks`, `src/utils`. `Link`/`router`/`useLocalSearchParams` — из `expo-router`.
- **Хранение:** AsyncStorage, ключи с префиксом `@alphabet_*` (таблица — PROJECT_HISTORY.md). Настройки — `getSettings()`/`saveSettings()` (`utils/storage.ts`); синхронное чтение в первом кадре — `getCachedSettings()` (кэш греет `loadSoundSettings` при старте).
- **Ориентация:** жёсткого гейта нет. Нативно — `useOrientationLock` (`utils/orientation.ts`: телефоны landscape, планшеты обе); веб-портрет живёт по раскладкам `r.isMobilePhone && r.height > r.width`.
- **Озвучка:** TTS — `expo-speech` (ru-RU) только через `utils/speech.ts` (подчиняется тумблеру «Включить озвучку»); звук — `react-native-audio-api` через `utils/audioEngine.ts`; вибрация — `expo-haptics`.

## Дизайн-система (НАРУШАТЬ НЕЛЬЗЯ)

1. **Hex — только в `src/utils/theme.ts` (`APP_THEME`)**; новый цвет = новый токен. Ни одного хардкод-hex в экранах/компонентах.
2. **Тени и радиусы — только через `SIZES`** (`...SIZES.shadowSm/Md/Lg/Xl`, `SIZES.radiusSm/Md/Lg/Xl/Round`) из `src/utils/sharedStyles.ts`.
3. Базовые стили экранов — `SCREEN_STYLES.safeArea` + `SCREEN_STYLES.topBar` (высота 44/52, «Назад» — общий `BackButton`).
4. Фон — `GradientBackground` (принимает `colors`/`locations`).
5. Текст на светлых/цветных подложках — тёмный `textPrimary`; белый — только где контраст проходит.

## Детская доступность (2–7 лет, принципиально)

- Крупные тапы (≥ ~44px; шарики — `hitSlop`), ничего мелкого/быстрого; `accessibilityRole`/`accessibilityLabel` на всех интерактивных элементах.
- Ребёнок не читает → **озвучка TTS ru-RU обязательна для заданий**; подсказки — эмодзи и крупные буквы.
- **Запуск приложения — молча:** ни приветствия голосом, ни стартовых SFX. Первый звук — только осознанное действие ребёнка (задания озвучиваются — это не приветствие).
- Из любого действия есть незаслуженный выход: крупная иконная кнопка (🔄, 44×44+), не текстовый линк в 11 px.
- Учитывать «Уменьшить движение» (`AccessibilityInfo`; в bubbles — замедление физики).

## Платформенные особенности (веб-first для Яндекс Игр)

- Всё работает на **react-native-web**; анимации — встроенный `Animated` (web и Android), погода bubbles — Reanimated 4 (web подтверждена).
- `AdBanner`/баннеры — **только веб** (`r.isWeb && ...`).
- `expo-haptics` на вебе — тихий no-op (`.catch(() => {})` обязателен).
- Yandex SDK — `src/utils/yandex.ts` (rewarded/interstitial/banner, fallback-заглушка); `<script>` подключается только в `+html.tsx`.
- **Звук и реклама:** сервис требует тишины во время ролика — `showRewardedVideo`/`showInterstitialVideo` зовут `pauseAudio('ad')` на `onOpen` и `resumeAudio('ad')` на `onClose`/`onError`; `beginAd()` дополнительно `Speech.stop()` (voice дочитывает фразу поверх ролика, т.к. `game_api_pause` приходит не всегда). Не убирать.
- **Диалоги — только `showKidAlert` (`utils/kidAlert`), никогда `Alert.alert`:** на react-native-web он пустой, диалог молча не показывается.

## Веб/Яндекс — обязательные правила

1. **Корневой HTML — только `src/app/+html.tsx`** (script Яндекса, мета-теги, `ScrollViewStyleReset`, мобильные запреты: `user-scalable=no` + `touch-action: manipulation`, `overscroll-behavior: none`, `user-select: none` вне input/textarea).
2. **Заголовок вкладки — `<Head>` из `expo-router/head`** в `_layout.tsx` (иначе вкладка безымянная).
3. **SDK грузится по условию и синхронно** (`document.write`): только в iframe Яндекса или на его домене (`window.parent !== window` / hostname `yandex.ru|net|com`); путь — относительный `/sdk.js` (абсолютный `https://yandex.ru/games/sdk/v2` — запасной внутри `ensureSdkScript()`).
4. **`initYandexSDK()` — один раз при старте** в `_layout.tsx`, не «когда понадобится реклама» (иначе платформа не видит инициализацию и не получает Game Ready).
5. **`LoadingAPI.ready()` — только через `markGameReady()`** из `_layout` (после облачного бутстрапа); не по таймеру и не в rAF (в фоновой вкладке rAF не идёт).
6. **`GameplayAPI`:** `setGameplayScreen(active)` из `_layout` по `GAMEPLAY_ROUTES` (12 игровых маршрутов); внутри `yandex.ts` сводится: `start()` только на игровом экране + не в рекламе + фокус, иначе `stop()`; события `game_api_pause`/`game_api_resume` подписаны там же.
7. **`isYandexPlatform()` не проверяет `window.ysdk`** (SDK его не выставляет); признаки: наш инстанс после `init()`, `YaGames`, iframe.
8. **Реклама:** `wasShown` в `onClose` уважается (отказ показа ≠ успех).
9. **Пауза звука** — `pauseAudio('ad'|'hidden')` / `resumeAudio(reason?)`: причины копятся, снимается только когда уходят все; AppState глушит звук при уходе со вкладки.
10. **Облако — `utils/cloudSave.ts`:** один ключ `alphabet_progress` = `{ v, savedAt, data }` (data = все `@alphabet_*` кроме `@alphabet_cloud_synced_at`). Старт: локально пусто ИЛИ `cloud.savedAt > syncedAt` → забираем облако; иначе отправляем локальное. Далее раз в 60 с и при уходе со вкладки, только если снимок изменился (`flush: true`).
11. **`bootstrapCloudProgress()` — до первого экрана** (в `_layout`, параллельно `initAudio`/`loadSoundSettings`; таймауты 2.5 с — без сети старт мгновенный на локальных данных).
12. **Сбросы прогресса зовут `scheduleCloudSync()`** (`resetAllProgress`, `resetStars`, `resetBestScores`, `resetSnakeProgress`, `resetMosaicProgress`).
13. **Лимиты:** `getPlayer()` 20/5 мин (инстанс кэшируется в `getYandexPlayer()`), `setData`/`getData` 100/5 мин, 200 КБ на игрока (снимок > 150 КБ не отправляется).
14. **Первый кадр — статичный сплэш `#boot-splash` в разметке `+html.tsx`** (CSS-only, до бандла React не существует), снимает `_layout` вместе с `SplashScreen.hideAsync()`. Не переносить в React и не показывать `null` вместо него.
15. **Веб — один бандл:** `app.json` → `expo-router` с `asyncRoutes: { default: false, web: false }`. **Не возвращать `web: 'production'`** без проверки SPA-переходов на `/parents`, `/trophies`, `/snake` (были пустые экраны). Prefetch-лесенку меню не трогать.
16. **`router.prefetch` на web МОНТИРУЕТ экраны — их mount-эффекты исполняются.** Любой mount-эффект, играющий mp3/TTS/SFX, — под гейт `hasUserGesture()` (`utils/firstGesture.ts`). Гейт — на источниках (для склеек он встроен в `playVoiceSequence`), не в audioEngine/speech; не убирать prefetch вместо гейтов.
17. **Портрет телефона — раскладка по `r.isMobilePhone && r.height > r.width`**, без правок ландшафта/десктопа.
18. **После изменения раскладки (шрифт/размер/позиция/flexWrap) — обязателен прогон раунда** (тап → полёт → победа → «Далее»), не только начальный замер (зоны касания сдвигаются).
19. Декор build-word / build-sentence за левым краем на ландшафте 568×320 — был и раньше, **не регресс, не «чинить»**.

---

## Известные проблемы — не чинить молча (если не входит в задачу)

Список и детали — **`PROJECT_STATE.md`** (раздел «Известные проблемы»); исторический контекст — `AGENTS_HISTORY.md`. Не усугублять: осиротевший `src/global.css`, остаток `study.tsx` ≈ 855 строк, палитра букв как цвет текста (3 места — LetterCell/memory/build-word) — решение владельца.

---

## Правила работы в этом репозитории

- **Игра «Буквоша» (`game.bukwosha.ru`, корневое приложение `src/`) — НЕ ТРОГАТЬ.** При разработке
  других игр на основе Буквоши (`laberint-game/` и будущие папки-игры) корневую азбуку не изменять:
  ни код, ни ассеты, ни стили, ни маршруты, ни зависимости. Шапку/стили/компоненты Буквоши —
  только **читать как образец** и копировать в папку новой игры.
- **Бортовой журнал** (`showcase/src/pages/index.html`, блок `#devlog`): новая запись всегда вверху; список отсортирован от самой новой к самой старой (`<time datetime>`).
- После заметных изменений — **обновить `PROJECT_STATE.md`** (состояние + 1–2 строки в «В работе»); подробный дневник `PROJECT_HISTORY.md` ведёт владелец.
- **Коммиты атомарные:** одна логическая единица = один коммит (документация — тоже кусочками).
- **Версии не поднимать, `package.json`/`app.json` не менять без задачи;** совместимые версии — только `npx.cmd expo install` (в т.ч. `--fix`).
- `Audio2.md`/`Pictures.md` — источники правды по ассетам: новые записи (`audio/`, `images/videos`) обновлять вместе с `PROJECT_STATE.md`; сверку с диском не переоткрывать без причины.
- **Не трогать:** TODO-разделы `PROJECT_HISTORY.md`, незакоммиченные файлы владельца (`.env`, `opencode.json`, `skills/`, картинки в `assets/`).
- Новые экраны проверять в портрете mobile phone (320×568, iPhone UA); если ломается — фиксировать в отчёте волны.
- Крупные «фиксы мёртвого кода» (система жизней/GameOver и т.п.) — спросить владельца.
- Изменение study (`study.tsx`, `components/study/`, `data/alphabet.ts`, `utils/studyColors.ts`, `utils/sparkSound.ts`) → обновить «study.tsx — архитектура» в `AGENTS_HISTORY.md` и строки экрана в `PROJECT_STATE.md`.

---

## Правила звуковой системы (кратко)

Полная архитектура и все 22 правила — **`AGENTS_HISTORY.md`** («Звук — архитектура»).

1. **Один `AudioContext`** — только в `initAudio()` (`utils/audioEngine.ts`); в экранах `new AudioContext()` не вызывать.
2. **Эффекты — только `playSfx(name)`** (`utils/sounds.ts`); новый звук = mp3 в `assets/sounds/` + ключ в `SOUND_SOURCES` + запись в `SOUND_PARAMS` + имя в `SoundName`/`AUDIO_KEYS`; UI-нажатия — `'click'`, дубли не плодить.
3. **TTS — только `utils/speech.ts`;** напрямую `expo-speech` в экранах не импортировать.
4. **`expo-audio`/`expo-av` не возвращать** (удалены) — только `react-native-audio-api` через `audioEngine`.
5. **Громкость и питч — только в `SOUND_PARAMS`** (`volume` — итоговый gain, не множитель; питч — `playbackRate`). Записи букв/слов/фраз/стихов играют volume 1 / rate 1 — в `SOUND_PARAMS` не вносить и не опускать питч кодом поверх записи.
6. **Семь голосовых каналов** (letter/word/action/rhyme/syllable/verse/sentence): канал обрывает только свою запись; `stopAllSounds`/реклама/уход с экрана гасят все семь — в cleanup звать остальные `stop*Sound()`.
7. **Очередь `pendingSound` в `playSound`** (первый тап не теряется) — не убирать «как лишнее».
8. **Манифест чистым:** после `expo prebuild` в `AndroidManifest.xml` не должно быть `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, `FOREGROUND_SERVICE*`.
9. **«Включить озвучку»** глушит звук, вибрацию и TTS; **музыка — отдельная настройка** (`@alphabet_music_enabled`), не смешивать.
10. **Перед новой озвучкой — ищи в `docs/ozvuchka.md`.** Текст → файл → путь: нашёл — переиспользуй готовый файл (`require` в нужную карту), дубль не записывай. Не нашёл — не включай TTS молча и не придумывай имя: сообщи владельцу точный текст и предложи папку/имя файла; владелец записывает аудио. После записи агент пережимает mp3 (96 кбит/с, mono 44.1 кГц), кладёт в нужную папку, подключает в карту + `*_DURATIONS_MS` и **обязательно дописывает строку в `docs/ozvuchka.md`** (текст, файл, где лежит).
