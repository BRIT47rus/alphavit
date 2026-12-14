# Native-перф волна (RuStore-ветка) — отчёт для переноса/проверки на остальных версиях

**Дата:** 2026-12-03. **Источник правок:** `C:\Users\vovir\Desktop\GamePet\bukwoshaRustore` (RuStore-адаптация).
**Статус:** правки волны 1 внесены, `tsc` 0 ошибок. **Update 2026-12-03 (вечер):** сверка показала, что §1–§4 в этом репо (AlphabetKids) **уже есть** (freezeOnBlur, mounted-гейт оверлея, scaleY-моргание, все useMemo) — переносить не нужно, пункт «ждут переноса» ниже считать исполненным. Внизу добавлена **волна 2** (вылет «Рисовалки» + невидимые штрихи + незагейченные фоновые циклы) — вот её в этот репо переносить НАДО (подтверждено живьём на S22; для веба критичен только вылет — SVG-штрихи на вебе рендерятся).

## Симптом, с которого начинали

Android (Samsung S22, 120 Гц): «тормозит всё, и озвучка тоже» — главное меню и «Шарики».
`dumpsys gfxinfo` меню в простое: медианный кадр 30–46 мс, janky 65–83 %, при этом GPU 3–6 мс.
Пофреймовая расшифровка (`gfxinfo framestats`): ~21 мс каждого кадра уходит между `AnimationStart` и `PerformTraversalsStart` — то есть грузится UI-поток на фазе анимационных колбэков, не GPU и не отрисовка. Замена `boxShadow` ↔ `elevation` результат не дала (еlevation-вариант ушёл с артефактом «тень остаётся на фоне при переключении категорий» — откатан).

## Найденные ошибки (все исправлены в bukwoshaRustore, ждут переноса сюда)

### 1. `GameLoadingOverlay` — вечно висящий смонтированным скрытый оверлей (крупнейшая находка)

Файл: `src/components/GameLoadingOverlay.tsx`.

После первого показа (первый вход в любую игру) дерево оверлея оставалось смонтированным **навсегда** под `opacity: 0` (флаг «everShown» на ref). Внутри оверлея — второй `GradientBackground` с **10 бесконечными** native-driver пульсациями + `PulsingDots` с ещё **3 `Animated.loop`**. Итог: с первой игры и до перезапуска приложения на каждом экране каждый кадр обновлялся лишний фон целиком.

Исправление:
- состояние `mounted`: монтаж синхронно при `visible=true` (layout-эффект, кадр не «мелькает»), размонтирование по окончании fade-out (`anim.start(({finished}) => setMounted(false))`); `reduceMotion` — мгновенный unmount;
- `PulsingDots` получил проп `active={visible}` и не крутит свои циклы, пока оверлей не показывается.

### 2. `Stack` без `freezeOnBlur` — ушедшие в фон экраны продолжают рендериться

Файл: `src/app/_layout.tsx`.

Исправление: `<Stack screenOptions={{ headerShown: false, freezeOnBlur: true }}>`.
Экраны, на которых это безопасно, проверены: `bubbles` гасит rAF-физику в cleanup `useFocusEffect`; `snake` гейтит все эффекты флагом `focused` (`tickEnabled=false` на blur) — `freezeOnBlur` не мешает blur-cleanup (событие blur доставляется до заморозки). Веб: опция нативного стека, игнорируется без последствий. **Для основной версии — проверить на устройстве/в браузере, что возврат на экран не сбрасывает состояние** (freezeOnBlur сохраняет state, но см. пункт «Открыто»).

### 3. Композиционные Animated-узлы пересоздавались в JSX на каждый рендер

`Animated.multiply/add/interpolate/getTranslateTransform`, вызванные в render-теле, создают НОВЫЙ узел и перепривязывают его к нативному драйверу при каждом ре-ренере компонента. На андроиде это заметная работа в кадре (create/drop анимационных узлов), к тому же старые узлы переживают до GC. Исправлено (перенос в `useMemo` с стабильными deps — все value-рефы стабильны на всё время жизни компонента):

- `src/components/GradientBackground.tsx` — стиль пузырька (multiply + translate + геометрия) собирается один раз в `useMemo` вместе с пузырьком, в JSX только `style={b.style}`;
- `src/components/mascot/AttachedCat.tsx` (`AttachedCatLayer`) — цепочка `Animated.add(base, pop) → interpolate → interpolate` переведена в `useMemo`;
- `src/components/mascot/FlyingCat.tsx` — два `t.interpolate` в `useMemo`;
- `src/components/study/LetterCell.tsx` — `scale` (двойной multiply), `haloOpacity/haloScale`, `frontRotate/backRotate` в `useMemo` (33 ячейки алфавита × 5 узлов на каждый ре-рендер экрана — самый горячий случай);
- `src/components/study/DisplayCard.tsx` — `flashBg`, `breathScale`, `floatY` в `useMemo`;
- `src/components/memory/CardView.tsx` — `frontRotate/backRotate` в `useMemo`;
- `src/components/letterPiano/PianoKey.tsx` — `translateY` в `useMemo`.

Паттерн-правило для нового кода: **любой `xxx.interpolate(...)`/`Animated.multiply/add(...)` вне `useMemo`/module-scope — баг** (на web почти бесплатный, на Android — churn нативного драйвера). Стоит завести страж-тест (regex по `src/`), если решаем переносить массово.

### 4. Layout-свойства (`left`/`top`/`height`) внутри `useAnimatedStyle` — перерасчёт Yoga каждый кадр

Исправлено на `transform` (translate/scale) при неизменной базовой раскладке:

- `src/components/bubbles/BubbleView.tsx` — моргание глаз: было `height: interpolate(blink, [0,1], [eyeOpen, 2])`; стало статичный `height: eyeOpen` + `scaleY: interpolate(blink, [0,1], [1, 2/eyeOpen])`;
- `src/components/snake/BackgroundFx.tsx` — бабочка: `left/top` из worklet → базовые `left/top` в стилях + `translateX/Y` с дельтами (0→0.18·board по обеим осям — прежние диапазоны 0.7→0.88 и 0.12→0.3);
- `src/components/snake/SnakeSegment.tsx` — глаза и зрачки головы: `left/top` из `headAngle` → базовые координаты при угле 0 (`eyeLeft0/eyeTop0`) + translate-дельты в worklet. Математика: `dx=(ux-1)·fwd - uy·side·sign`, `dy=uy·fwd + (ux-1)·side·sign`.

Проверить на устройствах: глаза шариков моргают как раньше; у змейки глаза/зрачки следуют за поворотом головы, бабочка летает по той же дуге.

### 5. Тени

`SIZES.shadow*` = `boxShadow` на всех платформах (эксперимент `elevation` на native откатан: скорость не дал, «тень остаётся на фоне при переключении категорий» — его побочка; скриншоты после отката чистые). Ничего переносить не надо — это статус-кво.

## Методическая находка — почему замеры могли преувеличивать лаги

Все idle-замеры (`gfxinfo`, медиана 30–46 мс) снимались в первые 10–20 секунд после запуска. В этот момент работают:
- Tier-1 фоновый прогрев (mp3 слов/постеры) и Tier-3 `scheduleIdlePreload` — докачка ~15 МБ картинок, на native стартует по `setTimeout(…, 5000)` (`requestIdleCallback` — только веб);
- пост-установочная оптимизация ART после `adb install -r`;
- для S22 с WiFi — ещё и фоновая сеть.

Правило перемера: **постоять ≥60 с в покое (лучше на WiFi, прогретое устройство), затем `dumpsys gfxinfo reset` и 10 с окна.** На вебе/Яндексе тот эффект проверяется проще: сеть idle + вкладка активна.

## Гипотезы, НЕ подтверждённые кодом (для следующей волны)

- 21 мс/кадр в фазе анимаций при ~30 мелких анимациях меню остаётся необъяснённой статически. Кандидаты: legacy NativeAnimated-драйвер RN 0.86 на Fabric при 120 Гц (на вебе тот же код — CSS-анимации, не тормозит; 120 Гц = бюджет 8 мс/кадр против привычных 16,7); «дыхание» idle-карточек + фоновые пузырьки + коты + декор суммарно.
- Трасса Perfetto 6 с простоя меню записана на S22 (`/data/misc/perfetto-traces/menu.pftrace`, конфиг `C:\bkw\trace.cfg`: atrace gfx/view/sched) — не скачана из-за отвалов USB. Разбор: `trace_processor` (бутстрап `get.perfetto.dev/traceconv`, v59 установлен) → срезы UI-потока между `AnimationStart` и `PerformTraversalsStart`.
- План B: A/B-сборка с временно выключенными декоративными циклами меню (`GradientBackground animated={false}` + `useIdlePulse enabled:false`) — одна сборка даёт точный ответ «они ли» до разбора трассы.
- Обсуждалась «другая механика» анимаций: полная миграция меню с RN `Animated` на Reanimated (единый движок, пакетные мутации). Не делать вслепую — только после подтверждения трассой.

## Чек-лист для основной версии (AlphabetKids / Яндекс-веб)

1. Перенести ли правки: **сверено 2026-12-03 — §1–§4 уже в этом репо** (freezeOnBlur в `_layout`, mounted-гейт `GameLoadingOverlay`, scaleY у `BubbleView`, все useMemo из §3). Не переносить повторно.
2. Веб сам по себе «бесплатен» по §3 (CSS), §1 и §2 уже на месте.
3. Проверить `GameLoadingOverlay`: гейт не «мелькает» при входе в игру, fade-out доигрывает, reduceMotion мгновенен.
4. Проверить «Шарики»: моргание глаз; «Змейку»: глаза/зрачки головы и бабочка.
5. Перемерить плавность по методике ≥60 с простоя (native S22; web — Lighthouse/Performance-трасса в вкладке Яндекса или локально).
6. Открыто владельцу: `freezeOnBlur` и возврат на экран (state сохраняется, но анимации по focus-событиям не должны «догонять» после разморозки — на вебе флага нет, там поведение не меняется).

---

## Волна 2 (2026-12-03, вечер) — подтверждено живьём на S22, переносить СЮДА

Сборка RuStore от 15:03 (с §1–§4) всё равно падала и тормозила. Три источника найдены и исправлены в bukwoshaRustore; ниже — где они живут в этом репо (номера строк — локальные, файлы те же).

### 2.1. Вылет «Рисовалки» при выходе — FATAL, главная причина «иногда закрывается»

`logcat` (15:28, новая сборка): `Error: Call to function 'VideoPlayer.pause' has been rejected → Cannot use shared object that has already released`, стек `commitPassiveUnmountEffectsInsideOfDeletedTree` → `TraceLetterScreen`.

Причина: cleanup `useFocusEffect` в `trace-letter.tsx` (здесь строка ~359: `winkPlayer?.pause();`) выполняется при размонтировании ПОСЛЕ релиза плеера в cleanup `useVideoPlayer` (хук объявлен раньше → его cleanup бежит первым) → `pause()` по освобождённому объекту бросает синхронное исключение → RN роняет приложение. Единственное место в проекте без try/catch (все остальные `pause()` — в `useWelcomeVideo`, `useVideoFlip`, `match3`, `game`, `missing-letter`, `ForLiveVideo` — уже обёрнуты).

Фикс: `try { winkPlayer?.pause(); } catch {}` + комментарий. ВАЖНО и для веба: expo-video на web-сборке тот же — редкий, но реальный вылет при выходе с экрана.

### 2.2. Невидимые штрихи «Рисовалки» на Android (native-only)

Штрихи рисовались в state (кнопка «Далее» загоралась, заполнение считалось), но `<Svg><Path>` не показывался вовсе: пиксель-тест холста давал 0 красных пикселей при дефолтном красном цвете. Динамически добавляемые `Path` в react-native-svg (15.15.4, RN 0.86 Fabric) не рендерятся; статические (шаблон «Тренажёра», стрелка «Назад», шеврон «Далее») — рендерятся. Тот же класс бага уже чинился в draw-letter и coloring-canvas переводом на View-отрезки.

Фикс в bukwoshaRustore: `StrokeNode` в `trace-letter.tsx` теперь строит пиксельные точки и рисует через готовый `StrokeLine` (`components/drawLetter/StrokeViews.tsx`); слой штрихов — `<View style={[strokeLayerStyle, {borderRadius, overflow:'hidden'}]} pointerEvents="none">` вместо `<Svg>`; `strokePath` из импортов удалён. В этом репо то же самое: `trace-letter.tsx` ~971 (`<Path`) и ~1000 (`<Svg`). На вебе рендерился и SVG — после миграции должен остаться идентичным (отрезки с round-капами).

### 2.3. Перф: приложение не входило в idle — карта источников и гейты

Полный аудит бесконечных циклов (главное: `freezeOnBlur` замораживает React, но НЕ нативные Animated-лупы, Reanimated-rAF и JS-таймеры — всё, что ниже, тикало на невидимых экранах):

- **Меню под стеком «дышало» вечно**: idle-триггер `useIdlePulse` не был привязан к фокусу — после открытия любой игры (push, index остаётся смонтированным) волна «дыхания» всех карточек продолжала тикать каждый кадр. Фикс: `useIdlePulse({ enabled: screenFocused })` в `index.tsx` (оба триггера, `screenFocused` уже есть в фокус-эффекте; на возврате `markInteraction()` перезапускает отсчёт).
- **Фон меню под стеком**: 10 пузырьков `GradientBackground` + 2–3 `DecorItem` (`BackgroundDecor`) анимировали невидимое меню. Фикс (без pop'а на переходе — заморозка, не удаление): `GradientBackground` получил проп `paused` (cleanup эффекта останавливает петли, пузырьки стоят на месте), `BackgroundDecor`/`DecorItem` — проп `active` (та же ветка, что у reduceMotion), `ScreenBackground` пробрасывает `paused`/`decorActive`; `index.tsx` передаёт их от `screenFocused`.
- **Те же гейты на 5 экранах-списках, остающихся смонтированными под push** (word-album под «Змейкой», coloring под холстом, trainer под игрой, parent-zone, trophies): локальный `screenFocused` + `paused/decorActive`.
- **Пульс 🎬 на locked-карточках** (`GameButton`): непрерывный `withRepeat` → гейт `idleActive` (тихо при активном касании, не тикает под стеком).
- **«Шарики», шлейф ⚡** (`bubbles.tsx`): `setInterval` 300 мс жил весь сеанс и генерил эффекты под оверлеями (пауза/отдых/победа/коллекция) — гейт `pausedRef/victoryRef` (ровно как у rAF-физики).
- **«Рисовалка», wink-видео**: `p.play()` в setup-колбэке `useVideoPlayer` запускал декодер с самого монтирования экрана (эффект паузил только при `flipped`). Фикс: play только в эффекте при `!flipped && canSubmit`, иначе pause. В этом репо то же место: `trace-letter.tsx` ~346.
- Палитра «Рисовалки» (19 Reanimated-кружков `SwatchButton` с inline `onPress`) перерисовывалась на каждый move-ивент рисования (~60/с) — `handleSelectColor` стабильным `useCallback` + `paletteRowsNode` в `useMemo`.

Не тронуто (кандидаты на следующую волну по результатам замера): `useFrameCallback` «Змейки» тикает всегда (шаги гейтятся — worklet-ветка дешевле decor-циклов, трогать сердце игры без живого теста не стали); ForLiveVideo-петли побед (видео-декодер на обороте карточки — by design); `WatermarkHint` (видимый пульс шаблона); `MusicButton` (один луп, индикатор музыки); коты `AttachedCat`/`MascotPeek` (в основном delay, редкие вспышки анимации).

### Методика остаётся прежней

Все gfxinfo-замеры — после ≥60 с простоя на прогретом устройстве (Tier-1/3 прогрев + dexopt после установки портят первые минуты). Если медиана останется >16 мс на 60 Гц (>8 мс на 120 Гц) — план Б: A/B-сборка с выключенными декоративными циклами и Perfetto-трасса (конфиг `C:\bkw\trace.cfg`).

## Артефакты/пути (RuStore-машина)

- Сборки/логи: `C:\bkw_rustore\run-apk.cmd`, `build-apk.log` (последний APK 2026-12-03 10:59 — НЕ включает правки этого отчёта).
- Замеры: `C:\bkw\framestats_idle.txt`; трасса на телефоне: `/data/misc/perfetto-traces/menu.pftrace`.
- Скрины: `C:\bkw\t2.png` (Тренажёр — починен), `g1.png` (штрихи рисуются), `m1.png`, `c1–c3.png` (категории, тени чистые).
