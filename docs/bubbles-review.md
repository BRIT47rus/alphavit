# Ревью `bubbles.tsx` (2026-11-02)

Ревьюер: агент, режим **read-only** (ни одна строка `src/` не изменена).
Область: `src/app/bubbles.tsx` + `src/components/bubbles/*`.
Вне области (только упоминания): `snake.tsx`, `audioEngine`, `sounds`, `speech`, `voiceSequence`, `yandex`.

Предыдущие отчёты по погодной озвучке: `docs/bubbles-weather-sound.md` (инвентаризация F1–F7).
Закрытые ранее пункты не переоткрывались, помечены ✓/✗.

---

## Резюме (1 страница)

- **Размер файла:** 1389 строк, 58 527 Б. Чанк веб-сборки — `bubbles-*.js` **65,1 КБ** (в Ревью 8 было 66 КБ при 1249 строках; +140 строк погодного кода размер чанка не изменили).
- **Состояние:** экран рабочий, сборка/типы/линт зелёные. Есть **один P1** в новой погодной озвучке (луп умирает после сворачивания вкладки/ухода в фон) и несколько продуктовых вопросов по звуку.
- **P0: 0 · P1: 1 · P2: 3 · P3: 10 · INFO: 8.**
- **Погодная озвучка:** работает по основному пути (смена погоды → луп, пауза/отдых → стоп, конец раунда → стоп, уход с экрана → стоп), но **не переживает `pauseAudio`** (AppState/реклама): `stopAllSounds` гасит узел, а `LoopHandle` остаётся в `weatherLoopRef`, и дедуп в `startWeatherLoop` больше не даёт луп запустить.
- **Что критично:**
  1. P1 — луп не возобновляется после сворачивания вкладки/ухода приложения в фон (и после рекламы): состояние «луп жив» врёт, эффект `[overlay, platformPaused, currentWeatherKey]` перебит дедупом.
  2. P2 — `playLoop` не уважает тумблер «Включить озвучку» (в отличие от `playSfx`/`playLetterSound`): при выключенном звуке идёт фоновый шум погоды.
  3. P2 — явные `Haptics.*` в обход того же тумблера: при выключенной озвучке вибрация остаётся (и дублируется, т.к. `playSfx` вибрирует сам).
  4. P2 — луп не приглушается под речью (ducking в `speech.ts` покрывает только музыку): вопрос «слышно ли букву/слово поверх дождя» — к владельцу (слух).
  5. P3 — `startWeatherLoop` вызывается дважды на смену погоды (animateWeather + эффект) с лишним декодом и возможным коротким наложением; осенний `size *= 0.8` накапливается.
- **Что можно отложить:** дедуп/двойной старт, осенний размер, дубли вибро, dead-imports (`Animated`/`Easing`, `withSpring`), a11y-мелочи (`scoreBox`, `levelBox`, `CollectionModal`), `BubbleView` без `memo`, кэш `loopBuffers` без вытеснения.
- **Не проверено и почему:** слух (громкость лупов 0.153–0.852 против музыки 0.15 и речи), нативные жесты/VoiceOver (нет устройства/симулятора), живой прогон в браузере в этой сессии не проводился (только статический разбор + сборка), `onPlatformPause` вне iframe Яндекса.

---

## Инвентаризация (блок 0)

| Элемент | Факт |
|---|---|
| Размер | **1389 строк** (`wc -l`), 58 527 Б; чанк web 65,1 КБ |
| Компоненты `components/bubbles/` | `BubbleView` 235, `CollectionModal` 127, `EffectsLayer` 379, `OverlayPanel` 90, `ProgressDots` 65, `RainbowArc` 78, `weatherField` 317, `WeatherLayer` 524 строк |
| `WEATHER_LOOP_FILES` | **5 `require` + 4 `null`** (`sun/rain/snow/autumn/night`; `storm/winter/fog/rainbow` = null) ✓ |
| Файлы на диске | все 5 есть: 241 205 Б, **15.000000 с**, 44.1 кГц stereo, 128 642 bps; MD5 у всех разные (не копии одного файла) ✓ |
| `WEATHER_LOOP_VOLUME` | 5 записей; инвариант «каждый ключ с `require` есть в VOLUME» = **true** (`?? 0.08` недостижим) ✓ |
| `WEATHER_VOICE` | 9 ключей; все 9 есть в `ACTION_AUDIO` (`solnce/dojd/sneg/molnii/zima/osen/noch/tuman/raduga`) ✓ |
| Импорты | используются все, **кроме `Animated` и `Easing`** (строка 56) — ESLint `no-unused-vars` ✗ |
| `panResponder` | `useMemo([popAt])` → `popAt` `useCallback([hitBubble])` → `hitBubble` `useCallback([])`: замыкание **актуальное**, не первого рендера ✓ |
| `handlePressRef.current = handleBubblePress` | в теле рендера (не эффект); мутация ref в рендере, но `setState` внутри нет — работает ✓ (INFO) |
| `useLocalSearchParams` | используется (DEV `?w=`) ✓ |
| `beginRound` | только в `useEffect(..., [])` (строки 944–947, с `eslint-disable`) ✓ |
| Dead code | `safeHaptic` ✓, `best` ✓, `crossfadeColor` ✓, `restCycle` ✓, `weatherLoopKeyRef`/`weatherLoopTokenRef` ✓. **Мёртвые поля `Bubble`: `opacity`, `scale`, `blink`, `entered`** (BubbleView держит свои shared values) и **`LETTER_SOUNDS` в `data/bubbles.ts`** (используется только локальная копия в `game.tsx`) ✗ |
| Соглашения проекта | hex-цветов нет, `SIZES`/`APP_THEME` соблюдены, `Alert.alert` нет ✓ — подтверждено (Ревью 8 не переоткрываем) |
| Контраст буквы на шарике | `readableTextOn(...)` ✓ — подтверждено |

Стоп-условия блока 0: `playLoop` есть (`audioEngine.ts:695`); `LoopHandle.stop()` идемпотентен (try/catch, `audioEngine.ts:724–733`); FILES 5/4 ✓; VOLUME 5 и совпадает ✓. **Стопов нет.**

---

## Погодная озвучка (блок 1)

### 1.1 `startWeatherLoop` / `stopWeatherLoop`

| Пункт | ✓/✗/⚠ | Комментарий |
|---|---|---|
| Дедуп `keyRef === key && loopRef` | ⚠ | работает, **но** если `loopRef` ещё `null` (идёт декод), дедуп не срабатывает → второй `playLoop` (см. 1.2). P3 |
| Токен-защита | ✓ | `token !== tokenRef` → `handle.stop()`; запоздавший handle не играет |
| `keyRef = key` ставится до `playLoop` | ✓ | после `stop` сбрасывается в `null` → следующий старт с тем же ключом возможен |
| `keyRef = key` для погод без файла | ⚠ | ставится, потом `if (src == null) return` — безвредно, но `keyRef` «врёт» о живом лупе (в дедупе не участвует, т.к. нужен и `loopRef`) |
| `stopWeatherLoop` идемпотентен | ✓ | `token++`, `keyRef=null`, `loopRef?.stop()` (внутри try/catch), `loopRef=null` |
| «Луп жив» после `stopAllSounds` | **✗** | **P1.** `stopAllSounds` (`audioEngine.ts:742–756`) останавливает узел, но `weatherLoopRef` остаётся непустым → дедуп считает луп живым |

### 1.2 Места вызова

| Место | start | stop | ✓/✗/⚠ |
|---|---|---|---|
| `animateWeather(w)` (572–620) | `startWeatherLoop(w.key)` | — | ✓ |
| `animateWeather(null)` | — | `stopWeatherLoop()` | ✓ |
| `resetWeather()` (622–633) | — | `stopWeatherLoop()` | ✓ (зовётся из `beginRound`) |
| `useEffect([overlay, platformPaused, currentWeatherKey])` (639–646) | `!paused && key` | `paused` | ⚠ `collectionOpen` не входит в `paused` (логотип: `pausedRef` его учитывает, строка 206) → **P3** |
| `useFocusEffect` cleanup (990) | — | `stopWeatherLoop()` | ✓; на **focus** возобновления нет — деps эффекта паузы при focus не меняются (**P2/P3**, на практике blur без unmount с этого экрана нет: единственный переход — `router.back()` → unmount) |
| DEV `?w=` (296–306) | — | — | ✓: `setWeather(w)` напрямую, луп стартует из эффекта по смене `currentWeatherKey` |
| mount | — | — | no-op (`weather = null`) ✓ |

Двойной старт: `animateWeather` зовёт старт сразу, затем `setWeather(w)` через 900 мс меняет `currentWeatherKey` → эффект зовёт старт повторно. Если декод 15-секундного mp3 не успел (web: fetch+decode 241 КБ), второй `playLoop` стартует, первый резолвится позже и гасится токеном — но **успевает коротко зазвучать**: на <=1 с возможен наложенный/двойной фон. Не слышно на слух не проверялось. **P3.**

Ключевой баг (P1), подтверждён кодом:

| Путь | Что происходит с узлом | Что видит `bubbles.tsx` |
|---|---|---|
| Сворачивание вкладки / уход приложения в фон (`AppState` → `pauseAudio('hidden')`, `audioEngine.ts:275–281`) | `stopAllSounds()` **останавливает** loop-узел | `weatherLoopRef` непуст, `keyRef` = ключ → дедуп блокирует старт; возврат в `active` (`resumeAudio('hidden')`) ничего не восстанавливает |
| Реклама (`pauseAudio('ad')`, `yandex.ts:167`) | то же | то же; на `onClose` (`resumeAudio('ad')`) — тишина |
| Пауза платформы (`game_api_pause`) | `pauseAudio('hidden')` + `setPlatformPaused(true)` | **восстанавливается** ✓: изменение `platformPaused` перезапускает эффект, `stopWeatherLoop` очищает refs, на resume — старт заново |
| Кнопка ⏸ / отдых 🌳 | `stopWeatherLoop()` (refs очищены) | **восстанавливается** ✓ (это и проверялось в F6) |

Итог: после сворачивания вкладки (web/Яндекс в iframe) или фонового режима Android погода на экране есть, а лупа нет — до смены погоды/нового раунда. Живой прогон не делался (нужна вкладка браузера), но путь однозначен по коду.

### 1.3 Звуковая иерархия

| Параметр | Значение / факт | ✓/✗/⚠ |
|---|---|---|
| `MUSIC_VOLUME` / `MUSIC_DUCKED` | 0.15 / 0.08 | — |
| `WEATHER_LOOP_VOLUME` | sun 0.274 · rain 0.852 · snow 0.199 · autumn 0.672 · night 0.153 | — |
| `night` (0.153) ≈ музыка (0.15) | два фоновых слоя одного порядка → вопрос владельцу (слух) | ⚠ |
| Тумблер «Включить озвучку» | `playSfx` гейтится (`sounds.ts:106`), `playLetterSound`/`playWordSound` тоже; **`playLoop` не гейтится** (`audioEngine.ts:695–739`) → луп играет при выключенном звуке | **✗ P2** |
| Реакция на выключение тумблера во время игры | подписки нет; `refreshSoundSettings()` в `useFocusEffect` только обновляет кэш, луп не останавливает | ✗ (входит в P2) |
| Реклама/фон | `pauseAudio` **глушит луп физически** (см. P1) | ⚠ |
| `stopAllSounds` гасит лупы | да — `activeSources.add(node)` в `playLoop` (стр. 720) | ✓ |
| Ducking речи | `speech.ts` duck'ает только музыку; луп и mp3-записи букв/слов не приглушаются | ⚠ P2 (слух) |
| Память | `loopBuffers` — module-level Map без вытеснения: 15 с × 44.1 кГц × 2 кан × 4 Б ≈ **5.3 МБ PCM на файл**, до ~26 МБ после всех 5 погод (в `musicPlayer` кэш ограничен «текущий+следующий») | ⚠ P3 (движок) |
| `pauseAudio`/`resumeAudio` на том же контексте | да, один `AudioContext` | ✓ |

---

## Код-здоровье (блок 2)

### 2.1 Физика (rAF)

| Пункт | ✓/✗ | Комментарий |
|---|---|---|
| `useFocusEffect` rAF-цикл | ✓ | `raf = requestAnimationFrame(tick)`, рекурсия, `cancelAnimationFrame` в cleanup, `alive`-флаг |
| `pausedRef` — скип шага | ✓ | стр. 206 + 963 |
| `dt` | ✓ | `last ? Math.min(ts - last, 50) / BASE_FRAME_MS : 1` (не фикс. 1) |
| `stepBubbles` | ✓ | магнит/молния/гравитация/`magnetStuck` учтены; позиция — `pos.setValue` |
| `beginRound` только mount | ✓ по коду, **P1 из ТЗ не подтверждён** | экран уходит в меню через `router.back()` → unmount → следующий вход монтирует заново и снова зовёт `beginRound`. Пустого поля после возврата в норме нет. Остаётся теоретический риск при blur без unmount (таких путей с этого экрана нет) |
| `collectEmoji`/`pickWord` при blur | — | `bubblesRef = []` в cleanup; при unmount не важно |

### 2.2 PanResponder / hit-test

| Пункт | ✓/✗ | Комментарий |
|---|---|---|
| `useMemo([popAt])` | ✓ | стабильная цепочка до `[]`, не «первое замыкание» (как было в `missing-letter`) |
| Grant: `hit.clear()` + `measureInWindow` | ✓ | координаты `pageX − offset`; `popAt` в колбэке |
| Move: `isTap = false` | ✓ | враг при свайпе пропускается (`hitBubble(..., allowEnemy=false)`) |
| Порог | ⚠ | `b.size/2 + 6` — «+6» не масштабируется под палец (на маленьком шарике 40 px зона 46 px) — INFO |
| `pausedRef` состав | ✓ | `overlay !== null \|\| collectionOpen \|\| platformPaused` (в эффекте погоды `collectionOpen` нет → P3, 1.2) |

### 2.3 Коллекция эмодзи

| Пункт | ✓/✗ | Комментарий |
|---|---|---|
| `pickWord` дедуп (letter+word, сброс в `spawnBubbles`) | ✓ | при исчерпании — сброс ключей этой буквы |
| `collectEmoji` ключ `letter+emoji` | ✓ | внутри буквы дублей эмодзи нет (проверено скриптом) → нет ложных «собрано» |
| `collectionRef.includes` | ✓ практически | **не P3**: потолок — 100 пар (`LETTER_WORDS` = 100), O(n) на 100 элементах незаметен (в ТЗ было «~1500» — оценка завышена) |
| `CollectionModal` | ✓ | `visible`, `onClose`, счётчик `min(len,total)` |
| Буквы без слов | ⚠ | `LETTER_WORDS` покрывает **30 букв из 33** (нет `Ъ`, `Ы`, `Ь`) → в модалке три пустых ряда, а при цели `Ъ/Ы/Ь` `pickWord` даёт `{word:'Ъ', emoji:'🌟'}` → TTS читает голую букву. **P3** |

### 2.4 Погода (визуал + звук)

| Пункт | ✓/✗ | Комментарий |
|---|---|---|
| `animateWeather` (fade-out 500/600 → crossfade 400 → fade-in 700, `weatherSeqRef`) | ✓ | отмена устаревших шагов на каждом уровне |
| `weatherIntro` (spring → delay 700 → timing 400) | ✓ | `WeatherLayer` показывает по `introAnim` |
| `WeatherLayer` | ✓ | `memo`, все 9 погод обслуживаются, `reduceMotion` учтён; `s` стабилизирован |
| Осень `b.size *= 0.8` | ⚠ | **P3**: эффект на `[weather]`; `autumn → X → autumn` даёт повторное 0.8× (60 → 48 → 38 → 30 …), размер может уйти в единицы; в коллекциях/хит-тесте шарик станет невидимо мелким. `autumn → autumn` не накапливается (тот же объект `WEATHERS[i]` → `setWeather` bail-out) |
| `resetWeather` | ✓ | `seq++`, `setWeather(null)`, stop лупа, `cancelAnimation` трёх SV |
| Пауза посреди fade-out | ⚠ | INFO: `overlay` → эффект стартует луп **старой** погоды (пока `setWeather` не дошёл), через ~0.9 с переключится на новую |
| Шлейф ⚡ (`setInterval` 300 мс) | ⚠ | P3: не гейтится паузой (`overlay`) — эффекты продолжают спавниться под панелью паузы |

### 2.5 Режимы

| Пункт | ✓/✗ |
|---|---|
| `switchMode` → `beginRound(m, false)` (очки/уровень сохраняются) | ✓ |
| `toggleToddler` → `beginRound(modeRef.current, false)` + `saveJson(TODDLER_KEY)` | ✓ |
| `beginRound`: `clearAll` → `resetWeather` → `speakTask(700)` → `spawnBubbles(200)` | ✓ |

### 2.6 Пауза / отдых / платформа

| Пункт | ✓/✗ | Комментарий |
|---|---|---|
| `pauseGame` | ✓ | `persistBest`, `setOverlay('pause')` |
| `resumeGame` | ✓ | `setOverlay(null)`, из `'rest'` — `restCycle++`; но `setRestCycle` вызывается **внутри updater-функции** `setOverlay` (побочный setState в updater) — INFO/P3 |
| Таймер отдыха | ✓ | `useEffect([restCycle])`, 15 мин, cleanup; повторного наложения нет |
| `onPlatformPause` | ✓ | возвращает unsubscribe (`yandex.ts:254–259`), `useEffect(() => onPlatformPause(setPlatformPaused), [])` |
| Платформенная пауза + луп | ✓ | восстанавливается через эффект (см. 1.2) |

### 2.7 a11y

| Элемент | role/label | ✓/✗ |
|---|---|---|
| 🎒 / ⏸️ (`hudBtn`) | `button` + label | ✓ |
| `modeButton` (4 шт.) | `button` + label + `accessibilityState.selected` | ✓ |
| `ProgressDots` | `progressbar` + label с числами | ✓ (нет `accessibilityValue`, но текст самодостаточен) |
| `BubbleView` | `accessible` + `button` + label + `accessibilityActions` | ✓ |
| `OverlayPanel` | `accessibilityViewIsModal` + кнопки с label | ✓ |
| `CollectionModal` | бэкдроп-Pressable с label; карточка без роли; **нет `accessibilityViewIsModal`** | ⚠ P3 |
| `levelBox` | `accessibilityLabel` на `View` **без `accessible`** → VoiceOver/TalkBack может не сфокусировать (та же ловушка, что в `mosaic` `BoardCell`) | ⚠ P3 |
| `scoreBox` | метки нет (читаются отдельные `Text`) | ⚠ P3 |

### 2.8 Haptics

`playSfx` уже вибрирует (`sounds.ts:110–161`), и при выключенном звуке он выходит **до** вибрации (стр. 106). Явные `Haptics.*` этого не знают.

| Событие | `playSfx` + явный Haptics | Вывод |
|---|---|---|
| enemy (684) | `wrong`(Warning) + Warning | дубль ×2, вибро при off |
| bonus (695) | `win`(Success) + Success | дубль ×2, вибро при off |
| lightning (741) | `lightning`(Medium) + Warning | дубль (разные стили), вибро при off |
| magnet (780) | `star`(Success) + Success | дубль ×2, вибро при off |
| magic (804) | `magic`(Medium) + Success | дубль, вибро при off |
| level-up (859) | `win`(Success) + Success | дубль ×2, вибро при off |
| неверная буква (867) | `wrong`(Warning) + Warning | дубль ×2, вибро при off |
| верная буква (826) | `correct`(Success) + `safeHaptic`(Medium) | дубль, вибро при off |

**P3** — дублирование; **P2** — вибрация при выключенной озвучке (нарушает правило «тумблер глушит звук, вибрацию и TTS»).

### 2.9 Dead code

| Элемент | Факт |
|---|---|
| `safeHaptic` | используется (isCorrect); dep в `handleBubblePress` не указан → warning `exhaustive-deps` (колбэк стабилен, регрессии нет) |
| `weatherLoopKeyRef` / `TokenRef` | используются ✓ |
| `Animated`, `Easing` (импорт стр. 56) | **не используются** ✗ (ESLint) |
| `withSpring` в `EffectsLayer` | **не используется** ✗ (ESLint) |
| `Bubble.opacity/scale/blink/entered` | не читаются нигде ✗ |
| `LETTER_SOUNDS` (`data/bubbles.ts:173`) | не импортируется ни одним экраном ✗ |
| `panResponder` | `useMemo` ✓ |

---

## Аудио (блок 3)

| Строка | Вызов | Ключ / слово | mp3/TTS | В карте? | Фолбэк |
|---|---|---|---|---|---|
| `speakTask` (335) | `playVoiceSequence` | `naidybukvu` + буква | mp3 | ✓ + LETTER_AUDIO 33/33 | нет |
| `animateWeather` (582) | `playVoiceSequence` | `WEATHER_VOICE` (9) | mp3 | 9/9 ✓ | нет |
| `animateWeather` (587) | `playSfx` | `rainbow` | mp3 | ✓ | нет |
| `animateWeather` (590) | `playLoop` | `weather_*` | mp3 | 5/5 ✓ (dist: 5 файлов, хэши совпадают) | — |
| `isCorrect` (837) | `playVoiceSequence` | буква + `entry.word` | mp3 | 33/33 + **100/100** | **нет TTS** |
| lightning (740) | `playVoiceSequence` | `molnii` | mp3 | ✓ | нет |
| lightning (737) | `playSfx` | `lightning` | mp3 | ✓ | нет |
| magnet (779) | `playVoiceSequence` | `magnit` | mp3 | ✓ | нет |
| magnet (777) | `playSfx` | `star` | mp3 | ✓ | нет |
| magic (803) | `playSfx` | `magic` | mp3 | ✓ | нет |
| enemy (683) / неверная (866) | `playSfx` | `wrong` | mp3 | ✓ | нет |
| bonus (694) / уровень (858) | `playSfx` | `win` | mp3 | ✓ | нет |
| кнопки/режимы | `playSfx` | `click` | mp3 | ✓ | нет |
| `Speech.stop()` в cleanup (991) | — | — | TTS | — | ✓ |

**Расхождение с ТЗ:** «`LETTER_WORDS` 103, из них 13 записаны → 90 слов TTS» — **не подтверждено (закрыто)**: в `data/bubbles.ts` сейчас **100** пар, и все 100 слов имеют mp3 в `WORD_AUDIO` (186 ключей; проверено скриптом по `letterAudio.ts`). TTS-фолбэк в «Шариках» остаётся только для случая «цель — `Ъ`/`Ы`/`Ь`» (у этих букв нет ни слова, ни записи) — **P3**, а не P2.

Проверено: `SOUND_SOURCES` содержит `magic/lightning/rainbow/click/correct/wrong/win/star` ✓; `LETTER_AUDIO` — 33/33 (включая `Ъ`, `Ы`, `Ь`) ✓.

---

## Находки с приоритетами

### P0 — нет

### P1
1. **Погодный луп не переживает `pauseAudio` и не возобновляется.** `stopAllSounds()` (`audioEngine.ts:742–756`) останавливает loop-узел, но `weatherLoopRef` остаётся непустым; в `startWeatherLoop` (549) дедуп `keyRef === key && loopRef.current` считает луп живым. Пути: `AppState` hidden (`audioEngine.ts:275–281`) и реклама (`yandex.ts:167`) — React-состояние не меняется, эффект `[overlay, platformPaused, currentWeatherKey]` не срабатывает → лупа нет до смены погоды/раунда. Платформенная пауза и кнопка ⏸ не затронуты (меняют состояние). Строки: 537–565, 639–646. Живой прогон не делался; воспроизведение по коду однозначное.

### P2
2. **`playLoop` не уважает тумблер «Включить озвучку»**: погодный фон играет при выключенном звуке (и не останавливается, если тумблер выключили во время игры). `playSfx`/`playLetterSound`/`playWordSound` гейтятся (`sounds.ts:106, 181, 206`), `playLoop` — нет. Нужно решение: луп подчиняется «Включить озвучку» или отдельному тумблеру «Музыка» (сейчас — ни тому, ни другому). Касается и `snake.tsx`.
3. **Явные `Haptics.*` в обход тумблера** (7 мест, стр. 684/695/741/780/804/859/867 + `safeHaptic` 826): при выключенной озвучке `playSfx` молчит и не вибрирует, а прямая вибрация остаётся. Правило проекта: «тумблер глушит звук, вибрацию и TTS».
4. **Луп не duck'ается под речью** (структурно): `speech.ts` приглушает только музыку. Во время фразы-ярлыка и цепочки «буква + слово» погодный фон идёт на своём gain (до 0.852 у `rain`). Слышно ли, что буква/слово читаются поверх дождя, — вопрос к владельцу (слух).

### P3
5. **Двойной `startWeatherLoop` на смену погоды**: `animateWeather` (590) + эффект по `currentWeatherKey` (644). При медленном декоде второй `playLoop` стартует, первый гасится токеном уже после `node.start()` → лишний декод и возможное короткое наложение. Дедуп по одному ключу (без `loopRef`) закрыл бы.
6. **Осень: `b.size = Math.round(b.size * 0.8)`** (1047) накапливается при `autumn → X → autumn`; размер может стать неиграбельным. Нужен флаг «один раз за раунд» или исходный размер.
7. **Дубли вибрации** — 8 событий (таблица 2.8). Убрать явные `Haptics`/`safeHaptic`, `playSfx` уже вибрирует (заодно закрывает P2-3).
8. **`collectionOpen` не входит в `paused` эффекта погоды** (640): при открытой коллекции луп продолжает играть, хотя физика стоит (`pausedRef`, 206). Продуктово, вероятно, ок — но расхождение с `pausedRef` стоит зафиксировать.
9. **a11y-мелочи:** `scoreBox` без метки; `levelBox` с `accessibilityLabel` без `accessible`; `CollectionModal` без `accessibilityViewIsModal`; `ProgressDots` без `accessibilityValue`.
10. **`reduceMotion` не отключает эффекты лопания:** `addShards`/`addRing`/`addPopEffect`/`addFlyEmoji` вызываются всегда, анимации в `EffectsLayer` не гейтятся; `reduceMotion` гасит только шлейф ⚡, моргание, часть погоды и замедляет физику (`speedRef = 0.35`).
11. **`BubbleView` не `memo`** → все шарики перерисовываются на каждое очко/комбо (в отличие от `WeatherLayer`/`EffectsLayer`, которые замемоены).
12. **Мёртвый код:** `Animated`/`Easing` (56), `withSpring` (`EffectsLayer`), поля `Bubble.opacity/scale/blink/entered`, `LETTER_SOUNDS` в `data/bubbles.ts`.
13. **Кэш `loopBuffers` без вытеснения** (`audioEngine.ts:519`): ~5.3 МБ PCM на погоду, до ~26 МБ за сессию — против политики «текущий+следующий» в `musicPlayer`. Влияет на bubbles (и snake).
14. **Цели `Ъ`/`Ы`/`Ь`:** нет слов/эмодзи → `pickWord` возвращает букву как «слово», TTS читает голую букву; в коллекции три пустых ряда.

### INFO
15. Шлейф ⚡ (`setInterval` 300 мс, 1023–1033) работает и во время паузы/открытой коллекции (эффекты спавнятся под панелью).
16. `setRestCycle` вызывается внутри updater-функции `setOverlay` (1015–1018) — побочный setState в updater.
17. `handlePressRef.current = handleBubblePress` (886) — мутация ref в теле рендера.
18. Пауза посреди fade-out может на ~0.9 с запустить луп прежней погоды.
19. Порог тапа `b.size/2 + 6` (1062) не масштабируется под размер/плотность.
20. `startWeatherLoop` ставит `keyRef` и для погод без файла (552) — «виртуальный» луп, вреда нет.
21. `?? 0.08` в `WEATHER_LOOP_VOLUME[key] ?? 0.08` (556) сейчас недостижим: инвариант «5 файлов ↔ 5 громкостей» выполняется. Оставлять как защиту или заменить на `0.274` — вкусовое.
22. 4 из 9 погод без файла (`storm/winter/fog/rainbow`) — задокументировано, фраза-ярлык и `playSfx('rainbow')` работают.
23. `collectionRef.includes` — O(n), но n ≤ 100: оптимизация не нужна (оценка «~1500» в ТЗ завышена).
24. `beginRound` только на mount — не баг: меню открывается через `router.back()` → unmount.

---

## Улучшения (блок 4, Wave 2 — не делать сейчас)

1. Lуп: пережить `pauseAudio` (P1) — не полагаться на `LoopHandle` как на признак «играет» либо перезапускать по `AppState`/`resumeAudio`.
2. Луп под тумблером (P2) — «Включить озвучку» или «Музыка»? Решение владельца.
3. Дубли `Haptics` убрать (P3) — заодно уходит вибро при выключенном звуке.
4. Двойной старт лупа: дедуп до `playLoop`, без `loopRef`.
5. Осень: `size *= 0.8` один раз за раунд (флаг/исходный размер).
6. `collectionOpen` в предикат паузы эффекта.
7. a11y: `scoreBox` label, `levelBox` + `accessible`, `CollectionModal` `accessibilityViewIsModal`, `ProgressDots` `accessibilityValue`.
8. `reduceMotion`: гейт для `addShards`/`addRing`/`addPopEffect`.
9. `BubbleView` → `React.memo`.
10. Чистка мёртвого: импорты, `withSpring`, поля `Bubble`, `LETTER_SOUNDS`.
11. `loopBuffers`: вытеснять буфер при смене погоды (по образцу музыки).
12. «Night 0.153 ≈ музыка 0.15» и «луп под речью» — прослушать и решить (слух).

---

## Верификация (блок 5)

| Проверка | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit --pretty false` | пустой вывод — **0 ошибок** |
| `npm.cmd run lint` | **0 errors, 43 warnings** (baseline 43). В области ревью: `bubbles.tsx` 4 (unused `Animated`, unused `Easing`, `exhaustive-deps` ×2) + `EffectsLayer` 1 (`withSpring`) — все ранее существовавшие, новых 0 |
| `node node_modules/jest/bin/jest.js` | **68/68, 10 suites** (юнит-тестов на `bubbles` нет — INFO) |
| `node scripts/check-env.js` | exit 0; `weather_sunny/rain/snow/autumn/night` **уже в списке `SOUNDS`** ✓ («звуки: 37 mp3»), 2 несвязанных предупреждения (сирота `slogi/koshka.mp3`, cmd AutoRun) |
| `npx.cmd expo export --platform web` | **exit 0**, «Exported: dist»; в `dist` — 5 `weather_*.mp3` (хэши = исходники), чанк `bubbles-*.js` 65,1 КБ |
| ffprobe 5 лупов | 15.000000 с, 44.1 кГц, stereo, 128 642 bps, 241 205 Б; MD5 различаются |
| Инвариант FILES↔VOLUME | true (5↔5) |
| `WEATHER_VOICE` ↔ `ACTION_AUDIO` | 9/9 ✓ |
| `LETTER_WORDS` ↔ `WORD_AUDIO` | 100/100 ✓ (TTS-фолбэков нет, кроме `Ъ/Ы/Ь`) |
| Браузер (живой прогон) | **не проводился в этой сессии** (read-only статический разбор + сборка). Ранее (F6 в `docs/bubbles-weather-sound.md`) проверены: старт лупа на осень/ночь, стоп по ⏸ и старт после «Продолжить», стоп в cleanup `router.back()` |
| Слух | **не проверено** (нет слуха у агента) |

---

## Что не проверено и почему

- **Слух** — громкость лупов (sun 0.274 … rain 0.852) против музыки 0.15 и против речи; конкуренция `night` (0.153) с музыкой; слышимость буквы/слова поверх дождя.
- **Нативные жесты** — свайп-лопание, `measureInWindow`-смещения и hit-test на реальном тач-экране (нет устройства/симулятора).
- **VoiceOver/TalkBack** — нужен девайс; выводы по a11y сделаны по коду (в т.ч. ловушка `accessibilityLabel` без `accessible`).
- **rAF в скрытой вкладке** — физика и Reanimated-переходы стоят; проверить «первый кадр после возврата» нельзя без браузера.
- **Живой сценарий P1** (свернуть вкладку → вернуться) — по коду однозначно, но вживую не воспроизводился.
- **`onPlatformPause`** — вне iframe Яндекса не срабатывает; только чтение кода (`yandex.ts:254–287`).
- **Громкость по Mmax/ebur128** — замер требует `ffmpeg` (запрещён в этой задаче), таблица принята как факт из `docs/bubbles-weather-sound.md`.

---

## Вне scope, но влияет

- **`snake.tsx`** — свой `WEATHER_SOUND_FILES` + `WEATHER_LOOP_VOLUME` + `weatherSoundKeyRef` (строки 544–560, 2391–2401). Та же схема «handle как признак живого лупа» → вероятно тот же P1 после `pauseAudio`. **Не ревьюился, не правился.**
- **`audioEngine.playLoop`** — не гейтится тумблером звука, `loopBuffers` без вытеснения, `stopAllSounds` гасит узлы, не уведомляя держателей `LoopHandle`. Влияет на bubbles (P1/P2/P3), но это общий модуль.
- **`speech.ts`** — ducking только музыки; записи букв/слов не duck'аются осознанно (решение владельца, Q2 Ревью 6), но погодный луп в эту логику не попадал и не обсуждался.

---

## Что не сделано и почему

- Правки в `src/` — **не делались** (read-only).
- Улучшения блока 4 — Wave 2, решение владельца.
- `snake.tsx`, `audioEngine`, `sounds`, `speech`, `yandex`, `musicPlayer` — не ревьюились и не менялись.
- `expo prebuild`, `eas build`, `run:android`, `expo install`, `ffmpeg` — не запускались (запрет).
