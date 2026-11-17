# Волна «Буква потерялась» v2 (missing-letter) — уголки, картинка на всю рамку, кнопки в шапке — 2026-11-17

Три атомарных коммита поверх волны 2026-11-16 по фидбеку владельца (получен сразу после сдачи той волны): **F** (`a4a13e0`) минус L-уголки · **G** (`7ec36e4`) картинка на всю внутреннюю область рамки · **H** (`6c0670a`) 💡/⏭ в центр шапки. Закрывает открытые вопросы 3 (уголки) и 4 (frameGlow — попутно, следствие G) отчёта `missing-letter-wave-2026-11-16.md`. Предыдущие волны (включая missing-letter 2026-11-16) не тронуты.

## F. Декоративные L-уголки — удалены

- Решение открытого вопроса 3 прошлой волны: «уголки» в запросе владельца оказались именно скобками-декором `frameCorners` (4 абсолютных вьюха с бортиками по углам рамки), а не скруглением (то убрано в блоке D той волны).
- Удалено: JSX-блок `frameCorners.map`, константы `cornerInset/cornerLen/cornerW`, стиль `styles.frameCorner`.
- Обводка рамки цветом буквы и тень `shadowLg` — не тронуты (страж проверяет их наличие).

## G. Картинка занимает всю внутреннюю область рамки

- Было: рамка = картинка + внутренний паддинг `framePad = r.s(20)` с каждой стороны + обводка `frameBorder = r.s(4)` (картинка ≈77 px внутри карточки 125 px на телефоне).
- Стало: `framePad` убран, рамка = только обводка вокруг картинки. Размер считается «снаружи внутрь»: `frameSize` = капы (emojiBase 110/160/200, ≤28% и ≤34% высоты, oldFootprint, emojiAreaH), `emojiSize = frameSize - frameChrome`, где `frameChrome = frameBorder·2`.
- **frameGlow удалён попутно** (открытый вопрос 4): свечение было декоративным ореолом в кольце паддинга — картинка на всю рамку либо полностью его прячет, либо оно торчит за обводку (блоб с borderRadius r.s(20) за прямоугольной рамкой). Вместе с ним уходит `hexToRgba` из импорта.
- Карточка-кнопка, тап → слово, пульс `emojiPulse`, тень, обводка цветом буквы — не тронуты.

## H. 💡/⏭ — в центр шапки (паттерн game v2)

- Перенос из absolute-контейнера `sideActions` правого края `emojiArea` в центр шапки по запросу владельца. Паттерн — `game.tsx` v2 (`topZone` / `topZoneCenter` / `topZoneRight`, flex:1 каждая).
- **Размер = размеру «Назад»/«Музыка»:** `headerIconSize = topBarBtnH` (44 на телефоне / 52 на планшете — ровно BackButton; MusicButton 44/48). Прежние крупные 56–64 (`iconBtnSize`) и иконки 24/30 удалены; эмодзи — `0.45·кнопки` с `lineHeight 1.1` (паттерн headerRepeat game v2, без «прилипания»).
- Пара кнопок — ряд `topActionsRow` (gap 10); пульс бездействия 💡 (задача 7, 15 с) сохранён; guard'ы `handleHint`/`handleSkip`, a11y-метки «Подсказка»/«Пропустить слово» — как были.
- `sideActions` (стиль) удалён; PanResponder не тронут: кнопки больше не дети `emojiArea`, конфликтов жеста с ними структурно нет (тап по карточке и свайп работают как раньше).
- Шапка осталась фиксированной высоты (`topBarH`) — высота не выросла: 44/52 = `topBarBtnH`, который уже резервировался.

## Страж-тест

`missingLetterHeaderClean.test.ts` — +3 теста (всего 11): нет `frameCorners/frameCorner/corner*`; нет `framePad`, есть `const emojiSize = frameSize - frameChrome`, нет `frameGlow`/`hexToRgba`; нет `sideActions`/`iconBtnSize`, есть `topZoneCenter`/`topActionsRow`, обе a11y-метки, `const headerIconSize = topBarBtnH`.

## Live-прогон (dist + статик-сервер 8105 + iframe-вьюпорты)

| Вьюпорт | Шапка (Назад · 💡 · ⏭ · Музыка) | Центр пары | Рамка/картинка | Уголки |
|---|---|---|---|---|
| 568×320 | 44/44/44 (43 Music) y=5 | x=235…333, центр 284 = центр экрана | рамка 85, img 79, зазор 3 px = border, radius 0 | 0 |
| 1024×768 | 52/52/52 (49 Music) y=10 | x=455…569, центр 512 = центр экрана | рамка 160, img 152, зазор 4 px = border | 0 |

- ⏭ живьём: АРБУЗ → СОБАКА (переход работает).
- Карточка по центру экрана (x+w/2 = vw/2 в обоих вьюпортах), `corners: 0` (в карточке нет мелких абсолютных вьюхов).
- Консоль: только известный артефакт 404 `/sdk.js` (вне iframe Яндекса) + fallback-ошибки SDK v2 вне платформы.
- Портрет 320×568: экран смонтировался за продуктовым гейтом «Поверни телефон!» (ожидаемо для десктопного браузера).

### Не проверено живьём

- Звук на слух (💡 — подсказка, «Молодец!», слово), reduceMotion вживую, iframe Яндекса, натив, реальный тач, скриншоты (окно occluded — все цифры DOM/computed style).

## Проверки

- **tsc:** 0 ошибок (после каждого коммита).
- **jest:** 37/37 сьютов, 320/320 тестов (+3 стража).
- **lint:** 0 ошибок / 29 warnings — все предсуществующие (в missing-letter.tsx — те же 2: `set-state-in-effect` init-раунда, `exhaustive-deps` hintScale).
- **`npx expo export --platform web`:** exit 0 (чанк `/missing-letter` 26 KB).

## Тронутые файлы

| Коммит | Файлы |
|---|---|
| `a4a13e0` F | `src/app/missing-letter.tsx`, `src/components/missingLetter/missingLetterHeaderClean.test.ts` |
| `7ec36e4` G | `src/app/missing-letter.tsx`, `src/components/missingLetter/missingLetterHeaderClean.test.ts` |
| `6c0670a` H | `src/app/missing-letter.tsx`, `src/components/missingLetter/missingLetterHeaderClean.test.ts` |
| docs | +`docs/missing-letter-wave2-2026-11-17.md`, `docs/INDEX.md`, `PROJECT_STATE.md` |

**Не тронуты:** PUZZLES/логика ответов, PanResponder (тап/свайп), тайминги озвучки и праздника, диско-фон, burst/ambient/Confetti, видео-реакция, модалка 10 слов, storage, reduceMotion-ветки, общие BackButton/MusicButton/DiscoBackdrop.
