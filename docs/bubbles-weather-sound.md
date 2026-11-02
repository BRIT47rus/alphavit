# bubbles — фоновые звуки погоды (2026-11-02)

## Резюме

Владелец: «нет озвучки времён года и событий — при нажатии на событие "осень" не проигрывается звук; файлы лежат в `assets/sounds/` с началом `weather`». Теперь при появлении погоды на поле «Шариков» играет тихий атмосферный луп из `assets/sounds/weather_*.mp3` через `playLoop` (`audioEngine`); при смене погоды / конце раунда / паузе / уходе с экрана — стоп.

- **A:** карта `WEATHER_LOOP_FILES` — 5 из 9 погод с файлом (*sunny/rain/snow/autumn/night*), 4 — `null` (*storm/winter/fog/rainbow*).
- **B:** `startWeatherLoop`/`stopWeatherLoop` на `playLoop` из `src/utils/audioEngine.ts` (не `musicPlayer`, не `playSfx`) + `weatherLoopRef`/`weatherLoopKeyRef`/`weatherLoopTokenRef`.
- **C:** старт при `animateWeather(w)` (рядом с фразой-ярлыком `WEATHER_VOICE`); стоп при `animateWeather(null)` (конец раунда) и в `resetWeather()` (смена режима/малышей — `beginRound`); стоп/старт при паузе/отдыхе/платформенной паузе через `useEffect` на `[overlay, platformPaused, weather?.key]`, с дедупом по ключу (не перезапускается зря между рендерами).
- **D:** cleanup `useFocusEffect` — `stopWeatherLoop()`; в deps `stopWeatherLoop` добавлен (стабилен).
- **E:** `snake.tsx` — **не тронут**: `WEATHER_SOUND_FILES` там уже заполнен (5 из 6, `fog: null`) и закоммичен ранее (см. «погодные лупы (змея)» в Readme за 2026-10-30).
- **Изменение UX:** при погоде с файлом — тихий фон; для `storm`, `winter`, `fog`, `rainbow` — тишина (фраза-ярлык и SFX `rainbow` как были).

## Инвентаризация (блок 0)

| Ключ WEATHERS | Файл в assets/sounds | Длительность | Есть? |
|---|---|---|---|
| sun | weather_sunny.mp3 | 15.000 с | да |
| rain | weather_rain.mp3 | 15.000 с | да |
| snow | weather_snow.mp3 | 15.000 с | да |
| storm | — | — | нет |
| winter | — | — | нет |
| autumn | weather_autumn.mp3 | 15.000 с | да |
| night | weather_night.mp3 | 15.000 с | да |
| fog | — | — | нет |
| rainbow | — | — | нет (только playSfx('rainbow')) |

Все 5 файлов: 241 205 Б, 44.1 кГц stereo, ~128.6 kbps — совпадает с ревью 8. Имена — `weather_sunny.mp3` (не `weather_sun.mp3`).

`playLoop(source, volume): Promise<LoopHandle | null>` (audioEngine.ts:695) — асинхронный; `LoopHandle` = `{ stop() }` (идемпотентен: try/catch внутри). `pause`/`resume` нет — при паузах принят паттерн stop + новый `playLoop` (тот же, что в snake). `playLoop` возвращает `null` при `pauseReasons`/недоступном движке; заглушка в `weatherLoopRef` не попадает — ref-состояние обновляется только при получении handle.

## Правки по блокам (src/app/bubbles.tsx)

| ID | Что | Проверка |
|---|---|---|
| A | `WEATHER_LOOP_FILES` (5 `require` + 4 `null`) + `WEATHER_LOOP_VOLUME` рядом с `WEATHER_VOICE` | tsc 0 |
| B | импорт `playLoop`/`LoopHandle`; `weatherLoopRef`/`weatherLoopKeyRef`/`weatherLoopTokenRef`; `stopWeatherLoop`/`startWeatherLoop` | tsc 0 |
| C1 | `animateWeather(w)` — `startWeatherLoop(w.key)` (в блоке `if (w)`, после фразы и rainbow-аккорда) | живой прогон |
| C2 | `animateWeather(null)` — `stopWeatherLoop()` (else-ветка) + `resetWeather()` — `stopWeatherLoop()` | живой прогон (конец раунда через `registerTargetHit → animateWeather(null)`) |
| C3 | `useEffect` на `[overlay, platformPaused, weather?.key]`: пауза → стоп, вернулись → старт; `currentWeatherKey = weather?.key` вынесен (deps без выражений) | живой прогон (пауза/Продолжить) |
| D | cleanup `useFocusEffect` — `stopWeatherLoop()`; deps `[clearAll, stopWeatherLoop]` (добавление deps убрало появившийся было warning) | lint 0 новых |

Гонка «стоп пришёл, пока буфер декодировался» закрыта токеном (`weatherLoopTokenRef`): запоздавший handle получает `stop()` и не остаётся играть на фоне — так же, как в `startWeatherSound` в snake.tsx.

## Громкость — решение владельца

В ТЗ была плоская константа **0.08**. Файлы те же, что в snake, и записаны на разных уровнях (rain на ~15 dB громче night по Mmax/ebur128) — плоский gain дал бы рваный фон (snake это уже чинил). Владельц выбрал вариант «за замером, как в snake», поэтому в bubbles — та же таблица `WEATHER_LOOP_VOLUME` (цель −28 LUFS Mmax, тихий фон поверх музыки):

```
sun 0.274 · rain 0.852 · snow 0.199 · autumn 0.672 · night 0.153
```

`MUSIC_VOLUME`/`MUSIC_DUCKED`/`SOUND_PARAMS` не тронуты. Плоская громкость одной строкой — откат правкой таблицы, если владелец передумает.

## Верификация (F1–F7)

- **F1 tsc:** `node node_modules\typescript\bin\tsc --noEmit --pretty false` — пустой вывод.
- **F2 lint:** `npm.cmd run lint` — 0 ошибок, **43 warnings** (baseline 2026-11-02); в `bubbles.tsx` 4 — все ранее существовавшие (проверено eslint'ом HEAD-версии через stash), новых 0.
- **F3 jest:** 68/68 (10 suites).
- **F4 check-env:** exit 0.
- **F5 export:** `npx.cmd expo export --platform web` — exit 0, 21 web js-чанк.
- **F6 браузер (статический сервер dist, localhost):**
  - меню `/` → «Шарики» → `/bubbles` — загрузка чистая (только известный `useNativeDriver` RNW);
  - тап по «Волшебный квадрат» 🍂 → погода «Осень»: `weather_autumn.mp3` — fetch 200, loop-узел стартовал (`AudioBufferSourceNode.loop = true`, буфер 15.0 с — трекалось monkeypatched узлом-хуком в странице);
  - (второй прогон) 🌙 «Ночь» → `weather_night.mp3` — 200, луп стартует;
  - пауза ⏸ → `stop` лупа; «Продолжить» → луп снова играет (заново с начала — `LoopHandle` без паузы/возобновления);
  - «Назад» (в меню, через `router.back()` с реальной историей) → `stop` в cleanup `useFocusEffect`;
  - консоль — без новых ошибок (AbortError — из expo-video на меню, не bubbles).

Не проверено вживую: конец раунда «Все лопнули!» → `animateWeather(null)` → стоп (код-ревью: та же функция `stopWeatherLoop`, что в паузе, доказана вживую дважды); смена погоды с файлом на другую погоду с файлом («луп новой перебивает старый», токен-логика — код-ревью); ветка `src == null → return` (rainbow/winter/storm/fog) — прямое ветвление без вызовов, проверена чтением.
- **F7 git status:** только `src/app/bubbles.tsx` + этот отчёт и запись Readme. `snake.tsx` чист.

Побочный трюк проверки: в тестовых вкладках временно мокались `Math.random` (детерминированный магический квадрат) и `AudioBufferSourceNode` (лог start/stop loop-узлов) — только в памяти страницы, в приложение ничего не попало.

Не проверено вживую: смена погоды с файлом на другую погоду с файлом «луп новой перебивает старый» (токен-логика в `startWeatherLoop` — код-ревью; старт и стоп по отдельности доказаны вживую). Ветка `src == null → return` (rainbow/winter/storm/fog) — прямое ветвление без её вызовов, проверена чтением.

## Что не сделано и почему

- `storm`, `winter`, `fog`, `rainbow` — нет файлов, тишина (фраза-ярлык и `playSfx('rainbow')` как были).
- Громкость — «за замером» по решению владельца; перенастройка — таблица `WEATHER_LOOP_VOLUME` (одна строка).
- Плавный fade in/out лупа — Wave 2, отдельная задача.
- `snake.tsx` — не тронут: там всё уже подключено и закоммичено (2026-10-30).
- `WEATHER_VOICE`, `weatherIntro`, хореография `animateWeather` (fade-out/crossfade/fade-in), `rainbow`-аккорд, `playVoiceSequence`, `speech.ts`, `musicPlayer` — не менялись.

## Откат

`git revert <hash>` — безопасно: луп перестаёт играть и остаётся только фраза-ярлык, как раньше; AsyncStorage не тронут; кроме `bubbles.tsx` ничего не менялось.
