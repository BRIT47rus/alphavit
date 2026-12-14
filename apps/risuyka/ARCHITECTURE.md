# 🎨 Рисуй-ка — Архитектура

Детская офлайн-рисовалка и игры на угадывание.

**Расположение:** `apps/risuyka/` внутри репозитория AlphabetKids
**Адрес:** `game.bukwosha.ru/risuika`
**Тип:** статическое SPA — только `client`, без сервера, WebSocket и сети в рантайме

---

## 🏗 Общая схема

```
┌──────────────────────────── client (Vite SPA) ────────────────────────────┐
│                                                                           │
│  App.tsx ── React Router ──┬── HomePage  (меню шести режимов)              │
│  basename="/risuika"       └── GamePage  (/play/:mode → режим)             │
│                                     │                                     │
│                            games/*  — правила режима                      │
│                                     │                                     │
│         ┌───────────────────────────┼──────────────────────────┐          │
│         │                           │                          │          │
│   DrawingCanvas               KittenCanvas                UI-обвязка      │
│   (+ DrawingEngine)        (анимация рисунков)        Logo, KittenMascot,  │
│         │                           │                 StarReward, AdBanner│
│   useCanvasStore                 data/drawings.ts                         │
│   (tool/color/size)              data/words.ts                            │
│                                     │                                     │
│                          utils/storage.ts → localStorage                 │
└───────────────────────────────────────────────────────────────────────────┘
```

Никакого сетевого слоя: нет `fetch`, нет `WebSocket`, нет `server/` и `shared/`.

---

## 📦 Файлы

```
client/src/
├── App.tsx                     # маршруты: /, /play/:mode, * → /
├── main.tsx                    # ReactDOM + globals.css
├── types.ts                    # Point, ToolType, StrokeData, GameModeId
├── constants.ts                # палитра, толщины, названия режимов
├── canvas/
│   └── DrawingEngine.ts        # рисование, undo/redo, скрытые чернила, экспорт
├── components/
│   ├── Canvas/
│   │   ├── DrawingCanvas.tsx   # Pointer Events + ResizeObserver + imperative handle
│   │   └── DrawTools.tsx       # компактная панель: инструменты, цвет, толщина
│   └── UI/
│       ├── Logo.tsx            # «БУКВОША - рисуй-ка!»
│       ├── KittenCanvas.tsx    # анимация предзаписанных рисунков
│       ├── KittenMascot.tsx    # мордочка + облачко с подсказкой
│       ├── StarReward.tsx      # итог раунда (звёзды + «Дальше»)
│       └── AdBanner.tsx        # резерв места под баннер Яндекс Игр
├── data/
│   ├── drawings.ts             # 16 рисунков + 6 заготовок (нормализованные штрихи)
│   └── words.ts                # слова по категориям и сложности
├── games/
│   ├── KittenGuesser.tsx       # режим 1
│   ├── FamilyCrocodile.tsx     # режим 2
│   ├── OneLine.tsx             # режим 3
│   ├── InvisibleInk.tsx        # режим 4
│   ├── CompleteDrawing.tsx     # режим 5
│   └── HiddenCards.tsx         # режим 6
├── pages/
│   ├── HomePage.tsx            # логотип, статистика, карточки режимов
│   └── GamePage.tsx            # общая рамка + диспетчер режима
├── store/
│   └── useCanvasStore.ts       # tool / color / size (Zustand)
├── utils/
│   ├── theme.ts                # токены THEME + цвета букв
│   ├── storage.ts              # прогресс в localStorage
│   └── scoring.ts              # звёзды и сообщения
└── styles/
    └── globals.css             # классы Буквоши + tailwind
public/fonts/                   # Comfortaa + Nunito (локально, без CDN)
```

---

## 🖌 DrawingEngine

Ядро — обычный Canvas 2D, без библиотек.

| Возможность | Как сделано |
|---|---|
| Слои | Бумага и заготовка Котёнка — на видимом холсте; детские штрихи — на offscreen-канве, поверх них одним `drawImage` |
| Плавные штрихи | Точки штриха сглаживаются квадратичными кривыми (`quadraticCurveTo` через середины отрезков) |
| «Живая» кисть | Толщина дышит: быстро ведёшь — тоньше, медленно — толще (EMA-сглаживание); у стилуса — по нажатию. Ширина хранится в каждой точке (`Point.w`) и рисуется посегментно |
| Заливка | Штрих хранит только точку тапа и цвет; область пересчитывается scanline-flood-fill'ом по композиту «бумага + заготовка + уже нарисованные штрихи» — заливка честно живёт в undo/redo и переживает поворот экрана, тяжёлой маски с собой не носит. Допуск 60 «подъедает» мягкие края линий, не пробивая контуры |
| Штампы | 6 эмодзи (⭐ ❤️ 🌸 🐾 🌈 ☀️), тап — один штамп, протяжка — цепочка с зазором в диаметр; пресет толщины задаёт диаметр (22–68 px) |
| Ластик | `globalCompositeOperation = 'destination-out'` **на offscreen-слое**: стирает только детские штрихи, заготовку и бумагу не трогает |
| Перерисовка | Пока ребёнок ведёт палец, перерисовывается только текущая линия поверх кэша слоя (`layerDirty`); все штрихи заново — только после commit/undo/redo/clear/resize |
| Undo / Redo | Два стека `StrokeData`; новый штрих очищает redo |
| Скрытые чернила | Флаг `hidden`: штрихи не рисуются до `reveal()` |
| Одна линия | Флаг `oneLine`: после первого `end()` холст блокируется (`isLocked()`) |
| Заготовка Котёнка | `setBase(strokes)` — нормализованные (0..1) ломаные, рисуются светло-серым под детскими штрихами |
| Поворот / ресайз | `resize()` масштабирует точки **и толщину** штрихов по меньшей стороне — рисунок остаётся целым |
| Экспорт | `toDataURL()` — принудительный `render()` (кадр не отстаёт от rAF) + белый фон |
| HiDPI | `dpr = min(devicePixelRatio, 2)`, `setTransform(dpr, …)` |

Перерисовка — по `requestAnimationFrame` (`scheduleRender`), поэтому штрих не
«дёргается» при быстром движении пальца.

### DrawingCanvas

- **Pointer Events** (`pointerdown/move/up/cancel`) — мышь, палец и стилус одинаково
- `getCoalescedEvents()` — браузер отдаёт все промежуточные точки между кадрами,
  быстрый жест не превращается в ломаную; каждая точка несёт своё время и
  нажатие — из них движок считает «живую» толщину
- Один палец — один штрих: второй палец или лежащая ладонь не обрывают линию
  (`drawingRef`), правая кнопка мыши не рисует
- `setPointerCapture`, чтобы штрих не рвался за пределами холста
- `ResizeObserver` пересчитывает размеры канвы (планшет/поворот экрана)
- Курсор-«кисть»: кружок текущего цвета и толщины (у ластика — белый с обводкой),
  собран как SVG data-URL в `useMemo`
- Императивный handle: `clear`, `undo`, `redo`, `save`, `isEmpty`, `reveal`
- `pawTrail` — вместо линий рисует затухающие 🐾 (режим «Невидимые чернила»)

### DrawTools и тап-зоны

Инструменты: кисть, ластик, заливка 🪣 и штампы ⭐ (в режиме «Одной линией»
остаётся только кисть). В режиме штампов ряд палитры превращается в ряд
выбора штампа. Кнопки инструментов, отмены/повтора, очистки, толщины, цвета
и штампов — 44×44 px (внутренние точки и кружки визуально меньше).
Палитра и штампы прокручиваются горизонтально, «свой цвет» закреплён справа
и не уезжает за край на телефоне.

---

## 🎮 Режимы

```
KittenGuesser   5 раундов × 20 с; звёзды по остатку времени (calculateStars)
FamilyCrocodile раунды по 60 с; экран «передай устройство» → слово → рисование;
                «Угадали! +1» пишется в прогресс (crocodileScore)
OneLine         oneLine=true; «Готово» включает итог и вторую сторону
InvisibleInk    hidden=true + pawTrail; «Готово» → reveal()
CompleteDrawing baseDrawing из BASE_SHAPES; «Готово» → PNG через <a download>
HiddenCards     9 карточек поверх KittenCanvas(duration=0);
                звёзды по числу открытых (starsForRevealed)
```

Общие правила: 2–7 лет, крупные кнопки, никаких проигрышей — за ошибку просто
гасится вариант, звёзд меньше, но раунд продолжается.

---

## 🎨 Данные

### `data/drawings.ts`

Рисунки Котёнка — массивы нормализованных штрихов `Point[]` (0..1), собранные
хелперами `line`, `poly`, `polygon`, `circle`, `ellipse`, `star`, `wave`.

```ts
interface Drawing { id, word, syllables, category, difficulty, strokes }
interface BaseShape { id, prompt, word, strokes }
```

16 готовых рисунков (кот, дом, солнце, рыба, мяч, ёлка, ракета, гриб, корабль,
машина, бабочка, цветок, чашка, звезда, облако, арбуз) и 6 заготовок для
«Дорисуй за Котёнком».

### `data/words.ts`

Слова с разбивкой по слогам, категориями (животные, еда, транспорт, дом,
природа, тело, одежда, игрушки) и сложностью 1–3.
`getRandomWord`, `getWordOptions` не повторяют слова в вариантах.

### Прогресс

`localStorage['@risuyka_progress']`:

```ts
{ stars: number; guessed: number; bestStreak: number; crocodileScore: number }
```

---

## 🧩 Стиль

Все классы — в `styles/globals.css`, цвета — в `tailwind.config.ts` и
`utils/theme.ts` (никаких случайных hex в компонентах):

- `.btn-letter` — градиент букв БУКВОША (главные действия)
- `.btn-warm` — тёплая оранжево-розовая CTA
- `.btn-outline` — белая кнопка с песочной обводкой
- `.card-bukvosha` + `.card-tint-*` — карточки с цветной тенью
- `.canvas-frame` — «бумага» холста
- `.choice-btn` / `.choice-btn-wrong` — варианты ответа
- `.star-overlay` — итог раунда
- `.badge-bukvosha`, `.badge-host`, `.badge-guess`, `.stat-chip`, `.paw-print`

### Шрифты

Comfortaa (заголовки) и Nunito (текст) лежат локально — `client/public/fonts`
(в сборке `/risuika/fonts/*.woff2`), `@font-face` — в начале `globals.css`.
Google Fonts не подключается: игра заявлена как полностью офлайн и живёт в
iframe Яндекс Игр. Nunito — те же файлы, что в основном приложении
AlphabetKids; Comfortaa 700 — субсеты cyrillic + latin.

### Высота экрана игры

`GamePage` — колонка на всю высоту (`100dvh`), холст — `flex-1` и
`.canvas-grow` (минимум 220 px). На низких экранах минимум уменьшается
(148 px при ≤ 700 px, 104 px при ≤ 600 px), а второстепенные подписи
(`.hide-on-short` при ≤ 640 px) скрываются — чтобы «Готово» и панель
инструментов не уезжали под нижний край на телефоне 320×568.
Анимации гасятся при `prefers-reduced-motion: reduce`.

---

## 🚀 Сборка и деплой

```bash
npm run build          # tsc --noEmit && vite build → client/dist
npm run build:deploy   # + копирование в ../../dist/risuika/
```

`vite.config.ts`: `base: '/risuika/'`; роутер — `basename="/risuika"`.
Серверу достаточно раздавать статику и отдавать `index.html` на неизвестные
пути внутри `/risuika/`.
