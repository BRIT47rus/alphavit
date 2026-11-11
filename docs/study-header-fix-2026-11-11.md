# Алфавит: шапка и подсказка 👇 — правки 2026-11-11

Запрос владельца на `/study`:
1. Убрать эмодзи 👇 в блоке для картинок (подсказка «нажми на картинку»).
2. Кнопки фильтра и управления — к самому верху, по центру.
3. MusicButton — к правому краю с отступом.
4. На планшете/телефоне (`r.width < 1024`) — фильтр, «Повторить / Стих / Показать все» и MusicButton меньше.

## Что сделано (коммиты)

| # | Коммит | Что |
|---|---|---|
| A | `study: убрана подсказка 👇 на картинку` | удалена подсказка на картинку |
| B+C+D (study) | `study: шапка прижата к topBar, MusicButton справа, кнопки меньше на <1024` | `study.tsx`, `FilterBar.tsx` |
| D (тап) | `MusicButton: hitSlop добирает тап-зону до 44 при size < 44` | `MusicButton.tsx` |

Пункты B, C и D сделаны в одном коммите: строки `study.tsx` затрагивают одновременно и шапку, и размеры кнопок, и разделить их без интерактивного `git add -p` не получилось.

### 1. Подсказка 👇 на картинку — удалена

Удалено из `src/app/study.tsx`:
- `type HintFlags`: поле `image` (осталось `letter`).
- `hintsRef`: `image: false`.
- state `imageHint`, `imageHintVisible`.
- функции `showImageHint`, `maybeShowImageHint` (раньше были около строк 485–521 и вызывались из `handleLetterPress` через `schedule(maybeShowImageHint, HINT_LETTER_DELAY)`).
- зависимость `maybeShowImageHint` в `useCallback` `handleLetterPress`.
- рендер `<FirstUseHint … />` для картинки (около строк 1338–1345).
- строка-комментарий про координаты карточки у `handleCardLayout`.

Что осталось:
- Подсказка на **букву** (`letterHint`, `showLetterHintOnce`, `FirstUseHint` над клеткой) — не тронута.
- `FirstUseHint.tsx` — **не удалён**: им пользуется подсказка на букву.
- `@alphabet_hints_shown` — **не удалён**: в нём лежит флаг `letter`. Если в старом JSON есть `image: true`, он просто игнорируется.
- Озвучка `najminakartinu` (аудио «Нажми на картинку») больше не проигрывается. Файл в `assets/sounds` и запись в `SOUND_SOURCES` не удалялись — их можно убрать отдельной задачей. Текстовый TTS-фолбэк `Нажми на картинку!` тоже ушёл вместе с функцией.

### 2. Шапка — к верху, по центру

- `headerPadTop` стал `0` (был `r.s(4)` или `0` на низкой высоте). Блок кнопок стоит сразу под `topBar`.
- Горизонтальное центрирование уже было: `headerBlock` — `width: 100%`, `alignSelf: 'center'`; `FilterBar` — `alignItems: 'center'`; ряд кнопок управления — `justifyContent: 'center'`. Дублировать не стал.
- Фильтр и кнопки управления в одну строку с `topBar` **не ставил**: на 568×320 BackButton + 3 кнопки фильтра + 3 кнопки управления не влезают в одну строку (~800 px против 568). Два ряда оставлены, как и в паспорте.

Почему выбран такой вариант: `topBar` уже находится у самого верха; сдвиг ниже 4 px дал бы мало, а объединение рядов сломало бы экран на телефоне.

### 3. MusicButton — справа

- Было: `topBar` с `justifyContent: 'flex-start'` — MusicButton стояла **слева**, сразу за BackButton.
- Стало: `topBar` с `justifyContent: 'space-between'`, `paddingHorizontal: SIZES.paddingSm` (8). BackButton — слева, MusicButton — справа, оба края на 8 px.
- Решение владельца 2026-11-11: отступ `SIZES.paddingSm` (8) «как у левого края». Раньше слева был `paddingH` (12 нативно / 24 на вебе), поэтому BackButton на вебе сдвинулся к краю — это побочный эффект, он принят.
- Заголовка «Алфавит» в шапке нет (шапка: только BackButton и MusicButton), поэтому наезда на заголовок нет.

### 4. Размеры на `r.width < 1024`

Порог — `r.width < 1024` (как в запросе). `compact` в `FilterBar` и в `study.tsx` считается по одному критерию.

| Элемент | Было | Стало (`< 1024`) | Тап-зона |
|---|---|---|---|
| FilterBar — кнопка | `paddingHorizontal` 12, `minHeight` 44 | `paddingHorizontal` 8, `minHeight` 44 | 44 (без изменений) |
| FilterBar — эмодзи | `fontSize` 14, `marginRight` 4 | `fontSize` 12, `marginRight` 3 | — |
| FilterBar — подпись | `fontSize` 12 | **без изменений** (12) | — |
| Кнопка управления — кнопка | `paddingH` 20, `paddingV` 8, `minHeight` 44 | `paddingH` 12, `paddingV` 6, `minHeight` 44 | 44 |
| Кнопка управления — эмодзи | `fontSize` 22, `marginRight` 6 | `fontSize` 18, `marginRight` 4 | — |
| Кнопка управления — подпись | `fontSize` 14 | `fontSize` 13 | — |
| MusicButton | `size` = `r.s(44 или 48)` (на вебе 568×320 ≈ 37–41 px) | `size` 36 px + `hitSlop` 4 → тап-зона 44 | 44 |

Почему подпись FilterBar не уменьшена: она уже 12 px — меньше в приложении нет. Для детей 2–7 лет дальнейшее уменьшение ухудшит читаемость. При необходимости — отдельное решение владельца.

Почему `hitSlop` у MusicButton: правило «тап-зоны ≥ 44 не уменьшать» из запроса. Формула `max(0, ceil((44 − size)/2))` применяется **только когда `size < 44`**, поэтому на десктопе (`size` 58) поведение не меняется.

**Побочный эффект в меню:** `index.tsx` передаёт MusicButton `size = r.isWeb ? round(44 × webScale) : r.s(44)`. Там, где `size < 44` (веб на малых окнах, телефоны с масштабом < 1), тап-зона кнопки меню теперь тоже расширяется до 44 (раньше была равна визуалу, ≈ 37–43 px). Визуал не меняется, касание становится больше. Это соответствует правилу «тап-зоны ≥ 44», но это изменение на главном экране, поэтому оно вынесено в открытые вопросы и требует живого прогона меню.

Кнопки управления с `minHeight` 44 сохраняют тап-зону за счёт минимальной высоты, а не hitSlop.

### Высота сетки

`gridH` не менял. Высоты FilterBar и кнопок приходят из `onLayout`, поэтому после уменьшения кнопок `headerBlockH` пересчитывается сам, а `gridH` растёт на высоту, сэкономленную шапкой (≈ 4–5 px на верхнем отступе и немного на кнопках управления). Это прямой выигрыш по P1-5 ревизии (клетки на телефонах мелкие), но на телефоне он небольшой.

## Замеры «до / после»

**Не выполнены.** Browser-инструмент в этой сессии не подключён: `[browser.disconnected] No desktop browser is connected to this session`. Поэтому:
- `getBoundingClientRect` FilterBar, кнопок управления, MusicButton на 1280×720, 1024×768, 768×1024, 568×320, 320×568 — **не снимал**;
- скриншоты «до/после» — **не сделаны**;
- замер тап-зон ≥ 44 — **не проверен живьём**; по коду тап-зоны: FilterBar `minHeight` 44; кнопки управления `minHeight` 44; MusicButton 36 + `hitSlop` 4 → 44.

Эти замеры нужно выполнить при доступном браузере (CDP): роли из запроса 1280×720, 1024×768, 768×1024, 568×320, 640×360, 844×390, 320×568.

## Проверки

| Команда | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit --pretty false` | exit 0, без вывода |
| `npx.cmd eslint src/app/study.tsx src/components/study/FilterBar.tsx src/components/MusicButton.tsx` | exit 0 |
| `npm.cmd test` | exit 0: 13/13 suites, 86/86 tests |
| `npm.cmd run lint` (весь проект) | **не запускал** (≈50 с, по трём изменённым файлам — exit 0) |
| `npm.cmd run check` | **не запускал** |
| `npx.cmd expo export --platform web` | **не запускал** |

## Не проверено живьём

- Натив (Android/iOS): `compact` и `hitSlop` не проверены на устройстве.
- Iframe Яндекса: шапка не проверялась.
- `reduceMotion`: FirstUseHint удалён вместе с анимацией (bounce loop); на статичные размеры `reduceMotion` не влияет.
- 320×568 portrait-веб: OrientationGate для телефонов активен, сверку не делал.
- Функциональный прогон «Гласные / Согласные / Все», «Повторить», «Стих», «Показать все», MusicButton toggle — **не проверен живьём**. Логика этих обработчиков в коммитах не менялась (правились только `style`/JSX-обёртки кнопок и `hitSlop`).

## Не тронуто

- Логика фильтра (`filterType`, `filteredAlphabet`), «Повторить» (`handleRepeatWord`, `speakWord`), «Стих» (`playRhyme`), «Показать все» (`handleShowAll`).
- MusicButton toggle / `MusicContext`.
- BackButton.
- Подсказка на букву (`letterHint`, `FirstUseHint` над клеткой).
- `DisplayCard`, `LetterCell`, `gridH`-логика (`MIN_CELL`, `fitGrid`).
- `package.json`, `package-lock.json`, `opencode.json` — незакоммиченные файлы владельца, в коммиты не входили.

## Решения владельца (2026-11-11)

1. Отступ MusicButton справа — `SIZES.paddingSm` (8), как левый край. Сделано.
2. Подпись FilterBar 12 px не уменьшать — минимум по AGENTS. Не менял.
3. Озвучка `najminakartinu` и её запись в `SOUND_SOURCES` — оставить. Не удалял.
4. MusicButton 36 px визуал + `hitSlop` 4–6 → тап-зона ≥ 44, в том числе в меню. Оставлено как есть.
