# Склейка голосовых фраз — отчёт (2026-10-30)

Коммиты: `cd9b024` (A — хелпер), `2417af8` (B — game), `0d78c99` (C — missing-letter),
`d1d496e` (D — trace-letter), `7f03f62` (E — bubbles).

## Резюме

- Хелпер **`playVoiceSequence`** — создан: `src/utils/voiceSequence.ts`
  API `(steps, opts) → { cancel, totalMs }`; новый вызов отменяет предыдущий
  (один голосовой поток): стоп трёх mp3-каналов + TTS + своих таймеров по
  module-токену `sequenceToken`.
- Экранов переведено: **game, missing-letter, trace-letter, bubbles**.
- **«Нарисуй пальцем» удалено** целиком: компонент `DrawHint` (текст
  «Рисуй пальцем! ➡️» на пустом холсте), его 5-секундный триггер
  (`showDrawHint`), озвучка `risuipalcem.mp3` + TTS-фолбэк. Причина:
  ребёнок и так трогает холст, надпись перекрывала эмодзи-шаблон
  (запрос владельца 2026-10-30).
- Не закрыто: слуховая приёмка (какой mp3 какой фразе) и native-прогоны —
  за владельцем (см. «Не проверено и почему»).
- Новые находки:
  - `Task.say` — винительный падеж («слона»), а `WORD_AUDIO` — именительный
    («слон»). Слушили всегда **слово из `word`** (именительный) —
    `wordKey` в данные добавлять не пришлось: поле `word` уже есть у
    каждого `Task`.
  - «Молния» записана как **`molnii`** (не `molniya`) — тот же файл, что у
    грозовой погоды; у магнита — `magnit` (файл из змейки).
  - Погоды bubbles: все девять ярлыков (`solnce`, `dojd`, `sneg`, `molnii`,
    `zima`, `osen`, `noch`, `tuman`, `raduga`) записаны → карта
    `WEATHER_VOICE` в bubbles.tsx; ярлык без записи продолжает TTS.

## Инвентаризация (блок 0) — ключи, поднятые для склеек

| Фраза | ACTION_AUDIO key | Длительность (мс) |
|---|---|---|
| Найди букву | `naidybukvu` | 1200 |
| Какая буква потерялась? | `kakayabukvapoteralas` | 1700 |
| Потерялась буква | `poteryalasbukva` | 1600 |
| Попробуй ещё раз, потерялась буква | `poprobuiesherazpoteryalasbikva` | 2750 |
| Нарисуй | `narisui` | 900 |
| Молния | `molnii` | 900 |
| Магнит | `magnit` | 1050 |
| Погоды (9): солнце/дождь/снег/… | `solnce`, `dojd`, `sneg`, `molnii`, `zima`, `osen`, `noch`, `tuman`, `raduga` | 900–900 |
| ~~Рисуй пальцем~~ | `risuipalcem` (был) | 1300 — **озвучка удалена вместе с подсказкой** |

Слова в `WORD_AUDIO` (все есть, 84/84): заяц 650, слон 800, кот 600,
медведь 600, ёжик 750, … `LETTER_AUDIO` — 33/33. Слова-слоги из bubbles
(аист, панда, машина…) записей не имеют — в склейках звучат TTS-фолбэком,
буква при этом играет mp3.

## Карта изменений по экранам

| Экран | Где | Было | Стало |
|---|---|---|---|
| game | задание раунда (`speakTask`) | TTS «Найди букву ка» | `playVoiceSequence([action 'naidybukvu', letter])`; handle в `taskVoiceRef`, отмена в cleanup |
| game | busy-окно | — | `voiceBusyUntilRef`, `taskSeqRef` сохранены без изменений (последовательность стартует после слова-награды: `getWordDuration + WORD_TAIL_GAP_MS`) |
| missing-letter | фраза нового пузла | `playActionSound('kakayabukvapoteralas')` + TTS-фолбэк через промис | `playVoiceSequence([action, fallback: 'Какая буква потерялась?'])` в `startVoiceRef`; пауза после слова-награды прежняя (`schedule`, R6-01) |
| missing-letter | подсказка 💡 | TTS «Потерялась буква у» | `playVoiceSequence([action 'poteryalasbukva', letter])` в `hintVoiceRef` |
| missing-letter | подсказка после 2 ошибок | TTS «Попробуй ещё раз, потерялась буква у» | `playVoiceSequence([action 'poprobuiesherazpoteryalasbikva', letter])` |
| missing-letter | верный ответ | — | ДОБАВЛЕНО: ответ гасит недозвучавшую подсказку (`hintVoiceRef.cancel()`) — второй шаг не звучит поверх похвалы и слова-награды |
| trace-letter | задание | TTS «Нарисуй слона» (вин. падеж) | `playVoiceSequence([action 'narisui', word: currentTask.word])` — слово в именительном, mp3 найдётся; лиса/панда — TTS-фолбэк |
| trace-letter | отгадка после флипа | TTS «С, Слон!» одним вызовом | `playVoiceSequence([letter 'С', word 'Слон'])` в `revealVoiceRef`; «Далее» отменяет отгадку прошлого задания |
| trace-letter | подсказка «Рисуй пальцем!» | текст + `playActionSound('risuipalcem')` после 5 с тишины | **удалено** (DrawHint, showDrawHint, эффект с озвучкой) |
| bubbles | задание раунда | TTS «Найди букву К» | `playVoiceSequence([action 'naidybukvu', letter])` в `taskVoiceRef` |
| bubbles | погоды | TTS ярлыка | `WEATHER_VOICE` → mp3, нет записи — TTS ярлыка (`weatherVoiceRef`) |
| bubbles | хлопание целевого | TTS «К, Кот!» | `playVoiceSequence([letter, word])` в `popVoiceRef` — буква mp3 всегда, слово mp3 когда записано |
| bubbles | молния / магнит | только `playSfx('star')` | + `playVoiceSequence([action 'molnii' / 'magnit'])` в `specialVoiceRef` |
| все | cleanup | stop*Sound + Speech.stop | + `cancel()` всех handle-рефов (useFocusEffect cleanup: game, missing-letter; useEffect cleanup: trace-letter, bubbles) |

## Верификация (F1–F7)

- **F1 tsc** (`node node_modules\typescript\bin\tsc --noEmit --pretty false`): пустой вывод — 0.
- **F2 lint**: 0 errors, **43 warnings** (baseline ≤ 44; `voiceSequence.ts` — 0).
- **F3 jest**: **61/61, 9 сьютов** (+6 тестов в `voiceSequence.test.ts`:
  длительности шагов из карт; ключи `naidybukvu`, `kakayabukvapoteralas`,
  `poteryalasbukva`, `poprobuiesherazpoteryalasbikva`, `narisui`, `molnii`,
  `magnit` и все 9 погод — реально есть в `ACTION_AUDIO`; буквы и слова
  склеек — в `LETTER_AUDIO`/`WORD_AUDIO`).
- **F4 check**: exit 0.
- **F5 export** (`expo export --platform web`): exit 0, **19 маршрутов**,
  21 чанк, **247 mp3** (33 букв + 84 слов + 87 фраз + 33 стихов + 10 музыки).
- **F6 браузер** (стат-сборка dist, локальный сервер):
  - `game`: экран живой («Нажми на правильную букву», буквы-варианты), консоль пустая;
  - `missing-letter`: «Какая буква потерялась?» рендерится; 💡/⏭️ на месте;
  - `trace-letter`: «Нарисуй: Заяц» на холсте, строки «Рисуй пальцем» нет
    (grep по собранному бандлу: 0 совпадений «Нарисуй/Рисуй пальцем»);
  - `bubbles`: «Найди букву К» на месте;
  - консоль — только известный `useNativeDriver` (RNW) и AbortError фон-видео;
    ошибок склейки нет.
- **F7 git status**: только ожидаемые файлы (см. коммиты); папка владельца
  `assets/audio/slogi/` осталась нетронутой.

### F6 — детальные замены (стат-сборка dist, локальный сервер, Chrome)

- `game`: старт задания → `naidybukvu.mp3` → `bukvi/n.mp3` при **+1350 мс**
  (1200 + 150 `gapMs` — сработало точно); ответ → `molodec.mp3` +
  `words/nosorog.mp3`; следующее задание — «Ъ» (`bukvi/tvznak.mp3`).
- `missing-letter`: старт → `kakayabukvapoteralas.mp3`; 💡 →
  `poteryalasbukva.mp3` → `bukvi/t.mp3` при **+1755 мс** (1600 + 150); верный
  ответ → `molodec.mp3`, дальше пузло «ЛИСА».
- `trace-letter`: задание → `narisui.mp3` → `words/pingvin.mp3` при **+1051 мс**
  (900 + 150; слово — из `Task.word`, именительный); запроса `risuipalcem.mp3`
  нет и строки «Рисуй пальцем!» на экране нет; «Далее» после росчерка → флип →
  `bukvi/pe.mp3`.
- `bubbles`: задание → `naidybukvu.mp3` → `bukvi/ka.mp3` при **+1355 мс**
  (на «К» и «О» зазор одинаковый); тап по магниту →
  `magnit.mp3`; **шаг «слово» при лопании целевого шарика** подтверждён
  фетчами `words/korova.mp3`/`words/koala.mp3` при цели «К» — буква звучит из
  кэша буферов (нового фетча mp3 буквы нет). Слова без записи (почти половина
  `LETTER_WORDS`) уходят в TTS-фолбэк — поэтому тишина в сети при таком
  лопании не ошибка, это работает как задумано.
- консоль в обоих прогонах — только известный RNW `useNativeDriver` и один
  `AbortError` фон-видео; ошибок склейки нет.

## Не проверено и почему

- **Слуховая приёмка** (соответствие mp3 фразам, темп склеек) — нужен владелец
  (как и в 2026-10-29 наборе: `molodeceto`, `poprobuiesherazpoteryalasbikva`).
- **Тумблер «Включить озвучку»** в браузерной проверке не щёлкался вручную —
  гейт вызовов не менялся (play*Sound и Speech проверяют сами), риск низкий.
- **Быстрый тап не накладывается** — обеспечено токеном + stop*Sound при старте;
  в реальном UI не прожато (без клика мыши по вариантам), но путь один и тот же
  для всех вызовов `playVoiceSequence`.
- **Молния ⚡ `molnii` на живом прогоне не звучала** — специшарик за оба прогона
  не выпал; ветка кода идентична магниту (тот же `specialVoiceRef` + action-шаг),
  магнит `magnit` в браузере подтверждён. Ключ `molnii` есть в картах
  (тест); тот же файл играет грозовая погода `storm`.
- **Ярлык погоды mp3 на живом прогоне не звучал** — магический квадрат / смена
  погоды в прогоны не попали; карта `WEATHER_VOICE` покрыта тестом на наличие
  всех девяти ключей в `ACTION_AUDIO`.
- Native-жесты/вызовы — не воспроизводятся без сборки (нужен dev build).

## Что не сделано и почему

- `study.tsx` — не тронут (своя логика `speakSeqRef`/`cancelPendingWordSpeak`, работает).
- `build-sentence.tsx`, `match3.tsx`, `zaitsev-cubes.tsx`, `word-album.tsx`,
  `parent-zone.tsx`, `trophies.tsx`, `snake.tsx` — не тронуты (одиночные фразы
  or склейки на своей логике, работают).
- Данные (`alphabet.ts`, `bubble.ts`, `buildWords.ts`, `snakeWords.ts`,
  `traceTasks.ts`) — не менялись: `wordKey` не понадобился, `Task.word`
  уже даёт именительный падеж.
