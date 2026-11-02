# bubbles — Wave 0 + P1/P2/P3 (2026-11-02, коммиты eedbb3a…1da23c5)

Закрыто по ревью `docs/bubbles-review.md` (read-only, 2026-11-02):
**P1 · P2-2 · P2-3/P3-7 · P3-5…P3-13.** 11 атомарных коммитов. Вне scope — P2-4 (ducking, Wave 2), P3-14 (Ъ/Ы/Ь — данные), INFO-15..24.

## Резюме
- **P1:** луп переживает `pauseAudio` — вариант **C-A**: `pauseAudio` больше не глушит loop-узлы (`stopAllSounds(true)`), лупы живут в suspended-контексте и возобновляются сами. `snake.tsx` получает фикс бесплатно (тот же `playLoop`) — правок в snake **не было**.
- **P2-2:** `playLoop` гейтится тумблером «Включить озвучку» (`setLoopsMuted` из `sounds.ts`, гейтится только старт новых лупов — как у `playSfx`).
- **P2-3 / P3-7:** убраны 6×`Haptics.notificationAsync` + `safeHaptic()` (7 мест) + импорты — вибро одна (исходит от `playSfx`), тумблер звука глушит и её.
- **P3-5:** `startWeatherLoop` — дедуп строго по ключу. Усиление против ТЗ: если `playLoop` вернул null (пауза/тумблер/нет движка) — ключ освобождается, чтобы следующий вызов смог повторить (иначе дедуп навсегда заблокировал бы рестарт).
- **P3-6:** осень `size *= 0.8` — один раз за раунд (`autumnAppliedRef`, сброс при уходе из осени и в `beginRound`).
- **P3-8:** `collectionOpen` добавлен в `paused` эффекта погоды (открытие 🎒 — луп стоп, закрытие — старт; deps обновлены).
- **P3-9:** a11y — `scoreBox` (`accessible` + «Очки: N, рекорд M»), `levelBox` (+`accessible`), `CollectionModal` (+`accessibilityViewIsModal` → `aria-modal`), `ProgressDots` (+min/max/now). Нюанс: RNW 0.21 мапит на `aria-value*` только флат-пропсы (`accessibilityValueNow/Max/Min`), объектная `accessibilityValue` — нативный API (follow-up коммит 1da23c5).
- **P3-10:** `reduceMotion` — no-op для `addShards`/`addRing`/`addPopEffect` (гейт в самих колбэках). `addFlyEmoji` не тронут — сбор коллекции работает всегда.
- **P3-11:** `BubbleView` → `React.memo` с кастомным компаратором (визуальные поля + `isPopping`/`isTarget`/`magicWeather`/`index`; x/y и pos не участвуют — позиция через shared value). Компаратор из ТЗ был бы НЕДОСТАТОЧЕН без `isPopping`/`isTarget` — иначе сломались бы анимация лопания и золотая рамка цели.
- **P3-12:** мёртвый код удалён: `Animated`/`Easing` (bubbles.tsx), `withSpring` (EffectsLayer), поля `Bubble.opacity/scale/blink/entered` (bubblePhysics — создавали 3 `Animated.Value` на каждый шарик впустую), `LETTER_SOUNDS` (data/bubbles.ts — никем не импортируется; game.tsx держит локальную копию).
- **P3-13:** `loopBuffers` — вытеснение: перед set при size ≥ 2 удаляется самый старый ключ.Entries «текущий + 1 предыдущий» ≈ 10.6 МБ вместо до ~26 МБ за сессию. Накопление по «знаю ли следующий» невозможно в этой точке — выбран вариант ТЗ «min: FIFO cap 2».
- **snake.tsx** — не тронут (блок E): при C-A погодный и музыкальный лупы snake получают фикс бесплатно. Побочный эффект B1: музыка змейки (`playLoop(MUSIC_FILE)`) теперь тоже гейтится тумблером звука — согласуется с семантикой «Включить озвучку глушит звук целиком», решение владельца Q.

## Диагностика (блок 0)
| Что | Факт |
|---|---|
| `pauseAudio` зовёт `stopAllSounds`? | **да** (audioEngine:373) — loop-узел в `activeSources` гасился, handle оставался у владельца, дедуп «key && loopRef» блокировал рестарт → **причина P1** |
| `playLoop` гейтится? | **нет** (только `pauseReasons`) |
| `loopBuffers` evict? | **нет** |
| `LoopHandle.onStop/onPause/onResume`? | нет (только `stop`, идемпотентен — try/catch) → стоп-условия не сработали, выбран **C-A** (новые колбэки не понадобились) |
| snake использует `playLoop`? | **да**: weather (:2396) + его музыка (:4250) |
| Мёртвый код | подтверждён grep: `b.opacity`/`b.scale`/`b.blink`/`b.entered` никогда не читались (GradientBackground/snake используют свои поля); `LETTER_SOUNDS` — 0 импортов |
| Baseline | tsc 0; lint 0/43; jest 68/68; git чист (2 незакомм. ревью владельца не тронуты) |

## Правки
| ID | Файлы | Суть | Коммит |
|---|---|---|---|
| A1 | bubbles.tsx | −6×`Haptics.notificationAsync`, −`safeHaptic()`, −импорты | eedbb3a |
| A2 | bubbles.tsx | дедуп `startWeatherLoop` по ключу + освобождение ключа при null-handle | 2b2d227 |
| A3 | bubbles.tsx | `autumnAppliedRef` (+сброс в `beginRound`) | ec88f0d |
| A4 | bubbles.tsx | `paused = overlay‖platformPaused‖collectionOpen` (+dep) | ec90b73 |
| A5 | bubbles.tsx, CollectionModal, ProgressDots | a11y 4 элементов; RNW-флат valueProps | cd79de5 + 1da23c5 |
| A6 | bubbles.tsx | `if (reduceMotion) return` в addShards/addRing/addPopEffect | 46142ae |
| A7 | BubbleView | `React.memo` + компаратор (с `isPopping`/`isTarget`) | 024b047 |
| A8 | bubbles.tsx, EffectsLayer, bubblePhysics, data/bubbles | −`Animated`/`Easing`/`withSpring`, −4 поля Bubble, −`LETTER_SOUNDS` | 30bf8b5 |
| B1 | audioEngine + sounds.ts | `setLoopsMuted` + гейт в `playLoop` | 16210ed |
| B2 | audioEngine | evict `loopBuffers` (cap 2, удаляется старейший) | 16210ed |
| C (C-A) | audioEngine | `stopAllSounds(keepLoops=true)` аддитивно; `pauseAudio` не звать полный стоп; `loopSources` set; `handle.stop` чистит оба набора | 41bafdb |
| D | — | не нужен (выбран C-A) | — |
| E | — | snake не менялся (фикс бесплатный через C-A) | — |

## Верификация (F1–F7)
- **F1** `tsc --noEmit` — 0 (пустой вывод, exit 0)
- **F2** lint — **0 errors / 39 warnings** (все прежние; 43−4: `Animated`, `Easing`, `safeHaptic`-dep, `withSpring`). Примечание: прогноз «≤38» не учёл, что предупреждение bubbles 141:13 (`s = useCallback(r.s, …)`, exhaustive-deps) — прежнее и в scope A не входит, осталось
- **F3** jest — **68/68**, exit 0
- **F4** `check-env` — exit 0 (предупреждение о cmd AutoRun — известное, среда)
- **F5** `expo export --platform web` — exit 0, 21 JS-чанк, все 5 `weather_*.mp3` в dist
- **F6** живой прогон (статический сервер dist, CDP-клики):
  - экран грузится, шарики рендерятся `<button aria-label="Шарик с буквой …" role="button">`; тап целевой буквы → «Очки: 1», прогресс «1 из 3»
  - P3-9: `aria-label="Очки: 0"` и `"Уровень 1"` в DOM; `aria-valuemin/max/now=0/3/0` на прогрессе (после follow-up); `aria-modal` на коллекции
  - P3-5: тап волшебного квадрата → `weather_snow.mp3` — **1** сетевой запрос (после follow-up коммита дедупа не смешивается с повторами)
  - коллекция открывается/закрывается кликом
  - консоль чистая: 0 errors, только известный `useNativeDriver` RNW-warn
- **F6 не проверено (нужно устройство/слух владельца):** одна вибрация на нативе (P2-3 — правка механически удаляет второй вызов), `reduceMotion` на реальном системном тумблере, P3-6 autumn 0.64× (в live-прогоне осень не выпадала — флаг проверен логикой), громкость лупов на слух, P1 сворачивание вкладки/реклама вручную (код-путь `pauseAudio('hidden'|'ad')` → `stopAllSounds(true)` → suspend проверен чтением; живой сворачивание — за владельцем)

## Что не сделано и почему
- **P2-4 (ducking лупа под речью)** — Wave 2, нужен слух владельца (`rain` 0.852 поверх фразы).
- **P3-14 (Ъ/Ы/Ь без слов/эмодзи)** — данные `LETTER_WORDS`, Wave 2 (в live-прогоне цель случайно оказалась Ъ — сыграло).
- **INFO-15..24** — не чинились (по ТЗ).
- **snake.tsx** — C-A накрывает (weather + музыка змейки); if C-C were needed — отдельная задача. Не тронут.
