# Палитра букв как текст — закрытие (2026-11-12)

Задача: белая буква на пастельной подложке `LETTER_COLORS` в трёх местах → `APP_THEME.textOnAccent`.
Размеры, раскладка, логика и анимации не менялись.

## Что было и что стало

| Место | Было (цвет текста) | Стало | Контраст (WCAG), 33 буквы |
|---|---|---|---|
| `components/study/LetterCell.tsx` — `letterText` (неизученная ячейка, подложка `LETTER_COLORS`) | `surface` `#FFFFFF` | `textOnAccent` `#1F1F1F` | белый 1.73–4.23 → `textOnAccent` 3.89–9.50 |
| `components/study/LetterCell.tsx` — изученная ячейка (подложка `DARK_LETTER_COLORS`) | `surface` `#FFFFFF` | **без изменений** — `letterTextStudied` (`surface`) | белый 3.33–7.10 |
| `components/memory/CardView.tsx` — `cardLetter` (буквенная карточка, подложка `LETTER_COLORS`) | `surface` `#FFFFFF` | `textOnAccent` | как у LetterCell (неизученная) |
| `components/buildWord/SyllableButton.tsx` — `syllableText` (фон = `LETTER_COLORS`) | `surface` | `textOnAccent` | как у LetterCell (неизученная) |
| `app/build-word.tsx` — `flyText` (летящий слог, фон = `syllableColor` = `LETTER_COLORS`) | `surface` | `textOnAccent` | как у LetterCell (неизученная) |

### Отклонения от ТЗ (по факту кода)

- **`memory.tsx`, `collectCard`** — цвета текста там нет (только тень и раскладка). Менять нечего. Буква карточки живёт в `components/memory/CardView.tsx` (разнесено ранее), туда и внесена правка.
- **`build-word.tsx`, `syllableText`** — стиль живёт в `components/buildWord/SyllableButton.tsx` (разнесено ранее). Правка там; `build-word.tsx` меняет только `flyText`.
- **`LetterCell.tsx`** — `letterText` один на обе ячейки: неизученную (пастель) и изученную (`DARK_LETTER_COLORS`, там белый проходит). Поэтому заменён не глобально, а условно: изученная ячейка получает `letterTextStudied` (`surface`). Иначе изученные буквы стали бы тёмными на тёмной подложке (`textOnAccent` на тёмном 28 % — хуже порога).
- **Цвет подложки не менялся.** Минимум `textOnAccent` на `LETTER_COLORS` — 3.89:1 (М, Ъ — индиго `#8B5CF6`); Д, К, С, Ш — 4.49:1. Порог из ТЗ для крупного текста (3.0:1) выполнен у всех 33 букв. Порог 4.5:1 выполнен не у всех — см. «Что не сделано».

## Размер шрифта — почему порог 3.0:1

Все три места рисуют жирный крупный текст (WCAG «large» = ≥18.66 px bold):
- study (`LetterCell`): `cellFont = floor(cellSize × 0.55)` (`app/study.tsx`);
- build-word слоги: `floor(buttonH × 0.52)`; `flyText` — 20 px bold;
- memory буква: `cardEmojiSize = floor(cardSize × 0.6)` (`app/memory.tsx`).

Точные минимумы на телефоне (568×320) не замерялись — расчёт по формулам выше.

## Замеры

Формула: WCAG relative luminance, `utils/contrast.ts` (`contrastRatio`).

| Пара | min | max |
|---|---|---|
| белый на `LETTER_COLORS` (было) | 1.73 (Я) | 4.23 (М, Ъ) |
| `textOnAccent` на `LETTER_COLORS` (стало) | 3.89 (М, Ъ) | 9.50 (Я) |
| белый на `DARK_LETTER_COLORS` (изученная, не менялась) | 3.33 (Я) | 7.10 (М, Ъ) |

Значения совпали с паспортом (`studyColors.ts`, шапка).

## Тесты

Новый файл `src/utils/studyColors.test.ts` (67 тестов):
- все 33 буквы присутствуют в трёх картах палитры;
- `textOnAccent` на `LETTER_COLORS[буква]` ≥ 3.0:1 — для каждой из 33 букв;
- белый на `DARK_LETTER_COLORS[буква]` ≥ 3.0:1 — для каждой из 33 букв.

`theme.test.ts` не менялся: его тесты уже покрывают `textOnAccent` на акцентах, но не на пастельных буквах.

## Что не сделано / остаётся

- **Порог 4.5:1 для мелкого текста** не выполнен у М, Ъ (3.89) и Д, К, С, Ш (4.49). Текст крупный, поэтому 3.0 — соответствующий порог. Если понадобится 4.5 везде — менять подложки `LETTER_COLORS` (решение владельца, меняется вид экранов).
- **«Призрак» использованного слога** (`SyllableButton`, `used`): текст гасится до `opacity 0.35` (`1 − 0.65 × used`), подложка — `hexToRgba(color, 0.35)`. Контраст такого текста по WCAG не гарантирован. Это декоративное состояние: сам слог уже взят, рядом галочка ✅. Не замерялся.
- **`cardLetter`** сохранил `textShadow` с тёмной тенью `inkShadow` (0.6). Под тёмным текстом тень почти не видна — оставлена как была (правка только цвета).
- **`memory.tsx`** — не менялся (см. «Отклонения»).
- **Живой прогон и скриншоты до/после (568×320, 1024×768) — не проверено.** Браузерный прогон не запускался; визуальная читаемость подтверждена только расчётом контраста.
- **Натив и Android** — не проверялись (правка стилей, в нативный код не лезет, но на устройстве не смотрели).
- **Яндекс iframe** — не проверялось.
- Предупреждение ESLint `react-hooks/set-state-in-effect` в `app/build-word.tsx:539` (`setHintGone`) — было до этой правки, не трогалось.

## Инцидент с откатом рабочего дерева

Во время работы кто-то выполнил `git reset --hard 36e1a4d` (видно в `git reflog`: `reset: moving to 36e1a4d`) — не этот агент. Сброс убрал два коммита другой сессии (`613c7a2` «desktop cell cap 150 to 200 (P2-6)», `03022bb` — то же + P2-7; доступны через reflog) и все незакоммиченные правки рабочего дерева: правки этой задачи (переделаны вручную, см. коммиты), а также незакоммиченные правки владельца в `src/app/study.tsx`, `AUDIO.md`, `PROJECT_HISTORY.md` — их восстановить из git нельзя. Решение о восстановлении `613c7a2`/`03022bb` — за владельцем.

## Команды и коды возврата

Запуск через `npm.cmd` в этой среде не работает (cp1251 AutoRun, см. AGENTS.md), поэтому — напрямую через `node`:

- `node node_modules\typescript\bin\tsc --noEmit --pretty false` → **exit 0**
- `node node_modules\jest\bin\jest.js --testPathPattern "studyColors|theme.test"` → **78/78** (2 набора)
- `node node_modules\jest\bin\jest.js` (полный) → **153/153, 14 наборов**, exit 0
- `node node_modules\eslint\bin\eslint.js <5 изменённых файлов>` → **0 ошибок**, 1 предупреждение (старое, `build-word.tsx:539`), exit 0
- `node node_modules\expo\bin\cli export --platform web --output-dir <TEMP>` → **exit 0**
