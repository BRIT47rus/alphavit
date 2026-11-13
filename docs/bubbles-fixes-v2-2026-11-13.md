# Bubbles — фиксы праздника, анимаций и эффектов (2026-11-13)

## Кратко

Шесть правок на экране `bubbles.tsx` + `BubbleView` + `EffectsLayer`:
1. Унификация 3-го целевого шарика (бонус/молния → тот же `startVictory`).
2. Убрана «лишняя» тень под `BackButton`.
3. Фикс надувания победного шарика (immutable копия вместо мутации).
4. Фикс pop-анимации обычных лопаний (immutable копия вместо мутации).
5. Свечение при тапах — `addGlowRing`.
6. Дополнительные эффекты: пульс целевого шарика, вспышка при лопании, пульс счётчика `✅ N/3`.

Физика, погодные лупы, `reduceMotion`, `CollectionModal`, `playSfx`/`playVoiceSequence` не затронуты.

---

## Фаза 0 — Диагностика «шарик не увеличивается в Chrome»

Проверено в Chrome (web-сборка, `expo export --platform web`, локальный SPA-сервер):

| Проверка | Результат |
|---|---|
| `prefers-reduced-motion: reduce` | `false` |
| `startVictory` вызывается | да (лог `startVictory <буква> <id>`) |
| `winScale` менялся | нет — `BubbleView` не перерисовывался |
| `popScale` менялся | нет для обычных лопаний |
| `bukva` в `ACTION_AUDIO` | есть, 750 мс |
| React #418 | присутствует, предсуществующая |

**Точная причина:** мутация объекта `bubble` на месте (`bubble.isInflating = true`, `bubble.isPopping = true`) + `setBubbleList([...bubblesRef.current])` создавала новый массив, но ссылки на объекты оставались прежними. `React.memo`-компаратор `BubbleView` сравнивал поля одного и того же мутированного объекта → всегда «равно» → компонент не перерисовывался → `useEffect` для `winScale`/`popScale` не запускался.

Подтверждено временными логами: до фикса `inflate effect <id> true` не появлялся, после фикса появляется; `pop effect <id> true` появляется у обычных шариков и остальных шариков в `popAllVictory`.

---

## Фаза 1 — Унификация 3-го шарика (бонус/молния → праздник)

**Было:** бонус/молния при лопании целевого шарика звали `registerTargetHit()`, который при 3-м шарике делал старый мгновенный переход (`pickNewTarget` + `spawnBubbles`).

**Стало:** добавлен `handleSpecialTargetHit(bubble, points)`. Если `targetHits + 1 >= 3`, вызывается тот же `startVictory(bubble)` (надувание → голос «Буква X» → лопание всех → переход). Иначе — обычный `registerTargetHit()`.

- Бонус: целевой шарик в радиусе взрыва → `handleSpecialTargetHit`, при празднике `return` из `handleBubblePress`.
- Молния: то же в callback-е после падения болта.
- Очки и рекорд пишутся до анимации, `transitioningRef`/`victoryRef` работают как у обычного тапа.

---

## Фаза 2 — Тень под BackButton

**Было:** `headerTask` (position absolute, перекрывает всю шапку) содержал `headerLetterBox` с `...SIZES.shadowSm`. Абсолютный слой рисовался поверх `BackButton`, и его тень «просвечивала» под/поверх кнопки.

**Стало:**
- У `headerLetterBox` убран `...SIZES.shadowSm`.
- `BackButton` обёрнут в `View style={styles.backWrap}` с `zIndex: 2`, чтобы точно быть поверх абсолютного `headerTask`.

---

## Фаза 3 — Фикс надувания в Chrome

**Было:**
```ts
bubble.isInflating = true;
bubble.inflate = { scale, dx, dy };
setBubbleList([...bubblesRef.current]);
```

**Стало:**
```ts
const inflating = { ...bubble, isInflating: true, inflate: { scale, dx, dy } };
bubblesRef.current = bubblesRef.current.map((b) => (b.id === bubble.id ? inflating : b));
setBubbleList(bubblesRef.current);
```

`BubbleView` получает новый объект → `React.memo` пропускает рендер → `useEffect` для `winScale`/`winTx`/`winTy` запускается → надувание видно (400 мс).

---

## Фаза 4 — Анимация лопания обычным шарикам

**Было:**
```ts
bubble.isPopping = true;
// ...через 240 ms фильтрация
```

**Стало:**
```ts
const popping = { ...bubble, isPopping: true };
bubblesRef.current = bubblesRef.current.map((b) => (b.id === bubble.id ? popping : b));
setBubbleList(bubblesRef.current);
// ...через 240 ms фильтрация
```

Аналогично в `popAllVictory` — все шарики получают immutable копию с `isPopping: true`:
```ts
bubblesRef.current = bubblesRef.current.map((b) =>
  b.id === big.id || !b.isPopping ? { ...b, isPopping: true } : b,
);
```

`popScale` (1 → 0.2, 220 мс) теперь играет для всех лопаний, включая победное лопание большого шарика.

---

## Фаза 5 — Свечение при тапах

Добавлен новый эффект `GlowRing` в `EffectsLayer`:
- Расширяющееся кольцо: `scale 0.5 → 1.5`, `opacity 0.85 → 0`, 380 мс, `Easing.out(cubic)`.
- Размер настраивается (`size`), по умолчанию 50 dp.

`addGlowRing(x, y, color, size)` в `bubbles.tsx`:
- Целевой шарик — цвет шарика (`bubble.color`), size 52.
- Неверный шарик — `APP_THEME.danger`, size 44.
- Враг — `APP_THEME.danger`, size 44.
- Бонус — `APP_THEME.accentGold`, size 70.
- Молния — `APP_THEME.accentAmber`, size 60.
- Магия — `APP_THEME.accentPink`, size 72.

`reduceMotion` — эффект не вызывается.

---

## Фаза 6 — Дополнительные эффекты

Выбрано 3 лёгких эффекта, не перегружающих экран:

1. **Пульс целевого шарика** (`BubbleView`)
   - `scale 1 ↔ 1.08`, 650 мс, бесконечный repeat.
   - Не работает при `reduceMotion`, лопании (`isPopping`) или надувании (`isInflating`).
   - Помогает ребёнку найти нужную букву.

2. **Мини-вспышка при лопании** (`EffectsLayer.Flash`)
   - Круг цвета шарика: `opacity 0.75 → 0`, `scale 0.25 → 1.35`, 160 мс.
   - Вызывается внутри `popAndRemoveBubble` для всех лопаний.
   - Не работает при `reduceMotion`.

3. **Пульс счётчика `✅ N/3`** (`bubbles.tsx`)
   - `scale 1 → 1.25 → 1`, 110 + 110 мс.
   - Срабатывает при каждом изменении `targetHits`.
   - Не работает при `reduceMotion`.

---

## Проверки

```bash
node node_modules\typescript\bin\tsc --noEmit --pretty false
# Ошибок в bubbles/EffectsLayer/BackButton нет.
# Ошибки в src/app/letter-piano.tsx — параллельная сессия, не трогались.

npm.cmd run lint
# Новых warning в bubbles нет (единственный warning на строке 141 — pre-existing useCallback(r.s)).

npx.cmd expo export --platform web
# exit 0
```

**Живой прогон** (Chrome, auto-test 3 целевых шариков):
- `startVictory` вызван.
- `inflate effect <id> true` — надувание запускается.
- `pop effect <id> true` — лопание запускается у обычных и победных шариков.
- Новый раунд спавнится после праздника.

**#418** — осталась, предсуществующая, не от этой волны.

---

## Что не проверено

- Нативная сборка Android/iOS.
- iframe Яндекс Игр (SDK-реклама).
- Реальный аудиовывод (лупы/склейки).
- `reduceMotion` вживую (кодовые гейты на месте).
