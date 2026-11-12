# Генерация маскота в .riv — 2026-11-12

Цель: анимация котёнка-маскота в `.riv` на основе существующего PNG-логотипа (без рисования с нуля).

## 2.1 Референс

- Исходный файл: `assets/images/logos/main-logo.png` (копия также в `public/main-logo.png`, байт-в-байт).
- Формат PNG, 1024×1024, 956 328 байт.
- Фон прозрачный: альфа угла = 0. Конвертация и colorkey не понадобились.
- Котёнок целиком: уши, хвост, лапы и тело видны полностью. Рядом с ним буква «A» (держит в лапах) и декоративные звёзды.
- Скопировано в `assets/images/mascot/mascot-reference.png` (956 328 байт). Исходный PNG не тронут.
- Паспорт «# Проект AlphabetKids — детская игра "Буквоша".txt» в проекте не найден (ни в корне, ни в `GamePet/`), поэтому разделы «Стек», «Компоненты» (Mascot), «Рефакторинг» я не сверял. Правила взяты из `AGENTS.md`.

## 2.2 Генерация через MCP

**Инструмента `riv_rig_character` в MCP `rivemcp` нет.** Доступные инструменты: `segment_character`, `assemble_character`, `figure_regions`, `load_riv`, `make_loop_seamless`, `create_animation`, `add_keyframe`, `create_state_machine`, `add_state`, `add_bool_input`, `add_transition`, `simulate_state_machine`, `export_riv`, `inspect_riv_interface`. Поэтому использован такой пайплайн:

1. `figure_regions` — разметка 21 региона силуэта.
2. `segment_character` с частями: `ear_right` (back), `tail` (back), `arm_left` (с лапой и ступнёй, front), `paw_right` (front), `letter` (буква, front), `star_top` (звезда, front). Остальное — `body`. Точки крепления проверены по превью.
3. `assemble_character` с `animation: "idle"` → `assets/rive/mascot.riv` (первая запись, 1327.9 KB).
4. Сессия: `load_riv` → `make_loop_seamless` для `Idle` → `create_animation` `Happy` (60 fps, 36 кадров, однократно) → 3 ключа `BodyRoot.y` (398.6 → 368.6 → 398.6, прыжок 0.6 с) → стейт-машина `MascotStates`.
5. Стейт-машина: entry → Idle (сразу); Idle → Happy, если `isHappy == true`; Happy → Idle в конце анимации.
6. Вход: bool `isHappy`, по умолчанию false.
7. `export_riv` (dryRun, затем боевой) — в тот же путь.

Итоговый интерфейс (`inspect_riv_interface`, читает файл с диска):
- Artboard `Mascot`, 1024×1024.
- Анимации: `Idle` (60 fps, 180 кадров, loop), `Happy` (60 fps, 36 кадров, one-shot).
- State machine `MascotStates`, вход `isHappy` (bool, default false).

Размер `assets/rive/mascot.riv` после последнего экспорта: 1 359 962 байт (> 10 KB).

Параметры, которые не удалось задать как в промпте: `cutoutParts` (вместо этого части вырезаны `segment_character`), `idleStyle: "breathing"` / `happyStyle: "jump"` (вместо этого `assemble_character` с `idle`-пресетом и ручной `Happy`), `riv_inspect` (вместо него `inspect_riv_interface`).

## 2.3 Вариант

Ни A, ни B дословно. Использован **промежуточный путь через MCP-инструменты** (сегментация + сборка + ручная стейт-машина). Причина: `riv_rig_character` отсутствует, а конструкторы Rive (вариант A) и Rive Editor (вариант B) не понадобились, потому что пайплайн MCP справился с частями.

Ограничения текущей версии:
- Левое ухо неотделимо от головы (регион 1 слит с головой). Отдельно вырезано только правое ухо. Левое ухо нужно вырезать вручную через `regions.cuts`.
- `Happy` — только прыжок всего тела. Мимики (глаза, рот) нет.
- В симуляции после возврата в `Idle` при `isHappy == true` повторного прыжка не было. Приложение должно ставить `isHappy` обратно в `false` после прыжка. Поведение надо проверить в приложении.
- Автопроверка `review_motion`: «motion reads clean» (ноги стоят, движение плавное, без скачков цикла). Ошибка с `arm_left` в цикле `Idle` исправлена `make_loop_seamless`.

## 2.4 Не тронуто

- `Mascot.tsx` и существующие экраны (`study`, `game`, `build-word` и др.) — не менялись.
- Исходный PNG — не удалён.
- `opencode.json`, `package.json`, `package-lock.json` — не менялись в этой задаче. `opencode.json` уже закоммичен владельцем (коммит `9eecbf7`) с моим исправлением MCP.
- Пакеты не обновлялись.
- Временные файлы регионов и частей лежат в `%TEMP%\opencode\mascot-parts` (не в репозитории). Лишнюю папку `docs/rive-mascot-work/` я удалил.

## 3. Проверки

| Проверка | Результат | Exit |
|---|---|---|
| `node node_modules\typescript\bin\tsc --noEmit --pretty false` | пусто, 0 ошибок | 0 |
| `npm.cmd run lint` | 0 errors, 23 warnings (лимит ≤ 23) | 0 |
| `npx.cmd expo export --platform web` | Exported: dist | 0 |
| `inspect_riv_interface` (файл на диске) | Idle, Happy, MascotStates, isHappy:bool — совпадает с задачей | — |
| `simulate_state_machine` | settle→Idle; isHappy=true→Happy; после прыжка→Idle | — |
| `export_riv dryRun` | DRY RUN PASSED | — |
| `export_riv` (боевой) | записан в `assets/rive/mascot.riv` | — |

Примечания:
- `.riv` в коде пока не используется, поэтому в бандл веба он не попадает. Экспорт веба проходит без него, это не блокер для фазы.
- Пробный лимит: повторная запись того же файла бесплатна в течение 24 часов (сообщение MCP).

## Не проверено живьём

- Визуал анимации (в отчёте только превью кадров и автопроверка `review_motion`). Рендер в Rive Editor или в приложении — следующая фаза.
- Натив (Development Build) — следующая фаза.
- Поведение `isHappy` в приложении (сброс в false) — следующая фаза.

## Коммиты (атомарно)

- (A) `assets/images/mascot/mascot-reference.png` — референс.
- (B) `assets/rive/mascot.riv` — анимация.
- (C) `docs/rive-mascot-generation-2026-11-12.md` — этот отчёт.
