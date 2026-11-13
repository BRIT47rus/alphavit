# «Пианино» — переделка в слоги и ноты

2026-11-13

## Что изменилось

Экран `letter-piano` переработан с двух режимов «Свободно»/«Сыграй» на две
свободные режима-«игрушки»:

- **«Слоги» (default):** 8 клавиш — МА, ПА, БА, ДА, КА, ТА, НА, ЛА. Каждая
  клавиша = своя нота октавы C4–C5 + запись слога из `assets/audio/slogi/`
  (`SYLLABLE_AUDIO`). Все 8 слогов есть в карте.
- **«Ноты»:** 8 клавиш — До, Ре, Ми, Фа, Соль, Ля, Си, До. Только синтез
  ноты, без голоса.

Оба режима — чистая free-play: нет заданий, прогресса, побед, наград,
звёзд и рекордов.

## Удалено

- 8 гласных (А, Е, И, О, У, Ы, Э, Ю) и связанная озвучка букв.
- Режимы «Свободно» и «Сыграй`, taskBar, progress, ✅ N/3.
- Победа, конфетти, voiceSequence «Молодец!».
- Рекорд `pianoRounds` — убран из `BestScores`, `trophies.tsx`, `BEST_SCORE_KEY`.
- «Ты музыкант» (10 нот подряд → ⭐).
- Idle-подсказка через 10 с и first-time hint (👇 + `nazhmisyuda`).
- Флаг `piano` в `@alphabet_hints_shown` больше не ставится.

## Добавлено / доработано

### Звук: sustain

- `src/utils/audioEngine.ts`:
  - `startTone(frequency, opts?)` — запускает затяжную ноту, возвращает
    `{ stop() }` с релиз-огибающей.
  - `stopAllTones()` — гасит все sustain-ноты.
  - `playTone(freq, durationMs, opts)` переписан через `startTone` +
    `setTimeout(stop, durationMs)`.
  - `stopAllSounds()` теперь зовёт `stopAllTones()`.

### Данные

- `src/data/letterPianoData.ts`:
  - `SYLLABLE_KEYS` — 8 слогов, C4–C5, 8 разных токенов цвета.
  - `NOTE_KEYS` — 8 нот, C4–C5, те же цвета.
  - `MUSIC_EMOJIS = ['🎵', '🎶', '🎼', '⭐', '✨', '🎉']`.

### Экран

- `src/app/letter-piano.tsx`:
  - Переключатель режимов «Слоги» / «Ноты».
  - `onPressIn`: `startTone(freq)` + `playSyllableSound(...)` (в режиме слогов)
    + диско-вспышка + 🎼 + emoji-burst.
  - `onPressOut`: `stop()` с минимумом 100 мс (если тап был короче).
  - Диско-фон: `Animated.View` (Reanimated) на весь экран, 2–3 пульса
    цвета клавиши (0.30 → 0.15 → 0.25 → 0.10); при `reduceMotion` — статичный
    0.1.
  - Cleanup фокуса: `stopAllTones()`, `stopAllSounds()`, `Speech.stop()`.

### Компоненты

- `src/components/letterPiano/PianoKey.tsx`:
  - Теперь принимает `onPressIn`/`onPressOut`, `accessibilityLabel`.
  - Убраны `isCurrent`, `isHint`, `wrongEpoch`, пульс и тряска.
  - Рендерит `data.syllable` или `data.note` с автоподбором размера под длину.
- `src/components/letterPiano/FloatingNote.tsx`: символ ♪ заменён на 🎼
  (трелист).
- `src/components/game/FlyingEmojiBurst.tsx` используется как есть
  (`emojis: string[]` уже поддерживался).

### Интеграция

- `src/data/menuGames.ts`:
  - Заголовок карточки меню — «Слоги», emoji 🎼.
  - Hint — «Играй на пианино: слоги и ноты».
  - Убран `BEST_SCORE_KEY['letter-piano']`.
- `src/utils/storage.ts`: убрано поле `pianoRounds` из `BestScores`.
- `src/app/trophies.tsx`: убрана карточка «Пианино — заданий».
- `src/data/mediaWarm.ts`: добавлен прогрев 8 слогов по маршруту
  `/letter-piano`.

### Тесты

- `src/data/letterPianoData.test.ts` переписан под `SYLLABLE_KEYS` и
  `NOTE_KEYS`: 8 + 8 клавиш, частоты C4–C5, соседние разные цвета,
  контраст `textOnAccent` ≥ 3.0:1.

## Проверки

```bash
node node_modules\typescript\bin\tsc --noEmit --pretty false   # 0
npm.cmd test                                                    # 18/18 (200)
npm.cmd run lint                                                # 0 errors, 22 warnings (новых нет)
npm.cmd run check                                               # exit 0
npx.cmd expo export --platform web                              # exit 0, чанк letter-piano 13 KB
```

## Не проверено

- Живой тап/зажатие на web и нативе.
- Диско-вспышки визуально.
- `reduceMotion` вживую.
- iframe Яндекс Игр.
- Слух всех 8 слогов и нот.
- Разрешения 568×320, 320×568, 1920×1080 вживую.

## Ограничения и заметки

- Если запись слога вдруг отсутствует — fallback на `playLetterSound('А')`.
- `startTone` молчит, пока `AudioContext` не в состоянии `running` (autoplay
  на вебе); первый тап ребёнка одновременно активирует контекст и запускает
  ноту — это ожидаемо.
- Pre-existing React #418 (hydration mismatch из-за SSG OrientationGate)
  остаётся без изменений.
