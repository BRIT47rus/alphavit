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

`bun`/`bunx` в проекте не установлены, а PowerShell с политикой выполнения не запускает `npx` напрямую — **использовать `npx.cmd`**:

```bash
npx.cmd expo install <package>  # ALWAYS instead of npm/yarn/pnpm add — SDK-compatible версии
npx.cmd expo start              # dev server
npx.cmd expo start --web        # веб-версия (проверять поведение для Яндекс Игр!)
npx.cmd tsc --noEmit            # typecheck — ОБЯЗАТЕЛЕН после каждой задачи
npx.cmd expo install --fix      # fix incompatible package versions
```

⚠️ **`expo lint` НЕ работает** — `eslint` не установлен в devDependencies (при попытке починить: `npx.cmd expo install --save-dev eslint` и запустить). До тех пор проверка — только `tsc --noEmit`.

### Navigation & Routing

- **Expo Router** для всей навигации. Маршруты — файлы в `src/app/` (каждый файл = экран), `_layout.tsx` — навигаторы. Переиспользуемый код (компоненты, хуки, утилиты) — **вне** `src/app/` (`src/components`, `src/utils`).
- Импорт `Link`, `router`, `useLocalSearchParams` — из `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

### Rules (Expo)

- `ios/` и `android/` в проекте нет — они генерируются (Continuous Native Generation). Никогда не создавать/не редактировать руками — настраивать через `app.json` и config plugins.
- Expo Go включает только свои модули: после добавления нативной библиотеки нужен dev build (`npx.cmd expo run:ios|android` или `eas build --profile development`).
- Предпочитать официальные Expo-модули сторонним библиотекам. Docs: https://docs.expo.dev/versions/latest/index.md

---

## Структура проекта

```
src/
├── app/            # 13 экранов = маршруты Expo Router
│   ├── index.tsx            # главное меню (11 кнопок, премиум-модалки, ежедневная награда)
│   ├── study.tsx            # Алфавит (сборка экрана + логика; детали — раздел «study.tsx — архитектура»)
│   ├── bubbles.tsx          # Шарики (физика, погоды, спецшарики — самая «живая» механика)
│   ├── game.tsx, syllables.tsx, match3.tsx, build-word.tsx,
│   ├── missing-letter.tsx, memory.tsx, trace-letter.tsx, snake.tsx,
│   ├── trophies.tsx         # рекорды/достижения
│   └── parents.tsx          # родительский контроль (защита — пример из примерения)
├── components/     # BackButton, GradientBackground, PremiumLockModal, AdBanner
│   └── study/      # компоненты экрана study (LetterCell, DisplayCard, FilterBar, ...)
├── data/           # alphabet.ts — буквы, варианты слов, стихи, VIDEO_MAP (study)
├── hooks/          # useTimers (таймеры с очисткой)
└── utils/          # storage, premium, ads, yandex, errors, adRewards, dailyGift,
                    # sounds, responsive, orientation, theme, sharedStyles,
                    # studyColors (цвета букв), sparkSound (звук искр), motion (useReduceMotion)
assets/             # картинки (слова), звуки (пока пусто), видео (33 mp4 букв)
index.html          # веб-версия с подключением Yandex Games SDK
```

- **Хранение:** AsyncStorage, все ключи с префиксом `@alphabet_*` (см. таблицу в Readme.md).
- **Ориентация:** телефоны всегда landscape, планшеты обе (`orientation.ts`).
- **Озвучка:** `expo-speech` (TTS, `language: 'ru-RU'`) + `expo-audio`; звук/вибрация — `expo-haptics`, `sounds.ts`.

---

## Дизайн-система (правила, НАРУШАТЬ НЕЛЬЗЯ)

1. **Hex-цвета — только в `src/utils/theme.ts` (`APP_THEME`).** Ни одного хардкод-hex в экранах/компонентах. Если нужен новый цвет — добавить токен в `theme.ts` и использовать его.
2. **Тени и радиусы — только через `SIZES`** из `src/utils/sharedStyles.ts` (`...SIZES.shadowSm/Md/Lg/Xl`, `SIZES.radiusSm/Md/Lg/Xl/Round`).
3. **Базовые стили экранов** — `SCREEN_STYLES.safeArea` и `SCREEN_STYLES.topBar` (стандарт: topBar высотой 44/52, кнопка «Назад» — общий `BackButton`).
4. **Фон** — компонент `GradientBackground` (градиент + декоративные пузырьки); принимает `colors`/`locations` (используется, например, для «погод» в bubbles).
5. Текст: на светлых/цветных подложках — тёмный `textPrimary` (контраст!). Белый — только там, где контраст проходит.

## Детская доступность (2–7 лет, принципиально)

- Крупные тапы (минимум ~44px, у шариков — `hitSlop`), ничего мелкого и быстрого.
- Ребёнок не читает → **озвучка TTS ru-RU** обязательна для заданий; визуальные подсказки — эмодзи и крупные буквы.
- Учитывать системную настройку **«Уменьшить движение»** (в bubbles: `AccessibilityInfo` → замедление физики).
- `accessibilityRole`/`accessibilityLabel` на всех интерактивных элементах.

## Платформенные особенности (веб-first для Яндекс Игр)

- Всё должно работать на **react-native-web**: избегать библиотек с «чисто нативным» поведением без веб-поддержки; анимации — встроенный `Animated` (успешно работает и на web, и на Android), кроме погоды в `bubbles` — она на **Reanimated 4** (web-поддержка подтверждена: rAF + прямые записи transform; см. правило 15 раздела bubbles).
- `AdBanner` и рекламные баннеры — **только веб** (`r.isWeb && ...`).
- `expo-haptics` на вебе — тихий no-op (`.catch(() => {})` обязателен).
- Yandex SDK — `src/utils/yandex.ts` (rewarded/interstitial/banner); fallback-заглушка работает без SDK.

---

## Известные проблемы (не чинить молча, если не входит в задачу — но и не усугублять)

- `expo lint` падает: `eslint` не установлен в devDependencies.
- `src/global.css` осиротел (подключался только удалённым `constants/theme.ts`); CSS-переменные шрифтов `--font-*` сейчас не активны.
- ~~`study.tsx` — 2000+ строк, кандидат на разбиение~~ — разбит 2026-10-15 (компоненты в `components/study/`, данные в `data/alphabet.ts`). Остаток: `study.tsx` ≈ 1070 строк (сборка + логика), логика ещё может уйти в хуки (`useStudyProgress`, `useVideoFlip`) — по желанию владельца.
- ~~Система жизней/GameOver в bubbles, мёртвый код `gameStarted`/`weatherTimerRef`, цель в «Гласных» из полного алфавита~~ — исправлено 2026-10-15 (жизни убраны полностью, игра без проигрыша; рекорд пишется в таблицы трофеев).

## Правила работы в этом репозитории

- После заметных изменений — **обновить `Readme.md`** (владелец ведёт его как дневник работ; дата + раздел «Что сделано»).
- TODO-разделы Readme.md и незакоммиченные файлы владельца (`.env`, `opencode.json`, `skills/`, картинки в `assets/`) — **не трогать и не удалять**.
- Перед «фиксы мёртвого кода» крупного характера (например, система жизней/GameOver) — спросить владельца.
- Style-кодемод для массовой замены цветов/радиусов/теней уже применялся; его логика — карта «hex → токен, литерал → SIZES» (при новых файлах — сразу писать на токенах).
- При изменении study (`study.tsx`, `components/study/`, `data/alphabet.ts`, `utils/studyColors.ts`, `utils/sparkSound.ts`) — обновить раздел «study.tsx — архитектура» в этом файле и раздел `study.tsx` в Readme.md.

---

## study.tsx — архитектура (актуально на 2026-10-21)

Карта файлов:

| Файл | Что внутри |
|------|-----------|
| `src/app/study.tsx` | Сборка экрана: раскладка, состояние, видео-плееры, обработчики, подсказки |
| `src/data/alphabet.ts` | `ALPHABET`, `VOWELS`, `LETTER_VARIANTS` (слова + картинки), `RHYMES` (стихи), `VIDEO_MAP` (33 видео) |
| `src/utils/studyColors.ts` | `LETTER_COLORS`, `DARK_LETTER_COLORS`, `hexToRgba` (цвета букв из палитры `APP_THEME`) |
| `src/utils/sparkSound.ts` | `playSparkNote` (один общий `AudioContext`, web-only), `SPARK_NOTES` |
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
5. **Подсказки без текста** (ребёнок не читает). На букву — `FirstUseHint` внутри `grid` (координаты `onLayout` относительны сетки). На картинку — внутри `content`, с голосовой подсказкой. Показываются один раз.
6. **Звезда и прогресс.** Звезда летит от ячейки к прогресс-бару; координаты через `measureInWindow` относительно корневого `View` (`rootRef`, внутри `SafeAreaView`). Бар анимируется через `progressAnim` (width, `useNativeDriver: false`). 33/33 → `celebrate()`: `playSfx('win')`, конфетти, голос.
7. **Ячейки:** `key = ${filterType}-${letter}` — смена фильтра пересоздаёт ячейки и переигрывает каскад. Не возвращать `letterScales` по индексу — он ломался при фильтрах.
8. **Тач-зоны:** `MIN_TAP = 44` через `hitSlop`, `MIN_CELL = 40`. Не уменьшать ниже.
9. **«Уменьшить движение»:** `reduceMotion` из `useReduceMotion()` пробрасывается во все компоненты. При `true` — без искр, ореола, полётов, конфетти, дыхания; значения сразу в конечном состоянии.
10. **Стих:** подсветка строк приблизительная (`RHYME_MS_PER_CHAR = 75`, по длине строк), не синхронизирована с речью. Не обещать точную синхронизацию.
11. **Поведение:** тап по букве во время «Показать все» останавливает показ.
12. **Цвета и стили:** новые цвета — в `APP_THEME` (`theme.ts`), в том числе `rgba`-оверлеи (`overlayLight`, `overlayDeep`, `glassLight`, `glassSolid`, `hairline`, `sparkGlow`, `letterGlow`). Тени и радиусы — через `SIZES`.
13. **Озвучка букв/слов — стандартный `Speech.speak` (expo-speech), БЕЗ локальных аудиофайлов.** Silero-эксперимент (66 WAV + `generate_audio.py` + плееры expo-audio в study) откачен 2026-10-21 по решению владельца: скрипт, аудио и pip-библиотеки удалены. Не возвращать аудио-словари/плееры в study без явного запроса владельца. (`expo-audio` в проекте остаётся — его использует `utils/sounds.ts` для `playSfx`.)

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

## Быстрый старт для агента (этот репозиторий)

1. Прочитать этот файл и `Readme.md` (раздел «Что сделано» за последнюю дату и раздел `study.tsx`).
2. Проверка типов: запускать напрямую `node node_modules\typescript\bin\tsc --noEmit --pretty false` (обёртка `npx.cmd` в этой среде даёт нечитаемый вывод). Пустой вывод = ошибок нет. `match3.tsx` переработан агентом 2026-10-15 (drag&drop, взрывы, полёт звезды) и компилируется чисто — это не незакоммиченная работа владельца. Если tsc показывает ошибки в файлах bubbles/study — это, скорее всего, параллельная сессия, не править без запроса.
3. Не трогать TODO-разделы `Readme.md` и незакоммиченные файлы владельца (см. «Правила работы»).
