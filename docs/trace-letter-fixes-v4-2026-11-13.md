# «Рисовалка» — фиксы v4 (2026-11-13)

Запрос владельца после v3:
1. «Убрать пульсацию фигурок и эмодзи при добавлении на холст».
2. «Переместить игру в категорию „Играем"».

Сделаны 2 атомарные правки. Рисование, drag штампов, undo/clear, награды, свободное рисование — не затронуты.

---

## 1. Убрана пульсация штампов

### 1.1 Превью в палитре
- `src/components/trace/StampSource.tsx` — превью формочек/эмодзи в правой панели «дышали» (`scale 1 ↔ 1.06`, 800 мс, `withRepeat`, волна с задержкой `index * 150` мс).
- Убран `withRepeat` / `withSequence` / `withDelay` / `useSharedValue` / `useAnimatedStyle` из `StampSource`.
- Превью теперь статично (`scale: 1`).
- Пропы `index` и `reduceMotion` удалены из `StampSource`, т.к. использовались только для пульсации.
- В `src/app/trace-letter.tsx` убраны передачи `index` и `reduceMotion` в обоих местах использования `StampSource` (формочки и эмодзи).

### 1.2 Штамп на холсте
- `src/components/trace/StampView.tsx` — изначально была задумана одноразовая пружинка появления (`scale 0.3 → 1.15 → 1`), но анимация запускалась прямо в теле render-функции.
- Из-за этого каждый re-render штампа (в том числе во время drag, когда обновляются `x`/`y`) перезапускал пружинку, и штамп выглядел как **непрерывная пульсация**.
- Пружинка перенесена в `useEffect` (запускается один раз при монтировании / при изменении `reduceMotion`).
- Теперь штамп появляется с одноразовой анимацией и дальше статичен.

### Что не тронуто
- `PanResponder` (тап/drag/drop), `onTap`, `onDragStart`, `onDragMove`, `onDrop`, `onDragCancel`.
- `StampView` — drag, hit detection, одноразовое появление.

---

## 2. «Рисовалка» перенесена в категорию «Играем»

### Было
`src/data/menuGames.ts`:
- `Учимся`: `['study', 'game', 'missing-letter', 'trace-letter', 'spot-it', 'draw-letter']`
- `Играем`: `['bubbles', 'match3', 'mosaic', 'memory', 'snake']`

### Стало
- `Учимся`: `['study', 'game', 'missing-letter', 'spot-it', 'draw-letter']`
- `Играем`: `['bubbles', 'match3', 'mosaic', 'memory', 'snake', 'trace-letter']`

### Примечание
- `GameEntry` не имеет поля `category`; категории задаются только в `GAME_CATEGORIES`.
- `GAME_HINTS`, `GAME_VOICE_KEY`, `BEST_SCORE_KEY` — не зависят от категории, не менялись.

---

## Проверки

- `node node_modules/typescript/bin/tsc --noEmit --pretty false` — **0 ошибок**.
- `npm.cmd run check` — **exit 0**.
- `npm.cmd run lint` — **0 errors / 22 warnings** (baseline, новых нет).
- `npm.cmd test` — **17/17 suites, 178 tests passed**.
- `npx.cmd expo export --platform web` — **exit 0**.

### Живой прогон
- Браузер в этой среде не эмулирует landscape, поэтому `/trace-letter.html` показывает оверлей «Поверни телефон горизонтально» — проверить статичность превью и drag штампа не удалось.
- `/index.html` также заблокирован оверлеем; проверить, что «Рисовалка» отображается в «Играем» вживую, не удалось.

### Не проверено
- Статичность превью формочек/эмодзи в палитре вживую.
- Появление штампа на холсте (пружинка) — оставлено.
- Правильность отображения категории в меню (визуально).
- Натив, iframe Яндекс Игр, reduceMotion, скринридеры.

---

## Атомарные коммиты (предлагаемые)

1. `fix(trace): remove stamp preview pulse in palette` — `src/components/trace/StampSource.tsx`, `src/app/trace-letter.tsx`.
2. `feat(menu): move trace-letter to 'Play' category` — `src/data/menuGames.ts`.
3. `docs(trace): report trace-letter fixes v4` — `docs/trace-letter-fixes-v4-2026-11-13.md`, `docs/INDEX.md`, `PROJECT_STATE.md`.

> **Внимание:** в рабочей копии остаются сторонние незакоммиченные изменения (SEO, draw-letter, forLive-ассеты, `.gitignore`, `app.json` и др.). Эти 2 правки — отдельные коммиты; включать сторонние файлы без подтверждения владельца нельзя.
