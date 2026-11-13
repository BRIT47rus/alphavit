# «Пианино» (letter-piano) — MVP, 2026-11-13

Новая игра «Учимся»: 8 клавиш с гласными на одной октаве C4–C5. Тап → нота
(синтез Web Audio) → через 100 мс имя буквы (mp3) → нота ♪ взлетает.
Режимы: **Свободно** (default) и **Сыграй** (задание из 3 гласных).

## 1. Клавиши и ноты

- **8 гласных** (решение владельца + R2): А, Е, И, О, У, Ы, Э, Ю. Ё и Я убраны —
  составные (Й+О, Й+А). Данные — `src/data/letterPianoData.ts` (новый).
- **8 нот C4–C5** (R1, только белые клавиши): C4 261.63 (А) → D4 293.66 (Е) →
  E4 329.63 (И) → F4 349.23 (О) → G4 392.00 (У) → A4 440.00 (Ы) → B4 493.88 (Э) →
  C5 523.25 (Ю). Имя ноты по-русски — в accessibilityLabel («Клавиша А, нота до»).
- mp3-ноты **не записывались** — синтез (R3, R13): без новых библиотек,
  `react-native-audio-api` уже даёт `createOscillator`/`createGain`/`AudioParam`.

## 2. `playTone` — новый метод `audioEngine.ts` (коммит `6021245`)

```ts
export type ToneOpts = {
  type?: 'sine' | 'triangle' | 'square' | 'sawtooth'; // default 'triangle' — «ксилофон»
  volume?: number;   // абсолютный gain, default 0.25 (тише SFX — нота «фон»)
  attackMs?: number; // default 10 — без щелчка в начале
  releaseMs?: number;// default 100 — без щелчка в конце
};
export function playTone(frequency: number, durationMs: number, opts?: ToneOpts): void;
```

- Огибающая ADSR: `setValueAtTime(0) → linearRamp(vol, now+attack) →
  setValueAtTime(vol, now+dur−release) → linearRamp(0, now+dur)`; osc.start/stop
  по тем же точкам. Вызов: `playTone(261.63, 200, { type: 'triangle', volume: 0.25 })`.
- **Гейты:** `failed` / `pauseReasons` (реклама, свёрнутая вкладка) / **тумблер
  «Включить озвучку»** — по паттерну `setLoopsMuted` добавлен `setTonesMuted`
  (вызывается из `sounds.ts` в `loadSoundSettings`/`refreshSoundSettings`; движок
  не импортирует sounds.ts — обратная зависимость). Контекст suspended →
  `resumeAudio()` (как `startSource`). Нет контекста → нота НЕ откладывается
  (в отличие от `playSound`): первый тап обслуживает `playLetterSound` со своим
  pending-механизмом.
- Осцилляторы живут в отдельном `activeOscillators` (`activeSources` типизирован
  буферными источниками); `stopAllSounds()` глушит их всегда — рекламная пауза
  и уход с экрана не оставляют «висящую» ноту поверх ролика.
- Существующие `playSound`/`playLetterAsset`/`playWordAsset`/`playLoop` не тронуты.

## 3. Экран (`src/app/letter-piano.tsx`, новый; пресет фона `letterPiano`)

- **Шапка:** BackButton · «Пианино» · 🏅 pianoRounds · ⭐ звёзды · MusicButton
  (чипы как в draw-letter, токены `accentGold`/`accentGreen`).
- **Строка задания:** слева два переключателя «🎵 Свободно» / «🎯 Сыграй»
  (`minHeight 36`+hitSlop, `accessibilityState.selected`); центр — «Играй на
  пианино!» или «Сыграй **О**-**А**-**Э**» (буквы в цветах клавиш, текущая —
  золотая рамка, выполненные — зелёная + opacity 0.55) + чип `✅ N/3` (не бар —
  прогресс-бары убраны владельцем 2026-11-11); справа 🔄 «Другое» (в «Сыграй»).
- **Клавиатура:** 8 клавиш в ряд (ландшафт; на 568×320 клавиша ≈66 px) или
  2×4 (портрет, `perRow = width >= height ? 8 : 4`), высота ≤ `r.s(180)`.
- **Тап по клавише** (`PianoKey`, Pressable `onPressIn` — звук «с нажатия»):
  `playTone(freq, 200)` → **100 мс** → `playLetterSound(letter)` (R4 —
  последовательно; при провале mp3 — `reportMissingVoice`, без TTS) +
  взлетающая нота ♪ (`FloatingNote`: translateY −90, opacity 1→0,
  scale 0.8→1.2, 700 мс; пул ≤4; цвет — цвет клавиши; глиф ♪, не эмодзи —
  красится). reduceMotion — нота не рендерится, анимации клавиши мгновенны.
- **Свободно (default):** 10 нот подряд без паузы > 2 с → «ты музыкант» —
  `playSfx('win')` + конфетти + `addStars(1)`, **раз за сессию** (ref-флаг).
  Idle 10 с → пульс первой клавиши + `playActionSound('nazhmisyuda')`
  (запись есть, 1150 мс), раз за сессию; таймер перевзводится любым тапом.
- **Сыграй:** последовательность `buildSequence()` — 3 буквы без повтора
  ПОДРЯД. Верный тап: нота+буква, прогресс, `currentIdx++`. Неверный:
  `playSfx('wrong')` + тряска клавиши (±6→0, 200 мс); после 3 ошибок —
  пульс-подсказка целевой клавиши (2 цикла, 450 мс/цикл). 3/3: `Confetti` +
  `CelebrateIcon popper` + `playVoiceSequence([molodec, последняя буква])` +
  `addStars(1)` + `incrementBestScore('pianoRounds', 1)` + кнопка «Далее ➡»
  (`minHeight 44`) — ребёнок выбирает сам; после победы клавиши продолжают
  бренчать. Озвучка задания — **3 буквы подряд записями** (`playVoiceSequence`
  letter-шаги; имя гласной = её звук), без TTS; на 🔄 и «Далее» — новое задание
  с той же озвучкой.
- **Первый заход:** 👇 над клавишей «А» (5 с) + голос `nazhmisyuda` — один раз,
  флаг `piano` в общем JSON `@alphabet_hints_shown` (тот же ключ, что у study);
  голос гейтится `hasUserGesture()` (правило 16 — prefetch-монтирование).
- **Cleanup фокуса:** таймеры (`useTimers.clearAll`), `cancelVoiceSequence`,
  `Speech.stop`, `stopLetterSound`, `stopActionSound`.
- A11y: клавиши — `role=button`, label «Клавиша А, нота до», hint «Нажми, чтобы
  сыграть»; задание — label «Сыграй О-А-Э»; победа —
  `AccessibilityInfo.announceForAccessibility` + скрытый `aria-live`-регион.
- Экран молчит при монтировании (default — свободная игра без голоса):
  правило «запуск молча» соблюдено без гейтов на источниках звука.

## 4. Компоненты (`src/components/letterPiano/`, новые)

- **`PianoKey.tsx`** — прямоугольник с закруглённым низом, цвет токена,
  буква `textOnAccent` жирным. Built-in Animated (web+Android): пружинка
  нажатия (translateY +4, `friction 5/tension 260`), пульс
  (current — `Animated.loop`, hint — ровно 2 цикла), тряска по `wrongEpoch`.
  reduceMotion — setValue вместо анимаций.
- **`FloatingNote.tsx`** — точка старта `measureInWindow` обёртки клавиши
  (центр верха), `onDone` удаляет из пула. Не рендерится при reduceMotion.

## 5. Интеграция (коммит `2e1231c`)

- `_layout.tsx`: `Stack.Screen name="letter-piano"` + `GAMEPLAY_ROUTES`
  (15 маршрутов — GameplayAPI start/stop на экране).
- `menuGames.ts`: `GAMES` (+1, emoji 🎹 fallback, логотипа нет — не блокер),
  `GAME_CATEGORIES` «Учимся» → 6 игр, `BEST_SCORE_KEY` → `pianoRounds`,
  `GAME_HINTS`, `GAME_VOICE_KEY: 'pianino'` — записи нет → тишина +
  `reportMissingVoice` (паттерн spot-it/draw-letter). Премиум-гейта нет
  (`PREMIUM_GAMES` не тронут — игра бесплатная).
- `storage.ts`: `BestScores.pianoRounds?` — сбросы/облако подхватят автоматически.
- `trophies.tsx`: карточка «🎹 Пианино — заданий».
- `mediaPreloader`/`mediaWarm` — **не тронуты**: 33 буквы уже в стартовом
  минимуме (Tier 1), пакета маршрута нет → `GameLoadingOverlay` на пианино
  не показывается вовсе (экран не ждёт ничего кроме уже прогретых букв).
- `screenBackgrounds.ts`: пресет `letterPiano` (звёзды + облачко, 0.09).

## 6. Отклонения от ТЗ (и почему)

1. **Цвета клавиш — не `LETTER_COLORS[letter]`.** Та палитра красит гласные
   остатком `index % 5`: на выбранных 8 гласных получается 5 красных /
   2 оранжевых / 1 золотая клавиша, «А» и «Е» — соседние одинаковые. «Радужный
   ксилофон» (R5) требует различимых соседей → цвета назначены разными
   токенами APP_THEME (red/tangerine/gold/green/cyan/blue/purple/rose), hex в
   код не попал. Буква на клавише — `textOnAccent` (контракт LETTER_COLORS,
   3.9–9.5:1; тест ниже).
2. **Нет `playSfx('correct')` на каждый верный тап в «Сыграй».** Тап уже
   звучит как «нота+буква» — арпеджио correct.mp3 (gain 0.785) поверх дало бы
   «кашу» в музыкальной игре. Feedback: сама нота+буква, на победе —
   `playVoiceSequence`, на ошибке — `wrong`. `playSfx('win')` остался на
   «ты музыкант» и… не используется на победе задания (там голос).
3. **Тап — на press-in**, а не на отпускании: для пианино отклик «с нажатия».
4. Задание озвучивается **тремя записями букв подряд**, а не выдуманной фразой
   «Сыграй» — записи нет, TTS-подмен нет (аудит TTS).

## 7. Проверки

| Проверка | Результат |
|---|---|
| `node node_modules\typescript\bin\tsc --noEmit` | 0 ошибок (до коммитов; после — см. «параллельная сессия») |
| eslint по 12 затронутым файлам | 0 ошибок / 0 предупреждений |
| `npm.cmd run lint` (весь проект) | 0 ошибок / 23 warnings (baseline 23 — без новых) |
| `npm.cmd test` | **18/18 suit, 191 тест** (было 17/178; +13 — `letterPianoData.test.ts`) |
| `npm.cmd run check` | exit 0 (3 известных env-warning про cmd AutoRun) |
| `npx.cmd expo export --platform web` | exit 0; чанк `/letter-piano` (27 KB); `createOscillator/playTone` в чанке и common-бандле |

Тесты `letterPianoData.test.ts`: ровно 8 гласных без Ё/Я; частоты C4–C5 по
возрастанию; соседние клавиши различимы цветом; `textOnAccent` ≥ 3.0:1 на всех
8 клавишах (WCAG large-text); `buildSequence` — 50 прогонов: 3 буквы, без
повтора подряд, только из 8.

## 8. Live-прогон (web, dist на локальном сервере, вьюпорт 1000×700)

- Экран рендерится: 8 клавиш в ряд с a11y-метками «Клавиша А, нота до»…,
  чипы 🏅/⭐, переключатели режимов, «Играй на пианино!»; консоль чистая
  (кроме известного React #418 — см. §9); 👇-подсказка над клавишей «А» при
  первом входе.
- Тап по клавише (Pressable, клавиатурная активация Enter) → нота ♪ появилась
  в DOM (пул), mp3 буквы из буферов Tier 1.
- «Сыграй»: задание «О-А-Э» → верные тапы дают `✅ 1/3 → 2/3 → 3/3`; на 3/3 —
  «🎉 Молодец! 🎉», «Сыграно: О-А-Э», «Далее ➡», **🏅 0→1, ⭐ 0→1**, анонс
  «Молодец! О-А-Э сыграно!» в live-регионе.
- «Далее» → новое задание «И-У-Э», ✅ 0/3, текущая буква подсвечена.
- 6 неверных тапов подряд — прогресс не двигается (0/3), счётчик ошибок
  запускает подсказку после 3-го (пульс; анимации не видны — см. ниже).
- **Не проверено вживую (среда):** щелчки мыши — синтетические PointerEvent не
  распознаются RNW-пресс-системой, а доверенный ввод недоступен в этом браузере
  (a11y-снапшот пуст); анимации (spring клавиш, пульс, полёт ♪, конфетти) — окно
  не в фокусе, **rAF заморожен**, Animated не тикает (ноты остаются в DOM — в
  живой среде onDone их убирает); TouchableOpacity (переключатели, «Далее», 🔄)
  синтетикой не нажималась — логика переключения/нового задания проверена
  вызовом onPress через React fiber. Слух (нота C4 / буква «а»), натив, iframe
  Яндекса, reduceMotion вживую, 568×320/1920×1080 — не проверено.
- Побочное наблюдение: одиночный Enter на клавише (a11y-клавиатура) даёт два
  onPress (keydown+keyup) — два тапа; мышь/тач не затронуты.

## 9. Попутно замечено (не этой волны, НЕ ЧИНИТЬ БЕЗ ЗАДАЧИ)

- **React #418 (hydration) в консоли статической сборки** — на всех маршрутах,
  включая не тронутые волной (`/memory`, `/letter-piano`). Механизм: SSG
  пререндерит `OrientationGate` видимым (в prerender `useWindowDimensions`
  отдаёт 0×0 → «телефон в портрете»), клиент его снимает → mismatch → React
  перекатывается на client-render (работает, но ошибка в консоли и лишний
  re-render). Лечится `Platform.OS === 'web' && рендер-гейт` в
  `OrientationGate`/`useOrientationGate` или `mounted`-флагом — отдельная
  задача (в отчёте `docs/seo-2026-11-13.md` live-прогон гидрации не делался).
- В рабочей копии во время волны появились правки `bubbles.tsx`/`BubbleView.tsx`
  параллельной сессии — в коммиты пианино не включены.

## 10. Открыто для владельца

- Логотип `letter-piano.webp` (Shedevrum, стиль осеннего листа) — когда будет,
  положить в `assets/images/logos/` и добавить `logo: require(...)` в `GAMES`
  (+ `imagePrefetch`, счётчик сплэша 18→19).
- Запись «Пианино» в actions/ (`pianino.mp3` + карта + duration) — тап по
  карточке меню заговорит вместо тишины.
- Проверка на слух (октава C4–C5 «поётся» ли) и тембр (`triangle` vs `sine`) —
  за владельцем; правки — `playTone` opts в `letter-piano.tsx`.
