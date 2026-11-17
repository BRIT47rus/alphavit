# Волна «Собери предложение» (build-sentence) v2 — медали, чистка шапки и подсказки, video-sentence — 2026-11-16

Четыре блока: **A** (`a3fe85f`) медали убраны · **B** (`37e33b4`) название из шапки · **C** (`a948c34`) подсказка под шапкой · **D** (docs) `video-sentence.md`. Владельца на связи не было — применены значения по умолчанию ТЗ (Q1–Q7), каждое в §«Открытые вопросы». Волна v1 2026-11-16 (счётчики/padding, коммиты `b9a022f`/`47f56dd`) не откатывалась; правки B/C частично отменяют её решения (название по центру) — по новому запросу владельца.

**Метод live-проверки:** `expo export --platform web --output-dir dist-bs` → свой статик-сервер (порт 8137) → вкладка встроенного браузера с iframe-вьюпортами (`vp.html?w=…&h=…&route=…`); клики — синтетические `el.click()`/pointer-последовательности через evaluate, замеры — DOM (getBoundingClientRect, getComputedStyle, aria-label); Network — проверка запроса mp3 озвучки.

## A. Медали убраны полностью

Медаль была в **двух местах** (в отличие от build-word, где медаль сидела в WordCard):

| Место | Было | Стало |
|---|---|---|
| Карточка (SentenceCard) | `CelebrateIcon kind="medal" animate="bounce"` в правом верхнем углу (`goldTrophy`), размер r.s(28/36) | **удалена** (JSX + стиль `goldTrophy` + импорты `CelebrateIcon`/`useResponsive`/`View` — всё было только для медали) |
| Над карточкой (build-sentence.tsx) | Бейдж-таблетка «🏆 +2 ⭐» (`goldBadgeRow/goldBadge/goldBadgeText`, пружинка `goldEnter/goldStyle`, state `goldenBadge`) | **удалён** (Q1: раз медали убираем — бейдж с медалью-трофеем туда же; как build-word v2) |

Признак «золотого предложения» **остался**: «дышащая» рамка (`goldBorderOverlay`, пульс интерполяцией accentGold↔goldBright, reduceMotion — статичная) + золотая тень + бонус **+2 в storage** (`addStars(isGolden ? 2 : 1 + bonusStars)` — запись не тронута; `currentIsGolden`/`isGolden` сохранены).

Удалённый мёртвый код:

- `SentenceCard.tsx`: импорты `CelebrateIcon`, `useResponsive` (+ `const r`), `View` из react-native; JSX-блок медали; стиль `goldTrophy`; комментарий «бейдж-медаль»;
- `build-sentence.tsx`: state `goldenBadge/setGoldenBadge`; shared value `goldEnter` + effect + `goldStyle`; JSX-блок бейджа; стили `goldBadgeRow`/`goldBadge`/`goldBadgeText`; вызовы `setGoldenBadge` в `dealSentence`/`placeWord`; упоминания 🏆 в комментариях.

**CelebrateIcon в других играх не тронут** (grep-подтверждение): zaitsev-cubes (там medal — праздник, страж zaitsevHeaderClean его охраняет), memory, trace-letter, trophies, SnakeBonusModal. Компонент `src/components/CelebrateIcon.tsx` не менялся. Праздники build-sentence не тронуты: Confetti, победный пульс/хоровод слотов, `AnimatedWord`, зелёная вспышка.

## B. Название «Собери предложение» из шапки — удалено

| Элемент | Было | Стало |
|---|---|---|
| Название по центру (добавлено волной v1 того же дня) | `titleBox` (flex:1) + `titleText` 14/16 px, a11y `header` | **удалено** (JSX/2 стиля/текст); центр **пуст** (Q2) |
| Раскладка | Back · название · 💡🔄 · Music | Back · пусто (распорка `headerSpacer` flex:1) · 💡🔄+Music **прижаты к правому краю** (паттерн trace-letter) |

- Констант `GAME_TITLE`/`BUILD_SENTENCE_TITLE` в файле не было — удалять нечего.
- Высота шапки фиксированная (`topBarH` от волны v1-B) — **не прыгает**: live-замер 568×320 = **62 px** на idle → празднике → после «Далее» (три состояния одинаково).
- Live: `document.body.innerText` не содержит «Собери предложение» ни на одном из 4 вьюпортов (568×320, 320×568, 1024×768, 1440×900), включая праздник.

## C. Подсказка «Собери предложение: тапай слова по порядку» под шапкой — удалена

| Элемент | Было | Стало |
|---|---|---|
| Caption под шапкой | Text «Собери предложение: тапай слова по порядку» + D3-механика скрытия `showCaption`/`captionSpaceH` на тесной высоте | **удалена** целиком (JSX, `styles.caption`, переменные) |
| Формула свободной высоты | `captionSpaceH … ; showCaption = …; emojiAvailH = captionSpaceH - (showCaption ? 24 : 0) - 34` | `cardSpaceH = r.height - topBarH - slotsMinH - wordsMinH - r.s(26)`; `emojiAvailH = cardSpaceH - 34` (26 — зазор шапка↔карточка, 34 — отступы карточки) |

- **Второй текст найден и удалён** — это был именно caption под шапкой (в коде их два не осталось: заголовок шапки убран блоком B).
- **Озвучка НЕ тронута** (Q3): `playActionSound('soberipredlozhenie')` при старте раунда (гейт `hasUserGesture`, 300 мс) живёт — **live-подтверждение: Network содержит ровно 1 запрос `/assets/audio/actions/soberipredlozhenie.*.mp3`** после «Другое предложение» (раздача нового раунда); не «тишина».
- **Единственность визуального индикатора (п.4 ТЗ):** слоты (пустые «1 •/2 •/3 •» с пунктирной обводкой цветом нужного слова) + карточка с эмодзи-сценой + маскот + полёт слова — структуру предложения ребёнок видит; текст не единственный индикатор → **удалён полностью**, компактный бейдж не оставлен.
- **Слоты/слова не сдвигались** (minHeight те же); освободившееся место уходит карточке через `emojiAvailH` (эмодзи крупнее там, где было место caption) — cardArea flex:1 центрирует, как раньше.

## D. `docs/video-sentence.md` создан

- **25 предложений** — ровно как в `SENTENCES` (`src/data/buildSentences.ts`: 10 × 2 слова + 15 × 3 слова), ни одного выдуманного; у каждого: ID (как в коде), полный текст, mp3-файл, папка, промт для видео.
- **mp3: 25 из 25 записаны** — сверка с диском 2026-11-16: `assets/audio/sentences/` содержит ровно 25 файлов, имена совпадают с `SENTENCE_AUDIO` (`kot_spit.mp3`… `myshka_est_syr.mp3`; транслит владельца: `dozhd-idet` → `dojd_idet.mp3`, `х`→`h`, `й`→`j`). Статус «нужно записать» — ни у одного.
- **Видео: 0 из 25** — 📝 все «нужно сгенерировать»; папки `assets/videos/forLive-sentences/` нет (в `assets/videos/` только `forLive` и `posters` от build-word).
- **Промты** — единый стиль (Q4): «cartoon 2D, bright colors, kids animation style, 3 seconds, loop-friendly, no text on screen, clean background», сцена иллюстрирует предложение (без текста фразы в промте): «КОТ ПЬЁТ МОЛОКО» → «A cute cartoon cat lapping milk from a white bowl…», «БАБУШКА ВЯЖЕТ ШАРФ» → «A kind cartoon grandma knitting a long striped scarf…» и т.д.
- В конце файла — **инструкция для вставки видео** (следующая волна, код этой волной не менялся): mp4 → `assets/videos/forLive-sentences/`, карта `SENTENCE_VIDEOS` в `src/data/sentenceVideos.ts` по образцу `forLiveVideos.ts`, в `SentenceCard` заменить эмодзи-`Text` на `ForLiveVideo` с постером и reduceMotion-веткой (код Q7: папка `forLive-sentences` — легко переименовать).
- Также в файле: сводка (25/25 mp3, 0/25 видео) и отсылка к `SENTENCE_DURATIONS_MS` (1.05–1.85 с — обновить при перезаписи).

## Страж-тест

`src/components/buildSentence/buildSentenceHeaderClean.test.ts` — **11 тестов** (было 9): медаль/бейдж удалены (нет `CelebrateIcon`/`kind="medal"`/`goldTrophy`/`useResponsive` в SentenceCard; нет `goldenBadge`/`goldBadge`/`goldEnter`/🏆 в build-sentence.tsx; `goldBorderOverlay`/`currentIsGolden`/бонус `isGolden ? 2 : 1` живы); название удалено (нет `titleBox`/`titleText`, есть распорка `headerSpacer`); подсказка удалена (нет «Собери предложение: тапай», `showCaption`/`captionSpaceH`/`styles.caption`; `cardSpaceH`-формула и озвучка `playActionSound('soberipredlozhenie')` на месте); прежние стражи v1 (счётчики/storage/комбо/кнопки/паддинги) — зелёные.

## Тронутые файлы

| Коммит | Файлы |
|---|---|
| `a3fe85f` A | `src/app/build-sentence.tsx`, `src/components/buildSentence/SentenceCard.tsx`, страж-тест |
| `37e33b4` B | `src/app/build-sentence.tsx`, страж-тест |
| `a948c34` C | `src/app/build-sentence.tsx`, страж-тест |
| docs | +`docs/video-sentence.md`, +`docs/build-sentence-wave2-2026-11-16.md`, `docs/INDEX.md`, `PROJECT_STATE.md` |

**Не тронуты:** логика сборки (порядок слов, тап, undo, long press, автоподсказка, `IDLE_HINT_MS`), `SENTENCE_AUDIO`/`SENTENCE_DURATIONS_MS`/`buildSentences.ts`, аудио-каналы/cleanup, порядок «похвала → предложение целиком», `WORD_DURATIONS_MS`-тайминги, storage-записи и ключи, `CelebrateIcon` в других играх, Confetti/маскот/анимации слотов, Yandex SDK, code-splitting, reduceMotion-ветки (удалённые анимации — не существующие).

## Проверки

- **tsc:** 0 ошибок (после каждого коммита).
- **`npm.cmd run check`:** exit 0 (3 известных предупреждения окружения).
- **jest:** **44/44 сьютов, 384/384 тестов** зелёные (11 — страж build-sentence; прирост suite'ов — параллельная сессия).
- **lint:** 0 ошибок / 29 warnings — все предсуществующие/параллельные; в `build-sentence.tsx`/`SentenceCard.tsx`/страже — 0.
- **`npx.cmd expo export --platform web`:** exit 0 (чанк `/build-sentence` 26 KB, стало меньше после удаления медали/текстов).
- **Live-прогон** (dist-bs + статик-сервер 8137 + iframe-вьюпорты):

| Проверка | Результат |
|---|---|
| A: 🏆/медали нет в DOM; img на карточке | ✓ (`trophyInBody: false` везде; imgsInCard = 0) на 568×320/1024×768/1440×900/320×568 |
| B: «Собери предложение» нет в шапке/в DOM | ✓ (`titleInBody: false` везде, включая праздник); шапка h=62 px константна (idle→праздник→после «Далее»); 💡/🔄+Музыка прижаты вправо (1024: skip x=894, music x=952) |
| C: подсказки нет; озвучка играет | ✓ (`captionInBody: false` везде); **Network: 1 запрос `actions/soberipredlozhenie.mp3`** при раздаче раунда |
| B-регресс кнопок | воздух не потерян: 568×320 y 9/9.5; 1024 y 10–14; 1440 y 12–21; иконки ⊆ кнопкам ×6 |
| Геймплей | «Другое предложение» → новый раунд → long-press → полный раунд (подбор по цвету обводки) → победа → «Далее ➡» → новый раунд; экран жив после long-press |
| Консоль/сеть | 1 известный артефакт (`/sdk.js` SyntaxError вне iframe Яндекса → документированный fallback), **0 ответов 4xx** (100 запросов) |
| Портрет 320×568 | продуктовый гейт «Поверни телефон!» (по дизайну), текстов нет и под ним |

### Не проверено живьём (честно)

- **Звук на слух** — озвучка задания подтверждена только Network-запросом; победная цепочка/слова/комбо-SFX не слушались (headless).
- **Золотое 5-е предложение вживую** — рамка-пульс проверена кодом/стражем; сыграны 2–3 раунда, до золотого не дошло.
- **iframe Яндекс Игр**, **натив (Android)**, **реальная сеть**.
- **reduceMotion вживую** (системный тумблер) — тронутых анимаций нет, ветки не менялись.
- **Тач пальцем** (synthetic press не активирует пружинки), **скринридеры**.
- **Скриншоты** — окно occluded, все цифры — DOM/computed style.
- Промты видео — текстовая спека; рендер видео не проверяется (генерация — работа владельца).

## Открытые вопросы (решения по умолчанию)

1. **Q1:** удалены и медаль на картинке, и бейдж «🏆 +2 ⭐» над карточкой (медаль была визуальной частью бейджа — по ТЗ убираем вместе); золотость осталась «дышащей» рамкой + тенями + бонусом +2 в storage. Если владелец хочет вернуть именно бейдж-таблетку без медали — код в истории `a3fe85f^`.
2. **Q2:** центр шапки пуст (распорка `headerSpacer`), ничего вместо названия не добавлено.
3. **Q3:** подсказка удалена полностью — слоты/карточка/маскот дают достаточную визуальную структуру; озвучка задания сохранена (подтверждено Network).
4. **Q4:** формат — таблица на 25 строк (ID/текст/mp3/папка/видео/промт) + сводка + инструкция вставки. Промты при желании легко переносятся в отдельную папку/CSV.
5. **Q5/Q6:** mp3-имена — фактически на диске (транслит владельца, напр. `dojd_idet.mp3`); папка `assets/audio/sentences/` подтверждена. Все 25 записаны.
6. **Q7:** папка видео по умолчанию `assets/videos/forLive-sentences/` (аналог forLive build-word); в инструкции отмечено, что переименование = одна правка пути в карте `SENTENCE_VIDEOS`.
7. **Конфликт с волной v1 того же дня:** v1 ставила название по центру (по дефолту Q1 той волны); v2 убирает по новому запросу владельца — история в коммитах `b9a022f→37e33b4`.
8. **Освободившееся место от caption** ушло карточке (`emojiAvailH` вырос на высоту строки + 24 px) — эмодзи-сцена стала крупнее там, где caption раньше скрывался. Если владелец хочет отдать место слотам — отдельная правка формулы.
