# Интеграция Rive-маскота в Mascot.tsx — 2026-11-12

Цель: заменить эмодзи-реализацию маскота на Rive (`assets/rive/mascot.riv`) с fallback на эмодзи.

## 0. Инвентаризация

- Паспорт `# Проект AlphabetKids — детская игра "Буквоша".txt` **в проекте не найден** (ни в корне, ни в `GamePet/`). Правила взяты из `AGENTS.md`.
- `Mascot` используется в трёх экранах: `build-word.tsx`, `build-sentence.tsx`, `zaitsev-cubes.tsx`. В `missing-letter.tsx` и `trace-letter.tsx` его **нет** (в промпте указано иное). Пропсы `pose`, `size`, `reduceMotion` не менялись.
- **API `@rive-app/react-native` 0.5.13 отличается от промпта:**
  - `useRive()` не принимает аргументов (нет `stateMachineName` и `autoplay`), возвращает `riveViewRef` и `setHybridRef`.
  - `setBooleanInputValue` **deprecated и выбрасывает исключение**. State-machine inputs управляются только через **data binding** (view model).
  - `mascot.riv` из фазы 2 использовал старые inputs, поэтому без миграции `isHappy` из кода не переключить.

## 1. Миграция .riv (data binding)

- `migrate_to_data_binding` (MCP): вход `isHappy` (bool) → свойство view model `Mascot.isHappy`. Условие `Idle → Happy` переписано на `viewModelConditions`. Остальные переходы не менялись.
- Проверка файла по `inspect_riv_interface` / `describe_scene`: анимации `Idle` (цикл) и `Happy` (однократно), стейт-машина `MascotStates` без inputs, переход с view-model условием.
- Итог: `assets/rive/mascot.riv` = 1 360 031 байт (старая версия — в git, коммит `6f80e40`).
- Верификатор MCP даёт `DIFFERENT`: расхождение только на шаге «settle» (до привязки view model). Это ожидаемо, пока приложение не привязывает instance. **Проверено в приложении не было** (см. «Не проверено»).

## 2. Реализация

- **`src/components/RiveMascot.tsx`** (новый, нативный путь):
  - `useRiveFile(require('../../assets/rive/mascot.riv'))`.
  - `useViewModelInstance(riveFile, { async: true })` — default-инстанс view model.
  - `useRiveBoolean('isHappy', instance)` — сеттер.
  - `<RiveView file dataBind={instance} artboardName="Mascot" stateMachineName="MascotStates" autoPlay fit={Fit.Contain} />` внутри `View` с `pointerEvents="none"`.
  - Сброс `isHappy`: при `happy`/`win` → `true`, через 600 мс (длительность анимации Happy) → `false`; при остальных позах → `false`. Таймер очищается в cleanup. Эффект ждёт `instance` (до готовности сеттер только пишет `console.warn`).
  - Ошибки загрузки (`fileError`, `vmError`) → `reportError({ code: 'rive', severity: 'error' })` и статус `failed`.
  - Ошибки проигрывания → `reportError` через `onError`.
- **`src/components/Mascot.tsx`**:
  - Эмодзи-реализация переименована во внутреннюю `MascotEmoji` (код и анимации без изменений).
  - Экспорт `Mascot` выбирает: Rive, когда `status === 'ready'`; до готовности и при `failed` — эмодзи.
  - Rive подгружается через `require` **только вне веба** (`Platform.OS === 'web' ? null : require(...)`).
  - Пропсы `Mascot` не менялись.

### Почему Rive в отдельном файле и `require`, а не импорт в Mascot.tsx

Проверено сборкой: на вебе `react-native-nitro-modules` (нативный модуль, у которого нет веб-входа) не должен попадать в бандл, потому что проект веб-первый (Яндекс Игры). Ветка `Platform.OS === 'web'` подставляется Expo как константа, мёртвая ветка с `require` выкидывается. В `dist/` после экспорта нет ни `mascot.riv`, ни строк `nitro`/`@rive-app`.

## 3. Проверки (команды и exit-коды)

| Команда | Результат | Exit |
|---|---|---|
| `node node_modules\typescript\bin\tsc --noEmit --pretty false` | пусто, 0 ошибок | 0 |
| `npx.cmd eslint src/components/Mascot.tsx src/components/RiveMascot.tsx` | 0 предупреждений | 0 |
| `npm.cmd run lint` | 0 errors, **23 warnings** (лимит ≤ 23; до правок было 23) | 0 |
| `npm.cmd run check` | `⚠ Всё работоспособно, но есть предупреждения: 3` (cp1251 AutoRun и Android-тулчейн — известные проблемы окружения) | 0 |
| `npm.cmd test` | 13 suites, 86 tests — passed | 0 |
| `npx.cmd expo export --platform web` | Exported: dist; `.riv` и nitro в бандле отсутствуют | 0 |

Два предупреждения линта от `require` закрыты `eslint-disable-next-line @typescript-eslint/no-require-imports -- причина` — тот же приём, что в `utils/audioEngine.ts`.

## 4. Не проверено живьём

- **Development Build (Android/iOS): не выполнено.** Причины: на этой машине `adb` не в PATH, `ANDROID_HOME` пуст, папка `android/` стейл (по `AGENTS.md` — удалить и `prebuild --clean`). Плюс **известный блокер** из `AGENTS.md`: `HKLM\...\Command Processor\AutoRun = chcp 1251` ломает автолинковку (`android/settings.gradle`), лечится только от администратора. Сборку не запускал, чтобы не тратить 20 минут на заведомо падающую.
  - **Риск:** Rive в Expo Go не работает. Без Development Build нельзя подтвердить:
    - Idle/Happy и возврат в Idle;
    - повторный Happy после сброса `isHappy`;
    - fallback на эмодзи при удалении `mascot.riv`.
- **Web (браузер):** на вебе маскот — эмодзи по построению (Rive не импортируется). Визуально в браузере не проверял.
- **iframe Яндекса, iOS, `reduceMotion` живьём — не проверено.**
- **Поведение view model в приложении** (особенно сброс `isHappy` и отсутствие повторного прыжка при `isHappy = true` после возврата в Idle) — требует натива или веба с Rive.

## 5. Ограничения и решения

- Левое ухо слито с головой — не двигается отдельно (ограничение `.riv`, фаза 2).
- `Happy` — только прыжок тела, без мимики.
- `reduceMotion` **не влияет на Rive** (решение R4 из промпта: Idle мягкий, `autoplay` всегда). На эмодзи-фолбэке `reduceMotion` работает как раньше.
- Пропс `style` у `Mascot` в Rive-пути не применяется (в экранах не передаётся). Эмодзи-путь — применяется как раньше.
- При первом рендере до готовности Rive показывается эмодзи, затем переключается на Rive (без анимации перехода).

## 6. Коммиты

- (A) `assets/rive/mascot.riv` — миграция в data binding.
- (B) `src/components/Mascot.tsx`, `src/components/RiveMascot.tsx` — интеграция с fallback, сбросом `isHappy` и `reportError`.
- (C) `docs/rive-mascot-integration-2026-11-12.md` — этот отчёт.
