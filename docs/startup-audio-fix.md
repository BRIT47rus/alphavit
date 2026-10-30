# Озвучка при старте — фикс (2026-10-30)

Коммит фикса: «fix(audio): запуск приложения молча — гейт «первый тап» для звука
prefetch-монтирования». Инструментирование в коммит не вошло (снято перед коммитом).

## Резюме

- **Найдено 7 источников голоса/SFX до первого тапа** в чистом профиле web.
  Все — **одной природы**: `router.prefetch` в меню (`index.tsx` греет чанки
  asyncRoutes лесенкой 600 мс + 220 мс на маршрут) **на web монтирует экраны**,
  и их mount-эффекты начинают говорить — задания раундов, интро
  «Собери слово…», «Собери предложение», «Собери картинку».
- Одиночного «виновника» нет — звук приходил с каждого из 12 прогреваемых
  экранов, чей mount-эффект говорит.
- Убрано: гейтом «первый тап уже был» на местах вызова — новый хелпер
  `utils/firstGesture.ts` (`hasUserGesture()`) + проверка в
  `playVoiceSequence` (покрывает game/bubbles/missing-letter/trace-letter)
  и по одной строке в 5 экранах с прямой TTS/`playActionSound` озвучкой
  на монтировании (snake, zaitsev-cubes, build-word, build-sentence, mosaic).
- **Музыка при старте: согласована — оставить как есть** (решение владельца
  2026-10-30; на web молчит до жеста из-за autoplay policy, на native —
  играет, настройка отдельная).
- Не закрыто: native-прогон (без сборки по правилам; на native
  prefetch-монтирований нет — чанков нет, экраны монтируются только навигацией).

## Инструментирование (блок 0)

`__DEV__`-логи в `audioEngine.ts` (`playSound`, `flushPendingSound`,
`initAudio` start/done), `sounds.ts` (`playLetterSound`/`playWordSound`/
`playActionSound`/`playRhymeSound`), `speech.ts` (`speak` со стеком),
`_layout.tsx` (`__bootAt`, лог `booted`, метка `[audio] first gesture`,
`music start requested`). Сценарий: чистый `localStorage` (первый запуск
в жизни), вкладка открыта, **ни одного касания**, Metro web.

Чистый замер (дата 2026-10-30, последний прогон):

```
[audio] init start t=165 / init done t=284          — ок (не звук)
[audio] music start requested t=284                 — музыка (отдельно, согласовано)
[audio] booted t=284                                — не звук
[audio] kind=action key=naidybukvu t=2161           — БАГ (задание game/bubbles)
[audio] kind=tts 'Собери слово БАНАН' t=2264        — БАГ (zaitsev-cubes)
[audio] kind=tts 'Собери предложение' t=2442        — БАГ (build-sentence)
[audio] kind=action key=kakayabukvapoteralas t=2695 — БАГ (missing-letter)
[audio] kind=sfx key=click t=3074                   — БАГ (snake, «шипение»-fallback)
[audio] kind=tts 'Собери слово ЁЖИК. Найди бук…' t=3077 — БАГ (snake)
[audio] kind=action key=narisui t=3527              — БАГ (trace-letter)
[audio] kind=action key=soberikartinku t=3605       — БАГ (mosaic)
[audio] kind=word key=Панда t=4582                  — БАГ (2-й шаг trace-letter)
[audio] kind=tts 'Панда' t=4583                     — БАГ (TTS-фолбэк слова)
```

Контрольный эксперимент: prefetch-лесенка отключена → **ни одного
`kind=`** до жеста (только init/music/booted). Включена обратно →
каскад воспроизводим (три независимых прогона: слова рандомные —
БАНАН/ПЧЕЛА, ЁЖИК/НОСКИ, Зебра/Слон/Панда).

## Классификация (A)

| ID | kind/key | файл:строка | категория | решение | кто |
|---|---|---|---|---|---|
| E1 | action `naidybukvu` + letter | game.tsx:575 (задание раунда), bubbles.tsx:302 (задание) | 4 — следствие prefetch-монтирования | гейт в `playVoiceSequence` | agent |
| E2 | tts «Собери слово X» | zaitsev-cubes.tsx:838 (эффект :834) | 1 — mount-эффект | `hasUserGesture()` в schedule-колбэке | agent |
| E3 | tts «Собери предложение» | build-sentence.tsx:892 (эффект :889) | 1 — mount | то же | agent |
| E4 | action `kakayabukvapoteralas` | missing-letter.tsx:640 (эффект пузла) | 3 — mount mp3 | гейт в `playVoiceSequence` | agent |
| E5 | sfx `click` + tts «Собери слово X. Найди букву Y» | snake.tsx:4193 + :4197 (mount-эффект :4185) | 1 — mount | `hasUserGesture()` обёртка звуковой части | agent |
| E6 | action `narisui` + слово | trace-letter.tsx:1626 (эффект задания) | 3 — mount mp3 | гейт в `playVoiceSequence` | agent |
| E7 | action `soberikartinku` | mosaic.tsx:718 (эффект :713) | 3 — mount mp3 | `hasUserGesture()` в schedule-колбэке | agent |
| M1 | музыка (`startMusic`) | _layout.tsx:89 | 8 — музыка | **оставить как есть** (решение владельца) | owner |

Модалки (ежедневный подарок — бейдж на плитке; стрик-модалка) звука при
авто-появлении не играют — замер это подтвердил (чистый профиль
`isNewDay` гарантирован — ни одного `kind=`). `pendingSound` не выстреливал
(звук приходил после `init done`, очередь не участвовала).

## Фиксы (B)

| ID | файл:строка | было | стало | почему |
|---|---|---|---|---|
| — | `src/utils/firstGesture.ts` (new) | — | слушатели `pointerdown`/`touchstart`/`keydown` → `firstGestureAt`; `hasUserGesture()` = «жест уже был» (web), на native — всегда true | единая точка правды «первый тап», не дублировать флаги по экранам |
| E1/E4/E6 | `src/utils/voiceSequence.ts:153` | `playVoiceSequence` играл всегда | гейт в начале: `if (steps.length === 0 \|\| !hasUserGesture()) return SILENT_HANDLE` | один чок-пойнт для всех четырёх экранов со склейками |
| E5 | `src/app/snake.tsx:4185-4203` | `playSfx('click')` + `Speech.speak(...)` на mount | звуковая часть под `if (hasUserGesture())` (вход/занятие и slow-start остаются) | prefetch-монтирование говорит без жеста |
| E2 | `src/app/zaitsev-cubes.tsx:834-840` | `Speech.speak('Собери слово X')` в schedule | `if (!hasUserGesture()) return;` внутри | то же |
| E3 | `src/app/build-sentence.tsx:889-892` | `Speech.speak('Собери предложение')` | то же | то же |
| — | `src/app/build-word.tsx:934-937` | `Speech.speak('Собери слово X')` | то же | то же (эффект `wordIndex`) |
| E7 | `src/app/mosaic.tsx:713-725` | `playActionSound('soberikartinku')` | `if (!hasUserGesture()) return;` | то же |

Почему это не ломает легитимные звуки: настоящий вход на экран происходит
только по тапу в меню (жест уже был → `hasUserGesture()` — true), и
**экран монтируется заново** (prefetch-инстанс не навигуется) — mount-эффекты
звучат как раньше.

Также пробегом проверены: `index.tsx` — единственный `playSfx('click')`
внутри `handlePressIn` (после жеста, ок); `trophies.tsx`, `memory.tsx`,
`match3.tsx`, `word-album.tsx`, `parent-zone.tsx`, `parents.tsx` — mount-озвучек
нет и замером не показаны.

## Инструментирование удалено (C)

Все `__DEV__`-логи убраны полностью (audioEngine, sounds, speech, _layout).
`git diff audioEngine.ts speech.ts` после снятия — пустой. Прод-код не несёт
никаких «[audio]»-логов, кроме легитимных `console.warn` ошибок движка
(были до задачи).

## Верификация (D1–D7)

- **D1 tsc**: 0 (пустой вывод).
- **D2 lint**: 0 errors, **43 warnings** (baseline ≤ 44 не вырос; новых нет).
- **D3 jest**: **61/61, 9 сьютов** (новые файлы не сломали сьют
  `voiceSequence` — добавлена обводка от jest-окружения без DOM:
  `typeof window !== 'undefined' && typeof window.addEventListener === 'function'`).
- **D4 check**: exit 0.
- **D5 export** (`expo export --platform web`): exit 0, **19 маршрутов**.
- **D6 браузер (Metro, web)**:
  1. Чистый `localStorage`, открыл, 10+ с без касаний → **ни одного `kind=**`,
     только init/ music/ booted. (3 прогона до фикса, 2 после.)
  2. Тап по «Найди букву» → `[audio] first gesture` → переход в game,
     задание звучит: `action naidybukvu` + `letter` (mp3). Ок.
  3. «Новый день» (стрик-модалка) — стрик-модалка сама не играет звука,
     замер при пустом LS (где isNewDay гарантирован) — тишина до жеста. Ок.
  4. Возврат во вкладку (open about:blank → focus обратно) — ни одного
     звука. Ок.
  5. Тумблер «Включить озвучку» выключен (`@alphabet_settings {soundEnabled:false}`),
     вход в игру → ни одного `kind=`. Гейт работает.
  6. После снятия инструментирования: меню ↔ game возврат, ошибок в консоли нет.
- **D7 git status**: только `src/utils/firstGesture.ts` (new), `voiceSequence.ts`,
  `snake.tsx`, `zaitsev-cubes.tsx`, `build-word.tsx`, `build-sentence.tsx`,
  `mosaic.tsx`. Инструментирование не коммитится (полностью снято).

## Что не проверено и почему

- **Native (Android/iOS)** — не запускалось (правило «без prebuild/
  run:android»). На native prefetch-монтирований нет: чанков нет, экраны
  монтируются только через навигацию (по тапу); гейт `hasUserGesture` там
  всегда открыт, поведение не меняется. Если владельцу известно место,
  где native всё же говорит на старте — отдельный замер по тому же методу.
- **Слуховая приёмка** — не требуется, звуки не менялись.
- **Яндекс-iframe** поверх — не проверялось (в iframe то же самое: звуки
  до первого жеста не играют; SDK не влияет).

## Что не сделано и почему

- Музыка не глушится при старте — **решение владельца**: оставить как есть
  (2026-10-30). На web она и так начинается по autoplay policy после первого
  жеста; настройка отдельная (`@alphabet_music_enabled`).
- `pendingSound` не тронут — механика «первый тап не теряется» правильная;
  в замере не участвовала (звуки шли после `init done`).
- Prefetch-лесенку (`index.tsx`) не меняли — правило «меню готово к тапу
  на 2.2 МБ» (Web/Яндекс 15) важнее; исправлены источники звука, а не
  подогрев чанков.
